import assert from 'node:assert/strict';
import { PortfolioPositionHealthService, type PortfolioPositionPrivateContext } from '../src/investment/decision/portfolioPositionHealth';
import type { AssetUniverseScanResult } from '../src/investment/decision/assetUniverseScanner';
import type { UserPortfolioState } from '../src/investment/decision/userPortfolio';
import { applyStrategicCoreShortTermProtection } from '../src/investment/decision/strategicCorePolicy';
import { STRATEGIC_GROWTH_CORE_ASSET_IDS } from '../src/investment/decision/portfolioAssetRole';

// SYNTHETIC-only deterministic bars; no network or private account access.
const bars = Array.from({length:320},(_,i)=>{
 const close=100+Math.sin(i/15)*8+i/7;
 return { timestamp:new Date(Date.UTC(2024,0,1+i)).toISOString(),open:close,high:close*1.01,low:close*.99,close,volume:1000 };
});
const eq={assetId:'OPEN_SYNTH_EU',ticker:'SYNTH.DE',name:'Synthetic company',category:'EUROPE_EQUITY',currency:'EUR',instrumentType:'ETF',currentDiscoveryQuoteType:'EQUITY'};
const fund={assetId:'FUND_SYNTH',ticker:'IE00B03HD191',isin:'IE00B03HD191',name:'Synthetic fund',category:'GLOBAL_EQUITY',currency:'EUR',instrumentType:'MUTUAL_FUND'};
const candidates=[eq,fund].map(asset=>({asset,status:'ACCEPTED',bars:320,asOfDate:bars.at(-1)!.timestamp.slice(0,10),lastClose:bars.at(-1)!.close,momentum20Pct:2,momentum60Pct:6,momentum120Pct:12,annualizedVolatilityPct:10,maxDrawdownPct:10,score:10}));
const dataset={timeframe:'1d',assets:[eq,fund].map(asset=>({assetId:asset.assetId,ticker:asset.ticker,name:asset.name,currency:'EUR',bars,provenance:{sourceType:'SYNTHETIC',provider:'unit-test',isReproducible:true}}))};
const scan={candidates,selected:candidates,acceptedDataset:dataset,dataset,scanned:2,accepted:2,rejected:0,rejectionCounts:{}} as unknown as AssetUniverseScanResult;
const portfolio:UserPortfolioState={cashEur:0,holdings:[{ticker:'SYNTH.DE',shares:10}],funds:[{id:'F1',name:'Synthetic fund',isin:'IE00B03HD191',category:'GLOBAL_EQUITY',investedEur:1000,acquisitionDate:'2024-01-01',units:10,transferable:true}],updatedAt:'2024-12-01'};
const ctx:PortfolioPositionPrivateContext={executionHistory:[{id:'trade1',appliedAt:'2024-07-01',action:'TRANSFER_FUND',sourceId:'F1',category:'GLOBAL_EQUITY',amountEur:1000,shares:10,feeEur:0}],taxLotsByTicker:{'SYNTH.DE':[{shares:10,acquisitionDate:'2024-01-01',acquisitionCostEur:1000}]}};
const oldCtx:PortfolioPositionPrivateContext={executionHistory:[],taxLotsByTicker:{}};
const g=globalThis as any;
const saved=g.window;
let reads=0;
g.window={localStorage:{getItem:(k:string)=>{reads++; if(k==='custodia_portfolio_execution_history_v1')return JSON.stringify(ctx.executionHistory); if(k==='custodia_spanish_tax_lots_v1')return JSON.stringify(ctx.taxLotsByTicker); return null;}}};
try{
 const browser=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5);
 assert.ok(reads>0);
 reads=0;
 const server=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5,ctx);
 assert.equal(reads,0,'explicit snapshot must not read browser/private other-account state');
 assert.deepEqual(server.positions,browser.positions);
 assert.deepEqual(server.warnings,browser.warnings);
 assert.equal(server.byKey['SYNTH.DE'].isDiversifiedCore,false,'current listed single equity is never diversified core');
 assert.ok(server.byKey['SYNTH.DE'].currentReturnPct!=null,'complete lot basis is used');
 const other=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5,oldCtx);
 assert.equal(reads,0);
 assert.equal(other.byKey['SYNTH.DE'].currentReturnPct,null);
 assert.ok(other.warnings.some(w=>w.startsWith('POSITION_COST_BASIS_INCOMPLETE:')));
 assert.ok(Math.abs(other.byKey.F1.mfePct!-Math.max(0,...bars.map(b=>(b.close/100-1)*100)))<1e-10);
 // Compare exact holding-episode MFE with the independent start date calculation.
 const expectedMfe=Math.max(0,...bars.filter(b=>b.timestamp.slice(0,10)>='2024-07-01').map(b=>(b.close/100-1)*100));
 assert.ok(Math.abs(server.byKey.F1.mfePct!-expectedMfe)<1e-10);
 const core={...server.byKey.F1,action:'EXIT' as const,suggestedReductionPct:100,reason:'Synthetic tactical signal'};
 const protectedCore=applyStrategicCoreShortTermProtection(STRATEGIC_GROWTH_CORE_ASSET_IDS[0],core);
 assert.equal(protectedCore.action,'WATCH');
 assert.equal(protectedCore.suggestedReductionPct,null);
 // Use the canonical declared strategic core identity from source, not a synthetic substitute.
 const same=await PortfolioPositionHealthService.evaluate(portfolio,scan,2.5,ctx);
 assert.deepEqual(same.positions,server.positions);
 assert.deepEqual(same.warnings,server.warnings);
 console.log('Private-context parity, explicit data isolation, individual equity identity, lot basis, fund episode, repeatability: PASS');
}finally{if(saved===undefined)delete g.window;else g.window=saved;}
