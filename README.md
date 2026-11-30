# Bee Devices

Aplicación Android compañera de **Bee Core**. Permite vincular un teléfono como dispositivo físico de la empresa y consultar únicamente las capacidades que Bee Core haya concedido.

## Funcionalidad

- Escaneo de QR mediante la cámara y ML Kit de Google.
- Solicitud de emparejamiento y espera de aprobación por parte de la empresa.
- Estado pendiente y emparejado restaurado automáticamente al reabrir la aplicación.
- Credencial de emparejamiento persistida mediante el almacenamiento nativo de Capacitor Preferences.
- Consulta de los permisos y sus etiquetas reales desde Bee Core; no existe un catálogo local fijo.
- Desvinculación y actualización del estado del dispositivo.

## Conexión con Bee Core

Servidor predeterminado:

`https://beecore.beeprojects.net/api`

La URL se puede cambiar en Ajustes para entornos de desarrollo. La aplicación usa estas rutas:

| Método | Ruta | Uso |
|---|---|---|
| POST | `/connected-devices/pair` | Intercambia el token QR de un solo uso y recibe la credencial pendiente |
| GET | `/connected-devices/pairing-status` | Comprueba la aprobación y recibe los permisos declarados por conectores instalados |
| GET | `/connected-devices/device/me` | Obtiene el dispositivo, permisos concedidos y etiquetas dinámicas |
| POST | `/connected-devices/device/heartbeat` | Actualiza la última conexión |
| POST | `/connected-devices/device/unlink` | Desvincula el dispositivo y revoca su credencial |

El QR debe tener el formato `bee-device://pair?token=...`. La aprobación se realiza en Bee Core; escanear el QR no concede permisos. Las claves y etiquetas se reciben del servidor a partir de los manifiestos de los conectores instalados y habilitados. La aplicación no solicita, modifica ni amplía capacidades.

## Instalación y actualización en Windows

### Requisitos del ordenador

- Git.
- Node.js 22 LTS o superior.
- JDK 21.
- Android SDK y Android SDK Platform-Tools (`adb`).
- Depuración USB activada en el teléfono Android.

Configura `JAVA_HOME`, `ANDROID_HOME` (o `ANDROID_SDK_ROOT`) y añade `platform-tools` al `PATH`.

### Instalación automática desde un clon limpio

Abre PowerShell y ejecuta:

```powershell
git clone https://github.com/alexandre-aparicio/Bee-devices.git
cd Bee-devices
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\install-android.ps1
```

El script:

1. Comprueba que estás en `main` y que no hay cambios locales sin guardar.
2. Hace `git fetch` y `git pull --ff-only origin main`.
3. Instala dependencias npm.
4. Genera el proyecto Android de Capacitor si todavía no existe.
5. Compila Angular y sincroniza Capacitor.
6. Compila el APK debug e intenta instalarlo por USB con `adb install -r`.

Conecta el teléfono, acepta el aviso de autorización de depuración USB y vuelve a ejecutar el script. Si hay varios teléfonos conectados, indica el serial:

```powershell
.\scripts\install-android.ps1 -DeviceSerial "SERIAL_DEL_TELEFONO"
```

Para compilar el APK sin instalarlo en un teléfono:

```powershell
.\scripts\install-android.ps1 -BuildOnly
```

Para hacer una instalación realmente limpia:

```powershell
.\scripts\install-android.ps1 -CleanInstall
```

**Atención:** `-CleanInstall` desinstala la aplicación anterior y elimina sus datos locales, incluida la credencial persistente de emparejamiento. Después habrá que generar un nuevo QR y autorizar el teléfono desde Bee Core. Sin ese parámetro, `adb install -r` actualiza la aplicación conservando sus datos.

El APK generado queda en:

`android/app/build/outputs/apk/debug/app-debug.apk`

### Actualizar e instalar desde un proyecto que ya está clonado (comando recomendado)

Cuando se quiera traer la última versión de `main`, compilarla e instalarla en el Android conectado, abre PowerShell y ejecuta:

