import assert from 'node:assert/strict';
import { buildPortfolioExecutionPlan } from '../src/investment/decision/portfolioExecutionPlan';
import { applyPortfolioExecutionLine, PortfolioStateExecutionService } from '../src/investment/decision/portfolioStateExecution';

import { PortfolioExecutionHistoryService } from '../src/investment/decision/portfolioExecutionHistory';
import { UserPortfolioService } from '../src/investment/decision/userPortfolio';
import { TaxLotLedgerService } from '../src/investment/decision/spanishTaxModel';

let passed = 0;
function ok(condition: unknown, message: string) { assert.ok(condition, message); passed++; }

const portfolio: any = {
  cashEur: 300,
  holdings: [{ ticker: 'ETF1.DE', shares: 5 }],
  funds: [{ id: 'fund_old', isin: 'OLD123', name: 'Fondo antiguo', category: 'GLOBAL_EQUITY', investedEur: 500, currentValueEur: 520, units: null, transferable: true }],
  stagedCapitalPlan: { availableEur: 200, horizonMonths: 12, preferredMode: 'MONTHLY' },
  updatedAt: new Date().toISOString()
};
const scan: any = { candidates: [
  { asset: { assetId: 'ETF1', ticker: 'ETF1.DE', isin: 'ETFISIN1', name: 'ETF actual', category: 'EUROPE_EQUITY', instrumentType: 'ETF_ETC' }, lastClose: 50, momentum120Pct: 8 },
  { asset: { assetId: 'ETF2', ticker: 'ETF2.DE', isin: 'ETFISIN2', name: 'ETF destino', category: 'SMALL_CAP', instrumentType: 'ETF_ETC' }, lastClose: 40, momentum120Pct: 10 },
  { asset: { assetId: 'CHEAP', ticker: 'CHEAP.DE', isin: 'CHEAPISIN', name: 'ETF barato', category: 'HEALTHCARE', instrumentType: 'ETF_ETC' }, lastClose: 20, momentum120Pct: 10 },
  { asset: { assetId: 'WEAK', ticker: 'WEAK.DE', isin: 'WEAKISIN', name: 'ETF débil', category: 'TECHNOLOGY', instrumentType: 'ETF_ETC' }, lastClose: 50, momentum120Pct: 0.5 },
  { asset: { assetId: 'FUND2', ticker: 'FUND2', isin: 'NEW456', name: 'Fondo destino', category: 'US_EQUITY', instrumentType: 'MUTUAL_FUND' }, lastClose: 1, momentum120Pct: 8 }
]};

const portfolioDecision: any = {
  currentInvestedValueEur: 770, currentCashEur: 30, pendingCapitalEur: 200, totalPlannedCapitalEur: 1000,
  exposures: [
    { category: 'EUROPE_EQUITY', gapEur: -100 }, { category: 'GLOBAL_EQUITY', gapEur: -200 },
    { category: 'SMALL_CAP', gapEur: 160 }, { category: 'US_EQUITY', gapEur: 200 }
  ],
  existingPositions: [
    { id: 'ETF1.DE', label: 'ETF actual', instrumentType: 'ETF_ETC', category: 'EUROPE_EQUITY', currentValueEur: 250, action: 'REDUCE', reason: 'Sobreponderación.' },
    { id: 'fund_old', label: 'Fondo antiguo', instrumentType: 'MUTUAL_FUND', category: 'GLOBAL_EQUITY', currentValueEur: 520, action: 'REVIEW_TRANSFER', reason: 'Revisar traspaso.' }
  ],
  contributions: [
    { category: 'SMALL_CAP', assetId: 'ETF2', ticker: 'ETF2.DE', name: 'ETF destino', instrumentType: 'ETF_ETC', amountEur: 160, targetCategoryGapEur: 160, reason: 'Cubrir déficit.' },
    { category: 'US_EQUITY', assetId: 'FUND2', ticker: 'FUND2', name: 'Fondo destino', instrumentType: 'MUTUAL_FUND', amountEur: 200, targetCategoryGapEur: 200, reason: 'Cubrir déficit.' }
  ], warnings: []
};
const plan = buildPortfolioExecutionPlan({ portfolio, scan, decisionAsOf: '2026-08-28', portfolioDecision, cashBenchmarkAnnualPct: 2.5 });

