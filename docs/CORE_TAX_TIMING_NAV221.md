# NAV221 — Coste de materializar ganancias al rotar el core
02/01/2027. Experimento matemático, no estimación del IRPF personal ni histórico nuevo. Se parte del hallazgo NAV220: los traspasos acogidos al régimen de diferimiento conservan la base y fecha fiscales (art. 94 de la [LIRPF](https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764&p=20261007&tn=1)); no hemos verificado la elegibilidad de las operaciones concretas. No se asigna automáticamente una tasa real, exención ni permiso de operación.

## Escenarios
10.000 € de valor inicial, bases 8.000/10.000/12.000 €, 36 meses, tipos planos **hipotéticos** 0/19/25/30 %. Una, tres, seis, doce o treinta y seis realizaciones contando la liquidación final. Se compara la misma secuencia bruta para ambos casos: diferir hasta la venta final frente a materializar en cada cambio, pagando inmediatamente de lo obtenido y reinvirtiendo lo restante. Sin comisiones, dinero adicional, retrasos ni otros ingresos. No se modelan las fechas efectivas de liquidación tributaria ni los tramos fiscales reales. Dos sensibilidades a pérdidas: sin compensación, o compensación hacia delante dentro del propio experimento sin reembolsos ni valor atribuido a pérdidas remanentes. **Ninguna representa las reglas fiscales completas de España.**

| Trayectoria; base 10.000 €, tasa hipotética 25% | Neto diferido | Neto imponible, 35 cambios | Diferencia |
|---|---:|---:|---:|
| +0,6% cada mes | 11.802,26 € | 11.754,33 € | 47,93 € |
| +4% 18 meses, luego −2% 18 meses | 13.061,62 € | 11.834,21 € | 1.227,41 € |
| −2% 18 meses, luego +4% 18 meses, sin compensación | 13.061,62 € | 11.834,21 € | 1.227,41 € |
| Igual, con compensación futura hipotética | 13.061,62 € | 12.942,94 € | 118,69 € |
| Alternar +4%/−2%, con compensación futura hipotética | 13.061,62 € | 12.871,24 € | 190,38 € |
| −2% cada mes | 4.832,13 € | 4.832,13 € | 0,00 € |

El valor bruto de los tres caminos con +4%/−2% es idéntico: 14.082,17 €. El orden de ganancias y pérdidas cobra importancia bajo realizaciones y compensaciones. Con un camino suave, tasa 25% y 35 cambios, la base inicial también importa: la ventaja del diferimiento es 133,02 € si ya hay ganancia latente de 2.000 €, 47,93 € si la base coincide con el valor, 530,38 € con pérdida latente de 2.000 € sin reconocer un crédito automático por esa pérdida.

En el camino constante, base 10.000 € y tasa plana 25%, un vehículo con ventas imponibles necesitaría obtener +0,1295/+0,1643/+0,1822/+0,1942 puntos porcentuales anuales brutos adicionales para igualar el neto al cabo de 3 años, si realiza 2/5/11/35 cambios respectivamente. Es un umbral de equilibrio puramente matemático para un escenario constante, no rentabilidad esperada. No debe sumarse directamente a otros costes bajo supuestos incompatibles ni trasladarse a una rotación autorizada que cumpla el diferimiento.

Las 600 combinaciones predeclaradas arrojan 291 ventajas del diferimiento y 309 empates a ocho decimales (incluyen tipos cero y venta terminal única); ninguna pérdida en esta matriz. No generalizar a otros sistemas de aprovechamiento de pérdidas, fechas o impuestos. Esto refuerza que la elección del core sólo puede compararse después de describir bien cada vía de traspaso. No constituye señal para vender, mantener o ejecutar una operación.

17.088 controles: aritmética exacta Fraction, verificación independiente mediante contabilidad de participaciones con Decimal, fórmula analítica del caso constante, conservación del efectivo, caso cero, identidad con venta terminal única, umbrales por bisección contra fracciones exactas y comparación de pérdidas. Resultado repetido byte a byte; compilación Python correcta. Sin cambios en motor, datos de mercado u órdenes.
