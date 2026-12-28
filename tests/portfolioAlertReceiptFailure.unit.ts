import assert from 'node:assert/strict';
import {portfolioAlertEvidenceDate} from '../server/portfolioAlertEvidenceDate';
import { runPortfolioManagementAlerts, portfolioDailyRows } from '../server/portfolioManagementAlerts';
import { formatTelegramManagementMessages, formatTelegramPortfolioDailyMessages, notifyTelegramPortfolioDaily, notifyTelegramPortfolioManagement, portfolioDailyRowKey, managementEventKey, TELEGRAM_TEXT_LIMIT, type PortfolioDailyRow, type ManagementEvent, type TelegramDeliveryReceipt } from '../server/telegramNotifier';
import type { PortfolioPositionHealthResult } from '../src/investment/decision/portfolioPositionHealth';
import type { AssetUniverseScanResult } from '../src/investment/decision/assetUniverseScanner';

const position=(key:string,action:PortfolioDailyRow['action'])=>({key,label:'Fixture '+key,tickerOrIsin:key,action,reason:action==='DATA_MISSING'?'PRIVATE_PROVIDER_ERROR_TOKEN':'causal health fixture',suggestedReductionPct:action==='REDUCE'?25:null}) as PortfolioPositionHealthResult['positions'][number];
let positions=[position('A','HOLD'),position('B','WATCH'),position('C','DATA_MISSING'),position('D','REDUCE'),position('E','EXIT'),position('F','ADD')];
const rows=portfolioDailyRows(positions),dailyInput={localDate:'2026-12-26',marketDate:'2026-12-24',rows,totalPositions:6};
let checks=0;
const check=(condition:unknown,label:string)=>{assert.ok(condition,label);checks++;};
const dailyText=formatTelegramPortfolioDailyMessages(dailyInput).map(b=>b.text).join('\n');
for(const label of ['MANTENER','VIGILAR','SIN DATOS SUFICIENTES','SEÑAL DE REDUCCIÓN','SEÑAL DE SALIDA','SEÑAL DE REFUERZO','NO ORDEN'])check(dailyText.includes(label),label);
check(!dailyText.includes('PRIVATE_PROVIDER_ERROR_TOKEN'),'no raw provider error');
const many=Array.from({length:50},(_,i)=>({...rows[i%6],key:'row'+i,label:'x'.repeat(240),reason:'y'.repeat(500)}));
const batches=formatTelegramPortfolioDailyMessages({...dailyInput,rows:many,totalPositions:50});
check(batches.length>1&&batches.every(b=>b.text.length<=TELEGRAM_TEXT_LIMIT&&b.text.includes('NO ORDEN')),'complete bounded batches');
assert.deepEqual(batches.flatMap(b=>b.eventKeys),many.map(portfolioDailyRowKey));checks++;
assert.throws(()=>portfolioDailyRows([position('A','HOLD'),position('A','EXIT')]),/CONFLICT/);checks++;

