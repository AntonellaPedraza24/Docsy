# Docsy — Flujo de trabajo AI-native

## Enfoque aplicado

Se trabajó en incrementos verticales y verificables, usando los documentos de arquitectura como contrato entre backend, frontend y persistencia:

1. Se generaron los esqueletos .NET y Vite con `dotnet new` y `npm create vite`.
2. Se implementaron modelo SQLite, contratos y servicio de documentos con autorización del lado del servidor.
3. Se conectaron las rutas del dashboard, el editor TipTap y los endpoints mediante Axios.
4. Se validó cada flujo con compilaciones y pruebas enfocadas; los fallos detectados se corrigieron antes de continuar.
5. Se hizo un recorrido de interfaz con Playwright para persistencia, importación y compartir permisos.

## Herramientas utilizadas y qué aceleraron

- **Copilot SDK en VS Code:** asistencia para transformar los requisitos y documentos de diseño en cambios de backend, frontend, pruebas y documentación. Se revisó e iteró sobre el código generado; no se asumió que la primera versión fuera correcta.
- **CLI .NET y npm/Vite:** scaffolding, restauración, instalación, test, build, lint y publish.
- **Playwright del navegador integrado:** recorrido de importación Markdown, edición/autosave, recarga y acceso compartido. Se guardó video/captura como evidencia.
- **PowerShell:** smoke test HTTP de listado, creación, lectura, share y rechazo de escritura de un lector.

La asistencia aceleró principalmente el boilerplate y la integración inicial, la redacción de contratos/estilos y la creación de pruebas. Los resultados se comprobaron con comandos y comportamiento real:

- Dos pruebas xUnit contra SQLite en memoria comprueban que un lector no puede editar, que un editor sí puede modificar contenido pero no renombrar, que un email de share malformado se rechaza y que una versión obsoleta no sobrescribe la actual.
- `dotnet publish` de backend en Release; build TypeScript/Vite y lint.
- Smoke test HTTP: CRUD, listado, share, lectura y rechazo `403` de escritura por lector.
- Playwright: importación Markdown, autosave, persistencia después de recargar y visibilidad del documento para el colaborador.

Durante la iteración, las pruebas detectaron y motivaron corregir el permiso de escritura para lectores; el build/lint detectó incompatibilidad inicial de toolchain Node/native binding; el navegador detectó una extensión TipTap duplicada y faltaban nombres accesibles para algunos controles. Se modificaron esos puntos y se repitieron las verificaciones correspondientes.

No se automatizó una publicación cloud ni se probó la construcción de imágenes: Docker Desktop no tenía el daemon activo. `docker compose config` sí validó la configuración. La demo conserva identidad suplantable y no se trató como autenticación.

## Validación reproducible

```powershell
dotnet test Docsy.sln
dotnet publish backend\Docsy.Api\Docsy.Api.csproj -c Release
Set-Location frontend
npm run build
npm run lint
```

La construcción de imágenes Docker está preparada, pero debe validarse con Docker Desktop/daemon activo antes de publicar en un servidor. El video de recorrido existente dura aproximadamente 19 segundos y no satisface el walkthrough de 3–5 minutos solicitado para la entrega.
