import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const raw=fs.readFileSync(process.env.NAV180_SOURCE || 'src/components/ReplayInitialPortfolioControls.tsx','utf8');
const parsed=ts.createSourceFile('controls.tsx',raw,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const names=['invalidateMarketSearch','updateMarketSearch','chooseSearchResult','searchOpenMarket','chooseMarketResult'];
const declarations=new Map<string,string>();let inputOnChange:string|undefined;
function visit(node:ts.Node){
  if(ts.isVariableDeclaration(node) && names.includes(node.name.getText(parsed))) declarations.set(node.name.getText(parsed),node.getText(parsed));
  if(ts.isJsxSelfClosingElement(node) && node.attributes.properties.some(a=>ts.isJsxAttribute(a)&&a.name.getText(parsed)==='placeholder'&&a.initializer?.getText(parsed).includes('Cualquier ISIN'))){
    const attr=node.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText(parsed)==='onChange');
    if(attr&&ts.isJsxAttribute(attr)&&attr.initializer&&ts.isJsxExpression(attr.initializer)) inputOnChange=attr.initializer.expression?.getText(parsed);
  }
  ts.forEachChild(node,visit);
}
visit(parsed);assert.ok(inputOnChange);assert.ok(declarations.get('searchOpenMarket'));
const body='let assetSearch=""; const setAssetSearch=v=>{assetSearch=v; state.query=v};\n'+names.filter(n=>declarations.has(n)).map(n=>'const '+declarations.get(n)+';').join('\n')+'\nreturn {searchOpenMarket, chooseSearchResult, chooseMarketResult, input:'+inputOnChange+', invalidate: typeof invalidateMarketSearch==="undefined"?()=>{}:invalidateMarketSearch}';
const code=ts.transpileModule(body,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
const marketA={symbol:'A.EUR',name:'A',usableInEurEngine:true};
const marketB={symbol:'B.EUR',name:'B',usableInEurEngine:true};
function fixture(){
 const state={query:'',results:[] as any[],error:null as string|null,searching:false,selected:'',revision:0,updates:0};
 const calls:{url:string,resolve:(x:any)=>void,reject:(e:Error)=>void}[]=[];
 const mountedRef={current:true},marketRequestRef={current:0},activeMarketRequestRef={current:null as number|null},marketQueryRef={current:''},activeSourceRequestRef={current:null as number|null};
 const latestRef={current:{value:{source:'MANUAL'},disabled:false}};
 const c={state,mountedRef,marketRequestRef,activeMarketRequestRef,marketQueryRef,activeSourceRequestRef,latestRef,
  setMarketSearching:(v:boolean)=>{state.searching=v;state.updates++},setMarketSearchError:(v:string|null)=>{state.error=v;state.updates++},setMarketResults:(v:any[])=>{state.results=v;state.updates++},
  setAssetToAdd:(v:string)=>state.selected=v,setMarketRevision:(f:(v:number)=>number)=>state.revision=f(state.revision),
  EUR_PORTFOLIO_DISCOVERY_UNIVERSE:[{assetId:'LOCAL',ticker:'LC',name:'Local'}],registerLiveDiscoveredAsset:(a:any)=>({assetId:a.symbol,ticker:a.symbol,name:a.name}),
  fetch:(url:string)=>new Promise((resolve,reject)=>calls.push({url,resolve,reject}))};
 const h=new Function(...Object.keys(c),code)(...Object.values(c));
 return {state,calls,mountedRef,marketRequestRef,activeSourceRequestRef,latestRef,...h,
  input:(v:string)=>h.input({target:{value:v}}),
  resolve:(i:number,results:any[],ok=true,err?:string)=>calls[i].resolve({ok,status:ok?200:502,json:async()=>({results,error:err})}),
  reject:(i:number)=>calls[i].reject(new Error('fixture error'))};
}
let f=fixture();f.input('Alpha');let a=f.searchOpenMarket();eq(f.calls[0].url,'/api/alerts/asset-discovery/search?q=Alpha');f.input('Beta');f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.error,null);eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.input('Beta');let b=f.searchOpenMarket();f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.searching,true);f.resolve(1,[marketB]);await b;eq(f.state.results,[marketB]);eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.input('Beta');f.reject(0);await a;eq(f.state.error,null);eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.chooseSearchResult('LOCAL');f.resolve(0,[marketA]);await a;eq(f.state.selected,'LOCAL');eq(f.state.query,'LC · Local');eq(f.state.results,[]);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.input('Beta');f.input('Alpha');b=f.searchOpenMarket();f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.searching,true);f.resolve(1,[marketB]);await b;eq(f.state.results,[marketB]);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.latestRef.current.disabled=true;f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.latestRef.current.value.source='ZERO';f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.searching,false);await f.searchOpenMarket();eq(f.calls.length,1);
f=fixture();f.input('Alpha');f.activeSourceRequestRef.current=1;await f.searchOpenMarket();eq(f.calls.length,0);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.mountedRef.current=false;f.marketRequestRef.current++;let before=f.state.updates;f.resolve(0,[marketA]);await a;eq(f.state.updates,before);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();await f.searchOpenMarket();eq(f.calls.length,1);f.resolve(0,[marketA]);await a;eq(f.state.results,[marketA]);f.chooseMarketResult(marketA);eq(f.state.selected,'A.EUR');eq(f.state.results,[]);eq(f.state.revision,1);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.resolve(0,[]);await a;assert.match(f.state.error!,/Yahoo no devolvió/);checks++;eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.resolve(0,[],false,'HTTP prueba');await a;eq(f.state.error,'HTTP prueba');eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.invalidate();f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();let resolveBody!: (v:any)=>void;f.calls[0].resolve({ok:true,status:200,json:()=>new Promise(resolve=>{resolveBody=resolve})});await Promise.resolve();f.input('Beta');resolveBody({results:[marketA]});await a;eq(f.state.results,[]);eq(f.state.searching,false);
f=fixture();f.input('Alpha');a=f.searchOpenMarket();f.activeSourceRequestRef.current=1;f.resolve(0,[marketA]);await a;eq(f.state.results,[]);eq(f.state.searching,false);
f=fixture();f.input('a');await f.searchOpenMarket();eq(f.calls.length,0);
assert.ok(raw.includes('marketRequestRef.current++; activeMarketRequestRef.current=null'));checks++;
assert.ok(raw.includes('[value.source, disabled, loadingCurrent]'));checks++;
console.log('NAV180',checks,'actual market-search handler checks and lifecycle contracts; mock HTTP only');
