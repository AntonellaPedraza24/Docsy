# Docsy — Plan de implementación

## Objetivo

Completar un MVP local y demostrable en un máximo de **4 horas (240 minutos)**. Las estimaciones incluyen implementación e integración básica; no contemplan autenticación real, despliegue a producción ni colaboración en tiempo real.

## Orden y estimación

| Orden | Tarea | Prioridad | Estimación |
|---|---|---:|---:|
| 1 | Crear solución ASP.NET Core, React/Vite/TypeScript, Tailwind y configuración local de SQLite/CORS | P0 | 20 min |
| 2 | Modelos EF, migración/creación inicial y usuarios demo precargados | P0 | 20 min |
| 3 | API de usuarios y documentos: listar, crear, leer, renombrar/editar; DTOs, validación y errores | P0 | 35 min |
| 4 | Autorización propietario/compartido, endpoints de shares y versión optimista | P0 | 30 min |
| 5 | Frontend base, routing, Axios con identidad demo y Dashboard con propias/compartidas | P0 | 35 min |
| 6 | Editor TipTap, toolbar solicitada, título y autosave con estados/conflictos | P0 | 45 min |
| 7 | Importación TXT/Markdown con límites, conversión y errores visibles | P1 | 20 min |
| 8 | Pruebas xUnit focalizadas, verificación manual de flujos y corrección de integración | P0 | 25 min |
| 9 | Ajustes responsive, instrucciones mínimas de ejecución y revisión final | P1 | 10 min |
| **Total** |  |  | **240 min** |

## Criterios de terminado

- Es posible cambiar entre usuarios demo y la identidad se conserva al actualizar el navegador.
- Dashboard distingue documentos propios y compartidos, y permite buscar por título.
- Crear, abrir, renombrar y editar conserva el contenido tras recargar.
- TipTap ofrece negrita, cursiva, subrayado, encabezados, listas numeradas y con viñetas.
- Autosave indica estado; versión desactualizada produce conflicto visible sin sobrescribir datos.
- TXT y Markdown admitidos se convierten en documentos editables; formato/tamaño inválido produce error legible.
- Propietario puede compartir con otro usuario demo como lector/editor y revocar; backend bloquea acciones no autorizadas.
- Pruebas xUnit cubren permisos y conflicto de versión; build del backend y frontend exitosos.

## Pruebas mínimas

1. Usuario propietario crea, edita y vuelve a cargar un documento.
2. Un usuario con permiso `read` puede leer, pero no actualizar.
3. Un usuario con permiso `edit` puede actualizar contenido, pero no gestionar shares ni renombrar.
4. Un usuario sin share no puede leer por ID un documento ajeno.
5. Guardar con `expectedVersion` antigua responde `409` y preserva el estado actual.
6. Importación acepta `.txt`/`.md` dentro del límite; rechaza extensión no permitida y archivo demasiado grande.
7. El selector demo conserva la selección al recargar.

## Recortes si se excede el tiempo

Recortar en este orden, preservando CRUD, permisos de servidor y guardado:

1. Simplificar estilos responsive y tarjetas.
2. Limitar búsqueda a filtro local sobre la lista ya cargada.
3. Importar Markdown como contenido editable con formato básico, dejando fuera sintaxis avanzada/tablas.
4. Posponer pantalla de gestión de permisos múltiples: permitir agregar/actualizar/revocar shares desde un diálogo sencillo.

No recortar la autorización backend, el control de conflictos ni la persistencia. No reemplazar estas garantías con ocultamiento de controles en el cliente.

## Riesgos de cronograma

- **Conversión Markdown segura:** mantener subconjunto básico de sintaxis; HTML arbitrario queda fuera.
- **Integración del autosave y `expectedVersion`:** definir el contrato antes de implementar editor/API; no reintentar conflictos automáticamente.
- **Configuración de migraciones SQLite:** usar una sola ruta de base local conocida y verificar persistencia con reinicio.
- **Identidad demo no segura:** aceptar solo para demostración local y dejar explícito que no está lista para datos reales.
- **Pruebas limitadas por tiempo:** priorizar reglas de autorización y versión; validar el resto con checklist manual reproducible.
