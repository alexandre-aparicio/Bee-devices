# Arquitectura de estados y templates

## Objetivo

El motor de templates es el único propietario de la presentación de Bee Devices. No debe existir ninguna pantalla de ciclo de vida montada directamente desde `AppComponent`.

Cada template implementa los tres estados de presentación:

| Estado del cliente | Estado visual | Responsabilidad del template |
|---|---|---|
| `unpaired` | `Connection` | Vinculación, entrada al flujo de sincronización y formulario/QR |
| `pending` | `Pending` | Espera y comprobación de autorización |
| `active` | `Active` | Aplicación principal, encabezado y navegación propios del template |

Todos los templates compilados deben cubrir los tres estados. No se permite que un template solo exista para el estado activo.

## Selección del template

- `DEFAULT_DEVICE_TEMPLATE_ID` define el template que se utiliza cuando todavía no existe una asignación de Bee Core. Actualmente es `bee-horizon`.
- El dispositivo nuevo y las sesiones pendientes utilizan el template predeterminado.
- Cuando el cliente recupera el perfil activo desde `GET /connected-devices/device/me`, adopta el template asignado por Bee Core.
- Los identificadores ausentes, antiguos o desconocidos se resuelven al template predeterminado.
- El estado del dispositivo y el template son dimensiones independientes: cambiar de estado no debe cambiar el template; cambiar de template no debe alterar el emparejamiento, la autorización ni las capacidades.

## Límites de responsabilidad

### AppComponent

- Inicializa y coordina la aplicación.
- Conserva el cliente de Bee Core y las operaciones de ciclo de vida.
- Pasa al motor un contexto de presentación de solo lectura.
- Recibe acciones del template mediante outputs y delega las operaciones correspondientes.

No contiene el markup de Connection, Pending ni Active y no selecciona directamente qué pantalla mostrar.

### DeviceTemplateComponent

Es el host del motor. Resuelve el identificador y monta exactamente una implementación de template. Debe estar presente tanto si el dispositivo está sin vincular como si está pendiente o activo.

### Cada template

Cada implementación (Bee Horizon, Bee Compact y futuras) presenta los estados Connection, Pending y Active. Puede reutilizar componentes funcionales compartidos, pero la composición visual y la identidad de cada estado pertenecen al template.

- Connection incluye la pantalla de vinculación y el acceso al formulario de sincronización/QR.
- Pending presenta la solicitud enviada y su autorización.
- Active contiene la aplicación principal, su encabezado y su navegación.

Los encabezados de conexión y de aplicación son componentes distintos porque tienen responsabilidades diferentes. Ambos se integran en cada template.

### Core y cliente de Bee Core

El cliente conserva credenciales, sesión, Bluetooth/QR, autorización, capacidades y llamadas API. Los templates no reciben `ConnectedDevicesClient`, credenciales ni métodos de API.

Reciben `DeviceTemplateContext`, que contiene únicamente datos de lectura necesarios para la presentación, y emiten acciones al coordinador.

## Contrato de estados obligatorio

`DeviceTemplateDefinition.states` declara los estados que debe presentar cada template. La lista requerida es:

- `connection`
- `pending`
- `active`

Al añadir un template, deben implementarse los tres estados y registrarse en `DEVICE_TEMPLATES`. No se debe crear un flujo de onboarding paralelo fuera del motor.

## Organización de CSS (fase posterior)

La arquitectura deja establecido este destino para la siguiente fase visual:

- **Un único CSS global:** `src/styles.css`. Contendrá reset, tipografía, tokens globales y estilos verdaderamente compartidos.
- **Un CSS por template:** dentro de cada carpeta, por ejemplo `src/app/templates/bee-horizon/bee-horizon-template.css` y `src/app/templates/bee-compact/bee-compact-template.css`. Cada uno define la presentación de Connection, Pending y Active de su template.
- No habrá hojas globales adicionales como `connection-flow.css`; sus reglas compartidas se consolidarán en `src/styles.css`.
- Los componentes funcionales compartidos no tendrán sistemas visuales paralelos ni estilos duplicados. Los estilos de presentación se resolverán mediante los tokens globales y el CSS del template anfitrión.
- La migración de CSS es una fase separada: esta refactorización arquitectónica no pretende rediseñar ni ajustar medidas visuales.

## Criterios de aceptación

1. AppComponent monta siempre `bee-device-template`.
2. El motor selecciona un template también en estados unpaired y pending.
3. Bee Horizon y Bee Compact incluyen Connection, Pending y Active.
4. Un dispositivo sin asignación usa Bee Horizon como default en los tres estados.
5. La asignación de Bee Core cambia el template sin cambiar el estado funcional.
6. Los templates reciben solo contexto de lectura y emiten acciones; no acceden al cliente ni a la sesión.
7. El flujo actual de QR, autorización, restauración de sesión, heartbeat y capacidades conserva su comportamiento.
