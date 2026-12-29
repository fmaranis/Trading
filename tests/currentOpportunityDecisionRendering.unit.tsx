import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CurrentOpportunityAlertsPanel } from '../src/components/CurrentOpportunityAlertsPanel';
import { CoreAllocationOrigin, coreAllocationOrigins } from '../src/components/CoreAllocationOrigin';
import { readFileSync } from 'node:fs';
import type { AssetUniverseScanResult, InvestmentDecisionResult, PortfolioDecisionResult, ContributionRecommendation, PortfolioExecutionPlan } from '../src/investment/decision';

// Pure synthetic rendering fixture only: no market/network calls or economic inference.
const dataset = { timeframe: '1d', assets: [] };
const scan = { scanned: 0, accepted: 0, rejected: 0, selected: [], candidates: [], acceptedDataset: dataset, dataset, rejectionCounts: {} } as unknown as AssetUniverseScanResult;
const decision = { asOfDate: '2026-01-02' } as InvestmentDecisionResult;
const contribution = { assetId: 'TEST', ticker: 'TEST', name: 'SYNTHETIC', amountEur: 120, targetAssetValueEur: 700, currentAssetValueEur: 200, executableTargetAssetValueEur: 400, reason: 'Synthetic fixture' } as ContributionRecommendation;
const portfolio = { contributions: [contribution], existingPositions: [], warnings: [], currentCashEur: 1000, pendingCapitalEur: 0, targetCashEur: 100, residualPlannedCashEur: 880, recommendedNewInvestmentEur: 120 } as PortfolioDecisionResult;
const plan = { cashBenchmarkAnnualPct: 2.5, warnings: [], lines: [{ id: 'TEST_L', action: 'BUY_ETF', status: 'PENDING', targetAssetId: 'TEST', amountEur: 100, instruction: 'Synthetic', rationale: 'Synthetic' }] } as PortfolioExecutionPlan;
function render(p=portfolio, e=plan, market=scan) {
  return renderToStaticMarkup(<CurrentOpportunityAlertsPanel scan={market} candidateGate={null} decision={decision} portfolioDecision={p} executionPlan={e} />);
}
const html = render();
for (const item of ['HOY: INVERTIR 100.00 €','Objetivo teórico del motor 120.00 €','Objetivo estratégico total: 700.00 €','Ya en cartera: 200.00 €','Objetivo autorizado hoy por el motor: 400.00 €']) assert.ok(html.includes(item), item);
const missing = render({...portfolio, contributions: [{...contribution,targetAssetValueEur:undefined,currentAssetValueEur:undefined,executableTargetAssetValueEur:undefined}]});
assert.ok(!missing.includes('Objetivo estratégico total:') && !missing.includes('Ya en cartera:') && !missing.includes('Objetivo autorizado hoy por el motor:'));
const noOrder = render(portfolio,{...plan,lines:[{...plan.lines[0],status:'DONE'}]});
assert.ok(noOrder.includes('HOY: NO MOVER DINERO'));
assert.ok(!noOrder.includes('Objetivo estratégico total:'));
// A closed order must not reappear in an empty pending review section.
assert.ok(!noOrder.includes('Movimientos del motor que no son orden ejecutable hoy'));
const dismissed = render(portfolio, {...plan, lines: [{...plan.lines[0], status:'DISMISSED'}]});
assert.ok(!dismissed.includes('Movimientos del motor que no son orden ejecutable hoy'));
// A transfer already present in the canonical plan is not an unexecuted purchase.
const transfer = render(portfolio, {...plan, lines: [{...plan.lines[0], action:'TRANSFER_FUND', sourceLabel:'Fondo origen', targetTicker:'TEST'}]});
assert.ok(transfer.includes('HOY: TRASPASAR / ROTAR 1 POSICIÓN'));
assert.ok(!transfer.includes('Movimientos del motor que no son orden ejecutable hoy'));
assert.ok(transfer.includes('compras 0.00 € · traspasos 100.00 €'));
const splitTransfer = render(portfolio, {...plan,lines:[
  {...plan.lines[0],action:'SUBSCRIBE_FUND',amountEur:20},
  {...plan.lines[0],id:'TR_L',action:'TRANSFER_FUND',amountEur:100,sourceLabel:'Fondo origen',targetTicker:'TEST'}
]});
assert.ok(splitTransfer.includes('compras 20.00 € · traspasos 100.00 €'));
assert.ok(splitTransfer.includes('Traspaso / rotación ejecutable'));
assert.ok(!splitTransfer.includes('Sin línea de ejecución · TEST'));
// If a proposal has no corresponding canonical line, identify it explicitly,
// never invent a reason or promote it to a pending order.
const unmatched = render(portfolio, {...plan, lines:[]});
assert.ok(unmatched.includes('HOY: NO MOVER DINERO'));
assert.ok(unmatched.includes('Sin línea de ejecución · TEST'));
assert.ok(unmatched.includes('120.00 €') && unmatched.includes('Movimientos del motor que no son orden ejecutable hoy · 1'));
const review = render(portfolio, {...plan,lines:[{...plan.lines[0],action:'REVIEW',instruction:'No comprar: coste'}]});
assert.ok(review.includes('Movimientos del motor que no son orden ejecutable hoy · 1'));
assert.ok(review.includes('No comprar: coste') && !review.includes('Sin línea de ejecución · TEST'));
// A review of a sale with the same ticker is not a disposition of a buy proposal.
const saleReview = render(portfolio, {...plan,lines:[{...plan.lines[0],action:'REVIEW',targetAssetId:undefined,targetTicker:'TEST',sourceId:'TEST',instruction:'No vender: coste'}]});
assert.ok(saleReview.includes('Movimientos del motor que no son orden ejecutable hoy · 2'));
assert.ok(saleReview.includes('No vender: coste') && saleReview.includes('Sin línea de ejecución · TEST'));
const mixed = render({...portfolio,contributions:[contribution,{...contribution,assetId:'ALT',ticker:'ALT.DE'}]},plan);
assert.ok(mixed.includes('HOY: INVERTIR 100.00 €') && mixed.includes('Sin línea de ejecución · ALT.DE'));
assert.ok(!mixed.includes('Sin línea de ejecución · TEST'));
// Synthetic current candidate whose annualized momentum beats the default cash
// rate but not the (deliberately different) rate used by the execution plan.
const bars = Array.from({length:320}, (_,i) => {
  const close=100*1.0006**i;
  return {timestamp:new Date(Date.UTC(2025,0,1+i)).toISOString(),open:close*.999,high:close*1.002,low:close*.998,close,volume:1000};
});
const asset = {assetId:'ALT',ticker:'ALT.DE',name:'Synthetic ALT',category:'GLOBAL_EQUITY',currency:'EUR'};
const candidate = {asset,status:'ACCEPTED',bars:bars.length,asOfDate:bars.at(-1)!.timestamp.slice(0,10),lastClose:bars.at(-1)!.close,momentum20Pct:(1.0006**20-1)*100,momentum60Pct:(1.0006**60-1)*100,momentum120Pct:(1.0006**120-1)*100,annualizedVolatilityPct:0,maxDrawdownPct:0,score:10};
const series = {timeframe:'1d',assets:[{...asset,bars,provenance:{sourceType:'SYNTHETIC',provider:'unit',symbol:asset.ticker,isReproducible:true}}]};
const market = {...scan,scanned:1,accepted:1,candidates:[candidate],selected:[candidate],dataset:series,acceptedDataset:series} as unknown as AssetUniverseScanResult;
const noContributions = {...portfolio,contributions:[],recommendedNewInvestmentEur:0};
const lowCash = render(noContributions,{...plan,lines:[],cashBenchmarkAnnualPct:2.5},market);
const highCash = render(noContributions,{...plan,lines:[],cashBenchmarkAnnualPct:40},market);
assert.ok(lowCash.includes('Otras oportunidades válidas que no reciben capital (1)'));
assert.ok(!highCash.includes('Otras oportunidades válidas que no reciben capital'));
console.log('SSR synthetic: amounts, missing data, closed/discarded orders, transfer, unmatched, review, canonical cash: PASS (12 cases)');

