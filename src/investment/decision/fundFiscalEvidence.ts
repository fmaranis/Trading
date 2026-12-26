import type { FundPosition } from './fundPortfolio';

/** Arithmetic comparison of USER-TRANSCRIBED lot evidence only. No broker
 * connection, no storage, no cost-basis migration or execution authority.
 * Fiscal acquisition date and cost must come from the broker's lot report,
 * not the market entry, transfer value, or current NAV. */
export interface FundFiscalEvidenceInput {
  statementIsin: string;
  statementDate: string;
  statementBroker: string;
  rows: string;
  confirmed: boolean;
}

export type FundFiscalEvidenceResult =
  | { status: 'INCOMPLETE' | 'INVALID' | 'UNITS_MISMATCH'; message: string;
      lotCount?: number; reportedUnits?: string; registeredUnits?: string }
  | { status: 'MATCHED_NOT_VERIFIED'; message: string; lotCount: number;
      reportedUnits: string; registeredUnits: string; reportedFiscalCostEur: string;
      earliestFiscalDate: string; latestFiscalDate: string; statementDate: string };

const UNIT_SCALE = 8;
const COST_SCALE = 6;
const MAX_ROWS = 200;
const MAX_INPUT = 32000;
const MAX_TOTAL = 1_000_000_000n;
const ISIN = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/;

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
  const milliseconds = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString().slice(0, 10) === value;
}

function parseFixed(value: string, scale: number): bigint | null {
  const clean = value.trim();
  if (!new RegExp('^\\d{1,10}(?:[.,]\\d{1,'+scale+'})?$').test(clean)) return null;
  const [whole, fraction=''] = clean.replace(',', '.').split('.');
  const n = BigInt(whole) * 10n ** BigInt(scale) + BigInt(fraction.padEnd(scale, '0'));
  return n > 0n && n <= MAX_TOTAL * 10n ** BigInt(scale) ? n : null;
}

function formatFixed(value: bigint, scale: number): string {
  const s = value.toString().padStart(scale + 1, '0');
  const whole = s.slice(0, -scale);
  const fraction = s.slice(-scale).replace(/0+$/, '');
  return fraction ? whole + ',' + fraction : whole;
}

function registeredUnits(value: FundPosition['units']): bigint | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value > Number(MAX_TOTAL)) return null;
  const text = value.toFixed(UNIT_SCALE);
  // Never round unknown or more precise actual participations to fit evidence.
  if (Number(text) !== value) return null;
  return parseFixed(text, UNIT_SCALE);
}

export function previewFundFiscalEvidence(
  fund: Pick<FundPosition, 'id' | 'isin' | 'units' | 'broker' | 'fiscalBasisReviewRequired'>,
  input: FundFiscalEvidenceInput,
  today: string,
): FundFiscalEvidenceResult {
  const incomplete = (message: string): FundFiscalEvidenceResult => ({ status: 'INCOMPLETE', message });
  const invalid = (message: string): FundFiscalEvidenceResult => ({ status: 'INVALID', message });
  if (fund.fiscalBasisReviewRequired !== true || !fund.id.trim()) return invalid('La posición no tiene una revisión fiscal pendiente identificada.');
  if (!validDate(today)) return invalid('Fecha de comprobación no válida.');
  const isin = fund.isin.trim().toUpperCase();
  if (!ISIN.test(isin)) return incomplete('Registra primero un ISIN válido en la posición.');
  if (!input.statementIsin.trim() || !input.statementDate.trim() || !input.statementBroker.trim() || !input.rows.trim() || input.confirmed !== true)
    return incomplete('Completa los datos del justificante y confirma que son todos los lotes pendientes de esta posición.');
  if (input.statementIsin.trim().toUpperCase() !== isin) return invalid('El ISIN del justificante no coincide con esta posición.');
  const broker = fund.broker?.trim().toLowerCase();
  if (!broker || input.statementBroker.trim().toLowerCase() !== broker) return invalid('El broker del justificante no coincide con el broker registrado de esta posición.');
  const statementDate = input.statementDate.trim();
  if (!validDate(statementDate) || statementDate > today) return invalid('La fecha del justificante no es válida o es futura.');
  const knownUnits = registeredUnits(fund.units);
  if (knownUnits == null) return incomplete('Introduce las participaciones reales de la posición, sin inferirlas ni redondearlas.');
  if (input.rows.length > MAX_INPUT) return invalid('El listado supera el máximo de texto admitido.');
  const lines = input.rows.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if (!lines.length || lines.length > MAX_ROWS) return invalid('Introduce de 1 a 200 lotes pendientes.');
  const refs = new Set<string>();
  let totalUnits=0n, totalCost=0n, earliest=statementDate, latest='1900-01-01';
  for (const [index,line] of lines.entries()) {
    const cells=line.split(';').map(x=>x.trim());
    if (cells.length !== 4) return invalid('Fila '+(index+1)+': se requieren cuatro campos separados por punto y coma.');
    const [reference,date,unitsText,costText]=cells;
    // Ref is a local row/lot identifier, not an account number or a document.
    if (!/^[\p{L}\p{N}_.\-]{1,40}$/u.test(reference) || refs.has(reference.toUpperCase()))
      return invalid('Fila '+(index+1)+': referencia vacía, repetida o no válida.');
    refs.add(reference.toUpperCase());
    if (!validDate(date) || date > statementDate) return invalid('Fila '+(index+1)+': fecha fiscal no válida o posterior al justificante.');
    const units=parseFixed(unitsText,UNIT_SCALE), cost=parseFixed(costText,COST_SCALE);
    if (units == null || cost == null) return invalid('Fila '+(index+1)+': participaciones y coste fiscal EUR deben ser positivos, sin separadores de miles ni redondeos.');
    totalUnits+=units;totalCost+=cost;
    if(totalUnits>MAX_TOTAL*10n**BigInt(UNIT_SCALE)||totalCost>MAX_TOTAL*10n**BigInt(COST_SCALE))
      return invalid('Los totales superan el límite admitido para la comprobación.');
    if(date<earliest)earliest=date;if(date>latest)latest=date;
  }
  const common={lotCount:lines.length,reportedUnits:formatFixed(totalUnits,UNIT_SCALE),registeredUnits:formatFixed(knownUnits,UNIT_SCALE)};
  if(totalUnits!==knownUnits) return {status:'UNITS_MISMATCH',message:'Las participaciones del justificante no suman exactamente las registradas. Puede faltar un lote, sobrar una fila o no coincidir la fecha.',...common};
  return {status:'MATCHED_NOT_VERIFIED',message:'Las participaciones cuadran aritméticamente con el registro. La base transcrita no está verificada por el broker ni se incorpora al motor.',
    ...common,reportedFiscalCostEur:formatFixed(totalCost,COST_SCALE),
    earliestFiscalDate:earliest,latestFiscalDate:latest,statementDate};
}
