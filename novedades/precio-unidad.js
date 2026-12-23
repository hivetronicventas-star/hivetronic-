/* novedades/precio-unidad.js — 2026-12-22 — "¿Cuánto sale cada GB?": precio por unidad.
   Idea tomada de Amazon (amazon.com muestra, al lado del precio, cuánto sale cada unidad para comparar
   tamaños). Acá: pendrives, memorias y discos muestran cuánto sale cada GB, y los power banks cada
   1.000 mAh. Siempre con el precio de hoy (window.Store) y la capacidad que figura en la ficha.
   - Tarjetas (portada, listados, búsqueda y filas de la ficha): una línea chica debajo del precio.
   - Ficha: el dato grande, en qué puesto queda entre los de su tipo, una escala con todos y el que
     menos sale por unidad. Si un producto no tiene capacidad en la ficha o no tiene precio, no aparece. */
(function () {
  'use strict';
  try {
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const plata = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const cache = new Map();
    let grupos = null;

    // ---------- Capacidad real de la ficha (o del nombre si la ficha no la trae) ----------
    function numero(t) { return Number(String(t).replace(/\./g, '').replace(',', '.')); }

    function gigas(p) {
      const s = p.especificaciones || {};
      const fuente = [s.Capacidad, s.Almacenamiento, p.nombre].filter(Boolean).join(' · ');
      const m = fuente.match(/(\d+(?:,\d+)?)\s*(TB|GB)\b/i);
      if (!m) return 0;
      const n = numero(m[1]) * (/tb/i.test(m[2]) ? 1000 : 1);
      return n > 0 ? n : 0;
    }

    function miliamperes(p) {
      const s = p.especificaciones || {};
      const fuente = [s.Capacidad, s['Batería'], s.Bateria, p.nombre].filter(Boolean).join(' · ');
      const m = fuente.match(/(\d{1,3}(?:\.\d{3})+|\d{4,6})\s*mAh/i);
      return m ? numero(m[1]) : 0;
    }

    function pack(p) {
      const m = String(p.nombre || '').match(/pack\s*(?:de\s*)?x?\s*(\d)\b/i);
      return m ? Math.max(1, Number(m[1])) : 1;
    }

    // { grupo, nombreGrupo, unidad, cada, valor, total, pack }
    function dato(p) {
      if (!p) return null;
      if (cache.has(p.id)) return cache.get(p.id);
      let r = null;
      try {
        if (p.precio > 0 && S.disponible(p) && !S.aConsultar(p)) {
          if (p.categoria === 'almacenamiento') {
            const gb = gigas(p);
            if (gb) {
              const n = pack(p);
              let grupo = p.subcategoria || 'almacenamiento', nombreGrupo = 'productos de almacenamiento';
              if (grupo === 'pendrives') nombreGrupo = 'pendrives';
              else if (grupo === 'micro-sd') nombreGrupo = 'memorias micro SD';
              else if (grupo === 'discos') {
                const ext = /extern/i.test(p.nombre);
                grupo = ext ? 'discos-ext' : 'discos-int';
                nombreGrupo = ext ? 'discos externos' : 'discos internos';
              }
              r = { grupo, nombreGrupo, unidad: 'GB', cada: 'por GB', valor: p.precio / (gb * n), total: gb * n, pack: n };
            }
          } else if (p.categoria === 'cargadores' && p.subcategoria === 'powerbank') {
            const mah = miliamperes(p);
            if (mah >= 1000) r = { grupo: 'powerbank', nombreGrupo: 'power banks', unidad: '1.000 mAh', cada: 'cada 1.000 mAh', valor: p.precio / (mah / 1000), total: mah, pack: 1 };
          }
        }
      } catch (e) { r = null; }
      cache.set(p.id, r);
      return r;
    }

    function todosLosGrupos() {
      if (grupos) return grupos;
      grupos = {};
      (S.productos || []).forEach((p) => {
        const d = dato(p);
        if (!d) return;
        (grupos[d.grupo] = grupos[d.grupo] || []).push({ p, d });
      });
      Object.keys(grupos).forEach((k) => grupos[k].sort((a, b) => a.d.valor - b.d.valor));
      return grupos;
    }

    // ---------- Tarjetas ----------
    function tarjetas(raiz) {
      raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        try {
          if (t.querySelector('.nv-pu')) return;
          const d = dato(S.producto(t.dataset.id));
          const precio = t.querySelector('.precio-bloque');
          if (!d || !precio) return;
          const el = document.createElement('p');
          el.className = 'nv-pu';
          el.innerHTML = `<strong>${plata(d.valor)}</strong> ${esc(d.cada)}`;
          precio.after(el);
        } catch (err) { /* una tarjeta rara no frena a las demás */ }
      });
    }

    // ---------- Ficha ----------
    const ordinal = (n) => n + '.º';

    function ficha(vista, id) {
      const info = vista.querySelector('.ficha-info');
      const p = S.producto(id);
      if (!info || !p || info.querySelector('.nv-pu-ficha')) return;
      const d = dato(p);
      const precio = info.querySelector('.precio-bloque');
      if (!d || !precio) return;

      const lista = todosLosGrupos()[d.grupo] || [];
      const puesto = 1 + lista.filter((x) => Math.round(x.d.valor) < Math.round(d.valor)).length;
      const hay = lista.length >= 3;
      const min = lista.length ? lista[0].d.valor : d.valor;
      const max = lista.length ? lista[lista.length - 1].d.valor : d.valor;
      const pos = (v) => (max > min ? ((v - min) / (max - min)) * 100 : 50);
      const mejor = lista[0];
      const esMejor = puesto === 1;
      const packTxt = d.pack > 1 ? ` (pack de ${d.pack}: ${d.total.toLocaleString('es-AR')} ${d.unidad} en total)` : '';

      const caja = document.createElement('section');
      caja.className = 'nv-pu-ficha' + (reducir() ? '' : ' nv-pu-anima');
      caja.setAttribute('aria-label', 'Precio por ' + d.unidad);
      caja.innerHTML = `
        <div class="nv-pu-cab">
          <p class="nv-pu-dato"><span class="nv-pu-num">${plata(d.valor)}</span> <span class="nv-pu-cada">${esc(d.cada)}</span></p>
          ${hay ? `<p class="nv-pu-puesto${esMejor ? ' nv-pu-top' : ''}">${esMejor ? 'El más barato' : `${ordinal(puesto)} más barato`} ${esc(d.cada)} entre ${lista.length} ${esc(d.nombreGrupo)}</p>` : ''}
        </div>
        ${hay ? `<div class="nv-pu-escala" aria-hidden="true">
          <div class="nv-pu-riel">${lista.map((x, i) => `<i class="${x.p.id === p.id ? 'nv-pu-este' : i === 0 ? 'nv-pu-min' : ''}" style="left:${pos(x.d.valor).toFixed(2)}%;--i:${i}"></i>`).join('')}</div>
          <div class="nv-pu-extremos"><span>${plata(min)}</span><span>${plata(max)}</span></div>
        </div>` : ''}
        ${hay && !esMejor && mejor ? `<p class="nv-pu-mejor">Menos por ${esc(d.unidad)}: <a href="#/p/${encodeURIComponent(mejor.p.id)}">${esc(mejor.p.nombre)}</a> <span>${plata(mejor.d.valor)} ${esc(d.cada)} · ${plata(mejor.p.precio)}</span></p>` : ''}
        <p class="nv-pu-nota">Precio de hoy dividido por ${d.unidad === 'GB' ? 'los GB' : 'los mAh'} de la ficha${esc(packTxt)}.${hay ? ` Compara con los ${esc(d.nombreGrupo)} que hay hoy en la tienda.` : ''}</p>`;
      precio.after(caja);

      if (caja.classList.contains('nv-pu-anima') && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((es) => {
          if (es.some((e) => e.isIntersecting)) { caja.classList.add('nv-pu-ve'); io.disconnect(); }
        }, { threshold: 0.4 });
        io.observe(caja);
      } else caja.classList.add('nv-pu-ve');
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['precio-unidad'] = {
      vista(d) {
        try {
          if (!d || !d.vista) return;
          grupos = null; cache.clear(); // por si cambió el catálogo
          tarjetas(d.vista);
          if ((d.partes || [])[0] === 'p') ficha(d.vista, d.partes[1]);
        } catch (err) { console.warn('Precio por unidad:', err); }
      }
    };
  } catch (err) { console.warn('Precio por unidad:', err); }
})();
