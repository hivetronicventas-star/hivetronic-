/* novedades/regalos.js — 2026-12-20 — "Generador de regalos" (portada y #/regalos). Idea de Best Buy (bestbuy.com/gifts:
   "gift idea generator" con qué le gusta y rango de precio). Caja de regalo en LEDs + productos REALES (precio y stock de hoy).
   Deja window.Novedades.regalos para el Amigo invisible. */
(function () {
  'use strict';
  try {
  const N = (window.Novedades = window.Novedades || {});
  N.modulos = N.modulos || {};
  const S = window.Store, U = window.U;
  const esc = U.esc, plata = U.plata;
  const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Qué le gusta ----------
  const nom = (p) => p.nombre || '';
  const en = (p, cats, subs) => cats.indexOf(p.categoria) !== -1 && (!subs || subs.indexOf(p.subcategoria) !== -1);
  const tiene = (p, re) => re.test(nom(p)), GAMER = /gamer|gaming/i;
  const PARA = [
    { id: 'todo', n: 'De todo', f: () => true },
    { id: 'musica', n: 'Música', f: (p) => en(p, ['parlantes']) || en(p, ['auriculares'], ['bluetooth', 'con-cable']) },
    { id: 'gamer', n: 'Gamer', f: (p) => en(p, ['gaming']) || en(p, ['auriculares'], ['gamer']) || (en(p, ['computacion', 'parlantes']) && tiene(p, GAMER)) },
    { id: 'celu', n: 'El celu', f: (p) => en(p, ['celulares', 'cargadores', 'soportes-auto', 'relojes']) || en(p, ['cables-adaptadores'], ['usb', 'multiples']) || en(p, ['almacenamiento'], ['micro-sd']) || (en(p, ['varios']) && tiene(p, /funda/i)) },
    { id: 'compu', n: 'Compu y estudio', f: (p) => (en(p, ['computacion']) && !tiene(p, GAMER)) || en(p, ['almacenamiento'], ['pendrives', 'discos']) || (en(p, ['parlantes'], ['pc']) && !tiene(p, GAMER)) || en(p, ['redes'], ['adaptadores-wifi']) || (en(p, ['iluminacion-led']) && tiene(p, /escritorio|flexible/i)) },
    { id: 'casa', n: 'La casa', f: (p) => en(p, ['tv-hogar', 'camaras', 'iluminacion-led']) || en(p, ['redes'], ['routers', 'extensores']) || (en(p, ['varios']) && tiene(p, /tornillador|inflador|espejo/i)) },
    { id: 'estilo', n: 'Cuidado y estilo', f: (p) => en(p, ['secadores']) || en(p, ['relojes'], ['relojes', 'pulseras']) || tiene(p, /espejo|anteojos|lentes con audio|orejitas|orejas de gato/i) }
  ];
  const ICONOS = {
    todo: '<path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20"/><path d="M12 7.5C10.5 4 6.5 3.6 6.5 5.6S10 7.5 12 7.5zm0 0c1.5-3.5 5.5-3.9 5.5-1.9S14 7.5 12 7.5z"/>',
    musica: '<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    gamer: '<path d="M7 8.5h10a4.5 4.5 0 0 1 4.5 4.5v.6a3 3 0 0 1-5.3 2L14.8 14H9.2l-1.4 1.6a3 3 0 0 1-5.3-2V13A4.5 4.5 0 0 1 7 8.5z"/><path d="M7.5 10.8v3.4M5.8 12.5h3.4M15.5 11.5h.01M17.5 13.5h.01"/>',
    celu: '<rect x="7" y="2.5" width="10" height="19" rx="2.3"/><path d="M11 18.3h2"/>',
    compu: '<rect x="4" y="5" width="16" height="11" rx="1.6"/><path d="M2 19.5h20"/>',
    casa: '<path d="M3 11.2l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5M10 20v-5h4v5"/>',
    estilo: '<path d="M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>'
  };
  const icono = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[id] || ICONOS.todo}</svg>`;

  // ---------- Cuánto querés gastar (precio > min y <= max) ----------
  const BANDAS = [
    { id: '1', min: 0, max: 10000 },
    { id: '2', min: 10000, max: 25000 },
    { id: '3', min: 25000, max: 50000 },
    { id: '4', min: 50000, max: 100000 },
    { id: '5', min: 100000, max: Infinity }
  ];
  const nombreBanda = (b) => (b.min === 0 ? 'Hasta ' + plata(b.max) : b.max === Infinity ? 'Más de ' + plata(b.min) : plata(b.min) + ' a ' + plata(b.max));
  const bandaDe = (precio) => (BANDAS.find((b) => precio > b.min && precio <= b.max) || BANDAS[1]).id;
  const cuenta = (n) => (n === 0 ? 'Sin ideas' : n === 1 ? '1 idea' : n + ' ideas');

  function temporada() {
    const h = new Date(), m = h.getMonth(), d = h.getDate();
    if (m === 11 && d <= 24) return 'Regalos de Navidad';
    if ((m === 11 && d >= 25) || (m === 0 && d <= 6)) return 'Regalos de Reyes';
    return 'Ideas para regalar';
  }

  // ---------- Ideas: reales, variadas por categoría, en otro orden cada día ----------
  const dia = () => { const h = new Date(); return Math.floor((h.getTime() - h.getTimezoneOffset() * 60000) / 86400000); };
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const regaleable = (p) => p && S.disponible(p) && !S.aConsultar(p) && !/^pilas\b/i.test(nom(p));
  function ideas(para, banda) {
    const P = PARA.find((x) => x.id === para) || PARA[0];
    const b = banda && typeof banda === 'object' ? banda : BANDAS.find((x) => x.id === banda) || BANDAS[1];
    const d = String(dia());
    const grupos = {};
    S.productos.forEach((p) => {
      const pr = Number(p.precio);
      if (pr > b.min && pr <= b.max && regaleable(p) && P.f(p)) (grupos[p.categoria] = grupos[p.categoria] || []).push(p);
    });
    const etiqueta = (p) => ((p.etiquetas || []).indexOf('regalo') !== -1 ? 0 : 1); // marcados "regalo" por la tienda, primero
    const foto = (p) => (p.imagen ? 0 : 1);
    const filas = Object.keys(grupos)
      .map((g) => grupos[g].sort((a, c) => etiqueta(a) - etiqueta(c) || foto(a) - foto(c) || hash(a.id + d) - hash(c.id + d)))
      .sort((a, c) => etiqueta(a[0]) - etiqueta(c[0]) || hash(a[0].categoria + d) - hash(c[0].categoria + d));
    const out = [];
    for (let i = 0, hay = true; hay; i++) { hay = false; filas.forEach((f) => { if (f[i]) { out.push(f[i]); hay = true; } }); }
    return out;
  }

  const MAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  function tarjeta(p, i) {
    const url = '#/p/' + encodeURIComponent(p.id);
    return `<li class="nv-rg-card" style="--i:${i || 0}">
      <a class="nv-rg-foto" href="${url}" tabindex="-1" aria-hidden="true">${window.Art.producto(p)}</a>
      <a class="nv-rg-nombre" href="${url}">${esc(p.nombre)}</a>
      <div class="nv-rg-pie"><strong>${esc(plata(p.precio))}</strong>
      <button type="button" data-accion="agregar-rapido" data-id="${esc(p.id)}" aria-label="Agregar al carrito: ${esc(p.nombre)}">${MAS}</button></div>
    </li>`;
  }

  // ---------- Caja de regalo en LEDs ----------
  // o: { W, H, caja: { cx, bw, bh }, textos: [{ s, x, y, c }], numero: { x, y }, sola: se abre cada tanto }
  const ARCO = ['#FF2B4E', '#FF8A00', '#FFD400', '#9BFF4A', '#22D3EE', '#2F6BFF', '#C04BFF', '#FF7AC0'];
  const MONO = ['YY...YY', 'Y.Y.Y.Y', '.YYYYY.'];
  function led(canvas, o) {
    const Px = window.Lab && window.Lab.pixeles;
    if (!Px || !canvas) return null;
    const W = o.W || 64, H = o.H || 20, caja = o.caja || null;
    const col = new Array(W * H), luz = new Float32Array(W * H);
    let pant = null, ancho = 0, k = 0, reloj = 0, ver = false, io = null;
    let estado = 'cerrada', t0 = 0, auto = false, luegoAbrir = false, conf = [], textos = o.textos || [], numObj = null, numVis = null, marq = null, mx = 0, mcols = null;
    const crear = () => { ancho = canvas.clientWidth; if (!ancho) return false; pant = Px.crearPantalla(canvas, { filas: H, celda: ancho / (W + 0.01) }); return true; };
    const s = (x, y, c, b) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; col[i] = c; luz[i] = b == null ? 1 : b; };
    const glifos = (txt, x, y, color) => {
      Px.textoAColumnas(txt).forEach((c, i) => c.forEach((on, j) => { if (on) s(x + i, y + j, typeof color === 'function' ? color(x + i) : color, 1); }));
    };
    const azar = (n) => { const v = Math.sin(n * 127.1 + 3.3) * 43758.5; return v - Math.floor(v); };
    const arco = (x) => Px.colorArco(k / 60 + x / W * 0.7);

    function pintarCaja() {
      const { cx, bw, bh } = caja;
      const t = k - t0;
      let dx = 0, tapaY = 0, tapaX = 0, tapa = true, rayos = 0;
      if (estado === 'cerrada') { const f = (k + 20) % 46; tapaY = [0, -1, -1, 0, -1, 0][f] || 0; }
      else if (estado === 'sacude') { dx = [1, -1, 1, -1, 1, -1, 0][t] || 0; tapaY = t % 2 ? -1 : 0; }
      else if (estado === 'abierta') {
        if (reducir()) tapa = false;
        else { tapaY = -1.9 * t + 0.05 * t * t; tapaX = -0.45 * t; if (t > 19 || H - bh - 1 + tapaY < 0) tapa = false; }
        rayos = reducir() ? 0.8 : Math.min(1, t / 4);
      } else if (estado === 'cae') { const f = Math.min(1, t / 7); tapaY = -(H) * (1 - f) * (1 - f); if (t === 7) tapaY = 1; }
      const x0 = cx - bw / 2 + dx, top = H - bh;
      if (rayos) for (let x = x0 + 2; x < x0 + bw - 2; x++) for (let j = 1; j <= 6; j++) {
        const fl = reducir() ? 1 : 0.7 + 0.3 * Math.sin(k / 2 + x * 1.7 + j);
        const b = rayos * fl * (0.62 - j * 0.085) * ((x + j + (k >> 1)) % 3 === 0 ? 1 : 0.55);
        if (b > 0.04) s(x, top - j, j < 3 ? '#FFF3A6' : '#FFD400', b);
      }
      for (let y = top; y < H; y++) for (let x = x0; x < x0 + bw; x++) {
        const borde = x === x0 || x === x0 + bw - 1 || y === H - 1;
        const dib = ((x - x0) * 2 + (y - top) * 3) % 7 === 0;
        s(x, y, dib ? '#B4A3FF' : '#5530F2', borde ? 0.62 : dib ? 0.95 : 0.85);
      }
      for (let y = top; y < H; y++) { s(cx - 1 + dx, y, '#FFD400', 1); s(cx + dx, y, '#FFD400', 1); }
      if (tapa) {
        const ly = top - 3 + Math.round(tapaY), lx0 = x0 - 1 + Math.round(tapaX);
        for (let j = 0; j < 3; j++) for (let x = lx0; x < lx0 + bw + 2; x++) s(x, ly + j, j === 2 ? '#C3123C' : '#FF2B4E', j === 2 ? 0.75 : 0.95);
        const c = lx0 + bw / 2 + 1;
        for (let j = 0; j < 3; j++) { s(c - 1, ly + j, '#FFD400', 1); s(c, ly + j, '#FFD400', 1); }
        MONO.forEach((f, j) => [...f].forEach((ch, i) => { if (ch === 'Y') s(c - 4 + i, ly - 3 + j, '#FFD400', 1); }));
      }
      if (estado === 'cerrada' && !reducir()) { // destellos
        [[x0 - 4, top - 2], [x0 + bw + 3, top - 5], [x0 + bw + 2, H - 3], [x0 - 3, H - 4]].forEach(([x, y], i) => {
          const b = Math.max(0, Math.sin(k / 7 + i * 1.9)); if (b < 0.3) return;
          s(x, y, '#FFFFFF', b); if (b > 0.75) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, c]) => s(x + a, y + c, '#FFD400', b * 0.6));
        });
      }
    }

    function pintar() {
      if (!pant) return;
      luz.fill(0);
      if (!reducir()) for (let i = 0; i < 9; i++) { const b = 0.12 + 0.3 * Math.abs(Math.sin(k / 11 + i * 2.1)); s(Math.floor(azar(i + 1) * W), Math.floor(azar(i + 30) * (H - 4)), '#FFFFFF', b); }
      if (caja) pintarCaja();
      conf.forEach((p) => s(p.x, p.y, p.c, p.edad > p.vida * 0.6 ? Math.max(0, 1 - (p.edad - p.vida * 0.6) / (p.vida * 0.4)) : 1));
      textos.forEach((tx) => glifos(tx.s, tx.x, tx.y, tx.c === 'arco' ? arco : tx.c || '#E9E6FB'));
      if (o.numero && numVis != null) glifos(String(Math.round(numVis)), o.numero.x, o.numero.y, '#FFD400');
      if (marq && mcols) {
        const x0 = mcols.length <= W ? Math.floor((W - mcols.length) / 2) : Math.floor(mx);
        mcols.forEach((c, i) => c.forEach((on, j) => { if (on) s(x0 + i, marq.y + j, arco(x0 + i), 1); }));
      }
      pant.limpiar();
      for (let i = 0; i < luz.length; i++) if (luz[i] > 0.03) pant.prender(i % W, Math.floor(i / W), col[i], Math.min(1, luz[i]));
      pant.dibujar();
    }

    function confeti() {
      if (reducir() || !caja) return;
      const { cx, bw, bh } = caja, top = H - bh;
      for (let i = 0; i < 44; i++) conf.push({ x: cx - bw / 2 + 1 + Math.random() * (bw - 2), y: top - 1, vx: (Math.random() - 0.5) * 2.6, vy: -(1.1 + Math.random() * 1.7), c: ARCO[i % ARCO.length], edad: 0, vida: 26 + Math.random() * 30 });
    }

    function paso() {
      if (!canvas.isConnected) return parar();
      if (document.hidden) return;
      k++;
      const t = k - t0;
      if (estado === 'sacude' && t >= 7) { if (luegoAbrir) { estado = 'abierta'; t0 = k; confeti(); } else estado = 'cerrada'; }
      else if (estado === 'abierta' && auto && t > 62) { estado = 'cae'; t0 = k; }
      else if (estado === 'cae' && t > 8) { estado = 'cerrada'; }
      else if (estado === 'cerrada' && o.sola && k % 130 === 0) abrir({ auto: true });
      conf.forEach((p) => { p.edad++; p.vy += 0.11; p.x += p.vx; p.y += p.vy; if (p.y >= H - 1) { p.y = H - 1; p.vy = 0; p.vx *= 0.5; } });
      conf = conf.filter((p) => p.edad < p.vida);
      if (numVis != null && numObj != null && numVis !== numObj) numVis = Math.abs(numObj - numVis) < 0.6 ? numObj : numVis + (numObj - numVis) * 0.28;
      if (marq && mcols && mcols.length > W) { mx -= 0.9; if (mx < -mcols.length) mx = W; }
      pintar();
    }

    function arrancar() {
      if (reducir() || reloj || !ver) return;
      reloj = setInterval(paso, 70);
    }
    function frenar() { clearInterval(reloj); reloj = 0; }
    function abrir(op) {
      auto = !!(op && op.auto);
      if (reducir()) { estado = 'abierta'; t0 = k; pintar(); return; }
      estado = 'sacude'; t0 = k; luegoAbrir = true;
    }
    function negar() { luegoAbrir = false; if (reducir()) { estado = 'cerrada'; pintar(); return; } estado = 'sacude'; t0 = k; }
    function contar(n) { numObj = n; if (numVis == null || reducir()) numVis = n; pintar(); }
    function poner(txts) { textos = txts || []; pintar(); }
    function marquesina(m) { marq = m || null; mcols = null; if (!m) return pintar(); let txt = m.s; if (reducir() && m.corto) txt = m.corto; mcols = Px.textoAColumnas(txt); if (reducir()) while (mcols.length > W && txt.length > 1) { txt = txt.slice(0, -1); mcols = Px.textoAColumnas(txt); } mx = W; pintar(); }
    const alCambiar = () => { if (Math.abs(canvas.clientWidth - ancho) < 1) return; if (crear()) pintar(); };
    function parar() { frenar(); if (io) io.disconnect(); io = null; window.removeEventListener('resize', alCambiar); }

    crear();
    window.addEventListener('resize', alCambiar);
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver((es) => { ver = es[es.length - 1].isIntersecting; if (ver) { if (!pant || Math.abs(canvas.clientWidth - ancho) >= 1) crear(); pintar(); arrancar(); } else frenar(); }, { threshold: 0.05 });
      io.observe(canvas);
    } else { ver = true; arrancar(); }
    pintar();
    return { abrir, negar, contar, poner, marquesina, parar, pintar };
  }

  // ---------- Controles (portada y #/regalos) ----------
  const estado = { para: 'todo', r: '2', pag: 0 };
  const POR_PAGINA = 8;
  try { const g = U.leer('regalos', null); if (g && PARA.some((x) => x.id === g.para)) estado.para = g.para; if (g && BANDAS.some((b) => b.id === g.r)) estado.r = g.r; } catch (e) { /* nada */ }
  const recordar = () => { try { U.guardar('regalos', { para: estado.para, r: estado.r }); } catch (e) { /* nada */ } };
  const conteos = (para) => BANDAS.map((b) => ideas(para, b).length);

  function controles(id) {
    const cs = conteos(estado.para);
    return `<fieldset class="nv-rg-grupo"><legend>¿Qué le gusta?</legend><div class="nv-rg-chips">${PARA.map((x) => `<label class="nv-rg-chip"><input type="radio" name="para" value="${x.id}" ${x.id === estado.para ? 'checked' : ''}><span>${icono(x.id)}${esc(x.n)}</span></label>`).join('')}</div></fieldset>
      <fieldset class="nv-rg-grupo"><legend>¿Cuánto querés gastar?</legend><div class="nv-rg-chips nv-rg-bandas">${BANDAS.map((b, i) => `<label class="nv-rg-chip nv-rg-banda"><input type="radio" name="r" value="${b.id}" ${b.id === estado.r ? 'checked' : ''} ${cs[i] ? '' : 'disabled'}><span><b>${esc(nombreBanda(b))}</b><small id="${id}-n${b.id}">${cuenta(cs[i])}</small></span></label>`).join('')}</div></fieldset>`;
  }

  // Lee el form; si el rango quedó sin ideas, pasa al más cercano que tenga
  function leerForm(form, id) {
    const fd = new FormData(form);
    estado.para = fd.get('para') || estado.para;
    estado.r = fd.get('r') || estado.r;
    const cs = conteos(estado.para);
    let i = BANDAS.findIndex((b) => b.id === estado.r);
    if (!cs[i]) {
      const orden = BANDAS.map((b, j) => j).filter((j) => cs[j]).sort((a, c) => Math.abs(a - i) - Math.abs(c - i));
      if (orden.length) { i = orden[0]; estado.r = BANDAS[i].id; }
    }
    BANDAS.forEach((b, j) => {
      const inp = form.querySelector(`input[name="r"][value="${b.id}"]`);
      if (inp) { inp.disabled = !cs[j]; inp.checked = j === i; }
      const n = form.querySelector('#' + id + '-n' + b.id);
      if (n) n.textContent = cuenta(cs[j]);
    });
    recordar();
    return cs[i] || 0;
  }

  // ---------- Portada ----------
  function portada(vista) {
    if (!vista || vista.querySelector('.nv-rg-portada')) return;
    const ancla = vista.querySelector('.categorias-destacadas') || vista.querySelector('.beneficios');
    if (!ancla) return;
    const sec = document.createElement('section');
    sec.className = 'nv-rg-portada';
    sec.setAttribute('aria-labelledby', 'nv-rgp-t');
    sec.innerHTML = `
      <div class="nv-rg-pantalla"><canvas aria-hidden="true"></canvas></div>
      <div class="nv-rg-portada-txt">
        <p class="nv-rg-kicker">Generador de regalos</p>
        <h2 id="nv-rgp-t">${esc(temporada())}</h2>
        <p>Elegí qué le gusta y cuánto querés gastar: te mostramos ideas con lo que hay hoy en el depósito.</p>
      </div>
      <form class="nv-rg-form nv-rg-compacto" novalidate>${controles('nv-rgp')}
        <button type="submit" class="nv-rg-ir">Ver ideas</button>
      </form>
      <a class="nv-rg-amigo" href="#/regalos?ver=amigo">${icono('todo')}<span>¿Organizás el <strong>amigo invisible</strong>? Sorteálo acá</span></a>`;
    ancla.after(sec);
    const form = sec.querySelector('form'), ir = sec.querySelector('.nv-rg-ir');
    const textoIr = (n) => { ir.textContent = n ? `Ver ${cuenta(n)}` : 'Ver ideas'; ir.disabled = !n; };
    textoIr(leerForm(form, 'nv-rgp'));
    form.addEventListener('change', () => textoIr(leerForm(form, 'nv-rgp')));
    form.addEventListener('submit', (e) => { e.preventDefault(); location.hash = `#/regalos?para=${estado.para}&r=${estado.r}`; });
    const L = led(sec.querySelector('canvas'), { W: 64, H: 14, caja: { cx: 53, bw: 14, bh: 6 }, textos: [{ s: 'REGALOS', x: 3, y: 4, c: 'arco' }], sola: true });
    if (L) vivos.push(L);
  }

  // ---------- Pantalla #/regalos ----------
  let pagina = null;
  function pantalla(vista, info) {
    const params = (info && info.params) || new URLSearchParams();
    if (PARA.some((x) => x.id === params.get('para'))) estado.para = params.get('para');
    if (BANDAS.some((b) => b.id === params.get('r'))) estado.r = params.get('r');
    estado.pag = 0;
    const revelar = params.has('amigo');
    document.title = 'Generador de regalos | ' + S.config.tienda.nombre;
    const ent = S.config.entregas || {};
    const puntos = (ent.puntosEncuentro || []).filter((x) => x.id !== 'otro').map((x) => x.nombre);
    const wa = S.whatsapp(`Hola ${S.config.tienda.nombre}! Estoy buscando un regalo y quería consultar.`);
    vista.innerHTML = `
      <nav class="migas" aria-label="Estás en"><ol><li><a href="#/">Inicio</a></li><li aria-current="page">Regalos</li></ol></nav>
      ${revelar ? '<div class="nv-ai-lugar" data-nv-ai="revelar"></div>' : ''}
      <section class="nv-rg" aria-labelledby="nv-rg-t">
        <div class="nv-rg-cab">
          <div class="nv-rg-pantalla"><canvas aria-hidden="true"></canvas></div>
          <div class="nv-rg-cab-txt">
            <p class="nv-rg-kicker">Generador de regalos</p>
            <h1 id="nv-rg-t">${esc(temporada())}</h1>
            <p>Elegí qué le gusta y cuánto querés gastar. Las ideas salen de lo que hay hoy en el depósito, con precio y stock reales.</p>
          </div>
        </div>
        <form class="nv-rg-form" novalidate>${controles('nv-rg')}</form>
        <div class="nv-rg-res">
          <p class="nv-rg-cuantas" aria-live="polite"></p>
          <ul class="nv-rg-lista" aria-label="Ideas de regalo"></ul>
          <div class="nv-rg-botones"><button type="button" class="nv-rg-otras">Mostrame otras</button><a class="nv-rg-todo" href="#/todo">Ver todo lo de este precio</a></div>
        </div>
        <aside class="nv-rg-llega" aria-labelledby="nv-rg-llega-t">
          <h2 id="nv-rg-llega-t">¿Cómo te llega el regalo?</h2>
          <ul>
            ${ent.deposito ? `<li><strong>Retiro sin cargo en el depósito</strong><span>${esc(ent.deposito.direccion)}</span></li>` : ''}
            ${puntos.length ? `<li><strong>Punto de encuentro</strong><span>${esc(puntos.join(', '))} y alrededores</span></li>` : ''}
            <li><strong>Envío a todo el país</strong><span>El costo y el plazo te los pasamos por WhatsApp</span></li>
          </ul>
          <p>Día y horario los coordinamos por WhatsApp.</p>
          ${wa ? `<a class="nv-rg-wa" href="${esc(wa)}" target="_blank" rel="noopener">¿Dudas con un regalo? Escribinos</a>` : ''}
        </aside>
      </section>
      ${revelar ? '' : '<div class="nv-ai-lugar" data-nv-ai="organizar"></div>'}`;

    const sec = vista.querySelector('.nv-rg');
    const form = sec.querySelector('form');
    const L = led(sec.querySelector('canvas'), { W: 64, H: 20, caja: { cx: 15, bw: 20, bh: 8 }, numero: { x: 34, y: 2 }, textos: [{ s: 'IDEAS', x: 34, y: 11 }] });
    if (L) vivos.push(L);
    pagina = { vista, sec, form, L, lista: sec.querySelector('.nv-rg-lista'), cuantas: sec.querySelector('.nv-rg-cuantas'), otras: sec.querySelector('.nv-rg-otras'), todo: sec.querySelector('.nv-rg-todo') };
    form.addEventListener('change', () => { estado.pag = 0; mostrar(true); });
    pagina.otras.addEventListener('click', () => { estado.pag++; mostrar(false, true); });
    mostrar(true, false, true);
    document.dispatchEvent(new CustomEvent('nv:regalos-listo', { detail: { vista, params } }));
  }

  function mostrar(cambio, otras, primera) {
    const pg = pagina;
    if (!pg || !pg.sec.isConnected) return;
    const n = leerForm(pg.form, 'nv-rg');
    const b = BANDAS.find((x) => x.id === estado.r) || BANDAS[1];
    const P = PARA.find((x) => x.id === estado.para) || PARA[0];
    const todas = ideas(estado.para, b);
    const paginas = Math.max(1, Math.ceil(todas.length / POR_PAGINA));
    const ini = (estado.pag % paginas) * POR_PAGINA;
    const ver = todas.slice(ini, ini + POR_PAGINA);
    pg.lista.innerHTML = ver.map(tarjeta).join('');
    const que = P.id === 'todo' ? '' : ` de <strong>${esc(P.n)}</strong>`;
    pg.cuantas.innerHTML = n
      ? `<strong>${cuenta(n)}</strong>${que} ${b.min === 0 ? 'hasta ' + esc(plata(b.max)) : b.max === Infinity ? 'de más de ' + esc(plata(b.min)) : 'entre ' + esc(plata(b.min)) + ' y ' + esc(plata(b.max))}${paginas > 1 ? ` · mirás ${ini + 1} a ${ini + ver.length}` : ''}`
      : 'No hay ideas con esa combinación. Probá con otro precio.';
    pg.otras.hidden = paginas < 2;
    pg.todo.href = `#/todo?min=${b.min}${b.max !== Infinity ? '&max=' + b.max : ''}`;
    if (pg.L) { pg.L.contar(n); pg.L.poner([{ s: n === 1 ? 'IDEA' : 'IDEAS', x: 34, y: 11 }]); if (n) { if (cambio) setTimeout(() => pg.L.abrir({ auto: true }), primera ? 450 : 0); else if (otras) pg.L.abrir({ auto: true }); } else pg.L.negar(); }
    // la dirección queda lista para compartir, sin volver a dibujar
    try {
      const h = location.hash.split('?'), q = new URLSearchParams(h[1] || '');
      q.set('para', estado.para); q.set('r', estado.r); q.delete('ver');
      history.replaceState(history.state, '', h[0] + '?' + q.toString());
    } catch (e) { /* nada */ }
    if (otras) pg.cuantas.scrollIntoView({ block: 'nearest', behavior: reducir() ? 'auto' : 'smooth' });
  }

  // Para el Amigo invisible: elegir un rango en el generador
  function elegir(para, r) {
    if (!pagina || !pagina.sec.isConnected) return false;
    const a = pagina.form.querySelector(`input[name="para"][value="${para}"]`), c = pagina.form.querySelector(`input[name="r"][value="${r}"]`);
    if (a) a.checked = true;
    if (c && !c.disabled) c.checked = true;
    estado.pag = 0; mostrar(true);
    pagina.sec.scrollIntoView({ block: 'start', behavior: reducir() ? 'auto' : 'smooth' });
    return true;
  }

  const vivos = [];
  const pararTodo = () => { while (vivos.length) { try { vivos.pop().parar(); } catch (e) { /* nada */ } } };

  N.regalos = { ideas, tarjeta, led, BANDAS, bandaDe, elegir };
  N.modulos.regalos = {
    vista(d) {
      try {
        const p0 = ((d && d.partes) || [])[0] || '';
        if (p0 !== 'regalos') { pararTodo(); pagina = null; }
        if (!p0 && d.vista) portada(d.vista);
      } catch (err) { console.warn('Regalos:', err); }
    },
    pantalla(vista, info) {
      try { pararTodo(); pantalla(vista, info); } catch (err) { console.warn('Regalos:', err); vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir los regalos</h1><p>Probá de nuevo en un rato.</p></section>'; }
    }
  };
  } catch (err) { console.warn('Regalos:', err); }
})();
