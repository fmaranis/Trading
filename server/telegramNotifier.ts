import {validHistoricalLabelDate} from './portfolioAlertEvidenceDate';
import type { CurrentOpportunityAlert } from '../src/investment/decision';

export function telegramNotificationConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim() && process.env.TELEGRAM_CHAT_ID?.trim());
}

// The existing market channel may be a group. Never put holdings in a
// group/channel or username target; require the configured private chat ID.
export function telegramPrivatePortfolioConfigured(): boolean {
  return telegramNotificationConfigured() && /^[1-9]\d*$/.test(process.env.TELEGRAM_CHAT_ID?.trim() ?? '');
}

// Keep every message below Telegram's 4096 limit, including its heading and
// no-order disclaimer. Use UTF-16 length conservatively and never cut a batch.
export const TELEGRAM_TEXT_LIMIT = 4000;
const DISCLAIMER = 'Señal informativa, sin autorización de importe ni ejecución. Consulta el plan de Inicio en Custodia.';
export type TelegramDeliveryReceipt = {
  deliveredKeys: string[];
  retryableKeys: string[]; // explicit rejection or not attempted
  uncertainKeys: string[]; // response/transport did not prove acceptance or rejection
};
export type TelegramEventBatch = { text: string; eventKeys: string[] };
type Delivery = 'CONFIRMED' | 'REJECTED' | 'UNCERTAIN';

function bounded(value: unknown, limit: number): string {
  const clean = String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  // Leave room for the visibly abbreviated field and avoid split surrogate pairs.
  let prefix = clean.slice(0, limit - 1);
  if (/[\uD800-\uDBFF]$/.test(prefix)) prefix = prefix.slice(0, -1);
  return prefix + '…';
}

async function sendTelegramText(text: string): Promise<Delivery> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return 'REJECTED';
  if (!text || text.length > TELEGRAM_TEXT_LIMIT) throw new Error('TELEGRAM_BATCH_LENGTH_INVALID');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: controller.signal
    });
    let body: any;
    try { body = await response.json(); } catch { return 'UNCERTAIN'; }
    if (response.ok && body?.ok === true && Number.isSafeInteger(body?.result?.message_id) && body.result.message_id > 0) return 'CONFIRMED';
    // Telegram explicitly rejected its request. A gateway/timeout/invalid reply
    // may have accepted it, so do not immediately send that batch via another channel.
    if (body?.ok === false && response.status >= 400 && response.status < 500 && response.status !== 408) return 'REJECTED';
    return 'UNCERTAIN';
  } catch { return 'UNCERTAIN'; }
  finally { clearTimeout(timeout); }
}

export function opportunityEventKey(event: CurrentOpportunityAlert): string {
  return `${event.assetId}:${event.level}`;
}
export type ManagementEvent = {
  key: string; label: string; tickerOrIsin: string; action: 'ADD' | 'WATCH' | 'REDUCE' | 'EXIT';
  reason: string; suggestedReductionPct: number | null; historicalLabelDate?: string | null;
};
export const alertAssetIdentity = (tickerOrIsin: string): string => tickerOrIsin.trim().toUpperCase();
export function managementEventKey(event: ManagementEvent): string {
  return JSON.stringify([event.key, alertAssetIdentity(event.tickerOrIsin), event.action]);
}

function makeBatches<T>(events: T[], key: (event: T) => string, line: (event: T) => string,
                        header: (rows: T[], batch: number, total: number) => string[]): TelegramEventBatch[] {
  const unique = [...new Map(events.map(event => [key(event), event])).values()];
  if (!unique.length) return [];
  const render = (rows: T[], batch: number, total: number) =>
    [...header(rows, batch, total), '', ...rows.map(line), '', DISCLAIMER].join('\n');
  // Reserve the largest possible count/number fields before the greedy packing.
  const chunks: T[][] = [];
  let current: T[] = [];
  for (const event of unique) {
    const next = [...current, event];
    if (render(next, unique.length, unique.length).length > TELEGRAM_TEXT_LIMIT) {
      if (!current.length) throw new Error('TELEGRAM_EVENT_TOO_LARGE');
      chunks.push(current); current = [event];
    } else current = next;
  }
  if (current.length) chunks.push(current);
  return chunks.map((rows, i) => {
    const text = render(rows, i + 1, chunks.length);
    if (text.length > TELEGRAM_TEXT_LIMIT) throw new Error('TELEGRAM_BATCH_LENGTH_INVALID');
    return { text, eventKeys: rows.map(key) };
  });
}

