# Monetización con anuncios

El sitio ya tiene todo lo que AdSense revisa: contenido propio, páginas de [privacidad](../paginas/privacidad.html), [términos](../paginas/terminos.html) y [contacto](../paginas/acerca.html), `ads.txt`, `sitemap.xml` y `robots.txt`. Solo faltan tu dominio y tu código de AdSense.

## 1. Dominio propio

AdSense no aprueba sitios en subdominios gratuitos como `*.github.io`, así que necesitas un dominio (unos 10 USD al año en Namecheap, Porkbun, Cloudflare, etc.).

1. En GitHub: **Settings › Pages › Custom domain**, escribe tu dominio y guarda.
2. En tu proveedor DNS:
   - `CNAME` de `www` hacia `pepewowpython.github.io`.
   - Registros `A` del dominio raíz hacia `185.199.108.153`, `185.199.109.153`, `185.199.110.153` y `185.199.111.153`.
3. Cuando GitHub verifique el dominio, activa **Enforce HTTPS**.

Guía oficial: [Administrar un dominio personalizado](https://docs.github.com/es/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## 2. Cambiar las URLs del sitio

Reemplaza `https://pepewowpython.github.io/muda/` por tu dominio en:

- `index.html`: `canonical`, `og:url`, `og:image` y el JSON-LD
- `paginas/*.html`: `canonical`
- `sitemap.xml` y `robots.txt`

Con dominio propio el sitio queda en la raíz, así que en `404.html` cambia también las rutas `/muda/...` por `/...`.

## 3. Activar AdSense

1. Crea la cuenta en [adsense.google.com](https://adsense.google.com) y agrega tu dominio.
2. En `index.html`:
   - Descomenta el `<script>` de AdSense del `<head>`.
   - Descomenta los tres bloques `<ins class="adsbygoogle">` (arriba, entre el convertidor y el contenido, y abajo).
   - Reemplaza `ca-pub-XXXXXXXXXXXXXXXX` por tu ID de editor y cada `data-ad-slot` por el ID de tu bloque de anuncios.
3. En `ads.txt`, pon tu ID de editor y quita el `#` de la línea.
4. En **AdSense › Privacidad y mensajes**, activa el mensaje de consentimiento (GDPR) para visitantes de Europa.

Los espacios de anuncio quedan ocultos mientras no tengan código (`.ad-slot:not(:has(ins))` en el CSS), así que el sitio se ve limpio durante la revisión. Para ver dónde irán, abre el sitio con `?anuncios` al final de la URL.

## 4. Tráfico

1. Agrega el dominio en [Google Search Console](https://search.google.com/search-console) y envía `sitemap.xml`.
2. El texto de las secciones *Cómo funciona*, *¿Qué formato elegir?* y *Preguntas frecuentes* está pensado para búsquedas como «convertir png a webp» o «convertir imagen a ico». Páginas específicas por conversión (por ejemplo `/png-a-webp/`) ayudarían a posicionar más búsquedas.
