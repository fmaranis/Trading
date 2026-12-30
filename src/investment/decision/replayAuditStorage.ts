/** All participating audit writers share the same origin lock. Compare the
 * exact stored documents again inside the critical section, after any user
 * confirmation and asynchronous calculation. This does not secure old app
 * versions or unrelated localStorage writers that ignore the lock. */
export const REPLAY_AUDIT_STORAGE_KEY='historical_progressive_audit_v3';
export const REPLAY_AUDIT_LEGACY_KEY='historical_progressive_audit_v2';
export const REPLAY_AUDIT_STORAGE_COMMITTED_EVENT='custodia:historical-audit-storage-committed';
export const REPLAY_AUDIT_STORAGE_CHANGED='La prueba guardada cambió en otra pestaña o importación. No se ha sustituido. Recarga para ver la prueba actual.';
export type ReplayStorageSnapshot={current:string|null;legacy:string|null};
export function replayStorageSnapshot():ReplayStorageSnapshot {
  return {current:localStorage.getItem(REPLAY_AUDIT_STORAGE_KEY),legacy:localStorage.getItem(REPLAY_AUDIT_LEGACY_KEY)};
}
export function sameReplayStorage(a:ReplayStorageSnapshot,b:ReplayStorageSnapshot):boolean {
  return a.current===b.current&&a.legacy===b.legacy;
}
export async function writeReplayStorage(expected:ReplayStorageSnapshot,next:string|null,removeLegacy=false,canCommit:()=>boolean=()=>true):Promise<{snapshot:ReplayStorageSnapshot;memoryOnly:boolean}> {
  if(!navigator.locks?.request) throw Error('Este navegador no permite proteger las escrituras simultáneas. Conserva/exporta la prueba y utiliza un navegador compatible.');
  const committed=await navigator.locks.request('custodia-historical-audit-storage-v1',()=>{
    if(!canCommit())throw Error('El tramo se canceló antes de guardarse.');
    if(!sameReplayStorage(expected,replayStorageSnapshot()))throw Error(REPLAY_AUDIT_STORAGE_CHANGED);
    let memoryOnly=false;
    if(next===null)localStorage.removeItem(REPLAY_AUDIT_STORAGE_KEY);
    else try{localStorage.setItem(REPLAY_AUDIT_STORAGE_KEY,next)}
    catch(e){
      if(!(e instanceof DOMException&&e.name==='QuotaExceededError')||localStorage.getItem(REPLAY_AUDIT_STORAGE_KEY)!==next)throw e;
      memoryOnly=true;
    }
    if(removeLegacy&&!memoryOnly)localStorage.removeItem(REPLAY_AUDIT_LEGACY_KEY);
    return {snapshot:replayStorageSnapshot(),memoryOnly};
  });
  // Notification only: readers must reload the committed storage, never trust
  // a worker/broadcast payload preceding the acceptance transaction.
  if(typeof window!=='undefined'&&typeof window.dispatchEvent==='function')window.dispatchEvent(new Event(REPLAY_AUDIT_STORAGE_COMMITTED_EVENT));
  return committed;
}
