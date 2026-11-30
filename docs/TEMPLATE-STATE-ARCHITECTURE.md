# Arquitectura de estados y templates

## Objetivo

El motor de templates es el único propietario de la presentación de Bee Devices. Ninguna pantalla del ciclo de vida se monta directamente desde `AppComponent`.

Cada template implementa los tres estados:

| Estado del cliente | Estado visual | Responsabilidad |
|---|---|---|
| `unpaired` | `Connection` | Vinculación y acceso al formulario de sincronización/QR |
| `pending` | `Pending` | Solicitud enviada y espera de autorización |
| `active` | `Active` | Aplicación principal, encabezado y navegación propios del template |

Todos los templates compilados deben cubrir los tres estados.

## Selección del template

- `DEFAULT_DEVICE_TEMPLATE_ID` define el template cuando todavía no existe asignación de Bee Core. Actualmente es `bee-horizon`.
- Los dispositivos nuevos y las sesiones pendientes utilizan el template predeterminado.
- Al recuperar el perfil activo desde `GET /connected-devices/device/me`, el cliente adopta el template asignado por Bee Core.
- Los identificadores ausentes, antiguos o desconocidos se resuelven al template predeterminado.
- El estado del dispositivo y el template son dimensiones independientes: cambiar de estado no cambia el template; cambiar de template no altera emparejamiento, autorización ni capacidades.

## Límites de responsabilidad

### AppComponent

- Inicializa y coordina la aplicación.
- Conserva las operaciones de ciclo de vida y delega en `ConnectedDevicesClient`.
- Pasa al motor un contexto de presentación de solo lectura.
- Recibe acciones del template mediante outputs y ejecuta las operaciones correspondientes.

No contiene el markup de Connection, Pending ni Active y no selecciona directamente qué pantalla mostrar.

### DeviceTemplateComponent

Es el host del motor. Resuelve el identificador y monta una implementación de template tanto en estados no emparejados como pendientes y activos. Debe estar presente durante todo el ciclo de vida.

### Cada template

Bee Horizon, Bee Compact y cualquier template futuro implementan Connection, Pending y Active.

- **Connection:** incluye la pantalla de vinculación y el diálogo/formulario de sincronización QR.
- **Pending:** presenta la solicitud y su autorización.
- **Active:** contiene la aplicación principal, su encabezado y su navegación.

Los encabezados de conexión y aplicación son componentes distintos porque tienen responsabilidades diferentes. Ambos se integran en cada template. Se pueden reutilizar componentes funcionales, pero la composición visual y la identidad de cada estado pertenecen al template anfitrión.

### Core y cliente de Bee Core

El cliente conserva credenciales, sesión, emparejamiento, autorización, capacidades y llamadas API. Los templates no reciben `ConnectedDevicesClient`, credenciales ni métodos de API.

Reciben `DeviceTemplateContext`, con los datos de lectura necesarios para la presentación, y emiten acciones al coordinador. Control Horario recibe las capacidades como datos de entrada; su componente visual no inyecta ni conoce `ConnectedDevicesClient`. El acceso al conector se encapsula en `TimeTrackingApiService`, separado de la presentación.

## Contrato obligatorio

`DeviceTemplateDefinition.states` declara los estados que debe presentar cada template:

- `connection`
- `pending`
- `active`

Al añadir un template, deben implementarse los tres estados y registrarse en `DEVICE_TEMPLATES`. No se crea un flujo de onboarding paralelo fuera del motor.

## Organización de CSS

La consolidación está aplicada:

- **CSS global único:** `src/styles.css`, con tipografía, reset, tokens globales, controles base y reglas de accesibilidad.
- **Bee Horizon:** `src/app/templates/bee-horizon/bee-horizon-template.css`, con Connection, sincronización/QR, Pending, Active, Control Horario e iconografía.
- **Bee Compact:** `src/app/templates/bee-compact/bee-compact-template.css`, con Connection, sincronización/QR, Pending, Active y Control Horario.

Los componentes de presentación de Connection, Pending y Control Horario no mantienen hojas globales ni estilos inline propios: los estilos de cada experiencia se cargan desde el CSS del template anfitrión. `AppComponent` tampoco contiene estilos. Se ha eliminado `src/styles/connection-flow.css`; sus reglas se han incorporado a las dos hojas de template para permitir que evolucionen independientemente.

La migración es estructural, no un rediseño: conserva las reglas, medidas y composición visual existentes.

## Criterios de aceptación

1. AppComponent monta siempre `bee-device-template`.
2. El motor selecciona un template en los estados unpaired, pending y active.
3. Bee Horizon y Bee Compact incluyen los tres estados.
4. Un dispositivo sin asignación usa Bee Horizon en Connection, Pending y Active.
5. La asignación de Bee Core cambia el template sin cambiar el estado funcional.
6. Los templates reciben solo contexto de lectura y emiten acciones; no acceden al cliente ni a la sesión.
7. Control Horario no depende directamente de `ConnectedDevicesClient`; la comunicación del plugin se encapsula en `TimeTrackingApiService`.
7. Se conserva el comportamiento de QR, autorización, restauración de sesión, heartbeat y capacidades.
