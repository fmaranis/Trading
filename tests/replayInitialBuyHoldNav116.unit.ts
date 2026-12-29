import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {createIndependentReplayCashAccumulator} from '../src/investment/decision/replayExternalCashFlows';
import {accrueRemuneratedCashScenarioAfterTax} from '../src/investment/decision/remuneratedCash';
import {estimateSpanishTaxOnCashInterest} from '../src/investment/decision/spanishTaxModel';
import {beginReplayCashContext,endReplayCashContext,activeReplayCashContextSnapshot,recordActiveReplayRealizedGain} from '../src/investment/decision/cashBenchmark';
import {REPLAY_AUDIT_VALUATION_VERSION,hasCurrentReplayAuditValuation} from '../src/investment/decision/replayAuditValuationVersion';
import {runDynamicReplayWithRotationExperiment} from '../src/investment/decision/replayRotationPolicyExperiment';
const extract=(path:string,original?:string)=>{
 const text=original??readFileSync(path,'utf8'),sf=ts.createSourceFile('panel.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 const f=sf.statements.filter(s=>ts.isFunctionDeclaration(s)&&['latestPrice','buildExactInitialHold'].includes(s.name?.text??'')).map(s=>s.getText(sf)).join('\n');
 const code=ts.transpileModule(f,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.None}}).outputText;
 return new Function('createIndependentReplayCashAccumulator',code+'\nreturn buildExactInitialHold;')(createIndependentReplayCashAccumulator);
};
const path='src/components/HistoricalReplayProgressivePanel.tsx',actualHold=extract(path);
let checks=0;const eq=(a:any,b:any)=>{assert.deepEqual(a,b);checks++};const ck=(b:unknown)=>{assert.ok(b);checks++};const near=(a:number,b:number)=>ck(Math.abs(a-b)<1e-8);
const base={initialCapitalEur:10000,accountingStartDate:'2023-02-01',endDate:'2024-02-01',scan:{acceptedDataset:{assets:[{assetId:'A',bars:[{timestamp:'2024-01-31',close:110}]},{assetId:'B',bars:[{timestamp:'2024-02-01',close:120}]}]}},executions:[{id:'one',signalDate:'2023-03-01',executionDate:'2023-04-04',assetId:'A',unitsDelta:30,notionalEur:3000,feeEur:2},{id:'two',signalDate:'2023-03-01',executionDate:'2023-10-10',assetId:'B',unitsDelta:40,notionalEur:4000,feeEur:3},{id:'later',signalDate:'2023-05-01',executionDate:'2023-06-01',assetId:'A',unitsDelta:1,notionalEur:100,feeEur:1}]};
function reference(input:any){
 const settings=input.cashSettings,byYear=new Map<string,number>();let cash=input.initialCapitalEur,cursor=input.accountingStartDate;
 function book(date:string){
  const r=accrueRemuneratedCashScenarioAfterTax({cashEur:cash,mode:settings.mode,fixedAnnualPct:settings.fixedAnnualPct,fromDate:cursor,toDate:date,taxOnInterest:(gross,taxDate)=>{
   const y=taxDate.slice(0,4),prior=byYear.get(y)??0,tax=estimateSpanishTaxOnCashInterest(gross,settings.tax,prior).estimatedTaxEur;byYear.set(y,prior+gross);return tax;}});
  cash=r.cashEur;cursor=date;
 }
 const buys=input.executions.filter((e:any)=>e.signalDate===input.executions[0].signalDate);
 for(const d of [...new Set<string>(buys.map((x:any)=>x.executionDate))].sort()){book(d);cash-=buys.filter((x:any)=>x.executionDate===d).reduce((a:number,e:any)=>a+e.notionalEur+e.feeEur,0)}
 book(input.endDate);
 return cash+buys.reduce((a:number,e:any)=>a+e.unitsDelta*input.scan.acceptedDataset.assets.find((x:any)=>x.assetId===e.assetId).bars.at(-1).close,0);
}
for(const mode of ['FIXED_USER_RATE','HISTORICAL_ECB_DFR_FLOOR_0'] as const)for(const tax of [false,true])for(const rate of [0,8]){
 const cashSettings={mode,fixedAnnualPct:rate,tax:{contextConfirmed:tax,priorSavingsTaxableBaseEur:5990}},input={...base,cashSettings};
 const r=actualHold(input);near(r.finalEur,reference(input));eq(r.firstDate,'2023-03-01');near(r.returnPct,(r.finalEur/10000-1)*100);
 const shuffled=actualHold({...input,executions:[...input.executions].reverse()});eq(shuffled,r);
 // Independent of any chart values and unrelated engine tax ledger.
 eq(actualHold({...input,path:[{date:'2023-04-04',cashBenchmarkEur:1000000}]}),r);
 beginReplayCashContext({mode:'FIXED_USER_RATE',fixedAnnualPct:50,startDate:'2023-02-01',taxSettings:{contextConfirmed:true,priorSavingsTaxableBaseEur:999999}});
 recordActiveReplayRealizedGain(999999);const before=activeReplayCashContextSnapshot();
 eq(actualHold(input),r);eq(activeReplayCashContextSnapshot(),before);endReplayCashContext();
 if(mode==='FIXED_USER_RATE'&&rate===0){eq(r.finalEur,11095);}
}
const cashSettings={mode:'FIXED_USER_RATE' as const,fixedAnnualPct:8,tax:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}};
const input={...base,cashSettings};
const result=actualHold(input);ck(result.finalEur>11095);
const days=(a:string,b:string)=>(Date.parse(b)-Date.parse(a))/86400000;
const grow=(cash:number,a:string,b:string)=>cash*(1+0.81*(Math.pow(1.08,days(a,b)/365)-1));
const pre1=grow(10000,'2023-02-01','2023-04-04')-3002,pre2=grow(pre1,'2023-04-04','2023-10-10')-4003;
near(result.finalEur,8100+grow(grow(pre2,'2023-10-10','2024-01-01'),'2024-01-01','2024-02-01'));

