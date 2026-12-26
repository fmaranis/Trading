import assert from 'node:assert/strict';
import { applyPortfolioExecutionLine, PortfolioStateExecutionService } from '../src/investment/decision/portfolioStateExecution';
import { assessFundTaxReview, markFundFiscalReviewFromTransfers, valueFundFromNav, type FundPosition } from '../src/investment/decision/fundPortfolio';
import { estimateFundPositionRealizedGain } from '../src/investment/decision/spanishTaxModel';
import { applyTaxAwareExecutionOverlay } from '../src/investment/decision/taxAwareExecutionOverlay';
import { migrateUserPortfolioState, UserPortfolioService } from '../src/investment/decision/userPortfolio';
import { PortfolioExecutionHistoryService } from '../src/investment/decision/portfolioExecutionHistory';
import type { PortfolioExecutionLine } from '../src/investment/decision/portfolioExecutionPlan';

const origin: FundPosition = { id:'source', isin:'IE0000000001', name:'Synthetic origin', category:'OTHER',
  investedEur:1000, acquisitionDate:'2022-01-03', currentValueEur:1500, units:100, transferable:true };
const dst: FundPosition = { ...origin, id:'destination', isin:'IE0000000002', name:'Synthetic destination',
  investedEur:200, acquisitionDate:'2024-01-03', currentValueEur:250, units:20 };
const unrelated: FundPosition = { ...origin, id:'other', isin:'IE0000000003' };
const base = { cashEur:25, holdings:[], funds:[origin,dst,unrelated], updatedAt:'2026-01-01', portfolioDataVersion:2,
  stagedCapitalPlan:{ availableEur:0, horizonMonths:12, preferredMode:'MONTHLY' as const } };
const line = { id:'synthetic-transfer', action:'TRANSFER_FUND', status:'PENDING', instrumentType:'MUTUAL_FUND',
  category:'OTHER', sourceId:origin.id, sourceIsin:origin.isin, targetAssetId:dst.id, targetIsin:dst.isin,
  targetName:dst.name, amountEur:600, shares:50, estimatedPriceEur:null, estimatedFeeEur:null,
  instruction:'', rationale:'' } as PortfolioExecutionLine;
const before=JSON.stringify(base);
const moved=applyPortfolioExecutionLine(base,line);
assert.equal(JSON.stringify(base),before);
const source=moved.portfolio.funds!.find(f=>f.id===origin.id)!;
const dest=moved.portfolio.funds!.find(f=>f.id===dst.id)!;
assert.equal(source.currentValueEur,900);assert.equal(dest.currentValueEur,850);
assert.equal(moved.liquidityAfterEur,moved.liquidityBeforeEur);
assert.equal(source.fiscalBasisReviewRequired,true,'No partial source fiscal cost inferred');
assert.equal(dest.fiscalBasisReviewRequired,true,'No merged destination tax basis inferred');
assert.equal(moved.portfolio.funds!.find(f=>f.id==='other')!.fiscalBasisReviewRequired,undefined);
assert.equal(estimateFundPositionRealizedGain(source,900,450),null);
assert.equal(estimateFundPositionRealizedGain(dest,850,425),null);
assert.equal(estimateFundPositionRealizedGain(origin,1500,600),200,'Unchanged previously registered estimate');
assert.equal(assessFundTaxReview(dest).unrealizedGainEur,null);
assert.equal(assessFundTaxReview(dest).redemptionCreatesTaxEvent,true);
assert(assessFundTaxReview(dest).note.includes('justificante'));
assert.deepEqual(moved.recordedFundTransferOrigin,{fundId:origin.id,isin:origin.isin,recordedCostEur:1000,
  recordedEntryDate:'2022-01-03',recordedCurrentValueEur:1500,recordedUnits:100,fiscalBasisReviewRequired:false});
