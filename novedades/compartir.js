/* novedades/compartir.js — 2026-12-22 — "Compartilo con foto".
   Idea tomada de Amazon (amazon.com, botón "Compartir" en cada producto para mandarlo por mensaje).
   Como el link de la tienda siempre muestra la misma vista previa, acá se arma en el celular una tarjeta
   con la foto, el nombre y el precio de hoy (con la fecha) y se comparte junto con el link al producto:
   - Botón "Compartir con foto" en la fila de Guardar y Comparar.
   - Hoja con la tarjeta y 4 opciones: compartir con foto (el menú del celular), WhatsApp, copiar link y
     bajar la imagen. Todo se arma en el navegador: no se sube nada a ningún lado. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const plata = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5.5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.5" r="2.6"/><path d="M8.3 10.8l7.4-4.1M8.3 13.2l7.4 4.1"/></svg>';
    const W = 1080, H = 1350;

    const hoy = () => { const d = new Date(); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
    const link = (p) => location.origin + location.pathname + '#/p/' + encodeURIComponent(p.id);
    const sitio = () => (/^(localhost|127\.|.*github\.io$)/.test(location.hostname) ? 'hivetronic.com.ar' : location.host);
    function precioTxt(p) {
      if (S.aConsultar(p)) return { grande: 'Precio a consultar', chico: 'Escribinos y te pasamos el precio' };
      if (!S.disponible(p)) return { grande: 'Sin stock hoy', chico: 'Consultanos cuándo vuelve' };
      return { grande: plata(p.precio), chico: 'Precio del ' + hoy() + ' · puede cambiar' };
    }
    function texto(p) {
      const pr = precioTxt(p);
      return `Mirá esto en Hivetronic: ${p.nombre}` + (S.aConsultar(p) || !S.disponible(p) ? '' : ` — ${pr.grande} (precio del ${hoy()})`) + `\n${link(p)}`;
    }

    // ---------- La tarjeta (canvas) ----------
    function cargarImagen(src) {
      return new Promise((ok) => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => ok(im);
        im.onerror = () => ok(null);
        im.src = src;
      });
    }
    async function fotoDe(p) {
      if (p.imagen) return cargarImagen(p.imagen);
      try {
        let svg = window.Art.producto(p);
        if (!/^<svg/.test(svg.trim())) return null;
        if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        return cargarImagen('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
      } catch (e) { return null; }
    }
    function redondeado(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }
    function lineas(c, t, ancho, max) {
      const palabras = String(t).split(/\s+/);
      const out = [];
      let actual = '';
      palabras.forEach((w) => {
        const prueba = actual ? actual + ' ' + w : w;
        if (c.measureText(prueba).width <= ancho || !actual) actual = prueba;
        else { out.push(actual); actual = w; }
      });
      if (actual) out.push(actual);
      if (out.length > max) {
        const cortadas = out.slice(0, max);
        let u = cortadas[max - 1];
        while (u.length > 1 && c.measureText(u + '…').width > ancho) u = u.slice(0, -1);
        cortadas[max - 1] = u.replace(/[\s,;:·-]+$/, '') + '…';
        return cortadas;
      }
      return out;
    }
    function hexagono(c, cx, cy, r) {
      c.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; c.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
      c.closePath();
    }

    async function tarjeta(p) {
      try { await Promise.race([document.fonts.load('800 60px Archivo'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) { /* sigue con la fuente del sistema */ }
      const foto = await fotoDe(p);
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const c = cv.getContext('2d');
      const F = (peso, tam) => `${peso} ${tam}px Archivo, system-ui, sans-serif`;

      // Fondo violeta con grilla y brillo
      c.fillStyle = '#3B12D9'; c.fillRect(0, 0, W, H);
      const brillo = c.createRadialGradient(W * 0.8, 120, 40, W * 0.8, 120, 900);
      brillo.addColorStop(0, 'rgba(255,255,255,.22)'); brillo.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = brillo; c.fillRect(0, 0, W, H);
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2;
      for (let x = 0; x <= W; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (let y = 0; y <= H; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

      // Marca
      hexagono(c, 106, 104, 46); c.fillStyle = '#FFD400'; c.fill();
      c.fillStyle = '#17132E';
      c.beginPath(); c.moveTo(112, 72); c.lineTo(88, 108); c.lineTo(104, 108); c.lineTo(99, 136); c.lineTo(126, 98); c.lineTo(110, 98); c.closePath(); c.fill();
      c.fillStyle = '#FFFFFF'; c.font = F(850, 58); c.textBaseline = 'middle';
      c.fillText('Hivetronic', 172, 106);

      // Foto en un recuadro blanco con esquinas de visor
      const fx = 60, fy = 188, fw = W - 120, fh = 640;
      c.save(); c.shadowColor = 'rgba(10,6,40,.35)'; c.shadowBlur = 40; c.shadowOffsetY = 16;
      redondeado(c, fx, fy, fw, fh, 44); c.fillStyle = '#FFFFFF'; c.fill(); c.restore();
      if (foto && foto.naturalWidth) {
        const pad = 44, aw = fw - pad * 2, ah = fh - pad * 2;
        const r = Math.min(aw / foto.naturalWidth, ah / foto.naturalHeight);
        const w = foto.naturalWidth * r, h = foto.naturalHeight * r;
        c.save(); redondeado(c, fx, fy, fw, fh, 44); c.clip();
        c.drawImage(foto, fx + (fw - w) / 2, fy + (fh - h) / 2, w, h);
        c.restore();
      } else {
        hexagono(c, W / 2, fy + fh / 2, 150); c.fillStyle = '#F1EEFF'; c.fill();
      }
      c.strokeStyle = '#FFD400'; c.lineWidth = 8; c.lineCap = 'square';
      const L = 46, m = 22;
      [[fx + m, fy + m, 1, 1], [fx + fw - m, fy + m, -1, 1], [fx + m, fy + fh - m, 1, -1], [fx + fw - m, fy + fh - m, -1, -1]].forEach(([x, y, sx, sy]) => {
        c.beginPath(); c.moveTo(x, y + sy * L); c.lineTo(x, y); c.lineTo(x + sx * L, y); c.stroke();
      });

      // Nombre
      c.textBaseline = 'alphabetic'; c.fillStyle = '#FFFFFF'; c.font = F(760, 50);
      const ls = lineas(c, p.nombre, W - 120, 2);
      let y = fy + fh + 82;
      ls.forEach((t) => { c.fillText(t, 60, y); y += 62; });

      // Precio
      const pr = precioTxt(p);
      const grande = !S.aConsultar(p) && S.disponible(p);
      c.font = F(880, grande ? 92 : 64);
      const pw = c.measureText(pr.grande).width + 64, ph = grande ? 124 : 100;
      const py = Math.min(y - 20, H - 150 - ph - 54);
      redondeado(c, 60, py, pw, ph, 24); c.fillStyle = '#FFD400'; c.fill();
      c.fillStyle = '#17132E'; c.textBaseline = 'middle'; c.fillText(pr.grande, 92, py + ph / 2 + 4);
      c.fillStyle = 'rgba(255,255,255,.82)'; c.font = F(600, 30); c.textBaseline = 'alphabetic';
      c.fillText(pr.chico, 62, py + ph + 44);

      // Pie
      c.fillStyle = '#17132E'; c.fillRect(0, H - 128, W, 128);
      c.fillStyle = '#FFD400'; c.fillRect(0, H - 128, W, 6);
      c.textBaseline = 'middle'; c.fillStyle = '#FFFFFF'; c.font = F(800, 40);
      c.fillText(sitio(), 60, H - 62);
      const wa = (S.config && S.config.tienda && S.config.tienda.whatsapp) || '';
      if (wa) {
        c.font = F(700, 32); c.fillStyle = '#FFD400';
        const t = 'WhatsApp ' + wa;
        c.fillText(t, W - 60 - c.measureText(t).width, H - 62);
      }
      return new Promise((ok) => {
        try { cv.toBlob((b) => ok(b), 'image/jpeg', 0.9); } catch (e) { ok(null); }
      });
    }

    // ---------- La hoja ----------
    let abierta = null;
    function abrir(p, desde) {
      if (abierta) return;
      const quieto = reducir();
      const puedeCompartir = typeof navigator.share === 'function';
      const caja = document.createElement('div');
      caja.className = 'nv-cp' + (quieto ? ' nv-cp-quieto' : '');
      caja.setAttribute('role', 'dialog');
      caja.setAttribute('aria-modal', 'true');
      caja.setAttribute('aria-labelledby', 'nv-cp-t');
      caja.innerHTML = `
        <div class="nv-cp-fondo" data-nv-cp-cerrar></div>
        <div class="nv-cp-hoja">
          <header class="nv-cp-cab">
            <h2 id="nv-cp-t">Compartilo</h2>
            <button type="button" class="nv-cp-x" data-nv-cp-cerrar aria-label="Cerrar">×</button>
          </header>
          <div class="nv-cp-vista" aria-busy="true"><span class="nv-cp-armando">Armando la tarjeta…</span></div>
          <div class="nv-cp-botones">
            ${puedeCompartir ? `<button type="button" class="nv-cp-principal" data-nv-cp="nativo">${ICONO}<span>Compartir con foto</span></button>` : ''}
            <a class="nv-cp-op" data-nv-cp="wa" href="https://wa.me/?text=${encodeURIComponent(texto(p))}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-3.6A8 8 0 1 1 8.1 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.5c.3 2.6 2.3 4.9 5 5.6l1.2-1.1 1.8.9-.4 1.6c-3.9.3-8.3-3.6-8-7.8l1.6-.4.9 1.8z" fill="currentColor"/></svg><span>WhatsApp</span></a>
            <button type="button" class="nv-cp-op" data-nv-cp="copiar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Copiar link</span></button>
            <a class="nv-cp-op" data-nv-cp="bajar" aria-disabled="true" download="hivetronic-${esc(p.id)}.jpg"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Bajar imagen</span></a>
          </div>
          <p class="nv-cp-nota">La tarjeta lleva el precio de hoy y el link abre este producto en la tienda. Se arma acá mismo: no se sube a ningún lado.</p>
        </div>`;
      document.body.appendChild(caja);
      const $ = (s) => caja.querySelector(s);
      const vista = $('.nv-cp-vista'), bajar = $('[data-nv-cp="bajar"]'), nativo = $('[data-nv-cp="nativo"]');
      let archivo = null, url = null;

      tarjeta(p).then((blob) => {
        if (!caja.isConnected) return;
        vista.removeAttribute('aria-busy');
        if (!blob) { vista.innerHTML = '<span class="nv-cp-armando">No se pudo armar la imagen. El link se comparte igual.</span>'; return; }
        url = URL.createObjectURL(blob);
        try { archivo = new File([blob], `hivetronic-${p.id}.jpg`, { type: 'image/jpeg' }); } catch (e) { archivo = null; }
        vista.innerHTML = `<img src="${url}" alt="Tarjeta para compartir: ${esc(p.nombre)}, ${esc(precioTxt(p).grande)}">`;
        bajar.href = url;
        bajar.removeAttribute('aria-disabled');
      });

      caja.addEventListener('click', async (e) => {
        if (e.target.closest('[data-nv-cp-cerrar]')) return cerrar();
        const b = e.target.closest('[data-nv-cp]');
        if (!b) return;
        const tipo = b.dataset.nvCp;
        if (tipo === 'bajar' && !url) { e.preventDefault(); return; }
        if (tipo === 'copiar') {
          const ok = await copiar(link(p));
          U.aviso(ok ? 'Link copiado. Pegalo donde quieras.' : 'No se pudo copiar. Mantené apretado el link para copiarlo.', { tipo: ok ? 'ok' : 'error' });
        } else if (tipo === 'nativo') {
          const datos = { title: p.nombre, text: texto(p) };
          try {
            if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) await navigator.share(Object.assign({ files: [archivo] }, datos));
            else await navigator.share(Object.assign({ url: link(p) }, datos, { text: texto(p).split('\n')[0] }));
          } catch (err) { /* la persona canceló */ }
        }
      });
      caja.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { e.preventDefault(); cerrar(); return; }
        if (e.key !== 'Tab') return;
        const foco = [...caja.querySelectorAll('button, a[href]')].filter((x) => !x.hasAttribute('aria-disabled'));
        if (!foco.length) return;
        const a = foco[0], z = foco[foco.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
        else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      });

      let conHistoria = false;
      try { history.pushState({ nvCp: 1 }, '', location.href); conHistoria = true; } catch (err) { /* nada */ }
      const alVolver = () => cerrar(true);
      window.addEventListener('popstate', alVolver);
      window.addEventListener('hashchange', alVolver);

      function cerrar(porHistoria) {
        if (abierta !== control) return;
        abierta = null;
        window.removeEventListener('popstate', alVolver);
        window.removeEventListener('hashchange', alVolver);
        U.bloquearScroll(false);
        if (!porHistoria && conHistoria && history.state && history.state.nvCp) { try { history.back(); } catch (err) { /* nada */ } }
        const fin = () => { caja.remove(); if (url) URL.revokeObjectURL(url); if (desde && desde.isConnected) { try { desde.focus({ preventScroll: true }); } catch (err) { /* nada */ } } };
        if (quieto) fin(); else { caja.classList.remove('nv-cp-entra'); setTimeout(fin, 220); }
      }
      const control = { cerrar };
      abierta = control;
      U.bloquearScroll(true);
      requestAnimationFrame(() => caja.classList.add('nv-cp-entra'));
      try { (nativo || $('.nv-cp-x')).focus({ preventScroll: true }); } catch (err) { /* nada */ }
    }

    async function copiar(t) {
      try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* plan B */ }
      try {
        const ta = document.createElement('textarea');
        ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
      } catch (e) { return false; }
    }

    // ---------- Botón en la ficha ----------
    function montar(vista, id) {
      const info = vista.querySelector('.ficha-info');
      const p = S.producto(id);
      if (!info || !p || info.querySelector('.nv-cp-ficha')) return;
      let fila = info.querySelector('.nv-acciones-ficha');
      if (!fila) {
        fila = document.createElement('div');
        fila.className = 'nv-acciones-ficha';
        const c = info.querySelector('.ficha-compra');
        if (c) c.after(fila); else info.appendChild(fila);
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nv-accion nv-cp-ficha';
      b.setAttribute('aria-haspopup', 'dialog');
      b.innerHTML = ICONO + '<span>Compartir con foto</span>';
      b.addEventListener('click', () => abrir(p, b));
      fila.appendChild(b);
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.compartir = {
      vista(d) {
        try {
          if (abierta) abierta.cerrar(true);
          if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]);
        } catch (err) { console.warn('Compartilo:', err); }
      }
    };
  } catch (err) { console.warn('Compartilo:', err); }
})();
