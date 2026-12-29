# G1 · Auth y Catálogo

## Pantallas de cuenta

Siguen los mockups A1, A1b y A2 (`docs/mockups/mockups-auth.pdf`).

| Ruta | Página | Mockup |
|---|---|---|
| `/auth/register` | `RegisterPage` | A1 · Crear cuenta |
| `/auth/verify-email` | `VerifyEmailPage` | A1b · Verifica tu email |
| `/auth/login` | `LoginPage` | A2 · Iniciar sesión |

Al crear la cuenta se entra directamente, sin volver a escribir la contraseña. Cuando Auth exija verificar el email
(A8), el registro llevará a `/auth/verify-email`; hasta entonces esa página no sale por sí sola.

## Verlas en local

Hacen falta Docker, Node 22 y los repos `gateway`, `g1-authentication` y `frontend`.

1. **Gateway**, en la carpeta `gateway`:

   ```bash
   docker compose up -d
   ```

2. **Auth**, en la carpeta `g1-authentication`. La primera vez, copia `.env.example` como `.env` y cambia los
   `CAMBIAME` de Django y de MongoDB.

   ```bash
   docker compose up -d --build
   docker network connect --alias authentication buks buks-authentication-app-1
   ```

   La segunda orden lo conecta al gateway y hay que repetirla cada vez que se vuelva a crear el contenedor. Para
   comprobarlo, <http://localhost:8080/api/v1/authentication/ready> tiene que responder `{"status":"ok"}`.

3. **Web**, en la carpeta `frontend`. La primera vez, copia `.env.example` como `.env.local`.

   ```bash
   npm install
   npm run dev
   ```

4. Abre <http://localhost:5173/auth/register>, y crea una cuenta: entras directamente.

Para ver el aviso de sesión caducada sin esperar, entra, ve a otra página y pega esto en la consola del navegador:

```js
localStorage.setItem('buks.accessToken', 'x')
localStorage.setItem('buks.refreshToken', 'x')
;(await import('/src/shared/api/client.ts')).api.get('/authentication/users', { ids: 'u-1' })
```

Para pararlo todo: `Ctrl+C` en la web y `docker compose down` en `g1-authentication` y después en `gateway`. Las
cuentas se conservan; con `down -v` en `g1-authentication` se borran.

## Qué falta y por qué

Estas partes no están a propósito: necesitan algo que todavía no existe. En el código hay un comentario en el sitio
donde irá cada una. Las issues son las de G1, y su número no tiene que ver con el de los mockups.

| Qué falta | Por qué | Issue |
|---|---|---|
| «Continuar con Google», en registro y login | Auth aún no permite entrar con Google | A10 |
| «¿Olvidaste tu contraseña?» y el aviso de email repetido que lo enlaza | Auth aún no permite recuperarla | A8 |
| Enviar el email de verificación, reenviarlo y verificar la cuenta | Todavía no se envían emails; hasta A8 se entra sin verificar | A7 y A8 |
| Enlaces a las condiciones de uso y a la política de privacidad | Esas páginas no están escritas | A9 |
| Mi perfil, su enlace en el menú de la barra y «Cerrar todas las sesiones» | El perfil va en su propia issue. `logout-all` ya funciona en Auth | A3 |
| Los colores y la letra de los mockups | Se usa el tema de serie de DaisyUI. El tema es común a todos los grupos y está por decidir | Bloque del frontend |
| Catálogo y ficha del libro | Son páginas de relleno | Las de Catálogo |
