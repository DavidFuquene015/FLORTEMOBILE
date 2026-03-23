import { useCallback } from 'react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Printer, FileDown } from 'lucide-react';

const toc = [
  { id: 'objetivo-general', label: 'Objetivo general' },
  { id: 'objetivos-especificos', label: 'Objetivos específicos' },
  { id: 'alcance', label: 'Alcance' },
  { id: 'justificacion', label: 'Justificación' },
  { id: 'rf', label: 'Requerimientos funcionales' },
  { id: 'rnf', label: 'Requerimientos no funcionales' },
  { id: 'modulos', label: 'Módulos del sistema' },
  { id: 'word', label: 'Exportar a Word' }
];

const objetivosEspecificos = [
  'Gestionar identidad digital de usuarios (registro, sesión, perfil, recuperación de acceso).',
  'Permitir mensajería en chats privados y grupales con persistencia en base de datos.',
  'Ofrecer comunidades con canales para organizar conversaciones por temas.',
  'Administrar proyectos académicos y participantes asociados.',
  'Mantener una biblioteca colaborativa de enlaces y materiales clasificados.',
  'Incorporar un feed social (publicaciones, comentarios, reacciones, historias).',
  'Implementar amistades y notificaciones.',
  'Dotar a administradores de herramientas de moderación (usuarios, roles, suspensión).',
  'Publicar la solución en web (SPA) y móvil (Expo) con la misma API REST.'
];

const alcanceIncluye = [
  'Cliente web (React, TypeScript, Vite) responsive y tema claro/oscuro.',
  'API REST (Node.js, Express, TypeScript) con JWT (acceso y refresco).',
  'Base MySQL con esquema para usuarios, chats, grupos, canales, proyectos, biblioteca, feed, notificaciones, amistades, etc.',
  'App móvil (Expo) alineada a la API.',
  'Carga de avatares/medios vía servicio CDN (p. ej. Cloudinary) según configuración.',
  'Documentación OpenAPI/Swagger en el servidor.',
  'Guías de despliegue (frontend estático y backend + MySQL).'
];

const alcanceExcluye = [
  'Mensajería en tiempo real unificada (WebSockets) en todos los clientes.',
  'Suite completa de pruebas automatizadas como entregable base.',
  'Internacionalización multi-idioma.',
  'Aplicación de escritorio nativa.'
];

const requerimientosFuncionales: { id: string; nombre: string; desc: string }[] = [
  { id: 'RF-01', nombre: 'Registro de usuario', desc: 'Crear cuenta con datos válidos y rol por defecto según política.' },
  { id: 'RF-02', nombre: 'Inicio y cierre de sesión', desc: 'Autenticación con tokens; cierre de sesión en cliente.' },
  { id: 'RF-03', nombre: 'Refresco de token', desc: 'Renovar access token con refresh sin nuevo login constante.' },
  { id: 'RF-04', nombre: 'Recuperación de contraseña', desc: 'Flujo de recuperación y nueva contraseña cuando aplique.' },
  { id: 'RF-05', nombre: 'Perfil de usuario', desc: 'Consulta/edición propia y perfil público de otros usuarios.' },
  { id: 'RF-06', nombre: 'Avatar y portada', desc: 'Carga y actualización de imágenes respetando límites del servidor.' },
  { id: 'RF-07', nombre: 'Roles', desc: 'Permisos diferenciados: aprendiz, instructor, administrador.' },
  { id: 'RF-08', nombre: 'Moderación de usuarios', desc: 'Admin: listar, cambiar rol, suspender/reactivar cuentas.' },
  { id: 'RF-09', nombre: 'Lista de chats', desc: 'Usuario ve los chats en los que participa.' },
  { id: 'RF-10', nombre: 'Creación de chat', desc: 'Chat directo o grupal con miembros válidos (UUID / API).' },
  { id: 'RF-11', nombre: 'Mensajes', desc: 'Enviar, listar y eliminar mensajes autorizados; adjuntos según validación.' },
  { id: 'RF-12', nombre: 'Comunidades / grupos', desc: 'Grupos de estudio y membresía.' },
  { id: 'RF-13', nombre: 'Canales', desc: 'Canales dentro de comunidad para mensajes temáticos.' },
  { id: 'RF-14', nombre: 'Proyectos', desc: 'Proyectos, estados y miembros.' },
  { id: 'RF-15', nombre: 'Biblioteca', desc: 'Alta, búsqueda y listado de recursos colaborativos.' },
  { id: 'RF-16', nombre: 'Feed', desc: 'Publicaciones, reacciones, comentarios, guardar, reportar.' },
  { id: 'RF-17', nombre: 'Historias', desc: 'Stories según reglas de la API.' },
  { id: 'RF-18', nombre: 'Amistades', desc: 'Solicitudes y listado de amigos.' },
  { id: 'RF-19', nombre: 'Notificaciones', desc: 'Listado y estado de lectura.' },
  { id: 'RF-20', nombre: 'Bloqueo de usuarios', desc: 'Bloquear/desbloquear según API.' },
  { id: 'RF-21', nombre: 'Tema visual', desc: 'Modo claro y oscuro en web.' },
  { id: 'RF-22', nombre: 'Cliente móvil', desc: 'Auth, feed, chats, comunidades, biblioteca, perfil en Expo.' }
];

