# NAV105 — proyección observacional de efectivo desde apuntes

El motor productivo NAV103 sigue sin cambios. En la trayectoria diaria
actual se aplica el devengo sobre cada valoración como si fuera un apunte
de caja; con retención y capitalización neta, el intervalo no es asociativo.
Esta investigación no cambia cuándo se capitaliza, cómo se determina la
base fiscal, la selección de activos, la frecuencia de revisión ni el
benchmark. El modelo fiscal existente se usa únicamente como simulación.

El prototipo `scripts/research/replay_cash_projection_nav105.ts` recibe
anclas ordenadas (fecha, saldo contabilizado después de los eventos y base
simulada anual de intereses y ganancias ya contabilizados). Para una fecha
intermedia calcula una estimación a partir del último apunte, clonando el
estado fiscal y usando la función de devengo y tramos ya existentes. No
modifica las anclas, los contadores de interés ni el contexto ENGINE/PATH.
La densidad de la gráfica no cambia ningún saldo contabilizado. Los
importes intermedios son proyecciones, no apuntes, y las fechas de mercado
no pasan a ser fechas de capitalización. El interés devuelto es desde el
ancla, no un acumulado global.

`node --import tsx scripts/research/replay_cash_projection_nav105.test.ts`
comprueba 229 aserciones: API real de devengo/ledger del motor frente al
prototipo, ocho combinaciones (fija/BCE, contexto confirmado/no confirmado,
0/8%), cambio de año, aportes/retiros y ganancia simulada, invariancia de
muestreo y no mutación. Los casos son sintéticos; no emplean cartera real.

Pendiente: capturar anclas reales con orden estable de eventos en los
wrappers completos (incluidos traspasos diferidos y lotes sincronizados),
comparar todos sus hashes económicos y tratar la curva benchmark con su
propia política de apuntes. No se integra esta investigación a la UI, ni
se impone igualdad artificial con el valor final.
