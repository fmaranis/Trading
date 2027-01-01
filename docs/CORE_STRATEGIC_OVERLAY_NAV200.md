# NAV200 — ¿Compensa sobreponderar USA dentro del core global?

**Conclusión: no hay justificación histórica robusta para sustituir o sobreponderar automáticamente el core global.** La sobreponderación USA tuvo ventaja en 2014–26, pero no en el tramo 2003–13 de las mismas clases. El coste hipotético de rebalanceo es pequeño para una cartera inicial de 10.000 €; el determinante es el comportamiento relativo del mercado, no el coste. No se toca el motor.

## Resultados por 10.000 € iniciales, compra y mantener

Cada porcentaje indica la fracción adicional invertida en el fondo USA500 IE0032126645; el resto permanece en Global IE00B03HD191, que ya incluye renta variable estadounidense. No equivale al porcentaje total de exposición a USA. Se utilizan los periodos por separado, sin enlazar series ni inventar observaciones de 2014. Ventana anual antigua reconstruida con retornos de los propios fondos publicados en sus informes oficiales (NAV199). Las dos ventanas NAV82 son valores liquidativos diarios comunes y solapadas, ya consumidas. Diferencia de capital final frente al mismo índice global en el mismo periodo:

| Peso adicional USA | 2003–13 | 2014–26 | 2020–26 | Caída máxima diaria 2020–26 |
|---:|---:|---:|---:|---:|
| 0% | 0 € | 0 € | 0 € | -20,30% |
| 10% | -110,60 € | +972,63 € | +189,86 € | -20,68% |
| 20% | -221,21 € | +1.945,26 € | +379,73 € | -21,05% |
| 30% | -331,81 € | +2.917,89 € | +569,59 € | -21,41% |
| 50% | -553,02 € | +4.863,16 € | +949,32 € | -22,12% |
| 100% | -1.106,04 € | +9.726,32 € | +1.898,65 € | -23,77% |

Con 20% USA adicional la ventaja anualizada fue -0,111 pp / +0,453 pp / +0,273 pp respectivamente. El peor periodo calendario pierde 1,11 pp respecto al Global en el tramo antiguo. La caída relativa máxima respecto a Global fue -3,749% en las marcas anuales antiguas, -1,455% en las diarias largas y -1,298% en las recientes. No comparar caída anual con diaria como si fueran medidas idénticas. La rentabilidad acumulada del benchmark en cada periodo fue +93,415%, +288,653%, +142,216%.

## Rebalanceo anual y coste/plazo hipotético

Con 20% adicional y 25 pb por cada leg, valoración común y reasignación anual instantánea: -202,19 € / +1.801,84 € / +379,16 €. Comisiones aritméticas simuladas 4,06 / 5,39 / 2,40 € respectivamente; 10/12/6 reajustes. Con 3–5 VL comunes de espera desde la venta al reinvertir únicamente el pequeño importe de reajuste: periodo largo +1.810,87/+1.798,35 €, reciente +381,97/+376,69 €. No se simulan días intermedios en el histórico de marcas anuales ni traspasos reales. La hipotética espera no constituye una mejora predecible. No se asume corte de orden, elegibilidad, exención tributaria ni fiscalidad concreta. Las cifras de comisión no son tarifas del intermediario. Sin intereses sobre efectivo ni cargos iniciales o finales, igual para todos. El reajuste anual se ejecuta en primera fecha común del año (histórico anual antiguo, fin del previo); no se utiliza información futura para escoger el activo. Las 114 filas completas (30/42/42) incluyen 0,10,25,50 pb y retrasos 0/3/5 donde hay datos. No hay un peso positivo que supere los tres tramos; el máximo rendimiento observado en el periodo reciente exige mayor riesgo y no demuestra ventaja futura. La pequeña reducción de caída en el tramo diario largo no se conserva en el reciente.

## Validación reproducible
Plan fijado antes del cálculo, dos fuentes identificadas por huella y 8 CSV validados, calendario exacto. 442.546 comprobaciones (estado y contabilidad Decimal, recomputación de cada operación y valoración con participaciones Fraction independientes; 100% único fondo sin rebalanceos, benchmark idéntico). Dos ejecuciones coinciden byte a byte; py_compile correcto. El histórico no es una muestra fuera de muestra; no permite recomendar una asignación ni activar una orden. No se cambia app, motor, cartera ni avisos. Los documentos están en main para trazabilidad. Próximo: buscar prueba económica genuinamente distinta, no elegir el peso ganador a posteriori.
