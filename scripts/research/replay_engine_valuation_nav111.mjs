/** Run the same independent NAV100/101/102 synthetic wrappers with and
 * without the explicit capture token; source files are never instrumented. */
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=new URL('../../',import.meta.url),file=p=>new URL(p,root),sha=s=>createHash('sha256').update(s).digest('hex');
const sources=[
 ['replay_shared_savings_base_nav102.ts','const result=DynamicHistoricalReplayEngine.run({','const executed=result.signals','result',"{mode:'FIXED_USER_RATE',fixedAnnualPct:c.rate,tax:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior}}",'c.id'],
 ['replay_seeded_cash_clock_nav100.ts','const r=DynamicHistoricalReplayEngine.run({','const hash=crypto.createHash','r',"{mode:'FIXED_USER_RATE',fixedAnnualPct:s.rate,tax:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}}",'s.id'],
 ['replay_cash_segmentation_nav101.ts','const r=DynamicHistoricalReplayEngine.run({','const applied=r.appliedExternalCashFlows','r',"{mode:c.mode,fixedAnnualPct:c.fixed,tax:{contextConfirmed:c.confirmed,priorSavingsTaxableBaseEur:c.prior}}",'c.id']
];
const created=[];
function one(s,a,b){assert.equal(s.split(a).length,2,'source anchor '+a);return s.replace(a,b)}
function run(p){const r=spawnSync(process.execPath,['--import','tsx',file(p).pathname],{encoding:'utf8',timeout:85000,maxBuffer:16000000});if(r.status!==0)throw Error(p+'\n'+r.stderr+'\n'+r.stdout.slice(-1000));return r}
try{
 for(const [i,[p,begin,after,result,settings,id]] of sources.entries()){
  const original=fs.readFileSync(file('scripts/research/'+p),'utf8');
  let s="import {checkValuationNav111} from './replay_engine_valuation_verify_nav111';\nimport {createReplayCashBookCapture} from '../../src/investment/decision/replayCashBookCapture';\n"+original;
  s=one(s,begin,'const token=createReplayCashBookCapture();\n '+begin+'researchCashBookCapture:token,');
  s=one(s,after,`checkValuationNav111(token,${result},${settings},${id}${i===1?",s.seed===0?{source:'SEEDED_PORTFOLIO_NO_CASH',startDate:date(s.start),initialSeedCashEur:0}:undefined":""});\n `+after);
  if(i===0){
   const b='const r=DynamicHistoricalReplayEngine.run({';
   s=one(s,b,'const token=createReplayCashBookCapture();\n '+b+'researchCashBookCapture:token,');
   s=one(s,' const buys=r.signals.filter'," checkValuationNav111(token,r,{mode:'FIXED_USER_RATE',fixedAnnualPct:8,tax:{contextConfirmed:true,priorSavingsTaxableBaseEur:5990}},'hold_only_terminal');\n const buys=r.signals.filter");
  }
  const temp='scripts/research/.nav111-'+p;fs.writeFileSync(file(temp),s,{flag:'wx'});created.push(temp);
  const a=run('scripts/research/'+p),b=run(temp);
  assert.equal(b.stdout,a.stdout,'complete wrapper output and decisions unchanged '+p);
  assert.equal(fs.readFileSync(file('scripts/research/'+p),'utf8'),original);
  process.stdout.write('NAV111 BASELINE EXACT '+p+' '+sha(a.stdout)+'\n');
  process.stdout.write(b.stderr);
 }
}finally{for(const p of created)fs.unlinkSync(file(p))}
