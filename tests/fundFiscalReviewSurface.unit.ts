import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FundMarketDataCard } from '../src/components/FundMarketDataCard';
import type { FundPosition } from '../src/investment/decision/fundPortfolio';
const base: FundPosition = {id:'synthetic',isin:'IE0000000001',name:'Synthetic fund',category:'OTHER',investedEur:1500,
 acquisitionDate:'2026-01-03',currentValueEur:1500,units:null,transferable:true};
const render=(fund: FundPosition)=>renderToStaticMarkup(React.createElement(FundMarketDataCard,{fund,onChange:()=>{},onRemove:()=>{},onMarketValue:()=>{}}));
const old=render(base);assert(!old.includes('Base fiscal pendiente'));
const flagged=render({...base,fiscalBasisReviewRequired:true});
assert(flagged.includes('Base fiscal pendiente de reconciliar con justificante del broker'));
assert(flagged.includes('no se infieren del coste y fecha tras un traspaso'));
assert(flagged.includes('Fecha registro (no fiscal)'));
const withUnits=render({...base,fiscalBasisReviewRequired:true,units:25});
assert(withUnits.includes('no calcular por sí solas su base fiscal'));
assert(!withUnits.includes('no se infieren del coste y fecha tras un traspaso'));
console.log('PASS real server-rendered fiscal warnings and exact-units distinction.');
