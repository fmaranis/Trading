/** Synthetic standalone harness, never imported by application. */
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {FundMarketDataCard} from '../src/components/FundMarketDataCard';
import {FundMarketDataService,type FundMarketDataResult} from '../src/investment/data/marketData/fundMarketData';
import type {FundPosition} from '../src/investment/decision/fundPortfolio';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const base:FundPosition={id:'synthetic',isin:'IE00B03HD191',name:'Synthetic',category:'OTHER',investedEur:1000,acquisitionDate:'2026-01-03',units:10,broker:'SYNTHETIC',transferable:true,currentValueEur:1000};
const B='IE00B5456744';
type Req={isin:string,resolve:(x:FundMarketDataResult)=>void,reject:(e:Error)=>void};
const pending:Req[]=[];let checks=0;let received:Array<number|null>=[];
FundMarketDataService.history=isin=>new Promise((resolve,reject)=>pending.push({isin,resolve,reject}));
const root=createRoot(document.getElementById('root')!);
const display=(fund:FundPosition)=>act(async()=>{root.render(<FundMarketDataCard fund={fund} onChange={()=>{}} onRemove={()=>{}} onMarketValue={v=>received.push(v)}/>);});
function check(ok:boolean,label:string){if(!ok)throw Error(label);checks++;}
function reply(r:Req,nav:number,isin=r.isin,currency='EUR'){
 return act(async()=>r.resolve({provider:'yahoo_finance_fund_alias',currencyEvidence:'PROVIDER_METADATA',isin,symbol:'SYNTH-'+isin,currency,points:[{date:'2026-01-03',nav}],latestDate:'2026-12-24',latestNav:nav,fetchedAt:'2026-12-24T00:00:00Z',cached:false}));
}
const body=()=>document.getElementById('root')!.textContent??'';
const last=()=>received.at(-1);
async function refresh(){const b=[...document.querySelectorAll('button')].find(x=>x.textContent==='Actualizar');if(!b)throw Error('missing refresh');await act(async()=>b.click());}
async function run(){
 await display(base);check(pending.length===1,'first request');
 await display({...base,isin:B});check(pending.length===2,'second request same mount');
 await reply(pending[1],200);check(body().includes('200.0000 €')&&last()===2000,'B quote rendered');
  check(body().includes('alias de búsqueda sin ISIN acreditado')&&body().includes('valoración provisional')&&!body().includes('fondo verificado'),'unproven alias is visible as provisional, not verified');
 await reply(pending[0],100);check(body().includes('200.0000 €')&&last()===2000&&!body().includes('100.0000 €'),'late A cannot overwrite B');
 await display({...base,isin:base.isin});check(!body().includes('200.0000 €')&&last()===null,'changing ISIN clears previous valuation before response');
 await display({...base,isin:B});await reply(pending[3],210);await act(async()=>pending[2].reject(Error('STALE A ERROR')));
 check(body().includes('210.0000 €')&&last()===2100&&!body().includes('STALE A ERROR'),'late rejection cannot clear valid B');
 await refresh();check(pending.length===5&&last()===null,'refresh invalidates old quote');
 await reply(pending[4],333,base.isin);check(last()===null&&!body().includes('333.0000 €'),'wrong response identity rejected');
 await refresh();await reply(pending[5],99,B,'USD');check(last()===null&&!body().includes('99.0000 €')&&body().includes('99.0000 · USD (sin valorar en EUR)'),'wrong currency rejected');
 await refresh();await reply(pending[6],220);check(last()===2200,'EUR refresh succeeds');
 await display({...base,isin:B,units:5});check(last()===1100&&pending.length===7,'same ISIN change in units revalues without request');
 await refresh();await act(async()=>pending[7].resolve({provider:'eodhd',isin:B,symbol:B+'.EUFUND',currency:'EUR',points:[{date:'2026-01-03',nav:77}],latestDate:'2026-12-24',latestNav:77,fetchedAt:'synthetic',cached:false}));
 check(last()===null&&!body().includes('77.0000 €')&&body().includes('77.0000 · divisa no confirmada (sin valorar en EUR)'),'legacy EUR fallback cannot value holding');
 await refresh();await act(async()=>pending[8].resolve({provider:'yahoo_finance_fund_alias',isin:B,symbol:'SYNTH',currency:'EUR',currencyEvidence:'UNVERIFIED',points:[{date:'2026-01-03',nav:88}],latestDate:'2026-12-24',latestNav:88,fetchedAt:'synthetic',cached:false}));
 check(last()===null&&!body().includes('88.0000 €')&&body().includes('88.0000 · divisa no confirmada (sin valorar en EUR)'),'Yahoo fallback cannot value holding');
  await display(base);
  await act(async()=>pending[9].resolve({provider:'yahoo_finance_fund_alias',isin:base.isin,symbol:'0P00000WLG.F',currency:'EUR',currencyEvidence:'PROVIDER_METADATA',aliasIdentityEvidence:'CURATED',points:[{date:'2026-01-03',nav:111}],latestDate:'2026-12-24',latestNav:111,fetchedAt:'synthetic',cached:false}));
  check(last()===1110&&body().includes('identidad del alias acreditada')&&body().includes('valoración REAL disponible'),'curated alias is not downgraded');
  await display({...base,isin:B});
  await act(async()=>pending[10].resolve({provider:'yahoo_finance_fund_alias',isin:B,symbol:'0P00000WLG.F',currency:'EUR',currencyEvidence:'PROVIDER_METADATA',aliasIdentityEvidence:'CURATED',points:[{date:'2026-01-03',nav:555}],latestDate:'2026-12-24',latestNav:555,fetchedAt:'synthetic',cached:false}));
  check(last()===null&&!body().includes('555.0000')&&body().includes('contradice el ISIN'),'contradictory alias cannot emit or display a wrong NAV even through mocked service');
  await refresh();await act(async()=>root.unmount());const count=received.length;
  await reply(pending[11],1000);check(received.length===count,'unmounted response cannot emit');
 const message='BROWSER_PASS '+checks+' assertions';document.getElementById('out')!.textContent=message;await fetch('/result',{method:'POST',body:message});
}
run().catch(async e=>{const message='BROWSER_FAIL '+String(e?.stack||e);document.getElementById('out')!.textContent=message;await fetch('/result',{method:'POST',body:message});});
