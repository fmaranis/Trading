import assert from 'node:assert/strict';
import { FundMarketDataService, fundQuoteHasVerifiedEur } from '../src/investment/data/marketData/fundMarketData';
const A='IE00B03HD191',B='IE00B5456744';
const old=globalThis.fetch;
let payload:unknown, calls=0;
globalThis.fetch=async()=>{calls++;return Response.json(payload)};
let count=0;
function eq<T>(a:T,b:T,msg:string){assert.equal(a,b,msg);count++}
try {
 for(const currency of [undefined,null,'','unknown','USD','GBp','EUR',' eur ']){
  payload={bars:[{timestamp:'2026-12-24T00:00:00Z',close:100}],metadata:{currency}};
  const q=await FundMarketDataService.history(A);
  eq(q.currency,currency||'EUR','preserve existing LEGACY currency field');
  eq(fundQuoteHasVerifiedEur(q),currency==='EUR'||currency===' eur ','only explicit EUR transport metadata');
  eq(q.currencyEvidence,typeof currency==='string'&&currency.trim()? 'PROVIDER_METADATA':'UNVERIFIED','metadata provenance recorded');
 }
 payload={provider:'eodhd',isin:B,symbol:B+'.EUFUND',currency:'EUR',points:[{date:'2026-12-24',nav:100}],latestDate:'2026-12-24',latestNav:100,fetchedAt:'synthetic',cached:false};
 const q=await FundMarketDataService.history(B);
 eq(q.currency,'EUR','legacy EODHD field unchanged');
 eq(q.currencyEvidence,'UNVERIFIED','EODHD transport never fabricates metadata');
 eq(fundQuoteHasVerifiedEur(q),false,'EUFUND suffix is not currency proof');
 eq(fundQuoteHasVerifiedEur({...q,currencyEvidence:'PROVIDER_METADATA'}),false,'no authenticated currency metadata path for EODHD');
 eq(calls,9,'no extra provider requests');
 console.log('PASS '+count+' synthetic provider currency checks');
} finally {globalThis.fetch=old}
