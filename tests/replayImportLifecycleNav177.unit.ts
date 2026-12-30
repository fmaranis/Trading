import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {REPLAY_AUDIT_STORAGE_KEY as key,REPLAY_AUDIT_LEGACY_KEY as legacy,replayStorageSnapshot,sameReplayStorage,writeReplayStorage,REPLAY_AUDIT_STORAGE_CHANGED} from '../src/investment/decision/replayAuditStorage';
const source=fs.readFileSync('src/components/HistoricalAuditJsonControls.tsx','utf8');
const parsed=ts.createSourceFile('controls.tsx',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
let fn:ts.VariableDeclaration|undefined;function locate(node:ts.Node){if(ts.isVariableDeclaration(node)&&node.name.getText(parsed)==='importFile')fn=node;ts.forEachChild(node,locate)}locate(parsed);assert.ok(fn);
const code=ts.transpileModule('const '+fn.getText(parsed)+'; return importFile;', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
const store=new Map<string,string>();let release:()=>void=()=>{},lockWait=Promise.resolve();let confirmAnswer=true,confirms=0,notices=0;
const storage={getItem:(k:string)=>store.get(k)??null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)};
Object.assign(globalThis,{localStorage:storage,window:{confirm:()=>{confirms++;return confirmAnswer},dispatchEvent:()=>true}});
Object.defineProperty(globalThis,'navigator',{value:{locks:{request:async(_name:string,cb:()=>unknown)=>{await lockWait;return cb()}}},configurable:true});
const importGeneration={current:0},importAlive={current:true};
const messages:(string|null)[]=[],errors:(string|null)[]=[];const fileRef={current:{value:'selection'}};
const values={setError:(x:string|null)=>errors.push(x),setMessage:(x:string|null)=>messages.push(x),normalizeSession:(x:unknown)=>x,unwrapImport:(x:unknown)=>x,
 replayAuditHasExternalFlows:()=>false,REPLAY_AUDIT_FLOW_UNSUPPORTED:'unsupported',replayStorageSnapshot,sameReplayStorage,REPLAY_AUDIT_STORAGE_CHANGED,writeReplayStorage,
 syncAuditExtensions:()=>{},hasCurrentReplayAuditValuation:()=>true,onImported:()=>{notices++},fileRef,importGeneration,importAlive};
const runner=new Function(...Object.keys(values),code)(...Object.values(values)) as (f:File|null)=>Promise<void>;
function session(id:string){return JSON.stringify({id,checkpoints:[],executions:[],path:[]})}
function slow(id:string){let finish:()=>void=()=>{};const promise=new Promise<string>(resolve=>{finish=()=>resolve(session(id))});return {file:{name:'audit.json',text:()=>promise} as File,finish};}
const immediate=(id:string)=>({name:'audit.json',text:async()=>session(id)} as File);
function clean(){store.clear();confirmedReset();importGeneration.current++;importAlive.current=true;errors.length=0;messages.length=0;fileRef.current.value='selection';lockWait=Promise.resolve();}
function confirmedReset(){confirmAnswer=true;confirms=0;notices=0}
let checks=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++};
clean();const old=slow('old');const pending=runner(old.file);await runner(immediate('new'));old.finish();await pending;eq(store.get(key),session('new'));eq(notices,1);eq(confirms,0);
clean();store.set(key,session('initial'));const ext=slow('stale');const reading=runner(ext.file);store.set(key,session('other-tab'));ext.finish();await reading;eq(store.get(key),session('other-tab'));eq(notices,0);eq(confirms,0);assert.ok(errors.some(e=>e?.includes('otra pestaña')));checks++;
clean();const closing=slow('closed');const closed=runner(closing.file);importAlive.current=false;importGeneration.current++;closing.finish();await closed;eq(store.get(key),undefined);eq(notices,0);
clean();lockWait=new Promise<void>(r=>release=r);const waiter=runner(immediate('lock-pending'));await Promise.resolve();await Promise.resolve();importAlive.current=false;importGeneration.current++;release();await waiter;eq(store.get(key),undefined);eq(notices,0);
clean();store.set(legacy,'v2');confirmAnswer=false;await runner(immediate('cancel'));eq(store.get(legacy),'v2');eq(store.get(key),undefined);eq(confirms,1);eq(notices,0);
clean();store.set(legacy,'v2');await runner(immediate('approved'));eq(store.get(key),session('approved'));eq(store.get(legacy),undefined);eq(confirms,1);eq(notices,1);
console.log('NAV177',checks,'import lifecycle checks, actual handler and actual storage CAS, no network');
