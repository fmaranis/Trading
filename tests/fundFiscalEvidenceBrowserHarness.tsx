/** Synthetic standalone browser harness, never imported by the application. */
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {FundMarketDataCard} from '../src/components/FundMarketDataCard';
import {FundMarketDataService} from '../src/investment/data/marketData/fundMarketData';
import type {FundPosition} from '../src/investment/decision/fundPortfolio';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const base:FundPosition={id:'synthetic',isin:'IE00B03HD191',name:'Synthetic',category:'OTHER',investedEur:1500,acquisitionDate:'2026-01-03',units:15.375,broker:'MyInvestor',transferable:true,fiscalBasisReviewRequired:true};
let quoteCalls=0,changes=0,checks=0;
FundMarketDataService.history=async isin=>{quoteCalls++;return {provider:'eodhd',isin,symbol:'SYNTHETIC',currency:'EUR',points:[],latestDate:null,latestNav:null,fetchedAt:'2026-12-24T00:00:00Z',cached:false}};
const root=createRoot(document.getElementById('root')!);
const display=(fund:FundPosition)=>act(async()=>{root.render(<FundMarketDataCard fund={fund} onChange={()=>changes++} onRemove={()=>changes++} onMarketValue={()=>{}}/>);});
function check(ok:boolean,label:string){if(!ok)throw new Error(label);checks++;}
function field(label:string):HTMLInputElement|HTMLTextAreaElement{
  const area=[...document.querySelectorAll('label')].find(x=>x.textContent?.startsWith(label));
  if(!area)throw Error('missing label '+label);
  const el=area.querySelector('input,textarea') as HTMLInputElement|HTMLTextAreaElement;
  if(!el)throw Error('missing input '+label);return el;
}
async function set(el:HTMLInputElement|HTMLTextAreaElement,value:string){
 const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
 await act(async()=>{Object.getOwnPropertyDescriptor(proto,'value')!.set!.call(el,value);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));});
}
async function click(label:string){const b=[...document.querySelectorAll('button')].find(x=>x.textContent===label);if(!b)throw Error('missing button '+label);await act(async()=>b.click());}
const status=()=>[...document.querySelectorAll('[role=status]')].map(e=>e.textContent).join(' ');
const confirm=()=>act(async()=>{(field('He transcrito') as HTMLInputElement).click();});
async function run(){
 await display(base);
 const summary=[...document.querySelectorAll('summary')].find(e=>e.textContent?.includes('Comprobar lotes fiscales'));
 check(!!summary,'exact card contains local preview');
 await act(async()=>{summary?.click()});
 const initialCalls=quoteCalls;
 await set(field('ISIN del justificante'),base.isin);
 await set(field('Fecha del justificante'),'2026-12-24');
 await set(field('Broker del justificante'),'MyInvestor');
 await set(field('Lotes:'),'f1;2022-01-03;10,125;1000,00\nf2;2023-02-01;5,250;550,00');
 await confirm();await click('Comprobar cantidades');
 check(status().includes('Las participaciones cuadran'), 'matched status after user check');
 check(status().includes('1550 €'), 'exact total cost shown');
 check(status().includes('ni se incorpora al motor'), 'non-authority explicitly shown');
 check(quoteCalls===initialCalls&&changes===0,'no quote requests or fund mutations from local inputs');
 await set(field('Lotes:'),'f1;2022-01-03;10,125;1000,00');
 check(!status().includes('1550 €'),'editing invalidates previous result');
 check(!(field('He transcrito') as HTMLInputElement).checked,'changing evidence resets confirmation');
 await confirm();await click('Comprobar cantidades');
 check(status().includes('no suman exactamente')&&!status().includes('Coste fiscal total transcrito'),'mismatch fails closed');
 await click('Borrar datos transcritos');
 check(field('ISIN del justificante').value===''&&field('Lotes:').value==='','clear all local draft fields');
 await set(field('ISIN del justificante'),base.isin);
 await display({...base,isin:'IE00B5456744'});
 check(field('ISIN del justificante').value===''&&field('Lotes:').value==='','position identity change discards draft');
 await display({...base,fiscalBasisReviewRequired:undefined});
 check(!document.body.textContent?.includes('Comprobar lotes fiscales del justificante'),'unflagged position has no lot preview');
 check(changes===0,'no fund mutation anywhere');
 const message='BROWSER_PASS '+checks+' assertions';
 document.getElementById('out')!.textContent=message;
 await fetch('/result',{method:'POST',body:message});
}
run().catch(async e=>{const message='BROWSER_FAIL '+String(e?.stack||e);document.getElementById('out')!.textContent=message;await fetch('/result',{method:'POST',body:message});});
