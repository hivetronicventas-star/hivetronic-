/* novedades/por-partes.js — 2026-12-16 — "Bajá y miralo por partes" (ficha de los ingresos con fotos recortadas).
   Pedido del dueño, con la idea de las páginas de producto de Apple y Nothing: el producto queda fijo y se desarma,
   se enciende o cambia de color a medida que bajás con el dedo. Dibujos y capas propios (salen de las fotos de las cajas).
   Los textos son HTML de verdad (se leen y se buscan); el canvas es solo la imagen. El precio sale de window.Store.
   Con movimiento reducido no se fija nada: queda la imagen quieta y los textos uno abajo del otro. */
(function () {
  'use strict';
  try {
    const U = 'uploads/ingresos/';
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const suave = (x) => { x = lim(x); return x * x * (3 - 2 * x); };
    const mez = (a, b, u) => a + (b - a) * u;
    const azar = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
    const COL = [['blanco', '#E9E9EF'], ['celeste', '#A9C6D6'], ['amarillo', '#E2CE3C'], ['rosa', '#E3A496'], ['verde', '#9CC992'], ['gris', '#B3AFC2'], ['negro', '#3A3745'], ['azul', '#5A4DC0']];

    // Cada historia: pasos [título, texto], fotos y pintar(T, q, t). q va de 0 a 3 (un paso por texto); t son segundos
    const HISTORIAS = {
      'jk-610': {
        fondo: '#3B2AA8', fotos: ['p-jk-cuerpo', 'p-jk-tapa', 'p-jk-iz', 'p-jk-de', 'p-jk-pantalla'], prop: 620 / 760, alto: .84,
        pasos: [['Miralo por partes', 'Bajá de a poco: se desarma solo.'], ['Los auriculares', 'In-ear, con puntas de goma y controles táctiles. Con reducción de ruido ANC y ENC, según la caja.'], ['La pantalla', 'Táctil y a color, en el estuche: la batería de cada auricular, la hora y los modos de sonido.']],
        pintar(T, q, t) {
          const a = suave(q) * (1 - suave(q - 2)), b = suave(q - 1) * (1 - suave(q - 2)), f = Math.sin(t * 1.6) * .006, aur = a * (1 - b);
          const [cu, ta, iz, de, pa] = T.im;
          if (b > .01) T.luz(.5, .5, .8, b * .55, '#7B8CFF');
          T.capa(cu, 0, a * .07 + b * .2, 1 - b * .12, 0, 1 - b * .94);
          T.capa(ta, 0, -a * .02 + b * .1, 1 - b * .12, 0, 1 - b * .94);
          T.capa(iz, -a * .07 - b * .12, -a * .075 + f - b * .05, 1 + aur * .22, -a * .16, 1 - b * .92, .28, .2); T.capa(de, a * .07 + b * .12, -a * .075 - f - b * .05, 1 + aur * .22, a * .16, 1 - b * .92, .78, .2);
          if (aur > .05) for (let k = 0; k < 3; k++) { const n = (t * .5 + k / 3) % 1; T.anillo(.14, .16, .12 + n * .2, (1 - n) * aur, 2.3, 4); T.anillo(.86, .16, .12 + n * .2, (1 - n) * aur, -.85, .85); }
          T.capa(pa, 0, a * .07 - b * .36, 1 + b * .42, 0, 1, .496, .789);
        }
      },
      'time-au-17017': {
        fondo: '#1F5FA8', fotos: ['p-time-estuche', 'p-time-suelto'], prop: 554 / 760, alto: .92,
        pasos: [['Miralo por partes', 'Bajá de a poco y mirá cómo se enciende.'], ['Luz LED bicolor', 'Cada auricular tiene su luz. Podés usar los dos juntos y atender llamadas.'], ['La batería, a la vista', 'El display del estuche te dice cuánta carga queda.']],
        pintar(T, q, t) {
          const a = suave(q) * (1 - suave(q - 1)), b = suave(q - 1) * (1 - suave(q - 2)), z = 1 + b * .75, [es, su] = T.im;
          T.capa(es, b * .08, -a * .12 + b * .02, z * (1 - a * .12), 0, 1 - a * .45, .408, .539);
          if (b > .02) { const X = .408 + b * .08, Y = .539 + b * .02 - a * .12, n = Math.round(suave((q - 1.15) / .75) * 100); T.parche(X, Y, .17 * z, .062 * z, b); T.numero(X, Y, .078 * z, n, b); T.luz(X, Y, .4, b * .35, '#BFD4FF'); }
          T.capa(su, a * .12, -a * .42 + Math.sin(t * 1.7) * .008 * (a + .3), 1 + a * 1.15, -a * .25, 1 - b, .4, .87);
          if (a > .02) { const s = Math.sin(t * 3.2); T.luz(.68, .56, .42, a * Math.max(0, s), '#4D8BFF'); T.luz(.36, .4, .42, a * Math.max(0, -s), '#FF4D6D'); }
        }
      },
      'drone-e88-pro-max': {
        fondo: '#7A2390', fotos: ['p-drone'], prop: 1026 / 620, alto: .5, ancho: .98,
        pasos: [['Prendelo y despegá', 'Bajá de a poco.'], ['Brazos con luces LED', 'De noche se lucen. Es liviano: algo más de 100 g, según la caja.'], ['Lo ves en tu celular', 'La cámara va al frente y se conecta con la app, para iPhone y Android. La imagen del celular es ilustrativa.']],
        pintar(T, q, t) {
          const a = suave(q), b = suave(q - 1) * (1 - suave(q - 2)), v = suave((q - .35) / .9), f = v * Math.sin(t * 1.8) * .025, [d] = T.im, y = mez(.12, -.06, v) + f - b * .32, r = v * Math.sin(t * 1.2) * .03, z = 1 - b * .34;
          T.sombra(.5, 1.12, .42 * (1 - v * .45), .5 - v * .3);
          if (b > .02) T.celular(b, t);
          T.capa(d, 0, y, z, r, 1);
          [[-.335, -.18, 0], [-.285, -.18, 1], [-.232, -.18, 2], [-.183, -.185, 0], [-.07, -.31, 0], [-.02, -.275, 2], [.155, -.02, 1], [.19, .015, 0], [.228, .05, 2], [.27, -.2, 1], [.35, -.21, 2], [.43, -.22, 0]].forEach(([X, Y, c], k) => T.luz(.5 + X * z, .5 + y + Y * z, .11 * z, a * (.45 + .55 * Math.max(0, Math.sin(t * 5 - k * .7))), ['#5CFFB0', '#4D8BFF', '#E36BFF'][c]));
          T.luz(.5 - .085 * z, .5 + y + .005, .2, a * .5, '#FFFFFF');
        }
      },
      'proyector-astronauta': {
        fondo: '#2B1A8C', fotos: ['p-astro'], prop: 423 / 820, alto: .92,
        pasos: [['Apagá la luz', 'Bajá de a poco.'], ['Tu pieza, el espacio', 'Proyecta estrellas y nebulosas en el techo y las paredes.'], ['Y con música', 'Tiene un parlante en el pecho para poner lo que quieras mientras tanto.']],
        pintar(T, q, t) {
          const a = suave(q), b = suave(q - 1) * (1 - suave(q - 2) * .6), [s] = T.im;
          T.noche(a * .55); T.galaxia(a, t); T.capa(s, 0, Math.sin(t * 1.2) * .004, 1, 0, 1); T.luz(.29, .165, .5, a * .9, '#FFFFFF');
          if (b > .02) for (let k = 0; k < 4; k++) { const n = (t * .45 + k / 4) % 1; T.aro(.385, .68, .1 + n * .75, (1 - n) * b * .8); T.nota(.385 - n * (.5 + k * .12), .62 - n * (.3 + (k % 2) * .25), (1 - n) * b, k); }
        }
      },
      'inpods-12': {
        fondo: '#8C3B78', fotos: COL.map(([n]) => 'r-inpods-12-' + n), prop: 262 / 360, alto: .78,
        pasos: [['Los i12, de cerca', 'Bajá de a poco y cambian de color.'], ['Una línea de 8 colores', 'El color depende del stock: escribinos y te decimos cuáles quedan.'], ['Se manejan con un toque', 'Uno: pausa o atendés. Tres: cambiás de canción. Según el manual del modelo.']],
        pintar(T, q, t) {
          const n = COL.length, u = lim((q - .15) / 1.25) * (n - 1), i = Math.floor(u), f = suave((u - i - .25) / .5), b = suave((q - 1.55) / .45) * (1 - suave(q - 2)), c = suave((q - 2.1) / .8);
          T.luz(.5, .5, 1.3, .5, COL[Math.round(u)][1]);
          if (c < .98) { if (f > 0 && i < n - 1) T.capa(T.im[i + 1], (1 - f) * .9, 0, .8 + f * .2, (1 - f) * .25, f * (1 - c)); T.capa(T.im[i], -f * .9, Math.sin(t * 1.5) * .006, 1 - f * .2, -f * .25, (1 - f) * (1 - c)); }
          if (b > .02) [0, 1].forEach((k) => { const m = (t * .8 + k * .5) % 1; T.aro(k ? .72 : .28, .27, .04 + m * .22, (1 - m) * b); });
          if (c > 0) [[3, -.42, -.2, .5], [7, .42, -.2, .5], [5, 0, -.26, .52], [2, -.34, -.02, .6], [6, .34, -.02, .6], [1, -.19, .1, .7], [4, .19, .1, .7], [0, 0, .18, .8]].forEach(([k, X, Y, z]) => T.capa(T.im[k], X * c, Y * c, z, X * .28 * c, c));
        }
      }
    };

    const fotos = {}, foto = (n) => fotos[n] || (fotos[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = U + n + '.webp'; }));
    const sprites = {};
    const sprite = (c) => { if (sprites[c]) return sprites[c]; const s = document.createElement('canvas'); s.width = s.height = 128; const x = s.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, c); g.addColorStop(.35, c + '66'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (sprites[c] = s); };

    function montar(vista, id) {
      const S = window.Store, p = S.producto(id), H = HISTORIAS[id], ficha = vista.querySelector('.ficha');
      if (!p || !H || !ficha || !S.disponible(p) || vista.querySelector('.nv-pp')) return null;
      const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches, cons = S.aConsultar(p);
      const pasos = H.pasos.concat([[cons ? 'Precio a consultar' : window.U.plata(p.precio), p.nombre]]);
      const sec = document.createElement('section');
      sec.className = 'nv-pp' + (reducir ? ' nv-pp-quieto' : ''); sec.id = 'nv-pp'; sec.style.setProperty('--f', H.fondo); sec.setAttribute('aria-label', 'El producto por partes');
      sec.innerHTML = `<div class="nv-pp-fijo"><canvas aria-hidden="true"></canvas>
        <div class="nv-pp-textos">${pasos.map(([a, b], i) => `<div class="nv-pp-paso${i ? '' : ' activo'}"><h2>${esc(a)}</h2><p>${esc(b)}</p>${i === pasos.length - 1 && !cons ? `<button type="button" class="boton nv-pp-comprar" data-accion="agregar-rapido" data-id="${esc(id)}">Agregar al carrito</button>` : ''}</div>`).join('')}</div>
        <div class="nv-pp-puntos" aria-hidden="true">${pasos.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join('')}</div>
        ${reducir ? '' : '<button type="button" class="nv-pp-salto">Saltear</button>'}</div>`;
      ficha.insertAdjacentElement('afterend', sec);
      const im = vista.querySelector('.ficha-galeria'); let chip = null;
      if (im && !reducir) { chip = document.createElement('button'); chip.type = 'button'; chip.className = 'nv-pp-chip'; chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Miralo por partes'; im.appendChild(chip); chip.addEventListener('click', () => ir(0)); }

      const cv = sec.querySelector('canvas'), x = cv.getContext('2d'), fijo = sec.querySelector('.nv-pp-fijo'), caps = [...sec.querySelectorAll('.nv-pp-paso')], pts = [...sec.querySelectorAll('.nv-pp-puntos i')];
      let w = 0, h = 0, dpr = 1, C = null, q = 0, meta = 0, t = 0, antes = 0, raf = 0, ver = false, listo = false, muerto = false, act = 0, cab = 0;
      const N = pasos.length - 1;
      // Herramientas de dibujo: posiciones en fracciones de la caja del producto (0,0 arriba a la izquierda; 1,1 abajo a la derecha)
      const T = {
        im: [],
        capa(i, dx, dy, z = 1, r = 0, o = 1, px = .5, py = .5) { if (!i || o <= .01) return; x.save(); x.globalAlpha = lim(o); x.translate(C.x + (px + dx) * C.w, C.y + (py + dy) * C.h); x.rotate(r); x.scale(z, z); x.drawImage(i, -px * C.w, -py * C.h, C.w, C.h); x.restore(); },
        luz(a, b, r, o, c) { if (o <= .01) return; const R = r * C.w; x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = lim(o); x.drawImage(sprite(c), C.x + a * C.w - R, C.y + b * C.h - R, R * 2, R * 2); x.restore(); },
        anillo(a, b, r, o, d, e) { x.save(); x.globalAlpha = lim(o) * .8; x.strokeStyle = '#B9C4FF'; x.lineWidth = 2.5; x.beginPath(); x.arc(C.x + a * C.w, C.y + b * C.h, r * C.w, d, e); x.stroke(); x.restore(); },
        aro(a, b, r, o) { T.anillo(a, b, r, o, 0, 6.2832); },
        sombra(a, b, r, o) { x.save(); x.globalAlpha = lim(o); x.fillStyle = '#05020F'; x.filter = 'blur(6px)'; x.beginPath(); x.ellipse(C.x + a * C.w, C.y + b * C.h, r * C.w, r * C.w * .12, 0, 0, 7); x.fill(); x.restore(); },
        parche(a, b, rw, rh, o) { x.save(); x.globalAlpha = lim(o * 3); x.fillStyle = '#1B1826'; x.beginPath(); const W = rw * C.w, A = rh * C.h; x.translate(C.x + a * C.w, C.y + b * C.h); x.rotate(.07); x.roundRect ? x.roundRect(-W / 2, -A / 2, W, A, A * .25) : x.rect(-W / 2, -A / 2, W, A); x.fill(); x.restore(); },
        numero(a, b, s, n, o) { x.save(); x.globalAlpha = lim(o * 3); x.translate(C.x + a * C.w, C.y + b * C.h); x.rotate(.07); x.transform(1, 0, -.12, 1, 0, 0); x.fillStyle = '#fff'; x.shadowColor = '#BFD4FF'; x.shadowBlur = 14; x.font = `600 ${s * C.w}px Archivo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(n), 0, s * C.w * .05); x.restore(); },
        noche(o) { x.save(); x.globalAlpha = lim(o); x.fillStyle = '#04020F'; x.fillRect(0, 0, w, h); x.restore(); },
        galaxia(o, s) { if (o <= .01) return; const cx = w / 2, cy = h * .3, R = Math.max(w, h) * .62; x.save(); x.globalCompositeOperation = 'lighter'; [['#C04BFF', .3, 0], ['#2F6BFF', .34, 2.1], ['#12C48B', .22, 4.2]].forEach(([c, a, f]) => { x.globalAlpha = o * a * 1.5; const g = s * .12 + f + q * .5, r = R * .62; x.drawImage(sprite(c), cx + Math.cos(g) * w * .3 - r, cy + Math.sin(g) * h * .13 - r, r * 2, r * 2); }); for (let i = 0; i < 120; i++) { const g = azar(i) * 6.283 + s * .05 + q * .25, d = Math.sqrt(azar(i + 200)) * R, r = 1.5 + azar(i + 400) * 4.5; x.globalAlpha = o * (.35 + .65 * Math.abs(Math.sin(s * 1.3 + i))); x.drawImage(sprite(i % 5 ? '#FFFFFF' : '#5CFFB0'), cx + Math.cos(g) * d - r, cy + Math.sin(g) * d * .72 - r, r * 2, r * 2); } x.restore(); },
        nota(a, b, o, k) { x.save(); x.globalAlpha = lim(o); x.translate(C.x + a * C.w, C.y + b * C.h); x.rotate(Math.sin(t + k) * .2); x.fillStyle = x.strokeStyle = ['#FFD400', '#FF7AC0', '#5CFFB0', '#8FB4FF'][k % 4]; x.lineWidth = 3; x.beginPath(); x.ellipse(0, 0, 7, 5, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(6, -1); x.lineTo(6, -26); x.lineTo(17, -20); x.stroke(); x.restore(); },
        celular(o, s) { const A = Math.min(h * .33, w * .42, C.w * .46), W = Math.min(w * .74, A * 2), X = C.x + C.w / 2 - W / 2, Y = C.y + C.h * .72 + (1 - o) * 60; x.save(); x.globalAlpha = lim(o); const rr = (a, b, c, d, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, c, d, r) : x.rect(a, b, c, d); }; x.fillStyle = '#0C0A16'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 24; rr(X, Y, W, A, 18); x.fill(); x.shadowBlur = 0; x.strokeStyle = '#5E5A78'; x.lineWidth = 2; x.stroke(); rr(X + 7, Y + 7, W - 14, A - 14, 12); x.clip(); let g = x.createLinearGradient(0, Y, 0, Y + A); g.addColorStop(0, '#2A1A8C'); g.addColorStop(.55, '#FF8A5C'); g.addColorStop(1, '#FFD08A'); x.fillStyle = g; x.fillRect(X, Y, W, A); x.drawImage(sprite('#FFF2B0'), X + W * .62, Y + A * .28, A * .5, A * .5); [['#4A2A7A', .58, .5, 14], ['#2E1B5E', .68, 1.1, 18], ['#170E38', .82, 2.2, 12]].forEach(([c, b, v, al], n) => { x.fillStyle = c; x.beginPath(); x.moveTo(X, Y + A); for (let i = 0; i <= 40; i++) { const u = i / 40 * 9 + s * v * .5 + n * 4; x.lineTo(X + W * i / 40, Y + A * b - al * (.6 * Math.sin(u) + .4 * Math.sin(u * 2.3))); } x.lineTo(X + W, Y + A); x.fill(); }); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.5; const cx = X + W / 2, cy = Y + A / 2; x.strokeRect(cx - 22, cy - 15, 44, 30); x.beginPath(); x.moveTo(cx - 5, cy); x.lineTo(cx + 5, cy); x.moveTo(cx, cy - 5); x.lineTo(cx, cy + 5); x.stroke(); if (s % 1.4 < .9) { x.fillStyle = '#FF2B4E'; x.beginPath(); x.arc(X + 24, Y + 24, 5, 0, 7); x.fill(); } x.restore(); }
      };

      const encabezado = () => { const e = document.querySelector('.encabezado'); if (e && !reducir) fijo.style.setProperty('--cab', e.offsetHeight + 'px'); }; encabezado();
      function medir() { const a = fijo.clientWidth, b = cv.clientHeight; if (!a || !b || (a === w && b === h)) return; w = a; h = b; dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); const compu = w >= 900, zw = compu ? w * .5 : w, zh = compu ? h * .84 : h * .6; let A = zh * H.alto, W = A * H.prop; const mw = zw * (H.ancho || .78); if (W > mw) { W = mw; A = W / H.prop; } C = { w: W, h: A, x: (compu ? w * .27 : w / 2) - W / 2, y: (compu ? h / 2 : h * .07 + zh / 2) - A / 2 }; cab = parseFloat(getComputedStyle(fijo).top) || 0; }
      const leer = () => { const r = sec.getBoundingClientRect(), total = r.height - fijo.offsetHeight; meta = total > 0 ? lim((cab - r.top) / total) * N : 0; };
      function ir(n) { const r = sec.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + (n === 'fin' ? r.bottom - cab - 10 : r.top - cab + 2), behavior: 'smooth' }); }
      function cuadro(ahora) {
        raf = 0; if (muerto) return; if (!sec.isConnected) return fin();
        const dt = Math.min(.05, (ahora - (antes || ahora)) / 1000); antes = ahora; medir(); if (!C) return; t += reducir ? 1 : dt; if (!reducir) leer(); q = reducir ? 0 : q + (meta - q) * (1 - Math.exp(-dt * 9));
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.save(); H.pintar(T, reducir ? (id === 'proyector-astronauta' || id === 'drone-e88-pro-max' ? 1 : 0) : q, t); x.restore();
        const n = Math.round(lim(meta, 0, N)); if (n !== act) { act = n; caps.forEach((c, i) => c.classList.toggle('activo', i === n)); pts.forEach((c, i) => c.classList.toggle('on', i === n)); }
        if (ver && !reducir) raf = requestAnimationFrame(cuadro);
      }
      const seguir = () => { if (!raf && listo && !muerto) { antes = 0; raf = requestAnimationFrame(cuadro); } };
      const salto = sec.querySelector('.nv-pp-salto'); if (salto) salto.addEventListener('click', () => ir('fin'));
      // Si se llega con Tab al botón de agregar, la página baja hasta ese paso
      sec.addEventListener('focusin', (e) => { if (!reducir && e.target.closest('.nv-pp-comprar') && act !== N) { const r = sec.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + r.top - cab + (r.height - fijo.offsetHeight) }); } });
      const cerca = new IntersectionObserver((e) => { if (!e.some((k) => k.isIntersecting)) return; cerca.disconnect(); Promise.all(H.fotos.map(foto).concat(document.fonts ? document.fonts.load('600 20px Archivo').catch(() => 0) : 0)).then((r) => { T.im = r.slice(0, H.fotos.length); listo = true; if (ver || reducir) seguir(); }); }, { rootMargin: '600px' }); cerca.observe(sec);
      const io = new IntersectionObserver((e) => { ver = e[e.length - 1].isIntersecting; if (ver) seguir(); }); io.observe(sec);
      const alCambiar = () => { encabezado(); seguir(); }; window.addEventListener('resize', alCambiar);
      function fin() { if (muerto) return; muerto = true; if (raf) cancelAnimationFrame(raf); cerca.disconnect(); io.disconnect(); window.removeEventListener('resize', alCambiar); }
      return fin;
    }

    let vivo = null;
    window.Novedades = window.Novedades || {}; window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['por-partes'] = {
      vista(d) {
        if (vivo) { try { vivo(); } catch (e) { /* nada */ } vivo = null; }
        try { if (d && d.vista && d.partes && d.partes[0] === 'p' && Object.prototype.hasOwnProperty.call(HISTORIAS, d.partes[1])) vivo = montar(d.vista, d.partes[1]); } catch (err) { console.warn('Por partes:', err); }
      }
    };
  } catch (err) { console.warn('Por partes:', err); }
})();
