/* novedades/senal-wifi.js — 2026-12-25 — "¿Hasta dónde llega el WiFi?". Idea tomada de TP-Link (tp-link.com:
   su guía para ubicar el extensor a mitad de camino y su explicación de 2,4 GHz contra 5 GHz).
   En las fichas de Redes y WiFi: plano de una casa en una pantalla de LEDs; se mueven el router y un extensor
   (que repite lo que le llega), dice cómo queda cada ambiente y muestra los extensores y routers de la tienda.
   Es una simulación de ejemplo con paredes comunes: no mide el WiFi de nadie. Si la ficha no dice si el equipo
   usa 5 GHz, se avisa y no se adivina. */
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
    const CLAVE = 'hivetronic:nv-sw';
    const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
    const guardar = (o) => { try { localStorage.setItem(CLAVE, JSON.stringify(o)); } catch (e) { /* nada */ } };

    // Planos en metros. Paredes: [x1, y1, x2, y2, gruesa]. Los huecos son las puertas.
    const PLANOS = {
      depto: {
        nombre: 'Depto', ancho: 7, alto: 8, router: [6.4, 0.6], ext: [3.3, 4.1],
        ambientes: [['Living y cocina', 0, 0, 7, 4.5], ['Dormitorio', 0, 4.5, 4, 8], ['Baño', 4, 4.5, 7, 8]],
        paredes: [[0, 4.5, 2.6, 4.5], [3.5, 4.5, 4.6, 4.5], [5.4, 4.5, 7, 4.5], [4, 4.5, 4, 8]]
      },
      casa: {
        nombre: 'Casa', ancho: 9, alto: 12, router: [8.4, 0.6], ext: [5, 6.6],
        ambientes: [['Living', 0, 0, 9, 5], ['Cocina', 0, 5, 4, 8.5], ['Pasillo', 4, 5, 6, 8.5], ['Baño', 6, 5, 9, 8.5], ['Dormitorio 1', 0, 8.5, 4.5, 12], ['Dormitorio 2', 4.5, 8.5, 9, 12]],
        paredes: [[0, 5, 1, 5], [3, 5, 4.2, 5], [5.8, 5, 9, 5], [4, 5, 4, 8.5], [6, 5, 6, 6.2], [6, 7.1, 6, 8.5], [0, 8.5, 3.5, 8.5], [4.4, 8.5, 4.6, 8.5], [5.5, 8.5, 9, 8.5], [4.5, 8.5, 4.5, 12]]
      },
      ph: {
        nombre: 'PH largo', ancho: 5.5, alto: 15, router: [0.6, 0.6], ext: [2.8, 6.4],
        ambientes: [['Living', 0, 0, 5.5, 5], ['Cocina', 0, 5, 5.5, 7.5], ['Patio', 0, 7.5, 5.5, 10.5], ['Dormitorio', 0, 10.5, 3.5, 15], ['Baño', 3.5, 10.5, 5.5, 15]],
        paredes: [[0, 5, 3.6, 5], [4.5, 5, 5.5, 5], [0, 7.5, 0.8, 7.5, 1], [1.7, 7.5, 5.5, 7.5, 1], [0, 10.5, 0.8, 10.5, 1], [1.7, 10.5, 4, 10.5, 1], [4.8, 10.5, 5.5, 10.5, 1], [3.5, 10.5, 3.5, 15]]
      }
    };
    const ORDEN = ['depto', 'casa', 'ph'];
    // Modelo simple de pérdida: a 1 m, cuánto cae con la distancia y cuánto frena cada pared (dB)
    const BANDAS = {
      '24': { nombre: '2,4 GHz', p1: -38, n: 2.8, fina: 5, gruesa: 10, texto: 'Llega más lejos y pasa mejor las paredes (TP-Link calcula unos 20 m). Es más lenta y tiene más interferencias: microondas, Bluetooth y otras redes.' },
      '5': { nombre: '5 GHz', p1: -44, n: 2.6, fina: 8, gruesa: 15, texto: 'Es más rápida y tiene menos interferencias, pero llega menos (unos 15 m) y le cuestan más las paredes. Ideal para lo que está cerca del router.' }
    };
    const ORDEN_B = ['24', '5'];
    const NIVELES = ['Sin señal', 'Débil', 'Buena', 'Excelente'];
    const nivel = (s) => (s >= -58 ? 3 : s >= -67 ? 2 : s >= -76 ? 1 : 0);
    const BANDA_DB = [[-100, -76], [-76, -67], [-67, -58], [-58, -40]];
    const COLOR = ['232,228,255', '255,43,78', '154,133,255', '255,212,0'];
    const CELDA = 0.25;

    function cruza(ax, ay, bx, by, w) {
      if (w[1] === w[3]) { // horizontal
        const y = w[1];
        if ((ay - y) * (by - y) >= 0) return false;
        const x = ax + (bx - ax) * (y - ay) / (by - ay);
        return x >= Math.min(w[0], w[2]) && x <= Math.max(w[0], w[2]);
      }
      const x = w[0];
      if ((ax - x) * (bx - x) >= 0) return false;
      const y = ay + (by - ay) * (x - ax) / (bx - ax);
      return y >= Math.min(w[1], w[3]) && y <= Math.max(w[1], w[3]);
    }
    function senal(b, plano, sx, sy, px, py) {
      let s = b.p1 - 10 * b.n * Math.log10(Math.max(1, Math.hypot(px - sx, py - sy)));
      for (let i = 0; i < plano.paredes.length; i++) { const w = plano.paredes[i]; if (cruza(sx, sy, px, py, w)) s -= w[4] ? b.gruesa : b.fina; }
      return s;
    }
    // Señal en un punto con router y, si está, extensor (repite lo que le llega: nunca mejor que eso)
    function enPunto(e, px, py, rExt) {
      const b = BANDAS[e.banda];
      let s = senal(b, e.plano, e.router[0], e.router[1], px, py);
      if (e.conExt && rExt >= -76) s = Math.max(s, Math.min(senal(b, e.plano, e.ext[0], e.ext[1], px, py), rExt));
      return s;
    }
    function recorrer(e, paso, fn) {
      const pl = e.plano;
      const rExt = e.conExt ? senal(BANDAS[e.banda], pl, e.router[0], e.router[1], e.ext[0], e.ext[1]) : -200;
      const cols = Math.round(pl.ancho / paso), filas = Math.round(pl.alto / paso);
      for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
        const x = (i + 0.5) * paso, y = (j + 0.5) * paso;
        fn(i, j, x, y, enPunto(e, x, y, rExt));
      }
      return rExt;
    }
    function cobertura(e, paso) {
      let bien = 0, total = 0;
      recorrer(e, paso, (i, j, x, y, s) => { total++; if (s >= -67) bien++; });
      return total ? bien / total : 0;
    }
    const ambienteDe = (pl, x, y) => pl.ambientes.find((a) => x >= a[1] && x <= a[3] && y >= a[2] && y <= a[4]);

    // Qué dice el nombre sobre las bandas (solo lo que dice claro)
    function bandasDe(p) {
      const t = norm(p.nombre + ' ' + Object.values(p.especificaciones || {}).join(' '));
      if (/doble banda|dual band|2[,.]4 y 5/.test(t)) return 'Usa las dos bandas: 2,4 y 5 GHz.';
      const ac = t.match(/\bac(\d{3,4})\b/);
      if (ac) return `Es AC${ac[1]}: usa las dos bandas, 2,4 y 5 GHz.`;
      return null;
    }
    const tipoDe = (p) => (p.subcategoria === 'extensores' ? 'ext' : p.subcategoria === 'adaptadores-wifi' ? 'adaptador' : 'router');

    const ICONO_ROUTER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14h16v5H4zM7 14l-1-6M17 14l1-6"/><circle cx="8" cy="16.5" r=".6"/><circle cx="11" cy="16.5" r=".6"/></svg>';
    const ICONO_EXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="4" width="10" height="16" rx="3"/><path d="M10 9.5a3 3 0 0 1 4 0M11.2 11.5a1.2 1.2 0 0 1 1.6 0"/></svg>';

    function html(p, tipo) {
      const ext = tipo === 'ext';
      const wa = S.whatsapp(`Hola ${(S.config && S.config.tienda && S.config.tienda.nombre) || 'Hivetronic'}! El ${p.nombre}, ¿usa 5 GHz o solo 2,4 GHz?`);
      return `<div class="nv-sw-cab">
          <h2 id="nv-sw-t">${ext ? '¿Dónde poner el extensor?' : '¿Hasta dónde llega el WiFi?'}</h2>
          <p>Elegí una casa y mové el router con el dedo: cada luz muestra cuánta señal llega ahí.</p>
        </div>
        <div class="nv-sw-ctrl">
          <div class="nv-sw-seg" role="radiogroup" aria-label="Casa">${ORDEN.map((k) => `<button type="button" role="radio" class="nv-sw-op" data-plano="${k}">${esc(PLANOS[k].nombre)}</button>`).join('')}</div>
          <div class="nv-sw-seg nv-sw-seg-b" role="radiogroup" aria-label="Banda">${ORDEN_B.map((k) => `<button type="button" role="radio" class="nv-sw-op" data-banda="${k}">${esc(BANDAS[k].nombre)}</button>`).join('')}</div>
        </div>
        <div class="nv-sw-pantalla">
          <div class="nv-sw-plano">
            <canvas class="nv-sw-lienzo" role="img" aria-label="Plano con la señal del WiFi"></canvas>
            <div class="nv-sw-rotulos" aria-hidden="true"></div>
            <button type="button" class="nv-sw-equipo nv-sw-router" data-equipo="router"><span class="nv-sw-ico">${ICONO_ROUTER}</span></button>
            <button type="button" class="nv-sw-equipo nv-sw-ext" data-equipo="ext" hidden><span class="nv-sw-ico">${ICONO_EXT}<i class="nv-sw-led"></i></span></button>
          </div>
          <ul class="nv-sw-ley" aria-label="Referencias">${[3, 2, 1, 0].map((n) => `<li><i style="--c:${COLOR[n]}"></i>${NIVELES[n]}</li>`).join('')}</ul>
        </div>
        <div class="nv-sw-acc">
          <button type="button" class="nv-sw-btn nv-sw-sumar" aria-pressed="false">${ext ? 'Sumar este extensor' : 'Sumar un extensor'}</button>
          <button type="button" class="nv-sw-btn nv-sw-mejor" hidden>Buscar el mejor lugar</button>
        </div>
        <div class="nv-sw-lectura" aria-live="polite">
          <p class="nv-sw-pct"><b></b><span></span></p>
          <p class="nv-sw-msj"></p>
        </div>
        <ul class="nv-sw-amb"></ul>
        <p class="nv-sw-banda"><b></b> <span></span></p>
        <p class="nv-sw-este">${bandasDe(p) ? `<b>Este equipo:</b> ${esc(bandasDe(p))}` : `<b>Este equipo:</b> en la ficha no figura si usa 5 GHz. ${wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">Preguntanos</a>` : ''}`}</p>
        <details class="nv-sw-tips">
          <summary>Cómo ubicar el extensor (consejos de TP-Link)</summary>
          <ul>
            <li>A mitad de camino entre el router y donde no llega, en un lugar donde todavía haya buena señal. Si hay paredes en el medio, un poco más cerca del router.</li>
            <li>Más o menos a la altura del router (alrededor de 1,2 m): ni en el piso ni en un rincón.</li>
            <li>Lejos de espejos, metales, el microondas, la heladera y los teléfonos inalámbricos.</li>
            <li>Si tiene antenas, paradas, y con el frente mirando hacia el router.</li>
          </ul>
        </details>
        <p class="nv-sw-aclara">Es una simulación de ejemplo con paredes comunes: muestra cómo se comporta el WiFi en general y no mide el tuyo. En tu casa cambia según las paredes, los muebles, los equipos y tu plan de internet.</p>
        <div class="nv-sw-tienda">
          <h3 class="nv-sw-tienda-t">${ext ? 'Otros extensores y routers en la tienda' : 'Para llevar el WiFi más lejos'}</h3>
          <ul class="nv-sw-lista"></ul>
        </div>`;
    }

    function item(x) {
      const foto = window.Art ? window.Art.producto(x).replace(/alt="[^"]*"/, 'alt=""') : '';
      const link = '#/p/' + encodeURIComponent(x.id);
      let accion;
      if (S.aConsultar(x)) {
        const wa = S.whatsapp(S.textoConsulta ? S.textoConsulta(x) : x.nombre);
        accion = wa ? `<a class="nv-sw-ag nv-sw-ag-wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Consultar por ${esc(x.nombre)}">Consultar</a>` : '';
      } else if (S.disponible(x)) {
        accion = `<button type="button" class="nv-sw-ag" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button>`;
      } else accion = '<span class="nv-sw-sinstock">Sin stock</span>';
      return `<li class="nv-sw-item"><a class="nv-sw-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}</a>
        <a class="nv-sw-nombre" href="${link}">${esc(x.nombre)}</a>
        <span class="nv-sw-precio">${S.aConsultar(x) ? 'A consultar' : plata(x.precio)}</span>${accion}</li>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!p || p.categoria !== 'redes' || vista.querySelector('.nv-sw')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const guardado = leer();
      const tipo = tipoDe(p);
      const caja = document.createElement('section');
      caja.className = 'nv-sw' + (reducir() ? ' nv-sw-quieto' : '');
      caja.setAttribute('aria-labelledby', 'nv-sw-t');
      caja.innerHTML = html(p, tipo);
      ref.insertAdjacentElement('afterend', caja);
      const lista = S.productos
        .filter((x) => x.id !== p.id && x.activo !== false && x.categoria === 'redes' && (x.subcategoria === 'extensores' || x.subcategoria === 'routers'))
        .sort((a, b) => (S.disponible(a) ? 0 : 1) - (S.disponible(b) ? 0 : 1) || (a.subcategoria === 'extensores' ? 0 : 1) - (b.subcategoria === 'extensores' ? 0 : 1) || a.precio - b.precio);
      caja.querySelector('.nv-sw-lista').innerHTML = lista.map(item).join('');
      if (!lista.length) caja.querySelector('.nv-sw-tienda').hidden = true;
      iniciar(caja, {
        clave: PLANOS[guardado.plano] ? guardado.plano : 'casa',
        banda: BANDAS[guardado.banda] ? guardado.banda : '24',
        conExt: false
      });
    }

    function iniciar(caja, e) {
      const $ = (s) => caja.querySelector(s);
      const plano = $('.nv-sw-plano');
      const lienzo = $('.nv-sw-lienzo');
      const ctx = lienzo.getContext('2d');
      const bRouter = $('.nv-sw-router');
      const bExt = $('.nv-sw-ext');
      let escala = 30, dpr = 1, pendiente = 0, avisoT = 0, anim = 0;

      function cargarPlano(clave) {
        e.clave = clave;
        e.plano = PLANOS[clave];
        e.router = e.plano.router.slice();
        e.ext = e.plano.ext.slice();
        $('.nv-sw-rotulos').innerHTML = e.plano.ambientes.map((a) => `<span style="left:${((a[1] + a[3]) / 2 / e.plano.ancho) * 100}%;top:${((a[2] + a[4]) / 2 / e.plano.alto) * 100}%">${esc(a[0])}</span>`).join('');
        marcar();
        medir();
      }
      function marcar() {
        caja.querySelectorAll('[data-plano]').forEach((b) => { const si = b.dataset.plano === e.clave; b.setAttribute('aria-checked', String(si)); b.tabIndex = si ? 0 : -1; });
        caja.querySelectorAll('[data-banda]').forEach((b) => { const si = b.dataset.banda === e.banda; b.setAttribute('aria-checked', String(si)); b.tabIndex = si ? 0 : -1; });
        $('.nv-sw-banda b').textContent = BANDAS[e.banda].nombre + ':';
        $('.nv-sw-banda span').textContent = BANDAS[e.banda].texto;
        guardar({ plano: e.clave, banda: e.banda });
      }
      function medir() {
        const pl = e.plano;
        const ancho = Math.max(200, $('.nv-sw-pantalla').clientWidth - 16);
        const maxAlto = Math.max(260, Math.min(540, window.innerHeight * 0.6));
        escala = Math.min(ancho / pl.ancho, maxAlto / pl.alto);
        dpr = Math.min(2, window.devicePixelRatio || 1);
        const w = Math.round(pl.ancho * escala), h = Math.round(pl.alto * escala);
        plano.style.width = w + 'px';
        plano.style.height = h + 'px';
        lienzo.width = Math.round(w * dpr);
        lienzo.height = Math.round(h * dpr);
        dibujar(true);
      }
      function ubicar(btn, pos) {
        btn.style.left = (pos[0] / e.plano.ancho) * 100 + '%';
        btn.style.top = (pos[1] / e.plano.alto) * 100 + '%';
      }
      function pedir() { if (!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; dibujar(false); }); }

      function dibujar(anunciar) {
        const pl = e.plano;
        const k = escala * dpr, c = CELDA * k, lado = c * 0.74, off = (c - lado) / 2;
        ctx.clearRect(0, 0, lienzo.width, lienzo.height);
        const porAmb = pl.ambientes.map(() => []);
        let bien = 0, total = 0;
        const rExt = recorrer(e, CELDA, (i, j, x, y, s) => {
          const n = nivel(s);
          const r = BANDA_DB[n];
          const t = Math.max(0, Math.min(1, (s - r[0]) / (r[1] - r[0])));
          ctx.fillStyle = `rgba(${COLOR[n]},${n ? (0.55 + 0.45 * t).toFixed(2) : '0.08'})`;
          ctx.fillRect(i * c + off, j * c + off, lado, lado);
          total++; if (n >= 2) bien++;
          const a = pl.ambientes.findIndex((am) => x >= am[1] && x < am[3] && y >= am[2] && y < am[4]);
          if (a >= 0) porAmb[a].push(n);
        });
        // Paredes
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(240,238,255,.92)';
        ctx.lineWidth = 3 * dpr;
        ctx.strokeRect(1.5 * dpr, 1.5 * dpr, lienzo.width - 3 * dpr, lienzo.height - 3 * dpr);
        pl.paredes.forEach((w) => {
          ctx.lineWidth = (w[4] ? 3 : 2) * dpr;
          ctx.beginPath(); ctx.moveTo(w[0] * k, w[1] * k); ctx.lineTo(w[2] * k, w[3] * k); ctx.stroke();
        });
        // Del router al extensor: una línea punteada del color de lo que le llega
        if (e.conExt) {
          const n = nivel(rExt);
          ctx.setLineDash([4 * dpr, 5 * dpr]);
          ctx.lineWidth = 2 * dpr;
          ctx.strokeStyle = `rgba(${COLOR[n]},.9)`;
          ctx.beginPath(); ctx.moveTo(e.router[0] * k, e.router[1] * k); ctx.lineTo(e.ext[0] * k, e.ext[1] * k); ctx.stroke();
          ctx.setLineDash([]);
        }
        ubicar(bRouter, e.router);
        ubicar(bExt, e.ext);
        bExt.hidden = !e.conExt;
        const amb = (pos) => (ambienteDe(pl, pos[0], pos[1]) || ['la casa'])[0];
        bRouter.setAttribute('aria-label', `Router, en ${amb(e.router)}. Movelo con las flechas.`);
        const nExt = nivel(rExt);
        bExt.dataset.n = String(e.conExt ? nExt : 0);
        bExt.setAttribute('aria-label', `Extensor, en ${amb(e.ext)}, le llega señal ${NIVELES[nExt].toLowerCase()}. Movelo con las flechas.`);
        const pct = total ? Math.round((bien / total) * 100) : 0;
        lienzo.setAttribute('aria-label', `Plano de ${pl.nombre.toLowerCase()} en ${BANDAS[e.banda].nombre}: ${pct} % con buena señal.`);
        if (anunciar) leyenda(pct, porAmb, rExt);
        else { clearTimeout(avisoT); avisoT = setTimeout(() => leyenda(pct, porAmb, rExt), 260); }
      }

      function leyenda(pct, porAmb, rExt) {
        const pl = e.plano;
        $('.nv-sw-pct b').textContent = pct + ' %';
        $('.nv-sw-pct span').textContent = `${pl.nombre === 'Depto' ? 'del depto' : pl.nombre === 'Casa' ? 'de la casa' : 'del PH'} con buena señal`;
        let msj;
        if (e.conExt) {
          const n = nivel(rExt);
          const dist = Math.hypot(e.ext[0] - e.router[0], e.ext[1] - e.router[1]);
          if (n === 0) msj = 'Al extensor no le llega el WiFi del router: acercalo.';
          else if (n === 1) msj = 'Al extensor le llega floja la señal y la repite floja: acercalo un poco al router.';
          else if (dist < 2.5) msj = 'El extensor está muy cerca del router y casi no suma: llevalo hacia donde no llega.';
          else msj = 'Bien ubicado: al extensor le llega buena señal y la lleva más lejos.';
        } else if (pct >= 92) msj = 'Llega bien a casi toda la casa.';
        else msj = 'Donde las luces se apagan no llega. Probá mover el router a un lugar más central o sumá un extensor.';
        $('.nv-sw-msj').textContent = msj;
        $('.nv-sw-amb').innerHTML = pl.ambientes.map((a, i) => {
          const ns = porAmb[i].slice().sort((x, y) => x - y);
          const med = ns.length ? ns[Math.floor(ns.length / 2)] : 0;
          const flojo = ns.filter((n) => n <= 1).length / (ns.length || 1);
          const txt = med >= 2 && flojo >= 0.25 ? `${NIVELES[med]}, floja en una parte` : NIVELES[med];
          return `<li><span class="nv-sw-barras" data-n="${med}" aria-hidden="true"><i></i><i></i><i></i></span><b>${esc(a[0])}</b><span class="nv-sw-niv">${esc(txt)}</span></li>`;
        }).join('');
      }

      // ---------- Mover los equipos ----------
      function aPlano(ev) {
        const r = plano.getBoundingClientRect();
        return [
          Math.max(0.3, Math.min(e.plano.ancho - 0.3, ((ev.clientX - r.left) / r.width) * e.plano.ancho)),
          Math.max(0.3, Math.min(e.plano.alto - 0.3, ((ev.clientY - r.top) / r.height) * e.plano.alto))
        ];
      }
      [bRouter, bExt].forEach((btn) => {
        const cual = btn.dataset.equipo;
        let arrastre = null;
        btn.addEventListener('pointerdown', (ev) => {
          if (ev.button > 0) return;
          cancelAnimationFrame(anim);
          arrastre = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, movio: false };
          try { btn.setPointerCapture(ev.pointerId); } catch (err) { /* nada */ }
          btn.classList.add('nv-sw-agarrado');
          ev.preventDefault();
        });
        btn.addEventListener('pointermove', (ev) => {
          if (!arrastre || ev.pointerId !== arrastre.id) return;
          if (!arrastre.movio && Math.hypot(ev.clientX - arrastre.x, ev.clientY - arrastre.y) < 3) return;
          arrastre.movio = true;
          e[cual] = aPlano(ev);
          pedir();
        });
        const soltar = (ev) => {
          if (!arrastre || ev.pointerId !== arrastre.id) return;
          arrastre = null;
          btn.classList.remove('nv-sw-agarrado');
          dibujar(true);
        };
        btn.addEventListener('pointerup', soltar);
        btn.addEventListener('pointercancel', soltar);
        btn.addEventListener('keydown', (ev) => {
          const paso = ev.shiftKey ? 1 : 0.25;
          const d = { ArrowLeft: [-paso, 0], ArrowRight: [paso, 0], ArrowUp: [0, -paso], ArrowDown: [0, paso] }[ev.key];
          if (!d) return;
          ev.preventDefault();
          const pos = e[cual];
          e[cual] = [Math.max(0.3, Math.min(e.plano.ancho - 0.3, pos[0] + d[0])), Math.max(0.3, Math.min(e.plano.alto - 0.3, pos[1] + d[1]))];
          dibujar(false);
        });
      });

      // ---------- Controles ----------
      function grupo(sel, attr, al) {
        const bs = [...caja.querySelectorAll(sel)];
        bs.forEach((b, i) => {
          b.addEventListener('click', () => al(b.dataset[attr]));
          b.addEventListener('keydown', (ev) => {
            const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1 }[ev.key];
            if (j == null) return;
            ev.preventDefault();
            const nb = bs[(j + bs.length) % bs.length];
            al(nb.dataset[attr]);
            nb.focus();
          });
        });
      }
      grupo('[data-plano]', 'plano', (k) => { if (k !== e.clave) cargarPlano(k); });
      grupo('[data-banda]', 'banda', (k) => { if (k !== e.banda) { e.banda = k; marcar(); dibujar(true); } });

      const sumar = $('.nv-sw-sumar');
      const mejor = $('.nv-sw-mejor');
      const textoSumar = sumar.textContent;
      sumar.addEventListener('click', () => {
        e.conExt = !e.conExt;
        sumar.setAttribute('aria-pressed', String(e.conExt));
        sumar.textContent = e.conExt ? 'Sacar el extensor' : textoSumar;
        mejor.hidden = !e.conExt;
        dibujar(true);
        if (e.conExt) bExt.focus({ preventScroll: true });
      });
      mejor.addEventListener('click', () => {
        const pl = e.plano;
        let top = null, puntaje = -1;
        const guardadoExt = e.ext;
        for (let y = 0.5; y < pl.alto; y += 0.5) for (let x = 0.5; x < pl.ancho; x += 0.5) {
          e.ext = [x, y];
          const r = senal(BANDAS[e.banda], pl, e.router[0], e.router[1], x, y);
          if (r < -67) continue; // al extensor le tiene que llegar buena señal
          const v = cobertura(e, 0.5) + Math.hypot(x - e.router[0], y - e.router[1]) * 0.0004;
          if (v > puntaje) { puntaje = v; top = [x, y]; }
        }
        e.ext = guardadoExt;
        if (!top) { dibujar(true); return; }
        if (reducir()) { e.ext = top; dibujar(true); return; }
        const desde = e.ext.slice(), t0 = performance.now();
        cancelAnimationFrame(anim);
        const paso = (t) => {
          const u = Math.min(1, (t - t0) / 650), f = 1 - Math.pow(1 - u, 3);
          e.ext = [desde[0] + (top[0] - desde[0]) * f, desde[1] + (top[1] - desde[1]) * f];
          dibujar(u >= 1);
          if (u < 1) anim = requestAnimationFrame(paso);
        };
        anim = requestAnimationFrame(paso);
      });

      // Las ondas del router solo se mueven mientras se ven
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((ents) => ents.forEach((en) => caja.classList.toggle('nv-sw-vivo', en.isIntersecting)), { rootMargin: '40px' });
        io.observe(plano);
      } else caja.classList.add('nv-sw-vivo');
      let ancho = 0;
      if ('ResizeObserver' in window) {
        const ro = new ResizeObserver(() => {
          if (!caja.isConnected) { ro.disconnect(); return; }
          const w = $('.nv-sw-pantalla').clientWidth;
          if (w && Math.abs(w - ancho) > 2) { ancho = w; medir(); }
        });
        ro.observe(caja);
      }
      cargarPlano(e.clave);
    }

    N.modulos['senal-wifi'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Señal WiFi:', err); }
      }
    };
  } catch (err) { console.warn('Señal WiFi:', err); }
})();
