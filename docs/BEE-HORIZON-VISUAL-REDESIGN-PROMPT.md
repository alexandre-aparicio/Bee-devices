# Bee Horizon — Prompt de rediseño visual integral

> **Estado:** especificación visual aprobada para documentar y guiar el futuro rediseño.  
> **Plantilla:** Bee Horizon (`bee-horizon`).  
> **Referencia:** mockup de aplicación móvil de gastos compartido por el usuario. Se toma únicamente su lenguaje visual; Bee Devices sigue siendo una aplicación de control horario, no financiera.

## Objetivo y alcance

Rediseñar visualmente toda la experiencia de Bee Devices bajo la identidad Bee Horizon. No limitar el trabajo a tres pantallas: cubrir el primer arranque, la sincronización, el emparejamiento QR, todos los estados de Control Horario, el historial, los detalles, los ajustes y el menú extendido.

La nueva presentación debe conservar las funcionalidades y el comportamiento actuales. Antes de implementar, contrastar cada pantalla y acción con el código existente y documentar cualquier discrepancia. No inventar flujos, permisos, campos, acciones ni reglas de negocio.

Bee Horizon será la plantilla predeterminada para nuevos tenants y el fallback cuando no exista una selección válida. La elección por tenant desde Bee Core se mantiene. Bee Compact conserva una identidad independiente; este documento no solicita rediseñarla ni sustituirla.

## 1. Identidad visual

### Paleta

- Primario violeta/índigo: `#5B5BE6` / `#6366F1`.
- Degradado de cabecera: `#6D6BF0` (arriba) a `#5A56E0` (abajo).
- Fondo general: `#F1F2F4`.
- Superficies: `#FFFFFF`; superficies secundarias: `#F7F7F9`.
- Texto principal: `#111827`; secundario: `#9CA3AF`.
- Estado correcto: `#22A33A`.
- Pausa/atención: `#E8730C`.
- Incidencia/error: `#E5484D`.

### Tipografía y componentes

- Sans-serif geométrica tipo Inter / SF Pro.
- Tiempo principal: 44–48 px, bold.
- Títulos: 18–20 px, semibold.
- Métricas: 22–28 px, bold.
- Etiquetas: 11–13 px.
- Tarjetas grandes: radio 20–24 px; pequeñas e inputs: 14–16 px.
- Hojas inferiores: esquinas superiores 28–32 px.
- Padding 16–20 px; separación entre tarjetas 12–16 px.
- Sombras suaves y difusas; botones principales con degradado violeta y sombra violeta discreta.
- Iconografía consistente de 22–24 px, áreas táctiles cómodas y transiciones suaves.

El resultado debe parecer un producto móvil premium, luminoso y aireado, con contraste entre cabeceras violetas y contenido blanco. No debe parecer una app bancaria ni de finanzas.

## 2. Pantalla inicial: dispositivo sin enlazar

Cuando el dispositivo no esté sincronizado ni vinculado, mostrar una pantalla independiente del dashboard:

- Identidad Bee Devices y símbolo/ilustración original de dispositivo desconectado.
- Mensaje breve que explique que el dispositivo todavía no está conectado.
- Instrucción clara para comenzar.
- Botón principal **«Sincroniza»**, con icono y degradado violeta.
- No mostrar el dashboard ni acciones de fichaje antes de estar enlazado.

El botón abre el flujo de sincronización existente; no sustituirlo por un proceso nuevo.

## 3. Sincronización y emparejamiento

Conservar la ventana y el comportamiento actuales:

- Ventana/pantalla con botón **X** en la esquina superior izquierda.
- Campo obligatorio **Nombre de usuario**. Debe estar completo para habilitar la acción que corresponda.
- Campo **API**, respetando el valor predeterminado, edición, validación y persistencia que ya tenga la aplicación. No inventar endpoints ni direcciones.
- Botón **«Escanear código QR»**, con icono propio de escaneo.
- Mantener la integración actual con el escáner y el emparejamiento de Bee Core.

Diseñar también el escáner:

- Vista de cámara real, marco de lectura centrado y esquinas violetas.
- Instrucción breve para encuadrar el QR.
- Acción de volver/cerrar.
- Estados de lectura, QR detectado, sincronización, éxito y error.

Mostrar estados visuales para formulario incompleto, nombre pendiente, escáner abierto, lectura detectada, proceso en curso, éxito y error. Los textos deben corresponder a los resultados reales de la aplicación.

