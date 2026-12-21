/* novedades/probador.js — 2026-12-21 — "Probá tu celu" (#/probador) y su acceso en las fichas de celulares.
   Idea tomada de Back Market (backmarket.com: cada celular reacondicionado pasa una revisión de pantalla, táctil,
   parlantes, micrófonos, botones, cámaras, carga y batería). Acá esa revisión la hace la persona que lo recibe,
   desde el mismo celular: colores a pantalla completa, grilla táctil, sonido izquierda/derecha, vibración y una
   lista de lo que se prueba a mano. Todo pasa en el celular: no se manda nada; el avance queda guardado ahí. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    const CLAVE = 'nv-probador';
    const COLORES = [['Negro', '#000000'], ['Blanco', '#FFFFFF'], ['Rojo', '#FF0000'], ['Verde', '#00FF00'], ['Azul', '#0000FF'], ['Gris', '#808080']];
    const TESTS = [['pantalla', 'Pantalla'], ['tactil', 'Táctil'], ['sonido', 'Sonido'], ['vibracion', 'Vibración']];
    const MANO = [
      ['botones', 'Botones', 'Subí y bajá el volumen, bloqueá y desbloqueá (y probá el de silencio o Acción, si tiene).'],
      ['camaras', 'Cámaras', 'Sacá una foto con la de atrás y otra con la de adelante, y prendé el flash.'],
      ['micro', 'Micrófono', 'Grabá un audio de WhatsApp y escuchalo.'],
      ['carga', 'Carga', 'Enchufalo y fijate que aparezca el símbolo de carga.'],
      ['desbloqueo', 'Desbloqueo', 'Configurá Face ID o la huella, según el modelo.'],
      ['conexion', 'Conexiones', 'Conectate al WiFi y al Bluetooth, y fijate que el chip tome señal.'],
      ['bateria', 'Batería', 'En iPhone: Configuración › Batería › Estado de la batería. Compará con la ficha.']
    ];
    const vibra = () => { try { return typeof navigator.vibrate === 'function'; } catch (e) { return false; } };
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    function leer() {
      try { const d = JSON.parse(localStorage.getItem(CLAVE) || '{}'); return { t: d.t || {}, c: Array.isArray(d.c) ? d.c : [] }; } catch (e) { return { t: {}, c: [] }; }
    }
    function guardar(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* sin almacenamiento, igual anda */ } }
    let datos = leer();
    let cerrarActual = null; // cierra la prueba a pantalla completa que esté abierta

    // ---------- Acceso desde la ficha de celulares ----------
    const ICONO = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><rect x="6" y="2.5" width="12" height="19" rx="2.6" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="m9 12.2 2.1 2.1 4-4.3" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 5h3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
    function ficha(vista, id) {
      const p = S.producto(id);
      const info = vista.querySelector('.ficha-info');
      if (!p || p.categoria !== 'celulares' || !info || info.querySelector('.nv-pr-link')) return;
      const a = document.createElement('a');
      a.className = 'nv-pr-link';
      a.href = '#/probador';
      a.innerHTML = `<span class="nv-pr-link-ico">${ICONO}</span><span class="nv-pr-link-txt"><strong>Cuando te llegue, probalo acá</strong><small>Pantalla, táctil, sonido y más, desde el mismo celu, en un par de minutos.</small></span><span class="nv-pr-link-fl" aria-hidden="true">›</span>`;
      info.appendChild(a);
    }

    // ---------- Pantalla #/probador ----------
    const est = (k) => datos.t[k] || '';
    const textoEstado = (v) => (v === 'ok' ? 'Anduvo bien' : v === 'mal' ? 'Para revisar' : 'Sin probar');

    function marcar(raiz, k, v) {
      if (v) datos.t[k] = v; else delete datos.t[k];
      guardar(datos);
      pintarEstados(raiz);
    }

    function pintarEstados(raiz) {
      TESTS.forEach(([k, nombre]) => {
        const v = est(k);
        const led = raiz.querySelector(`[data-led="${k}"]`);
        if (led) { led.dataset.estado = v; led.querySelector('.visualmente-oculto').textContent = `${nombre}: ${textoEstado(v).toLowerCase()}`; }
        const e = raiz.querySelector(`[data-estado="${k}"]`);
        if (e) { e.textContent = textoEstado(v); e.dataset.v = v; }
      });
      const hechos = MANO.filter(([k]) => datos.c.indexOf(k) !== -1).length;
      const cm = raiz.querySelector('[data-estado="mano"]');
      if (cm) { cm.textContent = `${hechos} de ${MANO.length}`; cm.dataset.v = hechos === MANO.length ? 'ok' : ''; }
      const wa = raiz.querySelector('.nv-pr-wa');
      if (wa) wa.href = S.whatsapp(resumen()) || '#';
    }

    function resumen() {
      const partes = TESTS.filter(([k]) => k !== 'vibracion' || vibra()).map(([k, n]) => `${n}: ${textoEstado(est(k)).toLowerCase()}`);
      const hechos = MANO.filter(([k]) => datos.c.indexOf(k) !== -1).length;
      return `Hola ${S.config.tienda.nombre}! Probé mi celu con el probador de la página. ${partes.join(' · ')} · Pruebas a mano: ${hechos} de ${MANO.length}. Les quería consultar: `;
    }

    const botonesMarca = (k) => `<div class="nv-pr-marca" role="group" aria-label="¿Cómo anduvo?"><button type="button" class="nv-pr-chico" data-marca="${k}" data-v="ok">Anduvo bien</button><button type="button" class="nv-pr-chico" data-marca="${k}" data-v="mal">Algo anda mal</button></div>`;

    function html() {
      const leds = TESTS.filter(([k]) => k !== 'vibracion' || vibra()).map(([k, n]) => `<li class="nv-pr-led" data-led="${k}"><i aria-hidden="true"></i><span aria-hidden="true">${n}</span><span class="visualmente-oculto"></span></li>`).join('');
      const mano = MANO.map(([k, n, t]) => `<li><label class="nv-pr-check"><input type="checkbox" value="${k}" ${datos.c.indexOf(k) !== -1 ? 'checked' : ''}><span class="nv-pr-caja" aria-hidden="true"></span><span><strong>${n}</strong><small>${t}</small></span></label></li>`).join('');
      return `
      <section class="nv-pr">
        <header class="nv-pr-cab">
          <p class="nv-pr-kicker">Diagnóstico Hivetronic</p>
          <h1>Probá tu celu</h1>
          <p>Abrí esta página desde el celular que te llegó y revisalo en un par de minutos. Todo pasa en tu celu: no se manda nada.</p>
          <ul class="nv-pr-leds" role="list" aria-label="Resumen de las pruebas">${leds}</ul>
        </header>
        <ol class="nv-pr-lista">
          <li class="nv-pr-test">
            <div class="nv-pr-tit"><span class="nv-pr-num" aria-hidden="true">1</span><h2>Pantalla</h2><span class="nv-pr-estado" data-estado="pantalla"></span></div>
            <p>Vas a ver ${COLORES.length} colores a pantalla completa. Buscá puntitos que no cambian, manchas, sombras o una imagen que quede marcada. Tocá para pasar de color.</p>
            <button type="button" class="nv-pr-btn" data-abrir="pantalla">Empezar la prueba de colores</button>
          </li>
          <li class="nv-pr-test">
            <div class="nv-pr-tit"><span class="nv-pr-num" aria-hidden="true">2</span><h2>Táctil</h2><span class="nv-pr-estado" data-estado="tactil"></span></div>
            <p>Pintá todos los cuadros con el dedo. Si alguno no se pinta aunque pases varias veces, esa zona puede no responder.</p>
            <button type="button" class="nv-pr-btn" data-abrir="tactil">Empezar la prueba táctil</button>
          </li>
          <li class="nv-pr-test">
            <div class="nv-pr-tit"><span class="nv-pr-num" aria-hidden="true">3</span><h2>Sonido</h2><span class="nv-pr-estado" data-estado="sonido"></span></div>
            <p>Subí el volumen y poné el celu de costado. Si tiene dos parlantes, cada lado suena más fuerte en uno; si tiene uno solo, se escucha todo por el mismo.</p>
            <div class="nv-pr-sonidos" role="group" aria-label="Reproducir un sonido">
              <button type="button" class="nv-pr-son" data-lado="-1"><span class="nv-pr-eq" aria-hidden="true"><i></i><i></i><i></i></span>Izquierda</button>
              <button type="button" class="nv-pr-son" data-lado="0"><span class="nv-pr-eq" aria-hidden="true"><i></i><i></i><i></i></span>Los dos</button>
              <button type="button" class="nv-pr-son" data-lado="1"><span class="nv-pr-eq" aria-hidden="true"><i></i><i></i><i></i></span>Derecha</button>
            </div>
            ${botonesMarca('sonido')}
          </li>
          ${vibra() ? `<li class="nv-pr-test">
            <div class="nv-pr-tit"><span class="nv-pr-num" aria-hidden="true">4</span><h2>Vibración</h2><span class="nv-pr-estado" data-estado="vibracion"></span></div>
            <p>Sacale el modo silencio si hace falta y tocá el botón: tiene que vibrar tres veces.</p>
            <button type="button" class="nv-pr-btn" data-vibrar>Hacer vibrar</button>
            ${botonesMarca('vibracion')}
          </li>` : ''}
          <li class="nv-pr-test">
            <div class="nv-pr-tit"><span class="nv-pr-num" aria-hidden="true">${vibra() ? 5 : 4}</span><h2>Lo que se prueba a mano</h2><span class="nv-pr-estado" data-estado="mano"></span></div>
            <ul class="nv-pr-mano" role="list">${mano}</ul>
          </li>
        </ol>
        <div class="nv-pr-fin">
          <p><strong>¿Algo no anduvo?</strong> Escribinos y contanos qué pasó: el mensaje ya lleva el resumen de tus pruebas.</p>
          <div class="nv-pr-fin-bot">
            <a class="boton boton-compra nv-pr-wa" href="#" target="_blank" rel="noopener">Escribinos por WhatsApp</a>
            <button type="button" class="nv-pr-chico" data-reiniciar>Empezar de nuevo</button>
          </div>
        </div>
      </section>`;
    }

    // ---------- Capa a pantalla completa (colores y táctil) ----------
    function abrirCapa(raiz, clase, etiqueta, origen) {
      if (cerrarActual) cerrarActual();
      const capa = document.createElement('div');
      capa.className = 'nv-pr-capa ' + clase;
      capa.setAttribute('role', 'dialog');
      capa.setAttribute('aria-modal', 'true');
      capa.setAttribute('aria-label', etiqueta);
      capa.tabIndex = -1;
      raiz.appendChild(capa);
      U.bloquearScroll(true);
      try { if (capa.requestFullscreen) capa.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* sin pantalla completa, igual anda */ }
      const atrapar = (e) => {
        if (e.key !== 'Tab') return;
        const f = [...capa.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
        if (!f.length) { e.preventDefault(); capa.focus(); return; }
        const i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      };
      capa.addEventListener('keydown', atrapar);
      const cerrar = () => {
        if (cerrarActual !== cerrar) return;
        cerrarActual = null;
        try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); } catch (e) { /* nada */ }
        U.bloquearScroll(false);
        capa.remove();
        if (capa._alCerrar) capa._alCerrar();
        if (origen && origen.isConnected) origen.focus({ preventScroll: true });
      };
      cerrarActual = cerrar;
      setTimeout(() => capa.focus({ preventScroll: true }), 30);
      return { capa, cerrar };
    }

    function preguntaFinal(capa, titulo, texto, botones) {
      const panel = document.createElement('div');
      panel.className = 'nv-pr-panel';
      panel.innerHTML = `<h2>${titulo}</h2><p>${texto}</p><div class="nv-pr-panel-bot">${botones.map((b, i) => `<button type="button" class="${b.fuerte ? 'nv-pr-btn' : 'nv-pr-chico'}" data-i="${i}">${b.t}</button>`).join('')}</div>`;
      panel.addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) { e.stopPropagation(); botones[Number(b.dataset.i)].fn(); } });
      panel.addEventListener('pointerdown', (e) => e.stopPropagation());
      capa.appendChild(panel);
      setTimeout(() => { const b = panel.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 40);
      return panel;
    }

    function pruebaColores(raiz, origen) {
      const { capa, cerrar } = abrirCapa(raiz, 'nv-pr-colores', 'Prueba de pantalla', origen);
      const pista = document.createElement('p');
      pista.className = 'nv-pr-pista';
      pista.setAttribute('aria-live', 'polite');
      capa.appendChild(pista);
      let i = 0, tPista = 0, terminado = false;
      const mostrar = () => {
        const [nombre, color] = COLORES[i];
        capa.style.background = color;
        pista.textContent = `${i + 1} de ${COLORES.length} · ${nombre} · Tocá para seguir`;
        pista.classList.remove('nv-pr-oculta');
        clearTimeout(tPista);
        tPista = setTimeout(() => pista.classList.add('nv-pr-oculta'), 1600);
      };
      const fin = () => {
        terminado = true;
        clearTimeout(tPista);
        pista.remove();
        capa.style.background = '#0B0820';
        preguntaFinal(capa, '¿Viste algo raro?', 'Puntitos que no cambiaban de color, manchas, sombras o una imagen marcada.', [
          { t: 'No, todo bien', fuerte: true, fn: () => { marcar(raiz, 'pantalla', 'ok'); cerrar(); } },
          { t: 'Sí, vi algo', fn: () => { marcar(raiz, 'pantalla', 'mal'); cerrar(); } },
          { t: 'Ver de nuevo', fn: () => { cerrar(); pruebaColores(raiz, origen); } }
        ]);
      };
      const avanzar = (d) => {
        if (terminado) return;
        i += d;
        if (i < 0) i = 0;
        if (i >= COLORES.length) fin(); else mostrar();
      };
      capa.addEventListener('click', () => avanzar(1));
      capa.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
        else if (terminado) return;
        else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); avanzar(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); avanzar(-1); }
      });
      capa._alCerrar = () => clearTimeout(tPista);
      mostrar();
    }

    function pruebaTactil(raiz, origen) {
      const { capa, cerrar } = abrirCapa(raiz, 'nv-pr-tactil', 'Prueba táctil', origen);
      capa.innerHTML = `<div class="nv-pr-barra"><p><strong>Pintá todos los cuadros</strong><span class="nv-pr-pct" aria-live="off">0 %</span></p><button type="button" class="nv-pr-chico nv-pr-terminar">Terminar</button></div><canvas class="nv-pr-lienzo" aria-hidden="true"></canvas>`;
      const lienzo = capa.querySelector('canvas');
      const pct = capa.querySelector('.nv-pr-pct');
      const ctx = lienzo.getContext('2d');
      let cols = 0, filas = 0, cw = 0, ch = 0, pintadas = null, cuenta = 0, total = 0, listo = false;
      const ultimos = new Map();

      function armar() {
        const r = lienzo.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        lienzo.width = Math.round(r.width * dpr);
        lienzo.height = Math.round(r.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        cols = Math.max(5, Math.round(r.width / 46));
        filas = Math.max(7, Math.round(r.height / 46));
        cw = r.width / cols; ch = r.height / filas;
        pintadas = new Uint8Array(cols * filas);
        total = cols * filas; cuenta = 0;
        ctx.fillStyle = '#0B0820';
        ctx.fillRect(0, 0, r.width, r.height);
        ctx.strokeStyle = 'rgba(185,174,255,.28)';
        ctx.lineWidth = 1;
        for (let x = 0; x < cols; x++) for (let y = 0; y < filas; y++) ctx.strokeRect(x * cw + 2.5, y * ch + 2.5, cw - 5, ch - 5);
        pct.textContent = '0 %';
      }

      function pintar(px, py) {
        const x = Math.floor(px / cw), y = Math.floor(py / ch);
        if (x < 0 || y < 0 || x >= cols || y >= filas) return;
        const k = y * cols + x;
        if (pintadas[k]) return;
        pintadas[k] = 1; cuenta++;
        const g = ctx.createLinearGradient(x * cw, y * ch, x * cw + cw, y * ch + ch);
        g.addColorStop(0, '#FFD400'); g.addColorStop(1, '#FFB000');
        ctx.fillStyle = g;
        ctx.fillRect(x * cw + 2, y * ch + 2, cw - 4, ch - 4);
        pct.textContent = `${Math.floor((cuenta / total) * 100)} %`;
        if (cuenta === total && !listo) {
          listo = true;
          if (vibra()) try { navigator.vibrate(60); } catch (e) { /* nada */ }
          marcar(raiz, 'tactil', 'ok');
          preguntaFinal(capa, '¡Respondió en toda la pantalla!', `Se pintaron los ${total} cuadros.`, [{ t: 'Listo', fuerte: true, fn: cerrar }]);
        }
      }

      function trazo(a, b) {
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const pasos = Math.max(1, Math.ceil(d / (Math.min(cw, ch) / 3)));
        for (let s = 1; s <= pasos; s++) pintar(a.x + ((b.x - a.x) * s) / pasos, a.y + ((b.y - a.y) * s) / pasos);
      }
      const punto = (e) => { const r = lienzo.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
      lienzo.addEventListener('pointerdown', (e) => {
        if (listo) return;
        e.preventDefault();
        try { lienzo.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        const p = punto(e); ultimos.set(e.pointerId, p); pintar(p.x, p.y);
      });
      lienzo.addEventListener('pointermove', (e) => {
        if (listo || !ultimos.has(e.pointerId)) return;
        const lista = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
        (lista.length ? lista : [e]).forEach((ev) => { const p = punto(ev); trazo(ultimos.get(e.pointerId), p); ultimos.set(e.pointerId, p); });
      });
      const soltar = (e) => ultimos.delete(e.pointerId);
      lienzo.addEventListener('pointerup', soltar);
      lienzo.addEventListener('pointercancel', soltar);

      capa.querySelector('.nv-pr-terminar').addEventListener('click', () => {
        if (listo || capa.querySelector('.nv-pr-panel')) return;
        const faltan = total - cuenta;
        if (!cuenta) { cerrar(); return; }
        const panel = preguntaFinal(capa, `Quedan ${faltan} ${faltan === 1 ? 'cuadro' : 'cuadros'} sin pintar`, 'Si pasaste el dedo varias veces y una zona no se pinta, esa parte puede no responder.', [
          { t: 'Seguir pintando', fuerte: true, fn: () => { panel.remove(); capa.focus({ preventScroll: true }); } },
          { t: 'Hay una zona que no responde', fn: () => { marcar(raiz, 'tactil', 'mal'); cerrar(); } },
          { t: 'Salir sin marcar', fn: cerrar }
        ]);
      });
      capa.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } });
      let tRes = 0;
      const alCambiar = () => { clearTimeout(tRes); tRes = setTimeout(() => { if (!listo && capa.isConnected) armar(); }, 200); };
      window.addEventListener('resize', alCambiar);
      capa._alCerrar = () => { window.removeEventListener('resize', alCambiar); clearTimeout(tRes); };
      requestAnimationFrame(armar);
    }

    // ---------- Sonido (generado en el momento, sin archivos) ----------
    let sonando = 0;
    function sonar(lado, boton) {
      let ac = null;
      try {
        ac = window.Lab && typeof window.Lab.audio === 'function' ? window.Lab.audio() : null;
        if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; ac = AC ? (sonar.ac = sonar.ac || new AC()) : null; }
        if (ac && ac.state === 'suspended') ac.resume();
      } catch (e) { ac = null; }
      if (!ac) { U.aviso('Tu navegador no permite generar sonido.', { tipo: 'error' }); return; }
      const t0 = ac.currentTime + 0.03;
      const salida = ac.createGain();
      salida.gain.value = 0.32;
      let nodo = salida;
      if (typeof ac.createStereoPanner === 'function') { const pan = ac.createStereoPanner(); pan.pan.value = lado; salida.connect(pan); nodo = pan; }
      nodo.connect(ac.destination);
      const notas = lado < 0 ? [523.25, 659.25, 783.99] : lado > 0 ? [783.99, 987.77, 1174.66] : [523.25, 659.25, 783.99, 1046.5];
      notas.forEach((f, i) => {
        const t = t0 + i * 0.2;
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.9, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
        o.connect(g); g.connect(salida);
        o.start(t); o.stop(t + 0.4);
      });
      const dur = notas.length * 200 + 250;
      setTimeout(() => { try { salida.disconnect(); nodo.disconnect(); } catch (e) { /* nada */ } }, dur + 300);
      clearTimeout(sonando);
      document.querySelectorAll('.nv-pr-son.nv-pr-suena').forEach((b) => b.classList.remove('nv-pr-suena'));
      boton.classList.add('nv-pr-suena');
      sonando = setTimeout(() => boton.classList.remove('nv-pr-suena'), dur);
    }

    function pantalla(vista) {
      datos = leer();
      document.title = `Probá tu celu | ${S.config.tienda.nombre}`;
      vista.innerHTML = html();
      const raiz = vista.querySelector('.nv-pr');
      if (reducir()) raiz.classList.add('nv-pr-quieta');
      pintarEstados(raiz);

      raiz.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b || b.closest('.nv-pr-capa')) return;
        if (b.dataset.abrir === 'pantalla') pruebaColores(raiz, b);
        else if (b.dataset.abrir === 'tactil') pruebaTactil(raiz, b);
        else if (b.dataset.lado != null) sonar(Number(b.dataset.lado), b);
        else if (b.hasAttribute('data-vibrar')) { try { navigator.vibrate([180, 90, 180, 90, 360]); } catch (err) { /* nada */ } }
        else if (b.dataset.marca) marcar(raiz, b.dataset.marca, b.dataset.v);
        else if (b.hasAttribute('data-reiniciar')) {
          datos = { t: {}, c: [] };
          guardar(datos);
          raiz.querySelectorAll('.nv-pr-mano input').forEach((c) => (c.checked = false));
          pintarEstados(raiz);
          U.aviso('Listo, empezamos de cero.');
        }
      });
      raiz.querySelectorAll('.nv-pr-mano input').forEach((c) => c.addEventListener('change', () => {
        datos.c = [...raiz.querySelectorAll('.nv-pr-mano input:checked')].map((x) => x.value);
        guardar(datos);
        pintarEstados(raiz);
      }));
    }

    window.addEventListener('hashchange', () => { if (cerrarActual) cerrarActual(); });

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['probador'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] === 'p' && d.vista) ficha(d.vista, partes[1]);
        } catch (err) { console.warn('Probador:', err); }
      },
      pantalla(vista, info) {
        try { pantalla(vista, info); } catch (err) { console.warn('Probador:', err); vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir el probador</h1><p>Probá de nuevo en un rato.</p></section>'; }
      }
    };
  } catch (err) { console.warn('Probador:', err); }
})();
