# BlaBlaMar · Especificación funcional y de diseño

> App web de **eventos** y **coche compartido** para los alumnos de máster de Tajamar.
> Este documento es la referencia para implementar la app: qué hace cada pantalla, cómo se ve, qué datos usa y qué reglas cumple.
> Estado actual: el proyecto Angular (`blablacar/`) está recién generado. Todavía no hay código de la app.

---

## Índice

1. [Resumen](#1-resumen)
2. [Stack y punto de partida](#2-stack-y-punto-de-partida)
3. [Diseño](#3-diseño)
4. [Modelo de datos](#4-modelo-de-datos-sql-server)
5. [Navegación, rutas y layout](#5-navegación-rutas-y-layout)
6. [Login y sesión](#6-login-y-sesión)
7. [Eventos](#7-eventos-fase-1)
8. [Viajes](#8-viajes-fase-2)
9. [Solicitudes de plaza y notificaciones](#9-solicitudes-de-plaza-y-notificaciones)
10. [Perfil](#10-perfil-perfil)
11. [API REST necesaria](#11-api-rest-necesaria)
12. [Huecos entre diseño y base de datos](#12-huecos-entre-diseño-y-base-de-datos)
13. [Decisiones pendientes](#13-decisiones-pendientes)
14. [Plan por fases](#14-plan-por-fases)
15. [Apéndice A: bloque `@theme` de Tailwind](#apéndice-a-bloque-theme-de-tailwind-v4)

---

## 1. Resumen

| | |
|---|---|
| Qué es | App web interna del colegio con dos módulos: **Eventos** y **Viajes** (coche compartido). |
| Usuarios | Alumnos de Tajamar. Los usuarios y los cursos vienen del API/BD del profe (`USUARIOSTAJAMAR`, `CURSOSTAJAMAR`, `CURSOSUSUARIOSTAJAMAR`). |
| Acceso | Todo requiere login. Sin sesión solo existe la pantalla de login. |
| Página de inicio | Al iniciar sesión se abre **Eventos**. |
| Idioma | Toda la interfaz en español. |
| Prioridad | Se empieza por **Eventos** (ver [§14](#14-plan-por-fases)). |

**Eventos.** Cualquier alumno crea un evento con nombre, descripción, fecha y hora, lugar, dirección, imagen (opcional) y aforo (opcional). Los demás lo ven en el listado y se apuntan con "Asistiré". Solo el creador puede editarlo o cancelarlo.

**Viajes.** Un alumno (el conductor) publica un viaje con punto de salida, punto de llegada, fecha y hora de salida, número máximo de plazas (1–8) y precio por persona (puede ser gratis). Los demás piden plaza y el conductor acepta o rechaza. Según la BD, cada viaje va asociado a un evento (ver [D1](#13-decisiones-pendientes)).

**Perfil.** Muestra los datos del alumno, sus viajes pendientes (como conductor y como pasajero) y sus eventos (los que ha creado y a los que asiste).

---

## 2. Stack y punto de partida

| Pieza | Detalle |
|---|---|
| Frontend | Angular 22, ya generado en `blablacar/`: componentes standalone, `@angular/router`, `@angular/forms`, tests con Vitest. `src/app/app.html` todavía contiene el placeholder de Angular. |
| Estilos | Tailwind CSS (por instalar). Los prototipos están hechos con Tailwind. Ver [§3.4](#34-tailwind-en-angular). |
| Tipografías | **Plus Jakarta Sans** (títulos; 600/700/800) e **Inter** (texto; 400/500/600/700), desde Google Fonts. |
| Iconos | **Material Symbols Outlined** (Google Fonts). `DESIGN.md` menciona Lucide/Heroicons, pero los prototipos usan Material Symbols, así que se usa Material Symbols. |
| Base de datos | SQL Server. Esquema en [§4](#4-modelo-de-datos-sql-server). |
| Backend | API REST propia para las tablas propias. Usuarios y cursos, vía el API del profe. Tecnología por confirmar ([D5](#13-decisiones-pendientes)). Endpoints en [§11](#11-api-rest-necesaria). |

Estructura de carpetas propuesta para `src/app/`:

```
core/        auth (servicio de sesión, guard, interceptor), modelos, servicios de API
layout/      shell con header y footer (versión escritorio y móvil)
features/
  login/
  eventos/   listado, tarjeta, destacado, modal de detalle, formulario (crear/editar)
  viajes/    listado, tarjeta, panel "Mis viajes", modal de detalle, formulario
  perfil/    cabecera, pestaña Mis viajes, pestaña Mis eventos
shared/      badge, avatar (foto o iniciales), chip, stepper, modal, estado vacío, pipes de fecha
```

---

## 3. Diseño

### 3.1 Fuente de verdad

Carpeta del diseño (en adelante `DISEÑO/`):

`app-theme/stitch_blablamar_viajes_y_eventos/stitch_blablamar_viajes_y_eventos/`

Cada pantalla tiene un `code.html` (prototipo con Tailwind y datos de ejemplo) y un `screen.png` (captura). El sistema de diseño está en `DISEÑO/blablamar/DESIGN.md`.

| Pantalla | Escritorio | Móvil |
|---|---|---|
| Login | `login_escritorio/` | `login_m_vil/` |
| Eventos (inicio) | `eventos_escritorio/` | `eventos_m_vil/` |
| Publicar evento | `publicar_evento_escritorio/` | `publicar_evento_m_vil/` |
| Viajes | `viajes_escritorio/` | `viajes_m_vil/` |
| Publicar viaje | `publicar_viaje_escritorio_2/` (la `_1` se descarta) | `publicar_viaje_m_vil/` |
| Perfil | `perfil_escritorio/` | `perfil_m_vil/` |

**Reglas de fidelidad**

1. El resultado tiene que ser **idéntico** a los prototipos. Manda el `code.html` (estructura, clases, espaciados y textos); el `screen.png` sirve para comparar a ojo.
2. Se copia el marcado y las clases Tailwind del `code.html` a las plantillas Angular y se sustituyen los datos de ejemplo por datos reales.
3. Los `<script>` de los prototipos **no** se copian, porque manipulan el DOM a mano. Su comportamiento (menús, pestañas, filtros, modales, contador de caracteres, previsualización de imagen, mostrar contraseña) se reimplementa en Angular.
4. No se inventan colores, tamaños ni radios: solo se usan los tokens de [§3.3](#33-tokens).
5. Las imágenes de los prototipos son de relleno (`lh3.googleusercontent.com`). Se sustituyen por `USUARIOSTAJAMAR.IMAGEN`, `EVENTOS.IMAGEN` o assets locales en `public/` (el logo). Si un usuario no tiene foto, se usa el avatar de iniciales que ya sale en el diseño ("CM", "LF"…).
6. Los mapas de los modales ("Ubicación en el mapa") son imágenes estáticas de relleno. Se sustituyen según [D6](#13-decisiones-pendientes).
7. Lo que la BD necesita y el diseño no tiene se construye con los mismos componentes y estilos, sin estilos nuevos (lista en [§12.2](#122-cosas-de-la-bd-que-el-diseño-no-tiene)).

**Defectos de los prototipos (no reproducir)**

- `perfil_escritorio/screen.png`: hay un hueco vacío bajo "Mis Viajes en BlaBlaMar". En el `code.html` sí están las tarjetas ("Tú conduces", "Eres pasajera") y hay que pintarlas.
- `viajes_escritorio/screen.png` y `login_m_vil/screen.png`: no cargaron las fuentes y el texto sale con serif. La tipografía buena es Plus Jakarta Sans / Inter.
- `publicar_evento_escritorio`: el enlace "explora tu equipo" se monta encima de la línea "PNG, JPG o WEBP hasta 5 MB". Hay que corregir ese salto de línea.
- `eventos_m_vil`, evento destacado: los botones Asistir / Buscar viaje aparecen dos veces y el texto "67 compañeros van" se solapa con los avatares (y además no cuadra con "+64"). Se deja una fila de avatares con un único contador y una sola fila de botones (la grande).
- Hay dos variantes de "Publicar viaje" para escritorio. Se usa la `_2` porque sus campos encajan con la BD. La `_1` tiene "parada intermedia" y "llegada estimada", que no existen en la BD.

### 3.2 Responsive

- La versión de **escritorio** se aplica a partir de `md` (768 px): la navegación del header usa `hidden md:flex`. Por debajo se usa la versión **móvil**.
- Contenedor: `max-w-7xl mx-auto` con `px-space-lg lg:px-space-xl`.
- Eventos: rejilla de 1 columna → `md:grid-cols-2` → `lg:grid-cols-3`.
- Viajes: `lg:grid-cols-12`, con el listado en `lg:col-span-8` y el panel "Mis viajes" en `lg:col-span-4`.
- Perfil: menú lateral `md:col-span-4` y contenido `md:col-span-8`.
- Todo elemento interactivo mide al menos 44 px (`min-h-[44px]`).

### 3.3 Tokens

Los 13 prototipos usan exactamente la misma configuración de Tailwind, y sus colores y tipografías coinciden con `DESIGN.md`. **Radios: mandan los de los prototipos**, no los de `DESIGN.md` (que da otros valores), porque las capturas salen de los prototipos.

Colores más usados (los 47 están en el [Apéndice A](#apéndice-a-bloque-theme-de-tailwind-v4)):

| Token | Hex | Uso |
|---|---|---|
| `primary` | `#00236f` | Navy: chips activos, botones secundarios, textos de marca |
| `primary-container` | `#1e3a8a` | Paneles navy (hero del login, tarjeta "Comunidad Tajamar") |
| `primary-fixed` / `on-primary-fixed` | `#dce1ff` / `#00164e` | Pestaña activa del header, badges Ida/Vuelta |
| `secondary-container` / `on-secondary-container` | `#fea619` / `#684000` | Botones ámbar (Asistiré, + Publicar, Publicar evento) |
| `secondary-fixed` / `on-secondary-fixed` | `#ffddb8` / `#2a1700` | Badge "Últimas plazas"; texto del botón "Reservar plaza" |
| `tertiary-fixed` / `on-tertiary-fixed` | `#6ffbbe` / `#002113` | Verde: "Apuntado", "Nuevo", "Confirmado" |
| `error-container` / `on-error-container` | `#ffdad6` / `#93000a` | "Completo", acciones destructivas |
| `surface` | `#faf8ff` | Fondo de página |
| `surface-container-lowest` | `#ffffff` | Tarjetas, header |
| `surface-container-low` | `#f2f3ff` | Inputs, footer, bloques internos |
| `on-surface` / `on-surface-variant` | `#131b2e` / `#444651` | Texto principal / secundario |
| `outline` | `#757682` | Placeholders |

Base de todas las páginas: `<body class="bg-surface font-body-md text-body-md text-on-surface">`.

Tipografía (se usa siempre en pareja: `font-<token> text-<token>`):

| Token | Fuente | Tamaño / interlineado | Peso | Tracking |
|---|---|---|---|---|
| `display-lg` | Plus Jakarta Sans | 40 / 48 px | 700 | -0.02em |
| `display-lg-mobile` | Plus Jakarta Sans | 30 / 38 px | 700 | -0.02em |
| `headline-lg` | Plus Jakarta Sans | 32 / 40 px | 700 | -0.015em |
| `headline-md` | Plus Jakarta Sans | 24 / 32 px | 600 | -0.01em |
| `headline-sm` | Plus Jakarta Sans | 20 / 28 px | 600 | — |
| `title-md` | Plus Jakarta Sans | 18 / 26 px | 600 | — |
| `body-lg` | Inter | 18 / 28 px | 400 | — |
| `body-md` | Inter | 16 / 24 px | 400 | — |
| `body-sm` | Inter | 14 / 20 px | 400 | — |
| `label-lg` | Inter | 14 / 20 px | 600 | — |
| `label-md` | Inter | 12 / 16 px | 600 | 0.02em |
| `label-sm` | Inter | 11 / 14 px | 500 | 0.02em |

- **Espaciado:** `space-xs` 0.25rem · `space-sm` 0.5rem · `space-md` 1rem · `space-lg` 1.5rem · `space-xl` 2rem · `gutter` 1rem · `margin` 1.5rem. Se usan como `p-space-md`, `gap-space-lg`, etc.
- **Radios (prototipos):** `rounded` 0.25rem · `rounded-lg` 0.5rem · `rounded-xl` 0.75rem · `rounded-full` 9999px. El resto (`rounded-2xl`, `rounded-3xl`…) con el valor por defecto de Tailwind.
- **Sombras:** reposo `0 4px 12px rgba(15,23,42,0.06)` · hover `0 8px 20px rgba(15,23,42,0.10)` con transición de 150 ms · modal `0 16px 32px rgba(15,23,42,0.12)` · header `0 1px 8px rgba(0,0,0,0.04)`.

### 3.4 Tailwind en Angular

- Instalar Tailwind v4 con su plugin de PostCSS (`tailwindcss` y `@tailwindcss/postcss`), registrar el plugin en la config de PostCSS del proyecto (la guía de Tailwind para Angular usa `.postcssrc.json` en la raíz) y poner en `src/styles.css` el `@import "tailwindcss";` seguido del bloque `@theme` del [Apéndice A](#apéndice-a-bloque-theme-de-tailwind-v4).
- Los prototipos están escritos para **Tailwind v3** (CDN). Al copiar clases a v4 hay que aplicar estos renombrados para que se vea igual:

| En el prototipo (v3) | En el proyecto (v4) |
|---|---|
| `shadow-sm` | `shadow-xs` |
| `shadow` | `shadow-sm` |
| `rounded-sm` | `rounded-xs` |
| `rounded` | `rounded-sm` |
| `blur-sm` / `backdrop-blur-sm` | `blur-xs` / `backdrop-blur-xs` |
| `blur` / `backdrop-blur` | `blur-sm` / `backdrop-blur-sm` |
| `outline-none` | `outline-hidden` |
| `ring` | `ring-3` |

  Con estos renombrados, los radios por defecto de v4 ya coinciden con los de los prototipos, así que no hace falta redefinirlos.
- `eventos_m_vil` carga además el plugin `forms` de Tailwind. Solo se añade (`@tailwindcss/forms`) si hace falta para que los inputs se vean igual.
- Fuentes e iconos: los mismos `<link>` de Google Fonts de los prototipos, en `src/index.html` (Inter, Plus Jakarta Sans y Material Symbols Outlined). Los iconos rellenos llevan `font-variation-settings: 'FILL' 1`, como en los prototipos.
- Configurar el locale `es-ES` para fechas ("24 OCT", "Hoy, 12 May", "Viernes · 16:00") y moneda ("2,50 €").

### 3.5 Componentes comunes

Las clases de esta tabla están copiadas de los prototipos (v3): al usarlas, aplicar la tabla de renombrados de [§3.4](#34-tailwind-en-angular).

| Componente | Clases clave | Dónde |
|---|---|---|
| Botón primario ámbar (píldora) | `min-h-[44px] px-space-lg rounded-full bg-secondary-container text-on-secondary-container font-label-lg text-label-lg hover:bg-secondary-fixed-dim` | Asistiré, + Publicar, Publicar evento |
| Botón "Reservar plaza" | `min-h-[44px] px-space-lg rounded-lg bg-secondary-container text-on-secondary-fixed font-label-lg text-label-lg hover:bg-secondary-fixed-dim` | Tarjeta de viaje |
| Botón navy | `min-h-[44px] rounded-lg bg-primary text-on-primary hover:bg-primary-container font-label-lg` | Publicar un viaje (panel), Buscar viaje (móvil), Ver detalles |
| Botón ghost | `min-h-[44px] rounded-full text-primary hover:bg-surface-container-low font-label-md text-label-md` | Buscar viaje a este evento, Cancelar |
| Estado "Apuntado" | `rounded-full bg-tertiary-fixed text-on-tertiary-fixed` + icono `check` | Botón de asistencia ya pulsado |
| Botón deshabilitado "Completo" | `rounded-lg bg-error-container text-on-error-container cursor-not-allowed` | Viaje o evento lleno |
| Badge | `px-space-sm py-space-xs rounded-full font-label-md text-label-md` + color: Ida/Vuelta `bg-primary-fixed text-on-primary-fixed` · Últimas plazas `bg-secondary-fixed text-on-secondary-fixed` · Nuevo y Confirmado `bg-tertiary-fixed text-on-tertiary-fixed` · Completo `bg-error-container text-on-error-container` | Tarjetas |
| Chip de filtro | `min-h-[44px] px-space-md rounded-full font-label-lg text-label-lg`; activo `bg-primary text-on-primary`; inactivo `bg-surface-container-lowest text-on-surface-variant` | Todos / Hoy / Mañana / Esta semana; características del viaje |
| Input | `min-h-[44px] rounded-xl bg-surface-container-low placeholder:text-outline focus:bg-surface-container font-body-md`; `pl-11` si lleva icono a la izquierda | Formularios |
| Tarjeta | `bg-surface-container-lowest rounded-xl shadow-[0_4px_12px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_20px_rgba(15,23,42,0.10)] transition-all duration-150` | Eventos, viajes |
| Modal | capa `fixed inset-0 z-50 flex items-center justify-center p-space-md bg-on-surface/40 backdrop-blur-sm` + tarjeta centrada | Detalle de evento y de viaje, confirmaciones |
| Avatar | foto redonda o círculo con iniciales | Organizador, conductor, asistentes |
| Stepper | `−  n  +` | Plazas del viaje |
| Estado vacío | icono + título + texto | Listados sin resultados |

Errores de formulario (de `DESIGN.md`): borde color `error`, icono `error` y mensaje corto en español debajo del campo.

---

## 4. Modelo de datos (SQL Server)

> 3 tablas del profe + 7 tablas propias + 1 vista. DEFAULT y CHECK en la BD.
> **Borrado lógico:** eventos, viajes y solicitudes se cancelan cambiando `ESTADO`; nunca se borran.
> Todas las FK son `NO ACTION`, salvo `VIAJECARACTERISTICAS.IDVIAJE` (`ON DELETE CASCADE`).

**Clave del alumno.** Todas las FK de alumno de las tablas propias apuntan a `CURSOSUSUARIOSTAJAMAR.IDCURSOSUSUARIOS`, no a `IDUSUARIO`. Por tanto, el "usuario actual" de la app es un `IDCURSOSUSUARIOS`.

### 4.1 Tablas del profe (solo lectura)

| Tabla | Columnas |
|---|---|
| `USUARIOSTAJAMAR` | `IDUSUARIO` int PK · `NOMBRE` nvarchar(70) · `APELLIDOS` nvarchar(70) · `EMAIL` nvarchar(70) · `ESTADO` bit · `IMAGEN` nvarchar(600) · `PASSWORD` nvarchar(100) · `IDROLE` int |
| `CURSOSTAJAMAR` | `IDCURSO` int PK · `NOMBRE` nvarchar(150) · `FECHAINICIO` datetime · `FECHAFIN` datetime · `ACTIVO` bit |
| `CURSOSUSUARIOSTAJAMAR` | `IDCURSOSUSUARIOS` int PK · `IDCURSO` int FK → CURSOSTAJAMAR · `IDUSUARIO` int FK → USUARIOSTAJAMAR |

En estas tres tablas todas las columnas admiten NULL salvo la PK.

### 4.2 Tablas propias

#### EVENTOS

| Columna | Tipo | Notas |
|---|---|---|
| `IDEVENTO` | int identity | PK |
| `IDCREADOR` | int | FK → CURSOSUSUARIOSTAJAMAR. Solo él puede modificar o cancelar |
| `NOMBRE` | nvarchar(150) | |
| `DESCRIPCION` | nvarchar(max) | |
| `FECHAHORA` | datetime | Inicio del evento |
| `LUGAR` | nvarchar(150) | Nombre del sitio ("Aula Magna, Edificio B") |
| `DIRECCION` | nvarchar(250) | Dirección postal (para el mapa) |
| `IMAGEN` | nvarchar(600) NULL | URL de la portada |
| `AFORO` | int NULL | CHECK > 0. NULL = sin límite |
| `ESTADO` | nvarchar(20) | DEFAULT `'PUBLICADO'`. CHECK `PUBLICADO` \| `CANCELADO` |

Nº de asistentes = `COUNT(*)` de `ASISTENCIAEVENTO` para ese evento.

#### ASISTENCIAEVENTO

| Columna | Tipo | Notas |
|---|---|---|
| `IDASISTENCIA` | int identity | PK |
| `IDEVENTO` | int | FK → EVENTOS |
| `IDCURSOSUSUARIOS` | int | FK → CURSOSUSUARIOSTAJAMAR |
| `FECHAINSCRIPCION` | datetime | DEFAULT `GETUTCDATE()` |

UNIQUE (`IDEVENTO`, `IDCURSOSUSUARIOS`). Desapuntarse = DELETE de la fila (la única excepción al borrado lógico).

#### VIAJES

| Columna | Tipo | Notas |
|---|---|---|
| `IDVIAJE` | int identity | PK |
| `IDEVENTO` | int | FK → EVENTOS. **NOT NULL**: todo viaje va asociado a un evento ([D1](#13-decisiones-pendientes)) |
| `IDCONDUCTOR` | int | FK → CURSOSUSUARIOSTAJAMAR |
| `FECHAHORASALIDA` | datetime | |
| `PLAZASTOTALES` | tinyint | CHECK BETWEEN 1 AND 8 |
| `PUNTOSALIDA` | nvarchar(250) | Inicio del trayecto |
| `PUNTORECOGIDA` | nvarchar(250) NULL | NULL = se recoge en `PUNTOSALIDA` |
| `PUNTOLLEGADA` | nvarchar(250) | Final del trayecto |
| `DESCRIPCION` | nvarchar(500) NULL | |
| `PRECIO` | decimal(6,2) NULL | Precio por persona. CHECK >= 0. NULL = gratis |
| `ESTADO` | nvarchar(20) | DEFAULT `'PROGRAMADO'`. CHECK `PROGRAMADO` \| `CANCELADO` (FINALIZADO lo calcula la vista) |
| `FECHACREACION` | datetime | DEFAULT `GETUTCDATE()` |

#### SOLICITUDESVIAJE

| Columna | Tipo | Notas |
|---|---|---|
| `IDSOLICITUD` | int identity | PK |
| `IDVIAJE` | int | FK → VIAJES |
| `IDPASAJERO` | int | FK → CURSOSUSUARIOSTAJAMAR |
| `UBICACION` | nvarchar(250) NULL | Dónde está el pasajero / dónde recogerlo |
| `ESTADO` | nvarchar(20) | DEFAULT `'PENDIENTE'`. CHECK `PENDIENTE` \| `ACEPTADA` \| `RECHAZADA` \| `CANCELADA` |
| `MENSAJE` | nvarchar(300) NULL | Mensaje para el conductor |
| `FECHASOLICITUD` | datetime | DEFAULT `GETUTCDATE()` |
| `FECHARESPUESTA` | datetime NULL | CHECK `FECHARESPUESTA >= FECHASOLICITUD` |

- UNIQUE (`IDVIAJE`, `IDPASAJERO`) WHERE `ESTADO IN ('PENDIENTE','ACEPTADA')`: un alumno no puede tener dos solicitudes activas en el mismo viaje.
- Pasajeros del viaje = solicitudes `ACEPTADA`. "En espera" = solicitud `PENDIENTE` con el viaje lleno.

#### CARACTERISTICAS (catálogo)

| Columna | Tipo | Notas |
|---|---|---|
| `IDCARACTERISTICA` | int identity | PK |
| `NOMBRE` | nvarchar(50) | |
| `ICONO` | nvarchar(100) NULL | Nombre del icono de Material Symbols |

Datos iniciales propuestos (los chips del diseño más los que cita el esquema):

| NOMBRE | ICONO |
|---|---|
| Equipaje OK | `luggage` |
| Música a bordo | `music_note` |
| Conversación | `forum` |
| No fumar | `smoke_free` |
| Aire acondicionado | `ac_unit` |
| Cargador USB | `usb` |
| Mascotas permitidas | `pets` |

#### VIAJECARACTERISTICAS (relación N:M)

| Columna | Tipo | Notas |
|---|---|---|
| `IDVIAJE` | int | PK + FK → VIAJES (`ON DELETE CASCADE`) |
| `IDCARACTERISTICA` | int | PK + FK → CARACTERISTICAS |

#### NOTIFICACIONES

| Columna | Tipo | Notas |
|---|---|---|
| `IDNOTIFICACION` | int identity | PK |
| `IDDESTINATARIO` | int | FK → CURSOSUSUARIOSTAJAMAR |
| `TIPO` | nvarchar(30) | CHECK `SOLICITUD_NUEVA` \| `SOLICITUD_CANCELADA` \| `SOLICITUD_ACEPTADA` \| `SOLICITUD_RECHAZADA` \| `VIAJE_CANCELADO` \| `EVENTO_CANCELADO` |
| `IDEVENTO` | int NULL | FK → EVENTOS |
| `IDVIAJE` | int NULL | FK → VIAJES |
| `IDSOLICITUD` | int NULL | FK → SOLICITUDESVIAJE |
| `LEIDA` | bit | DEFAULT 0 |
| `FECHA` | datetime | DEFAULT `GETUTCDATE()` |

CHECK: `IDEVENTO` o `IDVIAJE` NOT NULL (al menos uno). `EVENTO_CANCELADO` genera una fila por cada apuntado.

### 4.3 Vista VW_VIAJES

`VIAJES.*` más dos columnas calculadas:

- `PLAZASDISPONIBLES` = `PLAZASTOTALES` − nº de solicitudes `ACEPTADA`.
- `ESTADOREAL` = `CANCELADO` si se canceló; `FINALIZADO` si `FECHAHORASALIDA < GETUTCDATE()`; si no, `PROGRAMADO`.

**Todas las lecturas de viajes de la app van contra `VW_VIAJES`**, no contra `VIAJES`.

### 4.4 Fechas en UTC

Los DEFAULT usan `GETUTCDATE()` y la vista compara `FECHAHORASALIDA` con `GETUTCDATE()`. Por eso **todas las fechas se guardan en UTC**, también `FECHAHORA` y `FECHAHORASALIDA`, que introduce el usuario. El frontend las muestra en hora de Madrid. Si se guardase la hora local, los viajes pasarían a FINALIZADO una o dos horas tarde.

---

## 5. Navegación, rutas y layout

### 5.1 Rutas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/login` | Login | Pública. Si ya hay sesión, redirige a `/eventos` |
| `/eventos` | Listado de eventos (**inicio**) | Con sesión |
| `/eventos/nuevo` | Publicar evento | Con sesión |
| `/eventos/:id/editar` | Editar / cancelar evento | Solo el creador |
| `/viajes` | Listado de viajes. Admite `?evento=:id` | Con sesión |
| `/viajes/nuevo` | Publicar viaje. Admite `?evento=:id` | Con sesión |
| `/viajes/:id/editar` | Editar / cancelar viaje | Solo el conductor |
| `/perfil` | Perfil. Admite `?tab=viajes` o `?tab=eventos` | Con sesión |
| `''` y `**` | Redirigen a `/eventos` | |

Los detalles de evento y de viaje son modales sobre su listado, como en los prototipos.

- **Guard de autenticación** en todas las rutas salvo `/login`: sin sesión redirige a `/login`, guardando la URL pedida para volver a ella tras entrar.
- **Interceptor HTTP** que añade el token a cada petición. Si la API responde 401, cierra la sesión y vuelve a `/login`.
- Las comprobaciones "solo el creador" y "solo el conductor" se repiten en el backend.

### 5.2 Header de escritorio

Igual en todas las pantallas (referencia: `eventos_escritorio`).

- Fijo arriba: `fixed top-0 w-full z-50 bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]`. El `<main>` lleva `pt-16`.
- **Izquierda:** logo + "BlaBlaMar" → `/eventos`.
- **Centro:** píldoras **Viajes** y **Eventos**. La activa: `bg-primary-fixed text-on-primary-fixed font-semibold rounded-full`.
- **Derecha:**
  - Botón ámbar **+ Publicar ▾**, que despliega *Publicar viaje* (`directions_car`) → `/viajes/nuevo` y *Publicar evento* (`event`) → `/eventos/nuevo`.
  - Avatar del usuario, que despliega *Mi perfil* (`person`) → `/perfil`, *Mis viajes* (`commute`) → `/perfil?tab=viajes`, *Mis eventos* (`calendar_month`) → `/perfil?tab=eventos` y *Cerrar sesión* (`logout`).
- Los desplegables se cierran al hacer clic fuera o al pulsar Escape.

### 5.3 Header móvil

Referencia: `eventos_m_vil`, `viajes_m_vil`, `perfil_m_vil`.

- **Fila 1:** icono de coche + "BlaBlaMar" + chip "Tajamar Máster"; a la derecha, botón **Perfil** (relleno navy cuando estás en el perfil).
- **Fila 2:** pestañas **Viajes** (`commute`) y **Eventos** (`confirmation_number`), con subrayado en la activa, y botón ámbar **+ Publicar** que ofrece las mismas dos opciones que en escritorio.
- "Cerrar sesión" no aparece en el diseño móvil: va al final del perfil, con el estilo del enlace "Cerrar sesión actual" de `perfil_escritorio`.

### 5.4 Footer (escritorio)

`bg-surface-container-low py-space-lg`: "© {año actual} BlaBlaMar · Comunidad de Másteres Tajamar" a la izquierda, enlaces **Viajes** y **Eventos** a la derecha. No aparece en el login.

---

## 6. Login y sesión

Diseño: `login_escritorio` (dos columnas: panel navy de marca + tarjeta de login) y `login_m_vil` (hero compacto + aviso de acceso + formulario).

### 6.1 Contenido

- **Panel de marca (escritorio):** logo ámbar con `directions_car`, "BlaBlaMar / TAJAMAR MÁSTER", título "Comparte coche con tu gente de Tajamar", texto de presentación, tres ventajas (Ahorra dinero en tus trayectos · Conoce gente de tu máster · Menos CO₂ para Madrid) y tarjeta "+320 alumnos activos · Campus Madrid · Vallecas · Verificado". Todo es texto fijo.
- **Formulario:** chip "Acceso estudiantes", título "Inicia sesión en BlaBlaMar", subtítulo, campos **Correo del centro** (icono `mail`, placeholder `tu.nombre@tajamar365.com`, ayuda "Solo se admiten correos @tajamar365.com") y **Contraseña** (icono `lock`, botón de ojo para mostrar u ocultar), casilla **Recordarme** y botón ámbar **Iniciar sesión**.

### 6.2 Comportamiento

| Caso | Resultado (textos del prototipo) |
|---|---|
| Correo vacío o que no termina en `@tajamar365.com` | Error bajo el campo: "Introduce un correo válido terminado en @tajamar365.com" (móvil: "Debes utilizar tu cuenta corporativa @tajamar365.com") |
| Contraseña vacía o de menos de 6 caracteres | "La contraseña debe tener al menos 6 caracteres" |
| Enviando | Botón deshabilitado con spinner y texto "Cargando..." (móvil: "Conectando...") |
| Credenciales incorrectas o usuario inactivo (`ESTADO` = 0) | Aviso: "Credenciales incorrectas. Comprueba tu correo @tajamar365.com y contraseña." |
| Correcto | Se guarda la sesión y se navega a `/eventos` (o a la URL que se pidió antes del login) |

### 6.3 Sesión

- El login se valida contra `USUARIOSTAJAMAR` (`EMAIL` + `PASSWORD`), a través del API del profe o del backend propio ([D5](#13-decisiones-pendientes)).
- Tras validar, se obtiene el `IDCURSOSUSUARIOS` del alumno. Si tiene varias matrículas, se aplica [D3](#13-decisiones-pendientes).
- Datos que guarda la sesión: token, `idUsuario`, `idCursosUsuarios`, nombre, apellidos, email, imagen y nombre del curso.
- **Recordarme** marcado → sesión persistente (`localStorage`). Sin marcar → solo dura mientras la pestaña esté abierta (`sessionStorage`).
- **Cerrar sesión** borra la sesión y lleva a `/login`.
- La contraseña nunca se guarda en el navegador.

---

## 7. Eventos (Fase 1)

Diseño: `eventos_escritorio`, `eventos_m_vil`.

### 7.1 Qué se lista

- Eventos con `ESTADO = 'PUBLICADO'` y `FECHAHORA` futura, ordenados por fecha ascendente.
- Los cancelados y los pasados no salen en el listado (sí en el perfil, [§10.4](#104-pestaña-mis-eventos)).

### 7.2 Cabecera

- Antetítulo "COMUNIDAD TAJAMAR · VIDA EN EL CAMPUS" y título **Eventos**.
- Buscador "Buscar eventos en Tajamar..." (icono `search`): filtra en vivo por nombre, lugar y descripción, sin distinguir mayúsculas ni tildes.
- Móvil: título "Eventos de Campus", subtítulo "Conecta con la comunidad de Tajamar" y buscador "Buscar eventos, ponencias, quedadas...". El botón de filtros (`tune`) del buscador móvil se oculta, porque no hay categorías en la BD.

### 7.3 Evento destacado

- Tarjeta grande: imagen a la izquierda con chip "★ Destacado"; a la derecha, caja de fecha ("14" / "NOV"), día y hora ("Viernes · 16:00"), lugar (`location_on`), nombre (`headline-md`), descripción recortada, avatares de asistentes con "+N asistentes" y los botones **Buscar viaje** y **Asistiré**.
- Qué evento es el destacado: [D4](#13-decisiones-pendientes). El destacado no se repite en la rejilla.
- Sin `IMAGEN`: se usa el degradado con icono de las tarjetas normales.

### 7.4 Rejilla "Próximos eventos"

- Título "Próximos eventos" y, a la derecha, "Mostrando N eventos" (N = resultados tras aplicar el buscador).
- **Tarjeta**, de arriba abajo:
  - Banner con degradado suave e icono dentro de una caja blanca; la fecha va en otra caja blanca abajo a la derecha ("24" / "OCT"). Los degradados se alternan entre las variantes del prototipo (`from-primary-fixed/80 via-surface-container-low to-surface-container-high`, `from-secondary-fixed/70 via-surface-container-low to-primary-fixed/50`…). Como no hay categorías, el icono es `event` en todas. La imagen del evento no se usa en la rejilla (sí en el destacado y en el modal de detalle).
  - Nombre (`title-md`, máximo 2 líneas), hora "18:30h" (`schedule`) y lugar (`location_on`).
  - Organizador: avatar (foto o iniciales) + nombre completo (`NOMBRE` + `APELLIDOS` del creador). A la derecha, dos mini-avatares de asistentes y "+N" (N = total de asistentes).
  - Pie: **Buscar viaje a este evento** (ghost, `directions_car`) → `/viajes?evento=:id`, y el botón de asistencia ([§7.5](#75-botón-de-asistencia)).
- Al hacer clic en la tarjeta, fuera de los botones, se abre el modal de detalle.
- Sin resultados: el estado vacío del prototipo (icono `event_busy`, "No hay eventos que coincidan") con el texto "Prueba con otro término de búsqueda." (el prototipo habla de categorías, que no existen).

### 7.5 Botón de asistencia

| Situación | Botón | Acción |
|---|---|---|
| No apuntado y hay plazas (o sin aforo) | **Asistiré** (ámbar) | INSERT en `ASISTENCIAEVENTO` |
| Apuntado | **✓ Apuntado** (verde, `tertiary-fixed`) | Al pulsarlo se desapunta (DELETE) |
| No apuntado y aforo completo | **Completo** (deshabilitado, `error-container`) | — |

- El creador puede apuntarse a su propio evento como cualquier otro alumno.
- Actualización optimista del botón y del contador. Si la API falla, se revierte y se muestra un aviso.
- El backend valida que el evento esté publicado y sea futuro, que no se supere el aforo y que no haya duplicados.

**Móvil** (`eventos_m_vil`):

- Tarjeta con caja de fecha a la izquierda ("OCT" / "24"), hora y nombre.
- Fila del organizador ("Organiza Carlos M.") con el estado a la derecha: "16/16 plazas" si el aforo está completo (el prototipo dice "parejas"), "38 plazas libres" (`AFORO` − asistentes), o chip verde "Apuntado" (`done_all`). Sin aforo, no se muestra nada.
- Botones **+ Asistir** (claro) y **Buscar viaje** (navy).
- Contador "N disponibles" junto a "Próximos eventos".
- Al final, la tarjeta "¿Tienes una idea de evento? · Organiza torneos o quedadas para tu máster" con el botón **Crear** → `/eventos/nuevo`.

### 7.6 Modal de detalle de evento

Basado en `#event-modal` de `eventos_escritorio`:

- Portada (`IMAGEN`) y botón de cerrar.
- Título, fecha "24 OCT · 18:30h" (`calendar_today`) y lugar (`location_on`).
- Descripción completa.
- "Ubicación en el mapa" con `DIRECCION` ([D6](#13-decisiones-pendientes)).
- "Asistentes confirmados · N personas": chips con iniciales y nombre corto ("Ana M.") y "+N más".
- Botones **Buscar viaje** y **Asistiré** / **Apuntado**.
- Si el usuario es el creador, además, un botón **Editar evento** → `/eventos/:id/editar` (no está en el diseño; estilo ghost).
- Se cierra con la X, haciendo clic fuera o con Escape.

### 7.7 Publicar evento (`/eventos/nuevo`)

Diseño: `publicar_evento_escritorio` y `publicar_evento_m_vil`.

Cabecera: chips "Comunidad Tajamar" + "Nuevo plan", título "Publicar un evento" y subtítulo "Organiza quedadas, charlas o planes con otros alumnos de máster".

| Campo del diseño | Columna | Validación |
|---|---|---|
| Título del evento | `NOMBRE` | Obligatorio, máx. 150 |
| Aforo máximo (opcional) | `AFORO` | Opcional, entero > 0. Vacío = sin límite ("Si no especificas un límite, el aforo será abierto.") |
| Imagen de portada (arrastrar o "explora tu equipo"; PNG, JPG o WEBP de hasta 5 MB, recomendado 16:9) | `IMAGEN` | Opcional. Se sube el archivo y se guarda su URL (máx. 600) — [D2](#13-decisiones-pendientes) |
| Fecha y hora (`datetime-local`; en móvil, Fecha y Hora por separado) | `FECHAHORA` | Obligatorio y en el futuro. Se guarda en UTC |
| Lugar (`location_on`) | `LUGAR` | Obligatorio, máx. 150 |
| **Dirección** (no está en el diseño) | `DIRECCION` | Obligatorio, máx. 250. Mismo input que "Lugar", justo debajo |
| Descripción (contador "0 / 500") | `DESCRIPCION` | Obligatoria (la columna es NOT NULL), máx. 500 en la UI |

- Al elegir la imagen se muestra la previsualización, como en el prototipo, con opción de cambiarla ("Cambiar foto" en móvil).
- Botones **Cancelar** (vuelve atrás sin guardar) y **Publicar evento** (ámbar, icono `publish`; en móvil `rocket_launch`). Mientras guarda, queda deshabilitado.
- Si todo va bien: aviso "¡Evento publicado con éxito! Redirigiendo a Eventos..." y navegación a `/eventos`.
- En móvil, los campos obligatorios llevan asterisco rojo ("Título del evento *", "Fecha *", "Hora *", "Lugar del encuentro *").

### 7.8 Editar y cancelar evento (`/eventos/:id/editar`)

No tiene diseño propio: se reutiliza el formulario de publicar.

- Formulario precargado, con título "Editar evento" y botón "Guardar cambios".
- Solo el creador (`IDCREADOR`). Cualquier otro usuario es redirigido a `/eventos`.
- El aforo no puede bajar por debajo del número de apuntados actual.
- Botón destructivo **Cancelar evento** (estilo `error-container`) con modal de confirmación. Como plantilla visual se usa el modal "¿Eliminar tu cuenta?" de `perfil_escritorio`.
- Cancelar = `ESTADO = 'CANCELADO'` (no se borra) + una notificación `EVENTO_CANCELADO` por cada apuntado.
- Los viajes asociados a un evento cancelado siguen [D7](#13-decisiones-pendientes).

---

## 8. Viajes (Fase 2)

Diseño: `viajes_escritorio`, `viajes_m_vil`.

### 8.1 Qué se lista

- Viajes de `VW_VIAJES` con `ESTADOREAL = 'PROGRAMADO'`, ordenados por `FECHAHORASALIDA` ascendente.
- Con `?evento=:id`, solo los viajes de ese evento, con un chip que indica el evento y permite quitar el filtro (no está en el diseño: estilo de chip de filtro).
- Los viajes propios también aparecen, pero con el botón "Ver detalles" en lugar de "Reservar plaza".

### 8.2 Cabecera y filtros

- Antetítulo "COMUNIDAD TAJAMAR" y título **Viajes compartidos**.
- Chips **Todos** · **Hoy** · **Mañana** · **Esta semana**, calculados sobre `FECHAHORASALIDA` en hora de Madrid. El activo, en navy.
- "Viajes disponibles (N)" y "Haz clic en un viaje para ver detalles".
- **Móvil**, además:
  - Banner del próximo viaje confirmado del usuario ("Confirmado · Mañana 08:15 · Moncloa → Tajamar", icono `event_available`, flecha que abre el detalle). Si no tiene ninguno, no se muestra.
  - Buscador con Punto de salida, Destino (botón `swap_vert` para intercambiarlos), fecha y botón **Buscar viajes**: filtra el listado por texto en `PUNTOSALIDA` / `PUNTOLLEGADA` y por día.

### 8.3 Tarjeta de viaje

**Escritorio:**

| Zona | Dato |
|---|---|
| Avatar y nombre | Foto del conductor; nombre en formato "Laura G." (`NOMBRE` + inicial de `APELLIDOS`); debajo, el curso (`CURSOSTAJAMAR.NOMBRE`) |
| Badges | **Ida** / **Vuelta** (ver abajo) · **Últimas plazas** si quedan 1 o 2 · **Nuevo** si `FECHACREACION` tiene menos de 24 h · **Completo** si `PLAZASDISPONIBLES` = 0 |
| Precio (derecha) | "2 €" / "2,50 €" con "Aportación sugerida" debajo. `PRECIO` NULL o 0 → "Gratis" / "Sin coste" en color `tertiary` |
| Ruta (bloque `surface-container-low`) | Izquierda: hora de salida + `PUNTOSALIDA`. En medio, línea con punto navy, icono de coche y punto ámbar. Derecha: `PUNTOLLEGADA`. La hora de llegada del diseño no existe en la BD ([D9](#13-decisiones-pendientes)) |
| Pie | Fecha ("Hoy, 12 May", "Mañana, 13 May", "Jue, 15 May") · un icono `event_seat` por plaza total, rellenos los libres · "2/4 plazas" (libres / totales) · botón |

**Ida / Vuelta:** si `FECHAHORASALIDA` es anterior a `EVENTOS.FECHAHORA`, el viaje es de **Ida** (vas al evento); si no, de **Vuelta**.

**Botón según la situación:**

| Situación | Botón |
|---|---|
| Hay plazas y no has pedido plaza | **Reservar plaza** (ámbar): abre el modal de detalle con el formulario de solicitud |
| Solicitud `PENDIENTE` | "Solicitud enviada" (deshabilitado, estilo `secondary-fixed`) — no está en el diseño |
| Solicitud `ACEPTADA` | "✓ Plaza confirmada" (estilo "Apuntado", `tertiary-fixed`) — no está en el diseño |
| Sin plazas | **Completo** (deshabilitado, `error-container`) |
| Eres el conductor | **Ver detalles** (navy): abre la gestión de solicitudes |

**Móvil** (`viajes_m_vil`): avatar, nombre con icono `verified` y curso; ruta en vertical (salida y llegada, con hora de salida); iconos de asiento `airline_seat_recline_normal`; "2/4 libres" (cuando queda una: "¡Última plaza! (1/3)" en ámbar); precio grande; botón **Reservar plaza ›**. Si el viaje está lleno: badge "Completo", "0/4 plazas" en rojo y botón deshabilitado "Sin plazas disponibles" (`event_busy`).

### 8.4 Panel "Mis viajes" (escritorio, columna derecha)

- Título "Mis viajes" y badge "N activos" (viajes futuros como conductor + solicitudes `PENDIENTE` o `ACEPTADA` en viajes futuros).
- Pestañas **Como pasajero** / **Como conductor**:
  - **Pasajero:** una tarjeta por solicitud con badge de estado ("Confirmado" verde si `ACEPTADA`; "Pendiente" ámbar si `PENDIENTE`), fecha y hora ("Mañana, 08:15"), ruta ("Moncloa → Campus Tajamar") y "Conduce: Laura G. · 2 €".
  - **Conductor:** ocupación ("2/3 ocupadas"), fecha y hora ("Vie, 14:30"), ruta y "Pasajeros: Marcos L., Ana P.".
- Botón navy **Publicar un viaje** (`add_circle`) → `/viajes/nuevo`.
- Si una pestaña está vacía: "Aún no tienes viajes" con el estilo del estado vacío.

### 8.5 Modal de detalle de viaje

Basado en `#trip-modal` de `viajes_escritorio`:

- Cabecera: avatar, nombre, badge Ida/Vuelta, curso y botón de cerrar.
- Mapa de la ruta ([D6](#13-decisiones-pendientes)).
- **Punto de encuentro:** `PUNTORECOGIDA`, o `PUNTOSALIDA` si es NULL.
- **Normas del conductor:** chips con las características del viaje (`ICONO` + `NOMBRE`).
- Descripción del viaje y evento asociado (nombre y fecha). No están en el diseño: mismo estilo de texto que "Punto de encuentro".
- **Pasajeros confirmados:** lista (icono `person` + nombre) de las solicitudes `ACEPTADA`.
- Formulario de solicitud (no está en el diseño; mismos inputs del sistema): "¿Dónde te recojo?" → `UBICACION` (opcional, máx. 250) y "Mensaje para el conductor" → `MENSAJE` (opcional, máx. 300).
- Botón **Reservar plaza** → crea la solicitud y muestra el estado de éxito del prototipo (`check_circle`) con el texto "¡Solicitud enviada!". El prototipo dice "¡Plaza reservada!", pero la plaza no es firme hasta que el conductor acepta.
- Si el usuario es el conductor, en lugar del formulario se ve la gestión de solicitudes ([§9.2](#92-gestión-de-solicitudes-conductor)).

### 8.6 Publicar viaje (`/viajes/nuevo`)

Diseño: `publicar_viaje_escritorio_2` (escritorio) y `publicar_viaje_m_vil` (móvil, por secciones con "Paso N de 4" y barra de progreso).

Cabecera: "01 · NUEVO TRAYECTO · COMUNIDAD TAJAMAR", título "Publicar un viaje" y subtítulo "Comparte tu trayecto a Tajamar en menos de 30 segundos".

| Campo del diseño | Columna | Validación |
|---|---|---|
| **Evento** (selector; no está en el diseño) | `IDEVENTO` | Obligatorio (la columna es NOT NULL, [D1](#13-decisiones-pendientes)). Lista de eventos publicados y futuros. Con `?evento=:id` llega preseleccionado |
| Origen | `PUNTOSALIDA` | Obligatorio, máx. 250 |
| Destino | `PUNTOLLEGADA` | Obligatorio, máx. 250. Al elegir evento se rellena con su `LUGAR` / `DIRECCION` (editable) |
| Botón de intercambiar (`swap_vert`) | — | Intercambia origen y destino |
| "+ Añadir punto de recogida" (enlace con el estilo de "+ Añadir parada intermedia" de la variante `_1`) | `PUNTORECOGIDA` | Opcional, máx. 250. Vacío = se recoge en el origen |
| Fecha y Hora de salida | `FECHAHORASALIDA` | Obligatorios y en el futuro. Fecha por defecto: hoy. Se guarda en UTC |
| Plazas disponibles (stepper; en móvil, "Sin contar conductor") | `PLAZASTOTALES` | Entre 1 y 8. Valor inicial 4 en escritorio y en móvil |
| Aportación sugerida · Por pasajero (€) + botón **Gratis** (en móvil, también "Sugerido (2 €)") | `PRECIO` | ≥ 0, con 2 decimales, máx. 9999,99. "Gratis" guarda NULL |
| Características del viaje (chips que se activan y desactivan) | `VIAJECARACTERISTICAS` | Opcional, varias. Los chips salen de la tabla `CARACTERISTICAS` (icono = `ICONO`) |
| Descripción del viaje (en móvil, "Detalles del punto de encuentro") | `DESCRIPCION` | Opcional, máx. 500 |

- Chip de característica activo: `bg-primary text-on-primary`; inactivo: `bg-surface-container-low`.
- Botones **Cancelar** y **Publicar viaje** (ámbar, `directions_car`). En móvil: **Publicar viaje ahora** y "Cancelar y volver".
- Si todo va bien: "¡Viaje publicado! Tus compañeros de Tajamar ya pueden reservar plaza." y navegación a `/viajes`.
- En móvil, "Paso N de 4" y "% completado" reflejan cuántas de las cuatro secciones (Ruta, ¿Cuándo sales?, Plazas y aportación, Preferencias) están completas. Es un único formulario, no un asistente con varias pantallas.
- El script de la variante `_2` incluye un interruptor de "viaje recurrente" con días de la semana. No se ve en la captura y no tiene soporte en la BD: no se implementa.

### 8.7 Editar y cancelar viaje (`/viajes/:id/editar`)

No tiene diseño propio: se reutiliza el formulario de publicar.

- Solo el conductor y solo si `ESTADOREAL = 'PROGRAMADO'`.
- `PLAZASTOTALES` no puede bajar por debajo del número de pasajeros aceptados.
- Botón destructivo **Cancelar viaje** con confirmación: `ESTADO = 'CANCELADO'` + notificación `VIAJE_CANCELADO` a cada pasajero con solicitud `ACEPTADA` o `PENDIENTE`.

---

## 9. Solicitudes de plaza y notificaciones

### 9.1 Ciclo de vida de una solicitud

```
PENDIENTE ──(el conductor acepta, si quedan plazas)──► ACEPTADA
    │                                                     │
    ├──(el conductor rechaza)──► RECHAZADA                │
    │                                                     │
    └──(el pasajero cancela)──► CANCELADA ◄──(el pasajero cancela)
```

| Acción | Quién | Condiciones (validadas en el backend) | Cambio | Notificación |
|---|---|---|---|---|
| Pedir plaza | Pasajero | Viaje `PROGRAMADO`, no es su propio viaje, `PLAZASDISPONIBLES` > 0, sin otra solicitud activa en ese viaje | INSERT `PENDIENTE` (+ `UBICACION`, `MENSAJE`) | `SOLICITUD_NUEVA` → conductor |
| Aceptar | Conductor | Solicitud `PENDIENTE` y `PLAZASDISPONIBLES` > 0 | `ACEPTADA`, `FECHARESPUESTA` = ahora | `SOLICITUD_ACEPTADA` → pasajero |
| Rechazar | Conductor | Solicitud `PENDIENTE` | `RECHAZADA`, `FECHARESPUESTA` = ahora | `SOLICITUD_RECHAZADA` → pasajero |
| Cancelar solicitud | Pasajero | `PENDIENTE` o `ACEPTADA`, viaje no finalizado | `CANCELADA` | `SOLICITUD_CANCELADA` → conductor |
| Cancelar viaje | Conductor | Viaje `PROGRAMADO` | `VIAJES.ESTADO = 'CANCELADO'` | `VIAJE_CANCELADO` → cada pasajero `PENDIENTE` o `ACEPTADA` |
| Cancelar evento | Creador | Evento `PUBLICADO` | `EVENTOS.ESTADO = 'CANCELADO'` | `EVENTO_CANCELADO` → cada apuntado |

- Tras un `RECHAZADA` o un `CANCELADA`, el pasajero puede volver a pedir plaza (el UNIQUE solo cuenta `PENDIENTE` y `ACEPTADA`).
- Si el viaje se llena con solicitudes todavía `PENDIENTE`, esas quedan "En espera" (así se muestran al conductor y al pasajero). Si se libera una plaza, el conductor puede aceptarlas.
- "Aceptar" comprueba las plazas libres dentro de una transacción, para que dos aceptaciones simultáneas no superen el total.
- Cada cambio de estado y su notificación se guardan en la misma transacción.
- Las notificaciones de solicitud llevan `IDVIAJE` + `IDSOLICITUD`; las de viaje cancelado, `IDVIAJE`; las de evento cancelado, `IDEVENTO`.

### 9.2 Gestión de solicitudes (conductor)

No tiene diseño propio. Va en el modal de detalle de su viaje (y desde "Ver detalles" en el perfil):

- Lista de solicitudes `PENDIENTE` con avatar, nombre, curso, `UBICACION`, `MENSAJE` y los botones **Aceptar** (verde, `tertiary-fixed`) y **Rechazar** (`error-container`).
- Debajo, los pasajeros `ACEPTADA`.
- Mismos estilos de tarjeta, badge y botón del sistema.

### 9.3 Notificaciones (Fase 3)

No aparecen en los prototipos. Propuesta:

- Icono `notifications` en el header, entre "+ Publicar" y el avatar, con un punto ámbar si hay notificaciones sin leer. Al pulsarlo, un desplegable con la lista, con el mismo estilo que el menú del avatar.
- Texto según el tipo:

| TIPO | Destinatario | Texto |
|---|---|---|
| `SOLICITUD_NUEVA` | Conductor | "{Nombre} quiere una plaza en tu viaje {origen} → {destino}" |
| `SOLICITUD_ACEPTADA` | Pasajero | "{Conductor} ha aceptado tu solicitud para {origen} → {destino}" |
| `SOLICITUD_RECHAZADA` | Pasajero | "Tu solicitud para {origen} → {destino} no ha sido aceptada" |
| `SOLICITUD_CANCELADA` | Conductor | "{Nombre} ha cancelado su plaza en {origen} → {destino}" |
| `VIAJE_CANCELADO` | Pasajeros | "Se ha cancelado el viaje {origen} → {destino} del {fecha}" |
| `EVENTO_CANCELADO` | Apuntados | "Se ha cancelado el evento {nombre}" |

- Al hacer clic se marca `LEIDA = 1` y se navega al viaje o evento. Opción "Marcar todas como leídas".
- Se consultan al cargar la app y cada cierto tiempo (por ejemplo, cada 60 s). No hace falta tiempo real.

---

## 10. Perfil (`/perfil`)

Diseño: `perfil_escritorio`, `perfil_m_vil`.

### 10.1 Cabecera

- Banner navy con ondas (escritorio) o con patrón de puntos (móvil).
- Foto (`USUARIOSTAJAMAR.IMAGEN`; si no hay, iniciales).
- Nombre completo (`NOMBRE` + `APELLIDOS`) y badge verde "Verificado @tajamar" (fijo: todos entran con cuenta del centro).
- Curso: "{`CURSOSTAJAMAR.NOMBRE`} · Tajamar".
- El botón de cámara sobre la foto, **Editar perfil** y la biografía (móvil) no tienen datos detrás: ver [D8](#13-decisiones-pendientes).

### 10.2 Menú del perfil

- Escritorio: menú lateral. Móvil: dos botones bajo la cabecera.
- **Mis viajes** (`commute`) con badge "N activos". Pestaña por defecto.
- **Mis eventos** (`calendar_today`) con contador.
- Debajo del menú (escritorio), la tarjeta navy "Comunidad Tajamar" con el texto fijo del prototipo.
- `?tab=viajes` / `?tab=eventos` seleccionan la pestaña (los usan los enlaces del menú del avatar).

### 10.3 Pestaña "Mis viajes"

- Cabecera "Mis Viajes en BlaBlaMar · Gestiona tus trayectos activos y consulta los completados" y conmutador **Próximos (N)** / **Historial**.
- **Próximos** (tarjetas grandes del `code.html`):
  - **Como conductor** ("Tú conduces", `directions_car`): badge "Confirmado", precio "/ plaza", línea de tiempo con hora y día de salida ("18:15 · Hoy") y `PUNTOSALIDA` → `PUNTOLLEGADA`, "Pasajeros confirmados (2/4)" con avatares, "N plazas aún libres", una característica destacada (p. ej. "Equipaje OK") y los botones **Ver detalles** (gestión de solicitudes) y **Editar viaje**.
  - **Como pasajero** (`airline_seat_recline_normal`): badge "Reserva confirmada" si `ACEPTADA` o "Pendiente" si `PENDIENTE`, precio, ruta, conductor (foto, nombre y curso) y botón **Cancelar mi reserva** (`error-container`) → confirmación → `CANCELADA`.
  - Lista compacta "Viajes pendientes · N próximos", separada en "Creados por mí (Conductor)" y "Apuntado (Pasajero)".
- **Historial:** viajes con `ESTADOREAL` `FINALIZADO` (como conductor, o como pasajero con solicitud `ACEPTADA`), con icono de check y badge "Completado" ("Viernes pasado · 14:30h · Conductor (3 pasajeros)"). Los cancelados, con badge "Cancelado" (estilo `error-container`).
- **Móvil:** misma información con las tarjetas de `perfil_m_vil` (badge de rol, hora, ruta vertical, precio, "2/4 plazas ocupadas · Quedan 2", botones **Editar viaje** / **Ver detalles** o **Cancelar**).

### 10.4 Pestaña "Mis eventos"

- Cabecera "Eventos de la Comunidad Tajamar · Actividades académicas, deportivas y quedadas entre alumnos" y botón **Crear evento** (`add`) → `/eventos/nuevo`.
- **Organizado por ti:** tarjetas con imagen, badge "Organizador", fecha ("Sábado 29 Marzo · 11:00h"), nombre, descripción, ocupación ("16 / 16 plazas llenas", o "N asistentes" si no hay aforo), lugar y botones **Gestionar inscritos** (modal con la lista de asistentes) y **Editar** → `/eventos/:id/editar`. Los cancelados llevan badge "Cancelado".
- **Eventos a los que asistes:** badge "Asistiendo", fecha, nombre, descripción, organizador ("Org. Club Ciber"), lugar y botón **Ver detalles** (abre el modal de detalle del evento). El prototipo usa también "Ver programa"; se usa "Ver detalles" en todos.
- Se muestran los eventos futuros. Los cancelados aparecen con su badge hasta que pasa su fecha.

### 10.5 Partes del prototipo que no se implementan

`perfil_escritorio` contiene una pestaña oculta de ajustes ("Datos de la Cuenta Tajamar": nombre, correo bloqueado y biografía; "Preferencias de Viaje": música, charlar, mascotas y fumar; botón "Guardar todos los cambios") y un modal "¿Eliminar tu cuenta?". Nada de eso tiene soporte en la BD, porque los usuarios son del profe ([D8](#13-decisiones-pendientes)). De esa pestaña solo se aprovecha el enlace **Cerrar sesión actual**.

---

## 11. API REST necesaria

Base `/api`. Todas las rutas salvo el login requieren token. El usuario actual (`IDCURSOSUSUARIOS`) se obtiene del token, nunca del cuerpo de la petición.

**Sesión y perfil**

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/auth/login` | `{ email, password }` → token + datos de sesión ([§6.3](#63-sesión)) |
| GET | `/auth/me` | Datos del usuario de la sesión |
| GET | `/perfil/viajes?ambito=proximos\|historial` | Viajes como conductor y como pasajero |
| GET | `/perfil/eventos` | Eventos creados y eventos a los que asiste |

**Eventos**

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/eventos?buscar=` | Publicados y futuros, con creador, nº de asistentes, si el usuario está apuntado y si es el creador |
| GET | `/eventos/{id}` | Detalle + lista de asistentes |
| POST | `/eventos` | Crear |
| PUT | `/eventos/{id}` | Editar (solo el creador) |
| POST | `/eventos/{id}/cancelar` | Cancelar (solo el creador) + notificaciones |
| POST | `/eventos/{id}/asistencia` | Apuntarse |
| DELETE | `/eventos/{id}/asistencia` | Desapuntarse |
| POST | `/imagenes` | Subir una portada → URL ([D2](#13-decisiones-pendientes)) |

**Viajes**

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/viajes?evento=&desde=&hasta=` | Desde `VW_VIAJES`, con conductor, curso, características, plazas libres y la solicitud del usuario si la tiene |
| GET | `/viajes/{id}` | Detalle + pasajeros; si eres el conductor, también las solicitudes |
| POST | `/viajes` | Crear (incluye los ids de características) |
| PUT | `/viajes/{id}` | Editar (solo el conductor) |
| POST | `/viajes/{id}/cancelar` | Cancelar (solo el conductor) + notificaciones |
| GET | `/caracteristicas` | Catálogo de características |

**Solicitudes**

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/viajes/{id}/solicitudes` | `{ ubicacion?, mensaje? }` |
| POST | `/solicitudes/{id}/aceptar` | Solo el conductor |
| POST | `/solicitudes/{id}/rechazar` | Solo el conductor |
| POST | `/solicitudes/{id}/cancelar` | Solo el pasajero |

**Notificaciones**

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/notificaciones` | Del usuario, las más recientes primero, con el nº de no leídas |
| POST | `/notificaciones/{id}/leer` | Marcar una como leída |
| POST | `/notificaciones/leer-todas` | Marcar todas como leídas |

---

## 12. Huecos entre diseño y base de datos

### 12.1 Cosas del diseño que la BD no tiene

| Elemento del diseño | Dónde | Qué se hace |
|---|---|---|
| Hora de llegada ("08:45", "Llegada estimada") | Tarjetas de viaje, perfil | No hay columna: se muestra solo `PUNTOLLEGADA` ([D9](#13-decisiones-pendientes)) |
| Hora de fin del evento ("16:00 - 21:30") | Evento destacado | Solo existe `FECHAHORA`: se muestra la hora de inicio |
| Categorías e iconos por tipo de evento (pádel, fiesta, charla…) | Tarjetas de evento | No hay categoría: icono `event` en todas y degradados alternos |
| Botón de filtros (`tune`) del buscador | Eventos móvil | Se oculta |
| Evento "Destacado" | Eventos | Regla calculada ([D4](#13-decisiones-pendientes)) |
| Badges Ida / Vuelta | Viajes | Se derivan comparando la salida con la hora del evento ([§8.3](#83-tarjeta-de-viaje)) |
| Biografía, foto editable, "Editar perfil", ajustes, preferencias de viaje, eliminar cuenta | Perfil | Sin datos: fuera de alcance ([D8](#13-decisiones-pendientes)) |
| Coche del conductor ("Seat León Gris") y valoración ("4.8 ★") | Perfil, viajes | Sin datos: se muestra el curso en su lugar |
| "Pagado" | Perfil móvil | No hay pagos: se muestra "por plaza" |
| Parada intermedia, viaje recurrente | `publicar_viaje_escritorio_1`, script de la `_2` | No se implementan |
| Textos con género ("Conductora", "Eres pasajera", "Pasajera reservada") | Viajes, perfil | No hay género en la BD: formas neutras ("Conduce: Laura G.", "Viajas como pasajero/a", "Plaza reservada") |
| "+320 alumnos activos", "Campus Madrid · Vallecas" | Login | Texto fijo |

### 12.2 Cosas de la BD que el diseño no tiene

Se construyen con los componentes existentes ([§3.5](#35-componentes-comunes)).

| Necesidad | Columna / tabla | Propuesta |
|---|---|---|
| Dirección del evento | `EVENTOS.DIRECCION` | Input "Dirección" bajo "Lugar" en publicar evento |
| Evento al que va el viaje | `VIAJES.IDEVENTO` | Selector "Evento" al principio de publicar viaje; chip de filtro en `/viajes?evento=` |
| Punto de recogida | `VIAJES.PUNTORECOGIDA` | Enlace "+ Añadir punto de recogida" que despliega un input |
| Ubicación y mensaje al pedir plaza | `SOLICITUDESVIAJE.UBICACION` / `MENSAJE` | Dos campos en el modal de detalle del viaje |
| Estados "Solicitud enviada", "Plaza confirmada", "Pendiente", "En espera" | `SOLICITUDESVIAJE.ESTADO` | Variantes de botón y badge con los colores existentes |
| Aceptar / rechazar solicitudes | `SOLICITUDESVIAJE` | Lista en el detalle del viaje para el conductor ([§9.2](#92-gestión-de-solicitudes-conductor)) |
| Editar / cancelar evento y viaje | `ESTADO` | Formulario en modo edición + botón destructivo con modal de confirmación |
| Notificaciones | `NOTIFICACIONES` | Campana en el header + desplegable ([§9.3](#93-notificaciones-fase-3)) |
| Lista de inscritos de un evento | `ASISTENCIAEVENTO` | Modal desde "Gestionar inscritos" (perfil) |

---

## 13. Decisiones pendientes

En todo el documento se ha asumido la propuesta de la columna derecha. Si se decide otra cosa, hay que actualizar las secciones enlazadas.

| # | Decisión | Propuesta asumida |
|---|---|---|
| **D1** | `VIAJES.IDEVENTO` es NOT NULL, así que todo viaje tiene que ir a un evento. Sin embargo, el diseño muestra trayectos diarios al campus y el formulario de publicar viaje no tiene selector de evento. | Seguir la BD y añadir un selector de evento al formulario. Alternativa: hacer la columna NULL para permitir viajes sin evento; en ese caso Ida/Vuelta solo se muestra en los viajes con evento. |
| **D2** | `EVENTOS.IMAGEN` guarda una URL (nvarchar(600)), pero el diseño sube un archivo. | Subir el archivo a un almacenamiento (p. ej. Azure Blob Storage) y guardar la URL. Alternativa más simple: un campo de texto para pegar la URL de la imagen. |
| **D3** | Un alumno matriculado en varios cursos tiene varios `IDCURSOSUSUARIOS`. | Usar el del curso con `ACTIVO = 1`; si hay varios, el de `FECHAINICIO` más reciente. |
| **D4** | Qué evento sale como "Destacado". | El evento futuro con más asistentes; en caso de empate, el más próximo. |
| **D5** | Cómo se hace el login y con qué tecnología va el backend (¿el API del profe da login y token? ¿backend propio, p. ej. ASP.NET Core?). | Confirmarlo con el profe. Al frontend solo le hace falta `POST /auth/login` → token. |
| **D6** | Qué se pone en lugar de los mapas de relleno. | Mapa embebido de Google Maps con la dirección (o los puntos del viaje), o un enlace "Abrir en Google Maps". |
| **D7** | Qué pasa con los viajes de un evento cancelado. | Cancelarlos también y notificar a sus pasajeros (`VIAJE_CANCELADO`). |
| **D8** | "Editar perfil", cambiar foto y biografía: los datos del usuario son del profe. | Fuera de alcance. Se ocultan el botón "Editar perfil" y el de la cámara. |
| **D9** | El diseño muestra hora de llegada, pero no existe en la BD. | No mostrarla. Alternativa: añadir una columna de llegada estimada a `VIAJES`. |

---

## 14. Plan por fases

### Fase 0 · Base

- [ ] Instalar Tailwind y volcar los tokens ([Apéndice A](#apéndice-a-bloque-theme-de-tailwind-v4)); fuentes e iconos en `index.html`; locale `es-ES`.
- [ ] Quitar el placeholder de `app.html`; shell con header y footer (escritorio y móvil).
- [ ] Componentes compartidos de [§3.5](#35-componentes-comunes).
- [ ] Login, servicio de sesión, guard, interceptor y cierre de sesión.

### Fase 1 · Eventos

- [ ] Listado: destacado, rejilla, buscador y estado vacío (escritorio y móvil).
- [ ] Apuntarse / desapuntarse con control de aforo.
- [ ] Modal de detalle.
- [ ] Publicar evento (con Dirección e imagen).
- [ ] Editar / cancelar evento, generando las filas `EVENTO_CANCELADO` (la interfaz de notificaciones llega en la Fase 3).
- [ ] Perfil: cabecera + pestaña Mis eventos.

### Fase 2 · Viajes

- [ ] Datos iniciales del catálogo de características.
- [ ] Listado con filtros, tarjetas y panel Mis viajes (escritorio y móvil).
- [ ] Publicar / editar / cancelar viaje.
- [ ] Pedir plaza, aceptar, rechazar y cancelar solicitudes.
- [ ] "Buscar viaje a este evento" → listado filtrado.
- [ ] Perfil: pestaña Mis viajes (próximos e historial).

### Fase 3 · Notificaciones

- [ ] Campana, desplegable y marcar como leídas.

### Criterios de aceptación generales

- Cada pantalla, comparada con su `screen.png` al mismo ancho, coincide en layout, colores, tipografía, espaciados y textos, salvo los cambios listados en [§3.1](#31-fuente-de-verdad) y [§12](#12-huecos-entre-diseño-y-base-de-datos).
- Sin sesión no se puede ver ninguna pantalla salvo el login, ni siquiera escribiendo la URL a mano.
- Las reglas de negocio (solo creador / conductor, aforo, plazas, duplicados) se cumplen aunque se llame a la API directamente.
- Ninguna acción borra eventos, viajes ni solicitudes (salvo desapuntarse de un evento).

---

## Apéndice A: bloque `@theme` de Tailwind v4

Para `src/styles.css`. Los valores son los de los prototipos (idénticos en los 13 `code.html`).

```css
@import "tailwindcss";

@theme {
  /* ---------- Colores ---------- */
  --color-surface: #faf8ff;
  --color-surface-dim: #d2d9f4;
  --color-surface-bright: #faf8ff;
  --color-surface-container-lowest: #ffffff;
  --color-surface-container-low: #f2f3ff;
  --color-surface-container: #eaedff;
  --color-surface-container-high: #e2e7ff;
  --color-surface-container-highest: #dae2fd;
  --color-surface-variant: #dae2fd;
  --color-surface-tint: #4059aa;
  --color-on-surface: #131b2e;
  --color-on-surface-variant: #444651;
  --color-inverse-surface: #283044;
  --color-inverse-on-surface: #eef0ff;
  --color-background: #faf8ff;
  --color-on-background: #131b2e;
  --color-outline: #757682;
  --color-outline-variant: #c5c5d3;

  --color-primary: #00236f;
  --color-on-primary: #ffffff;
  --color-primary-container: #1e3a8a;
  --color-on-primary-container: #90a8ff;
  --color-inverse-primary: #b6c4ff;
  --color-primary-fixed: #dce1ff;
  --color-primary-fixed-dim: #b6c4ff;
  --color-on-primary-fixed: #00164e;
  --color-on-primary-fixed-variant: #264191;

  --color-secondary: #855300;
  --color-on-secondary: #ffffff;
  --color-secondary-container: #fea619;
  --color-on-secondary-container: #684000;
  --color-secondary-fixed: #ffddb8;
  --color-secondary-fixed-dim: #ffb95f;
  --color-on-secondary-fixed: #2a1700;
  --color-on-secondary-fixed-variant: #653e00;

  --color-tertiary: #00311f;
  --color-on-tertiary: #ffffff;
  --color-tertiary-container: #004a31;
  --color-on-tertiary-container: #27c38a;
  --color-tertiary-fixed: #6ffbbe;
  --color-tertiary-fixed-dim: #4edea3;
  --color-on-tertiary-fixed: #002113;
  --color-on-tertiary-fixed-variant: #005236;

  --color-error: #ba1a1a;
  --color-on-error: #ffffff;
  --color-error-container: #ffdad6;
  --color-on-error-container: #93000a;

  /* ---------- Familias (font-<token>) ---------- */
  --font-display-lg: "Plus Jakarta Sans", sans-serif;
  --font-display-lg-mobile: "Plus Jakarta Sans", sans-serif;
  --font-headline-lg: "Plus Jakarta Sans", sans-serif;
  --font-headline-md: "Plus Jakarta Sans", sans-serif;
  --font-headline-sm: "Plus Jakarta Sans", sans-serif;
  --font-title-md: "Plus Jakarta Sans", sans-serif;
  --font-body-lg: "Inter", sans-serif;
  --font-body-md: "Inter", sans-serif;
  --font-body-sm: "Inter", sans-serif;
  --font-label-lg: "Inter", sans-serif;
  --font-label-md: "Inter", sans-serif;
  --font-label-sm: "Inter", sans-serif;

  /* ---------- Tamaños (text-<token>) ---------- */
  --text-display-lg: 40px;
  --text-display-lg--line-height: 48px;
  --text-display-lg--letter-spacing: -0.02em;
  --text-display-lg--font-weight: 700;

  --text-display-lg-mobile: 30px;
  --text-display-lg-mobile--line-height: 38px;
  --text-display-lg-mobile--letter-spacing: -0.02em;
  --text-display-lg-mobile--font-weight: 700;

  --text-headline-lg: 32px;
  --text-headline-lg--line-height: 40px;
  --text-headline-lg--letter-spacing: -0.015em;
  --text-headline-lg--font-weight: 700;

  --text-headline-md: 24px;
  --text-headline-md--line-height: 32px;
  --text-headline-md--letter-spacing: -0.01em;
  --text-headline-md--font-weight: 600;

  --text-headline-sm: 20px;
  --text-headline-sm--line-height: 28px;
  --text-headline-sm--font-weight: 600;

  --text-title-md: 18px;
  --text-title-md--line-height: 26px;
  --text-title-md--font-weight: 600;

  --text-body-lg: 18px;
  --text-body-lg--line-height: 28px;
  --text-body-lg--font-weight: 400;

  --text-body-md: 16px;
  --text-body-md--line-height: 24px;
  --text-body-md--font-weight: 400;

  --text-body-sm: 14px;
  --text-body-sm--line-height: 20px;
  --text-body-sm--font-weight: 400;

  --text-label-lg: 14px;
  --text-label-lg--line-height: 20px;
  --text-label-lg--font-weight: 600;

  --text-label-md: 12px;
  --text-label-md--line-height: 16px;
  --text-label-md--letter-spacing: 0.02em;
  --text-label-md--font-weight: 600;

  --text-label-sm: 11px;
  --text-label-sm--line-height: 14px;
  --text-label-sm--letter-spacing: 0.02em;
  --text-label-sm--font-weight: 500;

  /* ---------- Espaciado (p-space-md, gap-space-lg…) ---------- */
  --spacing-space-xs: 0.25rem;
  --spacing-space-sm: 0.5rem;
  --spacing-space-md: 1rem;
  --spacing-space-lg: 1.5rem;
  --spacing-space-xl: 2rem;
  --spacing-gutter: 1rem;
  --spacing-margin: 1.5rem;

  /* Radios: con los renombrados de §3.4, los valores por defecto de v4
     ya coinciden con los de los prototipos; no se redefinen. */
}
```
