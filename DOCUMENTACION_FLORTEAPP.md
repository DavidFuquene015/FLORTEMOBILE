# Documentación general — FlorteApp

**Nombre del sistema:** FlorteApp  
**Tipo:** Plataforma web y móvil de interacción social y colaboración académica  
**Contexto:** Aprendices, instructores y administración en entornos de formación (referencia institucional SENA, Colombia)

---

## 1. Objetivo general

Desarrollar una aplicación que facilite la **comunicación, el trabajo colaborativo y el intercambio de recursos** entre aprendices y instructores, centralizando perfiles, mensajería, comunidades de estudio, proyectos y biblioteca en un entorno seguro con **roles** y **moderación**.

---

## 2. Objetivos específicos

1. Gestionar **identidad digital** de usuarios (registro, sesión, perfil, recuperación de acceso).
2. Permitir **mensajería** en chats privados y grupales integrada con el backend y persistencia en base de datos.
3. Ofrecer **comunidades** con **canales** para organizar conversaciones por temas (similar a espacios de equipo).
4. Administrar **proyectos académicos** y participantes asociados.
5. Mantener una **biblioteca colaborativa** de enlaces y materiales clasificados.
6. Incorporar un **feed social** (publicaciones, comentarios, reacciones, historias) para visibilidad de actividades.
7. Implementar **amistades** y **notificaciones** para acercar el modelo a redes sociales educativas.
8. Dotar a los **administradores** de herramientas de **moderación** (usuarios, roles, suspensión).
9. Publicar la solución en **web** (SPA) y **móvil** (Expo/React Native) apoyadas en la misma API REST.

---

## 3. Alcance

### 3.1 Incluido

- Cliente web (React, TypeScript, Vite) con interfaz responsive y tema claro/oscuro.
- API REST (Node.js, Express, TypeScript) con autenticación JWT (acceso y refresco).
- Base de datos relacional MySQL con esquema para usuarios, chats, grupos, canales, proyectos, biblioteca, feed, notificaciones, amistades, etc.
- Aplicación móvil (Expo) con flujos principales alineados a la API.
- Carga de imágenes/avatares y medios asociados (integración con servicio CDN tipo Cloudinary según configuración).
- Documentación de API vía Swagger en entorno de servidor.
- Despliegue documentado: frontend estático (p. ej. Vercel) y backend + MySQL (p. ej. Railway).

### 3.2 Fuera de alcance (o pendiente de evolución)

- Mensajería en tiempo real tipo WebSockets en todos los clientes (la arquitectura está preparada para evolucionar; el envío actual es principalmente request/response).
- Suite completa de pruebas automatizadas (unitarias/e2e) como entregable obligatorio del proyecto base.
- Internacionalización multi-idioma en la interfaz.
- Aplicación de escritorio nativa.

---

## 4. Justificación

En la formación técnica y tecnológica, los aprendices requieren **canalizar la comunicación** fuera del aula, **compartir evidencias y recursos** y **coordinar proyectos** sin depender solo de grupos informales en aplicaciones genéricas. FlorteApp **unifica** estas necesidades en un producto alineado a la identidad institucional, con **trazabilidad** (roles, moderación, sesiones) y **separación de responsabilidades** entre cliente, servidor y datos. El uso de estándares (REST, JWT, MySQL) facilita el mantenimiento, la escalabilidad modesta para pilotos institucionales y la portabilidad a web y móvil.

---

## 5. Requerimientos funcionales

