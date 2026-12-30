# NAV165 · Clasificación de cinco fallos preexistentes

Base de lectura: main 5ad0ef533f1b548f5774704e67b5090ede2a3fd0. No se toca el candidato NAV164, la ejecución, ni el motor.

## Dos aserciones estáticas desfasadas

- coreBenchmarkAudit espera el literal FORWARD_RISK_FORECAST_V1 en el worker. El contrato vigente conserva CORE_ARCHITECTURE_V1, benchmark estructural y salidas V1/V2/V3/V31 nulas con estado explícito RETIRED_FROM_REPLAY_V3_1_ADVERSARIAL_HOLDOUT_FAILED. Una copia temporal de la prueba, que sustituye exclusivamente esa aserción por los cinco campos nulos y el estado, pasa. Contraste independiente con el worker real (transporte de mensajes simulado, datos sintéticos aislados): CUSTODIA_ENGINE y HOLD_ONLY, benchmark calculado analíticamente 1.012,857142857 € desde 1.000 €, paridad económica, ninguna petición de red. No se reactiva Forward Risk ni se afirma rentabilidad real.
- openMarketReplayDiscovery espera push(asset) y la frase «must not call current Yahoo search». El registro vigente inserta normalized después de preservar quoteType y deduplicar; la frase vigente dice «current Yahoo discovery». Se detectó el segundo literal una vez eliminado el primero en la copia de prueba; ambos ajustes literales pasan junto al resto de aserciones originales. Contraste real de funciones con identificadores ficticios: registro, duplicados por ticker e ISIN, identidad EQUITY, rechazo USD, hidratación y filtro de catálogo histórico por barras anteriores; cero peticiones de red.

No se modifican los tests originales ni se eliminan requisitos; las copias temporales y pruebas ejecutadas se conservan en evidencia privada.

## Tres sellos históricos: discrepancia real de identidad, no falsos positivos

- Fase 4 R3: 22 blobs, 8 distintos (datos de fondos, rutas de datos, scanner, universo, experimento de rotación, replay core, puerta core y cashBenchmark). No se demuestra equivalencia histórica; apertura bloqueada por sello. No se ha encontrado aquí un checkout exacto completo.
- Fase 5: 13 blobs, 3 distintos (experimento de rotación, puerta core, replay core). El SHA de metodología 4b06600d3cf41f34379f6d11bd4304beaf1f47e5 devuelve 422/no commit encontrado en GitHub autorizado; no se reconstruye por aproximación ni se abre la muestra.
- Fase 6 R3: 29 blobs, 1 distinto (cashBenchmark.ts). El SHA anterior exacto 7116e98b8df2621f63328f2224fc6b5528b5d076 está en el commit archivado a413f557eb8dbf8774060fd52d1fed9d6cec9621; se contrastaron allí **29/29** blobs y definición del job exacta. La ruta de job actual también coincide. En una copia estrictamente diagnóstica se restaura sólo el archivo congelado y el guard real pasa los 29 blobs; no se ejecuta collector, no se abre muestra ni se toca la rama de resultados. El archivo actual añade no sólo el parser de TAE privada, sino el reinicio independiente de contexto PATH y el ledger ENGINE; revertirlo en main rompería otras funciones, de modo que no se propone revertirlo ni retocar el manifiesto.

El fichero durable canónico R3, leído por nombre exacto en replay-results, devuelve 404. Esto demuestra ausencia del fichero accesible, no que jamás se haya intentado ejecutar. El job actual falla antes de recopilar por el sello. La ventana congelada es 07/12/2026–16/06/2027; el protocolo permite solo recuperación causal preestablecida, cinco sesiones por tanda, sin acceder a outcomes antes de madurez. Para poder reanudar, verificar checkout completo congelado, dependencias, transporte, contexto y disponibilidad de credenciales ya autorizadas, en ejecución aislada; no mezclar con la app actual, no reescribir fechas, no falsear una captura contemporánea, no acceder a datos reales ni ejecutar collector en esta investigación.

Conclusión: dos expectativas de texto desfasadas y tres sellos realmente no satisfechos por main. No convertir 76/76 en un PASS artificial, no promocionar ningún experimento ni cambiar la estrategia.
