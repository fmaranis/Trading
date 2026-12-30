import { readReplayChronologyDiagnostic, replayChronologyCode } from '../investment/decision/replayChronologyDiagnostic';
/** UI wording only; does not determine financial eligibility or market decisions. */
export const REPLAY_FISCAL_METHOD_NOTICE = 'En los nuevos cálculos, el traspaso entre fondos se simula en el mismo día y el coste y la fecha fiscales de origen se conservan, separados de la entrada de mercado. No se ha comprobado que cada traspaso sea elegible ni el plazo real de ejecución. Los resultados guardados anteriormente no se recalculan al abrirlos.';
const fiscalDiagnostics: Readonly<Record<string, string>> = Object.freeze({
  REPLAY_EXECUTION_BATCH_DATE_MISMATCH: 'Los activos de este cambio no tienen valoración ejecutable en la misma fecha. No se puede financiar una compra con una venta posterior.',
  REPLAY_EXECUTION_DECISION_OVERLAP: 'La siguiente decisión llega antes de que pueda completarse el cambio anterior. No se pueden anticipar sus compras, ventas o efectivo. Puedes repetir con una frecuencia de revisión más espaciada, por ejemplo semanal; no es el mismo cálculo y puede volver a detenerse si persiste el conflicto.',
  REPLAY_FISCAL_TRANSFER_ROTATION_CASH_CONFLICT: 'Dos operaciones necesitan el mismo efectivo: una rotación y un traspaso entre fondos. No se puede contabilizar una compra que no está financiada.',
  REPLAY_FISCAL_TRANSFER_UNCONSUMED_RESERVE: 'Quedó efectivo reservado para un traspaso sin su correspondiente compra. No se puede reconocer el diferimiento fiscal de ese importe.',
  REPLAY_FISCAL_LOT_UNITS_NOT_COVERED: 'Los lotes fiscales no cubren todas las unidades que se pretenden vender.',
  REPLAY_FISCAL_TRANSFER_INVALID_ALLOCATION: 'La distribución de la base fiscal entre origen y destino no es coherente.',
  REPLAY_FISCAL_BUY_UNITS_MISMATCH: 'Las unidades compradas no coinciden con las asignadas a los lotes fiscales.'
});
export function replayWorkerFailurePresentation(error: string, requestedEndDate?: string, lastValidEndDate?: string): {error: string; progress: string} {
  const chronology=readReplayChronologyDiagnostic(error), chronologyCode=replayChronologyCode(error);
  const code=chronologyCode??error;
  const dates=chronology ? chronology.code==='REPLAY_EXECUTION_BATCH_DATE_MISMATCH'
    ? ` Decisión: ${chronology.decisionDate}. Fecha prevista del lote: ${chronology.batchDate}. En la serie histórica, al menos una valoración tiene fecha ${chronology.conflictDate}.`
    : ` Decisión anterior: ${chronology.decisionDate}. Ejecución pendiente: ${chronology.batchDate}. Nueva revisión: ${chronology.conflictDate}.`
    : '';
  const detail = Object.hasOwn(fiscalDiagnostics, code)
    ? `${fiscalDiagnostics[code]}${dates}${chronologyCode?' No se ha simulado la ejecución de ese lote incompatible.':''} (${code}).`
    : error;
  const interval = requestedEndDate ? `El tramo hasta ${requestedEndDate}` : 'El tramo solicitado';
  const prior = lastValidEndDate ? ` Último resultado válido: ${lastValidEndDate}. Se mantiene; no incluye el tramo fallido.` : ' No hay un resultado válido de esta sesión que mostrar.';
  return {error: `${interval} no pudo completarse: ${detail}${prior}`, progress: 'Cálculo detenido. No se ha completado el tramo solicitado.'};
}
