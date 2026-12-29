import React from 'react';
import inventory from '../../scripts/research/core_causal_readiness_nav91.json';

const publicLabels: Record<string,string> = {
  PUBLIC_PRODUCT_LISTING:'Listado público de producto',
  OFFICIAL_BLOG_MENTION:'Mención oficial en blog',
  HISTORICAL_PORTFOLIO_MENTION:'Mención histórica de cartera',
  NOT_FOUND_IN_LIMITED_REVIEW:'No localizado en revisión limitada',
};
const labels: Record<string,string> = {Japan:'Japón',Europe:'Europa',Eurozone:'Zona euro',Emerging:'Emergentes',US500:'EE. UU. 500',Global:'Global','ESG Developed':'ESG desarrollados','ESG Emerging':'ESG emergentes'};
type Fund=typeof inventory.funds[number];
const gates = [
  ['Primer conocimiento efectivo del VL','firstSeenTimestampEvidence'],
  ['Hora de publicación de gestora','issuerPublicationTimestampEvidence'],
  ['Hora de valoración','valuationPointEvidence'],
  ['Corte de suscripción del bróker','brokerSubscriptionCutoff'],
  ['Corte de reembolso del bróker','brokerRedemptionCutoff'],
  ['Elegibilidad en cuenta','accountEligibilityEvidence'],
  ['Elegibilidad para traspasos','transferEligibilityEvidence'],
  ['Aceptación efectiva','actualAcceptanceEvidence'],
  ['Liquidación efectiva','actualSettlementEvidence'],
  ['Permiso de captura recurrente nueva','recurringCapturePermissionEvidence'],
] as const satisfies readonly (readonly [string,keyof Fund])[];
const funds=inventory.funds;
const found=(key:typeof gates[number][1])=>funds.filter(f=>f[key]!==null).length;
const publicCount=(type:string)=>funds.filter(f=>f.brokerPublicEvidence===type).length;
export function CoreCausalReadinessNav91(){
  return <details className="mt-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3 text-xs text-slate-300" aria-label="Preparación causal de los ocho indexados">
    <summary className="cursor-pointer font-semibold text-slate-200">Preparación causal: {found('firstSeenTimestampEvidence')}/{funds.length} con hora de conocimiento verificada · NAV91</summary>
    <p className="mt-2 text-amber-200">Estudio futuro aún no abierto. Inventario documental del {inventory.asOfDate}; {inventory.prospectiveObservationCount} observaciones prospectivas. No es un permiso de contratación, señal ni política de inversión. La muestra histórica ya se ha utilizado: no sirve como confirmación independiente.</p>
    <p className="mt-2">{funds.filter(f=>f.historicalLabelCoverage==='NAV82_EXACT').length}/{funds.length} series históricas exactas y {funds.filter(f=>f.issuerCalendar==='NAV52_DOCUMENTED').length}/{funds.length} calendarios documentados por gestora. Evidencia pública de MyInvestor: {publicCount('PUBLIC_PRODUCT_LISTING')}/8 listados, {publicCount('OFFICIAL_BLOG_MENTION')}/8 mención oficial, {publicCount('HISTORICAL_PORTFOLIO_MENTION')}/8 mención histórica, {publicCount('NOT_FOUND_IN_LIMITED_REVIEW')}/8 no localizados. Ausencia de evidencia no demuestra indisponibilidad.</p>
    <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-label="Puertas de evidencia temporal y operativa">
      {gates.map(([label,key])=><div key={key} className="rounded border border-slate-700 p-2"><strong>{found(key)}/{funds.length}</strong> · {label}</div>)}
    </div>
    <p className="mt-3 font-semibold text-slate-200">Evidencia por clase (EUR acumulación)</p>
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      {funds.map(f=><article key={f.isin} className="min-w-0 rounded border border-slate-700 p-2" aria-label={f.isin}>
        <h4 className="font-semibold text-white">{labels[f.name]??f.name} · <span className="break-all">{f.isin}</span></h4>
        <p>Gestora: {f.issuerInstruction==='T_MINUS_1'?'T−1':'T'}, liquidación ordinaria T+2 documental, no efectiva.</p>
        <p>{f.brokerPublicSource?<a href={f.brokerPublicSource} target="_blank" rel="noreferrer" className="text-violet-300 underline">{publicLabels[f.brokerPublicEvidence]}</a>:publicLabels[f.brokerPublicEvidence]}</p>
        <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-1">
          {gates.map(([label,key])=><React.Fragment key={key}><dt>{label}</dt><dd className="text-amber-200">{f[key]===null?'N/D':'Evidencia registrada'}</dd></React.Fragment>)}
        </dl>
      </article>)}
    </div>
    <p className="mt-3 text-amber-200">El corte y la liquidación reales no se deducen del calendario de gestora. Para evaluar una ruta causal faltan observación efectiva antes de decidir, condiciones del bróker, autorización de captura y una ventana futura congelada antes de observar resultados. No se calcula una rentabilidad operable a partir de este inventario.</p>
    <p className="mt-2">Verificador offline NAV122 preparado: comprueba bytes y orden temporal de versiones con una política de fuente independiente. Probado sólo con datos sintéticos; no autentica el origen o el reloj, no demuestra disponibilidad histórica y no hay captura real activada.</p>
    <p className="mt-2">Fuentes de la revisión: <a className="underline text-violet-300" href={inventory.brokerGeneralSource} target="_blank" rel="noreferrer">operativa general del bróker</a>, <a className="underline text-violet-300" href={inventory.issuerCalendarSource} target="_blank" rel="noreferrer">calendario gestora</a> y <a className="underline text-violet-300" href={inventory.issuerGuideSource} target="_blank" rel="noreferrer">guía gestora</a>.</p>
  </details>;
}
