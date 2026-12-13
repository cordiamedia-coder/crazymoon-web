# Registro de decisiones

| Decisión | Alternativas descartadas | Razón |
|---|---|---|
| Astro 5 estático + TypeScript, sin framework UI | React/Next, one-page en Vite | 28 rutas generadas desde datos, cero JS de framework, islas de escena, SEO/i18n nativos y deploy trivial a Pages. |
| 14 rutas por idioma (28 total) | 35 rutas con legado de Wix | Se conserva lo que vende (cervezas, tap room, menú, club, socios, historia, contacto) y se eliminan duplicados y URLs muertas. |
| Siete escenas deterministas `seek(t)` | Videos pre-renderizados embebidos | La misma escena se reproduce en vivo y se captura frame a frame para spots; una sola implementación. |
| Hidromiel como producto héroe | Una cerveza más en la retícula | Es el producto con menos competencia y el más vendible a hotelería, minibar y exportación. |
| B2B en `/socios` con cuatro segmentos | Página “Industria” genérica | El objetivo es expansión: hoteles/moteles, centros comerciales, bares/restaurantes, distribuidores/exportación. |
| Conversión por WhatsApp + correo, sin backend | Formularios con Formspree/Resend | Pages es estático; WhatsApp es el canal real en México y no pierde leads. |
| E-commerce se queda en Wix; el sitio enlaza a la tienda | Reconstruir carrito y pagos | Evita alcance de pagos, envíos e inventario; la prioridad es marca y B2B. |
| Age gate en overlay, sin bloquear el HTML | Bloqueo total del sitio | Cumple la restricción de alcohol sin ocultar contenido a buscadores. |
| Sin imágenes generadas por IA | Nano Banana 3 para stills | No hay `GEMINI_API_KEY` en el entorno; posters y OG se renderizan de forma determinista. Si se provee la key, se sustituyen sin tocar el resto. |
| Spots silenciosos | Música sintetizada con ffmpeg | El social se reproduce silenciado; una cama sintética barata resta más de lo que suma. Se puede añadir audio con licencia y re-muxear. |
| Deploy por rama `gh-pages` | GitHub Actions desde `main` | El token local de `gh` no tiene scope `workflow`; la rama evita el bloqueo y mantiene Pages funcionando. |
| Sin GTM, Meta Pixel ni Stripe en el frontend | Reutilizar los tags del sitio Wix | Privacidad, peso y menos terceros; la medición puede añadirse después con consentimiento. |
| Legales enlazados al Wix actual | Reescribir aviso y términos | Requiere revisión legal; se migran en el corte de dominio. |
| Oaxaca “próximamente”, sin dirección ni fecha | Inventar apertura | El sitio actual no publica dirección ni fecha. |
| NEIPA sin ABV/IBU | Rellenar con un valor típico | No está publicado; inventarlo rompe la trazabilidad de claims. |
