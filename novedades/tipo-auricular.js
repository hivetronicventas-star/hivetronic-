/* novedades/tipo-auricular.js — 2026-12-23 — "¿Qué tipo de auricular te conviene?".
   Idea tomada de Sonos (sonos.com, guía que compara los tipos de auricular por forma de llevarlos y los
   califica en cada punto: aislamiento, sonido, tamaño). Hecho a la manera de Hivetronic:
   - En las fichas de auriculares: 3 pestañas (adentro del oído, de vincha y abiertos), un corte del oído
     en una pantalla oscura que muestra cómo va puesto cada uno y qué le llega al tímpano (la música y el
     ruido de afuera, que se frena o pasa), y 4 puntos con 3 niveles.
   - Si la ficha o el nombre dicen de qué tipo es este modelo, esa pestaña dice "Este" y arranca elegida.
     Si no lo dicen, se avisa y hay un botón para preguntar por WhatsApp. Nunca se adivina.
   - Abajo, los auriculares reales de la tienda de ese tipo, con precio de hoy y botón para agregar.
   Las calificaciones son lo general de cada tipo, no una medición del modelo. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const plata = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
    const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    // Cada tipo: cómo se lleva, qué tan bien le va en cada punto (1 a 3) y el "techo" del ruido de afuera
    const TIPOS = [
      {
        id: 'in-ear', tab: 'En el oído', corto: 'in-ear', plural: 'in-ear (en el oído)',
        texto: 'Van en la entrada del oído o un poco adentro; los que traen gomitas lo cierran y tapan más el ruido. Son los más chicos y livianos: entran en cualquier bolsillo.',
        ruido: 2, ruidoTxt: 'Te llega poco, y menos si tienen gomitas que cierran el oído.',
        puntos: [2, 2, 3, 2]
      },
      {
        id: 'vincha', tab: 'De vincha', corto: 'de vincha', plural: 'de vincha',
        texto: 'Las copas se apoyan sobre la oreja o la cubren entera. Son los que más tapan el ruido y los que suenan con más cuerpo; abultan más y en verano dan calor.',
        ruido: 1, ruidoTxt: 'Te llega muy poco: la copa tapa toda la oreja.',
        puntos: [3, 3, 1, 1]
      },
      {
        id: 'abiertos', tab: 'Abiertos', corto: 'abiertos', plural: 'abiertos (oído libre)',
        texto: 'Se enganchan en la oreja y dejan el oído libre: escuchás la música y también lo que pasa alrededor. Buenos para la calle, la bici o la oficina; con mucho ruido se escuchan menos.',
        ruido: 4, ruidoTxt: 'Te llega casi todo: el oído queda libre.',
        puntos: [1, 1, 2, 3]
      }
    ];
    const PUNTOS = ['Te aísla del ruido', 'Graves y detalle', 'Lo llevás encima', 'Para la calle o entrenar'];
    const NIVEL = ['', 'Menos', 'Bien', 'El mejor'];
    const buscar = (id) => TIPOS.find((t) => t.id === id) || null;

    // El tipo de un auricular, solo si la ficha o el nombre lo dicen claro
    function tipoDe(p) {
      if (!p || p.categoria !== 'auriculares') return null;
      if (/lentes|anteojos|casco/.test(norm(p.nombre))) return null;
      const sp = p.especificaciones || {};
      const t = norm([sp.Tipo, sp['Tipo de auriculares'], p.nombre, p.descripcion].filter(Boolean).join(' | '));
      if (/abiert|oido abierto|\bclip\b|oido libre/.test(t)) return 'abiertos';
      if (/vincha|over-ear|on-ear|sobre la oreja|cubren? (toda )?la oreja/.test(t)) return 'vincha';
      if (/in-ear|\btws\b|\bbuds?\b|inpods|earbuds|\bpods?\b/.test(t) || sp.Estuche) return 'in-ear';
      return null;
    }
    const aplica = (p) => !!p && p.categoria === 'auriculares' && !/lentes|anteojos|casco/.test(norm(p.nombre));

    // ---------- El corte del oído (SVG) ----------
    function olas(clase, x0, n, r) {
      let s = '';
      for (let i = 0; i < n; i++) s += `<g class="${clase}" style="--i:${i}"><path d="M${x0} ${110 - r}a${r * 1.25} ${r * 1.25} 0 0 1 0 ${2 * r}"/></g>`;
      return s;
    }
    function svg() {
      return `<svg class="nv-ta-svg" viewBox="0 0 340 210" role="img" aria-labelledby="nv-ta-svg-t">
        <title id="nv-ta-svg-t">Corte del oído</title>
        <defs>
          <pattern id="nv-ta-grilla" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M17 0H0V17" fill="none" stroke="rgba(150,130,255,.13)" stroke-width="1"/></pattern>
          <linearGradient id="nv-ta-cabeza" x1="0" x2="1"><stop offset="0" stop-color="#2A2160"/><stop offset="1" stop-color="#1A1440"/></linearGradient>
        </defs>
        <rect width="340" height="210" fill="url(#nv-ta-grilla)"/>
        <text class="nv-ta-rot" x="12" y="22">AFUERA</text>
        <text class="nv-ta-rot" x="328" y="22" text-anchor="end">TÍMPANO</text>
        <path class="nv-ta-cabeza" d="M168 0H340V210H168C176 170 176 150 176 121H262V99H176C176 70 176 40 168 0Z"/>
        <path class="nv-ta-oreja" d="M176 66C172 44 156 32 140 34C120 37 110 56 112 78C114 98 126 104 126 118C126 134 114 140 116 158C118 178 138 186 154 178C166 172 172 162 176 152Z"/>
        <path class="nv-ta-pliegue" d="M163 62C150 50 133 56 134 76C135 90 148 95 160 99M160 121C147 124 139 136 146 150"/>
        <path class="nv-ta-canal" d="M176 99H262M176 121H262"/>
        <ellipse class="nv-ta-timpano" cx="264" cy="110" rx="4" ry="15"/>
        <g class="nv-ta-ruidos">${olas('nv-ta-ruido', 20, 3, 11)}</g>
        <g class="nv-ta-musica">${olas('nv-ta-nota', 0, 3, 8)}</g>
        <g class="nv-ta-equipo nv-ta-e-in-ear">
          <path class="nv-ta-cuerpo" d="M150 93h14a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8h-6v40a6 6 0 0 1-12 0v-48a26 26 0 0 1 4-26z"/>
          <path class="nv-ta-goma" d="M172 99q12 0 12 11t-12 11z"/>
        </g>
        <g class="nv-ta-equipo nv-ta-e-vincha">
          <path class="nv-ta-arco" d="M106 30C106 4 150 -6 200 -6"/>
          <path class="nv-ta-cuerpo" d="M112 22h-6a16 16 0 0 0-16 16v144a16 16 0 0 0 16 16h6z"/>
          <path class="nv-ta-goma" d="M112 22h50l6 14h-56zM112 198h50l6-14h-56z"/>
          <rect class="nv-ta-driver" x="113" y="94" width="5" height="32" rx="2"/>
        </g>
        <g class="nv-ta-equipo nv-ta-e-abiertos">
          <path class="nv-ta-arco" d="M150 96C132 70 126 40 146 30C170 20 182 50 184 70"/>
          <rect class="nv-ta-cuerpo" x="140" y="96" width="20" height="28" rx="9"/>
          <rect class="nv-ta-driver" x="158" y="104" width="3" height="12" rx="1.5"/>
        </g>
        <g class="nv-ta-medidor" transform="translate(286 66)">
          <text x="0" y="0">MÚSICA</text>
          ${[0, 1, 2, 3, 4].map((i) => `<rect class="nv-ta-led nv-ta-led-m" x="${i * 9}" y="6" width="7" height="12" rx="1.5"/>`).join('')}
          <text x="0" y="46">RUIDO</text>
          ${[0, 1, 2, 3, 4].map((i) => `<rect class="nv-ta-led nv-ta-led-r" data-n="${i}" x="${i * 9}" y="52" width="7" height="12" rx="1.5"/>`).join('')}
        </g>
      </svg>`;
    }

    function html(p, propio) {
      const t0 = buscar(propio) || TIPOS[0];
      const wa = !propio ? S.whatsapp(`Hola ${(S.config && S.config.tienda && S.config.tienda.nombre) || 'Hivetronic'}! Los ${p.nombre}, ¿son de los que van en el oído, de vincha o abiertos?`) : null;
      return `<div class="nv-ta-cab">
          <h2 id="nv-ta-t">¿Qué tipo de auricular te conviene?</h2>
          <p>Hay tres formas de llevarlos. Tocá cada una y mirá qué te llega al oído.</p>
        </div>
        ${propio ? '' : `<div class="nv-ta-sin"><p>En la ficha de este modelo no figura de qué tipo es: mirá las fotos o preguntanos.</p>${wa ? `<a class="nv-ta-wa" href="${esc(wa)}" target="_blank" rel="noopener">Preguntar por WhatsApp</a>` : ''}</div>`}
        <div class="nv-ta-tabs" role="tablist" aria-label="Tipos de auricular">
          ${TIPOS.map((t) => `<button type="button" role="tab" class="nv-ta-tab" id="nv-ta-tab-${t.id}" data-tipo="${t.id}" aria-controls="nv-ta-panel" aria-selected="${t === t0}" tabindex="${t === t0 ? 0 : -1}">${esc(t.tab)}${t.id === propio ? '<span class="nv-ta-este">Este</span>' : ''}</button>`).join('')}
        </div>
        <div class="nv-ta-panel" id="nv-ta-panel" role="tabpanel" aria-labelledby="nv-ta-tab-${t0.id}" tabindex="0">
          <div class="nv-ta-pantalla">${svg()}<p class="nv-ta-ruido-txt" aria-live="polite"></p></div>
          <p class="nv-ta-texto"></p>
          <ul class="nv-ta-puntos">
            ${PUNTOS.map((nombre, i) => `<li><span class="nv-ta-pn">${esc(nombre)}</span><span class="nv-ta-dots" data-i="${i}"><i></i><i></i><i></i></span><span class="nv-ta-nivel" data-i="${i}"></span></li>`).join('')}
          </ul>
          <p class="nv-ta-aclara">Comodidad: depende de cada uno. Es lo general de cada tipo, no una medición de este modelo.</p>
        </div>
        <div class="nv-ta-tienda">
          <h3 class="nv-ta-tienda-t"></h3>
          <ul class="nv-ta-lista"></ul>
        </div>`;
    }

    function productosDe(tipo, excluir) {
      return S.productos
        .filter((x) => x.id !== excluir && x.activo !== false && tipoDe(x) === tipo)
        .sort((a, b) => (S.disponible(a) ? 0 : 1) - (S.disponible(b) ? 0 : 1) || (S.aConsultar(a) ? 1 : 0) - (S.aConsultar(b) ? 1 : 0) || a.precio - b.precio);
    }

    function item(x) {
      const foto = window.Art ? window.Art.producto(x).replace(/alt="[^"]*"/, 'alt=""') : '';
      const link = '#/p/' + encodeURIComponent(x.id);
      let accion;
      if (S.aConsultar(x)) {
        const wa = S.whatsapp(S.textoConsulta(x));
        accion = wa ? `<a class="nv-ta-btn nv-ta-btn-wa" href="${esc(wa)}" target="_blank" rel="noopener" aria-label="Consultar por ${esc(x.nombre)}">Consultar</a>` : '';
      } else if (S.disponible(x)) {
        accion = `<button type="button" class="nv-ta-btn" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button>`;
      } else {
        accion = '<span class="nv-ta-sinstock">Sin stock</span>';
      }
      return `<li class="nv-ta-item"><a class="nv-ta-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}</a>
        <a class="nv-ta-nombre" href="${link}">${esc(x.nombre)}</a>
        <span class="nv-ta-precio">${S.aConsultar(x) ? 'A consultar' : plata(x.precio)}</span>${accion}</li>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!aplica(p) || vista.querySelector('.nv-ta')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const propio = tipoDe(p);
      const caja = document.createElement('section');
      caja.className = 'nv-ta' + (reducir() ? ' nv-ta-quieto' : '');
      caja.setAttribute('aria-labelledby', 'nv-ta-t');
      caja.innerHTML = html(p, propio);
      ref.insertAdjacentElement('afterend', caja);
      iniciar(caja, p, propio);
    }

    function iniciar(caja, p, propio) {
      const $ = (s) => caja.querySelector(s);
      const tabs = [...caja.querySelectorAll('.nv-ta-tab')];
      const panel = $('.nv-ta-panel');
      const pantalla = $('.nv-ta-pantalla');

      function elegir(id, enfocar) {
        const t = buscar(id) || TIPOS[0];
        caja.dataset.tipo = t.id;
        tabs.forEach((b) => {
          const si = b.dataset.tipo === t.id;
          b.setAttribute('aria-selected', String(si));
          b.tabIndex = si ? 0 : -1;
          if (si && enfocar) b.focus();
        });
        panel.setAttribute('aria-labelledby', 'nv-ta-tab-' + t.id);
        $('.nv-ta-texto').textContent = t.texto;
        $('.nv-ta-ruido-txt').textContent = 'Ruido de afuera — ' + t.ruidoTxt;
        caja.querySelectorAll('.nv-ta-led-r').forEach((r) => r.classList.toggle('on', Number(r.dataset.n) < t.ruido));
        caja.querySelectorAll('.nv-ta-dots').forEach((d) => {
          const n = t.puntos[Number(d.dataset.i)];
          d.querySelectorAll('i').forEach((i, k) => i.classList.toggle('on', k < n));
          d.setAttribute('aria-hidden', 'true');
        });
        caja.querySelectorAll('.nv-ta-nivel').forEach((s) => (s.textContent = NIVEL[t.puntos[Number(s.dataset.i)]]));
        // Reinicia las olas para que arranquen de cero con el tipo nuevo
        pantalla.classList.remove('nv-ta-anda');
        void pantalla.offsetWidth;
        pantalla.classList.add('nv-ta-anda');
        // Los de la tienda de ese tipo
        const lista = productosDe(t.id, p.id);
        const total = lista.length + (propio === t.id ? 1 : 0);
        $('.nv-ta-tienda-t').textContent = lista.length
          ? (propio === t.id ? `Otros ${t.plural} en la tienda (${lista.length})` : `${t.plural.charAt(0).toUpperCase() + t.plural.slice(1)} en la tienda (${total})`)
          : `Por ahora no hay otros ${t.corto} en la tienda.`;
        $('.nv-ta-lista').innerHTML = lista.map(item).join('');
        $('.nv-ta-lista').scrollLeft = 0;
      }

      tabs.forEach((b, i) => {
        b.addEventListener('click', () => elegir(b.dataset.tipo));
        b.addEventListener('keydown', (e) => {
          let j = null;
          if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
          else if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
          else if (e.key === 'Home') j = 0;
          else if (e.key === 'End') j = tabs.length - 1;
          if (j == null) return;
          e.preventDefault();
          elegir(tabs[j].dataset.tipo, true);
        });
      });

      // Las olas solo se mueven mientras la pantalla se ve
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver((ents) => ents.forEach((en) => caja.classList.toggle('nv-ta-vivo', en.isIntersecting)), { rootMargin: '40px' });
        io.observe(pantalla);
      } else caja.classList.add('nv-ta-vivo');

      elegir(propio || TIPOS[0].id);
    }

    N.modulos['tipo-auricular'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Tipo de auricular:', err); }
      },
      tipoDe
    };
  } catch (err) { console.warn('Tipo de auricular:', err); }
})();
