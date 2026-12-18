/* Movimiento de la tienda (pedido del 17/12: "que las fotos de los catálogos se muevan"):
   - Las fotos de las tarjetas entran flotando y les cruza un brillo la primera vez que aparecen.
   - Cinta de productos en la portada que pasa sola (cambia el orden cada día).
   - La foto de la tarjeta viaja hasta la ficha cuando abrís un producto (View Transitions). */
(function () {
  const { esc, plata } = window.U;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Fotos que entran flotando ---------- */
  let io = null;
  function observar(raiz) {
    if (reducir || !raiz || !window.IntersectionObserver) return;
    if (!io) {
      io = new IntersectionObserver((es) => {
        let n = 0;
        es.forEach((x) => {
          if (!x.isIntersecting) return;
          io.unobserve(x.target);
          x.target.style.setProperty('--retraso', `${Math.min(n++, 6) * 70}ms`);
          x.target.classList.add('entra');
        });
      }, { threshold: 0.35 });
    }
    raiz.querySelectorAll('.tarjeta-img:not([data-entra]), .cinta-item:not([data-entra])').forEach((el) => {
      el.dataset.entra = '1';
      io.observe(el);
    });
  }

  /* ---------- Cinta de productos ---------- */
  function semilla() {
    const d = new Date();
    let s = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  }
  function elegir(cantidad) {
    const azar = semilla();
    const sirve = (p) => p && p.imagen && /^uploads\//.test(p.imagen) && !/-caja/.test(p.imagen) && window.Store.disponible(p) && Number(p.precio) > 0;
    const S = window.Store;
    const porCat = S.categorias.map((c) => S.productosDe(c.id).filter(sirve).map((p) => [azar(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1])).filter((l) => l.length);
    porCat.sort(() => azar() - 0.5);
    const out = [], vistos = new Set();
    for (let ronda = 0; out.length < cantidad && porCat.some((l) => l.length > ronda); ronda++) {
      porCat.forEach((l) => { const p = l[ronda]; if (p && !vistos.has(p.id) && out.length < cantidad) { vistos.add(p.id); out.push(p); } });
    }
    return out;
  }
  const corto = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trim()}…` : t);
  function item(p, copia) {
    const cat = window.Store.categoria(p.categoria);
    return `<a class="cinta-item" href="#/p/${encodeURIComponent(p.id)}" style="--cat:${esc(cat ? cat.color : '#3B12D9')}" ${copia ? 'tabindex="-1" aria-hidden="true"' : ''}>
      <span class="cinta-foto"><img src="${esc(p.imagen)}" alt="" loading="lazy" decoding="async"></span>
      <span class="cinta-nombre">${esc(corto(p.nombre, 34))}</span>
      <span class="cinta-precio">${esc(plata(p.precio))}</span>
    </a>`;
  }
  function cintaHTML() {
    const lista = elegir(16);
    if (lista.length < 6) return '';
    const vuelta = Math.round(lista.length * 4.2);
    return `<section class="cinta" aria-labelledby="titulo-cinta" style="--vuelta:${vuelta}s">
      <header class="cinta-cab">
        <div><h2 id="titulo-cinta">Una vuelta por el depósito</h2><p>Productos con stock, en un orden distinto cada día.</p></div>
        <button type="button" class="cinta-pausa" data-accion="cinta-pausa" aria-pressed="false" aria-label="Pausar la cinta">
          <svg class="i-pausa" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
          <svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>
        </button>
      </header>
      <div class="cinta-ventana"><div class="cinta-pista">${lista.map((p) => item(p, false)).join('')}${lista.map((p) => item(p, true)).join('')}</div></div>
    </section>`;
  }
  let reanudar = null;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-accion="cinta-pausa"]');
    if (!b) return;
    const cinta = b.closest('.cinta');
    const pausada = !cinta.classList.contains('pausada');
    cinta.classList.toggle('pausada', pausada);
    b.setAttribute('aria-pressed', String(pausada));
    b.setAttribute('aria-label', pausada ? 'Seguir moviendo la cinta' : 'Pausar la cinta');
  });
  // Al tocarla con el dedo se frena un rato, así se puede elegir tranquilo
  document.addEventListener('pointerdown', (e) => {
    const cinta = e.target.closest && e.target.closest('.cinta');
    if (!cinta || e.pointerType === 'mouse' || e.target.closest('.cinta-pausa')) return;
    cinta.classList.add('frenada');
    clearTimeout(reanudar);
    reanudar = setTimeout(() => cinta.classList.remove('frenada'), 4000);
  }, { passive: true });

  /* ---------- La foto viaja hasta la ficha ---------- */
  let origen = null;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#/p/"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const caja = a.closest('.tarjeta, .cinta-item');
    const foto = caja && caja.querySelector('.tarjeta-img > .foto, .tarjeta-img > .arte, .cinta-foto img');
    origen = foto ? { foto, t: performance.now(), href: a.getAttribute('href') } : null;
  }, true);

  // app.js llama a esto en vez de dibujar directo; si no hay transición, dibuja y listo
  function transicion(dibujar) {
    const o = origen; origen = null;
    const vale = o && !reducir && typeof document.startViewTransition === 'function' && o.foto.isConnected
      && performance.now() - o.t < 1500 && location.hash.startsWith('#/p/');
    if (!vale) { dibujar(); return; }
    o.foto.style.viewTransitionName = 'foto-producto';
    let destino = null;
    try {
      const t = document.startViewTransition(() => {
        dibujar();
        destino = document.querySelector('.ficha-imagen');
        if (destino) destino.style.viewTransitionName = 'foto-producto';
      });
      t.ready.catch(() => {});
      t.updateCallbackDone.catch(() => {});
      t.finished.then(() => { if (destino) destino.style.viewTransitionName = ''; }, () => { if (destino) destino.style.viewTransitionName = ''; });
    } catch (err) {
      o.foto.style.viewTransitionName = '';
      dibujar();
    }
  }

  window.Movimiento = { observar, cintaHTML, transicion };
})();
