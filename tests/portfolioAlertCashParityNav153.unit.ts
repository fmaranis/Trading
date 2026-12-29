import assert from 'node:assert/strict';
import {CashBenchmarkService, assessAgainstCashBenchmark} from '../src/investment/decision/cashBenchmark';
import {runPortfolioManagementAlerts} from '../server/portfolioManagementAlerts';
import {portfolioDailyRowKey, type PortfolioDailyRow} from '../server/telegramNotifier';
import type {AssetUniverseScanResult} from '../src/investment/decision/assetUniverseScanner';
import type {PortfolioPositionHealthResult} from '../src/investment/decision/portfolioPositionHealth';
const key='custodia_cash_benchmark_annual_pct_v1';
const portfolio={portfolioDataVersion:2,holdings:[{ticker:'TEST',shares:1}],funds:[],cashEur:0};
const fixtureDate=new Date('2026-12-29T20:30:00Z');
const cases: Array<[string,number]>=[
 ['null',2.5],['3.1',3.1],['0',0],['50',50],['60',50],['-1',0],['1e0',1],
 ['true',2.5],['false',2.5],['"3.1"',2.5],['[]',2.5],
 ['NaN',2.5],['Infinity',2.5],['invalid',2.5],['',0],['  ',0]
];
let checks=0;
const eq=(a:unknown,b:unknown,label:string)=>{assert.deepEqual(a,b,label);checks++;};
const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window'),oldFetch=globalThis.fetch;
let sent=0, captured:number|null=null, rows:PortfolioDailyRow[]=[], saved:Record<string,unknown>={};
let stored:string|null=null;
try{
 Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:(k:string)=>k===key?stored:null}}});
 globalThis.fetch=async()=>{throw Error('NETWORK_FORBIDDEN_TEST')};
 const deps={
  resolveUid:()=> 'synthetic-owner',firebaseConfigured:()=>true,privateTelegramConfigured:()=>true,now:()=>fixtureDate,
  firebaseServices:()=>({auth:{getUser:async(id:string)=>{eq(id,'synthetic-owner','owner only');return {disabled:false,customClaims:{accessGranted:true}}}},
    db:{doc:(p:string)=>({get:async()=>p.endsWith('/state')?{exists:true,data:()=>({values:{custodia_user_portfolio_v1:JSON.stringify(portfolio),...(stored===null?{}:{[key]:stored})}})}:{exists:false,data:()=>null},set:async(v:Record<string,unknown>)=>{saved=v;}})}}) as unknown as ReturnType<typeof import('../server/firebaseAdmin').firebaseAdminServices>,
  evaluate:async({cashBenchmarkAnnualPct}:{cashBenchmarkAnnualPct:number})=>{
    captured=cashBenchmarkAnnualPct;
    // Real cash-hurdle function, synthetic position. Not a real health/market result.
    const h=assessAgainstCashBenchmark({momentum120Pct:.6,benchmarkAnnualPct:cashBenchmarkAnnualPct,notionalEur:1000,estimatedFeeEur:0});
    const p={key:'TEST',tickerOrIsin:'TEST',label:'Synthetic holding',action:h.passes?'ADD':'WATCH',reason:'Synthetic cash comparison',suggestedReductionPct:null} as PortfolioPositionHealthResult['positions'][number];
    return {generatedAt:fixtureDate.toISOString(),byKey:{TEST:p},positions:[p],warnings:[]};
  },
  notifyDaily:async(input:{rows:PortfolioDailyRow[]})=>{sent++;rows=input.rows;return {deliveredKeys:input.rows.map(portfolioDailyRowKey),retryableKeys:[],uncertainKeys:[]}},
  notifyManagement:async()=>{throw Error('unexpected second delivery')},
 };
 for(const [raw,expected] of cases){
  stored=raw;sent=0;captured=null;rows=[];saved={};
  eq(CashBenchmarkService.load(),expected,'browser parser '+JSON.stringify(raw));
  const result=await runPortfolioManagementAlerts({scan:{} as AssetUniverseScanResult,marketDate:'2026-12-24',defaultCashBenchmarkAnnualPct:3.1},deps);
  eq(result.evaluated,true,'evaluation '+raw);
  const h=assessAgainstCashBenchmark({momentum120Pct:.6,benchmarkAnnualPct:expected,notionalEur:1000,estimatedFeeEur:0});
  eq(rows[0]?.action,h.passes?'ADD':'WATCH','synthetic hurdle row parity '+raw);
  eq(captured,expected,'private evaluator vs browser '+JSON.stringify(raw));
  eq(sent,1,'one mock summary');eq(saved.lastSummaryPendingCount,0,'receipt confirmed');
 }
 // Missing value keeps existing configured scheduling fallback, deliberately
 // distinct from no browser configuration. Existing behavior is not retuned.
 stored=null;sent=0;captured=null;
 const result=await runPortfolioManagementAlerts({scan:{} as AssetUniverseScanResult,marketDate:'2026-12-24',defaultCashBenchmarkAnnualPct:3.1},deps);
 eq(result.evaluated,true,'missing key still evaluates');eq(captured,3.1,'existing configured fallback');eq(sent,1,'one mock summary absent key');
 console.log('NAV153 cash parity: '+checks+' assertions PASS (actual private runner; synthetic evaluator/receipts, no live transport)');
}finally{
 if(oldWindow)Object.defineProperty(globalThis,'window',oldWindow);else delete (globalThis as any).window;
 globalThis.fetch=oldFetch;
}
