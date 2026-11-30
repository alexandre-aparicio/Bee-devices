# Bee Devices — Definición de las dos pantallas iniciales

> **Alcance actual y único:** este documento define solamente dos vistas de Bee Devices. No es una especificación de toda la aplicación ni autoriza a diseñar otras pantallas.
>
> La guía visual obligatoria es [BEE-DEVICES-DESIGN-SYSTEM.md](./BEE-DEVICES-DESIGN-SYSTEM.md).

## Principios

- Las dos pantallas pertenecen a la misma experiencia de vinculación.
- Deben compartir paleta, tipografía, tarjetas, controles, iconos y geometría.
- Las imágenes de referencia aprobadas por el usuario prevalecen sobre interpretaciones textuales.
- Se conserva el comportamiento real de Bee Core y del cliente Android; el documento no autoriza a inventar endpoints, permisos o estados.

## Pantalla 1 — Dispositivo sin vincular

### Propósito

Explicar que el dispositivo todavía no está vinculado y ofrecer una única acción principal para iniciar el proceso de sincronización.

### Estructura y orden

1. **Cabecera**
   - Título: «Bee Device».
   - Subtítulo: «Vinculación».
   - Botón circular de información en la parte superior derecha.
   - No añadir flecha de navegación ni sustituir el botón de información.

2. **Tarjeta principal**
   - Ilustración de Bee Devices/dispositivo desconectado, centrada y completa.
   - Título y texto explicativo de estado desconectado, según la referencia aprobada.
   - Indicador visual de estado sin vincular.
   - Botón principal violeta «Sincronizar».
   - Enlaces secundarios inferiores solo si aparecen en la referencia de esta pantalla.

3. **Acción**
   - «Sincronizar» abre la segunda pantalla.
   - No mostrar opciones de fichaje, permisos ni contenido de dispositivo conectado.

### Reglas

- Mantener el encuadre y proporciones de la ilustración original; no recortarla.
- Mantener el fondo gris claro, superficies blancas, bordes suaves y acento violeta compartidos con la segunda pantalla.
- No mostrar la segunda pantalla como un formulario incrustado dentro de esta tarjeta: se abre como la vista/ventana definida a continuación.
- No introducir un botón adicional de vinculación manual.

## Pantalla 2 — Sincronizar Bee Devices

### Propósito

Recoger el nombre de usuario y permitir revisar/configurar el servidor API antes de escanear el QR de emparejamiento.

### Estructura y orden

1. **Botón de cierre**
   - Botón circular blanco con X.
   - Situado en la esquina superior izquierda.
   - Se mantiene visible durante toda la pantalla.
   - No sustituirlo por flecha ni moverlo a la derecha.

2. **Cabecera**
   - Título: «Sincronizar Bee Devices».
   - Descripción: «Conecta y sincroniza tus dispositivos Bee. Introduce tus datos de acceso y servidor para vincular tu dispositivo de forma segura.»

3. **Tarjeta de formulario**
   - Identificador Bee Devices con icono de abeja y texto «BEE DEVICES».
   - Campo «Usuario».
   - Texto auxiliar «Nombre de usuario».
   - Campo obligatorio con placeholder «ej. usuario@bee.com».
   - Campo «Servidor API».
   - Texto auxiliar «Configuración del servidor API».
   - Dirección API predeterminada: `https://api.beeprojects.com`.
   - La URL aparece inicialmente bloqueada/solo lectura, con indicador «HTTPS activo».
   - Al tocar el campo, se habilita para editar y recibe el foco.
   - La validación y actualización de la URL siguen correspondiendo al cliente de conexión existente.

4. **Acción principal**
   - Botón violeta «Escanear código QR», con icono SVG de escaneo.
   - Está deshabilitado mientras el nombre de usuario esté vacío o exista una operación ocupada.
   - Inicia el escáner QR existente; no sustituir el flujo seguro de emparejamiento.

5. **Configuración manual y ayuda**
   - Separador con texto «-- o configurar manualmente --».
   - Enlace «¿Dónde encuentro mi código?».
   - No añadir un botón «Vincular dispositivo». Se elimina expresamente de esta pantalla.

6. **Ilustración inferior**
   - Tarjeta/superficie blanca con ilustración del teléfono y la abeja comunicándose.
   - Mantener la proporción y el estilo de la referencia.

### Entrada y movimiento

- La segunda pantalla aparece desde arriba a la izquierda y se desplaza hacia abajo a la derecha hasta su posición final.
- La animación es breve, suave y no altera el layout final.
- Respetar la preferencia del sistema para reducir movimiento.
- El botón de cierre permanece disponible y cierra la pantalla si no hay una operación bloqueante.

### Comportamiento funcional

- Usuario obligatorio: no se permite iniciar el escaneo si está vacío.
- URL API: valor predeterminado documentado arriba, solo lectura inicialmente y editable al tocar.
- Al confirmar la edición se valida con el método existente del cliente; no crear validaciones paralelas.
- El QR se procesa con el flujo actual de Bee Devices/Bee Core.
- Escanear el QR no concede permisos: la autorización sigue dependiendo de Bee Core.
- No alterar persistencia de credenciales, aprobación, capacidades ni recuperación de sesión.

## Relación entre las dos pantallas

- La pantalla 1 es el estado de entrada cuando `client.status === 'unpaired'`.
- La acción «Sincronizar» abre la pantalla 2.
- La X de la pantalla 2 regresa a la pantalla 1.
- Tras el escaneo, la aplicación continúa con el flujo funcional existente de emparejamiento y aprobación.
- No se definen aquí pantallas de escáner, espera, aprobación, dashboard, control horario, historial, ajustes ni menús. Su documentación queda fuera del alcance actual.

## Criterios de aceptación visual

- [ ] La pantalla 1 conserva cabecera, información, ilustración, tarjeta y acción principal.
- [ ] La pantalla 2 conserva el orden exacto de los elementos enumerados.
- [ ] Las dos pantallas usan la guía de estilo común sin variantes arbitrarias.
- [ ] El botón de cierre está arriba a la izquierda.
- [ ] La animación se mueve desde arriba a la izquierda hacia abajo a la derecha.
- [ ] Usuario obligatorio.
- [ ] API predeterminada `https://api.beeprojects.com`, inicialmente solo lectura y editable al tocar.
- [ ] Botón «Vincular dispositivo» ausente.
- [ ] Botón QR conectado al escáner existente.
- [ ] No se han alterado Bee Core ni Bee Compact.
- [ ] Se revisan capturas reales de ambas pantallas antes de integrar.
