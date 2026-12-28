/* novedades/ambiente.js — 2026-12-28 — "Modo ambiente" (idea tomada de YouTube: el modo ambiente que
   "proyecta colores suaves del video" alrededor del reproductor).
   - En la ficha, detrás de la foto, una luz con los colores de la foto que estás mirando: la foto se achica a
     12×8 puntos, se agranda y se difumina (sin servicios externos). Si la foto es casi toda blanca, gris o negra,
     la luz toma el color de la categoría.
   - Cambia con un fundido cuando elegís otra foto. Se apaga sola con Rayos X y con "Apagá la luz".
   - Botón para apagarlo o prenderlo (queda guardado en este celu). Con movimiento reducido la luz queda quieta.
   - "Deslizá" (novedades/deslizar.js) usa pintar() para el fondo de cada producto. */
(function () {
  'use strict';
  try {
    const U = window.U, S = window.Store;
    if (!U || !S) return;
    const CLAVE = 'nv-ambiente';
    const W = 12, H = 8;          // la grilla de colores que se agranda y se difumina
    const MW = 48, MH = 32;       // tamaño al que se lee la foto
    const activo = () => U.leer(CLAVE, true) !== false;

    // ---------- Colores ----------
    function hsl(r, g, b) {
      r /= 255; g /= 255; b /= 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
      if (mx === mn) return [0, 0, l];
      const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return [h / 6, s, l];
    }
    function rgb(h, s, l) {
      if (!s) { const v = Math.round(l * 255); return [v, v, v]; }
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
      const f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
      return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
    }
    function hex(c) {
      const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim());
      if (!m) return [59, 18, 217];
      const n = parseInt(m[1], 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    // Lee la foto y devuelve { celdas: Uint8ClampedArray(W×H×4), principal: 'rgb(…)' } o null
    function leer(img, colorCat) {
      if (!img || !img.complete || !img.naturalWidth) return null;
      const c = document.createElement('canvas');
      c.width = MW; c.height = MH;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingEnabled = true;
      try { x.imageSmoothingQuality = 'high'; } catch (e) { /* nada */ }
      x.drawImage(img, 0, 0, MW, MH);
      let d;
      try { d = x.getImageData(0, 0, MW, MH).data; } catch (e) { return null; }

      // El tono más "vivo" de la foto (24 tonos, pesados por saturación y luz media)
      const cubos = new Array(24).fill(0), sumas = [];
      for (let k = 0; k < 24; k++) sumas.push([0, 0, 0, 0]);
      let total = 0;
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3] / 255;
        if (a < 0.5) continue;
        const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]);
        const peso = a * s * s * Math.max(0, 1 - Math.abs(l - 0.5) * 1.9);
        if (peso <= 0.002) continue;
        const k = Math.floor(h * 24) % 24;
        cubos[k] += peso; total += peso;
        const sm = sumas[k]; sm[0] += d[i] * peso; sm[1] += d[i + 1] * peso; sm[2] += d[i + 2] * peso; sm[3] += peso;
      }
      let mejor = 0;
      cubos.forEach((v, k) => { const vv = v + (cubos[(k + 23) % 24] + cubos[(k + 1) % 24]) * 0.5; const vm = cubos[mejor] + (cubos[(mejor + 23) % 24] + cubos[(mejor + 1) % 24]) * 0.5; if (vv > vm) mejor = k; });
      let viva;
      if (total > MW * MH * 0.012 && sumas[mejor][3] > 0) {
        const sm = sumas[mejor];
        viva = hsl(sm[0] / sm[3], sm[1] / sm[3], sm[2] / sm[3]);
        viva = [viva[0], clamp(viva[1] * 1.15 + 0.1, 0.45, 0.95), clamp(viva[2], 0.42, 0.62)];
      } else {
        const [r, g, b] = hex(colorCat);
        const v = hsl(r, g, b);
        viva = [v[0], clamp(v[1], 0.45, 0.9), clamp(v[2], 0.42, 0.6)];
      }

      // Grilla W×H: cada celda es el promedio de un bloque; los grises toman el tono vivo
      const celdas = new Uint8ClampedArray(W * H * 4);
      const bw = MW / W, bh = MH / H;
      for (let cy = 0; cy < H; cy++) {
        for (let cx = 0; cx < W; cx++) {
          let r = 0, g = 0, b = 0, a = 0, n = 0;
          for (let y = cy * bh; y < (cy + 1) * bh; y++) {
            for (let xx = cx * bw; xx < (cx + 1) * bw; xx++) {
              const i = (y * MW + xx) * 4, al = d[i + 3] / 255;
              r += d[i] * al; g += d[i + 1] * al; b += d[i + 2] * al; a += al; n++;
            }
          }
          const o = (cy * W + cx) * 4;
          let col;
          if (a / n < 0.3) col = rgb(viva[0], viva[1] * 0.8, 0.55);
          else {
            const [h, s, l] = hsl(r / a, g / a, b / a);
            if (s < 0.2 || l > 0.9 || l < 0.1) col = rgb(viva[0], viva[1] * (0.7 + s), clamp(l, 0.4, 0.66));
            else col = rgb(h, clamp(s * 1.25 + 0.1, 0, 1), clamp(l, 0.36, 0.66));
          }
          celdas[o] = col[0]; celdas[o + 1] = col[1]; celdas[o + 2] = col[2]; celdas[o + 3] = 255;
        }
      }
      const pv = rgb(viva[0], viva[1], viva[2]);
      return { celdas, principal: `rgb(${pv[0]}, ${pv[1]}, ${pv[2]})` };
    }

    // Pinta la luz en un canvas de W×H. Devuelve el color principal o null si no se pudo leer la foto.
    function pintar(canvas, img, colorCat) {
      try {
        const m = leer(img, colorCat);
        if (!m || !canvas) return null;
        canvas.width = W; canvas.height = H;
        const x = canvas.getContext('2d');
        const datos = x.createImageData(W, H);
        datos.data.set(m.celdas);
        x.putImageData(datos, 0, 0);
        return m.principal;
      } catch (e) { return null; }
    }

    // Espera a que cargue la foto (o falle)
    function cuandoCargue(img, fn) {
      if (!img) return;
      if (img.complete && img.naturalWidth) { fn(); return; }
      const ok = () => { img.removeEventListener('load', ok); img.removeEventListener('error', no); fn(); };
      const no = () => { img.removeEventListener('load', ok); img.removeEventListener('error', no); };
      img.addEventListener('load', ok);
      img.addEventListener('error', no);
    }

    // ---------- En la ficha ----------
    const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="6.5" y="7.5" width="11" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    let actual = null; // { galeria, imagen, canvas, boton, obs, src, timer }

    function fotoDe(imagen) {
      if (!imagen) return null;
      const lista = [...imagen.querySelectorAll('img')].filter((i) => !i.closest('.nv-rx-capa') && i.getClientRects().length);
      return lista[0] || imagen.querySelector('img');
    }

    function aplicar(forzar) {
      const a = actual;
      if (!a || !a.galeria.isConnected) return;
      const on = activo();
      a.galeria.classList.toggle('nv-amb', on);
      a.boton.setAttribute('aria-pressed', String(on));
      a.boton.title = on ? 'Modo ambiente: prendido' : 'Modo ambiente: apagado';
      if (!on) { a.imagen.style.removeProperty('--cat'); a.src = ''; return; }
      const img = fotoDe(a.imagen);
      if (!img) return;
      cuandoCargue(img, () => {
        if (actual !== a || !activo()) return;
        const src = img.currentSrc || img.src;
        if (!forzar && src === a.src) return;
        const primera = !a.src;
        a.src = src;
        const poner = () => {
          const principal = pintar(a.canvas, img, a.colorCat);
          if (principal) a.imagen.style.setProperty('--cat', principal);
          a.canvas.classList.remove('nv-amb-cambia');
          a.galeria.classList.add('nv-amb-lista');
        };
        if (primera) { poner(); return; }
        a.canvas.classList.add('nv-amb-cambia');
        clearTimeout(a.timer);
        a.timer = setTimeout(poner, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260);
      });
    }

    function ficha(vista, id) {
      const p = S.producto(id);
      const galeria = vista.querySelector('.ficha-galeria');
      const imagen = galeria && galeria.querySelector('.ficha-imagen');
      if (!p || !galeria || !imagen || galeria.querySelector('.nv-amb-luz')) return;
      if (!p.imagen) return; // sin foto no hay de dónde sacar los colores
      const cat = S.categoria(p.categoria);
      const canvas = document.createElement('canvas');
      canvas.className = 'nv-amb-luz';
      canvas.width = W; canvas.height = H;
      canvas.setAttribute('aria-hidden', 'true');
      galeria.prepend(canvas);
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'nv-amb-boton';
      boton.setAttribute('aria-label', 'Modo ambiente: luz con los colores de la foto');
      boton.innerHTML = ICONO;
      galeria.appendChild(boton);
      const a = { galeria, imagen, canvas, boton, src: '', timer: 0, colorCat: cat ? cat.color : '#3B12D9' };
      actual = a;
      boton.addEventListener('click', () => {
        const on = !activo();
        U.guardar(CLAVE, on);
        aplicar(true);
        U.aviso(on ? 'Modo ambiente prendido: la luz toma los colores de la foto' : 'Modo ambiente apagado');
      });
      // Otra foto (miniaturas, 360°): volver a leer los colores
      let espera = 0;
      a.obs = new MutationObserver(() => { clearTimeout(espera); espera = setTimeout(() => aplicar(false), 120); });
      a.obs.observe(imagen, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
      aplicar(true);
    }

    function soltar() {
      if (!actual) return;
      try { actual.obs.disconnect(); } catch (e) { /* nada */ }
      clearTimeout(actual.timer);
      actual = null;
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.ambiente = {
      activo,
      pintar,
      cuandoCargue,
      vista(d) {
        try {
          soltar();
          if (!d || !d.vista || (d.partes || [])[0] !== 'p' || !d.partes[1]) return;
          ficha(d.vista, d.partes[1]);
        } catch (err) { console.warn('Modo ambiente:', err); }
      }
    };
  } catch (err) { console.warn('Modo ambiente:', err); }
})();
