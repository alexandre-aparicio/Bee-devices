# Bee Devices — Migración nativa completa a Kotlin

## Objetivo y regla de aceptación

Migrar el 100 % del cliente Bee Devices desde Angular + Capacitor a una aplicación Android nativa Kotlin + Jetpack Compose. El resultado debe conservar el comportamiento funcional, los contratos HTTP de Bee Core, los identificadores de templates y la identidad visual aprobada. No se considera terminada la migración por compilar: requiere paridad funcional, pruebas y comparación visual con capturas reales.

La rama de trabajo es feat/kotlin-native-migration. main no se modifica durante la migración.

## Estado de ejecución y seguridad (2026-12-02)

La migración se trabaja en `feat/kotlin-native-migration`; no se modifica `main`.

### Endurecimiento aplicado al cliente transitorio Angular/Capacitor

Se han aplicado estos cambios en `src/app/connected-devices.client.ts` para reducir el riesgo mientras se implementa el cliente Kotlin:

- El origen del servidor queda bloqueado cuando existe una credencial de dispositivo en memoria; para cambiar de instancia hay que desvincular primero.
- HTTPS es obligatorio, salvo HTTP en loopback para desarrollo local explícito.
- Se rechazan URLs con usuario/contraseña, query string o fragmento.
- Las peticiones rechazan redirecciones (`redirect: "error"`) para impedir que cabeceras de credenciales terminen en otro origen.
- Timeout de 15 segundos que permanece activo también durante la lectura del cuerpo HTTP.
- Peticiones API con `cache: "no-store"`, `credentials: "omit"` y `referrerPolicy: "no-referrer"`.
- La restauración recupera el mismo servidor persistido con la sesión, en lugar de sustituirlo mediante una condición de hostname heredada.
- La limpieza de sesión es awaitable y los caminos de expiración/revocación esperan la eliminación del almacenamiento persistente.
- Al limpiar una sesión se cancelan las peticiones HTTP que sigan en curso y se elimina también el resumen de identidad del propietario de la memoria.

Commits:
- `204ab6d` — pin de origen, HTTPS, rechazo de redirecciones, timeout inicial y limpieza esperada.
- `ab6d236` — timeout durante lectura de respuesta y desactivación de caché/credenciales del navegador.
- `fd0a945` — evita una doble limpieza de almacenamiento en respuestas 401/404.
- `9097384` — cancela peticiones en curso y limpia el resumen de identidad al cerrar sesión.
- `ec2318e` — propaga correctamente los timeouts que ocurren mientras se lee el cuerpo de la respuesta.

**Validación pendiente:** todavía no se ha ejecutado build, lint ni pruebas automatizadas en esta sesión. Estos cambios no constituyen una certificación de seguridad. Antes de dar por cerrada esta fase hay que probar con servidor simulado: redirección same-origin y cross-origin, timeout durante cabeceras y cuerpo, cambio de host con sesión activa, restauración de servidor y limpieza de credenciales ante 401/404/revocación. El mismo conjunto debe implementarse de nuevo y probarse en Kotlin; no se debe trasladar el cliente Angular a producción como arquitectura final.

## Arquitectura objetivo

Se adopta el patrón del motor de Bee Moobile, adaptándolo a las necesidades de Bee Devices:

- BeeTemplateEngine: registro, resolución de identificadores, aliases antiguos y fallback seguro.
- BeeMobileTemplate: definición nativa compilada de una plantilla, con identidad, tokens, composición y estados.
- BeeTemplateTheme: aplica el tema Compose de la plantilla activa.
- BeeTemplateHost: mantiene el motor como propietario único de la presentación durante todo el ciclo de vida.
- DeviceTemplateContext: modelo de solo lectura para la UI.
- DeviceTemplateAction: acciones emitidas por la plantilla al coordinador.
- DeviceCoordinator: propietario del ciclo de vida, navegación funcional y coordinación.
- ConnectedDevicesRepository: API, pairing, sesión, refresh, heartbeat, permisos y revocación.
- SecureDeviceStore: almacenamiento de secretos y preferencias protegidas.
- TimeTrackingRepository: cliente del plugin de Control Horario, separado de la presentación.

Las plantillas no reciben tokens, pairing secrets, refresh tokens, repositorios ni métodos HTTP. Solo reciben datos de presentación y emiten acciones tipadas. La autorización se comprueba siempre en Bee Core; ocultar un elemento del menú no constituye autorización.

## Templates que deben conservarse

Los identificadores públicos actuales no se renombran:

| ID | Template | Navegación | Composición |
|---|---|---|---|
| bee-horizon | Bee Horizon | Superior, pantalla completa | Hero cards |
| bee-compact | Bee Compact | Inferior, panel de media pantalla | Lista compacta |

Aliases legacy que deben seguir resolviéndose:
- menu-top → bee-horizon
- menu-bottom → bee-compact

El fallback de IDs nulos, antiguos o desconocidos es bee-horizon.

Cada template implementa obligatoriamente los tres estados: connection (dispositivo no vinculado y flujo QR), pending (solicitud enviada y espera de autorización) y active (shell, cabecera, navegación, home, Control Horario y vistas disponibles).

