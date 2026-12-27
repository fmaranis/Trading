import assert from 'node:assert/strict';
import { AssetUniverseScanner, type AssetUniverseScanResult } from '../src/investment/decision/assetUniverseScanner';
import { EUR_ASSET_UNIVERSE } from '../src/investment/decision/assetUniverse';
import { PortfolioPositionHealthService } from '../src/investment/decision/portfolioPositionHealth';
import { portfolioForLiveValuation } from '../src/investment/decision/liveFundValuation';
import { PortfolioDecisionEngine } from '../src/investment/decision/portfolioDecisionEngine';
import { planManagementEvents, applyStrategicCoreAlertProtection } from '../server/portfolioManagementAlerts';

const original=EUR_ASSET_UNIVERSE.find(a=>a.assetId==='FUND_VANGUARD_GLOBAL')!;
const other=EUR_ASSET_UNIVERSE.find(a=>a.assetId==='FUND_VANGUARD_ESG_DEVELOPED')!;
const ctx={executionHistory:[],taxLotsByTicker:{}};
const end=new Date();end.setUTCDate(end.getUTCDate()-1);
const bars=Array.from({length:320},(_,i)=>{const timestamp=new Date(end.getTime()-(319-i)*86400000).toISOString();const close=200-i*.35+Math.sin(i/15);return {timestamp,open:close,high:close,low:close,close,volume:0};});
const from=bars[0].timestamp.slice(0,10),to=bars.at(-1)!.timestamp.slice(0,10);
const fund=(isin:string,id=original.assetId):any=>({id,isin,name:'Synthetic',category:'GLOBAL_EQUITY',units:10,investedEur:1000,currentValueEur:900,acquisitionDate:from,transferable:true});
const portfolio=(isin:string,id=original.assetId):any=>({holdings:[],funds:[fund(isin,id)],cashEur:500,updatedAt:to});
const oldFetch=globalThis.fetch;let calls=0;
globalThis.fetch=async input=>{
 const url=String(input);calls++;
 if(url.includes('/api/market-data/history'))return Response.json({bars,metadata:{currency:'EUR',fetchedAt:end.toISOString()}});
 if(url.includes('/api/eodhd/fund-history')){
  const isin=new URL(url,'http://synthetic.invalid').searchParams.get('isin');
  return Response.json({provider:'eodhd',isin,symbol:isin+'.EUFUND',currency:'EUR',points:bars.map(b=>({date:b.timestamp.slice(0,10),nav:b.close+25})),latestDate:to,latestNav:bars.at(-1)!.close+25,fetchedAt:end.toISOString(),cached:false});
 }
 throw Error('Unexpected request in isolated transport: '+url);
};
try {
 const oldScan=await AssetUniverseScanner.scan([original],from,to,{currentOpenDiscovery:false,minimumBars:252});
 assert.equal(oldScan.accepted,1);
 const unchanged=await PortfolioPositionHealthService.evaluate(portfolio(original.isin!),oldScan,2.5,ctx);
 assert.equal(unchanged.byKey[original.assetId].source,'UNIVERSE_SCAN');
 assert.equal(unchanged.byKey[original.assetId].currentValueEur,bars.at(-1)!.close*10);
 const stored=portfolio(other.isin!);const before=calls;
 const miss=await PortfolioPositionHealthService.evaluate(stored,oldScan,2.5,ctx);
 const rejected=miss.byKey[original.assetId];
 console.log('stale same-record-id accepted candidate',JSON.stringify({action:rejected.action,source:rejected.source,isin:rejected.tickerOrIsin,value:rejected.currentValueEur,price:rejected.currentUnitPrice,events:planManagementEvents(miss.positions,{}).actionEvents.length}));
 assert.equal(rejected.action,'DATA_MISSING','must not attribute old instrument to edited fund');
 assert.equal(rejected.currentValueEur,null);assert.equal(rejected.currentUnitPrice,null);
 assert.equal(rejected.tickerOrIsin,other.isin);assert.equal(rejected.consensusScore,null);
 assert.equal(calls,before,'no additional provider request on conflicting identity');
 assert.equal(planManagementEvents(miss.positions,{}).actionEvents.length,0);
 const filtered=portfolioForLiveValuation(stored,miss);assert.equal(stored.funds[0].currentValueEur,900);assert.equal(filtered.funds![0].currentValueEur,undefined);
 const policy:any={cashWeight:1,riskProfile:'MEDIUM',horizonYears:3,assets:[]};
 const decision=PortfolioDecisionEngine.evaluate({portfolio:filtered,scan:oldScan,decision:policy,positionHealth:miss.byKey,cashBenchmarkAnnualPct:2.5});
 assert.equal(decision.existingPositions[0].action,'DATA_MISSING');assert.equal(decision.existingPositions[0].currentValueEur,null);assert.equal(decision.contributions.length,0);
 const both=await AssetUniverseScanner.scan([original,other],from,to,{currentOpenDiscovery:false,minimumBars:252});
 assert.equal(both.accepted,2);
 const corrected=await PortfolioPositionHealthService.evaluate(stored,both,2.5,ctx);
 assert.equal(corrected.byKey[original.assetId].currentValueEur,(bars.at(-1)!.close+25)*10);
 assert.equal(corrected.byKey[original.assetId].tickerOrIsin,other.isin);
 const assertConflict=async(scan:AssetUniverseScanResult, name:string)=>{
  const prior=calls;const v=await PortfolioPositionHealthService.evaluate(stored,scan,2.5,ctx);
  assert.equal(v.byKey[original.assetId].action,'DATA_MISSING',name);assert.equal(v.byKey[original.assetId].currentValueEur,null,name);assert.equal(planManagementEvents(v.positions,{}).actionEvents.length,0,name);assert.equal(calls,prior,name);
 };
 // Same assetId in candidate and series but date-aligned row belongs to another instrument.
 const mismatched=structuredClone(both);
 mismatched.acceptedDataset.assets.find(a=>a.assetId===other.assetId)!.ticker=original.ticker;
 await assertConflict(mismatched,'wrong dataset ticker');
 const wrongType=structuredClone(both);const bad=wrongType.candidates.find(c=>c.asset.assetId===other.assetId)!;
 bad.asset.instrumentType='ETF_ETC';bad.asset.marketDataProvider='YAHOO';
 await assertConflict(wrongType,'ETF typed as fund position');
 const contradiction=structuredClone(both);contradiction.candidates.find(c=>c.asset.assetId===other.assetId)!.asset.ticker=original.ticker;
 await assertConflict(contradiction,'conflicting explicit ISIN and ISIN ticker');
 const duplicate=structuredClone(both);const second=structuredClone(duplicate.candidates.find(c=>c.asset.assetId===other.assetId)!);second.asset.assetId='DUPLICATE_SYNTH';duplicate.candidates.push(second);
 await assertConflict(duplicate,'ambiguous accepted candidates');
 const absentSeries=structuredClone(both);
 absentSeries.acceptedDataset.assets=absentSeries.acceptedDataset.assets.filter(a=>a.assetId!==other.assetId);
 await assertConflict(absentSeries,'accepted candidate without exact series');
 const duplicateSeries=structuredClone(both);
 duplicateSeries.acceptedDataset.assets.push(structuredClone(duplicateSeries.acceptedDataset.assets.find(a=>a.assetId===other.assetId)!));
 await assertConflict(duplicateSeries,'ambiguous accepted dataset ID');
 const alias=structuredClone(both);
 alias.candidates.find(c=>c.asset.assetId===other.assetId)!.asset.ticker='0P_SYNTHETIC.F';
 alias.acceptedDataset.assets.find(a=>a.assetId===other.assetId)!.ticker='0P_SYNTHETIC.F';
 const aliasSnapshot=await PortfolioPositionHealthService.evaluate(stored,alias,2.5,ctx);
 assert.equal(aliasSnapshot.byKey[original.assetId].currentValueEur,(bars.at(-1)!.close+25)*10,'explicit ISIN with provider ticker stays valid');
 const caseNormalized=portfolio(other.isin!.toLowerCase(),'separate-record');
 const norm=await PortfolioPositionHealthService.evaluate(caseNormalized,both,2.5,ctx);
 assert.equal(norm.byKey['separate-record'].currentValueEur,(bars.at(-1)!.close+25)*10);
 // The same lookup guards the alert's existing strategic-core protection:
 // a stale core record ID cannot protect a different regional fund, or vice versa.
 const regional=EUR_ASSET_UNIVERSE.find(a=>a.assetId==='FUND_VANGUARD_EMERGING')!;
 const mixed=await AssetUniverseScanner.scan([original,regional],from,to,{currentOpenDiscovery:false,minimumBars:252});
 const regionalPosition=portfolio(regional.isin!);
 const regionalHealth=await PortfolioPositionHealthService.evaluate(regionalPosition,mixed,2.5,ctx);
 assert.equal(regionalHealth.positions[0].action,'EXIT');
 applyStrategicCoreAlertProtection(regionalHealth,mixed,regionalPosition);
 assert.equal(regionalHealth.positions[0].action,'EXIT','old core ID must not reclassify regional fund');
 const coreEdited=portfolio(original.isin!,regional.assetId);
 const coreHealth=await PortfolioPositionHealthService.evaluate(coreEdited,mixed,2.5,ctx);
 assert.equal(coreHealth.positions[0].action,'EXIT');
 applyStrategicCoreAlertProtection(coreHealth,mixed,coreEdited);
 assert.equal(coreHealth.positions[0].action,'WATCH','exact core keeps existing tactical protection');
 const changed=portfolio(original.isin!);
 assert.equal(portfolioForLiveValuation(changed,miss),changed,'stale identity marker cannot suppress different ISIN');
 console.log('PASS scanner actual synthetic transport, edited identity, exact replacement, ticker conflict, duplicate, no extra requests or management event');
}finally{globalThis.fetch=oldFetch}