function alertLine(alert: CurrentOpportunityAlert): string {
  const item = alert as any;
  const label = bounded(item.assetName || item.name || item.ticker || alert.assetId, 240);
  const identity = bounded(item.ticker || alert.assetId, 100);
  const level = alert.level === 'HIGH_CONVICTION' ? 'HIGH CONVICTION' : 'GOOD ENTRY';
  const timing = item.entryTiming?.state || item.timingState || item.timing || null;
  const reason = item.reason || item.summary || item.explanation || (Array.isArray(item.reasons) ? item.reasons.slice(0, 2).join(' · ') : null);
  const parts = [`• ${level} · ${label}${identity && identity !== label ? ` (${identity})` : ''}`];
  if (timing) parts.push(`  Timing: ${bounded(timing, 120)}`);
  if (reason) parts.push(`  ${bounded(reason, 350)}`);
  return parts.join('\n');
}

export function formatTelegramOpportunityMessages(input: {
  marketDate: string; events: CurrentOpportunityAlert[]; evidenceState: string;
}): TelegramEventBatch[] {
  return makeBatches(input.events, opportunityEventKey, alertLine, (rows, batch, total) => [
    'CUSTODIA · SEÑAL DE OPORTUNIDAD (NO ORDEN)',
    `Mercado: ${bounded(input.marketDate, 60)}`,
    `Eventos nuevos: ${rows.length} · HIGH ${rows.filter(event => event.level === 'HIGH_CONVICTION').length} · GOOD ${rows.filter(event => event.level === 'GOOD_ENTRY').length} · Lote ${batch}/${total}`,
    `Evidencia: ${bounded(input.evidenceState, 160)}`
  ]);
}

const historyLabel=(date:unknown)=>validHistoricalLabelDate(date)?'Histórico hasta: '+date:'Fecha de histórico: no acreditada';
const PRIVATE_HEALTH_SCOPE = 'Sólo salud por posición: no se ha calculado la decisión de Inicio con tu perfil de riesgo y horizonte. VIGILAR no descarta un traspaso del core; revisa Inicio para decisiones e importes.';
const MANAGEMENT_LABEL: Record<ManagementEvent['action'], string> = {
  ADD: 'SEÑAL DE REFUERZO', WATCH: 'VIGILAR', REDUCE: 'SEÑAL DE REDUCCIÓN', EXIT: 'SEÑAL DE SALIDA'
};
export function formatTelegramManagementMessages(input: {
  marketDate: string; actionEvents: ManagementEvent[];
}): TelegramEventBatch[] {
  return makeBatches(input.actionEvents, managementEventKey, event => {
    const pct = event.action === 'REDUCE' && Number.isFinite(event.suggestedReductionPct) && event.suggestedReductionPct != null
      ? ` (referencia de salud: ${event.suggestedReductionPct.toFixed(0)}%)` : '';
    return `• ${MANAGEMENT_LABEL[event.action]}${pct} · ${bounded(event.label, 240)} (${bounded(event.tickerOrIsin, 100)})\n  ${historyLabel(event.historicalLabelDate)}\n  ${bounded(event.reason, 500)}`;
  }, (rows, batch, total) => [
    'CUSTODIA · SALUD DE CARTERA (NO ORDEN)',
    `Referencia de mercado: ${bounded(input.marketDate, 60)}`, `Cambios nuevos: ${rows.length} · Lote ${batch}/${total}`, 'Las fechas son etiquetas de histórico, no publicación ni ejecución.', PRIVATE_HEALTH_SCOPE
  ]);
}

