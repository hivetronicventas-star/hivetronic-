/* novedades/galeria-zoom.js — 2026-12-22 — "Mirala en grande": las fotos del producto a pantalla completa.
   Idea tomada de Amazon (amazon.com, en el celular la foto se abre a pantalla completa, se pasa con el
   dedo y se acerca pellizcando o tocando dos veces).
   - En la ficha: botón con lupa arriba a la derecha (debajo de Rayos X). Tocar la foto también la abre,
     salvo con Rayos X o "Apagá la luz" prendidos.
   - Adentro: deslizás para pasar de foto, pellizcás o tocás dos veces para acercar (hasta 4×), arrastrás
     para moverte, deslizás hacia abajo o tocás × para cerrar. El botón "atrás" del celular también cierra.
   - Compu: flechas, + y −, rueda del mouse, doble clic y Escape. Usa las fotos reales del producto. */
(function () {
  'use strict';
  try {
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const tactil = () => { try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
    const lim = (v, a, b) => Math.max(a, Math.min(b, v));
    const MAX = 4, DOBLE = 2.5;
    const LUPA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.2 15.2L20.5 20.5M10.5 7.8v5.4M7.8 10.5h5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    const FLECHA = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

    const fotosDe = (p) => [p.imagen, ...(p.imagenes || [])].filter((f, i, a) => f && a.indexOf(f) === i);

    let abierto = null; // el visor abierto (uno solo a la vez)

    // ---------- Visor ----------
    function abrir(p, inicio, desde) {
      if (abierto) return;
      const fotos = fotosDe(p);
      if (!fotos.length) return;
      const n = fotos.length;
      let i = lim(inicio || 0, 0, n - 1);
      let s = 1, tx = 0, ty = 0; // zoom de la foto actual
      const quieto = reducir();

      const caja = document.createElement('div');
      caja.className = 'nv-gz' + (quieto ? ' nv-gz-quieto' : '');
      caja.setAttribute('role', 'dialog');
      caja.setAttribute('aria-modal', 'true');
      caja.setAttribute('aria-label', 'Fotos de ' + p.nombre);
      caja.innerHTML = `
        <div class="nv-gz-barra">
          <p class="nv-gz-titulo">${esc(p.nombre)}</p>
          <p class="nv-gz-cuenta" aria-live="polite"></p>
          <button type="button" class="nv-gz-cerrar" aria-label="Cerrar las fotos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
        </div>
        <div class="nv-gz-escena">
          <div class="nv-gz-tira">${fotos.map((f, k) => `<figure class="nv-gz-cuadro"><img src="${esc(f)}" alt="${esc(p.nombre)}${n > 1 ? ` (foto ${k + 1} de ${n})` : ''}" decoding="async" draggable="false"></figure>`).join('')}</div>
          <span class="nv-gz-lectura" aria-hidden="true"></span>
          <p class="nv-gz-ayuda" aria-hidden="true">${tactil() ? 'Tocá dos veces o pellizcá para acercar' : 'Doble clic o rueda del mouse para acercar'}</p>
        </div>
        <div class="nv-gz-pie">
          <div class="nv-gz-zoom" role="group" aria-label="Acercar o alejar">
            <button type="button" class="nv-gz-menos" aria-label="Alejar">${FLECHA('M6 12h12')}</button>
            <button type="button" class="nv-gz-mas" aria-label="Acercar">${FLECHA('M6 12h12M12 6v12')}</button>
          </div>
          ${n > 1 ? `<div class="nv-gz-puntos" aria-hidden="true">${fotos.map(() => '<i></i>').join('')}</div>
          <div class="nv-gz-pasar" role="group" aria-label="Pasar de foto">
            <button type="button" class="nv-gz-ant" aria-label="Foto anterior">${FLECHA('M15 5l-7 7 7 7')}</button>
            <button type="button" class="nv-gz-sig" aria-label="Foto siguiente">${FLECHA('M9 5l7 7-7 7')}</button>
          </div>` : ''}
        </div>`;
      document.body.appendChild(caja);

      const $ = (sel) => caja.querySelector(sel);
      const escena = $('.nv-gz-escena'), tira = $('.nv-gz-tira'), cuenta = $('.nv-gz-cuenta'), lectura = $('.nv-gz-lectura');
      const imgs = [...caja.querySelectorAll('.nv-gz-cuadro img')];
      const puntos = [...caja.querySelectorAll('.nv-gz-puntos i')];
      const bAnt = $('.nv-gz-ant'), bSig = $('.nv-gz-sig'), bMas = $('.nv-gz-mas'), bMenos = $('.nv-gz-menos');

      // Tamaño de la foto dentro de su cuadro (object-fit: contain)
      function medidas() {
        const img = imgs[i];
        const W = escena.clientWidth || 1, H = escena.clientHeight || 1;
        const nw = img.naturalWidth || W, nh = img.naturalHeight || H;
        const r = Math.min(W / nw, H / nh);
        const cw = nw * r, ch = nh * r;
        return { W, H, cw, ch, ox: (W - cw) / 2, oy: (H - ch) / 2 };
      }
      function acotar() {
        const m = medidas();
        const eje = (t, L, c, o) => {
          const tam = c * s;
          if (tam <= L) return (L - tam) / 2 - o * s;
          return lim(t, L - (o + c) * s, -o * s);
        };
        tx = eje(tx, m.W, m.cw, m.ox);
        ty = eje(ty, m.H, m.ch, m.oy);
      }
      function pintarZoom(animar) {
        const img = imgs[i];
        img.classList.toggle('nv-gz-suave', !!animar && !quieto);
        img.style.transform = s === 1 ? '' : `translate(${tx}px, ${ty}px) scale(${s})`;
        caja.classList.toggle('nv-gz-cerca', s > 1.01);
        lectura.textContent = s > 1.01 ? s.toFixed(1).replace('.', ',') + '×' : '';
        bMas.disabled = s >= MAX - 0.01;
        bMenos.disabled = s <= 1.01;
      }
      function zoomEn(nuevo, px, py, animar) {
        const s2 = lim(nuevo, 1, MAX);
        if (s2 === 1) { s = 1; tx = 0; ty = 0; pintarZoom(animar); return; }
        tx = px - (px - tx) * (s2 / s);
        ty = py - (py - ty) * (s2 / s);
        s = s2;
        acotar();
        pintarZoom(animar);
      }
      const centro = () => ({ x: escena.clientWidth / 2, y: escena.clientHeight / 2 });

      function pintarTira(dx, animar) {
        tira.classList.toggle('nv-gz-suave', !!animar && !quieto);
        tira.style.transform = `translateX(calc(${-i * 100}% + ${dx || 0}px))`;
      }
      function ir(k, animar) {
        const nuevo = lim(k, 0, n - 1);
        if (nuevo !== i) { s = 1; tx = 0; ty = 0; pintarZoom(false); }
        i = nuevo;
        pintarTira(0, animar !== false);
        cuenta.textContent = n > 1 ? `${i + 1} / ${n}` : '';
        puntos.forEach((d, k2) => d.classList.toggle('on', k2 === i));
        if (bAnt) bAnt.disabled = i === 0;
        if (bSig) bSig.disabled = i === n - 1;
        pintarZoom(false);
      }

      // ---------- Gestos ----------
      const pts = new Map();
      let g = null; // gesto en curso
      let ultimoToque = null; // para el doble toque
      // Relativo a la escena sin contar su transform (al deslizar hacia abajo se mueve)
      const pos = (e) => ({ x: e.clientX - escena.offsetLeft, y: e.clientY - escena.offsetTop });
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      const medio = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

      function empezarUno(pt) {
        g = { tipo: s > 1.01 ? 'mover' : 'deslizar', x0: pt.x, y0: pt.y, tx0: tx, ty0: ty, t0: performance.now(), eje: null, movio: false };
      }
      escena.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        try { escena.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        pts.set(e.pointerId, pos(e));
        if (pts.size === 2) {
          const [a, b] = [...pts.values()];
          g = { tipo: 'pellizco', d0: dist(a, b) || 1, s0: s, m0: medio(a, b), tx0: tx, ty0: ty, movio: true };
          pintarTira(0, true);
          escena.style.transform = ''; escena.style.opacity = '';
        } else if (pts.size === 1) empezarUno(pts.get(e.pointerId));
      });
      escena.addEventListener('pointermove', (e) => {
        if (!pts.has(e.pointerId) || !g) return;
        const pt = pos(e);
        pts.set(e.pointerId, pt);
        if (g.tipo === 'pellizco' && pts.size >= 2) {
          const [a, b] = [...pts.values()];
          const m = medio(a, b);
          const s2 = lim(g.s0 * (dist(a, b) / g.d0), 1, MAX);
          // la foto sigue a los dedos: el punto bajo el medio inicial queda bajo el medio actual
          tx = m.x - (g.m0.x - g.tx0) * (s2 / g.s0);
          ty = m.y - (g.m0.y - g.ty0) * (s2 / g.s0);
          s = s2;
          if (s === 1) { tx = 0; ty = 0; } else acotar();
          pintarZoom(false);
          return;
        }
        const dx = pt.x - g.x0, dy = pt.y - g.y0;
        if (!g.movio && Math.hypot(dx, dy) > 8) g.movio = true;
        if (g.tipo === 'mover') {
          tx = g.tx0 + dx; ty = g.ty0 + dy;
          acotar(); pintarZoom(false);
        } else if (g.tipo === 'deslizar' && g.movio) {
          if (!g.eje) g.eje = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          if (g.eje === 'x' && n > 1) {
            const borde = (i === 0 && dx > 0) || (i === n - 1 && dx < 0);
            pintarTira(borde ? dx * 0.35 : dx, false);
          } else if (g.eje === 'y' && dy > 0) {
            escena.style.transform = `translateY(${dy}px)`;
            escena.style.opacity = String(lim(1 - dy / 420, 0.4, 1));
          }
        }
      });
      function soltar(e) {
        if (!pts.has(e.pointerId)) return;
        const pt = pts.get(e.pointerId);
        pts.delete(e.pointerId);
        if (!g) return;
        if (g.tipo === 'pellizco') {
          if (pts.size === 1) empezarUno([...pts.values()][0]); // sigue con un dedo: mover
          else { g = null; if (s < 1.05) zoomEn(1, 0, 0, true); }
          return;
        }
        if (pts.size) return;
        const dx = pt.x - g.x0, dy = pt.y - g.y0, dt = Math.max(1, performance.now() - g.t0);
        if (g.tipo === 'deslizar' && g.movio) {
          if (g.eje === 'x' && n > 1) {
            const W = escena.clientWidth;
            if ((dx < -W * 0.18 || dx / dt < -0.5) && i < n - 1) ir(i + 1);
            else if ((dx > W * 0.18 || dx / dt > 0.5) && i > 0) ir(i - 1);
            else pintarTira(0, true);
          } else if (g.eje === 'y') {
            if (dy > 110 || (dy > 40 && dy / dt > 0.6)) { cerrar(); return; }
            escena.classList.add('nv-gz-vuelve');
            escena.style.transform = ''; escena.style.opacity = '';
            setTimeout(() => escena.classList.remove('nv-gz-vuelve'), 260);
          }
        }
        if (!g.movio && e.type === 'pointerup') {
          const ahora = performance.now();
          if (ultimoToque && ahora - ultimoToque.t < 320 && dist(ultimoToque, pt) < 30) {
            ultimoToque = null;
            if (s > 1.01) zoomEn(1, 0, 0, true); else zoomEn(DOBLE, pt.x, pt.y, true);
          } else ultimoToque = { t: ahora, x: pt.x, y: pt.y };
        }
        g = null;
      }
      escena.addEventListener('pointerup', soltar);
      escena.addEventListener('pointercancel', soltar);
      escena.addEventListener('wheel', (e) => {
        e.preventDefault();
        const pt = pos(e);
        zoomEn(s * Math.exp(-e.deltaY * 0.0018), pt.x, pt.y, false);
      }, { passive: false });
      imgs.forEach((img, k) => img.addEventListener('load', () => { if (k === i && s > 1) { acotar(); pintarZoom(false); } }));

      // ---------- Botones y teclado ----------
      $('.nv-gz-cerrar').addEventListener('click', () => cerrar());
      bMas.addEventListener('click', () => { const c = centro(); zoomEn(s < 1.5 ? 2 : s + 1, c.x, c.y, true); });
      bMenos.addEventListener('click', () => { const c = centro(); zoomEn(s <= 2.01 ? 1 : s - 1, c.x, c.y, true); });
      if (bAnt) bAnt.addEventListener('click', () => ir(i - 1));
      if (bSig) bSig.addEventListener('click', () => ir(i + 1));
      caja.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
        else if (e.key === 'ArrowLeft' && s <= 1.01) { e.preventDefault(); ir(i - 1); }
        else if (e.key === 'ArrowRight' && s <= 1.01) { e.preventDefault(); ir(i + 1); }
        else if (e.key === '+' || e.key === '=') { e.preventDefault(); bMas.click(); }
        else if (e.key === '-') { e.preventDefault(); bMenos.click(); }
        else if (e.key === 'Tab') {
          const foco = [...caja.querySelectorAll('button:not([disabled])')];
          if (!foco.length) return;
          const primero = foco[0], ultimo = foco[foco.length - 1];
          if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
          else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
        }
      });
      const alCambiarTam = () => { if (s > 1) { acotar(); pintarZoom(false); } };
      window.addEventListener('resize', alCambiarTam);

      // El "atrás" del celular cierra el visor (sin cambiar de pantalla)
      let conHistoria = false;
      try { history.pushState({ nvGz: 1 }, '', location.href); conHistoria = true; } catch (err) { /* nada */ }
      const alVolver = () => cerrar(true);
      const alCambiarRuta = () => cerrar(true);
      window.addEventListener('popstate', alVolver);
      window.addEventListener('hashchange', alCambiarRuta);

      function cerrar(porHistoria) {
        if (abierto !== control) return;
        abierto = null;
        window.removeEventListener('resize', alCambiarTam);
        window.removeEventListener('popstate', alVolver);
        window.removeEventListener('hashchange', alCambiarRuta);
        if (window.U && window.U.bloquearScroll) window.U.bloquearScroll(false);
        if (!porHistoria && conHistoria && history.state && history.state.nvGz) { try { history.back(); } catch (err) { /* nada */ } }
        const fin = () => { caja.remove(); if (desde && desde.isConnected) { try { desde.focus({ preventScroll: true }); } catch (err) { /* nada */ } } };
        if (quieto) fin();
        else { caja.classList.add('nv-gz-sale'); setTimeout(fin, 180); }
      }
      const control = { cerrar };
      abierto = control;

      if (window.U && window.U.bloquearScroll) window.U.bloquearScroll(true);
      ir(i, false);
      requestAnimationFrame(() => caja.classList.add('nv-gz-entra'));
      try { $('.nv-gz-cerrar').focus({ preventScroll: true }); } catch (err) { /* nada */ }
    }

    // ---------- Ficha: botón y toque en la foto ----------
    function montar(vista, id) {
      const p = S.producto(id);
      const galeria = vista.querySelector('.ficha-galeria');
      if (!p || !galeria || galeria.querySelector('.nv-gz-boton')) return;
      const fotos = fotosDe(p);
      if (!fotos.length) return;

      const actual = () => {
        const img = galeria.querySelector('.ficha-imagen > img.foto');
        const src = img ? img.getAttribute('src') : '';
        const k = fotos.indexOf(src);
        return k < 0 ? 0 : k;
      };
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nv-gz-boton';
      b.setAttribute('aria-label', fotos.length > 1 ? `Ver las ${fotos.length} fotos en pantalla completa` : 'Ver la foto en pantalla completa');
      b.setAttribute('aria-haspopup', 'dialog');
      b.innerHTML = LUPA;
      galeria.appendChild(b);
      b.addEventListener('click', () => abrir(p, actual(), b));

      // Tocar la foto también la abre (no con Rayos X ni "Apagá la luz" prendidos)
      galeria.addEventListener('click', (e) => {
        const img = e.target.closest && e.target.closest('.ficha-imagen > img.foto');
        if (!img || galeria.classList.contains('nv-rx-on') || galeria.classList.contains('nv-al-on')) return;
        abrir(p, actual(), b);
      });
      galeria.querySelectorAll('.ficha-imagen').forEach((v) => v.classList.add('nv-gz-tocable'));
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['galeria-zoom'] = {
      vista(d) {
        try {
          if (abierto) abierto.cerrar(true);
          if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]);
        } catch (err) { console.warn('Mirala en grande:', err); }
      }
    };
  } catch (err) { console.warn('Mirala en grande:', err); }
})();
