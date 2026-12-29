/** Fixed ex-ante identity benchmark for retrospective research presentation.
 * No optimizer, route, portfolio, signal or broker changes. */
export const CORE_ORACLE_FIXED_GLOBAL_ISIN='IE00B03HD191';
type Hold={isin:string;finalEur:string;returnPct:string};
type Input={comparisons:{holds:readonly Hold[];bestHoldEur:string};constrained:{finalEur:string};effortTradeoff:{finalEur:string};coverage:{included:readonly {isin:string}[]};start:string;end:string;commonLabels:number};
const cents=(x:unknown)=>typeof x==='string'&&/^\d{1,1000}\.\d{2}$/.test(x)?BigInt(x.replace('.','')):null;
const decimal=(x:bigint)=>{const a=(x<0n?-x:x).toString().padStart(3,'0');return (x<0n?'-':'')+a.slice(0,-2)+'.'+a.slice(-2);};
export function fixedGlobalBenchmarkNav124(input:Input){
 const base={isin:CORE_ORACLE_FIXED_GLOBAL_ISIN,start:input.start,end:input.end,commonLabels:input.commonLabels};
 const matches=input.comparisons.holds.filter(h=>h.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN);
 const covered=input.coverage.included.filter(h=>h.isin===CORE_ORACLE_FIXED_GLOBAL_ISIN);
 if(matches.length===0&&covered.length===0)return {...base,status:'MISSING_GLOBAL_CSV' as const};
 if(matches.length!==1||covered.length!==1)return {...base,status:'INCONSISTENT_GLOBAL' as const};
 const h=matches[0],value=cents(h.finalEur),maximum=cents(input.constrained.finalEur),effort=cents(input.effortTradeoff.finalEur),best=cents(input.comparisons.bestHoldEur);
 if(value===null||maximum===null||effort===null||best===null||best<value||
   typeof h.returnPct!=='string'||! /^-?\d{1,1000}\.\d{8}$/.test(h.returnPct)||!Number.isSafeInteger(input.commonLabels)||input.commonLabels<2)
  return {...base,status:'INCONSISTENT_GLOBAL' as const};
 return {...base,status:'AVAILABLE_DECLARED_VL' as const,finalEur:h.finalEur,returnPct:h.returnPct,
  maximumDeltaEur:decimal(maximum-value),effortDeltaEur:decimal(effort-value),bestExPostDeltaEur:decimal(best-value)};
}
