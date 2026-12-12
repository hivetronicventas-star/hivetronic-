/* novedades.js — Mejoras diarias de Hivetronic.
   Cada día se suma una mejora acá (y sus estilos en css/novedades.css). El registro está en novedades/registro.md.
   Cómo engancharse:
   - Después de cada pantalla, app.js dispara el evento 'hivetronic:vista' con { ruta, partes, params, vista }.
   - Para una pantalla nueva: Novedades.rutas['nombre'] = (vista, { partes, params, ruta }) => { ... }  → #/nombre
   - Herramientas: window.Store (productos y config), window.U ($, $$, esc, plata, aviso), window.Cart, window.Art, window.Max. */
(function () {
  'use strict';
  window.Novedades = window.Novedades || { rutas: {} };
})();

/* 2026-12-12 — Modo rayos X en la ficha de producto (idea: Sharge, power banks transparentes con pantalla de datos).
   Un botón sobre la foto la pasa a "pantalla futurista": negativo violeta, grilla, línea de escaneo y
   las especificaciones REALES del producto apareciendo como lecturas. */
(function () {
  'use strict';
  try {
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const SIGNOS = '01<>/\\#+=*ABCDEF0123456789';
    let activoId = null; // queda prendido si la misma ficha se vuelve a dibujar
    let animacion = 0;

    // Solo datos reales: especificaciones de la ficha + marca, categoría y modelo
    function lecturas(p) {
      const S = window.Store;
      const specs = Object.entries(p.especificaciones || {}).filter(([k, v]) => k && v != null && String(v).trim() !== '');
      const tiene = (k) => specs.some(([x]) => x.toLowerCase() === k);
      const out = [];
      if (p.marca && !tiene('marca')) out.push(['Marca', p.marca]);
      specs.forEach((x) => out.push([x[0], String(x[1])]));
      const cat = S.categoria && S.categoria(p.categoria);
      if (cat) {
        const sub = (cat.subcategorias || []).find((x) => x.id === p.subcategoria);
        out.push(['Categoría', cat.nombre + (sub ? ' · ' + sub.nombre : '')]);
      }
      if (p.sku && !tiene('modelo')) out.push(['Modelo', p.sku]);
      return out;
    }

    function capa() {
      const c = document.createElement('div');
      c.className = 'nv-rx-capa';
      c.setAttribute('aria-hidden', 'true');
      c.innerHTML = '<i class="nv-rx-esq nv-rx-e1"></i><i class="nv-rx-esq nv-rx-e2"></i><i class="nv-rx-esq nv-rx-e3"></i><i class="nv-rx-esq nv-rx-e4"></i><i class="nv-rx-mira"></i><i class="nv-rx-linea"></i><span class="nv-rx-tag">RX · ESCANEO</span>';
      return c;
    }

    function decodificar(els) {
      cancelAnimationFrame(animacion);
      if (reducir()) { els.forEach((el) => (el.textContent = el.dataset.final)); return; }
      const t0 = performance.now();
      const paso = (t) => {
        let falta = false;
        els.forEach((el, i) => {
          const fin = el.dataset.final, dur = 420 + fin.length * 14, ini = i * 110;
          const k = Math.max(0, Math.min(1, (t - t0 - ini) / dur));
          if (k < 1) falta = true;
          const n = Math.floor(fin.length * k);
          let s = fin.slice(0, n);
          for (let j = n; j < fin.length; j++) s += fin[j] === ' ' ? ' ' : k === 0 ? '·' : SIGNOS[(Math.random() * SIGNOS.length) | 0];
          el.textContent = s;
        });
        if (falta) animacion = requestAnimationFrame(paso);
      };
      animacion = requestAnimationFrame(paso);
    }

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id);
      const galeria = vista.querySelector('.ficha-galeria');
      const visor = galeria && galeria.querySelector('.ficha-imagen');
      if (!p || !galeria || !visor || galeria.querySelector('.nv-rx-boton')) return;
      const datos = lecturas(p);
      if (!datos.length) return;

      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'nv-rx-boton';
      boton.setAttribute('aria-pressed', 'false');
      boton.setAttribute('aria-controls', 'nv-rx-panel');
      boton.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span>Rayos X</span>';

      const panel = document.createElement('section');
      panel.className = 'nv-rx-panel';
      panel.id = 'nv-rx-panel';
      panel.setAttribute('aria-label', 'Lecturas del modo rayos X');
      panel.setAttribute('aria-live', 'polite');
      panel.hidden = true;

      visor.after(panel);
      galeria.appendChild(boton);

      // Si cambian la foto con las miniaturas, la capa se vuelve a poner
      const ponerCapa = () => { if (galeria.classList.contains('nv-rx-on') && !visor.querySelector('.nv-rx-capa')) visor.appendChild(capa()); };
      try { new MutationObserver(ponerCapa).observe(visor, { childList: true }); } catch (e) { /* sin observer, igual funciona */ }

      const prender = (animar) => {
        galeria.classList.add('nv-rx-on');
        boton.setAttribute('aria-pressed', 'true');
        ponerCapa();
        panel.innerHTML = `<p class="nv-rx-cab"><span class="nv-rx-punto"></span>Lecturas de la ficha<span class="nv-rx-cuenta">${datos.length} ${datos.length === 1 ? 'dato' : 'datos'}</span></p>
          <dl class="nv-rx-lista">${datos
            .map(([k, v], i) => `<div class="nv-rx-fila" style="--i:${i}"><dt><span class="nv-rx-n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${esc(k)}</dt><dd><span class="visualmente-oculto">${esc(v)}</span><span class="nv-rx-val" aria-hidden="true" data-final="${esc(v)}">${animar && !reducir() ? '' : esc(v)}</span></dd></div>`)
            .join('')}</dl>
          <p class="nv-rx-pie">Datos tal cual figuran en la ficha del producto.</p>`;
        panel.hidden = false;
        if (animar) decodificar([...panel.querySelectorAll('.nv-rx-val')]);
        activoId = id;
      };
      const apagar = () => {
        cancelAnimationFrame(animacion);
        galeria.classList.remove('nv-rx-on');
        boton.setAttribute('aria-pressed', 'false');
        const c = visor.querySelector('.nv-rx-capa');
        if (c) c.remove();
        panel.hidden = true;
        panel.innerHTML = '';
        activoId = null;
      };
      boton.addEventListener('click', () => {
        const on = boton.getAttribute('aria-pressed') !== 'true';
        on ? prender(true) : apagar();
        try { if (on && navigator.vibrate && !reducir()) navigator.vibrate(12); } catch (e) { /* nada */ }
      });
      galeria.addEventListener('keydown', (e) => { if (e.key === 'Escape' && galeria.classList.contains('nv-rx-on')) { apagar(); boton.focus(); } });
      if (activoId === id) prender(false);
    }

    document.addEventListener('hivetronic:vista', (e) => {
      try {
        const d = e.detail || {};
        const partes = d.partes || [];
        if (partes[0] !== 'p' || !d.vista || partes[1] !== activoId) activoId = null;
        if (partes[0] !== 'p' || !d.vista) return;
        montar(d.vista, partes[1]);
      } catch (err) { console.warn('Modo rayos X:', err); }
    });
  } catch (err) { console.warn('Modo rayos X:', err); }
})();
