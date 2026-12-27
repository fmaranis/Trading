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

let store:Record<string,any>={}, reads:string[]=[], writes:string[]=[], active=true, configured=true, uid:string|null='owner', privateChannel=true;
let date=new Date('2026-12-26T22:30:00Z'), raw:unknown=undefined, privateExists=true, evaluateFails=false;
let deliveries: Array<{kind:string,rows:PortfolioDailyRow[]|ManagementEvent[]}>=[];
let failKeys=new Set<string>(),uncertainKeys=new Set<string>();
const receiptFor=(keys:string[]):TelegramDeliveryReceipt=>({deliveredKeys:keys.filter(k=>!failKeys.has(k)&&!uncertainKeys.has(k)),retryableKeys:keys.filter(k=>failKeys.has(k)),uncertainKeys:keys.filter(k=>uncertainKeys.has(k))});
const deps={
  resolveUid:()=>uid, firebaseConfigured:()=>configured, privateTelegramConfigured:()=>privateChannel, now:()=>date,
  firebaseServices:()=>({auth:{getUser:async(id:string)=>{assert.equal(id,'owner');return {disabled:!active,customClaims:{accessGranted:true}}}},
    db:{doc:(path:string)=>({get:async()=>{reads.push(path);if(path.endsWith('/state'))return {exists:privateExists,data:()=>({values:{custodia_user_portfolio_v1:JSON.stringify(raw===undefined?{portfolioDataVersion:2,holdings:positions.map(p=>({ticker:p.key,shares:1})),funds:[],cashEur:0}:raw)}})};return {exists:Object.keys(store).length>0,data:()=>store};},set:async(value:Record<string,unknown>,options:{merge:boolean})=>{writes.push(path);store=options.merge?{...store,...value}:value;}})}}) as unknown as ReturnType<typeof import('../server/firebaseAdmin').firebaseAdminServices>,
  evaluate:async()=>{if(evaluateFails)throw Error('private raw');return {generatedAt:date.toISOString(),byKey:{},positions,warnings:[]};},
  notifyDaily:async(input:Parameters<typeof notifyTelegramPortfolioDaily>[0])=>{deliveries.push({kind:'daily',rows:input.rows});return receiptFor(input.rows.map(portfolioDailyRowKey));},
  notifyManagement:async(input:Parameters<typeof notifyTelegramPortfolioManagement>[0])=>{deliveries.push({kind:'changes',rows:input.actionEvents});return receiptFor(input.actionEvents.map(managementEventKey));}
};
const run=(outage=false)=>runPortfolioManagementAlerts({scan:outage?null:{} as AssetUniverseScanResult,marketDate:outage?null:'2026-12-24',defaultCashBenchmarkAnnualPct:2.5},deps);
const reset=()=>{store={};reads=[];writes=[];deliveries=[];failKeys.clear();uncertainKeys.clear();date=new Date('2026-12-26T22:30:00Z');active=true;configured=true;uid='owner';privateChannel=true;privateExists=true;evaluateFails=false;raw=undefined;positions=[position('A','HOLD'),position('B','WATCH'),position('C','DATA_MISSING'),position('D','REDUCE'),position('E','EXIT'),position('F','ADD')];};
await run();
check(deliveries.length===1&&deliveries[0].kind==='daily'&&deliveries[0].rows.length===6,'actual private daily entrypoint sends all positions');
check(store.lastCompletedSummaryLocalDate==='2026-12-26'&&store.lastConfirmedEventCount===4&&store.lastPendingEventCount===4,'receipt reflects four action events, all positions complete');
assert.deepEqual(store.lastDeliveredActions,{B:'WATCH',D:'REDUCE',E:'EXIT',F:'ADD'});checks++;
await run();check(deliveries.length===1,'same day unchanged no duplicate');
positions[1]=position('B','EXIT');await run();
check(deliveries.length===2&&deliveries[1].kind==='changes'&&deliveries[1].rows.length===1&&deliveries[1].rows[0].action==='EXIT','same-day genuinely changed position alerts');
positions[1]=position('B','DATA_MISSING');await run();positions[1]=position('B','EXIT');await run();
check(deliveries.length===4&&deliveries[2].kind==='daily'&&deliveries[2].rows[0].action==='DATA_MISSING'&&deliveries[3].kind==='daily'&&deliveries[3].rows[0].action==='EXIT'&&store.lastDeliveredActions.B==='EXIT','missing and recovery are daily updates, not duplicate management episode');
date=new Date('2026-12-27T00:01:00+01:00');await run();
check(deliveries.length===5&&deliveries[4].kind==='daily'&&store.lastCompletedSummaryLocalDate==='2026-12-27','Madrid date advances despite same market date');

