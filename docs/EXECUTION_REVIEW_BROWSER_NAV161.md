# NAV161 — Reconciliación fiscal + financiación de compras: validación combinada

**Estado: candidato aislado; política y web productivas sin modificar.** Base main b7d37a923b6fa0afab4f3972f7d95b202ce48ea9 (NAV160, sólo documentación; 0 workflows push). Se aplicaron los parches NAV159 y NAV160 exactos de main, con una única resolución de conflicto de contexto en CI: conservar las dos nuevas pruebas consecutivas. El parche conjunto `docs/research/EXECUTION_REVIEW_COMBINED_NAV161.patch` (SHA256 da1a505770a1bda7eeeed5ac7eaa1480cfc2f217e3fdd677730651d7aafc6bfa) se aplicó de nuevo sobre una copia limpia de la misma base y los siete archivos resultantes coincidieron byte por byte.

## Interfaz realmente ejecutada
Chromium, 1280×900 y 390×900. Se montó el **MarketUtilityDashboard** real con **CurrentOpportunityAlertsPanel**, **RealPurchaseRegistrationPanel** y el resto de sus componentes; mismo PortfolioCandidateGate, InvestmentDecisionEngine, evaluador, constructor del plan y controles fiscal/broker reales. Mediciones, carteras, estado sanitario REDUCE/EXIT y precios son exclusivamente ficticios y reproducen los casos NAV160. No se monta el padre InteractiveInvestmentDecisionCenter, ni se verifica aquí la entrega de datos financieros/alertas reales. Comparación A/B del dashboard original y candidato con ambos usando el FIFO NAV159 corregido, por tanto aísla el efecto de revisar financiación. Todos los accesos externos interceptados; dos llamadas internas de consulta de alertas (/api/alerts/status y /api/alerts/account/public-config) interceptadas en memoria, no cursadas. No se registró una compra ni se accedió a la cartera real. La liquidación de prueba usa el servicio puro sobre copia ficticia, no un registro externo.

| Caso | Importe teórico | Compra visible original | Compra visible candidato |
|---|---:|---:|---:|
| REDUCE, coste FIFO desconocido | 4000 | 4000 | 0, REVIEW |
| REDUCE con caja 2000 y etapa 500 | 5975 | 5975 | 0, REVIEW |
| REDUCE con FIFO válido, todavía no liquidado | 4000 | 4000 | 0, REVIEW |
| Tras liquidación ficticia: caja neta 3995,20 | 3595,44 | 3595,44 | 3595,44 |
| Dos orígenes REDUCE/EXIT | 7400 | 7400 | 0, REVIEW |
| EXIT estructural ordinario sin liquidar | 3000 | 3000 | 0, REVIEW |
| Traspaso directo 3000 + caja independiente | 4750 | 1750 + traspaso | 1750 + traspaso |
| Destino no disponible en broker | 4550 | 0 | 0 |
| Aportación independiente 2000 | 1900 | 1900 | 1900 |

36 observaciones (9 estados × 2 tamaños × A/B) y cuatro observaciones adicionales al cambiar de compra financiada a REVIEW y volver. En todos los casos bloqueados no aparece el formulario de compra; el importe teórico permanece y el motivo se despliega en «Movimientos del motor que no son orden ejecutable hoy». En ambos tamaños el checkbox de confirmación de una compra anterior no se conserva tras desaparecer/reaparecer su línea. Sin errores JS ni peticiones externas reales. Primera prueba detectó dos llamadas internas interceptadas; no se confundieron con tráfico real, se verificaron explícitamente en la prueba final. Resultado SHA256 524b7b0aa41a828b71418b443112452434f75d9e8098b71c8cc10f95d9b5b586.

15 comprobaciones directas adicionales del revisor con dos líneas distintas, incluyendo saldo de 1000 después de reserva, comisión, déficit acumulado, línea descartada que no consume efectivo y comisión inválida; no son escenarios generados por motor. Resultado c8fdc85bb829befcac3d9ec7f2bbec1acfc3da96f1945b27119c56461c075bc4.

73 comprobaciones FIFO y 51 financiación coinciden **exactamente** con los resultados aislados NAV159 y NAV160 (00cd565c6f2ba8c927dce93c68ad453d12f61133a3e6fac255ccfcc1de9c3ae5 y e58d0b34bfbced8bfb1cd4b40b88806e30845e8e8cc46012efff70463814726f). 12 suites focales (fiscalidad, ejecución, rotación, salud, plan, broker, registros, arquitectura y replay) + tsc y build: exit 0. No se ha activado NAV156 ni cambiado la estrategia de selección, importes, estimación fiscal, operaciones reales o publicación.

Siguiente: revisar candidato conjunto con el padre real y la persistencia de recibos: cambios de cartera/saldo, incluidas recepciones fuera de orden; distinguir EXIT estructural de competencia fiscal. Cualquier activación debe conservar este perímetro y las dos pruebas en CI. No usar la señal como autorización de operación.
