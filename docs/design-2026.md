# Diseño 2026 — Conversión, publicación, visual y campaña

Estado: validado (2026-12-16) e **implementado** (rebanadas 1–3 publicadas; 2026-12-18).
Producción actual: https://crazymoon-web.vercel.app/ (`main` en `cordiamedia-coder/crazymoon-web`).

## Entendimiento

- **Qué:** evolucionar el sitio flagship de Crazy Moon (Astro 5 estático, ES/EN) en 4 frentes ordenados: conversión → publicación/lanzamiento → renovación visual → operación de campaña.
- **Por qué:** convertir más leads de hidromiel y B2B, publicar en un entorno controlado (Vercel) mientras se recupera Hostinger, subir el nivel visual y operar campaña sin fricción.
- **Para quién:** compradores de hidromiel, socios B2B (hoteles, bares, distribuidores) y el equipo de Crazy Moon que actualiza contenido/campaña.
- **Conversión:** hidromiel → WhatsApp con mensaje precargado; B2B → formulario nativo con Resend vía función serverless en Vercel; medición con GA4 y banner de consentimiento.
- **Publicación:** Vercel ahora; destino final `https://luxnovalab.shop/crazymoon/` (o `crazymoon.luxnovalab.shop` + carpeta si falla), pendiente de acceso SSH/hPanel a Hostinger.
- **Visual:** pulido sobre la dirección actual, base extensible para probar después nueva dirección/secciones/rediseño; experiencia Fizzi (lata 3D con scroll) como home, implementada como isla Astro + Three.js, sin Next.js/Prismic.
- **Campaña:** más piezas, pipeline operable y contenido de campaña en el sitio, en ese orden.
- **No-goals:** no se reconstruye e-commerce (sigue en Wix), no se migra a Next.js/Prismic, no se inventa ABV de NEIPA, no se generan imágenes con IA.

## Supuestos (NFR)

- **Rendimiento:** HTML estático; 3D con carga diferida, `prefers-reduced-motion` y fallback estático sin layout shift cuando no hay WebGL.
- **Escala:** tráfico bajo/medio (cientos–miles de visitas/mes), sin cuentas ni base de datos.
- **Seguridad/privacidad:** formulario con validación, honeypot y rate limit básico; envío solo por correo vía Resend, sin almacenamiento propio; GA4 solo tras consentimiento; sin Meta Pixel.
- **Confiabilidad:** `check`, `build` y `qa` antes de publicar; deploy Vercel con rollback por deployment.
- **Mantenimiento:** contenido en `src/data`, piezas de campaña regenerables por comandos documentados (`docs/campaign-ops.md`).

## Preguntas abiertas (no bloquean diseño)

- GA4 Measurement ID (`PUBLIC_GA4_MEASUREMENT_ID`) y enlace legal definitivo del banner.
- Cuenta/dominio de Resend (remitente verificado) y correo destino B2B (`RESEND_API_KEY`, `B2B_TO_EMAIL`, `B2B_FROM_EMAIL`) en Vercel.
- Acceso a Hostinger para publicar en `luxnovalab.shop/crazymoon/`.
- Arte/UV para la lata 3D (se resolvió con lata procedural + label generado en canvas; el arte real puede sustituirlo).
- Texto legal: página propia provisional publicada (`/aviso-de-privacidad/`, `/en/privacy/`); Wix se conserva hasta el corte.

## Enfoque elegido

**A. Evolución incremental sobre Astro.** Piezas aisladas y verificables por frente; sin sistema de temas/packs completo ni app separada (YAGNI).

## Registro de decisiones

