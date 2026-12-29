import { readReplayEngineCashLedger } from './cashBenchmark'

/** Explicit research capability, never included in the replay result, worker
 * messages, persistence or the portfolio decision input. The WeakMap keeps
 * the collector tied to one in-process invocation without a global active hook. */
const brand: unique symbol = Symbol('ReplayCashBookCapture')
export type ReplayCashBookCapture = Readonly<{ [brand]: true }>
export type ReplayCashBookingKind = 'INITIAL'|'ACCRUAL'|'EXTERNAL_FLOW'|'BATCH'|'STATIC_BUY'|'STATIC_EXIT'|'FINAL'
export interface ReplayCashBooking {
  date: string;
  kind: ReplayCashBookingKind;
  sequence: number;
  cashEur: number;
  bookedSavingsIncomeByYear: Readonly<Record<string, number>>;
  grossInterestEur: number;
  interestTaxEur: number;
}
type CollectorState={ phase:'UNUSED'|'RECORDING'|'COMPLETE'; rows:ReplayCashBooking[] }
const collectors=new WeakMap<ReplayCashBookCapture,CollectorState>()
export function createReplayCashBookCapture():ReplayCashBookCapture{
  const token:ReplayCashBookCapture=Object.freeze({[brand]:true as const})
  collectors.set(token,{phase:'UNUSED',rows:[]})
  return token
}
export function readReplayCashBookCapture(token:ReplayCashBookCapture):ReplayCashBooking[]{
  const state=collectors.get(token)
  if(state?.phase!=='COMPLETE')throw Error('REPLAY_CASH_BOOK_NOT_COMPLETE')
  return state.rows.map(row=>({...row,bookedSavingsIncomeByYear:{...row.bookedSavingsIncomeByYear}}))
}
export function beginReplayCashBookCapture(token:ReplayCashBookCapture|undefined){
  if(token===undefined)return null
  const state=collectors.get(token)
  if(state?.phase!=='UNUSED')throw Error('REPLAY_CASH_BOOK_INVALID_OR_REUSED_TOKEN')
  if(!readReplayEngineCashLedger())throw Error('REPLAY_CASH_BOOK_REQUIRES_ENGINE_CONTEXT')
  state.phase='RECORDING'
  return {
    record(date:string,kind:ReplayCashBookingKind,cashEur:number){
      if(state.phase!=='RECORDING')throw Error('REPLAY_CASH_BOOK_CLOSED')
      const previous=state.rows.at(-1),ledger=readReplayEngineCashLedger()
      if(!ledger||!Number.isFinite(cashEur)||cashEur<0||!/^\d{4}-\d{2}-\d{2}$/.test(date)||
        (previous?(date<previous.date||previous.kind==='FINAL'||kind==='INITIAL'):kind!=='INITIAL'))throw Error('REPLAY_CASH_BOOK_INVALID_BOOKING')
      state.rows.push({date,kind,sequence:state.rows.length,cashEur,...ledger})
    },
    complete(){
      if(state.phase!=='RECORDING'||state.rows[0]?.kind!=='INITIAL'||state.rows.at(-1)?.kind!=='FINAL')throw Error('REPLAY_CASH_BOOK_INCOMPLETE')
      state.phase='COMPLETE'
    }
  }
}
