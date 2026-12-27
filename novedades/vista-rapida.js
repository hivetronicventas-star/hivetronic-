/* vista-rapida.js — "Vista rápida" (idea tomada del tema Horizon de Shopify: "Quick view" desde la tarjeta).
   - Cada tarjeta tiene un botón (ojo) abajo a la izquierda de la foto. Abre una hoja desde abajo (en la compu,
     una ventana al centro) con las fotos (se pasan deslizando), el precio de hoy, si hay stock, los colores y
     hasta 4 datos de la ficha, "Agregar", "Ver la ficha completa" y flechas para pasar al producto de al lado
     sin salir del listado (así no perdés el lugar donde estabas).
   - Se cierra con ×, tocando afuera, deslizando la hoja hacia abajo, con Escape o con el "atrás" del celular.
   - Solo datos reales de window.Store. Con movimiento reducido no hay animaciones. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const { esc } = U;
    const reducir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const OJO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/></svg>';
    const FLECHA = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const CRUZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
    const fotosDe = (p) => [p.imagen, ...(p.imagenes || [])].filter((f, i, a) => f && a.indexOf(f) === i);
    const urlDe = (p) => (window.Views && window.Views.urlProducto ? window.Views.urlProducto(p) : '#/p/' + encodeURIComponent(p.id));
    const SIN_DATO = /^(marca|nota|colou?res?|colores de la l[ií]nea|cuidado|seguridad)$/i;

    // ---------- Botón en cada tarjeta ----------
    function botones(raiz) {
      if (!raiz) return;
      raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        try {
          if (t.querySelector(':scope > .nv-vr-capa')) return;
          const p = S.producto(t.dataset.id);
          if (!p || !t.querySelector(':scope > .tarjeta-img')) return;
          const capa = document.createElement('div');
          capa.className = 'nv-vr-capa';
          capa.innerHTML = `<button type="button" class="nv-vr-btn" data-nv-vr="${esc(p.id)}" aria-haspopup="dialog" aria-label="Vista rápida: ${esc(p.nombre)}">${OJO}</button>`;
          t.appendChild(capa);
        } catch (err) { /* una tarjeta rara no frena a las demás */ }
      });
    }

    // ---------- La hoja ----------
    let abierta = null;

    function contenido(p) {
      const cat = S.categoria(p.categoria);
      const fotos = fotosDe(p);
      const enCarrito = window.Cart && window.Cart.cantidadDe ? window.Cart.cantidadDe(p.id) : 0;
      const consultar = S.aConsultar(p), hay = S.disponible(p);
      const colores = (window.Novedades.modulos.colores && window.Novedades.modulos.colores.muestrasHTML) ? window.Novedades.modulos.colores.muestrasHTML(p) : '';
      const datos = Object.entries(p.especificaciones || {}).filter(([k, v]) => v && !SIN_DATO.test(String(k).trim())).slice(0, 4);
      const frase = String(p.descripcion || '').split(/\.\s/)[0] || '';
      const desc = frase && !/\.$/.test(frase) ? frase + '.' : frase;
      const precio = window.Views && window.Views.precio ? window.Views.precio(p) : `<p class="precio">${esc(U.plata(p.precio))}</p>`;
      let compra;
      if (consultar) {
        const wa = S.whatsapp(S.textoConsulta(p));
        compra = wa ? `<a class="boton boton-wa nv-vr-principal" href="${esc(wa)}" target="_blank" rel="noopener">${window.Views && window.Views.iconoWa ? window.Views.iconoWa() : ''}Consultar por WhatsApp</a>` : '';
      } else if (!hay) compra = '<button type="button" class="boton boton-apagado nv-vr-principal" disabled>Sin stock</button>';
      else compra = `<button type="button" class="boton boton-compra nv-vr-principal" data-accion="agregar-rapido" data-id="${esc(p.id)}">${enCarrito ? 'Agregar otro al carrito' : 'Agregar al carrito'}</button>`;
      const estado = consultar ? 'Precio y stock a consultar' : hay ? 'Disponible' : 'Sin stock por ahora';
      return `
        <div class="nv-vr-fotos" style="--cat:${esc(cat ? cat.color : '#3B12D9')}">
          <div class="nv-vr-pista" ${fotos.length > 1 ? `tabindex="0" role="group" aria-roledescription="carrusel" aria-label="Fotos de ${esc(p.nombre)}: deslizá para ver las ${fotos.length}"` : ''}>
            ${fotos.length ? fotos.map((f, k) => `<figure class="nv-vr-foto"><img src="${esc(f)}" alt="${k ? `${esc(p.nombre)} (foto ${k + 1} de ${fotos.length})` : esc(p.nombre)}" ${k ? 'loading="lazy"' : ''} decoding="async" draggable="false"></figure>`).join('')
              : `<figure class="nv-vr-foto">${window.Art ? window.Art.producto(p) : ''}</figure>`}
          </div>
          ${fotos.length > 1 ? `<div class="nv-vr-puntos">${fotos.map((f, k) => `<button type="button" class="${k ? '' : 'activo'}" data-nv-vr-foto="${k}" aria-label="Ver la foto ${k + 1} de ${fotos.length}"${k ? '' : ' aria-current="true"'}><span></span></button>`).join('')}</div><p class="nv-vr-nfotos" aria-hidden="true">1/${fotos.length}</p>` : ''}
        </div>
        <div class="nv-vr-info">
          <p class="nv-vr-marca">${esc([cat ? cat.nombre : '', p.marca].filter(Boolean).join(' · '))}</p>
          <h2 id="nv-vr-titulo" class="nv-vr-nombre" tabindex="-1">${esc(p.nombre)}</h2>
          <div class="nv-vr-precio">${precio}</div>
          <p class="nv-vr-estado ${consultar ? 'consultar' : hay ? 'si' : 'no'}"><span aria-hidden="true"></span>${esc(estado)}${enCarrito ? ` · Ya tenés ${enCarrito} en el carrito` : ''}</p>
          ${colores ? `<div class="nv-vr-colores"><h3>${(window.Novedades.modulos.colores.de(p) || { lista: [] }).lista.length > 1 ? 'Colores' : 'Color'}</h3>${colores}</div>` : ''}
          ${datos.length ? `<dl class="nv-vr-datos">${datos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : desc ? `<p class="nv-vr-desc">${esc(desc.length > 180 ? desc.slice(0, 178).trim() + '…' : desc)}</p>` : ''}
          <div class="nv-vr-acciones">
            ${compra}
            <a class="nv-vr-ficha" href="${esc(urlDe(p))}" data-nv-vr-ficha aria-label="Ver la ficha completa"><span class="nv-vr-ficha-larga">Ver la ficha completa</span><span class="nv-vr-ficha-corta">Ver ficha</span>${FLECHA(1)}</a>
          </div>
        </div>`;
    }

    function abrir(id, desde) {
      const p = S.producto(id);
      if (!p) return;
      if (abierta) abierta.cerrar(true);
      const caja = desde && desde.closest('.grilla, .carril, .fila, #vista');
      const lista = () => {
        const ts = caja ? [...caja.querySelectorAll('.tarjeta[data-id]')].filter((t) => t.getClientRects().length) : [];
        const ids = [];
        ts.forEach((t) => { if (ids.indexOf(t.dataset.id) === -1 && S.producto(t.dataset.id)) ids.push(t.dataset.id); });
        return ids;
      };
      let actual = p.id;
      const quieto = reducir();

      const raiz = document.createElement('div');
      raiz.className = 'nv-vr' + (quieto ? ' nv-vr-quieta' : '');
      raiz.innerHTML = `<div class="nv-vr-fondo" data-nv-vr-cerrar></div>
        <section class="nv-vr-hoja" role="dialog" aria-modal="true" aria-labelledby="nv-vr-titulo">
          <div class="nv-vr-top">
            <span class="nv-vr-asa" aria-hidden="true"></span>
            <p class="nv-vr-tit">Vista rápida <span class="nv-vr-pos"></span></p>
            <div class="nv-vr-nav">
              <button type="button" class="nv-vr-ant" aria-label="Producto anterior">${FLECHA(0)}</button>
              <button type="button" class="nv-vr-sig" aria-label="Producto siguiente">${FLECHA(1)}</button>
            </div>
            <button type="button" class="nv-vr-x" data-nv-vr-cerrar aria-label="Cerrar la vista rápida">${CRUZ}</button>
          </div>
          <div class="nv-vr-cuerpo"></div>
          <p class="visualmente-oculto nv-vr-anuncio" aria-live="polite"></p>
        </section>`;
      document.body.appendChild(raiz);
      const hoja = raiz.querySelector('.nv-vr-hoja'), cuerpo = raiz.querySelector('.nv-vr-cuerpo');
      const bAnt = raiz.querySelector('.nv-vr-ant'), bSig = raiz.querySelector('.nv-vr-sig'), pos = raiz.querySelector('.nv-vr-pos');
      const anuncio = raiz.querySelector('[aria-live]');

      function pintar(nuevoId, anunciar) {
        const q = S.producto(nuevoId);
        if (!q) return;
        actual = q.id;
        cuerpo.innerHTML = contenido(q);
        cuerpo.scrollTop = 0;
        const ids = lista(), i = ids.indexOf(actual);
        const hayNav = ids.length > 1 && i !== -1;
        raiz.querySelector('.nv-vr-nav').hidden = !hayNav;
        pos.textContent = hayNav ? `· ${i + 1} de ${ids.length}` : '';
        bAnt.disabled = !hayNav || i <= 0;
        bSig.disabled = !hayNav || i >= ids.length - 1;
        fotosVivas();
        const af = document.activeElement;
        if (anunciar && (!af || af === document.body || !raiz.contains(af))) { try { cuerpo.querySelector('#nv-vr-titulo').focus({ preventScroll: true }); } catch (err) { /* nada */ } }
        if (anunciar) anuncio.textContent = `${q.nombre}${hayNav ? `, ${i + 1} de ${ids.length}` : ''}`;
      }

      // Puntitos de las fotos según dónde quedó la tira
      function fotosVivas() {
        const pista = cuerpo.querySelector('.nv-vr-pista'), puntos = cuerpo.querySelectorAll('.nv-vr-puntos button'), nf = cuerpo.querySelector('.nv-vr-nfotos');
        if (!pista || !puntos.length) return;
        const marcar = () => {
          const k = Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
          puntos.forEach((s, j) => { s.classList.toggle('activo', j === k); if (j === k) s.setAttribute('aria-current', 'true'); else s.removeAttribute('aria-current'); });
          if (nf) nf.textContent = `${Math.min(k + 1, puntos.length)}/${puntos.length}`;
        };
        pista.addEventListener('scroll', U.debounce(marcar, 60), { passive: true });
        pista.addEventListener('keydown', (e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          e.stopPropagation();
          pista.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * pista.clientWidth, behavior: quieto ? 'auto' : 'smooth' });
        });
      }

      function mover(d) {
        const ids = lista(), i = ids.indexOf(actual), j = i + d;
        if (i === -1 || j < 0 || j >= ids.length) return;
        pintar(ids[j], true);
        // Mantener el listado de atrás alineado con el producto que estás mirando
        try {
          const t = caja && caja.querySelector(`.tarjeta[data-id="${CSS.escape(ids[j])}"]`);
          if (t) t.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
        } catch (err) { /* nada */ }
      }

      // ---------- Cerrar (×, fondo, Escape, "atrás", cambio de pantalla) ----------
      let conHistoria = false;
      try { history.pushState({ nvVr: 1 }, '', location.href); conHistoria = true; } catch (err) { /* nada */ }
      const alVolver = () => cerrar(true);
      const alCambiarRuta = () => cerrar(true);
      window.addEventListener('popstate', alVolver);
      window.addEventListener('hashchange', alCambiarRuta);

      function cerrar(porHistoria, sinFoco) {
        if (abierta !== control) return;
        abierta = null;
        window.removeEventListener('popstate', alVolver);
        window.removeEventListener('hashchange', alCambiarRuta);
        document.removeEventListener('keydown', teclas, true);
        U.bloquearScroll(false);
        if (!porHistoria && conHistoria && history.state && history.state.nvVr) { try { history.back(); } catch (err) { /* nada */ } }
        const fin = () => {
          raiz.remove();
          const af = document.activeElement;
          let vuelta = desde;
          try {
            const t = caja && caja.querySelector(`.tarjeta[data-id="${CSS.escape(actual)}"] .nv-vr-btn`);
            if (t) vuelta = t;
          } catch (err) { /* nada */ }
          if (!sinFoco && vuelta && vuelta.isConnected && (!af || af === document.body)) { try { vuelta.focus({ preventScroll: true }); } catch (err) { /* nada */ } }
        };
        if (quieto) fin();
        else { raiz.classList.add('nv-vr-sale'); setTimeout(fin, 200); }
      }
      const control = { cerrar };
      abierta = control;

      // Ir a la ficha completa sin dejar un "atrás" de más
      function irAFicha(href) {
        const destino = new URL(href, location.href).href;
        if (conHistoria && history.state && history.state.nvVr) {
          const antes = location.href;
          window.removeEventListener('popstate', alVolver);
          window.removeEventListener('hashchange', alCambiarRuta);
          document.removeEventListener('keydown', teclas, true);
          abierta = null;
          U.bloquearScroll(false);
          try { history.replaceState(null, '', destino); } catch (err) { location.href = destino; return; }
          raiz.remove();
          try { window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: antes, newURL: destino })); } catch (err) { location.reload(); }
        } else {
          cerrar(true, true);
          location.href = destino;
        }
      }

      raiz.addEventListener('click', (e) => {
        if (e.target.closest('[data-nv-vr-cerrar]')) { e.preventDefault(); return cerrar(false); }
        const f = e.target.closest('[data-nv-vr-ficha]');
        if (f) { e.preventDefault(); return irAFicha(f.getAttribute('href')); }
        if (e.target.closest('[data-accion="agregar-rapido"]')) { cerrar(false, true); return; } // el carrito se abre solo (app.js)
        const fb = e.target.closest('[data-nv-vr-foto]');
        if (fb) {
          const pista = cuerpo.querySelector('.nv-vr-pista');
          if (pista) pista.scrollTo({ left: Number(fb.dataset.nvVrFoto) * pista.clientWidth, behavior: quieto ? 'auto' : 'smooth' });
          return;
        }
        if (e.target.closest('.nv-vr-ant')) return mover(-1);
        if (e.target.closest('.nv-vr-sig')) return mover(1);
      });
      const teclas = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cerrar(false); return; }
        if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && !(e.target && e.target.closest && e.target.closest('.nv-vr-pista'))) {
          e.preventDefault(); mover(e.key === 'ArrowRight' ? 1 : -1); return;
        }
        if (e.key === 'Tab') {
          const foco = [...hoja.querySelectorAll('a[href], button:not([disabled]), [tabindex="0"]')].filter((x) => x.getClientRects().length);
          if (!foco.length) return;
          const i = foco.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); foco[foco.length - 1].focus(); }
          else if (!e.shiftKey && (i === -1 || i === foco.length - 1)) { e.preventDefault(); foco[0].focus(); }
        }
      };
      document.addEventListener('keydown', teclas, true);

      // ---------- Deslizar hacia abajo para cerrar (desde la parte de arriba de la hoja) ----------
      const top = raiz.querySelector('.nv-vr-top');
      let arrastre = null;
      top.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || e.target.closest('button') || window.innerWidth >= 900) return;
        arrastre = { y: e.clientY, t: performance.now(), dy: 0, id: e.pointerId };
        try { top.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        hoja.classList.add('nv-vr-arrastra');
      });
      top.addEventListener('pointermove', (e) => {
        if (!arrastre || e.pointerId !== arrastre.id) return;
        arrastre.dy = Math.max(0, e.clientY - arrastre.y);
        hoja.style.transform = `translateY(${arrastre.dy}px)`;
      });
      const soltar = (e) => {
        if (!arrastre || (e && e.pointerId !== arrastre.id)) return;
        const { dy, t } = arrastre, vel = dy / Math.max(1, performance.now() - t);
        arrastre = null;
        hoja.classList.remove('nv-vr-arrastra');
        if (dy > 110 || (dy > 40 && vel > 0.6)) { hoja.style.transform = `translateY(${Math.max(dy, hoja.offsetHeight)}px)`; cerrar(false); }
        else hoja.style.transform = '';
      };
      top.addEventListener('pointerup', soltar);
      top.addEventListener('pointercancel', soltar);

      U.bloquearScroll(true);
      pintar(p.id, false);
      requestAnimationFrame(() => raiz.classList.add('nv-vr-entra'));
      try { raiz.querySelector('#nv-vr-titulo').focus({ preventScroll: true }); } catch (err) { /* nada */ }
    }

    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-nv-vr]');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      try { abrir(b.dataset.nvVr, b); } catch (err) { console.warn('Vista rápida:', err); }
    });

    // Tarjetas que aparecen después (filas que se dibujan solas, guardados…)
    let obs = null;
    function vigilar(si) {
      const r = document.getElementById('contenido') || document.body;
      if (si && !obs && r) {
        obs = new MutationObserver(U.debounce(() => { try { botones(document.getElementById('vista')); } catch (e) { /* nada */ } }, 150));
        obs.observe(r, { childList: true, subtree: true });
      } else if (!si && obs) { obs.disconnect(); obs = null; }
    }

    const CON_TARJETAS = ['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'guardados'];
    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['vista-rapida'] = {
      abrir,
      vista(d) {
        try {
          if (!d || !d.vista) return;
          if (abierta) abierta.cerrar(true, true);
          vigilar(CON_TARJETAS.indexOf((d.partes || [])[0] || '') !== -1);
          botones(d.vista);
        } catch (err) { console.warn('Vista rápida:', err); }
      }
    };
  } catch (err) { console.warn('Vista rápida:', err); }
})();
