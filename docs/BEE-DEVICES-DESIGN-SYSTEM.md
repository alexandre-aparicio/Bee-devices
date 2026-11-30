# Bee Devices — Guía estricta de estilo y componentes

> **Ámbito vigente:** exclusivamente las dos pantallas iniciales definidas en [BEE-DEVICES-TWO-SCREENS.md](./BEE-DEVICES-TWO-SCREENS.md): (1) dispositivo sin vincular y (2) ventana de sincronización.
>
> **Regla de precedencia:** las referencias visuales aprobadas por el usuario y esta guía prevalecen sobre prompts, estilos, componentes o pantallas anteriores. No se debe recuperar una apariencia antigua por conveniencia técnica.

## 1. Objetivo del sistema visual

Las dos pantallas deben parecer partes del mismo producto y de la misma sesión de uso. Deben compartir paleta, tipografía, pesos, radios, bordes, superficies, controles, iconografía y ritmo de espaciado. La segunda pantalla puede organizar el contenido de forma distinta, pero no introducir otro lenguaje visual.

La fidelidad a las referencias es un requisito, no una orientación. No se aceptan reinterpretaciones, aproximaciones creativas, cambios de color, sustitución de iconos ni ajustes de composición no solicitados.

## 2. Tokens visuales comunes

Los siguientes valores son los tokens iniciales documentados a partir de las referencias y de la implementación de las dos pantallas. Si una captura aprobada posterior aporta una medida más precisa, actualizar el token aquí y los dos consumidores juntos.

| Token | Valor | Uso |
|---|---|---|
| `--bee-bg` | `#F1F2F4` | Fondo de las dos pantallas |
| `--bee-surface` | `#FFFFFF` | Tarjetas y superficies principales |
| `--bee-primary` | `#625CE5` | Acción principal, enlaces activos y detalles violetas |
| `--bee-primary-dark` | `#5A56D8` | Extremo oscuro del botón principal |
| `--bee-text` | `#171F30` | Títulos y texto principal |
| `--bee-text-secondary` | `#4F5664` | Descripciones y valores |
| `--bee-muted` | `#777E8A` | Ayudas y texto secundario |
| `--bee-border` | `#D9DCE3` | Bordes de controles y elementos secundarios |
| `--bee-border-soft` | `#E6E7EB` | Borde de tarjetas |
| `--bee-control-bg` | `#FFFFFF` | Campos de entrada |
| `--bee-success` | `#28B98E` | Solo estado conectado confirmado |
| `--bee-danger` | `#C94C60` | Mensajes de error |

No introducir nuevos colores de marca por pantalla. Los estados semánticos pueden usar sus tokens, nunca sustituir el color primario.

## 3. Tipografía

- Usar la familia sans-serif nativa ya configurada por la aplicación; no cargar fuentes remotas ni introducir una segunda familia.
- Títulos principales: peso 700–750, color `--bee-text`, interlineado compacto.
- Texto descriptivo: peso regular, color `--bee-text-secondary`, interlineado aproximado 1.45–1.5.
- Etiquetas de campo: peso 600–700, color `--bee-text`.
- Texto de campos: peso regular, color `--bee-text-secondary`.
- Acciones principales: peso 700, blanco, centrado.
- No usar mayúsculas decorativas, tracking o tamaños nuevos sin que aparezcan en las referencias.

## 4. Geometría y espaciado

- Diseñar primero para el viewport móvil de referencia; adaptar a otras dimensiones sin cambiar la jerarquía.
- Mantener safe areas del sistema operativo y scroll vertical cuando el contenido no quepa.
- Tarjetas principales: fondo blanco, borde fino `--bee-border-soft`, radio aproximado 20–23 px y sombra muy discreta.
- Campos: altura de referencia 64–66 px, borde 1–1.5 px, radio 12–14 px, padding horizontal 14–16 px.
- Botón principal: altura de referencia 64–66 px, radio 12–14 px, sin añadir contornos.
- Botón de cerrar: círculo blanco, sombra suave, icono X centrado; posición superior izquierda dentro de la pantalla de sincronización.
- Mantener alineaciones, anchos y espacios de la referencia. No centrar, ensanchar, estrechar ni reordenar elementos por preferencia del implementador.
- Los valores de móvil compacto pueden reducirse proporcionalmente, sin alterar orden ni jerarquía.

