# NAV83 · Camino retrospectivo de ocho indexados core

28/12/2026. **No es una recomendación, una regla de inversión ni una simulación causal.** Se usa exclusivamente la fuente oficial NAV82: 23.572 VL exactos de ocho clases EUR Acc; intersección de las ocho, 1.689 fechas comunes, 1.688 intervalos 09/06/2020–24/12/2026. No se rellenan ausencias, no se presume la fecha de publicación ni la operabilidad histórica en MyInvestor. Muestra descriptiva consumida, no apta para estimar la ventaja futura. No se ha modificado la política LEGACY, cartera, alertas, simulador productivo, ni ejecutado órdenes.

## Comparaciones predeclaradas

Capital inicial hipotético 10.000 €. Comprando y manteniendo el fondo global IE00B03HD191: **24.221,62 €**; cartera inicial equiponderada sin rebalancear: **21.271,34 €**; mejor fondo singular escogido ex post (IE0032126645): **26.120,27 €**. El oráculo que elige al ganador de cada intervalo conoce todos los VL futuros y cambia 1.459 veces (de 1.688 intervalos; 180 intervalos todos perdieron); su acumulado de 66.412 millones de euros es un límite matemático imposible de realizar, no una expectativa, ni una ventaja causal. Este juego de retrospectiva exagera especialmente las diferencias entre mercados/etiquetas de valoración. La misma cifra con 10 pb hipotéticos por cambio sigue siendo irrealizable, pues no incorpora demoras. No confundir el oráculo diario con posibilidad de capturar esos movimientos.

El estudio restringido **también conoce el futuro**, pero limita los traspasos. Se fijó un máximo de 20 cambios en todo el periodo, permanencias 5/10/20/40/60, esperas en efectivo 1/3/5/8 intervalos comunes, coste total hipotético 10 puntos básicos (0,10%) al salir, efectivo sin intereses, entrada y salida secuenciales, sin operación al final ni doble exposición, fiscalidad no modelada. Estos intervalos no son plazos de liquidación contractual. Se maximiza capital final y se reconstruyen fechas, efectivo, coste y tenencias. El último tramo no necesita cumplir una permanencia antes de salir si no se sale. Se escoge la inversión inicial a posteriori.

### Escenario central predeclarado: 20 intervalos de permanencia mínima, 3 de espera, 0,10% coste

| Cambios máximos | Cambios efectivos | Capital final € | DD máximo | Días naturales en efectivo | Mediana de tenencias cerradas, días naturales | Costes € |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 0 | 26.120,27 | -23,77% | 0 | N/D | 0,00 |
| 1 | 1 | 31.684,12 | -17,32% | 5 | 1758 | 19,40 |
| 2 | 2 | 38.645,08 | -17,32% | 10 | 876.5 | 44,89 |
| 3 | 3 | 46.259,64 | -17,32% | 15 | 253 | 67,39 |
| 6 | 6 | 73.125,33 | -17,32% | 28 | 347.0 | 194,65 |
| 10 | 10 | 111.524,11 | -11,86% | 46 | 158.0 | 396,18 |
| 20 | 20 | 222.282,75 | -10,82% | 92 | 75.0 | 1.516,23 |

Con máximo 20 cambios en 6,5 años, los 20 son utilizados; mediana 75 días naturales de tenencias cerradas, 92 días naturales en efectivo, 60 intervalos comunes fuera. Con 6 cambios, mediana 347 días naturales. No significa que una frecuencia sea la mejor para operar: se eligieron cambios con conocimiento del futuro. En el horizonte completo el esfuerzo manual equivalente terminal de 50/100/250/500 €/cambio no reduce el presupuesto seleccionado en el escenario central porque el valor artificial de conocer el futuro excede esa penalización. Ello no justifica asumir que conviene cambiar tantas veces en vivo.

### Sensibilidad completa: capital final (€), máximo 20 cambios

| Permanencia mínima | Demora 1 | Demora 3 | Demora 5 | Demora 8 |
|---:|---:|---:|---:|---:|
| 5 | 186.546,73 | 227.399,24 | 231.851,21 | 235.315,80 |
| 10 | 185.966,97 | 226.646,53 | 231.851,21 | 228.642,12 |
| 20 | 182.728,77 | 222.282,75 | 226.373,54 | 221.419,06 |
| 40 | 155.605,57 | 180.749,96 | 190.203,71 | 184.174,78 |
| 60 | 122.841,05 | 152.953,01 | 157.954,70 | 152.112,51 |

Que una demora más larga pueda generar un capital ex post mayor no es evidencia de que retrasar una transferencia sea bueno: el oráculo aprovecha deliberadamente ventanas de pérdidas mientras está en efectivo. No seleccionar un plazo ni una permanencia por este resultado. Para cualquier prueba causal posterior hay que fijar ventanas de información, cortes y liquidación reales, controlar costes/fiscalidad y probar en periodos no consumidos.

## Verificación y uso

- 20 escenarios × 21 presupuestos = 420 rutas verificadas. DP retrospectiva de sufijos y DP independiente de prefijos arrojan el mismo máximo logarítmico, verificado por reproducción de capital con fracciones exactas (2.520 aserciones de malla completa). La celda central se comprobó adicionalmente con DP de prefijos en fracciones racionales exactas en sus 21 presupuestos. No se afirma que toda la malla use DP racional exacta: el recorrido se evalúa exactamente, y los dos optimizadores de la malla usan flotantes con tolerancia 1e-11; la central sí tiene prueba de optimalidad exacta. Casos pequeños: 6.480 aserciones frente a enumeración exhaustiva racional, incluyen empate, cero demora y cero coste. Se verifica partición de tiempo, número efectivo, costes, límites y monotonicidad presupuestaria. El capital exacto sólo se redondea al presentar.
- Ocho CSV privados compatibles con el importador existente (`ISIN.csv`, `date,nav_eur`, 23.572 registros, menos de 5 MB), chequeados exactos contra XLSX y los 1.689 VL comunes. La vista actual de main limita a 260 intervalos por cálculo y la matriz a cuatro fondos; no se amplían los límites ni se publica el histórico bruto en GitHub. Este estudio de horizonte completo se ejecutó en un script separado. La web actual aún requiere republicación y no se presume que muestre esta vista.
- Fuente privada reproducible (NAV82): SHA del CSV común `532d007969b81d0b125510444350b1d4816e7b7833c376a7b707738acf33c6ef`. Script `scripts/research/core_oracle_eight_nav83.py`, ejecución local con Python/NumPy. Resultados detallados y CSV se conservan en Library privada. Sin coste, sin peticiones a proveedores ni movimientos de cartera. Próximo: frontera y diagnóstico visible en app sólo tras resolver publicación; análisis de atributos previos al ganador y validación temporal separadas, nunca convertir el oráculo en una señal.
