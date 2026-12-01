# Calendario de adviento

Una casita con 25 ventanas. Cada día se abre una nueva: adentro hay fotos o videos, un mensaje y, si quieres, un botón con un enlace (una canción, una reserva, lo que sea). Tú lo editas todo desde un panel; la persona que recibe el link solo puede abrir cada ventana desde la fecha y hora que tú pongas.

## Qué hay en la carpeta

| Archivo | Para qué sirve |
|---|---|
| `index.html` | El calendario que ve la persona que recibe el link |
| `admin.html` | Tu panel para editar (entras con tu correo y contraseña) |
| `config.js` | **El único archivo que editas**: datos de Supabase y textos de la portada |
| `common.js` | Lógica compartida. No hace falta tocarlo |
| `supabase/setup.sql` | Crea la base de datos, la seguridad y el espacio para las fotos |

## Pruébalo ya (modo demo)

Mientras `config.js` no tenga los datos de Supabase, todo funciona en modo demo: abre `index.html` con doble clic y verás la casita con contenido de ejemplo. En `admin.html` puedes editar y subir fotos; esos cambios se guardan solo en tu navegador.

## Ponerlo en internet (30–40 minutos)

### 1. Crea el proyecto en Supabase (gratis)

1. Entra a [supabase.com](https://supabase.com), crea una cuenta y luego **New project**. Como región, elige la más cercana (South America, São Paulo).
2. Ve a **SQL Editor → New query**, pega todo el contenido de `supabase/setup.sql` y dale **Run**. Debe decir *Success*.

   Las fechas quedan del 1 al 25 de diciembre de 2026 a las 12:00 a. m., hora de Colombia. Si es para otro año, cambia `2026` en el SQL y `YEAR` en `config.js`.

### 2. Crea tu usuario de admin

1. Ve a **Authentication → Users → Add user → Create new user**. Pon tu correo y una contraseña, y marca **Auto Confirm User**.
2. Vuelve al **SQL Editor** y ejecuta esto con tu correo:

   ```sql
   insert into public.advent_admins (user_id)
   select id from auth.users where email = 'tu-correo@ejemplo.com'
   on conflict do nothing;
   ```

3. Recomendado: en **Authentication → Sign In / Providers**, apaga **Allow new users to sign up**. Aunque alguien lograra registrarse no podría editar nada, pero así evitas cuentas basura.

### 3. Conecta la página con Supabase

Abre `config.js` y pega tus datos. Los encuentras en el botón **Connect** de tu proyecto, o en **Settings → API Keys**:

```js
SUPABASE_URL: "https://abcdefgh.supabase.co",
SUPABASE_PUBLISHABLE_KEY: "sb_publishable_...",
```

Usa la llave **publishable** (en proyectos antiguos se llama *anon*). Esa llave es pública por diseño. **Nunca** pongas la llave secreta (`sb_secret_…` o `service_role`).

Ahí mismo puedes cambiar `TITLE` y `RECIPIENT`, los textos de la portada.

### 4. Publícala

**Opción A: Netlify Drop (la más fácil)**

1. Crea una cuenta en [netlify.com](https://www.netlify.com) e inicia sesión. Importante: si publicas sin cuenta, el sitio se borra al cabo de una hora.
2. Entra a [app.netlify.com/drop](https://app.netlify.com/drop) y arrastra la carpeta `adviento` completa.
3. Te da un link del tipo `https://nombre-raro.netlify.app`. Puedes cambiarle el nombre en la configuración del proyecto (*Change project name*).
4. Si después cambias `config.js` o el diseño, vuelve a arrastrar la carpeta en la pestaña **Deploys** del proyecto.

**Opción B: GitHub Pages**

Sube la carpeta a un repositorio y activa **Settings → Pages → Deploy from a branch** (rama `main`, carpeta raíz).

> El contenido (fotos, mensajes y fechas) **no** necesita volver a publicarse: se edita desde `admin.html` y se ve al instante.

### 5. Úsala

- Tu panel: `https://tu-sitio.netlify.app/admin.html`
- El link para compartir: `https://tu-sitio.netlify.app/` (en el panel está con el botón **Copiar link**)
- Antes de mandar el link, ábrelo en una ventana de incógnito o en otro celular para ver exactamente lo que verá la otra persona.
- Para ver cómo queda una ventana, usa **Vista previa** en el panel. Si quieres probar el calendario de verdad, pon la fecha de un día unos minutos en el pasado, revísalo y luego vuelve a ponerla bien (o usa **Herramientas → Restablecer fechas**). Hazlo antes de compartir el link.

## Cómo funciona el bloqueo

- La fecha la compara el servidor de Supabase, no el celular. Cambiar la hora del teléfono o revisar el código de la página no muestra nada antes de tiempo.
- La tabla con todo el contenido solo la puede leer tu usuario admin. Quien tiene el link solo recibe el contenido de los días que ya se abrieron.
- Las fotos se guardan con nombres aleatorios: la dirección de una foto solo se conoce cuando su día ya se abrió.
- Las ventanas que la persona ya abrió se quedan abiertas en su dispositivo.

## Detalles útiles

- **Fotos**: se reducen solas (máximo 1800 px) para que carguen rápido en el celular. Se ven completas en cualquier formato; las verticales 4:5 (por ejemplo 1080 × 1350) llenan el marco.
- **Videos**: hasta 50 MB. Mejor en MP4: los `.mov` del iPhone pueden no reproducirse en Android o en Chrome.
- **Fotos HEIC del iPhone**: si alguna no sube, expórtala como JPG.
- **Varios archivos por día**: se ven como un carrusel; con las flechas del panel cambias el orden.
- **Supabase gratis** pausa un proyecto si pasa una semana sin uso. Con visitas diarias no pasa; si ocurre, se reactiva desde el dashboard.
- **Colores**: están al inicio del `<style>` de `index.html` (`--house`, `--pine`, `--gold`…).
