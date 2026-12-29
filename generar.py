#!/usr/bin/env python3
"""Generador de piezas de Instagram de Hivetronic (historias 1080x1920 y posts 1080x1350).

Uso:
  python3 generar.py catalogo [texto]          lista productos del catálogo publicado (filtra por texto)
  python3 generar.py producto ID               muestra todos los datos de un producto
  python3 generar.py render spec.json out.jpg  arma la pieza descripta en spec.json

Opciones: --repo RUTA (clon del sitio; por defecto /home/claude/hivetronic-)

spec.json:
{
  "formato": "historia" | "post",
  "plantilla": "producto" | "duo" | "texto",
  "etiqueta": "IDEA DE REGALO",            (opcional, chip arriba)
  "titulo": "...", "bajada": "...",          (texto y duo: título grande y bajada)
  "parrafos": ["...", "..."],               (texto: cuerpo)
  "pasos": [{"titulo": "...", "texto": "..."}],   (texto en historia: pasos numerados en hexágonos)
  "productos": [{"id": "...", "marca": "JBL", "titulo": "Charge 6",
                 "bajada": "Parlante portátil", "puntos": ["..."],
                 "precio": true, "imagen": "uploads/...webp",
                 "tarjeta": [0, 0.03, 1, 0.8]}],   (opcional, duo o historia de producto: muestra la foto original sin recortar
                                                    en una tarjeta blanca; sirve para cables o productos negros
                                                    finos. Son las fracciones x0, y0, x1, y1 a encuadrar)
                                                   "sin_negro": true  (fotos ya transparentes con huecos rellenos de negro
                                                    puro, por ejemplo bajo una manija: los vuelve transparentes)
                                                   "tarjeta_proporcion": true  (solo historia de producto con tarjeta: la tarjeta
                                                    toma la proporción del encuadre, hasta 900 px de ancho, en vez de ser cuadrada;
                                                    para fotos apaisadas como una caja vista de frente)
                                                   "al_borde": true  (solo post de producto: pega la foto al borde
                                                    derecho de la placa; para fotos que ya vienen cortadas a la derecha)
  En post + texto podés poner 3 productos: el primero va al centro y los otros dos a los costados (tapa de carrusel).
  "cta": "Pedilo por WhatsApp", "pie": "Envíos a todo el país y retiro en Berazategui",
  "contador": "02 / 05"                    (post de carrusel, opcional)
}
Los precios salen SIEMPRE del catálogo: no se pueden escribir a mano.
"""
import html, json, os, re, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
WHATSAPP = "11 6444-4757"
LOGO = ('<svg viewBox="0 0 40 40"><path d="M20 1l17 9.75v19.5L20 40 3 30.25v-19.5z" fill="#FFD400"/>'
        '<path d="M22.5 8L13 22h6.5l-2 10L27 18h-6.5z" fill="#17132E"/></svg>')


def cargar_catalogo(repo):
    s = open(os.path.join(repo, "js", "datos.js"), encoding="utf-8").read()
    m = re.search(r"window\.TIENDA_SEED\s*=\s*(\{.*\});", s, re.S)
    d = json.loads(m.group(1))
    return {p["id"]: p for p in d["catalogo"]["productos"] if p.get("activo")}


def precio_txt(p):
    return "$ " + f"{int(round(p['precio'])):,}".replace(",", ".") if p.get("precio") else ""


_sesion = None


def sin_motas(im):
    """Borra restos sueltos del recorte (puntitos o rayitas separados del producto, menores al 1 % de la parte más grande)."""
    try:
        import numpy as np
        from PIL import Image
        from scipy import ndimage
    except ImportError:
        return im
    arr = np.array(im)
    visible = arr[..., 3] > 12
    lab, n = ndimage.label(visible, structure=np.ones((3, 3)))
    if n <= 1:
        return im
    tam = ndimage.sum(visible, lab, range(1, n + 1))
    chicos = np.concatenate([[False], tam < tam.max() * 0.01])
    arr[..., 3][chicos[lab]] = 0
    return Image.fromarray(arr)


def sin_negro(im):
    """Vuelve transparentes los pixeles casi negros (relleno que quedó en huecos, por ejemplo bajo una manija)
    y los semitransparentes muy tenues (restos del recorte)."""
    try:
        import numpy as np
        from PIL import Image
    except ImportError:
        return im
    arr = np.array(im.convert("RGBA"))
    negro = arr[..., :3].max(axis=2) < 36
    tenue = arr[..., 3] < 64
    arr[..., 3][negro | tenue] = 0
    return Image.fromarray(arr)


