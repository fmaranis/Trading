import React, { useEffect, useRef, useState } from 'react';
import { BellRing, Clock3, ServerCog } from 'lucide-react';
import { onAuthStateChanged } from 'firebase/auth';
import { accountFetch } from '../auth/accountApi';
import { loadFirebaseClientRuntime } from '../auth/firebaseClient';

interface AlertAutomationStatus {
  enabled: boolean;
  timezone: string;
  runTimeLocal: string;
  runTimeLocalAdjusted?: boolean;
  notificationChannelConfigured: boolean;
  lastSuccessAt: string | null;
  lastAttemptAt?: string | null;
  lastRunLocalDate?: string | null;
  lastAttemptOutcome?: 'NOT_CONFIRMED' | 'FAILED' | 'SUCCEEDED' | 'NO_COMPLETION_RECORDED';
  lastMarketDate: string | null;
  lastEvidenceState: string | null;
  lastNotificationAt: string | null;
  lastNotificationEventCount: number;
  pendingNotificationEventCount: number;
  lastNotificationEventKeys: string[];
  lastErrorPresent: boolean;
  lastAlertCount: number;
}

interface PrivateAlertStatus {
  directTelegramPrivateConfigured?: boolean;
  lastCheckedAt: string | null;
  lastEvaluatedAt: string | null;
  lastMarketDate: string | null;
  lastEvaluationMarketDate: string | null;
  evaluatedPositions: number | null;
  detectedEvents: number | null;
  confirmedEvents: number | null;
  unconfirmedEvents: number | null;
  lastNotificationAt: string | null;
  notificationFailed: boolean | null;
  errorPresent: boolean;
  lastAttemptIssue?: 'PORTFOLIO_SYNC_REQUIRED' | 'PORTFOLIO_STATE_INVALID' | 'MARKET_DATA_UNAVAILABLE' | 'HEALTH_INCOMPLETE' | 'EVALUATION_FAILED' | 'RECEIPT_UNCONFIRMED' | 'UNKNOWN' | null;
  summaryLocalDate: string | null;
  summaryConfirmedLocalDate: string | null;
  summaryConfirmedAt: string | null;
  summaryPendingPositions: number | null;
  unavailableNoticeLocalDate: string | null;
}

function privateAttemptMessage(reason: PrivateAlertStatus['lastAttemptIssue']): string {
  // Defensive display allowlist also handles older or incompatible server responses.
  switch (reason) {
    case 'PORTFOLIO_SYNC_REQUIRED': return 'No hay una cartera sincronizada en el formato vigente. Abre Mi cartera con esta cuenta y comprueba su sincronización.';
    case 'PORTFOLIO_STATE_INVALID': return 'La cartera sincronizada no se pudo validar. Revisa los datos en Mi cartera sin borrar ni sustituir posiciones automáticamente.';
    case 'MARKET_DATA_UNAVAILABLE': return 'No hubo evidencia de mercado verificable en ese intento; no se evaluó la cartera.';
    case 'HEALTH_INCOMPLETE': return 'No se pudo completar la evaluación de todas las posiciones de la cartera.';
    case 'EVALUATION_FAILED': return 'La evaluación privada no pudo completarse.';
    case 'RECEIPT_UNCONFIRMED': return 'El aviso pudo haberse enviado, pero no se pudo acreditar el recibo. Comprueba Telegram antes de repetir una ejecución manual.';
    default: return 'Motivo no acreditado por esta versión o por el registro disponible.';
  }
}

