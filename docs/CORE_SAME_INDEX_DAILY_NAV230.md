# NAV230 — iShares clase S: contraste diario del mismo índice

Fuentes originales: [clase S EUR Acc, IE000ZYRH0Q7](https://www.blackrock.com/uk/individual/products/345277/) y [clase D EUR Acc, IE00BD0NCM55](https://www.blackrock.com/uk/individual/en/products/287649/ishares-developed-world-index-fund-ie). El enlace «Download» de cada HTML entrega un libro Excel XML oficial que contiene ISIN, moneda, fecha real de lanzamiento, índice y valores liquidativos históricos. La copia privada NAV82 conserva el Global IE00B03HD191. Los archivos originales y sus hashes se conservan en evidencia; el programa exige coincidencia antes de calcular.

Corte histórico fijado al 24/12/2026, sin prolongar la ventana NAV82. 330 fechas comunes del 21/08/2025 (lanzamiento de S) al 23/12/2026; Global dispone de otras 17 fechas en ese intervalo sin cotización S/D. No se rellenan festivos ni se retroproyecta S. Son valores publicados retrospectivamente, no una prueba causal point-in-time. La fecha más reciente del documento no amplía la muestra.

| Vehículo | Rentabilidad | Caída máxima en fechas comunes |
|---|---:|---:|
| S | 26,400% | −8,452% |
| D | 26,354% | −8,488% |
| Global | 26,208% | −8,496% |

Diferencia S−Global +0,192 puntos, intervalo conservador por redondeo de +0,078 a +0,305 pp; S−D +0,046 pp, intervalo −0,115 a +0,208 pp. Los NAV S/D publicados sólo tienen dos decimales; por tanto la ventaja frente a D y la menor caída máxima de S no están demostradas con precisión suficiente. El intervalo para la caída de S es −8,527 a −8,376%; el de Global es −8,496 a −8,496%. Se presupone redondeo al medio último decimal; no es una certificación de la política exacta del emisor.

El propio libro aporta valor acumulado mensual del fondo y MSCI World Net EUR, no serie diaria del índice. Del 30/11/2025 al 30/11/2026 S 15,5444%, índice 15,5174%; D 15,4989%, índice 15,5174%. Concuerda con NAV229 a dos decimales. No se compara una serie mensual como si fuera diaria.

Conclusión: la hipótesis de reducir el coste del vehículo core merece estudio, no exige anticipar caídas; la evidencia diaria histórica confirma una pequeña ventaja frente al Global en este tramo, pero no prueba superioridad futura ni amortiguación. Los costes de traspaso, elegibilidad personal, horarios y fiscalidad real siguen sin verificarse. No se cambia el motor ni se ejecutan operaciones. No se abren muestras reservadas.

Reproducción: `python scripts/research/core_same_index_daily_nav230.py <carpeta con s.download/d.download> <NAV82.json>`. 26 controles, incluyendo cálculo de máximo descenso mediante barrido independiente y exhaustivo de pares; la salida se repitió byte a byte.
