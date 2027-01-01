# NAV194 — Separar la elección del fondo del efecto de los días sin exposición
01/01/2027. Continuación económica del NAV193. **La aparente ventaja de la selección mensual 5 pp/60 procede de los días de espera, no de haber elegido mejores fondos de forma sistemática. No admitir ese candidato al motor.** No se ejecutan operaciones, no se modifica LEGACY. Mismo histórico consumido, no validación fuera de muestra; no hay fiscalidad ni condiciones de broker verificadas.

## Protocolo
Fijar las señales, fechas de venta y destinos de la política base NAV193 (momentum 126 VL, latencia de información 3 VL, revisión mensual, ventaja >5 pp, permanencia mínima 60 VL). No se vuelven a elegir destinos bajo cada demora. Las 7 rotaciones recientes y las 13 largas son exactamente las mismas en los cuatro escenarios del NAV193: se comprueba identidad y no solapamiento antes de valorar. Benchmark Global IE00B03HD191 desde exactamente la misma fecha, capital simulado 10.000 €. Contraste también con compra y mantenimiento de cada clase individual (todas, sin elegir la mejor a posteriori).
La valoración Fraction por segmentos descompone exactamente el resultado al cierre frente a Global en:
1. Selección de fondos sin espera ni comisiones (salida/entrada siguiente VL de señal).
2. Efecto de los días en efectivo manteniendo los mismos destinos, sin comisiones.
3. Efecto de ambas comisiones sobre los segmentos anteriores.
4. Residuo por cambios de decisiones futuros (cero: misma secuencia en todos los escenarios). Los datos reales de liquidación y publicación del VL no se conocen. Los días son etiquetas comunes, no días naturales ni plazos contractuales. Ingresos por efectivo cero. Los resultados incluyen costes de hipótesis **antes de impuestos** y no validan elección óptima.

## Resultado
| Muestra | Global final | Selección sin espera/coste vs Global | Espera 3 VL | Efecto comisiones | Diferencia neta antes de impuestos |
|---|---:|---:|---:|---:|---:|
| 07/12/2020–24/12/2026, 8 clases | 22.196,51 € | −593,43 € | +3.527,70 € | −349,55 € | +2.584,72 € |
| 21/05/2015–24/12/2026, 7 clases | 32.594,61 € | −3.562,54 € | +4.965,34 € | −872,97 € | +529,82 € |

El valor sin espera y sin comisiones queda por debajo de Global en ambas muestras. Los costes terminales de la descomposición son el impacto compuesto de la comisión, no la suma nominal efectivamente pagada. Con 5 VL de demora, la ventaja reciente cae a 1.331,26 €, y larga −4.086,98 €. Con 8 VL las dos pierden (−1.129,19 € y −7.729,83 €). La política no se reoptimizó.
 
### ¿Por qué la espera pareció tan rentable?
En el cambio del 01/04/2025 hacia Eurozona IE0008248803, éste cayó un 11,44 % entre la venta y la compra simuladas después de tres etiquetas comunes. Sólo ese intervalo multiplicó el capital posterior por 1,129211 respecto de comprar de inmediato. Se neutraliza individualmente cada factor de espera en el resultado archivado, sin cambiar las decisiones ni la comisión multiplicativa. Al neutralizar únicamente el factor favorable de abril 2025, el resultado reciente pasa de 24.781,24 € a 21.945,62 €, **250,90 € por debajo de Global**; en el intervalo largo, queda 3.260,47 € por debajo. Es una descomposición retrospectiva, no una estrategia para anticipar sucesos. Hay otros episodios positivos y negativos, todos se mantienen en el JSON. No se atribuye el movimiento a una noticia no verificada.
 
### Comparador estático
US500 IE0032126645 mantenido da +141,15 % reciente (DD −23,77 %, Global +121,97 %/−20,30 %) y +312,34 % largo (DD −33,64 %, Global +225,95 %/−33,76 %). El candidato activo base reciente supera ese comparador en terminal por el favorable plazo de abril, pero en la muestra larga US500 estático termina 8.109,56 € por encima del candidato activo. No proponer escoger US500 por observar este resultado: es una exposición regional más concentrada y el universo e histórico son retrospectivos. El objetivo es descubrir una regla causal robusta, no seleccionar la clase histórica de mayor retorno.
 
## Decisión y siguiente investigación
Descartar admisión de la regla 5pp/60: el efecto de selección aislado es negativo; la ganancia con 3VL depende de una coincidencia temporal en el mercado. No calibrar el retardo para reproducirla. En una nueva hipótesis, evaluar señales estructurales menos sensibles a giros (fuerza relativa ajustada por volatilidad y tendencia más lenta), retorno tras comisiones, permanencia, estabilidad de la asignación y comparación frente a Global y US500, incluyendo sin demora y todos los costes/demoras fijados de antemano. Diferenciar la elección de core global de los indexados regionales que sólo son universo de investigación. Cualquier resultado favorable en muestras consumidas exige evidencia y condiciones operativas nuevas antes de considerar promoción. No modificar UI ni políticas reales en esta tanda.

## Evidencia reproducible
Fuente NAV82 SHA7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5; informe NAV193 SHA f5b5dc0228026cb1128f84f1185c7140655f63b99bc2b7f30f88dbd75dbe9001. Resultado NAV194 SHA51c69705cd86392d139403aa7fce028b2151e494d72326c0f5f42a513a34d7fd, 6.196 controles exactos (incluidas las marcas base), 440 comprobaciones independientes Decimal de tenencia día a día, comisiones, DD, neutralización y comparador; dos resultados byte idénticos. No se añade el fichero bruto de precios. Ejecutar:
`python scripts/research/core_relative_execution_attribution_nav194.py ARCHIVO_NAV82.json docs/CORE_MONTHLY_RELATIVE_NAV193_RESULT.json SALIDA.json`
`python scripts/research/core_relative_execution_attribution_nav194_verify.py ARCHIVO_NAV82.json SALIDA.json`
