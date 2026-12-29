import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {DynamicHistoricalReplayEngine} from '../src/investment/decision/dynamicHistoricalReplay';
import {REPLAY_AUDIT_VALUATION_VERSION,hasCurrentReplayAuditValuation} from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../src/investment/decision/portfolioDecisionEngine';
const path='src/components/HistoricalReplayProgressivePanel.tsx';
function extract(text:string){
 const sf=ts.createSourceFile('panel.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const f=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&['latestPrice','buildPositionSummaries'].includes(s.name?.text??'')).map(s=>s.getText(sf)).join('\n');
 return new Function('catalogueLabel',ts.transpileModule(f,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText+'\nreturn buildPositionSummaries;')((_:string,t:string)=>t);
}
const actual=extract(readFileSync(path,'utf8'));
let n=0;const eq=(a:any,b:any)=>{assert.deepEqual(a,b);n++};const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);n++};const check=(x:unknown)=>{assert.ok(x);n++};
const op=(id:string,executionDate:string,unitsDelta:number,notionalEur:number,feeEur=0,realizedGainEur=0,estimatedTaxEur=0,taxDeferredTransferEur=0)=>({id,assetId:'A',ticker:'A',signalDate:executionDate,executionDate,unitsDelta,notionalEur,feeEur,realizedGainEur,estimatedTaxEur,taxDeferredTransferEur,executionPriceEur:notionalEur/Math.abs(unitsDelta),action:unitsDelta>0?'BUY':'REDUCE'});
const mkScan=(px:number[])=>({acceptedDataset:{assets:[{assetId:'A',bars:px.map((close,i)=>({timestamp:'2024-01-0'+(i+2),close}))}]}});
const ops=[op('1','2024-01-02',10,1000,2),op('2','2024-01-03',10,2000,2),op('3','2024-01-04',-10,1500,2,496,50)];
const scan=mkScan([100,200,150,180]);const r=actual(scan,ops,'2024-01-05')[0];
near(r.marketRealizedGainEur,496);near(r.remainingMarketBasisEur,2002);near(r.finalGrossProfitEur,300);near(r.finalNetProfitEur,244);near(r.finalGrossPct,10);near(r.finalNetPct,244/3000*100);
near(r.mfePct,996/3004*100);near(r.maePct,-6/3004*100);eq(r.status,'ABIERTA');eq(r.realizedGainEur,496);
eq(actual(scan,[...ops].reverse(),'2024-01-05'),[r]);
if(process.env.NAV117_ORIGINAL){
 const old=extract(readFileSync(process.env.NAV117_ORIGINAL,'utf8'))(scan,ops,'2024-01-05')[0];near(old.finalNetProfitEur,744);near(old.finalNetProfitEur-r.finalNetProfitEur,500);console.log('NAV117 original net',old.finalNetProfitEur,'market net',r.finalNetProfitEur,'difference',old.finalNetProfitEur-r.finalNetProfitEur);
}
for(const bought of [1,3,7,10])for(const sold of [0.25,1,2,5])if(sold<bought+3){
 const fills=[op('a','2024-01-02',bought,bought*100,1),op('b','2024-01-03',3,600,2),op('c','2024-01-04',-sold,sold*150,1,999,5,50)];
 const out=actual(scan,fills,'2024-01-05')[0], total=bought*100+600;
 const first=Math.min(sold,bought),second=sold-first;
 const consumed=first*(bought*100+1)/bought+second*602/3;
 near(out.remainingMarketBasisEur,total+3-consumed);near(out.marketRealizedGainEur,sold*150-1-consumed);
 const gross=sold*150+(bought+3-sold)*180-total;
 near(out.finalGrossProfitEur,gross);near(out.finalNetProfitEur,gross-4-5);eq(out.realizedGainEur,999);
}
const seeded=[op('x_INITIAL','2024-01-01',10,1000),op('s','2024-01-04',-4,600,0,200)];
const seed=actual(scan,seeded,'2024-01-05')[0];near(seed.marketRealizedGainEur,200);near(seed.finalNetProfitEur,680);near(seed.mfePct,100);near(seed.maePct,0);
const reopened=[op('z_INITIAL','2024-01-02',10,1000),op('a','2024-01-03',10,2000),op('z','2024-01-03',-10,2000,0,1000)];
const cycles=actual(scan,reopened,'2024-01-05');eq(cycles.length,2);eq(cycles[0].status,'CERRADA');near(cycles[0].finalNetProfitEur,1000);eq(cycles[1].status,'ABIERTA');near(cycles[1].finalNetProfitEur,-200);
for(const invalid of [[ops[0],ops[0]], [ops[2]], [{...ops[0],unitsDelta:NaN}], [ops[0],{...ops[2],unitsDelta:-11}], [{...ops[0],notionalEur:NaN}], [{...ops[0],feeEur:-1}], [{...ops[0],executionDate:'2024-01-09'}]]){assert.throws(()=>actual(scan,invalid,'2024-01-05'));n++}
assert.throws(()=>actual({acceptedDataset:{assets:[]}},[ops[0]],'2024-01-05'),/Falta valoración/);n++;
// Real engine integration on synthetic histories: full/partial/loss transfers,
// where fiscal gain differs from economic position result.
const day=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString(),date=(i:number)=>day(i).slice(0,10);
const catalog:AssetUniverseItem[]=['A','B'].map(assetId=>({assetId,ticker:'SYNTH_'+assetId,isin:'SYNTH_'+assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const sell=(assetId:string):PortfolioPositionDecision=>({id:assetId,assetId,label:assetId,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reason:'Synthetic isolated cash/accounting fixture'});
const buy=(amountEur:number):ContributionRecommendation=>({category:'GLOBAL_EQUITY',assetId:'B',ticker:'SYNTH_B',name:'Synthetic B',instrumentType:'MUTUAL_FUND',amountEur,targetCategoryGapEur:amountEur,reason:'Synthetic paired purchase'});
for(const scenario of [{price:20,transfer:2000},{price:20,transfer:600},{price:5,transfer:500}]){
 const dataset:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:308},(_,i)=>{const price=item.assetId==='A'?(i<=300?10:i>=302?scenario.price:(10+scenario.price)/2):(i>=304?15:10);return {timestamp:day(i),open:price,high:price,low:price,close:price,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,isReproducible:true,datasetFingerprint:'SYNTH_NAV117_'+item.assetId}}))};
 let call=0;const result=DynamicHistoricalReplayEngine.run({dataset,catalog,startDate:date(300),initialCapitalEur:1000,initialPortfolio:{source:'MANUAL',cashEur:0,allocations:[{assetId:'A',amountEur:1000}]},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:[date(301),date(303)]},()=>{call++;return {existingPositions:[sell(call===1?'A':'B')],contributions:call===1?[buy(scenario.transfer)]:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult});
 const fills=result.signals.filter(x=>x.executed&&x.unitsDelta!==0),summaries=actual({acceptedDataset:dataset},fills,result.endDate);
 eq(summaries.length,2);eq(summaries.every((p:any)=>p.status==='CERRADA'),true);
 near(summaries.reduce((sum:number,p:any)=>sum+p.finalNetProfitEur,0),result.finalValueEur-result.initialCapitalEur);
 near(summaries.reduce((sum:number,p:any)=>sum+p.estimatedTaxEur,0),result.totalEstimatedTaxEur);
 const b=summaries.find((p:any)=>p.assetId==='B'),sale=fills.find(x=>x.assetId==='B'&&x.unitsDelta<0)!;
 near(b.marketRealizedGainEur,sale.notionalEur-scenario.transfer);near(b.realizedGainEur,sale.realizedGainEur);check(Math.abs(b.marketRealizedGainEur-b.realizedGainEur)>1);
 near(b.remainingMarketBasisEur,0);
 if(process.env.NAV117_ORIGINAL){const prior=extract(readFileSync(process.env.NAV117_ORIGINAL,'utf8'))({acceptedDataset:dataset},fills,result.endDate);check(Math.abs(prior.reduce((s:number,p:any)=>s+p.finalNetProfitEur,0)-(result.finalValueEur-result.initialCapitalEur))>1);}
 console.log('NAV117 fund',scenario,'market/ fiscal gain',b.marketRealizedGainEur,b.realizedGainEur,'portfolio profit',result.finalValueEur-result.initialCapitalEur);
}
eq(REPLAY_AUDIT_VALUATION_VERSION,'ENGINE_BOOKED_CASH_V4');eq(hasCurrentReplayAuditValuation({engineValuationVersion:'ENGINE_BOOKED_CASH_V3'}),false);
console.log('NAV117',n,'checks PASS; actual position UI FIFO/economic cash identity, real synthetic engine transfers, no orders');