const usdCandidate = {
  asset: {
    assetId: 'USD_NVDA', ticker: 'NVDA', isin: 'US67066G1040',
    name: 'NVIDIA Corporation', category: 'SEMICONDUCTORS',
    currency: 'USD', instrumentType: 'ETF_ETC'
  },
  lastClose: 100, momentum120Pct: 30
};
const usdScan = { ...scan, candidates: [...scan.candidates, usdCandidate] };
const usdBuyDecision = {
  ...portfolioDecision, existingPositions: [],
  contributions: [{
    category: 'SEMICONDUCTORS', assetId: 'USD_NVDA', ticker: 'NVDA',
    name: 'NVIDIA Corporation', instrumentType: 'ETF_ETC',
    amountEur: 300, targetCategoryGapEur: 300, reason: 'USD_RESEARCH_ONLY'
  }]
};
const usdBuyPlan = buildPortfolioExecutionPlan({
  portfolio, scan: usdScan, decisionAsOf: '2026-08-28',
  portfolioDecision: usdBuyDecision, cashBenchmarkAnnualPct: 2.5
});
ok(usdBuyPlan.lines.some(line => line.targetTicker === 'NVDA' && line.action === 'REVIEW')
  && !usdBuyPlan.lines.some(line => line.targetTicker === 'NVDA' && line.action === 'BUY_ETF'),
  'even an injected USD buy contribution cannot become an executable EUR order');
const usdSellDecision = {
  ...portfolioDecision, contributions: [],
  existingPositions: [{
    id: 'NVDA', label: 'NVIDIA', instrumentType: 'ETF_ETC',
    category: 'SEMICONDUCTORS', currentValueEur: 300,
    action: 'EXIT', reason: 'USD_RESEARCH_ONLY'
  }]
};
const usdSellPlan = buildPortfolioExecutionPlan({
  portfolio: { ...portfolio, holdings: [...portfolio.holdings, { ticker: 'NVDA', shares: 3 }] },
  scan: usdScan, decisionAsOf: '2026-08-28',
  portfolioDecision: usdSellDecision, cashBenchmarkAnnualPct: 2.5
});
ok(usdSellPlan.lines.some(line => line.targetTicker === 'NVDA' && line.action === 'REVIEW')
  && !usdSellPlan.lines.some(line => line.targetTicker === 'NVDA' && line.action === 'SELL_ETF'),
  'USD exit guidance remains REVIEW until actual broker FX and tax-lot settlement is supported');


ok(plan.lines.some(x => x.action === 'BUY_ETF' && x.shares === 4 && x.amountEur === 160 && x.estimatedFeeEur === 1), 'ETF contribution becomes whole-share costed buy instruction when it beats cash');
ok(plan.lines.some(x => x.action === 'SUBSCRIBE_FUND' && x.targetIsin === 'NEW456' && x.amountEur === 200), 'fund contribution becomes subscription when it beats cash');
ok(plan.lines.some(x => x.action === 'SELL_ETF' && x.shares === 2 && x.amountEur === 100 && x.estimatedFeeEur === 1), 'ETF overweight becomes quantified costed partial sale');
const unpaired = plan.lines.find(x => x.sourceId === 'fund_old');
ok(unpaired?.action === 'REVIEW' && !plan.lines.some(x=>x.action === 'TRANSFER_FUND'),
  'unpaired REVIEW_TRANSFER does not invent an executable destination from an unrelated contribution');
const pairedDecision = {...portfolioDecision, existingPositions: portfolioDecision.existingPositions.map((row: any) =>
  row.id === 'fund_old' ? {...row, action: 'REDUCE', rotationChallengerAssetId:'FUND2', rotationChallengerTicker:'FUND2'} : row)};
