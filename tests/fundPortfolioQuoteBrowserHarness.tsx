/** Synthetic parent/card integration with no real network or writes. */
import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {UserPortfolioPanel} from '../src/components/UserPortfolioPanel';
import {UserPortfolioService,PortfolioExecutionHistoryService,PortfolioCashFlowHistoryService,type FundPosition,type UserPortfolioState,type AssetUniverseScanResult,type PortfolioDecisionResult,type PortfolioPositionHealthResult} from '../src/investment/decision';
import {FundMarketDataService,type FundMarketDataResult} from '../src/investment/data/marketData/fundMarketData';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT=true;
const A='IE00B03HD191',B='IE00B5456744';
const base:FundPosition={id:'synthetic',isin:A,name:'Synthetic',category:'OTHER',investedEur:1000,acquisitionDate:'2026-01-03',units:10,broker:'SYNTHETIC',transferable:true,currentValueEur:1000};
let saved={cashEur:0,holdings:[],funds:[base],stagedCapitalPlan:{availableEur:0,horizonMonths:12,preferredMode:'MONTHLY'},portfolioDataVersion:1,updatedAt:'2026-12-24T00:00:00Z'} as UserPortfolioState;
let saves=0,checks=0;
UserPortfolioService.load=()=>saved;UserPortfolioService.subscribe=()=>()=>{};
UserPortfolioService.save=input=>{saves++;saved={...saved,...input,updatedAt:'2026-12-26T00:00:00Z'};return saved};
PortfolioExecutionHistoryService.load=()=>[];PortfolioCashFlowHistoryService.load=()=>[];
const pending:Array<{isin:string,resolve:(x:FundMarketDataResult)=>void}>=[];
FundMarketDataService.history=isin=>new Promise(resolve=>pending.push({isin,resolve}));
const health={generatedAt:'2026-12-24T00:00:00Z',positions:[],warnings:[],byKey:{synthetic:{key:'synthetic',tickerOrIsin:A,action:'HOLD',reason:'HEALTH-A-SYNTH',currency:'EUR',currentUnitPrice:100,currentValueEur:9999}}} as unknown as PortfolioPositionHealthResult;
const scan={candidates:[],acceptedDataset:{assets:[]}} as unknown as AssetUniverseScanResult;
const decision={exposures:[],warnings:[],recommendedNewInvestmentEur:0,residualPlannedCashEur:0} as unknown as PortfolioDecisionResult;
const root=createRoot(document.getElementById('root')!);
function check(ok:boolean,label:string){if(!ok)throw Error(label);checks++}
const text=()=>document.getElementById('root')!.textContent??'';
const total=()=>[...document.querySelectorAll('div')].find(x=>x.textContent==='Valor de mercado invertido')?.parentElement?.textContent??'';
async function change(input:HTMLInputElement,value:string){await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));});}
async function settle(isin:string,nav:number){await act(async()=>{for(const r of pending.filter(r=>r.isin===isin))r.resolve({provider:'yahoo_finance_fund_alias',currencyEvidence:'PROVIDER_METADATA',isin,symbol:'SYNTH',currency:'EUR',points:[{date:'2026-01-03',nav}],latestDate:'2026-12-24',latestNav:nav,fetchedAt:'2026-12-24T00:00:00Z',cached:false});});}
async function run(){
 await act(async()=>root.render(<UserPortfolioPanel scan={scan} portfolioDecision={decision} positionHealth={health}/>));
 check(total().includes('≥ 0.00 €')&&!total().includes('9999')&&text().includes('Valor registrado 1000.00 € (no confirmado a mercado)')&&text().includes('La señal del motor no acredita una valoración actual en EUR.'),'legacy health and recorded amount not silently confirmed');
 const input=document.querySelector('input[placeholder=ISIN]') as HTMLInputElement;
 check(!!input,'ISIN field present');await change(input,B);
 check(total().includes('≥ 0.00 €')&&text().includes('sin valoración REAL actual'),'edit ISIN invalidates old quote and registered value');
 check(!text().includes('HEALTH-A-SYNTH'),'stale health reason hidden');
 check(saves===0,'draft did not write');
 await settle(B,200);check(total().includes('2000.00 €'),'new quote aggregate');
 check(total().includes('≈ 2000.00 €'),'unverified alias aggregate must be marked approximate');
 check(text().includes('1 fondo(s) con valoración provisional o participaciones estimadas')&&text().includes('provisional · identidad pendiente'),'aggregate and position identify provisional evidence');
 const add=[...document.querySelectorAll('button')].find(x=>x.textContent?.trim()==='Fondo')!;await act(async()=>add.click());
 check(total().includes('≈ 2000.00 € (parcial)')&&!total().includes('≥ 2000.00 €')&&text().includes('no un mínimo acreditado'),'partial provisional total is not a lower bound');
 const empty=[...document.querySelectorAll('input[placeholder=ISIN]')].find(x=>(x as HTMLInputElement).value==='')!;const remove=empty.parentElement!.parentElement!.querySelector('button')!;await act(async()=>remove.click());
 check(total().includes('≈ 2000.00 €')&&!total().includes('(parcial)'),'removal restores complete provisional total');
 await settle(A,100);check(total().includes('2000.00 €'),'late A does not alter aggregate');
 const units=document.querySelector('input[placeholder="para valor exacto"]') as HTMLInputElement;
 await change(units,'5');check(total().includes('1000.00 €'),'edited units recomputed from B');
 const refresh=[...document.querySelectorAll('button')].find(b=>b.textContent?.trim()==='Actualizar')!;await act(async()=>refresh.click());
 const req=pending.at(-1)!;await act(async()=>req.resolve({provider:'yahoo_finance_fund_alias',currencyEvidence:'PROVIDER_METADATA',aliasIdentityEvidence:'PROVIDER_EXPLICIT_ISIN',isin:B,symbol:'SYNTH',currency:'EUR',points:[{date:'2026-01-03',nav:200}],latestDate:'2026-12-24',latestNav:200,fetchedAt:'synthetic',cached:false}));
 check(total().includes('1000.00 €')&&!total().includes('≈')&&!text().includes('fondo(s) con valoración provisional o participaciones estimadas'),'same amount with new identity evidence updates aggregate quality');
 await change(units,'');check(total().includes('≈ 1000.00 €')&&text().includes('participaciones inferidas'),'missing units produce marked estimate even with established identity');
 await change(units,'5');check(!total().includes('≈'),'entered units restore direct valuation');
 const save=[...document.querySelectorAll('button')].find(b=>b.textContent?.includes('Guardar reconciliación'))!;
 await act(async()=>save.click());check(saves===1&&saved.funds?.[0].isin===B&&saved.funds?.[0].currentValueEur===null,'saving never persists old A value');
 await act(async()=>root.unmount());const message='BROWSER_PASS '+checks+' assertions';document.getElementById('out')!.textContent=message;await fetch('/result',{method:'POST',body:message});
}
run().catch(async e=>{const message='BROWSER_FAIL '+String(e?.stack||e);document.getElementById('out')!.textContent=message;await fetch('/result',{method:'POST',body:message});});
