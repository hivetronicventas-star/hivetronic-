/* novedades/demora.js — 2027-01-02 — "¿Se te atrasa el sonido?" en las fichas de auriculares (idea: Razer,
   razer.com/technology/razer-hyperspeed-wireless: auriculares inalámbricos con receptor de baja demora y cuántos ms tarda el
   sonido en llegar). Se elige la conexión (cable, receptor USB o Bluetooth) o una demora a mano y se ve una pelotita que
   rebota: el golpe suena esa cantidad de milisegundos después de que toca el piso. Un pad permite sentirla al tocar y una
   línea de tiempo muestra "lo que ves" y "lo que oís". Dice cómo se conecta este modelo solo si la ficha lo dice. */
(function () {
  'use strict';
  try {
    const U = window.U, S = window.Store;
    const esc = (s) => U.esc(s);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const OPCIONES = [
      { id: 'cable', nombre: 'Con cable', ms: 0, rango: 'Al instante' },
      { id: 'receptor', nombre: 'Con receptor USB', ms: 25, rango: 'Unos 10 a 40 ms' },
      { id: 'bt', nombre: 'Bluetooth', ms: 250, rango: 'Unos 250 ms o más' }
    ];
    const MAX = 400, T = 1.1; // rebote cada 1,1 s
    const X0 = 58, X1 = 302, PX = (X1 - X0) / MAX; // línea de tiempo: 0 a 400 ms
    let actual = null;

    // Cómo se conecta este modelo, solo con lo que dice la ficha
    function conexion(p) {
      const t = [p.nombre, p.descripcion, JSON.stringify(p.especificaciones || {})].join(' ');
      if (p.subcategoria === 'con-cable') return 'cable';
      if (p.subcategoria === 'bluetooth' || /bluetooth/i.test(t)) return 'bt';
      if (/inal[aá]mbric/i.test(t)) return 'inal';
      if (/con cable/i.test(p.nombre || '')) return 'cable';
      return '';
    }
    function textoEste(p, c) {
      const wa = S.whatsapp(`Hola! Sobre ${p.nombre}: ¿se conecta con receptor USB, por Bluetooth o con cable?`);
      const preguntar = wa ? ` <a href="${esc(wa)}" target="_blank" rel="noopener">Preguntanos por WhatsApp</a>.` : '';
      if (c === 'cable') return '<b>Este es con cable:</b> el sonido te llega sin demora.';
      if (c === 'bt') return '<b>Este es Bluetooth.</b> Para música no molesta y muchas apps de video acomodan la imagen; donde más se nota es en juegos y en apps para tocar música.';
      if (c === 'inal') return `<b>Este es inalámbrico,</b> pero en la ficha no dice si trae receptor USB o va por Bluetooth.${preguntar}`;
      return `En la ficha no dice cómo se conecta este modelo.${preguntar}`;
    }
    const veredicto = (ms) => ms < 20 ? 'No se nota: el golpe suena justo cuando toca el piso.'
      : ms <= 80 ? 'Casi no se nota: a muchos les cuesta darse cuenta.'
        : ms < 150 ? 'Se empieza a notar si prestás atención.'
          : 'Se nota: primero ves el golpe y después lo escuchás.';

    // =========================== Sonido ===========================
    function Sonido() {
      let ac = window.Lab && typeof window.Lab.audio === 'function' ? window.Lab.audio() : null;
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
      if (ac.state === 'suspended') ac.resume();
      const salida = ac.createGain(); salida.gain.value = 0.8; salida.connect(ac.destination);
      const clic = ac.createBuffer(1, Math.round(ac.sampleRate * 0.03), ac.sampleRate);
      { const d = clic.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3); }
      return {
        ahora: () => ac.currentTime,
        // Lo que tarda el celu en sacar el sonido, para que la demora de ejemplo sea la que elegiste
        latencia() { const l = Number(ac.outputLatency) || Number(ac.baseLatency) || 0; return l > 0 && l < 0.3 ? l : 0; },
        toc(t) {
          t = Math.max(t, ac.currentTime + 0.002);
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(920, t); o.frequency.exponentialRampToValueAtTime(620, t + 0.08);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
          o.connect(g); g.connect(salida); o.start(t); o.stop(t + 0.16);
          const s = ac.createBufferSource(), f = ac.createBiquadFilter(), gs = ac.createGain();
          s.buffer = clic; f.type = 'bandpass'; f.frequency.value = 2400; gs.gain.value = 0.7;
          s.connect(f); f.connect(gs); gs.connect(salida); s.start(t);
        },
        cerrar() { setTimeout(() => { try { salida.disconnect(); } catch (e) { /* nada */ } }, 300); }
      };
    }

    // =========================== Pantalla ===========================
    function html(p, c) {
      const opciones = OPCIONES.map((o) => `<button type="button" class="nv-dm-op" data-op="${o.id}" aria-pressed="false"><b>${esc(o.nombre)}</b><small>${esc(o.rango)}</small>${o.id === c ? '<span class="nv-dm-este">Este</span>' : ''}</button>`).join('');
      const marcas = [0, 100, 200, 300, 400].map((m) => `<line x1="${X0 + m * PX}" x2="${X0 + m * PX}" y1="142" y2="186" class="nv-dm-marca"/><text x="${X0 + m * PX}" y="200" class="nv-dm-num">${m}${m === 400 ? ' ms' : ''}</text>`).join('');
      return `<div class="nv-dm-cab"><h2 id="nv-dm-t">¿Se te atrasa el sonido?</h2>
          <p>Por cable el sonido llega al instante; sin cable tarda unos milisegundos. Elegí una conexión y mirá la pelotita: si el golpe suena después de que toca el piso, esa es la demora.</p></div>
        <p class="nv-dm-ficha">${textoEste(p, c)}</p>
        <div class="nv-dm-ops" role="group" aria-label="Conexión">${opciones}</div>
        <div class="nv-dm-escena">
          <svg viewBox="0 0 320 206" aria-hidden="true" focusable="false">
            <line x1="20" x2="300" y1="104" y2="104" class="nv-dm-piso"/>
            <g class="nv-dm-ondas"><circle cx="160" cy="100" r="16"/><circle cx="160" cy="100" r="16"/></g>
            <circle class="nv-dm-bola" cx="160" cy="91" r="13"/>
            <text x="20" y="128" class="nv-dm-rot">LO QUE VES · LO QUE OÍS</text>
            ${marcas}
            <line x1="${X0 + 150 * PX}" x2="${X0 + 150 * PX}" y1="138" y2="188" class="nv-dm-umbral"/><text x="${X0 + 150 * PX + 4}" y="137" class="nv-dm-umbral-t">se nota</text>
            <text x="16" y="156" class="nv-dm-fila">VES</text><text x="16" y="182" class="nv-dm-fila">OÍS</text>
            <rect class="nv-dm-ves" x="${X0 - 4}" y="146" width="8" height="14" rx="2"/>
            <path class="nv-dm-tramo" d="M${X0} 165H${X0}"/>
            <rect class="nv-dm-oye" x="${X0 - 4}" y="172" width="8" height="14" rx="2"/>
          </svg>
          <p class="nv-dm-ms" aria-hidden="true"><b>0</b> ms</p>
        </div>
        <label class="nv-dm-rango"><span>Probá otra demora: <b class="nv-dm-valor">0 ms</b></span>
          <input type="range" min="0" max="${MAX}" step="10" value="0" aria-valuetext="0 milisegundos"></label>
        <div class="nv-dm-acciones">
          <button type="button" class="nv-dm-play" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M7 4l13 8-13 8z"/><path class="s" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg><span>Ver y escuchar</span></button>
          <button type="button" class="nv-dm-pad">Tocá y escuchá</button>
        </div>
        <p class="nv-dm-dice" aria-live="polite"></p>
        <p class="nv-dm-nota">La demora es de ejemplo y se suma a la que ya tenga tu celu: probalo con el parlante o con auriculares con cable. La de cada auricular depende del modelo, del celu o la compu y de la conexión.</p>
        <p class="nv-dm-nota">Referencias: Razer dice 10 ms para sus auriculares con receptor HyperSpeed de 2.ª generación y 25 a 40 ms para los de otras marcas. SoundGuys midió Bluetooth en celus Android (2021): entre 244 y 484 ms en promedio; según ellos, por debajo de 20 ms no se percibe y desde 150 ms se nota bastante.</p>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!p || p.categoria !== 'auriculares' || vista.querySelector('.nv-dm')) return;
      const ref = vista.querySelector('.nv-p3') || vista.querySelector('.nv-ta') || vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const c = conexion(p);
      const caja = document.createElement('section');
      caja.className = 'nv-dm' + (reducir() ? ' nv-dm-quieto' : '');
      caja.setAttribute('aria-labelledby', 'nv-dm-t');
      caja.innerHTML = html(p, c);
      ref.insertAdjacentElement('afterend', caja);
      actual = iniciar(caja, c);
    }

    function iniciar(caja, c) {
      const q = (s) => caja.querySelector(s);
      const bola = q('.nv-dm-bola'), piso = q('.nv-dm-piso'), ondas = q('.nv-dm-ondas'), ves = q('.nv-dm-ves'), oye = q('.nv-dm-oye'), tramo = q('.nv-dm-tramo');
      const rango = q('.nv-dm-rango input'), valor = q('.nv-dm-valor'), ms = q('.nv-dm-ms b'), dice = q('.nv-dm-dice'), play = q('.nv-dm-play'), pad = q('.nv-dm-pad');
      const ops = [...caja.querySelectorAll('.nv-dm-op')];
      const quieto = reducir();
      const st = { ms: 0, anda: false, t0: 0, k: -1, oidos: [] };
      let son = null, raf = 0;

      const destello = (el, clase) => { el.classList.remove(clase); void caja.offsetWidth; el.classList.add(clase); };
      function poner(n, desde) {
        st.ms = Math.max(0, Math.min(MAX, Math.round(n)));
        rango.value = String(st.ms); rango.setAttribute('aria-valuetext', st.ms + ' milisegundos');
        valor.textContent = st.ms + ' ms'; ms.textContent = String(st.ms);
        const x = X0 + st.ms * PX;
        oye.setAttribute('x', String(x - 4)); tramo.setAttribute('d', `M${X0 + 5} 166H${Math.max(X0 + 5, x - 5)}`);
        ops.forEach((b) => b.setAttribute('aria-pressed', String(desde === 'op' && OPCIONES.find((o) => o.id === b.dataset.op).ms === st.ms)));
        caja.classList.toggle('nv-dm-tarde', st.ms >= 150);
        dice.textContent = `${st.ms} ms. ${veredicto(st.ms)}`;
      }
      function crear() {
        if (son) return true;
        try { son = Sonido(); } catch (e) { son = null; }
        if (!son) { U.aviso('Tu navegador no permite generar sonido.', { tipo: 'error' }); return false; }
        return true;
      }
      // Programa el golpe para que se escuche "ms" después del momento visto (t, en el reloj del sonido)
      function golpe(t) {
        son.toc(t + st.ms / 1000 - son.latencia());
        st.oidos.push(t + st.ms / 1000);
      }
      function cuadro() {
        raf = 0;
        if (!son) return;
        const a = son.ahora();
        if (st.anda) {
          const u = (a - st.t0) / T, k = Math.floor(u), f = u - k;
          if (k > st.k) { st.k = k; destello(piso, 'on'); destello(ves, 'on'); }
          // El próximo golpe se programa antes, así el sonido sale a tiempo
          const prox = st.t0 + (st.k + 1) * T;
          if (!st.prog || st.prog < prox) { st.prog = prox; golpe(prox); }
          if (!quieto) bola.setAttribute('cy', (91 - 64 * 4 * f * (1 - f)).toFixed(1));
        }
        while (st.oidos.length && st.oidos[0] <= a) { st.oidos.shift(); destello(oye, 'on'); destello(ondas, 'on'); }
        if (st.anda || st.oidos.length) raf = requestAnimationFrame(cuadro);
      }
      const correr = () => { if (!raf) raf = requestAnimationFrame(cuadro); };
      function andar(si) {
        if (si && !crear()) return;
        if (si === st.anda) return;
        st.anda = si;
        if (si) { st.t0 = son.ahora() + 0.35; st.k = -1; golpe(st.t0); st.prog = st.t0; correr(); }
        else { bola.setAttribute('cy', '91'); }
        play.setAttribute('aria-pressed', String(si));
        play.querySelector('span').textContent = si ? 'Parar' : 'Ver y escuchar';
        caja.classList.toggle('nv-dm-anda', si);
      }
      // El primer golpe cae en t0: lo marca el cuadro cuando el reloj llega
      function tocar() {
        if (!crear()) return;
        const a = son.ahora();
        destello(pad, 'on'); destello(ves, 'on');
        golpe(a); correr();
      }

      ops.forEach((b) => b.addEventListener('click', () => poner(OPCIONES.find((o) => o.id === b.dataset.op).ms, 'op')));
      rango.addEventListener('input', () => poner(Number(rango.value), 'rango'));
      play.addEventListener('click', () => andar(!st.anda));
      pad.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); tocar(); });
      pad.addEventListener('click', (e) => { if (e.detail === 0) tocar(); }); // con teclado

      const alOcultar = () => { if (document.hidden) andar(false); };
      document.addEventListener('visibilitychange', alOcultar);
      const io = window.IntersectionObserver ? new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) andar(false); }) : null;
      if (io) io.observe(caja);

      const inicial = c === 'cable' ? OPCIONES[0] : OPCIONES[2];
      poner(inicial.ms, 'op');
      return {
        salir() {
          andar(false); if (raf) cancelAnimationFrame(raf); raf = 0;
          document.removeEventListener('visibilitychange', alOcultar); if (io) io.disconnect();
          if (son) { try { son.cerrar(); } catch (e) { /* nada */ } son = null; }
        }
      };
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['demora'] = {
      vista(d) {
        try {
          if (actual) { actual.salir(); actual = null; }
          if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]);
        } catch (err) { console.warn('Demora:', err); }
      }
    };
  } catch (err) { console.warn('Demora:', err); }
})();
