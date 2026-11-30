# FIX_BACKLOG — Bee Devices

> Registro maestro de correcciones, rediseños y verificaciones pendientes de Bee Devices.
>
> **Objetivo:** acumular aquí las indicaciones para poder abordar posteriormente una tanda completa de correcciones. Cada entrada conserva su estado y sus dependencias; no se considera resuelta por el mero hecho de existir una implementación o de haber pasado CI.

## Convenciones

- **PENDIENTE:** trabajo todavía no implementado o no verificado.
- **EN REVISIÓN:** existe una implementación, pero falta comprobarla frente al requisito o referencia.
- **PENDIENTE DE VALIDAR:** hay antecedentes de un problema, pero no se ha confirmado que siga ocurriendo.
- **RESUELTO:** cambio integrado y comprobado según el alcance indicado.
- **BLOQUEADO:** depende de un cambio externo o de una condición aún no disponible.

Prioridades: **P0** crítica, **P1** alta, **P2** normal, **P3** baja.

Cada incidencia debe incluir: ID, proyecto, prioridad, problema, resultado esperado, archivos/áreas afectadas, estado, dependencias y verificación.

---

## Estado general de pantallas

| Pantalla | Clasificación acordada | Estado |
|---|---|---|
| Inicio / Resumen de hoy | Diseño anterior; NO contar como nuevo diseño Horizon | PENDIENTE de rediseño |
| Control Horario | Diseño anterior | PENDIENTE de rediseño |
| Historial de jornadas | Diseño anterior | PENDIENTE de rediseño |
| Dispositivo sin vincular | Nuevo diseño del flujo de vinculación | Implementado; falta validación visual en dispositivo |
| Sincronizar Bee Devices | Nuevo diseño del flujo de vinculación | Implementado; falta validación visual en dispositivo |
| Pendiente de autorización | Pantalla nueva independiente; NO forma parte del recuento Horizon | Implementada; falta validación visual en dispositivo |

**Recuento correcto:** dos pantallas con nuevo diseño en el flujo de vinculación y una pantalla nueva independiente de autorización. Inicio, Control Horario e Historial no deben presentarse como rediseños Horizon.

## Incidencias pendientes

### BD-001 — Rediseñar Inicio / Resumen de hoy

- **Proyecto:** Bee Devices
- **Prioridad:** P1
- **Problema:** la pantalla Inicio / Resumen de hoy mantiene el diseño anterior. No debe describirse como una pantalla ya rediseñada con Bee Horizon.
- **Resultado esperado:** diseñar e implementar la pantalla conforme a la referencia visual que se apruebe, sustituyendo realmente la presentación anterior y sin limitarse a recolorear o conservar la composición heredada.
- **Archivos/áreas afectadas:** pantalla principal/dashboard y sus estilos/componentes asociados (identificar rutas exactas antes de modificar).
- **Estado:** PENDIENTE.
- **Dependencias:** referencia visual definitiva y aprobación del usuario.
- **Verificación:** captura real de la app instalada, comparada con la referencia; comprobar tamaños, colores, tipografía, espaciado, iconografía, estados y comportamiento.

### BD-002 — Rediseñar Control Horario

- **Proyecto:** Bee Devices
- **Prioridad:** P1
- **Problema:** Control Horario sigue usando el diseño anterior. No forma parte de las pantallas Horizon ya rediseñadas.
- **Resultado esperado:** rediseño completo según referencia visual aprobada, conservando la lógica funcional existente salvo indicación expresa.
- **Archivos/áreas afectadas:** pantalla y componentes de Control Horario (rutas por identificar antes de editar).
- **Estado:** PENDIENTE.
- **Dependencias:** referencia visual definitiva y aprobación del usuario.
- **Verificación:** captura real en Android y comprobación de las acciones y estados funcionales.

### BD-003 — Rediseñar Historial de jornadas

- **Proyecto:** Bee Devices
- **Prioridad:** P1
- **Problema:** Historial de jornadas sigue usando el diseño anterior. No debe considerarse rediseñado.
- **Resultado esperado:** rediseño completo según referencia visual aprobada, manteniendo la lógica y los datos actuales.
- **Archivos/áreas afectadas:** pantalla y componentes de Historial (rutas por identificar antes de editar).
- **Estado:** PENDIENTE.
- **Dependencias:** referencia visual definitiva y aprobación del usuario.
- **Verificación:** captura real en Android y comprobación de filtros, navegación, datos y estados que existan en la pantalla.

### BD-004 — Validación visual de las dos pantallas del flujo de vinculación

