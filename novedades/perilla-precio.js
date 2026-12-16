/* novedades/perilla-precio.js — 2026-12-16 — Perilla de presupuesto en los listados (idea: Teenage Engineering, equipos que se manejan
   girando una perilla con topes, y la del OB-4 que se mueve sola con un motor).
   Una barra arriba de los productos abre un equipo chico: girás la perilla con el dedo y en cada clic cambia el tope de precio,
   cuántos productos entran y cuál es el más cercano a tu tope. Todo sale de window.Store. Recién al tocar "Ver" se filtra la
   lista, con el mismo filtro de precio que ya tiene la tienda (?max=). */
(function () {
  'use strict';
  try {
    const esc = (s) => window.U.esc(s), plata = (n) => window.U.plata(n);
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const GIRO = 270, MAX_PASOS = 26;
    let volver = null, parar = null;
    let sonido = true;
    try { sonido = window.U.leer('nv-perilla-sonido', true) !== false; } catch (e) { /* nada */ }

    function clic(u) {
      try { if (navigator.vibrate && !reducir()) navigator.vibrate(5); } catch (e) { /* nada */ }
      if (!sonido) return;
      try {
        const ac = window.Lab && window.Lab.audio();
        if (!ac) return;
        const t = ac.currentTime + .002, o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(1500 + u * 900, t); o.frequency.exponentialRampToValueAtTime(320, t + .014);
        g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0005, t + .022);
        o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .03);
      } catch (e) { /* sin sonido, igual anda */ }
    }

    // ---------- Datos ----------
    function productosDe(partes, params) {
      const S = window.Store, B = window.Search; let base;
      if (partes[0] === 'c') { base = S.productosDe(partes[1]); const sub = params.get('sub'); if (sub && base.some((p) => p.subcategoria === sub)) base = base.filter((p) => p.subcategoria === sub); }
      else if (partes[0] === 'buscar') base = B.buscar(params.get('q') || '');
      else if (partes[0] === 'ofertas') base = S.productos.filter((p) => S.enOferta(p));
      else base = S.productos.slice();
      const conj = (k) => new Set((params.get(k) || '').split(',').filter(Boolean));
      return B.filtrar(base, { rapidos: conj('f'), marcas: conj('marca'), min: Number(params.get('min')) || 0, max: 0, orden: 'relevancia' });
    }
    // Topes redondos y, en lo posible, que cada clic sume al menos un producto. El último es "sin tope".
    function topes(precios, actual) {
      const redondo = (n) => { const u = n <= 20000 ? 1000 : n <= 100000 ? 5000 : n <= 300000 ? 10000 : 50000; return Math.ceil(n / u) * u; };
      const t = [...new Set(precios.map(redondo))].sort((a, b) => a - b);
      const hasta = (x) => precios.filter((p) => p <= x).length;
      while (t.length > MAX_PASOS) {
        let mejor = 1, menos = Infinity;
        for (let i = 1; i < t.length - 1; i++) { const n = hasta(t[i + 1]) - hasta(t[i - 1]); if (n < menos) { menos = n; mejor = i; } }
        t.splice(mejor, 1);
      }
      const tope = precios[precios.length - 1];
      const out = t.filter((x) => x < tope);
      if (actual > 0 && actual < tope && out.indexOf(actual) < 0) { out.push(actual); out.sort((a, b) => a - b); }
      return out.concat([0]); // 0 = sin tope
    }

    // ---------- Dibujo ----------
    const aro = (n) => Array.from({ length: n }, (_, i) => {
      const g = (-GIRO / 2 + GIRO * i / (n - 1)) * Math.PI / 180, x = 80 + Math.sin(g) * 73, y = 80 - Math.cos(g) * 73;
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2"/>`;
    }).join('');

    function montar(d) {
      const { vista, partes, params, ruta } = d, S = window.Store;
      const barra = vista.querySelector('.catalogo-principal > .barra-herramientas');
      if (!barra || vista.querySelector('.nv-pe')) return;
      const todos = productosDe(partes, params), con = todos.filter((p) => Number(p.precio) > 0).sort((a, b) => a.precio - b.precio);
      const urlMax = Number(params.get('max')) || 0, T = con.length ? topes(con.map((p) => p.precio), urlMax) : [];
      if (con.length < 8 || T.length < 5) return;
      const N = T.length, FIN = N - 1, sinPrecio = todos.length - con.length;
      const cuantos = T.map((t) => t ? con.filter((p) => p.precio <= t).length : todos.length);
      let i = urlMax ? T.indexOf(urlMax) : FIN; if (i < 0) i = FIN;
      const grados = (k) => -GIRO / 2 + GIRO * k / FIN;
      const texto = (k) => T[k] ? `Hasta ${plata(T[k])}` : 'Sin tope';
      const plural = (n) => `${n} ${n === 1 ? 'producto' : 'productos'}`;

      const sec = document.createElement('section');
      sec.className = 'nv-pe';
      sec.setAttribute('aria-label', 'Perilla de presupuesto');
      sec.innerHTML = `<div class="nv-pe-barra">
          <button type="button" class="nv-pe-abrir" aria-expanded="false" aria-controls="nv-pe-equipo">
            <span class="nv-pe-mini" aria-hidden="true"><i style="transform:rotate(${grados(i)}deg)"></i></span>
            <span class="nv-pe-titulo"><strong>${urlMax ? esc(texto(i)) : '¿Cuánto querés gastar?'}</strong><span>${urlMax ? `${plural(cuantos[i])} de ${todos.length}` : 'Girá la perilla y mirá qué entra'}</span></span>
            <svg class="nv-pe-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>${urlMax ? '<button type="button" class="nv-pe-quitar">Quitar</button>' : ''}
        </div>
        <div class="nv-pe-equipo" id="nv-pe-equipo" hidden>
          <div class="nv-pe-frente">
            <div class="nv-pe-perilla" role="slider" tabindex="0" aria-label="Tope de precio" aria-valuemin="0" aria-valuemax="${FIN}">
              <svg viewBox="0 0 160 160" aria-hidden="true">${aro(N)}</svg><span class="nv-pe-disco" aria-hidden="true"><i></i></span>
            </div>
            <div class="nv-pe-lado">
              <div class="nv-pe-lcd" aria-hidden="true"><span class="nv-pe-chico"></span><b></b><span class="nv-pe-cuenta"></span></div>
              <div class="nv-pe-teclas"><button type="button" data-d="-1" aria-label="Bajar el tope">−</button><button type="button" data-d="1" aria-label="Subir el tope">+</button><button type="button" class="nv-pe-son" aria-label="Sonido de la perilla"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path class="on" d="M15.5 9a4.5 4.5 0 010 6M18 6.5a8 8 0 010 11"/><path class="off" d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg></button></div>
            </div>
          </div>
          <div class="nv-pe-barras" aria-hidden="true"></div>
          <p class="nv-pe-ejes" aria-hidden="true"><span>${plata(con[0].precio)}</span><span>barra más alta, más productos</span><span>${plata(con[con.length - 1].precio)}</span></p>
          <a class="nv-pe-cerca" href="#/"></a>
          <button type="button" class="boton boton-primario nv-pe-ver"></button>
          ${sinPrecio ? `<p class="nv-pe-nota">${sinPrecio === 1 ? 'Hay 1 producto con precio a consultar: entra' : `Hay ${sinPrecio} productos con precio a consultar: entran`} solo en “Sin tope”.</p>` : ''}
        </div>`;
      barra.after(sec);

      const $ = (s) => sec.querySelector(s), equipo = $('.nv-pe-equipo'), abrir = $('.nv-pe-abrir'), per = $('.nv-pe-perilla'), disco = $('.nv-pe-disco');
      const luces = [...per.querySelectorAll('circle')], lcd = $('.nv-pe-lcd'), cerca = $('.nv-pe-cerca'), ver = $('.nv-pe-ver'), barras = $('.nv-pe-barras'), son = $('.nv-pe-son');
      // Cada columna son los productos que suma ese clic
      const suma = T.map((t, k) => (t ? cuantos[k] : con.length) - (k ? cuantos[k - 1] : 0)), alto = Math.max(...suma);
      barras.innerHTML = suma.map((n) => `<span><i style="height:${n ? Math.max(10, Math.round(n / alto * 100)) : 0}%"></i></span>`).join('');
      const cols = [...barras.children];

      let tFoto = 0, motor = 0;
      function foto(k) {
        const tope = T[k] || Infinity, dentro = con.filter((p) => p.precio <= tope), hay = dentro.filter((p) => S.disponible(p)), lista = hay.length ? hay : dentro, mayor = (lista[lista.length - 1] || {}).precio, iguales = lista.filter((p) => p.precio === mayor), p = iguales.find((p) => p.imagen) || iguales[0];
        cerca.hidden = !p;
        if (!p || cerca.dataset.id === p.id) return;
        cerca.dataset.id = p.id; cerca.href = '#/p/' + encodeURIComponent(p.id);
        cerca.innerHTML = `<span class="nv-pe-foto">${window.Art.producto(p)}</span><span class="nv-pe-datos"><small>${T[k] ? 'El más cercano a tu tope' : 'El de mayor precio'}</small><span>${esc(p.nombre)}</span><b>${plata(p.precio)}</b></span>`;
      }
      function pintar(ya) {
        const g = grados(i);
        disco.style.transform = `rotate(${g}deg)`;
        luces.forEach((c, k) => c.classList.toggle('on', k <= i));
        cols.forEach((c, k) => c.classList.toggle('on', k <= i));
        lcd.children[0].textContent = T[i] ? 'hasta' : 'todos los precios';
        lcd.children[1].textContent = T[i] ? plata(T[i]) : 'Sin tope';
        lcd.children[2].textContent = `${cuantos[i]} de ${todos.length}`;
        per.setAttribute('aria-valuenow', i);
        per.setAttribute('aria-valuetext', `${texto(i)}, ${plural(cuantos[i])}`);
        ver.textContent = cuantos[i] === 1 ? 'Ver el producto' : `Ver los ${cuantos[i]} productos`;
        sec.querySelector('[data-d="-1"]').disabled = i === 0; sec.querySelector('[data-d="1"]').disabled = i === FIN;
        clearTimeout(tFoto);
        if (ya) foto(i); else tFoto = setTimeout(() => foto(i), 110);
      }
      const frenar = () => { clearInterval(motor); motor = 0; };
      function poner(k, callado) { k = Math.max(0, Math.min(FIN, k)); if (k === i) return; i = k; if (!callado) clic(i / FIN); pintar(); }
      // "Motor": la perilla va sola hasta el punto pedido
      function llevar(k) { frenar(); if (reducir() || Math.abs(k - i) < 2) return poner(k); motor = setInterval(() => { if (!document.contains(sec) || i === k) return frenar(); poner(i + Math.sign(k - i)); }, 34); }

      // Girar con el dedo: sigue el ángulo alrededor del centro
      let ang = null, acum = 0;
      const angulo = (e) => { const r = per.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return Math.hypot(x, y) < 12 ? null : Math.atan2(x, -y) * 180 / Math.PI; };
      per.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); frenar(); per.focus({ preventScroll: true }); try { per.setPointerCapture(e.pointerId); } catch (x) { /* nada */ } ang = angulo(e); acum = grados(i); per.classList.add('girando'); });
      per.addEventListener('pointermove', (e) => {
        if (!per.classList.contains('girando')) return;
        const a = angulo(e); if (a == null) return;
        if (ang != null) { let da = a - ang; if (da > 180) da -= 360; if (da < -180) da += 360; acum = Math.max(-GIRO / 2, Math.min(GIRO / 2, acum + da)); poner(Math.round((acum + GIRO / 2) / GIRO * FIN)); }
        ang = a;
      });
      const soltar = () => { per.classList.remove('girando'); ang = null; };
      per.addEventListener('pointerup', soltar); per.addEventListener('pointercancel', soltar);
      per.addEventListener('keydown', (e) => {
        const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 4, PageDown: -4 }[e.key];
        if (k) { e.preventDefault(); frenar(); poner(i + k); } else if (e.key === 'Home') { e.preventDefault(); llevar(0); } else if (e.key === 'End') { e.preventDefault(); llevar(FIN); } else if (e.key === 'Enter') { e.preventDefault(); aplicar(); }
      });
      sec.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => { frenar(); poner(i + Number(b.dataset.d)); }));
      // Las barras también se tocan o se recorren con el dedo
      const enBarra = (e) => { const r = barras.getBoundingClientRect(); return Math.max(0, Math.min(FIN, Math.floor((e.clientX - r.left) / r.width * N))); };
      let tocando = false;
      barras.addEventListener('pointerdown', (e) => { tocando = true; llevar(enBarra(e)); });
      barras.addEventListener('pointermove', (e) => { if (tocando && (e.buttons || e.pointerType === 'touch')) { const k = enBarra(e); if (motor || Math.abs(k - i) > 2) llevar(k); else poner(k); } });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => barras.addEventListener(n, () => (tocando = false)));

      const pintarSon = () => son.setAttribute('aria-pressed', String(sonido));
      pintarSon();
      son.addEventListener('click', () => { sonido = !sonido; pintarSon(); try { window.U.guardar('nv-perilla-sonido', sonido); } catch (e) { /* nada */ } if (sonido) clic(.5); });

      abrir.addEventListener('click', () => {
        const on = equipo.hidden;
        equipo.hidden = !on; abrir.setAttribute('aria-expanded', String(on)); sec.classList.toggle('abierta', on);
        if (!on) return frenar();
        const fin = i;
        if (!reducir() && fin > 0) { i = 0; pintar(true); disco.style.transition = 'none'; void disco.offsetWidth; disco.style.transition = ''; setTimeout(() => { if (i === 0 && !motor) { motor = setInterval(() => { if (!document.contains(sec) || i === fin) return frenar(); i++; pintar(); }, 26); } }, 120); }
        else pintar(true);
      });
      function ir(max) {
        frenar();
        const q = new URLSearchParams(params); max ? q.set('max', max) : q.delete('max');
        const qs = q.toString(), h = '#' + ruta + (qs ? '?' + qs : '');
        volver = h;
        if (h === location.hash || (!max && !urlMax)) { volver = null; abrir.click(); abrir.focus({ preventScroll: true }); sec.scrollIntoView({ block: 'start', behavior: reducir() ? 'auto' : 'smooth' }); } else location.hash = h;
      }
      const aplicar = () => ir(T[i]);
      ver.addEventListener('click', aplicar);
      const quitar = $('.nv-pe-quitar'); if (quitar) quitar.addEventListener('click', () => ir(0));
      parar = () => { frenar(); clearTimeout(tFoto); };

      // Si se llegó acá por la perilla, mostrar la lista desde la barra
      if (volver && volver === location.hash) setTimeout(() => { try { abrir.focus({ preventScroll: true }); sec.scrollIntoView({ block: 'start' }); } catch (e) { /* nada */ } }, 0);
      volver = null;
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['perilla-precio'] = {
      vista(d) {
        try {
          if (parar) { parar(); parar = null; }
          if (d && d.vista && /^(c|buscar|todo|ofertas)$/.test((d.partes || [])[0] || '')) montar(d); else volver = null;
        } catch (err) { console.warn('Perilla de presupuesto:', err); }
      }
    };
  } catch (err) { console.warn('Perilla de presupuesto:', err); }
})();
