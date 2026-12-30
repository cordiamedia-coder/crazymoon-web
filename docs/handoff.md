# Handoff — Crazy Moon

## Requisitos

- Node 24.19+ (probado con 24.19.0).
- npm 11.17+.
- ffmpeg/ffprobe 6.1+.
- Chromium de Playwright en `/home/jhona/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`. En esta máquina faltan `libnspr4`/`libnss3` del sistema; se extrajeron en `/home/jhona/.cache/cm-chromium-libs` y los scripts los usan vía `LD_LIBRARY_PATH`. Si cambias de máquina, instala las dependencias de Chromium o ajusta `CM_LD_LIBRARY_PATH`.
- `GEMINI_API_KEY` no es necesaria: el sitio no depende de imágenes generadas por IA.

## Comandos

```bash
npm install
npm run assets          # descarga 25 activos y genera logo/OG
npm run check           # astro check
npm run build           # valida contenido y manifiesto; genera rutas, renders y 404
npm run preview         # http://localhost:4321/crazymoon-web/
npm run qa              # QA con Playwright sobre el build
npm run render:spots    # 18 MP4 en public/media/spots + índice
npm run render:posters  # 14 JPG en public/media/posters + índice
```

Filtros útiles: `SPOTS=hidromiel LANGS=es FORMAT=feed npm run render:spots` y `POSTERS=socios-b2b FORMAT=vertical npm run render:posters`. Detalle en `docs/campaign-ops.md`.

## Publicación

El build usa `PUBLIC_SITE_URL` y `PUBLIC_BASE` (por defecto `https://cordiamedia-coder.github.io` y `/crazymoon-web`).

Repo: `https://github.com/cordiamedia-coder/crazymoon-web`
Preview: `https://cordiamedia-coder.github.io/crazymoon-web/`
Vercel: `https://crazymoon-web.vercel.app/` (base `/`, deploy temporal mientras se recupera Hostinger)

El deploy usa la rama `gh-pages` (Pages configurado con `source.branch=gh-pages`, `source.path=/`). El token de `gh` de esta máquina no tiene scope `workflow`, por lo que el workflow de Actions no se pudo subir; la rama `gh-pages` evita esa dependencia. Si se recupera el scope, se puede volver a Actions.

```bash
npm run deploy:pages   # build + push de dist a gh-pages
gh api repos/cordiamedia-coder/crazymoon-web/pages/builds/latest --jq .status
```

Para cambios de contenido: `npm run build && npm run qa`, luego `npm run deploy:pages`. La rama `gh-pages` contiene solo el artefacto estático; `main` contiene el código.

Si el repo no existiera:

```bash
gh repo create cordiamedia-coder/crazymoon-web --public --source=. --push
gh api --method POST repos/cordiamedia-coder/crazymoon-web/pages -f 'source[branch]=gh-pages' -f 'source[path]=/'
```

## Endpoint B2B en Hostinger (PHP)

El formulario de `/socios/` hace `POST {base}/api/b2b-lead`. En Hostinger no corre la función serverless de Vercel, así que se publica `public/api/b2b-lead.php` (mismas reglas de validación que `server/b2b-lead.mjs`: honeypot, `elapsedMs < 1500`, rate-limit 5/10 min por IP, CORS). `.htaccess` reescribe `api/b2b-lead` → `api/b2b-lead.php`.

- **Config fuera de `public_html`:** `~/leads/b2b-config.php` (0600) con `lead_to`, `smtp_user`, `smtp_pass`, `telegram_token`, `telegram_chat`. Sin ese archivo cae a `mail()` de Hostinger (no sirve para Gmail: el dominio no tiene SPF/DKIM).
- **Correo:** por SMTP de Gmail (`smtp.gmail.com:587`, STARTTLS + AUTH LOGIN) con contraseña de aplicación; plantilla HTML de marca con botones de WhatsApp/correo. Cae en `cordiamedia@gmail.com`.
- **Aviso instantáneo:** Telegram (`notifyTelegram`), chat de Jhona.
- **Registro:** cada lead se añade a `~/leads/b2b-leads.jsonl` (fuera de `public_html`).
- **Probar a mano:** `curl -s -X POST -H 'Content-Type: application/json' -d '{"name":"Prueba","company":"X","businessType":"bar-restaurante","city":"Tijuana","email":"a@b.com","phone":"6641234567","consent":true,"elapsedMs":4000}' https://luxnovalab.shop/crazymoon/api/b2b-lead` → `{"ok":true,"mailed":true,"via":"smtp","telegram":true}`.
- **Si el correo falla:** revisa `~/leads/b2b-config.php` (código de aplicación revocado = `235` error de auth) y `~/.logs/mail.log`.

## Cambios de contenido

- **Cervezas:** `src/data/beers.json` (nombre, ABV/IBU, ingredientes, imagen, link de tienda). La NEIPA debe mantener `abv: null` hasta que el cliente publique el dato.
- **Menú:** `src/data/menu.json`; `scripts/validate-content.mjs` rechaza precios no enteros.
- **Textos de página:** `src/data/pages.json`; etiquetas de UI en `src/data/ui.json`.
- **Horario, teléfono, dirección, social:** `src/data/site.ts`.
- **Tienda:** el sitio enlaza a `crazymoon.com.mx/store/...`; al migrar el carrito, actualiza `storeUrl` en `beers.json` y `site.store`.

## Corte de dominio (cuando el cliente apruebe)

1. Congelar contenido y correr `npm run qa` + `npm run build`.
2. Publicar Pages y revisar en móvil/desktop con el dominio de preview.
3. En Wix, exportar cualquier página legal vigente y decidir si se migra o se deja enlazada.
4. Cambiar DNS del dominio a GitHub Pages (A/AAAA o CNAME según el caso). Mantener Wix activo para la tienda hasta que exista reemplazo.
5. Actualizar `PUBLIC_SITE_URL` y `PUBLIC_BASE` si el sitio pasa a la raíz del dominio; volver a publicar.
6. Verificar canonical, `hreflang`, sitemap y 404 en el dominio final.

## Qué no se migró

- Carrito, pagos, envíos e inventario (siguen en Wix).
- Blog y noticias.
- Aviso de privacidad y términos: se enlazan al Wix actual.
- Analítica y pixels: el sitio nuevo no carga GTM, Meta Pixel ni cookies de terceros.

## Notas de calidad

- Edad: overlay 18+ en todas las páginas, contenido indexable debajo.
- Accesibilidad: landmarks, skip link, foco visible, contraste, `prefers-reduced-motion`, menú móvil con `<dialog>`.
- Rendimiento: HTML estático, JS de escenas bajo demanda (~1–3 KB gzip por escena), imágenes AVIF/WebP responsive.
- Videos: silenciosos por diseño (social autoplay). Si se requiere audio, se añade pista con licencia y se re-muxea.
