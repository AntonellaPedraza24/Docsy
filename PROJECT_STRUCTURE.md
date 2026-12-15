# Docsy — Estructura del proyecto

La estructura propuesta mantiene una solución backend y una aplicación frontend separadas, pero dentro del mismo repositorio para facilitar ejecución y entrega.

```text
Docsy/
├── .dockerignore
├── ARCHITECTURE.md
├── DATABASE.md
├── API_DESIGN.md
├── IMPLEMENTATION_PLAN.md
├── PROJECT_STRUCTURE.md
├── Dockerfile
├── docker-compose.yml
├── Docsy.sln
├── deploy/
│   └── nginx.conf.template
├── backend/
│   ├── Docsy.Api/
│   │   ├── Controllers/
│   │   │   ├── DemoUsersController.cs
│   │   │   ├── DocumentsController.cs
│   │   │   └── DocumentSharesController.cs
│   │   ├── Data/
│   │   │   ├── DocsyDbContext.cs
│   │   │   └── SeedData.cs
│   │   ├── DTOs/
│   │   │   ├── DemoUserDto.cs
│   │   │   ├── DocumentDto.cs
│   │   │   ├── CreateDocumentRequest.cs
│   │   │   ├── UpdateDocumentRequest.cs
│   │   │   ├── ShareDocumentRequest.cs
│   │   │   └── DocumentShareDto.cs
│   │   ├── Entities/
│   │   │   ├── User.cs
│   │   │   ├── Document.cs
│   │   │   └── DocumentShare.cs
│   │   ├── Middleware/
│   │   │   ├── DemoUserMiddleware.cs
│   │   │   └── ProblemDetailsMiddleware.cs
│   │   ├── Services/
│   │   │   ├── IDocumentService.cs
│   │   │   └── DocumentService.cs
│   │   ├── Program.cs
│   │   ├── appsettings.json
│   │   └── Docsy.Api.csproj
│   └── Docsy.Tests/
│       ├── DocumentServiceTests.cs
│       └── Docsy.Tests.csproj
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── App.tsx
    │   │   └── router.tsx
    │   ├── pages/
    │   │   ├── DashboardPage.tsx
    │   │   └── EditorPage.tsx
    │   ├── components/
    │   │   ├── AppSidebar.tsx
    │   │   ├── DemoUserSelector.tsx
    │   │   ├── DocumentCard.tsx
    │   │   ├── ShareDialog.tsx
    │   │   └── SaveStatus.tsx
    │   ├── editor/
    │   │   ├── RichTextEditor.tsx
    │   │   └── EditorToolbar.tsx
    │   ├── hooks/
    │   │   ├── useDemoUser.ts
    │   │   ├── useDocuments.ts
    │   │   └── useDocumentAutosave.ts
    │   ├── services/
    │   │   ├── apiClient.ts
    │   │   ├── documentsApi.ts
    │   │   └── demoUsersApi.ts
    │   ├── types/
    │   │   ├── document.ts
    │   │   ├── user.ts
    │   │   └── api.ts
    │   ├── styles/
    │   │   └── index.css
    │   └── main.tsx
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── tsconfig.json
    └── vite.config.ts
```

## Notas de organización

- `DocumentService` concentra reglas de acceso, edición, versión e intercambio; evitar repositorios genéricos hasta que exista una necesidad concreta.
- Los controllers convierten HTTP a llamadas del servicio y no implementan reglas de permisos.
- `DemoUserMiddleware` resuelve el header de identidad y hace disponible el usuario actual al backend; la ruta pública de usuarios demo se excluye explícitamente.
- El middleware de errores devuelve `ProblemDetails`; los errores esperados se representan con excepciones/tipos de dominio acotados, no con respuestas 200.
- El hook de autosave es dueño del debounce, versión vigente, estado visible y manejo de 409; no duplicar temporizadores en la página.
- `apiClient.ts` obtiene el usuario demo actual desde el estado de sesión/almacenamiento local y adjunta el header en cada request; si aún no hay usuario seleccionado, el cliente debe esperar a resolverlo.
- Las extensiones de TipTap se configuran en `RichTextEditor.tsx`; mantener la lista de formatos acotada a los requisitos.
- No crear capas o proyectos separados de Domain/Application/Infrastructure para este MVP: los directorios por responsabilidad dentro de la API son suficientes y reducen el costo inicial.
