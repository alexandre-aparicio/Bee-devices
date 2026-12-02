# Bee Devices — Base nativa Kotlin

## Alcance de las entregas iniciales

Se incorpora un proyecto Android independiente en `native-android/`, con el identificador de aplicación existente `net.beeprojects.devices`. Angular/Capacitor continúa intacto mientras se desarrolla y valida el reemplazo nativo.

La primera entrega incorpora infraestructura Android, transporte seguro, almacenamiento de sesión cifrado y registro de templates con metadatos compatibles con Bee Horizon/Bee Compact. La segunda añade el gestor Kotlin de pairing, intercambio y renovación de sesiones rotativas, con IDs idempotentes persistidos antes de las peticiones y exclusión mutua para evitar intercambios concurrentes. La tercera incorpora un coordinador nativo para restauración, aprobación, carga del perfil, capacidades, permisos, selección de template y heartbeat. La cuarta añade Compose para Connection, Sincronización/QR y Pending, el escáner QR de Google Play Services y un motor que selecciona Bee Horizon/Bee Compact sin exponer credenciales a las vistas. La quinta incorpora las vistas Home y menú de ambos templates y el flujo nativo de Control Horario: estado, entrada/salida, historial, detalle y solicitudes de corrección. La paridad visual y la regresión funcional siguen pendientes de validación en dispositivo.

## Seguridad de la base nativa

- HTTPS obligatorio, excepto loopback explícito para desarrollo.
- Rechazo de URL con userinfo, query, fragmento y traversal/segmentos codificados en la ruta base.
- Bloqueo del cambio de URL mientras existe sesión.
- OkHttp sin redirecciones HTTP/SSL, reintentos automáticos, cookies ni caché.
- Timeout total de 15 segundos, que incluye la lectura del cuerpo.
- Rutas API relativas; se rechazan URL absolutas, query, fragmentos y traversal.
- Almacén cifrado AES-256-GCM con clave no exportable de Android Keystore.
- Registro de templates con fallback Bee Horizon y cobertura de Connection, Pending y Active para Bee Horizon y Bee Compact.
- Pairing QR `bee-device://pair` con validación estricta (un solo parámetro token, sin fragmentos ni parámetros adicionales), intercambio de sesión y renovación de tokens con IDs idempotentes persistidos antes de enviar cada operación.
- Coordinador nativo que conserva Pending hasta que Bee Core autoriza, obtiene el perfil activo y sus capacidades/permisos, aplica el template informado por servidor y envía heartbeat cada 60 segundos mientras la app permanece activa.
- Compose: pantallas Connection, Sincronización/QR y Pending con los WebP originales reutilizados desde `src/assets`; escáner QR de Google Play Services sin permisos de cámara directos; API editable solo cuando no hay sesión.
- `BeeTemplateEngine` resuelve Bee Horizon y Bee Compact y delega el estado visual mediante slots; recibe solo datos de runtime y callbacks.

## Contratos identificados e implementados

API base: `https://beecore.beeprojects.net/api`.
Pairing: `/connected-devices/pair`.
Estado: `/connected-devices/pairing-status`.
Intercambio: `/connected-devices/device/session/exchange`.
Renovación: `/connected-devices/device/session/refresh`.

Se mantienen los IDs `bee-horizon` y `bee-compact`. El estado funcional y el template son dimensiones independientes. Los templates no tendrán acceso a credenciales, cliente HTTP ni autoridad para conceder permisos.

## Pruebas añadidas

- Validación de URL y bloqueo de cambio de servidor con sesión activa.
- Rechazo de redirecciones con MockWebServer.
- Comprobación del secreto de pairing en el origen configurado.
- Rechazo de rutas absolutas y traversal.
- Fallback de template, aliases históricos (`menu-top`/`menu-bottom`), composición y cobertura de estados.
- Serialización de sesión rotativa.
- Pairing QR válido/inválido, parámetros duplicados/adicionales, fragmentos, codificación inválida y signo `+` literal.
- Transición pending→active del coordinador, carga de capacidades/permisos/template y heartbeat.
- Resolución del motor Compose para Bee Horizon, Bee Compact, alias histórico y fallback.\n- Rechazo local de clock-out sin capability `clock-out`.\n- Consulta de historial con `limit` acotado y credencial Bearer en el origen configurado.\n- Cálculo de tiempo trabajado descontando intervalos de pausa confirmados.
- Intercambio con request ID persistido y renovación con request ID persistido antes de la llamada.

## Pendiente

1. Ejecutar CI y corregir compilación/tests.
2. Integrar el coordinador con la UI Compose y completar las pruebas de restauración, polling, heartbeat, permisos/capacidades y revocación.
3. Implementar host Compose y vistas completas de ambos templates.
4. Migrar QR, Control Horario, historial y demás funciones.
5. Comparar capturas Android con las referencias aprobadas.
6. No retirar Angular/Capacitor hasta completar regresión y aceptación visual.
