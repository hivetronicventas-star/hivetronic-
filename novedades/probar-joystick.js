/* novedades/probar-joystick.js — 2026-12-26 — "Probá tu joystick" (#/joystick; el acceso en las fichas lo pone con-que-anda.js).
   Idea tomada de 8BitDo (8bitdo.com, Ultimate Software: ajustes de palancas, gatillos y vibración).
   Gamepad API del navegador, sin mandar nada: botones, palancas (redondez y centro contra la zona muerta),
   gatillos y vibración. Sin distribución estándar, muestra botones y ejes por número. */
(function () {
'use strict';
try {
  const S = window.Store, U = window.U, esc = U.esc;
  const reducir = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const hayApi = () => { try { return typeof navigator.getGamepads === 'function'; } catch (e) { return false; } };
  const fmt = (x) => (Math.round(x * 10) / 10).toLocaleString('es-AR');
  const NOMBRES = ['A (✕)', 'B (○)', 'X (□)', 'Y (△)', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', 'Cruceta ↑', 'Cruceta ↓', 'Cruceta ←', 'Cruceta →', 'Botón central', 'Panel táctil'];
  const DIR = 36; // direcciones que se miden en cada palanca

  // ---------- Dibujo del joystick (propio, genérico) ----------
  const b = (i, forma, txt, tx, ty) => `<g class="nv-pj-b" data-b="${i}">${forma}${txt ? `<text x="${tx}" y="${ty}">${txt}</text>` : ''}</g>`;
  const R = (x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const gatillo = (i, x, t) => `<g class="nv-pj-b nv-pj-gat-b" data-b="${i}">${R(x, 10, 70, 15, 7)}<rect class="nv-pj-llena" x="${x}" y="10" width="0" height="15" rx="7"/><text x="${x + 35}" y="21.5">${t}</text></g>`;
  const palanca = (i, x, y, k) => `<g class="nv-pj-b nv-pj-pal" data-b="${i}">${C(x, y, 23)}<g class="nv-pj-perilla" data-pal="${k}">${C(x, y, 14)}<text x="${x}" y="${y + 4}">${k ? 'R3' : 'L3'}</text></g></g>`;
  const MANDO = `<svg class="nv-pj-mando" viewBox="0 0 360 228" role="img" aria-label="Dibujo del joystick: cada botón se prende al apretarlo">
${gatillo(6, 60, 'L2')}${gatillo(7, 230, 'R2')}${b(4, R(66, 31, 66, 13, 6), 'L1', 99, 41)}${b(5, R(228, 31, 66, 13, 6), 'R1', 261, 41)}
<path class="nv-pj-cuerpo" d="M96 50C140 40 220 40 264 50C312 60 338 100 347 150C355 196 338 222 312 218C290 214 280 194 266 176C254 162 240 158 222 158H138C120 158 106 162 94 176C80 194 70 214 48 218C22 222 5 196 13 150C22 100 48 60 96 50Z"/>
${b(17, R(150, 56, 60, 18, 6))}${b(12, R(91, 77, 18, 20, 4), '▲', 100, 91)}${b(13, R(91, 111, 18, 20, 4), '▼', 100, 125)}${b(14, R(71, 95, 20, 18, 4), '◀', 81, 108)}${b(15, R(109, 95, 20, 18, 4), '▶', 119, 108)}
<rect class="nv-pj-fijo" x="91" y="95" width="18" height="18"/>
${b(3, C(260, 82, 11), 'Y', 260, 86)}${b(0, C(260, 126, 11), 'A', 260, 130)}${b(2, C(238, 104, 11), 'X', 238, 108)}${b(1, C(282, 104, 11), 'B', 282, 108)}
${b(8, R(140, 82, 22, 10, 5))}${b(9, R(198, 82, 22, 10, 5))}${b(16, C(180, 106, 9))}${palanca(10, 138, 132, 0)}${palanca(11, 222, 132, 1)}
</svg>`;

  // ---------- Estado ----------
  let st = null, raf = 0, sondeo = 0;
  const vacio = () => new Array(DIR).fill(0);
  const nuevo = (raiz, dz) => ({ raiz, dz, vistos: new Set(), trazo: [vacio(), vacio()], centro: null, max: [0, 0], vib: '', clave: '', n: 0, nombre: '', g: null, demo: 0, midiendo: null, ultimo: [[0, 0], [0, 0]], prev: [] });
  const $ = (sel) => st.raiz.querySelector(sel);
  const corto = (i) => (st.std && NOMBRES[i]) || 'Botón ' + (i + 1);
  const limpiarId = (id) => String(id || '').replace(/\([^)]*\)/g, ' ').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').replace(/\s+/g, ' ').trim().slice(0, 48) || 'Joystick';

  function leerPad() {
    if (st.demo) {
      const t = performance.now() - st.demo;
      if (t < 9000) return demoPad(t);
      reiniciar();
    }
    let pads = [];
    try { pads = Array.from(navigator.getGamepads() || []).filter((g) => g && g.connected !== false); } catch (e) { /* sin acceso */ }
    // Sigue con el mismo; si se desconecta, toma el último que se tocó
    const g = pads.find((x) => x.index === st.elegido) || pads.sort((x, y) => (y.timestamp || 0) - (x.timestamp || 0))[0] || null;
    if (g) st.elegido = g.index;
    return g;
  }
  // Demostración: palancas que giran, botones en fila y gatillos que suben y bajan
  function demoPad(t) {
    const s = t / 1000, a = s * Math.PI * 2 / 1.8, gira = s < 5, k = Math.floor(s / 0.45) % 17;
    const buttons = Array.from({ length: 17 }, (_, i) => {
      const v = i === 6 ? (1 - Math.cos(s * 2.6)) / 2 : i === 7 ? (1 - Math.cos(s * 2)) / 2 : i === k ? 1 : 0;
      return { pressed: v > 0.5, value: v };
    });
    return { id: 'Demostración', index: -1, mapping: 'standard', demo: true, buttons, axes: gira ? [Math.cos(a) * 0.98, Math.sin(a) * 0.96, Math.cos(-a * 1.15) * 0.93, Math.sin(-a * 1.15) * 0.99] : [0.03, -0.02, -0.01, 0.01] };
  }
  // Borra todo lo medido (al empezar de nuevo, al terminar la demo o si se conecta otro joystick)
  function reiniciar() {
    Object.assign(st, nuevo(st.raiz, st.dz));
    st.raiz.querySelectorAll('.nv-pj-ok, .nv-pj-on').forEach((el) => el.classList.remove('nv-pj-ok', 'nv-pj-on'));
    st.raiz.querySelectorAll('[data-vibro]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    const c = $('[data-nv-pj-centro]');
    c.disabled = false; c.textContent = 'Medir el centro';
    [0, 1].forEach((k) => { textoPalanca(k); dibujarPalanca(k); });
    textoCentro();
  }

  // ---------- Loop ----------
  function arrancar() { if (!raf) raf = requestAnimationFrame(cuadro); }
  function parar() { cancelAnimationFrame(raf); raf = 0; clearInterval(sondeo); sondeo = 0; }
  function cuadro() {
    raf = 0;
    if (!st || !st.raiz.isConnected) return parar();
    let g = null;
    try { g = leerPad(); pintar(g); } catch (err) { console.warn('Probá tu joystick:', err); }
    if (g) { clearInterval(sondeo); sondeo = 0; raf = requestAnimationFrame(cuadro); } else esperar();
  }
  function esperar() {
    if (sondeo) return;
    sondeo = setInterval(() => {
      if (!st || !st.raiz.isConnected) return parar();
      try { if (leerPad()) arrancar(); } catch (e) {}
    }, 400);
  }

  // Cuando cambia lo conectado (nada, otro joystick, la demo)
  function configurar(g) {
    const clave = g ? (g.demo ? 'demo' : g.index + '|' + g.id + '|' + g.mapping) : 'nada';
    if (clave === st.clave) return;
    if (g && !g.demo) {
      const id = g.id + '|' + g.mapping;
      if (st.padId && st.padId !== id) reiniciar();
      st.padId = id;
    }
    const antes = st.clave, raiz = st.raiz;
    Object.assign(st, { clave, g, prev: [] });
    raiz.dataset.modo = !g ? 'nada' : g.demo ? 'demo' : 'pad';
    if (g) {
      st.std = g.mapping === 'standard';
      st.n = Math.min(g.buttons.length, st.std ? 18 : 32);
      if (!g.demo) { st.nombre = limpiarId(g.id); $('.nv-pj-como').open = false; }
    }
    raiz.classList.toggle('nv-pj-generico', !!(g && !st.std));
    raiz.querySelectorAll('.nv-pj-mando [data-b]').forEach((el) => (el.style.display = g && Number(el.dataset.b) >= st.n ? 'none' : ''));
    $('.nv-pj-estado').innerHTML = '<i></i><span>' + (!hayApi() ? 'Este navegador no deja que las páginas lean joysticks. Probá con otro.'
      : !g ? (antes && antes !== 'nada' && antes !== 'demo' ? 'Se desconectó. Volvé a conectarlo y apretá un botón.' : 'Esperando joystick… Conectalo y apretá cualquier botón.')
        : g.demo ? '<strong>Demostración:</strong> no es tu joystick. Termina sola en unos segundos.' : `Conectado: <strong>${esc(st.nombre)}</strong>`) + '</span>';
    const demo = $('[data-nv-pj-demo]');
    demo.hidden = !!(g && !g.demo) || !hayApi();
    demo.textContent = g && g.demo ? 'Terminar la demostración' : 'Ver una demostración';
    // Sin distribución estándar: botones y ejes por número
    const gen = g && !st.std;
    $('.nv-pj-leds').innerHTML = gen ? Array.from({ length: st.n }, (_, i) => `<li data-b="${i}">${i + 1}</li>`).join('') : '';
    $('.nv-pj-ejes').innerHTML = gen ? Array.from({ length: Math.min(g.axes.length, 8) }, (_, i) => `<div class="nv-pj-eje"><span>Eje ${i + 1}</span><b><i data-eje="${i}"></i></b><output data-ejev="${i}">0</output></div>`).join('') : '';
    raiz.querySelectorAll('[data-b]').forEach((el) => el.classList.toggle('nv-pj-ok', st.vistos.has(Number(el.dataset.b))));
    const vib = !!(g && !g.demo && g.vibrationActuator && typeof g.vibrationActuator.playEffect === 'function');
    $('.nv-pj-vib-si').hidden = !vib;
    $('.nv-pj-vib-no').hidden = vib;
    $('.nv-pj-vib-no').textContent = g && !g.demo ? 'Este navegador o este joystick no deja probar la vibración desde una página.' : 'Conectá el joystick para probar la vibración.';
    resultado();
  }

  function pintar(g) {
    configurar(g);
    if (!g) return;
    for (let i = 0; i < st.n; i++) {
      const bt = g.buttons[i];
      if (!bt) continue;
      const on = !!bt.pressed || (bt.value || 0) > 0.5;
      if (on && !st.vistos.has(i)) {
        st.vistos.add(i);
        if (!g.demo) $('.nv-pj-anuncio').textContent = `Respondió ${corto(i)}. Van ${st.vistos.size} de ${st.n}.`;
        resultado();
      }
      if (st.prev[i] !== on) {
        st.prev[i] = on;
        st.raiz.querySelectorAll(`[data-b="${i}"]`).forEach((el) => { el.classList.toggle('nv-pj-on', on); if (on) el.classList.add('nv-pj-ok'); });
      }
    }
    // Gatillos (L2 y R2)
    if (st.std) [6, 7].forEach((i, k) => {
      const bt = g.buttons[i], v = bt ? Math.max(0, Math.min(1, bt.value || 0)) : 0;
      if (v > st.max[k]) st.max[k] = v;
      const r = $(`[data-b="${i}"] .nv-pj-llena`), o = $(`[data-gat="${k}"]`), txt = `${Math.round(v * 100)} % · máx. ${Math.round(st.max[k] * 100)} %`;
      if (r) r.setAttribute('width', (70 * v).toFixed(1));
      if (o && o.textContent !== txt) o.textContent = txt;
    });
    else st.raiz.querySelectorAll('[data-eje]').forEach((el) => {
      const i = Number(el.dataset.eje), v = Math.max(-1, Math.min(1, g.axes[i] || 0));
      el.style.transform = `scaleX(${v.toFixed(3)})`;
      $(`[data-ejev="${i}"]`).textContent = Math.round(v * 100);
    });
    // Palancas
    [0, 1].forEach((k) => {
      const x = Number(g.axes[k * 2]) || 0, y = Number(g.axes[k * 2 + 1]) || 0, m = Math.hypot(x, y), lim = (v) => Math.max(-1, Math.min(1, v)) * 8;
      st.ultimo[k] = [x, y];
      if (m > 0.3) {
        const d = Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * DIR) % DIR;
        if (m > st.trazo[k][d]) { st.trazo[k][d] = Math.min(m, 1.5); textoPalanca(k); }
      }
      const per = $(`[data-pal="${k}"]`), lec = $(`[data-lec="${k}"]`), txt = `X ${Math.round(x * 100)} · Y ${Math.round(-y * 100)}`;
      if (per) per.setAttribute('transform', `translate(${lim(x).toFixed(1)} ${lim(y).toFixed(1)})`);
      if (lec.textContent !== txt) lec.textContent = txt;
      dibujarPalanca(k);
    });
    // Centro: 0,8 s para soltar y 1,2 s de muestras
    const md = st.midiendo, t = performance.now() - (md ? md.desde : 0);
    if (md && t > 800) [0, 1].forEach((k) => md.m[k].push(Math.hypot(st.ultimo[k][0], st.ultimo[k][1])));
    if (md && t > 2000) {
      st.centro = md.m.map((a) => (a.length ? (a.reduce((s, v) => s + v, 0) / a.length) * 100 : 0));
      st.midiendo = null;
      const bt = $('[data-nv-pj-centro]');
      bt.disabled = false; bt.textContent = 'Medir de nuevo';
      textoCentro(true);
      resultado();
    }
  }

  // ---------- Palancas: lienzo, redondez y centro ----------
  function medir() {
    st.raiz.querySelectorAll('.nv-pj-lienzo').forEach((c) => {
      const w = Math.round((c.clientWidth || 160) * Math.min(3, window.devicePixelRatio || 1));
      if (c.width !== w) { c.width = w; c.height = w; }
    });
  }
  function desvio(k) {
    const t = st.trazo[k];
    return t.some((v) => !v) ? null : (t.reduce((s, v) => s + Math.abs(v - 1), 0) / DIR) * 100;
  }
  function dibujarPalanca(k) {
    const c = st.raiz.querySelectorAll('.nv-pj-lienzo')[k];
    if (!c) return;
    const ctx = c.getContext('2d'), w = c.width, m = w / 2, r = w * 0.36, px = w / 160, t = st.trazo[k], arco = (rad) => { ctx.beginPath(); ctx.arc(m, m, rad, 0, Math.PI * 2); };
    ctx.clearRect(0, 0, w, w);
    ctx.lineWidth = px;
    ctx.strokeStyle = 'rgba(185,174,255,.16)';
    ctx.beginPath(); ctx.moveTo(m, w * 0.06); ctx.lineTo(m, w * 0.94); ctx.moveTo(w * 0.06, m); ctx.lineTo(w * 0.94, m); ctx.stroke();
    ctx.setLineDash([3 * px, 3 * px]);
    ctx.strokeStyle = 'rgba(185,174,255,.55)'; arco(r); ctx.stroke();
    ctx.strokeStyle = '#FFD400'; arco(Math.max(1, r * st.dz)); ctx.stroke(); // zona muerta
    ctx.setLineDash([]);
    // Trazo: hasta dónde llegó en cada dirección
    if (t.some((v) => v)) {
      ctx.fillStyle = 'rgba(123,92,255,.28)'; ctx.strokeStyle = '#A897FF'; ctx.lineWidth = 2 * px;
      ctx.beginPath();
      let corte = true;
      for (let d = 0; d <= DIR; d++) {
        const v = t[d % DIR], ang = ((d % DIR) + 0.5) / DIR * Math.PI * 2 - Math.PI;
        if (!v) { corte = true; continue; }
        const X = m + Math.cos(ang) * v * r, Y = m + Math.sin(ang) * v * r;
        corte ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
        corte = false;
      }
      if (!t.some((v) => !v)) ctx.fill();
      ctx.stroke();
    }
    // Dónde está ahora (hueco si queda dentro de la zona muerta: el juego lo ignora)
    const [x, y] = st.ultimo[k], lim = (v) => m + Math.max(-1.5, Math.min(1.5, v)) * r, X = lim(x), Y = lim(y);
    ctx.strokeStyle = 'rgba(255,212,0,.5)'; ctx.lineWidth = 1.5 * px;
    ctx.beginPath(); ctx.moveTo(m, m); ctx.lineTo(X, Y); ctx.stroke();
    ctx.beginPath(); ctx.arc(X, Y, 6 * px, 0, Math.PI * 2);
    if (Math.hypot(x, y) <= st.dz) { ctx.lineWidth = 2.5 * px; ctx.strokeStyle = '#FFD400'; ctx.stroke(); } else { ctx.fillStyle = '#FFD400'; ctx.fill(); }
    c.setAttribute('aria-label', `Palanca ${k ? 'derecha' : 'izquierda'}: X ${Math.round(x * 100)}, Y ${Math.round(-y * 100)}`);
  }
  function textoPalanca(k) {
    const el = $(`[data-red="${k}"]`), d = desvio(k), n = st.trazo[k].filter((v) => v).length;
    const txt = d != null ? `Desvío del círculo: ${fmt(d)} %` : n ? `Trazo: ${n} de ${DIR} direcciones` : 'Girala contra el borde';
    if (el.textContent === txt) return;
    el.textContent = txt;
    el.dataset.listo = d != null ? 'si' : '';
    if (d != null) resultado();
  }
  function textoCentro(anunciar) {
    const el = $('.nv-pj-centro-res'), dz = Math.round(st.dz * 100);
    el.innerHTML = !st.centro ? '' : st.centro.map((c, k) => `<p data-ok="${c <= dz ? 'si' : 'no'}"><strong>${k ? 'Derecha' : 'Izquierda'}:</strong> queda a ${fmt(c)} % del centro. ${c <= dz ? `Adentro de una zona muerta del ${dz} %: con esa zona el juego no lo nota.` : `Afuera de una zona muerta del ${dz} %: en los juegos puede moverse solo (eso es el <em>drift</em>).`}</p>`).join('');
    if (anunciar) $('.nv-pj-anuncio').textContent = el.textContent;
  }

  // ---------- Resultado y WhatsApp ----------
  function faltan() { const f = []; for (let i = 0; i < st.n; i++) if (!st.vistos.has(i)) f.push(i); return f; }
  function resumen() {
    const f = faltan().map(corto), d = [desvio(0), desvio(1)].map((x) => (x != null ? fmt(x) + ' %' : 'sin medir'));
    const partes = [`Botones que respondieron: ${st.vistos.size} de ${st.n}${f.length ? ` (faltan: ${f.slice(0, 10).join(', ')})` : ''}`];
    if (st.centro) partes.push(`Al soltar las palancas: izquierda a ${fmt(st.centro[0])} % y derecha a ${fmt(st.centro[1])} % del centro`);
    if (desvio(0) != null || desvio(1) != null) partes.push(`Desvío del círculo: izquierda ${d[0]}, derecha ${d[1]}`);
    if (st.vib) partes.push('Vibración: ' + (st.vib === 'si' ? 'vibró' : 'no vibró'));
    return `Hola ${S.config.tienda.nombre}! Probé mi joystick${st.nombre ? ' (' + st.nombre + ')' : ''} con la página. ${partes.join(' · ')}. Les quería consultar: `;
  }
  function resultado() {
    const cont = $('.nv-pj-cuenta'), wa = $('.nv-pj-wa'), f = faltan();
    wa.hidden = !st.n || !!st.demo || !st.nombre;
    if (!wa.hidden) wa.href = S.whatsapp(resumen()) || '#';
    $('.nv-pj-faltan').innerHTML = st.n ? f.map((i) => `<li>${esc(corto(i))}</li>`).join('') : '';
    cont.innerHTML = !st.n ? 'Todavía no conectaste ningún joystick.' : f.length ? `<strong>${st.vistos.size} de ${st.n}</strong> botones respondieron. Apretá los que faltan:` : `<strong>¡Respondieron los ${st.n} botones!</strong>`;
  }

  // ---------- Pantalla ----------
  function html() {
    const palancas = [0, 1].map((k) => `<figure class="nv-pj-palanca"><canvas class="nv-pj-lienzo" role="img" aria-label="Palanca ${k ? 'derecha' : 'izquierda'}"></canvas>
      <figcaption><strong>${k ? 'Derecha' : 'Izquierda'}</strong><span class="nv-pj-lec" data-lec="${k}">X 0 · Y 0</span><span class="nv-pj-red" data-red="${k}">Girala contra el borde</span></figcaption></figure>`).join('');
    return `<div class="nv-pj" data-modo="nada">
<header class="nv-pj-cab"><p class="nv-pj-kicker">Prueba en vivo</p><h1>Probá tu joystick</h1>
<p>Conectalo al celu o a la compu y apretá cualquier botón: vas a ver en vivo cada botón, palanca y gatillo. No se manda nada: todo pasa en este dispositivo.</p>
<div class="nv-pj-estado" role="status"></div>
<button type="button" class="nv-pj-demo" data-nv-pj-demo>Ver una demostración</button></header>
<details class="nv-pj-como" open><summary>Cómo conectarlo</summary><ul>
<li><strong>Inalámbrico (Bluetooth):</strong> ponelo en modo de emparejamiento (lo dice su manual; suele titilar una luz) y en el celu o la compu andá a Ajustes › Bluetooth y elegilo.</li>
<li><strong>Con receptor USB:</strong> enchufá el receptor en la compu y prendé el joystick.</li>
<li><strong>Con cable:</strong> en la compu, por USB. En el celu, con un adaptador OTG (de USB a tipo C o micro USB).</li>
<li>Si no aparece, apretá un botón: el navegador recién lo muestra cuando lo tocás.</li></ul></details>
<section class="nv-pj-panel" aria-label="Joystick en vivo">${MANDO}
<ol class="nv-pj-leds" aria-label="Botones por número"></ol><div class="nv-pj-ejes"></div>
<div class="nv-pj-gats"><p><span>L2</span><output data-gat="0">0 %</output></p><p><span>R2</span><output data-gat="1">0 %</output></p></div>
<p class="nv-pj-anuncio visualmente-oculto" aria-live="polite"></p></section>
<section class="nv-pj-caja" aria-labelledby="nv-pj-tp"><h2 id="nv-pj-tp">Palancas</h2>
<p>Girá cada palanca despacio contra el borde, dos o tres vueltas: el trazo violeta muestra hasta dónde llega en cada dirección. El círculo punteado sería el recorrido perfecto.</p>
<div class="nv-pj-palancas">${palancas}</div>
<label class="nv-pj-dz"><span>Zona muerta <output data-nv-pj-dzv>10 %</output></span><input type="range" min="0" max="30" step="1" value="10" data-nv-pj-dz aria-describedby="nv-pj-dzt"></label>
<p class="nv-pj-nota" id="nv-pj-dzt">Es el círculo amarillo: lo que queda adentro, el juego lo ignora (el punto se ve hueco). Cada juego usa la suya; algunos te dejan cambiarla.</p>
<div class="nv-pj-fila"><button type="button" class="nv-pj-btn" data-nv-pj-centro>Medir el centro</button><button type="button" class="nv-pj-btn nv-pj-btn-2" data-nv-pj-borrar>Borrar trazo</button></div>
<p class="nv-pj-nota">Tocá «Medir el centro» y soltá las dos palancas: en 2 segundos te decimos dónde quedan.</p>
<div class="nv-pj-centro-res"></div></section>
<section class="nv-pj-caja" aria-labelledby="nv-pj-tv"><h2 id="nv-pj-tv">Vibración</h2>
<div class="nv-pj-vib-si" hidden>
<label class="nv-pj-dz"><span>Intensidad <output data-nv-pj-intv>70 %</output></span><input type="range" min="10" max="100" step="10" value="70" data-nv-pj-int></label>
<div class="nv-pj-fila"><button type="button" class="nv-pj-btn" data-vib="dos">Los dos motores</button><button type="button" class="nv-pj-btn nv-pj-btn-2" data-vib="fuerte">Solo el fuerte</button><button type="button" class="nv-pj-btn nv-pj-btn-2" data-vib="suave">Solo el suave</button></div>
<div class="nv-pj-vibro" hidden><span>¿Vibró?</span><button type="button" class="nv-pj-chico" data-vibro="si" aria-pressed="false">Sí</button><button type="button" class="nv-pj-chico" data-vibro="no" aria-pressed="false">No</button></div></div>
<p class="nv-pj-vib-no nv-pj-nota"></p></section>
<section class="nv-pj-caja nv-pj-res" aria-labelledby="nv-pj-tr"><h2 id="nv-pj-tr">Resultado</h2>
<p class="nv-pj-cuenta"></p><ul class="nv-pj-faltan"></ul>
<a class="nv-pj-wa boton boton-wa" href="#" target="_blank" rel="noopener" hidden>Mandarnos el resultado por WhatsApp</a>
<button type="button" class="nv-pj-btn nv-pj-btn-2" data-nv-pj-reiniciar>Empezar de nuevo</button>
<p class="nv-pj-nota">Muestra lo que el joystick le pasa al navegador. Algunos botones (como el central o el de captura) pueden no llegar a la página aunque anden en la consola: si uno no responde acá, probalo también en un juego.</p></section>
</div>`;
  }

  function vibrar(tipo) {
    const g = leerPad(), k = Number($('[data-nv-pj-int]').value) / 100, no = () => U.aviso('El joystick no aceptó la vibración.');
    if (!g || g.demo || !g.vibrationActuator) return;
    try {
      const p = g.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration: 700, strongMagnitude: tipo === 'suave' ? 0 : k, weakMagnitude: tipo === 'fuerte' ? 0 : k });
      if (p && p.catch) p.catch(no);
    } catch (e) { no(); }
    $('.nv-pj-vibro').hidden = false;
  }

  function pantalla(vista) {
    parar();
    document.title = `Probá tu joystick | ${S.config.tienda.nombre}`;
    vista.innerHTML = html();
    const raiz = vista.querySelector('.nv-pj');
    st = nuevo(raiz, st ? st.dz : 0.1);
    $('[data-nv-pj-dz]').value = Math.round(st.dz * 100);
    $('[data-nv-pj-dzv]').textContent = Math.round(st.dz * 100) + ' %';
    if (reducir()) raiz.classList.add('nv-pj-quieta');
    medir();
    configurar(null);
    [0, 1].forEach((k) => dibujarPalanca(k));
    raiz.addEventListener('click', (e) => {
      const bt = e.target.closest('button');
      if (!bt) return;
      if (bt.hasAttribute('data-nv-pj-demo')) {
        if (st.demo) reiniciar();
        else { st.demo = performance.now(); arrancar(); }
        configurar(st.demo ? demoPad(0) : leerPad());
      } else if (bt.hasAttribute('data-nv-pj-centro')) {
        if (!st.g) return U.aviso('Primero conectá el joystick y apretá un botón.');
        st.midiendo = { desde: performance.now(), m: [[], []] };
        bt.disabled = true; bt.textContent = 'Soltá las palancas…';
      } else if (bt.hasAttribute('data-nv-pj-borrar')) {
        st.trazo = [vacio(), vacio()];
        [0, 1].forEach((k) => { textoPalanca(k); dibujarPalanca(k); });
        resultado();
      } else if (bt.dataset.vib) vibrar(bt.dataset.vib);
      else if (bt.dataset.vibro) {
        st.vib = bt.dataset.vibro;
        raiz.querySelectorAll('[data-vibro]').forEach((x) => x.setAttribute('aria-pressed', String(x === bt)));
        resultado();
      } else if (bt.hasAttribute('data-nv-pj-reiniciar')) {
        const g = st.g, padId = st.padId;
        reiniciar();
        st.padId = padId;
        configurar(g);
        U.aviso('Listo, empezamos de cero.');
      }
    });
    raiz.addEventListener('input', (e) => {
      const t = e.target;
      if (t.hasAttribute('data-nv-pj-dz')) {
        st.dz = Number(t.value) / 100;
        $('[data-nv-pj-dzv]').textContent = t.value + ' %';
        [0, 1].forEach((k) => dibujarPalanca(k));
        textoCentro();
      } else if (t.hasAttribute('data-nv-pj-int')) $('[data-nv-pj-intv]').textContent = t.value + ' %';
    });
    esperar();
    arrancar();
  }

  const alCambiar = () => { try { if (st && st.raiz.isConnected) arrancar(); } catch (e) {} };
  window.addEventListener('gamepadconnected', alCambiar);
  window.addEventListener('gamepaddisconnected', alCambiar);
  window.addEventListener('resize', U.debounce(() => { try { if (st && st.raiz.isConnected) { medir(); [0, 1].forEach((k) => dibujarPalanca(k)); } } catch (e) {} }, 150));

  window.Novedades = window.Novedades || {};
  window.Novedades.modulos = window.Novedades.modulos || {};
  window.Novedades.modulos['probar-joystick'] = {
    vista(d) {
      try {
        const pt = (d && d.partes) || [];
        if (pt[0] !== 'joystick') parar();
        } catch (err) { console.warn('Probá tu joystick:', err); }
    },
    pantalla(vista, info) {
      try { pantalla(vista, info); } catch (err) { console.warn('Probá tu joystick:', err); vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir la prueba del joystick</h1><p>Probá de nuevo en un rato.</p></section>'; }
    }
  };
} catch (err) { console.warn('Probá tu joystick:', err); }
})();
