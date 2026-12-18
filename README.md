# Crazy Moon — sitio insignia

Sitio bilingüe (ES/EN) para Cervecería Crazy Moon, construido con Astro 5 estático: home como experiencia interactiva tipo Fizzi (lata 3D en Three.js, scroll pinneado, carrusel de productos), conversión (WhatsApp para hidromiel, formulario B2B con Resend y GA4 con consentimiento), campaña parametrizada por manifiesto y páginas de privacidad. 65 páginas en build.

## Stack

- Astro 5 (salida estática) + TypeScript (`astro check`).
- Three.js para la lata 3D del hero (carga diferida, fallback sin WebGL/móvil/reduced-motion).
- Canvas2D/SVG propios para escenas y motion graphics.
- `astro:assets` + sharp para imágenes responsive.
- Playwright + ffmpeg para spots y posters.
- Resend vía función serverless de Vercel para el formulario B2B.

## Arranque

```bash
npm install
npm run assets
npm run dev        # http://localhost:4321/crazymoon-web/
```

Build, QA y pruebas:

```bash
npm run check
npm run build
npm run preview
npm run qa
npm test           # test:lead + test:campaign
```

## Estructura

```
src/
  data/         beers, menu, pages, ui, site, campaign, landings (fuente de verdad)
  layouts/      BaseLayout (SEO, age gate, nav/footer)
  components/   UI compartida
    visual/     Can3D, SplitText, CircleText
    conversion/ WhatsAppCta, B2bForm
    consent/    ConsentAnalytics (GA4)
  views/        una vista por tipo de página (Home, Beers, Partners, Privacy…)
  lib/          i18n, paths, campaign
  scripts/      escenas + montaje
  pages/
    [...path].astro        rutas ES/EN de contenido
    hidromiel.astro        redirige al home (preserva query/hash; compatibilidad)
    en/mead.astro          redirige a /en/
    404.astro
    render/[spot]/[lang]   renders de spots
    render/poster/[slug]   renders de posters
api/            función serverless b2b-lead.mjs (Resend)
server/         servidor local equivalente para pruebas
scripts/        assets, validación, render, QA, deploy de Pages
docs/           design-2026, decisions, campaign, campaign-ops, handoff, foda, research, rea-audit, critique
```

## Contenido y campaña

- Los precios, ABV/IBU, horarios y links de tienda viven en `src/data/*.json` y `src/data/site.ts`; `npm run build` valida integridad antes de compilar. La NEIPA no publica ABV; no se inventa.
- `src/data/campaign.json` declara las piezas de campaña: 4 spots (18 renders MP4) y 8 posters (14 renders JPG) en `public/media/`; el índice va en `public/media/index.json`. Operación y comandos: `docs/campaign-ops.md`.

## Variables de entorno

- Función serverless (Vercel): `RESEND_API_KEY`, `B2B_TO_EMAIL`, `B2B_FROM_EMAIL`.
- Cliente/build: `PUBLIC_GA4_MEASUREMENT_ID` (sin él no aparece el banner de consentimiento), `PUBLIC_LEAD_ENDPOINT`.
- Publicación: `PUBLIC_SITE_URL` y `PUBLIC_BASE` (por defecto `/` en Vercel y `/crazymoon-web` en GitHub Pages).

## Publicación

- **Vercel (producción)**: https://crazymoon-web.vercel.app/ — build automático desde `main` (base `/`, función `/api/b2b-lead`).
- **GitHub Pages**: https://cordiamedia-coder.github.io/crazymoon-web/ — build publicado en la rama `gh-pages` con `npm run deploy:pages` (base `/crazymoon-web`).
- El dominio `crazymoon.com.mx` y la tienda siguen en Wix hasta el corte documentado en `docs/handoff.md`. El diseño vivo y las decisiones están en `docs/design-2026.md`.

## Créditos

Fotografía, latas y marca: Cervecería Crazy Moon. Código y dirección de arte: nuevo sitio 2026.
