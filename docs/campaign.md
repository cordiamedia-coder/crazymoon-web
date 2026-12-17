# Campaña — Crazy Moon 2026

## Posicionamiento

**Para** personas que ya toman cerveza artesanal y socios comerciales que buscan una marca con historia, **Crazy Moon** es la cervecería de Cholula que hace estilos clásicos con obsesión y una hidromiel que no existe en otra carta, **porque** tiene producto propio, capacidad real y una identidad que no se copia.

**Promesa:** la vida sabe mejor bajo la luna.
**Prueba:** seis estilos, hidromiel 11.5% ABV, 100+ cuentas, desde 2017.
**Tono:** nocturno, cálido, directo. Nunca “el mejor”, nunca “premium” sin sustento.

## Audiencias

1. **B2B de expansión:** hoteles, moteles, centros comerciales, bares/restaurantes, distribuidores y exportación.
2. **Hidromiel:** comprador curioso de 25–45 años, turismo y regalo.
3. **Tap Room Cholula:** local, familias y visitantes de fin de semana.

## Cuatro conceptos

### 1. Bajo la luna (manifiesto)

- ES: “Nos dijeron que era una locura.” / “La vida sabe mejor bajo la luna.” / “Seis estilos. Cero fórmulas.”
- EN: “They called us crazy.” / “Life tastes better under the moon.” / “Six styles. Zero formulas.”
- Formato: spot 30 s horizontal, posters de marca, portada de sitio.

### 2. Oro de la Huasteca (hidromiel)

- ES: “No es cerveza. Es hidromiel.” / “11.5% de pura Huasteca.” / “Miel, levadura noruega y paciencia.”
- EN: “Not beer. Mead.” / “11.5% pure Huasteca.” / “Honey, Norwegian yeast and patience.”
- Formato: spot 15 s vertical, posters de producto, carrusel educativo.

### 3. La mesa de la luna (taproom)

- ES: “Llegar con hambre es parte del plan.” / “Nos vemos bajo la marquesina.” / “Cocina de humo. Cerveza de barril.”
- EN: “Arriving hungry is part of the plan.” / “See you under the marquee.” / “Smoke kitchen. Draft beer.”
- Formato: spot 15 s vertical, reels de cocina, posters de menú.

### 4. 100+ barras (B2B)

- ES: “100+ bares ya lo hacen.” / “Tu carta necesita una luna.” / “Lata, barril y maquila.”
- EN: “100+ bars already do.” / “Your list needs a moon.” / “Cans, kegs and contract brewing.”
- Formato: spot 15 s horizontal/vertical, one-pager PDF, LinkedIn.

## Copies base

**ES**
- “Cerveza hecha en México para México y el mundo.”
- “Seis estilos, un tap room y una familia que no sabe hacer las cosas a medias.”
- “Miel multifloral, levadura noruega y 11.5% ABV.”
- “Más de 100 bares y restaurantes en México ya lo hacen.”

**EN**
- “Beer made in Mexico for Mexico and the world.”
- “Six styles, one taproom, and a family that never does things halfway.”
- “Multi-flower honey, Norwegian yeast and 11.5% ABV.”
- “100+ bars and restaurants across Mexico already do.”

## Hashtags

`#CrazyMoon #CervezaArtesanal #Cholula #Hidromiel #HechoEnMéxico #BajoLaLuna`
`#CraftBeer #Mead #Cholula #DrinkLocal`

## Calendario de 4 semanas (2 publicaciones por semana)

| Semana | IG / FB | LinkedIn |
|---|---|---|
| 1 | Manifiesto 30 s + poster “La vida sabe mejor” | Presentación de marca + capacidad |
| 2 | Hidromiel 15 s + carrusel “qué es la hidromiel” | Caso de hidromiel para hotelería |
| 3 | Taproom 15 s + reel de costillas | Kit de distribuidor / maquila |
| 4 | B2B 15 s + testimonio de socio | Cierre de contacto y agenda |

## Entregables renderizados

El manifiesto `src/data/campaign.json` define las piezas y `public/media/index.json` es el índice generado (archivo, dimensiones, duración, idioma, uso y CTA). Comandos y filtros en `docs/campaign-ops.md`.

| Archivo | Formato | Uso |
|---|---|---|
| `public/media/spots/<id>-<lang>-<format>.mp4` | 1080×1920 / 1080×1350 / 1920×1080 | 18 spots: hidromiel (vertical, feed, horizontal), taproom (vertical, feed), socios (vertical, horizontal), manifiesto (horizontal, vertical); ES/EN |
| `public/media/posters/<slug>.jpg` | 1080×1350 | 6 posters de producto (ES) |
| `public/media/posters/hidromiel-temporada-<lang>-<format>.jpg` | 1080×1350 / 1080×1920 | Hidromiel de temporada, ES/EN, feed y vertical |
| `public/media/posters/socios-b2b-<lang>-<format>.jpg` | 1080×1350 / 1080×1920 | B2B con QR y URL con UTM, ES/EN, feed y vertical |

Los spots no llevan audio: se reproducen silenciados en social y el sitio usa escenas en vivo. Si se necesita audio, se agrega una cama musical con licencia y se re-muxea sin tocar los frames.

## Reglas de publicación

- Leyenda 18+ en toda pieza: “Evita el exceso. Venta exclusiva a mayores de 18 años.”
- No afirmar propiedades de salud ni “el mejor”.
- Precios y disponibilidad con fecha.
- Fotos de personas con permiso; no usar imágenes de terceros.
