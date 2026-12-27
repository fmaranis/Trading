# Telegram alerts — Custodia

## Purpose

Send only new `GOOD_ENTRY` events and escalations to `HIGH_CONVICTION` to a private Telegram chat, reusing the existing alert engine and dedupe state. No trading thresholds or decision logic are duplicated here.

## Secrets

Server-side only:

- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `ALERT_WEBHOOK_URL`

The existing `ALERT_ADMIN_TOKEN` protects both the scheduler endpoint and the internal Telegram relay.

## Flow

```text
cron-job.org
  -> POST /api/alerts/run-now
  -> existing opportunity engine + Firestore dedupe
  -> ALERT_WEBHOOK_URL
  -> POST /api/alerts/telegram-relay?token=<ALERT_ADMIN_TOKEN>
  -> Telegram Bot API sendMessage
```

## ALERT_WEBHOOK_URL

In production set it to the public Cloud Run service URL plus:

```text
/api/alerts/telegram-relay?token=<same ALERT_ADMIN_TOKEN>
```

Keep the full URL server-side because it contains the relay token.

## Telegram setup

1. Create a bot with `@BotFather` using `/newbot`.
2. Store the BotFather token as `TELEGRAM_BOT_TOKEN`.
3. Open the bot in Telegram and send at least one message (`Start` is enough).
4. Use Telegram Bot API `getUpdates` once to obtain the private chat `id`.
5. Store that numeric/string id as `TELEGRAM_CHAT_ID`.
6. Set `ALERT_WEBHOOK_URL` to the protected relay URL above.
7. Republish Cloud Run so the new Secrets are present.
8. `/api/alerts/status` should report both `notificationChannelConfigured: true` and `telegramConfigured: true`.

## Delivery semantics

Telegram delivery returns success only when Telegram Bot API responds successfully. Existing alert dedupe marks events delivered only after the webhook/relay responds successfully, so failed Telegram delivery remains retryable on a later execution.

### Privacy boundary of scheduler diagnostics
The public GET /api/alerts/status provides market/scheduler health only. POST /api/alerts/run-now accepts the scheduler token in production, authentication-required development, and development with configured Firebase/notification credentials; its response acknowledges market execution only, not private account data. GET /api/alerts/portfolio-status requires an active Firebase account matching the configured portfolio-alert UID exactly, even for admins. It reads only that account's private automation history; it reports the last recorded attempt/evaluation, not necessarily today's execution. No UID, action keys, position identifiers or raw error text are returned. The old global portfolio-management fields are cleared on the next scheduler write. Do not treat detected events as unsent events.

## 26-12-2026: seguimiento diario privado de mi cartera

Hay dos flujos separados: oportunidades nuevas/escaladas (mercado general) y **resumen diario de la cartera sincronizada**. El resumen se emite por día civil Europe/Madrid aunque el último mercado disponible siga siendo el mismo, con todas las posiciones (MANTENER, VIGILAR, REFUERZO, REDUCCIÓN, SALIDA, SIN DATOS SUFICIENTES). No incluye importes de órdenes ni sustituye la decisión ejecutable fiscal/operativa de Inicio. Si una señal cambió, el resumen ya la incluye; no se envía de nuevo por separado. Tras completar el resumen de ese día, sólo se avisan cambios de señal posteriores. Los recibos por fila permiten reintentar únicamente lo no confirmado en otra evaluación, sin prometer entrega exactamente una vez. Los estados de falta de datos no borran una confirmación de acción anterior.

Sólo se utiliza la cuenta autorizada configurada (ALERT_PORTFOLIO_UID o UID bootstrap inequívoco), con Firebase activo y el TELEGRAM_CHAT_ID privado numérico positivo. Nunca se envían posiciones al webhook de mercado ni a un chat de grupo/canal. La cartera debe estar sincronizada en el formato vigente; el backend no introduce automáticamente los fondos históricos de ejemplo si la instantánea es antigua, inválida o ausente. Con cuenta activa y canal privado, si no puede evaluar, envía un aviso genérico una vez confirmada su entrega por día. Si falla todo el mercado, no lee/evalúa las posiciones ni inventa la fecha de mercado: el aviso indica referencia de mercado no acreditada. La cartera vacía real se distingue de una cartera no sincronizada. No se envían errores brutos de proveedor. El endpoint de estado privado añade fecha del resumen, confirmación y filas pendientes, sin claves de posiciones ni información del resto de usuarios. En Oportunidades → Alarmas y seguimiento automático → Seguimiento de mi cartera se puede comprobar el registro; si la cuenta no está habilitada aparece explícitamente. No se cambia configuración, horario, política LEGACY ni se ejecutan órdenes.

