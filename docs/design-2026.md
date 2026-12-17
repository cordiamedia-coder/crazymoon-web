# Diseño 2026 — Conversión, publicación, visual y campaña

Estado: validado en brainstorming (2026-12-16). Implementación pendiente.

## Entendimiento

- **Qué:** evolucionar el sitio flagship de Crazy Moon (Astro 5 estático, ES/EN) en 4 frentes ordenados: conversión → publicación/lanzamiento → renovación visual → operación de campaña.
- **Por qué:** convertir más leads de hidromiel y B2B, publicar en un entorno controlado (Vercel) mientras se recupera Hostinger, subir el nivel visual y operar campaña sin fricción.
- **Para quién:** compradores de hidromiel, socios B2B (hoteles, bares, distribuidores) y el equipo de Crazy Moon que actualiza contenido/campaña.
- **Conversión:** hidromiel → WhatsApp con mensaje precargado; B2B → formulario nativo con Resend vía función serverless en Vercel; medición con GA4 y banner de consentimiento.
- **Publicación:** Vercel ahora; destino final `https://luxnovalab.shop/crazymoon/` (o `crazymoon.luxnovalab.shop` + carpeta si falla), pendiente de acceso SSH/hPanel a Hostinger.
- **Visual:** pulido sobre la dirección actual, base extensible para probar después nueva dirección/secciones/rediseño; experiencia Fizzi (lata 3D con scroll) como isla Astro + Three.js, sin Next.js/Prismic.
- **Campaña:** más piezas, pipeline operable y contenido de campaña en el sitio, en ese orden.
- **No-goals:** no se reconstruye e-commerce (sigue en Wix), no se migra a Next.js/Prismic, no se inventa ABV de NEIPA, no se generan imágenes con IA.

## Supuestos (NFR)

- **Rendimiento:** HTML estático; 3D con carga diferida, ≤250 KB gzip de JS nuevo, `prefers-reduced-motion` y fallback estático en móvil de gama baja.
- **Escala:** tráfico bajo/medio (cientos–miles de visitas/mes), sin cuentas ni base de datos.
- **Seguridad/privacidad:** formulario con validación, honeypot y rate limit básico; envío solo por correo vía Resend, sin almacenamiento propio; GA4 solo tras consentimiento; sin Meta Pixel.
- **Confiabilidad:** `check`, `build` y `qa` antes de publicar; deploy Vercel con rollback por deployment.
- **Mantenimiento:** contenido en `src/data`, piezas de campaña regenerables por comandos documentados.

## Preguntas abiertas (no bloquean diseño)

- GA4 Measurement ID y enlace legal del banner.
- Cuenta/dominio de Resend (remitente verificado) y correo destino B2B.
- Nombre del proyecto Vercel y alias temporal.
- Arte/UV para la lata 3D (PNG actuales ~271 px).
- Texto legal: páginas propias provisionales o enlaces a Wix hasta el corte.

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

## Diseño final

### 1. Arquitectura y despliegue

- `astro.config.mjs` toma `PUBLIC_SITE_URL` y `PUBLIC_BASE`: Vercel base `/`, Hostinger base `/crazymoon`; enlaces internos vía helper existente.
- Adaptador Vercel con todo prerenderizado salvo `/api/b2b-lead` (única función serverless).
- Variables en Vercel: `RESEND_API_KEY`, `B2B_TO_EMAIL`, `B2B_FROM_EMAIL`, `GA4_MEASUREMENT_ID`.
- Capas nuevas: `src/components/conversion/`, `src/components/consent/`, `src/scripts/three/` + `Can3D`, `src/theme/`, manifiesto de campaña en `src/data/`.
- Sin backend persistente; `gh-pages` intacto; `main` es la fuente.

### 2. Conversión y medición

- `WhatsAppCta`: número y mensaje precargado por contexto e idioma, con origen de página; funciona sin JS.
- `B2bForm` en `/socios` y landing B2B: campos de contacto, negocio, volumen, mensaje y aviso de privacidad; validación cliente/servidor, honeypot y tiempo mínimo.
- `/api/b2b-lead`: valida, aplica rate limit básico por IP, envía HTML+texto con `reply_to` y responde JSON (`VALIDATION`, `RATE_LIMITED`, `SEND_FAILED`).
- UI con estados de éxito/error y fallback a WhatsApp/correo.
- Banner de consentimiento propio (`localStorage`); GA4 se inyecta solo con aceptación; eventos: `cta_whatsapp_click`, `b2b_form_start`, `b2b_form_submit`, `b2b_form_error`, `store_click`, `can_3d_interact`. Sin Measurement ID no hay banner ni script.
- Enlace a aviso de privacidad propio provisional; Wix se conserva hasta el corte.

### 3. Renovación visual y lata 3D

- Tokens actuales extraídos a `src/theme/tokens.css` sin cambio visual; pulido de jerarquía, ritmo vertical, estados y transiciones respetando `prefers-reduced-motion`.
- `Can3D`: isla Three.js/R3F del producto héroe con rotación/flotación ligada a scroll y puntero; logo/texto circular y text splitter como piezas CSS/SVG.
- Carga dinámica al entrar en viewport con WebGL; fallback a imagen WebP actual en móvil gama baja/`prefers-reduced-motion`/sin WebGL, sin layout shift.
- Si el arte ~271 px no basta, lata estilizada con logo y paleta (sin IA); PNG actuales como fallback.

### 4. Operación de campaña

- Manifiesto `src/data/campaign.json` (id, escena, duración, formatos 9:16 / 4:5 / 16:9, idiomas, texto, CTA).
- `render:spots` y `render:posters` leen el manifiesto con filtros `SPOTS`, `LANGS`, `FORMAT`, validan antes de ejecutar y emiten índice de entregables.
- Piezas nuevas priorizadas en hidromiel y B2B; posters con tokens del sitio; documentación en `docs/`.
- Landings de campaña `/hidromiel/` y `/socios/` (+ EN) generadas desde datos, con CTA y UTM documentadas; si no aportan diferencia, se enriquece la página existente. Ajuste posterior: la experiencia de hidromiel inspirada en Fizzi pasó a ser el home (`/` y `/en/`) y `/hidromiel/` redirige al home preservando UTM.

### 5. Errores, casos límite y pruebas

- Formulario: doble envío, honeypot, campos vacíos/largos, sin red, API ausente, fallo de proveedor.
- Pruebas: unitarias del validador y armado de correo; endpoint local/preview; envío real controlado con Resend.
- GA4/consentimiento: Playwright verifica ausencia de requests a googletagmanager antes de aceptar y presencia después.
- 3D: fallback sin WebGL/reduced-motion/móvil; pausa fuera de viewport; prueba visual contra `preview` + `qa`.
- Build: `astro check`, `build` con validación de contenido y SEO por base, `qa` antes de publicar.
- Entrega en rebanadas verticales: (1) base configurable + Vercel + conversión + GA4; (2) tokens/pulido + lata 3D; (3) manifiesto/piezas + landings. Cada una publicada antes de la siguiente.
