# NAV58 · ¿Se repite el ganador del intervalo cuando sólo usamos VL anteriores?

Diagnóstico descriptivo de 2/8 fondos indexados core EUR con series exactas retenidas. IE00B03HD191 (Vanguard Global) e IE00B5456744 (ESG Developed). Fuentes XLSX/CSV NAV20: 6.254 observaciones comprobadas una a una; ninguna descarga nueva ni dato propietario reproducido en GitHub. Universo incompleto, disponibilidad histórica de broker y fecha real de publicación no acreditadas.

Se mantienen los 23 semestres de NAV36 (2015H1–2026H1). Tras calentamiento común de 60 etiquetas y retraso hipotético máximo de tres etiquetas, se evalúan 2.930 intervalos comunes (primera fecha de decisión 17/02/2015, último resultado 30/06/2026); no se completan fechas faltantes. Todos los métodos de momentum y volatilidad usan exclusivamente información anterior a la etiqueta de decisión; los retardos de 1/2/3 etiquetas representan 1–4/2–5/3–6 días naturales en esta muestra, no horas o plazos reales de publicación. La mayoría histórica se fija cada semestre sólo con datos de semestres anteriores, con embargo de una etiqueta; el primero no puntúa.

**Resultado: no se acredita un patrón útil para elegir mañana.** El mejor acierto descriptivo entre los indicadores fijos es 51,23% (momentum 5 etiquetas, retraso 2) frente a 50,92% de asignar siempre la clase ESG: sólo 9 aciertos adicionales en 2.930 intervalos. No seleccionar ese indicador por haber sido el mejor a posteriori; 6 de los doce indicadores momentum no superan ni el 50%. La mayoría aprendida de semestres anteriores obtiene 49,86% sobre 2.836 intervalos. Las dos clases son parecidas y no se evalúa el valor monetario de los aciertos. La muestra histórica ya se ha utilizado en investigación: no es una validación independiente prospectiva ni una recomendación.

| Indicador | Retardo 1 | Retardo 2 | Retardo 3 |
|---|---:|---:|---:|
| Retorno anterior 1 VL | 49.11% | 49.42% | 50.27% |
| Momentum 5 VL | 49.93% | 51.23% | 50.34% |
| Momentum 20 VL | 50.89% | 51.13% | 50.89% |
| Momentum 60 VL | 49.90% | 49.18% | 49.62% |
| Menor volatilidad 20 VL | 50.24% | 49.86% | 49.76% |

Comparadores estáticos: Global 49,08% (1.438 aciertos); ESG 50,92% (1.492). Mayoría global ex post 50,92% no disponible antes de la decisión. No hay empates objetivo. Ni traspasos ni fiscalidad ni costes contemplados porque ésta es una comparación de clasificación, no una política o simulador de capital. No se toca LEGACY, cartera ni avisos.

Plan prefijado SHA a2dcf349b76aaf0e21f6816a16503e0295719a8671714ffe6ab498ba19876135. Resultado fc18a2e9adc330ac1197255b8f7687115d1affda0be0eb789f71072be17dfc3d, reproducido byte a byte; 55.130 comprobaciones independientes usando los XLSX originales y comparaciones por producto cruzado/Decimal. El informe no incorpora precios ni rendimientos individuales. Los agregados por método y semestre están en la evidencia privada. No usar ninguna de estas muestras para promoción. Próxima etapa: obtener series autorizadas adicionales y fechas de conocimiento verificables, luego predefinir una ventana realmente independiente y criterio económico neto antes de observar resultados.
