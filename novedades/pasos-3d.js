/* novedades/pasos-3d.js — 2027-01-02 — "¿De dónde vienen los pasos?" en fichas de auriculares gamer (idea: Razer THX Spatial
   Audio, sonido posicional en 360° y perfiles para competir). Radar con pasos en 3D (Web Audio con HRTF, sin archivos) que se
   mueven tocando el radar, juego de 6 rondas, partida de fondo y "modo competitivo" (ecualizador). No graba ningún auricular. */
(function () {
  'use strict';
  try {
    const U = window.U, S = window.Store;
    const esc = (s) => U.esc(s);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const DIRS = ['Adelante', 'Adelante a la derecha', 'Derecha', 'Atrás a la derecha', 'Atrás', 'Atrás a la izquierda', 'Izquierda', 'Adelante a la izquierda'];
    const DESDE = ['de adelante', 'de adelante a la derecha', 'de la derecha', 'de atrás a la derecha', 'de atrás', 'de atrás a la izquierda', 'de la izquierda', 'de adelante a la izquierda'];
    const RONDAS = 6, CLAVE = 'nv-p3-mejor', RADIO = 41.25; // el anillo de afuera, en % del ancho del radar
    const aplica = (p) => !!p && p.categoria === 'auriculares' && (p.subcategoria === 'gamer' || /gamer/i.test(p.nombre || ''));
    const leer = () => { try { return Number(localStorage.getItem(CLAVE)) || 0; } catch (e) { return 0; } };
    const guardar = (n) => { try { localStorage.setItem(CLAVE, String(n)); } catch (e) { /* nada */ } };
    let actual = null;

    // =========================== Sonido ===========================
    function Motor() {
      let ac = window.Lab && typeof window.Lab.audio === 'function' ? window.Lab.audio() : null;
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
      if (ac.state === 'suspended') ac.resume();
      const sr = ac.sampleRate, ahora = () => ac.currentTime;
      const bus = ac.createGain();
      const graves = ac.createBiquadFilter(); graves.type = 'lowshelf'; graves.frequency.value = 280; graves.gain.value = 0;
      const medios = ac.createBiquadFilter(); medios.type = 'peaking'; medios.frequency.value = 2600; medios.Q.value = 0.8; medios.gain.value = 0;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.25;
      const salida = ac.createGain(); salida.gain.value = 0;
      const ana = ac.createAnalyser(); ana.fftSize = 1024; ana.smoothingTimeConstant = 0.55;
      bus.connect(graves); graves.connect(medios); medios.connect(ana); ana.connect(comp); comp.connect(salida); salida.connect(ac.destination);

      const blanco = ac.createBuffer(1, sr, sr);
      { const d = blanco.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const marron = ac.createBuffer(1, sr * 2, sr);
      { const d = marron.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = (u + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.5; } }

      function env(dest, t, pico, dur) {
        const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        g.connect(dest); return g;
      }
      function rafaga(dest, t, dur, tipo, f, q, pico) {
        const s = ac.createBufferSource(), fi = ac.createBiquadFilter();
        s.buffer = blanco; fi.type = tipo; fi.frequency.value = f; fi.Q.value = q;
        s.connect(fi); fi.connect(env(dest, t, pico, dur)); s.start(t, Math.random() * 0.7, dur + 0.05);
      }
      function tono(dest, t, f0, f1, dur, pico) {
        const o = ac.createOscillator();
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        o.connect(env(dest, t, pico, dur)); o.start(t); o.stop(t + dur + 0.05);
      }

      // Pasos (taco, punta y piedritas) por un panner HRTF, el "oído estándar" del navegador
      const pan = ac.createPanner();
      pan.panningModel = 'HRTF'; pan.distanceModel = 'inverse'; pan.refDistance = 1; pan.maxDistance = 40; pan.rolloffFactor = 1.1;
      const gp = ac.createGain(); gp.gain.value = 0.9; gp.connect(pan); pan.connect(bus);
      function paso(t) {
        const v = 0.85 + Math.random() * 0.3, f = 1 + (Math.random() - 0.5) * 0.2;
        rafaga(gp, t, 0.05, 'bandpass', 1700 * f, 0.9, 0.9 * v);
        tono(gp, t, 110, 60, 0.06, 0.25 * v);
        rafaga(gp, t + 0.075, 0.04, 'bandpass', 2600 * f, 1.1, 0.6 * v);
        rafaga(gp, t + 0.08, 0.09, 'highpass', 3800, 0.7, 0.15 * v);
      }

      // Partida de fondo: colchón grave, explosiones y tiros, casi todo debajo de 1 kHz
      const gb = ac.createGain(); gb.gain.value = 0; gb.connect(bus);
      let colchon = null;
      function lado() { const sp = ac.createStereoPanner ? ac.createStereoPanner() : null; if (!sp) return gb; sp.pan.value = Math.random() * 1.6 - 0.8; sp.connect(gb); return sp; }
      function explosion(t) { const d = lado(); rafaga(d, t, 1.5, 'lowpass', 150, 0.7, 1.5); tono(d, t, 70, 28, 1.0, 0.9); rafaga(d, t, 0.25, 'lowpass', 900, 0.5, 0.45); }
      function tiros(t) { const d = lado(), n = 3 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { rafaga(d, t + i * 0.11, 0.09, 'lowpass', 1000, 0.6, 0.75); tono(d, t + i * 0.11, 150, 55, 0.08, 0.5); } }

      let reloj = 0, prox = 0, proxFondo = 0, n = 0, conPartida = false, alPaso = null;
      function programar() {
        const a = ahora();
        if (prox < a) prox = a + 0.05;
        while (prox < a + 0.25) { paso(prox); if (alPaso) alPaso(prox, n); n++; prox += 0.5; }
        if (conPartida) {
          if (proxFondo < a) proxFondo = a + 0.3;
          while (proxFondo < a + 0.25) { if (Math.random() < 0.55) explosion(proxFondo); else tiros(proxFondo); proxFondo += 1.1 + Math.random() * 1.6; }
        }
      }
      const banda = (datos, f0, f1) => {
        const paso = sr / ana.fftSize; let s = 0, k = 0;
        for (let i = Math.max(1, Math.round(f0 / paso)); i <= Math.round(f1 / paso) && i < datos.length; i++) { s += Math.pow(10, datos[i] / 10); k++; }
        return k ? 10 * Math.log10(s / k + 1e-12) : -120;
      };
      const datos = new Float32Array(ana.frequencyBinCount);
      return {
        set alPaso(fn) { alPaso = fn; },
        ahora,
        ubicar(ang, d, suave) {
          const x = Math.sin(ang) * d, z = -Math.cos(ang) * d, t = ahora(), k = suave ? 0.06 : 0.005;
          if (pan.positionX) { pan.positionX.setTargetAtTime(x, t, k); pan.positionY.setTargetAtTime(0, t, k); pan.positionZ.setTargetAtTime(z, t, k); } else pan.setPosition(x, 0, z);
        },
        tocar() {
          if (ac.state === 'suspended') ac.resume();
          prox = ahora() + 0.08; clearInterval(reloj); reloj = setInterval(programar, 80); programar();
          salida.gain.cancelScheduledValues(ahora()); salida.gain.setTargetAtTime(0.7, ahora(), 0.03);
        },
        parar() { clearInterval(reloj); reloj = 0; salida.gain.cancelScheduledValues(ahora()); salida.gain.setTargetAtTime(0, ahora(), 0.04); },
        partida(si) {
          conPartida = si; proxFondo = 0;
          if (si && !colchon) { colchon = ac.createBufferSource(); colchon.buffer = marron; colchon.loop = true; const f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = 0.55; colchon.connect(f); f.connect(g); g.connect(gb); colchon.start(); }
          gb.gain.setTargetAtTime(si ? 1 : 0, ahora(), 0.08);
        },
        competitivo(si) { graves.gain.setTargetAtTime(si ? -16 : 0, ahora(), 0.05); medios.gain.setTargetAtTime(si ? 7 : 0, ahora(), 0.05); },
        niveles() { ana.getFloatFrequencyData(datos); return { g: banda(datos, 30, 250), p: banda(datos, 1200, 5000) }; },
        cerrar() { this.parar(); try { if (colchon) colchon.stop(); } catch (e) { /* nada */ } setTimeout(() => { try { salida.disconnect(); } catch (e) { /* nada */ } }, 300); }
      };
    }

    // =========================== Pantalla ===========================
    const pos = (ang, f) => ({ x: 50 + Math.sin(ang) * f * RADIO, y: 50 - Math.cos(ang) * f * RADIO });
    const CABEZA = '<svg viewBox="0 0 64 64" focusable="false"><path d="M32 4l6 8H26z" fill="#FFD400"/><circle cx="32" cy="34" r="17" fill="#2B2270" stroke="#B9A8FF" stroke-width="2"/><path d="M16 32Q32 25 48 32" fill="none" stroke="#FFD400" stroke-width="4" stroke-linecap="round"/><rect x="7" y="25" width="10" height="18" rx="5" fill="#3B12D9" stroke="#FFD400" stroke-width="2"/><rect x="47" y="25" width="10" height="18" rx="5" fill="#3B12D9" stroke="#FFD400" stroke-width="2"/></svg>';
    const HUELLA = '<svg viewBox="0 0 12 20" focusable="false"><ellipse cx="6" cy="6.5" rx="4.6" ry="6"/><ellipse cx="6" cy="16.3" rx="3.3" ry="3.4"/></svg>';
    function html() {
      const dirs = DIRS.map((d, i) => { const c = pos(i * Math.PI / 4, 1); return `<button type="button" class="nv-p3-dir" data-i="${i}" style="left:${c.x.toFixed(2)}%;top:${c.y.toFixed(2)}%;--a:${i * 45}deg" aria-label="${esc(d)}"><i aria-hidden="true"></i></button>`; }).join('');
      const leds = (c) => `<span class="nv-p3-leds ${c}">${'<i></i>'.repeat(14)}</span>`;
      const anillos = [132, 92, 52].map((r) => `<circle cx="160" cy="160" r="${r}" class="nv-p3-anillo"/>`).join('');
      return `<div class="nv-p3-cab"><h2 id="nv-p3-t">¿De dónde vienen los pasos?</h2>
          <p>Ponete los auriculares y escuchá pasos alrededor tuyo, como en un juego. Tocá el radar para moverlos o jugá a adivinar de dónde vienen.</p></div>
        <div class="nv-p3-modos" role="group" aria-label="Qué querés hacer"><button type="button" data-modo="mover" aria-pressed="true">Moverlos</button><button type="button" data-modo="jugar" aria-pressed="false">Adiviná de dónde</button></div>
        <div class="nv-p3-radar">
          <svg class="nv-p3-svg" viewBox="0 0 320 320" aria-hidden="true" focusable="false">
            <defs><radialGradient id="nv-p3-fondo"><stop offset="0" stop-color="#2A1A8C"/><stop offset=".7" stop-color="#140E3A"/><stop offset="1" stop-color="#0B0820"/></radialGradient></defs>
            <circle cx="160" cy="160" r="158" fill="url(#nv-p3-fondo)"/>${anillos}
            <path class="nv-p3-cruz" d="M160 28V292M28 160H292"/><path class="nv-p3-diag" d="M66.7 66.7L253.3 253.3M253.3 66.7L66.7 253.3"/>
            <text x="160" y="80" class="nv-p3-rot">ADELANTE</text><text x="160" y="248" class="nv-p3-rot">ATRÁS</text>
            <text x="82" y="164" class="nv-p3-rot">IZQ</text><text x="238" y="164" class="nv-p3-rot">DER</text>
          </svg>
          <span class="nv-p3-barrido" aria-hidden="true"></span>
          <span class="nv-p3-huellas" aria-hidden="true">${('<i>' + HUELLA + '</i>').repeat(4)}</span>
          <span class="nv-p3-fuente" aria-hidden="true"></span>
          <span class="nv-p3-cabeza" aria-hidden="true">${CABEZA}</span>
          ${dirs}
        </div>
        <div class="nv-p3-acciones">
          <button type="button" class="nv-p3-play" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M7 4l13 8-13 8z"/><path class="s" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg><span>Escuchar</span></button>
          <button type="button" class="nv-p3-vuelta" aria-pressed="false">Dar vueltas</button>
        </div>
        <p class="nv-p3-dice" aria-live="polite"></p>
        <div class="nv-p3-opciones">
          <label class="nv-p3-llave"><input type="checkbox" class="nv-p3-partida"><span class="nv-p3-sw" aria-hidden="true"></span><span class="nv-p3-lt"><b>Partida con tiros</b><small>Explosiones y tiros de fondo, que tapan los pasos</small></span></label>
          <label class="nv-p3-llave"><input type="checkbox" class="nv-p3-comp"><span class="nv-p3-sw" aria-hidden="true"></span><span class="nv-p3-lt"><b>Modo competitivo</b><small>Baja los graves y sube la franja donde suenan los pasos</small></span></label>
        </div>
        <div class="nv-p3-medidor" aria-hidden="true"><p><span>Explosiones</span>${leds('g')}</p><p><span>Pasos</span>${leds('p')}</p></div>
        <p class="nv-p3-nota">Sonido 3D generado en tu navegador con un oído estándar: anda con cualquier auricular que tenga izquierdo y derecho, pero no es una grabación de este modelo, y con el parlante del celu no se nota. Arrancá con el volumen bajo.</p>
        <p class="nv-p3-nota">El modo competitivo es un ecualizador: algunos auriculares gamer traen perfiles así en su app o programa; si no, se imita con el ecualizador de la compu o del celu.</p>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!aplica(p) || vista.querySelector('.nv-p3')) return;
      const ref = vista.querySelector('.nv-ta') || vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const caja = document.createElement('section');
      caja.className = 'nv-p3' + (reducir() ? ' nv-p3-quieto' : '');
      caja.setAttribute('aria-labelledby', 'nv-p3-t');
      caja.innerHTML = html();
      ref.insertAdjacentElement('afterend', caja);
      actual = iniciar(caja);
    }

    function iniciar(caja) {
      const q = (s) => caja.querySelector(s);
      const radar = q('.nv-p3-radar'), fuente = q('.nv-p3-fuente'), dice = q('.nv-p3-dice'), play = q('.nv-p3-play'), vuelta = q('.nv-p3-vuelta');
      const huellas = [...caja.querySelectorAll('.nv-p3-huellas i')], dirs = [...caja.querySelectorAll('.nv-p3-dir')];
      const ledsG = [...caja.querySelectorAll('.nv-p3-leds.g i')], ledsP = [...caja.querySelectorAll('.nv-p3-leds.p i')];
      const opPartida = q('.nv-p3-partida'), opComp = q('.nv-p3-comp');
      const st = { modo: 'mover', ang: Math.PI / 4, f: 0.62, suena: false, gira: false, juego: null };
      let motor = null, raf = 0, antes = 0, saltos = 0, vivo = true;
      const quieto = reducir();
      const esperas = new Set();
      const luego = (fn, ms) => { const t = setTimeout(() => { esperas.delete(t); if (vivo) fn(); }, ms); esperas.add(t); };
      const distancia = (f) => 0.6 + (f - 0.28) / 0.62 * 4.4;
      const sector = (ang) => ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
      const decir = (m) => { if (dice.textContent !== m) dice.textContent = m; };

      function dibujarFuente() {
        const c = pos(st.ang, st.f);
        fuente.style.left = c.x.toFixed(2) + '%'; fuente.style.top = c.y.toFixed(2) + '%';
      }
      function contar() {
        const lejos = st.f < 0.5 ? 'bien cerca' : st.f < 0.76 ? 'a unos metros' : 'lejos';
        decir(`Vienen ${DESDE[sector(st.ang)]}, ${lejos}.`);
      }
      function ubicar(suave) { dibujarFuente(); if (motor) motor.ubicar(st.ang, distancia(st.f), suave); }

      function huella(n) {
        if (!st.suena) return;
        const el = huellas[n % huellas.length], c = pos(st.ang, st.f), o = (n % 2 ? 2.4 : -2.4);
        el.style.left = (c.x + Math.cos(st.ang) * o).toFixed(2) + '%';
        el.style.top = (c.y + Math.sin(st.ang) * o).toFixed(2) + '%';
        el.style.setProperty('--r', (st.ang * 180 / Math.PI + 180).toFixed(1) + 'deg');
        el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
        fuente.classList.remove('late'); void fuente.offsetWidth; fuente.classList.add('late');
      }

      function crear() {
        if (motor) return true;
        try { motor = Motor(); } catch (e) { motor = null; }
        if (!motor) { U.aviso('Tu navegador no permite generar sonido.', { tipo: 'error' }); return false; }
        motor.alPaso = (t, n) => luego(() => huella(n), Math.max(0, (t - motor.ahora()) * 1000));
        motor.partida(opPartida.checked); motor.competitivo(opComp.checked);
        motor.ubicar(st.ang, distancia(st.f), false);
        return true;
      }
      function sonar(si) {
        if (si && !crear()) return;
        if (si === st.suena) return;
        st.suena = si;
        if (si) { ubicar(false); motor.tocar(); antes = 0; raf = requestAnimationFrame(cuadro); }
        else { if (motor) motor.parar(); cancelAnimationFrame(raf); raf = 0; if (st.gira) girar(false); nivel.g = nivel.p = -120; ledsG.concat(ledsP).forEach((l) => l.classList.remove('on')); }
        caja.classList.toggle('nv-p3-suena', si);
        boton();
      }
      function girar(si) {
        st.gira = si; saltos = 0;
        vuelta.setAttribute('aria-pressed', String(si));
        vuelta.textContent = si ? 'Dejar de girar' : 'Dar vueltas';
        if (si) sonar(true);
      }

      // Cada barra con su escala; bajan de a poco
      const nivel = { g: -120, p: -120 };
      function leds(lista, k, db, piso, rango, dt) {
        nivel[k] = Math.max(db, nivel[k] - 38 * dt);
        const n = Math.max(0, Math.min(lista.length, Math.round((nivel[k] - piso) / rango * lista.length)));
        lista.forEach((l, i) => l.classList.toggle('on', i < n));
      }
      function cuadro(t) {
        if (!st.suena) return;
        const dt = antes ? Math.min(0.1, (t - antes) / 1000) : 0; antes = t;
        if (st.gira && st.modo === 'mover') {
          if (quieto) { saltos += dt; if (saltos >= 1) { saltos = 0; st.ang = (sector(st.ang) + 1) * Math.PI / 4; ubicar(false); contar(); } }
          else { st.ang = (st.ang + dt * Math.PI * 2 / 8) % (Math.PI * 2); ubicar(true); if (Math.abs(st.ang / (Math.PI / 4) - Math.round(st.ang / (Math.PI / 4))) < 0.05) contar(); }
        }
        if (motor) { const v = motor.niveles(); leds(ledsG, 'g', v.g, -80, 50, dt); leds(ledsP, 'p', v.p, -100, 40, dt); }
        raf = requestAnimationFrame(cuadro);
      }

      function limpiar() { dirs.forEach((d) => d.classList.remove('ok', 'cerca', 'mal', 'era')); }
      function boton() {
        const j = st.juego, txt = play.querySelector('span');
        let t = st.suena ? 'Parar' : 'Escuchar', apretado = st.suena;
        if (st.modo === 'jugar') {
          if (!j || j.fin) { t = j ? 'Jugar otra vez' : 'Empezar'; apretado = false; }
          else if (!j.esperando) { t = j.ronda >= RONDAS ? 'Ver cómo te fue' : 'Siguiente ronda'; apretado = false; }
        }
        txt.textContent = t; play.setAttribute('aria-pressed', String(apretado));
        play.classList.toggle('nv-p3-sigue', st.modo === 'jugar' && (!j || j.fin || !j.esperando));
      }
      function empezar() { st.juego = { ronda: 0, justos: 0, cerca: 0, esperando: false, verdad: -1, previa: -1 }; siguiente(); }
      function siguiente() {
        const j = st.juego;
        if (j.ronda >= RONDAS) return terminar();
        let v; do { v = Math.floor(Math.random() * 8); } while (v === j.previa);
        j.verdad = j.previa = v; j.ronda++; j.esperando = true;
        limpiar(); radar.classList.add('nv-p3-oculta');
        st.ang = v * Math.PI / 4; st.f = 0.62;
        sonar(false); sonar(true); ubicar(false);
        decir(`Ronda ${j.ronda} de ${RONDAS}: ¿de dónde vienen? Tocá la flecha de ese lado.`);
        boton();
      }
      function responder(i) {
        const j = st.juego;
        if (!j || !j.esperando) return;
        j.esperando = false;
        const v = j.verdad, dif = Math.min((i - v + 8) % 8, (v - i + 8) % 8), espejo = dif > 1 && i === (4 - v + 8) % 8;
        dirs[i].classList.add(dif === 0 ? 'ok' : dif === 1 ? 'cerca' : 'mal'); if (dif) dirs[v].classList.add('era');
        radar.classList.remove('nv-p3-oculta'); dibujarFuente();
        const donde = DESDE[v];
        if (dif === 0) j.justos++; else if (dif === 1) j.cerca++;
        decir(dif === 0 ? `¡Justo! Venían ${donde}.` : dif === 1 ? `Cerca: venían ${donde}.`
          : espejo ? `Venían ${donde}. Adelante y atrás es lo que más se confunde con sonido 3D.` : `Venían ${donde}.`);
        const r = j.ronda; luego(() => { if (st.juego === j && j.ronda === r && !j.esperando) sonar(false); }, 1100);
        boton();
      }
      function terminar() {
        const j = st.juego, mejor = leer(), record = j.justos > mejor;
        if (record) guardar(j.justos);
        j.fin = true; limpiar(); sonar(false);
        decir(`Terminaste: ${j.justos} de ${RONDAS} justos${j.cerca ? ` y ${j.cerca} cerca` : ''}. ${record && mejor ? '¡Nueva mejor marca!' : mejor ? `Tu mejor marca: ${Math.max(mejor, j.justos)} de ${RONDAS}.` : 'Probá con la partida de fondo y el modo competitivo.'}`);
        boton();
      }

      function modo(m) {
        if (st.modo === m) return;
        sonar(false); st.modo = m; st.juego = null; limpiar();
        radar.classList.remove('nv-p3-oculta'); caja.dataset.modo = m;
        caja.querySelectorAll('.nv-p3-modos button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
        vuelta.hidden = m !== 'mover';
        if (m === 'mover') { st.f = 0.62; ubicar(false); decir('Tocá Escuchar y después el radar para mover los pasos.'); }
        else { const mejor = leer(); decir(`${RONDAS} rondas: los pasos suenan desde un lado y vos tocás la flecha de ese lado.${mejor ? ` Tu mejor marca: ${mejor} de ${RONDAS}.` : ''}`); }
        boton();
      }

      play.addEventListener('click', () => {
        const j = st.juego;
        if (st.modo === 'mover') { sonar(!st.suena); if (st.suena) contar(); return; }
        if (!j || j.fin) return empezar();
        if (!j.esperando) return siguiente();
        sonar(!st.suena); if (st.suena) ubicar(false);
      });
      vuelta.addEventListener('click', () => girar(!st.gira));
      caja.querySelector('.nv-p3-modos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) modo(b.dataset.modo); });
      dirs.forEach((d) => d.addEventListener('click', () => {
        const i = Number(d.dataset.i);
        if (st.modo === 'jugar') { if (st.juego && st.juego.esperando) responder(i); else if (!st.juego || st.juego.fin) decir('Tocá Empezar para arrancar.'); return; }
        if (st.gira) girar(false);
        st.ang = i * Math.PI / 4; st.f = 0.62; ubicar(false); sonar(true); contar();
      }));
      // Tocar el radar lleva los pasos ahí; el punto amarillo se arrastra
      const aPunto = (x, y) => {
        const r = radar.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
        st.ang = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
        st.f = Math.max(0.28, Math.min(0.9, Math.hypot(dx, dy) / (r.width * RADIO / 100)));
        ubicar(true); contar();
      };
      radar.addEventListener('click', (e) => {
        if (st.modo !== 'mover' || e.target.closest('.nv-p3-dir')) return;
        if (st.gira) girar(false);
        aPunto(e.clientX, e.clientY); sonar(true);
      });
      let arrastre = false;
      fuente.addEventListener('pointerdown', (e) => { if (st.modo !== 'mover' || e.button) return; arrastre = true; if (st.gira) girar(false); try { fuente.setPointerCapture(e.pointerId); } catch (err) { /* nada */ } sonar(true); });
      fuente.addEventListener('pointermove', (e) => { if (arrastre) aPunto(e.clientX, e.clientY); });
      const soltar = () => { arrastre = false; };
      fuente.addEventListener('pointerup', soltar); fuente.addEventListener('pointercancel', soltar);
      opPartida.addEventListener('change', () => { if (motor) motor.partida(opPartida.checked); if (opPartida.checked) decir(st.suena ? 'Ahora hay una partida de fondo: ¿los seguís escuchando?' : 'Partida de fondo lista: tocá Escuchar.'); });
      opComp.addEventListener('change', () => { if (motor) motor.competitivo(opComp.checked); decir(opComp.checked ? 'Modo competitivo: bajan los graves de las explosiones y suben los pasos. Mirá las barras.' : 'Sonido normal, sin ecualizar.'); });

      const alOcultar = () => { if (document.hidden) sonar(false); };
      document.addEventListener('visibilitychange', alOcultar);
      const io = window.IntersectionObserver ? new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) sonar(false); }) : null;
      if (io) io.observe(caja);

      caja.dataset.modo = 'mover';
      ubicar(false); boton();
      decir('Tocá Escuchar y después el radar para mover los pasos.');
      return {
        salir() {
          vivo = false; sonar(false); esperas.forEach(clearTimeout); esperas.clear();
          if (motor) { try { motor.cerrar(); } catch (e) { /* nada */ } motor = null; }
          document.removeEventListener('visibilitychange', alOcultar); if (io) io.disconnect();
        }
      };
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['pasos-3d'] = {
      vista(d) {
        try {
          if (actual) { actual.salir(); actual = null; }
          if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]);
        } catch (err) { console.warn('Pasos 3D:', err); }
      }
    };
  } catch (err) { console.warn('Pasos 3D:', err); }
})();
