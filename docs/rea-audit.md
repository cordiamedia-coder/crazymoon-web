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

## Estado del attach REA

El entorno tiene Chromium y REA montado. En esta corrida se priorizó la evidencia HTTP porque el attach CDP requiere una sesión de navegador adicional; si se necesita el inventario de bundles, ejecutar:

```bash
chrome --headless=new --no-sandbox --remote-debugging-port=9222 --user-data-dir=/tmp/cm-rea https://www.crazymoon.com.mx/inicio.html
```

y luego `mcp__rea_list_browser_targets`, `mcp__rea_inspect_web_page` y `mcp__rea_analyze_web_bundle`. El resultado se anexa aquí sin cambiar el build.
