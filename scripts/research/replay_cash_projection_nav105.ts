/** Research only: pure cash estimate from an already booked event anchor.
 * No engine capture, policy/portfolio mutation, transaction or UI wiring. */
import {accrueRemuneratedCashScenarioAfterTax} from '../../src/investment/decision/remuneratedCash'
import {estimateSpanishTaxOnCashInterest,type SpanishTaxSettings} from '../../src/investment/decision/spanishTaxModel'
import type {CashBenchmarkMode} from '../../src/investment/decision/cashBenchmark'
export type CashAnchor={date:string;cashEur:number;bookedSavingsIncomeByYear:Readonly<Record<string,number>>}
export type ProjectionSettings={mode:CashBenchmarkMode;fixedAnnualPct:number;tax:SpanishTaxSettings}
const dateOK=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s
export function projectCashFromBookedAnchor(anchor:CashAnchor,date:string,settings:ProjectionSettings){
 if(!dateOK(anchor.date)||!dateOK(date)||date<anchor.date||!Number.isFinite(anchor.cashEur)||anchor.cashEur<0)throw Error('NAV105_INVALID_ANCHOR_OR_DATE')
 const byYear=new Map(Object.entries(anchor.bookedSavingsIncomeByYear))
 if([...byYear].some(([yr,n])=>!(/^\d{4}$/.test(yr))||yr>anchor.date.slice(0,4)||!Number.isFinite(n)||n<0))throw Error('NAV105_INVALID_FISCAL_ANCHOR')
 const r=accrueRemuneratedCashScenarioAfterTax({cashEur:anchor.cashEur,mode:settings.mode,fixedAnnualPct:settings.fixedAnnualPct,fromDate:anchor.date,toDate:date,taxOnInterest:(gross,taxDate)=>{
  const y=taxDate.slice(0,4),prior=byYear.get(y)??0
  const tax=estimateSpanishTaxOnCashInterest(gross,settings.tax,prior).estimatedTaxEur
  byYear.set(y,prior+gross);return tax
 }})
 return {date,cashEur:r.cashEur,grossInterestEur:r.grossInterestEur,taxEur:r.taxEur,netInterestEur:r.netInterestEur,bookedSavingsIncomeByYear:Object.fromEntries(byYear)}
}
export function projectBookedCashPath(anchors:readonly CashAnchor[],dates:readonly string[],settings:ProjectionSettings){
 if(!anchors.length||anchors.some((x,i)=>!dateOK(x.date)||(i>0&&x.date<=anchors[i-1].date)))throw Error('NAV105_INVALID_BOOKING_ORDER')
 return dates.map(date=>{
  if(!dateOK(date)||date<anchors[0].date||date>anchors.at(-1)!.date)throw Error('NAV105_OUTSIDE_BOOKED_HORIZON')
  let i=anchors.length-1;while(anchors[i].date>date)i--;const anchor=anchors[i]
  return projectCashFromBookedAnchor(anchor,date,settings)
 })
}
