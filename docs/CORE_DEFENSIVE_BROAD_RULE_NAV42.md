# Custodia NAV42 · Ampliación descriptiva a seis clases indexadas

27/12/2026. **Investigación retrospectiva; no recomendación, ejecución ni cambio de política.**
Amplía NAV41 sin retunar la señal, con las seis series EUR acumulación de gestora
retenidas de NAV20; dos referencias core exactas de ocho, cuatro alternativas
fuera de dicho core. No se presupone disponibilidad histórica, traspasabilidad
ni publicación en la fecha del VL. QK91 está cerrado a nuevos clientes según
la documentación archivada: sólo observación y sensibilidad excluyéndolo.

## Contrato fijado antes del cálculo

Plan SHA256 26c1e9847d8f064945f2675f623a852aede3362ee1c6a31de391d540bb72d78f.
Mismas 3.121 etiquetas comunes exactas; 102 ventanas de 20 intervalos no
solapadas por core, 2018H1–2026H1, sin completar colas. Los dos core están
correlacionados: no sumar como 204 observaciones independientes. Muestra ya
consumida, no confirmación fresh. Señal: retorno core negativo durante 20
intervalos terminados tres etiquetas antes de la decisión; seleccionar
sólo si otra clase rindió más en esos mismos 20 intervalos, la mayor de
las cinco (empate por ISIN). Sensibilidad predeclarada: excluir QK91.
Conservar 75% del core, traspasar hipotéticamente 25%, con 1/3/5/8
intervalos en efectivo cada sentido, 10 pb por cambio, sin interés de cash
ni impuesto calculado; 50 EUR por esfuerzo manual de dos cambios como
criterio aparte, no un coste contractual. Comparadores: 100% core y
75/25 estático durante toda la ventana de señal. Sin acumular ventanas como
cartera, sin seleccionar retardo ganador. La fecha real de conocimiento
del VL y los plazos del broker siguen sin acreditar.

## Durante las ventanas negativas del core

| Clase alternativa | Global: positivo /33 | Global: perdió menos /33 | ESG: positivo /35 | ESG: perdió menos /35 |
|---|---:|---:|---:|---:|
| Bono global corto cubierto QK91 | 15 | 31 | 16 | 33 |
| Bono global agregado cubierto GC888 | 14 | 28 | 15 | 30 |
| Soberano EUR largo KL88 | 13 | 23 | 14 | 24 |
| Pacífico ex Japón 01266 | 7 | 20 | 9 | 23 |
| Otro core (ESG o global) | 0 | 10 | 2 | 25 |

Proteger relativamente no implica obtener ganancia absoluta. El bono largo
perdió hasta 10,47 pp más que global en una ventana negativa; incluso QK91
perdió más que global en dos ventanas. No hay refugio universal.

## Regla de rotación por fuerza relativa previa, neta de hipótesis de coste

| Referencia | Universo | Señales | Core luego negativo | Core luego positivo |
|---|---|---:|---:|---:|
| Global | cinco | 30 | 7 | 23 |
| Global | sin QK91 | 29 | 7 | 22 |
| ESG | cinco | 28 | 9 | 19 |
| ESG | sin QK91 | 28 | 9 | 19 |

Mediana de diferencia terminal EUR por ventana con señal y capital inicial 10.000 EUR;
positivo favorece rotación, negativo mantener 100% core.

| Referencia / universo | d1 | d3 | d5 | d8 |
|---|---:|---:|---:|---:|
| Global, cinco | −63,19 | −70,58 | −60,63 | −74,31 |
| Global, sin QK91 | −45,59 | −41,84 | −52,63 | −77,06 |
| ESG, cinco | −48,22 | −54,55 | −63,02 | −77,58 |
| ESG, sin QK91 | −46,28 | −44,36 | −57,20 | −83,50 |

Todos los 16 escenarios tuvieron mediana negativa antes de imputar esfuerzo;
al hacerlo, cada mediana se reduce otros 50 EUR. También son negativos
los 16 contrastes medianos frente a mantener 75/25 durante la ventana señalada.
En siete señales global y nueve ESG que sí fueron seguidas por pérdida del core,
la mediana de protección fue positiva en todos los retardos (no implica todos
los casos positivos). Pero hubo más señales seguidas de alza del core:
23/30 y 19/28, respectivamente. QK91 fue seleccionado 17/30 y 16/28;
excluirlo no cambia el signo negativo de la mediana. Un core positivo no
significa necesariamente recuperar el máximo previo.

No demuestra que toda rotación sea ineficiente: esta regla y universo limitados
no justifican promoción; el momento de entrada/salida domina el beneficio
descriptivo. No retunar sobre esta muestra. Mantener experimento prospectivo
con contratos de publicación y liquidación acreditados. El objetivo sigue
siendo protección neta de costes y retorno frente al core y a una asignación
estática, no perseguir el mejor fondo hindsight.

## Verificación

Fuentes exactas con hashes NAV20, todas seis identidades, sin descargas nuevas.
12872 comprobaciones independientes de selección por productos cruzados,
contabilidad en enteros y agregados. Repetición del resultado byte idéntica.
No modificación de motor, cartera, alertas, fiscalidad, ni experimento
congelado. No despliegue web comprobado. Evidencia completa privada.
