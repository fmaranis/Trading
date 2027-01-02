# NAV223 — ¿compensó salir temporalmente a efectivo?
Atribución retrospectiva de las operaciones ya archivadas en NAV203 (volatilidad) y NAV204 (amplitud regional), con tres sesiones de retraso de señal, 25 pb por operación y efectivo sin remuneración. Por cada venta, se emparejan sus cobros netos con compras posteriores por orden FIFO de efectivo; se compara con las unidades Global que se habrían conservado. No se modifican las señales, fechas ni importes. FIFO es criterio contable de atribución, no fiscalidad ni operación. Los importes se expresan al valor terminal común por 10.000 € iniciales.
| Regla y periodo | Parcelas cerradas favorables / total | Cerradas, € | Abiertas, € | Diferencia total, € |
|---|---:|---:|---:|---:|
| Volatilidad 2014–26 | 2/17 | −5.683,87 | −114,49 | −5.798,36 |
| Volatilidad 2020–26 | 2/7 | −1.071,44 | −79,88 | −1.151,31 |
| Amplitud 2014–26 | 2/12 | −5.258,21 | −218,18 | −5.476,39 |
| Amplitud 2020–26 | 2/5 | −982,59 | −150,87 | −1.133,46 |

Las salidas temporales no compensaron en los recorridos completos. Incluso eliminando la penalización de las posiciones en efectivo todavía abiertas, las cerradas explican casi toda la pérdida. Los dos periodos se solapan y cada parcela puede representar una compra parcial; no son observaciones independientes ni una estimación de probabilidades. Se han verificado las huellas SHA256 de NAV82 y de los dos resultados originales, 190 comprobaciones y repetición byte a byte; un cálculo separado de posiciones y efectivo concilia el final archivado con error inferior a 0,0002 €. No se abren datos reservados, no se imputa un retraso de liquidación adicional ni fiscalidad personal. No hay motivo para activar estas dos reglas.
