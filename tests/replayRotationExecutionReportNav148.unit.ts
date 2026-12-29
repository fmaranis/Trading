/** NAV147 synthetic actual executor capture; no market replay or live orders. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildReplayRotationExecutionReport,readReplayRotationExecutionReport} from '../src/investment/decision/replayRotationExecutionReport';
import { DynamicHistoricalReplayEngine } from '../src/investment/decision/dynamicHistoricalReplay';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
import type {PortfolioDecisionResult,PortfolioPositionDecision,ContributionRecommendation} from '../src/investment/decision/portfolioDecisionEngine';
const date=(i:number)=>new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10);
type Type='MUTUAL_FUND'|'ETF_ETC';
type Holding={id:string;amount:number;type?:Type;nextPrice?:number};
type Order={id:string;amount:number;type?:Type;nextPrice?:number;missing?:boolean};
type Sale={id:string;to?:string;type?:Type};
function run(holdings:Holding[],cash:number,sales:Sale[],orders:Order[],laterExit?:string,capture=false,skipDecisionBar=false){
 const names=new Map<string,Holding|Order>();for(const i of holdings)names.set(i.id,i);for(const i of orders)names.set(i.id,i);
 const catalog:AssetUniverseItem[]=[...names.values()].map(i=>({assetId:i.id,ticker:'SYNTH_'+i.id,isin:'SYNTH_'+i.id,name:'Synthetic '+i.id,instrumentType:i.type??'MUTUAL_FUND',currency:'EUR',category:'GLOBAL_EQUITY'}));
 const data:MultiAssetDataset={timeframe:'1d',assets:catalog.map(item=>({...item,bars:Array.from({length:310},(_,i)=>{const a=names.get(item.assetId)!;const price=i>=302?a.nextPrice??10:10;return {timestamp:date(i)+'T00:00:00Z',open:price,high:price,low:price,close:price,volume:10000}}).filter((_,i)=>!(skipDecisionBar&&i===301)&&!('missing' in names.get(item.assetId)! && (names.get(item.assetId) as Order).missing && i>=302)),provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:item.ticker,datasetFingerprint:'SYNTHETIC_NAV145_'+item.assetId,isReproducible:true}}))};
 const initialCapitalEur=cash+holdings.reduce((n,h)=>n+h.amount,0);
 let calls=0;
 const result=DynamicHistoricalReplayEngine.run({dataset:data,catalog,startDate:date(300),initialCapitalEur,initialPortfolio:{source:'MANUAL',cashEur:cash,allocations:holdings.map(h=>({assetId:h.id,amountEur:h.amount}))},riskProfile:'MEDIUM',horizonYears:3,cashBenchmarkAnnualPct:0,captureRotationExecutionAudit:capture,cashBenchmarkMode:'FIXED_USER_RATE',minimumBars:252,explicitDecisionDates:laterExit?[date(301),date(303)]:[date(301)]},()=>{
  calls++;
  if(calls===2&&laterExit)return {existingPositions:[{id:laterExit,assetId:laterExit,label:laterExit,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:null,action:'EXIT',reason:'Synthetic later taxable exit'}],contributions:[],warnings:[],exposures:[]} as unknown as PortfolioDecisionResult;
  return ({
  existingPositions:sales.map(s=>({id:s.id,assetId:s.id,label:s.id,instrumentType:s.type??holdings.find(h=>h.id===s.id)?.type??'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:holdings.find(h=>h.id===s.id)?.amount??1000,action:'EXIT',rotationChallengerAssetId:s.to??null,reason:'Synthetic isolated forced exit'} as PortfolioPositionDecision)),
  contributions:orders.map(o=>({assetId:o.id,ticker:'SYNTH_'+o.id,name:'Synthetic '+o.id,instrumentType:o.type??'MUTUAL_FUND',category:'GLOBAL_EQUITY',amountEur:o.amount,targetCategoryGapEur:o.amount,reason:'Synthetic allocated purchase'} as ContributionRecommendation)),warnings:[],exposures:[]
 } as unknown as PortfolioDecisionResult);
 });
 return result;
}
const pair=[{id:'A',amount:1000},{id:'B',amount:1000}];
const exits=[{id:'A',to:'T'},{id:'B',to:'T'}];
type Fixture=[string,Holding[],number,Sale[],Order[],string|undefined,string,string,number];
const cases:Fixture[]=[
 ['single',[pair[0]],2000,[exits[0]],[{id:'T',amount:2800}],undefined,'PASSED','ALL_EXECUTED',1],
 ['two',pair,2000,exits,[{id:'T',amount:3800}],undefined,'PASSED','ALL_EXECUTED',2],
 ['three',[...pair,{id:'C',amount:1000}],2000,[...exits,{id:'C',to:'T'}],[{id:'T',amount:4750}],undefined,'PASSED','ALL_EXECUTED',3],
 ['missing member',[pair[0]],2000,exits,[{id:'T',amount:2800}],undefined,'BLOCKED','NO_EXECUTION',2],
 ['missing destination signal',pair,2000,exits,[],undefined,'BLOCKED','NO_EXECUTION',2],
 ['missing singleton origin',[pair[0]],2000,[{id:'B',to:'T'}],[{id:'T',amount:1000}],undefined,'NOT_REACHED','PARTIAL_EXECUTION',1],
 ['missing bar',pair,2000,exits,[{id:'T',amount:3800,missing:true}],undefined,'NO_COMMON_BATCH','NO_EXECUTION',2],
 ['unaffordable ETF',pair,2000,exits,[{id:'T',amount:3800,type:'ETF_ETC',nextPrice:10000}],undefined,'BLOCKED','NO_EXECUTION',2],
 ['independent sale',[pair[0],{id:'B',amount:5,type:'ETF_ETC'},{id:'C',amount:1000}],2000,[...exits,{id:'C'}],[{id:'T',amount:2800}],undefined,'BLOCKED','NO_EXECUTION',2],
 ['mixed',[pair[0],{...pair[1],type:'ETF_ETC'}],2000,exits,[{id:'T',amount:3800}],undefined,'PASSED','ALL_EXECUTED',2],
 ['reversed',[...pair].reverse(),2000,[...exits].reverse(),[{id:'T',amount:3800}],undefined,'PASSED','ALL_EXECUTED',2],
 ['no group',pair,2000,[{id:'A'},{id:'B'}],[{id:'T',amount:2800}],undefined,'','',0],
 ['later decision',[{id:'A',amount:1000,nextPrice:20},{id:'B',amount:1000,nextPrice:15}],0,exits,[{id:'T',amount:3500}],'T','PASSED','ALL_EXECUTED',2],
 ['two groups',[...pair,{id:'C',amount:1000,nextPrice:20},{id:'D',amount:1000,nextPrice:20},{id:'E',amount:1000}],2000,[...exits,{id:'C',to:'U'},{id:'D',to:'U'},{id:'E'}],[{id:'T',amount:2000},{id:'U',amount:2000,type:'ETF_ETC'},{id:'V',amount:1000}],undefined,'PASSED','ALL_EXECUTED',2]
];
const outputs=[];let sample:unknown;let zeroSample:unknown;
for(const [name,holdings,cash,sales,orders,later,preflight,execution,n] of cases){
 const captured=run(holdings,cash,sales,orders,later,true);
 const control=run(holdings,cash,sales,orders,later,false);
 const {rotationExecutionAudit:audit,...economic}=captured;
 assert.deepEqual(economic,control);assert.ok(!('rotationExecutionAudit' in control));
 assert.ok(audit);assert.equal(audit.schema,'ACTUAL_ROTATION_EXECUTION_V1');
 assert.equal(audit.decisions.length,captured.decisions);
 const d=audit.decisions[0];
 assert.equal(d.decisionDate,date(301));
 assert.ok(d.decisionAsOfDate<=d.decisionDate);
 assert.equal(d.commonExecutionDate,name==='missing bar'?null:date(302));
 const g=d.groups.find(g=>g.destinationAssetId==='T');
 if(n===0)assert.equal(d.groups.length,0);
 else{
  assert.ok(g);assert.equal(g.sources.length,n);assert.equal(g.preflight,preflight);assert.equal(g.execution,execution);
  assert.equal(g.mode,n>1?'SHARED_DESTINATION':'SINGLE_SOURCE');
 }
 for(const row of audit.decisions){
  for(const group of row.groups){
   assert.deepEqual(group.sources.map(x=>x.assetId),[...group.sources.map(x=>x.assetId)].sort());
   for(const member of [...group.sources,group.destination]){
    if(member.status==='NO_SIGNAL'){assert.equal(member.signalId,null);assert.equal(member.executionDate,null);assert.equal(member.notionalEur,null);continue;}
    const sig=captured.signals.find(s=>s.id===member.signalId);
    assert.ok(sig);assert.equal(sig.assetId,member.assetId);assert.equal(sig.signalDate,row.decisionDate);
    assert.equal(sig.action,member.action);assert.equal(sig.executed,member.status==='EXECUTED');
    assert.equal(member.executionDate,sig.executed?sig.executionDate:null);
    assert.equal(member.notionalEur,sig.executed?sig.notionalEur:null);
    if(sig.executed)assert.ok(captured.events.some(e=>e.id==='event_'+sig.id));
    else assert.ok(!captured.events.some(e=>e.id==='event_'+sig.id));
   }
  }
 }
 if(name==='missing destination signal')assert.equal(g!.destination.status,'NO_SIGNAL');
 if(name==='missing singleton origin')assert.equal(g!.sources[0].status,'NO_SIGNAL');
 if(name==='missing member')assert.equal(g!.sources.find(s=>s.assetId==='B')!.status,'NO_SIGNAL');
 if(name==='independent sale'){assert.ok(captured.signals.some(s=>s.assetId==='C'&&s.action==='EXIT'&&s.executed));assert.ok(d.groups.every(g=>g.sources.every(s=>s.assetId!=='C')));}
 if(name==='later decision')assert.equal(audit.decisions[1].groups.length,0);
 if(name==='two groups'){assert.deepEqual(d.groups.map(g=>g.destinationAssetId),['T','U']);assert.ok(d.groups.every(g=>g.execution==='ALL_EXECUTED'));}
 const binding={startDate:captured.requestedStartDate,endDate:captured.endDate,frequency:captured.frequency,initialCapitalEur:captured.initialCapitalEur,decisionCount:captured.decisions};
 const evidence={signals:captured.signals,executions:captured.signals.filter(s=>s.executed&&s.executionDate&&['BUY','ADD','EXIT','REDUCE'].includes(s.action)).map(s=>({...s,executionDate:s.executionDate!}))};
 const report=buildReplayRotationExecutionReport(audit,binding,evidence);assert.ok(report,name);
 const stored=JSON.parse(JSON.stringify({version:4,summary:{rotationExecutionReport:report},signals:evidence.signals,executions:evidence.executions}));
 assert.deepEqual(readReplayRotationExecutionReport(stored.summary.rotationExecutionReport,binding,stored),report);
 assert.equal(readReplayRotationExecutionReport(undefined,binding,stored),null);
 assert.equal(readReplayRotationExecutionReport(report,{...binding,decisionCount:binding.decisionCount+1},stored),null);
 if(name==='no group')zeroSample={report,binding,evidence};
 if(name==='two'){
  sample={report,binding,evidence};
  for(const mutate of [(r:any)=>r.entries[0].groups.pop(),(r:any)=>r.entries[0].groups[0].sources.pop(),
   (r:any)=>r.entries[0].groups[0].sources[0].signalId='invented',(r:any)=>r.entries[0].groups[0].sources[0].notionalEur++,
   (r:any)=>r.entries[0].groups[0].destination.executionDate=r.entries[0].decisionDate,
   (r:any)=>r.entries[0].groups[0].execution='NO_EXECUTION',(r:any)=>r.entries[0].groups[0].preflight='BLOCKED',
   (r:any)=>r.entries[0].decisionAsOfDate='2099-01-01',
   (r:any)=>Object.assign(r.entries[0].groups[0].sources[0],{signalId:null,action:null,status:'NO_SIGNAL',executionDate:null,notionalEur:null})]){
    const bad=structuredClone(report);mutate(bad);assert.equal(readReplayRotationExecutionReport(bad,binding,stored),null);
  }
  assert.equal(readReplayRotationExecutionReport(report,binding,{...stored,executions:stored.executions.filter((x:any)=>x.assetId!=='T')}),null);
 }
 outputs.push({name,audit});
 console.log(name,'actual identity, preflight, fill and economic parity PASS');
}
assert.throws(()=>run([{id:'A',amount:100},{id:'B',amount:100},{id:'C',amount:100},{id:'D',amount:100}],1000,[...exits,{id:'C',to:'U'},{id:'D',to:'U'}],[{id:'T',amount:1000,type:'ETF_ETC',nextPrice:900},{id:'U',amount:1000,type:'ETF_ETC',nextPrice:900}],undefined,true),/REPLAY_MULTI_SOURCE_ROTATION_INCOMPLETE_GROUP/);
console.log('late failure still rejects entire report PASS');
const weekend=run(pair,2000,exits,[{id:'T',amount:3800}],undefined,true,true);
const {rotationExecutionAudit:weekendAudit,...weekendControl}=weekend;
assert.deepEqual(weekendControl,run(pair,2000,exits,[{id:'T',amount:3800}],undefined,false,true));
assert.equal(weekendAudit!.decisions[0].decisionDate,date(301));
assert.equal(weekendAudit!.decisions[0].decisionAsOfDate,date(300));
assert.equal(weekendAudit!.decisions[0].commonExecutionDate,date(302));
console.log('non-market decision date and market asOf distinct PASS');
const panelSource=fs.readFileSync('src/components/HistoricalReplayProgressivePanel.tsx','utf8');
assert.match(panelSource,/<ReplayRotationExecutionAuditPanel[^\n]*initialCapitalEur: scenarioCapital/);
console.log('bound report storage roundtrip, prior N/D, invalid group, causality and identity mutants PASS');
if(process.env.NAV148_FIXTURE&&sample){fs.writeFileSync(process.env.NAV148_FIXTURE,JSON.stringify(sample));fs.writeFileSync(process.env.NAV148_FIXTURE+'.zero',JSON.stringify(zeroSample));}
