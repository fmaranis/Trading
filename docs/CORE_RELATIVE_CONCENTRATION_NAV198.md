# NAV198 · ¿Es persistente la ventaja del fondo USA 500 frente al Global?

## Resultado y decisión

Histórico consumido NAV82, mismos valores liquidativos EUR de acumulación y exactamente las mismas fechas por par. IE0032126645 (USA 500) vs IE00B03HD191 (Global estructural). No es una selección a priori, no prueba que USA sea el core óptimo ni que se pueda superar al mercado mediante rotación. No se toca el motor.

| Cohorte | Global acumulado | USA acumulado | Ventaja absoluta | Ventaja relativa de patrimonio |
|---|---:|---:|---:|---:|
| 18/11/2014–24/12/2026, 3.121 etiquetas comunes | 288,65 % | 385,92 % | +97,26 pp | +25,03 % |
| 09/06/2020–24/12/2026, 1.689 etiquetas comunes | 142,22 % | 161,20 % | +18,99 pp | +7,84 % |

La ventaja relativa es cociente de factores de capital, no diferencia de porcentajes. El Global y USA conservan ambas rentabilidades realmente observadas de VL, antes de costes/fiscalidad particulares. Los dos fondos por separado tienen exactamente las mismas 3.121 etiquetas que la cohorte larga: el resto de fondos no sesga la conclusión por calendario en este caso.

### Concentración temporal

- Periodo largo: 88/146 meses positivos relativos, 58 negativos; 10/13 años (dos extremos parciales) positivos. Los 12 mejores meses aportan el 81,63 % de la ventaja logarítmica neta; frente al total de aportaciones positivas, 31,90 %. Al neutralizar exclusivamente esos 12, la ventaja relativa sigue en +4,19 %. Neutralizando también los 12 peores: +22,58 %.
- Periodo reciente: 46/79 meses positivos, 33 negativos; cuatro de siete años positivos (dos parciales). Los seis mejores meses, neutralizados, dejan −0,61 % relativo; los 12 mejores, −6,33 %. Retirando simétricamente los 12 mejores y los 12 peores sigue +7,29 %. Es una sensibilidad descriptiva y no una decisión ejecutable.
- El máximo deterioro relativo fue −5,97 % desde 24/12/2024 hasta 27/02/2026, sin recuperación del máximo previo al 24/12/2026. En el periodo largo el peor drawdown absoluto fue −33,64 % USA y −33,76 % Global, ambos en marzo 2020. En el reciente fue −23,77 % USA frente a −20,30 % Global, abril 2025.
- 2025: USA perdió −3,00 % relativo al Global; 2026 incompleto: +0,75 %. No hay evidencia de protección continua ni de que el peso geográfico sea alfa.

**Conclusión:** el histórico largo no depende de un único buen mes; el resultado reciente es sensible a unas pocas aportaciones. La mayor concentración geográfica no garantiza ventaja futura, ni menor riesgo. No cambiar el core por estos resultados y no reajustar parámetros con este mismo histórico. La siguiente prueba útil es contrastar un periodo anterior a 2014 con series oficiales independientes en euros, de retorno total con metodología y fechas comparables, sin confundir índice bruto, neto y fondo; si esos datos no están disponibles sin coste, dejar documentada la limitación en vez de inventar un resultado. La mejora frente a mantener Global debe demostrarse fuera de muestra y neta de fricciones realistas.

## Reproducibilidad

Plan fijado antes del cálculo SHA256 56279bfb2f21e858b93e1fa86af6d45e1d11748a09d3fdd373980630395b0631. Fuente NAV82 SHA256 7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5, los ocho CSV se verifican individualmente con el cargador NAV193. La asignación mensual utiliza la fecha de destino de cada intervalo y conserva fechas efectivas, límites parciales y enlaces exactos de capital. El máximo deterioro usa cociente diario de patrimonios, no rentabilidades restadas. Se neutralizan 1/3/6/12 factores relativos por ambos lados sin reordenar una estrategia ni asumir que se conocían ex ante. Los datos se han utilizado antes y los meses/años y cohortes no constituyen ensayos independientes.

`python scripts/research/core_relative_concentration_nav198.py <NAV82.json> <resultado.json>`

`python scripts/research/core_relative_concentration_nav198_verify.py <NAV82.json> <resultado.json>`

27.213 controles independientes (aritmética racional exacta para enlaces, cálculos directos, drawdowns, clasificación, neutralizaciones y paridad). Las dos ejecuciones producen SHA256 214240027884bc5fc6b5d87a4980f46fbd038a1acf6189411708518eed2b339b. Compilación Python OK. CSV mensual y resumen JSON junto a este documento; resultado completo conservado como evidencia privada. No se publican VL originales, datos de cuenta, órdenes, política, interfaz, ni se consultan resultados futuros precintados.
