/* novedades/mouse-mano.js — 2026-12-30 — "¿Te queda cómodo en la mano?" en las fichas de mouse y combos.
   Idea tomada de Logitech (logitech.com, "Not One Size Fits All": cómo agarrás el mouse —con toda la palma, con las
   puntas o de costado—, las señales de que te queda bien y qué cambiar según lo que te molesta).
   Un mapa de apoyo muestra dónde toca la mano en cada agarre; las 4 señales se prenden sobre el dibujo; cada molestia
   lleva a los productos reales de la tienda que sirven, elegidos SOLO por lo que dice su nombre (vertical, ergonómico,
   mini, apoyamuñecas). Las medidas no están en las fichas: se preguntan por WhatsApp. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const esc = U.esc, plata = U.plata;
    const CLAVE = 'nv-mouse-mano';
    const reducir = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; } };
    const guardar = (d) => { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* sin almacenamiento, igual anda */ } };
    const esMouse = (p) => !!p && p.activo !== false && /\bmouse\b/i.test(p.nombre || '') && !/\bmouse\s*pad\b/i.test(p.nombre || '');
    const esPad = (p) => !!p && p.activo !== false && /\bmouse\s*pad\b/i.test(p.nombre || '');
    const vertical = (p) => /\bvertical\b/i.test(p.nombre);
    const chico = (p) => /\b(mini|micro)\b/i.test(p.nombre);

    const AGARRES = [
      { id: 'palma', nombre: 'Con toda la palma', corto: 'Toda la palma',
        como: 'Apoyás la mano entera: la palma descansa sobre el mouse y los dedos quedan estirados sobre los botones.',
        conviene: 'Uno de forma llena y curva, que te llene la mano.' },
      { id: 'puntas', nombre: 'Con las puntas de los dedos', corto: 'Las puntas',
        como: 'Solo las yemas tocan el mouse; la palma queda en el aire y lo movés con los dedos.',
        conviene: 'Uno compacto y liviano, fácil de mover con los dedos.' },
      { id: 'costado', nombre: 'De costado', corto: 'De costado',
        como: 'La mano queda de canto, como cuando das la mano: la muñeca no se gira para apoyarse.',
        conviene: 'Uno vertical: alivia la presión en la muñeca.' }
    ];
    const SENALES = [
      { zona: 'dedos', t: 'Los dedos llegan a los botones y a la rueda sin estirarse.' },
      { zona: 'pulgar', t: 'El pulgar llega cómodo a los botones del costado (si tiene).' },
      { zona: 'menique', t: 'El meñique puede quedar sobre la mesa: no hace falta que llegue al mouse.' },
      { zona: 'palma', t: 'La parte de atrás de la palma (mejor, toda) queda apoyada.' }
    ];
    const MOLESTIAS = [
      { id: 'roza', zona: 'menique', t: 'El anular o el meñique rozan la mesa', que: 'Puede que te quede chico.', hace: 'Buscá uno más grande, o con lugar para apoyar el meñique.', elige: null },
      { id: 'palma', zona: 'palma', t: 'La palma roza la mesa', que: 'La mano no tiene dónde descansar.', hace: 'Uno más largo, o un pad con apoyamuñecas para que la mano quede arriba.', elige: (p) => esPad(p) && /apoyamu[ñn]ecas/i.test(p.nombre), tit: 'Pads con apoyamuñecas en la tienda' },
      { id: 'muneca', zona: 'palma', t: 'Me molesta la muñeca', que: 'La muñeca queda girada o apoyada con fuerza.', hace: 'Uno vertical, que deja la mano de costado.', elige: (p) => esMouse(p) && vertical(p), tit: 'Mouse verticales en la tienda' },
      { id: 'tensos', zona: 'dedos', t: 'Termino con los dedos tensos', que: 'Estás apretando el mouse para sostenerlo.', hace: 'Uno que le dé más apoyo a la palma, de forma más llena.', elige: (p) => esMouse(p) && /ergon[oó]mico/i.test(p.nombre) && !vertical(p), tit: 'Mouse ergonómicos en la tienda' },
      { id: 'laterales', zona: 'pulgar', t: 'No llego a los botones del costado', que: 'Es señal de que te queda grande.', hace: 'Uno más chico.', elige: (p) => esMouse(p) && chico(p), tit: 'Mouse chicos en la tienda' }
    ];

    // ---------- Mapa de apoyo (dibujo propio) ----------
    const blob = (z, x, y, r, ry) => `<ellipse class="nv-mm-blob" data-zona="${z}" cx="${x}" cy="${y}" rx="${r}" ry="${ry || r}"/>`;
    const guia = (z, x1, y1, x2, y2) => `<path class="nv-mm-guia" data-zona="${z}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
    const COMUN = '<g class="nv-mm-cuerpo-g"><path class="nv-mm-cuerpo" d="M160 18C188 18 205 42 207 82C209 128 203 176 160 202C117 176 111 128 113 82C115 42 132 18 160 18Z"/><path class="nv-mm-linea" d="M160 19V89M114 86Q160 98 206 86"/><rect class="nv-mm-linea" x="154" y="34" width="12" height="26" rx="6"/></g>';
    const VERT = '<g class="nv-mm-cuerpo-g"><path class="nv-mm-cuerpo" d="M150 22C178 20 200 44 204 86C208 132 196 178 160 200C130 186 118 150 120 104C122 62 128 24 150 22Z"/><path class="nv-mm-linea" d="M146 28C162 70 168 130 160 196M168 30C176 52 182 70 184 92M184 92C190 96 196 98 203 98"/></g>';
    const MAPAS = {
      palma: COMUN + blob('dedos', 140, 50, 15, 20) + blob('dedos', 180, 50, 15, 20) + blob('pulgar', 116, 118, 12, 16) + blob('menique', 205, 122, 11, 15) + blob('palma', 160, 152, 36, 34)
        + guia('dedos', 70, 34, 126, 46) + guia('pulgar', 66, 112, 104, 116) + guia('menique', 250, 112, 216, 120) + guia('palma', 66, 186, 128, 166),
      puntas: COMUN + blob('dedos', 142, 30, 10, 12) + blob('dedos', 178, 30, 10, 12) + blob('pulgar', 116, 92, 9, 11) + blob('menique', 205, 96, 8, 10)
        + '<ellipse class="nv-mm-aire" data-zona="palma" cx="160" cy="166" rx="40" ry="26"/><text class="nv-mm-chico" data-zona="palma" x="160" y="170">en el aire</text>'
        + guia('dedos', 70, 34, 132, 30) + guia('pulgar', 66, 112, 107, 96) + guia('menique', 250, 112, 213, 98) + guia('palma', 66, 186, 121, 172),
      costado: VERT + blob('dedos', 186, 64, 11, 14) + blob('dedos', 192, 100, 11, 14) + blob('pulgar', 128, 100, 11, 16) + blob('palma', 142, 156, 18, 30) + blob('menique', 222, 168, 10, 12)
        + '<text class="nv-mm-chico" data-zona="menique" x="222" y="194">sobre la mesa</text>'
        + guia('dedos', 70, 34, 175, 62) + guia('pulgar', 66, 112, 117, 102) + guia('menique', 250, 112, 224, 156) + guia('palma', 66, 186, 126, 168)
    };
    const ROT = '<text class="nv-mm-rot" data-zona="dedos" x="18" y="38">Dedos</text><text class="nv-mm-rot" data-zona="pulgar" x="18" y="116">Pulgar</text>'
      + '<text class="nv-mm-rot nv-mm-der" data-zona="menique" x="304" y="108">Anular y</text><text class="nv-mm-rot nv-mm-der" data-zona="menique" x="304" y="122">meñique</text>'
      + '<text class="nv-mm-rot" data-zona="palma" x="18" y="190">Palma</text>';
    const SVG = `<svg class="nv-mm-svg" viewBox="0 0 320 214" role="img" aria-labelledby="nv-mm-svgt"><title id="nv-mm-svgt">Mapa de apoyo: dónde toca la mano el mouse</title>