El QR continúa usando el mecanismo seguro existente de Bee Core. Escanear no debe conceder permisos ni alterar la autorización.

## 4. Home — Entrada / Salida

Cabecera violeta (aprox. 40–45 %):

- Botón de menú en la esquina superior izquierda.
- Saludo/nombre del trabajador y fecha actual.
- Indicador del estado de jornada.
- Texto «Tu jornada de hoy».
- Contador de tiempo trabajado, grande y centrado.
- Hora de entrada y horario previsto de salida.
- Tarjeta translúcida con tres métricas: entrada, tiempo trabajado y tiempo restante.

Hoja blanca inferior superpuesta, con esquinas superiores muy redondeadas:

- Tarjeta «Resumen de hoy».
- Progreso de jornada y comparación de horas trabajadas/previstas.
- Pausas realizadas, cuando existan.
- Estado actual.

Acción principal contextual, limitada a las acciones realmente permitidas:

- Sin jornada activa: «Registrar entrada».
- Trabajando: «Iniciar pausa» o «Registrar salida», según el estado y permisos actuales.
- En pausa: «Reanudar jornada».

No mostrar acciones incompatibles con el estado real ni con los permisos.

## 5. Jornadas — Insight

- Título «Jornadas» y subtítulo «Tu actividad y tiempo trabajado».
- Selector Semana / Mes / Año y filtros existentes.
- Tarjetas de total de horas, media diaria, días registrados y diferencia entre horas previstas y realizadas.
- Gráfica de línea/área violeta con comparación prevista/realizada, relleno degradado discreto y etiquetas legibles.
- Historial en tarjeta blanca: fecha, entrada, salida, tiempo total, estado y diferencia horaria.
- Estados: completada (verde), en curso (violeta), incidencia/revisión (naranja) e incompleta (rojo suave), siempre que esos estados existan en los datos reales.

## 6. Detalle de jornada

Al seleccionar una jornada, presentar una pantalla de detalle con los datos disponibles:

- Fecha, entrada y salida.
- Tiempo total trabajado y horario previsto.
- Pausas registradas.
- Diferencias horarias.
- Estado e incidencias.
- Línea temporal cronológica de eventos.

No añadir edición ni acciones que no existan actualmente.

## 7. Pantallas contextuales de fichaje

Diseñar los estados/pantallas necesarios para las acciones existentes:

- Registrar entrada: fecha/hora, contexto y confirmación.
- Iniciar pausa: jornada activa, tiempo acumulado y confirmación.
- Reanudar jornada: estado de pausa y acción de reanudación.
- Registrar salida: resumen, hora de entrada, pausas y confirmación.

El contenido se adapta al estado real. Evitar formularios o confirmaciones innecesarios. No crear acciones nuevas.

## 8. Menú principal, extendido y submenús

El menú es parte central del rediseño y debe conservar las opciones y submenús reales de la versión actual.

### Activador y animación

- Botón de menú en la esquina superior izquierda.
- Icono de tres líneas y área táctil amplia.
- Al pulsarlo, el panel debe desplegarse con una animación fluida que se origine a la izquierda y se extienda hacia abajo y hacia la derecha.
- No debe aparecer de golpe ni parecer un menú Android genérico.

### Menú extendido

- Panel amplio de superficie clara.
- Cabecera violeta degradada.
- Avatar/identificación y nombre del usuario.
- Estado de conexión/sincronización.
- Opciones con iconos SVG de línea.
- Sección activa resaltada en violeta.
- Grupos separados visualmente y suficiente espacio táctil.

### Submenús y comportamiento

- Apartados expandibles con indicador de expansión.
- Animación de apertura/cierre.
- Mantener visible la opción seleccionada.
- Comportamiento de acordeón coherente con la implementación actual (un submenú abierto a la vez, si así funciona hoy).
- Ocultar opciones no autorizadas.
- Cierre sencillo, navegación de regreso y restauración correcta del contenido.

Entregar vistas de menú cerrado, menú extendido y al menos un submenú abierto. No alterar rutas, permisos ni disponibilidad de opciones.

## 9. Ajustes y configuración

Rediseñar visualmente las pantallas de ajustes que realmente existan:

- Secciones organizadas en tarjetas.
- Iconos identificativos.
- Etiquetas claras, controles modernos y separadores discretos.
- Mantener exactamente las opciones, validaciones y permisos existentes.
- No inventar preferencias ni campos.

