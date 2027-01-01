# NAV193 — ¿Elegir el core por fuerza relativa y mantenerlo más tiempo?
01/01/2027. Investigación económica, no revisión de interfaz. **Resultado prometedor en un escenario reciente, no robusto para integrar en el motor.** No se cambia el selector LEGACY, no se emiten señales u órdenes. Los indexados regionales son candidatos del universo de investigación, no se presupone que sean elegibles como core productivo del usuario.

## Hipótesis y protocolo
Se usan las ocho clases EUR Acc de NAV82, paquete exacto SHA-256 `7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5`, cada CSV cotejado por identidad, hash y cobertura. Es una muestra ya consumida, no confirmación fuera de muestra (NAV152). No se abren precios nuevos ni resultados de protocolos sellados. Cohorte de ocho: 1.689 fechas comunes desde 09/06/2020, primera inversión tras calentamiento 07/12/2020; siete: mismas fechas y ampliación con 3.121 fechas desde 18/11/2014, primera inversión 21/05/2015. Todas terminan el 24/12/2026. La exclusión de ESG EM en siete es por cobertura, no rentabilidad. Comparar únicamente dentro de cada cohorte.
Se fijan antes de calcular los resultados de esta investigación cuatro políticas, sin seleccionar parámetros retrospectivamente: momentum 126 VL con revisión en primera etiqueta común de mes, información con retardo de tres etiquetas, saldo inicial de 10.000 € en Global IE00B03HD191. Se intenta cambiar sólo a líder positivo: ventaja superior al incumbente de 0 o 5 pp, permanencia mínima de 20 o 60 etiquetas desde compra. Cuarto brazo defensivo sólo cambia a un líder positivo cuando Global es negativo y vuelve al Global cuando éste deja de serlo (5 pp/60 etiquetas). El plazo de 126 VL equivale aproximadamente a seis meses; 60 a tres meses. No se ordena cada día. No se ejecuta en el cierre de decisión: venta siguiente etiqueta, compra después de 0/3/5/8 etiquetas comunes, coste 0/10/20/30 puntos básicos respectivamente **por cada tramo**, efectivo sin interés. El calendario de liquidación, hora de publicación y elegibilidad históricos siguen sin verificar. No hay impuesto calculado ni comisiones reales del broker; cifras netas sólo de las comisiones hipotéticas, **antes de fiscalidad**. No hay compensación por trabajo manual, se da número de cambios. El benchmark compra y mantiene Global durante la misma ventana, sin comisión inicial en ningún brazo. Sin cerrar posiciones artificialmente al final ni rellenar huecos. El cálculo usa precios exactos, no el camino óptimo a posteriori.
Plan `scripts/research/core_monthly_relative_nav193_plan.json` SHA-256 `c8a02d8ce173e26449e2a33f74f71020b5972297cc80fa763417d88413c7a521`. Agregados completos, 48 brazos (3 cohortes × 4 políticas × 4 condiciones) en `CORE_MONTHLY_RELATIVE_NAV193_RESULT.json` (SHA-256 `f5b5dc0228026cb1128f84f1185c7140655f63b99bc2b7f30f88dbd75dbe9001`). No hay precios brutos en main.

## Resultado
El caso de ocho clases reciente, Global +121,97 % (22.196,51 €), DD −20,30 %:
| Política | Retorno base 3 VL/10 pb | Delta vs Global | Máxima caída | Cambios completos | Efectivo (etiquetas) |
|---|---:|---:|---:|---:|---:|
| Momentum 0 pp/20 | +83,70% | −38,26 pp | −20,47% | 20 | 60 |
| Momentum 5 pp/20 | +124,38% | +2,41 pp | −17,32% | 8 | 24 |
| Momentum 5 pp/60 | +147,81% | +25,85 pp | −17,32% | 7 | 21 |
| Defensiva 5 pp/60 | +97,07% | −24,89 pp | −20,30% | 6 | 18 |

La misma regla 5 pp/60 en siete clases, idénticas fechas, da el mismo resultado. Sin embargo, separando las condiciones operativas:
| Ventana | 0 VL/0 pb | 3 VL/10 pb | 5 VL/20 pb | 8 VL/30 pb |
|---|---:|---:|---:|---:|
| 2020–26, delta vs Global | −5,93 pp | +25,85 pp | +13,31 pp | −11,29 pp |
| 2015–26, delta vs Global | −35,63 pp | +5,30 pp | −40,87 pp | −77,30 pp |

En la ventana larga Global +225,95 %, DD −33,76 %. La regla base 5 pp/60 da +231,24 %, DD −33,64 %: mejora marginal de caída (0,12 pp), 13 cambios, 39 etiquetas sin exposición y 411,62 € de comisiones hipotéticas. La alternativa 5 pp/20 base alcanza +235,54 % con 15 cambios, pero pierde en todos los restantes escenarios de demora. La regla puramente defensiva pierde en ambos periodos y en todas las condiciones. La aparente ventaja de 5 pp/60 depende mucho de la fecha exacta de entrada tras salir: incluso el escenario sin coste y sin espera pierde. Las reglas se reevalúan en cada calendario de ejercicio, por lo que también pueden cambiar las decisiones futuras; no atribuir toda la diferencia exclusivamente a estar en efectivo. Descomponer en próximo ensayo fijando la secuencia de decisiones base, variar únicamente el tiempo de ejecución y medir el beneficio de haber estado fuera del mercado, más comparadores de permanencia regional y Global. Sin cambiar parámetros para rescatar el histórico. El resultado reciente de +25,85 pp equivale a +2.584,72 € antes de fiscalidad y sólo en esa ventana. No es una estimación de rentabilidad futura ni prueba de que se deba cambiar de fondo.

## Verificación
Repetición exacta del resultado. Verificador independiente Fraction con rango temporal, decisiones, contabilidad por segmentos, 48 curvas completas, prefijos truncados (incluida una transferencia abierta) y rechazo de fuente modificada: 99.356 controles superados. No depende de la app ni de APIs. Se exige validar el retraso real y obtener una muestra independiente antes de contemplar promoción. Los próximos estudios se centrarán en selección del core y rendimiento económico neto, no en ajustes de presentación.
Reproducir:
`python scripts/research/core_monthly_relative_nav193.py ARCHIVO_NAV82.json RESULTADO.json`
`python scripts/research/core_monthly_relative_nav193_verify.py ARCHIVO_NAV82.json RESULTADO.json`
