# NAV135 — Ampliar el estudio defensivo sin elegir fondos por su resultado (29/12/2026)

**Conclusión reforzada: no admitir esta política de rotación en el motor.** Los ocho fondos de la muestra NAV82 sólo comparten datos desde junio de 2020 porque una clase comienza entonces. Para comprobar si faltaban caídas relevantes, se retira exclusivamente la clase cuyo primer VL es más reciente, según fecha de cobertura, no rentabilidad. Se exige conservar Global y otro fondo y recuperar al menos 365 etiquetas comunes anteriores. La clase excluida es Vanguard ESG Emerging Markets All Cap (IE00BKV0W243). No se reemplaza por otra serie ni se rellenan huecos.

Se reutiliza íntegro el protocolo NAV134: cruce observable -5%, ida/vuelta 3 VL en efectivo, 20 VL destino, 10 pb por tramo, costes estrés 5/20 y 8/30, selección causal con viajes cerrados previos. Se comparan separadamente (a) ocho clases, (b) siete en idénticas fechas para aislar el efecto universo y (c) siete en el histórico común más largo. No comparar cifras acumuladas de ventanas diferentes entre sí.

| Cohorte | Periodo | VL comunes | Cruces / prueba | Mantener | Política | Delta | DD mantener / política | Rotaciones cerradas |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 8 | 2020-06-09 → 2026-12-24 | 1.689 | 8 / 4 | +142,22% | +140,06% | −2,16 pp | −20,30% / −20,30% | 1 |
| 7, mismas etiquetas | 2020-06-09 → 2026-12-24 | 1.689 | 8 / 4 | +142,22% | +142,02% | −0,20 pp | −20,30% / −20,30% | 1 |
| 7, extendida | 2014-11-18 → 2026-12-24 | 3.121 | 14 / 10 | +288,65% | +288,65% | 0,00 pp | −33,76% / −33,76% | 0 |

Se recuperan 1.432 etiquetas anteriores, incluido primer cruce de febrero de 2020. Trece viajes hipotéticos completos en el histórico largo; diez cruces de prueba con al menos tres anteriores, ninguno habilitó rotación conforme a la regla. Por tanto no es una política eficaz: simplemente se abstuvo. Igualó mantener también en estrés, sin probar ventaja. La exclusión de ESG EM en las mismas fechas cambia la única decisión del 20/10/2023 a EM tradicional y reduce la pérdida, pero no reduce DD. El universo sigue siendo retrospectivo, sin fecha de disponibilidad ni ejecución real verificada.

## ¿Y si se cambiase siempre a un destino fijo?
Histórico largo, base, 13 giros completos y uno abierto. Mantener +288,65%, DD −33,76%. Todos los siete contrafactuales fijos terminaron por debajo, aunque algunos amortiguaron la máxima caída.

| Destino | Retorno acumulado | Diferencia vs mantener | DD máxima |
|---|---:|---:|---:|
| Japón | +233,05% | −55,60 pp | −23,58% |
| Europa | +231,95% | −56,71 pp | −31,30% |
| Eurozona | +235,99% | −52,67 pp | −34,28% |
| Emergentes | +254,62% | −34,04 pp | −28,81% |
| USA500 | +255,84% | −32,81 pp | −30,86% |
| Salir y volver Global | +248,16% | −40,49 pp | −30,85% |
| ESG World | +255,11% | −33,54 pp | −30,84% |

Ejemplo: Japón amortigua ~10,18 pp de caída máxima, pero renuncia a 55,60 pp de rentabilidad acumulada en ese periodo; eso no demuestra que compense ni que fuera el destino a elegir de forma causal. La política no recibió información del futuro para seleccionar fondos; aun así los parámetros y universo no constituyen una prueba de admisión con holdout independiente. No se toca el motor ni se emiten órdenes.

## Estado de publicación
Comprobación de endpoints públicos existentes realizada el 29/12/2026 a las 12:31 UTC en ambos hosts. HTTP 200 y build-identity con fecha 28/12/2026 11:05 UTC, fuente de build no verificada; el bundle servido no contiene los marcadores NAV133/NAV134. No se ha sincronizado/publicado el proyecto por esta comprobación. El nuevo panel está en main, no debe confundirse con despliegue.

Validación: 18 pruebas específicas de exclusión por cobertura, fechas, igualdad con entrada filtrada manualmente y ausencia de Global, 227+257 comprobaciones independientes Fraction de las dos cohortes reales, NAV134 byte-equivalente en resultado al retirar únicamente el nuevo campo. Los NAV brutos se conservan en archivo privado.
54+54 comprobaciones Chromium en el panel final, incluyendo los destinos fijos en el histórico largo, cambio de escenarios, separación de estados e invalidación por fichero incorrecto; capturas revisadas. Regresiones Core Oracle, TypeScript y compilación correctas.
