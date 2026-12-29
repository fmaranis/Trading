# NAV152 — ¿Queda una muestra independiente para validar la amortiguación?

**No hay una muestra admisible demostrada a fecha de 29/12/2026.** No se ejecutó otra simulación ni se abrieron datos de mercado nuevos. Esto no es un resultado económico adicional ni evidencia contra toda posible rotación; impide convertir la hipótesis NAV134–137 en una regla del motor.

## Cobertura y separación de protocolos

| Muestra exacta conocida | Fechas | Estado |
|---|---|---|
| Ocho clases EUR Acc (NAV82–134) | 09/06/2020–24/12/2026 | 1.689 etiquetas comunes, consumida |
| Siete clases, extensión por cobertura (NAV135–137) | 18/11/2014–24/12/2026 | 3.121 etiquetas comunes, consumida |
| Replay completo motor/core (NAV139–151) | 01/01/2021–30/12/2022 | Consumido, incluido en ambas ventanas anteriores |
| Phase 5, F4 R3, profitability histórico | 2001–2014, según registro exacto | Consumidos por otros estudios o reservados; no son cobertura demostrada del universo actual |
| Forward Risk R3 | 07/12/2026–16/06/2027 | Protocolo separado; fechas de observación, no fecha final de maduración |
| NAV22 | 04/01/2027–31/12/2027 | Siete clases de NAV22, captura prospectiva congelada, no reasignar |
| NAV143 | 04/01/2027–30/06/2027 y 01/07/2027–31/12/2027 | Efectivo residual, hipótesis distinta; continua bloqueada |

El registro histórico Core Outperformance delimita también ventanas ya consumidas y estudios futuros de acciones. No se presupone que cualquier intervalo no citado sea independiente. NAV22 tiene universo distinto, un diario de génesis documentado vacío y un protocolo propio. No se puede presentar su resultado como prueba de NAV134 sin diseño independiente. Otros estudios future-forward mantienen su información sellada; sólo se consultaron fechas/protocolos, no outcomes ni estados de observación de mercado. Los históricos NAV82 y NAV135 se citan por metadatos de cobertura, no se reabrieron ficheros privados.

En particular, no hay una subventana común de los ocho fondos que no haya participado en la investigación retrospectiva. Quitar el año 2022 o separar ahora 2023–2026 no restaura independencia. El tramo anterior a junio de 2020 con siete clases se consumió igualmente en NAV135; años previos a noviembre de 2014 no tienen cobertura común acreditada. Tras 24/12/2026 no se ha documentado un intervalo completo elegible. No se rellenan días ni se sustituyen ETFs por fondos.

## Obstáculo de operativa, aun con más histórico

Se verifica byte a byte la matriz NAV91 (foto documental 28/12/2026, no consulta en vivo): 8/8 clases con históricos, 0/8 con hora de primera observación, valoración y publicación acreditadas; 0/8 con corte de suscripción y reembolso exactos, elegibilidad individual, traspaso, aceptación, liquidación efectiva o permiso de captura recurrente acreditados. Son 80 campos desconocidos en la matriz; no significan indisponibilidad de esos fondos. No se añaden autorizaciones ni se conecta a la cuenta. NAV122 comprueba condiciones necesarias de un recibo, no autentica por sí mismo la fuente o el reloj. Los costes y demoras 3/5/8 VL y 10/20/30 pb de NAV134 son hipótesis, no condiciones reales del intermediario.

## Conclusión y condición para reabrir

Se mantiene **NO ADMITIR rotación defensiva** (NAV134–137): en las muestras examinadas la regla temporal no demostró reducir caída máxima y superar a mantener Global; el histórico ampliado se abstuvo. Esto no ordena cambios en las inversiones reales. El siguiente ensayo requeriría fijar fechas, universo exacto y operativa antes de nuevas observaciones efectivas, registrar disponibilidad PIT, cortes, liquidaciones, costes, fiscalidad y exposición por tramo con captura autorizada. Mantener el benchmark IE00B03HD191; no retocar la regla causal NAV134 para rescatar el histórico. Requerir al menos diez cruces de prueba completos con tres viajes previos cerrados estrictamente antes de cada decisión; evaluar capital neto vs Global, drawdown, tiempo sin exposición, operaciones/esfuerzo y robustez bajo las demoras predeclaradas. Si no alcanza cobertura o presenta deterioro, no proponer promoción; incluso un resultado favorable exigiría confirmación y autorización separadas. No se fijan nuevas ventanas por ahora ni se pisan las de NAV22, F6 o NAV143.

Inventario reproducible: `python3 scripts/research/core_rotation_sample_inventory_nav152_verify.py`, 129 comprobaciones de huellas, calendarios, solapes y campos documentales. No lee VL brutos ni outcomes sellados. Hash de inventario ab2af8bd33b6f87efc7b90ccbdb6417db889f04411c36ac32d55cafaec231474. CI anterior NAV151 verificada: Producto - cierre rápido (código), run 52608651400, SUCCESS. Sin cambios de motor, estrategia, precios, avisos, UI ni compilación; no se repite build por cambios sólo documentales y de verificador aislado.
