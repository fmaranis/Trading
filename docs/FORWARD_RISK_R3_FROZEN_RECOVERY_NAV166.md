# NAV166 · Recuperación exacta del árbol histórico R3

Se recuperó el commit congelado a413f557eb8dbf8774060fd52d1fed9d6cec9621 (árbol e70918c5f870646fff2222ce1bcfcdd234dc6aa1) mediante GitHub autorizado. La comparación completa del árbol recursivo no está truncada; 843 blobs, 51 árboles contando raíz. Se recuperaron 775 hashes de copias previamente autorizadas y 68 por blob exacto de GitHub. Todos los tamaños, modos, SHA Git de blobs y árboles calculados independientemente coinciden. El ZIP de recuperación contiene los 843 archivos con sus permisos y huellas, SHA256 4c1e49b8d388b995acdbfb24894314e8de85faf6245154bb017fecdb4bcc7a38.

No se restaura esta fuente sobre main: la ejecución de investigación debe ser aislada. El lockfile original SHA256 5569c2c7df1bc71b1eedb0585f68c25010b7f505d2ed4db6750ab29db0ed2ec1 permanece intacto. npm 11 rechaza el lock histórico por dependencias opcionales ajenas a la plataforma; instalación con npm 10.8.2, scripts deshabilitados, 429 paquetes, PASS. Node local 24 (workflow histórico usa Node 22). Se verifica nuevamente íntegro el conjunto de 843 archivos tras las pruebas.

## Preparación offline en el árbol completo, no reconstrucción parcial

Ocho guards del job congelado PASS:
- Sello R3 (29 blobs y definición del job).
- Integridad de sesión; paridad causal V5/V7; estado durable R3.
- Arquitectura core; puerta de candidatos; paridad replay/producto; superficie productiva.
- TypeScript PASS.

No se ejecutó el collector, no se consultaron mercados ni resultados, no se abrió la muestra y no se escribió estado durable. En el proceso cloud no están configuradas FRED_API_KEY ni GITHUB_REPLAY_SYNC_TOKEN (solo se comprobó presencia, sin leer o revelar valores), por lo que la recopilación real sigue bloqueada. El estado canónico comprobado en NAV165 devolvió 404. La sesión de Ubuntu está desconectada y no se acredita acceso al runtime de AI Studio. No se piden nuevas cuentas ni claves.

Antes de reanudar, verificar credenciales existentes mediante inyección en el entorno autorizado, identidad exacta del árbol y dependencias, disponibilidad del proveedor y estado durable previo, respetar el protocolo congelado de recuperación causal (máximo cinco sesiones por tanda, sin outcomes antes de madurez, marca de apertura antes de solicitud). No declarar captura contemporánea de una sesión histórica. No se habilita uso productivo ni se realiza operación financiera. NAV164 continúa pendiente de autorización independiente.
