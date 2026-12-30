import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const controls = fs.readFileSync(path.resolve(process.cwd(), 'src/components/ReplayInitialPortfolioControls.tsx'), 'utf8');
const discoveryRoutes = fs.readFileSync(path.resolve(process.cwd(), 'server/assetDiscoveryRoutes.ts'), 'utf8');
const registry = fs.readFileSync(path.resolve(process.cwd(), 'src/investment/decision/dynamicPortfolioDiscovery.ts'), 'utf8');
const discoveryDomain = fs.readFileSync(path.resolve(process.cwd(), 'src/investment/decision/openMarketDiscoveryV1.ts'), 'utf8');
const replayCore = fs.readFileSync(path.resolve(process.cwd(), 'src/investment/decision/dynamicHistoricalReplayCore.ts'), 'utf8');
const scanner = fs.readFileSync(path.resolve(process.cwd(), 'src/investment/decision/assetUniverseScanner.ts'), 'utf8');

assert.match(controls, /Buscar mercado/);
assert.match(controls, /asset-discovery\/search/);
assert.match(controls, /registerLiveDiscoveredAsset/);
assert.match(discoveryRoutes, /YAHOO_LIVE_DISCOVERY/);
assert.match(discoveryRoutes, /MUTUALFUND/);
assert.match(discoveryRoutes, /ETF/);
assert.match(discoveryRoutes, /EQUITY/);
assert.match(discoveryRoutes, /usableInEurEngine: currency === 'EUR'/);
assert.match(registry, /custodia_dynamic_market_assets_v1/);
assert.match(registry, /EUR_PORTFOLIO_DISCOVERY_UNIVERSE\.push\(normalized\)/);
assert.match(scanner, /HistoricalMarketDataService\.getHistoricalBars/);
assert.match(scanner, /FundMarketDataService\.history/);
assert.doesNotMatch(controls, /No existe coincidencia en el catálogo operativo actual/);

// Manual CURRENT discovery is useful for defining a replay instrument, but the
// historical engine may not call today's Yahoo search to reconstruct past choice sets.
assert.match(discoveryDomain, /historicalPointInTimeSafe: false/);
assert.match(discoveryDomain, /must not call current Yahoo discovery/);
assert.doesNotMatch(replayCore, /asset-discovery/);
assert.doesNotMatch(replayCore, /open-universe/);
assert.match(replayCore, /bars\.length < input\.minimumBars/);




import {registerLiveDiscoveredAsset,hydrateDynamicPortfolioDiscoveryCatalog,getDynamicPortfolioAssets,isDynamicDiscoveredEquityIdentity} from '../src/investment/decision/dynamicPortfolioDiscovery';
import {filterCatalogByHistoricalAvailability} from '../src/investment/decision/openMarketDiscoveryV1';
let requests=0;globalThis.fetch=async()=>{requests++;throw Error('NETWORK_DISABLED_SYNTHETIC_TEST')};
const n=getDynamicPortfolioAssets().length;
const input={symbol:'NAV167-SYNTH.DE',name:'Synthetic discovery test',quoteType:'EQUITY',currency:'EUR',usableInEurEngine:true,historyBars3y:756,source:'YAHOO_LIVE_DISCOVERY' as const,isin:'SYNTH_NAV167'};
const a=registerLiveDiscoveredAsset(input);assert.equal(getDynamicPortfolioAssets().length,n+1);
assert.equal(a.ticker,'NAV167-SYNTH.DE');assert.equal(a.assetId,'DYNAMIC_NAV167_SYNTH_DE');assert.equal(a.currency,'EUR');assert(isDynamicDiscoveredEquityIdentity(a.ticker));
assert.equal(registerLiveDiscoveredAsset({...input,symbol:'nav165-synth.de'}),a);
assert.equal(registerLiveDiscoveredAsset({...input,symbol:'NAV167-ALIAS.DE'}),a);assert.equal(getDynamicPortfolioAssets().length,n+1);
assert.throws(()=>registerLiveDiscoveredAsset({...input,currency:'USD'}),/no cotiza en EUR/);
assert.equal(getDynamicPortfolioAssets().length,n+1);
hydrateDynamicPortfolioDiscoveryCatalog([{...a}]);assert.equal(getDynamicPortfolioAssets().length,n+1);
const bars=Array.from({length:3},(_,i)=>({timestamp:'2020-01-0'+(i+1)+'T00:00:00Z',open:100,high:100,low:100,close:100,volume:0}));
const data:any={timeframe:'1d',assets:[{...a,bars,provenance:{sourceType:'REAL',provider:'SYNTHETIC_TEST_ONLY',symbol:a.ticker}}]};
assert.deepEqual(filterCatalogByHistoricalAvailability([a],data,'2020-01-01',2),[]);
assert.deepEqual(filterCatalogByHistoricalAvailability([a],data,'2020-01-02',2),[a]);
assert.deepEqual(filterCatalogByHistoricalAvailability([],data,'2020-01-03',2),[]);
assert.equal(requests,0);
console.log('PASS actual dynamic registry dedupe, quote type, EUR rejection, frozen catalog / prior bars, no network');

console.log('openMarketReplayDiscovery.unit: PASS');
