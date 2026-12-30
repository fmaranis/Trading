# NAV164 · Candidato consolidado de seguridad de ejecución

Base de producto intacta: e528c521d6f17e41a79fd66b44b61b88a6ee3980. La combinación de NAV159/160 (NAV161), NAV162 y NAV163 se aplica limpiamente en una copia de ese producto. Segundo árbol limpio, aplicación del parche único y comparación byte a byte de los nueve archivos: idénticos. No se integra NAV156. No se cambia selector core, estrategia, tamaño teórico, política fiscal, precio ni cartera real.

## Qué evita
- Una base FIFO no reconciliada con las unidades reales no autoriza una rotación competitiva bajo una ganancia o pérdida supuesta. Conserva el tratamiento existente de una salida estructural y el modelo fiscal; no proporciona asesoramiento fiscal.
- Una compra cuya financiación depende de una venta aún no registrada queda como revisión, incluso si hay un importe teórico en el plan. El efectivo registrado y el traspaso directo independiente conservan su comportamiento.
- Un resultado o un estado de salud correspondiente al mercado, cartera, efectivo, TAE, riesgo u horizonte anterior no aparece como plan ejecutable mientras se actualiza.

## Verificación con fixtures aislados
- 76 suites en candidato: 71 PASS, 5 fallos idénticos a base actual. Base: 69 PASS, 5 fallos, 2 nuevas suites ausentes. Se han comparado los cinco logs normalizando únicamente la ruta de trabajo: idénticos. No se reescriben sellos históricos para aparentar PASS.
- Los cinco fallos preexistentes son coreBenchmarkAudit, openMarketReplayDiscovery, phase4R3Seal, phase5WinnerProtectionV2Seal y phase6ForwardRiskContextStageAR3Seal. No se atribuyen al candidato. Todas las suites del cierre rápido productivo incluidas en la lista de tests pasan.
- TypeScript y compilación PASS; prueba HTTP local (identidad de prueba artificial 0000000000000000000000000000000000000164, servidor sin credenciales y avisos deshabilitados), salud, dos páginas, cabeceras no-store y etiquetas del bundle PASS. No representa despliegue.
- Regresión Chromium real en 1280 y 390 px: 238 comprobaciones, 84 estados, 122 muestras de mutación, cero estados ejecutables obsoletos. Los dos resultados JSON coinciden exactamente con las pruebas anteriores NAV163 y NAV162 repetidas en este candidato. No red externa ni cartera real.
- Los casos de efectivo, compra dependiente de salida, comisión neta registrada, traspaso directo y veto de intermediario conservan exactamente los importes y bloqueos comprobados.

El parche es un candidato pendiente de autorización de integración; main sólo contiene el documento y parche, no modifica código ejecutable. El candidato no promueve rotación defensiva, no ejecuta órdenes y el despliegue web no queda acreditado. Tras autorización, verificar la base vigente, repetir los guards de ejecución y publicar el cambio de código en main; la publicación web debe verificarse por separado.
