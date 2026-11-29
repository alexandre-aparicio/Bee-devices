# Versionado y publicaciones de Bee Devices

Este documento define cómo se identifican, compilan y publican las versiones de Bee Devices.

## Esquema de versión

Se utiliza versionado semántico **MAJOR.MINOR.PATCH** en el campo `version` de `package.json`.

- **MAJOR**: cambios incompatibles en contratos, configuración o comportamiento público.
- **MINOR**: nuevas funcionalidades compatibles.
- **PATCH**: correcciones y mejoras compatibles.

La versión inicial de esta línea de desarrollo es **1.0.0**. Mientras esta entrega siga en una pull request y no haya sido validada en un Android físico, se considera una versión candidata/en desarrollo, no una publicación estable.

## Número de build

Cada ejecución de GitHub Actions utiliza `github.run_number` como número de build. Es un contador creciente del workflow y es independiente de MAJOR.MINOR.PATCH. Los builds locales muestran `local` en la interfaz; para una compilación local reproducible se puede definir `BUILD_NUMBER`.

Android utiliza además un `versionCode` interno generado a partir de la hora de compilación en minutos Unix. Así se mantiene creciente tanto en builds locales como en CI y no se intenta instalar una compilación local con un código inferior al de una compilación descargada. `versionName` utiliza la versión semántica.

## Identificación del APK

Los APK generados por CI se publican con el nombre:

`Bee-Devices-v<version>-build<numero>.apk`

El artefacto de GitHub Actions se llama:

`bee-devices-v<version>-build<numero>`

Ejemplo: `Bee-Devices-v1.0.0-build18.apk`.

La aplicación muestra su versión y número de build en el pie de pantalla. La versión se obtiene de `package.json`; el build se inyecta automáticamente desde GitHub Actions mediante `scripts/write-build-info.mjs`.

## Cuándo incrementar la versión

1. Corregir un error sin añadir funcionalidad: incrementar PATCH.
2. Añadir funcionalidad compatible: incrementar MINOR y poner PATCH a cero.
3. Introducir un cambio incompatible: incrementar MAJOR y poner MINOR/PATCH a cero.
4. No incrementar la versión semántica por cada commit o build. El número de build ya distingue cada compilación.

## Publicación estable

Una versión solo se considera estable después de:

1. Integrar los cambios aprobados en `main`.
2. Completar CI y generar el APK.
3. Probar instalación y funcionamiento en un dispositivo Android físico.
4. Crear el tag Git anotado `v<version>` sobre el commit publicado.
5. Crear una GitHub Release con el mismo número, resumen de cambios y APK correspondiente.

No se deben crear tags de versión estable desde ramas de trabajo ni reutilizar un tag ya publicado. Los APK de pull requests son artefactos de validación, no releases estables.

## Compilación local

En una compilación local, la interfaz indica build `local`. Para fijar un número explícito se puede definir la variable `BUILD_NUMBER` antes de ejecutar el instalador o los scripts npm.

En Windows, utiliza `scripts/install-android.ps1`, que aplica el número de build Android y realiza la compilación/sincronización.