const pairedPlan = buildPortfolioExecutionPlan({portfolio, scan, decisionAsOf:'2026-08-28',portfolioDecision:pairedDecision,cashBenchmarkAnnualPct:2.5});
const transfer = pairedPlan.lines.find(x=>x.action === 'TRANSFER_FUND');
ok(transfer?.amountEur === 200 && !pairedPlan.lines.some(x=>x.action === 'SUBSCRIBE_FUND' && x.targetAssetId === 'FUND2'),
  'explicit canonical transfer replaces exactly the matched subscription, not another allocation');
ok(transfer?.sourceIsin === 'OLD123' && transfer?.targetIsin === 'NEW456', 'fund transfer preserves source and destination ISINs');
ok(transfer?.category === 'US_EQUITY', 'fund transfer uses destination category instead of source category');
ok(transfer?.taxNote?.includes('elegibilidad fiscal') === true, 'fund transfer carries explicit tax eligibility warning');
ok(plan.warnings.some(x => x.startsWith('ADAPTIVE_EXECUTION_POLICY:MEDIUM:')), 'portfolio plan records its adaptive capital band');
ok(plan.warnings.some(x => x === 'CASH_BENCHMARK_ANNUAL_PCT:2.50'), 'portfolio plan records the cash benchmark');
ok(plan.lines.some(x => x.action === 'BUY_ETF' && Number(x.excessReturnVsCashPctPoints) > 0), 'actionable buy exposes positive excess return proxy versus cash');

const smallDecision: any = { currentInvestedValueEur: 0, currentCashEur: 100, pendingCapitalEur: 0, totalPlannedCapitalEur: 100, exposures: [{ category: 'SMALL_CAP', gapEur: 20 }], existingPositions: [], contributions: [{ category: 'SMALL_CAP', assetId: 'ETF2', ticker: 'ETF2.DE', name: 'ETF destino', instrumentType: 'ETF_ETC', amountEur: 20, targetCategoryGapEur: 20, reason: 'Déficit pequeño.' }], warnings: [] };
const smallPlan = buildPortfolioExecutionPlan({ portfolio: { ...portfolio, holdings: [], funds: [] }, scan, decisionAsOf: '2026-08-28', portfolioDecision: smallDecision, cashBenchmarkAnnualPct: 2.5 });
ok(smallPlan.lines[0]?.action === 'REVIEW', 'ETF amount below one whole share is not emitted as an executable buy');
ok(smallPlan.warnings.some(x => x.startsWith('ETF_AMOUNT_BELOW_ONE_SHARE:')), 'whole-share affordability limitation is explicit');

const costlyDecision: any = { currentInvestedValueEur: 0, currentCashEur: 100, pendingCapitalEur: 0, totalPlannedCapitalEur: 100, exposures: [{ category: 'HEALTHCARE', gapEur: 40 }], existingPositions: [], contributions: [{ category: 'HEALTHCARE', assetId: 'CHEAP', ticker: 'CHEAP.DE', name: 'ETF barato', instrumentType: 'ETF_ETC', amountEur: 40, targetCategoryGapEur: 40, reason: 'Señal válida pero pequeña.' }], warnings: [] };
const costlyPlan = buildPortfolioExecutionPlan({ portfolio: { ...portfolio, holdings: [], funds: [] }, scan, decisionAsOf: '2026-08-28', portfolioDecision: costlyDecision, cashBenchmarkAnnualPct: 2.5 });
ok(costlyPlan.lines[0]?.action === 'REVIEW', 'whole-share order can still be suppressed by MICRO capital policy');
ok(costlyPlan.warnings.some(x => x.startsWith('ETF_ORDER_SUPPRESSED_BY_ADAPTIVE_COST_POLICY:')), 'adaptive cost suppression is explicit in plan warnings');
ok(costlyPlan.warnings.some(x => x.startsWith('ADAPTIVE_EXECUTION_POLICY:MICRO:')), 'micro account uses MICRO execution band');

