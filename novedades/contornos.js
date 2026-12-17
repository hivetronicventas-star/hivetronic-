/* novedades/contornos.js — 2026-12-17 — Contornos de luz en la Vitrina Black (idea: GravaStar, equipos con líneas de luz en los bordes).
   Cada pieza arranca a oscuras; al bajar con el dedo, dos líneas de luz salen de abajo y dibujan su contorno. Cuando se
   encuentran arriba, se prende el reflector y aparecen hasta 3 datos reales de la ficha.
   El contorno se calcula acá mismo, leyendo la transparencia de la foto recortada (no hay dibujos cargados a mano).
   Una vez prendida, la pieza queda prendida. Con movimiento reducido se ve todo prendido, sin animación. */
(function () {
  'use strict';
  try {
    const esc = (s) => window.U.esc(s);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const NS = 'http://www.w3.org/2000/svg';
    const LADO = 200; // la foto se lee en chico: alcanza para un contorno suave
    let parar = null;

    // ---------- Datos: solo lo que dice la ficha ----------
    const DE_SUB = { grandes: ['Tamaño', 'Grande'], medianos: ['Tamaño', 'Mediano'], chicos: ['Tamaño', 'Chico'], torres: ['Formato', 'Torre'], barras: ['Formato', 'Barra'], gamer: ['Pensados para', 'Jugar'] };
    function datosDe(p) {
      const out = [], poner = (k, v) => { if (v && !out.some((x) => x[0] === k || x[1] === v)) out.push([k, v]); };
      const sp = p.especificaciones || {}, nombre = String(p.nombre || '');
      Object.keys(sp).forEach((k) => {
        if (/^(marca|modelo|incluye)$/i.test(k)) return;
        const v = String(sp[k]), limpio = v.replace(/\s*\([^)]*\)/g, '').split(/,| en | con /)[0].trim();
        if (limpio && limpio.length <= 13) poner(k + (/seg[uú]n la caja/i.test(v) ? ', según la caja' : ''), limpio);
      });
      let m;
      if ((m = nombre.match(/(\d+(?:,\d+)?)\s?W\b/))) poner('Potencia', m[1] + ' W');
      if ((m = nombre.match(/\b([257]\.1)\b/))) poner('Canales', m[1]);
      if (/micr[oó]fonos?/i.test(nombre)) poner('Trae', /micr[oó]fonos/i.test(nombre) ? 'Micrófonos' : 'Micrófono');
      if ((m = nombre.match(/\b(PS[345])\b/))) poner('Para', m[1]);
      if ((m = nombre.match(/^(joystick|volante)\b/i))) poner('Tipo', m[1]);
      if (/^alexa\b/i.test(nombre)) poner('Asistente', 'Alexa');
      if (/bluetooth/i.test(nombre) && !out.some((x) => /bluetooth/i.test(x[0]))) poner('Conexión', 'Bluetooth');
      if (DE_SUB[p.subcategoria]) poner(DE_SUB[p.subcategoria][0], DE_SUB[p.subcategoria][1]);
      if (out.length < 2) {
        const c = window.Store.categoria(p.categoria);
        if (c && !out.some((x) => c.nombre.indexOf(x[1]) !== -1)) poner('Sección', c.nombre);
      }
      return out.slice(0, 3);
    }

    // ---------- Contorno: de la transparencia de la foto a una línea suave ----------
    function bordes(img) {
      const e = LADO / Math.max(img.naturalWidth, img.naturalHeight);
      const w = Math.max(8, Math.round(img.naturalWidth * e)), h = Math.max(8, Math.round(img.naturalHeight * e));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const d = ctx.getImageData(0, 0, w, h).data;
      let llenos = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 120) llenos++;
      const lleno = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 120;
      // Cada lado de pixel que da al vacío es un tramo; se encadenan hasta cerrar la vuelta
      const tramos = new Map();
      const sumar = (x1, y1, x2, y2) => { const k = y1 * 4096 + x1, v = tramos.get(k); if (v) v.push([x2, y2]); else tramos.set(k, [[x2, y2]]); };
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!lleno(x, y)) continue;
        if (!lleno(x, y - 1)) sumar(x, y, x + 1, y);
        if (!lleno(x + 1, y)) sumar(x + 1, y, x + 1, y + 1);
        if (!lleno(x, y + 1)) sumar(x + 1, y + 1, x, y + 1);
        if (!lleno(x - 1, y)) sumar(x, y + 1, x, y);
      }
      const vueltas = [];
      for (const k0 of [...tramos.keys()]) {
        while (tramos.get(k0) && tramos.get(k0).length) {
          const pts = [];
          let k = k0, tope = 20000;
          while (tope-- > 0) {
            const v = tramos.get(k);
            if (!v || !v.length) break;
            const [nx, ny] = v.pop();
            pts.push([((k % 4096) + nx) / 2, (Math.floor(k / 4096) + ny) / 2]);
            k = ny * 4096 + nx;
            if (k === k0) break;
          }
          if (pts.length > 46) vueltas.push(pts);
        }
      }
      vueltas.sort((a, b) => b.length - a.length);
      return { vueltas: vueltas.slice(0, 5).map((v) => suavizar(v).map(([x, y]) => [x / e, y / e])), lleno: llenos > 0.985 * w * h };
    }
    function suavizar(pts) {
      let a = pts;
      const R = 3;
      for (let vez = 0; vez < 2; vez++) {
        const n = a.length;
        a = a.map((_, i) => {
          let x = 0, y = 0;
          for (let j = -R; j <= R; j++) { const q = a[(i + j + n) % n]; x += q[0]; y += q[1]; }
          return [x / (2 * R + 1), y / (2 * R + 1)];
        });
      }
      return a.filter((_, i) => i % 3 === 0);
    }
    const f1 = (n) => n.toFixed(1);
    // Curvas que pasan por el medio de cada par de puntos: queda redondeado y liviano
    function camino(pts) {
      let s = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
      for (let i = 1; i < pts.length - 1; i++) s += `Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1((pts[i][0] + pts[i + 1][0]) / 2)} ${f1((pts[i][1] + pts[i + 1][1]) / 2)}`;
      const u = pts[pts.length - 1];
      return s + `L${f1(u[0])} ${f1(u[1])}`;
    }
    // Parte la vuelta en dos mitades que salen del punto de abajo y se juntan del otro lado
    function mitades(pts) {
      const xs = pts.map((q) => q[0]), medio = (Math.min(...xs) + Math.max(...xs)) / 2, alto = Math.max(...pts.map((q) => q[1]));
      let ini = 0, mejor = Infinity;
      pts.forEach((q, i) => { const c = Math.abs(q[0] - medio) + (alto - q[1]) * 1.4; if (c < mejor) { mejor = c; ini = i; } });
      const v = pts.slice(ini).concat(pts.slice(0, ini), [pts[ini]]), m = Math.floor(v.length / 2);
      return [v.slice(0, m + 1), v.slice(m).reverse()];
    }

    // ---------- Una pieza ----------
    function Pieza(li) {
      const p = window.Store.producto(li.dataset.id), esc1 = li.querySelector('.black-escenario'), img = esc1 && esc1.querySelector('img');
      if (!p || !img) return null;
      const datos = datosDe(p);
      const lista = document.createElement('span');
      lista.className = 'nv-ct-datos';
      lista.style.setProperty('--n', datos.length);
      lista.innerHTML = datos.map(([k, v], i) => `<span class="nv-ct-dato" style="--i:${i}"><b>${esc(v)}</b><small>${k.split(', ').map(esc).join('<br>')}</small></span>`).join('');
      esc1.appendChild(lista);
      // El escenario es decorativo (aria-hidden): los datos también van en texto para lectores de pantalla
      const info = li.querySelector('.black-precio');
      if (info && datos.length) {
        const t = document.createElement('p');
        t.className = 'visualmente-oculto';
        t.textContent = datos.map(([k, v]) => `${k}: ${v}`).join('. ') + '.';
        info.before(t);
      }

      const o = { li, esc: esc1, u: 0, meta: 0, hecha: false, trazos: [], lista: false };
      function trazar() {
        if (o.lista || !img.naturalWidth) return;
        o.lista = true;
        try {
          if (esc1.classList.contains('con-marco')) return;
          const b = bordes(img);
          if (!b.vueltas.length || b.lleno) return; // foto sin recortar: no hay contorno que dibujar
          const W = img.naturalWidth, H = img.naturalHeight;
          const svg = document.createElementNS(NS, 'svg');
          svg.setAttribute('class', 'nv-ct-svg');
          svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
          svg.setAttribute('focusable', 'false');
          const tramos = [];
          b.vueltas.forEach((v, i) => { if (i === 0 || v.length > b.vueltas[0].length * 0.35) tramos.push(...mitades(v)); else tramos.push(v.concat([v[0]])); });
          svg.innerHTML = tramos.map((t) => { const s = camino(t); return `<path class="nv-ct-halo" pathLength="1" d="${s}"/><path class="nv-ct-linea" pathLength="1" d="${s}"/><path class="nv-ct-punta" pathLength="1" d="${s}"/>`; }).join('');
          img.after(svg);
          o.svg = svg; o.W = W; o.H = H;
          o.trazos = [...svg.querySelectorAll('path')];
          o.medir();
          if (o.hecha) o.dibujar(1); else o.dibujar(o.u);
        } catch (err) { console.warn('Contornos:', err); }
      }
      // Los grosores van en px de pantalla aunque la foto sea grande
      o.medir = () => { if (o.svg && img.clientWidth) o.svg.style.setProperty('--px', Math.max(o.W / img.clientWidth, o.H / img.clientHeight).toFixed(3)); };
      o.dibujar = (u) => {
        for (let i = 0; i < o.trazos.length; i++) {
          const t = o.trazos[i];
          t.style.strokeDashoffset = i % 3 === 2 ? (0.035 - u * 1.035).toFixed(4) : (1 - u).toFixed(4);
        }
      };
      o.preparar = () => { if (img.complete && img.naturalWidth) trazar(); else { img.loading = 'eager'; img.addEventListener('load', trazar, { once: true }); } };
      o.prender = () => { if (o.hecha) return; o.hecha = true; o.meta = o.u = 1; o.dibujar(1); li.classList.add('nv-ct-on'); };
      return o;
    }

    // ---------- La página ----------
    function montar(vista) {
      const raiz = vista.querySelector('.black');
      if (!raiz || raiz.classList.contains('nv-ct')) return;
      const piezas = [...raiz.querySelectorAll('.black-pieza')].map(Pieza).filter(Boolean);
      if (!piezas.length) return;
      const quieto = reducir();
      raiz.classList.add('nv-ct');
      if (quieto) raiz.classList.add('nv-ct-quieto');

      let raf = 0, reloj = 0;
      const cerca = window.IntersectionObserver ? new IntersectionObserver((es) => es.forEach((x) => {
        if (!x.isIntersecting) return;
        cerca.unobserve(x.target);
        const o = piezas.find((q) => q.esc === x.target);
        if (o) o.preparar();
      }), { rootMargin: '90% 0px' }) : null;
      piezas.forEach((o) => (cerca ? cerca.observe(o.esc) : o.preparar()));
      if (quieto) piezas.forEach((o) => o.prender());

      // Cuánto avanzó cada pieza: 0 cuando asoma abajo, 1 cuando llega a la mitad de la pantalla
      function metas() {
        const vh = window.innerHeight;
        let falta = false;
        piezas.forEach((o) => {
          if (o.hecha) return;
          const r = o.esc.getBoundingClientRect();
          if (r.top > vh && o.meta === 0) return;
          const ini = vh * 0.97, fin = Math.min(vh * 0.56 - r.height / 2, vh * 0.5);
          o.meta = Math.max(o.meta, Math.min(1, Math.max(0, (ini - r.top) / (ini - fin))));
          if (r.bottom < 0) o.prender(); // ya quedó arriba: se prende sin animar
          else falta = true;
        });
        return falta;
      }
      function cuadro() {
        raf = 0;
        let sigue = false;
        piezas.forEach((o) => {
          if (o.hecha || !o.meta) return;
          const dif = o.meta - o.u;
          if (dif > 0.0008) { o.u = Math.min(o.meta, o.u + Math.max(0.002, Math.min(0.028, dif * 0.12))); o.dibujar(o.u); sigue = true; }
          if (o.u > 0.995) o.prender();
        });
        if (sigue) raf = requestAnimationFrame(cuadro);
      }
      const pedir = () => { if (!raf) raf = requestAnimationFrame(cuadro); };
      // Si se queda quieto mirando una pieza, termina de dibujarse sola
      function esperar() {
        clearTimeout(reloj);
        reloj = setTimeout(() => {
          const vh = window.innerHeight;
          piezas.forEach((o) => { if (o.hecha) return; const r = o.esc.getBoundingClientRect(); if (Math.min(r.bottom, vh) - Math.max(r.top, 0) > r.height * 0.55) o.meta = 1; });
          pedir();
        }, 1300);
      }
      const alBajar = () => { if (metas()) { pedir(); esperar(); } };
      const alMedir = () => { piezas.forEach((o) => o.medir()); alBajar(); };
      const alFoco = (e) => { const o = piezas.find((q) => q.li.contains(e.target)); if (o && !o.hecha) { o.preparar(); o.meta = 1; pedir(); } };
      if (!quieto) {
        window.addEventListener('scroll', alBajar, { passive: true });
        raiz.addEventListener('focusin', alFoco);
      }
      window.addEventListener('resize', alMedir);
      parar = () => {
        window.removeEventListener('scroll', alBajar);
        window.removeEventListener('resize', alMedir);
        cancelAnimationFrame(raf); clearTimeout(reloj);
        if (cerca) cerca.disconnect();
      };
      if (!quieto) alBajar();
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.contornos = {
      vista(d) {
        try {
          if (parar) { parar(); parar = null; }
          if (d && d.vista && (d.partes || [])[0] === 'black') montar(d.vista);
        } catch (err) { console.warn('Contornos:', err); }
      }
    };
  } catch (err) { console.warn('Contornos:', err); }
})();
