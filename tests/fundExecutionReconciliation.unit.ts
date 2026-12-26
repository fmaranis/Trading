import assert from 'node:assert/strict';
import { evaluatePortfolioDecision, buildPortfolioExecutionPlan, applyTaxAwareExecutionOverlay, applyPortfolioExecutionLine } from '../src/investment/decision';
import type { PortfolioEvaluationInput } from '../src/investment/decision/portfolioCoreGatePolicy';

// Deterministic SYNTHETIC market histories and portfolio, never live data or transactions.
const core = { assetId: 'FUND_VANGUARD_GLOBAL', ticker: 'IE00B03HD191', isin: 'IE00B03HD191',
  name: 'Global synthetic fixture', category: 'GLOBAL_EQUITY', currency: 'EUR', instrumentType: 'MUTUAL_FUND' } as const;
const source = { assetId: 'FUND_VANGUARD_EMERGING', ticker: 'IE0031786696', isin: 'IE0031786696',
  name: 'Emerging synthetic fixture', category: 'EMERGING_EQUITY', currency: 'EUR', instrumentType: 'MUTUAL_FUND' } as const;
function fixture(cash: number, sources: number[] = [2000]): PortfolioEvaluationInput {
  const market = [core, source].map((asset, k) => {
    const multiplier = k === 0 ? 1.002 : 0.999;
    const bars = Array.from({length: 320}, (_, i) => {
      const close = 100 / multiplier ** (319-i);
      return { timestamp: new Date(Date.UTC(2025,0,1+i)).toISOString(), open: close*0.999, high: close*1.002, low: close*0.998,close,volume:1000 };
    });
    const mom = (n: number) => (bars.at(-1)!.close / bars.at(-1-n)!.close - 1)*100;
    return { asset, bars, candidate: { asset, status: 'ACCEPTED', bars: bars.length, asOfDate: bars.at(-1)!.timestamp.slice(0,10), lastClose:100,
      momentum20Pct:mom(20), momentum60Pct:mom(60), momentum120Pct:mom(120), annualizedVolatilityPct:10,maxDrawdownPct:k?30:0,score:mom(120)} };
  });
  const dataset = { timeframe: '1d', assets: market.map(x=>({assetId:x.asset.assetId,ticker:x.asset.ticker,name:x.asset.name,currency:'EUR', bars:x.bars, provenance:{sourceType:'SYNTHETIC',provider:'unit',symbol:x.asset.ticker,isReproducible:true}})) };
  const funds = [{id:'core',isin:core.isin,name:core.name,category:core.category,investedEur:8000,currentValueEur:8000,units:80,transferable:true},
    ...sources.map((value,i)=>({id:'source'+i,isin:source.isin,name:source.name,category:source.category,investedEur:value,currentValueEur:value,units:value/100,transferable:true}))];
  const health = Object.fromEntries(funds.map((f,i)=>[f.id,{key:f.id,label:f.name,tickerOrIsin:f.isin,action:i?'EXIT':'HOLD',
    reason:'Synthetic health',source:'UNIVERSE_SCAN',currency:'EUR',currentUnitPrice:100,currentValueEur:f.currentValueEur,consensusScore:i?-2:4,
    favorableVotes:i?1:4,unfavorableVotes:i?3:1,structuralDowntrend:!!i,excessVsCashPctPoints:i?-10:12,suggestedReductionPct:i?100:null}]));
  return {portfolio:{cashEur:cash,holdings:[],funds,updatedAt:'2026-01-01T00:00:00Z'},scan:{scanned:2,accepted:2,rejected:0,rejectionCounts:{},
    selected:market.map(x=>x.candidate),candidates:market.map(x=>x.candidate),dataset,acceptedDataset:dataset},decision:{cashWeight:0.05,riskProfile:'MEDIUM',horizonYears:3,assets:[]},
    fundMarketValues:Object.fromEntries(funds.map(f=>[f.id,f.currentValueEur])),positionHealth:health,cashBenchmarkAnnualPct:2.5} as unknown as PortfolioEvaluationInput;
}
let checked = 0;
for (const cash of [0,1000,5000]) {
  const input = fixture(cash);
  const decision = evaluatePortfolioDecision(input);
  const planned = decision.contributions.find(c=>c.assetId===core.assetId);
  assert.ok(planned && planned.amountEur>=2000);
  assert.equal(decision.existingPositions.find(p=>p.id==='source0')?.rotationChallengerAssetId,core.assetId);
  const raw = buildPortfolioExecutionPlan({portfolio:input.portfolio, scan:input.scan, decisionAsOf:'2025-11-16', portfolioDecision:decision,cashBenchmarkAnnualPct:2.5});
  const final = applyTaxAwareExecutionOverlay({plan:raw,portfolio:input.portfolio,portfolioDecision:decision,scan:input.scan,horizonYears:3,taxSettings:{priorSavingsTaxableBaseEur:0,contextConfirmed:true}});
  const targetLines = final.lines.filter(line=>line.targetAssetId===core.assetId&&['SUBSCRIBE_FUND','TRANSFER_FUND'].includes(line.action));
  const targetTotal = targetLines.reduce((sum,line)=>sum+(line.amountEur??0),0);
  console.log('SYNTHETIC', cash, 'canonical target',planned.amountEur,'canonical residual',decision.residualPlannedCashEur,'plan target',targetTotal,'actions',targetLines.map(x=>[x.action,x.amountEur,x.category]));
  assert.ok(Math.abs(targetTotal-planned.amountEur)<1e-6,'One canonical target cannot be funded twice');
  assert.equal(targetLines.filter(x=>x.action==='TRANSFER_FUND').length,1);
  assert.equal(targetLines.find(x=>x.action==='TRANSFER_FUND')?.amountEur,2000);
  assert.equal(targetLines.find(x=>x.action==='TRANSFER_FUND')?.category,core.category);
  let portfolio = input.portfolio;
  for (const line of targetLines) portfolio=applyPortfolioExecutionLine(portfolio,line).portfolio;
  assert.ok(Math.abs((portfolio.funds?.find(f=>f.id==='core')?.currentValueEur??0)-(8000+planned.amountEur))<1e-6);
  assert.ok(Math.abs(portfolio.cashEur-decision.residualPlannedCashEur)<1e-6);
  assert.ok(!portfolio.funds?.some(f=>f.id==='source0'));
  checked++;
}
console.log('PASS',checked,'canonical funding fixtures');

