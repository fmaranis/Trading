import React,{useEffect,useMemo,useRef,useState} from 'react';
import { inspectStaticCoreAllocationNav137, inspectFullCoreGlobalEpisodesNav130, ORACLE_RESEARCH_FORMAT, oracleCatalogue, ORACLE_LIMITS, ORACLE_MAX_EFFORT_EUR, ORACLE_SENSITIVITY_LIMITS, inspectCoreOracleCoverage, coreOracleCoverageWindow, type OracleImportedDataset, type OracleRequest, type runCoreOracleResearch } from '../investment/research/coreOracleResearch';

import type {CoreOracleHistoryKind,CoreOracleHistoryResponse} from '../workers/coreOracleHistoryResearch.worker';
import {readLocalCorePackageNav129} from '../investment/research/coreOracleLocalPackageNav129';
import {CoreOraclePathChart} from './CoreOraclePathChart';
import {CoreOracleGlobalEpisodesNav128} from './CoreOracleGlobalEpisodesNav128';
import {CoreOracleStaticAllocationNav137} from './CoreOracleStaticAllocationNav137';
import {CoreOraclePartialRotationNav136} from './CoreOraclePartialRotationNav136';
import {CoreOracleSavedConclusionNav176} from './CoreOracleSavedConclusionNav176';
import {CoreOracleSavedReplayEvidenceNav181} from './CoreOracleSavedReplayEvidenceNav181';
import {CoreOracleRotationCoverageNav135} from './CoreOracleRotationCoverageNav135';
import {CoreOracleRotationAdmissionNav134} from './CoreOracleRotationAdmissionNav134';
import {CoreOracleHoldingSensitivityNav133} from './CoreOracleHoldingSensitivityNav133';
import {CoreOracleLaggedCrossingNav132} from './CoreOracleLaggedCrossingNav132';
import {CoreOracleGlobalEpisodeNav127} from './CoreOracleGlobalEpisodeNav127';
import {CoreOracleDrawdownNav125} from './CoreOracleDrawdownNav125';
import {CoreOracleFixedGlobalNav124} from './CoreOracleFixedGlobalNav124';
import {CoreOracleEffortBandsNav123} from './CoreOracleEffortBandsNav123';
import {CoreOracleCalendarGapNav120} from './CoreOracleCalendarGapNav120';
import {CoreIssuerCalendar2027} from './CoreIssuerCalendar2027';
import {CorePriorLabelEvidence} from './CorePriorLabelEvidence';
import {CoreWinnerEightEvidence} from './CoreWinnerEightEvidence';
import {CoreEconomicGapEvidence} from './CoreEconomicGapEvidence';
import {CoreAccountingEvidence} from './CoreAccountingEvidence';
import {CoreDrawdownEpisodeEvidence} from './CoreDrawdownEpisodeEvidence';
import {CoreCausalReadinessNav91} from './CoreCausalReadinessNav91';
import {CoreDirectionalCalendarEvidence} from './CoreDirectionalCalendarEvidence';
type Result=ReturnType<typeof runCoreOracleResearch>;
const today=()=>new Date().toISOString().slice(0,10);
const fmt=(x:string)=>Number.isFinite(Number(x))?Number(x).toLocaleString('es-ES',{maximumFractionDigits:2,minimumFractionDigits:2}):x;
const num=(name:string,value:string,set:(v:string)=>void,min:number,max:number)=><label className="text-xs text-slate-400">{name}<input aria-label={name} type="number" min={min} max={max} step="1" value={value} onChange={e=>set(e.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2 text-white"/></label>;
export async function readCoreOracleCsvFiles(files:File[]):Promise<OracleImportedDataset>{
  if(files.length<2||files.length>oracleCatalogue.length||files.reduce((s,f)=>s+f.size,0)>5_000_000)throw new Error('Seleccione entre 2 y 8 CSV del catálogo (máximo 5 MB en total)');
  const series:OracleImportedDataset['series']=[];
  for(const file of files){
    const isin=file.name.match(/^([A-Z0-9]{12})\.csv$/i)?.[1]?.toUpperCase();
    if(!isin||!oracleCatalogue.some(f=>f.isin===isin)||series.some(f=>f.isin===isin))throw new Error('Nombre esperado ISIN.csv; no se admiten duplicados ni fondos fuera del core');
    const bytes=await file.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(x=>x.toString(16).padStart(2,'0')).join('');
    const lines=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/^\uFEFF/,'').trimEnd().split(/\r?\n/);
    const header=lines.shift();
    if(header!=='date,nav_eur'||lines.length<2||lines.length>ORACLE_LIMITS.maxSourceRowsPerFund)throw new Error('CSV esperado: date,nav_eur; fechas ISO y VL decimales en EUR');
    const observations=lines.map(line=>{
      const match=line.match(/^(\d{4}-\d{2}-\d{2}),(\d{1,12}(?:\.\d{1,12})?)$/);
      if(!match)throw new Error('Fila CSV inválida; no se adivina la divisa o el VL');
      return {date:match[1],nav:match[2]};
    });
    series.push({isin,currency:'EUR',sourceLabel:file.name,sourceSha256:hash,observations});
  }
  return {format:ORACLE_RESEARCH_FORMAT,series};
}
export function CoreOracleResearchPanel(){
  const [dataset,setDataset]=useState<OracleImportedDataset|null>(null);
  const [coverage,setCoverage]=useState<ReturnType<typeof inspectCoreOracleCoverage>|null>(null);
  const [start,setStart]=useState(''),[end,setEnd]=useState(''),[capital,setCapital]=useState('10000');
  const [hold,setHold]=useState('20'),[delay,setDelay]=useState('3'),[budget,setBudget]=useState('4'),[cost,setCost]=useState('10');
  const [sensitivity,setSensitivity]=useState(false);
  const [calendarDays,setCalendarDays]=useState(false);
  const [effort,setEffort]=useState('0');
  const [calculating,setBusy]=useState(false),[importing,setImporting]=useState(false),[error,setError]=useState(''),[result,setResult]=useState<Result|null>(null);
  const [historyKind,setHistoryKind]=useState<CoreOracleHistoryKind|null>(null);
  const busy=calculating||importing||historyKind!==null;
  const [fullEpisodes,setFullEpisodes]=useState<ReturnType<typeof inspectFullCoreGlobalEpisodesNav130>|null>(null),[fullError,setFullError]=useState('');
  const [staticAllocation,setStaticAllocation]=useState<ReturnType<typeof inspectStaticCoreAllocationNav137>|null>(null),[staticError,setStaticError]=useState('');
  const worker=useRef<Worker|null>(null),generation=useRef(0),importGeneration=useRef(0),importingRef=useRef(false),historyWorker=useRef<Worker|null>(null),historyGeneration=useRef(0);
  function invalidate(){generation.current++;worker.current?.terminate();worker.current=null;setResult(null);setBusy(false);setError('');}
  useEffect(()=>()=>{generation.current++;importGeneration.current++;historyGeneration.current++;importingRef.current=false;worker.current?.terminate();worker.current=null;historyWorker.current?.terminate();historyWorker.current=null;},[]);
  function cancelHistory(){historyGeneration.current++;historyWorker.current?.terminate();historyWorker.current=null;setHistoryKind(null);}
  function cancelImport(){importGeneration.current++;importingRef.current=false;setImporting(false);setError('');}
  const change=(setter:(v:string)=>void)=>(value:string)=>{invalidate();setter(value);};
  async function loadFiles(files:File[],packageMode=false){
    invalidate();cancelHistory();setFullEpisodes(null);setFullError('');setStaticAllocation(null);setStaticError('');const gen=++importGeneration.current;importingRef.current=true;setDataset(null);setCoverage(null);setStart('');setEnd('');setImporting(true);
    try {
      const local=packageMode?await readLocalCorePackageNav129(files[0],oracleCatalogue.length):null;
      if(gen!==importGeneration.current)return;
      const loaded=await readCoreOracleCsvFiles(local?local.files:files);if(gen!==importGeneration.current)return;
      if(local)loaded.series=loaded.series.map(s=>({...s,sourceLabel:local.labels.get(s.isin)??s.sourceLabel}));
      const evidence=inspectCoreOracleCoverage(loaded,today()),common=evidence.commonLabels;
      if(common.length<2)throw new Error('No hay dos fechas VL comunes');
      setDataset(loaded);setCoverage(evidence);setStart(common[Math.max(0,common.length-128)]);setEnd(common.at(-1)!);
    }catch(e){if(gen===importGeneration.current)setError(e instanceof Error?e.message:'No se pudo leer el CSV');}
    finally{if(gen===importGeneration.current){importingRef.current=false;setImporting(false);}}
  }
  const window=useMemo(()=>coverage?coreOracleCoverageWindow(coverage,start,end):null,[coverage,start,end]);
  function calculate(){
    if(!dataset||busy||importingRef.current||worker.current||historyWorker.current)return;
    if(!window?.exactEndpoints){setError('N/D: ambas fechas deben ser VL comunes exactos');return;}
    invalidate();const gen=generation.current;setBusy(true);
    if(![hold,delay,budget,cost,effort].every(v=>/^\d+$/.test(v))){setError('Introduce números enteros en los controles de escenario');setBusy(false);return;}
    const request:OracleRequest={start,end,asOf:today(),capitalEur:capital,scenario:{minimumHold:Number(hold),delay:Number(delay),maxSwitches:Number(budget),costBps:Number(cost),...(calendarDays?{timingUnit:'CALENDAR_DAYS' as const}:{})},sensitivity,effortEurPerSwitch:Number(effort)};
    try {
      const w=new Worker(new URL('../workers/coreOracleResearch.worker.ts',import.meta.url),{type:'module'});worker.current=w;
      const done=()=>{w.terminate();if(worker.current===w)worker.current=null;if(gen===generation.current)setBusy(false);};
      w.onmessage=(event:MessageEvent<{ok:boolean;result?:Result;error?:string}>)=>{
        if(gen===generation.current){if(event.data.ok&&event.data.result)setResult(event.data.result);else setError(event.data.error??'No se pudo calcular');}
        done();
      };
      w.onerror=()=>{if(gen===generation.current)setError('No se pudo ejecutar el cálculo local');done();};w.postMessage({dataset,request});
    }catch(e){worker.current?.terminate();worker.current=null;setError(e instanceof Error?e.message:'No se pudo iniciar el cálculo');setBusy(false);}
  }
  function analyzeHistory(kind:CoreOracleHistoryKind){
    if(!dataset||busy||importingRef.current||worker.current||historyWorker.current)return;
    const gen=++historyGeneration.current;
    const fail=(message:string)=>{if(kind==='FULL_EPISODES')setFullError(message);else setStaticError(message);};
    if(kind==='FULL_EPISODES'){setFullError('');setFullEpisodes(null);}else{setStaticError('');setStaticAllocation(null);}
    setHistoryKind(kind);
    try {
      const w=new Worker(new URL('../workers/coreOracleHistoryResearch.worker.ts',import.meta.url),{type:'module'});historyWorker.current=w;
      const done=()=>{w.terminate();if(historyWorker.current===w)historyWorker.current=null;if(gen===historyGeneration.current)setHistoryKind(null);};
      w.onmessage=(event:MessageEvent<CoreOracleHistoryResponse>)=>{
        if(gen===historyGeneration.current){
          const data=event.data;
          if(!data||data.kind!==kind)fail('Respuesta incompatible del análisis histórico');
          else if(data.ok===false)fail(data.error);
          else if(data.kind==='FULL_EPISODES')setFullEpisodes(data.result);
          else setStaticAllocation(data.result);
        }
        done();
      };
      w.onerror=()=>{if(gen===historyGeneration.current)fail('No se pudo ejecutar el análisis local');done();};
      w.onmessageerror=()=>{if(gen===historyGeneration.current)fail('No se pudo leer el resultado local');done();};
      w.postMessage({kind,dataset,asOf:today()});
    }catch(e){historyWorker.current?.terminate();historyWorker.current=null;fail(e instanceof Error?e.message:'No se pudo iniciar el análisis');setHistoryKind(null);}
  }
  const metrics=(heading:string,final:string,ret:string,switches:number,dd:string,extra?:string)=><div className="rounded-xl border border-slate-700 bg-slate-950/60 p-3"><h4 className="text-xs font-bold text-slate-200">{heading}</h4><div className="mt-2 text-xl font-bold text-white">{fmt(final)} €</div><div className="text-xs text-slate-300">{fmt(ret)} % · {switches} cambios · DD {fmt(dd)} %</div>{extra&&<p className="mt-2 text-xs text-amber-200">{extra}</p>}</div>;
  return <section className="mt-5 rounded-2xl border border-violet-500/30 bg-slate-900 p-4" aria-label="Camino óptimo retrospectivo">
    <h3 className="text-sm font-bold text-white">Camino óptimo retrospectivo · investigación</h3>
    <p className="mt-1 text-xs text-amber-200">Conoce el futuro: no reproduce órdenes ejecutables, no genera señales ni cambia el motor. Los plazos y costes son hipótesis, no condiciones del bróker. No incluye fiscalidad.</p>
    <CoreOracleSavedConclusionNav176/>
    <CoreOracleSavedReplayEvidenceNav181/>
    <p className="mt-2 text-xs text-slate-400">Importa CSV locales del catálogo core con nombre ISIN.csv y cabecera date,nav_eur. Metadatos de origen y divisa declarados, no verificados por Custodia. No se suben ni se guardan.</p>
    <input aria-label="Importar CSV de indexados core" type="file" accept=".csv,text/csv" multiple onChange={(e:React.ChangeEvent<HTMLInputElement>)=>{const input:HTMLInputElement=e.currentTarget;const files=Array.from(input.files??[]);input.value='';void loadFiles(files);}} className="mt-2 block w-full text-xs text-slate-300"/>
    <label className="mt-2 block text-xs text-slate-300">O cargar un único paquete JSON de históricos locales (2–8 CSV incorporados)<input aria-label="Importar paquete local de indexados core" type="file" accept=".json,application/json" onChange={e=>{const input=e.currentTarget;const f=input.files?.[0];input.value='';if(f)void loadFiles([f],true)}} className="mt-1 block w-full text-xs text-slate-300"/></label>
    <p className="mt-1 text-xs text-slate-400">Comprobación SHA-256 de cada CSV antes de leerlo. No se envían datos ni se certifica su origen, elegibilidad del bróker u hora de publicación. Un histórico ya estudiado no constituye una muestra fuera de muestra.</p>
    <div className="mt-2 text-xs text-slate-400">Cobertura declarada: {dataset?.series.length??0}/{oracleCatalogue.length} fondos del catálogo. Selección inicial: últimas 128 etiquetas comunes; puedes cambiar las fechas. Presupuesto: {ORACLE_LIMITS.maxSelectedIntervals} intervalos por cálculo. Los periodos largos pueden tardar más.</div>
    {coverage&&<button type="button" disabled={busy} onClick={()=>{invalidate();const common=coverage.commonLabels;setStart(common[Math.max(0,common.length-1-ORACLE_LIMITS.maxSelectedIntervals)]);setEnd(common.at(-1)!);setSensitivity(false);}} className="mt-2 text-xs text-violet-300 underline disabled:opacity-40">Seleccionar últimos {Math.min(ORACLE_LIMITS.maxSelectedIntervals,coverage.commonLabels.length-1)} intervalos comunes (sin matriz)</button>}
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <label className="text-xs text-slate-400">Desde<input aria-label="Desde VL común" type="date" disabled={importing||!dataset} value={start} onChange={e=>change(setStart)(e.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2 text-white"/></label>
      <label className="text-xs text-slate-400">Hasta<input aria-label="Hasta VL común" type="date" disabled={importing||!dataset} value={end} onChange={e=>change(setEnd)(e.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2 text-white"/></label>
      <label className="text-xs text-slate-400">Capital €<input aria-label="Capital de investigación" type="number" min="0.01" value={capital} onChange={e=>change(setCapital)(e.target.value)} className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2 text-white"/></label>
      <label className="text-xs text-slate-400">Unidad de permanencia y demora<select aria-label="Unidad temporal del camino óptimo" value={calendarDays?'calendar':'intervals'} onChange={e=>{invalidate();setCalendarDays(e.target.value==='calendar');}} className="mt-1 w-full rounded border border-slate-700 bg-slate-950 p-2 text-white"><option value="intervals">Intervalos de VL común</option><option value="calendar">Días naturales (mínimo)</option></select></label>
      {num(calendarDays?'Permanencia mínima (días naturales)':'Permanencia mínima (intervalos)',hold,change(setHold),1,260)}
      {num(calendarDays?'Traspaso en efectivo (días naturales mínimos)':'Traspaso en efectivo (intervalos)',delay,change(setDelay),0,30)}
      {num('Máximo de cambios en el periodo',budget,change(setBudget),0,20)}
      {num('Coste total por cambio (pb)',cost,change(setCost),0,1000)}
      {num('Esfuerzo manual equivalente €/cambio',effort,change(setEffort),0,ORACLE_MAX_EFFORT_EUR)}
    </div>
    {calendarDays&&<p className="mt-2 text-xs text-amber-200">La salida sólo puede ocurrir cuando vence la permanencia mínima; la entrada se simula en el primer VL común en o después de la fecha mínima de traspaso. Los fines de semana y huecos pueden alargarla. No se inventan VL ni se supone disponibilidad del bróker.</p>}
    <label className="mt-3 flex items-start gap-2 text-xs text-slate-300"><input aria-label="Calcular matriz de permanencias y plazos" type="checkbox" checked={sensitivity} onChange={e=>{invalidate();setSensitivity(e.target.checked);}}/><span>Calcular también la matriz de permanencias (5, 10, 20, 40 y 60) y plazos (1, 3, 5 y 8 {calendarDays?'días naturales mínimos':'intervalos comunes'}). Mismos costes y presupuesto máximo. Máximo {ORACLE_SENSITIVITY_LIMITS.maxIntervals} intervalos, {ORACLE_SENSITIVITY_LIMITS.maxFunds} fondos y {ORACLE_SENSITIVITY_LIMITS.maxSwitches} cambios; sin recortes automáticos.</span></label>
    {coverage&&<details open className="mt-3 rounded-lg border border-slate-700 p-3 text-xs text-slate-300" aria-label="Cobertura real del CSV declarado"><summary className="cursor-pointer font-bold">Comprobar cobertura antes de calcular</summary>
      <p className="mt-2">{coverage.commonLabels.length} VL comunes en los archivos · {coverage.unionLabels.length} etiquetas distintas observadas. No se conoce si faltan sesiones a todos los fondos ni cuándo se publicaron los VL.</p>
      {window&&<><p className="mt-2">Ventana: {window.commonLabels} VL comunes · {window.intervals} intervalos · {window.excludedUnionLabels} etiquetas observadas que no comparten todos · intervalo natural máximo {window.longestCalendarGap??'N/D'} días.</p>{!window.exactEndpoints&&<p role="status" className="mt-2 text-amber-200">N/D: ambas fechas deben ser VL comunes exactos. No se extrapola ni se recorta la ventana.</p>}
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr>{['ISIN','Primer VL','Último VL','Etiquetas en ventana','Ausentes de la unión'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{window.funds.map(f=><tr key={f.isin}>{[f.isin,f.first,f.last,f.labelsInWindow,f.missingUnionLabels].map((x,i)=><td key={i} className="border-t border-slate-700 p-1">{x}</td>)}</tr>)}</tbody></table></div></>}
    </details>}
    {dataset&&coverage&&<section aria-label="Histórico completo de caídas Global" className="mt-3 rounded-lg border border-sky-700/60 p-3 text-xs text-slate-300">
      <h4 className="font-bold text-white">Resistencia y rebote en todo el histórico</h4>
      <p className="mt-1">Estudia todas las fechas VL comunes importadas ({coverage.commonLabels.length}), sin calcular caminos óptimos ni cambiar la ventana de simulación. No hay operaciones reales ni cambios en la cartera; los ensayos de rotación aplican costes hipotéticos declarados.</p>
      <button type="button" disabled={busy} onClick={()=>analyzeHistory('FULL_EPISODES')} className="mt-2 rounded border border-sky-500/40 px-3 py-2 text-sky-200 disabled:opacity-40">{historyKind==='FULL_EPISODES'?'Analizando todo el histórico…':'Analizar todo el histórico (sin camino óptimo)'}</button>
      <div className="mt-2"><button type="button" disabled={busy} onClick={()=>analyzeHistory('STATIC_ALLOCATION')} className="rounded border border-emerald-500/40 px-3 py-2 text-emerald-200 disabled:opacity-40">{historyKind==='STATIC_ALLOCATION'?'Analizando diversificación…':'Comparar diversificación inicial sin traspasos'}</button></div>
      {historyKind&&<div role="status" className="mt-2 text-sky-200">Análisis local en curso. Puedes seguir usando la aplicación. <button type="button" onClick={cancelHistory} className="rounded border border-slate-600 px-3 py-2 text-slate-200">Cancelar análisis histórico</button></div>}
      {staticError&&<p role="alert" className="mt-2 text-rose-300">{staticError}</p>}
      {staticAllocation&&<CoreOracleStaticAllocationNav137 data={staticAllocation}/>}
      {fullError&&<p role="alert" className="mt-2 text-rose-300">{fullError}</p>}
      {fullEpisodes&&<div aria-label="Resultado de histórico completo NAV130" className="mt-2">
        <p>{fullEpisodes.start} → {fullEpisodes.end} · {fullEpisodes.commonLabels} VL comunes · {fullEpisodes.funds} fondos · {fullEpisodes.excludedUnionLabels} etiquetas observadas no comunes excluidas.</p>
        <CoreOracleRotationAdmissionNav134 data={fullEpisodes.rotationAdmissionNav134}/>
        <CoreOraclePartialRotationNav136 data={fullEpisodes.partialRotationNav136}/>
        <CoreOracleRotationCoverageNav135 data={fullEpisodes.rotationCoverageNav135} base={fullEpisodes.rotationAdmissionNav134} start={fullEpisodes.start} end={fullEpisodes.end} labels={fullEpisodes.commonLabels} funds={fullEpisodes.funds}/>
        <CoreOracleGlobalEpisodesNav128 data={fullEpisodes.episodes}/>
        <CoreOracleLaggedCrossingNav132 data={fullEpisodes.laggedCrossingNav132}/>
        <CoreOracleHoldingSensitivityNav133 data={fullEpisodes.holdingSensitivityNav133}/>
      </div>}
    </section>}
    <CorePriorLabelEvidence/>
    <CoreWinnerEightEvidence/>
    <CoreEconomicGapEvidence/>
    <CoreAccountingEvidence/>
    <CoreDrawdownEpisodeEvidence/>
    <CoreIssuerCalendar2027 isins={dataset?.series.map(s=>s.isin)??[]} hold={hold} delay={delay} calendarDays={calendarDays}/>
    <CoreDirectionalCalendarEvidence/>
    <CoreCausalReadinessNav91/>
    <button type="button" disabled={!dataset||busy||!start||!end} onClick={calculate} className="mt-3 rounded-lg border border-violet-500/40 bg-violet-500/10 px-4 py-2 text-xs font-bold text-violet-200 disabled:opacity-40">{importing?'Leyendo históricos…':calculating?'Calculando…':historyKind?'Análisis histórico en curso':'Comparar ambos caminos'}</button>{importing&&<button type="button" onClick={cancelImport} className="ml-2 mt-3 rounded-lg border border-slate-600 px-4 py-2 text-xs text-slate-200">Cancelar lectura</button>}{dataset&&calculating&&<button type="button" onClick={invalidate} className="ml-2 mt-3 rounded-lg border border-slate-600 px-4 py-2 text-xs text-slate-200">Cancelar cálculo</button>}
    {error&&<p role="alert" className="mt-2 text-xs text-rose-300">{error}</p>}
    {result&&<div className="mt-4">
      <div className="grid gap-3 sm:grid-cols-2">{metrics('Ideal por intervalo VL común, siempre invertido',result.ideal.finalEur,result.ideal.returnPct,result.ideal.switches,result.ideal.maxDrawdownPct,'Sin costes ni demoras; conoce cada ganador. Entre empates exactos, el mínimo de cambios.')}{metrics('Restringido por permanencia y traspaso',result.constrained.finalEur,result.constrained.returnPct,result.constrained.switches,result.constrained.maxDrawdownPct,`${result.constrained.cashIntervals} intervalos VL · ${result.frontier.at(-1)!.cashCalendarDays} días naturales en efectivo sin remuneración. Puede superar al ideal invertido por conocer las caídas futuras.`)}</div>
      <CoreOraclePathChart result={result}/>
      {result.calendarTransferEvidence&&<CoreOracleCalendarGapNav120 evidence={result.calendarTransferEvidence}/>}
      <CoreOracleFixedGlobalNav124 result={result}/>
      <CoreOracleDrawdownNav125 comparison={result.drawdownComparisonNav125}/>
      <CoreOracleGlobalEpisodeNav127 episode={result.globalEpisodeNav127}/>
      <CoreOracleGlobalEpisodesNav128 data={result.globalEpisodesNav128}/>
      <p className="mt-3 text-xs text-slate-300">Mejor fondo mantenido ex post: {fmt(result.comparisons.bestHoldEur)} € · Reparto igual inicial: {fmt(result.comparisons.equalInitialHoldEur)} € · oráculo con efectivo libre (inalcanzable): {fmt(result.comparisons.freeCashOracleEur)} €.</p>
      <p className="mt-2 text-xs text-slate-400">{result.commonLabels} fechas VL comunes · {result.excludedUnionLabels.length} etiquetas no comunes descartadas · {result.ideal.tieIntervals} empates. No son fechas de publicación ni ejecución.</p>
      <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Comparadores de mantenimiento individual</summary><ul className="mt-2">{result.comparisons.holds.map(h=><li key={h.isin}>{h.isin} · {fmt(h.finalEur)} € ({fmt(h.returnPct)} %)</li>)}</ul></details>
      <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Recorrido restringido y capital durante los traspasos</summary>
        <p className="mt-2 text-amber-200">Desglose retrospectivo por VL común. El coste monetario se deduce al salir; mientras hay traspaso, el efectivo no gana ni pierde. Un coste de esfuerzo no se descuenta del capital. Las cifras se muestran redondeadas, el cálculo usa precisión exacta.</p>
        {([{name:'Máximo capital final',trace:result.constrainedTrace},{name:'Máxima puntuación por esfuerzo',trace:result.effortTrace}]).map(({name,trace})=><details key={name} className="mt-2" open={name==='Máximo capital final'}><summary className="cursor-pointer">{name} · {fmt(trace.finalEur)} €</summary>
          <p className="mt-2">Fondo inicial {trace.initialIsin}; coste monetario acumulado {fmt(trace.totalFeesEur)} €. Referencia: mantener {trace.bestHoldIsin} (mejor fondo elegido ex post).</p>
          <div className="mt-2 max-h-72 overflow-auto"><table className="w-full text-left" aria-label={name+' por intervalo'}><thead><tr>{['VL común','Días','Posición durante intervalo','Salida hacia','Inicio €','Coste €','Retorno posición %','Final €','Mantener €'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{trace.rows.map(d=><tr key={d.to} className="border-t border-slate-700">{[d.from+' → '+d.to,d.calendarDays,d.fundIsin??'Efectivo en tránsito',d.transferTo??'—',fmt(d.openingEur),fmt(d.feeEur),fmt(d.intervalReturnPct),fmt(d.closingEur),fmt(d.bestHoldEur)].map((cell,i)=><td key={i} className="p-1">{cell}</td>)}</tr>)}</tbody></table></div>
        </details>)}
      </details>
      <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Cambios hipotéticos y permanencias</summary><p className="mt-2">Fondo inicial: {result.constrained.initial}. Unidad seleccionada: {result.constrained.scenario.timingUnit==='CALENDAR_DAYS'?'días naturales mínimos':'intervalos comunes'}. Intervalos en cada fondo: {result.constrained.holdingIntervals.join(' / ')}</p><ul>{result.constrained.events.map((e,i)=><li key={i} className="mt-1">Salida VL {e.exit} → entrada VL {e.entry}: {e.destination}</li>)}</ul></details>
      <details open className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Rentabilidad frente a esfuerzo de cambiar</summary>
        <p className="mt-2 text-amber-200">Para este escenario, con {result.effortTradeoff.effortEurPerSwitch} €/cambio de esfuerzo equivalente: máximo de puntuación retrospectiva con {result.effortTradeoff.switches} cambios (presupuesto {result.effortTradeoff.budget}); capital final {fmt(result.effortTradeoff.finalEur)} €; puntuación {fmt(result.effortTradeoff.scoreEur)} €; renuncia de capital final {fmt(result.effortTradeoff.terminalShortfallEur)} €. No es una comisión ni una elección operativa.</p>
        <CoreOracleEffortBandsNav123 frontier={result.frontier} effort={result.effortTradeoff.effortEurPerSwitch} budget={result.effortTradeoff.budget}/>
        <p className="mt-2">Ruta de esa puntuación: {result.effortTradeoff.cashCalendarDays} días naturales en tránsito hipotético, permanencias cerradas {result.effortTradeoff.completedHoldingCalendarDays.join(' / ')||'ninguna'} días, tramo final {result.effortTradeoff.finalHoldingCalendarDays} días. Diferencias entre fechas VL, no plazos de ejecución del bróker.</p>
        <p className="mt-2">Misma permanencia, demora y coste elegidos. El presupuesto es un máximo, no una obligación. La permanencia mínima se exige antes de salir; el último tramo puede terminar antes al cerrar el periodo. Ganancia marginal y renuncia respecto al máximo elegido, todo retrospectivo; el coste monetario en pb sí afecta al capital; el esfuerzo manual equivalente sólo se resta de la puntuación final.</p>
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Máx. cambios','Cambios reales del modelo','Intervalos fuera','Días naturales fuera','Final €','+ € marginal','Renuncia €'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{result.frontier.map(f=><tr key={f.budget}>{[f.budget,f.switches,f.cashIntervals,f.cashCalendarDays,fmt(f.finalEur),f.marginalEur===null?'—':fmt(f.marginalEur),fmt(f.shortfallToSelectedEur)].map((x,i)=><td key={i} className="border-t border-slate-700 p-1">{x}</td>)}</tr>)}</tbody></table></div>
      </details>
      {result.sensitivity&&<details open className="mt-3 text-xs text-slate-300" aria-label="Matriz retrospectiva de permanencias y plazos"><summary className="cursor-pointer">Matriz de permanencias y plazos (20 escenarios)</summary>
        <p className="mt-2">Unidad: {result.constrained.scenario.timingUnit==='CALENDAR_DAYS'?'días naturales mínimos':'intervalos comunes'}. Todos los escenarios usan los mismos VL, capital, coste {result.constrained.scenario.costBps} pb y hasta {result.constrained.scenario.maxSwitches} cambios. No son días hábiles contractuales ni una recomendación. + € vs mantener compara con el mejor fondo singular elegido ex post; el coste monetario en pb sí afecta al capital; el esfuerzo manual equivalente sólo se resta de la puntuación final.</p>
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Permanencia mín.','Plazo efectivo','Cambios efectivos','Intervalos fuera','Final €','+ € vs mantener','+ € último presupuesto','Cambios por puntuación','Días naturales fuera por puntuación','Capital € por puntuación','Puntuación €','Renuncia €'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{result.sensitivity.map(row=>{const f=row.frontier.at(-1)!;return <tr key={row.minimumHold+'-'+row.delay}>{[row.minimumHold,row.delay,f.switches,f.cashIntervals,fmt(f.finalEur),fmt(row.gainOverBestHoldEur),f.marginalEur===null?'—':fmt(f.marginalEur),row.effortTradeoff.switches,row.effortTradeoff.cashCalendarDays,fmt(row.effortTradeoff.finalEur),fmt(row.effortTradeoff.scoreEur),fmt(row.effortTradeoff.terminalShortfallEur)].map((x,i)=><td key={i} className="border-t border-slate-700 p-1">{x}</td>)}</tr>;})}</tbody></table></div>
        <details className="mt-2"><summary className="cursor-pointer">Fronteras completas por escenario</summary>{result.sensitivity.map(row=><details key={row.minimumHold+'-'+row.delay} className="mt-2"><summary className="cursor-pointer">Permanencia {row.minimumHold} · plazo {row.delay}</summary><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Máx. cambios','Cambios efectivos','Intervalos fuera','Días naturales fuera','Final €','+ € marginal','Renuncia €'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{row.frontier.map(f=><tr key={f.budget}>{[f.budget,f.switches,f.cashIntervals,f.cashCalendarDays,fmt(f.finalEur),f.marginalEur===null?'—':fmt(f.marginalEur),fmt(f.shortfallToSelectedEur)].map((x,i)=><td key={i} className="border-t border-slate-700 p-1">{x}</td>)}</tr>)}</tbody></table></div></details>)}</details>
      </details>}
      <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Patrones previos de los ganadores (descriptivos)</summary>
        <p className="mt-2">Sólo etiquetas VL anteriores o iguales al inicio del intervalo; no se conoce su hora real de publicación. Sin entrenamiento ni prueba fuera de muestra. Empates excluidos; referencia mayoritaria calculada ex post sobre las mismas filas.</p>
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left"><thead><tr>{['Indicador','Casos','Aciertos','Mayoría ex post','Empates destino / indicador'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{result.patterns.metrics.map(m=><tr key={m.name}>{[m.name,m.eligible,m.eligible?m.hits+'/'+m.eligible:'N/D',m.eligible?m.majorityHits+'/'+m.eligible:'N/D',m.targetTies+' / '+m.predictorTies].map((x,i)=><td key={i} className="border-t border-slate-700 p-1">{x}</td>)}</tr>)}</tbody></table></div>
        <ul className="mt-2">{result.patterns.winnerCounts.map(w=><li key={w.isin}>{w.isin}: {w.uniqueWins} victorias únicas, {w.tiedWins} en empate</li>)}</ul>
      </details>
      <details className="mt-3 text-xs text-slate-300"><summary className="cursor-pointer">Cobertura y recorrido ideal por intervalo común</summary><p className="mt-2">Faltan: {result.coverage.missingCatalogue.map(x=>x.isin).join(', ')||'ningún ISIN de la lista estática'}</p><ul>{result.coverage.included.map(x=><li key={x.isin}>{x.isin}: {x.sourceLabel}; {x.missingUnionLabels} etiquetas ausentes</li>)}</ul><div className="mt-2 max-h-56 overflow-auto"><p className="mt-2 text-amber-200">Cada fila abarca dos VL comunes consecutivos; puede cubrir varios días naturales. Las etiquetas ausentes no se rellenan. El elegido entre ganadores empatados minimiza los cambios del recorrido ideal, sin cambiar su rentabilidad.</p><table className="mt-2 w-full text-left"><thead><tr>{['Intervalo VL','Días naturales / etiquetas excluidas','Ganadores','Elegido','Retorno intervalo','Capital final'].map(h=><th key={h} className="p-1">{h}</th>)}</tr></thead><tbody>{result.ideal.days.map(d=><tr key={d.to} className="border-t border-slate-700">{[d.from+' → '+d.to,d.calendarDays+' / '+d.excludedLabels,d.winners.join(', ')+(d.allNegative?' (todos pierden)':''),d.chosen,fmt(d.returnPct)+' %',fmt(d.capitalEur)+' €'].map((cell,i)=><td key={i} className="p-1">{cell}</td>)}</tr>)}</tbody></table></div></details>
    </div>}
  </section>;
}
