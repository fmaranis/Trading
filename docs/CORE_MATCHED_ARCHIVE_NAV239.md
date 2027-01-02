# NAV239 · Motor y protección en la misma ventana histórica
**Conclusión:** las dos reglas defensivas sí amortiguaron este episodio particular, incluso con fricción hipotética de 25 pb por tramo. No compensa incorporarlas automáticamente: en las dos ventanas largas NAV203/NAV204 ninguna variante venció al Global. El resultado actual es una comparación descriptiva sobre una muestra consumida, no una validación independiente ni un nuevo replay del motor.

## Reconciliación
Exportación original 24/12/2026, blob exacto `aec6a3697242f47ee5dbe47f61ea53783d43de7f`, SHA256 `6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212`; NAV82 exacto SHA256 `7fee0626dd69901474ccce0f066fabe39293f0fa478ca5381cf0c48c768f97d5`. El valor Global IE00B03HD191 calculado de sus VL de cuatro decimales (29,7646 a 34,3320 EUR) es 11.534,507435 EUR, frente a los 11.534,507389 del benchmark del archivo: diferencia 0,000046 EUR. DD de 16,899913%, archivado 16,899912%. Capital 10.000 EUR sin aportaciones, compra inicial 04/01/2021, última marca 30/12/2022. Motor 516 marcas incl. 01/01/2021 predecisión, 515 desde compra; NAV82 514 fechas comunes a los ocho fondos en ese tramo, intersección exacta 512 fechas. Tres marcas sólo motor y dos sólo NAV; no rellenar los huecos ni inventar un precio.

Verificación de las valoraciones de posiciones originales: dividir valor por unidades acumuladas de las ejecuciones (sin usar cotizaciones futuras). ESG Developed: 508 coincidencias de fecha, en cuatro marcas el valor coincide con VL anterior; EM: 467 coincidencias de fecha y tres con VL anterior (todos los precios dentro de tolerancia 0,00006 EUR). No hay discrepancia inexplicada en estas comparaciones, pero tampoco igualdad de calendario/hora de valoración; las marcas del motor no se alteran. No se puede reconstruir el universo PIT, el score del scanner, todos los candidatos o los inputs de mercado del motor a partir de este archivo.

## Escenario emparejado, no nueva ejecución de Custodia
Reglas originales NAV203 y NAV204, sin ajustar parámetros, periodo común 512 fechas, inicio 100% Global, calentamiento de 66 etiquetas dentro de ventana, retardo de 3 etiquetas después de cada revisión, 25 pb por tramo (sensibilidad 0), efectivo acreditado por cociente de las marcas de la cuenta 100% efectivo registrada (+28,31 EUR sobre 10k). Las ejecuciones reales de fondos del motor tenían comisión e impuesto cero; las reglas de protección venden a efectivo y pueden generar otro tratamiento fiscal, no certificado. Los valores candidatos pre-impuestos NO son equivalentes a una simulación neta del motor. El motor original se grafica con las marcas netas publicadas, sin rebase tras la primera inversión. No se sustituye el algoritmo ni se emiten órdenes.

| Comparación | Capital final | Rentabilidad | Caída máxima | Operaciones |
|---|---:|---:|---:|---:|
| Motor Custodia archivado | 10.509,33 | 5,09% | 18,89% | 10 |
| Global mantenido | 11.534,51 | 15,35% | 16,90% | compra inicial |
| Protección volatilidad, 25 pb | 11.709,85 | 17,10% | 14,55% | 4 posteriores |
| Protección regional, 25 pb | 11.665,95 | 16,66% | 14,44% | 3 posteriores |
| Protección volatilidad, 0 pb | 11.726,91 | 17,27% | 14,49% | 4 posteriores |
| Protección regional, 0 pb | 11.687,94 | 16,88% | 14,39% | 3 posteriores |

En este periodo volatilidad +175,34 EUR vs Global (+1.200,52 vs motor), amplitud +131,44 vs Global (+1.156,63 vs motor), ambos menor peor caída. No extrapolar: las pérdidas vs Global en 2014–26 / 2020–26 fueron −5.798,36 / −1.151,31 (volatilidad) y −5.476,39 / −1.133,46 (amplitud), con supuesto efectivo 0%. También el USA500 mantenido ganó +637,91 EUR al Global en 2021–22, pero tuvo mayor DD 17,32%; elegirlo a posteriori no es una política.

## Reproducción
Plan SHA256 7701bc4840ab0b3c4cfe5d2019b8f8b85a6271ff21765666b13a7b5419173ffb. 11.656 comprobaciones de identidad, señales exactas, contabilidad Decimal/Fraction, paridad con los simuladores existentes NAV203/204 sin remuneración, métricas DD independientes; salida privada repetida byte a byte SHA256 a85cdce622cdde69370328b4d3491920406534bece14274ae8d9f7502476be99. Compilación Python correcta. El agregado no contiene series privadas diarias. `python scripts/research/core_matched_archive_nav239.py ARCHIVO_COMPLETO NAV82.json resultado_privado.json` y `python scripts/research/core_matched_archive_chart_nav239.py resultado_privado.json CARPETA`. Las dos gráficas se entregaron al usuario. No se modifican motor, impuestos, cartera, ventanas selladas ni producción.
