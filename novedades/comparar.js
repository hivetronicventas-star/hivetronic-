/* novedades/comparar.js — 2026-12-19 — "Comparalos": el botón de la ficha y la bandeja.
   Idea tomada de Samsung (samsung.com, "Compare models": elegís hasta 3 equipos y quedan en una lista de
   "seleccionados" con 3 lugares). En la ficha, "Comparar" (al lado de "Guardar"): la foto vuela hasta una bandeja
   abajo a la izquierda con 3 lugares, que lleva a #/comparar (la pantalla está en novedades/comparar-tabla.js).
   La elección vive en este navegador ('nv-comparar'). */
(function () {
  'use strict';
  try {
    const CLAVE = 'nv-comparar';
    const MAX = 3;
    const RUTAS_BANDEJA = ['p', 'c', 'buscar', 'todo', 'ofertas', 'guardados', ''];
    const U = window.U;
    const S = window.Store;
    const esc = U.esc;
    const reducir = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const TILDE = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const CRUZ = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

    // ---------- Lista ----------
    function leer() {
      const v = U.leer(CLAVE, []);
      return Array.isArray(v) ? v.filter((id, i, a) => typeof id === 'string' && S.producto(id) && a.indexOf(id) === i).slice(0, MAX) : [];
    }
    const esta = (id) => leer().indexOf(id) !== -1;
    function guardar(lista) {
      U.guardar(CLAVE, lista.slice(0, MAX));
      refrescar();
    }
    const foto = (p) => window.Art.producto(p).replace(/\salt="[^"]*"/, ' alt=""');

    // ---------- Ficha y bandeja ----------
    function filaFicha(info) {
      let f = info.querySelector('.nv-acciones-ficha');
      if (!f) {
        f = document.createElement('div');
        f.className = 'nv-acciones-ficha';
        const c = info.querySelector('.ficha-compra');
        if (c) c.after(f); else info.appendChild(f);
      }
      return f;
    }

    function estadoFicha(b) {
      const si = esta(b.dataset.nvCmpFicha);
      b.setAttribute('aria-pressed', String(si));
      b.classList.toggle('nv-cmp-si', si);
      b.innerHTML = (si ? TILDE : ICONO) + `<span>${si ? 'Comparando' : 'Comparar'}</span>`;
    }

    function ficha(vista, id) {
      const info = vista.querySelector('.ficha-info');
      const p = S.producto(id);
      if (!info || !p || info.querySelector('.nv-cmp-ficha')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nv-accion nv-cmp-ficha';
      b.dataset.nvCmpFicha = p.id;
      estadoFicha(b);
      filaFicha(info).appendChild(b);
    }

    let bandeja = null;
    let rutaActual = '';
    function dibujarBandeja() {
      const lista = leer();
      const ver = lista.length > 0 && RUTAS_BANDEJA.indexOf(rutaActual) !== -1;
      if (!bandeja) {
        bandeja = document.createElement('div');
        bandeja.className = 'nv-cmp-bandeja';
        bandeja.setAttribute('role', 'region');
        bandeja.setAttribute('aria-label', 'Comparación');
        bandeja.innerHTML = `<a class="nv-cmp-bandeja-ir" href="#/comparar"><span class="nv-cmp-bandeja-slots"></span><span class="nv-cmp-bandeja-txt"></span></a>
          <button type="button" class="nv-cmp-bandeja-x" data-nv-cmpb="vaciar" aria-label="Vaciar la comparación">${CRUZ}</button>
          <span class="visualmente-oculto" aria-live="polite"></span>`;
        document.body.appendChild(bandeja);
      }
      bandeja.hidden = !ver;
      document.body.classList.toggle('nv-cmp-con-bandeja', ver);
      if (!lista.length) return;
      bandeja.querySelector('.nv-cmp-bandeja-slots').innerHTML = [0, 1, 2].map((i) => {
        const p = i < lista.length ? S.producto(lista[i]) : null;
        return `<span class="nv-cmp-bslot${p ? ' nv-cmp-bslot-si' : ''}" data-slot="${i}">${p ? foto(p) : ''}</span>`;
      }).join('');
      bandeja.querySelector('.nv-cmp-bandeja-txt').innerHTML = lista.length === 1
        ? '<strong>Elegí otro</strong><span>1 de 3 para comparar</span>'
        : `<strong>Comparar</strong><span>${lista.length} de 3 elegidos</span>`;
    }

    function anunciar(t) {
      const v = bandeja && bandeja.querySelector('[aria-live]');
      if (v) v.textContent = t;
    }

    function volar(desde, slot) {
      if (reducir() || !desde || !slot || !desde.animate) return;
      const a = desde.getBoundingClientRect();
      const b = slot.getBoundingClientRect();
      if (!a.width || !b.width) return;
      const c = desde.cloneNode(true);
      c.removeAttribute('id');
      c.classList.add('nv-cmp-vuela');
      Object.assign(c.style, { position: 'fixed', left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px', margin: 0, zIndex: 120, pointerEvents: 'none', objectFit: 'contain' });
      document.body.appendChild(c);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const s = b.width / a.width;
      const anim = c.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1, filter: 'drop-shadow(0 0 0 rgba(255,212,0,0))' },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 60}px) scale(${(1 + s) / 2.4})`, opacity: 1, filter: 'drop-shadow(0 0 14px rgba(255,212,0,.9))', offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.2, filter: 'drop-shadow(0 0 6px rgba(255,212,0,.6))' }
      ], { duration: 620, easing: 'cubic-bezier(.45,0,.2,1)' });
      const fin = () => { c.remove(); slot.classList.add('nv-cmp-bslot-pop'); setTimeout(() => slot.classList.remove('nv-cmp-bslot-pop'), 400); };
      anim.onfinish = fin;
      anim.oncancel = fin;
    }

    function refrescar() {
      document.querySelectorAll('[data-nv-cmp-ficha]').forEach(estadoFicha);
      dibujarBandeja();
    }

    // ---------- Clics ----------
    document.addEventListener('click', (e) => {
      try {
        const bf = e.target.closest('[data-nv-cmp-ficha]');
        if (bf) {
          const id = bf.dataset.nvCmpFicha;
          const lista = leer();
          const p = S.producto(id);
          if (lista.indexOf(id) !== -1) {
            guardar(lista.filter((x) => x !== id));
            anunciar('Lo sacaste de la comparación');
          } else if (lista.length >= MAX) {
            U.aviso('Ya elegiste 3. Sacá uno para sumar este.', { tipo: 'error', accion: { texto: 'Ver', fn: () => { location.hash = '#/comparar'; } } });
          } else {
            guardar(lista.concat(id));
            anunciar(`${p ? p.nombre : 'Producto'} sumado a la comparación: ${lista.length + 1} de 3`);
            const img = document.querySelector('.ficha-imagen img, .ficha-imagen svg');
            const slot = bandeja && bandeja.querySelector(`[data-slot="${lista.length}"]`);
            volar(img, slot);
          }
          return;
        }
        const x = e.target.closest('[data-nv-cmpb="vaciar"]');
        if (x) {
          const antes = leer();
          guardar([]);
          U.aviso('Vaciaste la comparación', { accion: { texto: 'Deshacer', fn: () => guardar(antes) } });
        }
      } catch (err) { console.warn('Comparar:', err); }
    });
    window.addEventListener('storage', (e) => { if (e.key === 'hivetronic:' + CLAVE) refrescar(); });

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.comparar = {
      vista(d) {
        try {
          rutaActual = (d && d.partes && d.partes[0]) || '';
          dibujarBandeja();
          if (rutaActual === 'p' && d.partes[1] && d.vista) ficha(d.vista, d.partes[1]);
        } catch (err) { console.warn('Comparar:', err); }
      }
    };
  } catch (err) { console.warn('Comparar:', err); }
})();
