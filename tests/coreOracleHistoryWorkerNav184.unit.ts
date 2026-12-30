import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Worker as NodeWorker} from 'node:worker_threads';
import {fileURLToPath} from 'node:url';
import {buildSync} from 'esbuild';
import ts from 'typescript';
import {inspectFullCoreGlobalEpisodesNav130,inspectStaticCoreAllocationNav137,oracleCatalogue,ORACLE_RESEARCH_FORMAT} from '../src/investment/research/coreOracleResearch';
const raw=fs.readFileSync(process.env.NAV184_SOURCE||'src/components/CoreOracleResearchPanel.tsx','utf8');
const parsed=ts.createSourceFile('panel.tsx',raw,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const names=['cancelHistory','analyzeHistory','invalidate','loadFiles'];
const declarations=new Map<string,string>();
let cleanup='';
function visit(node:ts.Node){
 if(ts.isFunctionDeclaration(node)&&node.name&&names.includes(node.name.text))declarations.set(node.name.text,node.getText(parsed));
 if(ts.isCallExpression(node)&&node.expression.getText(parsed)==='useEffect'&&node.arguments[0]?.getText(parsed).includes('generation.current'))cleanup=node.arguments[0].getText(parsed);
 ts.forEachChild(node,visit);
}
visit(parsed);assert.equal(declarations.size,names.length,'Both full research actions need a cancellable dedicated worker');assert.ok(cleanup);
const body=names.map(s=>declarations.get(s)).join('\n').replaceAll('import.meta.url','"file:///fixture.js"')+'\nreturn {cancelHistory,analyzeHistory,invalidate,loadFiles,unmount:('+cleanup+')()};';
const code=ts.transpileModule(body,{compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
function fixture(mode:'ok'|'throw'|'construct'='ok',ready=true){
 const state={kind:null as string|null,full:null as unknown,static:null as unknown,fullError:'',staticError:'',ticks:0,busy:false,result:null,error:'',loading:false};
 const workers:any[]=[];let stops=0;
 const set=(k:keyof typeof state)=>(v:any)=>{(state as any)[k]=v;state.ticks++};
 class Worker{
   onmessage:any;onerror:any;onmessageerror:any;request:any;terminated=false;
   constructor(){if(mode==='construct')throw Error('construct fault');workers.push(this);}
   postMessage(v:any){if(mode==='throw')throw Error('post fault');this.request=v;}
   terminate(){this.terminated=true;stops++;}
 }
 const historyWorker={current:null as any},historyGeneration={current:0},worker={current:null as any},generation={current:0},importGeneration={current:0},importingRef={current:false};
 const dataset=ready?{name:'fixture'}:null;
 const c={historyWorker,historyGeneration,worker,generation,importGeneration,importingRef,Worker,dataset,busy:false,today:()=> '2026-12-30',
 setHistoryKind:set('kind'),setFullEpisodes:set('full'),setStaticAllocation:set('static'),setFullError:set('fullError'),setStaticError:set('staticError'),
 setBusy:set('busy'),setResult:set('result'),setError:set('error'),setImporting:set('loading'),setDataset:()=>{},setCoverage:()=>{},setStart:()=>{},setEnd:()=>{},
 readCoreOracleCsvFiles:()=>new Promise(()=>{})};
 const h=new Function(...Object.keys(c),code)(...Object.values(c));
 return {state,workers,historyWorker,stops:()=>stops,...h,send:(i:number,v:any)=>workers[i].onmessage({data:v})};
}
let f=fixture();f.analyzeHistory('FULL_EPISODES');eq(f.state.kind,'FULL_EPISODES');eq(f.workers.length,1);eq(f.workers[0].request,{kind:'FULL_EPISODES',dataset:{name:'fixture'},asOf:'2026-12-30'});f.analyzeHistory('STATIC_ALLOCATION');eq(f.workers.length,1);
f.invalidate();eq(f.state.kind,'FULL_EPISODES');eq(f.workers[0].terminated,false);f.send(0,{ok:true,kind:'FULL_EPISODES',result:{rows:5}});eq(f.state.full,{rows:5});eq(f.state.kind,null);eq(f.historyWorker.current,null);
f.analyzeHistory('STATIC_ALLOCATION');f.send(1,{ok:true,kind:'STATIC_ALLOCATION',result:{rows:3}});eq(f.state.static,{rows:3});eq(f.state.full,{rows:5});
f=fixture();f.analyzeHistory('FULL_EPISODES');f.cancelHistory();let before=f.state.ticks;f.send(0,{ok:true,kind:'FULL_EPISODES',result:{old:true}});eq(f.state.ticks,before);eq(f.state.full,null);eq(f.workers[0].terminated,true);
f.analyzeHistory('STATIC_ALLOCATION');f.send(0,{ok:false,kind:'FULL_EPISODES',error:'old'});eq(f.state.kind,'STATIC_ALLOCATION');eq(f.state.fullError,'');f.send(1,{ok:true,kind:'STATIC_ALLOCATION',result:{new:true}});eq(f.state.static,{new:true});
f=fixture();f.analyzeHistory('FULL_EPISODES');void f.loadFiles(['new']);before=f.state.ticks;f.send(0,{ok:true,kind:'FULL_EPISODES',result:{old:true}});eq(f.state.ticks,before);eq(f.state.kind,null);eq(f.state.full,null);eq(f.workers[0].terminated,true);
f=fixture();f.analyzeHistory('FULL_EPISODES');f.unmount();before=f.state.ticks;f.send(0,{ok:true,kind:'FULL_EPISODES',result:{old:true}});eq(f.state.ticks,before);eq(f.workers[0].terminated,true);
f=fixture();f.analyzeHistory('FULL_EPISODES');f.send(0,{ok:true,kind:'STATIC_ALLOCATION',result:{}});eq(f.state.fullError,'Respuesta incompatible del análisis histórico');eq(f.state.full,null);
f=fixture();f.analyzeHistory('STATIC_ALLOCATION');f.send(0,{ok:false,kind:'STATIC_ALLOCATION',error:'invalido'});eq(f.state.staticError,'invalido');eq(f.state.kind,null);
f=fixture();f.analyzeHistory('FULL_EPISODES');f.workers[0].onmessageerror();eq(f.state.fullError,'No se pudo leer el resultado local');eq(f.state.kind,null);
f=fixture('throw');f.analyzeHistory('FULL_EPISODES');eq(f.state.fullError,'post fault');eq(f.state.kind,null);eq(f.historyWorker.current,null);eq(f.stops(),1);
f=fixture('construct');f.analyzeHistory('STATIC_ALLOCATION');eq(f.state.staticError,'construct fault');eq(f.state.kind,null);
f=fixture('ok',false);f.analyzeHistory('FULL_EPISODES');eq(f.workers.length,0);
assert.ok(raw.includes("onClick={()=>analyzeHistory('FULL_EPISODES')}")&&raw.includes("onClick={()=>analyzeHistory('STATIC_ALLOCATION')}"));checks++;
assert.ok(raw.includes('Cancelar análisis histórico'));checks++;
// Execute actual worker with synthetic dataset and compare exact outputs to the original pure functions.
const dates=Array.from({length:1689},(_,i)=>new Date(Date.UTC(2019,0,i+1)).toISOString().slice(0,10));
const data={format:ORACLE_RESEARCH_FORMAT,series:oracleCatalogue.map((f,k)=>({isin:f.isin,currency:'EUR',sourceLabel:'synthetic',sourceSha256:String(k).repeat(64),observations:dates.map((date,i)=>({date,nav:String((20000+i*5+((i%(160+k*4))<(80+k*2)?(i%(160+k*4))*80:(160+k*4-i%(160+k*4))*80)+k*1200)/100)}))}))};
const scope:any={postMessage:(v:any)=>{scope.output=v;}};
(globalThis as any).self=scope;await import('../src/workers/coreOracleHistoryResearch.worker');
const asOf=dates.at(-1)!;
scope.onmessage({data:{kind:'FULL_EPISODES',dataset:data,asOf}});eq(scope.output,{ok:true,kind:'FULL_EPISODES',result:inspectFullCoreGlobalEpisodesNav130(data,asOf)});
scope.onmessage({data:{kind:'STATIC_ALLOCATION',dataset:data,asOf}});eq(scope.output,{ok:true,kind:'STATIC_ALLOCATION',result:inspectStaticCoreAllocationNav137(data,asOf)});
scope.onmessage({data:{kind:'FULL_EPISODES',dataset:{invalid:true},asOf}});eq(scope.output.ok,false);eq(scope.output.kind,'FULL_EPISODES');
scope.onmessage({data:{kind:'STATIC_ALLOCATION',dataset:{invalid:true},asOf}});eq(scope.output.ok,false);eq(scope.output.kind,'STATIC_ALLOCATION');
// A genuine second thread: the next main-thread timer must fire while the 1689-date analysis runs.
const threadBundle=buildSync({entryPoints:[fileURLToPath(new URL('../src/workers/coreOracleHistoryResearch.worker.ts',import.meta.url))],bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text;
const thread=new NodeWorker(`const {parentPort}=require('node:worker_threads');
globalThis.self={postMessage:v=>parentPort.postMessage(v)};
${threadBundle}
parentPort.on('message',data=>self.onmessage({data}));parentPort.postMessage('ready');`,{eval:true,execArgv:[]});
try {
 const next=()=>new Promise<any>((resolve,reject)=>{thread.once('message',resolve);thread.once('error',reject);});
 eq(await next(),'ready');
 let replied=false;const pending=next().then(v=>{replied=true;return v;});let ticked=false;const tick=new Promise<void>(resolve=>setTimeout(()=>{ticked=true;resolve()},0));
 thread.postMessage({kind:'FULL_EPISODES',dataset:data,asOf});await tick;eq(ticked,true);eq(replied,false);
 const actual=await pending;eq(actual,{ok:true,kind:'FULL_EPISODES',result:inspectFullCoreGlobalEpisodesNav130(data,asOf)});
}finally{await thread.terminate();}
console.log('NAV184',checks,'checks PASS; original functions exactly equal actual worker output, stale result/duplicate/cancellation/import/unmount validated');
