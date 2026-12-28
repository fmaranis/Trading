import assert from 'node:assert/strict';
import {projectPortfolioAlertStatus} from '../server/portfolioAlertStatus';
import {readFileSync} from 'node:fs';
const base={updatedAt:'2026-12-27T10:00:00.000Z',lastEvaluationAt:'2026-12-27T10:00:00.000Z',lastEvaluatedPositionCount:2,summaryLocalDate:'2026-12-27',lastCompletedSummaryLocalDate:'2026-12-27',lastSummaryConfirmedAt:'2026-12-27T09:00:00.000Z',lastSummaryPendingCount:0};
let n=0;const ck=(b:unknown)=>{assert.ok(b);n++};const proj=(p:Record<string,unknown>={})=>projectPortfolioAlertStatus({...base,...p});
const valid=proj();ck(valid.summaryConfirmedLocalDate==='2026-12-27'&&valid.summaryConfirmedAt===base.lastSummaryConfirmedAt&&valid.summaryPendingPositions===0);
ck(proj({lastSummaryPendingCount:1}).summaryPendingPositions===1);
const prior=proj({lastCompletedSummaryLocalDate:'2026-12-26',lastSummaryConfirmedAt:'2026-12-26T23:05:00.000Z',lastSummaryPendingCount:2});ck(prior.summaryConfirmedLocalDate==='2026-12-26'&&prior.summaryPendingPositions===2); // cross-midnight completion of previous day
const winter=proj({summaryLocalDate:'2026-12-27',updatedAt:'2026-12-26T23:05:00.000Z',lastEvaluationAt:'2026-12-26T23:05:00.000Z',lastSummaryConfirmedAt:'2026-12-26T23:04:00.000Z'});ck(winter.summaryConfirmedLocalDate==='2026-12-27'&&winter.summaryPendingPositions===0);
const summer=proj({summaryLocalDate:'2026-07-12',lastCompletedSummaryLocalDate:'2026-07-12',updatedAt:'2026-07-11T22:05:00.000Z',lastEvaluationAt:'2026-07-11T22:05:00.000Z',lastSummaryConfirmedAt:'2026-07-11T22:04:00.000Z'});ck(summer.summaryConfirmedLocalDate==='2026-07-12');
for(const patch of [{lastCompletedSummaryLocalDate:'2026-12-28'},{lastSummaryConfirmedAt:'2026-12-26T22:59:59.999Z'},{lastSummaryConfirmedAt:'2026-12-27T10:01:00.000Z'},{lastCompletedSummaryLocalDate:null},{lastSummaryConfirmedAt:null},{lastSummaryConfirmedAt:'invalid'},{lastCompletedSummaryLocalDate:'2026-02-31'},{summaryLocalDate:null},{summaryLocalDate:'2026-12-28'},{updatedAt:'invalid'},{lastEvaluationAt:null,lastError:'x'}]){
 const r=proj(patch);ck(r.summaryConfirmedAt===null&&r.summaryConfirmedLocalDate===null&&r.summaryPendingPositions===null);
}
for(const value of [-1,3,1.5,'1',null])ck(proj({lastSummaryPendingCount:value}).summaryPendingPositions===null);
ck(proj({lastCompletedSummaryLocalDate:'2026-12-26',lastSummaryConfirmedAt:'2026-12-26T11:00:00.000Z',lastSummaryPendingCount:0}).summaryPendingPositions===null);
ck(proj({lastCompletedSummaryLocalDate:null,lastSummaryConfirmedAt:null,lastSummaryPendingCount:2}).summaryPendingPositions===2);
ck(proj({lastEvaluatedPositionCount:0,lastCompletedSummaryLocalDate:null,lastSummaryConfirmedAt:null,lastSummaryPendingCount:1}).summaryPendingPositions===1);
ck(proj({lastEvaluatedPositionCount:0,lastSummaryPendingCount:2}).summaryPendingPositions===null);
const history=proj({lastError:'PORTFOLIO_ALERT_RECEIPT_UNCONFIRMED',updatedAt:'2026-12-27T11:00:00.000Z'});ck(history.summaryConfirmedAt===base.lastSummaryConfirmedAt&&history.lastAttemptIssue==='RECEIPT_UNCONFIRMED');
const ui=readFileSync('src/components/AlertAutomationStatusPanel.tsx','utf8');ck(ui.includes('portfolioStatus.summaryConfirmedAt && portfolioStatus.summaryConfirmedLocalDate &&'));ck(ui.includes('no se acredita el número de filas adicionales pendientes'));ck(ui.includes('Actualizar estado solo consulta'));
console.log('NAV72 PASS',n,'checks: coherent private daily status, Madrid midnight/DST, EMPTY and pending; no send/write');
