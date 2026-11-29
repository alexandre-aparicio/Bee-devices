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


## Plantillas visuales de Bee Devices

La aplicación incluye un motor de plantillas compiladas dentro del APK. Bee Devices Core conserva autenticación, emparejamiento, permisos y sincronización; la presentación de las plantillas vive en el componente standalone `src/app/templates/device-template.component.ts`. El motor mantiene un contrato tipado y un registro (`template.types.ts` y `template.registry.ts`); la vista recibe el estado y comunica las acciones mediante inputs y outputs, sin apropiarse del cliente HTTP ni de la lógica de sesión.

Plantillas incluidas:

- `bee-horizon` — **Bee Horizon** (predeterminada): conserva el menú superior y el panel de navegación a pantalla completa.
- `bee-compact` — **Bee Compact**: conserva el menú inferior izquierdo y el panel de navegación parcial desde abajo, con inicio compacto.

La posición del menú es una propiedad independiente del identificador: Bee Horizon usa `menuPosition: top` y Bee Compact usa `menuPosition: bottom`. Los identificadores anteriores `menu-top` y `menu-bottom` siguen siendo aceptados como alias para no romper asignaciones existentes de Bee Core. La resolución está centralizada en el registro; la vista concreta está desacoplada de `app.component.ts` y se comunica con el núcleo mediante un contrato de propiedades y eventos.

La selección se obtiene de `appearance.templateId` en la respuesta de `GET /connected-devices/device/me`. También admite `device.templateId` como compatibilidad. Si el campo no llega, está vacío o contiene un identificador no reconocido, se aplica `bee-horizon`. Por tanto, esta primera entrega no requiere cambios en Bee Core: todos los dispositivos usan la plantilla predeterminada hasta que el servidor envíe una asignación de tenant.

El emparejamiento solicita un nombre obligatorio antes de habilitar el lector QR. La configuración de Bee Core permanece plegada y conserva la dirección API actual. La aprobación continúa realizándose en Bee Core y el dispositivo cambia automáticamente a la pantalla principal cuando recibe el estado activo.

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
