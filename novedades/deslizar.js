/* novedades/deslizar.js — 2026-12-28 — "Deslizá" (idea tomada de YouTube Shorts): un producto por pantalla.
   #/deslizar: mezcla del día, chips por categoría o la lista que venías viendo. Guardar (o dos toques en la
   foto), Compartir, No me interesa (solo en este navegador) y pantalla limpia. Fondo: novedades/ambiente.js. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const { esc } = U;
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const reducir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const suave = () => (reducir() ? 'auto' : 'smooth');
    const NO = 'nv-dz-no', LISTA = 'hivetronic:nv-dz-lista', SALIDA = 'hivetronic:nv-dz-salida';
    const TANDA = 10;
    const SIN_DATO = /^(marca|modelo|nota|cuidado|seguridad|colores de la l[ií]nea|descripci[oó]n)$/i;
    const svg = (x) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${x}</svg>`;
    const raya = (d, w) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w || 2.2}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const CORAZON = svg('<path d="M12 20.3s-7.4-4.5-9.2-9C1.5 8 3.5 4.6 7 4.6c2 0 3.5 1.1 5 2.9 1.5-1.8 3-2.9 5-2.9 3.5 0 5.5 3.4 4.2 6.7-1.8 4.5-9.2 9-9.2 9z"/>');
    const I = {
      atras: svg(raya('M15 5l-7 7 7 7', 2.6)),
      limpia: svg(raya('M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16')),
      compartir: svg(raya('M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 13v5.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V13')),
      no: svg('<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/>' + raya('M6 6l12 12')),
      arriba: svg(raya('M5 15l7-7 7 7', 2.6)),
      abajo: svg(raya('M5 9l7 7 7-7', 2.6)),
      play: svg('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>')
    };
    const fotosDe = (p) => [p.imagen, ...(p.imagenes || [])].filter((f, i, a) => f && a.indexOf(f) === i);
    const urlDe = (p) => (window.Views && window.Views.urlProducto ? window.Views.urlProducto(p) : '#/p/' + encodeURIComponent(p.id));
    const amb = () => { const a = N.modulos.ambiente; return a && a.activo && a.activo() ? a : null; };
    const gd = () => N.modulos.guardados || null;
    const nGuardados = () => (gd() && gd().ids ? gd().ids().length : 0);
    const ocultos = () => { const v = U.leer(NO, []); return Array.isArray(v) ? v : []; };
    const sesion = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { /* nada */ } return null; };

    // ---------- "Mezcla del día": mismo orden todo el día, otro mañana ----------
    let cache = null;
    function mezcla() {
      const d = new Date(), dia = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
      if (cache && cache.dia === dia) return cache.lista;
      let x = dia >>> 0;
      const r = () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
      const grupos = {}, items = [];
      S.productos.filter((p) => p && p.imagen && (S.aConsultar(p) || S.disponible(p))).forEach((p) => (grupos[p.categoria] = grupos[p.categoria] || []).push(p));
      Object.keys(grupos).forEach((k) => {
        const g = grupos[k];
        for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; }
        g.forEach((p, i) => items.push({ p, k: (i + 0.1 + r() * 0.8) / g.length }));
      });
      items.sort((a, b) => a.k - b.k);
      for (let i = 1; i < items.length; i++) {
        if (items[i].p.categoria !== items[i - 1].p.categoria) continue;
        const j = items.findIndex((y, jj) => jj > i && y.p.categoria !== items[i - 1].p.categoria);
        if (j > i) items.splice(i, 0, items.splice(j, 1)[0]);
      }
      cache = { dia, lista: items.map((y) => y.p) };
      return cache.lista;
    }
    const visibles = () => { const no = ocultos(); return mezcla().filter((p) => no.indexOf(p.id) === -1); };

    // ---------- Una pantalla por producto ----------
    function itemHTML(p, num, total) {
      const cat = S.categoria(p.categoria), fotos = fotosDe(p);
      const consultar = S.aConsultar(p), hay = S.disponible(p);
      const guardado = !!(gd() && gd().esta && gd().esta(p.id));
      const datos = Object.entries(p.especificaciones || {}).filter(([k, v]) => v && !SIN_DATO.test(String(k).trim()) && String(v).length < 60).slice(0, 3);
      const corto = (t, n) => (t.length > n ? t.slice(0, n - 2).trim() + '…' : t);
      let frase = String(p.descripcion || '').split(/\.\s/)[0] || '';
      if (U.norm(p.nombre).indexOf(U.norm(frase).replace(/\.$/, '')) !== -1) frase = '';
      const off = !consultar && S.enOferta(p) ? U.porcentaje(p.precioAnterior, p.precio) : 0;
      let compra;
      if (consultar || !hay) {
        const wa = S.whatsapp(consultar ? S.textoConsulta(p) : `Hola ${S.config.tienda.nombre}! Avisame cuando vuelva: ${p.nombre}`);
        compra = wa ? `<a class="nv-dz-cta nv-dz-wa" href="${esc(wa)}" target="_blank" rel="noopener">${consultar ? 'Consultar por WhatsApp' : 'Avisame cuando vuelva'}</a>` : '';
      } else {
        const resta = (S.maximo ? S.maximo(p) : 99) - (window.Cart ? window.Cart.cantidadDe(p.id) : 0);
        compra = `<button type="button" class="nv-dz-cta nv-dz-agregar" data-accion="agregar-rapido" data-id="${esc(p.id)}"${resta > 0 ? '' : ' disabled'}>${resta > 0 ? 'Agregar al carrito' : 'Ya tenés todo el stock'}</button>`;
      }
      return `<article class="nv-dz-item" data-id="${esc(p.id)}" style="--cat:${esc(cat ? cat.color : '#3B12D9')}" aria-roledescription="producto" aria-label="${num} de ${total}: ${esc(p.nombre)}">
<div class="nv-dz-fondo" aria-hidden="true"></div>
<div class="nv-dz-escena">
<div class="nv-dz-zona"><div class="nv-dz-foto" data-nv-dz-foto>
<div class="nv-dz-pista"${fotos.length > 1 ? ` tabindex="0" role="group" aria-label="Fotos de ${esc(p.nombre)}: deslizá de costado para ver las ${fotos.length}"` : ''}>${fotos.length
      ? fotos.map((f, k) => `<figure><img data-src="${esc(f)}" alt="${esc(p.nombre)}${k ? ` (foto ${k + 1} de ${fotos.length})` : ''}" decoding="async" draggable="false"></figure>`).join('')
      : `<figure class="nv-dz-arte">${window.Art ? window.Art.producto(p) : ''}</figure>`}</div>
    ${fotos.length > 1 ? `<p class="nv-dz-puntos" aria-hidden="true">${fotos.map((f, k) => `<span${k ? '' : ' class="activo"'}></span>`).join('')}</p>` : ''}
<span class="nv-dz-latido" aria-hidden="true">${CORAZON}</span>
</div></div>
<div class="nv-dz-abajo">
<div class="nv-dz-info">
<p class="nv-dz-cat">${esc([cat ? cat.nombre : '', p.marca].filter(Boolean).join(' · '))}</p>
<h2 class="nv-dz-nombre">${esc(p.nombre)}</h2>
      ${consultar ? '<p class="nv-dz-precio nv-dz-consultar">Precio a consultar</p>'
        : `<p class="nv-dz-precio">${off ? `<s><span class="visualmente-oculto">Antes </span>${esc(U.plata(p.precioAnterior))}</s> <b class="nv-dz-off">${off}% OFF</b> ` : ''}<span class="nv-dz-num"><small>$</small>${Math.round(p.precio).toLocaleString('es-AR')}</span></p>`}
<p class="nv-dz-estado ${consultar ? 'consultar' : hay ? 'si' : 'no'}"><span aria-hidden="true"></span>${consultar ? 'Consultá precio y stock' : hay ? 'Disponible' : 'Sin stock por ahora'}</p>
      ${datos.length ? `<ul class="nv-dz-datos">${datos.map(([k, v]) => `<li><span>${esc(k)}</span> ${esc(corto(String(v), 30))}</li>`).join('')}</ul>` : frase ? `<p class="nv-dz-desc">${esc(corto(frase, 110))}</p>` : ''}
</div>
<div class="nv-dz-riel">
<button type="button" class="nv-dz-accion nv-dz-guardar${guardado ? ' nv-gd-si' : ''}" data-nv-gd="${esc(p.id)}" aria-pressed="${guardado}"><span class="nv-dz-ico">${CORAZON}</span><span class="nv-gd-texto">${guardado ? 'Guardado' : 'Guardar'}</span></button>
<button type="button" class="nv-dz-accion" data-nv-dz="compartir"><span class="nv-dz-ico">${I.compartir}</span><span>Compartir</span></button>
<button type="button" class="nv-dz-accion" data-nv-dz="no"><span class="nv-dz-ico">${I.no}</span><span>No me<br>interesa</span></button>
</div>
</div>
<div class="nv-dz-botones">${compra}<a class="nv-dz-cta nv-dz-ver" href="${esc(urlDe(p))}">Ver ficha</a></div>
</div></article>`;
    }

    // ---------- La pantalla ----------
    let abierta = null, ultimaRuta = '', alFicha = false;

    function pantalla(vista, info) {
      cerrar();
      const params = (info && info.params) || new URLSearchParams();
      let lista = null;
      if (params.get('lista')) { try { const v = JSON.parse(sesion(LISTA) || 'null'); if (v && Array.isArray(v.ids)) lista = v; } catch (e) { /* nada */ } }
      let modo = lista ? 'lista' : (params.get('c') && S.categoria(params.get('c')) ? params.get('c') : 'mezcla');
      document.title = 'Deslizá | ' + S.config.tienda.nombre;
      vista.innerHTML = `<section class="nv-dz" aria-label="Deslizá: un producto por pantalla">
<div class="nv-dz-cab">
<div class="nv-dz-barra">
<button type="button" class="nv-dz-boton" data-nv-dz="salir" aria-label="Salir de Deslizá">${I.atras}</button>
<h1 class="nv-dz-titulo" tabindex="-1">Deslizá <span class="nv-dz-cuenta"></span></h1>
<a class="nv-dz-boton nv-dz-gd" href="#/guardados">${CORAZON}<span class="nv-dz-gdn"></span></a>
<button type="button" class="nv-dz-boton" data-nv-dz="limpia" aria-pressed="false" aria-label="Pantalla limpia: ver solo la foto">${I.limpia}</button>
</div>
<div class="nv-dz-chips" role="group" aria-label="Qué querés ver"></div>
</div>
<div class="nv-dz-lista" tabindex="0" aria-label="Productos: deslizá para arriba o usá las flechas"></div>
<div class="nv-dz-nav"><button type="button" class="nv-dz-boton" data-nv-dz="ant" aria-label="Producto anterior">${I.arriba}</button><button type="button" class="nv-dz-boton" data-nv-dz="sig" aria-label="Producto siguiente">${I.abajo}</button></div>
<p class="visualmente-oculto" aria-live="polite"></p>
</section>`;
      const raiz = vista.querySelector('.nv-dz'), $ = (s) => raiz.querySelector(s);
      const pista = $('.nv-dz-lista'), chips = $('.nv-dz-chips'), cuenta = $('.nv-dz-cuenta'), vivo = $('[aria-live]');
      document.documentElement.classList.add('nv-dz-on');
      const directo = !!ultimaRuta && !alFicha;
      if (directo) sesion(SALIDA, ultimaRuta);
      alFicha = false;

      let items = [], base = 0, hechos = 0, actual = -1, io = null, toque = 0, toqueT = 0;
      const prod = (k) => items[(base + k) % items.length];
      const el = (k) => pista.querySelector(`.nv-dz-item[data-k="${k}"]`);

      function pintarChips() {
        const todos = visibles();
        const chip = (id, texto, n) => `<button type="button" class="nv-dz-chip" data-nv-dz-modo="${esc(id)}" aria-pressed="${modo === id}">${esc(texto)} <small>${n}</small></button>`;
        chips.innerHTML = (lista ? chip('lista', 'Lo que venías viendo', lista.ids.filter((id) => S.producto(id)).length) : '')
          + chip('mezcla', 'Mezcla del día', todos.length)
          + S.categorias.map((c) => [c, todos.filter((p) => p.categoria === c.id).length]).filter((x) => x[1] >= 3).map(([c, n]) => chip(c.id, c.nombre, n)).join('');
        const a = chips.querySelector('[aria-pressed="true"]');
        chips.scrollLeft = 0;
        if (a) chips.scrollLeft = Math.max(0, a.getBoundingClientRect().left - chips.getBoundingClientRect().left - 16);
      }
      function pintarGuardados() {
        const n = nGuardados(), a = $('.nv-dz-gd');
        a.hidden = !n;
        a.querySelector('.nv-dz-gdn').textContent = n > 99 ? '99+' : String(n);
        a.setAttribute('aria-label', 'Tus guardados: ' + n);
      }

      function armar(desdeId) {
        if (io) io.disconnect();
        items = modo === 'lista' ? lista.ids.map((id) => S.producto(id)).filter(Boolean) : visibles().filter((p) => modo === 'mezcla' || p.categoria === modo);
        const i = desdeId ? items.findIndex((p) => p.id === desdeId) : -1;
        base = Math.max(0, i); hechos = 0; actual = -1;
        pista.innerHTML = '';
        pista.scrollTop = 0;
        io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio >= 0.6) elegir(Number(e.target.dataset.k)); }), { root: pista, threshold: [0.6] });
        if (!items.length) { fin(); return; }
        sumar();
        elegir(0);
      }
      function sumar() {
        if (hechos >= items.length) return;
        const desde = hechos, hasta = Math.min(items.length, hechos + TANDA);
        let html = '';
        for (let k = desde; k < hasta; k++) html += itemHTML(prod(k), ((base + k) % items.length) + 1, items.length);
        pista.insertAdjacentHTML('beforeend', html);
        pista.querySelectorAll('.nv-dz-item:not([data-k])').forEach((e, j) => { e.dataset.k = String(desde + j); io.observe(e); });
        hechos = hasta;
        if (hechos >= items.length) fin();
      }
      function fin() {
        if ($('.nv-dz-fin')) return;
        const n = ocultos().length, g = nGuardados(), t = items.length;
        pista.insertAdjacentHTML('beforeend', `<article class="nv-dz-item nv-dz-fin" aria-label="Final"><div class="nv-dz-escena"><div class="nv-dz-final">
<p class="nv-dz-chico">${t ? `Viste ${t === 1 ? 'el único' : `los ${t}`}` : 'No quedó nada para mostrar'}</p>
<h2>${t ? 'Llegaste al final' : 'Ocultaste todos'}</h2>
<p>${modo === 'mezcla' ? 'Mañana la mezcla viene en otro orden.' : 'Probá con otra categoría o con la mezcla del día.'}</p>
  ${t ? '<button type="button" class="nv-dz-cta nv-dz-agregar" data-nv-dz="inicio">Volver a empezar</button>' : ''}
  ${g ? `<a class="nv-dz-cta nv-dz-ver" href="#/guardados">Ver tus guardados (${g})</a>` : ''}
  ${n && modo !== 'lista' ? `<button type="button" class="nv-dz-cta nv-dz-ver" data-nv-dz="mostrar">Volver a mostrar los que ocultaste (${n})</button>` : ''}
<a class="nv-dz-cta nv-dz-ver" href="#/">Ir al inicio</a>
</div></div></article>`);
        const f = $('.nv-dz-fin');
        f.dataset.k = String(t);
        io.observe(f);
      }

      function preparar(e) {
        if (!e) return;
        e.querySelectorAll('img[data-src]').forEach((im, j) => { if (j < 2 || e.classList.contains('actual')) { im.src = im.dataset.src; im.removeAttribute('data-src'); } });
        const img = e.querySelector('.nv-dz-pista img'), a = amb();
        if (e.dataset.luz || !img || !a) return;
        e.dataset.luz = '1';
        a.cuandoCargue(img, () => {
          const c = document.createElement('canvas');
          const color = a.pintar(c, img, getComputedStyle(e).getPropertyValue('--cat').trim());
          if (!color) return;
          c.className = 'nv-dz-luz';
          e.querySelector('.nv-dz-fondo').appendChild(c);
          e.style.setProperty('--amb', color);
          requestAnimationFrame(() => e.classList.add('nv-dz-con-luz'));
        });
      }
      const cerca = () => { for (let j = actual - 1; j <= actual + 2; j++) preparar(el(j)); };

      function elegir(k) {
        if (k === actual || !items.length) return;
        actual = k;
        pista.querySelectorAll('.nv-dz-item').forEach((e) => { const si = Number(e.dataset.k) === k; e.classList.toggle('actual', si); e.inert = !si; });
        cerca();
        if (k >= hechos - 4) sumar();
        if (k >= items.length) { cuenta.textContent = ''; vivo.textContent = 'Llegaste al final'; return; }
        const p = prod(k), num = ((base + k) % items.length) + 1;
        cuenta.textContent = `${num} de ${items.length}`;
        vivo.textContent = `${num} de ${items.length}: ${p.nombre}${S.aConsultar(p) ? '' : ', ' + U.plata(p.precio)}`;
        try {
          const q = new URLSearchParams();
          if (modo === 'lista') q.set('lista', '1'); else if (modo !== 'mezcla') q.set('c', modo);
          q.set('desde', p.id);
          history.replaceState(history.state, '', '#/deslizar?' + q.toString());
        } catch (err) { /* nada */ }
      }
      function ir(d) {
        const e = el(Math.max(0, actual + d));
        if (e) pista.scrollTo({ top: e.offsetTop, behavior: suave() });
      }
      function salir() {
        if (directo) { history.back(); return; }
        const s = sesion(SALIDA) || '';
        location.hash = s && s.indexOf('#/deslizar') !== 0 ? s : '#/';
      }
      function limpia(si) {
        raiz.classList.toggle('nv-dz-limpia', si);
        const b = $('[data-nv-dz="limpia"]');
        b.setAttribute('aria-pressed', String(si));
        b.setAttribute('aria-label', si ? 'Mostrar los botones' : 'Pantalla limpia: ver solo la foto');
      }
      function latir(e) {
        const b = e.querySelector('.nv-dz-guardar');
        if (b && b.getAttribute('aria-pressed') !== 'true' && gd()) b.click();
        if (reducir()) return;
        const l = e.querySelector('.nv-dz-latido');
        l.classList.remove('late'); void l.offsetWidth; l.classList.add('late');
      }
      async function compartir(p) {
        const url = location.href.split('#')[0] + urlDe(p);
        try { if (navigator.share) { await navigator.share({ title: p.nombre, text: `${p.nombre}${S.aConsultar(p) ? '' : ' — ' + U.plata(p.precio)} en ${S.config.tienda.nombre}`, url }); return; } }
        catch (err) { if (err && err.name === 'AbortError') return; }
        try { await navigator.clipboard.writeText(url); U.aviso('Copiamos el link del producto'); } catch (err) { U.aviso('Link del producto: ' + url, { ms: 7000 }); }
      }
      function noMeInteresa(e) {
        const id = e.dataset.id, k = Number(e.dataset.k);
        U.guardar(NO, [id].concat(ocultos().filter((x) => x !== id)).slice(0, 300));
        if (modo === 'lista') { U.aviso('Listo, no lo vamos a mostrar en la mezcla del día'); ir(1); return; }
        const sig = items.length > 1 ? prod(k + 1).id : '';
        const sacar = () => { armar(sig); pintarChips(); };
        if (reducir()) sacar(); else { e.classList.add('nv-dz-sale'); setTimeout(sacar, 260); }
        U.aviso('Listo, no te lo mostramos más en Deslizá', { accion: { texto: 'Deshacer', fn: () => { U.guardar(NO, ocultos().filter((x) => x !== id)); armar(id); pintarChips(); } } });
      }

      raiz.addEventListener('click', (ev) => {
        const t = ev.target, e = t.closest('.nv-dz-item'), acc = t.closest('[data-nv-dz]'), m = t.closest('[data-nv-dz-modo]');
        if (acc) {
          const a = acc.dataset.nvDz;
          if (a === 'salir') salir();
          else if (a === 'limpia') limpia(!raiz.classList.contains('nv-dz-limpia'));
          else if (a === 'ant' || a === 'sig') ir(a === 'sig' ? 1 : -1);
          else if (a === 'inicio') pista.scrollTo({ top: 0, behavior: suave() });
          else if (a === 'mostrar') { U.guardar(NO, []); pintarChips(); armar(''); U.aviso('Listo, vuelven a aparecer todos'); }
          else if (a === 'compartir' && e) compartir(S.producto(e.dataset.id));
          else if (a === 'no' && e) noMeInteresa(e);
          return;
        }
        if (m) { if (m.dataset.nvDzModo !== modo) { modo = m.dataset.nvDzModo; pintarChips(); armar(''); } return; }
        if (t.closest('[data-nv-gd]')) { setTimeout(pintarGuardados, 0); return; }
        if (t.closest('a[href^="#/p/"], a[href^="#/guardados"]')) { alFicha = true; return; }
        if (e && t.closest('[data-nv-dz-foto]')) {
          const ahora = performance.now();
          clearTimeout(toqueT);
          if (ahora - toque < 330) { toque = 0; latir(e); setTimeout(pintarGuardados, 0); return; }
          toque = ahora;
          if (raiz.classList.contains('nv-dz-limpia')) toqueT = setTimeout(() => limpia(false), 340);
        }
      });
      raiz.addEventListener('dblclick', (ev) => { if (ev.target.closest('[data-nv-dz-foto]')) ev.preventDefault(); });
      raiz.addEventListener('scroll', (ev) => {
        const f = ev.target;
        if (!f.classList || !f.classList.contains('nv-dz-pista')) return;
        const k = Math.round(f.scrollLeft / Math.max(1, f.clientWidth)), e = f.closest('.nv-dz-item');
        e.querySelectorAll('.nv-dz-puntos span').forEach((s, j) => s.classList.toggle('activo', j === k));
        e.querySelectorAll('img[data-src]').forEach((im) => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
      }, true);

      const teclas = (ev) => {
        const t = ev.target || {};
        if (!raiz.isConnected || /INPUT|TEXTAREA|SELECT/.test(t.tagName || '') || document.querySelector('.panel-lateral:not([hidden])')) return;
        if (ev.key === 'Escape') { ev.preventDefault(); if (raiz.classList.contains('nv-dz-limpia')) limpia(false); else salir(); }
        else if (/^(ArrowDown|PageDown|j|J)$/.test(ev.key)) { ev.preventDefault(); ir(1); }
        else if (/^(ArrowUp|PageUp|k|K)$/.test(ev.key)) { ev.preventDefault(); ir(-1); }
        else if (/^Arrow(Left|Right)$/.test(ev.key) && t.classList && t.classList.contains('nv-dz-pista')) {
          ev.preventDefault();
          t.scrollBy({ left: (ev.key === 'ArrowRight' ? 1 : -1) * t.clientWidth, behavior: suave() });
        }
      };
      document.addEventListener('keydown', teclas);

      abierta = {
        soltar() { document.removeEventListener('keydown', teclas); if (io) io.disconnect(); clearTimeout(toqueT); document.documentElement.classList.remove('nv-dz-on'); }
      };
      pintarChips();
      pintarGuardados();
      armar(params.get('desde') || '');
      try { $('.nv-dz-titulo').focus({ preventScroll: true }); } catch (err) { /* nada */ }
      if (!N.modulos.ambiente || !gd()) {
        let n = 0;
        const t = setInterval(() => { n++; if ((N.modulos.ambiente && gd()) || n > 20 || !raiz.isConnected) { clearInterval(t); if (raiz.isConnected) { cerca(); pintarGuardados(); } } }, 200);
      }
    }

    function cerrar() {
      if (!abierta) return;
      try { abierta.soltar(); } catch (err) { /* nada */ }
      abierta = null;
    }

    // ---------- Entradas: tarjeta en la portada y botón en los listados ----------
    function portada(vista) {
      const ancla = vista.querySelector('.cinta') || vista.querySelector('.categorias-destacadas');
      const todos = visibles();
      if (vista.querySelector('.nv-dz-portada') || !ancla || todos.length < 3) return;
      const tres = todos.slice(0, 3);
      const sec = document.createElement('section');
      sec.className = 'nv-dz-portada';
      sec.innerHTML = `<a class="nv-dz-tarjeta" href="#/deslizar" aria-describedby="nv-dz-sub">
<span class="nv-dz-celu" aria-hidden="true"><span class="nv-dz-celu-pista">${tres.concat(tres[0]).map((p) => {
    const c = S.categoria(p.categoria);
    return `<span class="nv-dz-celu-item" style="--cat:${esc(c ? c.color : '#3B12D9')}"><img src="${esc(p.imagen)}" alt="" loading="lazy" decoding="async"><b>${S.aConsultar(p) ? 'Consultá' : esc(U.plata(p.precio))}</b></span>`;
  }).join('')}</span><span class="nv-dz-celu-dedo"></span></span>
<span class="nv-dz-texto">
<span class="nv-dz-chico">Nuevo</span>
<span class="nv-dz-tit">Deslizá</span>
<span class="nv-dz-sub" id="nv-dz-sub">${todos.length} productos, uno por pantalla, como en los videos. Tocá dos veces la foto para guardarlo.</span>
<span class="nv-dz-empezar">${I.play}Empezar</span>
</span>
</a>`;
      ancla.after(sec);
    }

    function listado(vista) {
      const cab = vista.querySelector('.catalogo-cabecera'), grilla = vista.querySelector('.grilla');
      if (!cab || !grilla || cab.querySelector('.nv-dz-entrar') || grilla.querySelectorAll('.tarjeta[data-id]').length < 2) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nv-dz-entrar';
      b.innerHTML = I.play + '<span>Deslizá</span>';
      b.setAttribute('aria-label', 'Ver estos productos deslizando, uno por pantalla');
      cab.classList.add('nv-dz-con');
      cab.appendChild(b);
      b.addEventListener('click', () => {
        const ids = [];
        grilla.querySelectorAll('.tarjeta[data-id]').forEach((t) => { if (t.getClientRects().length && ids.indexOf(t.dataset.id) === -1 && S.producto(t.dataset.id)) ids.push(t.dataset.id); });
        if (!ids.length) return;
        sesion(LISTA, JSON.stringify({ ids: ids.slice(0, 400) }));
        location.hash = '#/deslizar?lista=1';
      });
    }

    N.modulos.deslizar = {
      pantalla(vista, info) {
        try { pantalla(vista, info); } catch (err) {
          console.warn('Deslizá:', err);
          document.documentElement.classList.remove('nv-dz-on');
          vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir Deslizá</h1><p>Probá de nuevo en un rato.</p></section>';
        }
      },
      vista(d) {
        try {
          const p0 = (d && d.partes && d.partes[0]) || '';
          if (p0 === 'deslizar') return;
          if (p0 !== 'p' && p0 !== 'guardados') alFicha = false;
          cerrar();
          document.documentElement.classList.remove('nv-dz-on');
          ultimaRuta = location.hash || '#/';
          if (!d.vista) return;
          if (p0 === '') portada(d.vista);
          else if (['c', 'buscar', 'todo', 'ofertas'].indexOf(p0) !== -1) listado(d.vista);
        } catch (err) { console.warn('Deslizá:', err); }
      }
    };
  } catch (err) { console.warn('Deslizá:', err); }
})();
