/* novedades/en-avion.js — 2026-12-13 — "¿Lo podés llevar en el avión?" en las fichas de power banks.
   Idea tomada de Anker (explica qué power banks se pueden subir al avión según sus Wh).
   Pasa la capacidad real de la ficha a Wh (mAh × 3,7 V ÷ 1000) y la ubica en un medidor con los
   límites generales de la aviación: hasta 100 Wh en el equipaje de mano, de 100 a 160 Wh con permiso
   de la aerolínea, más de 160 Wh no se permite, y nunca en la valija despachada. */
(function () {
  'use strict';
  try {
    const VOLTS = 3.7;
    const TOPE = 200; // fin de la escala del medidor, en Wh
    const num = (n, dec) => Number(n).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: dec || 0 });

    function capacidad(p) {
      if (!p || p.subcategoria !== 'powerbank') return 0;
      const specs = p.especificaciones || {};
      for (const k of Object.keys(specs)) {
        if (!/bater|capacidad/i.test(k)) continue;
        const m = String(specs[k]).match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,6})\s*mAh/i);
        if (m) {
          const n = Number(m[1].replace(/[.\s]/g, ''));
          if (n >= 1000 && n <= 100000) return n;
        }
      }
      return 0;
    }

    const ICONOS = {
      avion: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M21 15.5v-2l-8-5V3.6a1.6 1.6 0 0 0-3.2 0v4.9l-7.8 5v2l7.8-2.4v4.6L7.6 19.4V21l3.8-1.1 3.8 1.1v-1.6L13 17.7v-4.6z" fill="currentColor"/></svg>',
      ok: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      permiso: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M12 6.5v7" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="18" r="1.8" fill="currentColor"/></svg>',
      no: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="m6.5 6.5 11 11m0-11-11 11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
    };

    function veredicto(wh) {
      if (wh <= 100) return { clase: 'ok', titulo: 'Sí, en el equipaje de mano', fila: 0 };
      if (wh <= 160) return { clase: 'permiso', titulo: 'Solo con permiso de la aerolínea', fila: 1 };
      return { clase: 'no', titulo: 'No se puede llevar en el avión', fila: 2 };
    }

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id);
      const mah = capacidad(p);
      const info = vista.querySelector('.ficha-info');
      if (!mah || !info || info.querySelector('.nv-av')) return;

      const wh = Math.round((mah * VOLTS) / 100) / 10;
      const v = veredicto(wh);
      const x = Math.min(100, (wh / TOPE) * 100);
      const lado = x > 78 ? ' nv-av-der' : x < 16 ? ' nv-av-izq' : '';
      const reglas = ['Hasta 100 Wh: va en el equipaje de mano.', 'De 100 a 160 Wh: solo con permiso de la aerolínea.', 'Más de 160 Wh: no se puede llevar.'];

      const caja = document.createElement('section');
      caja.className = 'nv-av nv-av-' + v.clase;
      caja.setAttribute('aria-labelledby', 'nv-av-t');
      caja.innerHTML = `
        <div class="nv-av-cab">
          <span class="nv-av-ico">${ICONOS.avion}</span>
          <div>
            <h2 id="nv-av-t">¿Lo podés llevar en el avión?</h2>
            <p class="nv-av-veredicto"><span class="nv-av-sello">${ICONOS[v.clase]}</span>${v.titulo}</p>
          </div>
        </div>
        <div class="nv-av-medidor" role="img" aria-label="${num(wh, 1)} Wh. Límites: 100 Wh sin permiso y 160 Wh con permiso de la aerolínea.">
          <div class="nv-av-barra">
            <span class="nv-av-z nv-av-z1"></span><span class="nv-av-z nv-av-z2"></span><span class="nv-av-z nv-av-z3"></span>
            <i class="nv-av-marca${lado}" style="--x:${x.toFixed(2)}%"><b>${num(wh, 1)} Wh</b></i>
          </div>
          <div class="nv-av-escala" aria-hidden="true"><span style="--x:50%">100 Wh</span><span style="--x:80%">160 Wh</span></div>
        </div>
        <p class="nv-av-cuenta">${num(mah)} mAh × 3,7 V ≈ ${num(wh, 1)} Wh</p>
        <ul class="nv-av-reglas">
          ${reglas.map((r, i) => `<li${i === v.fila ? ' class="nv-av-esta" aria-current="true"' : ''}>${r}</li>`).join('')}
          <li>Nunca va en la valija que se despacha.</li>
        </ul>
        <p class="nv-av-nota">Calculado con 3,7 V, el voltaje típico de estas baterías: si la etiqueta del power bank indica los Wh, vale ese dato. Es la regla general de la aviación (IATA); cada aerolínea puede sumar las suyas, como no usarlo durante el vuelo, así que consultala antes de viajar.</p>`;

      // Va debajo de "¿Cuántas cargas te da?" si está, si no arriba de "Cómo te llega"
      const cargas = info.querySelector('.nv-cg');
      const ref = cargas ? cargas.nextSibling : info.querySelector('.formas-entrega');
      ref ? info.insertBefore(caja, ref) : info.appendChild(caja);
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['en-avion'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('En el avión:', err); }
      }
    };
  } catch (err) { console.warn('En el avión:', err); }
})();