| ID | Requerimiento | Descripción breve |
|----|----------------|-------------------|
| RF-01 | Registro de usuario | El sistema debe permitir crear cuenta con datos válidos y rol por defecto acorde a la política del sistema. |
| RF-02 | Inicio y cierre de sesión | Autenticación con entrega de tokens; cierre invalida o abandona la sesión del cliente. |
| RF-03 | Refresco de token | Renovación del access token mediante refresh token sin obligar al usuario a iniciar sesión de nuevo en cada expiración corta. |
| RF-04 | Recuperación de contraseña | Flujo para solicitar recuperación y establecer nueva contraseña cuando aplique. |
| RF-05 | Perfil de usuario | Consulta y edición del perfil propio; visualización de perfil público de otros usuarios. |
| RF-06 | Avatar y portada | Carga y actualización de imagen de perfil y portada respetando límites del servidor. |
| RF-07 | Roles | Distinción de permisos entre aprendiz, instructor y administrador. |
| RF-08 | Moderación de usuarios | El administrador puede listar usuarios, cambiar rol y suspender/reactivar cuentas. |
| RF-09 | Lista de chats | El usuario autenticado ve los chats en los que participa. |
| RF-10 | Creación de chat | Creación de conversación directa o grupal con miembros válidos (identificadores de usuario consistentes con la API). |
| RF-11 | Mensajes | Envío, listado y eliminación de mensajes en un chat autorizado; soporte de adjuntos según validación del backend. |
| RF-12 | Comunidades / grupos | Creación y gestión de grupos de estudio y pertenencia de miembros. |
| RF-13 | Canales | Canales dentro de una comunidad para mensajes temáticos. |
| RF-14 | Proyectos | Creación de proyectos, estados y membresía de participantes. |
| RF-15 | Biblioteca | Alta, búsqueda y listado de recursos colaborativos (documentos, enlaces, etc.). |
| RF-16 | Feed | Publicaciones con texto y medios; reacciones, comentarios, guardado y reportes según reglas de negocio. |
| RF-17 | Historias (stories) | Publicación temporal de contenido visual consumible por la red de contactos/amigos según API. |
| RF-18 | Amistades | Envío y gestión de solicitudes de amistad; listado de amigos. |
| RF-19 | Notificaciones | Listado y marcado de notificaciones para el usuario. |
| RF-20 | Bloqueo de usuarios | Posibilidad de bloquear/desbloquear según endpoints de usuarios. |
| RF-21 | Tema visual | Alternancia entre modo claro y oscuro en la interfaz web. |
| RF-22 | Cliente móvil | Acceso a funciones principales (auth, feed, chats, comunidades, biblioteca, perfil) vía app Expo. |

---

## 6. Requerimientos no funcionales

| ID | Requerimiento | Descripción breve |
|----|----------------|-------------------|
| RNF-01 | Seguridad | Contraseñas almacenadas con hash; comunicación HTTPS en producción; cabeceras de seguridad (Helmet) en API. |
| RNF-02 | Autorización | Endpoints protegidos con JWT; operaciones sensibles restringidas por rol. |
| RNF-03 | Validación de entrada | Esquemas de validación (p. ej. Zod) en servidor para reducir datos inválidos e inyecciones lógicas. |
| RNF-04 | CORS | Configuración de orígenes permitidos para el cliente web. |
| RNF-05 | Rendimiento razonable | Uso de pool de conexiones a MySQL; paginación o límites donde aplique en API. |
| RNF-06 | Disponibilidad | Despliegue separado de frontend y backend; health check en API para monitoreo básico. |
| RNF-07 | Mantenibilidad | Código TypeScript en cliente y servidor; separación por capas (controladores, servicios, repositorios) en backend. |
| RNF-08 | Usabilidad | Interfaz responsive; feedback visual en formularios y acciones; accesibilidad básica en componentes clave. |
| RNF-09 | Portabilidad | Variables de entorno para URLs, secretos JWT y base de datos sin hardcodear credenciales en código. |
| RNF-10 | Escalabilidad modular | Posibilidad de añadir tiempo real (WebSockets) y almacenamiento externo sin rediseñar el núcleo REST. |

---

## 7. Módulos del sistema

### 7.1 Módulo de autenticación y sesión

- Registro, login, logout, refresh token, recuperación de contraseña.
- **Web:** páginas de login, registro, olvidé mi contraseña; `AuthContext` y almacenamiento de sesión.
- **API:** rutas bajo `/api/auth`, emisión y verificación JWT, sesiones de refresco en base de datos.
- **Móvil:** pantallas de login/registro/recuperación y cliente HTTP con token.

### 7.2 Módulo de perfil

- Perfil propio y público; actualización de datos, avatar y portada.
- **API:** `/api/profile` y subidas asociadas.
- **Web:** `ProfilePage`, `PublicProfilePage`.

### 7.3 Módulo de usuarios y relaciones

- Listado de usuarios (según permisos), bloqueos, amigos y solicitudes.
- **API:** `/api/users`, `/api/friends`.

