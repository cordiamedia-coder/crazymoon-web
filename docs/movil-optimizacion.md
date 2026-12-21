# Crazy Moon — mega optimización móvil (loop CO-030, 20 dic 2026)

**Dónde:** https://luxnovalab.shop/crazymoon/ · preview: https://cordiamedia-coder.github.io/crazymoon-web/
**Repo:** `cordiamedia-coder/crazymoon-web`, rama `main` (commit final `49e3933`).
**Cómo:** hparch-1 implementa, phone1 audita en navegador real a 390×844 (tres rondas).

## Puntuación de phone1

| Ronda | Nota | Qué dijo |
|---|---:|---|
| 1 (antes) | **7.0** | toques <44, microtipografía decorativa, rejilla sin nombres, pin de 2.4 pantallas, typo «multiflor», «Tienda» 404 |
| 2 | **8.6** | piso tipográfico y toques resueltos; faltan links cortos del footer, NEIPA sin ABV, home solo 148 px más corta |
| 3 | **9.0** | «el build móvil ya está para publicar»; solo quedaba la entrada lenta del titular (corregida) |
| 4 (en vivo) | **9.0** | confirma que producción ya trae todo; sin errores de carga; único P1: ABV de NEIPA (no publicado por la marca) |
| 5–6 | **9.2** | tras preload de fuentes: arrancan a ~290 ms en vez de ~890 ms, CLS 0 |
| 7 | **9.3** | bloque 03 tipográfico: «rompe la repetición y se ve de estudio» |

## Qué cambió

**Toques (objetivo 44×44, medido en 9 páginas: 0 controles por debajo)**
- EN, hamburguesa, cerrar menú: 44×44. Flechas del carrusel 48, dots del carrusel con área invisible de 44 (el punto sigue siendo 9 px).
- Links del footer (nuevo bloque mostaza y Footer componente), `link-arrow`, breadcrumb, tabs de menú, checkbox de consentimiento y `.b2b-link`: mínimo 44 de alto y 44 de ancho.
- Menú móvil: nuevo acceso «00 · Inicio» arriba de 01 Cervezas.

**Tipografía (piso real de 12.5 px, medido: 0 textos de UI < 12 px en 9 páginas)**
- Todos los `font-size` por debajo de 0.78rem (≈12.5 px) subidos a 0.78rem en 14 archivos; eyebrows, stats, specs y botones incluidos.
- Resultado: eyebrow, mono, botones y `pill` quedan todos en 0.78rem.

**Hero**
- Cabe exacto en 844 px (antes 966→882): la lata del hero se reduce a `min(74%, 300px)`, el h1 a `clamp(2.4rem, 11.6vw, 3.8rem)`, los chips quedan en una línea y «Desliza» se oculta en móvil.
- La entrada de SplitText pasa de 1.2 s con 22 ms/letra a **0.75 s con 9 ms** → titular completo antes de 1.5 s.

**Rejilla de 6 latas** — cada lata muestra **nombre + ABV + estilo** (Fraunces + mono) y la NEIPA (sin ABV publicado) ya no muestra «— ·». El bloque dejó de ser `aria-hidden` (ahora es contenido legible).

**Rotura de la repetición (estética)**
- Bloque 03 «Paciencia» ya no repite la lata: ahora es una **composición tipográfica** con «11.5%» gigante en óxido, anillo, número 03 de fondo y leyenda «Lata 355 ml · en copa de 90–120 ml». Los bloques 01 y 02 siguen con lata;

**Recorrido**
- Home 8,423 → **7,822 px** (−600, antes de la ronda 2 eran 8,616).
- Pin 240vh → **128vh** (1,080 px, −29 % → antes 2,026).
- Bloque statement 1,398 → **1,197 px** (proof en 3 columnas en móvil).

**Ruido / texturas (variaciones, sin peticiones extra: data-URI)**
- `--grain-fine` (140 px, opacidad .06) en el `body::after` con `mix-blend-mode: soft-light`.
- `--fx-grain-2` (180 px, baseFrequency .55) alternando en 4 de las 9 secciones → las secciones ya no usan el mismo grano.
- `--grain-fiber` (fibras horizontales) en el bloque naranja final y en el footer mostaza.
- `--brass-brush` (rayas de 1px cada 4px) en `.rule` (divisores) → latón cepillado.
- Age gate: tarjeta con grano grueso + halo cálido y logo 84→104 px.

**Datos / enlaces**
- `site.store` al listado válido de la tienda (`/store/c1/Featured_Products.html`, 200) → se acabó el 404 de «Tienda».
- `beers.json`: «Miel multiflor» → **multifloral** (ficha de hidromiel).

**Rendimiento (extra, tras la ronda 5)**
- Preload de las 3 fuentes críticas (Fraunces normal/italic, Space Grotesk) en `<head>` → CLS 0.049→**0** en 4G simulado; LCP ≈1.8–2.0 s con 4G + CPU 2×. `fetchpriority="high"` + `loading="eager"` en la lata del hero.
- `grep preload` en vivo: 3 `<link rel="preload" as="font">`.

**Rendimiento medido (local, sin comprimir)**: 19 peticiones, 371 KB, load 857 ms a 390 px DPR 2; en Hostinger 0.30 s TTFB.

## Pendiente / decisión del dueño
- «100+ cuentas» (home) vs «60+» (sitio viejo) — no se tocó el número; decidir cuál es el correcto.
- «Tienda» y «Términos» abren el sitio viejo de Wix (200, otro diseño) hasta que haya tienda/legales nuevos.
- Imágenes de lata a ~270 px naturales: servir 2× requiere que el cliente mande PNG de mayor resolución.
- Arreglar cupo del carrusel si en el futuro hay >6 estilos (los dots caben).
