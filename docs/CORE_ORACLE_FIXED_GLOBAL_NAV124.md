# NAV124 — Comparación con Global fijo en Camino óptimo
La referencia predefinida del contrato NAV91, IE00B03HD191, se presenta de forma separada del mejor fondo mantenido elegido retrospectivamente. Usa exactamente los comparadores individuales que ya calculó el worker sobre las mismas etiquetas VL comunes, capital, inicio y fin; no vuelve a optimizar.

Si el ISIN exacto está incluido, se muestra su capital final y retorno; diferencia a céntimos del capital final de máximo, ruta elegida por esfuerzo y mejor fondo mantenido ex post. Un delta negativo es posible; la resta no usa puntuación de esfuerzo, no descuenta esfuerzo como coste monetario. En caso de ausencia del CSV exacto se informa N/D, no se usa un fondo ESG ni otro fondo global como sustituto. Inconsistencia de cobertura o identidad también N/D.

No es rentabilidad causal, política de inversión, comparación fiscal ni ejecución. El objetivo es que un comparador predefinido no quede confundido con la elección del mejor activo posterior al periodo.

Prueba: `node --import tsx tests/coreOracleFixedGlobalNav124.unit.tsx` sobre datos sintéticos, ambas unidades de escenario, diferentes esfuerzos, Global inferior a otro fondo, ausencia incluso con ESG, céntimos firmados y valores grandes, paridad de resultado sin mutación. No se modifican motor, traza, órdenes, alertas, fiscalidad ni datos.
