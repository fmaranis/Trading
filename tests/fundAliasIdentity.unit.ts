import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { marketDataRouter } from '../server/marketDataRoutes';
import { FundAliasIdentityError, FundMarketDataService, fundAliasIdentityEstablished, fundQuoteHasVerifiedEur, knownFundAliasConflict } from '../src/investment/data/marketData/fundMarketData';
import { PortfolioPositionHealthService } from '../src/investment/decision/portfolioPositionHealth';
import { portfolioForLiveValuation } from '../src/investment/decision/liveFundValuation';
import { PortfolioDecisionEngine } from '../src/investment/decision/portfolioDecisionEngine';
import { planManagementEvents } from '../server/portfolioManagementAlerts';

const known='IE00B03HD191', wrong='IE00B5456744', knownAlias='0P00000WLG.F';
const explicit='IE0000000001', unverified='IE0000000002', different='IE0000000003', etf='IE0000000004';
const wrongChart='IE0000000005', wrongInstrument='IE0000000006', wrongChartIsin='IE0000000007', cached='IE0000000008';
const alias=(i:string)=>'0PSYNTH'+i.slice(-2)+'.F';
const old=globalThis.fetch, oldBase=process.env.ALERT_INTERNAL_BASE_URL;
const seen:string[]=[];
const end=new Date();end.setUTCDate(end.getUTCDate()-1);
const bars=Array.from({length:320},(_,i)=>({timestamp:Math.floor((end.getTime()-(319-i)*86400000)/1000),price:200-i*.35+Math.sin(i/15)}));
const scan:any={candidates:[],selected:[],acceptedDataset:{timeframe:'1d',assets:[]},dataset:{timeframe:'1d',assets:[]},scanned:0,accepted:0,rejected:0,rejectionCounts:{}};
const app=express();app.use('/api/market-data',marketDataRouter);
app.get('/api/eodhd/fund-history',(_req,res)=>{res.status(404).json({error:'SYNTHETIC_UNAVAILABLE'})});
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as AddressInfo).port;
process.env.ALERT_INTERNAL_BASE_URL=base;
const chart=(symbol:string)=>{
  const mode=symbol===alias(wrongChart)?'symbol':symbol===alias(wrongInstrument)?'instrument':symbol===alias(wrongChartIsin)?'isin':'good';
  return Response.json({chart:{result:[{meta:{currency:'EUR',symbol:mode==='symbol'?knownAlias:symbol,
  instrumentType:mode==='instrument'?'ETF':'MUTUALFUND',...(mode==='isin'?{isin:known}:{})},
  timestamp:bars.map(b=>b.timestamp),indicators:{quote:[{open:bars.map(b=>b.price),high:bars.map(b=>b.price),low:bars.map(b=>b.price),close:bars.map(b=>b.price),volume:bars.map(()=>0)}]}}]}});
};
globalThis.fetch=async (input,init)=>{
  let url=String(input);seen.push(url);
  if(url.startsWith('/')) url=base+url;
  if(url.startsWith(base+'/'))return old(url,init);
  if(url.startsWith('https://query1.finance.yahoo.com/v1/finance/search?')){
    const isin=new URL(url).searchParams.get('q')!;
    const quote={symbol:isin===wrong?knownAlias:alias(isin),quoteType:isin===etf?'ETF':'MUTUALFUND',
      longname:'Synthetic fund',...(isin===explicit?{isin}:isin===different?{isin:known}:{})};
    return Response.json({quotes:[quote]});
  }
  if(url.startsWith('https://query1.finance.yahoo.com/v8/finance/chart/'))return chart(decodeURIComponent(new URL(url).pathname.split('/').at(-1)!));
  throw Error('Unexpected non-synthetic request '+url);
};
let checks=0;
const eq=(a:unknown,b:unknown,msg:string)=>{assert.equal(a,b,msg);checks++};
const history=async(i:string)=>FundMarketDataService.history(i);
try{
  eq(knownFundAliasConflict(wrong,knownAlias.toLowerCase()),true,'curated reverse collision');
  eq(knownFundAliasConflict(known,knownAlias.toLowerCase()),false,'correct curated alias');
  const g=await history(known);eq(g.aliasIdentityEvidence,'CURATED','trusted mapping preserved');eq(fundAliasIdentityEstablished(g),true,'curated identity');eq(fundQuoteHasVerifiedEur(g),true,'curated EUR');
  const r=await old(base+'/api/market-data/resolve-symbol?isin='+wrong);eq(r.status,409,'real router rejects known alias for different fund');eq((await r.json()).code,'FUND_ALIAS_IDENTITY_CONTRADICTION','explicit route reason');
  const before=seen.filter(u=>u.includes('/finance/chart/')).length;
  await assert.rejects(history(wrong),FundAliasIdentityError);checks++;
  eq(seen.filter(u=>u.includes('/finance/chart/')).length,before,'wrong known alias never requests history');
  const x=await history(explicit);eq(x.aliasIdentityEvidence,'PROVIDER_EXPLICIT_ISIN','exact ISIN evidence');eq(fundAliasIdentityEstablished(x),true,'explicit identity');eq(fundQuoteHasVerifiedEur(x),true,'explicit EUR');
  const y=await history(unverified);eq(y.aliasIdentityEvidence,'UNVERIFIED_SEARCH','search query is not identity evidence');eq(fundAliasIdentityEstablished(y),false,'do not falsely label as verified');eq(fundQuoteHasVerifiedEur(y),true,'existing explicit EUR path retained');
  for(const i of [different,etf,wrongChart,wrongInstrument,wrongChartIsin]){
    await assert.rejects(history(i),FundAliasIdentityError);checks++;
  }
  const portfolio:any={holdings:[],funds:[{id:'one',isin:wrong,name:'Synthetic',category:'GLOBAL_EQUITY',units:10,investedEur:1000,currentValueEur:900,acquisitionDate:'2025-01-01',transferable:true}],cashEur:500,updatedAt:end.toISOString()};
  const result=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5,{executionHistory:[],taxLotsByTicker:{}});
  const h=result.byKey.one;eq(h.action,'DATA_MISSING','explicit wrong identity cannot produce action');eq(h.fundQuoteIdentityStatus,'UNVERIFIED','identity rejection marker');eq(h.currentValueEur,null,'cannot fallback to recorded value');eq(h.currentUnitPrice,null,'no wrong price');eq(planManagementEvents(result.positions,{}).actionEvents.length,0,'no management event');
  eq(portfolioForLiveValuation(portfolio,result).funds![0].currentValueEur,undefined,'live copy prevents registered value fallback');eq(portfolio.funds[0].currentValueEur,900,'saved portfolio unchanged');
  const decision=PortfolioDecisionEngine.evaluate({portfolio:portfolioForLiveValuation(portfolio,result),scan,decision:{cashWeight:1,riskProfile:'MEDIUM',horizonYears:3,assets:[]} as any,positionHealth:result.byKey,cashBenchmarkAnnualPct:2.5});
  eq(decision.existingPositions[0].action,'DATA_MISSING','canonical decision stays N/D');
  eq(decision.existingPositions[0].currentValueEur,null,'canonical decision cannot use unverified value');
  eq(decision.contributions.length,0,'no new investment contribution');
  const wrongResponse={...g,isin:wrong};
  eq(fundQuoteHasVerifiedEur(wrongResponse),false,'guard also rejects contradictory returned identity');
  // Simulate older API/resolver that was not updated together with the app.
  const currentFetch=globalThis.fetch;
  globalThis.fetch=async (input,init)=>String(input).includes('/resolve-symbol?')?Response.json({symbol:knownAlias,quoteType:'MUTUALFUND'}):currentFetch(input,init);
  await assert.rejects(history(cached),FundAliasIdentityError);checks++;
  globalThis.fetch=currentFetch;
  const oldWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
  let saved=JSON.stringify({[cached]:{symbol:knownAlias,quoteType:'MUTUALFUND'}});
  Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:{getItem:()=>saved,setItem:(_key:string,value:string)=>{saved=value;}}}});
  try {
    const newResult=await history(cached);
    eq(newResult.symbol,alias(cached),'invalid old device cache cannot supply another share class');
    eq(newResult.aliasIdentityEvidence,'UNVERIFIED_SEARCH','fresh unproven alias labelled as such');
  }finally{if(oldWindow)Object.defineProperty(globalThis,'window',oldWindow);else delete (globalThis as any).window;}
  console.log('PASS '+checks+' actual HTTP router/client/direct health synthetic checks');
}finally{
  globalThis.fetch=old;
  if(oldBase===undefined)delete process.env.ALERT_INTERNAL_BASE_URL;else process.env.ALERT_INTERNAL_BASE_URL=oldBase;
  await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));
}
