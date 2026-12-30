# Trading — Estado Canónico del Proyecto

> Repositorio canónico: `fmaranis/Trading/main`.
>
> Al retomar trabajo técnico: comprobar primero el HEAD real de `main`, leer este archivo y después `docs/APP_FLOW_AND_ROADMAP.md`. Si un chat antiguo contradice el repositorio actual, manda el repositorio.

Histórico técnico detallado anterior a Fase 6:

- `docs/PROJECT_STATE_FULL_HISTORY_THROUGH_2026-09-15_PRE_PHASE6.md`.

Documentos normativos principales:

- `PROJECT_SKILLS_POLICY.md`;
- `docs/APP_FLOW_AND_ROADMAP.md`;
- `docs/CORE_DYNAMIC_MARKET_SELECTION_ARCHITECTURE.md`;
- `docs/ECONOMIC_VALIDATION_PROTOCOL_V1.md`;
- `docs/DECISIONS.md`.

---

# 1. REGLAS OPERATIVAS QUE NO SE PUEDEN ROMPER

- Rama canónica: `main`.
- Arquitectura productiva: `CORE_ARCHITECTURE_V1`.
- Cadena conceptual única: `AssetUniverseScanner -> PortfolioCandidateGate -> InvestmentDecisionEngine -> PortfolioDecisionEngine/evaluatePortfolioDecision -> ejecución y seguimiento`.
- Allocation/opportunity productivo: `LEGACY` hasta evidencia fresh suficiente y promoción explícita.
- `CORE_ELIGIBILITY_V2`: shadow.
- Forward Risk: sin autoridad productiva mientras Fase 6 siga en investigación.
- No crear motores, replays o recomendaciones paralelas si una capacidad cabe en la arquitectura existente.
- Replays y validaciones largas: motor local/backend de la app, nunca GitHub Actions.
- Guards/unit tests/TypeScript antes de cualquier cálculo largo.
- Procedencia explícita `REAL / STATIC_REFERENCE / SYNTHETIC`; cero fallback sintético silencioso.
- Yahoo current/live no reconstruye retrospectivamente un universo histórico.
- Replay causal, sin lookahead; ejecución posterior a señal / `NEXT_OPEN` cuando corresponda.
- Frecuencia DAILY/WEEKLY/MONTHLY/QUARTERLY no crea dinero.
- `stagedCapitalPlan` es capital disponible, no aportación periódica.
- Aportaciones/retiradas: `externalCashFlows` explícitos y fechados.
- Cash histórico BCE y fiscalidad permanecen causales e independientes de benchmarks.
- Separar siempre calidad de señal de calidad de política económica.
- No retunear thresholds, coeficientes, esperas, confirmaciones o sizing tras observar la misma muestra.
- Una muestra usada para diseñar o interpretar una política queda consumida para promoción.
- PASS inicial no promociona producción: exige confirmación independiente.
- FAIL de política no invalida automáticamente la señal predictiva.
- V9/V10/V11 permanecen retiradas en sus formas probadas.
- No crear V12/V13 como ajuste retrospectivo de V8-V11.
- Tras cambios relevantes actualizar este archivo.

---

# 2. RUTA VIGENTE

```text
FASE 0  MAPA MAESTRO / ESTADO CANÓNICO       DONE
FASE 1  BASE PRODUCTIVA V1                    DONE salvo bug/regresión reproducible
FASE 2  USUARIOS / SEGURIDAD / AUTONOMÍA      DONE · 2A PASS · 2B PASS RUNTIME
FASE 3  PROTOCOLO ECONÓMICO FINAL             DONE / FROZEN
FASE 4  REENTRADA TRAS SALIDA ERRÓNEA         CLOSED · R2/R3 CONSUMED · INCONCLUSIVE REACH
FASE 5  PROTECCIÓN DE GRANDES GANADORES       CLOSED · FIRST BLIND PASS · CONFIRMATION FAIL · NO PROMOTION
FASE 6  FORWARD RISK V8 COMO CONTEXTO         V1 CONSUMED TECHNICAL FAIL · R2 OPENED/COLLECTING · 0 OBS
FASE 7  QUALITY FUTURE FORWARD                WAITING/COLLECTING en paralelo
FASE 8  UNIVERSO HISTÓRICO POINT-IN-TIME      STRUCTURAL CLOSED · REAL MASTER POPULATION PENDING
FASE 9  AUDITORÍA END-TO-END / CIERRE V1      CLOSED · TECHNICAL_V1_PRECLOSE_PASS
FASE 10 EXPANSIONES V2                         DEFERRED
```

Carriles:

- producto/operación: F0 -> F1 -> F2 -> F9;
- evidencia económica: F3 -> F4 -> F5 -> F6 -> F9;
- prospectivo por calendario: F7;
- datos históricos: F8 -> F9;
- V2: F10 sólo después del cierre V1.

---

# 3. PRODUCTO Y ARQUITECTURA — ESTADO CERRADO

Cadena productiva:

```text
mercado actual REAL
-> AssetUniverseScanner
-> Top64 dinámico
-> PortfolioCandidateGate
-> InvestmentDecisionEngine
-> PortfolioDecisionEngine / evaluatePortfolioDecision
-> CORE_GATE_V1
-> CORE_ARCHITECTURE_V1
-> buildPortfolioExecutionPlan
-> applyTaxAwareExecutionOverlay
-> COMPRAR / VENDER / TRASPASAR / REVIEW / NO HACER NADA
-> ejecución manual
-> registro y seguimiento
```

Estado durable:

- discovery current/live dinámico: PASS / archived;
- Top64 no es whitelist fija;
- acciones individuales current/live no comparten un bucket artificial de dos slots;
- replay histórico integrado y causal;
- cash BCE histórico + fiscalidad integrados;
- usuarios privados/Firebase/ADMIN: Fase 2A PASS;
- backend de alertas sin `PortfolioRotationReviewEngine` paralelo: Fase 2B PASS runtime;
- `rotationStatus:null` se conserva por compatibilidad;
- quick product closure: 34/34 invariantes PASS en última ejecución reportada;
- producción continúa `LEGACY`.

---

# 4. FASE 4 — CERRADA

`EXIT_PROCEEDS_CUSTODY_V1` permanece research-only.

R2 y R3 están consumidas. R3 alcanzó datos/core válidos pero obtuvo:

- scanner 66/66;
- seis cohortes válidas;
- `uniqueExitReservations = 0`;
- `uniqueReentries = 0`;
- `INCONCLUSIVE_INSUFFICIENT_REENTRY_REACH`.

No crear R4 para forzar eventos ni retunear con R2/R3.

Documento final:

- `docs/phase4_reentry_cash_custody_v1_final_outcome.md`.

---

# 5. FASE 5 — CERRADA / NO PROMOTION

Política probada:

`TREND_PROTECTION_V2_WINNER_ONLY`.

Parámetros exactos congelados y ya consumidos:

- MFE 8%;
- giveback 6 pp;
- strong giveback 8 pp;
- streak 3;
- worsening 2 pp;
- una reducción 25% por episodio;
- reclaim antes de nueva reducción;
- loser branch neutralizada.

Primer blind 2001–2003:

- PASS candidate for confirmation;
- 18 reducciones;
- reach 6/6;
- 4/6 cohortes positivas;
- mediana +118,46 EUR;
- agregado +736,47 EUR.

Confirmación temporal 2005-01-10 -> 2007-12-31:

- `PHASE5_CONFIRMATION_OPENED_CONSUMED`;
- `CONFIRMATION_FAIL_NO_PROMOTION`;
- 63 reducciones;
- reach 6/6;
- sólo 2/6 cohortes positivas;
- mediana terminal aprox. -264,69 EUR;
- agregado aprox. -2.653,41 EUR;
- mediana de max drawdown mejoró aprox. -4,42 pp;
- peor delta individual aprox. -1.853 EUR, peor que el guardrail -650 EUR.

Interpretación obligatoria:

- la protección tuvo reach real y redujo drawdown en mediana;
- no generalizó como mejora de riqueza terminal;
- la policy exacta queda retirada para promoción;
- no retunear 8%, 6/8 pp, streak 3, worsening 2 pp ni 25%;
- no crear V3 paramétrica sobre estas muestras;
- producción sigue `LEGACY`.

Los jobs de Fase 5 están archivados/read-only y no deben relanzarse.

---

# 6. FASE 6 — FORWARD RISK V8 COMO CONTEXTO

## 6.1 Principio retenido

V8 sí mostró capacidad útil para anticipar futuras caídas. Los FAIL económicos de V8/V9/V10/V11 significan que fallaron las traducciones económicas ensayadas, no que desaparezca el contenido predictivo de V8.

Stage A pregunta sólo por información predictiva incremental dentro del contexto canónico de candidatos. Todavía no existe policy económica Stage B.

`FORWARD_RISK_CONTEXT_V1`:

- `contextScorePct = max(V5 vulnerabilityScorePct, V7 signalScorePct)`;
- contexto alto `>=80`;
- ambas ramas obligatorias;
- missing/invalid cualquiera de las dos => `UNAVAILABLE`;
- no cambia eligibility, ranking, sizing, holdings ni órdenes;
- no ON/OFF diario productivo;
- producción `LEGACY`.

## 6.2 Stage A — muestra future-forward congelada

Documento:

- `docs/phase6_forward_risk_context_stage_a_preregistration.md`.

Ventana:

- `2026-09-16 -> 2027-03-31`;
- warm-up desde `2022-01-03`;
- DAILY;
- exactos 10 activos: `EUNL, SXR8, EXSA, IS3N, IUSN, QDVE, VVSM, XDWH, EXH1, ISPA`;
- mínimo 8 activos válidos;
- `currentOpenDiscovery=false`;
- REAL-only.

Outcome congelado:

- referencia `NEXT_OPEN_AFTER_INFORMATION_DATE`;
- horizonte 63 sesiones;
- max peak-to-trough drawdown dentro de 63 sesiones;
- downside material >=5%;
- outcomes no se leen durante collection;
- veredicto final sólo cuando madure toda la ventana congelada.

Reach congelado:

- >=200 observaciones ELIGIBLE evaluables;
- >=30 high-risk ELIGIBLE;
- >=100 normal-risk ELIGIBLE;
- >=4 activos con high-risk;
- >=6 semanas naturales con high-risk;
- un solo activo <=35% del high-risk reach.

Gates predictivos congelados:

- lift absoluto de tasa de downside >=10 pp;
- risk ratio >=1,5;
- lift de severidad mediana >=1 pp.

## 6.3 Refreeze operativo pre-open de continuidad

El 2026-09-16, todavía antes de abrir Stage A, se sustituyó la exigencia impracticable de tener la app activa cada sesión por una regla operativa causal congelada:

`DETERMINISTIC_POST_FREEZE_CAUSAL_CATCH_UP`.

Esto **no modifica** muestra, fechas, activos, V8, threshold, outcome, reach ni gates.

Reglas:

- cero backfill anterior a 2026-09-16;
- todas las sesiones completadas desde el inicio se registran exactamente una vez;
- sesiones faltantes se reconstruyen en orden, empezando por la más antigua;
- no se seleccionan/omiten fechas según outcomes;
- cada candidate prefix termina exactamente en `informationDate`;
- V5/V7 sólo usan información <= `informationDate`;
- una sesión sucesora de EUNL sólo certifica que la anterior cerró y no entra en la señal/gate de esa fecha;
- máximo 5 fechas pendientes por ejecución es batching, no selección;
- datos/provider failure quedan pendientes para catch-up causal, nunca sintético.

## 6.4 Collector/evaluator/state — Stage A ABIERTA / COLLECTING

Archivos críticos:

- `src/investment/decision/phase6ForwardRiskContextStageAProtocol.ts`;
- `src/investment/decision/phase6ForwardRiskContextStageAEvaluator.ts`;
- `scripts/phase6ForwardRiskContextStageAProspectiveProtocol.ts`;
- `scripts/phase6ForwardRiskContextStageAStateStore.ts`;
- `scripts/phase6ForwardRiskContextStageACollectorLive.ts`.

Persistencia durable prevista:

`replay-results/validation-runs/phase6-forward-risk-context-stage-a-state.json`.

Semántica pre-open:

- el estado durable `OPENED_COLLECTING` debe escribirse **antes de la primera llamada de mercado**;
- si luego falla un proveedor, la muestra ya consta correctamente como abierta/consumida;
- observaciones encadenadas por SHA-256;
- copia `.runtime` no autoritativa;
- collector no importa el evaluator de outcomes y reporta `outcomeAccessed:false`;
- evaluator está separado y no tiene autoridad productiva;
- el mismo job de Fase 6 exige `GITHUB_REPLAY_SYNC_TOKEN` y ejecuta todos los guards + TypeScript antes del collector.

## 6.5 Seal pre-open y activación

Seal:

`validation-runs/preregistration/phase6-forward-risk-context-stage-a-seal.json`.

Guard:

`tests/phase6ForwardRiskContextStageASeal.unit.ts`.

El seal fija 20 archivos críticos por Git blob SHA-1 y registra:

- `sampleOpened=false`;
- `marketOutcomesOpened=false`;
- producción `LEGACY`;
- no policy económica;
- sample/gates/continuity exactos;
- reseal técnico pre-open del fix TypeScript sin cambio metodológico;
- activación pre-open del collector sólo después del readiness estático PASS.

El guard verifica además:

- fingerprints;
- durable OPENED marker antes de mercado;
- causal cutoff por `informationDate`;
- collector sin acceso a outcomes;
- `currentOpenDiscovery=false`;
- hash chain / inmutabilidad;
- evaluator puro;
- collector cableado sólo detrás de token durable, guards y TypeScript;
- collector posterior al paso TypeScript;
- ningún evaluator de outcomes conectado al job live.

## 6.6 Estado exacto ahora

**Stage A V1: CONSUMED / INVALID FOR PROMOTION DUE TECHNICAL SIGNAL-MATERIALIZATION FAILURE / OUTCOMES NOT OPENED.**

V1 durable se conserva intacta:

- `openedAt = 2026-09-17T16:52:49.017Z`;
- 20 observaciones correspondientes a 2026-09-16 y 2026-09-17;
- las 20 quedaron con `contextStatus=UNAVAILABLE` por incompatibilidad entre el corte del collector y la necesidad de V5/V7/V4 de una sesión sucesora para materializar `executionDate`;
- no se reescriben ni se borran;
- no se han leído outcomes de 63 sesiones;
- V1 no puede promover nada.

### Stage A R2 — preregistro fresh congelado

R2 se congeló el 2026-09-20 y fue abierta de forma durable el mismo día, antes de cualquier observación elegible:

- versión: `PHASE6_FORWARD_RISK_CONTEXT_STAGE_A_R2_V1`;
- inicio fresh: `2026-09-21`;
- fin: `2027-03-31`;
- mismos 10 activos que V1;
- mismo `FORWARD_RISK_CONTEXT_V1`;
- mismo threshold alto `80`;
- ambas ramas V5/V7 obligatorias;
- mismo outcome `NEXT_OPEN` + max drawdown a 63 sesiones + umbral 5%;
- mismos reach gates y predictive gates;
- producción `LEGACY`;
- sin policy económica.

La única corrección técnica congelada es:

`REAL_SUCCESSOR_SESSION_MAY_BE_PRESENT_ONLY_TO_MATERIALIZE_EXECUTION_DATE`.

Semántica exacta:

- la sesión sucesora REAL sólo permite que las implementaciones históricas sin modificar de V5/V7/V4 emitan el punto de la `informationDate` previa y su `executionDate`;
- macro, opciones y diagnóstico se cortan en `informationDate`;
- el `PortfolioCandidateGate` se calcula con prefix terminado en `informationDate`;
- la sesión sucesora no puede modificar componentes, score, eligibility, ranking, sizing ni outcome;
- si V5 o V7 no materializan el punto exacto, R2 falla cerrado y no registra una observación degradada silenciosamente;
- no hay fallback sintético.

Archivos nuevos R2:

- `src/investment/decision/phase6ForwardRiskContextStageAR2Protocol.ts`;
- `scripts/phase6ForwardRiskContextStageAR2ProspectiveProtocol.ts`;
- `scripts/phase6ForwardRiskContextStageAR2StateStore.ts`;
- `scripts/phase6ForwardRiskContextStageAR2CollectorLive.ts`;
- `tests/phase6ForwardRiskContextStageAR2.unit.ts`.

Tras PASS completo de seal/readiness, el collector R2 quedó **activado detrás de token durable, guards y TypeScript**, sin modificar ninguno de los 18 archivos metodológicos sellados. El readiness post-seal se ajustó para validar precisamente ese estado activado; el fallo `R2_COLLECTOR_WIRED_BEFORE_SEAL` fue un falso negativo del guard antiguo y ocurrió antes de cualquier acceso de mercado. El job vigente es ahora:

`Fase 6 · Forward Risk V8 como contexto · R2 collector`

y exige `GITHUB_REPLAY_SYNC_TOKEN`. El orden es: seal R2 -> readiness R2 -> arquitectura -> CandidateGate -> paridad -> superficie -> TypeScript -> collector REAL R2. El collector persiste `OPENED_COLLECTING` antes del primer acceso a mercado y no conecta el evaluator de outcomes.

### Seal pre-open R2

Seal:

`validation-runs/preregistration/phase6-forward-risk-context-stage-a-r2-seal.json`

Guard:

`tests/phase6ForwardRiskContextStageAR2Seal.unit.ts`

El seal fija 18 archivos críticos por Git blob SHA-1, incluidos protocolo R2, V4/V5/V7, loaders de macro/opciones, scanner/gate y runner/state R2. Registra explícitamente:

Corrección pre-open registrada el 2026-09-20: el primer JSON del seal omitió dos campos descriptivos ya congelados de `predictiveGate` (`primaryComparison` y `thresholdsDerivedFromOpenedStageAOutcomes`). Se corrigió únicamente la serialización del seal antes de abrir R2; no cambió ninguna regla, threshold, muestra ni outcome.

- `sampleOpened=false`;
- `marketOutcomesOpened=false`;
- producción `LEGACY`;
- no policy económica;
- V1 preservada/consumida;
- ventana R2 2026-09-21 -> 2027-03-31;
- mismos activos, threshold, outcome, reach y predictive gates;
- regla exacta de successor-session materialization.

El guard verifica además que V5/V7/V4 mantienen la semántica histórica de `executionDate`, que macro/opciones/gate siguen cortados en `informationDate`, que V5/V7 deben materializar el punto exacto y, tras la activación pre-open, que el collector R2 está cableado únicamente detrás de token durable, guards y TypeScript, sin evaluator de outcomes.

### Apertura durable R2

Primera ejecución live completada:

- `sampleState = OPENED_COLLECTING`;
- `openedAt = 2026-09-20T19:22:33.001Z`;
- `predictionStartDate = 2026-09-21`;
- `observationCount = 0`;
- `lastInformationDate = null`;
- `outcomeAccessed = false`;
- estado autoritativo: `replay-results/validation-runs/phase6-forward-risk-context-stage-a-r2-state.json`;
- hash durable reportado: `0498c03db70a177c62f1209cad22246d32a2c0d6698f50513d3004780187429b`.

La salida `NO_MATURE_INFORMATION_SESSION_TO_COLLECT` es esperada: R2 comienza el 2026-09-21 y necesita una sesión sucesora REAL cerrada para materializar el punto de `informationDate`. La apertura consume R2 para este estudio, pero todavía no existe ninguna observación ni outcome.

### Siguiente paso exacto

1. no modificar muestra, activos, V8, threshold, outcome, reach ni predictive gates;
2. no ejecutar evaluator de outcomes durante collection;
3. volver a ejecutar `Fase 6 · Forward Risk V8 como contexto · R2 collector` únicamente cuando exista al menos una sesión sucesora cerrada posterior al 2026-09-21;
4. en la primera colección efectiva verificar que V5 y V7 estén ambos materializados para la fecha y que `contextStatus` no quede `UNAVAILABLE` por el fallo técnico V1;
5. confirmar persistencia durable y hash-chain en replay-results;
6. producción permanece `LEGACY`.


---

# 7. QUALITY FUTURE FORWARD

`QUALITY_ALLOCATION_BRIDGE_V1` continúa research-only. La evidencia prospectiva dinámica sigue su calendario propio y no autoriza cambio productivo hasta completar el protocolo correspondiente.

No usar esta vía para modificar Fase 6 ni viceversa.

---

# 8. FASE 8 — UNIVERSO HISTÓRICO POINT-IN-TIME

## 8.1 Arquitectura implementada

Se integró `HISTORICAL_INSTRUMENT_MASTER_V1` en:

- `src/investment/decision/historicalInstrumentMaster.ts`;
- `src/investment/decision/causalUniverseBacktestEngine.ts`.

No existe un motor paralelo. El master actúa como capa opcional de elegibilidad histórica dentro del replay causal existente.

Contrato por identidad económica:

- identidad canónica;
- ISIN;
- listing date;
- delisting date;
- alias ticker/venue con intervalo de vigencia;
- autoridad/fuente;
- `evidenceAsOfDate`;
- `pointInTimeVerified`;
- procedencia `STATIC_REFERENCE`.

Cobertura declarada:

- `CURRENT_REFERENCE_ONLY`;
- `PARTIAL_POINT_IN_TIME`;
- `COMPLETE_POINT_IN_TIME`.

Sólo `COMPLETE_POINT_IN_TIME` permite afirmar cobertura completa del universo objetivo histórico.

## 8.2 Guard anti-survivorship

El catálogo actual `EUR_ASSET_UNIVERSE` puede convertirse a referencia deduplicada por identidad económica, pero queda obligatoriamente:

`CURRENT_REFERENCE_ONLY`

y no puede autorizar selección histórica PIT.

La primera barra disponible tampoco se acepta como prueba de listing date.

Estados por fecha:

- `TRADABLE_VERIFIED`;
- `NOT_YET_LISTED`;
- `DELISTED`;
- `AFTER_EVIDENCE_HORIZON`;
- `NO_ACTIVE_ALIAS`;
- `UNVERIFIED_POINT_IN_TIME`;
- `IDENTITY_NOT_FOUND`.

El replay causal, cuando recibe master PIT explícito:

- rechaza `CURRENT_REFERENCE_ONLY`;
- con `PARTIAL_POINT_IN_TIME` usa sólo identidades verificadas y mantiene la limitación de cobertura;
- con `COMPLETE_POINT_IN_TIME` puede etiquetar el universo objetivo como PIT completo;
- sin master mantiene el comportamiento histórico previo y el warning de survivorship.

## 8.3 Validación estructural

Guard:

`tests/historicalInstrumentMaster.unit.ts`

Job:

`Fase 8 · universo histórico PIT · cierre estructural`

Comprueba contrato, dedupe ISIN, ticker changes, listing/delisting, horizonte de evidencia, bloqueo del catálogo current y la integración en el replay causal. Después de guards + TypeScript ejecuta un inventario live ligero de EODHD para los mercados EUR primarios, consultando listas activas y `delisted=1`. No lanza replay largo y ese inventario no se promociona automáticamente a PIT.

Documento:

`docs/PHASE8_HISTORICAL_INSTRUMENT_MASTER_V1.md`.

## 8.4 Estado real pendiente

**Cierre estructural PASS reportado el 2026-09-20. El master histórico exhaustivo todavía no está poblado.**

La ejecución confirmó:

- `PHASE8_HISTORICAL_INSTRUMENT_MASTER_PASS`;
- arquitectura core PASS;
- paridad replay/producto PASS;
- TypeScript PASS;
- catálogo current: 38 assets / 36 identidades económicas deduplicadas;
- 0 identidades current autorizadas como PIT;
- integración del master en el replay causal activa;
- master COMPLETE obligado a cubrir catálogo + dataset de cada fecha.

El inventario live EODHD no llegó a ejecutarse por límite diario del proveedor (`HTTP 402 / daily API requests limit`). Esto no invalida el cierre estructural: es una indisponibilidad temporal de la fuente, no un fallo del contrato PIT ni del replay.

El job de Fase 8 queda archivado para evitar repeticiones inútiles. La población REAL del master pasa a deuda de datos, no a bloqueo de arquitectura.

El script live ahora trata específicamente ese 402 como `SOURCE_DAILY_LIMIT_EXCEEDED`, devuelve resultado informativo y no bloquea el cierre estructural. No promociona ningún master ni inventa cobertura.

Falta incorporar una fuente histórica suficientemente completa que aporte altas, bajas/delistings y cambios de ticker/mercado. Hasta entonces:

- no afirmar que el replay histórico reproduce el mercado completo de cada fecha;
- current Yahoo discovery no puede usarse retrospectivamente;
- survivorship permanece limitación explícita;
- no inventar listing dates a partir de precios.

Fuente operativa seleccionada para el siguiente incremento: EODHD, reutilizando `EODHD_API_KEY` ya soportada por el backend. La Exchange Symbols API aporta activos activos/delistados e ISIN cuando existe; Fundamentals aporta `IPODate`/estado y fecha de delisting para acciones e `Inception_Date` para ETF/fondos. Debido a que el historial de cambios de ticker no es exhaustivo para todos los mercados europeos, EODHD puede poblar `PARTIAL_POINT_IN_TIME` de forma rigurosa, pero no se declarará `COMPLETE_POINT_IN_TIME` sin cobertura adicional verificada.


---

# 9. FASE 9 — AUDITORÍA END-TO-END / PRE-CIERRE V1

Estado: **CLOSED · TECHNICAL_V1_PRECLOSE_PASS**.

La ejecución consolidada del 2026-09-20 pasó completa y el job quedó archivado/read-only. No debe relanzarse salvo bug o regresión reproducible.

Resultado final:

`PHASE9_END_TO_END_PRECLOSE_RESULT`

con:

- `status = TECHNICAL_V1_PRECLOSE_PASS`;
- producción `LEGACY`;
- `CORE_ARCHITECTURE_V1`;
- sin motores productivos paralelos;
- sin replay largo;
- sin APIs externas;
- TypeScript PASS.

Incluye:

- arquitectura `CORE_ARCHITECTURE_V1`;
- `PortfolioCandidateGate`;
- paridad replay/producto;
- superficie productiva única;
- usuarios/seguridad;
- plan ejecutable;
- cartera y salud de posiciones;
- broker;
- fiscalidad de ejecución;
- modos de cartera inicial del replay;
- replay causal;
- externalCashFlows;
- cash BCE + fiscalidad del cash;
- instrument master PIT estructural;
- runtime del Centro de validación;
- TypeScript;
- resumen de cierre.

Primera ejecución F9 del 2026-09-20: todos los guards funcionales, replay, cash, fiscalidad y PIT pasaron hasta `Guard runtime validación`. Ese único fallo fue un falso negativo del test legado `researchValidationRuntime.unit.ts`, que todavía buscaba el antiguo job `forward-risk-v6`. Se actualizó el guard a los jobs vigentes F6 R2/F7/F9 y se movió al primer paso del job para fail-fast.

El pre-cierre técnico no finge que F6/F7/F8 hayan madurado. Tras el PASS quedan únicamente tres carriles externos/calendario:

1. F6 R2 future-forward;
2. F7 QUALITY future-forward;
3. población REAL del master PIT de F8.

Ninguno de esos tres justifica seguir retocando código cada pocos minutos. Fase 9 queda cerrada y fuera de la superficie CURRENT del Centro de validación.

---

# 10. DEFERRED / RETIRED

No reabrir ahora:

- Fase 2 salvo bug reproducible;
- Fase 4 R2/R3 como muestras fresh;
- Fase 5 blind y confirmación como muestras fresh;
- `TREND_PROTECTION_V2_WINNER_ONLY` para retuning;
- V9/V10/V11;
- V12/V13 como tuning retrospectivo;
- SLOPE_V1;
- QUALITY_V1 retrospectivo;
- QUALITY bridge sobre ventanas consumidas;
- HFG para promoción;
- replays/motores productivos paralelos;
- reconstrucción histórica con current discovery;
- nueva policy económica Fase 6 diseñada y validada con la misma muestra Stage A.

---

# 12. OPPORTUNITY ALPHA RESEARCH — DIAGNÓSTICO 2026-09-24

Documento canónico:

- `docs/OPPORTUNITY_ALPHA_RESEARCH_2026-09-24.md`.

Resultado retenido del replay mixto 2021-01-04 -> 2024-01-03:

- motor: 27.886,51 EUR / +21,25% / max DD 25,81%;
- exact hold: 26.712,01 EUR / +16,14%;
- structural core: 31.585,57 EUR / +37,33% / max DD 16,90%;
- la lógica de salida mejoró frente a mantener la cesta mala, pero no batió al core.

Contrafactuales realizados **sin modificar producción**:

1. `EXIT/REDUCE -> mejor oportunidad válida inmediata`: 15 episodios evaluables, 9/15 batieron al core a ~6 meses, pero sólo ~+38,5 EUR de exceso ponderado sobre ~7.515 EUR desviados (~+0,51%) antes de costes/fiscalidad. **ARCHIVED / NO IMPLEMENTATION**.
2. reentrada simple del mismo activo cuando vuelve a `ENTRY_READY`: resultados mixtos y no robustos. **ARCHIVED / NO IMPLEMENTATION**.
3. filtro retrospectivo por régimen: aparente mejora en muestra consumida pero contradicha por replay independiente. **ARCHIVED / NO IMPLEMENTATION**.

Conclusión obligatoria:

> El siguiente problema no es liberar más capital del core. Es identificar causalmente qué oportunidad tiene una probabilidad razonable de **batir al structural core**, no sólo de superar cash o mostrar momentum absoluto.

Nueva línea research-only, todavía **sin implementación**:

- `CORE_RELATIVE_LEADERSHIP_RESEARCH_V1`: relative strength/momentum frente al core + calidad de tendencia + proximidad a máximos + fundamentales causales cuando existan;
- `OWNERSHIP_CONFIRMATION_RESEARCH_V1`: sponsorship institucional/insider como contexto, usando filings oficiales y sus timestamps causales.

Familias de referencia a estudiar y traducir a features cuantificables:

- William O'Neil / CAN SLIM;
- Mark Minervini / SEPA, Trend Template, VCP;
- Stan Weinstein / Stage Analysis;
- momentum/trend following académico.

Smart-money / ownership:

- 13F: sólo contexto lento; trimestral y con hasta 45 días de retraso;
- Form 4: insider transactions generalmente dentro de 2 business days;
- EU MAR/PDMR: transacciones notificadas normalmente dentro de 3 working days;
- agregadores sólo como discovery/conveniencia; fuente canónica preferida = filing oficial.

No tocar `LEGACY`, allocator ni core hasta que una feature/policy nueva tenga evidencia fresh/blind y confirmación independiente.

Actualización 2026-09-25 — `CORE_RELATIVE_LEADERSHIP_RESEARCH_V1` simple:

- 15 episodios evaluables de routing con outcome a ~6 meses contra structural core;
- slopes 20d/60d positivos: media -3,11 pp vs core, mediana -3,76 pp, 37,5% winners;
- `ENTRY_STRONG` + slopes 20d/60d positivos: media -4,50 pp, 25% winners;
- slopes 20d/60d + aceleración positiva: media +1,53 pp vs baseline del conjunto +1,43 pp; mejora sólo ~+0,10 pp y mantiene un caso ≈ -20,92 pp;
- cross-check 2019-2020 / 2024-2025 no aporta evidencia suficiente por tamaño pequeño e inconsistencia con los episodios de rotación;
- **ARCHIVED / NO IMPLEMENTATION**. No retunear medias/slopes sobre estas observaciones consumidas.

Siguiente línea materialmente distinta: fundamentales causales y/o ownership/insider timestamped como señal ortogonal, siempre offline primero.

Actualización 2026-09-25 — ownership/fundamentals offline:

- insider buying como gate duro: **ARCHIVED / NO IMPLEMENTATION**. Form 4 de NVIDIA/AMD/Tesla muestra que grandes ganadores pueden no tener compra discrecional abierta, mientras Carvana tuvo compras `P` importantes durante su desplome de 2022; útil como contexto, no como autorización directa;
- `FUNDAMENTAL_PROFITABILITY_GUARD`: **PROMISING_DIAGNOSTIC / NO IMPLEMENTATION YET**;
- en la cesta consumida 2021-2024, Carvana + Delivery Hero + Siemens Energy eran claramente deficitarias operacionalmente al inicio y las tres posiciones sumaron aprox. -550,5 EUR netos;
- las otras siete acciones con rentabilidad operativa positiva sumaron aprox. +1.438,6 EUR netos;
- contrafactual simple de mandar esos 3.000 EUR excluidos al structural core: mejora terminal aproximada +1.670 EUR y retorno aproximado ~+28,5% vs +21,25% baseline, todavía por debajo del core puro +37,33%;
- no usar crecimiento de ventas como gate adicional: excluiría Rheinmetall y retendría varios perdedores;
- la hipótesis útil es `profitability as tail-risk guard`, no `profitability as winner ranking`;
- siguiente paso: ampliar muestra y contrastar contra core antes de congelar cualquier research-only guard.

Actualización 2026-09-26 — validación externa fija:

- muestra: Top 20 performers Nasdaq-100 2020 publicada por Nasdaq; 17/20 con par exacto de precios 2021-05-03 -> 2022-05-03 disponible en la fuente usada;
- regla sin tuning: último FY publicado con operating income > 0;
- 13 rentables: retorno medio -11,27%, exceso medio vs QQQ -6,11 pp, 46,2% batieron QQQ;
- 4 no rentables: retorno medio -31,69%, exceso medio vs QQQ -26,52 pp, 25% batieron QQQ;
- filtro mejora la media equal-weight de -16,08% a -11,27% (~+4,80 pp), pero QQQ hizo aprox. -5,17%;
- conclusión: confirma valor como **guard de calidad/tail-risk**, pero no crea alpha suficiente frente al core;
- estado: `PROMISING QUALITY GUARD / NO IMPLEMENTATION YET`; siguiente investigación debe discriminar entre compañías ya rentables con una señal ortogonal y mantener el core como hurdle.

Actualización 2026-09-26 — nueva familia de alpha fundamental:

- se confirma que el antiguo `QUALITY_V1` del proyecto (reliability/opportunity) **no es** calidad corporativa;
- MSCI World Quality usa ROE alto + D/E bajo + baja variabilidad de beneficios;
- evidencia externa: ~12,02% anualizado desde 1994 vs ~9,01% MSCI World; 10y 14,74% vs 13,29%; Sharpe 10y 0,83 vs 0,76; max DD 48,01% vs 57,46%;
- en años completos post-lanzamiento 2014-2025: ~13,11% CAGR vs ~10,97% World;
- una mezcla 50/50 Quality+Momentum sobre retornos anuales publicados 2014-2025 da ~13,03% CAGR vs ~10,97% World, pero no domina todos los subperiodos;
- un QVM genérico no garantiza alpha: S&P 500 QVM Top-90% sólo supera ligeramente al S&P 500 en 10y (13,65% vs 13,48% price CAGR);
- nueva hipótesis retained: `FUNDAMENTAL_QUALITY_SCORE_RESEARCH_V1` = **PROMISING EXTERNAL ALPHA FAMILY / NOT YET PROJECT-VALIDATED**;
- traducción prevista offline: profitability guard + ranking causal por ROE/D-E/earnings variability; momentum sólo como timing; core siempre hurdle;
- sin implementación productiva ni retuning sobre la muestra 2021-2024.


Actualización 2026-09-26 — validación amplia live de fundamental Quality:

- se contrastó externamente la misma familia MSCI de tres descriptores (ROE alto, apalancamiento bajo y baja variabilidad de beneficios) usando sólo años completos posteriores al lanzamiento de cada índice, evitando tratar backtests pre-lanzamiento como evidencia live;
- MSCI USA Quality 2013-2025: CAGR ~16,17% vs ~14,85% parent, ventaja ~+1,31 pp/año, 8/13 años por encima;
- MSCI World Quality 2013-2025: ~14,17% vs ~12,16%, ventaja ~+2,02 pp/año, 9/13;
- MSCI Europe Quality 2013-2025: ~8,62% vs ~8,23%, ventaja pequeña ~+0,39 pp/año, 7/13;
- MSCI World ex USA Quality 2015-2025: ~7,62% vs ~7,44%, ventaja pequeña ~+0,18 pp/año, 7/11;
- MSCI USA Sector Neutral Quality 2015-2025: ~12,97% vs ~13,50%, **underperformance ~-0,52 pp/año**, 5/11;
- subperiodo 2021-2024 no uniforme: USA/World positivos frente a parent, Europa/ex-USA negativos y USA sector-neutral prácticamente plano;
- AQR QMJ aporta corroboración independiente de la familia Quality, pero no se toma como validación exacta porque usa una definición más amplia (profitability/growth/safety/payout);
- conclusión: el hallazgo pequeño previo no parece una anomalía aislada, pero **Quality no genera alpha universalmente** y parte de la ventaja broad-index puede depender de exposiciones sectoriales/concentración; no se puede afirmar todavía alpha puro de ranking dentro de sector;
- estado de `FUNDAMENTAL_QUALITY_SCORE_RESEARCH_V1`: **BROAD EXTERNAL VALIDATION SUPPORTS QUALITY FAMILY / PROJECT-SPECIFIC CAUSAL VALIDATION STILL REQUIRED / NO PRODUCTION AUTHORITY**;
- no cambiar pesos ni thresholds; producción continúa `LEGACY`; siguiente requisito es validación causal del score congelado dentro de la población de oportunidades del proyecto contra structural core.

Actualización 2026-09-27 — interacción fundamental Quality × valoración recuperada y preservada:

- se reconstruyó el diagnóstico `VALUATION_AWARE_QUALITY` que había quedado sólo en chat;
- muestra fija principal: 13 líderes Nasdaq-100 2020 con operating profitability positiva; corte causal 2021-05-03 y outcome 2022-05-03; QQQ ~-4,71%;
- Quality congelado: ROE alto + D/E bajo + EVAR bajo, z-scores equiponderados; tratamiento de EVAR faltante según regla MSCI contemporánea;
- dentro de `HIGH_QUALITY`, valoración = earnings yield histórico y split determinista por mediana del propio subgrupo;
- high Quality + cheap/reasonable: PYPL, CDNS, SNPS, AAPL; retorno medio -1,67%, exceso medio **+3,04 pp** vs QQQ, exceso mediano **+23,35 pp**, 3/4 winners;
- high Quality + expensive: ZM, ALGN, IDXX; retorno medio -45,85%, exceso medio **-41,14 pp**, 0/3 winners;
- control negativo: valoración sola no explica el resultado; existen lower-quality expensive winners como TSLA/NVDA, por lo que la hipótesis retained es la **interacción Quality × valuation**, no `cheap stocks` en general;
- cross-check independiente por mayores pesos Nasdaq-100 a 2020-12-14: high Quality cheap/reasonable AAPL/META/GOOGL => exceso medio +0,35 pp, 2/3 winners; high Quality expensive PYPL/ADBE => -37,31 pp, 0/2;
- interpretación: se reproduce con otra selección la penalización de `expensive Quality`, pero todavía no se demuestra alpha robusto de `cheap Quality`;
- estado: `VALUATION_AWARE_QUALITY = PROMISING_DIAGNOSTIC_INTERACTION / BROAD PIT STOCK-LEVEL CONFIRMATION REQUIRED / NO PRODUCTION AUTHORITY`;
- no cambiar pesos ni thresholds; producción continúa `LEGACY`.

Regla nueva de continuidad de investigación:

- todo hallazgo que abra una hipótesis materialmente prometedora debe registrarse en `PROJECT_STATE.md` y/o documento research **antes de pasar al test siguiente**;
- el registro mínimo incluye definición, fecha causal, muestra, grupos reconstruibles, resultado vs core, estado consumed/fresh y siguiente prueba;
- un resultado prometedor incompleto se etiqueta `PROMISING_DIAGNOSTIC_UNCONFIRMED`; no debe quedar únicamente en el chat.


Actualización 2026-09-27 — confirmación amplia PIT de Quality × valoración preparada y sellada:

- se integró el job research-only `Fundamental Quality × valoración · validación PIT amplia` (`fundamental-quality-valuation-broad-pit-v1`) dentro de `ResearchValidationCenter`;
- versión: `FUNDAMENTAL_QUALITY_VALUATION_BROAD_PIT_V1`;
- seal pre-run: `validation-runs/preregistration/fundamental-quality-valuation-broad-pit-v1-seal.json`;
- el seal fija por Git blob SHA el protocolo, runner y guard; cualquier modificación de esos archivos invalida la ejecución antes de consultar datos;
- muestra: miembros históricos del S&P 500 existentes a 2021-05-03, obtenidos mediante componentes históricos EODHD; no usa Yahoo current discovery para reconstruir el universo;
- fundamentales: SEC EDGAR `companyfacts`, aceptando exclusivamente hechos con `filed <= 2021-05-03`; no se aceptan reexpresiones conocidas después del corte;
- guard previo: operating income anual causal > 0;
- Quality congelado: ROE alto + D/E bajo + EVAR bajo; winsor 5/95, z-score cross-sectional, pesos iguales, cinco ejercicios de EPS -> cuatro crecimientos YoY; ROE obligatorio y regla de missing equivalente a la metodología MSCI usada en la reconstrucción;
- la implementación SEC es una traducción independiente del mismo concepto económico, no una reproducción byte-a-byte del proveedor Wolfram del diagnóstico pequeño;
- high Quality = score >= mediana cross-sectional entre compañías rentables/evaluables;
- valoración congelada = earnings yield anual causal SEC, calculado como beneficio anual / (precio raw en informationDate × acciones causales en circulación); dentro de high Quality se divide por la mediana del earnings yield;
- outcomes: Yahoo REAL ajustado 2021-05-03 -> 2022-05-03;
- benchmarks congelados antes de abrir outcomes: SPY como parent USA y URTH/MSCI World USD como proxy adicional del structural global core;
- gates de cobertura preregistrados: >=400 miembros históricos, >=350 CIK mapeados, >=250 rentables/evaluables, >=100 high Quality y >=40 observaciones por rama de valoración;
- verdict direccional sólo confirma la interacción si cheap/reasonable supera expensive y además cheap/reasonable tiene exceso medio positivo frente a SPY y URTH mientras expensive queda negativo frente a ambos;
- el resultado, sea positivo o negativo, se persistirá en `replay-results`; no autoriza promoción productiva y no puede utilizarse para retunear sobre la misma muestra;
- producción permanece `LEGACY`.

Estado operativo del job a 2026-09-27:

- **SEALED / GUARDS + FULL TYPESCRIPT PASS / LIVE ATTEMPT BLOCKED BEFORE DATA** (auditoría posterior del 2026-09-27; detalle al final de esta sección);
- este chat no ha abierto todavía la población S&P 500 ni sus outcomes mediante el nuevo runner;
- el módulo matemático aislado del protocolo fue compilado con TypeScript 5.8.3 sin errores;
- no fue posible ejecutar el `tsc --noEmit` del HEAD completo desde el entorno de ChatGPT porque su contenedor no puede resolver GitHub; por diseño, el job local ejecuta guards + `npm run lint` antes de cualquier cálculo largo;
- prerequisitos fail-closed: `GITHUB_REPLAY_SYNC_TOKEN`, `EODHD_API_KEY` y `SEC_EDGAR_USER_AGENT`;
- la SEC no requiere API key para `companyfacts`, pero exige User-Agent declarado para acceso automatizado; el runner limita SEC a <=8 req/s;
- siguiente acción: disponer de los tres prerequisitos en el runtime de ejecución del runner; no trasladar al usuario la ejecución manual del Centro de validación. No modificar fórmula ni thresholds.


Actualización 2026-09-27 — Quality × valoración, broad external R1 cerrado y R2 sellado:

**Calificación posterior de auditoría:** R1 externo conserva un FAIL reportado, pero no acredita PIT estricto con la evidencia guardada. R2 ya contiene outcomes parciales en main y no está unopened. Prevalece la actualización de auditoría que sigue.

- R1 externo amplio completado sobre población histórica S&P 500 mayo-2021;
- 506 miembros históricos -> 379 profitable/evaluable -> 190 high Quality -> 185 con outcome usable;
- high Quality + cheap/reasonable: mean +0,47%, median +4,01%, mean excess vs SPY -0,41 pp, vs URTH +3,63 pp, beat SPY 54,8%;
- high Quality + expensive: mean -2,71%, median -5,41%, mean excess vs SPY -3,59 pp, vs URTH +0,45 pp, beat SPY 39,1%;
- interacción media cheap - expensive: **+3,18 pp**;
- full alpha gate **FAIL** porque cheap/reasonable no bate SPY en retorno medio;
- control de cuartiles preregistrado: el cuartil más caro fue claramente peor, mean -7,61%, -8,49 pp vs SPY y -4,45 pp vs URTH;
- lectura retained: `PARTIAL_SUPPORT_EXPENSIVE_QUALITY_PENALTY`; posible guard de valoración extrema, no motor de alpha validado;
- muestra 2021-2022 queda consumed; prohibido retunear threshold/peso sobre ella;
- evidencia durable: `validation-runs/diagnostics/fundamental-quality-valuation-external-2021-result.json` + 4 chunks raw;
- R2 temporal independiente sellado ANTES de outcomes en `validation-runs/preregistration/fundamental-quality-valuation-external-r2-seal.json`;
- R2: 2022-05-03 -> 2023-05-03, población histórica S&P 500 mayo-2022, FY2021, misma Quality y mismo split mediana;
- diagnóstico secundario R2 congelado: confirmar o rechazar la penalización del cuartil más caro;
- producción continúa `LEGACY`; ninguna integración productiva autorizada todavía.

Actualización 2026-09-27 — auditoría de cierre PIT y ejecución directa:

- HEAD auditado: `6075b5eb43fe909d1fdf68945262829fd6e2e8da`;
- estado vigente: **STRICT_PIT_VALIDATION_INCOMPLETE / EXTERNAL_R1_REPORTED_FAIL / NO_PROMOTION**;
- el sello y sus tres archivos permanecen intactos; no se ha cambiado producción, fórmula, pesos, thresholds, fechas ni fuentes del protocolo;
- ejecutados y PASS: guard Quality × valoración/sello, core architecture, historical instrument master, validation runtime y `npm run lint` (`tsc --noEmit`) del HEAD completo;
- runner live sin modificar ejecutado después de esos gates: fallo explícito `FUNDAMENTAL_QUALITY_VALUATION_EODHD_API_KEY_REQUIRED` antes de datos; tampoco están disponibles `SEC_EDGAR_USER_AGENT` ni `GITHUB_REPLAY_SYNC_TOKEN` en este runtime;
- instalación local de dependencias sin cambiar package.json/lockfile; guards ejecutados mediante `node --import tsx` por restricción del socket IPC del CLI tsx;
- no hay resultado recuperable de esta investigación en la rama `replay-results` inspeccionada;
- cobertura **reportada** externa: 506 miembros -> 379 evaluables -> 190 HIGH_QUALITY; cobertura **recomputada**: 190 tickers únicos, 185 pares de precios positivos, 5 ausentes (APTV, BLK, INFO, KSU, LH), cero duplicados;
- no están preservados los fundamentales por empresa, fechas de publicación/revisión, scores, earnings yields ni etiquetas de rama; no se pueden reconstruir independientemente los grupos o acreditar `filed <= informationDate`;
- FY2020 por sí solo no prueba causalidad; la traducción externa SimFin + EPS diluido/precio no equivale al runner congelado SEC + beneficio/(precio × acciones causales);
- resúmenes reportados: cheap N=93, media +0,4727960314%, mediana +4,0132845904%, exceso medio SPY -0,4110522769 pp / URTH +3,6314514434 pp; expensive N=92, media -2,7078741275%, mediana -5,4091725465%, exceso medio SPY -3,5917224358 pp / URTH +0,4507812845 pp;
- FAIL completo por **dos** condiciones: cheap no bate SPY y expensive no queda negativo contra URTH. Diferencia condicional cheap-expensive +3,1806701589 pp no demuestra interacción incremental ni alpha ajustado por riesgo;
- pooled 185 precios recomputados: media -1,1089426422%, mediana -0,7375249299%, desviación típica 21,1655058673 pp, percentil 10 -26,7683072004%, peor -64,9889998199%, 94/185 negativos. No equivalen a volatilidad temporal ni drawdown;
- controles QUALITY sola, value solo e interacción incremental: **NO IDENTIFICABLES** por falta del panel lower-quality; dispersión por rama y drawdown: **N/D** por falta de etiquetas/series. El runner sellado sólo recoge valoración/outcomes HIGH_QUALITY y no cubre por sí mismo esos controles;
- R2: tres chunks ya comprometidos contienen 150 filas de las 198 declaradas; estado corregido **PARTIALLY_OPENED / CONSUMED_FOR_BLIND_CLAIMS / INCOMPLETE_EVIDENCE**. No se han pedido más outcomes ni calculado retornos R2 en esta auditoría;
- R1 sigue consumida; una reconstrucción futura no será fresh. No nuevo holdout ni V2 escogidos sobre estos resultados;
- evidencia reproducible: `scripts/auditFundamentalQualityValuationEvidence.py` y `validation-runs/diagnostics/fundamental-quality-valuation-evidence-audit-2026-09-27.json`;
- detalle, tabla completa de medianas/excesos/hit-rates y límites en §20 de `docs/OPPORTUNITY_ALPHA_RESEARCH_2026-09-24.md`;
- pendiente concreto: habilitar de forma segura los prerequisitos del runner o recuperar un paquete auténtico completo ya ejecutado; preservar entradas PIT/etiquetas antes de outcomes y completar controles lower-quality explícitamente diagnósticos, sin modificar el protocolo primario;
- no presentar el trabajo como validación PIT terminada ni afirmar que ya se mejora al core. Producción sigue `LEGACY`.

---

Actualización 2026-09-27 — plan de implementación de momentum relativo, con presupuesto de tokens limitado:

- plan canónico: `docs/CORE_OUTPERFORMANCE_RESEARCH_PLAN_2026-09-27.md`; **PLAN AUTORIZADO / SIN RESULTADOS / NO PRODUCCIÓN**;
- prioridad única: réplica long-only de momentum meses 2–12, revisión mensual; no equivale a las pendientes 20/60d ya diagnosticadas;
- orden: inventario + registro de muestras + sello -> diagnóstico externo barato -> réplica accionable -> traducción Custodia sólo con ventaja neta previa -> confirmación temporal;
- etapas con parada por bloqueo/FAIL; cálculos deterministas en backend local, sin subagentes, sin Actions, sin búsquedas paramétricas ni polling continuo;
- fechas/universo/costes restantes se congelan antes de outcomes; el plan no es un preregistro de muestra ya ejecutable;
- medir exceso neto frente a core y parent, costes duplicados, drawdown/Sharpe, incertidumbre y reach; no confundir mayor riesgo con alpha;
- otro chat debe implementar y ejecutar este plan directamente sin pedir al usuario lanzar manualmente el Centro de validación;
- Quality × valoración conserva estado y sellos; LEGACY sigue default. No nuevas pruebas numéricas realizadas al escribir este plan.


Actualización 2026-09-27 — CORE_OUTPERFORMANCE_MOMENTUM_REFERENCE_V1 ejecutado y cerrado por gate:

- plan ejecutado: `docs/CORE_OUTPERFORMANCE_RESEARCH_PLAN_2026-09-27.md`;
- familia primaria: long-only winner decile por momentum previo 12-2, revisión mensual, value-weighted; no se probaron variantes posteriores al outcome;
- registro de muestras: `docs/CORE_OUTPERFORMANCE_SAMPLE_REGISTRY_2026-09-27.md`;
- diagnóstico fijado antes de abrir outcomes en conversación: 2016-01 -> 2021-12, 72 meses;
- confirmación reservada: 2009-01 -> 2014-12, con 2015 como separación; **NO ABIERTA**;
- runner reproducible: `scripts/coreOutperformanceMomentumDiagnosticV1.mjs`;
- caché/manifest: `validation-runs/diagnostics/core-outperformance-momentum-v1-input.json`;
- resultado machine-readable: `validation-runs/diagnostics/core-outperformance-momentum-v1-result.json`;
- winner decile momentum: retorno total **+152,33%**, CAGR **16,68%**;
- French/CRSP US market: retorno total **+163,38%**, CAGR **17,52%**;
- URTH proxy global: retorno total **+122,06%**, CAGR **14,22%**;
- SPY cross-check: CAGR **17,55%**;
- exceso CAGR momentum vs parent USA: **-0,84 pp/año**;
- exceso CAGR momentum vs URTH: **+2,46 pp/año**;
- gate Etapa B exigía exceso bruto > 0 frente a ambos benchmarks; resultado **FAIL_DIAGNOSTIC**;
- criterio de parada activado: **STOP_PRIMARY_REPLICA_NO_VARIANTS**;
- no se abre confirmación, no se implementa Etapa C, no se crean lookbacks/deciles/filtros alternativos para rescatar el FAIL;
- producción sigue `LEGACY`; ninguna autoridad productiva.
- caveat de secuencia: las ventanas se declararon aquí antes de calcular outcomes, pero el sello GitHub no llegó a committearse pre-outcome; por tanto no se presenta esta ejecución como validación formal preregistrada. El FAIL económico se conserva como diagnóstico y hace improcedente repetir otra ventana para buscar un PASS.


# 13. CRITERIO DE CIERRE V1

V1 puede cerrarse integralmente cuando estén suficientemente cerrados:

- cadena productiva única;
- usuarios/seguridad/persistencia;
- alertas coherentes con la cadena compartida;
- replay causal;
- cash/flujos/costes/fiscalidad;
- Fases 4–6 bajo evidencia válida;
- QUALITY future-forward cuando madure;
- limitación survivorship explícita / Fase 8 suficientemente resuelta;
- auditoría end-to-end Fase 9.


---

Actualización 2026-09-27 — verificación independiente de CORE_OUTPERFORMANCE_MOMENTUM_REFERENCE_V1:

- se recomputó desde la caché comprometida el resultado de Etapa B y coincide con el JSON durable dentro de precisión numérica;
- momentum winner decile: CAGR 16,679724%; parent USA: 17,516112%; URTH: 14,220895%; exceso vs parent -0,836388 pp/año y vs URTH +2,458829 pp/año;
- el gate conjunto permanece **FAIL_DIAGNOSTIC** y la decisión **STOP_PRIMARY_REPLICA_NO_VARIANTS**;
- la reserva 2009-01 -> 2014-12 continúa **NO ABIERTA**; Etapa C continúa no implementada;
- desde el commit del plan `e905503fd9c95299e4ca3fe0eeefc29f257f76ff` hasta el cierre verificado no se modificó ningún archivo productivo;
- evidencia de verificación: `validation-runs/diagnostics/core-outperformance-momentum-v1-verification-2026-09-27.json`;
- producción permanece `LEGACY` y sin autoridad de promoción.


---

Actualización 2026-09-27 — Operating Profitability: primer candidato con confirmación positiva:

- se preregistró antes de outcomes una cola finita de familias ortogonales; Candidate A = French Operating Profitability `Hi 10`, value-weighted, long-only;
- diagnóstico 2016-01 -> 2021-12: CAGR **20,7995%** vs US parent **17,5161%** y URTH **14,2209%**; excesos **+3,2834 pp/año** y **+6,5786 pp/año** -> **PASS_EXTERNAL_DIAGNOSTIC_CANDIDATE**;
- al pasar A se detuvo la cola: las candidatas B/C no se abrieron;
- confirmación 2009-01 -> 2014-12 fue congelada en Git antes de abrir esos returns: CAGR **18,2365%** vs US parent **17,7167%** y developed global **13,8197%**; excesos **+0,5198 pp/año** y **+4,4168 pp/año** -> **PASS_CONFIRMATION_SIGNAL_ONLY**;
- drawdown mensual descriptivo: diagnóstico -19,47% vs -20,21% parent; confirmación -13,19% vs -17,70% parent. No equivale todavía al guard diario de promoción;
- runner/caché reproducibles: `scripts/coreOutperformanceProfitabilityV1.mjs`, `validation-runs/diagnostics/core-outperformance-profitability-v1-input.json` y `...-result.json`;
- Stage C1 stock-level PIT quedó preregistrada y sellada **antes de stock outcomes**: SEC causal `filed <= signalDate`, operating profitability estricta, top decile, value-weighted, annual June/NEXT_OPEN, SPY+URTH, fail-closed en delistings/missing;
- universo histórico Stage C1 usa reconstrucción estática versionada `chinobing/historical_sp500_constituents@019beba...`; no usa current constituents como universo histórico ni requiere EODHD;
- se corrigieron aliases `BRK.B/BF.B` y se reseñaló el protocolo pre-outcome; no cambió fórmula, muestra, decil, ponderación ni gates;
- preflight Stage C1: **BLOCKED_DATA_ACCESS** únicamente porque falta `SEC_EDGAR_USER_AGENT` en este runtime; **stock outcomes no abiertos** y no hay FAIL económico;
- evidencia: `docs/CORE_OUTPERFORMANCE_PROFITABILITY_V1_EXECUTION_2026-09-27.md`, `docs/CORE_OUTPERFORMANCE_PROFITABILITY_PIT_V1_PREREGISTRATION_2026-09-27.md`, seal y preflight machine-readable;
- siguiente paso permitido: ejecutar el Stage C1 sellado sin modificarlo cuando el runtime disponga de User-Agent SEC válido; sólo un PASS abre Stage C2 de costes/fiscalidad/riesgo y después confirmación future-forward;
- producción permanece **LEGACY**; no hay promoción automática.


---

Actualización 2026-09-27 — Profitability future-forward V1 congelado:

- la validación histórica stock-level estricta `CORE_OUTPERFORMANCE_PROFITABILITY_PIT_V1` permanece **BLOCKED_DATA_ACCESS** por ausencia de `SEC_EDGAR_USER_AGENT`; no se han abierto CompanyFacts ni outcomes stock-level y este bloqueo no es un FAIL económico;
- como evidencia independiente y causal desde hoy se preregistró antes del cross-section completo `CORE_OUTPERFORMANCE_PROFITABILITY_FUTURE_FORWARD_V1`;
- snapshot congelado 2026-09-27 con universo S&P 500 current de Wolfram: **500 miembros / 500 mapeados / 451 evaluables / 46 seleccionados**;
- proxy congelado: `TotalRevenue × OperatingMargin / StockholdersEquity`, sólo revenue/equity/market-cap positivos; top decile, value-weighted por market cap; sin valuation, momentum, trend, sector filters, Forward Risk ni timing;
- future outcomes: **UNOPENED**; regla de inicio = primera sesión común negociable posterior al 2026-09-27;
- 3m y 6m son checkpoints descriptivos sin autoridad; **12m es el único endpoint primario**, PASS sólo si el basket supera simultáneamente SPY y URTH con cobertura 100%;
- el basket académico-style value-weighted quedó muy concentrado **antes de outcomes**: NVDA 34,27%, AAPL 31,42%, top-5 78,81%, effective N 4,44. V1 se mantiene congelada y no se retunea;
- bajo los límites actuales de `CORE_ARCHITECTURE_V1`, esa concentración se reduciría si se usase como sleeve no-core, pero sigue pendiente medir el **look-through overlap** con las megacaps ya contenidas en el core antes de cualquier integración;
- evidencia live de implementación: los vehículos reales de Dimensional de high profitability son implementables pero no mostraron una ventaja persistente frente a Russell 1000 en los periodos estandarizados citados; se conserva como contexto de fricciones/implementación, no como FAIL de nuestra construcción;
- evaluator future-forward y unit guard quedaron sellados; verificación **PASS_PRE_OUTCOME_GUARDS**, 46 símbolos únicos, pesos suman 1 dentro de tolerancia y producción sin autoridad;
- archivos clave: `docs/CORE_OUTPERFORMANCE_PROFITABILITY_FUTURE_FORWARD_V1_2026-09-27.md`, `..._SNAPSHOT_2026-09-27.md`, snapshot/seal/verification bajo `validation-runs`, y `scripts/coreOutperformanceProfitabilityFutureForwardV1Protocol.mjs`;
- siguiente hito: fijar los precios adjusted de arranque en la primera sesión común posterior al snapshot; después no hay nada que optimizar hasta los checkpoints congelados;
- producción permanece **LEGACY**.


---

Actualización 2026-09-27 — audit look-through profitability vs core:

- se auditó la concentración look-through del basket future-forward congelado frente a los cinco IDs de core estructural; EUNL/IWDA comparten ISIN y se tratan como un mismo fondo a efectos de holdings;
- holdings oficiales recientes usados: Vanguard Global IE00B03HD191 (31-08-2026), Vanguard ESG Developed IE00B5456744 (31-07-2026), VWCE IE00BK5BQT80 (31-08-2026) e iShares Core MSCI World IE00B4L5Y983 (24-09-2026);
- el basket profitability contiene **NVDA 34,275%** y **AAPL 31,424%**; los cores contienen aproximadamente NVDA 4,77–5,66% y AAPL 4,24–5,41%;
- escenario conservador core + profitability sleeve al máximo presupuesto no-core: exposición combinada NVDA+AAPL ≈ **19,21–20,90% LOW**, **23,18–24,73% MEDIUM**, **28,85–30,19% HIGH**;
- cada NVDA y AAPL excedería el cap de BUILD ya existente en Custodia (6% LOW / 8% MEDIUM / 12% HIGH) si se llenase todo el presupuesto no-core con esta sleeve;
- usando esos caps ya existentes sólo como referencia de gobierno —no como tuning por outcomes—, **NVDA es vinculante** y el máximo teórico de profitability sleeve antes de alcanzarlos queda aprox.: LOW **1,19–4,18%**, MEDIUM **8,18–10,96%**, HIGH **22,16–24,51%**, según core seleccionado;
- esta capacidad es un upper bound basado en los overlaps auditados principales; una integración real debe comprobar todos los holdings seleccionados y otras sleeves existentes;
- decisión: **no usar el 18/25/35% completo como profitability sleeve**. La señal V1 no se retunea; sizing/riesgo se mantiene separado y fail-closed;
- evidencia: `validation-runs/diagnostics/core-outperformance-profitability-look-through-audit-2026-09-27.json`;
- future-forward sigue con outcomes **UNOPENED**; producción continúa **LEGACY**.


---

Actualización 2026-09-27 — future-forward start capture preparado y PIT secundario auditado:

- calendario NYSE oficial: 28-09-2026 no es festivo; es la primera sesión esperada posterior al snapshot del 27-09, pero el runner exige de todos modos una **sesión común real** para las 46 seleccionadas + SPY + URTH;
- capturador pre-outcome añadido: `scripts/coreOutperformanceProfitabilityFutureForwardV1Start.mjs`;
- semántica congelada: `adjusted open = raw open × adjusted close / raw close` de la misma sesión ya completada; cobertura obligatoria 100%, sin sustitución ni renormalización;
- sello separado: `validation-runs/preregistration/core-outperformance-profitability-future-forward-v1-start-seal.json`;
- unit guard local: **PASS** (`CORE_OUTPERFORMANCE_PROFITABILITY_FUTURE_FORWARD_V1_START_UNIT_PASS`);
- verificación de fingerprints: **PASS_PRE_START_GUARDS**; precios futuros siguen **UNOPENED**;
- se auditó una vía secundaria SimFin para intentar desbloquear el histórico sin SEC: fuente moderna 2019-2024 completa en columnas y `Publish Date`; snapshot antiguo demuestra 45.645 filas/69 columnas con datos al menos 2009-2019 y `Total Equity`, pero sólo está accesible como pickle binario no materializable aquí;
- decisión anti-bias: no acortar Stage C1, no coser snapshots heterogéneos sin filas auditables, no usar current fundamentals; el PIT SEC estricto permanece **BLOCKED_DATA_ACCESS** y sus stock outcomes siguen sin abrir;
- evidencia: `validation-runs/diagnostics/core-outperformance-profitability-pit-secondary-source-audit-2026-09-27.json` y `...future-forward-v1-start-verification-2026-09-27.json`;
- siguiente acción: ejecutar **sin cambios** el capturador tras completar la sesión del 28-09-2026 y fijar el punto cero del future-forward;
- producción permanece **LEGACY**.


---

Actualización 2026-09-27 — SimFin stock-level bridge V1 cerrado inconcluso:

- se preregistró antes de abrir precios `CORE_OUTPERFORMANCE_PROFITABILITY_SIMFIN_BRIDGE_V1`, como diagnóstico de traducción stock-level secundario y sin autoridad de promoción;
- fuentes congeladas: reconstrucción histórica S&P 500 `chinobing@019beba...` + SimFin quarterly versionado `income 117ac76...` / `balance 035c230...`, con `Publish Date <= anchor`;
- señal congelada: cuatro trimestres TTM de `Revenue + CostOfRevenue + SG&A + InterestExpenseNet` (gastos con signo negativo en SimFin), dividido por `Total Equity > 0`; top decile, value-weight por close causal × Shares Basic;
- coverage pre-price pasó los mismos mínimos heredados de Stage C1 en 2020–2024: 266–292 evaluables y 27–30 seleccionados, sin reducir thresholds;
- 2020 y 2021 obtuvieron **100% de cobertura de precios** para seleccionados + SPY + URTH;
- en la formación 2022, `CTXS` quedó seleccionada (rank 16) pero no existe precio de salida el 03-07-2023 porque Citrix fue adquirida y dejó de cotizar el 30-09-2022; la operación convirtió las acciones en derecho a recibir **104 USD cash/share**;
- el preregistro V1 exigía adjusted-open en el endpoint y 100% de coverage, sin survivor renormalization ni terminal-value fallback; por tanto el estudio se cierra **INCONCLUSIVE_PRICE_OR_COVERAGE**, no FAIL;
- no se introduce retrospectivamente el pago de 104 USD dentro de V1. Cualquier accounting delisting/corporate-action aware debe existir en un protocolo separado y no puede promocionarse con esta muestra ya consumida;
- resultado machine-readable: `validation-runs/diagnostics/core-outperformance-profitability-simfin-bridge-v1-result.json`;
- el SEC PIT estricto permanece **BLOCKED_DATA_ACCESS / outcomes unopened** y future-forward V1 permanece sellado a la espera del arranque 28-09-2026;
- producción continúa **LEGACY**.


---

Actualización 2026-09-27 — diagnóstico post-hoc delisting-aware del bridge SimFin:

- exclusivamente como **diagnóstico de arquitectura sobre muestra consumida**, se contabilizó CTXS con el cash merger consideration conocido de **104 USD/acción**, sin reinversión ni interés, después de que V1 ya hubiese quedado INCONCLUSIVE;
- esta regla terminal se definió después de observar el caso CTXS y por tanto **no tiene autoridad de validación/promoción**;
- ventana 01-07-2020 -> 01-07-2024: basket direct profitability total **+68,53%**, CAGR **13,9390%**; SPY **+87,03%**, CAGR **16,9444%**; URTH **+71,18%**, CAGR **14,3837%**;
- exceso post-hoc: **-3,0054 pp/año vs SPY** y **-0,4447 pp/año vs URTH** -> `POSTHOC_GROSS_EDGE_NOT_PRESENT`;
- periodos: +30,88% / -20,04% / +15,68% / +39,22% para candidate, frente a SPY +40,62% / -10,95% / +19,56% / +24,92%;
- la traducción value-weighted quedó dominada por megacaps: AMZN representó aprox. **50,3% / 45,9% / 42,0% / 36,7%** del basket en los cuatro periodos;
- interpretación metodológica: **no declarar fallida la señal Operating Profitability externa**, pero sí cerrar esta construcción stock-level directa/value-weighted como una política con mala transferencia económica en la muestra consumida;
- no retunear score, decil, pesos, equity floor ni añadir filtros sobre 2020-2024;
- evidencia: `validation-runs/diagnostics/core-outperformance-profitability-simfin-bridge-v1-posthoc-result.json`;
- siguiente investigación sólo puede ser una hipótesis distinta y congelada antes de outcomes fresh; producción permanece `LEGACY`.


---

Actualización 2026-09-27 — profitability capped policy + value intersection:

- `CORE_OUTPERFORMANCE_PROFITABILITY_CAPPED_POLICY_V1` quedó preregistrada y sellada **antes de outcomes future-forward** usando exactamente las mismas 46 acciones de Profitability V1; sólo cambia la política de pesos mediante cap externo del **5% por emisor** con redistribución pro-rata;
- no cambia score, ranking, universo ni señal. Referencia del cap: metodología pública MSCI Quality para control de concentración; producción sigue `LEGACY`;
- concentración prospectiva pre-outcome: max 5%, top-5 25%, top-10 49,39%, HHI 0,03472, effective N **28,80**, frente a effective N 4,44 del value-weight raw;
- cross-diagnostic sobre la muestra SimFin **ya consumida**, sin autoridad de promoción: raw CAGR 13,9390% -> capped 16,4654%; SPY 16,9444%; URTH 14,3837%;
- el cap recupera **+2,5264 pp/año** frente al raw y supera URTH en **+2,0818 pp/año**, pero sigue **-0,4790 pp/año vs SPY**; no se ajusta 5%/quintiles/pesos para cerrar esa diferencia;
- evidencia: `validation-runs/diagnostics/core-outperformance-profitability-capped-policy-historical-cross-diagnostic-2026-09-27.json`; la prueba limpia del cap sigue siendo el brazo future-forward aún **UNOPENED**;
- la hipótesis previa Candidate B `profitability × value` se abrió sólo de forma prospectiva, sin consultar sus retornos históricos: `CORE_OUTPERFORMANCE_PROFITABILITY_VALUE_FUTURE_FORWARD_V1`;
- snapshot 27-09-2026: 500 miembros -> 451 evaluables -> top quintile OP 91 + top quintile BM 91 -> **intersección exacta de 1 sola acción: CHTR**;
- CHTR queda al **100%** del signal replica; effective N = 1. El protocolo prohíbe ampliar quintiles, rank-sum o rescatar con vecinos tras ver el cross-section;
- V2 permanece sellada para diagnóstico future-forward, pero la **promoción queda bloqueada por concentración aunque eventualmente bata SPY/URTH**; CHTR ya pertenece a las 46 de V1 y puede reutilizar el mismo start price;
- archivos: `docs/CORE_OUTPERFORMANCE_PROFITABILITY_CAPPED_POLICY_V1_2026-09-27.md`, `...PROFITABILITY_VALUE_FUTURE_FORWARD_V1_2026-09-27.md`, snapshots/seals y evaluadores correspondientes;
- lectura retenida: profitability contiene información; la ponderación raw fue un problema importante; cap 5% mejora mucho la transferencia, pero todavía no acredita exceso conjunto frente a SPY+core. La intersección literal value×profitability 5×5 es demasiado estrecha como política Custodia.


---

Actualización 2026-09-27 — direct-stock profitability no viable + ex-US no generaliza:

- se auditó la ejecución exacta de las 46 acciones del basket profitability congelado con títulos enteros y la tarifa vigente de MyInvestor para acciones USA: 0,12% por operación con mínimo 3 € / máximo 25 € y 0,30% de cambio de divisa;
- la réplica directa exige aprox. **396.286 € sólo en la sleeve** para poder comprar al menos una acción de las 46 respetando los pesos congelados; a 5.000 € sólo 3 posiciones son ejecutables y a 10.000 €, 5;
- el modelo productivo actual de `brokerExecution.ts` no es suficiente para validar esta sleeve: usa el mínimo ETF de 1 € y no incorpora el coste FX al `totalCost`; producción no se modifica ahora;
- decisión metodológica: **FAIL_DIRECT_STOCK_IMPLEMENTATION_FOR_NORMAL_SLEEVE**. Es un FAIL de política/implementación, no de calidad de señal. La réplica future-forward raw permanece intacta como experimento;
- evidencia: `validation-runs/diagnostics/core-outperformance-profitability-direct-stock-implementation-2026-09-27.json`;

- se ejecutó después, exactamente como estaba preregistrado, `CORE_OUTPERFORMANCE_PROFITABILITY_EXUS_GENERALIZATION_V1`;
- Developed ex-US Big/Robust OP 2009-2014: CAGR **9,6855%** vs mercado ex-US **10,2713%** -> **-0,5858 pp/año**;
- Developed ex-US Big/Robust OP 2016-2021: CAGR **10,6934%** vs mercado ex-US **9,3268%** -> **+1,3667 pp/año**;
- el gate exigía exceso positivo en ambas ventanas; resultado **FAIL_GEOGRAPHIC_GENERALIZATION**;
- la rama ex-US se cierra sin abrir rescates Europe/Japan/Small+Big ni cambiar buckets/ventanas;
- la señal U.S. Operating Profitability conserva su PASS + confirmación temporal, pero ya no se puede describir como ventaja geográficamente generalizada bajo esta construcción;
- archivos: `docs/CORE_OUTPERFORMANCE_PROFITABILITY_EXUS_GENERALIZATION_V1_EXECUTION_2026-09-27.md`, input/result y runner reproducible;
- siguiente dirección: implementación empaquetada UCITS/fondo seleccionada por metodología, accesibilidad y costes antes de abrir su histórico objetivo; producción continúa **LEGACY**.


---

Actualización 2026-09-27 — checkpoint quality future-forward tras snapshot:

- HEAD de checkpoint: `382d7d3f3b57abf1c8f0728621a8c140f42adde0`;
- `CORE_OUTPERFORMANCE_PROFITABILITY_DIRECT_STOCK_IMPLEMENTATION_V1`: cerrado como **FAIL_DIRECT_STOCK_IMPLEMENTATION_FOR_NORMAL_SLEEVE**; la réplica exacta de 46 acciones requiere aprox. 396k EUR de sleeve para disponer de al menos una acción por target congelado;
- `CORE_OUTPERFORMANCE_PROFITABILITY_EXUS_GENERALIZATION_V1`: ejecutado bajo preregistro y cerrado **FAIL_GEOGRAPHIC_GENERALIZATION**; 2009-2014 = -0,5858 pp/año vs mercado ex-US y 2016-2021 = +1,3667 pp/año; no abrir rescates regionales;
- `CORE_OUTPERFORMANCE_PACKAGED_QUALITY_UCITS_V1`: candidato principal congelado por metodología/ejecutabilidad = iShares Edge MSCI USA Quality Factor UCITS ETF, ISIN IE00BD1F4L37, QDVB/Xetra/EUR; diagnóstico histórico no-blind 2017-2025: CAGR 13,8361% vs parent USA 14,7638% y URTH 12,8920%; estado **POST_SELECTION_PACKAGED_PARENT_EDGE_NOT_PRESENT**; no cambiar ETF para rescatar;
- `FUNDAMENTAL_QUALITY_FUTURE_FORWARD_V1`: protocolo y guard pre-outcome integrados; convención congelada = winsor 5/95 lineal `p*(n-1)`, z-score poblacional, 100 seleccionados, `QualityScore × market cap`, cap **5% por emisor**;
- descriptores fundamentales actuales capturados en dos partes para los 500 miembros del S&P 500; **347/500 evaluables**, sin abrir retornos;
- snapshot prospectivo congelado en `validation-runs/preregistration/fundamental-quality-future-forward-v1-snapshot.json`;
- snapshot: **100 acciones / 99 emisores**, max issuer 5%, top-5 25%, top-10 46,0156%, HHI 0,0292515, effective N **34,1863**;
- top ranks de quality antes de outcome incluyen FTNT, LII, AAPL, KLAC, IDXX, ADP, WSM, LRCX, ITW y MA; estos nombres y pesos están congelados y no se retunean;
- future outcomes continúan **UNOPENED**; producción sigue **LEGACY**;
- único trabajo que quedó pendiente al producirse una interrupción de sesión: completar y commitear el evaluador de checkpoints + capturador del primer common adjusted-open posterior al 27-09-2026, sin cambiar el snapshot.

---

Actualización 2026-09-27 — cierre de diseño FUNDAMENTAL_QUALITY_FUTURE_FORWARD_V1:

- **Estado vigente: DESIGN_AND_INFRASTRUCTURE_COMPLETE / PREPARED / START_NOT_CAPTURED / FUTURE_OUTCOMES_UNOPENED.** No resultado económico nuevo ni promoción.
- HEAD base comprobado: `8708155950912a0b6dd9e8ea6e48e414f4053397`. Commit de implementación/sellos/tests: `48b3b26192edc5f7eef55b187ea38212aa38636e`. El HEAD de cierre es el commit de main que contiene esta entrada (resolver `git rev-parse origin/main` después de fetch); no copiar el HEAD base como si siguiese vigente.
- Snapshot **intacto byte a byte**: `validation-runs/preregistration/fundamental-quality-future-forward-v1-snapshot.json`, SHA-256 `06ad777b20970fe8c957d9febe8ccadcbcc75ecbf08cc870cd600236488ab2f2`. 347/500 evaluables, 100 securities / 99 emisores, pesos iniciales suman 1, cap inicial 5%; ningún nombre, descriptor, score, rank o peso cambiado.
- Protocolo matemático y unit original conservados sin modificaciones. Nuevo sello: `validation-runs/preregistration/fundamental-quality-future-forward-v1-infrastructure-seal.json`, cubre snapshot, los dos ficheros de descriptores, protocolo, documentación, código y tests.
- Evaluador: `scripts/fundamentalQualityFutureForwardV1Evaluator.mjs`. Cesta buy-and-hold de pesos iniciales congelados, total return bruto USD; 3m/6m sólo descriptivos, 12m único gate. PASS máximo `PASS_PRIMARY_12M_SIGNAL_ONLY` exige 100% cobertura y retorno estrictamente superior a SPY y URTH; riesgo descriptivo no añade gates retrospectivos.
- Métricas: total return, CAGR equivalente ACT/365,25, volatilidad diaria muestral anualizada sqrt(252), drawdown diario, Sharpe con risk-free **cero diario idéntico** para las tres curvas (referencia research, no cash económico). No costes ni fiscalidad ni ejecutabilidad implícitos.
- Capturador: `scripts/fundamentalQualityFutureForwardV1Start.mjs`; CLI `scripts/fundamentalQualityFutureForwardV1Live.mjs`. Primer common tradable session posterior a 2026-09-27, adjusted open = raw open × adjusted close / raw close de la misma sesión completada. No fecha manual, no fallback parcial, no survivor renormalization.
- Las ausencias del proveedor no permiten saltar al día siguiente; sólo una suspensión de sesión completa acreditada puede demostrar que un día anterior no era común. Cierres extraordinarios no previstos quedan bloqueados. Calendario oficial programado congelado hasta 2027-12-31.
- Para no mezclar bases de ajuste por dividendos, outcomes usan el adjusted open inicial y la serie completa del mismo vintage; raw open/close iniciales deben coincidir con el punto cero sellado. No se cambia el start. Split/revisión incompatible => bloqueo.
- Persistencia create-only en `replay-results/validation-runs/fundamental-quality-future-forward-v1/`, con apertura durable previa a consultas, respuestas/cache por símbolo, manifest/input y objeto `start` con hash atómico. No se sobrescribe inicio ni checkpoint; readback obligatorio; `.runtime` no es autoridad. No requiere modificar helpers ni jobs de otras investigaciones.
- Corporate actions: **formalmente bloqueado el accounting de cash mergers, stock mergers, delistings, ticker changes, spin-offs y splits** hasta un handler genérico causal separado, congelado antes de conocer el evento. Regla común de admisión: `scripts/researchCorporateActionsFailClosedV1.mjs`. No terminal values inventados ni CTXS usado para validación.
- Cada captura/checkpoint requiere revisión REAL de eventos de las 102 identidades, con fechas/fuentes/hashes; Yahoo vacío no acredita ausencia de eventos. Sólo dividendos ordinarios vía total-return del proveedor están admitidos. Si falta esa revisión, el runner bloquea antes de precios.
- Comprobaciones PASS: unit matemático original; **22 grupos de tests** de infraestructura (hash, inmutabilidad, calendario/DST, causalidad/madurez, captura, huecos/duplicados, REAL/identidad, rebasing, gate exclusivo 12m, métricas, corporate actions y persistencia mock); coreArchitectureV1; historicalInstrumentMaster; researchValidationRuntime; **TypeScript completo `npm run lint`**.
- Ejecución real hoy del capturador: **WAITING_FOR_COMPLETED_SESSION**, `startCaptured=false`, `outcomesState=UNOPENED`, **0 llamadas de mercado**. Los precios artificiales sólo existen en unit fixtures aislados, nunca como evidencia del estudio.
- Evidencia de comandos/exit codes/stdout y hash de sello: `validation-runs/diagnostics/fundamental-quality-future-forward-v1-design-verification-2026-09-27.json`.
- Documento operativo completo, contratos de inputs, fechas, cálculos, límites y comandos: `docs/FUNDAMENTAL_QUALITY_FUTURE_FORWARD_V1_INFRASTRUCTURE_2026-09-27.md`.
- **Primer momento permitido de lectura:** 2026-09-28 22:00 UTC (2026-09-29 00:00 Europe/Madrid), deliberadamente después del cierre cash. No se ha anticipado ni capturado precio del 28. No existe proceso/background ni automatización creada.
- **Blockers operativos reales:** maduración de la sesión, `GITHUB_REPLAY_SYNC_TOKEN` ausente en el runtime actual, revisión REAL de corporate actions por rango/102 identidades, disponibilidad completa de precios REAL. La rama replay-results debe ser accesible; no sustituir persistencia durable por éxito local.
- **Siguiente acción permitida:** a partir de la hora anterior, obtener/auditar la revisión real y ejecutar `node scripts/fundamentalQualityFutureForwardV1Live.mjs start --review-dir <directorio-real>` desde el runtime con persistencia habilitada. Si falta un requisito, conservar BLOCKED/WAIT, no pedir al usuario ejecutar manualmente pruebas ni inventar el start. Después sólo checkpoints a 3/6/12 meses desde el start legítimo; endpoints previstos si éste es el 28: 2026-12-28, 2027-03-29, 2027-09-28. Nunca abrirlos antes de completar su sesión.
- Las aperturas futuras se registrarán en marcadores durables nuevos; el `outcomeOpened:false` del snapshot permanece como declaración histórica pre-outcome y no se reescribe.
- **Ramas cerradas preservadas:** U.S. Operating Profitability conserva PASS de señal + confirmación; réplica directa raw/46 acciones cerrada por transferencia/ejecución; cap 5% no retuneado sobre 2020-2024; ex-US FAIL_GEOGRAPHIC_GENERALIZATION sin rescates; Profitability × Value (CHTR 100%) bloqueada por concentración; UCITS IE00BD1F4L37/QDVB conserva POST_SELECTION_PACKAGED_PARENT_EDGE_NOT_PRESENT, sin cambio de ETF. No se reejecutaron sus estudios económicos.
- No cambios en `src/`, `server/`, CORE_ARCHITECTURE_V1, replay/NEXT_OPEN, Forward Risk, broker ni allocation. Producción **LEGACY**, `productionAuthority=false`, `promotionAllowed=false`.

---

Actualización 2026-09-28 — pruebas económicas de consistencia / objetivo del usuario 80%:

- Base main verificada: `0015935ddedbc9c4822a652f8f8a18287659a7a9`. Nueva auditoría `CORE_OUTPERFORMANCE_HIT_RATE_AUDIT_2026_09_28`, cálculo de frecuencia sobre evidencia ya consumida, sin reejecutar selecciones ni rescatar ramas cerradas. No es un nuevo backtest PIT de las 100 acciones.
- Se define «vez» como periodo completo de 12 meses; 80% es objetivo descriptivo pedido por el usuario, no cambio retroactivo de gates sellados. No equivale a probabilidad futura acreditada, frecuencia de operaciones ganadoras ni retorno absoluto positivo.
- Cobertura: OP académico 72+72 meses en bloques 2009–2014/2016–2021; SPY completo en ambos; URTH completo sólo 2016–2021 (no existía al inicio del primer bloque). ETF congelado 9/9 años; SimFin consumido 4/4 intervalos con caveat post-hoc CTXS conservado. Caché nueva de benchmarks REAL: 227 observaciones históricas, sin precios futuros.
- OP académico 2009–2014: **2/6 años baten SPY (33,33%)**. 2016–2021: **4/6 SPY (66,67%), 6/6 URTH (100%), 4/6 ambos**. Agregado de frecuencias: **6/12 SPY (50%)**, aunque 11/12 años fueron positivos en términos absolutos. No encadenar riqueza atravesando 2015 ausente.
- Todas las ventanas móviles de 12m dentro de cada bloque: 2009–2014 **17/61 SPY (27,87%)**; 2016–2021 **42/61 SPY (68,85%), 52/61 URTH (85,25%), 41/61 ambos (67,21%)**. Son ventanas solapadas/dependientes, no 61 años independientes.
- ETF Quality ya congelado IE00BD1F4L37, 2017–2025: **3/9 SPY (33,33%), 6/9 URTH (66,67%), 2/9 ambos (22,22%)**. No cambiar ETF ni diseño tras estas cifras.
- Implementación SimFin consumida raw **1/4 ambos (25%)**, cap5 **2/4 (50%)**; sólo lectura de resultados guardados. Direct-stock sigue cerrado y no se ha revalidado accounting CTXS ni retuneado cap/señal.
- Hallazgo de comparabilidad: antiguo URTH académico usaba 2016-01-04 close, mientras candidate incluía enero completo. Esta auditoría usa 2015-12-31: candidate CAGR20,7995%, SPY17,2757%, URTH13,9457%. Los artefactos antiguos no se reescriben. Antiguo parent empaquetado era S&P500 **UCITS**, no SPY; se conservan por separado.
- Advertencia de datos: AdjustedClose de Wolfram y NAV oficial no coinciden exactamente; causa no completamente reconciliada. Conteos anuales URTH contrastados con NAV oficial coinciden (6/6 académico reciente, 6/9 ETF); rolling sigue dependiente del proveedor. No convertir diferencias de convención en alpha.
- Conclusión: **NO_80PCT_STABLE_IMPLEMENTABLE_EDGE_DEMONSTRATED**. El buen 100%/85,25% reciente contra URTH conserva interés como señal académica, pero no acredita la política Custodia ni generalización temporal. No borrar el PASS académico previo: CAGR y frecuencia contestan preguntas diferentes.
- Backtest histórico exacto de Fundamental Quality: **BLOCKED_MISSING_HISTORICAL_PIT_DESCRIPTOR_PANEL**, 0 paneles de formación completos en la evidencia revisada. Los 347 descriptores current y 100 seleccionados prospectivos no prueban ROE/D-E/market-cap/as-filed/EPS de cada fecha histórica. No trasladar cartera actual al pasado. Faltan vintages, seis anchors causales por formación y accounting histórico completo; no es un FAIL económico de esa hipótesis.
- Pruebas PASS: 10 unit tests nuevos, verificación aritmética independiente por log-returns/endpoints/conteos, unit Quality original, 22 grupos de infraestructura/sellos, coreArchitectureV1 y TypeScript completo (`npm run lint`). Sin Actions ni subagentes.
- Archivos: `scripts/coreOutperformanceHitRateAudit.py`, `tests/coreOutperformanceHitRateAudit.unit.py`, `docs/CORE_OUTPERFORMANCE_HIT_RATE_AUDIT_2026-09-28.md`, input/result/verification `validation-runs/diagnostics/core-outperformance-hit-rate-*2026-09-28.json`.
- Siguiente paso permitido: obtener/auditar panel histórico causal para una réplica histórica especificada aparte antes de outcomes; no requiere esperar un año si se resuelve la deuda de datos. La prueba prospectiva se conserva sin cambios: **START_NOT_CAPTURED / FUTURE_OUTCOMES_UNOPENED** en esta sesión de madrugada; no se ejecutó collector ni evaluator live. No hay automatización creada.
- Snapshot, protocolo, pesos, fechas y sellos future-forward intactos. Todas las ramas cerradas siguen cerradas. Producción **LEGACY**, `productionAuthority=false`.

---

Actualización 2026-09-28 — nueva prioridad autorizada: gráficos/liderazgo sectorial, preservar Quality:

- Usuario pide una dirección fundamentada en literatura y un plan listo para implementar/ejecutar desde otro chat, con bajo coste de tokens. No se promete encontrar rentabilidad mediante búsqueda indefinida.
- Base comprobada `c282d73ec920d3bde55466c36284ad8e41195956`. Plan canónico: `docs/CORE_OUTPERFORMANCE_PRICE_DISCOVERY_PLAN_2026-09-28.md`; handoff: `docs/CORE_OUTPERFORMANCE_PRICE_DISCOVERY_HANDOFF_2026-09-28.md`.
- Revisión primaria completada: Lo/Mamaysky/Wang sobre información de patrones; George/Hwang máximos52w; Hong/Jordan/Liu componente industrial; trend following AQR con límites de transferencia; Novy-Marx sobre múltiples señales; PEAD con evidencia histórica y contraevidencia contemporánea. No pruebas basadas en testimonios de traders.
- Candidata **SECTOR_52W_HIGH_LEADERSHIP_V1**: adaptación long-only de cercanía a máximos a los nueve ETF sectoriales originales de1998. `close/max252` a cierre mensual, top3 (=ceil30%×9), desempate por ticker; pesos por frecuencia entre seis selecciones mensuales/18, rebalanceo NEXT_OPEN. No se modifica EntryTiming ni slopes productivos.
- Existe diseño JSON + seal documental en `validation-runs/preregistration/sector-52w-high-leadership-v1-design*.json`. **Estado: DESIGN_FROZEN / IMPLEMENTATION_PENDING / ECONOMIC_NOT_RUN**. El sello de ejecución deberá incluir el código/tests antes de precios; el sello documental no lo sustituye.
- Diagnóstico2013–2018 y replicación2019–2025, fronteras por primer common open del año sucesor. Mercados ya consumidos, sin claim fresh/blind. Regla/gates congelados antes de calcular nueva cartera; rendimientos sectoriales2019 fueron visibles incidentalmente en documentación de instrumentos.
- Comparadores SPY+URTH, basket9 equal-weight y ablación12-2 misma construcción. Ablación no promocionable ni reapertura momentum cerrado. Slopes/rupturas sólo descriptivos; no ajustes tras outcomes. 80% conjunto anual por bloque se informa separado del gate económico.
- Sólo tras complete coverage/accounting y exceso económico/riesgo frente a benchmarks/control con stress fijo de costes, replicación sin cambios. Sólo después economía real UCITS/broker/FX/impuestos/capital y eventual revisión research/shadow. ETF USA no se presentan como producto retail español disponible.
- Alternativa ortogonal PEAD conservada a nivel literatura/inventario de datos, sin outcomes ni fallback automático. No combinaciones Quality×breakout ad hoc.
- Calidad corporativa/Profitability conservan avances de señal; el FAIL de slopes20/60 en15 episodios no invalida todo análisis técnico. Tampoco permite retunear aquella política. Ramas cerradas, snapshots, sellos e infraestructura prospectiva permanecen intactos.
- Siguiente acción: el chat ejecutor debe implementar/tests/seal/preflight/diagnóstico siguiendo el plan; no entregar otro plan, no pedir al usuario ejecutar el Centro. Si hay bloqueo, registrar causa exacta y parar sin inventar precios ni reducir cobertura.
- Cambios de esta sesión sólo documentación/especificación; comprobados hashes y coherencia del diseño. **No se ejecutó backtest nuevo ni se capturó inicio prospectivo.** Producción LEGACY, authority=false. No Actions/subagentes ni automatización.


---

Actualización 2026-09-28 — SECTOR_52W_HIGH_LEADERSHIP_V1 implementada, bloqueada antes de outcomes:

- diseño canónico seguido sin replantear: `docs/CORE_OUTPERFORMANCE_PRICE_DISCOVERY_PLAN_2026-09-28.md` + handoff; candidata `SECTOR_52W_HIGH_LEADERSHIP_V1`;
- implementación research-only añadida: `scripts/sector52WeekHighLeadershipV1Protocol.mjs` y `scripts/sector52WeekHighLeadershipV1Live.mjs`; tests `tests/sector52WeekHighLeadershipV1.unit.mjs` y `tests/sector52WeekHighLeadershipV1.causal.unit.mjs`;
- semántica congelada preservada: nueve Select Sector originales; max252 causal incluido t; top3; empate ticker ASCII; seis votos /18; monthly NEXT_OPEN; equal-weight9; ablación 12-2 congelada antes de outcomes como close[t-2]/close[t-12]-1; stress 10/20 pb/side; gates/riesgo/hit-rate/bootstrap del plan;
- sello de ejecución pre-outcome: `validation-runs/preregistration/sector-52w-high-leadership-v1-execution-seal.json`; `economicResult=NOT_RUN`, `outcomesOpened=false`;
- exact protocol ejecutado en el runtime JS disponible: **13 checks PASS**, marker `SECTOR_52W_HIGH_LEADERSHIP_V1_PROTOCOL_RUNTIME_PASS`; se corrigió únicamente un fixture de prefix-invariance que cortaba artificialmente a mitad de mes; protocolo económico no cambió;
- limitación del chat: **no existe shell/Codespace expuesto**, por lo que Node CLI/npm/tsc no se ejecutaron y no se declaran PASS;
- fuente primaria Yahoo del proveedor existente: **BLOCKED_CURRENT_CHAT_RUNTIME**; acceso directo al endpoint no disponible desde las herramientas actuales;
- fallback Wolfram `REAL_SECONDARY` se congeló antes de outcomes, incluido guard de reconciliación oficial <= **0,20 pp/año** frente a NAV y Market Value State Street a 10 años para los 9 sectores;
- preflight corto Wolfram: 11/11 símbolos, 9 sesiones comunes, NYSE, adjusted-open reconstruido coincide con `rawOpen × adjustedClose/rawClose` a precisión de coma flotante;
- reconciliación oficial 31-08-2026: PASS sólo XLF/XLI/XLP/XLV; FAIL XLB/XLE/XLK/XLU/XLY. Los cinco FAIL coinciden exactamente con los cinco Select Sector sometidos por State Street a split 2:1 efectivo 05-12-2025; se registra incompatibilidad de ajuste no resuelta y **no se corrige post-hoc**;
- estado de ejecución: **INCONCLUSIVE_DATA_RECONCILIATION**; diagnóstico 2013-2018 **NO ABIERTO / NO CALCULADO**; replicación 2019-2025 **NO ABIERTA / NO CALCULADA**; no existe CAGR/hit-rate/gate económico válido de la candidata;
- evidencia: `validation-runs/diagnostics/sector-52w-high-leadership-v1-preflight-2026-09-28.json` y `docs/SECTOR_52W_HIGH_LEADERSHIP_V1_EXECUTION_2026-09-28.md`;
- siguiente acción permitida: ejecutar **sin modificar** la implementación sellada en un runtime donde funcione el proveedor Yahoo primario; si falta reconciliación/cobertura/accounting, conservar INCONCLUSIVE. No cambiar signal/window/top3/votes/costs para rescatar;
- Quality/Profitability y sus snapshots/sellos permanecen intactos; producción continúa **LEGACY**, `productionAuthority=false`, sin integración productiva.


---

Actualización 2026-09-28 — SECTOR_52W_HIGH_LEADERSHIP_V1 integrada en ResearchValidationCenter:

- aclaración del bloqueo anterior: `INCONCLUSIVE_DATA_RECONCILIATION` describía exclusivamente el runtime de ChatGPT, donde Yahoo primario no era accesible y Wolfram fue rechazado como fallback económico. **No es el runtime previsto de ejecución final**;
- la candidata está ahora integrada como job local de la propia app: `sector-52w-high-leadership-v1` en `ResearchValidationCenter`, botón **Ejecutar diagnóstico 52W**;
- backend: `server/researchValidationRoutes.ts`; UI: `src/components/ResearchValidationCenter.tsx`; ejecución marcada `LOCAL_APP_BACKEND`, sin IA ni GitHub Actions;
- cadena del job: guard protocolo -> guard causal/prefix -> guard parser/identidad Yahoo -> guard runtime -> guard `CORE_ARCHITECTURE_V1` -> `npm run lint` -> descarga/caché Yahoo REAL -> runner económico;
- Yahoo REAL local: `scripts/sector52WeekHighLeadershipV1YahooInput.mjs`; descarga 2011-07-01 -> 2026-01-07, exige ETF/USD/identidad, adjusted open = raw open × adjClose/rawClose, cobertura completa y cachea raw bajo `.runtime/sector-52w-high-leadership-v1/yahoo`;
- el primer input válido se congela en `validation-runs/diagnostics/sector-52w-high-leadership-v1-input.json`; ejecuciones posteriores lo reutilizan y no refrescan la muestra histórica;
- runner `scripts/sector52WeekHighLeadershipV1Live.mjs` completado: calendario de ejecución sectorial conserva señal de diciembre para frontera enero; common calendar incluye la sesión sucesora real; calcula 10 y 20 pb/lado, pero gate de continuidad sólo usa **20 pb/lado**;
- diagnóstico 2013-2018 siempre se ejecuta primero; replicación 2019-2025 sólo se calcula si el gate diagnóstico 20 pb pasa. Resultado previo, si existe, se reutiliza sin recomputar;
- estadística corregida al plan: bootstrap pareado circular 12 meses, 2.000 réplicas, seed 20260928, sobre el mínimo del exceso CAGR vs SPY/URTH; límite inferior unilateral 95% >0 requerido en ambos bloques tras gates;
- slopes20/60/120, aceleración, breakout20 y breakout252 se guardan sólo como descriptivos; no afectan selección/pesos. Fórmula de slopes replica la de `strategyConsensusEngine`; breakout252 excluye t;
- exact protocol vuelto a ejecutar en el runtime JS de este chat tras las correcciones: **15 checks PASS**; esto no sustituye los guards Node/npm del job local;
- sello de ejecución regenerado después de integrar Yahoo, runner, tests, route y UI: `validation-runs/preregistration/sector-52w-high-leadership-v1-execution-seal.json`;
- evidencia de integración: `validation-runs/preregistration/sector-52w-high-leadership-v1-local-job.json`;
- estado económico en main: **READY_LOCAL_APP_EXECUTION / NOT_RUN**; diagnóstico y replicación siguen **UNOPENED** en el repositorio;
- siguiente acción normal: sincronizar/usar este HEAD en la app local, abrir **Validación de investigación** y pulsar una sola vez **Ejecutar diagnóstico 52W**. No ejecutar scripts manualmente;
- Quality/Profitability se conservan; producción productiva sigue **LEGACY**, sin cambio en `CORE_ARCHITECTURE_V1` ni autoridad productiva.


---

Actualización 2026-09-28 — primer run 52W inválido técnicamente; fix de rotación:

- primera ejecución local del job `sector-52w-high-leadership-v1`: backend/job terminó, pero el resultado económico reportado como `FAIL_DIAGNOSTIC` **NO ES VÁLIDO**;
- evidencia observada: candidata 52W y control 12-2 devolvieron `null` en total return/CAGR/vol/drawdown/Sharpe, además de `null` en costes/turnover/HAC, mientras SPY/URTH/equal9 sí fueron finitos; esto identifica contaminación `NaN` serializada como `null`;
- root cause confirmado en código: al rotar una cartera mensual, `simulate` pedía opens sólo de los nuevos targets. Una posición que salía de cartera no tenía precio de apertura para ser valorada/vendida en `rebalanceAtOpen`, generando `undefined -> NaN`. Equal9 no sufría el bug porque siempre mantiene los nueve sectores;
- clasificación correcta del primer run: **TECHNICAL_INVALID_NO_ECONOMIC_VERDICT**. No usar su `FAIL_DIAGNOSTIC` como evidencia contra la señal;
- reparación técnica, sin retuning: el rebalanceo usa ahora la unión de **holdings actuales + nuevos targets**; precios/costes/equity no finitos hacen hard-fail; el runner rechaza bloques económicos no finitos antes de gates;
- el runner detecta el resultado local inválido existente, lo archiva como `sector-52w-high-leadership-v1-result-invalid-technical-v1.json` y recalcula usando **el mismo input Yahoo congelado**, sin refrescar datos ni cambiar política;
- test añadido para rotación explícita A/B -> B/C y para precio faltante de una posición saliente; checks dirigidos en runtime JS: PASS;
- evidencia durable: `validation-runs/diagnostics/sector-52w-high-leadership-v1-first-run-technical-invalid-2026-09-28.json`;
- metodología: diagnóstico histórico ya **OPENED/CONSUMED como diagnóstico técnico**, sin autoridad de promoción; replicación 2019-2025 sigue **UNOPENED** porque nunca fue calculada. La reparación no cambia señal, top3, seis votos, fechas, costes ni gates;
- execution seal actualizado tras el fix; producción sigue **LEGACY**;
- siguiente acción: sincronizar al HEAD corregido y volver a pulsar **Ejecutar diagnóstico 52W** una sola vez. El job reutilizará el mismo input Yahoo y sólo abrirá replicación si el diagnóstico válido pasa.


---

Actualización 2026-09-28 — SECTOR_52W_HIGH_LEADERSHIP_V1 R3 técnica validada; dos exports anulados:

- **No considerar válidos** ninguno de los dos exports locales de las 19:25 y 19:33: ambos reportaron `FAIL_DIAGNOSTIC` con candidata 52W y control 12-2 completamente `null` en economics; ambos usan el mismo input Yahoo hash `35d30e16609099e0d852e744753fd74edd0989126931174608113f6b242b825f` y ninguno reporta `implementationRevision`;
- clasificación canónica: **BOTH_RUNS_TECHNICAL_INVALID_NO_ECONOMIC_VERDICT**. Diagnóstico histórico quedó abierto/consumido sólo como diagnóstico técnico; **replicación 2019-2025 continúa UNOPENED**;
- root cause primario: durante una rotación mensual se pedían opens sólo para nuevos targets; un holding saliente quedaba sin precio de apertura, propagando `NaN -> null`. Equal9 no lo mostraba porque conserva siempre los nueve sectores;
- la segunda ejecución devolvió el mismo resultado lógico inválido, por lo que no constituye evidencia de que el runner reparado hubiera sido ejecutado;
- revisión técnica vigente: **`SECTOR_52W_HIGH_LEADERSHIP_V1_VALIDATED_R3_2026_09_28`**. Todo resultado futuro debe incluir exactamente ese fingerprint; un resultado sin revisión o con otra revisión se archiva/recalcula y no se acepta;
- reparación R3 sin retuning: union(current holdings,new targets) para opens; hard-fail en precios/equity/costes no finitos; hard-fail de bloques económicos no finitos antes de gates; convención mensual que incluye coste inicial; clasificación separada de bootstrap y objetivo observado 80%;
- reporting completado según plan: worst12m, tamaño medio de victoria/pérdida relativa, pérdida relativa máxima, concentración/HHI, meses/años y turnover;
- E2E automático **antes de Yahoo** integrado en ResearchValidationCenter: ejecuta el runner real con (a) fixture de rotación + resultado inválido preexistente que debe archivarse y (b) fixture fuerte que debe pasar diagnóstico, abrir replicación, pasar gates, bootstrap y objetivo 80%;
- el job también exige antes del runner real: revision guard, unit/causal/Yahoo parser, corporate-actions unit, NAV unit, runtime integration, core architecture y TypeScript;
- corporate actions REAL: raw cache Yahoo hash-check + eventos; se exige el set oficial de splits 2:1 del 05-12-2025 en XLB/XLE/XLK/XLU/XLY y continuidad compatible con la convención Yahoo de OHLC ya split-adjusted;
- reconciliación Yahoo/NAV REAL: antes del backtest, CAGR AdjustedClose 2016-08-31 -> 2026-08-31 de cada uno de los 9 sectores debe estar dentro de **±0,20 pp/año** de NAV **y** Market Value oficiales State Street al 31-08-2026; un fallo bloquea el estudio antes de economía;
- pruebas propias en Node v22.16.0/mirror del runner: rotación 72 eventos/33 cambios de composición, control 12-2 con 36 rotaciones, todas las métricas finitas; escenario fuerte abre replicación y pasa gates/bootstrap/80%; convención mensual con coste inicial PASS; corporate-actions unit PASS; NAV unit PASS;
- limitación honesta: el contenedor de ChatGPT no puede clonar GitHub por DNS ni ejecutar el backend local del usuario/Yahoo cache; por eso el **E2E exacto del repo** es ahora un paso obligatorio dentro del job local **antes de descargar/abrir economía REAL**, no una prueba manual delegada al usuario;
- sello R3: `validation-runs/preregistration/sector-52w-high-leadership-v1-execution-seal.json`; local job R3: `validation-runs/preregistration/sector-52w-high-leadership-v1-local-job.json`; evidencia de invalidación: `validation-runs/diagnostics/sector-52w-high-leadership-v1-first-run-technical-invalid-2026-09-28.json`;
- **no pedir al usuario otra ejecución como mecanismo de testing**. Estado: `NO_VALID_ECONOMIC_VERDICT`; producción continúa **LEGACY**, sin autoridad productiva ni cambios en la cadena de decisión.


---

Actualización 2026-09-28 — SECTOR_52W_HIGH_LEADERSHIP_V1 R3 cierre técnico PASS:

- revisión vigente: `SECTOR_52W_HIGH_LEADERSHIP_V1_VALIDATED_R3_2026_09_28`;
- los dos exports anteriores continúan **ANULADOS / NO ECONOMIC VERDICT**; replicación 2019-2025 permanece **UNOPENED**;
- verificación técnica adicional ejecutada sobre los blobs exactos actuales de `main`:
  - protocolo exacto: **PASS 16 checks**;
  - runner exacto evaluado con fixture de rotación: **72 eventos / 22 composiciones distintas / economics finitos**;
  - fixture fuerte: diagnóstico **PASS**, replicación **PASS**, bootstrap lower bound > 0 en ambos bloques, hit-rate observado conjunto **100%/100%**;
  - corporate-actions guard exacto: **PASS**, caso deliberadamente roto rechazado;
  - NAV guard exacto: **PASS**, referencia oficial exacta pasa y +25 pb falla con tolerancia ±0,20 pp/año;
  - integración del job: todos los pasos presentes y ordenados; **E2E antes de Yahoo**; UI muestra rev. técnica 3 + implementationRevision;
- evidencia machine-readable: `validation-runs/diagnostics/sector-52w-high-leadership-v1-r3-technical-verification-2026-09-28.json`;
- estado técnico: **PASS_R3_TECHNICAL_VERIFICATION_READY_FOR_SINGLE_REAL_ECONOMIC_RUN**;
- limitación restante: ChatGPT no puede ejecutar el backend local/Yahoo cache del usuario; por ello el único paso externo pendiente es **una ejecución REAL** del job local, no otra prueba manual;
- siguiente acción permitida: sincronizar al HEAD vigente y ejecutar **una sola vez** `Precio · liderazgo sectorial 52W · V1 · rev. técnica 3`. El job ejecuta revisión/unit/causal/E2E/runtime/arquitectura/TypeScript/corporate-actions/NAV antes de economía;
- producción continúa **LEGACY** y no se autoriza retuning.


---

Actualización 2026-09-28 — SECTOR_52W_HIGH_LEADERSHIP_V1 diagnóstico económico válido FAIL:

- ejecución válida recibida con `implementationRevision=SECTOR_52W_HIGH_LEADERSHIP_V1_VALIDATED_R3_2026_09_28`, provider `YAHOO_FINANCE` e input hash congelado `35d30e16609099e0d852e744753fd74edd0989126931174608113f6b242b825f`;
- estado canónico: **FAIL_DIAGNOSTIC**. Éste sí sustituye a los dos exports técnicos inválidos anteriores;
- diagnóstico 20 pb/lado, 2013-01-02 -> 2019-01-02:
  - candidata CAGR **10,1157%**;
  - SPY **11,3116%** => exceso **-1,1959 pp/año**;
  - URTH **7,1922%** => exceso **+2,9235 pp/año**;
  - basket9 equiponderado **10,2581%** => exceso **-0,1424 pp/año**;
  - control sector 12-2 **9,4761%** => V1 52W mejora **+0,6396 pp/año** frente al control, pero no supera los hurdles primarios;
  - max drawdown candidata **-20,5044%** vs URTH **-18,8925%** => gate de drawdown FAIL;
  - Sharpe candidata **0,8181** vs URTH **0,5329** => gate Sharpe PASS;
  - hit-rate anual conjunto SPY+URTH: **2/6 = 33,33%**;
  - selector incremental vs basket9 HAC12: alpha mensual **-0,0476%**, t-stat **-0,609**, sin evidencia de valor incremental;
  - turnover sobre capital inicial **24,2626x**; coste a 20 pb/lado **0,0485253**, reconciliación aritmética exacta;
- gates 20 pb: FAIL vs SPY, PASS vs URTH, FAIL vs basket9, FAIL drawdown, PASS Sharpe => gate conjunto FAIL;
- incluso a 10 pb/lado sigue FAIL vs SPY y drawdown; no existe rescate por coste bajo;
- conforme al preregistro: **replicación 2019-2025 NO SE ABRE**; `statistics=null`; `userFrequencyTarget=null`;
- interpretación metodológica: no declarar inútil toda la información de máximos/sector; esta política long-only concreta no demuestra ventaja suficiente frente al core/controles. El ligero diferencial frente a 12-2 no autoriza retuning;
- `SECTOR_52W_HIGH_LEADERSHIP_V1` queda **CERRADA / NO RETUNE / NO V2 PARAMÉTRICA** sobre estas muestras;
- resultado canónico: `validation-runs/diagnostics/sector-52w-high-leadership-v1-result.json`;
- producción continúa **LEGACY**; Quality/Profitability se conservan sin cambios;
- siguiente línea permitida: hipótesis **materialmente distinta**, con preregistro propio. Prioridad de estudio: PEAD / reacción tardía a sorpresa de resultados, empezando por demostrar disponibilidad causal de evento + consenso previo + before/after-market antes de cualquier outcome.


---

Actualización 2026-09-28 — transición a PEAD source audit V1:

- `SECTOR_52W_HIGH_LEADERSHIP_V1` permanece **CLOSED / FAIL_DIAGNOSTIC / NO RETUNE**; job 52W archivado en `ResearchValidationCenter` para impedir relanzamientos accidentales;
- siguiente familia materialmente distinta: PEAD / reacción tardía a sorpresa de resultados; no hereda parámetros ni muestras de 52W;
- antes de cualquier backtest se ha congelado `PEAD_EARNINGS_SOURCE_AUDIT_V1`: sólo audita si existe materia prima causal suficiente, **sin descargar precios ni outcomes**;
- plan: `docs/CORE_OUTPERFORMANCE_PEAD_SOURCE_AUDIT_PLAN_2026-09-28.md`;
- fuente prevista: EODHD Calendar Earnings + S&P500 HistoricalTickerComponents `GSPC.INDX`, reutilizando infraestructura PIT ya existente;
- contrato documental EODHD revisado: `report_date`, `before_after_market`, EPS `actual`, consenso `estimate`, `difference`, `percent`; EODHD describe el estimate como previo al release, pero no se asume un archivo de vintages de consenso con autoridad prospectiva;
- ventana source-audit congelada: **2024-01-15 -> 2024-03-15**; no se examinan retornos;
- gates congelados antes del feed: >=200 eventos S&P500 PIT, >=70% timing conocido, >=70% actual+consenso, >=150 causalmente utilizables, 0 duplicados, 0 inconsistencias materiales de `actual-estimate`;
- tolerancia de diferencia EPS congelada: `max(0,005; 0,01% relativo)`;
- parser/audit: `scripts/peadEarningsSourceAuditV1.mjs`; unit: `tests/peadEarningsSourceAuditV1.unit.mjs`;
- fixture exacto de parser ejecutado en runtime JS: **PASS**, 220/220 eventos PIT/causales; discrepancia deliberada rechazada;
- job integrado: `pead-earnings-source-audit-v1` / **PEAD · auditoría causal de datos · V1**; ejecuta unit -> runtime guard -> core architecture -> TypeScript -> audit EODHD REAL;
- 52W se movió a histórico del Centro de validación con estado `FAIL_DIAGNOSTIC · cerrado`;
- sello pre-live: `validation-runs/preregistration/pead-earnings-source-audit-v1-seal.json`; `economicOutcomesOpened=false`, `priceOutcomesFetched=false`, señal/política económica todavía NO congeladas;
- limitación operativa real: `EODHD_API_KEY` está sólo en el backend local y no es accesible desde este chat. No pedir/pegar secretos; el audit live debe correr dentro del backend local cuando corresponda;
- si el audit live devuelve `INCONCLUSIVE_SOURCE_CAUSALITY`, PEAD se bloquea sin abrir precios. Sólo un `PASS_SOURCE_CAUSALITY_READY_FOR_SIGNAL_PREREGISTRATION` permite diseñar/congelar la prueba predictiva;
- producción continúa **LEGACY**, sin cambios en la cadena productiva.


---

Actualización 2026-09-29 — ResearchValidationCenter simplificado a una única línea activa visible:

- problema corregido: el Centro había acumulado demasiadas tarjetas simultáneas aunque varias investigaciones sólo estuvieran bloqueadas, esperando ventana o recopilando evidencia en paralelo;
- inventario técnico en `server/researchValidationRoutes.ts`: 27 definiciones históricas/operativas acumuladas; la evidencia y runners se conservan, pero **no deben equivaler a 27 elementos visibles**;
- regla de producto desde ahora: **máximo una investigación `CURRENT` visible en ResearchValidationCenter**;
- línea activa visible actual: `pead-earnings-source-audit-v1` / PEAD · auditoría causal de datos · V1;
- `fundamental-quality-valuation-broad-pit-v1`, `phase6-forward-risk-context-stage-a-r2-readiness` y `quality-allocation-dynamic-future-forward-v1` pasan a `PARKED`: conservan implementación, estado y posibilidad de retomarse, pero no aparecen como tarjetas ni botones en la pantalla principal;
- los jobs cerrados continúan `ARCHIVED` dentro del histórico colapsado; no se duplican pantallas ni motores;
- guard añadido en `tests/researchValidationRuntime.unit.ts`: exige exactamente **1** `visibility: 'CURRENT'` y mantiene líneas paralelas como `PARKED`;
- esta simplificación es de superficie/UI y priorización; no cambia resultados, muestras, políticas, producción `LEGACY` ni `CORE_ARCHITECTURE_V1`.


---

Actualización 2026-09-29 — PEAD source audit endurecido sin abrir outcomes:

- `pead-earnings-source-audit-v1` continúa como **única línea CURRENT visible**; no se añade ninguna tarjeta/job visible nuevo;
- el transporte de membresía PIT se cambia técnicamente al Fundamentals API documentado de EODHD para `GSPC.INDX` + `filter=HistoricalTickerComponents`; la semántica del universo no cambia;
- el parser acepta tanto la sección filtrada directa como una respuesta envuelta en `HistoricalTickerComponents`;
- la caché de componentes usa una identidad nueva para impedir reutilizar accidentalmente una respuesta del endpoint heredado;
- el unit cubre ambas formas de payload;
- el job PEAD declara ahora `requiresEodhdApiKey=true`, por lo que el preflight bloquea antes de guards/descargas si falta la clave;
- el mensaje de prerequisite del Centro queda específico para EODHD / SEC / GitHub token y deja de mostrar instrucciones erróneas de otro requisito;
- EODHD documenta que `HistoricalTickerComponents` del S&P 500 contiene StartDate/EndDate y que el Calendar Earnings expone `report_date`, `before_after_market`, `actual`, `estimate`, `difference` y `percent`;
- **no se han descargado precios, no se han abierto outcomes y no se ha cambiado ningún gate** de PEAD;
- siguiente transición metodológica sigue siendo condicional: sólo un `PASS_SOURCE_CAUSALITY_READY_FOR_SIGNAL_PREREGISTRATION` permite congelar la prueba predictiva;
- producción permanece `LEGACY`.


---

Actualización 2026-09-29 — PEAD no se entrega hasta prueba REAL propia:

- criterio de trabajo reafirmado: una investigación nueva **no se muestra al usuario para que la pruebe**; primero debe pasar los tests que ChatGPT pueda ejecutar y, cuando requiera datos privados del backend, sólo se entrega tras una ejecución REAL válida;
- `pead-earnings-source-audit-v1` pasa de `CURRENT` a **`PARKED`** mientras `liveEodhdAudit = NOT_RUN`; por tanto el Centro puede mostrar **cero** líneas activas;
- el guard general cambia de “exactamente una” a **máximo una** línea `CURRENT`;
- unit exacto del parser ejecutado por ChatGPT: **PASS**;
- casos adversos añadidos y ejecutados: timing desconocido, consenso ausente, duplicado, inconsistencia de difference y evento fuera del intervalo PIT => todos bloquean/excluyen según contrato;
- ejecución sin `EODHD_API_KEY`: **PASS fail-closed**, devuelve `BLOCKED`, `economicOutcomesOpened=false` y producción `LEGACY`;
- se detectó y corrigió antes de live una debilidad real: el sello pre-live había quedado desactualizado tras el endurecimiento técnico de fuente;
- nuevo guard `tests/peadEarningsSourceAuditV1Seal.unit.mjs`: verifica fingerprints, ausencia de outcomes, autoridad LEGACY, endpoint Fundamentals documentado y estado PARKED pre-live;
- fingerprints del sello contrastados directamente contra los blobs actuales de `main`: **todos MATCH**;
- EODHD confirma documentalmente que `HistoricalTickerComponents` de `GSPC.INDX` reconstruye membresía desde abril de 2012 y que Calendar Earnings expone report date, before/after market, actual y estimate;
- pendiente único para poder decir “funciona”: **ejecución REAL del source audit con la `EODHD_API_KEY` privada del backend**;
- esa clave no está disponible en el runtime de este chat y no se pedirá ni se expondrá;
- hasta que el live audit no exista y pase, PEAD **no se considera entregado/probado** y permanece oculto;
- producción continúa `LEGACY`.


---

Actualización 2026-09-29 — regla operativa de testing antes de pedir ejecución al usuario:

- ChatGPT debe **probar primero por sí mismo** toda modificación o investigación con todas las herramientas y runtimes accesibles;
- esto incluye, según aplique: unit tests, guards, seal/fingerprints, TypeScript, fixtures adversos, validación causal, parsers y cualquier fuente/live runtime accesible;
- objetivo: ver el fallo real, reproducirlo y corregirlo antes de pedir intervención externa;
- sólo si queda un bloqueo que dependa exclusivamente del runtime privado del usuario (por ejemplo API key no accesible desde este chat, backend local privado o proveedor sólo disponible allí) se puede pedir una ejecución manual;
- en ese caso la ejecución del usuario es **un mecanismo de transporte de evidencia**, no una delegación del testing: debe ser una única acción concreta y mínima;
- el usuario devuelve la salida/result JSON y ChatGPT continúa el diagnóstico, reparación y nueva verificación;
- no pedir ejecuciones repetidas sin una causa técnica nueva y explícita;
- no presentar como “probado/listo” algo que no haya pasado la prueba REAL necesaria.


---

Actualización 2026-09-29 — PEAD self-tests agotados; única ejecución REAL externa autorizada:

- HEAD de trabajo previo a esta entrada incluye integración/test endurecido de `PEAD_EARNINGS_SOURCE_AUDIT_V1`;
- ChatGPT ejecutó el **código exacto** del parser/unit en Node: `PEAD_EARNINGS_SOURCE_AUDIT_V1_UNIT_PASS`;
- ejecución exacta sin `EODHD_API_KEY`: fail-closed correcto, `BLOCKED / PEAD_SOURCE_EODHD_API_KEY_NOT_CONFIGURED`, `economicOutcomesOpened=false`, producción `LEGACY`;
- integración end-to-end sin red ejecutada por ChatGPT con `fetch` EODHD simulado:
  - 220 eventos PIT/causales => `PASS_SOURCE_CAUSALITY_READY_FOR_SIGNAL_PREREGISTRATION`;
  - 100 eventos => `INCONCLUSIVE_SOURCE_CAUSALITY`, gates de cobertura FAIL y ningún outcome abierto;
- el test de integración queda incorporado al repo como `tests/peadEarningsSourceAuditV1.integration.mjs` y se ejecuta antes de cualquier llamada REAL;
- orden live vigente: seal -> unit -> integración sin red -> runtime guard -> core architecture -> TypeScript -> EODHD REAL;
- se detectó y corrigió antes del live otro fallo real del runner: un exit code no cero (por ejemplo INCONCLUSIVE válido) descartaba `job.result`; ahora el JSON marcado se extrae y conserva también en esa ruta;
- fingerprints del seal fueron reseñados tras cada cambio metodológicamente neutro y contrastados contra los blobs actuales de `main`;
- se intentó alcanzar directamente el host desplegado de AI Studio/Cloud Run desde el runtime de ChatGPT, pero este entorno no puede resolver/acceder ese host privado; por tanto no puede utilizar la `EODHD_API_KEY` configurada allí;
- agotadas las pruebas accesibles a ChatGPT, queda autorizada **una única ejecución manual mínima** como transporte de evidencia: sincronizar el HEAD vigente y pulsar `Ejecutar audit REAL PEAD`;
- el usuario no debe interpretar ni depurar el resultado: debe devolver a ChatGPT la salida/result JSON y ChatGPT continuará el análisis/corrección;
- no repetir la ejecución salvo que ChatGPT identifique una causa técnica nueva;
- no avanzar a señal ni precios PEAD hasta obtener el veredicto de fuente REAL;
- producción continúa `LEGACY`.


---

Actualización 2026-09-29 — primera ejecución PEAD invalidada por contaminación de fixture; runner corregido:

- evidencia recibida del job `pead-earnings-source-audit-v1` iniciado `2026-09-29T15:47:51.244Z` y terminado `2026-09-29T15:47:53.323Z`;
- el JSON exportado mostraba `FAILED` + `INCONCLUSIVE_SOURCE_CAUSALITY` con exactamente 250 component intervals, 100 earnings, 50 BeforeMarket y 50 AfterMarket;
- análisis forense: los dos `sourceHashes` exportados coinciden **exactamente byte a byte** con los fixtures de `tests/peadEarningsSourceAuditV1.integration.mjs`:
  - historical components: `be2bdaf5a358a270e43c2fe3b89ffed25904f0c1bbc7407639cadda45307c381`;
  - earnings calendar: `0fe5b66494b644cf2d41384c7d31bc251cdb109d15bfa08c3cd658c877225d87`;
- SHA-256 del artefacto recibido: `b7859d8ca2bf64cb82cf83b2e2cb7bf73f6e66a0e862193bf153233725b15374`;
- conclusión: la corrida se clasifica **INVALID_TEST_ARTIFACT**; no fue evidencia REAL de EODHD, no consume muestra PEAD y no autoriza ninguna interpretación de señal;
- causa del corte: `tests/researchValidationRuntime.unit.ts` todavía exigía rutas ejecutables del estudio sectorial 52W después de haber sido movido a `ARCHIVED`; el guard fallaba después de la integración offline;
- bug adicional del runner: ante ese fallo, extraía el último marcador desde stdout acumulado y heredaba el resultado del fixture anterior;
- correcciones:
  - runtime guard alineado con 52W archivado; ya no exige sus runners retirados;
  - un fallo sólo puede extraer evidencia del stdout del **mismo step** que falla;
  - la integración PEAD captura internamente los logs de `main()` y no emite el marcador oficial del fixture al stream del job;
  - el JSON de evidencia exporta ahora también `exitCode` y `error`;
  - evidencia de invalidación persistida en `validation-runs/diagnostics/pead-earnings-source-audit-v1-invalid-run-2026-09-29.json`;
- verificación independiente sobre `main`: runtime guard equivalente **PASS**, cero referencias ejecutables antiguas de 52W, aislamiento de evidencia **PASS**, fingerprints del seal **todos MATCH**;
- `liveEodhdAudit` continúa **NOT_RUN**;
- siguiente acción permitida: una única repetición del audit REAL con el HEAD corregido; no abrir precios ni señal antes;
- producción continúa `LEGACY`.


---

Actualización 2026-09-29 — PEAD source audit cerrado sin EODHD de pago:

- la segunda ejecución manual del job llegó correctamente al último step y devolvió `HTTP 403` de EODHD Fundamentals: la cuenta configurada sólo permite EOD gratuito;
- clasificación: **`BLOCKED_PROVIDER_ENTITLEMENT`**, no fallo de arquitectura/app; aun así era evitable y desde ahora la compatibilidad del plan/proveedor debe verificarse antes de pedir una ejecución privada;
- evidencia del bloqueo: `validation-runs/diagnostics/pead-earnings-source-audit-v1-eodhd-blocked-2026-09-29.json`;
- el bloqueo no abrió precios/outcomes, no consume muestra y no cambia producción;
- EODHD se elimina por completo del camino PEAD; no se pide otra ejecución al usuario;
- sustitución pre-outcome congelada: **`YAHOO_STATIC_DUAL_PIT_R1`** con procedencia explícita `STATIC_REFERENCE`;
- earnings: `vivek-v-rao/Earnings-Dates` commit `7ed98a0e2497b0a83bcbc290db41705089768c16`, blob `abde11f719e93dc427a1040ffed3f0b8590b8508`;
- PIT A: `fja05680/sp500` commit `a2430f2af0c79ddf0748e91de11bdeb1616ab5a7`, blob `3ed3b0e8d9e6e63730c153ee1f13ddaf6ed281bb`;
- PIT B: `lawcal/sp500-components-history` commit `2e59b86998a119d68e377f9f98aa7a816cfc7d5b`, blob `6a865618173f322ecda9a569bc6bd48edcfaf996`;
- un evento sólo entra si el ticker histórico está activo simultáneamente en ambas reconstrucciones PIT; una sola fuente nunca puede ampliar el universo;
- única discrepancia detectada en la ventana: `FISV` 2024-02-06, lawcal-only por tratamiento de alias; excluida. La reconstrucción fja registra `FISV -> FI` en 2023;
- timing Yahoo causal: <09:30 ET `BeforeMarket`; 09:30-15:59 `DuringMarket` excluido; >=16:00 ET `AfterMarket`;
- integridad de sorpresa: no se fuerza igualdad porcentual entre EPS redondeados a 0,01 y `Surprise(%)`; se exige cero contradicciones direccionales cuando los EPS redondeados difieren;
- resultado exacto del audit estático:
  - 150.983 earnings en snapshot;
  - 2.141 en ventana 2024-01-15 -> 2024-03-15;
  - 463 eventos por intersección PIT;
  - 462/463 timing conocido = 99,784%;
  - 462/463 actual + estimate = 99,784%;
  - 461 causalmente utilizables;
  - 259 BeforeMarket, 203 AfterMarket, 1 DuringMarket excluido;
  - 1 actual ausente;
  - 0 duplicados;
  - 0 contradicciones direccionales;
- todos los gates cuantitativos congelados previamente pasan sin relajación: **`PASS_SOURCE_CAUSALITY_READY_FOR_SIGNAL_PREREGISTRATION`**;
- evidencia persistida en `validation-runs/diagnostics/pead-earnings-source-audit-v1-result.json`;
- el runner verifica los tres blobs por commit + Git blob SHA y falla cerrado ante cualquier cambio;
- durante la revisión previa ChatGPT detectó y corrigió escapes dobles generados en regex/byte NUL del runner antes de entregar el cambio al usuario;
- seal reseñado con fingerprints de metodología + evidencia; contraste final: todos MATCH;
- `pead-earnings-source-audit-v1` queda **ARCHIVED**; ResearchValidationCenter vuelve a **0 líneas CURRENT** y no existe acción manual PEAD source;
- `priceOutcomesFetched=false`, `economicOutcomesOpened=false`, `productionDefault=LEGACY`, `productionAuthority=false`;
- siguiente paso autorizado: preregistrar **una sola** prueba de calidad predictiva PEAD antes de abrir precios.


---

Actualización 2026-09-29 — segunda ejecución PEAD: bloqueo de proveedor confirmado, fallback estático verificado independientemente:

- evidencia recibida del job iniciado `2026-09-29T16:12:00.574Z` y terminado `2026-09-29T16:12:30.893Z`;
- esta vez el runner llegó correctamente al último step `EODHD REAL · auditar causalidad PEAD`;
- EODHD respondió HTTP 403: `Only EOD data allowed for free users`; causa = entitlement de la cuenta configurada, no fallo del runner ni de la aplicación;
- la documentación actual de EODHD confirma que el plan Free sólo incluye EOD limitado y que Fundamentals/índices históricos requieren acceso de pago;
- no se abrió ningún precio/outcome y la corrida no consume muestra;
- antes de abrir precios se sustituyó EODHD por `YAHOO_STATIC_DUAL_PIT_R1`: earnings Yahoo pinneados + intersección de dos reconstrucciones PIT S&P 500 pinneadas;
- ChatGPT reprodujo de forma independiente el audit leyendo directamente los tres blobs GitHub por SHA, sin reutilizar el JSON de resultado ni llamar al runner PEAD;
- reproducción independiente exacta:
  - raw earnings = 150983;
  - ventana = 2141;
  - PIT fja = 463;
  - PIT lawcal = 464;
  - intersección PIT = 463;
  - timing conocido = 462;
  - actual+estimate = 462;
  - causal eligible = 461;
  - BeforeMarket = 259;
  - AfterMarket = 203;
  - DuringMarket = 1 (APA 2024-02-21);
  - missing actual = 1 (PNW 2024-02-27);
  - duplicados = 0;
  - contradicciones direccionales = 0;
  - rounded-equal/provider-surprise = 23;
  - único desacuerdo PIT = FISV 2024-02-06 lawcal-only, excluido por intersección;
- los tres blob SHA obtenidos directamente coinciden con los pins congelados;
- por tanto `PASS_SOURCE_CAUSALITY_READY_FOR_SIGNAL_PREREGISTRATION` queda independientemente reproducido;
- el siguiente `PEAD_ANALYST_SURPRISE_V1` está preregistrado y sellado pero permanece **PARKED**;
- los 9 fingerprints del seal de señal coinciden con `main`; `priceOutcomesOpened=false`, `economicPolicyOpened=false`, producción `LEGACY`;
- no se pide ninguna acción manual al usuario en este estado; el live de señal sólo debe abrirse tras completar la verificación previa de su runner.


---

Actualización 2026-09-30 — bloqueo EODHD confirmado; PEAD signal preregistration endurecido antes de outcomes:

- artefacto REAL recibido del usuario para `pead-earnings-source-audit-v1`: el runner alcanzó el último step `EODHD REAL · auditar causalidad PEAD` y EODHD devolvió HTTP 403 `Only EOD data allowed for free users`;
- conclusión: **no es un fallo de la app ni del runner**; es un bloqueo de entitlement del proveedor para `HistoricalTickerComponents`;
- el runner exportó correctamente `exitCode=1`, `error=Falló: EODHD REAL · auditar causalidad PEAD` y `result.status=BLOCKED`; no se abrieron outcomes y producción siguió `LEGACY`;
- EODHD no se volverá a usar como dependencia de este audit mientras el plan actual no autorice ese endpoint;
- la alternativa ya integrada `YAHOO_STATIC_DUAL_PIT_R1` permanece como fuente cerrada/reproducible y ya había sido reproducida independientemente antes de abrir precios;
- revisión preventiva del siguiente runner `PEAD_ANALYST_SURPRISE_V1` detectó gates demasiado permisivos (signo positivo sin control de significancia);
- **antes de abrir cualquier precio**, el preregistro fue endurecido:
  - horizonte único permanece 60 sesiones;
  - benchmark permanece SPY;
  - cobertura mínima permanece 415/461;
  - se añaden 2.000 permutaciones deterministas intra-semana de anuncio;
  - semilla congelada = 20260929;
  - PASS exige además p-value unilateral < 0,05 para Spearman y para el spread Q5-Q1;
  - no se abre ningún horizonte alternativo ni se retunea tras outcomes;
- ChatGPT ejecutó directamente el bloque estadístico real del runner actual:
  - fixture positivo fuerte => PASS; p Spearman = 0,00049975; p spread = 0,00049975;
  - fixture invertido => FAIL;
  - fixture nulo => FAIL;
- seal de señal reseñado; todos sus fingerprints coinciden con los blobs actuales de `main`;
- la fuente cerrada sigue `priceOutcomesFetched=false` y `economicOutcomesOpened=false`;
- `pead-analyst-surprise-v1` continúa **PARKED**;
- líneas `CURRENT` visibles = 0;
- `livePriceDiagnostic = NOT_RUN`;
- no se pide acción manual al usuario en este estado;
- producción continúa `LEGACY`.


---

Actualización 2026-09-30 — PEAD R1 supersedida pre-outcome; Source Audit R2 listo para única ejecución REAL:

- durante la auditoría preventiva del preregistro de señal se detectó una limitación metodológica en `YAHOO_STATIC_DUAL_PIT_R1`: el repositorio de earnings Yahoo usado en R1 genera su histórico a partir de los 2.483 tickers presentes en ITOT a 2026-01-15;
- consecuencia: R1 puede omitir compañías que sí eran miembros del S&P 500 en la ventana 2024 pero ya no pertenecían a ese universo actual en 2026; esto introduce posible survivorship;
- el hallazgo ocurre **antes de abrir precios/outcomes PEAD**; R1 no consume muestra predictiva;
- R1 se conserva como evidencia técnica pero queda formalmente `SUPERSEDED_PRE_OUTCOME_SURVIVORSHIP_BIAS` y no puede autorizar el diagnóstico de señal;
- evidencia persistida: `validation-runs/diagnostics/pead-source-r1-superseded-pre-outcome-2026-09-30.json`;
- se verificó la semántica de lawcal: su propio contrato indica que `created_at` participa en el filtrado histórico junto con `date_added/date_removed`; ese uso se conserva;
- se verificó además que Yahoo `startdatetimetype=TAS` significa Time Not Supplied; R2 lo excluye como timing desconocido y nunca lo infiere;

### Source Audit R2 congelado

- nuevo estudio: `PEAD_EARNINGS_SOURCE_AUDIT_R2`;
- revisión: `YAHOO_CALENDAR_RANGE_DUAL_PIT_R2`;
- plan: `docs/CORE_OUTPERFORMANCE_PEAD_SOURCE_AUDIT_R2_2026-09-30.md`;
- runner: `scripts/peadYahooCalendarSourceAuditR2.mjs`;
- earnings se consultan directamente en Yahoo `/v1/finance/visualization` por rango histórico `2024-01-15 -> 2024-03-15`, sin seed de tickers actuales y sin `MOST_ACTIVES`;
- universo PIT: misma intersección exacta de las dos reconstrucciones históricas pinneadas de fja + lawcal;
- paginación = 100 filas, orden estable `startdatetime ASC`, offsets deterministas;
- la condición terminal usa **filas crudas** Yahoo, no filas normalizadas;
- gate adicional: filas crudas no parseables = 0;
- gates pre-outcome: PIT >=450, timing >=95%, actual+estimate >=95%, causal >=440, overlap R1 >=95%, duplicados=0, contradicciones=0, página terminal, no seed actual, no sintético;
- un PASS R2 persistirá los eventos causales exactos utilizados por la futura señal;

### Pruebas ejecutadas por ChatGPT sobre blobs exactos de main

- R2 pure contract: PASS;
- query sin ITOT/MOST_ACTIVE/symbol seed: PASS;
- clasificación BMO/AMC/TAS: PASS;
- parser Yahoo calendar: PASS;
- audit fixture positivo: PASS;
- página terminal ausente: FAIL como corresponde;
- duplicados: FAIL como corresponde;
- timing <95%: FAIL como corresponde;
- flujo cookie -> crumb: PASS;
- paginación simulada 100 + 3: PASS;
- HTTP 401: fail-closed PASS;
- caso crítico 100 filas crudas / 99 normalizadas: continúa a página siguiente PASS;
- ese mismo caso activa `noUnparseableCalendarRows=false`: FAIL de calidad como corresponde;

### Señal PEAD bloqueada hasta R2

- `PEAD_ANALYST_SURPRISE_V1` ya no puede leer el snapshot R1;
- el runner sólo acepta `PEAD_EARNINGS_SOURCE_AUDIT_R2 / YAHOO_CALENDAR_RANGE_DUAL_PIT_R2` con PASS;
- guard previo: `tests/peadSignalSourceR2Readiness.unit.mjs`;
- si R2 falta/falla, la señal se bloquea antes de descargar precios;
- se corrigió preventivamente un bug encontrado durante esta migración: `signalEventsFromR2` devolvía `surprise` mientras el outcome leía `surprisePct`; ya queda mapeado y cubierto por test;
- runner exacto de señal probado: contrato R2 PASS, propagación de surprise PASS, BeforeMarket same/next open PASS, AfterMarket next open PASS, horizonte 60 exacto PASS;
- fixture positivo fuerte: PASS con p unilateral por permutación ~0,00049975;
- fixture invertido: FAIL;
- fixture nulo: FAIL;
- cobertura 414/461: INCONCLUSIVE;
- cobertura futura = `max(415, ceil(90% * sourceEventsR2))`;

### Seals / UI / autoridad

- seal R2: `validation-runs/preregistration/pead-yahoo-calendar-source-audit-r2-seal.json`;
- seal señal reseñado a R2;
- fingerprints R2: todos MATCH con `main`;
- fingerprints señal: todos MATCH con `main`;
- ResearchValidationCenter: exactamente **1** línea `CURRENT`: `pead-yahoo-calendar-source-audit-r2`;
- botón único: `Ejecutar audit Yahoo REAL PEAD R2`;
- `pead-analyst-surprise-v1` permanece **PARKED**;
- ninguna otra investigación se hace visible;
- único paso externo pendiente: ejecutar el source audit R2 REAL desde el backend para comprobar el endpoint Yahoo actual/cookie/crumb y la población histórica;
- hasta PASS R2 no se abre ningún precio PEAD;
- producción continúa `LEGACY`.


---

Actualización 2026-10-01 — PEAD R2 cerrado por timing Yahoo; R3 next-session congelado y auto-probado:

- artefacto REAL recibido de `pead-yahoo-calendar-source-audit-r2`:
  - inicio `2026-09-30T19:15:58.084Z`;
  - fin `2026-09-30T19:16:35.989Z`;
  - SHA-256 artefacto: `7b648c413319d26bed2beda79b9f698fd7353b70d9216cf92f2a551074a41cc3`;
  - 3.590 filas Yahoo;
  - 468 eventos PIT;
  - 468 con actual+estimate;
  - 0 timing conocido;
  - 468 `UNKNOWN`;
  - paginación completa;
  - 0 filas no parseables;
  - 0 duplicados;
  - 0 contradicciones direccionales;
- R2 terminó `INCONCLUSIVE_SOURCE_CAUSALITY_R2` únicamente porque exigía BMO/AMC y Yahoo histórico no aportó timing causal utilizable;
- evidencia persistida en `validation-runs/diagnostics/pead-source-r2-inconclusive-timing-unavailable-2026-09-30.json`;
- R2 **no se retunea** y pasa a `ARCHIVED / READ_ONLY`;
- no se abrió ningún precio PEAD, por lo que la muestra predictiva sigue sin consumir;

### R3

- nuevo estudio preregistrado antes de precios:
  - `PEAD_EARNINGS_SOURCE_AUDIT_R3`;
  - revisión `YAHOO_CALENDAR_RANGE_DUAL_PIT_R3_NEXT_SESSION`;
  - plan `docs/CORE_OUTPERFORMANCE_PEAD_SOURCE_AUDIT_R3_2026-10-01.md`;
- R3 reutiliza exactamente el transporte Yahoo validado por R2:
  - rango histórico;
  - sin seed actual;
  - cookie/crumb;
  - paginación cruda;
  - orden `startdatetime ASC`;
  - doble PIT;
- cambio causal congelado:
  - timing Yahoo = diagnóstico, no gate;
  - `TAS/UNKNOWN` nunca se infiere;
  - entrada futura = `FIRST_REGULAR_OPEN_STRICTLY_AFTER_REPORT_DATE`;
  - retorno del día del anuncio queda excluido;
- gates R3:
  - PIT >=450;
  - actual+estimate >=95%;
  - surprise finita >=95%;
  - causal eligible >=440;
  - duplicados ticker+reportDate = 0;
  - contradicciones = 0;
  - filas no parseables = 0;
  - página terminal;
  - overlap R1 >=95%;
  - no seed actual;
  - no sintético;

### Pruebas exactas ejecutadas por ChatGPT sobre los blobs actuales

- fixture R3 con 468 eventos PIT y 468 timing `UNKNOWN/TAS` => **PASS**;
- causalEligible = 468;
- overlap R1 = 461;
- newVsR1 = 7;
- duplicado => FAIL como corresponde;
- contradicción direccional => FAIL como corresponde;
- señal acepta exclusivamente R3 PASS;
- señal ignora timing para ejecución;
- ejemplo reportDate `2024-02-01` => entry `2024-02-02`;
- salida exactamente 60 sesiones después de entry;
- predictor `Surprise(%)` se propaga correctamente;
- los gates estadísticos previos de señal permanecen sin cambios;
- R3 seal fingerprints = MATCH;
- signal seal fingerprints = MATCH tras reseal;
- producción continúa `LEGACY`;

### UI / ejecución

- R2 archivado;
- única línea `CURRENT`: `pead-yahoo-calendar-source-audit-r3`;
- botón único: `Ejecutar audit Yahoo REAL PEAD R3`;
- `pead-analyst-surprise-v1` permanece `PARKED`;
- guard de señal exige `PEAD_SIGNAL_R3_SOURCE_READINESS_PASS`;
- `livePriceDiagnostic = NOT_RUN`;
- hasta PASS R3 no se abre ningún precio PEAD.


---

## Actualización 2026-10-04 — TimesFM · nuevo carril de research prioritario

- Se incorpora **Google TimesFM** a la cola canónica de investigación de la app.
- Prioridad: ejecutar **ahora**, sin esperar al cierre de Fase 6/PEAD, siempre como carril aislado `research-only` y sin autoridad productiva.
- Objetivo: comprobar si un foundation model temporal aporta señal incremental y generalizable frente a LEGACY y benchmarks simples, no sustituir producción por anticipado.
- Contexto de uso aclarado por el usuario: la app es **privada/personal, no se comercializa ni se ofrece a terceros**.
- **TimesFM 3.0**: aun con ese contexto, usar únicamente para research/benchmark mientras su licencia siga restringiendo también el `production use`; no asumir que soporte a decisiones reales de inversión queda autorizado sólo por ser una app personal.
- **TimesFM 2.5**: mantener como ruta de reproducibilidad y eventual uso real porque sus pesos permanecen Apache-2.0.
- Protocolo inicial: cero retuning tras outcomes; causalidad estricta; información sólo <= `informationDate`; ejecución `NEXT_OPEN`; datos REAL/STATIC_REFERENCE explícitos; cero fallback sintético silencioso.
- Forecasts iniciales: 1/5/20/60 sesiones; evaluar retorno, retorno relativo al benchmark, riesgo/downside y cuantiles/incertidumbre.
- Comparativas mínimas: Buy & Hold, momentum simple, LEGACY, TimesFM puro y LEGACY + TimesFM como señal contextual.
- TimesFM no podrá cambiar eligibility, sizing, órdenes ni producción hasta evidencia fresh independiente y promoción explícita.
- Producción continúa `LEGACY`.
- Plan ejecutable: `docs/TIMESFM_RESEARCH_PLAN_2026-10-04.md`.


### TimesFM Stage A — implementación

- Implementado `timesfm-stage-a-smoke-v1` como única línea `CURRENT` temporal del ResearchValidationCenter.
- PEAD R3 pasa sólo a `PARKED` mientras se ejecuta este Stage A; no se modifica su muestra, fuente, gates ni causalidad.
- Entorno TimesFM separado de producción: `.research-venv/timesfm3` + `backend/requirements-timesfm.txt`.
- Pin de paquete: `timesfm[torch]==3.0.2`.
- Checkpoint oficial: `google/timesfm-3.0-pytorch`, revisión `24701cec1b1ea47232c0766e888855c9976ef62b`; peso esperado SHA-256 `a7592b0a8432baee54483254e5647856911ce69e09d09a9bb65904b2d98f17da`.
- Stage A usa exclusivamente fixture `SYNTHETIC` determinista; no descarga Yahoo/EODHD/SEC, no abre outcomes y no toca PortfolioCandidateGate, InvestmentDecisionEngine, PortfolioDecisionEngine ni ejecución.
- Guards/TypeScript corren antes de crear/instalar el entorno pesado o descargar el checkpoint.
- El runner verifica inferencia multivariante, P10–P90, outputs finitos, coherencia mediana, repetibilidad y que un future-tail deliberadamente contaminado quede excluido por el corte `informationDate`.
- Primer arranque local puede descargar ~1,32 GB de pesos oficiales; el cálculo se realiza en el backend/local, nunca GitHub Actions.
- Producción continúa `LEGACY` y TimesFM 3.0 sigue research-only por licencia.

- Endurecimiento Stage A: antes de cargar el modelo, el runner verifica byte a byte el `model.safetensors` de la revisión congelada contra SHA-256 `a7592b0a8432baee54483254e5647856911ce69e09d09a9bb65904b2d98f17da`; una discrepancia falla cerrado.

- Verificación de cierre en ChatGPT sobre HEAD: sintaxis Python PASS, sintaxis bootstrap Node PASS, wiring estático PASS, exactamente 1 línea CURRENT, TimesFM CURRENT, PEAD R3 PARKED, orden guards -> TypeScript -> bootstrap correcto, cero referencias del runner a proveedores de mercado o motores productivos, verificación SHA del checkpoint presente.
- El smoke de inferencia del modelo queda `NOT_RUN` en este entorno de ChatGPT porque no tiene resolución de red hacia GitHub/Hugging Face para descargar el checkpoint de ~1,32 GB. No se simula ni se declara PASS sin haberlo ejecutado. El job queda listo para ejecución en el backend local de la app.


### TimesFM Stage A — corrección de descarga de evidencia 2026-10-04

- El artefacto descargado por el usuario con nombre `timesfm-stage-a-smoke-*.json` no era evidencia del runner: contenía HTML de la pasarela de autenticación/cookies de Google AI Studio.
- El runner TimesFM no usa AI Studio: continúa ejecutándose en el backend local con `timesfm[torch]==3.0.2` y el checkpoint oficial Hugging Face pinneado.
- Causa aislada: el botón `Evidencia JSON` navegaba directamente a `/api/alerts/research-validation/jobs/:id/result.json`; una capa de autenticación del host podía sustituir esa navegación por HTML y el navegador conservar el nombre `.json`.
- Corrección: la evidencia se descarga ahora como `Blob(application/json)` construido exclusivamente desde `job.result`, que ya fue recibido y parseado por la API de estado. Se elimina la navegación HTTP adicional para este botón.
- Guard de regresión añadido a `tests/timesfmStageAContract.unit.mjs`: exige el downloader local y prohíbe volver al `href` directo de `result.json`.
- El HTML recibido no se interpreta como FAIL de TimesFM y no abre outcomes. Stage A sigue research-only; producción continúa `LEGACY`.
- La inferencia real debe considerarse no verificada por ese artefacto HTML; el siguiente resultado válido debe ser el objeto `TIMESFM_STAGE_A_SMOKE_V1` mostrado por la propia app y su evidencia JSON generada desde memoria.


### TimesFM Stage A — corrección del gate Python 2026-10-04

- Evidencia válida del job `timesfm-stage-a-smoke-v1`: `BLOCKED_ENVIRONMENT / TIMESFM_PYTHON_3_11_TO_3_14_REQUIRED`. El bloqueo ocurre antes de mercado/outcomes; producción continúa `LEGACY`.
- Causa confirmada: el guard implementado por la app era más restrictivo que TimesFM 3.0.2. El paquete oficial declara `Python >=3.10`; Google recomienda 3.12+ como runtime preferido.
- Corrección: bootstrap y runner aceptan ahora CPython 3.10+; el bootstrap intenta explícitamente 3.12, 3.11, 3.10, 3.13 y 3.14 antes de los launchers genéricos.
- En Windows se prueban versiones concretas mediante `py -3.x`; en POSIX se prueban `python3.x`. Esto evita falsos negativos cuando el launcher por defecto apunta a otra versión.
- Si existe `.research-venv/timesfm3` con un Python antiguo/roto, se reconstruye de forma aislada. Si aun no hay runtime válido, la evidencia incluye `attemptedCandidates`, versión y ejecutable detectados para que el siguiente bloqueo sea diagnosticable.
- Guard de regresión actualizado en `tests/timesfmStageAContract.unit.mjs`.
- No se pide al usuario que vuelva a ejecutar el smoke. Stage B permanece bloqueado hasta disponer de PASS técnico del checkpoint real.


### TimesFM Stage A — auto-verificación ChatGPT 2026-10-04

- A petición explícita del usuario, no se delega otra prueba manual mientras ChatGPT no haya agotado la verificación disponible.
- HEAD verificado: `fd2ed446d646ff95b15005ac9f8b0c83f811fb8f`.
- El bootstrap Python actual fue ejecutado en un runtime real con CPython 3.13.5: detecta correctamente el intérprete compatible tras descartar launchers inexistentes. La corrección de escapes de `.join('\\n')` / `.split(/\\r?\\n/)` funciona.
- Se ejecutó el **runner exacto** `backend/scripts/timesfm_stage_a_smoke.py` con un doble API-compatible de `TimesFM3Evaluator`, manteniendo intacta toda nuestra lógica de Stage A. Resultado: `PASS_STAGE_A_TECHNICAL_SMOKE`.
- Checks positivos verificados: corte causal del future-tail, SHA del peso, shapes `(3,16)` y `(3,16,9)`, outputs finitos, cuantiles monótonos, point forecast = P50 y repetibilidad con delta 0 dentro de tolerancia `1e-5`.
- Se probaron dos fallos deliberados sobre el mismo runner: SHA incorrecto => bloqueo previo a carga; cuantiles cruzados/P50 incoherente => `FAIL_STAGE_A_TECHNICAL_SMOKE`. Ambos fail-closed funcionaron.
- La API usada por el runner fue contrastada contra el código oficial TimesFM 3.0.2: exporta `ModelConfig`/`TimesFM3Evaluator`; la salida multivariante 2D tiene forecast `[variates,horizon]` y quantiles `[variates,horizon,quantiles]`; la mediana está en índice 4.
- PyPI confirma `timesfm==3.0.2`, Python >=3.10 y extra `torch`. El checkpoint oficial confirma 0.3B parámetros, P10–P90, causal attention/deterministic config y SHA-256 congelado `a7592b0a8432baee54483254e5647856911ce69e09d09a9bb65904b2d98f17da`.
- Limitación restante: este runtime de ChatGPT no tiene egress binario utilizable hacia PyPI/Hugging Face y no puede descargar/cargar aquí el `model.safetensors` de 1,32 GB. Hugging Face tampoco ofrece el modelo mediante Inference Providers; por tanto no se declara falsamente PASS del peso real.
- Estado correcto: **RUNNER/INTEGRATION LOGIC PASS; REAL CHECKPOINT LOAD NOT YET EXECUTED BY CHATGPT; USER ACTION NOT REQUESTED; STAGE B BLOCKED.**
- Producción continúa `LEGACY` y no se ha abierto ningún outcome de mercado.


### TimesFM Stage A — reparación de entorno incompleto / Torch CPU 2026-10-04

- Nueva evidencia válida: `BLOCKED_ENVIRONMENT / TIMESFM_DEPENDENCY_INSTALL_FAILED` en el paso `TimesFM 3.0 · bootstrap aislado + smoke`; ocurrió antes de precios, outcomes o política económica y producción siguió `LEGACY`.
- El código anterior sólo comprobaba que existiera `.research-venv/timesfm3/.../python`. Tras un fallo de creación de `venv`, podía sobrevivir un entorno parcial con Python pero sin `pip`; esa ruta evitaba el fallback y terminaba después como un genérico `exit=1`.
- Corrección: un `venv` sólo se reutiliza si Python es compatible **y** `python -m pip --version` funciona. Si está incompleto, se borra y se usa el fallback repo-local `.research-python/timesfm3`.
- Para el smoke CPU-only, TimesFM queda pinneado como `timesfm==3.0.2` y PyTorch se instala por separado desde el índice oficial CPU; se evita arrastrar dependencias CUDA innecesarias.
- Los errores de instalación ya no pierden el diagnóstico: la evidencia conserva `stdout/stderr`, exit code, modo de instalación y Python seleccionado.
- No cambia ningún input, cutoff, checkpoint, hash, gate causal ni criterio económico de TimesFM; Stage B sigue cerrado hasta PASS técnico real.


### TimesFM Stage A — corrección definitiva del guard de instaladores 2026-10-04

- Dos ejecuciones consecutivas del job fallaron en `Guard contrato TimesFM Stage A` por aserciones estáticas mal escritas por ChatGPT, no por TimesFM ni por el bootstrap.
- Primer fallo: el guard exigía literalmente `pip', 'install'` aunque el refactor separó ambos tokens en líneas distintas.
- Segundo fallo: la regex sustitutiva quedó doblemente escapada y buscaba barras invertidas literales.
- Corrección definitiva: se elimina la regex para este contrato. El test extrae los cuerpos de `installCpuTorch()` e `installTimesFmRequirements()` y comprueba directamente existencia y orden de los tokens `'pip'` -> `'install'`.
- Verificación posterior: se ejecutó la fuente real de `tests/timesfmStageAContract.unit.mjs` contra los contenidos actuales de los seis archivos que lee; resultado `timesfmStageAContract.unit: PASS`.


### TimesFM Stage A — runner sin ensurepip/pip y fallback repo-local 2026-10-04

- Evidencia recibida del job `timesfm-stage-a-smoke-v1`: `BLOCKED_ENVIRONMENT / TIMESFM_INSTALLER_UNAVAILABLE` antes de ejecutar TimesFM.
- Python seleccionado: `/usr/bin/python3.10` (`3.10.12`), compatible con TimesFM 3.0.2.
- Causa real: el runner Debian/Ubuntu no dispone de `ensurepip/python3.10-venv`; el intento de venv falla y, además, el Python del sistema tampoco expone `python -m pip`.
- El fallback anterior a `.research-python/timesfm3` era incompleto porque todavía dependía de un `pip` del sistema.
- Fix en `main`: cuando venv y pip del sistema no están disponibles, se descarga `get-pip.py` desde PyPA y se instala `pip` en `.research-python/pip-bootstrap`, sin `sudo`, `apt` ni cambios globales. Ese pip repo-local instala después PyTorch CPU y TimesFM en el target aislado existente.
- Se añade `scripts/timesfmPipSupport.mjs` y el guard comportamental `tests/timesfmPipBootstrap.unit.mjs` antes del contrato TimesFM.
- El guard reproduce explícitamente un intérprete sin site-packages/pip mediante `python -S`, ejecuta un bootstrap local controlado, verifica `python -m pip --version` a través de `PYTHONPATH` y comprueba reutilización del bootstrap. Resultado de verificación: `timesfmPipBootstrap.unit: PASS`.
- Verificación adicional sobre los contenidos ya publicados en `main`: sintaxis JS de bootstrap/support/guards PASS; wiring y orden `pip bootstrap guard -> contract -> runtime -> core -> TypeScript -> smoke` PASS.
- No cambia el checkpoint, fixture SYNTHETIC, cutoff causal, hashes, acceso a mercado/outcomes, gates ni autoridad productiva. Producción continúa `LEGACY`; Stage B permanece cerrado hasta PASS técnico real de Stage A.


### TimesFM Stage A — estado durable del job tras suspensión/reinicio 2026-10-04

- Se observó que, tras apagar la pantalla/cerrar el cliente móvil durante la descarga del checkpoint, el centro de validación volvió a mostrar `IDLE` porque `server/researchValidationRoutes.ts` guardaba el estado únicamente en un `Map` en memoria.
- Esto impedía distinguir entre un proceso aún vivo y una ejecución interrumpida tras reinicio/pérdida del backend.
- Fix en `main`: el estado de los jobs se persiste en `.runtime/research-validation-state/<job>.json` y cada step registra además el PID del proceso hijo.
- Al reconstruir el backend, un estado `RUNNING` se reconcilia: si el PID sigue vivo permanece `RUNNING`; si ya no existe se convierte de forma explícita en `FAILED / VALIDATION_INTERRUPTED_BACKEND_RESTART_OR_PARENT_LOSS`, nunca vuelve silenciosamente a `IDLE`.
- Se añade `tests/researchValidationStatePersistence.unit.mjs` al inicio del job TimesFM. Prueba real ejecutada: `researchValidationStatePersistence.unit: PASS`.
- La ejecución que ya había quedado en `IDLE` antes de este fix no puede reconstruirse retrospectivamente porque no existía todavía archivo durable; debe relanzarse una vez con el código nuevo.
- El cache de Hugging Face continúa siendo reutilizable por `hf_hub_download`; archivos ya presentes en cache no se vuelven a descargar. Producción continúa `LEGACY` y Stage B sigue cerrado.


### TimesFM Stage A — runner separado obligatorio 2026-10-04

- Evidencia operativa repetida: AI Studio reinicia el contenedor mientras TimesFM descarga/carga el checkpoint; la UI muestra `Reload app` y el job reaparece `IDLE`. El proceso local, PID, `.runtime` y cache local no sobreviven a ese ciclo.
- Decisión arquitectónica: **TimesFM deja de ejecutarse dentro del backend efímero de AI Studio**.
- Se integra un único runner remoto dedicado, manteniendo el mismo `ResearchValidationCenter`: guards rápidos siguen en la app; el checkpoint/inferencia se delega; la UI consulta el estado remoto y puede recuperar `RUNNING/PASSED/FAILED` después de reinicios del frontend/backend.
- Nuevo runner provider-neutral en `runner/timesfm/Dockerfile` + `runner/timesfm/server.py`. La imagen instala PyTorch CPU/TimesFM 3.0.2 y hornea el checkpoint congelado `google/timesfm-3.0-pytorch@24701cec...`, verificando SHA-256 antes de construir la imagen final. Runtime opera con Hugging Face offline.
- Contrato HTTP fijo: `POST/GET /v1/jobs/timesfm-stage-a-smoke-v1`, autenticado por `TIMESFM_RUNNER_TOKEN`; no acepta comandos arbitrarios.
- La app requiere `TIMESFM_RUNNER_URL` + `TIMESFM_RUNNER_TOKEN`. Sin ambos, el job falla cerrado antes de descargar o calcular.
- Se añade cliente remoto con polling recuperable y guards `timesfmRemoteClient.unit.mjs` + `timesfmRemoteRunnerContract.unit.mjs`.
- Producción permanece `LEGACY`; Stage A sigue siendo SYNTHETIC técnico y Stage B continúa cerrado hasta PASS.


#### Verificación del runner separado

- Cliente remoto probado contra servidor HTTP mock real: `timesfmRemoteClient.unit: PASS`; cubre POST -> RUNNING, polling GET, streaming incremental y PASS final.
- Servidor Python del runner: `python -m py_compile runner/timesfm/server.py` PASS.
- Protocolo del runner probado con smoke Python controlado: `/healthz` 200, acceso sin token 401, POST autenticado 202/RUNNING y GET final PASSED con resultado `PASS_STAGE_A_TECHNICAL_SMOKE`.
- Contratos publicados comprobados directamente sobre `main`: checkpoint/revisión/hash congelados, ejecución offline, token obligatorio, sin shell/comandos arbitrarios, job del Centro de validación delegado y bootstrap local retirado: PASS.
- La UI ya distingue ejecución mixta y muestra estado de `TimesFM runner`; no afirma que TimesFM se ejecute en el backend local.
- Para habilitar el job faltan únicamente el despliegue externo de `runner/timesfm/Dockerfile` y configurar `TIMESFM_RUNNER_URL` + `TIMESFM_RUNNER_TOKEN`.

- Deployment Railway documentado en `runner/timesfm/RAILWAY.md`; requiere servicio persistente, dominio HTTPS, volumen `/data` y token server-side compartido con la app.


### Regla permanente de infraestructura · 0 EUR

- El proyecto no debe contratar, activar ni recomendar como requisito operativo ninguna infraestructura que pueda generar coste al usuario.
- Prohibidos sin excepción: upgrades de plan, hardware de pago, créditos de pago, billing por uso y servicios que puedan facturar automáticamente.
- Antes de crear recursos externos debe comprobarse que la opción es realmente gratuita y que no puede escalar a coste por exceder cuota.
- Railway quedó descartado para TimesFM: el workspace gratuito limita el servicio a 1 GB RAM, insuficiente para TimesFM 3.0. El servicio creado durante la prueba fue eliminado inmediatamente; el proyecto Railway queda vacío, sin servicios ni volúmenes.
- Candidato gratuito preferente para TimesFM: Hugging Face ZeroGPU, siempre que la cuenta personal cumpla los requisitos gratuitos vigentes (email verificado, antigüedad >30 días y máximo 2 ZeroGPU Spaces). No se usará hardware de pago.


### TimesFM Stage A — Hugging Face ZeroGPU · 0 EUR

- Railway descartado y su servicio eliminado; no quedan servicios/volúmenes activos.
- Cuenta Hugging Face conectada: `fmaranis`, personal free/no PRO. El conector OAuth disponible en ChatGPT expone `read-repos` pero no write-repos; puede inspeccionar el Space pero no crearlo/subir archivos directamente.
- Runner canónico migrado a Gradio ZeroGPU bajo `runner/timesfm/hf-space/`; se retira el Docker runner/Railway anterior.
- Target canónico: `fmaranis/timesfm-stage-a` -> `https://fmaranis-timesfm-stage-a.hf.space`.
- ZeroGPU usa `torch==2.8.0`, Python 3.12.12, `@spaces.GPU(duration=110)` y `device="cuda"`.
- La app no envía token HF: usa la cuota anónima gratuita y no puede consumir créditos pagados. La función GPU está limitada a 110 s.
- El protocolo técnico conserva checkpoint/revisión/SHA256, fixture SYNTHETIC, corte causal, dos inferencias, cuantiles, repetibilidad y producción `LEGACY`.
- La integración sigue dentro del mismo `ResearchValidationCenter`; no se crea motor paralelo. El backend habla con los endpoints Gradio `status` y `run_stage_a`.
- Requisito externo pendiente: crear el Space Gradio gratuito y seleccionar hardware ZeroGPU. No aceptar CPU/GPU de pago, PRO ni créditos.


#### ZeroGPU single-file handoff

- User-facing deployment reduced to one manual artifact: `runner/timesfm/hf-space/app.py`.
- `requirements.txt` removed from the deployment contract.
- `app.py` checks for `timesfm3` and, only if absent, installs `timesfm==3.0.2` plus the existing NumPy bound at Space startup.
- PyTorch is intentionally not installed/pinned by the app: ZeroGPU manages the supported PyTorch/CUDA runtime. This avoids replacing the platform runtime.
- Gradio, `spaces` and `huggingface_hub` remain platform-managed.
- Manual action is therefore limited to uploading/replacing `app.py` in the existing `fmaranis/timesfm-stage-a` Space; hardware must remain ZeroGPU and no paid option may be selected.


### TimesFM Stage A — fix botón AI Studio production gate 2026-10-05

- Causa aislada del botón sin efecto aparente: `POST /jobs/:id/run` devolvía `403 RESEARCH_VALIDATION_LOCAL_ONLY` para cualquier job cuando `NODE_ENV=production`, antes incluso de resolver el job solicitado.
- AI Studio ejecuta la app en ese modo, por lo que `timesfm-stage-a-smoke-v1` no podía arrancar aunque el Space ZeroGPU estuviera operativo.
- Fix: el gate de producción se aplica después de resolver el job y mantiene el bloqueo para todos los jobs salvo el único `TIMESFM_REMOTE_JOB_ID`.
- TimesFM conserva su cadena de guards rápidos + TypeScript antes del cliente remoto; no se abre ninguna otra validación local en producción.
- Producción de inversión continúa `LEGACY`; el cambio sólo afecta a la capacidad de lanzar el smoke técnico remoto.


### TimesFM Stage A — fix respuesta inmediata del botón 2026-10-05

- Segundo fallo aislado del botón: tras aceptar el POST, el endpoint respondía con `job: await publicJob(job)`; para TimesFM eso obligaba a consultar el Space Gradio antes de devolver el `202`.
- Si ZeroGPU/Gradio tardaba, la UI mantenía el botón aparentemente inerte: no recibía aún `RUNNING` ni `currentStep`.
- Fix backend: tras `void runJob(job)`, la respuesta usa inmediatamente el estado local ya mutado por `runJob`/primer `runStep`, sin consultar el runner remoto.
- Fix frontend: aplica de inmediato `payload.job` sobre la tarjeta y lanza `refresh()` en segundo plano; el usuario vuelve a ver `RUNNING` y el paso actual al pulsar.
- La consulta de estado ZeroGPU usada por refrescos se limita a 4 s para que un Space lento no congele el Centro de validación.
- No cambia el protocolo de investigación ni producción; sólo la capacidad de observar/arrancar el job remoto.


- UX adicional del mismo fix: el frontend muestra inmediatamente `Arrancando…` y `Solicitando ejecución al backend…` desde el propio handler de clic, antes de recibir el POST. Así cualquier bloqueo posterior queda visible y el botón nunca vuelve a parecer inerte.


### TimesFM Stage A — fix reconciliación FAILED -> IDLE 2026-10-05

- Patrón observado por usuario: `RUNNING -> salida técnica -> IDLE`.
- Causa confirmada en código: `publicJob()` reemplazaba cualquier estado local terminal por el estado remoto salvo sólo el caso especial `remote IDLE + local RUNNING`. Si un guard/cliente fallaba localmente y el Space todavía estaba `IDLE`, el error real quedaba oculto y la UI volvía a `IDLE`.
- Nueva regla: `PASSED/FAILED` local siempre conserva autoridad para la ejecución lanzada por ese backend; `RUNNING + remote IDLE` conserva RUNNING; sólo un backend local `IDLE` (por ejemplo tras reinicio) adopta el estado durable del Space.
- Se añade guard comportamental `tests/timesfmStateReconciliation.unit.ts` con casos explícitos RUNNING+IDLE, FAILED+IDLE, PASSED+IDLE, IDLE+RUNNING, IDLE+FAILED y RUNNING+FAILED.
- El guard se ejecuta antes del contrato Stage A y antes de TypeScript/smoke remoto.


### TimesFM Stage A — fix guard ZeroGPU mal escapado 2026-10-05

- Tras preservar el FAILED local se aisló un segundo fallo real: tres aserciones añadidas a `tests/timesfmStageAContract.unit.mjs` estaban sobre-escapadas y buscaban barras invertidas literales en `app.py`.
- El fallo ocurría en `Guard contrato TimesFM Stage A`, antes del cliente ZeroGPU; por tanto el Space no llegaba a ejecutarse.
- Corregidas las aserciones para comprobar literalmente: corte causal `full_with_future[:, :information_cutoff]`, `productionDefault: LEGACY` y decorador `@spaces.GPU`.
- Este fallo y el bug de reconciliación juntos explican exactamente el síntoma observado: RUNNING breve -> salida técnica -> vuelta silenciosa a IDLE.


#### Verificación ejecutada tras los fixes de estado/guard 2026-10-05

- `timesfmRemoteClient.unit` ejecutado realmente con Node contra servidor HTTP/SSE mock: PASS. Reproduce status IDLE -> POST run_stage_a -> PASSED y marcador `TIMESFM_STAGE_A_SMOKE_RESULT`.
- `reconcileTimesFmState` ejecutado realmente con Node sobre la implementación TypeScript publicada: PASS para RUNNING+IDLE, FAILED+IDLE, PASSED+IDLE, IDLE+RUNNING, IDLE+FAILED y RUNNING+FAILED.
- Aserciones equivalentes completas de `timesfmStageAContract.unit.mjs` ejecutadas contra los blobs actuales de `main`: PASS, incluido orden de guards y causalidad ZeroGPU.
- Aserciones equivalentes completas de `timesfmRemoteRunnerContract.unit.mjs` ejecutadas contra los blobs actuales de `main`: PASS.
- Limitación de verificación desde ChatGPT: el entorno web/container disponible no permite abrir directamente el subdominio `*.hf.space`; por tanto no se declara falsamente probado el HTTP end-to-end contra el Space público real. El siguiente fallo remoto, si existe, ya no puede quedar oculto como IDLE: debe quedar visible como FAILED con salida técnica.


### TimesFM Stage A — fix falso negativo researchValidationRuntime 2026-10-05

- Evidencia real del job: los guards remoto, contrato remoto, reconciliación y contrato Stage A pasaron; `Guard runtime validación` falló por una aserción nueva del propio test.
- Causa: el test aplicaba `doesNotMatch(/job: await publicJob(job)/)` a todo el handler POST. Las ramas legítimas de error/409/412 sí deben poder construir `publicJob(job)`; sólo la ruta de aceptación `202` posterior a `void runJob(job)` debe evitar esperar al runner remoto.
- Fix: el guard localiza `void runJob(job)`, recorta desde ahí el bloque de aceptación y aplica la aserción únicamente a ese tramo.
- Se corrige además un defecto de señalización: `researchValidationRuntime.unit: PASS` estaba impreso antes de las aserciones añadidas. El log PASS pasa al final absoluto del test.
- No hay cambio de runtime/producto en este commit: es corrección del guard para que valide exactamente el contrato pretendido y no produzca PASS prematuro.


### TimesFM 3.0 · Stage A technical smoke — PASS real ZeroGPU 2026-10-05

- Resultado final observado desde `ResearchValidationCenter`: `PASS_STAGE_A_TECHNICAL_SMOKE`.
- Cadena previa completa PASS: cliente runner remoto, contrato runner remoto, reconciliación de estado, contrato Stage A, runtime validation, `CORE_ARCHITECTURE_V1` y `tsc --noEmit`.
- Runner real: Hugging Face ZeroGPU, Python 3.12.12, CUDA, PyTorch `2.13.0+cu130`, TimesFM `3.0.2`.
- Checkpoint congelado ejecutado: `google/timesfm-3.0-pytorch@24701cec1b1ea47232c0766e888855c9976ef62b`.
- SHA-256 verificado: `a7592b0a8432baee54483254e5647856911ce69e09d09a9bb65904b2d98f17da`.
- Fixture técnico: SYNTHETIC, contexto 128, horizonte 16, cuantiles 0.1..0.9, sin precios/outcomes/política económica.
- Checks PASS: hash checkpoint, exclusión causal del future tail, shapes, finitud, monotonicidad cuantiles, point forecast = mediana y repetibilidad exacta.
- Repetibilidad: `repeatForecastMaxAbsDelta=0`, `repeatQuantileMaxAbsDelta=0`.
- Zero-cost confirmado por protocolo del job; producción continúa `LEGACY`.
- Stage A queda CERRADO. No volver a gastar tiempo en este smoke salvo regresión técnica.
- Stage B queda metodológicamente habilitado a partir de este PASS, pero debe diseñarse/prerregistrarse antes de abrir datos/outcomes reales y sin alterar producción.


### TimesFM Stage B V1 — preregistered before outcomes 2026-10-05

- Stage A is CLOSED/PASS and archived from the current validation surface.
- Stage B version: `TIMESFM_STAGE_B_PREDICTIVE_BENCHMARK_V1`.
- Frozen protocol/docs: `scripts/timesfmStageBProtocol.mjs` + `docs/TIMESFM_STAGE_B_PREDICTIVE_BENCHMARK_V1_2026-10-05.md`.
- Structural core reference: `EUNL.DE`.
- Fixed panel: `SXR8.DE`, `EQQQ.DE`, `EXSA.DE`, `IS3N.DE`, `ZPRV.DE`, `EXH1.DE`, `IBCI.DE`, `4GLD.DE`.
- Historical diagnostic: 31 quarter-end anchors, 2018Q1–2025Q3, 512-session causal context, one 60-session forecast evaluated at 1/5/20/60, maximum 248 cases.
- Primary arm: TimesFM3 multivariate asset+core; univariate arm is secondary diagnostic and cannot rescue a primary FAIL.
- Frozen baselines: zero return, buy-and-hold direction, trailing-60 log drift, exact `MARKET_SHORTLIST_LEGACY_SCORE_V1` ranking family.
- Gates frozen pre-outcome: coverage >=85%; mean 20/60 rank IC >=0.05; lift vs LEGACY >=0.02; pooled relative direction >=52%; >=5/8 assets positive temporal IC; P10-P90 coverage 60–95%.
- Historical Stage B sample is diagnostic/consumed only because project history already touched overlapping periods. It has no promotion authority.
- Prospective confirmation was frozen before diagnostic outcomes: weekly first common session after 2026-10-05, same model/panel/core/context/horizons, minimum 26 matured anchors, 60-session primary maturity, no retuning.
- ZeroGPU Stage B endpoint batches the entire diagnostic in one free GPU allocation and receives only causal contexts; no future/outcome fields or market-data fetch are allowed in the Space.
- Stage B job is integrated into the existing `ResearchValidationCenter`; production gate permits only jobs explicitly marked `requiresTimesFmRunner`.
- Semantic `FAIL_SIGNAL_DIAGNOSTIC` / `INCONCLUSIVE_COVERAGE` exit nonzero so the validation surface does not mislabel a valid negative research conclusion as PASSED.
- Production remains `LEGACY`; Stage C stays closed until a fresh prospective confirmation passes.


### TimesFM Stage B V1 — implementación y sello final pre-outcome 2026-10-05

- Implementación completada sin abrir outcomes económicos reales.
- Sello definitivo: `validation-runs/preregistration/timesfm-stage-b-predictive-benchmark-v1-seal.json`, revisión 3, commit `9fc717bd8b8a33e43978ab989aac5b4d5947144b`.
- Integridad comprobada contra `main`: 13/13 blobs sellados coinciden; guard order PASS; causal payload contract PASS; ZeroGPU batch contract PASS.
- Se añadió `tests/timesfmStageBSeal.unit.mjs` como primer guard del job: cualquier modificación posterior de protocolo, runner, Space, tests, wiring o UI sellados bloquea Stage B antes de Yahoo/ZeroGPU.
- Harness comportamental ejecutado sobre blobs exactos: 248 casos sintéticos construidos, 992 eventos evaluados, transporte Gradio mock PASS y ningún campo future/outcome enviado.
- Durante preflight se detectó y corrigió antes de outcomes una sintaxis TypeScript accidental dentro de `timesfmStageBProtocol.mjs`; el protocolo quedó como ESM JavaScript válido sin cambiar parámetros.
- API TimesFM 3 verificada contra documentación oficial: univariante 1D y multivariante `(num_variates, context)`; shapes del endpoint son correctos.
- `per_core_batch_size=16` congelado como optimización de infraestructura previa a outcomes para completar el batch dentro de ZeroGPU; no cambia modelo, señal, muestra ni gates.
- Endpoint Space añadido: `stage_b_predict`, una sola asignación ZeroGPU con cap 80 s, máximo 256 casos, contexto 512, horizonte 60.
- El Space rechaza campos con future/outcome/actual/realized y no descarga mercado; recibe sólo `caseId + assetContext + coreContext`.
- Runner local Yahoo mantiene los outcomes fuera del Space hasta que vuelve el forecast; entonces calcula métricas/gates.
- Resultado visible en `ResearchValidationCenter`: cobertura, rank IC 20/60, lift vs LEGACY, dirección relativa al core, cobertura P10-P90 y activos con IC temporal positivo.
- Stage A se archivó; Stage B es el único job TimesFM CURRENT.
- Producción sigue `LEGACY`; ningún resultado histórico de Stage B puede promocionar política.
- Acción externa pendiente: sustituir el `app.py` del Space `fmaranis/timesfm-stage-a` por `runner/timesfm/hf-space/app.py` sellado. El conector HF disponible es read-only, por lo que esta escritura no puede hacerse desde ChatGPT.


### TimesFM Stage B V1 — guard rebase IEEE-754 corregido pre-outcome 2026-10-05

- Primera ejecución Stage B se detuvo en `Guard protocolo TimesFM Stage B`, inmediatamente después de que el guard del sello pasara.
- Causa: falso negativo del test por igualdad estricta de coma flotante: `11 / 10 * 100` produce `110.00000000000001` en JavaScript.
- No se ejecutó Yahoo, no se construyó payload REAL, no se llamó a ZeroGPU y no se abrió ningún outcome económico.
- Corrección exclusivamente de test: `deepEqual([100,110,120])` se sustituye por tolerancia absoluta `1e-12`. Protocolo, panel, core, modelo, ventanas y gates permanecen idénticos.
- Sello actualizado a revisión 4 manteniendo el estado pre-outcome.


### TimesFM Stage B V1 — PASS diagnóstico histórico 2026-10-05

- Resultado observado en `ResearchValidationCenter`: `PASS_DIAGNOSTIC_START_PROSPECTIVE_CONFIRMATION`.
- Interpretación válida: la señal histórica multivariante TimesFM asset+core superó todos los gates congelados de Stage B y habilita la confirmación prospectiva.
- No se registran aquí valores métricos no aportados por el resultado visible; el PASS implica que todos los gates preregistrados fueron satisfechos.
- La muestra histórica queda CONSUMIDA para diagnóstico y archivada. No se permite retuning, reejecución para promoción ni rescate con el brazo univariante.
- Producción permanece `LEGACY`; este PASS no autoriza Stage C ni política económica.

### TimesFM Stage B — confirmación prospectiva V1 preparada 2026-10-05

- Versión: `TIMESFM_STAGE_B_PROSPECTIVE_CONFIRMATION_V1`.
- Stage B histórico archivado con PASS; único job TimesFM CURRENT: `timesfm-stage-b-prospective-confirmation-v1`.
- Collector integrado en `ResearchValidationCenter` como `TimesFM · confirmación prospectiva semanal`.
- Reutiliza el endpoint ZeroGPU `stage_b_predict`; no requiere nueva subida de `app.py`.
- Persistencia durable: rama `replay-results`, fichero `validation-runs/timesfm-stage-b-prospective-confirmation-v1-state.json`, hash-chain y token `GITHUB_REPLAY_SYNC_TOKEN`.
- Reglas frozen: mismo EUNL.DE, mismos 8 activos, contexto 512, horizonte 60, evaluación 1/5/20/60, mismo modelo, baselines y gates.
- Sin backfill histórico: si la primera sesión común semanal ya pasó y existe una sesión común posterior, esa semana se marca `MISSED_WEEK_NO_RETROACTIVE_FORECAST`.
- En sesión del mismo día, no se permite captura antes de las 18:00 Europe/Berlin.
- El collector no contiene evaluador de outcomes y persiste `outcomesOpened=false`.
- Sello pre-market: `validation-runs/preregistration/timesfm-stage-b-prospective-confirmation-v1-seal.json`.
- Sello verificado contra blobs exactos: PASS.
- Harness puro ejecutado: selección semanal, no-backfill, 8 casos, 512 sesiones y materialización forecast PASS.
- Estado al cerrar esta implementación: `sampleOpened=false`, `marketAccessed=false`, `outcomesOpened=false`.
- Primera semana prospectiva elegible: ISO `2026-W42`, iniciada el 2026-10-12; `startAfter=2026-10-05`.
- Objetivo preregistrado: mínimo 26 anchors maduros; la confirmación primaria exige madurez del outcome de 60 sesiones.


### TimesFM · TIMESFM_RELATIVE_RANK_V1 economic shadow — frozen 2026-10-05

- Se implementó y congeló `TIMESFM_RELATIVE_RANK_V1` antes del primer anchor prospectivo.
- Motivación: Stage B histórico produjo `PASS_DIAGNOSTIC_START_PROSPECTIVE_CONFIRMATION`; la intervención económica se congela ahora para que la misma muestra fresh pueda medir señal y reach económico sin retuning posterior.
- Integración productiva compartida, sin motor paralelo:
  `AssetUniverseScanner -> PortfolioCandidateGate -> InvestmentDecisionEngine -> PortfolioDecisionEngine -> execution/follow-up`.
- Política: TimesFM sólo reordena candidatos que YA hayan pasado REAL + cash hurdle + BUY consensus + no structural downtrend + EntryTiming != WAIT.
- Ranking congelado: rango ordinal por forecast relativo al core a 20 sesiones + rango ordinal a 60 sesiones; media aritmética de ambos rangos; menor es mejor; empate por ranking LEGACY y después assetId.
- No existen coeficientes, multiplicadores ni thresholds calibrados con outcomes.
- Forecast faltante para cualquier candidato elegible => FAIL CLOSED; no fallback parcial a LEGACY.
- `PortfolioCandidateGate` expone la policy explícita y metadatos de rango; `CurrentOpportunityAlertEngine` y `PortfolioDecisionEngine` propagan la misma policy/context.
- `PortfolioDecisionEngine` mantiene `OpportunityAllocationPolicy=LEGACY`: TimesFM no modifica fórmula de sizing, cash objetivo, caps, starter/build, rotación, costes ni fiscalidad.
- Se añadió `runDynamicReplayWithTimesFmRelativeRankV1` sobre el mismo `CORE_ARCHITECTURE_V1`; parchea temporalmente las clases canónicas para research y las restaura al finalizar.
- Producción sigue `LEGACY`; `TIMESFM_RELATIVE_RANK_V1.productionAuthority=false`.
- Documento preregistrado: `docs/TIMESFM_RELATIVE_RANK_V1_ECONOMIC_SHADOW_2026-10-05.md`.
- Sello económico: `validation-runs/preregistration/timesfm-relative-rank-v1-economic-shadow-seal.json`, revisión 2.
- Sello prospectivo actualizado: `validation-runs/preregistration/timesfm-stage-b-prospective-confirmation-v1-seal.json`, revisión 3, ya ligado a `TIMESFM_RELATIVE_RANK_V1`.
- El collector prospectivo persiste `economicShadowPolicyVersion=TIMESFM_RELATIVE_RANK_V1` con cada anchor y mantiene `outcomesOpened=false`.
- Guards añadidos antes del collector: `timesFmRelativeRankV1.unit.ts` + `timesFmRelativeRankV1Contract.unit.mjs`.
- Verificación ejecutada desde ChatGPT sobre blobs exactos de main: pure policy behavior PASS, missing coverage fail-closed PASS, architecture contract PASS, prospective binding PASS, ambos sellos 12/12 blobs PASS, guard order PASS.
- Limitación de entorno: checkout limpio + `tsc --noEmit` no pudo ejecutarse desde el contenedor ChatGPT porque DNS no resuelve github.com. El propio job del ResearchValidationCenter ejecuta esos guards y TypeScript antes de cualquier acceso a mercado.
- Estado al sellar: `sampleOpened=false`, `marketAccessed=false`, `outcomesOpened=false`.
- Primera semana eligible sigue siendo ISO 2026-W42, desde 2026-10-12.


#### TIMESFM_RELATIVE_RANK_V1 — cierre técnico pre-anchor 2026-10-05

- Sellos finales verificados contra `main`: prospectivo revisión 3 + económico revisión 2; 12/12 blobs críticos coinciden.
- Orden de guards del job prospectivo PASS: sello -> policy unit -> policy contract -> prospective protocol/contract -> runtime/core/candidate gate -> TypeScript -> collector.
- `timesFmRelativeRankV1` exacto ejecutado como JS válido: ranking ordinal 20/60 PASS; cobertura faltante de un candidato elegible => FAIL CLOSED PASS.
- Contrato estático exacto de gate -> opportunity alerts -> PortfolioDecisionEngine -> replay CORE_ARCHITECTURE_V1 PASS.
- El checkout limpio/tsc desde el contenedor ChatGPT sigue bloqueado únicamente porque el DNS del contenedor no resuelve github.com; por eso el preflight real en la app es necesario antes del 2026-10-12.
- El job puede ejecutarse el 2026-10-05 sin contaminar la muestra: el collector comprueba `berlin.date <= startAfter` antes de cargar estado durable, Yahoo o ZeroGPU y debe devolver `WAITING_START_AFTER_FROZEN_DATE`.
- Estado metodológico permanece `sampleOpened=false`, `marketAccessed=false`, `outcomesOpened=false`.


#### TimesFM shadow — reparación TypeScript pre-market 2026-10-05

- El preflight real alcanzó TypeScript tras pasar sello, policy 13/13, contrato económico, protocolo prospectivo, contrato no-outcome, runtime, core y PortfolioCandidateGate 21/21.
- `tsc --noEmit` falló únicamente porque `timesFmRelativeRankV1.ts` no declaraba tipos explícitos para el resultado genérico; `metaByAsset.get()` llegaba como `unknown` en `portfolioCandidateGate.ts`.
- Reparación TYPE_ONLY: interfaces explícitas de evidence/rankable candidate/metadata + generic de salida. La matemática ordinal 20/60, tie-break LEGACY, gates y autoridad permanecen idénticos.
- Se reprodujo localmente el mismo patrón `ranked -> Map -> metaByAsset -> entry` y `tsc --noEmit` pasó.
- No se abrió estado prospectivo, Yahoo, ZeroGPU ni outcomes.
- Sello prospectivo pasa a revisión 4; sello económico a revisión 3.


### TimesFM prospective preflight real — PASS 2026-10-05
- Job: TimesFM · confirmación prospectiva semanal.
- Resultado real: PASSED / WAITING_START_AFTER_FROZEN_DATE.
- Guards, core, candidate gate y tsc --noEmit: PASS.
- El collector se detuvo por fecha antes de abrir estado prospectivo o consultar datos externos.
- Estado confirmado: sampleOpened=false, marketAccessed=false, outcomesOpened=false.
- Próxima ventana válida: semana ISO 2026-W42, desde 2026-10-12; no ejecutar antes de las 18:00 Europe/Berlin si la information date es ese mismo día.


### TimesFM · diagnóstico económico histórico V1 preparado 2026-10-05

- Objetivo: responder ya si la señal Stage B tiene reach económico histórico, sin esperar al tramo prospectivo.
- Estudio: `TIMESFM_RELATIVE_RANK_ECONOMIC_DIAGNOSTIC_V1`.
- Muestra: Stage B histórico ya CONSUMIDO; resultado sin autoridad de promoción.
- Dos brazos sobre el mismo `CORE_ARCHITECTURE_V1`: baseline selección `LEGACY`; candidato selección `TIMESFM_RELATIVE_RANK_V1`; allocation permanece `LEGACY`.
- Calendario: exactamente las 31 `informationDate` de Stage B mediante `explicitDecisionDates` research-only añadido al replay canónico; default/producto no cambia.
- Matriz congelada: 5 tramos de capital (250/500/2.500/10.000/30.000 EUR) x 3 perfiles LOW/MEDIUM/HIGH = 15 escenarios; horizonte 5 años; cartera inicial ZERO; sin externalCashFlows; cash histórico BCE; fiscalidad canónica conservadora; NEXT_OPEN.
- Datos: reutiliza el resultado Stage B y sus Yahoo raw-cache con verificación SHA; sólo regenera Stage B si falta evidencia local.
- Core EUNL recibe forecast relativo 0/0 por identidad matemática frente a sí mismo.
- Métricas: valor final, retorno, exceso vs LEGACY, benchmark core, drawdown, fees, tax, operaciones, cash final y cambio de firma de trades.
- Veredicto sólo descriptivo: NO_ECONOMIC_REACH / POSITIVE_HISTORICAL_ECONOMIC_DIAGNOSTIC / NEGATIVE_HISTORICAL_ECONOMIC_DIAGNOSTIC / MIXED_HISTORICAL_ECONOMIC_DIAGNOSTIC.
- Sello pre-outcome: `validation-runs/preregistration/timesfm-relative-rank-economic-diagnostic-v1-seal.json`.
- Integridad verificada: PASS; 15/15 escenarios congelados; 31 fechas exactas; replay contract PASS; guard order PASS.
- En ResearchValidationCenter el collector prospectivo queda PARKED temporalmente y el único job TimesFM CURRENT es `TimesFM · dinero histórico · diagnóstico`.
- Estado al cerrar preparación: `economicOutcomesOpened=false`; producción sigue LEGACY.


#### TimesFM economic diagnostic — reparación TypeScript pre-outcome 2026-10-05

- El job económico pasó sello, protocolo, contrato replay, policy TimesFM 13/13, contrato policy, replay fechas explícitas, CORE_ARCHITECTURE_V1, PortfolioCandidateGate 21/21 y runtime.
- `tsc --noEmit` se detuvo antes del replay en `scripts/timesfmRelativeRankEconomicDiagnosticV1.ts:140`: TypeScript infería `date` como `unknown` al iterar un `Set` construido desde `stageBResult.events`.
- Reparación TYPE_ONLY: `eventRows:any[]`, `Set<string>`, `dates:string[]` y comparación explícita `String(row.informationDate)===date`.
- El patrón corregido fue compilado con `tsc --noEmit` de forma aislada: PASS.
- No se ejecutó el replay económico, no se abrieron outcomes y la matriz 15/15 permanece congelada.
- Sello económico actualizado manteniendo `economicOutcomesOpened=false`.


### TimesFM historical economic V1 — NO_ECONOMIC_REACH 2026-10-05

- Resultado real del diagnóstico consumido: `NO_ECONOMIC_REACH`.
- 15/15 escenarios planos; 0 positivos, 0 negativos; mediana exceso final vs LEGACY = 0 EUR; mediana exceso retorno = 0 pp.
- Ningún escenario cambió la firma de operaciones ejecutadas.
- TIMESFM_RELATIVE_RANK_V1 no se interpreta como señal negativa: la señal Stage B conserva su PASS predictivo; la política V1 falló por reach económico nulo.
- Diagnóstico arquitectónico: CandidateGate admitía prácticamente todo el panel; CurrentOpportunityAlertEngine prioriza level/timing antes del rank; PortfolioDecisionEngine mantenía prioridad económica LEGACY, por lo que el ranking TimesFM apenas tenía autoridad para cambiar qué orden consumía el capital.
- El resultado histórico también muestra que ambos brazos quedaron por debajo del structural core en 15/15 escenarios.
- V1 queda CLOSED / NO RETUNE sobre 2018-2025.

### TIMESFM_ALLOCATION_BRIDGE_V1 — hipótesis arquitectónica post-hoc

- Nueva hipótesis materialmente distinta, motivada por el reach nulo, no por tuning de coeficientes.
- TimesFM sigue sin abrir gates, cambiar cash, sizing, caps, starter/build, costes, impuestos o NEXT_OPEN.
- Cambio único: entre oportunidades ya elegibles, el rango TimesFM 20/60 decide el orden de consumo de slots y capital base escaso.
- La magnitud del target/sizing sigue usando la prioridad económica LEGACY.
- Esta política sólo puede evaluarse sobre 2018-2025 como POSTHOC_ARCHITECTURE_DIAGNOSTIC_ONLY; no tiene autoridad de promoción.


### TIMESFM_ALLOCATION_BRIDGE_V1 — post-hoc diagnostic ready 2026-10-05

- Closed predecessor: TIMESFM_RELATIVE_RANK_V1 historical economic diagnostic = NO_ECONOMIC_REACH.
- Interpretation retained: Stage B signal PASS remains predictive evidence; V1 failed translation because the rank had near-zero economic authority.
- New post-hoc hypothesis: TIMESFM_ALLOCATION_BRIDGE_V1.
- Change: among already-eligible opportunities, TimesFM relative rank controls queue order for scarce slots/base deployable capital.
- Unchanged: hard gates, EntryTiming, cash target, sizing formula, starter/build fractions, caps, rotation health/persistence, fees, tax, NEXT_OPEN, external-flow accounting.
- LEGACY opportunityPriority still determines target/sizing magnitudes; no TimesFM multiplier or fitted coefficient exists.
- Same consumed Stage B sample only, exact 31 information dates, same 15 capital/risk scenarios.
- Status is POSTHOC_ARCHITECTURE_DIAGNOSTIC_ONLY; even a positive result has no promotion authority.
- Seal: validation-runs/preregistration/timesfm-allocation-bridge-posthoc-v1-seal.json.
- Seal integrity 13/13 PASS; bridgeOutcomesOpened=false.
- ResearchValidationCenter: old V1 archived; current TimesFM job = timesfm-allocation-bridge-posthoc-v1.
- Production remains LEGACY.


#### TIMESFM_ALLOCATION_BRIDGE_V1 — falso guard corregido pre-outcome 2026-10-05

- Primer intento del bridge post-hoc se detuvo antes del replay en `tests/timesFmRelativeRankV1Contract.unit.mjs`.
- Causa: el contrato antiguo de `TIMESFM_RELATIVE_RANK_V1` prohibía mediante regex cualquier `OpportunityAllocationPolicy` cuyo tercer literal comenzase por `TIMESFM`; la nueva política separada `TIMESFM_ALLOCATION_BRIDGE_V1` disparaba un falso fallo.
- Los guards anteriores del bridge pasaron: sello, protocolo, contrato específico y policy relative-rank 13/13.
- Reparación GUARD_ONLY: el contrato ahora prohíbe específicamente que `TIMESFM_RELATIVE_RANK_V1` aparezca como allocation policy y verifica que su wrapper no contenga `opportunityAllocationPolicy`; permite el bridge post-hoc separado.
- Verificación estática contra main: relative-rank wrapper sin allocation authority PASS; allocation bridge injection separada PASS.
- Sello bridge actualizado a revisión 2; integridad 13/13 PASS; `bridgeOutcomesOpened=false`.
- El replay económico bridge no se ejecutó en el intento fallido; muestra post-hoc todavía no abierta por este runner.
- Los sellos prospectivo/economic-shadow previos presentan drift de blobs compartidos por la incorporación del bridge (PortfolioDecisionEngine, replay wrapper, contract guard y routes). No afecta al job bridge actual. Deben reseñarse explícitamente antes de reactivar el collector prospectivo; la muestra prospectiva permanece unopened.


#### TIMESFM_ALLOCATION_BRIDGE_V1 — aislamiento de tipo research 2026-10-05

- Segundo intento se detuvo en TypeScript antes del replay post-hoc.
- Error: qualityAllocationDynamicFutureForwardV1CheckpointLive.ts esperaba QualityAllocationProspectivePolicy = LEGACY|QUALITY, pero OpportunityAllocationPolicy se había ampliado globalmente con TIMESFM_ALLOCATION_BRIDGE_V1.
- Reparación TYPE_ONLY/ARCHITECTURE_ISOLATION: OpportunityAllocationPolicy vuelve a LEGACY|QUALITY_ALLOCATION_BRIDGE_V1. Se crea ResearchOpportunityAllocationPolicy = OpportunityAllocationPolicy|TIMESFM_ALLOCATION_BRIDGE_V1, usado sólo por PortfolioDecisionEngine para research.
- El collector QUALITY no se modifica y conserva exactamente su contrato de policies.
- Verificación: QualityAllocationProspectivePolicy == OpportunityAllocationPolicy PASS; bridge research type isolation PASS; relative-rank contract PASS.
- Sello bridge revisión 3, integridad 13/13 PASS, bridgeOutcomesOpened=false.
- No se ejecutó todavía el replay post-hoc.


#### TIMESFM_ALLOCATION_BRIDGE_V1 — guard exact-line repair 2026-10-05

- Tercer intento se detuvo en `timesFmRelativeRankV1Contract.unit.mjs` antes del replay.
- Causa: la regex `/OpportunityAllocationPolicy = ... TIMESFM_ALLOCATION_BRIDGE_V1/` hacía match dentro del identificador más largo `ResearchOpportunityAllocationPolicy`.
- El código real estaba correcto: `OpportunityAllocationPolicy = LEGACY|QUALITY_ALLOCATION_BRIDGE_V1`; `ResearchOpportunityAllocationPolicy = OpportunityAllocationPolicy|TIMESFM_ALLOCATION_BRIDGE_V1`.
- Reparación GUARD_ONLY: el contrato ahora extrae y compara las líneas exactas `export type OpportunityAllocationPolicy = ...` y `export type ResearchOpportunityAllocationPolicy = ...`.
- No cambia política, datos, replay, matriz, sizing ni gates.
- Sello bridge revisión 4, integridad 13/13 PASS, `bridgeOutcomesOpened=false`.
- Replay post-hoc todavía no ejecutado.


### TimesFM allocation bridge V1 — POSTHOC_NO_REACH confirmado 2026-10-05

- Resultado real del job `TimesFM · bridge económico post-hoc`: `POSTHOC_NO_REACH`.
- 15/15 escenarios sin reach económico; 0 positivos, 0 negativos, 15 planos; mediana extra vs LEGACY = 0 EUR / 0 pp.
- La firma de operaciones ejecutadas no cambió en ningún escenario.
- El resultado confirma que mantener TimesFM subordinado a gates/allocator LEGACY no permite medir su valor económico real.
- Bridge archivado; no se seguirá retocando sobre la muestra consumida.

### TIMESFM_DIRECT_SELECTOR_V1 — selector directo integrado 2026-10-05

- Nueva pregunta explícita: `TimesFM directo vs app LEGACY vs core EUNL`.
- TimesFM pasa a elegir realmente el activo en el brazo research.
- Pool congelado: 8 activos Stage B + EUNL core.
- Regla congelada: ranking ordinal independiente a 20/60 sesiones -> media de rangos -> ganador #1; empate por mayor media de forecast relativo y después assetId.
- EUNL compite con forecast relativo 0/0 por identidad; si todos los activos tienen peor forecast, TimesFM elige el core naturalmente.
- No se usa score LEGACY, consenso, cash hurdle ni EntryTiming para elegir el activo en este brazo directo.
- Target shadow congelado: 100% del equity ejecutable al ganador.
- DynamicHistoricalReplayEngine incorpora `researchDirectSelector` research-only dentro del mismo replay canónico.
- Cuando cambia ganador: EXIT anterior + BUY nuevo; cuando no cambia: HOLD/ADD de cash residual ejecutable.
- Ejecución sigue siendo causal NEXT_OPEN; se mantienen títulos enteros, comisiones, fiscalidad, cash histórico y contabilidad existente.
- Se añadió selection trace explícito: cada fecha guarda ticker elegido, forecasts 20/60, rangos y si el elegido fue el core.
- Diagnóstico histórico directo: mismas 31 fechas Stage B consumidas, mismos 15 escenarios; brazos LEGACY_APP / TIMESFM_DIRECT / EUNL_CORE_DIRECT.
- Sello histórico directo: `validation-runs/preregistration/timesfm-direct-selector-historical-diagnostic-v1-seal.json`; integridad 11/11 PASS; outcomesOpened=false.
- ResearchValidationCenter: `timesfm-direct-selector-historical-diagnostic-v1` es el único job TimesFM CURRENT; bridge archivado; collector prospectivo PARKED temporalmente.

### TimesFM prospective V1 — direct selector shadow resealed 2026-10-05

- Antes del primer anchor fresh se sustituyó el shadow relative-rank sin reach por `TIMESFM_DIRECT_SELECTOR_V1`.
- El signal benchmark Stage B, core/panel, TimesFM model, context 512 y horizontes 20/60 no cambian.
- Cada anchor semanal futuro persistirá además `directShadow.selectedAssetId`, ticker, forecast relativo 20/60, rangos y flag structural-core antes de outcomes.
- Se añadió guard de paridad TS<->collector para asegurar que histórico y prospectivo eligen exactamente el mismo ganador.
- Sello prospectivo revisión 5: integridad 12/12 PASS.
- Estado: sampleOpened=false, marketAccessed=false, outcomesOpened=false.
- Primera ventana fresh permanece ISO 2026-W42 desde 2026-10-12.
- Producción sigue LEGACY; el selector directo no tiene autoridad de órdenes reales.


### ResearchValidationCenter — archived stale-card auto-refresh 2026-10-05

- Se corrigió una incoherencia de UI detectada al intentar ejecutar un job que acababa de pasar a ARCHIVED mientras la pestaña conservaba la tarjeta antigua en memoria.
- El backend ya rechazaba correctamente el POST con `VALIDATION_ARCHIVED_READ_ONLY`; ahora el frontend intercepta ese 409, refresca `/jobs` y elimina automáticamente la tarjeta obsoleta.
- No cambia ningún protocolo, muestra, política ni resultado de TimesFM.
- El único job TimesFM CURRENT sigue siendo `timesfm-direct-selector-historical-diagnostic-v1` / `TimesFM · selector directo vs app vs core`.


### TimesFM direct selector V1 — historical outcome consumed 2026-10-05

- Job real: `TimesFM · selector directo vs app vs core`.
- Resultado: `POSTHOC_TIMESFM_DIRECT_BEATS_NEITHER`.
- TimesFM sí tuvo autoridad económica real: cambió la firma de operaciones en 15/15 escenarios y el ganador cambió 21 veces en 31 fechas.
- Bate LEGACY: 0/15 escenarios.
- Bate EUNL core: 0/15 escenarios.
- Mediana de exceso frente a LEGACY: aprox. -1.768,70 EUR / -70,7482 pp.
- Mediana de exceso frente a EUNL: aprox. -2.413,29 EUR / -96,5317 pp.
- El test extremo 100% al ganador generó fuerte rotación, fees e impuestos; esto no rescata el resultado, pero demuestra que el fallo ya no es de reach.
- Interpretación retenida: `TIMESFM_DIRECT_SELECTOR_V1` no justifica otra policy paramétrica sobre la misma muestra. La señal Stage B no se declara inútil por este FAIL económico.
- El job directo queda ARCHIVED.

### TIMESFM_MULTIVARIATE_CONTEXT_V1 — frozen pre-inference 2026-10-05

- Nueva pregunta de modelo, separada de la policy económica: comprobar TimesFM 3 usando de verdad la atención multivariante full-panel y covariables causales.
- Targets simultáneos: EUNL + los 8 activos Stage B, en un único contexto multivariante.
- Arm A: `FULL_PANEL_TARGETS_ONLY` = 9 targets.
- Arm B: `FULL_PANEL_PLUS_CAUSAL_COVARIATES` = 9 targets + 23 covariables past-only = límite congelado de 32 variates.
- Covariables por activo: log1p(volume) normalizado e intraday range (high-low)/close.
- Covariables compartidas: realized vol 20 de EUNL, drawdown 60 de EUNL, dispersión cross-sectional diaria, gap overnight medio del panel y dispersión de gaps.
- No se usan future covariates en V1.
- Yahoo Finance REAL OHLCV; sin fallback sintético.
- Muestra histórica: mismas 31 fechas Stage B 2018Q1-2025Q3, ya consumidas; diagnóstico descriptivo sin autoridad de promoción.
- Métricas primarias: rank IC relativo a EUNL, directional accuracy, MAE relativo, P10-P90 terminal coverage y temporal IC por activo a 20/60 sesiones.
- Los dos brazos quedan frozen antes de la primera semana fresh ISO 2026-W42; no se elegirá retrospectivamente un ganador para fresh.
- Sello: `validation-runs/preregistration/timesfm-multivariate-context-v1-seal.json`, revisión 3; manifest crítico verificado 8/8 blobs PASS desde ChatGPT.
- Job CURRENT: `timesfm-multivariate-context-v1` / `TimesFM · multivariante nativo + contexto`.
- Producción sigue `LEGACY`; no cambia gates, sizing, órdenes ni arquitectura productiva.
- Runner ZeroGPU integrado en la fuente canónica existente `runner/timesfm/hf-space/app.py`; Stage A, Stage B y V1 comparten el mismo `TimesFM3Evaluator` y checkpoint verificado. El endpoint nuevo es `multivariate_context_predict`.
- Se eliminó la fuente Python paralela inicial para mantener un único runner del Space.
- El job compila `app.py` y verifica `/gradio_api/info` antes de cualquier Yahoo/inferencia; si el Space aún no expone el endpoint, falla cerrado con `TIMESFM_MULTIVARIATE_RUNNER_ENDPOINT_REQUIRED` antes del diagnóstico.
- Sello final revisión 5; diseño/model inputs siguen unopened para fresh y el diagnóstico histórico aún no se ha ejecutado con V1.
- Limitación operativa externa: el conector Hugging Face disponible en este chat tiene OAuth `read-repos` pero no escritura; no puede publicar directamente el commit del Space `fmaranis/timesfm-stage-a`. Debe sincronizarse allí el `runner/timesfm/hf-space/app.py` canónico antes de ejecutar el job.


#### TIMESFM_MULTIVARIATE_CONTEXT_V1 — remote endpoint preflight failure corrected 2026-10-05

- Primer intento del job se detuvo en `Guard endpoint runner TimesFM multivariante` con `TIMESFM_MULTIVARIATE_RUNNER_ENDPOINT_REQUIRED`.
- Guards previos PASS: sello, protocolo, contrato y sintaxis de `runner/timesfm/hf-space/app.py`.
- El fallo demuestra que el Space desplegado todavía no exponía `multivariate_context_predict`; no fue un fallo del modelo ni del diagnóstico.
- El intento se detuvo antes de Yahoo, payload, inferencia y outcomes: `diagnosticRunOpened=false`, `marketDataAccessedByV1=false`, `marketOutcomesOpened=false`.
- Corrección de producto: el endpoint remoto se comprueba ahora mediante `/gradio_api/info` dentro de `asyncPrerequisiteError` al cargar el Centro y antes de aceptar el POST de ejecución.
- Mientras el Space no exponga el endpoint, `readyToRun=false`, el botón queda `Bloqueado por preflight` y el job no pasa a RUNNING/FAILED.
- La misma comprobación se repite dentro de `runJob` como defensa adicional.
- Sello reseñado a revisión 6; ningún input/model rule del estudio cambió.
- El conector Hugging Face disponible en ChatGPT sigue teniendo sólo `read-repos`; no permite publicar el commit del Space desde este chat.

#### TIMESFM_MULTIVARIATE_CONTEXT_V1 — ZeroGPU duration failure and transport fix 2026-10-05

- Segundo intento del job llegó al paso `Yahoo REAL + TimesFM 3 · panel completo + covariables` y falló en el Space con `ZeroGPU illegal duration`.
- Resultado observado: el Space reportó una petición efectiva de GPU de 270 s; Hugging Face la rechazó por superar el máximo permitido para la cuenta actual.
- Este intento sí accedió a Yahoo histórico y preparó el payload, pero no recibió forecasts TimesFM y no llegó a calcular las métricas del diagnóstico.
- La muestra 2018Q1-2025Q3 ya estaba consumida; por tanto este acceso no tiene autoridad de promoción. La muestra fresh 2026-W42+ sigue unopened/outcomes unopened.
- Corrección de transporte, sin cambiar modelo/inputs/evaluación:
  - `MV_GPU_DURATION_SECONDS = 120`.
  - `MV_MAX_ANCHORS = 8`.
  - el cliente divide los 31 anchors históricos en lotes ordenados de máximo 8 y vuelve a ensamblarlos verificando count + order.
- Se añade runner API v2 con endpoint no-GPU `multivariate_context_status`.
- El Centro sólo habilita el job si el Space desplegado responde exactamente: apiVersion=2, maxAnchorsPerCall=8, gpuDurationSeconds=120, targetCount=9, pastOnlyCovariateCount=23, contextLength=512, forecastHorizon=60, productionAuthority=false y productionDefault=LEGACY.
- Si el Space conserva una versión vieja, el job queda bloqueado antes de Yahoo/inferencia con `TIMESFM_MULTIVARIATE_RUNNER_VERSION_REQUIRED`.
- Sello actualizado a revisión 8.

#### TIMESFM_MULTIVARIATE_CONTEXT_V1 — anonymous ZeroGPU quota failure corrected 2026-10-05

- Tercer intento falló después de desplegar runner v2: `ZeroGPU quota exceeded`.
- Hugging Face reportó `180s requested vs. 176s left`; no se devolvió ningún forecast TimesFM ni se calcularon métricas.
- La causa es de infraestructura/cuota: las llamadas API al Space no llevaban token y dependían de la cuota ZeroGPU anónima.
- Hugging Face recomienda autenticar llamadas API a ZeroGPU con `Authorization: Bearer HF_TOKEN`; la cuota pasa a la cuenta autenticada.
- Transporte V1 actualizado sin cambiar modelo, inputs ni reglas de evaluación:
  - runner API v3;
  - 8 anchors por lote;
  - 45 s declarados por lote;
  - `HF_TOKEN` obligatorio en backend (también se aceptan `HUGGINGFACE_TOKEN` y `HUGGING_FACE_HUB_TOKEN`);
  - preflight de cuota en `https://huggingface.co/api/spaces/zero-gpu/quota`;
  - mínimo conservador al arrancar: 270 GPU-s;
  - mínimo antes de cada lote: 70 GPU-s;
  - token nunca se persiste en evidencia/logs.
- Un token fine-grained usado para consultar cuota necesita `Billing > Read billing usage and payment method status`.
- El job queda bloqueado antes de Yahoo/inferencia si falta token, el token no puede consultar cuota, el runner desplegado no es v3 o la cuota restante es insuficiente.
- Muestra fresh 2026-W42+ continúa unopened/outcomes unopened.
- Sello actualizado a revisión 9.

- Hardening posterior: `.env.example` documenta `HF_TOKEN` como secreto server-side y `server.ts` redacciona `HF_TOKEN`, `HUGGINGFACE_TOKEN` y `HUGGING_FACE_HUB_TOKEN` en cualquier salida serializada.
- El valor del token nunca se versiona ni se incorpora al sello/evidencia.

#### TIMESFM_MULTIVARIATE_CONTEXT_V1 — diagnóstico histórico completado y cierre prospectivo 2026-10-06

- Ejecución completada `PASSED` el 2026-10-06; resultado metodológico: `POSTHOC_PANEL_SIGNAL_NO_COVARIATE_LIFT`.
- Cobertura: 31/31 anchors trimestrales utilizables, sin skips. Datos Yahoo Finance REAL; sin fallback sintético.
- Panel nativo 9 targets, sin covariables:
  - mean Rank IC 20/60 = `0.0986943164`;
  - directional accuracy 20/60 = `56.25%`;
  - P10-P90 coverage 20/60 = `69.3548%`;
  - 5/8 candidatos con temporal IC positivo.
- Panel + 23 covariables causales:
  - mean Rank IC 20/60 = `0.0687403994`;
  - directional accuracy 20/60 = `54.8387%`;
  - P10-P90 coverage 20/60 = `67.9435%`;
  - 5/8 candidatos con temporal IC positivo.
- Lift Rank IC de covariables vs panel = `-0.029954`: las covariables congeladas NO añaden señal agregada suficiente.
- Lectura por horizonte del panel sin covariables:
  - 20 sesiones: Rank IC `0.0506912`, dirección `52.0161%`; apenas supera los gates descriptivos y momentum (`0.06298`) queda ligeramente por encima en Rank IC.
  - 60 sesiones: Rank IC `0.1466974`, dirección `60.4839%`; LEGACY (`-0.03303`) y momentum (`-0.03840`) quedan negativos en Rank IC.
- Diagnóstico descriptivo adicional sobre la misma muestra consumida, sin autoridad de promoción:
  - Rank IC 60 sesiones por bloques 2018-20 / 2021-23 / 2024-25Q3 ≈ `0.127 / 0.143 / 0.187`;
  - Rank IC 20 sesiones por los mismos bloques ≈ `0.252 / -0.052 / -0.119`.
- Interpretación: hay información predictiva retenida en el panel nativo, especialmente a 60 sesiones; NO se retunea el protocolo para elegir sólo 60 porque la muestra está consumida.
- El brazo con covariables no se elimina del fresh: ambos brazos ya estaban congelados antes de la primera observación prospectiva y se recogerán lado a lado.
- No se evaluó trading, allocation, fiscalidad ni política económica. Producción continúa `LEGACY`.
- El job histórico `timesfm-multivariate-context-v1` queda `ARCHIVED` y no debe relanzarse sobre 2018Q1-2025Q3.

Prospectivo:
- Se reutiliza el único collector existente `timesfm-stage-b-prospective-confirmation-v1`; no se crea un motor/job paralelo.
- El collector pasa a `CURRENT` y conserva:
  - Stage B pairwise;
  - `TIMESFM_DIRECT_SELECTOR_V1` shadow ya congelado;
  - `FULL_PANEL_TARGETS_ONLY`;
  - `FULL_PANEL_PLUS_CAUSAL_COVARIATES`.
- Ambos brazos multivariantes se persisten antes de outcomes dentro de la misma hash-chain durable.
- Builder prospectivo OHLCV tiene guard de paridad contra el builder histórico sellado; el script que produjo el diagnóstico histórico fue restaurado exactamente a su blob sellado.
- No existía aún estado durable en `replay-results/validation-runs/timesfm-stage-b-prospective-confirmation-v1-state.json`, por lo que la muestra fresh seguía `NOT_OPENED` al reseñar.
- Sello prospectivo actualizado a revisión 6 / state schema 2 antes de W42.
- Primera semana elegible: `2026-W42`, comenzando el 2026-10-12; cadence `WEEKLY_FIRST_COMMON_TRADING_SESSION`; sin catch-up ni forecast retroactivo.
- Preflight del job prospectivo exige Space multivariante API v3, `HF_TOKEN`, `GITHUB_REPLAY_SYNC_TOKEN` y al menos 120 GPU-s de cuota autenticada para admitir con margen la llamada Stage B; el brazo multivariante vuelve a exigir >=70 GPU-s justo antes de su llamada.
- Producción y autoridad económica permanecen `LEGACY` / false.
- Las dos llamadas ZeroGPU semanales (`stage_b_predict` y `multivariate_context_predict`) envían `Authorization: Bearer HF_TOKEN`; ninguna rama prospectiva debe caer en cuota anónima.
- Sello prospectivo final de esta preparación: revisión 7. La muestra fresh continúa `NOT_OPENED` y sin outcomes.


#### TIMESFM_PANEL_STICKY_OOS_V1 — política económica OOS congelada 2026-10-06

- Objetivo: intentar monetizar la señal retenida de `TIMESFM_MULTIVARIATE_CONTEXT_V1` sin repetir el fallo del selector full-rotation.
- La política se diseñó después de observar la muestra consumida 2018Q1-2025Q3; por tanto ESA muestra no puede validar ni promocionar esta política.
- Política congelada antes de abrir el holdout:
  - señal: `FULL_PANEL_TARGETS_ONLY`;
  - horizonte usado por la política: 60 sesiones;
  - universo: EUNL + 8 candidatos congelados;
  - entrada: mejor candidato (rank 1) sólo si forecast relativo vs EUNL > 0;
  - hysteresis/no-trade buffer: mantener incumbente mientras siga rank <= 3 y forecast relativo >= 0;
  - si no existe candidato con ventaja positiva, fallback a EUNL;
  - sizing research: 100% shadow equity al activo seleccionado;
  - revisión: último día común de mercado de cada mes;
  - ejecución: `NEXT_OPEN`;
  - producción: `LEGACY`.
- Justificación económica externa revisada antes de abrir el holdout: la literatura de implementación de señales predictivas destaca que turnover y costes pueden destruir una señal útil; no-trade bands/hysteresis son una vía estándar para reducir churn.
- Holdout OOS reservado y todavía unopened al sellar:
  - 2025-10 a 2026-06;
  - 9 anchors mensuales;
  - outcomes hasta 2026-09-30;
  - esas information dates no fueron usadas por el research TimesFM anterior.
- Comparadores congelados:
  - `LEGACY_APP`;
  - `EUNL_CORE_DIRECT`;
  - `PANEL_TOP1_60_NAIVE`.
- Gate económico OOS:
  - Sticky debe batir a EUNL en >=10/15 escenarios;
  - Sticky debe batir a LEGACY en >=10/15;
  - mediana de exceso de retorno vs EUNL > 0;
  - mediana de exceso vs LEGACY > 0;
  - deterioro máximo de drawdown vs EUNL <= 5 pp;
  - cambios de ganador Sticky <= top-1 ingenuo.
- Un PASS sólo significa `PASS_OOS_ECONOMIC_SCREEN_CONTINUE_PROSPECTIVE`; NO promociona producción.
- Implementación integrada en el replay canónico:
  - mismo `DynamicHistoricalReplayEngine`;
  - mismos costes, impuestos, whole-share feasibility, cash y NEXT_OPEN;
  - no se creó un motor paralelo.
- Job `timesfm-panel-sticky-oos-v1` queda como único `CURRENT`.
- El collector `timesfm-stage-b-prospective-confirmation-v1` queda `PARKED` temporalmente y se conserva intacto para W42.
- Preflight TimesFM del job OOS exige runner multivariante v3, `HF_TOKEN` y >=160 GPU-s autenticados antes de abrir Yahoo/inferencia.
- Sello: `TIMESFM_PANEL_STICKY_OOS_V1_SEAL`, revisión 1.
- Al cerrar esta preparación: `holdout.opened=false`, `yahooAccessed=false`, `timesFmForecastsReturned=false`, `outcomesEvaluated=false`.


#### TIMESFM_PANEL_STICKY_OOS_V1 — resultado OOS FAIL y postmortem de señal 2026-10-06

- Ejecución OOS completada correctamente: job status `PASSED`, study status `FAIL_OOS_ECONOMIC_SCREEN_DO_NOT_PROMOTE`.
- Holdout abierto y consumido:
  - 9 anchors mensuales;
  - information dates 2025-10-31 → 2026-06-30;
  - outcomes hasta 2026-09-30;
  - Yahoo Finance REAL, sin fallback sintético.
- Resultado económico agregado:
  - Sticky bate EUNL/core: `0/15`;
  - Sticky bate LEGACY: `0/15`;
  - Sticky bate top-1 ingenuo: `15/15`;
  - mediana exceso Sticky vs core: `-10.2917 pp`;
  - mediana exceso Sticky vs LEGACY: `-9.4827 pp`;
  - mediana exceso Sticky vs top-1 ingenuo: `+16.2633 pp`;
  - máximo deterioro de drawdown vs core: `+16.0013 pp`.
- Comportamiento de selección:
  - Sticky eligió `4GLD` en 2025-10 y mantuvo `4GLD` en los 9 anchors;
  - `stickyChanges=0`;
  - top-1 ingenuo hizo `4` cambios.
- Interpretación metodológica:
  - el buffer/hysteresis sí redujo drásticamente churn y costes respecto al top-1 ingenuo;
  - la traducción económica 100% concentrada en un único ganador siguió fallando de forma clara frente a EUNL y LEGACY;
  - este FAIL NO invalida automáticamente la señal predictiva del panel; hay que separar señal de política.
- El holdout 2025-10→2026-06 queda consumido para cualquier política diseñada después de observar este resultado. No se permite retunear Sticky V1 y volver a evaluarlo sobre el mismo holdout.
- `timesfm-panel-sticky-oos-v1` queda `ARCHIVED` con histórico FAIL.
- Se crea `timesfm-panel-sticky-oos-v1-postmortem` como único `CURRENT` temporal:
  - reutiliza exclusivamente forecasts ya guardados y los Yahoo REAL ya descargados;
  - no llama a TimesFM/ZeroGPU ni abre muestra nueva;
  - calcula Rank IC 60 OOS, dirección, top-1 exact hit, top-1 dentro del top-3 real y retorno relativo real de la selección;
  - objetivo: decidir si falló la señal OOS o principalmente la política económica de concentración;
  - muestra consumida, sin autoridad de promoción ni retuning.
- El collector prospectivo W42 sigue `PARKED` hasta terminar este postmortem y después debe reactivarse como línea fresh/blind.
- Producción permanece `LEGACY`.


#### TIMESFM_PANEL_STICKY_OOS_V1_POSTMORTEM — señal OOS negativa 2026-10-06

- Postmortem completado correctamente: `CONSUMED_HOLDOUT_SIGNAL_DIAGNOSTIC_ONLY`.
- Holdout ya consumido: 9 anchors mensuales 2025-10-31 → 2026-06-30, horizonte 60 sesiones.
- Calidad de señal OOS del panel TimesFM a 60 sesiones:
  - mean Rank IC = `-0.240741`;
  - directional accuracy = `43.06%`;
  - anchors con Rank IC positivo = `3/9`;
  - top-1 exact hits = `1/9`;
  - top-1 previsto dentro del top-3 real = `4/9`;
  - exceso relativo real medio del activo Sticky seleccionado = `-2.4674 pp`.
- El deterioro aparece después de los primeros anchors:
  - 2025-10 Rank IC `+0.428571`, top-1 correcto;
  - 2025-11 `+0.238095`;
  - 2025-12 `-0.142857`;
  - 2026-01 y 2026-02 `-0.738095`;
  - 2026-03 `-0.357143`;
  - 2026-04 `-0.428571`;
  - 2026-05 `-0.595238`;
  - 2026-06 `+0.166667`.
- Interpretación:
  - el FAIL económico Sticky no puede atribuirse sólo a sizing/rotación;
  - la propia señal cross-sectional TimesFM 60 también falló en este OOS concreto;
  - el resultado histórico 2018Q1-2025Q3 queda como evidencia de señal pasada, pero no demuestra estabilidad temporal suficiente;
  - no se debe crear Sticky V2/V3 ni reajustar ranks/thresholds/horizonte usando este holdout consumido.
- `timesfm-panel-sticky-oos-v1-postmortem` queda `ARCHIVED`.
- Se reactiva `timesfm-stage-b-prospective-confirmation-v1` como único `CURRENT`.
- La siguiente evidencia válida debe venir del collector fresh/blind W42+ ya preregistrado, manteniendo simultáneamente Stage B pairwise, selector directo shadow, panel 9 y panel 9 + 23 covariables.
- Producción permanece `LEGACY`.


#### Operating Profitability — reactivación pre-TimesFM + regla de integración TimesFM 2026-10-06

- Se reconstruyó la línea pre-TimesFM con mejor evidencia económica histórica del proyecto:
  - `OPERATING_PROFITABILITY_DECILE_10_VW`;
  - diagnóstico 2016-01→2021-12: CAGR `20.80%` vs parent USA `17.52%`, exceso `+3.28 pp/año`, vs URTH `+6.58 pp/año`;
  - confirmación temporal preregistrada 2009-01→2014-12: CAGR `18.24%` vs parent USA `17.72%`, exceso `+0.52 pp/año`, vs desarrollado global `+4.42 pp/año`;
  - ambas ventanas PASS de señal; producción nunca fue promocionada.
- La tarea pendiente correcta era `CORE_OUTPERFORMANCE_PROFITABILITY_PIT_V1`: traducción stock-level causal de la misma familia usando S&P 500 histórico, SEC CompanyFacts con `filed <= signalDate`, selección top-decile value-weighted y ejecución NEXT_OPEN.
- Este protocolo ya estaba congelado antes de outcomes stock-level y no se modifica ahora.
- Se reactiva en `ResearchValidationCenter` como único `CURRENT`:
  - id: `core-outperformance-profitability-pit-v1`;
  - guards -> runtime/core -> TypeScript -> cálculo largo;
  - `SEC_EDGAR_USER_AGENT` es preflight obligatorio;
  - producción continúa `LEGACY`.
- `timesfm-stage-b-prospective-confirmation-v1` pasa temporalmente a `PARKED` hasta W42; su protocolo/sello no cambia.
- Regla de integración con TimesFM:
  - TimesFM NO cambia el filtro fundamental ni valida retrospectivamente Profitability;
  - primero debe resolverse Stage C1 de `CORE_OUTPERFORMANCE_PROFITABILITY_PIT_V1`;
  - sólo un `PASS_ACTIONABLE_TRANSLATION_GROSS_ONLY` permite diseñar/congelar un brazo separado de complementarity/contexto TimesFM dentro del harness existente;
  - ese brazo deberá preservar eligibility fundamental, causalidad, NEXT_OPEN, costes/fiscalidad/cash y `CORE_ARCHITECTURE_V1`;
  - TimesFM podrá investigarse como contexto de ranking/confianza/riesgo/timing, no como sustituto del factor ni como 100% al ganador;
  - cualquier validación combinada deberá usar muestra fresh/OOS adecuada; no se reutilizan los outcomes consumidos de TimesFM Sticky ni se retunea sobre ellos.
- PEAD R3 permanece PARKED; sigue siendo una línea ortogonal válida, pero no es la candidata pre-TimesFM con evidencia económica más fuerte.

- Hardening SEC EDGAR 2026-10-06:
  - SEC_EDGAR_USER_AGENT sigue siendo secreto server-side, no API key;
  - preflight exige ahora email de contacto además de texto identificador;
  - formato esperado: Custodia Trading Research <email-real>;
  - UI explica el formato y bloquea placeholders sin email;
  - el runner mantiene SEC_INTERVAL_MS=130 (~7,7 req/s), por debajo del límite SEC de 10 req/s;
  - este hardening no altera fórmula, universo, fechas, selección, weighting ni outcomes del protocolo PIT.

#### Operating Profitability PIT V1 → R2 · corrección pre-outcome de missing expenses 2026-10-06

- Ejecución V1 recibida:
  - job técnico `FAILED` porque el runner salió con código 1 al bloquear cobertura;
  - study status `BLOCKED_DATA_ACCESS`;
  - primer anchor 2016-06-30: `INCONCLUSIVE_OP_COVERAGE:2016-06-30:114`;
  - mínimo preregistrado: 250 evaluables;
  - no se abrió outcome stock-level ni Stage C1 económico.
- Diagnóstico de causa:
  - V1 exigía Revenue + COGS + SG&A + InterestExpense simultáneamente para el mismo fiscal year;
  - esa condición era deliberadamente más estricta que la construcción Fama/French;
  - Kenneth French documenta Revenue obligatorio + al menos uno de COGS / SG&A / InterestExpense;
  - réplicas estándar de Fama/French imputan a cero los componentes de gasto faltantes, exigiendo que al menos uno esté observado.
- V1 queda `ARCHIVED / INCONCLUSIVE_COVERAGE_PRE_OUTCOME_114_LT_250`; no se reduce el gate 250 y no se relanza como si fuese FAIL económico.
- Nueva versión pre-outcome: `CORE_OUTPERFORMANCE_PROFITABILITY_PIT_R2`:
  - fórmula preservada: `(Revenue - COGS - SG&A - InterestExpense) / positive BookEquity`;
  - Revenue obligatorio;
  - al menos uno de COGS/SG&A/InterestExpense debe estar observado;
  - componentes faltantes entre esos tres se imputan a 0;
  - `OperatingIncomeLoss` sigue prohibido como fallback;
  - `filed <= signalDate` intacto;
  - mismos anchors, universo, top decile, market-cap value weight, NEXT_OPEN, SPY/URTH y gates;
  - mínimo evaluables sigue 250; mínimo seleccionados 25; no se relajan criterios de cobertura.
- R2 se selló antes de outcomes en `validation-runs/preregistration/core-outperformance-profitability-pit-r2-seal.json`.
- Job `core-outperformance-profitability-pit-r2` pasa a único `CURRENT`; V1 queda archivado.
- Producción permanece `LEGACY`; TimesFM permanece PARKED hasta resolver primero esta traducción PIT.

- R2 pre-outcome hardening adicional antes de primera ejecución:
  - se detectó que el helper heredado `annualSeries` elegía un único tag XBRL global por longitud histórica;
  - esto contradice la intención de las listas de tags equivalentes y podía perder ejercicios cuando una compañía cambiaba de concepto XBRL;
  - R2 une ahora todos los tags equivalentes por `fiscalEnd`, elige el filing causal más reciente y usa prioridad de tag sólo como desempate;
  - no cambia fórmula, missing-expense rule, fechas, selección ni gates;
  - sello R2 reseñado a revisión 2 con `stockOutcomesOpened=false`; 5/5 blobs críticos verificados MATCH.

- Verificación final PIT R2 antes de ejecución:
  - unit de protocolo ejecutado localmente: PASS;
  - contrato estático sobre blob actual: PASS;
  - sello revisión 3: 5/5 blobs críticos MATCH;
  - `minimumEvaluable=250` y `minimumSelected=25` intactos;
  - `OperatingIncomeLoss` continúa prohibido;
  - coverage insuficiente se reportará como `INCONCLUSIVE_COVERAGE`, no como FAIL técnico;
  - outcomes siguen unopened en el sello.

#### Operating Profitability PIT R2 — FAIL económico cerrado 2026-10-07

- Ejecución técnica completada: job `PASSED`, exitCode 0; study status `FAIL_ACTIONABLE_TRANSLATION`.
- Stage C1 abrió los 5 periodos congelados con ejecución causal NEXT_OPEN y cobertura suficiente; ya no es un problema de datos.
- CAGR bruto:
  - candidato: `12.6832%`;
  - SPY: `17.5698%`;
  - URTH: `14.9861%`;
  - exceso vs SPY: `-4.8866 pp`;
  - exceso vs URTH: `-2.3029 pp`.
- Consistencia por periodo:
  - bate SPY: `0/5`;
  - bate URTH: `1/5`;
  - 2016: -7.5986 pp vs SPY / -7.2108 pp vs URTH;
  - 2017: -4.1132 / -1.0286;
  - 2018: -1.2971 / +2.1318;
  - 2019: -7.9487 / -3.6957;
  - 2020: -2.7238 / -1.5543.
- Veredicto congelado del runner: `STOP_TRANSLATION_NO_RETUNING`.
- No se abre Stage C2 económico y no se mezcla TimesFM con esta traducción fallida.
- No se modifica fórmula, decil, ponderación, fechas ni thresholds usando estos outcomes consumidos.
- Evidencia durable: `validation-runs/diagnostics/core-outperformance-profitability-pit-r2-result.json`.
- `core-outperformance-profitability-pit-r2` queda `ARCHIVED`.

#### Retorno a PEAD R3 2026-10-07

- Tras cerrar Profitability PIT R2, se reactiva `pead-yahoo-calendar-source-audit-r3` como único `CURRENT`.
- PEAD R3 sigue pre-price/pre-outcome:
  - Yahoo historical calendar by range;
  - doble PIT S&P 500;
  - 2024-01-15 → 2024-03-15;
  - entrada congelada = primera apertura regular estrictamente posterior al `reportDate`;
  - sin BMO/AMC inference;
  - sin fallback sintético;
  - `priceOutcomesFetched=false`, `economicOutcomesOpened=false`.
- Sello PEAD R3 reseñado técnicamente a revisión 2 sólo para actualizar hashes de routes/runtime/UI después de reactivarlo; metodología, muestra y gates no cambian.
- Si Source Audit R3 pasa, el siguiente paso ya preregistrado es `PEAD_ANALYST_SURPRISE_V1` a 60 sesiones; no se diseña una política económica hasta comprobar primero calidad predictiva.
- TimesFM prospectivo continúa PARKED hasta W42 y no se utiliza para rescatar retrospectivamente ninguna línea fallida.
- Producción permanece `LEGACY`.

#### KRONOS_MARKET_CONTEXT_V1 — roadmap + Stage A implementado 2026-10-07

- Se evaluó el repositorio oficial `shiyu-coder/Kronos` y se decidió integrarlo únicamente como capacidad research/shadow dentro de `CORE_ARCHITECTURE_V1`.
- Motivación:
  - Kronos está diseñado específicamente para K-lines/OHLCV financieros;
  - `Kronos-small` tiene 24.7M parámetros y contexto máximo 512;
  - licencia MIT;
  - aporta sampling autoregresivo que permite estimar distribución de trayectorias, no sólo forecast puntual.
- Pins congelados:
  - source repo commit: `67b630e67f6a18c9e9be918d9b4337c960db1e9a`;
  - model: `NeoQuasar/Kronos-small@901c26c1332695a2a8f243eb2f37243a37bea320`;
  - model SHA256: `b082dfcbd8e8c142a725c8bbb99781802f38fec81210e13479effb32b3c3e020`;
  - tokenizer: `NeoQuasar/Kronos-Tokenizer-base@0e0117387f39004a9016484a186a908917e22426`;
  - tokenizer SHA256: `59d85f6af76a2c3b8240ea06cb21db4213b4eeca053f246b23e29cf832fc6bee`.
- Riesgo metodológico importante:
  - el cutoff temporal de pretraining de Kronos no está documentado de forma verificable;
  - existe una issue pública solicitando esa fecha;
  - por tanto cualquier backtest histórico Kronos se considera diagnóstico/descriptivo y no puede promocionar producción;
  - primera evidencia promocionable debe ser prospectiva posterior al freeze; primera semana elegible prevista: `2026-10-12`.
- Roadmap congelado en `docs/KRONOS_MARKET_CONTEXT_ROADMAP_2026-10-07.md`:
  1. Stage A smoke técnico sin mercado/outcomes;
  2. Stage B benchmark histórico descriptivo vs TimesFM/momentum;
  3. Stage C incorporación como brazo shadow al collector prospectivo semanal existente;
  4. Stage D PEAD + Kronos sólo de forma prospectiva, sin usar PEAD-2024 como OOS promocionable;
  5. Stage E integración productiva únicamente si evidencia fresh lo justifica.
- Stage A implementado:
  - id: `kronos-stage-a-smoke-v1`;
  - estado inicial: `PARKED`; PEAD R3 permanece único `CURRENT`;
  - runtime Python aislado local `.research-python/kronos-v1`;
  - instalación CPU Torch pinneada;
  - código oficial Kronos se descarga en runtime al commit congelado y se verifica con Git blob SHA;
  - pesos model/tokenizer se descargan desde Hugging Face a revisiones congeladas y se verifican SHA256;
  - smoke usa únicamente OHLCV sintético;
  - 4 trayectorias individuales con seeds deterministas;
  - salida incluye `P(return>0)` y `P(log-close slope>0)`;
  - no se usa el promedio interno de `sample_count` para inferir probabilidad;
  - `marketPricesFetched=false`, `marketOutcomesOpened=false`, `economicPolicyOpened=false`;
  - producción `LEGACY`, `productionAuthority=false`.
- Sello: `validation-runs/preregistration/kronos-stage-a-smoke-v1-seal.json`, revisión 3.
- PEAD R3 fue reseñado técnicamente a revisión 3 porque routes/runtime/UI cambiaron al registrar Kronos PARKED; metodología, muestra, gates y outcomes PEAD no cambiaron.
- Regla de integración:
  - Kronos no crea motor paralelo;
  - si Stage A y benchmarks justifican seguir, se añadirá como contexto/shadow al collector prospectivo existente;
  - no se usará como selector 100% al ganador sin política económica separada y validación fresh.


#### PEAD Source Audit R3 — PASS y apertura del diagnóstico de señal 2026-10-07

- Resultado live recibido y persistido exactamente en `validation-runs/diagnostics/pead-yahoo-calendar-source-audit-r3-result.json`.
- Job técnico: `PASSED`, exitCode 0.
- Study status: `PASS_SOURCE_CAUSALITY_READY_FOR_SIGNAL_PREREGISTRATION_R3`.
- Ventana: 2024-01-15 → 2024-03-15.
- Fuente earnings: Yahoo Finance historical calendar by range, provenance REAL.
- Universo: doble PIT S&P 500, provenance STATIC_REFERENCE.
- Resultado audit:
  - raw calendar rows: 3585;
  - PIT events: 470;
  - actual+estimate: 470 / 100%;
  - surprise finite: 470 / 100%;
  - causal eligible: 470;
  - R1 overlap: 454 / 98.4816%;
  - new vs R1: 16;
  - duplicates: 0;
  - directional contradictions: 0;
  - unparseable calendar rows: 0;
  - terminal pagination page seen: true.
- Timing Yahoo continúa UNKNOWN 470/470 y tiene autoridad DIAGNOSTIC_ONLY_NOT_A_GATE.
- Ejecución causal preservada: `FIRST_REGULAR_OPEN_STRICTLY_AFTER_REPORT_DATE`; announcement-day return excluido; no BMO/AMC inference.
- Todos los gates R3 PASS.
- R3 queda `ARCHIVED` como evidencia causal cerrada.
- Sello R3 actualizado a revisión 6 tras el PASS y reseals técnicos pre-price; `priceOutcomesFetched=false` y `economicOutcomesOpened=false`.

#### PEAD_ANALYST_SURPRISE_V1 — habilitado pre-price 2026-10-07

- Pasa a único `CURRENT` tras PASS de Source Audit R3.
- El protocolo sigue exactamente congelado:
  - predictor: Yahoo Surprise(%);
  - horizonte: 60 sesiones;
  - benchmark: SPY;
  - entrada: primera apertura regular estrictamente posterior al reportDate;
  - salida: adjusted close exactamente 60 sesiones después;
  - mínimo source events: 440;
  - mínimo absoluto price coverage: 415;
  - mínimo price coverage: 90%;
  - Spearman > 0;
  - Q5-Q1 > 0;
  - Q5 mean excess return > 0;
  - Q5 excess hit-rate > 50%;
  - p unilateral Spearman < 0.05;
  - p unilateral Q5-Q1 < 0.05;
  - 2000 permutaciones within-report-week, seed 20260929.
- Con 470 eventos source, el gate efectivo de cobertura por porcentaje será al menos 423 outcomes utilizables.
- Se corrigió únicamente semántica de ejecución: un FAIL/INCONCLUSIVE científico ya no convierte el job técnico en FAILED; sólo errores reales de runtime/red producen fallo técnico.
- Sello de señal actualizado a revisión 4 con `sourceReadiness=READY_R3_LIVE_PASS`.
- Antes de la primera ejecución de señal: `priceOutcomesOpened=false`, `economicPolicyOpened=false`.
- Un PASS sólo autoriza diseñar confirmación fresh; no abre sizing ni política económica.
- Un FAIL termina la línea de señal sin retuning sobre esta muestra.
- Producción permanece `LEGACY`.
- Kronos Stage A continúa `PARKED`; no se mezcla con esta muestra PEAD histórica.

- La UI del Centro muestra Spearman, p-values, Q5−Q1, Q5 excess mean, hit-rate y cobertura para `PEAD_ANALYST_SURPRISE_V1`.

#### Fix sello PEAD fuente cerrada 2026-10-07

- Fallo observado en `Guard PEAD fuente cerrada`: `PEAD_SEAL_MISMATCH` sobre `server/researchValidationRoutes.ts`.
- Causa: el sello archivado `PEAD_EARNINGS_SOURCE_AUDIT_V1` fingerprintaba archivos globales mutables del Centro (`researchValidationRoutes.ts` y `researchValidationRuntime.unit.ts`). La integración PARKED de Kronos y cambios posteriores de routing alteraron esos blobs sin modificar la auditoría PEAD histórica.
- Corrección:
  - el sello archivado deja de fingerprintar esos dos archivos globales mutables;
  - conserva fingerprints de los artefactos source-specific e históricos de PEAD;
  - el propio guard sigue comprobando por separado que el job PEAD fuente permanece `ARCHIVED`, que hay <=1 CURRENT y que no reaparece `requiresEodhdApiKey`.
- Verificación directa contra blobs actuales de `main`: PASS, 0 mismatches.
- No cambian fuente, ventana, universo, gates, resultado archivado, precios ni outcomes económicos.

#### PEAD_ANALYST_SURPRISE_V1 — FAIL señal cerrado 2026-10-07

- Ejecución técnica: `PASSED`, exitCode 0.
- Veredicto científico: `FAIL_SIGNAL_DIAGNOSTIC_NO_POLICY`.
- Cobertura suficiente: `455/470 = 96.8085%`, mínimo efectivo 423.
- Métricas congeladas:
  - Spearman rho: `0.0055894`;
  - p unilateral Spearman: `0.3653173`;
  - Q1 mean excess 60: `-1.7382%`;
  - Q5 mean excess 60: `-0.3395%`;
  - Q5-Q1: `+1.3986 pp`;
  - p unilateral Q5-Q1: `0.1589205`;
  - Q5 excess hit-rate: `46.1538%`.
- Gates:
  - price coverage PASS;
  - signo Spearman positivo por margen mínimo, pero significancia FAIL;
  - spread extremo positivo, pero significancia FAIL;
  - long-side mean excess FAIL;
  - long-side hit-rate FAIL.
- Interpretación: Surprise(%) por sí sola no muestra señal predictiva útil a 60 sesiones en esta muestra.
- La muestra queda consumida: `DIAGNOSTIC_CONSUMED_AFTER_THIS_RUN`.
- No se retunean horizonte, predictor, quintiles, thresholds ni p-values con estos outcomes.
- No se abre política económica.
- Evidencia durable: `validation-runs/diagnostics/pead-analyst-surprise-v1-result.json`.
- `pead-analyst-surprise-v1` queda `ARCHIVED`.

#### Kronos Stage A activado 2026-10-07

- Tras cerrar PEAD signal V1, `kronos-stage-a-smoke-v1` pasa a único `CURRENT`.
- Sello Kronos actualizado a revisión 4 únicamente por cambio de visibilidad PARKED→CURRENT.
- No se han abierto datos de mercado ni outcomes Kronos:
  - `marketPricesFetched=false`;
  - `marketOutcomesOpened=false`;
  - `economicPolicyOpened=false`.
- Stage A sigue siendo smoke técnico sintético y production remains `LEGACY`.

#### Fix Kronos Stage A · pip/ensurepip ausentes 2026-10-07

- Fallo live observado después de que todos los guards rápidos y TypeScript pasasen:
  - `python3` disponible;
  - `python3 -m pip` no disponible;
  - `python3 -m ensurepip` no disponible;
  - error previo: `KRONOS_PIP_UNAVAILABLE:/usr/bin/python3: No module named ensurepip`.
- Causa: el bootstrap Kronos V1 sólo contemplaba pip del sistema o `ensurepip`, pero el runtime de la app es una distribución Python mínima.
- Corrección runtime-only:
  1. probar `python -m pip`;
  2. intentar `python -m ensurepip --upgrade`;
  3. si ambos fallan, descargar `https://bootstrap.pypa.io/get-pip.py` usando `urllib.request` de la stdlib;
  4. instalar pip en `.research-python/kronos-pip-bootstrap` mediante `--target`;
  5. añadir ese directorio a `PYTHONPATH` y usar ese pip para instalar Torch CPU y requirements Kronos en `.research-python/kronos-v1`.
- No usa `sudo`, `apt`, venv ni modifica Python del sistema.
- Nuevo guard: `tests/kronosPipBootstrap.unit.mjs`; se ejecuta antes del resto del Stage A.
- Sello `KRONOS_STAGE_A_SMOKE_V1` actualizado a revisión 5 por cambio exclusivamente runtime:
  - `methodologyChanged=false`;
  - `marketPricesFetched=false`;
  - `marketOutcomesOpened=false`;
  - `economicPolicyOpened=false`.
- Verificación de integridad: 8/8 blobs del sello MATCH; Kronos sigue como único `CURRENT`.

#### Fix falso positivo guard Kronos pip bootstrap 2026-10-07

- Fallo observado: `kronosPipBootstrap.unit` rechazó el runner por regex `/sudo|apt-get|apt install/`.
- Causa: el propio log informativo contenía el texto `without sudo/apt`; no existía ninguna ejecución real de `sudo`/`apt`.
- Corrección guard-only:
  - eliminado el regex global sobre texto;
  - ahora se comprueba explícitamente ausencia de llamadas ejecutables `run('sudo'|'apt-get'|'apt')` y `spawnSync(...)` equivalentes.
- Runtime Kronos no cambia.
- Sello Kronos Stage A actualizado a revisión 6:
  - `guardOnly=true`;
  - `runtimeOnly=true`;
  - `methodologyChanged=false`;
  - mercado/outcomes/política siguen cerrados.
- Verificación: 8/8 blobs sellados MATCH y todos los checks del nuevo guard PASS.

#### Fix falso positivo contrato Kronos Stage A 2026-10-07

- Fallo observado en `kronosStageAContract.unit`: regex global `/sudo|apt-get|github actions/i` detectó el texto informativo `without sudo/apt` del runner.
- No existía ejecución real de comandos privilegiados.
- Corrección guard-only:
  - eliminado el regex global sobre texto del contrato;
  - se comprueban explícitamente llamadas ejecutables `run/spawnSync('sudo'|'apt-get'|'apt')`;
  - se mantiene el bloqueo textual específico de GitHub Actions.
- Verificación conjunta:
  - `kronosPipBootstrap.unit` sin regex global;
  - `kronosStageAContract.unit` sin regex global;
  - ambos verifican comandos reales;
  - runner no contiene llamadas privilegiadas;
  - bootstrap repo-local `get-pip.py` permanece intacto.
- Sello Kronos Stage A revisión 7; 8/8 blobs MATCH; metodología y outcomes sin cambios.

#### Kronos Stage A PASS + Stage B preregistrado 2026-10-07

- Resultado live de `kronos-stage-a-smoke-v1`: job técnico `PASSED`, exitCode 0, study `PASS_STAGE_A_TECHNICAL_SMOKE`.
- Stage A confirmó:
  - código oficial pinneado y blobs verificados;
  - modelo/tokenizer y SHA256 verificados;
  - runtime Python 3.10.12 + Torch 2.8.0 CPU;
  - 4 trayectorias individuales preservadas;
  - misma seed exactamente reproducible (`sameSeedMaxAbsDiff=0`);
  - seeds distintas producen dispersión (`pathDiversityStdMax=0.4976874`);
  - probabilidades finitas;
  - sin precios de mercado ni outcomes.
- Evidencia durable: `validation-runs/diagnostics/kronos-stage-a-smoke-v1-result.json`.
- Stage A queda `ARCHIVED`.

#### KRONOS_STAGE_B_DIAGNOSTIC_V1 — CURRENT

- Stage B queda preregistrado y sellado antes del primer resultado histórico Kronos.
- Reutiliza exactamente la muestra ya consumida de `TIMESFM_STAGE_B_PREDICTIVE_BENCHMARK_V1`:
  - 31 anchors trimestrales, 2018Q1 → 2025Q3;
  - core EUNL;
  - 8 candidatos SXR8/EQQQ/EXSA/IS3N/ZPRV/EXH1/IBCI/4GLD;
  - Yahoo REAL;
  - contexto 512;
  - horizontes primarios 20/60.
- Sampling congelado:
  - 20 trayectorias por activo/anchor;
  - T=1.0, top_p=0.9, top_k=0;
  - batch por chunks de 3 activos;
  - `sample_count=1` por copia para preservar cada trayectoria individual.
- Métricas congeladas:
  - cross-sectional RankIC;
  - directional accuracy relativa;
  - Brier absoluto de subida;
  - temporal IC por activo;
  - comparación RankIC con momentum;
  - comparación con resultado TimesFM Stage B existente si está disponible.
- El runner guarda checkpoint tras cada anchor en `.runtime/kronos-stage-b-v1/progress.json` y reanuda tras interrupciones.
- Cutoff temporal de pretraining sigue desconocido: todo Stage B es DESCRIPTIVE_ONLY y no puede promocionar producción.
- Sello: `validation-runs/preregistration/kronos-stage-b-diagnostic-v1-seal.json`; 5/5 blobs específicos MATCH.
- `kronos-stage-b-diagnostic-v1` es el único `CURRENT`; producción permanece `LEGACY`.

#### Fix falso positivo producción Kronos Stage B 2026-10-07

- Fallo observado en `kronosStageBDiagnosticV1Contract.unit`: regex multilinea `/productionAuthority.*True/s` atravesaba contenido no relacionado y encontraba un `True` posterior.
- Stage B todavía no había arrancado; el fallo fue exclusivamente del guard.
- Corrección guard-only:
  - exigir literal exacto `productionAuthority: False` en el runner Python;
  - rechazar literal exacto `productionAuthority: True`;
  - eliminado el regex multilinea ambiguo.
- Verificación:
  - contrato usa checks exactos False/True;
  - runner contiene `productionAuthority: False` y no contiene `True`;
  - sello Stage B revisión 2;
  - 5/5 blobs específicos MATCH;
  - metodología, runtime y política sin cambios.

#### Kronos Stage B · hardening de recursos tras hang en anchor 1 2026-10-07

- Ejecución live llegó correctamente hasta `[Kronos B] anchor 1/31 2018Q1` después de PASS de todos los guards y Stage A.
- El diseño inicial agrupaba hasta `3 activos × 20 paths = 60 series` en un único `predict_batch` de 60 pasos sobre CPU.
- Síntoma observado: alta carga / app no responsiva mientras el primer batch seguía ejecutándose.
- Cambio exclusivamente de ejecución, antes de observar métricas finales Kronos:
  - mismas 20 trayectorias por activo/anchor;
  - mismos seeds, assets, 31 anchors, horizontes 20/60, métricas y gates;
  - 1 activo por vez;
  - 4 trayectorias por minibatch;
  - Torch limitado a 1 hilo CPU + 1 hilo interop;
  - heartbeat visible en cada minibatch;
  - checkpoint parcial por activo/path en `.runtime/kronos-stage-b-v1/progress.json` con escritura atómica.
- Si se interrumpe dentro de un anchor, la siguiente ejecución reanuda desde las trayectorias ya persistidas, no sólo desde el último anchor completo.
- Sello Stage B revisión 3: `resourceOnly=true`, `methodologyChanged=false`, `finalKronosMetricsObservedBeforeChange=false`.

#### Fix sintaxis Kronos Stage B tras hardening recursos 2026-10-07

- Fallo live: `SyntaxError` en `backend/scripts/kronos_stage_b_diagnostic.py` línea 171.
- Causa: el parche de hardening dejó un `\\n` literal entre `torch.set_num_threads(1)` y `torch.set_num_interop_threads(1)`.
- Corrección syntax-only:
  - dos líneas Python reales correctamente indentadas;
  - sin cambios en paths, anchors, seeds, horizontes, métricas, gates ni batching resource-safe.
- Verificación del runner:
  - no queda `\\n` literal en `main()`;
  - `torch.set_num_threads(1)` presente;
  - `torch.set_num_interop_threads(1)` presente.
- Sello Stage B revisión 4: `syntaxOnly=true`, `resourceOnly=true`, `methodologyChanged=false`.
- 5/5 blobs específicos MATCH.

#### Fix final newline literal + py_compile Kronos Stage B 2026-10-07

- Segundo `SyntaxError` live localizado en el checkpoint post-anchor: quedaba un único `\\n` literal residual en el runner.
- Se eliminó ese último `\\n` literal; verificación posterior: count=0.
- Se añadió guard previo `python3 -m py_compile backend/scripts/kronos_stage_b_diagnostic.py` antes de cualquier runtime Kronos Stage B.
- El hardening resource-safe permanece sin cambios: 1 hilo CPU, 4 paths por minibatch, 20 paths totales y checkpoint parcial.
- Sello Stage B revisión 5; 5/5 blobs específicos MATCH.


#### Kronos Stage B · ETIMEDOUT de dos horas y preservación de checkpoint — 2026-10-11

- Fallo real observado: `Error: spawnSync python3 ETIMEDOUT` tras 7.200.000 ms en `scripts/kronosStageBDiagnosticLive.mjs`. La inferencia había terminado el anchor 2018Q1 y avanzado hasta 2018Q2 EXSA; no hubo fallo de modelo ni de guards.
- El proceso Node fijaba artificialmente un límite de 2 h para una muestra cuya ejecución CPU necesita bastante más. Se retira sólo dicho timeout: `inherit:true,timeout:0`. El backend sigue gestionando el mismo job del `ResearchValidationCenter`; no se crea otro motor ni se ejecuta en GitHub Actions.
- Se conserva sin reducción la muestra preregistrada: 31 anchors, 9 activos (EUNL + 8), 20 paths por activo/anchor, contexto 512, horizonte 60 y métricas 20/60. `LEGACY` mantiene autoridad de producción; los diagnósticos son descriptivos y no promocionables por cutoff de pretraining desconocido.
- Los checkpoints siguen en `.runtime/kronos-stage-b-v1/progress.json`. La escritura atómica ahora añade `fsync`. En cada minibatch se guardan también los estados aleatorios de Torch y NumPy para reanudación exacta de la secuencia de generación dentro del mismo anchor.
- Los checkpoints de la revisión anterior, sin estado aleatorio, se admiten **sin descartar ninguna trayectoria ya calculada**. Para las nuevas trayectorias pendientes se emplea una semilla de continuación distinta y determinista, evitando volver a partir del mismo estado RNG inicial. Este rescate es técnico, no una nueva política de señal ni una nueva selección de parámetros. La reanudación de un checkpoint legacy **no es bit-a-bit equivalente** a una ejecución ininterrumpida anterior.
- Un checkpoint corrupto no se ignora ni se reemplaza silenciosamente: bloquea con `KRONOS_STAGE_B_CHECKPOINT_CORRUPT_RESTORE_BACKUP`. Las trayectorias nuevas deben tener longitud y valores válidos.
- En el Centro de validación, el job Kronos puede **consultar progreso**, **descargar copia JSON** y **restaurar copia JSON** cuando no existe checkpoint y no hay job RUNNING. Se impide sobreescribir progreso previo en una restauración.
- Atención: `.runtime` es almacenamiento del entorno backend, no GitHub ni un almacenamiento garantizado entre reconstrucciones. Si AI Studio destruye el entorno, puede perderse el checkpoint salvo que exista una copia descargada. El historial del log no prueba por sí solo que el archivo siga existiendo.
- Se incorpora un guard de superficie Node y un guard de comportamiento TypeScript previo a inferencia, junto con los guards existentes y `py_compile`.
- Sello Stage B revisión 6: `methodologyChanged=false`, `rngStateCheckpointed=true`, `wallClockTimeoutRemoved=true`; **6/6 blobs** específicos coinciden en GitHub.
- La eliminación del timeout elimina el fallo artificial pero **no demuestra mayor velocidad por trayectoria**. No se tocó número de hilos CPU ni se realizaron retunings sobre resultados.
- Verificación desde GitHub: checks de integridad estática y blobs. Los unit tests/TypeScript completos y una reanudación live aún requieren ejecución en backend/app; no se afirma PASS runtime no observado.


#### Kronos Stage B · descarga interceptada por AI Studio Cookie check — 2026-10-11

- Un archivo descargado con nombre `kronos-stage-b-checkpoint.json` resultó ser HTML de AI Studio con título `Cookie check`, no datos del checkpoint. Evidencia de descarga defectuosa, **no prueba de pérdida de `.runtime`**.
- Causa superficial: la UI empleaba un enlace directo `<a href="/api/.../checkpoint/download" download>`, vulnerable a que la navegación/descarga en preview incrustado fuese redirigida al control de cookies de AI Studio.
- Reparación de la misma pantalla existente: descarga por `fetch` con credenciales del origen, `no-store`, verifica HTTP y contenido real JSON `version=KRONOS_STAGE_B_DIAGNOSTIC_V1`, campos `completed`/`partial`, rechaza `text/html` y el documento `<!doctype html>` aunque el servidor responda HTTP 200, y sólo entonces crea la descarga JSON local.
- La UI da error explícito si recibe HTML/cookie gate; en ese caso no produce otra falsa copia JSON.
- Guard específico `tests/kronosCheckpointTransfer.unit.ts` registrado como preflight de Stage B. Se ejecutaron 8/8 casos de comportamiento del validador en aislamiento V8 a partir del código real del HEAD (aceptación JSON válido/rechazo HTML y estructuras incorrectas); **no se afirma prueba end-to-end del navegador**.
- Esta revisión modifica sólo transferencia/UX y guard en `ResearchValidationCenter`; no cambia runner de inferencia, sample, seed, checkpoints, resultados, sellos ni `LEGACY` de producción.
- Precaución operativa: **no reiniciar/reconstruir AI Studio antes de asegurar una copia verdadera del checkpoint del backend actual**, ya que `.runtime` puede ser efímero. Abrir la app fuera del iframe o resolver la autenticación de cookies puede permitir la descarga existente sin despliegue.


#### Kronos Stage B · «Revisar progreso» sin respuesta visible — 2026-10-12

- Usuario informó que pulsar «Revisar progreso» no tenía efecto visible, tras un cuelgue de backend y un intento anterior de descarga que terminó en HTML de AI Studio Cookie check.
- La ruta `/api/alerts/research-validation/kronos-stage-b/checkpoint/status` existe y está montada en el backend; **desde GitHub no es posible comprobar el estado vivo ni leer el fichero `.runtime/kronos-stage-b-v1/progress.json` del backend del usuario**.
- Defecto confirmado en la UI: `inspectKronosCheckpoint()` llamaba a `fetch` sin mostrar estado de espera, sin timeout y con fallos relegados a un texto pequeño; `response.json()` no diferenciaba la página HTML de cookies de datos válidos.
- Corregido **sólo flujo de consulta/read-only**: muestra mensaje inmediato y botón `Consultando…`; `AbortController` corta la espera a 12 s; verifica HTTP y estructura JSON; detecta HTML Cookie check incluso con HTTP 200; distingue checkpoint confirmado, ausencia real comunicada por backend, fallo de red, error y timeout, con mensajes visibles `aria-live`. Un error de red no se interpreta como pérdida de checkpoint.
- `tests/kronosCheckpointTransfer.unit.ts`, ya integrado como guard previo al runtime, amplía casos de HTML, HTTP 403, respuesta no JSON, contadores inválidos y estados válidos. Ejecución aislada de la función de parseo usando V8: 9/9 casos PASS. Verificados contrato UI y ausencia de cambios en el cálculo.
- No se modificaron runner, semillas, horizontes, número de trayectorias, protección de backups, `LEGACY` ni sello Kronos Stage B revisión 6.
- **No sincronizar o reconstruir el entorno actual antes de tener copia válida del checkpoint**, porque `.runtime` puede ser efímero; la corrección de frontend requiere despliegue para ser visible, pero no justifica perder el entorno del cálculo.
- Persistencia y disponibilidad real de los checkpoints **no verificadas**. No se afirma test end-to-end del navegador/AI Studio ni recuperación consumada.


#### Kronos Stage B · checkpoint durable GitHub replay-results — 2026-10-12

- Causa de la pérdida anterior: el checkpoint `.runtime/kronos-stage-b-v1/progress.json` no sobrevivió al reinicio/reconstrucción del entorno de AI Studio. El archivo descargado previamente era HTML de Cookie check; los cálculos antiguos no se han recuperado ni se afirma que estén en GitHub.
- Integrado **en el mismo job** `kronos-stage-b-diagnostic-v1` del `ResearchValidationCenter` un almacén duradero: `scripts/kronosStageBDurableStore.mjs`. Reutiliza la infraestructura existente `GITHUB_REPLAY_SYNC_TOKEN`, `GITHUB_REPLAY_SYNC_REPOSITORY` (por defecto `fmaranis/Trading`) y `GITHUB_REPLAY_SYNC_BRANCH` (por defecto `replay-results`); ruta remota `validation-runs/kronos-stage-b-v1-progress.json`.
- El job exige `GITHUB_REPLAY_SYNC_TOKEN` y ejecuta `bootstrap` del checkpoint remoto **antes** de Stage A y del cálculo. El runner directo también comprueba/restaura la copia remota antes de Yahoo o cargar modelos. Nunca utiliza GitHub Actions para los cálculos.
- En el primer arranque sólo se crea una línea base remota vacía cuando no existe ni checkpoint local ni remoto. Si existe la copia de GitHub, se reconstruye el estado local. Si el local tiene trayectorias nuevas compatibles se sincroniza; si divergen, se bloquea sin sobrescribir.
- Cada minibatch de cuatro trayectorias continúa escribiéndose localmente con `fsync`. Al completar **cada activo (20 paths)** se sube el checkpoint íntegro a GitHub con escritura condicional por blob SHA y lectura de comprobación `read-after-write`; se repite tras cerrar el anchor. Si falla GitHub, no se sigue consumiendo CPU: queda el progreso local y la última copia remota verificada.
- Se conserva la compatibilidad con checkpoints de v6 (incluidos RNG Torch/NumPy). No se han cambiado las 31 fechas trimestrales, 9 activos, 20 trayectorias, seeds del modelo, horizonte 60, context 512, 20/60 métricas, ni restricciones de producción.
- `/kronos-stage-b/checkpoint/status` consulta también la copia remota, incluso si se pierde `.runtime`. La UI distingue `durablePaths` (confirmadas en GitHub) y `locallySavedPaths`. La descarga devuelve la copia válida más avanzada cuando hay consistencia. No interpreta problemas de credenciales/red como ausencia del checkpoint.
- Protección anti-retroceso: se comparan las trayectorias guardadas y anchors completados, no se cambian pronósticos existentes ni se sobreescriben ramas productivas `main/master`. Escritura GitHub con CAS por SHA, verificación de lectura posterior y errores fail-closed.
- Nuevos guards locales de contrato/superficie y pruebas con GitHub simulado en `tests/kronosStageBDurableStore.unit.mjs` para persistencia, pérdida de carpeta local, restauración, indisponibilidad remota, conflicto y protección de rama. Se ejecutaron 10/10 escenarios equivalentes sobre el código real transformado en un aislamiento V8 (sin conexión externa); los guard tests del backend y `tsc --noEmit` siguen pendientes de ejecutar en el entorno de la app, antes de cualquier cálculo.
- Sello Stage B revisión 7, `persistenceOnly=true`, `methodologyChanged=false`, `productionAuthority=false`. `LEGACY` permanece productivo.
- **Importante**: la persistencia duradera será operativa sólo tras confirmar que el backend tiene un token GitHub con permiso de lectura y escritura en la rama `replay-results`. No se ha lanzado ningún backtest largo ni se ha creado aún el checkpoint remoto desde el backend de AI Studio. La fase técnica se considera preparada pero su primera sincronización live permanece sin verificar.


### 2026-10-25 — giro metodológico hacia auditoría de decisiones, sin cambios productivos

- Fuente: `docs/APP_FLOW_AND_ROADMAP.md` (ruta añadida). No hay cambio de código/authority ni nuevo motor/pantalla/job.
- Kronos Stage B: verificación GitHub directa del checkpoint duradero `replay-results/validation-runs/kronos-stage-b-v1-progress.json`: 680/5.580 paths almacenados, 2018Q1-Q3 completos y 2018Q4 parcial (7 activos ×20). Estado del proceso live **NO VERIFICADO**. Preservar muestra, sello y checkpoint; no ejecutar de nuevo a ciegas ni declarar resultados finales.
- Primer diagnóstico read-only guardado en `replay-results/validation-runs/diagnostics/decision-audit-pilot-2019-2022-v1.json` usando el replay publicado 2026-09-11: 2019-2022, capital 13.000 EUR, 18 ejecuciones, engine 17.572,29 EUR vs structural core 20.365,50 EUR, diferencia -2.793,21 EUR; drawdown 30,80% vs 33,76%. Reproducción de resumen preexistente, no nueva validación. Muestra **CONSUMED**.
- Próxima acción: diagnóstico causal por etapas sobre replay existente y un solo A/B de política con reach, mismo cash/flujos/costes/fiscalidad/benchmark; congelar antes de abrir nuevo holdout fresh. No optimización retrospectiva; no nuevos costes/servicios de pago. Producción sigue `LEGACY`.


### 2026-10-25 — hoja de ruta de ejecución decision-first / coste adicional 0 EUR

- Nueva hoja de ruta ejecutable en `docs/DECISION_FIRST_EXECUTION_PLAN_2026-10-25.md`. Prioridad: H0 estabilidad/pausas Kronos; H1 auditoría read-only de decisiones existentes; H2 replay A/B causal único; H3 confirmación fresh; H4 evaluar hosting web/worker persistente sin pagos nuevos; H5 modelos ligeros + Kronos/TimesFM sujetos a valor incremental.
- Comprobación del código de `main`: el `ResearchValidationCenter` usa `spawn` asíncrono para pasos, pero Kronos Stage B usa CPU en el mismo runtime, procesa 20 paths por activo y no tiene pausa voluntaria de job entre unidades; el runner ya hace checkpoint local por 4 paths y sync remoto al cerrar un activo. No se atribuye el bloqueo a `spawnSync` de su subproceso sin una prueba de recursos.
- Estado de evidencia: checkpoint GitHub confirmado con 680/5580 paths; estado vivo/tiempo CPU/estabilidad preview aún no verificados. No abrir ni reiniciar estudio pesado hasta disponer de ejecución acotada con guard de continuidad y retorno `INCOMPLETE` inequívoco.
- Ningún cambio productivo, variante de política o reemplazo de hosting aprobado. Coste objetivo 0 EUR extra, sin prometer servicio 24/7 gratuito. El usuario sólo interviene cuando se necesiten autorizaciones/credenciales/despliegues que no son accesibles desde el repositorio.


### 2026-10-25 — H1 auditoría piloto de trazas realizada, read-only

- Artefacto verificable: `replay-results/validation-runs/diagnostics/decision-audit-trace-2019-2022-v1.json` producido mediante lectura del export histórico original (muestra CONSUMED). No se ejecutó backtest nuevo ni se alteró código productivo.
- 1.024 señales originales según contadores; export legible contiene sólo 34 señales diagnósticas, por lo que NO permite atribuir las 861 acciones `AVOID` a causas detalladas. Se necesitan las trazas completas o ampliar la instrumentación causal antes de formular contrafactuales sobre esos `AVOID`.
- El core selector aporta 48 puntos de decisión legibles: 33 `HEALTHY_INCUMBENT_INERTIA`, 11 `DEGRADED_INCUMBENT_HOLD`, 2 `NO_HEALTHY_CORE`, 1 `BEST_HEALTHY_CORE`, 1 `REPLACE_UNHEALTHY_INCUMBENT`; son categorías de routing, NO causas probadas del diferencial de rentabilidad.
- La posición Vanguard Global acumuló ~4.077,30 EUR netos (aprox. 89,17% del beneficio final del portfolio reportado). Tampoco demuestra que aumentar/reducir asignación al core mejorase el resultado: requiere replay pareado respetando capital/costes/cash/impuestos.
- H1 continúa `IN_PROGRESS` hasta disponer de trazas completas por etapa y clasificación de reach. H0 `PENDING`: todavía sin aislamiento real de CPU/pausa del job; se han preservado los checkpoints. La próxima modificación de código debe ser pequeña, tener guards y no modificar gates económicos ni sellos sin análisis.


### 2026-10-25 — corrección explícita de prioridad estratégica (Kronos fuera de ruta crítica)

- **Cambio de dirección solicitado/confirmado**: la prioridad NO es reparar ni completar Kronos. El foco es descubrir y validar decisiones económicamente superiores al core, en vez de añadir modelos de predicción de precios o ajustar continuamente `LEGACY`. La hoja de ruta de ejecución `docs/DECISION_FIRST_EXECUTION_PLAN_2026-10-25.md` fue revisada para reemplazar el orden H0/H1 antiguo por R1 evidencia+objetivo, R2 hipótesis nuevas, R3 integración research-only y replay causal, R4 holdout independiente, R5 IA/UX si merece la pena.
- Kronos Stage B queda **PARKED**, conservando las 680/5.580 trayectorias durables, sin reinicio de prueba, sin cambio de sello y **sin bloquear** otras investigaciones. Su estabilidad y separación de CPU se abordan únicamente si se decide reactivarlo o si afectan a la app cotidiana.
- El primer trabajo sustantivo pendiente es investigar y contrastar hipótesis de inversión (liderazgo relativo/tendencia, calidad fundamental × valoración, riesgo contextual predictivo V8 sin monetización antigua) y detectar dónde hay datos PIT, reach y posibilidad de experimento falsable. No confundir una auditoría histórica descriptiva con prueba de alfa ni hacer retuning con muestras consumidas.
- No se modificó código productivo, no hay resultados económicos nuevos ni tests de runtime ejecutados en esta corrección documental. Producción `LEGACY` sin cambios.


### 2026-10-25 — escenario máximos/crash como investigación R2 (sin política nueva)

- R2 añade estudio causal de fragilidad, estrés sincronizado y oportunidades tras caídas en `docs/DECISION_FIRST_EXECUTION_PLAN_2026-10-25.md`. No introduce nuevo motor, pantalla, backtest, plugin, señal productiva ni umbrales económicos.
- Comprobado en `PortfolioDecisionEngine` `main`: `systemicStress` cuando >=3 posiciones representan >=50% de posiciones evaluables con consenso <=-3 y >=3 votos adversos. Bajo estrés se convierten ciertos `EXIT` individuales en `REDUCE` o `WATCH` y se bloquea rotación competitiva. Esto limita liquidación colectiva, pero NO prueba preservación de patrimonio frente a crash; merece evaluación específica de trade-off recuperación vs caída prolongada.
- Datos externos (último cierre disponible 2026-10-23): S&P 500 ~7.623,68, ~2,5% bajo su récord del 2026-10-06; CAPE octubre ~40,7; FactSet forward P/E ~18,7. Son señales descriptivas de valoración/riesgo, NO disparadores ni predicción de desplome. Sin cartera actual verificada no se afirma exposición concreta del usuario.
- Siguiente trabajo: auditoría descriptiva PIT de exposición y estrés, luego una hipótesis preregistrada para replay causal en período elegible, con core y LEGACY compatibles, costes/cash/fiscalidad/flows y evaluación de reentrada. Evitar parámetros ajustados sobre crisis consumidas. `LEGACY` sin cambios.


### 2026-10-25 — INVESTMENT-PIVOT R1/R2: primera investigación económica y reach de core

- **Rumbo prioritario confirmado:** buscar ventaja económica neta frente al structural core y `LEGACY`, no retunar momentum ni perseguir Kronos. Informe científico y auditoría de arquitectura en `docs/RESEARCH_INVESTMENT_EDGE_R1_R2_2026-10-25.md`: compara papers primarios de momentum, value, profitability, momentum crashes y debilitamiento OOS; distingue evidencia publicada de resultados propios y de nuevas hipótesis.
- **Hallazgo no trivial:** en una misma fecha/horizonte, restar `r_core` constante a todos los candidatos (o comparar retornos compuestos frente al mismo core) **no cambia el orden relativo**. `AssetUniverseScanner` ya mide momentum absoluto 20/60/120 con riesgo; no construir una versión cosmética de ranking. El foco económico elegido **H-CORE-OPPORTUNITY** es decidir si merece asignar/rotar capital desde el núcleo global a un satélite después de costes e impuestos. Es **hipótesis research-only**, no un cambio de motor ni un gate productivo aprobado.
- **Auditoría reproducible de la muestra CONSUMED 2019–2022**: `replay-results/validation-runs/diagnostics/investment-pivot-reach-audit-2019-2022-v1.json`. Cash/equity promedio: 2019 20,37% (incluye inicio sin invertir), 2020 4,90%, 2021 3,97%, 2022 3,50%; **0 de 965** sesiones desde 2019-04-01 con cash >20%. 18 ejecuciones, casi todo capital inicial desplegado tras 60 sesiones, beneficio core 4.077,30 EUR de 4.572,29 EUR, diferencia final portfolio/core -2.793,21 EUR. Son observaciones, NO causa probada ni resultados de estrategia nueva.
- Prioridad secundaria: calidad × valoración requiere fundamentales `filed <= informationDate` y master histórico PIT fiable; LightGBM/Qlib diferidos hasta tener datos y pregunta incremental. Evitar Yahoo current discovery usado retrospectivamente, delisting/survivorship, dividendos/FX inconsistentes y replays sintéticos.
- **Próximo cambio de código permitido:** únicamente diagnóstico research/shadow dentro del replay canónico sobre `core vs satélite` y capital realmente disponible, con guard causal, missing=>`UNAVAILABLE`, reach cero explícito, tests rápidos. Política B a congelar **antes** de cualquier holdout fresh. No generar nueva interfaz/motor. `LEGACY` productivo intacto; Kronos parked.
- En este turno se han modificado sólo documentos e investigación JSON de rama replay-results; **NO** se ha ejecutado backend, backtest largo, `tsc` ni guard local. Ninguna rentabilidad incremental demostrada, ningún trabajo del usuario requerido.


### 2026-10-25 — R3-A investigación core-vs-satélite: auditoría de replay opt-in integrada

- Revisión previa de HEAD, PROJECT_STATE y la hoja de ruta R1/R2: priorizar ventaja económica neta frente al núcleo global, no Kronos ni indicadores cosméticos. **No se ha formulado ni promovido todavía ninguna política nueva**.
- Código real en `main`: `src/investment/decision/dynamicHistoricalReplayCore.ts` añade el parámetro opcional research-only `researchCoreOpportunityReferenceAssetId`, helper pura `assessReplayCoreOpportunityReadOnly` y salida opcional `researchCoreOpportunityAudit`. Integra auditoría con los mismos `dateScan`, `PortfolioCandidateGate`, `PortfolioDecisionEngine`, cash/holdings previos, sin nuevo motor/job/pantalla. El default no calcula la auditoría ni modifica órdenes/benchmarks/cash/fiscalidad/decisiones.
- Detalles: global core de referencia explícito (no finge ser la selección retrospectiva del DYNAMIC_CORE_SELECTOR), sin fallback si ausente; solo comparaciones EUR con `asOfDate` compartida y <= decisionDate, momentum120 descriptivo; cash base separado de proceeds teóricos de rotación y propuestas de inversión no-core; reach propuesto `ZERO` / `PROPOSED_NOT_EXECUTED` — NO confundir con órdenes ejecutadas/ventaja económica demostrada.
- Guard rápido añadido `tests/dynamicReplayCoreOpportunityAudit.unit.ts`: tests de core ausente/futuro, NAV desalineados, candidato futuro, reach cero y paridad absoluta del resultado sin/con auditoría sobre fixture determinista de prueba, más rechazo de auditoría para `HOLD_ONLY`. Los fixtures usan fuente `SYNTHETIC` explícita, **solo para tests de código**, no para evidencia económica.
- Los contratos de presencia e integración del código se inspeccionaron desde GitHub (11/11 comprobaciones estructurales presentes); **no se ejecutaron** `npx tsx tests/dynamicReplayCoreOpportunityAudit.unit.ts`, `npx tsx tests/coreArchitectureV1.unit.ts` ni `npm run lint` en el entorno de la app, pues aquí no existe el árbol Node del repo ni un backend operativo para lanzar tests. Estado **IMPLEMENTED_UNVERIFIED_RUNTIME**, no PASS. NO lanzar replay largo/holdout hasta green guards y `tsc --noEmit`.
- Documento de investigación actualizado `docs/RESEARCH_INVESTMENT_EDGE_R1_R2_2026-10-25.md`. Siguiente paso: resolver pruebas rápidas en backend de app, inspeccionar trazas REAL/PIT de capital disponible, propuestas vs ejecuciones, después congelar una política B con reach real para A/B contra `LEGACY` y core con mismos flujos. `LEGACY` permanece productivo y Kronos aparcado.


### 2026-10-25 — R0 anti-duplicación: contrastados resultados anteriores y revertida traza redundante

- **Corrección metodológica de prioridad tras petición del usuario**: la investigación `H-CORE-OPPORTUNITY` de `docs/RESEARCH_INVESTMENT_EDGE_R1_R2_2026-10-25.md` fue presentada incorrectamente como nueva sin recuperar `docs/OPPORTUNITY_ALPHA_RESEARCH_2026-09-24.md` y las secciones históricas relevantes de ESTE estado. Es **DUPLICATE_STOP**, no nuevo experimento.
- Ya estaban ejecutadas/cerradas: enrutamiento EXIT/REDUCE vs core 15 episodios (9/15 winners, mejora ponderada +38,5 EUR sobre ~7.515 EUR, no implementado); `CORE_RELATIVE_LEADERSHIP_RESEARCH_V1` (slopes/ENTRY_STRONG, INSUFFICIENT); `CORE_OUTPERFORMANCE_MOMENTUM_REFERENCE_V1` (CAGR 16,68% vs US parent 17,52%, FAIL diagnóstico, sin abrir confirmación); `SECTOR_52W_HIGH_LEADERSHIP_V1` (CAGR 10,12% vs SPY 11,31%, FAIL diagnóstico); Quality × valuation (evidencia parcial no PIT promocionable); `CORE_OUTPERFORMANCE_PROFITABILITY_PIT_R2` **ejecutado 2026-10-07** con 12,68% bruto vs SPY 17,57%/URTH 14,99%, `FAIL_ACTIONABLE_TRANSLATION`; `PEAD_ANALYST_SURPRISE_V1` 2026-10-07 `FAIL_SIGNAL_DIAGNOSTIC_NO_POLICY`; TimesFM relativo `NO_ECONOMIC_REACH`. La señal de Operating Profitability académica conserva su PASS parcial pero su traducción económica R2 falló; **no describir el R2 como todavía bloqueado por SEC User-Agent**, que era estado anterior.
- **Reversión código**: `src/investment/decision/dynamicHistoricalReplayCore.ts` restaurado exactamente al blob canónico previo `84ec268439d48e1f42a3570b4dda9d8e30d51d4b`, eliminando la traza opcional `researchCoreOpportunityReferenceAssetId` y `assessReplayCoreOpportunityReadOnly` introducida el mismo 2026-10-25. Se eliminó `tests/dynamicReplayCoreOpportunityAudit.unit.ts`, nunca ejecutado. Se han preservado las investigaciones/experimentos anteriores, sin cambios a `LEGACY`, replay causal, políticas congeladas ni outcomes. Revert exacto por contenido verificado en GitHub; no se han ejecutado npm/TypeScript en backend local.
- Plan vigente `docs/DECISION_FIRST_EXECUTION_PLAN_2026-10-25.md` actualizado con etapa previa **R0 antirrepetición**. `docs/RESEARCH_INVESTMENT_EDGE_R1_R2_2026-10-25.md` marcado `SUPERSEDED_AS_NEW_RESEARCH` con estados de las pruebas previas, evitando considerar sus H-CORE/R3-A antiguos como orden de ejecución.
- **Siguiente paso**: inventario consolidado de todas las líneas económicas previas y sus muestras/STOP, con huecos de información nuevos realmente ortogonales. No iniciar otra prueba por haber añadido un indicador, modelo o diagnóstico de oportunidad vs core; justificar diferencia económica previa y congelarla antes de nuevo holdout. Kronos permanece aparcado. Usuario no necesita hacer tareas.


### 2026-10-25 — R0 completada: inventario económico y próximo gate factorial UCITS estático

- Se hizo una revisión amplia del expediente económico en `PROJECT_STATE.md`, `docs/OPPORTUNITY_ALPHA_RESEARCH_2026-09-24.md`, `docs/CORE_OUTPERFORMANCE_RESEARCH_PLAN_2026-09-27.md`, informes de profitability, hit-rate y liderazgo sectorial, y los resultados 2026-10-07 PEAD/Profitability. Nuevo registro antirrepetición: `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md`. Ninguna muestra reabierta.
- Estudios ya cerrados o no promocionables: QUALITY/SLOPE/allocator reach, oportunidad inmediata vs core, relative leadership 20/60, momentum académico 12–2 FAIL, 52W sectorial FAIL, profitability **acción directa PIT R2 FAIL** 2026-10-07, PEAD V1 FAIL, quality × valuation evidencia parcial/PIT insuficiente, UCITS QDVB individual bajo parent, TimesFM economic NO_REACH/OOS FAIL y políticas V8–V11 FAIL (señal V8 retenida).
- **Hallazgo a preservar** de 2026-09-26: un blend académico World Quality+World Momentum 50/50, 2014–2025, 13,03% CAGR ilustrativo vs MSCI World 10,97% antes de impuestos/costes de vehículos. ESTO YA SE CALCULÓ; no presentarlo como backtest nuevo ni señal promocionable. Estudios de AQR/SPDJI/Reschenhofer apoyan investigar diversificación factorial sin factor timing, pero no garantizan alfa.
- **Próxima propuesta distinta**: `STATIC_UCITS_FACTOR_IMPLEMENTABILITY_PRECHECK`, no una política/producto: verificar si los ETFs factor realmente operables `HOLDOUT_XDEM` Momentum, `HOLDOUT_XDEQ` Quality (índice **MSCI World Sector Neutral Quality**, no idéntico al Quality previo), `HOLDOUT_XDEV` Value (cambio de benchmark 2016-11-03) pueden constituir una exposición long-only diversificada que mejore al core EUNL después de costes/impuestos con capital típico y mismos flujos. En el catálogo ya existen estos IDs, no crear otro universo/panel. Si no hay vehículo/cotización/historia/costes suficientes, STOP antes de política y backtest.
- La idea es una **traducción económica nueva de una línea factorial antigua**, NO nuevo predictor ni re-test de momentum/quality a partir de los mismos 2014–2025 observados. Primero inventario de periodos consumidos, identidad/ISIN, index tracking, NAV/FX, corporate actions/TER embebido, disponibilidad de broker y cash real; sólo entonces política estática única preregistrada y comparadores netos contra EUNL/core con 80% en años como métrica deseada, no resultado prometido. Un replay histórico visible sólo sería diagnóstico, no holdout fresh.
- En esta sesión sólo se añadió documento de investigación; no código productivo, tests Node/TypeScript, descargas de series de precios ni replay largo. `LEGACY` intacto; Kronos aparcado. Usuario no necesita acciones ahora.


### 2026-10-25 — UCITS factor implementability preflight: parcial, no economía abierta

- **Ejecutado preflight documental con fuentes primarias actuales**: `docs/STATIC_UCITS_FACTOR_IMPLEMENTABILITY_PREFLIGHT_2026-10-25.md`; salida estructurada `validation-runs/diagnostics/static-ucits-factor-implementability-preflight-2026-10-25.json`. HEAD, PROJECT_STATE y previo ledger contrastados antes de añadir datos. Estado `PARTIAL_PREFLIGHT_BLOCKED_BEFORE_ECONOMIC_DATA / DO_NOT_RUN_ECONOMIC_REPLAY_OR_PROMOTE`.
- Identidades/listings públicas verificadas: EUNL.DE (IE00B4L5Y983, EUNL MSCI World, TER 0,20%), XDEM.DE (IE00BL25JP72, Momentum, 0,25%), XDEQ.DE (IE00BL25JL35, **World Sector Neutral Quality**, 0,25%), XDEV.DE (IE00BL25JM42, **World Enhanced Value**, 0,25%). Cuatro cotizaciones Xetra EUR, UCITS acumulación, exposición global desarrollada sin cobertura FX.
- **Hallazgo nuevo crítico de metodología**: según el **emisor DWS**, **XDEM, XDEQ y XDEV cambiaron benchmark los tres el 2016-11-03** desde índices DB Equity Factor a los índices MSCI mencionados; se corrige lo anotado anteriormente como cambio solo de XDEV. No extrapolar el blend de índices 2014–2025 a los ETFs actuales. Primera ventana potencial: primera sesión común **verificada** estrictamente después de 2016-11-03, con series REAL y accounting de corporate actions. `XDEQ` no replica MSCI World Quality normal usado en el blend exploratorio.
- MyInvestor público: Xetra `XTR` disponible; tarifa ETFs 0,12% / mínimo 1 EUR / máximo 25 EUR por orden; FX 0,30% cuando exista conversión; posibles cánones/spread. `MYINVESTOR_BROKER_PROFILE` ya contempla 0,12%/1–25 EUR/FX 0,30% y whole-share. **NO está confirmado el acceso a esos 4 ISIN concretos**. Trading EUR no elimina FX económico del subyacente. Ejemplo de comisiones de entrada sin spreads/redondeos: 500 EUR -> 3 EUR cesta 3 órdenes vs 1 EUR EUNL; 13.000 EUR -> 15,60 EUR en ambos por porcentaje sobre nominal; no simular disponibilidad para tickets pequeños sin precios.
- CNMV enero 2026: ETF **no** recibe diferimiento fiscal por traspaso de fondos tradicionales. El comparador principal debe ser **ETF EUNL con los mismos flujos**, no fondo mutualista con regla fiscal distinta; TER incorporado en NAV no se descuenta dos veces. Todos son renta variable correlacionada, **no** cobertura garantizada de crash.
- Gates documentales de identidad y mercado PASS; exacta comerciabilidad en broker, serie histórica REAL adjusted en euros, reconciliación NAV/splits, look-through overlap, comparador económico definitivo y muestra OOS **NO VERIFICADOS**; pre-2016 índices actuales **FAIL**. **No se ha descargado dataset de precios para este ensayo, ni calculado rentabilidades, ni iniciado replay, ni ejecutado tests/tsc**.
- Siguiente paso técnico único dentro del backend de la aplicación (NO Actions/nuevo motor/UI): capturar y verificar `EUNL.DE`, `XDEM.DE`, `XDEQ.DE`, `XDEV.DE` con identidad ISIN, fechas, provenance REAL, raw/adjusted, NAV y corporate actions; fail closed si no hay cobertura. Después definir UNA construcción estática congelada y comparar neto vs EUNL con mismo capital/flujos/ejecución; muestra histórica ya inspeccionada sirve sólo de diagnóstico, no promoción. `LEGACY` intacto, Kronos parked. Ningún trabajo manual del usuario requerido todavía.

- **Ajuste mínimo posterior al preflight:** `src/investment/decision/assetUniverse.ts` incorpora los tres ISINs verificados del emisor (HOLDOUT_XDEM IE00BL25JP72, HOLDOUT_XDEQ IE00BL25JL35, HOLDOUT_XDEV IE00BL25JM42) en las entradas de holdout **ya existentes**; EUNL IE00B4L5Y983 se conserva. `tests/unifiedInvestmentUniverse.unit.ts` incluye guard 623 de correspondencia assetId/ticker/ISIN y checksum. Sin nuevo componente, pantalla, motor ni autoridad productiva. Los cuatro ISINs pasaron comprobación independiente de checksum y lectura estática de GitHub; **test Node y `tsc --noEmit` NO ejecutados** porque no hay checkout del repositorio accesible en este entorno.


### 2026-10-25 — UCITS factor Yahoo REAL preflight integrado (sin ejecución económica)

- El paso siguiente del roadmap (auditar el acceso/cobertura de los 4 ETFs) quedó implementado en `main` **dentro del Centro de validación existente**, sin motor/pantalla nueva: `scripts/staticUcitsFactorMarketDataPreflightV1.mjs`, `tests/staticUcitsFactorMarketDataPreflightV1.unit.mjs`; job `static-ucits-factor-market-data-preflight-v1` **único CURRENT** en `server/researchValidationRoutes.ts`, botón existente etiquetado `Comprobar datos REAL de 4 ETFs`. `kronos-stage-b-diagnostic-v1` pasa a PARKED, sin borrar checkpoints ni ejecutar inferencia.
- Data preflight muestra **2016-11-04 -> 2026-10-23** congelada antes de Yahoo, cuatro identidades `EUNL.DE/XDEM.DE/XDEQ.DE/XDEV.DE`, ISIN desde el catálogo ya verificado y Yahoo REAL chart v8 Xetra EUR. Valida ticker/currency/ETF/exchange/fecha inicial, raw y adjusted, huecos/fechas duplicadas, ≥2000 barras EUNL, ≥95% cobertura de cada ETF, ≥90% calendario común, fecha común inicial y freshness. Se guardan eventos split/dividend con provenance, sin declararlos conciliados. Cache raw create-only `.runtime/static-ucits-factor-v1/yahoo/` + SHA256; resultado condensado create-only `validation-runs/diagnostics/static-ucits-factor-market-data-preflight-v1-result.json` sólo cuando pass de cobertura. No variantes, no score/retorno, no política económica ni muestras promocionables.
- Secuencia del job **fail-fast**: unit feed -> unit catálogo -> guard core -> guard research runtime -> **`npm run lint`/TypeScript** -> descargar/cotejar Yahoo. `tests/researchValidationRuntime.unit.ts` actualizado para 1 CURRENT, Kronos PARKED y TypeScript antes de red. Botón de la misma superficie actualizado sin añadir controles. `LEGACY` intacto; no cambia `CORE_ARCHITECTURE_V1`, `NEXT_OPEN`, cash/flows/fiscalidad ni otros estudios.
- Documento ampliado `docs/STATIC_UCITS_FACTOR_IMPLEMENTABILITY_PREFLIGHT_2026-10-25.md`. Integración inspeccionada por lectura de GitHub: 9/9 comprobaciones estructurales presentes, **NO significa tests ejecutados**.
- **Estado operativo al cerrar**: `IMPLEMENTED_AWAITING_LOCAL_RUNTIME`. No se ha lanzado el job, NO hay captura REAL confirmada, NO se ejecutaron unit/TypeScript en el backend y ninguna rentabilidad económica fue calculada. Ejecutar sólo este job cuando exista backend local app; un PASS de Yahoo seguirá `PENDING_EXTERNAL_RECONCILIATION` por NAV/splits/corporate actions, acceso MyInvestor ISINs, look-through, capital y holdout fresh. En el cambio de rutas pueden quedar **sellos de investigaciones antiguas que fingerprintaban rutas** obsoletos; no reseñar ni reabrir estudios retirados, al retomarlos exigir verificación de sello específica antes de correr.

- **Verificación adicional del contrato**: sintaxis ECMAScript de los dos ficheros MJS nuevos y del guard runtime TS compilada a modo parse-only con el motor JS del chat (3/3 PASS; NO Node runtime), y ejecución aislada de las funciones puras `parseYahooEtfChart`/`auditCoverage` sobre **fixture sintético de test** de 2601 fechas de días laborables entre 2016-11-04 y 2026-10-23: cobertura común 2601, primera/última fecha correctas, divisa USD intrusa rechazada. No consulta Yahoo ni se considera validez económica. Falta ejecutar los tests reales con Node/tsc y el job de backend.


### 2026-10-26 — resultado REAL UCITS factor: 2532 sesiones comunes, PASSED cobertura

- El usuario entregó export JSON del job `static-ucits-factor-market-data-preflight-v1` ejecutado **2026-10-26 17:47:47–17:48:18 UTC**, `status=PASSED`, `exitCode=0`, `error=null`. El resultado de estudio es **`PASS_DATA_COVERAGE_PENDING_EXTERNAL_RECONCILIATION`**, sourceType `REAL` reportado por el backend, `economicOutcomesCalculated=false`, `productionAuthority=false`.
- Período común **2016-11-04 → 2026-10-23**, `sharedDates=2532` de `referenceDates=2532` (100%). EUNL.DE `bars=2532`; XDEM.DE/XDEQ.DE/XDEV.DE `bars=2533` cada uno, 2532 fechas cubriendo todas las sesiones EUNL. Una fecha adicional por fondo factor no se identifica a partir del resumen exportado: no asumir su causa.
- Evidencia del export persistida como **resumen de ejecución aportado por usuario, NO raw Yahoo ni NAV** en `validation-runs/diagnostics/static-ucits-factor-market-data-preflight-v1-execution-review-2026-10-26.json` de `main`. Ruta del resultado REAL en el backend local: `validation-runs/diagnostics/static-ucits-factor-market-data-preflight-v1-result.json`; **no existe en main**, junto con cache bruta `.runtime/static-ucits-factor-v1/yahoo/`. Los hashes brutos no se han podido validar desde este chat ni se deben inventar.
- El orden del job por código es guards → `npm run lint` (TypeScript) → Yahoo. PASSED confirma que el backend **reportó** todos los pasos en verde, aunque el export resumido carece de logs individuales; no afirmar chequeo directo aquí. Datos `REAL` declarados, no independencia de emisor.
- Siguiente paso real, sin retuning/reabrir muestra: **conciliar NAV de emisor** iShares EUNL y DWS XDEM/XDEQ/XDEV vs series Yahoo originales. NAV de los ETF europeos se expresa en **USD**, Xetra en **EUR**: alinear FX histórico, divisa, fecha/cierre y prima/descuento antes de comparar; controlar splits/ajustes. Después verificar accesibilidad exacta de 4 ISIN en broker y costes/capital entero. El primer PASS de cobertura **no autoriza ningún replay económico ni confirmar rentabilidad**.
- Documento de trabajo actualizado: `docs/STATIC_UCITS_FACTOR_IMPLEMENTABILITY_PREFLIGHT_2026-10-25.md` §6. **No volver a ejecutar la captura** si persisten cache y manifest, no usar GitHub Actions, no crear motor/pantalla/estrategia nueva; `LEGACY` productivo intacto y Kronos aparcado. Un siguiente backtest sólo con construcción congelada y datos reconciliados, históricos consumidos no sirven para promoción.


### 2026-10-27 — reconciliación anual issuer/BCE integrada sin repetir Yahoo

- Se recuperaron de fuentes **oficiales** los **36 retornos de clase ETF USD (NAV, gastos internos ya incluidos) 2017–2025**: EUNL iShares/BlackRock factsheet clase USD Acc ISIN IE00B4L5Y983; y DWS Past Performance classes 1C XDEM IE00BL25JP72, XDEQ IE00BL25JL35, XDEV IE00BL25JM42. Las fuentes DWS corroboran los tres cambios de benchmark 2016-11-03, excluimos el año mixto 2016. Tabla completa, URLs oficiales y metodología: `docs/STATIC_UCITS_FACTOR_IMPLEMENTABILITY_PREFLIGHT_2026-10-25.md` §7. Se trata **únicamente de auditoría de calidad del proveedor**, no alpha ni estrategia.
- Se implementa dentro del flujo existente `scripts/staticUcitsFactorIssuerAnnualReconciliationV1.mjs`: exige el manifiesto/local raw cache Yahoo **ya capturado** 2026-10-26, valida source REAL, 4 ISIN/ticker, rutas y sha256 inmutables; **nunca vuelve a descargar Yahoo**. Una única descarga/caché create-only de tipo FX BCE `EXR.D.USD.EUR.SP00.A` (USD por EUR), valida esquema/frecuencia/identidad, transforma cierres Xetra EUR ajustados a USD por multiplicación y compara 2017–2025 con resultados NAV anuales issuer. Máxima antigüedad de punto Xetra 7 días al cierre anual, referencia BCE 4 días, datos faltantes bloquean. Diferencia anual máxima 3,0 pp y media abs máxima 1,5 pp congeladas como **guards de consistencia** antes de leer resultados, no señales de inversión. PASS únicamente `PASS_ANNUAL_CONSISTENCY_PENDING_DAILY_NAV`; FAIL científico `INCONCLUSIVE_ANNUAL_RECONCILIATION`. No se declara NAV diario conciliado, broker validado, backtest, rentabilidad ni autoridad productiva.
- `tests/staticUcitsFactorIssuerAnnualReconciliationV1.unit.mjs` añadido; comprobación de funciones puras desde blobs fuente en entorno del chat: 4/4 pruebas de comparación USD anual en fixtures sintéticos sin errores (36 pares), parser ECB 2201 filas sintéticas, rechazo de fecha FX ausente. **Tests node completos y TypeScript de backend NO ejecutados aún**.
- Job anterior `static-ucits-factor-market-data-preflight-v1` movido a **ARCHIVED** conservando 2532/2532 PASS (documentado) y su ejecución; nuevo **único CURRENT** `static-ucits-factor-issuer-annual-reconciliation-v1` en el **mismo ResearchValidationCenter**, botón `Contrastar gestoras y BCE`. `kronos-stage-b-diagnostic-v1` sigue PARKED. Guard nuevo -> guard preflight anterior -> catálogo -> arquitectura -> runtime -> `tsc --noEmit` -> ejecución anual (NO job largo/Actions). `tests/researchValidationRuntime.unit.ts` adaptado. `LEGACY`, causalidad, replay, fiscalidad y core intactos.
- Si en el backend se han perdido `.runtime/static-ucits-factor-v1/yahoo/*.json` o `validation-runs/diagnostics/static-ucits-factor-market-data-preflight-v1-result.json`, el nuevo job debe fallar `BLOCKED` y **NO** reconstituir/reimportar silenciosamente un vintage que ya no es el mismo. La existencia del export resumen subida al chat no acredita los hashes/caché originales.
- **Próximo hito**: validar resultado anual REAL versus las 36 referencias issuer; después NAV diario/ejecución efectiva si hay datos suficientes y una sola construcción estática congelada; históricas vistas/consumidas nunca son holdout fresh. Ningún cálculo económico realizado ni cambio de producción.


### 2026-10-28 — fallo REAL de persistencia UCITS y recuperación causal segura

- Recibido reporte REAL del job `static-ucits-factor-issuer-annual-reconciliation-v1`: unit `STATIC_UCITS_FACTOR_ISSUER_ANNUAL_RECONCILIATION_V1_UNIT_PASS`, preflight unit PASS, catálogo 23/23 PASS, coreArchitectureV1 PASS, researchValidationRuntime PASS y `npm run lint`/`tsc --noEmit` sin error. **Fallo sólo en runner final**: `ISSUER_ANNUAL_RECONCILIATION_COVERAGE_MANIFEST_NOT_PERSISTED_LOCAL`. No es resultado económico, error de FX ni refutación de la hipótesis; no se llegó a contrastar las 36 anualidades con mercado.
- Causa raíz inspeccionada: la captura Yahoo del 26-10 escribió manifiesto `validation-runs/diagnostics/static-ucits-factor-market-data-preflight-v1-result.json` y raw en `.runtime/static-ucits-factor-v1/yahoo/` de backend **efímero sin respaldo remoto**. El export `PASSED` del chat sólo contenía 2532 fechas, no los hashes ni datos. Al volver a ejecutar en un entorno distinto faltó manifiesto. No pedir al usuario repetir el mismo job previo como trabajo manual.
- Reparación en `main`: `scripts/staticUcitsFactorMarketDataPreflightV1.mjs` permite parámetros optativos `cacheDir/outputPath/captureType` **sin cambiar default**; `scripts/staticUcitsFactorIssuerAnnualReconciliationV1.mjs` usa una **única cadena de recuperación** antes de ECB: (a) validar manifest+raw originales contra hashes, (b) si sólo faltó manifest pero hay cuatro raw, reconstruir explícitamente manifest desde raw validado, (c) si falta cache original completa, capturar **nuevo vintage Yahoo REAL v2 en ruta separada**, sin jamás mezclar bruto antiguo con nuevo, (d) si la v2 es parcial y no hay manifest completar en su propia ruta; v2 con manifest incompleto bloquea. Incluye SHA256 `sourceVintageHash`, `sourceResolution` y estado explícito de equivalencia del calendario con el reporte del 26-10.
- Si las fechas comunes de nuevo vintage difieren del resumen anterior (2532, primera 2016-11-04, última 2026-10-23), la conciliación no promociona y devuelve `INCONCLUSIVE_SOURCE_VINTAGE_COVERAGE_DIFFERENCE`. El resultado ya guardado puede devolverse sin volver a recuperar raw. Sin cambio de umbrales, NAV oficial, datos de años, pesos ni política; la necesidad de recurrir a Yahoo se hace **visible** en salida, no es un fallback sintético silencioso. `LEGACY` intacto y la muestra sigue consumida.
- Guard `tests/staticUcitsFactorIssuerAnnualReconciliationV1.unit.mjs` ampliado para casos de loss/recovery/recapture/cached/vintage parcial. Inspección 8/8 invariantes de wiring y chequeos de sintaxis JS de nuevos MJS/guards y prueba de decisión de recuperación (7 escenarios) desde las funciones GitHub: PASS **de contrato aislado**, no Node runtime completo. TypeScript y guards completos fueron PASS **en HEAD anterior** según log usuario; deben volver a ejecutarse en HEAD corregido por el job antes de recuperar/cotejar.
- Documento `docs/STATIC_UCITS_FACTOR_IMPLEMENTABILITY_PREFLIGHT_2026-10-25.md` §8 corrige el viejo STOP por manifest faltante y registra límites de persistencia (todavía no hay durable storage real de Yahoo entre despliegues). Estado **`SOURCE_RECOVERY_PATCHED_AWAITING_RUNTIME`**, no declarar NAV conciliado ni mejora de inversión. Continuación al ejecutar **sólo el mismo job actual** `Contrastar gestoras y BCE` en Centro con nuevo HEAD, una vez; no activar otro motor, más tarjetas, GitHub Actions ni Kronos.


### 2026-10-28 — UCITS: 36/36 consistencia anual PASS; política estática R1 congelada como diagnóstico

- Recibido export real `static-ucits-factor-issuer-annual-reconciliation-v1-2026-10-28T21-28-49-264Z.json`: job `PASSED`, exitCode 0, `PASS_ANNUAL_CONSISTENCY_PENDING_DAILY_NAV`, **36/36 comparaciones de rendimientos anuales 2017–2025 aceptadas**. Error absoluto medio (pp): EUNL 0,4450469; XDEM 0,4741853; XDEQ 0,3874433; XDEV 0,3815771. Error máximo (pp): 0,7446611; 0,9357997; 0,7415577; 0,9392730 respectivamente; todos inferiores a los límites *precongelados* 1,5 pp media / 3 pp año. No equivale a conciliación NAV diaria ni alfa.
- La recuperación operativa funcionó mediante `sourceResolution=EXPLICIT_NEW_SOURCE_RECAPTURE` y `sourceVintageHash=9c63b4584a6aef38444d752799c5c9c5b02f80d35be1a2d11334ca4f99748af9`. `matchesPriorPublishedSummary=true` (calendario coincidente; NO igualdad de raw del 26-10). `economicOutcomesCalculated=false`, `productionAuthority=false`. El export contiene métricas agregadas, no las 36 observaciones originales con hashes individuales ni raw persistidos.
- **Decisión metodológica de continuación:** datos aptos para un **diagnóstico económico histórico**, no promoción. Preregistro `docs/STATIC_UCITS_FACTOR_ECONOMIC_DIAGNOSTIC_R1_PREREGISTRATION_2026-10-28.md`: A = EUNL 100%; B = EUNL 50% + XDEM/XDEQ/XDEV 1/6 cada uno; **buy-and-hold sin rebalancing**, capital principal 13.000 EUR, 2500/30.000 sensibilidad de compra entera, sin `externalCashFlows`, ejecución `NEXT_OPEN`, costes broker y fiscalidad idénticos, riesgo/drawdown/hit rate 12m; período 2017–2025 ya CONSUMIDO por resultados anuales, sólo diagnóstico. No retuneo de pesos tras mirar resultados. El verdadero test de promoción tendría que ser fresh/prospectivo posterior al congelamiento.
- **Hallazgo técnico crítico antes de ejecutar:** `DynamicHistoricalReplayEngine.seedInitialPortfolio` convierte asignaciones de cartera preexistente en **unidades fraccionarias, comisión cero y señal al inicio** (`isInitialAllocation=true`). No es una simulación fiel de compras desde cero y **no debe utilizarse como comparador A/B comercializable**. Antes de calcular R1 se debe integrar una opción explícita de primeras compras causales con títulos enteros y fees dentro de la contabilidad/replay existentes, con paridad por defecto y guards. No crear motor paralelo, pantalla o jobs excesivos.
- Archivo de investigación/estado actualizado; **no se han ejecutado aún retornos de A/B**. `LEGACY` productivo intacto; Kronos aparcado. No relanzar el preflight ni la conciliación ya superados por inercia. Persistencia de las series brutas entre despliegues continúa siendo limitación operativa que debe resolverse o tratarse con vintage explícito si se necesita el nuevo estudio.


### 2026-10-28 — diagnóstico factorial R1 integrado: NEXT_OPEN + enteros + tasas + fiscalidad, sin correr outcomes

- A partir del PASS `36/36` de la conciliación oficial del 28-10 (preregistro congelado en `docs/STATIC_UCITS_FACTOR_ECONOMIC_DIAGNOSTIC_R1_PREREGISTRATION_2026-10-28.md`), integrado **el primer diagnóstico económico realista** dentro del **mismo replay canónico**, no otro motor. `src/investment/decision/dynamicHistoricalReplayCore.ts` recibe opción explícita `researchStaticBuyHold`, **sólo HOLD_ONLY desde cash, sin cartera previa ni externalCashFlows**. Default no cambiado. Señal origen en primera fecha común, compra **siguiente apertura común**, títulos enteros, comisión `rebalanceCostAware`/broker, 10 bp slippage congelado/lado, `addLot` con fee en base fiscal. Mantener sin rebalancear. Venta terminal fijada ex-ante con señal sesión previa y ejecución NEXT_OPEN última sesión común, comisión y estimación fiscal con `consumeLots`/`taxForPositiveGain`. Se usa valoración diaria, cash BCE histórico e interés fiscal dentro del replay existente.
- `scripts/staticUcitsFactorEconomicR1.ts`: una sola construcción **A=EUNL 100%**, **B=EUNL 50% + XDEM/XDEQ/XDEV 1/6 cada uno**, 13.000 EUR primario; 2.500/30.000 sólo sensibilidad de títulos enteros (reportar UNEXECUTABLE si aplica). Muestra 2016-11-04→última sesión común 2025, 2017–2025 **consumida y no blind**. Relee snapshot Yahoo `REAL` con vintage hash o recaptura etiquetada; **revalida anual vs issuer/BCE 36/36 antes de cualquier cálculo**, exige OHLC Yahoo auténtico sin interpolaciones, falla ante cobertura faltante. Compara valor terminal neto de ambos, diferencia EUR, fees/tax, drawdown y 9 años calendario con nota de fiscalidad terminal. `productionAuthority=false`, no cambiar LEGACY ni recomendar comprar.
- `tests/staticUcitsFactorEconomicR1.unit.ts`: guards NEXT_OPEN, títulos enteros, tax/fees, no lookahead del futuro al orden inicial, rechazo policy incorrecta/external flows/engine, default `HOLD_ONLY` de cartera preexistente inalterado. La fuente test es SYNTHETIC **sólo fixture**, el diagnóstico exige Yahoo REAL. `tests/researchValidationRuntime.unit.ts` impone **único CURRENT**: `static-ucits-factor-economic-diagnostic-r1` en el Centro existente, botón `Comparar patrimonio neto vs EUNL`; antiguos jobs Yahoo/issuer ARCHIVED, Kronos PARKED. Guards + TS antes del cálculo dentro de la propia app. Sin GitHub Actions.
- **Estado efectivo**: `INTEGRATED_AWAITING_LOCAL_VALIDATION`. No se han ejecutado `npm run lint`/test Node contra checkout del nuevo HEAD en este chat (no hay checkout GitHub accesible), ni simulación de las dos carteras con datos reales; no afirmar rentabilidad, PASS de R1 o producción. Ejecutar únicamente job económico desde `ResearchValidationCenter` al sincronizar HEAD; si falla, revisar primer guard/TypeScript antes de abrir los datos. NAV diario sigue no certificado, MyInvestor ISIN concreto no confirmado. Potencial PASS económico histórico sólo diagnóstico (muestra consumida), no promoción.


### 2026-10-28 — UCITS static factor R1: económico FAIL real, no retune

- **Job REAL ejecutado**: `static-ucits-factor-economic-diagnostic-r1` 2026-10-28 22:12:06.910–22:12:36.413 UTC, **backend status PASSED**, exit 0, error null; **resultado científico `FAIL_DIAGNOSTIC`**. `primaryCapitalEur=13000`, `primaryNetExcessEur=-464.1056` (B menos 100% EUNL, −3,570043% del capital inicial total, NO anual), `primaryWinningYears=4` de `9` (44,44%, muy inferior a objetivo 80%), `sourceResolution=EXPLICIT_RECAPTURE_EXISTING`, `productionAuthority=false`. **El test técnico PASS no significa que la alternativa de inversión haya funcionado**.
- Políticas previamente preregistradas e inalteradas: A=100% EUNL, B=50% EUNL+1/6 cada XDEM/XDEQ/XDEV, no rebalance, primera compra NEXT_OPEN, cash e impuestos históricos y liquidación final. La rentabilidad de B es **inferior**, no promocionar ni cambiar `LEGACY`; 2017–2025 ya CONSUMED y no se permite optimizar quitando Value o retocando pesos/umbral tras ver el fallo.
- **Comprobación independiente descriptiva de plausibilidad** desde los NAV anuales oficiales USD 2017–2025, partiendo de fin de 2016, sin rebalanceo ni costes: múltiplo total EUNL ×2,94939335 vs blend B ×2,91738497; a capital nominal 13.000, referencia B menos EUNL aprox **−416,11 EUR antes de ejecución/tax**. NAV referencia gana 4/9 años indicativamente (2017/18/22/25). Esto avala el **signo** del FAIL, pero **NO equivale a backtest Xetra EUR**, fechas/FX/whole-shares ni implica que el diferencial ~48 EUR sea solo fees. **No atribuir años ganadores exactos a R1 real** sin output completo.
- **Limitación probatoria**: usuario subió export **resumen** del job, sin array `capitals`, órdenes, desgloses bruto/fees/tax, resultados para 2500/30000 ni equityPath. La ruta local declarada `validation-runs/diagnostics/static-ucits-factor-economic-diagnostic-r1-result.json` **no está en GitHub main/replay-results**. No inventar capital final A/B individual ni desglose del error. Una auditoría económica descriptiva sobre el JSON completo, si existe, es el único diagnóstico de R1 justificado; no lanzar R1b para optimizar.
- Informe detallado: `docs/STATIC_UCITS_FACTOR_ECONOMIC_R1_RESULT_REVIEW_2026-10-28.md`. **Cierre R1: `FAIL_DIAGNOSTIC`**, metodología consumida, no promoción. La señal V8 retained y otros hallazgos de ranking permanecen científicamente distintos de las políticas que fallaron. Siguiente programa debe plantear un **mecanismo económico nuevo precongelado** o continuar prospective/shadow, con ejecución REAL/flujo ajustado y sin tuning retrospectivo. El bajo reach de allocator por falta de efectivo nuevo continúa siendo restricción estructural importante. Nunca GitHub Actions para replay.


### 2026-10-28 — giro metodológico: ruta nueva de ventaja económica antes de programar

- El usuario detecta **bucle de backtests/validaciones de variantes** y exige aportación IA de investigación económicamente nueva, no más arquitectura, replays, factor mix o señales de gráficos. El R1 ETF factorial (−464,1056 EUR netos, 4/9 años) está `FAIL_DIAGNOSTIC` cerrado. **Decisión: PAPER_RESEARCH_FIRST; NINGÚN job/pantalla/PR/política de inversión nueva hasta pasar veto económico y causal documental**. `LEGACY` continúa en producción. Fuente de nueva ruta: `docs/NEW_ECONOMIC_EDGE_RESEARCH_ROUTE_2026-10-28.md` (con evidencia académica primaria, SEC y tarifas).
- Tres mecanismos **secuenciales, NO en paralelo**: `E1` prioridad de investigación documental = **recompras de acciones realmente ejecutadas** con reducción neta de títulos y calidad de capital allocation, distintas de anuncios/patrones chart; `E2` alternativa si E1 muere = **spin-offs con presión vendedora involuntaria**; `E3` compras personales de insiders SEC Form4, **sólo contexto observado de momento**, porque estudio Finance Research Letters 2025 muestra que al exigir tamaños negociables su posible alfa se reduce o vuelve negativo, aun antes de todos los costes. La capacidad predictiva de directivos no asegura capacidad de copiar sus trades.
- Evidencia E1: J. Accounting Economics y J. Business Finance Accounting 2025 reportan asociación entre recompras **realmente realizadas** y rentabilidad/desempeño, pero también recompras oportunistas para mejorar EPS. SEC `Item 703` exige tabla mensual en 10-Q/10-K; **la regla SEC de disclosure diario aprobada en 2023 fue anulada** y no puede usarse como fuente supuestamente vigente. Datos son posteriores al hecho: operar sólo tras publication/acceptance EDGAR; comprobación de shares outstanding netas, dilution, debt y precios, PIT.
- Tarifa verificable MyInvestor actual acciones EEUU: **0,12%/orden, min 3 €, max 25 €, FX EUR/USD 0,30% al convertir**. Dos operaciones de ticket aprox. 1300 € implican ~1,06% ida/vuelta antes de spread/impacto/tax, en caso de convertir divisa dos veces y nocionales iguales. **Filtro económico obligatorio** antes de recopilar datos masivos o lanzar replay.
- Primera entrega = **auditoría documental E1**: selección de filings históricos por criterios independientemente fijados de futuras rentabilidades; fuentes SEC identificables, timestamp, mecanismo económico, cobertura y coste capital, con resultado `PAPER_PLAUSIBLE` o `PAPER_REJECTED`. Si plausible, sólo UNA hipótesis/política congelada e integrada en cadena canónica y investigación causal; OOS de promoción debe ser fresh/prospectivo. Si no, pasar a E2 sin rejigging E1. No reabrir PEAD, momentum, Quality, V8 políticas, TimesFM o UCITS R1; no crear estudios para justificar desarrollo ya hecho. No tareas pendientes del usuario, no ejecutar nada ahora.


### 2026-10-28 — E1 recompras ejecutadas: cierre NO_GO documental con contraejemplo neto

- Informe documental de economía real **antes de programar**: `docs/E1_EXECUTED_BUYBACK_PAPER_GATE_RESULT_2026-10-28.md`, estado **`E1_NO_GO_STANDALONE_TRADING_ON_CURRENT_EVIDENCE`**. No backtest, señal, nuevas features, GUI, job, engine ni cambio a `LEGACY`. Distinguir decisión de priorización NO_GO de refutación estadística general.
- **Fuente SEC Item703** ofrece recompras reales mensuales retrospectivas en 10-Q/10-K, no comunicados diarios universales; regla disclosure diario 2023 anulada por sentencia 2023-12-19 (SEC aviso 2024-02-09). Fechas `periodEnd` nunca operables. Ejemplos de `filingDate` SEC vs `accepted`: Alphabet FY2025 index `0001652044-26-000018` accepted 2026-02-04 21:56:03, **filingDate 2026-02-05**; Palantir FY2025 `0001321655-26-000011` accepted 2026-02-17 06:14:19, **filingDate 2026-02-17**. SEC reconoce difusión posterior a 17:30 ET al día siguiente y falta timestamp del contenido publicado; ejecución sólo sesión completa siguiente a filingDate si investigación futura.
- **Contraejemplo contable verificado**: Palantir FY2025 recompró y retiró **600.446 acciones** (~75 MUSD), pero shares outstanding por clases (A+B+F) aumentaron de **2.338,795 millones en 2024 a 2.391,192 millones en 2025**, +52,397 millones **(+2,24%)**. Las recompras brutas NO equivalen a contracción neta de acciones; no atribuir toda la diferencia a SBC sin conciliar. Alphabet FY2025 compró/retiró ~240M acciones (~45,398bn USD); Item703 Q4 muestra octubre 14,146M, noviembre 6,094M y diciembre cero pese a plan autorizado remanente.
- Literatura cruzada: tesis Gunn (Chicago 2017) abnormal returns en small/mid, no large; posible reacción **al filing** que no prueba compra posterior NEXT_OPEN; Li/Naidu/Navissi/Ranjeeni 2018 net-stock-issuance anomaly impulsada en su muestra por **emisiones**, no recompras; Bargeron/Bonaime/Thomas 2017 evidencia de saltos por anuncios posteriores, no deriva. Dittmann et al. 2025 explica correlación recompras/compensación por calendario, contra simplificación de manipulación sistemática. Ninguna evidencia verificada de política long-only post-filing que venza benchmark EUNL en EUR tras broker/FX/tax.
- Broker MyInvestor público: acciones USA 0,12% min 3 EUR max 25 EUR por orden, FX 0,30% por conversión. Ticket nominal 1300 EUR roundtrip con dos conversiones FX **~1,0615%** sin spread/tax, ticket 2600 EUR **~0,84%**. No doble aplicar FX si cuenta dólar. Máximo automatizado SEC 10 req/s, User-Agent declarable; no iniciar captura masiva.
- **Siguiente E2** `E2_PAPER_LIQUIDITY_AND_EVENT_FREQUENCY_GATE_NEXT`: artículo Amihud/Huh/Subrahmanyam 2025 **dos etapas** 68 eventos 1986–2017 (~2,1 por año) documenta CAR 0→+60 de 8,31–9,65% para filiales tras una caída inicial, pero objetivo principal spillovers liquidez y NO evidencia de estrategia minorista neta tras el día 0, ni de 80% años. Tesis Aalto 140 escisiones 2010–2022 no encontró abnormal 36-month returns. Gate primero frecuencia/event master/corporate-action PIT/negociabilidad/cash reach; no construir estrategia nueva por un paper.
- Actualización de `docs/NEW_ECONOMIC_EDGE_RESEARCH_ROUTE_2026-10-28.md` §7 y registro antirrepetición; no revisión de outcomes ni backtests ni cambio de política congelada. El usuario no debe ejecutar nada ahora.


### 2026-10-29 — E2 paper gate cerrado: rareza two-step y rentabilidad no extrapolable

- E2 `two-step spinoffs` investigado con literatura académica original, documentos JNJ/KVUE y SEC DD/Qnity, seguimiento post-2020 y fuente ETF, **sin abrir operaciones ni desarrollar código**. Informe: `docs/E2_TWO_STEP_SPINOFF_PAPER_GATE_RESULT_2026-10-29.md`.
- Amihud/Huh/Subrahmanyam, Journal of Financial Markets 2025: **IPO previa hasta 20%** y posterior distribución ≥80%, elevando free float de filial **ya cotizada**. 68 casos 1986–2017 (32 años: 2,125/año de su muestra). CAR 0→+60 8,31–9,65% con caída hasta +5, **no** provecho realizable `NEXT_OPEN` post-detección, ni confirma neto tras costes/riesgo de la filial. Objetivo principal paper: **spillovers de liquidez/valoración a empresas relacionadas**. Fuente técnica usa SDC Platinum, CRSP, TAQ/ISSM, no master PIT gratuito disponible probado.
- JNJ/KVUE 2023 = IPO seguida de **canje voluntario** sobresuscrito, prorrateo 23,231832%, ~9,5% participación retenida; **no** distribución indiscriminada ni presión vendedora idéntica. DD/Qnity 2025 = spin-off pro-rata simple sin IPO minoritaria previa; documenta ~4,1bn USD deuda de spinco. Calendarios 2025/26 no identifican subgrupo two-step de forma exhaustiva, conteo actual NO_DATA.
- Evidencia contraria: tesis Aalto de 140 escisiones 2010–2022 sin abnormal 36m; seguimiento independiente Spinoff Tracker 103 comparaciones desde 2020, solo 33/103 ganaron S&P500 y mediana exceso anualizado −12,3pp (no peer-reviewed, ventanas dispares, no sector match, NO réplica two-step). Un índice/ETF de spin-offs ponderado por capitalización puede ganar aunque la operación mediana no; S&P U.S. Spin-Off Index no replica hipótesis two-step, Invesco CSD es ISIN estadounidense y no se asume elegible para minorista España ni comparado EUNL EUR.
- Reach: para 10% capital en cada oportunidad 60 sesiones, el promedio 2,125 casos/año de aquella muestra equivaldría a **~5,1% capital-año desplegado** (ilustración teórica, no forecast), con demás capital en índice o cash sujeto a coste de oportunidad y transacciones; cuello de botella de `allocator` sigue presente. No prometer 80% años.
- Veredicto **`E2_NO_GO_STANDALONE_ON_CURRENT_EVIDENCE`**: insuficiente inventario point-in-time de operaciones del subtipo y bajas frecuencias, no acreditado retorno negociable posterior al evento ni superar EUNL NETO. No se reetiquetan escisiones ordinarias como two-step ni se retunean waits/pesos. `LEGACY` productivo inalterado; ningún job/replay nuevo.
- **Siguiente puerta documental E4**: diferencias entre precio del mercado y contraprestación contractual de **adquisiciones íntegramente en efectivo** post-anuncio; prima por riesgo de cierre, no garantía. Verificar filings SEC, pago, condicionantes, financiación, deadline, cambios contractuales y escenarios de ruptura; coste broker FX, riesgo de pérdida de cola antes de ningún backtest. No aceptar CVR/stock/earnout como precio fijo en efectivo.


### 2026-10-29 — E4 iniciado en papel: spread contractual de compras en efectivo, riesgo de ruptura

- Prioridad nueva tras E1 y E2 `NO_GO_STANDALONE`: **E4 `PAPER_CONTRACTUAL_SPREAD_SOURCE_GATE_OPEN`**, no comisión de compra, motor, job, backtest, ni cambio de `LEGACY`. Descripción y enlaces primarios en `docs/NEW_ECONOMIC_EDGE_RESEARCH_ROUTE_2026-10-28.md` §8. No iniciar escisiones ETF o variantes E2: historia 68 two-step 1986–2017 poco frecuente, muestra CAR 0→+60 no neto posterior a señal.
- E4 pregunta: ¿merece estudiar spreads **después del anuncio de adquisiciones con precio contractual fijo totalmente en efectivo**, teniendo en cuenta riesgo de ruptura, coste de oportunidad y fricciones reales? Precio oferta no es resultado garantizado: diferencia mercado→oferta compensa probabilidad de no cierre, retraso/regulación, financiación, impuestos y mercado.
- Fuentes documentales ejemplo seleccionadas por estructura sin abrir retornos futuros: **MISTRAS/MG** 2026-09-18 acuerdo oferta **20,35 USD cash/acción** (SEC DEFA14A); **Synaptics/SYNA**, acuerdo con onsemi **revisado 2026-10-01 a 123 USD cash/acción** desde acuerdo anterior tras propuesta competidora, financiación comprometida pero cierre sujeto a autorizaciones y accionistas, previsto mediados 2027; **SoundThinking/SSTI** 2026-09-29 anuncia **8 USD cash + CVR no transferible hasta 3 USD**, excluir de `ALL_CASH_FIXED_PRICE_ONLY` porque no es 11 USD fijo. Son **ejemplos de semántica, no oportunidades ni recomendaciones**.
- Ejemplo de umbral de probabilidad completamente hipotético: O=20, mercado P=19, break B=14, costes=0,20 USD/acción -> `p_min=(P+fee-B)/(O-B)≈86,67%` para expectativa bruta no negativa, antes de impuestos/tiempo. Evitar interpretar spread bruto 5,26% como renta libre de riesgo. Valores NO obtenidos de ninguna cotización real.
- Próxima prueba exclusivamente documental: identificar posibilidad de reconstruir universo de operaciones announced as-of, pagos cash-only, fecha pública, elegibilidad MyInvestor, precios posteriores al anuncio, reglas contractuales, riesgos de cancelación y liquidez, SIN estimar de manera arbitraria `p` ni `breakPrice`. Si falta evidencia para prima neta, veto en papel, no generar política optimizada.


### 2026-11-04 — E4 merger cash paper NO_GO para 13k; frontera de alcance económico definida

- Al retomar trabajo se verificó **HEAD real de `main`** y `PROJECT_STATE.md`; **E2 ya estaba cerrado** en `docs/E2_TWO_STEP_SPINOFF_PAPER_GATE_RESULT_2026-10-29.md`; no reabrir escisiones. El hilo pendiente era **E4** ofertas de adquisición con contraprestación totalmente en efectivo, `PAPER_CONTRACTUAL_SPREAD_SOURCE_GATE_OPEN`.
- Auditoría E4 concluida **en papel**, informe `docs/E4_ALL_CASH_MERGER_SPREAD_PAPER_GATE_RESULT_2026-11-04.md`. Dos contratos oficiales SEC: **MISTRAS/MG 20,35 USD** (HIG Capital, anunciado 2026-09-18), **Synaptics/SYNA 123 USD** (onsemi, acuerdo revisado 2026-10-01 y cierre sujeto a aprobaciones hasta mediados 2027). **SoundThinking/SSTI excluido**: 8 USD cash + CVR no transferible hasta 3 USD condicional. Cierres de bolsa completos **2026-11-03**, precio postanuncio: **MG 20,18 USD**, **SYNA 117,41 USD** (históricos StockAnalysis), diferencias brutas condicionadas al cierre **0,8424%** y **4,7611%** respectivamente; **NO** confundir con prima anuncio/preacuerdo.
- Broker MyInvestor acciones EEUU 0,12%/orden mín 3 EUR y 0,30% FX por conversión efectiva; en una compra/venta con 1.300 EUR nominal, conversión ambos lados y nocional igual, fricción ilustrativa **1,0615% / 13,80 EUR** antes de horquilla/impuestos. MG daría ~10,95 EUR bruto y **−2,85 EUR** después de esa fricción hipotética aun cerrándose; SYNA ~61,89 EUR bruto y **48,09 EUR** antes de meses de espera, probabilidad de ruptura, impuestos y coste de oportunidad. **No son rentabilidades esperadas ni operación ejecutable ahora**: no se ha validado acceso broker por ISIN, precio de compra NEXT_OPEN, ni tratamiento de liquidación corporativa (puede diferir de venta con comisión), ni FX.
- Riesgo de ruptura **verificado**: Capri/Tapestry adquisición anunciada 2023 fue bloqueada por FTC y cancelada el **2024-11-13**, con 45M USD aprox. reembolso corporativo entre empresas, **no indemnización al accionista que apostó por cierre**. Literatura Mitchell/Pulvino (2001), 4750 casos, risk-arbitrage con correlación elevada en mercados bajistas y colas negativas grandes; spread no es beneficio garantizado ni protección de caídas.
- **Estado E4 = `E4_NO_GO_STANDALONE_FOR_CUSTODIA_13K_ON_PRESENT_EVIDENCE`**, NO refutación universal del merger arbitrage. Fuente contractual y precios históricos documentales PASS en dos ejemplos, pero **NO_DATA** para `p` de cierre y precio `B` ante ruptura defendibles as-of, master PIT exhaustivo, prima NETO esperada vs EUNL/cash y broker real. No construir ni lanzar motor, pantalla, job, replay o recomendación. Ninguna modificación en producción `LEGACY`.
- **Nueva puerta metodológica transversal (no predictor nuevo)** `CAPITAL_REACH_ECONOMIC_FRONTIER_PAPER_GATE`: `docs/CAPITAL_REACH_ECONOMIC_FRONTIER_2026-11-04.md`. Para capital 13.000 EUR, +2% anual adicional (solo **ejemplo de tamaño**, NO objetivo usuario congelado) equivale a +260 EUR. Una operación al año usando 10% del capital necesitaría **20% de EXCESO NETO** frente al activo que reemplaza para generar ese efecto; dos operaciones 10% cada una ~10% de exceso neto/operación; frecuencia histórica E2 ~2,125 eventos/año y 10% del capital por caso exigiría ~9,41% exceso por evento, **después de costes/benchmark**, para añadir 2% cartera. No extrapolar CAR bruto académico ni confundir hit-rate por operación con años superando el índice. Una operación SYNA exitosa 1.300 EUR en hipótesis ilustrativa aportaría solo **48 EUR/~0,37% del patrimonio global** antes de riesgo/coste oportunidad.
- La IA **no debe seguir en bucle** buscando micro-eventos con prima bruta y sin capital reachable. Requisitos antes de cualquier nuevo desarrollo: mecanismo, datos PIT, magnitud de diferencia NETO respecto EUNL, fracción/cadencia del capital realmente desplegable, riesgos e impuestos; sin ventaja suficiente => STOP en papel. El viejo bottleneck allocator alcanzó capital accionable en ~3/228 decisiones: relevante a cualquier nueva propuesta. Próxima pregunta estratégica: qué procesos tienen **escala real sobre cartera completa** o qué ahorro fiscal/de costes es demostrable, sin afirmar que reducción de costes es alfa de mercado. El objetivo ~80% años superando EUNL continúa NO demostrado.


### 2026-11-04 — capital completo: ventajas operativas reales, pero insuficientes como alpha del índice

- Tras cierre documental E1, E2 y E4 como `NO_GO_STANDALONE`, se aplicó la frontera de alcance económico de 13.000 EUR **al 100% del capital**, buscando mejoras verificables (no un nuevo detector). Informe de hechos normativos/fuentes y cuentas: `docs/WHOLE_CAPITAL_AFTER_TAX_FRICTION_PAPER_GATE_2026-11-04.md`. Estado `FULL_CAPITAL_OPERATING_EFFICIENCY_VERIFIED_SCALE_TOO_SMALL_FOR_ALPHA_TARGET`.
- **Costes núcleo global:** EUNL `IE00B4L5Y983` iShares MSCI World UCITS ETF Acc TER 0,20% (iShares oficial), MyInvestor comercializa `IE00BYX5NX33` Fidelity MSCI World Index P-ACC-EUR TER anunciado 0,10%; KID Fidelity fechado 30-04-2026 señala 0,10% gestión/administración **más** coste interno transaccional estimado ~0,02%, y factsheet 2025 señalaba OCF 0,12%. `IE00BD0NCM55` iShares Developed World Index D Acc EUR OCF 0,12%, pero web del emisor muestra mínimo nominal 100k, MyInvestor ofrece fondos sin mínimos/negociados: verificación individual necesaria. Vanguard Global IE00B03HD191 0,18% ya figura en el catálogo core productivo, no duplicar. MyInvestor publica 0 EUR cargos propios por compra, venta, traspaso y custodia de fondos autogestionados; en otras divisas aplica 0,30% FX (no imponerlo a clase EUR automáticamente).
- **Magnitud:** diferencia nominal por gastos EUNL vs Fidelity ~0,08–0,10 pp año, o **~10,40–13 EUR/año** sobre 13.000 EUR constantes, antes de tracking difference/taxes/otros costes. Si misma rentabilidad bruta hipotética 7% 20 años, 13k inicial, ETF 0,20% y fondo 0,10–0,12%, diferencia bruta terminal **~731–916 EUR** (supuesto matemático, NO forecast ni rendimiento realizado). Ahorro anual inferior al ejemplo de **260 EUR/año** (+2% patrimonio) usado sólo como referencia de escala y no como target congelado. Esto no demuestra más riqueza vs un índice mundial plenamente replicado.
- **Fiscalidad AEAT art.94 IRPF:** traspasos elegibles **fondos no cotizados** mantienen base/fecha fiscal sin tributación en el paso, ETF no tienen neutralidad fiscal general al cambiar de vehículo (salvedad transitoria ETF extranjeros pre 2022). Escenario matemático de patrimonio 20k/coste fiscal 13k, futuro 10y 7% retorno sin otros hechos fiscales: traspaso fondo vs **venta ETF inmediata** con 1350 EUR impuesto (7k ganancia) daría riqueza final después tributación **33.930,99 EUR vs 33.019,52 EUR**, diferencia **911,47 EUR**. **CRÍTICO:** EUNL buy-and-hold sin venta también difiere impuesto, y no cabe atribuirle esa diferencia al fondo en escenario donde no se vende ETF. Si ya se posee ETF plusvalorizado, venderlo para entrar al fondo puede ser perjudicial: no recomendarlo.
- **Cash drag (hipótesis, no promesa):** 10% cash, renta variable hipotética +7% vs cash +2% implica coste oportunidad **65 EUR/año** 13k; si bolsa −20% cash +2%, cash amortigua **2,2 pp de cartera**. Sin datos de caja real ni horizonte no declarar ahorro, y **NO** reabrir Forward Risk V10 delay policy ya retirada.
- Conclusión: se ha encontrado ahorro operativo plausible de escala cartera, pero **no un edge predictivo que satisfaga el objetivo ~80% de años**. No se ha creado un nuevo job/código/modificado `LEGACY` ni se han hecho compras/ventas. Antes de un cambio real revisar KID/ISIN del broker, mínimos, tracking difference, origen fiscal y necesidad cierta de traspasar. Próximo trabajo de IA sólo si identifica un mecanismo económico **independiente** capaz de tocar fracción material del patrimonio **con exceso neto realizable y evidencia adecuada**; no añadir señales/ETFs en bucle.


### 2026-11-04 — MSCI World mismo índice: Invesco swap 8/9 NAV vs EUNL, ventaja pequeña y no promocionable

- **Investigación genuinamente distinta pero de *eficiencia de vehículo*, no alpha de señal**: `docs/MSCI_WORLD_SAME_INDEX_SWAP_REPLICATION_PAPER_GATE_2026-11-04.md`, resultado `SAME_INDEX_REPLICATION_DOCUMENTARY_EDGE_SMALL_NOT_PROMOTABLE`. Comparamos **MISMO índice MSCI World Net Return** y NAV USD oficiales de iShares físico EUNL `IE00B4L5Y983` vs Invesco sintético Acc `IE00B60SX394`, Xetra `SC0J` **EUR** (listado y benchmark confirmados por Deutsche Börse; disponibilidad del ISIN en MyInvestor NO_VERIFIED).
- Rendimientos anuales publicados NAV USD **2017–2025 CONSUMIDOS**: EUNL `[22.45,-8.65,27.76,15.95,21.90,-18.03,23.86,18.70,21.16]`; Invesco `[22.41,-8.63,27.92,16.10,21.93,-18.02,23.96,18.76,21.17]`. Invesco > EUNL **8/9 años según cifras redondeadas a 0,01 pp**, diferencia aritmética ~**+0,05556 pp/año** y multiplicadores geométricos `2.96180557 vs 2.94939335`, ventaja final relativa **+0,42084%** de riqueza EUNL y ~**+0,04667% anual relativo**. En inversión ficticia 13k a USD/FX constante, ≈**161,36 unidades** adicionales en 9 años; **NO declarar 161 EUR de ejecución real** porque faltan FX entre puntos temporales, cierres Xetra, spread, comisión, impuestos y cash. Es una diferencia demasiado pequeña para el objetivo de 2% cartera (ejemplo de escala) y el 80% de superioridad con diferencia material.
- Cambio de tarifa verificable del emisor Invesco **2026-04-01** de gestión **0,19%→0,05%**; factsheet 2026 **swap fee 0,03%** adicional, suman **0,08%** publicado vs EUNL TER **0,20%**. Diferencia nominal actual **0,12 pp/año** o **15,60 EUR primer año sobre 13.000 EUR** (no ganancia garantizada). **Prohibido** aplicar tarifa 2026 hacia atrás a 2017–25 o sumar mecánicamente ventaja histórica más reducción de fees y supuesta retención sin double counting. Invesco atribuye ~0,05 pp/año desde 2018 a mejor tratamiento de dividendos del swap vs físico —**solo declaración de emisor**, no alpha independiente. Riesgos reales: contrapartida swap, colateral, liquidez, régimen fiscal; límite UCITS exposición contraparte no es garantía de pérdida máxima.
- Broker MyInvestor tarifa pública ETFs 0,12%/operación min 1 EUR max25 EUR, 0,30% FX **solo si conversión efectiva**. Comprar SC0J Xetra EUR evita tarifa explícita EUR/USD si liquidación EUR, pero mantiene riesgo de cambio subyacente. Disponibilidad SC0J por ISIN, bid-ask, costes mercado y aportaciones reales **no comprobados**. ETF no entra en traspaso fiscal neutral del IRPF español en general.
- **Veto fiscal antes de rotar EUNL**: escenario didáctico sin datos personales EUNL valor 13k coste 10k, plusvalía 3k, venta pagaría ~570 EUR adelantados si tributa al 19%. Si rendimiento hipotético EUNL 7% vs nuevo ETF 7,12% durante 10 años, ambos liquidados al final con escala fiscal ilustrativa 19/21%, mantener EUNL neto **22.422,64 EUR**, vender/tributar hoy y cambiar neto **22.264,87 EUR**: cambiar **−157,77 EUR** después de impuestos incluso con +0,12 pp anual hipotético, **antes de comisiones y spreads**. No extrapolar a usuario ni convertirlo en consejo personal. Para NUEVO capital sin ganancia previa el análisis cambia, pero la ventaja sigue modesta.
- No ejecutar backtest de la misma muestra, no implementar ETF automáticamente en `assetUniverse.ts`/producción ni nuevas tarjetas/validaciones. `LEGACY` intacto; E1, E2, E4 NO_GO siguen cerrados; el gate original de ventaja material sigue **NO DEMOSTRADO**. Esta investigación muestra por qué **tasa de años mejores ≠ magnitud económica significativa**: 8/9 y sólo +0,0467% anual neto NAV relativo histórico.

### 2026-11-04 — investigación multi-benchmark: rotación preventiva entre clases de activos, idea del usuario

- **Aclaración expresa del usuario**: `EUNL` **no es master obligatorio**, el objetivo es que Custodia elija y cambie entre índices/clases de activos para que, al debilitarse uno, otro potencialmente defensivo pueda conservar o aumentar valor, reduciendo pérdidas y favoreciendo el patrimonio. Este objetivo es **doble y no siempre compatible**: mayor rentabilidad neta y menor drawdown; evitar garantía de anticipar cada caída o que exista cobertura que suba siempre. Benchmarks múltiples han de fijarse **ex ante**; no inventar obligación de superar cualquier índice ganador del futuro.
- Literatura contrastada ECB 2022 y Fed 2026 sobre correlaciones no estacionarias acciones/bonos, e investigación académica JFE 2012 sobre `time-series momentum` en futuros de acciones, bonos, divisas, materias primas. **No equivale** a prueba de rotación ETF UCITS EUR a coste, y la literatura long/short no puede presentarse como long-only. El modelo de usuario no impone reejecutar V8/V9/V10/V11, políticas de cobertura y cash delay que **ya fracasaron**; momentum 12-2/factores anteriores igualmente consumidos.
- **Estado** `CROSS_ASSET_REGIME_ROTATION_PAPER_IDEA_RECORDED_NOT_IMPLEMENTED` en `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md`. Revisar literatura, fuente PIT, horarios y alcance neto de activos defensivos (cash, oro, bonos por duración, potenciales estrategias sistemáticas accesibles) primero, con énfasis en períodos donde acciones/bonos caen juntos. Si se plantease una política **genuinamente distinta**, congelación previa y datos fresh, integración en CORE_ARCHITECTURE_V1, NEXT_OPEN, impuestos/comisiones/FX, benchmark con mismos flujos, riesgo y coste por abandonar las recuperaciones. **No modificar `LEGACY`, implementar motores, lanzar replays ni cambiar prioridad de investigación económica actual por esta sugerencia.**

### 2026-11-04 — cross-asset: refugios por régimen y UCITS managed futures real, fuente viable pero alpha no probado

- **Resultado nuevo documental** `docs/CROSS_ASSET_CRISIS_PROTECTION_SOURCE_GATE_2026-11-04.md`: `CROSS_ASSET_CRISIS_PROTECTION_SOURCE_PLAUSIBLE_ECONOMIC_EDGE_UNPROVEN`, continuidad de la idea del usuario de rotar entre índices/clases sin EUNL como master; **NO V12, NO replay ni cambio de `LEGACY`**. Diferencia esencial entre (A) market timing vendiendo/recomprando cartera (V8–V11 ya FAIL) y (B) mantener un *sleeve* siempre presente con estrategias macro de futuros long/short dentro del fondo (no motor aparte), versus (C) `portable alpha` 100% equity + overlay derivado que exige margen, financiación, colateral y coste adicionales. **No fingir que 80% equity+20% ETF produce tanto retorno como 100% equity en rallies ni que 120% nocional es cartera sin apalancamiento.**
- **Fuentes científicas contrapuestas:** Hayashi SSRN preprint 2026 HMM long-only acciones/Treasuries/oro walk-forward 2007–2025, con 2 días demora y costes: Sharpe de crash `−0,68` vs static mean-variance `−1,40`, pero Sharpe TOTAL inferior `0,83–0,94` vs estático `0,97`, fallos crisis súbita COVID y 2022 acciones+bonos. Revisión Wiley 2026: refugios dependen del shock, ninguno universal. Fidelity/Man papers a favor crisis alpha de CTA por beta timing son fuentes interesadas; Sullivan/Wey 2025 documenta caída alpha adj y mitigación irregular; Suominen/Hjalmarsson 2026 advierte límites de time-series momentum en extremos de valoración. No convertir esas lecturas en nuevo filtro tuneado, ni atribuir ETFs éxito predictivo ex ante.
- **Un vehículo euro real:** `iMGP DBi Managed Futures Fund R EUR UCITS ETF` **ISIN `LU2951555403`**, `DBMFE` negociado **EUR en Euronext París**, UCITS registrado España, lanzado ETF 2025-03-24, TER **0,75%**, acumulador, estrategia multiactivo futuros posiciones largas/cortas; clase EUR **SIN cobertura EUR** garantizada. Gestora oficial iMGP, JustETF ES, mercados MyInvestor **PAR** disponibles, **ISIN concreto en MyInvestor NO_VERIFICADO**. No confundir con clase USD Xetra `LU2951555585` ni con clase EUR-hedged `LU3359622902` lanzada mayo 2026.
- **Límite de procedencia CRÍTICO**: ETF nació **2025**, no puede tener retornos reales 2008/2022; fondos homónimos desde 2023, ETF EEUU DBMF desde 2021 o índices CTA/estrategias reconstruidas son **vehículos diferentes**, nunca fallback real silencioso ni promesa de drawdown en 2022. Prohibido usar sitios web con series sintéticas históricas anteriores al lanzamiento como NAV ETF REAL. Las series actuales 2025–26 ya visibles/consumidas para escoger; prueba promocional sólo fresh/prospectiva.
- **Impacto numérico simple**, ejemplo 13k y peso ilustrativo 20% / 2600 EUR **NO candidato congelado**: diferencia TER si sustituye EUNL 0,20% por ETF 0,75%: **+14,30 EUR/año** coste interno nominal (ya en NAV, no restar de nuevo). Comisión MyInvestor hipotética ETF 0,12%/orden sobre 2600 ≈3,12 EUR, ida/vuelta 6,24 EUR antes spread/fiscalidad, mercado/ISIN no certificado. Caso hipotético equity −20% y CTA +10%: 80/20 −14% en vez de −20% (mejora drawdown 6 pp); bull equity +20% CTA 0%: 80/20 +16% en vez de +20% (pierde 4 pp). Para que sleeve 20% mejore cartera +2 pp anual vs todo equity debe superar la rentabilidad neta del índice desplazado **en 10 pp**. Son **identidades**, NO resultados de backtest.
- **Siguiente puerta sin software:** comprobar por ISIN catálogos/broker, liquidación EUR, KID y series de NAV *as-filed* desde 2025; determinar si diversificador mantiene suficiencia económica y downside vs varias referencias preinscritas; no prometer superar cualquiera de los índices en cada año, ni acumular otro motor. Si se diseña hipótesis, congelar antes de muestras prospectivas, causal NEXT_OPEN, impuestos/FX y capital real; nunca tuning de V8/12-2 con historia consumida.


### 2026-11-04 — pruebas documentales de defensa CTA REAL 2022 y coste de recuperación; giro hacia seguro convexo ex-ante

- Informe de investigación nueva **sin jobs ni replays ni promoción**, `docs/CROSS_ASSET_LIVE_FUND_CRISIS_TRADEOFF_AUDIT_2026-11-04.md`, estado `LIVE_UCITS_CRISIS_HEDGE_EPISODIC_NO_STATIC_WEALTH_ALPHA`. Diferencia frente al ETF `DBMFE/LU2951555403` nacido en **2025**: localizados **fondos UCITS independientes con historiales reales previos a 2022**, sin inventar rentabilidades del ETF.
- Fuente primaria Schroders GAIA BlueTrend `LU1293073828` **C Acc EUR Hedged**, clase existente desde 2015, costes corrientes ~**1,54%**, performance fee **10%** HWM, suscripción mínima publicada **10.000 USD equivalente**: resultados publicados en EUR 2022 **+28,93%**, 2023 **−10,76%**, 2024 **−7,02%**, 2025 **−2,06%**. Segunda corroboración distinto gestor Man AHL Trend Alternative **DNY H EUR Acc** `LU0424370004`, inicio 2009 según proveedor, mínimo **10.000 EUR**, comisión hasta **2,50%** + **20%** success, retornos 2022 **+11,57%**, 2023 **−4,29%**, 2024 **−8,06%**, 2025 **+2,82%**. Resultado REAL por ISIN de esas clases, no trasladar a DBMFE 2025 ni a otro share class de dichos gestores.
- Referencia ilustrativa EUNL **Xetra EUR**, no benchmark master: justETF rentabilidad anual 2022 **−12,96%**, 2023 **+19,55%**, 2024 **+26,24%**, 2025 **+7,12%**. Ejercicio algebraico desde 2022, 13k inicial, **80% EUNL/20% alternativo sin rebalanceo**, ignorando comisiones de entrada, impuestos y cash: cartera 80/20 BlueTrend 2022 **−4,582%** vs EUNL **−12,96%** (8,378 pp de amortiguación), PERO final 2025 **17.358,40 EUR vs 18.292,77 EUR** del EUNL, **−934,37 EUR** por haber mantenido hedge durante recuperación 2023–25. Con 80/20 Man AHL: 2022 **−8,054%**, final 2025 **17.258,79 EUR** (−1.033,97 EUR vs EUNL). **NO es un replay causal, ni prueba OOS, ni una operación ejecutable**: sendos fondos tienen mínimo ~10k EUR/USD y no permitirían en condiciones estándar la posición hipotética de 2.600 EUR en cartera 13k. Los retornos incluyen gastos internos del fondo; no restar TER doble.
- Conclusión empírica descriptiva: los futuros gestionados pueden ofrecer **crisis alpha episódico** pero no protección universal ni mayor riqueza buy-and-hold; la diferencia en 2022 **no debe motivar** elegir fechas/ponderaciones/tenores sobre el período 2022–25 consumido. `LEGACY`, Core Architecture, EUNL no master y políticas V8–V11 retiradas preservados.
- Vía más distinta **PAPER ONLY**: **protección convexa temporaria** (por ejemplo put sobre índice) *sin vender posición central de equity*, potencialmente alimentada por el **valor predictivo informativo de Forward Risk V8**, no SELL/REBUY del motor. CBOE PPUT/Financial Analysts Journal 2025-26/JPM 2024 muestran menor tail risk y alto coste de primas/path dependency; no hay evidencia de que activar el seguro por V8 sea rentable: V8 histórico y resultados 2008/2020/2022 consumidos, no seleccionar thresholds/strikes/expiries a posteriori. Un ETF UCITS buffer `IE000WX2HZQ7` lanzado 2025 con TER 0,85% limita subidas y protege sólo dentro de período contractual; **no** equivale a añadir una put a 100% equity. MyInvestor confirma acciones/ETFs e inversos en su web; capacidad de negociar **opciones directas NO VERIFICADA**, no inventarla. Próximo gate: ruta de ejecución real al tamaño de capital (ISIN/broker) y primas `as-of` + fricción/tax antes de programar. Si no hay, `NO_EXECUTION_PATH`, sin nuevo replay.


### 2026-11-04 — KID Global X «Tail Hedge»: PUT SPREAD acotado y coste subyacente, no seguro puro para V8

- **Auditoría específica añadido al informe** `docs/CROSS_ASSET_LIVE_FUND_CRISIS_TRADEOFF_AUDIT_2026-11-04.md` §5: Global X S&P 500 Quarterly Tail Hedge UCITS ETF **ISIN `IE000EPX8KB7`**, lanzamiento 2023-02-21, TER comercial 0,50%, patrimonio ~3M EUR. **KID oficial del emisor de 2025-12-15** demuestra que **NO** compra put pura sobre 100% de bolsa: compra put a −3%, **vende otra a −12%** (protección limitada a 9pp por trimestre), y **vende calls para pagar prima**, por tanto **upside cap**. Buffer/cap sólo aplican según documentación si se entra al **comienzo de cada trimestre** y se conserva hasta final; entrar cuando señal V8 alarma a mitad del trimestre **no garantiza payoff contratado**. Así, ticker/TER atractivo no legitima una cobertura condicional de V8.
- **Diferencia TER/KID**: KID incluye 0,50% gastos gestión/administración más **1,10% costes de transacción subyacentes estimados**, **impacto anual ~1,6% en su escenario 1 año**, más comisiones/horquilla bróker personales. No restar TER+coste otra vez si NAV real ya los incorpora. Registros anteriores a creación del ETF en 2023 del KID son **escenarios/índice de referencia, NO retorno REAL del ETF**. Anual Tail Hedge `IE000HGH8PV2` también usa banda de pérdida limitada y cap de ganancias; opciones `put-write` de UBS `IE00BLDGHT92` **venden** puts y no son seguro comprador.
- **Estado** `BUFFER_VEHICLES_NOT_VALID_PROXY_FOR_TRIGGERED_PUT_HEDGE` + `HEDGE_EXECUTION_PATH_UNVERIFIED`. Ninguna disponibilidad de puts directos por MyInvestor verificada; no inventar a través de ETFs buffer, productos inversos ni reset diario. **No lanzar job, crear V12, ni pasar a producción**; retained V8 es señal posible de contexto, pero su monetización mediante seguro convexo exige precio de prima as-of, contrato y ruta de ejecución real. Idea de 2022 protección vs 2023–25 coste de oportunidad continúa diagnóstica, no promoción.


### 2026-11-05 — PUT protectora auténtica sobre EUNL encontrada en Eurex: contrato sí, prima ejecutable V8 todavía NO

- Se completó **investigación documental de la ruta de ejecución**, `docs/TRUE_PROTECTIVE_PUT_EXECUTION_GATE_2026-11-05.md`; **estado `LISTED_TRUE_PUT_FOUND_EXECUTABLE_EDGE_NOT_DEMONSTRATED`**. Eurex lista opciones `IWDA` cuyo **ISIN subyacente `IE00B4L5Y983` coincide con EUNL**, contrato de **100 participaciones, USD, ejercicio americano y entrega física**; precio ETF IWDA cierre London 2026-11-04 **146,43 USD/participación** = nominal **14.643 USD/contrato** (no premio ni cotización de put, no convertir a EUR sin FX). Es una auténtica PUT sobre el ETF, no ETF buffer; **pero** mismo ISIN no garantiza que shares EUNL en MyInvestor puedan liquidar una put IWDA en otro broker, y el cierre anticipado puede necesitar spread real.
- **Mercado/permiso bloqueados:** captura histórica Eurex IWDA 2026-09-09 reporta volumen y open interest **0** en vencimientos mostrados; NO demuestra que no exista quote en 2026-11-05, pero tampoco hay bid/ask/strike/expiry/prima verificable o profundidad. MyInvestor confirma acciones/ETF/ETP inversos, **opciones Eurex NO DOCUMENTADAS**, por lo que acceso **NO_VERIFIED**, no declarar categóricamente imposibilidad. IBKR documenta puts largas/protectoras desde permisos de nivel 2 sujeto a idoneidad y mercado Alemania habilitado, tarifas Eurex opciones sobre ETF de orden 1,10 EUR contrato fijo según tabla; no hay confirmación de autorización usuario o de serie IWDA líquida. No sugerir abrir cuenta sin viabilidad.
- **Alternativa de tamaño próximo:** Eurex `EUN2` PUT sobre **iShares Core EURO STOXX 50 Dist** `IE0008471009` EUR y 100 ETF/contrato; ETF cierre 2026-11-04 **64,02 EUR** => nominal **6.402 EUR**, captura Eurex fechada 2026-09-09 con **317 contratos negociados y open interest 3.766** (no certifica que strike concreto tenga quote hoy). **BASIS RISK:** protege renta variable zona euro, NO puede usarse como hedge exacto de MSCI World ni de cualquier índice; tampoco EUN2 es EUNL, y el ISIN de distribución requiere atención a dividendos.
- **Caso matemático sin prima real:** suponiendo arbitrariamente PUT EUN2 ATM 6.402 EUR de exposición con prima 3% nominal por alerta = **192,06 EUR**, cuatro alertas = **768,24 EUR o 5,91%** de una cartera 13.000 EUR, antes broker. Si solo una caída EUN2 de 20% hasta expiry genera payoff **1.280,40 EUR**, diferencia contra cuatro primas = **+512,16 EUR** antes de todos los demás costes; sin caída real se pierden las primas. La tasa de 3% **NO** es ASK registrado ni parámetro para replay.
- **INSIGHT metodológico crítico**: V8 anticipó aprox. **72/83 episodios de caída**, eso mide *sensibilidad por episodio*, **NO** la probabilidad de éxito de cada alerta ni el número de puts a comprar. V8 estuvo fragmentado, sus falsas alertas y compras frecuentes podrían consumir la ventaja: requerir señales/timestamps y prima **ASK as-of** por strike/vencimiento, salida **BID**, comisiones/FX, causas de vencimiento, valor en la cartera exacta y benchmark con mismos flujos. **NO backtest sintético, V12 de SELL/REBUY, ni reinterpretar 72/83 como 87% de operaciones rentables**.
- **Decisión**: la familia `CONVEX_HEDGE` ya no está bloqueada por inexistencia de producto (Eurex sí lista), pero **permanece `NO-GO_FOR_VALIDATION_EXECUTION`** por falta de acceso real al contrato específico, profundidad/horquilla y primas históricos as-of, además de bróker/liquidación. No modificar `LEGACY` ni módulos, ni abrir jobs, ni ejecutar órdenes; no confundir referencia EUNL con master obligatorio. Sólo si esas fuentes se certifican se podrá congelar una hipótesis prospectiva de seguro transitorio y evaluar rentabilidad neta de cartera y drawdown, sin retunear ventanas consumidas.


### 2026-11-05 — PUT insurance: Eurex CSPX liquidity audit proves headline OI not executable coverage

- Continuación de `docs/TRUE_PROTECTIVE_PUT_EXECUTION_GATE_2026-11-05.md` §6. Estado `PROTECTIVE_PUT_EXECUTABLE_QUOTE_GATE_FAIL_PUBLIC_DATA`, **no descarte universal de opciones**. Eurex confirma `CSPX` PUT sobre ETF S&P500 UCITS `IE00B5BMR087`, subyacente USD, **10 participaciones/contrato**, frente a IWDA 100 y EUN2 100; más granular para una cartera 13.000 EUR pero **cobertura no exacta** de cartera global. Tabla **Eurex Trading Date 2026-11-03**: total `OI=5.988`; `CALL OI=5.241` (**87,53%**), `PUT OI=747` (**12,47%**), CALL junio 2027 `OI=4.383` (**73,2% del total**); **volumen TOTAL=1 CALL y PUT=0 negociadas ese día**. El interés abierto agregado no significa que haya un seguro PUT negociable con ASK razonable.
- **Crítica de datos**: Eurex declara que el settlement diario de ETF options puede determinarse mediante modelo binomial Cox/Ross/Rubinstein; **precio modelizado oficial ≠ BID/ASK de ejecución**. Una observación oficial puede tener procedencia `REAL`, pero debe conservar su rol semántico `SETTLEMENT_MODELLED_NOT_EXECUTABLE`, **no introducir nuevas categorías de procedencia ni tratar un valor calculado como prima pagada**. También se rechazan valores de simuladores IEX Beursspel y tablas con timestamps no verificables. Estadísticas públicas Eurex 04-11-2026 existen por grupo, pero **no proporcionan el ask/bid de una PUT por serie/strike/expiración** en las fuentes accesibles.
- **Puerta económica matemática, sin modelo ni ajuste:** una put ATM mantenida a vencimiento con prima hipotética `c` del nocional, payoff `d` en caída de proporción d, probabilidad condicional `q` de que una ALERTA coincida con tal caída y cero payoff en demás escenarios: `E[P&L]/nominal=q·d−c` y umbral `q>c/d`; `c=3%`, `d=10%` exige `q>30%`; `d=20%` exige `q>15%` **antes de fees, skew, escenarios intermedios y liquidación**, hipótesis NO precio REAL ni criterio de promoción. V8 `72/83` es recall por episodio, **NO q=P(crash relevante al vencimiento | alerta)**; las señales fragmentadas pueden consumir primas y revertir expectativa.
- **No arrancar jobs ni escribir simulador de primas.** Faltan broker con autorización para serie concreta (MyInvestor no documenta puts directas), cotización PUT ASK/BID con timestamp+profundidad, strike, vencimiento, multiplicador, mercado USD/EUR, condiciones de liquidación/cierre y datos prospectivos as-of. Evidencia de un solo día no reconstruye las primas históricas de V8 consumido ni autoriza upgrade `LEGACY`. No se ejecutaron operaciones.


### 2026-11-05 — PUT warrants ordinarios BME: alternativa realmente ofertada en España, sin cotización ejecutable unificada

- **Hallazgo nuevo que supera una parte del bloqueo previo de derivados**, sin alterar código: `docs/TRUE_PROTECTIVE_PUT_EXECUTION_GATE_2026-11-05.md` §7, estado `VANILLA_PUT_WARRANT_MARKET_AND_BROKER_PATH_FOUND_QUOTE_NOT_VERIFIED`. BME Exchange/CNMV documentan **WARRANT PUT ordinario** (NO turbo con barrera knock-out, NO multi con reseteo diario), ISIN, strike, paridad/ratio y vencimiento, **negociación titulizada de pequeñas cantidades y liquidación en efectivo en EUR**. BME exige un **creador de mercado/especialista**, con compromiso de cotizar en condiciones normales; no implica orden incondicional ni protección contra crisis de liquidez/solvencia emisor. Se opera como valor estructurado en SIBE, **NO** opción estandarizada de Eurex ni mismo riesgo de contrapartida.
- **Intermediario categoría validada, NO cuenta de usuario:** Bankinter bróker comercializa explícitamente warrants clásicos y publica comisión **4,50 EUR por orden ≤3.000 EUR** y **9 EUR** superior, más cánones (por ejemplo 1,10 EUR por orden de ≤300 EUR en tabla de cánones). Escenario meramente aritmético compra y venta de warrant **BME** con prima 100 EUR ambas operaciones: ≥**11,20 EUR** de comisiones broker+canon bolsa (11,2% de prima, **NO del patrimonio**) antes spreads/impuestos/canon adicional. MyInvestor sólo declara públicamente acciones/ETF e Inversis compra/venta acciones/ETF; **no se confirma que pueda operar warrants**. No sugerir abrir cuenta ni inventar que el usuario usa Bankinter. Links y condiciones en informe.
- **Primer ejemplo con ISIN y fecha** pero NO admisión BME de esa serie ni precio vigente noviembre: BNP Paribas pagina española warrant **ordinario PUT S&P500 `DE000BB20571`**, strike 7000 USD, 100 warrants por punto, vencimiento **18-12-2026**, delta −0,10, índice ref **7761,90**; snapshot emisor **08-10-2026 11:20:25**, `Venta 0,39 EUR / Compra 0,41 EUR` volumen indicado 238.000, **spread 4,878% sobre precio compra de prima**; el emisor advierte que son indicaciones derivadas de modelos propios, no valores bursátiles garantizados, y puede suspender quotes. El horario 08–22 Berlín hace **incorrecto inferir que DE000BB20571 cotiza en BME**, o combinar su quote alemana con tarifa BME. NO tratar octubre como ASK de 05-11-2026.
- **Limitación de cobertura económica**: al momento del snapshot el strike era **9,816% inferior al índice**; en vencimiento tras caída exactamente 10% desde 7761,90, payoff ~**0,1429 USD/warrant** antes FX, frente a coste indicativo **0,41 EUR**, no comparar EUR/USD sin FX; una PUT barata muy OTM puede no asegurar primer 10% de caída. Para riesgo S&P500, no hedge exacto de MSCI World u otros índices. Garantía no hay de que mercado makers coticen si volatilidad/credito empeora; warrant posee riesgo de crédito bancario.
- **GATE aún NO PASSED**: falta **un solo ISIN** con `admission BME + KID + plainPut noBarrier + ratio/expiry + ASK/BID BME con sello temporal y tamaños + broker con permisos/tarifa + FX/liquidación` simultáneamente. `NO_EXECUTABLE_QUOTE_CONFIRMED` hasta entonces; una hoja informativa de emisor no sustituye un ASK transable. Prohibido backtest de V8 con primas modelizadas/retrospectivas, duplicar motor, cambiar `LEGACY`, inventar trading real. Resultado V8 72/83 es recall por episodio y NO probabilidad de alerta rentable; el número de primas y falsas alertas no está auditado. **Siguiente trabajo sólo si source+broker permiten demostrar una serie vigente y efectivamente comprable**, preferiblemente con datos longitudinales futuros as-of congelados.


### 2026-11-05 — M4497: primer PUT BME con mismo ISIN + ficha de precios, pero ASK ejecutable no confirmado

- **Auditoría nueva de UNA SOLA SERIE** `docs/VANILLA_WARRANT_SINGLE_ISIN_MICROSTRUCTURE_GATE_2026-11-05.md`. Estado `SAME_ISIN_BME_ADMITTED_THIRD_PARTY_QUOTE_NO_EXECUTABLE_ASK`. **PUT ordinaria no turbo** Société Générale Effekten GmbH `DE000FG0D9A8`, código SIBE `M4497`, strike IBX35 **20.000**, vencimiento **2026-12-18**, europeo, EUR. **Admisión real BME 19-06-2026** en documento oficial `sgeg60warrants-em18jun26.pdf`; circular BME más parte diario identifica ratio **0,001 IBEX por warrant = paridad 1000:1**. **ISIN en 3 documentos coherentes** (BME aviso/partes, Bolsamanía ficha de valor, tabla de terceros), más firme que fichas de otros warrants o mezcla de mercados.
- **Precios observados PERO NO ejecución actual:** Bolsamanía ficha individual histórica **26-08-2026** `Venta=0,66 EUR, Compra=0,65 EUR`, volumen 100k por lado, última transacción `13:32 26/08/26`; tabla de la misma fuente con página `05-11-2026 actualización 17:46` `M4497: Venta=0,79, Compra=0,78, Precio=0,74 EUR`, **sin hora ni profundidad propia del instrumento en esa tabla**, valores de otras páginas/caches varían. Web oficial BME ofrece precios diferidos 15 min pero consulta textual responde `Information not available at this moment`; servicio oficial **BME WRR N2** sí existe para profundidad warrants (5 niveles), pero no hay acceso a sus datos en las herramientas. **No declarar bid/ask ejecutable de hoy** ni mezclar cotizaciones de fechas distintas; emisor KID/términos finales de esta serie todavía **NO_VERIFIED**.
- **Análisis de capital cerrado, no creamos dinero:** índice IBEX referencia 05-11-2026 17:23 **S0=19.455,70** (no sincronizado con quote), ejemplo **C=13.000 EUR** 100% índice IBEX (NO cartera real ni EUNL master); si se supusiese comprar a `0,79 EUR/warrant` de columna `Venta` de terceros, `N=floor(13000/(S0×0,001+0,79))=642`, prima `507,18 EUR = 3,90%` del capital **pagada vendiendo parte de exposición de IBEX** (implica impuestos/cánones reales no incluidos), exposición restante `12492,82 EUR` y nominal de puts `12490,56 EUR`. Si se mantiene hasta 18-dic, sin costes ni fallos, para índice invariable, −5%, −10%, −20% el patrimonio protegido queda aprox **12.842 EUR (pérdida 158 EUR/1,21% en 43 días)**, pues `642×(20k−S0)×0,001 = 349,44` valor intrínseco y **157,74** coste temporal. Esto es SOLO identidad de payoff a vencimiento de PUT bien dimensionada, **NO precio negociable y no debe presentarse como cartera del usuario**. Renovar el seguro consume riqueza repetidamente; si la put no se ejercita o hay riesgo de crédito/índice distinto/FX/dividendos, la protección de la tabla no se da. No sumar TER doble ni atribuir fondos externos implícitos.
- **Ruta de producto aún bloqueada**: necesitamos un único `ISIN+KID+admisión+tipo PUT sin barrera+bid/ask book BME y hora/tamaño+broker con permiso real+costes/fecha de liquidación`; 0,79 de tabla terceros no es ASK verificable. Bankinter publica categoría de warrants y coste desde `4,50 EUR/orden` hasta 3k más canon BME; MyInvestor acceso no verificado, **no presumir cuenta del usuario**. **Sin jobs, códigos, compra, replay, V12 ni cambios a LEGACY**. Los datos históricos V8 consumidos no prueban rentabilidad de timing de seguros, tasa 72/83 mide recall no precisión de alertas. Si no hay BME WRR N2/quotes broker accesibles, **STOP sin encadenar ISINs** y priorizar investigaciones económicas que no exijan derivados opacos.


### 2026-11-05 — defensivos existentes: auditoría macro de duración vs cash, sin PUT ni nueva política

- **Continuación tras warrants sin ASK verificable:** `docs/DEFENSIVE_SLEEVE_MACRO_REGIME_FEASIBILITY_GATE_2026-11-05.md`, estado `DEFENSIVE_SLEEVE_SOURCES_PASS_MACRO_TIMING_NO_GO_PREVALIDATION`. *No repetir búsqueda de ISINs ni derivados*. Revisión de `src/investment/decision/assetUniverse.ts` **de HEAD real**: ya están `EUNA` agg bonds, `EUN6` euro gov 0–1yr, `XEON/DBX0AN` mismo ISIN monetario, `IBCI` inflación linked, `SGLD` ETC de oro, etc. **Todos pueden llevar `defensive:true`, pero tienen riesgos incompatibles y NO son intercambiables**, no afirmar que el booleano por sí mismo provoque un fallo de producción sin inspeccionar sus consumidores; no crear catálogo paralelo.
- Datos gestoras 2026: `EUNA IE00BDBRDM35` bonos globales cubiertos EUR duración efectiva **5,99** TER 0,10%; `EUN6 IE00B3FH7618` deuda euro 0–1 años duración **~0,52** TER 0,07%, **distribución** (no utilizar precios raw sin dividendos/cash tax); `IBCI IE00B0M62X26` linkers duración **~7,06**, TER 0,09% (**pueden bajar por subida de tipos reales pese a inflación elevada**); `XEON LU0290358497` €STR+8,5pb índice desde **30-11-2023**, TER 0,10%, sintético swap, **NO equivalente contable al cash BCE del replay**, ni mismo benchmark pre 2023; `SGLD IE00B579F325` oro físico **ETC deuda con garantía, NO UCITS**, TER 0,12%, riesgo divisa EUR/USD.
- **Fuente independiente BCE y BIS**: correlación renta variable / bonos cambia por choque **inflacionario** vs **crecimiento/deflación**; bonos largos no son refugio seguro 2022, ni cash sustituye duración en todo entorno. Eurostat HICP flash al final del mes referido, definitivo después, puede revisar: dato `periodEnd` **no** es `informationDate`, precisar timestamp y vintage primera publicación. Los bonos suelen anticipar la inflación antes de conocer IPC y publicar un nivel >2% no constituye sorpresa predictiva. No seleccionar política a posteriori con 2022 ni retunear V8/V9/V10/V11.
- **Magnitud económica simétrica** (sólo duración, no retornos de mercado): shock paralelo `+100pb` en yields, `ΔP/P≈−D×0,01`. Sobre *sleeve HIPOTÉTICA* **30% ×13k =3900EUR**, EUNA `−5,99%` precio vs EUN6 `−0,52%`, margen de **~213,33 EUR / 1,64% patrimonio** si ya se había elegido duración corta. **Shock inverso −100pb revierte el signo**: en lugar de ventaja se sacrificarían ≈213EUR si hubiéramos evitado duración larga. Una venta+compra de sleeve 3900EUR a 0,12% MyInvestor por orden ≈**9,36 EUR**, vuelta ≈18,72EUR, antes spread, cánones, impuestos; peso 30% NO es propuesta ni threshold fijado. Cifras no validan alpha ni protección universal. `LEGACY` intacto.
- **Decisión**: hay **instrumentos/estructura de riesgo real y económica material**, pero **no existe señal ex-ante validada de qué shock tocará mañana, ni alfa neta**. La línea queda PAPER_ONLY: precisar serie macro de publicaciones originales/timestamps y evento de surprise PIT, then design one falsifiable policy beforehand if warranted, bench multiíndice con igual cash/flujo, NEXT_OPEN, evitación fiscales y muestra fresh. No código, motor, pantalla, producto ni job nuevo.


### 2026-11-06 — macro PIT: Eurostat primer publicado, SPF con fechas y curvas BCE disponibles

- **Hallazgo nuevo verificable**: fuente macro causal **SÍ existe** en archivos públicos oficiales, informe `docs/MACRO_FIRST_RELEASE_PIT_SOURCE_GATE_2026-11-06.md`. Estado `MACRO_FIRST_RELEASE_SOURCES_FOUND_PIT_CONTRACT_POSSIBLE_PREDICTIVE_EDGE_UNPROVEN`; **PASS_DOCUMENTARY_PIT_SOURCES**, **NOT_TESTED_END_TO_END_INGESTION**, **NO_GO_TRADING_POLICY**. No transformar puerta documental en señal ni introducir motor/replay. EUNL no es «master».
- Eurostat `prc_hicp_fpd`: HICP **como se publicó por primera vez** desde 1996 en clasificación previa y desde 2024 en ECOICOP2 (ver metadatos/taxonomía). **No confundir HICP completo a mitad del mes siguiente con FLASH de fin de mes**, ni período de referencia con fecha de difusión. Aunque Eurostat API genérica no tiene vintage/versiones históricas, el dataset especial de primer publicado sí conserva dato original: **excepción documentada** enero-2026 primer dato publicado 25-02 corregido 03-03 por fallo técnico; preservar hash/vintage original y corrección.
- BCE `SPF` previsiones trimestrales inflación/PIB/desempleo desde 1999, archivo de rondas con **releaseDate pública**. Evidencia sin lookahead de **mismo objetivo 2023**: 2022Q2 **15-04-2022** IPC previsto **2,4%**, PIB **2,3%**; 2022Q3 **22-07-2022** IPC **3,6%**, PIB **1,5%**; 2022Q4 **28-10-2022** IPC **5,8%**, PIB **0,1%**. Cuadro **consumido** sólo diagnóstico causal: inflación futura esperada ↑ mientras crecimiento esperado ↓, **NO permite inferir por sí solo si bonos largos subirán o bajarán**. No atribuir al BCE expectativas de SPF antes de fecha de publicación ni usar fecha de encuesta como primera disponibilidad. Ejemplo actual SPF 2026Q4 publicado 30-10-2026: IPC 2027 **2,6%** (revisión +0,4), PIB 2027 **1,3%** (revisión +0,1), sin traducir a compra/venta.
- BCE `YC` curva diaria soberana euro AAA, desde **2004-09-06**; serie ejemplo `YC.B.U2.EUR.4F.G_N_A.SV_C_YM.SR_10Y`, cotización **estadísticamente estimada** y difundida en días TARGET **NO** ASK/BID de ETF ni performance EUNA. Permite contraste de lo que el mercado ya había reflejado, no prueba causal de sorpresa comercial.
- **Contrato obligatorio para cualquier futura ingesta research integrada**: `observationPeriod` vs `forecastTargetPeriod` vs `originalReleaseDate`/timestamp y `releaseVintage`, `sourceURL`, `contentHash`, `sourceRole` y revisión; mantener procedencias `REAL|STATIC_REFERENCE|SYNTHETIC` **sin inventar cuarta procedencia**. `SPF` después de difusión, si hora ausente siguiente sesión conservadora `NEXT_OPEN`; versiones corregidas se bloquean sin origen identificable. `EUN6` distribución/dividendos, `XEON` cambio de benchmark 2023, `IBCI` duración alta y `SGLD` ETC ya conocidos.
- **Próxima evidencia realmente necesaria antes de escribir política**: probar extracción/parsing de una muestra **pequeña** de `prc_hicp_fpd`/SPF/YC con claves y releases, sin replay, y contrastar capacidad predictiva **incremental más allá de curva YC conocida** con hipótesis congelada y muestra fresh. Si no existe, STOP; no crear más motor/strategies, pesos, thresholds de V8–V11 ni seleccionar refugio por un 2022 ya observado. `LEGACY` productivo intacto.


### 2026-11-06 — preflight de ingesta macro PIT integrado, unidad PASS; HTTP REAL pendiente

- **Trabajo técnico efectivo en `main`**, no sólo documentación: `scripts/macroFirstReleasePitPreflightV1.mjs`, guard local `tests/macroFirstReleasePitPreflightV1.unit.mjs`. Se ejecutó **Node 22.16** sobre los ficheros de trabajo con `MACRO_FIRST_RELEASE_PIT_PREFLIGHT_V1_UNIT_PASS` (pruebas **fixture simuladas**, NO conectividad), y se incorporó el mismo contenido a GitHub. `node tests/macroFirstReleasePitPreflightV1.unit.mjs` ejecuta guard rápido; `node scripts/macroFirstReleasePitPreflightV1.mjs` efectúa SOLO preflight con fetch oficiales y captura local immutable por SHA-256 en `.runtime/macro-first-release-pit-v1`; no se ha ejecutado este segundo comando en un backend con red, ni hay job en Centro de validación.
- **3 contratos sin datos inventados**: (1) Eurostat `prc_hicp_fpd`, JSON-stat2 2026-09, **EA21** (no EA20 desde entrada Bulgaria 2026), `M`, `RCH_A`, `Final`, `Total`, valor **3,8%** y fecha oficial de difusión **16-10-2026**, primera decisión conservadora **19-10-2026**; distinguir FLASH **02-10-2026** de dato FINAL 16-10. (2) BCE SPF 2022Q3 nota publicada **22-07-2022** con inflación 2023 **3,6%**, PIB 2023 **1,5%**, primera decisión 25-07 (NO fecha encuesta). (3) curva BCE YC 10Y AAA modelo Svensson 22-07-2022, siguiente sesión 25-07, NO cotización ni dato disponible antes del cierre. Fuentes y cautelas en `docs/MACRO_FIRST_RELEASE_PIT_SOURCE_GATE_2026-11-06.md`.
- **Pruebas de calidad**: dimensiones y series, JSON-stat2/CSV/HTML, rechazos por geo errónea, dato revisado/inesperado, ausencia de release, date lookahead, valores no finitos, error HTTP, sin fallback. Para evitar contaminación de resultados, cualquier `fetchImpl` inyectado para fixtures produce `PASS_FIXTURE_ONLY` / `SYNTHETIC` y **no puede persistir**. Sólo descargas del `fetch` nativo a fuentes oficiales con todos los guards superados devolverán `PASS_SOURCE_PARSER_ONLY`/`REAL`. No usar feed sintético en investigación real.
- **Limitación explicitada:** URLs API de Eurostat y BCE **no fueron accesibles desde este entorno**, por lo que `NOT_TESTED_END_TO_END_INGESTION` **sigue vigente**. No declarar datos LIVE descargados, no abrir outcome/holdout, no retornar recomendación, no incorporar una estrategia de «macro rotation» ni V12, no cambiar defaults `LEGACY`, no crear job nuevo ni GitHub Actions. Próxima puerta: ejecutar únicamente preflight en runtime de la app con conectividad; si FAIL, corregir contrato de fuente sin tocar cartera ni activar nuevos tests largos. La muestra 2022/2026 seleccionada está consumida para promoción.

- **2026-11-06 · Resultado real de intentar arrancar preflight desde runtime aislado sin red:** `MACRO_FIRST_RELEASE_PIT_PREFLIGHT_V1_RESULT {status:"BLOCKED",reason:"fetch failed",productionAuthority:false}`; código de salida **1**, sin guardar datos ni abrir retornos. **No es un fallo de lógica de mercado ni resultado económico:** no hay acceso HTTP a Eurostat/ECB desde este entorno. Mantener `NOT_TESTED_END_TO_END_INGESTION`, `LEGACY` sin cambios. Queda pendiente una única ejecución **del preflight corto** en backend con conectividad; no lanzar job largo, replay, GitHub Actions ni fingir PASS_REAL.

### 2026-11-07 — Rupturas precio-volumen como hipótesis futura, no estrategia productiva

- Petición del usuario: investigar más adelante la compra tras ruptura alcista con volumen muy elevado y la salida tras ruptura bajista con gran volumen, posiblemente asociadas a Darvas, O'Neil/CAN SLIM o Dan Zanger. **Registrada en el ledger ya existente**: docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md; no abrir otro job ni crear motor/pantalla.
- Investigación documental: O'Neil Global Advisors, 2022, ~197.000 eventos EE. UU. 1995–2021; rupturas con volumen >=2,5 veces media de 50 sesiones lograron alfa ~2,79% y ~56,86% eventos positivos a 63 sesiones; cifras retrospectivas **no netas ni política ejecutable**. Lee & Swaminathan (2000) apoya contenido informativo de volumen/momentum, no rentabilidad garantizada.
- Guard conceptual: OHLCV REAL no identifica comprador institucional ni distingue volumen comprado/vendido por persona; usar proxies explícitos y calidad predictiva incremental (controles de momentum/slope/52-week high). Para economía, requerir universo PIT/delistings, cierre→NEXT_OPEN, costes/impuestos/cash, frozen policy y fresh/blind OOS, integrados en CORE_ARCHITECTURE_V1.
- Estado BREAKOUT_VOLUME_INSTITUTIONAL_PROXY_RESEARCH_CANDIDATE / NO_BACKTEST_EXECUTED / NO_ECONOMIC_PROMOTION. LEGACY y job CURRENT intactos; no nuevos cambios de código.

### 2026-11-07 — Prioridad decisión-first: auditadas las 1.024 señales del FULL sin pedir nuevos datos

- **CAMBIO DE PRIORIDAD:** la comprobación de ingesta macro PIT Eurostat/BCE no demuestra por sí misma una ventaja económica y pasa a `DEFERRED_SUPPORTING_DATA_CHECK`; no añadir fuentes/indicadores/modelos como prioridad. El siguiente trabajo está en la **cadena de selección y asignación existente**, sin alterar `LEGACY`, F6/F7 ni el Centro de validación.
- **Auditoría H1 REALIZADA sobre datos ya guardados, sin ejecutar replays:** recuperado `replay-results/validation-runs/latest-chatgpt-full.json` por blob `5cdb13dbf4bf83fc4b92a6045f361ae5474c4050`. Contrariamente al anterior resumen abreviado de 34 señales, **el FULL SÍ conserva 1.024 señales y sus razones** de 48 fechas (2019–2022, muestra CONSUMED): `AVOID=861`, de ellas `WAIT=532` y `ENTRY_READY=211` + `ENTRY_STRONG=118` **sin compra financiada**. Son 329 señales con timing favorable observadas en 33 fechas, NO 329 operaciones ni retornos perdidos demostrados. `BUY=8, ADD=7, EXIT=5, REDUCE=1`; 18 operaciones ejecutadas.
- **Límite de inferencia:** el rastro genérico de 329 no distingue si cada activo fue eliminado en `PortfolioCandidateGate` (maxSelected=12/per-bucket), `CurrentOpportunityAlertEngine`, `PortfolioDecisionEngine` (cash, slots, caps, starter/build, mínimo de orden) o ejecución. Con el máximo 12 del código actual hay una cota condicional de 75 candidatos que superarían cupo sobre 9 fechas; verificar versión histórica antes de asignar causalidad. El cash escaso previo y el gap de patrimonio `-2.793,21 EUR vs core` siguen siendo descriptivos, no causas atribuidas.
- **Caso importante 2020-04-01:** transferencia propuesta `FUND_VANGUARD_GLOBAL EXIT` (~9.283 EUR) hacia `EUNL BUY` (~9.423 EUR) y REDUCE Adidas, **todas sin ejecución** por bloqueo atómico de challenger no ejecutable. No sumar los dos lados como capital. El mensaje antiguo llamó EUNL «core sano» aunque su traza tenía consenso −5 y tendencia bajista; el selector actual permite sustituir por el menos débil si no hay sano. Es un riesgo de explicabilidad histórica, no un FAIL económico demostrado.
- **Próxima puerta única:** localizar en resultados guardados la procedencia de los 329 `READY/STRONG` no financiados **por etapa**; tratar ausencia de campo como `UNKNOWN`, sin rellenar retrospectivamente. Si falta trazabilidad imprescindible, estudiar una traza **opt-in** en el flujo existente con guards y TypeScript, sin tocar algoritmos/sellos o crear jobs/pantallas/replays; no repetir backtest largo. No aplicar threshold tuning ni OOS usando 2019–2022. El informe completo de conteos, evidencia SHA y caveats está en `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md` (§2026-11-07 auditoría H1).
- **No hay código productivo modificado** por esta auditoría; no se han ejecutado guards ni TypeScript porque sólo se actualizaron documentos. GitHub `main` sigue canónico, Railway excluido, trabajos largos sólo backend local cuando exista una prueba económica previamente justificada.

### 2026-11-07 — H1 reach: trazabilidad por etapa integrada (opt-in) y diagnóstico histórico refinado

- **Fuente REAL archivada sin replays:** `replay-results/validation-runs/latest-chatgpt-full.json` (blob `5cdb13dbf4bf83fc4b92a6045f361ae5474c4050`). Las 329 `AVOID` con timing READY/STRONG corresponden a **51 activos × 33 fechas**, no a 329 operaciones. **302/329** se dieron en **30/33 fechas** con `cash/equity ≤5%`, y en **28/33 fechas** no se ejecutó ninguna `BUY/ADD`. En esas fechas la trayectoria muestra **3 a 7 posiciones** con valor positivo. El 5% es corte DESCRIPTIVO, no umbral futuro ni prueba de cash libre. La muestra 2019–2022 permanece CONSUMED.
- **Hallazgo de arquitectura:** la `scan.selected` limitada a 12 en el replay es distinta de la lista de oportunidades: `CurrentOpportunityAlertEngine.evaluate` recalcula elegibles con `PortfolioCandidateGate.apply(..., 1000)` y usa `entries` completas; por eso «no está en Top-12» NO implica necesariamente que el allocator no haya considerado ese activo. No corregir retuneando ni declarar un bug económico hasta medir efectos. Rectifica la antigua conjetura sobre 75 exclusiones atribuibles al cupo de 12.
- **Código nuevo, decisión económica intacta:** `PortfolioDecisionEngine.evaluate` expone únicamente con `researchReachTrace: true` el conjunto de oportunidades, shortlist real de asignación y motivos reales de no financiación (no deployable, plazas, cupos, min order, categoría, falta de valoración, etc.). `DynamicHistoricalReplayEngine.run` acepta `researchDecisionReachTrace: true` (solo `CUSTODIA_ENGINE`) y anota `researchDecisionReach` en los `AVOID` sin cambiar `NEXT_OPEN`, órdenes, cash, fiscalidad ni `LEGACY`. Flag apagado por defecto, ningún nuevo motor/job/pantalla y sin series nuevas. Test de paridad opt-in/off en `tests/currentCapitalAllocation.unit.ts` y `tests/dynamicHistoricalReplay.unit.ts` añadido.
- **Estado de validación:** código/guardas añadidos directamente en `main`, pero **no se han ejecutado aún `tsx`/TypeScript ni tests de runtime** por no disponer desde este chat de checkout/backend operativo con dependencias; no declarar `PASS`. No usar GitHub Actions para backtests. Para desbloquear sólo se requieren pruebas rápidas existentes: `npx tsx tests/currentCapitalAllocation.unit.ts`, `npx tsx tests/dynamicHistoricalReplay.unit.ts`, `npx tsx tests/coreArchitectureV1.unit.ts`, `npx tsc --noEmit`, con paro al primer FAIL. No iniciar ningún replay largo para inspeccionar una muestra consumida.
- **Siguiente pregunta económica:** ¿en qué fracción del capital total las oportunidades presentes pueden sustituir causalmente la asignación existente y con qué beneficio/riesgo NETO frente a mantenerla? No construir estrategia nueva sin información adicional validada. Macro PIT queda como soporte diferido y futuras rupturas precio-volumen en backlog.
- **Detalle metodológico y resultados:** `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md` sección `2026-11-07 — H1 continuación`.

### 2026-11-07 — UX de pruebas: reactivado «Producto · cierre rápido» como único CURRENT

- **Cómo ejecutar sin consola:** sincronizar AI Studio/backend local al HEAD de `main` y entrar en **Centro de validación > Producto · cierre rápido > Ejecutar**. Si aparece estado PASSED anterior, **volver a pulsar Ejecutar** para validar este nuevo HEAD; la fecha de ejecución debe actualizarse. Si hay FAIL, compartir el texto del primer guard fallido; **no ejecutar otro job** ni lanzar replay largo.
- **Reutilización**, no nuevo motor ni pantalla: el job existente `product-surface-closure-v1` estaba archivado y se ha reactivado como `CURRENT` para una comprobación rápida de regresión. Añadidos delante los guards `tests/currentCapitalAllocation.unit.ts`, `tests/dynamicHistoricalReplay.unit.ts`, `tests/coreArchitectureV1.unit.ts` y `tests/researchValidationRuntime.unit.ts`; mantiene sus guards productivos previos y `npm run lint` / `tsc --noEmit` al final. El backend ejecuta secuencialmente y se detiene en el primer FAIL. Los tests de replay usan series de unidad del repositorio; no abren muestras históricas REALES, no invocan Yahoo y no escriben `replay-results`.
- Para conservar **un único CURRENT** en el Centro, `static-ucits-factor-economic-diagnostic-r1` pasa de `CURRENT` a `PARKED` sin borrar datos, scripts ni resultados; investigación de nuevos datos no es prioridad. `tests/researchValidationRuntime.unit.ts` protege la visibilidad y la presencia de los guards sin reabrir jobs consumidos.
- **Status:** código GitHub preparado y revisión estática de contrato/visibilidad correcta. **NO ejecutado** desde este chat en el backend con dependencias: hasta ver PASSED del nuevo run, no declarar validado TypeScript ni las pruebas, y NO iniciar tests largos. Producción LEGACY y política económica intactas.

### 2026-11-07 — reparación del guard 1006 de cierre rápido (preflight asíncrono)

- Reporte del backend de app tras sincronizar HEAD `4e772fc`: **PASS** en guard de asignación/traza opt-in (40/35 invariantes reportadas), paridad del replay, arquitectura core y runtime del Centro. `Producto · cierre rápido` se detuvo en `tests/productSurfaceClosureV1.unit.ts`, **caso 1006**, antes de llegar al guard de seguridad y TypeScript.
- Causa comprobada en `main`: el guard 1006 buscaba el texto antiguo `const missing = prerequisiteError(job);`, pero `server/researchValidationRoutes.ts` ejecuta ya `const missing = await asyncPrerequisiteError(job);` dentro del POST `/jobs/:id/run`, responde HTTP 412 + `return` si falta un prerequisito y sólo después llama `void runJob(job);`. **FALSO FAIL del contrato estático**; no implica fallo del preflight funcional.
- Reparación mínima **sólo de guard**: `tests/productSurfaceClosureV1.unit.ts` caso 1006 ahora delimita el handler POST y comprueba orden real `await asyncPrerequisiteError(job) -> if(missing) -> HTTP 412 + return -> runJob`, conservando requisito `QUALITY_FF_DURABLE_GITHUB_TOKEN_REQUIRED`. Sin cambios en motor, políticas, endpoints, datos, fiscalidad, replays, `LEGACY` ni UI. Contrastada presencia y orden de tokens con lectura GitHub de `main`; **todavía no se ha ejecutado el guard corregido** en el backend.
- **Siguiente acción única:** sincronizar la app al HEAD posterior a esta corrección y pulsar solamente **Centro de validación > Producto · cierre rápido > Ejecutar** una vez. Si PASSED, se completa la validación rápida pendiente (incluido TypeScript). Si FAILED, reparar primer fallo real; no iniciar ninguna investigación ni replay largo. La muestra histórica 2019–2022 sigue CONSUMED.

### 2026-11-07 — reparación del guard 1008: evidencia JSON local protegida en AI Studio

- El usuario ejecutó `Producto · cierre rápido` tras reparar 1006: **PASS** en asignación/traza opt-in, paridad replay, arquitectura core, runtime del Centro, y guard de superficie **1001–1007**. **FAILED 1008**: `tests/productSurfaceClosureV1.unit.ts` tenía un `assert.doesNotMatch(validationCenter, /new Blob|createObjectURL|downloadResultJson/)` global que rechazaba el descargador JSON local y el checkpoint Kronos.
- **No se debe eliminar el Blob**: `PROJECT_STATE.md` de 2026-10-04 ya documenta un problema real con el `href` directo a `/api/alerts/research-validation/jobs/:id/result.json`: la pasarela de AI Studio devolvía HTML de autenticación con extensión `.json`. La corrección establecida `downloadJobEvidence(job)` serializa `job.result` **ya parseado** a `Blob(application/json)` y lo descarga localmente. Kronos también usa Blob con verificación independiente de respuesta. El endpoint HTTP del servidor existe y puede ser útil a otros consumidores, pero **no es** el mecanismo correcto del botón bajo AI Studio.
- **Reparado exclusivamente guard 1008**: ahora comprueba la función real `downloadJobEvidence`, `job.result`, `JSON.stringify(payload, null, 2)`, `Blob` JSON, URL local y asociación al botón `Evidencia JSON`, y prohíbe la navegación directa obsoleta para ese botón. Sin cambios UI, backend, ejecución o estrategia.
- **Revisión estática preventiva del resto de comprobaciones 1009–1034** contra las fuentes exactas de GitHub `main`: se consultaron 19 archivos y las expresiones/relaciones de código se comprobaron; el orden de `jsonDownload.ts` satisface la condición exacta del guard 1010 (`anchor.click()` antes de `window.setTimeout` y `lastIndexOf('URL.revokeObjectURL(url)')` posterior). Esta inspección NO sustituye ejecutar el test `tsx` ni TypeScript en el backend.
- **Siguiente y único paso de usuario:** sincronizar AI Studio al nuevo HEAD y pulsar **sólo** `Centro de validación -> Producto · cierre rápido -> Ejecutar`. No ejecutar replays, TimesFM, Kronos ni jobs cerrados. Ante `FAILED`, revisar el primer guard real. No se altera LEGACY; 2019–2022 permanece CONSUMED.

### 2026-11-07 — cierre rápido: TypeScript TS2322 de reach corregido; lint primero

- **Log real del usuario del 07-11-2026:** `Producto · cierre rápido` en HEAD `f12d0c8e7db217902ed4479bbff3d7903fa6aea2`: **PASS** en `currentCapitalAllocation` (40 invariantes mostradas), replay/paridad, `coreArchitectureV1`, `researchValidationRuntime`, `productSurfaceClosureV1` (34/34), seguridad privada, decisión única (20/20), ejecución (29/29), cartera (24/24), salud (27/27), broker (7/7), fiscalidad (7/7). **FALLÓ exclusivamente `npm run lint` / `tsc --noEmit`**: `src/investment/decision/dynamicHistoricalReplayCore.ts(1406,11) TS2322` en `researchDecisionReach.gateStatus`, inferido `string` frente a unión exigida `'ELIGIBLE' | 'REJECTED' | 'UNKNOWN'`. No se ejecutó cálculo largo ni se alteró `LEGACY`.
- **Corrección técnica mínima:** `const gateStatus: NonNullable<DynamicReplaySignal['researchDecisionReach']>['gateStatus'] = gateEntry?.status ?? 'UNKNOWN';`. Este es un tipo explícito, no cambia valores, ranking, cash, ejecución ni fiscalidad. Se mantuvo `researchDecisionReachTrace` opt-in. Se conserva el resultado de guards ya recibidos sin volver a declararlos fallidos.
- **Evitar reejecuciones innecesarias:** `product-surface-closure-v1` del `ResearchValidationCenter` ejecuta ahora `TypeScript` **como primer guard**, y sólo si pasa continúa con las mismas pruebas unitarias existentes. Ningún otro job, pantalla, fuente o motor añadido. Mantiene un único `CURRENT` y el job de ETFs aparcado.
- **Estado honesto:** TypeScript **todavía no se ha vuelto a ejecutar en el backend tras este cambio**. Sólo cuando el usuario sincronice el HEAD posterior y el cierre rápido marque `PASSED` se podrá cerrar la validación técnica y proseguir el análisis de reach económico, sin abrir la muestra 2019–2022 CONSUMED para tuning.

### 2026-11-07 — cierre técnico PASS y corrección causal del diagnóstico reach

- **Recibido log completo del backend** para `Producto · cierre rápido` después del HEAD `f29b14f89a75c1dd5c3b5724df8abf0ee6d48a38`: **TypeScript `tsc --noEmit` PASS**, guard de asignación/reach opt-in PASS (40 invariantes mostradas), paridad replay PASS, `coreArchitectureV1.unit` PASS, `researchValidationRuntime.unit` PASS, guard superficie **34/34 PASS**, seguridad privada PASS, decisión productiva 20/20 PASS, plan 29/29 PASS, cartera 24/24 PASS, salud 27/27 PASS, broker 7/7 PASS, fiscalidad 7/7 PASS. **Todas las 13 etapas que ejecuta el cierre rápido finalizaron sin error**; el archivo copiado no incluye una cabecera `PASSED` del estado UI, pero el runner marca `PASSED` cuando todas las etapas salen en cero. No es necesario repetir este cierre técnico por la investigación H1. El tipo TS2322 y los falsos FAIL 1006/1008 quedaron resueltos en el backend probado.
- **Diagnóstico as-of causal del FULL ya almacenado, SIN nuevo replay**: de 329 `AVOID` con `ENTRY_READY/STRONG` (51 activos, 33 fechas), **301 señales** corresponden a **29 fechas** donde `cash/equity ≤5%` usando **última valoración `path.date <= signalDate`**. Corrección de la cifra anterior **302/329 y 30/33**, que equivocadamente permitía tomar el siguiente día bursátil para 10 fechas sin snapshot exacto. Diferencia de un caso, 2019-06-01. No repetir la versión no causal ni convertir ese 5% en umbral productivo; los snapshots son as-of aproximados, no campo `targetCashEur` exacto. En las 33 fechas había de **3 a 7 posiciones**; **28/33 fechas** sin BUY/ADD ejecutados (298 señales). **313/329** señales corresponden a 40 activos repetidos ≥3 veces y los top-10 acumulan 120; no son decisiones independientes. Toda la muestra 2019–2022 permanece **CONSUMED**.
- **Frontera honesta:** aunque las 329 tienen `consensusScore >0`, el export 2026-09-11 no contiene gate/shortlist/cash target/futura evolución de activos no mantenidos. **No atribuir aún a «falta de efectivo» causalidad exacta ni rentabilidad hipotética**. La traza opt-in incorporada y validada permite separar las etapas en una ejecución **fresh/prospectiva y causal** del replay de siempre, conservando LEGACY. No ejecutar estudio nuevo ni reinterpretar muestras consumidas para ajustar o promover thresholds. El siguiente análisis económicamente serio requiere alcance por etapa y comparación neta con los mismos flujos, riesgos, costes, impuestos y exposición del incumbent. No se ha modificado la política.
- Informe detallado: `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md`, sección `2026-11-07 — H1 cierre técnico validado y corrección causal de cash as-of`.

### 2026-11-07 — H2 capital inmovilizado: competencia challenger/incumbent con plazas libres (shadow)

- **Innovación de investigación, distinta de repetir ranking/TimesFM/Forward Risk:** `PortfolioDecisionEngine` en HEAD actual sólo admite rotación competitiva cuando `availablePortfolioSlots === 0`, aunque un portfolio con plazas libres y `baseDeployableToAssetsEur` inferior al mínimo de orden no puede financiar nuevas oportunidades. En el FULL archivado había 3–7 posiciones por fecha con 329 AVOID READY/STRONG, pero no es válido atribuir todas a esta causa sin la traza de la versión original. La unidad relevante para estudiar movilidad del patrimonio es `(incumbent, challenger, fecha)`, no el número bruto de señales.
- **Instrumentación research-only opt-in** dentro de la arquitectura productiva **existente**, sin motor/job/pantalla nuevos: `PortfolioDecisionEngine.researchReachTrace.capitalMobilityShadow` sólo se genera cuando quedan plazas libres pero el efectivo desplegable no alcanza el mínimo de operación, hay inversión y oportunidades aceptadas, no hay valoraciones faltantes ni estrés sistémico. Registra parejas de candidatos y posiciones `HOLD/WATCH`: momentum relativo 20/60/120, volatilidad relativa, categoría/ISIN, correlación de hasta 60 retornos de cierre en fechas comunes disponibles `<= asOfDate`, comisión de broker estimada de venta+compra y procedencias. El dato de correlación es PRICE-ONLY, no total return ajustado. La salida distingue conteo total de candidatas y candidatas mostradas, y lleva `recommendation=NONE_RESEARCH_ONLY`.
- **Sin rentabilidad neta inventada:** `UserPortfolioState.holdings` no lleva base fiscal de adquisición, costes por lote, FX ni spread. La salida pone `taxAssessment=NOT_ESTIMABLE_FROM_PORTFOLIO_STATE`; nunca justificar venta porque el momentum del nuevo es mayor. Sin cambio de `LEGACY`, órdenes, `NEXT_OPEN`, cash, costes operativos o cantidad de posiciones. `DynamicHistoricalReplayEngine` añade estas comparaciones a `AVOID.researchDecisionReach` exclusivamente bajo la bandera `researchDecisionReachTrace` ya existente.
- **Una prueba puntual**, no otro plan de backtests: añadido caso 951a al `tests/currentCapitalAllocation.unit.ts` existente que comprueba que con 11 plazas libres y sin efectivo el shadow encuentra el par pero no genera orden, dinero ni impuestos y que el plan real OFF/ON coincide. Se arregló el denominador fijo obsoleto del contador impreso por el test. **Test y TypeScript del H2 NO ejecutados** desde este chat: no declarar PASS. El cierre técnico H1 sí pasó íntegro en backend del usuario. No pedir reejecutar los backtests históricos consumidos.
- **Marco de investigación H2:** comparar mejora relativa *contra la posición que tendría que salir*, no contra cash, e incluir riesgo/solapamiento y región sin operar por costes/impuestos. Referencias: George-Hwang (52-week high, JF 2004), Moskowitz-Ooi-Pedersen (momentum temporal, JFE 2012), Daniel-Moskowitz (momentum crashes, JFE 2016), Fischer/Gallmeyer (fricciones/impuestos, JFE 2016), Moehle/Kochenderfer/Boyd/Ang (portfolio fiscal por lotes, JOTA 2021). Literatura apoya estudiar la hipótesis, no predice retornos de nuestra app. Siguiente paso económico exige datos FRESH/OOS y trazas causales; política `LEGACY` inmutable hasta confirmación. Protocolo detallado: `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md`, sección H2.

### 2026-11-07 — H2 resultados de pares comparados en evidencia histórica consumida

- Relectura del FULL archivado por Git blob SHA `5cdb13dbf4bf83fc4b92a6045f361ae5474c4050`, con cartera valorada causalmente usando último `path.date <= signalDate`. Entre **329** `AVOID+READY/STRONG`, en **138/329** (15 fechas) había un holding `HOLD/WATCH` con `consensusScore <=0`. En **101/329** el challenger tenía `trendSlope20AnnualizedPct` superior a alguno de esos holdings. En **98/329** la pendiente 20 **y** 60 superaba a la misma posición débil: 14 fechas, 37 activos; con aceleración comparativa superior restan 54 observaciones. **No son 98 oportunidades económicas probadas**, ni grupos independientes, ni permiso para vender. Las ventanas 2019–2022 permanecen CONSUMED y cualquier regla extraída de ellas necesitará freeze + holdout fresh independiente.
- En esos pares los incumbents más frecuentes en diagnóstico fueron `EQ_ENEL`, `4GLD`, `EQ_AIRLIQUIDE`, `EQ_IBERDROLA`, `FUND_VANGUARD_GLOBAL`. El nominal histórico de posiciones débiles superadas por pendiente20, contado una sola vez por fecha, tuvo mediana ~958 EUR (rango ~511–17.021 EUR); **no sumar nominales entre fechas**, no identificar fondo global de ~17k como capital disponible, no inventar impuesto, precio NEXT_OPEN ni beneficio futuro.
- El código H2 añade **exclusivamente traza opt-in** `capitalMobilityShadow` y proyección por señal `capitalMobilityComparison` para comparar challenger e incumbent cuando existe capacidad de posiciones pero no efectivo para mínima orden. Refleja momentum relativo, vol, correlación precio 60 as-of, identidad económica básica, coste de broker estimado y fiscalidad `NOT_ESTIMABLE_FROM_PORTFOLIO_STATE`, con `NONE_RESEARCH_ONLY`. Un guard puntual 951a revisa no alterar economía; NO ejecutado ni TypeScript confirmado en esta ronda, no exigir al usuario repetir tests largos. Sin política nueva, `LEGACY` sin cambio. Documento: `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md`, sección H2 y subapartado primera descomposición.

### 2026-11-07 — H2 cierre técnico confirmado en backend local (HEAD c0446468)

- El usuario aportó el log completo de `Producto · cierre rápido` tras sincronizar `c0446468d9e6a3389e913417bce03f01c5e5d093`: TypeScript `tsc --noEmit` EXIT 0; asignación/traza opt-in **41 invariantes PASS** (incluida 951a de capitalMobilityShadow con plazas libres y cash insuficiente); replay/paridad PASS; arquitectura core PASS; runtime Centro PASS; superficie 34/34 PASS; seguridad privada PASS; decisión única 20/20 PASS; ejecución 29/29 PASS; cartera 24/24 PASS; salud 27/27 PASS; broker 7/7 PASS; fiscalidad 7/7 PASS. No hay fallo en el log; se consideran superadas las pruebas rápidas de H2 y **no es necesario repetirlas** por este diagnóstico.
- Esta validación prueba contrato/paridad y no prueba rentabilidad neta ni superioridad económica de rotar. No modifica producción `LEGACY`, no autoriza órdenes ni retuning y no convierte 98 pares descriptivos históricos (muestra CONSUMED) en evidencia de alpha.
- **Siguiente puerta metodológica H2:** identificar en los datos prospectivos REAL/PIT disponibles si existe reach accionable de pares incumbent/challenger con exposición comparable; asegurar base fiscal/spread/FX y ejecución causal NEXT_OPEN antes de cualquier afirmación económica. Antes de evaluar outcomes, congelar el contraste, el universo, las métricas netas frente a mantener el incumbent y el protocolo fresh/blind. Si esos datos no están disponibles, registrar bloqueo de evidencia sin añadir política ni ejecutar replay largo. Mantener F6/F7 y el resto del roadmap; ruptura-volumen sigue en backlog.

### 2026-11-07 — H2: auditada la puerta de evidencia neta; SIN abrir un nuevo experimento

- Tras PASS técnico del cierre rápido H2, auditado el código REAL de `src/investment/decision/portfolioDecisionEngine.ts` y `src/investment/decision/dynamicHistoricalReplayCore.ts`. El shadow opt-in ya expone oportunidad, shortlist, motivos de no financiación y parejas `HOLD/WATCH` con momentum 20/60/120, volatilidad, correlación PRICE-ONLY y comisión estimada. **No calcula rentabilidad futura ni autoriza rotaciones**.
- Brecha crítica: `UserPortfolioState` no acredita lotes fiscales/base de adquisición/FX/spread para una venta real, por lo que `taxAssessment=NOT_ESTIMABLE_FROM_PORTFOLIO_STATE` es correcto; el replay sí modela `ReplayLot` y fiscalidad histórica, pero esto no garantiza universo PIT completo ni datos económicos as-of del snapshot H2. No confundir infraestructura de backtest con evidencia de beneficio neto.
- Evidencia retrospectiva 2019–2022 sigue CONSUMED: 329 `AVOID READY/STRONG`, 98 comparaciones de pendientes simultáneas, NO trades independientes ni alpha. No usarla para fijar política y umbrales.
- Documento nuevo: `docs/H2_CAPITAL_MOBILITY_EVIDENCE_READINESS_2026-11-07.md`. Define matriz disponible/faltante, comparadores A=mantener y B=sustituir solo en una política futura congelada, y prerequisitos de PIT, trazabilidad, lotes/FX, ejecución NEXT_OPEN, spreads, riesgo y sello **antes** de outcomes.
- **Estado H2:** `TECHNICAL_GUARDS_PASS / SIGNAL_DIAGNOSTIC_ONLY / NET_ECONOMIC_EVIDENCE_BLOCKED / NO_POLICY_FREEZE`. No se ha ejecutado replay nuevo ni se han leído outcomes frescos, no se cambia `LEGACY`, no se crean jobs/pantallas. La próxima acción permitida es una auditoría read-only de un snapshot REAL prospectivo con la traza ya existente; si faltan datos, declarar `INSUFFICIENT_REAL_PIT_OR_TAX_LOT_EVIDENCE`, no fabricar beneficios. F6/F7 continúan sus planes independientes.

### 2026-11-07 — H2: inventario real de snapshots prospectivos en rama durable

- Inspeccionada directamente la ruta `replay-results:validation-runs/`, sin backtest ni outcomes H2. F6 R2 mantiene `OPENED_COLLECTING`, **0 observaciones**, `lastInformationDate=null` (blob `3446da76a37a9d85626dc3795fb6a21091b43dd2`). F7 Quality tiene **1 observación** del 2026-09-08 con fixture research `noUserPortfolioData=true`, **0 outcomes** (blob `4006754a0d627f0846ef6d21a340f7c2ea9c633f`), y no es una observación H2. Los diagnósticos 2019–2022 permanecen consumidos.
- No consta en esa ubicación un snapshot fresh `capitalMobilityShadow` con `(informationDate, incumbent, challenger)`, holdings reales y lotes fiscales. La ausencia en esa rama **no demuestra** ausencia en un backend privado desconectado. Ver inventario `docs/H2_PROSPECTIVE_DATA_INVENTORY_2026-11-07.md`.
- **Estado H2:** `TECHNICAL_PASS / FRESH_PAIR_EVIDENCE_NOT_PRESENT_IN_DURABLE_BRANCH / ECONOMIC_NET_NOT_ESTIMABLE`. Siguiente trabajo técnico: inspeccionar la captura prospectiva existente y, sólo si se justifica, habilitar el registro privado read-only opt-in mínimo y verificable de parejas H2 dentro del flujo actual, preservando F6/F7/LEGACY. No subir carteras personales a GitHub ni solicitar de nuevo el quick closure ya pasado. No replays largos ni tuning sobre historia consumida.

### 2026-11-07 — H2: revisión del punto live y de la contabilidad fiscal existente

- `MarketUtilityDashboard.tsx` llama `evaluatePortfolioDecision` sin `researchReachTrace`, así que la app productiva **no emite** snapshot H2 prospectivo por defecto. No confundir el guard 951a unitario con un collector live. La rama `replay-results` tampoco contiene registros H2 prospectivos.
- **Corrección de precisión fiscal**: `UserPortfolioState` por sí mismo no incluye lotes, pero la aplicación **sí tiene** `TaxLotLedgerService` FIFO (`spanishTaxModel.ts`) y `fifoCostBasis` devuelve `UNKNOWN` si hay acciones sin seguimiento suficiente. No construir segundo libro fiscal. Lo que falta es integrar **solo el diagnóstico read-only H2** con la cobertura del ledger existente, sin leer datos privados fuera del runtime autenticado y sin inferir costes faltantes. El actual `capitalMobilityShadow` marca correctamente `NOT_ESTIMABLE_FROM_PORTFOLIO_STATE`.
- Inventario y condiciones detalladas: `docs/H2_PROSPECTIVE_DATA_INVENTORY_2026-11-07.md`. Siguiente tarea técnica acotada: evaluar captura prospectiva opt-in en el flujo canónico que solo registre alcance/procedencia y estado de completitud fiscal sin crear órdenes, publicar posiciones ni abrir outcomes; no hacer cambios paramétricos a `LEGACY`. No se necesitan acciones inmediatas del usuario ni repetir `Producto · cierre rápido`.

### 2026-11-07 — H2: captura local opt-in integrada en la decisión única; PENDIENTE DE GUARDS

- Se añadió `buildH2CapitalMobilityReadout` al **mismo** `portfolioDecisionEngine.ts`: proyecta `researchReachTrace.capitalMobilityShadow` en un resumen instantáneo (`informationDate`, reach, pares, procedencia, estado fiscal), con `productionAuthority=false`, `outcomeAccessed=false`, `netEconomicVerdict=N_D` y `NONE_RESEARCH_ONLY`; sin un nuevo motor ni política. Sin traza opt-in devuelve `null`.
- En `MarketUtilityDashboard`, dentro del desplegable existente **Controles y detalle de ejecución**, hay un botón **Activar diagnóstico H2 (solo local)**, OFF por defecto. Con el opt-in, la **misma** evaluación canónica activa `researchReachTrace`; un resumen muestra pares/REAL/FIFO y un botón separado permite exportar JSON **local** con `downloadJsonFile`. No carga ni registra historial automáticamente, no envía posiciones a GitHub, no crea orden ni cambia `LEGACY`. El JSON local contiene IDs/valores de cartera y debe tratarse como privado.
- Se reutiliza el **ledger fiscal ya existente** `TaxLotLedgerService.fifoCostBasis` para clasificar cobertura de acciones/ETF como `FIFO_TRACKED` o `UNKNOWN` (sin exportar lotes, importes de adquisición ni base fiscal). Fondos y series incompletas permanecen UNKNOWN; `FIFO_TRACKED` no autoriza beneficio neto ni elimina incertidumbre de FX/spread/impuestos.
- Guards puntuales 951b/c/d añadidos en `tests/currentCapitalAllocation.unit.ts`: opt-in/paridad, neto N/D aunque FIFO completo, y ausencia cuando OFF. Documentación: `docs/H2_PROSPECTIVE_DATA_INVENTORY_2026-11-07.md` sección 7.
- **Estado de validación del nuevo HEAD: `CODE_COMMITTED / GUARDS_NOT_EXECUTED / TYPESCRIPT_NOT_EXECUTED`.** El PASS anterior de `Producto · cierre rápido` es de `c0446468`, NO valida estos cambios. Próximo paso único: sincronizar nuevo HEAD y ejecutar **una vez** `Centro de validación → Producto · cierre rápido` (empieza por TypeScript, para al primer FAIL, sin replay REAL largo); si falla, reparar el primer fallo. No iniciar F6/F7, replays, nuevas muestras, ni promover rotaciones. Captura H2 es manual local y NO constituye muestra fresh validada.

### 2026-11-07 — H2 corrección TS2339 de mapa de posiciones y preflight

- El usuario ejecutó `Producto · cierre rápido` en el HEAD anterior (captura H2) y TypeScript falló **antes** de todos los demás guards: `MarketUtilityDashboard.tsx(101,62)/(101,78) TS2339 Property 'shares' does not exist on type 'unknown'`. No se ejecutó replay ni se cambió `LEGACY`.
- Causa identificada en la instrucción añadida para el ledger FIFO: `new Map(portfolio.holdings.map(row => [row.ticker.toUpperCase(), row]))` no asegura tupla `[string, UserHolding]` y el overload de `Map` degrada la inferencia de `get()` a `unknown`. **Solución mínima en `main`**: importar `type UserHolding` del barrel existente y construir `new Map<string, UserHolding>(portfolio.holdings.map((row): [string, UserHolding] => [row.ticker.toUpperCase(), row]))`. No se modificó el motor, fiscalidad, la decisión, ni el archivo de evidencia.
- Se verificó esa expresión exacta y el acceso `holding?.shares` mediante **TypeScript 5.8.3 / `tsc --strict --noEmit --target ES2022` en un archivo aislado**, PASS. **No se puede afirmar `npm run lint` ni `tsc --noEmit` del repositorio completo**: el checkout/dependencias de la app no son accesibles en el entorno del chat y el backend local del usuario es el autoritativo. La prueba aislada reduce el riesgo de este TS2339, pero no sustituye el cierre rápido.
- **Regla de entrega:** para cambios TypeScript futuros verificar explícitamente tipado/inferencia de nuevas construcciones con una prueba local o el pipeline de la aplicación **antes de declarar listo**; si la compilación completa no es posible, señalarlo claramente. Siguiente puerta: sincronizar el nuevo HEAD y ejecutar **solo** `Producto · cierre rápido` una vez. Si TypeScript PASS, los guards existentes H2 951b/c/d comprueban paridad y ausencia de decisión económica. No activar replays largos ni repetir histórico consumido.

### 2026-11-07 — H2 captura local opt-in: cierre rápido COMPLETO PASS tras TS2339

- Log del usuario en HEAD `c0ea01e9e4f1a392dad1c1caddd869bead5a8a59`: `npm run lint` / `tsc --noEmit` **PASS**, `tests/currentCapitalAllocation.unit.ts` **44 invariantes PASS** incluidos nuevos casos **951b/951c/951d** (snapshot opt-in de la decisión existente, FIFO meramente informativo sin retorno neto ni impuesto inventado, ausencia de snapshot cuando OFF).
- Restantes puertas del `Producto · cierre rápido`: replay causal/paridad PASS, `coreArchitectureV1.unit` PASS, `researchValidationRuntime.unit` PASS, superficie 34/34 PASS, seguridad privada PASS, decisión única 20/20 PASS, ejecución 29/29 PASS, cartera 24/24 PASS, salud 27/27 PASS, disponibilidad broker 7/7 PASS, fiscalidad ejecución 7/7 PASS. No se reportan fallos. **No es necesario repetir este cierre** para continuar la investigación H2 sin cambios de código.
- **Veredicto exacto**: `H2_OPT_IN_LOCAL_READOUT_TECHNICAL_PASS / NO_ECONOMIC_PROMOTION / NO_FRESH_H2_OUTCOMES`. La descarga es manual y local, no constituye collector prospectivo durable ni prueba de ventaja neta. `LEGACY` permanece intacto.
- **Siguiente puerta única**: utilizar un snapshot H2 REAL actual, habilitando manualmente `Controles y detalle de ejecución -> Activar diagnóstico H2 (solo local)` con el mismo estado de cartera; comprobar si `pairCount>0`, ambos lados `REAL`, FIFO y cobertura de datos. Si se quiere revisar desde ChatGPT, el JSON contiene información financiera privada y **sólo se compartirá voluntariamente por el usuario**; no se solicita ejecutar más guards, ni replays largos, ni subir datos privados al repositorio. Si `pairCount=0`, reportar causa/condición observada y esperar un snapshot apto, sin inventar parejas o crear otra estrategia. No abrir outcomes ni retunear thresholds con muestras consumidas.

### 2026-11-08 — H2 snapshot REAL 2026-11-06: 0 pares por capital disponible; 4 oportunidades no financiadas

- Leído JSON del usuario `h2-research-2026-11-06.json`: 10 plazas libres, 7.661,79 EUR base desplegable, 6 oportunidades/6 shortlist, 2 **contribuciones propuestas** (no afirmar ejecutadas), 0 pares H2 (`NO_H2_PAIR_CONDITION`), neto N/D. `OPEN_BTS_VI`, `OPEN_VIG_VI`, `OPEN_BIRG_IR` = `NEW_POSITION_DECISION_BUDGET`; `EQ_ALLIANZ` = `BELOW_MINIMUM_ORDER_GAP`. No se trata de falta de plazas ni de cash bloqueado H2.
- Auditoría read-only del código: límite normal MEDIUM **2 nuevas entradas/evaluación**; bootstrap **4** solo con invested/planned <50%, valoraciones completas, sin estrés, dinero suficiente. El diagnóstico observado corresponde al límite 2, sin inferir porcentaje invertido exacto. `BELOW_MINIMUM_ORDER_GAP` compara gap de objetivo/autorización con mínima orden y precio de participación+comisión; no significa necesariamente que no exista cash bruto.
- El JSON H2 compacto **no incluye** el ranking ni el nombre/importe de las dos contribuciones propuestas o los gaps/volatilidad de las cuatro no financiadas; imposible concluir que las descartadas fueran económicamente mejores. Ver análisis completo en `docs/H2_CAPITAL_MOBILITY_EVIDENCE_READINESS_2026-11-07.md` sección 2026-11-08.
- **Sin cambio productivo ni nuevo replay**. No retunear 2->3/4 usando esta fecha. H2 permanece research-only y su hipótesis de capital inmovilizado no tiene reach en esta observación. Para valorar económicamente selección/exclusiones necesita evidencia causal prospectiva con identidad/prioridad y outcomes posteriores congelados; conservar `LEGACY` y F6/F7. No exigir al usuario repetir guard/captura solo para confirmar un fallo inexistente.

### 2026-11-08 — ampliación H2 opt-in: auditoría de oportunidades financiadas/no financiadas

- Tras captura H2 REAL 2026-11-06 (6 oportunidades, 2 financiadas, 3 bloqueadas por `NEW_POSITION_DECISION_BUDGET`, 1 por `BELOW_MINIMUM_ORDER_GAP`), se extendió **el `PortfolioDecisionEngine.researchReachTrace` existente** con `opportunityAllocationAudit`: identidad, rankingScore, prioridad LEGACY, categoría, timing, fracción, momentum 20/60/120, volatilidad, consenso, listado shortlist, importe **planeado**, motivo exacto del rechazo, gap y mínimo **solo si fueron calculados antes del rechazo**. Incluye `newPositionDecisionLimit` y `bootstrapDeploymentActive` para distinguir el límite normal de 2 y el bootstrap; nada se infiere de outcomes.
- El `buildH2CapitalMobilityReadout` existente expone los campos, y `MarketUtilityDashboard`, dentro del desplegable ya usado `Controles y detalle de ejecución`, muestra una tabla simple de oportunidades más la descarga JSON local opt-in. No hay motor, pantalla o job nuevo; H2 permanece OFF por defecto; no envío de datos privados a GitHub; `LEGACY`, importes, salidas, slots y contribuciones sin cambios.
- Dos guards opt-in adicionales 951e/f en `tests/currentCapitalAllocation.unit.ts`: financiada incluye ranking/priority/amount y la no financiada lleva motivo, incluso cuando `pairCount=0`, sin retorno inventado. Se comprobó con TypeScript estricto **solo una reproducción aislada** de las nuevas expresiones de datos de auditoría; no es `tsc --noEmit` completo de la app ni autoriza decir PASS. **Estado: CODE_COMMITTED / FULL_GUARDS_PENDING**. El cierre rápido PASS anterior es del HEAD previo.
- Una vez sincronizado el HEAD resultante, ejecutar **una sola vez** `Centro de validación → Producto · cierre rápido`. Si pasa, capturar voluntariamente el JSON H2 con la tabla de oportunidades para estudiar reach/selection (sin leer returns futuros), nunca subir cartera personal al repo ni retunear el límite `MEDIUM=2` sobre esta fecha. Documento: `docs/H2_PROSPECTIVE_DATA_INVENTORY_2026-11-07.md` apartado 2026-11-08.

### 2026-11-08 — H2: ampliación de oportunidades PASS validada en backend

- El usuario aportó la salida de `Producto · cierre rápido` después de sincronizar el cambio H2 de auditoría de oportunidades (HEAD anterior `567d579ab79bd205dc5034e4ca3666d5fe0cdd55`). `npm run lint` / `tsc --noEmit` **PASS**; guard asignación/trazabilidad **46/46 PASS**, incluidas **951e** (ranking, prioridad, importe y motivo de financiación desde la misma decisión sin pares H2) y **951f** (oportunidad excluida con motivo y sin inventar resultados ni órdenes).
- También PASS: replay causal/paridad, `coreArchitectureV1.unit`, runtime Centro de validación, superficie **34/34**, seguridad privada, decisión única **20/20**, ejecución **29/29**, cartera **24/24**, salud **27/27**, broker **7/7** y fiscalidad **7/7**. Sin fallo terminal en el registro.
- **Veredicto:** `H2_OPPORTUNITY_ALLOCATION_AUDIT_TECHNICAL_PASS / ECONOMIC_ADVANTAGE_NOT_TESTED`. La tabla opt-in en `MarketUtilityDashboard` y el JSON local permiten explicar financiadas/no financiadas con datos as-of; no cambia `LEGACY`, el límite de dos nuevas posiciones MEDIUM, ni crea política/órdenes. **No pedir reejecutar tests** por este mismo HEAD.
- Próxima evidencia útil: una descarga manual del diagnóstico actualizado (fecha de información, `opportunityAllocationAudit` completo, funded vs unfunded, ranking, priority, authorized gap/minimum). El archivo puede contener valores financieros privados y sólo se comparte voluntariamente; no enviarlo a GitHub. Una sola fecha, incluso con scores completos, solo explica la decisión y **no** acredita retorno futuro ni habilita tuning; no convertirla en holdout ni abrir replays largos.

### 2026-11-08 — H2 2026-11-06: comparación de cuatro oportunidades y divergencia entre capturas

- El usuario aportó una tercera exportación voluntaria `h2-research-2026-11-06 (2).json` que **sí incluye** `opportunityAllocationAudit`. Todas las observaciones siguen as-of `informationDate=2026-11-06`, `productionAuthority=false`, `outcomeAccessed=false`, `netEconomicVerdict=N_D`, `pairCount=0`.
- En **esta captura** aparecen **4 oportunidades**, 2 contribuciones propuestas y 2 no financiadas por `NEW_POSITION_DECISION_BUDGET`: `EQ_ALLIANZ` (ALV.DE; ranking 33,10, prioridad LEGACY 5,324, GOOD_ENTRY/ENTRY_READY, propuesta positiva), `OPEN_CPR_MI` (CPR.MI; ranking 32,44, prioridad 3,924, propuesta positiva), `OPEN_VIG_VI` (VIG.VI; ranking 28,71, prioridad 3,816, excluida por presupuesto de nuevas plazas) y `OPEN_BIRG_IR` (BIRG.IR; ranking 23,43, prioridad 3,292, excluida por presupuesto). Todos son `GOOD_ENTRY`, `ENTRY_READY`, fracción inicial 25%, consenso 3 / 3 votos a favor. No hay inversión ejecutada acreditada ni outcome posterior.
- Se observan **tres exportaciones diferentes con la misma `informationDate=2026-11-06`**: primera 6 oportunidades, segunda 5 y tercera 4. La primera incluía `OPEN_BTS_VI` y la tercera no; en la primera ALV estaba excluida por mínimo, mientras que en la tercera queda financiada. No tratarlas como decisiones históricas equivalentes ni inferir que un activo «mejoró»: el universo/inputs/snapshot no están identificados de manera reproducible en este JSON. Es compatible con refrescos de discovery/mercado, pero **la causa concreta no se ha demostrado**. El scanner ya tiene metadatos `currentOpenDiscovery.generatedAt` y el dataset puede calcular fingerprint; el readout H2 aún no conserva esa identidad.
- **Conclusión acotada:** el orden de las dos contribuciones de la tercera captura es coherente con mayor `rankingScore` y prioridad LEGACY; VIG tiene prioridad cercana a Campari (3,816 vs 3,924), pero no hay datos de rendimiento OOS ni una comparación de política económica congelada. No promover la compra de excluidas ni modificar el límite de 2. Primero asegurar identificación de run/universo/dataset/provenance en futuras capturas **sin inventar snapshot histórico, ni persistir cartera privada en GitHub**, para que el análisis prospectivo pueda distinguir cambios de mercado frente a código/identidad.
- Ningún cambio de política, ninguna nueva ejecución de replay o guard. Este registro documenta hallazgos metodológicos de un único as-of sin publicar cantidades privadas del portfolio.

### 2026-11-08 — H2: huella del escaneo y hora de exportación para separar capturas

- Motivación: tres JSON H2 voluntariamente compartidos con `informationDate=2026-11-06` mostraron 6, 5 y 4 oportunidades; no asumir equivalencia ni causa de los cambios sin guardar identidad de escaneo. Con código H2 ya validado 46/46 en el HEAD previo se incorporó una **huella opt-in sin efecto económico**.
- `src/investment/decision/portfolioDecisionEngine.ts`: nueva función **pura** `buildH2CurrentScanIdentity` sobre el `AssetUniverseScanResult` ya existente; FNV1a64 determinista **NO criptográfico** del conjunto ordenado de candidatos con estado/fecha/barras/último cierre/score y procedencia (incluye fingerprint fuente/fetchedAt si existen), más huella de lista seleccionada ordenada; lista de candidatos y procedencia, cobertura de fingerprints y datos `currentOpenDiscovery` (incluido `generatedAt`). No se accede a cartera privada ni outcomes para calcular esta huella. Readout H2 conserva compatibilidad con `scanIdentity` opcional.
- `src/components/MarketUtilityDashboard.tsx`: genera la identidad solamente con el diagnóstico H2 activado, enseña huella y número de candidatos, y solo al pulsar descargar JSON local añade `exportedAtUtc` y semántica **live current**; distinguir de `informationDate` de señal, y evitar reconstrucción retrospectiva de discovery Yahoo. No hay persistencia, envío a GitHub, nuevo motor/pantalla/job ni cambios de orden, cash, impuesto, `LEGACY`.
- En `tests/currentCapitalAllocation.unit.ts` guards nuevos **951g/h** prueban invariancia al orden de enumeración, sensibilidad a cambios de cierre/shortlist, opt-in sin autoridad económica. Matriz metodológica y límites en `docs/H2_PROSPECTIVE_DATA_INVENTORY_2026-11-07.md`. Los fingerprints de barra pueden faltar en algunas fuentes: una huella de metadatos **no prueba identidad completa** ni acceso PIT.
- **Estado: `CODE_COMMITTED / FULL_TS_AND_GUARDS_PENDING`.** Los 46 PASS anteriores son de otro HEAD; NO afirmar PASS ahora. Próximo paso de usuario solo cuando esté sincronizado el HEAD resultante: una ejecución **`Centro de validación → Producto · cierre rápido`**; no F6/F7, ningún replay largo. Si PASS, siguiente exportación H2 voluntaria y local mostrará identidades y timestamp distinguibles aunque haya misma fecha de mercado.

### 2026-11-08 — H2 fingerprint y export timestamp: cierre rápido PASS 48/48

- El usuario ha ejecutado `Centro de validación → Producto · cierre rápido` tras sincronizar el HEAD previo `569cb3ca5b9a8b0c634f0edd5664672010b6ac2d`. Registro aportado: `npm run lint` / `tsc --noEmit` sin errores; **48/48 invariantes** en asignación/trazabilidad, incluidos nuevos **951g** (identidad estable ante cambio de orden de enumeración) y **951h** (huella detecta cambios en último cierre y en la lista seleccionada). Sin fallos.
- Guard replay causal/paridad PASS, `coreArchitectureV1.unit` PASS, runtime Centro PASS, cierre superficie **34/34** PASS, `PRIVATE_USER_SECURITY_PASS`, decisión productiva única **20/20** PASS, ejecución **29/29** PASS, cartera **24/24** PASS, salud posiciones **27/27** PASS, broker **7/7** PASS, fiscalidad **7/7** PASS.
- **Veredicto: `H2_CURRENT_SCAN_IDENTITY_TECHNICAL_PASS / H2_ECONOMIC_EVIDENCE_NOT_ESTABLISHED`.** `LEGACY` y restricciones productivas intactas. Las huellas y `exportedAtUtc` se añaden al JSON H2 local opt-in, sin backend persistente ni cartera subida a GitHub. Una huella FNV-1a de metadatos no es firma criptográfica y, si faltan `datasetFingerprint`, tampoco prueba identidad de todas las barras. Discovery Yahoo sigue exclusivamente current/live.
- **No repetir pruebas ni replays** por este HEAD. Próxima evidencia opcional: una captura H2 manual actualizada y privada para comparar su `scanIdentity` y el tiempo de descarga entre observaciones y determinar si la variabilidad 6/5/4 se debe a diferentes inputs; no atribuir causas sin cotejo de dos capturas ya identificadas. Ninguna política económica promocionada.

### 2026-11-13 — USD research-only: cotización estadounidense con conversión causal EUR/USD

- Petición usuario: evaluar acciones estadounidenses cotizadas en USD (ej. NVDA) desde la misma aplicación, partiendo de **13.000 EUR de capital disponible para invertir**, con aversión a concentrar riesgo. **No confundir importes personales comentados en el chat con estado guardado de cartera** ni introducir 13.000 EUR en portfolio/fixtures/código.
- En `main` se integra **fase A, por símbolo, no productiva**, en la superficie existente `InvestmentResearchLab → SingleAssetResearchPanel («Analizar cualquier valor»)`, con botones ejemplo `NVDA/MSFT/AAPL`, sin lista fija de mercado, módulo paralelo, ni alta USD en `EUR_PORTFOLIO_DISCOVERY_UNIVERSE`. Los tickers USD se obtienen mediante Yahoo REAL `HistoricalMarketDataService` con `adjusted:false` y moneda del proveedor exigida. ISIN/fondos EODHD conservan ruta existente. Si divisa es UNKNOWN/otra se bloquea.
- `SingleAssetResearchEngine` existente incorpora `convertUsdBarsToEurCausally(usdBars, eurUsdBars)`: Yahoo `EURUSD=X` REAL (USD/EUR), cada OHLC USD / último cierre FX **estrictamente anterior a la fecha bursátil**, ≤5 días naturales, con ausencia/valor no válido = STOP, sin FX de futuro/sintético, volumen de acciones intacto. La serie resultante EUR alimenta consenso, momentum, drawdown y el replay research de señales (bruto, no rentabilidad neta). Se añade observación actual de `PortfolioCandidateGate.apply` sobre la misma `RESEARCH_ASSET`, sin decisión económica nueva; expone `status/reason/timing/ranking`. Fecha de señal anterior a ejecución NEXT_OPEN sigue protegida. Realizar FX con cierre anterior es una aproximación causal, **no** tipo negociable de bróker.
- `SingleAssetResearchPanel.tsx` indica moneda original/moneda analizada, última fecha/rate de FX, fuente y warnings de no ejecución, barra potencialmente provisional; badge de estado obedece al gate en lugar de al BUY aislado de consenso. Caché de datos máxim. 5 minutos y token de petición para no sobreescribir un análisis posterior con una solicitud antigua. La gráfica EUR no debe interpretarse como precio de compra USD en el broker.
- `tests/singleAssetResearch.unit.ts` añade pruebas de conversión 105/1,2; marca NEXT_OPEN con FX día anterior, invariancia ante tipo de cambio futuro, rechazo de FX ausente o inválido, y presencia de `PortfolioCandidateGate`. El job `server/researchValidationRoutes.ts` **`Producto · cierre rápido`** añade este unit test justo después de guard asignación; no se crea job nuevo. Arquitectura/cartera ejecutable `LEGACY` EUR **NO cambiada**; no se ejecutan órdenes USD ni replays largos.
- Documento ampliado: `docs/CORE_DYNAMIC_MARKET_SELECTION_ARCHITECTURE.md` §13. **Estado técnico: `CODE_COMMITTED / TS_AND_QUICK_GUARDS_PENDING`.** Por conexión GitHub solo se pudo revisar código y escribir en `main`; no hay checkout/dependencias locales para ejecutar `npm run lint` ni el quick test aquí. El PASS 48/48 anterior se corresponde con otro HEAD. Próximo paso una sola ejecución `Centro de validación → Producto · cierre rápido` tras sincronizar; si pasa, usar `Estudio de inversiones y señales → Analizar cualquier valor → NVDA` para observar `ELIGIBLE/REJECTED` y timing real, y reportar fallos de cotización o FX si los hay. **No afirmar señal actual NVDA ni que etapa productiva multimoneda esté implementada.**
- Fase B futura (solo si se justifica): integrar USD en `AssetUniverseScanner` y la cadena productiva con FX as-of diario, cotización USD en broker, comisiones/FX spreads, títulos enteros, cash/holding multimoneda, fiscalidad FIFO/FX, `PortfolioExecutionPlan` y replays multicurrency causales antes de habilitar cualquier BUY. No convertir la fase A de investigación en orden productiva silenciosa.

### 2026-11-13 — retomar plan H1/H2: atribución del efectivo sin asignar, no otro motor

- Usuario pospone la prueba de **USD research-only** (código en `main` actualmente pendiente de `Producto · cierre rápido`) y solicita explícitamente **retomar el plan principal acordado de Trading**. No reclamar a usuario repetir este test ahora ni bloquear la investigación H1/H2 por ello.
- Auditoría read-only de `PortfolioDecisionEngine`: `baseDeployableToAssetsEur` descuenta el target cash de cash+capital staged **YA disponible**; el límite `MEDIUM=2` entradas nuevas por evaluación es distinto de las plazas libres; `bootstrap=4` solo si invested/planned <50%, sin estrés/sin valoraciones ausentes. Cada starter `ENTRY_READY` MEDIUM queda limitado al 3% de planned portfolio y timing autorizado, independientemente del cash disponible. Un rechazo `NEW_POSITION_DECISION_BUDGET` sucede antes de calcular `targetGapEur` y no permite atribuir importe de oportunidad perdido. Las propuestas NO son órdenes ejecutadas.
- Snapshot voluntario 2026-11-06 (4 GOOD_ENTRY) diagnosticó 2 propuestas + 2 no financiadas por budget; `H2 pairCount=0` por existir cash desplegable. Su importe, porcentaje privado y nombres concretos **no se incorporan al repositorio** en esta revisión; no afirmar coste de oportunidad económico ni rentabilidad.
- Próxima puerta metodológica **H1 financiación con efectivo**, separada de **H2 movilidad con capital invertido**. Calidad de señal ≠ calidad de política económica. Conservar métricas `researchReachTrace` / `opportunityAllocationAudit` existentes y sus fingerprints para observaciones futuras; no crear pantallas, motores, módulos o jobs de análisis adicionales, ni retunear límite de 2 en muestra consumida. Sin datos nuevos de outcomes y fiscalidad, no abrir A/B, mantener `LEGACY`. Rama `replay-results` auditada sin muestra H2 prospectiva nueva sellada.
- Documento actualizado con medidas observables, denominadores correctos, gates de readiness y comparadores: `docs/H2_CAPITAL_MOBILITY_EVIDENCE_READINESS_2026-11-07.md` §2026-11-13. **Estado `READ_ONLY_METHODOLOGY_AUDIT / NO_POLICY_CHANGE / NO_TEST_REQUIRED`.** No se han ejecutado pruebas ni replays por esta revisión. Próximo paso económico solo con una nueva muestra REAL y fresh congelada antes de outcomes, dentro del replay integrado, con mismos capital, flujos, costes, impuestos y riesgo.

### 2026-11-13 — petición conjunta: USD en scanner canónico y H1/H2 sin motores paralelos

- El usuario exige **NO aparcar USD**: quiere integración conjunta del análisis de mercados en dólares y del plan de mejorar uso de cash/selección H1/H2. Implementado directamente sobre `fmaranis/Trading/main`, respetando `CORE_ARCHITECTURE_V1`, sin nuevos motores ni jobs, `LEGACY` inalterado y sin replays históricos largos.
- **Universo y discovery**: `AssetUniverseItem.currency='EUR'|'USD'`; semillas research-only Yahoo `USD_NVDA/MSFT/AAPL` dentro del catálogo dinámico; `OPEN_MARKET_DISCOVERY_V1_QUERIES` incorpora familias US Nasdaq/NYSE actuales además de EUR; `server/assetDiscoveryRoutes.ts` solo admite USD si Yahoo confirma USD, `EQUITY`, al menos 252 barras y familia US actual; conteos EUR/USD distintos. No es instrument master PIT y no se interpreta como universo exhaustivo. Dedupe no permite que un USD de investigación suprima un equivalente EUR que sí pueda ser ejecutable.
- **Scanner**: `AssetUniverseScanner` carga `EURUSD=X` REAL UNA VEZ por escaneo USD, diez días anteriores al inicio por cobertura; exige metadatos de divisa y fuente REAL. El conversor causal compartido `src/investment/data/marketData/usdEurConversion.ts` transforma OHLC USD a EUR con el último FX close **estrictamente anterior** a cada fecha, antigüedad máx. 5 días, sin interpolación/futuro/sintético. Guarda en respuesta metadatos `quoteCurrency=USD`, `currency=EUR` de valoración, `fxObservationDate`, huellas RAW/FX/EUR; el volumen no se convierte en euros. Si falta FX/quote, rechaza el USD sin contaminar los activos EUR. `SingleAssetResearchEngine` reutiliza el mismo conversor, no hay cálculo duplicado.
- **Autoridad monetaria**: el `Top64` productivo filtra solo `currency='EUR'` antes de seleccionar; `PortfolioCandidateGate` rechaza USD explícitamente como `USD_RESEARCH_ONLY_FX_EXECUTION_UNVERIFIED`; `PortfolioExecutionPlan` tiene guard adicional de `REVIEW` para compras/ventas USD inyectadas, sin tratar `lastClose` EUR como precio ejecutable USD. **NUNCA afirmar trading USD habilitado**. Falta FX bid/ask negociable, spread/comisión del broker, registro y valoración FIFO/tax de divisa e integración a ejecución real `NEXT_OPEN` y replay multimoneda; no inventarlos. En cartera con USD preexistente, el último valor EUR del scanner puede aportar referencia informativa pero no justifica operación sin estos controles.
- **Integrado en H1/H2 y UI**: `buildH2CurrentScanIdentity` registra USD + FX provenance, fingerprints y `usdResearchCandidates` separados; `MarketUtilityDashboard` en el desplegable H2 existente muestra lista de USD y `newMoneyAllocationAudit`. H1 calcula la base desplegable, suma de propuestas y remanente **solo si no hay rotaciones**, en caso contrario `null` para no mezclar cash nuevo y reciclado; remanente NO equivale a beneficios perdidos. La UI `InvestmentResearchLab` y centro canónico distinguen `USD · INVESTIGACIÓN` frente a `EUR CARTERA`; análisis por ticker manual sigue aceptando USD.
- **Guards**: `tests/currentCapitalAllocation.unit.ts` añade 937e/f (paridad, remanente H1 y USD provenance); `tests/portfolioCandidateGate.unit.ts` añade 722 (rechazo USD); `tests/portfolioExecutionPlan.unit.ts` verifica USD buy/sell REVIEW; `tests/dynamicMarketShortlist.unit.ts` verifica seeds USD, discovery USD y doble cotización sin desplazar EUR. `Producto · cierre rápido` existente incluye `singleAssetResearch` FX causal, `portfolioCandidateGate`, `dynamicMarketShortlist`, además de los anteriores y TypeScript. Cero uso de GH Actions. Docs `docs/CORE_DYNAMIC_MARKET_SELECTION_ARCHITECTURE.md` §14 y `docs/H2_CAPITAL_MOBILITY_EVIDENCE_READINESS_2026-11-07.md` fecha 2026-11-13.
- **Veredicto actual: `INTEGRATED_USD_RESEARCH_AND_H1_H2_CODE_COMMITTED / FULL_TS_GUARDS_NOT_EXECUTED / USD_EXECUTION_BLOCKED`.** No se ha podido ejecutar `tsc --noEmit` completo ni el job desde la conexión GitHub, no atribuir PASS anterior al HEAD nuevo, ni afirmar señal de NVDA actual. Próximo cierre técnico: sincronizar HEAD a app y ejecutar una sola vez `Centro de validación → Producto · cierre rápido`; corregir cualquier fallo allí sin replays. Una vez PASS, monitorizar in-app H1/H2 y USD REAL en la misma pantalla, sin retunear políticas con datos consumidos. F6 R2/F7 siguen independientes y `LEGACY` sigue productivo.

### 2026-11-13 — cierre estático complementario USD/current vs historical y veto a registro de órdenes

- Revisión adicional post-integración: al introducir USD seeds no basta excluirlos del shortlist dinámico; **la ruta histórica `chooseDiversifiedLegacy` también debía aislar EUR**. Se corrigió `AssetUniverseScanner.scan`: `evaluatedUniverse = dynamicCurrentMarket ? expanded.universe : expanded.universe.filter(currency EUR)`, de modo que el discovery USD actual **no** se inyecta en el histórico ni se consulta su FX al reconstruir sesiones antiguas. Ambas ramas de selección reciben `eurCandidates`. `tests/dynamicMarketShortlist.unit.ts` añade guards contractuales contra fugas USD al histórico o desplazamiento de EUR en Top64.
- Refuerzo contable: las líneas de revisión USD del `PortfolioExecutionPlan` contienen `quoteCurrency:'USD'`; `applyPortfolioExecutionLine` rechaza explícitamente cualquier línea etiquetada USD aunque se forzara a `BUY_ETF/SELL_ETF`, con test adicional en `portfolioExecutionPlan.unit.ts`. La protección básica de gate y plan ya estaba integrada. No se habilita operar divisa sin coste real/coste fiscal.
- Inspección de código en repo confirmó presencia de campos y guards en scanner, gate, plan, state, H1/H2 y rutas. Es revisión **estática**, no sustituto de `tsc`, de las pruebas dinámicas ni de verificar respuesta REAL live del proveedor. **Estado se mantiene `CODE_COMMITTED / QUICK_TS_GUARDS_PENDING / MULTICURRENCY_ORDERS_DISABLED`.** No reclamar resultados económicos nuevos.

### 2026-11-13 — defensa final de replay ante catálogo USD current/live

- Auditoría del replay integrado descubrió que tres superficies históricas reutilizaban `EUR_PORTFOLIO_DISCOVERY_UNIVERSE` (catálogo compartido) para `catalog` del worker y que, aunque un scan terminado en hoy sea `dynamicCurrentMarket=true`, su `acceptedDataset` se envía después como materia prima de replays históricos. **El simple filtro de USD sobre `scan.selected` era insuficiente**.
- Corrección incorporada: `AssetUniverseScanner` entrega `acceptedDataset` **solo EUR**; USD queda únicamente en `scan.candidates` del diagnóstico current/live con FX/procedencia. `HistoricalReplayProgressivePanel`, `HistoricalDecisionReplayPanel` y `HistoricalReplayRobustnessPanel` pasan al worker `catalog: EUR_PORTFOLIO_DISCOVERY_UNIVERSE.filter(currency EUR)`. `ReplayInitialPortfolioControls` excluye USD del selector/búsqueda y rechaza elegir un USD manualmente; al cargar cartera actual con holding USD no encontrado en catálogo EUR, el flujo ya bloquea por posición sin valoración histórica reproducible en lugar de inventarla. El replay USD completo todavía requiere instrument master PIT y motor de divisas.
- `tests/dynamicMarketShortlist.unit.ts` ahora protege contrato de candidatos históricos, ambos rankings EUR, dataset aceptado EUR, catálogo EUR en los tres replays y selector inicial EUR; junto con guards de FX, H1/H2, gate, ejecución y cartera del job corto.
- **Estado mantiene `FULL_TS_GUARDS_PENDING` y `USD_EXECUTION_BLOCKED`**: no ejecutar ningún replay largo, ni GH Actions ni cierre metodológico; integrar USD en lectura prospectiva real sin contaminar ventanas 2019–2022 CONSUMED. La única acción de validación pendiente es `Producto · cierre rápido` en backend app, después de sincronizar este HEAD.


### 2026-11-22 — Codespaces opcional para OpenCode remoto y acceso Android/PC (sin equipos encendidos en casa)

- Ante la petición de utilizar OpenCode desde cualquier ubicación con el ordenador local apagado y **sin coste adicional**, se revisó PIPING-MTO y conversaciones del 18/11: Codespaces + OpenCode Web se propuso entonces, pero NO hay prueba registrada de que se creara ni validara un Codespace. La instalación de OpenCode 2.3.0 previamente comprobada fue local Windows, con incidencias de permisos de ejecución.
- Se preparó la infraestructura **opt-in** directamente en `main`: `.devcontainer/devcontainer.json` (imagen Node 22, OpenCode CLI instalado vía `postCreateCommand`, puerto 4096 privado), `.devcontainer/start-opencode.sh` (requiere secreto `OPENCODE_PASSWORD` ≥16 caracteres y contexto Codespaces, arranca `opencode serve`) y `docs/REMOTE_OPENCODE_CODESPACES.md` (guía Android, ordenador, presupuesto y migración de agentes).
- **No se creó ni arrancó un Codespace; no se ejecutaron tests, importaciones ni replays, y no hay costo computacional iniciado desde esta tarea.** No se registraron credenciales. Solo el usuario puede crear su Codespace, configurar el secreto y conectar proveedores/modelos autorizados.
- Los cuatro agentes configurados en Windows (`coordinador/programador/revisor/pruebas`) viven fuera de GitHub; todavía **NO** se han migrado al entorno remoto. No declararlos funcionales allí. El supervisor GPT adicional tampoco se ha activado. Tras crear el primer Codespace, verificar CLI, puerto privado, autenticación, definición de agentes y guards permitidos.
- Prohibidos los fallback de modelos de pago, las ejecuciones largas con agentes y GitHub Actions para replays. Codespaces Free tiene cuota personal compartida (120 core-h y 15 GB/mes en GitHub Free, según documentación) y suspende por inactividad normalmente a los 30 minutos. No es hosting permanente.
- Estado: `CODESPACES_CONFIG_COMMITTED / CODESPACE_NOT_CREATED / OPENCODE_RUNTIME_AND_AGENTS_NOT_VALIDATED`. Los cambios son solo infraestructura; el estado USD/H1/H2 y la validación rápida de producto pendiente NO cambian.

### 2026-11-24 — Prioridad de entrega: primera inversión REAL asistida (capital del usuario aún sin desplegar)

- **Prioridad funcional explícita:** el usuario mantiene sin invertir los ~13.000 EUR mencionados en conversación porque quiere comenzar con la aplicación integrada cuando esté verificada. Esto **NO** es un saldo registrado de cartera, un mandato de invertir todo ni autorización para operar. No añadir ese importe a defaults, fixtures, GitHub, Firebase o persistencia: la entrada de capital y perfil debe confirmarse dentro de la cuenta privada.
- **No sustituir el producto por consejos independientes** sobre Nvidia/S&P 500 ni abrir un nuevo sistema de recomendaciones. La decisión ha de venir del único flujo canónico, sobre datos REAL y con importe, costes, riesgo, razones y posibilidad legítima de `NO HACER NADA`.
- **Cierre funcional prioritario, sin inventar alpha ni reabrir muestras consumidas:**
  1. Sincronizar el HEAD actual del producto y ejecutar **una sola vez** `Centro de validación -> Producto · cierre rápido` en el backend de la app. Las integraciones USD/H1/H2 del 13/11 continúan `FULL_TS_GUARDS_PENDING` hasta recibir PASS de este HEAD; el PASS del 08/11 no las cubre. Reparar sólo bugs reproducibles que afloren, con TypeScript fail-fast.
  2. Comprobar en runtime real la **primera decisión con cartera vacía y capital declarado voluntariamente**, incluyendo persistencia privada, discovery EUR REAL, CandidateGate, plan tras broker/comisiones/fiscalidad, títulos enteros, trazabilidad, revisión manual y registro posterior; confirmar que ninguna orden se atribuya como ejecutada antes de registro. Si la información o la autorización faltan, `REVIEW/NO HACER NADA`, nunca compra inventada.
  3. Hacer un smoke de **USD current/live** (p.ej. NVDA) con cotización Yahoo REAL y FX causal, verificando rechazo de órdenes USD y aislamiento del replay histórico EUR. Integración de divisa productiva sigue bloqueada hasta broker FX/fees, FIFO/impuestos y replay causal de moneda verificados; no presentarla como parte ya lista de la primera compra.
  4. Emitir veredicto de **PREPARADA PARA USO MANUAL ASISTIDO / BLOQUEADA** con datos actuales, errores concretos y límites, separado del juicio **VENTAJA ECONÓMICA NO DEMOSTRADA**. El cierre técnico no garantiza rentabilidad ni exige esperar indefinidamente a F6/F7/F8 para evaluar la operativa EUR existente.
- **Disciplina:** no crear pantallas, motores ni jobs de inversión nuevos por este requisito; usar `ResearchValidationCenter`, la cadena ya existente y las pruebas rápidas. No ejecutar replays largos desde chat/GitHub Actions, no ajustar LEGACY por resultados vistos y no promocionar políticas shadow sin confirmación fresh.
- **Estado al redactar:** prioridad registrada en `main`; **ningún test, runtime REAL ni orden se ha ejecutado en esta revisión documental**. La aplicación **no** se declara terminada ni lista para invertir hasta completar las verificaciones anteriores.

### 2026-11-24 — Guard de conciliación del histórico de cartera tras captura móvil; PASS reportado requiere verificar HEAD

- El usuario comunicó `Producto · cierre rápido: PASSED` desde la app móvil, con mercado REAL y decisión canónica `NO MOVER DINERO` (0 elegibles/0 órdenes). **No convertir 0 oportunidades en demostración de alpha** ni añadir compras forzadas. El resultado conserva legitimidad como decisión productiva provisional.
- **No equiparar el PASS aportado con el HEAD actual:** la transcripción del run omite las tres etapas `singleAssetResearch.unit.ts`, `portfolioCandidateGate.unit.ts` y `dynamicMarketShortlist.unit.ts` que el job actual incluye después de asignación/traza. Por tanto, al menos la versión ejecutada no está demostrada como último `main`. La integración USD/H1/H2 conserva condición de validación no acreditada para el HEAD actual.
- **Incidencia identificada por lectura exacta de código y cifras de la pantalla:** la gráfica `PortfolioEvolutionChart` podía mostrar patrimonio/efectivo reconstruido mayor que el saldo registrado; `reconstruct` añadía `externalContributionEur = fund.investedEur` al registrar un fondo manual incluso si existía cash histórico, y también infería financiación adicional por déficit. Esto puede duplicar entradas externas. No se dispone del ledger privado del navegador, por lo que no afirmar la causa exacta de cada movimiento histórico ni corregirlo automáticamente.
- **Mitigación en main sin alterar la cuenta:** las compras manuales ya no crean una aportación exógena automática; se cargan primero contra movimientos fechados existentes. La reconstrucción cuenta toda financiación que haya debido inferir. Si existe financiación inferida o diferencia superior a 1 EUR entre la liquidez reconstruida y la liquidez guardada, la gráfica **bloquea** capital histórico, plusvalía, rentabilidad y cash simulado, y presenta `HISTÓRICO NO CONCILIADO · rentabilidad N/D`. La TAE simulada se identifica como interés teórico, nunca ingreso bancario acreditado. No se modifica historial, posiciones, cash, broker, política LEGACY, órdenes, replays o estados cloud.
- Se añadió el guard estático `1035` a `tests/productSurfaceClosureV1.unit.ts` para proteger la semántica anti-aportación-ficticia y fail-closed. `Producto · cierre rápido` ahora reportará 35/35 invariantes de superficie **sólo si el backend realmente lo ejecuta y pasa**.
- Cambios: `src/components/PortfolioEvolutionChart.tsx`, `tests/productSurfaceClosureV1.unit.ts` y este estado. No se ha ejecutado `npm run lint` ni el job del backend tras los cambios; **estado: `PATCH_COMMITTED / QUICK_CLOSURE_PENDING / HISTORY_UNRECONCILED / ECONOMIC_ADVANTAGE_UNPROVEN`**.
- **Próxima acción única:** sincronizar AI Studio con el HEAD más reciente de `main` y ejecutar una vez `Centro de validación -> Producto · cierre rápido`. Comprobar que aparecen los tres guards USD y el caso 1035; reparar únicamente un fallo reproducible. Para reconciliar historia real se necesitarán los movimientos privados de efectivo y fechas reales, nunca editar historia o borrar capital por conjetura. No abrir replays largos, no ordenar una inversión automática y no obligar a esperar la maduración F6/F7 para evaluar el MVP EUR.

### 2026-11-24 — Confirmación de capital real y corrección de duplicación en reconstrucción histórica

- Usuario confirma que los activos existentes tienen un coste de adquisición registrado separado del capital aún por invertir. La cifra histórica ~40k de la gráfica y ~41k de supuestas aportaciones **era errónea**. No usar esas cifras para decisiones, escenarios, métricas económicas ni modificar el saldo privado. El total de patrimonio vigente procede de posiciones valoradas a mercado + liquidez disponible; **no** del histórico reconstruido.
- Corrección dentro del componente existente `PortfolioEvolutionChart`, sin alterar `CORE_ARCHITECTURE_V1`, órdenes, `LEGACY` ni datos privados: compras manuales de fondos y lotes cotizados ya no se convierten en aportaciones externas implícitas; la lectura de la gráfica deja de crear automáticamente un `BASELINE` persistente; el historial **no añade intereses teóricos** por la TAE del cash benchmark al patrimonio/contabilidad real. La fuente de aportación debe ser un flujo privado explícito y fechado.
- La reconstrucción sólo puede mostrar totales/resultado/gráfica si concilian simultáneamente a 1 EUR el efectivo+capital pendiente y el valor invertido registrado actualmente, sin financiación inferida y sin unidades inferidas; ante cualquier discrepancia, muestra `HISTÓRICO NO CONCILIADO · rentabilidad N/D` sin reescribir historia. La TAE sigue siendo referencia/hurdle en la decisión productiva, no ingreso bancario realizado.
- `UserPortfolioPanel` distingue coste de adquisición de los fondos, valor actual y diferencia no realizada, independiente de la reconstrucción histórica; el capital pendiente no se considera rentabilidad ni coste de compra.
- Guard `1035` ampliado en el `Producto · cierre rápido` para impedir regresión de aportaciones inventadas, interés simulado, escrituras desde gráfica o ausencia de conciliación. Lectura estática desde GitHub revisada: integridad de contrato entre panel y gráfica, ausencia de interés simulado, no baseline automático y separación de coste de fondos. **No se ejecutó TypeScript ni el job en backend**; no atribuir el PASS previo a este cambio.
- **Próxima acción:** sincronizar AI Studio al HEAD de `main` tras esta corrección y ejecutar `Producto · cierre rápido` una vez (incluidos guards USD y 1035). Comprobar después en dispositivo que `Mi cartera real` refleja patrimonio actual y que la gráfica concilia sin mostrar cifras históricas fantasma; si falta ledger privado de flujos, dejar rentabilidad histórica `N/D`, no rellenar datos por aproximación. No crear nuevos motores, importar movimientos falsos ni tocar inversiones reales.

### 2026-11-24 — GitHub reciente: fuentes abiertas para ventajas económicas (sin promoción)

- **Encargo:** buscar entre repos GitHub nuevos/actualizados entre 2026-11-17 y 2026-11-24 opciones gratuitas y legalmente reutilizables, incluidas réplicas independientes de métodos populares de pago, que puedan mejorar **ganancia patrimonial neta**. Estudio read-only del repositorio del proyecto y de fuentes externas. No ejecutar estrategias, instalar paquetes, usar bots con credenciales ni crear pantallas/motores.
- **Hallazgo prioritario para estudiar, NO aprobado para producción:** `https://github.com/xang1234/stock-screener` (Apache-2.0; pushed 2026-11-24) incluye SEPA/Minervini, CAN SLIM/O'Neil inspirado (no fórmula propietaria IBD), volumen de ruptura, fuerza relativa, amplitud y liderazgo sectorial, mercado Alemania entre sus 12 universos. Su scoreboard forward sólo comienza octubre 2026 y mide retornos de precio **antes de costes**; no constituye demostración de alpha neta/fresh. Revisar únicamente definiciones originales de factores y calidad/cadencia de datos.
- **Candidato secundario de diagnóstico:** `https://github.com/VladPetrariu/Qullamaggie-breakout-scanner` (MIT; pushed 2026-11-18) realiza escaneo OHLCV de rupturas, volumen relativo y consolidaciones. El README declara paper account **-2,03%** a 2026-11-16 con 51 operaciones cerradas, frente a backtests optimizados por varias iteraciones; su rendimiento no justifica adoptar la política. Los volumen-spikes son proxies, **no prueba de compra institucional**. `https://github.com/bruce-quant/hsw-stock-bot` (MIT; creado 2026-11-22) también declara explícitamente que su backtest 6,8% CAGR combinado quedó por debajo del SPY 10,3%; diagnóstico de política y coste de oportunidad, no plug-in ganador.
- **Datos públicos independientes potencialmente interesantes:** `https://github.com/LuxAlgo/market-trackers` (MIT para código y CC0 para dumps; último push 2026-11-02), ingiere SEC Form4, 13F y FINRA Reg SHO con URL documental y trazabilidad. **No predice ni recomienda compras**. 13F sólo se presenta hasta 45 días después de fin de trimestre; Form4 normalmente se comunica hasta 2 días hábiles después; short-sale daily volume NO equivale a short interest ni volumen comprador institucional identificable. Uso posible: corroboración `research-only` de fuentes con filing/availabilityDate PIT, si aporta información independiente del precio.
- **Alternativas tipo terminal/IA rechazadas como ruta principal:** `https://github.com/TalyxTerminal/TalyxTerminal` (nuevo 2026-11-20, Apache-2.0), `https://github.com/HKUDS/Vibe-Trading` (MIT; cambios 2026-11-23/24 sobre replay y OOS), `https://github.com/TauricResearch/TradingAgents` (Apache-2.0; push 2026-11-24), `https://github.com/virattt/ai-hedge-fund` (MIT; prueba de concepto, exige keys de modelo/datos y excluye trading real): ningún código revisado acredita mejora económica neta causal frente a indexación. No reproducir UI, agentes, nuevas dependencias, ni falsa autoridad de «réplica» de carteras privadas/indicadores no publicados. Evitar proyectos sin licencia o supuestas filtraciones de plataformas de pago.
- **Comprobación de novedad contra nuestra arquitectura:** `AssetUniverseScanner` conserva `bars.volume?`, `StrategyConsensusEngine` detecta `breakout20` y `EntryTimingEngine` puede marcar `BREAKOUT_CONFIRMATION`, pero **ninguna de esas decisiones incorpora hoy confirmación explícita de volumen relativo/contracción**. La vía incremental puede ser estudiar volumen/compresión como **feature separada** de setup, sin duplicar scanner, ranking, decisiones ni replay; primero comprobar datos REAL y tipos (fondos con volumen 0), disponibilidad intradía frente a señal EOD y `NEXT_OPEN`.
- **Puerta antes de escribir código:** contrastar este estudio con resultados ya consumidos de momentum, leadership 52W, VCP y política económica. Proponer sólo una pregunta de información **incremental** (volumen de ruptura/contracción respecto a precio-only) separando (A) capacidad predictiva, (B) asignación económicamente ejecutable con capital libre y (C) exceso neto frente a mantener core con idénticos flujos, costes, impuestos y riesgos. Congelar definición/criterios antes de cualquier muestra blind/fresh; no reutilizar `Yahoo current discovery` para universo histórico ni trasladar US a ejecución multimoneda aún bloqueada. Si no hay prueba con datos PIT o prospectivos, STOP sin añadir módulos.
- **Estado:** `EXTERNAL_REPOS_REVIEWED / POTENTIAL_VOLUME_FEATURE_ONLY / ZERO_ALPHA_VERIFIED / NO_CODE_OR_VALIDATION_RUN`. No cambia `LEGACY`, H1/H2, FX USD research-only, el calendario de F6/F7 ni la decisión de compras de la app. Exposición de dinero real requiere veredicto posterior independiente de esta exploración.

### 2026-11-24 — Evidencia precio-volumen integrada en H1/H2 y probada en aislamiento (sin cambiar LEGACY)

- **Prioridad del usuario:** aprovechar información útil de proyectos abiertos e investigar decisiones que incrementen patrimonio neto sin repetir cada pocos minutos pruebas manuales en AI Studio. Se trabajan cambios directamente en `fmaranis/Trading/main`; no nuevo motor, pantalla, proveedor de pago, tarea larga ni GH Actions.
- **Fuente técnica y derechos:** se estudiaron `xang1234/stock-screener` (Apache-2.0, CAN SLIM/SEPA/RS/market breadth), `VladPetrariu/Qullamaggie-breakout-scanner` (MIT, OHLCV/volumen relativo/consolidación, pero paper trading reportado -2,03% tras 51 operaciones) y `LuxAlgo/market-trackers` (MIT/CC0 datos regulatorios demorados). El código incorporado es una implementación original de matemática descriptiva común sobre OHLCV; no copia estrategias privadas ni rankings comerciales. No se instala software externo ni se promueve su backtest.
- **Implementado:** `src/investment/decision/priceVolumeEvidence.ts` es sólo un helper funcional `assessPriceVolumeEvidence` (NO motor decisional): usa `PriceBar` existente, comprueba `provenance === REAL`, rechaza funds sin volumen, barras OHLCV inválidas, muestras insuficientes y día ausente. A fecha de señal calcula `prior20High/Low` sobre 20 sesiones estrictamente anteriores, `relativeVolume50` contra 50 sesiones previas EXCLUYENDO el día, y volumen de consolidación 5/5 estrictamente anterior. `highVolumeBreakout/Breakdown` describe sólo cierre más allá del rango previo con volumen >=2,5× promedio; el umbral se congela **antes de estudiar outcomes** como convención de investigación citada en la sección 2026-11-07, no permiso de orden. Future bars se excluyen por `informationDate`. `institutionalBuyerIdentified` permanece `false`.
- **Integración sin caminos paralelos:** exportado desde `src/investment/decision/index.ts`; `InteractiveInvestmentDecisionCenter` pasa el `candidateGate` ya existente a `MarketUtilityDashboard`. Sólo al activar el interruptor H2 preexistente se calcula el readout H1/H2 para los candidatos `ACCEPTED`: cobertura REAL y ausencias, rupturas al alza/abajo, top8 descriptivo, recuento de rupturas precio-only frente a las confirmadas con volumen 2,5×, elegibilidad de estas últimas, y **conteos reales por causa de veto procedentes de las `entries` YA calculadas** en el gate. Se añade al JSON descargable H2 bajo `priceVolumeEvidence`. Con H2 apagado el helper no se invoca. No recalcula gate, portfolioDecision ni plan por este nuevo dato, no modifica `LEGACY`, `PortfolioCandidateGate`, `InvestmentDecisionEngine`, asignación, alertas, compras, stops, fiscalidad o replay. Los casos USD permanecen research-only; la señal diaria requiere cierre proveedor, no es volumen comprado institucional identificado.
- **Pruebas ejecutadas por el asistente SIN pedir móvil:** entorno Node/TypeScript aislado creado sólo para comprobación de este helper (`/mnt/data/trading-local-check` local a la sesión, NO repo canónico). `tsc --noEmit --strict --target es2022` sobre el helper PASS; 12 pruebas funcionales Node22 PASS (incluida la frontera descriptiva 2,0× frente al 2,5× congelado) (ruptura, sombra intradía, breakdown, prefix/future invariance, zero-volume funds, STATIC/SYNTHETIC fail-closed, historial insuficiente, contracción, OHLC inválido). 1.200 secuencias sintéticas de **unit/property testing**, no investigación con resultados de mercado, también PASS: exclusión de futuro, escala de volúmenes y flags invariantes. El hecho de usar datos sintéticos aquí es válido para GUARDS, no para declarar rentabilidad REAL. Se inspeccionaron contratos GitHub main de integración (helper/export/readout/opt-in/no nueva orden) mediante lectura estática, PASS; NO se ha ejecutado TypeScript de la app completa.
- **Tests guardados en main:** 13 invariantes de volumen `723..735` añadidas al guard existente `tests/portfolioCandidateGate.unit.ts`; caso `1036` añadido a `tests/productSurfaceClosureV1.unit.ts` (superficie 36/36 cuando se ejecute). No se crea test runner ni job nuevos. FALTA `Producto · cierre rápido` backend para verificar `tsc --noEmit` completo, tests integrados y superficie; dejar `INTEGRATION_GUARDS_PENDING` hasta PASS comprobado, no enviar al usuario repetidas solicitudes ni decir que ha pasado.
- **Pregunta económica predefinida, sin backtest aún:** comprobar si volumen relativo/contracción aportan **información predictiva incremental** frente al setup precio-only en rupturas, controlando momentum previo y fuerza relativa al core. Primero contar eventos prospectivos (sin usar discovery actual para reconstituir universo PIT), separando cobertura, señal, gate reach, capital operable y métricas de retorno siguiente `NEXT_OPEN` en 20/60 sesiones después de costes. Comparador igual fecha/universo/moneda: misma ruptura sin confirmación por volumen + core global pasivo. Una muestra seleccionada o interpretada para diseñar la regla es CONSUMED. Antes de outcome confirmar calendario y ventana fresh/blind, sello de definición, tasa de eventos y minimum power. Si no hay datos PIT ni suficientes casos prospectivos, `INCONCLUSIVE` y no hay promoción. La política económica nueva **no existe** y no se debe elegir por hindsight.
- **Rechazado por ahora:** importar robots/agentes completos, usar 13F como señal intradía, autorizar órdenes USD sin costos FX/FIFO, instalar servicios pesados, añadir pantallas y cambiar umbrales de `LEGACY` para que los 13.000 EUR produzcan una compra. La app debe poder elegir no operar, pero su rentabilidad sigue sin demostrar ventaja neta.
- **Estado:** `RESEARCH_FEATURE_COMMITTED / LOCAL_ISOLATED_TESTS_PASS / STATIC_INTEGRATION_CONTRACT_PASS / WHOLE_APP_TS_AND_QUICK_CLOSURE_PENDING / NO_ALPHA_EVIDENCE / PROD_LEGACY_UNCHANGED`. Antes de abrir resultados nuevos no pedir pruebas repetitivas al usuario; ejecutar sólo el job rápido cuando exista backend accesible sin intervención o cuando haga falta un cierre decisivo.

### 2026-11-24 — Cierre del producto primero: causas de NO MOVER DINERO y CI automática rápida

- **Cambio expreso de objetivo:** usuario exige **terminar la app** y dejar de añadir investigaciones/pantallas ni solicitar pruebas manuales constantes. Ésta es la prioridad de producto. El estado a cerrar es la cadena productiva ya unificada (escaneo EUR REAL → gate → decisión → asignación → plan de ejecución neto → registro manual y seguimiento). Rentabilidad superior a índice es investigación independiente; no es excusa para eternizar MVP ni se puede prometer.
- **Bug de guard real corregido:** `tests/productSurfaceClosureV1.unit.ts`, guard 1035, buscaba la antigua secuencia contigua `Math.abs(cashReconciliationGapEur) <= 1 && inferredContributionsEur < 0.005` pese a que el chart había pasado a reconciliar también `investedReconciliationGapEur` en líneas separadas. La condición era una regresión del **test estático**, no del negocio; ahora verifica cada condición por separado e incluye `inferredEvents===0`.
- **Mejora visible de MVP:** `CurrentOpportunityAlertsPanel` recibe el `candidateGate` **ya calculado** en `InteractiveInvestmentDecisionCenter` y transmitido por `MarketUtilityDashboard`. Para `NO MOVER DINERO` con liquidez muestra directamente en la tarjeta principal total realmente evaluado, elegibles y hasta cuatro motivos de veto (cifras de `gate.entries`). Los fuera del Top64 se distinguen, pues no fueron examinados frente a cash/consenso/timing; USD research-only no se llama oportunidad productiva. Se etiqueta correctamente el veto `DOES_NOT_BEAT_CASH` como **momentum histórico 120d**, no previsión de beneficio. Las órdenes siguen derivándose exclusivamente del mismo `portfolioDecision/executionPlan` anterior; no hay re-cálculo ni política paralela. Nuevo guard 1037 en superficie; las 37 invariantes de superficie actuales incluyen 1035/36/37.
- **Cierre sin intervención del usuario:** se añadió `.github/workflows/product-quick-closure.yml` como CI acotada a **cambios de código** en `main`. Sólo Node22, `npm ci`, `tsc --noEmit`, build de producción web/server, guards rápidos de superficie, core, candidate gate, decisión única, plan, cartera y fiscalidad. `timeout-minutes: 8`, cancel-in-progress, permisos read-only; **ningún replay histórico, descarga mercado, TimesFM, job research ni GH Actions larga**. No sustituye replays del backend ni el `ResearchValidationCenter` cuando se requiera probar datos REAL.
- **Evidencia dinámica CI**, primer run `https://github.com/fmaranis/Trading/actions/runs/45449662232` FAIL TS2339 en `MarketUtilityDashboard` por inferencia `unknown` de Map. Se corrigió tipado explícito de `gateByAssetId` y `seriesByAssetId`. Segundo run `https://github.com/fmaranis/Trading/actions/runs/45449807162` **PASS completo** en TypeScript y todas las pruebas rápidas listadas; además se ejecutaron localmente (con fuentes del HEAD vía conector GitHub) los guard 1035, 1036 y 1037 con PASS. Después de este PASS se incorporó `npm run build` a la CI para cerrar también el artefacto de producción: **build PASS** en `https://github.com/fmaranis/Trading/actions/runs/45450232972`: TypeScript, Vite web, esbuild server y guards rápidos superados tras corregir el entrypoint Kronos.
- **No confundir cierres:** quick CI PASS significa estabilidad técnica básica de la versión de repositorio, NO que Cloud Run / AI Studio esté sincronizado, ni que exista una orden rentable, ni que la ventaja económica esté probada. El producto debe poder indicar `NO MOVER DINERO` siempre que los filtros no permitan orden; nunca inventar compras para forzar acción. La fiscalidad, precio, disponibilidad MyInvestor y registration siguen teniendo que verificarse en un smoke real único antes del veredicto MVP listo.
- **Única puerta final pendiente tras CI verde:** comprobar versión desplegada = SHA verde y hacer un **solo smoke funcional** en dispositivo/backend REAL que verifique refresco, órdenes si existen o WAIT si no, cuenta privada, cartera actual, broker/fees/impuestos, flujo de registro manual sin operación previa ficticia. Si no se puede acceder al backend desde herramientas, señalar limitación y pedir una única prueba final, no un bucle. No reabrir ventanas de investigación ni hacer retune de `LEGACY` para cerrar el producto.


**Cierre de build de producción — verificado 2026-11-24**: `npm run build` descubrió que `scripts/kronosStageBDurableStore.mjs`, al ser importado por servidor, contenía dos `await` de primer nivel incompatibles con `esbuild --format=cjs`. Se envolvió exclusivamente la función CLI en `async function runKronosDurableCli()` y se protegió con `typeof import.meta.url==='string'` para que el módulo importado por CommonJS no ejecute IO de CLI. No se modificó `bootstrapKronosDurableState` ni `syncKronosDurableState`, datos research, políticas o cartera. El run `45450232972` mostró **SUCCESS** en TypeScript, build web y servidor, guard superficies 37/37, arquitectura, gate, decisión/plan, cartera/fiscalidad. Esto es un cierre de **código y empaquetado**, no un smoke HTTP de servidor ni verificación de sincronización Cloud Run.

### 2026-11-24 — Auditoría histórica independiente sobre replay archivado (sin replay ni nuevas muestras)

- **Petición explícita:** no abandonar investigación útil, pero acabar cada trabajo y comprobar fiabilidad de decisiones con casos antiguos, haciendo ChatGPT las validaciones en lo posible sin obligar al usuario a pulsar controles constantemente. Se conserva producción `LEGACY`; backtests largos sólo en backend/ResearchValidationCenter, nunca GitHub Actions.
- **Fuente exacta recuperada:** `fmaranis/Trading` rama `replay-results`, `validation-runs/latest-chatgpt-full.json`, blob `5cdb13dbf4bf83fc4b92a6045f361ae5474c4050`, exportada 2026-09-11, `CUSTODIA_ENGINE` mensual 2019-01-01→2022-12-30, capital inicial 13.000 EUR sin aportaciones externas documentadas. Es un replay antiguo **CONSUMED**, distinto del HEAD productivo actual, no prueba económica nueva.
- **Verificación REALIZADA en este chat sobre el JSON completo** utilizando auditor independiente del motor: `1.029` fechas únicas y ordenadas, `1.024` señales de `48` fechas, `18` ejecuciones: 7 BUY / 7 ADD / 4 EXIT, 18/18 parejas señal-orden exactas y fechas posteriores **en primera sesión posterior registrada en la trayectoria**. Diferencia máxima de `equity-cash-invested` ≈1,82×10⁻¹² EUR, suma de posiciones exacta, sin cash negativo; fee 10 EUR; tax estimada 81,62 EUR; max DD 30,8019% replicado.
- **Economía:** motor final 17.572,29 EUR (+35,1714%); benchmark núcleo Vanguard Global archivado 20.365,50 EUR (+56,6577%); **−2.793,21 EUR / −21,4862 pp** frente al núcleo. Motor mejoró drawdown sólo ≈2,9553 pp respecto al drawdown **reportado** del núcleo (33,7572%). Retornos anuales motor: 2019 +16,25%, 2020 +6,49%, 2021 +24,22%, 2022 −12,10% (2022 cero operaciones ejecutadas). En `329` AVOID con timing READY/STRONG sobre `33` fechas, en `30` fechas la trayectoria tenía cash<=5% del patrimonio; son eventos de señal, NO trades potenciales ni evidencia de fallo predictivo.
- **Alcance de certeza:** la exportación **NO contiene barras OHLCV brutas ni manifiesto de fuentes PIT**, por lo que NO se puede certificar causalidad de cada feature, universos con delistings, precio real `NEXT_OPEN`, fills/slippage ni reconstruir independientemente trayectoria benchmark core. Se comprobó aritmética de totales del benchmark, no sus precios. La muestra histórica está consumida y la versión de motor era anterior. `TECHNICAL_LEDGER_PASS / PNL_CORE_UNDERPERFORMED / FULL_CAUSAL_AND_CURRENT_HEAD_REPLAY_UNVERIFIED / NOT_FRESH`.
- **Entregables reproducibles ya incorporados a `main`:** `scripts/auditHistoricalReplayEvidence.mjs` (auditoría read-only de export JSON, no otro motor), `tests/historicalReplayEvidenceAudit.unit.mjs` (12 pruebas adversarias con fixtures, sin backtests), `docs/REPLAY_HISTORICO_AUDITORIA_INDEPENDIENTE_2026-11-24.md` (datos, periodos, limitaciones, protocolo siguiente). Auditor ejecutado sobre el blob verdadero desde el conector GitHub; se evaluó de nuevo tras corregir fallo potencial con `externalCashFlows`: con aportaciones, retornos y comparaciones vs core se marcan N/D en ausencia de medición ajustada por flujos. Reporta aparte fechas de ejecución que caen en la sesión posterior observada y precio `NEXT_OPEN` **no verificable**. Aserciones para descuadres, cash negativo, ficticios trades, taxes, fees y benchmark.
- **CI automática rápida**: `.github/workflows/product-quick-closure.yml` ejecuta exclusivamente `node tests/historicalReplayEvidenceAudit.unit.mjs` como guard junto a TypeScript, build y demás tests; **no** arranca replay ni utiliza Yahoo. Run `https://github.com/fmaranis/Trading/actions/runs/45451516192` **SUCCESS** sobre cambio más reciente de código/pruebas. Documento posterior no alteró la lógica. No declarar PASS de replay actual por el PASS de CI.
- **Próxima puerta económica verdadera (sin más jobs/pantallas):** preflight `tsc` + guards; backend propio ejecuta una prueba REAL causal del HEAD actual con historial reservado o forward-fresh, preservando información `asOf`, fuentes, universo PIT cuando exista y ejecución posterior a señal; comparador núcleo indexado con mismos flujos, costes y fiscalidad. Ejecutar primero casos antiguos de 2020 (caída/recuperación), 2022 (bear), y 2019–2022 para **diagnóstico de defectos**, nunca para retune/promoción porque consumidos. Sin backend accesible por la conexión GitHub actual, no iniciar trabajo largo ni afirmar que se hizo; no pedir al usuario ejecuciones repetidas. `ECONOMIC_ADVANTAGE_NOT_DEMONSTRATED` permanece hasta evidencia fresh/blind OOS.

### 2026-11-24 — Cierre adicional sin intervención: arranque HTTP y fiabilidad de barras de volumen

- **Mandato usuario:** terminar la aplicación desde GitHub con mínima intervención del móvil, continuar la investigación únicamente si produce información útil y evidencia de rentabilidad verificable; pregunta explícita `¿las nuevas herramientas aportan algo?`. Juicio actual: el detector OHLCV de volumen **aporta información incremental descriptiva que ya se muestra con reach/cobertura**, pero **NO hay evidencia nueva de alpha neta** ni promoción a compras. Herramientas institucionales 13F/Form 4 no se integran en producción por sus retardos y falta de prueba de ventaja. El diagnóstico de veto sí mejora usabilidad, y el auditor de replay detecta errores de integridad, no crea rentabilidad.
- **Defecto cerrado en PRICE_VOLUME_EVIDENCE_V1:** barras `1d` Yahoo correspondientes a la fecha corriente pueden ser sesiones **aún abiertas**, especialmente EEUU durante la tarde española. Hasta ahora podían disparar flags `highVolumeBreakout` calculados con volumen intradía parcial y etiquetarse como `REAL_EOD_AVAILABLE`. Se añade estado fail-closed `UNCONFIRMED_DAILY_CLOSE`, con `observedAtUtc` inyectable para test; cualquier barra con `informationDate >= today UTC` se declara NO CONFIRMADA hasta el siguiente día UTC. Es una decisión conservadora research-only (puede demorar confirmación europea del mismo día) hasta que exista sellado real por bolsa/proveedor. El panel H2 distingue explícitamente esos casos de ausencia de OHLCV. `tests/portfolioCandidateGate.unit.ts` añade invariante 736 sin tocar gate productivo ni órdenes.
- **Smoke producción autónomo y barato:** dentro del workflow corto `.github/workflows/product-quick-closure.yml`, tras `npm run lint` y `npm run build`, arranca en localhost el bundle Node de `dist/server.cjs` con `NODE_ENV=production`, alertas desactivadas y sin claves; valida respuesta JSON `GET /api/health`, la entrada canónica `GET /` y `GET /portfolio.html` con sus referencias a bundles. Mata proceso al terminar. **No llama a Yahoo, no ejecuta replay, no inicia órdenes, no expone cartera**. Excluido de backend runtime con credenciales reales y Cloud Run/AI Studio.
- **Pruebas observadas**: ejecución CI `https://github.com/fmaranis/Trading/actions/runs/45452640452` para SHA `b3cb3110ca9b1a4598b84e2d3df41c585d1aa59f`: PASSED en TypeScript, build cliente/servidor, smoke HTTP, guards superficie, arquitectura, replay export independiente (fixtures), candidate gate+volumen y ejecución/fiscalidad. La verificación de CI sigue siendo de **producto local contra código**, no prueba del proveedor REAL ni rentabilidad ni sincronización del despliegue.
- **Estado**: `PRODUCTION_BUNDLE_LOCAL_HTTP_AND_QUICK_GUARDS_PASS / RESEARCH_VOLUME_DAILY_CLOSE_FAIL_CLOSED / LEGACY_UNCHANGED / MARKET_LIVE_APP_SYNC_AND_CURRENT_HEAD_ECONOMIC_REPLAY_PENDING`.
- **Siguiente bloque real**: 1) verificar despliegue al último main y smoke privado sobre proveedor REAL/órdenes manuales; 2) replay causal current HEAD en backend app y benchmark core con mismos flujos/costes, casos consumidos diagnósticos y holdout genuinamente unopened para promoción. **No** pedir ejecuciones repetitivas en dispositivo ni prometer trabajo asíncrono. Si el runtime de AI Studio no está accesible por las conexiones, declarar explícitamente el bloqueo de esa última prueba, no atribuir PASS a lo que no se ejecutó.

### 2026-11-24 — Seguridad de órdenes y trazabilidad de versión compilada

- **Solicitud y objetivo:** el usuario quiere que se continúe directamente en `fmaranis/Trading/main`, sin más rondas de pruebas triviales en el teléfono y sin cerrar la app en falso. Prioridad: producto económico fiable y ejecutable; no motor ni pantallas paralelas. Producción `CORE_ARCHITECTURE_V1` + `LEGACY` y parámetros de señales sin cambios.
- **Defecto P1 de señales desactualizadas, corregido:** `InteractiveInvestmentDecisionCenter.refreshMarket` conservaba `rawScan/scan/candidateGate/result/positionHealth` mientras refrescaba o cuando fallaba el escaneo, dejando órdenes calculadas con precios anteriores visibles bajo una alerta de error. Ahora limpia **antes** de escanear todos esos resultados derivados, bloquea actualizaciones concurrentes con `marketRefreshInFlight` y deja el producto sin órdenes ante un fallo. No borra cartera ni histórico privado. Guard de superficie `1038`; prueba de re-evaluación a través de gate único existente.
- **Defecto P1 de registro de dinero real, corregido:** `portfolioStateExecution.ts` comprobaba sólo `amount > 0`; `NaN` e `Infinity` podían atravesar validaciones e introducir `NaN`/null, cash infinito y participaciones inválidas en la cartera. Se valida explícitamente `Number.isFinite`, cantidades enteras positivas en ETF, comisiones reales no negativas y saldo disponible finito. Un reembolso/traspaso superior al valor del fondo ya no se recorta silenciosamente, sino que falla explícitamente; las acciones desconocidas tampoco devuelven justificante falso. **17 nuevos casos adversarios** añadidos a `tests/portfolioExecutionPlan.unit.ts`.
- **Confirmación manual antes de mutaciones:** `RealPurchaseRegistrationPanel` obliga a marcar confirmación de operación realmente ejecutada en MyInvestor; cambiar importe, títulos o comisión invalida esa confirmación. `PortfolioExecutionPlanPanel` exige lo mismo. Se eliminó el segundo camino de compras estimadas desde el detalle: las compras y suscripciones remiten al único formulario existente con importe real. Ventas ETF, reembolsos y traspasos permiten introducir **importes brutos reales**, y las ventas además títulos y comisión reales, antes de registrar. La fiscalidad mostrada en el plan sigue siendo estimada y puede cambiar tras la ejecución real. Guard superficie `1039` y `1041`. **No se han creado compras ni se ha alterado cartera privada.**
- **No datos ≠ no oportunidades:** `cashOnlyDecision` distingue falta de datos de mercado aceptados de filtros económicos que rechazan valores. Si el escaneo no aporta cotizaciones aceptadas, la confianza pasa a `LOW/0`, se avisa `NO_ACCEPTED_REAL_MARKET_DATA` y no se confunde ausencia de información con rentabilidad superior del cash. El 100% de cash se describe como *liquidez nueva* no como patrimonio total (los fondos existentes permanecen). Guard `1040`.
- **Despliegue verificable sin confiar en mensajes:** `server.ts` respeta `process.env.PORT` con rango validado y default 3000. Smoke CI verifica `PORT=3109`, `/api/health`, `/` y `/portfolio.html`. Nuevo `scripts/writeBuildIdentity.mjs` se ejecuta al finalizar `npm run build`: genera `dist/build-identity.json` desde `GITHUB_SHA` en CI o `git rev-parse HEAD` **solo si el checkout está limpio**, nunca infiere SHA cuando no existe Git. En producción `GET /api/health` expone `buildCommitSha` y `buildProvenance`, o `null/UNVERIFIED_BUILD_SOURCE`; en desarrollo indica `DEV_RUNTIME_UNVERSIONED`. CI exige que el SHA servido por el bundle coincida exactamente con `GITHUB_SHA`. Guard `1042`. Esta etiqueta permitirá contrastar una versión de AI Studio/Cloud Run con el código compilado sin fiarse de capturas antiguas.
- **Guard obsoleto descubierto al ampliar pruebas:** `tests/decisionArchitectureParity.unit.ts` esperaba que el panel principal consumiera `scan + decision` pero no el `candidateGate` que se añadió correctamente en noviembre. Guard actualizado para exigir **el mismo `candidateGate` ya calculado** y mantener la paridad del flujo, no debilitarla.
- **CI real VERIFICADA**: run `https://github.com/fmaranis/Trading/actions/runs/45454776469` PASS tras unificar registro y corregir guard; último run de commit de código `3eebacebf6fdb543bb6142d9e27038a8a71b5454`: `https://github.com/fmaranis/Trading/actions/runs/45455197075`, **SUCCESS 17 pasos**, incluyendo TypeScript, Vite web, esbuild backend, salud HTTP con `buildCommitSha === GITHUB_SHA`, guard superficie **42/42**, arquitectura core, prueba adversaria de export replay, candidate gate y volumen, decisión única, plan monetario, cartera/impuestos, registro MyInvestor, disponibilidad, posición, seguridad privada y paridad de decisión. **No se han ejecutado replays largos en GitHub Actions**.
- **Pendiente de cierre de producto, NO de compilación:** despliegue de esa revisión en el runtime real (AI Studio/Cloud Run) y un único smoke con datos Yahoo REAL, credenciales/cartera privadas y confirmación de registro manual *sin operaciones ficticias*. La lectura futura de `/api/health` debe comparar `buildCommitSha` con el SHA objetivo y mostrar N/D si no hay identidad. Después realizar replay causal del motor **actual** en el backend de la propia app, con benchmark core, flujos/fees y datasets PIT; las ventanas 2020 y 2022 son solo diagnósticas por muestra consumida. Valor predictivo/alpha económico de rupturas por volumen **aún no demostrado**. No pedir al usuario repetidas validaciones, no declarar despliegue ni superioridad rentables mientras no estén acreditados.
- **Estado operativo:** `GIT_MAIN_QUICK_TESTS_AND_PROD_BUILD_PASS / ACTUAL_EXECUTION_INPUT_GUARDED / NO_STALE_MARKET_ORDERS / BUILD_SHA_EXPOSED / PRIVATE_DEPLOYED_SMOKE_PENDING / CURRENT_HEAD_REAL_CAUSAL_REPLAY_PENDING / NO_ALPHA_PROVEN`.

### 2026-11-24 — Vista Preview desactualizada y comprobación del artefacto servido

- El usuario facilitó la pantalla de cartera tras sincronizar AI Studio. La vista aún mostraba las etiquetas antiguas «Evolución real registrada» y «Interés abonado», que no corresponden a `PortfolioEvolutionChart.tsx` de main (contrastado en `a733c95`), y un histórico incompatible con el patrimonio actual. El código canónico ya contiene la conciliación fail-closed y el diagnóstico de causas del gate. No se conoce la causa exacta del desfase de Preview: puede ser checkout/build distinto, caché o sincronización incompleta. No tocar ni reconstruir por conjetura el ledger privado.
- Correcciones acotadas: `server.ts` (`fa5e33e`) aplica `Cache-Control: no-store` a navegación HTML y salud, sin desactivar caché normal de módulos y assets; `.github/workflows/product-quick-closure.yml` (`9a43db0`) incluye cambios del servidor raíz y entradas HTML y comprueba cabeceras del servidor compilado, presencia en los bundles del texto de conciliación y diagnóstico de candidatos, y ausencia de la etiqueta antigua de interés abonado. No cambia política, parámetros, cartera, rutas de decisión ni replay.
- Estado: cambios publicados; comprobación CI de esta revisión aún no acreditada. No confundir con PASS de `3eebace`. No hay acceso al Preview privado de AI Studio mediante el conector GitHub, ni se ha confirmado su actualización. La corrección de caché elimina una causa potencial, no garantiza que AI Studio haya desplegado main. No se han hecho nuevas operaciones ni replays. Evitar solicitar nuevas rondas al usuario: si es imprescindible actualizar el entorno, una sola sincronización/recarga y comprobar que el histórico no conciliado no se presenta como rentabilidad real. El cierre económico sigue pendiente de replay causal REAL del motor actual.

### 2026-11-24 — Confirmación de conciliación en Preview y diagnóstico de entrada

- La nueva salida facilitada por el usuario confirma que la gráfica corregida está efectivamente visible: patrimonio reconstruido = patrimonio vigente, liquidez reconstruida = liquidez registrada, aportación neta sin duplicación, resultado no realizado coherente y sin interés supuesto. También aparece explicación de veto del mismo gate. **Smoke visual de conciliación y decisión sin órdenes PASS**, no se afirma SHA exacto de despliegue, vigencia de todas las cotizaciones ni validación de registro de operación real. No persistir los importes, posiciones ni otros datos privados del usuario en este archivo.
- El gate aplica en orden exclusiones por datos, autorización EUR, shortlist, disponibilidad de consenso, hurdle de cash, consenso y timing. La salida tenía 51 `ENTRY_TIMING_WAIT`: esos candidatos superaron los filtros económicos anteriores, no se prueba que esperar haya sido mejor. El timing evalúa tendencia larga, extensión, riesgo y setup breakout/pullback/continuación; no retunear con observación de hoy.
- Se detectó un error de semántica del contador del panel: restaba los excluidos por shortlist pero incluía los rechazos de scanner y USD no autorizados entre los económicamente evaluados. `964ed0f` separa esos conteos leyendo el mismo gate y las filas originales del scan; no cambia selección, timing, FX, sizing ni órdenes. CI de este cambio no confirmada.
- Los rechazos USD muestran falta de FX causal para 2025-04-21 en el histórico solicitado, no prueban falta de cotización del día actual. `usdEurConversion.ts` exige close REAL anterior, máximo 5 días, falla cerrado; no relajar ni rellenar con futuro. USD sigue research-only, no causa un veto a EUR; comprobar barras originales del proveedor antes de modificar conversión.
- Siguiente prioridad: replay actual causal sobre casos antiguos para diagnóstico, con comparador core y contabilidad equivalente, y después holdout reservado para cualquier cambio. No más iteraciones cosméticas ni repetir quick closure en móvil. La CI más reciente y el replay actual aún no están acreditados; superioridad económica y ejecución real no verificadas. No lanzar replays por GitHub Actions.

### 2026-11-24 — Pruebas pequeñas de integridad precio-volumen y siguiente validación económica

- El usuario autoriza que ChatGPT haga directamente las pruebas pequeñas y que los cálculos históricos largos se ejecuten en el backtest integrado de la aplicación. Se revisó HEAD y el helper existente `PRICE_VOLUME_EVIDENCE_V1`; no se añadió motor, pantalla ni nueva política.
- Prueba adversaria reproducida sobre el código exacto de `priceVolumeEvidence.ts` obtenido de GitHub, ejecutando su función con eliminación mecánica de anotaciones TypeScript en el entorno JS del asistente, con fixtures controlados (no cotizaciones REAL). Antes del fix, reloj de observación inválido devolvía `REAL_EOD_AVAILABLE`; overflow de media de volumen devolvía ratio 0 y contracción NaN como observación válida. `493cf4f` exige reloj UTC válido y valores derivados finitos y positivos; no cambia umbral congelado 2,5×, ventanas, reglas de gate, producción LEGACY ni fechas de ejecución.
- Después del fix: 18 comprobaciones aisladas PASS, incluidas 250 mutaciones de barras futuras con señal anterior idéntica y 100 escalados positivos de precio/volumen invariantes. También se comprobó umbral exacto 2,5× vs 2,499× con mismo precio, ruptura intradía sin cierre, dirección bajista, cierre diario pendiente, procedencia, fondos, duplicados y cobertura. `de872ae` incorpora siete guards reproducibles (737–743) en el test existente `tests/portfolioCandidateGate.unit.ts`. No se ha ejecutado TypeScript completo ni se ha confirmado CI de estos commits; el ensayo aislado no sustituye ese gate.
- Próximo análisis de investigación: medir aporte incremental del volumen respecto a ruptura de precio sin confirmación de volumen, con especial atención a candidatos que pasan cash y consenso pero quedan WAIT. Evaluar primero cobertura, señal y resultados posteriores causales frente a core (sin confundir señal con orden), después reach y resultado económico neto en el backtest integrado. Congelar protocolo, universo PIT, horizontes, comparadores y criterios antes de abrir muestra reservada; datos antiguos consumidos sólo para diagnóstico. No cambiar parámetros ni autorizar compras por este resultado técnico. No ejecutar replays largos en GitHub Actions.
- Estado: `ISOLATED_PRICE_VOLUME_TESTS_PASS / FULL_CI_UNVERIFIED / ECONOMIC_VALIDATION_PENDING`. Sin acceso a runtime privado de AI Studio desde GitHub, no se ha ejecutado replay real ni demostrado mejora de rentabilidad. No pedir al usuario repetir pruebas unitarias.

### 2026-11-24 — Piloto histórico precio-volumen y cierre de CI

- CI de `de872ae` (run 45472900230) falló en TypeScript, no en señal: `CurrentOpportunityAlertsPanel.tsx` línea 123, Map inferido como unknown. Se corrigió con tipado explícito del Map en `ff109f7`; no altera criterios ni órdenes. Run https://github.com/fmaranis/Trading/actions/runs/45473182978 **SUCCESS** (TypeScript, build, smoke HTTP y todos los guards rápidos, incluyendo los nuevos guards 737–743 de volumen). No se hicieron replays largos en CI.
- Se ejecutó un piloto exploratorio read-only externo, NO validación REAL oficial del motor. Fuente histórica publicada de terceros: https://github.com/doyancha/stock-price-analysis-time-series-python/tree/main/individual_stocks_5yr (dataset S&P 500 de Cam Nugent). Copias históricas `STATIC_REFERENCE` no auditadas frente a proveedor primario; nunca etiquetadas REAL ni importadas en la app. Selección previa a lectura de outcomes de diez acciones representativas de sectores: AAPL, MSFT, IBM, JPM, XOM, JNJ, KO, WMT, CAT, GE. 1.259 barras por activo (2013-02-08 a 2018-02-07), 12.590 total. Validación de fecha, orden único, ticker, volumen positivo, OHLC finito y coherente PASS en los diez ficheros. No se certifican splits, dividendos, composición PIT ni ajuste de precios.
- Definición congelada antes de leer las barras: tras 50 sesiones anteriores, breakout si close[t] > max(high[t-20:t-1]); volumen relativo = volume[t] / mean(volume[t-50:t-1]); grupo alto si >=2,5, control <2,5. Sin ajuste posterior. Entrada hipotética open[t+1], resultados close[t+20]/open[t+1]-1 y close[t+60]/open[t+1]-1, ambos sobre el mismo universo de eventos con 60 sesiones posteriores disponibles. MAE20 = min(low[t+1:t+20])/open[t+1]-1. Se replicó la definición matemática, no se invocó helper productivo que requiere provenance REAL. Diagnóstico de señal, no estrategia de trading: no se aplicó gate, sizing, cash, comisiones, impuestos, FX, dividendos ni benchmark core. Se excluyó el tail sin 60 sesiones.
- Resultados brutos (todas las rupturas): 44 con alto volumen / 859 controles; media 20d +1,610% / +0,524%; mediana +1,553% / +0,322%; win 65,909% / 53,551%; media 60d +4,902% / +1,917%; mediana +3,955% / +1,916%; win 68,182% / 60,186%; MAE20 medio -3,044% / -3,423%. Alto volumen sólo 4,87% del total (44/903).
- Sensibilidad predefinida: retener primera ruptura por ticker y no otra dentro de las siguientes 19 sesiones, sin usar grupo ni outcome para selección. 17 alto volumen / 247 controles; media 20d +1,638% / +0,758%; win20 64,706% / 55,870%; media 60d +4,121% / +2,262%; win60 64,706% / 60,729%. No elimina solapamiento a 60d ni correlación transversal. Por activo, diferencia media a 20d positiva en 4 de 9 con ambos grupos, y a 60d en 7/9; XOM no tuvo ruptura con alto volumen. No afirmar efecto universal ni significación estadística.
- Blobs de CSV (ticker -> Git SHA): AAPL 79ff2de4ce70e5504782c3fa28cffc59a92a213b; MSFT 2c12feee4f6261247704354ce883ece0ded02b6b; IBM 63a9bccc720d01086734b38509d2336612fc1915; JPM 27f35a0fa1161552ab9ac514a31f0d11b3925b14; XOM d7799b2c58d803cc691f1fd3358f3876c3120cdb; JNJ aa1f28afc35026d417e3d3f6b1d3cb320f3de324; KO 3813150126fcbf43903faa396aceea05eef42fc1; WMT c3a80142936702ad640baa95de532cf41867a273; CAT d056c146b5e5d61e73929059fe41dbc184c7f0db; GE 0ffaef7c805485fbb66943251fd32ae7cafe0d1a.
- Veredicto `PROMISING_EXPLORATORY_VOLUME_INCREMENT / NOT_REAL_PROJECT_VALIDATION / CONSUMED / NO_PROMOTION`. Selección pequeña estadounidense de supervivientes y una sola era, datos secundarios, escasez de eventos, dependencia, sin core ni costes: no permite aprobar una política o trasladarla a EUR. No ajustar 2,5× tras ver la muestra. Próximo paso de fondo: en el backend/replay canónico, evaluar incremento predictivo REAL en candidatos que ya pasan cash y consenso pero están WAIT, con gate congelado, datos causales PIT y core comparable, distinguiendo precio-only, volumen alto y cobertura ausente. Antes de abrir muestra reservada fijar horizonte, grupos, reach, evaluación por activo/periodo y criterios; sólo luego diseñar política económica separada y confirmar fuera de muestra. No nuevo motor ni job por este piloto.

### 2026-11-24 — Diagnóstico condicionado a cash/consenso y veto temporal

- Continuación del piloto externo anterior, **MISMA MUESTRA CONSUMIDA**, no confirmación independiente. Se reutilizaron los mismos diez CSV secundarios y sus blobs registrados arriba, sin cambio de umbrales. Se ejecutaron en entorno JS aislado las funciones de `StrategyConsensusEngine.assess`, `EntryTimingEngine.assess` y los cálculos de momentum/volatilidad del scanner, eliminando anotaciones TypeScript mecánicamente; blobs fuente respectivamente 1562f219a073d31f4ff107cbab33f43aa4a4a25d, dd99821d797da27861f9e64956a2c840c3dc1beb, 7af888b73f76492522ae58b57fd66731d4516346. Hurdle de cash 0% conforme a DFR BCE con suelo 0 en todo el periodo; se replicó proxy bruto anualizado 120d para datos finitos, no se invocó la contabilidad de cash. Se usó prefijo causal por activo, 253 barras mínimo para retorno 252d y 60 sesiones futuras sólo para medir outcomes. Se condicionó a cash PASS, consenso BUY sin structuralDowntrend y timing WAIT vs ENTRY_READY/STRONG. No se invocó gate completo (datos USD secundarios, sin conversión EUR ni shortlist/PIT, explícitamente no ejecutables); no se etiquetaron los CSV REAL. No se ha corrido el motor de cartera, ni cambiado políticas ni simulado órdenes.
- 9.470 observaciones activo-fecha con horizonte 60d; cash rechaza 3.563, consenso 187, pasan ambos 5.720; de ellas WAIT 4.154 (72,62%), READY/STRONG 1.566. Dentro de WAIT, 215 rupturas por close > max high de 20 previas, 22 con volumen >=2,5 veces media de 50 anteriores, 193 por debajo de 2,5; 3.939 sin ruptura. Alto volumen sólo 22/4.154 (0,53%) de WAIT, 37/5.720 (0,65%) de candidatos tras cash+consenso, 15/37 ya pasan timing. No atribuir a volumen capacidad de resolver masivamente el reach.
- WAIT, alto volumen/control precio: n 22/193; media20 +2,920%/+0,425%; win20 77,273%/50,777%; media60 +5,657%/+4,160%; win60 63,636%/70,466%; MAE20 medio -1,962%/-3,231%. WAIT sin ruptura n3939, media20 +1,011%, win20 58,746%, media60 +3,185%, win60 64,585%. READY/STRONG alto volumen/control precio n15/339, media20 +1,606%/+0,755%, win20 66,667%/57,522%, media60 +4,747%/+2,451%, win60 73,333%/64,307%. READY/STRONG sin ruptura n1212, media20 +0,838%, media60 +3,221%. Son retornos brutos desde siguiente apertura a cierre t+20/t+60, no alpha vs core, ni PnL de estrategia.
- Sensibilidad por ticker retiene primera ruptura WAIT y descarta posteriores dentro de 19/59 sesiones sin seleccionar según grupo/outcome. 20 sesiones separación: alto/control n15/76, media20 +2,312%/+0,279%, win20 73,333%/51,316%, media60 +5,633%/+2,341%; 60 sesiones separación n12/50, media20 +2,777%/-0,168%, win20 75%/48%, media60 +9,149%/+1,820%. Sensibilidad post-hoc por concentración, sin JPM: n18/165, media20 +1,835%/+0,599%, win20 77,778%/52,121%, media60 +4,484%/+4,318%. No inferencia estadística ni garantía de generalización; selección post-hoc no es validación.
- 17/22 rupturas WAIT de alto volumen marcadas tooExtended; 5 no, una con reasons vacío por sólo 2 votos favorables (pasa consenso BUY pero timing exige 3). Estrato explicativo post-hoc de setup BREAKOUT_CONFIRMATION, tooExtended y >=3 votos: alto/control n15/84, media20 +4,015%/+0,904%, win20 86,667%/53,571%; media60 +6,750%/+6,841%, win60 60%/79,762%. No es una regla candidata congelada ni justifica retirar veto de sobreextensión; informa hipótesis de señal a corto plazo, con horizonte largo ambiguo.
- Veredicto: `PROMISING_SHORT_HORIZON_CONTEXT / VERY_LOW_REACH / CONSUMED / NO_POLICY_PROMOTION`. La nueva hipótesis es comprobar si volumen aporta información incremental cuando timing veta una ruptura por extensión, pero no optimizar esta muestra, no sustituir el filtro ni autorizar compra. Siguiente trabajo: protocolo pre-outcome para diagnóstico causal con universo PIT EUR/benchmark core comparable dentro del flujo existente; fijar comparación primaria, horizontes y control de clustering, exigir reach y confirmación externa; separar eventual política económica. Aún sin acceso al runtime ni fuente REAL certificada desde chat. No nuevo job/motor ni modificación de producción en esta iteración; el PASS CI anterior sigue correspondiente al código ff109f7.

### 2026-11-24 — Integración del diagnóstico precio-volumen en el replay canónico

- Se añadió `summarizeReplayWaitPriceVolume` a `src/investment/decision/priceVolumeEvidence.ts`, sin otro scanner, motor, allocator ni política. El worker del replay histórico progresivo llama al diagnóstico **después** del cálculo CORE_ARCHITECTURE_V1 / LEGACY y **antes** de compactar el ledger de señales. No se activa para HOLD_ONLY. El campo opcional `researchPriceVolumeOutcomes` viaja con el resultado y se guarda en el resumen de la sesión/export existente; no hay pantalla ni job de replay adicional.
- Protocolo descriptivo fijado antes de observar nuevos resultados: universo EUR consultado por el replay existente; filas originales únicas AVOID+WAIT no ejecutadas (no todas las filas del gate, ni posiciones ya mantenidas); excluir EUNL como candidato porque es comparador fijo. Exigir barras diarias REAL, EUR, fechas ordenadas y únicas, OHLCV causal válido y barra exacta en fecha de señal; los fondos sin volumen fiable y falta de datos quedan en cobertura no disponible, no en grupo negativo. Ventanas congeladas 20 máximos previos / 50 volúmenes anteriores / umbral 2,5×. Grupos HIGH_VOLUME_BREAKOUT, PRICE_ONLY_BREAKOUT y NO_BREAKOUT. Horizonte primario 20 sesiones, secundario 60. Entrada hipotética próxima apertura y salida cierre de la sesión t+h, sin crear órdenes. Comparador fijo EUNL.DE en EUR, misma fecha exacta de entrada/salida y REAL; no sustituir ni rellenar si falta, exceso N/D. No se mide rentabilidad neta ni se equipara retorno bruto de precio a total return. Separación por activo de 20 sesiones, seleccionando primera ruptura sin mirar grupo ni resultado; no resuelve dependencia entre activos o solapamiento a 60d. Cada horizonte informa N madurado y N con benchmark, no penaliza resultados todavía no observables.
- Añadidos seis guards 744–749 al test existente de candidatos: denominador/cobertura/procedencia, NEXT_OPEN y referencia exacta, no mutación, referencia ausente, censura de horizontes y huecos de calendario. Commits de código desde b62c37f hasta 4e66e7d. La CI rápida de 4e66e7d se encuentra en https://github.com/fmaranis/Trading/actions/runs/45474646232; no declararla PASS sin confirmar su conclusión. No se ha ejecutado replay largo en GitHub Actions ni en runtime privado.
- No se abre holdout formal: el resultado del próximo replay ordinario sigue siendo diagnóstico de señal con el sesgo de supervivencia del catálogo histórico actual, y su frecuencia/periodo determinan reach. No utilizar como evidencia de promoción o retuning. Para confirmación independiente se requerirán universo point-in-time, ventana preregistrada, cobertura adecuada, comparador y política económica congelada. Siguiente ejecución útil: replay ordinario CUSTODIA_ENGINE con frecuencia DAILY para observar la señal por sesión, preflight rápido PASS, intervalo histórico explícito y export completo; sin modificar producción. El diagnóstico se calcula dentro del worker existente, no mediante un segundo replay. El próximo análisis debe separar ventaja predictiva, cobertura y reach de la posterior monetización.

### 2026-11-24 — CI verde y entrega de ejecución diagnóstica al replay

- Run 45474646232 de código 4e66e7d verificado SUCCESS, 17 pasos, incluido TypeScript, build, smoke local, guards de superficie, arquitectura, export histórico y candidatos/volumen (744–749 incluidos). Sin replay largo en CI.
- Comprobada la cadena de exportación: worker calcula `researchPriceVolumeOutcomes` antes de compactar, HistoricalReplayProgressivePanel conserva ese campo en summary de la sesión, HistoricalAuditJsonControls mantiene summary al normalizar y publicar/exportar. No se necesita otra pantalla ni otro job.
- Siguiente ejecución única propuesta al usuario: replay histórico auditado existente, desde cero, Motor Custodia, capital simulado 13.000 EUR, riesgo MEDIUM/horizonte 3 años si configurables, fecha 2021-01-01, duración 24 meses, DAILY, cash histórico BCE suelo 0, sin aportaciones, automático, tramo 365 días para limitar recálculos acumulativos. Ventana de diagnóstico consumida (subida y caída de 2021–2022), NO holdout ni aprobación de cambio de política. Evitar reanudar una sesión antigua sin diagnóstico. Guardar + publicar para ChatGPT al terminar; revisar JSON completo de replay-results y summary.researchPriceVolumeOutcomes. El worker del replay progresivo requiere sesión de la app activa; el asistente no tiene acceso a su runtime privado ni ejecutó este cálculo. El usuario sólo debe intervenir para esta ejecución larga, no para repetir guards o pruebas de código. Producción sin cambios.

### 2026-11-24 — Auditoría del replay DAILY 2021–2022 y protección de exportación

- El usuario ejecutó y publicó el replay; JSON completo en replay-results `validation-runs/latest-chatgpt-full.json`, blob a21c4f5c3091176c42d519b0332ed834b0c03a3a, export 2026-11-24T20:03:57.721Z, resumen blob 28b56ca9c0f0d6502701b934de96d1385a251cf7. Capital simulado 13.000 EUR, desde cero, BCE histórico, DAILY, 514 decisiones, 516 puntos, 32 fills, 4.547 señales compactadas. Motor 13.514,45549 (+3,95735%), core 14.994,85961 (+15,34507%), cohorte primera señal mantenida 13.573,82966 (+4,41407%). Diferencia aritmética -1.480,40412 = -1.421,02995 (cohorte vs core) -59,37417 (motor vs cohorte); no causalizar esta identidad ni atribuirla sólo a ESG. Comparador core usa close inicial 2021-01-04, cohorte usa fills posteriores, asimetría explícita. DD motor 19,62325% vs core 16,89991%; 2021 termina 16.312,50 y 2022 13.514,46. Exposición invertida día 1 94,76%, cash medio 5,2314%, no es un fallo de despliegue inicial. Todas las ejecuciones posteriores a señal, IDs únicos, reconciliación de path equity-cash-invested <1e-9 EUR. Tres satélites cerrados neto -171,7562 EUR, ESG cerrado +883,0391, Global abierto -198,8323, suma +512,4506 frente al +514,4555 total (diferencia compatible con cash, no certificación fiscal). 13 compras <150 EUR suman 89,4496: diagnosticar viabilidad, no cambiar política sólo por muestra consumida.
- Auditoría core: 342 fechas HEALTHY, 170 DEGRADED, 1 BROKEN, 1 NONE. Selección inicial ESG score 25,9077 vs VWCE 25,0364 y Vanguard Global 19,8393; 2022-10-12 reemplaza ESG por Vanguard Global con 4/4 candidatos unhealthy, score -22,6989, cashPasses false. Es política intencional de DYNAMIC_CORE_SELECTOR_V1: mantiene exposición con mejor disponible si incumbent BROKEN aunque ningún sano. La explicación de transferencia/top-up lo llamaba sano incorrectamente. Se corrige el texto, sin cambiar importes, scores, reglas o autoridad. Se incorpora guard del escenario weak en suite rápida.
- El bloque researchPriceVolumeOutcomes NO está presente en ninguno de los dos JSON publicados. Se inspeccionó cadena actual: worker, panel, normalización cliente y servidor preservan el campo; no se puede determinar SHA de runtime del replay publicado ni localizar exactamente la pérdida (posible Preview anterior o worker desactualizado). El ledger compacto contiene 2.305 AVOID/WAIT pero conteo original WAIT 11.655 incluye otras acciones; carece de barras completas y no permite reconstruir el diagnóstico. No inventar resultados, no repetir el replay al usuario ahora. Se añade handshake de versión compartida worker/panel antes de RUN y comprobación del bloque antes de aceptar nuevos checkpoints CUSTODIA; respaldo del informe en auditExtensions del carrier y recuperación en normalizador de exportación. HOLD_ONLY no exige resultados. No se modifica sesión privada ni publicación antigua. La validación rápida de este cambio aún no está confirmada.
- Resultado económico del motor en esta muestra consumida: FAIL frente al core, mayor drawdown. No evidencia contra la señal de volumen: no intervino en órdenes y su informe falta. Prioridad siguiente: diagnosticar elección de core y coste de oportunidad del capital ya invertido, diseñar política económica sólo tras evidencia y pre-registro, sin volver a retocar thresholds de la muestra. Mantener LEGACY y cadena única. No pedir otro replay hasta asegurar captura correcta y definir conjunto de comparaciones útiles.

### 2026-11-24 — Core: auditoría de selección y comparabilidad del benchmark

- Relectura directa del JSON completo archivado (blob a21c4f5c3091176c42d519b0332ed834b0c03a3a). Precio implícito desde unidades de fills y valor de posición: ESG 262,34671 EUR el 2021-01-05, 344,19049 el 2021-12-31 y 283,54340 el 2022-10-12 (última valoración antes del traspaso); Global 34,85560 el 2022-10-13 y 34,33200 al final. No son una fuente independiente. El JSON no conserva todas las cotizaciones simultáneas ni tras cada liquidación. Motor 2021 +25,48%, 2022 -17,15% sobre equity al cierre de 2021; ESG inicial 81,3%, posteriormente ~95%. 13 microcompras suman 89,45 EUR; no explican la brecha de 1.480 EUR.
- Contraste externo por ISIN y años naturales: Onvista ESG IE00B5456744 +29,74% (2021), -17,88% (2022), compuesto +6,54%; Renta 4 y Onvista Global IE00B03HD191 +30,98%, -12,85%, compuesto +14,15%. Fuentes https://www.onvista.de/fonds/VANGUARD-ESG-DEVELOPED-WORLD-ALL-CAP-EQUITY-INDEX-FUND-EUR-ACC-Fonds-IE00B5456744 y https://www.r4.com/productos-inversion/fondos/fichas/IE00B03HD191 . Diferencial externo real, no certifica NAV diario ni cuantifica atribución causal exacta. Benchmark existente entra al cierre del 04-01-2021, motor compra 05-01; no equiparar fechas ni retornos anuales.
- Selector auditado: rawScore momentum 20/60/120 ponderado 0,20/0,35/0,45 menos penalización vol/DD; composite = rawScore + 5*consensus + 0,5*clamp(excessCash,-20,20). Incumbent HEALTHY retiene por inercia, DEGRADED no fuerza venta, BROKEN puede trasladar al mejor disponible incluso débil. Hipótesis de desalineación de horizonte entre features tácticas y exposición estructural, no prueba de mala política general. No fijar Vanguard ni retunear scores. Se recuperaron los antecedentes y DUPLICATE_STOP: no repetir core-relative momentum, ranking, quality, profitability, sector leadership ni Forward Risk.
- Cambios ce0b8a9–83259bf: benchmark anterior conserva convención y orden fijo de referencia, exige core canónico (incluida identidad research explícita), catálogo/serie EUR, REAL, ticker coincidente, frecuencia diaria, fechas ordenadas no duplicadas y cierre positivo finito. No fallback global no clasificado. Nuevo campo `matchedCoreBuyHoldAudit` RESEARCH_ONLY del mismo wrapper de replay: todas las alternativas estructurales en fecha exacta posterior a primera decisión determinada por referencia existente y misma fecha final exacta, NEXT_NAV fondos / NEXT_OPEN cotizados; bruto sin costes, impuestos o demora operativa real; datos ausentes N/D, sin relleno; no aplicable con cartera inicial explícita o flujos externos. Se conserva en summary y carrier de auditoría. No se cambia decisión, pesos, ejecución, motor ni pantalla.
- Tests de fixture en tests/coreBenchmarkAudit.unit.ts incluidos en CI rápida: fechas, convención, exclusión non-core, ausencia, SYNTHETIC/STATIC_REFERENCE, USD, duplicados, ticker, flujos y export. Run 45493090941 in_progress en la última consulta; no declarar PASS hasta confirmación. No se ejecutó nuevo replay ni se abrió muestra; usuario no necesita repetirlo. Próxima investigación: separar selección estratégica (diversificación, costes, tracking, fiscalidad y estabilidad) de timing táctico. Congelar protocolo antes de holdout. LEGACY intacto, señales de volumen/Forward Risk research-only.

### 2026-11-24 — Prioridad corregida por el usuario: valor incremental de información nueva

- El usuario recuerda explícitamente que el core ya fue estudiado y rechaza repetir tests del core sin demostrar antes la aportación de la nueva información. Se consulta el inventario antirrepetición `docs/INVESTMENT_EDGE_RESEARCH_LEDGER_AND_NEXT_GATE_2026-10-25.md` y los resultados posteriores. **DUPLICATE_STOP** para otra investigación de selección/core/ranking ya estudiada; mantener el core como referencia, no nuevo objetivo de optimización.
- Se retira íntegramente el último bloque experimental de comparación de cores (ce0b8a9–83259bf), incluida la modificación de elegibilidad del benchmark y su guard nuevo. Run 45493090941 FAIL al activar un guard antiguo que exigía FORWARD_RISK_FORECAST_V1, retirado previamente; no es un fallo económico. Se restaura el árbol de código de 52f19b4 (CI anterior SUCCESS) sin eliminar esta documentación ni resultados históricos. No se altera LEGACY, el selector, el diagnóstico de volumen ni el handshake/guard de exportación existente. No afirmar PASS de una nueva CI hasta comprobarla.
- Única prioridad experimental actual: medir aporte incremental de precio-volumen (ruptura con volumen >=2,5x vs la misma ruptura sin volumen alto), particularmente cuando timing rechaza una oportunidad. La evidencia exploratoria estadounidense de la muestra consumida de 2013–2018 (22 WAIT alto volumen, 77,27% positivos a 20 sesiones vs 50,78% control) no es confirmación independiente, tiene reach bajo y no mide ventaja económica neta. No retunear parámetros. El replay 2021–2022 sólo midió LEGACY y omitió `researchPriceVolumeOutcomes`; no prueba la señal. El JSON archivado carece de OHLCV completo, por lo que no es posible recuperar el informe retrospectivamente de ese archivo.
- Antes de un nuevo replay completo: buscar/confirmar disponibilidad de muestra independiente con OHLCV fiable y comparador EUR, verificar alcance real y evaluar información incremental con el protocolo congelado existente (20 sesiones primario, 60 secundario, señal causal y comparador de fechas exactas, control de solapamiento y cobertura). No abrir resultados de otras líneas archivadas, no crear indicador/pantalla/job nuevo ni otra política hasta tener evidencia. Si se obtiene evidencia favorable, evaluar por separado traducción económica con exposición, costes y fiscalidad, y confirmación OOS. Si falta cobertura suficiente, INCONCLUSIVE. No pedir al usuario repetir el replay anterior ni sincronizar por este rollback.

### 2026-11-24 — Réplica externa de señal precio-volumen WAIT: ventaja primaria no confirmada

- Sin nuevo replay ni modificación de código/política. Fuente secundaria `STATIC_REFERENCE` (Yahoo vía yfinance según README): https://github.com/yennanliu/finance_data/tree/0ccd0a0a2fd5ff4cb94f18d3d42657d37bd958ec/data/prices . Se seleccionó por metadatos antes de abrir outcomes el conjunto AMD, AMZN, AVAV, AVGO, GOOG, INTC, KTOS, META, MRVL, MU, NVDA, ORCL, TSLA, TSM, VST, WDC; referencia fija VTI misma fuente USD, no EUNL EUR. Distintos activos y periodo que piloto 2013–2018; no holdout blind/PIT del proyecto, muestra de supervivientes sesgada a tecnología/crecimiento. VST excluido por 1 fila OHLCV inválida, sin reemplazo; 15 acciones + VTI, 2.288 filas por serie 2016-11-23 a 2025-12-31. Comprobaciones OHLCV, fechas ordenadas únicas, volumen positivo para series aceptadas; no auditoría independiente de ajustes/dividendos/splits. SHA de commit fuente fija todos los CSV. VTI no es core productivo ni comparable EUR; no afirmar fuente REAL certificada.
- Réplica de las mismas funciones aisladas StrategyConsensusEngine.assess, EntryTimingEngine.assess, scanner momentum/volatilidad (blobs registrados en piloto), stripping mecánico de anotaciones TS. Mismo cash proxy nominal 0% que piloto para reproducibilidad, NO BCE histórico de este periodo ni fiscalidad. Prefijos causales, 252 barras previas, periodo de señales desde 2019-01-01 con horizonte común 60 sesiones hasta fin 2025, sin incluir los últimos 60 días bursátiles. Excluir ventanas que cruzan split declarado en [t-252,t+60] para evitar contaminación de series: filtro de calidad ex post incluye datos futuros, por lo que NO es regla causal operable y puede sesgar resultado. No invocar gate completo ni asignador; USD research-only. WAIT tras BUY consenso y sin structuralDowntrend, ruptura close > max high 20 previas, volumen >=2,5x mean 50 previas, sin retuning. Retornos brutos desde próxima apertura a cierre t+20/t+60, exceso vs VTI en fechas exactas de entrada/salida. Sensibilidad separación 20 y 60 sesiones por activo sin mirar grupo/outcome.
- 25.500 situaciones con warmup y horizonte; 2.407 excluidas por ventana split, 13.021 cash+consenso, 10.902 WAIT, 2.119 READY, 916 rupturas WAIT, 113 alto volumen (1,04% WAIT) y 803 precio-only, cero desajustes de fecha benchmark. Primario 20d: alto/control media bruta +2,118%/+3,089%; win 46,903%/59,153%; exceso vs VTI +0,920/+1,895 pp; beat 45,133%/52,802%; MAE20 -8,690%/-7,361%. Secundario 60d: media +5,204%/+6,551%; win 61,062%/61,395%; exceso +4,157/+3,909 pp; beat 58,407%/54,919%.
- Separación 20d: n39/261; win20 48,718%/57,471%; exceso20 +2,421/+1,266 pp; exceso60 +9,778/+3,684 pp. Separación 60d: n22/159; win20 45,455%/55,346%; exceso20 +0,241/+0,877 pp; exceso60 +9,075/+3,018 pp. Resultado 20d dependiente de agrupación, hit-rate inferior en todas las sensibilidades; a 60d indicio en subconjuntos pero no autoriza cambiar horizonte primario ni promoción. Por año, diferencia de exceso20 favorable sólo 2020 (1/7); por activo favorable AMD, INTC y TSLA (3/15). No inferencia estadística, dependencia transversal/temporal, retornos brutos sin gastos.
- Veredicto `PRIMARY_INCREMENT_NOT_REPLICATED / SECONDARY_MIXED / LOW_REACH / NO_PROMOTION`. Se mantiene descriptor de volumen research-only, no autoriza bypass WAIT, no bajar 2,5x ni escoger 60d post-hoc. No reabrir core ni repetir backtest general. Siguiente hipótesis distinta: contracción previa y/o ruptura bajista con volumen, con definición y muestra fijadas antes de outcomes, revisar si aporta señal incremental sobre precio/consenso, separar cobertura/alcance de monetización. Validación europea REAL pendiente, no pedir al usuario otro replay ahora.

### 2026-11-24 — Diagnóstico de ruptura bajista con volumen: continuación vs recuperación

- Nueva pregunta, no nueva política: ¿aporta el volumen incrementalmente información de continuación bajista en rupturas de mínimos 20d cuando el consenso aún no marca REDUCE_REVIEW? Se reutilizan exclusivamente las dos muestras secundarias STATIC_REFERENCE ya consumidas y registradas, mismos blobs de los 10 CSV 2013–2018 y commit fuente 0ccd0a0a2fd5ff4cb94f18d3d42657d37bd958ec para las 15 acciones 2019–2025 y VTI. No holdout, ni cartera real, ni EUR, ni PIT. No se reabre estudio de core ni se cambia código.
- Definición fijada antes del cálculo: close[t] < min(low[t-20:t-1]); volumen alto >=2,5x media 50 previas, sin ajuste. Prefijo 252 sesiones previas + t, mismas funciones StrategyConsensusEngine.assess y scanner aisladas por stripping mecánico de tipos, proxy cash 0% (no BCE histórico). Grupo primario existingPositionAction != REDUCE_REVIEW (no significa necesariamente HOLD del motor de cartera, no implica posición poseída); estrato secundario REDUCE_REVIEW. Retorno bruto siguiente apertura a cierre t+20 primario/t+60 secundario; MAE mínimo low relativo a apertura siguiente; VTI sólo en segunda muestra, fechas exactas. Separación por ticker 20/60 sesiones entre primeras rupturas de ambos grupos combinados, sin usar grupo ni resultado. Se validó OHLCV positivo, finito y orden; se excluyen splits declarados dentro de prefijo causal y se censura cada outcome que cruza split futuro o carece de horizonte, sin eliminar la observación causal. Primera fuente no contiene manifest de splits, no se certifican ajustes/corporate actions/dividendos. No se simulan órdenes ni costes/impuestos, no se invoca gate/allocator/posición/exit completos. Sin inferencia estadística por correlación, supervivencia y muestra pequeña.
- 2013–2018: 10.060 situaciones activo-fecha con warmup y apertura posterior disponible, 507 breakdowns (62 alto/445 control), 390 sin REDUCE_REVIEW (42/348), 117 con review (20/97). Primario 20d madurado n38/340, pérdida 42,105%/39,706%, media +2,350%/+1,152%, MAE -3,643%/-3,816%; 60d n38/334, pérdida 31,579%/47,605%, media +5,221%/+1,108%. Separación 20d n18/123 madurados a 20d, pérdida 33,333%/42,276%, media +1,914%/+0,979%; separación 60d n15/68, pérdida 40%/48,529%, media +1,139%/+0,751%. Benchmark no disponible. Ya REDUCE_REVIEW a 20d n19/94, media -0,518%/-0,524%, MAE -5,460%/-5,460%.
- 2019–2025: 26.385 situaciones, 1.986 excluidas por split en prefijo, 1.173 breakdowns (97/1076), 794 sin REDUCE_REVIEW (72/722), 379 review (25/354). Primario 20d n70/718, pérdida 50%/39,694%, media +3,178%/+3,005%, MAE -6,830%/-9,193%, exceso vs VTI +1,400/+2,152 pp, underperform 48,571%/43,175%. 60d n67/681, pérdida 35,821%/33,333%, media +7,657%/+9,876%, exceso +3,650/+5,648 pp. Separación 20d n38/278 madurados a 20d, pérdida 60,526%/37,410%, media +2,024%/+3,008%, exceso +1,026/+2,054 pp; separación 60d n27/175, pérdida 74,074%/39,429%, media -1,343%/+2,268%, exceso -1,239/+1,744 pp, MAE -7,601%/-9,467%. Ya REDUCE_REVIEW 20d n25/351, pérdida 56%/40,741%, media +1,132%/+3,201%, exceso +2,184/+2,148 pp. Muestras 20d/60d no necesariamente idénticas por censura. 
- Veredicto `MIXED_DOWNSIDE_INCREMENT / NO_AUTOMATIC_EXIT / CONSUMED / NO_PROMOTION`: el aumento de probabilidad de pérdida en segunda muestra tras separar episodios no se replica en primera; retorno medio y MAE no sustentan continuación bajista general. No convertirlo retrospectivamente en buy-the-dip ni usar separación como política, ni confundir frecuencia de pérdida con ahorro monetario neto. Conservar descriptor research-only. Siguiente pregunta distinta y previamente documentada: contracción del volumen 5v5 previa a ruptura (medida causal, sin optimizar umbral) y su aporte incremental a precio+volumen. Después evaluar combinaciones sólo por hipótesis predeclarada, no rejilla posthoc. No pedir nuevo replay general al usuario.

### 2026-11-24 — Contracción previa 5v5: diagnóstico incremental sobre ruptura precio-volumen

- Nueva pregunta sobre feature ya existente `preBreakoutVolumeContraction5v5`, no implementación nueva ni política VCP completa. Dos muestras STATIC_REFERENCE consumidas, mismos 10+15 activos, fuentes y fechas de las pruebas anteriores; VTI USD sólo en segunda. Antes del cálculo se fija contraste descriptivo ratio <1 (media de volumen de t-5..t-1 inferior a media t-10..t-6) frente a >=1, sin buscar cortes óptimos, estratificado por volumen de ruptura >=2,5x media 50 previas. No se afirma medir compresión de rango/precio ni patrón Minervini completo.
- Mismos fragmentos aislados de StrategyConsensusEngine, EntryTimingEngine y scanner, cash proxy 0% (no BCE histórico), 252 barras previas, precio rompe máximo high de 20 sesiones previas, BUY consenso sin structuralDowntrend y timing WAIT. No gate/allocator completo, USD no ejecutable. Validación OHLCV, fecha y orden; en segunda muestra se excluye split declarado en prefijo y se censuran outcomes que cruzan split posterior o no maduran; no se elimina evento según retorno. NEXT_OPEN a cierre t+20/t+60, bruto; fechas de VTI exactas. Separación descriptiva 20 sesiones por ticker eligiendo primera ruptura sin usar ratio ni outcome. Los denominadores difieren de anteriores por censura separada de horizontes. 
- 2013–2018: 10.060 situaciones, 6.200 cash+consenso, 4.461 WAIT, 245 rupturas; 97 contracción y 148 control. A 20d n92/141, media +1,128%/+0,735%, win 53,261%/54,610%, MAE -2,959%/-3,267%. A 60d n87/128, media +3,958%/+4,554%. Separación 20d n38/56, media20 +1,075%/+0,502%, win 52,632%/57,143%. En estrato alto volumen n3/20 madurados 20d, media +1,122%/+2,936%, win 66,667%/75%; separados n2/13, media -0,886%/+2,804%. Estrato precio-only n89/121, media +1,129%/+0,371%. No benchmark disponible.
- 2019–2025: 26.385 situaciones, 1.986 prefijo split excluidas, 13.986 cash+consenso, 11.793 WAIT, 995 rupturas; 438 contracción y 557 control. 20d n426/537, media +2,948%/+3,137%, win 56,103%/59,218%, exceso +1,809/+1,953 pp, MAE -7,996%/-7,429%. 60d n403/513, media +6,712%/+6,127%, exceso +3,795/+4,052 pp. Separación 20d n151/163, media20 +1,476%/+4,175%, win 50,331%/61,350%, exceso +0,483/+2,443 pp. Alto volumen n29/85, media20 +4,237%/+1,470%, exceso +2,399/+0,500 pp, win 48,276%/47,059%, MAE -8,810%/-8,661%; media60 +4,758%/+5,358%, exceso +3,680/+4,322 pp. Separación 20d alto volumen n12/27, media20 +9,979%/+1,461%, exceso +7,924/-0,024 pp, win 58,333%/44,444%; media60 +18,505%/+10,349%, exceso +16,350/+6,857 pp. Estrato precio-only n397/452, media20 +2,853%/+3,451%, exceso +1,766/+2,226 pp. La combinación es 31/11.793 WAIT (0,263%) antes de censura; en primera muestra 4/4.461 (0,090%). No implica órdenes financiables.
- Veredicto `CONTRACTION_ALONE_NO_CONSISTENT_INCREMENT / COMBINED_SIGNAL_MIXED_SMALL_N_LOW_REACH / CONSUMED / NO_PROMOTION`. La combinación mejora media20 en segunda muestra, no en primera; hit rate no mejora materialmente en conjunto de alto volumen y el resultado de 12 eventos separados es muy incierto. No seleccionar a posteriori horizonte/umbral ni confundir volumen con compra institucional. No reabrir core, no backtest general ni modificación productiva. Próximo paso: examinar una hipótesis realmente distinta y preregistrada de estructura de precio/volumen, verificando contra el VCP ya implementado y estudios previos; antes de abrir outcomes comprobar muestra independiente, cobertura EUR/PIT y reach. Si no hay muestra suficiente, detener esta familia en lugar de encadenar variantes retrospectivas. Forward Risk V8 conserva valor predictivo previamente demostrado; cualquier combinación requiere datos causales reales y comparación incremental separada.

### 2026-11-24 — Geometría de consolidación: preflight y protocolo antes de resultados

- Inventario real del código: `EntryTimingEngine` incluye breakout, pullback y continuación, distancia SMA20/50/200, retorno5, extensión y riesgo; `StrategyConsensusEngine` incluye pendientes 20/60/120, aceleración, pendientes SMA y ruptura de cierres; `priceVolumeEvidence` incluye ruptura OHLC y contracción de volumen 5v5. No se ha localizado un detector VCP completo en main; la mención previa a VCP implementado no queda acreditada. No duplicar estas funciones ni retunear SLOPE/leadership.
- Nueva fuente secundaria STATIC_REFERENCE, no certificado REAL: AndyLongest/HistoricalIndexPrices commit bdb5c01084b314a94edfad155547d9373d0d8191, data/eurostoxx50, cobertura declarada 2014-10-31 a 2025-08-22, 66 historiales de miembros según periodos de pertenencia reconstruidos (confianza medium-high, archivo STOXX mensual no accesible; posible sesgo de censura al salir del índice), 134.148 filas declaradas. CRH.L excluido ex ante por proxy USD. OHLC ajustado por splits y dividendos; validar identidad, EUR, calidad, orden, precios y volumen. No suponer cobertura diaria fuera de membresía.
- Piloto pequeño congelado antes de leer resultados: selección sistemática de 15 de los 65 ficheros restantes ordenados alfabéticamente, índice floor((i+0.5)*65/15) para i=0..14: ADYEN.AS, AMS.MC, BBVA.MC, CS.PA, EL.PA, EOAN.DE, IFX.DE, KNEBV.HE, MT.AS, ORA.PA, REP.MC, SAF.PA, SIE.DE, TTE.PA, VIV.PA. Sin reemplazo por rendimiento. Fuente distinta a pilotos USD; periodo completo disponible con warmup, no holdout formal de proyecto. Protocolo primario: tras superar consenso BUY y proxy de cash histórico BCE suelo 0 con fee 0, sin structuralDowntrend y timing WAIT, cierre supera máximo high de 20 sesiones previas. Geometría pre-ruptura: dos bloques disjuntos de 10 sesiones anteriores; rango relativo max(high)/min(low)-1 del bloque reciente inferior al anterior Y mínimo reciente superior al anterior (sin umbrales optimizados, sin afirmar VCP completo). Comparar con restantes rupturas WAIT; volumen >=2,5x como estrato secundario fijo. Entrar hipotéticamente siguiente apertura, 20 sesiones primarias, 60 secundarias; retornos ajustados brutos y porcentaje positivo, MAE, separación 20 sesiones por activo sin escoger grupo/outcome. Fecha de señal causal; no agregar al prefijo datos tras hueco >10 días naturales ni cruzarlos al medir outcome; censurar horizonte incompleto por cualquier causa y contabilizarlo. Usar índice SX5E sólo para coincidencia de fechas y exceso descriptivo, no benchmark core ni total return (serie de índice de precio vs acciones ajustadas). No escoger estrategia sobre esta muestra. Umbral de suficiencia exploratoria: >=50 observaciones primarias maduras por grupo, >=8 activos por grupo, consistencia de ventaja media y frecuencia de acierto con separación de episodios; no es prueba estadística ni criterio de promoción. Si escaso o inconsistente, cerrar familia de prueba geométrica sin variantes paramétricas. Sin acceso al runtime privado y red directa DNS bloqueada en entorno chat. No nuevo motor, pantalla ni replay largo.

### 2026-11-24 — Resultado del piloto geométrico EUR: STOP de la familia por falta de mejora primaria

- Ejecutado exactamente el piloto congelado en c4c426b, sin tocar código del motor. Los 15 CSV seleccionados y SX5E se recuperaron del commit bdb5c01084b314a94edfad155547d9373d0d8191 de AndyLongest/HistoricalIndexPrices, con longitud coincidente con blobs de árbol; todos en EUR. Acciones ajustadas por dividendos/splits (según columnas), índice de precio SX5E sin dividendos; no confundir su diferencia con alpha comparable al core. 19 filas de acciones no válidas según checks OHLCV/volumen/calidad se excluyen rompiendo continuidad, sin rellenar. Se segmenta también por hueco superior a 10 días. REP.MC sólo 225 filas, no alcanza warmup; no se sustituye. Las salidas del índice y fin de cobertura censuran outcomes, potencial sesgo diferencial. Membresía histórica reconstruida por tercero, no master PIT certificado; STATIC_REFERENCE y CONSUMED, no REAL formal ni validación ciega. Sin costes, fiscalidad, shortlist/allocator/posición productiva. 
- Reutilizadas las funciones aisladas exactas de consenso/entryTiming y scanner de pilotos previos mediante eliminación mecánica de tipos; cash hurdle 120d nominal anualizado sin fee y tasa histórica BCE del código canónico. 20.520 situaciones con 252 barras anteriores; 11.777 superan cash+consenso, 8.881 WAIT, 2.896 READY/STRONG. 590 rupturas OHLC WAIT, geometría 283 vs control 307; 30 volumen alto, de las cuales 16 geometría y 14 control. Censura: 22 outcomes20, 32 outcomes60. 
- Primario 20d: geometría/control n281/287, 13 activos maduros por grupo, media -0,601%/+0,230%, win 45,552%/54,704%, MAE -5,803%/-5,272%; exceso descriptivo SX5E -0,681/-0,200 pp (n267/282), beat 46,816%/51,418%. Secundario 60d n273/285, media +2,210%/+0,599%, win 59,707%/54,386%, exceso descriptivo +0,766/-1,214 pp (n265/273). Separación por ticker 20 sesiones independiente del grupo/outcome: n110/86 a 20d, media -0,499%/+0,149%, win 44,545%/52,326%, exceso -1,150/-0,124 pp; a 60d n106/84, media +1,327%/+0,754%, exceso -0,854/-0,123 pp. Primario favorable en 4 de 12 activos con ambos grupos maduros. No inferencia estadística ni eliminación de dependencia transversal.
- Estrato secundario alto volumen: 20d n16/12, media -1,912%/-3,042%, win 31,25%/58,333%, MAE -8,086%/-6,417%; 60d media -3,313%/-5,452%. Separación 20d n8/5, media20 +0,129%/-4,487%, win 50%/60%. Sin suficiencia de muestra para este estrato; combinación geométrica y volumen alto 16/8.881 WAIT = 0,18% antes de censura. Precio-only 20d n265/275, media -0,522%/+0,373%, win 46,415%/54,545%.
- Veredicto `GEOMETRY_PRIMARY_FAIL / COMBINATION_INSUFFICIENT_REACH / STOP_NO_RETUNING / NO_PROMOTION`. Grupos primarios sí superan mínimo descriptivo predeclarado 50/8; signo desfavorable en acierto y media, también en sensibilidad. No es una refutación universal de VCP completo, que no está implementado ni testado aquí. No retunear ventanas, ratio, volumen o horizonte tras outcomes. Cerrar ciclo precio-volumen/geométrico con evidencia actual, salvo futura justificación independiente realmente distinta. Preservar helper existente research-only, sin incorporar nuevos filtros. Siguiente puerta: recuperar evidencia predictiva retenida de Forward Risk V8 y contratos de fuentes causales disponibles; evaluar si puede informar riesgo incremental sin repetir políticas V8–V11, sin construir nueva versión por ajuste retrospectivo ni lanzar replay general. Si la evidencia no habilita una pregunta económica distinta, no desarrollar código adicional. Usuario no necesita intervenir.

### 2026-11-25 — Auditoría de continuidad Forward Risk V8 / Stage A R2: bloqueo de integridad

- Retomado desde HEAD `25d9086b035f649a73ee4f793648517ed0e6554e`, después del STOP geométrico EUR. Se conserva la evidencia predictiva histórica de V8 (72/83 episodios anticipados; recall, no precisión de alertas ni rentabilidad). No se reabre precio-volumen, no se diseña V12 ni política económica.
- Lectura directa de `replay-results:validation-runs/phase6-forward-risk-context-stage-a-r2-state.json`: OPENED_COLLECTING, 0 observaciones, lastInformationDate=null, updatedAt=2026-09-20T19:22:33.001Z. V1 conserva 20 observaciones técnicas fallidas, no se modifica. No se abrieron outcomes.
- Comparados los 18 Git blob SHA-1 del seal R2 contra el HEAD exacto: 15 coinciden y 3 no. `assetUniverse.ts`: a4f4a071d9727ca2b80c8040e17b4366166680e7 -> 5237ff2842fdedb92975a2e82a252331492a967e; `assetUniverseScanner.ts`: 6a8d09f136909bf7a15acbf4b40ed40dfc1115b4 -> 7af888b73f76492522ae58b57fd66731d4516346; `portfolioCandidateGate.ts`: adb8b18b48b4d3188c0d235d901982d9d5c93a88 -> fa9d0307f566dae8a0436d9603009a762fa3d70e. El guard de seal compara hashes de los archivos; por inspección de contrato R2 no puede pasar en ese HEAD, aunque no se ha ejecutado el guard. No actualizar fingerprints ni desactivar guard sobre muestra abierta. Los tres blobs originales coinciden en methodologySourceHead `fd3902c8b3c5f14897245e700e36f3b04a9b3173`, pero ese commit precede al seal y no constituye por sí solo un runtime validado/activado.
- Fuentes del collector sin modificar: Yahoo REAL para instrumentos/diagnóstico, FRED/ALFRED vintage-safe (requiere FRED_API_KEY, no sustituir con FRED actual), Cboe CSV VIX/VIX9D/VVIX (tres series obligatorias, no fallback), token GITHUB_REPLAY_SYNC_TOKEN para estado durable. Se verificó código, no disponibilidad live ni completitud/revisiones de fuentes. Catch-up congelado máximo 5 sesiones por ejecución, en orden, sin acceso a outcomes. No se ejecutó collector ni se accedió a credenciales/runtime privado.
- Decisión: `R2_OPENED_ZERO_OBSERVATIONS / SEAL_DRIFT_3_OF_18 / CURRENT_HEAD_BLOCKED / NO_PROMOTION`. Antes de reanudar, localizar y verificar un checkout histórico completo posterior a activación con 18/18 hashes y guards/TypeScript PASS, y disponibilidad REAL/PIT de las fuentes y token; mantenerlo aislado para investigación, sin revertir main ni duplicar el motor productivo. Si no puede acreditarse continuidad causal según contrato (incluida disponibilidad histórica), mantener R2 bloqueada y documentar limitación; no refreeze retrospectivo ni abrir outcomes. Stage A sólo prueba información incremental respecto al gate congelado, no autoriza trading. LEGACY y cartera privada intactos. No se justifica nueva política económica ni nuevo módulo con evidencia actual. No solicitar al usuario pruebas repetitivas ni usar GH Actions para replay.

- Continuación de la misma auditoría: localizado checkout histórico posterior a activación `eb7eccbb5ab53087f0e6ee49ea5d1a4ec936b0eb` y checkout posterior a apertura durable `611e6cf72786b8ec30a3f9d1e07dd1e32d7cfe6f`. En ambos se verificaron directamente **18/18** hashes contra sus seals por API GitHub; el segundo documenta la primera apertura live sin sesiones maduras. Es el candidato preferente para reanudar catch-up aislado, sujeto a guards completos, TypeScript, runtime y fuentes/token. No se ha lanzado ningún cálculo ni se ha demostrado aún la disponibilidad causal de datos. No cambiar la rama productiva ni el seal.

### 2026-11-25 — R2: preflight real bloqueado y auditoría de contrato del collector histórico

- HEAD de entrada `8998ad5ac8b08d0281f099eca517b1117cb0bdc7`; inspección de fuentes exactas de checkout histórico `611e6cf72786b8ec30a3f9d1e07dd1e32d7cfe6f` (18/18 hashes previamente verificados). Entorno chat: Node v22.16.0/npm 10.9.2 disponibles, FRED_API_KEY y GITHUB_REPLAY_SYNC_TOKEN ausentes; resolución DNS de github.com, api.stlouisfed.org, cdn.cboe.com, query1.finance.yahoo.com y registry.npmjs.org no disponible. El conector GitHub sólo da acceso al repo, no al runtime ni a sus secretos. No se ejecutaron guards completos/TypeScript ni collector; no se abrieron outcomes ni se modificó replay-results.
- **Defecto 1 (calendario):** collector calcula marketEndDate=min(today,predictionEndDate), y sólo recoge fechas con una sucesora en anchorDates. Por tanto, aunque el proveedor entregue todas las sesiones, no puede registrar el último día hábil de la ventana congelada cuando no recibe sesión posterior al fin. Fixture de lógica aislada (sin mercado): 29/30/31 marzo y 1 abril 2027, consulta limitada al 31 -> sólo 29/30 recogibles. Contradice allCompletedAnchorSessionsRequired. No es un guard completo.
- **Defecto 2 (cobertura):** scanner convierte errores de carga en REJECTED; collector traduce ausencia de REAL a gateStatus=REJECTED y marketDataSourceType=UNAVAILABLE, añade todas las filas y persiste la fecha. completedInformationSessions omite después toda fecha con 10 filas; verificador de estado permite UNAVAILABLE/REJECTED. Fixture lógico HTTP_503 -> REJECTED/UNAVAILABLE; la sesión se puede perder definitivamente pese a contrato providerFailure=FAIL_CLOSED_SESSION_REMAINS_MISSING_FOR_LATER_DETERMINISTIC_CAUSAL_CATCH_UP. No distinguir fallo de transporte de rechazo económico ni asumir datos completos. No se ha materializado ningún dato de mercado.
- **Defecto 3 (separación):** funciones históricas runForwardRiskRegimeShiftV4, runForwardRiskVulnerabilityV5 y runForwardRiskOptionsV7 calculan etiquetas/episodios y métricas retrospectivas de core internamente; collector utiliza sólo scores puntuales, no las métricas. La lectura estática NO demuestra contaminación de V5/V7 (sus scores usan percentiles previos y no las etiquetas), pero no acredita separación estricta de señal frente a outcomes en batch catch-up. No confundir etiquetas históricas internas con acceso al outcome formal de 63 sesiones de Stage A; éste no se ha abierto. 
- **Alcance de V8:** documentos `docs/forward_risk_v8_retained_predictive_value.md` y `docs/forward_risk_retained_research_findings_v8_v11.md`: seis holdouts 72/83 episodios, lead mediano 40 sesiones, falsa señal reportada 26,33%; EUNL 11/19, lead 63 sesiones, falsa señal 16,73%. V8 diagnóstico 1059/3974 sesiones ON, 111 runs, duración mediana 2 sesiones. V11 sólo moduló 51/272 decisiones elegibles (18,75%). Son cifras históricas retenidas, no recomputadas; no equivalen a precisión de compra/venta. El contexto R2 se calcula **una vez por fecha** y se copia idéntico a los diez candidatos: no discrimina directamente riesgo entre activos simultáneos; sirve como contexto temporal, no ranking transversal sin interacción asset-specific nueva. Las diez filas por sesión tampoco son diez señales independientes. No proponer ese ranking como política ya validada.
- **Veredicto:** `R2_RUNTIME_PREFLIGHT_BLOCKED / HISTORICAL_COLLECTOR_CONTRACT_DEFECTS / STOP_NO_RESEAL / NO_PROMOTION`. No reactivar R2 sin resolver de forma metodológicamente válida los defectos, no tocar archivos sellados ni reemplazar fingerprints sobre muestra abierta. No crear R3/V12 automáticamente ni convertir la falta de datos en FAIL de valor predictivo de V8. Cerrar esta vía operativa por ahora, conservar V8 para investigación y priorizar evidencia nueva que pueda contrastarse sin credenciales privadas ni replays largos. No modificar LEGACY, cartera ni órdenes. Esta revisión es documental; los fixtures son reproducciones de lógica, no guards del checkout ni validación económica REAL.

### 2026-11-25 — Información específica del activo: customer momentum y preflight de adjudicaciones públicas

- Retomado HEAD `02b41f2105787299a366fed620e687fb7d5db91c`; leído ledger antirrepetición de 2026-10-25 y estado vigente. PEAD_ANALYST_SURPRISE_V1 ya FAIL, profitability PIT R2 FAIL económico, momentum/52W/quality/price-volume y V8 políticas ya consumidos. No repetirlos ni cambiar LEGACY. Pregunta materialmente distinta: información empresarial externa que anticipe evolución de una acción, no otra transformación de su propia curva.
- **Customer momentum:** Cohen/Frazzini, JF 2008 (https://doi.org/10.1111/j.1540-6261.2008.01379.x). La réplica de Pinchuk (https://arxiv.org/abs/2301.11394, manuscrito 2018 publicado como preprint 2023), tabla 8, mismo lag 1 mes, muestra 1978–2004 vs 2005–2018: spread bruto D10-D1 equiponderado 1,52% -> 0,62% mensual, t 4,74 -> 2,12; ponderado por capitalización 1,30% -> 0,62%, t 3,03 -> 1,54. La segunda muestra es posterior a la muestra de descubrimiento, no enteramente posterior a publicación de 2008. Tabla 10 FF5+UMD D10 VW 2005–2018 alpha 0,61% mensual reportada; spread 0,48% no significativo al 5%. No confundir alpha de D10 con exceso neto realizable en EUR frente a EUNL; no inferir CAGR compuesto de medias mensuales. El estudio también encuentra pérdida de potencia y dependencia del tamaño relativo. Trabajo de 2025 Wu et al. (https://ssrn.com/abstract=5892284) reporta resultados favorables long-short en China, no confirmación de long-only EUR. Evidencia mixta, no refutación universal.
- **Fuente:** Open Source Asset Pricing (https://www.openassetpricing.com/) publica réplicas/retornos y código; el predictor requiere mapa histórico de clientes principales de Compustat Segment (ver SignalDoc y https://github.com/TLMegumi/CZ-CrossSection-AP/blob/master/Signals/Code/DataDownloads/ZK_CustomerMomentum.do). Tidy Finance Factor Library (https://huggingface.co/datasets/tidy-finance/factor-library) ofrece retornos/costes agregados de estrategias long-short, no relaciones comerciales PIT para ejecutar una acción. ASC 280-10-50-42 e IFRS 8.34 permiten omitir identidad nominal de clientes principales (https://asc.understandingaccounting.org/asc/280/10/ y https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32010R0632). No se acreditó master gratuito histórico reproducible con fecha de disponibilidad, identidad y peso. No se descargó serie ni se ejecutó backtest. Veredicto `CUSTOMER_MOMENTUM_EXTERNAL_MIXED / SOURCE_AND_EXECUTION_GATE_NOT_MET / NO_IMPLEMENTATION`.
- **Nueva fuente alternativa:** TED UE permite búsqueda anónima de avisos publicados y descarga XML (https://docs.ted.europa.eu/api/latest/index.html, https://docs.ted.europa.eu/ODS/latest/reuse/search-api.html). Identificador de publicación y versiones históricas, no inferir fecha de conocimiento desde firma; el propio dashboard oficial (https://ted.europa.eu/en/simap/dashboard-contracts-published) cita aviso 51730-2024 con firma 2022-09-01 y publicación 2024-01-26. Distinguir importe adjudicado, lotes, contratos marco, opciones, modificaciones, filial/consorcio, parte atribuible, importe anualizado, facturación y margen, primera comunicación pública. No confundir valor total con beneficio ni adjudicación con sorpresa. EE.UU. USAspending también sufre retardos (https://www.usaspending.gov/data/about-the-data-download.pdf).
- **Auditoría repo externo:** https://github.com/vvvarshith/government_contracts_alpha README no ofrece resultados ejecutados; ingestion/contracts.py asigna date_signed desde Base Obligation Date y signal_builder.py usa esa fecha como evento y para sumas rolling. Es una fecha potencialmente anterior a publicación, no mitigación de lookahead pese a lo que afirma README. Deduplicación puede reemplazar evento anterior por otro posterior de mayor score. No copiar pipeline, no asumir licencia (no LICENSE en raíz inspeccionada), no ejecutar ni usar resultados inexistentes. Se revisó código estático, sin datos.
- **Evidencia económica de adjudicaciones:** Caltech/Evidence and Explanation (https://authors.library.caltech.edu/records/4j4td-taq61) 1227 anuncios 1990–2001, reacción media alrededor del anuncio positiva para contratistas, no prueba de deriva ejecutable posterior; estudio reciente de Cardiff sobre FTSE350 (https://orca.cardiff.ac.uk/id/eprint/190173/) abstract indica heterogeneidad; no se pudo abrir texto completo desde herramienta y no se usa como prueba neta. Literatura reciente muestra también reacciones negativas, por ejemplo China (https://ssrn.com/abstract=7573758), no generalizar a Europa. Siguiente gate único: viabilidad de eventos TED realmente nuevos, publicados, materiales para empresas cotizadas EUR, con identificación y disponibilidad point-in-time verificables, descontando avisos previamente conocidos, duplicados, contratos marco y eventos corporativos. Congelar criterios de población/cobertura antes de outcomes; sólo si existe muestra suficiente estudiar incremental sobre control precio/consenso y core comparable desde NEXT_OPEN, con costes/fiscalidad separados en posterior política. No afirmar rentabilidad ni usar ejemplo aislado como estrategia. No crear nuevo job ni motor; si no hay alcance o evidencia, STOP. `PROCUREMENT_SOURCE_PUBLIC_DOCUMENTATION_PASS / EVENT_DATA_AND_ECONOMICS_UNVERIFIED`. No se consultó API live ni se ejecutó ningún replay. No intervención del usuario.

### 2026-11-25 — Adjudicaciones TED: revisión documental de avisos y anticipación informativa

- HEAD de entrada `bc2258e992b278adcae0c6c23a101fe463c58c5f`. Revisión de fuente, no muestra representativa ni test de señal: cuatro avisos oficiales seleccionados por disponibilidad de búsqueda documental de contratistas industriales (sin consultar precios/outcomes). Se extrajo texto de PDFs TED; la captura de páginas y URLs de vista detalle devolvieron cache miss. No se descargó población completa ni se ejecutó API/replay. No inferir tasa de cobertura o frecuencia de eventos a partir de cuatro casos.
- `461842-2025` (https://ted.europa.eu/es/notice/461842-2025/pdfs): ENAIRE / INDRA SISTEMAS SA A28599033; contrato DNA 262/2022, firma 17/11/2022, original 28.794.645,63 EUR; aviso 15/07/2025 de prórroga por 24 meses e importe 19.196.430,42 EUR, referencia 663658-2022. NO nuevo contrato; no contar importe original como ingreso nuevo. Frente a ingresos FY2024 Indra 4.843 M EUR publicados 26/02/2025, extensión total ~0,396%, anualizada lineal ilustrativa ~0,198% (no previsión contable).
- `632595-2025` (https://ted.europa.eu/es/notice/632595-2025/pdfs): Metro Madrid / INDRA A28599033, firma original 27/01/2023 según TED, original 13.353.795,53 EUR; aviso 26/09/2025 de modificación 2.427.390,22 EUR y cuatro meses adicionales, referencia 117915-2023; ~0,050% de ventas FY2024. Fuente nacional https://contratos-publicos.comunidad.madrid/contrato-publico/suministro-e-instalacion-equipos-peaje-modelo-e40-cierre-red-metro-dentro-plan publica certificado modificado 26/09/2025 07:22. No asumir novedad bursátil ni usar 2023 como fecha de conocimiento de modificación.
- `788780-2025` (https://ted.europa.eu/es/notice/788780-2025/pdf): ENAIRE / THALES ESPAÑA SISTEMAS A79201430, DNA 217/2025, elección 29/10/2025, firma 25/11, publicación 27/11; 2,2 M EUR, subcontratación sí, importe y porcentaje desconocidos. Respecto a ventas consolidadas FY2024 Thales 20.577 M EUR (publicadas 04/03/2025), importe bruto ~0,0107%, sin demostrar participación neta/beneficio. Agregadores nacionales indican adjudicación anterior (https://el-vinculo.com/licitacion/despliegue-de-sistemas-de-vigilancia-ads-b-en-la-region-sur-5150556 señala anuncio 31/10/2025); timestamp primario nacional no acreditado, no afirmar primera publicación exacta. No usar fecha de elección como señal.
- `9016-2026` (https://ted.europa.eu/en/notice/9016-2026/pdf): Albtal-Verkehrs-Gesellschaft / Siemens Mobility GmbH DE316012188, firma 22/12/2025, publicación 08/01/2026, importe explícitamente no publicado. N/D, nunca cero ni imputación automática. Identidad matriz PIT/participación no certificadas por aviso.
- **Caso material independiente, CAF/SNCB AM30:** CNMV comunicación 05/03/2025 (https://www.cnmv.es/webservices/verdocumento/ver?t=%7B4079a85c-c84b-4877-b835-754f86840216%7D) ya informó preferred bidder con compromiso base condicional 1.695 M EUR; confirmación 23/07/2025 (https://www.cnmv.es/webservices/verdocumento/ver?t=%7B24cd9f39-0947-4a5f-a9bd-d3921b883dfa%7D); adjudicación definitiva publicada en CNMV 19/12/2025 a las 11:53, registro 3048 (https://www.cnmv.es/portal/Informacion-Privilegiada/Resultado-IP?lang=es&nif=A20001020), pedido inicial ~1.700 M EUR. El importe era conocido condicionalmente más de nueve meses antes de la adjudicación; ésta puede aportar nueva certeza, no 1.700 M de sorpresa íntegra. No se localizó aviso TED concreto de este expediente ni se comparó cotización. Caso ilustrativo de estados de evento, no muestra de rentabilidad.
- TED dashboard oficial (https://ted.europa.eu/en/simap/dashboard-contracts-published) documenta duplicados, importes inválidos, sustituciones heurísticas, reparto igualitario de acuerdos marco y deduplicación que conserva última versión, por lo que NO usar dataset enriquecido retrospectivamente como PIT. Regla de fuente: aviso original/versión, fecha de publicación real (no envío/firma/elección), expediente/lote, grupo económico verificado a fecha, suma comprometida incremental no techo de opciones ni valor total repetido, duración y ventas públicas causales; enlazar CNMV/issuer y fuente nacional para cronología de noticia previa. No imponer umbral económico calibrado con estos casos ni llamar ruido a todas las adjudicaciones.
- Veredicto `TED_DOCUMENTARY_CASES_PASS / NOVELTY_AND_MATERIALITY_GATE_NOT_MET / NO_TRADING_TEST / NO_IMPLEMENTATION`. No hay todavía población amplia con disponibilidad verificable ni eventos independientes suficientes para backtest. Se conserva la idea de usar comunicaciones regulatorias timestamped (IP y OIR, no sólo TED) para estudiar novedades empresariales y cambios de certeza de pedidos, únicamente si se puede construir un panel de eventos sin selección por outcomes y controles de expectativas previas; es una dirección propuesta, no política ni evidencia de alpha. No crear jobs/pantallas, no repetir PEAD de EPS, no cambiar LEGACY ni ejecutar órdenes. No intervención del usuario.

### 2026-11-25 — Comunicaciones regulatorias y latencia: cierre de compra automática por noticia

- HEAD de entrada `fd70486502ecc43ad2552f0bd6247fd58b057eca`; revisados estado y roadmap. CNMV informe/nota anual 2025 (https://www.cnmv.es/webservices/verdocumento/ver?e=B97zG3kD4pQK9pbUfqBJdqEpI%2BiFfPy6xtr5zzoQYHmkKR5xrcqgTLzGLccEARss): más de 5.700 IP+OIR, no número de eventos accionables. Consultas históricas separadas IP/OIR y canales RSS oficiales (https://www.cnmv.es/Portal/gpage?id=RSS); buscador indexa listados históricos, pero apertura de listados por rango dio cache miss y RSS 504 en este entorno. No se acredita descarga completa, paginación, revisión/versionado ni API histórica pública documentada. No inventar población, porcentaje de eventos ni primer timestamp de mercado. No consultar cotizaciones/outcomes.
- Evidencia contraria a comprar indiscriminadamente tras noticia: Kwon/Tang, Review of Economic Studies, publicado online 22/05/2025, vol.93(2) marzo 2026, https://doi.org/10.1093/restud/rdaf037: 24 categorías de eventos; mayor reversión posterior asociada a categorías con distribución fundamental de colas extremas. No deducir estrategia contraria universal ni calibrar umbral a partir del resumen. La expectativa previa y la reacción ya producida importan.
- **Contraejemplo ejecutabilidad publicado:** Zhou/Ma/Liu, Trade the Event, ACL 2021, https://aclanthology.org/2021.findings-acl.186.pdf, tablas 2, 4 y 5 y sección 5.4. EDT benchmark 303.893 noticias 01/03/2020–06/05/2021, 9.721 anotadas; modelo bi-level 3.118 operaciones long/short. TAE 1 día con entrada apertura del minuto de noticia: acierto 54,5%, retorno medio 1,74%, exceso sobre mercado 84.443 USD con 10.000 iniciales; entrada al cierre del mismo minuto: 51,4%, -0,07%, -12.026 USD. Diferencia de retorno medio 1,81 pp; no interpretar como estimación del efecto universal de 59 segundos. Supuestos de comisión 0,3% por transacción, liquidez ilimitada, ejecución intradía, no comparable con NEXT_OPEN, EUR, fiscalidad y cartera long-only del proyecto. Contratos nuevos 697 operaciones, 53,3% acierto y 1,72% media en caso entrada ideal; no hay desglose de latencia por categoría en tabla 5. TAB escoge mejor precio futuro y es sólo cota oracle, nunca trading causal. Se consultó texto del paper; screenshot falló por cache miss. Resultados publicados, no replicados. No abrir EDT outcomes para calibrar estrategia.
- Repositorio original https://github.com/Zhihan1996/TradeTheEvent README confirma uso `--buy_pub_same_time` y dataset vía Drive; mirror HF https://huggingface.co/datasets/agungpambudi/corporate-event-detection metadata verificada con conector, no licencia de datos acreditada ni filas descargadas. No copiar, entrenar ni ejecutar. No confundir metadata accesible con dataset PIT certificado.
- Veredicto `REGULATORY_NEWS_SOURCE_PARTIAL / IMMEDIATE_NEWS_TRADING_NO_GO_FOR_DAILY_ENGINE / NO_IMPLEMENTATION`. No refuta toda deriva post-evento ni valor informativo. No competir en latencia con agentes especializados ni añadir analizador general de titulares. Mantener posibilidad de información lenta y cuantificable (cambio de expectativas operativas respecto a guía previa, no EPS surprise PEAD ya fallido), sólo si hay fuente PIT y prueba de efecto que persista después de NEXT_OPEN. Antes de desarrollar, buscar dataset abierto verificable de expectativas empresariales anteriores y revisiones; si falta cobertura, cerrar sin crear otro job. Priorizar una hipótesis concreta, con horizonte compatible con el motor, evidencia incremental frente al gate y ejecución real; no seguir encadenando búsquedas de noticias sin puerta económica. Sin cambios productivos, sin replay y sin intervención del usuario.

### 2026-11-25 — Previsiones empresariales: prueba de comparabilidad y cierre de fuente histórica

- HEAD de entrada `77415c7477bafc9202a86753cbe1a904b6f654e9`; revisados estado y roadmap. Diferenciar management guidance (pronóstico propio), cambios del consenso de analistas y sorpresa sobre consenso anterior. No repetir PEAD EPS fallido. Literatura: https://doi.org/10.1080/00014788.2025.2545847 reporta spread long-short de revisiones de EPS ~1,3% en tres meses, drift no significativo cuando se acompaña de revisión de cash flow; https://doi.org/10.1080/09638180.2016.1231074 reporta drift anormal ~200bp desde día posterior al anuncio conjunto hasta siguiente anuncio de resultados tanto para guidance trimestral de EPS como earnings. Se verificaron abstracts/extractos indexados, no texto completo de ambos (fetch falló); NO son evidencia de long-only EUR, neto, NEXT_OPEN o revisiones de ventas/margen. Artículo 2026 https://doi.org/10.1017/S0022109026102580, texto accesible, documenta optimismo oportunista en guidance anual EPS tras malas rentabilidades y reversión parcial en anuncio de resultados (US 2001–2023, I/B/E/S, CRSP, Compustat). No inferir que toda mejora sea señal positiva.
- **Prueba de fuente original:** SAP 2025, 6-K exhibits SEC https://www.sec.gov/Archives/edgar/data/1000184/000110465925070485/tm2521516d1_ex99-1.htm (Q2 julio 22) y https://www.sec.gov/Archives/edgar/data/1000184/000110465925102307/tm2529346d1_ex99-1.htm (Q3 octubre 22), texto contrastado. Mismo objetivo FY2025: cloud revenue 21,6–21,9bn EUR a divisa constante -> mismo rango hacia límite inferior; non-IFRS operating profit 10,3–10,6bn EUR a divisa constante -> mismo rango hacia límite superior; free cash flow ~8,0bn EUR a divisa real -> 8,0–8,2bn; cloud+software 33,1–33,6bn EUR divisa constante sin cambios. Una comparación de midpoints de intervalos cerrados pierde los dos primeros cambios; el FCF aproximado no es intervalo cerrado comparable sin hipótesis. No inventar nuevos puntos centrales para lower/upper end, ni dar signo único al documento. Documentos con fecha comprobada, pero hora de primera difusión/acceptance no certificada; no se abrió precio posterior. Ejemplo de extracción, no prueba predictiva. ASML comunicado 15/10/2025 (https://www.asml.com/en/news/press-releases/2025/q3-2025-financial-results) combina guidance de Q4, FY2025 y límite cualitativo inferior FY2026, que no se pueden mezclar. No se certificó secuencia Q1/Q2 ASML completa por cache miss.
- **Fuentes:** LSEG I/B/E/S Guidance (https://www.lseg.com/en/data-catalogue/company-data/ibes-estimates/guidance) histórico de 15.000 compañías, comparable desde 1994/as-reported desde 2002/2003; S&P Capital IQ Estimates ofrece snapshots PIT, ambos comerciales, no acceso gratuito acreditado. Raspberry Trades guidance y AhaSignals atlas indexados (este último declara sólo 4 emisores revisados), sin acceso a dataset íntegro ni licencia/cobertura comprobadas. TickerLake (https://github.com/AndrewFSee/TickerLake): README indica snapshots diarios de consenso Yahoo y que un día no capturado es irrecuperable; inspección directa GitHub de .gitignore y data/ confirma que bulk data está excluido y sólo membership/ en repo. Por tanto, no es histórico gratuito de revisiones accesible para nuestras pruebas. No confundir recomendaciones de broker, snapshots actuales, estimaciones retrospectivas de Yahoo ni guidance de dirección. SEC 8-K/6-K permiten reconstrucción documental parcial, pero no prueban consenso previo, cobertura ni universe PIT sin sesgo. No se descargó dataset completo ni se ejecutó replay.
- Veredicto `GUIDANCE_DOCUMENT_COMPARABILITY_PARTIAL_PASS / HISTORICAL_EXPECTATIONS_DATA_GATE_NOT_MET / NO_IMPLEMENTATION`. No crear extractor de noticias/LLM, puntuación ni captura diaria nueva sin justificar alcance. La literatura permite hipótesis futura si existe fuente suficiente; no demuestra alpha propio. Se cierra la búsqueda documental consecutiva de noticias, contratos y guidance como ruta crítica actual. Siguiente prioridad operativa: contrastar en el inventario real de datos/artefactos ya disponibles una hipótesis incremental cuantificable con fuente verificable, predeclarar control y prueba de diagnóstico antes de outcomes (sin llamar holdout a muestra consumida). Si no hay evidencia disponible, declarar bloqueo explícito en vez de abrir otra cadena de proyectos o acumular ideas. Preservar LEGACY, arquitectura, cartera y órdenes; no backtest ni código productivo en esta sesión. No se requiere intervención del usuario.

### 2026-11-25 — Posiciones cortas netas AMF: fuente causal pública y diseño de diagnóstico

- HEAD de entrada `76366c3d82145361604ffa9b48c24b843add599e`; revisados PROJECT_STATE y roadmap. Inventario de datos archivados: latest-chatgpt-full 9.632.622 bytes, latest-chatgpt 1.663.873 bytes (fetch_file UTF8 del segundo devolvió contenido vacío); chunks de fundamentals externos contienen únicamente ticker y precios por fecha, no expectativas históricas ni nueva fuente. No inferir datos ausentes. No se abrieron outcomes nuevos.
- Nueva hipótesis específica por activo: incremento de posiciones cortas netas declaradas públicamente aporta información adicional de downside, frente a precio/consenso actuales; no vender en corto, no repetir V8 agregado ni volumen FINRA (flujo de venta no equivale a posición abierta). Regulación UE artículo 6 https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/ssr/article-6-public-disclosure-significant-net: publicación a partir de 0,5% por titular y pasos de 0,1%, incluyendo cruce descendente. AMF publica histórico desde 2012-11-01, licencia abierta 2.0, CSV UTF8 ~5 MB, titular/LEI (incompleto), emisor/ISIN, porcentaje, fecha posición, inicio y fin publicación, actualizado diariamente con publicaciones J-1: https://www.data.gouv.fr/datasets/historique-des-positions-courtes-nettes-sur-actions-rendues-publiques-depuis-le-1er-novembre-2012. Enlace estable de recurso https://www.data.gouv.fr/api/1/datasets/r/c2539d1c-8531-4937-9cba-3bd8e9786cc5. No confundir posición divulgada con total real ni arrastrar indefinidamente cifras <0,5%. No inferir que todo titular posee información superior, puede cubrir riesgo.
- **Preflight de unión:** inspección de metadatos GitHub de AndyLongest/HistoricalIndexPrices commit bdb5c01084b314a94edfad155547d9373d0d8191, data/eurostoxx50/constituents, localiza 21 carpetas .PA: AI AIR BN BNP CA CS DG EL ENGI GLE KER MC OR ORA RI SAF SAN SGO SU TTE VIV. Se fija ese conjunto por criterio de listing, sin reemplazar por resultados; cotizar París no prueba competencia AMF ni ISIN histórico, verificar antes de evaluar. Precios secundarios STATIC_REFERENCE, posible censura por pertenencia, no PIT/REAL certificado; referencia índice price-only y muestra histórica consumida/no promocionable.
- **Diagnóstico propuesto, antes de abrir outcomes:** fuente original AMF, preservar bytes/hash y versiones; identidad ISIN y titular causal, ordenar por inicio de publicación, no fecha de posición ni fin conocido retrospectivamente; duplicados idénticos colapsados, conflictos no resolubles = UNAVAILABLE. Evento de incremento: declaración pública >=0,5% con posición anterior públicamente conocida menor (incluido cruce desde por debajo del umbral); primera fila sin antecedente no acredita incremento. No interpretar última cifra <0,5% como posición actual, ni ausencia de declaración como ausencia de cortos. Comparación principal de riesgo 20 sesiones: activo con incremento publicado frente a situaciones sin nuevo incremento conocido, dentro del mismo activo y estado de consenso BUY y timing WAIT/READY/STRONG, y control por contexto temporal/retorno previo; fijar emparejamiento causal exacto y criterios de cobertura antes de cargar retornos. Fecha informativa conservadora: cierre de primera sesión de cotización estrictamente posterior a publicación (CSV actualizado con J-1); ejecución apertura siguiente. Medir proporción de caídas de 5% desde apertura y retorno bruto a 20 sesiones, como diagnóstico, no política. Separación de eventos por 20 sesiones sin usar outcome; horizonte secundario 60 sólo descriptivo. No elegir umbrales después de observar resultados, ni llamar al diagnóstico confirmación independiente. Guard de cobertura y calidad antes de outcomes: verificar mapeos, disponibilidad por fecha, recuento de eventos por activo/periodo, discontinuidades y comparadores; si escasa, STOP sin retune. Protocolo todavía no sellado completo: no iniciar cálculo económico hasta fijar matching/alcance y auditar datos.
- **Bloqueo real de adquisición:** web verifica documentación y enlace, pero descarga redirige a object-api.infra.data.gouv.fr y devuelve 500/redirect no permitido; API tabular no accesible; container.download falla y DNS directo para data.gouv.fr, tabular-api y GitHub no resuelve. Repo externo carrotly-ai/disclosures inspeccionado: no copia histórica AMF en árbol. No se ha obtenido el CSV, no se han ejecutado cálculos predictivos ni nuevos replays. Solicitar únicamente descarga/upload del CSV original por usuario si quiere desbloquear (no credenciales ni jobs ni información privada). No añadir módulo, job, motor ni pantalla. Veredicto `AMF_PUBLIC_SOURCE_SCHEMA_PASS / PRICE_METADATA_OVERLAP_21_PARIS_LISTINGS / DATA_DOWNLOAD_BLOCKED / NO_SIGNAL_RESULT / NO_PROMOTION`. LEGACY intacto.

### 2026-11-25 — Short disclosures: alternativa de acceso y perfil cuantitativo de Form 4

- HEAD de entrada `320df557cc5d2cd90978a77db491cb5de8f8939d`; el estado ya contiene protocolo preliminar AMF y bloqueo de adquisición. Se conserva sin cambiar universo/umbrales ni abrir outcomes. Jones, Reed y Waller (2016), https://doi.org/10.1093/rfs/hhw064, abstract reporta retorno anormal acumulado -5,23% a 90 días tras ciertas declaraciones y efecto inmediato no significativo. Jank/Roling/Smajlbegovic (2021), https://www.bundesbank.de/en/publications/research/research-brief/2017-10-short-selling-764476, advierten que inversores informados pueden permanecer bajo umbral; ESMA https://www.esma.europa.eu/press-news/esma-news/esma-study-shows-impact-short-selling-disclosure-investor-behaviour identifica herding y coberturas. No equiparar información publicada a todos los cortos ni a beneficio garantizado. No se ha replicado literatura.
- Alternativas de acceso verificadas documentalmente: QuiVad (https://www.quivad.com/api) agrega 23 mercados y ofrece API pública sin key, /api/company/{slug}, CSV de histórico; consultas directas /api/company/carrefour y /api/openapi.json fallaron por inaccesibilidad/cache miss. Página secundaria https://www.quivad.com/action/carrefour indexada muestra 354 declaraciones y fechas/fin publicación, pero campo Date no acredita fecha de publicación inicial y paginación cacheada de fechas distintas no constituye snapshot coherente; no usarla para outcomes. La recopilación académica https://www.fredasongdrechsler.com/web-scraping/european-short-position-data.html reporta 47.941 declaraciones/271 ISIN franceses y 13.743/90 españoles hasta septiembre 2026, pero no se recuperó archivo íntegro ni timestamp de publicación. No mezclar muestras ni remplazar fuente original con agregados. El CSV AMF original sigue siendo dependencia mínima.
- **Perfil cuantitativo ejecutado con datos de terceros (no REAL certificado de app):** LuxAlgo/market-trackers-data commit `7da610f3876308bbc276972d0869e4cc0f20cd30`, manifest.json: 17.499 filas insider-transactions, 17.459 asignadas a 2026 (99,7714%), incluye una fila 2027; no es cobertura histórica suficiente ni población completa SEC. Delta `insider/transactions/2026/2026-09-01.json` blob `dc69d106983882962395e3a941cc109758ad745e` descargado y parseado completo con conector GitHub: 1.182 filas, 0 IDs duplicados, 410 accessionNumber, 233 issuerCik, filedAt único 2026-08-31. 112 filas code P; filtro fijo para diagnóstico de cobertura formType=4, code=P, acquiredDisposed=A, isDerivative=false, ownership=direct, shares>0, pricePerShare>0, filedAt e issuerCik presentes, insider.isOfficer||isDirector, !provenance.needsReview: 57 filas / 37 filings / 36 emisores. No sumar por fila como operaciones independientes; P puede incluir compraventa privada, no demuestra open market, falta comprobar notas, 10b5-1, amendments, aceptación SEC y ticker PIT. No se abrieron precios. Fuente CC0 según README, no garantiza cobertura ni auditoría de cada fila. No cambiar protocolo AMF por estas cifras ni desarrollar un nuevo módulo de insiders.
- Estado `AMF_DOWNLOAD_STILL_BLOCKED / ALTERNATIVE_HISTORICAL_API_UNVERIFIED / FORM4_SOURCE_PROFILE_EXECUTED_INSUFFICIENT_HISTORY / NO_SIGNAL_RESULT`. Decisión: solicitar **sólo el CSV oficial AMF** vía enlace estable https://www.data.gouv.fr/api/1/datasets/r/c2539d1c-8531-4937-9cba-3bd8e9786cc5 si el usuario puede descargarlo; después perfil causal, sellar matching y evaluar cobertura antes de retornos. No solicitar credenciales, sincronización, ni replay a ciegas. No se modifica LEGACY, cartera, código o jobs. No afirmar nueva capacidad predictiva propia.


### 2026-11-25 — AMF CSV recibido: preflight cuantitativo de alcance, STOP antes de outcomes

- HEAD de entrada `58b59617c9e194fc68a8334387652cec5da838ea`; leídos estado y roadmap. Usuario aportó CSV oficial AMF `export_od_vad_20261124111500_20261124123000(1).csv`, SHA256 `4b13edb9b5070c54283dcfa0a7394a4fca6d8a83010f8e4cb981975d6ed62ca2`, 41.765 filas/8 columnas, fecha posición 2012-10-17 a 2026-11-20, publicación 2012-11-02 a 2026-11-23; 453 LEI faltantes en universo completo. 19 de 21 listings predefinidos con declaraciones por ISIN mapeado; no se añaden sustitutos. 1.267 filas relevantes. Agrupación ISIN/LEI y publicación: conflicto intradía de ratios en 11 grupos, descartar y resetear antecedente; primera fila sin antecedente no cuenta; ratio >=0,5 y superior al anterior conocido, colapsar fecha/activo; quedan 532 fechas (539 preliminares). No usar fin publicación retrospectivo.
- Criterios declarados antes de evaluar retornos: sesión informativa estrictamente posterior a publicación, NEXT_OPEN; 253 barras causales, 20 sesiones de cobertura posterior continua, separación de 20 sesiones; comparador mismo activo, consenso BUY y mismo estado WAIT/READY/STRONG, buscar en 252 sesiones previas, al menos 20 sesiones antes, sin nuevo incremento conocido en últimas 20 sesiones, diferencia absoluta momentum20 <=5 pp, minimizar diferencia y en empate elegir más reciente; controles no reutilizados ni separados menos de 20 sesiones entre sí. Control puede experimentar incremento futuro, no se condiciona a información futura. Mínimo descriptivo 50 pares/8 emisores, STOP antes de outcomes si no alcanza. Retorno bruto desde siguiente apertura y caída intraperiodo >=5% previstos, no calculados. Excluir VIV si ventana cruza 2024-12-13 por discontinuidad societaria. Estos criterios de matching son decisiones de investigación, no parámetros productivos.
- Recuperados 19 CSV completos de AndyLongest/HistoricalIndexPrices commit `bdb5c01084b314a94edfad155547d9373d0d8191` data/eurostoxx50/constituents/{ticker}.PA/prices_daily.csv, EUR adjusted, fuente secundaria STATIC_REFERENCE, identidad histórica/PIT no certificada. Fechas de cobertura dispares; máxima 2025-08-22; se rompe segmento ante OHLCV inválido, quality_flag no vacío, hueco >10 días, o desorden. No rellenar ni sustituir. Consenso y timing replicados en JS con fórmulas inspeccionadas de blobs `1562f219a073d31f4ff107cbab33f43aa4a4a25d` y `dd99821d797da27861f9e64956a2c840c3dc1beb`, DFR histórica con suelo 0 tomada de cashBenchmark.ts. Es réplica descriptiva de BUY/timing, no invocación certificada del motor completo ni replay; no valida shortlist/gate/allocator ni V8 incremental. No se han ejecutado guards/tsc ni usado Actions. El entorno local del chat no resuelve DNS raw.githubusercontent.com; acceso por conector GitHub.
- Resultado preflight (19 activos): 532 fechas de incremento, 238 con cobertura, 101 episodios separados, 31 BUY (27 WAIT, 3 READY, 1 STRONG), 25 pares en 11 activos. Pares por ticker: AI 1, AIR 3, BN 1, BNP 0, CA 5, CS 0, DG 1, EL 6, ENGI 0, GLE 0, KER 0, ORA 1, RI 0, SAF 0, SAN 1, SGO 2, SU 0, TTE 3, VIV 1. Por tanto no alcanza mínimo 50 pares y la coincidencia con timing favorable es de sólo 4/101 episodios antes de matching. No calcular outcomes, no concluir ausencia de valor predictivo; alcance insuficiente de este piloto, no de todo AMF. No cambiar universo, matching ni thresholds retrospectivamente para forzar PASS; cualquier ampliación con datos PIT/REAL y cobertura hasta 2026 debe justificarse y congelarse antes de outcomes, separada de promoción. No cambiar código, jobs, pantallas, LEGACY ni política Forward Risk.
- Veredicto `AMF_ACQUISITION_PASS / STATIC_REFERENCE_MATCHED_COVERAGE_FAIL / NO_OUTCOMES_OPENED / NO_PROMOTION`. No pedir al usuario repetir descarga ni ejecutar replay general.


### 2026-11-25 — AMF: downside incremental condicionado a HOLD/ADD, diagnóstico ejecutado

- HEAD de entrada `ce0f3f1457ae14beb35fa9a22a2e1337e7a1bce5`; estado y roadmap leídos. Se volvió a parsear CSV original (SHA256 4b13edb9b5070c54283dcfa0a7394a4fca6d8a83010f8e4cb981975d6ed62ca2), se verificaron 1.267 filas en 19 ISIN del mapping previo, 11 grupos conflictivos, 547 incrementos por titular, 532 fechas/activo distintas. No se usó fecha fin de publicación. Se recuperaron los mismos 19 CSV de cotizaciones del commit externo bdb5c01084b314a94edfad155547d9373d0d8191, mismos blobs y filtros de cobertura que en preflight. Fuente secundaria STATIC_REFERENCE, cobertura máxima 2025-08-22, no master PIT certificado.
- Pregunta distinta al filtro de compra que no alcanzó cobertura: ¿hay downside adicional en activos hipotéticamente mantenidos cuando consenso recomienda HOLD/ADD y aún no REDUCE_REVIEW? No son posiciones reales de cartera ni se ejecuta gate/allocator/replay. Antes de outcomes: conservar definición de evento, sesión posterior a publicación, NEXT_OPEN, 253 barras, discontinuidades, horizonte 20, caída intraperiodo >=5% desde siguiente apertura, matching temporal previo de 252 sesiones/momentum20 <=5 pp, mismo activo y ahora mismo estado existingPositionAction HOLD o ADD, excluir REDUCE_REVIEW; control al menos 20 sesiones anterior, sin incremento en últimas 20 sesiones, no reutilización ni solape entre controles; mínimo 50 pares/8 emisores. No cambiar política productiva. Se replicó la fórmula de existingPositionAction de StrategyConsensusEngine (blob 1562f219a073d31f4ff107cbab33f43aa4a4a25d) en JS; tipos BCE leídos de cashBenchmark.ts. No se invocó el motor completo ni V8, ni guard/tsc; cálculo diagnóstico breve aislado, no Actions.
- Cobertura: 532 fechas, 238 cubiertas, 101 episodios separados, 46 HOLD, 21 ADD, 34 REDUCE_REVIEW (ya advertidos por consenso, no outcomes de este grupo); 67 elegibles, 55 pares/16 activos, 36 HOLD y 19 ADD. Distancia media absoluta momentum20 0,947929 pp; diferencia media volatilidad anualizada -0,875706 pp (no matching exacto por volatilidad). Se supera mínimo descriptivo, se calcularon outcomes.
- Primario: 22/55 (40,000%) eventos frente a 19/55 (34,545%) controles alcanzaron caída intraperiodo >=5%; +5,455 pp. Discordantes 14 sólo evento, 11 sólo control, por tanto evidencia débil, no significación demostrada. Retorno bruto medio 20 sesiones -0,747434% vs +0,437276% = -1,184710 pp. HOLD: 15/36 vs 13/36, retornos -1,546298% vs +0,492042%; ADD: 7/19 vs 6/19, retornos +0,766204% vs +0,333508%. Ponderación uniforme por emisor: diferencia riesgo +8,690476 pp, retorno -0,579792 pp. Carrefour 10 y Essilor 14 pares (24/55); sin independencia temporal transversal garantizada, sin inferencia causal ni intervalos certificados, posible censura y confusión de régimen temporal. Controles pueden experimentar nuevos incrementos después de información, no se filtran con futuro.
- Pares por activo (n, caídas evento/control, retorno medio evento/control %): AI 3,2/1,-2.7440/2.2851; AIR 3,0/1,9.2359/0.2187; BN 2,1/0,-1.0466/-1.7213; BNP 3,2/1,-5.8025/1.4923; CA 10,5/3,-3.9520/1.5166; CS 2,1/2,2.4604/-0.9517; DG 2,1/0,-3.4473/6.3517; EL 14,4/6,-0.2209/-1.1591; GLE 2,1/0,-0.8569/3.8443; KER 2,1/1,-3.9730/-2.8047; ORA 1,0/0,0.8906/5.3222; RI 1,1/0,-6.9308/-1.6245; SAN 1,0/0,6.4598/2.0905; SGO 4,1/1,2.5905/0.9546; TTE 4,2/2,-2.1861/-0.3282; VIV 1,0/1,11.1258/-4.6067. Nota: la lista contiene 16 emisores con pares; suman 55. (La fuente de precios ajustados y el ISIN actual no certifican continuidad societaria PIT; VIV tras 2024-12-13 excluido.)
- Veredicto `AMF_HOLD_ADD_DESCRIPTIVE_COVERAGE_PASS / WEAK_MIXED_DOWNSIDE_INCREMENT / CONSUMED / NO_PROMOTION`. No convertir resultado en venta, demora, sizing ni regla de cartera. No seleccionar HOLD retrospectivamente para promoción ni retunear. No demuestra valor adicional sobre V8 ni rentabilidad neta. Para eventual nueva prueba, necesitar universo e identidad históricos certificados, cotizaciones REAL completas, comparadores contemporáneos y control de clustering, preregistrados en muestra independiente; no lanzar replay general ni añadir módulos. LEGACY y políticas Forward Risk intactos.


### 2026-11-25 — Credit watch y fuente alternativa de identidad histórica ESMA

- HEAD de entrada `357d35e7c5f0a25c2325f0c397c42120b23dcc12`; revisados estado, roadmap, ledger y contrato Fase 8. No consta investigación anterior específica de credit watch/issuer downgrades en PROJECT_STATE. Hipótesis distinta de short disclosures: primera revisión negativa de rating de emisor (no simple downgrade de un bono concreto, ni agregado macro V8) podría aportar alerta temprana de downside sobre consenso HOLD/ADD; no asumir que genera ventas.
- Evidencia externa: meta-análisis Wealth Effects of Bond Rating Announcements (https://ideas.repec.org/a/mfj/journl/v22y2018i3-4p211-254.html), abstract: 53 estudios, 421 submuestras, 44.713 anuncios, CAR medio alrededor de anuncio -1,64% downgrade y +0,28% upgrade; no representa retorno posterior a NEXT_OPEN. What Moves Stock Prices Around Credit Rating Changes (https://doi.org/10.1007/s11142-020-09573-6), abstract/extractos: precio se mueve antes de downgrade, reacción a rating de emisor a largo plazo, no a rating aislado de instrumento; apertura del artículo PMC bloqueada. Informational efficiency of credit default swap and stock markets (https://www.sciencedirect.com/science/article/pii/S0378426604001104), extracto: retorno anormal negativo en días de review para downgrade, no en downgrade efectivo en análisis combinado. Liu/Sun (https://doi.org/10.1177/0148558X15598448), abstract: menor underperformance posterior a rebajas precedidas por watch y posible recuperación operativa; no inferir señal rentable después del primer watch. Ningún resultado replicado ni prueba de incrementalidad sobre motor.
- Fuente ERP oficial https://registers.esma.europa.eu/publication/searchRegister?core=esma_registers_radar, histórico desde 2015-07-01; artículo 11a https://www.esma.europa.eu/publications-and-data/interactive-single-rulebook/crar/article-11a-european-rating-platform exige fecha/hora de publicación, excluye ratings exclusivamente de pago. Consulta pública devuelve CAPTCHA y sin datos; no intentar eludirlo. Ayuda A2A https://registers.esma.europa.eu/publication/helpApp no documenta core ERP. Inspección README y árbol master de paquete oficial https://github.com/European-Securities-Markets-Authority/esma_data_py: soporte MiFID/FIRDS/SSR, no ERP documentado. CEREP estadístico agregado no sirve como panel de alertas por emisor. https://ratingshistory.info/ lista Fitch corporate 123.356 líneas y financial 309.230 en snapshot 2026-07-01, pero no son observaciones de revisiones negativas independientes; SEC https://www.sec.gov/data-research/structured-data/rating-history-files-publication-guide permite retrasos 12/24 meses según financiación de rating. No confundir fecha acción con disponibilidad ni asumir que los dumps contienen primera revisión negativa o prensa pública. No se descargaron filas de rating ni se abrieron outcomes. `CREDIT_WATCH_EVIDENCE_MIXED / PUBLICATION_SOURCE_GATE_BLOCKED / NO_SIGNAL_TEST`.
- Hallazgo de infraestructura independiente: FIRDS oficial (https://www.esma.europa.eu/document/firds-instructions-access-and-download-full-and-delta-reference-data-files), documento ESMA65-8-5014 rev3 09-02-2022, §§2,3.4,4.2,4.3; revisado texto y captura de p.12. FULINS semanal contiene activos vigentes; DLTINS diario conserva alta/modificación/cancelación/terminación ISIN-MIC; registros inválidos/cancelados y notificaciones tardías requieren tratamiento explícito. La guía describe versionado de validez y consulta por fecha efectiva T e información disponible X. Es candidato de población para `HISTORICAL_INSTRUMENT_MASTER_V1` ya existente (Fase 8 cerrada estructuralmente, EODHD HTTP 402 anterior); no crear master paralelo. No equivale a cotización histórica ni resuelve ticker Yahoo, divisa/listing operable, identidad corporativa/delist return o pertenencia a índice. Conservar fecha de archivo publicado por separado de fecha efectiva, evitar backfill causal desde último snapshot, distinguir retirada de un MIC de desaparición económica (Brexit 2020 ejemplo oficial https://www.esma.europa.eu/press-news/esma-news/publication-financial-instruments-reference-data-after-end-brexit-transition).
- Preflight de acceso FIRDS: endpoint documentado `https://registers.esma.europa.eu/solr/esma_registers_firds_files/select`, consultas por publication_date para 2018-01-07 y 2025-01-05 fallan por inaccesibilidad desde web del chat; no se ha acreditado retención íntegra de archivos antiguos, ni descargado/parseado XML. El paquete oficial sí implementa listado FIRDS por publication_date. Próximo gate de datos, antes de nueva familia de señales: acreditar un FULINS_E histórico y deltas consecutivos con metadatos de publicación, inventario de partes y continuidad; si fuente permite, piloto limitado de ISIN-MIC con cambios históricos verificables y unión a barras reales, sin declarar COMPLETE_POINT_IN_TIME. No pedir usuario ejecutar un replay ni crear jobs/pantallas. `FIRDS_DOCUMENTED_SOURCE_PASS / HISTORICAL_FILE_ACCESS_UNVERIFIED / NO_MASTER_POPULATION`. LEGACY, código y Forward Risk intactos.


### 2026-11-25 — Fase 8: identidad histórica y vigencia del ticker

- HEAD de entrada `9db756066cf53f7cdb36fac2136c56bbfa3cf702`. Revisión de ESMA FIRDS y biblioteca pyfirds: documentación confirma consulta por fecha efectiva y fecha de conocimiento, descarga con checksum y parsing incremental. Acceso a archivos históricos no acreditado; no poblar master ni declarar COMPLETE. https://bunburya.github.io/pyfirds/usage.html
- Defecto reproducido en historicalInstrumentMaster.ts: resolver por OR/orden de filas podía asignar un ticker reutilizado a ISIN incorrecto, aceptar ISIN desconocido por fallback, aceptar identidad contradictoria o alias futuro/expirado. El control COMPLETE también podía considerar cubierto un registro con ticker no vigente.
- Corrección acotada a master opcional existente: ISIN explícito único obligatorio, conflicto canonical ID/ISIN rechazado, ticker-only ambiguo rechazado, filtro por alias del catálogo vigente en fecha y comprobación COMPLETE usa ese filtro. No cambiar replay sin master ni política económica.
- Prueba aislada previa a publicación (funciones reales extraídas y eliminadas anotaciones TS, validadores auxiliares stub): 9 casos, 9/9 candidato, 7/9 fallaban en original. Se añaden 8 asserts al guard existente, no nuevo job. Guard completo y TypeScript global pendientes: entorno sin acceso al checkout/dependencias por DNS; no se afirma PASS de CI ni validación REAL. Se comprobaron seals prospectivos R2, infraestructura F7, profitability future-forward start/value y TimesFM Stage B: no referencian historicalInstrumentMaster. No modificar seals. Fase 8 sigue con datos incompletos; no se ejecutaron replays ni alteraron órdenes/LEGACY.


### 2026-11-25 — Fase 8: guard histórico sobre cotización real en la fecha

- HEAD de entrada `944af03cf8d09581ebbcd581d10afd564a7e3346`. Se ejecutó la lógica íntegra del unit historicalInstrumentMaster del commit con catálogo real (38 activos/36 identidades, 0 PIT actuales), validador real y fuente real del causal engine, mediante eliminación mecánica de anotaciones TS en entorno JS: PASS. No sustituye ejecución TypeScript/CI.
- Auditoría de causalUniverseBacktestEngine: buildAssetPriceMap mantiene último cierre como marca densa y antes lo podía reutilizar como Open de ejecución. La comprobación COMPLETE sólo verificaba assetId en dataset, no cotización en informationDate. Un ticker del dataset distinto al del catálogo también podía superar la comprobación. Limitación peligrosa al incorporar delistados.
- Cambio restringido a opción master PIT: actualPitBarAtDate requiere ticker concordante, exactamente una barra en fecha, OHLC positivo/finito/coherente. COMPLETE falla si falta esa barra informativa, PARTIAL no puntúa ese activo. Para rebalanceo PIT, antes de decisión/ejecución se exige barra real de executionDate a seleccionados y posiciones ya mantenidas; si falta, falla cerrado sin reordenar por futuro ni fabricar venta/apertura. No modifica selección/rebalance sin master. Es criterio conservador: calendarios de mercado diferentes pueden bloquear un replay; para superar esa limitación se necesitarán calendarios y reglas explícitas de suspensión/acciones corporativas, no rellenar precios. La marca para valoración diaria sigue sin modelar liquidación por delisting; no afirmar cobertura económica de delistados sin datos de evento y proceeds.
- 8 fixtures aislados sobre el helper candidato: PASS (fecha, ticker, duplicado, OHLC, ausencia). Añadidos 4 regresiones al unit causal existente (COMPLETE falta informationDate, PARTIAL no selecciona, ambos scopes falta NEXT_OPEN). No se ejecutó unit causal completo ni tsc global por entorno sin checkout/dependencias; no se afirma PASS de estos 4 tests. Los cinco seals prospectivos inspeccionados (R2, infraestructura F7, profitability start/value, TimesFM Stage B) no referencian causalUniverseBacktestEngine. No se ejecutó replay largo ni se cambió política productiva. FIRDS sigue sin archivo histórico descargado.


### 2026-11-25 — Fase 8: cierre de huecos de identidad, valoración y horizonte PIT

- HEAD de entrada `f5eb311c0b9ab952e8136158666c1a4878940c7f`. CI automático de ese SHA: run 45566205375, product-quick-closure SUCCESS; TypeScript, build, HTTP smoke y guards productivos de su workflow PASS. No incluye los dos units específicos Fase 8. No se han lanzado Actions manuales, backtests ni descargas de mercado.
- Defectos adicionales acotados al replay con master explícito: COMPLETE podía continuar más allá del horizonte del master o de un registro, omitiendo instrumentos y conservando etiqueta completa; una posición mantenida podía seguir valorándose a último cierre tras desaparecer su alias o faltar barra en un día sin rebalanceo; un ticker activo en informationDate podía dejar de serlo en executionDate.
- Cambio: COMPLETE exige horizonte válido cada fecha, incluso sin posiciones; PARTIAL sigue filtrando por evidencia. En cada sesión, un holding PIT necesita identidad/alias vigentes y una barra observada coherente; de lo contrario falla cerrado sin inventar precio, proceeds, pérdida o venta. Antes de ejecutar se verifica vigencia del alias también en executionDate, sin utilizar el resultado para modificar retrospectivamente el ranking. Modo sin master, LEGACY y motor productivo sin cambios. Limitación explícita: pueden bloquearse suspensiones o festivos de mercados desalineados; no se ha implementado su valoración, liquidación de delistings ni master bitemporal completo.
- Se añadieron 4 asserts de horizonte al unit del master y 3 regresiones sintéticas al unit causal existente. Lógica del unit master candidato PASS ejecutada en JS con eliminación mecánica de anotaciones TS, catálogo real y fuente del motor. El unit causal completo aún no se ha ejecutado; nuevo SHA requiere CI/TypeScript. No afirmar PASS económico, ni población FIRDS; no se altera ningún seal.


### 2026-11-25 — Fase 8: verificación de CI y datos de eventos de exclusión

- HEAD de entrada `ef60dc0a928075f940f9244427fcda4f5c29d7b6`. CI automático run 45566608717, SHA exacto, SUCCESS: TypeScript global, build y arquitectura productiva, entre otros guards del workflow rápido. No ejecuta los units específicos historicalInstrumentMaster/causalUniverseBacktest; master lógico probado previamente, unit causal completo pendiente. No se lanzaron Actions ni replays manuales. https://github.com/fmaranis/Trading/actions/runs/45566608717
- Inventario de fuentes de eventos: Euronext Cash Market Notices (https://www.euronext.com/en/products-services/cash-market-notices) incluye fecha de emisión/efectividad y avisos de exclusión/suspensión; acceso a cada aviso para inversor particular indicado como 12,50 EUR (https://connect.euronext.com/en/datashop/notices). BME End-of-Day and Historical Services (https://www.bolsasymercados.es/en/bme-exchange/prices-and-markets/market-data-services/end-of-day-and-historical-services.html) documenta masters y admisiones/exclusiones, no se acredita acceso bulk gratuito. Repo YLiu95/delisted-equity-data README y árbol inspeccionados: Europa continental incluye sólo listas curadas de casos notables (DE ~7, FR ~8, NL ~3, CH ~5 según README), falta licencia explícita, ISIN y fecha de conocimiento no garantizados; no importar a master. BCE estudio https://www.ecb.europa.eu/press/fie/box/html/ecb.fiebox202406_07.pl.html usa Orbis/Bloomberg/Compustat; 1.001 bajas en cinco bolsas 2015-22; no es dataset libre por instrumento. No se compra ningún servicio.
- Caso documental OPDENERGY ES0105544003, CNMV anuncio de GCE 21-03-2024 https://www.cnmv.es/webservices/verdocumento/ver?t=%7Bed445e6e-78fb-4d2b-929f-e71c5a1f9027%7D: OPA aceptada por 99,6%, anuncio squeeze-out a 5,85 EUR/acción, solicitud suspensión tras cierre 03-04, fecha operación 15-04 y liquidación prevista 17-04. BME aviso https://www.cnmv.es/webservices/verdocumento/ver?t=%7B30c08b12-0098-48a3-b71a-b1b5d70f6d5d%7D publicado 17-04-2024 16:30 UTC, confirma liquidación realizada y exclusión XMAD efectiva 18-04-2024 00:00 UTC; no inferir hora exacta abono de cada broker. Precio y fechas son hechos documentales, no nueva señal, ni se implica que la oferta garantizara pago antes de su efectividad. Distinción imprescindible: announcement/knownAt, trading halt, entitlement/operation, actual settlement, delisting.
- Caso BANCO POPULAR, CNMV comunicado 07-06-2017 https://www.cnmv.es/webservices/verdocumento/ver?t=%7B8784c107-17c0-46cf-8b02-76d96220bd82%7D: extinción del capital de accionistas originales sin contraprestación por resolución efectiva inmediata, no confundir 1 EUR total pagado por Santander por nuevas acciones con precio recuperado por accionista anterior. Suspensión antes de apertura. Texto de tres PDF inspeccionado, screenshot solicitado y no disponible por cache miss. Casos ilustrativos elegidos por disponibilidad documental, no prueba poblacional ni resultados de estrategia.
- Auditoría contrato existente scripts/researchCorporateActionsFailClosedV1.mjs (blob 3475a95764390b41c1f2af723385e3100e6510fa): admite exclusivamente ORDINARY_CASH_DIVIDEND con PROVIDER_TOTAL_RETURN; structural events quedan explícitamente bloqueados. No relajar ese guard, ni cambiar seals. Eventual extensión de contabilidad deberá registrar entitlement no desplegable, efectivo neto en settlement, costes/tax lot, cambios de ISIN y base raw/adjusted sin doble conteo; distinguir suspensión/reanudación de extinción efectiva. No aplicar automática pérdida cero o último cierre a todos los delistings. Primero acreditar fuente y cobertura, después congelar tratamiento genérico separado de resultados. No programar sobre estos dos casos particulares. `CORPORATE_ACTION_DOCUMENTARY_CASES_PASS / BULK_SOURCE_NOT_VERIFIED / ACCOUNTING_FAIL_CLOSED / NO_PROMOTION`. Fase 8 aún sin población FIRDS ni cobertura de resultados de delistings; no intervención requerida.


### 2026-11-25 — Fase 8: regresiones en cierre rápido existente

- HEAD de entrada `7b1c9d9a3c846eb55c5f68d126dbe710d862ec93`. Se incorpora al workflow ya existente product-quick-closure un único paso de tests deterministas `historicalInstrumentMaster.unit.ts` y `causalUniverseBacktest.unit.ts`. Son fixtures sintéticos locales, sin mercado, credenciales, cálculo research ni replay largo. El segundo verifica integración de selección/contabilidad causal con series de 760 barras ficticias/6 activos. Se conservan tsc previo, todos los guards y timeout; no crear job, pantalla, workflow independiente ni lanzamiento manual. No modificar lógica ni seals. Resultado de ejecución de nuevo SHA pendiente al publicar.


### 2026-11-25 — Fase 8: tests completos PASS y evaluación de snapshots de cartera N-PORT

- HEAD de entrada `9cefe2b1d161f8dd732632ccfd6c9aff7b3368c5`; workflow product-quick-closure run 45573099514 (https://github.com/fmaranis/Trading/actions/runs/45573099514), SHA exacto, COMPLETED/SUCCESS. El nuevo paso Historical instrument identity and PIT integration (fixture-only) terminó SUCCESS, por tanto los dos comandos tsx completos históricos y causal ejecutaron sin error, incluidas las regresiones añadidas en 944af03, f5eb311 y ef60dc0. TypeScript, build web/server, HTTP smoke y todos los guards del cierre rápido también PASS. No mercado, backtest largo, descarga de datos ni Actions manuales. Cierra las comprobaciones de código pendientes, NO la población histórica ni la contabilidad de eventos estructurales.
- Alternativa de fuente de universo acotado: SEC Form N-PORT (https://www.sec.gov/data-research/sec-markets-data/form-n-port-data-sets) incluye informes de posiciones públicos desde 2019Q4, datasets trimestrales ~229–691 MB. La disponibilidad causal es la difusión pública del informe, no reportPeriod; conservar accession, aceptación/difusión, reportPeriod, versión/amendment y hash. No tratar el fondo como índice exacto, ni utilizar una posición del fondo como prueba de admisión continua, baja, símbolo Yahoo, primera fecha de cotización o elegibilidad EUR. No reconstruir retrospectivamente desde composición actual.
- Probes FEZ, SPDR Euro STOXX 50 ETF (serie SEC S000006392): informes reportPeriod 2025-03-31, 2025-09-30, 2026-06-30 aceptados respectivamente 2025-05-28 13:40:07, 2025-11-26 10:13:57 y 2026-08-28 12:27:15 (hora EDGAR; no inferir otra zona). Accession 0001752724-25-125188, 0001410368-25-031969, 0001410368-26-089491. XML indexado de último incluye ASML NL0010273215, Inditex ES0148396007, Siemens Energy DE000ENER6Y0, Iberdrola ES0144580Y14, currencyConditional EUR, unidades NS, payoff Long, assetCat EC y porcentajes NAV; separa futuros DE/NC. También localizado XML indexado histórico 0001752724-20-111794. Acceso íntegro de tres XML por open falla cache miss, no parseo de población ni inferencia de cobertura. IEUR (serie S000045102) documento 0001752724-24-294771 reportPeriod 2024-10-31, aceptación 2024-12-26 10:52:13, XML 940003 bytes, anexo 2107932; acceso íntegro cache miss/tamaño. No descarga bulk, no precios/outcomes ni backtest. `NPORT_DOCUMENTARY_SOURCE_PASS / FULL_SNAPSHOT_ACCESS_UNVERIFIED / NO_PIT_POPULATION`. No utilizar extractos como master.
- Alcance arquitectura verificado estáticamente: historicalInstrumentMaster.ts sí está integrado en causalUniverseBacktestEngine.ts, pero dynamicHistoricalReplay.ts, dynamicHistoricalReplayCore.ts y historicalReplayAudit.worker.ts NO referencian ese master ni historicalCatalogAtDate. La fase 8 es un componente probado del backtest causal de universo, no cobertura PIT del replay dinámico Custodia. No agregar otro motor ni tocar core sellado o tests históricos consumidos. Si se acredita fuente y master acotado, integrar por el punto de elegibilidad común del replay productivo con paridad y contratos explícitos, antes de afirmar eliminación de survivorship. Evitar duplicación, no ejecutar replay para demostrar algo que falta en los datos. `PHASE8_CODE_REGRESSION_PASS / HISTORICAL_DATA_AND_DYNAMIC_CORE_INTEGRATION_PENDING`.
- No cambios productivos, nuevos jobs, ni nuevas investigaciones paramétricas. No solicitar intervención; siguientes vías sólo si aportan evidencia material.


### 2026-11-25 — Fase 8: reconstrucción histórica IBEX 35 y divergencias de fecha/identidad

- HEAD de entrada `c4a8894b047a2a6ccec9544cbae0051f2d05b9b7`; estado y roadmap revisados. Fuente primaria BME: aviso 09/2016 de 14-12-2016, composición efectiva 19-12-2016 (https://www.bolsasymercados.es/dam/descargas/indices/notices/index-manager/ag0916.pdf), 35 códigos iniciales. Histórico oficial (https://www.bolsasymercados.es/dam/descargas/indices/composicion-ibex-35-es-en.pdf): texto extraído edición septiembre 2026, captura página 3 edición junio 2026 (inconsistencia de versión de caché). Se limita el cálculo al rango común verificado, revisiones 104–136, hasta 22-06-2026 inclusive. No extrapolar la captura a septiembre ni afirmar hash de bytes del PDF. Captura de aviso 2016 no disponible; texto completo leído.
- **Reconstrucción ejecutada en JS**, manualmente transcritos códigos de snapshot inicial y cambios, aplicados en orden de fecha (revisión 108 está antes de 109/110 en tabla, aunque su fecha es posterior). 33 filas de revisión, 20 con cambios, 17 altas y 17 bajas incluyendo 3 cambios de código (GAM→SGRE, GAS→NTGY, REE→RED), 52 símbolos distintos, 34–35 componentes, ninguna eliminación inexistente ni alta duplicada. Dos contrastes independientes contra avisos completos BME: 19-12-2022 (aviso 22/2022, https://www.bolsasymercados.es/dam/descargas/indices/notices/index-manager/aviso-gestor-indices-22-22.pdf): 34 miembros, excluida fila PHM marcada exclusión; 23-12-2024 (aviso 19/2024, https://www.bolsasymercados.es/dam/descargas/indices/notices/index-manager/aviso-gestor-indices-19-24.pdf): 35 miembros; en ambos 0 símbolos faltantes/extra. Capturas 2024 páginas 2–3 contrastadas; 2022 cache miss, texto completo leído. No se usa catálogo vigente para reconstrucción hacia atrás. No guardar/republicar tablas completas protegidas de BME; conservar referencias y agregados, comprobar condiciones de uso antes de ingestión distribuida.
- **Error material de semántica temporal:** revisión histórica 104 fecha 07-06-2017, pero aviso original POP 08/2017 (https://www.bolsasymercados.es/dam/descargas/indices/notices/technical-advisory-committee/ac08-17-pop.pdf) publicado 07-06, exclusión efectiva 08-06, ajuste al cierre 07-06 a precio técnico 0. No confundir pérdida real del accionista con ajuste técnico de índice. Revisión 105 fecha 16-06-2017, pero aviso gestor 01/2017 (https://www.bolsasymercados.es/dam/descargas/indices/notices/index-manager/ag0117.pdf) confirma COL efectiva 19-06, ajuste cierre 16-06. Revisión 109 ABE fecha 09-05-2018 coincide con efecto previsto en aviso 06/2018 de 17-04 (https://www.bolsasymercados.es/dam/descargas/indices/notices/technical-advisory-committee/ac06-18.pdf), condicionado al plazo OPA. PUIG/MEL aviso 10/2024 de 09-07, efectiva 22-07, ajuste cierre 19-07 (https://www.bolsasymercados.es/bme-exchange/docs/Indices/Avisos/esp/comiteasesor/Aviso_Comite_IBEX_10-24.pdf). No interpretar indiscriminadamente fecha tabla como primera sesión de pertenencia. Probes de screenshots de avisos 2017/2024 de cambio devolvieron cache miss, texto leído.
- **Error material de identidad:** FER no cambia de símbolo en tabla, pero aviso comité 09/2023 de 13-06 (https://www.bolsasymercados.es/dam/descargas/indices/notices/technical-advisory-committee/aviso-comite-ibex-09-23.pdf) anuncia exclusión de Ferrovial SA e inclusión simultánea de Ferrovial SE para 16-06. ISIN antiguo ES0118900010 acreditado en CNMV (https://www.cnmv.es/portal/otra-informacion-regulada-corporativa/derechos-voto-capital?Nif=A81939209&lang=es); nuevo NL0015001FS8 anunciado por emisor (https://www.ferrovial.com/es/accionistas-e-inversores/hechos-relevantes/otorgamiento-de-la-escritura-de-fusion-en-paises-bajos/), mismo FER, negociación en Madrid/Amsterdam desde 16-06-2023. No contar 52 códigos como 52 identidades económicas, ni empalmar automáticamente precios o posiciones. GAM→SGRE es cambio de nombre/código SIBE, aviso operativo BME 57/2017 (https://www.bolsasymercados.es/dam/descargas/regulacion/renta-variable/sociedad-de-bolsas/instrucciones-operativas/2017/57-17.pdf). La coincidencia de dos snapshots no certifica identidad/fechas intermedias ni todas las operaciones societarias.
- Veredicto `IBEX35_SYMBOL_MEMBERSHIP_RECONSTRUCTION_PASS / EFFECTIVE_DATE_AND_ISIN_AUDIT_PENDING / NO_MASTER_POPULATION`. Es avance real en universo de índice limitado, no prueba de listing completo ni de mercado europeo completo. Siguiente puerta: avisos contemporáneos para todas las revisiones con cambios, guardar anuncio/ajuste/efectividad separados, verificar ISIN y continuidades por intervalo, precios REAL y operaciones societarias. No convertir primera fecha de pertenencia en listingDate ni salida de índice en delistingDate; separar membership de identidad. No abrir outcomes ni lanzar replays. No modificar master productivo, LEGACY, seals ni añadir jobs.


### 2026-11-25 — Diagnóstico AMF de posiciones cortas: archivado sin promoción

- Objetivo: evaluar si las declaraciones de incremento de cortos aportan información incremental para evitar compras perjudiciales del motor (no abrir posiciones short). Fuente AMF facilitada por el usuario: CSV histórico, SHA-256 `4b13edb9b5070c54283dcfa0a7394a4fca6d8a83010f8e4cb981975d6ed62ca2`. Recontado directamente: 41.765 declaraciones, 273 ISIN, cero duplicados exactos, publicaciones 2012-11-02 a 2026-11-23. Usar disponibilidad por publicación, no fecha efectiva de posición; sin hora intradía demostrada, no asumir disponibilidad antes de apertura/cierre. Ausencia de declaración no significa ausencia de cortos (umbral de publicación).
- Resultados históricos **reportados en el chat de investigación del 2026-11-25**, recuperados para continuidad, no recalculados independientemente en esta sesión: universo de 21 acciones francesas; contraste BUY insuficiente (31 episodios: 27 WAIT, 3 ENTRY_READY, 1 ENTRY_STRONG; mínimo previsto 50 parejas/8 empresas). Contraste HOLD/ADD emparejado: 55 parejas/16 empresas, caída >=5% a 20 sesiones 22/55 (40,0%) con incremento vs 19/55 (34,5%) sin; retorno medio reportado -0,75% vs +0,44%; HOLD -1,55% vs +0,49%; ADD +0,77% vs +0,33%. No hay evidencia consistente para una regla BUY/SELL/ADD ni prueba de rentabilidad de cartera frente al structural core. No se ha recuperado ledger emparejado con OHLCV para certificar cálculos o inferencia; red del entorno de cálculo no permite acceder a Yahoo/Stooq.
- Decisión: `AMF_SHORT_DISCLOSURE_DIAGNOSTIC_ARCHIVED / BUY_INSUFFICIENT_REACH / NO_ECONOMIC_POLICY_EVIDENCE / NO_PROMOTION`. Muestra consumida para diseño/promoción; no retunear ni ampliar fuentes de cortos por rutina. Conservar el hallazgo como contexto research no operativo. Ningún nuevo job, pantalla, indicador productivo o motor. Prioridad estratégica intacta: ventaja económica neta frente al structural core mediante diagnóstico de decisiones accionables y una política congelada confirmada en muestra independiente. No pedir al usuario descargar otra vez el CSV ya recibido.


### 2026-11-25 — Difusión sectorial entre empresas: diagnóstico histórico ejecutado, no promoción

- Pregunta nueva (no 52W sectorial ni pendiente propia): entre acciones con retorno de las últimas cinco sesiones negativo, ¿la subida media de sus pares sectoriales anticipa recuperación incremental posterior? Fundamento: Hou, Industry Information Diffusion and the Lead-Lag Effect in Stock Returns (https://papers.ssrn.com/abstract=463005); Hong/Torous/Valkanov, Do Industries Lead Stock Markets? (https://www.sciencedirect.com/science/article/pii/S0304405X06001383). No se replica exactamente su diseño por tamaño de empresa ni se asume ventaja ejecutable.
- Protocolo descriptivo fijado antes de consultar CSV completos, ejecutado directamente en JS a partir de `AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191` (STATIC_REFERENCE; fuente ya usada en otros pilotos; no holdout). Ficheros `data/eurostoxx50/constituents/<ticker>/prices_daily.csv` e `index_prices_daily.csv`; calendario SX5E 2.713 sesiones, 2014-10-31 a 2025-08-22. Grupos manuales: bancos BNP.PA BBVA.MC SAN.MC ISP.MI UCG.MI DBK.DE GLE.PA; autos BMW.DE MBG.DE VOW3.DE STLAM.MI; seguros ALV.DE CS.PA MUV2.DE; eléctricas ENEL.MI IBE.MC ENGI.PA EOAN.DE RWE.DE. Clasificación descriptiva, no taxonomía PIT ni ordenamiento por capitalización causal. 19 archivos y benchmark recuperados completos según filas devueltas, 46 filas de acciones inválidas en checks de OHLC coherente/positivo, volumen positivo, EUR, ajuste split/dividendo y has_ohlcv=true; cero duplicados entre filas válidas. No rellenar huecos, exigir todas las fechas de calendario del índice para el intervalo y no cruzar hueco >10 días. Índice SX5E es price index, no total return, no core EUNL.
- Señal: sólo viernes de calendario SX5E; retorno close/close en cinco sesiones anteriores <0 de la acción, con al menos dos pares distintos con seis cierres consecutivos válidos en fechas exactas. A = media equiponderada de retorno5 de otros pares >0, B <=0. No outcomes para construir señales. Desde NEXT_OPEN a cierre t+20 primario y t+5 secundario; censurar si horizonte incompleto. Emparejamiento descriptivo sin reemplazo por ticker, año, bin propio (-inf,-5%), [-5%,-2%), [-2%,0), signo retorno5 del índice; recorrer A cronológicamente y seleccionar B de mínima distancia de índice temporal, desempate por primera fecha, sin usar outcome; eliminar parejas con outcome incompleto por horizonte. B puede ser posterior a A: control retrospectivo para diagnóstico, no política operativa. Sensibilidad predefinida de calendario: sólo cada quinto viernes desde 2014-10-31 (módulo cinco semanas, sin escoger grupo/resultado). Los pares pueden compartir shocks y no prueban independencia estadística.
- 3.599 situaciones con retorno propio negativo, 173 sin dos pares, 3.426 elegibles, 699 grupo A, 2.727 B. 118 outcomes20 y 35 outcomes5 censurados. Bruto sin emparejar 20d: A n668 media +0,951%, win 53,892%, exceso SX5E +0,403 pp; B n2640 media +1,259%, win 56,515%, exceso +0,170 pp; diferencias de caída previa medias -1,397%/-3,643%. Emparejado 20d 425 parejas/19 acciones: media +1,586%/+0,890%, win 57,176%/54,588%, exceso descriptivo +0,652/+0,163 pp, beat SX5E 52,0%/54,824%, diferencia retorno +0,695 pp, gana A en 53,176% de parejas. Retorno previo propio -1,350%/-1,644% (desequilibrio residual). Diferencia bruta favorable en los cuatro grupos agregados, pero sólo en 6/12 años con observaciones (2014 parcial, 1 par). 5d 456 parejas: media +0,606%/+0,162%, win 55,702%/53,728%, exceso +0,338/+0,053 pp. Sensibilidad cada quinto viernes: 47 parejas/17 acciones, 20d +0,397%/+1,153%, win ambos 53,191%, exceso -0,176/+0,486 pp; diferencia -0,755 pp. Señal no robusta, subconjunto pequeño.
- `PEER_LEAD_LAG_MIXED / NON_OVERLAP_SENSITIVITY_REVERSES / NO_ECONOMIC_EVIDENCE / CONSUMED / NO_PROMOTION`. No seleccionar sector, horizonte o umbral por lo observado. No motor/gate/allocator productivo invocado, no prueba incremental condicionada a señales reales de Custodia, ni datos REAL certificados, ni costes/fiscalidad, ni cartera, ni OOS. Esta prueba sólo contrasta asociación condicional sobre precios ajustados de fuente secundaria. No nuevo indicador, job, pantalla, ni modificación LEGACY. Conservar resultados y cerrar esta hipótesis en su forma probada.


### 2026-11-25 — Rectificación estratégica del usuario: riqueza neta y captura de grandes ganadores, no hit-rate

**Prioridad vigente que prevalece sobre las menciones históricas al 80%:** el usuario aclara expresamente que no exige acertar el 80% de operaciones ni ganar al benchmark el 80% de periodos; tolera muchos errores si el beneficio de las grandes ganadoras compensa las pérdidas. Ejemplo conceptual del usuario: captar un crecimiento de NVIDIA del 3000%. No es una afirmación de retorno futuro ni un mandato de comprar NVIDIA.

- Objetivo primario de nuevas investigaciones: riqueza terminal y exceso neto compuesto frente al structural core y LEGACY con idénticos capital/flujos, ejecución causal, costes y fiscalidad; riesgo de pérdida permanente, drawdown, concentración, liquidez y capital desplegable como restricciones explícitas. Hit-rate y frecuencia de superioridad anual son diagnósticos, **no puertas universales ni objetivos de optimización**. No alterar retroactivamente ningún protocolo sellado, ni reinterpretar FAIL previos como PASS por esta aclaración.
- Nueva pregunta prioritaria: identificación causal y captura sostenible de la cola derecha de retornos (multibaggers), no simple momentum ni reactivación de Fase 5 winner-only retirada. Distinguir detección temprana, selección/sizing diversificado, permanencia y salida por deterioro de tesis; no suponer stop estrecho que preserve toda la subida. Medir distribución completa de retorno a horizontes plurianuales, pérdidas totales/delistings, contribución EUR de mayores ganadoras, capital/tiempo inmovilizado, drawdowns en trayectorias ganadoras y sensibilidad de la ventaja sin una o dos operaciones extremas (diagnóstico, no exigencia de que estrategia de cola funcione sin cola). Comparar contra selección aleatoria/controles comparables y core que ya incluye grandes ganadoras. Sin apalancamiento ni asignación nueva por defecto.
- Evidencia externa: Bessembinder et al. (2023), Financial Analysts Journal, 64k acciones globales 1990–2020, 2,4% de empresas explican la creación neta de riqueza agregada sobre Treasury bills (https://doi.org/10.1080/0015198X.2023.2188870); esto NO predice cuáles serán ganadoras. Bessembinder (2020) Part I documenta grandes caídas incluso en ganadores de largo plazo (https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3657604), Part IV estudia características disponibles antes de la década (https://papers.ssrn.com/sol3/papers.cfm?abstract_id=3657612). Trabajo Yartseva 2025, 464 multibaggers observados 2009–2024 (https://www.open-access.bcu.ac.uk/16180/), es pista a auditar por selección basada en outcome; no usar muestra de ganadores exclusivamente como clasificador validado. Referencias comprobadas por abstracts, no lectura completa ni réplica.
- Próxima tarea: contrastar literatura y disponibilidad de universo histórico con fracasos/delistados, datos publicados causalmente, comparadores, alcance y horizonte; no entrenar sólo con NVIDIA/ganadoras conocidas ni reusar como blind muestras consumidas. No iniciar nuevo módulo, indicador, job o cambio de LEGACY por esta decisión; no confundir ausencia de hit-rate mínimo con tolerancia ilimitada de riesgo. No evidencia económica nueva abierta en este cambio documental.


### 2026-11-25 — Multibaggers: caso SanDisk, información industrial y apalancamiento operativo

- HEAD de entrada `29a872b820ead0744faf262c1b89d1044b8b26c6`. Caso elegido retrospectivamente por el usuario; CONSUMED, no muestra de validación. Reconstrucción documental: TrendForce 22-01-2025 https://www.trendforce.com/presscenter/news/20250122-12457.html recortes de producción NAND; 17-02-2025 https://www.trendforce.com/presscenter/news/20250217-12471.html espera recuperación 2H25 por IA y oferta pese a sobreoferta Q1; 26-03 https://www.trendforce.com/presscenter/news/20250326-12530.html estabilización Q2; 09-07 https://www.trendforce.com/presscenter/news/20250709-12638.html previsión precios contrato NAND +5–10% Q3. Pronósticos publicados, no observaciones futuras ni garantía.
- SNDK separado WDC 21-02-2025, negociación regular Nasdaq 24-02. Publicaciones oficiales a 16:05 ET: 07-05 https://investor.sandisk.com/news-releases/news-release-details/sandisk-reports-fiscal-third-quarter-2025-financial-results ventas 1695 M USD, margen bruto GAAP 22,5%, neto -1933 M (incluye deterioro goodwill; non-GAAP -43 M), gestión declara recorte oferta e inicio aumento precios, siguiente trimestre guía ventas 1750–1850 M; 14-08 https://investor.sandisk.com/news-releases/news-release-details/sandisk-reports-fiscal-fourth-quarter-2025-financial-results ventas 1901 M, +12% secuencial, margen 26,2%, neto -23 M, non-GAAP +42 M, siguiente guía ventas 2100–2200 M y margen GAAP 28,3–29,2%, cloud FY2025 960 M vs 325 M (+195%), ventas FY2025 +10%; 06-11 https://investor.sandisk.com/news-releases/news-release-details/sandisk-reports-fiscal-first-quarter-2026-financial-results ventas 2308 M, margen 29,8%, neto 112 M, siguiente guía margen 40,8–42,8% y ventas 2550–2650 M; datacenter +26% secuencial pero -10% YoY. 29-01-2026 https://investor.sandisk.com/news-releases/news-release-details/sandisk-reports-fiscal-second-quarter-2026-financial-results ventas 3025 M, margen 50,9%, neto 803 M. Distinguir GAAP de non-GAAP y crecimiento secuencial de anual. No usar información posterior como feature anterior.
- Precio de apertura siguiente sesión (ChartExchange histórico sin ajustar en snapshot anterior al split, https://chartexchange.com/symbol/nasdaq-sndk/historical/): 08-05-2025 34,97 USD; 15-08 43,06; 07-11 208,42. Cierre 24-11-2026 77,95 USD ajustado (https://stockanalysis.com/stocks/sndk/history/); split 8:1 efectivo 19-11 tras cierre, negociación ajustada 20-11, SEC https://www.sec.gov/Archives/edgar/data/2023554/000162828026075127/sndk-20261119.htm. Equivalente 623,60 USD sin split. Retorno precio hipotético bruto NEXT_OPEN a cierre final +1683,24%, +1348,21%, +199,20%, respectivamente. No son señales emitidas por motor ni operaciones reales; se eligieron fechas a partir de publicaciones en caso ya conocido. Cierre 24-02 48,60 y mínimo intradía 07-04 27,885: caída -42,62% desde ese cierre, no máximo drawdown certificado. No confundir ajuste de split con pérdida, ni precios de 2016 mismo ticker anterior con nueva entidad 2025.
- Comparación descriptiva de dos fabricantes relacionados, elegidos por negocio y no como muestra aleatoria: cierre 15-08-2025 a 24-11-2026, SNDK 44,54 USD pre-split -> 77,95 post-split (+1300,09%); MU 120,87 -> 629,79 USD (+421,05%, dividendos excluidos; https://chartexchange.com/symbol/nasdaq-mu/historical y https://www.investing.com/equities/micron-tech-historical-data); Kioxia 285A.T 2560 JPY pre-split -> 8034 JPY post-split 3:1 efectivo 01-10-2026 (+841,48%; https://minkabu.jp/stock/285A/daily_bar?page=16 ; https://markets.ft.markitdigital.com/data/equities/tearsheet/historical?s=285A%3ATYO ; split https://financialfilings.com/filings/kioxia-holdings-corporation/interim-quarterly-report/2026/75075982/). Local currency sin FX/fees/tax, no core EUR. Micron 25-06-2025 ya informa ventas totales 9.301 M y demanda centros datos >2x YoY (SEC https://www.sec.gov/Archives/edgar/data/723125/000072312525000019/a2025q3ex991-pressrelease.htm); NAND es sólo parte del negocio. Contrapunto histórico: TrendForce 11-09-2023 también preveía recuperación NAND Q4 0–5% (https://www.trendforce.com/presscenter/news/20230911-11839.html); Micron 28-06-2023 ya comunicaba reducciones y previsión de recuperación (https://investors.micron.com/news/press-release/2023/Micron-Technology-Inc--Reports-Results-for-the-Third-Quarter-of-Fiscal-2023-06-28-2023/default.aspx). No afirmar unicidad de señales ni eficacia de una regla sin episodios anteriores completos y perdedores.
- Auditoría HEAD: assetUniverseScanner.ts línea 317 default minimumBars=252, 355 rechaza INSUFFICIENT_HISTORY, 220 exige historyBars3y>=252 para rank. USD current/live research opt-in con FX causal, no desplaza Top64 EUR (líneas 388–405). portfolioCandidateGate.ts 228–229 rechaza USD_RESEARCH_ONLY_FX_EXECUTION_UNVERIFIED. No es simplemente desconocimiento de SNDK: la arquitectura actual impediría autorización productiva USD aun tras el warmup. No afirmar motivo exacto de un scan histórico no recuperado. No eliminar guard global ni usar precios WDC antiguos como SNDK.
- Hipótesis económicamente distinta para estudiar: cambios del equilibrio oferta/demanda del producto + exposición del emisor + expansión de margen/beneficio operativo, no PEAD de EPS aislado, ni filtro calidad estática, ni copiar noticia. Test necesita ciclos completos anteriores y fuentes PIT también de previsiones fallidas, universo definido por exposición previa, controles no ganadores/delistings, horizontes 1–3 años, métricas riqueza neta y captura de cola, sin requisito hit-rate 80%. No elegir thresholds sobre SNDK ni promover. Posible evaluación separada de empresas con historial corto utilizando evidencia fundamental real antes de modificar guard; sin permisos USD operativos. No se ejecutó backtest de cartera, no cambios de código ni órdenes. Veredicto `SNDK_CAUSAL_DOCUMENTARY_CASE_PASS / SECTOR_CYCLE_HYPOTHESIS_UNVALIDATED / CONSUMED / NO_PROMOTION`.


### 2026-11-25 — Ciclos NAND históricos: primer diagnóstico cuantitativo de recuperación y contraejemplos

- HEAD de entrada dacedb1400210bc14ffa7bb57713846d3868bdda. Continuación de SanDisk: pregunta distinta a momentum propio, si avisos públicos de precios industriales anticipan retornos asimétricos. Antes de acceder a precios completos se seleccionaron por disponibilidad documental cinco avisos TrendForce positivos: 2016-12-12 (https://www.trendforce.com/presscenter/news/20161212-9611.html), 2020-01-02 (https://www.trendforce.com/presscenter/news/20200102-10212.html), 2021-03-17 (https://www.trendforce.com/presscenter/news/20210317-10720.html), 2023-10-17 (https://www.trendforce.com/presscenter/news/20231017-11883.html), 2025-03-26 (https://www.trendforce.com/presscenter/news/20250326-12530.html); cinco negativos: 2018-10-09 (https://www.trendforce.com/presscenter/news/20181009-10059.html), 2020-07-30 (https://www.trendforce.com/presscenter/news/20200730-10416.html), 2021-09-23 (https://www.trendforce.com/presscenter/news/20210923-10950.html), 2022-06-21 (https://www.trendforce.com/presscenter/news/20220621-11268.html), 2024-10-15 (https://www.trendforce.com/presscenter/news/20241015-12327.html). Selección manual NO exhaustiva, no primeras transiciones de todo el archivo, caso 2025 previamente conocido; 2016 octubre omitido por inicio de cobertura noviembre, sustituido por diciembre antes de abrir retornos. No extrapolar cinco observaciones a probabilidad.
- Fuente secundaria yennanliu/finance_data commit 0ccd0a0a2fd5ff4cb94f18d3d42657d37bd958ec, data/prices/{mu,wdc,vti}.csv, blobs reportados e5a24d3648fa8245089c3805fafc554507a6ed68 / f2d6c6f9fd81c8d6c104a5a3bd84ffc2c0b4db10 / afceeeba21206d5b979d2c4ed39652fd31798fc9. Respuesta conector en esta sesión 2513 filas cada serie 2016-11-23 a 2026-11-23, cero OHLCV inválidos, fechas duplicadas/no ordenadas. **Inconsistencia de cobertura con la descripción de la misma fuente en un piloto anterior (2288 filas hasta 2025-12-31); no se han verificado hashes de bytes ni ajuste de dividendos independientemente, tratar como STATIC_REFERENCE provisional y no certificar el resultado 2026 como REAL.** No añadir dividendos a precios de base no auditada. WDC registra split 1.323 el 24-02-2025 relacionado con escisión; se excluyeron todos los intervalos que llegan al 21-02-2025 o posteriores, sin inferir retorno del WDC posterior como negocio NAND. No incluir esos retornos como cero.
- Cálculo JS ejecutado: primera apertura de VTI estrictamente posterior a fecha publicación (hora no acreditada), cierre de sesión 126/252 contando entrada como primera, fechas comunes completas exigidas, censura por split en ventana; drawdown cierre-a-cierre con apertura inicial, MAE low/entrada. Rentabilidad de serie de precio proporcionada USD, no cartera ni fiscalidad/costes/FX; VTI comparador descriptivo, no structural core. Sin motor ni modificación política.
- Positivos (orden cronológico anterior): MU 126d +54,22/-7,99/-20,60/+64,58/+72,17%; 252d +107,85/+38,81/-14,31/+64,76/+292,16%; VTI 252d +16,75/+19,20/+5,88/+33,77/+12,03%. MU media 97,85% vs VTI 17,53%, exceso 80,33 pp; 4/5 superiores. Sin caso 2025, MU media 49,28%, no evidencia independiente. WDC cuatro positivos maduros 252d +22,81/-13,29/-31,59/+53,62%, media +7,89%, exceso vs VTI -11,01 pp. MU drawdowns cierre 252d -19,69/-42,54/-30,56/-43,78/-29,00%; WDC -18,84/-58,85/-42,38/-29,89%. Aviso 2021 positivo ambas pérdidas a 12 meses, aviso enero 2020 WDC pérdida.
- Negativos MU 252d +4,29/+53,26/-31,65/+18,39/+90,89%, media +27,03%, exceso +17,00 pp; 4/5 superan VTI igual frecuencia que positivos. WDC cuatro negativos maduros +6,15/+51,34/-40,72/-15,70%, media +0,27%, exceso -8,74 pp. Avisos negativos también preceden grandes subidas, p.ej. julio 2020; no sirven como interruptor automático de salida. Solapamientos entre ventanas, muestra elegida manualmente, no significación estadística. El 2025 explica gran parte de la media positiva MU y es ciclo conocido por selección previa.
- Revisión documental de resultados Micron disponibles antes de avisos: 04-10-2016 NAND ASP estable y DRAM -6% secuencial (https://investors.micron.com/news/press-release/2016/Micron-Technology-Inc--Reports-Results-for-the-Fourth-Quarter-and-2016-Fiscal-Year-10-04-2016/default.aspx); 18-12-2019 ventas 5144 vs 4870 M USD previas (https://investors.micron.com/news/press-release/2019/Micron-Technology-Inc--Reports-Results-for-the-First-Quarter-of-Fiscal-2020-12-18-2019/default.aspx); 07-01-2021 dirección ya comunicaba demanda fuerte y excelentes resultados (https://investors.micron.com/news/press-release/2021/Micron-Technology-Inc--Reports-Results-for-the-First-Quarter-of-Fiscal-2021-01-07-2021/default.aspx); 27-09-2023 ventas 4010 vs 3750 M (https://investors.micron.com/news/press-release/2023/Micron-Technology-Inc--Reports-Results-for-the-Fourth-Quarter-and-Full-Year-of-Fiscal-2023-09-27-2023/default.aspx); 20-03-2025 previsión record ingresos y recuperación NAND/DRAM (https://investors.micron.com/news/press-release/2025/Micron-Technology-Inc--Reports-Results-for-the-Second-Quarter-of-Fiscal-2025-03-20-2025/default.aspx). Extractos indexados de comunicados, acceso completo cache miss; no panel fundamental ni clasificación combinada ejecutada. La confirmación de demanda de enero 2021 no evitó el fallo marzo 2021.
- Veredicto `NAND_CYCLE_EXPLORATORY_ASYMMETRY_MU / CROSS_ISSUER_GENERALIZATION_NOT_SHOWN / SECONDARY_SOURCE_PROVISIONAL / CONSUMED / NO_PROMOTION`. No rechazo por hit-rate ni promoción por cinco episodios. Siguiente puerta: archivo completo de avisos por familia de producto y periodo con reglas de inclusión congeladas, exposición previa de emisores, márgenes unitarios y valoración contemporáneos; fuentes y corporate actions auditadas, ciclos distintos y sectores independientes, después prueba de capturar cola neta frente a comparador. No calibrar umbrales ni elegir sólo MU tras observar resultado. Ningún nuevo job, pantalla, orden ni cambio LEGACY.


### 2026-11-25 — Generalización de ciclos industriales: petróleo y metales, ocho informes de abril del Banco Mundial

- HEAD de entrada `986e6e34e9f80290f8e1752ba7ef1352529b0932`. Diagnóstico distinto del caso seleccionado SanDisk: calendario fijo de todos los informes de abril 2017–2024 (2017–2024 por cobertura hasta agosto de 2025), antes de acceder a los CSV completos. Fuente oficial archivo https://www.worldbank.org/en/research/commodity-markets/press-releases y https://www.worldbank.org/en/research/commodity-markets/report-archive. Clasificación por signo de previsión de precio medio del año del informe respecto al anterior (NO retorno futuro realizado ni cambio de previsión respecto al informe previo). Petróleo: 2017-04-26 +, 2018-04-24 +, 2019-04-23 -, 2020-04-23 -, 2021-04-20 +, 2022-04-26 +, 2023-04-27 -, 2024-04-25 +. Metales y minerales agregado: +,+,-,-,+,+,-,estable respectivamente. Matiz 2019: titular habla de recuperación desde mínimos, pero tabla 1.1 del informe prevé -1,9% anual de metales; 2024 texto indica estabilidad de agregado aunque cobre individual +5%. Es un contraste de información agregada, no previsión específica de cobre. Textos oficiales leídos; screenshots de PDF 2019 y 2024 intentados, cache miss; no hash de PDF. 2024 petróleo incremento indicado en resumen ejecutivo; las definiciones de petróleo promedio/Brent varían entre ediciones. No inferir certeza de la magnitud.
- Universo descriptivo elegido por actividad y disponibilidad antes de outcomes: XOM, CVX, COP (petróleo, no idénticas exposiciones), FCX (productor de cobre como proxy imperfecto para metales agregados, también oro/molibdeno). Fuente secundaria `AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191`, data/sp500/constituents/{XOM,CVX,COP,FCX}/prices_daily.csv y data/sp500/index_prices_daily.csv. Blobs reportados 901fbe66ec8deff3b8cb1c8238eb972a93a8b9eb, b8714b9e022b11a45465e99027bcb19aebe04509, 6b702a7fb96753fdd927ef361a60f06fcc909873, 89f0e93c3d417a306a9f1e486de588ab43dcd3a1 y 0c1169be8fdc2d0414b0ad2685de6e5a22f653f2. 2718 filas por serie, 2014-10-31 a 2025-08-22. Primera ejecución rechazó todas las acciones por case-sensitive True vs true; corrección estricta de parser booleano, sin modificar muestra, señales o precios; segunda ejecución cero OHLCV inválidos/duplicados, USD, ajuste split/dividendo declarado. No comprobación independiente de hashes de bytes, corporate actions ni adjusted basis. STATIC_REFERENCE, muestra de supervivientes, no PIT/fresh. SP500 índice de precio, acciones ajustadas por dividendos: exceso descriptivo NO equivalente a benchmark total return ni core EUR.
- Cálculo JS ejecutado: primera apertura en sesión del índice estrictamente posterior a publicación, 252 sesiones comunes completas contando entrada como primera; retorno apertura a cierre final, cesta petróleo equiponderada inicial sin rebalanceo, drawdown cierre a cierre individual. No motor ni cartera financiada, impuestos, FX, spread ni comisiones; ventanas con posible solape de días, ocho informes no ocho observaciones independientes por acción. No extrapolar frecuencia de acierto ni aplicar como gate productivo.
- Cesta petróleo retornos 252d por año 2017–2024: +22,923/+3,283/-40,202/+32,417/+89,296/+23,772/+14,922/-14,961%; índice +11,601/+11,053/-4,591/+48,621/+8,085/-1,222/+23,889/+9,365%. Positivos n5 media +24,863% vs índice +7,777%, exceso descriptivo +17,086 pp; sin 2021 (sensibilidad descriptiva, no filtro) exceso +1,055 pp aprox. Negativos n3 media +2,379% vs +22,640%, exceso -20,261 pp. 2021 COP +118,355%, XOM +69,938%, CVX +79,595%; 2019 COP -46,489%, DD -65,658%. No asumir que forecast alto por sí mismo predice empresa ganadora.
- FCX retornos 2017–2024 +16,532/-22,216/-42,149/+345,516/+46,949/-9,393/+43,577/-24,501%. Positivos n4 media +7,968% vs índice +7,379%; negativos n3 media +115,648% vs +22,640% dominada por 2020 (exceso +296,895 pp), estable 2024 -24,501%. FCX 2020 drawdown cierre -19,381% durante ventana. Banco Mundial 23-04-2020 proyectaba metales -13% anual por crisis COVID (https://www.worldbank.org/en/news/press-release/2020/04/23/most-commodity-prices-to-drop-in-2020-as-coronavirus-depresses-demand-and-disrupts-supply), justo antes del mayor retorno FCX en estos puntos. No concluir que todas las malas previsiones son compras; 2019 contraejemplo. También distingue nivel deprimido vs cambio marginal del ciclo; una previsión anual negativa publicada tras un shock puede ser información atrasada. El resultado no prueba un mecanismo de reversión.
- Veredicto `INDUSTRIAL_FORECAST_DIRECTION_MIXED / OIL_CONCENTRATED_EDGE / METALS_PROXY_MISSES_LARGEST_WINNER / CONSUMED / NO_PROMOTION`. Priorizar a continuación información de inflexión industrial, no nivel absoluto de previsión ni simple signo anual: comparar revisiones contemporáneas de previsión (mismo horizonte) y confirmación en precios realizados/márgenes y exposición/valoración. No seleccionar filtros para recuperar FCX 2020 ni MU 2025; congelar protocolo en nueva población cronológica antes de abrir outcomes. No implementar scanner/módulo, no nueva política, sin cambio LEGACY. La siguiente prueba debe resolver si un cambio de expectativas anterior al movimiento de cotización captura cola derecha de modo robusto, incluyendo deterioros y falsos giros. No intervención del usuario.


### 2026-11-25 — Revisiones de expectativas petroleras: primera comprobación cuantitativa

- HEAD de entrada `8c65007184f04693c36c5e0e4b9afac72195ec53`. Pregunta: revisar previsión de precio del mismo año objetivo (año siguiente) entre abril y octubre, no signo de crecimiento anual del estudio anterior. Calendario fijo octubre 2017–2023 (252 sesiones maduras hasta agosto 2025; octubre 2024 no madura), universo XOM/CVX/COP equiponderado inicial sin rebalanceo y mismo horizonte 252 sesiones, primera apertura estrictamente posterior a publicación. Muestra temporal desplazada respecto a abril pero solapada y CONSUMED, no holdout. Signo de revisión sin umbral optimizado, no utilizar previsión revisada antes de publicación.
- Previsiones nominales USD/bbl abril -> octubre: 2017 para 2018 60->56, 2018 para 2019 65->74, 2019 para 2020 65->58, 2020 para 2021 42->44, 2021 para 2022 60->74, 2022 para 2023 92->92, 2023 para 2024 86->81. Cada par compara misma definición dentro del año (crudo promedio en primeras ediciones, Brent en últimas; no mezclar niveles entre años). Fuentes: archivo oficial https://www.worldbank.org/en/research/commodity-markets/price-forecasts ; 2017 https://www.worldbank.org/en/news/press-release/2017/04/26/industrial-commodity-prices-to-rise-in-2017-world-bank y https://www.worldbank.org/en/news/press-release/2017/10/26/commodity-prices-likely-to-rise-further-in-2018-world-bank ; 2018 https://blogs.worldbank.org/en/developmenttalk/commodities-prices-rise-2018 y https://www.worldbank.org/en/news/press-release/2018/10/29/oil-price-rises-in-2019-to-be-modest-as-us-production-constraints-ease-world-bank ; 2019 https://www.worldbank.org/en/news/press-release/2019/10/29/commodity-prices-revised-down-as-global-growth-weakens-and-supplies-remain-ample ; 2020 https://www.worldbank.org/en/news/press-release/2020/10/22/impact-of-covid-19-on-commodity-markets-heaviest-on-energy-prices-lower-oil-demand-likely-to-persist-beyond-2021 y resumen octubre PDF https://thedocs.worldbank.org/en/doc/455451602618561458-0050022020/original/CMOOctober2020ExecutiveSummary.pdf ; 2021 https://blogs.worldbank.org/en/opendata/oil-market-outlook-speedy-recovery y https://www.worldbank.org/en/news/press-release/2021/10/21/soaring-energy-prices-pose-inflation-risks-as-supply-constraints-persist ; 2022 https://www.worldbank.org/en/news/press-release/2022/04/26/food-and-energy-price-shocks-from-ukraine-war y https://www.worldbank.org/en/news/press-release/2022/10/26/commodity-markets-outlook ; 2023 tabla 1 abril https://documents1.worldbank.org/curated/en/099904004242514889/pdf/IDU-ce3e45d9-3377-463a-8049-b83958c5379c.pdf fila Brent 2024f 86 y https://www.worldbank.org/en/news/press-release/2023/10/26/commodity-markets-outlook-october-2023-press-release cuerpo fechado 30 octubre, usar fecha posterior conservadora 30, no URL 26. En la ejecución inicial signo 2023 ya fijado por texto oficial (abril >84, octubre 81), valor numérico exacto 86 verificado después sin cambiar signo ni selección. PDFs analizados por texto; intentos screenshot abril 2018, octubre 2020, abril 2023 cache miss. No descargar ni almacenar textos completos.
- Cálculo JS ejecutado con mismas series fuente secundaria `AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191`, blobs XOM/CVX/COP/INDEX idénticos al estudio anterior, 2718 filas cada una, cero rechazos OHLCV/duplicados, calendario completo. STATIC_REFERENCE, no certificado REAL/PIT, acciones ajustadas por dividendos vs índice SP500 precio, USD, sin costes/FX/fiscalidad. Cesta hipotética, no motor/portfolio real.
- Fechas de información 26-10-2017, 29-10-2018, 29-10-2019, 22-10-2020, 21-10-2021, 26-10-2022, 30-10-2023. Retorno cesta 252d +11,052/-4,846/-46,359/+98,386/+70,199/-6,711/+3,249%; SP500 +3,441/+15,378/+7,609/+31,170/-17,452/+7,372/+39,372%. Revisiones al alza n3 media +54,580% vs +9,699%, exceso +44,881 pp; COP 2020 +140,467%, XOM +93,617%, CVX +61,075%. Sensibilidad descriptiva sin 2020 exceso +33,713 pp, sin 2021 exceso +23,496 pp, sin ambos -20,224 pp: la ventaja depende de dos ciclos extraordinarios, no defecto automático para objetivo asimétrico pero sí insuficiencia de evidencia de repetibilidad. Revisiones a la baja n3 media -10,686% vs +16,807%, exceso -27,493 pp; estable n1 -6,711% vs +7,372%. No convertir en regla automática de venta.
- Veredicto `OIL_FORECAST_REVISION_ASYMMETRIC_EXPLORATORY_EDGE / ONLY_THREE_UPWARD_EPISODES / CONSUMED / NO_PROMOTION`. Mejora descriptiva respecto a signo anual pero no comparación A/B sobre mismas fechas ni evidencia incremental sobre momentum/valoración/mercado. Siguiente contraste distinto: revisiones del precio específico de cobre (no agregado de metales), sobre población de ediciones y activos previamente definidos, comprobar ventanas y fuentes, y posteriormente márgenes empresariales disponibles a fecha. No elegir cortes después de resultados, no abandonar señal por baja tasa de acierto ni presumir ventaja económica neta. No modificar LEGACY, jobs, pantallas, seals ni órdenes.


### 2026-11-25 — Revisiones específicas de cobre y contraste incremental contra fuerza relativa

- HEAD de entrada `01960cfd73e55c4ee03b8c1f2f355dd6e5ad36b6`, leídos PROJECT_STATE y roadmap. Pregunta: si mejora de previsión industrial añade información a fuerza relativa del activo previa a noticia. Se fijó comparación cobre FCX y cesta petróleo XOM/CVX/COP, mismas ediciones octubre, mismo año objetivo siguiente, mismo horizonte 252 sesiones desde primera apertura estrictamente posterior a publicación; control fuerza relativa descriptiva = retorno ajustado close/close 126 sesiones hasta último cierre estrictamente anterior al día de publicación menos retorno SP500 en mismas fechas. Signo >0 sin calibración; no es gate/consenso completo Custodia. Cobertura común de previsiones de cobre primarias recuperables 2019–2023, cinco años consecutivos; 2017–2018 no incorporados por falta de confirmación primaria de pares completos de tablas en esta sesión, no reemplazados por resultados; octubre 2024 no madura. XLSX oficiales enlazados en https://www.worldbank.org/en/research/commodity-markets/price-forecasts no accesibles mediante web (unsupported content-type). No se afirma exhaustividad de todo archivo ni holdout. Precios anteriores en esta muestra ya consumidos; nuevos outcomes octubre FCX son diagnóstico, no promoción.
- Cobre nominal USD/t abril -> octubre (año objetivo siguiente): 2019 6680->6150 (https://thedocs.worldbank.org/en/doc/598821555973008624-0050022019/original/CMOApril2019Forecasts.pdf y https://thedocs.worldbank.org/en/doc/fb1a835ca84ee850cb07c65773d98356-0350012019/original/CMO-October-2019.pdf tabla A.2); 2020 5500->6300 (https://documents.worldbank.org/curated/en/543311587659880031/pdf/Commodity-Markets-Outlook-April-2020.pdf tabla A.2 y https://thedocs.worldbank.org/en/doc/478961602618430208-0050022020/original/CMOOctober2020Forecasts.pdf); 2021 7500->8800 (https://thedocs.worldbank.org/en/doc/c5de1ea3b3276cf54e7a1dff4e95362b-0350012021/related/CMO-April-2021-forecasts.pdf y https://thedocs.worldbank.org/en/doc/ff5bad98f52ffa2457136bbef5703ddb-0350012021/related/CMO-October-2021-forecasts.pdf); 2022 9700->7300 inferido de revisión publicada -2400 en tabla 1 https://documents1.worldbank.org/curated/en/099733104242521908/pdf/IDU-2913ce5c-2169-48ff-a65f-62be1493f851.pdf; 2023 8000->7800 (revisión -200) en https://thedocs.worldbank.org/en/doc/4df0850dcb2a5a9b7260e65863c1cd63-0350012023/related/CMO-October-2023-Executive-Summary.pdf. Screenshots de hojas octubre 2020 y abril/octubre 2021 comprobados visualmente; otros screenshots intentados no disponibles, filas/encabezados leídos de texto. Fechas ya conservadas en prueba petrolera (2023 30 octubre conservadora). No se usan previsiones posteriores antes de publicación.
- Cálculo ejecutado en JS, source `AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191` con los mismos cinco blobs FCX/XOM/CVX/COP/INDEX de estudio anterior, 2718 filas cada serie, cero rechazos (fecha ordenada única, OHLC positivo coherente, USD, has_ohlcv=true y volumen positivo en acciones; fechas comunes completas). STATIC_REFERENCE, ajustadas por dividendos/splits declarado vs SP500 price index sin dividendos, no benchmark core comparable ni EUR, sin costes/fiscalidad/FX; no órdenes ni replay ni prueba de cartera. No añadir dividendos por segunda vez.
- Por fecha 2019-10-29, 2020-10-22, 2021-10-21, 2022-10-26, 2023-10-30: retorno FCX 252d +67,815/+105,267/-14,167/+2,578/+38,386%; retorno SP500 +7,609/+31,170/-17,452/+7,372/+39,372%; fuerza relativa FCX 126d anterior -19,147/+104,094/+2,830/-12,745/-9,245 pp. Las dos revisiones al alza (+14,545/+17,333%) coinciden exactamente con fuerza relativa positiva, por tanto cero alcance incremental en selección binaria en muestra; n2 media +45,550% y exceso +38,691 pp; revisiones no positivas n3 media +36,260% y exceso +18,142 pp. Mayor exceso tras revisión negativa 2019 +60,207 pp, no justificar veto universal.
- Petróleo mismas cinco fechas: retorno cesta -46,359/+98,386/+70,199/-6,711/+3,249%; fuerza relativa previa -10,506/-39,181/+20,317/+35,883/-0,463 pp. Revisiones al alza n2 (2020/2021) retorno medio +84,293%, exceso +77,433 pp; fuerza relativa positiva n2 (2021/2022) retorno medio +31,744%, exceso +36,784 pp; coincidencia n1 2021. Información industrial cambia dos selecciones respecto a control simple: añade octubre 2020 (cesta +98,386%, exceso +67,217 pp, pese a fuerza relativa -39,181 pp) y no selecciona 2022 (cesta -6,711%, exceso -14,083 pp). Este es el único caso de selección positiva incremental por revisión frente al control entre diez sector-fecha (dos sectores, cinco fechas), no prueba general de anticipación ni de capacidad del motor.
- Ablación descriptiva conjunta con diez slots de peso igual, exposición hipotética al índice cuando no selecciona sector: media del exceso por slot sobre índice = suma excesos seleccionados/10. Revisión positiva: +23,225 pp (4 selecciones); fuerza relativa positiva +15,095 pp (4 selecciones); ambas +16,503 pp (3 selecciones). Diferencia revisión vs fuerza relativa +8,130 pp por slot, explicada enteramente por intercambiar petróleo 2020 por petróleo 2022. NO CAGR, retorno acumulado ni simulación de cartera; episodios solapados, shocks comunes, cinco fechas, selección y cotizaciones secundarias, benchmark no total return. No exigir hit-rate ni retunear signos.
- Veredicto `COPPER_REVISION_NO_INCREMENTAL_SELECTION / OIL_REVISION_ONE_INCREMENTAL_OPPORTUNITY / EXPLORATORY_NOT_VALIDATED / CONSUMED / NO_PROMOTION`. No construir detector universal. Prioridad siguiente: medir de forma causal el impacto sobre margen operativo normalizado y capacidad financiera del emisor (precio realizado y coste unitario, volumen, deuda/cash, valoración a fecha) y contrastar población amplia con comparadores, antes de abrir nuevos outcomes. No ajustar condiciones para reproducir FCX 2019 o petróleo 2020. Mantener LEGACY, no nuevos jobs/pantallas ni cambio de permisos USD. No se ha ejecutado cálculo de márgenes ni backtest de cartera en esta sesión; usuario no necesita intervenir.


### 2026-11-25 — Apalancamiento operativo: sensibilidad explícita de caja de FCX

- HEAD de entrada `74757c8ab4cefe1b8e0e5a8b9206fe0ef5968cba`, leídos PROJECT_STATE y roadmap. Diagnóstico documental y cuantitativo de un solo emisor (FCX), cinco publicaciones consecutivas de Q2 julio 2019–2023, antes de consultar nuevos outcomes; ventanas solapadas con pruebas anteriores, CONSUMED. No nuevo gate ni optimización. Diferenciar margen unitario proxy (precio realizado menos unit net cash cost, incluyendo créditos de subproductos y excluyendo algunos costes no monetarios) de margen operativo GAAP; la sensibilidad de cash flow declarada por la compañía no es un predictor de precios ni elasticidad de beneficio neto.
- Fuentes originales fechadas: 2019-07-24 https://investors.fcx.com/investors/news-releases/news-release-details/2019/Freeport-McMoRan-Reports-Second-Quarter-and-Six-Month-2019-Results/default.aspx ; 2020-07-23 https://www.sec.gov/Archives/edgar/data/831259/000083125920000030/a2q2020exhibit991.htm y https://investors.fcx.com/files/doc_news/2020/FCX_200723_2Q_2020_Earnings_Release.pdf ; 2021-07-22 https://www.sec.gov/Archives/edgar/data/831259/000083125921000023/a2q2021exhibit991.htm y https://s22.q4cdn.com/529358580/files/doc_news/2021/FCX_210722_2Q_2021_Earnings_Release.pdf (sensibilidad 200 M por 0,10 confirmada también en 10-Q https://www.sec.gov/Archives/edgar/data/831259/000083125921000029/fcx-20210630.htm); 2022-07-21 https://www.sec.gov/Archives/edgar/data/831259/000083125922000039/a2q2022exhibit991.htm ; 2023-07-20 https://www.sec.gov/Archives/edgar/data/831259/000083125923000029/a2q2023exhibit991.htm . Textos de comunicados y extractos SEC consultados; screenshots de PDFs 2020/2021 intentados, cache miss. Valores de cada Q2 de su propio comunicado, no de datos restated posteriores.
- Tuplas por año [precio realizado Q2 USD/lb, coste unitario Q2 USD/lb, supuesto precio H2 USD/lb, guía CFO año completo miles de M USD, guía capex año, delta CFO miles de M USD por 0,10 USD/lb de precio H2, deuda bruta, cash]: 2019 [2.75,1.92,2.75,1.9,2.6,0.185,9.9,2.6]; 2020 [2.55,1.47,2.85,2.6,2.0,0.165,9.9,1.5]; 2021 [4.34,1.48,4.25,7.5,2.2,0.200,9.7,6.3]; 2022 [4.03,1.41,3.25,4.5,4.5,0.230,11.1,9.5]; 2023 [3.84,1.47,3.90,6.4,4.8,0.240,9.5,6.7]. Capex 2019–2021 excluye nueva fundición Indonesia (2022–23 incluye), por tanto excedente de caja no es FCF consolidado homogéneo ni distribuible. CFO puede incorporar circulante, p.ej. +0.5 miles de M en 2020; no ignorar servicio deuda, intereses, compromisos, impuestos y minoritarios. Cash consolidado no todo disponible a matriz. La guía 2020 indica además previsión coste 2021 <1,20 USD/lb y mayor CFO por más volumen y menor coste; riesgo de financiación (deuda neta ~8,4 miles de M), línea crédito 3,5 miles de M disponible y sin vencimientos de senior notes hasta 2022 en fecha de reporte, no prueba de solvencia garantizada.
- Sensibilidad ilustrativa +/-10% sobre precio H2 supuesto, todo lo demás constante, delta anual CFO = sensibilidad por 0,10 * precio H2 (en USD/lb); cambio sólo H2, no aplicar al primer semestre realizado. Margen unitario Q2 0,83/1,08/2,86/2,62/2,37 USD/lb. Delta CFO ±0,50875/0,47025/0,850/0,7475/0,936 miles de M, equivalente ±26,78/18,09/11,33/16,61/14,63% CFO base. Excedente ilustrativo CFO-capex base -0,7/+0,6/+5,3/0/+1,6; escenario -10% -1,20875/+0,12975/+4,45/-0,7475/+0,664; +10% -0,19125/+1,07025/+6,15/+0,7475/+2,536. En 2020 +78,375% sobre excedente base positivo; -20% -> -0,3405 miles de M, extrapolación lineal ilustrativa no garantía de guía. No usar ratios explosivos con denominador cero/negativo, ni interpretar excedente como FCF a accionista.
- Cálculo JS ejecutado con `AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191`, FCX blob 89f0e93c3d417a306a9f1e486de588ab43dcd3a1, SP500 0c1169be8fdc2d0414b0ad2685de6e5a22f653f2, 2718 barras cada serie, cero rechazos OHLC/fecha/duplicado, USD y base ajustada declarada de FCX, índice precio sin dividendos. Primera apertura estrictamente posterior al día de publicación, 252 sesiones comunes completas contando entrada como primera; retorno bruto precio ajustado FCX y SP500: 2019 +11,572/+7,274%, 2020 +172,285/+37,073%, 2021 -19,086/-9,577%, 2022 +44,359/+13,911%, 2023 +10,205/+22,290%. Drawdown FCX cierre-a-cierre desde apertura inicial: -60,608/-27,526/-51,257/-28,534/-25,252%. STATIC_REFERENCE no independiente REAL ni PIT, sin FX, costes/fiscalidad ni cartera, benchmark no total return comparable. Sensibilidad relativa de CFO más alta 2019 y no 2020; sensibilidad por margen unitario también más alta 2019. Por tanto apalancamiento por sí solo no identifica la mejor entrada; 2020 caso conocido retrospectivamente con mejor margen pese a precio menor y excedente base pasa de negativo a positivo, pero no validar regla de compra con él. 2021 margen máximo y retorno negativo.
- Veredicto `FCX_DISCLOSED_CASHFLOW_SENSITIVITY_FEASIBLE / STANDALONE_LEVERAGE_NOT_SUFFICIENT / CONSUMED / NO_PROMOTION`. Siguiente paso de investigación: prueba transversal con empresas y fechas predefinidas, guías y sensibilidad de caja disponibles a la fecha, exposición no cubierta, shock común de precio, valor de mercado contemporáneo sin ajuste retroactivo de splits, deuda/vencimientos y capex comparables. Métrica candidata delta de CFO/valor de mercado, no división por margen o excedente casi cero; aclarar si cash flow consolidado corresponde a accionista, no calibrar umbrales con FCX. Probar incremental frente a valoración y fuerza relativa, no presentar caso seleccionado como estrategia; mantener LEGACY y arquitectura única. No implementación ni job, no prueba de valoración en esta sesión, no intervención del usuario.


### 2026-11-25 — Sensibilidad de caja normalizada por capitalización: ablación FCX 2017–2024

- HEAD de entrada `c7e632f6c7bac95c20fc36894f611e36c2fd3118`, leídos PROJECT_STATE y roadmap. Se amplió diagnóstico temporal FCX a todos los Q2 julio 2017–2024 con ventana madura 252 sesiones; no es prueba transversal prometida (fuentes de otros emisores recuperadas no homogéneas: Barrick declara sensibilidad EBITDA, Newmont FCF atribuible, FCX CFO consolidado para H2; no mezclar). Muestra CONSUMED, parcialmente reutilizada y tres nuevos años 2017/2018/2024, no holdout. Se adoptó capitalización de cierre del mes anterior a publicación (junio) por cobertura mensual uniforme; proxy temporal anterior, NO capitalización exacta día de entrada ni point-in-time certificada. Fuente secundaria https://www.finhacker.cz/en/stocks/freeport-mcmoran-market-cap/ fechas 2017-06-30, 2018-06-29, 2019-06-28, 2020-06-30, 2021-06-30, 2022-06-30, 2023-06-30, 2024-06-28; miles M USD 17.378/25.010/16.846/16.800/54.477/41.988/57.360/69.790. No multiplicar precios ajustados por dividendos por shares actuales; no comprobar independientemente metodología histórica de shares.
- Shock uniforme +10% sobre supuesto H2 de cada publicación, delta CFO = supuesto USD/lb * sensibilidad comunicada miles M por 0.10 USD/lb. No es cambio anual de precio ni FCF atribuible. Datos nuevos Q2: 2017-07-25 supuesto 2.65, sens 0.180, CFO 3.8 (https://www.sec.gov/Archives/edgar/data/831259/000083125917000023/a2q2017exhibit991.htm y https://www.sec.gov/Archives/edgar/data/831259/000083125917000026/fcxq21710-q.htm); 2018-07-25 2.75, 0.185, 4.3 (https://investors.fcx.com/investors/news-releases/news-release-details/2018/Freeport-McMoRan-Reports-Second-Quarter-and-Six-Month-2018-Results/default.aspx y https://www.sec.gov/Archives/edgar/data/831259/000083125918000028/a2q2018exhibit991.htm); 2024-07-23 4.25, 0.200, 7.2 (https://www.sec.gov/Archives/edgar/data/831259/000083125924000028/a2q2024exhibit991.htm). 2019–2023 se reutilizaron inputs del diagnóstico inmediatamente anterior, no recapturados en esta sesión. Acceso extractos SEC indexados para 2017/18, texto 2024. Deltas por año miles M 0.477/0.50875/0.50875/0.47025/0.850/0.7475/0.936/0.850. Sensibilidad/capitalización % 2.74485/2.03419/3.02000/2.79911/1.56029/1.78027/1.63180/1.21794. CFO guía/cap % 21.8667/17.1931/11.2786/15.4762/13.7673/10.7173/11.1576/10.3167.
- Cálculo JS ejecutado: mismos CSV FCX e índice SP500 `AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191`, blobs 89f0e93c3d417a306a9f1e486de588ab43dcd3a1 y 0c1169be8fdc2d0414b0ad2685de6e5a22f653f2, 2718 filas cada uno, validación fecha ascendente única, OHLC positivo coherente, volumen/moneda/base declarada, fechas comunes completas. Entrada primera apertura estrictamente posterior a publicación, salida cierre 252 contando entrada, fuerza relativa 126 sesiones close/close hasta último cierre anterior al día de publicación. Retorno FCX % +8.5775/-25.6289/+11.5720/+172.2851/-19.0856/+44.3594/+10.2052/-0.0847; SP500 +14.7623/+6.7138/+7.2739/+37.0726/-9.5766/+13.9107/+22.2904/+16.0339. STATIC_REFERENCE, índice precio vs acción ajustada por dividendos, USD sin FX/costes/impuestos. No cartera ni neto.
- Comparación descriptiva ordenando 8 observaciones por score (sin umbral optimizado; mitad superior vs inferior, no política ejecutable contemporánea por utilizar distribución de toda la muestra), exceso medio pp superior/inferior: sensibilidad/cap +25.2458/-1.8160; inverso cap +25.2458/-1.8160 (exactamente mismas cuatro selecciones 2017–20); CFO/cap +21.7940/+1.6357; fuerza relativa +19.3106/+4.1192. Spearman score vs exceso +0.5714; inverso cap +0.6429; CFO/cap +0.0476; fuerza relativa +0.0238. Sensibilidad excluyendo 2020, media de mitad superior (3/7) score e inverso cap -11.4098 pp vs inferior -1.8160, no prueba de que grandes ganadoras sean indeseables: ilustra concentración. El control inverso cap NO es valoración intrínseca ni regla general (sesgo temporal/tamaño), sólo identifica que señal nueva no añadió selección en esta muestra. Exceso descriptivo no comparable en neto con core.
- Veredicto `FCX_CASH_SENSITIVITY_NO_INCREMENTAL_SELECTION_VS_INVERSE_CAP / CONSUMED / NO_PROMOTION`. No retunear pesos ni cortes sobre FCX. No crear indicador para un único caso. Evidencia documental de heterogeneidad de sensibilidad entre empresas (https://www.barrick.com/English/news/news-details/2023/q2-2023-results/default.aspx EBITDA vs https://investors.newmont.com/investors/news-release/news-details/2023/Newmont-Reports-Second-Quarter-2023-Results-Remains-on-Track-to-Achieve-Full-Year-Guidance-Declares-0.40-Second-Quarter-Dividend/default.aspx FCF atribuible); impide comparación directa CFO/cap. Próximo contraste debe pasar de casos aislados a panel causal amplio de cambios de beneficio operativo/margen y valoración, preferentemente datos SEC filed-date y universo histórico con perdedores, comparador por sector/tamaño, antes de outcomes; distinguir de quality estática/PEAD previamente consumidos. No validar por hit rate ni exigir que edge asimétrico sobreviva eliminando toda cola. Sin cambios de motor, módulos, jobs ni permisos.


### 2026-11-25 — Panel transversal de cambios de margen: 24 emisores intentados, diagnóstico provisional

- HEAD inicial 8dc3fec2e121b85b52562fb4430a82f9be15531c; leídos PROJECT_STATE y roadmap. Antes de precios se fijaron seis cohortes de cuatro emisores por actividad/disponibilidad: semiconductores AMD/AMAT/ADI/TXN; tecnología AAPL/MSFT/CRM/ADBE; industria CAT/ITW/LMT/URI; consumo F/HD/LOW/MCD; salud ABBV/AMGN/GILD/JNJ; energía XOM/CVX/COP/OXY. Fechas de información 30 junio 2017–2022 (144 emisor-fecha), horizontes 252/504/756 sesiones, NEXT_OPEN estrictamente posterior a fecha, controles top2 de cada grupo-fecha por delta margen, crecimiento ventas, margen actual y fuerza relativa 126 sesiones; desempate ticker. Comparación adicional de crecimiento ventas >0 AND delta margen >0. No optimizar, no selección por retornos. Universo de disponibilidad actual, no PIT ni aleatorio; no cubre fracasos/delistings, no prometer generalización ni promoción.
- Fuente secundaria de fundamentales: https://github.com/daggerok/fundamentals/tree/e775590c0daef2be0c1a7115a2a3fea8b358a5a7/data/fundamentals (un JSON por ticker con hechos SEC companyfacts, ticker/cik/source). Se elige OperatingIncomeLoss USD de 10-Q, periodo 75–105 días, filed<=cut, fecha fin<=filed y fin en últimos 150 días, filed hasta 100 días tras fin, último periodo, primera fecha filed/accn; comparación mismo periodo año anterior (350–380 días de diferencia de start/end) dentro de misma accession. Exige valores unívocos, ingresos positivos en ambos periodos, etiquetas en orden RevenueFromContractWithCustomerExcludingAssessedTax / Revenues / SalesRevenueNet / SalesRevenueGoodsNet; filtro inicial abs(margen)<=200%. **Esta precedencia no garantiza revenue consolidado ni conocimiento temporal: no usar como parser productivo.** Precio fuente secundaria AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191, data/sp500/constituents/{ticker}/prices_daily.csv y data/sp500/index_prices_daily.csv; 2718 barras válidas por serie salvo AMD 2120; validación fechas/OHLC/volumen/moneda/ajuste declarado, fechas comunes; sin conciliación de ajustes/corporate actions independiente. S&P500 price index vs acciones ajustadas por dividendos, sin FX/costes/impuestos. Ambos STATIC_REFERENCE, no certificado REAL.
- Ejecución JS en tres bloques de ocho (primer intento 49 lecturas excedió límite de llamadas, no produjo resultado). 24 archivos de fundamentales y 24 de precios leídos, 105 observaciones con features y 126 sesiones previas (de 144): ADI6 TXN6 ITW2 AMD5 AMAT6 LMT6 CAT6 URI6; MSFT6 F3 CRM5 AAPL6 ADBE6 LOW6 HD6 MCD6; GILD6 ABBV6 AMGN6 JNJ0 XOM0 CVX0 COP0 OXY0. No completar ausencias con cero. Dos anomalías detectadas y excluidas de comparativo: URI Q1 2022 devuelve margen 103,249% y crecimiento ventas 2,783% por tomar Topic606 (554 M) en vez de total 2524 M, que incluye Topic842 1970 M; primaria https://www.sec.gov/Archives/edgar/data/1067701/000106770122000018/uri-20220331.htm. CRM 2020 accn 0001108524-22-000007 reporta filed 2020-06-01 pero Accepted 2022-02-24 (https://www.sec.gov/Archives/edgar/data/1108524/000110852422000007/0001108524-22-000007-index.htm); no garantizar que ese objeto estaba disponible en 2020, excluir por prudencia, aunque resultados originales publicados 2020. Esto demuestra que filed por sí solo no es garantía PIT y debe comprobarse accepted y consolidación/tag (no hacer correcciones selectivas para mejorar retornos). AMD Q1 2018 crosscheck 1647 M ingresos / 120 M operating income https://www.sec.gov/Archives/edgar/data/2488/000000248818000068/amd0331201810q.htm, coincide margen 7,286%. No se ha auditado cada fila original.
- Tras descartar estas dos filas y exigir cuatro miembros válidos por bloque, 56 observaciones, 14 bloques y 16 empresas: semis 2018–22 (5); industria 2017–18 (2); tecnología 2018/19/21/22 (4); consumo 2020–22 (3); salud/energía ninguno. 103 observaciones parciales quedan antes de criterio de bloque, no confundir con las 56 comparadas. Cálculo Python ejecutado sobre transcripción de outputs JS redondeados a 5 decimales; resultados reproducibles hasta redondeo, no simulación de cartera. Promedios aritméticos retornos 252/504/756 (%): todas 25,533/54,265/80,058; top2 delta margen 25,952/50,670/77,454 (inferior 25,114/57,860/82,663); top2 crecimiento ventas 22,129/47,227/79,800 (inferior 28,937/61,302/80,316); top2 margen actual 16,960/38,674/59,069 (inferior 34,106/69,856/101,047); top2 fuerza relativa 23,834/54,549/79,184 (inferior 27,232/53,981/80,932). Cada top/bottom n28. Trece retornos >=100% a 756: cada top2 cambio margen/crecimiento/fuerza relativa captura 5, top2 margen actual 3; todas n56 tienen una pérdida nominal a 756, sesgo de supervivencia patente. AMD 2018 +530,473% a 756, margen sube 6,352 pp, ventas +39,813%; misma selección por cambio margen, ventas y fuerza relativa, no señal incremental. Otros grandes ganadores con deterioro: AMD 2019 +145,329%, AMAT 2019 +103,720%, AAPL 2019 +180,851%, F 2020 +179,068%. No confundir retornos observados con estrategia actual.
- Comparación AND ventas positivas + delta margen positivo: n32 medias 16,733/44,038/89,307%, 8 duplicaciones de 13, resto n24 medias 37,267/67,900/67,726%, 5 duplicaciones. Desbalance entre bloques/años; sólo siete bloques mixtos, media simple dentro del bloque de diferencia AND vs resto a 756 +7,769 pp (a 252 +4,567 y 504 -1,171 pp). Diagnóstico de contribución por slot con alternativa índice si no selecciona (NO capital dinámico ni comparación neta), suma excesos/56 a 756: AND +25,177 pp, ventas >0 +26,039 pp, mejora margen >0 +24,649 pp; por tanto añadir margen no mejora control ventas en esa convención. No extrapolar hit-rate, no exigir eliminación de toda cola. No se han obtenido valoraciones PIT, deuda ni delisted outcomes; no declarar completada la prueba de combinación valoración/solvencia.
- Veredicto `CROSS_SECTION_MARGIN_RANK_NO_INCREMENTAL_EDGE / COMBINED_GROWTH_MARGIN_MIXED / PIT_AND_CONSOLIDATION_SOURCE_DEFECTS / CONSUMED / NO_PROMOTION`. No crear módulo, cambiar LEGACY, abrir holdout, ni repetir variaciones paramétricas en este panel. Siguiente trabajo de fondo debe aprovechar fuentes de estudios de multibaggers que incluyan denominador completo y delistings, o panel as-reported con fechas de aceptación y revenue consolidado verificables; valorar crecimiento esperado vs implícito en precio antes de implementar. Priorizar validación económica, no ampliar fuentes por ampliar. No intervención del usuario requerida.


### 2026-11-25 — Grandes ganadoras: auditoría de evidencia externa y candidato I+D/valoración

- HEAD de entrada ee28992d1934dd7dfd4c5c52db9994c28222c641; leídos PROJECT_STATE y roadmap. Continuación del panel de margen, no retune ni nuevo job. Se prioriza esperanza matemática y captura de cola positiva, no 80% hit rate. Auditoría documental cuantitativa de resultados publicados, no backtest propio ni validación REAL. No se han abierto nuevos outcomes individuales.
- Bessembinder (2020), Extreme Stock Market Performers IV, https://media.bailliegifford.com/mws/haplwoox/20210825111032_part-4-can-characteristics-forecast-outcomes.pdf, 12.238 observaciones empresa-década, 1960–2019, características de década anterior, CRSP/Compustat; exige cobertura y aplica exclusiones contables, no universo PIT exhaustivo. Para Top200 de retorno porcentual (no creación absoluta en dólares) tres de 22 variables con abs(t)>3: menor edad (-3.01), mayor drawdown previo (+5.46), mayor I+D/activos (+3.78). R² ajustado 0.008; Bottom200 R² 0.020, mayor deuda (+3.94), menor rentabilidad (-5.24), menor I+D (-4.59), más volatilidad (+5.74). No convertir drawdown en señal de compra ni trasladar horizonte década a 3 años sin prueba. Crecimiento ventas medio previo Bottom200 65.85% vs Top200 47%, no equivale a predicción controlada. Selección de extremos y múltiples tests; no prueba de política económica.
- Yartseva (2025), https://www.open-access.bcu.ac.uk/16180/1/The%20Alchemy%20of%20Multibagger%20Stocks%20-%20Anna%20Yartseva%20-%20CAFE%20Working%20Paper%2033%20%282025%29.pdf, 464 ganadoras 10x 2009–2024 que mantienen umbral a cierre, excluye transitorias y missing; sección 3 confirma que panel histórico de 2000–2024 está condicionado por outcome posterior. Split 2000–22 / 2023–24 no resuelve selección retrospectiva. Hipótesis FCF yield y crecimiento EBITDA respecto activos interesantes, no prueba de identificación ex ante de ganadoras desde universo completo. No implementar regla de comprar cerca de mínimos por ese estudio.
- Chan, Lakonishok y Sougiannis (2001), https://users.business.uconn.edu/jgolec/phd/RD-JF01.pdf, quintiles por I+D/capitalización en abril 1975–1995 (CRSP/Compustat); rentabilidad anual media tres años con I+D 19.65%, sin I+D 19.50%; quintil superior I+D/cap 26.19%, spread superior-inferior 11.08 pp/año. Tras controlar mercado, tamaño, book-to-market y reversión/momentum, diferencias alpha anualizadas 8.28/7.44/6.84 pp años 1/2/3 (media aritmética 7.52 pp, no rentabilidad acumulada). Replicación Chen/Zimmermann FEDS 2021-037 https://www.federalreserve.gov/econres/feds/files/2021-037pap.pdf tablas 2/4: RD I+D/cap +1.23% mensual long-short, t=6.91 en ventana original 1975–95; rd_sale +0.17%, t=0.71 (no predictor); RDAbility +0.27%, t=1.50 en ventana original 1980–2009. Son resultados de autores, no reproducción ejecutada por Trading ni retorno long-only, no asumir rentabilidad neta o vigencia. Estudio internacional posterior https://doi.org/10.1017/S002210902100020X encuentra asociación I+D con retornos y también volatilidad/default; compatible con prima de riesgo, no alpha asegurado. Lectura de tablas en texto; screenshots Bessembinder/Yartseva/Chan fallaron cache miss; screenshot FEDS disponible (tabla 1), cifras tabla 2/4 verificadas por texto.
- Fuente candidata para contraste económico más reciente: https://www.openassetpricing.com/ (release 2026-10-28 CRSP CIZ; https://huggingface.co/datasets/OpenSourceAP/CrossSection). Publica carteras por señal y características; intento abrir rama Data-Release-2026.10 no accesible en esta sesión; mirror TLMegumi/CZ-CrossSection-AP inspeccionado sólo contiene SignalDoc y tablas comparativas CSV, no retornos mensuales. JKP https://jkpfactors.com/data publica carteras/factores, stock-level requiere WRDS institucional; no acceso verificado. No certificar permisos productivos ni que se han recuperado series individuales. No usar estos datos como sustituto silencioso de Yahoo REAL.
- Veredicto `RD_TO_MARKET_EXTERNAL_EVIDENCE / NO_FRESH_TRADING_VALIDATION / NO_PROMOTION`. Próximo contraste propuesto, aún no registrado como holdout: sobre series publicadas OSAP, RD vs rd_sale y controles value/size, carteras long-only comparadas en ventana posterior a publicación, cortes temporales fijados antes de leer series, contrastar liquidez/ponderación y separar prima de riesgo. Luego si aporta evidencia, panel PIT de activos con delistings, I+D anual conocida a fecha / capitalización contemporánea, control valoración/sector/tamaño y dilución/solvencia, evaluar retornos 1/3 años, cola positiva, pérdidas y contribución neta al motor; no retunear ni usar las ventanas ya consumidas para promoción. No cambios en LEGACY, arquitectura, pantallas, jobs ni órdenes. Ningún replay nuevo ejecutado; no se necesita intervención del usuario en este diagnóstico.


### 2026-11-25 — Grandes ganadoras: trayectoria previa, drawdown y rupturas a horizonte 3 años

- HEAD entrada e37716f85e4231f7f49089045d2f50605bfb978f; leídos PROJECT_STATE y roadmap. Nueva pregunta distinta del piloto WAIT 20/60 sesiones: qué características de trayectoria previas discriminan duplicaciones a 756 sesiones. Antes de recuperar outcomes se fijó reutilizar las seis cohortes de cuatro emisores y fechas 30 junio 2017–2022 del panel transversal anterior, sin nuevas selecciones por rentabilidad. Fuentes y ventanas ya usadas parcialmente; diagnóstico CONSUMED, no holdout ni validación REAL. No se utilizó valoración/fundamentales en este cálculo.
- Definición causal al último cierre <= fecha: proximidad close/max(high de 252 sesiones incluyendo t), momentum close[t]/close[t-126]-1 (ranking dentro de mismo sector-fecha equivale a ranking por exceso frente a benchmark común, pero no se calcula exceso), drawdown máximo close-to-close en 252 sesiones anteriores incluyendo t, número de rupturas en t-20..t (21 sesiones) con close[k]>max(high[k-20..k-1]), y subset volumen[k]>=2,5*media(volume[k-50..k-1]). Entrada open[t+1], salida close[t+756], 756 sesiones contando entrada; comparar top2 y bottom2 de cada bloque completo de 4 por cada score, ticker como desempate, sin buscar umbrales. Aparte agrupar ninguna ruptura, ruptura sin alto volumen y alguna ruptura alto volumen. No convertir a política.
- Cálculo JS en tres bloques desde AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191, CSV data/sp500/constituents/{ticker}/prices_daily.csv. Datos secundarios STATIC_REFERENCE, USD, split_and_dividend_adjusted declarado, no conciliación independiente corporate actions. Verificación OHLC positivos coherentes, volumen positivo, fecha única ascendente, moneda/has_ohlcv. TXN una diferencia low-close ~7e-15 el 2016-11-30: se verificó y se adoptó tolerancia numérica absoluta 1e-8 para el chequeo (no cambio de precio ni selección económica). LOW excluido entero por barra 2017-04-14 volumen cero (2719 filas frente a 2718 habituales), no imputada. AMD 2120 barras, falta warmup 2017. 23 empresas válidas, 137/144 filas; fechas de ejecución/salida comunes por año en outputs (2017-07-03/2020-07-02; 2018-07-02/2021-07-01; 2019-07-01/2022-06-29; 2020-07-01/2023-07-03; 2021-07-01/2024-07-03; 2022-07-01/2025-07-08). No universo PIT; deliberadamente no afirmar cobertura de delistings ni small caps. Sin benchmark, FX, fees, impuestos, cartera ni causalidad certificada de ajustes. Datos de resultados transcritos a Python con redondeo 6 decimales, agregaciones ejecutadas; reproducibles hasta redondeo.
- 137 filas: media bruta +66,038%, 31 duplicaciones (>=100%), una >=400% (AMD 2018 +530,473%), 12 pérdidas nominales. Ruptura alguna alto volumen n5 media +72,672%, 1 duplicación/1 pérdida; ruptura sin alto volumen n86 +75,560%, 22 duplicaciones/3 pérdidas; sin ruptura n46 +47,516%, 8 duplicaciones/8 pérdidas. Alto volumen insuficiente n5, no conclusión incremental. Cinco casos: ADBE 2019 +23,018%, 2021 -2,259%; GILD 2017 +18,677%; OXY 2020 +228,785%, 2021 +95,139%. No confundir señal observada en 21 sesiones con entrada exacta en ruptura. 15/31 duplicaciones tenían momentum126 negativo, vs 33/106 no duplicaciones.
- Bloques completos 29 (116 filas, exclusión 6 bloques consumo por LOW y semis 2017 por AMD), 30 duplicaciones, 11 pérdidas, media +69,768%. Por cada top2/bottom2 n58: proximidad máximo +58,005/+81,532%, duplicaciones 10/20, pérdidas 8/3; momentum126 +67,230/+72,307%, duplicaciones 12/18, pérdidas 6/5; drawdown mayor magnitud vs menor +84,716/+54,821%, duplicaciones 22/8, pérdidas 5/6; recuento rupturas +71,116/+68,420%, duplicaciones 12/18, pérdidas 5/6 (muchos empates, ticker desempata). No asumir ranking causal de todo universo ni capacidad de encontrar 22 empresas distintas: observaciones repetidas.
- Sensibilidad descriptiva post-hoc drawdown mayor vs menor por año (medias %): 2017 52,803/58,025; 2018 123,497/71,035; 2019 79,087/40,196; 2020 119,040/59,701; 2021 56,909/46,937; 2022 70,575/53,676. Sin 2020 n48/brazo +77,565/+53,805%, duplicaciones 15/6; sin 2018 +76,636/+51,443%, 18/6; sin ambos n38 +65,477/+49,271%, 11/4. No son confirmaciones independientes; las ventanas 756 se solapan y las selecciones provienen de supervivientes. Casos contraste OXY 2020 +228,785% tras drawdown previo -80,496%, pero MAE desde entrada -53,448%; OXY 2017/18 -65,232/-55,370% a tres años con MAE -82,411/-88,442%; AMD 2018 +530,473%, drawdown previo -35,434%, momentum +42,085%, cinco rupturas sin alto volumen. No concluir que grandes caídas sean condición suficiente ni que tendencia fuerte sea incompatible con drawdown.
- Veredicto DRAW_DOWN_PRIOR_MAGNITUDE_DESCRIPTIVE_EDGE / HIGH_VOLUME_INSUFFICIENT_REACH / SURVIVORSHIP_CONFOUNDED / CONSUMED / NO_PROMOTION. Se mantiene LEGACY. Siguiente contraste: distinguir recuperaciones con revisión de beneficios/caja y solvencia contemporánea de deterioros permanentes; prueba sobre universo histórico más amplio, incluyendo bajas, con comparadores por sector/tamaño y datos disponibles a fecha (no seleccionar casos OXY/AMD para fijar parámetros). Medir valor incremental de inflexión fundamental y recuperación de precio tras drawdown, antes de cualquier política de sizing o permanencia. No ajustar thresholds ni crear nueva pantalla/job. No replay largo ni cambios de motor ejecutados.


### 2026-11-25 — Grandes ganadoras: inflexión operativa y recuperación de precio dentro de acciones castigadas

- HEAD entrada 6bc41006498314b64717e740f37fe85eba02bcb0; leídos PROJECT_STATE y roadmap. Nuevo diagnóstico incremental sobre la misma población consumida de seis cohortes de cuatro empresas y fechas 30 junio 2017–22, no confirmación independiente. Antes de cálculo se fijó seleccionar dos mayores drawdowns 252d dentro de cada bloque completo de cuatro; dentro de cada pareja contrastar mayor vs menor cambio interanual del beneficio operativo trimestral normalizado por activos totales contemporáneos (se aclaró antes de cálculo que activos del trimestre anterior interanual suelen no estar en balance comparativo del mismo 10-Q), retorno de precio previo 63 sesiones, coincidencia de ambos rankings, y CFO/liquidez como descriptores. No usar revenue ambiguo del panel anterior. Desempate ticker. Sin umbral optimizado, ni exigir acierto 80%.
- Tres bloques de ocho emisores recuperados de daggerok/fundamentals@e775590c0daef2be0c1a7115a2a3fea8b358a5a7 y AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191, mismos paths previos. Para OperatingIncomeLoss USD 10-Q se exige filed<=cut, año de accession coincide con filed, duración 75–105d, end<=cut y antigüedad <=150d, filed 0–100d después de end, periodo más reciente y primera publicación por filed/accn; comparación mismo accession con start/end separados 350–380d, mismo rango de duración, valor unívoco, Assets contemporáneo positivo exacto al end. Cash flow operativo NetCashProvidedByUsedInOperatingActivities YTD más largo disponible en misma accession/end y comparación año anterior de duración +/-10d; ausencia N/D. Ratio AssetsCurrent/LiabilitiesCurrent a misma fecha, no medida de deuda neta ni riesgo de refinanciación. Año accession filtra la anomalía CRM 2020 antes detectada, pero no sustituye validación de Accepted de cada filing ni consolidación; no garantizar PIT. Precios USD secundarios STATIC_REFERENCE, mismos chequeos y tolerancia 1e-8, LOW excluido volumen cero, AMD 2017 insuficiente warmup; NEXT_OPEN y close 756, MAE mínimo low desde entrada, sin benchmark/FX/costes/impuestos. No motor de cartera ni validación REAL.
- Cobertura 103/144 observaciones: semis 23, tecnología 23 (CRM 2020 no OI válido), industria 24, consumo 15 (F 2017–19 sin OI, LOW excluido), salud 18 (JNJ sin OI), energía 0 (XOM/CVX/COP/OXY sin tag OI en forma requerida). 16 bloques completos (64 filas): semis 2018–22, tech 2017–19/2021–22, industria 2017–22. Sólo 32 filas (16 parejas) entran al contraste de drawdown. No se ha ampliado universo a delistings ni realizado valoración PIT; limitación de cobertura material, especialmente energía. Agregación Python sobre outputs JS redondeados a 6 decimales, reproducible hasta redondeo.
- En las 32 seleccionadas media bruta 113,5775%, mediana 93,5078%, 16 duplicaciones, 1 pérdida, MAE medio -22,0419%. Por brazo n16: drawdown mayor/menor media 141,6799/85,4751%, mediana 121,7229/78,3456%, duplicaciones 9/7, pérdidas 0/1, MAE -23,8022/-20,2816%, mayor retorno 11/16 parejas. Cambio OI/activos mayor/menor 119,7666/107,3884%, mediana 78,3456/104,1307%, duplicaciones 7/9, pérdidas 1/0, MAE -18,6469/-25,4370%, gana 6/16. Momentum63 mayor/menor 110,6165/116,5385%, mediana 75,5224/105,3682%, duplicaciones 6/10, pérdidas 1/0, MAE -16,8873/-27,1966%, gana 7/16. Ratio corriente mayor/menor 98,5191/128,6359%, duplicaciones 7/9, pérdidas 0/1, MAE -19,7916/-24,2922%. Coincidencia OI y momentum en 13/16 bloques: seleccionado vs otro 117,7319/113,7588%, duplicaciones 5/8, MAE -18,8632/-29,3859%. No prueba de política de combinación.
- Agrupación descriptiva de las 32 por signo: OI mejora n23 +113,8232%, 10 duplicaciones, vs n9 +112,9495%, 6 duplicaciones; CFO mejora n24 +113,7403%, 11 duplicaciones vs n8 +113,0890%, 5 duplicaciones. CFO positivo n29 +97,8832%, vs no positivo n3 +265,2887% (los tres AMD 2018–20, no generalizar). OI>0 AND momentum63>0 n14 +115,2117%, 5 duplicaciones vs resto n18 +112,3064%, 11 duplicaciones. Sensibilidad post-hoc excluyendo bloque semis 2018 (no eliminar sólo el ganador): drawdown mayor/menor +115,7603/+76,5015%, OI +92,3862/+99,8757%, momentum +82,6261/+109,6357%. Sin 2020, drawdown +137,0047/+81,6426%, OI +113,9162/+104,7311%. El MAE no es drawdown de cartera ni stop ejecutable. Solapamiento temporal y supervivencia; no inferencia general ni conclusión de que deterioro fundamental sea deseable.
- Crosscheck AMD comunicado 2018-04-25 https://ir.amd.com/news-events/press-releases/detail/829/amd-reports-first-quarter-2018-financial-results y 10-Q https://www.sec.gov/Archives/edgar/data/2488/000000248818000068/amd0331201810q.htm: beneficio operativo $120M, mejora de ventas, caso conocido, no prueba de nueva estrategia. Estudio externo Piotroski 2000 https://www.chicagobooth.edu/review/separating-winners-losers documenta mejora media de 7,5 pp al seleccionar empresas financieramente fuertes dentro de universo high book-to-market; no extrapolar a drawdown, nuestro panel, F-score completo ni multibaggers. Próxima pregunta distinta: recuperación esperada vs expectativas implícitas en precio mediante valoración PIT/consenso revisiones (si fuentes disponibles) y distress explícito, con universo más amplio y bajas, o evidencia externa con denominador completo. Evitar repetir variantes de OI/CFO sobre este panel y no declarar solvencia por ratio corriente.
- Veredicto `OPERATING_INFLECTION_NO_ROBUST_INCREMENT / PRICE_RECOVERY_RISK_RETURN_TRADEOFF / SURVIVORSHIP_AND_COVERAGE_LIMITED / CONSUMED / NO_PROMOTION`. No cambios LEGACY, motor, pantallas, jobs ni órdenes. No replay largo; usuario no necesita ejecutar nada.


### 2026-11-25 — Grandes ganadoras: expectativas de crecimiento, valoración y riesgo de insolvencia

- HEAD entrada 5513a2e68458d80d90a6680deb304f64118d0d2d; leídos PROJECT_STATE y roadmap. No repetir variantes OI/CFO sobre panel consumido. Contraste documental externo con denominador más amplio que las 23 supervivientes del piloto; no nuevos outcomes individuales, backtest propio ni validación REAL. Se separa expectativa de crecimiento de precio implícito, y caída bursátil de probabilidad de insolvencia.
- Bordalo, Gennaioli, La Porta y Shleifer (2019), Diagnostic Expectations and Stock Returns, DOI 10.1111/jofi.12833, https://shleifer.scholars.harvard.edu/sites/g/files/omnuum10626/files/shleifer/files/bordalo_et_al-2019-the_journal_of_finance.pdf, figura 1 y tabla I. Deciles de LTG (expectativa de crecimiento EPS a largo plazo IBES) formados diciembre 1981–2015, media geométrica de retorno siguiente año de carteras equiponderadas con rebalanceo mensual. Decil pesimista aprox 15%, optimista 3%; long-short retorno log anual 13.6%, t=2.22 (no confundir con simple diferencia 12 pp ni long-only neto). Promedio 236 acciones por decil, universo condicionado a cobertura IBES/CRSP; 70% vs 60% permanece cotizado a cinco años, no significa que todas las bajas sean quiebras. El estudio encuentra correcciones de expectativas extremas y recuperación de earnings de grupos pesimistas. LTG no es descuento DCF ni probabilidad de duplicación ni revisión de EPS a corto plazo. La Porta et al. 1997 https://www.nber.org/papers/w5311 evidencia de sorpresas de resultados más favorables para value.
- Campbell, Hilscher y Szilagyi (2008), In Search of Distress Risk, DOI 10.1111/j.1540-6261.2008.01416.x, https://campbell.scholars.harvard.edu/sites/g/files/omnuum5881/files/campbell/files/campbellhilscherszilagyi_jf2008.pdf, tabla VI: modelo de probabilidad de fracaso a 12 meses reestimado cada enero 1981–2003 sólo con datos históricos; carteras ponderadas por valor. Exceso anual vs mercado por tramos de menor a mayor riesgo 0–5/5–10/10–20/20–40/40–60/60–80/80–90/90–95/95–99/99–100 percentil: +3.30/+1.48/+0.97/+0.93/+0.58/-0.23/-4.41/-7.97/-6.80/-16.14 pp. 6481 retornos de delisting incorporados cuando disponibles; último mes completo si faltan, posible sesgo al alza para distressed. Long-short decil seguro vs distressed +9.66 pp anual, t=1.76, alpha cuatro factores +12.07 pp t=3.37. No inferir retorno de cartera Custodia ni umbral de veto. Captura leverage, rentabilidad, cash, tamaño, volatilidad y retornos previos, no sólo ratio corriente. Modelo a 36 meses tiene pseudo-R2 0.044, frente 0.114 a 12 meses (tabla IV): predicción de fracaso a largo plazo limitada. Screenshot tabla VI verificado; figura 1 Bordalo screenshot cache miss, valores de texto.
- De Groot y Huij (2018) DOI 10.1016/j.jimonfin.2018.03.002, https://pure.eur.nl/files/47889743/1-s2.0-S0261560618301153-main.pdf, tabla 2: 1500 mayores acciones EEUU septiembre 1991–diciembre 2012, triple ordenación mensual por tamaño, riesgo, B/M; quintil value (B/M alto) equiponderado, retorno anualizado riesgo bajo/medio/alto por medida: debt/assets 11.4/15.0/11.6%, distance-to-default 13.6/15.5/11.5%, credit spread 15.5/12.9/11.2%, rating 14.6/15.5/12.4%. En tres de cuatro criterios bajo riesgo supera alto; los contrastes alto-bajo reportados para value tienen |t|<=0.89, no significativos; no imponer preferencia exclusiva por el grupo bajo. Los autores encuentran value premium no concentrado en distressed. No promediar como réplicas independientes, misma muestra y clasificadores correlacionados. Screenshot tabla 2 cache miss, valores consultados en texto. Sabherwal y coautores, 2024, https://www.mdpi.com/1911-8074/17/7/286, 1965–2023: evidencia adicional de descuento de distress según probabilidad estructural de default, sensible a outliers y periodo; acceso texto indexado, página directa 429. La literatura contiene resultados discordantes según definición y periodo, no tratar como ley universal.
- Veredicto EXPECTATIONS_REVERSAL_EXTERNAL_EVIDENCE / DISTRESS_DISTINCT_FROM_DRAWDOWN / NO_MULTIBAGGER_VALIDATION / NO_PROMOTION. Próximo paso concreto: construir diagnóstico de valoración invertida a fecha (reverse DCF o valoración inversa de beneficios normalizados) con supuestos sectoriales congelados y escenario conservador de financiación; separar nivel de expectativa implícita y catalizador incremental observable (guía/revisión de beneficios), y contrastar contra value sin catalizador y drawdown sin información fundamental. Requiere capitalización histórica no ajustada erróneamente por dividendos/splits, deuda/caja, datos disponibles por accepted, universo con bajas y resultados 1/3 años; no afirmar datos IBES históricos disponibles desde chat. Fuente candidata tidy-finance/factor-library (https://huggingface.co/datasets/tidy-finance/factor-library), retornos mensuales long-short basados en OSAP, incluye retornos de delisting, pero no identifica outcomes individuales multibagger, no recuperada como serie en esta sesión. No abrir holdout hasta disponibilidad y preregistro. No modificar LEGACY, motor, jobs, pantallas ni órdenes. Usuario no necesita ejecutar nada en este diagnóstico.


### 2026-11-25 — Grandes ganadoras: reverse DCF, equivalencia con cash yield y caso de caja negativa

- HEAD entrada e79676fc0187ea0cc080a21a952aa3998d2c3203; leídos PROJECT_STATE y roadmap. Piloto de viabilidad/identificabilidad, no holdout ni política. Se fijó cohorte semiconductores previamente utilizada AMD/AMAT/ADI/TXN, cortes 30 junio 2018/2022, reutilización explícita de outcomes 756d ya consumidos (no nueva prueba independiente). Capitalización histórica cierre último día hábil junio de FinHacker, USD miles M, fuentes https://www.finhacker.cz/en/stocks/advanced-micro-devices-market-cap/ , https://www.finhacker.cz/en/stocks/applied-materials-market-cap/ , https://www.finhacker.cz/en/stocks/analog-devices-market-cap/ , https://www.finhacker.cz/en/stocks/texas-instruments-market-cap/ : 2018 [14.53,46.56,35.58,107.93], 2022 [123.27,79.148,75.939,140.59]. Fuente secundaria, sin conciliación de acciones/filing a fecha. No multiplicar adjusted close por shares.
- Cálculo JS ejecutado sobre daggerok/fundamentals@e775590c0daef2be0c1a7115a2a3fea8b358a5a7, mismos JSON de SEC companyfacts. Tres últimos ejercicios consecutivos 10-K con filed<=cut, año accession igual a filed, duración 350–380d y filed 0–120d posterior a fin, ejercicio más reciente <=550d, selección primera publicación por filed/accn y valores unívocos en misma accession y periodo. Proxy F=CFO (NetCashProvidedByUsedInOperatingActivities) menos PaymentsToAcquirePropertyPlantAndEquipment; no FCFE completo ni FCFF: no corrige deuda neta, adquisiciones, SBC/dilución, arrendamientos ni financiación; no interpretar como caja distribuible. F0=media 3 ejercicios. TXN 2018 sin hechos admisibles, N/D, no imputación. F0<=0 no tiene solución positiva bajo multiplicación por (1+g), no equivale a ausencia de oportunidad. SEC Accepted no auditado fila por fila.
- Supuestos ilustrativos uniformes fijados antes del cálculo: 10 años de g constante, coste equity k=10% (sensibilidad 8/12%), g terminal 2%; M=F0*[sum_{t=1..10}((1+g)/(1+k))^t + ((1+g)/(1+k))^10*(1.02)/(k-0.02)]. Bisección [-99.9%,200%] 100 iteraciones. No WACC sectorial ni DCF productivo; una cotización admite infinitas trayectorias, cf. https://www.mdpi.com/2673-8392/5/4/203. Con F0>0, k y terminal/horizonte iguales, función estrictamente creciente en g y M/F0: ordenar por g implícito es exactamente ordenar inversamente por F0/M. No contar ambas como señales independientes.
- FCF proxy por ejercicio (más reciente primero, miles M USD): AMD 2018 [-.045,.013,-.322], AMD 2022 [3.22,.777,.276]; AMAT 2018 [3.264,2.213,.948], 2022 [4.774,3.382,2.806]; ADI 2018 [.908494,1.153498,.753838], 2022 [2.391393,1.842795,1.977728]; TXN 2022 [6.294,5.49,5.802]. Capitalización, caja normalizada, g implícito a k8/10/12%, retorno 756d bruto reutilizado: AMD18 14.53/-.118/N-D/+530.4729%; AMAT18 46.56/2.141667/5.1928,9.3772,13.0580/+220.0796%; ADI18 35.58/.93861/12.4086,17.0062,21.0518/+88.9023%; AMD22 123.27/1.424333/23.3531,28.5458,33.1185/+83.2957%; AMAT22 79.148/3.654/5.1453,9.3270,13.0053/+125.8258%; ADI22 75.939/2.070639/11.9776,16.5510,20.5753/+79.7302%; TXN22 140.59/5.862/6.4650,10.7237,14.4700/+57.5518%. TXN18 cap 107.93, retorno +90.2066% sin datos suficientes para valorar. Rankings FCF último año/M y media 3 años/M idénticos en estos dos cortes, no comparación estadística. Outcomes de AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191 documentados previamente, STATIC_REFERENCE, USD, sin FX/costes/fiscalidad ni delistings.
- AMD18: con capitalización 14.53 y caja base hipotética positiva, invirtiendo fórmula para F0 con g=0/10/20%, k=10% y terminal 2%, F0 requerido 1.313714/.638681/.308605 miles M y caja año10 1.313714/1.656575/1.910804. Escenarios parten de base normalizada hipotética, no de -0.118 ni de recuperación instantánea demostrada; no previsión, no valoración real. Evidencia anterior al corte: comunicado SEC 25 abril 2018 https://www.sec.gov/Archives/edgar/data/2488/000000248818000058/q118991.htm , ventas Q1 1647 M (+40% interanual), OI 120 M, caja libre trimestral -132 M, guía Q2 ventas 1725 +/-50 M (+50% interanual). Señal observable de producto/ventas coexistía con caja negativa; no usar publicación posterior ni calibrar regla con este ganador conocido. No prueba de que mercado fuera pesimista, la cotización ya podía anticipar recuperación.
- Fuente de datos potencial para prueba amplia: Sharadar https://sharadar.com/fundamentals y https://sharadar.com/prices declara cobertura activos/delistings y as-reported; muestra gratuita https://sharadar.com/sample sólo Dow30 y cinco años, acceso requiere login, no recuperada ni licencia/entitlement verificados. Repo público datadrivendecisions/marketcap inspeccionado contiene historia anual secundaria sesgada a empresas grandes; fichero de 1.1 MB fetch devuelve sha pero sin contenido, no utilizado. No suscripción ni descarga iniciada.
- Veredicto REVERSE_DCF_FIXED_ASSUMPTIONS_EQUIVALENT_TO_CASH_YIELD / NEGATIVE_CASHFLOW_BLIND_SPOT / FEASIBILITY_ONLY / CONSUMED / NO_PROMOTION. Siguiente pregunta concreta: valorar escenarios de ventas x margen de caja sostenible y financiación, usando guías/publicaciones disponibles a fecha y comparadores sectoriales, incluyendo fracasos con promesas similares; evitar regla ajustada a AMD, separar expectativas de cotización de revisión nueva de expectativas. La limitación principal sigue siendo panel PIT de capitalización/corporate actions, fundamentals accepted y delisted outcomes; priorizar resolverla sobre repetir micropruebas de supervivientes. Sin cambios LEGACY, motor, pantallas, jobs ni órdenes, ni replay largo. Usuario no necesita ejecutar nada.


### 2026-11-25 — Grandes ganadoras: anuncios de innovación y auditoría de fuente histórica con bajas

- HEAD entrada 44ad6af75f0a90d0345f8a71eec1376383122699; leídos PROJECT_STATE y roadmap. Contraste documental de evidencia de catalizadores y auditoría de acceso/procedencia, no nuevos outcomes propios ni replay. No seleccionar retrospectivamente otro ganador conocido para ajustar AMD.
- Chen, Lai y Chang (2017), https://doi.org/10.1016/j.frl.2016.09.022, 4633 anuncios de introducción de productos, 735 empresas EEUU, 157 industrias SIC3. Abstract y extractos accesibles: retorno anormal positivo a 3 y 5 años, métodos Carhart, zero-investment y buy-and-hold concordantes según autores. Texto íntegro ScienceDirect 403, magnitudes, tratamiento de bajas y ejecución posterior a anuncio no auditados. Warren y Sorescu (2017 online), https://doi.org/10.1509/jmr.14.0119, 4865 anuncios de 826 empresas, reacción 5d menor cuanto más innovación previa propia/competidores y tono de noticias anterior más favorable; reacción a anuncio no equivale a toda creación de valor ni rentabilidad ejecutable futura.
- Review of Accounting Studies (2024), https://doi.org/10.1007/s11142-024-09820-0, 30663 comunicados 2001–2016; 17800 empresa-trimestre para predicción de ventas y 28076 empresa-día para reacción. Innovación textual residual respecto a I+D, patentes y otros inputs; +1 desviación estándar asociado a +1.22 pp aproximadamente en ventas siguiente año divididas por activos (NO crecimiento relativo de ventas), t=2.26. Reacción media alrededor de anuncio +0.3% (-1,+1), +0.5% (-10,+10); parte anterior al anuncio; no contar ese retorno en ejecución NEXT_OPEN. Poder predictivo de ventas se debilita con incentivos de gestión a exagerar. Datos Capital IQ/Factiva/CRSP/Compustat no recuperados, no afirmar que replica anuncio textual ni que contiene todos los fracasos. Metaanálisis Product Introduction Events and Stock Returns, https://doi.org/10.1111/jpim.70056, 1089 efectos/71 publicaciones, reacción media ~+0.70%, más elevada si información de tercero independiente; ficha institucional accesible https://research.rug.nl/en/publications/product-introduction-events-and-stock-returns-a-meta-analysis/ ; texto íntegro Wiley 403. No usar CAR alrededor de anuncio como PnL posterior.
- Stoffman, Woeppel y Yavuz (2022), https://www.stoffprof.com/SWY21, encuentran prima de innovadores pequeños con patentes recientes, no grandes, atribuida a riesgo y restricciones financieras, no infrareacción a patentes. Candidato de datos https://github.com/KPSS2017/Technological-Innovation-Resource-Allocation-and-Growth-Extended-Data : patentes 1926–2025, PERMNO, valor derivado de reacción bursátil, citas futuras; valor/citas no son información disponible en fecha anterior a su observación, no usarlas como predictor preanuncio. No acceso a panel de retornos enlazado comprobado.
- Auditoría fuente alternativa https://github.com/Johnbrick123/sp500-data @25b21604fdd167824c32370070232971c0391de0: README afirma 1742 miembros históricos, membresía 1970+, 12285625 filas y 99.990% de 6943082 member-days dentro de 0.5 pp de comparación CRSP (669 diferencias; estadística reportada por autor, no nuestra reproducción); incluye no_trade_days.csv y exit_gaps.csv (ej. SVB/Signature pérdidas post-suspensión). GitHub release data verificada por API: prices.parquet 236109697 bytes sha256 ecd89a1bef45021b4d4bc7a615ea8cba060c5361a35f2b1d47abad16b2a39e1a; members.parquet 513895 bytes sha256 efc4551bc7a7b1f0afa3ce11a4b6d6fd536f746fb381d34fa0a91840b0754533; membership_intervals.parquet 36155 bytes sha256 83141f0c7d9eb69793db60694432426ea94eaa8c92e7e50c741bb5f605c48d54; exit_gaps.csv 691 bytes sha256 7fd978df63316793d0b9c7497ba13aa48789f71c02b2db919e884fb0f215364a; assets actualizados 25 noviembre, tag mutable. No se han descargado bytes ni verificado hashes localmente; fetch del CSV release 404, conector no admite binarios parquet. README mejorado contradice ejemplo backtest_example.py todavía con aviso de survivorship y r_next.fillna(0), ejecución SAME_CLOSE. No reutilizar ejemplo ni inferir que datos actuales necesariamente tienen cobertura antigua; auditar cada outcome terminal. fetch_crsp.py identifica origen en copia Kaggle CRSP etiquetada MIT por tercero; falta licencia de repo (API license:null) y permisos originales de redistribución CRSP/Tiingo/otros no verificados. NO adoptar ni copiar dataset hasta aclarar derechos; acceso público no equivale a licencia. S&P500 PIT tampoco cubre small caps ni todas bajas fuera del índice. No se han ejecutado scripts externos.
- Veredicto INNOVATION_DISCLOSURE_EXTERNAL_SIGNAL / POST_PUBLICATION_EDGE_UNVERIFIED / HISTORICAL_SOURCE_CANDIDATE_NOT_APPROVED / NO_PROMOTION. El cuello de botella es datos y no otro indicador: antes de nuevos microdiagnósticos, resolver fuente con uso legítimo, identificadores permanentes, precios ajustados coherentes, retornos de baja/liquidación, membresía histórica, y corpus de anuncios fechado. Protocolo conceptual sin abrir outcomes: anuncio/catalizador material verificable (lanzamiento comercial, contrato, aprobación independiente, revisión de guía), no conteo de lenguaje promocional aislado; comparar con pares sector/tamaño/valoración y calendario, NEXT_OPEN sólo si operable, horizontes 1/3 años, duplicaciones, cola negativa y rentabilidad neta; ausencia de anuncio no igual a ausencia de cobertura. No congelar thresholds hasta resolver disponibilidad y protocolo. Mantener LEGACY, no nuevos jobs/pantallas/órdenes; sin replay largo ni intervención requerida del usuario.


### 2026-11-25 — Grandes ganadoras: cobertura efectiva de WIKI y vías de acceso a universo con bajas

- HEAD entrada 99514bde0182d0843972644ea538530f64603686; leídos PROJECT_STATE y roadmap. Auditoría de fuentes, no backtest ni validación REAL. El EODHD gratuito ya bloqueó Fundamentals/PIT HTTP 403 el 29 septiembre, clave privada en backend; no repetir esa prueba ni pedir secretos. Reutilizar HISTORICAL_INSTRUMENT_MASTER_V1 y gate común si se acredita fuente, no crear motor/master paralelo.
- Nasdaq Data Link WIKI https://data.nasdaq.com/databases/WIKIP describe precios, dividendos y splits de ~3000 emisores publicados en dominio público (texto indexado del proveedor; página directa sólo JS); discontinuado abril 2018, último dato típico marzo 27. Documentación secundaria https://ml4trading.io/docs/data/providers/wiki_prices/ indica 3199/3200 acciones. No afirmar acceso actual al bulk/API ni descargar redistribuciones de origen incierto.
- Auditoría externa concreta https://github.com/OleksanderSS/market-data-audit/blob/8875585f21086b3c00daf960db7ef0b5690f909b/audits/case-03-ml4t-data-claims.md, blob fbdded86f4f3e451c8ac14cd074052a490afc731, leída completa. Cobertura WIKI de bajas enero 2013–febrero 2018: 520/1649=31.53%; de vivas marzo 2018 listadas hasta 2017: 2128/5738=37.09%; ratio de coberturas 0.850, diferencia -5.56 pp, 1129 bajas no cubiertas. Autor declara PASS según umbral propio 0.80 y 98.8% de cobertura miembros SP500 febrero 2018. No adoptamos su umbral ni concluimos ausencia de sesgo; matching ticker subestima vivas renombradas y sesga ratio al alza, denominadores diferentes. No hemos reproducido auditoría ni accedido a listings privados. WIKI podría apoyar diagnóstico acotado de grandes capitalizaciones con membresía PIT independiente y auditoría terminal, no certificar universo amplio ni holdout sólo por incluir bajas.
- Mismo auditor reporta en otra prueba que 347/377 hechos de ingresos procedían de filing distinto del que daba fecha a fila; 7/270 comparables difieren (2.6%), 11 no resueltos. Autor del libro confirmó y corrigió según auditor (issue https://github.com/stefan-jansen/machine-learning-for-trading/issues/1158 y PR https://github.com/stefan-jansen/machine-learning-for-trading/pull/1161). No extrapolar tasas a Trading ni afirmar lectura de PR. Refuerza necesidad de fecha de aceptación por accession/fact, no usar Frames más reciente como histórico as-reported; NEXT_OPEN conservador.
- Alternativas documentales: SimFin https://www.simfin.com/en/prices/ free 5 años delayed, no comprobada completitud de bajas ni derechos de integración; EODHD https://eodhd.com/help/plans free 1 año EOD limitado, no Fundamentals; Norgate https://norgatedata.com/freetrial.php prueba Platinum limitada 2 años, insuficiente horizonte 3 años con warmup; FinzData https://finzdata.com/pricing y https://finzdata.com/historical-stock-data declara >16000 US 2000+, >8500 bajas, gratis últimos 12 meses, histórico de pago, uso personal de Free/Look-back, no verificadas series ni terminales. No contratar ni sugerir que el usuario debe pagar antes de pruebas de acceso y calidad. OSAP y tidy-finance/factor-library publican señales/carteras agregadas, no retornos individuales futuros CRSP; no sustituyen muestra para multibaggers.
- Fuente primaria de resultados de vida bursátil Bessembinder 2026 https://wpcarey.asu.edu/department-finance/faculty-research/do-stocks-outperform-treasury-bills y https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6438198 (texto del paper en https://jmc877.github.io/Corporate-Finance/Bessimender%2026%2026.pdf, screenshot intentado cache miss). CRSP 29754 acciones comunes 1926–2025 incluyendo retornos terminales CRSP; mediana vida 6.8 años, 48.22% retorno positivo, 41.17% supera letras y 27.60% supera mercado en meses comparables; mediana de retorno vital -6.87%, media +30621%, horizontes heterogéneos, no comparar con piloto 756d. Tabla 2: 18/30 mayores retornos anualizados entre acciones con >=20 años de datos habían dejado de cotizar a fin 2025 (60%), no necesariamente fracaso. Tabla 3: 62348 observaciones acción-década, media 112.38%, mediana 11.56%, 35.62% supera mercado; última década 2016–25 media 71.20%, mediana 1.44%, 24.34% supera mercado. Las observaciones incluyen cotizaciones parciales dentro de década, no horizonte uniforme de diez años. Distribución sesgada y desaparición por éxito/compra o por fracaso: no imputar -100% universal ni 0% universal. ASU ofrece hoja por acción/empresa, no se recuperó contenido binario (DNS del entorno bloqueado, no hay acceso a bytes). No usar rankings ex post como universo de selección.
- Decisión: no consumir más muestras pequeñas por disponibilidad ni declarar nueva señal. Próximo paso ejecutable cuando exista fuente: preflight de cobertura por año/tamaño y estado de baja, identidad y corporate actions, calendario y cobertura de observación, cotejo precios y retornos terminales, licencia y snapshot hash; separar pérdida definitiva/compra en efectivo/canje/suspensión/censura, cotización pre-señal y ejecución NEXT_OPEN; denominadores sin completar ausencias por cero. Usar fuente oficial SEC para announcements/accepted y normalizar con master existente; si no se acredita fuente de precios, permanecer BLOCKED y usar sólo evidencia externa. Veredicto WIKI_PARTIAL_COVERAGE / HISTORICAL_OUTCOME_DATA_UNRESOLVED / NO_FRESH_TEST / NO_PROMOTION. No código, jobs, pantallas, órdenes ni LEGACY modificados.


### 2026-11-25 — Grandes ganadoras: predicción de extremos y esperanza económica

- HEAD entrada abcfc00a1c5c6e277fbc60e80eb6c1dcce17e784; leídos PROJECT_STATE y roadmap. Contraste documental adicional, no backtest propio, nuevos outcomes ni validación REAL. Prioridad: no confundir recall de ganadoras con precisión ni rentabilidad esperada.
- Conrad, Kapadia y Xing (2014), Death and jackpot, JFE 113:455–475, https://www.sciencedirect.com/science/article/pii/S0304405X14000609 ; texto publicado https://en.cafr.cn/Contents/images/Research/20161014104038.pdf. Modelo logit con 8 variables (retorno 12m, volatilidad y asimetría diaria 3m, turnover detrended, tamaño, edad, tangibilidad, crecimiento ventas), contabilidad lag 6m, winsorization predictores 5/95; estimación expansiva anual con >=20 años, predicciones 1972–2009. Evento principal log return >1 durante próximos 12m, equivalente a retorno simple >171.8%, NO mera duplicación. Apéndice A: para bajas antes de 12m usa meses disponibles y ajuste por delisting returns CRSP; no se verifica cobertura de terminales faltantes. Complete-case en predictores; no universo PIT exhaustivo.
- Sección 3.5: autores reportan accuracy ratio 77.41% (no porcentaje de aciertos); 70% de eventos jackpot realizados aparecen en top decil predicho, volatilidad sola 23.88%, referencia teórica selección aleatoria uniforme 10%. No inferir precisión, ni trasladar recall a 3 años. Tabla 4, carteras ponderadas capitalización, omiten un mes entre formación y medición, exceso mensual sobre libre de riesgo por decil ascendente jackpot: .44/.52/.54/.61/.53/.56/.45/.24/.03/-.62%; diferencia extremos 1.06 pp/mes t=2.63; alpha Carhart +.04 a -1.06%, spread 1.10 pp t=4.85. Exceso bruto decil superior t=-1.29, no afirmar significativamente inferior a cash por sí solo. Tabla 10 panel C, evento alternativo retorno simple >=100%: alpha Carhart decil mayor -1.02% mensual t=-4.45 vs menor +.05%; spread 1.07 t=4.40. Screenshots tablas 3/4 fallan cache miss, números verificados en texto. No recomendar short ni asumir resultados netos; retornos mensuales de carteras no equivalen a buy-and-hold 12m de cada señal. La señal de cola positiva tiene valor informativo sin política económica rentable demostrada.
- Jang y Kang (2019) https://www.sciencedirect.com/science/article/pii/S0304405X18302812 ; modelo conjunto de extremos negativos/positivos y estado intermedio, efecto de crash absorbe jackpot según versión https://apjfs.org/file/download/6439?view=1. Jang (2017) Corea https://ideas.repec.org/a/eee/pacfin/v46y2017ipap141-157.html no encuentra relación negativa de jackpot con retorno, sí crash. China https://www.sciencedirect.com/science/article/pii/S1057521921001204 reporta signo positivo jackpot, negativo crash. Sólo evidencia documental de abstracts, no cifras extrapoladas. Evitar generalizar universalmente; no calibrar nuevos coeficientes.
- Auditoría de acceso: autores Chen/Pelger/Zhu (Management Science 2024) enlazan datos individuales https://mpelger.people.stanford.edu/data-and-code -> https://drive.google.com/drive/folders/1TrYzMUA_xLID5-gXOy_as8sH2ahLwz-l?usp=sharing ; carpeta accesible como página pero no se recuperaron bytes/listado verificable; sample.csv Stanford devuelve 400. Versión 2019 https://economics.yale.edu/sites/default/files/deep_learning_in_asset_pricing.pdf p24 (screenshot verificado): 1967–2016, 46 características, ~31k CRSP -> ~10k con todas características, retorno mensual en exceso de T-bill, ranks transversales; cobertura terminal y licencia no comprobadas. No usar missing como cero ni concatenar retornos en exceso para calcular multibaggers sin reconstruir retorno total. OpenSourceAP oficial https://www.openassetpricing.com/data/ confirma 28 oct 2026 release 2.1.0, mayoría hasta dic2025, HF parquet, no cuenta; HF acceso cache miss, no afirmar series individuales de retorno disponibles. JKP https://jkpfactors.com/data y https://github.com/bkelly-lab/jkp-data confirma stock-level WRDS y restricciones vendor. No descargar copias no autorizadas ni crear suscripción. No panel aprobado.
- Siguiente protocolo conceptual: estimar por separado P(R>=+100% a 36m), P(R<=-50% a 36m), pérdida definitiva y magnitudes condicionales (resto incluye resultados normales); esperanza E[R] = suma p_j E[R|j], grupos exhaustivos y disjuntos. Comparar recall/precision/lift/calibración, pérdidas, rentabilidad media/mediana, benchmark y capital ocupado, sin fijar umbrales de promoción ni fitting con datos consumidos. Los umbrales +100/-50 son etiquetas descriptivas, no stops/órdenes. Forward Risk V8 informa downside potencial en otra escala temporal, no reutilizar como interruptor diario ni igualar su probabilidad a pérdidas a 36m. Antes de fitting resolver datos terminales y preregistrar ventanas/controles; sin nuevo módulo/engine/job, LEGACY intacto. Veredicto JACKPOT_PREDICTABILITY_EXTERNAL / ECONOMIC_POLICY_NOT_SUPPORTED_BY_RECALL / DATA_ACCESS_BLOCKED / NO_PROMOTION.


### 2026-11-25 — Grandes ganadoras: sensibilidad a bajas omitidas y contrato de evidencia terminal

- HEAD entrada 62becb4042c263fa5e60983bf054f3117f960b50; leídos PROJECT_STATE y roadmap. Diagnóstico cuantitativo de sensibilidad sobre agregados ya consumidos, no nuevos datos individuales ni fitting, no backtest REAL ni estimación de cuántas bajas faltan. No modificar regla ni umbrales. Fuentes secundarias previas conservan STATIC_REFERENCE.
- Prueba de tipping point: grupo A mayor drawdown previo n=58 media retorno bruto 84.716% y 22 duplicaciones, grupo B menor drawdown n=58 media 54.821% y 8 duplicaciones, 29 bloques completos de cuatro emisores. Escenario unilateral adverso: añadir m observaciones hipotéticas sólo a A con retorno simple L, conservar observaciones y B intactos. Media A(m)=(58*84.716+m*L)/(58+m); mínimo m entero con A(m)<=54.821 es ceil[58*(84.716-54.821)/(54.821-L)]. Cálculo JS ejecutado: L=-100/-75/-50%, m=12/14/17; proporción hipotética de ampliado A=17.143/19.444/22.667%. Para L=-100%, m=0/2/5/10/12 da A=84.716/78.559/70.056/57.552/53.0504%, tasa duplicación 37.931/36.667/34.921/32.353/31.429%. Se rompería emparejamiento original; NO interpretarlo como reconstrucción PIT, frecuencia de quiebra observada, estimación estadística de sesgo ni simulación de cartera. Si ambos grupos incorporan igual número y mismo retorno, diferencia se reduce por factor n/(n+m) sin invertir signo. Si sólo A recibe 12 pérdidas totales, aún conserva mayor tasa duplicación (31.43% vs 13.79%) pero menor retorno medio: recall/tasa de duplicación y economía distintos.
- Panel reducido previo con fundamentales n=16 por brazo, A 141.6799%, B 85.4751%, 9 vs 7 duplicaciones: m=5/6/7 para L=-100/-75/-50%; A con 5 pérdidas totales pasa a 84.1371% y 9/21 duplicaciones (42.857% vs 43.75%). Submuestra solapada, no réplica. Ninguna imputación realizada en registros reales. No estimar esperanza real a partir de estos escenarios.
- Fuente French Data Library https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/data_library.html y https://mba.tuck.dartmouth.edu/pages/faculty/ken.french/Data_Library/tw_5_ports_me_VAR.html ofrece 25 portfolios size x variance (60 sesiones, min20) mensuales desde julio 1963, y B/M x operating profitability; son series agregadas, no eventos individuales. Intentos directos de ZIP oficiales 25_Portfolios_ME_VAR_5x5_CSV.zip y 25_Portfolios_BEME_OP_5x5_CSV.zip por web fallan (contenido comprimido) y descarga container del primero falla; no se ha ejecutado contraste de carteras. WRDS demo documenta campos de identidad permanente, retorno, delisting reason, return/payment, successor/acquirer https://wrds-www.wharton.upenn.edu/demo/crsp/form/ ; acceso a consulta de datos no verificado. CRSP CIZ puede incluir retorno terminal ya en MthRet: documentación tidyfinance https://python.tidy-finance.org/reference/download_wrds.download_data_wrds_crsp.html y JKP https://github.com/bkelly-lab/jkp-data/blob/main/documentation/documentation.tex reportan distinción frente a FIZ y corrección de doble cómputo. No combinar DLRET con retorno ya ajustado; verificar versión y flags de fuente.
- Auditoría código actual: src/investment/decision/historicalInstrumentMaster.ts blob d2c9a6c485252412b66b59cbafc3db6e971fb6b8 (EUR, listing/delisting/aliases/authority) y causalUniverseBacktestEngine.ts blob efaca1abe42bc89c90ea1cb34490f1616ee1c8e7, líneas 248–309. El modo PIT ya falla si faltan barras de posición held, catálogo/dataset en COMPLETE, identidad/ejecución, no inventa liquidación. No representa todavía cobro de liquidación, canje, suspensión o terminal como evento económico (comentario explícito). Master EUR no debe poblarse con universo USD del piloto ni declarar cobertura productiva. No hay defecto probado que justifique nueva implementación; conservar fail-closed. Antes de datos, contrato de outcome: horizonte común, secuencia de retornos completa o evento terminal documentado, distinguir pérdida total confirmada, adquisición efectivo/canje, suspensión, falta de cobertura y censura por horizonte; no sustituir retorno faltante por -100% ni 0%, reportar sensibilidad separada; reinversión/cash tras cobro explícito y benchmark comparable en futura política. Etiquetas de señal no son órdenes. No modificar master, replay, LEGACY, pantallas/jobs ni lanzar Actions.
- Veredicto SURVIVORSHIP_TIPPING_POINT_QUANTIFIED / FRESH_OUTCOMES_ACCESS_BLOCKED / EXISTING_PIT_FAIL_CLOSED / NO_PROMOTION. No solicitar secreto ni suscripción. Próximo paso con datos individuales autorizados y accesibles: auditar antes de outcomes (cobertura, identidad, terminales, disponibilidad causal y licencia) y congelar universo/ventanas y comparación conjunta de extremos vs retorno esperado. No continuar retune del panel anterior ni declarar avance predictivo por sensibilidad.


### 2026-11-25 — Grandes ganadoras: contraste conjunto de colas y cierre del bloqueo de datos

- HEAD entrada e87f18f79dfb089a928bed23dd9eb25cb5db9d5c; leídos PROJECT_STATE y roadmap. Se amplía evidencia externa sin ejecutar nuevo backtest, fitting, ni abrir outcomes propios. Se preserva el diagnóstico previo de sensibilidad a bajas omitidas: 12 pérdidas hipotéticas totales añadidas únicamente al brazo de mayor drawdown bastarían para invertir la ventaja económica, manteniendo mayor tasa de duplicación; no es una estimación de frecuencia real de bajas.
- Jang y Kang, versión de trabajo de Probability of price crashes (publicación JFE 2019 https://www.sciencedirect.com/science/article/pii/S0304405X18302812), https://apjfs.org/file/download/6439?view=1 tablas 1–3,9–10. Modelo logit generalizado de retornos log a 12m superiores a +0.7 o inferiores a -0.7 (simple +101.375%/-50.341%). Predicciones OOS 1972–2015; variables RET12, volatilidad/asimetría 6m, tamaño, turnover, edad, tangibilidad, ventas. Tabla 9 C, doble ordenación primero riesgo caída y después potencial jackpot, alfa tres factores mensual porcentual ponderado por valor con skip de un mes; matriz filas bajo->alto CRASHP y columnas bajo->alto JACKPOTP: [.08,.09,-.06,.04,.01]; [.04,.02,.11,.14,.19]; [.09,.09,.06,.07,.32]; [-.03,.09,.05,.06,.19]; [-.33,-.44,-.57,-.62,-.50]. Cálculo JS de medias aritméticas descriptivas de cinco celdas por fila: 0.032/0.100/0.126/0.072/-0.492. No son alfas de nuevas carteras replicadas ni disponemos de covarianzas para inferencia. En cada quintil jackpot, diferencia riesgo alto-bajo significativa (t entre -2.03 y -3.03). Diferencias jackpot alto-bajo dentro de cada fila no significativas (abs(t)<=1.55). Tabla 9 A jackpot spread -0.48 pp/mes t=-2.62; tras controlar riesgo caída B +0.07 pp t=.77. Tabla 3 predicciones medias winsorizadas de crash/jackpot en decil menor crash 0.6%/1.0%, mayor 18.2%/8.0%, no tasas realizadas. Tabla 2 media bruta mensual EW decil seguro 1.13%, mayor riesgo .40%, spread -.73 pp t=-2.36; VW .99%/.36%, spread -.64 pp t=-1.68. Screenshot tabla 9 intentado, cache miss; cifras verificadas por texto de versión de trabajo, no atribuir automáticamente al texto final. Evidencia China Fan et al. 2021 https://www.sciencedirect.com/science/article/pii/S1057521921001204 encuentra signos opuestos para jackpot y crash; heterogeneidad, no universalizar ausencia de prima jackpot.
- Restricción arquitectura: auditoría previa V8/R2 establece contexto común por fecha copiado a diez activos, no discriminación transversal directa. No tratar V8 como probabilidad asset-specific a 36m. Candidato conceptual: baseline de frecuencia histórica de extremos por cohorte/fecha, modelo multinomial simple a 12m/36m con etiquetas disjuntas, comparación risk-only vs upside-only vs joint, evaluación de calibración/recall/precision y magnitudes económicas condicionales; entrenar sólo con etiquetas completamente maduras, separar temporalmente ventanas con embargo adecuado, tratar bajas terminales sin imputar silenciosamente. Sin fijar coeficientes, fechas de holdout ni ranking productivo mientras datos no disponibles. No elegir celdas de tabla como thresholds.
- HF hub_repo_details verificado: OpenSourceAP/CrossSection declara CC-BY-4.0 y señales individuales/carpetas de retornos de cartera, tidy-finance/factor-library CC0 con retornos long-short agregados; endpoint web HF API y página no accesibles, no bytes/series individuales de retorno terminal obtenidos. No asumir que licencia de señales autoriza redistribución de CRSP subyacente. No HF jobs, suscripción ni replay remoto.
- Veredicto JOINT_TAIL_EXTERNAL_EVIDENCE / DOWNSIDE_INCREMENTAL_HYPOTHESIS / FRESH_TEST_BLOCKED. No seguir encadenando microdiagnósticos consumidos ni revisiones bibliográficas como sustituto de validación; siguiente acción material depende de disponer de panel individual autorizado con retornos/terminales, o de preflight local de fuente ya disponible. No se cambia LEGACY, motor, jobs, pantallas, órdenes. No se declara promoción.


### 2026-11-25 — Grandes ganadoras: preflight realista de acceso histórico Alpaca

- HEAD entrada 0fc227529cfcfcdb8d729350e118c9ec8abab94c; leído PROJECT_STATE. Auditados scripts/phase8HistoricalInstrumentMasterEodhdInventoryLive.ts (sólo inventario EUR, no certifica fechas, identidades ni pagos terminales), scripts/eodhdSmoke.ts (smoke mercado reciente), y validation-runs/diagnostics/pead-earnings-source-audit-v1-eodhd-blocked-2026-09-29.json (HTTP403 EOD-only; no repetir fundamentals). No se ha podido ejecutar backend local del usuario desde chat.
- Nueva vía Alpaca Basic: https://docs.alpaca.markets/us/v1.1/docs/about-market-data-api y https://docs.alpaca.markets/us/docs/market-data-faq confirman plan gratuito paper/live, histórico US desde 2016, 200 llamadas/min, SIP histórico con end anterior a últimos 15 min (IEX en tiempo real). https://docs.alpaca.markets/us/reference/stockbars y https://docs.alpaca.markets/us/reference/corporateactions-1 documentan asof, ajustes, cash/stock merger, worthless_removal, name_change, dividendos, splits, entre otros. Corporate actions ordenados por process_date, retrasos sin garantía; no inferir disponibilidad causal de anuncio. Cobertura completa de bajas, continuidad de identificadores, historial de eventos terminales, derechos de uso/redistribución y acceso real NO comprobados. Sólo considerar uso personal autorizado; no publicar datos ni contratar plan. No se encontró conector específico.
- Añadido exclusivamente script puntual read-only scripts/multibaggerAlpacaSourcePreflight.mjs (commit d2e8393e25f2c186f3083ebc28f091123fc51bab, blob 814e451b72605dc1a091e74b782d47e8fe7af8f4). No se registra job ni añade interfaz o proveedor productivo. GET solamente a data.alpaca.markets; credenciales APCA_API_KEY_ID/APCA_API_SECRET_KEY en entorno local, nunca chat/repo/log; 5 casos conocidos de control técnico AAPL, TWTR, SIVB, BBBY, META, dos llamadas por caso, barras SIP raw con asof y eventos corporate actions; no descarga masiva, no exporta precios ni interpreta importes. Comprueba forma de respuesta, OHLC, duplicados, paginación y estado HTTP; incluso si todo responde, sourceApproved/terminalPaymentsVerified/universeCoverageVerified=false. Estos casos son test de fuente, no holdout ni muestra económica. No autorizar uso de corporate_actions sin reconciliar identidad/importe/fechas con fuentes primarias.
- Verificación local: node --check y --self-test sobre copia local blob 814e451b72605dc1a091e74b782d47e8fe7af8f4 PASS; ejecución sin credenciales devuelve BLOCKED_CREDENTIALS y exit 2. Blob coincide con main. No llamada autenticada ejecutada. Para seguir: cuenta paper gratuita si usuario decide, configurar ambas variables sólo en entorno backend local, ejecutar node scripts/multibaggerAlpacaSourcePreflight.mjs; compartir únicamente JSON agregado. Después auditar pagos/canjes/OTC y cobertura histórica, y sólo tras aprobar fuente congelar protocolo de colas/retorno esperado. No se requieren fondos ni operaciones reales para esta comprobación.
- Veredicto ALPACA_CANDIDATE / LOCAL_PREFLIGHT_READY / BLOCKED_CREDENTIALS / NO_FRESH_TEST / NO_PROMOTION. LEGACY, motor, gates, replay, pantallas y jobs intactos; no Actions ni replay largo. No volver a estudios bibliográficos sin resolver bloqueo.


### 2026-11-25 — Grandes ganadoras: prioridad a fuentes existentes, Alpaca aplazado

- HEAD entrada 857758fdecb4c1dca5ab5aaecb2a3614eca850c0; leído PROJECT_STATE y verificado validation-runs/diagnostics/pead-earnings-source-audit-v1-result.json. Usuario rechaza añadir cuentas para pruebas sin utilidad demostrada. No pedir alta Alpaca ni otras credenciales; script puntual queda inactivo, no integrar ni ejecutar. El acceso adicional no es prerrequisito para diagnóstico exploratorio.
- Reutilizar el precedente YAHOO_STATIC_DUAL_PIT_R1: fja05680/sp500@a2430f2af0c79ddf0748e91de11bdeb1616ab5a7 sp500_ticker_start_end.csv blob 3ed3b0e8d9e6e63730c153ee1f13ddaf6ed281bb y lawcal/sp500-components-history@2e59b86998a119d68e377f9f98aa7a816cfc7d5b data/components_history.csv blob 6a865618173f322ecda9a569bc6bd48edcfaf996. El audit de PEAD 2024-01-15 a 2024-03-15 verificó intersección 463 eventos y 461 causalmente utilizables bajo contrato STATIC_REFERENCE; no acredita cobertura completa del universo, precios ni terminales ni consenso PIT certificado; R1 luego superseded para PEAD. Recuperar fuentes y verificar su cobertura para las fechas de nueva pregunta antes de outcomes; no reutilizar outcomes consumidos como holdout.
- Próximo trabajo: preflight de intersección histórica amplia por fecha, Yahoo histórico mediante acceso ya existente, SEC as-reported para fundamentales; EODHD únicamente en alcance EOD ya permitido, no repetir HTTP403 Fundamentals. Reportar cobertura de cada fuente, discrepancias, bajas, faltantes y censura explícitamente, no seleccionar supervivientes por tener precios posteriores. Diagnóstico parcial permitido si se conserva denominador y se cuantifica sensibilidad; bloquear conclusiones/promoción si faltantes impiden interpretación. No exigir datos perfectos para explorar ni prometer validación completa. No nuevas cuentas, secretos, suscripciones, pantallas o motores. LEGACY intacto. No nuevo backtest ejecutado. ALPACA_DEFERRED / REUSE_EXISTING_SOURCES_FIRST.


### 2026-11-25 — Grandes ganadoras: ampliación transversal por doble membresía histórica, sin nuevas cuentas

- HEAD entrada 18693caad62e84aa70a47216e8a09c89cfb3277a; leído PROJECT_STATE. Recuperados ambos CSV de membresía previamente pinneados, blobs coincidentes. Corte 2018-12-31: intervalos start<=corte<end (vacío abierto, retirar asterisco de fechas lawcal); exact ticker, sin alias inferido. Fja 505, lawcal 532, intersección 501, sólo Fja 4, sólo lawcal 31 (incluye aparentes renames actuales, no admitir como universo exhaustivo). Excluidos 24 tickers de anteriores cohortes, pool 477. Antes de consultar precios se eligieron 40 por FNV1a32 ascendente de 'MB20181231:'+ticker, desempate ticker. No reemplazar faltantes. Muestra: PSA GM FCX FFIV MGM SLB TSN ALLE SLG SHW CHD BR FIS TPR HCA FTNT CCI PSX NUE GE NI GD AIG DRE COO MTD ULTA CCL KEYS ZTS TIF WY HRL PPG IT ALK AES ABC SBAC VRTX. Nueva sección transversal, fecha/régimen histórico conocido, no holdout blind. Incluye miembros históricos después retirados de índice; no identificar automáticamente retirada con quiebra.
- Precios recuperados en cuatro bloques de 10 desde AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191, data/sp500/constituents/{ticker}/prices_daily.csv, USD y split_and_dividend_adjusted declarados, STATIC_REFERENCE. Primer intento 40 excede límite conector; repetidos mismos nombres, sin sustitución. Fecha señal 2018-12-31 exacta, 252 barras warmup; máximo drawdown close-to-close y volatilidad anualizada (sd muestral de 251 log returns * sqrt252), momentum126 (close[t]/close[t-126]-1). Ejecución open 2019-01-02 y close 2021-12-31 (757 sesiones exigidas). Chequeos de OHLC positivos/orden/procedencia/fechas ascendentes, tolerancia 1e-8; no certificado calendario día por día, ajustes, splits, identidad corporativa o ejecución real. No se exige volumen ya que no es predictor. Sin benchmark, FX, costes, impuestos ni replay de cartera. BR/FTNT/KEYS sin warmup; SLG 558 barras siguientes hasta 2021-03-19, DRE/TIF/ABC 379 hasta 2020-07-02, outcome incompleto, no atribuir causa ni asumir pérdidas de delisting. 37/40 señales, 33/40 outcomes completos. No datos SEC consultados en este contraste.
- Agregación Python sobre outputs redondeados 6 decimales. Definiciones descriptivas: ordenar todas 37 señales (incluidas 4 sin outcome) por magnitud mayor drawdown, volatilidad menor, momentum mayor, y suma de rangos drawdown+volatilidad con igual peso (menor suma mejor, no probabilidad ni modelo entrenado); 18 primeras vs 19 restantes, desempate ticker. No selección por disponibilidad de resultado. Conjunto 33 completos media +84.425%, mediana +74.150%, 11 duplicaciones, 4 pérdidas (1 <=-50%), MAE medio -33.412% (mínimo low vs open entrada, no drawdown de cartera). Por criterio, grupo preferido vs resto: drawdown 15/18 completos de 18/19 seleccionados, media 74.137/92.997%, duplicaciones 3/8, pérdidas 3/1, MAE -50.148/-19.464%; volatilidad 16/17 completos, media 92.130/77.173%, duplicaciones 7/4, pérdidas 0/4, MAE -19.859/-46.167%; ranking combinado 16/17 completos, media 76.158/92.205%, duplicaciones 6/5, pérdidas 3/1, MAE -32.740/-34.044%; momentum 18/15 completos, media 91.092/76.424%, duplicaciones 7/4, pérdidas 1/3, MAE -21.087/-48.201%. Comparaciones no independientes, sector no neutralizado, un solo corte, no inferencia estadística. No elegir ganador ni retune.
- Sensibilidad descriptiva imputando TODOS los outcomes incompletos de cada grupo a -100% o +100% únicamente como escenarios, no datos ni límite superior real: drawdown mayor 45.115/78.448% vs resto 82.840/93.366%; volatilidad menor 70.782/93.004% vs resto 58.523/79.576%; combinado 56.585/78.807% vs resto 71.973/93.026%; momentum 91.092% sin faltantes vs resto 39.282/81.388%. No incluye tres sin features. FCX +328.846%, MTD +204.443%, ZTS +193.874%; CCL -56.688% y MAE -83.209%. Contraejemplo al efecto drawdown anterior: no estable entre muestras; menor volatilidad y momentum informan tradeoff en este corte pero no validación. No generalizar supervivencia.
- Veredicto DUAL_MEMBERSHIP_EXPANDED_DIAGNOSTIC / PRIOR_DRAWDOWN_EDGE_NOT_REPLICATED / DOWNSIDE_PROXY_DESCRIPTIVE / PARTIAL_COVERAGE / CONSUMED / NO_PROMOTION. Próxima prueba antes de outcomes: otra fecha y selección independiente con denominador preservado, comparar estabilidad de señales y fundamental as-reported incremental, no convertir estas observaciones en thresholds. No cuenta Alpaca, no nuevos secretos, motor/pantallas/jobs/LEGACY intactos, ninguna orden ni replay largo. No pedir intervención usuario.


### 2026-11-25 — Grandes ganadoras: segunda sección transversal, 2022–2024

- HEAD entrada 7baf0ea8e1def2acb50a62b6e2e2e9963f935ace; leídos PROJECT_STATE y roadmap. Repetición de criterios del diagnóstico anterior sin reajustes. Corte 2021-12-31, mismo doble PIT estático y parser, Fja 505, lawcal 522, intersección 505, excluir 24 + 40 tickers anteriores (62 presentes), pool 443. Selección previa a consultar precios: 40 primeras por FNV1a32 de 'MB20211231:'+ticker, desempate ticker. CTSH VRSN CHTR PEG ALGN CZR CSX GPN LIN T COF NRG ECL ILMN V ANTM CPRT EMN RTX JPM RMD GNRC LYV HWM JCI ARE GPC LVS PLD LNC HON A EPAM ADM NWSA ACN C EMR D HPE. Nuevo conjunto por ticker, no blind temporal ni independencia estadística garantizada.
- Misma fuente de precios AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191 y comprobaciones OHLC/orden/procedencia, USD STATIC_REFERENCE, 252 barras warmup, NEXT_OPEN 2022-01-03 y cierre 2024-12-31, exigir 753 sesiones posteriores. Mismo drawdown, sd anualizada log returns, momentum126 y suma igual de ranks drawdown/volatilidad; 18 primeros vs 18 restantes entre 36 con señales, incluidos outcomes ausentes, sin sustitución. CZR/GNRC/EPAM sin warmup, ANTM sin barra de señal (histórico acaba 2020-07-02); ILMN último 2024-06-21 (620 barras), LNC 2023-09-15 (428 barras). No inferir baja real ni pérdida. 34/40 outcomes completos.
- Cálculo JS sobre registros redondeados 6 decimales: referencia 34, media +17.3692%, mediana +5.89005%, duplicaciones 2, pérdidas 15, pérdidas <=-50% 2, MAE medio -34.0975%. Grupos preferido/resto (n completo): mayor drawdown 16/18, media +30.4327/+5.7572%, duplicaciones 2/0, pérdidas 6/9, MAE -35.8485/-32.5411%; menor volatilidad 18/16, media +5.6527/+30.5503%, duplicaciones 0/2, pérdidas 9/6, MAE -33.1117/-35.2065%; momentum mayor 17/17, media -0.9545/+35.6929%, duplicaciones 0/2, pérdidas 10/5, MAE -35.6429/-32.5521%; combinado 17/17, media +3.0109/+31.7275%, duplicaciones 0/2, pérdidas 9/6, MAE -33.3165/-34.8785%. Cada brazo tiene una pérdida final <=-50%. Mayores ganadoras HWM +245.0864%, NRG +130.7334%; pérdidas graves ALGN -68.2295%, ARE -50.7084%. Ambas ganadoras en mitad de mayor drawdown, mayor volatilidad y menor momentum; no convertir hallazgo ex post en filtro.
- Sensibilidad escenarios imputando ambos faltantes a -100% o +100% (no datos ni límite superior real): drawdown preferido +15.9402/+38.1624% vs resto +5.7572%; menor vol +5.6527% vs +16.0447/+38.2669%; momentum -6.4570/+4.6541% vs +28.1544/+39.2655%; combinado -2.7119/+8.3992% vs +24.4093/+35.5204%. No incluyen cuatro sin señal. Dirección comparativa no cambia en estos escenarios. Sin benchmark, neutralización sectorial, FX, impuestos, costes, calendario auditado día a día, identidad/terminales certificados ni fundamentos; un solo corte por régimen. Las dos ventanas 2019–2021 y 2022–2024 muestran inversión del signo para drawdown, volatilidad y momentum; combinación no aporta ventaja en ninguna. No inferir qué régimen era predecible ni seleccionar selector de régimen retrospectivo. 80 tickers seleccionados en total, 67 outcomes completos, ambos cortes consumidos para promoción.
- Veredicto CROSS_SECTION_REPLICATION_MIXED / PRICE_ONLY_NOT_STABLE / NO_PROMOTION. Próxima pregunta distinta: extraer fundamentales publicados antes de las fechas de señal para ambas cohortes ya consumidas (diagnóstico de información incremental, sin ajustar regla), comparar crecimiento ventas, rentabilidad operativa, leverage/financiación; controlar sector si cobertura suficiente y explicitar missing. Separar upside, downside y riesgo de pagar expectativas excesivas. No repetir cortes hasta conseguir resultado deseado. No nuevas cuentas, módulos, jobs, órdenes, replay largo ni cambios de LEGACY. No intervención usuario.


### 2026-11-25 — Grandes ganadoras: fundamentales previos, cobertura y contraste de extremos

- HEAD entrada 9edf6ec9b3cd16077007b0327d1229ae170a8f31; leído PROJECT_STATE. Se preservan las 80 selecciones de 2018/2021, 67 outcomes completos previos, consumidos. No abrir nuevo holdout ni ajustar política. Tree de daggerok/fundamentals@e775590c0daef2be0c1a7115a2a3fea8b358a5a7: 269 ficheros, sólo 16/80 coinciden: FCX FFIV NUE GE VRSN CHTR LIN T COF V CPRT RTX JPM PLD C D. HWM 404. Los 64 restantes no se sustituyen ni interpretan como falta de fundamentales. Consulta directa SEC CompanyFacts CIK0000004281 por web no accesible. Fuentes alternativas yhahn/databook-companies (snapshot miembros 2026, resumen anual no vintage original) y whitenoise1/RFundamentals (árbol no contiene raw companyfacts) no adoptadas. Sin nueva cuenta, claves, suscripciones.
- Extracción de los 16 JSON con CIK cotejado contra lawcal previamente pinneado; 16 identidades coinciden. Anchor Assets más reciente publicado estrictamente antes del corte 31 dic, 10-Q/10-K, año accession igual a filed, end->filed 0–120d, end a corte <=150d, primera publicación por end/filed/accn. Mismo accession/fecha/form para todos hechos; revenue por tags RevenueFromContractWithCustomerExcludingAssessedTax/Revenues/SalesRevenueNet sólo pares positivos unívocos, si varios discrepan N/D; OI OperatingIncomeLoss; duración 75–105d 10-Q, 350–380d 10-K, prior end 350–380d; CFO periodo acumulado más largo 75–380d y comparable anterior ±10d duración; Liabilities/Assets NO deuda financiera; CFO delta dividido por activos no FCF. No ajustar por cambios perímetro/M&A, no Accepted auditado individualmente; STATIC_REFERENCE. FFIV y V anual, otros trimestral, CFO acumulado de distinta duración; no comparar como métrica homogénea.
- Resultados por ticker [crecimiento ventas %, margen operativo %, cambio margen pp, pasivo/activo %, cambio CFO/activo pp, retorno previo 3y %], N/D explícito:
  FCX [ND,ND,ND,64.359,2.419,328.846]; FFIV [3.415,27.339,.356,ND,.798,54.694]; NUE [ND,ND,ND,43.359,6.318,144.443]; GE [-3.552,ND,ND,84.529,-1.067,66.650]; VRSN [5.148,66.211,1.202,178.116,3.634,-18.042]; CHTR [9.195,22.265,4.224,ND,1.123,-46.671]; LIN [11.860,16.849,2.714,45.675,1.778,25.935]; T [-5.711,17.807,3.324,ND,-.429,48.147]; COF [ND,ND,ND,85.062,-1.040,29.608]; V [10.341,65.563,1.107,54.655,5.775,48.682]; CPRT [ND,ND,ND,22.872,1.098,51.325]; RTX [9.941,8.283,5.341,54.042,ND,44.509]; JPM [ND,ND,ND,92.281,1.194,63.098]; PLD [9.261,64.719,13.322,35.532,-.094,-31.678]; C [-.855,ND,ND,91.464,3.448,29.868]; D [ND,ND,ND,72.715,-1.278,-21.324].
- Cobertura 10/16 crecimiento, 8/16 márgenes comparables, 13/16 pasivo/activo, 15/16 CFO; ocho mejoras de margen, tres retornos negativos (VRSN/CHTR/PLD). Excluyendo sectores financieros e inmobiliarios completos por no comparabilidad de CFO/pasivo, comparación descriptiva CFO delta positivo vs negativo: 2018 n3 vs1 media retorno +175.994% vs +66.650%; 2021 n4 vs2 +3.137% vs +13.412%. El signo de diferencia se invierte, minúscula muestra y cobertura no aleatoria. No estimar ventaja ni inferencia.
- Recuperación manual de 4 casos extremos previamente identificados (no muestra ciega) que faltaban en mirror, comunicados originales Q3 2021: HWM 4 nov 2021 https://www.howmet.com/financial-release/2021-11-04/howmet-aerospace-delivers-third-quarter-2021-sequential-revenue-growth-raises-adjusted-eps-guidance%C2%B9/ y SEC 10-Q https://www.sec.gov/Archives/edgar/data/4281/000000428121000073/hwm-20210930.htm, ventas 1283/1134 M, OI 205/73 M, crecimiento +13.14%, OI +180.82%, margen 6.44->15.98%; alza posterior 245.09%. ALGN 27 oct https://www.sec.gov/Archives/edgar/data/1097149/000109714921000064/algn_q3earningspressrelease.htm, ventas 1015906/734144 miles, OI 261160/177069 miles, crecimiento +38.38%, OI +47.49%, margen 24.12->25.71%; posterior -68.23%. NRG 4 nov https://www.sec.gov/Archives/edgar/data/1013871/000101387121000020/nrgq32021ex991.htm, ventas 6609/2809 M (+135.28%), EBITDA ajustado 767/752 (+1.99%), beneficio neto 1618/249 M influido por adquisición Direct Energy y valoración derivados, FCF antes de inversiones de crecimiento 395/625 M (-36.8%); posterior +130.73%. ARE 25 oct https://www.prnewswire.com/news-releases/alexandria-real-estate-equities-inc-at-the-vanguard-of-the-life-science-industry-providing-high-quality-officelaboratory-space-to-meet-historic-high-demand-reports-3q21-and-ytd-3q21-net-income-per-share--diluted-of-0-67-and-3-38-respectively-301407856.html (comunicado emisor; tabla SEC https://www.sec.gov/Archives/edgar/data/1035443/000103544321000244/R3.htm), ventas 547759/545042 miles (+0.50%), FFO ajustado por acción 1.95/1.83 (+6.56%), ocupación prevista baja de 94.3–94.9 a 93.3–93.9%, posterior -50.71%. No equiparar EBITDA/FFO con OI, ni crecimiento por compra con orgánico. No atribuir causalmente retorno a valoración sin medirla. Cuatro casos no se mezclan con comparaciones del mirror.
- Veredicto FUNDAMENTAL_COVERAGE_16_OF_80 / FOUR_PRIMARY_CASES / GROWTH_ALONE_INSUFFICIENT / NO_VALIDATED_INCREMENT / NO_PROMOTION. Siguiente paso material: recuperar de forma homogénea estados originales SEC para denominador completo, con identidad y fecha causal, usando acceso existente de backend; analizar a continuación precio pagado vs capacidad operativa, no más filtros derivados de casos extremos. No nuevos módulos ni jobs, LEGACY intacto. No se ejecutó replay ni se pidieron cuentas.


### 2026-11-26 — Grandes ganadoras: contraste económico con índice y auditoría de censura

- HEAD entrada 99d883c8a6f7e1a9b3756f44dfcbe5902f21fa7b; leídos PROJECT_STATE y roadmap. No abrir nueva muestra ni modificar motor. Diagnóstico de las dos cohortes de 40 ya consumidas. Se añade referencia aproximada S&P 500 total return USD con dividendos, años naturales completos (cierre previo al primer día, NO NEXT_OPEN exacto): https://www.slickcharts.com/sp500/returns, retornos 2019 31.49%, 2020 18.40%, 2021 28.71%, 2022 -18.11%, 2023 26.29%, 2024 25.02%. Producto geométrico: 2019–2021 +100.3811%, 2022–2024 +29.2943%. Medias equiponderadas de casos completos previamente registrados +84.425% (33/40) y +17.3692% (34/40); diferencias indicativas -15.9561 y -11.9251 pp. No equivalen a alpha del replay ni comparación exacta de fechas, core global, FX, costes o impuestos.
- Sensibilidad sobre denominador original 40: escenarios hipotéticos de TODOS los faltantes a -100%/+100% dan medias 52.1506/87.1506% y -0.2362/29.7638%; no límites superiores ni imputaciones reales. Media necesaria de 7/6 faltantes para alcanzar el benchmark aproximado: +175.6026%/+96.8698%. No afirmar underperformance definitiva de las cohortes sin recuperar faltantes. En 2019–2021 incluso la mejor media de brazo completo de las cuatro ordenaciones anteriores (+92.997%, resto de mayor drawdown) no alcanza benchmark anual; en 2022–2024 algunos brazos lo superan ligeramente, con signo contrario de preferencias respecto a primera muestra. No seleccionar regla ex post.
- Auditoría de fuente: README del mismo snapshot AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191 especifica expresamente que cada archivo puede contener sólo periodos de membresía histórica del índice y no una historia continua de cotización. Por tanto, faltantes de warm-up/outcome pueden derivar del propio contrato de la fuente, no de ausencia de negociación, quiebra ni delisting. La cobertura de 67/80 es condicionada por disponibilidad; no certificar ausencia de sesgo de censura. Antes de usar esta fuente para extremos, reconciliar identidad y series continuas hasta fecha objetivo o evento terminal documentado con fuente independiente. No sustituir faltantes ni tratar salida de índice como pérdida.
- Alternativa gratuita para fundamentales originales: SEC Financial Statement Data Sets https://www.sec.gov/dera/data/financial-statement-data-sets.html ofrece SUB/NUM por trimestre con identificadores de filing y cifras tal como presentadas; no necesita nueva cuenta. Para cortes 2018-12-31/2021-12-31 filtrar estrictamente por fecha de aceptación previa al corte, accession, CIK, periodo, unidades y hechos consolidados; para valoración usar precio raw y acciones compatibles en fecha, nunca precio retrospectivamente ajustado por dividendos frente a EPS nominal. No se descargó dataset ni se ejecutó extracción: contenedor no resuelve www.sec.gov/raw.githubusercontent.com, no acceso al backend local. No declarar cobertura. La comparación con índice realizada aquí no es nueva prueba fresh ni resuelve valoración.
- Veredicto BENCHMARK_DIAGNOSTIC_CONSUMED / INDEX_MEMBERSHIP_PRICE_CENSORING / VALUATION_PANEL_BLOCKED / NO_PROMOTION. Siguiente trabajo material: recuperación de precios continuos y estados originales con fuentes existentes, antes de contrastar precio pagado vs rentabilidad operativa. No nuevos secretos, cuentas, módulos, jobs, órdenes ni cambios LEGACY. No intervención usuario.


### 2026-11-26 — Grandes ganadoras: contraste inicial de precio pagado con EPS conocido

- HEAD entrada d18e36af5418ce0e8f52e82f1f04f68ff6288616. Cinco casos de la cohorte 2021 ya consumida, seleccionados por contraste extremo y accesibilidad de filings (no aleatorios ni representativos; no nuevo holdout). Sin extracción masiva ni recuperación de los faltantes de precios. Diagnóstico: cierre nominal USD 2021-12-31 dividido por EPS diluido GAAP enero–septiembre 2021 multiplicado por 4/3. Es proxy anualizado, NO PER TTM ni forecast, no regla congelada, ni comparación sector-neutral; cifras de 9m publicadas antes de corte, no FY2021 publicado en 2022. Retornos 3y previamente registrados, no recomputados.
- HWM: 31.83 USD (https://www.digrin.com/stocks/detail/HWM/price, https://www.financecharts.com/stocks/HWM/summary/price), EPS 0.41 (continuing ops, discontinued zero), proxy 58.23x, retorno +245.09%; fuente original 4 nov https://www.howmet.com/press-release/2021-11-04/howmet-aerospace-delivers-third-quarter-2021-sequential-revenue-growth-raises-adjusted-eps-guidance%C2%B9/. 10-K posterior menciona precio 31.38 en contexto performance/ajustes, no reconciliado; sensibilidad 57.40x con ese precio. ALGN: 657.18 (https://www.digrin.com/stocks/detail/ALGN/price), EPS 7.29, proxy 67.61x, retorno -68.23%, original 27 oct https://www.sec.gov/Archives/edgar/data/1097149/000109714921000064/algn_q3earningspressrelease.htm. CHTR: 651.97 (https://www.digrin.com/stocks/detail/CHTR/price), EPS 15.78, proxy 30.99x, retorno -46.67%, https://www.sec.gov/Archives/edgar/data/1091667/000109166721000163/chtr-20210930.htm. VRSN: 253.82 (cierre histórico citado en https://www.sec.gov/Archives/edgar/data/1014473/000101447322000007/vrsn-20211231.htm; no usar fundamentales del filing posterior), EPS 4.04, proxy 47.12x, retorno -18.04%, https://www.sec.gov/Archives/edgar/data/1014473/000101447321000027/vrsn-20210930.htm. LIN: 346.43 (https://www.digrin.com/stocks/detail/LIN/price), EPS 5.35 total, proxy 48.56x, retorno +25.94%, https://www.sec.gov/Archives/edgar/data/1707925/000162828021020801/R13.htm. No auditaron splits o serie continua completa de cada caso; proxy nominal no incorpora deuda.
- HWM vs ALGN: EPS ajustado 9m 0.71/8.40 respectivamente, proxy 33.62x/58.68x; definiciones non-GAAP propias de emisores, no homogéneas. HWM guidance FY2021 ajustada 0.98–1.01 con midpoint/outlook 1.00 el 4 nov, múltiplo 31.83x frente a expectativa emisor, no dato realizado. Revisar efecto material de 143M costes de tender de deuda y otros especiales; no atribuir todo a valoración. ALGN mayor crecimiento ventas pero menor expansión de margen. CHTR ofrece contraejemplo directo a comprar por PER bajo, HWM a excluir automáticamente por PER GAAP elevado. No convertir 30/50/60x en threshold. No inferencia ni alpha.
- Veredicto PRICE_PAID_CASE_DIAGNOSTIC / FIVE_OF_FORTY / NO_VALIDATED_INCREMENT / NO_PROMOTION. SEC bulk oficial sigue candidato; no nuevos accesos, módulos, jobs, órdenes, replays ni cambios LEGACY. La acción material pendiente sigue siendo panel amplio as-reported y series continuas, no más selección de casos extremos ni retuning. No pedir intervención usuario.


### 2026-11-26 — Grandes ganadoras: recuperación aproximada de seis outcomes censurados

- HEAD entrada bc4a853b9da8c2a5d80484d356f8cebc611aae9d; leídos PROJECT_STATE y roadmap. Se investigaron TODOS los seis tickers con features pero outcome incompleto de las dos cohortes previas (SLG/DRE/ABC/TIF e ILMN/LNC), sin sustituciones ni selección por retorno. Se mantienen intactos los 67 outcomes originales y sus etiquetas. Los otros siete tickers carecen de warm-up o señal (BR FTNT KEYS CZR GNRC EPAM ANTM); no se han recuperado.
- DRE: proxy statement oficial https://www.sec.gov/Archives/edgar/data/783280/000078328022000016/dukerealty2022proxystateme.htm confirma TSR tres años fiscales terminados en 2021 de +173.3%. Adquisición Prologis el 2022-10-03, DESPUÉS de horizonte, https://www.prologis.com/duke-realty-acquisition; truncamiento en julio 2020 no se explica por adquisición. ABC: identidad Cencora COR verificada en 8-K https://www.sec.gov/Archives/edgar/data/1140859/000110465923096698/tm2324358d1_8k.htm (cambio 2023-08-30, después de horizonte). Macrotrends https://www.macrotrends.net/stocks/charts/COR/cencora/stock-price-history cierres ajustados 2018 63.7338 / 2021 127.1480 => +99.4985%. SLG: FinanceCharts https://www.financecharts.com/stocks/SLG/performance total returns 2019 +20.96%, 2020 -27.04%, 2021 +31.16%, compuesto +15.7519%.
- TIF: adquisición efectiva enero 2021 https://www.sec.gov/Archives/edgar/data/98246/000119312521004213/d301758dex991.htm y precio efectivo USD131.50 https://www.lvmh.com/en/publications/tiffany-and-lvmh-modify-merger-price/. Digrin https://www.digrin.com/stocks/detail/TIF/price diciembre 2018 ajustado 77.19, nominal 80.51. Proxy 131.50/77.19-1=+70.3589%, supone mantener efectivo sin interés después del cierre de adquisición, factor de dividendos del proveedor no auditado; NO usar fila 2021/2022 artificialmente plana del proveedor, ni considerar retorno ejecutable exacto. No se reconstruyó contabilidad de dividendos, interés o impuestos.
- LNC: FinanceCharts https://www.financecharts.com/stocks/LNC/performance 2022 -53.53%, 2023 -5.55%, 2024 +24.78%, compuesto -45.2329%. ILMN: FinanceCharts https://www.financecharts.com/stocks/ILMN/performance/total-return 2022 -46.85%, 2023 -31.14%, 2024 -1.34%, compuesto -63.8913%. Distribución GRAIL 1 acción por 6 ILMN confirmada https://www.illumina.com/company/news-center/press-releases/2024/d2e2aec7-563a-4301-9d60-db56ea067bfb.html el 2024-06-24; no verificada convención específica de ajuste del proveedor, NO sumar distribución otra vez ni asumir equivalencia a mantener ambas acciones. Estimación provisional.
- Sensibilidad mixta (no nuevo dataset de replay): añadir los cuatro/dos proxies de calendario a las medias originales completas (33*84.425 y 34*17.3692) arroja +84.9982% (37/40) y +13.3730% (36/40) frente a S&P 500 anual aproximado +100.3811%/+29.2943%. Para igualar benchmark, media de 3/4 restantes tendría que ser +290.1032%/+172.5859%. No límites, no afirmar rendimiento definitivo; calendario cierre previo no NEXT_OPEN, fuentes/ajustes heterogéneos, ninguna serie diaria ni MAE recuperada. Se confirma sesgo potencial en AMBAS direcciones: DRE es ganadora omitida, ILMN perdedora omitida. No recomputar grupos de ranking sin registros de asignación completos y datos comparables. Ninguna nueva validación de valoración.
- Preflight de red en contenedor ChatGPT mediante HEAD a www.sec.gov/files/dera/data/financial-statement-data-sets/2021q4.zip y data.sec.gov/api/xbrl/companyfacts/CIK0000004281.json: ambos URLError [Errno -3] Temporary failure in name resolution. Es limitación de ESTE runtime, no evidencia de caída de SEC ni imposibilidad del backend usuario. No se descargaron fundamentales. No más microdiagnósticos manuales de casos seleccionados; siguiente paso material requiere datos masivos as-reported accesibles, o ejecución puntual de recuperación en entorno backend existente si se decide. No pedir nuevas cuentas, no cambiar LEGACY ni crear módulo, job o replay.
- Veredicto SIX_CENSORED_OUTCOME_PROXIES / MIXED_SOURCE_SENSITIVITY_ONLY / VALUATION_PANEL_STILL_BLOCKED / NO_PROMOTION.


### 2026-11-26 — Grandes ganadoras: extracción anual uniforme, cobertura y límites de fuentes

- HEAD entrada 3e61523d635b9d82eb59fb5db5d33d5009bd51b0; leídos PROJECT_STATE y roadmap. Se mantienen las cohortes consumidas. Se localizó mirror SEC FSDS en Parquet https://huggingface.co/datasets/syncster-data/economic-data (sec/README.md especifica SUB/NUM/PRE/TAG desde 2009q1). Metadata HF consultada; no bytes ni acceso al panel. Conexiones directas de contenedor a huggingface.co, data.sec.gov y canlicapital.com fallan DNS Errno -3. Otras alternativas: christianpichichero-max/pit-fundamentals public proof pack actualmente 5 compañías/3 FY recientes, no cubre cortes; scripts SEC de terceros no sustituyen datos. No suscripciones, HF jobs ni credenciales.
- Se recuperaron los mismos 16 JSON de daggerok/fundamentals@e775590c0daef2be0c1a7115a2a3fea8b358a5a7, ruta data/fundamentals/TICKER.json; fuente STATIC_REFERENCE sec-companyfacts, CIK previamente cotejados. Extracción anual homogénea: anchor Assets del último 10-K con filed estrictamente anterior al corte, end a filed 0–120 días y end a corte <=450 días; año accession igual al año filed; ordenar end descendente y filed/accn ascendente. Cada hecho mismo accession, filed, end exacto, duración 350–380 días; comparativo anterior con fin 350–380 días antes; balances sin start; valores múltiples discrepantes o ausentes N/D. No Accepted auditado individualmente, ni splits/perímetro/segmentos certificados. Para EPS anual crecimiento sólo si EPS previo >0 (puede pasar a negativo); OperatingIncomeLoss/media Assets actual y anterior (ROA operativo, NO ROIC); (NetCashProvidedByUsedInOperatingActivities-PaymentsToAcquirePropertyPlantAndEquipment)/Assets (FCF proxy, NO yield de mercado); Liabilities/Assets (NO deuda financiera). No rellenar tags alternativos ex post; fiscal year distinto de calendario permitido. La mayoría 10-K son del ejercicio anterior al año de corte y no la información más reciente disponible; contraste anual, no mejora automática de señal trimestral.
- Registros reproducibles ticker|fin FY|filed|accn|EPS growth %|ROA operativo %|FCF/activos %|pasivo/activos %|retorno 3y % de diagnóstico previo (ND explícito):
  FCX|2017-12-31|2018-02-20|0000831259-18-000008|ND|9.737|ND|69.717|328.846
  FFIV|2018-09-30|2018-11-21|0001048695-18-000031|12.615|23.255|27.158|ND|54.694
  NUE|2017-12-31|2018-02-28|0001193125-18-064018|65.323|ND|ND|42.651|144.443
  GE|2017-12-31|2018-02-23|0000040545-18-000014|-180.899|ND|0.808|77.408|66.650
  VRSN|2020-12-31|2021-02-19|0001014473-21-000005|37.282|45.524|38.869|178.680|-18.042
  CHTR|2020-12-31|2021-01-29|0001091667-21-000022|106.711|5.749|4.956|ND|-46.671
  LIN|2020-12-31|2021-03-01|0001628280-21-003574|12.411|3.800|ND|43.803|25.935
  T|2020-12-31|2021-02-25|0000732717-21-000012|-139.683|1.189|ND|ND|48.147
  COF|2020-12-31|2021-02-25|0000927628-21-000094|-53.122|ND|3.792|85.720|29.608
  V|2021-09-30|2021-11-18|0001403161-21-000060|ND|19.295|ND|54.655|48.682
  CPRT|2021-07-31|2021-09-27|0000900075-21-000022|33.106|28.349|11.571|22.642|51.325
  RTX|2020-12-31|2021-02-08|0000101829-21-000008|-140.406|-1.252|ND|54.436|44.509
  JPM|2020-12-31|2021-02-23|0000019617-21-000236|-17.164|ND|ND|91.750|63.098
  PLD|2020-12-31|2021-02-11|0001564590-21-005312|-18.293|4.410|ND|35.210|-31.678
  C|2020-12-31|2021-02-26|0000831001-21-000042|-41.294|ND|-1.065|91.142|29.868
  D|2020-12-31|2021-02-25|0001564590-21-008442|-135.185|2.058|ND|72.409|-21.324.
- Cobertura sobre 80: 16 anchors, 14 EPS growth, 11 ROA, 7 FCF proxy, 13 pasivo, sólo VRSN y CPRT con las cuatro variables. No precios raw recuperados, no ROIC ni FCF yield. Excluir COF/JPM/C/PLD de comparaciones simples (bancos y REIT; V se mantiene como red pagos, GE conglomerado y demás heterogeneidad no neutralizada). Descriptivo en los disponibles: EPS growth >0 vs <0 corte 2018 n2/n1 retorno medio +99.5685/+66.65%; corte 2021 n4/n3 +3.13675/+23.77733%. Inversión de signo. Ordenaciones 2021 por cada métrica, mitad superior floor(n/2) vs resto, preferir pasivo menor y otras métricas mayores, no thresholds ni modelo: EPS n3/n4 -4.46267/+24.31675%; ROA n4/n4 +8.8235/+24.31675%; FCF n1/n2 -18.042/+2.327%; pasivo menor n3/n3 +40.58967/+3.10533% (CPRT LIN RTX vs V D VRSN). No independencia, representatividad, prueba de alpha ni valoración comparable; selección por disponibilidad de mirror, no inferencia. Pasivo/activos no permite fijar filtro de deuda. No comparar ranking compuesto con sólo 2 filas.
- Veredicto ANNUAL_FEATURE_EXTRACTION_16_OF_80 / COMPLETE_CASES_2_OF_80 / NO_VALIDATED_INCREMENT / BULK_ACCESS_BLOCKED / NO_PROMOTION. No se abre holdout, no se añade módulo/job, no se cambia LEGACY. La siguiente acción material sigue siendo obtener panel amplio y precios raw/continuos con fuentes existentes; evitar repetir microdiagnósticos de los mismos 16 o prometer progreso sin datos. En entorno con red, reutilizar acceso SEC y Yahoo ya existentes; si chat no puede obtener bytes, explicitar dependencia de backend, sin solicitar cuentas adicionales.


### 2026-11-26 — Fundamentales históricos: auditoría de vintages y compatibilidad precio/acciones

- HEAD entrada 338dc6e04c9b684233fc642ef6d8805c9631bc2f; leídos PROJECT_STATE y roadmap. Se recuperó la versión pública anterior de Tradevo Data https://github.com/christianpichichero-max/pit-fundamentals/tree/f4966bced8288d49de3e81e26236124497d715e5, LICENSE de ese snapshot declara CC0 para data, explícitamente muestra gratuita de 40 compañías sin registro; archivo data/pit_fundamentals_history.csv blob 68d13d53b95ea04800cbe723a52fab7d70116b96. Sólo se usó ese archivo de muestra intencionadamente público; no otros archivos históricos de acceso restringido. 6.969 filas, 40 tickers, 16 conceptos, 13 columnas, ninguna fila con longitud incorrecta. QA clean 6810; lag_out_of_range 146; tag_switch_discontinuity 10; implausible_value 3. STATIC_REFERENCE de terceros, no validación directa SEC de cada cifra.
- Auditoría ejecutada JS, sin leer outcomes: por cada ticker/concepto, último period_end anterior a corte, first_filed estrictamente anterior, filed_reliable=True, qa_status=clean, valores original/latest numéricos, antigüedad <=450 días; desempate first_filed ascendente. 2018-12-31: 559 registros seleccionados, 118 diferentes (21.1091%), 26 empresas afectadas, 25 diferencias relativas absolutas >10% con original distinto de cero. 2021-12-31: 571 seleccionados, 18 diferentes (3.1524%), 8 empresas afectadas, 10 >10%. Por concepto 2018/2021 (n,diferentes): Revenue 39,7 / 40,2; EPSDiluted 36,8 / 39,4; DilutedShares 36,4 / 37,3; OperatingIncome 31,15 / 32,0; OperatingCashFlow 39,12 / 40,1; NetIncome 39,8 / 40,0. Diferencias exactas numéricas, no error contable necesariamente: latest no incluye fecha de revisión, no se puede determinar cuántas revisiones eran ya conocidas al corte. Valores por concepto pueden corresponder a periodos distintos, no construir ratios cruzados sin alineación. Selección actual de grandes compañías no representa universo PIT; sólo auditoría de fuente sin prueba de alpha.
- Ejemplos originales/revisados: AMZN FY2020 EPS 41.83/2.09 y diluted shares 510M/10198M; NVDA FY2021 EPS 6.90/1.73, diluted shares 628M/2510M; TSLA FY2020 diluted shares 1083M/3249M; AMD FY2017 net income 43M/-33M; BA FY2017 equity 355M/1656M. Splits explican parte de los cambios; no atribuir todos a fraude/error. Intersección con 80 tickers previos sólo JPM/V/HON (los tres en cohorte 2021), así que fuente no resuelve panel. Para HON FY2020 original 10-K first_filed 2021-02-12: sales 32637M, assets 64586M, equity 17549M, CFO 6208M, capex 906M, EPS 6.72; no se mezcla con extracción anual anterior ni se ajustan resultados. Comparación puntual JPM/V de assets/CFO coincide con mirror anterior en 2021; no certificación independiente de ambos.
- Auditoría de código: scripts/fundamentalQualityValuationBroadPitV1Live.ts exactClose(…,false,…) líneas 668–680 calcula earningsYield=annualNetIncome/(raw*sharesOutstanding). server/marketDataRoutes.ts líneas 228–241 toma quotes.close de Yahoo y sólo omite transformación adjclose/rawClose si adjusted=false; provider realMarketDataProvider.ts etiqueta UNADJUSTED. Yahoo Close puede estar ya ajustado por splits (https://iangow.github.io/notes/published/yahoo-returns.html; documentación Yahoo de adjusted close https://help.yahoo.com/kb/SLN28256.html); el propio proyecto ya reconoció esa convención en investigación sectorial. Por tanto adjusted=false NO acredita precio nominal contemporáneo. Si precio ya dividido por factor k y shares contemporáneas originales, marketCap queda dividido por k y earnings yield multiplicado por k. Ejemplo algebraico k=20: yield real 2% parecería 40%; no cifra observada del runner. No se han abierto outcomes del runner sellado ni probado su ejecución aquí. No afirmar que LEGACY o replays basados en retornos tengan este mismo defecto. No modificar archivos sellados ni relanzar ese job hasta reconciliar base de acciones/precios; cualquier revisión debe ser explícita, preregistrada y respetar muestras consumidas.
- Siguiente requisito para nueva prueba de valoración: dato de cierre contemporáneo o reconstrucción acreditada mediante corporate actions completas y misma base de acciones, conciliación con fuente independiente y exclusión explícita si no se acredita, más panel SEC amplio. Se inspeccionaron árboles GitHub Aaronmx1/SEC_Financials (sin num), Aaronmx1/sec_financials_project (una compañía), paul-weiss/asfiled (sin dataset en árbol), michaelk95/market_data (sin archivos de datos en árbol), securities-js/archiver (ejemplos), ninguno resuelve acceso. No nueva cuenta, suscripción, módulo, job ni motor. LEGACY intacto.
- Veredicto VINTAGE_DIAGNOSTIC_40_COMPANIES / PRICE_SHARE_BASIS_RISK_IDENTIFIED / BULK_PANEL_STILL_BLOCKED / NO_PROMOTION.


### 2026-11-26 — Valoración histórica: reproducción de la discrepancia y contrato de conciliación

- HEAD entrada 7c3e88cffaa2f019d3d06400b9db67d2b24b2f26; leídos PROJECT_STATE y roadmap. Caso técnico AMZN 2021-12-31: Yahoo history https://finance.yahoo.com/quote/AMZN/history/?period1=1582301397&period2=1740154191 muestra Close 166.72 y split 20:1 2022-06-06; SEC 424B2 https://www.sec.gov/Archives/edgar/data/1419828/000088698225001354/gs-20250909.htm conserva 166.717 y especifica ajuste; OCC https://infomemo.theocc.com/infomemos?number=50496 confirma fecha de negociación; Digrin https://www.digrin.com/stocks/detail/AMZN/price publica nominal 3334.34. SEC 10-Q original https://www.sec.gov/Archives/edgar/data/1018724/000101872421000028/amzn-20210930.htm 507147620 acciones comunes a 2021-10-20, 10-K FY2020 https://www.sec.gov/Archives/edgar/data/1018724/000101872421000004/amzn-20201231.htm beneficio anual 21331M USD. No usar FY2021 publicado en 2022. Capitalización ESTIMADA usando último recuento conocido, no exacta a 31 dic: 1691002595270.8; yield 1.2614409971726872% frente a cálculo incompatible 25.22881994345374%; factor 20. No se consultó backend Yahoo chart ni se ejecutó runner sellado. Este ejemplo no mide alpha.
- Añadido scripts/historicalValuationBasisCheck.mjs: función pura research-only, sin dependencia de red, no job/UI, no conectado a producción. Requiere identidad única/clase única, USD, fecha precio exacta, cierre explícitamente split-adjusted sin dividendos, referencia nominal distinta, filings estrictamente anteriores, acciones outstanding (no promedio diluido), cobertura de splits declarada verificada hasta vintage del precio, ratios enteros positivos, fechas válidas y sin duplicados; rechaza split entre fecha recuento y fecha decisión (incluidas fronteras, por ambigüedad), reconstruye nominal con producto de splits estrictamente posteriores, exige coincidencia con referencia nominal a un centavo. Devuelve market cap estimada, earnings yield, PER positivo o null, sin autoridad productiva. Cobertura, identidad y fuentes son precondiciones aportadas por caller; no se certifican sólo con cadenas/booleanos. La referencia puede compartir upstream; no asumir independencia estadística. No usar fechas/eventos futuros como predictors; sólo deshacer ajuste retrospectivo de proveedor. El fixture AMZN presupone cobertura de eventos a efectos del test, no una certificación live.
- Self-test de lógica JS ejecutado en Code Mode: 14 comprobaciones PASS, incluye AMZN, factor de yield, split ausente, cobertura incompleta, duplicado, split misma fecha decisión, filings futuros, promedio diluido, precio total return, identidad, divisa, reverse split y splits acumulados. Las funciones probadas se serializan directamente en el archivo. CLI disponible con node scripts/historicalValuationBasisCheck.mjs --self-test; CLI Node del repositorio y tsc completo no ejecutados en este entorno. No se cambia runner sellado ni backend productivo; el job fundamental-quality-valuation-broad-pit-v1 ya está PARKED, no relanzarlo. Siguiente: integrar contrato únicamente en futuro protocolo de valoración preregistrado, proveer evidencia de identidad/base/cobertura por acción y fuente SEC amplia, medir reach antes de outcomes. No nueva cuenta, módulo UI, job ni cambio LEGACY.
- Veredicto REAL_SPLIT_BASIS_COUNTEREXAMPLE_CONFIRMED / RESEARCH_CONTRACT_SELF_TEST_PASS / LIVE_COVERAGE_NOT_CERTIFIED / NO_PROMOTION.


### 2026-11-26 — Panel fundamental consumido: manifiesto CIK completo y adquisición acotada

- HEAD entrada cb1fc1ffd0c11d8bff1abe89214435b94e9c2bf8; leídos PROJECT_STATE y roadmap. Se reconstruyeron exactamente las dos listas congeladas de 40 tickers de 2018-12-31/2021-12-31 desde lawcal/sp500-components-history@2e59b86998a119d68e377f9f98aa7a816cfc7d5b data/components_history.csv blob 6a865618173f322ecda9a569bc6bd48edcfaf996. Parser CSV con comillas, intervalos start<=cut<end, retirar asterisco final; 80/80 correspondencias únicas con CIK de 10 dígitos, cero ambigüedades del archivo. STATIC_REFERENCE, no certifica identidad económica/clase de acción ni cobertura PIT exhaustiva. No nuevos tickers/outcomes.
- Se amplía exclusivamente el script research-only existente scripts/historicalValuationBasisCheck.mjs con manifiesto de 80 y modo --collect-fundamentals. Usa sólo GET SEC CompanyFacts con SEC_EDGAR_USER_AGENT existente, 300ms entre solicitudes, timeout 20s, detiene ante 401/403/429 o dos fallos consecutivos de red, conserva filas no intentadas y faltantes. No requiere cuenta ni API key, no imprime UA, no ejecuta replay ni lee precios/outcomes. Salida local create-only .runtime/historical-valuation-basis/sec-fundamentals-consumed-cohorts.json, 80 filas aun con fallos. No guardar payload completo ni fundamentales futuros. Contrato anual último 10-K con Assets, filed estrictamente anterior al corte, accession original del mismo año, lag<=120, antigüedad<=450; mismos filing/end/unidad y duración 350–380 días, hechos ambiguos N/D; prior end 350–380 días. Conserva tags de revenue por separado, deuda parcial no total, no imputa, no calcula ROIC/FCF yield. Acciones instantáneas originales conocidas, <=150d, clase no certificada; valuationReady=false incluso con 80 anchors. No usar para promoción. Self-test extractor sintético 11/11 ejecutado en Code Mode; fixture no dato real. CLI, acceso SEC real y TypeScript completo no ejecutados. El script ejecuta ambos self-tests antes de consultar SEC. Verificación de red del contenedor actual: getent sin resolución para data.sec.gov/raw.githubusercontent.com/query1.finance.yahoo.com; WolframContext timeout. No backend remoto, no nuevos jobs/pantallas, no acciones ni cambios LEGACY.
- Auditoría adicional: scripts/coreOutperformanceProfitabilityPitR2Live.mjs usa rawCloseOn (Yahoo quote.close) * sharesOutstanding para ponderar top decile, por tanto mismo riesgo potencial de base split/share. Resultado archivado 2026-10-07 (validation-runs/diagnostics/core-outperformance-profitability-pit-r2-result.json): CAGR 12.6832 vs SPY 17.5698 y URTH 14.9861, 0/5 supera SPY, 1/5 URTH. FAIL_ACTIONABLE_TRANSLATION se conserva como resultado de la implementación ejecutada; no prueba robusta de política ideal ni evidencia de que corregir base invertiría resultado. No datos individuales R2 en árbol replay-results consultado, no recalcular con pesos supuestos, no relanzar ni tocar seal.
- Próxima acción material cuando runtime existente tenga acceso: node scripts/historicalValuationBasisCheck.mjs --collect-fundamentals (usa UA existente, no nuevos secretos). Analizar coverage y faltantes de las 80 sin sustituir; recuperar referencias nominales/identidad y reconcileHistoricalValuation antes de ratios; si no hay acceso a backend, no afirmar avance económico ni seguir microdiagnósticos de casos. NO_PROMOTION.


### 2026-11-26 — Fuente alternativa de fundamentales: rechazada por ausencia de vintage verificable

- HEAD entrada 267c0f3c86a9abc450a844d7ed01f8d2354376aa; leídos PROJECT_STATE y roadmap. Restricción explícita del usuario: no Railway ni gasto en infraestructura, no pedir terminal/ordenador estando de viaje con móvil. No se ha creado ni ejecutado servicio externo. Preflight real del contenedor: Node v22.16.0 disponible, getent hosts de data.sec.gov/raw.githubusercontent.com/huggingface.co falla; curl HTTPS a SEC CompanyFacts y raw GitHub devuelve HTTP 000, error 6 DNS. Web no puede recuperar GM CompanyFacts ni CompanyConcept (inaccessible); HF dataset-server splits no accesible. Búsqueda de plugins SEC no devolvió conector adecuado. No acceso acreditado al runtime AI Studio.
- Nuevo candidato 9owlsboston/public-economic-data@0993a5c11a1dbce441d96976e112bce35f8e2f6f: árbol completo 369 JSON sec/financials/{CIK}.json; 37/80 coincidencias con manifiesto congelado por CIK, antes de exigir año/filing. Documentación docs/schema/sec.md. Inspeccionado sec/scripts/refresh.py líneas 228–385: extract_metric_by_period selecciona hechos por end, instant first, duración anual longest/quarterly shortest; NO filtra filed/accn/form al seleccionar los hechos. refresh_company asigna filing_date de submissions al resultado sin pasar fecha/accession al extractor; incluye moneda tomada del revenue, no certificada por cada campo. Riesgo estructural de revisión posterior, duración y unidad; no adoptar ni siquiera cuando fecha aparente es anterior al corte. No afirmar que toda diferencia se deba a restatement.
- Contraste con 10 identidades comunes de la extracción estricta ya registrada (FFIV NUE GE CHTR T V RTX JPM C D): 5 con fila anual del mismo end/filed/form USD no amended (NUE CHTR V RTX D), 5 no disponibles con esos requisitos (FFIV GE T JPM C). Comparar total_assets_M, operating_income_M, operating_cash_flow_M y capex_M sólo donde ambas fuentes tienen dato: 14 pares, 13 compatibles con redondeo a millones (<=0.500001 M), una discrepancia material: D FY2020 OperatingIncome 1401 M frente a 2055 M del accession 0001564590-21-008442 filed 2021-02-25, diferencia -654 M (-31.8248%). El mirror daggerok/fundamentals@e775590c0daef2be0c1a7115a2a3fea8b358a5a7 D.json conserva 2055 M para start 2020-01-01/end 2020-12-31 en filings 2021-02-25, 2022-02-24 y 2023-02-21; no fila 1401 M con ese end en tag OperatingIncomeLoss. No se ha probado origen exacto de 1401 M; no certificar mirror como fuente primaria. No se consultan outcomes ni se mezclan fuentes. Evidencia suficiente para descartar fuente para validación causal, no para generalizar tasa de error.
- Otros candidatos inspeccionados por árbol: ib-hussain/fin-glassbox sin CSV/JSON/Parquet de fundamentales, yennanliu/finance_data 25 CSV de fundamentos sin intersección acreditada con cohorte, fn-jkenn/fetchFundamentalData sin archivos de datos en árbol. No ampliar panel con datos no auditables. No nuevo job, cambio productivo, suscripción, gasto ni ejecución larga. El colector de las 80 queda preparado pero no ejecutado. Próxima acción requiere acceso real a fuente original (preferentemente backend existente, sin coste nuevo); no repetir diagnósticos manuales ni afirmar nuevos resultados económicos. SOURCE_REJECTED_VINTAGE_UNVERIFIED / BULK_ACCESS_BLOCKED / NO_PROMOTION.


### 2026-11-26 — Recuperación directa de 11 pares de BPA históricos desde documentos originales

- HEAD entrada b9fd901d95b0abf95b6708029bcdec68d447339c; leídos PROJECT_STATE y roadmap. Se intentó acceso alternativo con herramienta de descarga a CompanyFacts GM y SEC FSDS 2021q4.zip: no bytes recuperados (CompanyFacts inaccesible, ZIP content-type no admitido por web, descarga fallida). No Railway, gastos, cuentas o ejecución de backend. Sí accesibles documentos originales HTML y extractos indexados. Se fijó un bloque determinista: primeros 11 tickers de la cohorte 2018 sin cobertura de los 16 JSON anteriores, en orden del manifiesto (PSA GM MGM SLB TSN ALLE SLG SHW CHD BR FIS), sin mirar outcomes. Se localizaron 11 10-K originales; varios exceden límite web de 4 MiB. Se recurrió a extractos de los mismos filings o comunicados originales anteriores al corte; no fuentes agregadas actuales.
- Métrica única recuperada: BPA diluido GAAP total del último ejercicio anual identificado previo a 2018-12-31 y su comparativo del ejercicio anterior publicado en el mismo documento, USD por acción en base original. No es TTM trimestral ni necesariamente última revisión conocida al corte; cuando se usa comunicado, no afirmar conciliación posterior con 10-K. No usar EPS ajustado, FFO, continuing ops aisladas ni base con prior <=0 para crecimiento. Fecha de publicación exacta si figura en comunicado; para 10-K se conserva mes/año y accession de URL, no Accepted exacto auditado. Datos para ampliar cobertura descriptiva, no promoción.
- Filas ticker|fin ejercicio|BPA actual|BPA previo|crecimiento % o ND|publicación|fuente:
  PSA|2017-12-31|6.73|6.81|-1.1747|2018-02-20|issuer release|https://investors.publicstorage.com/news-events/press-releases/news-details/2018/Public-Storage-Reports-Results-for-the-Fourth-Quarter-and-Year-Ended-December-31-2017/default.aspx
  GM|2017-12-31|-2.6|6|-143.3333|2018-02-06|SEC exhibit, total including discontinued|https://www.sec.gov/Archives/edgar/data/1467858/000146785818000019/a2017q4consolidatedearning.htm
  MGM|2017-12-31|3.35|1.92|74.4792|2018-02 (10-K)|SEC 10-K consolidated|https://www.sec.gov/Archives/edgar/data/789570/000156459018003942/R4.htm
  SLB|2017-12-31|-1.08|-1.24|ND|2018-01-19|issuer release|https://www.slb.com/newsroom/press-release/2018/pr-2018-0119-q4-earnings
  TSN|2018-09-29|8.19|4.79|70.9812|2018-11 (10-K)|SEC 10-K|https://www.sec.gov/Archives/edgar/data/100493/000010049318000108/tsn201810kq4.htm
  ALLE|2017-12-31|2.85|2.36|20.7627|2018-02 (10-K)|SEC 10-K|https://www.sec.gov/Archives/edgar/data/1579241/000157924118000007/alle10k12312017doc.htm
  SLG|2017-12-31|0.87|2.34|-62.8205|2018-01-24|issuer release|https://slgreen.gcs-web.com/news-releases/news-release-details/sl-green-realty-corp-reports-fourth-quarter-and-full-year-2017-0
  SHW|2017-12-31|18.67|11.99|55.7131|2018-01-25|SEC exhibit|https://www.sec.gov/Archives/edgar/data/89800/000119312518019026/d520779dex99.htm
  CHD|2017-12-31|2.9|1.75|65.7143|2018-02 (10-K)|SEC 10-K|https://www.sec.gov/Archives/edgar/data/313927/000156459018002984/chd-10k_20171231.htm
  BR|2018-06-30|3.56|2.7|31.8519|2018-08 (10-K)|SEC 10-K|https://www.sec.gov/Archives/edgar/data/1383312/000138331218000041/br-20180630xform10xk.htm
  FIS|2017-12-31|3.93|1.72|128.4884|2018-02 (10-K)|SEC 10-K|https://www.sec.gov/Archives/edgar/data/1136893/000113689318000011/a10-k2017.htm
- 11/11 pares, 10/11 crecimiento con denominador previo positivo (SLB ambos negativos, no asignar ranking de crecimiento). Cobertura nominal de crecimiento pasa de 14 a 24/80 si se añade este bloque a la extracción anterior, pero metodología de vintage no idéntica y no se combina aún en test estadístico ni ratios de valoración. 2018 pasa de 3 a 13 de 40. Sin nuevos outcomes, sin cálculos de alpha, sin selección por resultado.
- Hallazgo de calidad: MGM comunicado 2018-02-20 https://www.sec.gov/Archives/edgar/data/789570/000156459018002404/mgm-ex991_6.htm publicó 3.37, 10-K posterior del mismo mes 3.35 (se adoptó 10-K, ambos antes del corte); no se investigó razón de diferencia. GM titular 0.22 corresponde a continuing operations, total -2.60. SHW 18.67/11.99 original incluye beneficio fiscal extraordinario 7.04 por acción; el comunicado 2019 https://investors.sherwin-williams.com/press-releases/press-release-details/2019/The-Sherwin-Williams-Company-Reports-2018-Year-end-and-Fourth-Quarter-Financial-Results/default.aspx identifica FY2017 revisado 18.20 tras cambio inventario; esa revisión publicada en 2019 no se incorpora automáticamente al corte 2018. CHD GAAP 2.90/1.75, comunicado original https://www.sec.gov/Archives/edgar/data/313927/000156459018001296/chd-ex991_6.htm; crecimiento ajustado diferente. PSA y SLG son REIT, no equiparar EPS con FFO ni normalizar sectores posthoc. Esta recuperación demuestra factibilidad de acceso manual a originales, no cobertura masiva ni exactitud del último vintage disponible en fecha.
- Veredicto ELEVEN_ORIGINAL_EPS_PAIRS_RECOVERED / GROWTH_COVERAGE_24_OF_80_MIXED_VINTAGES / BULK_ACCESS_STILL_BLOCKED / NO_PROMOTION. No cambios productivos ni jobs. No solicitar intervención móvil; si se recuperan más originales, conservar orden congelado, faltantes y fuentes; no repetir selección de extremos. Panel completo, precios nominales, acciones y fiscalidad todavía pendientes.


### 2026-11-26 — Recuperación directa de BPA original: segundo bloque de 13 empresas

- HEAD entrada 73f00b1e92032db465349dcbf88ee607cb7b1809; leídos PROJECT_STATE y roadmap. Continuación en orden congelado, sin mirar outcomes: TPR HCA FTNT CCI PSX NI GD AIG DRE COO MTD ULTA CCL; NUE y GE ya cubiertos. 13/13 pares de BPA diluido GAAP total, comparativos del mismo documento original anterior al corte 2018-12-31; no comparar con series actuales ajustadas por splits. Para publicaciones 10-K se conserva mes/año aproximado, no hora Accepted certificada; COO año fiscal octubre 2018, ULTA febrero 2018 (FY2017), CCL comunicado diciembre 2018 antes del 10-K posterior. No afirmar último vintage disponible ni TTM. Fuente primaria HTML/extractos de estados financieros; CCI comunicado original, CCL exhibit; PSX y AIG detalle del 10-K. Valores originales en USD/acción. Crecimiento sólo con BPA previo positivo; no imputación.
- ticker|periodEnd|BPA actual|BPA previo|crecimiento% o ND|publicación|fuente:
  TPR|2018-06-30|1.38|2.09|-33.9713|2018-08 (10-K)|https://www.sec.gov/Archives/edgar/data/1116132/000111613218000021/tpr6302018-10k.htm
  HCA|2017-12-31|5.95|7.3|-18.4932|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/860730/000119312518056057/d490041d10k.htm
  FTNT|2017-12-31|0.18|0.18|0.0000|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1262039/000126203918000009/ftnt-201710xk.htm
  CCI|2017-12-31|1.01|0.95|6.3158|2018-01 (issuer release)|https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-fourth-quarter-and-full-year-2017-results
  PSX|2017-12-31|9.85|2.92|237.3288|2018-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/1534701/000153470118000065/R131.htm
  NI|2017-12-31|0.39|1.02|-61.7647|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1111711/000111171118000008/ni-20171231x10k.htm
  GD|2017-12-31|9.56|8.29|15.3197|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/40533/000004053318000008/gd-2017123110k.htm
  AIG|2017-12-31|-6.54|-0.78|ND|2018-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/5272/000000527218000022/R58.htm
  DRE|2017-12-31|4.56|0.88|418.1818|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/783280/000078328018000012/a10k2017.htm
  COO|2018-10-31|2.81|7.52|-62.6330|2018-12 (10-K)|https://www.sec.gov/Archives/edgar/data/711404/000071140418000047/coo_20181031-10k.htm
  MTD|2017-12-31|14.24|14.22|0.1406|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1037646/000103764618000006/mtd10k12312017.htm
  ULTA|2018-02-03|8.96|6.52|37.4233|2018-03 (10-K)|https://www.sec.gov/Archives/edgar/data/1403568/000155837018002733/ulta-20180203x10k.htm
  CCL|2018-11-30|4.44|3.59|23.6769|2018-12-20 (SEC exhibit)|https://www.sec.gov/Archives/edgar/data/815097/000081509718000039/q420188-k.htm
- 12/13 nuevos crecimientos calculables (AIG negativo en ambos); cobertura nominal agregada 36/80 (45%), cohorte 2018 25/40 (62.5%), cohorte 2021 11/40; sumas no equivalen a panel homologado ni certificar toda fila. 24 pares recuperados manualmente acumulados, 22 crecimientos calculables. No outcomes abiertos en este bloque, no test de rentabilidad ni retuning.
- Hallazgos: PSX reporta beneficio fiscal Tax Cuts and Jobs Act 2721 M USD FY2017 en R131; no interpretar +237.3% BPA como crecimiento recurrente. DRE BPA total 4.56 incluye 3.76 de operaciones discontinuadas, vs continuing 0.80/0.84 (caída 4.76%); no sustituir EPS por FFO en la métrica ya fijada. CCI comunicado 2020-02-26 https://investor.crowncastle.com/news-releases/news-release-details/crown-castle-reports-full-year-2019-results-updates-outlook-full anuncia revisión preliminar de BPA 2017 -0.20 y 2016 -0.14; no incorporar esos ajustes futuros al corte 2018; demuestra necesidad de provenance. AIG no asignar variación porcentual a dos pérdidas. No excluir por estos hallazgos ex post; únicamente etiquetar calidad y mantener metodología.
- Quedan 12 nombres de la cohorte 2018 sin pares originales/manuales o JSON previos (KEYS ZTS TIF WY HRL PPG IT ALK AES ABC SBAC VRTX), además del BPA previo ausente FCX. Sin nuevos gastos, Railway, jobs ni modificación LEGACY; panel amplio causal y valoración siguen pendientes. Veredicto THIRTEEN_ORIGINAL_EPS_PAIRS_RECOVERED / NOMINAL_GROWTH_COVERAGE_36_OF_80 / NO_PROMOTION.


### 2026-11-26 — Cierre nominal de pares BPA cohorte 2018: tercer bloque

- HEAD entrada c4ce48f179f7d8997b08420a50f14a5aaf4111e9; leídos PROJECT_STATE y roadmap. Recuperados últimos 12 nombres en orden manifiesto KEYS ZTS TIF WY HRL PPG IT ALK AES ABC SBAC VRTX, más FCX cuyo crecimiento previo era ND. No outcomes abiertos. Mismo BPA anual GAAP diluido total comparativo del documento, valores originales en USD/acción, no TTM, no normalización por sector. Fechas de publicación de 10-K conservadas al mes cuando no se verificó Accepted; ALK DEF14A original, HRL y FCX exhibit original, SBAC reproducción HTML del 10-K por límite de tamaño SEC (original https://www.sec.gov/Archives/edgar/data/1034054/000103405418000003/sbac-20171231x10k.htm). No reemplazo de tickers.
- ticker|fin fiscal|BPA actual|BPA previo|crecimiento% o ND|publicación|fuente:
  KEYS|2018-10-31|0.86|0.56|53.5714|2018-12 (10-K)|https://www.sec.gov/Archives/edgar/data/1601046/000160104618000030/keys-10312018x10k.htm
  ZTS|2017-12-31|1.75|1.65|6.0606|2018-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/1555280/000155528018000053/R41.htm
  TIF|2018-01-31|2.96|3.55|-16.6197|2018-03 (10-K)|https://www.sec.gov/Archives/edgar/data/98246/000009824618000133/tif-2018131x10k.htm
  WY|2017-12-31|0.77|1.39|-44.6043|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/106535/000010653518000013/wy-123117x10k.htm
  HRL|2018-10-28|1.86|1.57|18.4713|2018-11 (earnings release)|https://www.sec.gov/Archives/edgar/data/48465/000004846518000044/hormelearningsreleaseq42018.htm
  PPG|2017-12-31|6.17|3.28|88.1098|2018-02-15 (original 10-K)|https://www.sec.gov/Archives/edgar/data/79879/000007987918000010/ppg201710k.htm
  IT|2017-12-31|0.04|2.31|-98.2684|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/749251/000074925118000004/it-12312017x10k.htm
  ALK|2017-12-31|8.3|6.54|26.9113|2018-03 (proxy DEF 14A)|https://www.sec.gov/Archives/edgar/data/766421/000119312518094339/d511634ddef14a.htm
  AES|2017-12-31|-1.76|-1.72|ND|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/874761/000087476118000014/a2017form10-k.htm
  ABC|2018-09-30|7.53|1.64|359.1463|2018-11 (10-K detail)|https://www.sec.gov/Archives/edgar/data/1140859/000114085918000053/R4.htm
  SBAC|2017-12-31|0.86|0.61|40.9836|2018-03 (10-K; HTML reproduction)|https://www.companiesmarketcap.com/sba-communications/sec-reports-10k/0001034054-18-000003/
  VRTX|2017-12-31|1.04|-0.46|ND|2018-02 (10-K)|https://www.sec.gov/Archives/edgar/data/875320/000087532018000009/a201710k-main.htm
  FCX|2017-12-31|1.25|-3.16|ND|2018-01-25 (SEC exhibit)|https://www.sec.gov/Archives/edgar/data/831259/000083125918000002/a4q2017exhibit991.htm
- PPG: 10-K original 6.17/3.28; enmienda 10-K/A publicada 2018-06-28 https://www.sec.gov/Archives/edgar/data/79879/000007987918000039/ppg201710ka.htm, confirmación fecha https://www.sec.gov/Archives/edgar/data/79879/000007987918000041/exhibit991june282018.htm. Se conserva original en métrica anterior (no cambio de definición post-hoc), enmienda conocida antes de corte, marcar necesidad de reconciliar última información disponible en panel homogéneo. TIF GAAP 2.96 incluye cargo fiscal 1.17/acción (ajustado 4.13); no sustituir por ajustado. IT GAAP 0.04 incluye beneficio fiscal único 0.66; no confundir con rentabilidad operativa. FCX y VRTX transitan pérdida a beneficio; AES dos pérdidas, no porcentaje sobre base negativa. No convertir ND en cero.
- Cobertura: 12/12 nombres restantes con pares documentales, 10/12 con denominador previo positivo, FCX par recuperado pero ND. 2018: 35/40 crecimientos calculables, 5/40 no definidos por BPA previo negativo (SLB AIG AES VRTX FCX). 40/40 tienen al menos par recuperado o extracción previa de crecimiento (FFIV NUE GE de mirror CompanyFacts), no 40/40 certificados en última revisión causal. Total ambas cohortes nominal 46/80 crecimientos calculables (57.5%), 2021 11/40. 37 pares documentales manuales acumulados incluyendo FCX, más 3 restantes de mirror para 2018. No mezclar fuentes en test de alpha antes de homologar, ni afirmar panel completo de fundamentales/valoración.
- Próximo: cubrir los 28 tickers de cohorte 2021 que no están entre los 12 JSON anteriores, manteniendo orden y denominador; revisar faltante de BPA previo en V. No nuevo job, gastos, Railway, ni cambio de producción. NO_PROMOTION.


### 2026-11-26 — Recuperación directa de BPA: primer bloque cohorte 2021

- HEAD entrada b36ee3a6b87fa0b32a2ae1579d25041a58b4d6a7; leídos PROJECT_STATE y roadmap. Orden congelado, sin consultar outcomes: CTSH PEG ALGN CZR CSX GPN NRG ECL ILMN ANTM EMN RMD GNRC LYV y recuperación de V (faltante de BPA en JSON). 14 nombres nuevos y uno existente completado. BPA diluido GAAP anual total y comparativo original del documento (USD por acción), no TTM ni adjusted; V clase A explícita por coexistencia de clases, no implica capitalización certificada. RMD FY junio, ILMN FY terminado 2021-01-03, V FY septiembre. Mes/año de filing cuando no se verificó Accepted. Se preserva comparativo del documento, no se afirma vintage definitivo; CSX base 10-K anterior al split 3:1 de junio 2021 (ratio invariante, no usar BPA nominal para PER sin ajustar a fecha de decisión). CZR exhibit corregido anterior al corte, cambio de perímetro por fusión 2020; crecimiento no orgánico. RMD comparativo 4.27 corroborado en https://www.sec.gov/Archives/edgar/data/943819/000094381920000013/rmd-20200630x10k.htm. No mezclar fuentes de outcomes.
- ticker|fin fiscal|BPA actual|BPA previo|crecimiento% o ND|publicación|fuente:
  CTSH|2020-12-31|2.57|3.29|-21.8845|2021-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1058290/000105829021000031/ctsh-20201231.htm
  PEG|2020-12-31|3.76|3.33|12.9129|2021-02 (10-K)|https://www.sec.gov/Archives/edgar/data/788784/000078878421000007/pseg-20201231.htm
  ALGN|2020-12-31|22.41|5.53|305.2441|2021-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1097149/000109714921000007/algn-20201231.htm
  CZR|2020-12-31|-13.5|1.03|-1410.6796|2021-02 (corrected exhibit)|https://www.sec.gov/Archives/edgar/data/1590895/000159089521000082/q42020aex991x2020q4ceiearn.htm
  CSX|2020-12-31|3.6|4.17|-13.6691|2021-02 (10-K)|https://www.sec.gov/Archives/edgar/data/277948/000027794821000014/csx-20201231.htm
  GPN|2020-12-31|1.95|2.16|-9.7222|2021-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/1123360/000112336021000009/R2.htm
  NRG|2020-12-31|2.07|16.81|-87.6859|2021-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/1013871/000101387121000005/R131.htm
  ECL|2020-12-31|-4.2|5.41|-177.6340|2021-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/31462/000155837021001916/R2.htm
  ILMN|2021-01-03|4.45|6.74|-33.9763|2021-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/1110803/000111080321000015/R4.htm
  V|2021-09-30|5.63|4.89|15.1329|2021-11-18 (10-K, class A)|https://www.sec.gov/Archives/edgar/data/1403161/000140316121000060/v-20210930.htm
  ANTM|2020-12-31|17.98|18.47|-2.6530|2021-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1156039/000115603921000012/antm-20201231.htm
  EMN|2020-12-31|3.5|5.48|-36.1314|2021-02 (10-K detail)|https://www.sec.gov/Archives/edgar/data/915389/000091538921000016/R73.htm
  RMD|2021-06-30|3.24|4.27|-24.1218|2021-08-05 (exhibit; comparator also in prior 10-K)|https://www.sec.gov/Archives/edgar/data/943819/000119312521237704/d189129dex991.htm
  GNRC|2020-12-31|5.48|4.03|35.9801|2021-02 (10-K)|https://www.sec.gov/Archives/edgar/data/1474735/000143774921003793/gnrc20201231_10k.htm
  LYV|2020-12-31|-8.12|-0.02|ND|2021-03 (10-K)|https://www.sec.gov/Archives/edgar/data/1335258/000133525821000009/lyv-20201231.htm
- Cobertura nominal siguiendo recuento previo: 14 crecimientos calculables adicionales de 15 pares (LYV prior negativo). 2021: 26/40 nombres con par o extracción previa, 25/40 crecimiento definido. 2018: 40/40 datos, 35/40 crecimiento. Total 66/80 nombres, 60/80 crecimiento (75%). No equivale a panel PIT certificado. Quedan HWM ARE GPC LVS LNC A EPAM ADM NWSA ACN EMR HPE JCI? Revisión orden exacto: HWM JCI ARE GPC LVS LNC HON A EPAM ADM NWSA ACN EMR HPE (14). No retuning, no promoción.
- ALGN: estado consolidado del 10-K 2020 líneas de ingresos/gastos muestra operating income 387.171M vs 542.493M (-28.63%), beneficio fiscal 1396.939M en 2020 frente a gasto 112.347M en 2019; BPA +305.24%, ventas 2471.941M/2406.796M. No equiparar al crecimiento operativo. Conservar datos sin sustituir métrica original; tratamiento de excepcionales requiere diseño previo independiente. No se han ejecutado pruebas económicas, cambiado código ni contratado servicios.


### 2026-11-26 — Cierre nominal de la muestra de 80 empresas: BPA anual

- HEAD entrada 85e761ca034863a8dd5c2b0405af3fb1b113050d; leídos PROJECT_STATE y roadmap. Últimos 14 tickers en orden congelado, sin acceder a outcomes durante extracción. Fuente directa: SEC 10-K / exhibits originales / comunicados del emisor publicados antes del 2021-12-31; no TTM, no adjusted. Mantener comparativos dentro del documento. Fecha exacta sólo cuando verificada; fechas mensuales aproximadas. HWM BPA total reconstruido 259M/439.296141M y 477M/462.827223M redondeados a dos decimales; no suma de EPS continuing/discontinued, que pueden redondear distinto; fila provisional. EPAM 10-K indica 5.60/4.53, proxy 2021 (000119312521145153) presenta 6.34/5.42 etiquetados GAAP; se prefiere 10-K y se conserva discrepancia para auditoría. GPC se utiliza total, no continuing. A comunicado preliminar. No afirmar último vintage certificado.
- ticker|end|BPA actual|BPA previo|growth% o ND|publicación|tipo|URL:
  HWM|2020-12-31|0.59|1.03|-42.718447|2021-02-03|total derived from net income available to common / diluted shares; not sum of components|https://www.howmet.com/press-release/2021-02-03/howmet-aerospace-reports-fourth-quarter-2020-and-full-year-2020-results/
  JCI|2021-09-30|2.27|0.84|170.238095|2021-11|10-K|https://www.sec.gov/Archives/edgar/data/833444/000083344421000046/jci-20210930.htm
  ARE|2020-12-31|6.01|3.12|92.628205|2021-02|10-K|https://www.sec.gov/Archives/edgar/data/1035443/000103544321000044/R82.htm
  GPC|2020-12-31|-0.2|4.24|-104.716981|2021-02|exhibit total|https://www.sec.gov/Archives/edgar/data/40987/000004098721000006/gpc-earn4q20.htm
  LVS|2020-12-31|-2.21|3.5|-163.142857|2021-01|issuer release|https://www.sands.com/news/press/las-vegas-sands-reports-fourth-quarter-2020-results/
  LNC|2020-12-31|2.56|4.38|-41.552511|2021-02-03|exhibit|https://www.sec.gov/Archives/edgar/data/59558/000005955821000007/lnc-20210203xex99_1.htm
  HON|2020-12-31|6.72|8.41|-20.095125|2021-02|10-K|https://www.sec.gov/Archives/edgar/data/773840/000077384021000015/R23.htm
  A|2021-10-31|3.94|2.3|71.304348|2021-11-22|preliminary exhibit|https://www.sec.gov/Archives/edgar/data/1090872/000109087221000022/exhibit991-q421pressrelease.htm
  EPAM|2020-12-31|5.6|4.53|23.620309|2021-02|10-K; proxy conflicts, prefer audited|https://www.sec.gov/Archives/edgar/data/1352010/000135201021000010/epam-20201231.htm
  ADM|2020-12-31|3.15|2.44|29.098361|2021-02|10-K|https://www.sec.gov/Archives/edgar/data/7084/000000708421000008/adm-20201231.htm
  NWSA|2021-06-30|0.56|-2.16|ND|2021-08|10-K|https://www.sec.gov/Archives/edgar/data/1564708/000156470821000029/R91.htm
  ACN|2021-08-31|9.16|7.89|16.096324|2021-10|10-K|https://www.sec.gov/Archives/edgar/data/1467373/000146737321000229/R10.htm
  EMR|2021-09-30|3.82|3.24|17.901235|2021-11-15|10-K|https://ir.emerson.com/sec-filings/all-sec-filings/content/0000032604-21-000038/emr-20210930.htm
  HPE|2021-10-31|2.58|-0.25|ND|2021-12-10|10-K|https://www.sec.gov/Archives/edgar/data/1645590/000164559021000068/hpe-20211031.htm
- Rectificación PPG conocida antes del corte 2018: 10-K/A de junio 2018, https://www.sec.gov/Archives/edgar/data/79879/000007987918000039/R17.htm: 6.18/3.27, crecimiento 88.990826%; se preserva 6.17/3.28 original y se usa en sensibilidad causal alternativa. No datos futuros.
- Cobertura nominal 80/80 identidades con datos, 72/80 crecimiento definido (35/40 2018, 37/40 2021); 8 denominadores previos no positivos (2018 SLB AIG AES VRTX FCX; 2021 LYV NWSA HPE). No asignar N/D a cero ni tratar ausencia como pérdida. No equivale a validación PIT certificada de cada cifra ni a panel completo de valoración. Antes del cruce: separar análisis descriptivo por cohorte, crecimiento >0 vs <=0 entre valores definidos, y categoría pérdida→beneficio sin porcentaje; no seleccionar umbrales adicionales por resultado. Mantener faltantes de precio y no sustituir. Sólo diagnóstico CONSUMED, no promoción. Sin nuevas cuentas, Railway, cambios de producción o jobs.


### 2026-11-26 — BPA de las 80 empresas: cruce económico descriptivo completo sobre muestra consumida

- Se releyó el panel de BPA de las cuatro recuperaciones documentales más el último bloque del estado anterior, sin alterar selección; se reextrajeron 14 JSON por accession/filed/form/duración 350–380d desde daggerok/fundamentals@e775590c0daef2be0c1a7115a2a3fea8b358a5a7: 13 pares coincidentes con cifras previas, D ambiguo/ausente con ese tag en mirror; reconciliado con 10-K original https://www.sec.gov/Archives/edgar/data/715957/000156459021008442/R46.htm, -0.57/1.62, no imputar cero. Total 80/80 pares, 72 crecimientos definidos. Fuentes mixtas, revisiones y consolidación no auditadas de forma exhaustiva; HWM estimado a partir de numerador/denominador redondeados; no certificación PIT. PPG revisión pre-corte no cambia grupo de signo.
- Se recuperaron todos los 80 CSV de AndyLongest/HistoricalIndexPrices@bdb5c01084b314a94edfad155547d9373d0d8191, paths data/sp500/constituents/{ticker}/prices_daily.csv; se recalculó retorno open 2019-01-02 / close 2021-12-31 (757 sesiones) y open 2022-01-03 / close 2024-12-31 (753), estrictamente positivo OHLC coherente y orden, USD, ticker exacto, base split_and_dividend_adjusted, has_ohlcv. Muestra estricta 67/80 con 252 barras anteriores y señal exacta, idéntica cobertura previa. Sensibilidad pertinente a BPA (no necesita warmup técnico) incorpora 6 recorridos completos BR FTNT KEYS CZR GNRC EPAM previamente excluidos por warmup, criterios de precios iguales. 73/80 recorridos exactos de la fuente, no mezclar aproximaciones de fuentes externas para faltantes; faltan SLG DRE TIF ABC ANTM ILMN LNC. No asumir quiebra ni reemplazar. No certificación de calendario sesión por sesión ni splits/ajustes; fuente STATIC_REFERENCE con sesgo potencial por pertenencia histórica. Sin costes, FX, fiscalidad ni replay de cartera.
- Contraste descriptivo fijado por signo antes del cálculo: crecimiento positivo vs no positivo (prior>0); transición pérdida→beneficio y restantes prior<=0 por separado. Sin corte nuevo, sin promoción. Retornos brutos, media/mediana, positivos, duplicaciones, pérdidas; beatApproxCalendarTR usa referencia S&P500 TR calendario aproximada +100.3811%/+29.2943%, NO mismo NEXT_OPEN ni structural core comparable, no benchmark de promoción.
- Métricas exactas JS: {"2018":{"strict":{"GROWTH_POSITIVE":{"total":23,"n":19,"mean":79.15069931578947,"median":74.150047,"win":16,"beatApproxCalendarTR":6,"doubles":6,"losses":3},"GROWTH_NONPOSITIVE":{"total":12,"n":9,"mean":86.28607666666667,"median":88.252243,"win":9,"beatApproxCalendarTR":4,"doubles":4,"losses":0},"LOSS_TO_PROFIT":{"total":2,"n":2,"mean":182.5327585,"median":182.5327585,"win":2,"beatApproxCalendarTR":1,"doubles":1,"losses":0},"PRIOR_LOSS_OTHER":{"total":3,"n":3,"mean":46.837425333333336,"median":60.220095,"win":2,"beatApproxCalendarTR":0,"doubles":0,"losses":1}},"expanded":{"GROWTH_POSITIVE":{"total":23,"n":21,"mean":87.82607676190476,"median":76.151614,"win":18,"beatApproxCalendarTR":8,"doubles":8,"losses":3},"GROWTH_NONPOSITIVE":{"total":12,"n":10,"mean":120.0634178,"median":97.19589300000001,"win":10,"beatApproxCalendarTR":5,"doubles":5,"losses":0},"LOSS_TO_PROFIT":{"total":2,"n":2,"mean":182.5327585,"median":182.5327585,"win":2,"beatApproxCalendarTR":1,"doubles":1,"losses":0},"PRIOR_LOSS_OTHER":{"total":3,"n":3,"mean":46.837425333333336,"median":60.220095,"win":2,"beatApproxCalendarTR":0,"doubles":0,"losses":1}}},"2021":{"strict":{"GROWTH_POSITIVE":{"total":15,"n":13,"mean":-1.2212226923076912,"median":-11.233748,"win":6,"beatApproxCalendarTR":4,"doubles":0,"losses":7},"GROWTH_NONPOSITIVE":{"total":22,"n":18,"mean":29.189234055555556,"median":9.629718,"win":10,"beatApproxCalendarTR":8,"doubles":2,"losses":8},"LOSS_TO_PROFIT":{"total":2,"n":2,"mean":36.81698,"median":36.81698,"win":2,"beatApproxCalendarTR":1,"doubles":0,"losses":0},"PRIOR_LOSS_OTHER":{"total":1,"n":1,"mean":7.388676,"median":7.388676,"win":1,"beatApproxCalendarTR":0,"doubles":0,"losses":0}},"expanded":{"GROWTH_POSITIVE":{"total":15,"n":15,"mean":-9.146142533333329,"median":-13.741207,"win":6,"beatApproxCalendarTR":4,"doubles":0,"losses":9},"GROWTH_NONPOSITIVE":{"total":22,"n":19,"mean":24.271228999999998,"median":3.467174,"win":10,"beatApproxCalendarTR":8,"doubles":2,"losses":9},"LOSS_TO_PROFIT":{"total":2,"n":2,"mean":36.81698,"median":36.81698,"win":2,"beatApproxCalendarTR":1,"doubles":0,"losses":0},"PRIOR_LOSS_OTHER":{"total":1,"n":1,"mean":7.388676,"median":7.388676,"win":1,"beatApproxCalendarTR":0,"doubles":0,"losses":0}}}}
- Filas reproducibles cohort|ticker|BPA actual|previo|growth% o ND|grupo|retorno estricto%|retorno ampliado%|status:
  2018|PSA|6.73|6.81|-1.174743|GROWTH_NONPOSITIVE|106.139543|106.139543|FULL_WITH_WARMUP
  2018|GM|-2.6|6|-143.333333|GROWTH_NONPOSITIVE|88.252243|88.252243|FULL_WITH_WARMUP
  2018|FCX|1.25|-3.16|ND|LOSS_TO_PROFIT|328.845681|328.845681|FULL_WITH_WARMUP
  2018|FFIV|7.32|6.5|12.615385|GROWTH_POSITIVE|54.693725|54.693725|FULL_WITH_WARMUP
  2018|MGM|3.35|1.92|74.479167|GROWTH_POSITIVE|93.216361|93.216361|FULL_WITH_WARMUP
  2018|SLB|-1.08|-1.24|ND|PRIOR_LOSS_OTHER|-6.125268|-6.125268|FULL_WITH_WARMUP
  2018|TSN|8.19|4.79|70.981211|GROWTH_POSITIVE|76.151614|76.151614|FULL_WITH_WARMUP
  2018|ALLE|2.85|2.36|20.762712|GROWTH_POSITIVE|74.150047|74.150047|FULL_WITH_WARMUP
  2018|SLG|0.87|2.34|-62.820513|GROWTH_NONPOSITIVE|ND|ND|MISSING
  2018|SHW|18.67|11.99|55.713094|GROWTH_POSITIVE|178.469029|178.469029|FULL_WITH_WARMUP
  2018|CHD|2.9|1.75|65.714286|GROWTH_POSITIVE|63.181351|63.181351|FULL_WITH_WARMUP
  2018|BR|3.56|2.7|31.851852|GROWTH_POSITIVE|ND|102.884193|FULL_NO_WARMUP
  2018|FIS|3.93|1.72|128.488372|GROWTH_POSITIVE|11.868847|11.868847|FULL_WITH_WARMUP
  2018|TPR|1.38|2.09|-33.971292|GROWTH_NONPOSITIVE|31.984175|31.984175|FULL_WITH_WARMUP
  2018|HCA|5.95|7.3|-18.493151|GROWTH_NONPOSITIVE|114.661627|114.661627|FULL_WITH_WARMUP
  2018|FTNT|0.18|0.18|0.000000|GROWTH_NONPOSITIVE|ND|424.059488|FULL_NO_WARMUP
  2018|CCI|1.01|0.95|6.315789|GROWTH_POSITIVE|113.29365|113.29365|FULL_WITH_WARMUP
  2018|PSX|9.85|2.92|237.328767|GROWTH_POSITIVE|-2.90095|-2.90095|FULL_WITH_WARMUP
  2018|NUE|4.1|2.48|65.322581|GROWTH_POSITIVE|144.443019|144.443019|FULL_WITH_WARMUP
  2018|GE|-0.72|0.89|-180.898876|GROWTH_NONPOSITIVE|66.650065|66.650065|FULL_WITH_WARMUP
  2018|NI|0.39|1.02|-61.764706|GROWTH_NONPOSITIVE|20.324434|20.324434|FULL_WITH_WARMUP
  2018|GD|9.56|8.29|15.319662|GROWTH_POSITIVE|45.103929|45.103929|FULL_WITH_WARMUP
  2018|AIG|-6.54|-0.78|ND|PRIOR_LOSS_OTHER|60.220095|60.220095|FULL_WITH_WARMUP
  2018|DRE|4.56|0.88|418.181818|GROWTH_POSITIVE|ND|ND|MISSING
  2018|COO|2.81|7.52|-62.632979|GROWTH_NONPOSITIVE|66.640068|66.640068|FULL_WITH_WARMUP
  2018|MTD|14.24|14.22|0.140647|GROWTH_POSITIVE|204.443212|204.443212|FULL_WITH_WARMUP
  2018|ULTA|8.96|6.52|37.423313|GROWTH_POSITIVE|71.836966|71.836966|FULL_WITH_WARMUP
  2018|CCL|4.44|3.59|23.676880|GROWTH_POSITIVE|-56.688083|-56.688083|FULL_WITH_WARMUP
  2018|KEYS|0.86|0.56|53.571429|GROWTH_POSITIVE|ND|237.600132|FULL_NO_WARMUP
  2018|ZTS|1.75|1.65|6.060606|GROWTH_POSITIVE|193.87423|193.87423|FULL_WITH_WARMUP
  2018|TIF|2.96|3.55|-16.619718|GROWTH_NONPOSITIVE|ND|ND|MISSING
  2018|WY|0.77|1.39|-44.604317|GROWTH_NONPOSITIVE|116.37845|116.37845|FULL_WITH_WARMUP
  2018|HRL|1.86|1.57|18.471338|GROWTH_POSITIVE|22.844766|22.844766|FULL_WITH_WARMUP
  2018|PPG|6.17|3.28|88.109756|GROWTH_POSITIVE|79.399642|79.399642|FULL_WITH_WARMUP
  2018|IT|0.04|2.31|-98.268398|GROWTH_NONPOSITIVE|165.544085|165.544085|FULL_WITH_WARMUP
  2018|ALK|8.3|6.54|26.911315|GROWTH_POSITIVE|-10.6545|-10.6545|FULL_WITH_WARMUP
  2018|AES|-1.76|-1.72|ND|PRIOR_LOSS_OTHER|86.417449|86.417449|FULL_WITH_WARMUP
  2018|ABC|7.53|1.64|359.146341|GROWTH_POSITIVE|ND|ND|MISSING
  2018|SBAC|0.86|0.61|40.983607|GROWTH_POSITIVE|147.136432|147.136432|FULL_WITH_WARMUP
  2018|VRTX|1.04|-0.46|ND|LOSS_TO_PROFIT|36.219836|36.219836|FULL_WITH_WARMUP
  2021|CTSH|2.57|3.29|-21.884498|GROWTH_NONPOSITIVE|-8.95629|-8.95629|FULL_WITH_WARMUP
  2021|VRSN|7.07|5.15|37.281553|GROWTH_POSITIVE|-18.042136|-18.042136|FULL_WITH_WARMUP
  2021|CHTR|15.4|7.45|106.711409|GROWTH_POSITIVE|-46.671336|-46.671336|FULL_WITH_WARMUP
  2021|PEG|3.76|3.33|12.912913|GROWTH_POSITIVE|39.873737|39.873737|FULL_WITH_WARMUP
  2021|ALGN|22.41|5.53|305.244123|GROWTH_POSITIVE|-68.229468|-68.229468|FULL_WITH_WARMUP
  2021|CZR|-13.5|1.03|-1410.679612|GROWTH_NONPOSITIVE|ND|-64.252862|FULL_NO_WARMUP
  2021|CSX|3.6|4.17|-13.669065|GROWTH_NONPOSITIVE|-10.324891|-10.324891|FULL_WITH_WARMUP
  2021|GPN|1.95|2.16|-9.722222|GROWTH_NONPOSITIVE|-15.240247|-15.240247|FULL_WITH_WARMUP
  2021|LIN|4.71|4.19|12.410501|GROWTH_POSITIVE|25.934484|25.934484|FULL_WITH_WARMUP
  2021|T|-0.75|1.89|-139.682540|GROWTH_NONPOSITIVE|48.14742|48.14742|FULL_WITH_WARMUP
  2021|COF|5.18|11.05|-53.122172|GROWTH_NONPOSITIVE|29.607943|29.607943|FULL_WITH_WARMUP
  2021|NRG|2.07|16.81|-87.685901|GROWTH_NONPOSITIVE|130.73339|130.73339|FULL_WITH_WARMUP
  2021|ECL|-4.2|5.41|-177.634011|GROWTH_NONPOSITIVE|3.467174|3.467174|FULL_WITH_WARMUP
  2021|ILMN|4.45|6.74|-33.976261|GROWTH_NONPOSITIVE|ND|ND|MISSING
  2021|V|5.63|4.89|15.132924|GROWTH_POSITIVE|48.681817|48.681817|FULL_WITH_WARMUP
  2021|ANTM|17.98|18.47|-2.652951|GROWTH_NONPOSITIVE|ND|ND|MISSING
  2021|CPRT|3.9|2.93|33.105802|GROWTH_POSITIVE|51.324985|51.324985|FULL_WITH_WARMUP
  2021|EMN|3.5|5.48|-36.131387|GROWTH_NONPOSITIVE|-16.498532|-16.498532|FULL_WITH_WARMUP
  2021|RTX|-2.59|6.41|-140.405616|GROWTH_NONPOSITIVE|44.509169|44.509169|FULL_WITH_WARMUP
  2021|JPM|8.88|10.72|-17.164179|GROWTH_NONPOSITIVE|63.09754|63.09754|FULL_WITH_WARMUP
  2021|RMD|3.24|4.27|-24.121780|GROWTH_NONPOSITIVE|-9.135442|-9.135442|FULL_WITH_WARMUP
  2021|GNRC|5.48|4.03|35.980149|GROWTH_POSITIVE|ND|-56.198091|FULL_NO_WARMUP
  2021|LYV|-8.12|-0.02|ND|PRIOR_LOSS_OTHER|7.388676|7.388676|FULL_WITH_WARMUP
  2021|HWM|0.59|1.03|-42.718447|GROWTH_NONPOSITIVE|245.086415|245.086415|FULL_WITH_WARMUP
  2021|JCI|2.27|0.84|170.238095|GROWTH_POSITIVE|4.391368|4.391368|FULL_WITH_WARMUP
  2021|ARE|6.01|3.12|92.628205|GROWTH_POSITIVE|-50.708363|-50.708363|FULL_WITH_WARMUP
  2021|GPC|-0.2|4.24|-104.716981|GROWTH_NONPOSITIVE|-10.253163|-10.253163|FULL_WITH_WARMUP
  2021|LVS|-2.21|3.5|-163.142857|GROWTH_NONPOSITIVE|38.507219|38.507219|FULL_WITH_WARMUP
  2021|PLD|2.01|2.46|-18.292683|GROWTH_NONPOSITIVE|-31.677867|-31.677867|FULL_WITH_WARMUP
  2021|LNC|2.56|4.38|-41.552511|GROWTH_NONPOSITIVE|ND|ND|MISSING
  2021|HON|6.72|8.41|-20.095125|GROWTH_NONPOSITIVE|15.792262|15.792262|FULL_WITH_WARMUP
  2021|A|3.94|2.3|71.304348|GROWTH_POSITIVE|-13.741207|-13.741207|FULL_WITH_WARMUP
  2021|EPAM|5.6|4.53|23.620309|GROWTH_POSITIVE|ND|-65.118152|FULL_NO_WARMUP
  2021|ADM|3.15|2.44|29.098361|GROWTH_POSITIVE|-19.273416|-19.273416|FULL_WITH_WARMUP
  2021|NWSA|0.56|-2.16|ND|LOSS_TO_PROFIT|26.705029|26.705029|FULL_WITH_WARMUP
  2021|ACN|9.16|7.89|16.096324|GROWTH_POSITIVE|-11.233748|-11.233748|FULL_WITH_WARMUP
  2021|C|4.72|8.04|-41.293532|GROWTH_NONPOSITIVE|29.868274|29.868274|FULL_WITH_WARMUP
  2021|EMR|3.82|3.24|17.901235|GROWTH_POSITIVE|41.817388|41.817388|FULL_WITH_WARMUP
  2021|D|-0.57|1.62|-135.185185|GROWTH_NONPOSITIVE|-21.324161|-21.324161|FULL_WITH_WARMUP
  2021|HPE|2.58|-0.25|ND|LOSS_TO_PROFIT|46.928931|46.928931|FULL_WITH_WARMUP
- Diagnóstico sobre observaciones históricas ya consumidas, no inferencia ni prueba de estrategia. No cambiar LEGACY, no gastar, no pedir intervención del usuario. No confundir crecimiento EPS, rentabilidad absoluta, rentabilidad relativa ni valor económico de política. Cierre descriptivo BPA; fundamentales completos y valoración causal siguen abiertos por falta de panel SEC completo y nominal price/share basis. No repetir tuning ni proponer política sin preregistro fresh.


### 2026-12-02 — Auditoría de nuevas fuentes históricas de precios

- HEAD de entrada 5f2481619bb4ae2c1e7d8d7346afb76c58e056a8. Candidato Johnbrick123/sp500-data@25b21604fdd167824c32370070232971c0391de0: README declara 12.285.625 barras y membresía histórica, pero no se han recuperado los parquet ni verificado los resultados del autor. LICENSE no encontrado en dicho commit; derechos de reutilización de datos de terceros no acreditados. El fichero release/data/prices.parquet es mutable, no queda fijado por SHA del código. No importar ni redistribuir sin comprobar derechos, hash del snapshot y procedencia. tenicho/data-cleaning declara panel Sharadar pero datos gitignored y requiere credenciales proveedor; no alternativa gratuita acreditada.
- Riesgos concretos del primer candidato: close mezcla bases según proveedor; compute_adjusted.py usa fuente modal por serie para splits y overrides; comprobar tramos splice/patch por separado. README indica 3.019 member-days sin negociación y exit_gaps.csv con liquidaciones posteriores; no ejecutar a precios arrastrados, ni confundir salida índice con liquidación. Antes de 1996 no OHLCV completo. No usar adj_close para capitalización nominal; exigir conciliación con historicalValuationBasisCheck.mjs. No considerar datos REAL certificados ni master PIT completo por documentación de tercero.
- Prueba efectiva curl -IL al asset GitHub y getent data.sec.gov: DNS no disponible en contenedor chat. Sin bytes ni nueva evidencia económica. No repetir familia precio-volumen (STOP previo), no retuning. Siguiente acción material: acceso autorizado a datos originales y colector SEC existente en runtime local; no crear otro job, pantalla o motor. LEGACY intacto. SOURCE_CANDIDATE_NOT_APPROVED / NETWORK_BLOCKED / NO_PROMOTION.


### 2026-12-02 — SEC real: cobertura y contraste descriptivo de cohortes consumidas
- Recibido JSON de ejecución local del colector existente, SHA256 88423b9b00a81d0ec6912119ccc654a531199ba96630396c6967602480e71db0; generatedAt 2026-12-02T10:33:54.887Z. 80/80 EXTRACTED_PARTIAL. 25/25 self-tests locales reportados por usuario. No errores de fechas filed >= cut en hechos extraídos ni shares. No certifica identidad/clase ni universo completo. No sustituir faltantes por cero.
- Cobertura actual/pares: assets 80/80, liabilities 55/55, equity 68/68, cash 71/71, longDebt 38/31, ingresos al menos una etiqueta con par 73, operatingIncome 59/59, netIncome 71/71, pretax 50/50, incomeTax 0/0, CFO 70/70, CAPEX 58/58, EPS 77/76; shares 74. Edad mediana del cierre anual 365 días. No TTM. Sin nominal price/share basis certificado.
- Diagnóstico Python sobre retornos expandidos ya publicados arriba, join ticker (80 únicos), excluir financials y real_estate, faltantes fuera, ordenar ascendente por métrica y ticker, grupo inferior floor(n/2), superior resto. Métricas: NI/assets, (OI-OI_prior)/assets, (CFO-CAPEX)/assets, -liabilities/assets, EPS/EPS_prior-1 sólo prior positivo. Media retorno % superior/inferior (n superior/inferior), 2018 y 2021 respectivamente: ROA 87.07/87.01 (13/13), -7.67/31.39 (13/13); OI cambio 117.22/71.03 (12/11), -6.45/33.28 (12/11); FCF/assets 85.96/65.27 (10/9), -2.43/25.82 (11/11); -liabilities/assets 74.14/176.34 (11/10), -11.07/31.93 (9/9); EPS growth 86.97/109.20 (13/13), -10.40/10.80 (13/13). Descriptivo no inferencial ni económico ejecutable; no ventaja consistente, no promoción ni retuning. Estas definiciones explícitas sustituyen cifras informales previas del chat.
- Referencia Digrin mensual no certificada: GM diciembre 2018 real 33.45 USD vs adjusted 30.46; SHW 393.46 vs 122.60 (páginas /stocks/detail/{ticker}/price consultadas 2026-12-02). Ajustados cambian por snapshot. FAQ proveedor reconoce errores de splits. No afirmar independencia de Yahoo ni día exacto sólo por etiqueta mensual. Pendiente corroboración independiente, identidad/clase y acciones corporativas; no calcular market cap certificado. LEGACY intacto.


### 2026-12-02 — Diagnóstico de ganadores/perdedores y concordancia operativa (sin nuevos proveedores)
- HEAD de entrada dd35313392e88d1608a48999d713bd9724596142. Recalculado en Python sobre JSON SEC recibido (SHA256 verificado 88423b9b00a81d0ec6912119ccc654a531199ba96630396c6967602480e71db0) y retorno expandido del cuadro de 80 tickers previo. 73 retornos (36/37); excluyendo financials y real_estate quedan 30/30. No nuevas descargas, cuentas, ni estimaciones de precio nominal.
- Retornos acumulados brutos 2018/2021 cohortes: media 99.850752%/11.045158%, mediana 75.150830%/-2.744558%, positivos 26/30 y 15/30. Tercil superior/inferior retrospectivo (10/10): medias 209.482470%/13.480206% y 71.363368%/-38.934936%. No son carteras seleccionables ex ante.
- Medianas de fundamentales tercil ganador/perdedor, % (n disponibles ganador/perdedor): ROA 2018 8.32/7.87 (7/10), 2021 2.28/3.27 (9/8); EPS growth con EPS previo positivo 6.06/13.97 (9/8), -87.69/32.54 (7/10); FCF/assets 14.16/10.47 (4/7), 5.05/11.31 (7/8); liabilities/assets 73.90/48.90 (9/4), 68.74/58.50 (5/8); asset growth 6.96/6.22 (10/10), 7.42/12.10 (10/10); cash/assets 7.69/5.74 (10/9), 9.52/9.35 (9/10). Spearman liabilities/assets frente a retorno 0.490 (n21), 0.106 (n18); no evidencia para premiar deuda/pasivos, faltantes y composición sectorial.
- Contraste exploratorio conjunto sin thresholds ajustados: signo de cambio anual en operatingIncome y CFO (cero incluido en no mejora), sólo ambos pares disponibles y retorno. 2018 n19: ambos mejoran n9 media 151.268%, mediana 88.252%, positivos 9/9; sólo OI n2 media 47.237%, 2/2; sólo CFO n7 media 53.018%, 5/7; ninguno n1 retorno 165.544%. 2021 n20: ambos mejoran n8 media -14.504%, mediana -17.533%, positivos 2/8; sólo OI n4 media 64.446%, 2/4; sólo CFO n2 media 60.889%, 1/2; ninguno n6 media 3.159%, 4/6. No evidencia estable para regla conjunta anual de mejora; muestra consumida, celdas pequeñas, retornos USD brutos, sin ajuste benchmark ni ejecución fiscal. STOP para promoción de estos diagnósticos; no invertir retrospectivamente el signo ni ajustar parámetros sobre estas muestras.
- Decisión del usuario: no más cuentas, suscripciones ni nuevas búsquedas masivas de fuentes. Priorizar información existente, separar señal de política económica, futura evaluación de contexto de mercado/valoración sólo con datos defendibles y muestra independiente. No atribuir la inversión de resultados a valoración o régimen como causalidad demostrada. CORE/LEGACY intacto; no cambios de código ni nuevos jobs.


### 2026-12-02 — Forward Risk collector: technical repair, R2 write lock
- Entrada 78c1962095d822afa622eb4b8ba08fd3e373e550. Estado durable R2 blob 3446da76a37a9d85626dc3795fb6a21091b43dd2, 0 observaciones, sin outcomes abiertos. Sello original y estado remoto preservados. R2 ya no puede ejecutarse directamente: bloqueo explícito antes de cualquier acceso a mercado o persistencia; no se cambia fingerprint ni se pretende PASS del seal R2. Job existente permanece PARKED.
- Código: helper de integridad integrado en el colector existente. Consulta anchor hasta min(today, fin+14 días) para materializar última sesión; ventana de información original no cambia. Exige contexto disponible, cobertura exacta de IDs, datos REAL aceptados con fecha exacta y entrada de gate para todos los activos antes de persistir una sesión. Si falla, no se escribe. Añadidas pruebas unitarias de calendario, cobertura, fuente, fecha y contexto. Política LEGACY y scores V5/V7 intactos.
- Commits técnicos d372c264713c4fe076dc4df2c7775d29da8944d6, c6d1f0a815c09b314fdee155dfa249a75d6172ce, 7f116996da5d4f8f70827323f8f6c31095f09067. Pruebas añadidas pero no ejecutadas en runtime; falta tsc y comprobación causal de scores por prefijo, nuevo protocolo prospectivo con estado separado, seal y wiring del mismo job. No abrir mercado ni outcomes hasta completar esos pasos. R2 original queda no promocionable; no reseal retrospectivo. No nuevas cuentas ni motor.


### 2026-12-02 — Forward Risk V8 · R3 technical successor sealed and wired (pre-open)
- Supersedes the R2 write-lock task above. Original R2 remains invalid for promotion due to seal drift and technical collector defects. Historical sealed checkout `611e6cf72786b8ec30a3f9d1e07dd1e32d7cfe6f`; original R2 seal untouched. Verified original durable remote blob `3446da76a37a9d85626dc3795fb6a21091b43dd2`, OPENED_COLLECTING, 0 observations; new R3 durable path did not exist. No market data or outcomes opened during this work.
- R3 is a technical prospective replacement, not a new economic strategy or parameter retuning. Frozen 2026-12-02, information window 2026-12-07 to 2027-06-16 inclusive (192 calendar days, same duration as R2). Identical ten assets, V8 max(V5,V7) and threshold 80, 63-session NEXT_OPEN downside >=5%, reach and predictive gates exactly inherited. No economic policy or production authority. CORE_ARCHITECTURE_V1 / LEGACY remain intact.
- Existing V5/V7 functions now accept explicit optional signalOnlyNextExecutionDate. Historical/default path unchanged. Score-only accepts the exact information-date prefix, next real session DATE only, no successor prices, no V4 confirmation/audits (not used by the V8 score), no future-label or episode evaluation. Existing R2 collector file is reused as the sole live runner; explicit --r3 required, old R2 direct command fails. Candidate scan uses the existing gate and exact information date. Complete ten-asset REAL sessions and both scores required; provider failure leaves the session missing. ALFRED archival gaps only if explicitly reported and entirely before fresh window; no substitution. EUNL real completed calendar days supply successor dates; batches max five sessions, oldest first; no pre-window backfill.
- R3 separate durable file `replay-results:validation-runs/phase6-forward-risk-context-stage-a-r3-state.json` and separate local cache; canonical repo/branch required. OPENED marker before market requests, SHA-256 chain, exact seal-byte hash in methodology fingerprint, strict session identities/order, context agreement, dates, signal/candidate input digests, macro coverage gaps, optimistic remote blob SHA. No R2 overwrite. Historical reconstruction is not contemporaneous timestamp proof; provider revisions, independent exchange-calendar coverage and source availability remain limitations.
- Existing ResearchValidationCenter job ID retained for compatibility, label updated to Fase 6 · Forward Risk V8 como contexto · R3; visible alongside the quick product check (two CURRENT jobs, no extra collector slot). Existing FRED_API_KEY and GITHUB_REPLAY_SYNC_TOKEN preflight; seal, session integrity, causal score parity, durable state, architecture, gate, parity, product surface and TypeScript precede collection. Before 2026-12-07 the runner returns WAITING_FOR_FROZEN_WINDOW and does not open market or durable sample. No new accounts, subscriptions, services or GitHub Actions.
- Final pre-open seal commit `a413f557eb8dbf8774060fd52d1fed9d6cec9621`. Seal manifest verified 29/29 Git blobs against exact committed sources; job definition readback equal. Pre-open seal correction records original R2 preserved, R3 state absent; freezes existing Stage A evaluator source and all-row/63-session maturity contract; no live outcome adapter yet and no evaluation until full window and maturity. No promotion. The R3 sample cannot be silently resealed after opening; unrelated future code drift in sealed sources fails closed.
- Executed isolated JS semantic checks derived from exact committed TS sources with type syntax removed (not full TS compilation): earlier collection integrity 12/12, V5/V7 score/components parity versus default on 3 explicitly synthetic fixtures 39/39, durable state contract 11/11 using a SHA-256 implementation verified against known vector, runtime static contract 233/233. Final pre-open correction changed only reporting and seal/guard, not score/state test logic. Verified 29/29 final manifest and job block. Full repository TypeScript and actual tsx guards remain pending locally; chat runtime DNS github.com unavailable, no live market access, no private runtime secrets. Run the existing R3 validation job to verify all guards/tsc before any live collection. PASS before opening is only technical readiness, not predictive PASS.


### 2026-12-24 — Architecture and UX refactor started
- Reference HEAD before refactor: 0c77014258989044091b7b584cd7d2cd475d510a. User authorized coordinated architecture and UI simplification; preserve all replay modes, cash flows, fees, tax, research reproducibility and LEGACY defaults. No changes to sealed R3 sources or job definition.
- First UI increment 2475d7ada53e9638dd1d2a9aaa6fef1b67cc4adc: existing decision and validation centers now have separate navigation views, both remain mounted under SecureAppGate to preserve state and running validation status. Existing Lab link preserved. No engine changes. Static source check only; TypeScript and browser verification pending.
- Architecture audit: replayRotationPolicyExperiment temporarily replaces PortfolioDecisionEngine.evaluate; replace with explicit scoped evaluator only after baseline parity fixtures and call-site inventory. Alerts need separate informational vs executable semantics. Do not remove legacy or portfolio lab before dependency audit. Existing historical replay outputs are reference evidence, not proof of parity after refactor. Remaining: baseline executable regression, explicit replay evaluator, functional/economic parity, alert coherence, UI consolidation (Inicio/Mi cartera/Oportunidades/Simulación/Investigación), dependency cleanup. No claim of completed refactor.

- 2026-12-24: removed global evaluator replacement in replayRotationPolicyExperiment; existing replay core accepts optional per-run evaluator as second argument, default binds canonical PortfolioDecisionEngine.evaluate. Research overlay body unchanged except baseline call and invocation wiring. Added static parity guard assertions. Commits 3705092d56d913732aad3c81bc01f65992d138e6, 9c5d996882e9a19130f25b41de7ec866bdf1c9f5, 2e226a2bb06a1a4adc71752f86874f4d2d1f41f3. Static patch checks passed; full TypeScript, actual regression fixtures and economic parity pending. No sealed R3 file modified. No production policy changes.

- 2026-12-24: 77/77 static architecture assertions checked against 22 files at 5afe7087dadebe8fe06db093f5fd4043027ad08e in three batches. Consolidated top-level navigation Inicio/Oportunidades/Simulación/Investigación; existing historical replay panel exposed directly, existing Lab link moved under Investigación. Existing decision and replay components remain mounted across navigation while scan/result available; no duplicate replay or motor. Commits bc3feac9fea138e1383bb271a0d2e934de98cf66, 3643ba2ad5da7740d39908e7492a975ccb499b20, aa6b69e95d11c8bb74c3911be5e7457e0e1b09a2. TypeScript/browser and economic regression remain pending; no sealed R3 source changed.

- User quick validation caught TS2554 at replayRotationPolicyExperiment.ts:622: public replay wrapper still accepted only one argument. Fixed in 6695f57314c2aa28a5a552e397fb8f36f891f890: wrapper derives optional evaluator type from core run signature and forwards it inside existing cash-context try/finally. No cash, tax or benchmark changes. Recompile required; not yet verified.

- User quick validation: TypeScript PASS after wrapper correction; currentCapitalAllocation guard failed at H2 identity on partial response missing provenance. Fixed nested optional access for provenance and metadata, retaining UNKNOWN/null rather than inferring REAL. Added two regression checks. Isolated JS execution of actual identity function (type syntax removed) passed both partial-response cases; full guard rerun pending. Commits ce83e6791872dbd478ba9159a78ed90af3a51243, 2bba79b5d2b7a3bb02503212321aa2056608d258. No economic policy or sealed R3 changes.

- 2026-12-24: user executed Producto · cierre rápido on corrected version 9d286b30e4086f3d20029139ff8090d6eeadc8d2; UI reports PASSED. Supplied log confirms TypeScript, allocation 52/52, candidate gate 49/49, causal dynamic replay and opt-in trace, core architecture, runtime, product surface 43/43, private user security and unique decision 20/20. Output truncated at execution plan heading but overall job PASSED. This is technical regression evidence, not historical economic equivalence or browser UX acceptance. R3 remains IDLE in supplied UI.

- 2026-12-24: split Inicio (headline executable plan, purchase registration, execution controls) and Mi cartera (portfolio state and operational history) using visibility within the same mounted MarketUtilityDashboard; legacy uncontrolled entry retains combined view. Five top-level navigation items. No decision or execution formula changed. Moved parity PASS log after appended assertions if present. Commits b744dc6765766f4cd9a6a5b577b77bfac528f098, c6459391def1c87ef8c1717b8ef4ae60c2edc484, 9d1086bc8843ec62345dcc95af5efe9cb3159460, 1bc90fc031f37db4d8d1f8a1dc0ba8088c7d726c. Exact patch checks only; quick validation and visual acceptance pending.

- User reported quick validation PASS after five-tab navigation split at 97a5ef8abe649af252cdd4e7d906a44d0bb275b0 (no detailed log supplied). Next UI increment 3ab81572e49d9f542a6a471cff24606f7dea7999: cash hurdle, risk and horizon remain editable in one collapsed settings section; actual liquidity and refresh remain visible. No decision logic changed. Visual and quick regression verification pending.

- Alert audit: server daily opportunity scanner uses configured default cash hurdle and static discovery universe; private portfolio management computes health, not canonical executable plan. Telegram previously used imperative ADD/REDUCE/EXIT labels. Clarified both message types as informational NO ORDEN, reduction percentage as health reference, and webhook executionAuthority NONE_INFORMATIONAL_SIGNAL. Commits d827143cafdef099be04be014e486b3bcba60b72, 79a5c14f71314b1328ec95aec9e186d68208d1a1. No changes to signal thresholds, deduplication, recipients or execution policy. Full server/client plan parity remains pending; do not claim alert engine unified. Quick regression pending.

- User reports Producto · cierre rápido PASS after compact settings and informational alert changes at eb28cc4852402bcf8e1549c6ffff8222ad2d323d. Detailed log not supplied. Actual Telegram delivery, visual acceptance and full historical economic parity remain unverified.

- Audited portfolio.html: portfolioMain mounts PortfolioLab, which imports independent PortfolioBacktestEngine, DeterministicPortfolioAllocator and RealPortfolioAnalytics. It is not dead code nor a canonical Custodia replay. Retained it under research with explicit experimental/non-Custodia label and in-page explanation; no deletion. Also made opt-in price-volume provenance lookup tolerate missing nested provenance, preserving null fail-closed behavior. Commits 08a209b5350cf14bb9504adb6b5e529e41b822d5, 0bb1d14f903053cf7cc2afdfe75751d0ae923f56, 4b755b5ad2d971075a77df858515022d9d46c2c2. Quick validation pending. Canonical historical economic parity remains open.

- Confirmed historicalReplayAudit.worker uses CORE_ARCHITECTURE_V1 experiment with LEGACY defaults; live wrapper and replay compose same shared gate/architecture but separately. Added nine deterministic same-input deep-equality checks to existing coreArchitectureV1 guard (bc61635638cf0f2e9ecb38f15a99d36967c91915), covering three risk profiles and three cash levels. Fixtures synthetic, not economic backtest; no policy change. Must execute guard before unifying entry; full historical execution parity remains pending.

- User reports quick PASS including nine same-input parity fixtures at b8c1949a7beb06a7712655efca3c70aac3ce35c5. Canonical CORE_ARCHITECTURE_V1 replay with both research policies LEGACY now calls evaluatePortfolioDecision directly, with optional scoped audit counters and gated observer to preserve existing core-selection evidence. Other experiments retain prior explicit composition. Commits 4dc06a444c899eba7de2b7abf2c5798a6f3a26fd, 2fdbee6cd3837e1db2d65e3777862c22f5462bef. No intended economic policy change; new integration needs quick regression and historical parity. Observer is read-only by convention, not runtime enforced.

- Updated stale static architecture assertion for optional counters and added explicit canonical LEGACY replay shared-entry assertions. Extended nine existing fixtures with audit callback invocation and full decision equality with/without audit. Commits 3bb43cd53b788ed10daabb5ceea1b8c895db8804, d1accb743a270ee13b21ce92e925a398f4c15257. Tests authored, not executed; quick validation required before further policy refactoring.

- Quick validation at 02e7d24144f4daa93f9fc51b320fc4c8c65afa77: TypeScript and preceding guards passed; coreArchitectureV1 failed at onGated comparison because expected replayGate was retained by reference through architecture application (shared warnings array gains architecture warning). Fixed test by deep-cloning intermediate expected gate before architecture, retaining final full equality and audit neutrality assertions. Test-only commit 1a4503e96e3449177ec7903f7d10eecdafff42b3. Rerun pending; no economic change.

- User quick run at 1f32cce8416ba78d7ecadce320df0d36b08113b2: TypeScript, allocation, candidate gate, replay, core architecture (including audit parity), runtime, surface closure and security PASS. ProductDecisionSurface failed stale exact string for CORE_GATE_V1. Updated both gate and architecture exact call assertions, independently evaluated all three wrapper assertions against actual committed source: 3/3 PASS. Test-only 8cfb784d7e98125612032a28103083b33da0261e; full rerun pending.

- User reports Producto · cierre rápido PASS at dfb34f2356e485d215976c0f32e758d811b39dde after both static guard corrections. Shared canonical replay entry technical regression accepted; full historical economic parity remains pending. GitDiagram screenshot still depicts legacy App.tsx and BacktestCenter.tsx as principal paths; it is not authoritative evidence of active runtime architecture.

- Added end-to-end economic regression to existing dynamicHistoricalReplay.unit.ts (a7157642b98c4b4fde3b2d1cca2a345135ce88d0): actual canonical adapter vs former explicit policy composition on existing deterministic synthetic test bars (mock REAL provenance in test harness only, not market evidence). Compares signals excluding auditExtensions, events, equity path, final wealth, fees and benchmarks, requires repeated decisions and actual execution. No new job or production changes. Execution pending; real-data historical parity remains unverified.

- User reports Producto · cierre rápido PASS at c2e8b9e288f45ff00458eedac3351bdbeb82ede3, including the deterministic end-to-end economic regression fixture. Detailed log not supplied. Real historical data parity, alert integration and obsolete code reachability remain pending.

- Added default-off real-data economic parity option to existing progressive replay, final checkpoint only. Same worker input cloned before canonical execution; former explicit composition uses same engine and data; checks signals excluding auditExtensions, events, equity, wealth, fees and benchmarks; rejects non-REAL provenance and HOLD_ONLY, mismatch fails checkpoint, PASS note displayed. No new job or provider. Commits c41294926500428a9bb7a0cdc70848fdeee25627, b6ec1e68b50bab657d44876fff11ab0d4f5897f7. TypeScript/runtime and actual real-data run pending. JSON comparison is exact serialization, not tolerance-based.

- 2026-12-24: user reports quick PASS and actual replay ECONOMIC_PARITY_PASS on 2021-01-01–2022-12-30, monthly, 10k EUR, 59/64 REAL instruments, 516 sessions, 24 decisions, 10 executions. Final 10509.326031551485 EUR, hold 10554.17, structural core 11534.51, DD -18.89% vs core -16.90%, fees 4 EUR. Same-input old composition/current entry equality confirmed for tested fields by worker. Published summary blob b333a1f7c9e7f42266c7e55f6d36e91d283b04d5. This is one consumed historical scenario, not general equivalence proof or promotion evidence. Alerts and obsolete code audit remain pending.

- Legacy reachability audit at 90a4238ef98ab22f009a7fef596759fccaf1566e: Vite inputs index.html (decisionMain), portfolio.html (experimental lab), legacy.html (redirect). Old src/main.tsx still mounted App directly despite no configured HTML entry. Replaced with compatibility import of decisionMain (641e285ecd47fdc9ae5fbb76ddb6098c38f168bc); no old components deleted. GitHub code search returned empty even for known BacktestCenter imports, so cannot certify repository-wide reachability using search. Quick regression pending; complete dependency inventory requires reliable local tracked-file traversal.

- User reports private-user guard failure at fbbbd4a64c368b05857016986296e9356b9b1537 (no detailed stack). Identified stale direct SecureAppGate assertion on compatibility bootstrap. Replaced with exact exclusive canonical import assertion and explicit rendered auth gate checks on both active entries. Three new source conditions checked against committed files: PASS. No auth runtime or permissions changed. Test commit 50ae613c1893710881a6b03f9db07e382d1e3361; full rerun pending.

- User reports quick product validation PASS at 5df4eeec3e91c012b38885a4d910c2ab86cec99d after compatibility bootstrap security guard correction. Legacy bootstrap retirement accepted by quick regression. Full dependency inventory and obsolete component removal remain pending; no files deleted.

- 2026-12-26: local deterministic regression confirmed old portfolio allocation fixtures expected purchases despite missing histories. Corrected tests with positive and negative synthetic controls (25/25) without changing LEGACY. Fixed current opportunity display to use the canonical execution-plan cash rate and accurately distinguish pending REVIEW, existing transfer, closed/discarded line, and unmatched theoretical proposal. Baseline rendering reproduced nine failed assertions; corrected rendering passes all 23. See `docs/CUSTODIA_RELEASE_20261226.md`. No strategy, order generation, tax, frozen research or external account changes. Hosted deployment remains a separate verification step.

- 2026-12-26: Fer supplied a hosted guard 1044 failure on `src/App.tsx` (`true !== false`). The exact deleted App blob reproduced it outside production. Published synchronization repair prepares ten inert tombstones for overwrite-only hosting sync; guard 1044 still rejects all functional legacy content and verifies canonical protected entries. Tests cover the original App, all ten non-inert mutations, and clean absence. No legacy UI reactivated. See release notes; hosted sync/quick closure confirmation pending.


## 26/12/2026 — Conciliación de fondos en el único plan de ejecución
- El plan de compra y traspaso podía duplicar una asignación canónica al emitir una suscripción por el total y sumar el mismo traspaso. La reproducción sintética mediante `evaluatePortfolioDecision` mostró 2.000 € asignados frente a 4.000 € en instrucciones. La ejecución manual no debe confundir el importe de destino con el efectivo nuevo.
- Un traspaso sólo consume una suscripción ejecutable existente con pareja origen/destino explícita de la decisión y cuantía suficiente. La suscripción restante es únicamente la diferencia; nunca se redirige una salida al fondo de mayor asignación. Si no se verifica la pareja no se inventa una transferencia; se mantiene la revisión de la alternativa y el tratamiento fiscal de la salida explícita.
- La categoría del traspaso es la del destino. La confirmación del movimiento resuelve el registro de origen por ID exacto y verifica el ISIN si consta; una coincidencia ISIN ambigua no ejecuta movimiento. Los avisos de Inicio muestran compras y traspasos por separado.
- Sin cambios en LEGACY, selección, sizing, replay, experimentos o protocolos sellados. La revisión de notificación real Telegram/webhook y el coste/fecha fiscal por los lotes de fondos siguen pendientes; la app no ejecuta operaciones de broker.


## 26/12/2026 — Entrega íntegra de avisos de Telegram y estado por evento
- Reproducción sintética: un envío con 25 avisos de oportunidad o salud podía truncarse a 4.000 caracteres y devolver éxito aunque no incluyera los últimos eventos ni el descargo NO ORDEN. El formateo ahora divide en lotes completos acotados, con identidad y descargo en cada mensaje, y valida la respuesta Telegram `ok` e ID de mensaje.
- Los dos flujos conservan la evidencia informativa, sin autoridad de ejecución. Se marca recibido únicamente el evento del lote cuya aceptación se confirmó. La ruta webhook de mercado recibe sólo rechazos explícitos o lotes no intentados; no repite inmediatamente un lote confirmado o de resultado incierto. Salud se mantiene privada por UID, con estado de fallo si queda algún evento sin confirmar.
- Los avisos de mercado pendientes son visibles en el estado de alarmas. La reevaluación deduplica señales ya confirmadas, conserva escaladas/cambios nuevos y reinicia tras desaparición; los no confirmados quedan pendientes de la siguiente evaluación (manual autorizada o diaria). Concurrencia scheduler/manual coalescida en un único proceso, sin prometer exactamente una entrega entre caídas de proceso o varias instancias.
- No se cambia horario, motor LEGACY, estrategia, permisos, fiscalidad, experimentos sellados ni credenciales. Validación con transportes sintéticos/Firebase no real; entrega efectiva y despliegue web todavía no verificados.

## 2026-12-26 · Registro de traspasos: base fiscal no acreditada, no mostrar una reserva cero falsa

Reproducción sintética contra main 18b296e: fondo con 1.000 € de coste registrado y fecha 03/01/2022, traspaso de valor 1.500 €. El registro de destino usa 1.500 € y fecha de registro presente, por lo que la antigua estimación de un reembolso inmediato daba plusvalía cero. El valor de mercado aportado al nuevo fondo **no** es la base fiscal de adquisición; en un traspaso elegible se conserva el valor y fecha originales, conforme a [AEAT, IRPF 2025, régimen especial](https://sede.agenciatributaria.gob.es/Sede/ayuda/manuales-videos-folletos/manuales-practicos/irpf-2025/c11-ganancias-perdidas-patrimoniales/determinacion-importe-ganancias-perdidas-patrimon-especificas/transmisiones-reembolsos-acciones-iic/regimen-especial-diferimiento-tributacion.html) y [CNMV, guía fiscal 2026](https://www.cnmv.es/DocPortal/Publicaciones/Guias/GuiaFiscalidadFondosInversion2026.pdf#page=11).

Corrección preventiva en la cadena existente: la posición destino y, en traspasos parciales, el origen restante quedan marcados `fiscalBasisReviewRequired`; se conserva en el historial **privado existente** una instantánea del coste/fecha/unidades/valor de origen registrados antes del movimiento (no se interpreta como lote fiscal confirmado ni FIFO). Las entradas históricas de traspaso identificadas por ID/ISIN bloquean conservadoramente la falsa base también al cargar/guardar cartera. No se crean datos fiscales de lotes ni migraciones destructivas. Las valoraciones de mercado conservan movimientos e importes; sin participaciones exactas no se infieren del coste/fecha agregados marcados. El coste fiscal y la reserva se muestran como N/D en reembolsos afectados, se exige reconciliación con broker para autorizar rotación económica; la salida estructural por deterioro severo sigue disponible, al igual que traspaso elegible con nota de diferimiento condicional. No se ha añadido un motor fiscal nuevo ni cambiado política LEGACY, replay/experimentos congelados, ni se ha ejecutado operación financiera. Los datos históricos carentes de justificantes no pueden reconstruirse automáticamente; queda pendiente la reconciliación real por lotes, con fechas de adquisición fiscal distintas de fechas de mercado y ejecución.

Pruebas: escenario canónico sintético, traspaso parcial/total y fusión, identidad y tratamiento histórico, persistencia local privada, salida estructural y veto de rotación económica cuando falta base, valoración con/sin participaciones, render real de advertencias. TypeScript y build de producción local superados; servidor aislado sin credenciales y scheduler desactivado; rutas privada(s) rechazan acceso anónimo y bundle contiene aviso. 54/60 suites amplias PASS, seis pruebas de investigación/contrafactual fallan idénticamente en la base original (no se modifican ni maquillan), más prueba de render dirigida PASS. Guard de cierre 44/44 y sello F6 R3 29/29 PASS. El despliegue existente de AI Studio y entrega real de avisos siguen sin identidad/entrega verificadas.

## 2026-12-26 · Comprobación local de lotes fiscales transcritos

En la misma tarjeta privada de un fondo marcado `fiscalBasisReviewRequired` se añade un comprobador opcional del justificante del broker. El usuario transcribe el ISIN, broker, fecha del justificante y cada fila de lote pendiente (referencia, fecha fiscal original, participaciones y coste fiscal total EUR), confirma que corresponden a su posición y obtiene una comparación aritmética. Se valida identidad por ISIN y broker, fecha real no futura, referencias no repetidas, cantidades positivas con precisión decimal explícita, suma exacta de participaciones frente a las registradas y límites de entradas. No se estiman participaciones a partir del NAV, no se redondean lotes para forzar coincidencias y no se muestra el total de coste si las participaciones no cuadran.

El resultado compatible se etiqueta «no verificado», muestra únicamente la suma del coste fiscal transcrito, fechas y filas. No es una certificación fiscal, no autentica ningún justificante, no calcula FIFO/impuesto ni reserva IRPF y **no elimina** el marcador de revisión, modifica cartera, órdenes o política ni persiste/envía datos. Borrado local explícito y descarte al cambiar de posición; la transcripción queda sólo en memoria del editor, sin autocompletado ni corrector. El dato de fiscalidad real requerirá evidencia completa de lotes y un flujo posterior de reconciliación autorizado y validado.

Pruebas: 51 casos de validación de evidencias, 8 mutaciones negativas rechazadas, SSR de advertencias y componente real en navegador Chromium 143 con datos sintéticos (12 aserciones; edición invalida el resultado, discrepancia bloquea coste, identidad nueva borra los campos, ninguna escritura de posición ni nueva solicitud al comprobar). Guard de cierre 44/44, sello R3 29/29, TypeScript y build; 56/62 suites PASS con seis fallos research ya constatados idénticos en el estado base. No se cambian módulos de investigación, ni reglas de decisión o despacho de alertas. No se acredita despliegue web ni contacto con broker.

## 2026-12-26 · Identidad de la valoración al editar fondos

Reproducción real sintética en Chromium: solicitud de un ISIN A, edición a B, respuesta válida de B y resolución posterior de A; antes se mostraba el VL de A y se comunicaba su importe a la cartera de B. El componente ahora etiqueta estado por ISIN normalizado y secuencia de solicitud, invalida la respuesta anterior al editar, refrescar o desmontar y no acepta una respuesta explícitamente de otro ISIN o divisa distinta de EUR/no indicada. No cambia proveedor, política de mercado ni calendario y no acredita que el proveedor proporcione metadatos de divisa correctos (pendiente revisar los adaptadores).

El panel de cartera reutiliza una clave de valoración que incluye identidad, participaciones, importe/fecha registrados, broker y marcador fiscal. Un borrador con esos datos modificados elimina el valor registrado anterior (no modifica participaciones/importe ni desbloquea fiscalidad). El agregado y cada tarjeta emplean la misma selección: recibo local de la clave exacta, o VL unitario EUR de salud de la misma posición e ISIN multiplicado por las participaciones actuales, o valor registrado aún aplicable. Nunca se toma un agregado de otra posición del mismo ISIN ni el valor anterior al cambiar la cantidad/fondo. Si los datos no permiten valorarlo se muestra N/D y el agregado como mínimo conocido. Ningún nuevo almacenamiento, acceso a cartera de otro usuario, orden, alerta, cambio de motor ni petición a proveedor real. La decisión superior sigue siendo la canónica guardada, no se recalcula por el borrador.

Pruebas: 36 casos de presentación, siete mutantes rechazados; Chromium real sintético reprodujo el fallo y después superó 12 aserciones de concurrencia y nueve de panel completo (edición, respuesta tardía, cambio de participaciones, borrador y guardado). 57/63 suites PASS, seis fallos research idénticos al estado base anterior, sin alterarlos. Guard de cierre 44/44 y sello R3 29/29 PASS; TypeScript, build y rutas HTTP locales verificados (401 en las rutas privadas sin credenciales y scheduler desactivado; 12 aserciones del comprobador fiscal local sin regresión). No implica identidad del despliegue existente ni divisa acreditada por el proveedor.

## 2026-12-26 · Divisa de cotización de fondos: evidencia separada de legado
La ficha personal y su agregado no deben mostrar un VL como euros si no existe metadato de divisa del proveedor. EODHD EUFUND es una bolsa virtual, el listado público de instrumentos incluye clases USD/GBP/CHF y la serie EOD no acredita moneda; Yahoo podía rellenar EUR aun sin metadato. Se conserva el campo legado y las decisiones canónicas, añadiendo un indicador de procedencia: la valoración de presentación solo admite EUR explícito en metadato de Yahoo. EODHD queda sin verificar en esta capa (no se consume una llamada adicional); una posición sin VL de divisa comprobada muestra N/D y el agregado mínimo conocido, el importe previamente registrado se señala aparte, no se usa como sustituto de mercado. Los avisos, motor, historial/replay y política no se alteran. El gráfico de evolución y la divisa del universo/avisos requieren una revisión independiente antes de acreditar su valoración; no se presenta esta corrección de interfaz como cierre del motor.

Cuando el proveedor devuelve un VL positivo pero no se puede certificar EUR, la ficha conserva el número bruto y su fecha, sin asociarle euros ni multiplicarlo por las participaciones; se muestra la divisa explícita válida o «divisa no confirmada», y no entra en el agregado. El importe registrado sigue visible aparte. La señal de salud heredada se acompaña de una advertencia cuando no hay valoración actual en EUR. La API Search de EODHD documenta moneda por instrumento y admite ISIN incluso en plan gratuito, pero requiere token y cuenta contra el cupo: no se añade ninguna solicitud de metadatos ni se deduce divisa de nombre/sufijo. Fuentes: https://eodhd.com/financial-apis/search-api-for-stocks-etfs-mutual-funds y https://eodhd.com/financial-apis/api-for-historical-data-and-volumes. No se acredita divisa de toda la cadena ni entrega de avisos.

Validación final sobre la versión anterior de main 9de1aec: 29 comprobaciones de proveedor sintético, 36 de presentación y siete mutantes rechazados; Chromium real sintético 14 aserciones de ficha y nueve de panel. 58/64 suites PASS; los seis fallos research congelados y sus mensajes normalizados son exactamente los de la base, sin nuevos fallos. Guard de cierre 44/44, sello R3 29/29, privacidad, TypeScript y compilación PASS. HTTP local: rutas públicas/health 200, las tres rutas privadas 401 sin credenciales, estado de aviso 503 con automatización desactivada. No se verificó despliegue existente ni entrega real.

## 26/12/2026 — Salud de fondos fuera del universo con evidencia de divisa
En main fc547b6 se reprodujo mediante transporte sintético real de FundMarketDataService: un historial EODHD sin divisa acreditada (EUR por defecto) generaba EXIT, valoración de 890,127 EUR y un evento de gestión. La evaluación directa de fondos por ISIN exige ahora evidencia EUR del proveedor, coincidencia de ISIN y coherencia del último VL/fecha; si falla, DATA_MISSING sin valor ni señal de gestión. La UI pasa una copia no persistida de la cartera al motor/plan canónicos únicamente cuando la salud directa de esa misma posición/ISIN rechaza explícitamente la evidencia: no convierte el importe anotado en valoración operativa. La cartera guardada queda intacta. Esta corrección no cubre los fondos aceptados por el scanner sellado, que actualmente no conserva la evidencia de divisa, ni acredita la entrega real de avisos. Se mantienen scanner, motor, FundMarketDataService, protocolos y sellos exactos; no se activa política ni se añade ninguna solicitud real.


## 26/12/2026 — Evidencia de alertas de cartera: intento, evaluación y confirmación separados
Una evaluación fallida sobrescribía la fecha de mercado del último intento en el documento privado, aunque conservaba fecha/hora de evaluación anterior y sus recuentos. Se registra explícitamente el mercado de la última evaluación satisfactoria y el número de eventos confirmados por el canal de esa evaluación, no la lectura por el destinatario. En una evaluación fallida se conservan ambos valores previos; los documentos históricos ambiguos se muestran como no acreditados/N/D, sin reconstruir recuentos. El proyector de estado rechaza fechas imposibles, recuentos contradictorios y mantiene su allowlist por cuenta; no entrega información privada al estado público. La interfaz diferencia fechas y confirmaciones de la evaluación, conservando el aviso de fallo. Sin cambios en decisiones, entrega, reintentos, horario, autenticación, permisos, cartera ni protocolos sellados.

Verificación local: ejecución real del escritor y proyector con identidad, base de datos y transporte de prueba (47 aserciones; rechazo de siete mutantes), privacidad HTTP 34 casos y lotes/estado 99 casos; 57/63 suites superadas, los seis fallos research congelados se reproducen con salida idéntica en la base original. Guard de cierre 44/44, sello R3 29/29, TypeScript y build PASS; rutas HTTP locales / y health 200, estado privado anónimo 401, estado global sin persistencia 503, scheduler desactivado. No se ha comprobado la entrega real ni el despliegue existente.

## 27/12/2026 — NAV54: etiqueta de histórico directo en avisos
Las posiciones monitorizadas fuera del universo pueden acreditar su última etiqueta histórica por evidencia directa consistente; de otro modo permanecen N/D. Es una mejora de presentación del aviso, sin cambio de acción, importe, motor, recibo ni horario. Véase [NAV54](docs/NAV54_DIRECT_POSITION_HISTORY_EVIDENCE.md) para contrato y pruebas sintéticas. No acredita fecha de publicación, operación o entrega real.

## 30/12/2026 — NAV182: importación retrospectiva independiente del escenario
Cambiar capital u otro parámetro no descarta en silencio una lectura local de históricos válida. Generaciones separadas de lectura y cálculo, cancelación explícita, y fuente más reciente preservada. No cambia el oráculo, el motor, el protocolo de muestras, ni la política de rotación. Ver [NAV182](docs/NAV182_LECTURA_HISTORICOS_INDEPENDIENTE.md).
