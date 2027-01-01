# NAV206 — Elegir el core cuando se realizan aportaciones periódicas
01/01/2027. Hipótesis distinta al capital único: una cartera con aportaciones puede tener resultados monetarios diferentes al mismo índice comprado una vez. No consta estudio equivalente en los antecedentes consultados; NAV138 y NAV187 trataban reconstrucción contable de aportaciones y no este conjunto de políticas fijas sobre los fondos exactos NAV82. Todas las ventanas históricas están consumidas; no es una validación de predicción independiente ni una recomendación de inversión.

## Método
Plan fijado antes de ejecutar: 10.000 € iniciales + 250 € al primer VL común de cada mes posterior, sólo como escenario ilustrativo (no son los importes de Fer). Todos los fondos exactos disponibles en cada ventana, inversión fija desde el inicio. Adicionalmente Global 80% + USA 500 20% con compras siempre 80/20 y con compras dirigidas a corregir desviación al 20%, sólo con dinero nuevo y sin vender. 0/25 pb por compra sobre el importe invertido, sin coste fijo hipotético ni impuestos/plazos/cargos reales. Cada entrada se descuenta por igual; sin coste de liquidación para nadie. Cuantificación de participaciones con 15 decimales y dinero con 19, redondeo conservador del gasto, residuo retenido y reinvertido (máximo 5,15e−13 €). Rendimiento monetario por XIRR y caída del valor temporal excluyendo entradas; no confundir crecimiento por aportar con rentabilidad.

38 escenarios, 424.888 comprobaciones de ledger entero, conciliación de efectivo y cartera flotante independiente, TWR y XIRR con residual independiente; 80 adicionales comprobando identidad lineal de la cartera con compras fijas y aportaciones/ganancias; 8 CSV exactos por SHA256, repetición idéntica. Ejecutado realmente en JS alojado; no CLI Node debido a ordenador indisponible. No se publica el histórico bruto. Plan SHA 497c32b935285f1d58dd9cd576d6a25c6839383decc5b97c8c6e38667dd79410; resultado SHA 0dd74c9bfe366da9b7f64a802f1d99a088e44b293e87dbec951b6abe211cf509.

## Caso 25 pb por compra
| Política | 2014–26, aportado 46.250 € | XIRR | DD temporal | 2020–26, aportado 29.500 € | XIRR | DD temporal |
|---|---:|---:|---:|---:|---:|---:|
| Global | 120.751,22 | 12,37% | −33,76% | 55.479,33 | 14,45% | −20,31% |
| USA 500 | 140.404,38 | 14,24% | −33,64% | 58.440,20 | 15,65% | −23,78% |
| Global+USA 80/20 por compra | 124.681,86 | 12,77% | −33,73% | 56.071,51 | 14,70% | −21,04% |
| Global+USA 80/20 corregido con aportaciones | 124.452,06 | 12,75% | −33,73% | 56.070,69 | 14,70% | −21,01% |

USA supera Global por 19.653,16/2.960,87 € en las ventanas consumidas, pero en la reciente su DD es 3,47 pp peor. La cartera 80/20 fija aporta +3.930,63/+592,17 €, con DD reciente 0,73 pp peor; corregir peso sólo con aportaciones aporta +3.700,83/+591,36 €, DD reciente 0,70 pp peor, 244/150 compras frente a 292/158 sin corrección (48/8 compras menos), peso final 20,04/20,02% en lugar de 22,52/20,84%; sin ventas. Coste proporcional total igual 115,34/73,57 €, porque todo el dinero se invierte, no se presupone coste por operación. Europe, Japón, EM, Eurozone y ESG pierden rentabilidad vs Global en ambos cortes donde existen. Japón amortigua DD largo 7,35 pp pero pierde 25.473,25 €; no supone que sea defensa fiable. Los resultados detallados conservan todos los fondos y costes.

No se debe extrapolar el resultado USA: NAV199 mostró el resultado contrario en 2003–2013 de capital único, y no disponemos de VL mensuales exactos de aquella clase y fechas para replicar aportaciones allí. La opción de ajustar con aportaciones reduce operaciones sin venta; no demuestra alfa ni estrategia superior en adelante. Es investigación guardada, sin modificación del motor ni órdenes.