## 27-12-2026: identidad del instrumento en los recibos privados
Un registro de fondo conserva su ID aunque se edite el ISIN. La confirmación del aviso diario y la de cambios posteriores se vinculan al ID, al ticker/ISIN normalizado y a la acción. No se hereda una confirmación entre instrumentos distintos; si el resumen anterior era parcial, se pueden enviar de nuevo sólo las filas sin confirmación con la nueva identidad. El historial privado antiguo sin identidad explícita no se considera prueba de esa nueva identidad, por lo que puede producirse una notificación de comprobación adicional tras actualizar. El backend verifica que todas las filas de salud coincidan exactamente en ID e instrumento con las posiciones registradas antes de enviar; ante incoherencia se utiliza el aviso genérico de indisponibilidad. El nuevo índice de identificadores permanece en el documento privado, nunca en el estado público ni en el diagnóstico proyectado. No se modifican decisiones, valoraciones, cartera, permisos, canal ni horarios. Esto no acredita la identidad de la fuente de precio de la evaluación canónica por sí sola ni la entrega real.

## 27-12-2026: diagnóstico de configuración del canal privado
El estado privado de seguimiento añade un booleano calculado con el mismo comprobador local que utiliza el emisor de cartera. Sólo la cuenta activa exactamente asignada puede consultarlo. Un canal de oportunidades configurado (incluido webhook) no acredita la configuración directa privada; si falta esta última, el panel lo indica explícitamente. Un valor verdadero acredita únicamente presencia/formato de configuración, no credenciales válidas, conexión ni recibo real. Una respuesta de servidor antigua sin el campo se muestra como no acreditada. No se revelan tokens, destinatarios, identificadores ni el diagnóstico privado en respuestas públicas o del scheduler. No modifica envíos, cartera ni política.

## 27-12-2026: aislamiento del resumen privado frente a un fallo posterior del carril de oportunidades
El proceso de mercado podía disponer de un scan y fecha válidos pero fallar después, por ejemplo durante la evaluación pública o escritura de su estado. Esa rama de error omitía la evaluación de cartera por haber marcado la evidencia de mercado como disponible. Se conserva el mismo scan original, fecha acreditada y benchmark de efectivo antes de procesar oportunidades; el seguimiento privado se intenta una vez en la salida del proceso, incluso si falla la etapa pública o su escritura. Sin evidencia válida pasa scan/fecha nulos, no lee posiciones ni inventa fecha. El fallo previo de carga o primera escritura de persistencia sigue cerrando el proceso como antes; se mantiene el error público y su lógica de deduplicación. No se convierte un fallo privado en éxito de entrega ni se altera la política, los criterios de inversión, los destinatarios, la cuenta, el estado, el horario o los recibos. La ejecución local del punto de entrada real con Firebase, mercado y Telegram sintéticos reprodujo la omisión anterior y verificó 40 aserciones: fallo del filtro público, evaluación, escritura normal o fallida, fallo total del scan, fallo de escritura tras scan fallido, éxito, coalescencia, ausencia de duplicados, cuenta inactiva, fallo privado y recibo privado pendiente. No se ha acreditado la causa del caso real ni la recepción/despliegue existentes.

## 27-12-2026: diagnóstico de un intento privado fallido
El propio registro privado ya distingue falta de instantánea sincronizada, formato antiguo, instantánea inválida, falta de evidencia de mercado, cobertura de salud incompleta y fallo genérico de la evaluación. Anteriormente todos aparecían indistintamente como «Error en el último intento». El proyector privado sólo traduce esos códigos literales conocidos a una categoría fija para mostrar una indicación útil en Seguimiento de mi cartera. Códigos desconocidos, prefijos con información añadida, objetos o errores de proveedores se muestran como motivo no acreditado; nunca se devuelve ni se dibuja su texto. El panel tampoco da por acreditado un motivo si no hay error registrado o si el servidor es anterior. Los estados de la evaluación y del recibo previos se conservan; no se lee ni modifica la cartera para diagnosticar, no se reintenta Telegram, no se cambia el destinatario, autorización, estado, horario o política. El estado público y run-now no reciben el nuevo dato. Pruebas HTTP con cuenta sintética, UI real en Chromium con respuestas sintéticas; no acreditan el caso real ni la publicación de la app existente.