<defs><radialGradient id="nv-mm-luz"><stop offset="0" stop-color="#FFD400" stop-opacity=".95"/><stop offset=".45" stop-color="#FFB020" stop-opacity=".6"/><stop offset="1" stop-color="#7B5CFF" stop-opacity="0"/></radialGradient></defs>
${AGARRES.map((a) => `<g class="nv-mm-mapa" data-agarre="${a.id}">${MAPAS[a.id]}</g>`).join('')}${ROT}</svg>`;

    // ---------- Productos ----------
    function productos(m, excluir) {
      if (!m.elige) return [];
      return S.productos.filter((x) => x.id !== excluir && m.elige(x))
        .sort((a, b) => (S.disponible(a) ? 0 : 1) - (S.disponible(b) ? 0 : 1) || (S.aConsultar(a) ? 1 : 0) - (S.aConsultar(b) ? 1 : 0) || a.precio - b.precio)
        .slice(0, 6);
    }
    function item(x) {
      const foto = window.Art ? window.Art.producto(x).replace(/alt="[^"]*"/, 'alt=""') : '';
      const link = '#/p/' + encodeURIComponent(x.id);
      let accion;
      if (S.aConsultar(x)) {
        const wa = S.whatsapp(S.textoConsulta(x));
        accion = wa ? `<a class="nv-mm-btn nv-mm-btn-wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Consultar por ${esc(x.nombre)}">Consultar</a>` : '';
      } else if (S.disponible(x)) {
        accion = `<button type="button" class="nv-mm-btn" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button>`;
      } else accion = '<span class="nv-mm-sinstock">Sin stock</span>';
      return `<li class="nv-mm-item"><a class="nv-mm-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}</a>
        <a class="nv-mm-nombre" href="${link}">${esc(x.nombre)}</a><span class="nv-mm-precio">${S.aConsultar(x) ? 'A consultar' : plata(x.precio)}</span>${accion}</li>`;
    }

    function html(p, este) {
      const tabs = AGARRES.map((a) => `<button type="button" role="tab" class="nv-mm-tab" id="nv-mm-tab-${a.id}" data-agarre="${a.id}" aria-controls="nv-mm-panel" aria-selected="false" tabindex="-1">${esc(a.corto)}${a.id === este ? '<span class="nv-mm-este">Este</span>' : ''}</button>`).join('');
      const senales = SENALES.map((s, i) => `<li><button type="button" class="nv-mm-senal" data-zona="${s.zona}" aria-pressed="false"><b>${i + 1}</b><span>${esc(s.t)}</span></button></li>`).join('');
      const chips = MOLESTIAS.map((m) => `<button type="button" class="nv-mm-chip" data-m="${m.id}" aria-pressed="false" aria-controls="nv-mm-sol">${esc(m.t)}</button>`).join('');
      return `<div class="nv-mm-cab"><h2 id="nv-mm-t">¿Te queda cómodo en la mano?</h2>
        <p>No hay un mouse para todas las manos. Fijate cómo lo agarrás y las señales de que te queda bien.</p></div>
        <div class="nv-mm-tabs" role="tablist" aria-label="Cómo agarrás el mouse">${tabs}</div>
        <div class="nv-mm-panel" id="nv-mm-panel" role="tabpanel" tabindex="0">
          <div class="nv-mm-pantalla"><div class="nv-mm-pcab" aria-hidden="true"><span>Mapa de apoyo</span><span class="nv-mm-ptipo"></span></div>${SVG}</div>
          <div class="nv-mm-lado"><dl class="nv-mm-datos"><div><dt>Cómo es</dt><dd class="nv-mm-como"></dd></div><div><dt>Te conviene</dt><dd class="nv-mm-conv"></dd></div></dl>
          <p class="nv-mm-esta" hidden></p></div>
        </div>
        <h3 class="nv-mm-h3">Las 4 señales de que te queda bien</h3>
        <ol class="nv-mm-senales">${senales}</ol>
        <h3 class="nv-mm-h3">¿Te pasa algo de esto?</h3>
        <div class="nv-mm-chips" role="group" aria-label="Molestias">${chips}</div>
        <div class="nv-mm-sol" id="nv-mm-sol" aria-live="polite" hidden></div>
        <div class="nv-mm-medi">
          <p><strong>¿Querés las medidas de este?</strong> Medí tu mano desde la arruga de abajo de la palma hasta la punta del dedo del medio y preguntanos: te pasamos largo, ancho y alto.</p>
          <div class="nv-mm-medi-fila"><label class="nv-mm-cm"><span>Tu mano</span><input type="number" inputmode="decimal" min="10" max="25" step="0.5" placeholder="18" aria-describedby="nv-mm-cmt"><span id="nv-mm-cmt">cm</span></label>
          <a class="nv-mm-wa" href="#" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div>
        </div>
        <p class="nv-mm-nota">Es una guía general. Los productos de la tienda que aparecen arriba se eligen por lo que dice su nombre (vertical, ergonómico, mini o con apoyamuñecas).</p>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!esMouse(p) || vista.querySelector('.nv-mm')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const este = vertical(p) ? 'costado' : chico(p) ? 'puntas' : null;
      const caja = document.createElement('section');
      caja.className = 'nv-mm';
      caja.setAttribute('aria-labelledby', 'nv-mm-t');
      if (reducir()) caja.classList.add('nv-mm-quieto');
      caja.innerHTML = html(p, este);
      ref.insertAdjacentElement('afterend', caja);
      iniciar(caja, p, este);
    }

    function iniciar(caja, p, este) {
      const $ = (s) => caja.querySelector(s);
      const tabs = [...caja.querySelectorAll('.nv-mm-tab')];
      const datos = leer();
      const mensaje = () => {
        const cm = parseFloat(String($('.nv-mm-cm input').value).replace(',', '.'));
        const ok = cm >= 10 && cm <= 25;
        return `Hola ${S.config.tienda.nombre}! Quiero saber cuánto mide el ${/^combo\b/i.test(p.nombre) ? 'mouse del ' : ''}${p.nombre} (largo, ancho y alto) para ver si me queda cómodo.${ok ? ` Mi mano mide ${String(cm).replace('.', ',')} cm, de la base de la palma a la punta del dedo del medio.` : ''}`;
      };
      const pintarWa = () => { const wa = S.whatsapp(mensaje()); $('.nv-mm-wa').href = wa || '#'; $('.nv-mm-wa').hidden = !wa; };

      function elegir(id, foco) {
        const a = AGARRES.find((x) => x.id === id) || AGARRES[0];
        caja.dataset.agarre = a.id;
        tabs.forEach((t) => {
          const on = t.dataset.agarre === a.id;
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          if (on && foco) t.focus();
        });
        $('.nv-mm-panel').setAttribute('aria-labelledby', 'nv-mm-tab-' + a.id);
        $('.nv-mm-ptipo').textContent = a.nombre;
        $('.nv-mm-como').textContent = a.como;
        $('.nv-mm-conv').textContent = a.conviene;
        const esta = $('.nv-mm-esta');
        esta.hidden = !este;
        if (este) esta.innerHTML = este === a.id ? `<b>Este</b> ${este === 'costado' ? 'es vertical: se agarra de costado.' : 'es chico: va bien con las puntas de los dedos.'}` : `<b>Este</b> ${este === 'costado' ? 'es vertical: mirá «De costado».' : 'es chico: mirá «Las puntas».'}`;
        datos.agarre = a.id; guardar(datos);
      }
      function zona(z) {
        caja.dataset.zona = z || '';
        caja.querySelectorAll('.nv-mm-senal').forEach((b) => b.setAttribute('aria-pressed', String(!!z && b.dataset.zona === z)));
      }
      function molestia(id) {
        const m = MOLESTIAS.find((x) => x.id === id), sol = $('.nv-mm-sol');
        caja.querySelectorAll('.nv-mm-chip').forEach((b) => b.setAttribute('aria-pressed', String(!!m && b.dataset.m === id)));
        if (!m) { sol.hidden = true; sol.innerHTML = ''; zona(null); return; }
        const lista = productos(m, p.id), yaEs = !!(m.elige && m.elige(p));
        const sin = !m.elige ? 'Las medidas de cada mouse no están en las fichas: preguntanos por WhatsApp y te decimos cuál es más grande.'
          : yaEs ? '' : 'Por ahora no hay otros así en la tienda: preguntanos por WhatsApp.';
        sol.innerHTML = `<p class="nv-mm-sol-que"><strong>${esc(m.que)}</strong> ${esc(m.hace)}</p>
          ${yaEs ? '<p class="nv-mm-esta"><b>Este</b> ya es así.</p>' : ''}
          ${lista.length ? `<p class="nv-mm-sol-t">${esc(yaEs ? 'Otros así en la tienda' : m.tit)}</p><ul class="nv-mm-lista">${lista.map(item).join('')}</ul>`
            : sin ? `<p class="nv-mm-sol-t nv-mm-sol-sin">${sin}</p>` : ''}`;
        sol.hidden = false;
        zona(m.zona);
      }

      caja.addEventListener('click', (e) => {
        const t = e.target.closest('button');
        if (!t || !caja.contains(t)) return;
        if (t.classList.contains('nv-mm-tab')) elegir(t.dataset.agarre);
        else if (t.classList.contains('nv-mm-senal')) zona(t.getAttribute('aria-pressed') === 'true' ? null : t.dataset.zona);
        else if (t.classList.contains('nv-mm-chip')) molestia(t.getAttribute('aria-pressed') === 'true' ? null : t.dataset.m);
      });
      $('.nv-mm-tabs').addEventListener('keydown', (e) => {
        const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true');
        let j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = tabs.length - 1;
        if (j === null) return;
        e.preventDefault();
        elegir(tabs[j].dataset.agarre, true);
      });
      const cm = $('.nv-mm-cm input');
      if (datos.cm) cm.value = datos.cm;
      cm.addEventListener('input', () => { datos.cm = cm.value; guardar(datos); pintarWa(); });
      elegir(este || datos.agarre || 'palma');
      pintarWa();
    }

    N.modulos['mouse-mano'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Mouse en la mano:', err); }
      }
    };
  } catch (err) { console.warn('Mouse en la mano:', err); }
})();
