/* novedades/ingresos.js — 2026-12-16 — "Recién salidos de la caja": corto animado con los ingresos.
   Pedido del dueño, con la idea de un video navideño de Anker (una estela de luz que vuela de noche, entra y enciende
   los productos). Todo propio y dibujado en un canvas: el depósito de Hivetronic, la estela, y los productos recortados
   de las fotos de sus cajas que saltan afuera. Después se tocan: cada uno tiene su efecto y se agrega al carrito.
   Aparece en la portada y en #/ingresos (para compartir). Nombre y precio salen siempre de window.Store.
   Hasta el 6 de enero hay arbolito; después queda un hexágono de luces. Con movimiento reducido: escena quieta. */
(function () {
  'use strict';
  try {
    const U = 'uploads/ingresos/';
    const COL = [['blanco', '#EDEDF2'], ['negro', '#26242C'], ['celeste', '#A9C6D6'], ['amarillo', '#E2CE3C'], ['rosa', '#E3A496'], ['verde', '#9CC992'], ['gris', '#B3AFC2'], ['azul', '#4A3F9E']];
    // m/c: lugar en celular y compu [x, piso, alto], en fracciones del cuadro
    const ITEMS = [
      { id: 'jk-610', frase: 'El estuche tiene pantalla táctil', t: 3.55, m: [.2, .735, .2], c: [.17, .8, .36] },
      { id: 'inpods-12', frase: 'En varios colores, según stock', t: 3.95, img: 'r-inpods-12-blanco', m: [.5, .905, .165], c: [.335, .86, .3] },
      { id: 'proyector-astronauta', frase: 'Proyecta estrellas y tiene parlante', t: 4.4, m: [.5, .68, .305], c: [.5, .76, .56] },
      { id: 'time-au-17017', frase: 'Luz LED y batería a la vista', t: 4.85, m: [.81, .735, .2], c: [.665, .86, .34] },
      { id: 'drone-e88-pro-max', frase: 'Cámara, app y brazos con luces', t: 5.3, vuela: true, m: [.5, .345, .14], c: [.845, .52, .34] }
    ];
    const FIN = 6.6;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
    const suave = (x) => { x = lim(x); return x * x * (3 - 2 * x); };
    const rebote = (x) => { x = lim(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const azar = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
    const esNavidad = () => { const h = new Date(), m = h.getMonth(), d = h.getDate(); return m === 11 || (m === 0 && d <= 6); };

    const cache = {};
    const foto = (n) => cache[n] || (cache[n] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = U + n + '.webp'; }));
    const brillo = (color) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.18, color); g.addColorStop(.5, color + '44'); g.addColorStop(1, color + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
    const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')]; };
    const redondo = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); };
    const hexagono = (x, cx, cy, r) => { x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); };
    // Curva que pasa por los puntos (Catmull-Rom); u va de 0 a 1
    const camino = (p, u) => { const n = p.length - 1, s = lim(u) * n, i = Math.min(n - 1, Math.floor(s)), t = s - i, q = (k) => p[lim(k, 0, n)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)); };

    // ---------- Afuera: el depósito de noche ----------
    function afuera(w, h, k, navidad) {
      const [c, x] = lienzo(w * k, h * k); x.scale(k, k);
      const cel = w < 640, piso = h * .8, D = cel ? w * .78 : h * .86, X = (w - D) / 2, alto = D * .5, T = piso - alto, cima = T - D * .17;
      let g = x.createLinearGradient(0, 0, 0, piso); g.addColorStop(0, '#0A0624'); g.addColorStop(.5, '#24105E'); g.addColorStop(.82, '#7A2390'); g.addColorStop(1, '#E0603F'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { x.globalAlpha = .25 + azar(i) * .7; x.fillStyle = '#fff'; const r = azar(i + 300) * 1.3 + .3; x.fillRect(azar(i + 100) * w, azar(i + 200) * piso * .62, r, r); } x.globalAlpha = 1;
      for (let i = 0, a = -10; a < w; i++) { const b = 26 + azar(i + 7) * 40, f = h * (.05 + azar(i + 17) * .1); x.fillStyle = '#160B3D'; x.fillRect(a, piso - f, b, f + 2); x.fillStyle = '#FFC46B'; for (let j = 0; j < 4; j++) if (azar(i * 9 + j) > .5) x.fillRect(a + 6 + (j % 2) * 12, piso - f + 7 + (j >> 1) * 11, 4, 5); a += b + 3; }
      g = x.createLinearGradient(0, piso, 0, h); g.addColorStop(0, '#2B1559'); g.addColorStop(1, '#0B0726'); x.fillStyle = g; x.fillRect(0, piso, w, h - piso);
      g = x.createRadialGradient(w / 2, piso, 0, w / 2, piso, D * .6); g.addColorStop(0, 'rgba(255,200,110,.6)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.save(); x.translate(0, piso); x.scale(1, .38); x.translate(0, -piso); x.fillRect(0, piso, w, h * 2); x.restore();
      // cuerpo de chapa y techo a dos aguas
      x.beginPath(); x.moveTo(X, piso); x.lineTo(X, T); x.lineTo(w / 2, cima); x.lineTo(X + D, T); x.lineTo(X + D, piso); x.closePath(); g = x.createLinearGradient(X, 0, X + D, 0); g.addColorStop(0, '#2A14A0'); g.addColorStop(.5, '#4420E0'); g.addColorStop(1, '#2A14A0'); x.fillStyle = g; x.fill();
      x.save(); x.clip(); x.fillStyle = 'rgba(10,4,50,.28)'; for (let a = X; a < X + D; a += D / 34) x.fillRect(a, cima, D / 90, piso - cima); x.restore();
      x.strokeStyle = '#150A45'; x.lineWidth = D * .03; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X - D * .04, T + D * .012); x.lineTo(w / 2, cima); x.lineTo(X + D * 1.04, T + D * .012); x.stroke();
      // ventanas
      [[.075, .13], [.795, .13]].forEach(([a, b]) => { const vx = X + D * a, vy = T + D * .15, vw = D * b, vh = D * .16; x.fillStyle = '#150A45'; x.fillRect(vx - 4, vy - 4, vw + 8, vh + 8); g = x.createLinearGradient(0, vy, 0, vy + vh); g.addColorStop(0, '#FFE3A0'); g.addColorStop(1, '#FF9D3C'); x.fillStyle = g; x.fillRect(vx, vy, vw, vh); x.fillStyle = '#150A45'; x.fillRect(vx + vw / 2 - 1.5, vy, 3, vh); x.fillRect(vx, vy + vh / 2 - 1.5, vw, 3); x.fillStyle = 'rgba(60,20,20,.75)'; redondo(x, vx + vw * .12, vy + vh * .62, vw * .3, vh * .38, 2); x.fill(); redondo(x, vx + vw * .58, vy + vh * .7, vw * .3, vh * .3, 2); x.fill(); });
      // cartel
      hexagono(x, w / 2, T + D * .02, D * .088); x.fillStyle = '#FFD400'; x.shadowColor = '#FFD400'; x.shadowBlur = 24 * k; x.fill(); x.shadowBlur = 0; x.fillStyle = '#17132E'; x.beginPath(); [[.012, -.055], [-.04, .012], [-.003, .012], [-.014, .058], [.04, -.012], [.004, -.012]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](w / 2 + a * D, T + D * .02 + b * D)); x.fill();
      // portón: adentro está todo dorado
      const P = { x: w / 2 - D * .19, y: piso - D * .315, w: D * .38, h: D * .315 };
      x.fillStyle = '#150A45'; x.fillRect(P.x - 6, P.y - 6, P.w + 12, P.h + 6); g = x.createRadialGradient(w / 2, piso - P.h * .4, 0, w / 2, piso - P.h * .4, P.w * .75); g.addColorStop(0, '#FFF8E2'); g.addColorStop(.5, '#FFD27A'); g.addColorStop(1, '#F08A34'); x.fillStyle = g; x.fillRect(P.x, P.y, P.w, P.h);
      x.fillStyle = '#fff'; x.font = `800 ${D * .05}px Archivo, sans-serif`; x.textAlign = 'center'; x.fillText('HIVETRONIC', w / 2, P.y - D * .035);
      const focos = []; for (let i = 0; i <= 12; i++) { const u = i / 12; focos.push([X + D * 1.06 * u - D * .03, T - (T - cima) * (1 - Math.abs(u * 2 - 1)) + D * .035]); }
      if (navidad) { const ax = X + D * (cel ? 1.0 : 1.14), aw = D * .13, ay = piso + h * .02; x.fillStyle = '#4A2A14'; x.fillRect(ax - 3, ay - 12, 6, 12); for (let i = 0; i < 4; i++) { const a = aw * (1 - i * .22), b = ay - 10 - i * aw * .42; x.fillStyle = ['#0B3B33', '#0E4A3D', '#115A48', '#146A53'][i]; x.beginPath(); x.moveTo(ax - a / 2, b); x.lineTo(ax, b - aw * .7); x.lineTo(ax + a / 2, b); x.fill(); for (let j = 0; j < 4; j++) focos.push([ax - a * .38 + a * .25 * j, b - 3 - (j % 2) * 5]); } }
      return { c, P, piso, focos, D, X, T };
    }
    // ---------- Adentro: la sala de los regalos ----------
    function adentro(w, h, k) {
      const [c, x] = lienzo(w * k, h * k); x.scale(k, k); const cel = w < 640, F = h * (cel ? .6 : .66);
      let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#120736'); g.addColorStop(.6, '#3A1470'); g.addColorStop(1, '#1A0B45'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,255,255,.035)'; x.lineWidth = 1; for (let j = 0, r = 26; j * r * 1.5 < F + r; j++) for (let i = -1; i * r * 1.732 < w + r; i++) { hexagono(x, i * r * 1.732 + (j % 2) * r * .866, j * r * 1.5, r); x.stroke(); }
      g = x.createRadialGradient(w / 2, F * .8, 0, w / 2, F * .8, Math.max(w * .55, h * .55)); g.addColorStop(0, 'rgba(255,170,80,.55)'); g.addColorStop(.5, 'rgba(230,80,140,.2)'); g.addColorStop(1, 'rgba(20,5,60,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      g = x.createLinearGradient(0, F, 0, h); g.addColorStop(0, '#7A3560'); g.addColorStop(.35, '#4A1F63'); g.addColorStop(1, '#1B0C40'); x.fillStyle = g; x.fillRect(0, F, w, h - F); x.fillStyle = 'rgba(255,210,150,.25)'; x.fillRect(0, F, w, 1.5);
      x.save(); x.translate(w / 2, F + (h - F) * .45); x.scale(1, .3); g = x.createRadialGradient(0, 0, 0, 0, 0, w * .5); g.addColorStop(0, 'rgba(255,205,130,.5)'); g.addColorStop(1, 'rgba(255,205,130,0)'); x.fillStyle = g; x.fillRect(-w, -w, w * 2, w * 2); x.restore();
      return c;
    }
    function regalo(x, cx, y, w, h, c1, c2, cinta) { x.fillStyle = c2; redondo(x, cx - w / 2, y, w, h, 5); x.fill(); x.fillStyle = c1; redondo(x, cx - w / 2 - 3, y, w + 6, Math.min(h * .3, 15), 4); x.fill(); x.fillStyle = cinta; x.fillRect(cx - w * .05, y, w * .1, h); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(cx - w / 2 - 2, y, w + 4, 1.5); }

    function montar(caja, { pagina } = {}) {
      const S = window.Store;
      const lista = ITEMS.map((i) => Object.assign({ p: S.producto(i.id) }, i)).filter((i) => i.p && S.disponible(i.p));
      if (lista.length < 2 || !document.createElement('canvas').getContext) return null;
      const navidad = esNavidad(), reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches, H = pagina ? 'h1' : 'h2';
      const sec = document.createElement('section');
      sec.className = 'nv-in' + (pagina ? ' nv-in-pag' : ''); sec.setAttribute('aria-labelledby', 'nv-in-t');
      sec.innerHTML = `<div class="nv-in-escena"><canvas aria-hidden="true"></canvas>
          <div class="nv-in-tit"><${H} id="nv-in-t">${navidad ? 'Esta Navidad, recién salidos de la caja' : 'Recién salidos de la caja'}</${H}></div>
          <button type="button" class="nv-in-otra" hidden>${reducir ? '' : 'Ver de nuevo'}</button></div>
        <div class="nv-in-pie"><div class="nv-in-botones" role="group" aria-label="Ingresos">${lista.map((i, k) => `<button type="button" data-k="${k}" aria-pressed="false" aria-label="${esc(i.p.nombre)}"><img src="${U}${i.img || 'r-' + i.id}.webp" alt="" loading="lazy"></button>`).join('')}</div>
        <div class="nv-in-ficha" aria-live="polite"></div></div>`;
      caja(sec);
      const cv = sec.querySelector('canvas'), x = cv.getContext('2d'), ficha = sec.querySelector('.nv-in-ficha'), otra = sec.querySelector('.nv-in-otra'), bot = [...sec.querySelectorAll('[data-k]')];
      let w = 0, h = 0, dpr = 1, ext = null, int = null, G = null, raf = 0, ver = false, listo = false, t = reducir ? FIN : 0, antes = 0, elegido = -1, color = 0, reloj = 0, chispas = [], cola = [], tilt = [0, 0], muerto = false;
      const cel = () => w < 640;

      const textoFicha = () => {
        const i = lista[elegido];
        if (!i) { ficha.innerHTML = `<p class="nv-in-ayuda"><strong>${lista.length} ingresos nuevos.</strong> Tocá uno para verlo de cerca.</p><button type="button" class="nv-in-comp" data-a="compartir">Compartir</button>`; return; }
        const url = '#/p/' + encodeURIComponent(i.id), cons = S.aConsultar(i.p);
        ficha.innerHTML = `<div class="nv-in-datos"><a href="${url}">${esc(i.p.nombre)}</a><p>${esc(i.frase)}</p></div>
          <div class="nv-in-compra"><strong>${cons ? 'A consultar' : esc(window.U.plata(i.p.precio))}</strong>${cons ? `<a class="boton" href="${url}">Ver</a>` : `<button type="button" class="boton" data-accion="agregar-rapido" data-id="${esc(i.id)}">Agregar</button>`}</div>${i.id === 'inpods-12' ? `<div class="nv-in-col" role="group" aria-label="Ver colores">${COL.map(([n, c], j) => `<button type="button" data-c="${j}" aria-pressed="${j === color}" aria-label="${n}" style="--c:${c}"></button>`).join('')}</div>` : ''}`;
      };
      const elegir = (k) => { elegido = k === elegido ? -1 : k; if (t < FIN) { t = FIN; cola = []; } bot.forEach((b, j) => b.setAttribute('aria-pressed', j === elegido)); reloj = 0; textoFicha(); if (elegido >= 0 && !reducir) estallar(w / 2, h * .5, 26); seguir(); };

      function medir() {
        const nw = sec.querySelector('.nv-in-escena').clientWidth, nh = cv.clientHeight; if (!nw || !nh || (nw === w && nh === h)) return;
        w = nw; h = nh; dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        ext = afuera(w, h, cel() ? 2.4 : 1.6, navidad); int = adentro(w, h, dpr);
        lista.forEach((i) => { const L = cel() ? i.m : i.c; i.X = L[0] * w; i.Y = L[1] * h; i.A = L[2] * h; i.x = i.x == null ? i.X : i.x; i.y = i.Y; i.s = 1; i.x = i.X; i.o = 1; });
        // camino de la estela, afuera y adentro
        const P = ext.P, e = ext; G = { fuera: [[-.15 * w, h * .3], [w * .16, h * .52], [w * .5, e.piso + h * .07], [e.X + e.D * 1.0, e.T + e.D * .16], [w * .62, e.T - e.D * .2], [w * .36, e.T + e.D * .12], [P.x + P.w * .5, P.y + P.h * .45]],
          dentro: [[-.1 * w, h * .82]].concat(lista.map((i) => [i.X, i.Y - i.A * .45])).concat([[w * .72, h * .3], [w * .5, arbol().y0]]) };
      }
      const arbol = () => cel() ? { x: w / 2, y0: h * .235, y1: h * .67, r: w * .4 } : { x: w / 2, y0: h * .09, y1: h * .76, r: h * .4 };
      function estallar(a, b, n, c) { for (let i = 0; i < n; i++) { const g = Math.random() * 6.28, v = 40 + Math.random() * 190; chispas.push([a, b, Math.cos(g) * v, Math.sin(g) * v - 40, .5 + Math.random() * .7, 0, 2 + Math.random() * 5, c || 0]); } }
      const punto = (a, b, r, o = 1, c = 0) => { x.globalAlpha = lim(o); x.drawImage(B[c], a - r, b - r, r * 2, r * 2); };
      const B = ['#FFB84D', '#FF4D8D', '#7B8CFF', '#5CFFB0', '#FFFFFF'].map(brillo);

      function estela(p, dt, fuerza) { // p: punta de la estela
        cola.unshift(p); if (cola.length > 30) cola.pop();
        x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
        for (let i = 0; i < cola.length - 1; i++) { const f = 1 - i / cola.length; [[13, .1, '#FF8A3D'], [6, .25, '#FFC46B'], [2.4, .9, '#FFF6E0']].forEach(([g, o, c]) => { x.globalAlpha = o * f; x.strokeStyle = c; x.lineWidth = g * f * fuerza; x.beginPath(); x.moveTo(...cola[i]); x.lineTo(...cola[i + 1]); x.stroke(); }); }
        punto(p[0], p[1], 34 * fuerza); punto(p[0], p[1], 12 * fuerza, 1, 4);
        for (let i = 0; i < 4; i++) if (Math.random() < dt * 60) chispas.push([p[0], p[1], (Math.random() - .5) * 60, (Math.random() - .3) * 60, .5 + Math.random() * .8, 0, 1.5 + Math.random() * 4, 0]);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      }
      function dibujarChispas(dt) { x.globalCompositeOperation = 'lighter'; chispas = chispas.filter((c) => (c[5] += dt) < c[4]); if (chispas.length > 260) chispas.splice(0, chispas.length - 260); chispas.forEach((c) => { c[0] += c[2] * dt; c[1] += c[3] * dt; c[3] += 90 * dt; c[2] *= .985; punto(c[0], c[1], c[6] * 1.5, (1 - c[5] / c[4]) * .95, c[7]); }); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }

      function escenaAfuera(dt) {
        const u = lim(t / 2.75), z = 1 + Math.pow(suave((t - 1.35) / 1.6), 2.2) * 6, P = ext.P, fx = P.x + P.w / 2, fy = P.y + P.h * .55, a = suave((t - .6) / 1.6);
        x.save(); x.translate(w / 2, h * .5); x.scale(z, z); const my = h / 2 / z; x.translate(-lim(w / 2 + (fx - w / 2) * a, w / 2 / z, w - w / 2 / z), -lim(h * .5 + (fy - h * .5) * a, my, h - my)); x.drawImage(ext.c, 0, 0, w, h);
        // fuegos artificiales de las doce
        if (navidad) { x.globalCompositeOperation = 'lighter'; [[.2, .14, .25, 1], [.8, .2, .9, 2], [.52, .08, 1.45, 3]].forEach(([a, b, t0, c]) => { const q = (t - t0) / 1.3; if (q > 0 && q < 1) for (let i = 0; i < 26; i++) { const g = i / 26 * 6.283, r = (1 - Math.pow(1 - q, 3)) * w * (cel() ? .17 : .07) * (i % 2 ? 1 : .66); punto(a * w + Math.cos(g) * r, b * h + Math.sin(g) * r + q * q * 18, 5, (1 - q) * 1.1, c); } }); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
        // portón que se levanta
        const s = suave((t - 1.1) / 1), ph = P.h * (1 - s); if (ph > 1) { x.fillStyle = '#5B3BF0'; x.fillRect(P.x, P.y, P.w, ph); x.fillStyle = 'rgba(15,5,60,.45)'; for (let i = P.y + ph - 6; i > P.y; i -= 8) x.fillRect(P.x, i, P.w, 2.2); }
        x.globalCompositeOperation = 'lighter'; ext.focos.forEach((f, i) => punto(f[0], f[1], 8, .55 + .45 * Math.sin(t * 5 + i * 1.9), [0, 1, 2, 3][i % 4])); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        estela(camino(G.fuera, suave(u * .92 + .04) * .999), dt, 1 / Math.sqrt(z)); dibujarChispas(dt); x.restore();
      }
      function fondoLuces() {
        const A = arbol(); x.globalCompositeOperation = 'lighter';
        const q = reducir ? 1 : suave((t - 3.4) / 2.6), N = cel() ? 130 : 190, dim = elegido >= 0 ? .35 : 1;
        // cinta dorada en espiral que arma el arbolito
        if (navidad) { x.lineWidth = 1.6; x.strokeStyle = '#FFC46B'; let pa = null; for (let i = 0; i <= 260 * q; i++) { const u = i / 260, g = u * 43.98 + t * .35, r = A.r * (1 - u * .96), p = [A.x + Math.cos(g) * r, A.y1 - (A.y1 - A.y0) * u + Math.sin(g) * r * .16]; if (pa) { x.globalAlpha = (Math.sin(g) > 0 ? .5 : .16) * dim; x.beginPath(); x.moveTo(...pa); x.lineTo(...p); x.stroke(); } pa = p; } }
        for (let i = 0; i < N * q; i++) {
          const u = i / N, tw = .45 + .55 * Math.sin(t * 2.2 + i * 2.4); let a, b, o = 1;
          if (navidad) { const g = u * 6.283 * 7 + t * .35, r = A.r * (1 - u * .96); a = A.x + Math.cos(g) * r; b = A.y1 - (A.y1 - A.y0) * u + Math.sin(g) * r * .16; o = Math.sin(g) > 0 ? 1 : .35; }
          else { const l = u * 6, s = Math.floor(l), f = l - s, R = A.r * 1.05, p = (j) => [Math.cos(j * 1.0472 - 1.5708) * R, Math.sin(j * 1.0472 - 1.5708) * R], m = p(s), n = p(s + 1); a = A.x + m[0] + (n[0] - m[0]) * f; b = (A.y0 + A.y1) / 2 + m[1] + (n[1] - m[1]) * f; }
          punto(a, b, (cel() ? 8 : 10) + azar(i) * 7, o * (.35 + .65 * tw) * dim, [0, 0, 1, 0, 2, 3][i % 6]);
        }
        if (navidad && q > .97) { const r = 22 + Math.sin(t * 3) * 3; punto(A.x, A.y0 - 4, r * 1.5, .8 * dim); x.globalAlpha = dim; x.fillStyle = '#FFE680'; x.beginPath(); for (let i = 0; i < 10; i++) { const g = i * .6283 - 1.5708, R = i % 2 ? 4.5 : 11; x[i ? 'lineTo' : 'moveTo'](A.x + Math.cos(g) * R, A.y0 - 4 + Math.sin(g) * R); } x.fill(); }
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      }
      const TONOS = [['#5B3BF0', '#3B12D9', '#FFD400'], ['#FF5C78', '#E11D48', '#FFF'], ['#FFE04D', '#F2B900', '#3B12D9'], ['#5B3BF0', '#3B12D9', '#FF8FB3'], ['#FF5C78', '#E11D48', '#FFD400']];

      // Efecto propio de cada producto cuando está elegido
      function efecto(i, cx, cy, W, A) {
        const r = reloj, L = (a, b) => [cx + a * W, cy + b * A]; x.globalCompositeOperation = 'lighter';
        if (i.id === 'proyector-astronauta') { const o = lim(r * 1.4); for (let k = 0; k < 80; k++) { const g = azar(k) * 6.28 + r * .12, d = Math.pow(azar(k + 90), .6) * Math.max(w, h) * .55; punto(cx + Math.cos(g) * d, h * .36 + Math.sin(g) * d * .62, 2 + azar(k + 40) * 5, o * (.4 + .6 * Math.sin(r * 2 + k)), [4, 2, 1, 3][k % 4]); } [[1, .1], [2, -.12]].forEach(([c, d], k) => punto(cx + Math.cos(r * .4 + k * 3) * w * .22, h * .3 + d * h, Math.min(w, h) * .42, .34 * o, c)); punto(...L(-.2, -.33), 46, .9 * o, 4); const n = (r * .9) % 1; punto(...L(-.12, .2), 20 + n * 60, (1 - n) * .5, 1); }
        else if (i.id === 'drone-e88-pro-max') [[-.335, -.18, 0], [-.285, -.18, 1], [-.232, -.18, 2], [-.183, -.185, 0], [-.07, -.31, 0], [-.02, -.275, 2], [.155, -.02, 1], [.19, .015, 0], [.228, .05, 2], [.27, -.2, 1], [.35, -.21, 2], [.43, -.22, 0]].forEach(([a, b, c], k) => punto(...L(a, b), W * .05, .35 + .65 * Math.max(0, Math.sin(r * 6 - k * .7)), [3, 2, 1][c]));
        else if (i.id === 'time-au-17017') { const s = Math.sin(r * 4); punto(...L(-.12, -.135), W * .13, Math.max(0, s), 1); punto(...L(.2, .42), W * .13, Math.max(0, -s), 2); punto(...L(-.1, .05), W * .16, .3 + .15 * s, 4); }
        else if (i.id === 'jk-610') for (let k = 0; k < 3; k++) { const n = ((r * .7 + k / 3) % 1); x.strokeStyle = '#9FB4FF'; x.lineWidth = 2; [-.28, .28].forEach((s) => { x.globalAlpha = (1 - n) * .7; x.beginPath(); x.arc(cx + s * W, cy - A * .36, W * (.12 + n * .3), s < 0 ? 2.2 : -1, s < 0 ? 4.1 : .9); x.stroke(); }); }
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      }
      function producto(i, k, dt) {
        const nace = reducir ? 1 : (t - i.t) / .62; i.s = i.s || 1;
        const sol = elegido === k, otro = elegido >= 0 && !sol, A0 = i.A, im = i.id === 'inpods-12' ? (i.cols && i.cols[color]) || i.im : i.im; if (!im) return;
        const maxA = h * (cel() ? .5 : .72), maxW = w * (cel() ? .82 : .5), pr = im.width / im.height, Ag = Math.min(maxA, maxW / pr);
        const d = sol ? { x: w / 2, y: h * .5 + Ag / 2 + h * .03, A: Ag, o: 1 } : { x: i.X, y: i.Y, A: A0, o: otro ? .1 : 1 }, v = reducir ? 1 : 1 - Math.exp(-dt * 7);
        i.x += (d.x - i.x) * v; i.y += (d.y - i.y) * v; i.Ac = i.Ac == null ? d.A : i.Ac + (d.A - i.Ac) * v; i.o += (d.o - i.o) * v;
        const flota = reducir ? 0 : Math.sin(t * 1.5 + k * 1.3) * (i.vuela || sol ? 6 : 2.2), prof = (.3 + k % 3 * .25) * 9;
        const cx = i.x + tilt[0] * prof, W = i.Ac * pr, by = i.y + flota + tilt[1] * prof * .5;
        // tarima de regalo
        if (!i.vuela) { const rw = Math.max(A0 * pr * .95, w * (cel() ? .2 : .09)), rh = h * (cel() ? .052 : .085); x.globalAlpha = otro || sol ? .25 : 1; regalo(x, i.X, i.Y - 2, rw, rh, ...TONOS[k]); x.globalAlpha = 1; }
        // la caja de verdad, de la que sale
        if (nace < 1.2 && i.caja) { const q = lim(nace), ca = i.vuela ? A0 * 1.15 : Math.min(A0 * 1.02, w * (cel() ? .44 : .3) * i.caja.height / i.caja.width), cw = ca * i.caja.width / i.caja.height, te = t > i.t - .35 && q <= 0 ? Math.sin(t * 60) * 2.5 : 0; x.save(); x.globalAlpha = (1 - suave(q * 1.3)) * lim((t - 2.95) * 4); x.translate(i.X + te, i.Y - ca / 2 + q * 18); x.rotate(q * (k % 2 ? .5 : -.5)); x.scale(1 + q * .25, 1 + q * .25); x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = 18; x.drawImage(i.caja, -cw / 2, -ca / 2, cw, ca); x.restore(); }
        if (nace <= 0) return;
        if (!i.salio && !reducir) { i.salio = true; estallar(i.X, i.Y - A0 * .4, 34, k % 4); }
        const s = reducir ? 1 : rebote(nace), hh = i.Ac * s, ww = W * s, cy = by - i.Ac / 2 - (1 - lim(nace)) * -30;
        if (sol) efecto(i, cx, cy, ww, hh);
        x.save(); x.globalAlpha = i.o * lim(nace * 3); if (!i.vuela && !sol) { x.save(); x.globalAlpha *= .35; x.fillStyle = '#0A0424'; x.beginPath(); x.ellipse(i.X, i.Y, ww * .4, 5, 0, 0, 7); x.fill(); x.restore(); }
        x.translate(cx, cy); if (i.vuela && !reducir) x.rotate(Math.sin(t * 1.1) * .035 + tilt[0] * .05); x.drawImage(im, -ww / 2, -hh / 2, ww, hh); x.restore(); x.globalAlpha = 1;
        if (sol && i.id !== 'proyector-astronauta') efecto(i, cx, cy, ww, hh);
      }
      function escenaAdentro(dt) {
        x.drawImage(int, 0, 0, w, h); fondoLuces(); if (elegido >= 0) { x.fillStyle = 'rgba(10,4,36,.45)'; x.fillRect(0, 0, w, h); }
        lista.forEach((i, k) => k !== elegido && producto(i, k, dt)); if (elegido >= 0) producto(lista[elegido], elegido, dt);
        if (t < FIN) estela(camino(G.dentro, (t - 2.95) / (FIN - 3.05)), dt, 1);
        else if (!reducir && elegido < 0) { const A = arbol(), g = t * 1.3, u = (Math.sin(t * .35) + 1) / 2; estela([A.x + Math.cos(g) * A.r * (1.25 - u * .7), A.y1 - (A.y1 - A.y0) * u + Math.sin(g) * A.r * .22], dt, .45); }
        dibujarChispas(dt); const f = 1 - suave((t - 2.95) / .55); if (f > 0 && !reducir) { x.fillStyle = `rgba(255,244,214,${f})`; x.fillRect(0, 0, w, h); }
      }
      function cuadro(ahora) {
        raf = 0; if (muerto) return; if (!sec.isConnected) return fin();
        const dt = Math.min(.05, (ahora - (antes || ahora)) / 1000); antes = ahora; if (!reducir) t += dt; reloj += reducir ? 1 : dt; medir(); if (!ext) return;
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
        if (t < 2.95) escenaAfuera(dt); else { if (t - dt < 2.95) cola = []; escenaAdentro(dt); }
        const termino = t >= FIN; if (termino !== !otra.hidden && !reducir) otra.hidden = !termino; sec.classList.toggle('nv-in-lista', termino);
        if (ver && !reducir) raf = requestAnimationFrame(cuadro);
      }
      const seguir = () => { if (!raf && listo && !muerto) { antes = 0; raf = requestAnimationFrame(cuadro); } };

      sec.addEventListener('click', async (e) => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.k) elegir(Number(b.dataset.k));
        else if (b.dataset.c) { color = Number(b.dataset.c); sec.querySelectorAll('[data-c]').forEach((q) => q.setAttribute('aria-pressed', q === b)); if (!reducir) estallar(w / 2, h * .5, 16, 4); seguir(); }
        else if (b === otra) { t = 0; elegido = -1; chispas = []; cola = []; lista.forEach((i) => { i.salio = false; i.o = 1; i.x = i.X; i.y = i.Y; i.Ac = null; }); bot.forEach((q) => q.setAttribute('aria-pressed', 'false')); textoFicha(); otra.hidden = true; seguir(); }
        else if (b.dataset.a === 'compartir') { const url = `${location.origin}${location.pathname}#/ingresos`, text = 'Mirá lo que acaba de llegar a Hivetronic:'; try { if (navigator.share) { await navigator.share({ title: 'Ingresos de Hivetronic', text, url }); return; } } catch (er) { if (er && er.name === 'AbortError') return; } window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`, '_blank', 'noopener'); }
      });
      cv.addEventListener('click', (e) => { if (t < 2.95) return; if (elegido >= 0) return elegir(elegido); const r = cv.getBoundingClientRect(), a = e.clientX - r.left, b = e.clientY - r.top; let m = -1, dm = 1e9; lista.forEach((i, k) => { const d = Math.hypot(a - i.X, b - (i.Y - i.A / 2)); if (d < dm) { dm = d; m = k; } }); if (dm < Math.min(w, h) * .3) elegir(m); });
      const mover = (e) => { const r = cv.getBoundingClientRect(); tilt = [lim((e.clientX - r.left) / r.width * 2 - 1, -1, 1), lim((e.clientY - r.top) / r.height * 2 - 1, -1, 1)]; }; if (!reducir) cv.addEventListener('pointermove', mover);
      const alCambiar = () => { if (reducir || !raf) seguir(); }; window.addEventListener('resize', alCambiar);
      let pidio = false;
      const cargar = () => { if (pidio) return; pidio = true; Promise.all(lista.map(async (i) => { [i.im, i.caja] = await Promise.all([foto(i.img || 'r-' + i.id), reducir ? null : foto('c-' + i.id)]); if (i.id === 'inpods-12') i.cols = await Promise.all(COL.map(([n]) => foto('r-inpods-12-' + n))); }).concat(document.fonts ? document.fonts.load('800 20px Archivo').catch(() => 0) : 0)).then(() => { listo = true; if (ver || reducir) seguir(); }); };
      const cerca = new IntersectionObserver((e) => { if (e.some((q) => q.isIntersecting)) { cargar(); cerca.disconnect(); } }, { rootMargin: '500px' }); cerca.observe(cv);
      const io = new IntersectionObserver((e) => { ver = e[e.length - 1].isIntersecting; if (ver) seguir(); }, { threshold: .25 }); io.observe(cv);
      function fin() { if (muerto) return; muerto = true; if (raf) cancelAnimationFrame(raf); cerca.disconnect(); io.disconnect(); window.removeEventListener('resize', alCambiar); }
      textoFicha(); return fin;
    }

    let vivo = null; const parar = () => { if (vivo) { try { vivo(); } catch (e) { /* nada */ } vivo = null; } };
    window.Novedades = window.Novedades || {}; window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.ingresos = {
      vista(d) {
        if (d && (d.partes || [])[0] === 'ingresos') return;
        parar();
        try { const a = d && d.vista && !(d.partes || [])[0] && (d.vista.querySelector('.cartel-led') || d.vista.querySelector('.hero-max')); if (a && !d.vista.querySelector('.nv-in')) vivo = montar((s) => a.after(s)); } catch (err) { console.warn('Ingresos:', err); }
      },
      pantalla(vista) {
        parar(); document.title = `Recién salidos de la caja | ${window.Store.config.tienda.nombre}`; vista.innerHTML = '';
        vivo = montar((s) => vista.appendChild(s), { pagina: true });
        if (!vivo) vista.innerHTML = '<section class="sin-resultados"><h1>Por ahora no hay ingresos nuevos</h1><p><a href="#/todo">Ver todos los productos</a></p></section>';
        else vista.insertAdjacentHTML('beforeend', '<p class="nv-in-mas"><a class="boton boton-compra" href="#/">Ver toda la tienda</a></p>');
      }
    };
  } catch (err) { console.warn('Ingresos:', err); }
})();
