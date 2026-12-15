# Docsy — Arquitectura del MVP

## Objetivo y alcance

Docsy es una aplicación web para crear, editar, importar y compartir documentos. El diseño prioriza un MVP implementable en cuatro horas, con persistencia real y permisos aplicados por el backend. No incluye autenticación real, colaboración simultánea en tiempo real, historial de versiones ni eliminación de documentos.

## Decisiones arquitectónicas

- **Monolito modular:** un frontend React/Vite y una ASP.NET Core Web API. No se agregan microservicios ni colas.
- **Backend por responsabilidades:** Controllers para HTTP, Services para reglas de negocio, Entities/DTOs para persistencia y contratos, y `DbContext` para EF Core. No se introduce una capa Repository: EF Core ya ofrece la abstracción necesaria para este alcance.
- **Persistencia:** SQLite local mediante EF Core. Para el MVP, `EnsureCreated` crea el esquema al inicio y se precargan los usuarios demo. La base y el archivo SQLite quedan locales al backend; sumar migraciones al evolucionar el esquema.
- **Editor:** TipTap representa el documento como JSON estructurado. El servidor persiste ese JSON sin convertirlo a texto plano. El editor limita las herramientas disponibles a las extensiones requeridas; el backend comprueba JSON, raíz `type: "doc"`, profundidad y tamaño, pero **no valida recursivamente el esquema ni la lista de nodos/marcas**.
- **Identidad demo:** el cliente selecciona un usuario precargado y envía su ID en `X-Demo-User-Id`. El backend lo resuelve en cada solicitud y comprueba permisos sobre cada documento. Esto mantiene una identidad coherente durante la sesión, pero el header **no autentica**: cualquier usuario con acceso a la API puede suplantar otro ID. Es exclusivamente para demo y no es una frontera de seguridad de producción.
- **Permisos:** propietario con control total; usuarios compartidos con permiso `read` o `edit`. El backend decide acceso y capacidades; la UI solo refleja esas decisiones.
- **Concurrencia:** cada documento tiene `version`. El cliente envía `expectedVersion` al guardar y el backend rechaza una versión desactualizada con `409 Conflict`, evitando sobrescrituras silenciosas.
- **Guardado automático:** debounce de aproximadamente 800 ms en el frontend. Mostrar estados `Guardando`, `Guardado` y `Error`. No hay vaciado explícito del debounce al abandonar el editor; salir inmediatamente después de editar puede perder el último cambio pendiente.
- **Errores HTTP:** middleware global que transforma excepciones de dominio y validación en respuestas `ProblemDetails` consistentes. No devolver detalles internos de excepciones.
- **Importación:** API recibe TXT/Markdown y valida extensión, longitud y tamaño; el cliente convierte Markdown con `marked`, lo sanitiza con `DOMPurify` usando una lista de etiquetas permitidas y TipTap lo interpreta. TXT se escapa como texto y se convierte en párrafos. El contenido importado se guarda como documento editable.
- **Testing:** pruebas unitarias xUnit para reglas de permisos, validaciones y conflictos de versión. Mantener el proyecto de pruebas pequeño y enfocado.
- **Despliegue:** Docker Compose local con frontend estático en Nginx, API publicada en el host y URL de API configurada en el build del frontend; SQLite usa un volumen persistente. En Railway se usan servicios separados, configuración de CORS por origen, puertos asignados en runtime y volumen del backend montado en `/data`. El healthcheck público `/health` confirma que la API está disponible luego de inicializar SQLite. Mantener una sola instancia de API porque SQLite es un archivo compartido.

## Componentes y responsabilidades

### Backend

- **Controllers:** `DemoUsersController`, `DocumentsController`, `DocumentSharesController`; validan el contrato HTTP, leen la identidad resuelta y delegan al service.
- **Services:** `DocumentService` centraliza acceso, CRUD, importación, compartición y actualización con control de versión. Evitar duplicar reglas entre endpoints.
- **Data:** `DocsyDbContext`, configuración de relaciones/índices y datos demo iniciales. `EnsureCreated` crea el esquema al inicio; no hay migraciones.
- **Middleware:** resuelve `X-Demo-User-Id` y mapea las excepciones del servicio a `ProblemDetails`; la identidad demo faltante/inválida responde `401` con un objeto `ProblemDetails`. Las rutas de listado de usuarios demo y `GET /health` son públicas; el resto requiere un ID demo válido.
- **DTOs:** contratos explícitos; no exponer entidades EF directamente.
- **Entities:** `User`, `Document`, `DocumentShare`.

### Frontend

