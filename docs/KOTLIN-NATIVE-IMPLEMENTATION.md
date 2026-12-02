# Bee Devices — Base nativa Kotlin

## Alcance de esta entrega

Se incorpora un proyecto Android independiente en `native-android/`, con el identificador de aplicación existente `net.beeprojects.devices`. Angular/Capacitor continúa intacto mientras se desarrolla y valida el reemplazo nativo.

Esta entrega es infraestructura de migración, no paridad funcional ni visual. El shell inicial de Compose es provisional.

## Seguridad de la base nativa

- HTTPS obligatorio, excepto loopback explícito para desarrollo.
- Rechazo de URL con userinfo, query o fragmento.
- Bloqueo del cambio de URL mientras existe sesión.
- OkHttp sin redirecciones HTTP/SSL, reintentos automáticos, cookies ni caché.
- Timeout total de 15 segundos, que incluye la lectura del cuerpo.
- Rutas API relativas; se rechazan URL absolutas, query, fragmentos y traversal.
- Almacén cifrado AES-256-GCM con clave no exportable de Android Keystore.
- Registro de templates con fallback Bee Horizon y cobertura de Connection, Pending y Active para Bee Horizon y Bee Compact.

## Contratos identificados para la siguiente fase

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

## Pendiente

1. Ejecutar CI y corregir compilación/tests.
2. Implementar pairing, intercambio y renovación rotativa con persistencia idempotente.
3. Implementar restauración, polling, heartbeat, permisos/capacidades y revocación.
4. Implementar host Compose y vistas completas de ambos templates.
5. Migrar QR, Control Horario, historial y demás funciones.
6. Comparar capturas Android con las referencias aprobadas.
7. No retirar Angular/Capacitor hasta completar regresión y aceptación visual.
