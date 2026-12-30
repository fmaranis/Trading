import assert from 'node:assert/strict';
import {installReplaySessionStorageFallback} from '../src/replaySessionStorageFallback';
import {replayStorageSnapshot as snap,writeReplayStorage as write,sameReplayStorage,REPLAY_AUDIT_STORAGE_KEY as key,REPLAY_AUDIT_LEGACY_KEY as legacy,REPLAY_AUDIT_STORAGE_COMMITTED_EVENT as committedEvent} from '../src/investment/decision/replayAuditStorage';
const durable=new Map<string,string>();let quota=false;
class MockStorage{
 getItem(k:string){return durable.get(k)??null}
 setItem(k:string,v:string){if(quota&&k===key)throw new DOMException('test quota','QuotaExceededError');durable.set(k,v)}
 removeItem(k:string){durable.delete(k)}
}
const notifications:{type:string;current:string|null}[]=[];
const storage=new MockStorage(), listeners:((e:unknown)=>void)[]=[];
Object.assign(globalThis,{Storage:MockStorage,localStorage:storage,window:{localStorage:storage,addEventListener:(_name:string,fn:(e:unknown)=>void)=>listeners.push(fn),dispatchEvent:(e:Event)=>{notifications.push({type:e.type,current:storage.getItem(key)});return true}}});
let queue=Promise.resolve();let locks=0;
const nav={locks:{request:(_n:string,fn:()=>unknown)=>{locks++;const job=queue.then(fn);queue=job.then(()=>undefined,()=>undefined);return job}}};
Object.defineProperty(globalThis,'navigator',{value:nav,configurable:true});
installReplaySessionStorageFallback();
let n=0;const eq=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);n++};
eq(snap(),{current:null,legacy:null});durable.set(legacy,'v2 data');
const start=snap(),a=write(start,'versioned first'),b=write(start,'stale second');eq((await a).memoryOnly,false);await assert.rejects(b,/otra pestaña/);n++;eq(snap(),{current:'versioned first',legacy:'v2 data'});
const prior=snap();await assert.rejects(write(prior,'cancelled',false,()=>false),/canceló/);n++;eq(snap(),prior);
quota=true;const m=await write(prior,'memory-only',true);eq(m.memoryOnly,true);eq(m.snapshot,{current:'memory-only',legacy:'v2 data'});eq(durable.get(key),'versioned first');eq(durable.get(legacy),'v2 data');
durable.set(key,'external update');eq(snap().current,'external update');await assert.rejects(write(m.snapshot,'stale memory'),/otra pestaña/);n++;eq(durable.get(key),'external update');
quota=false;const s=snap();const saved=await write(s,'new accepted',true);eq(saved.memoryOnly,false);eq(snap(),{current:'new accepted',legacy:null});
eq(sameReplayStorage(snap(),saved.snapshot),true);eq(sameReplayStorage(snap(),s),false);
const stale=snap();durable.set(key,'changed before reset');await assert.rejects(write(stale,null,true),/otra pestaña/);n++;eq(snap().current,'changed before reset');await write(snap(),null,true);eq(snap(),{current:null,legacy:null});
Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});await assert.rejects(write(snap(),'no lock'),/navegador/);n++;eq(snap().current,null);assert(locks>=8);n++;
eq(notifications,[{type:committedEvent,current:'versioned first'},{type:committedEvent,current:'memory-only'},{type:committedEvent,current:'new accepted'},{type:committedEvent,current:null}]);
console.log('NAV113 storage',n,'checks PASS; participating writers serialized, quota fallback never hides new durable contents');
