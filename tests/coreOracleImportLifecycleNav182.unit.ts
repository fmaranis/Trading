import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const raw=fs.readFileSync(process.env.NAV182_SOURCE||'src/components/CoreOracleResearchPanel.tsx','utf8');
const parsed=ts.createSourceFile('panel.tsx',raw,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const names=['invalidate','cancelImport','cancelHistory','loadFiles','change','calculate'];
const declarations=new Map<string,string>();
let cleanup='';
function visit(node:ts.Node){
 if(ts.isFunctionDeclaration(node)&&node.name&&names.includes(node.name.text))declarations.set(node.name.text,node.getText(parsed));
 if(ts.isVariableDeclaration(node)&&names.includes(node.name.getText(parsed)))declarations.set(node.name.getText(parsed),'const '+node.getText(parsed)+';');
 if(ts.isCallExpression(node)&&node.expression.getText(parsed)==='useEffect'&&node.arguments[0]?.getText(parsed).includes('generation.current'))cleanup=node.arguments[0].getText(parsed);
 ts.forEachChild(node,visit);
}
visit(parsed);assert.ok(cleanup);
const body=names.filter(s=>declarations.has(s)).map(s=>declarations.get(s)).join('\n').replaceAll('import.meta.url','"file:///fixture.js"')+'\nreturn {invalidate,loadFiles,change,calculate,cancelImport:typeof cancelImport==="undefined"?()=>{}:cancelImport,unmount:('+cleanup+')()};';
const code=ts.transpileModule(body,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
function fixture(ready=false){
 const state={dataset:null as any,coverage:null as any,start:'',end:'',capital:'10000',loading:false,busy:false,error:'',result:null as any,updates:0,episodes:null,static:null};
 const generation={current:0},importGeneration={current:0},importingRef={current:false},worker={current:null as any},historyWorker={current:null as any},historyGeneration={current:0};
 const calls:{files:any[],resolve:(v:any)=>void,reject:(e:Error)=>void}[]=[];
 let terminated=0;
 const packages:{resolve:(v:any)=>void,reject:(e:Error)=>void}[]=[];
 const ds=(name:string)=>({series:[{isin:'A',sourceLabel:name}],name});
 const set=(k:keyof typeof state)=>(v:any)=>{(state as any)[k]=v;state.updates++};
 const c={generation,importGeneration,importingRef,worker,historyWorker,historyGeneration,setHistoryKind:()=>{},setBusy:set('busy'),setImporting:set('loading'),setResult:set('result'),setError:set('error'),setFullEpisodes:set('episodes'),setFullError:()=>{},setStaticAllocation:set('static'),setStaticError:()=>{},setDataset:set('dataset'),setCoverage:set('coverage'),setStart:set('start'),setEnd:set('end'),today:()=> '2026-12-30',
 readLocalCorePackageNav129:()=>new Promise((resolve,reject)=>packages.push({resolve,reject})),readCoreOracleCsvFiles:(files:any[])=>new Promise((resolve,reject)=>calls.push({files,resolve,reject})),oracleCatalogue:[1,2],inspectCoreOracleCoverage:(data:any)=>({commonLabels:data.name==='bad'?[]:['2026-01-01','2026-01-02']}),
 dataset:ready?ds('ready'):null,busy:false,window:ready?{exactEndpoints:true}:null,Worker:class{postMessage(){throw Error('worker fault')}terminate(){terminated++}},hold:'20',delay:'3',budget:'4',cost:'10',effort:'0',start:'',end:'',capital:'10000',calendarDays:false,sensitivity:false};
 const h=new Function(...Object.keys(c),code)(...Object.values(c));
 return {state,ds,calls,packages,...h,worker,terminated:()=>terminated,edit:(v:string)=>h.change(set('capital'))(v),resolve:(i:number,name:string)=>calls[i].resolve(ds(name))};
}
let f=fixture();let a=f.loadFiles(['A']);f.edit('20000');f.resolve(0,'A');await a;
eq(f.state.dataset?.name,'A');eq(f.state.capital,'20000');eq(f.state.start,'2026-01-01');eq(f.state.end,'2026-01-02');eq(f.state.loading,false);
f=fixture();a=f.loadFiles(['A']);let b=f.loadFiles(['B']);f.resolve(0,'A');await a;eq(f.state.dataset,null);eq(f.state.loading,true);f.resolve(1,'B');await b;eq(f.state.dataset.name,'B');eq(f.state.loading,false);
f=fixture();a=f.loadFiles(['A']);b=f.loadFiles(['B']);f.calls[0].reject(new Error('old'));await a;eq(f.state.error,'');eq(f.state.loading,true);f.resolve(1,'B');await b;eq(f.state.dataset.name,'B');
f=fixture();a=f.loadFiles(['A']);f.cancelImport();let before=f.state.updates;f.resolve(0,'A');await a;eq(f.state.updates,before);eq(f.state.dataset,null);eq(f.state.loading,false);
f=fixture();a=f.loadFiles(['A']);f.unmount();before=f.state.updates;f.resolve(0,'A');await a;eq(f.state.updates,before);
f=fixture();a=f.loadFiles(['A']);f.calls[0].reject(new Error('file corrupt'));await a;eq(f.state.error,'file corrupt');eq(f.state.loading,false);eq(f.state.dataset,null);
f=fixture();a=f.loadFiles(['A']);f.resolve(0,'bad');await a;assert.match(f.state.error,/No hay dos fechas/);checks++;eq(f.state.loading,false);
f=fixture();a=f.loadFiles(['package'],true);b=f.loadFiles(['B']);f.packages[0].resolve({files:['old'],labels:new Map()});await a;eq(f.calls.length,1);f.resolve(0,'B');await b;eq(f.state.dataset.name,'B');
f=fixture();a=f.loadFiles(['package'],true);f.packages[0].resolve({files:['local'],labels:new Map([['A','evidence label']])});await Promise.resolve();f.resolve(0,'A');await a;eq(f.state.dataset.series[0].sourceLabel,'evidence label');
f=fixture(true);f.calculate();eq(f.state.error,'worker fault');eq(f.state.busy,false);eq(f.worker.current,null);eq(f.terminated(),1);
assert.ok(raw.includes('disabled={importing||!dataset}'));checks++;
assert.ok(raw.includes('Cancelar lectura'));checks++;
console.log('NAV182',checks,'actual extracted import lifecycle checks; mock local file reads, no network');
