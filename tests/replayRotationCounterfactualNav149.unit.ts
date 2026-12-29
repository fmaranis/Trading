import assert from 'node:assert/strict';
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
}
{
 const t=setup(),a=t.run();assert.equal(a.status,'OBSERVED_PROXY');assert.equal(a.challengerSignalId,'b');
 // Shared dates 3,5,6,7,8,9,10. Independent arithmetic: observed sale 1000, costs 2+20+3.
 assert.equal(a.horizons.S5.date,day(9));assert.equal(a.horizons.END.date,day(10));
 assert.ok(Math.abs(a.horizons.S5.incumbentPct!-6)<1e-10);
 assert.ok(Math.abs(a.horizons.S5.challengerPct!-(975*1.12/1000-1)*100)<1e-10);
 assert.ok(Math.abs(a.horizons.S5.corePct!-(978*1.18/1000-1)*100)<1e-10);
 assert.equal(a.horizons.S20.date,null);assert.equal(a.horizons.S60.date,null);
 assert.equal(a.evidence,'SYNTHETIC');const first=t.sale.reason;
 assert.deepEqual(t.run(),a);assert.equal(t.sale.reason,first);
}
{
 const t=setup();delete t.r.rotationExecutionAudit;assert.equal(t.run().status,'NO_VALID_TRACE');
}
{
 const t=setup();t.buy.signalDate=day(2);assert.equal(t.run().status,'NO_VALID_TRACE');
}
{
 const t=setup();t.r.rotationExecutionAudit!.decisions[0].groups=[];assert.equal(t.run().status,'NO_LINKED_GROUP');
}
{
 const t=setup(),s2=signal('s2','C','EXIT');t.r.signals.push(s2);t.capture([t.sale,s2]);assert.equal(t.run().status,'SHARED_DESTINATION');
}
{
 const t=setup();t.buy.executed=false;t.buy.executionDate=null;t.capture();assert.equal(t.run().status,'INCOMPLETE_EXECUTION');
}
{
 const t=setup();t.r.rotationExecutionAudit!.decisions[0].groups[0].destination.signalId='u';assert.equal(t.run().status,'NO_VALID_TRACE');
}
{
 const t=setup();t.dataset.assets[1].bars.shift();assert.equal(t.run().status,'MISSING_COMPARABLE_QUOTES');
}
{
 const t=setup();t.dataset.assets[1].bars[0].open=0;assert.equal(t.run().status,'MISSING_COMPARABLE_QUOTES');
}
{
 const t=setup();t.dataset.assets[1].currency='USD';assert.equal(t.run().status,'MISSING_COMPARABLE_QUOTES');
}
{
 const t=setup();t.dataset.assets[1].provenance.sourceType='REAL';assert.equal(t.run().status,'MISSING_COMPARABLE_QUOTES');
}
{
 const t=setup();t.dataset.assets[1].bars.push({...t.dataset.assets[1].bars[1]});assert.equal(t.run().status,'MISSING_COMPARABLE_QUOTES');
}
{
 const t=setup();t.buy.feeEur=-1;assert.equal(t.run().status,'INVALID_COSTS');
}
{
 const t=setup();t.sale.taxDeferredTransferEur=900;assert.equal(t.run().status,'UNSUPPORTED_FISCAL_SCOPE');
}
{
 const t=setup();t.dataset.assets[2].bars=t.dataset.assets[2].bars.filter(b=>!b.timestamp.startsWith(day(9)));
 const a=t.run();assert.equal(a.horizons.S5.date,day(9));assert.equal(a.horizons.S5.corePct,null);assert.equal(a.horizons.S5.challengerPct!==null,true);
}
{
 const t=setup();t.unrelated.reason='Entrada por rotación persistente';t.sale.reason=old.replace('B aparece','U aparece');assert.equal(t.run().challengerSignalId,'b');
}
console.log(count+' historical counterfactual checks PASS; actual link only, same dates, cost proxy, missing evidence, idempotent and economics unchanged');
{
 const t=setup();t.dataset.assets[1].bars.push({...t.dataset.assets[1].bars[1],close:0});assert.equal(t.run().status,'MISSING_COMPARABLE_QUOTES');
}
{
 const t=setup();t.dataset.assets[2].bars.push({...t.dataset.assets[2].bars[2]});const a=t.run();assert.equal(a.coreAssetId,coreId);assert.equal(a.horizons.S5.corePct,null);
}
console.log(count+' total checks PASS including invalid duplicate and no future core reselection');
