# Docsy — Diseño de API

## Convenciones

- Prefijo: `/api`.
- JSON en requests y responses, excepto la carga multipart de archivos.
- Cada solicitud salvo `GET /api/demo-users` envía `X-Demo-User-Id: <id>`. El API resuelve el usuario demo y valida permisos; el header no constituye autenticación.
- Fechas ISO 8601 UTC.
- Los errores usan `application/problem+json` (`ProblemDetails`), con `status`, `title`, `detail` y, cuando aplica, `errors`.
- Documento no existente o no accesible: `404`. Operación sin permiso: `403` cuando el documento es accesible pero la operación no está permitida. Usuario demo inválido/ausente: `401`.

## Tipos comunes

### Documento

```json
{
  "id": 42,
  "title": "Plan de producto",
  "content": { "type": "doc", "content": [] },
  "owner": { "id": 1, "displayName": "Ana Pérez", "email": "ana@docsy.demo" },
  "permission": "owner",
  "updatedAt": "2026-12-15T17:00:00Z",
  "version": 3
}
```

`permission` vale `owner`, `read` o `edit`. La lista puede omitir `content` para evitar cargar el JSON completo en tarjetas.

### Error de validación / conflicto

```json
{
  "type": "about:blank",
  "title": "Conflicto de versión",
  "status": 409,
  "detail": "El documento cambió desde que lo abriste. Recargá la versión actual antes de guardar.",
  "currentVersion": 4
}
```

## Endpoints

### Estado del servicio

#### `GET /health`

Endpoint público de healthcheck para Railway y Docker. Responde `200` cuando la API está iniciada; el esquema y los datos iniciales SQLite se preparan antes de que el servidor comience a aceptar solicitudes.

### Usuarios demo

#### `GET /api/demo-users`

Lista las cuentas disponibles en el selector. No requiere header.

**200**

```json
[
  { "id": 1, "displayName": "Ana Pérez", "email": "ana@docsy.demo" },
  { "id": 2, "displayName": "Bruno Díaz", "email": "bruno@docsy.demo" }
]
```

### Documentos

#### `GET /api/documents?view=owned|shared&search=<texto>`

Lista documentos propios o compartidos con el usuario actual, ordenados por `updatedAt` descendente. `view` es requerido; `search` es opcional y busca por título sin distinguir mayúsculas/minúsculas.

**200** — array de documentos sin `content`, con `owner`, `permission`, `updatedAt` y `version`.

El Dashboard carga `owned` y `shared` por separado; puede construir la sección de recientes combinando ambas listas y ordenándolas por `updatedAt`, sin agregar un endpoint específico.

#### `POST /api/documents`

Crea un documento propio. El contenido omitido se inicializa con un documento TipTap vacío.

**Request**

```json
{
  "title": "Documento sin título",
  "content": { "type": "doc", "content": [{ "type": "paragraph" }] }
}
```

**201** — documento creado completo con `Location: /api/documents/{id}` y `version: 1`.

#### `GET /api/documents/{id}`

Devuelve el documento si el usuario es propietario, lector o editor compartido.

**200** — documento completo según el tipo común.

#### `PUT /api/documents/{id}`

Actualiza título y/o contenido. Propietarios pueden renombrar y editar; usuarios `edit` solo actualizan contenido. Un lector recibe `403`. `expectedVersion` es obligatorio.

**Request**

```json
{
  "title": "Plan actualizado",
  "content": { "type": "doc", "content": [{ "type": "paragraph" }] },
  "expectedVersion": 3
}
```

El cliente puede omitir `title` si solo actualiza contenido. **200** devuelve el documento actualizado con versión incrementada. **409** si la versión no coincide, sin guardar cambios.

#### `POST /api/documents/import`

Valida y lee un archivo, sin crear todavía un documento. `multipart/form-data` con campo `file`; extensiones aceptadas `.txt`, `.md` y `.markdown`, máximo 1 MB. El cliente convierte el texto recibido a JSON TipTap y recién entonces llama a `POST /api/documents`, evitando crear documentos vacíos si falla la conversión.

**200**

```json
{
  "fileName": "notas.md",
  "suggestedTitle": "notas",
  "sourceText": "# Notas\nContenido..."
}
```

El cliente convierte `sourceText` (Markdown sanitizado con una allowlist de etiquetas; TXT como párrafos) y crea el documento con el contenido ya convertido. Errores: `400` archivo vacío o texto UTF-8 inválido; `413` supera el límite; `415` extensión no admitida. No confiar en el MIME enviado por el cliente.

### Compartir

#### `GET /api/documents/{id}/shares`

Solo propietario. Lista destinatarios y sus permisos.

**200**

```json
[
  {
    "user": { "id": 2, "displayName": "Bruno Díaz", "email": "bruno@docsy.demo" },
    "permission": "read",
    "createdAt": "2026-12-15T17:00:00Z"
  }
]
```

#### `PUT /api/documents/{id}/shares`

Crea o actualiza el permiso de un usuario demo identificado por email. Solo propietario. Si ya hay share para ese documento/usuario, se actualiza; de lo contrario se crea. No permite compartir con el propietario.

**Request**

```json
{ "email": "bruno@docsy.demo", "permission": "edit" }
```

**200** devuelve el share vigente. `404` si el email no corresponde a un usuario demo; `400` para email/formato/permiso inválido.

#### `DELETE /api/documents/{id}/shares/{userId}`

Revoca el acceso; solo propietario.

**204** sin body.

## Validación de requests

- Título: requerido si se envía, trim, 1–120 caracteres.
- Contenido: JSON válido, objeto raíz con `type: "doc"`, máximo 1 MB y profundidad máxima 32. El backend no valida recursivamente nodos/marcas contra el esquema TipTap.
- Importación: un archivo por request, solo TXT/Markdown, máximo 1 MB y texto UTF-8 legible.
- Share: email sintácticamente válido de usuario demo existente; permiso exactamente `read` o `edit`.
- IDs de ruta: enteros positivos.
- `expectedVersion`: entero positivo obligatorio en actualización.

## Códigos de estado principales

| Código | Uso |
|---|---|
| `200` | Lectura/actualización/share exitosos |
| `201` | Documento creado |
| `204` | Share revocado |
| `400` | Request o validación inválida |
| `401` | Falta identidad demo válida |
| `403` | Usuario autenticado como demo, pero sin permiso para esa operación |
| `404` | Documento inexistente/inaccesible o usuario destinatario desconocido |
| `409` | Conflicto de versión |
| `413` | Archivo o contenido excede tamaño permitido |
| `415` | Tipo de archivo no permitido |
| `500` | Error inesperado, sin detalles internos |
