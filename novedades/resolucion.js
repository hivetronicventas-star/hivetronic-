/* novedades/resolucion.js — 2026-12-25 — "¿Cuánto detalle ve?". Idea tomada de TP-Link (tapo.com, cámaras
   Tapo: la guía "1080p vs 2K", más puntos = más detalle al acercar, y 2K ocupa más memoria).
   En las fichas de cámaras: una escena dibujada vista con dos resoluciones a la vez (divisor con el dedo),
   zoom digital, "Ver los píxeles" y una tabla de qué se lee en cada una (por el alto de las letras en puntos).
   La resolución del modelo sale solo del nombre o la ficha; si no la dice, se avisa. Es una simulación:
   la imagen real también depende del lente, la luz y la distancia. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const plata = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const mill = (n) => (n / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 });

    const RES = [
      { id: '720p', nombre: 'HD 720p', corto: '720p', w: 1280, h: 720 },
      { id: '1080p', nombre: 'Full HD 1080p', corto: '1080p', w: 1920, h: 1080 },
      { id: '2k', nombre: '2K (3 MP)', corto: '2K', w: 2304, h: 1296 },
      { id: '5mp', nombre: '5 MP', corto: '5 MP', w: 2880, h: 1620 }
    ];
    const res = (id) => RES.find((r) => r.id === id) || RES[1];
    // Escena de 1600 × 900. Cosas para leer: dónde están y qué alto tienen sus letras (en unidades de la escena)
    const W = 1600, H = 900;
    const SIGMA = 1; // desenfoque de lente y compresión, en puntos de la cámara
    const COSAS = [
      { id: 'numero', nombre: 'El número de la puerta', chip: 'Número de la puerta', x: 780, y: 176, letra: 24, zoom: 3 },
      { id: 'patente', nombre: 'La patente del auto', chip: 'Patente del auto', x: 1385, y: 719, letra: 8.2, zoom: 9 },
      { id: 'etiqueta', nombre: 'La dirección del paquete', chip: 'Etiqueta del paquete', x: 1045, y: 720, letra: 6.8, zoom: 11 },
      { id: 'envio', nombre: 'El número de envío (letra chica)', x: 1045, y: 720, letra: 5.5 }
    ];
    const VEREDICTO = { lee: 'Se lee', adivina: 'Se adivina', no: 'No se lee' };
    function veredicto(cosa, r) {
      const px = cosa.letra * (r.h / H);
      return px >= 9.5 ? 'lee' : px >= 6 ? 'adivina' : 'no';
    }

    // La resolución de un modelo, solo si el nombre o la ficha la dicen
    function resDe(p) {
      if (!p || p.categoria !== 'camaras') return null;
      const t = norm(p.nombre + ' ' + Object.entries(p.especificaciones || {}).filter(([k]) => /resoluci|video|imagen/i.test(k)).map(([, v]) => v).join(' '));
      if (/\b5\s*mp\b/.test(t)) return '5mp';
      if (/\b2k\b|\b3\s*mp\b/.test(t)) return '2k';
      if (/1080p|full ?hd|\bfhd\b/.test(t)) return '1080p';
      if (/720p/.test(t)) return '720p';
      return null;
    }

    // ---------- La escena (se dibuja en vectores a la resolución que haga falta) ----------
    const TONOS = ['#B9643F', '#C46F48', '#AE5A39', '#C97B52'];
    function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
    function texto(c, t, x, y, tam, color, peso, alin) {
      c.fillStyle = color; c.font = `${peso || 800} ${tam}px Archivo, system-ui, sans-serif`; c.textAlign = alin || 'center'; c.textBaseline = 'alphabetic';
      c.fillText(t, x, y);
    }
    function escena(c) {
      // Pared de ladrillos
      c.fillStyle = '#E6D6C2'; c.fillRect(0, 0, W, 790);
      for (let j = 0, y = 0; y < 790; j++, y += 26) {
        for (let i = -1, x = (j % 2) * -32; x < W; i++, x += 64) {
          c.fillStyle = TONOS[(i * 7 + j * 13 + 40) % 4];
          c.fillRect(x + 2, y + 2, 60, 22);
        }
      }
      // Vereda
      c.fillStyle = '#8D8C99'; c.fillRect(0, 780, W, 120);
      c.fillStyle = '#7A7986';
      for (let x = 0; x < W; x += 118) c.fillRect(x, 780, 3, 120);
      c.fillRect(0, 836, W, 3);
      // Ventana con planta
      c.fillStyle = '#F4F1EA'; c.fillRect(140, 210, 360, 330);
      const g = c.createLinearGradient(160, 230, 480, 520); g.addColorStop(0, '#3A4A70'); g.addColorStop(0.55, '#26304D'); g.addColorStop(1, '#4C5E8A');
      c.fillStyle = g; c.fillRect(160, 230, 320, 290);
      c.fillStyle = '#F4F1EA'; c.fillRect(316, 230, 8, 290); c.fillRect(160, 371, 320, 8);
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(180, 240); c.lineTo(240, 240); c.lineTo(180, 330); c.fill();
      c.fillStyle = '#ECE6DA'; c.fillRect(126, 540, 388, 18);
      c.fillStyle = '#B4532F'; c.beginPath(); c.moveTo(380, 540); c.lineTo(460, 540); c.lineTo(450, 470); c.lineTo(390, 470); c.fill();
      c.fillStyle = '#2E8B57';
      [[400, 450, 26], [432, 440, 30], [418, 412, 24], [446, 418, 20], [390, 424, 18]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
      // Puerta
      c.fillStyle = '#ECE6DA'; c.fillRect(624, 206, 312, 584);
      c.fillStyle = '#5A3A22'; c.fillRect(640, 222, 280, 568);
      c.fillStyle = '#6E4A2E';
      [[664, 250, 100, 220], [796, 250, 100, 220], [664, 500, 100, 250], [796, 500, 100, 250]].forEach(([x, y, w, h]) => c.fillRect(x, y, w, h));
      c.fillStyle = '#4A2F1B'; c.fillRect(800, 470, 92, 14);
      c.fillStyle = '#E8C15A'; c.beginPath(); c.arc(892, 540, 11, 0, 7); c.fill();
      // Número de la casa
      c.fillStyle = '#17132E'; rr(c, 714, 140, 132, 52, 8); c.fill();
      texto(c, '1884', 780, 188, 34, '#FFFFFF');
      // Aplique de luz
      c.fillStyle = '#2B2648'; c.fillRect(560, 300, 34, 50); c.fillStyle = '#FFE58A'; c.fillRect(566, 308, 22, 34);
      // Buzón
      c.fillStyle = '#2B2648'; rr(c, 540, 470, 64, 84, 6); c.fill(); c.fillStyle = '#4A4566'; c.fillRect(548, 486, 48, 6);
      texto(c, 'CARTAS', 572, 530, 11, '#E9E6FF');
      // Paquete con etiqueta
      c.fillStyle = '#C89B62'; c.fillRect(960, 655, 170, 125);
      c.fillStyle = '#B48651'; c.fillRect(960, 655, 170, 22); c.fillStyle = '#D9B98A'; c.fillRect(1035, 655, 20, 125);
      c.fillStyle = '#FFFFFF'; c.fillRect(983, 686, 124, 66);
      texto(c, 'HIVETRONIC', 1045, 704, 13, '#3B12D9', 900);
      texto(c, 'Calle 2 y 128', 1045, 719, 9.4, '#17132E', 700);
      texto(c, 'Berazategui', 1045, 732, 9.4, '#17132E', 700);
      texto(c, 'ENVÍO N.º 0284-17', 1045, 745, 7.6, '#4A4566', 700);
      // Auto
      c.fillStyle = '#2A1A8F'; rr(c, 1240, 520, 360, 120, 40); c.fill();
      c.fillStyle = '#3B12D9'; rr(c, 1170, 600, 430, 150, 30); c.fill();
      c.fillStyle = '#1B1840'; rr(c, 1270, 540, 140, 70, 14); c.fill(); rr(c, 1425, 540, 150, 70, 14); c.fill();
      c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(1290, 550, 40, 50);
      c.fillStyle = '#FFE58A'; rr(c, 1178, 640, 40, 24, 8); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(1270, 760, 46, 0, 7); c.arc(1520, 760, 46, 0, 7); c.fill();
      c.fillStyle = '#8A8799'; c.beginPath(); c.arc(1270, 760, 20, 0, 7); c.arc(1520, 760, 20, 0, 7); c.fill();
      // Patente (formato de ejemplo)
      c.fillStyle = '#FFFFFF'; rr(c, 1322, 700, 126, 36, 4); c.fill();
      c.fillStyle = '#1F4FB8'; c.fillRect(1322, 700, 126, 8);
      c.strokeStyle = '#17132E'; c.lineWidth = 1.5; rr(c, 1322, 700, 126, 36, 4); c.stroke();
      texto(c, 'AB 123 CD', 1385, 731, 11.5, '#17132E', 800);
    }

    function html(p, propia) {
      const wa = !propia ? S.whatsapp(`Hola ${(S.config && S.config.tienda && S.config.tienda.nombre) || 'Hivetronic'}! La ${p.nombre}, ¿de qué resolución es?`) : null;
      const fila = (lado) => `<div class="nv-rs-fila"><span class="nv-rs-lado">${lado === 'a' ? 'Izquierda' : 'Derecha'}</span>
          <div class="nv-rs-chips" role="radiogroup" aria-label="Resolución de la ${lado === 'a' ? 'izquierda' : 'derecha'}">${RES.map((r) => `<button type="button" role="radio" class="nv-rs-chip" data-lado="${lado}" data-res="${r.id}">${esc(r.corto)}${r.id === propia ? '<span class="nv-rs-este">Este</span>' : ''}</button>`).join('')}</div></div>`;
      return `<div class="nv-rs-cab">
          <h2 id="nv-rs-t">¿Cuánto detalle ve?</h2>
          <p>Acercá la imagen como en la app de la cámara y compará dos resoluciones en la misma escena.</p>
        </div>
        ${propia ? '' : `<div class="nv-rs-sin"><p>En la ficha de este modelo no figura la resolución. Elegí una para ver cómo se ve, o preguntanos.</p>${wa ? `<a class="nv-rs-wa" href="${esc(wa)}" target="_blank" rel="noopener">Preguntar por WhatsApp</a>` : ''}</div>`}
        <div class="nv-rs-sel">${fila('a')}${fila('b')}</div>
        <div class="nv-rs-pantalla">
          <div class="nv-rs-visor">
            <canvas class="nv-rs-lienzo" role="img" aria-label="Escena de ejemplo: el frente de una casa"></canvas>
            <span class="nv-rs-tag nv-rs-tag-a" aria-hidden="true"></span>
            <span class="nv-rs-tag nv-rs-tag-b" aria-hidden="true"></span>
            <span class="nv-rs-zoomtag" aria-hidden="true"></span>
            <div class="nv-rs-div" role="slider" tabindex="0" aria-valuemin="5" aria-valuemax="95" aria-valuenow="50"><i></i></div>
          </div>
          <div class="nv-rs-zoom">
            <button type="button" class="nv-rs-zb" data-z="-1" aria-label="Alejar">−</button>
            <label class="visualmente-oculto" for="nv-rs-z">Zoom</label>
            <input id="nv-rs-z" class="nv-rs-rango" type="range" min="1" max="12" step="0.5" value="1">
            <button type="button" class="nv-rs-zb" data-z="1" aria-label="Acercar">+</button>
          </div>
          <div class="nv-rs-ir" role="group" aria-label="Ir directo a">${COSAS.filter((c) => c.chip).map((c) => `<button type="button" class="nv-rs-a" data-cosa="${c.id}">${esc(c.chip)}</button>`).join('')}
            <button type="button" class="nv-rs-a nv-rs-px" aria-pressed="false">Ver los píxeles</button></div>
        </div>
        <table class="nv-rs-tabla"><caption class="visualmente-oculto">Qué se ve en cada resolución</caption><thead></thead><tbody></tbody></table>
        <p class="nv-rs-mas"></p>
        <p class="nv-rs-aclara">Es una simulación con una escena dibujada: muestra la diferencia de puntos entre resoluciones. La imagen real también depende del lente, la luz, la compresión y la distancia. Hay 2K de 3 y de 4 MP: acá se muestra la de 3 MP (2304 × 1296). Más resolución también ocupa más lugar en la memoria y usa más internet. <a href="#/c/almacenamiento?sub=micro-sd">Ver memorias micro SD</a></p>
        <div class="nv-rs-tienda">
          <h3 class="nv-rs-tienda-t">Cámaras de la tienda que dicen su resolución</h3>
          <ul class="nv-rs-lista"></ul>
        </div>`;
    }

    function item(x) {
      const foto = window.Art ? window.Art.producto(x).replace(/alt="[^"]*"/, 'alt=""') : '';
      const link = '#/p/' + encodeURIComponent(x.id);
      let accion;
      if (S.aConsultar(x)) {
        const wa = S.whatsapp(S.textoConsulta ? S.textoConsulta(x) : x.nombre);
        accion = wa ? `<a class="nv-rs-ag nv-rs-ag-wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Consultar por ${esc(x.nombre)}">Consultar</a>` : '';
      } else if (S.disponible(x)) {
        accion = `<button type="button" class="nv-rs-ag" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button>`;
      } else accion = '<span class="nv-rs-sinstock">Sin stock</span>';
      return `<li class="nv-rs-item"><a class="nv-rs-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}<span class="nv-rs-badge">${esc(res(resDe(x)).corto)}</span></a>
        <a class="nv-rs-nombre" href="${link}">${esc(x.nombre)}</a>
        <span class="nv-rs-precio">${S.aConsultar(x) ? 'A consultar' : plata(x.precio)}</span>${accion}</li>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!p || p.categoria !== 'camaras' || vista.querySelector('.nv-rs')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const propia = resDe(p);
      const caja = document.createElement('section');
      caja.className = 'nv-rs';
      caja.setAttribute('aria-labelledby', 'nv-rs-t');
      caja.innerHTML = html(p, propia);
      ref.insertAdjacentElement('afterend', caja);
      const orden = (x) => RES.findIndex((r) => r.id === resDe(x));
      const lista = S.productos
        .filter((x) => x.id !== p.id && x.activo !== false && resDe(x))
        .sort((a, b) => (S.disponible(a) ? 0 : 1) - (S.disponible(b) ? 0 : 1) || orden(b) - orden(a) || a.precio - b.precio);
      caja.querySelector('.nv-rs-lista').innerHTML = lista.map(item).join('');
      if (!lista.length) caja.querySelector('.nv-rs-tienda').hidden = true;
      const a = propia || '1080p';
      const i = RES.findIndex((r) => r.id === a);
      iniciar(caja, { a, b: (RES[i + 1] || RES[i - 1]).id, propia, z: 1, cx: W / 2, cy: H / 2, div: 50, px: false });
    }

    function iniciar(caja, e) {
      const $ = (s) => caja.querySelector(s);
      const visor = $('.nv-rs-visor');
      const lienzo = $('.nv-rs-lienzo');
      const ctx = lienzo.getContext('2d');
      const div = $('.nv-rs-div');
      const rango = $('.nv-rs-rango');
      const cache = { a: null, b: null };
      let hi = null;
      let dw = 0, dh = 0, pendiente = 0, anim = 0;

      function vistaActual() {
        const vw = W / e.z, vh = H / e.z;
        e.cx = Math.max(vw / 2, Math.min(W - vw / 2, e.cx));
        e.cy = Math.max(vh / 2, Math.min(H - vh / 2, e.cy));
        return { vw, vh, x0: e.cx - vw / 2, y0: e.cy - vh / 2 };
      }
      function raster(lado) {
        const r = res(e[lado]);
        const v = vistaActual();
        const clave = [r.id, e.z, Math.round(e.cx), Math.round(e.cy), dw].join('|');
        if (cache[lado] && cache[lado].clave === clave) return cache[lado].c;
        // Puntos de la cámara que entran en lo que se ve (si son más que la pantalla, alcanza con los de la pantalla)
        const ow = Math.max(8, Math.round(Math.min(r.w / e.z, dw)));
        const oh = Math.max(5, Math.round(ow * 9 / 16));
        // Se dibuja al doble y se achica (como junta la luz un sensor), con un poco de desenfoque de lente y compresión
        const alto = hi || (hi = document.createElement('canvas'));
        alto.width = ow * 2; alto.height = oh * 2;
        const ga = alto.getContext('2d');
        ga.setTransform(2 * ow / v.vw, 0, 0, 2 * oh / v.vh, -v.x0 * 2 * ow / v.vw, -v.y0 * 2 * oh / v.vh);
        escena(ga);
        const c = (cache[lado] && cache[lado].c) || document.createElement('canvas');
        c.width = ow; c.height = oh;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
        const sigma = SIGMA * ow / (r.w / e.z);
        if ('filter' in g && sigma > 0.15) g.filter = `blur(${sigma.toFixed(2)}px)`;
        g.drawImage(alto, 0, 0, ow, oh);
        g.filter = 'none';
        cache[lado] = { clave, c };
        return c;
      }
      function medir() {
        const w = visor.clientWidth;
        if (!w) return;
        const dpr = Math.min(2.5, window.devicePixelRatio || 1);
        dw = Math.round(w * dpr); dh = Math.round(dw * 9 / 16);
        lienzo.width = dw; lienzo.height = dh;
        dibujar();
      }
      function pedir() { if (!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; dibujar(); }); }
      function dibujar() {
        if (!dw) return;
        const ca = raster('a'), cb = raster('b');
        const corte = Math.round(dw * e.div / 100);
        ctx.imageSmoothingEnabled = !e.px;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, dw, dh);
        ctx.save(); ctx.beginPath(); ctx.rect(0, 0, corte, dh); ctx.clip(); ctx.drawImage(ca, 0, 0, dw, dh); ctx.restore();
        ctx.save(); ctx.beginPath(); ctx.rect(corte, 0, dw - corte, dh); ctx.clip(); ctx.drawImage(cb, 0, 0, dw, dh); ctx.restore();
        const ra = res(e.a), rb = res(e.b);
        div.style.left = e.div + '%';
        div.setAttribute('aria-valuenow', String(Math.round(e.div)));
        div.setAttribute('aria-valuetext', `${Math.round(e.div)} % de la imagen en ${ra.corto}`);
        div.setAttribute('aria-label', `Divisor entre ${ra.corto} y ${rb.corto}`);
        $('.nv-rs-tag-a').textContent = ra.corto + (e.propia === ra.id ? ' · Este' : '');
        $('.nv-rs-tag-b').textContent = rb.corto + (e.propia === rb.id ? ' · Este' : '');
        $('.nv-rs-zoomtag').textContent = 'Zoom ' + String(e.z).replace('.', ',') + '×';
        visor.style.touchAction = e.z > 1 ? 'none' : 'pan-y';
        visor.classList.toggle('nv-rs-mover', e.z > 1);
        lienzo.setAttribute('aria-label', `Escena de ejemplo: el frente de una casa con el número 1884, un paquete con etiqueta y un auto con patente. A la izquierda en ${ra.nombre}, a la derecha en ${rb.nombre}, con zoom de ${String(e.z).replace('.', ',')}×.`);
      }
      function tabla() {
        const ra = res(e.a), rb = res(e.b);
        const th = (r) => `<th scope="col">${esc(r.corto)}${e.propia === r.id ? ' <span class="nv-rs-este">Este</span>' : ''}</th>`;
        $('.nv-rs-tabla thead').innerHTML = `<tr><th scope="col">En esta escena</th>${th(ra)}${th(rb)}</tr>`;
        const celda = (c, r) => { const v = veredicto(c, r); return `<td class="nv-rs-v-${v}"><i aria-hidden="true"></i>${VEREDICTO[v]}</td>`; };
        $('.nv-rs-tabla tbody').innerHTML = COSAS.map((c) => `<tr><th scope="row">${esc(c.nombre)}</th>${celda(c, ra)}${celda(c, rb)}</tr>`).join('') +
          `<tr class="nv-rs-puntos"><th scope="row">Puntos de la imagen</th><td>${ra.w} × ${ra.h}<small>${mill(ra.w * ra.h)} millones</small></td><td>${rb.w} × ${rb.h}<small>${mill(rb.w * rb.h)} millones</small></td></tr>`;
        const [mayor, menor] = ra.w * ra.h >= rb.w * rb.h ? [ra, rb] : [rb, ra];
        const dif = Math.round((mayor.w * mayor.h / (menor.w * menor.h) - 1) * 100);
        $('.nv-rs-mas').textContent = dif > 0 ? `${mayor.corto} tiene ${dif} % más puntos que ${menor.corto}: al acercar la imagen, se ve más nítida.` : 'Las dos tienen la misma cantidad de puntos.';
      }
      function marcar() {
        caja.querySelectorAll('.nv-rs-chip').forEach((b) => {
          const si = e[b.dataset.lado] === b.dataset.res;
          b.setAttribute('aria-checked', String(si)); b.tabIndex = si ? 0 : -1;
        });
      }
      function elegir(lado, id) {
        const otro = lado === 'a' ? 'b' : 'a';
        if (e[otro] === id) e[otro] = e[lado]; // si elegís la misma del otro lado, se cambian de lugar
        e[lado] = id;
        marcar(); tabla(); dibujar();
      }
      function zoomA(z, cx, cy, animar) {
        z = Math.max(1, Math.min(12, Math.round(z * 2) / 2));
        cancelAnimationFrame(anim);
        const fin = { z, cx: cx == null ? e.cx : cx, cy: cy == null ? e.cy : cy };
        rango.value = String(z);
        if (!animar || reducir()) { Object.assign(e, fin); dibujar(); return; }
        const ini = { z: e.z, cx: e.cx, cy: e.cy }, t0 = performance.now();
        const paso = (t) => {
          const u = Math.min(1, (t - t0) / 520), f = 1 - Math.pow(1 - u, 3);
          e.z = ini.z + (fin.z - ini.z) * f; e.cx = ini.cx + (fin.cx - ini.cx) * f; e.cy = ini.cy + (fin.cy - ini.cy) * f;
          if (u >= 1) Object.assign(e, fin);
          dibujar();
          if (u < 1) anim = requestAnimationFrame(paso);
        };
        anim = requestAnimationFrame(paso);
      }

      // Chips de resolución (con flechas como un grupo de radios)
      ['a', 'b'].forEach((lado) => {
        const bs = [...caja.querySelectorAll(`.nv-rs-chip[data-lado="${lado}"]`)];
        bs.forEach((b, i) => {
          b.addEventListener('click', () => elegir(lado, b.dataset.res));
          b.addEventListener('keydown', (ev) => {
            const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[ev.key];
            if (j == null) return;
            ev.preventDefault();
            const nb = bs[(j + bs.length) % bs.length];
            elegir(lado, nb.dataset.res); nb.focus();
          });
        });
      });
      rango.addEventListener('input', () => zoomA(Number(rango.value)));
      caja.querySelectorAll('.nv-rs-zb').forEach((b) => b.addEventListener('click', () => zoomA(Math.round(e.z) + Number(b.dataset.z), null, null, true)));
      caja.querySelectorAll('[data-cosa]').forEach((b) => b.addEventListener('click', () => {
        const c = COSAS.find((x) => x.id === b.dataset.cosa);
        if (c) zoomA(c.zoom, c.x, c.y, true);
      }));
      const bpx = $('.nv-rs-px');
      bpx.addEventListener('click', () => { e.px = !e.px; bpx.setAttribute('aria-pressed', String(e.px)); dibujar(); });

      // Divisor: con el dedo o con las flechas
      let tira = null;
      div.addEventListener('pointerdown', (ev) => {
        if (ev.button > 0) return;
        tira = ev.pointerId;
        try { div.setPointerCapture(ev.pointerId); } catch (err) { /* nada */ }
        ev.preventDefault(); ev.stopPropagation();
      });
      div.addEventListener('pointermove', (ev) => {
        if (tira !== ev.pointerId) return;
        const r = visor.getBoundingClientRect();
        e.div = Math.max(5, Math.min(95, ((ev.clientX - r.left) / r.width) * 100));
        pedir();
      });
      const soltarDiv = (ev) => { if (tira === ev.pointerId) tira = null; };
      div.addEventListener('pointerup', soltarDiv);
      div.addEventListener('pointercancel', soltarDiv);
      div.addEventListener('keydown', (ev) => {
        const d = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, Home: -100, End: 100 }[ev.key];
        if (d == null) return;
        ev.preventDefault();
        e.div = Math.max(5, Math.min(95, e.div + d));
        dibujar();
      });
      // Mover la imagen con el dedo cuando está acercada
      let pan = null;
      visor.addEventListener('pointerdown', (ev) => {
        if (ev.button > 0 || e.z <= 1 || ev.target.closest('.nv-rs-div')) return;
        cancelAnimationFrame(anim);
        pan = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, cx: e.cx, cy: e.cy };
        try { visor.setPointerCapture(ev.pointerId); } catch (err) { /* nada */ }
      });
      visor.addEventListener('pointermove', (ev) => {
        if (!pan || pan.id !== ev.pointerId) return;
        const r = visor.getBoundingClientRect();
        e.cx = pan.cx - ((ev.clientX - pan.x) / r.width) * (W / e.z);
        e.cy = pan.cy - ((ev.clientY - pan.y) / r.height) * (H / e.z);
        pedir();
      });
      const soltarPan = (ev) => { if (pan && pan.id === ev.pointerId) pan = null; };
      visor.addEventListener('pointerup', soltarPan);
      visor.addEventListener('pointercancel', soltarPan);

      let ancho = 0;
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => {
          if (!caja.isConnected) { ro.disconnect(); return; }
          if (Math.abs(visor.clientWidth - ancho) > 2) { ancho = visor.clientWidth; medir(); }
        });
        ro.observe(visor);
      } else medir();
      // Cuando termina de cargar la letra, se vuelve a dibujar con ella
      try { if (document.fonts && document.fonts.load) document.fonts.load('800 20px Archivo').then(() => { cache.a = cache.b = null; dibujar(); }, () => {}); } catch (err) { /* nada */ }
      marcar(); tabla(); medir();
    }

    N.modulos['resolucion'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Resolución:', err); }
      },
      resDe
    };
  } catch (err) { console.warn('Resolución:', err); }
})();
