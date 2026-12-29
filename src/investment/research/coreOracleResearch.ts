/** Descriptive research only. This module has no network, portfolio, persistence,
 * signal, or order dependencies. Imported NAV metadata is user-declared, NOT
 * broker confirmation or proof of information available before a trade. */
import { EUR_ASSET_UNIVERSE } from '../decision/assetUniverse';
import {exactOracleDrawdownNav125,type OracleDrawdownPoint} from './coreOracleDrawdownNav125';
import {CORE_ORACLE_FIXED_GLOBAL_ISIN} from './coreOracleFixedGlobalNav124';
import {calendarTransferGapNav120,summarizeCalendarTransferGapsNav120} from './coreOracleCalendarGapNav120';

const BROAD = new Set(['GLOBAL_EQUITY', 'US_EQUITY', 'EUROPE_EQUITY', 'JAPAN_EQUITY', 'EMERGING_EQUITY']);
export const oracleCatalogue = EUR_ASSET_UNIVERSE.filter(x => x.instrumentType === 'MUTUAL_FUND' && x.currency === 'EUR' && BROAD.has(x.category) && x.isin)
  .map(x => ({ isin: x.isin!, name: x.name, category: x.category }));
const allowed = new Set(oracleCatalogue.map(x => x.isin));
export const ORACLE_RESEARCH_FORMAT = 'CUSTODIA_CORE_NAV_RESEARCH_V1';
export const ORACLE_LIMITS = { maxSourceRowsPerFund: 10000, maxSelectedIntervals: 520, maxSwitches: 20, maxMinimumHold: 260, maxDelay: 30, maxCostBps: 1000 } as const;

