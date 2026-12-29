# frontend

Frontend común de bUkS: una sola aplicación React (Vite + TypeScript), con Tailwind CSS y DaisyUI, y una carpeta por grupo.

## Arrancar

Requiere Node 22 o superior.

```bash
npm install
cp .env.example .env.local   # ajustar si hace falta
npm run dev                  # http://localhost:5173
```

En desarrollo, Vite reenvía las peticiones a `/api` al gateway (`API_PROXY_TARGET`, por defecto `http://localhost:8080`; puerto por confirmar con el bloque 4).

| Script | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Comprueba tipos y genera `dist/` |
| `npm run lint` | Linter (ESLint) |
| `npm test` | Tests (Vitest + Testing Library) |

## Estructura

```
src/
  app/              Router, layout (barra común), portada y 404
  shared/
    api/client.ts   Cliente HTTP común: prefijo /api/v1, token, X-Request-ID, errores {code,message}, renovación en 401
    auth/           Sesión del usuario: useAuth() y los tokens
    components/     Componentes que usa más de un grupo
  groups/
    g1/ … g5/       Código de cada grupo: routes.tsx, pages/, components/, api.ts
```

Sigue el punto 11 de `docs/infrastructure/conventions.md`: una carpeta por grupo (`src/groups/gN/`) y rutas con el prefijo del dominio (`/auth/*`, `/catalogue/*`, `/library/*`…). Cada grupo define sus rutas en `src/groups/gN/routes.tsx` y añade sus secciones a la barra en `src/app/navigation.ts`. Detalle en [src/groups/README.md](src/groups/README.md) y [src/shared/README.md](src/shared/README.md).

## Estilos

Tailwind CSS 4 con [DaisyUI 5](https://daisyui.com/components/), configurados en `src/index.css` (tema claro por defecto y oscuro si el sistema lo prefiere). Usad las clases de DaisyUI (`btn`, `card`, `navbar`, `alert`…) antes que CSS propio, para que todas las pantallas se vean iguales.

## Cómo llamar a un micro

```ts
import { api, type Page } from '../../shared/api/client'

const books = await api.get<Page<Book>>('/library/books', { limit: 20, offset: 0 })
```

Todas las llamadas van al gateway: `/api/v1/<micro>/...`. Los errores llegan como `ApiError` con `status`, `code` y `message`. Ante un 401, el cliente renueva el token con `POST /api/v1/authentication/refresh` (contrato de G1 en `docs/openapi/authentication.yaml`) y repite la petición una vez. Si Auth lo rechaza, la sesión ha caducado: se borra y se va al login.

## Cómo saber quién ha entrado

```tsx
import { useAuth } from '../../shared/auth/useAuth'

const { user, logout } = useAuth() // user: { id, username, roles }, o null si no ha entrado nadie
```

- `user` sirve para decidir qué se muestra. Los permisos los comprueba cada micro.
- No hay páginas bloqueadas: si una vuestra necesita sesión, mirad `user` y llevad a `/auth/login`.
- Para probar sin entrar está `VITE_DUMMY_USER_ID`: las peticiones llevan `Bearer dummy-<id>`, pero `user` es `null`.
  Al entrar se usa el token real.

## Pendiente

- Lo que falta en las pantallas de cuenta, y en qué issue llega: [src/groups/g1/README.md](src/groups/g1/README.md).
- Integración de SPACE (05/01).
- `Dockerfile` (con la plantilla del bloque 1).