const weakDecision: any = { currentInvestedValueEur: 0, currentCashEur: 1000, pendingCapitalEur: 0, totalPlannedCapitalEur: 1000, exposures: [{ category: 'TECHNOLOGY', gapEur: 200 }], existingPositions: [], contributions: [{ category: 'TECHNOLOGY', assetId: 'WEAK', ticker: 'WEAK.DE', name: 'ETF débil', instrumentType: 'ETF_ETC', amountEur: 200, targetCategoryGapEur: 200, reason: 'Déficit de tecnología.' }], warnings: [] };
const weakPlan = buildPortfolioExecutionPlan({ portfolio: { ...portfolio, cashEur: 1000, holdings: [], funds: [], stagedCapitalPlan: undefined }, scan, decisionAsOf: '2026-08-28', portfolioDecision: weakDecision, cashBenchmarkAnnualPct: 2.5 });
ok(weakPlan.lines[0]?.action === 'REVIEW', 'investment that does not beat the cash benchmark is not emitted as a buy');
ok(weakPlan.lines[0]?.instruction.includes('Mantener en cuenta') === true, 'cash benchmark failure explicitly recommends keeping money in account');
ok(weakPlan.warnings.some(x => x.startsWith('CASH_BENCHMARK_HURDLE_NOT_PASSED:WEAK.DE')), 'cash benchmark suppression is explicit in warnings');

// Transactional state application: DONE is no longer a cosmetic status.
const baseState: any = {
  cashEur: 100,
  holdings: [{ ticker: 'OLD.DE', shares: 5 }],
  funds: [{ id: 'fund_source', isin: 'SRC123', name: 'Origen', category: 'GLOBAL_EQUITY', investedEur: 300, currentValueEur: 300, units: 30, transferable: true }],
  stagedCapitalPlan: { availableEur: 500, horizonMonths: 12, preferredMode: 'MONTHLY' },
  updatedAt: '2026-08-29T00:00:00Z'
};
const buyLine: any = { id: 'buy1', action: 'BUY_ETF', status: 'PENDING', instrumentType: 'ETF_ETC', targetTicker: 'NEW.DE', category: 'GLOBAL_EQUITY', amountEur: 200, shares: 2, estimatedPriceEur: 100, estimatedFeeEur: 1, instruction: '', rationale: '' };
const bought = applyPortfolioExecutionLine(baseState, buyLine);
ok(bought.portfolio.holdings.some((h: any) => h.ticker === 'NEW.DE' && h.shares === 2), 'executed ETF buy adds shares to the real portfolio state');
ok(bought.portfolio.stagedCapitalPlan?.availableEur === 299 && bought.portfolio.cashEur === 100, 'executed ETF buy consumes pending liquidity including fee before cash');
ok(bought.liquidityBeforeEur === 600 && bought.liquidityAfterEur === 399, 'execution receipt exposes liquidity before and after buy');

const secondBuy: any = { ...buyLine, id: 'buy2', amountEur: 350, shares: 3, estimatedFeeEur: 1 };
const mixedFunding = applyPortfolioExecutionLine(baseState, secondBuy);
ok(mixedFunding.portfolio.stagedCapitalPlan?.availableEur === 149 && mixedFunding.portfolio.cashEur === 100, 'buy consumes a deterministic total amount from unified liquidity');

let insufficientRejected = false;
try { applyPortfolioExecutionLine({ ...baseState, cashEur: 0, stagedCapitalPlan: { ...baseState.stagedCapitalPlan, availableEur: 50 } }, buyLine); } catch { insufficientRejected = true; }
ok(insufficientRejected, 'buy with insufficient unified liquidity is rejected instead of being marked done');

const sellLine: any = { id: 'sell1', action: 'SELL_ETF', status: 'PENDING', instrumentType: 'ETF_ETC', targetTicker: 'OLD.DE', category: 'GLOBAL_EQUITY', amountEur: 200, shares: 2, estimatedPriceEur: 100, estimatedFeeEur: 1, instruction: '', rationale: '' };
const sold = applyPortfolioExecutionLine(baseState, sellLine);
ok(sold.portfolio.holdings.find((h: any) => h.ticker === 'OLD.DE')?.shares === 3, 'executed ETF sale reduces real shares');
ok(sold.portfolio.cashEur === 299, 'executed ETF sale credits net proceeds to cash');

