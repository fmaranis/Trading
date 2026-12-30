# NAV160 — Financiación del plan tras veto fiscal (candidato, NO ACTIVO)

Base main `ed00ef09082849f355309939fd022e6c3282fd56` (NAV159 únicamente documentación; NAV158 CI 52642161139 SUCCESS). Se ejecutaron el asignador canónico real, constructor real, overlay fiscal y función real de disponibilidad de MyInvestor (se exportó sólo para probarla en la copia). Datos ficticios, gate con adaptador sintético, salud REDUCE/EXIT suministrada como fixture; no son señales reales. El registro ensayado es función pura sobre una copia de cartera ficticia, no entidad ni orden real.

## Hallazgo

| Situación ficticia | Liquidez registrada | Suscripción mostrada después de fiscalidad | Resultado |
|---|---:|---:|---|
| REDUCE 4000, FIFO desconocido | 0 | 4000 | venta REVIEW; compra aún SUBSCRIBE_FUND |
| REDUCE 4000, aportación/cash 2500 | 2500 | 5975 | venta REVIEW; importe mezcla nuevo y reciclado |
| REDUCE 4000, FIFO correcto | 0 | 4000 | venta SELL_ETF; todavía no liquidada |
| Dos orígenes REDUCE 4000 y EXIT 3000 | 1000 | 7400 | una venta vetada, EXIT se conserva |
| EXIT 3000 | 0 | 3000 | venta preservada, compra sin liquidación |
| Traspaso directo de fondo 3000 + cash2000 | 2000 | 1750 | correcto: transferencia separada, reserva250 |
| Capital nuevo 2000 | 2000 | 1900 | correcto, reserva100 |

La función de registro rechaza liquidez insuficiente (no hay ejecución) pero la interfaz ofrece la compra como ejecutable. Además, una venta ficticia de 4000 con comisión4,80 sólo acredita 3995,20, no el nominal. Un veto de disponibilidad del destino ya bloquea la compra; no autoriza cambiar la venta. No se afirma que la política haya generado una orden real.

Candidato: revisión de financiación después de fiscalidad y broker, sin modificar señal, cantidad, selección, comisión, fiscalidad, ni venta EXIT. Para una compra o suscripción con origen de salida enlazado aún sin liquidar, mantener importe teórico en REVIEW; no adivinar parte de dinero nuevo en una contribución fusionada. Si el constructor ya separó un traspaso íntegro con identidad fuente/destino exactas, la suscripción adicional puede seguir si está financiada. Para otras líneas, descontar reserva canónica y gastos de liquidez actualmente registrada, acumulando consumo en el orden existente; no contar ingresos futuros. Tras simular el registro de la venta conocida, recalcular con salud HOLD ficticia: caja3995,20, reserva399,76, nueva suscripción3595,44, apta bajo el gate. No emular una liquidación real, ni convertir cash registrado en prueba externa de efectivo libre. Falta validar en navegador real los controles de registro y cantidades con reservas/confirmaciones; no dividir importes ni activar hasta aprobar alcance. La cuestión de EXIT competitivo vs estructural (overlay actual trata ambos igual) y las reservas de impuestos reales quedan separadas. NAV156/NAV159 permanecen inactivos.

51 aserciones candidato, 23 basal/control; repetición exacta SHA e58d0b34bfbced8bfb1cd4b40b88806e30845e8e8cc46012efff70463814726f; basal/control 96a2ae4dc8e4eef7ad31459be614445e427a89650cdfe41cdc2a394a0c7bdc2d. 12 suites focales, TypeScript y compilación productiva PASS. Parche `docs/research/EXECUTION_FUNDING_NAV160.patch` SHA 016521d4151a1ac41bdedb5e8a9792d1b170bee2f8114aee9c134447cc76e3ad, aplicado y cotejado sobre copia limpia. Main mantiene toda la ejecución productiva sin cambios.
