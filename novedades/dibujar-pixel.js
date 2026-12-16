/* novedades/dibujar-pixel.js — 2026-12-15 — "Dibujá en píxeles" (#/pixel).
   Idea tomada de Divoom (dibujar pixel art propio, animarlo y compartirlo). Todo propio y sin servidor:
   grilla de 16×16 sobre la pantalla de LEDs de la tienda, 15 colores, balde, espejo, deshacer, hasta 4 cuadros
   animados y puntos de partida. El dibujo se guarda en el celular ('hive-pixel-dibujo') y aparece en la portada;
   para compartirlo viaja entero adentro del link (#/pixel?d=…), no se sube a ningún lado. */
(function () {
  'use strict';
  try {
    const L = 16, N = L * L, MAX = 4, CLAVE = 'hive-pixel-dibujo', MS = 230;
    const COLORES = [
      ['w', '#FFFFFF', 'blanco'], ['g', '#8F8BB0', 'gris'], ['y', '#FFD400', 'amarillo'], ['o', '#FF8A00', 'naranja'], ['r', '#FF2B4E', 'rojo'], ['p', '#FF7AC0', 'rosa'], ['m', '#C04BFF', 'magenta'], ['v', '#7B5CFF', 'violeta'],
      ['b', '#2F6BFF', 'azul'], ['c', '#22D3EE', 'celeste'], ['t', '#12C48B', 'verde'], ['l', '#9BFF4A', 'lima'], ['n', '#A5642F', 'marrón'], ['k', '#FFC9A3', 'piel'], ['d', '#39346A', 'azul noche'], ['.', '', 'goma']
    ];
    const HEX = {}, NOMBRE = {};
    COLORES.forEach(([id, hex, n]) => { HEX[id] = hex; NOMBRE[id] = n === 'goma' ? 'apagado' : n; });
    const VACIO = '.'.repeat(N);
    const PARTIDAS = [['parlantes', 'Parlante'], ['auriculares', 'Auriculares'], ['gaming', 'Joystick'], ['relojes', 'Reloj'], ['cargadores', 'Cargador'], ['tv-hogar', 'Tele'], ['varios', 'Regalo'], ['iluminacion-led', 'Tira LED'], ['camaras', 'Cámara'], ['redes', 'WiFi']];

    const valido = (c) => typeof c === 'string' && c.length === N && [...c].every((x) => x in HEX);
    const leer = () => { try { const d = JSON.parse(localStorage.getItem(CLAVE)); const cs = d && Array.isArray(d.cuadros) ? d.cuadros.filter(valido).slice(0, MAX) : []; return cs.length ? cs : null; } catch (e) { return null; } };
    const guardar = (cs) => { try { if (cs.some((c) => c !== VACIO)) localStorage.setItem(CLAVE, JSON.stringify({ cuadros: cs })); else localStorage.removeItem(CLAVE); return true; } catch (e) { return false; } };

    // ---------- El dibujo adentro del link: letra del color en mayúscula + cuántas veces se repite (base 36) ----------
    const aLink = (cs) => cs.map((c) => c.replace(/(.)\1*/g, (t, x) => (x === '.' ? 'Z' : x.toUpperCase()) + (t.length > 1 ? t.length.toString(36) : ''))).join('-');
    function deLink(txt) {
      try {
        if (!txt || txt.length > 4000) return null;
        const cs = String(txt).split('-').slice(0, MAX).map((f) => {
          if (!/^([A-Z][0-9a-z]{0,2})+$/.test(f)) return null;
          let r = '';
          for (const m of f.matchAll(/([A-Z])([0-9a-z]{0,2})/g)) { r += (m[1] === 'Z' ? '.' : m[1].toLowerCase()).repeat(Math.min(N, m[2] ? parseInt(m[2], 36) : 1)); if (r.length > N) return null; }
          return valido(r) ? r : null;
        });
        return cs.length && cs.every(Boolean) ? cs : null;
      } catch (e) { return null; }
    }
    const partida = (id) => { const A = window.Novedades && window.Novedades.pixelart; return A ? [2, 5, 8, 11].map((k) => A.cuadro(id, k).map((c) => (c in HEX ? c : '.')).join('')) : null; };

    const ICO = {
      lapiz: '<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>', balde: '<path d="M4 12l7-7 7 7-7 7z"/><path d="M4 12h14"/><path d="M20 15c1 1.6 1.4 2.4 1.4 3.2a1.4 1.4 0 0 1-2.8 0c0-.8.4-1.6 1.4-3.2z"/>',
      espejo: '<path d="M12 3v18" stroke-dasharray="3 2.5"/><path d="M9 7v10H3zM15 7v10h6z"/>', deshacer: '<path d="M9 5L4 10l5 5"/><path d="M4 10h10a5 5 0 0 1 0 10h-3"/>', nuevo: '<path d="M6 3h8l4 4v14H6z"/><path d="M12 10v7M8.5 13.5h7"/>'
    };
    const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICO[n]}</g></svg>`;
    const mini = (canvas, c) => { const x = canvas.getContext('2d'), u = canvas.width / L; x.clearRect(0, 0, canvas.width, canvas.height); for (let i = 0; i < N; i++) if (c[i] !== '.') { x.fillStyle = HEX[c[i]]; x.fillRect((i % L) * u, Math.floor(i / L) * u, u - 0.5, u - 0.5); } };

    function pantalla(vista, { params }) {
      const S = window.Store, Px = window.Lab && window.Lab.pixeles, aviso = (t, o) => { try { window.U.aviso(t, o); } catch (e) { /* nada */ } };
      if (!Px) { vista.innerHTML = '<section class="sin-resultados"><h1>Esta pantalla no está disponible</h1><p><a href="#/">Volver al inicio</a></p></section>'; return; }
      document.title = `Dibujá en píxeles | ${S.config.tienda.nombre}`;
      const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mio = leer(), recibido = deLink(params && params.get('d'));
      let prestado = !!recibido; // mientras sea de otra persona no pisa el dibujo guardado
      let cuadros = recibido || mio || partida('parlantes') || [VACIO];
      let n = 0, color = 'y', tool = 'lapiz', espejo = false, anda = 0, cursor = null, historia = [];

      vista.innerHTML = `<div class="nv-dj">
        <header class="nv-dj-cab"><h1>Dibujá en píxeles</h1><p>Pintá con el dedo en una pantalla de 16 × 16 luces, animalo y mandáselo a quien quieras.</p></header>
        ${recibido ? `<div class="nv-dj-recibido"><p><strong>Te mandaron este dibujo.</strong> Cambiale lo que quieras y mandalo de vuelta.</p><div><button type="button" class="nv-dj-chico" data-a="quedar">${mio ? 'Guardarlo en lugar del mío' : 'Guardarlo en mi celular'}</button>${mio ? '<a class="nv-dj-chico" href="#/pixel">Volver al mío</a>' : ''}</div></div>` : ''}
        <div class="nv-dj-cuerpo">
          <section class="nv-dj-equipo" aria-label="Pantalla para dibujar">
            <div class="nv-dj-pantalla"><canvas tabindex="0" role="application" aria-label="Grilla de 16 por 16 luces. Con teclado: flechas para moverte, Enter para pintar, retroceso para apagar."></canvas></div>
            <p class="visualmente-oculto" aria-live="polite" data-r="voz"></p>
            <div class="nv-dj-cuadros">
              <button type="button" class="nv-dj-play" data-a="play" aria-pressed="false"><i aria-hidden="true"></i><span>Animar</span></button>
              <div class="nv-dj-tira" role="group" aria-label="Cuadros de la animación"></div>
            </div>
          </section>
          <div class="nv-dj-panel">
            <div class="nv-dj-colores" role="group" aria-label="Colores">${COLORES.map(([id, hex, nom]) => `<button type="button" data-color="${id}" aria-pressed="${id === color}" aria-label="${nom === 'goma' ? 'Goma de borrar' : 'Color ' + nom}" title="${nom}"${hex ? ` style="--c:${hex}"` : ' class="nv-dj-goma"'}></button>`).join('')}</div>
            <div class="nv-dj-tools" role="group" aria-label="Herramientas">
              <button type="button" data-tool="lapiz" aria-pressed="true">${ico('lapiz')}<span>Lápiz</span></button>
              <button type="button" data-tool="balde" aria-pressed="false">${ico('balde')}<span>Balde</span></button>
              <button type="button" data-a="espejo" aria-pressed="false">${ico('espejo')}<span>Espejo</span></button>
              <button type="button" data-a="deshacer" disabled>${ico('deshacer')}<span>Deshacer</span></button>
              <button type="button" data-a="nuevo">${ico('nuevo')}<span>Nuevo</span></button>
            </div>
            <div class="nv-dj-partidas" hidden><h2>O arrancá con uno hecho</h2><div class="nv-dj-fila" role="group" aria-label="Dibujos para empezar"></div></div>
            <div class="nv-dj-compartir">
              <button type="button" class="boton boton-compra" data-a="compartir">Mandar mi dibujo</button>
              <button type="button" class="boton nv-dj-bajar" data-a="bajar">Bajar imagen</button>
              <p>El dibujo viaja adentro del link. El tuyo queda guardado en este celular y aparece en la portada, solo para vos.</p>
            </div>
          </div>
        </div>
        <section class="nv-dj-cta"><h2>Y si querés luces de verdad</h2><p>Lámparas, cortinas LED y parlantes con luces, con retiro en Berazategui.</p><div><a class="boton nv-dj-cta-1" href="#/c/iluminacion-led">Ver luces LED</a><a class="boton nv-dj-cta-2" href="#/lab">Armar un ritmo</a></div></section>
      </div>`;

      const $ = (s) => vista.querySelector(s), canvas = $('canvas'), tira = $('.nv-dj-tira'), voz = $('[data-r="voz"]');
      const medirW = () => canvas.parentElement.clientWidth - 12;
      const crear = () => { const w = medirW(); canvas.style.width = w + 'px'; return Px.crearPantalla(canvas, { filas: L, celda: w / (L + 0.01) }); };
      let pant = crear(), anchoPrevio = medirW(), pendiente = 0;

      const pintar = () => {
        pendiente = 0;
        const c = cuadros[n];
        pant.limpiar();
        for (let i = 0; i < N; i++) if (c[i] !== '.') pant.prender(i % L, Math.floor(i / L), HEX[c[i]]);
        pant.dibujar();
        if (cursor) { const u = medirW() / (L + 0.01), x = canvas.getContext('2d'); x.lineWidth = 2.5; x.strokeStyle = '#FFFFFF'; x.strokeRect(cursor[0] * u + 1.5, cursor[1] * u + 1.5, u - 3, u - 3); }
      };
      const pedir = () => { if (!pendiente) pendiente = requestAnimationFrame(pintar); };
      const marcarCuadro = () => tira.querySelectorAll('[data-n]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.n) === n));
      const armarTira = () => {
        tira.innerHTML = cuadros.map((_, i) => `<button type="button" data-n="${i}" aria-pressed="${i === n}" aria-label="Cuadro ${i + 1} de ${cuadros.length}"><canvas width="64" height="64" aria-hidden="true"></canvas></button>`).join('') +
          (cuadros.length < MAX ? '<button type="button" class="nv-dj-mas" data-a="sumar" aria-label="Sumar un cuadro igual a este">+</button>' : '') +
          (cuadros.length > 1 ? '<button type="button" class="nv-dj-mas" data-a="quitar" aria-label="Quitar el cuadro elegido">−</button>' : '');
        tira.querySelectorAll('canvas').forEach((c, i) => mini(c, cuadros[i]));
        $('[data-a="play"]').disabled = cuadros.length < 2;
      };
      const todo = () => { armarTira(); pedir(); $('[data-a="deshacer"]').disabled = !historia.length; };
      const recordar = () => { historia.push({ cuadros: cuadros.slice(), n }); if (historia.length > 40) historia.shift(); $('[data-a="deshacer"]').disabled = false; };
      const asentar = () => { const m = tira.querySelector(`[data-n="${n}"] canvas`); if (m) mini(m, cuadros[n]); if (!prestado) guardar(cuadros); };
      const parar = () => { if (!anda) return; clearInterval(anda); anda = 0; const b = $('[data-a="play"]'); if (b) { b.setAttribute('aria-pressed', 'false'); b.querySelector('span').textContent = 'Animar'; } };
      const animar = () => {
        if (cuadros.length < 2) return;
        parar(); cursor = null;
        const b = $('[data-a="play"]'); b.setAttribute('aria-pressed', 'true'); b.querySelector('span').textContent = 'Parar';
        anda = setInterval(() => { if (!canvas.isConnected) { clearInterval(anda); anda = 0; return; } if (document.hidden) return; n = (n + 1) % cuadros.length; marcarCuadro(); pintar(); }, MS);
      };

      // ---------- Pintar ----------
      const poner = (x, y) => {
        if (x < 0 || y < 0 || x >= L || y >= L) return;
        const c = [...cuadros[n]]; c[y * L + x] = color; if (espejo) c[y * L + (L - 1 - x)] = color;
        cuadros[n] = c.join(''); pedir();
      };
      const rellenar = (x, y) => {
        const c = [...cuadros[n]];
        const desde = (x0, y0) => { const viejo = c[y0 * L + x0]; if (viejo === color) return; const cola = [[x0, y0]]; while (cola.length) { const [a, b] = cola.pop(); if (a < 0 || b < 0 || a >= L || b >= L || c[b * L + a] !== viejo) continue; c[b * L + a] = color; cola.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } };
        desde(x, y); if (espejo) desde(L - 1 - x, y);
        cuadros[n] = c.join(''); pedir();
      };
      const celda = (e) => { const r = canvas.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * L), Math.floor((e.clientY - r.top) / r.height * L)]; };
      let trazo = null;
      canvas.addEventListener('pointerdown', (e) => {
        if (trazo || (e.button != null && e.button > 0)) return;
        e.preventDefault(); parar(); marcarCuadro(); cursor = null; recordar();
        try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        const p = celda(e);
        if (tool === 'balde') { if (p[0] >= 0 && p[1] >= 0 && p[0] < L && p[1] < L) rellenar(p[0], p[1]); asentar(); return; }
        trazo = { id: e.pointerId, p }; poner(p[0], p[1]);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!trazo || e.pointerId !== trazo.id) return;
        const b = celda(e), a = trazo.p, pasos = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
        for (let i = 1; i <= pasos; i++) poner(Math.round(a[0] + (b[0] - a[0]) * i / pasos), Math.round(a[1] + (b[1] - a[1]) * i / pasos));
        trazo.p = b;
      });
      const soltar = (e) => { if (trazo && e.pointerId === trazo.id) { trazo = null; asentar(); } };
      canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);
      canvas.addEventListener('keydown', (e) => {
        const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], pinta = e.key === 'Enter' || e.key === ' ', borra = e.key === 'Backspace' || e.key === 'Delete';
        if (!m && !pinta && !borra) return;
        e.preventDefault(); parar(); marcarCuadro();
        if (!cursor) cursor = [7, 7]; else if (m) cursor = [(cursor[0] + m[0] + L) % L, (cursor[1] + m[1] + L) % L];
        if (pinta || borra) { recordar(); const antes = color; if (borra) color = '.'; if (tool === 'balde' && pinta) rellenar(cursor[0], cursor[1]); else poner(cursor[0], cursor[1]); color = antes; asentar(); }
        voz.textContent = `Columna ${cursor[0] + 1}, fila ${cursor[1] + 1}: ${NOMBRE[cuadros[n][cursor[1] * L + cursor[0]]]}`;
        pedir();
      });
      canvas.addEventListener('blur', () => { if (cursor) { cursor = null; pedir(); } });

      // ---------- Botones ----------
      const url = () => `${location.origin}${location.pathname}#/pixel?d=${aLink(cuadros)}`;
      async function compartir() {
        if (cuadros.every((c) => c === VACIO)) return aviso('Primero pintá algo.', { tipo: 'error' });
        const texto = 'Hice este dibujo en píxeles en Hivetronic. Abrilo y cambiale algo:';
        try { if (navigator.share) { await navigator.share({ title: 'Mi dibujo en píxeles', text: texto, url: url() }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        window.open(`https://wa.me/?text=${encodeURIComponent(`${texto} ${url()}`)}`, '_blank', 'noopener');
      }
      function bajar() {
        if (cuadros[n] === VACIO) return aviso('Este cuadro está vacío: primero pintá algo.', { tipo: 'error' });
        const u = 60, c = document.createElement('canvas'); c.width = c.height = u * (L + 2);
        const x = c.getContext('2d'); x.fillStyle = '#07060C'; x.fillRect(0, 0, c.width, c.height);
        for (let i = 0; i < N; i++) { const X = (i % L + 1) * u, Y = (Math.floor(i / L) + 1) * u, on = cuadros[n][i] !== '.'; x.shadowBlur = on ? 22 : 0; x.shadowColor = x.fillStyle = on ? HEX[cuadros[n][i]] : '#15131F'; x.fillRect(X + 5, Y + 5, u - 10, u - 10); }
        c.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'dibujo-hivetronic.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
      }
      const acciones = {
        play() { if (anda) { parar(); asentar(); } else animar(); },
        sumar() { if (cuadros.length >= MAX) return; parar(); recordar(); cuadros.splice(n + 1, 0, cuadros[n]); n++; todo(); asentar(); const b = tira.querySelector(`[data-n="${n}"]`); if (b) b.focus({ preventScroll: true }); },
        quitar() { if (cuadros.length < 2) return; parar(); recordar(); cuadros.splice(n, 1); n = Math.min(n, cuadros.length - 1); todo(); asentar(); const b = tira.querySelector(`[data-n="${n}"]`); if (b) b.focus({ preventScroll: true }); },
        espejo(b) { espejo = !espejo; b.setAttribute('aria-pressed', espejo); canvas.parentElement.classList.toggle('nv-dj-esp', espejo); },
        deshacer() { const h = historia.pop(); if (!h) return; parar(); cuadros = h.cuadros; n = h.n; todo(); asentar(); },
        nuevo() { parar(); recordar(); cuadros = [VACIO]; n = 0; todo(); asentar(); aviso('Hoja en blanco. Si te arrepentís, tocá Deshacer.'); },
        compartir, bajar,
        quedar() { prestado = false; if (guardar(cuadros)) { const r = $('.nv-dj-recibido'); if (r) r.remove(); aviso('Listo: quedó guardado en tu celular y aparece en la portada.'); canvas.focus({ preventScroll: true }); } else aviso('Tu navegador no deja guardar el dibujo.', { tipo: 'error' }); }
      };
      vista.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b || b.disabled) return;
        if (b.dataset.color) { color = b.dataset.color; vista.querySelectorAll('[data-color]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
        else if (b.dataset.tool) { tool = b.dataset.tool; vista.querySelectorAll('[data-tool]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }
        else if (b.dataset.n) { parar(); n = Number(b.dataset.n); marcarCuadro(); pedir(); }
        else if (b.dataset.partida) { const p = partida(b.dataset.partida); if (p) { parar(); recordar(); cuadros = p; n = 0; todo(); asentar(); if (!reducir) animar(); } }
        else if (b.dataset.a && Object.prototype.hasOwnProperty.call(acciones, b.dataset.a)) acciones[b.dataset.a](b);
      });

      const alCambiar = () => { if (!canvas.isConnected) return window.removeEventListener('resize', alCambiar); const w = medirW(); if (Math.abs(w - anchoPrevio) < 1) return; anchoPrevio = w; pant = crear(); pintar(); };
      window.addEventListener('resize', alCambiar);

      // Puntos de partida: usan los dibujos de los íconos de la portada, que pueden terminar de cargar después
      let intentos = 0;
      const ponerPartidas = () => {
        if (!canvas.isConnected) return;
        if (!(window.Novedades && window.Novedades.pixelart)) { if (intentos++ < 40) setTimeout(ponerPartidas, 100); return; }
        const fila = $('.nv-dj-fila');
        PARTIDAS.forEach(([id, nom]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.partida = id; b.innerHTML = `<canvas width="96" height="96" aria-hidden="true"></canvas><span>${nom}</span>`; mini(b.firstChild, partida(id)[0]); fila.appendChild(b); });
        $('.nv-dj-partidas').hidden = false;
        if (cuadros.length === 1 && cuadros[0] === VACIO && !historia.length && !mio) { cuadros = partida('parlantes'); todo(); if (!reducir) animar(); }
      };

      todo(); pintar(); ponerPartidas();
      if (!reducir && cuadros.length > 1) animar();
      const h1 = $('h1'); if (document.activeElement === document.body) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['dibujar-pixel'] = { pantalla };
  } catch (err) { console.warn('Dibujar en píxeles:', err); }
})();
