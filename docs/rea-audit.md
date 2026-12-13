# Auditoría del sitio actual (REA + evidencia HTTP)

Fecha: 12 de diciembre de 2026. Objetivo: inventariar el sitio Wix antes de reconstruirlo, sin modificar el origen.

## Método

1. Descarga directa de la portada y páginas clave con `curl`, guardando HTML para conteo.
2. Lectura de `robots.txt`, `sitemap.xml` y cabeceras HTTP.
3. Intento de attach CDP con Chromium headless para `rea_list_browser_targets` / `rea_inspect_web_page` / `rea_analyze_web_bundle`.
4. Si el attach falla, se conserva la evidencia HTTP y se documenta el fallo; el build no se bloquea.

## Hallazgos verificados

| Métrica | Valor |
|---|---|
| Peso HTML de portada | 130,043 bytes |
| Etiquetas `<script>` en portada | 36 |
| Scripts externos | 2 (`googletagmanager.com`, `app.multilanguage.xyz`) |
| Meta Pixel | `339003229180830` |
| Stripe | referencias presentes en el HTML |
| Cookies de borde | `__cf_bm` (Cloudflare), HttpOnly, Secure |
| URLs en sitemap | 107 |
| Título de portada | “Inicio” |
| `lang` declarado | `en` en páginas en español |

## Terceros y privacidad

- Google Tag Manager `G-FM75Y2RJ41`.
- Meta Pixel con `PageView`.
- `app.multilanguage.xyz` para el selector de idioma.
- No se observaron cookies de analítica propias; el sitio nuevo elimina GTM, Meta y Stripe del frontend.

## Arquitectura de información

- Duplicados: `/` (EN) vs `/inicio.html` (ES); `/tap-rooms.html` vs `/tap-rooms1.html`; `/industria.html` vs `/industry.html`; `/contacto.html` vs `/contact-us.html`.
- Legado: `/club_lunatico_v1.html`, `/inversores_edited.html`, `/micro_details.html`, tiendas con IDs inconsistentes (`/store/c8/Featured_Produicts.html`).
- Navegación principal: Inicio, La Cerveza, Encuéntranos en, Contacto (General/Industria), Club Lunático. El menú y los tap rooms no están en la navegación superior, sí en el footer.

## Activos

- Latas: 271–279 px cuadrados, PNG con transparencia.
- Logo: GIF 152×104.
- Fotos de tap room: 622–1158 px de ancho; algunas son capturas de pantalla con texto (“¡Muy pronto!”), no fotografía útil.
- El sitio no publica fichas técnicas descargables; el catálogo enlaza a un PDF de 2023.

## Conclusión

La reconstrucción está justificada por peso, duplicación, i18n rota, falta de age gate y ausencia de datos estructurados. La nueva arquitectura elimina terceros, unifica ES/EN y expone el canal B2B.

## Evidencia REA (attach real)

Se lanzó Chromium headless con CDP y se inspeccionó la portada:

- Endpoint: `http://127.0.0.1:9222`
- Target: `5FB9E5573B162BEC595A1FDDA30008B4` (`https://www.crazymoon.com.mx/inicio.html#/`)
- Evidence: `ev_c41055530bd1e4c0e08c2231c3285415f56454af1cc47a37b9805fdb687115ea`
- Resultado normalizado: 25 scripts en el DOM (todos mismo origen), 28 recursos, 0 workers, 3 eventos de consola, 0 requests observados después del attach.
- Límites: la observación empieza al conectar; no conserva headers, cuerpos, cookies, almacenamiento ni payloads. La actividad previa al attach no está disponible.

Reproducir:

```bash
LD_LIBRARY_PATH=$HOME/.cache/cm-chromium-libs/usr/lib/x86_64-linux-gnu \
  $HOME/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome \
  --headless=new --no-sandbox --remote-debugging-port=9222 \
  --user-data-dir=/tmp/cm-rea https://www.crazymoon.com.mx/inicio.html
```

```bash
mcp__rea_list_browser_targets http://127.0.0.1:9222 --allowed-origins https://www.crazymoon.com.mx
mcp__rea_inspect_web_page http://127.0.0.1:9222 <target_id> --allowed-origins https://www.crazymoon.com.mx --observation-ms 1500
```

La diferencia entre “2 scripts externos” (curl) y “25 scripts en DOM” (REA) es esperada: REA cuenta scripts inline y bloques del DOM; la descarga cuenta solo etiquetas `<script>`.
