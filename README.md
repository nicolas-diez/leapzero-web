# Sitio de la empresa

Sitio de una sola pantalla, HTML y CSS estáticos, sin framework ni build. Pensado para GitHub Pages con dominio propio.

- `/` inglés (principal; la URL para Stripe Atlas y Mercury) · `/es/` castellano · `/pt/` portugués
- Sin fuentes ni pedidos externos. Lo único pesado es el video de portada; el único JavaScript es `assets/sitio.js` (frena el video si el visitante pidió menos movimiento y maneja el formulario de contacto).

## Estado

**Nada está publicado.** Hay un repo git local sin commits, sin remoto. Nombre, dominio y correo son provisorios.

Pendiente de decisión:

1. Nombre final (hoy: Leap Zero / `leapzero.ai`).
2. Correo de contacto (hoy: `pendiente@example.com`, placeholder).
3. Repo público o privado y nombre del repo.
4. OK para publicar.

## Cambiar nombre, dominio, correo o textos

Todo sale de un único archivo: [`marca.conf`](marca.conf).

1. Editar `marca.conf` (`NOMBRE`, `DOMINIO`, `EMAIL`, y los textos `ES_*` / `EN_*`).
2. Regenerar:

```bash
./aplicar-marca.sh
```

Eso reescribe `index.html`, `es/index.html`, `pt/index.html` y `CNAME.pendiente` (o `CNAME` si ya existe). **No editar esos archivos a mano**: se pisan. La estructura de la página está en `plantillas/pagina.html`; los estilos en `assets/estilos.css`.

Valores para las otras finalistas:

| Nombre | Dominio |
|---|---|
| Leap Zero | `leapzero.ai` |
| Go Roadless | `goroadless.ai` |
| Telperion One | `telperionone.com` |

El titular actual juega con "cero". Si gana otro nombre, reescribir `ES_TITULAR` y `EN_TITULAR`.

Cuando la LLC esté constituida conviene que el pie diga la razón social completa (por ejemplo "© Leap Zero LLC"): es lo que el banco compara contra la solicitud. Se cambia en `plantillas/pagina.html`.

## Formulario de contacto

El botón principal abre un formulario (nombre, apellido, cargo, correo, empresa, industria y un mensaje opcional; la lista de industrias se edita en `marca.conf`). GitHub Pages no puede enviar correo, así que hay dos modos, según `FORM_ENDPOINT` en `marca.conf`:

- **Vacío (hoy):** al enviar se abre el programa de correo del visitante con el mensaje ya escrito, dirigido a `EMAIL`. No depende de nadie, pero falla si el visitante no tiene un programa de correo configurado.
- **Con una URL:** el formulario se envía a ese servicio (Formspree, Web3Forms, un Worker de Cloudflare) y el visitante ve un "gracias" sin salir de la página. Requiere crear una cuenta en el servicio elegido.

Se puede enlazar directo al formulario abierto con `#contacto` al final de la URL.

## Ver en local

```bash
open index.html
```

## Archivos

```
marca.conf            único lugar con nombre, dominio, correo y textos
aplicar-marca.sh      genera las páginas (sh + perl, ya vienen en macOS)
plantillas/pagina.html  estructura común a los dos idiomas
index.html            GENERADO · inglés
es/index.html         GENERADO · castellano
pt/index.html         GENERADO · portugués
assets/estilos.css
assets/escena.webm/.mp4  video de portada en loop (5 s, sin audio)
assets/escena.jpg      primer cuadro del video: se ve mientras carga
assets/ilustracion.svg  versión dibujada anterior, hoy sin uso
fuentes/              originales sin comprimir (no hacen falta para publicar)
assets/favicon.svg
assets/og.jpg         imagen para la vista previa al compartir el link (1200×630)
CNAME.pendiente       dominio para Pages; se renombra a CNAME al conectar el dominio
.nojekyll             le dice a Pages que sirva los archivos tal cual
docs-capturas/        capturas de cómo se ve (se pueden borrar)
```

## Publicar

GitHub Pages en el plan gratuito solo funciona con **repositorio público**. Con repo privado hace falta GitHub Pro (USD 4/mes) o superior. El contenido del repo es el mismo que el sitio, así que público no expone nada extra, salvo el historial de commits con el nombre y correo de git del autor.

### 1. Crear el repo y subir

Con `gh` (reemplazar `NOMBRE-REPO`):

```bash
cd ~/Documents/GitHub/sitio-empresa
git add -A
git commit -m "Sitio inicial"
gh repo create NOMBRE-REPO --public --source=. --push
```

### 2. Activar Pages

En GitHub: repo → **Settings → Pages** → *Build and deployment* → Source: **Deploy from a branch** → Branch: **main**, carpeta **/ (root)** → Save.

En uno o dos minutos queda en `https://USUARIO.github.io/NOMBRE-REPO/`. Las rutas del sitio son relativas, así que se ve bien ahí también, antes de tener dominio.

### 3. Dominio propio (registrado en Cloudflare)

**a. DNS en Cloudflare** (dashboard → el dominio → DNS → Records). Todos en **DNS only** (nube gris, sin proxy):

| Tipo | Nombre | Contenido |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME | `www` | `USUARIO.github.io` |

El proxy naranja de Cloudflare impide que GitHub emita el certificado HTTPS; dejarlo apagado.

**b. Activar el CNAME en el repo:**

```bash
git mv CNAME.pendiente CNAME
git commit -m "Conecta el dominio"
git push
```

**c. En GitHub:** Settings → Pages → *Custom domain* debería mostrar el dominio (si no, escribirlo y Save). Esperar a que el chequeo de DNS dé verde y tildar **Enforce HTTPS** (el certificado puede tardar hasta una hora).

**d. Recomendado:** verificar el dominio en GitHub (foto de perfil → Settings → Pages → *Add a domain*) para que nadie más pueda reclamarlo en otro repo. Pide agregar un registro TXT en Cloudflare.

No activar el `CNAME` antes de tener el DNS apuntado: mientras tanto, la URL `github.io` redirige al dominio y el sitio queda inaccesible.

### Correo en el dominio

Con el dominio en Cloudflare, **Email Routing** (gratis) permite recibir `hola@dominio` reenviado a una casilla existente, sin contratar nada. Para enviar desde esa dirección hace falta un proveedor de correo aparte.

## Sobre la imagen

`assets/escena.jpg` fue generada con Gamma (14-dic-2026) a partir de una descripción propia: un estacionamiento vacío de noche, asfalto mojado, locales con neón y dos huellas de fuego; no aparece ningún auto. Es un guiño al imaginario retro, sin usar fotogramas, autos, escenarios, logos, tipografías ni frases de "Volver al Futuro" o de la marca DeLorean. Mantenerlo así si se reemplaza. Conviene revisar los términos de uso comercial de Gamma antes de publicar.

El movimiento se generó con Luma (14-dic-2026) a partir de esa misma foto, usándola como primer y último cuadro para que el loop cierre. Original en `fuentes/luma-original.mp4`. Revisar también los términos de uso comercial de Luma, sobre todo si el clip se generó con créditos gratuitos.
