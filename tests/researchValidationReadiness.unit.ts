import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import { researchValidationRouter } from '../server/researchValidationRoutes';
const old = { ...process.env };
const realFetch = globalThis.fetch;
let outbound = 0;
globalThis.fetch = async (...args) => { outbound++; throw new Error('UNEXPECTED_OUTBOUND'); };
const app = express();
app.use('/research', researchValidationRouter);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const address = server.address();
assert.ok(address && typeof address !== 'string');
const base = 'http://127.0.0.1:' + address.port + '/research/jobs/';
const f6 = 'phase6-forward-risk-context-stage-a-r2-readiness';
const quick = 'product-surface-closure-v1';
async function req(id:string, run=false) { const r = await realFetch(base+id+(run?'/run':''),{method:run?'POST':'GET'}); return {status:r.status,payload:await r.json()}; }
try {
  process.env.GITHUB_REPLAY_SYNC_TOKEN='isolated-fake-token';
  process.env.FRED_API_KEY='isolated-fake-key';
  process.env.NODE_ENV='production';
  for (const id of [f6,quick]) {
    const g=await req(id);
    assert.equal(g.status,200);
    const p=await req(id,true);
    assert.equal(p.status,403);
    assert.equal(p.payload.error,'RESEARCH_VALIDATION_LOCAL_ONLY');
    assert.equal(g.payload.job.readyToRun,false);
    assert.equal(g.payload.job.blockedReason,p.payload.error);
    assert.equal(g.payload.job.execution,'LOCAL_APP_BACKEND');
  }
  process.env.NODE_ENV='development';
  for (const id of [f6,quick]) {const g=await req(id);assert.equal(g.payload.job.readyToRun,true); assert.equal(g.payload.job.blockedReason,null);}
  delete process.env.FRED_API_KEY;
  const g=await req(f6); const p=await req(f6,true);
  assert.equal(g.payload.job.readyToRun,false); assert.equal(g.payload.job.blockedReason,'FRED_API_KEY_REQUIRED');
  assert.equal(p.status,412); assert.equal(p.payload.error,'FRED_API_KEY_REQUIRED');
  assert.match(p.payload.detail,/FRED_API_KEY/); assert.doesNotMatch(p.payload.detail,/GITHUB_REPLAY_SYNC_TOKEN/);
  delete process.env.GITHUB_REPLAY_SYNC_TOKEN;
  const missing=await req(f6); assert.equal(missing.payload.job.blockedReason,'DURABLE_GITHUB_TOKEN_REQUIRED');
  assert.equal(outbound,0); console.log('Readiness actual HTTP: production GET/POST parity, local readiness and specific prerequisites PASS; zero outbound requests');
} finally { globalThis.fetch=realFetch; for(const key of ['NODE_ENV','GITHUB_REPLAY_SYNC_TOKEN','FRED_API_KEY']) { if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key]; } server.close(); }
