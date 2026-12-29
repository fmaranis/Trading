const REPLAY_STORAGE_KEY = 'historical_progressive_audit_v3';
let memoryOnly: { base: string | null; value: string } | null = null;
let installed = false;

/** Retain a quota-exhausted checkpoint in this page only. A durable value
 * written by another tab must always take precedence over a stale fallback.
 * No publication here. */
export function installReplaySessionStorageFallback(): void {
  if (installed || typeof window === 'undefined' || typeof Storage === 'undefined') return;
  installed = true;
  const proto = Storage.prototype;
  const nativeSet = proto.setItem, nativeGet = proto.getItem, nativeRemove = proto.removeItem;
  proto.setItem = function patchedSetItem(key: string, value: string): void {
    if (this !== window.localStorage || key !== REPLAY_STORAGE_KEY) { nativeSet.call(this,key,value); return; }
    const base = nativeGet.call(this,key);
    try { nativeSet.call(this,key,value); memoryOnly = null; }
    catch (e) {
      if (e instanceof DOMException && e.name === 'QuotaExceededError') memoryOnly = {base,value:String(value)};
      throw e;
    }
  };
  proto.getItem = function patchedGetItem(key: string): string | null {
    const durable = nativeGet.call(this,key);
    if (this !== window.localStorage || key !== REPLAY_STORAGE_KEY || !memoryOnly) return durable;
    if (durable !== memoryOnly.base) { memoryOnly = null; return durable; }
    return memoryOnly.value;
  };
  proto.removeItem = function patchedRemoveItem(key: string): void {
    nativeRemove.call(this,key);
    if (this === window.localStorage && key === REPLAY_STORAGE_KEY) memoryOnly = null;
  };
  window.addEventListener('storage', (event) => {
    if (event.storageArea === window.localStorage && (event.key === null || event.key === REPLAY_STORAGE_KEY)) {
      // Ignore a delayed event only if the underlying durable content is
      // still exactly the captured base. A newer durable value wins.
      if (memoryOnly && nativeGet.call(window.localStorage,REPLAY_STORAGE_KEY) !== memoryOnly.base) memoryOnly = null;
    }
  });
}