def recorte(repo, ruta_rel, tmp, negro=False):
    """Devuelve un PNG con fondo transparente y recortado al producto."""
    global _sesion
    from PIL import Image
    im = Image.open(os.path.join(repo, ruta_rel))
    transparente = im.mode in ("RGBA", "LA") and im.convert("RGBA").getpixel((1, 1))[3] < 10
    if transparente:
        out = im.convert("RGBA")
        if negro:
            out = sin_negro(out)
    else:
        from rembg import remove, new_session
        if _sesion is None:
            _sesion = new_session("isnet-general-use")
        out = remove(im.convert("RGB"), session=_sesion, post_process_mask=True)
    out = sin_motas(out)
    a = out.split()[3].point(lambda v: 255 if v > 12 else 0)
    bbox = a.getbbox()
    if bbox:
        out = out.crop(bbox)
    destino = os.path.join(tmp, re.sub(r"[^a-z0-9]+", "-", ruta_rel.lower()) + ".png")
    out.save(destino)
    return "file://" + destino


def foto_tarjeta(repo, ruta_rel, caja, tmp):
    """Encuadra la foto original (sin quitar el fondo) para mostrarla en una tarjeta blanca."""
    from PIL import Image
    im = Image.open(os.path.join(repo, ruta_rel)).convert("RGBA")
    fondo = Image.new("RGBA", im.size, "white")
    fondo.alpha_composite(im)
    w, h = im.size
    x0, y0, x1, y1 = caja
    destino = os.path.join(tmp, "tarjeta-" + re.sub(r"[^a-z0-9]+", "-", ruta_rel.lower()) + ".png")
    fondo.convert("RGB").crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h))).save(destino)
    return "file://" + destino


def e(t):
    return html.escape(t or "")


CSS_BASE = """
@font-face{font-family:'Archivo';src:url('file://REPO/fonts/archivo-variable.woff2') format('woff2');font-weight:100 900;}
@font-face{font-family:'Serif';src:url('file://REPO/fonts/serif.woff2') format('woff2');}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:Wpx;height:Hpx;overflow:hidden}
body{font-family:'Archivo',sans-serif;color:#fff;background:#0B0920;
 background-image:radial-gradient(ellipse 62% 34% at 50% GLOW%,#3A22B8 0%,#22137A 38%,rgba(20,12,70,0) 72%),
 linear-gradient(#0C0A22,#0A0919);position:relative}
.logo{display:flex;align-items:center;gap:16px;font-weight:700;font-size:34px;letter-spacing:.2px}
.logo svg{width:44px;height:44px}
.chip{display:inline-block;border:2px solid #FFD400;color:#FFD400;border-radius:40px;padding:10px 26px;
 font-weight:700;font-size:26px;letter-spacing:4px;text-transform:uppercase}
.marca{color:#FFD400;font-weight:700;font-size:28px;letter-spacing:5px;text-transform:uppercase}
.serif{font-family:'Serif',serif;font-weight:400;line-height:1.02;letter-spacing:-.5px}
.bajada{color:#B8B0F2;font-size:36px;line-height:1.3}
.precio{color:#FFD400;font-weight:900;font-size:100px;letter-spacing:-1px;line-height:1}
.pill{display:inline-flex;gap:16px;align-items:center;border:2.5px solid #FFD400;border-radius:60px;
 padding:22px 44px;font-size:34px}
.pill b{color:#FFD400;font-weight:800}
.pie{color:#B8B0F2;font-size:32px}
.hexa{position:relative;display:flex;align-items:center;justify-content:center}
.hexa svg.h{position:absolute;inset:0;width:100%;height:100%}
.hexa img{position:relative;max-width:86%;max-height:80%;object-fit:contain;
 filter:drop-shadow(0 30px 40px rgba(0,0,0,.45))}
.tarjeta{width:440px;height:440px;border-radius:36px;background:#fff;overflow:hidden;border:3px solid #FFD400;
 margin-bottom:16px}
.tarjeta img{display:block;width:100%;height:100%;object-fit:cover}
.trio{position:relative;width:920px;height:500px;display:flex;justify-content:center}
.trio .lado{position:absolute;z-index:1;bottom:40px;object-fit:contain;max-width:260px;max-height:290px;filter:drop-shadow(0 24px 30px rgba(0,0,0,.5))}
.paso{display:flex;gap:36px;align-items:center;text-align:left;width:860px}
.paso .num{position:relative;flex:none;width:112px;height:126px;display:flex;align-items:center;justify-content:center;
 font-family:'Serif',serif;font-size:66px;color:#FFD400}
.paso .num svg{position:absolute;inset:0;width:100%;height:100%}
.paso .num span{position:relative;line-height:1}
.puntos{list-style:none;display:flex;flex-direction:column;gap:12px;font-size:32px;color:#E8E4FF;text-align:left}
.puntos li::before{content:"";display:inline-block;width:12px;height:12px;background:#FFD400;
 transform:rotate(45deg);margin-right:18px;vertical-align:middle}
"""

