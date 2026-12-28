# Código compartido

Lo que usa más de un grupo. Todo componente de aquí documenta sus props con JSDoc en su interfaz `<Componente>Props` (convenciones, punto 11).

| Fichero | Qué es |
|---|---|
| `api/client.ts` | Cliente HTTP común: prefijo `/api/v1`, `Authorization`, `X-Request-ID`, errores `{code,message}` y renovación del token en 401 |
| `auth/useAuth.ts` | Quién ha entrado y cómo entrar o salir: `const { user, login, logout } = useAuth()` |
| `auth/AuthProvider.tsx` | Da la sesión a toda la aplicación y lleva al login cuando caduca |
| `auth/token.ts` | Dónde se guardan los tokens (y el `dummy-<userId>`, hasta que Auth deje de aceptarlo). Lo usan los anteriores |
| `components/PlaceholderPage.tsx` | Página de relleno con título y grupo responsable |
