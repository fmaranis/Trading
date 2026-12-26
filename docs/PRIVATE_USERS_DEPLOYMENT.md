# Custodia — usuarios privados, administrador y despliegue

## Objetivo

Ninguna cartera, efectivo, operación, contexto fiscal ni historial de decisión debe ser visible sin autenticación. El motor financiero permanece independiente de esta capa: identidad, autorización, persistencia y administración de cuentas no pueden crear una segunda lógica de inversión.

Trading mantiene infraestructura propia. `fmaranis/Cubetos-y-balsas-sincronizado` puede servir únicamente como referencia de patrones ya probados; no se comparten Firebase, usuarios, UID, Firestore, claims, backend, despliegue, datos, alarmas ni imports entre repositorios.

## Arquitectura implementada

- Firebase Authentication propio de Trading: correo + contraseña.
- Cloud Run/Express: verifica Firebase ID token en cada operación privada.
- Firebase Admin SDK: único componente autorizado para gestionar usuarios, claims y escrituras privadas.
- Firestore: estado persistente por `uid`.
- Custom Claims firmados:
  - `accessGranted=true`: permite usar la aplicación privada;
  - `isAdmin=true`: permite administrar cuentas y **también implica acceso**.
- `localStorage`: caché aislada del usuario conectado, no fuente compartida de identidad.
- ADMIN integrado en la superficie existente, sin panel/producto paralelo.
- Auditoría backend propia de Trading para operaciones administrativas.

Rutas web protegidas:

- `/`;
- `/portfolio.html`;
- `/legacy.html`.

En producción no existe bypass si Firebase no está configurado. Cualquier error durante autenticación, autorización o hidratación del estado privado es **fail-closed**: la aplicación no renderiza la cartera.

## Estructura Firestore

```text
users/{uid}
  uid
  email
  displayName
  status               ACTIVE | PENDING | DISABLED
  isAdminDisplay        sólo informativo; NO concede permisos
  createdAt
  updatedAt

users/{uid}/private/state
  schemaVersion: 1
  updatedAt
  values: {
    custodia_user_portfolio_v1,
    custodia_fund_positions_v1,
    custodia_staged_capital_plan_v1,
    custodia_pending_execution_plan_v1,
    custodia_portfolio_execution_history_v1,
    custodia_portfolio_cash_flow_history_v1,
    custodia_myinvestor_manual_availability_v1,
    custodia_v1_pilot_decision_history_v1,
    custodia_spanish_tax_settings_v1,
    custodia_spanish_tax_lots_v1,
    custodia_cash_benchmark_annual_pct_v1,
    custodia_investment_decision_history_v1
  }

users/{uid}/private/portfolioAlertAutomation
  estado/deduplicado de alertas de cartera del UID

system/alertAutomation
  estado técnico durable del backend de alertas de entrada

admin_audit_log/{eventId}
  actorUid
  actorEmail
  targetUid
  action
  before
  after
  metadata
  createdAt
```

Los valores privados se sincronizan como representaciones JSON/string ya utilizadas por los servicios existentes para no modificar el motor financiero.

`system/alertAutomation` es estado técnico del backend, no una cartera. `admin_audit_log` contiene sólo metadatos administrativos de cuenta, nunca carteras ni datos financieros de otro usuario.

## Reglas de seguridad

`firestore.rules` aplica deny-by-default.

- Un usuario sólo puede leer su propio perfil y su propio estado financiero.
- Un administrador puede leer metadatos de cuenta/perfil necesarios para administrar usuarios, pero **no puede leer la cartera, efectivo, historial fiscal u operaciones de otros usuarios** desde el cliente.
- Ningún cliente puede escribir roles, estados o datos privados directamente en Firestore.
- Las escrituras privilegiadas se realizan mediante backend autenticado + Admin SDK.
- `system/alertAutomation` y `admin_audit_log` quedan cubiertos por deny-by-default del cliente y sólo son accesibles al backend con Admin SDK.
- El servidor usa Admin SDK y debe protegerse mediante IAM/credenciales de servicio; las reglas Firestore no sustituyen esa protección.

## Primer administrador

Configurar server-side una de estas variables:

```text
FIREBASE_BOOTSTRAP_ADMIN_EMAILS="tu-correo@example.com"
# o
FIREBASE_BOOTSTRAP_ADMIN_UIDS="firebase-uid"
```

Cuando esa cuenta inicia sesión, `/api/alerts/account/bootstrap` puede establecer:

