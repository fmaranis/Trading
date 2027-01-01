# NAV210 — Conclusión de la investigación sobre el core

01/01/2027. El objetivo es determinar si una regla disponible antes de invertir permite superar el core global, no escoger al ganador una vez conocido el futuro. Esta síntesis verifica 20 archivos ya abiertos de NAV193–209, el resultado PIT R2 y los controles de exposición equivalente. 377 comprobaciones de identidad/selección/aritmética; los SHA-256 constan en el índice JSON y los 20 blobs Git coinciden con main baa72b21189fb3f07c6b00af8a95a9ffeba0c64c. No es un backtest nuevo ni evidencia independiente.

## Decisión por hipótesis

| Hipótesis | Magnitud y riesgo | Decisión de investigación |
|---|---|---|
| Rotar por fuerza relativa, 5 pp/60 etiquetas (NAV193–194) | Sin espera ni costes, pierde 593,43 € (reciente) y 3.562,54 € (largo) por 10.000 € iniciales. Con espera ficticia de 3 etiquetas gana 2.584,72/529,82 €, pero los días sin exposición explican +3.527,70/+4.965,34 €. Comisiones −349,55/−872,97 €. | No admitir: no se demuestra mejor elección. |
| Rotación lenta, fuerza y menor caída (NAV195–196) | NAV195 pierde 36,83/47,34 pp recientes y 126,89/138,20 pp largos frente a Global; elegir Global frente a ESG no cambia nada. Elegir sólo al iniciar para 36 meses (base) pierde en promedio 0,18/1,35 pp/año por fuerza y 0/0,44 pp por menor caída, reciente/largo. | No admitir estas reglas; no retocar la muestra. |
| Menor volatilidad o amplitud regional para reducir exposición (NAV203–204) | 25 pb por tramo, retardo de 3 etiquetas, efectivo 0%: volatilidad −5.798,36/−1.151,31 € (largo/reciente); amplitud −5.476,39/−1.133,46 €. DD largo no mejora; sólo volatilidad reciente mejora 0,58 pp. Contra exposición promedio equiparada ex post: volatilidad −2.628,65/+34,91 €; amplitud −2.883,90/−214,75 €. | No justifican amortiguar mediante timing. |
| Sobreponderación USA (NAV198–200) | 20% adicional buy & hold por 10.000 €: −221,21 € en 2003–13, +1.945,26 € en 2014–26, +379,73 € en 2020–26. DD reciente −21,05% vs −20,30% Global. Reequilibrio anual 25 pb: −202,19/+1.801,84/+379,16 €. | Es exposición estructural, no alfa. No imponer cambio automático. |
| Regiones y emergentes (NAV201–202, 205) | 20% cesta USA/Europa/Japón anual 25 pb: −183,28 € en 2007–13, −992,71 € largo, −385,10 € reciente; DD mejora 0,15/0,59/0,69 pp (anual/diario). 20% EM: −3.620,25/−1.284,81 €, mejora DD 0,53/1,03 pp. | Sólo posibles diversificadores bajo un objetivo de riesgo explícito; no superioridad. |
| Aportaciones y USA (NAV206–209) | 250 €/mes: 80/20 fijo añade +3.930,63/+592,17 € largo/reciente; 2003–13 con 3.000 €/año añade +434,97 € pese a que USA tiene menor TWR. El mismo caso cerrando 2012 pierde 41,30 €. NAV209 fuerza relativa sobre nuevas aportaciones: +240,99/+17,75 € vs Global, pero sólo +18,35/+1,16 € frente a igual importe destinado a USA sin señal; DD reciente empeora 0,08 pp. | Separar resultado de aportaciones y exposición de poder predictivo. No hay señal material. |
| Rentabilidad operativa empresarial (NAV197 y PIT R2) | Hi10 vs mercado USA +3,28/+0,52 pp/año en ventanas académicas; sólo 49,21/11,57% del exceso logarítmico vs global es interno a USA. En ventana débil, 100 pb ida/vuelta y 25 pb/año dejan +0,00274 pp/año con sleeve 10%. Traducción PIT R2: 12,68% CAGR vs SPY 17,57% y URTH 14,99%; 0/5 y 1/5 intervalos vencidos. | FALLÓ traducción operable; no retocar ni promover este factor. |

