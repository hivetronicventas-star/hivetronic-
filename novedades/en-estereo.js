/* novedades/en-estereo.js — 2026-12-17 — "Llevate dos y armá el estéreo" en las fichas de parlantes con TWS (idea: GravaStar, parlantes
   pensados para usarse de a pares). Se ve la sala desde arriba: un parlante o dos, y vos. Te movés con el dedo y el sonido cambia
   como en la vida real (más cerca, más fuerte; de costado, se corre), así se entiende qué suma el segundo y dónde conviene sentarse.
   Solo aparece si la ficha dice TWS. La música se genera en el celular (Web Audio, sin archivos) y no es una grabación del parlante. */
(function () {
  'use strict';
  try {
    const esc = (s) => window.U.esc(s), plata = (n) => window.U.plata(n);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    // Estos ya vienen de a dos en la misma caja. En la foto salen los dos: cx y cy son el centro del primero y corte, dónde termina
    const PAR_INCLUIDO = { 'lidimi-mini-tws-azul': { foto: 'uploads/p/lidimi-ld-s878.webp', cx: 0.29, cy: 0.61, corte: 0.54, zoom: 1.5 } };
    // La sala, en una grilla de 330 × 300
    const W = 330, H = 300, Y = 74, IZQ = 72, DER = 258, MEDIO = 165, IDEAL = { x: 165, y: 74 + 161 };
    let actual = null;

    // =========================== Sonido ===========================
    const BPM = 92, PASO = 60 / BPM / 4;
    const ACORDES = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]]; // Am7 · Fa · Do · Sol
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    function Banda() {
      let ac = window.Lab && typeof window.Lab.audio === 'function' ? window.Lab.audio() : null;
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
      const salida = ac.createGain(), comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 3;
      salida.gain.value = 0; salida.connect(comp); comp.connect(ac.destination);
      const canal = () => { const g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null; if (p) { g.connect(p); p.connect(salida); } else g.connect(salida); return { g, p }; };
      const L = canal(), R = canal();
      const ruido = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate);
      { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      // Cuerda pulsada: un ruidito que da vueltas y se va apagando (Karplus-Strong)
      const cuerdas = {};
      function cuerda(m) {
        if (cuerdas[m]) return cuerdas[m];
        const sr = ac.sampleRate, n = Math.round(sr / hz(m)), largo = Math.round(sr * 1.3), b = ac.createBuffer(1, largo, sr), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        for (let i = 1; i < n; i++) d[i] = (d[i] + d[i - 1]) / 2;
        for (let i = n + 1; i < largo; i++) d[i] = (d[i - n] + d[i - n - 1]) * 0.498;
        for (let i = 0; i < 400; i++) d[largo - 1 - i] *= i / 400;
        return (cuerdas[m] = b);
      }
      const env = (dest, t, pico, dur) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(dest); return g; };
      function guitarra(m, t, v) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = cuerda(m); g.gain.value = v; s.connect(g); g.connect(L.g); s.start(t); }
      function teclas(ms, t) { ms.forEach((m) => [[1, 0.15], [2, 0.05]].forEach(([k, v]) => { const o = ac.createOscillator(); o.frequency.value = hz(m) * k; o.connect(env(R.g, t, v, 0.7)); o.start(t); o.stop(t + 0.75); })); }
      function semilla(t, v) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = ruido; f.type = 'highpass'; f.frequency.value = 7000; s.connect(f); f.connect(env(R.g, t, v, 0.05)); s.start(t); s.stop(t + 0.08); }
      // Bajo y bombo van por los dos parlantes a la vez: por eso se escuchan en el medio
      function bajo(m, t, dur) { const o = ac.createOscillator(), e = env(L.g, t, 0.2, dur); o.type = 'triangle'; o.frequency.value = hz(m); e.connect(R.g); o.connect(e); o.start(t); o.stop(t + dur + 0.05); }
      function bombo(t) { const o = ac.createOscillator(), e = env(L.g, t, 0.34, 0.24); e.connect(R.g); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.1); o.connect(e); o.start(t); o.stop(t + 0.3); }

      let n = 0, prox = 0, reloj = 0;
      function programar() {
        if (prox < ac.currentTime) prox = ac.currentTime + 0.05;
        while (prox < ac.currentTime + 0.3) {
          const s = n % 16, a = ACORDES[Math.floor(n / 16) % 4], t = prox;
          if (s % 2 === 0) guitarra(a[[0, 2, 1, 3, 2, 1, 3, 2][s / 2]] + (s === 6 ? 12 : 0), t, s % 4 === 0 ? 0.34 : 0.26);
          if (s === 4 || s === 7 || s === 12) teclas(a.slice(1).map((m) => m + 12), t);
          semilla(t, s % 4 === 2 ? 0.07 : 0.025);
          if (s === 0 || s === 6 || s === 10) bajo(a[0] - (a[0] > 52 ? 24 : 12), t, s === 0 ? 0.5 : 0.3);
          if (s === 0 || s === 8) bombo(t);
          n++; prox += PASO;
        }
      }
      return {
        tocar() { if (ac.state === 'suspended') ac.resume(); n = 0; prox = ac.currentTime + 0.06; programar(); clearInterval(reloj); reloj = setInterval(programar, 90); salida.gain.cancelScheduledValues(ac.currentTime); salida.gain.setTargetAtTime(0.85, ac.currentTime, 0.02); },
        parar() { clearInterval(reloj); reloj = 0; salida.gain.cancelScheduledValues(ac.currentTime); salida.gain.setTargetAtTime(0, ac.currentTime, 0.05); },
        ubicar(l, r) { [[L, l], [R, r]].forEach(([c, v]) => { c.g.gain.setTargetAtTime(v.vol, ac.currentTime, 0.06); if (c.p) c.p.pan.setTargetAtTime(v.lado, ac.currentTime, 0.06); }); }
      };
    }
    let banda = null;

    // =========================== Pantalla ===========================
    const ondas = (c) => `<g class="nv-es-ondas ${c}">${[0, 1, 2, 3].map((i) => `<circle r="${34 + i * 34}" style="--i:${i}"/>`).join('')}</g>`;
    function foto(p) {
      const c = PAR_INCLUIDO[p.id];
      if (!c || p.imagen !== c.foto) return window.Art.producto(p);
      return `<img class="foto nv-es-recorte" src="${esc(p.imagen)}" alt="" style="width:${c.zoom * 100}%;transform:translate(${-c.cx * 100}%,${-c.cy * 100}%);clip-path:inset(0 ${((1 - c.corte) * 100).toFixed(0)}% 0 0)">`;
    }

    function montar(vista, id) {
      const S = window.Store, p = S.producto(id), ficha = vista.querySelector('.ficha');
      if (!p || !ficha || p.categoria !== 'parlantes' || vista.querySelector('.nv-es')) return;
      if (!/\bTWS\b/.test([p.nombre, p.descripcion, JSON.stringify(p.especificaciones || {})].join(' '))) return;
      const par = !!PAR_INCLUIDO[id], vende = S.disponible(p) && !S.aConsultar(p) && (par || S.maximo(p) >= 2);

      const sec = document.createElement('section');
      sec.className = 'nv-es';
      sec.setAttribute('aria-labelledby', 'nv-es-t');
      sec.innerHTML = `<div class="nv-es-texto">
          <h2 id="nv-es-t">${par ? 'Separalos y armá el estéreo' : 'Llevate dos y armá el estéreo'}</h2>
          <p>${par ? 'Este ya trae los dos parlantes. Juntos son uno solo; separados se enlazan por TWS.' : 'Con TWS, dos parlantes iguales se enlazan y suenan como un equipo.'} Tocá Escuchar y arrastrá tu lugar por la sala.</p>
        </div>
        <div class="nv-es-sala${par ? ' par' : ''}" data-modo="1">
          <svg viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
            <circle class="nv-es-ideal" cx="${IDEAL.x}" cy="${IDEAL.y}" r="34"/>
            ${ondas('l')}${ondas('r')}
            <path class="nv-es-tri"/>
          </svg>
          <span class="nv-es-par l" aria-hidden="true">${foto(p)}</span>
          <span class="nv-es-par r" aria-hidden="true">${foto(p)}</span>
          <span class="nv-es-ins g" aria-hidden="true">Guitarra</span><span class="nv-es-ins b" aria-hidden="true">Bajo</span><span class="nv-es-ins t" aria-hidden="true">Teclas</span>
          <button type="button" class="nv-es-vos" aria-label="Tu lugar en la sala. Movelo con las flechas." aria-describedby="nv-es-dice"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5l5 7H19z" fill="#17132E"/><rect x="6" y="19" width="7" height="13" rx="3.5" fill="#17132E"/><rect x="35" y="19" width="7" height="13" rx="3.5" fill="#17132E"/><circle cx="24" cy="26" r="14" fill="#FFD400" stroke="#17132E" stroke-width="2.5"/></svg><span>Vos</span></button>
        </div>
        <div class="nv-es-controles">
          <div class="nv-es-modos" role="group" aria-label="Cuántos parlantes suenan"><button type="button" data-modo="1" aria-pressed="true">${par ? 'Juntos' : 'Uno solo'}</button><button type="button" data-modo="2" aria-pressed="false">${par ? 'Separados' : 'Dos en estéreo'}</button></div>
          <button type="button" class="nv-es-play" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="p" d="M7 4l13 8-13 8z"/><path class="s" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg><span>Escuchar</span></button>
          <p class="nv-es-dice" id="nv-es-dice" aria-live="polite"></p>
          ${vende ? `<div class="nv-es-compra"><p><span>${par ? 'Los dos parlantes' : 'Los dos'}</span><b>${plata(par ? p.precio : p.precio * 2)}</b></p><div class="nv-es-boton"></div></div>` : ''}
          <p class="nv-es-nota">Demostración con sonidos generados en el momento; no es una grabación de este parlante. Se nota más con auriculares.</p>
        </div>`;
      ficha.insertAdjacentElement('afterend', sec);

      // Si la foto tiene fondo blanco, se funde con la sala; las recortadas tapan las ondas
      const im = sec.querySelector('.nv-es-par img'), mirar = () => { try { const c = document.createElement('canvas'); c.width = c.height = 8; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 8, 8); if (x.getImageData(0, 0, 1, 1).data[3] > 200) sec.classList.add('con-fondo'); } catch (e) { /* queda como está */ } };
      if (im) { if (im.complete && im.naturalWidth) mirar(); else im.addEventListener('load', mirar, { once: true }); }

      const q = (s) => sec.querySelector(s), sala = q('.nv-es-sala'), vos = q('.nv-es-vos'), dice = q('.nv-es-dice'), play = q('.nv-es-play'), tri = q('.nv-es-tri');
      const st = { modo: 1, x: IDEAL.x, y: IDEAL.y, suena: false };
      const pos = (el, x, y) => { el.style.left = (x / W * 100).toFixed(2) + '%'; el.style.top = (y / H * 100).toFixed(2) + '%'; };

      function oido(px) {
        const dx = px - st.x, dy = Y - st.y, d = Math.max(40, Math.hypot(dx, dy));
        return { vol: Math.max(0.15, Math.min(1.5, Math.pow(160 / d, 1.6))) * (st.modo === 1 ? 0.8 : 1), lado: Math.max(-1, Math.min(1, dx / d * 1.6)), d };
      }
      let ultimo = '';
      function dibujar() {
        const dos = st.modo === 2, xl = dos ? IZQ : MEDIO, xr = dos ? DER : MEDIO, l = oido(xl), r = oido(xr);
        const junto = par && !dos ? 38 : 0; // los que vienen de a dos arrancan pegados
        pos(q('.nv-es-par.l'), xl - junto, Y); pos(q('.nv-es-par.r'), xr + junto, Y); pos(vos, st.x, st.y);
        q('.nv-es-ondas.l').style.transform = `translate(${xl}px, ${Y}px)`; q('.nv-es-ondas.r').style.transform = `translate(${xr}px, ${Y}px)`;
        pos(q('.nv-es-ins.g'), dos ? IZQ : MEDIO - 74, 143); pos(q('.nv-es-ins.b'), MEDIO, dos ? 74 : 143); pos(q('.nv-es-ins.t'), dos ? DER : MEDIO + 70, 143);
        tri.setAttribute('d', dos ? `M${IZQ} ${Y + 88}L${st.x} ${st.y}L${DER} ${Y + 88}` : `M${MEDIO} ${Y + 88}L${st.x} ${st.y}`);
        const bien = dos && Math.hypot(st.x - IDEAL.x, st.y - IDEAL.y) < 34, dif = l.d / r.d;
        sala.classList.toggle('bien', bien);
        const t = !dos ? (par ? 'Juntos, toda la música sale del mismo punto.' : 'Con uno solo, toda la música sale del mismo punto.')
          : bien ? 'Este es el mejor lugar: estás igual de cerca de los dos. La guitarra te llega de la izquierda, las teclas de la derecha y el bajo, del medio.'
            : dif < 0.82 ? 'Estás más cerca del izquierdo y la guitarra tapa al resto. Correte al medio.'
              : dif > 1.22 ? 'Estás más cerca del derecho y las teclas tapan al resto. Correte al medio.'
                : 'Vas bien. Buscá el círculo amarillo: ahí quedan parejos los dos.';
        if (t !== ultimo) { dice.textContent = ultimo = t; }
        if (banda) banda.ubicar(l, r);
      }
      function modo(n) {
        st.modo = n; sala.dataset.modo = n;
        sec.querySelectorAll('.nv-es-modos button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.modo) === n)));
        dibujar();
      }
      function sonar(si) {
        if (si && !banda) { try { banda = Banda(); } catch (e) { banda = null; } if (!banda) { window.U.aviso('Tu navegador no permite generar sonido.', { tipo: 'error' }); return; } }
        if (!si && !st.suena) return;
        st.suena = si;
        if (si) { dibujar(); banda.tocar(); } else banda.parar();
        sala.classList.toggle('sonando', si);
        play.setAttribute('aria-pressed', String(si));
        play.querySelector('span').textContent = si ? 'Parar' : 'Escuchar';
      }
      play.addEventListener('click', () => sonar(!st.suena));
      q('.nv-es-modos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) modo(Number(b.dataset.modo)); });

      const mover = (x, y) => { st.x = Math.max(26, Math.min(W - 26, x)); st.y = Math.max(172, Math.min(H - 26, y)); dibujar(); };
      let agarre = null;
      vos.addEventListener('pointerdown', (e) => { if (e.button) return; agarre = { x: e.clientX, y: e.clientY, x0: st.x, y0: st.y, k: W / sala.clientWidth }; vos.classList.add('moviendo'); try { vos.setPointerCapture(e.pointerId); } catch (err) { /* nada */ } });
      vos.addEventListener('pointermove', (e) => { if (agarre) mover(agarre.x0 + (e.clientX - agarre.x) * agarre.k, agarre.y0 + (e.clientY - agarre.y) * agarre.k); });
      const soltar = () => { agarre = null; vos.classList.remove('moviendo'); };
      vos.addEventListener('pointerup', soltar); vos.addEventListener('pointercancel', soltar);
      vos.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, -14], ArrowDown: [0, 14] }[e.key]; if (d) { e.preventDefault(); mover(st.x + d[0], st.y + d[1]); } });

      function boton() {
        const c = q('.nv-es-boton');
        if (!c) return;
        const n = window.Cart.cantidadDe(id), meta = par ? 1 : 2;
        c.innerHTML = n >= meta ? '<button type="button" class="boton nv-es-listo" data-accion="abrir-carrito">Ya están en tu carrito</button>'
          : meta - n === 1 ? `<button type="button" class="boton boton-compra" data-accion="agregar-rapido" data-id="${esc(id)}">${par ? 'Agregar al carrito' : 'Agregar el segundo'}</button>`
            : '<button type="button" class="boton boton-compra" data-par>Agregar los dos</button>';
      }
      sec.addEventListener('click', (e) => { if (e.target.closest('[data-par]')) window.Cart.agregar(id, 2); });
      boton();

      const alOcultar = () => { if (document.hidden) sonar(false); };
      document.addEventListener('visibilitychange', alOcultar);
      const io = window.IntersectionObserver ? new IntersectionObserver((es) => { if (!es[es.length - 1].isIntersecting) sonar(false); }) : null;
      if (io) io.observe(sec);
      actual = { boton, salir() { sonar(false); document.removeEventListener('visibilitychange', alOcultar); if (io) io.disconnect(); } };
      if (reducir()) sec.classList.add('quieto');
      dibujar();
    }

    // Un solo aviso del carrito para todas las fichas
    try { window.Cart.on(() => { try { if (actual) actual.boton(); } catch (e) { /* nada */ } }); } catch (e) { /* nada */ }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['en-estereo'] = {
      vista(d) {
        try {
          if (actual) { actual.salir(); actual = null; }
          if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]);
        } catch (err) { console.warn('En estéreo:', err); }
      }
    };
  } catch (err) { console.warn('En estéreo:', err); }
})();
