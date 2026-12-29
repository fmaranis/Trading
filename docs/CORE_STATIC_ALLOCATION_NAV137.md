# NAV137 — ¿Compensa diversificar de inicio en lugar de rotar? (29-12-2026)

**Decisión: no incorporar esta hipótesis de amortiguación al motor.** En los ocho indexados disponibles para el estudio, las mezclas estáticas consiguen reducir algunos drawdowns, pero generalmente a cambio de rentabilidad. El único caso del periodo ampliado que mejora ambos tiene una reducción del drawdown inferior a 0,07 puntos porcentuales y empeora el drawdown del periodo común reciente. No constituye señal accionable ni validación independiente.

## Método
Escenarios fijados antes de mirar resultados: 75/25 y 50/50 de Global (IE00B03HD191) más cada otro indexado del conjunto, compra hipotética al primer VL común y valoración en cada etiqueta posterior de las participaciones originales de ambos fondos. Las ponderaciones evolucionan; no se rebalancea ni se traspasa. Se compara contra 100% Global comprado en la misma fecha y mantenido. Sin costes o fiscalidad, pues no hay hipótesis de plazos/operativa verificados ni ventas; no se simula la compra inicial real. Se muestran retorno acumulado, caída máxima, diferencia de ambos vs Global, retorno perdido por pp de caída evitado (N/D si no reduce), peso final. Ratio negativo no es una precisión operativa, especialmente con denominador minúsculo. Se conservan todos los destinos sin seleccionar retrospectivamente el mejor. Criterio de ampliación NAV135: retirar sólo clase(s) de inicio más reciente si quedan Global y otro fondo y se recuperan >=365 etiquetas comunes. Comparar misma ventana con universo reducido y la ampliación; no equiparar acumulados de periodos diferentes.

## Resultado histórico agregado (sin publicar los VL)
8 fondos, 1.689 fechas comunes, 09-06-2020 a 24-12-2026. Global +142,2162%, caída máxima -20,3041%. Ninguno de los 14 escenarios consigue a la vez menor caída y retorno no inferior. Ejemplos, no recomendaciones:

| Mezcla inicial | Retorno acumulado | Diferencia vs Global | Caída evitada | Retorno perdido/pp evitado |
|---|---:|---:|---:|---:|
|75/25 Europa|+135,1244%|-7,0918 pp|+1,6774 pp|4,2278|
|75/25 Eurozona|+136,1650%|-6,0512 pp|+1,8353 pp|3,2971|
|50/50 Europa|+128,0326%|-14,1836 pp|+2,9758 pp|4,7663|
|75/25 US500|+146,9628%|+4,7466 pp|-0,9275 pp|N/D|
|50/50 US500|+151,7095%|+9,4932 pp|-1,8133 pp|N/D|

En la muestra reducida de siete fondos, mismas fechas, las filas comunes son idénticas. Histórico ampliado 18-11-2014 a 24-12-2026, 3.121 etiquetas comunes, sin ESG EM (retirada por inicio de serie, no rendimientos). Global +288,6526%, caída máxima -33,7572%. Dos de los doce escenarios tienen mayor retorno y caída levemente menor, ambos con US500, pero en el periodo reciente esa mezcla aumenta la caída.

| Mezcla inicial | Retorno acumulado | Diferencia vs Global | Caída evitada |
|---|---:|---:|---:|
|75/25 Japón|+263,6855%|-24,9671 pp|+2,2299 pp|
|50/50 Japón|+238,7184%|-49,9343 pp|+4,1641 pp|
|75/25 Europa|+258,3307%|-30,3219 pp|-0,2315 pp|
|75/25 US500|+312,9684%|+24,3158 pp|+0,0332 pp|
|50/50 US500|+337,2842%|+48,6316 pp|+0,0641 pp|

Conclusión: la hipótesis de diversificación regional estática no acredita amortiguación robusta, como tampoco lo hizo la rotación defensiva parcial (NAV136). Las muestras son retrospectivas, no independientes y sin disponibilidad histórica verificada (PIT); no son propuestas de asignación real. No se toca el motor ni la cartera, no se emiten órdenes. Próximo carril: buscar por qué el motor actual no superó el benchmark en replays reales autorizados, con atribución verificable, sin optimizar sobre los mismos datos.

## Reproducción
Panel independiente «Comparar diversificación inicial sin traspasos», no calcula camino óptimo ni cambia ventana; tabla con tres cohortes, todas las mezclas predeclaradas. Reutiliza parser local exacto y criterio de cobertura NAV135. 2.274 pruebas de cálculo/control/SSR, 289 comprobaciones independientes Python Fraction con participaciones exactas en los datos privados reales. Benchmark coincide con NAV136 en las tres cohortes; resultado anterior íntegro comprobado (JSON idéntico tras refactor). Cálculo estático del histórico local real 0,64 s, invocado de forma separada; prueba sintética independiente 10.000 etiquetas × 3 fondos ~0,5 s local.