const subscribeLine: any = { id: 'sub1', action: 'SUBSCRIBE_FUND', status: 'PENDING', instrumentType: 'MUTUAL_FUND', targetAssetId: 'FUND_NEW', targetIsin: 'NEWFUND123', targetName: 'Fondo nuevo', category: 'US_EQUITY', amountEur: 150, shares: null, estimatedPriceEur: null, estimatedFeeEur: null, instruction: '', rationale: '' };
const subscribed = applyPortfolioExecutionLine(baseState, subscribeLine);
ok(subscribed.portfolio.funds?.some((f: any) => f.isin === 'NEWFUND123' && f.currentValueEur === 150) === true, 'executed fund subscription becomes a real fund position');
ok(subscribed.liquidityAfterEur === 450, 'fund subscription reduces unified liquidity');

const transferLine: any = { id: 'tr1', action: 'TRANSFER_FUND', status: 'PENDING', instrumentType: 'MUTUAL_FUND', sourceId: 'fund_source', sourceIsin: 'SRC123', sourceLabel: 'Origen', targetAssetId: 'FUND_DEST', targetIsin: 'DST456', targetName: 'Destino', category: 'GLOBAL_EQUITY', amountEur: 120, shares: null, estimatedPriceEur: null, estimatedFeeEur: null, instruction: '', rationale: '' };
const transferred = applyPortfolioExecutionLine(baseState, transferLine);
ok(transferred.liquidityAfterEur === transferred.liquidityBeforeEur, 'fund transfer changes holdings without fabricating cash');
ok(transferred.portfolio.funds?.some((f: any) => f.isin === 'DST456' && f.currentValueEur === 120) === true, 'fund transfer creates/increments the destination fund');

let reviewRejected = false;
try { applyPortfolioExecutionLine(baseState, { ...buyLine, id: 'review', action: 'REVIEW' }); } catch { reviewRejected = true; }
ok(reviewRejected, 'review-only line cannot be applied as an executed portfolio operation');
let usdRegistrationRejected = false;
try {
  applyPortfolioExecutionLine(baseState, {
    ...buyLine, id: 'usd_forged_buy', targetTicker: 'NVDA', quoteCurrency: 'USD'
  });
} catch (error: any) {
  usdRegistrationRejected = String(error?.message ?? '').includes('USD_EXECUTION_NOT_SUPPORTED');
}
ok(usdRegistrationRejected, 'state mutation itself rejects an explicitly USD-priced fake BUY as EUR');



function rejectsInvalidExecution(line: any, state: any = baseState): boolean {
  try { applyPortfolioExecutionLine(state, line); return false; }
  catch { return true; }
}
ok(rejectsInvalidExecution({ ...buyLine, amountEur: Number.NaN }), 'real ETF buy rejects NaN amount without modifying cash');
ok(rejectsInvalidExecution({ ...buyLine, amountEur: Infinity }), 'real ETF buy rejects infinite nominal instead of persisting null');
ok(rejectsInvalidExecution({ ...buyLine, shares: 1.5 }), 'real ETF buy requires whole-share quantity');
ok(rejectsInvalidExecution({ ...buyLine, shares: Infinity }), 'real ETF buy rejects infinite shares');
ok(rejectsInvalidExecution({ ...buyLine, estimatedFeeEur: Number.NaN }), 'real ETF buy rejects NaN broker fee');
ok(rejectsInvalidExecution({ ...buyLine, estimatedFeeEur: -1 }), 'real ETF buy rejects negative broker fee');
ok(rejectsInvalidExecution({ ...sellLine, amountEur: Infinity }), 'ETF sale cannot create infinite cash');
ok(rejectsInvalidExecution({ ...sellLine, shares: 1.2 }), 'ETF sale cannot book fractional shares');
ok(rejectsInvalidExecution({ ...sellLine, estimatedFeeEur: 300 }), 'ETF sale rejects commission greater than sale proceeds');
ok(rejectsInvalidExecution({ ...subscribeLine, amountEur: NaN }), 'fund subscription cannot create NaN units or portfolio value');
ok(rejectsInvalidExecution({ ...subscribeLine, shares: Infinity }), 'fund subscription cannot store unbounded units');
ok(rejectsInvalidExecution({ ...transferLine, amountEur: 450 }), 'fund transfer cannot silently clip requested 450 EUR against 300 EUR available');
ok(rejectsInvalidExecution({ ...transferLine, amountEur: Infinity }), 'fund transfer cannot create infinite value');
ok(rejectsInvalidExecution({ ...transferLine, action: 'REDEEM_FUND', amountEur: 301 }), 'fund redemption cannot silently clip requested amount');
ok(rejectsInvalidExecution({ ...buyLine, action: 'UNRECOGNIZED' }), 'unknown action cannot return a fake executed receipt');
ok(rejectsInvalidExecution(buyLine, { ...baseState, cashEur: NaN }), 'corrupted nonfinite cash blocks execution');
ok(rejectsInvalidExecution(buyLine, {
  ...baseState,
  stagedCapitalPlan: { ...baseState.stagedCapitalPlan, availableEur: Infinity }
}), 'corrupted nonfinite pending capital blocks execution');

