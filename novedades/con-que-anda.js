/* novedades/con-que-anda.js — 2026-12-26 — "¿Con qué anda?": en las fichas de gaming, con qué consola, compu o celu
   anda cada joystick o accesorio (y si no lo dice, te arma la pregunta por WhatsApp); en las tarjetas, una línea
   "Anda con…", y en los listados un filtro "¿Para qué lo querés?" por plataforma. En las fichas de joysticks que se
   conectan al celu o a la compu, también el acceso a "Probá tu joystick" (#/joystick, novedades/probar-joystick.js).
   Idea tomada de 8BitDo (8bitdo.com, la lista de plataformas con que anda cada joystick y su tipo de conexión).
   Sale solo del nombre y de la ficha (Compatibilidad, Compatible, Compatible con, Conexión): si no lo dicen, no se marca. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U, esc = U.esc;
    const MANDO = '<path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 3.6l.9 5a2.6 2.6 0 0 1-4.6 2.1L16 16H8l-1.7 2.2a2.6 2.6 0 0 1-4.6-2.1l.9-5A4.5 4.5 0 0 1 7 7.5Z"/><path d="M8 10.5v3M6.5 12h3"/>';
    const ICO = {
      mando: MANDO,
      pc: '<rect x="3" y="4.5" width="18" height="12" rx="1.8"/><path d="M9 20h6M12 16.5V20"/>',
      celu: '<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M10.5 5.5h3"/>'
    };
    const PLAT = [
      { id: 'ps5', nombre: 'PS5', ico: 'mando', re: /\b(ps ?5|playstation ?5)\b/i },
      { id: 'ps4', nombre: 'PS4', ico: 'mando', re: /\b(ps ?4|playstation ?4)\b/i },
      { id: 'ps3', nombre: 'PS3', ico: 'mando', re: /\b(ps ?3|playstation ?3)\b/i },
      { id: 'ps2', nombre: 'PS2', ico: 'mando', re: /\b(ps ?2|playstation ?2)\b/i },
      { id: 'xbox', nombre: 'Xbox', ico: 'mando', re: /\bxbox\b/i },
      { id: 'pc', nombre: 'PC', ico: 'pc', re: /\b(pc|windows)\b/i },
      { id: 'celu', nombre: 'Celular', ico: 'celu', re: /\b(celular|android|iphone|ipad|tablet)\b/i }
    ];
    const frase = (x) => (x.id === 'celu' ? 'el celular' : x.nombre);
    const icono = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICO[k]}</svg>`;
    const esMando = (p) => /\b(joystick|volante)\b/i.test(p.nombre);

    // Qué dice el producto: plataformas, de dónde sale cada una y detalles
    const cache = {};
    function perfil(p) {
      if (!p || p.categoria !== 'gaming') return null;
      if (cache[p.id] !== undefined) return cache[p.id];
      const sp = p.especificaciones || {}, campos = Object.keys(sp).filter((k) => /compatib/i.test(k)).map((k) => String(sp[k]));
      const ficha = campos.join(' · '), caja = /según la caja/i.test(ficha), todo = p.nombre + ' ' + ficha;
      const plats = {};
      PLAT.forEach((x) => {
        const enNombre = x.re.test(p.nombre), enFicha = x.re.test(ficha);
        if (enNombre || enFicha) plats[x.id] = enFicha ? (caja ? 'caja' : 'ficha') : 'nombre';
      });
      const det = {};
      if (plats.celu) {
        const q = [/android/i.test(todo) && 'Android', /iphone/i.test(todo) && 'iPhone', /ipad/i.test(todo) && 'iPad', /tablet/i.test(todo) && !/ipad/i.test(todo) && 'tablet'].filter(Boolean);
        det.celu = q.length ? 'Menciona ' + (q.length > 1 ? q.slice(0, -1).join(', ') + ' y ' + q[q.length - 1] : q[0]) + '.' : 'No dice si es para Android o para iPhone: preguntanos por el tuyo.';
      }
      if (plats.xbox && /\bone\b/i.test(todo) && /series/i.test(todo)) det.xbox = 'Menciona Xbox One y Series X|S.';
      if (plats.pc && /windows/i.test(todo)) det.pc = 'Menciona PC con Windows.';
      const conexion = sp['Conexión'] || sp['Conexion'] || '';
      const r = Object.keys(plats).length || esMando(p) ? { plats, det, conexion: String(conexion), mando: esMando(p) } : null;
      cache[p.id] = r;
      return r;
    }
    const lista = (ids) => { const n = ids.map((id) => PLAT.find((x) => x.id === id).nombre); return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n[0] || ''; };
    const ORIGEN = { nombre: 'Lo dice el nombre del producto.', ficha: 'Lo dice la ficha.', caja: 'Lo dice la ficha (según la caja).' };

    // ---------- Ficha ----------
    let ficha = null; // { caja, p, pf, sel }
    function montarFicha(vista, id) {
      const p = S.producto(id), pf = perfil(p), info = vista.querySelector('.ficha-info');
      if (!pf || !info || vista.querySelector('.nv-cq')) return;
      const caja = document.createElement('section');
      caja.className = 'nv-cq';
      caja.setAttribute('aria-labelledby', 'nv-cq-t');
      const ref = info.querySelector('.formas-entrega');
      ref ? info.insertBefore(caja, ref) : info.appendChild(caja);
      const lit = PLAT.filter((x) => pf.plats[x.id]).map((x) => x.id);
      ficha = { caja, p, pf, sel: lit[0] || '' };
      // Los que solo dicen PS2 o PS3 no se conectan al celu ni a la compu
      const probar = pf.mando && (!lit.length || lit.some((id) => id !== 'ps2' && id !== 'ps3'));
      caja.innerHTML = `<div class="nv-cq-cab"><h2 id="nv-cq-t">¿Con qué anda?</h2>
          <p>${lit.length ? `Anda con <strong>${esc(lista(lit))}</strong>.` : 'La ficha todavía no dice con qué anda.'} Tocá cada una para ver de dónde sale${lit.length ? '' : ' y preguntarnos'}.</p></div>
        <ul class="nv-cq-plats" role="list">${PLAT.map((x) => `<li><button type="button" class="nv-cq-plat" data-plat="${x.id}" data-on="${pf.plats[x.id] ? 'si' : 'no'}" aria-pressed="false" aria-controls="nv-cq-det">
          <span class="nv-cq-led" aria-hidden="true"></span>${icono(x.ico)}<span class="nv-cq-nom">${x.nombre}</span><span class="visualmente-oculto">${pf.plats[x.id] ? ': anda' : ': la ficha no lo dice'}</span></button></li>`).join('')}</ul>
        <div class="nv-cq-det" id="nv-cq-det" aria-live="polite"></div>
        ${pf.conexion ? `<p class="nv-cq-con"><span>Conexión</span><strong>${esc(pf.conexion)}</strong></p>` : ''}
        <p class="nv-cq-pie">Encendido: lo dice el nombre o la ficha. Apagado: no lo dice (puede andar igual, preguntanos).</p>
        ${probar ? `<a class="nv-cq-probar-link" href="#/joystick"><span class="nv-cq-probar-ico">${icono('mando')}</span><span class="nv-cq-probar-txt"><strong>Cuando te llegue, probalo en vivo</strong><small>Conectalo al celu o a la compu y mirá cada botón, palanca y gatillo.</small></span><span class="nv-cq-fl" aria-hidden="true">›</span></a>` : ''}`;
      pintarDetalle();
      caja.addEventListener('click', (e) => {
        const b = e.target.closest('.nv-cq-plat');
        if (!b) return;
        ficha.sel = b.dataset.plat;
        pintarDetalle();
      });
    }
    function item(x) {
      const foto = window.Art ? window.Art.producto(x).replace(/\salt="[^"]*"/, ' alt=""') : '', link = '#/p/' + encodeURIComponent(x.id);
      const comprar = S.disponible(x) && !S.aConsultar(x);
      return `<li class="nv-cq-item"><a class="nv-cq-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}</a><span class="nv-cq-item-txt"><a href="${link}">${esc(x.nombre)}</a><strong>${comprar ? U.plata(x.precio) : 'A consultar'}</strong></span>${comprar ? `<button type="button" class="nv-cq-agregar" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button>` : `<a class="nv-cq-agregar" href="${link}">Ver</a>`}</li>`;
    }
    function pintarDetalle() {
      if (!ficha || !ficha.caja.isConnected) return;
      const { caja, p, pf, sel } = ficha, det = caja.querySelector('.nv-cq-det');
      caja.querySelectorAll('.nv-cq-plat').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.plat === sel)));
      const x = PLAT.find((y) => y.id === sel);
      if (!x) { det.innerHTML = '<p class="nv-cq-txt">Tocá con qué lo querés usar y te armamos la pregunta por WhatsApp.</p>'; return; }
      const origen = pf.plats[sel];
      if (origen) {
        const mas = S.productos.filter((y) => y.id !== p.id && perfil(y) && perfil(y).plats[sel]).sort((a, b) => (S.disponible(b) ? 1 : 0) - (S.disponible(a) ? 1 : 0)).slice(0, 4);
        det.innerHTML = `<p class="nv-cq-txt"><strong>Anda con ${esc(frase(x))}.</strong> ${ORIGEN[origen]} ${esc(pf.det[sel] || '')}</p>
          ${mas.length ? `<p class="nv-cq-sub">Más para ${esc(frase(x))} en la tienda</p><ul class="nv-cq-lista" role="list">${mas.map(item).join('')}</ul>` : ''}`;
      } else {
        const wa = S.whatsapp(`Hola ${S.config.tienda.nombre}! ¿El ${p.nombre} anda con ${x.nombre === 'Celular' ? 'mi celular' : x.nombre}? ${location.href.split('#')[0]}#/p/${encodeURIComponent(p.id)}`);
        det.innerHTML = `<p class="nv-cq-txt"><strong>La ficha no dice si anda con ${esc(frase(x))}.</strong> Preguntanos antes de comprar y te lo confirmamos.</p>
          ${wa ? `<a class="nv-cq-wa" href="${esc(wa)}" target="_blank" rel="noopener">Preguntar si anda con ${esc(x.nombre === 'Celular' ? 'mi celu' : x.nombre)}</a>` : ''}`;
      }
    }

    // ---------- Tarjetas: "Anda con…" ----------
    function tarjetas(raiz) {
      if (!raiz) return;
      raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        try {
          const pf = perfil(S.producto(t.dataset.id)), ids = pf ? PLAT.filter((x) => pf.plats[x.id]).map((x) => x.id) : [];
          t.dataset.nvCq = ids.join(' ') || (pf && pf.mando ? '?' : '');
          if (!ids.length || t.querySelector('.nv-cq-chip')) return;
          const ref = t.querySelector('.tarjeta-compra');
          if (!ref) return;
          const el = document.createElement('p');
          el.className = 'nv-cq-chip';
          el.innerHTML = `<span>Anda con</span> ${ids.map((id) => `<b>${esc(PLAT.find((x) => x.id === id).nombre)}</b>`).join('')}`;
          ref.before(el);
        } catch (e) { /* una tarjeta rara no frena a las demás */ }
      });
      contar();
    }

    // ---------- Listados: "¿Para qué lo querés?" ----------
    let barra = null, elegido = '', claveLista = '';
    function montarBarra(d) {
      const v = d.vista, ancla = v.querySelector('.catalogo-cabecera'), clave = (d.partes || []).join('/') + '?' + ((d.params && d.params.get && d.params.get('q')) || '');
      if (clave !== claveLista) { elegido = ''; claveLista = clave; }
      const conPlat = [...v.querySelectorAll('.grilla .tarjeta[data-id]')].filter((t) => { const pf = perfil(S.producto(t.dataset.id)); return pf && Object.keys(pf.plats).length; });
      if (!ancla || conPlat.length < 3 || v.querySelector('.nv-cq-barra')) return;
      const cuenta = {};
      conPlat.forEach((t) => Object.keys(perfil(S.producto(t.dataset.id)).plats).forEach((k) => (cuenta[k] = (cuenta[k] || 0) + 1)));
      if (elegido && !cuenta[elegido]) elegido = '';
      barra = document.createElement('section');
      barra.className = 'nv-cq-barra';
      barra.setAttribute('aria-labelledby', 'nv-cq-bt');
      barra.innerHTML = `<div class="nv-cq-barra-cab"><h2 id="nv-cq-bt">¿Para qué lo querés?</h2><a class="nv-cq-probar" href="#/joystick">¿Ya tenés uno? Probalo</a></div>
        <div class="nv-cq-chips" role="group" aria-label="Mostrar solo los que andan con">
          <button type="button" class="nv-cq-op" data-op="" aria-pressed="${!elegido}">Todos</button>
          ${PLAT.filter((x) => cuenta[x.id]).map((x) => `<button type="button" class="nv-cq-op" data-op="${x.id}" aria-pressed="${elegido === x.id}">${icono(x.ico)}${x.nombre}<small>${cuenta[x.id]}</small></button>`).join('')}
        </div>
        <p class="nv-cq-cuenta" aria-live="polite"></p>`;
      (v.querySelector('nav.subcats') || ancla).after(barra);
      barra.addEventListener('click', (e) => {
        const b = e.target.closest('[data-op]');
        if (!b) return;
        elegido = b.dataset.op;
        barra.querySelectorAll('[data-op]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        contar();
      });
      contar();
    }
    function contar() {
      if (!barra || !barra.isConnected) return;
      const v = barra.closest('#vista'), ts = [...v.querySelectorAll('.grilla .tarjeta[data-id]')];
      v.classList.toggle('nv-cq-filtrando', !!elegido);
      v.dataset.nvCq = elegido;
      ts.forEach((t) => t.classList.toggle('nv-cq-va', !!elegido && (t.dataset.nvCq || '').split(' ').indexOf(elegido) !== -1));
      const el = barra.querySelector('.nv-cq-cuenta');
      let txt = 'Elegí una y te mostramos solo los que dicen que andan con eso.';
      if (elegido) {
        const n = ts.filter((t) => t.classList.contains('nv-cq-va')).length, sin = ts.filter((t) => t.dataset.nvCq === '?').length, nom = frase(PLAT.find((x) => x.id === elegido));
        txt = `Mostrando ${n} que ${n === 1 ? 'dice' : 'dicen'} que ${n === 1 ? 'anda' : 'andan'} con ${nom}.${sin ? ` Hay ${sin} que no ${sin === 1 ? 'dice' : 'dicen'} con qué ${sin === 1 ? 'anda' : 'andan'}: preguntanos.` : ''}`;
      }
      if (el.textContent !== txt) el.textContent = txt;
    }

    let obs = null;
    function vigilar(si) {
      const r = document.getElementById('contenido');
      if (si && !obs && r) {
        obs = new MutationObserver(U.debounce(() => { try { tarjetas(document.getElementById('vista')); } catch (e) { /* nada */ } }, 150));
        obs.observe(r, { childList: true, subtree: true });
      } else if (!si && obs) { obs.disconnect(); obs = null; }
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['con-que-anda'] = {
      perfil,
      vista(d) {
        try {
          if (!d || !d.vista) return;
          const pt = d.partes || [];
          ficha = null; barra = null;
          vigilar(['c', 'buscar', 'todo', 'ofertas', 'p'].indexOf(pt[0] || '') !== -1);
          if (pt[0] === 'p' && pt[1]) montarFicha(d.vista, pt[1]);
          if (pt[0] === 'c' || pt[0] === 'buscar') montarBarra(d);
          tarjetas(d.vista);
        } catch (err) { console.warn('¿Con qué anda?:', err); }
      }
    };
  } catch (err) { console.warn('¿Con qué anda?:', err); }
})();
