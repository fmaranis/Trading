import assert from 'node:assert/strict';
import {projectPortfolioAlertStatus} from '../server/portfolioAlertStatus';
import {readFileSync} from 'node:fs';
const base={updatedAt:'2026-12-27T23:10:00.000Z',lastEvaluationAt:'2026-12-27T23:05:00.000Z',lastEvaluatedPositionCount:2,lastMarketDate:'2026-12-27',lastEvaluationMarketDate:'2026-12-27',lastPendingEventCount:2,lastConfirmedEventCount:1,lastNotificationFailed:true,lastNotificationAt:'2026-12-27T23:05:00.000Z',lastUnavailableNoticeLocalDate:'2026-12-28'};
let n=0;const ck=(b:unknown)=>{assert.ok(b);n++};const proj=(p:Record<string,unknown>={})=>projectPortfolioAlertStatus({...base,...p});
const valid=proj();ck(valid.lastEvaluatedAt===base.lastEvaluationAt&&valid.lastNotificationAt===base.lastNotificationAt&&valid.unavailableNoticeLocalDate==='2026-12-28');ck(valid.confirmedEvents===1&&valid.unconfirmedEvents===1);
for(const patch of [{lastEvaluationAt:'2026-12-27T23:11:00.000Z'},{lastEvaluationAt:'invalid'},{lastEvaluationAt:null},{lastEvaluationAt:undefined},{updatedAt:'invalid'},{lastEvaluatedPositionCount:-1}]){
 const r=proj(patch);ck(r.lastEvaluatedAt===null&&r.evaluatedPositions===null&&r.detectedEvents===null&&r.confirmedEvents===null&&r.unconfirmedEvents===null&&r.notificationFailed===null&&r.lastEvaluationMarketDate===null);
}
const legacy:Record<string,unknown>={...base};delete legacy.lastEvaluationAt;ck(projectPortfolioAlertStatus(legacy).lastEvaluatedAt===base.updatedAt);ck(projectPortfolioAlertStatus({...legacy,lastError:'x'}).lastEvaluatedAt===null);
for(const at of ['2026-12-27T23:06:00.000Z','2026-12-28T00:00:00.000Z','private-error',null])ck(proj({lastNotificationAt:at}).lastNotificationAt===null);
ck(proj({lastNotificationAt:'2026-12-26T20:00:00.000Z',lastError:'PORTFOLIO_MARKET_EVIDENCE_UNAVAILABLE'}).lastNotificationAt==='2026-12-26T20:00:00.000Z');
ck(proj({lastUnavailableNoticeLocalDate:'2026-12-29'}).unavailableNoticeLocalDate===null);
ck(proj({lastMarketDate:'2026-12-29',lastEvaluationMarketDate:'2026-12-29'}).lastMarketDate===null);ck(proj({lastMarketDate:'2026-12-29',lastEvaluationMarketDate:'2026-12-29'}).lastEvaluationMarketDate===null);
ck(proj({lastMarketDate:'2026-12-28',lastEvaluationMarketDate:'2026-12-28'}).lastMarketDate==='2026-12-28');
ck(proj({lastEvaluationAt:'2026-12-27T22:58:00.000Z',lastEvaluationMarketDate:'2026-12-28'}).lastEvaluationMarketDate===null);
const summer=proj({updatedAt:'2026-07-11T22:05:00.000Z',lastEvaluationAt:'2026-07-11T22:04:00.000Z',lastMarketDate:'2026-07-12',lastEvaluationMarketDate:'2026-07-12',lastNotificationAt:'2026-07-11T22:04:00.000Z',lastUnavailableNoticeLocalDate:'2026-07-12'});
ck(summer.lastMarketDate==='2026-07-12'&&summer.lastEvaluationMarketDate==='2026-07-12'&&summer.unavailableNoticeLocalDate==='2026-07-12');
const ui=readFileSync('src/components/AlertAutomationStatusPanel.tsx','utf8');ck((ui.match(/toLocaleString\('es-ES'/g)??[]).length===6);ck(!ui.includes("toLocaleString('es-ES')"));ck(ui.includes('Fechas y horas mostradas en Madrid'));
console.log('NAV75',n,'chronology checks PASS; no receipt or market date invented, private status only');