type Rat = { n: bigint; d: bigint };
const gcd = (a: bigint, b: bigint): bigint => { a = a < 0n ? -a : a; while (b) { const t = a % b; a = b; b = t; } return a; };
const rat = (n: bigint, d = 1n): Rat => { if (d <= 0n) throw new Error('Divisor inválido'); const g = gcd(n, d); return { n: n / g, d: d / g }; };
const one = rat(1n);
// Both inputs are reduced: cross-cancellation leaves a reduced product.
const mul = (a: Rat, b: Rat): Rat => { const g1 = gcd(a.n, b.d), g2 = gcd(b.n, a.d); return {n:a.n / g1 * (b.n / g2),d:a.d / g2 * (b.d / g1)}; };
const div = (a: Rat, b: Rat): Rat => mul(a, rat(b.d, b.n));
const add = (a: Rat,b: Rat): Rat => rat(a.n*b.d+b.n*a.d,a.d*b.d);
const cmp = (a: Rat,b: Rat): number => { const k = a.n*b.d-b.n*a.d; return k > 0n ? 1 : k < 0n ? -1 : 0; };
const pct = (a: Rat): Rat => rat((a.n-a.d)*100n,a.d);
const decimal = (x: Rat, places = 8): string => {
  const scale = 10n ** BigInt(places), neg = x.n < 0n, a = neg ? -x.n : x.n;
  const rounded = (2n*a*scale+x.d)/(2n*x.d), s = rounded.toString().padStart(places+1,'0');
  return (neg && rounded !== 0n ? '-' : '') + (places ? s.slice(0,-places)+'.'+s.slice(-places) : s);
};
function date(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Fecha VL inválida');
  const dt = new Date(value+'T00:00:00Z');
  if (!Number.isFinite(dt.getTime()) || dt.toISOString().slice(0,10) !== value) throw new Error('Fecha VL inválida');
  return value;
}
function positiveNav(value: unknown): Rat {
  if (typeof value !== 'string' || !/^\d{1,12}(?:\.\d{1,12})?$/.test(value)) throw new Error('VL debe ser decimal positivo en texto, sin redondeo implícito');
  const [whole, fraction=''] = value.split('.'); const v = rat(BigInt(whole+fraction),10n**BigInt(fraction.length));
  if (v.n <= 0n) throw new Error('VL no positivo'); return v;
}
const record = (v: unknown): Record<string,unknown> => { if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Registro inválido'); return v as Record<string,unknown>; };
const exactKeys = (r: Record<string,unknown>,keys:string[]) => { if (Object.keys(r).some(k=>!keys.includes(k)) || keys.some(k=>!Object.hasOwn(r,k))) throw new Error('Campos no reconocidos o ausentes'); };
const integer = (v: unknown,min:number,max:number,name:string):number => { if (typeof v !== 'number' || !Number.isSafeInteger(v) || v<min || v>max) throw new Error(name+' fuera de límites'); return v; };
export interface OracleImportedSeries { isin:string; currency:'EUR'; sourceLabel:string; sourceSha256:string; observations:Array<{date:string;nav:string}>; }
export interface OracleImportedDataset { format:typeof ORACLE_RESEARCH_FORMAT; series:OracleImportedSeries[]; }
export interface OracleScenario { minimumHold:number; delay:number; maxSwitches:number; costBps:number; timingUnit?:'COMMON_INTERVALS'|'CALENDAR_DAYS'; }
export interface OracleRequest { start:string; end:string; asOf:string; capitalEur:string; scenario:OracleScenario; sensitivity?:boolean; effortEurPerSwitch?:number; }
export const ORACLE_MAX_EFFORT_EUR = 10000;
export const ORACLE_SENSITIVITY_LIMITS = { maxIntervals:132, maxFunds:4, maxSwitches:8, holds:[5,10,20,40,60], delays:[1,3,5,8] } as const;

function parse(input: unknown, asOf:string) {
  const root=record(input); exactKeys(root,['format','series']);
  if(root.format!==ORACLE_RESEARCH_FORMAT || !Array.isArray(root.series) || root.series.length<2 || root.series.length>allowed.size) throw new Error('Se requieren de dos a ocho series del catálogo core, formato V1');
  const series=new Map<string,{name:string;sourceLabel:string;sourceSha256:string;values:Map<string,Rat>}>();
  for (const raw of root.series) {
    const s=record(raw);exactKeys(s,['isin','currency','sourceLabel','sourceSha256','observations']);
    if(typeof s.isin!=='string'||!allowed.has(s.isin)||series.has(s.isin)||s.currency!=='EUR')throw new Error('ISIN duplicado, no core del catálogo o divisa declarada no EUR');
    if(typeof s.sourceLabel!=='string'||!s.sourceLabel.trim()||s.sourceLabel.length>200||typeof s.sourceSha256!=='string'||!/^([a-f0-9]{64})$/.test(s.sourceSha256)) throw new Error('Origen declarado y SHA-256 requeridos (no constituyen verificación del origen)');
    if(!Array.isArray(s.observations)||s.observations.length<2||s.observations.length>ORACLE_LIMITS.maxSourceRowsPerFund)throw new Error('Cobertura o presupuesto de VL inválido');
    const values=new Map<string,Rat>();let previous='';
    for(const obs of s.observations){
      const o=record(obs);exactKeys(o,['date','nav']);const d=date(o.date);
      if(d<=previous||d>asOf)throw new Error('VL duplicado, desordenado o futuro');
      values.set(d,positiveNav(o.nav));previous=d;
    }
    series.set(s.isin,{name:oracleCatalogue.find(x=>x.isin===s.isin)!.name,sourceLabel:s.sourceLabel,sourceSha256:s.sourceSha256,values});
  }
  return series;
}
/** Read-only coverage preflight, using the same exact parser as the worker.
 * These are observed input labels, NOT expected market days, publication
 * times, or verified broker access. Do not silently fill or trim gaps. */
export function inspectCoreOracleCoverage(input:unknown,asOf:string){
  const parsed=parse(input,date(asOf));
  const funds=[...parsed.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([isin,f])=>({isin,name:f.name,dates:[...f.values.keys()]}));
  const union=[...new Set(funds.flatMap(f=>f.dates))].sort();
  const sets=funds.map(f=>new Set(f.dates));
  const commonLabels=union.filter(d=>sets.every(s=>s.has(d)));
  return {funds,commonLabels,unionLabels:union};
}
export function coreOracleCoverageWindow(coverage:ReturnType<typeof inspectCoreOracleCoverage>,start:string,end:string){
  if(!start||!end||start>=end)return null;
  try{date(start);date(end);}catch{return null;}
  const labels=coverage.commonLabels.filter(d=>d>=start&&d<=end),union=coverage.unionLabels.filter(d=>d>=start&&d<=end);
  const gaps=labels.slice(1).map((d,i)=>(Date.parse(d+'T00:00:00Z')-Date.parse(labels[i]+'T00:00:00Z'))/86400000);
  return {commonLabels:labels.length,intervals:Math.max(0,labels.length-1),unionLabels:union.length,excludedUnionLabels:union.length-labels.length,
    exactEndpoints:labels.length>=2&&labels[0]===start&&labels.at(-1)===end,longestCalendarGap:gaps.length?Math.max(...gaps):null,
    funds:coverage.funds.map(f=>({isin:f.isin,name:f.name,first:f.dates[0],last:f.dates.at(-1)!,labelsInWindow:f.dates.filter(d=>d>=start&&d<=end).length,missingUnionLabels:union.length-f.dates.filter(d=>d>=start&&d<=end).length}))};
}
type Entry = { value:Rat; changes:number; next?:{exit:number;entry:number;destination:number} };
type Exit = { score:Rat; changes:number; exit:number; entry:number; destination:number };
const betterEntry=(a:Entry,b:Entry):boolean=>cmp(a.value,b.value)>0||(cmp(a.value,b.value)===0&&a.changes<b.changes);
const betterExit=(x:Exit,y:Exit):boolean=>cmp(x.score,y.score)>0||(cmp(x.score,y.score)===0&&(x.changes<y.changes||(x.changes===y.changes&&(x.exit<y.exit||(x.exit===y.exit&&x.destination<y.destination)))));

// Hypothetical calendar mode: a lower bound in natural days, executed
// only at the first common observed VL label on/after that threshold.
// Missing labels are not interpolated, and no broker timing is inferred.
function timing(labels:string[],s:OracleScenario){
  if(s.timingUnit!==undefined&&s.timingUnit!=='COMMON_INTERVALS'&&s.timingUnit!=='CALENDAR_DAYS')throw new Error('Unidad temporal de escenario inválida');
  const N=labels.length-1,days=labels.map(d=>Date.parse(d+'T00:00:00Z')/86400000);
  const next=(i:number,span:number)=>{
    if(s.timingUnit!=='CALENDAR_DAYS')return Math.min(N+1,i+span);
    let lo=i,hi=N+1;while(lo<hi){const mid=(lo+hi)>>1;if(days[mid]<days[i]+span)lo=mid+1;else hi=mid;}return lo;
  };
  return {exit:labels.map((_,i)=>next(i,s.minimumHold)),entry:labels.map((_,i)=>next(i,s.delay))};
}
function constrained(prices:Rat[][], scenario:OracleScenario, labels:string[]) {
  const M=prices.length, N=prices[0].length-1, B=scenario.maxSwitches;
  const times=timing(labels,scenario);
  const charge=rat(BigInt(10000-scenario.costBps),10000n);
  // Best terminal wealth conditional on entry at label t, fund k, and
  // remaining switch budget b. Exact suffix maxima over exit labels u.
  const table:Entry[][][]=[prices.map(v=>v.map(p=>({value:div(v[N],p),changes:0})))];
  for(let b=1;b<=B;b++){
    const prev=table[b-1], layer:Entry[][]=[];
    // Destination ranking at each entry label is independent of the selling
    // fund (all candidates share the same positive exit factor and fee).
    // Keep the best two to exclude the selling fund without changing ties.
    const dests=Array.from({length:N+1},(_,e)=>{
      let first=-1,second=-1;
      const better=(j:number,k:number)=>k<0||betterEntry(prev[j][e],prev[k][e]);
      for(let j=0;j<M;j++){
        if(better(j,first)){second=first;first=j;}
        else if(better(j,second))second=j;
      }
      return [first,second];
    });
    for(let k=0;k<M;k++){
      const v=prices[k],suffix:Array<Exit|undefined>=new Array(N+1);
      for(let u=N-1;u>=0;u--){
        let best=suffix[u+1];const e=times.entry[u];
        if(e<N){
          const [first,second]=dests[e],j=first===k?second:first;
          const q=prev[j][e];const item={score:mul(mul(v[u],charge),q.value),changes:1+q.changes,exit:u,entry:e,destination:j};
          if(!best||betterExit(item,best))best=item;
        }
        suffix[u]=best;
      }
      layer.push(v.map((p,t)=>{
        const hold={value:div(v[N],p),changes:0};const x=suffix[Math.min(N,times.exit[t])];
        if(!x)return hold;
        const change:Entry={value:div(x.score,p),changes:x.changes,next:{exit:x.exit,entry:x.entry,destination:x.destination}};
        return betterEntry(change,hold)?change:hold;
      }));
    }
    table.push(layer);
  }
  return table.map((_,budget)=>{
    let k=0;for(let j=1;j<M;j++)if(betterEntry(table[budget][j][0],table[budget][k][0]))k=j;
    const initial=k,optimum=table[budget][k][0];let t=0,b=budget;
    const events:Array<{exit:number;entry:number;destination:number}>=[];
    while(b>0){
      const next=table[b][k][t].next;if(!next)break;
      events.push(next);t=next.entry;k=next.destination;b--;
    }
    if(events.length!==optimum.changes)throw new Error('Error interno de reconstrucción');
    return {initial,events,optimum:optimum.value};
  });
}
function evaluatePath(v:Rat[][],initial:number,events:Array<{exit:number;entry:number;destination:number}>,s:OracleScenario,labels:string[]) {
  const times=timing(labels,s);
  const N=v[0].length-1;let capital=one,peak=one,dd=one,t=0,k=initial,cashIntervals=0;
  let holdIntervals:number[]=[];const track=(q:Rat)=>{if(cmp(q,peak)>0)peak=q;const rel=div(q,peak);if(cmp(rel,dd)<0)dd=rel;};
  for(const item of [...events,{exit:N,entry:N,destination:-1}]){
    if(item.exit<t||item.entry<item.exit||item.exit>N||item.entry>N)throw new Error('Ruta inválida');
    for(let i=t;i<item.exit;i++){capital=mul(capital,div(v[k][i+1],v[k][i]));track(capital);}
    holdIntervals.push(item.exit-t);
    if(item.destination!==-1){
      if(item.exit<times.exit[t]||item.entry!==times.entry[item.exit]||item.destination===k)throw new Error('Ruta incumple restricciones');
      capital=mul(capital,rat(BigInt(10000-s.costBps),10000n));track(capital);cashIntervals+=item.entry-item.exit;t=item.entry;k=item.destination;
    }
  }
  return {capital,dd,cashIntervals,holdIntervals};
}
// Each predictor uses only VL labels up to the start of the target
// interval. These are descriptive associations, not point-in-time signals.
function previousLabelPatterns(v:Rat[][],isins:string[],winners:string[][]) {
  const N=winners.length;
  const factors=v.map(p=>p.slice(1).map((q,i)=>div(q,p[i])));
  const choose=(scores:Rat[],low=false)=>{
    let best=scores[0];for(const q of scores)if(low?cmp(q,best)<0:cmp(q,best)>0)best=q;
    return scores.flatMap((q,k)=>cmp(q,best)===0?[isins[k]]:[]);
  };
  const measure=(name:string,lookback:number,predict:(t:number)=>string[])=>{
    let eligible=0,hits=0,predictorTies=0,targetTies=0;
    const counts=new Map(isins.map(i=>[i,0]));
    for(let t=lookback;t<N;t++){
      const target=winners[t],pred=predict(t);
      if(target.length!==1){targetTies++;continue;}
      if(pred.length!==1){predictorTies++;continue;}
      eligible++;hits+=pred[0]===target[0]?1:0;counts.set(target[0],counts.get(target[0])!+1);
    }
    const majorityHits=Math.max(...counts.values());
    return {name,lookback,eligible,hits,predictorTies,targetTies,majorityHits};
  };
  const metrics=[measure('Ganador anterior',1,t=>winners[t-1]),...[1,5,20,60].map(h=>measure('Momentum '+h,h,t=>choose(v.map(p=>div(p[t],p[t-h])))))];
  metrics.push(measure('Menor varianza 20',20,t=>choose(factors.map(f=>{
    // 20 * sum(x²) - sum(x)²; common positive divisor omitted.
    const window=f.slice(t-20,t),sum=window.reduce(add,rat(0n)),sq=window.map(x=>mul(x,x)).reduce(add,rat(0n));
    return add(mul(rat(20n),sq),rat(-sum.n*sum.n,sum.d*sum.d));
  }),true)));
  const winnerCounts=isins.map(isin=>({isin,uniqueWins:winners.filter(w=>w.length===1&&w[0]===isin).length,tiedWins:winners.filter(w=>w.length>1&&w.includes(isin)).length}));
  return {scope:'DESCRIPTIVE_PREVIOUS_LABELS_NOT_PUBLICATION_TIME' as const,metrics,winnerCounts,totalIntervals:N};
}
// Among exact maximum-return ties, choose a complete path with the fewest
// switches. This is a retrospective tie convention, not a future signal.
function minimumSwitchWinnerPath(winners:string[][],isins:string[]):string[]{
  const n=winners.length,m=isins.length;
  const suffix=Array.from({length:n},()=>Array<number>(m).fill(Infinity));
  for(let t=n-1;t>=0;t--)for(let k=0;k<m;k++)if(winners[t].includes(isins[k])){
    suffix[t][k]=t===n-1?0:Math.min(...suffix[t+1].map((x,j)=>x+Number(j!==k)));
  }
  const selected:string[]=[];let previous=-1;
  for(let t=0;t<n;t++){
    let best=-1,score=Infinity;
    for(let k=0;k<m;k++){
      const x=suffix[t][k]+Number(previous>=0&&previous!==k);
      if(x<score){score=x;best=k;}
    }
    if(best<0||!Number.isFinite(score))throw new Error('Ruta ideal sin ganador');
    selected.push(isins[best]);previous=best;
  }
  return selected;
}
  // Every nonoverlapping Global underwater episode, including an open
  // episode censored by the end of the declared data. Qualify loss >=5%
  // exactly; even a subsequent shallow episode censors the rebound window.
/** Exact paired return differences in percentage points on identical
 * Global episode dates. The median weights each observable episode once;
 * never round, pool different horizon samples, or impute missing returns. */
function episodeDifferenceDistribution(values:Rat[]){
  if(!values.length)return {count:0,medianPp:null,worstPp:null,bestPp:null};
  const sorted=[...values].sort(cmp),n=sorted.length,m=Math.floor(n/2);
  const median=n%2?sorted[m]:mul(add(sorted[m-1],sorted[m]),rat(1n,2n));
  return {count:n,medianPp:decimal(median),worstPp:decimal(sorted[0]),bestPp:decimal(sorted[n-1])};
}
function pairedEpisodePp(a:Rat,b:Rat):Rat{
  return rat(100n*(a.n*b.d-b.n*a.d),a.d*b.d);
}
function describeGlobalEpisodes(v:Rat[][],labels:string[],isins:string[],funds:Array<{name:string}>,globalIndex:number){
    if(globalIndex<0)return {status:'MISSING_GLOBAL_CSV' as const};
    const g=v[globalIndex],all:Array<{peak:number;trough:number;recovery:number|null;ratio:Rat}>=[];let peak=0,trough=-1;
    const finish=(recovery:number|null)=>{
      if(trough>=0)all.push({peak,trough,recovery,ratio:div(g[trough],g[peak])});
      trough=-1;
    };
    for(let i=1;i<g.length;i++){
      if(cmp(g[i],g[peak])>=0){finish(trough>=0?i:null);peak=i;}
      else if(trough<0||cmp(g[i],g[trough])<0)trough=i;
    }
    finish(null);
    const threshold=rat(95n,100n),offsets=[5,20,60];
    const episodes=all.flatMap((e,k)=>{
      if(cmp(e.ratio,threshold)>0)return [];
      const nextPeak=all[k+1]?.peak??null;
      const during=v.map(p=>div(p[e.trough],p[e.peak]));
      const best=(values:Rat[])=>{const maximum=values.reduce((a,b)=>cmp(a,b)>=0?a:b);return isins.filter((_,k)=>cmp(values[k],maximum)===0);};
      const horizons=offsets.map(h=>{
        const index=e.trough+h;
        if(index>=labels.length)return {intervals:h,status:'OUTSIDE_WINDOW' as const,date:null,values:null,best:null};
        if(nextPeak!==null&&index>nextPeak)return {intervals:h,status:'NEXT_EPISODE_OVERLAP' as const,date:labels[index],values:null,best:null};
        const values=v.map(p=>div(p[index],p[e.trough]));
        return {intervals:h,status:'OBSERVED' as const,date:labels[index],values,best:best(values)};
      });
      return [{peak:labels[e.peak],trough:labels[e.trough],recovery:e.recovery===null?null:labels[e.recovery],nextPeak:nextPeak===null?null:labels[nextPeak],globalDrawdownPct:decimal(pct(e.ratio)),during,bestDuring:best(during),horizons}];
    });
    if(!episodes.length)return {status:'NO_QUALIFYING_EPISODE' as const,thresholdPct:'5.00',allEpisodes:all.length};
    const coverage=offsets.map((intervals,j)=>({intervals,observed:episodes.filter(e=>e.horizons[j].status==='OBSERVED').length,outsideWindow:episodes.filter(e=>e.horizons[j].status==='OUTSIDE_WINDOW').length,overlap:episodes.filter(e=>e.horizons[j].status==='NEXT_EPISODE_OVERLAP').length}));
    return {status:'AVAILABLE' as const,thresholdPct:'5.00',allEpisodes:all.length,qualifying:episodes.length,open:episodes.filter(e=>e.recovery===null).length,coverage,
      rows:isins.map((isin,k)=>({isin,name:funds[k].name,higherThanGlobal:episodes.filter(e=>cmp(e.during[k],e.during[globalIndex])>0).length,
        positive:episodes.filter(e=>cmp(e.during[k],one)>0).length,bestDuring:episodes.filter(e=>e.bestDuring.includes(isin)).length,
        differenceDuringNav131:episodeDifferenceDistribution(episodes.map(e=>pairedEpisodePp(e.during[k],e.during[globalIndex]))),
        horizons:coverage.map((c,j)=>({intervals:c.intervals,denominator:c.observed,best:episodes.filter(e=>e.horizons[j].best?.includes(isin)).length,
          higherThanGlobal:episodes.filter(e=>{const x=e.horizons[j].values;return x!==null&&cmp(x[k],x[globalIndex])>0}).length,
          differenceNav131:episodeDifferenceDistribution(episodes.flatMap(e=>{const x=e.horizons[j].values;return x===null?[]:[pairedEpisodePp(x[k],x[globalIndex])]}))}))
      })),
      episodes:episodes.map(e=>({peak:e.peak,trough:e.trough,recovery:e.recovery,nextPeak:e.nextPeak,globalDrawdownPct:e.globalDrawdownPct,bestDuring:e.bestDuring,
        horizons:e.horizons.map(({intervals,status,date,best})=>({intervals,status,date,best}))}))};
}

/** A fixed historical trigger, not a recommended or executable rule.
 * First observed crossing of -5% from the running Global peak (at most
 * once until recovery); all timing determined from the crossing, never
 * the future valley. Compare every fund separately, without selecting
 * the ex-post winner. A new signal at/before a planned exit horizon is
 * skipped in that scenario, even when the horizon exceeds the data.
 * Units are common observed VL intervals, not guaranteed dealing dates. */
function findObservableCrossings(g:Rat[]){
  const threshold=rat(95n,100n),triggers:Array<{peak:number;index:number;drawdownPct:string}>=[];
  let peak=0,fired=false;
  for(let i=1;i<g.length;i++){
    if(cmp(g[i],g[peak])>=0){peak=i;fired=false;}
    else if(!fired&&cmp(div(g[i],g[peak]),threshold)<=0){
      triggers.push({peak,index:i,drawdownPct:decimal(pct(div(g[i],g[peak])))});fired=true;
    }
  }
  return triggers;
}
function evaluateObservableCrossings(v:Rat[][],labels:string[],globalIndex:number,triggers:ReturnType<typeof findObservableCrossings>,delay:number,hold:number,observationLag:number,costBps:number){
  const g=v[globalIndex],costFactor=rat(BigInt(10000-costBps),10000n);
  let busyUntil=-1;
  return triggers.map(t=>{
    const sale=t.index+observationLag,entry=sale+delay,end=entry+hold;
    const base={peak:labels[t.peak],signal:labels[t.index],drawdownPct:t.drawdownPct};
    if(t.index<=busyUntil)return {...base,status:'SKIPPED_OVERLAP' as const,sale:null,entry:null,end:null,keep:null,switched:null};
    busyUntil=end;
    const dates={sale:labels[sale]??null,entry:labels[entry]??null,end:labels[end]??null};
    if(end>=labels.length)return {...base,...dates,status:'OUTSIDE_WINDOW' as const,keep:null,switched:null};
    const keep=div(g[end],g[sale]);
    const switched=v.map(p=>mul(costFactor,div(p[end],p[entry])));
    return {...base,...dates,status:'OBSERVED' as const,keep,switched};
  });
}
type ObservableCrossingCases=ReturnType<typeof evaluateObservableCrossings>;
function crossingRows(cases:ObservableCrossingCases,isins:string[],funds:Array<{name:string}>){
  const observed=cases.filter(c=>c.status==='OBSERVED');
  return isins.map((isin,k)=>({isin,name:funds[k].name,higherThanKeep:observed.filter(c=>cmp(c.switched![k],c.keep!)>0).length,
    relativeToKeep:episodeDifferenceDistribution(observed.map(c=>pairedEpisodePp(c.switched![k],c.keep!)))}));
}
function crossingCoverage(cases:ObservableCrossingCases){
  return {observed:cases.filter(c=>c.status==='OBSERVED').length,overlap:cases.filter(c=>c.status==='SKIPPED_OVERLAP').length,outsideWindow:cases.filter(c=>c.status==='OUTSIDE_WINDOW').length};
}
function describeLaggedCrossingNav132(v:Rat[][],labels:string[],isins:string[],funds:Array<{name:string}>,globalIndex:number){
  const delays=[1,3,5,8],hold=20,costBps=10,observationLag=1;
  const assumption={thresholdPct:'5.00',observationLag,holdingIntervals:hold,delayUnit:'COMMON_VL_INTERVALS' as const,costBps};
  if(globalIndex<0)return {status:'MISSING_GLOBAL_CSV' as const,...assumption};
  const triggers=findObservableCrossings(v[globalIndex]);
  if(!triggers.length)return {status:'NO_CROSSINGS' as const,...assumption};
  const scenarios=delays.map(delay=>{
    const cases=evaluateObservableCrossings(v,labels,globalIndex,triggers,delay,hold,observationLag,costBps);
    return {delay,...crossingCoverage(cases),rows:crossingRows(cases,isins,funds),
      cases:cases.map(({peak,signal,drawdownPct,status,sale,entry,end,keep})=>({peak,signal,drawdownPct,status,sale,entry,end,keepReturnPct:keep===null?null:decimal(pct(keep))}))};
  });
  return {status:'AVAILABLE' as const,...assumption,signals:triggers.length,scenarios};
}

/** Predeclared holding sensitivity of the same crossing. The intersection
 * uses identical signal IDs across all five horizons; each horizon compares
 * to its own matching Global endpoint. No retrospective winner or rule. */
function describeHoldingSensitivityNav133(v:Rat[][],labels:string[],isins:string[],funds:Array<{name:string}>,globalIndex:number){
  const holdIntervals=[5,10,20,40,60],delay=3,observationLag=1,costBps=10;
  const assumption={thresholdPct:'5.00',delay,observationLag,costBps,delayUnit:'COMMON_VL_INTERVALS' as const,holdIntervals};
  if(globalIndex<0)return {status:'MISSING_GLOBAL_CSV' as const,...assumption};
  const triggers=findObservableCrossings(v[globalIndex]);
  if(!triggers.length)return {status:'NO_CROSSINGS' as const,...assumption};
  const experiments=holdIntervals.map(hold=>({hold,cases:evaluateObservableCrossings(v,labels,globalIndex,triggers,delay,hold,observationLag,costBps)}));
  const cohort=triggers.filter((_,i)=>experiments.every(e=>e.cases[i].status==='OBSERVED')).map(t=>labels[t.index]);
  const common=new Set(cohort);
  const scenarios=experiments.map(({hold,cases})=>({hold,...crossingCoverage(cases),
    observedSignals:cases.filter(c=>c.status==='OBSERVED').map(c=>c.signal),
    rows:crossingRows(cases,isins,funds),commonRows:crossingRows(cases.filter(c=>common.has(c.signal)),isins,funds)}));
  return {status:'AVAILABLE' as const,...assumption,signals:triggers.length,commonSignals:cohort,scenarios};
}

/** NAV134: research-only round-trip rotation. All hypotheses are fixed,
 * including the return to core. No optimum search or live signal. */
function roundTripWindowsNav134(triggers:ReturnType<typeof findObservableCrossings>,delay:number){
 let busy=-1;return triggers.flatMap(t=>{
  if(t.index<=busy)return [];
  const sale=t.index+1,entry=sale+delay,exit=entry+20,back=exit+delay;
  busy=back;return [{signal:t.index,sale,entry,exit,back}];
 });
}
type RotationWindowNav134=ReturnType<typeof roundTripWindowsNav134>[number];
function roundTripRatioNav134(v:Rat[][],g:number,k:number,w:RotationWindowNav134,costBps:number){
 const fee=rat(BigInt(10000-costBps),10000n);
 return mul(mul(fee,fee),div(v[k][w.exit],v[k][w.entry]));
}
function medianRationalNav134(values:Rat[]){
 const s=[...values].sort(cmp),m=Math.floor(s.length/2);
 return s.length%2?s[m]:mul(add(s[m-1],s[m]),rat(1n,2n));
}
function rotationPathNav134(v:Rat[][],g:number,windows:RotationWindowNav134[],destinations:ReadonlyMap<number,number>,costBps:number){
 const fee=rat(BigInt(10000-costBps),10000n),events=new Map<number,{held:number;charge:boolean}>();
 let planned=0;
 for(const w of windows){
  const k=destinations.get(w.signal);if(k===undefined)continue;planned++;
  events.set(w.sale,{held:-1,charge:true});events.set(w.entry,{held:k,charge:false});
  events.set(w.exit,{held:-1,charge:true});events.set(w.back,{held:g,charge:false});
 }
 let wealth=one,peak=one,worst=one,held=g,charges=0,cashIntervals=0;
 for(let i=1;i<v[g].length;i++){
  if(held<0)cashIntervals++;else wealth=mul(wealth,div(v[held][i],v[held][i-1]));
  const e=events.get(i);if(e){if(e.charge){wealth=mul(wealth,fee);charges++;}held=e.held;}
  if(cmp(wealth,peak)>0)peak=wealth;
  const dd=div(wealth,peak);if(cmp(dd,worst)<0)worst=dd;
 }
 const keep=div(v[g].at(-1)!,v[g][0]);
 return {returnPct:decimal(pct(wealth)),excessVsKeepPp:decimal(pairedEpisodePp(wealth,keep)),maxDrawdownPct:decimal(pct(worst)),plannedRotations:planned,
  charges,cashIntervals,completedRotations:windows.filter(w=>destinations.has(w.signal)&&w.back<v[g].length).length,openAtEnd:held!==g||windows.some(w=>destinations.has(w.signal)&&w.sale<v[g].length&&w.back>=v[g].length)};
}
function describeRotationAdmissionNav134(v:Rat[][],labels:string[],isins:string[],funds:Array<{name:string}>,g:number){
 const base={thresholdPct:'5.00',observationLag:1,holdingIntervals:20,baseDelay:3,baseCostBpsPerTransfer:10,minimumTraining:3,minimumIndependentTestCases:10,decision:'NOT_ADMITTED_RESEARCH_ONLY' as const};
 if(g<0)return {status:'MISSING_GLOBAL_CSV' as const,...base};
 const triggers=findObservableCrossings(v[g]);
 if(!triggers.length)return {status:'NO_CROSSINGS' as const,...base};
 const windows=roundTripWindowsNav134(triggers,3),selected=new Map<number,number>();
 const decisions=windows.map(w=>{
  // Strictly earlier completed observation windows; availability timestamps
  // are not known, so even this label-based exercise is not operational.
  const history=windows.filter(p=>p.back<w.signal);
  let picked:number|undefined;
  if(history.length>=base.minimumTraining){
   const ranked=isins.flatMap((_,k)=>{
    if(k===g)return [];
    const excess=history.map(p=>pairedEpisodePp(roundTripRatioNav134(v,g,k,p,10),div(v[g][p.back],v[g][p.sale])));
    const choice=history.map(p=>pairedEpisodePp(roundTripRatioNav134(v,g,k,p,10),roundTripRatioNav134(v,g,g,p,10)));
    const m=medianRationalNav134(excess),c=medianRationalNav134(choice);
    return cmp(m,rat(0n))>0&&cmp(c,rat(0n))>0&&excess.filter(x=>x.n>0n).length*3>=history.length*2&&choice.filter(x=>x.n>0n).length*3>=history.length*2?[{k,m}]:[];
   }).sort((a,b)=>cmp(b.m,a.m));
   if(ranked.length&&(ranked.length===1||cmp(ranked[0].m,ranked[1].m)>0))picked=ranked[0].k;
  }
  if(picked!==undefined)selected.set(w.signal,picked);
  return {signal:labels[w.signal],training:history.length,selectedIsin:picked===undefined?null:isins[picked],complete:w.back<labels.length,
   netExcessPp:picked===undefined||w.back>=labels.length?null:decimal(pairedEpisodePp(roundTripRatioNav134(v,g,picked,w,10),div(v[g][w.back],v[g][w.sale])))};
 });
 const keep=rotationPathNav134(v,g,[],new Map(),10);
 const scenarioDefinitions=[{delay:3,costBps:10},{delay:5,costBps:20},{delay:8,costBps:30}];
 const scenarios=scenarioDefinitions.map(({delay,costBps})=>{
  const ws=roundTripWindowsNav134(triggers,delay);
  const fixed=isins.map((isin,k)=>({isin,name:funds[k].name, ...rotationPathNav134(v,g,ws,new Map(ws.map(w=>[w.signal,k])),costBps)}));
  // Stress replays freeze the base decisions, never retrain to the stress result.
  return {delay,costBps,windows:ws.length,complete:ws.filter(w=>w.back<labels.length).length,policy:rotationPathNav134(v,g,ws,selected,costBps),fixed};
 });
 const baseCases=windows.filter(w=>w.back<labels.length);
 const selectionRows=isins.map((isin,k)=>({isin,name:funds[k].name,higherThanKeep:baseCases.filter(w=>cmp(roundTripRatioNav134(v,g,k,w,10),div(v[g][w.back],v[g][w.sale]))>0).length,
  versusKeep:episodeDifferenceDistribution(baseCases.map(w=>pairedEpisodePp(roundTripRatioNav134(v,g,k,w,10),div(v[g][w.back],v[g][w.sale])))),
  higherThanReturnGlobal:baseCases.filter(w=>cmp(roundTripRatioNav134(v,g,k,w,10),roundTripRatioNav134(v,g,g,w,10))>0).length,
  versusReturnGlobal:episodeDifferenceDistribution(baseCases.map(w=>pairedEpisodePp(roundTripRatioNav134(v,g,k,w,10),roundTripRatioNav134(v,g,g,w,10))))}));
 const testCases=decisions.filter(x=>x.training>=base.minimumTraining&&x.complete).length;
 return {status:'AVAILABLE' as const,...base,signals:triggers.length,completedBaseCases:baseCases.length,testCases,
  sufficientCaseCount:testCases>=base.minimumIndependentTestCases,decisions,keep,scenarios,selectionRows,
  gate:{operationalTimingVerified:false,pointInTimeUniverseVerified:false,independentHoldoutVerified:false,admitToMotor:false}};
}

/** NAV135: coverage-only exclusion of the latest-start class(es),
 * with a same-label cohort to separate the universe effect from history.
 * Fixed criterion: >=365 additional earlier common labels, Global retained.
 * No fund choice by returns and no claim of independent holdout. */
function coverageExtensionNav135(funds:Array<{name:string;values:Map<string,Rat>}>,isins:string[],labels:string[]){
 const g=isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN);
 const minimumEarlierLabels=365;
 if(g<0)return {status:'MISSING_GLOBAL_CSV' as const,minimumEarlierLabels};
 const starts=funds.map(f=>f.values.keys().next().value!);
 const latest=starts.reduce((a,b)=>a>b?a:b);
 const retained=isins.map((_,k)=>k).filter(k=>starts[k]!==latest);
 if(retained.length<2||!retained.includes(g))return {status:'NO_COVERAGE_EXTENSION' as const,minimumEarlierLabels};
 const olderFunds=retained.map(k=>funds[k]),olderIsins=retained.map(k=>isins[k]);
 const all=[...new Set(olderFunds.flatMap(f=>[...f.values.keys()]))].sort();
 const extended=all.filter(d=>olderFunds.every(f=>f.values.has(d)));
 const earlier=extended.filter(d=>d<labels[0]).length;
 if(earlier<minimumEarlierLabels)return {status:'NO_COVERAGE_EXTENSION' as const,minimumEarlierLabels};
 return {status:'AVAILABLE' as const,minimumEarlierLabels,earlier,excluded:isins.flatMap((isin,k)=>retained.includes(k)?[]:[{isin,name:funds[k].name,first:starts[k]}]),retained:olderIsins,olderFunds,extended};
}
function describeRotationCoverageNav135(funds:Array<{name:string;values:Map<string,Rat>}>,isins:string[],labels:string[]){
 const c=coverageExtensionNav135(funds,isins,labels);if(c.status!=='AVAILABLE')return c;
 const {minimumEarlierLabels,earlier,excluded,retained:olderIsins,olderFunds,extended}=c;
 const run=(ds:string[])=>({start:ds[0],end:ds.at(-1)!,labels:ds.length,analysis:describeRotationAdmissionNav134(olderFunds.map(f=>ds.map(d=>f.values.get(d)!)),ds,olderIsins,olderFunds,olderIsins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN))});
 return {status:'AVAILABLE' as const,minimumEarlierLabels,earlierLabels:earlier,excluded,
  retained:olderIsins,matched:run(labels),extended:run(extended),independentHoldoutVerified:false,admitToMotor:false};
}