## 5. Componentes reutilizables obligatorios

Antes de crear una pantalla nueva, comprobar si estos componentes cubren sus necesidades. Las dos pantallas actuales deben consumir los mismos componentes base, no mantener dos implementaciones visuales divergentes.

### 5.1 `BeeSurfaceCard`

- Superficie blanca, borde suave, radio y sombra comunes.
- Recibe contenido; no define márgenes exteriores ni decisiones de layout de pantalla.
- No añadir cabeceras, colores ni iconos automáticamente.

### 5.2 `BeeField`

- Etiqueta, texto auxiliar opcional, control y mensaje de validación.
- Altura, borde, radio, tipografía, padding e icono consistentes.
- Estados: normal, foco, solo lectura, edición, inválido y deshabilitado.
- El estado solo lectura debe distinguirse sin parecer deshabilitado si el usuario puede tocar para habilitar edición.
- La lógica de validación permanece fuera del componente visual.

### 5.3 `BeePrimaryButton`

- Fondo violeta de marca, texto blanco, peso 700, altura y radio comunes.
- Estados: normal, pulsado, ocupado y deshabilitado.
- Icono opcional alineado con el texto, con tamaño y separación normalizados.
- No cambiar el degradado o añadir sombras distintas por pantalla.

### 5.4 `BeeCloseButton`

- Botón circular blanco con X de trazo fino.
- Mismo diámetro, posición visual, sombra y área táctil en todas las ventanas/pantallas que lo utilicen.
- La acción de cierre la proporciona el consumidor.

### 5.5 `BeeIcon`

- Catálogo central de iconos SVG con identificadores estables.
- SVG con `viewBox` consistente, trazo redondeado y `currentColor` cuando aplique.
- Tamaño, grosor y alineación configurables mediante propiedades, no duplicando SVG en cada pantalla.
- El icono Bee Devices y los símbolos de conexión deben ser assets compartidos; no recrearlos de manera distinta en cada vista.
- No sustituir un icono de referencia por un emoji o un icono genérico.

### 5.6 `BeeFieldLabel` y `BeeHelperText`

- Componentes tipográficos pequeños compartidos por los campos.
- Mantienen color, peso, tamaño y separación vertical.
- No incluir márgenes propios que alteren el ritmo del formulario.

## 6. Reglas de composición por pantalla

La composición concreta de cada vista está descrita en [BEE-DEVICES-TWO-SCREENS.md](./BEE-DEVICES-TWO-SCREENS.md). La guía común no autoriza a cambiar esa composición.

- Pantalla 1: cabecera de vinculación, botón de información, ilustración, tarjeta de estado y acción «Sincronizar».
- Pantalla 2: botón X, título y descripción, tarjeta de formulario, identidad Bee Devices, usuario, servidor API, escaneo QR, separador manual y ayuda.
- No añadir otras pantallas, estados visuales o flujos al alcance documentado sin una nueva petición explícita.

## 7. Iconografía e ilustración

- Mantener la abeja y la ilustración del dispositivo de las referencias. No redibujar ni cambiar su estilo sin autorización.
- La ilustración debe conservar proporciones y encuadre; no recortarla ni sustituirla por una imagen de stock.
- Iconos de interfaz: SVG lineal, esquinas y extremos redondeados, contraste suficiente.
- No mezclar outline, filled, 3D, emojis o estilos de librerías diferentes en una misma vista.
- Los iconos de campos (usuario y servidor) deben compartir tamaño, grosor óptico y alineación.

