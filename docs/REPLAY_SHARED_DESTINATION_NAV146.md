# NAV146 · ¿Afectó el defecto de destino compartido a la prueba 2021–2022?

29/12/2026. Archivo histórico publicado el 24/12/2026, blob aec6a3697242f47ee5dbe47f61ea53783d43de7f, SHA-256 6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212. Auditoría descriptiva sin volver a ejecutar ni recalibrar el periodo.

| Fecha de señal | Ventas previstas / ejecutadas | Compras previstas / ejecutadas | Fecha de ventas | Contexto core archivado en fecha exacta |
|---|---:|---:|---|---|
| 01/07/2022 | 2 / 2 | 0 / 0 | 04/07/2022 | DEGRADED_INCUMBENT_HOLD, sin sustituto seleccionado |
| 01/11/2022 | 2 / 2 | 0 / 0 | 02/11/2022 | DEGRADED_INCUMBENT_HOLD, sin sustituto seleccionado |

Son las únicas fechas con más de una señal de venta entre las 558 señales y 24 fechas registradas. Las diez operaciones tienen señal ejecutada con identidad exacta (14 campos por operación). No aparecen retornos al core explícitos en las cuatro ventas. No hay constancia del defecto específico de NAV144 (venta unilateral de dos orígenes y compra bloqueada) en estas dos fechas. **No se puede cuantificar el efecto histórico de NAV145:** el archivo no conserva las relaciones de destino por origen ni el grupo previo a la ejecución. Coincidir en fecha, razón o destino mencionado no demuestra un vínculo; el contexto core antiguo tampoco vincula de forma inequívoca la fecha causal real (NAV140). No equivale a demostrar que nunca hubo una rotación prevista o a validar una nueva política. No se debe atribuir la pérdida respecto al benchmark a este defecto.

El resultado de NAV145 sí está confirmado por cierre rápido GitHub del commit b9d4bebfa34a02cc01a38dcd7e63ff5c69e2ce64, run 52576865352, conclusion success. No acredita publicación web.

Reproducir: `python scripts/auditArchivedSharedRotationNAV146.py <archivo-full.json>`. SHA-256 del resultado 4d7a5d7abcff1b06fe339968cafb85c6b72eae962cf07f15a369ac405d938d4e; repetición byte idéntica, contraste Node independiente de las fechas, órdenes, contexto y ausencia de vínculo, cuatro mutantes rechazados (duplicado, identidad, cobertura, fecha). El bruto se conserva sólo en el archivo autorizado original.

## Siguiente mejora verificable

Capturar la identidad explícita de grupo/destino/orígenes **antes** de ejecutar las señales de un replay futuro, con fecha de decisión y asOf por separado. Asignar identidad exacta de cada señal de venta y compra; distinguir en planificación, preflight y ejecución (incluidas las que no generan operación). Una ausencia de registro antiguo sigue siendo N/D. No inferir grupos a partir de texto o efectivo; no convertir la reserva simulada de NAV145 en una liquidación real. Probar grupos de dos y tres orígenes, bloqueados, independientes, mezclados y caso sin grupo. Exportación/progreso/importación y visualización deben mantener semántica y mostrar N/D para archivos anteriores; paridad funcional con captura desactivada. No cambiar el motor económico ni reabrir una muestra consumida.
