import assert from 'node:assert/strict';
import { PortfolioPositionHealthService } from '../src/investment/decision/portfolioPositionHealth';
import { portfolioForLiveValuation } from '../src/investment/decision/liveFundValuation';
import { PortfolioDecisionEngine } from '../src/investment/decision/portfolioDecisionEngine';
import { planManagementEvents } from '../server/portfolioManagementAlerts';
const unknown='IE00B5456744',known='IE00B03HD191';
const end=new Date();end.setUTCDate(end.getUTCDate()-1);
const points=Array.from({length:320},(_,i)=>({date:new Date(end.getTime()-(319-i)*86400000).toISOString().slice(0,10),nav:200-i*.35+Math.sin(i/15)}));
const scan:any={candidates:[],selected:[],acceptedDataset:{timeframe:'1d',assets:[]},dataset:{timeframe:'1d',assets:[]},scanned:0,accepted:0,rejected:0,rejectionCounts:{}};
const fund=(isin:string)=>({id:'one',isin,name:'Synthetic',category:'GLOBAL_EQUITY',units:10,investedEur:1000,currentValueEur:900,acquisitionDate:points[0].date,transferable:true});
const portfolio=(isin:string):any=>({holdings:[],funds:[fund(isin)],cashEur:500,updatedAt:end.toISOString()});
const ctx={executionHistory:[],taxLotsByTicker:{}};
const old=globalThis.fetch;let calls=0,kind='unknown';
globalThis.fetch=async (input)=>{
 calls++;const url=String(input);
 if(url.includes('/api/eodhd/fund-history')){
  const requested=new URL(url,'http://synthetic.invalid').searchParams.get('isin');
  return Response.json({provider:'eodhd',isin:kind==='wrong'?known:requested,symbol:requested+'.EUFUND',currency:'EUR',points,latestDate:points.at(-1)!.date,latestNav:points.at(-1)!.nav,fetchedAt:end.toISOString(),cached:false});
 }
 if(url.includes('/api/market-data/history')){
  return Response.json({bars:points.map(p=>({timestamp:p.date+'T00:00:00.000Z',close:p.nav})),metadata:{currency:kind==='foreign'?'USD':kind==='missing'?undefined:'EUR',fetchedAt:end.toISOString(),cached:false}});
 }
 throw Error('Unexpected request in isolated transport: '+url);
};
try {
 const stored=portfolio(unknown);
 const missing=await PortfolioPositionHealthService.evaluate(stored,scan,2.5,ctx);const h=missing.byKey.one;
 console.log('direct unknown baseline',h.action,h.currency,h.currentValueEur,planManagementEvents(missing.positions,{}).actionEvents.length);
 assert.equal(h.action,'DATA_MISSING','unverified direct fund cannot create actionable health signal');
 assert.equal(h.currency,null);assert.equal(h.currentValueEur,null);assert.equal(h.currentUnitPrice,null);
 assert.equal(planManagementEvents(missing.positions,{}).actionEvents.length,0);
 const filtered=portfolioForLiveValuation(stored,missing);
 assert.equal(stored.funds[0].currentValueEur,900,'registered portfolio remains unchanged');
 assert.equal(filtered.funds![0].currentValueEur,undefined,'live rejected quote cannot acquire registered value');
 const policy:any={cashWeight:1,riskProfile:'MEDIUM',horizonYears:3,assets:[]};
 const decision=PortfolioDecisionEngine.evaluate({portfolio:filtered,scan,decision:policy,positionHealth:missing.byKey,cashBenchmarkAnnualPct:2.5});
 assert.equal(decision.existingPositions[0].action,'DATA_MISSING');
 assert.equal(decision.existingPositions[0].currentValueEur,null);
 assert.equal(decision.contributions.length,0);
 const changedIsin=portfolio(known);assert.equal(portfolioForLiveValuation(changedIsin,missing),changedIsin,'old ISIN marker cannot suppress different holding');
 assert.equal(portfolioForLiveValuation(stored,null),stored,'no evidence does not erase registered value');
 kind='wrong';
 const wrong=await PortfolioPositionHealthService.evaluate(portfolio(unknown),scan,2.5,ctx);
 assert.equal(wrong.byKey.one.action,'DATA_MISSING');
 kind='good';
 const good=await PortfolioPositionHealthService.evaluate(portfolio(known),scan,2.5,ctx);
 assert.equal(good.byKey.one.currency,'EUR');assert.equal(good.byKey.one.currentValueEur,points.at(-1)!.nav*10);
 const gportfolio=portfolio(known);assert.equal(portfolioForLiveValuation(gportfolio,good),gportfolio,'verified positive path unmodified');
 for(const scenario of ['foreign','missing']){
  kind=scenario;
  const result=await PortfolioPositionHealthService.evaluate(portfolio(known),scan,2.5,ctx);
  assert.equal(result.byKey.one.action,'DATA_MISSING',scenario);assert.equal(result.byKey.one.currentValueEur,null,scenario);assert.equal(planManagementEvents(result.positions,{}).actionEvents.length,0);
 }
 assert.equal(calls,5,'No extra provider calls');
 console.log('PASS direct fund health actual provider transport, unknown identity/currency, verified EUR, foreign, absent metadata, zero management events');
}finally{globalThis.fetch=old}
