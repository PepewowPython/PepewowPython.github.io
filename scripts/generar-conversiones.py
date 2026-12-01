#!/usr/bin/env python3
"""Genera una página por conversión (convertir/<slug>/index.html) a partir de index.html.

Cada página reutiliza el convertidor con el formato de salida ya elegido (<body data-target>),
y tiene título, descripción, textos y preguntas propios. También actualiza el bloque
"Conversiones populares" de index.html y el sitemap.

Uso, desde la raíz del repo:  python3 scripts/generar-conversiones.py
"""
import html
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
BASE = "https://pepewowpython.github.io/"
# Otras apps publicadas en el mismo dominio (cada una en su propio repo).
OTRAS_APPS = ["qr/"] + [f"qr/{s}/" for s in ["whatsapp", "wifi", "menu-restaurante", "instagram", "ubicacion", "resenas-google"]]

PAGINAS = [
    dict(slug="png-a-jpg", de="PNG", a="JPG", target="jpeg",
         titulo="Convertir PNG a JPG gratis y sin subir archivos",
         desc="Convierte imágenes PNG a JPG en tu navegador, sin subirlas a ningún servidor. Por lotes, con control de calidad y color de fondo para las transparencias.",
         lede="Arrastra tus PNG y descárgalos como JPG. Ajusta la calidad y el color que reemplaza a las zonas transparentes.",
         por_que=["JPG pesa mucho menos que PNG en fotos y capturas con muchos colores, y se abre en cualquier programa, correo o red social.",
                  "JPG no admite transparencia: las zonas transparentes del PNG se rellenan con el color de fondo que elijas (blanco por defecto). Si necesitas conservarlas, convierte a WebP."],
         faq=[("¿Pierdo calidad al pasar de PNG a JPG?", "JPG comprime con pérdida. Con calidad entre 80 y 90 la diferencia casi no se nota en fotos; en capturas con texto pequeño puede verse algo de ruido alrededor de las letras."),
              ("¿Qué pasa con el fondo transparente?", "Se rellena con el color de «Fondo para transparencias». Elige el color de la página donde vas a usar la imagen."),
              ("¿Puedo convertir muchos PNG a la vez?", "Sí. Suelta todos los archivos juntos y descárgalos en un .zip con «Descargar todas».")]),
    dict(slug="jpg-a-png", de="JPG", a="PNG", target="png",
         titulo="Convertir JPG a PNG gratis, en tu navegador",
         desc="Pasa imágenes JPG a PNG sin subirlas a internet. Gratis, sin marcas de agua y por lotes.",
         lede="Convierte fotos JPG a PNG sin pérdida adicional de calidad. Todo ocurre en tu equipo.",
         por_que=["PNG guarda la imagen sin pérdida: lo que ves después de convertir no se degrada al volver a guardarla. Es útil si vas a editarla varias veces o si un programa o formulario exige PNG.",
                  "Convertir a PNG no recupera la calidad que el JPG ya perdió, y el archivo suele pesar más. Si buscas un archivo liviano para web, prueba WebP."],
         faq=[("¿El PNG tendrá mejor calidad que el JPG?", "No. Mantiene exactamente los píxeles del JPG, sin añadir más compresión, pero no recupera detalle perdido."),
              ("¿Por qué el PNG pesa más?", "Porque PNG no descarta información. En fotos, un PNG puede pesar varias veces más que el JPG original."),
              ("¿Puedo hacer transparente el fondo?", "Muda no quita fondos. El PNG resultante tendrá el mismo fondo que la foto original.")]),
    dict(slug="png-a-webp", de="PNG", a="WebP", target="webp",
         titulo="Convertir PNG a WebP y reducir el peso de tus imágenes",
         desc="Convierte PNG a WebP manteniendo la transparencia. Archivos mucho más livianos para tu web, sin subir nada a un servidor.",
         lede="WebP conserva la transparencia del PNG y suele pesar una fracción. Ideal para páginas web rápidas.",
         por_que=["WebP es el formato recomendado para la web: todos los navegadores modernos lo muestran y ocupa mucho menos que PNG con una calidad visual similar.",
                  "A diferencia de JPG, WebP mantiene las zonas transparentes, así que sirve para logos, íconos y capturas recortadas."],
         faq=[("¿Cuánto se reduce el peso?", "Depende de la imagen. Muda te muestra el tamaño antes y después de cada archivo y el ahorro total."),
              ("¿Se mantiene la transparencia?", "Sí, WebP admite canal alfa."),
              ("¿Qué calidad uso?", "Entre 75 y 85 es un buen equilibrio. Usa el comparador para ver la diferencia antes de descargar.")]),
    dict(slug="jpg-a-webp", de="JPG", a="WebP", target="webp",
         titulo="Convertir JPG a WebP gratis para una web más rápida",
         desc="Convierte fotos JPG a WebP en tu navegador. Menos peso con la misma calidad visual, sin subir archivos.",
         lede="Pasa tus fotos a WebP y haz que tu página cargue más rápido, sin perder calidad visible.",
         por_que=["Con una calidad visual parecida, una foto en WebP suele pesar menos que en JPG. Menos peso significa páginas más rápidas y mejor puntuación en herramientas como PageSpeed, que recomiendan formatos modernos.",
                  "Si alguien necesita abrir la foto en un programa antiguo, guarda también el JPG original: algunas aplicaciones viejas no abren WebP."],
         faq=[("¿WebP funciona en todos los navegadores?", "Sí, en todos los navegadores actuales de computador y teléfono."),
              ("¿Puedo cambiar el tamaño a la vez?", "Sí. Escribe un ancho máximo en píxeles y Muda reduce las fotos más grandes manteniendo la proporción."),
              ("¿Se borran los datos EXIF?", "Sí. Al convertir se eliminan ubicación, modelo de cámara y fecha.")]),
    dict(slug="webp-a-jpg", de="WebP", a="JPG", target="jpeg",
         titulo="Convertir WebP a JPG gratis y sin subir archivos",
         desc="Pasa imágenes WebP a JPG para abrirlas en cualquier programa. Gratis, por lotes y en tu navegador.",
         lede="¿Descargaste una imagen WebP que no abre? Conviértela a JPG en segundos.",
         por_que=["Muchas páginas sirven sus imágenes en WebP. Algunos programas, formularios de carga y aplicaciones antiguas no lo aceptan; JPG funciona en todas partes.",
                  "Si la imagen WebP tiene transparencia, se rellena con el color de fondo que elijas, porque JPG no admite transparencia."],
         faq=[("¿Por qué mi computador no abre archivos WebP?", "Algunas versiones antiguas de visores y editores no lo soportan. Convertir a JPG o PNG lo soluciona."),
              ("¿WebP a JPG o a PNG?", "JPG para fotos; PNG si la imagen tiene transparencia o texto nítido."),
              ("¿Pierdo calidad?", "JPG vuelve a comprimir. Con calidad alta (85 a 95) la diferencia no se nota.")]),
    dict(slug="webp-a-png", de="WebP", a="PNG", target="png",
         titulo="Convertir WebP a PNG conservando la transparencia",
         desc="Convierte WebP a PNG sin perder la transparencia. Gratis, sin subir archivos y por lotes.",
         lede="Pasa tus WebP a PNG para editarlos en cualquier programa, con el fondo transparente intacto.",
         por_que=["PNG es el formato que aceptan casi todos los editores de imagen y presentaciones, y mantiene la transparencia del WebP.",
                  "Como PNG no comprime con pérdida, el archivo pesará más que el WebP original."],
         faq=[("¿Se conserva el fondo transparente?", "Sí, PNG admite transparencia completa."),
              ("¿Por qué pesa más el PNG?", "PNG guarda la imagen sin pérdida y WebP comprime mucho más."),
              ("¿Funciona con WebP animados?", "Se convierte solo el primer fotograma.")]),
    dict(slug="avif-a-jpg", de="AVIF", a="JPG", target="jpeg",
         titulo="Convertir AVIF a JPG gratis, en tu navegador",
         desc="Convierte imágenes AVIF a JPG para abrirlas en cualquier programa. Sin subir archivos, gratis y por lotes.",
         lede="AVIF es moderno pero muchos programas aún no lo abren. Conviértelo a JPG aquí mismo.",
         por_que=["AVIF comprime muy bien y cada vez más sitios y teléfonos lo usan, pero muchos editores, visores y formularios todavía no lo aceptan.",
                  "Para abrir el AVIF, tu navegador debe soportarlo: las versiones actuales de Chrome, Edge, Firefox y Safari lo hacen."],
         faq=[("No se abre mi archivo AVIF, ¿qué hago?", "Actualiza tu navegador. Si aún falla, prueba con otro navegador actual."),
              ("¿El JPG pesará más?", "Normalmente sí, porque AVIF comprime más que JPG."),
              ("¿Se conserva la transparencia?", "No en JPG. Si la necesitas, conviértelo a PNG o WebP.")]),
    dict(slug="svg-a-png", de="SVG", a="PNG", target="png",
         titulo="Convertir SVG a PNG gratis y sin subir archivos",
         desc="Convierte gráficos vectoriales SVG a imágenes PNG con fondo transparente. En tu navegador, gratis y por lotes.",
         lede="Pasa logos e íconos SVG a PNG para usarlos donde no se aceptan vectores.",
         por_que=["SVG es un formato vectorial que muchos programas, redes sociales y documentos no aceptan. PNG es una imagen de píxeles compatible con todo y conserva la transparencia.",
                  "Muda dibuja el SVG al tamaño que declara el archivo; si no declara tamaño, usa 1024 × 1024 px. Puedes reducirlo con el ancho máximo."],
         faq=[("¿De qué tamaño sale el PNG?", "Del tamaño declarado en el SVG (atributos width y height), o 1024 px si no lo declara."),
              ("¿Puedo hacerlo más grande?", "Por ahora Muda solo reduce. Para un PNG más grande, aumenta width y height en el SVG antes de convertir."),
              ("¿Se mantiene el fondo transparente?", "Sí.")]),
    dict(slug="png-a-ico", de="PNG", a="ICO", target="ico",
         titulo="Convertir PNG a ICO: crea el favicon de tu sitio web",
         desc="Crea un archivo favicon.ico con tamaños de 16 a 256 px a partir de un PNG. Gratis y en tu navegador.",
         lede="Sube tu logo en PNG y descarga un favicon.ico listo para tu web o para Windows.",
         por_que=["Un archivo ICO puede guardar varios tamaños a la vez. Muda crea 16, 32, 48, 64, 128 y 256 px en un solo archivo, para que el navegador y Windows elijan el adecuado.",
                  "Si el PNG no es cuadrado, se centra en un cuadrado transparente. Para mejores resultados, usa un PNG cuadrado de al menos 256 × 256 px."],
         faq=[("¿Cómo pongo el favicon en mi página?", "Sube favicon.ico a la raíz de tu sitio y añade en el <head>: <link rel=\"icon\" href=\"/favicon.ico\">."),
              ("¿Qué tamaño debe tener el PNG?", "Cuadrado y de 256 × 256 px o más."),
              ("¿Se mantiene la transparencia?", "Sí, cada tamaño se guarda como PNG dentro del ICO.")]),
    dict(slug="jpg-a-pdf", de="JPG", a="PDF", target="pdf",
         titulo="Convertir JPG a PDF gratis: una o varias fotos en un documento",
         desc="Convierte fotos JPG a PDF o únelas en un solo documento. Sin subir archivos, gratis y sin marcas de agua.",
         lede="Convierte cada foto en un PDF o únelas todas en un solo documento con «Unir en un PDF».",
         por_que=["PDF es el formato que piden universidades, empresas y trámites. Con Muda conviertes fotos de documentos, recibos o trabajos sin subirlos a un servidor desconocido.",
                  "Cada imagen ocupa una página del tamaño de la foto. Para un solo documento con varias páginas, añade todas las fotos y pulsa «Unir en un PDF»; el orden es el de la lista."],
         faq=[("¿Cómo uno varias fotos en un PDF?", "Añádelas todas y pulsa «Unir en un PDF». Aparece cuando hay dos o más imágenes."),
              ("¿Puedo reducir el peso del PDF?", "Sí: baja la calidad o fija un ancho máximo (por ejemplo, 1600 px) antes de descargar."),
              ("¿Es seguro para documentos personales?", "Las fotos no salen de tu equipo; la conversión ocurre en tu navegador.")]),
    dict(slug="png-a-pdf", de="PNG", a="PDF", target="pdf",
         titulo="Convertir PNG a PDF gratis y sin subir archivos",
         desc="Convierte imágenes PNG a PDF o únelas en un solo documento, directamente en tu navegador.",
         lede="Pasa capturas y gráficos PNG a PDF, uno por archivo o todos en un solo documento.",
         por_que=["Útil para enviar capturas de pantalla, diagramas o comprobantes en un formato que todos pueden abrir e imprimir.",
                  "PDF no conserva la transparencia del PNG en Muda: las zonas transparentes se rellenan con el color de fondo elegido (blanco por defecto)."],
         faq=[("¿Cómo junto varias capturas en un PDF?", "Añádelas en el orden que quieras y pulsa «Unir en un PDF»."),
              ("¿Qué pasa con la transparencia?", "Se rellena con el color de «Fondo para transparencias»."),
              ("¿El texto de la captura será seleccionable?", "No. El PDF contiene la imagen, no texto reconocido.")]),
]


