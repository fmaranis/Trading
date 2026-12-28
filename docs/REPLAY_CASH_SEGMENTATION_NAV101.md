# NAV101 — Aislamiento fiscal de las trayectorias de efectivo y diagnóstico de segmentación

Pruebas del wrapper real, con datos sintéticos desde 03/01/2022 a 31/12/2025 (sesiones laborables, sin decisiones de inversión). Se contrastan fórmulas separadas por fechas de capitalización y escala fiscal **del modelo existente**, no una comprobación legal ni de rentabilidad futura. Escenarios TAE 0/8%, proxy BCE histórico almacenado, capital 10.000/1.000.000 €, aportación/retirada explícitas incluso fuera de sesión, revisiones mensuales y trimestrales, mantener, base fiscal confirmada/no confirmada. Se distingue cada intervalo de caja, cambio de tipo y año fiscal según el contrato actual.

## Defecto confirmado y corregido

La trayectoria estática de mantener se calcula antes que la del motor. El contexto fiscal global cambiaba a PATH al retroceder por primera vez, pero **no limpiaba la base anual al comenzar una segunda trayectoria**. Con contexto confirmado, el gráfico del motor tributaba sobre los intereses ya computados en la trayectoria de mantener, incluso cuando ambas tenían exactamente las mismas posiciones. Los resultados del motor y comparador principal no eran los afectados.

Se añade inicio explícito de cada trayectoria independiente: reinicia sólo estado fiscal y contadores de PATH, conservando íntegros totales de ENGINE. No se toca ejecución, estrategia, tipos, tramos, base fiscal inicial, frecuencia, órdenes ni resultado económico del motor. La evidencia independiente reproduce exactamente tanto el cálculo contaminado anterior como el correcto, con la misma fórmula por sesiones. Los importes finales de motor, impuesto de interés y benchmark se conservan **exactamente** en los nueve casos.

| Fixture sintético | Motor − gráfico anterior (€) | Motor − gráfico corregido (€) | Contaminación eliminada (€) |
|---|---:|---:|---:|
| TAE 8%, 1M, base previa 5.990 € | 4.241,96 | 211,66 | 4.030,31 |
| BCE, base previa 49.990 € | 19,86 | 19,02 | 0,84 |
| BCE con flujos | 20,05 | 19,21 | 0,84 |
| TAE 8%, flujos, base 5.990 € | 4.266,57 | 234,82 | 4.031,76 |
| TAE 8%, trimestral, base 5.990 € | 4.689,26 | 658,95 | 4.030,31 |
| TAE 8%, no confirmado (1M) | 182,40 | 182,40 | 0 |

421 comprobaciones independientes, incluyendo identidades congeladas de motor/impuesto/benchmark. La trayectoria ya no hereda la base de otra trayectoria. Las diferencias residuales **no se ocultan**: el modelo reinvierte interés neto en cada evento/decisión del motor, gráfico en cada sesión, benchmark entre cambios de tipo/ejercicios y flujos. El benchmark de 1M al 8% no confirmado, sin inversión, difiere 2.103,07 € respecto al motor mensual. Con mantener sin decisiones y base progresiva, motor y benchmark finales coinciden mientras gráfico diario difiere 1.553,17 €. La capitalización antes/después de retención sobre distintos intervalos no es asociativa; igualar los números por ajuste artificial sería incorrecto. Falta elegir o describir explícitamente el calendario económico contractual y reconstruir la gráfica con proyección no mutante sobre los eventos del motor; no cambia aquí.

## Otro defecto reproducido: base conjunta de interés y plusvalía

La documentación de `estimateSpanishTaxOnCashInterest` dice que los intereses y plusvalías comparten base progresiva confirmada. En el replay, la plusvalía usa `positiveGainByYear` separado; `recordActiveReplayRealizedGain` no se invoca. Fixture adicional: 500.000 € en fondo + 500.000 € de efectivo, TAE 8%, base previa 5.990 €, venta sintética el 02/02/2022, ganancia 100.000 €. Interés bruto previo 3.172,67 €; impuesto de venta actual 22.119,60 € frente a 22.183,25 € si se integra el interés ya realizado, **63,65 €** de diferencia antes de contabilizar el efecto de la venta en los intereses posteriores. Es diagnóstico del contrato interno, no una liquidación real. No se modifica la fiscalidad ni se usa en decisiones todavía; requiere contrastar secuencia de eventos/traspasos/pérdidas/años y reglas de base previa, y validar la corrección por separado.

Nada se ejecuta en una cartera real. No se ha constatado una nueva publicación.
