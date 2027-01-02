# NAV218 — rotación entre indexados: hora de corte, aceptación y coste no visible

Investigación documental; sin operaciones ni datos históricos nuevos. Folleto de [Vanguard Investment Series plc, 29/07/2026](https://fund-docs.vanguard.com/prospectus-en.pdf), PDF de 494 páginas, SHA256 `748f286dc97a774294fd23b0d14983270fdab36803e9cae3288960ff27d31145`. Los ocho ISIN EUR Acc están identificados en NAV217 y se vinculan al nombre exacto de su subfondo en el Anexo 1.

## Condiciones de gestora, no del intermediario

| Fondo | Corte de gestora (CET, folleto) | Páginas |
|---|---|---|
| Global | 12:00 mismo día de negociación | 154–155 |
| USA 500 | 15:00 mismo día | 188–189 |
| Europa | 12:00 mismo día | 132–133 |
| Eurozona | 12:00 mismo día | 138–139 |
| Japón | 17:00 hábil anterior al día de negociación | 160–161 |
| Emergentes | 17:00 hábil anterior al día de negociación | 125–127 |
| ESG desarrollado | 17:00 hábil anterior al día de negociación | 182–183 |
| ESG emergentes | 17:00 hábil anterior al día de negociación | 313–315 |

Suscripción y reembolso tienen esos mismos cortes por fondo; recibo de efectivo de suscripción EUR a las 15:15 Londres en D+2 hábil. No equivale al día en que un inversor recibe el reembolso. Los festivos, aceptación y calendario intervienen. Todos presentan cero comisión directa de suscripción, intercambio y reembolso en las tablas del folleto. No es lo mismo que coste total cero. La gestora aplica discrecionalmente ajustes de VL por flujos netos y costes de negociación (p. 382–383); una venta en día de ajuste a la baja y una compra con ajuste al alza pueden erosionar el valor transferido. No consta cuantía o umbral por fondo/día. Los VL ejecutados ya reflejan su ajuste: no volver a restarlo. Las conversiones entre clases se tramitan mediante componentes de suscripción y reembolso (p. 60–61).

**Limitación decisiva:** Vanguard puede rechazar compras y conversiones cuando considera disruptivo el market timing o la frecuencia de operaciones (p. 54–55). No ofrece una frecuencia numérica garantizada. No modelar rotaciones diarias/mensuales como indefinidamente aceptadas, ni intentar eludir la política.

[MyInvestor, condiciones generales de inversión](https://myinvestor.es/inversion/), y [fondos indexados](https://myinvestor.es/inversion/fondos-indexados/): el intermediario utiliza horas de corte propias (09, 10, 12, 14 y 16h) y publicita ausencia de comisión de compraventa, custodia y traspaso. No acreditan corte por ISIN contratado, aceptación, VL ejecutado, efectiva liquidación o fiscalidad individual. Por tanto se reduce la falta de evidencia de gestora, no se declara resuelto NAV215.

## Cuánto debería superar al core (sensibilidad, no estimación de coste real)

En escenario hipotético de ajuste adverso s en salida y b en entrada sobre VL **sin ajuste**, factor de valor = (1−s)/(1+b); N transferencias de toda la posición, ventaja relativa bruta mínima = [(1+b)/(1−s)]^N−1. Sin renta durante una eventual espera. No se aplica esta deducción por segunda vez a un histórico de VL con ajuste incorporado. No incluye costes de intermediario ni fiscalidad no acreditados.

Ejemplo 25 puntos básicos (0,25%) hipotéticos por lado, no inferidos del KID ni del prospecto:

| Traspasos acumulados | Ventaja bruta necesaria | Erosión inicial por 10.000 € sin movimiento |
|---:|---:|---:|
| 1 | 0,501% | 49,88 € |
| 2 (ida y vuelta) | 1,005% | 99,50 € |
| 4 | 2,020% | 198,01 € |
| 12 | 6,184% | 582,36 € |
| 24 | 12,750% | 1.130,80 € |

Con ventaja relativa hipotética constante de 2% al año, un traspaso requiere 93 días naturales de exposición y la ida/vuelta 185; con 1% son 184/367 días; con 5%, 38/75. No son recomendaciones de permanencia. Si en una espera sin exposición el core subiera 1%, el ejemplo de un traspaso exigiría luego 1,506% relativo; si cayera 1% bastaría −0,504%. La espera puede beneficiar o perjudicar a posteriori; no atribuirlo a capacidad predictiva. No se cuantifica la espera real.

228 comprobaciones (documento exacto, 8 subfondos, 25 escenarios, 30 horizontes, 15 esperas; fracciones exactas y cálculo Decimal independiente, días mínimos por desigualdad entera), repetición idéntica. Conclusión: no hay base para promover rotación. El motor seguirá como está hasta evidencia real de aceptación, tiempos, costes y nueva muestra independiente. Sin consultar precios, ejecutar operaciones ni cambiar el motor.