```text
isAdmin=true
accessGranted=true
```

La vía por email sólo funciona cuando Firebase emite `email_verified=true`. La vía por UID exige coincidencia exacta.

Después del bootstrap se renueva el ID token para recibir los claims. No existe un campo editable por el navegador capaz de convertir a un usuario en administrador.

**Importante para pruebas:** una cuenta configurada como bootstrap ADMIN puede recuperar `isAdmin/accessGranted` al pasar de nuevo por `/bootstrap`. Por tanto no debe utilizarse como cuenta de prueba para verificar revocación normal.

## Alta de usuarios

### Registro pendiente

Con `FIREBASE_SELF_REGISTRATION_ENABLED=true`, una persona puede crear usuario con email/contraseña y verificar correo, pero queda sin `accessGranted` hasta aprobación ADMIN.

### Alta por administrador

Desde el panel ADMIN:

- introducir email y nombre;
- backend crea la cuenta con contraseña aleatoria no mostrada;
- concede acceso si se solicita;
- genera enlace Firebase de configuración/restablecimiento;
- copia el enlace para entrega privada;
- si el alta falla antes de completar el bootstrap de cuenta, el backend intenta revertir usuario y estado parcial para evitar cuentas huérfanas.

Para una web cerrada se recomienda `FIREBASE_SELF_REGISTRATION_ENABLED=false` y alta sólo por administrador.

## Funciones del administrador

El panel existente permite:

- listar usuarios;
- buscar por correo, nombre o UID;
- ver si el correo figura verificado;
- conceder o revocar acceso;
- promover o retirar ADMIN;
- bloquear/reactivar una cuenta;
- generar enlace de cambio de contraseña;
- borrar cuenta y sus datos Firestore;
- consultar actividad administrativa reciente.

El panel **no** incluye ninguna función para abrir la cartera de otro usuario.

### Semántica de acceso y ADMIN

- `isAdmin=true` implica acceso efectivo aunque `accessGranted` no se trate como permiso separado en la UI.
- Un ADMIN se muestra como `POR ADMIN`.
- No se ofrece revocación directa mientras conserve ADMIN.
- Para quitar acceso a un ADMIN hay que retirar primero ADMIN y después revocar acceso, o realizar ambas transiciones coherentemente en backend.
- El backend rechaza un intento incoherente con `ADMIN_ACCESS_REQUIRES_DEMOTION_FIRST` en lugar de aceptar un no-op silencioso.

Protecciones:

- ADMIN se autoriza mediante custom claim firmado, no `profile.role`;
- un administrador no puede borrarse a sí mismo;
- no puede bloquearse, revocarse acceso ni quitarse ADMIN a sí mismo desde el panel;
- no se puede eliminar/despromover el último administrador activo;
- al bloquear/revocar privilegios se revocan refresh tokens;
- operaciones sensibles del panel exigen confirmación explícita;
- alta, cambios de acceso/ADMIN/bloqueo, generación de enlace de contraseña y borrado quedan registrados en `admin_audit_log` mediante backend;
- un fallo de escritura del audit log no transforma una mutación ya completada en un falso error del cliente: el backend lo registra y devuelve `auditLogged`;
- una mutación correcta de Firebase Auth tampoco se presenta como fallida sólo porque falle posteriormente el espejo de perfil Firestore: el backend devuelve `profileSynced=false` y registra `ADMIN_USER_PROFILE_SYNC_FAILED`.

## Qué se tomó como referencia de Cubetos/Muros

La comparación de Fase 2A concluyó que Trading ya tenía una base fuerte de identidad/aislamiento y no debía migrarse a otra arquitectura.

Patrones aprovechados de forma independiente:

- auditoría de operaciones administrativas;
- mayor visibilidad del estado del usuario en el backoffice;
- búsqueda de usuarios;
- confirmación de operaciones sensibles;
- revisión del flujo de alta para evitar dejar una cuenta parcial cuando falla el bootstrap.

No se copiaron porque no aportan valor actual a Trading:

- planes `free/premium/pro/empresa`;
- créditos de informes;
- anuncios;
- permisos de PDF/DXF/proyectos;
- `PermissionContext`/entitlements genéricos cuando Trading sólo necesita actualmente `accessGranted` + `isAdmin`;
- dependencias o servicios compartidos entre aplicaciones.

Si en el futuro Trading necesita permisos por feature, se diseñarán dentro de Trading y se validarán contra sus necesidades reales antes de añadir abstracciones.

## Migración y aislamiento del estado local