La selección de template y el estado de conexión son dimensiones independientes. Un cambio de template recibido de Bee Core no puede reiniciar ni alterar la sesión.

## Paridad visual obligatoria

La implementación Compose debe reproducir las referencias y el diseño de Bee Devices, no adoptar el aspecto genérico de Bee Moobile. Bee Moobile aporta el patrón arquitectónico, no sustituye la identidad visual de Bee Devices.

Tokens documentados que deben conservarse como punto de partida:
- Fondo #F1F2F4; superficie #FFFFFF.
- Primario #625CE5; primario oscuro #5A56D8.
- Texto #171F30; texto secundario #4F5664; muted #777E8A.
- Borde #D9DCE3; borde suave #E6E7EB.
- Éxito #28B98E; error #C94C60.

Se conservan geometría, tipografía, iconos, ilustraciones originales, orden, textos, proporciones, safe areas, estados disabled/loading y animaciones. Connection conserva cabecera y botón de información, ilustración sin recorte, tarjeta de estado y acción Sincronizar. Sincronización conserva botón acción de cierre a la derecha, título/descripción, tarjeta con identidad Bee Devices, usuario obligatorio, servidor predeterminado https://beecore.beeprojects.net/api inicialmente readonly y editable al tocar, indicador HTTPS activo, QR, separador manual, ayuda e ilustración inferior. La transición entra desde arriba-izquierda hacia abajo-derecha y respeta reduced motion.

No se simplifica ni se rediseña Bee Horizon o Bee Compact para facilitar el port. Las hojas CSS actuales son especificaciones de composición y deben traducirse a tokens, dimensiones y layouts Compose verificables.

## Funcionalidad que debe migrarse

- Escaneo QR con el formato y validación actuales de Bee Devices.
- Pairing contra /connected-devices/pair.
- Estado de pairing contra /connected-devices/pairing-status.
- Recuperación de perfil y template mediante /connected-devices/device/me.
- Establecimiento/renovación de sesión, refresh token y expiraciones.
- Heartbeat, restauración al volver a primer plano y reintentos controlados.
- Persistencia segura, unlink/revocación y limpieza de credenciales.
- Catálogo de capacidades, permisos y etiquetas recibidas del servidor.
- Menús y elementos visibles únicamente cuando las capacidades/permisos correspondientes lo permitan.
- Navegación Home / Control Horario, fichaje y lectura de historial según permisos.
- Perfil/identidad del propietario y descarga/confirmación de imagen si el protocolo la requiere.
- Estados de error, mensajes, loading, bloqueo de acciones y accesibilidad.
- Diagnóstico sin secretos, tokens ni datos personales.

No inventar endpoints ni alterar el contrato de Bee Core durante el port. Cualquier corrección de seguridad debe preservar compatibilidad o documentar y probar el cambio de protocolo por separado.

## Seguridad obligatoria

- HTTPS obligatorio fuera de localhost/desarrollo explícitamente permitido.
- Desactivar redirecciones HTTP y HTTPS en peticiones autenticadas; validar el origen antes de adjuntar credenciales.
- Vincular la sesión al origen de Bee Core y bloquear el cambio de servidor con una sesión activa.
- No registrar tokens, pairing secrets, refresh tokens, QR completos ni datos personales.
- Timeout, cancelación y política de reintentos explícitos.
- Almacenamiento de secretos con Android Keystore y estrategia documentada de invalidación/migración.
- Revocación, expiración, suspensión y unlink limpian la sesión local de forma atómica y cancelan tareas.
- Validar esquema y tamaño de respuestas, incluidas imágenes, antes de decodificar.
- Permisos siempre aplicados por el servidor; el cliente solo refleja el catálogo concedido.
- Pruebas contra redirecciones cross-origin, cambio de host, replay, expiración, revocación y aislamiento de organizaciones.

## Estructura Kotlin propuesta

- app/: MainActivity.kt, BeeDevicesApp.kt, DeviceCoordinator.kt, DeviceUiState.kt, DeviceTemplateContext.kt.
- templates/: BeeTemplateEngine.kt, BeeTemplateHost.kt, BeeMobileTemplate.kt, BeeTemplateTheme.kt.
- templates/horizon/: BeeHorizonTemplate.kt, Connection, Pending, Active, Menu y TimeTracking.
- templates/compact/: BeeCompactTemplate.kt, Connection, Pending, Active, Menu y TimeTracking.
- connection/: ConnectionPage.kt, SynchronizationPage.kt, PendingPage.kt, QrScanner.kt.
- core/: ConnectedDevicesRepository.kt, BeeCoreApi.kt, DeviceSession.kt, DevicePermissions.kt.
- security/: SecureDeviceStore.kt, ServerOriginPolicy.kt.
- plugins/timetracking/: TimeTrackingRepository.kt.
- ui/: BeeButton.kt, BeeCard.kt, BeeField.kt, BeeIcons.kt, BeeDesignTokens.kt.

Los recursos originales (SVG, ilustraciones, logos y fuentes con sus licencias) se trasladan a Android assets/resources sin reconstruirlos con imágenes genéricas.