```powershell
cd "C:\Users\toras\StudioProjects\Bee-devices"
git switch main
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\install-android.ps1
```

El script realiza automáticamente el `fetch` y el `pull --ff-only`, instala dependencias, sincroniza Capacitor, compila el APK e instala la actualización. No hace falta ejecutar manualmente `git pull`, Gradle ni `adb install`.

Si hay más de un dispositivo Android conectado:

```powershell
.\scripts\install-android.ps1 -DeviceSerial "SERIAL_DEL_TELEFONO"
```

**Importante:** el script se detiene si la rama actual no es `main` o si hay cambios locales sin guardar. La instalación normal conserva los datos y el emparejamiento del dispositivo. No usar `-CleanInstall` salvo que se quiera borrar esos datos y volver a emparejar.

### Instalación manual

Si prefieres ejecutar los pasos manualmente:

```powershell
npm install
npm run android:add
npm run cap:sync
cd android
.\gradlew.bat assembleDebug
adb install -r .\app\build\outputs\apk\debug\app-debug.apk
```

Ejecuta `npm run android:add` solo cuando todavía no exista la carpeta `android`.


## Motor y plantillas visuales

Bee Devices dispone de un motor de templates standalone con dos implementaciones visuales:

- **Bee Horizon** (`bee-horizon`): navegación superior, menú a pantalla completa y composición de inicio amplia.
- **Bee Compact** (`bee-compact`): activador inferior, menú parcial ascendente y composición de inicio compacta.

### Presentación integral por estado

El motor controla toda la experiencia, no solo la aplicación principal. Cada template implementa los tres estados del ciclo de vida:

- **Connection:** dispositivo sin vincular, pantalla de vinculación y formulario de sincronización/QR.
- **Pending:** solicitud enviada y espera de autorización de Bee Core.
- **Active:** aplicación principal, encabezado y navegación propios del template.

Los estados y el template seleccionado son independientes. Los dispositivos sin asignación utilizan Bee Horizon como template predeterminado, también en Connection y Pending. Cuando Bee Core devuelve el perfil activo, se aplica el template asignado sin cambiar el flujo funcional.

### Separación de responsabilidades

- `template.types.ts`: contrato tipado, catálogo, estados requeridos y contexto de presentación.
- `template.registry.ts`: resolución de identificadores actuales, alias históricos y template predeterminado.
- `device-template.component.ts`: host del motor; monta el template seleccionado para cualquier estado.
- `device-template-base.ts`: contrato compartido de inputs de presentación y outputs de acciones.
- `connection-screen.component.ts`: estructura reutilizable de cabecera y zona de contenido del flujo de conexión.
- `bee-horizon/` y `bee-compact/`: cada template implementa Connection, Pending y Active.
- `connected-devices.client.ts`: conserva sesión, credenciales, autorización, capacidades y comunicación con Bee Core.

Los templates reciben un contexto de solo lectura (`DeviceTemplateContext`), no el cliente de conexión ni credenciales. Solicitan operaciones mediante outputs; no realizan llamadas HTTP ni gestionan la sesión.

Los identificadores anteriores `menu-top` y `menu-bottom` siguen siendo alias de `bee-horizon` y `bee-compact`. Los identificadores ausentes o desconocidos utilizan Bee Horizon.

La selección asignada se obtiene de `appearance.templateId` en `GET /connected-devices/device/me`, con compatibilidad para `device.templateId` y `templateId`.

### Organización de estilos

La presentación está externalizada y organizada en tres niveles:

- **CSS global único:** `src/styles.css`, con tipografía, reset, tokens globales, controles base y reglas de accesibilidad.
- **Bee Horizon:** `src/app/templates/bee-horizon/bee-horizon-template.css`, con Connection, formulario QR, Pending, Active y Control Horario.
- **Bee Compact:** `src/app/templates/bee-compact/bee-compact-template.css`, con los mismos tres estados y su propia composición visual.