const requerimientosNoFuncionales: { id: string; nombre: string; desc: string }[] = [
  { id: 'RNF-01', nombre: 'Seguridad', desc: 'Hash de contraseñas; HTTPS en producción; Helmet en API.' },
  { id: 'RNF-02', nombre: 'Autorización', desc: 'JWT en endpoints; restricción por rol en operaciones sensibles.' },
  { id: 'RNF-03', nombre: 'Validación de entrada', desc: 'Esquemas (Zod) en servidor.' },
  { id: 'RNF-04', nombre: 'CORS', desc: 'Orígenes permitidos para el cliente web.' },
  { id: 'RNF-05', nombre: 'Rendimiento', desc: 'Pool MySQL; límites/paginación donde aplique.' },
  { id: 'RNF-06', nombre: 'Disponibilidad', desc: 'Despliegue separado; health check en API.' },
  { id: 'RNF-07', nombre: 'Mantenibilidad', desc: 'TypeScript; capas en backend (controlador, servicio, repositorio).' },
  { id: 'RNF-08', nombre: 'Usabilidad', desc: 'Responsive; feedback en acciones; accesibilidad básica.' },
  { id: 'RNF-09', nombre: 'Portabilidad', desc: 'Variables de entorno para secretos y URLs.' },
  { id: 'RNF-10', nombre: 'Escalabilidad modular', desc: 'Extensible a tiempo real y almacenamiento externo.' }
];

