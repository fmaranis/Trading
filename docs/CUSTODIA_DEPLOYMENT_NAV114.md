# NAV114 · comprobación de la aplicación publicada

29/12/2026 03:33 Madrid. Las dos URL de Custodia (ai.studio y servicio
Cloud Run existente) responden HTTP 200 en salud y activos públicos.
La identidad pública del build indica 28/12/2026 11:05:46 UTC, sin SHA
verificado. Los bytes del HTML, JS principal y worker son idénticos
entre ambos hosts. El worker público no contiene ENGINE_BOOKED_CASH_V1
ni REPLAY_AUDIT_VALUATION_UNAVAILABLE y el JS principal no contiene el
lock custodia-historical-audit-storage-v1. No contiene por tanto el
nuevo protocolo de valoración/guardado de NAV112/NAV113.

Contraste con build local de main exacto ebb552f743ba99559a15eec5db5e76424d5acb7d:
- principal público main-CAAr6y5F.js SHA bb944c1d90984a68f9b0f384fb2fd16f56509acd1fcec3c742cc54be073d3055; local main-BNy5iUlG.js SHA bfc0a359ec6b1a262def5640df04853c12958dadd97bc7f189b49a1d23f853d6 contiene ENGINE_BOOKED_CASH_V1 y el lock;
- worker público historicalReplayAudit.worker-CsQyMj4u.js SHA db9df99d0fc33bf5d39eee97b0f406c89665ebc4c9be80e22acd6809fceda3a7; local historicalReplayAudit.worker-DO_Qtv8Y.js SHA e36b4d6a599718a0b7244a6c1a8a94be56d12fd99ff9fc8a0e48519e92ccadbb contiene ambos marcadores de worker.

No se puede determinar la revisión exacta de la web anterior. No se
ha iniciado sesión, enviado un aviso, leído cartera privada ni modificado
el scheduler. El servicio está vivo; publicar main no lo actualiza.

Pasos pendientes en el MISMO workspace de Custodia de AI Studio:
1. Settings → GitHub → traer cambios de fmaranis/Trading/main (pull/actualizar).
   No crear otro repositorio ni resolver conflictos sustituyendo archivos
   nuevos sin revisar. Mantener el proyecto y las Secrets existentes.
2. Ejecutar el cierre rápido habitual y verificar PASS.
3. En el panel Publish/Republish, republicar el servicio existente, sin
   crear un servicio nuevo ni adquirir créditos o cambiar plan.
4. Comprobar de nuevo los dos activos públicos con:
   python scripts/check_custodia_deployment_nav114.py <SHA_main_actual>

El script no realiza POST, no accede a credenciales ni cartera. Un SHA
ausente (build empaquetado sin Git) queda no verificado incluso si los
marcadores están presentes; no se inventa una identidad. Las comprobaciones
de marcadores ayudan a distinguir versiones, no demuestran la identidad
de todo el servidor ni certifican entrega privada de avisos.
Guía oficial de sincronización y publicación:
https://ai.google.dev/gemini-api/docs/aistudio-build-mode
