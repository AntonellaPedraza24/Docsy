# Docsy — Diseño de base de datos

## Motor y persistencia

- SQLite con Entity Framework Core.
- Fechas almacenadas en UTC.
- Claves enteras autogeneradas para mantener simple el esquema y las rutas del MVP.
- Inicializar el esquema con `EnsureCreated` para el MVP; sembrar usuarios demo de forma idempotente. Adoptar migraciones EF Core cuando el esquema tenga cambios/versiones que deban aplicarse sobre bases existentes.
- El archivo de base de datos debe residir en una ruta local persistente configurable, no en una carpeta temporal.

## Entidades

### `Users`

| Columna | Tipo lógico | Restricciones |
|---|---|---|
| `Id` | `INTEGER` | PK, autoincremental |
| `Email` | `TEXT` | Requerido, único, normalizado a minúsculas |
| `DisplayName` | `TEXT` | Requerido, máximo 100 |

Usuarios demo iniciales: al menos tres cuentas con emails y nombres reconocibles para poder probar propietario, lector y editor. No se almacenan contraseñas.

### `Documents`

| Columna | Tipo lógico | Restricciones |
|---|---|---|
| `Id` | `INTEGER` | PK, autoincremental |
| `Title` | `TEXT` | Requerido, máximo 120 |
| `ContentJson` | `TEXT` | Requerido; JSON TipTap, máximo 1 MB |
| `OwnerId` | `INTEGER` | FK → `Users.Id`, requerido |
| `CreatedAt` | `TEXT` | Requerido, UTC |
| `UpdatedAt` | `TEXT` | Requerido, UTC |
| `Version` | `INTEGER` | Requerido, comienza en 1; aumenta en cada actualización exitosa |

Índices: `OwnerId`; índice compuesto opcional `(OwnerId, UpdatedAt)` para ordenar documentos recientes.

### `DocumentShares`

| Columna | Tipo lógico | Restricciones |
|---|---|---|
| `Id` | `INTEGER` | PK, autoincremental |
| `DocumentId` | `INTEGER` | FK → `Documents.Id`, requerido |
| `UserId` | `INTEGER` | FK → `Users.Id`, requerido |
| `Permission` | `TEXT` | Requerido; valores permitidos: `read`, `edit` |
| `CreatedAt` | `TEXT` | Requerido, UTC |

Restricción única `(DocumentId, UserId)` para permitir un único share por usuario/documento; una nueva operación de compartir actualiza su permiso. Índice en `UserId` para obtener los documentos compartidos. El propietario no se agrega a esta tabla.

## Relaciones y reglas de integridad

- `User 1 — N Document` mediante `Documents.OwnerId`.
- `Document 1 — N DocumentShare`.
- `User 1 — N DocumentShare`.
- Eliminar/actualizar shares se realiza desde el servicio, solo tras comprobar propiedad.
- No se expone eliminación de documentos en este MVP; no se necesita política de cascada para borrar documentos.
- La unicidad del email y del par documento/usuario se impone en SQLite además de validarse en el servicio.

## Esquema relacional resumido

```text
Users (Id PK, Email UNIQUE, DisplayName)
  ├── Documents (Id PK, OwnerId FK, Title, ContentJson, CreatedAt, UpdatedAt, Version)
  └── DocumentShares (Id PK, UserId FK, DocumentId FK, Permission, CreatedAt)
        UNIQUE (DocumentId, UserId)
```

## Consultas de autorización esperadas

- **Propietario:** `Document.OwnerId == currentUserId`.
- **Lector compartido:** existe share `(DocumentId, currentUserId)` con permiso `read` o `edit`.
- **Editor:** propietario o share con permiso `edit`.
- **Gestión de share / renombrado:** exclusivamente propietario.
- **Listado propio:** documentos cuyo `OwnerId` coincide con el usuario actual.
- **Listado compartido:** documentos unidos a `DocumentShares` del usuario actual, excluyendo documentos propios.

Estas reglas se aplican en el backend para cada lectura/escritura, no solo al cargar listas. Los documentos inaccesibles responden como no encontrados.

## Concurrencia y persistencia de contenido

`Version` se compara con el `expectedVersion` enviado por el cliente. Si no coincide, no se modifica ninguna columna y el API responde `409 Conflict`; si coincide, se guarda el contenido/título indicado, se incrementa `Version` y se actualiza `UpdatedAt`. La verificación y escritura se realizan dentro de una operación consistente del `DbContext`.

`ContentJson` guarda el JSON de TipTap como texto para conservar nodos, marcas y estructura. El backend valida que sea JSON válido y que no exceda el límite configurado. No se guarda HTML renderizado como fuente canónica.

## Consideraciones de datos demo

- Mantener IDs estables para usuarios sembrados si se usan en fixtures o documentación.
- Normalizar email antes de persistir y comparar.
- No borrar datos existentes al reiniciar el servidor.
- Para pruebas, usar una base temporal/configurada para tests y datos independientes de la base local.