for(const x of [{...input,cashSettings:undefined},{...input,accountingStartDate:'2023-04-01'},{...input,accountingStartDate:'2023-02-29'},{...input,endDate:'2023-03-01'},{...input,initialCapitalEur:NaN},{...input,executions:[]},{...input,executions:[{...base.executions[0],notionalEur:100000}]},{...input,executions:[{...base.executions[0],feeEur:-1}]},{...input,executions:[{...base.executions[0],executionDate:'2023-02-01'}]},{...input,executions:[{...base.executions[0],unitsDelta:Infinity}]},{...input,executions:[base.executions[0],base.executions[0]]},{...input,scan:{acceptedDataset:{assets:[]}}}]){
 const r=actualHold(x);eq(r.finalEur,null);eq(r.returnPct,null);ck(Boolean(r.unavailableReason));
}
if(process.env.NAV116_ORIGINAL){
 const old=extract(path,readFileSync(process.env.NAV116_ORIGINAL,'utf8'));
 const account=createIndependentReplayCashAccumulator({initialCapitalEur:10000,annualPct:8,startDate:base.accountingStartDate,cashSettings});
 const pathDates=[base.accountingStartDate,'2023-03-01','2023-04-04','2023-10-10',base.endDate];
 const legacy=old({...input,path:pathDates.map(date=>({date,cashBenchmarkEur:account.projectTo(date)}))});
 ck(Math.abs(result.finalEur-legacy.finalEur)>1);
 console.log('NAV116 original',legacy.finalEur,'booked independent',result.finalEur,'delta',result.finalEur-legacy.finalEur);
}
const date=(i:number)=>new Date(Date.UTC(2023,0,i+1)).toISOString();
const catalog:any=[{assetId:'A',ticker:'SYNTH_A',name:'Synthetic instrument',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'ETF_ETC'}];
const dataset:any={timeframe:'1d',assets:[{...catalog[0],bars:Array.from({length:400},(_,i)=>{const price=100+Math.max(0,i-250)*.5;return {timestamp:date(i),open:price,high:price,low:price,close:price,volume:1000}}),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:'SYNTH_A',isReproducible:true,datasetFingerprint:'SYNTH_NAV116'}}]};
const replay=runDynamicReplayWithRotationExperiment({dataset,catalog,startDate:date(0).slice(0,10),frequency:'WEEKLY',initialCapitalEur:10000,riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkMode:'FIXED_USER_RATE',cashBenchmarkAnnualPct:8,minimumBars:252,taxSettings:cashSettings.tax},'CORE_ARCHITECTURE_V1');
const fills=replay.signals.filter(x=>x.executed&&x.unitsDelta>0);
ck(fills.length>0);
const first=actualHold({scan:{acceptedDataset:dataset},executions:fills,initialCapitalEur:replay.initialCapitalEur,accountingStartDate:replay.startDate,endDate:replay.endDate,cashSettings});
ck(first.finalEur!=null);eq(first.firstDate,fills.map(x=>x.signalDate).sort()[0]);ck(first.finalEur>0);
eq(REPLAY_AUDIT_VALUATION_VERSION,'ENGINE_BOOKED_CASH_V3');eq(hasCurrentReplayAuditValuation({engineValuationVersion:'ENGINE_BOOKED_CASH_V2'}),false);
const src=readFileSync(path,'utf8');ck(src.includes('accountingStartDate:result.startDate'));ck(!src.includes('residualCash *= benchmark'));ck(src.includes('const holdTax=configRef.current?.valuationTaxSettings'));
console.log('NAV116',checks,'checks PASS; first cohort independent booked cash, actual canonical replay fills, no chart or engine-gain contamination');
