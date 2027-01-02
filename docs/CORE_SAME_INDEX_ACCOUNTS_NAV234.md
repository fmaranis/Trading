# NAV234: cuentas de fondos del mismo índice, sin confundir clases

Fecha de investigación: 02/01/2027. MSCI World. No operaciones, no cambios de motor.

**Conclusión:** el préstamo de valores aporta ingresos reales, pero del orden de 1–2 puntos básicos respecto a la media de patrimonio de los dos extremos del ejercicio. No basta para justificar rotaciones. No se puede atribuir la diferencia de rentabilidad entre las clases S/D y Vanguard a estas cuentas: son de subfondos en USD, con ejercicios distintos, y los importes ya están incorporados en el valor liquidativo. La diferencia de comisiones identificada en NAV229–233 es más relevante como candidato estructural, pendiente de comprobar el acceso y el traspaso real.

| Concepto | BlackRock Developed World | Vanguard Global |
|---|---:|---:|
| Ejercicio | 01/06/2025–31/05/2026 | 01/01–31/12/2025 |
| Patrimonio inicial / final (millones USD) | 24.655,819 / 29.913,857 | 20.122,020 / 23.690,362 |
| Préstamo neto (millones USD) | 4,206 | 2,565 |
| Costes transacción identificados (millones USD) | 1,650 | 0,932 |
| Préstamo / media patrimonio extremos (pb) | 1,542 | 1,171 |
| Costes identificados / misma media (pb) | 0,605 | 0,426 |
| Diferencia aritmética (pb) | 0,937 | 0,745 |

La media de dos saldos NO es patrimonio medio diario ni atribución exacta; los gastos identificados tampoco agotan todos los costes. BlackRock indica 37,5% de ingreso bruto para agente; las notas de ingresos presentan el ingreso neto. Fecha, moneda y clase importan. En el informe BlackRock, tabla p. 7, clase USD Flexible representativa (no S/D), rentabilidad 27,60% vs 27,49%, TER 0,01%, diferencia de seguimiento antes de TER +0,12 pp y error seguimiento 0,03%; no extrapolar la TER particular a otras clases. Vanguard USD Acc anual 2025 20,96% vs 21,09%; semestral 2026 9,65% vs 9,69%. No comparar directamente sus retornos absolutos, ni los errores de seguimiento de ventanas distintas.

## Candidato adicional dentro del mismo Vanguard
El informe Vanguard p.182 identifica Institutional Plus EUR Acc, mismo subfondo y benchmark: 2025 6,73% vs 6,65% EUR Acc, benchmark 6,77%; cinco años anualizados 13,06% vs 12,98%, benchmark 13,07%; diez años 11,28% vs 11,19%, benchmark 11,30%. Las diferencias de 8–9 pb anuales superan el intervalo de redondeo de +/-1 pb. [Ficha pública oficial](https://www.vanguard.co.uk/uk-fund-directory/product/fund/equity/9179/global-stock-index-fund-institutional-plus-eur-acc): ISIN IE00BFPM9N11, OCF 0,11%. Comparar elegibilidad real, KID, adquisición mínima/plataforma y serie diaria en una unidad siguiente; no se supone que el usuario pueda contratarla. No es una señal de entrada.

Fuentes primarias: [BlackRock informe 31/05/26](https://www.blackrock.com/gls-download/literature/annual-report/blackrock-index-selection-may-annual-gb-2026.pdf), pp. 6–7, 26, 41, 48, 265, 271; [Vanguard anual 2025](https://fund-docs.vanguard.com/AReportEN.pdf), pp.182, 198 y 200; [Vanguard semestral 2026](https://fund-docs.vanguard.com/SAReportEN.pdf), p.4. SHA256 en JSON. Doble extracción PDF y anclaje horizontal de filas, cálculo racional y Decimal independientes, 100 controles, repetición idéntica.