Los saldos con aportaciones no son comparables directamente con los casos de inversión inicial de 10.000 €. Los plazos cambian por calentamiento; las ventanas se solapan y se han examinado antes. El drawdown anual de informes de gestora no equivale al diario. Los fondos incluyen sus propias comisiones en el VL; los costes adicionales son hipotéticos, no tarifas efectivas. Tampoco se verificaron fiscalidad individual, hora de publicación ni liquidación real, elegibilidad del intermediario o universo histórico punto en el tiempo. Los estudios USD de rentabilidad operativa no son retornos EUR de esos fondos; 13.000 EUR es una escala de patrimonio, no conversión real.

## Qué haría con el motor

Mantener Global IE00B03HD191 como referencia estructural y no integrar ninguna regla de rotación probada. No significa que Global sea necesariamente el fondo de mayor rendimiento futuro. El candidato más interesante de exposición fija es USA, pero la ventaja cambia de signo según el tramo y aumenta concentración/caída en fechas recientes. Mantenerlo como comparador no decisional, no como una orden ni cambio de cartera. La protección real, si se busca, exige acordar cuánto rendimiento se acepta sacrificar y cuánto riesgo se quiere reducir; no debe venderse como una fórmula para superar Global.

La selección de un core entre vehículos equivalentes puede partir de adecuación, coste total y operabilidad verificables antes de comparar rentabilidad; no premiar al fondo que ganó el último año. Aportaciones nuevas son una vía de menor fricción que rotar la inversión acumulada, pero NAV209 no identifica una señal material. No recomendar a Fer una asignación concreta sin conocer sus objetivos y restricciones.

## Puerta de admisión para un futuro candidato

1. Confirmar clases y elegibilidad histórica real, pesos y divisa, hora de disponibilidad de VL, plazos de salida/entrada, costes reales y tratamiento fiscal sin presumir traspasos libres de impuesto. Usar universo conocido a cada fecha.
2. Fijar antes de abrir resultados una hipótesis y comparación exacta, capital y aportaciones comunes, reglas de ejecución, condiciones de éxito neto frente a mantener Global y frente a exposición equiparada, límite de riesgo y rotación. Debe existir una nueva muestra temporal independiente y sellada, no otra variante optimizada sobre NAV82 ni abrir B/C o protocolos futuros existentes.
3. Evaluar retorno neto y drawdown junto a sensibilidad a costes/plazos y periodos adversos; cuando corresponda, comparar también con el índice regional padre, para distinguir geografía de selección.
4. Si falla con condiciones congeladas, descartar. Si es prometedor, exigir validación prospectiva, operabilidad y aprobación separada antes de tocar decisiones del motor.

## Próxima cuestión útil

Cuantificar una frontera de pérdida de rentabilidad frente a reducción de caída (por ejemplo carteras estáticas con diferentes niveles de efectivo mantenido) frente a una regla dinámica. Sólo si es distinta de los anteriores controles y sin retocar parámetros. El objetivo es determinar qué parte puede conseguirse por una decisión de presupuesto de riesgo sencilla en lugar de señales de timing. Si no queda una hipótesis genuinamente distinta con los datos ya abiertos, congelar las conclusiones y pasar a obtener evidencia independiente; no producir variantes por producir.

Reproducción: `python scripts/research/core_decision_matrix_nav210.py` genera el índice exacto, sin consultar mercado, abrir resultados sellados ni modificar LEGACY. No hay operaciones ni recomendaciones personalizadas ejecutables.
