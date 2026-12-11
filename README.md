# Herramientas de Instagram de Hivetronic

Rama de trabajo: no se publica en la tienda (GitHub Pages sirve `main`).

- `generar.py`: arma historias (1080x1920) y posts (1080x1350) con el estilo de la semana 1
  (fondo violeta oscuro, hexágono dorado, Instrument Serif + Archivo, precio en amarillo).
  Lee el catálogo publicado (`js/datos.js` de `main`) y recorta las fotos con rembg (isnet-general-use).
  Los precios salen siempre del catálogo.
- `registro.jsonl`: una línea por pieza publicada por la tarea diaria
  (fecha, tipo, formato, idea, productos, archivo, media_id, link). Sirve para no repetir.

Preparación en una máquina nueva:

```
pip install --break-system-packages -q "rembg[cpu]"
mkdir -p ~/.u2net && curl -sSL -o ~/.u2net/isnet-general-use.onnx \
  https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx
python3 generar.py catalogo parlante          # buscar productos
python3 generar.py render spec.json pieza.jpg # armar una pieza
```

Las imágenes que se publican se suben a `main` en `ig/diario/` y se usan con la URL
`https://hivetronicventas-star.github.io/hivetronic-/ig/diario/<archivo>.jpg`.
