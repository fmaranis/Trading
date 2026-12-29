# NAV139 — qué hizo realmente la selección inicial del core

**Diagnóstico: la asignación inicial a ESG Developed World amplificó una diferencia de producto frente al Global de referencia. No se acredita que una política nueva de elección sea mejor; no modificar el motor.**

## Registro publicado

Misma exportación que NAV138, SHA-256 `6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212`, blob `aec6a3697242f47ee5dbe47f61ea53783d43de7f`, 24/12/2026, 2021–22, capital 10.000 €, ZERO, sin flujos externos registrados. Primera señal 01/01/2021, ejecución 04/01/2021. En las 34 señales registradas de esa fecha hubo 4 BUY y 30 AVOID. El código de la revisión actual se inspecciona separadamente; no reconstruye los inputs no registrados del motor histórico.

| Core observado en la primera fecha | Consenso | Timing/score | Acción | Importe recomendado |
|---|---:|---|---|---:|
| Global IE00B03HD191 | +3 | WAIT / 0 | AVOID | 0 € |
| ESG Developed IE00B5456744 | +4 | ENTRY_READY / 80 | BUY | 8.371,03 € |
| EUNL | +4 | ENTRY_STRONG / 90 | AVOID | 0 € |
| VWCE | +4 | ENTRY_STRONG / 90 | AVOID | 0 € |

La razón archivada de ESG dice estimación frente al efectivo +27,7 pp, objetivo estratégico de starter 750,53 €, timing 25% limitado a 300 €, orden pendiente 187,63 €. Pero `[CORE_ARCHITECTURE_V1:CORE_TOP_UP]` añadió el residual sobre reserva operativa del 5% porque `DYNAMIC_CORE_SELECTOR_V1` seleccionó ese fondo. El importe ejecutado fue 8.371,027778 €, el 83,71% del capital de partida: aproximadamente 8.183,40 € adicionales respecto a aquella orden de starter redondeada. Las otras 3 compras iniciales, sus precios y cash ya están conciliados en NAV138.

**No equivale a escoger por timing.** En el código actual `src/investment/decision/dynamicCoreSelector.ts` el universo de core es Global, ESG Developed, VWCE, EUNL e IWDA (más identidad aislada de investigación), y se ordenan candidatos aceptados por rawScore + 5 × consensusScore + 0,5 × clamp(exceso vs efectivo, −20, 20). Salud exige evidencia suficiente, no tendencia bajista estructural, consenso no negativo y superar efectivo. No hay un veto explícito ENTRY_READY/WAIT ni prioridad fija en esa función; el core sano incumbente se conserva. `portfolioCoreGatePolicy.ts` aplica el top-up residual después de limitar no-core. La exportación histórica contiene letras de acción, motivos, consenso y timing, pero **no** el score bruto de scanner, lista completa de candidatos aceptados, todos los flags de salud o ranking de selección. Por tanto no se puede volver a calcular ni asegurar por qué ESG ganó frente a EUNL/VWCE o por qué Global no superó el ranking. WAIT explica el motivo de orden no financiada de Global, no demuestra causa del selector. No confundir la razón registrada con prueba de paridad con HEAD.

Tres compras/adds del mismo ESG, ningún traspaso estructural registrado y cero ejecuciones en otro core de esa lista. La elección inicial permaneció durante la prueba. Global llegó a ENTRY_READY o ENTRY_STRONG en cinco señales posteriores/registradas, pero no tuvo una orden financiada. Esto concuerda con la intención de inercia del core, sin establecer que las condiciones de salud de todas esas fechas fueran las del código actual.

## Comparación adicional usando solamente marcas del fondo mantenido

ESG sigue abierto desde la primera compra. En 515 marcas del 04/01/21 al 30/12/22, se divide el valor archivado de esa posición entre las unidades acumuladas de las tres compras (cero ventas, comisiones e impuesto estimado en ese fondo). Se reconstruye el precio implícito *de esa valoración*, no el NAV original de un proveedor. Multiplicar por 10.000 €/precio de primera ejecución da la curva hipotética 100% ESG mantenido, sin coste ni impuesto adicional, misma fecha de inicio/cierre que el benchmark. No se presume que ese precio sea negociable; no se mezcla la rentabilidad de todos los lotes. La primera marca coincide con la compra a menos de 0,00001 €; comprobación independiente con otro método de suma y doble precisión.

| Comparador | Fin | Retorno | DD máximo |
|---|---:|---:|---:|
|100% Global, reportado|11.534,51 €|+15,35%|16,90% reportado|
|100% ESG, marcas implícitas|10.765,30 €|+7,65%|20,38% calculado|
|Cohorte inicial, mantener (reportado)|10.554,17 €|+5,54%|N/D|
|Motor (reportado)|10.509,33 €|+5,09%|18,89%|

Puente descriptivo: ESG implícito − Global = −769,21 €, cohorte mantenida − ESG implícito = −211,13 €, motor − cohorte = −44,84 €; total −1.025,18 €. El primer término equivale al 78,46% de la diferencia inicial de −980,34 €; **no** es atribución causal aislada del selector porque el benchmark Global no aporta su curva ni metodología de precio independiente en este archivo y no se controlan las demás diferencias de cartera. No hay precios posteriores a la venta de los emergentes para recomponer todo el hold de forma independiente.

## Conclusión

El riesgo principal observado de esta muestra es asignar automáticamente un gran porcentaje al producto ganador del selector al iniciar desde cero, no una sucesión de rotaciones diarias; la alternativa ESG no amortiguó las pérdidas frente al comparador Global. NAV134–137 ya descartaron promoción de rotación defensiva por evidencia insuficiente. No trasladar el resultado 2021–22 a una preferencia fija por otro fondo. La siguiente mejora útil es conservar en las futuras auditorías el **ranking y motivos completos** de selección del core, vinculado a fecha y sesión, en vez de inferirlos del texto o reoptimizar esta muestra. Verificar los contratos actuales antes de duplicar campos, no alterar decisiones. Para validar una nueva política se requiere evidencia nueva y comparable fuera de muestra.

Reproducción offline: `python scripts/auditArchivedCoreChoiceNAV139.py ARCHIVO_COMPLETO`. El comando rechaza otro hash, falta de marcas, operaciones no compatibles, tasas o flujos explícitos. 11 pruebas unitarias, 1.548 comprobaciones independientes JS sobre la exportación, 515 marcas. El JSON bruto no se añade a main. Sin cambios productivos, sin operaciones.
