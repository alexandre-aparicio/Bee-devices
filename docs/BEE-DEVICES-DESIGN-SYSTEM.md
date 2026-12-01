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

## 5. Sistema obligatorio de ocupación vertical y scroll

Esta norma se aplica a todas las pantallas y templates. No es una preferencia visual ni una regla opcional: cada pantalla debe comportarse correctamente tanto cuando su contenido cabe en el espacio disponible como cuando lo supera.

### 5.1 Los dos modos de layout

**Modo `fit` — el contenido cabe, sin scroll vertical**

- La pantalla ocupa todo el alto útil disponible del viewport, respetando las safe areas y descontando las zonas reservadas por el shell o el sistema.
- La estructura conserva las dimensiones propias de sus elementos no flexibles (por ejemplo, cabeceras, controles e imágenes con proporción definida).
- El área de contenido utiliza el espacio restante disponible. Los componentes que estén diseñados para crecer pueden expandirse para aprovecharlo.
- Cuando una composición define secciones de igual tamaño, estas se reparten el espacio disponible en partes exactamente iguales.
- No debe quedar un hueco inferior accidental ni contenido cortado.
- No se permite scroll vertical de la pantalla en este modo.

**Modo `content` — el contenido supera el espacio disponible, con scroll**

- La pantalla adopta la altura natural que necesita el contenido, como mínimo el alto útil del viewport.
- Los componentes mantienen sus dimensiones y proporciones naturales; no se comprimen ni se estiran para forzar que todo quepa.
- Las secciones de igual tamaño dejan de estar obligadas a repartirse el viewport: siguen la altura que requiera su contenido y la regla específica de su componente.
- El scroll vertical queda habilitado para poder acceder a todo el contenido.
- No se permite ocultar contenido, solapar elementos ni limitar el desplazamiento mediante alturas máximas u overflow que impidan llegar al final.

### 5.2 Selección y actualización del modo

- El modo se determina a partir de la relación entre el espacio útil realmente disponible y la altura real necesaria para presentar el contenido completo.
- La medición debe contemplar el contenido renderizado, la cabecera y demás elementos que consuman espacio vertical, así como safe areas y cualquier área reservada por la aplicación.
- La solución debe reaccionar a cambios de tamaño del viewport, orientación, aparición/desaparición de contenido, cambios de fuente, carga de imágenes y cambios dinámicos de estado.
- La detección no puede depender de una condición circular en la que activar el scroll o cambiar el modo altere la propia medición utilizada para decidirlo. Debe existir un mecanismo común, estable y verificable de medición y selección.
- La lógica de selección del modo debe centralizarse y reutilizarse; no se implementarán detectores distintos ni cálculos improvisados en cada pantalla o template.
- El cambio entre `fit` y `content` no debe producir saltos visibles, pérdida de posición, recortes ni parpadeos.

### 5.3 Restricciones de implementación

- No resolver este comportamiento mediante alturas fijas arbitrarias, valores mágicos, `overflow: hidden` para esconder el desbordamiento ni reglas CSS aisladas por pantalla.
- No aplicar `height: 100%` sin que toda la cadena de contenedores tenga una altura disponible definida y comprobada.
- No forzar que todas las tarjetas crezcan: solo se expanden en modo `fit` aquellas que, por la composición de la pantalla, deban ocupar el espacio libre.
- No reducir tipografías, paddings o controles automáticamente para evitar el scroll, salvo que exista una regla responsive explícita y aprobada para ese breakpoint.
- Los templates pueden decidir la composición y qué regiones son expandibles, pero deben respetar el contrato común de los modos `fit` y `content`.

### 5.4 Criterios obligatorios de validación

Cada pantalla debe comprobarse, como mínimo, en estos escenarios:

1. Contenido corto en viewport alto: modo `fit`, ocupa el alto útil completo y no deja hueco inferior.
2. Contenido justo al límite: no aparece scroll innecesario ni se corta el último elemento.
3. Contenido largo: modo `content`, scroll funcional hasta el último elemento y sin compresión.
4. Cambio de orientación o tamaño: el modo se recalcula y la composición sigue siendo correcta.
5. Contenido dinámico: añadir o retirar bloques, mostrar errores o ayudas y cargar contenido recalcula el modo correctamente.