## Fases y puertas de calidad

### Fase 0 — Inventario y contrato
- Congelar comportamiento y referencias actuales.
- Mapear componentes, endpoints, estados, assets, templates, permisos y pruebas.
- Crear fixtures de respuestas API y catálogo.
- Resultado: matriz de paridad completa.

### Fase 1 — Base nativa y motor de templates
- Proyecto Gradle Kotlin/Compose.
- Motor, definición de template, tema, host y contexto tipado.
- Registro de Bee Horizon y Bee Compact, aliases y fallback.
- Tests unitarios del motor y transiciones.

### Fase 2 — Connection, sincronización y QR
- Reproducir visualmente ambas pantallas iniciales.
- QR, validación de usuario/servidor y pairing real.
- Comparación de capturas a misma resolución y densidad.

### Fase 3 — Sesión y seguridad
- Secure store, recuperación, refresh, heartbeat, polling, expiración, revocación y unlink.
- Pruebas unitarias e integración con MockWebServer.
- Tests de origen, redirecciones y no exposición de secretos.

### Fase 4 — Templates completos
- Bee Horizon y Bee Compact con Connection/Pending/Active.
- Cabeceras, menús, home, Control Horario, historial y demás vistas existentes.
- Visibilidad por permisos/capacidades y callbacks sin acceso al repositorio desde UI.
- Paridad visual de cada pantalla y tamaño soportado.

### Fase 5 — Retirada de Angular/Capacitor
- Sustituir scripts, CI, versionado, instalación y documentación por Gradle/Android.
- Eliminar Angular, TypeScript, Capacitor, Node y artefactos web solo cuando Kotlin cubra toda la funcionalidad.
- No dejar un runtime híbrido oculto.

### Fase 6 — Validación y entrega
- Build Debug y Release.
- Unit tests, instrumented tests, lint y análisis de dependencias.
- Instalación y pruebas en Android físico.
- Capturas comparativas de todos los templates/estados.
- Verificación de QR, pairing, permisos, menú, fichaje, historial, restauración y revocación.
- Documentación de instalación, actualización, firma y rollback.

## Criterios de finalización

La migración solo se declara 100 % cuando:
1. El APK se ejecuta sin Angular, JavaScript, Capacitor ni WebView para la aplicación.
2. Bee Horizon y Bee Compact reproducen sus pantallas y comportamiento.
3. Los tres estados existen en todos los templates.
4. Pairing, sesión, refresh, heartbeat, permisos y revocación conservan compatibilidad con Bee Core.
5. Control Horario y el resto de capacidades mantienen operaciones y restricciones.
6. Las pruebas automatizadas y físicas pasan.
7. Las capturas se comparan contra las referencias aprobadas.
8. CI, versionado, instalación y documentación son nativos.
9. No se integra en main hasta superar todas las puertas anteriores.

## Estado de implementación actualizado (2026-12-02)

El proyecto Android independiente `native-android/` está en la rama `feat/kotlin-native-migration`; `main` permanece intacta y Angular/Capacitor sigue siendo la aplicación de referencia.

### Ya incorporado en Kotlin

- Transporte OkHttp con HTTPS, origen fijado durante sesión, sin redirecciones/cookies/cache/reintentos y timeout total.
- Secure store AES-256-GCM con Android Keystore.
- Pairing QR, restore, Pending→Active, exchange/refresh con request IDs idempotentes, revocación y heartbeat periódico.
- Registro y motor Compose de Bee Horizon/Bee Compact, aliases y fallback.
- Connection, Sincronización/QR y Pending con ilustraciones originales.
- Home y menús de Bee Horizon y Bee Compact, filtrados por capabilities.
- Control Horario: estado, entrada/salida, tiempo trabajado descontando pausas, historial, detalle y solicitudes de corrección.
- Guardas locales de rutas, métodos y capabilities para las operaciones de Control Horario.

### Pruebas y validación

- Se han añadido tests unitarios para origen, transporte, pairing, sesiones, coordinador, templates, revocación y cálculo de tiempo trabajado.
- Se han ejecutado smoke checks Kotlin aislados para reglas de URL y QR.
- **No se ha ejecutado todavía Gradle, la suite Android, CI ni un build APK.**
- No hay validación en dispositivo físico ni comparación de capturas; por tanto, no se declara paridad visual ni funcional completa.

### Pendiente para considerar la migración terminada

1. Ejecutar `./gradlew testDebugUnitTest assembleDebug lint` y corregir cualquier fallo.
2. Obtener una ejecución CI real y validar el APK en Android físico.
3. Probar pairing, restore, refresh, heartbeat, revocación, fichaje, historial y correcciones contra Bee Core.
4. Comparar Connection, Sincronización, Pending, Home, menús y Control Horario con capturas Angular a la misma resolución/densidad; ajustar tipografía, safe areas, dimensiones y animaciones.
5. Completar las funciones de perfil/soporte y demás acciones que deban conservarse.
6. Retirar Angular/Capacitor solo después de superar la regresión funcional y la aceptación visual. No integrar en `main` antes de esa puerta.