let failPersistence=false, failAllPersistence=false;
let store:Record<string,any>={}, reads:string[]=[], writes:string[]=[], active=true, configured=true, uid:string|null='owner', privateChannel=true;
let date=new Date('2026-12-26T22:30:00Z'), raw:unknown=undefined, privateExists=true, evaluateFails=false;
let deliveries: Array<{kind:string,rows:PortfolioDailyRow[]|ManagementEvent[]}>=[];
let failKeys=new Set<string>(),uncertainKeys=new Set<string>();
const receiptFor=(keys:string[]):TelegramDeliveryReceipt=>({deliveredKeys:keys.filter(k=>!failKeys.has(k)&&!uncertainKeys.has(k)),retryableKeys:keys.filter(k=>failKeys.has(k)),uncertainKeys:keys.filter(k=>uncertainKeys.has(k))});
const deps={
  resolveUid:()=>uid, firebaseConfigured:()=>configured, privateTelegramConfigured:()=>privateChannel, now:()=>date,
  firebaseServices:()=>({auth:{getUser:async(id:string)=>{assert.equal(id,'owner');return {disabled:!active,customClaims:{accessGranted:true}}}},
    db:{doc:(path:string)=>({get:async()=>{reads.push(path);if(path.endsWith('/state'))return {exists:privateExists,data:()=>({values:{custodia_user_portfolio_v1:JSON.stringify(raw===undefined?{portfolioDataVersion:2,holdings:positions.map(p=>({ticker:p.key,shares:1})),funds:[],cashEur:0}:raw)}})};return {exists:Object.keys(store).length>0,data:()=>store};},set:async(value:Record<string,unknown>,options:{merge:boolean})=>{writes.push(path);if(failAllPersistence||(failPersistence&&!options.merge))throw Error('POST_TRANSPORT_PERSIST_FAILED');store=options.merge?{...store,...value}:value;}})}}) as unknown as ReturnType<typeof import('../server/firebaseAdmin').firebaseAdminServices>,
  evaluate:async()=>{if(evaluateFails)throw Error('private raw');return {generatedAt:date.toISOString(),byKey:{},positions,warnings:[]};},
  notifyDaily:async(input:Parameters<typeof notifyTelegramPortfolioDaily>[0])=>{deliveries.push({kind:'daily',rows:input.rows});return receiptFor(input.rows.map(portfolioDailyRowKey));},
  notifyManagement:async(input:Parameters<typeof notifyTelegramPortfolioManagement>[0])=>{deliveries.push({kind:'changes',rows:input.actionEvents});return receiptFor(input.actionEvents.map(managementEventKey));}
};
const run=(outage=false)=>runPortfolioManagementAlerts({scan:outage?null:{} as AssetUniverseScanResult,marketDate:outage?null:'2026-12-24',defaultCashBenchmarkAnnualPct:2.5},deps);
const reset=()=>{store={};reads=[];writes=[];deliveries=[];failKeys.clear();uncertainKeys.clear();date=new Date('2026-12-26T22:30:00Z');active=true;configured=true;uid='owner';privateChannel=true;privateExists=true;evaluateFails=false;raw=undefined;positions=[position('A','HOLD'),position('B','WATCH'),position('C','DATA_MISSING'),position('D','REDUCE'),position('E','EXIT'),position('F','ADD')];};

reset();failPersistence=true;await run();failPersistence=false;
check(deliveries.length===1&&deliveries[0].rows.length===6,'accepted summary then persistence failure does not emit contradictory warning');
check(store.lastError==='PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED'&&store.lastCompletedSummaryLocalDate===undefined,'failure lacks durable proof of previous receipt');
reset();evaluateFails=true;await run();check(deliveries.length===1&&deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_ALERT_EVALUATION_FAILED','pre-delivery health failure still sends generic notice');
reset();await run();positions[0]=position('A','DATA_MISSING');failPersistence=true;await run();failPersistence=false;
check(deliveries.length===2&&deliveries[1].kind==='daily'&&store.lastError==='PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED','supplementary attempt suppresses contradictory notice');
reset();await run();positions[0]=position('A','EXIT');failPersistence=true;await run();failPersistence=false;
check(deliveries.length===2&&deliveries[1].kind==='changes'&&store.lastError==='PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED','management attempt suppresses contradictory notice');
reset();failAllPersistence=true;const uncertain=await run();failAllPersistence=false;
check(deliveries.length===1&&Object.keys(store).length===0&&uncertain.error==='PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED','full persistence outage does not send extra warning or fabricate receipt');
reset();uncertainKeys.add(portfolioDailyRowKey(rows[0]));failPersistence=true;await run();failPersistence=false;
check(deliveries.length===1&&store.lastError==='PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED','ambiguous transport plus write failure is not an excuse for another warning');
reset();active=false;failPersistence=true;await run();failPersistence=false;
check(deliveries.length===0&&reads.length===0&&writes.length===0,'inactive account cannot receive diagnostic');
console.log('Private receipt failure: '+checks+' assertions PASS; no contradictory extra warning, no live transports');