export const AlertAutomationStatusPanel: React.FC = () => {
  const [status, setStatus] = useState<AlertAutomationStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [portfolioStatus, setPortfolioStatus] = useState<PrivateAlertStatus | null>(null);
  const [portfolioError, setPortfolioError] = useState(false);
  const [portfolioUnavailable, setPortfolioUnavailable] = useState(false);
  const [refreshEpoch, setRefreshEpoch] = useState(0);
  const currentEpoch = useRef(0);
  const refreshStatus = () => {
    const next = ++currentEpoch.current; // Invalidate both pending requests immediately.
    setStatus(null); setError(null); setPortfolioStatus(null);
    setPortfolioError(false); setPortfolioUnavailable(false);
    setRefreshEpoch(next);
  };

  useEffect(() => {
    let alive = true;
    const requestEpoch = refreshEpoch;
    fetch('/api/alerts/status', { cache: 'no-store' })
      .then(async r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then(data => { if (alive && currentEpoch.current === requestEpoch) setStatus(data); })
      .catch(err => { if (alive && currentEpoch.current === requestEpoch) setError(err?.message || String(err)); });
    return () => { alive = false; };
  }, [refreshEpoch]);

  useEffect(() => {
    let alive = true;
    const requestEpoch = refreshEpoch;
    let generation = 0;
    let unsubscribe: (() => void) | undefined;
    loadFirebaseClientRuntime().then(({auth}) => {
      if (!alive || currentEpoch.current !== requestEpoch || !auth) return;
      unsubscribe = onAuthStateChanged(auth, user => {
        if (!alive || currentEpoch.current !== requestEpoch) return;
        const request = ++generation;
        setPortfolioStatus(null);
        setPortfolioError(false);
        setPortfolioUnavailable(false);
        if (!user) return;
        accountFetch<PrivateAlertStatus>(user, '/api/alerts/portfolio-status', { cache: 'no-store' })
          .then(data => {
            if (alive && currentEpoch.current === requestEpoch && generation === request && auth.currentUser?.uid === user.uid) setPortfolioStatus(data);
          })
          .catch(err => {
            if (!alive || currentEpoch.current !== requestEpoch || generation !== request || auth.currentUser?.uid !== user.uid) return;
            if (String(err?.message) === 'PORTFOLIO_ALERT_STATUS_NOT_AVAILABLE') setPortfolioUnavailable(true);
            else setPortfolioError(true);
          });
      });
    }).catch(() => { /* The authenticated gate handles Firebase availability. */ });
    return () => { alive = false; generation++; unsubscribe?.(); };
  }, [refreshEpoch]);

  return <section className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4">
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div><div className="flex items-center gap-2"><ServerCog className="h-4 w-4 text-sky-300"/><h3 className="font-bold">Alarmas autónomas</h3></div><p className="mt-1 text-[11px] text-slate-400">Comprobación diaria de oportunidades y resumen privado de cartera. Para oportunidades, solo avisa cuando aparece una BUENA OPORTUNIDAD nueva o una señal existente escala a ALTA CONVICCIÓN; una señal ya confirmada no se repite mientras siga vigente; los envíos no confirmados quedan pendientes.</p></div>
      <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={refreshStatus} className="rounded-lg border border-sky-500/30 px-3 py-1 text-xs font-bold text-sky-200">Actualizar estado</button>
      {status && <span className={`rounded-lg border px-3 py-1 text-xs font-bold ${status.enabled ? 'border-emerald-500/30 text-emerald-300' : 'border-slate-700 text-slate-400'}`}>{status.enabled ? 'ACTIVADAS' : 'DESACTIVADAS'}</span>}
      </div>
    </div>
    <p className="mt-1 text-[10px] text-slate-400">Actualizar estado solo consulta los registros; no ejecuta análisis ni envía Telegram. Fechas y horas mostradas en Madrid.</p>

    {error && <div className="mt-3 text-xs text-amber-300">No se pudo leer el estado del scheduler: {error}</div>}
    {status && <>
      <div className="mt-3 rounded-lg bg-slate-950 p-3 text-xs">
        <b>Último intento general:</b> {status.lastAttemptAt ? new Date(status.lastAttemptAt).toLocaleString('es-ES', {timeZone:'Europe/Madrid'}) : 'sin fecha acreditada'}
        {status.lastRunLocalDate && <span className="text-slate-400"> · jornada {status.lastRunLocalDate} (Madrid)</span>}
        <p className={status.lastAttemptOutcome === 'FAILED' || status.lastAttemptOutcome === 'NO_COMPLETION_RECORDED' ? 'text-amber-300' : 'text-slate-400'}>{status.lastAttemptOutcome === 'FAILED' ? 'Intento fallido; el último mercado exitoso puede ser de una ejecución anterior.' : status.lastAttemptOutcome === 'NO_COMPLETION_RECORDED' ? 'Sin cierre registrado; no acredita que el análisis continúe ejecutándose.' : status.lastAttemptOutcome === 'SUCCEEDED' ? 'Análisis general completado; no acredita recepción del resumen privado.' : 'Resultado del último intento no acreditado por esta versión.'}</p>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-5 text-xs">
        <div className="rounded-lg bg-slate-950 p-3"><Clock3 className="mb-1 h-3.5 w-3.5 text-sky-300"/><div className="text-slate-500">Comprobación</div><b>{status.runTimeLocal}</b><div className="text-[10px] text-slate-600">{status.timezone}</div></div>
        <div className="rounded-lg bg-slate-950 p-3"><div className="text-slate-500">Último mercado</div><b>{status.lastMarketDate ?? '—'}</b><div className="text-[10px] text-slate-600">{status.lastSuccessAt ? new Date(status.lastSuccessAt).toLocaleString('es-ES',{timeZone:'Europe/Madrid'}) : 'sin ejecución'}</div></div>
        <div className="rounded-lg bg-slate-950 p-3"><div className="text-slate-500">Evidencia</div><b>{status.lastEvidenceState ?? '—'}</b></div>
        <div className="rounded-lg bg-slate-950 p-3"><BellRing className="mb-1 h-3.5 w-3.5 text-amber-300"/><div className="text-slate-500">Último aviso</div><b>{status.lastNotificationEventCount > 0 ? `${status.lastNotificationEventCount} evento(s)` : status.lastNotificationAt ? 'sin envío confirmado en esta ejecución' : 'sin envío registrado'}</b><div className="text-[10px] text-slate-600">{status.notificationChannelConfigured ? 'canal configurado' : 'canal sin configurar'}</div></div>
        <div className="rounded-lg bg-slate-950 p-3"><div className="text-slate-500">Último análisis</div><b>{status.lastAlertCount} entrada(s) válida(s)</b><div className={`text-[10px] ${status.lastErrorPresent ? 'text-rose-300' : 'text-slate-600'}`}>{status.lastErrorPresent ? 'error registrado en backend' : 'sin error registrado'}</div></div>
      </div>
      {status.runTimeLocalAdjusted === true && <p className="mt-2 text-xs text-amber-300">La hora configurada no era válida. Se muestra la hora efectiva de comprobación que usa el servidor; no se ha cambiado el horario.</p>}
      {status.pendingNotificationEventCount > 0 && <div className="mt-2 text-xs text-amber-300">{status.pendingNotificationEventCount} aviso(s) de mercado pendientes de confirmación. Se revisarán en la siguiente evaluación; no cuentan como enviados.</div>}
      {status.lastNotificationEventKeys.length > 0 && <div className="mt-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 font-mono text-[10px] text-emerald-200">Últimos eventos avisados: {status.lastNotificationEventKeys.join(' · ')}</div>}
      <div className="mt-2 text-[10px] text-slate-600">Las alertas del mercado y de salud de cartera son informativas, no son órdenes. El resumen de mi cartera incluye mantener, vigilar, reforzar, reducir, salir y falta de datos, si mi cuenta tiene la cartera sincronizada y el canal privado de Telegram está configurado. No sustituye el plan ejecutable de Inicio. Consulta siempre la decisión ejecutable de Inicio.</div>
    </>}
    {portfolioUnavailable && <p className="mt-2 text-xs text-amber-300">El seguimiento privado automático no está habilitado para esta cuenta o no se ha asignado al canal de avisos.</p>}
    {portfolioError && <p className="mt-2 text-xs text-amber-300">No se pudo consultar el estado privado de seguimiento.</p>}
    {portfolioStatus && <div className="mt-3 rounded-lg border border-sky-500/20 bg-slate-950 p-3 text-xs">
      <b className="text-sky-200">Seguimiento de mi cartera</b>
      <p className="mt-1 text-slate-400">El aviso automático refleja salud por posición, no la decisión de Inicio con tu riesgo y horizonte. Vigilar no descarta un traspaso del core; revisa Inicio para conocer el plan.</p>
      {portfolioStatus.directTelegramPrivateConfigured === false && <p className="mt-1 text-amber-300">Canal directo privado de Telegram sin configurar. Las oportunidades pueden llegar por otro canal, pero el resumen de cartera no se puede enviar.</p>}
      {portfolioStatus.directTelegramPrivateConfigured === true && <p className="mt-1 text-slate-400">Configuración del canal directo privado presente. No acredita conexión ni entrega; comprueba el recibo del resumen.</p>}
      {portfolioStatus.directTelegramPrivateConfigured === undefined && <p className="mt-1 text-slate-400">Configuración del canal privado no acreditada por esta versión del servidor.</p>}
      <p className="mt-1 text-slate-400">{portfolioStatus.lastCheckedAt ? `Último registro: ${new Date(portfolioStatus.lastCheckedAt).toLocaleString('es-ES',{timeZone:'Europe/Madrid'})}` : 'Sin registro de seguimiento para esta cuenta.'}</p>
      {portfolioStatus.lastEvaluatedAt && <p className="mt-1 text-slate-400">Última evaluación registrada: {new Date(portfolioStatus.lastEvaluatedAt).toLocaleString('es-ES',{timeZone:'Europe/Madrid'})} · {portfolioStatus.evaluatedPositions ?? '—'} posiciones · {portfolioStatus.detectedEvents ?? '—'} eventos detectados.</p>}
      {portfolioStatus.lastMarketDate && <p className="mt-1 text-slate-400">Mercado del último intento: {portfolioStatus.lastMarketDate}.</p>}
      {portfolioStatus.lastEvaluatedAt && <p className="mt-1 text-slate-400">Mercado de la última evaluación: {portfolioStatus.lastEvaluationMarketDate ?? 'no acreditado'}.</p>}
      {portfolioStatus.lastEvaluatedAt && <p className="mt-1 text-slate-400">En esa evaluación: {portfolioStatus.confirmedEvents ?? '—'} confirmados por el canal · {portfolioStatus.unconfirmedEvents ?? '—'} sin confirmar. No acredita lectura del destinatario.</p>}
      {portfolioStatus.summaryConfirmedAt && portfolioStatus.summaryConfirmedLocalDate && <p className="mt-1 text-slate-400">Último resumen diario completo confirmado por el canal (en ese momento): {portfolioStatus.summaryConfirmedLocalDate ?? '—'} · {new Date(portfolioStatus.summaryConfirmedAt).toLocaleString('es-ES',{timeZone:'Europe/Madrid'})}.</p>}
      {portfolioStatus.summaryLocalDate && (!portfolioStatus.summaryConfirmedAt || portfolioStatus.summaryConfirmedLocalDate !== portfolioStatus.summaryLocalDate) && <p className="mt-1 text-amber-300">Resumen del {portfolioStatus.summaryLocalDate} no confirmado completamente · {portfolioStatus.summaryPendingPositions ?? '—'} filas pendientes.</p>}
      {portfolioStatus.summaryLocalDate && portfolioStatus.summaryConfirmedAt && portfolioStatus.summaryConfirmedLocalDate === portfolioStatus.summaryLocalDate && typeof portfolioStatus.summaryPendingPositions === 'number' && portfolioStatus.summaryPendingPositions > 0 && <p className="mt-1 text-amber-300">Tras el resumen confirmado del {portfolioStatus.summaryLocalDate}, quedan {portfolioStatus.summaryPendingPositions} filas adicionales sin confirmación por el canal.</p>}
      {portfolioStatus.summaryLocalDate && portfolioStatus.summaryConfirmedAt && portfolioStatus.summaryConfirmedLocalDate === portfolioStatus.summaryLocalDate && portfolioStatus.summaryPendingPositions == null && <p className="mt-1 text-amber-300">El resumen de ese día se confirmó anteriormente; no se acredita el número de filas adicionales pendientes en este registro.</p>}
      {portfolioStatus.unavailableNoticeLocalDate && <p className="mt-1 text-amber-300">Último aviso de evaluación no disponible: {portfolioStatus.unavailableNoticeLocalDate}.</p>}
      {portfolioStatus.lastNotificationAt && <p className="mt-1 text-slate-400">Último envío de cambio de acción: {new Date(portfolioStatus.lastNotificationAt).toLocaleString('es-ES',{timeZone:'Europe/Madrid'})}</p>}
      {portfolioStatus.notificationFailed && <p className="mt-1 text-amber-300">Quedaron uno o más avisos de la última evaluación sin confirmación de envío.</p>}
      {portfolioStatus.errorPresent && <div className="mt-1 text-amber-300"><p>Error en el último intento registrado. No implica una evaluación nueva.</p><p>{privateAttemptMessage(portfolioStatus.lastAttemptIssue)}</p></div>}
    </div>}
  </section>;
};
