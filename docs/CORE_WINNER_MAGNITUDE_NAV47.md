# NAV47 · Magnitud económica de las etiquetas ganadoras (retrospectiva)

NAV40 había comparado aciertos de 15 indicadores en 2173 intervalos de VL comunes de dos clases core (IE00B03HD191=A; IE00B5456744=B), 17 semestres 2018H1–2026H1, lags 1/3/5. La muestra está consumida, no dispone de horas reales de publicación ni operabilidad histórica acreditada. NAV47 conserva exactamente todas las llamadas y los bloques NAV40, sin ajustar umbrales, escoger ganadores por rentabilidad ni ampliar el universo. Plan SHA 7feed33268f79e257333a94c1e1f954ed5a026dadc543c5bddfa710390e4753a, resultados SHA 00c89b7bbeb6f568a423a88d4dadd427b0f5f009fce92b02827b9f34adbfb709. Todas las abstenciones se imputan B sólo para hacer comparables las medias aritméticas; no es una política de ejecución.

Medición por etiqueta: diferencia del retorno elegido respecto a B en puntos básicos (pb); arrepentimiento = máximo retorno de A/B menos elegido. Media aritmética (NO rentabilidad compuesta de cartera; NO backtest ni recomendación). Cambios de etiqueta dentro de semestre, NO operaciones o traspasos. Sin comisiones, fiscalidad, plazos o trabajo manual porque no se simula ejecución.

| Etiqueta | Media exceso vs B (pb/intervalo) | Media hueco al ganador (pb) | Cambios etiqueta | Exceso en 976 intervalos B negativos (pb) |
|---|---:|---:|---:|---:|
| Siempre A | 0.098662 | 3.775481 | 0 | 2.991076 |
| Siempre B | 0 | 3.874143 | 0 | 0 |
| Momentum20 lag1 | 0.303496 | 3.570648 | 257 | 1.890239 |
| Momentum20 lag3 | 0.264236 | 3.609907 | 259 | 2.012245 |
| Momentum20 lag5 | 0.074576 | 3.799567 | 257 | 1.714447 |
| Momentum5 lag1 | 0.070826 | 3.803318 | 465 | 1.836949 |
| Momentum5 lag3 | 0.045321 | 3.828822 | 471 | 1.685638 |
| Momentum5 lag5 | 0.104869 | 3.769274 | 470 | 1.639660 |
| Ganador anterior lag1 | 0.070434 | 3.803709 | 1100 | 1.525091 |
| Ganador anterior lag3 | 0.199966 | 3.674177 | 1098 | 1.880534 |
| Ganador anterior lag5 | -0.063650 | 3.937793 | 1097 | 1.464897 |
| Mayoría entrenada | -0.133120 | 4.007264 | 0 | 0.107210 |
| Transición lag1 | -0.063353 | 3.937496 | 875 | 0.609878 |
| Transición lag3 | -0.191854 | 4.065997 | 475 | -0.239641 |
| Transición lag5 | 0.081038 | 3.793105 | 856 | 0.970326 |

Momentum20 lag1, que también obtenía más aciertos de NAV40, tiene en esta muestra el mayor exceso medio bruto: 0.303496 pb, equivalente a aproximadamente 0,30 € por 10.000 € y etiqueta, no acumulable como cartera. Reduce el hueco medio al oráculo sólo 7,83%; tiene 257 cambios de etiqueta, supera B en 10/17 semestres y pierde en 7/17. En fases con B negativo, siempre A tiene un retorno relativo medio mayor que cualquiera de las etiquetas examinadas; no implica que debamos sustituir B ni que A cubra cada caída. En 921 intervalos ambos caían: A reduce de media 2.450713 pb de pérdida vs B, momentum20 lag1 sólo 1.669754 pb. Las llamadas, abstenciones y todos los resultados se conservan; no seleccionar una regla operativa de la comparación. 8692 verificaciones primarias de etiquetas y 5773 comprobaciones independientes Decimal sobre las medias y los recuentos en grupos/semestres. No política LEGACY, alertas, scanner, experimento congelado, operaciones ni nueva fuente modificados.
