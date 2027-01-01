# NAV214 — Riesgo de la sobreponderación USA en los bloques de NAV213

Mismos fondos EUR de NAV82 (Global IE00B03HD191, USA IE0032126645), 10.000 EUR iniciales por bloque, 100% Global frente a 80% Global/20% USA en participaciones fijas sin rebalancear, sin comisión incremental. Mismas fechas que NAV213: último valor liquidativo común del diciembre anterior y del último año del bloque. 11 años completos 2015–2025 y tres trienios completos 2015–17, 2018–20, 2021–23 (no se emplean los dos años restantes como trienio). No se evalúa riesgo diario con las rentabilidades anuales del emisor de 2003–2013: no están los datos necesarios.

| Bloque | Ventaja terminal EUR | Diferencia caída máxima, pp (positivo mejora) | Captura a la baja* | Peor desventaja relativa |
|---|---:|---:|---:|---:|
| 2015–17 | +114,20 | +0,816 | 102,23% | −0,591% |
| 2018–20 | +220,21 | +0,026 | 104,25% | −0,195% |
| 2021–23 | +172,11 | −0,087 | 103,97% | −0,147% |

* Captura a la baja = 100 × suma de rentabilidades diarias de la cartera en sesiones en que Global cae / suma de rentabilidades diarias negativas de Global. No es pérdida acumulada compuesta; más de 100% representa peor comportamiento neto en ese conjunto de sesiones. En 11/11 bloques anuales y 3/3 trienales es superior al 100% (rango anual 101,01–104,93%). La mezcla gana al final en 8/11 años, pero sólo mejora a la vez la caída máxima en 3/11. Trienios: 3/3 ganancias terminales, 2/3 menor caída máxima, en todos peor captura de sesiones negativas. No demuestra una estrategia amortiguadora. En 2025 pierde 64,03 EUR por 10.000 EUR, empeora la caída máxima 0,689 pp, queda hasta 1,033% por debajo de Global y pasa 242 etiquetas comunes consecutivas por debajo de la riqueza relativa inicial. No confundir este último recuento con días naturales.

La diferencia en caída máxima puede variar con la fecha del máximo propio aunque la captura diaria sea peor. La ganancia terminal reciente es una exposición distinta, no capacidad de elegir anticipadamente el fondo ganador; el periodo anterior NAV213 no mantiene esa ventaja. Los bloques no solapados tampoco son independientes ni una estimación de probabilidad. No modificar el motor sin evidencia nueva, causal y neta de fricciones reales.

Reproducible: SHA256 del paquete y 8 CSV exactos, resultado previo NAV213 exacto, contabilidad Decimal de participaciones independientes y retorno diario con pesos derivados, verificación independiente de caída, captura y racha relativa; terminal reconciliado con NAV213; 31.300 comprobaciones, dos ejecuciones idénticas. Datos privados no publicados.
