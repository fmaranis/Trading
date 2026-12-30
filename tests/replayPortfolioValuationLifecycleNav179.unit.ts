import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const raw=fs.readFileSync('src/components/ReplayInitialPortfolioControls.tsx','utf8');
const parsed=ts.createSourceFile('controls.tsx',raw,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let f:ts.VariableDeclaration|undefined;function locate(node:ts.Node){if(ts.isVariableDeclaration(node)&&node.name.getText(parsed)==='setSource')f=node;ts.forEachChild(node,locate)}locate(parsed);assert.ok(f);
const code=ts.transpileModule('const '+f.getText(parsed)+';return setSource;', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
function fixture() {
 const value={source:'ZERO',simulationMode:'CUSTODIA_ENGINE',cashEur:0,allocations:[]};
 const pending: boolean[]=[],errors:(string|null)[]=[],changes: any[]=[],loadings:boolean[]=[];
 let resolves:((x:any)=>void)[]=[],rejects:((x:any)=>void)[]=[];
 const sourceRequestRef={current:0},mountedRef={current:true},activeSourceRequestRef={current:null as number|null};
 const latestRef={current:{value,disabled:false,onChange:(v:any)=>{changes.push(v);latestRef.current.value=v},onLoadingCurrentChange:(b:boolean)=>pending.push(b)}};
 const c={mountedRef,sourceRequestRef,activeSourceRequestRef,latestRef,setLoadError:(s:string|null)=>errors.push(s),setLoadingCurrent:(b:boolean)=>loadings.push(b),UserPortfolioService:{load:()=>({cashEur:500,holdings:[],funds:[]})},AssetUniverseScanner:{scan:()=>new Promise((resolve,reject)=>{resolves.push(resolve);rejects.push(reject)})},EUR_PORTFOLIO_DISCOVERY_UNIVERSE:[],yearsAgo:()=>'',isoDate:()=>'',normalizeAllocations:(x:any)=>x};
 const handler=new Function(...Object.keys(c),code)(...Object.values(c)) as (x:string)=>Promise<void>;
 return{handler,latestRef,sourceRequestRef,mountedRef,pending,errors,changes,loadings,resolve:(i=0)=>resolves[i]({acceptedDataset:{assets:[]}}),reject:(i=0)=>rejects[i](new Error('fixture error'))};
}
let x=fixture();let op=x.handler('CURRENT_PORTFOLIO');x.latestRef.current.value={...x.latestRef.current.value,simulationMode:'HOLD_ONLY'};x.resolve();await op;eq(x.changes[0],{source:'CURRENT_PORTFOLIO',simulationMode:'HOLD_ONLY',cashEur:500,allocations:[]});eq(x.pending,[true,false]);eq(x.loadings,[true,false]);
x=fixture();op=x.handler('CURRENT_PORTFOLIO');x.latestRef.current.disabled=true;x.resolve();await op;eq(x.changes.length,0);eq(x.pending,[true,false]);
x=fixture();op=x.handler('CURRENT_PORTFOLIO');x.latestRef.current.value={...x.latestRef.current.value,source:'MANUAL',cashEur:123};x.resolve();await op;eq(x.changes.length,0);eq(x.latestRef.current.value.cashEur,123);eq(x.pending,[true,false]);
x=fixture();op=x.handler('CURRENT_PORTFOLIO');x.mountedRef.current=false;x.sourceRequestRef.current++;x.resolve();await op;eq(x.changes.length,0);eq(x.loadings,[true]);eq(x.pending,[true]); // actual effect cleanup independently releases parent
x=fixture();op=x.handler('CURRENT_PORTFOLIO');await x.handler('MANUAL');x.resolve();await op;eq(x.changes.length,1);eq(x.changes[0].source,'MANUAL');eq(x.pending,[true,false]);
x=fixture();op=x.handler('CURRENT_PORTFOLIO');const newer=x.handler('CURRENT_PORTFOLIO');x.resolve(0);await op;eq(x.changes.length,0);eq(x.pending,[true,true]);x.resolve(1);await newer;eq(x.changes.length,1);eq(x.pending,[true,true,false]);
x=fixture();op=x.handler('CURRENT_PORTFOLIO');x.reject();await op;eq(x.changes.length,0);eq(x.errors,[null,'fixture error']);eq(x.pending,[true,false]);
x=fixture();op=x.handler('CURRENT_PORTFOLIO');x.latestRef.current.disabled=true;x.reject();await op;eq(x.errors,[null]);eq(x.pending,[true,false]);
x=fixture();await x.handler('ZERO');eq(x.changes[0].source,'ZERO');eq(x.pending,[false]);
const parent=fs.readFileSync('src/components/HistoricalReplayProgressivePanel.tsx','utf8');
for(const contract of ['portfolioValuationPendingRef.current || status','if (portfolioValuationPendingRef.current) return;','disabled={portfolioValuationPending}','onLoadingCurrentChange={onPortfolioValuationPending}','disabled={portfolioValuationPending || status']){assert.ok(parent.includes(contract),contract);checks++}
assert.ok(raw.includes('mountedRef.current = false; sourceRequestRef.current++; activeSourceRequestRef.current=null; latestRef.current.onLoadingCurrentChange?.(false)'));checks++;
assert.ok(raw.includes('sourceRequestRef.current++; activeSourceRequestRef.current=null;'));checks++;
console.log('NAV179',checks,'actual deferred source handler checks and parent controls; no real market request');
