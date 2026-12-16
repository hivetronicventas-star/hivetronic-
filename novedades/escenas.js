/* novedades/escenas.js — 2026-12-15 — "¿Para qué momento es?" (portada).
   Idea tomada de Divoom (comprar por escena: cada ambiente con su pantalla de píxeles y sus productos).
   Una pantalla de LEDs de 64×30 dibuja la escena animada (dibujos propios) y abajo aparecen productos REALES
   de la tienda para armarla: con foto, precio y stock (Store). Cambian cada día. Los precios salen de los datos. */
(function () {
  'use strict';
  try {
    const W = 64, H = 30;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ARCO = ['#FF2B4E', '#FF8A00', '#FFD400', '#9BFF4A', '#12C48B', '#22D3EE', '#2F6BFF', '#7B5CFF', '#C04BFF', '#FF7AC0'];
    const arco = (i) => ARCO[((Math.floor(i) % 10) + 10) % 10];

    // ---------- Qué productos van en cada escena: [categoría, subcategoría o null, filtro por nombre] ----------
    const ESCENAS = [
      { id: 'juntada', n: 'Juntada', t: 'Para la juntada', d: 'Parlantes con potencia, karaoke y luces.',
        de: [['parlantes', 'medianos'], ['parlantes', null, /karaoke/i], ['iluminacion-led', null, /cortina|sunset|navidad|ne[oó]n|tira/i], ['parlantes', 'grandes'], ['parlantes', 'torres'], ['cargadores', 'powerbank']],
        ver: [['Parlantes medianos', '#/c/parlantes?sub=medianos'], ['Torres', '#/c/parlantes?sub=torres'], ['Luces LED', '#/c/iluminacion-led']] },
      { id: 'escritorio', n: 'Escritorio', t: 'Para el escritorio', d: 'Teclado, mouse, cámara y sonido para trabajar o estudiar.',
        de: [['computacion', 'teclados'], ['computacion', 'mouse'], ['computacion', 'webcams'], ['parlantes', 'pc', /^(?!.*gamer)/i], ['iluminacion-led', null, /escritorio|flexible/i], ['computacion', 'microfonos']],
        ver: [['Teclados', '#/c/computacion?sub=teclados'], ['Mouse', '#/c/computacion?sub=mouse'], ['Webcams', '#/c/computacion?sub=webcams']] },
      { id: 'gamer', n: 'Gamer', t: 'Para la pieza gamer', d: 'Joysticks, auriculares y periféricos para jugar.',
        de: [['gaming', 'joysticks', /joystick/i], ['auriculares', 'gamer'], ['gaming', 'mouse-teclados', /teclado/i], ['gaming', 'mouse-teclados', /mouse gamer/i], ['gaming', 'consolas'], ['gaming', 'sillas']],
        ver: [['Joysticks', '#/c/gaming?sub=joysticks'], ['Auriculares gamer', '#/c/auriculares?sub=gamer'], ['Consolas', '#/c/gaming?sub=consolas']] },
      { id: 'ruta', n: 'Ruta', t: 'Para la ruta', d: 'Que el celular llegue con batería y la música no pare.',
        de: [['cargadores', 'auto'], ['soportes-auto', null], ['cargadores', 'powerbank'], ['parlantes', 'chicos'], ['auriculares', 'bluetooth'], ['tv-hogar', 'alexa', /auto/i]],
        ver: [['Cargadores para auto', '#/c/cargadores?sub=auto'], ['Soportes', '#/c/soportes-auto'], ['Power banks', '#/c/cargadores?sub=powerbank']] },
      { id: 'casa', n: 'Casa', t: 'Para la casa', d: 'La tele más inteligente, WiFi que llega y cámaras para mirar desde el celular.',
        de: [['tv-hogar', 'streaming'], ['camaras', 'interior'], ['redes', 'extensores'], ['tv-hogar', 'alexa', /^(?!.*auto)/i], ['camaras', 'exterior'], ['redes', 'routers']],
        ver: [['TV y Alexa', '#/c/tv-hogar'], ['Cámaras', '#/c/camaras'], ['Redes y WiFi', '#/c/redes']] }
    ];

    function productosDe(e) {
      const S = window.Store, hoy = new Date();
      const dia = Math.floor((hoy.getTime() - hoy.getTimezoneOffset() * 60000) / 86400000);
      const out = [];
      e.de.forEach(([cat, sub, re], i) => {
        const c = S.productos.filter((p) => p.categoria === cat && (!sub || p.subcategoria === sub) && (!re || re.test(p.nombre || '')) && p.imagen && S.disponible(p) && !S.aConsultar(p) && out.indexOf(p) === -1);
        if (c.length) out.push(c[(dia * 5 + i * 3) % c.length]);
      });
      return out;
    }

    // ---------- Dibujos (64×30). P tiene: s(x,y,color,brillo), r(x,y,ancho,alto,color,brillo), d(filas,x,y,colores) ----------
    const anillo = (P, cx, cy, r, c, b) => { const R = Math.ceil(r) + 1; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (Math.abs(Math.hypot(x, y) - r) < 0.5) P.s(cx + x, cy + y, c, b); };
    const disco = (P, cx, cy, r, c, b) => { const R = Math.ceil(r); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (Math.hypot(x, y) <= r) P.s(cx + x, cy + y, c, b); };
    const azar = (n) => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
    const estrellas = (P, k, n, alto) => { for (let i = 0; i < n; i++) P.s(Math.floor(azar(i + 1) * W), Math.floor(azar(i + 40) * alto), '#FFFFFF', 0.25 + 0.6 * Math.abs(Math.sin(k / 9 + i * 1.7))); };

    const BAILE = [
      ['..hhh..', 'a.hhh.a', 'aa.c.aa', '.accca.', '..ccc..', '..ccc..', '..ppp..', '.pp.pp.', '.p...p.', 'pp...pp'],
      ['..hhh..', '..hhh..', '...c...', '.accca.', 'a.ccc.a', 'a.ccc.a', '..ppp..', '..p.p..', '..p.p..', '..pp.pp']
    ];

    const DIBUJOS = {
      juntada(P, k) {
        const tiempo = k % 8, gol = tiempo < 3;
        estrellas(P, k, 12, 12);
        // guirnalda de luces
        for (let x = 0; x < W; x++) { const u = (x % 32) / 32, y = 1 + Math.round(5 * Math.sin(Math.PI * u)); P.s(x, y, '#4A4480', 0.8); if (x % 5 === 2) { const on = ((x / 5 | 0) + (k >> 2)) % 3 !== 0; P.s(x, y + 1, arco(x / 5), on ? 1 : 0.25); if (on) P.s(x, y + 2, arco(x / 5), 0.7); } }
        // piso de colores
        for (let i = 0; i < 16; i++) P.r(i * 4, 28, 4, 2, arco(i * 3 + (k >> 2)), ((i + (k >> 2)) % 2) ? 0.75 : 0.25);
        // parlante
        P.r(21, 12, 22, 15, '#2A2270'); P.r(20, 13, 24, 13, '#2A2270');
        for (let x = 21; x < 43; x++) { P.s(x, 11, arco(x / 2 - k / 2)); P.s(x, 27, arco(x / 2 + k / 2)); }
        for (let y = 13; y < 26; y++) { P.s(19, y, arco(y / 2 + k / 2)); P.s(44, y, arco(y / 2 - k / 2)); }
        P.r(26, 8, 12, 1, '#8F8BB0'); P.r(25, 9, 1, 2, '#8F8BB0'); P.r(38, 9, 1, 2, '#8F8BB0');
        [26, 37].forEach((cx) => { disco(P, cx, 19, 5, '#0D0A26'); anillo(P, cx, 19, 5, '#FFD400'); disco(P, cx, 19, gol ? 3.4 : 2.2, gol ? '#FF8A00' : '#7B5CFF'); disco(P, cx, 19, 1.1, '#FFFFFF'); });
        // ondas del golpe
        if (tiempo < 5) { const d = 2 + tiempo; for (let y = 16; y < 23; y++) { const q = Math.abs(y - 19) > 2 ? 1 : 0; P.s(19 - d + q, y, '#22D3EE', 1 - tiempo * 0.18); P.s(44 + d - q, y, '#22D3EE', 1 - tiempo * 0.18); } }
        // gente bailando
        [[1, '#FF2B4E', '#2F6BFF', '#FFC9A3', 0], [9, '#12C48B', '#C04BFF', '#A5642F', 1], [48, '#FFD400', '#FF2B4E', '#A5642F', 1], [56, '#22D3EE', '#8F8BB0', '#FFC9A3', 0]].forEach(([x, c, p, h, f]) => {
          const q = ((k >> 2) + f) % 2; P.d(BAILE[q], x, 18 - (tiempo < 2 ? 1 : 0), { h, a: h, c, p });
        });
      },
      escritorio(P, k) {
        // ventana
        P.r(2, 2, 17, 14, '#8F8BB0'); P.r(3, 3, 15, 12, '#16245E'); disco(P, 13, 7, 2, '#FFF2B0'); P.s(14, 6, '#16245E'); P.s(15, 6, '#16245E'); P.s(14, 7, '#16245E');
        [[5, 5], [8, 4], [6, 10], [9, 12], [15, 12], [4, 13]].forEach(([x, y], i) => P.s(x, y, '#FFFFFF', 0.3 + 0.7 * Math.abs(Math.sin(k / 8 + i * 2)))); P.r(10, 3, 1, 12, '#8F8BB0'); P.r(3, 9, 15, 1, '#8F8BB0');
        // monitor con texto que se escribe
        P.r(22, 2, 25, 17, '#8F8BB0'); P.r(23, 3, 23, 15, '#120E33'); P.r(32, 19, 5, 3, '#6A668C'); P.r(29, 22, 11, 1, '#8F8BB0');
        const L = [[0, 6, '#C04BFF'], [2, 12, '#22D3EE'], [2, 9, '#FFD400'], [4, 14, '#9BFF4A'], [4, 7, '#FF7AC0'], [2, 10, '#22D3EE'], [0, 4, '#C04BFF']]; let q = Math.floor(k * 0.9) % 96, cx = 24, cy = 4;
        L.forEach(([x0, n, c], i) => { const v = Math.min(n, q); q -= v; for (let j = 0; j < v; j++) if (j !== 4 || n < 8) P.s(24 + x0 + j, 4 + i * 2, c); if (v) { cx = 24 + x0 + v; cy = 4 + i * 2; } });
        if (k % 6 < 4) P.s(cx, cy, '#FFFFFF');
        // escritorio, teclado y mouse
        P.r(0, 26, W, 2, '#A5642F'); P.r(0, 28, W, 1, '#6B3F1C'); P.r(4, 29, 3, 1, '#6B3F1C'); P.r(57, 29, 3, 1, '#6B3F1C');
        P.r(25, 24, 19, 2, '#E8E6F5'); for (let i = 0; i < 2; i++) P.s(25 + Math.floor(azar((k >> 1) + i * 9) * 19), 24 + i, '#7B5CFF'); P.r(46, 24, 3, 2, '#E8E6F5'); P.s(47, 24, '#FF2B4E');
        // taza con vapor
        P.r(8, 21, 6, 5, '#FF2B4E'); P.s(14, 22, '#FF2B4E'); P.s(15, 23, '#FF2B4E'); P.s(14, 24, '#FF2B4E'); P.r(9, 21, 4, 1, '#6B3F1C');
        for (let i = 0; i < 3; i++) { const y = (k / 2 + i * 1.6) % 4; P.s(9 + i * 1.5 + Math.round(Math.sin(k / 4 + i)), 20 - Math.floor(y), '#FFFFFF', 0.55 - y * 0.12); }
        // lámpara
        for (let y = 11; y < 26; y++) { const a = Math.floor((y - 9) * 0.55); P.r(53 - a, y, a * 2 + 2, 1, '#FFD400', 0.13); }
        P.r(50, 7, 8, 1, '#FFD400'); P.r(49, 8, 10, 2, '#FFD400'); P.r(51, 10, 6, 1, '#FFFFFF'); P.s(58, 6, '#8F8BB0'); P.s(59, 7, '#8F8BB0'); P.s(60, 8, '#8F8BB0'); P.r(61, 9, 1, 16, '#8F8BB0'); P.r(58, 25, 6, 1, '#8F8BB0');
      },
      gamer(P, k) {
        // monitor con un jueguito propio: la nave esquiva y dispara
        P.r(13, 1, 37, 20, '#39346A'); P.r(14, 2, 35, 18, '#07051A');
        for (let i = 0; i < 12; i++) P.s(14 + Math.floor(azar(i + 7) * 35), 2 + Math.floor((azar(i + 60) * 18 + k * (0.15 + azar(i) * 0.3)) % 18), '#8F8BB0', 0.5);
        const nx = 31 + Math.round(Math.sin(k / 11) * 12);
        [0, 1, 2].forEach((i) => { const y = (k * 0.5 + i * 7) % 21, x = 17 + Math.floor(azar(i * 5 + Math.floor((k * 0.5 + i * 7) / 21) * 3) * 27); if (y < 15) { P.r(x, 2 + y, 3, 2, ['#FF2B4E', '#C04BFF', '#FF8A00'][i]); if (y >= 1) P.s(x + 1, 1 + y, ['#FF2B4E', '#C04BFF', '#FF8A00'][i]); } else if (y < 17) { [[-1, 0], [3, 0], [1, -1], [0, 2], [2, 2]].forEach(([a, b]) => P.s(x + a, 2 + Math.floor(y) + b - 1, '#FFD400')); } });
        for (let i = 0; i < 3; i++) { const y = 15 - Math.floor((k * 1.2 + i * 5) % 15); if (y >= 3) P.r(nx, y - 1, 1, 2, '#9BFF4A'); }
        P.s(nx, 16, '#FFFFFF'); P.r(nx - 1, 17, 3, 1, '#22D3EE'); P.r(nx - 2, 18, 5, 1, '#22D3EE'); P.s(nx, 19, k % 4 < 2 ? '#FF8A00' : '#FFD400');
        P.r(29, 21, 5, 2, '#39346A'); P.r(26, 23, 11, 1, '#39346A');
        // gabinete con coolers
        P.r(53, 4, 10, 21, '#39346A'); P.r(54, 5, 8, 19, '#0D0A26');
        [9, 18].forEach((cy, j) => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; P.s(57.99 + Math.cos(a) * 3.4, cy + 0.5 + Math.sin(a) * 3.4, arco(i * 0.42 + k / 2 * (j ? -1 : 1))); } const g = k * 0.7; P.s(57.99 + Math.cos(g) * 1.5, cy + 0.5 + Math.sin(g) * 1.5, '#FFFFFF'); P.s(57.99 - Math.cos(g) * 1.5, cy + 0.5 - Math.sin(g) * 1.5, '#FFFFFF'); });
        // auriculares en su soporte
        [[3, 5], [4, 4], [5, 4], [6, 4], [7, 4], [8, 5], [2, 6], [9, 6], [2, 7], [9, 7]].forEach(([x, y]) => P.s(x, y, '#FF2B4E')); P.r(1, 8, 2, 4, '#FF2B4E'); P.r(9, 8, 2, 4, '#FF2B4E'); P.s(1, 9, arco(k / 3)); P.s(10, 9, arco(k / 3)); P.r(5, 5, 2, 12, '#39346A');
        // joystick
        P.d(['.bbb..bbb.', 'bbwbbbbybb', 'bwwwbbrbcb', 'bbwbbbblbb', 'bbb....bbb', 'bb......bb'], 1, 19, { b: '#2F6BFF', w: '#FFFFFF', y: k % 8 < 2 ? '#FFFFFF' : '#FFD400', r: k % 8 > 5 ? '#FFFFFF' : '#FF2B4E', c: '#22D3EE', l: '#9BFF4A' });
        // teclado con luces y mesa con tira LED
        for (let x = 0; x < 22; x++) { P.s(20 + x, 24, arco(x / 2 - k / 2)); P.s(20 + x, 25, arco(x / 2 - k / 2 + 1), 0.6); }
        P.r(0, 26, W, 1, '#39346A'); for (let x = 0; x < W; x++) { P.s(x, 27, arco(x / 6 + k / 3)); P.s(x, 28, arco(x / 6 + k / 3), 0.4); P.s(x, 29, arco(x / 6 + k / 3), 0.15); }
      },
      ruta(P, k) {
        // atardecer
        for (let y = 0; y < 18; y++) P.r(0, y, W, 1, y < 5 ? '#3B12D9' : y < 9 ? '#7B2CD9' : y < 13 ? '#D9308F' : '#FF8A00', y < 5 ? 0.35 : 0.42);
        for (let y = -7; y <= 7; y++) { if (y === 2 || y === 5) continue; const a = Math.round(Math.sqrt(49 - y * y)); P.r(46 - a, 11 + y, a * 2, 1, y < -2 ? '#FFF2B0' : y < 3 ? '#FFD400' : '#FFB000'); }
        for (let x = 0; x < W; x++) { const u = x + k * 0.12; const h = Math.round(4 + 2.6 * Math.abs(Math.sin(u / 7)) + 1.6 * Math.sin(u / 3.1)); P.r(x, 18 - h, 1, h, '#2A1B7A'); const v = x + k * 0.45, g = Math.round(2 + 1.4 * Math.sin(v / 5) + 0.7 * Math.sin(v / 2.3)); P.r(x, 20 - g, 1, g + 1, '#0E5E4A'); if (g < 3) P.r(x, 18, 1, 3 - g, '#2A1B7A'); }
        // ruta
        P.r(0, 21, W, 9, '#1D1A38'); P.r(0, 21, W, 1, '#8F8BB0'); P.r(0, 29, W, 1, '#8F8BB0', 0.6);
        for (let x = 0; x < W; x++) if ((x + k * 2) % 14 < 7) P.s(x, 26, '#FFFFFF');
        // postes
        const p = W + 6 - ((k * 1.6) % 80); P.r(p, 12, 1, 9, '#8F8BB0'); P.r(p - 2, 12, 5, 1, '#8F8BB0');
        // auto
        const b = (k % 10 < 2 ? 1 : 0), X = 13, Y = 12 + b;
        P.r(X + 7, Y, 14, 1, '#FF2B4E'); P.r(X + 6, Y + 1, 15, 4, '#FF2B4E'); P.r(X + 21, Y + 2, 1, 3, '#FF2B4E'); P.r(X + 7, Y + 1, 6, 4, '#8FE9FF'); P.r(X + 14, Y + 1, 6, 4, '#8FE9FF'); P.s(X + 5, Y + 4, '#FF2B4E'); P.r(X + 22, Y + 4, 3, 1, '#FF2B4E');
        P.r(X, Y + 5, 29, 4, '#FF2B4E'); P.r(X + 1, Y + 9, 27, 1, '#A8142F'); P.r(X, Y + 5, 1, 2, '#FF8A00'); P.r(X + 28, Y + 6, 1, 2, '#FFF2B0'); P.r(X + 13, Y + 6, 2, 1, '#FFFFFF');
        P.r(X + 16, Y + 2, 2, 3, '#FFC9A3'); P.r(X + 16, Y + 1, 2, 1, '#6B3F1C'); P.r(X + 9, Y + 2, 2, 3, '#A5642F');
        [X + 6, X + 22].forEach((cx) => { disco(P, cx, 22, 2.9, '#07051A'); anillo(P, cx, 22, 2.6, '#6A668C'); const a = k * 0.9; P.s(cx + Math.cos(a) * 1.2, 22 + Math.sin(a) * 1.2, '#FFFFFF'); P.s(cx - Math.cos(a) * 1.2, 22 - Math.sin(a) * 1.2, '#FFFFFF'); });
        for (let x = 0; x < 12; x++) P.r(X + 30 + x, 23, 1, x < 2 ? 1 : 2, '#FFD400', 0.5 - x * 0.015);
        // música por la ventanilla
        [0, 11].forEach((f, i) => { const u = (k + f) % 22; const x = X + 8 - u * 0.55, y = Y - 1 - u * 0.4; if (y > 0) { const c = i ? '#9BFF4A' : '#FFD400'; P.r(x, y, 2, 1, c, 1 - u / 24); P.r(x + 1, y - 3, 1, 3, c, 1 - u / 24); P.s(x + 2, y - 3, c, 1 - u / 24); } });
      },
      casa(P, k) {
        estrellas(P, k, 16, 12); disco(P, 5, 5, 2.4, '#FFF2B0'); disco(P, 6, 4, 1.6, '#000000', 0);
        P.r(0, 27, W, 3, '#0E5E4A'); for (let x = 0; x < W; x += 3) P.s(x + (x % 2), 27, '#12C48B');
        // techo y paredes
        for (let y = 0; y < 9; y++) { const a = 4 + y * 2.4; P.r(Math.round(30 - a), 3 + y, Math.round(a * 2), 1, y === 8 ? '#C22142' : '#FF2B4E'); }
        P.r(9, 12, 42, 15, '#8F8BB0'); P.r(10, 12, 25, 14, '#241A5C'); P.r(36, 12, 14, 14, '#3A2410'); P.r(10, 26, 40, 1, '#6B3F1C');
        // living: tele, mesita y sillón
        const t = k >> 2; P.r(12, 14, 13, 8, '#39346A'); for (let y = 0; y < 6; y++) for (let x = 0; x < 11; x++) P.s(13 + x, 15 + y, arco((x + t) / 2.2 + Math.sin((y + t) / 2) * 2), 0.95); if (t % 14 < 9) ['w..', 'ww.', 'www', 'ww.', 'w..'].forEach((f, y) => [...f].forEach((c, x) => c === 'w' && P.s(17 + x, 15 + y, '#FFFFFF')));
        P.r(17, 22, 3, 1, '#39346A'); P.r(13, 23, 11, 3, '#A5642F'); P.r(27, 20, 2, 6, '#7B5CFF'); P.r(27, 22, 7, 4, '#7B5CFF'); P.r(33, 20, 1, 6, '#7B5CFF');
        // cocina: lámpara y parlante con asistente de voz
        const luz = (k >> 5) % 2 === 0; P.r(42, 12, 1, 2, '#8F8BB0'); P.r(40, 14, 5, 1, luz ? '#FFD400' : '#6A668C'); if (luz) for (let y = 15; y < 26; y++) { const a = Math.min(6, (y - 13) >> 1); P.r(42 - a, y, a * 2 + 1, 1, '#FFD400', 0.2); }
        P.r(37, 22, 12, 4, '#A5642F'); P.r(41, 19, 4, 3, '#39346A'); const v = (k >> 1) % 6; for (let x = 0; x < 4; x++) P.s(41 + x, 19, x === v || x === v - 1 ? '#FFFFFF' : '#22D3EE'); if (!luz && k % 8 < 4) { P.s(39, 18, '#22D3EE'); P.s(46, 18, '#22D3EE'); P.r(42, 17, 2, 1, '#22D3EE'); }
        // antena WiFi en el techo
        P.r(45, 4, 1, 5, '#8F8BB0'); const n = (k >> 2) % 5; [2, 4, 6].forEach((r, i) => { for (let x = -7; x <= 7; x++) for (let y = -7; y <= 0; y++) if (Math.abs(Math.hypot(x, y) - r) < 0.5 && Math.abs(x) <= -y * 1.1) P.s(45 + x, 4 + y, i < n ? '#22D3EE' : '#39346A', i < n ? 1 : 0.6); });
        // cámara de seguridad que mira la entrada
        P.r(51, 14, 2, 1, '#FFFFFF'); P.r(51, 15, 4, 2, '#FFFFFF'); P.s(54, 16, k % 10 < 5 ? '#FF2B4E' : '#6A668C'); const g = Math.sin(k / 12) * 2.5; for (let y = 17; y < 27; y++) { const m = 55 + (y - 16) * 0.35 + g * (y - 16) / 10, a = (y - 15) * 0.28; P.r(Math.round(m - a), y, Math.max(1, Math.round(a * 2)), 1, '#FF2B4E', 0.28); }
        // perro que cuida la puerta
        P.d(k % 12 < 6 ? ['...n.', 'n..nn', '.nnn.', '.n.n.'] : ['...n.', '...nn', 'nnnn.', '.n.n.'], 57, 23, { n: '#A5642F' });
        P.r(2, 21, 2, 6, '#6B3F1C'); disco(P, 3, 18, 3, '#12C48B'); P.s(2, 17, '#9BFF4A'); P.s(4, 19, '#9BFF4A');
      }
    };

    const ICONO_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

    let vivo = null;
    const parar = () => { if (vivo) { try { vivo(); } catch (e) { /* nada */ } vivo = null; } };

    function tarjeta(p) {
      const url = '#/p/' + encodeURIComponent(p.id);
      return `<li class="nv-es-card">
        <a class="nv-es-foto" href="${url}" tabindex="-1" aria-hidden="true">${window.Art.producto(p)}</a>
        <a class="nv-es-nombre" href="${url}">${esc(p.nombre)}</a>
        <div class="nv-es-pie"><strong>${esc(window.U.plata(p.precio))}</strong>
        <button type="button" data-accion="agregar-rapido" data-id="${esc(p.id)}" aria-label="Agregar al carrito: ${esc(p.nombre)}">${ICONO_OK}</button></div>
      </li>`;
    }

    function poner(vista) {
      const Px = window.Lab && window.Lab.pixeles;
      if (!Px || !window.Store || vista.querySelector('.nv-es')) return;
      const lista = ESCENAS.map((e) => Object.assign({ prods: productosDe(e) }, e)).filter((e) => e.prods.length >= 3);
      if (lista.length < 2) return;
      const ancla = vista.querySelector('.vidriera') || vista.querySelector('.categorias-destacadas');
      if (!ancla) return;
      const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const sec = document.createElement('section');
      sec.className = 'nv-es';
      sec.setAttribute('aria-labelledby', 'nv-es-titulo');
      sec.innerHTML = `
        <header class="nv-es-cab"><h2 id="nv-es-titulo">¿Para qué momento es?</h2><p>Elegí una escena y mirá qué hay en la tienda para armarla.</p></header>
        <div class="nv-es-equipo">
          <div class="nv-es-pantalla"><canvas aria-hidden="true"></canvas></div>
          <div class="nv-es-tabs" role="tablist" aria-label="Escenas">
            ${lista.map((e, i) => `<button type="button" role="tab" id="nv-es-tab-${e.id}" data-i="${i}" aria-controls="nv-es-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${esc(e.n)}</button>`).join('')}
          </div>
        </div>
        <div class="nv-es-panel" id="nv-es-panel" role="tabpanel" aria-labelledby="nv-es-tab-${lista[0].id}"></div>`;
      ancla.after(sec);

      const canvas = sec.querySelector('canvas'), panel = sec.querySelector('.nv-es-panel'), tabs = [...sec.querySelectorAll('[role="tab"]')];
      const ancho = () => canvas.parentElement.clientWidth - 16; // sin el marco
      const crear = () => { const w = ancho(); canvas.style.width = w + 'px'; return Px.crearPantalla(canvas, { filas: H, celda: w / (W + 0.01) }); };
      let pant = crear(), actual = 0, k = 24, reloj = 0, ver = false, ultimoAncho = ancho();
      // Guarda el color final de cada LED (lo último que se dibuja tapa a lo anterior) y recién ahí lo manda a la pantalla
      const col = new Array(W * H), luz = new Float32Array(W * H);
      const P = {
        s(x, y, c, b) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; b = b == null ? 1 : b; if (b > 0 && b < 0.32 && luz[i] > b) return; col[i] = c; luz[i] = b; },
        r(x, y, w, h, c, b) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.s(x + i, y + j, c, b); },
        d(filas, x, y, m) { filas.forEach((f, j) => [...f].forEach((ch, i) => { if (m[ch]) P.s(x + i, y + j, m[ch]); })); }
      };
      const pintar = () => {
        luz.fill(0);
        DIBUJOS[lista[actual].id](P, k);
        pant.limpiar();
        for (let i = 0; i < luz.length; i++) if (luz[i] > 0.02) pant.prender(i % W, Math.floor(i / W), col[i], Math.min(1, luz[i]));
        pant.dibujar();
      };
      const mostrar = (i) => {
        actual = i; const e = lista[i];
        tabs.forEach((t, j) => { t.setAttribute('aria-selected', j === i); t.tabIndex = j === i ? 0 : -1; });
        panel.setAttribute('aria-labelledby', tabs[i].id);
        panel.innerHTML = `<p class="nv-es-txt"><strong>${esc(e.t)}.</strong> ${esc(e.d)}</p>
          <ul class="nv-es-lista" tabindex="0" aria-label="Productos ${esc(e.t.toLowerCase())}">${e.prods.map(tarjeta).join('')}</ul>
          <p class="nv-es-ver"><span>Ver más:</span>${e.ver.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join('')}</p>`;
        k = 24; pintar();
      };
      mostrar(0);

      sec.addEventListener('click', (ev) => { const t = ev.target.closest('[role="tab"]'); if (t) mostrar(Number(t.dataset.i)); });
      sec.querySelector('[role="tablist"]').addEventListener('keydown', (ev) => {
        const n = tabs.length, i = { ArrowRight: actual + 1, ArrowLeft: actual - 1, Home: 0, End: n - 1 }[ev.key];
        if (i == null) return;
        ev.preventDefault(); mostrar((i + n) % n); tabs[actual].focus();
      });

      const alCambiar = () => { const w = ancho(); if (Math.abs(w - ultimoAncho) < 1) return; ultimoAncho = w; pant = crear(); pintar(); };
      window.addEventListener('resize', alCambiar);
      let io = null;
      if (!reducir) {
        const paso = () => { if (!sec.isConnected) return parar(); if (!document.hidden) { k++; pintar(); } };
        io = new IntersectionObserver((es) => { ver = es[es.length - 1].isIntersecting; if (ver && !reloj) reloj = setInterval(paso, 95); else if (!ver && reloj) { clearInterval(reloj); reloj = 0; } }, { threshold: 0.05 });
        io.observe(canvas);
      }
      vivo = () => { if (io) io.disconnect(); clearInterval(reloj); reloj = 0; window.removeEventListener('resize', alCambiar); };
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.escenas = {
      vista(d) {
        parar();
        try { if (d && d.vista && !(d.partes || [])[0]) poner(d.vista); } catch (err) { console.warn('Escenas:', err); }
      }
    };
  } catch (err) { console.warn('Escenas:', err); }
})();
