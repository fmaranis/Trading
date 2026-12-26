import assert from 'node:assert/strict';
import { editFundPresentation, fundValuationKey, matchingFundHealth, presentedFundValue, normalizeFundIsin, validFundIsin } from '../src/components/fundPositionPresentation';
import type { FundPosition } from '../src/investment/decision/fundPortfolio';
import type { PortfolioPositionHealthResult, PortfolioPositionHealthSnapshot } from '../src/investment/decision/portfolioPositionHealth';
const base: FundPosition={id:'a',isin:'IE00B03HD191',name:'Synthetic',category:'OTHER',investedEur:1000,acquisitionDate:'2026-01-03',units:10,broker:'SYNTH',transferable:true,currentValueEur:1000};
const health=(patch:Partial<PortfolioPositionHealthSnapshot>={}):PortfolioPositionHealthResult=>{
 const s:PortfolioPositionHealthSnapshot={key:'a',label:'Synthetic',tickerOrIsin:base.isin,action:'HOLD',reason:'synthetic',source:'ARBITRARY_REAL_SERIES',currency:'EUR',currentUnitPrice:120,currentValueEur:9999,consensusScore:null,favorableVotes:null,unfavorableVotes:null,structuralDowntrend:null,excessVsCashPctPoints:null,suggestedReductionPct:null,...patch};
 return {generatedAt:'2026-12-24T00:00:00Z',positions:[s],byKey:{a:s,[s.tickerOrIsin]:s},warnings:[]};
};
let count=0;function eq<T>(a:T,b:T,msg:string){assert.equal(a,b,msg);count++;}
eq(validFundIsin(base.isin),true,'valid');eq(validFundIsin('IE00'),false,'invalid');eq(normalizeFundIsin(' ie00b03hd191 '),base.isin,'normalize');
const live={key:fundValuationKey(base),value:1234};
eq(presentedFundValue(base,live,health()),1234,'matching live quote takes precedence');
eq(presentedFundValue(base,{...live,value:null},health()),null,'legacy health currency is not verified for market presentation');
eq(presentedFundValue(base,{...live,value:0},health()),0,'explicit zero valid');
eq(presentedFundValue(base,{...live,value:NaN},health()),null,'invalid live value cannot use unverified fallback');
eq(presentedFundValue(base,undefined,health({currentValueEur:999999})),null,'not stale aggregate or unverified health unit price');
const changed=editFundPresentation(base,{isin:'IE00B5456744'});
eq(changed.currentValueEur,null,'edit ISIN clears stored value');eq(changed.units,10,'edit does not change quantity');
eq(presentedFundValue(changed,live,health()),null,'all stale identities rejected');
eq(matchingFundHealth(changed,health()),undefined,'old health blocked');
for(const edit of [{units:5},{investedEur:2000},{acquisitionDate:'2026-02-01'},{broker:'OTHER'},{fiscalBasisReviewRequired:true as const}]){
 const x=editFundPresentation(base,edit);eq(x.currentValueEur,null,'edit clears old amount');eq(fundValuationKey(x)===live.key,false,'different valuation key');
}
const smaller=editFundPresentation(base,{units:5});eq(presentedFundValue(smaller,live,health()),null,'smaller units require a direct verified quote');
eq(presentedFundValue(smaller,live,null),null,'no old value or unit quote');
eq(presentedFundValue(editFundPresentation(base,{units:null}),live,health()),null,'do not infer units from old aggregate');
eq(presentedFundValue({...base,units:null},undefined,health()),null,'recorded amount stays separate, not a market valuation');
eq(presentedFundValue(smaller,live,health({key:'b'})),null,'other holding of same ISIN rejected');
eq(presentedFundValue(smaller,live,health({currency:'USD'})),null,'no conversion from non-EUR');
eq(presentedFundValue(smaller,live,health({currency:null})),null,'unknown currency rejected');
eq(presentedFundValue(smaller,live,health({currentUnitPrice:null})),null,'missing unit price');
eq(presentedFundValue(smaller,live,health({currentUnitPrice:Infinity})),null,'nonfinite unit price');
eq(presentedFundValue({...base,isin:'',currentValueEur:1000},undefined,null),null,'invalid ISIN does not show registered value');
eq(editFundPresentation(base,{name:'Rename'}).currentValueEur,1000,'name irrelevant');
eq(editFundPresentation(base,{isin:' ie00b03hd191 '}).currentValueEur,1000,'normalization same identity');
eq(editFundPresentation(base,{units:10}).currentValueEur,1000,'no-op edit retains value');
eq(editFundPresentation({...base,fiscalBasisReviewRequired:true},{isin:changed.isin}).fiscalBasisReviewRequired,true,'fiscal marker retained');
console.log('PASS '+count+' synthetic presentation checks, no product policy changes');