HEXA = ('<svg class="h" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M50 1 L96 25.5 L96 74.5 L50 99 L4 74.5 L4 25.5 Z" '
        'fill="none" stroke="#9A7630" stroke-width="0.35" vector-effect="non-scaling-stroke" style="stroke-width:2.5px"/></svg>')


def bloque_producto(prod, centrado=True, tam_titulo=112):
    ali = "center" if centrado else "flex-start"
    partes = []
    if prod.get("marca"):
        partes.append(f'<div class="marca">{e(prod["marca"])}</div>')
    partes.append(f'<div class="serif" style="font-size:{tam_titulo}px">{e(prod["titulo"])}</div>')
    if prod.get("bajada"):
        partes.append(f'<div class="bajada">{e(prod["bajada"])}</div>')
    if prod.get("puntos"):
        lis = "".join(f"<li>{e(x)}</li>" for x in prod["puntos"][:3])
        partes.append(f'<ul class="puntos" style="margin-top:14px;align-self:{ali}">{lis}</ul>')
    return f'<div style="display:flex;flex-direction:column;align-items:{ali};text-align:{"center" if centrado else "left"};gap:14px">{"".join(partes)}</div>'


def medida_tarjeta(repo, ruta_rel, caja, ancho_max=900, alto_max=760):
    """Ancho y alto de la tarjeta de historia con la proporción del encuadre."""
    from PIL import Image
    w, h = Image.open(os.path.join(repo, ruta_rel)).size
    x0, y0, x1, y1 = caja
    prop = ((x1 - x0) * w) / max(1, (y1 - y0) * h)
    ancho, alto = ancho_max, ancho_max / prop
    if alto > alto_max:
        ancho, alto = alto_max * prop, alto_max
    return int(round(ancho)), int(round(alto))


def preparar_productos(spec, cat, repo, tmp):
    lista = []
    for item in spec.get("productos", []):
        p = cat.get(item["id"])
        if not p:
            sys.exit(f"Producto inexistente o inactivo en el catálogo: {item['id']}")
        if "precio" in item and not isinstance(item["precio"], bool):
            sys.exit("El precio no se escribe a mano: usá \"precio\": true o false.")
        ruta = item.get("imagen") or p["imagen"]
        if ruta not in [p["imagen"]] + p.get("imagenes", []):
            sys.exit(f"La imagen {ruta} no es del producto {p['id']}")
        if not os.path.exists(os.path.join(repo, ruta)):
            sys.exit(f"Falta la foto {ruta}")
        lista.append({
            "marca": item.get("marca", p["marca"]),
            "titulo": item.get("titulo") or p["nombre"],
            "bajada": item.get("bajada", ""),
            "puntos": item.get("puntos", []),
            "precio": precio_txt(p) if item.get("precio", True) else "",
            "tarjeta": bool(item.get("tarjeta")),
            "al_borde": bool(item.get("al_borde")),
            "tarjeta_wh": medida_tarjeta(repo, ruta, item["tarjeta"]) if item.get("tarjeta") and item.get("tarjeta_proporcion") else None,
            "img": foto_tarjeta(repo, ruta, item["tarjeta"], tmp) if item.get("tarjeta") else recorte(repo, ruta, tmp, bool(item.get("sin_negro"))),
        })
    return lista


def pie_contacto(spec):
    cta = spec.get("cta", "Pedilo por WhatsApp")
    pie = spec.get("pie", "Envíos a todo el país y retiro en Berazategui")
    return (f'<div class="pill">{e(cta)} <b>{WHATSAPP}</b></div>'
            + (f'<div class="pie">{e(pie)}</div>' if pie else ""))