/** NAV136: rotate a fixed fraction of then-current equity, recombine at
 * the return label. Distinct from a static blend of entire equity curves.
 * Fee amounts are cumulative nominal fees per initial 100 euros. */
function partialPathNav136(v:Rat[][],g:number,windows:RotationWindowNav134[],destinations:ReadonlyMap<number,number>,costBps:number,percent:number){
 const zero=rat(0n),fraction=rat(BigInt(percent),100n),rest=rat(BigInt(100-percent),100n);
 const fee=rat(BigInt(10000-costBps),10000n),feeRate=rat(BigInt(costBps),10000n);
 const planned=percent===0?[]:windows.flatMap(w=>destinations.has(w.signal)?[{...w,k:destinations.get(w.signal)!}]:[]);
 let total=one,peak=one,worst=one,fees=zero,turnover=zero;
 let anchor=one,anchorIndex=0,at=0,charges=0,cashIntervals=0,completedRotations=0,startedRotations=0;
 let globalShare=one,cashShare=zero,otherShare=zero;
 const kept=div(v[g].at(-1)!,v[g][0]);
 let keepPeak=one,keepWorst=one;
 // Mark equity against each segment anchor rather than repeatedly
 // reducing the large accumulated fraction on each day's balance.
 for(let i=1;i<v[g].length;i++){
  const w=planned[at];
  if(w&&i===w.sale){
   anchor=mul(anchor,div(v[g][i],v[g][anchorIndex]));anchorIndex=i;
   const amount=mul(anchor,fraction);
   turnover=add(turnover,amount);fees=add(fees,mul(amount,feeRate));
   charges++;startedRotations++;
  }
  if(w&&i>=w.sale){
   const globalUnit=mul(rest,div(v[g][i],v[g][w.sale]));
   const sleeveUnit=i<w.entry?mul(fraction,fee):i<w.exit?mul(mul(fraction,fee),div(v[w.k][i],v[w.k][w.entry])):mul(mul(mul(fraction,fee),fee),div(v[w.k][w.exit],v[w.k][w.entry]));
   const combined=add(globalUnit,sleeveUnit);
   total=mul(anchor,combined);
   if(i===w.exit){
    const amount=mul(anchor,mul(mul(fraction,fee),div(v[w.k][w.exit],v[w.k][w.entry])));
    turnover=add(turnover,amount);fees=add(fees,mul(amount,feeRate));charges++;
   }
   if(i===w.back){anchor=total;anchorIndex=i;at++;completedRotations++;globalShare=one;cashShare=zero;otherShare=zero;}
   else if(i===v[g].length-1){
    const share=div(sleeveUnit,combined),isCash=i<w.entry||i>=w.exit;
    globalShare=isCash||w.k!==g?div(globalUnit,combined):one;
    cashShare=isCash?share:zero;otherShare=!isCash&&w.k!==g?share:zero;
   }
   if(i<v[g].length-1&&(i<w.entry||i>=w.exit&&i<w.back))cashIntervals++;
  }else total=mul(anchor,div(v[g][i],v[g][anchorIndex]));
  if(cmp(total,peak)>0)peak=total;
  // Compare before reducing so intricately compounded fractions do not
  // require a large gcd at every observation. Reduce only a new minimum.
  const dd={n:total.n*peak.d,d:total.d*peak.n};if(cmp(dd,worst)<0)worst=rat(dd.n,dd.d);
  const mark=div(v[g][i],v[g][0]);if(cmp(mark,keepPeak)>0)keepPeak=mark;
  const keepDd=div(mark,keepPeak);if(cmp(keepDd,keepWorst)<0)keepWorst=keepDd;
 }
 const saved=rat(worst.n*keepWorst.d-keepWorst.n*worst.d,worst.d*keepWorst.d);
 const lost=rat(kept.n*total.d-total.n*kept.d,kept.d*total.d);
 return {percent,returnPct:decimal(pct(total)),excessVsKeepPp:decimal(pairedEpisodePp(total,kept)),maxDrawdownPct:decimal(pct(worst)),
  drawdownAvoidedPp:decimal(mul(saved,rat(100n))),returnLostPerDrawdownPp:saved.n>0n?decimal(div(lost,saved)):null,
  plannedRotations:planned.length,startedRotations,completedRotations,charges,cashIntervals,openAtEnd:startedRotations>completedRotations,
  feesPerInitial100:decimal(mul(fees,rat(100n))),transferredPerInitial100:decimal(mul(turnover,rat(100n))),
  globalEndPct:decimal(mul(globalShare,rat(100n))),
  cashEndPct:decimal(mul(cashShare,rat(100n))),
  destinationEndPct:decimal(mul(otherShare,rat(100n)))};
}
function partialCohortNav136(v:Rat[][],labels:string[],isins:string[],funds:Array<{name:string}>,g:number,admission:ReturnType<typeof describeRotationAdmissionNav134>){
 if(admission.status!=='AVAILABLE')return {status:admission.status};
 const triggers=findObservableCrossings(v[g]);
 const selected=new Map(admission.decisions.flatMap(d=>d.selectedIsin===null?[]:[[labels.indexOf(d.signal),isins.indexOf(d.selectedIsin)] as const]));
 return {status:'AVAILABLE' as const,start:labels[0],end:labels.at(-1)!,labels:labels.length,funds:isins.length,signals:admission.signals,testCases:admission.testCases,
  keep:admission.keep,scenarios:admission.scenarios.map(({delay,costBps})=>{
   const ws=roundTripWindowsNav134(triggers,delay),fractions=[25,50,100];
   return {delay,costBps,windows:ws.length,complete:ws.filter(w=>w.back<labels.length).length,
    policy:fractions.map(p=>partialPathNav136(v,g,ws,selected,costBps,p)),
    fixed:isins.map((isin,k)=>({isin,name:funds[k].name,rows:fractions.map(p=>partialPathNav136(v,g,ws,new Map(ws.map(w=>[w.signal,k])),costBps,p))}))};
  })};
}
function describePartialRotationNav136(v:Rat[][],funds:Array<{name:string;values:Map<string,Rat>}>,isins:string[],labels:string[],admission:ReturnType<typeof describeRotationAdmissionNav134>,coverage:ReturnType<typeof describeRotationCoverageNav135>){
 const original=partialCohortNav136(v,labels,isins,funds,isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN),admission);
 const base={decision:'NOT_ADMITTED_RESEARCH_ONLY' as const,admitToMotor:false,original};
 if(coverage.status!=='AVAILABLE')return {...base,extended:null};
 const subset=coverage.retained.map(k=>funds[isins.indexOf(k)]),ds=[...subset[0].values.keys()].filter(d=>subset.every(f=>f.values.has(d)));
 return {...base,extended:partialCohortNav136(subset.map(f=>ds.map(d=>f.values.get(d)!)),ds,coverage.retained,subset,coverage.retained.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN),coverage.extended.analysis)};
}

