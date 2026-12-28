# NAV89 — Sensibilidad del ganador a los horizontes y etiquetas VL
**Diagnóstico retrospectivo de muestra consumida. No es una señal, validación PIT ni ejecución.** Plan fijado antes del cálculo SHA256 a3a5d52835a1335f4a77c9b216172f710135db4365b9d264be4c2881e09fa171. Los ocho XLSX NAV82 y CSV común exacto (23.572 VL; 1.689 comunes; SHA256 532d007969b81d0b125510444350b1d4816e7b7833c376a7b707738acf33c6ef), diez semestres 2022–24/12/2026. No mezclar fechas contables de NAV70 ni confundir calendario previsto NAV78 con cumplimiento real. Sin nuevas operaciones ni datos prospectivos.

## 1. Elegir un ganador de intervalo no es elegir una cartera
Ventanas consecutivas **no solapadas** ancladas a la primera etiqueta de cada semestre; no cruzar semestres, descartar cola incompleta. Sin seleccionar ancla por resultado. Retorno exacto de extremo a extremo; el número de intervalos difiere por horizonte. Sin costes ni recomposición de capital.

| Etiquetas por ventana | Ventanas | Japón gana | Global gana | US500 gana | Japón − Global, media pb/ventana | Dispersión máxima-mínima media pb/etiqueta |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1274 | 352 (27,63%) | 1 | 287 | -0,034 | 185,175 |
| 5 | 252 | 60 (23,81%) | 0 | 59 | -1,818 | 61,102 |
| 20 | 60 | 9 (15,00%) | 0 | 13 | -8,188 | 26,969 |

Cero empates en las tres escalas. El global apenas es ganador extremo, pero su media por ventana supera a Japón en las tres. A 20 etiquetas hay empate de frecuencia entre Emergentes y US500 (13 cada uno), no empate de rentabilidad. Las longitudes reales son 1–4, 7–10, 28–31 días naturales. La dispersión es el rango aritmético medio dividido por etiquetas, no es retorno capturable en una estrategia, ni los resultados de 1/5/20 son muestras independientes. Japón gana 288/1017 intervalos de un día natural y 64/257 de dos o más días; sin significación predictiva.

## 2. Alineación temporal
En los 1274 intervalos comunes dentro de semestre, **ninguno de los ocho** tiene una etiqueta propia intermedia entre los dos extremos comunes (0/10192 observaciones fondo-intervalo); no hay evidencia de desfase de etiqueta por huecos entre fondos en esta muestra. Esto no establece valoración simultánea, publicación, corte o operabilidad histórica. NAV52 distingue T y T−1 de instrucción, no horas reales de VL.

Correlaciones Pearson sobre 28 pares fijos y las mismas anclas interiores en cada semestre para k=-1,0,+1. r(A_t,B_{t+k}): signo -1 corresponde a *etiqueta anterior* del segundo fondo, no prueba de conocer ese VL. No desplazar precios para alinear retrospectivamente una estrategia ni usar el máximo de correlación como regla.

| A / B | k=-1 | k=0 | k=+1 |
|---|---:|---:|---:|
| Japón / US500 | 0,35730 | 0,08669 | 0,07574 |
| Japón / Global | 0,36453 | 0,21682 | 0,05339 |
| Japón / Europa | 0,27667 | 0,23363 | -0,01080 |

La diferencia sugiere que las comparaciones de etiquetas merecen cautela. No atribuirla causalmente a husos horarios sin hora de valoración/publicación acreditada, ni usarla como predicción. Los coeficientes pueden recoger diferencias de exposición, precios de referencia, divisa, valoración y shocks; no se han aislado causalmente. Fuente exacta NAV82 y contraste NAV52. Validación independiente Decimal sobre XLSX, reconstrucción de todas las fechas comunes, numpy.corrcoef con desplazamientos explícitos y auditoría de calendario: **17.146 verificaciones**. Código, plan y verificador en scripts/research/core_label_alignment_nav89*.py. Agregados completos privados; no publicar datos brutos. Sin cambiar motor, cartera, avisos, política o sellos prospectivos.
