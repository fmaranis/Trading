import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CurrentOpportunityAlertsPanel } from '../src/components/CurrentOpportunityAlertsPanel';
import type { AssetUniverseScanResult, InvestmentDecisionResult, PortfolioDecisionResult, ContributionRecommendation, PortfolioExecutionPlan } from '../src/investment/decision';

// Pure synthetic rendering fixture only: no market/network calls or economic inference.
const dataset = { timeframe: '1d', assets: [] };
const scan = { scanned: 0, accepted: 0, rejected: 0, selected: [], candidates: [], acceptedDataset: dataset, dataset, rejectionCounts: {} } as unknown as AssetUniverseScanResult;
const decision = { asOfDate: '2026-01-02' } as InvestmentDecisionResult;
const contribution = { assetId: 'TEST', ticker: 'TEST', name: 'SYNTHETIC', amountEur: 120, targetAssetValueEur: 700, currentAssetValueEur: 200, executableTargetAssetValueEur: 400, reason: 'Synthetic fixture' } as ContributionRecommendation;
const portfolio = { contributions: [contribution], existingPositions: [], warnings: [], currentCashEur: 1000, pendingCapitalEur: 0, targetCashEur: 100, residualPlannedCashEur: 880, recommendedNewInvestmentEur: 120 } as PortfolioDecisionResult;
const plan = { warnings: [], lines: [{ id: 'TEST_L', action: 'BUY_ETF', status: 'PENDING', targetAssetId: 'TEST', amountEur: 100, instruction: 'Synthetic', rationale: 'Synthetic' }] } as PortfolioExecutionPlan;
function render(p=portfolio, e=plan) {
  return renderToStaticMarkup(<CurrentOpportunityAlertsPanel scan={scan} candidateGate={null} decision={decision} portfolioDecision={p} executionPlan={e} />);
}
const html = render();
for (const item of ['HOY: INVERTIR 100.00 €','Objetivo teórico del motor 120.00 €','Objetivo estratégico total: 700.00 €','Ya en cartera: 200.00 €','Objetivo autorizado hoy por el motor: 400.00 €']) assert.ok(html.includes(item), item);
const missing = render({...portfolio, contributions: [{...contribution,targetAssetValueEur:undefined,currentAssetValueEur:undefined,executableTargetAssetValueEur:undefined}]});
assert.ok(!missing.includes('Objetivo estratégico total:') && !missing.includes('Ya en cartera:') && !missing.includes('Objetivo autorizado hoy por el motor:'));
const noOrder = render(portfolio,{...plan,lines:[{...plan.lines[0],status:'DONE'}]});
assert.ok(noOrder.includes('HOY: NO MOVER DINERO'));
assert.ok(!noOrder.includes('Objetivo estratégico total:'));
console.log('SSR synthetic: distinct amounts, missing data, completed order excluded: PASS (3 cases)');
