/* novedades/al-agua.js — 2026-12-31 — "¿Lo llevás a la pileta?" en las fichas que dicen su código IP.
   Idea tomada de JBL (jbl.com: sus parlantes se presentan por lo que aguantan —IP67, IP68— y su ayuda dice
   que la prueba es con agua dulce, que después del mar o la pile hay que enjuagarlos y secar las tapitas,
   y que el puerto tiene que estar seco para cargar). El código sale solo de la ficha o del nombre; explica
   los dos números con la norma IP (IEC 60529) y prueba 6 situaciones en una escena animada que corre solo
   mientras se ve (con movimiento reducido queda quieta). No es una prueba del modelo. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    // ---------- El código de la ficha ----------
    const RE = /\bIP([0-6X])([0-9])(K?)\b/i;
    function codigo(p) {
      if (!p) return null;
      const specs = p.especificaciones || {};
      const textos = Object.keys(specs).map((k) => String(specs[k] == null ? '' : specs[k])).concat([String(p.nombre || '')]);
      for (const t of textos) {
        const m = t.match(RE);
        if (!m) continue;
        const polvo = m[1].toUpperCase();
        return { polvo, agua: Number(m[2]), texto: 'IP' + polvo + m[2] + (m[3] ? 'K' : ''), segunCaja: /según la caja/i.test(t) };
      }
      return null;
    }

    // Corto, para el frente del código
    const POLVO = { X: 'No se probó', 0: 'Sin protección', 1: 'Solo cosas grandes', 2: 'Hasta los dedos', 3: 'Hasta herramientas', 4: 'Hasta alambres finos', 5: 'Protegido', 6: 'No le entra' };
    const AGUA_CORTO = {
      0: 'Sin protección', 1: 'Gotas', 2: 'Gotas', 3: 'Lluvia', 4: 'Salpicaduras', 5: 'Chorros', 6: 'Chorros fuertes',
      7: 'Bajo el agua, hasta 1 m', 8: 'Bajo el agua, más de 1 m', 9: 'Chorros a presión'
    };
    // Para las frases
    const AGUA = {
      0: 'Sin protección contra el agua', 1: 'Gotas que caen derecho', 2: 'Gotas que caen un poco inclinadas', 3: 'Lluvia y rocío',
      4: 'Salpicaduras de cualquier lado', 5: 'Chorros de agua', 6: 'Chorros fuertes de agua', 7: 'Bajo el agua hasta 1 m, 30 min',
      8: 'Bajo el agua más de 1 m', 9: 'Chorros a presión y calientes'
    };

    // ---------- Las 6 situaciones ----------
    const ICONOS = {
      lluvia: '<path d="M7 14a4 4 0 0 1 .5-8 5.5 5.5 0 0 1 10.3 1.6A3.3 3.3 0 0 1 17.5 14z"/><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5"/>',
      salpicaduras: '<path d="M3 17c2 1.6 4 1.6 6 0s4-1.6 6 0 4 1.6 6 0"/><path d="M12 13c-1.6-2-1.6-4 0-7 1.6 3 1.6 5 0 7z"/><path d="M6.5 11.5l-1.5-2M17.5 11.5l1.5-2"/>',
      manguera: '<path d="M3 9h5l2 2v2l-2 2H3z"/><path d="M12 10.5c3 0 5.5.5 8-.5M12 13.5c3 0 6 .8 8.5 2.5M12 12h8"/>',
      sumergido: '<path d="M3 8c2 1.4 4 1.4 6 0s4-1.4 6 0 4 1.4 6 0"/><rect x="8.5" y="12" width="7" height="8" rx="2"/><circle cx="17.5" cy="15" r="1"/><circle cx="6" cy="17" r=".9"/>',
      arena: '<path d="M2 19c3-3.5 6-3.5 9-1.5s6 2 11-1.5"/><path d="M3 9h7M6 12.5h9M4 6h4M14 9h6"/>',
      mar: '<circle cx="17" cy="6.5" r="2.6"/><path d="M2 14c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.4 5-.7"/><path d="M2 18.5c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.4 5-.7"/>'
    };
    const SITUACIONES = [
      { id: 'lluvia', nombre: 'Lluvia' },
      { id: 'salpicaduras', nombre: 'Salpicaduras' },
      { id: 'manguera', nombre: 'Un chorro' },
      { id: 'sumergido', nombre: 'Se cae al agua' },
      { id: 'arena', nombre: 'Arena' },
      { id: 'mar', nombre: 'Mar o cloro' }
    ];
    const SELLO = { si: 'Aguanta', ojo: 'Con cuidado', no: 'No' };

    function veredicto(id, c) {
      const a = c.agua, d = c.polvo, cod = c.texto;
      if (id === 'lluvia') {
        if (a >= 7 && a <= 8) return { e: 'si', t: 'Aguanta la lluvia', x: `Si aguanta estar bajo el agua, una lluvia de verano no lo complica. Igual, secalo antes de guardarlo.` };
        if (a >= 4) return { e: 'si', t: 'Aguanta la lluvia', x: `El ${a} de ${cod} quiere decir ${AGUA[a].toLowerCase()}: una lluvia no lo complica.` };
        if (a === 3) return { e: 'ojo', t: 'Lluvia suave, sí', x: 'El 3 cubre lluvia que cae en ángulo, no el agua que le pega de todos lados con viento: si se larga fuerte, guardalo.' };
        return { e: 'no', t: 'Guardalo si llueve', x: a ? 'Aguanta unas gotas que caen derecho, no una lluvia.' : 'No tiene protección contra el agua.' };
      }
      if (id === 'salpicaduras') {
        if (a >= 7 && a <= 8) return { e: 'si', t: 'Aguanta las salpicaduras', x: 'Está probado bajo el agua, así que las salpicaduras de la pile no son un problema.' };
        if (a === 4) return { e: 'si', t: 'Aguanta las salpicaduras', x: 'El 4 es justamente eso: salpicaduras de cualquier lado. En el borde de la pile está bien, mientras no se caiga al agua.' };
        if (a >= 5) return { e: 'si', t: 'Aguanta las salpicaduras', x: `Aguanta salpicaduras y hasta ${a === 5 ? 'chorros' : 'chorros fuertes'} de agua: en el borde de la pile está tranquilo. Eso sí, no es para meterlo al agua.` };
        return { e: 'no', t: 'Mejor lejos del borde', x: `Con ${cod} no está probado contra salpicaduras: dejalo lejos de la pile.` };
      }
      if (id === 'manguera') {
        if (a === 5) return { e: 'si', t: 'Aguanta un chorro', x: 'El 5 es un chorro de agua desde cualquier lado, como el de una manguera común. No es para una hidrolavadora.' };
        if (a === 6) return { e: 'si', t: 'Aguanta chorros fuertes', x: 'El 6 es un chorro fuerte desde cualquier lado. No es para una hidrolavadora.' };
        if (a === 9) return { e: 'si', t: 'Aguanta chorros a presión', x: 'El 9 es lo más alto de la norma: chorros a presión y con agua caliente.' };
        if (a >= 7) return { e: 'ojo', t: 'No está probado con chorros', x: `Lo probaron bajo el agua, no con chorros: según la norma, el ${a} no incluye al 5 y al 6. Para enjuagarlo, alcanza con agua suave de la canilla.` };
        return { e: 'no', t: 'No le tires agua', x: a === 4 ? 'Aguanta salpicaduras, no un chorro de agua.' : `Con ${cod} no está probado con chorros de agua.` };
      }
      if (id === 'sumergido') {
        if (a === 7) return { e: 'si', t: 'Aguanta un rato bajo el agua', x: 'El 7 es hasta 1 m de profundidad y hasta 30 minutos, en agua dulce. Sacalo y secalo: no es para usarlo debajo del agua.' };
        if (a === 8) return { e: 'si', t: 'Aguanta bajo el agua', x: 'El 8 es más de 1 m: la profundidad y el tiempo los fija cada fabricante y no figuran en la ficha. Sacalo enseguida igual y secalo.' };
        return { e: 'no', t: 'No es para meterlo al agua', x: `Con ${cod} aguanta ${AGUA[a].toLowerCase()}, pero no quedar bajo el agua. Si se cae, sacalo enseguida, apagalo y no lo cargues hasta que esté bien seco.` };
      }
      if (id === 'arena') {
        if (d === '6') return { e: 'si', t: 'La arena no le entra', x: 'El 6 de adelante es hermético al polvo: la arena fina no le entra. Sacudilo antes de guardarlo.' };
        if (d === '5') return { e: 'ojo', t: 'Aguanta, con cuidado', x: 'El 5 de adelante es protegido contra el polvo: puede entrar un poco, pero no tanto como para que deje de andar. Sacudilo y no lo entierres.' };
        if (d === 'X') return { e: 'ojo', t: 'No lo dice', x: 'La X de adelante quiere decir que no se probó contra el polvo: no significa que no aguante, solo que no se midió. Ponelo sobre una lona o una reposera, no en la arena.' };
        return { e: 'ojo', t: 'Cuidalo de la arena', x: `El ${d} de adelante protege de objetos más grandes, no de la arena fina. Ponelo sobre una lona o una reposera.` };
      }
      // mar o cloro
      if (a <= 3) return { e: 'no', t: 'Mejor lejos del agua', x: `Con ${cod} no está probado ni contra salpicaduras: en la playa y en la pile, dejalo lejos del agua.` };
      return {
        e: 'ojo', t: 'Enjuagalo después',
        x: 'Las pruebas de la norma se hacen con agua dulce. Con el tiempo, la sal y el cloro pueden dañar los sellos y la terminación si no se limpian: llevalo tranquilo, pero cuando vuelvas limpialo como te contamos abajo.'
      };
    }

    // ---------- La escena animada (canvas arriba de la foto) ----------
    function escena(caja) {
      const marco = caja.querySelector('.nv-ag-escena');
      const lienzo = caja.querySelector('.nv-ag-lienzo');
      const ctx = lienzo.getContext && lienzo.getContext('2d');
      if (!ctx) return { poner() {}, parar() {} };
      let W = 0, H = 0, dpr = 1, tipo = 'lluvia', parts = [], extra = [], t0 = 0, raf = 0, visible = false, nivel = 0;
      const azar = (a, b) => a + Math.random() * (b - a);

      function medir() {
        const r = marco.getBoundingClientRect();
        dpr = Math.min(2, window.devicePixelRatio || 1);
        W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
        lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      const piso = () => H * 0.86;
      // Zona de la foto (centrada): ancho y alto aproximados
      const caja0 = () => ({ x: W * 0.5, y: H * 0.5, w: Math.min(W, H) * 0.62, h: H * 0.62 });

      function nuevo(i) {
        const f = caja0();
        if (tipo === 'lluvia') return { x: azar(-20, W + 40), y: azar(-H, H), v: azar(5.5, 8), l: azar(9, 15) };
        if (tipo === 'salpicaduras') {
          const izq = Math.random() < 0.5;
          return { x: izq ? azar(W * 0.04, W * 0.26) : azar(W * 0.74, W * 0.96), y: piso(), vx: (izq ? 1 : -1) * azar(0.9, 2.3), vy: -azar(3.2, 5.4), r: azar(1.6, 3.2), d: azar(0, 60) | 0 };
        }
        if (tipo === 'manguera') return { x: W * 0.09, y: H * 0.42, vx: azar(4.2, 5.4), vy: azar(-1.4, -0.6), r: azar(1.6, 2.8), d: (i % 40) * 1.2, s: 0 };
        if (tipo === 'sumergido') return { x: f.x + azar(-f.w * 0.3, f.w * 0.3), y: f.y + azar(0, f.h * 0.4), r: azar(1.5, 4.5), v: azar(0.5, 1.2), f: azar(0, 6.28) };
        if (tipo === 'arena') return { x: azar(-W, W), y: azar(H * 0.45, H * 0.97), vx: azar(1.6, 3.6), f: azar(0, 6.28), r: azar(0.8, 1.9), c: ['#C9A24F', '#E3C27A', '#B4863A'][i % 3] };
        return { x: azar(0, W), y: azar(H * 0.08, H * 0.6), f: azar(0, 6.28), v: azar(0.02, 0.05) }; // mar: brillitos de sal
      }
      function armar() {
        const n = { lluvia: 70, salpicaduras: 34, manguera: 48, sumergido: 22, arena: 110, mar: 12 }[tipo] || 40;
        parts = Array.from({ length: n }, (_, i) => nuevo(i));
        extra = [];
        nivel = 0;
        t0 = performance.now();
      }

      function olas(y, amp, largo, fase, color, hasta) {
        ctx.beginPath();
        ctx.moveTo(0, hasta);
        for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y + Math.sin(x / largo + fase) * amp);
        ctx.lineTo(W, hasta);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }

      function paso(t) {
        const s = (t - t0) / 1000;
        ctx.clearRect(0, 0, W, H);
        const f = caja0();
        if (tipo === 'lluvia') {
          ctx.strokeStyle = 'rgba(59, 18, 217, .55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath();
          parts.forEach((p) => {
            p.y += p.v; p.x -= p.v * 0.28;
            if (p.y > piso()) { extra.push({ x: p.x, y: piso() + azar(-3, 6), r: 1, a: 1 }); p.y = azar(-40, -5); p.x = azar(0, W + 40); }
            ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.l * 0.28, p.y - p.l);
          });
          ctx.stroke();
          ctx.lineWidth = 1.2;
          extra = extra.filter((e) => (e.r += 0.9, e.a -= 0.06) > 0);
          extra.forEach((e) => { ctx.strokeStyle = `rgba(59, 18, 217, ${e.a * 0.5})`; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * 1.8, e.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); });
        } else if (tipo === 'salpicaduras') {
          olas(piso(), 3, 22, s * 2.2, 'rgba(59, 18, 217, .22)', H);
          olas(piso() + 6, 2.4, 16, -s * 2.8, 'rgba(59, 18, 217, .3)', H);
          ctx.fillStyle = 'rgba(59, 18, 217, .7)';
          parts.forEach((p, i) => {
            if (p.d > 0) { p.d--; return; }
            p.vy += 0.16; p.x += p.vx; p.y += p.vy;
            if (p.y > piso() + 2) parts[i] = Object.assign(nuevo(i), { d: azar(0, 30) | 0 });
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          });
        } else if (tipo === 'manguera') {
          // la boquilla
          ctx.fillStyle = '#17132E';
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-6, H * 0.42 - 7, W * 0.09 + 6, 14, 5) : ctx.rect(-6, H * 0.42 - 7, W * 0.09 + 6, 14); ctx.fill();
          ctx.fillStyle = '#FFD400'; ctx.fillRect(W * 0.09 - 5, H * 0.42 - 8, 5, 16);
          const borde = f.x - f.w * 0.42;
          parts.forEach((p, i) => {
            if (p.d > 0) { p.d--; return; }
            if (!p.s) {
              p.vy += 0.05; p.x += p.vx; p.y += p.vy;
              if (p.x > borde) { p.s = 1; p.vx = -azar(0.6, 2.4); p.vy = azar(-2.4, 1.4); p.a = 1; }
            } else {
              p.vy += 0.12; p.x += p.vx; p.y += p.vy; p.a -= 0.035;
              if (p.a <= 0 || p.y > piso()) { parts[i] = nuevo(i); parts[i].d = 0; return; }
            }
            ctx.fillStyle = `rgba(59, 18, 217, ${p.s ? 0.6 * p.a : 0.75})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          });
        } else if (tipo === 'sumergido') {
          nivel = Math.min(1, nivel + 0.018);
          const ease = 1 - Math.pow(1 - nivel, 3);
          const sup = H - (H * 0.9) * ease;
          const g = ctx.createLinearGradient(0, sup, 0, H);
          g.addColorStop(0, 'rgba(91, 61, 255, .30)'); g.addColorStop(1, 'rgba(59, 18, 217, .52)');
          olas(sup, 3.2, 20, s * 2, g, H);
          ctx.strokeStyle = 'rgba(255, 255, 255, .8)'; ctx.lineWidth = 2;
          ctx.beginPath(); for (let x = 0; x <= W; x += 6) { const y = sup + Math.sin(x / 20 + s * 2) * 3.2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
          if (ease > 0.6) {
            ctx.strokeStyle = 'rgba(255, 255, 255, .85)'; ctx.lineWidth = 1.3;
            parts.forEach((p, i) => {
              p.y -= p.v; p.f += 0.08;
              if (p.y < sup + 6) parts[i] = nuevo(i);
              ctx.beginPath(); ctx.arc(p.x + Math.sin(p.f) * 2.5, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
            });
          }
        } else if (tipo === 'arena') {
          olas(H * 0.9, 5, 46, 0.6, '#E8CD8F', H);
          olas(H * 0.94, 3, 30, 2.1, '#D9B56A', H);
          parts.forEach((p) => {
            p.x += p.vx; p.f += 0.05;
            if (p.x > W + 10) p.x = azar(-60, -5);
            ctx.fillStyle = p.c;
            ctx.fillRect(p.x, p.y + Math.sin(p.f) * 3, p.r * 1.6, p.r);
          });
        } else {
          // mar: sol, olas con espuma y brillitos de sal
          ctx.fillStyle = 'rgba(255, 212, 0, .9)'; ctx.beginPath(); ctx.arc(W * 0.86, H * 0.17, Math.min(W, H) * 0.075, 0, Math.PI * 2); ctx.fill();
          olas(H * 0.85, 4, 26, s * 1.6, 'rgba(59, 18, 217, .28)', H);
          olas(H * 0.9, 3.2, 18, -s * 2.1, 'rgba(59, 18, 217, .4)', H);
          ctx.strokeStyle = 'rgba(255, 255, 255, .9)'; ctx.lineWidth = 2;
          ctx.beginPath(); for (let x = 0; x <= W; x += 6) { const y = H * 0.9 + Math.sin(x / 18 - s * 2.1) * 3.2; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
          parts.forEach((p) => {
            p.f += p.v * 6;
            const a = Math.max(0, Math.sin(p.f));
            ctx.strokeStyle = `rgba(255, 255, 255, ${a})`; ctx.lineWidth = 1.4;
            const r = 2 + a * 2.5;
            ctx.beginPath(); ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x + r, p.y); ctx.moveTo(p.x, p.y - r); ctx.lineTo(p.x, p.y + r); ctx.stroke();
          });
        }
      }

      function bucle(t) {
        raf = 0;
        if (!caja.isConnected) return;
        paso(t);
        if (visible && !document.hidden) raf = requestAnimationFrame(bucle);
      }
      function arrancar() {
        if (raf || reducir() || !visible || !caja.isConnected) return;
        raf = requestAnimationFrame(bucle);
      }
      function parar() { if (raf) cancelAnimationFrame(raf); raf = 0; }
      function quieto() {
        let t = t0;
        for (let i = 0; i < 90; i++) { t += 16; paso(t); }
      }
      function poner(nuevoTipo) {
        tipo = nuevoTipo;
        marco.dataset.e = tipo;
        medir(); armar();
        if (reducir()) { nivel = 1; quieto(); } else { parar(); paso(performance.now()); arrancar(); }
      }

      try {
        if (window.IntersectionObserver) {
          new IntersectionObserver((es) => { visible = es.some((x) => x.isIntersecting); visible ? arrancar() : parar(); }, { threshold: 0.15 }).observe(marco);
        } else visible = true;
        if (window.ResizeObserver) {
          new ResizeObserver(() => {
            const r = marco.getBoundingClientRect();
            if (Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < 2) return; // mismo tamaño: no borrar el dibujo
            medir(); armar();
            if (reducir()) { nivel = 1; quieto(); } else paso(performance.now());
          }).observe(marco);
        }
        const alCambiar = () => { if (!caja.isConnected) { document.removeEventListener('visibilitychange', alCambiar); return; } document.hidden ? parar() : arrancar(); };
        document.addEventListener('visibilitychange', alCambiar);
      } catch (e) { visible = true; }
      return { poner, parar };
    }

    // ---------- Armado ----------
    const icono = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONOS[id]}</svg>`;
    const MARCA = {
      si: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
      ojo: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 6v7.5"/><path d="M12 18h.01"/></svg>',
      no: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6.5 6.5 11 11m0-11-11 11"/></svg>'
    };

    function html(p, c) {
      const portatil = ['parlantes', 'auriculares', 'varios', 'gaming', 'celulares', 'relojes'].indexOf(p.categoria) !== -1;
      const v = SITUACIONES.map((s) => veredicto(s.id, c));
      const foto = window.Art ? window.Art.producto(p).replace(/alt="[^"]*"/, 'alt=""').replace(/loading="lazy"/, 'loading="lazy" decoding="async"') : '';
      const wa = S.whatsapp(`Hola ${S.config.tienda.nombre}! Sobre ${p.nombre} (${c.texto}): `);
      const enjuagar = c.agua >= 5 ? 'enjuagalo con agua de la canilla' : 'pasale un trapo húmedo con agua dulce';
      return `
        <header class="nv-ag-cab">
          <p class="nv-ag-chip">${icono('mar')}Verano</p>
          <h2 id="nv-ag-t">${portatil ? '¿Lo llevás a la pileta?' : '¿Aguanta el agua?'}</h2>
          <p>Según ${c.segunCaja ? 'la caja' : 'la ficha'} tiene protección <b>${esc(c.texto)}</b>. Tocá cada situación y fijate qué aguanta.</p>
        </header>
        <div class="nv-ag-codigo" role="group" aria-label="Qué quiere decir ${esc(c.texto)}">
          <span class="nv-ag-ip" aria-hidden="true">IP</span>
          <div class="nv-ag-dig"><b aria-hidden="true">${esc(c.polvo)}</b><span><small>Polvo</small>${esc(POLVO[c.polvo] || '')}</span></div>
          <div class="nv-ag-dig"><b aria-hidden="true">${c.agua}</b><span><small>Agua</small>${esc(AGUA_CORTO[c.agua] || '')}</span></div>
        </div>
        <div class="nv-ag-cuerpo">
          <div class="nv-ag-tabs" role="tablist" aria-label="Situaciones de verano">
            ${SITUACIONES.map((s, i) => `<button type="button" role="tab" class="nv-ag-tab" id="nv-ag-tab-${s.id}" data-i="${i}" data-e="${v[i].e}" aria-controls="nv-ag-panel" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">
              ${icono(s.id)}<span>${esc(s.nombre)}</span><i class="nv-ag-mini" aria-hidden="true">${MARCA[v[i].e]}</i><span class="visualmente-oculto">: ${SELLO[v[i].e].toLowerCase()}</span></button>`).join('')}
          </div>
          <div class="nv-ag-panel" id="nv-ag-panel" role="tabpanel" aria-labelledby="nv-ag-tab-lluvia" tabindex="0">
            <div class="nv-ag-escena" data-e="lluvia">
              <div class="nv-ag-foto">${foto}</div>
              <canvas class="nv-ag-lienzo" aria-hidden="true"></canvas>
              <p class="nv-ag-sello" aria-hidden="true"><i></i><span></span></p>
            </div>
            <div class="nv-ag-texto" aria-live="polite"><h3></h3><p></p></div>
          </div>
        </div>
        <div class="nv-ag-cuidados">
          <h3>Para que te dure</h3>
          <ul>
            <li>Si tiene tapitas en las entradas, que estén bien cerradas antes de que se moje.</li>
            <li>Después del mar o la pile, ${enjuagar} y secalo bien, también las tapitas.</li>
            <li>Antes de enchufarlo para cargar, secá bien el puerto de carga.</li>
          </ul>
        </div>
        <p class="nv-ag-nota">El código sale de ${c.segunCaja ? 'la ficha (según la caja)' : 'la ficha'}; lo demás es lo que dice la norma IP (IEC 60529), que se prueba con agua dulce y con el equipo nuevo y cerrado. Con los golpes y el uso los sellos se gastan, y no es para nadar con él.${wa ? ` <a href="${esc(wa)}" target="_blank" rel="noopener">¿Dudas con este modelo? Preguntanos por WhatsApp</a>.` : ''}</p>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      const c = codigo(p);
      if (!c || vista.querySelector('.nv-ag')) return;
      const det = vista.querySelector('.ficha-detalles');
      const ref = vista.querySelector('.nv-du') || det || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const caja = document.createElement('section');
      caja.className = 'nv-ag';
      caja.setAttribute('aria-labelledby', 'nv-ag-t');
      caja.innerHTML = html(p, c);
      ref.insertAdjacentElement('afterend', caja);
      iniciar(caja, c);
    }

    function iniciar(caja, c) {
      const tabs = [...caja.querySelectorAll('.nv-ag-tab')];
      const panel = caja.querySelector('.nv-ag-panel');
      const sello = caja.querySelector('.nv-ag-sello');
      const h3 = caja.querySelector('.nv-ag-texto h3');
      const txt = caja.querySelector('.nv-ag-texto p');
      const anim = escena(caja);
      // Si la foto no está recortada (tiene fondo), va como una tarjetita apoyada en la escena
      const img = caja.querySelector('.nv-ag-foto img');
      const probar = () => {
        try {
          const cv = document.createElement('canvas');
          cv.width = cv.height = 16;
          const cx = cv.getContext('2d', { willReadFrequently: true });
          cx.drawImage(img, 0, 0, 16, 16);
          const datos = cx.getImageData(0, 0, 16, 16).data;
          const px = [[0, 0], [15, 0], [0, 15], [15, 15]].map(([x, y]) => datos[(y * 16 + x) * 4 + 3]);
          if (px.every((a) => a > 240)) caja.querySelector('.nv-ag-foto').classList.add('nv-ag-tarjeta');
        } catch (e) { /* nada */ }
      };
      if (img) { if (img.complete && img.naturalWidth) probar(); else img.addEventListener('load', probar, { once: true }); }
      function elegir(i, enfocar) {
        const s = SITUACIONES[i];
        const v = veredicto(s.id, c);
        tabs.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; });
        if (enfocar) tabs[i].focus();
        panel.setAttribute('aria-labelledby', 'nv-ag-tab-' + s.id);
        panel.dataset.e = v.e;
        sello.className = 'nv-ag-sello nv-ag-' + v.e;
        sello.querySelector('i').innerHTML = MARCA[v.e];
        sello.querySelector('span').textContent = SELLO[v.e];
        h3.textContent = v.t;
        txt.textContent = v.x;
        try { anim.poner(s.id); } catch (e) { /* la escena es un extra */ }
      }
      caja.querySelector('.nv-ag-tabs').addEventListener('click', (e) => {
        const b = e.target.closest('.nv-ag-tab');
        if (b) elegir(Number(b.dataset.i), false);
      });
      caja.querySelector('.nv-ag-tabs').addEventListener('keydown', (e) => {
        const i = tabs.indexOf(document.activeElement);
        if (i === -1) return;
        let j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + tabs.length - 1) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j == null) return;
        e.preventDefault();
        elegir(j, true);
      });
      elegir(0, false);
    }

    N.modulos['al-agua'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Al agua:', err); }
      },
      codigo
    };
  } catch (err) { console.warn('Al agua:', err); }
})();
