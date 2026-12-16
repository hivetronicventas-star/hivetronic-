/* novedades/rebobinar.js — 2026-12-16 — "Rebobiná lo que viste" (idea: Teenage Engineering, la radio OB-4 que guarda lo último que sonó
   y lo rebobinás girando un disco). En la ficha, los últimos productos que miró esta persona van sobre una cinta: la corrés con el
   dedo y los carretes giran con ella. La lista es la misma de "Vistos recientemente" y vive solo en su celular.
   La cinta es un scroll común (anda con teclado y lector de pantalla); los carretes son decorativos. */
(function () {
  'use strict';
  try {
    const esc = (s) => window.U.esc(s);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    let parar = null;

    const carrete = () => `<svg class="nv-rb-carrete" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle class="nv-rb-cinta-e" cx="50" cy="50" r="40"/><g class="nv-rb-nucleo"><circle cx="50" cy="50" r="21" fill="#F4F3F8"/>${[0, 60, 120, 180, 240, 300].map((g) => `<rect x="47" y="31" width="6" height="9" rx="2" fill="#17132E" transform="rotate(${g} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="8" fill="#17132E"/><path d="M50 12v12M50 76v12" stroke="#FFD400" stroke-width="3" stroke-linecap="round" opacity=".55"/></g></svg>`;

    function montar(vista, id) {
      const S = window.Store, vistos = window.U.leer('vistos', []);
      if (!Array.isArray(vistos) || vista.querySelector('.nv-rb') || !S.producto(id)) return;
      const ps = vistos.filter((x) => x !== id).map((x) => S.producto(x)).filter(Boolean);
      const n = ps.length;
      if (n < 2) return;
      const sec = document.createElement('section');
      sec.className = 'nv-rb';
      sec.setAttribute('aria-labelledby', 'nv-rb-t');
      sec.innerHTML = `<header><h2 id="nv-rb-t">Rebobiná lo que viste</h2><p>Los últimos ${n} productos que miraste antes de este.</p></header>
        <div class="nv-rb-equipo">
          <div class="nv-rb-arriba">${carrete()}<p class="nv-rb-lcd" aria-hidden="true"><b></b><span></span></p>${carrete()}</div>
          <ul class="nv-rb-cinta" tabindex="0" aria-label="Productos que viste, del más reciente al más viejo">${ps.map((p) => `<li><a href="#/p/${encodeURIComponent(p.id)}"><span class="nv-rb-foto">${window.Art.producto(p)}</span><span class="nv-rb-nombre">${esc(p.nombre)}</span><b>${S.aConsultar(p) ? 'A consultar' : window.U.plata(p.precio)}</b></a></li>`).join('')}</ul>
          <div class="nv-rb-teclas"><button type="button" data-d="-1" aria-label="Adelantar: hacia el más reciente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6l-9 6 9 6zM21 6l-9 6 9 6z"/></svg><span>Más nuevo</span></button><button type="button" data-d="1" aria-label="Rebobinar: hacia el más viejo"><span>Más atrás</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l9 6-9 6zM12 6l9 6-9 6z"/></svg></button></div>
        </div>`;
      const ref = [...vista.children].find((x) => x.classList.contains('fila'));
      ref ? ref.before(sec) : vista.appendChild(sec);

      const cinta = sec.querySelector('.nv-rb-cinta'), lis = [...cinta.children], lcd = sec.querySelector('.nv-rb-lcd');
      const nucleos = [...sec.querySelectorAll('.nv-rb-nucleo')], rollos = [...sec.querySelectorAll('.nv-rb-cinta-e')], bs = [...sec.querySelectorAll('[data-d]')];
      let i = -1, raf = 0;
      function pintar() {
        raf = 0;
        const paso = lis.length > 1 ? lis[1].offsetLeft - lis[0].offsetLeft : 1, largo = Math.max(1, cinta.scrollWidth - cinta.clientWidth), x = cinta.scrollLeft, u = Math.max(0, Math.min(1, x / largo));
        if (!reducir()) nucleos.forEach((g) => (g.style.transform = `rotate(${(-x * .9).toFixed(1)}deg)`));
        rollos[0].setAttribute('r', (27 + 20 * u).toFixed(1)); rollos[1].setAttribute('r', (47 - 20 * u).toFixed(1));
        const k = Math.max(0, Math.min(n - 1, largo <= 1 ? 0 : u > .985 ? n - 1 : Math.round(x / paso)));
        if (k === i) return;
        const primera = i < 0; i = k;
        lis.forEach((li, j) => li.classList.toggle('aca', j === k));
        lcd.children[0].textContent = `−${String(k + 1).padStart(2, '0')}`;
        lcd.children[1].textContent = k === 0 ? 'el anterior a este' : `${k + 1} productos atrás`;
        bs[0].disabled = k === 0; bs[1].disabled = k === n - 1;
        try { if (!primera && navigator.vibrate && !reducir()) navigator.vibrate(5); } catch (e) { /* nada */ }
      }
      const pedir = () => { if (!raf) raf = requestAnimationFrame(pintar); };
      cinta.addEventListener('scroll', pedir, { passive: true });
      const ir = (k) => { const li = lis[Math.max(0, Math.min(n - 1, k))]; cinta.scrollTo({ left: li.offsetLeft - (cinta.clientWidth - li.offsetWidth) / 2, behavior: reducir() ? 'auto' : 'smooth' }); };
      bs.forEach((b) => b.addEventListener('click', () => ir(i + Number(b.dataset.d))));
      cinta.addEventListener('keydown', (e) => { if (e.target !== cinta) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); ir(i + d); } });
      window.addEventListener('resize', pedir);
      parar = () => { window.removeEventListener('resize', pedir); cancelAnimationFrame(raf); };
      pintar();
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.rebobinar = {
      vista(d) {
        try {
          if (parar) { parar(); parar = null; }
          if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]);
        } catch (err) { console.warn('Rebobinar:', err); }
      }
    };
  } catch (err) { console.warn('Rebobinar:', err); }
})();
