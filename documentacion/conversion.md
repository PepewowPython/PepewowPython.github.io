# Cómo se convierten los formatos

Muda no usa librerías ni servidor. Toda la conversión ocurre en el navegador con APIs nativas (`Image`, `<canvas>`, `Blob`) y unos pocos codificadores escritos a mano en [`assets/js/app.js`](../assets/js/app.js).

## Flujo

```
Archivo ──► <img> (decodifica el navegador) ──► <canvas> (redimensiona y rellena fondo) ──► codificador ──► Blob ──► descarga
```

1. **Lectura.** `loadImage()` crea una URL temporal con `URL.createObjectURL(file)` y la carga en un `Image`. El navegador decodifica el formato de entrada, así que Muda abre lo mismo que el navegador sepa mostrar: PNG, JPG, WebP, AVIF, GIF (primer fotograma), BMP, ICO y SVG; además HEIC y TIFF en Safari.
2. **Dibujo.** `drawTo()` crea un `<canvas>` del tamaño final (aplica el *ancho máximo* manteniendo la proporción). Si el formato de salida no admite transparencia (JPG, BMP, PDF), primero pinta el *color de fondo* y luego dibuja la imagen con `imageSmoothingQuality = 'high'`.
3. **Codificación.** Depende del formato de salida (tabla siguiente).
4. **Entrega.** El resultado es un `Blob` que se descarga con un enlace temporal. Para varios archivos se arma un `.zip` en el propio navegador.

Como la imagen se redibuja en un canvas, **los metadatos EXIF se eliminan** siempre.

## Qué codifica cada formato

| Salida | Cómo se genera | Función |
|---|---|---|
| PNG | Codificador nativo: `canvas.toBlob('image/png')` | `convertItem()` |
| JPG | Codificador nativo: `canvas.toBlob('image/jpeg', calidad)` | `convertItem()` |
| WebP | Codificador nativo: `canvas.toBlob('image/webp', calidad)` | `convertItem()` |
| AVIF | Codificador nativo: `canvas.toBlob('image/avif', calidad)`. Solo en navegadores que lo soportan | `convertItem()` |
| BMP | **Propio.** Escribe la cabecera BMP (54 bytes) y los píxeles en 24 bits BGR, de abajo hacia arriba, con filas alineadas a 4 bytes | `encodeBMP()` |
| ICO | **Propio.** Renderiza 6 tamaños (16, 32, 48, 64, 128 y 256 px) centrados en un cuadrado, los guarda como PNG y los empaqueta con el directorio ICO (6 bytes de cabecera + 16 bytes por tamaño) | `encodeICO()` |
| PDF | **Propio.** Codifica la imagen como JPEG con el canvas y la incrusta sin recomprimir en un PDF 1.4 (filtro `DCTDecode`). Una página por imagen, tamaño de página = píxeles × 0,75 pt (96 ppp) | `buildPDF()` |
| ZIP | **Propio.** Formato ZIP sin compresión (método *store*), con CRC-32 y nombres en UTF-8. No se comprime porque las imágenes ya vienen comprimidas | `buildZip()` |

## Detección de soporte

Al cargar la página, `canEncode()` pide al canvas un archivo de 2×2 px en WebP y AVIF y revisa el tipo del `Blob` devuelto. Si el navegador no puede crear ese formato, devuelve PNG en su lugar; en ese caso el botón aparece desactivado.

## Conversión en vivo

Cada cambio de formato, calidad, ancho o fondo programa una nueva pasada (`scheduleRun()`, con 180 ms de espera). `runQueue()` convierte las imágenes una por una y cede el hilo entre cada una (`setTimeout`) para que la interfaz no se congele. Cada resultado guarda una firma de los ajustes con que se creó, así que solo se reconvierten las imágenes que cambiaron.

## Límites conocidos

- **GIF animado:** solo se convierte el primer fotograma.
- **HEIC y TIFF:** dependen de que el navegador los abra (solo Safari).
- **Memoria:** imágenes muy grandes (más de ~50 MP) pueden fallar en teléfonos por el límite de tamaño del canvas.
- **Calidad en PNG, ICO y BMP:** no aplica, son formatos sin pérdida.
