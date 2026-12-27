# NAV40 — patrones de ganador entre dos fondos core (retrospectivo)
Plan predeclarado 65b010fe315d12c7b1cd6e97662d408ee28d7dcac63a9a829c34f4ed680e7f38.
Datos exactos ya retenidos: IE00B03HD191 e IE00B5456744 (2/8 clases del núcleo),
3.121 etiquetas comunes, sin interpolar. Primeros seis semestres 2015–2017
de calentamiento; 17 bloques de evaluación 2018H1–2026H1, no independientes
porque ya han sido estudiados. 2.173 intervalos internos de semestre sin
empates, 22 cruces de semestre excluidos en el conjunto de 23 semestres.
Las reglas se fijaron antes del cálculo, entrenando mayoría y transición
sólo con etiquetas anteriores a cada bloque y embargo de 20 etiquetas.
Todas las características terminan 1, 3 o 5 etiquetas comunes antes del
inicio objetivo. No se conoce la hora de publicación ni operabilidad
histórica, por lo que la separación por etiqueta no acredita un backtest PIT.

| Regla descriptiva | Acierto (todos los objetivos) | Acierto equilibrado por clase |
|---|---:|---:|
| Mantener etiqueta preferida IE00B03HD191 | 48,92% | 50,00% |
| Mantener etiqueta preferida IE00B5456744 | 51,08% | 50,00% |
| Mayoría entrenada | 46,07% | 45,43% |
| Ganador anterior, lag 1/3/5 | 49,56 / 49,93 / 48,78% | 49,54 / 49,91 / 48,76% |
| Fuerza relativa 5 etiquetas, lag 1/3/5 | 50,21 / 50,12 / 50,16% | 50,20 / 50,11 / 50,16% |
| Fuerza relativa 20 etiquetas, lag 1/3/5 | 51,36 / 51,22 / 49,65% | 51,41 / 51,27 / 49,70% |
| Transición entrenada, lag 1/3/5 | 49,70 / 45,51 / 50,48% | 49,48 / 44,98 / 50,25% |

Acierto no es rentabilidad: acertar el ganador en muchos días no evita
perder dinero ambos fondos, y el margen entre clases puede ser pequeño.
La cifra retrospectiva más alta sólo añade 6 aciertos (1.116 frente a 1.110)
al mejor fondo fijo de esos bloques. No se selecciona esa regla para operar;
se han comparado varias hipótesis en datos consumidos, y no se ha probado
ventaja económica, fiscal ni temporal con traspasos. La mayoría entrenada
se abstiene 127 veces y transición lag3, 129; en la métrica principal
abstenerse no cuenta como acierto. Los resultados sin demoras reales NO
sustituyen al camino óptimo con permanencias y transferencias NAV39.
Ninguna rotación diaria o activa está justificada por esta evidencia.

Validación: dos programas independientes, cocientes exactos y productos de
enteros escalados, 2.173 predicciones fila a fila, 17 bloques, 39.924
comprobaciones independientes de componentes y 383.883 contrastes de
signos/condicionales (no son observaciones independientes). Sin adquisición
de nuevos datos, sin cambios de motor, cartera, alertas, fiscalidad o sellos.
CI NAV39 run 52102263383 success; despliegue de web no acreditado.