`AppComponent` y los componentes funcionales compartidos ya no contienen bloques de estilos inline. Se elimina `src/styles/connection-flow.css`: sus reglas se integran en cada CSS de template para que cada uno pueda evolucionar de forma independiente. La consolidación conserva las medidas y la apariencia existentes; no introduce un rediseño.

- [Arquitectura de estados y templates](docs/TEMPLATE-STATE-ARCHITECTURE.md): contrato obligatorio y criterios de aceptación.
- [Definición visual de las pantallas de conexión](docs/BEE-DEVICES-TWO-SCREENS.md): referencias de Connection y sincronización.
- [Guía del sistema de diseño](docs/BEE-DEVICES-DESIGN-SYSTEM.md): tokens y reglas visuales.
- [Bee UI Kit](docs/BEE-UI-KIT.md): biblioteca común de controles, wrappers y tokens por template.

## Desarrollo web

```powershell
npm install
npm start
```

El escáner de cámara requiere Android nativo; la vista web permite revisar la interfaz, pero no sustituye la prueba en un teléfono.

## Arquitectura

- Angular standalone para estado y lógica de aplicación.
- CSS global propio, sin Ionic UI ni estilos remotos.
- Capacitor 7 para Android.
- ML Kit Barcode Scanning para QR.
- Cliente HTTP aislado en `src/app/connected-devices.client.ts`.
- Persistencia nativa de la credencial de dispositivo mediante Capacitor Preferences.

## Seguridad y autoridad

Bee Devices es un cliente de dispositivo, no un usuario ni una vía para saltarse permisos. Bee Core sigue siendo la autoridad para tenant, membresía, estado del dispositivo y concesión/revocación de capacidades. El cliente falla cerrado ante credenciales rechazadas. Las operaciones de negocio (TPV, inventario, control horario u otras) se habilitan mediante los conectores y permisos correspondientes.

## Control Horario — implementado y validado

La integración de Control Horario en Bee Devices está implementada en `main` y el usuario ha confirmado que la actualización e instalación en Android funcionan correctamente.

- **Menú principal:** botón superior izquierdo que abre el menú inferior animado.
- **Submenús por permisos:** Entrada / Salida aparece con `clock-in` o `clock-out`; Jornadas aparece con `records.read`. Las pantallas y acciones respetan sus permisos.
- **Fichaje:** pantalla de entrada/salida con estado de jornada y contador de tiempo trabajado actualizado automáticamente.
- **Historial:** consulta de jornadas en su apartado independiente.
- **Actualización tras emparejar:** se refrescan los datos y capacidades del dispositivo tras la aprobación, para mostrar las opciones autorizadas sin reiniciar la aplicación.
- **Diseño:** navegación y pantallas de Control Horario rediseñadas para una experiencia móvil coherente.

Los cambios de interfaz y cliente están integrados en Bee Devices. La autorización y el estado de fichaje permanecen bajo la autoridad de Bee Core. La prueba de instalación en un dispositivo Android físico ha sido confirmada por el usuario el 29 de noviembre de 2026.

**Nota de diagnóstico:** el mensaje «the linker user does not have the required control horario role» se produjo al probar con un superadministrador; con un administrador funciona correctamente. No se considera una incidencia pendiente y no debe motivar cambios de autorización.

## Versiones y compilaciones

Bee Devices utiliza versionado semántico (`MAJOR.MINOR.PATCH`) y un número de build correlativo de GitHub Actions. La versión funcional se mantiene en `package.json`; cada build de CI recibe `github.run_number`; Android genera además un `versionCode` interno creciente basado en el momento de compilación. Los APK se publican como `Bee-Devices-v<version>-build<numero>.apk` y la aplicación muestra ambos valores en pantalla.

La versión `1.0.0` es la línea inicial en desarrollo; no se considera release estable hasta su validación física y publicación formal. Consulta [VERSIONING.md](VERSIONING.md) para las reglas y el procedimiento, y [CHANGELOG.md](CHANGELOG.md) para el historial.