- **Pages:** Dashboard y Editor. El Dashboard separa propios y compartidos; la sección de recientes se deriva de las listas cargadas y se ordena por última modificación.
- **Components:** sidebar, selector demo, tarjetas/listas de documentos, diálogo para compartir, estado de guardado y controles de formato.
- **Services:** cliente Axios con URL base y header de identidad, más funciones tipadas para los endpoints.
- **Hooks:** lectura/selección de usuario demo; carga de documentos; autosave con debounce y control de versión.
- **Editor:** componente TipTap y toolbar con negrita, cursiva, subrayado, encabezados, listas ordenadas y con viñetas.
- **Types:** modelos de documentos, usuarios, shares, requests y errores.
- **Routing:** React Router para `/` (dashboard) y `/documents/:id` (editor).

## Flujos principales

1. **Inicio:** cargar usuarios demo; restaurar el usuario seleccionado de `localStorage` (si sigue existiendo) o seleccionar el primero; cargar documentos propios y compartidos.
2. **Crear/editar:** crear un documento en el servidor antes de navegar al editor; cargar JSON y versión; guardar cambios con debounce y `expectedVersion`. No se guarda al salir si el debounce todavía no se disparó.
3. **Conflicto:** ante `409`, conservar el borrador local y ofrecer recargar la versión del servidor o copiar el contenido local antes de descartar. No reintentar automáticamente con la nueva versión, porque eso anularía la protección.
4. **Compartir:** buscar por email entre usuarios demo existentes; el backend verifica propietario, usuario destinatario y rol antes de crear/actualizar el share.
5. **Importar:** seleccionar TXT/Markdown; backend valida archivo y devuelve contenido de texto y metadatos; cliente crea un documento y establece contenido TipTap. Si la conversión falla, comunicar el error y no crear un documento vacío silenciosamente.

## Validación, seguridad y errores

- Validar título no vacío y longitud máxima (120 caracteres), JSON de contenido válido y tamaño máximo de contenido (1 MB).
- Limitar la importación a TXT y Markdown, con máximo de 1 MB; validar extensión, contenido legible como UTF-8 y nombre de archivo sin usarlo como ruta.
- Para todas las operaciones sobre documentos: comprobar existencia y, después, propietario o share vigente con el permiso requerido. Devolver `404` para documentos inaccesibles, para no revelar su existencia.
- Solo propietarios pueden renombrar o gestionar shares. Lectores no pueden modificar contenido; editores compartidos pueden editar contenido pero no administrar permisos.
- No renderizar HTML arbitrario durante la importación: el cliente sanitiza el HTML convertido con una lista de etiquetas permitidas. El backend no hace validación recursiva de nodos o marcas en JSON; usuarios que envían requests directos pueden persistir estructuras que la UI no produce.
- La UI puede ocultar acciones no permitidas, pero esto no reemplaza las comprobaciones del backend.
- Sin autenticación real, la aplicación no debe exponerse a Internet ni manejar datos sensibles. Para producción, reemplazar el header demo por autenticación y autorización robustas antes de desplegar.

## Riesgos, simplificaciones y decisiones pendientes

| Riesgo / decisión | Tratamiento para el MVP |
|---|---|
| Identidad demo suplantable | Aceptable solo para evaluación local; documentar que no es seguridad de producción. |
| Conversión Markdown y HTML no confiable | Sanitizar la salida Markdown con DOMPurify y una allowlist de etiquetas; no confiar en HTML del archivo importado. |
| Conflictos durante autosave | Control optimista por `version`; mostrar conflicto sin sobrescritura automática. |
| Salida inmediata mientras hay debounce pendiente | No hay flush al salir; esperar a `Guardado` antes de navegar para evitar perder el último cambio. |
| JSON TipTap enviado directamente a la API | Se valida raíz JSON, profundidad y tamaño, no el esquema completo de nodos/marcas; limitar a demo y endurecer la validación antes de datos no confiables. |
| Colaboración simultánea | No hay edición en tiempo real; los cambios concurrentes se detectan al guardar. |
| Correo de destinatario desconocido | Solo se puede compartir con usuarios demo precargados; no hay invitaciones ni alta de usuarios. |
| Reinicio / ubicación de SQLite | Definir ruta local estable y mantener la base fuera de directorios temporales. |
| Tiempo de implementación | No incluir borrado, comentarios, historial, presencia, búsqueda avanzada ni despliegue cloud. |

**Decisiones para confirmar antes de una versión posterior:** autenticación real, despliegue objetivo, retención/backup de SQLite y soporte de invitaciones a usuarios que todavía no existen. Ninguna bloquea el MVP local.