const full=applyPortfolioExecutionLine({...base,funds:[origin,unrelated]},{...line,amountEur:1500,shares:null});
assert(!full.portfolio.funds!.some(f=>f.id===origin.id));
assert.equal(full.portfolio.funds!.find(f=>f.id===dst.id)!.currentValueEur,1500);
assert.equal(full.recordedFundTransferOrigin?.recordedCostEur,1000);
assert.equal(full.recordedFundTransferOrigin?.recordedEntryDate,'2022-01-03');
assert.equal(full.portfolio.funds!.find(f=>f.id===dst.id)!.fiscalBasisReviewRequired,true);
assert.equal(full.liquidityAfterEur,25);
assert.equal(valueFundFromNav({...dest,units:null},[{date:dest.acquisitionDate,nav:10}],11).precision,'UNAVAILABLE');
assert.equal(valueFundFromNav(dest,[{date:dest.acquisitionDate,nav:10}],11).currentValueEur,770);
const marked=markFundFiscalReviewFromTransfers(base.funds,[line]);
assert(marked[0].fiscalBasisReviewRequired && marked[1].fiscalBasisReviewRequired);
assert.equal(marked[2].fiscalBasisReviewRequired,undefined);
assert.equal(markFundFiscalReviewFromTransfers(base.funds,[{...line,action:'SUBSCRIBE_FUND'}])[0].fiscalBasisReviewRequired,undefined);
assert.equal(markFundFiscalReviewFromTransfers(base.funds,[{action:'TRANSFER_FUND',sourceId:'other',sourceIsin:'IE0000000099'}])[2].fiscalBasisReviewRequired,undefined);
assert.equal(migrateUserPortfolioState(moved.portfolio).funds![0].fiscalBasisReviewRequired,true);
const t = {...line,id:'redemption',action:'REDEEM_FUND',sourceId:dest.id,sourceIsin:dest.isin,amountEur:200};
const plan:any={cashBenchmarkAnnualPct:2.5,warnings:[],lines:[t]};
const decision:any={existingPositions:[{id:dest.id,action:'REDUCE'}]};
const scan:any={candidates:[]};
const ctx={plan,portfolio:moved.portfolio,portfolioDecision:decision,scan,horizonYears:1,
  taxSettings:{priorSavingsTaxableBaseEur:0,contextConfirmed:false}};
const gated=applyTaxAwareExecutionOverlay(ctx);
assert.equal(gated.lines[0].action,'REVIEW');
assert(gated.lines[0].taxNote?.includes('reserva IRPF N/D'));
assert(gated.lines[0].taxNote?.includes('UNKNOWN_COST_BASIS'));
assert(!gated.lines[0].taxNote?.includes('reserva IRPF 0.00'));
const exit=applyTaxAwareExecutionOverlay({...ctx,portfolioDecision:{existingPositions:[{id:dest.id,action:'EXIT'}]} as any});
assert.equal(exit.lines[0].action,'REDEEM_FUND');
assert(exit.lines[0].taxNote?.includes('reserva IRPF N/D'));
const follow=applyTaxAwareExecutionOverlay({...ctx,plan:{...plan,lines:[line]}});
assert.equal(follow.lines[0].action,'TRANSFER_FUND');
assert(follow.lines[0].taxNote?.includes('verificar los lotes del broker'));

// Actual private local state/history round-trip with a synthetic browser.
const store = new Map<string,string>();
const win = {localStorage:{getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),
  removeItem:(k:string)=>store.delete(k)},dispatchEvent:()=>true};
Object.defineProperty(globalThis,'window',{value:win,configurable:true});
Object.defineProperty(globalThis,'CustomEvent',{value:class{constructor(_type:string,_opts:any){}},configurable:true});
store.set('custodia_user_portfolio_v1',JSON.stringify(base));
const receipt=PortfolioStateExecutionService.execute(line);
assert.equal(receipt.portfolio.funds!.find(f=>f.id===dst.id)!.fiscalBasisReviewRequired,true);
assert.equal(UserPortfolioService.load().funds!.find(f=>f.id===dst.id)!.fiscalBasisReviewRequired,true);
assert.deepEqual(PortfolioExecutionHistoryService.load()[0].recordedFundTransferOrigin,moved.recordedFundTransferOrigin);
store.set('custodia_user_portfolio_v1',JSON.stringify(base)); // simulate older state without new flag
assert.equal(UserPortfolioService.load().funds!.find(f=>f.id===dst.id)!.fiscalBasisReviewRequired,true);
assert.equal(UserPortfolioService.load().funds!.find(f=>f.id==='other')!.fiscalBasisReviewRequired,undefined);
delete (globalThis as any).window;delete (globalThis as any).CustomEvent;
console.log('PASS fund transfer fiscal uncertainty, origin evidence, partial/full, merge, legacy history, unknown tax gate, structural EXIT, units and persistence.');