// Real persistence with a synthetic browser. A completed sale line must
// not be applied twice, even if an old render still submits PENDING.
const store = new Map<string,string>();
let onDispatch: (() => void) | null = null;
const win = {localStorage:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},dispatchEvent:()=>{onDispatch?.();return true;}};
Object.defineProperty(globalThis,'window',{value:win,configurable:true});
Object.defineProperty(globalThis,'CustomEvent',{value:class{constructor(_type:string,_opts:any){}},configurable:true});
try {
  store.set('custodia_user_portfolio_v1',JSON.stringify({...baseState,portfolioDataVersion:2,holdings:[{ticker:'OLD.DE',shares:10}],funds:[]}));
  TaxLotLedgerService.recordBuy('OLD.DE',10,1000,'2026-01-02');
  const actual={...sellLine,id:'synthetic-sell-confirmed'};
  PortfolioStateExecutionService.execute(actual);
  ok(UserPortfolioService.load().holdings[0].shares===8 && UserPortfolioService.load().cashEur===299,'first confirmed sale records only 2 titles and net 199 EUR');
  const afterFirst=JSON.stringify([...store]);
  let duplicateRejected=false;
  try {PortfolioStateExecutionService.execute(actual);} catch(e:any) {duplicateRejected=String(e.message).includes('ya está registrada');}
  ok(duplicateRejected,'same completed line cannot be registered again from stale PENDING copy');
  ok(JSON.stringify([...store])===afterFirst,'duplicate rejection preserves portfolio, lots and history byte-exact');
  ok(PortfolioExecutionHistoryService.load().length===1 && TaxLotLedgerService.lots('OLD.DE')[0].shares===8,'one receipt and one lot reduction');
  const independent={...actual,id:actual.id+'_other'};
  PortfolioStateExecutionService.execute(independent);
  ok(UserPortfolioService.load().holdings[0].shares===6 && PortfolioExecutionHistoryService.load().length===2,'distinct line ID with common prefix remains legitimate');
  const reentrant={...actual,id:'synthetic-reentrant'};
  let reentrantRejected=false;
  onDispatch=()=>{onDispatch=null;try{PortfolioStateExecutionService.execute(reentrant);}catch(e:any){reentrantRejected=String(e.message).includes('registro en curso');}};
  PortfolioStateExecutionService.execute(reentrant);
  ok(reentrantRejected,'synchronous reentrant registration blocked before history receipt is saved');
  ok(UserPortfolioService.load().holdings[0].shares===4 && PortfolioExecutionHistoryService.load().length===3 && TaxLotLedgerService.lots('OLD.DE')[0].shares===4,'reentrant attempt has no duplicate ledger effects');
  const failed={...actual,id:'synthetic-retry',amountEur:-1};
  assert.throws(()=>PortfolioStateExecutionService.execute(failed));
  PortfolioStateExecutionService.execute({...failed,amountEur:200});
  ok(UserPortfolioService.load().holdings[0].shares===2 && PortfolioExecutionHistoryService.load().length===4,'failed pre-write validation releases guard for corrected retry');
} finally { delete (globalThis as any).window;delete (globalThis as any).CustomEvent; }
console.log(`Portfolio Execution Plan + state transactions: ${passed}/${passed} invariants passed.`);
