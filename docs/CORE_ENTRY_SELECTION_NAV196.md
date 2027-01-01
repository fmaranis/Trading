# NAV196 · Elección inicial de core, sin rotación
01/01/2027. Investigación económica solicitada por Fer: elegir core óptimo y superar el índice de referencia, no revisión de la app. Separar elegir antes de invertir de salir/entrar posteriormente. Plan fijado antes de ejecutar SHA90edbc7bff805e241a00fe4f6fa0cc1cabaaf49b1492750548ec62d515b25f4a. Usa el archivo NAV82 autorizado de 8 indexados (muestra ya consumida), referencia IE00B03HD191. Cada inicio mensual se evalúa como inversión independiente, sin rotar, 12/24/36 meses, con 252 observaciones de calentamiento y 3 de rezago de información. Ejecución 0/3/5/8 sesiones y coste entrada 0/10/20/30 puntos básicos tanto candidato como referencia. Mismo cierre para ambos. No se simula fiscalidad, venta, interés en efectivo ni publicación real del VL; no hay PIT de universo, comisiones específicas ni prueba de operabilidad de bróker. No consejo ni operación.

## Conclusiones, escenario base: 3 sesiones / 10 pb
Diferencia media anualizada (puntos porcentuales), ventanas iniciadas en distintos meses que se solapan; no son observaciones independientes.

| Universo | Plazo | Cohortes | Selección fuerza previa (todos) | Selección menor caída previa (todos) | Global vs ESG (ambos criterios) |
|---|---:|---:|---:|---:|---:|
| 8 común reciente | 12 m | 54 | -1,69 | -0,33 | 0,00 |
| 8 común reciente | 24 m | 42 | -0,13 | 0,00 | 0,00 |
| 8 común reciente | 36 m | 30 | -0,18 | 0,00 | 0,00 |
| 7 extendida 2014–26 | 12 m | 121 | -1,74 | -0,85 | 0,00 |
| 7 extendida 2014–26 | 24 m | 109 | -1,21 | -0,57 | 0,00 |
| 7 extendida 2014–26 | 36 m | 97 | -1,35 | -0,44 | 0,00 |

El conjunto de siete en las fechas comunes reproduce los resultados de las ocho. Las dos políticas Global/ESG no cambian de referencia. En la historia extendida a 36 meses, fuerza sólo gana 18,56% de las ventanas; peor exceso acumulado -53,48 pp; la regla de menor caída no gana ninguna ventana (90/97 mantenimientos de Global). Las cuatro hipótesis no demuestran ventaja estable: descartar su activación, no seguir optimizando parámetros con la misma muestra.

## Comparador estructural: USA 500 (IE0032126645)
Mantener este fondo fijo (no una regla de selección) históricamente supera Global en 97/97 ventanas extendidas de 36 meses, exceso medio anualizado +2,18 pp, peor exceso acumulado +1,09 pp, diferencia mediana de caída máxima -0,42 pp (caída mayor). En la muestra reciente, 30/30, +1,20 pp pero caída mediana -3,47 pp. A 12 meses el extendido gana 69,42% y reciente 48,15%; a 24 meses 91,74% y 80,95%. Sólo tres ventanas extendidas de 36 meses no solapadas (una reciente); no inferir probabilidad futura ni garantía. Es exposición concentrada a EE. UU., no alfa acreditado ni elección robusta del core global. Mantener el benchmark para investigar exceso de retorno genuino, no cambiar a posteriori la referencia ni recomendar un traspaso.

## Reproducibilidad y alcance
Dos ejecuciones completas byte-idénticas (SHA d834a02131e1371bfc3e391c5638a44fcfb986cb832101c4c6160f26a18215ff). 117.224 controles independientes racionales exactos sobre políticas, comparadores USA 500 y Global, fechas, resultados, caídas, anualización y agregación. El CSV conserva todas las comparaciones de cada escenario, ventanas no solapadas y recuentos de elección; el JSON íntegro de 4.459.904 bytes se conserva como evidencia privada. No se cambia motor, posición, UI ni publicación. Próximo: estudiar fuente de exceso de rentabilidad identificable y generalizable sin depender de un cambio de región; revisar estudios existentes de rentabilidad operativa/calidad y sus restricciones PIT, sin abrir protocolos futuros sellados. 
