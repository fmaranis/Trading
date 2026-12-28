import assert from 'node:assert/strict'
import {beginReplayCashContext,endReplayCashContext,activeReplayCashContextSnapshot,activeReplaySavingsIncomeBeforeCurrentYear,setActiveReplayCashDate,recordActiveReplayRealizedGain} from '../../src/investment/decision/cashBenchmark'
import {accrueRemuneratedCash} from '../../src/investment/decision/remuneratedCash'
import {projectCashFromBookedAnchor,projectBookedCashPath,type CashAnchor,type ProjectionSettings} from './replay_cash_projection_nav105'
let n=0
const equal=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++}
const near=(a:number,b:number)=>{assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);n++}
const dates=['2022-07-14','2022-09-10','2022-12-30','2023-01-03','2023-10-10','2024-01-31']
for(const mode of ['FIXED_USER_RATE','HISTORICAL_ECB_DFR_FLOOR_0'] as const)for(const confirmed of [false,true])for(const rate of [0,8]){
 const settings:ProjectionSettings={mode,fixedAnnualPct:rate,tax:{contextConfirmed:confirmed,priorSavingsTaxableBaseEur:5990}}
 beginReplayCashContext({mode,fixedAnnualPct:rate,startDate:dates[0],taxSettings:settings.tax})
 try{
  let cash=1e6,gross=0,tax=0;const anchors:CashAnchor[]=[{date:dates[0],cashEur:cash,bookedSavingsIncomeByYear:{}}]
  for(let i=1;i<dates.length;i++){
   const prev=anchors.at(-1)!,date=dates[i],advance=projectCashFromBookedAnchor(prev,date,settings)
   const actual=accrueRemuneratedCash(cash,rate,prev.date,date)
   near(actual.cashEur,advance.cashEur);near(actual.interestEur,advance.grossInterestEur)
   gross+=advance.grossInterestEur;tax+=advance.taxEur;cash=actual.cashEur
   const flow=[0,10000,-2500,0,500,0][i],gain=[0,0,100000,5000,0,0][i]
   cash+=flow
   if(confirmed&&gain){setActiveReplayCashDate(date);recordActiveReplayRealizedGain(gain)}
   const income={...advance.bookedSavingsIncomeByYear};if(confirmed)income[date.slice(0,4)]=(income[date.slice(0,4)]??0)+gain
   if(confirmed)near(activeReplaySavingsIncomeBeforeCurrentYear(),income[date.slice(0,4)]??0)
   anchors.push({date,cashEur:cash,bookedSavingsIncomeByYear:income})
  }
  const engine=activeReplayCashContextSnapshot()!;near(engine.grossInterestEur,gross);near(engine.interestTaxEur,tax)
  const before=JSON.stringify(anchors),sampled=projectBookedCashPath(anchors,dates,settings)
  for(let i=0;i<dates.length;i++)near(sampled[i].cashEur,anchors[i].cashEur)
  const query=['2022-08-03','2022-12-31','2023-01-01','2023-08-27','2024-01-30']
  const values=projectBookedCashPath(anchors,query,settings)
  for(const [i,d] of query.entries())equal(projectBookedCashPath(anchors,[d],settings)[0],values[i])
  equal(projectBookedCashPath(anchors,[...query].reverse(),settings),[...values].reverse())
  equal(JSON.stringify(anchors),before);equal(activeReplayCashContextSnapshot(),engine)
 }finally{endReplayCashContext()}
}
assert.throws(()=>projectCashFromBookedAnchor({date:'2022-01-01',cashEur:100,bookedSavingsIncomeByYear:{2023:1}},'2022-04-04',{mode:'FIXED_USER_RATE',fixedAnnualPct:8,tax:{contextConfirmed:false,priorSavingsTaxableBaseEur:0}}),/INVALID_FISCAL_ANCHOR/);n++
console.log('NAV105',n,'checks PASS; actual engine cash booking API vs pure research projection, no engine integration')
