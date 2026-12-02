# Bee Devices — Base nativa Kotlin

## Estado actual

Se mantiene un proyecto Android independiente en `native-android/`, con `applicationId net.beeprojects.devices`. Todo el trabajo sigue en `feat/kotlin-native-migration`; Angular/Capacitor y `main` no se han modificado.

La migración ya contiene infraestructura de seguridad y sesiones, coordinador de ciclo de vida, escáner QR, motor de templates, pantallas Connection/Sincronización/Pending, Home y menú de Bee Horizon/Bee Compact, y el flujo de Control Horario. La implementación está escrita, pero **todavía no está validada mediante un build Android, tests Gradle ni pruebas en dispositivo**. Tampoco se ha certificado paridad visual.

## Seguridad y sesiones

- HTTPS obligatorio, excepto loopback explícito para desarrollo.
- La URL base rechaza userinfo, query, fragmentos, traversal y separadores codificados.
- El tráfico HTTP en claro se habilita solo en el manifest debug; la validación de URL solo admite loopback. Release conserva HTTPS obligatorio.
- No se puede cambiar Bee Core mientras exista una sesión guardada, aunque la UI haya quedado en estado de error.
- OkHttp rechaza redirecciones HTTP/SSL y no usa cookies, caché ni reintentos automáticos.
- Timeout total de 15 segundos, incluyendo lectura del cuerpo.
- Rutas API relativas; se rechazan URL absolutas, query en la ruta, fragmentos y traversal.
- Consulta con query acotada: únicamente `limit=1..100` para el endpoint de sesiones de Control Horario.
- Almacén AES-256-GCM con clave no exportable de Android Keystore.
- Pairing QR `bee-device://pair` con un único parámetro token validado.
- Intercambio y renovación de sesión con request IDs idempotentes persistidos antes de enviar cada operación.
- Limpieza de sesión local ante revocación/expiración HTTP 401/404 durante restore, exchange o refresh.
- Heartbeat cada 60 segundos mientras la app mantiene activa la sesión y refresh del perfil al volver a primer plano.
- Control Horario pasa por `requestTimeTracking`, que limita rutas y métodos y comprueba las capabilities recibidas de Bee Core antes de cada operación. El servidor continúa siendo la autoridad final.

## Templates y pantallas

- `BeeTemplateEngine` resuelve Bee Horizon y Bee Compact, aliases históricos y fallback.
- El motor recibe únicamente estado de runtime y slots de presentación; no expone tokens, pairing secrets ni transporte HTTP a las vistas.
- Connection, Sincronización/QR y Pending están implementadas en Compose.
- El escáner QR usa Google Play Services; la app no solicita permiso de cámara propio.
- Se reutilizan las ilustraciones WebP originales desde `src/assets` en `drawable-nodpi`.
- Home y menú de Bee Horizon están portados con drawer lateral y navegación condicionada por capabilities.
- Home y menú de Bee Compact están portados con panel inferior y navegación condicionada por capabilities.
- Control Horario incluye estado, entrada/salida, tiempo trabajado descontando pausas, historial de 50 registros, detalle de jornada y solicitudes de corrección.
- Las pantallas se han construido siguiendo los HTML/CSS actuales. Las capturas Android aún deben compararse con las referencias en un dispositivo real; no se declara que sean pixel-perfect.

## Contratos de API usados

API base: `https://beecore.beeprojects.net/api`.

- Pairing: `/connected-devices/pair`
- Estado de pairing: `/connected-devices/pairing-status`
- Exchange: `/connected-devices/device/session/exchange`
- Refresh: `/connected-devices/device/session/refresh`
- Perfil/dispositivo: `/connected-devices/device/me`
- Heartbeat: `/connected-devices/device/heartbeat`
- Control Horario: `/time-tracking-connected/device/status`, `clock-in`, `clock-out`, `sessions` y `corrections`

## Tests añadidos

- Normalización de URL, loopback IPv4/IPv6, rechazo de traversal y bloqueo de cambio de servidor con sesión.
- Rechazo de redirecciones y verificación de cabeceras con MockWebServer.
- Rechazo de rutas absolutas, traversal y query no permitidas.
- Query de historial acotada a `limit=50`.
- Limpieza de credenciales durante restore si Bee Core devuelve 401.
- Pairing QR válido/inválido, parámetros duplicados/adicionales, fragmentos, codificación inválida y signo `+` literal.
- Transición Pending→Active, carga de capabilities/permisos/template y heartbeat.
- Denegación local de clock-out sin capability `time-tracking-connected.clock-out`.
- Cálculo de tiempo trabajado descontando pausas confirmadas.
- Serialización de nombre y hora de solicitud de pairing.
- Selección del motor Bee Horizon/Bee Compact, aliases y fallback.

## Validación ejecutada y pendiente

**Ejecutado en este entorno:** smoke checks aislados con Kotlin para reglas de URL (incluyendo loopback, traversal y pinning) y parser QR. Se añadieron tests unitarios Android para el resto, pero no se han ejecutado.

**Pendiente:**
1. Ejecutar `./gradlew testDebugUnitTest assembleDebug lint` y corregir todos los errores de compilación/lint.
2. Obtener una ejecución CI real y revisar sus logs.
3. Instalar el APK en un dispositivo Android y validar pairing, aprobación, refresh, heartbeat, revocación, fichaje, historial y correcciones contra Bee Core.
4. Comparar capturas Android con Angular para cada estado y ambos templates; ajustar tipografía, tamaños, safe areas, scroll y animaciones.
5. Completar cualquier flujo de perfil/soporte que deba conservarse y no esté cubierto por las vistas actuales.
6. No retirar Angular/Capacitor ni integrar en `main` hasta superar regresión funcional y aceptación visual.
