import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import ts from 'typescript';
import {DynamicHistoricalReplayEngine} from '../src/investment/decision/dynamicHistoricalReplay';
import {DynamicHistoricalReplayEngine as Core} from '../src/investment/decision/dynamicHistoricalReplayCore';
import {createReplayCashBookCapture} from '../src/investment/decision/replayCashBookCapture';
import {applyReplayAuditEngineValuation} from '../src/investment/decision/replayAuditEngineValuation';
import {REPLAY_AUDIT_VALUATION_VERSION,hasCurrentReplayAuditValuation} from '../src/investment/decision/replayAuditValuationVersion';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult} from '../src/investment/decision/portfolioDecisionEngine';
const path='src/components/HistoricalReplayProgressivePanel.tsx';
function extract(text:string){
 const sf=ts.createSourceFile('panel.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const f=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&s.name?.text==='buildPath').map(s=>s.getText(sf)).join('\n');
 return new Function(ts.transpileModule(f,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText+'\nreturn buildPath;')();
}
const actual=extract(readFileSync(path,'utf8'));let n=0;
const eq=(a:any,b:any)=>{assert.deepEqual(a,b);n++};const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<.00002,`${a} != ${b}`);n++};const ck=(x:unknown)=>{assert.ok(x);n++};
const catalog:AssetUniverseItem[]=['A','B'].map(assetId=>({assetId,ticker:assetId,isin:assetId,name:'Synthetic fund '+assetId,category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'}));
const bar=(timestamp:string,close:number)=>({timestamp,open:close,high:close,low:close,close,volume:1000});
const dataset:MultiAssetDataset={timeframe:'1d',assets:[{...catalog[0],bars:[bar('2024-01-05',100),bar('2024-01-08',110),bar('2024-01-10',120)]},{...catalog[1],bars:[bar('2024-01-05',200),bar('2024-01-09',210),bar('2024-01-10',220)]}].map(a=>({...a,provenance:{sourceType:'REAL' as const,provider:'SYNTHETIC_TEST_ONLY',symbol:a.ticker,isReproducible:true,datasetFingerprint:'SYNTH_NAV118_'+a.assetId}}))};
const common={dataset,catalog,startDate:'2024-01-06',initialCapitalEur:1000,initialPortfolio:{source:'MANUAL' as const,cashEur:200,allocations:[{assetId:'A',amountEur:400},{assetId:'B',amountEur:400}]},riskProfile:'MEDIUM' as const,horizonYears:3 as const,cashBenchmarkAnnualPct:0,cashBenchmarkMode:'FIXED_USER_RATE' as const,minimumBars:1,simulationMode:'HOLD_ONLY' as const};
const token=createReplayCashBookCapture();const result=DynamicHistoricalReplayEngine.run({...common,researchCashBookCapture:token});
eq(result.finalValueEur,1120);eq(result.equityPath.map(p=>p.investedEur),[840,860,920]);eq(result.equityPath.map(p=>p.cashEur),[200,200,200]);eq(result.equityPath.map(p=>p.equityEur),[1040,1060,1120]);
const projected=applyReplayAuditEngineValuation(result,common,token);eq(projected.equityPath,result.equityPath);
const fills=result.signals.filter(s=>s.executed),scan={acceptedDataset:dataset};
const p=actual(projected,scan,fills,common.startDate);
eq(p.map((x:any)=>x.assetValuesEur),[{A:440,B:400},{A:440,B:420},{A:480,B:440}]);eq(p.map((x:any)=>x.equityEur),[1040,1060,1120]);
const sparse={...projected,equityPath:[projected.equityPath[0],projected.equityPath[2]]};eq(actual(sparse,scan,fills,common.startDate).map((x:any)=>x.assetValuesEur),[{A:440,B:400},{A:480,B:440}]);
const lastOnly={...projected,equityPath:[projected.equityPath[2]]};eq(actual(lastOnly,scan,fills,common.startDate)[0].assetValuesEur,{A:480,B:440});
for(const mutant of [{...projected,equityPath:projected.equityPath.map((x,i)=>i===0?{...x,investedEur:0}:x)}, {...projected,equityPath:projected.equityPath.slice(0,1).map(x=>({...x,investedEur:840}))}]){
 if(mutant.equityPath.length===3){assert.throws(()=>actual(mutant,scan,fills,common.startDate),/no coincide/);n++}
}
assert.throws(()=>actual(projected,{acceptedDataset:{assets:[dataset.assets[0]]}},fills,common.startDate),/Falta valoración real/);n++;
assert.throws(()=>actual(projected,scan,[...fills,fills[0]],common.startDate),/no verificables/);n++;
const bad={...fills[0],unitsDelta:-4};assert.throws(()=>actual(projected,scan,[bad,fills[1]],common.startDate),/Saldo de unidades negativo/);n++;
// An off-path but genuine execution and quotation are consumed before the
// next observed point, rather than silently dropping the fill.
const trade={...fills[0],id:'trade',signalDate:'2024-01-08',executionDate:'2024-01-09',unitsDelta:-1};
const sold={...sparse,equityPath:[sparse.equityPath[0],{...sparse.equityPath[1],investedEur:800}]};
eq(actual(sold,scan,[...fills,trade],common.startDate)[1].assetValuesEur,{A:360,B:440});
if(process.env.NAV118_ORIGINAL_PANEL){const old=extract(readFileSync(process.env.NAV118_ORIGINAL_PANEL,'utf8'));eq(old(projected,scan,fills,common.startDate).map((x:any)=>x.assetValuesEur),[{A:0,B:0},{A:0,B:0},{A:0,B:0}]);}
if(process.env.NAV118_ORIGINAL_MODULE){
 const old=(await import(process.env.NAV118_ORIGINAL_MODULE)).DynamicHistoricalReplayEngine;
 const legacy=old.run(common);eq(legacy.equityPath.map((x:any)=>x.investedEur),[0,0,0]);eq(legacy.finalValueEur,1120);
 for(const key of ['finalValueEur','signals','events','totalEstimatedTaxEur','totalFeesEur','staticBuyHoldFinalEur','allCashFinalEur','decisions'])eq((result as any)[key],legacy[key]);
 const usual={...common,startDate:'2024-01-05'};eq(Core.run(usual),old.run(usual));
 console.log('NAV118 former actual engine path invested 0,0,0 vs corrected 840,860,920; final 1120 unchanged');
}
// Real canonical engine with delayed first causal decision, two calendars,
// and both zero-cash and mixed initial holdings. No new orders.
const date=(i:number)=>new Date(Date.UTC(2022,0,i+1)).toISOString().slice(0,10);
const long:MultiAssetDataset={timeframe:'1d',assets:catalog.map((a,j)=>({...a,bars:Array.from({length:743},(_,i)=>({date:date(i),i})).filter(x=>{const d=new Date(x.date+'T00:00:00Z').getUTCDay();return d!==0&&d!==6&&(j===0||d!==1)}).map(x=>bar(x.date,100+j*100+x.i/10)),provenance:{sourceType:'REAL' as const,provider:'SYNTHETIC_TEST_ONLY',symbol:a.ticker,isReproducible:true,datasetFingerprint:'SYNTH_NAV118_LONG_'+a.assetId}}))};
for(const cash of [0,200])for(const mode of ['HOLD_ONLY','CUSTODIA_ENGINE'] as const)for(const rate of [0,8]){
 const i={...common,dataset:long,initialPortfolio:{source:'MANUAL' as const,cashEur:cash,allocations:[{assetId:'A',amountEur:(1000-cash)/2},{assetId:'B',amountEur:(1000-cash)/2}]},minimumBars:252,simulationMode:mode,cashBenchmarkAnnualPct:rate,explicitDecisionDates:['2024-01-10']};
 const t=createReplayCashBookCapture();const raw=DynamicHistoricalReplayEngine.run({...i,researchCashBookCapture:t},()=>({existingPositions:[],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult));
 const corr=applyReplayAuditEngineValuation(raw,i,t);
 const positions=raw.signals.filter(x=>x.executed&&x.unitsDelta!==0);eq(positions.length,2);
 const chart=actual(corr,{acceptedDataset:long},positions,i.startDate);
 for(const [j,x] of chart.entries()){
  const expected=positions.reduce((sum,z)=>sum+z.unitsDelta*long.assets.find(a=>a.assetId===z.assetId)!.bars.filter(b=>b.timestamp.slice(0,10)<=x.date).at(-1)!.close,0);
  near(x.investedEur,expected);near(Object.values(x.assetValuesEur).reduce((a:any,b:any)=>a+b,0) as number,expected);eq(x.equityEur,corr.equityPath[j].equityEur);eq(x.cashEur,corr.equityPath[j].cashEur);
 }
 near(chart.at(-1).equityEur,raw.finalValueEur);ck(chart[0].date>'2024-01-06');
}
eq(REPLAY_AUDIT_VALUATION_VERSION,'ENGINE_BOOKED_CASH_V5');eq(hasCurrentReplayAuditValuation({engineValuationVersion:'ENGINE_BOOKED_CASH_V4'}),false);
console.log('NAV118',n,'checks PASS; actual engine and panel asynchronous calendars, prior observed quotes, no new trades or future prices');
