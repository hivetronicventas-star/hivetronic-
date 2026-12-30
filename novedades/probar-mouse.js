/* novedades/probar-mouse.js — 2026-12-30 — "Probá tu mouse" (#/mouse) y su acceso en las fichas de mouse y combos.
   Idea tomada de Logitech (logitech.com: la frecuencia de reporte —125 Hz, un aviso cada 8 ms; 1000 Hz, cada 1 ms— y
   el aviso de su soporte de que las pruebas en el navegador marcan menos de lo real).
   En el navegador, sin mandar nada: botones (también laterales), doble clic sin querer, rueda (con saltos) y frecuencia,
   con cada aviso del mouse dibujado como un punto en el pad. */
(function () {
'use strict';
try {
  const S = window.Store, U = window.U;
  if (!S || !U) return;
  const esc = U.esc;
  const reducir = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const num = (n, d) => Number(n).toLocaleString('es-AR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const RAW = 'onpointerrawupdate' in window;
  const COAL = typeof PointerEvent !== 'undefined' && 'getCoalescedEvents' in PointerEvent.prototype;
  const esMouse = (p) => !!p && /\bmouse\b/i.test(p.nombre || '') && !/\bmouse\s*pad\b/i.test(p.nombre || '');

  // Botones en el orden en que se muestran (b = número que da el navegador)
  const BOTONES = [
    { b: 0, nombre: 'Izquierdo' }, { b: 2, nombre: 'Derecho' }, { b: 1, nombre: 'Rueda (clic)' },
    { b: 3, nombre: 'Lateral de atrás' }, { b: 4, nombre: 'Lateral de adelante' }
  ];
  const idx = (b) => BOTONES.findIndex((x) => x.b === b);
  const REBOTE = 80;       // ms: dos clics del mismo botón más juntos que esto no los hace una mano
  const META = 30;         // clics con el izquierdo para dar el veredicto
  const VIDA = 700;        // ms que queda visible cada punto en el pad
  const FRECS = [
    { hz: 125, uso: 'De sobra para navegar, estudiar y trabajar.' },
    { hz: 250, uso: 'Para diseño, fotos y algún juego.' },
    { hz: 500, uso: 'Para jugar: el puntero responde más rápido.' },
    { hz: 1000, uso: 'Juego competitivo. Se nota con monitores rápidos y, en los inalámbricos, gasta más pila.' }
  ];
  const STD = [125, 250, 500, 1000, 2000, 4000, 8000];

  // ---------- Acceso desde la ficha ----------
  const ICONO = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><rect x="6.5" y="2.5" width="11" height="19" rx="5.5"/><path d="M6.5 10h11M12 2.5V10"/><path d="M12 5.2v2" stroke-width="2.6"/></svg>';
  function ficha(vista, id) {
    const p = S.producto(id), info = vista.querySelector('.ficha-info');
    if (!esMouse(p) || !info || info.querySelector('.nv-pm-link')) return;
    const a = document.createElement('a');
    a.className = 'nv-pm-link';
    a.href = '#/mouse';
    a.innerHTML = `<span class="nv-pm-link-ico">${ICONO}</span><span class="nv-pm-link-txt"><strong>Cuando te llegue, probalo acá</strong><small>Botones, rueda, doble clic sin querer y frecuencia, en la compu o con el mouse conectado al celu.</small></span><span class="nv-pm-link-fl" aria-hidden="true">›</span>`;
    info.appendChild(a);
  }

  // ---------- Estado (queda en memoria si salís y volvés a #/mouse) ----------
  const nuevo = () => ({ clics: [0, 0, 0, 0, 0], dobles: [0, 0, 0, 0, 0], ult: [0, 0, 0, 0, 0], abajo: [0, 0, 0, 0, 0], vistos: new Set(),
    rueda: { ar: 0, ab: 0, iz: 0, de: 0, saltos: 0, hist: [] }, hz: { act: 0, max: 0, tAct: 0, run: [] } });
  let st = nuevo(), real = null, demo = null, ui = null, raf = 0, armado = false, hayMouse = false, huboToque = false;
  let ultToque = -1e9, ultPista = -1e9, ladoT = 0, ladoB = 0, giro = 0, ultHz = 0;
  let puntos = [];

  // ---------- Dibujo del mouse (propio, genérico, visto desde arriba) ----------
  const ESTRIAS = Array.from({ length: 10 }, (_, i) => `<line x1="62" x2="78" y1="${18 + i * 6}" y2="${18 + i * 6}"/>`).join('');
  const MOUSE = `<svg class="nv-pm-mouse" viewBox="0 0 140 200" aria-hidden="true" focusable="false">
<defs><clipPath id="nv-pm-cr"><rect x="62" y="24" width="16" height="38" rx="8"/></clipPath></defs>
<path class="nv-pm-cuerpo" d="M70 8C104 8 122 34 124 78C126 124 120 168 70 192C20 168 14 124 16 78C18 34 36 8 70 8Z"/>
<path class="nv-pm-b" data-k="0" d="M68 10C40 12 19 36 17 78Q42 86 68 87Z"/>
<path class="nv-pm-b" data-k="1" d="M72 10C100 12 121 36 123 78Q98 86 72 87Z"/>
<text class="nv-pm-et" x="42" y="56">IZQ</text><text class="nv-pm-et" x="98" y="56">DER</text>
<g class="nv-pm-b nv-pm-rueda" data-k="2"><rect x="62" y="24" width="16" height="38" rx="8"/><g clip-path="url(#nv-pm-cr)"><g class="nv-pm-estrias">${ESTRIAS}</g></g></g>
<path class="nv-pm-fl" data-fl="ar" d="M64 19L70 13L76 19Z"/><path class="nv-pm-fl" data-fl="ab" d="M64 67L70 73L76 67Z"/>
<rect class="nv-pm-b" data-k="4" x="8" y="88" width="10" height="24" rx="5"/><rect class="nv-pm-b" data-k="3" x="8" y="116" width="10" height="24" rx="5"/>
<path class="nv-pm-led-tira" d="M40 168Q70 182 100 168"/>
</svg>`;

  function html() {
    const bots = BOTONES.map((x, k) => `<li data-k="${k}"><i class="nv-pm-led"></i><span>${x.nombre}</span><output data-c="${k}">0</output></li>`).join('');
    const segs = '<i></i>'.repeat(20);
    const marcas = [125, 250, 500, 1000].map((hz, i) => `<span style="--p:${(i + 1) * 20}%">${num(hz)}</span>`).join('');
    const frecs = FRECS.map((f) => `<li data-hz="${f.hz}"><b>${num(f.hz)} Hz</b><span>un aviso cada ${num(1000 / f.hz)} ms</span><small>${f.uso}</small></li>`).join('');
    return `<div class="nv-pm" data-modo="nada">
<header class="nv-pm-cab"><p class="nv-pm-kicker">Prueba en vivo</p><h1>Probá tu mouse</h1>
<p>Conectalo a la compu (o al celu) y probá cada botón, la rueda y cuántas veces por segundo le avisa dónde está. No se manda nada: todo pasa en este dispositivo.</p>
<div class="nv-pm-estado" role="status"><i></i><span></span></div>
<button type="button" class="nv-pm-demo" data-nv-pm-demo>Ver una demostración</button></header>
<details class="nv-pm-como"><summary>Cómo conectarlo</summary><ul>
<li><strong>Inalámbrico con receptor USB:</strong> enchufá el receptor en la compu y prendé el mouse (suele tener una llave abajo).</li>
<li><strong>Bluetooth:</strong> ponelo en modo de emparejamiento (lo dice su manual) y elegilo en Ajustes › Bluetooth de la compu o del celu.</li>
<li><strong>Con cable:</strong> en la compu, por USB. En el celu, con un adaptador OTG (de USB a tipo C o micro USB).</li>
<li>En el celu, cuando lo reconoce aparece una flechita en la pantalla.</li></ul></details>
<section class="nv-pm-zona" aria-label="Pad de prueba: hacé clic, girá la rueda y mové el mouse acá adentro">
<canvas class="nv-pm-lienzo" aria-hidden="true"></canvas>
<div class="nv-pm-top"><span class="nv-pm-tit">Pad de prueba</span><span class="nv-pm-arm"><i></i><b></b></span></div>
<div class="nv-pm-medio">${MOUSE}<ul class="nv-pm-bots" aria-label="Clics de cada botón">${bots}</ul></div>
<div class="nv-pm-hz"><div class="nv-pm-hz-num"><output class="nv-pm-hz-v">—</output><span>Hz</span></div><p class="nv-pm-hz-ms"></p>
<div class="nv-pm-medidor" aria-hidden="true"><div class="nv-pm-segs">${segs}</div><div class="nv-pm-marcas">${marcas}</div></div></div>
<p class="nv-pm-alerta" aria-hidden="true"></p>
</section>
<p class="nv-pm-anuncio visualmente-oculto" aria-live="polite"></p>
<section class="nv-pm-caja" aria-labelledby="nv-pm-t1"><h2 id="nv-pm-t1">Doble clic sin querer</h2>
<p>Es la falla más común: hacés un clic y el mouse marca dos. Hacé ${META} clics con el izquierdo sobre el pad, de a uno y a ritmo normal.</p>
<div class="nv-pm-prog" aria-hidden="true"><b></b></div><p class="nv-pm-dc"></p></section>
<section class="nv-pm-caja" aria-labelledby="nv-pm-t2"><h2 id="nv-pm-t2">Rueda</h2>
<p>Hacé clic en el pad y girá la rueda para los dos lados. Si en medio de un giro marca un paso al revés, es un salto: la página se mueve a los tirones.</p>
<div class="nv-pm-rd"><div><span>↓ Abajo</span><output data-r="ab">0</output></div><div><span>↑ Arriba</span><output data-r="ar">0</output></div><div data-salto><span>Saltos</span><output data-r="saltos">0</output></div></div>
<p class="nv-pm-lados" hidden>Hacia los costados: ← <output data-r="iz">0</output> · → <output data-r="de">0</output></p></section>
<section class="nv-pm-caja nv-pm-ancha" aria-labelledby="nv-pm-t3"><h2 id="nv-pm-t3">Frecuencia de reporte</h2>
<p>Es cuántas veces por segundo el mouse le avisa a la compu dónde está. En el pad, cada aviso es un punto amarillo: cuantos más, más fino el trazo.</p>
<ol class="nv-pm-frecs">${frecs}</ol>
<p class="nv-pm-nota">El número de acá es una referencia: muchos mouse bajan la frecuencia cuando se mueven lento o para ahorrar pila, y desde una página no se llegan a medir las más altas. Si tu mouse tiene programa (como los gamer), ahí ves la real.${RAW || COAL ? '' : ' <strong>Este navegador solo deja medir hasta lo que refresca la pantalla.</strong>'}</p></section>
<section class="nv-pm-caja nv-pm-res" aria-labelledby="nv-pm-t4"><h2 id="nv-pm-t4">Resultado</h2>
<ul class="nv-pm-resumen"></ul>
<a class="nv-pm-wa boton boton-wa" href="#" target="_blank" rel="noopener" hidden>Mandarnos el resultado por WhatsApp</a>
<button type="button" class="nv-pm-btn" data-nv-pm-reiniciar>Empezar de nuevo</button>
<p class="nv-pm-nota">Muestra lo que el mouse le pasa al navegador. Algunas compus usan los laterales para ir atrás y adelante: si la página cambia al apretarlos, el botón anda y te traemos de vuelta.</p></section>
</div>`;
  }

  // ---------- Lo que pasa ----------
  const $ = (s) => ui.raiz.querySelector(s);
  function anunciar(t) { try { $('.nv-pm-anuncio').textContent = t; } catch (e) { /* nada */ } }
  function destello(texto) {
    const a = $('.nv-pm-alerta');
    a.textContent = texto;
    a.classList.remove('nv-pm-ve'); void a.offsetWidth; a.classList.add('nv-pm-ve');
    anunciar(texto);
  }

  function apretar(b, t) {
    const k = idx(b);
    if (k < 0) return;
    if (st.ult[k] && t - st.ult[k] < REBOTE) { st.dobles[k]++; destello('¡Doble clic sin querer! (' + BOTONES[k].nombre.toLowerCase() + ')'); }
    st.ult[k] = t; st.clics[k]++; st.abajo[k] = 1;
    const primera = !st.vistos.has(k);
    st.vistos.add(k);
    if (!demo && (b === 3 || b === 4)) { ladoT = performance.now(); ladoB = b; }
    pintarBotones(); pintarClics(); resultado();
    if (primera) anunciar(BOTONES[k].nombre + ': anda');
  }
  function soltar(b) {
    const k = idx(b);
    if (k < 0 || !st.abajo[k]) return;
    st.abajo[k] = 0;
    pintarBotones();
  }

  function registrarRueda(dy, dx, t) {
    const r = st.rueda;
    let dir;
    if (Math.abs(dy) >= Math.abs(dx)) { if (!dy) return; dir = dy > 0 ? 'ab' : 'ar'; } else dir = dx > 0 ? 'de' : 'iz';
    r[dir]++;
    if (dir === 'ar' || dir === 'ab') {
      const h = r.hist;
      h.push({ d: dir, t });
      if (h.length > 3) h.shift();
      if (h.length === 3 && h[0].d === h[2].d && h[1].d !== h[0].d && h[1].t - h[0].t < 150 && h[2].t - h[1].t < 150) {
        r.saltos++; h.length = 0; destello('¡Salto en la rueda!');
      }
      giro = (giro + (dir === 'ab' ? 2 : 4)) % 6;
      const e = $('.nv-pm-estrias');
      if (e) e.setAttribute('transform', `translate(0 ${giro})`);
      const fl = $(`[data-fl="${dir}"]`), rd = $('.nv-pm-rueda');
      [fl, rd].forEach((x) => { if (!x) return; x.classList.remove('nv-pm-tic'); void x.getBoundingClientRect(); x.classList.add('nv-pm-tic'); });
    }
    pintarRueda(); resultado();
  }

  // Cada aviso del mouse: un punto en el pad y una muestra para la frecuencia
  function muestra(x, y, t) {
    const h = st.hz, run = h.run;
    if (run.length && (t - run[run.length - 1] > 40 || t < run[run.length - 1])) run.length = 0;
    run.push(t);
    if (run.length > 65) run.shift();
    puntos.push({ x, y, t: performance.now() });
    if (puntos.length > 2000) puntos = puntos.slice(-1500);
    if (run.length < 17) return;
    const ints = [];
    for (let i = 1; i < run.length; i++) { const d = run[i] - run[i - 1]; if (d > 0.05) ints.push(d); }
    if (ints.length < 12) return;
    ints.sort((a, b) => a - b);
    const hz = 1000 / ints[ints.length >> 1];
    h.act = hz; h.tAct = performance.now();
    if (run.length >= 33 && hz > h.max) h.max = hz;
  }

  // ---------- Demostración (no toca lo que mediste) ----------
  function guion() {
    const ev = [];
    [0, 2, 1, 3, 4].forEach((b, i) => { ev.push({ t: 300 + i * 450, d: b }); ev.push({ t: 520 + i * 450, u: b }); });
    for (let i = 0; i < 10; i++) ev.push({ t: 2700 + i * 85, w: 100 });
    for (let i = 0; i < 10; i++) ev.push({ t: 3800 + i * 85, w: -100 });
    return ev;
  }
  function empezarDemo() {
    real = st; st = nuevo(); puntos = [];
    demo = { t0: performance.now(), ev: guion(), i: 0, s: 0 };
    pintarTodo(); estado(); dibujar();
  }
  function terminarDemo() {
    if (!demo) return;
    demo = null; st = real || nuevo(); real = null; puntos = [];
    pintarTodo(); estado();
  }
  function pasoDemo(ahora) {
    const t = ahora - demo.t0;
    if (t > 9000) return terminarDemo();
    while (demo.i < demo.ev.length && demo.ev[demo.i].t <= t) {
      const e = demo.ev[demo.i++];
      if ('d' in e) apretar(e.d, demo.t0 + e.t); else if ('u' in e) soltar(e.u); else registrarRueda(e.w, 0, demo.t0 + e.t);
    }
    const w = ui.w || 300, h = ui.h || 300, paso = 1000 / (t < 5000 ? 125 : 1000);
    for (; demo.s <= t; demo.s += paso) {
      const a = demo.s / 1000 * Math.PI * 2 * 0.9;
      muestra(w / 2 + Math.cos(a) * w * 0.32, h * 0.52 + Math.sin(a * 2) * h * 0.18, demo.t0 + demo.s);
    }
  }

  // ---------- Pintar ----------
  function estado() {
    if (!ui) return;
    const modo = demo ? 'demo' : hayMouse ? 'mouse' : 'nada';
    ui.raiz.dataset.modo = modo;
    $('.nv-pm-estado span').innerHTML = demo ? '<strong>Demostración:</strong> no es tu mouse. Primero a 125 Hz y después a 1000 Hz: mirá cómo se llena el trazo.'
      : hayMouse ? '<strong>Mouse conectado.</strong> Hacé clic con cada botón y girá la rueda sobre el pad.'
        : huboToque ? 'Con el dedo no se puede probar: conectá un mouse (por Bluetooth o con un adaptador OTG) o mirá la demostración.'
          : 'Esperando el mouse… Movelo o hacé clic sobre el pad.';
    const d = $('[data-nv-pm-demo]');
    d.textContent = demo ? 'Terminar la demostración' : 'Ver una demostración';
    d.setAttribute('aria-pressed', String(!!demo));
    pintarArmado();
  }
  function pintarArmado() {
    if (!ui) return;
    const on = armado || !!demo;
    $('.nv-pm-arm').classList.toggle('nv-pm-on', on);
    $('.nv-pm-arm b').textContent = on ? 'Rueda lista: girala' : 'Hacé clic acá para probar la rueda';
  }
  function pintarBotones() {
    ui.raiz.querySelectorAll('[data-k]').forEach((el) => {
      const k = Number(el.dataset.k);
      el.classList.toggle('nv-pm-on', !!st.abajo[k]);
      el.classList.toggle('nv-pm-ok', st.vistos.has(k));
    });
  }
  function pintarClics() {
    BOTONES.forEach((_, k) => { const o = $(`[data-c="${k}"]`); if (o) o.textContent = num(st.clics[k]); });
    const n = st.clics[0], d = st.dobles.reduce((a, b) => a + b, 0), total = st.clics.reduce((a, b) => a + b, 0);
    $('.nv-pm-prog b').style.width = Math.min(100, n / META * 100) + '%';
    $('.nv-pm-prog').classList.toggle('nv-pm-mal', d > 0);
    const dc = $('.nv-pm-dc');
    dc.classList.toggle('nv-pm-mal', d > 0);
    dc.classList.toggle('nv-pm-bien', !d && n >= META);
    dc.innerHTML = d ? `<strong>${num(d)} ${d === 1 ? 'doble clic' : 'dobles clics'} sin querer</strong> en ${num(total)} clics. Si se repite, escribinos.`
      : n >= META ? `<strong>Bien: ningún doble clic sin querer</strong> en ${num(total)} clics.`
        : `Llevás <strong>${num(n)} de ${META}</strong> con el izquierdo. Por ahora, ningún doble clic sin querer.`;
  }
  function pintarRueda() {
    const r = st.rueda;
    ['ab', 'ar', 'saltos', 'iz', 'de'].forEach((k) => { const o = $(`[data-r="${k}"]`); if (o) o.textContent = num(r[k]); });
    $('[data-salto]').classList.toggle('nv-pm-mal', r.saltos > 0);
    $('.nv-pm-lados').hidden = !(r.iz || r.de);
  }
  const redondear = (v) => (v >= 200 ? Math.round(v / 10) * 10 : Math.round(v));
  function pintarHz(ahora) {
    const h = st.hz, v = h.max, vivo = ahora - h.tAct < 500;
    $('.nv-pm-hz-v').textContent = v ? num(redondear(v)) : '—';
    let txt;
    if (!v) txt = demo || hayMouse ? 'Mové el mouse rápido, en círculos, sobre el pad.' : 'Esperando el mouse.';
    else {
      const std = STD.find((s) => v / s > 0.8 && v / s < 1.25);
      txt = `Un aviso cada ${num(1000 / v, 1)} ms${std ? ` · parece de ${num(std)} Hz` : v < 100 ? ' · puede ser el límite del navegador' : ''}${vivo ? ` · ahora ${num(redondear(h.act))} Hz` : ''}`;
    }
    const ms = $('.nv-pm-hz-ms');
    if (ms.textContent !== txt) ms.textContent = txt;
    const lit = v ? Math.max(1, Math.min(20, Math.round(Math.log2(v / 62.5) * 4))) : 0;
    if (ui.lit !== lit) {
      ui.lit = lit;
      ui.raiz.querySelectorAll('.nv-pm-segs i').forEach((s, i) => s.classList.toggle('nv-pm-on', i < lit));
      let cerca = null;
      const f = v && FRECS.find((x) => v / x.hz > 0.8 && v / x.hz < 1.25);
      if (f) cerca = f.hz;
      ui.raiz.querySelectorAll('.nv-pm-frecs li').forEach((li) => li.classList.toggle('nv-pm-aca', Number(li.dataset.hz) === cerca));
    }
  }
  function resumenLineas() {
    const vis = BOTONES.filter((_, k) => st.vistos.has(k)).map((x) => x.nombre);
    const total = st.clics.reduce((a, b) => a + b, 0), d = st.dobles.reduce((a, b) => a + b, 0), r = st.rueda;
    const l = [];
    if (vis.length) l.push(`Botones que respondieron: ${vis.length} de 5 (${vis.join(', ')})`);
    if (total) l.push(`Doble clic sin querer: ${d ? num(d) : 'ninguno'} en ${num(total)} clics`);
    if (r.ab || r.ar) l.push(`Rueda: ${num(r.ab)} pasos abajo y ${num(r.ar)} arriba, ${r.saltos ? num(r.saltos) + (r.saltos === 1 ? ' salto' : ' saltos') : 'sin saltos'}`);
    if (st.hz.max) l.push(`Frecuencia: unos ${num(redondear(st.hz.max))} Hz (referencia)`);
    return l;
  }
  function resultado() {
    const l = resumenLineas(), ul = $('.nv-pm-resumen');
    ul.innerHTML = l.length ? l.map((x) => `<li>${esc(x)}</li>`).join('') + (st.vistos.size < 5 ? '<li class="nv-pm-tenue">Los laterales, solo si tu mouse los tiene.</li>' : '')
      : '<li class="nv-pm-tenue">Todavía no probaste nada.</li>';
    const wa = $('.nv-pm-wa');
    wa.hidden = !!demo || !hayMouse || !l.length;
    if (!wa.hidden) wa.href = S.whatsapp(`Hola ${S.config.tienda.nombre}! Probé mi mouse con la página. ${l.join(' · ')}. Les quería consultar: `) || '#';
  }
  function pintarTodo() {
    if (!ui) return;
    pintarBotones(); pintarClics(); pintarRueda(); ui.lit = -1; pintarHz(performance.now()); resultado();
  }

  // ---------- Pad (lienzo) ----------
  function medir() {
    if (!ui) return;
    const r = ui.lienzo.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    ui.w = r.width; ui.h = r.height; ui.rect = r;
    ui.lienzo.width = Math.round(r.width * dpr); ui.lienzo.height = Math.round(r.height * dpr);
    ui.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function dibujar() { if (!raf) raf = requestAnimationFrame(cuadro); }
  function cuadro() {
    raf = 0;
    if (!ui || !ui.raiz.isConnected) return;
    const ahora = performance.now();
    if (demo) pasoDemo(ahora);
    ui.rect = ui.lienzo.getBoundingClientRect();
    const c = ui.ctx;
    c.clearRect(0, 0, ui.w, ui.h);
    let i = 0;
    while (i < puntos.length && ahora - puntos[i].t > VIDA) i++;
    if (i) puntos = puntos.slice(i);
    if (puntos.length > 1) {
      c.strokeStyle = 'rgba(140, 115, 255, .45)'; c.lineWidth = 1.2; c.beginPath();
      puntos.forEach((p, k) => (k ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
      c.stroke();
    }
    for (const p of puntos) {
      c.fillStyle = `rgba(255, 212, 0, ${Math.max(0, 1 - (ahora - p.t) / VIDA).toFixed(3)})`;
      c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    if (ahora - ultHz > 120) { ultHz = ahora; pintarHz(ahora); }
    if (demo || puntos.length) raf = requestAnimationFrame(cuadro);
    else pintarHz(ahora);
  }

  // ---------- Eventos ----------
  const compat = (e) => (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) || e.timeStamp - ultToque < 1500;
  function detectar() {
    if (hayMouse) return;
    hayMouse = true;
    estado(); resultado(); pintarHz(performance.now());
  }
  function enganchar(z) {
    z.addEventListener('pointerdown', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') {
        ultToque = e.timeStamp;
        if (!huboToque && !hayMouse) { huboToque = true; estado(); }
      }
    }, { passive: true });
    z.addEventListener('mousedown', (e) => {
      if (compat(e)) return;
      e.preventDefault();
      if (demo) terminarDemo();
      armado = true;
      detectar(); pintarArmado();
      apretar(e.button, e.timeStamp);
    });
    z.addEventListener('mouseup', (e) => { if (compat(e)) return; if (e.button) e.preventDefault(); soltar(e.button); });
    z.addEventListener('contextmenu', (e) => e.preventDefault());
    z.addEventListener('auxclick', (e) => e.preventDefault());
    z.addEventListener('mouseleave', () => { if (armado) { armado = false; pintarArmado(); } });
    z.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.shiftKey || demo) return;
      if (!armado) { if (hayMouse && e.timeStamp - ultPista > 2500) { ultPista = e.timeStamp; destello('Hacé clic en el pad para probar la rueda'); } return; }
      e.preventDefault();
      registrarRueda(e.deltaY, e.deltaX, e.timeStamp);
    }, { passive: false });
    z.addEventListener(RAW ? 'pointerrawupdate' : 'pointermove', (e) => {
      if (e.pointerType !== 'mouse' || compat(e)) return;
      detectar();
      if (demo) return;
      const lista = !RAW && COAL ? e.getCoalescedEvents() : [];
      const r = ui.rect || ui.lienzo.getBoundingClientRect();
      (lista && lista.length ? lista : [e]).forEach((x) => muestra(x.clientX - r.left, x.clientY - r.top, x.timeStamp));
      dibujar();
    }, { passive: true });
  }
  // Soltar afuera del pad, y detectar el mouse aunque no pase por el pad
  window.addEventListener('mouseup', (e) => { try { if (ui && ui.raiz.isConnected && !compat(e)) soltar(e.button); } catch (err) { /* nada */ } });
  window.addEventListener('pointermove', (e) => { try { if (ui && ui.raiz.isConnected && e.pointerType === 'mouse' && !compat(e)) detectar(); } catch (err) { /* nada */ } }, { passive: true });
  // Si un lateral hizo "atrás" o "adelante", volvemos a la prueba
  window.addEventListener('hashchange', () => {
    try {
      if (!ladoT || performance.now() - ladoT > 700 || location.hash.indexOf('#/mouse') === 0) return;
      const b = ladoB; ladoT = 0;
      if (b === 3) history.forward(); else history.back();
    } catch (err) { /* nada */ }
  });
  window.addEventListener('resize', U.debounce(() => { try { if (ui && ui.raiz.isConnected) { medir(); dibujar(); } } catch (e) { /* nada */ } }, 150));

  // ---------- Pantalla ----------
  function pantalla(vista) {
    if (demo) terminarDemo();
    document.title = `Probá tu mouse | ${S.config.tienda.nombre}`;
    vista.innerHTML = html();
    const raiz = vista.querySelector('.nv-pm'), lienzo = raiz.querySelector('.nv-pm-lienzo');
    ui = { raiz, lienzo, ctx: lienzo.getContext('2d'), lit: -1 };
    armado = false;
    if (reducir()) raiz.classList.add('nv-pm-quieto');
    try { raiz.querySelector('.nv-pm-como').open = !hayMouse && !matchMedia('(pointer: fine)').matches; } catch (e) { /* nada */ }
    medir();
    enganchar(raiz.querySelector('.nv-pm-zona'));
    raiz.addEventListener('click', (e) => {
      const bt = e.target.closest('button');
      if (!bt) return;
      if (bt.hasAttribute('data-nv-pm-demo')) { if (demo) terminarDemo(); else empezarDemo(); }
      else if (bt.hasAttribute('data-nv-pm-reiniciar')) {
        if (demo) terminarDemo();
        st = nuevo(); puntos = [];
        pintarTodo(); dibujar();
        U.aviso('Listo, empezamos de cero.');
      }
    });
    estado(); pintarTodo();
  }

  window.Novedades = window.Novedades || {};
  window.Novedades.modulos = window.Novedades.modulos || {};
  window.Novedades.modulos['probar-mouse'] = {
    vista(d) {
      try {
        const pt = (d && d.partes) || [];
        if (pt[0] !== 'mouse') { if (demo) terminarDemo(); armado = false; }
        if (pt[0] === 'p' && d.vista) ficha(d.vista, pt[1]);
      } catch (err) { console.warn('Probá tu mouse:', err); }
    },
    pantalla(vista, info) {
      try { pantalla(vista, info); } catch (err) { console.warn('Probá tu mouse:', err); vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir la prueba del mouse</h1><p>Probá de nuevo en un rato.</p></section>'; }
    }
  };
} catch (err) { console.warn('Probá tu mouse:', err); }
})();