def e(s):
    return html.escape(s, quote=True)


def relativizar(src):
    """Ajusta las rutas de index.html para una página dos niveles más abajo."""
    s = src
    for a, b in [('href="assets/', 'href="../../assets/'), ('src="assets/', 'src="../../assets/'),
                 ('href="paginas/', 'href="../../paginas/'), ('href="manifest.webmanifest"', 'href="../../manifest.webmanifest"'),
                 ('href="./"', 'href="../../"'), ('href="#formatos"', 'href="../../#formatos"'),
                 ('href="#preguntas"', 'href="#preguntas"')]:
        s = s.replace(a, b)
    return s


def pagina(p, plantilla):
    url = f"{BASE}convertir/{p['slug']}/"
    s = relativizar(plantilla)
    s = re.sub(r"<title>.*?</title>", f"<title>{e(p['titulo'])} · Muda</title>", s, count=1)
    s = re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + e(p['desc']), s, count=1)
    s = re.sub(r'(<link rel="canonical" href=")[^"]*', lambda m: m.group(1) + url, s, count=1)
    s = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda m: m.group(1) + e(p['titulo']), s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*', lambda m: m.group(1) + e(p['desc']), s, count=1)
    s = re.sub(r'(<meta property="og:url" content=")[^"]*', lambda m: m.group(1) + url, s, count=1)
    ld = [
        {"@context": "https://schema.org", "@type": "WebApplication", "name": f"Muda: {p['de']} a {p['a']}",
         "url": url, "applicationCategory": "MultimediaApplication", "operatingSystem": "Cualquiera (navegador)",
         "inLanguage": "es", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"}, "description": p['desc']},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": r}} for q, r in p['faq']]},
    ]
    s = re.sub(r'<script type="application/ld\+json">.*?</script>',
               '<script type="application/ld+json">\n  ' + json.dumps(ld, ensure_ascii=False, indent=2).replace('\n', '\n  ') + '\n  </script>',
               s, count=1, flags=re.S)
    s = s.replace("<body>", f'<body data-target="{p["target"]}">', 1)
    s = re.sub(r"<h1>.*?</h1>", f"<h1>Convertir {p['de']} a {p['a']}</h1>", s, count=1, flags=re.S)
    s = re.sub(r'<p class="lede">.*?</p>', f'<p class="lede">{e(p["lede"])}</p>', s, count=1, flags=re.S)

    otros = [o for o in PAGINAS if o['slug'] != p['slug']]
    faq = "\n".join(f"      <details><summary>{e(q)}</summary><p>{e(r)}</p></details>" for q, r in p['faq'])
    cuerpo = f"""    <section class="guide" aria-labelledby="guia-t">
      <h2 id="guia-t">¿Por qué convertir {p['de']} a {p['a']}?</h2>
      {''.join(f'<p>{e(t)}</p>' for t in p['por_que'])}
    </section>

    <section class="steps" aria-labelledby="pasos">
      <h2 id="pasos">Cómo convertir {p['de']} a {p['a']}</h2>
      <ol>
        <li><h3>Añade tus {p['de']}</h3><p>Arrástralos a la zona de arriba, elígelos o pégalos con Ctrl + V.</p></li>
        <li><h3>Revisa el resultado</h3><p>{p['a']} ya está seleccionado. Ajusta los controles y compara antes y después.</p></li>
        <li><h3>Descarga</h3><p>Uno por uno o todos juntos{' en un solo PDF o' if p['target'] == 'pdf' else ''} en un .zip.</p></li>
      </ol>
    </section>

    <section class="faq" id="preguntas" aria-labelledby="faq-t">
      <h2 id="faq-t">Preguntas sobre {p['de']} a {p['a']}</h2>
{faq}
    </section>

    <section class="related" aria-labelledby="otras-t">
      <h2 id="otras-t">Otras conversiones</h2>
      <ul>
{chr(10).join(f'        <li><a href="../{o["slug"]}/">{o["de"]} a {o["a"]}</a></li>' for o in otros)}
        <li><a href="../../">Todos los formatos</a></li>
      </ul>
    </section>
"""
    s = re.sub(r'    <section class="steps".*?(?=  </main>)', cuerpo, s, count=1, flags=re.S)
    return s


