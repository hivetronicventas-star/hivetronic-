/* novedades/tipos-tecla.js — 2026-12-14 — "¿Qué tecla te conviene?" en las fichas de teclados.
   Idea tomada de Keychron (sus guías de switches explican el tipo, cómo se siente, cómo suena y para qué sirve).
   Cuatro tipos (membrana, lineal, táctil y clicky) con su curva de fuerza animada, explicación simple y un botón
   para escucharla en "Probá el teclado". Es una guía general: no afirma qué tecla trae cada modelo. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const CLAVE_TIPO = 'nv-tipo-tecla';

    // Curvas en unidades simples: recorrido 0–100 (de suelta a fondo) y fuerza 0–100
    const TIPOS = [
      {
        id: 'membrana', nombre: 'Membrana', nivel: 1,
        siente: 'Blanda y pareja: una goma cede debajo de cada tecla.',
        suena: 'Bajito.',
        ideal: 'Oficina, estudio y casa, cuando no querés hacer ruido.',
        curva: [['M', 0, 10], ['C', 14, 40, 22, 70, 34, 72], ['C', 44, 74, 48, 40, 58, 32], ['L', 84, 36], ['C', 90, 40, 95, 70, 100, 98]],
        activa: 80, hito: { u: 34, f: 72, texto: 'cede la goma' }, evento: 40,
        resumen: 'la goma resiste, cede de golpe y la tecla se activa casi al fondo'
      },
      {
        id: 'lineal', nombre: 'Lineal', nivel: 2,
        siente: 'Lisa de arriba a abajo, sin escalón.',
        suena: 'Medio: un golpe grave al llegar al fondo.',
        ideal: 'Jugar: responde rápido y sin trabas.',
        curva: [['M', 0, 18], ['L', 86, 52], ['C', 91, 54, 95, 72, 100, 98]],
        activa: 45, hito: null, evento: null,
        resumen: 'la fuerza sube pareja y la tecla se activa a mitad de camino'
      },
      {
        id: 'tactil', nombre: 'Táctil', nivel: 2,
        siente: 'Notás un pequeño escalón justo cuando se activa.',
        suena: 'Medio, sin clic.',
        ideal: 'Escribir mucho y también jugar.',
        curva: [['M', 0, 18], ['C', 10, 30, 18, 52, 27, 55], ['C', 33, 57, 37, 40, 42, 38], ['L', 86, 56], ['C', 91, 58, 95, 74, 100, 98]],
        activa: 40, hito: { u: 27, f: 55, texto: 'escalón' }, evento: 30,
        resumen: 'un escalón marca el momento en que la tecla se activa'
      },
      {
        id: 'clicky', nombre: 'Clicky', nivel: 4,
        siente: 'Escalón marcado, con un clic que se siente y se escucha.',
        suena: 'Fuerte: se escucha en toda la habitación.',
        ideal: 'Escribir con ritmo, si a nadie le molesta el ruido.',
        curva: [['M', 0, 18], ['C', 10, 34, 20, 62, 28, 66], ['L', 31, 66], ['L', 35, 36], ['L', 86, 56], ['C', 91, 58, 95, 74, 100, 98]],
        activa: 36, hito: { u: 31, f: 66, texto: 'clic' }, evento: 33,
        resumen: 'la fuerza cae de golpe con un clic justo cuando la tecla se activa'
      }
    ];

    // Área del gráfico dentro del SVG (viewBox 0 0 220 128)
    const X = (u) => +(30 + u * 1.84).toFixed(1);
    const Y = (f) => +(106 - f * 0.94).toFixed(1);
    const camino = (curva) => curva.map(([cmd, ...n]) => cmd + n.map((v, i) => (i % 2 ? Y(v) : X(v))).join(',')).join(' ');

    const esc = (s) => (window.U && window.U.esc ? window.U.esc(s) : String(s));
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const esTeclado = (p) => !!p && /teclado/i.test(p.nombre || '');
    const buscar = (id) => TIPOS.find((t) => t.id === id);

    function grilla() {
      let g = '';
      for (let i = 0; i <= 4; i++) g += `<line x1="${X(0)}" x2="${X(100)}" y1="${Y(i * 25)}" y2="${Y(i * 25)}"/>`;
      for (let i = 0; i <= 4; i++) g += `<line x1="${X(i * 25)}" x2="${X(i * 25)}" y1="${Y(0)}" y2="${Y(100)}"/>`;
      return g;
    }

    function html(p) {
      const wa = window.Store && window.Store.whatsapp
        ? window.Store.whatsapp(`Hola Hivetronic! Quiero saber qué tipo de teclas trae el ${p.nombre}: ¿membrana o mecánicas (lineales, táctiles o clicky)?`)
        : null;
      const tabs = TIPOS.map((t) => `<button type="button" role="tab" class="nv-tt-tab" id="nv-tt-tab-${t.id}" data-tipo="${t.id}" aria-controls="nv-tt-panel" aria-selected="false" tabindex="-1">${t.nombre}</button>`).join('');
      return `
        <div class="nv-tt-cab">
          <h2 id="nv-tt-t">¿Qué tecla te conviene?</h2>
          <p>Así se siente cada tipo cuando apretás la tecla hasta el fondo.</p>
        </div>
        <div class="nv-tt-tabs" role="tablist" aria-label="Tipos de tecla">${tabs}</div>
        <div class="nv-tt-panel" id="nv-tt-panel" role="tabpanel" tabindex="0">
          <div class="nv-tt-osc">
            <div class="nv-tt-osc-cab" aria-hidden="true"><span>Curva de fuerza</span><span class="nv-tt-osc-tipo"></span></div>
            <div class="nv-tt-osc-cuerpo">
              <svg class="nv-tt-tecla" viewBox="0 0 40 92" aria-hidden="true" focusable="false">
                <rect class="nv-tt-base" x="4" y="58" width="32" height="26" rx="4"/>
                <rect class="nv-tt-vastago" x="16" y="38" width="8" height="24" rx="2"/>
                <g class="nv-tt-cap"><path d="M5 16 Q5 10 11 10 H29 Q35 10 35 16 L37 36 Q37 40 33 40 H7 Q3 40 3 36 Z"/><path class="nv-tt-cap-luz" d="M10 14 H30"/></g>
              </svg>
              <svg class="nv-tt-grafico" viewBox="0 0 220 128" role="img" aria-labelledby="nv-tt-svg-t">
                <title id="nv-tt-svg-t"></title>
                <defs><linearGradient id="nv-tt-relleno" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFD400" stop-opacity=".32"/><stop offset="1" stop-color="#FFD400" stop-opacity="0"/></linearGradient></defs>
                <g class="nv-tt-grilla">${grilla()}</g>
                <text class="nv-tt-eje" x="12" y="${Y(50)}" transform="rotate(-90 12 ${Y(50)})" text-anchor="middle">Fuerza</text>
                <text class="nv-tt-eje" x="${X(0)}" y="122">suelta</text>
                <text class="nv-tt-eje" x="${X(50)}" y="122" text-anchor="middle">recorrido</text>
                <text class="nv-tt-eje" x="${X(100)}" y="122" text-anchor="end">al fondo</text>
                <path class="nv-tt-area" d=""/>
                <g class="nv-tt-act"><line y1="${Y(0)}" y2="${Y(100)}"/><text x="3" y="${Y(100) + 9}">se activa</text></g>
                <path class="nv-tt-curva" d=""/>
                <text class="nv-tt-hito" text-anchor="middle"></text>
                <circle class="nv-tt-anillo" r="9"/>
                <circle class="nv-tt-punto" r="4.5"/>
              </svg>
            </div>
          </div>
          <dl class="nv-tt-datos">
            <div><dt>Se siente</dt><dd class="nv-tt-siente"></dd></div>
            <div><dt>Suena</dt><dd><span class="nv-tt-nivel" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="nv-tt-suena"></span></dd></div>
            <div><dt>Ideal para</dt><dd class="nv-tt-ideal"></dd></div>
          </dl>
          <button type="button" class="nv-tt-oir"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg><span>Escuchala en el teclado de prueba</span></button>
        </div>
        <p class="nv-tt-nota">Es una guía general: los teclados de oficina suelen ser de membrana y los mecánicos usan teclas lineales, táctiles o clicky.${wa ? ` ¿No sabés cuál trae este? <a href="${esc(wa)}" target="_blank" rel="noopener">Preguntanos por WhatsApp</a>.` : ''}</p>`;
    }

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id);
      if (!esTeclado(p) || vista.querySelector('.nv-tt')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.nv-pt') || vista.querySelector('.ficha');
      if (!ref) return;
      const caja = document.createElement('section');
      caja.className = 'nv-tt';
      caja.setAttribute('aria-labelledby', 'nv-tt-t');
      caja.innerHTML = html(p);
      ref.insertAdjacentElement('afterend', caja);
      iniciar(caja);
    }

    function iniciar(caja) {
      const $ = (s) => caja.querySelector(s);
      const tabs = [...caja.querySelectorAll('.nv-tt-tab')];
      const panel = $('.nv-tt-panel');
      const curva = $('.nv-tt-curva');
      const area = $('.nv-tt-area');
      const act = $('.nv-tt-act');
      const hito = $('.nv-tt-hito');
      const punto = $('.nv-tt-punto');
      const anillo = $('.nv-tt-anillo');
      const cap = $('.nv-tt-cap');
      const titulo = $('#nv-tt-svg-t');
      const oir = $('.nv-tt-oir');
      let tipo = null, largo = 0, raf = 0, visible = false, inicio = 0, xPrevia = 0;

      function poner(t, x, y) {
        punto.setAttribute('cx', x); punto.setAttribute('cy', y);
        const u = Math.max(0, Math.min(1, (x - X(0)) / (X(100) - X(0))));
        cap.setAttribute('transform', `translate(0 ${(u * 20).toFixed(2)})`);
      }

      function elegir(id, enfocar) {
        const t = buscar(id) || TIPOS[1];
        tipo = t;
        tabs.forEach((b) => {
          const si = b.dataset.tipo === t.id;
          b.setAttribute('aria-selected', String(si));
          b.tabIndex = si ? 0 : -1;
          if (si && enfocar) b.focus();
        });
        panel.setAttribute('aria-labelledby', 'nv-tt-tab-' + t.id);
        caja.dataset.tipo = t.id;
        $('.nv-tt-osc-tipo').textContent = t.nombre;
        $('.nv-tt-siente').textContent = t.siente;
        $('.nv-tt-suena').textContent = t.suena;
        $('.nv-tt-ideal').textContent = t.ideal;
        caja.querySelectorAll('.nv-tt-nivel i').forEach((i, n) => i.classList.toggle('nv-tt-on', n < t.nivel));
        titulo.textContent = `Curva de fuerza de una tecla ${t.nombre.toLowerCase()}: ${t.resumen}.`;

        const d = camino(t.curva);
        curva.setAttribute('d', d);
        area.setAttribute('d', `${d} L${X(100)},${Y(0)} L${X(0)},${Y(0)} Z`);
        act.setAttribute('transform', `translate(${X(t.activa)} 0)`);
        // Cerca del fondo, la etiqueta va a la izquierda de la línea para no pisar la curva
        const etiqueta = act.querySelector('text');
        const izquierda = t.activa > 65;
        etiqueta.setAttribute('x', izquierda ? -3 : 3);
        etiqueta.setAttribute('text-anchor', izquierda ? 'end' : 'start');
        if (t.hito) {
          hito.textContent = t.hito.texto;
          hito.setAttribute('x', Math.min(X(t.hito.u) + 4, 196));
          hito.setAttribute('y', Y(t.hito.f) - 9);
          hito.style.display = '';
        } else hito.style.display = 'none';

        largo = curva.getTotalLength ? curva.getTotalLength() : 0;
        anillo.classList.remove('nv-tt-pulso');
        if (reducir() || !largo) {
          curva.style.strokeDasharray = ''; curva.style.strokeDashoffset = '';
          estatico();
        } else {
          curva.style.transition = 'none';
          curva.style.strokeDasharray = String(largo);
          curva.style.strokeDashoffset = String(largo);
          void curva.getBoundingClientRect();
          curva.style.transition = '';
          curva.style.strokeDashoffset = '0';
          inicio = performance.now();
          xPrevia = 0;
        }
        anclar();
      }

      // Sin animación: el punto queda donde la tecla se activa
      function estatico() {
        if (!tipo) return;
        const pt = punto_en_x(X(tipo.activa));
        poner(tipo, pt.x, pt.y);
      }
      function punto_en_x(x) {
        if (!largo) return { x, y: Y(0) };
        let lo = 0, hi = largo;
        for (let i = 0; i < 22; i++) {
          const m = (lo + hi) / 2;
          if (curva.getPointAtLength(m).x < x) lo = m; else hi = m;
        }
        return curva.getPointAtLength(hi);
      }

      // Ciclo: baja (1,2 s), queda al fondo, sube (0,8 s) y pausa
      const BAJA = 1200, FONDO = 350, SUBE = 800, PAUSA = 650, CICLO = BAJA + FONDO + SUBE + PAUSA;
      const suave = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      function cuadro(ahora) {
        raf = 0;
        if (!caja.isConnected) return;
        if (!visible || reducir() || !largo) { estatico(); return; }
        const t = (ahora - inicio) % CICLO;
        let u;
        if (t < BAJA) u = suave(t / BAJA);
        else if (t < BAJA + FONDO) u = 1;
        else if (t < BAJA + FONDO + SUBE) u = 1 - suave((t - BAJA - FONDO) / SUBE);
        else u = 0;
        const pt = curva.getPointAtLength(u * largo);
        poner(tipo, pt.x, pt.y);
        if (tipo.evento != null) {
          const ex = X(tipo.evento);
          if (xPrevia < ex && pt.x >= ex) {
            anillo.setAttribute('cx', pt.x); anillo.setAttribute('cy', pt.y);
            anillo.classList.remove('nv-tt-pulso');
            void anillo.getBoundingClientRect();
            anillo.classList.add('nv-tt-pulso');
          }
        }
        xPrevia = pt.x;
        raf = requestAnimationFrame(cuadro);
      }
      function anclar() { if (!raf && visible && !reducir()) raf = requestAnimationFrame(cuadro); }

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((entradas) => {
          visible = entradas.some((e) => e.isIntersecting);
          if (!caja.isConnected) { io.disconnect(); return; }
          if (visible) { inicio = performance.now(); xPrevia = 0; anclar(); }
        }, { threshold: 0.2 });
        io.observe(caja);
      } else visible = true;

      tabs.forEach((b, i) => {
        b.addEventListener('click', () => elegir(b.dataset.tipo, false));
        b.addEventListener('keydown', (e) => {
          let n = -1;
          if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') n = 0;
          else if (e.key === 'End') n = tabs.length - 1;
          if (n < 0) return;
          e.preventDefault();
          elegir(tabs[n].dataset.tipo, true);
        });
      });

      oir.addEventListener('click', () => {
        const pt = N.modulos['probar-teclado'];
        if (!pt || typeof pt.escuchar !== 'function') { oir.hidden = true; return; }
        const sono = pt.escuchar(tipo.id);
        if (!sono && window.U && window.U.aviso) window.U.aviso('Activá el sonido del teclado de prueba para escucharla.');
      });

      caja._nvElegir = (id) => elegir(id, false);
      const guardado = leer(CLAVE_TIPO);
      elegir(buscar(guardado) ? guardado : 'lineal', false);
    }

    // Si eligen el tipo en "Probá el teclado", la guía muestra el mismo
    document.addEventListener('nv:tipo-tecla', (e) => {
      try {
        const caja = document.querySelector('.nv-tt');
        const id = e.detail && e.detail.tipo;
        if (caja && caja._nvElegir && buscar(id) && caja.dataset.tipo !== id) caja._nvElegir(id);
      } catch (err) { /* nada */ }
    });

    N.modulos['tipos-tecla'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Tipos de tecla:', err); }
      }
    };
  } catch (err) { console.warn('Tipos de tecla:', err); }
})();