reset();uncertainKeys.add(portfolioDailyRowKey(rows[3]));failKeys.add(portfolioDailyRowKey(rows[0]));await run();
check(store.lastCompletedSummaryLocalDate===null&&store.lastSummaryPendingCount===2&&store.lastConfirmedEventCount===3,'partial daily receipt not complete, no duplicate fallback');
check(deliveries.length===1,'no immediate second transport on uncertain daily receipt');
uncertainKeys.clear();failKeys.clear();await run();
check(deliveries.length===2&&deliveries[1].kind==='daily'&&deliveries[1].rows.map(r=>r.key).join(',')==='A,D'&&store.lastCompletedSummaryLocalDate==='2026-12-26','retry only unconfirmed rows including HOLD');
await run();check(deliveries.length===2,'all confirmed, no repeat');

reset();positions=[];await run();check(deliveries.length===1&&deliveries[0].rows[0].action==='EMPTY'&&store.lastCompletedSummaryLocalDate==='2026-12-26','empty real synced portfolio explicit');
reset();positions=[position('A','HOLD')];await run();check(deliveries.length===1&&deliveries[0].rows[0].action==='HOLD','all HOLD still sends');
reset();positions=[position('A','DATA_MISSING')];await run();check(deliveries.length===1&&deliveries[0].rows[0].action==='DATA_MISSING','all missing data still sends');
reset();privateExists=false;await run();check(deliveries.length===1&&deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastUnavailableNoticeLocalDate==='2026-12-26'&&!store.lastCompletedSummaryLocalDate,'missing sync sends generic private diagnostic, not false empty summary');
await run();check(deliveries.length===1,'unavailable warning once per day');
privateExists=true;await run();check(deliveries.length===2&&deliveries[1].rows.length===6,'same-day recovery sends real summary');
reset();raw={holdings:[],funds:[]};await run();check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_STATE_NEEDS_SYNC','legacy raw cannot inject baseline holdings');
reset();raw={portfolioDataVersion:1,holdings:[],funds:[]};await run();check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_STATE_NEEDS_SYNC','explicit legacy version rejected');
reset();raw={portfolioDataVersion:2,holdings:[{ticker:'X',shares:1}],funds:[]};positions=[];await run();check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_HEALTH_COVERAGE_INCOMPLETE','incomplete health cannot appear as zero positions');
reset();raw={portfolioDataVersion:2,holdings:[{}],funds:[]};await run();check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_STATE_INVALID','invalid portfolio not misreported empty');
reset();active=false;await run();check(deliveries.length===0&&reads.length===0&&writes.length===0,'inactive account no private reads or sends');
reset();uid=null;await run();check(deliveries.length===0&&reads.length===0&&writes.length===0,'unknown UID no sends');
reset();privateChannel=false;await run();check(deliveries.length===0&&reads.length===0&&writes.length===0,'group/nonprivate channel no portfolio access');
reset();evaluateFails=true;await run();check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_ALERT_EVALUATION_FAILED','failed health evaluation explicit generic warning');
reset();await run(true);check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastMarketDate===null&&store.lastError==='PORTFOLIO_MARKET_EVIDENCE_UNAVAILABLE'&&reads.every(path=>!path.endsWith('/state')),'total market outage gives generic private notice without reading positions or fabricating date');
check(reads.every(path=>path.startsWith('users/owner/private/'))&&writes.every(path=>path==='users/owner/private/portfolioAlertAutomation'),'only exact user-private documents');