def bloque_indice():
    items = "\n".join(f'        <li><a href="convertir/{p["slug"]}/">{p["de"]} a {p["a"]}</a></li>' for p in PAGINAS)
    return f"""    <!-- conversiones:inicio -->
    <section class="related" aria-labelledby="populares-t">
      <h2 id="populares-t">Conversiones populares</h2>
      <ul>
{items}
      </ul>
    </section>
    <!-- conversiones:fin -->
"""


def main():
    indice = (RAIZ / "index.html").read_text(encoding="utf-8")
    plantilla = re.sub(r"    <!-- conversiones:inicio -->.*?<!-- conversiones:fin -->\n", "", indice, flags=re.S)
    for p in PAGINAS:
        destino = RAIZ / "convertir" / p["slug"] / "index.html"
        destino.parent.mkdir(parents=True, exist_ok=True)
        destino.write_text(pagina(p, plantilla), encoding="utf-8")

    bloque = bloque_indice()
    if "<!-- conversiones:inicio -->" in indice:
        indice = re.sub(r"    <!-- conversiones:inicio -->.*?<!-- conversiones:fin -->\n", bloque, indice, flags=re.S)
    else:
        indice = indice.replace('    <section class="faq" id="preguntas"', bloque + '\n    <section class="faq" id="preguntas"', 1)
    (RAIZ / "index.html").write_text(indice, encoding="utf-8")

    urls = [f"  <url><loc>{BASE}</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>"]
    urls += [f"  <url><loc>{BASE}convertir/{p['slug']}/</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>" for p in PAGINAS]
    urls += [f"  <url><loc>{BASE}{app}</loc><changefreq>monthly</changefreq><priority>0.9</priority></url>" for app in OTRAS_APPS]
    urls += [f"  <url><loc>{BASE}paginas/{n}.html</loc><priority>{pr}</priority></url>"
             for n, pr in [("acerca", "0.4"), ("privacidad", "0.2"), ("terminos", "0.2")]]
    (RAIZ / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                      + "\n".join(urls) + "\n</urlset>\n", encoding="utf-8")
    print(f"{len(PAGINAS)} páginas generadas en convertir/")


if __name__ == "__main__":
    main()
