# Bee Devices

Aplicación Android de emparejamiento y operación de dispositivos conectados a Bee Core.

## Motor y plantillas visuales

Bee Devices contiene un motor de plantillas y dos implementaciones visuales standalone e independientes:

- **Bee Horizon** (`bee-horizon`): navegación superior, menú a pantalla completa y composición de inicio amplia. Código en `src/app/templates/bee-horizon/bee-horizon-template.component.ts`.
- **Bee Compact** (`bee-compact`): activador inferior, menú parcial ascendente y composición de inicio compacta. Código en `src/app/templates/bee-compact/bee-compact-template.component.ts`.

### Separación de responsabilidades

- `template.types.ts`: contrato tipado, catálogo e identidad del componente.
- `template.registry.ts`: resolución de identificadores actuales y alias históricos.
- `device-template.component.ts`: host del motor; monta uno de los dos componentes. No contiene markup ni estilos visuales.
- `device-template-base.ts`: contrato compartido de estado y eventos; no contiene presentación.
- `bee-horizon/` y `bee-compact/`: cada carpeta contiene la implementación visual y los estilos exclusivos de su plantilla.

Bee Devices Core conserva autenticación, emparejamiento, permisos, sincronización y operaciones de API. Las plantillas reciben estado mediante inputs y solicitan operaciones mediante outputs; no acceden directamente a la sesión ni realizan llamadas HTTP.

Los identificadores anteriores `menu-top` y `menu-bottom` siguen siendo alias de `bee-horizon` y `bee-compact`. Si no hay asignación o el identificador es desconocido, se utiliza Bee Horizon.

La selección se obtiene de `appearance.templateId` en `GET /connected-devices/device/me`, con compatibilidad para `device.templateId` y `templateId`.

## Desarrollo

- `npm start`: servidor de desarrollo.
- `npm run build`: compilación Angular.
- `npm run cap:sync`: compila y sincroniza los recursos Android.
- `npm run android`: abre el proyecto Android en Android Studio.