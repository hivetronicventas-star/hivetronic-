/* novedades/apaga-la-luz.js — 2026-12-17 — "Apagá la luz" en la ficha de productos con luces (idea: GravaStar, parlantes con luces propias
   que también sirven de luz de noche). Hay una cuerdita como la de un velador: la tirás (o la tocás), la foto queda a oscuras y
   brillan las luces del producto.
   Las luces NO se inventan: son los pixeles de la foto real que ya están prendidos, en la zona que marca la lista de abajo.
   Por eso está solo en productos cuya foto muestra las luces encendidas; si cambia la foto, hay que volver a marcarla. */
(function () {
  'use strict';
  try {
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    // Zonas en una grilla de 480 × 480 sobre la foto. e: elipse [cx, cy, rx, ry] · p: polígono [x, y, …]
    // sat: cuánto color tiene que tener el pixel para contar como luz (0 = toda la zona es luz)
    const ZONAS = {
      'lidimi-ld-s986ac': { foto: 'uploads/lidimi-ld-s986ac-rgb.webp', sat: 34, z: [{ e: [203, 281, 31, 30] }, { e: [269, 281, 36, 30] }, { p: [205, 262, 265, 262, 280, 312, 190, 312] }, { e: [241, 372, 70, 66] }] },
      'auriculares-gamer-redragon-pandora-2-h350-rgb': { foto: 'uploads/p/auriculares-gamer-redragon-pandora-2-h350-rgb.webp', sat: 52, z: [{ e: [365, 320, 74, 92] }] },
      'auriculares-gamer-redragon-hylas-h260-rgb': { foto: 'uploads/p/auriculares-gamer-redragon-hylas-h260-rgb.webp', sat: 48, z: [{ e: [243, 217, 47, 62] }, { e: [411, 365, 50, 62] }] },
      'auriculares-gamer-redragon-ares-h120-rgb': { foto: 'uploads/p/auriculares-gamer-redragon-ares-h120-rgb.webp', sat: 52, z: [{ p: [242, 405, 244, 385, 330, 292, 342, 298, 300, 345, 262, 408] }] },
      'auriculares-gamer-redragon-cronus-h221-rgb': { foto: 'uploads/p/auriculares-gamer-redragon-cronus-h221-rgb.webp', sat: 60, z: [{ e: [312, 262, 32, 50] }, { e: [414, 288, 14, 54] }] },
      'parlante-bluetooth-netmak-con-luces-rgb': { foto: 'uploads/p/parlante-bluetooth-netmak-con-luces-rgb.webp', sat: 0, z: [{ t: [121, 267, 19, 133] }, { t: [202, 229, 19, 131] }, { t: [277, 191, 19, 131] }, { t: [357, 153, 19, 131] }, { t: [434, 122, 18, 130] }] },
      'parlantes-para-pc-netmak-nm-n10-con-luces': { foto: 'uploads/p/parlantes-para-pc-netmak-nm-n10-con-luces.webp', sat: 48, z: [{ p: [0, 0, 420, 0, 420, 320, 0, 320] }] },
      'microfono-para-streaming-ms786-con-luces-rgb': { foto: 'uploads/p/microfono-para-streaming-ms786-con-luces-rgb.webp', sat: 26, z: [{ p: [125, 113, 187, 122, 178, 188, 117, 176] }] }
    };
    const NOCHE = [24, 18, 58]; // el cuarto a oscuras (mismo color que el fondo en el .css)
    const N = 640;

    const lienzo = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };

    // t: tubo de luz [x, y, ancho, alto] con las puntas redondas
    function zona(ctx, z) {
      ctx.beginPath();
      if (z.e) ctx.ellipse(z.e[0], z.e[1], z.e[2], z.e[3], 0, 0, 7);
      else if (z.p) { for (let i = 0; i < z.p.length; i += 2) ctx[i ? 'lineTo' : 'moveTo'](z.p[i], z.p[i + 1]); }
      else if (z.t) { const [x, y, w, h] = z.t, r = w / 2; ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.arc(x + r, y + h - r, r, 0, Math.PI); }
      ctx.closePath(); ctx.fill();
    }

    // Arma las tres capas a partir de la foto: cuarto a oscuras, resplandor en la pared y luces
    function capas(img, cfg) {
      const e = N / Math.max(img.naturalWidth, img.naturalHeight), w = img.naturalWidth * e, h = img.naturalHeight * e, x0 = (N - w) / 2, y0 = (N - h) / 2;
      const foto = lienzo(N), cf = foto.getContext('2d', { willReadFrequently: true });
      cf.fillStyle = '#fff'; cf.fillRect(0, 0, N, N); // las fotos recortadas pasan a tener pared blanca
      cf.drawImage(img, x0, y0, w, h);

      const mascara = lienzo(N), cm = mascara.getContext('2d', { willReadFrequently: true });
      cm.setTransform(w / 480, 0, 0, w / 480, x0, y0);
      cfg.z.forEach((z) => zona(cm, z));
      const M = cm.getImageData(0, 0, N, N).data, d = cf.getImageData(0, 0, N, N), D = d.data;
      const luz = lienzo(N), cl = luz.getContext('2d'), out = cl.createImageData(N, N), O = out.data;
      let area = 0;
      for (let i = 0; i < D.length; i += 4) {
        if (!M[i + 3]) continue;
        const r = D[i], g = D[i + 1], b = D[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        const a = cfg.sat ? Math.min(1, Math.max(0, (mx - mn - cfg.sat) / 40)) * Math.min(1, Math.max(0, (mx - 50) / 60)) : 1;
        if (!a) continue;
        // Un poco más de brillo, sin cambiar el color
        const k = Math.min(255 / mx, 1.2);
        O[i] = r * k; O[i + 1] = g * k; O[i + 2] = b * k; O[i + 3] = a * M[i + 3];
        area += a;
      }
      cl.putImageData(out, 0, 0);

      // Resplandor: las luces en chico, desenfocadas tres veces y llevadas a un brillo parejo entre fotos
      const pct = area / (N * N), K = 96;
      const difuminar = (radio, tope) => {
        const c = lienzo(K), q = c.getContext('2d', { willReadFrequently: true });
        q.fillStyle = '#000'; q.fillRect(0, 0, K, K);
        q.imageSmoothingQuality = 'high';
        let chica = luz;
        for (let n = N / 2; n > K; n /= 2) { const t = lienzo(n), ct = t.getContext('2d'); ct.imageSmoothingQuality = 'high'; ct.drawImage(chica, 0, 0, n, n); chica = t; }
        q.drawImage(chica, 0, 0, K, K);
        const id = q.getImageData(0, 0, K, K);
        let A = Float32Array.from(id.data), B = new Float32Array(A.length);
        for (let vez = 0; vez < 3; vez++) for (const paso of [4, K * 4]) {
          const otro = paso === 4 ? K * 4 : 4;
          for (let l = 0; l < K; l++) for (let ch = 0; ch < 3; ch++) {
            let suma = 0;
            const en = (i) => (i < 0 || i >= K ? 0 : A[l * otro + i * paso + ch]);
            for (let i = -radio; i <= radio; i++) suma += en(i);
            for (let i = 0; i < K; i++) { B[l * otro + i * paso + ch] = suma / (2 * radio + 1); suma += en(i + radio + 1) - en(i - radio); }
          }
          [A, B] = [B, A];
        }
        let max = 1;
        for (let i = 0; i < A.length; i++) if (i % 4 !== 3 && A[i] > max) max = A[i];
        for (let i = 0; i < A.length; i++) id.data[i] = i % 4 === 3 ? 255 : A[i] * (tope / max);
        q.putImageData(id, 0, 0);
        const g = lienzo(320), cg = g.getContext('2d');
        cg.imageSmoothingQuality = 'high'; cg.drawImage(c, 0, 0, 320, 320);
        return g;
      };
      const brillo = difuminar(2, 230), pared = difuminar(11, 150), cp = pared.getContext('2d');
      cp.globalCompositeOperation = 'multiply'; // la luz pega en la pared; el producto, oscuro, tapa
      cp.drawImage(foto, 0, 0, 320, 320);
      // Se apaga hacia los bordes para que no se note el corte de la foto
      const borde = (x1, y1, x2, y2) => { const g = cp.createLinearGradient(x1, y1, x2, y2); g.addColorStop(0, '#000'); g.addColorStop(.16, '#fff'); g.addColorStop(.84, '#fff'); g.addColorStop(1, '#000'); cp.fillStyle = g; cp.fillRect(0, 0, 320, 320); };
      borde(0, 0, 320, 0); borde(0, 0, 0, 320);

      const base = foto, cf2 = cf;
      cf2.globalCompositeOperation = 'multiply';
      cf2.fillStyle = `rgb(${NOCHE.join(',')})`; cf2.fillRect(0, 0, N, N);
      return { fuerza: pct < 0.012 ? 0.9 : pct < 0.03 ? 0.7 : pct < 0.06 ? 0.5 : 0.34, lista: [['base', base], ['pared', pared], ['brillo', brillo], ['luces', luz]] };
    }

    function montar(vista, id) {
      const cfg = ZONAS[id], p = cfg && window.Store.producto(id);
      const galeria = vista.querySelector('.ficha-galeria'), visor = galeria && galeria.querySelector('.ficha-imagen');
      if (!p || p.imagen !== cfg.foto || !visor || galeria.querySelector('.nv-al-cuerda')) return;

      const cuerda = document.createElement('button');
      cuerda.type = 'button';
      cuerda.className = 'nv-al-cuerda';
      cuerda.setAttribute('aria-pressed', 'false');
      cuerda.innerHTML = '<span class="nv-al-hilo" aria-hidden="true"><i></i></span><span class="nv-al-txt">Apagá la luz</span>';
      if (galeria.querySelector('.insignias')) cuerda.classList.add('con-insignia');
      galeria.appendChild(cuerda);
      const nota = document.createElement('p');
      nota.className = 'nv-al-nota';
      nota.textContent = 'Simulación hecha con la foto del producto.';
      const txt = cuerda.querySelector('.nv-al-txt');
      let caja = null, on = false;

      const fotoActual = () => visor.querySelector(':scope > img.foto');
      const esLaMarcada = () => { const f = fotoActual(); return !!f && (f.getAttribute('src') || '').split('?')[0] === cfg.foto; };
      function apagar() {
        const f = fotoActual();
        if (!f || !f.naturalWidth) return false;
        const rx = galeria.querySelector('.nv-rx-boton[aria-pressed="true"]');
        if (rx) rx.click(); // los rayos X y la oscuridad no van juntos
        if (!caja) {
          caja = document.createElement('div');
          caja.className = 'nv-al-capas';
          caja.setAttribute('aria-hidden', 'true');
          const c3 = capas(f, cfg);
          caja.style.setProperty('--fuerza', c3.fuerza);
          c3.lista.forEach(([n, c]) => { c.className = 'nv-al-' + n; caja.appendChild(c); });
        }
        visor.append(caja, nota);
        void caja.offsetWidth;
        galeria.classList.add('nv-al-on');
        on = true;
        return true;
      }
      function prender() {
        galeria.classList.remove('nv-al-on');
        on = false;
        const c = caja;
        nota.remove();
        if (c) setTimeout(() => { if (!on && c.isConnected) c.remove(); }, reducir() ? 0 : 450);
      }
      function cambiar() {
        try { if (on) prender(); else if (!apagar()) return; } catch (err) { console.warn('Apagá la luz:', err); prender(); return; }
        cuerda.setAttribute('aria-pressed', String(on));
        txt.textContent = on ? 'Prendé la luz' : 'Apagá la luz';
        try { if (navigator.vibrate && !reducir()) navigator.vibrate(14); } catch (e) { /* nada */ }
      }

      // Tocar, o tirar de la cuerda con el dedo
      let y0 = null, tiro = 0, arrastro = false;
      const estirar = (n) => cuerda.style.setProperty('--tiro', n + 'px');
      cuerda.addEventListener('pointerdown', (e) => { if (e.button) return; y0 = e.clientY; tiro = 0; arrastro = false; cuerda.classList.add('tirando'); estirar(6); try { cuerda.setPointerCapture(e.pointerId); } catch (err) { /* nada */ } });
      cuerda.addEventListener('pointermove', (e) => { if (y0 == null) return; tiro = Math.max(0, Math.min(34, e.clientY - y0)); if (tiro > 8) arrastro = true; estirar(6 + tiro); });
      const soltar = () => { if (y0 == null) return; y0 = null; cuerda.classList.remove('tirando'); estirar(0); };
      cuerda.addEventListener('pointerup', soltar);
      cuerda.addEventListener('pointercancel', soltar);
      // El navegador manda un solo click al soltar, se haya tirado o tocado
      cuerda.addEventListener('click', (e) => { if (arrastro && tiro < 14 && e.detail) { arrastro = false; return; } arrastro = false; cambiar(); });
      galeria.addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) { cambiar(); cuerda.focus(); } });

      // Si prende los rayos X, vuelve la luz; si cambia a otra foto, la cuerda se esconde
      galeria.addEventListener('click', (e) => { const b = e.target.closest('.nv-rx-boton'); if (b && on && e.isTrusted) cambiar(); }, true);
      const revisar = () => { const si = esLaMarcada(); if (!si && on) cambiar(); cuerda.hidden = !si; };
      try { new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes, ...m.removedNodes].some((n) => n.nodeName === 'IMG') || m.type === 'attributes')) { revisar(); } }).observe(visor, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] }); } catch (e) { /* nada */ }
      revisar();
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['apaga-la-luz'] = {
      vista(d) {
        try { if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]); } catch (err) { console.warn('Apagá la luz:', err); }
      }
    };
  } catch (err) { console.warn('Apagá la luz:', err); }
})();