export type PortfolioDailyRow = {
  key: string; label: string; tickerOrIsin: string;
  action: ManagementEvent['action'] | 'HOLD' | 'DATA_MISSING' | 'EMPTY' | 'UNAVAILABLE';
  reason: string; suggestedReductionPct: number | null; historicalLabelDate?: string | null;
};
export function portfolioDailyRowKey(row: PortfolioDailyRow): string {
  return JSON.stringify([row.key, alertAssetIdentity(row.tickerOrIsin), row.action]);
}
const DAILY_LABEL = { ...MANAGEMENT_LABEL, HOLD: 'MANTENER', DATA_MISSING: 'SIN DATOS SUFICIENTES' } as const;
export function formatTelegramPortfolioDailyMessages(input: {
  localDate: string; marketDate: string; rows: PortfolioDailyRow[]; totalPositions: number; supplementary?: boolean;
}): TelegramEventBatch[] {
  return makeBatches(input.rows, portfolioDailyRowKey, row => {
    if (row.action === 'EMPTY') return 'No hay posiciones de inversión registradas en la cartera sincronizada.';
    if (row.action === 'UNAVAILABLE') return 'No se ha podido evaluar tu cartera. No interpretes la falta de avisos como una recomendación de mantener.';
    const pct = row.action === 'REDUCE' && row.suggestedReductionPct != null && Number.isFinite(row.suggestedReductionPct)
      ? ` (referencia de salud: ${row.suggestedReductionPct.toFixed(0)}%)` : '';
    // DATA_MISSING may contain raw provider exception text. Do not send it.
    const reason = row.action === 'DATA_MISSING' ? 'No hay evidencia suficiente para emitir una señal sobre esta posición.' : bounded(row.reason, 500);
    return `• ${DAILY_LABEL[row.action]}${pct} · ${bounded(row.label, 240)} (${bounded(row.tickerOrIsin, 100)})\n  ${historyLabel(row.historicalLabelDate)}\n  ${reason}`;
  }, (_rows, batch, total) => [
    input.supplementary ? 'CUSTODIA · AMPLIACIÓN DEL RESUMEN DE MI CARTERA (NO ORDEN)' : 'CUSTODIA · RESUMEN DIARIO DE MI CARTERA (NO ORDEN)',
    `Revisión: ${bounded(input.localDate, 60)} · Referencia de mercado: ${bounded(input.marketDate, 60)}`,
    input.rows.some(row => row.action === 'UNAVAILABLE') ? 'Evaluación no disponible' : `Posiciones registradas: ${input.totalPositions} · Lote ${batch}/${total}`,
    'Las fechas son etiquetas de histórico, no publicación ni ejecución.', PRIVATE_HEALTH_SCOPE
  ]);
}

export async function notifyTelegramPortfolioDaily(input: Parameters<typeof formatTelegramPortfolioDailyMessages>[0]): Promise<TelegramDeliveryReceipt> {
  const batches = formatTelegramPortfolioDailyMessages(input);
  if (!telegramPrivatePortfolioConfigured()) return { deliveredKeys: [], retryableKeys: batches.flatMap(batch => batch.eventKeys), uncertainKeys: [] };
  return sendBatches(batches);
}

async function sendBatches(batches: TelegramEventBatch[]): Promise<TelegramDeliveryReceipt> {
  const receipt: TelegramDeliveryReceipt = { deliveredKeys: [], retryableKeys: [], uncertainKeys: [] };
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    const outcome = await sendTelegramText(batch.text);
    if (outcome === 'CONFIRMED') receipt.deliveredKeys.push(...batch.eventKeys);
    else {
      (outcome === 'REJECTED' ? receipt.retryableKeys : receipt.uncertainKeys).push(...batch.eventKeys);
      // Avoid hammering a failing service. Remaining batches were never sent.
      receipt.retryableKeys.push(...batches.slice(i + 1).flatMap(row => row.eventKeys));
      break;
    }
  }
  return receipt;
}

export async function notifyTelegramOpportunity(input: {
  marketDate: string; events: CurrentOpportunityAlert[]; evidenceState: string;
}): Promise<TelegramDeliveryReceipt> {
  return sendBatches(formatTelegramOpportunityMessages(input));
}

export async function notifyTelegramPortfolioManagement(input: {
  marketDate: string; actionEvents: ManagementEvent[];
}): Promise<TelegramDeliveryReceipt> {
  const batches = formatTelegramManagementMessages(input);
  if (!telegramPrivatePortfolioConfigured()) return { deliveredKeys: [], retryableKeys: batches.flatMap(batch => batch.eventKeys), uncertainKeys: [] };
  return sendBatches(batches);
}
