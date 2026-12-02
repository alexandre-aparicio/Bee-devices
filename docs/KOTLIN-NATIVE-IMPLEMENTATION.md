# Bee Devices — Base nativa Kotlin

## Alcance de las entregas iniciales

Se incorpora un proyecto Android independiente en `native-android/`, con el identificador de aplicación existente `net.beeprojects.devices`. Angular/Capacitor continúa intacto mientras se desarrolla y valida el reemplazo nativo.

La primera entrega incorpora infraestructura Android, transporte seguro, almacenamiento de sesión cifrado y contrato del registro de templates. La segunda añade el gestor Kotlin del protocolo de sesiones rotativas de Bee Core. La shell Compose sigue siendo provisional: no se afirma paridad funcional ni visual.

## Seguridad de la base nativa

- HTTPS obligatorio, excepto loopback explícito para desarrollo.
- Rechazo de URL con userinfo, query o fragmento.
- Bloqueo del cambio de URL mientras existe sesión.
- OkHttp sin redirecciones HTTP/SSL, reintentos automáticos, cookies ni caché.
- Timeout total de 15 segundos, que incluye la lectura del cuerpo.
- Rutas API relativas; se rechazan URL absolutas, query, fragmentos y traversal.
- Almacén cifrado AES-256-GCM con clave no exportable de Android Keystore.
- Registro de templates con fallback Bee Horizon y cobertura de Connection, Pending y Active para Bee Horizon y Bee Compact.
- Pairing QR `bee-device://pair`, intercambio de sesión y renovación de tokens con IDs idempotentes persistidos antes de enviar cada operación.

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
- Fallback de template y cobertura de estados.
- Serialización de los campos de sesión rotativa y sus identificadores idempotentes.

## Pendiente

1. Ejecutar CI y corregir compilación/tests.
2. Conectar el gestor de sesión a restauración, polling, heartbeat, permisos/capacidades y revocación en el coordinador.
3. Implementar host Compose y vistas completas de ambos templates.
4. Migrar QR, Control Horario, historial y demás funciones.
5. Comparar capturas Android con las referencias aprobadas.
6. No retirar Angular/Capacitor hasta completar regresión y aceptación visual.
