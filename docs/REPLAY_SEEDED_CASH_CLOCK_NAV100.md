# NAV100 — Remuneración de efectivo de cartera inicial antes de primera revisión causal

Caso reproducido en el wrapper real de replay, con 10.000 € sintéticos, fecha solicitada 07/09/2020, primera revisión causal 17/09/2020 (historia insuficiente antes), sin órdenes del selector. La cartera inicial está definida desde el día solicitado. En NAV99, el motor comenzaba a remunerar su efectivo en la primera revisión aunque las posiciones y la trayectoria empezaban el día solicitado, provocando resultados económicos incoherentes.

Cambio acotado: si hay una cartera inicial con efectivo positivo y la primera revisión es posterior a la fecha inicial, el reloj del efectivo arranca en la fecha inicial; el resto de la lógica de selección, ejecución, costes, impuestos, lotes y remuneración permanece sin cambios. Con cartera desde cero, cero efectivo inicial, primera revisión coincidente o flujo temprano ya corregido, el resultado se conserva donde no se modifica la contabilidad. No se inventan órdenes ni decisiones anteriores. Los puntos anteriores a la primera revisión quedan con régimen desconocido / método N/D, no se etiqueta retrospectivamente el régimen futuro. La primera revisión y el periodo contable se distinguen en el resumen activo y en el resultado (campos opcionales, los checkpoints antiguos siguen siendo legibles).

| Fixture | Final NAV99 | Final NAV100 | Trayectoria NAV100 |
|---|---:|---:|---:|
| 5.000 € posición + 5.000 € efectivo, TAE 8% | 10.767,111659 | 10.775,689437 | 10.775,684797 |
| Mismo, TAE 0% | 10.750,000000 | 10.750,000000 | 10.750,000000 |
| 10.000 € efectivo, TAE 8% | 10.034,223319 | 10.051,378875 | 10.051,369595 |
| Cartera mixta, aportación y retirada después de revisión | 11.268,821448 | 11.277,399224 | 11.277,395523 |

La posición sintética se valora desde su precio inicial; sólo el efectivo recibe interés. Se verifican saldo por intervalos con fórmula independiente de TAE y 19% de retención sin contexto confirmado, impuestos, saldo de cada revisión, valor de posición, flujo exacto y ausencia de órdenes previas. 70 checks NAV100, 6 hashes completos sin cambio (no caja, no retraso, cero desde efectivo, flujo temprano NAV99, mantener y flujo con no retraso); NAV99 se actualiza exclusivamente para verificar el caso previamente documentado como pendiente (106 checks), los otros hashes se mantienen. Diez hashes NAV97 de lotes sincronizados conservados.

Limitación mantenida: el motor capitaliza entre decisiones/eventos; el gráfico y el benchmark tienen segmentaciones distintas. Las diferencias terminales de céntimos en estos fixtures no se fuerzan a cero ni se ocultan. Se debe contrastar esa segmentación por separado, incluyendo contexto fiscal progresivo, sin introducir una nueva política económica. No se ha certificado un resultado histórico real ni una rentabilidad futura; no se han realizado órdenes, consultado carteras reales ni tocado su contenido.

Validaciones adicionales: guards NAV95, fiscal NAV93, replay dinámico, batch, instrumentos mixtos 15/15, flujos externos, presentación fiscal/cronología y cierre de superficie 44/44; TypeScript y build completados. Prueba real del panel activo en navegador móvil/escritorio con checkpoint sintético restaurado: las dos fechas visibles, versión antigua sin fechas compatible, sin solicitudes externas ni desbordamiento.
