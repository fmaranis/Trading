/** Research only: schedule-independent valuation of the existing all-cash comparator.
 * Accrual is booked only at actual applied cash flows and terminal date. No live
 * portfolio, engine, strategy, UI or tax policy changes. */
import type {DynamicReplayAppliedCashFlow} from '../../src/investment/decision/replayExternalCashFlows';
import {projectCashFromBookedAnchor,projectBookedCashPath,type CashAnchor,type ProjectionSettings} from './replay_cash_projection_nav105';
const valid=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function independentBenchmarkAnchorsNav107(input:{initialCapitalEur:number;startDate:string;endDate:string;appliedFlows:readonly DynamicReplayAppliedCashFlow[];settings:ProjectionSettings}):CashAnchor[]{
 const {startDate,endDate,settings}=input;
 if(!valid(startDate)||!valid(endDate)||endDate<startDate||!Number.isFinite(input.initialCapitalEur)||input.initialCapitalEur<0)throw Error('NAV107_INVALID_HORIZON');
 const ordered=[...input.appliedFlows].sort((a,b)=>a.appliedDate.localeCompare(b.appliedDate)||a.id.localeCompare(b.id));
 let anchor:CashAnchor={date:startDate,cashEur:input.initialCapitalEur,bookedSavingsIncomeByYear:{}};
 const booked=new Map([[startDate,anchor]]);
 for(const f of ordered){
  if(!valid(f.appliedDate)||f.appliedDate<startDate||f.appliedDate>endDate||!Number.isFinite(f.amountEur))throw Error('NAV107_INVALID_APPLIED_FLOW');
  const p=projectCashFromBookedAnchor(anchor,f.appliedDate,settings);
  if(f.amountEur<0&&p.cashEur+f.amountEur<-.01)throw Error('REPLAY_EXTERNAL_WITHDRAWAL_EXCEEDS_CASH_BENCHMARK:'+f.appliedDate);
  anchor={date:f.appliedDate,cashEur:Math.max(0,p.cashEur+f.amountEur),bookedSavingsIncomeByYear:p.bookedSavingsIncomeByYear};booked.set(anchor.date,anchor);
 }
 const final=projectCashFromBookedAnchor(anchor,endDate,settings);
 booked.set(endDate,{date:endDate,cashEur:final.cashEur,bookedSavingsIncomeByYear:final.bookedSavingsIncomeByYear});
 return [...booked.values()];
}
export function independentBenchmarkValuesNav107(input:Parameters<typeof independentBenchmarkAnchorsNav107>[0],dates:readonly string[]){
 return projectBookedCashPath(independentBenchmarkAnchorsNav107(input),dates,input.settings).map(p=>p.cashEur);
}
