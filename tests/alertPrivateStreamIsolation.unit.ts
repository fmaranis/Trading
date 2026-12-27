import assert from 'node:assert/strict';
import { initializeApp, deleteApp, applicationDefault } from 'firebase-admin/app';
import { firebaseAdminServices } from '../server/firebaseAdmin';
import { AssetUniverseScanner, PortfolioCandidateGate, CurrentOpportunityAlertEngine } from '../src/investment/decision';
import type { AssetUniverseScanResult, AssetScanCandidate } from '../src/investment/decision/assetUniverseScanner';
import { PortfolioPositionHealthService, type PortfolioPositionHealthResult } from '../src/investment/decision/portfolioPositionHealth';
import { runDailyOpportunityCheck } from '../server/alertAutomation';

const envKeys=['NODE_ENV','FIREBASE_PROJECT_ID','FIREBASE_WEB_API_KEY','FIREBASE_APP_ID','ALERT_PORTFOLIO_UID','FIREBASE_BOOTSTRAP_ADMIN_UIDS','TELEGRAM_BOT_TOKEN','TELEGRAM_CHAT_ID','ALERT_WEBHOOK_URL','ALERT_CASH_BENCHMARK_PCT'] as const;
const env=Object.fromEntries(envKeys.map(k=>[k,process.env[k]]));
const scanOrig=AssetUniverseScanner.scan,gateOrig=PortfolioCandidateGate.apply,evalOrig=CurrentOpportunityAlertEngine.evaluate,healthOrig=PortfolioPositionHealthService.evaluate,fetchOrig=globalThis.fetch;
let credentials=0;
const credential=applicationDefault();Object.defineProperty(credential,'getAccessToken',{value:async()=>{credentials++;throw Error('NETWORK_CREDENTIAL_FORBIDDEN')}});
const app=initializeApp({projectId:'synthetic-alert-stream',credential});
const owner='synthetic-owner', marketDoc='system/alertAutomation',privateDoc='users/'+owner+'/private/portfolioAlertAutomation', stateDoc='users/'+owner+'/private/state';
let state:Record<string,unknown>,privateState:Record<string,unknown>,ops:string[],messages:string[],marketWrites:number,gateCalls:number,healthCalls:number,fail:'gate'|'evaluate'|'persist'|'persistBoth'|'scan'|'scanPersist'|'initialPersist'|'none',accountActive:boolean,privateHealthFails:boolean,privateTransportFails:boolean;
const scan={candidates:[{status:'ACCEPTED',asOfDate:'2025-01-03',asset:{assetId:'TEST',ticker:'TEST',name:'Synthetic'}} as AssetScanCandidate],selected:[],accepted:1} as unknown as AssetUniverseScanResult;
let currentScan=scan;
const hold={key:'TEST',tickerOrIsin:'TEST',label:'Synthetic holding',action:'HOLD',reason:'TEST_REASON',suggestedReductionPct:null} as PortfolioPositionHealthResult['positions'][number];
let checks=0;
function check(v:unknown,msg:string){assert.ok(v,msg);checks++;}
function reset(mode:typeof fail){
 state={};privateState={};ops=[];messages=[];marketWrites=gateCalls=healthCalls=0;fail=mode;accountActive=true;privateHealthFails=privateTransportFails=false;currentScan=scan;
}
try{
 Object.assign(process.env,{NODE_ENV:'test',FIREBASE_PROJECT_ID:'synthetic-alert-stream',FIREBASE_WEB_API_KEY:'synthetic',FIREBASE_APP_ID:'synthetic',ALERT_PORTFOLIO_UID:owner,TELEGRAM_BOT_TOKEN:'synthetic',TELEGRAM_CHAT_ID:'123',ALERT_CASH_BENCHMARK_PCT:'3.1'});
 delete process.env.ALERT_WEBHOOK_URL;
 const {db,auth}=firebaseAdminServices();
 // Mock all DB/auth/network entry points, not the portfolio scheduler.
 Object.defineProperty(auth,'getUser',{configurable:true,value:async(uid:string)=>{assert.equal(uid,owner);ops.push('private-auth');return {disabled:!accountActive,customClaims:{accessGranted:true}};}});
 Object.defineProperty(db,'doc',{configurable:true,value:(p:string)=>{
   assert.ok([marketDoc,privateDoc,stateDoc].includes(p),'no unauthorized document:'+p);
   return {
     get:async()=>{ops.push('get:'+p);const v=p===marketDoc?state:p===privateDoc?privateState:{values:{custodia_user_portfolio_v1:JSON.stringify({portfolioDataVersion:2,holdings:[{ticker:'TEST',shares:1}],funds:[],cashEur:0})}};return {exists:Object.keys(v).length>0,data:()=>structuredClone(v)};},
     set:async(v:Record<string,unknown>,o?:{merge:boolean})=>{ops.push('set:'+p);
       if(p===marketDoc){marketWrites++;if((fail==='initialPersist'&&marketWrites===1)||(fail==='persist'&&marketWrites===2)||(fail==='persistBoth'&&marketWrites>=2)||(fail==='scanPersist'&&marketWrites>=2))throw Error('MARKET_PERSISTENCE_FIXTURE');state=structuredClone(v);}
       else {assert.equal(p,privateDoc);privateState=o?.merge?{...privateState,...structuredClone(v)}:structuredClone(v);}
     }
   };
 }});
 AssetUniverseScanner.scan=async()=>{if(fail==='scan'||fail==='scanPersist')throw Error('SCAN_FIXTURE');return currentScan;};
 PortfolioCandidateGate.apply=((input:AssetUniverseScanResult,cash:number)=>{gateCalls++;assert.equal(input,scan);assert.equal(cash,3.1);if(fail==='gate'&&gateCalls===1)throw Error('MARKET_GATE_FIXTURE');return {scan:input,entries:[],eligibleCount:0,rejectedCount:0,selectedCount:0,selectionPolicy:'LEGACY'};}) as typeof PortfolioCandidateGate.apply;
 CurrentOpportunityAlertEngine.evaluate=()=>{if(fail==='evaluate')throw Error('MARKET_EVAL_FIXTURE');return [];};
 PortfolioPositionHealthService.evaluate=async(_p,input,cash)=>{healthCalls++;assert.equal(input,scan);assert.equal(cash,3.1);if(privateHealthFails)throw Error('PRIVATE_HEALTH_FIXTURE');return {generatedAt:new Date().toISOString(),positions:[hold],byKey:{TEST:hold},warnings:[]};};
 globalThis.fetch=async (url,options)=>{
   if(String(url).endsWith('/api/eodhd/status'))return Response.json({configured:false});
   assert.equal(String(url),'https://api.telegram.org/botsynthetic/sendMessage','no live transport');
   messages.push(JSON.parse(String(options?.body)).text);if(privateTransportFails)return Response.json({ok:false,description:'synthetic refusal'},{status:400});return Response.json({ok:true,result:{message_id:messages.length}});
 };
 reset('gate');
 await assert.rejects(runDailyOpportunityCheck(),/MARKET_GATE_FIXTURE/);checks++;
 check(state.lastError==='MARKET_GATE_FIXTURE','market error retained');
 check(healthCalls===1,'market gate failure must still run actual private health once with valid scan');
 check(messages.length===1&&messages[0].includes('RESUMEN DIARIO DE MI CARTERA')&&messages[0].includes('MANTENER'),'daily private message delivered by mocked channel');
 check(privateState.lastEvaluationMarketDate==='2025-01-03'&&privateState.lastEvaluatedPositionCount===1&&privateState.lastSummaryPendingCount===0,'private receipt and exact market date');
 for(const mode of ['evaluate','persist','persistBoth'] as const){
   reset(mode);await assert.rejects(runDailyOpportunityCheck(),/MARKET_(EVAL|PERSISTENCE)_FIXTURE/);checks++;
   check(healthCalls===1&&messages.length===1&&messages[0].includes('MANTENER'),mode+' preserves private health');
   check(ops.filter(x=>x==='private-auth').length===1,mode+' exactly one private attempt');
   check(privateState.lastEvaluationMarketDate==='2025-01-03',mode+' valid market evidence');
 }
 for(const mode of ['scan','scanPersist'] as const){
   reset(mode);await assert.rejects(runDailyOpportunityCheck(),/SCAN_FIXTURE|MARKET_PERSISTENCE_FIXTURE/);checks++;
   check(healthCalls===0&&ops.filter(x=>x==='private-auth').length===1,'no invented health on outage');
   check(messages.length===1&&!messages[0].includes('MANTENER'),'generic private unavailable notice only');
   check(privateState.lastError==='PORTFOLIO_MARKET_EVIDENCE_UNAVAILABLE'&&privateState.lastMarketDate===null,'no fabricated market date');
   check(!ops.includes('get:'+stateDoc),'market failure does not read holdings');
 }
 reset('none');
 const first=runDailyOpportunityCheck(),overlap=runDailyOpportunityCheck();check(first===overlap,'same existing in-flight run');
 const ok=await first;check(ok.lastMarketDate==='2025-01-03'&&ok.lastError===null,'healthy market return same');
 check(healthCalls===1&&messages.length===1,'exactly one private on success');
 await runDailyOpportunityCheck();check(messages.length===1,'daily receipt prevents duplicate despite later re-evaluation');
 reset('none');privateHealthFails=true;
 const privateFailed=await runDailyOpportunityCheck();check(privateFailed.lastError===null&&privateFailed.lastMarketDate==='2025-01-03','private failure does not alter market result');
 check(messages.length===1&&!messages[0].includes('MANTENER')&&privateState.lastError==='PORTFOLIO_ALERT_EVALUATION_FAILED','private error yields only generic unavailable');
 reset('none');privateTransportFails=true;
 const deliveryFailed=await runDailyOpportunityCheck();check(deliveryFailed.lastError===null,'private rejected delivery does not alter market result');
 check(privateState.lastCompletedSummaryLocalDate===null&&privateState.lastSummaryPendingCount===1,'unconfirmed daily receipt remains pending');
 reset('initialPersist');
 await assert.rejects(runDailyOpportunityCheck(),/MARKET_PERSISTENCE_FIXTURE/);checks++;
 check(ops.filter(x=>x==='private-auth').length===0&&healthCalls===0&&messages.length===0,'initial persistence fail-closed unchanged');
 reset('evaluate');accountActive=false;
 await assert.rejects(runDailyOpportunityCheck(),/MARKET_EVAL_FIXTURE/);checks++;
 check(messages.length===0&&!ops.includes('get:'+stateDoc),'inactive account stays protected');
 check(credentials===0,'no actual Firebase credential/network use');
 console.log('Private stream isolation: '+checks+' assertions PASS (actual entry point, synthetic Firebase/Telegram/market)');
}finally{
 AssetUniverseScanner.scan=scanOrig;PortfolioCandidateGate.apply=gateOrig;CurrentOpportunityAlertEngine.evaluate=evalOrig;PortfolioPositionHealthService.evaluate=healthOrig;globalThis.fetch=fetchOrig;
 for(const k of envKeys){if(env[k]===undefined)delete process.env[k];else process.env[k]=env[k];}
 await deleteApp(app);
}
