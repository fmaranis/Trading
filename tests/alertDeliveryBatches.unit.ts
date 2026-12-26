import assert from 'node:assert/strict';
import {
  formatTelegramOpportunityMessages, formatTelegramManagementMessages, notifyTelegramOpportunity,
  notifyTelegramPortfolioManagement, opportunityEventKey, managementEventKey, TELEGRAM_TEXT_LIMIT,
  type ManagementEvent, type TelegramDeliveryReceipt
} from '../server/telegramNotifier';
import { deliverOpportunityEvents, newOpportunityEvents, nextNotifiedLevels, runDailyOpportunityCheck } from '../server/alertAutomation';
import { planManagementEvents, nextManagementActions } from '../server/portfolioManagementAlerts';
import type { CurrentOpportunityAlert } from '../src/investment/decision';

const marketDate='2025-01-01', evidenceState='SYNTHETIC';
const events=Array.from({length:25},(_,i)=>({assetId:`ID_${i}`,name:`OPP_MARK_${String(i).padStart(2,'0')}`,
  ticker:`FIX_${i}`,level:(i%2?'HIGH_CONVICTION':'GOOD_ENTRY'),reason:'a'.repeat(350),timingState:'ENTRY_READY'})) as unknown as CurrentOpportunityAlert[];
const health=Array.from({length:25},(_,i):ManagementEvent=>({key:`KEY_${i}`,label:`HEALTH_MARK_${String(i).padStart(2,'0')}`,
  tickerOrIsin:`FIX_${i}`,action:['WATCH','ADD','REDUCE','EXIT'][i%4] as ManagementEvent['action'],reason:'x'.repeat(500),suggestedReductionPct:25}));
