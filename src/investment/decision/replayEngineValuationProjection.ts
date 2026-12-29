import type { ReplayCashBooking } from './replayCashBookCapture'
import type { CashBenchmarkMode } from './cashBenchmark'
import type { DynamicReplayEquityPoint } from './dynamicHistoricalReplayCore'
import { accrueRemuneratedCashScenarioAfterTax } from './remuneratedCash'
import { estimateSpanishTaxOnCashInterest, type SpanishTaxSettings } from './spanishTaxModel'

type ProjectionSettings={mode:CashBenchmarkMode;fixedAnnualPct:number;tax:SpanishTaxSettings}
const dateOK=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s
/** Observe the balance after the most recent booked event. Estimating at
 * another date never books interest, accrues a second tax, changes the
 * engine ledger or borrows a later valuation. */
export function projectReplayCashBooking(anchor:ReplayCashBooking,date:string,settings:ProjectionSettings):number{
  if(!dateOK(anchor.date)||!dateOK(date)||date<anchor.date||!Number.isFinite(anchor.cashEur)||anchor.cashEur<0)throw Error('REPLAY_VALUATION_INVALID_ANCHOR')
  const history=new Map(Object.entries(anchor.bookedSavingsIncomeByYear))
  if([...history].some(([yr,n])=>!(/^\d{4}$/.test(yr))||yr>anchor.date.slice(0,4)||!Number.isFinite(n)||n<0))throw Error('REPLAY_VALUATION_INVALID_SAVINGS_BASIS')
  return accrueRemuneratedCashScenarioAfterTax({
    cashEur:anchor.cashEur,mode:settings.mode,fixedAnnualPct:settings.fixedAnnualPct,fromDate:anchor.date,toDate:date,
    taxOnInterest:(gross,taxDate)=>{
      const year=taxDate.slice(0,4),prior=history.get(year)??0
      const tax=estimateSpanishTaxOnCashInterest(gross,settings.tax,prior).estimatedTaxEur
      history.set(year,prior+gross);return tax
    }
  }).cashEur
}
// The caller must attest the actual initial portfolio had zero cash and no
// cash event before the engine's first booking. Do not extrapolate an anchor.
export type ZeroSeedPrefixProof={source:'SEEDED_PORTFOLIO_NO_CASH';startDate:string;initialSeedCashEur:0}
export type ReplayEngineValuationProjection=
 | {status:'UNAVAILABLE';reason:'BEFORE_FIRST_BOOKING'|'TERMINAL_MARKET_VALUE_MISMATCH';dates:string[];terminalDeltaEur?:number}
 | {status:'PROJECTED';path:DynamicReplayEquityPoint[];maxDrawdownPct:number;terminalDeltaEur:number}
export function projectReplayEngineValuationPath(input:{
  bookings:readonly ReplayCashBooking[];
  path:readonly DynamicReplayEquityPoint[];
  settings:ProjectionSettings;
  initialCapitalEur:number;
  appliedFlowCount:number;
  finalValueEur:number;
  zeroSeedPrefixProof?:ZeroSeedPrefixProof;
}):ReplayEngineValuationProjection{
  const {bookings,path,settings,initialCapitalEur,appliedFlowCount,finalValueEur}=input
  if(!bookings.length||bookings[0].kind!=='INITIAL'||bookings.at(-1)?.kind!=='FINAL'||
    bookings.some((b,i)=>!dateOK(b.date)||b.sequence!==i||!Number.isFinite(b.cashEur)||b.cashEur<0||(i>0&&(b.date<bookings[i-1].date||b.kind==='INITIAL'))||(i<bookings.length-1&&b.kind==='FINAL')||Object.entries(b.bookedSavingsIncomeByYear).some(([yr,n])=>!(/^\d{4}$/.test(yr))||yr>b.date.slice(0,4)||!Number.isFinite(n)||n<0))||
    !Number.isFinite(initialCapitalEur)||initialCapitalEur<=0||!Number.isFinite(finalValueEur)||
    !Number.isInteger(appliedFlowCount)||appliedFlowCount<0||!path.length||
    path.some((p,i)=>!dateOK(p.date)||!Number.isFinite(p.investedEur)||p.investedEur<0||
      !Number.isFinite(p.externalCashFlowEur??0)||(i>0&&p.date<=path[i-1].date))||
    path.at(-1)?.date!==bookings.at(-1)?.date)throw Error('REPLAY_VALUATION_INVALID_TIMELINE')
  const prior=path.filter(p=>p.date<bookings[0].date).map(p=>p.date)
  const zeroProof=input.zeroSeedPrefixProof
  const provenZero=prior.length>0&&zeroProof?.source==='SEEDED_PORTFOLIO_NO_CASH'&&zeroProof.initialSeedCashEur===0&&dateOK(zeroProof.startDate)&&zeroProof.startDate<=path[0].date&&bookings[0].cashEur===0&&
    path.filter(p=>p.date<bookings[0].date).every(p=>p.cashEur===0&&(p.externalCashFlowEur??0)===0&&(p.cumulativeNetExternalCashFlowEur??0)===0)
  if(prior.length&&!provenZero)return {status:'UNAVAILABLE',reason:'BEFORE_FIRST_BOOKING',dates:prior}
  const actualTerminal=bookings.at(-1)!.cashEur+path.at(-1)!.investedEur
  const gap=actualTerminal-finalValueEur
  if(Math.abs(gap)>Math.max(.00002,Math.abs(finalValueEur)*1e-12))return {status:'UNAVAILABLE',reason:'TERMINAL_MARKET_VALUE_MISMATCH',dates:[path.at(-1)!.date],terminalDeltaEur:gap}
  let idx=0,previousEquity:number|null=null,adjusted=initialCapitalEur,peak=0,maxDrawdownPct=0
  const projected=path.map(point=>{
    while(idx+1<bookings.length&&bookings[idx+1].date<=point.date)idx++
    const cashEur=point.date<bookings[0].date?0:projectReplayCashBooking(bookings[idx],point.date,settings),equityEur=cashEur+point.investedEur
    const flow=point.externalCashFlowEur??0
    if(appliedFlowCount){
      if(previousEquity===null)adjusted=initialCapitalEur*equityEur/Math.max(1e-9,initialCapitalEur+flow)
      else if(previousEquity+flow>1e-9)adjusted*=equityEur/(previousEquity+flow)
    }else adjusted=equityEur
    previousEquity=equityEur
    peak=Math.max(peak,adjusted)
    if(peak>0)maxDrawdownPct=Math.max(maxDrawdownPct,(peak-adjusted)/peak*100)
    return {...point,cashEur,equityEur,cashFlowAdjustedEquityEur:adjusted}
  })
  return {status:'PROJECTED',path:projected,maxDrawdownPct,terminalDeltaEur:gap}
}