// A reused holding record is not proof of receipt for the newly edited ISIN.
const fund=(id:string,isin:string)=>({id,isin,name:'Fixture '+isin,category:'OTHER',investedEur:100,units:10,acquisitionDate:'2024-01-01',transferable:true});
const oldFund=fund('fixture-fund','IE00B03HD191'),newFund=fund('fixture-fund','IE00B5456744'),other=fund('fixture-other','IE0004ZP1ND3');
function syncFunds(funds:ReturnType<typeof fund>[], actions:PortfolioDailyRow['action'][]){
 raw={portfolioDataVersion:2,holdings:[],funds,cashEur:0};
 positions=funds.map((f,i)=>({...position(f.id,actions[i]),tickerOrIsin:f.isin,label:f.name}));
}
reset();syncFunds([oldFund],['WATCH']);await run();
check(store.lastDeliveredIdentifiers[oldFund.id]===oldFund.isin,'receipt records exact instrument in private state');
syncFunds([newFund],['WATCH']);await run();
check(deliveries.length===2&&deliveries[1].kind==='changes'&&deliveries[1].rows[0].tickerOrIsin===newFund.isin&&store.lastDeliveredIdentifiers[newFund.id]===newFund.isin,'same action on edited ISIN requires its own confirmed change');
await run();check(deliveries.length===2,'unchanged new ISIN not repeated');
reset();syncFunds([oldFund,other],['WATCH','HOLD']);failKeys.add(portfolioDailyRowKey(positions[1] as unknown as PortfolioDailyRow));await run();
check(store.lastSummaryPendingCount===1,'first partial summary');
failKeys.clear();syncFunds([newFund,other],['WATCH','HOLD']);await run();
check(deliveries[1].rows.map(r=>r.tickerOrIsin).join(',')===[newFund.isin,other.isin].join(',')&&store.lastCompletedSummaryLocalDate==='2026-12-26','partial summary never inherits receipt across instrument edit');
reset();syncFunds([newFund],['WATCH']);positions[0]={...positions[0],tickerOrIsin:oldFund.isin};await run();
check(deliveries[0].rows[0].action==='UNAVAILABLE'&&store.lastError==='PORTFOLIO_HEALTH_COVERAGE_INCOMPLETE','wrong instrument under matching record ID fails closed');
reset();syncFunds([oldFund],['WATCH']);await run();delete store.lastDeliveredIdentifiers;
syncFunds([newFund],['WATCH']);await run();
check(deliveries.length===2&&store.lastDeliveredIdentifiers[newFund.id]===newFund.isin,'legacy instrument-less receipt cannot suppress edited fund');
reset();syncFunds([oldFund,other],['WATCH','HOLD']);failKeys.add(portfolioDailyRowKey(positions[1] as unknown as PortfolioDailyRow));await run();
store.summaryDeliveredKeys=[JSON.stringify([oldFund.id,'WATCH'])];failKeys.clear();syncFunds([newFund,other],['WATCH','HOLD']);await run();
check(deliveries[1].rows.length===2&&deliveries[1].rows[0].tickerOrIsin===newFund.isin,'legacy partial daily key cannot stand in for proof');
reset();syncFunds([oldFund,fund('fixture-second',oldFund.isin)],['WATCH','WATCH']);await run();
check(deliveries[0].rows.length===2&&Object.keys(store.lastDeliveredIdentifiers).length===2,'two positions in same ISIN retain separate receipts');
reset();syncFunds([oldFund],['WATCH']);await run();
positions[0]={...positions[0],tickerOrIsin:'  '+oldFund.isin.toLowerCase()+'  '};await run();
check(deliveries.length===1,'normalization does not cause a duplicate alert');
// A completed daily summary cannot silently continue to report MANTENER after data disappears.
reset();positions=[position('A','HOLD')];await run();
positions[0]=position('A','DATA_MISSING');await run();
check(deliveries.length===2&&deliveries[1].kind==='daily'&&deliveries[1].rows[0].action==='DATA_MISSING','same-day HOLD to missing data must be reported');
await run();check(deliveries.length===2,'unchanged missing not repeatedly sent');
positions[0]=position('A','HOLD');uncertainKeys.add(portfolioDailyRowKey(positions[0] as unknown as PortfolioDailyRow));await run();
check(store.lastSummaryPendingCount===1&&deliveries.length===3&&JSON.parse(store.summaryDeliveredKeys[0])[2]==='DATA_MISSING','uncertain recovery does not confirm new health');
uncertainKeys.clear();await run();check(deliveries.length===4&&store.lastSummaryPendingCount===0&&JSON.parse(store.summaryDeliveredKeys[0])[2]==='HOLD','confirmed recovery replaces earlier receipt');
await run();check(deliveries.length===4,'confirmed recovery not duplicated');
positions[0]=position('A','DATA_MISSING');await run();check(deliveries.length===5&&store.lastSummaryPendingCount===0,'new outage after confirmed recovery sends again');
reset();positions=[position('A','HOLD')];await run();store.summaryDeliveredKeys.push(portfolioDailyRowKey(position('A','DATA_MISSING') as unknown as PortfolioDailyRow));await run();check(deliveries.length===2&&store.summaryDeliveredKeys.length===1,'ambiguous legacy multiple daily receipts refreshed once');
await run();check(deliveries.length===2,'legacy refresh does not repeat');

