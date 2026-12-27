# NAV41 — rotación parcial defensiva, contraste temporal por etiquetas
Plan fijo SHA 8a8dc9a895f1db8093e57eb39adfb3db1b7477af14df4722c684683c30312872.
Dos clases exactas core disponibles, 2/8, IE00B03HD191 (A, global) e
IE00B5456744 (B, global ESG); no son un universo completo de refugios.
102 ventanas no superpuestas de 20 intervalos comunes dentro de 17
semestres 2018H1–2026H1, excluidos 133 intervalos de cola y los cruces
de semestre. Los datos ya se han estudiado, no es un holdout independiente.

Regla predeclarada: desplazar 25% de A a B si A perdió en los 20 intervalos
anteriores y B perdió menos o ganó más; atributos terminados 3 etiquetas
antes de t, sin anticipar el futuro por etiqueta. Regresa a A tras 20
intervalos. Demora en ida/vuelta 1/3/5/8 intervalos comunes, sin dinero
invertido en tránsito, 10 pb hipotéticos en cada cambio, cero interés y
fiscalidad no modelada. 25 EUR terminal-equivalentes de esfuerzo por cambio
como criterio separado, no se cobra al fondo. Comparación por ventana con
100% A y 75/25 estático. No se conoce hora de publicación ni operabilidad
histórica: ensayo por etiquetas, no ejecución real ni consejo.

11 señales de 102 ventanas. En las 11, sólo una acabó con A en pérdida;
las otras diez terminaron con A en positivo. La demora y el rebote perdido
pueden anular la aparente protección incluso con ventaja relativa previa.

| Demora cada tramo | Cambios con ventaja sobre A (de 11) | Diferencia mediana EUR/10k con señal | Mediana con esfuerzo hipotético |
|---:|---:|---:|---:|
| 1 | 5 | -0,41 | -50,41 |
| 3 | 2 | -27,75 | -77,75 |
| 5 | 6 | +7,46 | -42,54 |
| 8 | 3 | -53,67 | -103,67 |

Frente a 75/25 estático, en ventanas con señal las medianas de diferencia
son +0,14 / -27,20 / +3,01 / -58,00 EUR para d=1/3/5/8.

La mediana en las 102 ventanas es 0 EUR en cada demora porque hubo 91
ventanas sin rotación. La única señal seguida de pérdida de A tuvo
protección positiva entre 24,33 y 144,84 EUR según demora; es una sola
observación. No se elige retrospectivamente demora ni regla, y la
cobertura limitada impide extrapolar a los demás indexados. Sin cambios
a motor, cartera, fiscalidad, alertas ni protocolos; no se ha probado
una ventaja ejecutable. Dos cálculos exactos independientes, 2.742
comprobaciones de componentes. Fuentes privadas ya retenidas, sin
nuevas peticiones al proveedor.