// WATCH stays a canonical position action, not an executable order. Show
// all reasons in touch-accessible disclosure rather than title/first eight.
const watched=Array.from({length:11},(_,i)=>({id:'W-'+i,assetId:null,label:'Synthetic '+i,instrumentType:'MUTUAL_FUND',category:'GLOBAL_EQUITY',currentValueEur:100,action:'WATCH',reason:i===10?'':'Motivo específico '+i})) as PortfolioDecisionResult['existingPositions'];
const watchHtml=render({...portfolio,contributions:[],recommendedNewInvestmentEur:0,existingPositions:[...watched,{...watched[0],id:'NOTWATCH',action:'HOLD',reason:'No aparecer en vigilancia'}]},{...plan,lines:[]});
assert.ok(watchHtml.includes('HOY: NO MOVER DINERO'));
assert.ok(watchHtml.includes('Vigilar cartera · 11'));
assert.ok(watchHtml.includes('Ver los motivos de las 11 posiciones'));
assert.ok(watchHtml.includes('no es por sí solo una orden de venta o traspaso'));
for(let i=0;i<11;i++)assert.ok(watchHtml.includes('W-'+i));
for(let i=0;i<10;i++)assert.ok(watchHtml.includes('Motivo específico '+i));
assert.ok(watchHtml.includes('Motivo no disponible en esta evaluación.'));
assert.ok(!watchHtml.includes('No aparecer en vigilancia'));
assert.ok(watchHtml.includes('Motivos de las posiciones en vigilancia'));
console.log('NAV80 WATCH all 11 exact reasons, no invented orders, missing reason PASS');

