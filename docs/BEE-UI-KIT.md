# Bee Devices — Bee UI Kit

## Objetivo

Bee Devices usa una biblioteca de componentes común para que las plantillas no tengan que volver a implementar botones, tarjetas, campos o controles. La biblioteca aporta comportamiento, accesibilidad y estructura; cada template conserva el control de su identidad visual y de la composición de pantalla.

## Base técnica

- Angular Material y Angular CDK, alineados con la versión Angular del proyecto (22.2.7).
- Angular Material aporta los controles visuales y sus patrones de interacción.
- Los componentes públicos de la aplicación viven en `src/app/shared/ui/` y encapsulan Material.
- Las plantillas no deben importar directamente componentes de Angular Material. Deben consumir los componentes Bee para mantener una API estable y evitar acoplar la UI a la librería externa.

Se elige Angular Material por su integración directa con Angular, su catálogo de botones, tarjetas y formularios, y su sistema de temas. PrimeNG no se incorpora en esta fase: la línea documentada consultada es v21 y su roadmap sitúa la compatibilidad con Angular 22 en PrimeNG v22. No se debe forzar una versión cuya compatibilidad con la versión actual del proyecto no esté confirmada.

## Componentes Bee disponibles

| Componente | Responsabilidad |
|---|---|
| `BeeButtonComponent` (`bee-button`) | Acción primaria, secundaria o de texto; estados disabled y loading |
| `BeeCardComponent` (`bee-card`) | Superficie común con contenido proyectado; variantes outlined y flat |
| `BeeFieldComponent` (`bee-field`) | Campo de texto con contenido proyectado, prefijo/sufijo, readonly, required y eventos de valor/foco |

Exportaciones centralizadas en `src/app/shared/ui/bee-ui.ts`.

Ejemplo de uso:

```ts
import { BeeButtonComponent, BeeCardComponent, BeeFieldComponent } from '../shared/ui/bee-ui';

@Component({
  standalone: true,
  imports: [BeeButtonComponent, BeeCardComponent, BeeFieldComponent],
  // ...
})
export class ExampleComponent {}
```

```html
<bee-card [outlined]="true">
  <bee-field
    label="Nombre del dispositivo"
    [value]="deviceName"
    (valueChange)="deviceName = $event">
  </bee-field>
  <bee-button (click)="save()">Guardar</bee-button>
</bee-card>
```

## Reparto de estilos

### Global: `src/styles.css`

Única hoja global. Contiene el tema base de Angular Material, estructura y estilos funcionales compartidos de los componentes Bee, valores fallback de los tokens `--bee-ui-*`, reset, tipografía y reglas globales existentes. No debe contener colores o ajustes exclusivos de una plantilla.

### Por template

Cada CSS define sus propios tokens bajo el selector raíz correspondiente: `.template-bee-horizon` en `bee-horizon-template.css` y `.template-bee-compact` en `bee-compact-template.css`.

Tokens iniciales: `--bee-ui-primary`, `--bee-ui-on-primary`, `--bee-ui-surface`, `--bee-ui-text`, `--bee-ui-muted`, `--bee-ui-border`, `--bee-ui-radius`, `--bee-ui-card-radius` y `--bee-ui-control-height`.

Cada template puede modificar estos valores sin duplicar la lógica ni los componentes.

## Reglas obligatorias

1. No implementar un botón, tarjeta o campo nuevo si existe su equivalente Bee.
2. No importar Angular Material directamente desde los templates o pantallas funcionales; ampliar el wrapper Bee cuando falte una capacidad.
3. Los componentes compartidos no deciden la distribución, anchura exterior, márgenes de pantalla ni jerarquía del contenido.
4. Los templates controlan layout y tokens visuales; no duplican comportamiento.
5. Los componentes Bee no acceden a sesión, credenciales, cliente HTTP ni APIs de Bee Core.
6. Los formularios conservan validación y reglas de negocio en el consumidor; el componente visual solo presenta estados y emite cambios.
7. No migrar pantallas en bloque. Sustituir componentes existentes progresivamente y comparar capturas para garantizar que no cambia la apariencia aprobada.

## Adopción inicial

Los wrappers ya se utilizan en los flujos de ciclo de vida:

- Connection: tarjeta y botón de sincronización compartidos en Bee Horizon y Bee Compact.
- Sincronización/QR: tarjetas, botón QR y campos de usuario/servidor compartidos.
- Pending: tarjeta de autorización y botón de comprobación compartidos.

La distribución y los estilos existentes siguen perteneciendo a cada template. Los componentes Bee reciben clases visuales del consumidor y proyectan iconos o contenido auxiliar para conservar las composiciones aprobadas.

La migración del resto de Active y Control Horario queda progresiva: no se deben sustituir controles sin comparar su comportamiento y apariencia. Antes de integrar en `main`, ejecutar build Angular, validación Android y revisión visual en ambos templates.


## Tarjetas Bee UI

- La implementación y la apariencia base de todas las tarjetas viven en `BeeCardComponent` y `bee-card.component.css`.
- Fondo, borde, radio y sombra se aplican una sola vez desde el componente, usando los tokens `--bee-ui-*` del template activo.
- Connection y Synchronization consumen el mismo `bee-card`. Connection utiliza la composición vertical; Synchronization utiliza variantes de distribución para su tarjeta principal y su tarjeta multimedia.
- Los CSS de las páginas y templates solo controlan composición, proporciones, contenido proyectado y adaptaciones propias de cada pantalla. No deben volver a declarar fondo, borde, radio o sombra de una tarjeta.
- No crear clases paralelas como `.connection-card` para volver a implementar la apariencia de Bee Card. Si hace falta una variante, se añade al Bee UI Kit y se consume mediante `hostClass` o las propiedades públicas del componente.