const oppInput={marketDate,events,evidenceState},healthInput={marketDate,actionEvents:health};
const oppBatches=formatTelegramOpportunityMessages(oppInput),healthBatches=formatTelegramManagementMessages(healthInput);
let checks=0;
function check(name:string,condition:unknown){assert.ok(condition,name);checks++;console.log('PASS',name);}
const originals = { fetch:globalThis.fetch, token:process.env.TELEGRAM_BOT_TOKEN, chat:process.env.TELEGRAM_CHAT_ID };
process.env.TELEGRAM_BOT_TOKEN='synthetic';process.env.TELEGRAM_CHAT_ID='synthetic-chat';
let calls:string[]=[];
let outcomes:Array<'OK'|'REJECT'|'BAD_BODY'|'NETWORK'|'SERVER'|'OK_FALSE'>=[];
function mock(...plan:typeof outcomes) {
  calls=[];outcomes=plan;
  globalThis.fetch=async (url,options)=>{
    assert.equal(String(url),'https://api.telegram.org/botsynthetic/sendMessage','never contact a real service');
    const payload=JSON.parse(String(options?.body));
    assert.equal(payload.chat_id,'synthetic-chat');
    assert.ok(payload.text.length<=TELEGRAM_TEXT_LIMIT);
    calls.push(payload.text);
    const outcome=outcomes.shift()??'OK';
    if(outcome==='NETWORK')throw Error('synthetic timeout');
    if(outcome==='BAD_BODY')return new Response('invalid',{status:200});
    if(outcome==='REJECT')return new Response(JSON.stringify({ok:false,error_code:429}),{status:429});
    if(outcome==='SERVER')return new Response(JSON.stringify({ok:false}),{status:503});
    if(outcome==='OK_FALSE')return new Response(JSON.stringify({ok:false}),{status:200});
    return new Response(JSON.stringify({ok:true,result:{message_id:calls.length}}),{status:200});
  };
}
try {
  for(const [name,batches,keys,marker] of [
    ['opportunity',oppBatches,events.map(opportunityEventKey),'OPP_MARK_'],
    ['management',healthBatches,health.map(managementEventKey),'HEALTH_MARK_']
  ] as const){
    check(name+' multiple complete batches',batches.length>1&&batches.every(b=>b.text.length<=4000&&b.text.includes('NO ORDEN')&&b.text.includes('Consulta el plan')));
    assert.deepEqual(batches.flatMap(b=>b.eventKeys),keys);checks++;
    for(let i=0;i<25;i++){
      const tag=marker+String(i).padStart(2,'0');
      assert.equal(batches.filter(b=>b.text.includes(tag)).length,1,tag);checks++;
    }
    check(name+' correct last marker',batches.at(-1)?.text.includes(marker+'24'));
  }
  const huge={...events[0],name:'😀'.repeat(10000),reason:'🧪'.repeat(10000),ticker:'F-TEST'};
  const hugeBatch=formatTelegramOpportunityMessages({...oppInput,events:[huge,huge]});
  check('long Unicode fields visibly bounded, duplicate key deduplicated',hugeBatch.length===1&&hugeBatch[0].eventKeys.length===1&&hugeBatch[0].text.includes('…')&&hugeBatch[0].text.includes('F-TEST')&&hugeBatch[0].text.includes('Consulta el plan'));
  check('empty signals create zero batches',formatTelegramOpportunityMessages({...oppInput,events:[]}).length===0);
  mock();
  const full=await notifyTelegramOpportunity(oppInput);
  assert.deepEqual(full.deliveredKeys,events.map(opportunityEventKey));checks++;
  check('all opportunities individually confirmed',full.retryableKeys.length===0&&full.uncertainKeys.length===0&&calls.length===oppBatches.length);
  mock();
  const fullHealth=await notifyTelegramPortfolioManagement(healthInput);
  assert.deepEqual(fullHealth.deliveredKeys,health.map(managementEventKey));checks++;
  check('all portfolio health individually confirmed',calls.length===healthBatches.length&&fullHealth.retryableKeys.length===0);
  mock('OK','REJECT');
  const partial=await notifyTelegramOpportunity(oppInput);
  assert.deepEqual(partial.deliveredKeys,oppBatches[0].eventKeys);checks++;
  assert.deepEqual(partial.retryableKeys,oppBatches.slice(1).flatMap(b=>b.eventKeys));checks++;
  check('partial definite failure stops sending subsequent batches',calls.length===2&&partial.uncertainKeys.length===0);
  mock('OK','REJECT');
  let fallback:CurrentOpportunityAlert[]=[];
  const mixed=await deliverOpportunityEvents(events,rows=>notifyTelegramOpportunity({...oppInput,events:rows}),async rows=>{fallback=rows;return true;});
  assert.deepEqual(fallback.map(opportunityEventKey),oppBatches.slice(1).flatMap(b=>b.eventKeys));checks++;
  assert.deepEqual(mixed.map(opportunityEventKey),events.map(opportunityEventKey));checks++;
  check('webhook receives exactly rejected/unattempted, never confirmed Telegram',fallback.length<events.length);
  mock('OK','REJECT');
  const confirmed=await deliverOpportunityEvents(events,rows=>notifyTelegramOpportunity({...oppInput,events:rows}),async()=>false);
  assert.deepEqual(confirmed.map(opportunityEventKey),oppBatches[0].eventKeys);checks++;
  const state=nextNotifiedLevels({},events,confirmed,new Set());
  const retry=newOpportunityEvents(state,events);
  assert.deepEqual(retry.map(opportunityEventKey),oppBatches.slice(1).flatMap(b=>b.eventKeys));checks++;
  mock();
  const second=await deliverOpportunityEvents(retry,rows=>notifyTelegramOpportunity({...oppInput,events:rows}),async()=>false);
  check('same market day manual re-evaluation retries only unconfirmed',newOpportunityEvents(nextNotifiedLevels(state,events,second,new Set()),events).length===0);
  for(const fail of ['NETWORK','BAD_BODY','SERVER','OK_FALSE'] as const){
    mock('OK',fail);fallback=[];
    const result=await deliverOpportunityEvents(events,rows=>notifyTelegramOpportunity({...oppInput,events:rows}),async rows=>{fallback=rows;return true;});
    const uncertain=new Set(oppBatches[1].eventKeys);
    check(fail+' ambiguous batch never immediately sent via webhook or marked confirmed',
      fallback.every(e=>!uncertain.has(opportunityEventKey(e)))&&result.every(e=>!uncertain.has(opportunityEventKey(e)))&&result.length===events.length-uncertain.size);
    check(fail+' uncertain events still pending',newOpportunityEvents(nextNotifiedLevels({},events,result,new Set()),events).every(e=>uncertain.has(opportunityEventKey(e))));
  }
  mock();
  let webCalls=0;
  check('zero events no send', (await deliverOpportunityEvents([],rows=>notifyTelegramOpportunity({...oppInput,events:rows}),async()=>{webCalls++;return true;})).length===0&&webCalls===0&&calls.length===0);
  check('webhook-only works without Telegram', (await deliverOpportunityEvents(events,null,async rows=>rows.length===25)).length===25&&calls.length===0);
  const e=events[0],eHigh={...e,level:'HIGH_CONVICTION'} as CurrentOpportunityAlert;
  check('same asset duplicate/stronger level unique',newOpportunityEvents({},[e,e,eHigh]).length===1&&newOpportunityEvents({},[e,eHigh])[0].level==='HIGH_CONVICTION');
  const lowState=nextNotifiedLevels({},[e],[e],new Set());
  check('GOOD escalates to HIGH',newOpportunityEvents(lowState,[eHigh]).length===1);
  const highState=nextNotifiedLevels(lowState,[eHigh],[eHigh],new Set());
  check('downgrade not repeat',newOpportunityEvents(highState,[e]).length===0);
  check('confirmed non-actionability resets episode',newOpportunityEvents(nextNotifiedLevels(highState,[],[],new Set([e.assetId])),[e]).length===1);
  const mPlan=planManagementEvents(health,{});
  mock('OK','REJECT');const mReceipt=await notifyTelegramPortfolioManagement(healthInput);
  const mState=nextManagementActions({},mPlan.currentActions,mPlan.actionEvents,mReceipt);
  assert.deepEqual(Object.keys(mState),health.slice(0,healthBatches[0].eventKeys.length).map(x=>x.key));checks++;
  const mRetry=planManagementEvents(health,mState);
  check('private portfolio partial state only records confirmed positions',mRetry.actionEvents.length===health.length-healthBatches[0].eventKeys.length);
  mock();const mSecond=await notifyTelegramPortfolioManagement({marketDate,actionEvents:mRetry.actionEvents});
  const mDone=nextManagementActions(mState,mRetry.currentActions,mRetry.actionEvents,mSecond);
  check('private retry does not repeat delivered actions',planManagementEvents(health,mDone).actionEvents.length===0);
  const h=health[0]; const hExit={...h,action:'EXIT' as const};
  check('private WATCH to EXIT new event',planManagementEvents([hExit],{[h.key]:'WATCH'}).actionEvents.length===1);
  check('private identical duplicate does not repeat',planManagementEvents([h,h],{}).actionEvents.length===1);
  assert.throws(()=>planManagementEvents([h,hExit],{}),/ACTION_CONFLICT/);checks++;
  const blank={...h,key:''};check('fallback position key stable',planManagementEvents([blank],{}).actionEvents[0].key===h.tickerOrIsin.toUpperCase());
  const emptyReceipt:TelegramDeliveryReceipt={deliveredKeys:[],retryableKeys:[],uncertainKeys:[]};
  const removed=nextManagementActions({[h.key]:'WATCH'},{},[],emptyReceipt);
  check('private disappearance resets episode',planManagementEvents([h],removed).actionEvents.length===1);
  check('private unexpected receipt key cannot mark an unrelated event',Object.keys(nextManagementActions({},mPlan.currentActions,mPlan.actionEvents,{...emptyReceipt,deliveredKeys:['not-an-event']})).length===0);
  // Actual entry-point concurrency without any market or Firebase access:
  // production with no Firebase config fails closed before touching either.
  const envKeys=['NODE_ENV','FIREBASE_PROJECT_ID','GOOGLE_CLOUD_PROJECT','GCLOUD_PROJECT','FIREBASE_WEB_API_KEY','FIREBASE_APP_ID'] as const;
  const previousEnv=Object.fromEntries(envKeys.map(key=>[key,process.env[key]]));
  try {
    for(const key of envKeys)delete process.env[key];
    process.env.NODE_ENV='production';
    mock();
    const first=runDailyOpportunityCheck(),overlap=runDailyOpportunityCheck();
    check('actual scheduler/manual overlapping calls share one in-process promise',first===overlap);
    await assert.rejects(first,/ALERT_STATE_PERSISTENCE_NOT_CONFIGURED/);checks++;
    const next=runDailyOpportunityCheck();
    check('failed run releases coalescing for subsequent attempt',next!==first);
    await assert.rejects(next,/ALERT_STATE_PERSISTENCE_NOT_CONFIGURED/);checks++;
    check('coalescing fail-closed checks performed no transport',calls.length===0);
  } finally {
    for(const key of envKeys)if(previousEnv[key]===undefined)delete process.env[key];else process.env[key]=previousEnv[key];
  }
  console.log(`Alert batching and state: ${checks} checks PASS; mocked fetch only, no live market / Firebase / Telegram.`);
} finally {
  globalThis.fetch=originals.fetch;
  if(originals.token==null)delete process.env.TELEGRAM_BOT_TOKEN;else process.env.TELEGRAM_BOT_TOKEN=originals.token;
  if(originals.chat==null)delete process.env.TELEGRAM_CHAT_ID;else process.env.TELEGRAM_CHAT_ID=originals.chat;
}