La validación debe incluir capturas y comprobación funcional en los escenarios con y sin scroll. Una compilación correcta, por sí sola, no demuestra que esta norma se cumpla.

## 6. Componentes reutilizables obligatorios

La implementación técnica y sus APIs están documentadas en [BEE-UI-KIT.md](./BEE-UI-KIT.md). Los componentes Bee encapsulan Angular Material; las plantillas no deben importar Material directamente.

Antes de crear una pantalla nueva, comprobar si estos componentes cubren sus necesidades. Las dos pantallas actuales deben consumir los mismos componentes base, no mantener dos implementaciones visuales divergentes.

### 5.1 `BeeButtonComponent` (`bee-button`)



- Acción primaria, secundaria o de texto.

- Estados disabled y loading.

- El consumidor proporciona el texto, iconos y acción.

- El color, altura, radio y tipografía proceden de los tokens del template.



### 5.2 `BeeCardComponent` (`bee-card`)



- Superficie de contenido con variantes outlined y flat.

- Recibe contenido proyectado; no decide márgenes exteriores ni layout.



### 5.3 `BeeFieldComponent` (`bee-field`)



- Campo de texto con etiqueta, ayuda, error, readonly, required y disabled.

- Emite cambios de valor y blur.

- No contiene reglas de negocio ni decide la validación.



### 5.4 Ampliación del catálogo



Los componentes nuevos se añaden en `src/app/shared/ui/` y se exportan desde `bee-ui.ts`. No se deben crear implementaciones duplicadas dentro de cada template.

## 7. Reglas de composición por pantalla

La composición concreta de cada vista está descrita en [BEE-DEVICES-TWO-SCREENS.md](./BEE-DEVICES-TWO-SCREENS.md). La guía común no autoriza a cambiar esa composición.

- Pantalla 1: cabecera de vinculación, botón de información, ilustración, tarjeta de estado y acción «Sincronizar».
- Pantalla 2: botón X, título y descripción, tarjeta de formulario, identidad Bee Devices, usuario, servidor API, escaneo QR, separador manual y ayuda.
- No añadir otras pantallas, estados visuales o flujos al alcance documentado sin una nueva petición explícita.

## 8. Iconografía e ilustración

- Mantener la abeja y la ilustración del dispositivo de las referencias. No redibujar ni cambiar su estilo sin autorización.
- La ilustración debe conservar proporciones y encuadre; no recortarla ni sustituirla por una imagen de stock.
- Iconos de interfaz: SVG lineal, esquinas y extremos redondeados, contraste suficiente.
- No mezclar outline, filled, 3D, emojis o estilos de librerías diferentes en una misma vista.
- Los iconos de campos (usuario y servidor) deben compartir tamaño, grosor óptico y alineación.

## 9. Movimiento e interacción

- La ventana de sincronización entra desde arriba a la izquierda hacia abajo a la derecha, de forma suave y breve.
- El movimiento no debe cambiar la posición final ni causar saltos en el layout.
- Respetar `prefers-reduced-motion`.
- El cierre, el foco de edición del servidor y el escaneo deben conservar sus comportamientos funcionales.
- No añadir animaciones a la pantalla 1 que no estén en su referencia.

## 10. Arquitectura y separación de responsabilidades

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

El Bee UI Kit dispone de wrappers compartidos para botón, tarjeta y campo, ya adoptados en Connection, Sincronización/QR y Pending de ambos templates. Se conservan las clases y reglas de presentación existentes a través de los wrappers; la distribución continúa siendo responsabilidad del template.

- La pantalla sin vincular y el flujo de sincronización forman parte de los templates.
- La ventana de sincronización está separada en `BeePairingDialogComponent`.
- Los componentes Bee encapsulan Angular Material; no se debe importar Material directamente desde los templates. Las pantallas de Connection, Sincronización/QR y Pending ya consumen `bee-button`, `bee-card` y `bee-field` donde corresponde.
- El catálogo se ampliará cuando aparezcan necesidades reales (diálogos, selectores, badges, tablas e iconografía), evitando crear componentes sin consumidor. La migración del resto de Active y Control Horario queda pendiente de revisión visual.

## 11. Reglas estrictas para futuras implementaciones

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

## 12. Lista de comprobación de aceptación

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
