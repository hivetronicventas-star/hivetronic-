/* novedades/iconos-pixel.js — 2026-12-15 — Íconos de categorías en pixel art animado (portada).
   Idea tomada de Divoom (pantallas de píxeles con íconos animados). Los dibujos son propios, de 16×16.
   Cada categoría muestra su ícono en una pantallita de LEDs (window.Lab.pixeles) en lugar de la foto chica.
   Solo se animan los que están a la vista; con movimiento reducido quedan quietos. Si algo falla, queda la foto.
   Comparte los dibujos en window.Novedades.pixelart (los usa la pantalla #/pixel como puntos de partida). */
(function () {
  'use strict';
  try {
    const L = 16;
    const COLORES = {
      w: '#FFFFFF', g: '#8F8BB0', d: '#39346A', y: '#FFD400', o: '#FF8A00', r: '#FF2B4E', p: '#FF7AC0', m: '#C04BFF',
      v: '#7B5CFF', b: '#2F6BFF', c: '#22D3EE', t: '#12C48B', l: '#9BFF4A', n: '#A5642F', k: '#FFC9A3'
    };
    const ARCO = 'royltcbvmp'; // rojo, naranja, amarillo, lima, verde, cian, azul, violeta, magenta, rosa

    // Dibujo base (16 filas de 16) + una animación corta que prende o cambia píxeles según el cuadro k
    const B = {
      parlantes: '...vvvvvvvvvv...|...vddddddddv...|...vdddccdddv...|...vddcwwcddv...|...vddcwwcddv...|...vdddccdddv...|...vddddddddv...|...vddyyyyddv...|...vdyddddydv...|...vyddddddyv...|...vyddddddyv...|...vyddddddyv...|...vyddddddyv...|...vdyddddydv...|...vddyyyyddv...|...vvvvvvvvvv...',
      auriculares: '................|.....rrrrrr.....|...rrrrrrrrrr...|..rrr......rrr..|..rr........rr..|.rr..........rr.|.rr..........rr.|.rr..........rr.|rrrr........rrrr|rppr........rppr|rppr........rppr|rppr........rppr|rppr........rppr|rrrr........rrrr|.rr..........rr.|................',
      secadores: '................|........mmmmm...|......mmmmmmmm..|....ggmmmmmmmmm.|....wgmmmmggmmmm|....wgmmmgddgmmm|....wgmmmgddgmmm|....wgmmmmggmmmm|....ggmmmmmmmmm.|......mmmmmmmm..|.........vvvv...|.........vyvv...|.........vvvv...|.........vvv....|.........vvv....|..........g.....',
      cargadores: '.....g....g.....|.....g....g.....|.....g....g.....|...oooooooooo...|..oddddddddddo..|..oddddddyyddo..|..odddddyydddo..|..oddddyyddddo..|..odddyyyyyydo..|..oddddddyyddo..|..odddddyydddo..|..oddddyyddddo..|..oddddddddddo..|...oooooooooo...|.......gg.......|.......gg.......',
      'cables-adaptadores': '..www...........|..www......b....|.ggggg...bb.bb..|.gdddg..b.....b.|.ggggg..b.....b.|...b....b.....b.|...b....b.....b.|...b....b.....b.|...b....b.....b.|...b....b.....b.|...b....b...ggg.|...b....b...gdg.|....b..b....gdg.|.....bb.....ggg.|............www.|............www.',
      'soportes-auto': '....gggggggg....|....gddddddg....|....gddddddg....|....gddddddg....|...wgddddddgw...|...wgddddddgw...|...wgddddddgw...|....gddddddg....|....gddddddg....|....gggggggg....|......wwww......|.......gg.......|.......gg.......|.......gg.......|....gggggggg....|...gggggggggg...',
      almacenamiento: '.....gggggg.....|.....gwwwwg.....|.....gdwwdg.....|.....gwwwwg.....|....tttttttt....|....tddddddt....|....tddddddt....|....tddddddt....|....tddddddt....|....tddddddt....|....tddddddt....|....tddddddt....|....tttttttt....|....tttttttt....|.....tt..tt.....|......tttt......',
      gaming: '................|................|................|...bbb....bbb...|..bbbbbbbbbbbb..|.bbbbbbbbbbbbbb.|.bbwbbbbbbbybbb.|.bwwwbbbbbbbbbb.|.bbwbbbbbbbbbbb.|bbbbbbbbbbbbbbbb|bbbbddbbbbddbbbb|bbbbddbbbbddbbbb|bbbb........bbbb|bbb..........bbb|.bb..........bb.|................',
      computacion: '.gggggggggggggg.|.gddddddddddddg.|.gddddddddddddg.|.gddddddddddddg.|.gddddddddddddg.|.gddddddddddddg.|.gddddddddddddg.|.gddddddddddddg.|.gggggggggggggg.|......gggg......|....gggggggg....|................|.wwwwwwwwwwww.ww|.wwwwwwwwwwww.ww|.wwwwwwwwwwww.ww|................',
      redes: '................|................|................|................|................|................|................|................|................|.......ww.......|.......ww.......|................|.gggggggggggggg.|.gddddddddddddg.|.gggggggggggggg.|...g........g...',
      camaras: '................|................|....wwwwwwwwww..|..wwwwwwwwwwwwg.|..gddgwwwwwwwwg.|.gddddgwwwwwwwg.|.gddddgwwwwwwwg.|..gddgwwwwwwwwg.|..wwwwwwwwwwgg..|.........gg.....|.........gg.....|.........ggg...g|..........gggggg|............gggg|...............g|................',
      relojes: '....vvvvvvvv....|....vvvvvvvv....|.....vvvvvv.....|..gggggggggggg..|..gddddddddddg..|..gddddddddddg..|..gddddddddddgg.|..gddddddddddgg.|..gddddddddddgg.|..gddddddddddg..|..gddddddddddg..|..gddddddddddg..|..gggggggggggg..|.....vvvvvv.....|....vvvvvvvv....|....vvvvvvvv....',
      'tv-hogar': '................|gggggggggggggggg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gddddddddddddddg|gggggggggggggggg|.......gg.......|.......gg.......|....gggggggg....|................',
      varios: '................|................|................|................|................|................|................|nnnnnnnnnnnnnnnn|nkkkkkkyykkkkkkn|nnnnnnnyynnnnnnn|.nkkkkkyykkkkkn.|.nkkkkkyykkkkkn.|.nkkkkkyykkkkkn.|.nkkkkkyykkkkkn.|.nkkkkkyykkkkkn.|.nnnnnnnnnnnnnn.',
      lapiz: '............kk..|...........krrk.|..........orrrr.|.........oyorrk.|........oyyyok..|.......oyyyyo...|......oyyyyo....|.....oyyyyo.....|....oyyyyo......|...oyyyyo.......|..kkyyyo........|..kkkyo.........|..kkkk..........|..dkk...........|................|................'
    };

    // Recorridos (para los pulsos del cable y la tira LED)
    const linea = (x0, y0, x1, y1) => { const r = [], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) r.push([x0 + Math.round((x1 - x0) * i / n), y0 + Math.round((y1 - y0) * i / n)]); return r; };
    const CABLE = [].concat(linea(3, 5, 3, 11), [[4, 12], [5, 13], [6, 13], [7, 12]], linea(8, 11, 8, 3), [[9, 2], [10, 2], [11, 1], [12, 2], [13, 2]], linea(14, 3, 14, 9));
    const TIRA = [].concat(linea(1, 2, 13, 2), linea(14, 3, 14, 5), linea(13, 6, 2, 6), linea(1, 7, 1, 9), linea(2, 10, 13, 10), linea(14, 11, 14, 12), linea(13, 13, 1, 13));
    const en = (a, k) => a[((k % a.length) + a.length) % a.length];

    // Cada animación recibe s(x, y, color) y el cuadro k (unos 7 por segundo)
    const A = {
      parlantes(s, k) {
        const f = k % 6, gol = f < 3;
        for (let y = 8; y <= 13; y++) for (let x = 5; x <= 10; x++) { const d = Math.hypot(x - 7.5, y - 10.5); if (d < (gol ? 2.3 : 1.2)) s(x, y, d < 1 ? 'w' : 'o'); }
        if (gol) { for (let y = 9; y <= 12; y++) { s(1, y, 'c'); s(14, y, 'c'); } if (f) for (let y = 8; y <= 13; y++) { s(0, y, 'v'); s(15, y, 'v'); } }
      },
      auriculares(s, k) {
        [[5, 3], [6, 5], [7, 7], [8, 4], [9, 6], [10, 3]].forEach(([x, f], i) => { const h = 1 + Math.round(Math.abs(Math.sin(k * 0.32 * (1 + i * 0.13) + i)) * f); for (let j = 0; j < h; j++) s(x, 12 - j, j > 4 ? 'r' : j > 2 ? 'y' : 'c'); });
      },
      secadores(s, k) { [[3, 0], [5, 2], [6, 1], [8, 3]].forEach(([y, f]) => { for (let x = 0; x < 4; x++) if ((x + k + f) % 4 < 2) s(x, y, (y + k) % 3 ? 'c' : 'w'); }); },
      cargadores(s, k) {
        const on = k % 10; if (on < 2) [[8, 5], [9, 5], [7, 6], [8, 6], [6, 7], [7, 7], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [10, 8], [8, 9], [9, 9], [7, 10], [8, 10], [6, 11], [7, 11]].forEach(([x, y]) => s(x, y, 'w'));
        s(7, 14 + (k >> 1) % 2, 'l'); s(8, 14 + (k >> 1) % 2, 'l'); if (k % 10 < 4) { s(5, k % 3, 'y'); s(10, k % 3, 'y'); }
      },
      'cables-adaptadores'(s, k) { [0, 13, 26].forEach((d, i) => { const p = (k + d) % CABLE.length; [['w', 0], ['c', 1], ['c', 2]].forEach(([c, a]) => { const q = CABLE[p - a]; if (q) s(q[0], q[1], c); }); }); },
      'iluminacion-led'(s, k) { TIRA.forEach(([x, y], i) => s(x, y, en(ARCO, (i >> 1) - k))); },
      'soportes-auto'(s, k) {
        [[7, 8], [7, 7], [7, 6], [8, 5], [8, 4], [8, 3], [8, 2]].forEach(([x, y]) => s(x, y, 't'));
        [[5, 2], [6, 2], [5, 5], [10, 7], [10, 4], [9, 7]].forEach(([x, y]) => s(x, y, 'v'));
        const p = [[7, 8], [7, 7], [7, 6], [8, 5], [8, 4], [8, 3], [8, 2], [8, 2]][(k >> 1) % 8]; s(p[0], p[1], 'w'); if (p[1] < 8) s(p[0], p[1] + 1, 'c');
      },
      almacenamiento(s, k) { const n = (k >> 1) % 10; for (let j = 0; j < Math.min(7, n); j++) for (let x = 5; x < 11; x++) s(x, 11 - j, j === n - 1 ? 'w' : 'l'); s(8, 13, k % 4 < 2 ? 'y' : 't'); s(7, 13, k % 4 < 2 ? 'y' : 't'); },
      gaming(s, k) {
        const b = [[11, 6, 'y'], [13, 7, 'r'], [11, 8, 'l'], [10, 7, 'c']], a = (k >> 1) % 4; b.forEach(([x, y, c], i) => s(x, y, i === a ? 'w' : c));
        s(12, 7, 'd'); s(7, 5, k % 6 < 3 ? 'r' : 'd'); s(8, 5, k % 6 < 3 ? 'r' : 'd');
        const d = (k >> 2) % 4; s(4 + (d === 0 ? 1 : d === 2 ? -1 : 0), 10 + (d === 1 ? 1 : 0), 'w'); s(11 - (d === 0 ? 1 : 0), 11 - (d === 1 ? 1 : 0), 'w');
      },
      computacion(s, k) {
        const R = [[2, 5, 'c'], [2, 9, 'y'], [3, 6, 'p'], [2, 4, 'l'], [2, 8, 'c']], tot = 32, n = k % 44; let u = 0;
        R.forEach(([x, w, c], i) => { for (let j = 0; j < w && u < n; j++, u++) if (j !== 3 || w < 6) s(x + 1 + j, 2 + i, c); });
        if (n >= tot ? k % 4 < 2 : true) { let r = 0, q = Math.min(n, tot); while (r < 4 && q >= R[r][1]) q -= R[r++][1]; s(Math.min(13, R[r][0] + 1 + q), 2 + r, 'w'); }
        if (n < tot) s(1 + (k * 5) % 12, 12 + (k * 3) % 3, 'v'); else s(14, 12, k % 6 < 2 ? 'r' : 'w');
      },
      redes(s, k) {
        const n = (k >> 2) % 5, arcos = [[4.2, 'c'], [6.8, 'b'], [9.4, 'v']];
        arcos.forEach(([r, c], i) => { for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) { const dx = x - 7.5, dy = 10 - y, d = Math.hypot(dx, dy); if (Math.abs(d - r) < 0.62 && Math.abs(dx) < dy * 1.15) s(x, y, i < n ? c : 'd'); } });
        [3, 5, 7].forEach((x, i) => s(x, 13, (k + i * 2) % 5 < 3 ? 'l' : 'd')); s(12, 13, 'y');
      },
      camaras(s, k) {
        const b = (k >> 2) % 4, ojo = [[3, 5], [4, 5], [4, 6], [3, 6]]; ojo.forEach(([x, y], i) => s(x, y, i === b ? 'w' : 'c')); // el brillo del lente gira
        const rec = k % 10 < 6; [[11, 5], [12, 5], [11, 6], [12, 6]].forEach(([x, y]) => s(x, y, rec ? 'r' : 'g'));
        if (rec) [[2, 11], [3, 11], [1, 12], [2, 12], [3, 12], [4, 12], [1, 13], [2, 13], [3, 13], [4, 13], [2, 14], [3, 14]].forEach(([x, y]) => s(x, y, 'r'));
      },
      relojes(s, k) {
        const grande = k % 8 < 3, G = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], C = ['.......', '..r.r..', '.rrrrr.', '..rrr..', '...r...'];
        (grande ? G : C).forEach((f, y) => [...f].forEach((c, x) => c !== '.' && s(4 + x, 4 + y, c))); if (grande) s(5, 5, 'p');
        for (let x = 0; x < 10; x++) { const u = (x + k) % 10; s(3 + x, u === 4 ? 9 : u === 5 ? 11 : 10, 'l'); }
      },
      'tv-hogar'(s, k) {
        const on = (k >> 4) % 2;
        if (on) { for (let y = 2; y < 11; y++) for (let x = 1; x < 15; x++) s(x, y, en('wycltmprb', Math.floor((x - 1) / 2) + (y > 8 ? 4 : 0))); }
        else { for (let y = 2; y < 11; y++) for (let x = 1; x < 15; x++) { const v = Math.sin((x + k) / 2.2) + Math.cos(y / 1.7 - k / 5); s(x, y, v > 0.9 ? 'p' : v > 0.1 ? 'm' : v > -0.8 ? 'v' : 'b'); }
          ['w...', 'ww..', 'www.', 'ww..', 'w...'].forEach((f, y) => [...f].forEach((c, x) => c === 'w' && s(6 + x, 4 + y, 'w'))); }
      },
      varios(s, k) { [[7, 'y', 0], [4, 'c', 5], [11, 'p', 9], [2, 'l', 12], [13, 'v', 3]].forEach(([x, c, f]) => { const y = 6 - ((k + f) % 14) / 2; if (y > -1) { const Y = Math.round(y); s(x, Y, c); if ((k + f) % 4 < 2) { s(x - 1, Y, c); s(x + 1, Y, c); s(x, Y - 1, c); s(x, Y + 1, Y < 6 ? c : null); } } }); },
      lapiz(s, k) { const n = k % 22; for (let i = 0; i < Math.min(12, n); i++) s(3 + i, 14 + (Math.floor(i / 2) % 2), en(ARCO, i >> 1)); }
    };

    /** Devuelve el dibujo de esa categoría en el cuadro k: array de 256 letras ('' = apagado) */
    function cuadro(id, k) {
      const g = new Array(L * L).fill('');
      const filas = String(B[id] || '').split('|');
      if (filas.length === L) filas.forEach((f, y) => [...f].forEach((c, x) => { if (c !== '.' && x < L) g[y * L + x] = c; }));
      const s = (x, y, c) => { if (c && x >= 0 && x < L && y >= 0 && y < L) g[y * L + x] = c; };
      if (A[id]) A[id](s, k);
      return g;
    }

    // El dibujo que la persona guardó en #/pixel (si hay uno): se muestra en la última tarjeta
    function propio() {
      try {
        const d = JSON.parse(localStorage.getItem('hive-pixel-dibujo'));
        if (!d || !Array.isArray(d.cuadros) || !d.cuadros.length) return null;
        const cs = d.cuadros.slice(0, 4).filter((c) => typeof c === 'string' && c.length === L * L && /^[.a-z]+$/.test(c));
        return cs.length && cs.some((c) => /[a-z]/.test(c)) ? cs.map((c) => [...c].map((x) => (x === '.' ? '' : x))) : null;
      } catch (e) { return null; }
    }

    let vivo = null; // lo que se está animando en la portada
    function parar() { if (vivo) { try { vivo.fin(); } catch (e) { /* nada */ } vivo = null; } }

    function portada(vista) {
      const P = window.Lab && window.Lab.pixeles;
      const cont = vista.querySelector('.categorias-destacadas');
      if (!P || !cont || cont.querySelector('.nv-px')) return;
      const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mio = propio();

      // Última tarjeta: la pantalla para dibujar
      const extra = document.createElement('a');
      extra.className = 'cat-tile nv-px-dibuja';
      extra.href = '#/pixel';
      extra.innerHTML = `<span class="cat-nombre">${mio ? 'Tu dibujo' : 'Dibujá el tuyo'}</span><span class="cat-cantidad">en 16 × 16 píxeles</span><span class="cat-arte"></span>`;
      cont.appendChild(extra);

      const items = [];
      cont.querySelectorAll('.cat-tile').forEach((tile) => {
        const esMio = tile === extra;
        const id = esMio ? 'lapiz' : decodeURIComponent((tile.getAttribute('href') || '').replace('#/c/', ''));
        const arte = tile.querySelector('.cat-arte');
        if (!arte || !(B[id] || A[id])) return; // una categoría nueva sin dibujo queda con su foto
        const canvas = document.createElement('canvas');
        canvas.className = 'nv-px';
        canvas.setAttribute('aria-hidden', 'true');
        arte.replaceChildren(canvas);
        tile.classList.add('nv-px-tile');
        items.push({ id, canvas, pant: null, ver: false, desfase: items.length * 5, mio: esMio ? mio : null });
      });

      const medir = (it) => {
        const w = it.canvas.parentElement.clientWidth;
        const celda = w > 190 ? 8 : 6;
        const cols = Math.max(L, Math.floor(w / celda));
        it.canvas.style.width = cols * celda + 'px';
        if (it.pant) it.pant.medir(); else it.pant = P.crearPantalla(it.canvas, { filas: 18, celda });
      };
      const pintar = (it, k) => {
        const poner = (g, x0) => { for (let i = 0; i < g.length; i++) if (g[i] && COLORES[g[i]]) it.pant.prender(x0 + (i % L), 1 + Math.floor(i / L), COLORES[g[i]]); };
        const medio = (it.pant.cols - L) >> 1;
        it.pant.limpiar();
        // En compu la última tarjeta es ancha: entran más dibujos a los costados
        const lados = it.id === 'lapiz' ? Math.min(2, Math.floor(medio / 22)) : 0;
        for (let n = -lados; n <= lados; n++) {
          const g = it.mio ? it.mio[(k >> 1) % it.mio.length] : cuadro(['gaming', 'relojes', it.id, 'parlantes', 'varios'][n + 2], k + it.desfase + n * 3);
          poner(g, medio + n * 22);
        }
        it.pant.dibujar();
      };

      items.forEach((it) => { medir(it); pintar(it, 4); });
      if (reducir) {
        const alCambiar = () => items.forEach((it) => { medir(it); pintar(it, 4); });
        window.addEventListener('resize', alCambiar);
        vivo = { fin() { window.removeEventListener('resize', alCambiar); } };
        return;
      }

      // Un solo reloj para todos, a 7 cuadros por segundo, y solo para los que se ven
      let k = 4, reloj = 0;
      const paso = () => {
        if (!cont.isConnected) return parar();
        if (document.hidden) return;
        k++;
        items.forEach((it) => { if (it.ver) pintar(it, k); });
      };
      const revisar = () => {
        const hay = items.some((it) => it.ver);
        if (hay && !reloj) reloj = setInterval(paso, 140);
        else if (!hay && reloj) { clearInterval(reloj); reloj = 0; }
      };
      const io = new IntersectionObserver((es) => { es.forEach((e) => { const it = items.find((x) => x.canvas === e.target); if (it) it.ver = e.isIntersecting; }); revisar(); }, { threshold: 0.05 });
      items.forEach((it) => io.observe(it.canvas));
      const alCambiar = () => items.forEach((it) => { medir(it); pintar(it, k); });
      window.addEventListener('resize', alCambiar);
      vivo = { fin() { io.disconnect(); clearInterval(reloj); reloj = 0; window.removeEventListener('resize', alCambiar); } };
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.pixelart = { L, COLORES, cuadro, ids: Object.keys(A) };
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['iconos-pixel'] = {
      vista(d) {
        parar();
        try { if (d && d.vista && !(d.partes || [])[0]) portada(d.vista); } catch (err) { console.warn('Íconos en píxeles:', err); }
      }
    };
  } catch (err) { console.warn('Íconos en píxeles:', err); }
})();
