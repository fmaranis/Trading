# NAV76 — Asimetría del calendario previsto de un traspaso entre core
28/12/2026. **Escenarios hipotéticos de calendario; no estimación contractual, ejecución, señal ni política.** Base NAV75, calendario exacto NAV52 revisión 17/12/2026, ocho ISIN EUR Acc (España R documental; no operabilidad acreditada), 260 solicitudes hipotéticas lunes–viernes de 04/01/2027 a 31/12/2027. Se conservan 2/8 series históricas exactas y cero nuevas observaciones. No se repite el cálculo de intervalos comunes de NAV52: aquí se distingue **origen y destino** de cada ruta direccional.

## Razón operativa
La [guía operativa de Vanguard](https://fund-docs.vanguard.com/dealing-information-irish-domiciled.pdf) separa petición del intermediario (T o T−1 por fondo) y liquidación ordinaria T+2. No es el contrato de MiInvestor. La [CNMV](https://api.cnmv.es/DocPortal/Publicaciones/Fichas/TraspasosEntreFondosDeInversion.pdf) distingue la solicitud, comprobación/traslado y la transferencia del capital e información fiscal, con plazos generales hasta 5/8 días hábiles según instituciones; no son días fuera del mercado. [MyInvestor](https://myinvestor.es/inversion/fondos-inversion/?from_app=true) advierte de exposición interrumpida durante el proceso y variación por gestoras, festivos y horarios de corte. El VL exacto es desconocido al lanzar la orden ([CNMV](https://www.cnmv.es/Portal/inversor/Fondos-Como-Invertir?lang=es)). No se acreditaron horarios, fecha de abono, calendario bancario, aceptación, demoras, mínimos o fiscalidad individual. La misma gestora no garantiza traspaso simultáneo.

## Escenarios transparentes, sin precios
- Elegir una solicitud hipotética en cada lunes–viernes (incluidos festivos); se supone aceptada en el primer día de contratación previsto del origen no anterior a la solicitud. Para T−1 se añade el siguiente día de contratación previsto de ese fondo; T usa el mismo. Es un supuesto favorable, no una regla del broker.
- Después de la fecha de VL de salida, usar dos **lunes–viernes**, ignorando festivos bancarios, como proxy de fondos disponibles. La liquidación T+2 real usa días hábiles del contrato, no esta aproximación.
- A: permitir instrucción destino en la fecha proxy de disponibilidad, si fuese antes del corte. B: retrasarla un lunes–viernes adicional. Buscar el siguiente día previsto abierto del destino; para T−1, añadir su siguiente día de contratación previsto. No imponer fecha real de entrada ni afirmar que el destino acepte el dinero el mismo día.
- Distinguir días naturales entre solicitud y entrada de días naturales entre valoraciones de salida y entrada (proxy de tiempo fuera de mercado). Censurar cuando el calendario termina; no extender a enero 2028 ni descartar censurados del denominador.
- 56 direcciones × 260 días × 2 escenarios = 29.120 filas, no observaciones independientes de rendimiento. Sin VL ni rentabilidad, fiscalidad, cambios de cartera o ranking de fondos. Se usan calendarios ya retenidos, no se reobtuvo el PDF de 2027 (la indexación pública actual muestra revisión 2026 también).

## Resultados
| Escenario | Completas / censuradas | Fuera: mín./med./máx. días naturales | Solicitud→entrada: mín./med./máx. | Fuera: mín./med./máx. lunes–viernes |
|---|---:|---|---|---|
| A: proxy 2 lunes–viernes, sin demora adicional | 14.257 / 303 | 2 / 4 / 9 | 2 / 5 / 12 | 2 / 3 / 7 |
| B: +1 lunes–viernes | 14.217 / 343 | 3 / 5 / 11 | 3 / 6 / 13 | 3 / 4 / 8 |

| Dirección de las dos clases con serie exacta | Escenario | Completas / censuradas | Fuera (nat., mín./med./máx.) | Solicitud→entrada (nat.) |
|---|---|---:|---|---|
| Global IE00B03HD191 → ESG desarrollado IE00B5456744 | A | 254 / 6 | 3 / 5 / 8 | 3 / 5 / 8 |
| ESG → Global | A | 257 / 3 | 2 / 2 / 6 | 3 / 5 / 8 |
| Global → ESG | B | 254 / 6 | 4 / 6 / 11 | 4 / 6 / 11 |
| ESG → Global | B | 253 / 7 | 3 / 5 / 7 | 4 / 6 / 10 |

Ejemplo hipotético de calendario, no orden: solicitud Global→ESG 17/12/2027, salida 17/12, dos lunes–viernes hasta proxy 21/12, más un día al 22/12; el siguiente día de contratación ESG después del 22 es 28/12 (cierres). Once días naturales entre valoraciones. En sentido contrario, caso 22/03/2027 escenario B: petición 22/03, salida 23/03 por T−1, proxy de fondos 25/03, petición destino 26/03, entrada Global 30/03, siete días naturales entre valoraciones. El tiempo no es necesariamente simétrico y el coste de perder un rebote no es fijo.

La conclusión útil es que una simulación con solo un número constante de etiquetas comunes no representa precisamente la mecánica calendario origen/destino. Mantener el oráculo retrospectivo y el camino limitado separados. Cuando existan evidencia fiable de publicación, aceptación y fechas valor del broker, modelar con datos observables; hasta entonces sólo sensibilidad descrita, no cambiar políticas, promover ninguna ruta ni convertir estos casos en proyección de ganancias o garantía de plazo.

Verificación independiente: calendario NAV52 leído del código existente, dos métodos (búsqueda binaria y enumeración) para valoración y proxy, preservación de cierres, orden cronológico y monotonicidad del escenario extra; 173.542 comprobaciones efectivamente ejecutadas, repetición byte a byte; resultado íntegro SHA256 db78f6990914616758e569ba111a52953d08704cf95ecf5486d9040417dde340. No integración del simulador, motor, avisos, datos privados, sellos, despliegue o ejecución real.