| Decisión | Alternativas descartadas | Razón |
|---|---|---|
| Orden 1→4 | Todo en paralelo | Prioriza conversión y publicación medible |
| Hidromiel WhatsApp + B2B form nativo | Todo WhatsApp / formulario único | Menor fricción por audiencia |
| Resend + serverless Vercel | Formspree / otro servicio | Control, correo propio y Vercel ya disponible |
| GA4 con consentimiento | Sin analítica / cookieless | Elección del usuario; reemplaza decisión previa de no analítica |
| Deploy temporal en Vercel | Solo GitHub Pages | Hostinger sin acceso SSH vigente; Vercel autenticado |
| Destino final `luxnovalab.shop/crazymoon/` | `crazymoon.com.mx` | Indicación del usuario; Wix conserva tienda/legales |
| Lata 3D Fizzi como isla Astro + Three.js | Migrar a Next.js/Prismic | Conserva stack estático y SEO |
| Pulido visual con base extensible | Rediseño inmediato | Permite probar opciones 2/3/4 después |
| Enfoque A incremental | Packs temáticos / app de campaña | Menor complejidad y riesgo |
| Experiencia Fizzi como home (`/`, `/en/`) | Mantenerla solo en `/hidromiel/` | Indicación del usuario; `/hidromiel/` y `/en/mead/` redirigen al home preservando UTM/hash |
| Three.js puro (isla `Can3D`) | React Three Fiber | Menos bundle y dependencias; encaja con Astro estático |
| Lata procedural (geometría + label en canvas) | GLTF externo / solo PNG 271 px | Forma realista (cuerpo, hombro, borde, tapa con lengüeta) sin depender de arte de baja resolución |
| `api/b2b-lead.mjs` en raíz de Vercel | Adaptador Astro Vercel | El sitio sigue 100% estático (`output: 'static'`); solo la función es serverless |
| Movimiento amortiguado por tiempo (`dt`) | Lerp por frame | Independiente del framerate; scroll, 3D y secciones con inercia |
| Burbujas del hero en el bloque visual bajo 1000 px | Ocultarlas del todo | Mantiene ambiente sin invadir el texto en móvil/tablet |
| Manifiesto de campaña en `src/data/campaign.json` | Código por pieza | Filtros `SPOTS`/`POSTERS`/`LANGS`/`FORMAT` y validación en build |

## Diseño final

### 1. Arquitectura y despliegue

- `astro.config.mjs` toma `PUBLIC_SITE_URL` y `PUBLIC_BASE`: Vercel base `/`, GitHub Pages `/crazymoon-web`, Hostinger `/crazymoon`; enlaces internos vía `src/lib/paths.ts`.
- Salida estática (`output: 'static'`); único endpoint serverless `api/b2b-lead.mjs` (Vercel Functions) que reutiliza `server/b2b-lead.mjs`.
- Variables en Vercel: `RESEND_API_KEY`, `B2B_TO_EMAIL`, `B2B_FROM_EMAIL` (función); `PUBLIC_GA4_MEASUREMENT_ID` y `PUBLIC_LEAD_ENDPOINT` (build, opcional la segunda).
- Capas: `src/components/conversion/` (`WhatsAppCta`, `B2bForm`), `src/components/consent/ConsentAnalytics.astro`, `src/components/visual/` (`Can3D`, `CircleText`, `SplitText`) + `src/scripts/three/can.ts`, `src/theme/tokens.css`, `src/data/campaign.json` + `src/lib/campaign.ts`.
- Deploy: push a `main` + `vercel deploy --prod` (con `gh-pages` de GitHub Pages intacto como alternativa).

### 2. Conversión y medición

- `WhatsAppCta`: número y mensaje precargado por contexto e idioma, con origen de página; funciona sin JS; evento `cta_whatsapp_click` solo con consentimiento.
- `B2bForm` en `/socios`: nombre, empresa, rol, ciudad, correo, teléfono, volumen, mensaje y checkbox de aviso de privacidad; validación cliente/servidor, honeypot y tiempo mínimo; estados de éxito/error y fallback a WhatsApp/correo.
- `/api/b2b-lead`: valida, aplica rate limit básico por IP, envía HTML+texto vía Resend con `reply_to` y responde JSON (`VALIDATION`, `RATE_LIMITED`, `SEND_FAILED`); 503 si falta configuración.
- Banner de consentimiento propio (`localStorage`), enlace a aviso de privacidad (`/aviso-de-privacidad/`, `/en/privacy/`); GA4 se inyecta solo con aceptación; eventos: `cta_whatsapp_click`, `b2b_form_start`, `b2b_form_submit`, `b2b_form_error`, `store_click`, `can_3d_interact`. Sin `PUBLIC_GA4_MEASUREMENT_ID` no hay banner ni script.

### 3. Renovación visual y lata 3D