- **Proyecto:** Bee Devices
- **Prioridad:** P1
- **Problema:** las pantallas «Dispositivo sin vincular» y «Sincronizar Bee Devices» se implementaron como nuevos diseños, pero la integración/CI por sí sola no demuestra fidelidad visual ni funcionamiento en un dispositivo real.
- **Resultado esperado:** verificar ambas pantallas contra sus referencias y el prompt visual estricto. Mantener la coherencia de colores, formas, tipografía, iconos, animaciones y controles. No introducir estilos heredados que contradigan la referencia.
- **Archivos/áreas afectadas:** flujo de vinculación, componentes, estilos y recursos SVG correspondientes.
- **Estado:** EN REVISIÓN.
- **Dependencias:** instalación de la versión actual en Android y referencias visuales aprobadas.
- **Verificación:** capturas reales de ambas pantallas, revisión visual comparativa y prueba del flujo de escaneo/configuración. Registrar cualquier diferencia como una incidencia nueva.

### BD-005 — Validación visual de Pendiente de autorización

- **Proyecto:** Bee Devices
- **Prioridad:** P1
- **Problema:** la pantalla de pendiente de autorización es una pantalla nueva independiente, no una pantalla Horizon ni una de las dos pantallas anteriores del flujo de vinculación. Su implementación integrada no acredita por sí sola fidelidad visual.
- **Resultado esperado:** comprobar estrictamente la composición y los estilos respecto a su referencia; conservar los elementos funcionales exigidos, incluido el control de cierre cuando corresponda.
- **Archivos/áreas afectadas:** pantalla/componente de pendiente de autorización y consumo de estado de emparejamiento.
- **Estado:** EN REVISIÓN.
- **Dependencias:** despliegue de la versión de Bee Core que devuelve identidad del propietario y validación de la app en Android.
- **Verificación:** probar con propietario conocido y con datos ausentes; comprobar nombre/correo y fallback «Desconocido», además de captura visual real.

### BD-006 — Revisar y completar el sistema de diseño compartido

- **Proyecto:** Bee Devices
- **Prioridad:** P2
- **Problema:** existe documentación de diseño y de las dos pantallas, pero no se debe asumir que todos los componentes descritos están implementados como biblioteca reutilizable.
- **Resultado esperado:** contrastar documentación con el código real; identificar qué tokens, componentes, estilos e iconos SVG existen y cuáles faltan. Implementar componentes compartidos solo cuando la revisión de las pantallas lo justifique.
- **Archivos/áreas afectadas:** `docs/BEE-DEVICES-DESIGN-SYSTEM.md`, `docs/BEE-DEVICES-TWO-SCREENS.md` y componentes/estilos compartidos.
- **Estado:** PENDIENTE.
- **Dependencias:** auditoría del código actual y aprobación del sistema visual.
- **Verificación:** documentación alineada con componentes reales; build y pruebas pertinentes.

### BD-007 — Corregir el alcance descrito en documentación histórica

- **Proyecto:** Bee Devices
- **Prioridad:** P2
- **Problema:** descripciones históricas de entregas pueden dar a entender que Inicio, Control Horario e Historial ya tienen el nuevo diseño. El usuario ha aclarado que esas tres pantallas conservan el diseño anterior.
- **Resultado esperado:** mantener en la documentación y en los informes un inventario exacto: solo dos pantallas nuevas del flujo de vinculación; Pendiente de autorización como pantalla independiente; Inicio, Control Horario e Historial pendientes de rediseño.
- **Archivos/áreas afectadas:** documentación de rediseño y descripciones de PR/entregas que corresponda corregir.
- **Estado:** PENDIENTE.
- **Dependencias:** revisión de los documentos existentes.
- **Verificación:** búsqueda de afirmaciones contradictorias y actualización de las que proceda.

## Dependencias y correcciones ya resueltas

### BD-008 — Devolver nombre y correo del propietario en el estado de emparejamiento

- **Proyecto:** Bee Core (dependencia de Bee Devices)
- **Prioridad:** P1
- **Problema:** la app necesitaba mostrar la identidad del propietario que debe autorizar el dispositivo.
- **Resultado esperado:** el endpoint de estado de emparejamiento devuelve el nombre y correo del propietario real asociado al dispositivo, sin aceptar un identificador arbitrario proporcionado por el móvil.
- **Archivos/áreas afectadas:** Bee Core, `src/plugins/connected-devices/connected-devices.routes.ts`.
- **Estado:** RESUELTO — integrado en `main` de Bee Core mediante PR #268.
- **Referencia:** commit `f109503a31d77ac072dec6152959c0426cfef36a`.
- **Verificación:** CI del PR #268 completada correctamente según el registro de integración. El despliegue en producción debe verificarse por separado; integrar en `main` no significa que producción ya esté actualizada.
- **Comportamiento frontend relacionado:** Bee Devices PR #23 consume `owner.name` y `owner.email`; cuando falta cualquiera de esos datos muestra «Desconocido». Integrado en `main` mediante commit `888d3c5b1d74fd6ff09fc431802fe978bed6f9e2`. CI del PR #23 completada con éxito.
- **Nota:** no almacenar el correo como dato local permanente ni inventar valores.

