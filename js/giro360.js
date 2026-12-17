/* Vista 360 de los productos: gira con el dedo usando los cuadros sacados del video
   (scripts/video-360.py los guarda en uploads/360/<id>/00.webp… y chico/00.webp…).
   - En la ficha: se arrastra, tiene inercia, flechas del teclado y una vuelta de presentación.
   - En las tarjetas del catálogo: cuando la tarjeta aparece en pantalla, da una vuelta sola. */
(function () {
  const { esc } = window.U;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const valido = (p) => !!(p && p.giro360 && p.giro360.carpeta && p.giro360.cuadros > 1);
  const ruta = (g, k, chico) => `${g.carpeta}/${chico ? 'chico/' : ''}${String(k).padStart(2, '0')}.webp`;
  const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9.5 13.6 12 16l-2.5 2.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const MANO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 9l3-3M5 9l3 3M19 15H5m14 0-3-3m3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const suave = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  // Imágenes compartidas entre la ficha y las tarjetas, así no se bajan dos veces
  const cache = new Map();
  function cargar(src) {
    if (cache.has(src)) return cache.get(src);
    const img = new Image();
    img.decoding = 'async';
    const pr = new Promise((ok) => {
      img.onload = () => (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => ok(img));
      img.onerror = () => ok(null);
    });
    img.src = src;
    const r = { img, pr, listo: false };
    pr.then((x) => { r.listo = !!x; });
    cache.set(src, r);
    return r;
  }
  // Primero el cuadro 0, después los vecinos (así se puede girar enseguida para los dos lados)
  function orden(n) {
    const o = [0];
    for (let k = 1; o.length < n; k++) { o.push(k); if (o.length < n) o.push(n - k); }
    return o;
  }

  function dibujar(lienzo, img, encuadre) {
    const ctx = lienzo.getContext('2d');
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    if (!img) return;
    const r = encuadre(lienzo.width, lienzo.height, img.naturalWidth, img.naturalHeight);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, r.x, r.y, r.w, r.h);
  }
  function medir(lienzo) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(lienzo.clientWidth * dpr), h = Math.round(lienzo.clientHeight * dpr);
    if (w && h && (lienzo.width !== w || lienzo.height !== h)) { lienzo.width = w; lienzo.height = h; return true; }
    return false;
  }

  // Mismo lugar que las fotos de la tienda: cuadrada, con 6% de aire y apoyada abajo
  function enFoto(cw, ch, iw, ih) {
    const S = Math.min(cw, ch), ox = (cw - S) / 2, oy = (ch - S) / 2, e = (S * 0.88) / Math.max(iw, ih);
    return { w: iw * e, h: ih * e, x: ox + (S - iw * e) / 2, y: oy + S - S * 0.048 - ih * e };
  }

  /* ---------- Ficha del producto ---------- */
  function html(p) {
    return `<div class="giro360" data-giro360 tabindex="0" role="slider" aria-label="${esc(p.nombre)} en 360 grados. Deslizá con el dedo o usá las flechas para girarlo." aria-valuemin="0" aria-valuemax="359" aria-valuenow="0" aria-valuetext="De frente">
        <img class="foto grande giro360-primera" src="${esc(ruta(p.giro360, 0))}" alt="" draggable="false">
        <canvas class="giro360-lienzo" aria-hidden="true"></canvas>
        <span class="giro360-pista" aria-hidden="true">${MANO}Deslizá para girarlo</span>
        <span class="giro360-carga" aria-hidden="true"><i></i></span>
      </div>`;
  }

  function iniciar(el, p) {
    if (!el || !valido(p)) return;
    const g = p.giro360, N = g.cuadros, sentido = g.sentido === -1 ? -1 : 1;
    const lienzo = el.querySelector('canvas'), barra = el.querySelector('.giro360-carga i');
    const cuadros = Array.from({ length: N }, (_, k) => cargar(ruta(g, k)));
    let pos = 0, vel = 0, arrastre = null, intro = null, raf = 0, cargados = 0, usado = false, ultimo = -1;
    const encuadre = enFoto;

    function indice() { return ((Math.round(pos) % N) + N) % N; }
    function cercano(i) {
      for (let d = 0; d < N; d++) {
        for (const k of [i + d, i - d]) { const c = cuadros[((k % N) + N) % N]; if (c.listo) return c.img; }
      }
      return null;
    }
    function pintar(forzar) {
      const i = indice();
      if (!forzar && i === ultimo) return;
      ultimo = i;
      dibujar(lienzo, cercano(i), encuadre);
      const grados = Math.round((i / N) * 360) % 360;
      el.setAttribute('aria-valuenow', String(grados));
      el.setAttribute('aria-valuetext', grados === 0 ? 'De frente' : `Girado ${grados} grados`);
    }
    function paso(t) {
      raf = 0;
      if (!el.isConnected) return;
      let sigue = false;
      if (intro) {
        const u = Math.min(1, (t - intro.t0) / intro.dur);
        pos = intro.desde + suave(u) * N * intro.signo;
        if (u < 1) sigue = true; else { intro = null; pos = Math.round(pos) % N; }
      } else if (!arrastre && Math.abs(vel) > 0.02) {
        pos += vel; vel *= 0.93; sigue = true;
      }
      pintar();
      if (sigue) raf = requestAnimationFrame(paso);
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(paso); };
    function marcarUsado() { if (!usado) { usado = true; el.classList.add('usado'); } intro = null; }

    // Carga
    orden(N).forEach((k) => cuadros[k].pr.then((img) => {
      cargados++;
      if (barra) barra.style.transform = `scaleX(${cargados / N})`;
      if (k === 0 && img) { medir(lienzo); pintar(true); el.classList.add('listo'); }
      if (cargados === N) { el.classList.add('cargado'); pintar(true); presentar(); }
    }));
    function presentar() {
      if (reducir || usado || !el.isConnected) return;
      const io = new IntersectionObserver((es) => {
        if (!es[0].isIntersecting) return;
        io.disconnect();
        setTimeout(() => { if (!usado && el.isConnected) { intro = { t0: performance.now(), dur: 2600, desde: pos, signo: -sentido }; pedir(); } }, 350);
      }, { threshold: 0.6 });
      io.observe(el);
    }
    if (window.ResizeObserver) new ResizeObserver(() => { if (medir(lienzo)) pintar(true); }).observe(lienzo);

    // Dedo / mouse
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      marcarUsado(); vel = 0;
      arrastre = { x: e.clientX, t: performance.now() };
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (!arrastre) return;
      const ahora = performance.now(), dx = e.clientX - arrastre.x;
      const d = (dx / Math.max(160, el.clientWidth)) * N * sentido;
      pos += d;
      vel = (d / Math.max(8, ahora - arrastre.t)) * 16;
      arrastre.x = e.clientX; arrastre.t = ahora;
      pintar();
    });
    const soltar = () => { if (!arrastre) return; if (performance.now() - arrastre.t > 90) vel = 0; arrastre = null; vel = Math.max(-1.2, Math.min(1.2, vel)); pedir(); };
    el.addEventListener('pointerup', soltar);
    el.addEventListener('pointercancel', soltar);
    el.addEventListener('lostpointercapture', soltar);

    // Teclado
    el.addEventListener('keydown', (e) => {
      const salto = Math.max(1, Math.round(N / 36)) * (e.shiftKey ? 3 : 1);
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') pos += salto * sentido;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') pos -= salto * sentido;
      else if (e.key === 'Home') pos = 0;
      else return;
      e.preventDefault(); marcarUsado(); vel = 0; pintar();
    });
  }

  /* ---------- Tarjetas del catálogo: una vuelta sola al aparecer ---------- */
  function datosTarjeta(p) {
    if (!valido(p)) return '';
    const g = p.giro360;
    return ` data-giro-carpeta="${esc(g.carpeta)}" data-giro-cuadros="${g.cuadros}" data-giro-sentido="${g.sentido === -1 ? -1 : 1}"`;
  }
  function marcaTarjeta(p) { return valido(p) ? `<span class="giro360-mini" aria-hidden="true">${ICONO}360°</span>` : ''; }

  let ioTarjetas = null;
  function tarjetas(raiz) {
    if (reducir || !raiz) return;
    if (!ioTarjetas) {
      ioTarjetas = new IntersectionObserver((es) => es.forEach((x) => {
        if (!x.isIntersecting) return;
        const el = x.target;
        const ahora = Date.now();
        if (el._giro && ahora - el._giro < 25000) return;
        el._giro = ahora;
        setTimeout(() => girarTarjeta(el), 500);
      }), { threshold: 0.75 });
    }
    raiz.querySelectorAll('.tarjeta-img[data-giro-carpeta]').forEach((el) => {
      if (el.dataset.giroVisto) return;
      el.dataset.giroVisto = '1';
      ioTarjetas.observe(el);
    });
  }
  function girarTarjeta(el) {
    if (!el.isConnected || el.classList.contains('girando')) return;
    const g = { carpeta: el.dataset.giroCarpeta, cuadros: Number(el.dataset.giroCuadros) };
    const N = g.cuadros, signo = -(Number(el.dataset.giroSentido) || 1);
    const foto = el.querySelector('.foto');
    if (!foto || !N) return;
    const cuadros = Array.from({ length: N }, (_, k) => cargar(ruta(g, k, true)));
    Promise.all(cuadros.map((c) => c.pr)).then((imgs) => {
      if (!el.isConnected || imgs.some((x) => !x)) return;
      let lienzo = el.querySelector('.giro360-tarjeta');
      if (!lienzo) { lienzo = document.createElement('canvas'); lienzo.className = 'giro360-tarjeta'; lienzo.setAttribute('aria-hidden', 'true'); foto.after(lienzo); }
      lienzo.style.left = `${foto.offsetLeft}px`; lienzo.style.top = `${foto.offsetTop}px`;
      lienzo.style.width = `${foto.offsetWidth}px`; lienzo.style.height = `${foto.offsetHeight}px`;
      medir(lienzo);
      const encuadre = enFoto;
      el.classList.add('girando');
      const t0 = performance.now(), dur = 2800;
      const cuadro = (t) => {
        if (!el.isConnected) return;
        const u = Math.min(1, (t - t0) / dur);
        const i = ((Math.round(suave(u) * N * signo) % N) + N) % N;
        dibujar(lienzo, imgs[i], encuadre);
        if (u < 1) requestAnimationFrame(cuadro); else el.classList.remove('girando');
      };
      requestAnimationFrame(cuadro);
    });
  }

  window.Giro360 = { valido, html, iniciar, datosTarjeta, marcaTarjeta, tarjetas, ruta };
})();