// A newly added position has never appeared in the already-confirmed daily snapshot.
reset();positions=[position('A','HOLD')];await run();
positions.push(position('NEW','HOLD'));await run();
check(store.lastEvaluatedPositionCount===2,'second evaluation saw the new position');
check(deliveries.length===2&&deliveries[1].rows.some(r=>r.key==='NEW'),'same-day new HOLD position must not be silently omitted');
check(store.lastSummaryPendingCount===0&&deliveries[1].rows.length===1,'only new position included');
await run();check(deliveries.length===2,'new HOLD not duplicated');
positions.push(position('MISSING','DATA_MISSING'));uncertainKeys.add(portfolioDailyRowKey(positions[2] as unknown as PortfolioDailyRow));await run();
check(store.lastSummaryPendingCount===1&&deliveries.length===3&&deliveries[2].rows.length===1,'uncertain supplement stays pending without fallback');
uncertainKeys.clear();await run();check(store.lastSummaryPendingCount===0&&deliveries.length===4&&deliveries[3].rows[0].key==='MISSING','next evaluation retries only missing supplement');
positions[0]=position('A','EXIT');await run();positions[0]=position('A','HOLD');await run();
check(deliveries.length===6&&deliveries[4].kind==='changes'&&deliveries[5].kind==='daily'&&deliveries[5].rows[0].action==='HOLD','management change and return to HOLD both communicated');
positions.push(position('NEWEXIT','EXIT'));await run();check(deliveries.length===7&&deliveries[6].kind==='changes'&&store.lastSummaryPendingCount===0,'new management identity confirmed only once');
positions=[];await run();check(deliveries.length===8&&deliveries[7].rows[0].action==='EMPTY','new empty snapshot explicit');
await run();check(deliveries.length===8,'empty snapshot not duplicated');
reset();syncFunds([oldFund],['HOLD']);await run();syncFunds([newFund],['HOLD']);await run();
check(deliveries.length===2&&deliveries[1].rows[0].tickerOrIsin===newFund.isin,'edited ISIN HOLD requires own supplement');
check(formatTelegramPortfolioDailyMessages({...dailyInput,supplementary:true})[0].text.includes('AMPLIACIÓN DEL RESUMEN'),'supplement header identifies partial snapshot');