const modulos: { titulo: string; puntos: string[] }[] = [
  {
    titulo: 'Autenticación y sesión',
    puntos: [
      'Web: login, registro, recuperación; AuthContext.',
      'API: /api/auth, JWT y sesiones de refresco.',
      'Móvil: pantallas de auth y cliente con token.'
    ]
  },
  {
    titulo: 'Perfil',
    puntos: ['API: /api/profile.', 'Web: perfil propio y público; avatar y portada.']
  },
  {
    titulo: 'Usuarios y relaciones',
    puntos: ['API: /api/users, /api/friends; bloqueos y amistades.']
  },
  {
    titulo: 'Chats',
    puntos: ['API: /api/chats.', 'Web: ChatsPage.', 'Móvil: lista e hilo de conversación.']
  },
  {
    titulo: 'Comunidades y canales',
    puntos: ['Grupos de estudio, miembros, canales.', 'Web: Comunidades y ajustes de canal/comunidad.', 'Móvil: stacks de comunidades.']
  },
  {
    titulo: 'Proyectos',
    puntos: ['API: /api/projects.', 'Web y móvil: gestión de proyectos.']
  },
  {
    titulo: 'Biblioteca',
    puntos: ['API: /api/library.', 'Web: LibraryPage.', 'Móvil: LibraryScreen.']
  },
  {
    titulo: 'Feed social',
    puntos: ['API: /api/feed.', 'Web: inicio / dashboard con publicaciones.']
  },
  {
    titulo: 'Historias (stories)',
    puntos: ['API: /api/stories.']
  },
  {
    titulo: 'Notificaciones',
    puntos: ['API: /api/notifications.', 'Web: campana en cabecera.', 'Móvil: modal/contexto.']
  },
  {
    titulo: 'Administración / moderación',
    puntos: ['API: /api/admin.', 'Web: Moderación (solo administrador).']
  },
  {
    titulo: 'Configuración',
    puntos: ['Ajustes de usuario; tema claro/oscuro.']
  },
  {
    titulo: 'Persistencia',
    puntos: ['MySQL: esquema en database/schema.sql y tablas usadas por el servidor.']
  },
  {
    titulo: 'Cliente móvil (Expo)',
    puntos: ['Navegación por tabs/stacks; misma API configurable por entorno.']
  }
];

