# Carpetas de grupo

Una carpeta por grupo, como indica `docs/infrastructure/conventions.md` (punto 11). Cada pareja trabaja en la suya y apenas toca nada fuera. Las rutas llevan el prefijo del dominio:

| Carpeta | Grupo | Rutas |
|---|---|---|
| `g1/` | Auth y Catálogo | `/auth/*`, `/catalogue/*` |
| `g2/` | Lecturas conjuntas | `/buddy-reads/*` |
| `g3/` | Estadísticas y Notificaciones | `/stats-progress/*`, `/notifications/*` |
| `g4/` | Reseñas y Recomendaciones | `/reviews/*`, `/recommendations/*` |
| `g5/` | Biblioteca y préstamos | `/library/*` |

Dentro de cada una:

- `routes.tsx`: las rutas del grupo (se juntan en `src/app/routes.tsx`).
- `pages/`: una página por ruta.
- `components/`: componentes propios. Si otro grupo lo va a usar, va a `src/shared/components/` con sus props documentadas.
- `api.ts`: llamadas a vuestro micro con el cliente de `src/shared/api/client.ts`.
