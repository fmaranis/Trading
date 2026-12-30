import type { MultiAssetDataset } from '../portfolioBacktesting/types';
import type { DynamicHistoricalReplayResult, DynamicReplayInitialPortfolio, DynamicReplayFrequency, DynamicReplaySimulationMode, DynamicReplayInitialPortfolioSource } from './dynamicHistoricalReplay';
import type { CashBenchmarkMode } from './cashBenchmark';
import type { SpanishTaxSettings } from './spanishTaxModel';

type ChunkConfig = { startDate:string; frequency:DynamicReplayFrequency; initialCapitalEur:number; simulationMode:DynamicReplaySimulationMode; initialPortfolioSource:DynamicReplayInitialPortfolioSource; initialPortfolio?:DynamicReplayInitialPortfolio; cashBenchmarkMode:CashBenchmarkMode; cashBenchmarkAnnualPct:number; valuationTaxSettings?:SpanishTaxSettings };
type InitialAllocationReceipt = { assetId:string; amountEur:number; price:number; units:number; };
export type ReplayChunkReceipt = { runId:number; requestedEndDate:string; expectedStartDate:string|null; expectedEndDate:string|null; initialAllocations:InitialAllocationReceipt[]|null; frequency:DynamicReplayFrequency; initialCapitalEur:number; simulationMode:DynamicReplaySimulationMode; initialPortfolioSource:DynamicReplayInitialPortfolioSource; cashBenchmarkMode:CashBenchmarkMode; cashBenchmarkFixedAnnualPct:number; taxMethod:'CONFIGURED_PROGRESSIVE'|'CONSERVATIVE_MAX_RATE' };
/** Independently bind the returned accounting envelope to the already frozen
 * dataset/config. A requested end can legitimately be after the last quote;
 * a seeded portfolio may begin on its first common observed session. */
export function buildReplayChunkReceipt(runId:number,requestedEndDate:string,config:ChunkConfig,dataset:MultiAssetDataset):ReplayChunkReceipt {
  const available=dataset.assets.map(asset=>({id:asset.assetId,dates:asset.bars.map(bar=>bar.timestamp.slice(0,10)).filter(date=>date<=requestedEndDate)}));
  const end=available.flatMap(asset=>asset.dates.slice(-1)).sort().at(-1)??null;
  const ids=[...new Set(config.initialPortfolio?.allocations.map(row=>row.assetId).filter(Boolean)??[])];
  const calendars=ids.map(id=>new Set(available.find(asset=>asset.id===id)?.dates.filter(d=>d>=config.startDate)??[]));
  const start=calendars.length?[...calendars[0]].sort().find(d=>calendars.every(c=>c.has(d)))??null:config.startDate;
  const normalized=(config.initialPortfolio?.allocations??[]).map(row=>({assetId:String(row.assetId||'').trim(),amountEur:Math.max(0,Number(row.amountEur)||0)})).filter(row=>row.assetId&&row.amountEur>0);
  const initialAllocations:InitialAllocationReceipt[]=[];
  let validSeed=new Set(normalized.map(row=>row.assetId)).size===normalized.length;
  for(const row of normalized){
    const price=dataset.assets.find(asset=>asset.assetId===row.assetId)?.bars.filter(bar=>start!==null&&bar.timestamp.slice(0,10)<=start).at(-1)?.close;
    if(typeof price!=='number'||!Number.isFinite(price)||!(price>0)||!Number.isFinite(row.amountEur)){validSeed=false;break;}
    initialAllocations.push({...row,price,units:row.amountEur/price});
  }
  return {runId,requestedEndDate,expectedStartDate:start,expectedEndDate:end,initialAllocations:validSeed?initialAllocations:null,frequency:config.frequency,initialCapitalEur:config.initialCapitalEur,simulationMode:config.simulationMode,initialPortfolioSource:config.initialPortfolioSource,cashBenchmarkMode:config.cashBenchmarkMode,cashBenchmarkFixedAnnualPct:Number.isFinite(config.cashBenchmarkAnnualPct)?Math.max(0,config.cashBenchmarkAnnualPct):2.5,taxMethod:config.valuationTaxSettings?.contextConfirmed?'CONFIGURED_PROGRESSIVE':'CONSERVATIVE_MAX_RATE'};
}
/** The worker retains every executed initial allocation even when HOLD_ONLY
 * has no motor decisions. Bind the actual initial-state signals, not only
 * the label MANUAL/CURRENT_PORTFOLIO or the same total capital. */
function initialAllocationsMatch(receipt:ReplayChunkReceipt,result:DynamicHistoricalReplayResult):boolean {
  const expected=receipt.initialAllocations;
  if(!expected||!Array.isArray(result.signals))return false;
  const actual=result.signals.filter(signal=>signal?.isInitialAllocation===true);
  if(actual.length!==expected.length)return false;
  const byAsset=new Map(actual.map(signal=>[signal.assetId,signal]));
  if(byAsset.size!==actual.length)return false;
  return expected.every(row=>{
    const signal=byAsset.get(row.assetId);
    return Boolean(signal&&signal.id===`${receipt.expectedStartDate}_${row.assetId}_INITIAL`
      &&signal.signalDate===receipt.expectedStartDate&&signal.executionDate===receipt.expectedStartDate
      &&signal.action==='BUY'&&signal.executed===true&&signal.notionalEur===row.amountEur
      &&signal.recommendedAmountEur===row.amountEur&&signal.executionPriceEur===row.price
      &&signal.unitsDelta===row.units&&signal.targetWeight===row.amountEur/receipt.initialCapitalEur
      &&signal.currentWeight===0&&signal.feeEur===0&&signal.realizedGainEur===0
      &&signal.estimatedTaxEur===0&&signal.taxDeferredTransferEur===0);
  });
}
export function replayChunkReceiptMatches(receipt:ReplayChunkReceipt,response:{runId?:number;requestedEndDate:string;result:DynamicHistoricalReplayResult}):boolean {
  const r=response.result;
  return Boolean(r&&receipt.expectedStartDate&&receipt.expectedEndDate&&response.runId===receipt.runId&&response.requestedEndDate===receipt.requestedEndDate
    &&r.requestedStartDate===receipt.expectedStartDate&&r.endDate===receipt.expectedEndDate&&r.startDate>=r.requestedStartDate&&r.startDate<=r.endDate
    &&Number.isFinite(r.initialCapitalEur)&&r.initialCapitalEur===receipt.initialCapitalEur&&r.frequency===receipt.frequency&&r.simulationMode===receipt.simulationMode
    &&r.initialPortfolioSource===receipt.initialPortfolioSource&&r.cashBenchmarkMode===receipt.cashBenchmarkMode&&r.cashBenchmarkFixedAnnualPct===receipt.cashBenchmarkFixedAnnualPct&&r.taxMethod===receipt.taxMethod&&initialAllocationsMatch(receipt,r));
}
