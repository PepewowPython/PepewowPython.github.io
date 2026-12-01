# Muda: convertidor de imágenes en el navegador

Convierte imágenes a **WebP, AVIF, JPG, PNG, ICO, BMP y PDF** sin subirlas a ningún servidor. Todo corre en el navegador, con HTML, CSS y JavaScript puros, sin dependencias ni paso de compilación.

**En vivo:** https://pepewowpython.github.io/muda/

## Funciones

- Arrastrar y soltar, elegir archivos o pegar con Ctrl + V
- Conversión por lotes que se actualiza al instante al cambiar formato, calidad, ancho o fondo
- Codificadores propios para ICO (16 a 256 px en un solo archivo), BMP y PDF; ZIP generado en el navegador
- Unir varias imágenes en un solo PDF
- Comparador antes/después con divisor deslizable
- Ahorro de peso por archivo y total
- SEO: metadatos, Open Graph, JSON-LD, sitemap y robots
- Páginas de privacidad, términos y contacto (AdSense las exige)

## Estructura

```
index.html         Página principal y espacios para anuncios
styles.css         Diseño ("mesa de luz" de preprensa: tablero de transparencia, marcas de corte, tintas CMY)
app.js             Decodificación, conversión, ICO/BMP/PDF/ZIP, interfaz
privacidad.html    Política de privacidad con el texto de cookies de AdSense
terminos.html      Términos de uso
acerca.html        Acerca y contacto
404.html           Página de error de GitHub Pages
ads.txt            Plantilla para AdSense
robots.txt, sitemap.xml, manifest.webmanifest, favicon.svg, icon-512.png, og.png
```

## Desarrollo local

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

Agrega `?anuncios` a la URL para ver dónde van los anuncios.

## Monetizar con anuncios

1. **Compra un dominio propio** (unos 10 USD al año en Namecheap, Porkbun, Cloudflare, etc.). AdSense no aprueba subdominios `*.github.io`.
2. En GitHub: **Settings › Pages › Custom domain**, escribe tu dominio y activa **Enforce HTTPS**. En tu proveedor DNS crea un `CNAME` de `www` hacia `pepewowpython.github.io` y los registros `A` del dominio raíz según la [guía de GitHub](https://docs.github.com/es/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
3. Reemplaza `https://pepewowpython.github.io/muda/` por tu dominio en `index.html`, `sitemap.xml`, `robots.txt` y en el `canonical` de cada página.
4. Crea tu cuenta en [AdSense](https://adsense.google.com), agrega el sitio y copia tu ID `ca-pub-…`.
5. En `index.html`, descomenta el `<script>` de AdSense del `<head>` y los tres bloques `<ins class="adsbygoogle">` (arriba, en medio y abajo). Reemplaza `ca-pub-XXXXXXXXXXXXXXXX` y cada `data-ad-slot` con los IDs de tus bloques de anuncios.
6. En `ads.txt`, pon tu ID de editor y quita el `#` de la línea.
7. En AdSense › Privacidad y mensajes, activa el mensaje de consentimiento (GDPR) para visitantes de Europa.
8. Envía el sitemap en [Google Search Console](https://search.google.com/search-console) para empezar a recibir tráfico.

Los espacios de anuncio permanecen ocultos hasta que pegues el código, así que el sitio se ve limpio mientras esperas la aprobación.

## Compatibilidad

| Función | Chrome / Edge | Firefox | Safari |
|---|---|---|---|
| WebP, JPG, PNG, ICO, BMP, PDF | Sí | Sí | Sí |
| Crear AVIF | Sí | Sí (recientes) | Según versión |
| Abrir HEIC | No | No | Sí |

## Licencia

MIT