### 7.4 Módulo de chats

- Chats directos y grupales; mensajes y adjuntos; eliminación de mensajes y chats.
- **API:** `/api/chats`.
- **Web:** `ChatsPage`.
- **Móvil:** pantallas de lista de chats y hilo de conversación.

### 7.5 Módulo de comunidades (grupos de estudio) y canales

- Grupos, miembros, canales de texto (y estructura para voz en modelo de datos donde exista).
- **API:** `/api/groups` y rutas relacionadas a canales según implementación.
- **Web:** `CommunitiesPage`, `ChannelSettingsPage`, `CommunitySettingsPage`.
- **Móvil:** navegación por comunidades, canales y chat de canal.

### 7.6 Módulo de proyectos

- Proyectos académicos, estados, miembros y roles en el proyecto.
- **API:** `/api/projects`.
- **Web:** `ProjectsPage`.
- **Móvil:** pantallas de proyectos.

### 7.7 Módulo de biblioteca

- Recursos colaborativos, tipos de recurso, etiquetas y búsqueda.
- **API:** `/api/library`.
- **Web:** `LibraryPage`.
- **Móvil:** `LibraryScreen`.

### 7.8 Módulo de feed social

- Publicaciones, adjuntos múltiples, reacciones, comentarios, compartir, guardar, reportes.
- **API:** `/api/feed`.
- **Web:** `HomePage` (dashboard con feed).

### 7.9 Módulo de historias (stories)

- Creación, listado, vistas y eliminación según reglas de negocio.
- **API:** `/api/stories`.

### 7.10 Módulo de notificaciones

- Generación y consulta de notificaciones para el usuario.
- **API:** `/api/notifications`.
- **Web:** campana de notificaciones en layout.
- **Móvil:** modal/contexto de notificaciones.

### 7.11 Módulo de administración / moderación

- Gestión de usuarios del sistema por administrador.
- **API:** `/api/admin`.
- **Web:** `AdminModerationPage` (solo rol admin).

### 7.12 Módulo de configuración y preferencias

- Ajustes de cuenta/interfaz en web (`SettingsPage`); tema claro/oscuro (`ThemeProvider` / `ThemeToggle`).

### 7.13 Módulo de presentación y utilidades (web)

- Layout principal (`DashboardLayout`), componentes UI reutilizables, cliente HTTP con interceptores (`apiClient`), utilidades de medios y almacenamiento local.
- **Opcional:** `UIPlaygroundPage` para pruebas de componentes.

### 7.14 Módulo de datos (persistencia)

- Esquema MySQL: usuarios, sesiones, chats, miembros, mensajes, grupos, canales, mensajes de canal, proyectos, biblioteca, feed, notificaciones, amistades, bloqueos, tokens de recuperación, entre otros definidos en `database/schema.sql` y extensiones usadas por el código servidor.

### 7.15 Módulo móvil (Expo)

- Navegación por pestañas y stacks; contexto de autenticación; API alineada a la misma base URL configurable.

---

## 8. Glosario breve

- **JWT:** JSON Web Token; credencial firmada para autenticación stateless.
- **SPA:** Single Page Application; aplicación web que carga una sola página y navega por rutas del lado del cliente.
- **API REST:** interfaz HTTP con recursos y verbos estándar (GET, POST, PUT, DELETE).
- **CDN:** red de distribución de contenidos para servir archivos estáticos o medios con baja latencia.

---

## 9. Nota para exportar a Microsoft Word

1. Abre este archivo en Word (**Archivo → Abrir**) o copia cada sección manualmente.
2. Aplica estilos de título (Título 1, Título 2) a los encabezados numerados.
3. Convierte las tablas de los apartados 5 y 6 en tabla de Word si Word no las importa automáticamente desde Markdown.

---

## Nota para mantenimiento del repositorio

Existe una copia del mismo archivo en `client/public/DOCUMENTACION_FLORTEAPP.md` para que el botón **Descargar .md** de la página web (`/documentacion`) funcione. Si editas este documento en la raíz, vuelve a copiar el archivo a `client/public/` para mantenerlos iguales.

---

*Documento generado para FlorteApp — fines académicos y de proyecto formativo. Ajustar fechas, autores y versión según la normativa del centro de formación.*
