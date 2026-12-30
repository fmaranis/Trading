import type { PortfolioExecutionPlan } from './portfolioExecutionPlan';
import type { PortfolioDecisionResult } from './portfolioDecisionEngine';
import type { UserPortfolioState } from './userPortfolio';

/** Review only: never resize, fund a purchase with an unexecuted sale, or alter
 * a risk exit. In a merged contribution we cannot infer its independent slice. */
export function applyCurrentCashFundingReview(plan:PortfolioExecutionPlan, portfolio:UserPortfolioState, decision:PortfolioDecisionResult):PortfolioExecutionPlan {
 const cash=portfolio.cashEur, staged=portfolio.stagedCapitalPlan?.availableEur??0, reserve=decision.targetCashEur;
 let available=[cash,staged,reserve].every(n=>Number.isFinite(n)&&n>=0)?Math.max(0,cash+staged-reserve):0;
 let changed=0;const warnings=[...plan.warnings];
 const lines=plan.lines.map(line=>{
  if(line.status!=='PENDING'||!['BUY_ETF','SUBSCRIBE_FUND'].includes(line.action))return line;
  const linked=decision.existingPositions.filter(p=>['REDUCE','EXIT'].includes(p.action)&&p.rotationChallengerAssetId===line.targetAssetId);
  // The actual plan builder removes the transfer portion from the cash line.
  // Only a unique full matched transfer has independent residual funding.
  const waiting=linked.some(p=>{
   const matches=plan.lines.filter(x=>x.action==='TRANSFER_FUND'&&x.status==='PENDING'&&x.sourceId===p.id&&x.targetAssetId===line.targetAssetId);
   const expected=p.action==='EXIT'?p.currentValueEur:p.currentValueEur==null?null:p.currentValueEur*Math.max(0,Math.min(100,p.suggestedReductionPct??50))/100;
   return matches.length!==1||expected==null||!Number.isFinite(expected)||expected<=0||matches[0].amountEur==null||Math.abs(matches[0].amountEur-expected)>1e-8;
  });
  const amount=line.amountEur,fee=line.estimatedFeeEur??0;
  const cost=amount==null?NaN:amount+fee;
  const financed=amount!=null&&Number.isFinite(amount)&&amount>0&&Number.isFinite(fee)&&fee>=0&&Number.isFinite(cost)&&cost<=available+1e-8;
  if(!waiting&&financed){available=Math.max(0,available-cost);return line;}
  changed++;warnings.push(`CURRENT_CASH_FUNDING_REVIEW:${line.id}`);
  return {...line,action:'REVIEW' as const,instruction:waiting?'No cursar todavía esta compra: depende de una salida aún no liquidada o pendiente de revisión; recalcular tras confirmar los movimientos.':`No cursar todavía esta compra: el efectivo registrado utilizable tras reserva es ${available.toFixed(2)} €. Recalcular el plan con los importes confirmados.`,rationale:`${line.rationale} Revisión de financiación: se conserva el importe teórico, sin anticipar ventas ni separar fondos mezclados.`};
 });
 return changed?{...plan,lines,warnings}:plan;
}