- Tokens en `src/theme/tokens.css` (color, tipografía, espaciado, radio, easing `--ease`/`--ease-silk`, duraciones); paleta unificada ink/bone/brass/moon/rust en todo el home y secciones.
- Home como experiencia tipo Fizzi (`src/views/Home.astro`): hero con `Can3D`, latas laterales, burbujas y texto circular; statement “Seis lunas” con las 6 latas en cuadrícula ordenada; ticker; sección pinneada de 3 pasos (miel, levadura, paciencia) con palabra gigante y lata; carrusel de 6 productos; bloques alternados de ingredientes; tarjeta B2B; declaración final; footer brass.
- `Can3D` (`src/components/visual/Can3D.astro` + `src/scripts/three/can.ts`): Three.js puro con geometría procedural (cuerpo, hombro, borde, tapa con lengüeta) y label dibujado en canvas; rotación/flotación por scroll y puntero con damping por tiempo; carga diferida al entrar en viewport; fallback a imagen existente con `prefers-reduced-motion`, sin WebGL o error de chunk.
- Movimiento: progreso de scroll con amortiguación exponencial (`dt`) en un solo rAF; ambientales lentos (burbujas, órbitas, marquee, anillos, blobs); carrusel con cruce de ~1.1 s y `@property --accent`; reveals y SplitText suaves.
- Composición: palabras de fondo escaladas a viewport (`clamp` + `vw`), carrusel sin solapes, sección final contenida, y bajo 1000 px las burbujas del hero se ocultan del fondo y se dibujan alrededor de la lata dentro del bloque visual.

### 4. Operación de campaña

- Manifiesto `src/data/campaign.json`: `campaign`, `baseUrl`, `formats` (`vertical` 9:16 1080×1920, `feed` 4:5 1080×1350, `horizontal` 16:9 1920×1080), `spots[]` (escena, duración, formatos, idiomas, prioridad, uso, copy con beats y CTA) y `posters[]` (`product` o `campaign`, tema, QR, copy).
- `render:spots` y `render:posters` leen el manifiesto con filtros `SPOTS`/`POSTERS`/`LANGS`/`FORMAT`; `validate-content.mjs` valida en build; salida en `public/media/` e índice `public/media/index.json`. Entregables actuales: 4 spots (18 renders) y 8 posters (14 renders).
- Contenido de campaña: la experiencia de hidromiel es el home (`/`, `/en/`); `/hidromiel/` y `/en/mead/` redirigen preservando query/hash. `/socios/` conserva CTA y formulario B2B. Documentación de operación en `docs/campaign-ops.md`.

### 5. Errores, casos límite y pruebas

- Formulario: doble envío, honeypot, campos vacíos/largos, sin red, API ausente, fallo de proveedor; fallback a WhatsApp/correo.
- Pruebas: unitarias (`npm test`: validador/armado de correo y manifiesto de campaña); QA Playwright (`npm run qa`) con rutas, redirects con UTM, formulario (estados), consentimiento GA4 (ausencia/presencia de requests), 3D, carrusel, pin, móvil, reduced-motion, renders animados y capturas.
- Build: `astro check`, `build` con validación de contenido/manifiesto y SEO por base, `qa` antes de publicar.
- Entrega en rebanadas verticales, todas publicadas:
  1. `6271fcc` conversión, consentimiento, privacidad y deploy Vercel.
  2. `38026c0` tokens, pulido visual y lata 3D.
  3. `a8e369d` manifiesto, piezas multi-formato y operación de campaña.
  4. Evolución: `5632577` experiencia Fizzi en `/hidromiel/` → `7dd29f9` pasa a home con redirects → `7014403` lata realista, paleta unificada y más movimiento → `0aef3ab` composición/tipografía/scroll → `cc63a46` suavizado global → `be18b5e` burbujas fuera del texto en móvil.

## Verificación en producción (2026-12-18)

- `npm run check`: 0 errores, 0 warnings, 0 hints.
- `npm test`: 12/12.
- `npm run build`: 65 páginas.
- `npm run qa`: PASS — 30 rutas de contenido, 18 renders de spots, 14 renders de posters, 32 assets de campaña.
- Producción `https://crazymoon-web.vercel.app/`: home 200, lata 3D montada, carrusel operativo, redirects con UTM, sin errores de consola; burbujas móviles verificadas fuera de `.fx-hero__copy`.