## 8. Movimiento e interacción

- La ventana de sincronización entra desde arriba a la izquierda hacia abajo a la derecha, de forma suave y breve.
- El movimiento no debe cambiar la posición final ni causar saltos en el layout.
- Respetar `prefers-reduced-motion`.
- El cierre, el foco de edición del servidor y el escaneo deben conservar sus comportamientos funcionales.
- No añadir animaciones a la pantalla 1 que no estén en su referencia.

## 9. Arquitectura y separación de responsabilidades

- Cada pantalla debe ser un componente Angular standalone independiente.
- Los estilos de pantalla se encapsulan; no depender de selectores globales, clases heredadas de otras pantallas o estilos accidentales del shell.
- Los componentes comunes viven en una ubicación compartida (por ejemplo, `src/app/ui/`) y no dentro de una pantalla específica.
- Las pantallas reciben datos por inputs y emiten acciones por outputs.
- La capa visual no accede directamente al almacenamiento de credenciales, permisos, cliente HTTP ni API.
- Los estilos compartidos se definen una vez como tokens y componentes. Prohibido copiar y pegar bloques CSS para simular reutilización.
- Los nombres de clases deben usar el prefijo `bee-` y describir el componente, no el lugar donde se usa.
- No usar `:has()`, selectores globales ni reglas de la plantilla Bee Horizon para estilizar la ventana de vinculación.
- Bee Compact no forma parte de este alcance y no debe modificarse.

## Estado de implementación actual

Esta guía establece el estándar que debe seguir el trabajo visual a partir de ahora; no afirma que toda la biblioteca común ya esté implementada.

- La pantalla sin vincular continúa actualmente dentro de `app.component.ts`.
- La ventana de sincronización ya está separada en `BeePairingDialogComponent`.
- Los componentes comunes descritos en el apartado 5 son el contrato de reutilización que se debe implementar y adoptar progresivamente; no se debe dar por hecho que ya existe un catálogo completo de componentes compartidos.
- Antes de declarar cumplida la reutilización, ambas pantallas deben consumir las mismas implementaciones de tarjeta, campo, botón, cierre e iconografía donde corresponda.

## 10. Reglas estrictas para futuras implementaciones

1. Leer esta guía y la definición de las dos pantallas antes de tocar UI.
2. Usar las capturas aprobadas como contrato visual; no completar huecos con imaginación.
3. Reutilizar tokens y componentes existentes antes de crear variantes.
4. Si un componente existente no coincide con la referencia, corregir el componente compartido, no crear una copia local.
5. No introducir colores, radios, sombras, alturas, iconos o animaciones nuevos sin documentarlos y justificarlos contra la referencia.
6. No cambiar textos, orden, alineación ni jerarquía.
7. No eliminar ni inventar funcionalidad de sincronización, validación, permisos o escaneo.
8. Presentar capturas reales a la misma resolución y escala que las referencias para comparar antes de integrar.
9. Validar build Angular y APK Android; la compilación no sustituye la revisión visual.
10. No fusionar a `main` hasta que la fidelidad visual y las pruebas necesarias estén verificadas.

## 11. Lista de comprobación de aceptación

- [ ] Solo están definidas las dos pantallas del documento de alcance.
- [ ] Ambas usan exactamente los mismos tokens de marca.
- [ ] Tarjetas, campos, botones, cierre e iconos proceden de componentes compartidos.
- [ ] No hay clases heredadas ni estilos cruzados entre pantallas.
- [ ] Orden, textos, proporciones y jerarquía coinciden con las referencias.
- [ ] La URL API y el comportamiento de edición corresponden a la configuración funcional real.
- [ ] El nombre de usuario es obligatorio.
- [ ] «Vincular dispositivo» no aparece en la segunda pantalla.
- [ ] La animación diagonal y el cierre funcionan.
- [ ] Build Angular y APK Android pasan.
- [ ] Capturas Android revisadas visualmente contra ambas referencias.
