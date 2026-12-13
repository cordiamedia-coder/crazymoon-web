# FODA — Cervecería Crazy Moon

Corte de evidencia: 12 de diciembre de 2026. Fuentes primarias: sitio público `crazymoon.com.mx` (inicio, la-cerveza, menú, tap rooms, industria, maquila, contacto, familia), `sitemap.xml` y cabeceras HTTP. Las cifras de mercado se usan solo como contexto interno y deben revalidarse antes de publicarse.

## Fortalezas

- **Producto diferenciado y premiado.** Seis estilos con datos verificables: Munich Helles 5.1% / 22 IBU, Honey Blonde 8% / 21 IBU, Dry Irish Stout 5.5% / 36 IBU, APA Rye 6.2% / 50 IBU, NEIPA y hidromiel dulce 11.5% ABV. Reconocimiento Restaurant Guru 2022 visible en el sitio.
- **Capacidad real.** Cuatro fermentadores de 1,500 L y un tanque brillador de 1,500 L; lotes desde 1,000 L; envasado en lata y barril; pasteurización opcional.
- **Maquila estructurada.** Tres modalidades (receta del cliente, receta clásica sin costo, desarrollo con cargo), pago 50/50 y resguardo de 7 días.
- **Base comercial.** Más de 100 bares y restaurantes, con presencia declarada de Cholula a Ciudad de México y Baja California Sur.
- **Identidad propietaria.** Luna, astronauta, marquesina, mural “out of this world”, lata y tap room steam-punk. No depende de banco de imágenes.
- **Historia familiar.** John y Alma, fundadores en 2017; equipo familiar y operación en Cholula. Es un activo narrativo que la competencia no puede copiar.
- **Club Lunático ya redactado.** Beneficios, hoja de ruta 2026 y tono listos para activarse.

## Oportunidades

- **Categoría craft en crecimiento.** El segmento artesanal mexicano sigue creciendo a doble dígito y tiene participación baja del volumen nacional; hay espacio para marcas con identidad y distribución.
- **Mundial 2026.** Del 11 de junio al 19 de julio, con sedes en Ciudad de México, Guadalajara y Monterrey. Turismo y consumo en Cholula/Puebla.
- **Hidromiel sin dueño de categoría.** Pocas marcas mexicanas compiten con una hidromiel de 11.5% ABV y miel de la Huasteca.
- **Canal B2B desatendido.** Hoteles, moteles, centros comerciales y food halls no tienen una propuesta específica en el sitio actual.
- **Exportación y distribuidores.** Un sitio EN con fichas técnicas y kit de socio abre conversaciones que hoy dependen de correo manual.
- **Video inexistente.** La marca no tiene spots ni biblioteca audiovisual; cualquier producción propia se vuelve diferenciador inmediato.

## Debilidades

- **Sitio Wix pesado y fragmentado.** 130,043 bytes de HTML en la portada, 36 etiquetas `<script>` y dos scripts externos (Google Tag Manager y `app.multilanguage.xyz`), además de Meta Pixel y referencias a Stripe.
- **Internacionalización rota.** Páginas en español declaran `lang="en"`; la raíz EN y `/inicio.html` duplican contenido; el selector de idioma no tiene una arquitectura consistente.
- **Legado de URLs.** 107 URLs en `sitemap.xml`, con variantes duplicadas (`/inicio.html`, `/index.html`, `/tap-rooms.html`, `/tap-rooms1.html`, etc.).
- **Sin age gate ni datos estructurados.** No hay verificación de edad, JSON-LD, `hreflang` ni canonical cuidado.
- **Títulos débiles.** “Home” y “Menu” como títulos de página; metadatos sin intención comercial.
- **Canal B2B incompleto.** No hay página de exportación/hotelería, fichas técnicas descargables ni formats claros.
- **Cocina y menú sin jerarquía.** El menú es una lista larga sin navegación por secciones ni precios destacados.
- **Contenido legal fuera de marca.** Privacidad y términos viven en Wix y no se enlazan desde una arquitectura propia.

## Amenazas

- **Cerveza macro.** Domina volumen y espacio en punto de venta; compite con precio y logística.
- **Márgenes del mayoreo.** El craft independiente enfrenta costos altos de insumos, energía y distribución.
- **Publicidad restringida.** NOM-142 y Art. 308 de la Ley General de Salud imponen límites a la publicidad de alcohol y obligan a leyendas de consumo responsable.
- **Competencia regional.** Marcas con mejor distribución y años de presencia en el mismo canal.
- **Insumos importados y tipo de cambio.** Malta, lúpulo y levadura expuestos a volatilidad.
- **Dependencia del taproom.** Una sola ubicación principal concentra experiencia y caja.
- **Complejidad aduanal.** Exportar requiere etiquetado, registros y socio logístico.

## Estrategias cruzadas

- **FO — “Oro de la Huasteca al mundo”.** Hidromiel como producto héroe + sitio EN + kit de distribuidor para hotelería y exportación.
- **DO — Unificar ES/EN y abrir el canal socios.** Una sola arquitectura bilingüe, cuatro segmentos B2B y contacto directo por WhatsApp/correo.
- **FA — Age gate, claims con fuente y arquitectura propia.** Cumplimiento visible, sin depender de Wix para la experiencia de marca.
- **DA — Foco Cholula/CDMX y cuatro segmentos.** No dispersar en diez frentes; primero taproom, hidromiel y distribución.

## Implicaciones para el sitio

1. La home debe vender la marca y la hidromiel, no listar toda la operación.
2. `/socios` debe ser una página de ventas real, con capacidad, formatos y proceso de maquila.
3. El age gate y la leyenda 18+ son parte del diseño, no un modal escondido.
4. El menú necesita navegación por secciones y precios legibles.
5. El sitio EN debe existir con la misma calidad, no como traducción automática.
