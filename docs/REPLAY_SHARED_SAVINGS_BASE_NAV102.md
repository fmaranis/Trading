# NAV102 — Base del ahorro conjunta del replay

Corrección de coherencia del modelo fiscal interno confirmado, no una
interpretación normativa, un cálculo fiscal personal ni una orden. El
contrato de `estimateSpanishTaxOnCashInterest` ya declaraba base progresiva
compartida entre intereses y ganancias imponibles. En NAV101, las ventas
usaban sólo ganancias acumuladas y el contexto de intereses nunca recibía
las ganancias. Ahora cada venta, después del devengo al día ejecutado,
consulta el mismo registro anual del contexto y añade **una sola vez** la
ganancia positiva imponible. El núcleo aislado sin contexto conserva el
registro anterior; el contexto no confirmado mantiene exactamente los
porcentajes simulados anteriores (30% ganancias, 19% intereses).

La fracción diferida se calcula con el mismo importe de traspaso/gross
que ya se usa en el motor; no se considera ganancia imponible un
traspaso íntegramente diferido ni pérdidas. El modelo no cambia FIFO,
costes, fechas, escala, tratamiento de pérdidas, supuestos de elegibilidad
ni reglas de decisión. La trayectoria gráfica conserva el impuesto
contabilizado por el motor en cada venta e incorpora el importe imponible
al registro propio del camino sólo a efectos de intereses posteriores.
El comparador mantener, benchmark de efectivo y trayectorias parten de
sus propios registros. La segmentación de intereses diaria vs mensual
sigue siendo distinta; **no** se fuerza igualdad de curvas.

Verificaciones sintéticas: 9 escenarios reales del wrapper,
interés→venta→interés, dos ventas positivas el mismo día, cambio de año,
traspaso total y parcial, pérdida, tasa cero, contexto sin confirmar y
liquidación terminal HOLD_ONLY. Comparación independiente de saldos,
intereses, impuestos por venta e intereses, y cada punto diario. Tres
resultados completos congelados antes/después (tasa cero, dos sin
confirmar). En el ejemplo sintético de 1M con devengo y dos ventas, el
total de impuestos del modelo sube aproximadamente 759,41 €, no una
recomendación de inversión ni resultado de cartera real. Se conserva
la reproducción histórica de NAV101, que debe ejecutarse sobre su SHA
original para observar el defecto; el nuevo test actual es
`scripts/research/replay_shared_savings_base_nav102.ts`.

Pruebas: las regresiones de remuneración/fiscalidad, ejecución dinámica,
lotes y traspasos, flujos, política estática y cierre de superficie,
más NAV95, NAV97, NAV99, NAV100 y NAV101 (casos sólo efectivo), se
ejecutaron. La comprobación estática antigua
`replayInitialPortfolioModes.unit.ts` falla por esperar literalmente
`const portfolioDecision = PortfolioDecisionEngine.evaluate({`;
el mismo fallo se reproduce en el ZIP exacto NAV101 sin el cambio.
El motor conserva el evaluador de producción por defecto; no se ha
modificado ni silenciado esa comprobación histórica.
