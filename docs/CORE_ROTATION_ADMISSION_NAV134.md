# Custodia — decisión de admisión de rotaciones defensivas (29/12/2026)

**Conclusión provisional: NO INCORPORAR al motor.** En esta muestra mantener Global resultó mejor en retorno acumulado que todos los contrafactuales fijos y que una política temporal basada sólo en resultados de episodios anteriores. Algunas rotaciones redujeron la caída máxima observada; ninguna demostró que esa reducción compensase la pérdida de rentabilidad. La comparación no justifica operar o cambiar una cartera real.

## Datos y protocolo
8 indexados EUR Acc, 1.689 etiquetas comunes 09/06/2020–24/12/2026, 8 cruces observables del primer −5 % desde máximo corriente. No se conoce la fecha de publicación de los VL ni el universo elegible en cada momento. El histórico original permanece fuera del repositorio. Todas las hipótesis son explícitas, no se elige el camino óptimo a posteriori.
- Se permanece invertido en Global desde primera fecha, hasta venta una etiqueta después del cruce. Una vez en efectivo, 3 etiquetas comunes hasta entrar en destino fijo. Permanencia 20 intervalos; salida, otros 3 en efectivo y regreso a Global. 10 pb por tramo (20 pb nominales en total, multiplicativos), efectivo sin remuneración. Estrés combinado: 5 VL/20 pb y 8 VL/30 pb por tramo.
- Un cruce dentro de una ventana programada anterior se omite. Una ventana abierta al final no se elimina retrospectivamente: se valora lo efectivamente ejecutado en ese momento; no se imputa un VL futuro. Mismo periodo inicial y final para todas las curvas. Caída máxima por marcas de VL comunes, tras costes, no riesgo intradiario.
- Separación de dos efectos: elección del destino vs salir y volver a Global; frente a mantener Global continuamente. Para viajes completos, comparación pareada mismas ventanas.
- Política cronológica exploratoria: en cada cruce únicamente usa viajes teóricos cerrados estrictamente antes (mínimo tres); mediana positiva y al menos 2/3 casos superiores tanto a mantener como a salir/volver Global; entre candidatos selecciona mayor mediana vs mantener, empate abstener. Si no alcanza los requisitos se mantiene. Las decisiones base se congelan para estrés; no se reoptimizan. Los umbrales son hipótesis de investigación fijadas para este ensayo, no una política calibrada con una muestra realmente independiente. Requerimos además al menos 10 casos de prueba cronológica, validación independiente futura y tiempos/entitlements/fiscalidad contrastados. Es un mínimo prudencial, no una garantía estadística.

## Resultado histórico acumulado: mantener o rotar
| Hipótesis base | Retorno acumulado | Diferencia vs mantener | Caída máxima |
|---|---:|---:|---:|
| Mantener Global | +142.22 % | 0.00 pp | −20.30 % |
| Salir y volver al Global | +121.65 % | −20.56 pp | −19.13 % |
| Rotar a Europa | +106.44 % | −35.78 pp | −20.72 % |
| Rotar a US500 | +125.93 % | −16.29 pp | −19.32 % |
| Rotar a EM tradicional | +132.08 % | −10.14 pp | −18.63 % |
| Política causal exploratoria | +140.06 % | −2.16 pp | −20.30 % |

Las restantes alternativas fijas (Japón, Eurozona, ESG World, ESG EM) también quedaron por debajo de mantener en base; se muestran por separado en la app. Cada estrategia fija base tiene siete viajes completos y uno abierto. Por cada 100 € iniciales, mantener termina en 242,22 €, la política causal en 240,06 € (sin fiscalidad). El atractivo de EM en caída máxima frente a Global (1,67 pp menos) no compensa automáticamente su diferencia acumulada: no es una política de selección conocida a tiempo.

## Rotación causal, estrés y puerta de motor
| Escenario | Rentabilidad | Delta vs mantener | Máxima caída | Traspasos |
|---|---:|---:|---:|---:|
| 3 VL / 10 pb | +140.06 % | −2.16 pp | −20.30 % | 2 |
| 5 VL / 20 pb | +131.26 % | −10.96 pp | −20.30 % | 2 |
| 8 VL / 30 pb | +127.02 % | −15.19 pp | −20.30 % | 2 |

Siete viajes completos; 4 casos con al menos tres anteriores completos, de 10 mínimos de investigación; un único viaje decidido por la política (20/10/2023, ESG EM) aportó −0,93 pp en su ventana completa. No reduce la caída máxima de la cartera. Abstención en los demás. No basta para inferir resultados futuros ni calcular una significación fiable. Las aparentes ventajas en NAV131–133 durante la caída y ciertos horizontes no sobrevivieron al circuito completo de ida y vuelta.

**Decisión de producto:** guardar la investigación y no cambiar ni activar el motor. Antes de reevaluar: más episodios/datos genuinamente fuera de muestra; calendario operativo y elegibilidad/fiscalidad verificables; costes de ida y vuelta, esfuerzo y caídas; detener si la mejora no es robusta y material. No hay órdenes ni operaciones. Datos NAV82 privados, sólo resultados agregados en main.

## Comprobaciones
252 pruebas sintéticas (causalidad por prefijo, costes, efectivo, viaje abierto, no admisión); 244 comprobaciones independientes Fraction en los ocho indexados, valorando directamente cada marca de capital por segmentos y la selección causal, sin copiar el bucle de valoración. NAV133 es idéntico al eliminar sólo el nuevo campo.
43+43 comprobaciones Chromium en escritorio/móvil con histórico real privado, cambio de escenarios, interfaz de decisión, separación del camino óptimo, invalidación del paquete incorrecto, sin conexiones externas; capturas revisadas. Regresiones Core Oracle, TypeScript y compilación correctas.
