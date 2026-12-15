# Docsy

MVP de edición y gestión de documentos: React, TypeScript, Vite, Tailwind, TipTap y ASP.NET Core Web API con EF Core/SQLite.

> **Solo para demostración local.** La selección de usuario usa `X-Demo-User-Id`, que se puede suplantar. No publiques esta versión ni la uses con datos reales antes de integrar autenticación real.

## Requisitos previos

- .NET SDK 9.
- Node.js 20.19 o superior (recomendado; Oxlint declara esa versión mínima).
- Docker y Docker Compose (opcional, solo para despliegue en contenedor).

La auditoría local se ejecutó con Node.js 20.12.2: instalación, build y lint pasaron, pero npm muestra avisos `EBADENGINE`; usar Node 20.19+ para evitar esos avisos.

## Instalación y configuración

Desde la raíz del proyecto:

```powershell
dotnet restore Docsy.sln
Set-Location frontend
npm ci
Set-Location ..
```

La API toma la conexión SQLite de `ConnectionStrings:Docsy` en [appsettings.json](./backend/Docsy.Api/appsettings.json); por defecto crea `backend\Docsy.Api\App_Data\docsy.db` al iniciar y usa `EnsureCreated` (no aplica migraciones). Se puede sobrescribir mediante la variable de entorno `ConnectionStrings__Docsy`.

El frontend solicita rutas `/api`. Durante el desarrollo, Vite las reenvía a `http://localhost:5062`; para desplegarlo, configurá `VITE_API_URL` con el origen público de la API. Nginx solo sirve el frontend estático y resuelve las rutas SPA; SQLite se guarda en el volumen `docsy-data` de Compose.

## Ejecución de backend y frontend

Terminal 1 — API:

```powershell
dotnet run --project backend\Docsy.Api
```

La API escucha en `http://localhost:5062`. Al primer inicio crea la base SQLite y precarga usuarios demo.

Terminal 2 — frontend:

```powershell
Set-Location frontend
npm run dev
```

Abrí `http://localhost:5173`.

## Usuarios demo (sin contraseña)

- Ana Pérez — `ana@docsy.demo`
- Bruno Díaz — `bruno@docsy.demo`
- Carla Gómez — `carla@docsy.demo`

No hay contraseñas ni autenticación: elegí un usuario en el selector. La selección se guarda en `localStorage`; el header `X-Demo-User-Id` es suplantable, así que usalo únicamente para pruebas locales sin datos sensibles.

## Funcionalidades soportadas

- Crear, editar, renombrar y recuperar documentos persistidos en SQLite.
- Dashboard con recientes, documentos propios, compartidos y búsqueda por título.
- Editor TipTap con negrita, cursiva, subrayado, encabezados, listas ordenadas y con viñetas.
- Guardado automático con debounce, indicador visual y detección de conflicto de versión.
- Importación de archivos TXT y Markdown (máximo 1 MB) como contenido editable.
- Compartición entre usuarios demo como lector/editor y revocación del permiso, autorizadas por el backend.

## Pruebas y build

```powershell
dotnet test Docsy.sln
dotnet build Docsy.sln
Set-Location frontend
npm run build
npm run lint
```

## Docker Compose local

Docker Compose publica la API en `http://localhost:8080` y el frontend en `http://localhost:8081`. Nginx solo sirve los archivos estáticos y las rutas SPA; el frontend llama directamente a la API usando `VITE_API_URL`. La base SQLite vive en el volumen persistente `docsy-data`.

```powershell
docker compose up --build -d
```

`docker compose down` conserva el volumen. **No uses `docker compose down -v`** si necesitás conservar los documentos; ese comando elimina también el volumen.

En Compose, `VITE_API_URL` usa `http://localhost:8080` por defecto. Si necesitás compilar el frontend contra otra API:

```powershell
$env:VITE_API_URL = "https://<dominio-publico-del-backend>"
docker compose build frontend
docker compose up -d
```

## Preparar el despliegue en Railway

No se ejecutó ni publicó ningún deployment. Configurá **dos servicios** desde el mismo repositorio, ambos con el directorio raíz del repositorio como contexto de build:

### Servicio backend

1. Seleccioná el Dockerfile `backend/Docsy.Api/Dockerfile` (por variable de servicio `RAILWAY_DOCKERFILE_PATH=backend/Docsy.Api/Dockerfile` o en la configuración de build).
2. Agregá un volumen Railway conectado a este servicio con **mount path `/data`**.
3. Configurá estas variables:

   | Variable | Valor |
   |---|---|
   | `ASPNETCORE_ENVIRONMENT` | `Production` |
   | `ConnectionStrings__Docsy` | `Data Source=/data/docsy.db` |
   | `CORS_ALLOWED_ORIGINS` | `https://docsy-frontend-production.up.railway.app` |
   | `RAILWAY_RUN_UID` | `0` (el volumen se monta como root y SQLite debe poder escribir allí) |

   Railway asigna `PORT` automáticamente; no lo fijes manualmente. El contenedor enlaza ASP.NET Core a ese puerto. Generá un dominio público para la API y configurá el healthcheck path del servicio como `/health`.
4. Mantené **una sola réplica** del backend: SQLite usa un archivo local al volumen y no está diseñado para escrituras concurrentes desde varias instancias.

### Servicio frontend

1. Usá el Dockerfile raíz `Dockerfile` (se detecta automáticamente), con el contexto en la raíz del repositorio.
2. Configurá `VITE_API_URL=https://docsy-backend-production.up.railway.app` como variable disponible durante el build del frontend. El Dockerfile la pasa como argumento a Vite; es el origen, sin el sufijo `/api`. El Dockerfile incluye ese dominio como valor predeterminado, pero la variable de build permite cambiarlo; luego de modificarla, reconstruí y redeplegá el frontend porque Vite incorpora la URL en los archivos estáticos.
3. Generá un dominio público para el frontend. Para el dominio actual, configurá `CORS_ALLOWED_ORIGINS=https://docsy-frontend-production.up.railway.app` en el backend.

El Nginx del frontend también escucha el `PORT` asignado por Railway. El API y el frontend se comunican directamente desde el navegador por HTTPS; CORS permite el origen del frontend.

### Límites del plan gratuito

Según la [página de precios de Railway](https://railway.com/pricing), el plan Free incluye actualmente USD 5 mensuales en créditos de uso; CPU, memoria y volúmenes consumen esos créditos (la tarifa publicada para volúmenes es USD 0.15/GB-mes). Los servicios Free entran en suspensión tras inactividad y despiertan con solicitudes. Verificá el consumo y límites vigentes antes de mantener el proyecto publicado. Consultá también la documentación oficial de [volúmenes](https://docs.railway.com/volumes) y [healthchecks](https://docs.railway.com/deployments/healthchecks).

**Seguridad:** esta demo no tiene autenticación real y `X-Demo-User-Id` es suplantable. Railway le da un endpoint público al servicio si generás un dominio; no uses datos reales ni expongas el MVP como producto público sin incorporar autenticación, backups y una revisión de seguridad.
