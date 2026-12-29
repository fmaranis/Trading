# NAV138 · ¿Por qué quedó por detrás de mantener Global?

**Resultado: en esta exportación histórica es principalmente la cartera de partida frente al benchmark, no el efecto agregado de las decisiones posteriores.** Descomposición de totales registrados, no una atribución causal de rendimiento predictivo. No hay un nuevo replay, orden, modificación de cartera ni ajuste de política.

## Identidad de la evidencia
Replay publicado 24-12-2026 09:50:20.560 UTC, rama replay-results, formato TRADING_HISTORICAL_REPLAY_AUDIT, schema 1 / storage 4. Fichero completo `validation-runs/latest-chatgpt-full.json`, blob Git `aec6a3697242f47ee5dbe47f61ea53783d43de7f`, SHA-256 `6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212`. Legible `validation-runs/archive-chatgpt/2026-12-24T09-50-20-560Z__2021-01-01__2022-12-30.json`, blob `b333a1f7c9e7f42266c7e55f6d36e91d283b04d5`, SHA-256 `fcdf1a20fb8b1e23b37459dec0525f786c190e13a581b49c54572dadcf1012b1`. Ambos contienen el mismo resumen, ejecuciones, posiciones y fecha de exportación; completo incluye 516 marcas diarias y 558 señales. No confundir con replay anterior 2019–22 (auditoría noviembre) ni con HEAD actual. No contiene OHLC/VL del proveedor ni manifest PIT/coverage; no certifica que los datos históricos sean negociables, ni el precio real NEXT_OPEN. No demuestra qué habría generado la revisión actual del motor.

Desde cero (10.000 €), CUSTODIA_ENGINE, revisión mensual AUTO, accounting 01-01-2021 → 30-12-2022, 10 ejecuciones, 4 posiciones, sin aportaciones registradas. Primera señal 01-01-2021 y ejecuciones 04-01-2021; benchmark Global IE00B03HD191 comienza 04-01-2021. Efectivo remunerado histórico ECB DFR floor 0, ajuste fijo declarado 2,5%, método fiscal conservador; los tipos diarios y situación fiscal no constan en la exportación.

## Puente de comparación (totales publicados)

| Concepto | Valor final | Rentabilidad |
|---|---:|---:|
|100% Global, mantener|11.534,51 €|+15,35%|
|Cohorte inicial del motor, mantener|10.554,17 €|+5,54%|
|Motor, incluidas decisiones posteriores|10.509,33 €|+5,09%|
|Diferencia cohorte inicial mantenida − Global|−980,34 €|−9,80 pp|
|Diferencia motor − cohorte inicial mantenida|−44,84 €|−0,45 pp|
|Diferencia motor − Global|**−1.025,18 €**|−10,25 pp|

La identidad es exacta antes de redondear: −980,33855775 −44,84279966 = −1.025,18135742 €. El primer término representa el 95,63% de la diferencia negativa en **estas referencias publicadas**. No significa que ese porcentaje sea "alpha de selección": incluye diferente mezcla de activos, cash de partida, costes/ejecución y definición del benchmark. No se dispone de las marcas terminales de los activos ya vendidos ni de la trayectoria diaria independiente de ambos comparadores; **N/D** atribución completa por activo de esa diferencia. El benchmark 100% cuenta es otra cartera, 10.028,31 €, no es "mantener cartera inicial".

### Primera compra (04-01-2021)
ESG Developed World IE00B5456744, 8.371,03 € (83,71% del capital); EM tradicional 470,67 €, EM ETF 444,83 €, small caps 184,66 €; comisiones iniciales 2 €, efectivo residual tras primeros fills 526,82 € (5,27%). El core de la primera cohorte NO fue el fondo Global estructural de referencia.

## Puente de P&L del motor, independiente de los comparadores

| Activo | Compras | Ventas | Valor final | Beneficio neto |
|---|---:|---:|---:|---:|
|Vanguard EM|470,67|421,68|0,00|−48,99|
|Vanguard ESG Developed World|9.161,32|0,00|9.748,12|+586,79|
|iShares EM ETF|444,83|405,05|0,00|−42,77|
|iShares World Small Cap|184,66|0,00|197,30|+11,64|

Resultado bruto de los activos +510,66487027 €, comisiones −4 €, impuesto estimado 0 €, resultado neto +506,66487027 €. El efectivo de cierre es 563,91354306 €, frente a 561,25258319 € obtenido con sólo los flujos de las operaciones. Diferencia de cash fuera de trades +2,66095987 €, en 76 marcas diarias; consistente con remuneración del efectivo declarada, sin tipos diarios en archivo para verificarla independientemente. Patrimonio de la trayectoria: +509,32583014 €, residual identidad −4,55e−13 €. El resumen reporta +509,32603155 €, diferencia resumen−marca final 0,00020141 € (menos de un céntimo). Las cuatro posiciones coinciden con P&L neto publicado. No confundir plusvalía fiscal con retorno económico.

Los EM fueron reducidos el 04-07-2022 y cerrados el 02-11-2022; su pérdida neta conjunta es 91,76 €. No se puede decir si salió demasiado pronto o demasiado tarde sin los cierres posteriores a venta. En ESG Developed, manteniendo todos los lotes comprados hasta cierre, el inicial aporta +640,64 €, la adición de 02-02-2021 +0,28 €, la adición de 02-12-2022 (779,27 €) −54,12 €, usando unidades y valoración final implícita de la posición, **no** un precio original independiente. Esto es P&L de los lotes reales de la prueba, no una ventaja o desventaja causal por mover cash: el contrafactual del capital no invertido podría ser distinto.

## Auditoría y corrección concreta
El auditor anterior fallaba con CASH_BENCHMARK_FINAL_MISMATCH porque comparaba indebidamente el valor final de mantener la cohorte (10.554,17) con la cuenta 100% cash (10.028,31). Ahora audita la cuenta contra su propio checkpoint y trayectoria; la cartera mantenida se audita por las identidades de retorno, beneficio y diferencia con el motor, sin exigir igualdad entre carteras distintas. No se elimina ninguna comprobación de patrimonio, cronología, ejecuciones, fiscalidad, comisión, drawdown o benchmark Global. Se añade reconciliación contable de movimientos/valoración y puente de tres totales, sólo con capital inicial íntegramente en efectivo y sin flujos externos; bases semilla o datos faltantes retornan N/D sin inventarlos. No se modifica la aplicación productiva ni un dato de replay.

Verificados 27 casos unitarios independientes del auditor, 1.145 comprobaciones Decimal independientes de la exportación y coincidencia de blobs: 516 marcas, 10/10 ejecuciones ligadas a señal posterior y siguiente sesión registrada, comisiones/impuestos, DD motor 18,8927%, máximo residual de patrimonio/invertido 1,82e−12 €. Benchmark Global DD reportado 16,8999% (no recalculable sin curva). Resultado 2021 motor +27,48%, 2022 −17,56%; no hay curvas correspondientes de los comparadores para concluir en qué año surge exactamente toda la divergencia.

## Decisión de investigación
No cambiar motor por esta sola muestra consumida. La siguiente revisión debe concentrarse en por qué se eligió ESG Developed World como 83,7% del capital inicial en lugar de Global y por qué las ventas de emergentes y adiciones se activaron en esas fechas. Contrastar las señales y gates explícitos guardados, sin deducir motivos de señales ausentes ni afinar parámetros en esta misma muestra. Para atribución económica causal por instrumento o regla, recuperar precios de mercado históricos autorizados, trazabilidad PIT y control idéntico con flujos/fechas/costes equivalentes. No publicar operaciones o prometer protección.
