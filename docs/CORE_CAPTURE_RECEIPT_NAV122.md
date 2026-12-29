# NAV122 — Recibo de captura local: integridad y cronología
No se abre una nueva muestra ni se registra un dato real. Este validador offline (Python estándar) comprueba condiciones necesarias del contrato NAV91. **No autentica proveedor, reloj, autorización, disponibilidad histórica ni completitud.** Un PDF/CSV de gestora histórico no se transforma en un recibo de observación real.

## Contrato de prueba
- Entrada: lista JSON de recibos `CORE_CAPTURE_RECEIPT_NAV122_DRAFT_V1`, en orden cronológico por clave (sourceId, ISIN, etiqueta). No se exige ordenar distintas claves entre sí. Cada clase debe ser EUR_ACC del universo NAV91.
- Fuente/ISIN/zona/adaptador deben estar en una política independiente suministrada por el operador. No hay política de producción incorporada ni permiso inferido de un recibo. La política no prueba por sí sola el consentimiento.
- `rawBase64` contiene bytes UTF-8 exactos de un **formato local explícito** `LOCAL_EXACT_VL_JSON_V1` (sintético en todos los ensayos), no un supuesto formato original de Vanguard. Si en el futuro se normaliza una captura de proveedor, debe conservar también el original y un adaptador autorizado verificable; este formato no acredita esa transformación. El cuerpo incluye fuente, clase, etiqueta ISO, zona IANA, VL decimal como cadena exacta, horas opcionales de valoración/publicación (UTC o null). No se normaliza el decimal ni se adivina una hora.
- SHA256 de bytes y SHA256 de JSON canónico del recibo (sin el propio hash), campos idénticos al cuerpo, sin duplicados de claves. Se rechazan clases/fuentes fuera de política, valores no positivos o no decimales, tiempos no UTC, zona inválida, etiqueta futura respecto al instante declarado, captura anterior a observación y publicación/valoración posterior a observación.
- Versión 1 sin antecesor; versiones siguientes con SHA del recibo previo, incremento exacto y cronología estricta, modificación semántica y bytes distintos. No se sobrescribe la anterior. La selección as-of elige la última versión **cuya captura estaba completada** en la decisión. Si una corrección aún no se había capturado, conserva la versión previa. Cualquier cadena inválida se rechaza; una cadena incompleta no demuestra integridad temporal histórica.
- Se limita tamaño (64 KiB por cuerpo, 512 recibos); JSON estricta, sin red ni escritura de ficheros. La devolución expone únicamente los campos seleccionados para la comprobación, no los bytes.
- Estado de salida siempre `OFFLINE_CONSISTENCY_ONLY` o `REJECTED`, nunca señal, ejecución ni autorización. No fecha de inicio, estrategia, cotizaciones nuevas, órdenes o acceso a cuenta.

## Uso reproducible con ficheros locales expresamente autorizados
```sh
python3 scripts/research/core_capture_receipt_nav122_test.py
python3 scripts/research/core_capture_receipt_nav122.py --receipts recibos.json --policy politica.json --decision-utc 2027-01-06T08:00:01Z
```
El segundo comando necesita una política local separada, con forma `{"SYNTHETIC_ISSUER":{"isins":["IE00B03HD191"],"labelZone":"Europe/Madrid","format":"LOCAL_EXACT_VL_JSON_V1"}}`. Ejemplo **sintético**, no habilita fuente real. Los ensayos contrastan 1.280 combinaciones de ventanas/revisiones y mutaciones de identidad, byte, tiempo, zona, cadena y CLI. No se modifica el inventario NAV91, ni NAV22/F6/F7 ni el cálculo de Camino óptimo.
