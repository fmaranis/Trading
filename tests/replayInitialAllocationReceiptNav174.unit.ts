import assert from'node:assert/strict';
import {buildReplayChunkReceipt,replayChunkReceiptMatches} from '../src/investment/decision/replayChunkReceipt';
import {REPLAY_AUDIT_VALUATION_VERSION} from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
const messages:any[]=[];let requests=0;globalThis.fetch=async()=>{requests++;throw Error('NETWORK_DISABLED')};
const scope={onmessage:null as any,postMessage:(msg:unknown)=>messages.push(msg)};
Object.defineProperty(globalThis,'self',{value:scope,configurable:true});
Object.defineProperty(globalThis,'BroadcastChannel',{value:undefined,configurable:true});
await import('../src/workers/historicalReplayAudit.worker');
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
const core:AssetUniverseItem={assetId:'FUND_VANGUARD_GLOBAL',ticker:'SYNTH_GLOBAL',isin:'SYNTH_GLOBAL',name:'Synthetic Global',currency:'EUR',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND'};
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...core,bars:Array.from({length:310},(_,i)=>({timestamp:date(i)+'T00:00:00Z',open:40+i/10,high:40+i/10,low:40+i/10,close:40+i/10,volume:1000})),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:core.ticker,datasetFingerprint:'NAV170',isReproducible:true}}]};
const config={startDate:date(300),frequency:'MONTHLY' as const,initialCapitalEur:1000,cashBenchmarkMode:'FIXED_USER_RATE' as const,cashBenchmarkAnnualPct:0,valuationTaxSettings:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}};

const second:AssetUniverseItem={...core,assetId:'FUND_SYNTH_2',ticker:'SYNTH_2',isin:'SYNTH_2',name:'Synthetic 2',category:'EUROPE_EQUITY'};
const mk=(item:AssetUniverseItem,gaps:number[])=>({...dataset.assets[0],...item,bars:dataset.assets[0].bars.filter((_,i)=>!gaps.includes(i)).map(b=>({...b,open:b.open*2,high:b.high*2,low:b.low*2,close:b.close*2})),provenance:{...dataset.assets[0].provenance,symbol:item.ticker}});
const mixed:MultiAssetDataset={...dataset,assets:[mk(core,[300]),mk(second,[301])]};
let n=0,id=0;
for(const mode of ['HOLD_ONLY','CUSTODIA_ENGINE'] as const)for(const source of ['ZERO','MANUAL','CURRENT_PORTFOLIO'] as const)for(const cashOnly of [false,true]){
 if(source==='ZERO'&&cashOnly)continue;
 const initialPortfolio=source==='ZERO'?undefined:{source,cashEur:cashOnly?1000:300,allocations:cashOnly?[]:[{assetId:core.assetId,amountEur:500},{assetId:second.assetId,amountEur:200}]};
 const cfg={...config,simulationMode:mode,initialPortfolioSource:source,initialPortfolio};
 await scope.onmessage({data:{...cfg,type:'INIT',engineValuationVersion:REPLAY_AUDIT_VALUATION_VERSION,dataset:mixed,catalog:[core,second],riskProfile:'MEDIUM',horizonYears:3,minimumBars:252,taxSettings:cfg.valuationTaxSettings}});
 const runId=++id,requestedEndDate=date(312),receipt=buildReplayChunkReceipt(runId,requestedEndDate,cfg,mixed);
 await scope.onmessage({data:{type:'RUN',runId,endDate:requestedEndDate,verifyEconomicParity:mode==='CUSTODIA_ENGINE'}});
 const response=messages.at(-1),r=response.result;
 assert.equal(response.type,'RESULT',source+' '+mode+' '+cashOnly+' '+response.error);
 assert.ok(replayChunkReceiptMatches(receipt,response));n++;
 const initial=r.signals.filter((s:any)=>s.isInitialAllocation);assert.equal(initial.length,initialPortfolio&&!cashOnly?2:0);n++;
 const check=(signals:any[],caseName:string)=>{assert.equal(replayChunkReceiptMatches(receipt,{...response,result:{...r,signals}}),false,caseName);n++;};
 if(initial.length){
  const rest=r.signals.filter((s:any)=>!s.isInitialAllocation),a=initial[0],b=initial[1];
  assert.ok(replayChunkReceiptMatches(receipt,{...response,result:{...r,signals:[b,a,...rest]}}));n++;
  check([b,...rest],'missing');
  check([a,b,a,...rest],'duplicate');
  check([{...a,isInitialAllocation:false},b,...rest],'unflagged');
  check([{...a,notionalEur:400,recommendedAmountEur:400,unitsDelta:400/a.executionPriceEur},{...b,notionalEur:300,recommendedAmountEur:300,unitsDelta:300/b.executionPriceEur},...rest],'same total, wrong distribution');
  for(const [field,value] of Object.entries({assetId:'OTHER',notionalEur:a.notionalEur+1,unitsDelta:a.unitsDelta+1,executionPriceEur:a.executionPriceEur*2,executionDate:date(300),signalDate:date(300),executed:false,action:'ADD',feeEur:1,estimatedTaxEur:1,realizedGainEur:1,taxDeferredTransferEur:1,recommendedAmountEur:a.recommendedAmountEur+1,targetWeight:.1,currentWeight:.1,id:'invalid'}))check([{...a,[field]:value},b,...rest],field);
 }else check([{id:'fake',isInitialAllocation:true,assetId:core.assetId,notionalEur:1},...r.signals],'unexpected initial');
 await scope.onmessage({data:{type:'RESET'}});assert.equal(messages.at(-1).type,'RESET_DONE');
}
assert.equal(requests,0);console.log('NAV174 initial allocation receipt actual worker',n,'checks; no market requests');
