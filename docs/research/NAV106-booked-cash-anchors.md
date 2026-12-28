# NAV106 — anclas reales del replay, investigación aislada

La proyección NAV105 se contrasta con **apuntes capturados del motor real**
en los wrappers sintéticos existentes NAV100, NAV101 y NAV102. No se
incorpora un hook productivo ni se cambia el motor, el benchmark, la
valoración publicada, la política de cartera o el modelo fiscal.

En una copia extraída del ZIP NAV105 (no en un checkout Git), ejecutar
`node scripts/research/replay_cash_anchor_instrument_nav106.mjs --disposable-checkout`.
El script exige SHA exactos de los dos archivos del motor, se niega en un
checkout Git, ejecuta las bases intactas, instrumenta sólo la copia
desechable y restaura cada archivo en finally; un apagado abrupto requiere
descartar la copia. Los tests usan carteras y series sintéticas. No
ejecutar sobre una instalación productiva.

Se capturan en orden los apuntes INITIAL, ACCRUAL, EXTERNAL_FLOW, BATCH,
STATIC_BUY/EXIT y FINAL con saldo, base de ahorro anual acumulada (interés
+ ganancia imponible del modelo), interés bruto y retención ya contabilizada.
No se cambia el orden de eventos ni se registra interés adicional. Para
proyección diaria se usa el último apunte de cada fecha, nunca se toma una
ancla futura. Los casos con reloj contable posterior al inicio de la serie
no proyectan arbitrariamente un saldo antes de la primera ancla.

28 casos, 525 apuntes, 467 anclas únicas por fecha, 9 flujos y 21 lotes:
4.216 comprobaciones nuevas (incluidas fechas, orden, devengo de cada
intervalo, diferencia de caja por flujo o lote, base por ganancia neta del
diferimiento, final, y muestreo independiente). 12.821 puntos proyectados.
Los outputs completos previos de los tres scripts se conservan byte a byte;
NAV102 y NAV100 incluyen hashes de los resultados completos (NAV100
también sus snapshots); NAV101 compara sus métricas congeladas. La
investigación no sustituye un cierre económico ni pretende igualdad entre
el motor y el benchmark cuando sus frecuencias contables difieren.

Siguiente: diseñar captura de anclas **productiva sólo si no altera el
contrato** y proyección del benchmark con su propio calendario de apuntes
(no usar el del motor); separar claramente las estimaciones intraperiodo
de los saldos contabilizados. Mantener el camino antiguo hasta que se
acredite equivalencia de estrategia, órdenes y fiscalidad, incluyendo
casos causalmente incompletos y errores del motor.