Al primer acceso autorizado:

1. si Firestore ya tiene estado del UID, se limpia caché privada local y se hidrata desde nube;
2. si no existe estado cloud y el navegador contiene estado histórico sin propietario, se migra al primer UID autorizado;
3. se guarda `custodia_cloud_owner_uid_v1` localmente;
4. si entra otro UID en el mismo navegador, los datos privados locales anteriores se limpian antes de hidratar la nueva cuenta;
5. al cerrar sesión se intenta sincronizar y después se limpia la caché privada local.

Las claves heredadas de fondos/capital pendiente y el plan de ejecución pendiente forman parte explícita del aislamiento.

## Sincronización y revocación de una sesión abierta

Mientras la app está abierta:

- cambios de cartera/cash/contexto fiscal disparan sincronización;
- existe comprobación de cambios para servicios antiguos que todavía no emiten evento;
- al ocultar la pestaña se intenta sincronizar;
- Firestore queda como copia persistente privada.

Además, `SecureAppGate` comprueba el estado real de la cuenta mediante `/session-status`:

- cada 15 segundos;
- al recuperar foco de ventana;
- al volver la pestaña a visible.

Si el backend confirma revocación/disabled o el token está revocado:

1. se detiene primero el autosync privado;
2. se limpia después la caché privada local;
3. se cierra la sesión;
4. deja de renderizarse la cartera.

El orden es deliberado para evitar que una caché ya vaciada pueda intentar sincronizarse sobre el estado durable.

Un fallo transitorio de red/servidor durante esa revalidación **no se interpreta como revocación**: la UI falla cerrada y detiene autosync, pero no borra la caché local. La revalidación puede reintentarse después sin convertir un problema de conectividad en una pérdida de estado local.

La estrategia/cálculo no usa Firestore para decidir: el estado se hidrata y los servicios financieros existentes trabajan con su representación habitual.

## Refresco del panel ADMIN

La lista de usuarios y el audit log son evidencias distintas.

El panel utiliza `Promise.allSettled` para que:

- una caída del audit log **no impida** actualizar la lista de usuarios;
- una revocación efectiva se vea como `PENDIENTE` aunque el historial de auditoría falle temporalmente;
- el problema del audit se muestre como warning separado (`auditError`) en vez de dejar el estado de acceso aparentemente stale.

## Alertas actuales

### Entrada

El job de oportunidades usa persistencia durable:

- con Firebase configurado: `system/alertAutomation` en Firestore;
- en producción o con `FIREBASE_AUTH_REQUIRED=true`, si Firebase durable no está disponible devuelve `ALERT_STATE_PERSISTENCE_NOT_CONFIGURED` y no cae silenciosamente a disco;
- sólo desarrollo sin Firebase puede usar fallback local;
- `/api/alerts/status` expone `FIRESTORE | LOCAL_DEV | UNAVAILABLE`;
- el dedupe conserva GOOD_ENTRY, escalada HIGH_CONVICTION y reaparición tras dejar de ser accionable;
- un webhook fallido no marca el evento como entregado.

### Gestión de cartera

No está por construir desde cero. `server/portfolioManagementAlerts.ts` ya:

- resuelve la cuenta configurada actualmente;
- comprueba que esté activa/autorizada;
- lee `users/{uid}/private/state`;
- reconstruye cartera, historial, tax lots y cash benchmark;
- reutiliza `PortfolioPositionHealthService` / `classifyPositionHealth`;
- mantiene dedupe en estado privado por UID;
- puede enviar `ADD / WATCH / REDUCE / EXIT` por Telegram.

Las alarmas ya llegan en la configuración real actual del usuario.

Pendiente residual, sólo si se decide incluirlo en V1:

1. decidir si hace falta generalizar avisos a todos los usuarios ACTIVE o si el alcance actual es suficiente;
2. si se generaliza, mantener dedupe independiente por UID;
3. revisar la autoridad residual de `PortfolioRotationReviewEngine`/`ROTATE_NOW` antes de convertirla en una alerta productiva canónica;
4. añadir/ajustar guards si ese flujo se modifica;
5. comprobar que las alarmas actuales siguen llegando después de cualquier cambio.

No debe crearse una segunda lógica de trading en backend.

## Configuración Firebase necesaria

```text
FIREBASE_PROJECT_ID=
FIREBASE_WEB_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_APP_ID=
FIREBASE_AUTH_REQUIRED=true
FIREBASE_SELF_REGISTRATION_ENABLED=false
FIREBASE_BOOTSTRAP_ADMIN_UIDS=...
```