## Problemas históricos pendientes de revalidación en Bee Core

> Estos fallos proceden de una ejecución anterior y NO se consideran fallos actuales confirmados. Antes de corregirlos, reproducirlos con la versión vigente.

### BD-009 — Test de concurrencia de instalación/desinstalación del Marketplace

- **Proyecto:** Bee Core
- **Prioridad:** P2
- **Problema observado históricamente:** `test/marketplace.integration.test.ts:527` esperaba HTTP 409 y recibió 202 en un test de concurrencia de instalación/desinstalación.
- **Resultado esperado:** confirmar el comportamiento contractual ante operaciones concurrentes y corregir el bloqueo/serialización solo si el fallo sigue reproduciéndose.
- **Archivos/áreas afectadas:** test de integración de Marketplace y lógica de instalación/desinstalación.
- **Estado:** PENDIENTE DE VALIDAR.
- **Verificación:** ejecutar el test aislado y la suite relacionada en la versión actual; documentar resultado antes de cambiar código.

### BD-010 — Build previo de remotes para pruebas de paquetes

- **Proyecto:** Bee Core
- **Prioridad:** P2
- **Problema observado históricamente:** `test/plugin-package-build.test.ts` falló porque no existía `apps/web/dist/connected-devices-remote/browser`.
- **Resultado esperado:** comprobar que el pipeline prepara los remotes requeridos antes de ejecutar las pruebas de paquetes y que el test no depende accidentalmente de artefactos locales previos.
- **Archivos/áreas afectadas:** `scripts/build-connected-devices-remote.mjs`, `scripts/build-time-tracking-remote.mjs`, `scripts/build-plugin-packages.mjs` y `test/plugin-package-build.test.ts`.
- **Estado:** PENDIENTE DE VALIDAR.
- **Verificación:** ejecutar el flujo documentado desde un entorno limpio de CI y confirmar que los artefactos se generan en el orden esperado.

## Registro de entregas integradas (referencia)

| Entrega | Repositorio | Referencia | Estado conocido |
|---|---|---|---|
| Rediseño/entregas Bee Horizon iniciales | Bee Devices | PR #17 — `071fc771061e22bfe5e2cde7fc223d71fb6b6522` | Integrado; no implica que Inicio, Control Horario o Historial estén rediseñados |
| Dashboard diario | Bee Devices | PR #18 — `bb4bddd5f88fe9429eaae3d1437febb120a66f08` | Integrado; fidelidad visual pendiente de revisión |
| Pantalla inicial de vinculación | Bee Devices | PR #19 — `e090bac706451d08d19ae066ad5f73604752458b` | Integrado; validación visual Android pendiente |
| Segunda pantalla de sincronización y documentación | Bee Devices | PR #20 — `25d163cbde1130177653f853cf3e2c34b37641f8` | Integrado; validación visual Android pendiente |
| Pendiente de autorización | Bee Devices | PR #21 — `d65394377ae4725c3d6ab9a2d9d53e480a8567d1` | Integrado; validación visual Android pendiente |
| Fallback de nombre/correo | Bee Devices | PR #23 — `888d3c5b1d74fd6ff09fc431802fe978bed6f9e2` | Integrado; CI correcta |
| Identidad de propietario en API | Bee Core | PR #268 — `f109503a31d77ac072dec6152959c0426cfef36a` | Integrado; despliegue productivo por verificar |

PR #22 de Bee Devices se cerró sin merge; sus cambios se trasladaron a PR #23. No contar PR #22 como entrega integrada.

## Protocolo para futuras tandas de correcciones

1. Leer todas las entradas abiertas de este fichero y comprobar su estado real en los repositorios.
2. Revisar primero dependencias Bee Core y Bee Devices; no duplicar cambios ya integrados.
3. Agrupar cambios compatibles y crear una rama de trabajo basada en el `main` actualizado.
4. Respetar las referencias visuales aprobadas como contrato estricto. No modificar pantallas fuera del alcance.
5. Ejecutar builds y pruebas pertinentes; distinguir CI, pruebas automatizadas y validación en dispositivo físico.
6. Para cambios visuales, aportar capturas reales de Android y no declarar fidelidad aprobada sin revisión.
7. Actualizar cada ID con commit/PR, pruebas ejecutadas y estado.
8. No fusionar a `main` sin autorización expresa del usuario.

## Historial de actualización

- 2026-11-30: creación inicial del backlog. Se corrige el inventario de pantallas según la aclaración del usuario: Inicio / Resumen de hoy, Control Horario e Historial mantienen el diseño anterior; las dos pantallas nuevas del flujo de vinculación están integradas; Pendiente de autorización es una pantalla nueva independiente.