/** NAV137: separate static buy-and-hold counterfactual. Single initial
 * allocation, no rebalancing, no turnover or market-timing signal. Mark
 * both sleeves from their own start NAV, not from end-of-period weights.
 * Initial purchase and final mark assumed equal access, with no costs or
 * taxes; this is not broker verification or a recommendation. */
function staticAllocationCohortNav137(funds:Array<{name:string;values:Map<string,Rat>}>,isins:string[],labels:string[]){
 const g=isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN);
 const dates={start:labels[0],end:labels.at(-1)!,labels:labels.length,funds:isins.length};
 if(g<0)return {status:'MISSING_GLOBAL_CSV' as const,...dates};
 const ratios=funds.map(f=>labels.map(d=>div(f.values.get(d)!,f.values.get(labels[0])!)));
 const global=ratios[g];
 function markPath(marks:Rat[]){
  let peak=one,worst=one;
  for(const z of marks){if(cmp(z,peak)>0)peak=z;const dd=div(z,peak);if(cmp(dd,worst)<0)worst=dd;}
  return {end:marks.at(-1)!,worst};
 }
 const keep=markPath(global);
 const fractions=[25,50] as const;
 const rows=isins.flatMap((isin,k)=>k===g?[]:fractions.map(percent=>{
  const w=rat(BigInt(percent),100n),rest=rat(BigInt(100-percent),100n);
  const marks=global.map((z,j)=>add(mul(rest,z),mul(w,ratios[k][j])));
  const p=markPath(marks),saved=rat(p.worst.n*keep.worst.d-keep.worst.n*p.worst.d,p.worst.d*keep.worst.d),lost=rat(keep.end.n*p.end.d-p.end.n*keep.end.d,keep.end.d*p.end.d);
  return {isin,name:funds[k].name,initialOtherPct:percent,returnPct:decimal(pct(p.end)),excessVsKeepPp:decimal(pairedEpisodePp(p.end,keep.end)),
   maxDrawdownPct:decimal(pct(p.worst)),drawdownAvoidedPp:decimal(mul(saved,rat(100n))),
   returnLostPerDrawdownPp:saved.n>0n?decimal(div(lost,saved)):null,
   finalOtherPct:decimal(mul(div(mul(w,ratios[k].at(-1)!),p.end),rat(100n))),
   tradeoff:cmp(p.end,keep.end)>=0&&saved.n>0n?'LOWER_DD_NO_LOWER_RETURN' as const:saved.n>0n?'LOWER_DD_LOWER_RETURN' as const:'NO_DD_IMPROVEMENT' as const};
 }));
 return {status:'AVAILABLE' as const,...dates,keep:{isin:isins[g],returnPct:decimal(pct(keep.end)),maxDrawdownPct:decimal(pct(keep.worst))},rows};
}
export function inspectStaticCoreAllocationNav137(input:unknown,asOf:string){
 const parsed=parse(input,date(asOf)),isins=[...parsed.keys()].sort(),funds=isins.map(k=>parsed.get(k)!);
 const union=[...new Set(funds.flatMap(f=>[...f.values.keys()]))].sort(),labels=union.filter(d=>funds.every(f=>f.values.has(d)));
 if(labels.length<2)throw new Error('N/D: no hay dos fechas VL comunes');
 const original=staticAllocationCohortNav137(funds,isins,labels),c=coverageExtensionNav135(funds,isins,labels);
 return {scope:'DESCRIPTIVE_STATIC_ALLOCATION_ONLY' as const,decision:'NOT_ADMITTED_RESEARCH_ONLY' as const,admitToMotor:false,
  assumptions:{initialOtherPct:[25,50],rebalancing:false,subsequentTransfers:0,costsIncluded:false,taxIncluded:false,pointInTimeUniverseVerified:false,independentHoldoutVerified:false},
  original,extension:c.status==='AVAILABLE'?{excluded:c.excluded,earlierLabels:c.earlier,matched:staticAllocationCohortNav137(c.olderFunds,c.retained,labels),extended:staticAllocationCohortNav137(c.olderFunds,c.retained,c.extended)}:null};
}