Cloud Run dentro del mismo proyecto debe preferir Application Default Credentials con service account de mínimo privilegio. Cualquier `FIREBASE_SERVICE_ACCOUNT_JSON` temporal permanece server-side y nunca en frontend/repositorio/variables `VITE_*`.

Versiones fijadas:

```text
firebase 12.18.0
firebase-admin 13.10.0
```

## Cloud Run + Cloud Scheduler

- desplegar full-stack en Cloud Run;
- mantener `FIREBASE_AUTH_REQUIRED=true`;
- secretos server-side, nunca GitHub;
- Cloud Scheduler invoca `POST /api/alerts/run-now` en `Europe/Madrid`;
- `ALERT_ADMIN_TOKEN` viaja en `x-alert-admin-token` si corresponde;
- con Cloud Scheduler como fuente, `ALERT_AUTOMATION_ENABLED=false` evita scheduler duplicado;
- `/api/alerts/status` debe mostrar `persistence: FIRESTORE`.

## Validación multiusuario ya realizada

Validado manualmente en Firebase real antes del hardening actual:

- primer usuario ADMIN autenticado;
- cartera real asociada al UID privado propietario;
- alta de segundo usuario desde ADMIN;
- segundo usuario sin ADMIN;
- cartera del segundo usuario aislada;
- cambio de UID en mismo navegador sin mezcla;
- retorno al ADMIN recuperando exclusivamente su cartera;
- borrado de usuario de prueba disponible.

## Estado de validación Fase 2A

El `Producto · cierre rápido` ejecutado por el usuario el **2026-09-11** sobre `dac08b2729d7e3c0065f33918154cd94a969cfd0` pasó:

- superficie: **32/32 PASS**;
- decisión productiva: **20/20 PASS**;
- plan de ejecución: **29/29 PASS**;
- cartera: **24/24 PASS**;
- salud de posiciones: **27/27 PASS**;
- broker: **7/7 PASS**;
- fiscalidad: **7/7 PASS**;
- TypeScript: **PASS**.

El smoke posterior encontró el BUG real **“Revocar acceso no va”**, por lo que ese PASS no cerró 2A.

Después de la segunda auditoría, el mismo `Producto · cierre rápido` incluye ahora también:

```text
Guard usuarios privados
→ tests/privateUserSecurity.unit.ts
→ PRIVATE_USER_SECURITY_PASS
```

`privateUserSecurity.unit.ts` ya no se limita a comprobar texto: prueba la política `resolveManagedUserPatch(...)` para revocación normal, ADMIN, demotion y demotion+revoke.

### Validación exacta pendiente

Ejecutar una sola vez `Producto · cierre rápido` sobre el HEAD actual. Esperado:

- superficie **33/33 PASS**;
- `Guard usuarios privados` → **PRIVATE_USER_SECURITY_PASS**;
- decisión 20/20;
- ejecución 29/29;
- cartera 24/24;
- salud 27/27;
- broker 7/7;
- fiscalidad 7/7;
- TypeScript PASS.

Después, smoke sólo con una cuenta de prueba **normal, NO-ADMIN y NO-bootstrap**:

1. debe figurar `CONCEDIDO`;
2. revocar acceso y confirmar;
3. la lista debe pasar a `PENDIENTE` aunque falle el audit log;
4. si el audit funciona, la operación debe aparecer en actividad reciente;
5. una sesión abierta de esa cuenta debe perder acceso al recuperar foco o en ≤15 s;
6. el estado durable de Firestore debe conservarse;
7. volver a conceder acceso;
8. como se revocaron refresh tokens, puede ser necesario volver a iniciar sesión;
9. debe recuperar exactamente su propio estado privado;
10. la cartera del usuario principal debe permanecer intacta.

No ejecutar replay largo ni Future Forward para validar Fase 2A.
### Alert privacy
Public scheduler health (/api/alerts/status) contains no private portfolio summary. A scheduler-admin token authorizes triggering the configured scheduler, not reading another account's holdings or summary. For private alert status, GET /api/alerts/portfolio-status requires the active signed-in user and exactly matches ALERT_PORTFOLIO_UID or the unique bootstrap UID fallback; reads users/{uid}/private/portfolioAlertAutomation only. Legacy global summary fields are cleared on the next write. No authentication bypass is available for this endpoint. Its last recorded attempt and last successful evaluation are distinct; absence of a private record means no recorded evidence, not zero positions.
