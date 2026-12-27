# NAV52 — Calendario de la gestora para los ocho fondos core
27/12/2026. **Sólo diagnóstico documental y calendario previsto.** No prueba
de VL publicados, contratación, liquidación efectiva, traspaso entre fondos o
señal ejecutable. No se toca NAV22, el diario prospectivo, LEGACY ni el replay.
No se afirma que la cohorte congelada de siete clases tenga este calendario.

Fuentes públicas de Vanguard: [registro por país, 03/12/2026](https://fund-docs.vanguard.com/reg-country-info-vis-plc-swiss.pdf),
[festivos, revisión 17/12/2026](https://fund-docs.vanguard.com/holiday-calendar-vanguard-investment-series-plc-irish-funds.pdf),
[tramitación de fondos irlandeses](https://fund-docs.vanguard.com/dealing-information-irish-domiciled.pdf).
Las ocho clases EUR Acc exactas de `assetUniverse.ts` figuran registradas para
minoristas e institucionales en España. Eso **no acredita** disponibilidad
en MyInvestor, el mínimo, acceso de Fer, elegibilidad fiscal o condiciones
históricas. La guía de la gestora distingue cuatro fondos T-1 (instrucción
del intermediario antes del día de valoración), cuatro T ordinarios y
liquidación ordinaria T+2. No es el contrato del intermediario ni el plazo
de un traspaso completo. No presupone horario real de publicación del VL.

Días lunes-viernes de 04/01/2027 a 31/12/2027: 260. Excluyendo los días de
no contratación que constan en **ese calendario publicado**, SIN afirmar
que los restantes tendrán VL disponibles a tiempo:

| ISIN | Fondo | Instrucción gestora | Días potenciales |
|---|---|---|---:|
| IE00B03HD191 | Global | T | 249 |
| IE00B5456744 | ESG desarrollado | T-1 | 243 |
| IE0031786696 | Emergentes | T-1 | 248 |
| IE0032126645 | EE. UU. 500 | T | 244 |
| IE0007987708 | Europa | T | 254 |
| IE0008248803 | Eurozona | T | 253 |
| IE0007286036 | Japón | T-1 | 241 |
| IE00BKV0W243 | ESG emergentes | T-1 | 249 |

Intersección máxima prevista de los ocho: 219 días (41 excluidos); para los
dos con series exactas retenidas: 243 (17 excluidos). Bajo hipótesis optimista
de una etiqueta VL disponible por día previsto, el primer bloque de 61
etiquetas termina el 14/04 y el 02/04, respectivamente; últimos inicios que
dejarían 61 días: 24/09 y 29/09. El 29/03 de NAV44 era sólo lunes-viernes,
no una fecha acreditada; y la cohorte prospectiva de siete no se modifica.
Calendario sujeto a revisiones, cierres no previstos y publicaciones tardías.

| Intervalos comunes | 8 fondos, días naturales mín/med/máx | 2 fondos, días naturales mín/med/máx |
|---:|---|---|
| 1 | 1 / 1 / 6 | 1 / 1 / 6 |
| 3 | 3 / 5 / 12 | 3 / 5 / 8 |
| 5 | 7 / 8 / 14 | 7 / 7 / 12 |
| 8 | 10 / 13 / 20 | 10 / 12 / 15 |
| 20 | 29 / 33 / 40 | 28 / 29 / 34 |
| 40 | 58 / 65 / 74 | 56 / 59 / 63 |
| 60 | 92 / 98 / 106 | 85 / 89 / 92 |

Por tanto, tres intervalos comunes no equivalen a tres días de traspaso;
en el universo ocho su mediana prevista es cinco naturales y máximo doce.
No se elige una permanencia ni se imputa un plazo contractual. No se
descargaron VL nuevos; cobertura histórica exacta sigue 2/8, operabilidad
actual/histórica no acreditada, observaciones prospectivas cero.

Verificación: dos extracciones independientes (texto alineado por columnas
y coordenadas PDF) coinciden en 235 marcas de cierre de 2026/27 incluyendo
la columna de enero siguiente; ocho identidades ISO y España R exactos.
Resultados repetidos byte por byte SHA256
`601f6e67ea28bb1464f54d9e996beb04b55652dc1b4562dee2a84904aa42463b`.
Fuentes PDF: festivos 5668d956c85653744629f8cc510d9867dfa9d0d9422d49ecfc3156c3d27a87b8;
registro b4ec0bf10767dfbc970391403df94a9c982c054566883f567b4b97ac5b6fdd3b;
tramitación 4dcdd93eab1e1b56e95cd7ebe2668e946dfec6971905faa7c40048dd8ee22019.
Sin cambios de código o despliegue. CI previo NAV51 run 52145942397 success.