// A scanner's global reference date is not the date of each position.
reset();positions=[{...position('A','HOLD'),source:'UNIVERSE_SCAN',currentUnitPrice:100},{...position('B','WATCH'),source:'ARBITRARY_REAL_SERIES',currentUnitPrice:80}];
const dateScan={candidates:[{asset:{assetId:'asset-A',ticker:'A',instrumentType:'ETF'},status:'ACCEPTED',bars:1,asOfDate:'2026-12-23',lastClose:100}],acceptedDataset:{assets:[{assetId:'asset-A',ticker:'A',provenance:{sourceType:'REAL'},bars:[{timestamp:'2026-12-23T00:00:00.000Z',close:100}]}]}} as unknown as AssetUniverseScanResult;
await runPortfolioManagementAlerts({scan:dateScan,marketDate:'2026-12-24',defaultCashBenchmarkAnnualPct:2.5},deps);
const dated=deliveries[0].rows as PortfolioDailyRow[];
const datedText=formatTelegramPortfolioDailyMessages({...dailyInput,rows:dated,totalPositions:2}).map(b=>b.text).join('\n');
check(datedText.includes('Histórico hasta: 2026-12-23')&&datedText.includes('Fecha de histórico: no acreditada'),'daily digest exposes per-position evidence label, not a global date assumption');
check(dated[0].historicalLabelDate==='2026-12-23'&&dated[1].historicalLabelDate===null,'only exact scanner position label carried');
positions[0]={...positions[0],action:'EXIT'};await runPortfolioManagementAlerts({scan:dateScan,marketDate:'2026-12-24',defaultCashBenchmarkAnnualPct:2.5},deps);
const datedChanges=deliveries[1].rows as ManagementEvent[];
check(deliveries[1].kind==='changes'&&formatTelegramManagementMessages({marketDate:'2026-12-24',actionEvents:datedChanges})[0].text.includes('Histórico hasta: 2026-12-23'),'same label carried by actual management event');
const keysBefore=managementEventKey(datedChanges[0]),keysAfter=managementEventKey({...datedChanges[0],historicalLabelDate:'2026-12-24'});
check(keysBefore===keysAfter,'date does not change management episode identity');
check(portfolioDailyRowKey(dated[0])===portfolioDailyRowKey({...dated[0],historicalLabelDate:'2026-12-24'}),'date does not force duplicate daily notification');
const correct=positions[0];
function rejectDate(label:string,mutate:(s:any,p:any)=>void,date='2026-12-24'){
 const s=structuredClone(dateScan),p=structuredClone(correct);mutate(s,p);check(portfolioAlertEvidenceDate(s,p,date)===null,label);
}
rejectDate('missing date',s=>{s.candidates[0].asOfDate=null});
rejectDate('impossible date',s=>{s.candidates[0].asOfDate='2026-02-31';s.acceptedDataset.assets[0].bars[0].timestamp='2026-02-31T00:00:00.000Z'});
rejectDate('data date after market reference',()=>{},'2026-12-22');
rejectDate('different candidate close',s=>{s.candidates[0].lastClose=99});
rejectDate('different health price',(_s,p)=>{p.currentUnitPrice=99});
rejectDate('candidate duplicate',s=>{s.candidates.push(structuredClone(s.candidates[0]))});
rejectDate('series duplicate',s=>{s.acceptedDataset.assets.push(structuredClone(s.acceptedDataset.assets[0]))});
rejectDate('wrong ticker',s=>{s.acceptedDataset.assets[0].ticker='Z'});
rejectDate('wrong provenance',s=>{s.acceptedDataset.assets[0].provenance.sourceType='SYNTHETIC'});
rejectDate('wrong count',s=>{s.candidates[0].bars=2});
rejectDate('out of order series',s=>{s.candidates[0].bars=2;s.acceptedDataset.assets[0].bars.unshift({timestamp:'2026-12-24T00:00:00.000Z',close:99})});
rejectDate('malformed other candidate cannot block alert',s=>{s.candidates.unshift(null)});
rejectDate('ambiguous unqualified timestamp',s=>{s.acceptedDataset.assets[0].bars[0].timestamp='2026-12-23 00:00:00'});
rejectDate('not accepted',s=>{s.candidates[0].status='REJECTED'});
rejectDate('missing position',(_s,p)=>{p.action='DATA_MISSING'});
rejectDate('direct fallback no label available',(_s,p)=>{p.source='ARBITRARY_REAL_SERIES'});
rejectDate('fund alias not exact ISIN',s=>{s.candidates[0].asset.instrumentType='MUTUAL_FUND';s.candidates[0].asset.isin='IE00B03HD191'});
const injected=formatTelegramPortfolioDailyMessages({...dailyInput,rows:[{...dated[0],historicalLabelDate:'PRIVATE_TOKEN'}],totalPositions:1})[0].text;
check(injected.includes('Fecha de histórico: no acreditada')&&!injected.includes('PRIVATE_TOKEN'),'formatter refuses arbitrary dates');

const env={token:process.env.TELEGRAM_BOT_TOKEN,chat:process.env.TELEGRAM_CHAT_ID,fetch:globalThis.fetch};
let sends=0;
try{
  process.env.TELEGRAM_BOT_TOKEN='synthetic';process.env.TELEGRAM_CHAT_ID='-1234567';
  globalThis.fetch=async()=>{sends++;throw Error('unexpected network')};
  const blocked=await notifyTelegramPortfolioDaily(dailyInput);
  check(blocked.deliveredKeys.length===0&&blocked.retryableKeys.length===6&&sends===0,'real notifier blocks group ID');
  process.env.TELEGRAM_CHAT_ID='1234567';
  globalThis.fetch=async (url,options)=>{sends++;assert.equal(url,'https://api.telegram.org/botsynthetic/sendMessage');const p=JSON.parse(String(options?.body));assert.equal(p.chat_id,'1234567');assert.ok(p.text.includes('MANTENER'));return Response.json({ok:true,result:{message_id:sends}})};
  const sent=await notifyTelegramPortfolioDaily(dailyInput);
  check(sent.deliveredKeys.length===6&&sends===1,'actual notifier synthetic positive private ID, all receipts');
}finally{
  globalThis.fetch=env.fetch;
  if(env.token===undefined)delete process.env.TELEGRAM_BOT_TOKEN;else process.env.TELEGRAM_BOT_TOKEN=env.token;
  if(env.chat===undefined)delete process.env.TELEGRAM_CHAT_ID;else process.env.TELEGRAM_CHAT_ID=env.chat;
}
console.log(`Private daily summary: ${checks} checks PASS; no actual portfolio, Firebase, providers or Telegram.`);
