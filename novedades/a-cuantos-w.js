/* novedades/a-cuantos-w.js — 2026-12-18 — "¿A cuántos W te carga?" en fichas de cargadores y cables tipo C.
   Idea tomada de Sharge (cargadores Retro 67 y Pixel 140, con una pantalla de puntos que muestra en vivo
   los watts que entrega cada puerto). Acá la pantalla muestra el máximo que llega a tu equipo con
   cargador + cable + equipo: el eslabón más bajo pone el límite. Los watts del producto salen de su ficha
   ("según la caja"); los del equipo los elige la persona. Lo sugerido son productos reales de la tienda. */
(function () {
  'use strict';
  try {
    const CLAVE = 'nv-w-equipo';
    const COMUN = 60; // un cable tipo C a tipo C sin chip de 5 A llega hasta 3 A × 20 V
    const EQUIPOS = [18, 25, 33, 45, 67, 100];
    const CARGADORES = [20, 33, 45, 65, 100, 120];
    const MIN = 5, MAX = 240;

    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 1 });
    const leer = () => { try { return Number(localStorage.getItem(CLAVE)) || 0; } catch (e) { return 0; } };
    const guardar = (v) => { try { localStorage.setItem(CLAVE, String(v)); } catch (e) { /* igual anda */ } };
    const watts = (t) => { const m = String(t || '').replace(/(\d),(\d)/g, '$1.$2').match(/(\d{1,3}(?:\.\d)?)\s*W\b/); return m ? Number(m[1]) : 0; };
    const spec = (p, re) => { const s = (p && p.especificaciones) || {}; const k = Object.keys(s).find((x) => re.test(x)); return k ? String(s[k]) : ''; };

    // Cargador con salida tipo C y potencia en la ficha
    function wCargador(p) {
      if (!p || p.categoria !== 'cargadores' || p.subcategoria === 'powerbank') return 0;
      if (!/usb-c|tipo c/i.test(spec(p, /^salidas?$/i))) return 0;
      return watts(spec(p, /^potencia( máxima)?$/i));
    }
    // Cable que sale de tipo C (a tipo C o a Lightning) con potencia en la ficha
    function wCable(p) {
      if (!p || p.categoria !== 'cables-adaptadores') return 0;
      if (!/^usb-c a (usb-c|lightning)/i.test(spec(p, /^conectores$/i))) return 0;
      return watts(spec(p, /^potencia$/i));
    }
    const corto = (p) => { const m = (spec(p, /^modelo$/i) || '').split(' ')[0]; return p.marca && m ? p.marca + ' ' + m : String(p.nombre).split(/ con | para /)[0]; };
    const vendible = (p) => { const S = window.Store; try { return S.disponible(p) && !S.aConsultar(p); } catch (e) { return false; } };

    const ICO = {
      cargador: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><path d="M9 2.5v4M15 2.5v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="5.5" y="6.5" width="13" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12.8 9 10 12.6h3l-.9 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 17.5v4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
      cable: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><rect x="8.5" y="2.5" width="7" height="7" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M11 2.5v-1M13 2.5v-1" stroke="currentColor" stroke-width="1.6"/><path d="M12 9.5c0 5-6 3.5-6 8s4.5 4 7 4 5 0 5-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
      equipo: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false"><rect x="6.5" y="2" width="11" height="20" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M10.5 18.5h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12.8 7.2 10.6 10.6h2.6l-.9 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    // ---------- pantalla de puntos (la del Laboratorio) ----------
    function pantalla(canvas) {
      const L = window.Lab && window.Lab.pixeles;
      if (!L || !canvas) return null;
      const chico = () => (canvas.clientWidth || 300) < 420;
      const pant = L.crearPantalla(canvas, { filas: 16, celda: chico() ? 4 : 5 });
      let raf = 0, actual = null, gotas = [], ultimo = 0;
      const visible = { si: true };
      let obs = null;
      try { obs = new IntersectionObserver(([e]) => { visible.si = e.isIntersecting; if (visible.si && actual && actual.lluvia) bucle(); }, { threshold: 0 }); obs.observe(canvas); } catch (e) { /* sin observador */ }

      function texto2x(t, color, x0) {
        const cols = L.textoAColumnas(t);
        const ancho = cols.length * 2;
        const ini = x0 == null ? Math.max(0, Math.floor((pant.cols - ancho) / 2)) : x0;
        cols.forEach((col, cx) => col.forEach((on, cy) => {
          if (!on) return;
          for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) pant.prender(ini + cx * 2 + a, 1 + cy * 2 + b, color, 1);
        }));
      }
      function dibujarValor(v, color) {
        pant.limpiar();
        texto2x(v + 'W', color);
        pant.dibujar();
      }
      function bucle() {
        cancelAnimationFrame(raf);
        if (!canvas.isConnected) { try { obs && obs.disconnect(); } catch (e) { /* nada */ } return; }
        if (!actual || !actual.lluvia || reducir() || !visible.si) return;
        const paso = (t) => {
          if (!canvas.isConnected) return;
          if (t - ultimo > 70) {
            ultimo = t;
            if (gotas.length < pant.cols * 0.45 && Math.random() < 0.9) gotas.push({ x: (Math.random() * pant.cols) | 0, y: -1, v: 0.35 + Math.random() * 0.5 });
            pant.limpiar();
            gotas = gotas.filter((g) => (g.y += g.v) < pant.filas + 5);
            gotas.forEach((g) => { for (let k = 0; k < 5; k++) pant.prender(g.x, Math.round(g.y) - k, k ? '#6E4BFF' : '#CFC7FF', k ? 0.75 - k * 0.14 : 1); });
            pant.dibujar();
          }
          if (actual && actual.lluvia && visible.si) raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      }
      return {
        esperar() { // sin dato: lluvia de puntos (como la pantalla en reposo del Retro 67)
          actual = { lluvia: true };
          if (reducir()) { pant.limpiar(); texto2x('--W', '#6E4BFF'); pant.dibujar(); return; }
          bucle();
        },
        valor(w, color) {
          cancelAnimationFrame(raf);
          const desde = actual && actual.w != null ? actual.w : 0;
          actual = { w, color };
          if (reducir() || desde === w) return dibujarValor(num(w), color);
          const t0 = performance.now(), dur = 480;
          const paso = (t) => {
            const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
            dibujarValor(k < 1 ? String(Math.round(desde + (w - desde) * e)) : num(w), color);
            if (k < 1 && canvas.isConnected) raf = requestAnimationFrame(paso);
          };
          raf = requestAnimationFrame(paso);
        },
        medir() { pant.medir(); if (actual && actual.w != null) dibujarValor(num(actual.w), actual.color); else if (actual) this.esperar(); }
      };
    }

    // ---------- armado ----------
    function chips(nombre, lista, extra) {
      return lista.map((o) => `<label class="nv-aw-op"><input type="radio" name="${nombre}" value="${esc(o.v)}"><span>${o.t}</span></label>`).join('') + (extra || '');
    }

    function montar(vista, id) {
      const S = window.Store;
      const p = S && S.producto(id);
      const info = vista.querySelector('.ficha-info');
      if (!p || !info || info.querySelector('.nv-aw')) return;
      const wc = wCargador(p), wk = wCable(p);
      if (!wc && !wk) return;
      const esCargador = !!wc;
      const lightning = /lightning/i.test(spec(p, /^conectores$/i) + spec(p, /^incluye$/i));

      const cables = S.productos.filter((x) => x.activo !== false && wCable(x) && vendible(x)).sort((a, b) => wCable(a) - wCable(b));
      const cargadores = S.productos.filter((x) => x.activo !== false && wCargador(x) && vendible(x)).sort((a, b) => wCargador(a) - wCargador(b));

      const opCable = [{ v: 'comun', t: `Común<small>${COMUN} W</small>` }].concat(cables.map((c) => ({ v: c.id, t: `${esc(corto(c))}<small>${num(wCable(c))} W${/lightning/i.test(spec(c, /^conectores$/i)) ? ' · Lightning' : ''}</small>` })));
      const opCarg = CARGADORES.map((w) => ({ v: w, t: `${w}<small>W</small>` }));
      const opEq = EQUIPOS.map((w) => ({ v: w, t: `${w}<small>W</small>` }));

      const caja = document.createElement('section');
      caja.className = 'nv-aw';
      caja.setAttribute('aria-labelledby', 'nv-aw-t');
      caja.innerHTML = `
        <div class="nv-aw-cab">
          <span class="nv-aw-ico">${ICO.cargador}</span>
          <div><h2 id="nv-aw-t">¿A cuántos W te carga?</h2><p>Cargador, cable y tu equipo: el más bajo pone el límite.</p></div>
        </div>
        <div class="nv-aw-pantalla" aria-hidden="true"><div class="nv-aw-tira"><span>MÁX. POSIBLE</span><span class="nv-aw-estado">ESPERANDO</span></div><canvas></canvas></div>
        <ol class="nv-aw-cadena" aria-hidden="true">
          <li class="nv-aw-es" data-k="cargador">${ICO.cargador}<b>–</b><span>${esCargador ? 'Este cargador' : 'Tu cargador'}</span></li>
          <li class="nv-aw-hilo"><i></i></li>
          <li class="nv-aw-es" data-k="cable">${ICO.cable}<b>–</b><span>${esCargador ? 'Cable' : 'Este cable'}</span></li>
          <li class="nv-aw-hilo"><i></i></li>
          <li class="nv-aw-es" data-k="equipo">${ICO.equipo}<b>–</b><span>Tu equipo</span></li>
        </ol>
        <p class="nv-aw-ver" role="status" aria-live="polite" aria-atomic="true"></p>
        <div class="nv-aw-sug" hidden></div>
        ${esCargador
          ? `<fieldset class="nv-aw-grupo nv-aw-cables"><legend>¿Con qué cable?</legend><div class="nv-aw-ops">${chips('nv-aw-cable', opCable)}</div></fieldset>`
          : `<fieldset class="nv-aw-grupo"><legend>¿De cuántos W es tu cargador?</legend><div class="nv-aw-ops">${chips('nv-aw-carg', opCarg)}</div><p class="nv-aw-ayuda">Lo dice el cargador en letra chica (por ejemplo, “Output” o “PD”).</p></fieldset>`}
        <fieldset class="nv-aw-grupo">
          <legend>¿Hasta cuántos W carga tu equipo?</legend>
          <div class="nv-aw-ops">${chips('nv-aw-eq', opEq, '<label class="nv-aw-op"><input type="radio" name="nv-aw-eq" value="otro"><span>Otro</span></label>')}</div>
          <div class="nv-aw-otro" hidden>
            <label for="nv-aw-w" class="visualmente-oculto">Watts que acepta tu equipo</label>
            <div class="nv-aw-campo"><input id="nv-aw-w" type="text" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="Ej.: 30" aria-describedby="nv-aw-ayuda"><span aria-hidden="true">W</span></div>
          </div>
          <p class="nv-aw-ayuda" id="nv-aw-ayuda">Figura en el cargador original o en la ficha de tu modelo. Celulares: de 18 a 120 W según el modelo; la mayoría de las notebooks con carga tipo C, de 45 a 100 W.</p>
        </fieldset>
        <p class="nv-aw-nota">Es el máximo posible, no la velocidad de todo el rato: al llenarse la batería, la carga baja sola. Para llegar a la carga súper rápida, algunas marcas usan su propio sistema y con otros cargadores cargan más lento. Si cargás dos equipos a la vez, la potencia se reparte. Los watts de ${esCargador ? 'este cargador' : 'este cable'} son los de la ficha (${num(esCargador ? wc : wk)} W)${esCargador ? `; un cable tipo C común (sin chip de 5 A) llega hasta ${COMUN} W` : ''}.</p>`;
      const ref = info.querySelector('.formas-entrega');
      ref ? info.insertBefore(caja, ref) : info.appendChild(caja);

      const $ = (s) => caja.querySelector(s);
      const led = pantalla($('canvas'));
      const estadoTxt = $('.nv-aw-estado');
      const ver = $('.nv-aw-ver'), sug = $('.nv-aw-sug'), otro = $('.nv-aw-otro'), campo = $('#nv-aw-w');
      const ayuda = $('#nv-aw-ayuda'), AYUDA = ayuda.textContent;
      const es = {}; caja.querySelectorAll('.nv-aw-es').forEach((li) => (es[li.dataset.k] = li));
      const estado = { cable: 'comun', carg: 65, eq: 0 };
      if (lightning && esCargador) { const l = cables.find((c) => /lightning/i.test(spec(c, /^conectores$/i))); if (l) estado.cable = l.id; }

      const marcar = (nombre, v) => { const r = caja.querySelector(`input[name="${nombre}"][value="${v}"]`); if (r) r.checked = true; };

      function tarjeta(x, texto) {
        const A = window.Art, U = window.U;
        return `<p>${texto}</p><div class="nv-aw-prod"><a class="nv-aw-foto" href="#/p/${encodeURIComponent(x.id)}" tabindex="-1" aria-hidden="true">${A ? A.producto(x) : ''}</a>
          <div><a href="#/p/${encodeURIComponent(x.id)}">${esc(x.nombre)}</a><strong>${U ? esc(U.plata(x.precio)) : ''}</strong></div>
          <button type="button" class="boton boton-compra" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar al carrito: ${esc(x.nombre)}">Agregar</button></div>`;
      }

      function calcular() {
        const wCarg = esCargador ? wc : estado.carg;
        const cab = esCargador ? (estado.cable === 'comun' ? null : S.producto(estado.cable)) : p;
        const wCab = esCargador ? (cab ? wCable(cab) : COMUN) : wk;
        const wEq = estado.eq;
        es.cargador.querySelector('b').textContent = num(wCarg) + ' W';
        es.cable.querySelector('b').textContent = num(wCab) + ' W';
        es.equipo.querySelector('b').textContent = wEq ? num(wEq) + ' W' : '?';
        Object.values(es).forEach((li) => li.classList.remove('nv-aw-limite', 'nv-aw-ok'));
        sug.hidden = true; sug.innerHTML = '';
        if (!wEq) {
          led && led.esperar();
          caja.style.removeProperty('--vel');
          caja.classList.add('nv-aw-quieto');
          ver.textContent = 'Escribí cuántos W acepta tu equipo.';
          estadoTxt.textContent = 'ESPERANDO';
          return;
        }
        caja.classList.remove('nv-aw-quieto');
        const r = Math.min(wCarg, wCab, wEq);
        const fullEq = wEq === r, enCarg = wCarg === r, enCab = wCab === r;
        if (fullEq) es.equipo.classList.add('nv-aw-ok');
        else { if (enCarg) es.cargador.classList.add('nv-aw-limite'); if (enCab) es.cable.classList.add('nv-aw-limite'); }
        caja.style.setProperty('--vel', Math.max(0.35, Math.min(2.4, 24 / r)).toFixed(2) + 's');
        led && led.valor(r, fullEq ? '#FFD400' : '#FF5A72');
        caja.classList.toggle('nv-aw-frena', !fullEq);
        estadoTxt.textContent = fullEq ? 'A FULL' : 'CON FRENO';

        let txt, extra = null;
        if (fullEq) {
          txt = `Carga a la máxima velocidad que acepta tu equipo: hasta ${num(r)} W.` + (wCarg > wEq ? ' Que el cargador tenga más watts no le hace mal: el equipo toma solo lo que necesita.' : '');
        } else if (enCarg && enCab) {
          txt = `El cargador y el cable llegan hasta ${num(r)} W y tu equipo acepta ${num(wEq)} W. Igual carga, pero más lento.`;
        } else if (enCab) {
          const meta = Math.min(wCarg, wEq);
          txt = `El cable frena la carga: llega hasta ${num(wCab)} W. Sin ese freno llegarías a ${num(meta)} W.`;
          const mejor = esCargador && cables.find((c) => wCable(c) >= meta && (/lightning/i.test(spec(c, /^conectores$/i)) === lightning));
          if (mejor && mejor.id !== estado.cable) extra = tarjeta(mejor, `Con el cable ${esc(corto(mejor))} de ${num(wCable(mejor))} W llegarías a ${num(meta)} W.`);
        } else {
          const meta = Math.min(wCab, wEq);
          txt = `El cargador es el límite: da hasta ${num(wCarg)} W y ${esCargador ? 'tu equipo acepta' : 'el cable y tu equipo aceptan'} ${num(meta)} W. Igual carga, pero más lento.`;
          const mejor = cargadores.find((c) => wCargador(c) >= meta && c.id !== p.id);
          if (mejor) extra = tarjeta(mejor, `Con el ${esc(corto(mejor))} de ${num(wCargador(mejor))} W llegarías a ${num(meta)} W.`);
        }
        ver.textContent = txt;
        if (extra) { sug.innerHTML = extra; sug.hidden = false; }
      }

      function valorOtro() {
        const n = Number(String(campo.value).replace(/\D/g, ''));
        return n >= MIN && n <= MAX ? n : 0;
      }
      function elegirEq(v, enfocar) {
        const esOtro = v === 'otro';
        otro.hidden = !esOtro;
        estado.eq = esOtro ? valorOtro() : Number(v);
        if (estado.eq) guardar(estado.eq);
        if (esOtro && enfocar) campo.focus();
        calcular();
      }

      let tocado = false;
      caja.addEventListener('pointerdown', (e) => { if (e.target.closest('.nv-aw-op')) tocado = true; });
      caja.addEventListener('change', (e) => {
        const t = e.target;
        if (t.name === 'nv-aw-eq') elegirEq(t.value, tocado);
        else if (t.name === 'nv-aw-cable') { estado.cable = t.value; calcular(); }
        else if (t.name === 'nv-aw-carg') { estado.carg = Number(t.value); calcular(); }
        tocado = false;
      });
      let espera = 0;
      campo.addEventListener('input', () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
          const limpio = String(campo.value).replace(/\D/g, '');
          const n = valorOtro();
          const mal = !!(limpio && !n);
          ayuda.textContent = mal ? `Escribí un número entre ${MIN} y ${MAX} W.` : AYUDA;
          ayuda.classList.toggle('nv-aw-error', mal);
          campo.setAttribute('aria-invalid', mal ? 'true' : 'false');
          estado.eq = n;
          if (n) guardar(n);
          calcular();
        }, 250);
      });
      let ancho = caja.clientWidth;
      try { new ResizeObserver(() => { if (Math.abs(caja.clientWidth - ancho) > 8 && led) { ancho = caja.clientWidth; led.medir(); } }).observe(caja); } catch (e) { /* nada */ }

      // Arranque: lo último que eligió (en este celular) o 25 W
      marcar('nv-aw-cable', estado.cable);
      marcar('nv-aw-carg', estado.carg);
      const previo = leer();
      if (previo >= MIN && previo <= MAX && EQUIPOS.indexOf(previo) === -1) {
        marcar('nv-aw-eq', 'otro'); campo.value = String(previo); elegirEq('otro', false);
      } else {
        const v = EQUIPOS.indexOf(previo) !== -1 ? previo : 25;
        marcar('nv-aw-eq', v); elegirEq(String(v), false);
      }
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['a-cuantos-w'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('A cuántos W:', err); }
      }
    };
  } catch (err) { console.warn('A cuántos W:', err); }
})();
