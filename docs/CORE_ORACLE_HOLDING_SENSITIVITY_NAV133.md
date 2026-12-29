# NAV133 — Permanencia tras cruce observable

Investigación descriptiva; no modifica motor, DP de camino óptimo, alertas, fiscalidad ni órdenes.

Se comparte cálculo exacto con NAV132: primera etiqueta común que cruza pérdida Global ≥5% frente al máximo corriente, una señal hasta recuperación; salida una etiqueta después, 3 intervalos VL comunes en efectivo no remunerado, 10 pb hipotéticos al salir; destinos fijos por separado. Permanencias predeclaradas 5, 10, 20, 40 y 60 intervalos. Cada destino se compara con mantener Global desde la misma salida hasta el mismo final. No se conoce el valle al decidir; el plazo real de publicación, liquidación, fiscalidad y readmisión no está validado. No se elige un ganador retrospectivo.

La cobertura por duración puede cambiar por fin de datos y solape de otra señal sobre una ventana programada. La segunda vista toma la intersección exacta de IDs de señales completas en todas las cinco duraciones; no son los mismos puntos finales, pero sí las mismas señales iniciales. N/D cuando no existe muestra. No combinar medianas de distintas cohortes.

## Muestra histórica privada NAV82 (sólo agregados)
8 clases EUR Acc; 1.689 etiquetas comunes del 09/06/2020 al 24/12/2026. Ocho cruces; completos 8/8/8/7/6; intersección 6. En los seis cruces comunes:

| Permanencia VL | Europa mediana pp vs mantener | US500 mediana pp | US500 peor pp | US500 supera Global |
|---:|---:|---:|---:|---:|
|5|-1.0093|+0.6383|-3.3395|4/6|
|10|-0.4785|+0.4280|-3.9788|4/6|
|20|-0.7803|+0.7144|-4.0380|4/6|
|40|-3.3891|+1.4801|-3.7002|4/6|
|60|-3.3742|+1.8791|-2.7702|4/6|

La muestra es pequeña, no demuestra una regla óptima ni garantiza rendimiento futuro. El destino Global es salir y volver a Global, no mantener (benchmark).

Validación: 17.321 comprobaciones sintéticas independientes, incluidas cohortes vacías, solapes y contraste exacto del escenario NAV132 3/20. 416 comprobaciones Python Fraction sobre histórico real privado y paridad exacta resultado previo tras retirar únicamente el nuevo campo. Los VL originales no se incluyen en el repositorio.
34 comprobaciones Chromium en escritorio y otras 34 en móvil con el fichero privado real, sin peticiones externas, selección de las dos cohortes, cambios de duración, separación de estados e invalidación al importar fichero con SHA incorrecta; capturas inspeccionadas. Regresiones Core Oracle, TypeScript y build completados correctamente.
