# Crítica y correcciones

Ronda de revisión sobre el build local (28 rutas de contenido, 8 spots, 6 posters). Se documentan defectos encontrados, evidencia y estado.

## Corregidos

1. **Grids con celdas vacías grises.** Partners (4 stats en 2×2 con altura estirada) y Club (5 beneficios en 3 columnas) mostraban el color de separación como bloque. Se aplicó `align-self: start` y la última tarjeta del Club ocupa dos columnas.
2. **Escenas en t=0.** El hero de cervezas arrancaba con el vaso vacío y el de tap room casi invisible. El montaje ahora inicia en 32% de la duración; los render frames siguen siendo deterministas.
3. **Foto de tap room equivocada.** La imagen `2022-08-19...` era un gráfico “¡Muy pronto!”. Se sustituyó por fotos reales del tap room (interior, clientes, alitas) descargadas del sitio.
4. **Mapa de contacto en blanco.** El iframe de Google Maps no renderiza de forma fiable en headless. Se reemplazó por un panel de mapa diseñado (grid, pin, dirección) con enlace a Google Maps; no depende de terceros.
5. **Wordmark del footer cortado.** “CRAZY MOON” se recortaba en desktop; se ajustó la escala fluida y el centrado.
6. **Astronauta sobre el título en móvil.** Se oculta en ≤640 px para limpiar la lectura.
7. **Ruido de consola.** El favicon 404 en páginas de render se eliminó con `<link rel="icon" href="data:,">`.
8. **Hints de TypeScript.** Se eliminaron imports/variables sin uso y se marcó el JSON-LD como `is:inline`.

## Residual

- **Resolución de origen baja.** Las latas miden ~271 px; en posters se ven suaves al ampliarse. Es una limitación del material del cliente, no del pipeline.
- **Sin audio en spots.** Decisión deliberada para social silenciado; añadir música requiere licencia.
- **Legales en Wix.** El aviso de privacidad y los términos siguen enlazados al sitio actual; migrarlos requiere revisión legal.
- **Contenido EN.** Traducido del español; una revisión nativa de marca es recomendable antes de pauta internacional.
- **Datos de mercado.** Las cifras del FODA son contexto interno y deben revalidarse antes de publicarse.
- **NEIPA sin ABV.** Se mantiene `null` porque el sitio actual no lo publica; no se inventó.

## Contraste con Octágono

Se consultó el grafo con `mcp__octagono_ask` (door `auditoria`) sobre riesgos de claims, accesibilidad y despliegue. Devolvió nodos de accesibilidad/gates y entregables de otros proyectos, sin hallazgos específicos de Crazy Moon. Se usó como contraste, no como fuente de verdad; la revisión real fue la de este documento más QA Playwright.

## Pruebas ejecutadas

- `astro check`: 0 errores.
- `astro build`: 43 páginas (28 contenido + 8 render + 6 posters + 404).
- QA Playwright: rutas 200, un `<h1>`, sin overflow horizontal, sin errores de consola, age gate, menú móvil, reduced motion.
- `ffprobe`: 8 spots con duración/resolución/fps esperados.
- `sharp`: 6 posters 1080×1350.
