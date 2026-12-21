/* novedades/versiones.js — 2026-12-21 — "Elegí tu versión" en la ficha de producto.
   Idea tomada de Back Market (backmarket.com: cada celular se ofrece en varias versiones —estado y memoria—,
   cada una con su precio, y en los reacondicionados muestra cuánto menos sale que nuevo).
   Junta los productos de la tienda con la misma marca y modelo (especificaciones Marca + Modelo) que cambian
   en memoria, RAM o estado, y muestra cada versión con su precio real de hoy y la diferencia con la que estás viendo.
   Al tocar otra versión, la ficha cambia y el selector queda en el mismo lugar de la pantalla. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    const CLAVES = ['Estado', 'Almacenamiento', 'Capacidad', 'Memoria RAM'];
    let salto = null; // { grupo, top }: al tocar otra versión, para dejar el selector donde estaba

    const norm = (s) => String(s == null ? '' : s).trim().toLowerCase();
    const spec = (p, k) => String((p.especificaciones || {})[k] || '').trim();
    const plata = (n) => U.plata(n);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    // "128 GB" → 128 · "1 TB" → 1024
    function gb(txt) {
      const m = String(txt || '').match(/(\d+(?:[.,]\d+)?)\s*(tb|gb)/i);
      if (!m) return 0;
      const n = parseFloat(m[1].replace(',', '.'));
      return /tb/i.test(m[2]) ? n * 1024 : n;
    }
    const memoria = (p) => spec(p, 'Almacenamiento') || spec(p, 'Capacidad');
    const estadoCorto = (p) => spec(p, 'Estado').replace(/\s*\(.*?\)\s*/g, '').trim();
    const esNuevo = (p) => /^nuevo/i.test(estadoCorto(p));
    const clave = (p) => {
      const e = (p && p.especificaciones) || {};
      return e.Modelo ? [norm(e.Marca || p.marca), norm(e.Modelo), p.categoria].join('|') : '';
    };
    const conPrecio = (p) => !S.aConsultar(p) && Number(p.precio) > 0;

    // Las versiones del mismo modelo, o null si no hay (o si no se pueden distinguir bien)
    function grupo(p) {
      const k = clave(p);
      if (!k) return null;
      const lista = S.productos.filter((x) => x && x.activo !== false && clave(x) === k);
      if (lista.length < 2 || lista.length > 8) return null;
      const cambian = CLAVES.filter((c) => new Set(lista.map((x) => norm(c === 'Estado' ? estadoCorto(x) : spec(x, c)))).size > 1);
      if (!cambian.length) return null;
      const firma = (x) => cambian.map((c) => norm(c === 'Estado' ? estadoCorto(x) : spec(x, c))).join('|');
      if (new Set(lista.map(firma)).size !== lista.length) return null;
      lista.sort((a, b) => (esNuevo(a) ? 0 : 1) - (esNuevo(b) ? 0 : 1) || gb(memoria(a)) - gb(memoria(b)) || gb(spec(a, 'Memoria RAM')) - gb(spec(b, 'Memoria RAM')) || (a.precio || 0) - (b.precio || 0));
      return { k, lista, cambian, modelo: spec(p, 'Modelo') };
    }

    // Qué dice cada tarjeta: lo principal (la memoria, si cambia) y lo demás que cambia
    function rotulos(x, cambian) {
      const partes = [];
      if (cambian.indexOf('Almacenamiento') !== -1 || cambian.indexOf('Capacidad') !== -1) partes.push(memoria(x));
      if (cambian.indexOf('Memoria RAM') !== -1) partes.push(spec(x, 'Memoria RAM') + ' RAM');
      if (cambian.indexOf('Estado') !== -1) partes.push(estadoCorto(x));
      return { principal: partes[0] || '', resto: partes.slice(1) };
    }

    // Chip de memoria: rayitas que suben según cuánta memoria tiene (64 GB = 1 … 1 TB = 5)
    function chip(x) {
      const g = gb(memoria(x));
      const nivel = g ? Math.max(1, Math.min(5, Math.round(Math.log2(g / 32)))) : 0;
      let barras = '';
      for (let i = 0; i < 5; i++) {
        const h = 4 + i * 3;
        barras += `<rect class="${i < nivel ? 'nv-vr-on' : ''}" style="--i:${i}" x="${10.6 + i * 3.2}" y="${26 - h}" width="2.2" height="${h}" rx=".6"/>`;
      }
      let patas = '';
      for (let i = 0; i < 4; i++) {
        const c = 11 + i * 4.6;
        patas += `<path d="M${c} 3v4M${c} 29v4M3 ${c}h4M29 ${c}h4"/>`;
      }
      return `<svg class="nv-vr-chip" viewBox="0 0 36 36" width="36" height="36" aria-hidden="true" focusable="false"><g class="nv-vr-patas">${patas}</g><rect class="nv-vr-cuerpo" x="7" y="7" width="22" height="22" rx="3.5"/>${barras}</svg>`;
    }

    function diferencia(x, p) {
      if (x.id === p.id) return '<span class="nv-vr-dif nv-vr-viendo">Estás viendo</span>';
      if (!conPrecio(x)) return '<span class="nv-vr-dif">Precio a consultar</span>';
      if (!conPrecio(p)) return '';
      const d = Math.round(x.precio - p.precio);
      if (!d) return '<span class="nv-vr-dif">Mismo precio</span>';
      return `<span class="nv-vr-dif ${d < 0 ? 'nv-vr-menos' : ''}"><span aria-hidden="true">${d > 0 ? '+' : '−'} </span>${plata(Math.abs(d))}<span class="visualmente-oculto"> ${d > 0 ? 'más' : 'menos'} que la que estás viendo</span></span>`;
    }

    // Seminuevo contra nuevo, con la misma memoria y RAM (solo precios reales de la tienda)
    function ahorros(g) {
      if (g.cambian.indexOf('Estado') === -1) return [];
      const resto = g.cambian.filter((c) => c !== 'Estado');
      const firma = (x) => resto.map((c) => norm(spec(x, c))).join('|');
      const out = [];
      g.lista.filter((x) => esNuevo(x) && conPrecio(x)).forEach((n) => {
        g.lista.filter((u) => !esNuevo(u) && conPrecio(u) && firma(u) === firma(n)).forEach((u) => {
          if (u.precio >= n.precio) return;
          const ahorro = n.precio - u.precio;
          const pct = Math.round((ahorro / n.precio) * 100);
          const donde = resto.map((c) => (c === 'Memoria RAM' ? spec(n, c) + ' RAM' : spec(n, c))).filter(Boolean).join(' + ');
          out.push({ donde, ahorro, pct, estado: estadoCorto(u) || 'Seminuevo' });
        });
      });
      return out.slice(0, 2);
    }

    function html(g, p) {
      const ops = g.lista.map((x) => {
        const r = rotulos(x, g.cambian);
        const actual = x.id === p.id;
        const sinStock = !S.aConsultar(x) && !S.disponible(x);
        return `<li><a class="nv-vr-op${actual ? ' nv-vr-actual' : ''}" href="#/p/${encodeURIComponent(x.id)}"${actual ? ' aria-current="true"' : ''} data-nv-vr="${U.esc(x.id)}">
            ${chip(x)}
            <span class="nv-vr-txt"><strong>${U.esc(r.principal)}</strong>${r.resto.length ? `<small>${U.esc(r.resto.join(' · '))}</small>` : ''}${sinStock ? '<small class="nv-vr-agotado">Sin stock</small>' : ''}</span>
            <span class="nv-vr-precio">${conPrecio(x) ? plata(x.precio) : 'Consultar'}</span>
            ${diferencia(x, p)}
          </a></li>`;
      }).join('');
      const ah = ahorros(g).map((a) => `<li><span class="nv-vr-pct" aria-hidden="true">−${a.pct}%</span><span>${a.donde ? `En ${U.esc(a.donde)}, el` : 'El'} ${U.esc(a.estado.toLowerCase())} sale <strong>${plata(a.ahorro)} menos</strong> que el nuevo<span class="visualmente-oculto"> (${a.pct} % menos)</span>.</span></li>`).join('');
      return `
        <div class="nv-vr-cab">
          <h2 id="nv-vr-t">Elegí tu versión</h2>
          <p>${g.lista.length} versiones de ${U.esc(g.modelo)} en la tienda</p>
        </div>
        <ul class="nv-vr-lista" role="list">${ops}</ul>
        ${ah ? `<ul class="nv-vr-ahorros" role="list" aria-label="Seminuevo contra nuevo">${ah}</ul>` : ''}`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      const info = vista.querySelector('.ficha-info');
      if (!p || !info || info.querySelector('.nv-vr')) return;
      const g = grupo(p);
      if (!g) { salto = null; return; }

      const caja = document.createElement('section');
      caja.className = 'nv-vr' + (reducir() ? '' : ' nv-vr-anima');
      caja.setAttribute('aria-labelledby', 'nv-vr-t');
      caja.innerHTML = html(g, p);
      const compra = info.querySelector('.ficha-compra');
      compra ? info.insertBefore(caja, compra) : info.appendChild(caja);

      caja.addEventListener('click', (e) => {
        const a = e.target.closest('a.nv-vr-op');
        if (!a) return;
        if (a.classList.contains('nv-vr-actual')) { e.preventDefault(); return; }
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        salto = { grupo: g.k, top: caja.getBoundingClientRect().top };
      });

      // Vino de tocar otra versión: el selector vuelve al mismo lugar de la pantalla y el foco a la versión elegida
      if (salto && salto.grupo === g.k) {
        const s = salto;
        salto = null;
        requestAnimationFrame(() => {
          try {
            if (!caja.isConnected) return;
            const y = window.scrollY + caja.getBoundingClientRect().top - s.top;
            window.scrollTo({ top: Math.max(0, y), behavior: 'instant' });
            const actual = caja.querySelector('.nv-vr-actual');
            if (actual) actual.focus({ preventScroll: true });
          } catch (err) { /* nada */ }
        });
      } else salto = null;
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['versiones'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) { salto = null; return; }
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Versiones:', err); }
      }
    };
  } catch (err) { console.warn('Versiones:', err); }
})();
