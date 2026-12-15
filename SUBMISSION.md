# Docsy — Auditoría de entrega

Estado de los requisitos de la evaluación, contrastado con el código y las verificaciones realizadas.

| Requisito | Estado | Evidencia / pendiente |
|---|---|---|
| React + TypeScript + Vite + Tailwind, React Router, Axios y TipTap | COMPLETO | Dependencias y aplicación en `frontend/`; bundle de producción compilado. |
| ASP.NET Core Web API, C#, EF Core y SQLite | COMPLETO | Solución en `backend/`; base se crea con `EnsureCreated`. |
| CRUD, persistencia y recuperación tras recargar | COMPLETO | Verificado con smoke HTTP y recorrido Playwright. No hay eliminación de documentos en el MVP. |
| Formato solicitado en TipTap | COMPLETO | Toolbar: negrita, cursiva, subrayado, H1–H3, lista numerada y con viñetas. |
| TXT/Markdown, validación y contenido editable | PARCIAL | Implementado con límite de 1 MB y conversión sanitizada; se probó importación Markdown con Playwright. El flujo TXT y casos de rechazo de archivo no tienen prueba automatizada ni evidencia equivalente. |
| Propietario, shares `read`/`edit`, revocación y validación server-side | COMPLETO | Servicios y endpoints aplican permisos; xUnit y smoke HTTP verifican bloqueo de lector. |
| Identidad y selector de usuarios demo | COMPLETO | Tres cuentas demo precargadas; selector persiste en `localStorage`. No hay contraseñas ni autenticación real; el header demo es suplantable. |
| Dashboard y editor responsive | COMPLETO | UI incluye navegación, búsqueda, documentos propios/compartidos, tarjetas, toolbar y estados. Inspección visual Playwright. |
| Guardado automático y conflicto de versión | PARCIAL | Debounce de 800 ms y control `409` implementados; conflicto obsoleto probado en xUnit. No se vacía el debounce al abandonar el editor, por lo que un cambio inmediato antes de salir puede perderse. |
| Pruebas xUnit | COMPLETO | `dotnet test Docsy.sln` pasó: 3 pruebas. No es una suite exhaustiva de integración. |
| README, arquitectura y flujo AI-native | COMPLETO | `README.md`, `ARCHITECTURE.md`, `AI_WORKFLOW.md` documentan el estado implementado y limitaciones conocidas. |
| Compilación frontend/backend | COMPLETO | `dotnet build`, `dotnet publish`, `npm run build` y `npm run lint` ejecutados; resultados registrados en esta auditoría. |
| Despliegue en proveedor externo | BLOQUEADO | No se indicó plataforma ni credenciales. Compose self-hosted está configurado y `docker compose config` pasa; imagen no construida porque el daemon Docker no estaba activo. |
| Captura de pantalla de entrega | COMPLETO | Captura del dashboard compartido incluida como evidencia adjunta a la sesión. |
| Walkthrough solicitado de 3–5 minutos | PENDIENTE | El clip disponible dura aproximadamente 19 segundos. Grabar un nuevo recorrido de 3–5 minutos y adjuntarlo para cumplir el requisito literal. |
| Preparación para datos reales / Internet | BLOQUEADO | Antes de exponerlo: autenticación real, HTTPS y backup. Además, el backend no valida recursivamente el esquema TipTap enviado en JSON. |
| Repositorio Git / URL clonable | PENDIENTE | El workspace contiene el código, pero no tiene directorio `.git`; no se puede revisar estado tracked/untracked ni compartir un enlace clonable. Inicializar/subir el repositorio si la evaluación requiere URL. |

## Ejecución

Seguí [README.md](./README.md) para instalación, configuración, inicio local y usuarios demo. No se distribuyen contraseñas: las identidades son demostrativas y sin autenticación.

## Riesgos de entrega

- El cambio pendiente del autosave al navegar inmediatamente debe ser esperado hasta que el indicador muestre `Guardado`.
- La implementación acepta JSON raíz TipTap y limita profundidad/tamaño, pero no aplica allowlist recursiva de nodos/marcas en backend.
- `EnsureCreated` no migra una base existente cuando cambie el modelo. Para una evolución de esquema, incorporar migraciones.
- La identidad por `X-Demo-User-Id` solo es aceptable en la evaluación local, no como control de acceso de una instalación pública.
