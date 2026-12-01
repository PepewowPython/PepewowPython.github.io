# Desarrollo

## Correr en local

No hay dependencias ni paso de compilación. Sirve la carpeta con cualquier servidor estático:

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

Abrir `index.html` directamente con doble clic también funciona, pero el manifest y algunas descargas se comportan mejor con un servidor.

## Despliegue

El repo se llama `PepewowPython.github.io`, así que GitHub Pages lo publica como sitio de usuario en la raíz de https://pepewowpython.github.io/, desde la rama `main`. Cada `git push` a `main` actualiza el sitio en uno o dos minutos. `.nojekyll` evita que GitHub procese el sitio con Jekyll.

Por eso `index.html`, `404.html`, `robots.txt`, `sitemap.xml`, `ads.txt` y `manifest.webmanifest` deben quedarse en la raíz: GitHub Pages, los buscadores y AdSense los buscan ahí.

## Diseño

El estilo es el de una «mesa de luz» de preprensa: zona de carga con tablero de transparencia y marcas de corte, y acentos en las tres tintas de registro.

| Token | Valor | Uso |
|---|---|---|
| `--luz` | `#EEF3F8` | Fondo |
| `--tinta` | `#18213D` | Texto y botones |
| `--tinta-2` | `#4A5576` | Texto secundario |
| `--cian` / `--magenta` / `--amarillo` | `#0FA3C9` / `#D93A87` / `#F2B705` | Acentos, foco y logo |

Tipografías: **Unbounded** para títulos y **Instrument Sans** para el texto (Google Fonts). Todo está en `assets/css/styles.css`, con las variables al inicio.

## Páginas de conversión

`convertir/<origen>-a-<destino>/index.html` son páginas para búsquedas concretas («convertir png a jpg»). Se generan con:

```bash
python3 scripts/generar-conversiones.py
```

El script toma `index.html` como plantilla, cambia título, descripción, textos y preguntas, fija el formato de salida con `<body data-target="...">` (que `app.js` lee al iniciar), y actualiza el bloque «Conversiones populares» de `index.html` y el `sitemap.xml`. Para añadir una conversión, agrega una entrada a `PAGINAS` en el script con textos propios (no copies los de otra página: Google penaliza el contenido duplicado) y vuelve a ejecutarlo. **Después de cambiar `index.html`, ejecuta el script de nuevo** para que las páginas de conversión hereden el cambio.

## Agregar un formato de salida

1. Añade una entrada en el arreglo `FORMATS` de `assets/js/app.js` (`id`, `label`, `mime`, `ext`, `lossy`, `alpha`, `ink`) y su texto en `HINTS`.
2. Si el navegador lo codifica nativamente, no hay que hacer nada más: `convertItem()` usa `canvas.toBlob(mime)`. Si no, escribe un codificador (ver `encodeBMP()` como ejemplo) y llámalo en `convertItem()`.
3. Si depende del navegador, agrégalo a la detección con `canEncode()` en `init()`.
4. Si se puede comparar en pantalla, añádelo a la lista `canCmp` de `renderItem()`.
5. Ajusta `grid-template-columns` de `.format-grid` en el CSS y la tabla de formatos de `index.html`.

## Probar antes de publicar

- Convierte un PNG con transparencia y un JPG a cada formato y abre los archivos descargados.
- Prueba **Descargar todas (.zip)** y **Unir en un PDF** con dos o más imágenes.
- Revisa la vista móvil (ancho de 375 px) y la consola del navegador.
