# NEXO Frontend

SPA React 19 + Vite + TypeScript + Tailwind + React Router 7 + TanStack Query + cliente OpenAPI.

## Requisitos

- Node 22+
- pnpm 11.25.0

## Arranque

```bash
cp .env.example .env
pnpm install
pnpm dev
```

Abre `http://localhost:5173`. El proxy de Vite envía `/api` a `http://127.0.0.1:8000`.

## Scripts

| Comando | Uso |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm build` | Typecheck + build de producción |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript estricto |
| `pnpm test` | Vitest |
| `pnpm test:e2e` | Playwright |
| `pnpm openapi:generate` | Regenera tipos desde `openapi.json` |
| `pnpm openapi:check` | Verifica que el cliente no tenga deriva |

> En Linux, Playwright requiere dependencias del sistema. Si `pnpm test:e2e` falla por `libasound.so.2`, usa la imagen oficial `mcr.microsoft.com/playwright` o instala las dependencias de Playwright.

## OpenAPI

El contrato se copia desde el backend:

```bash
curl -s http://127.0.0.1:8000/openapi.json -o openapi.json
pnpm openapi:generate
```

`src/shared/api/schema.d.ts` se genera; no se edita a mano.

## Sesión

- `/login` y `/admin/login` autentican tenant y plataforma; `/recuperar`, `/recuperar/:token` e `/invitaciones/:token` completan los flujos de correo.
- `/gestion/**` exige sesión de tenant y `/admin/**` sesión de plataforma (`guards.tsx`).
- El access token vive en memoria; el refresh va en cookie `HttpOnly` y las mutaciones envían `X-CSRF-Token`.
- `useAuthSession().request(url, init)` añade el `Authorization`, refresca una vez ante `401` y reintenta.
- El alta de administradores pide TOTP: el formulario muestra el QR y los códigos de recuperación en el primer login.

Detalle de flujos en [`../docs/auth.md`](../docs/auth.md).

## Ajustes de organización

- `/gestion/ajustes/dependencias`: árbol editable; requiere `dependency:read` y `dependency:manage` para mutar.
- `/gestion/ajustes/roles`: matriz de permisos; los roles de sistema son de solo lectura.
- `RequirePermission` y `hasPermission` ocultan acciones y protegen rutas; la denegación lleva a `/gestion/acceso-denegado`.

Reglas en [`../docs/rbac.md`](../docs/rbac.md).

## Catálogo

- `/gestion/catalogo` lista y filtra datasets; `/gestion/catalogo/nuevo` crea el activo.
- `/gestion/catalogo/{id}` muestra metadatos, versiones y campos.
- `/gestion/catalogo/{id}/esquema` es el SchemaBuilder con vista previa generada por `DynamicForm`.

Contrato de metadatos en [`../docs/catalog.md`](../docs/catalog.md).

## Registros

- `/gestion/catalogo/{id}/registros`: tabla generada desde `dataset_fields`, búsqueda, filtros, orden y paginación por cursor.
- Formulario `DynamicForm` con errores por campo, geometría GeoJSON e historial de revisiones.

Detalle en [`../docs/records.md`](../docs/records.md).

## Ingesta

- `/gestion/catalogo/{id}/ingesta`: wizard Carga → Mapeo → Validación → Confirmación.
- Estado recuperable con `?job=`; errores descargables y staging sin publicar.

Detalle en [`../docs/ingestion.md`](../docs/ingestion.md).

## Conectores

- `/gestion/ajustes/conectores`: listado, formulario por tipo, prueba, ejecución e historial.

Detalle en [`../docs/connectors.md`](../docs/connectors.md).

## Gobernanza

- `/gestion/gobernanza`: changesets por dataset/estado.
- `/gestion/gobernanza/{id}`: diff, comentarios, aprobar/rechazar/publicar, rebase y rollback.

Detalle en [`../docs/governance.md`](../docs/governance.md).

## GIS y teselas

- `/gestion/mapa`: visor MapLibre con capas, filtros, área, análisis, WMS y exportaciones.
- El visor y `jspdf` se cargan de forma diferida.

Detalle en [`../docs/gis.md`](../docs/gis.md).

## Analítica

- `/gestion/indicadores`: tableros y builder de widgets.
- `/tableros/{slug}`: tablero público.
- Recharts para KPI, barras, líneas y pastel; tabla dinámica.

Detalle en [`../docs/analytics.md`](../docs/analytics.md).

## Estructura

```text
src/
├── app/                # router, providers, layouts, páginas
├── shared/
│   ├── api/            # cliente OpenAPI y tipos generados
│   ├── ui/             # Button, Input, Table, Spinner, Toast, EmptyState
│   ├── forms/          # DynamicForm (fase 05)
│   ├── tables/         # DynamicTable (fase 06)
│   ├── map/            # MapLibre (fase 10)
│   ├── query.ts        # TanStack Query
│   └── format.ts       # Intl es-MX
├── features/           # slices por capacidad
└── test/               # setup de Vitest
```

## Docker y producción

El `Dockerfile` construye con Node 22 + pnpm 11.25.0 y sirve el resultado con nginx. El compose del backend ejecuta el builder one-shot y copia `/usr/share/nginx/html` al volumen `nexo_static`; `web` o el gateway lo sirven.

```bash
docker build -t nexo-frontend:dev .
```

## Convenciones

- TypeScript estricto, sin `any`.
- Componentes accesibles (roles, foco, contraste).
- UI en español; identificadores en inglés.
- Sin secretos en el bundle.
