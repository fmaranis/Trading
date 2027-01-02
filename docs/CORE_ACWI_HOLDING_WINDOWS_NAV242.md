# NAV242 — sensibilidad del core a varias fechas de entrada
No se escogen pesos ni momentos retrospectivamente: ventanas completas de 12, 36 o 60 meses, primera fecha común de cada mes desde diciembre 2014 hasta diciembre 2026. 10.000 EUR al inicio de cada cohorte (90/10 reiniciado en cada entrada, sin rebalanceos durante la permanencia). Se compara con el mismo Global IE00B03HD191; emergentes IE0031786696; índice ACWI Net USD y ETF acumulación IE00B6R52259 en euros utilizando tipos BCE idénticos (NAV241 fuentes exactas). El índice no es comprable y el ETF no es un fondo traspasable. Sin nueva decisión del motor, costes duplicados, fiscalidad ni órdenes.

| Plazo | Ventanas móviles | 90/10 gana en | ACWI Net gana en | ETF gana en | Mediana 90/10 vs Global | Mediana diferencia DD 90/10 |
|---|---:|---:|---:|---:|---:|---:|
| 12 meses | 133 | 48 | 53 | 51 | −49,00 € | −0,254 pp |
| 36 meses | 109 | 19 | 28 | 21 | −176,96 € | −0,381 pp |
| 60 meses | 85 | 3 | 8 | 4 | −466,24 € | −0,255 pp |

En bloques consecutivos sin solapamiento (anclados diciembre 2014) los tres comparadores ganan 5/12 a un año, 1/4 a tres años, 0/2 a cinco años. En el 90/10 sólo 3/85 ventanas de 60 meses ganan y reducen caída; 81/85 reducen caída, mediana −0,255 pp (pequeña magnitud). Los 2 bloques de cinco años no corroboran la mejora de caída: mediana +0,494 pp. Las ventanas móviles se solapan y se consumieron para investigación, no son probabilidades, ni validación prospectiva, ni muestra independiente. Resultado distinto según régimen/start; identidad exacta y sin inventar serie del motor. El motor sólo tiene replay 2021–22 mostrado en NAV241.

Metodología: verificación SHA de NAV82, resultado NAV241 y HTML iShares/CSV/XML BCE. 3054 marcas originales coincidentes; 145 primeros días mensuales disponibles; 327 cohortes, 3.097 controles: Fraction extremo, Decimal y NumPy independientes trayectoria y DD en cada marca, repetición byte. Conclusión: no hay justificación histórica robusta para cambiar el core Global a ACWI o 90/10 sin evidencia fresca y criterios causales. Priorizar una mejora del motor que evite pérdidas y rotaciones injustificadas, con ventanas independientes congeladas y retrasos/costes efectivos; no ajustar a estos datos consumidos.
