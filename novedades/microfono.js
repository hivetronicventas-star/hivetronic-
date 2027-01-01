/* novedades/microfono.js — 2027-01-01 — "¿Cómo se te escucha?" en las fichas de micrófonos.
   Idea tomada de Elgato (elgato.com: Clipguard —lo que satura no se arregla después—, el asistente que te pide hablar
   5 s a tu volumen normal, el anillo de luz del dial y probar nivel y ruido antes de la llamada). Con permiso y sin
   mandar nada: anillo de LEDs, aviso de saturación, 5 s hablando (y escucharte) y 3 s de silencio para el ruido. */
(function () {
'use strict';
try {
  const N = (window.Novedades = window.Novedades || {});
  N.modulos = N.modulos || {};
  const S = window.Store;
  if (!S) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const esMic = (p) => !!p && p.categoria === 'computacion' && (p.subcategoria === 'microfonos' || /micr[oó]fono/i.test(p.nombre || ''));
  const MIN = -60, SEG = 30;
  const zona = (db) => (db < -55 ? 'calma' : db < -42 ? 'bajo' : db < -18 ? 'bien' : db < -6 ? 'fuerte' : 'alto');
  const ESTADO = { calma: 'Silencio', bajo: 'Bajo', bien: 'Bien', fuerte: 'Fuerte', alto: 'Al límite' };
  const dB = (n) => (n <= -89 ? '—' : (Math.round(n) < 0 ? '−' : '') + Math.abs(Math.round(n)) + ' dB');
  const poner = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const aDb = (x) => 20 * Math.log10(Math.max(x, 0.00003));
  const pct = (arr, q) => { if (!arr.length) return -90; const a = arr.slice().sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * (a.length - 1)))]; };
  const ico = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + d + '</svg>';
  const MARCA = { si: ico('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), ojo: ico('<path d="M12 6v7.5M12 18h.01"/>'), no: ico('<path d="m6.5 6.5 11 11m0-11-11 11"/>') };
  const MIC = ico('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>');

  function anillo() {
    let s = '';
    for (let i = 0; i < SEG; i++) {
      const a = (135 + (i * 270) / (SEG - 1)) * Math.PI / 180;
      const c = Math.cos(a), n = Math.sin(a);
      const db = MIN + ((i + 1) * -MIN) / SEG;
      s += `<line class="nv-mic-led nv-mic-z-${zona(db - 0.01) === 'calma' ? 'bajo' : zona(db - 0.01)}" x1="${(100 + 73 * c).toFixed(1)}" y1="${(100 + 73 * n).toFixed(1)}" x2="${(100 + 89 * c).toFixed(1)}" y2="${(100 + 89 * n).toFixed(1)}"/>`;
    }
    return `<svg class="nv-mic-anillo" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${s}<text x="44" y="182">−60</text><text x="156" y="182">0</text></svg>`;
  }

  function html(p) {
    const specs = p.especificaciones || {};
    const todo = [p.nombre].concat(Object.keys(specs).map((k) => specs[k])).join(' ');
    const corbatero = /corbater/i.test(todo);
    const tipoC = /tipo\s*c\b|usb-?c\b/i.test(todo);
    const llegue = tipoC
      ? 'Según la ficha se conecta por tipo C: cuando te llegue, enchufalo al celu, elegilo en «Micrófono» y probalo acá.'
      : 'Cuando te llegue, conectalo, elegilo en «Micrófono» y probalo acá.';
    const distancia = corbatero
      ? 'Prendelo en la ropa, en el medio del pecho, a un palmo de la boca, y que no roce con la tela ni con el pelo.'
      : 'Ponelo entre 5 y 20 cm de la boca y apuntado a vos: más cerca suena con más cuerpo y entra menos ruido; demasiado cerca, retumba.';
    return `
<header class="nv-mic-cab">
<p class="nv-mic-chip">${MIC}Probalo</p>
<h2 id="nv-mic-t">¿Cómo se te escucha?</h2>
<p>Probá el micrófono de tu celu o de tu compu: el nivel de tu voz, si satura y cuánto ruido de fondo entra. ${esc(llegue)}</p>
</header>
<div class="nv-mic-panel" data-z="calma">
<div class="nv-mic-dial">
          ${anillo()}
<div class="nv-mic-centro" aria-hidden="true"><b class="nv-mic-db">—</b><span class="nv-mic-est">Apagado</span></div>
<span class="nv-mic-sat" aria-hidden="true">SAT</span>
</div>
<div class="nv-mic-lado">
<canvas class="nv-mic-hist" aria-hidden="true"></canvas>
<p class="nv-mic-leyenda" aria-hidden="true"><span class="nv-mic-z-bajo">Bajo</span><span class="nv-mic-z-bien">Bien</span><span class="nv-mic-z-fuerte">Fuerte</span><span class="nv-mic-z-alto">Satura</span></p>
<div class="nv-mic-ctrl">
<button type="button" class="nv-mic-on" aria-pressed="false">${MIC}<span>Activar el micrófono</span></button>
<label class="nv-mic-ent" hidden><span>Micrófono</span><select></select></label>
</div>
<p class="nv-mic-linea" role="status">Te va a pedir permiso. El sonido queda en esta página.</p>
</div>
</div>
<div class="nv-mic-pruebas">
<article class="nv-mic-prueba" data-k="voz">
<h3><span aria-hidden="true">1</span>Hablá 5 segundos</h3>
<p>Como en una llamada, a tu volumen normal. Después te podés escuchar.</p>
<button type="button" class="nv-mic-ir" data-k="voz"><span>Empezar</span><i class="nv-mic-barra" aria-hidden="true"><i></i></i></button>
<div class="nv-mic-res" hidden></div>
</article>
<article class="nv-mic-prueba" data-k="ruido">
<h3><span aria-hidden="true">2</span>Silencio 3 segundos</h3>
<p>Sin hablar, para medir cuánto ruido de fondo entra.</p>
<button type="button" class="nv-mic-ir" data-k="ruido"><span>Empezar</span><i class="nv-mic-barra" aria-hidden="true"><i></i></i></button>
<div class="nv-mic-res" hidden></div>
</article>
<div class="nv-mic-margen" hidden></div>
</div>
<div class="nv-mic-tips">
<h3>Para que se te escuche mejor</h3>
<ul>
<li>${esc(distancia)}</li>
<li>Si se escucha el teclado o un zumbido, acercá el micrófono a la boca: tu voz sube y el ruido queda igual.</li>
<li>Si las P y las B golpean, hablá un poquito de costado al micrófono.</li>
<li>En las llamadas, con auriculares no hay eco. Probá antes de empezar, no en el medio.</li>
</ul>
</div>
<p class="nv-mic-nota">Los dB son de referencia: 0 dB es lo máximo que entra antes de saturar. Se mide sin la limpieza automática de las llamadas y cada equipo suena distinto, así que sirve para comparar en el mismo celu o compu. No se guarda ni se manda nada: la grabación se borra al salir de la ficha.</p>
<p class="visualmente-oculto nv-mic-vivo" aria-live="polite"></p>`;
  }

  // ---------- Estado (una ficha a la vez) ----------
  let st = null;
  const nuevo = (caja) => ({ caja, on: false, stream: null, ctx: null, src: null, an: null, sink: null, buf: null, raf: 0, t: 0,
    disp: -90, hold: -90, holdT: 0, satT: 0, ultClip: 0, hist: [], histT: 0, prueba: null, voz: null, ruido: null, rec: null, url: null, pedido: 0 });

  function decir(m) { const v = st && st.caja.querySelector('.nv-mic-vivo'); if (v) { v.textContent = ''; setTimeout(() => { v.textContent = m; }, 60); } }
  function linea(m, err) { const l = st && st.caja.querySelector('.nv-mic-linea'); if (l) { l.textContent = m; l.classList.toggle('nv-mic-err', !!err); } }

  async function encender(devId) {
    const yo = st, md = navigator.mediaDevices;
    if (!window.isSecureContext || !md || !md.getUserMedia) { linea('Este navegador no deja usar el micrófono acá. Probá con Chrome o Safari actualizados.', true); return false; }
    // El AudioContext del Lab se despierta dentro del toque
    let ctx = null;
    try { ctx = window.Lab && window.Lab.audio(); if (ctx && ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; }
    if (!ctx) { linea('Este navegador no deja medir el sonido.', true); return false; }
    const pedido = ++yo.pedido;
    linea('Esperando el permiso del micrófono…');
    let stream;
    try {
      stream = await md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, deviceId: devId ? { exact: devId } : undefined }, video: false });
    } catch (e) {
      if (st !== yo || pedido !== yo.pedido) return false;
      const n = e && e.name;
      linea(n === 'NotAllowedError' || n === 'SecurityError'
        ? 'No hay permiso para el micrófono. Permitilo en el aviso del navegador (o tocando el candado, al lado de la dirección) y volvé a tocar «Activar».'
        : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No encontramos un micrófono conectado.'
          : n === 'NotReadableError' ? 'El micrófono lo está usando otra app. Cerrala y probá de nuevo.' : 'No pudimos abrir el micrófono. Probá de nuevo.', true);
      return false;
    }
    if (st !== yo || pedido !== yo.pedido || !yo.caja.isConnected) { stream.getTracks().forEach((t) => t.stop()); return false; }
    cortar();
    yo.stream = stream; yo.ctx = ctx;
    try {
      yo.src = ctx.createMediaStreamSource(stream);
      yo.an = ctx.createAnalyser(); yo.an.fftSize = 2048; yo.an.smoothingTimeConstant = 0;
      yo.sink = ctx.createGain(); yo.sink.gain.value = 0; // nada sale por el parlante
      yo.src.connect(yo.an); yo.an.connect(yo.sink); yo.sink.connect(ctx.destination);
      yo.buf = new Float32Array(yo.an.fftSize);
    } catch (e) { stream.getTracks().forEach((t) => t.stop()); yo.stream = null; linea('No pudimos medir el micrófono en este navegador.', true); return false; }
    yo.on = true;
    const tr = stream.getAudioTracks()[0], b = yo.caja.querySelector('.nv-mic-on');
    b.setAttribute('aria-pressed', 'true'); b.querySelector('span').textContent = 'Apagar el micrófono';
    yo.caja.querySelector('.nv-mic-panel').classList.add('nv-mic-vivo-on');
    linea('Encendido' + (tr && tr.label ? ': «' + tr.label + '»' : '') + '. Hablá y mirá el anillo.');
    entradas(tr);
    yo.t = performance.now();
    yo.raf = requestAnimationFrame(bucle);
    return true;
  }

  async function entradas(tr) {
    const yo = st;
    try {
      const lista = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId !== 'communications');
      if (st !== yo) return;
      const lab = yo.caja.querySelector('.nv-mic-ent');
      if (lista.length < 2) { lab.hidden = true; return; }
      const actual = tr && tr.getSettings ? tr.getSettings().deviceId : '';
      lab.querySelector('select').innerHTML = lista.map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === actual ? ' selected' : ''}>${esc(d.label || 'Micrófono ' + (i + 1))}</option>`).join('');
      lab.hidden = false;
    } catch (e) { /* sin lista: queda el de siempre */ }
  }

  // Corta el micrófono y el audio (sin tocar los resultados)
  function cortar() {
    if (!st) return;
    if (st.raf) cancelAnimationFrame(st.raf); st.raf = 0;
    if (st.rec && st.rec.state !== 'inactive') { try { st.rec.stop(); } catch (e) { /* nada */ } }
    if (st.stream) st.stream.getTracks().forEach((t) => t.stop());
    [st.src, st.an, st.sink].forEach((n) => { try { n && n.disconnect(); } catch (e) { /* nada */ } });
    st.stream = st.src = st.an = st.sink = null;
  }

  function apagar(msg) {
    if (!st) return;
    st.pedido++;
    const habia = st.on || st.prueba;
    cortar();
    st.on = false; st.disp = st.hold = -90; st.hist = [];
    if (st.prueba) { const k = st.prueba.k; st.prueba = null; reiniciarBoton(k); }
    const c = st.caja, b = c.querySelector('.nv-mic-on'), pan = c.querySelector('.nv-mic-panel');
    b.setAttribute('aria-pressed', 'false'); b.querySelector('span').textContent = 'Activar el micrófono';
    pan.classList.remove('nv-mic-vivo-on', 'nv-mic-satura'); pan.dataset.z = 'calma';
    c.querySelectorAll('.nv-mic-led').forEach((l) => l.classList.remove('on', 'pk'));
    c.querySelector('.nv-mic-db').textContent = '—'; c.querySelector('.nv-mic-est').textContent = 'Apagado';
    dibujarHist();
    if (habia && msg) linea(msg);
  }

  // ---------- Medición ----------
  function bucle(ahora) {
    const yo = st;
    if (!yo || !yo.on || !yo.caja.isConnected) return;
    yo.raf = requestAnimationFrame(bucle);
    const dt = Math.min(0.1, (ahora - yo.t) / 1000); yo.t = ahora;
    yo.an.getFloatTimeDomainData(yo.buf);
    let sum = 0, pico = 0, rec = 0;
    for (let i = 0; i < yo.buf.length; i++) { const x = yo.buf[i], a = x < 0 ? -x : x; sum += x * x; if (a > pico) pico = a; if (a >= 0.985) rec++; }
    const rms = aDb(Math.sqrt(sum / yo.buf.length)), pk = aDb(pico);
    let satura = false;
    if (rec >= 3 && ahora - yo.ultClip > 250) { yo.ultClip = ahora; yo.satT = ahora; satura = true; }
    yo.disp = rms > yo.disp ? yo.disp + (rms - yo.disp) * 0.7 : Math.max(rms, yo.disp - 26 * dt);
    if (pk >= yo.hold) { yo.hold = pk; yo.holdT = ahora; } else if (ahora - yo.holdT > 1000) yo.hold = Math.max(-90, yo.hold - 20 * dt);
    if (ahora - yo.histT > 33) { yo.histT = ahora; yo.hist.push([rms, satura || rec >= 3]); if (yo.hist.length > 120) yo.hist.shift(); dibujarHist(); }
    const pr = yo.prueba;
    if (pr) {
      pr.f.push(rms); pr.pk = Math.max(pr.pk, pk); pr.o.push([pico, rms, rec >= 3]);
      if (satura) pr.clips++;
      const x = Math.min(1, (ahora - pr.t0) / pr.dur);
      pr.barra.style.transform = 'scaleX(' + x.toFixed(3) + ')';
      const queda = Math.ceil((pr.dur - (ahora - pr.t0)) / 1000);
      if (queda !== pr.queda) { pr.queda = queda; pr.txt.textContent = (pr.k === 'voz' ? 'Hablá… ' : 'Silencio… ') + Math.max(0, queda) + ' s'; }
      if (x >= 1) terminar();
    }
    pintar(ahora);
  }

  function pintar(ahora) {
    const c = st.caja;
    if (reducir() && ahora - (st.ultPint || 0) < 80) return; // menos parpadeo con movimiento reducido
    st.ultPint = ahora;
    const leds = st.leds || (st.leds = [...c.querySelectorAll('.nv-mic-led')]);
    const pkI = Math.round(((st.hold - MIN) / -MIN) * SEG) - 1;
    leds.forEach((l, i) => {
      const db = MIN + ((i + 1) * -MIN) / SEG;
      const on = st.disp >= db - 2;
      if (l.classList.contains('on') !== on) l.classList.toggle('on', on);
      const esPk = i === pkI && !on && st.hold > MIN;
      if (l.classList.contains('pk') !== esPk) l.classList.toggle('pk', esPk);
    });
    const sat = ahora - st.satT < 1500;
    const z = sat ? 'alto' : zona(st.disp);
    const pan = c.querySelector('.nv-mic-panel');
    if (pan.dataset.z !== z) pan.dataset.z = z;
    pan.classList.toggle('nv-mic-satura', sat);
    poner(c.querySelector('.nv-mic-db'), dB(st.disp));
    poner(c.querySelector('.nv-mic-est'), sat ? '¡Satura!' : ESTADO[z]);
  }

  function lienzo(cv) {
    const cx = cv && cv.getContext && cv.getContext('2d');
    if (!cx) return null;
    const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, h);
    return { cx, w, h };
  }
  function dibujarHist() {
    const L = lienzo(st && st.caja.querySelector('.nv-mic-hist'));
    if (!L) return;
    const { cx, w, h } = L;
    const y = (db) => h - ((Math.max(MIN, Math.min(0, db)) - MIN) / -MIN) * (h - 4);
    cx.strokeStyle = 'rgba(220, 214, 255, .18)'; cx.lineWidth = 1; cx.setLineDash([3, 4]);
    [-42, -18, -6].forEach((d) => { cx.beginPath(); cx.moveTo(0, Math.round(y(d)) + 0.5); cx.lineTo(w, Math.round(y(d)) + 0.5); cx.stroke(); });
    cx.setLineDash([]);
    const n = 120, bw = w / n;
    st.hist.forEach(([db, sat], i) => {
      const x = w - (st.hist.length - i) * bw;
      const z = sat ? 'alto' : zona(db);
      if (z === 'calma' && !sat) return;
      cx.fillStyle = COLOR[z];
      const yy = sat ? 2 : y(db);
      cx.fillRect(x, yy, Math.max(1, bw - 1), h - yy);
    });
  }
  const COLOR = { calma: '#8F7BFF', bajo: '#8F7BFF', bien: '#FFD400', fuerte: '#FF8A3D', alto: '#FF2B4E' };

  // ---------- Las dos pruebas ----------
  async function empezar(k) {
    if (!st || st.prueba) return;
    if (!st.on && !(await encender())) return;
    if (!st || !st.on) return;
    const btn = st.caja.querySelector(`.nv-mic-ir[data-k="${k}"]`);
    btn.classList.add('nv-mic-corre');
    st.caja.querySelectorAll('.nv-mic-ir').forEach((b) => { b.disabled = true; });
    const pr = { k, t0: performance.now(), dur: k === 'voz' ? 5000 : 3000, f: [], o: [], pk: -90, clips: 0, queda: -1, barra: btn.querySelector('.nv-mic-barra i'), txt: btn.querySelector('span') };
    st.prueba = pr;
    decir(k === 'voz' ? 'Hablá durante 5 segundos.' : 'Quedate en silencio 3 segundos.');
    if (k === 'voz' && window.MediaRecorder) {
      try {
        const trozos = [], yo = st;
        const rec = new MediaRecorder(st.stream);
        rec.ondataavailable = (e) => { if (e.data && e.data.size) trozos.push(e.data); };
        rec.onstop = () => {
          if (st !== yo || !yo.caja.isConnected || !pr.listo || !trozos.length) return;
          if (yo.url) URL.revokeObjectURL(yo.url);
          yo.url = URL.createObjectURL(new Blob(trozos, { type: rec.mimeType || 'audio/webm' }));
          const a = yo.caja.querySelector('.nv-mic-prueba[data-k="voz"] audio');
          const b = yo.caja.querySelector('.nv-mic-oir');
          if (a && b) { a.src = yo.url; b.hidden = false; }
        };
        rec.start();
        st.rec = rec;
      } catch (e) { st.rec = null; }
    }
  }

  function reiniciarBoton(k) {
    if (!st) return;
    st.caja.querySelectorAll('.nv-mic-ir').forEach((b) => { b.disabled = false; });
    const btn = st.caja.querySelector(`.nv-mic-ir[data-k="${k}"]`);
    btn.classList.remove('nv-mic-corre');
    btn.querySelector('span').textContent = 'Probar de nuevo';
    btn.querySelector('.nv-mic-barra i').style.transform = '';
  }

  function terminar() {
    const pr = st.prueba;
    st.prueba = null;
    pr.listo = true;
    if (st.rec && st.rec.state !== 'inactive') { try { st.rec.stop(); } catch (e) { /* nada */ } }
    st.rec = null;
    reiniciarBoton(pr.k);
    const res = pr.k === 'voz' ? analizarVoz(pr) : analizarRuido(pr);
    if (pr.k === 'voz') st.voz = res; else st.ruido = res;
    mostrar(pr, res);
    margen();
  }

  function analizarVoz(pr) {
    const umbral = st.ruido ? Math.max(-58, st.ruido.db + 8) : -56;
    const act = pr.f.filter((d) => d > umbral);
    const voz = pct(act, 0.8);
    const R = (e, t, x, db) => ({ db: db == null ? voz : db, pk: pr.pk, clips: pr.clips, e, t, x });
    if (pr.clips > 0) return R('no', `Saturó ${pr.clips === 1 ? 'una vez' : pr.clips + ' veces'}`, 'Esos picos se recortan y el sonido se rompe; eso no se arregla después. Alejá un poco el micrófono o bajale el volumen de entrada.');
    if (act.length < pr.f.length * 0.12) return R('no', 'Casi no te escuchamos', 'Fijate que esté elegido el micrófono correcto y que no esté silenciado, y probá de nuevo más cerca.', -90);
    if (voz < -40) return R('ojo', 'Se te escucha bajo', 'Acercá el micrófono a la boca o subile el volumen de entrada. Lejos de la boca, también entra más ruido de la pieza.');
    if (voz > -12 || pr.pk > -1.5) return R('ojo', 'Fuerte, al límite', 'No saturó, pero quedó cerca: si te reís o levantás la voz, se va a recortar. Alejalo un poco.');
    return R('si', 'Se te escucha bien', 'Tu voz quedó en la zona buena y sin saturar.');
  }

  function analizarRuido(pr) {
    const med = pct(pr.f, 0.5), max = pct(pr.f, 0.98);
    const golpe = max - med > 20 ? ' En el medio hubo un ruido fuerte (un golpe, una tecla o alguien que habló): si fue sin querer, probá de nuevo.' : '';
    const R = (e, t, x) => ({ db: med, e, t, x: x + golpe });
    if (med < -60) return R('si', 'Casi no entra ruido', 'El fondo está muy silencioso.');
    if (med < -48) return R('si', 'Ruido bajo', 'Lo normal en una pieza tranquila.');
    if (med < -38) return R('ojo', 'Se escucha el ambiente', 'Ventilador, heladera, tele o la calle. Acercá el micrófono a la boca: tu voz sube y el ruido queda igual.');
    return R('no', 'Mucho ruido de fondo', 'Va a competir con tu voz. Buscá un lugar más tranquilo o acercá el micrófono a la boca.');
  }

  function mostrar(pr, r) {
    const box = st.caja.querySelector(`.nv-mic-prueba[data-k="${pr.k}"] .nv-mic-res`);
    const datos = pr.k === 'voz'
      ? [['Tu voz', dB(r.db)], ['Pico', dB(Math.min(0, r.pk))], ['Saturó', r.clips ? r.clips + (r.clips === 1 ? ' vez' : ' veces') : 'No']]
      : [['Ruido de fondo', r.db < -80 ? 'Casi nada' : dB(r.db)]];
    box.dataset.e = r.e;
    box.innerHTML = `<p class="nv-mic-ver"><i>${MARCA[r.e]}</i><b>${esc(r.t)}</b></p><p>${esc(r.x)}</p>
      <dl class="nv-mic-datos">${datos.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      ${pr.k === 'voz' ? '<canvas class="nv-mic-onda" aria-hidden="true"></canvas><button type="button" class="nv-mic-oir" hidden aria-pressed="false">▶ Escuchate</button><audio preload="auto" hidden></audio>' : ''}`;
    box.hidden = false;
    if (pr.k === 'voz') onda(box.querySelector('.nv-mic-onda'), pr.o);
    decir(r.t + '. ' + r.x);
  }

  function onda(cv, o) {
    const L = lienzo(cv);
    if (!L || !o.length) return;
    const { cx, w, h } = L;
    const n = Math.min(o.length, Math.floor(w / 3));
    const paso = o.length / n, mid = h / 2;
    for (let i = 0; i < n; i++) {
      let pk = 0, rms = -90, sat = false;
      for (let j = Math.floor(i * paso); j < Math.floor((i + 1) * paso); j++) { pk = Math.max(pk, o[j][0]); rms = Math.max(rms, o[j][1]); sat = sat || o[j][2]; }
      const a = Math.max(1, ((Math.max(MIN, Math.min(0, aDb(pk))) - MIN) / -MIN) * (mid - 2));
      cx.fillStyle = sat ? COLOR.alto : COLOR[zona(rms)];
      cx.fillRect(i * 3, mid - a, 2, a * 2);
    }
  }

  function margen() {
    const m = st.caja.querySelector('.nv-mic-margen');
    if (!st.voz || !st.ruido || st.voz.db <= -89) { m.hidden = true; return; }
    const d = Math.round(st.voz.db - st.ruido.db);
    const e = d >= 30 ? 'si' : d >= 20 ? 'ojo' : 'no';
    const t = e === 'si' ? 'Tu voz se despega bien del ruido' : e === 'ojo' ? 'Se entiende, pero el ruido se nota' : 'El ruido compite con tu voz';
    m.dataset.e = e;
    m.innerHTML = `<p><b>${d} dB</b> entre tu voz y el ruido de fondo</p><span class="nv-mic-regla" aria-hidden="true"><i style="width:${Math.max(4, Math.min(100, (d / 45) * 100)).toFixed(0)}%"></i><em style="left:44.4%"></em><em style="left:66.7%"></em></span><p class="nv-mic-ver"><i>${MARCA[e]}</i>${t}</p>`;
    m.hidden = false;
  }

  // ---------- Armado ----------
  function montar(vista, id) {
    const p = S.producto(id);
    if (!esMic(p) || vista.querySelector('.nv-mic')) return;
    const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.ficha');
    if (!ref) return;
    const caja = document.createElement('section');
    caja.className = 'nv-mic';
    caja.setAttribute('aria-labelledby', 'nv-mic-t');
    caja.innerHTML = html(p);
    ref.insertAdjacentElement('afterend', caja);
    if (st) apagar();
    if (st && st.url) URL.revokeObjectURL(st.url);
    st = nuevo(caja);
    caja.querySelector('.nv-mic-on').addEventListener('click', () => {
      if (st.on || st.stream) apagar('Micrófono apagado.');
      else encender();
    });
    caja.querySelector('.nv-mic-ent select').addEventListener('change', (e) => {
      if (st.prueba) return;
      cortar(); st.on = false;
      encender(e.target.value);
    });
    caja.querySelector('.nv-mic-pruebas').addEventListener('click', (e) => {
      const ir = e.target.closest('.nv-mic-ir');
      if (ir && !ir.disabled) { empezar(ir.dataset.k); return; }
      const oir = e.target.closest('.nv-mic-oir');
      if (!oir) return;
      const a = oir.parentNode.querySelector('audio');
      if (!a) return;
      if (!a.paused) { a.pause(); a.currentTime = 0; return; }
      // Mientras te escuchás, el micrófono se apaga
      if (st.on) apagar('Apagamos el micrófono mientras te escuchás.');
      const p2 = a.play();
      if (p2 && p2.catch) p2.catch(() => linea('No se pudo reproducir la grabación en este navegador.', true));
    });
    const oir = (e) => { const b = caja.querySelector('.nv-mic-oir'), on = e.type === 'play'; if (b) { b.textContent = on ? '■ Parar' : '▶ Escuchate'; b.setAttribute('aria-pressed', String(on)); } };
    ['play', 'pause', 'ended'].forEach((t) => caja.addEventListener(t, oir, true));
    dibujarHist();
  }

  document.addEventListener('visibilitychange', () => { if (st && document.hidden) apagar('Apagamos el micrófono porque saliste de la página.'); });
  window.addEventListener('pagehide', () => { if (st) apagar(); });

  N.modulos.microfono = {
    vista(d) {
      try {
        const partes = (d && d.partes) || [];
        if (st && (!st.caja.isConnected || partes[0] !== 'p')) { apagar(); if (st.url) { URL.revokeObjectURL(st.url); st.url = null; } }
        if (partes[0] !== 'p' || !d.vista) return;
        montar(d.vista, partes[1]);
      } catch (err) { console.warn('Micrófono:', err); }
    }
  };
} catch (err) { console.warn('Micrófono:', err); }
})();