// Structural allocation is not the tactical timing signal, and the UI
// never creates an order or changes its amount merely because of a marker.
const topUp={...contribution,timingState:undefined,reason:'[CORE_ARCHITECTURE_V1:CORE_TOP_UP] Cash residual sobre reserva operativa 5%.'} as ContributionRecommendation;
const topUpHtml=render({...portfolio,contributions:[topUp]});
assert.ok(topUpHtml.includes('ASIGNACIÓN ESTRUCTURAL CORE'));
assert.ok(topUpHtml.includes('Asignación de efectivo residual al core'));
assert.ok(topUpHtml.includes('Timing táctico registrado: N/D'));
assert.ok(topUpHtml.includes('HOY: INVERTIR 100.00 €'));
assert.ok(!html.includes('Origen estructural de asignación'));
const weakHtml=render({...portfolio,contributions:[{...topUp,reason:'[DYNAMIC_CORE_SELECTOR_V1:STRUCTURAL_TRANSFER] [CORE_ARCHITECTURE_V1:CORE_TOP_UP] al mejor clasificado, aunque no supera el filtro de salud'}]});
assert.ok(weakHtml.includes('Sustitución estructural del core'));
assert.ok(weakHtml.includes('El motivo registra que el sustituto no supera el filtro de salud'));
const noExecution=render({...portfolio,contributions:[topUp]},{...plan,lines:[]});
assert.ok(noExecution.includes('HOY: NO MOVER DINERO')&&!noExecution.includes('Origen estructural de asignación'));
console.log('NAV142: structural origin vs tactical timing, amounts and absent execution unchanged PASS');

const archived=JSON.parse(readFileSync('docs/REPLAY_EM_DISPOSITIONS_NAV141_2026-12-24.json','utf8')).decCoreAdd;
const replayOrigin=renderToStaticMarkup(<CoreAllocationOrigin reason={archived.reason} timing={archived.timingState}/>);
assert.ok(replayOrigin.includes('Timing táctico registrado: WAIT'));
assert.ok(replayOrigin.includes('Asignación de efectivo residual al core'));
assert.ok(renderToStaticMarkup(<CoreAllocationOrigin reason={archived.reason}/>).includes('Timing táctico registrado: N/D'));
assert.deepEqual(coreAllocationOrigins('texto CORE_TOP_UP sin marcador'),[]);
assert.equal(renderToStaticMarkup(<CoreAllocationOrigin reason={undefined} timing="WAIT"/>),'');
const source=readFileSync('src/components/HistoricalReplayProgressivePanel.tsx','utf8');
assert.ok(source.includes("(signal.action==='BUY'||signal.action==='ADD')&&<CoreAllocationOrigin reason={signal.reason} timing={signal.timingState}/>"));
console.log('NAV142 historical exact archived origin and legacy N/D PASS');
