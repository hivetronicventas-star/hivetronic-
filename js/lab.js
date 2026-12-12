/* lab.js — Pantalla de LEDs (cartel de píxeles en la portada) y Laboratorio de sonido (#/lab):
   pads y secuenciador de 16 pasos con sonidos generados en el navegador (Web Audio). Sin archivos de audio. */
(function () {
  'use strict';
  const { $, $$, esc, plata } = window.U;
  const S = window.Store;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const leer = (k, d) => { try { const v = localStorage.getItem('hive-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const guardar = (k, v) => { try { localStorage.setItem('hive-' + k, JSON.stringify(v)); } catch (e) { /* nada */ } };

  // =========================================================
  // Pantalla de píxeles (fuente propia de 5×7)
  // =========================================================
  const F = {
    A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110',
    D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000',
    G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110',
    J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111',
    M: '10001110111010110101100011000110001', N: '10001110011010110011100011000110001', 'Ñ': '01110000001000111001101011001110001',
    O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101',
    R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100',
    U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010',
    X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111',
    0: '01110100011001110101110011000101110', 1: '00100011000010000100001000010001110', 2: '01110100010000100010001000100011111',
    3: '11111000100010000010000011000101110', 4: '00010001100101010010111110001000010', 5: '11111100001111000001000011000101110',
    6: '00110010001000011110100011000101110', 7: '11111000010001000100010000100001000', 8: '01110100011000101110100011000101110',
    9: '01110100011000101111000010001001100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000',
    ':': '00000011000110000000011000110000000', '!': '00100001000010000100001000000000100', '¡': '00100000000010000100001000010000100',
    '?': '01110100010000100010001000000000100', '¿': '00100000000010001000100001000101110', '-': '00000000000000011111000000000000000',
    '+': '00000001000010011111001000010000000', '$': '00100011111010001110001011111000100', '/': '00001000100001000100010000100010000',
    '%': '11000110010001000100010001001100011', '*': '00000010101111111111011100010000000', '>': '01000001000001000001000100010001000',
    '@': '00010001000100011111000100010001000', '#': '00011000110010100101111001110011100', ' ': '000000000000000000000'
  };
  const SIN_TILDE = { 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U', 'Ü': 'U' };
  const GLIFOS = {};
  for (const [c, bits] of Object.entries(F)) {
    const ancho = c === ' ' ? 3 : 5;
    const filas = [];
    for (let y = 0; y < 7; y++) filas.push(bits.slice(y * ancho, y * ancho + ancho));
    let ini = 0, fin = ancho - 1;
    if (c !== ' ') {
      const col = (x) => filas.some((f) => f[x] === '1');
      while (ini < fin && !col(ini)) ini++;
      while (fin > ini && !col(fin)) fin--;
    }
    GLIFOS[c] = filas.map((f) => f.slice(ini, fin + 1));
  }
  function textoAColumnas(texto) {
    const cols = [];
    for (const ch0 of String(texto).toUpperCase()) {
      const ch = SIN_TILDE[ch0] || ch0;
      const g = GLIFOS[ch] || GLIFOS['?'];
      for (let x = 0; x < g[0].length; x++) cols.push(g.map((f) => f[x] === '1'));
      cols.push([false, false, false, false, false, false, false]);
    }
    return cols;
  }

  function crearPantalla(canvas, { filas = 9, celda = 6 } = {}) {
    const ctx = canvas.getContext('2d');
    let cols = 0, dpr = 1, ancho = 0, alto = 0;
    const encendidos = []; // [x, y, color, brillo]
    function medir() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 300;
      cols = Math.max(16, Math.floor(w / celda));
      ancho = cols * celda; alto = filas * celda;
      canvas.width = Math.round(ancho * dpr); canvas.height = Math.round(alto * dpr);
      canvas.style.height = alto + 'px';
    }
    medir();
    return {
      get cols() { return cols; },
      filas,
      medir,
      limpiar() { encendidos.length = 0; },
      prender(x, y, color, brillo = 1) { if (x >= 0 && x < cols && y >= 0 && y < filas) encendidos.push([x, y, color, brillo]); },
      dibujar() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, ancho, alto);
        const r = celda * 0.36;
        ctx.fillStyle = 'rgba(255,255,255,.055)';
        for (let y = 0; y < filas; y++) for (let x = 0; x < cols; x++) ctx.fillRect(x * celda + celda / 2 - r, y * celda + celda / 2 - r, r * 2, r * 2);
        const pintar = (escala, alfa) => {
          for (const [x, y, color, b] of encendidos) {
            ctx.globalAlpha = alfa * b; ctx.fillStyle = color;
            const rr = r * escala;
            ctx.fillRect(x * celda + celda / 2 - rr, y * celda + celda / 2 - rr, rr * 2, rr * 2);
          }
        };
        ctx.globalCompositeOperation = 'lighter';
        pintar(2.1, 0.16);
        pintar(1.45, 0.28);
        ctx.globalCompositeOperation = 'source-over';
        pintar(1.08, 1);
        ctx.globalAlpha = 1;
      }
    };
  }
  const colorArco = (u) => `hsl(${Math.round(((u % 1) + 1) % 1 * 360)}, 95%, 62%)`;

  // =========================================================
  // Cartel de LEDs de la portada
  // =========================================================
  function mensajesCartel() {
    const m = [
      { t: 'HIVETRONIC @ SONIDO QUE SE SIENTE', l: '#/c/parlantes' },
      { t: 'NUEVO: LABORATORIO DE SONIDO > ARMA TU RITMO', l: '#/lab' },
      { t: 'VITRINA BLACK: LO MEJOR DEL DEPOSITO', l: '#/black' },
      { t: 'RETIRO EN BERAZATEGUI', l: '#/ayuda' },
      { t: 'ENVIOS A TODO EL PAIS', l: '#/ayuda' }
    ];
    // Destacado del día: un producto real con foto, precio y stock (cambia cada día)
    const cands = S.productos.filter((p) => S.disponible(p) && !S.aConsultar(p) && p.imagen && Number(p.precio) >= 15000);
    if (cands.length) {
      const hoy = new Date(); const n = hoy.getFullYear() * 400 + hoy.getMonth() * 31 + hoy.getDate();
      const p = cands[(n * 7919) % cands.length];
      const nombre = p.nombre.length > 34 ? p.nombre.slice(0, p.nombre.lastIndexOf(' ', 34)) : p.nombre;
      m.splice(1, 0, { t: `DESTACADO DE HOY: ${nombre} ${plata(p.precio)}`, l: `#/p/${encodeURIComponent(p.id)}` });
    }
    return m;
  }
  function tickerHTML() {
    return `<a class="cartel-led" id="cartel-led" href="#/lab"><canvas aria-hidden="true"></canvas><span class="visualmente-oculto" id="cartel-texto">Probá el Laboratorio de sonido</span></a>`;
  }
  let cartel = null;
  function iniciarTicker(main) {
    const a = main.querySelector('#cartel-led');
    if (!a) return;
    const canvas = a.querySelector('canvas');
    const pant = crearPantalla(canvas, { filas: 9, celda: window.innerWidth < 600 ? 5 : 6 });
    const mensajes = mensajesCartel();
    let i = 0, cols = textoAColumnas(mensajes[0].t), x = pant.cols, ultimo = 0, raf = 0, visible = true;
    const poner = () => { a.href = mensajes[i].l; $('#cartel-texto', a).textContent = mensajes[i].t.replace(/[@>#*]/g, '').toLowerCase(); };
    poner();
    function frame(t) {
      raf = 0;
      if (!document.contains(canvas)) return;
      if (!ultimo) ultimo = t;
      const dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
      x -= dt * (pant.cols > 90 ? 30 : 22);
      if (x < -cols.length) { i = (i + 1) % mensajes.length; cols = textoAColumnas(mensajes[i].t); x = pant.cols; poner(); }
      pant.limpiar();
      const base = t / 4000;
      const xi = Math.floor(x);
      for (let c = 0; c < cols.length; c++) {
        const px = xi + c;
        if (px < 0 || px >= pant.cols) continue;
        const col = colorArco(base + px / pant.cols * 0.6);
        cols[c].forEach((on, y) => on && pant.prender(px, y + 1, col));
      }
      pant.dibujar();
      if (visible && !reducir) raf = requestAnimationFrame(frame);
    }
    if (reducir) { x = 1; frame(0); return; }
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible && !raf) { ultimo = 0; raf = requestAnimationFrame(frame); } }, { threshold: 0 });
    io.observe(canvas);
    const alCambiar = () => { pant.medir(); };
    window.addEventListener('resize', alCambiar);
    cartel = { parar() { io.disconnect(); window.removeEventListener('resize', alCambiar); if (raf) cancelAnimationFrame(raf); } };
  }

  // =========================================================
  // Motor de sonido (Web Audio)
  // =========================================================
  let ac = null, salida = null, analizador = null, ruido = null;
  function audio() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return ac; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    salida = ac.createGain(); salida.gain.value = 0.8;
    analizador = ac.createAnalyser(); analizador.fftSize = 128; analizador.smoothingTimeConstant = 0.72;
    salida.connect(comp); comp.connect(analizador); analizador.connect(ac.destination);
    ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = ruido.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ac;
  }
  function env(g, t, pico, ataque, caida) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
  }
  function fuenteRuido(t, dur) { const s = ac.createBufferSource(); s.buffer = ruido; s.start(t, Math.random() * 0.5, dur + 0.05); return s; }
  const SONIDOS = {
    bombo(t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
      env(g, t, 1, 0.002, 0.42); o.connect(g).connect(salida); o.start(t); o.stop(t + 0.5);
      const c = fuenteRuido(t, 0.02), gc = ac.createGain(), f = ac.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 1500; env(gc, t, 0.25, 0.001, 0.02); c.connect(f).connect(gc).connect(salida);
    },
    caja(t) {
      const n = fuenteRuido(t, 0.22), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7; env(g, t, 0.7, 0.002, 0.18); n.connect(f).connect(g).connect(salida);
      const o = ac.createOscillator(), go = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
      env(go, t, 0.5, 0.002, 0.1); o.connect(go).connect(salida); o.start(t); o.stop(t + 0.15);
    },
    palmas(t) {
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1250; f.Q.value = 1.1; f.connect(salida);
      [0, 0.011, 0.023, 0.034].forEach((d, k) => { const n = fuenteRuido(t + d, 0.12), g = ac.createGain(); env(g, t + d, k === 3 ? 0.8 : 0.5, 0.001, k === 3 ? 0.14 : 0.01); n.connect(g).connect(f); });
    },
    hihat(t, abierto) {
      const n = fuenteRuido(t, 0.3), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'highpass'; f.frequency.value = 7200; env(g, t, 0.32, 0.001, abierto ? 0.22 : 0.045); n.connect(f).connect(g).connect(salida);
    },
    bajo(t, nota = 0, dur = 0.22) {
      const fr = 55 * Math.pow(2, nota / 12);
      const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = fr; o2.frequency.value = fr / 2;
      f.type = 'lowpass'; f.Q.value = 6; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(140, t + dur);
      env(g, t, 0.55, 0.004, dur); o.connect(f); o2.connect(f); f.connect(g).connect(salida);
      o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
    },
    acorde(t) {
      const f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'lowpass'; f.Q.value = 4; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.35);
      env(g, t, 0.28, 0.005, 0.4); f.connect(g).connect(salida);
      [0, 3, 7, 10].forEach((s) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 220 * Math.pow(2, s / 12); o.detune.value = (Math.random() - 0.5) * 14; o.connect(f); o.start(t); o.stop(t + 0.5); });
    },
    laser(t) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.32);
      env(g, t, 0.16, 0.002, 0.32); o.connect(g).connect(salida); o.start(t); o.stop(t + 0.4);
    },
    drop(t) {
      const n = fuenteRuido(t, 0.9), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(6000, t + 0.75);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.74); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      n.connect(f).connect(g).connect(salida);
      SONIDOS.bombo(t + 0.78); SONIDOS.bajo(t + 0.78, -5, 0.6); SONIDOS.palmas(t + 0.78);
    }
  };

  // =========================================================
  // Laboratorio de sonido
  // =========================================================
  const PISTAS = [
    { id: 'bombo', n: 'Bombo', color: '#FFD400' },
    { id: 'caja', n: 'Caja', color: '#FF4D6D' },
    { id: 'hihat', n: 'Hi-hat', color: '#2BD4FF' },
    { id: 'bajo', n: 'Bajo', color: '#9B7BFF' }
  ];
  const PADS = [
    { id: 'bombo', n: 'Bombo', tecla: '1' }, { id: 'caja', n: 'Caja', tecla: '2' }, { id: 'palmas', n: 'Palmas', tecla: '3' }, { id: 'hihat', n: 'Hi-hat', tecla: '4' },
    { id: 'bajo', n: 'Bajo', tecla: '5' }, { id: 'acorde', n: 'Acorde', tecla: '6' }, { id: 'laser', n: 'Láser', tecla: '7' }, { id: 'drop', n: 'Drop', tecla: '8' }
  ];
  const p16 = (s) => s.split('').map((c) => c === 'x');
  const notas = (arr) => { const r = new Array(16).fill(null); Object.entries(arr).forEach(([k, v]) => (r[k] = v)); return r; };
  const ESTILOS = {
    cumbia: { n: 'Cumbia', bpm: 96, bombo: p16('x.......x.......'), caja: p16('....x.......x...'), hihat: p16('x.xxx.xxx.xxx.xx'), bajo: notas({ 0: 0, 6: 7, 8: 0, 14: 7 }) },
    reggaeton: { n: 'Reggaetón', bpm: 92, bombo: p16('x...x...x...x...'), caja: p16('...x..x....x..x.'), hihat: p16('x.x.x.x.x.x.x.x.'), bajo: notas({ 0: 0, 3: 0, 8: 3, 11: 3 }) },
    house: { n: 'House', bpm: 124, bombo: p16('x...x...x...x...'), caja: p16('....x.......x...'), hihat: p16('..x...x...x...x.'), bajo: notas({ 2: 0, 6: 0, 10: 5, 14: 7 }) },
    trap: { n: 'Trap', bpm: 140, bombo: p16('x......x..x.....'), caja: p16('........x.......'), hihat: p16('x.x.x.xxx.x.xxxx'), bajo: notas({ 0: 0, 7: 0, 10: -2 }) },
    vacio: { n: 'Vacío', bpm: 110, bombo: p16('................'), caja: p16('................'), hihat: p16('................'), bajo: notas({}) }
  };
  let lab = null;

  function patronDeURL(r) {
    try {
      const [b, c, h, bajo, bpm] = String(r).split('.');
      const bits = (hex) => { const n = parseInt(hex, 16); return Array.from({ length: 16 }, (_, i) => !!(n & (1 << (15 - i)))); };
      if (![b, c, h].every((x) => /^[0-9a-f]{4}$/i.test(x)) || !/^[0-9a-z]{16}$/i.test(bajo)) return null;
      return { n: 'Compartido', bpm: Math.max(70, Math.min(170, parseInt(bpm, 10) || 110)), bombo: bits(b), caja: bits(c), hihat: bits(h),
        bajo: bajo.split('').map((ch) => (ch === '0' ? null : parseInt(ch, 36) - 13)) };
    } catch (e) { return null; }
  }
  function patronAURL(p) {
    const hex = (a) => a.reduce((n, on, i) => n | (on ? 1 << (15 - i) : 0), 0).toString(16).padStart(4, '0');
    const bajo = p.bajo.map((n) => (n == null ? '0' : Math.max(1, Math.min(35, n + 13)).toString(36))).join('');
    return `${hex(p.bombo)}.${hex(p.caja)}.${hex(p.hihat)}.${bajo}.${p.bpm}`;
  }
  const copiar = (p) => ({ n: p.n, bpm: p.bpm, bombo: p.bombo.slice(), caja: p.caja.slice(), hihat: p.hihat.slice(), bajo: p.bajo.slice() });

  function vista(main, { params } = {}) {
    document.title = `Laboratorio de sonido | ${S.config.tienda.nombre}`;
    const compartido = params && params.get('r') ? patronDeURL(params.get('r')) : null;
    const pat = copiar(compartido || leer('lab-patron', null) || ESTILOS.reggaeton);
    main.innerHTML = `<div class="lab">
      <header class="lab-cab">
        <h1>Laboratorio de sonido</h1>
        <p>Armá un ritmo con los pads y el secuenciador. Los sonidos los genera tu celular en el momento, sin descargar nada.</p>
      </header>
      <section class="lab-equipo" aria-label="Laboratorio de sonido">
        <div class="lab-marco">
          <div class="lab-marca"><span>Hivetronic</span><span>HL-16</span></div>
          <div class="lab-pantalla"><canvas id="lab-led" aria-hidden="true"></canvas></div>
          <div class="lab-controles">
            <button type="button" class="lab-play" id="lab-play" aria-pressed="false"><span class="lab-play-icono" aria-hidden="true"></span><span class="lab-play-txt">Reproducir</span></button>
            <label class="lab-tempo"><span>Tempo <b id="lab-bpm">${pat.bpm}</b> bpm</span><input type="range" id="lab-tempo" min="70" max="170" value="${pat.bpm}"></label>
          </div>
          <div class="lab-estilos" role="group" aria-label="Estilos">
            ${Object.entries(ESTILOS).map(([k, e]) => `<button type="button" class="lab-tecla" data-estilo="${k}">${esc(e.n)}</button>`).join('')}
          </div>
          <div class="lab-secuencia" id="lab-secuencia">
            ${PISTAS.map((p) => `<div class="lab-pista" style="--c:${p.color}"><span class="lab-pista-n">${p.n}</span><div class="lab-pasos">${Array.from({ length: 16 }, (_, i) => `<button type="button" class="lab-paso ${i % 4 === 0 ? 'tiempo' : ''}" data-pista="${p.id}" data-paso="${i}" aria-label="${p.n}, paso ${i + 1}" aria-pressed="false"></button>`).join('')}</div></div>`).join('')}
          </div>
          <div class="lab-pads" role="group" aria-label="Pads">
            ${PADS.map((p) => `<button type="button" class="lab-pad" data-pad="${p.id}"><i aria-hidden="true"></i><span>${p.n}</span><kbd>${p.tecla}</kbd></button>`).join('')}
          </div>
        </div>
      </section>
      <section class="lab-compartir">
        <div><h2>Compartí tu ritmo</h2><p>Mandale el link a quien quieras: al abrirlo escucha exactamente lo que armaste.</p></div>
        <button type="button" class="boton boton-compra" id="lab-compartir">Compartir mi ritmo</button>
      </section>
      <section class="lab-cta">
        <h2>Ahora escuchalo como se debe.</h2>
        <p>El parlante del celular no llega a los graves. Con un parlante de verdad el bombo se siente en el pecho.</p>
        <div class="lab-cta-botones"><a class="boton boton-compra" href="#/c/parlantes">Ver parlantes</a><a class="boton boton-oro" href="#/black">Vitrina Black</a></div>
        <p class="lab-nota">¿No se escucha? Revisá que el celular no esté en silencio y subí el volumen.</p>
      </section>
    </div>`;

    const pant = crearPantalla($('#lab-led', main), { filas: 16, celda: window.innerWidth < 600 ? 5 : 7 });
    const estado = { pat, sonando: false, paso: 0, proximo: 0, cola: [], timer: 0, raf: 0, x: pant.cols, titulo: textoAColumnas('HIVETRONIC LAB * ARMA TU RITMO'), golpes: {} };
    lab = estado;

    const pintarPasos = () => {
      $$('.lab-paso', main).forEach((b) => {
        const pista = b.dataset.pista, i = +b.dataset.paso;
        const on = pista === 'bajo' ? estado.pat.bajo[i] != null : estado.pat[pista][i];
        b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      });
      $$('.lab-tecla', main).forEach((b) => b.classList.toggle('activa', ESTILOS[b.dataset.estilo].n === estado.pat.n));
    };
    const guardarPatron = () => guardar('lab-patron', estado.pat);
    pintarPasos();

    // Secuenciador con planificación por adelantado (no se atrasa aunque el celular esté ocupado)
    function planificar() {
      const paso16 = 60 / estado.pat.bpm / 4;
      while (estado.proximo < ac.currentTime + 0.12) {
        const i = estado.paso, t = estado.proximo;
        if (estado.pat.bombo[i]) SONIDOS.bombo(t);
        if (estado.pat.caja[i]) SONIDOS.caja(t);
        if (estado.pat.hihat[i]) SONIDOS.hihat(t, i % 8 === 6 && estado.pat.n === 'House');
        if (estado.pat.bajo[i] != null) SONIDOS.bajo(t, estado.pat.bajo[i], paso16 * 1.8);
        estado.cola.push({ i, t });
        estado.paso = (i + 1) % 16;
        estado.proximo += paso16;
      }
    }
    function play() {
      if (!audio()) { window.U.aviso('Tu navegador no permite generar sonido.', { tipo: 'error' }); return; }
      estado.sonando = true; estado.paso = 0; estado.proximo = ac.currentTime + 0.06; estado.cola = [];
      planificar(); estado.timer = setInterval(planificar, 25);
      $('#lab-play', main).setAttribute('aria-pressed', 'true'); $('.lab-play-txt', main).textContent = 'Parar';
      estado.titulo = textoAColumnas(`${estado.pat.n} ${estado.pat.bpm} BPM`); estado.x = pant.cols;
    }
    function stop() {
      estado.sonando = false; clearInterval(estado.timer);
      $('#lab-play', main).setAttribute('aria-pressed', 'false'); $('.lab-play-txt', main).textContent = 'Reproducir';
      $$('.lab-paso.ahora', main).forEach((b) => b.classList.remove('ahora'));
      estado.titulo = textoAColumnas('HIVETRONIC LAB * ARMA TU RITMO'); estado.x = pant.cols;
    }
    estado.parar = () => { stop(); if (estado.raf) cancelAnimationFrame(estado.raf); estado.raf = 0; };

    // Pantalla: texto que corre arriba, marcador de pasos y espectro abajo
    const datos = new Uint8Array(64);
    let ultimoPaso = -1, ultimo = 0;
    function frame(t) {
      estado.raf = 0;
      if (!document.contains(main) || lab !== estado) return;
      const dt = Math.min(0.05, (t - (ultimo || t)) / 1000); ultimo = t;
      if (estado.sonando && ac) {
        while (estado.cola.length && estado.cola[0].t <= ac.currentTime) {
          const { i } = estado.cola.shift();
          if (i !== ultimoPaso) {
            $$('.lab-paso.ahora', main).forEach((b) => b.classList.remove('ahora'));
            $$(`.lab-paso[data-paso="${i}"]`, main).forEach((b) => b.classList.add('ahora'));
            PISTAS.forEach((p) => { const on = p.id === 'bajo' ? estado.pat.bajo[i] != null : estado.pat[p.id][i]; if (on) destellar(p.id === 'hihat' ? 'hihat' : p.id); });
            ultimoPaso = i;
          }
        }
      }
      pant.limpiar();
      estado.x -= dt * 24;
      if (estado.x < -estado.titulo.length) estado.x = pant.cols;
      const xi = Math.floor(estado.x);
      for (let c = 0; c < estado.titulo.length; c++) {
        const px = xi + c; if (px < 0 || px >= pant.cols) continue;
        estado.titulo[c].forEach((on, y) => on && pant.prender(px, y, colorArco(t / 5000 + px / pant.cols * 0.5)));
      }
      // marcador de pasos
      const anchoPaso = pant.cols / 16;
      for (let i = 0; i < 16; i++) {
        const activo = estado.sonando && i === ultimoPaso;
        for (let k = 0; k < Math.max(1, Math.floor(anchoPaso) - 1); k++) pant.prender(Math.floor(i * anchoPaso) + k, 8, activo ? '#FFD400' : (i % 4 === 0 ? '#5B4BA8' : '#2E2860'), activo ? 1 : 0.8);
      }
      // espectro
      if (analizador) analizador.getByteFrequencyData(datos);
      const barras = Math.floor(pant.cols / 2);
      for (let b = 0; b < barras; b++) {
        const v = analizador ? datos[Math.floor(b / barras * 40)] / 255 : 0;
        const h = Math.round(v * 6);
        for (let y = 0; y < h; y++) pant.prender(b * 2, 15 - y, y > 4 ? '#FF4D6D' : y > 2 ? '#FFD400' : '#2BD4FF');
      }
      pant.dibujar();
      if (!reducir || estado.sonando) estado.raf = requestAnimationFrame(frame);
    }
    estado.raf = requestAnimationFrame(frame);
    const reanudar = () => { if (!estado.raf) estado.raf = requestAnimationFrame(frame); };

    function destellar(id) {
      const pad = main.querySelector(`.lab-pad[data-pad="${id}"]`);
      if (!pad) return;
      pad.classList.remove('golpe'); void pad.offsetWidth; pad.classList.add('golpe');
    }
    function tocarPad(id) {
      if (!audio()) return;
      const t = ac.currentTime + 0.005;
      if (id === 'bajo') SONIDOS.bajo(t, 0, 0.35); else if (id === 'hihat') SONIDOS.hihat(t, false); else SONIDOS[id](t);
      destellar(id); reanudar();
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { /* nada */ }
    }

    main.addEventListener('click', (e) => {
      const paso = e.target.closest('.lab-paso');
      if (paso) {
        const pista = paso.dataset.pista, i = +paso.dataset.paso;
        if (pista === 'bajo') estado.pat.bajo[i] = estado.pat.bajo[i] == null ? 0 : null;
        else estado.pat[pista][i] = !estado.pat[pista][i];
        if (estado.pat.n !== 'Propio') estado.pat.n = 'Propio';
        pintarPasos(); guardarPatron();
        if (!estado.sonando && audio()) { const t = ac.currentTime + 0.005; const on = pista === 'bajo' ? estado.pat.bajo[i] != null : estado.pat[pista][i]; if (on) (pista === 'bajo' ? SONIDOS.bajo(t, 0) : SONIDOS[pista](t)); }
        return;
      }
      const est = e.target.closest('[data-estilo]');
      if (est) {
        estado.pat = copiar(ESTILOS[est.dataset.estilo]);
        $('#lab-tempo', main).value = estado.pat.bpm; $('#lab-bpm', main).textContent = estado.pat.bpm;
        pintarPasos(); guardarPatron();
        if (estado.sonando) { estado.titulo = textoAColumnas(`${estado.pat.n} ${estado.pat.bpm} BPM`); estado.x = pant.cols; }
        else play();
        reanudar();
        return;
      }
      if (e.target.closest('#lab-play')) { if (estado.sonando) stop(); else play(); reanudar(); return; }
      if (e.target.closest('#lab-compartir')) { compartir(); }
    });
    main.addEventListener('pointerdown', (e) => {
      const pad = e.target.closest('.lab-pad');
      if (pad) { e.preventDefault(); tocarPad(pad.dataset.pad); }
    });
    main.addEventListener('keydown', (e) => {
      const pad = e.target.closest('.lab-pad');
      if (pad && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tocarPad(pad.dataset.pad); }
    });
    $('#lab-tempo', main).addEventListener('input', (e) => {
      estado.pat.bpm = +e.target.value; $('#lab-bpm', main).textContent = estado.pat.bpm; guardarPatron();
    });
    const teclas = (e) => {
      if (lab !== estado || e.target.closest('input, textarea, select')) return;
      const pad = PADS.find((p) => p.tecla === e.key);
      if (pad) tocarPad(pad.id);
      if (e.key === ' ' && e.target === document.body) { e.preventDefault(); if (estado.sonando) stop(); else play(); reanudar(); }
    };
    document.addEventListener('keydown', teclas);
    estado.soltarTeclas = () => document.removeEventListener('keydown', teclas);

    async function compartir() {
      const url = `${location.origin}${location.pathname}#/lab?r=${patronAURL(estado.pat)}`;
      const texto = 'Armé este ritmo en el Laboratorio de sonido de Hivetronic. Escuchalo:';
      try {
        if (navigator.share) { await navigator.share({ title: 'Mi ritmo', text: texto, url }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      window.open(`https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`, '_blank', 'noopener');
    }
  }

  function salir() {
    if (lab) { try { lab.parar(); lab.soltarTeclas && lab.soltarTeclas(); } catch (e) { /* nada */ } lab = null; }
    if (cartel) { try { cartel.parar(); } catch (e) { /* nada */ } cartel = null; }
  }

  // pixeles: para reutilizar la pantalla de LEDs (crearPantalla(canvas, { filas, celda }) y textoAColumnas(texto)); audio(): AudioContext compartido
  window.Lab = { vista, salir, tickerHTML, iniciarTicker, pixeles: { crearPantalla, textoAColumnas, colorArco }, audio, sonidos: SONIDOS };
})();
