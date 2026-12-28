/** Disposable-checkout-only instrumented run: no permanent production patch. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url),file=p=>new URL(p,root),sha=s=>createHash('sha256').update(s).digest('hex');
const core='src/investment/decision/dynamicHistoricalReplayCore.ts',cash='src/investment/decision/cashBenchmark.ts';
const read=p=>fs.readFileSync(file(p),'utf8'),write=(p,s)=>fs.writeFileSync(file(p),s);
const originals=new Map([[core,read(core)],[cash,read(cash)]]);
assert.equal(sha(originals.get(core)),'78bc259b2de0dbf2954aaf76a22ff6e72782da5b2eaa72218ef99767be360d88','exact NAV105 core required');
assert.equal(sha(originals.get(cash)),'97fdf32d4fcaef43ad904d292c9e908a27a583acfcaeb4fb8095636159b8a629','exact NAV105 ledger required');
assert(process.argv.includes('--disposable-checkout'),'Explicit disposable checkout only');
assert(!fs.existsSync(file('.git')),'NAV106 requires extracted archive, never a Git checkout');
function one(s,a,b){assert.equal(s.split(a).length,2,'instrumentation anchor count '+a);return s.replace(a,b)}
let c=originals.get(core),k=originals.get(cash);
k+=`\n// NAV106 temporary read-only research snapshot, never deployed.
export function readNav106EngineSavingsLedger(){
 const state=activeReplayCashContext;if(!state||state.phase!=='ENGINE')throw Error('NAV106_NOT_ENGINE_PHASE');
 const years=new Set([...state.interestByYear.keys(),...state.realizedGainByYear.keys()]);
 return {bookedSavingsIncomeByYear:Object.fromEntries([...years].sort().map(y=>[y,(state.interestByYear.get(y)??0)+(state.realizedGainByYear.get(y)??0)])),grossInterestEur:state.engineGrossInterestEur,interestTaxEur:state.engineInterestTaxEur};
}\n`;
c=one(c,'recordActiveReplayRealizedGain, setActiveReplayCashDate }','recordActiveReplayRealizedGain, setActiveReplayCashDate, readNav106EngineSavingsLedger }');
c=one(c,'    const applyExternalFlow = (flow:',`    // NAV106 temporary instrumentation; no booking or strategy changes.
    const bookNav106 = (date:string,kind:string) => {
      const ledger=(globalThis as any)[Symbol.for('NAV106_SYNTHETIC_CAPTURE')];
      if(!Array.isArray(ledger))return;
      if(ledger.length&&date<ledger.at(-1).date)throw Error('NAV106_BOOKING_ORDER');
      ledger.push({date,kind,sequence:ledger.length,cashEur,...readNav106EngineSavingsLedger()});
    };
    const applyExternalFlow = (flow:`);
c=one(c,'lastCashDate = earlyExternalCashFlowAccounting || seededDelayedCashAccounting ? input.startDate : targetDate;','lastCashDate = earlyExternalCashFlowAccounting || seededDelayedCashAccounting ? input.startDate : targetDate;\n        bookNav106(lastCashDate,\'INITIAL\');');
c=one(c,'lastCashDate = flowDate;','lastCashDate = flowDate;\n          bookNav106(flowDate,\'ACCRUAL\');');
c=one(c,'applyExternalFlow(flow, flowDate);','applyExternalFlow(flow, flowDate);\n        bookNav106(flowDate,\'EXTERNAL_FLOW\');');
c=one(c,'lastCashDate = targetDate;','lastCashDate = targetDate;\n        bookNav106(targetDate,\'ACCRUAL\');');
c=one(c,'      lastCashDate = input.startDate;\n      if (input.researchStaticBuyHold)',"      lastCashDate = input.startDate;\n      bookNav106(lastCashDate,'INITIAL');\n      if (input.researchStaticBuyHold)");
c=one(c,'        advanceCashTo(exitDate);','        bookNav106(entryDate,\'STATIC_BUY\');\n        advanceCashTo(exitDate);');
c=one(c,'        if (cashEur < -0.01 || !Number.isFinite(cashEur)) {','        bookNav106(exitDate,\'STATIC_EXIT\');\n        if (cashEur < -0.01 || !Number.isFinite(cashEur)) {');
c=one(c,'      }});\n\n      signals.push(...planned.map','        bookNav106(commonExecutionDate,\'BATCH\');\n      }});\n\n      signals.push(...planned.map');
assert.equal(c.split('const finalPortfolio = portfolioValue(input.dataset, holdings, cashEur, endDate);').length,3);
c=c.replaceAll('const finalPortfolio = portfolioValue(input.dataset, holdings, cashEur, endDate);',"bookNav106(endDate,'FINAL');\n    const finalPortfolio = portfolioValue(input.dataset, holdings, cashEur, endDate);");
const generated=[];
const sources=[
 ['replay_shared_savings_base_nav102.ts','const result=DynamicHistoricalReplayEngine.run','const executed=result.signals', 'result','{mode:\'FIXED_USER_RATE\',fixedAnnualPct:c.rate,tax:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior}}','c.id'],
 ['replay_seeded_cash_clock_nav100.ts','const r=DynamicHistoricalReplayEngine.run','const hash=crypto.createHash','r','{mode:\'FIXED_USER_RATE\',fixedAnnualPct:s.rate,tax:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}}','s.id'],
 ['replay_cash_segmentation_nav101.ts','const r=DynamicHistoricalReplayEngine.run','const applied=r.appliedExternalCashFlows','r','{mode:c.mode,fixedAnnualPct:c.fixed,tax:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior}}','c.id']
];
function run(p){const r=spawnSync(process.execPath,['--import','tsx',file(p).pathname],{encoding:'utf8',timeout:85000,maxBuffer:16000000});if(r.status!==0)throw Error(p+'\n'+r.stderr+'\n'+r.stdout.slice(-1000));return r}
try{
 // Baseline actual wrapper, before instrumenting a single byte.
 const baseline=sources.map(([p])=>run('scripts/research/'+p));
 write(core,c);write(cash,k);
 for(const [i,[p,begin,after,result,settings,id]] of sources.entries()){
  let script=read('scripts/research/'+p);
  script="import {checkCapturedNav106,beginCaptureNav106} from './replay_cash_anchor_verify_nav106';\n"+script;
  script=one(script,begin,'beginCaptureNav106();\n '+begin);
  script=one(script,after,`checkCapturedNav106(${result},${settings},${id});\n `+after);
  if(i===0){
   script=one(script,' const r=DynamicHistoricalReplayEngine.run',' beginCaptureNav106();\n const r=DynamicHistoricalReplayEngine.run');
   script=one(script,' const buys=r.signals.filter'," checkCapturedNav106(r,{mode:'FIXED_USER_RATE',fixedAnnualPct:8,tax:{contextConfirmed:true,priorSavingsTaxableBaseEur:5990}},'hold_only_terminal');\n const buys=r.signals.filter");
  }
  const temp='scripts/research/.nav106-'+p;write(temp,script);generated.push(temp);
  const a=run(temp);
  assert.equal(a.stdout,baseline[i].stdout,'all reported complete wrapper hashes and economics unchanged '+p);
  process.stdout.write('NAV106 BASELINE EXACT '+p+' '+sha(a.stdout)+'\n');
  process.stdout.write(a.stderr);
 }
}finally{
 for(const [p,s] of originals){write(p,s);assert.equal(read(p),s,'restored source exact')}
 for(const p of generated)fs.unlinkSync(file(p));
}
