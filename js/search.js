/*
 * search.js — Buscador con sinónimos, tolerancia a errores de tipeo,
 * sugerencias en vivo y filtros rápidos.
 */
(function () {
  'use strict';
  const { norm } = window.U;

  // Frases que se reemplazan antes de buscar (la gente escribe de muchas formas)
  const FRASES = [
    [/\b(tipo c|type c|usb c|usbc|tipo-c)\b/g, 'usb-c'],
    [/\b(usb a|usba|tipo a)\b/g, 'usb-a'],
    [/\b(micro sd|micro-sd|microsd|tarjeta de memoria|tarjeta sd|memoria sd)\b/g, 'microsd'],
    [/\b(micro usb|microusb|micro-usb)\b/g, 'micro'],
    [/\b(camara web|web cam)\b/g, 'webcam'],
    [/\b(tv box|tvbox|tv stick|fire tv)\b/g, 'tvbox'],
    [/\b(smart watch|reloj inteligente)\b/g, 'smartwatch'],
    [/\b(smart band|pulsera inteligente)\b/g, 'smartband'],
    [/\b(disco solido|disco rigido|disco duro)\b/g, 'disco'],
    [/\b(mouse pad|mousepad|pad mouse)\b/g, 'mousepad'],
    [/\b(powerbank|power-bank|bateria externa|bateria portatil|cargador portatil)\b/g, 'power bank'],
    [/\b(barra de sonido|soundbar)\b/g, 'barra'],
    [/\b(secador de pelo|seca pelo|secapelo|secapelos|hair dryer|hairdryer)\b/g, 'secador'],
    [/\b(2 en 1|2en1|dos en uno)\b/g, '2-en-1'],
    [/\b(3 en 1|3en1|tres en uno)\b/g, '3-en-1'],
    [/\b(tira de neon|neon led)\b/g, 'neon'],
    [/\b(\d+)\s?w\b/g, '$1w'],
    [/\b(\d+)\s?mah\b/g, '$1mah']
  ];

  // Grupos de sinónimos: buscar cualquiera encuentra a todos
  const GRUPOS = [
    ['parlante', 'parlantes', 'bocina', 'altavoz', 'speaker', 'bafle', 'parlantito'],
    ['cargador', 'cargadores', 'fuente', 'charger'],
    ['cable', 'cables', 'cordon', 'cablecito'],
    ['auriculares', 'auricular', 'headphones', 'audifonos', 'vincha'],
    ['lightning', 'iphone', 'apple'],
    ['inalambrico', 'inalambrica', 'wireless', 'qi', 'qi2', 'magsafe', 'magnetica', 'magnetico'],
    ['zapatilla', 'alargue', 'prolongador', 'regleta', 'multiple'],
    ['hub', 'dock', 'multipuerto'],
    ['notebook', 'laptop', 'macbook', 'computadora'],
    ['auto', 'coche', 'vehiculo'],
    ['auxiliar', 'aux', 'plug', 'jack'],
    ['adaptador', 'otg', 'conversor'],
    ['soporte', 'base', 'holder', 'sujetador'],
    ['secador', 'secadores'],
    ['cortadora', 'cortadoras', 'maquinita', 'trimmer', 'patillera', 'cortapelo', 'cortapelos'],
    ['afeitadora', 'afeitadoras', 'rasuradora', 'shaver'],
    ['estereo', 'estereos', 'autoestereo', 'autostereo', 'stereo', 'radio'],
    ['aro', 'aros', 'ring', 'anillo'],
    ['tripode', 'tripodes'],
    ['pila', 'pilas'],
    ['traductor', 'traductores', 'traduccion', 'traducir'],
    ['v8', 'micro usb', 'microusb'],
    ['joystick', 'joistick', 'yostick', 'mando', 'gamepad'],
    ['ps4', 'playstation', 'play'],
    ['tira', 'tiras'],
    ['led', 'leds'],
    ['neon', 'neones'],
    ['pendrive', 'pendrives', 'pen'],
    ['microsd', 'memoria', 'memorias', 'sd'],
    ['mouse', 'mouses', 'mause', 'raton'],
    ['teclado', 'teclados', 'keyboard'],
    ['router', 'routers', 'modem', 'repetidor', 'extensor'],
    ['mousepad', 'pad'],
    ['camara', 'camaras', 'seguridad', 'vigilancia'],
    ['webcam', 'webcams'],
    ['reloj', 'relojes', 'smartwatch', 'smartband', 'pulsera', 'band'],
    ['microfono', 'microfonos', 'mic', 'corbatero'],
    ['disco', 'discos', 'ssd', 'hdd'],
    ['alexa', 'echo'],
    ['tvbox', 'roku'],
    ['tv', 'tele', 'televisor', 'television'],
    ['consola', 'consolas', 'retro'],
    ['gamer', 'gaming', 'juegos'],
    ['silla', 'sillas'],
    ['inflador', 'compresor', 'compressor'],
    ['destornillador', 'atornillador']
  ];
  const SINONIMOS = new Map();
  GRUPOS.forEach((g) => g.forEach((w) => SINONIMOS.set(w, g)));

  const VACIAS = new Set(['de', 'del', 'para', 'con', 'el', 'la', 'los', 'las', 'un', 'una', 'y', 'a', 'en', 'por', 'que', 'mi', 'al']);

  function prepararTexto(t) {
    let s = norm(t);
    FRASES.forEach(([re, rep]) => (s = s.replace(re, rep)));
    return s;
  }

  function tokens(q) {
    return prepararTexto(q)
      .split(/[^a-z0-9\-ñ]+/)
      .filter((t) => t && !VACIAS.has(t));
  }

  function distancia(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++)
      for (let j = 1; j <= b.length; j++)
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return dp[a.length][b.length];
  }

  // Índice por producto (se rearma cuando cambia el catálogo)
  let indice = null;
  function armarIndice() {
    const S = window.Store;
    indice = S.productos.map((p) => {
      const cat = S.categoria(p.categoria);
      const campos = {
        nombre: tokens(p.nombre),
        marca: tokens(p.marca),
        categoria: tokens((cat ? cat.nombre : '') + ' ' + p.categoria + ' ' + (cat && p.subcategoria ? ((cat.subcategorias || []).find((x) => x.id === p.subcategoria) || {}).nombre || '' : '')),
        etiquetas: (p.etiquetas || []).flatMap((t) => [t, ...t.split('-')]).map(norm),
        detalle: tokens(Object.values(p.especificaciones || {}).join(' ') + ' ' + (p.sku || '')),
        descripcion: tokens(p.descripcion)
      };
      return { p, campos };
    });
    vocabulario = new Set(indice.flatMap((i) => [...i.campos.nombre, ...i.campos.marca, ...i.campos.categoria]).filter((w) => w.length > 3));
  }
  let vocabulario = new Set();
  window.Store.on(() => (indice = null));

  const PESOS = { nombre: 10, marca: 7, categoria: 6, etiquetas: 4, detalle: 2, descripcion: 1 };

  function puntajeToken(t, campos) {
    const variantes = SINONIMOS.get(t) || [t];
    let mejor = 0;
    for (const [campo, palabras] of Object.entries(campos)) {
      palabras.forEach((w, posicion) => {
        for (const v of variantes) {
          let s = 0;
          if (w === v) s = PESOS[campo];
          else if (v.length >= 2 && w.startsWith(v)) s = PESOS[campo] * 0.8;
          else if (v.length >= 4 && w.includes(v)) s = PESOS[campo] * 0.5;
          if (s && v !== t) s *= 0.85; // un sinónimo pesa un poco menos que la palabra exacta
          if (s && campo === 'nombre' && posicion === 0) s += 3; // la primera palabra del nombre dice qué es el producto
          if (s > mejor) mejor = s;
        }
      });
    }
    if (!mejor && t.length >= 4 && /^[a-zñ]+$/.test(t)) {
      // Tolerancia a errores de tipeo (solo palabras comunes, no códigos como usb-c o 20w)
      const tope = t.length >= 7 ? 2 : 1;
      for (const [campo, palabras] of Object.entries(campos)) {
        if (campo === 'descripcion') continue;
        for (const w of palabras) if (w.length >= 4 && distancia(t, w) <= tope) mejor = Math.max(mejor, PESOS[campo] * 0.45);
      }
    }
    return mejor;
  }

  /** Busca y devuelve productos ordenados por relevancia */
  function buscar(q) {
    if (!indice) armarIndice();
    const ts = tokens(q);
    if (!ts.length) return [];
    const res = [];
    for (const item of indice) {
      let total = 0;
      let todos = true;
      for (const t of ts) {
        const s = puntajeToken(t, item.campos);
        // Una palabra que solo aparece en la descripción no alcanza para que el producto coincida
        if (s < 1.5) {
          todos = false;
          break;
        }
        total += s;
      }
      if (todos) res.push({ p: item.p, s: total + Math.min(3, (item.p.vendidos || 0) / 300) + (window.Store.disponible(item.p) ? 1 : -2) + (item.p.imagen ? 0.5 : 0) });
    }
    return res.sort((a, b) => b.s - a.s).map((r) => r.p);
  }

  /** "¿Quisiste decir...?" cuando no hay resultados */
  function sugerirCorreccion(q) {
    if (!indice) armarIndice();
    const ts = tokens(q);
    let cambio = false;
    const corregidos = ts.map((t) => {
      if (SINONIMOS.has(t) || vocabulario.has(t)) return t;
      let mejor = null, dist = 3;
      vocabulario.forEach((w) => {
        const d = distancia(t, w);
        if (d < dist) {
          dist = d;
          mejor = w;
        }
      });
      if (mejor && dist <= 2) {
        cambio = true;
        return mejor;
      }
      return t;
    });
    return cambio ? corregidos.join(' ') : null;
  }

  /** Sugerencias para el desplegable del buscador */
  function sugerencias(q) {
    const S = window.Store;
    const productos = buscar(q).slice(0, 5);
    const nq = tokens(q);
    const categorias = S.categorias.filter((c) => nq.some((t) => tokens(c.nombre).some((w) => w.startsWith(t) || (SINONIMOS.get(t) || []).includes(w)))).slice(0, 2);
    return { productos, categorias, total: buscar(q).length };
  }

  // ---------- Filtros ----------
  const FILTROS_RAPIDOS = [
    { id: 'ofertas', texto: 'En oferta', prueba: (p) => window.Store.enOferta(p) },
    { id: 'top', texto: 'Más vendidos', prueba: (p) => window.Store.esMasVendido(p) },
    { id: 'foto', texto: 'Con foto', prueba: (p) => !!p.imagen },
    { id: 'precio', texto: 'Con precio', prueba: (p) => !window.Store.aConsultar(p) },
    { id: 'envio', texto: 'Envío gratis', prueba: (p) => window.Store.envioGratis(p) },
    { id: 'stock', texto: 'Con stock', prueba: (p) => window.Store.disponible(p) },
    { id: 'cuotas', texto: '12 cuotas sin interés', prueba: (p) => (p.cuotasSinInteres || 1) >= 12 },
    { id: 'nuevo', texto: 'Nuevos', prueba: (p) => (p.etiquetas || []).includes('nuevo') }
  ];

  const ORDENES = [
    { id: 'relevancia', texto: 'Más relevantes' },
    { id: 'vendidos', texto: 'Más vendidos' },
    { id: 'precio-asc', texto: 'Menor precio' },
    { id: 'precio-desc', texto: 'Mayor precio' },
    { id: 'descuento', texto: 'Mayor descuento' },
    { id: 'rating', texto: 'Mejor calificados' }
  ];

  /** Aplica filtros sobre una lista. f = { rapidos:Set, marcas:Set, min, max, orden } */
  function filtrar(lista, f) {
    let out = lista.filter((p) => {
      for (const id of f.rapidos) {
        const r = FILTROS_RAPIDOS.find((x) => x.id === id);
        if (r && !r.prueba(p)) return false;
      }
      if (f.marcas.size && !f.marcas.has(p.marca)) return false;
      if ((f.min || f.max) && !(p.precio > 0)) return false;
      if (f.min && p.precio < f.min) return false;
      if (f.max && p.precio > f.max) return false;
      return true;
    });
    const desc = (p) => (p.precioAnterior ? 1 - p.precio / p.precioAnterior : 0);
    const sinPrecio = (p) => (p.precio > 0 ? 0 : 1);
    const orden = {
      'precio-asc': (a, b) => sinPrecio(a) - sinPrecio(b) || a.precio - b.precio,
      'precio-desc': (a, b) => sinPrecio(a) - sinPrecio(b) || b.precio - a.precio,
      vendidos: (a, b) => (b.vendidos || 0) - (a.vendidos || 0),
      descuento: (a, b) => desc(b) - desc(a),
      rating: (a, b) => (b.rating || 0) - (a.rating || 0) || (b.opiniones || 0) - (a.opiniones || 0)
    }[f.orden];
    if (orden) out = out.slice().sort(orden);
    // Siempre los sin stock al final
    const disp = (p) => (window.Store.disponible(p) ? 0 : 1);
    return out.slice().sort((a, b) => disp(a) - disp(b));
  }

  /** Rangos de precio "lindos" según la lista */
  function rangosPrecio(todos) {
    const lista = todos.filter((p) => p.precio > 0);
    if (lista.length < 4) return [];
    const precios = lista.map((p) => p.precio).sort((a, b) => a - b);
    const q = (x) => precios[Math.floor((precios.length - 1) * x)];
    const redondo = (n) => {
      const m = Math.pow(10, Math.max(3, String(Math.round(n)).length - 2));
      return Math.round(n / m) * m;
    };
    const cortes = [...new Set([redondo(q(0.33)), redondo(q(0.66))])].filter((x) => x > 0);
    if (cortes.length < 2) return [];
    return [
      { min: 0, max: cortes[0] },
      { min: cortes[0], max: cortes[1] },
      { min: cortes[1], max: 0 }
    ];
  }

  // Búsquedas recientes
  const recientes = {
    lista: () => window.U.leer('busquedas', []),
    sumar(q) {
      const t = String(q).trim();
      if (!t) return;
      const l = [t, ...this.lista().filter((x) => norm(x) !== norm(t))].slice(0, 5);
      window.U.guardar('busquedas', l);
    },
    limpiar: () => window.U.borrar('busquedas')
  };

  const POPULARES = ['parlante bluetooth', 'jbl', 'secador de pelo', 'auriculares inalámbricos', 'cable tipo c', 'tira led'];

  window.Search = { buscar, sugerencias, sugerirCorreccion, filtrar, rangosPrecio, FILTROS_RAPIDOS, ORDENES, recientes, POPULARES, tokens };
})();
