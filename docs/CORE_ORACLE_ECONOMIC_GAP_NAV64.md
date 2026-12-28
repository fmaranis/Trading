# NAV64 · ¿Cuánto valen los aciertos y el coste de cambiar?

Diagnóstico descriptivo de los dos fondos core exactos retenidos IE00B03HD191 e IE00B5456744 (2/8, cobertura incompleta, operabilidad histórica y publicación real no acreditadas). Mismos 2.930 intervalos comunes de NAV58, 17-02-2015 a 30-06-2026; no completar fechas. 23 semestres ya consumidos. No es recomendación ni backtest ejecutable, no se promociona política.

Se fijaron los 12 indicadores de momentum de 1/5/20/60 etiquetas y retardo 1/2/3 antes del cálculo. Acierto de la clase con mayor factor del intervalo, y su rentabilidad compuesta hipotética; cambios instantáneos en etiquetas VL, sin demoras reales, fiscalidad, ni suponer hora de publicación. Sensibilidad separada a una fricción hipotética de 10 pb por cambio, no una tarifa de broker. Oráculo sólo ex post. **No se debe interpretar el capital como realizable.**

| Regla descriptiva | Acierto | Rentabilidad bruta de etiquetas | Cambios | Sensibilidad 10 pb |
|---|---:|---:|---:|---:|
| ESG | 50,92% | 216,48% | 0 | 216,48% |
| global | 49,08% | 228,55% | 0 | 228,55% |
| momentum1_lag1 | 49,11% | 224,45% | 1535 | -30,15% |
| momentum1_lag2 | 49,42% | 214,27% | 1534 | -32,27% |
| momentum1_lag3 | 50,27% | 234,52% | 1535 | -27,98% |
| momentum20_lag1 | 50,89% | 241,41% | 345 | 141,75% |
| momentum20_lag2 | 51,13% | 240,38% | 345 | 141,02% |
| momentum20_lag3 | 50,89% | 238,63% | 345 | 139,78% |
| momentum5_lag1 | 49,93% | 225,48% | 684 | 64,18% |
| momentum5_lag2 | 51,23% | 227,14% | 684 | 65,01% |
| momentum5_lag3 | 50,34% | 220,24% | 684 | 61,53% |
| momentum60_lag1 | 49,90% | 237,39% | 171 | 184,33% |
| momentum60_lag2 | 49,18% | 227,70% | 171 | 176,17% |
| momentum60_lag3 | 49,62% | 232,52% | 171 | 180,23% |
| oracle | 100,00% | 722,34% | 1536 | 76,87% |

La clase ESG gana 50,92% de intervalos pero Global termina con mayor rentabilidad (228,55% frente a 216,48%). Momentum 5 con retardo 2, que acertaba 51,23%, no supera Global incluso sin fricción. Con 10 pb todas las reglas fijas terminan por debajo de mantener Global, incluso el oráculo diario (76,87% frente a 228,55%; 1.536 cambios). Esto cuantifica por qué acertar algo más no basta, y por qué el esfuerzo/plazo de traspaso es una pregunta separada. No seleccionar un indicador en función de estos resultados. El 5% de los intervalos en que ESG supera Global concentra 21,44% de la ventaja logarítmica del oráculo sobre Global, y el 10% concentra 33,98%; concentración descriptiva, no señal causal. 

Fuentes originales XLSX/CSV NAV20 verificadas exactas. Plan 45a60f2527a7c5216eb964faebc62577a7f6c621da66565e7cd1d8bc260c5838. Resultado ae376bbb80f69a9c58169eb1d6a1b16e1fcd002b8cdde57d794a9cde81a25a34, reproducido byte a byte; 35.190 comprobaciones y 41.462 contrastes independientes con XLSX original y Decimal. Ningún VL individual publicado, ningún cambio en LEGACY, cartera, órdenes o avisos. Siguiente paso: ampliar cobertura real y fecha de conocimiento, y contrastar restricciones de permanencia/traspaso únicamente con evidencia temporal independiente.