// A second explicit source for the same target must consume only its own share.
// Source IDs differ even when holdings are reported with the same ISIN.
{
  const input = fixture(1000,[1200,800]);
  const decision = evaluatePortfolioDecision(input);
  const target = decision.contributions.find(c=>c.assetId===core.assetId)!;
  const plan = buildPortfolioExecutionPlan({portfolio:input.portfolio, scan:input.scan, decisionAsOf:'2025-11-16', portfolioDecision:decision,cashBenchmarkAnnualPct:2.5});
  const transfers = plan.lines.filter(x=>x.action==='TRANSFER_FUND');
  assert.equal(transfers.length,2);
  assert.deepEqual(transfers.map(x=>[x.sourceId,x.amountEur]),[['source0',1200],['source1',800]]);
  assert.equal(new Set(plan.lines.map(x=>x.id)).size,plan.lines.length);
  assert.ok(Math.abs(plan.lines.filter(x=>x.targetAssetId===core.assetId).reduce((s,x)=>s+(x.amountEur??0),0)-target.amountEur)<1e-6);
  assert.ok(Math.abs(plan.lines.filter(x=>x.action==='SUBSCRIBE_FUND').reduce((s,x)=>s+(x.amountEur??0),0)-(target.amountEur-2000))<1e-6);
  // Execute the second source first. A first-matching ISIN would silently reduce source0 instead.
  const second = transfers.find(x=>x.sourceId==='source1')!;
  const afterSecond = applyPortfolioExecutionLine(input.portfolio,second).portfolio;
  assert.equal(afterSecond.funds?.find(x=>x.id==='source0')?.currentValueEur,1200);
  assert.ok(!afterSecond.funds?.some(x=>x.id==='source1'));
  assert.throws(()=>applyPortfolioExecutionLine(input.portfolio,{...second,sourceId:undefined}));
  assert.throws(()=>applyPortfolioExecutionLine(input.portfolio,{...second,sourceId:'missing'}));
  assert.throws(()=>applyPortfolioExecutionLine(input.portfolio,{...second,sourceIsin:'WRONG'}));
  console.log('PASS multiple paired sources share one target budget');
}
{
  const input = fixture(1000);
  const original = evaluatePortfolioDecision(input);
  const sourcePos = original.existingPositions.find(x=>x.id==='source0')!;
  const target = original.contributions.find(x=>x.assetId===core.assetId)!;
  const other = { ...target, assetId:'OTHER_FUND', ticker:'OTHER_FUND',name:'Other larger contribution',amountEur:target.amountEur*2 };
  const makePlan = (decision=original, portfolio=input.portfolio, scan=input.scan) => buildPortfolioExecutionPlan({
    portfolio,scan,decisionAsOf:'2025-11-16',portfolioDecision:decision,cashBenchmarkAnnualPct:2.5
  });
  const otherScan = {...input.scan,candidates:[...input.scan.candidates,{...input.scan.candidates[0],asset:{...core,assetId:other.assetId,ticker:other.ticker,isin:'OTHER_ISIN'}}]};
  const multiTarget = makePlan({...original,contributions:[other,...original.contributions]},input.portfolio,otherScan);
  assert.equal(multiTarget.lines.find(x=>x.action==='TRANSFER_FUND')?.targetAssetId,core.assetId,'never choose unrelated largest contribution');
  assert.equal(multiTarget.lines.find(x=>x.action==='SUBSCRIBE_FUND'&&x.targetAssetId===other.assetId)?.amountEur,other.amountEur);
  const oversize = makePlan({...original,contributions:[{...target,amountEur:999}]});
  assert.ok(!oversize.lines.some(x=>x.action==='TRANSFER_FUND'),'do not exceed canonical allocation even if full source is larger');
  assert.equal(oversize.lines.find(x=>x.action==='REDEEM_FUND')?.amountEur,2000,'retain explicit full exit; tax overlay remains responsible');
  assert.ok(oversize.warnings.some(x=>x.startsWith('FUND_TRANSFER_PAIR_REQUIRES_REVIEW:')));
  const nonTransferable = makePlan(original,{...input.portfolio,funds:input.portfolio.funds?.map(x=>x.id==='source0'?{...x,transferable:false}:x)});
  assert.ok(!nonTransferable.lines.some(x=>x.action==='TRANSFER_FUND'));
  assert.equal(nonTransferable.lines.find(x=>x.action==='REDEEM_FUND')?.amountEur,2000);
  const usd = makePlan(original,input.portfolio,{...input.scan,candidates:input.scan.candidates.map(x=>x.asset.assetId===core.assetId?{...x,asset:{...x.asset,currency:'USD'}}:x)});
  assert.ok(!usd.lines.some(x=>x.action==='TRANSFER_FUND'),'a USD review cannot be converted into a transfer');
  assert.ok(usd.lines.some(x=>x.action==='REVIEW'&&x.quoteCurrency==='USD'));
  const belowCash = makePlan(original,input.portfolio,{...input.scan,candidates:input.scan.candidates.map(x=>x.asset.assetId===core.assetId?{...x,momentum120Pct:0}:x)});
  assert.ok(!belowCash.lines.some(x=>x.action==='TRANSFER_FUND'));
  assert.ok(belowCash.lines.some(x=>x.action==='REVIEW'&&x.targetAssetId===core.assetId));
  const self = makePlan({...original,existingPositions:original.existingPositions.map(x=>x.id===sourcePos.id?{...x,rotationChallengerAssetId:source.assetId}:x),
    contributions:[{...target,assetId:source.assetId,ticker:source.ticker,name:source.name}]},
    input.portfolio,{...input.scan,candidates:input.scan.candidates.map(x=>x.asset.assetId===source.assetId?{...x,momentum120Pct:20}:x)});
  assert.ok(!self.lines.some(x=>x.action==='TRANSFER_FUND'),'no self transfer');
  const unknown = makePlan({...original,existingPositions:original.existingPositions.map(x=>x.id===sourcePos.id?{...x,currentValueEur:null}:x)});
  assert.ok(!unknown.lines.some(x=>x.action==='TRANSFER_FUND'));
  console.log('PASS pairing, full source cap, availability flag, USD, cash hurdle, self, and missing amount');
}
