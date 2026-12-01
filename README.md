# Muda: convertidor de imágenes en el navegador

Convierte imágenes a **WebP, AVIF, JPG, PNG, ICO, BMP y PDF** sin subirlas a ningún servidor. Todo corre en el navegador, con HTML, CSS y JavaScript puros, sin dependencias.

**En vivo:** https://pepewowpython.github.io/

## Funciones

- Arrastrar y soltar, elegir archivos o pegar con Ctrl + V
- Conversión por lotes que se actualiza al instante al cambiar formato, calidad, ancho o fondo
- ICO con 6 tamaños en un archivo, BMP, PDF y ZIP generados en el navegador
- Unir varias imágenes en un solo PDF
- Comparador antes/después y ahorro de peso por archivo
- SEO (Open Graph, JSON-LD, sitemap) y espacios listos para AdSense

## Estructura

```
PepewowPython.github.io/
├── index.html              Página principal (el convertidor)
├── 404.html                Página de error de GitHub Pages
├── manifest.webmanifest    Datos para instalar como app
├── robots.txt              Instrucciones para buscadores
├── sitemap.xml             Mapa del sitio para Google
├── ads.txt                 Autorización de AdSense (plantilla)
├── assets/
│   ├── css/styles.css      Estilos y variables de diseño
│   ├── js/app.js           Lógica de conversión e interfaz
│   └── img/                Favicon, ícono de app e imagen para redes
├── convertir/             Una página por conversión (png-a-jpg, png-a-ico, jpg-a-pdf, …)
├── muda/index.html         Redirección de la dirección antigua /muda/
├── scripts/
│   └── generar-conversiones.py   Genera convertir/ desde index.html
├── paginas/
│   ├── privacidad.html     Política de privacidad
│   ├── terminos.html       Términos de uso
│   └── acerca.html         Acerca y contacto
└── documentacion/
    ├── conversion.md       Cómo se convierte cada formato
    ├── desarrollo.md       Correr en local, desplegar, diseño, agregar formatos
    └── monetizacion.md     Dominio, AdSense y tráfico
```

Los archivos de la raíz se quedan ahí porque GitHub Pages, los buscadores y AdSense los buscan en esa ubicación.

## Documentación

- [Cómo se convierten los formatos](documentacion/conversion.md)
- [Desarrollo y despliegue](documentacion/desarrollo.md)
- [Monetización con anuncios](documentacion/monetizacion.md)

## Inicio rápido

```bash
python3 -m http.server 8000
# abre http://localhost:8000
```

## Compatibilidad

| Función | Chrome / Edge | Firefox | Safari |
|---|---|---|---|
| WebP, JPG, PNG, ICO, BMP, PDF | Sí | Sí | Sí |
| Crear AVIF | Sí | Sí (recientes) | Según versión |
| Abrir HEIC | No | No | Sí |

## Licencia

[MIT](LICENSE)
