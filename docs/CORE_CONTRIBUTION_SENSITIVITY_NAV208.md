# NAV208 — ¿Cuánto depende la ventaja de USA de las aportaciones?

Se fijan 15 ventanas solapadas anteriores a 2014, 10.000 EUR iniciales, 0/1.000/3.000/6.000 EUR al principio de cada año posterior, 25 pb por compra. Sin ventas ni reglas optimizadas. Fuente institucional EUR NAV199, sin mezclar clases o interpolar. Para 80/20 fijo, la diferencia es exactamente el 20% de la diferencia USA−Global.

| Cierre (inicio 2003) | USA−Global sin aportaciones EUR | Aportación anual de equilibrio EUR |
|---|---:|---:|
| 2006 | -2475.74 | Global gana con cualquier aportación no negativa |
| 2007 | -2901.50 | Global gana con cualquier aportación no negativa |
| 2008 | -1372.87 | Global gana con cualquier aportación no negativa |
| 2009 | -2054.12 | Global gana con cualquier aportación no negativa |
| 2010 | -2160.13 | Global gana con cualquier aportación no negativa |
| 2011 | -1221.40 | 2861.66 |
| 2012 | -1470.29 | 3490.14 |
| 2013 | -1103.27 | 1009.67 |

En 2003–2013, el umbral nominal es 1.009,67 EUR/año; con 1.000 EUR, la diferencia −10,57 EUR queda dentro de la precisión de origen (−54,03 a +32,90). Con 3.000 EUR, USA gana 2.174,84 EUR (intervalo +2.115,21 a +2.234,47); el 80/20 gana 434,97 EUR. Pero al terminar en 2012, con las mismas aportaciones, el 80/20 pierde 41,30 EUR. Si el horizonte termina en 2006–2010 Global gana para cualquier aportación no negativa, con los retornos publicados. No hay un umbral generalizable.

| Aportación anual EUR | Ventanas USA gana incluso con redondeo | Global gana | Indeterminado |
|---|---:|---:|---:|
| 0 | 5 | 10 | 0 |
| 1000 | 5 | 9 | 1 |
| 3000 | 7 | 8 | 0 |
| 6000 | 8 | 7 | 0 |

306 controles con aritmética racional exacta, recurrencia independiente, números flotantes y límites por redondeo de los retornos. Seis conciliaciones adicionales con NAV207 a 3.000 EUR/año coinciden al céntimo (dentro de 1e-8 EUR). Repetición exacta. Resultado SHA-256 faca8a2dae3703d671bbc5fc72c2f6af5889bd46a80cecf0cb488be5fab18d97. Las ventanas se solapan y se conocen ya: no son probabilidades de victoria, pruebas independientes ni justificación de modificar el motor. Sin costes reales del broker, fiscalidad ni órdenes.
