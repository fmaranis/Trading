# NAV78 — Cuándo la demora fija difiere de un calendario direccional
28/12/2026. **Diagnóstico hipotético de calendario, no ejecución, retorno ni política.** Base NAV77, fuente NAV76 exacta (SHA256 db78f6990914616758e569ba111a52953d08704cf95ecf5486d9040417dde340). Ocho clases documentales EUR Acc, 2/8 series diarias exactas retenidas; cero VL nuevos, no evidencia operativa del bróker. No se repite el cálculo de duración NAV76: se contrasta con la interpretación de demoras del simulador de camino limitado.

## Método
El simulador retrospectivo representa una salida en una etiqueta VL común y una entrada tras d intervalos comunes. Fijamos d=1,3,5,8 igual que su sensibilidad, sin elegir la mejor demora. Para cada fecha y los 56 pares dirigidos de NAV76 se conserva la venta/entrada hipotética de escenarios A (proxy disponibilidad dos lunes–viernes, petición destino ese día) y B (+1 lunes–viernes antes de pedir destino), con T/T−1 y cierres previstos por fondo. Se compara la entrada resultante con la d-ésima etiqueta planificada común posterior a la venta, para calendario del par y, por separado, de los ocho fondos (219 etiquetas comunes previstas). Si la venta no es común, no se inventa una etiqueta de venta. Si falta alguna fecha de entrada al finalizar 2027, se censura. Se registra además si la entrada direccional no es fecha común, aunque se pueden contrastar fechas, no VL.

La diferencia es fecha fija − fecha direccional en días naturales: negativo significa que el modelo fijo adelanta la reentrada **respecto al supuesto de calendario**, positivo que la retrasa. No implica una fecha real de ejecución, rentabilidad perdida ni recomendación. Ningún ajuste de política.

## Resultados por calendario de los dos fondos de cada par
Cada fila tiene 14.560 solicitudes hipotéticas (56 × 260), no observaciones independientes de mercado. Los denominadores comparables excluyen ventas no comunes/censuradas y entradas censuradas; véase el archivo de evidencia con los contadores completos.

| Escenario | Intervalos fijos | Comparables | Entrada fija anterior / igual / posterior | Diferencia mín./med./máx. días |
|---|---:|---:|---|---|
| A | 1 | 13.840 | 13.480 / 318 / 42 | −8 / −2 / +2 |
| A | 3 | 13.773 | 0 / 6.114 / 7.659 | 0 / +1 / +7 |
| A | 5 | 13.661 | 0 / 0 / 13.661 | +2 / +4 / +11 |
| A | 8 | 13.493 | 0 / 0 / 13.493 | +7 / +8 / +14 |
| B | 1 | 13.801 | 13.692 / 97 / 12 | −9 / −4 / +1 |
| B | 3 | 13.773 | 5.872 / 6.878 / 1.023 | −6 / 0 / +6 |
| B | 5 | 13.661 | 0 / 0 / 13.661 | +1 / +2 / +10 |
| B | 8 | 13.493 | 0 / 0 / 13.493 | +4 / +7 / +13 |

Con tres intervalos en B, la entrada se adelanta en 5.872/13.773 casos (42,6%), pero se retrasa en 1.023 (7,4%); no hay equivalencia constante. Para Global IE00B03HD191 → ESG desarrollado IE00B5456744, B: 227/249 anteriores (91,2%), 18 iguales, 4 posteriores; error mínimo −6 días. En el sentido contrario, ninguno anterior, 225/252 iguales y 27 posteriores, máximo +5. A: 238/249 iguales Global→ESG y 252/252 posteriores en sentido inverso. Cinco intervalos resultaron posteriores en todos los comparables de ambos escenarios, no una recomendación ni garantía de plazo.

Al exigir las 219 etiquetas previstas comunes de los ocho fondos, quedan 12.502 comparables en d=3, A: 0/4.572/7.930; B: 4.394/5.560/2.548 (35,1% anteriores). En B, 1.520 de los 12.502 comparables tienen entrada direccional fuera de las fechas comunes; 1.701 ventas no son comunes y otras 357 se censuran (84 venta, 203 entrada direccional, 70 fija). Es una limitación adicional del universo común, que no debe confundirse con ausencia de precio real.

Validación: 232.960 combinaciones (29.120 × dos ámbitos × cuatro demoras), búsqueda binaria y enumeración lineal independiente de cada fecha, orden, censura, agregación por dirección y signo, 711.804 comprobaciones, reproducción idéntica (SHA256 b7c30f437747a4388911c36736453a9e2120c4ec7d17d8eca94e6a3d5971f81e). Calendario planificado, no fechas de VL publicados ni de aceptación/liquidación real. No se extrapola a 2028 ni se cambia el motor, la cartera, los avisos o el camino actual. Próximo incremento: mostrar sensibilidad de diferencias sin convertir el escenario de calendario en ejecución real.