export const DocumentationPage = () => {
  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  return (
    <DashboardLayout
      title="Documentación del sistema"
      subtitle="FlorteApp — referencia para informe o Word"
      contentClassName="h-full"
    >
      <div className="documentation-print mx-auto w-full max-w-4xl px-3 pb-16 pt-2 sm:px-4 md:px-6">
        <style>{`
          @media print {
            .documentation-print .no-print { display: none !important; }
            .documentation-print { max-width: 100% !important; padding: 0 !important; }
            .documentation-print .doc-card { break-inside: avoid; box-shadow: none !important; border: 1px solid #ccc !important; }
          }
        `}</style>

        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--color-muted)]">
            Mismo contenido que el archivo <code className="rounded bg-white/40 px-1.5 py-0.5 text-xs dark:bg-white/10">DOCUMENTACION_FLORTEAPP.md</code> en la raíz del proyecto.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost" size="sm" leftIcon={<Printer className="h-4 w-4" />} onClick={handlePrint}>
              Imprimir / PDF
            </Button>
            <a
              href="/DOCUMENTACION_FLORTEAPP.md"
              download
              className="inline-flex items-center gap-2 rounded-2xl border border-[var(--color-border-soft)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] transition hover:border-sena-green/50 hover:text-sena-green"
            >
              <FileDown className="h-4 w-4" />
              Descargar .md
            </a>
          </div>
        </div>

        <nav
          className="no-print mb-8 rounded-2xl border border-[var(--color-border-soft)]/60 bg-[var(--color-surface)]/80 p-4"
          aria-label="Índice de documentación"
        >
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">Índice</p>
          <ul className="flex flex-wrap gap-2">
            {toc.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className="inline-block rounded-full border border-[var(--color-border-soft)]/80 px-3 py-1 text-xs font-medium text-[var(--color-text)] transition hover:border-sena-green hover:text-sena-green"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-6">
          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="objetivo-general" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              1. Objetivo general
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-text)] sm:text-base">
              Desarrollar una aplicación que facilite la <strong>comunicación, el trabajo colaborativo y el intercambio de recursos</strong>{' '}
              entre aprendices e instructores, centralizando perfiles, mensajería, comunidades de estudio, proyectos y biblioteca en un entorno
              seguro con <strong>roles</strong> y <strong>moderación</strong>, en el marco de la formación técnica (referencia institucional SENA,
              Colombia).
            </p>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="objetivos-especificos" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              2. Objetivos específicos
            </h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[var(--color-text)] sm:text-base">
              {objetivosEspecificos.map((text, i) => (
                <li key={i}>{text}</li>
              ))}
            </ol>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="alcance" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              3. Alcance
            </h2>
            <h3 className="mt-4 text-sm font-semibold text-sena-green sm:text-base">3.1 Incluido</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--color-text)] sm:text-base">
              {alcanceIncluye.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
            <h3 className="mt-6 text-sm font-semibold text-sena-green sm:text-base">3.2 Fuera de alcance o evolución futura</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--color-text)] sm:text-base">
              {alcanceExcluye.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="justificacion" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              4. Justificación
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-text)] sm:text-base">
              En la formación técnica y tecnológica, los aprendices necesitan canalizar la comunicación fuera del aula, compartir evidencias y
              recursos y coordinar proyectos sin depender solo de grupos informales en aplicaciones genéricas. FlorteApp unifica estas necesidades
              en un producto alineado a la identidad institucional, con trazabilidad (roles, moderación, sesiones) y separación clara entre
              cliente, servidor y datos. El uso de estándares (REST, JWT, MySQL) favorece el mantenimiento y la portabilidad a web y móvil.
            </p>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="rf" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              5. Requerimientos funcionales
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--color-border-soft)]/40">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-soft)]/60 bg-[var(--color-surface)]/90">
                    <th className="p-3 font-semibold text-[var(--color-text)]">ID</th>
                    <th className="p-3 font-semibold text-[var(--color-text)]">Requerimiento</th>
                    <th className="p-3 font-semibold text-[var(--color-text)]">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {requerimientosFuncionales.map((row) => (
                    <tr key={row.id} className="border-b border-[var(--color-border-soft)]/30">
                      <td className="whitespace-nowrap p-3 font-mono text-sena-green">{row.id}</td>
                      <td className="p-3 font-medium text-[var(--color-text)]">{row.nombre}</td>
                      <td className="p-3 text-[var(--color-muted)]">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="rnf" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              6. Requerimientos no funcionales
            </h2>
            <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--color-border-soft)]/40">
              <table className="w-full min-w-[600px] border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border-soft)]/60 bg-[var(--color-surface)]/90">
                    <th className="p-3 font-semibold text-[var(--color-text)]">ID</th>
                    <th className="p-3 font-semibold text-[var(--color-text)]">Requerimiento</th>
                    <th className="p-3 font-semibold text-[var(--color-text)]">Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {requerimientosNoFuncionales.map((row) => (
                    <tr key={row.id} className="border-b border-[var(--color-border-soft)]/30">
                      <td className="whitespace-nowrap p-3 font-mono text-sena-green">{row.id}</td>
                      <td className="p-3 font-medium text-[var(--color-text)]">{row.nombre}</td>
                      <td className="p-3 text-[var(--color-muted)]">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="modulos" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              7. Módulos del sistema
            </h2>
            <div className="mt-4 space-y-6">
              {modulos.map((m) => (
                <div key={m.titulo}>
                  <h3 className="text-base font-semibold text-sena-green">{m.titulo}</h3>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--color-text)]">
                    {m.puntos.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Card>

          <Card className="doc-card glass-liquid border border-[var(--color-border-soft)]/60 p-5 sm:p-6">
            <h2 id="word" className="scroll-mt-24 text-lg font-bold text-[var(--color-text)] sm:text-xl">
              8. Pasar a Microsoft Word
            </h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-[var(--color-text)] sm:text-base">
              <li>
                Abre en Word el archivo <strong>DOCUMENTACION_FLORTEAPP.md</strong> desde la carpeta raíz del proyecto (Archivo → Abrir → tipo
                “Todos los archivos”).
              </li>
              <li>Aplica estilos de título (Título 1, Título 2) a cada sección numerada si Word no los detecta.</li>
              <li>
                Convierte las tablas de requerimientos en tabla de Word si hace falta; desde esta página también puedes usar <strong>Imprimir / PDF</strong> y
                luego importar o adjuntar el PDF al informe.
              </li>
            </ol>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};
