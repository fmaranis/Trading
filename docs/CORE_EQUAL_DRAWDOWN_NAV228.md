# NAV228 — ¿Cuánto efectivo fijo equivale a la protección de la rotación?

**Conclusión para el motor:** no incorporar las dos reglas defensivas probadas. NAV211 comparaba pesos discretos de reserva. Aquí se calcula el peso mínimo exacto que igualaría su caída máxima histórica, y el peso máximo compatible con su saldo terminal. Es una frontera retrospectiva, no un peso recomendado ni una señal que se pudiera conocer antes. Mismas fechas NAV82 ya examinadas, capital inicial 10.000 €, NAV203/NAV204 con tres etiquetas de retraso y 25 pb por tramo, reserva inicial sin operaciones posteriores y sin coste incremental, efectivo hipotético 0% o 2,5%, sin impuestos.

| Periodo y regla | Efectivo hipotético | Reserva mínima para igualar caída | Reserva máxima para igualar saldo | Ventaja de la reserva mínima |
|---|---:|---:|---:|---:|
| 2014–26, volatilidad | 0% | ~0% | 20,09% | 5.798,36 € |
| 2014–26, amplitud | 0% | ~0% | 18,97% | 5.476,39 € |
| 2014–26, volatilidad | 2,5% | ~0% | 20,24% | 5.136,51 € |
| 2014–26, amplitud | 2,5% | ~0% | 19,45% | 4.936,16 € |
| 2020–26, volatilidad | 0% | 5,57% | 8,10% | 359,65 € |
| 2020–26, amplitud | 0% | ~0% | 7,97% | 1.133,46 € |
| 2020–26, volatilidad | 2,5% | 5,24% | 7,52% | 285,44 € |
| 2020–26, amplitud | 2,5% | ~0% | 7,76% | 968,06 € |

La regla de volatilidad es la única que mitiga la máxima caída reciente. Incluso igualando esa mitigación a posteriori, una reserva pequeña sin rotaciones termina con más dinero. En el periodo largo ninguna de las dos reduce la caída frente a mantener. En los ocho escenarios existe un intervalo de pesos que iguala o mejora ambas magnitudes; ello **no** significa que cualquier reserva de ese intervalo deba adoptarse ni que gane a Global.

Método: para todo par de fechas s<t, imponer V_t >= (1+DDobjetivo) V_s con V=(1-w)G+wC, donde C es no decreciente. Cada desigualdad lineal fija una cota inferior de w o queda ya satisfecha; el máximo determina la reserva mínima. El saldo terminal da la otra cota por separado. Se reconcilian las 24 filas de NAV211, se enumeran 25.177.104 desigualdades principales, se contrasta por bisección independiente de drawdown acumulado y Decimal de 45 dígitos en pares vinculantes, incluyendo margen por redondeo de DD publicado. 90 controles, tres casos algebraicos artificiales y repetición byte a byte. El episodio vinculante reciente es 19/02–21/04/2025. Datos privados originales no se publican.

No seguir ajustando los umbrales de estas dos reglas sobre NAV82. La siguiente evidencia de valor debe ser realmente distinta, por ejemplo una clase/estrategia invertible nueva con historia y comparador independiente, o el protocolo futuro NAV226 una vez acreditada su entrada de datos. No hay evidencia actual para cambiar Global, ni aprobación de ejecución. No abrir ventanas selladas ni realizar órdenes.
