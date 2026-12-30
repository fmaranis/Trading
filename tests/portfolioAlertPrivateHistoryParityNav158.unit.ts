import assert from 'node:assert/strict';
import { runPortfolioManagementAlerts } from '../server/portfolioManagementAlerts';
import { portfolioDailyRowKey } from '../server/telegramNotifier';
import { PortfolioPositionHealthService, type PortfolioPositionPrivateContext } from '../src/investment/decision/portfolioPositionHealth';
import { PortfolioExecutionHistoryService } from '../src/investment/decision/portfolioExecutionHistory';
import { TaxLotLedgerService } from '../src/investment/decision/spanishTaxModel';
import { migrateUserPortfolioState } from '../src/investment/decision/userPortfolio';
import type { AssetUniverseScanResult } from '../src/investment/decision/assetUniverseScanner';
const H='custodia_portfolio_execution_history_v1',L='custodia_spanish_tax_lots_v1';
const portfolio=migrateUserPortfolioState({portfolioDataVersion:2,holdings:[{ticker:'SYNTH.DE',shares:10},{ticker:'OTHER.DE',shares:5}],funds:[],cashEur:0,updatedAt:'2026-12-24'});
const bars=Array.from({length:320},(_,i)=>{const close=100+Math.sin(i/15)*8+i/7;return {timestamp:new Date(Date.UTC(2025,0,1+i)).toISOString(),open:close,high:close*1.01,low:close*.99,close,volume:1000}});
const assets=[{assetId:'OPEN_SYNTH_EU',ticker:'SYNTH.DE',name:'Synthetic company',category:'EUROPE_EQUITY',currency:'EUR',instrumentType:'ETF',currentDiscoveryQuoteType:'EQUITY'},{assetId:'OPEN_OTHER_EU',ticker:'OTHER.DE',name:'Other synthetic company',category:'EUROPE_EQUITY',currency:'EUR',instrumentType:'ETF',currentDiscoveryQuoteType:'EQUITY'}];
const candidates=assets.map(asset=>({asset,status:'ACCEPTED',bars:320,asOfDate:bars.at(-1)!.timestamp.slice(0,10),lastClose:bars.at(-1)!.close,momentum20Pct:2,momentum60Pct:6,momentum120Pct:12,annualizedVolatilityPct:10,maxDrawdownPct:10,score:10}));
const dataset={timeframe:'1d',assets:assets.map(asset=>({assetId:asset.assetId,ticker:asset.ticker,name:asset.name,currency:'EUR',bars,provenance:{sourceType:'SYNTHETIC',provider:'unit-test',isReproducible:true}}))};
const scan={candidates,selected:candidates,acceptedDataset:dataset,dataset,scanned:2,accepted:2,rejected:0,rejectionCounts:{}} as unknown as AssetUniverseScanResult;
const lots=[{shares:10,acquisitionDate:'2025-01-01',acquisitionCostEur:1000}],other=[{shares:5,acquisitionDate:'2025-02-01',acquisitionCostEur:500}];
const history=[{id:'later',appliedAt:'2025-09-01',action:'BUY_ETF',targetTicker:'SYNTH.DE',category:'UNKNOWN',amountEur:1000,shares:10,feeEur:1},{id:'early',appliedAt:'2025-02-01',action:'BUY_ETF',targetTicker:'OTHER.DE',category:'UNKNOWN',amountEur:500,shares:5,feeEur:0}];
const cases:{label:string,values:Record<string,string>}[]=[
 {label:'valid unsorted history and two lots',values:{[H]:JSON.stringify(history),[L]:JSON.stringify({'SYNTH.DE':lots,'OTHER.DE':other})}},
 {label:'normalized duplicate later empty',values:{[L]:JSON.stringify({' synth.de ':lots,'SYNTH.DE':[],'OTHER.DE':other})}},
 {label:'normalized duplicate later nonarray',values:{[L]:JSON.stringify({' synth.de ':lots,'SYNTH.DE':{},'OTHER.DE':other})}},
 {label:'null lot invalidates stored ledger per browser parser',values:{[L]:JSON.stringify({'SYNTH.DE':[...lots,null],'OTHER.DE':other})}},
 {label:'duplicate later invalid date or zero shares',values:{[L]:JSON.stringify({'synth.de':lots,'SYNTH.DE':[{shares:0,acquisitionDate:'2025-01-01',acquisitionCostEur:0}], 'OTHER.DE':other})}},
 {label:'legacy numeric strings and missing category',values:{[H]:JSON.stringify([{id:'legacy',appliedAt:'2025-03-01',action:'BUY_ETF',targetTicker:'SYNTH.DE',shares:'10',amountEur:'1000',feeEur:'1'}]),[L]:JSON.stringify({' synth.de ':[{shares:'10',acquisitionDate:'2025-01-01',acquisitionCostEur:'1000'}]})}},
 {label:'corrupt / absent data',values:{[H]:'[invalid',[L]:'null'}},
 {label:'no data',values:{}},
];
let values:Record<string,string>={},reads=0,checks=0;
const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window'),oldFetch=globalThis.fetch;
const eq=(a:unknown,b:unknown,label:string)=>{assert.deepEqual(a,b,label);checks++};
try {
 Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:(key:string)=>{reads++;return values[key]??null}}}});
 globalThis.fetch=async()=>{throw Error('NETWORK_FORBIDDEN_TEST')};
 for(const test of cases){
  values={custodia_user_portfolio_v1:JSON.stringify(portfolio),...test.values};
  const browserContext={executionHistory:PortfolioExecutionHistoryService.load(),taxLotsByTicker:TaxLotLedgerService.loadAll()};
  const browser=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5);
  reads=0;let captured:PortfolioPositionPrivateContext|null=null,server:Awaited<ReturnType<typeof PortfolioPositionHealthService.evaluate>>|null=null,sent=0;
  const result=await runPortfolioManagementAlerts({scan,marketDate:'2025-11-16',defaultCashBenchmarkAnnualPct:2.5},{
   resolveUid:()=> 'synthetic-only',firebaseConfigured:()=>true,privateTelegramConfigured:()=>true,now:()=>new Date('2026-12-30T00:00:00Z'),
   firebaseServices:()=>({auth:{getUser:async()=>({disabled:false,customClaims:{accessGranted:true}})},db:{doc:(p:string)=>({get:async()=>p.endsWith('/state')?{exists:true,data:()=>({values})}:{exists:false,data:()=>null},set:async()=>undefined})}}) as unknown as ReturnType<typeof import('../server/firebaseAdmin').firebaseAdminServices>,
   evaluate:async({portfolio,scan,cashBenchmarkAnnualPct,executionHistory,taxLots})=>{
    captured={executionHistory,taxLotsByTicker:taxLots};
    server=await PortfolioPositionHealthService.evaluate(portfolio,scan,cashBenchmarkAnnualPct,captured);
    return server;
   },
   notifyDaily:async({rows})=>{sent++;return{deliveredKeys:rows.map(portfolioDailyRowKey),retryableKeys:[],uncertainKeys:[]}},
   notifyManagement:async()=>{throw Error('UNEXPECTED_SECOND_DELIVERY')}
  });
  assert(captured&&server);
  const a=server as Awaited<ReturnType<typeof PortfolioPositionHealthService.evaluate>>;
  eq(result.evaluated,true,test.label);eq(sent,1,'mock receipt only');eq(reads,0,'server context must never read local/private data');
  eq(captured,browserContext,'exact stored context parity '+test.label);eq(a.positions,browser.positions,'exact health parity '+test.label);eq(a.warnings,browser.warnings,'exact warning parity '+test.label);
 }
 console.log('NAV158 '+checks+' assertions PASS: actual private runner and real health, no network/real alerts');
}finally{if(oldWindow)Object.defineProperty(globalThis,'window',oldWindow);else delete (globalThis as any).window;globalThis.fetch=oldFetch;}