def html_historia(spec, prods):
    pl = spec.get("plantilla", "producto")
    chip = f'<div class="chip">{e(spec["etiqueta"])}</div>' if spec.get("etiqueta") else ""
    arriba = f'<div class="logo">{LOGO}Hivetronic</div>{chip}'
    if pl == "producto":
        p = prods[0]
        tw, th = p.get("tarjeta_wh") or (660, 660)
        foto = (f'<div class="tarjeta" style="width:{tw}px;height:{th}px;border-radius:48px;margin:40px 0 50px">'
                f'<img src="{p["img"]}"></div>' if p["tarjeta"] else
                f'<div class="hexa" style="width:700px;height:780px">{HEXA}<img src="{p["img"]}"></div>')
        medio = (foto
                 + bloque_producto(p)
                 + (f'<div class="precio">{e(p["precio"])}</div>' if p["precio"] else ""))
    elif pl == "duo":
        cols = []
        for p in prods[:2]:
            cols.append(
                f'<div style="width:470px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center">'
                + (f'<div class="tarjeta"><img src="{p["img"]}"></div>' if p["tarjeta"] else
                   f'<div class="hexa" style="width:440px;height:500px">{HEXA}<img src="{p["img"]}"></div>')
                + (f'<div class="marca" style="font-size:24px">{e(p["marca"])}</div>' if p["marca"] else "")
                + f'<div class="serif" style="font-size:64px">{e(p["titulo"])}</div>'
                + (f'<div class="bajada" style="font-size:30px">{e(p["bajada"])}</div>' if p["bajada"] else "")
                + (f'<div class="precio" style="font-size:60px">{e(p["precio"])}</div>' if p["precio"] else "")
                + "</div>")
        titulo = f'<div class="serif" style="font-size:120px;text-align:center">{e(spec.get("titulo", "¿Cuál te llevás?"))}</div>'
        bajada = f'<div class="bajada" style="text-align:center;max-width:860px">{e(spec["bajada"])}</div>' if spec.get("bajada") else ""
        medio = titulo + bajada + f'<div style="display:flex;gap:40px;align-items:flex-start">{"".join(cols)}</div>'
    else:  # texto
        parr = "".join(f'<p style="font-size:42px;line-height:1.38;color:#E8E4FF">{e(x)}</p>' for x in spec.get("parrafos", []))
        img = ""
        if prods:
            img = f'<div class="hexa" style="width:520px;height:560px">{HEXA}<img src="{prods[0]["img"]}"></div>'
        pasos = "".join(
            f'<div class="paso"><div class="num">{HEXA.replace("#9A7630", "#FFD400")}<span>{i}</span></div>'
            f'<div><div class="serif" style="font-size:68px">{e(x["titulo"])}</div>'
            f'<div class="bajada" style="font-size:38px;margin-top:8px">{e(x["texto"])}</div></div></div>'
            for i, x in enumerate(spec.get("pasos", []), 1))
        if pasos:
            pasos = f'<div style="display:flex;flex-direction:column;gap:64px;margin-top:70px">{pasos}</div>'
        medio = (f'<div class="serif" style="font-size:{spec.get("tam_titulo", 124)}px;text-align:center;max-width:940px">{e(spec.get("titulo", ""))}</div>'
                 + (f'<div class="bajada" style="text-align:center;max-width:900px">{e(spec["bajada"])}</div>' if spec.get("bajada") else "")
                 + img + pasos
                 + f'<div style="display:flex;flex-direction:column;gap:26px;max-width:900px;text-align:center">{parr}</div>')
    return (f'<div style="position:absolute;inset:0;padding:150px 70px 150px;display:flex;flex-direction:column;'
            f'align-items:center;justify-content:space-between">'
            f'<div style="display:flex;flex-direction:column;align-items:center;gap:34px">{arriba}</div>'
            f'<div style="display:flex;flex-direction:column;align-items:center;gap:30px">{medio}</div>'
            f'<div style="display:flex;flex-direction:column;align-items:center;gap:30px">{pie_contacto(spec)}</div></div>')


