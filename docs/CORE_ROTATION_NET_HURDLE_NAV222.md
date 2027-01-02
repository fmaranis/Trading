# NAV222 — Umbral conjunto para salir del core y volver

02/01/2027. Experimento matemático, no predicción ni señal. Referencias exactas: NAV218 (fricción hipotética y horarios de la gestora), NAV220 (elegibilidad fiscal no comprobada para el usuario) y NAV221 (materialización fiscal). Sus tres archivos de resultados en main se han leído y contrastado por SHA256.

Se parte de 10.000 € y una trayectoria del core constante, factor diario 1,000231, equivalente a 5,9933 % anual bruto con 252 sesiones. Horizonte común: estancia de 21/63/126/252 sesiones en alternativa, dos intervalos de 0/3/5 sesiones sin exposición y 63 sesiones finales de vuelta al core. El comparador permanece en el core durante todas esas sesiones. Dos traspasos consecutivos equivalen a cuatro patas de compra/venta con ajuste adverso hipotético 0/25 pb por pata. No es el coste real del intermediario ni una deducción adicional a valores liquidativos históricos.

Se comparan una vía elegible al diferimiento (base original hasta liquidación final) y una vía imponible (cada venta tras ajuste, impuesto plano ilustrativo 0/25%, reinversión de lo restante; la base de adquisición es el importe pagado antes del ajuste adverso al valor liquidativo de compra). Bases iniciales 8.000 o 10.000 €, sin compensación de pérdidas, abonos externos, costes adicionales ni remuneración de efectivo. No es el cálculo fiscal real español. Las dos estrategias se liquidan al cierre sin recargo adicional; se compara neto después del impuesto terminal.

## Caso ilustrativo: 25 pb por pata y 3 sesiones sin exposición por traspaso, base 10.000 € y tasa plana 25%

| Permanencia efectiva | Exceso acumulado alternativo, diferido | Anualizado relativo | Exceso acumulado imponible | Anualizado relativo |
|---:|---:|---:|---:|---:|
| 21 sesiones | 1,1464% | 14,6576% | 1,2326% | 15,8357% |
| 63 | 1,1464% | 4,6649% | 1,2347% | 5,0308% |
| 126 | 1,1464% | 2,3059% | 1,2378% | 2,4909% |
| 252 | 1,1464% | 1,1464% | 1,2439% | 1,2439% |

Es exceso **relativo** de la alternativa frente al crecimiento del core durante sus sesiones invertidas, no puntos porcentuales de rentabilidad absoluta anual. En la vía diferida el umbral acumulado procede de cuatro ajustes y seis sesiones fuera, por eso no depende de la permanencia. Sin acceso a una rotación fiscalmente elegible, las realizaciones afectarán adicionalmente al resultado. Con base 8.000 €, estancia 63 y los demás supuestos iguales, la primera venta imponible debita 493,75 € y el umbral acumulado sube a 1,3241%, anualizado 5,4026%.

A 63 sesiones con base 10.000 €, la vía diferida exige 0% sin fricción, 1,0063% con sólo cuatro ajustes de 25 pb, 0,1387% con sólo seis sesiones fuera, y 1,1464% con ambos. No se deben sumar porcentajes si existen efectos multiplicativos. Con el mismo retorno de la alternativa, la pérdida neta del ejemplo conjunto es 87,63 € frente a mantener (94,10 € en la vía imponible).

192 combinaciones predeclaradas, 961 controles: inversión exacta racional BigInt, contabilidad forward exacta, comparación independiente de bisección con números reales, equivalencias de tipo cero y fricción cero, monotonicidad de fricción y espera. Dos ejecuciones en JavaScript alojado idénticas. El aumento de permanencia reduce el exceso relativo anualizado necesario, pero no demuestra que exista una señal predictiva o que el bróker pueda ejecutar esos plazos. Son parámetros de sensibilidad, no tasas, horarios o traspasos verificados. No se cambió motor, cartera ni operaciones. CLI pendiente porque el entorno informático falló en dos intentos.
