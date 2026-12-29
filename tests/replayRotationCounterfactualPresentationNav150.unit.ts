import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildReplayRotationExecutionReport} from '../src/investment/decision/replayRotationExecutionReport';
import {readRotationCounterfactualRows,rotationCounterfactualDisplayReason} from '../src/investment/decision/replayRotationCounterfactualPresentation';
import {appendRotationCounterfactualAudit,type RotationCounterfactualAudit} from '../src/investment/decision/rotationCounterfactualAudit';
import {createReplayRotationExecutionAudit} from '../src/investment/decision/replayRotationExecutionAudit';
import type {DynamicHistoricalReplayResult,DynamicReplaySignal} from '../src/investment/decision/dynamicHistoricalReplay';
import type {MultiAssetDataset} from '../src/investment/portfolioBacktesting/types';
import type {AssetUniverseItem} from '../src/investment/decision/assetUniverse';
let count=0;
const day=(n:number)=>new Date(Date.UTC(2020,0,n)).toISOString().slice(0,10);
const start=day(1),fillDate=day(3),end=day(12);
const old='Rotación competitiva persistente 1:1: B aparece';
const signal=(id:string,assetId:string,action:'BUY'|'EXIT',extra:Partial<DynamicReplaySignal>={}):DynamicReplaySignal=>({
 id,assetId,ticker:assetId,action,signalDate:start,executionDate:fillDate,executed:true,notionalEur:action==='EXIT'?1000:976,
 feeEur:action==='EXIT'?2:3,estimatedTaxEur:action==='EXIT'?20:0,taxDeferredTransferEur:0,reason:action==='EXIT'?old:'Entrada por rotación persistente',...extra
} as DynamicReplaySignal);
const coreId='FUND_VANGUARD_GLOBAL';
const catalog=[{assetId:coreId,ticker:'GLOBAL',name:'Global',isin:'SYNTH',category:'GLOBAL_EQUITY',instrumentType:'MUTUAL_FUND',currency:'EUR'}] as AssetUniverseItem[];
const bars=(ds:number[],factor=1)=>ds.map(n=>({timestamp:day(n)+'T00:00:00Z',open:100,close:100+(n-3)*factor,high:200,low:80,volume:1000}));
function setup(){
 const sale=signal('s','A','EXIT'),buy=signal('b','B','BUY'),unrelated=signal('u','U','BUY',{signalDate:day(2)});
 const dataset:MultiAssetDataset={timeframe:'1d',assets:[['A',bars([3,4,5,6,7,8,9,10,11])],['B',bars([3,5,6,7,8,9,10,12],2)],[coreId,bars([3,5,6,7,8,9,10,11],3)]].map(([assetId,b])=>({assetId:assetId as string,ticker:assetId as string,name:assetId as string,currency:'EUR',bars:b as ReturnType<typeof bars>,provenance:{sourceType:'SYNTHETIC',isReproducible:true}}))};
 const r={startDate:start,endDate:end,frequency:'DAILY',initialCapitalEur:5000,decisions:1,signals:[unrelated,sale,buy],events:[],equityPath:[],finalValueEur:5050} as unknown as DynamicHistoricalReplayResult;
 function capture(sources=[sale],dest=buy,passed=true){
  const c=createReplayRotationExecutionAudit();
  const g=c.plan(start,start,fillDate,new Map([['B',sources.map(s=>s.assetId)]]),[...sources.map(s=>({signal:s,rotationPairAssetId:'B'})),{signal:dest,rotationPairAssetId:'A'}]);
  g.preflight('B',passed);
  r.rotationExecutionAudit=c.finish();
 }
 capture();
 function run(){
  const baseline=structuredClone(r);
  const x=appendRotationCounterfactualAudit({result:r,dataset,catalog});
  assert.equal(x,r);
  const a=JSON.parse(sale.reason.split('[ROTATION_CF_V2]')[1]) as RotationCounterfactualAudit;
  const strip=(obj:DynamicHistoricalReplayResult)=>{const copy=structuredClone(obj);for(const s of copy.signals)s.reason=s.reason.split(/\s*\[ROTATION_CF_V[12]\]/)[0];return copy;};
  assert.deepEqual(strip(x),strip(baseline));
  count++;return a;
 }
 return {r,dataset,sale,buy,unrelated,capture,run};
}function fixture(t=setup()){
 const proxy=t.run();
 const binding={startDate:t.r.startDate,endDate:t.r.endDate,frequency:t.r.frequency,initialCapitalEur:t.r.initialCapitalEur,decisionCount:t.r.decisions};
 const evidence={signals:structuredClone(t.r.signals),executions:structuredClone(t.r.signals.filter(s=>s.executed&&s.executionDate&&['BUY','ADD','EXIT','REDUCE'].includes(s.action)).map(s=>({...s,executionDate:s.executionDate!})))};
 const report=buildReplayRotationExecutionReport(t.r.rotationExecutionAudit,binding,evidence);assert.ok(report);
 return {binding,evidence,report,proxy};
}
const f=fixture();
const read=(x=f)=>readRotationCounterfactualRows(x.report,x.binding,x.evidence);
const row=read().rows[0];assert.equal(row.status,'OBSERVED_PROXY');assert.deepEqual(row.proxy,f.proxy);assert.equal(row.buyFeeEur,3);assert.equal(row.challenger,'B');
const original=f.evidence.signals.find(s=>s.id==='s')!.reason;
assert.equal(rotationCounterfactualDisplayReason(original),old);
assert.equal(rotationCounterfactualDisplayReason(old+' [ROTATION_CF_V2]broken'),old+' [ROTATION_CF_V2]broken');
assert.equal(rotationCounterfactualDisplayReason(old+' [ROTATION_CF_V1]{"version":1}'),old);
assert.equal(f.evidence.signals.find(s=>s.id==='s')!.reason,original);
assert.equal(readRotationCounterfactualRows(undefined,f.binding,f.evidence).rows[0].status,'NO_VALID_TRACE');
const noGroup=structuredClone(f);noGroup.report.entries[0].groups=[];noGroup.report.groupCount=0;noGroup.report.memberCount=0;assert.equal(read(noGroup).rows[0].status,'NO_LINKED_GROUP');
const shared=setup();const s2=signal('s2','C','EXIT');shared.r.signals.push(s2);shared.capture([shared.sale,s2]);assert.equal(read(fixture(shared)).rows[0].status,'SHARED_DESTINATION');
const tax=setup();tax.sale.taxDeferredTransferEur=900;assert.equal(read(fixture(tax)).rows[0].status,'UNSUPPORTED_FISCAL_SCOPE');
const missing=setup();missing.dataset.assets[1].bars.shift();assert.equal(read(fixture(missing)).rows[0].status,'MISSING_COMPARABLE_QUOTES');
const invalid=setup();invalid.buy.feeEur=-1;assert.equal(read(fixture(invalid)).rows[0].status,'INVALID_COSTS');
function mutate(fn:(a:any)=>void){
 const x=structuredClone(f),a=JSON.parse(original.split('[ROTATION_CF_V2]')[1]);fn(a);
 const reason=old+' [ROTATION_CF_V2]'+JSON.stringify(a);
 x.evidence.signals.find(s=>s.id==='s')!.reason=reason;x.evidence.executions.find(s=>s.id==='s')!.reason=reason;
 assert.equal(read(x).rows[0].status,'NO_VALID_ANNOTATION');assert.equal(read(x).rows[0].proxy,null);
}
for(const fn of [
 (a:any)=>a.saleSignalId='u',(a:any)=>a.challengerSignalId='u',(a:any)=>a.challengerAssetId='U',(a:any)=>a.executionDate=start,
 (a:any)=>a.saleFeeEur=0,(a:any)=>a.saleTaxEur=0,(a:any)=>a.saleGrossEur=999,(a:any)=>a.incumbentTicker='other',
 (a:any)=>a.evidence='UNKNOWN',(a:any)=>a.horizons.S5.date=fillDate,(a:any)=>a.horizons.END.date='2099-01-01',
 (a:any)=>a.horizons.S5.challengerVsIncumbentPp=100,(a:any)=>a.horizons.S5.coreVsIncumbentPp=100,
 (a:any)=>a.horizons.S5.incumbentPct=-120,(a:any)=>a.horizons.S5.challengerPct=null,(a:any)=>delete a.horizons.END,
 (a:any)=>a.horizons.END.date=day(8),(a:any)=>a.horizons.S20=a.horizons.S5,
 (a:any)=>{a.coreAssetId=null;a.coreTicker=null},(a:any)=>a.status='MISSING_COMPARABLE_QUOTES',
])mutate(fn);
const one=structuredClone(f);one.evidence.executions.find(s=>s.id==='s')!.reason=old;assert.equal(read(one).rows[0].status,'NO_VALID_ANNOTATION');
const oldMarker=structuredClone(f);for(const l of [oldMarker.evidence.signals,oldMarker.evidence.executions])l.find(s=>s.id==='s')!.reason=old+' [ROTATION_CF_V1]{"version":1}';assert.equal(read(oldMarker).rows[0].status,'NO_VALID_ANNOTATION');
const badGroup=structuredClone(f);badGroup.report.entries[0].groups[0].destination.signalId='u';assert.equal(read(badGroup).rows[0].status,'NO_VALID_TRACE');
const zero=structuredClone(f);for(const l of [zero.evidence.signals,zero.evidence.executions])l.find(s=>s.id==='s')!.reason='Otra salida';assert.equal(read(zero).rows.length,0);
assert.deepEqual(read(JSON.parse(JSON.stringify(f))),read());
assert.equal(rotationCounterfactualDisplayReason(null as unknown as string),'N/D');
const malformed=structuredClone(f);malformed.evidence.signals.push(null as unknown as DynamicReplaySignal);assert.equal(read(malformed).rows[0].status,'NO_VALID_TRACE');
console.log('NAV150 validated actual linked proxy, missing/legacy/group/fiscal/cost states, 23 malformed or inconsistent mutants, exact archive preservation PASS');
if(process.env.NAV150_FIXTURE)fs.writeFileSync(process.env.NAV150_FIXTURE,JSON.stringify(f));
