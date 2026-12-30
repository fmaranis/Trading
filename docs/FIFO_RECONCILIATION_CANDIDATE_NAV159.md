# NAV159 — Reconciliación FIFO y revisiones de rotación (candidato, NO ACTIVO)

Base productiva: `7f04c0203306bb2cc9030be425e6d9fedd3e4f9a` (CI 52642161139 SUCCESS). No cambia el motor, la política fiscal, la cartera privada ni el despliegue. Prueba local con activos, lotes y planes enteramente ficticios; no cotizaciones ni operaciones reales.

## Hallazgo reproducible

El control de salud exige que las participaciones registradas coincidan con la posición y exista inversión positiva. El cálculo FIFO de ejecución y la copia del estudio de rotación sólo rechazaban el defecto de participaciones, no su exceso. Con una posición ficticia de 100 participaciones, lotes de 110 y venta parcial de 50, el control real de salud emite `POSITION_COST_BASIS_INCOMPLETE:OLD.DE:tracked=110.000000:portfolio=100.000000` y retorno N/D. A pesar de ello, los otros dos consumidores devolvían FIFO_TRACKED, base 5000 EUR, NO_GAIN, SELL_ETF para REDUCE y ROTATE_NOW. La duplicación completa (200 vs 100) reproduce la misma inconsistencia. El contexto fiscal explícito sin ticker también consultaba el almacenamiento local, en vez de asumir ausencia. Los lotes legítimamente iguales en fecha/importe no son duplicados por definición y se conservan cuando suman la posición.

| Caso sintético | Actual | Candidato |
|---|---|---|
| 100 participaciones exactas, coste 5000 de las 50 vendidas | FIFO / ROTATE_NOW | idéntico |
| 99 participaciones, o sin lotes | N/D / NEEDS_TAX_DATA / REVIEW | idéntico |
| 110 o 200 participaciones | FIFO / ROTATE_NOW / SELL_ETF | N/D / NEEDS_TAX_DATA / REVIEW |
| Contexto suministrado sin ticker pero almacenamiento local contiene lotes | ROTATE_NOW | NEEDS_TAX_DATA |
| Coste inválido o participación no finita en contexto explícito | ROTATE_NOW | NEEDS_TAX_DATA |
| EXIT estructural con base desconocida | SELL_ETF e información de coste N/D | conservado |
| Dos lotes legítimos idénticos que suman 100, coste cero explícito | cifras originales | idéntico |

El candidato comparte una única función pura entre el ledger de ejecución y la revisión con contexto; exige cantidad conciliada por ambos lados con tolerancia absoluta 1e-8 existente, coste/shares finitos y no negativos, fecha con el formato ya exigido y venta no superior a posición. El caso explícito con cero coste se mantiene. Orden cronológico, aritmética FIFO válida y excepciones de EXIT no cambian. Prueba independiente: 30 × 60 + 20 × 90 = 3600 para 50, coste total 8100; se conserva. No deduce elegibilidad fiscal o condiciones legales.

Limitaciones: el decodificador histórico transforma coste ausente, nulo o inválido a cero (no permite distinguirlo de cero explícito). El candidato no cambia ese contrato ni los datos persistidos, ni el registro de ventas, ni la tolerancia de salud (relativa, diferente de la absoluta del FIFO). No garantiza prioridad de costes entre intermediarios/cuentas; falta contexto explícito en overlay de ejecución. La prueba de veto verifica acción de la línea de venta, no la conciliación económica de todas las líneas de destino. Antes de activar, revisar también financiación dependiente de la venta vetada y conservación de caja, preservando las salidas estructurales. Las cifras son pruebas de código, no una recomendación de inversión.

## Evidencia y condiciones de promoción

- 68 aserciones al registrar comportamiento basal; 73 al evaluar candidato; repetición byte idéntica (SHA-256 `00cd565c6f2ba8c927dce93c68ad453d12f61133a3e6fac255ccfcc1de9c3ae5`). Basal `737cb5991faa451773546bc0abc989162023c1f72f83a7314c9bc761b0306b60`.
- 20 suites focalizadas, TypeScript y compilación productiva: PASS; ninguna ejecución financiera real.
- Parche reversible `docs/research/FIFO_RECONCILIATION_NAV159.patch`, SHA-256 `65eccc2984d9bce831db956d9bbd685b5dd33c0dc7b1cc85421b552d82ff25c3`. Aplicado y cotejado byte a byte sobre copia limpia. Incluye dos módulos, prueba y registro CI, no aplicada en main. No activar ni mezclar con candidato NAV156 hasta verificar comportamiento de plan completo y autorización de alcance correspondiente.
