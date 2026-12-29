# NAV141 · Reducción, salida y reinversión de emergentes en el replay 2021–2022

Estudio descriptivo del replay archivado el 24/12/2026, sin nuevas cotizaciones, sin reejecución del motor y sin modificar sus decisiones. Archivo completo en `replay-results/validation-runs/latest-chatgpt-full.json`, blob aec6a3697242f47ee5dbe47f61ea53783d43de7f, SHA-256 6f7281edd32e8864c32202d59d5f60f235daaf54fd67b441235cc9a4e9206212. Fechas exactas: exportación 09:50:20.560 UTC y publicación 09:50:21.379 UTC. 516 sesiones, 558 señales y 10 ejecuciones.

## Qué ocurrió de verdad

| Activo | Compra total | Reducción 4/7/22 | Salida 2/11/22 | Pérdida neta total |
| --- | ---: | ---: | ---: | ---: |
| IE0031786696 | 470,67 € | 218,53 € | 203,15 € | −48,99 € |
| IS3N.DE | 444,83 € | 194,35 € | 210,70 € | −42,77 € |
| Total | 915,50 € | 412,88 € | 413,85 € | −91,76 € |

Comisiones totales 3 € (1 compra y 2 ventas del ETF), impuesto estimado y traspasos diferidos cero. La reducción del 1 de julio se basó en tres señales adversas, tendencia bajista y 11 sesiones de deterioro. El objetivo principal redujo el peso a la mitad, no fue la sugerencia de protección de tendencia del 25%: las ventas efectivas fueron del 50,11% y 46,67% de las unidades. En noviembre hubo cuatro votos adversos, tendencia larga rota y objetivo cero; el campo auxiliar de protección recomendó reducir 50% en el fondo y HOLD en el ETF, pero la decisión ejecutada fue EXIT en ambos. Las razones y cantidades se vinculan a las ejecuciones, no a una reinterpretación del indicador auxiliar.

## La parte que sí puede medirse

- Entre las ejecuciones del 4 de julio y del 2 de noviembre (121 días naturales), las unidades vendidas en julio habrían perdido otros 24,47 € valoradas al precio de la salida de noviembre. Deduciendo únicamente la comisión adicional de julio (1 €), el diferencial es **+23,47 € antes del interés del efectivo**, respecto de mantener esas mismas unidades hasta la salida de noviembre. Es un contraste acotado, no una estrategia alternativa al cierre del año.
- Se liberaron 411,88 € netos en julio y 412,85 € netos en noviembre, elevando el peso del efectivo del 4,78% al 8,61% en julio y del 8,35% al 12,27% en noviembre. El efectivo de la cartera es fungible: no es posible asignar el origen individual de cada euro reinvertido.
- El 2 de diciembre, 30 días después de liquidar emergentes, se añadieron 779,27 € al ESG global IE00B5456744 por CORE_TOP_UP con reserva 5%, consenso +2, tendencia saludable y timing WAIT. El peso de efectivo pasó aproximadamente de 11,92% a 5,01%. A fin de año, la parte comprada ese día valía 725,15 € (−54,12 €, sin comisión ni impuesto realizado). Esto describe la aportación concreta, no justifica afirmar qué hubiera ocurrido con una reinversión diferente.
- El motor final quedó 44,84 € por debajo de mantener la cartera inicial (NAV138). No sumar el diferencial de julio y la pérdida de diciembre como una atribución causal completa. En ambos emergentes las marcas desde la salida son cero porque no quedan unidades; no existe precio observado posterior en esta trayectoria. Por ello no se puede medir su rebote ni el resultado de mantener ambas hasta el 30 de diciembre.
- Las marcas diarias y el precio de ejecución no son intercambiables: en el ETF, tras reducir, la marca de 8 participaciones fue 222,68 € frente a 222,12 € al precio de la venta. No se fuerza su igualdad ni se atribuye esa diferencia a comisiones. El residual no transaccional de efectivo del replay suma 2,66096 €, sin una atribución de tipos independientemente demostrada.

## Conclusión

La reducción de julio amortiguó una caída adicional observable hasta noviembre. La reinversión de diciembre perdió valor hasta el final del estudio. No hay evidencia suficiente para concluir que salir completamente y volver a invertir en el core mejore mantener a fin de año; **no admitir rotación defensiva al motor en automático** con esta muestra. Un dato posterior verificable y una comparación causal fuera de muestra, con costes y tiempos reales, es necesario antes de una política nueva.

Reproducción: `python scripts/research/audit_replay_em_exit_NAV141.py ARCHIVO_ORIGINAL RESULTADO.json`. 3.316 verificaciones contabilizadas por el auditor decimal (identidad por sesión, coincidencia señal/ejecución, beneficios y unidades); 26 contrastes independientes con el cálculo JavaScript. Identidad de fuente obligatoria. No se publica el archivo histórico completo ni se modifica el flujo de producción.