def html_post(spec, prods):
    pl = spec.get("plantilla", "producto")
    cont = f'<div class="pie" style="font-size:30px">{e(spec["contador"])}</div>' if spec.get("contador") else ""
    arriba = f'<div style="display:flex;justify-content:space-between;align-items:center"><div class="logo">{LOGO}Hivetronic</div>{cont}</div>'
    chip = f'<div><span class="chip">{e(spec["etiqueta"])}</span></div>' if spec.get("etiqueta") else ""
    if pl == "producto":
        p = prods[0]
        foto = (f'<img class="sangra" style="position:absolute;max-width:none;max-height:none;width:960px;right:-258px" src="{p["img"]}">'
                if p["al_borde"] else f'<img src="{p["img"]}">')
        medio = (f'<div style="display:flex;justify-content:center"><div class="hexa" style="width:600px;height:640px">{HEXA}{foto}</div></div>'
                 f'<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:30px">'
                 + bloque_producto(p, centrado=False, tam_titulo=104)
                 + (f'<div class="precio" style="font-size:72px;white-space:nowrap">{e(p["precio"])}</div>' if p["precio"] else "")
                 + "</div>")
    else:  # texto (tapa o cierre de carrusel)
        parr = "".join(f'<p style="font-size:38px;line-height:1.38;color:#E8E4FF">{e(x)}</p>' for x in spec.get("parrafos", []))
        img = ""
        if prods:
            img = f'<div style="display:flex;justify-content:center"><div class="hexa" style="width:440px;height:470px">{HEXA}<img src="{prods[0]["img"]}"></div></div>'
        if len(prods) >= 3:
            img = (f'<div class="trio"><img class="lado" style="left:0" src="{prods[1]["img"]}"><img class="lado" style="right:0" src="{prods[2]["img"]}">'
                   f'<div class="hexa" style="width:470px;height:500px">{HEXA}<img style="max-height:88%;max-width:80%" src="{prods[0]["img"]}"></div></div>')
        medio = (chip + img
                 + f'<div class="serif" style="font-size:{spec.get("tam_titulo", 116)}px">{e(spec.get("titulo", ""))}</div>'
                 + (f'<div class="bajada">{e(spec["bajada"])}</div>' if spec.get("bajada") else "")
                 + f'<div style="display:flex;flex-direction:column;gap:20px">{parr}</div>')
        chip = ""
    abajo = (f'<div style="border-top:1.5px solid rgba(184,176,242,.25);padding-top:30px;display:flex;justify-content:space-between" class="pie">'
             f'<span>Pedidos por WhatsApp {WHATSAPP}</span><span>@hivetronic</span></div>')
    return (f'<div style="position:absolute;inset:0;padding:70px 80px 60px;display:flex;flex-direction:column;justify-content:space-between">'
            f'{arriba}{chip}<div style="display:flex;flex-direction:column;gap:22px">{medio}</div>{abajo}</div>')


def render(spec, salida, repo):
    from PIL import Image
    from playwright.sync_api import sync_playwright
    cat = cargar_catalogo(repo)
    formato = spec.get("formato", "historia")
    W, H, glow = (1080, 1920, 38) if formato == "historia" else (1080, 1350, 42)
    with tempfile.TemporaryDirectory() as tmp:
        prods = preparar_productos(spec, cat, repo, tmp)
        if spec.get("plantilla", "producto") in ("producto",) and not prods:
            sys.exit("La plantilla producto necesita un producto")
        if spec.get("plantilla") == "duo" and len(prods) < 2:
            sys.exit("La plantilla duo necesita dos productos")
        cuerpo = html_historia(spec, prods) if formato == "historia" else html_post(spec, prods)
        css = (CSS_BASE.replace("REPO", os.path.abspath(repo)).replace("Wpx", f"{W}px")
               .replace("Hpx", f"{H}px").replace("GLOW", str(glow)))
        doc = f'<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>{css}</style></head><body>{cuerpo}</body></html>'
        ruta_html = os.path.join(tmp, "pieza.html")
        open(ruta_html, "w", encoding="utf-8").write(doc)
        png = os.path.join(tmp, "pieza.png")
        with sync_playwright() as pw:
            b = pw.chromium.launch()
            pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
            pg.goto("file://" + ruta_html)
            pg.wait_for_timeout(400)
            desborde = pg.evaluate("""() => { const r=[]; for (const el of document.querySelectorAll('body *:not(.sangra)')) {
                const b=el.getBoundingClientRect(); if (b.width && (b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1)) r.push(el.className||el.tagName);} return r; }""")
            pg.screenshot(path=png)
            b.close()
        Image.open(png).convert("RGB").save(salida, "JPEG", quality=90, optimize=True, progressive=True)
    if desborde:
        print("AVISO: hay elementos que se salen de la pieza:", desborde)
    print("ok", salida, f"{os.path.getsize(salida)//1024} KB")


def main():
    args = sys.argv[1:]
    repo = "/home/claude/hivetronic-"
    if "--repo" in args:
        i = args.index("--repo"); repo = args[i + 1]; del args[i:i + 2]
    if not args:
        sys.exit(__doc__)
    cmd = args[0]
    if cmd == "catalogo":
        filtro = " ".join(args[1:]).lower()
        for p in cargar_catalogo(repo).values():
            linea = f'{p["id"]} | {p["marca"]} | {p["categoria"]}/{p["subcategoria"]} | {precio_txt(p) or "sin precio"} | {p["nombre"]}'
            if filtro in linea.lower():
                print(linea)
    elif cmd == "producto":
        print(json.dumps(cargar_catalogo(repo)[args[1]], ensure_ascii=False, indent=1))
    elif cmd == "render":
        render(json.load(open(args[1], encoding="utf-8")), args[2], repo)
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
