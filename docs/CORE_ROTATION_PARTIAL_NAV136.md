# NAV136 — ¿Amortigua la rotación parcial? (29-12-2026)

**Decisión: NO ADMITIR al motor.** En esta prueba, reducir la fracción de rotación no aporta protección con la política temporal NAV134. El menor retorno no se justifica por reducción de la caída máxima.

## Método predeclarado
Misma señal de caída observable de Global >=5%, retardo de una etiqueta, tres VL comunes en efectivo por tramo, 20 VL en destino, diez puntos básicos por traspaso. Estrés: 5/20 y 8/30 (VL/pb). Las decisiones de la política base se congelan; no se elige destino o fracción por los resultados. 25/50/100% sobre el capital disponible en cada salida, resto mantenido en Global; ambos saldos se reunifican al regreso. No es una mezcla de resultados acumulados; compone por evento. Coste proporcional a la cantidad transferida; un traspaso parcial sigue siendo una operación. Marcas diarias exactas, incluidos periodos abiertos. Efectivo sin remuneración. Sin hipótesis de fiscalidad, horarios reales o disponibilidad PIT verificada. Uso local de datos históricos, no se publica la serie VL.

## Política temporal (8 clases, 1689 VL, 2020-06-09 → 2026-12-24)
Mantener: +142,2162%; caída máxima −20,3041%. 8 cruces, 7 viajes completos, 4 casos de prueba tras entrenamiento. Única decisión 2023-10-20, ESG Emerging Markets.

| Fracción | Retorno base | Diferencia vs mantener | Caída máxima | Diferencia estrés 5/20 | Diferencia estrés 8/30 |
|---:|---:|---:|---:|---:|---:|
|25%|+141,6774%|−0,5388 pp|−20,3041%|−2,7388 pp|−3,7981 pp|
|50%|+141,1386%|−1,0776 pp|−20,3041%|−5,4776 pp|−7,5961 pp|
|100%|+140,0610%|−2,1552 pp|−20,3041%|−10,9551 pp|−15,1923 pp|

Dos traspasos en cada fracción. Coste por 100€ iniciales 0,0701/0,1402/0,2804 € base. Ninguna fracción evita caída máxima; coste de oportunidad por pp evitado N/D.

## Histórico ampliado (7 clases, 3121 VL, 2014-11-18 → 2026-12-24)
14 cruces, 13 viajes completos y 10 casos de prueba. La política se abstiene en todos; para cada fracción y estrés, retorno +288,6526%, caída máxima −33,7572%, 0 traspasos.

La hipótesis fija Japón en **todos** los cruces (contrafactual no elegido causalmente) sí muestra protección en el periodo ampliado, pero a coste importante:

| Fracción | Retorno acumulado | Retorno perdido frente a mantener | Caída evitada | Pp de retorno perdido por pp de caída evitada |
|---:|---:|---:|---:|---:|
|25%|+275,5571%|13,0955|2,8328|4,6228|
|50%|+261,8266%|26,8261|5,6656|4,7349|
|100%|+233,0478%|55,6048|10,1798|5,4623|

En el periodo común original Japón fijo **empeora** también la caída, incluso al 25% (−0,8183 pp de caída evitada). Emergentes fijo sí reduce 0,4184 pp de caída al 25%, a cambio de 2,4480 pp de retorno acumulado. No seleccionar un destino a partir de estos resultados.

## Criterio y siguiente decisión
Mantener la regla sin rotación defensiva activa; el experimento no justifica integrar esta hipótesis en el motor. La rotación parcial puede disminuir el impacto de una mala decisión pero no demuestra capacidad de anticipación. No confundir mejora de riesgo en un contrafactual fijo con una señal accionable. Requerir muestra independiente, disponibilidad histórica de clases y tiempos de traspaso verificados, robustez a costes y riesgo, antes de admitir cualquier política. No se toca cartera, motor, avisos u órdenes.
