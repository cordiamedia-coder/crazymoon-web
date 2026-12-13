# Crazy Moon — sitio insignia

Sitio estático bilingüe (ES/EN) para Cervecería Crazy Moon: 28 rutas de contenido, 7 escenas deterministas en Canvas/SVG, 8 spots MP4 y 6 posters de campaña.

## Stack

- Astro 5 (salida estática, sin framework UI).
- TypeScript + `astro check`.
- Canvas2D/SVG propios, sin librerías de animación.
- `astro:assets` + sharp para imágenes responsive.
- Playwright + ffmpeg para spots y posters.

## Arranque

```bash
npm install
npm run assets
npm run dev        # http://localhost:4321/crazymoon-web/
```

Build y QA:

```bash
npm run check
npm run build
npm run preview
npm run qa
```

## Estructura

```
src/
  data/         beers, menu, pages, ui, site (fuente de verdad)
  layouts/      BaseLayout (SEO, age gate, nav/footer)
  components/   UI compartida y SceneCanvas
  scripts/      escenas + montaje
  views/        una vista por tipo de página
  pages/
    [...path].astro        genera las 28 rutas ES/EN
    404.astro
    render/[spot]/[lang]   8 páginas de spot
    render/poster/[slug]   6 posters
scripts/        assets, validación, render, QA
docs/           FODA, campaña, research, handoff, auditoría, crítica
```

## Contenido

Los precios, ABV/IBU, horarios y links de tienda viven en `src/data/*.json` y `src/data/site.ts`. `npm run build` valida integridad antes de compilar. La NEIPA no publica ABV; no se inventa.

## Publicación

GitHub Pages bajo `/crazymoon-web/` (configurable con `PUBLIC_SITE_URL` y `PUBLIC_BASE`). El dominio y la tienda siguen en Wix hasta el corte documentado en `docs/handoff.md`.

## Créditos

Fotografía, latas y marca: Cervecería Crazy Moon. Código y dirección de arte: nuevo sitio 2026.
