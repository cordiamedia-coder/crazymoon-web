# Campaña — operación de piezas

La fuente de verdad de spots y posters es `src/data/campaign.json`. Los scripts, las rutas de render, el índice de entregables, el kit de distribuidor y el QA leen ese manifiesto.

## Manifiesto (`src/data/campaign.json`)

- `campaign`: identificador de campaña (ej. `2026`).
- `baseUrl`: URL pública usada en CTAs con UTM y QR (actualizar antes del corte a Hostinger).
- `formats`: formatos disponibles con `ratio`, `width` y `height`.
  - `vertical`: 9:16, 1080×1920.
  - `feed`: 4:5, 1080×1350.
  - `horizontal`: 16:9, 1920×1080.
- `spots[]`: `id`, `scene` (escena `seek(t)` de `src/scripts/scenes`), `duration`, `formats`, `langs`, `priority`, `use` y `copy.{es,en}` con `beats` (3 beats × 3 líneas) y `cta`.
- `posters[]`: `id`, `kind` (`product` o `campaign`), `formats`, `langs`, `priority`, `use`.
  - `product`: `beer` (slug de `src/data/beers.json`); el arte sale de los datos de la cerveza y conserva el archivo legado `<id>.jpg`.
  - `campaign`: `theme` (`hidromiel` o `socios`), `qr` y `copy.{es,en}` con `eyebrow`, `headline`, `subline`, `note`, `cta` y `ctaUrl` (https con `utm_source`).

Validación: `npm run build` llama a `validate-content.mjs`, que valida el manifiesto y falla con errores legibles antes de compilar.

## Renderizar

```bash
npm run render:spots    # todos los spots del manifiesto
npm run render:posters  # todos los posters del manifiesto
```

Filtros por variable de entorno (coma separada, aceptan id y formato por slug o ratio):

```bash
SPOTS=hidromiel LANGS=es FORMAT=feed npm run render:spots
SPOTS=socios LANGS=en FORMAT=16:9 npm run render:spots
POSTERS=socios-b2b,hidromiel-temporada LANGS=en FORMAT=vertical npm run render:posters
```

- Spots: `public/media/spots/<id>-<lang>-<format>.mp4` (H.264, sin audio, 30 fps).
- Posters: `public/media/posters/<id>-<lang>-<format>.jpg`; los product posters de un solo formato/idioma conservan `<id>.jpg`.
- Cada ejecución escribe `public/media/index.json` con archivo, dimensiones, duración, idioma, formato, uso, CTA y destino con UTM.
- Las rutas de render son `/render/<spot>/<lang>/<format>/` y `/render/poster/<id>/<lang>/<format>/` (noindex).

Agregar una pieza: editarla en `campaign.json` → `npm run test:campaign` → renderizar el filtro de esa pieza → `npm run check && npm run build && npm run qa`.

## Contenido de campaña en el sitio

- Home: `/` y `/en/` montan la experiencia inspirada en Fizzi (hero con lata 3D, statement con acordeón de latas, sección pinneada por scroll, carrusel de seis productos, tres bloques de ingredientes, declaración gigante y footer de marca) con CTA de WhatsApp, ficha de producto y cruce a socios; el copy de hidromiel vive en `src/data/landings.json`. Se oculta el footer estándar vía `hideFooter` en `BaseLayout`. Las rutas legadas `/hidromiel/` y `/en/mead/` redirigen al home preservando query string.
- B2B: `/socios/` y `/en/partners/` incluyen formulario nativo, CTA de WhatsApp y **kit de distribuidor** con descargas de piezas (posters y spots del manifiesto).
- El formulario B2B captura `utm_source`, `utm_medium`, `utm_campaign` de la URL, los envía en el lead y los incluye en el correo de Resend. Los eventos GA4 de CTA y formulario también llevan esas UTM.

## Taxonomía UTM

- `utm_source`: `instagram`, `facebook`, `linkedin`, `poster`, `whatsapp`, `email`, `partner`.
- `utm_medium`: `social`, `print`, `cpc`, `referral`, `email`.
- `utm_campaign`: `hidromiel-2026`, `socios-2026`, `manifiesto-2026`, `taproom-2026`.

Ejemplos:

- Instagram hidromiel: `/?utm_source=instagram&utm_medium=social&utm_campaign=hidromiel-2026` (EN: `/en/?utm_source=instagram&utm_medium=social&utm_campaign=hidromiel-2026`)
- LinkedIn B2B: `/socios/?utm_source=linkedin&utm_medium=social&utm_campaign=socios-2026`
- Poster impreso B2B (QR): `/socios/?utm_source=poster&utm_medium=print&utm_campaign=socios-2026`

Mantén los valores en minúsculas, sin acentos ni espacios. El poster `socios-b2b` imprime el QR con esa URL; si cambia el dominio final, actualiza `baseUrl` y `ctaUrl` en el manifiesto y re-renderiza los posters.