/** Full common-label sample, no path search, investor capital, or route constraints.
 * The existing per-source row cap bounds intersection size by 10,000.
 * This intentionally leaves the 520-interval route budget unchanged. */
export function inspectFullCoreGlobalEpisodesNav130(input:unknown,asOf:string){
  const parsed=parse(input,date(asOf)),isins=[...parsed.keys()].sort(),funds=isins.map(k=>parsed.get(k)!);
  const union=[...new Set(funds.flatMap(f=>[...f.values.keys()]))].sort();
  const labels=union.filter(d=>funds.every(f=>f.values.has(d)));
  if(labels.length<2)throw new Error('N/D: no hay dos fechas VL comunes');
  const v=funds.map(f=>labels.map(d=>f.values.get(d)!));
  const admission=describeRotationAdmissionNav134(v,labels,isins,funds,isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN));
  const coverage=describeRotationCoverageNav135(funds,isins,labels);
  return {scope:'DESCRIPTIVE_FULL_COMMON_LABELS_ONLY' as const,start:labels[0],end:labels.at(-1)!,commonLabels:labels.length,
    excludedUnionLabels:union.length-labels.length,funds:isins.length,
    episodes:describeGlobalEpisodes(v,labels,isins,funds,isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN)),
    laggedCrossingNav132:describeLaggedCrossingNav132(v,labels,isins,funds,isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN)),
    holdingSensitivityNav133:describeHoldingSensitivityNav133(v,labels,isins,funds,isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN)),
    rotationAdmissionNav134:admission,
    rotationCoverageNav135:coverage,
    partialRotationNav136:describePartialRotationNav136(v,funds,isins,labels,admission,coverage)};
}
export function runCoreOracleResearch(input:unknown,request:OracleRequest) {
  const asOf=date(request.asOf),start=date(request.start),end=date(request.end);
  if(start>=end||end>asOf)throw new Error('Periodo inválido');
  const capital=positiveNav(request.capitalEur),s=request.scenario;
  integer(s.minimumHold,1,ORACLE_LIMITS.maxMinimumHold,'Permanencia');integer(s.delay,0,ORACLE_LIMITS.maxDelay,'Demora');integer(s.maxSwitches,0,ORACLE_LIMITS.maxSwitches,'Cambios');integer(s.costBps,0,ORACLE_LIMITS.maxCostBps,'Coste');
  const effort=integer(request.effortEurPerSwitch===undefined?0:request.effortEurPerSwitch,0,ORACLE_MAX_EFFORT_EUR,'Esfuerzo por cambio');
  const parsed=parse(input,asOf),isins=[...parsed.keys()].sort(),funds=isins.map(k=>parsed.get(k)!);
  const union=[...new Set(funds.flatMap(f=>[...f.values.keys()].filter(d=>d>=start&&d<=end)))].sort();
  const labels=union.filter(d=>funds.every(f=>f.values.has(d)));
  if(labels[0]!==start||labels.at(-1)!==end)throw new Error('N/D: ambas fechas deben ser VL comunes exactos');
  const N=labels.length-1;if(N>ORACLE_LIMITS.maxSelectedIntervals)throw new Error('Ventana superior a presupuesto de investigación: seleccione hasta 520 intervalos comunes');
  if(request.sensitivity!==undefined&&typeof request.sensitivity!=='boolean')throw new Error('Control de sensibilidad inválido');
  if(request.sensitivity&&(N>ORACLE_SENSITIVITY_LIMITS.maxIntervals||funds.length>ORACLE_SENSITIVITY_LIMITS.maxFunds||s.maxSwitches>ORACLE_SENSITIVITY_LIMITS.maxSwitches))throw new Error('Matriz: máximo 132 intervalos comunes, 4 fondos y 8 cambios; reduzca explícitamente la selección o desactive la matriz');
  const v=funds.map(f=>labels.map(d=>f.values.get(d)!));
  let ideal=one,freeCash=one,peak=one,dd=one,allNegative=0;
  const intervals:Array<{from:string;to:string;winners:string[];allNegative:boolean;calendarDays:number;excludedLabels:number;returnPct:string;capitalEur:string}>=[];
  for(let t=0;t<N;t++){
    const factors=v.map(p=>div(p[t+1],p[t]));let best=factors[0];
    for(const f of factors)if(cmp(f,best)>0)best=f;
    const winners=factors.map((f,k)=>cmp(f,best)===0?k:-1).filter(k=>k>=0);
    const loss=cmp(best,one)<0;allNegative+=loss?1:0;
    ideal=mul(ideal,best);freeCash=mul(freeCash,loss?one:best);
    if(cmp(ideal,peak)>0)peak=ideal;const rel=div(ideal,peak);if(cmp(rel,dd)<0)dd=rel;
    const from=labels[t],to=labels[t+1];
    intervals.push({from,to,winners:winners.map(k=>isins[k]),allNegative:loss,calendarDays:(Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/86400000,excludedLabels:union.filter(d=>d>from&&d<to).length,returnPct:decimal(pct(best)),capitalEur:decimal(mul(capital,ideal),2)});
  }
  const chosen=minimumSwitchWinnerPath(intervals.map(x=>x.winners),isins);
  const days=intervals.map((row,t)=>({...row,chosen:chosen[t]}));
  const switches=chosen.reduce((n,k,t)=>n+Number(t>0&&k!==chosen[t-1]),0);
  const holds=v.map(p=>div(p[N],p[0]));let bestHold=holds[0];for(const q of holds)if(cmp(q,bestHold)>0)bestHold=q;
  const equalHold=div(holds.reduce(add,rat(0n)),rat(BigInt(holds.length)));
  const opts=constrained(v,s,labels),opt=opts[s.maxSwitches],path=evaluatePath(v,opt.initial,opt.events,s,labels);
  if(cmp(path.capital,opt.optimum)!==0||cmp(opt.optimum,freeCash)>0||cmp(opt.optimum,bestHold)<0)throw new Error('Control interno del óptimo no superado');
  const euro=(q:Rat)=>decimal(mul(capital,q),2);
  const elapsedDays=(a:number,b:number)=>(Date.parse(labels[b]+'T00:00:00Z')-Date.parse(labels[a]+'T00:00:00Z'))/86400000;
  const makeFrontier=(options:ReturnType<typeof constrained>,scenario:OracleScenario)=>options.map((o,budget)=>{
    const p=evaluatePath(v,o.initial,o.events,scenario,labels),maximum=options[scenario.maxSwitches].optimum;
    if(cmp(p.capital,o.optimum)!==0||cmp(o.optimum,bestHold)<0||cmp(o.optimum,freeCash)>0||o.events.length>budget||(budget>0&&cmp(o.optimum,options[budget-1].optimum)<0)||p.holdIntervals.reduce((sum,n)=>sum+n,0)+p.cashIntervals!==N||p.cashIntervals!==o.events.reduce((sum,e)=>sum+e.entry-e.exit,0))throw new Error('Frontera inconsistente');
    let previousEntry=0,cashCalendarDays=0;
    const completedHoldingCalendarDays=o.events.map(e=>{
      const days=elapsedDays(previousEntry,e.exit);cashCalendarDays+=elapsedDays(e.exit,e.entry);previousEntry=e.entry;return days;
    });
    const finalHoldingCalendarDays=elapsedDays(previousEntry,N);
    if(completedHoldingCalendarDays.reduce((sum,n)=>sum+n,0)+finalHoldingCalendarDays+cashCalendarDays!==elapsedDays(0,N))throw new Error('Calendario de ruta inconsistente');
    return {budget,switches:o.events.length,cashIntervals:p.cashIntervals,holdingIntervals:p.holdIntervals,cashCalendarDays,completedHoldingCalendarDays,finalHoldingCalendarDays,finalEur:euro(o.optimum),returnPct:decimal(pct(o.optimum)),marginalEur:budget===0?null:euro(add(o.optimum,rat(-options[budget-1].optimum.n,options[budget-1].optimum.d))),shortfallToSelectedEur:euro(add(maximum,rat(-o.optimum.n,o.optimum.d)))};
  });
  // Terminal-equivalent personal effort, NOT money removed during a transfer.
  // Compare rounded terminal cents (the precision actually displayed).
  const selectEffort=(points:ReturnType<typeof makeFrontier>)=>{
    const cents=(x:string)=>BigInt(x.replace('.',''));
    const score=(p:typeof points[number])=>cents(p.finalEur)-BigInt(effort)*100n*BigInt(p.switches);
    const chosen=points.reduce((best,p)=>score(p)>score(best)||(score(p)===score(best)&&(p.switches<best.switches||(p.switches===best.switches&&p.budget<best.budget)))?p:best);
    return {...chosen,effortEurPerSwitch:effort,scoreEur:decimal(rat(score(chosen),100n),2),terminalShortfallEur:decimal(rat(cents(points.at(-1)!.finalEur)-cents(chosen.finalEur),100n),2)};
  };
  const frontier=makeFrontier(opts,s),effortTradeoff=selectEffort(frontier);
  // Audit the chosen paths at every common label, without changing the DP or
  // treating a cash interval as a fund return. Fee is applied at the exit label.
  const bestHoldIndex=holds.findIndex(q=>cmp(q,bestHold)===0);
  const times=timing(labels,s);
  const trace=(o:typeof opt)=>{
    let wealth=one,fees=rat(0n),k=o.initial,eventIndex=0,entryLabel=0,cashUntil=0,observedCash=0;
    const rows=[];
    const drawdownPoints:OracleDrawdownPoint[]=[{date:labels[0],phase:'VL',balance:one}];
    for(let i=0;i<N;i++){
      const before=wealth;
      const event=o.events[eventIndex];let fee=rat(0n),transferTo:string|null=null;
      if(event?.exit===i){
        if(i<cashUntil||i<times.exit[entryLabel]||event.destination===k||event.entry!==times.entry[i])throw new Error('Traza de traspaso inconsistente');
        fee=mul(wealth,rat(BigInt(s.costBps),10000n));fees=add(fees,fee);
        wealth=mul(wealth,rat(BigInt(10000-s.costBps),10000n));
        if(fee.n>0n)drawdownPoints.push({date:labels[i],phase:'EXIT_FEE',balance:wealth});
        transferTo=isins[event.destination];k=event.destination;entryLabel=event.entry;cashUntil=event.entry;eventIndex++;
      }
      const inCash=i<cashUntil;
      if(inCash)observedCash++;
      const factor=inCash?one:div(v[k][i+1],v[k][i]);
      wealth=mul(wealth,factor);
      drawdownPoints.push({date:labels[i+1],phase:'VL',balance:wealth});
      rows.push({from:labels[i],to:labels[i+1],calendarDays:elapsedDays(i,i+1),fundIsin:inCash?null:isins[k],transferTo,openingEur:euro(before),feeEur:euro(fee),intervalReturnPct:decimal(pct(factor)),closingEur:euro(wealth),bestHoldEur:euro(div(v[bestHoldIndex][i+1],v[bestHoldIndex][0]))});
    }
    const reviewed=evaluatePath(v,o.initial,o.events,s,labels);
    if(cmp(wealth,o.optimum)!==0||eventIndex!==o.events.length||observedCash!==reviewed.cashIntervals)throw new Error('Traza no coincide con el óptimo');
    const drawdown=exactOracleDrawdownNav125(drawdownPoints);
    if(drawdown.maxDrawdownPct!==decimal(pct(reviewed.dd)))throw new Error('NAV125 DD no coincide con ruta');
    return {trace:{initialIsin:isins[o.initial],bestHoldIsin:isins[bestHoldIndex],totalFeesEur:euro(fees),finalEur:euro(wealth),rows},drawdown};
  };
  const maximumTrace=trace(opt),chosenEffortTrace=trace(opts[effortTradeoff.budget]);
  const constrainedTrace=maximumTrace.trace,effortTrace=chosenEffortTrace.trace;
  const globalIndex=isins.indexOf(CORE_ORACLE_FIXED_GLOBAL_ISIN);
  const fixedGlobalTraceNav126=globalIndex<0?null:{isin:CORE_ORACLE_FIXED_GLOBAL_ISIN,rows:labels.map((date,i)=>({date,capitalEur:euro(div(v[globalIndex][i],v[globalIndex][0]))}))};
  const drawdownComparisonNav125={scope:'EXACT_RETROSPECTIVE_COMMON_LABELS_AND_EXIT_FEES' as const,
    global:globalIndex<0?null:exactOracleDrawdownNav125(labels.map((label,i)=>({date:label,phase:'VL',balance:v[globalIndex][i]}))),
    maximum:maximumTrace.drawdown,effort:chosenEffortTrace.drawdown};
  // Same declared-label episode for every included fund, never each fund's
  // own peak. A rebound from the Global trough is not recovery of its peak.
  const globalEpisodeNav127=(()=>{
    const global=drawdownComparisonNav125.global;
    if(!global)return {status:'MISSING_GLOBAL_CSV' as const};
    if(!global.peak||!global.trough)return {status:'NO_GLOBAL_DRAWDOWN' as const};
    const p=labels.indexOf(global.peak.date),t=labels.indexOf(global.trough.date);
    if(p<0||t<=p)throw Error('NAV127_EPISODE_LABELS');
    const horizons=[5,20,60].map(h=>({intervals:h,date:labels[t+h]??null}));
    const loss=v.map(prices=>div(prices[t],prices[p]));
    const globals=loss[globalIndex];
    const best=(values:Rat[])=>{const maximum=values.reduce((a,b)=>cmp(a,b)>=0?a:b);return isins.filter((_,k)=>cmp(values[k],maximum)===0);};
    return {status:'AVAILABLE' as const,peak:labels[p],trough:labels[t],horizons,bestDuringDecline:best(loss),
      bestRebounds:horizons.map(({intervals,date})=>date===null?null:best(v.map(prices=>div(prices[t+intervals],prices[t])))),
      rows:isins.map((isin,k)=>({isin,name:funds[k].name,episodeReturnPct:decimal(pct(loss[k])),
        differenceVsGlobalPp:decimal(add(pct(loss[k]),rat(-pct(globals).n,pct(globals).d))),
        ownMaxDrawdownPct:exactOracleDrawdownNav125(labels.map((label,i)=>({date:label,phase:'VL',balance:v[k][i]}))).maxDrawdownPct,
        rebounds:horizons.map(({intervals,date})=>date===null?null:{fromTroughPct:decimal(pct(div(v[k][t+intervals],v[k][t]))),fromPeakPct:decimal(pct(div(v[k][t+intervals],v[k][p])))})
      }))};
  })();
  const globalEpisodesNav128=describeGlobalEpisodes(v,labels,isins,funds,globalIndex);
  // Only for the explicit natural-day model. Hold the selected path fixed;
  // inspect the declared destination calendar without repricing anything.
  const gapEvidence=(o:typeof opt)=>{
    let k=o.initial;
    const rows=o.events.map(e=>{
      const row=calendarTransferGapNav120(isins[k],isins[e.destination],labels[e.exit],labels[e.entry],s.delay,[...funds[e.destination].values.keys()]);
      k=e.destination;return row;
    });
    return {rows,summary:summarizeCalendarTransferGapsNav120(rows)};
  };
  const calendarTransferEvidence=s.timingUnit==='CALENDAR_DAYS'?{
    scope:'DECLARED_DESTINATION_LABELS_NOT_EXECUTION' as const,
    maximum:gapEvidence(opt),effort:gapEvidence(opts[effortTradeoff.budget])
  }:undefined;
  const sensitivity=request.sensitivity?ORACLE_SENSITIVITY_LIMITS.holds.flatMap(minimumHold=>ORACLE_SENSITIVITY_LIMITS.delays.map(delay=>{
    const scenario={...s,minimumHold,delay};
    const options=minimumHold===s.minimumHold&&delay===s.delay?opts:constrained(v,scenario,labels);
    const points=makeFrontier(options,scenario),best=options[s.maxSwitches];
    return {minimumHold,delay,maxSwitches:s.maxSwitches,costBps:s.costBps,frontier:points,effortTradeoff:selectEffort(points),gainOverBestHoldEur:euro(add(best.optimum,rat(-bestHold.n,bestHold.d)))};
  })):null;
  return {
    patterns:previousLabelPatterns(v,isins,days.map(d=>d.winners)),frontier,effortTradeoff,sensitivity,constrainedTrace,effortTrace,drawdownComparisonNav125,fixedGlobalTraceNav126,globalEpisodeNav127,globalEpisodesNav128,
    ...(calendarTransferEvidence?{calendarTransferEvidence}:{}),
    scope:'RETROSPECTIVE_RESEARCH_ONLY' as const, declaredSourceOnly:true, brokerHistoricalAvailabilityVerified:false, tradeAuthorized:false, causalPrediction:false, fiscalityIncluded:false,
    start,end,intervals:N,commonLabels:labels.length,excludedUnionLabels:union.filter(d=>!labels.includes(d)),
    coverage:{catalogueCount:oracleCatalogue.length,included:isins.map((isin,k)=>({isin,name:funds[k].name,sourceLabel:funds[k].sourceLabel,declaredSourceSha256:funds[k].sourceSha256,missingUnionLabels:union.filter(d=>!funds[k].values.has(d)).length})),missingCatalogue:oracleCatalogue.filter(x=>!isins.includes(x.isin))},
    ideal:{finalEur:euro(ideal),returnPct:decimal(pct(ideal)),maxDrawdownPct:decimal(pct(dd)),switches,allNegativeIntervals:allNegative,tieIntervals:days.filter(d=>d.winners.length>1).length,days},
    comparisons:{freeCashOracleEur:euro(freeCash),bestHoldEur:euro(bestHold),equalInitialHoldEur:euro(equalHold),holds:isins.map((isin,k)=>({isin,finalEur:euro(holds[k]),returnPct:decimal(pct(holds[k]))}))},
    constrained:{scenario:{...s},finalEur:euro(opt.optimum),returnPct:decimal(pct(opt.optimum)),maxDrawdownPct:decimal(pct(path.dd)),switches:opt.events.length,cashIntervals:path.cashIntervals,holdingIntervals:path.holdIntervals,initial:isins[opt.initial],events:opt.events.map(e=>({exit:labels[e.exit],entry:labels[e.entry],destination:isins[e.destination]}))}
  };
}
