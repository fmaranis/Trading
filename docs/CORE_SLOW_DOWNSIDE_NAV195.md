# NAV195 — Selección lenta, riesgo a la baja y core global
01/01/2027. Tres hipótesis económicas fijadas antes de calcular sus resultados, no reajustadas tras verlos. Muestra ya consumida; no validación independiente. **No se encuentra una regla superior a mantener Global.** No se cambia el motor, no se emiten señales ni órdenes.

## Hipótesis
NAV193/194 descartó la rotación mensual de seis meses porque su mejora aparente dependía de un momento favorable sin exposición. Se estudia un horizonte más largo y una comparación de riesgo a la baja, evitando la negociación diaria. Fuente exacta y ocho/siete fondos EUR Acc de NAV82. Se usa una ventana de 252 etiquetas, omitiendo las 21 más recientes, información retrasada tres etiquetas comunes y revisión primera etiqueta común del mes. Calentamiento 255 etiquetas; mínimo de 63 etiquetas desde la compra. Siempre se comienza en Global IE00B03HD191. Mismo algoritmo y costes/esperas hipotéticos para las tres reglas, no se elige orden de ejecución por resultado:
- SLOW_RAW_5: mayor retorno positivo en ventana 12-1, si supera al incumbente en >5 pp.
- SLOW_DOWNSIDE_5: entre retornos positivos, cociente retorno²/media del cuadrado de retornos diarios negativos (ceros en días positivos); se necesita mejorar el score del incumbente positivo y superar su retorno en >5 pp. Sin infinito por varianza a la baja cero.
- GLOBAL_ONLY_DOWNSIDE_3: misma idea limitada a las dos clases globales exactas (Global y ESG Developed IE00B5456744), ventaja >3 pp. Separar core estructural de apuestas regionales del universo de investigación.
Sin candidato elegible mantenerse, no pasar a efectivo por indicador; sólo se sale temporalmente para traspasar. Venta siguiente etiqueta tras decisión, compra 0/3/5/8 etiquetas comunes después, costes 0/10/20/30 pb por cada tramo, efectivo sin interés. Las comisiones son hipótesis, no tarifas reales, no calculan fiscalidad ni acreditan la disponibilidad del VL, intermediario o liquidación. Todas las alternativas se presentan, incluidas las clases estáticas como referencias, no se elige el ganador histórico.
El inicio reciente (04/06/2021) y largo (13/11/2015) son distintos del NAV193 por calentamiento mayor; cada comparación se hace dentro de la misma ventana con los mismos 10.000 € y fecha final 24/12/2026. No comparar sus cifras acumuladas directamente con NAV193.

## Resultado
| Muestra / regla base (3VL/10 pb) | Retorno acumulado | Delta vs Global | DD máximo | Cambios |
|---|---:|---:|---:|---:|
| 8 reciente: mantener Global | +94,10% | 0 | −20,30% | 0 |
| SLOW_RAW_5 | +57,28% | −36,83 pp | −23,77% | 5 |
| SLOW_DOWNSIDE_5 | +46,76% | −47,34 pp | −23,77% | 6 |
| GLOBAL_ONLY_DOWNSIDE_3 | +94,10% | 0 | −20,30% | 0 |
| 7 largo: mantener Global | +241,89% | 0 | −33,76% | 0 |
| SLOW_RAW_5 | +115,00% | −126,89 pp | −33,64% | 12 |
| SLOW_DOWNSIDE_5 | +103,69% | −138,20 pp | −33,64% | 13 |
| GLOBAL_ONLY_DOWNSIDE_3 | +241,89% | 0 | −33,76% | 0 |

La cohorte de siete con las mismas fechas recientes produce exactamente los mismos resultados. Las dos reglas regionales pierden frente a Global en **todos** los escenarios, incluso sin demora ni costes. El ajuste por riesgo no compensa la pérdida de rendimiento y la reducción de caída máxima es nula o marginal (0,12 pp en el largo). El selector global se abstiene en cada ventana y reproduce Global tanto en retorno como drawdown: no es una demostración de capacidad de selección. US500 mantenido: +109,94% reciente DD −23,77%; +316,24% largo DD −33,64%, pero no se presupone que su ventaja histórica persista ni se recomienda sustituir el core diversificado.
 
**Siguiente estudio:** separar elección inicial de core y rotación. Comprobar múltiples fechas de entrada independientes de la trayectoria de una única cartera y permanencia de 12/24/36 meses, con regla causal predeclarada (Global vs ESG y contraste regional), ventanas/etiquetas comparables, sin escoger retrospectivamente el resultado. Identificar cuándo una alternativa de fondo mejora el benchmark sin necesitar salir en el momento oportuno. No seguir retocando lookbacks para rescatar el histórico. El universo de renta variable regional no equivale a elegibilidad real. Los ensayos de outperformance de factores del repositorio (momentum y Quality empaquetado fallaron frente al padre estadounidense; otros protocolos sellados) permanecen separados.
 
## Verificación
Plan SHA-256 a6c35187cb734761778dd66df04554555a717ad3b1ddb84daacd4230ea167eec. Fuente NAV82 SHA7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5; NAV194 SHA51c69705cd86392d139403aa7fce028b2151e494d72326c0f5f42a513a34d7fd. 36 brazos evaluados (tres cohortes × tres reglas × cuatro condiciones); 69.654 controles independientes con ranking Fraction, valoración por segmentos, prefijos, comparadores y mutación de precios de cola no conocida. Dos resultados byte idénticos y py_compile sin error. Sin datos brutos en main. No publicación web ni actividad de mercado.