## 10. Sistema de iconografía SVG original

Crear una familia original de iconos para Bee Horizon. Evitar limitarse a iconos genéricos predeterminados de Android.

### Dirección artística

- Geométricos, modernos, minimalistas y reconocibles.
- Trazos redondeados y proporciones equilibradas.
- Combinación de outline con pequeños detalles sólidos.
- Posibilidad de dos tonos violetas en iconos destacados.
- Legibles en tamaños pequeños y consistentes entre pantallas.
- Evitar complejidad decorativa innecesaria.

### Familias

**Navegación:** inicio, jornadas, historial, estadísticas, ajustes, perfil, menú, cerrar y volver.

**Control horario:** entrada, salida, pausa, reanudar, reloj, cronómetro, calendario, jornada completada, en curso, pendiente e incidencia.

**Sincronización:** dispositivo, conectado, desconectado, sincronización, QR, escáner, servidor/API, conexión segura y error de conexión.

**Interfaz:** notificaciones, información, advertencia, confirmación, expandir/contraer, añadir, editar, eliminar (solo donde exista), adjuntar y ayuda.

Crear iconos destacados propios para el símbolo de Bee Devices, el fichaje, jornada activa, pausa y dispositivo sincronizado.

### Arquitectura preparada para personalización

- Cada icono debe ser un archivo SVG independiente.
- Usar nomenclatura estable y un catálogo/registro centralizado.
- Los componentes deben solicitar iconos por identificador, no depender de rutas dispersas ni incrustar SVG repetidos.
- Mantener `viewBox` y proporciones coherentes.
- Usar `currentColor` y parámetros SVG compatibles para personalizar color y grosor cuando proceda.
- Permitir configurar tamaño y variantes/estados.
- Optimizar los SVG y evitar elementos innecesarios.
- Poder sustituir un icono desde el catálogo sin modificar las pantallas consumidoras.
- Mantener iconos predeterminados como fallback cuando no exista una variante.

Preparar la arquitectura para admitir en el futuro iconos personalizados por tenant, sin implementar ahora un editor de iconos ni una pantalla administrativa no solicitada. No acoplar esta capacidad futura a la lógica de negocio.

## 11. Inventario de mockups solicitado

Crear una colección de mockups independientes, no una única composición que oculte detalles:

1. Dispositivo sin enlazar.
2. Formulario de sincronización vacío.
3. Formulario con nombre y API.
4. Escáner QR abierto.
5. Escaneo/sincronización en curso.
6. Sincronización completada.
7. Home con jornada sin iniciar.
8. Home con jornada activa.
9. Home con jornada en pausa.
10. Registrar entrada.
11. Iniciar pausa.
12. Reanudar jornada.
13. Registrar salida.
14. Jornadas — resumen semanal.
15. Jornadas — resumen mensual.
16. Detalle de jornada.
17. Menú cerrado.
18. Menú extendido.
19. Menú con submenú abierto.
20. Ajustes y configuración existentes.

Todos deben compartir la misma identidad, proporciones móviles, tipografía, paleta, iconografía y sistema de componentes. Los mockups son una especificación visual; no sustituyen las pruebas funcionales en Android.

## 12. Reglas técnicas y de compatibilidad

- Bee Horizon es la plantilla predeterminada y fallback.
- Bee Compact conserva su identidad independiente.
- Mantener selección de plantilla por tenant desde Bee Core.
- No modificar lógica de control horario, sincronización, API, emparejamiento QR ni permisos.
- No eliminar pantallas, rutas, opciones ni capacidades existentes.
- Mantener compatibilidad con Bee Core y el contrato actual del motor de plantillas.
- Mantener separadas presentación, iconografía, componentes y lógica de negocio.
- Las plantillas reciben estado mediante los contratos existentes y solicitan operaciones mediante los eventos/outputs definidos; no deben apropiarse de autenticación ni llamadas HTTP.
- Antes de implementar, inspeccionar el código real y validar cada estado y acción contra él.
- Añadir pruebas visuales/funcionales y comprobar build Android. No declarar completado ni integrar en `main` sin validaciones reales.

## Resultado esperado

Bee Horizon debe convertirse en una experiencia móvil completa, reconocible y premium para Bee Devices: desde el primer arranque y sincronización hasta el fichaje diario, las jornadas, los detalles, ajustes y navegación extendida. El cambio es una renovación visual integral, no un simple cambio de colores ni una modificación funcional.
