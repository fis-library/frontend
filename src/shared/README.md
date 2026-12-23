# Código compartido

Lo que usa más de un grupo. Todo componente de aquí documenta sus props con JSDoc en su interfaz `<Componente>Props` (convenciones, punto 11).

| Fichero | Qué es |
|---|---|
| `api/client.ts` | Cliente HTTP común: prefijo `/api/v1`, `Authorization`, `X-Request-ID`, errores `{code,message}` y renovación del token en 401 |
| `auth/token.ts` | Sesión: access token y refresh token (o `dummy-<userId>` mientras no haya Auth) |
| `components/PlaceholderPage.tsx` | Página de relleno con título y grupo responsable |
