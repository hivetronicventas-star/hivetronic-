/* novedades/probar-teclado.js — 2026-12-14 — "Probá el teclado" en las fichas de teclados.
   Idea tomada de Keychron (sus pruebas de sonido de tipeo comparan tipos de tecla en un mismo teclado).
   Mini teclado en pantalla que suena al tocarlo (sonido generado con Web Audio, sin archivos), con cuatro
   tipos de tecla para comparar y un test de tipeo de 15 segundos con palabras por minuto.
   Los sonidos son de referencia de cada tipo: no son la grabación del modelo. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};

    const DURACION = 15;
    const CLAVE_TIPO = 'nv-tipo-tecla';
    const CLAVE_RECORD = 'nv-pt-record';
    const CLAVE_MUDO = 'nv-pt-mudo';
    const TIPOS = [
      { id: 'membrana', nombre: 'Membrana', sub: 'Suave' },
      { id: 'lineal', nombre: 'Lineal', sub: 'Lisa' },
      { id: 'tactil', nombre: 'Táctil', sub: 'Escalón' },
      { id: 'clicky', nombre: 'Clicky', sub: 'Con clic' }
    ];
    const FILAS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
    const PALABRAS = ('casa mesa gato luna verde cable carga ritmo tecla pila radio voz nube bajo alto cerca playa fiesta ' +
      'barrio mate sol mar tren puerta libro mundo calle noche fuego viento hoja piso rojo azul negro blanco amigo juego ' +
      'sonido parlante enchufe pantalla celular año sueño niño baño señal pan agua tarde campo perro plaza banco cine foto mano').split(' ');

    const esc = (s) => (window.U && window.U.esc ? window.U.esc(s) : String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'));
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const guardar = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) { /* sin almacenamiento, igual anda */ } };
    const tipoValido = (t) => TIPOS.some((x) => x.id === t);
    const esTeclado = (p) => !!p && /teclado/i.test(p.nombre || '');
    const nombreTipo = (t) => (TIPOS.find((x) => x.id === t) || TIPOS[1]).nombre;

    let tipoActual = tipoValido(leer(CLAVE_TIPO)) ? leer(CLAVE_TIPO) : 'lineal';
    let mudo = leer(CLAVE_MUDO) === '1';

    // ---------- Sonido (Web Audio, sin archivos) ----------
    let propio = null, salida = null, ruido = null;
    function contexto() {
      try {
        let c = window.Lab && typeof window.Lab.audio === 'function' ? window.Lab.audio() : null;
        if (!c) {
          if (!propio) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            propio = new AC();
          }
          c = propio;
        }
        if (c.state === 'suspended') c.resume().catch(() => {});
        if (!salida || salida.context !== c) {
          salida = c.createGain();
          salida.gain.value = 0.9;
          salida.connect(c.destination);
          ruido = c.createBuffer(1, Math.floor(c.sampleRate * 0.25), c.sampleRate);
          const d = ruido.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        }
        return c;
      } catch (e) { return null; }
    }

    function envolvente(g, t, pico, dur) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + 0.0015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    }
    function rafaga(c, t, dur, filtro, frec, q, pico) {
      const s = c.createBufferSource();
      s.buffer = ruido;
      s.playbackRate.value = 0.9 + Math.random() * 0.2;
      const f = c.createBiquadFilter();
      f.type = filtro; f.frequency.value = frec; f.Q.value = q;
      const g = c.createGain();
      envolvente(g, t, pico, dur);
      s.connect(f); f.connect(g); g.connect(salida);
      s.start(t, Math.random() * 0.12, dur + 0.03);
    }
    function golpe(c, t, f0, f1, dur, pico, forma) {
      const o = c.createOscillator();
      o.type = forma || 'sine';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = c.createGain();
      envolvente(g, t, pico, dur);
      o.connect(g); g.connect(salida);
      o.start(t); o.stop(t + dur + 0.03);
    }

    // Devuelve true si sonó (en el celular, el primer toque puede llegar antes de que el audio esté habilitado)
    function sonar(tipo, subida, grave, en) {
      if (mudo) return true;
      const c = contexto();
      if (!c || c.state !== 'running') return false;
      const t = c.currentTime + 0.004 + (en || 0);
      const v = 0.88 + Math.random() * 0.24;
      const k = grave ? 0.72 : 1;
      if (subida) {
        if (tipo === 'membrana') rafaga(c, t, 0.02, 'lowpass', 900 * k, 0.7, 0.05 * v);
        else if (tipo === 'clicky') { rafaga(c, t, 0.008, 'highpass', 3200, 0.8, 0.22 * v); rafaga(c, t + 0.004, 0.02, 'bandpass', 2400 * k, 1.2, 0.07 * v); }
        else rafaga(c, t, 0.02, 'bandpass', 2600 * k, 1.1, 0.09 * v);
        return true;
      }
      if (tipo === 'membrana') {
        rafaga(c, t, 0.04, 'lowpass', 1100 * k, 0.8, 0.22 * v);
        golpe(c, t, 150 * k, 80 * k, 0.06, 0.26 * v);
      } else if (tipo === 'tactil') {
        rafaga(c, t, 0.012, 'bandpass', 2600, 2, 0.15 * v);
        golpe(c, t + 0.016, 240 * k, 130 * k, 0.07, 0.28 * v, 'triangle');
        rafaga(c, t + 0.016, 0.03, 'bandpass', 1700 * k, 1.3, 0.38 * v);
      } else if (tipo === 'clicky') {
        rafaga(c, t, 0.01, 'highpass', 3600, 0.9, 0.48 * v);
        golpe(c, t, 3000, 2300, 0.02, 0.09 * v);
        golpe(c, t + 0.02, 230 * k, 130 * k, 0.06, 0.2 * v, 'triangle');
        rafaga(c, t + 0.02, 0.025, 'bandpass', 2000 * k, 1.2, 0.24 * v);
      } else {
        golpe(c, t, 260 * k, 140 * k, 0.07, 0.3 * v, 'triangle');
        rafaga(c, t, 0.028, 'bandpass', 1900 * k, 1.3, 0.4 * v);
      }
      return true;
    }

    // Ejecuta fn apenas el audio esté habilitado (el primer toque puede dejarlo en pausa un instante)
    function alSonar(fn) {
      const c = contexto();
      if (!c) return false;
      if (c.state === 'running') fn();
      else c.resume().then(fn).catch(() => {});
      return true;
    }

    // Una ráfaga corta de tipeo con el tipo elegido (para "Escuchala")
    function muestra(tipo) {
      const pasos = [0, 0.13, 0.25, 0.4, 0.52];
      pasos.forEach((en, i) => { sonar(tipo, false, i === 3, en); sonar(tipo, true, i === 3, en + 0.07); });
    }

    // ---------- Armado ----------
    const ICONO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 9h2M11 9h2M15 9h2M7 12.5h2M11 12.5h2M15 12.5h2M8 16h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    const PARLANTE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path class="nv-pt-ondas" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path class="nv-pt-cruz" d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

    function teclasHtml() {
      const lista = [];
      FILAS.forEach((fila, r) => {
        fila.split('').forEach((k, i) => lista.push({ k, etiqueta: k, col: (r === 2 ? 2 : 1) + i * 2, span: 2, fila: r }));
      });
      lista.push({ k: 'borrar', etiqueta: '⌫', aria: 'Borrar', col: 16, span: 5, fila: 2 });
      lista.push({ k: ' ', etiqueta: 'espacio', aria: 'Espacio', col: 5, span: 12, fila: 3 });
      return lista.map((t) => {
        const cx = t.col - 1 + t.span / 2, cy = t.fila * 2.8;
        return `<button type="button" class="nv-pt-k${t.span > 2 ? ' nv-pt-ancha' : ''}" tabindex="-1" data-k="${esc(t.k)}" data-cx="${cx}" data-cy="${cy}"` +
          ` style="grid-column:${t.col} / span ${t.span};grid-row:${t.fila + 1}"${t.aria ? ` aria-label="${t.aria}"` : ''}>${esc(t.etiqueta)}</button>`;
      }).join('');
    }

    function html() {
      const tipos = TIPOS.map((t) => `<label class="nv-pt-op"><input type="radio" name="nv-pt-tipo" value="${t.id}"${t.id === tipoActual ? ' checked' : ''}><span>${t.nombre}<small>${t.sub}</small></span></label>`).join('');
      return `
        <div class="nv-pt-cab">
          <span class="nv-pt-ico">${ICONO}</span>
          <div>
            <h2 id="nv-pt-t">Probá el teclado</h2>
            <p>Tocá las teclas y compará cómo suena cada tipo.</p>
          </div>
          <button type="button" class="nv-pt-mudo" aria-pressed="${mudo}" aria-label="Silenciar" title="Silenciar">${PARLANTE}</button>
        </div>
        <fieldset class="nv-pt-tipos">
          <legend class="visualmente-oculto">Tipo de tecla</legend>
          ${tipos}
        </fieldset>
        <div class="nv-pt-pantalla" tabindex="0" role="textbox" aria-label="Pantalla de prueba: escribí con tu teclado o tocá las teclas de abajo" aria-describedby="nv-pt-nota">
          <div class="nv-pt-estado"><span class="nv-pt-modo"></span><span class="nv-pt-tiempo"></span></div>
          <div class="nv-pt-barra" aria-hidden="true"><i></i></div>
          <div class="nv-pt-texto"></div>
        </div>
        <div class="nv-pt-acciones">
          <button type="button" class="nv-pt-boton nv-pt-principal" data-nv-pt="test">Test de 15 segundos</button>
          <button type="button" class="nv-pt-boton nv-pt-secundario" data-nv-pt="libre" hidden>Escribir libre</button>
        </div>
        <div class="nv-pt-teclas" role="group" aria-label="Teclado en pantalla">${teclasHtml()}</div>
        <p class="visualmente-oculto nv-pt-lector" aria-live="polite" aria-atomic="true"></p>
        <p class="nv-pt-nota" id="nv-pt-nota">Los sonidos son de referencia para cada tipo de tecla y se generan ahí mismo, en tu celular o tu compu: no son la grabación de este modelo. Las palabras por minuto se calculan con las letras bien escritas (5 letras = 1 palabra).</p>`;
    }

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id);
      if (!esTeclado(p) || vista.querySelector('.nv-pt')) return;
      const ficha = vista.querySelector('.ficha');
      if (!ficha) return;
      const caja = document.createElement('section');
      caja.className = 'nv-pt';
      caja.setAttribute('aria-labelledby', 'nv-pt-t');
      caja.innerHTML = html();
      ficha.insertAdjacentElement('afterend', caja);
      iniciar(caja);
    }

    function mezcla() {
      const a = PALABRAS.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    }

    function iniciar(caja) {
      const $ = (s) => caja.querySelector(s);
      const pantalla = $('.nv-pt-pantalla');
      const texto = $('.nv-pt-texto');
      const modoEl = $('.nv-pt-modo');
      const tiempoEl = $('.nv-pt-tiempo');
      const barra = $('.nv-pt-barra i');
      const placa = $('.nv-pt-teclas');
      const lector = $('.nv-pt-lector');
      const bTest = $('[data-nv-pt="test"]');
      const bLibre = $('[data-nv-pt="libre"]');
      const bMudo = $('.nv-pt-mudo');
      const teclas = [...caja.querySelectorAll('.nv-pt-k')];
      const porLetra = {};
      teclas.forEach((b) => { porLetra[b.dataset.k] = b; });

      let estado = 'libre'; // libre | listo | test | fin
      let libre = '';
      let palabras = [], idx = 0, escrito = '', hechas = [], pulsos = 0, aciertos = 0, t0 = 0, reloj = 0;
      let resultado = null;

      function pintar() {
        caja.dataset.estado = estado;
        bTest.textContent = estado === 'libre' ? 'Test de 15 segundos' : estado === 'fin' ? 'Otra vez' : 'Cortar el test';
        bLibre.hidden = estado !== 'fin';
        if (estado === 'libre') {
          modoEl.textContent = 'Modo libre';
          tiempoEl.textContent = nombreTipo(tipoActual);
          barra.style.transform = 'scaleX(1)';
          texto.innerHTML = libre
            ? `<span class="nv-pt-libre">${esc(libre)}</span><i class="nv-pt-cursor" aria-hidden="true"></i>`
            : '<span class="nv-pt-vacio">Tocá las teclas…</span><i class="nv-pt-cursor" aria-hidden="true"></i>';
          return;
        }
        if (estado === 'fin') {
          const r = resultado;
          modoEl.textContent = r.record ? '¡Tu nuevo récord!' : 'Resultado';
          tiempoEl.textContent = r.mejor ? `Mejor: ${r.mejor} ppm` : '';
          barra.style.transform = 'scaleX(0)';
          texto.innerHTML = `<div class="nv-pt-fin"><p class="nv-pt-ppm"><strong>${r.ppm}</strong><span>palabras<br>por minuto</span></p>` +
            `<p class="nv-pt-det"><span>Precisión <b>${r.prec} %</b></span><span>Palabras bien <b>${r.bien}</b></span></p></div>`;
          return;
        }
        modoEl.textContent = estado === 'listo' ? 'Empezá a escribir' : 'Test 15 s';
        if (estado === 'listo') { tiempoEl.textContent = '15,0 s'; barra.style.transform = 'scaleX(1)'; }
        const actual = palabras[idx];
        let cur = '';
        const largo = Math.max(actual.length, escrito.length);
        for (let i = 0; i <= largo; i++) {
          if (i === escrito.length) cur += '<i class="nv-pt-cursor" aria-hidden="true"></i>';
          if (i === largo) break;
          const e = escrito[i], a = actual[i];
          if (e == null) cur += `<span class="nv-pt-pend">${esc(a)}</span>`;
          else if (a == null) cur += `<span class="nv-pt-extra">${esc(e)}</span>`;
          else cur += `<span class="${e === a ? 'nv-pt-bien' : 'nv-pt-error'}">${esc(a)}</span>`;
        }
        const previa = hechas.length ? hechas[hechas.length - 1] : null;
        texto.innerHTML = `<span class="nv-pt-linea">` +
          (previa ? `<span class="nv-pt-w ${previa.ok ? 'nv-pt-ok' : 'nv-pt-mal'}">${esc(previa.p)}</span>` : '') +
          `<span class="nv-pt-w nv-pt-actual">${cur}</span>` +
          palabras.slice(idx + 1, idx + 7).map((w) => `<span class="nv-pt-w">${esc(w)}</span>`).join('') + '</span>';
      }

      function anunciarPalabra() { if (estado === 'listo' || estado === 'test') lector.textContent = `Palabra: ${palabras[idx]}`; }

      function preparar() {
        clearInterval(reloj);
        palabras = mezcla(); idx = 0; escrito = ''; hechas = []; pulsos = 0; aciertos = 0; resultado = null;
        estado = 'listo';
        pintar();
        lector.textContent = `Test de 15 segundos. El tiempo arranca con la primera letra. Palabra: ${palabras[0]}`;
      }

      function arrancar() {
        estado = 'test';
        t0 = performance.now();
        reloj = setInterval(tic, 100);
        tic();
      }

      function tic() {
        if (!caja.isConnected) { clearInterval(reloj); return; }
        if (estado !== 'test') return;
        const resta = Math.max(0, DURACION - (performance.now() - t0) / 1000);
        tiempoEl.textContent = resta.toFixed(1).replace('.', ',') + ' s';
        barra.style.transform = `scaleX(${(resta / DURACION).toFixed(4)})`;
        if (resta <= 0) terminar();
      }

      function terminar() {
        clearInterval(reloj);
        let letras = 0, bien = 0;
        hechas.forEach((h) => { if (h.ok) { letras += h.p.length + 1; bien++; } });
        if (escrito && palabras[idx].indexOf(escrito) === 0) letras += escrito.length;
        const ppm = Math.round(letras / 5 / (DURACION / 60));
        const prec = pulsos ? Math.round((aciertos / pulsos) * 100) : 0;
        const anterior = Number(leer(CLAVE_RECORD)) || 0;
        const record = ppm > 0 && ppm > anterior;
        if (record) guardar(CLAVE_RECORD, ppm);
        resultado = { ppm, prec, bien, record: record && anterior > 0, mejor: Math.max(ppm, anterior) };
        estado = 'fin';
        pintar();
        lector.textContent = `Terminó el test: ${ppm} palabras por minuto, ${prec} % de precisión, ${bien} palabras bien.` + (resultado.record ? ' Es tu nuevo récord.' : '');
      }

      function escribir(ch) {
        if (estado === 'fin') return;
        if (estado === 'libre') {
          libre = ch === '\b' ? libre.slice(0, -1) : (libre + ch).slice(-80);
          pintar();
          return;
        }
        if (estado === 'listo') {
          if (ch === ' ' || ch === '\b') return;
          arrancar();
        }
        if (ch === '\b') escrito = escrito.slice(0, -1);
        else if (ch === ' ') {
          if (!escrito) return;
          hechas.push({ p: palabras[idx], ok: escrito === palabras[idx] });
          idx++; escrito = '';
          if (idx > palabras.length - 10) palabras = palabras.concat(mezcla());
          anunciarPalabra();
        } else {
          pulsos++;
          if (palabras[idx][escrito.length] === ch) aciertos++;
          if (escrito.length < 16) escrito += ch;
        }
        pintar();
      }

      // Luz que se expande desde la tecla apretada (como la retroiluminación reactiva)
      function onda(b) {
        if (reducir()) return;
        const cx = Number(b.dataset.cx), cy = Number(b.dataset.cy);
        const lista = [];
        teclas.forEach((t) => {
          const d = Math.hypot(Number(t.dataset.cx) - cx, Number(t.dataset.cy) - cy);
          if (d > 7) return;
          t.style.setProperty('--d', Math.round(d * 30) + 'ms');
          t.style.setProperty('--f', (1 - d / 8).toFixed(2));
          t.classList.remove('nv-pt-onda');
          lista.push(t);
        });
        void placa.offsetWidth;
        lista.forEach((t) => t.classList.add('nv-pt-onda'));
      }

      function bajar(b, k) {
        if (b) { b.classList.add('nv-pt-abajo'); onda(b); }
        const sono = sonar(tipoActual, false, k === ' ');
        escribir(k === 'borrar' ? '\b' : k);
        return sono;
      }
      function subir(b, k, perdido) {
        if (b) b.classList.remove('nv-pt-abajo');
        if (perdido) {
          // El primer toque en el celular habilita el audio recién al soltar: suena ahí
          const c = contexto();
          if (c && c.resume) c.resume().then(() => sonar(tipoActual, false, k === ' ')).catch(() => {});
          return;
        }
        sonar(tipoActual, true, k === ' ');
      }

      // Toques (dedo o mouse)
      const activos = new Map();
      placa.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.nv-pt-k');
        if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
        e.preventDefault();
        // Con mouse, la pantalla queda lista para seguir con el teclado físico
        if (e.pointerType === 'mouse') { try { pantalla.focus({ preventScroll: true }); } catch (err) { /* nada */ } }
        const k = b.dataset.k;
        activos.set(e.pointerId, { b, k, perdido: !bajar(b, k) });
      });
      const soltar = (e) => {
        const a = activos.get(e.pointerId);
        if (!a) return;
        activos.delete(e.pointerId);
        subir(a.b, a.k, a.perdido && e.type === 'pointerup');
      };
      placa.addEventListener('pointerup', soltar);
      placa.addEventListener('pointercancel', soltar);
      placa.addEventListener('pointerleave', soltar);
      // Lectores de pantalla y otras tecnologías que activan con "click" sin puntero
      placa.addEventListener('click', (e) => {
        if (e.detail !== 0) return;
        const b = e.target.closest('.nv-pt-k');
        if (!b) return;
        const k = b.dataset.k;
        bajar(b, k);
        setTimeout(() => subir(b, k, false), 90);
      });

      // Teclado físico (con foco en la pantalla)
      const fisicas = new Map();
      pantalla.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
        let k = e.key;
        if (k === 'Backspace') k = 'borrar';
        else if (k === ' ' || k === 'Spacebar') k = ' ';
        else if (k && k.length === 1) {
          k = k.toLowerCase();
          if (k !== 'ñ') k = k.normalize('NFD').replace(/[̀-ͯ]/g, '');
          if (!/^[a-zñ]$/.test(k)) return;
        } else return;
        e.preventDefault();
        if (e.repeat) { if (k === 'borrar') escribir('\b'); return; }
        const b = porLetra[k] || null;
        bajar(b, k);
        fisicas.set(e.code || k, { b, k });
      });
      pantalla.addEventListener('keyup', (e) => {
        const a = fisicas.get(e.code || e.key);
        if (!a) return;
        fisicas.delete(e.code || e.key);
        subir(a.b, a.k, false);
      });
      pantalla.addEventListener('blur', () => {
        fisicas.forEach((a) => a.b && a.b.classList.remove('nv-pt-abajo'));
        fisicas.clear();
      });

      // Botones
      bTest.addEventListener('click', () => {
        contexto();
        if (estado === 'libre' || estado === 'fin') { preparar(); try { pantalla.focus({ preventScroll: true }); } catch (err) { /* nada */ } }
        else { clearInterval(reloj); estado = 'libre'; pintar(); lector.textContent = 'Test cortado. Modo libre.'; }
      });
      bLibre.addEventListener('click', () => { estado = 'libre'; libre = ''; pintar(); lector.textContent = 'Modo libre.'; });
      bMudo.addEventListener('click', () => {
        mudo = !mudo;
        guardar(CLAVE_MUDO, mudo ? '1' : '0');
        bMudo.setAttribute('aria-pressed', String(mudo));
        if (!mudo) alSonar(() => { sonar(tipoActual, false, false); sonar(tipoActual, true, false, 0.08); });
      });
      caja.querySelectorAll('input[name="nv-pt-tipo"]').forEach((r) => r.addEventListener('change', () => {
        if (!r.checked) return;
        cambiarTipo(r.value, true);
      }));

      pintar();
    }

    function cambiarTipo(tipo, escuchar) {
      if (!tipoValido(tipo)) return;
      tipoActual = tipo;
      guardar(CLAVE_TIPO, tipo);
      document.querySelectorAll('.nv-pt input[name="nv-pt-tipo"]').forEach((r) => { r.checked = r.value === tipo; });
      document.querySelectorAll('.nv-pt[data-estado="libre"] .nv-pt-tiempo').forEach((el) => { el.textContent = nombreTipo(tipo); });
      if (escuchar) alSonar(() => { sonar(tipo, false, false); sonar(tipo, true, false, 0.08); });
      try { document.dispatchEvent(new CustomEvent('nv:tipo-tecla', { detail: { tipo } })); } catch (e) { /* nada */ }
    }

    N.modulos['probar-teclado'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Probá el teclado:', err); }
      },
      // Para la guía de tipos de tecla: elige ese tipo y hace sonar una ráfaga corta
      escuchar(tipo) {
        try {
          if (!tipoValido(tipo)) return false;
          cambiarTipo(tipo, false);
          if (mudo) return false;
          return alSonar(() => muestra(tipo));
        } catch (err) { console.warn('Probá el teclado:', err); return false; }
      },
      tipo: () => tipoActual
    };
  } catch (err) { console.warn('Probá el teclado:', err); }
})();
