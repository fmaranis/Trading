import type { MultiAssetDataset } from '../portfolioBacktesting/types';
import type { DynamicHistoricalReplayResult, DynamicReplayInitialPortfolio, DynamicReplayFrequency, DynamicReplaySimulationMode, DynamicReplayInitialPortfolioSource } from './dynamicHistoricalReplay';
import type { CashBenchmarkMode } from './cashBenchmark';
import type { SpanishTaxSettings } from './spanishTaxModel';

type ChunkConfig = { startDate:string; frequency:DynamicReplayFrequency; initialCapitalEur:number; simulationMode:DynamicReplaySimulationMode; initialPortfolioSource:DynamicReplayInitialPortfolioSource; initialPortfolio?:DynamicReplayInitialPortfolio; cashBenchmarkMode:CashBenchmarkMode; cashBenchmarkAnnualPct:number; valuationTaxSettings?:SpanishTaxSettings };
export type ReplayChunkReceipt = { runId:number; requestedEndDate:string; expectedStartDate:string|null; expectedEndDate:string|null; frequency:DynamicReplayFrequency; initialCapitalEur:number; simulationMode:DynamicReplaySimulationMode; initialPortfolioSource:DynamicReplayInitialPortfolioSource; cashBenchmarkMode:CashBenchmarkMode; cashBenchmarkFixedAnnualPct:number; taxMethod:'CONFIGURED_PROGRESSIVE'|'CONSERVATIVE_MAX_RATE' };
/** Independently bind the returned accounting envelope to the already frozen
 * dataset/config. A requested end can legitimately be after the last quote;
 * a seeded portfolio may begin on its first common observed session. */
export function buildReplayChunkReceipt(runId:number,requestedEndDate:string,config:ChunkConfig,dataset:MultiAssetDataset):ReplayChunkReceipt {
  const available=dataset.assets.map(asset=>({id:asset.assetId,dates:asset.bars.map(bar=>bar.timestamp.slice(0,10)).filter(date=>date<=requestedEndDate)}));
  const end=available.flatMap(asset=>asset.dates.slice(-1)).sort().at(-1)??null;
  const ids=[...new Set(config.initialPortfolio?.allocations.map(row=>row.assetId).filter(Boolean)??[])];
  const calendars=ids.map(id=>new Set(available.find(asset=>asset.id===id)?.dates.filter(d=>d>=config.startDate)??[]));
  const start=calendars.length?[...calendars[0]].sort().find(d=>calendars.every(c=>c.has(d)))??null:config.startDate;
  return {runId,requestedEndDate,expectedStartDate:start,expectedEndDate:end,frequency:config.frequency,initialCapitalEur:config.initialCapitalEur,simulationMode:config.simulationMode,initialPortfolioSource:config.initialPortfolioSource,cashBenchmarkMode:config.cashBenchmarkMode,cashBenchmarkFixedAnnualPct:Number.isFinite(config.cashBenchmarkAnnualPct)?Math.max(0,config.cashBenchmarkAnnualPct):2.5,taxMethod:config.valuationTaxSettings?.contextConfirmed?'CONFIGURED_PROGRESSIVE':'CONSERVATIVE_MAX_RATE'};
}
export function replayChunkReceiptMatches(receipt:ReplayChunkReceipt,response:{runId?:number;requestedEndDate:string;result:DynamicHistoricalReplayResult}):boolean {
  const r=response.result;
  return Boolean(r&&receipt.expectedStartDate&&receipt.expectedEndDate&&response.runId===receipt.runId&&response.requestedEndDate===receipt.requestedEndDate
    &&r.requestedStartDate===receipt.expectedStartDate&&r.endDate===receipt.expectedEndDate&&r.startDate>=r.requestedStartDate&&r.startDate<=r.endDate
    &&Number.isFinite(r.initialCapitalEur)&&r.initialCapitalEur===receipt.initialCapitalEur&&r.frequency===receipt.frequency&&r.simulationMode===receipt.simulationMode
    &&r.initialPortfolioSource===receipt.initialPortfolioSource&&r.cashBenchmarkMode===receipt.cashBenchmarkMode&&r.cashBenchmarkFixedAnnualPct===receipt.cashBenchmarkFixedAnnualPct&&r.taxMethod===receipt.taxMethod);
}
