# NAV154 — Salud notificada frente a decisión estructural

Base `1ab24ba96273520981d6880b8d3f8fee791147d0`. GitHub cierre rápido run 52618669329 SUCCESS. No se consultó cartera real ni se envió aviso. Todos los ejemplos son SINTÉTICOS, sin órdenes ni resultados históricos.

## Hallazgo reproducible
`runPortfolioManagementAlerts` evalúa salud con contexto privado y `applyStrategicCoreAlertProtection` (STRATEGIC_CORE_HOLD_V1); no ejecuta `evaluatePortfolioDecision` ni el plan de ejecución de Inicio. La capa de salud sustituye un EXIT/REDUCE de un core estratégico por WATCH. En cambio, la política canónica CORE_ARCHITECTURE_V1 decide mediante DYNAMIC_CORE_SELECTOR_V1: mantiene el core ante una venta meramente táctica, y permite transferencia estructural bajo sus reglas existentes. El aviso actual describe salud, no necesariamente la decisión de cartera. Los avisos ya declaran que no son órdenes; ello no acredita paridad con Inicio.

Prueba en `tests/dynamicCoreSelectorV1.unit.ts` con las barras y escenarios sintéticos existentes, misma identidad EUNL de ejemplo y señal de salud EXIT inyectada. Se ejecutan las funciones reales `applyCoreArchitectureV1`, `applyStrategicCoreAlertProtection`, `planManagementEvents`, `portfolioDailyRows` y formateador Telegram (sólo texto local):

| Escenario | Salud notificada | Capa canónica | Destino |
|---|---|---|---|
| Core sano, señal táctica | WATCH | HOLD | ninguno |
| Core deteriorado sigue siendo el mejor | WATCH | HOLD | ninguno |
| Core deteriorado y sustituto disponible | WATCH | EXIT estructural | FUND_VANGUARD_GLOBAL |

No se prueba que estos resultados ocurran en la cartera de Fer. Se aísla la capa estructural, no se ejecuta en esta prueba todo el pipeline de planificación, fiscalidad, broker o ejecución. No convertir WATCH directamente en EXIT, ni deducir importe o destino del texto del aviso. La política canónica y los guards permanecen intactos.

## Siguiente trabajo
Antes de cualquier aviso de decisión, reproducir de extremo a extremo con fixture coherente la entrada canónica, contexto de cartera, horizonte/riesgo, nivel de evidencia, efectivo, valoración y plan ejecutable, comparando idéntica información en ambas superficies. Inventariar qué datos privados faltan en el servidor (no inventar defaults). Distinguir diagnóstico de salud, decisión estructural y plan bloqueado; fecha e identidad de cada uno, sin exponer datos de cartera en el canal público. Si no puede acreditarse el contexto completo, indicar explícitamente que sólo se informa de salud y que Inicio debe consultarse; no generar señal operativa sustitutiva. No introducir segunda política, no modificar motor ni umbrales, no activar rotaciones experimentales, no enviar pruebas por Telegram. NAV153 confirmó la diferencia de fallback de efectivo cuando falta el ajuste privado; se conserva tal cual hasta resolver el contexto completo.
