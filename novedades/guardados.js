/* novedades/guardados.js — 2026-12-19 — "Tus guardados": lista de deseos sin cuenta.
   Idea tomada de Samsung (samsung.com: la lista de deseos de su tienda y el "Mover a la lista de deseos"
   del carrito). Hecho a la manera de Hivetronic:
   - Corazón en cada tarjeta y botón "Guardar" en la ficha. En el encabezado aparece un corazón con la cantidad.
   - Pantalla #/guardados: precio y stock de HOY (de window.Store), cuánto cambió el precio desde que lo guardaste,
     agregar los disponibles al carrito, compartir la lista con un link, consultar por WhatsApp y elegir hasta 3
     para comparar (deja la elección en 'nv-comparar', que usa novedades/comparar.js).
   - En el carrito: "Guardar para después" (lo saca del carrito y lo deja en guardados).
   La lista vive solo en este navegador (localStorage), sin cuentas ni servidores. */
(function () {
  'use strict';
  try {
    const CLAVE = 'nv-guardados';
    const CLAVE_PRECIOS = 'nv-guardados-precios';
    const MAX = 60;
    const MAX_LINK = 30;
    const RUTAS = ['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'guardados'];
    const U = window.U;
    const S = window.Store;
    const esc = U.esc;
    const reducir = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CORAZON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.3s-7.4-4.5-9.2-9C1.5 8 3.5 4.6 7 4.6c2 0 3.5 1.1 5 2.9 1.5-1.8 3-2.9 5-2.9 3.5 0 5.5 3.4 4.2 6.7-1.8 4.5-9.2 9-9.2 9z"/></svg>';
    const ICONO_CMP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    // ---------- Datos ----------
    function leer() {
      const v = U.leer(CLAVE, []);
      return Array.isArray(v) ? v.filter((id) => typeof id === 'string') : [];
    }
    const ids = () => leer().filter((id) => S.producto(id));
    const esta = (id) => leer().indexOf(id) !== -1;
    const precios = () => { const v = U.leer(CLAVE_PRECIOS, {}); return v && typeof v === 'object' ? v : {}; };

    function poner(id, si) {
      const p = S.producto(id);
      if (!p) return;
      const lista = leer().filter((x) => x !== id);
      const pr = precios();
      if (si) {
        lista.unshift(id);
        if (Number(p.precio) > 0) pr[id] = Number(p.precio);
      } else delete pr[id];
      const final = lista.slice(0, MAX);
      Object.keys(pr).forEach((k) => { if (final.indexOf(k) === -1) delete pr[k]; });
      U.guardar(CLAVE, final);
      U.guardar(CLAVE_PRECIOS, pr);
      refrescar();
    }

    function sumar(lista) {
      const actuales = leer();
      const pr = precios();
      const nuevos = lista.filter((id) => S.producto(id) && actuales.indexOf(id) === -1);
      nuevos.forEach((id) => { const p = S.producto(id); if (Number(p.precio) > 0) pr[id] = Number(p.precio); });
      U.guardar(CLAVE, nuevos.concat(actuales).slice(0, MAX));
      U.guardar(CLAVE_PRECIOS, pr);
      refrescar();
      return nuevos.length;
    }

    const linkLista = (lista) => location.href.split('#')[0] + '#/guardados?lista=' + lista.slice(0, MAX_LINK).map(encodeURIComponent).join(',');
    const comprable = (p) => p && S.disponible(p) && !S.aConsultar(p) && S.maximo(p) - window.Cart.cantidadDe(p.id) > 0;

    // ---------- Corazones ----------
    function estado(b) {
      const si = esta(b.dataset.nvGd);
      b.setAttribute('aria-pressed', String(si));
      b.classList.toggle('nv-gd-si', si);
      const t = b.querySelector('.nv-gd-texto');
      if (t) t.textContent = si ? 'Guardado' : 'Guardar';
    }

    function corazones(raiz) {
      if (!raiz) return;
      raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        try {
          if (t.querySelector(':scope > .nv-gd-cor')) return;
          const p = S.producto(t.dataset.id);
          if (!p) return;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'nv-gd-cor';
          b.dataset.nvGd = p.id;
          b.setAttribute('aria-label', 'Guardar ' + p.nombre);
          b.innerHTML = CORAZON;
          estado(b);
          t.appendChild(b);
        } catch (err) { /* una tarjeta rara no frena a las demás */ }
      });
    }

    function filaFicha(info) {
      let f = info.querySelector('.nv-acciones-ficha');
      if (!f) {
        f = document.createElement('div');
        f.className = 'nv-acciones-ficha';
        const c = info.querySelector('.ficha-compra');
        if (c) c.after(f); else info.appendChild(f);
      }
      return f;
    }

    function ficha(vista, id) {
      const info = vista.querySelector('.ficha-info');
      const p = S.producto(id);
      if (!info || !p || info.querySelector('.nv-gd-ficha')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nv-accion nv-gd-ficha';
      b.dataset.nvGd = p.id;
      b.innerHTML = CORAZON + '<span class="nv-gd-texto">Guardar</span>';
      estado(b);
      filaFicha(info).prepend(b);
    }

    function cabecera() {
      let a = document.querySelector('.nv-gd-cab');
      const n = ids().length;
      if (!a) {
        const carrito = document.getElementById('boton-carrito');
        if (!carrito) return;
        a = document.createElement('a');
        a.className = 'nv-gd-cab';
        a.href = '#/guardados';
        a.innerHTML = CORAZON + '<span class="nv-gd-num" aria-hidden="true"></span>';
        carrito.before(a);
      }
      a.hidden = !n;
      a.querySelector('.nv-gd-num').textContent = n > 99 ? '99+' : String(n);
      a.setAttribute('aria-label', 'Tus guardados: ' + n + (n === 1 ? ' producto' : ' productos'));
    }

    function refrescar() {
      document.querySelectorAll('[data-nv-gd]').forEach(estado);
      cabecera();
    }

    function latido(b) {
      if (reducir() || !b) return;
      b.classList.remove('nv-gd-late');
      void b.offsetWidth; // reinicia la animación
      b.classList.add('nv-gd-late');
    }

    // ---------- Carrito: "Guardar para después" ----------
    function carrito() {
      document.querySelectorAll('.linea[data-id] .linea-acciones').forEach((acc) => {
        if (acc.querySelector('.nv-gd-despues')) return;
        const id = acc.closest('.linea').dataset.id;
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'enlace-quitar nv-gd-despues';
        b.dataset.nvGdDespues = id;
        b.textContent = 'Guardar para después';
        acc.appendChild(b);
      });
    }
    let obsCarrito = null;
    function vigilarCarrito() {
      const panel = document.querySelector('.panel-lateral');
      if (!panel || obsCarrito) return;
      obsCarrito = new MutationObserver(U.debounce(carrito, 60));
      obsCarrito.observe(panel, { childList: true, subtree: true });
      carrito();
    }

    // ---------- Pantalla #/guardados ----------
    let vistaActual = null;
    let infoActual = null;
    let avisado = false;
    let eligiendo = false;
    let elegidos = [];

    function cambioPrecio(p) {
      const antes = Number(precios()[p.id]);
      const hoy = Number(p.precio);
      if (!(antes > 0) || !(hoy > 0) || antes === hoy) return '';
      const dif = Math.abs(hoy - antes);
      return hoy < antes
        ? `<p class="nv-gd-cambio nv-gd-bajo">Bajó ${esc(U.plata(dif))} desde que lo guardaste</p>`
        : `<p class="nv-gd-cambio">Subió ${esc(U.plata(dif))} desde que lo guardaste</p>`;
    }

    function textoWhatsapp(lista) {
      const lineas = lista.map((p) => `• ${p.nombre}${Number(p.precio) > 0 ? ' — ' + U.plata(p.precio) : ' — precio a consultar'}`);
      return `Hola ${S.config.tienda.nombre}! Tengo estos productos guardados:\n${lineas.join('\n')}\n¿Están disponibles? Mi lista: ${linkLista(lista.map((p) => p.id))}`;
    }

    function pantalla(vista, info) {
      vistaActual = vista;
      infoActual = info || {};
      const params = infoActual.params || new URLSearchParams();
      const compartida = params.get('lista');
      const ajena = compartida != null;
      const listaIds = ajena
        ? compartida.split(',').map((x) => { try { return decodeURIComponent(x); } catch (e) { return ''; } }).filter(Boolean).slice(0, MAX_LINK)
        : ids();
      const productos = listaIds.map((id) => S.producto(id)).filter(Boolean);
      const faltan = ajena ? listaIds.length - productos.length : 0;
      const paraCarrito = productos.filter(comprable);
      const total = paraCarrito.reduce((a, p) => a + Number(p.precio), 0);
      document.title = (ajena ? 'Lista compartida' : 'Tus guardados') + ' | ' + S.config.tienda.nombre;
      elegidos = elegidos.filter((id) => listaIds.indexOf(id) !== -1);

      if (!productos.length) {
        vista.innerHTML = `
          <section class="nv-gd-pantalla nv-gd-vacia">
            <div class="nv-gd-vacia-corazon" aria-hidden="true">${CORAZON}</div>
            <h1>${ajena ? 'Esta lista ya no tiene productos' : 'Todavía no guardaste nada'}</h1>
            <p>${ajena ? 'Los productos de ese link ya no están en la tienda.' : 'Tocá el corazón en cualquier producto y lo encontrás acá, con el precio de hoy.'}</p>
            <p class="nv-gd-nota">Se guarda solo en este celular, sin cuenta.</p>
            <div class="nv-gd-vacia-links"><a class="boton boton-primario" href="#/ofertas">Ver ofertas</a><a class="boton boton-secundario" href="#/todo">Ver todo</a></div>
          </section>`;
        return;
      }

      vista.innerHTML = `
        <nav class="migas" aria-label="Estás en"><ol><li><a href="#/">Inicio</a></li><li aria-current="page">${ajena ? 'Lista compartida' : 'Tus guardados'}</li></ol></nav>
        <section class="nv-gd-pantalla">
          <header class="nv-gd-cabeza">
            <div class="nv-gd-cabeza-icono" aria-hidden="true">${CORAZON}</div>
            <div>
              <p class="nv-gd-ojo">${ajena ? 'Te pasaron una lista' : 'Guardados'}</p>
              <h1>${ajena ? 'Una lista que te compartieron' : 'Tus guardados'}</h1>
              <p class="nv-gd-nota">${productos.length} ${productos.length === 1 ? 'producto' : 'productos'} · precios y stock de hoy${ajena ? '' : ' · se guarda solo en este celular, sin cuenta'}${faltan > 0 ? ` · ${faltan} ya no ${faltan === 1 ? 'está' : 'están'} en la tienda` : ''}</p>
            </div>
          </header>
          <div class="nv-gd-acciones">
            ${paraCarrito.length ? `<button type="button" class="boton boton-compra" data-nv-gd-accion="carrito">Agregar ${paraCarrito.length === 1 ? 'el disponible' : `los ${paraCarrito.length} disponibles`} · ${esc(U.plata(total))}</button>` : ''}
            ${ajena ? `<button type="button" class="boton boton-primario" data-nv-gd-accion="sumar">${CORAZON}Guardarlos en mi lista</button>` : ''}
            ${!ajena && productos.length > 1 ? `<button type="button" class="boton boton-secundario" data-nv-gd-accion="comparar" aria-pressed="${eligiendo}">${ICONO_CMP}${eligiendo ? 'Cancelar' : 'Comparar'}</button>` : ''}
            ${!ajena ? `<button type="button" class="boton boton-secundario" data-nv-gd-accion="compartir">Compartir la lista</button>` : ''}
            ${S.whatsapp('') ? `<a class="boton boton-wa" href="${esc(S.whatsapp(textoWhatsapp(productos)))}" target="_blank" rel="noopener">${window.Views && window.Views.iconoWa ? window.Views.iconoWa() : ''}Consultar por WhatsApp</a>` : ''}
          </div>
          ${eligiendo && !ajena ? `<div class="nv-gd-elegir-barra" role="status">
            <p>Elegí 2 o 3 para comparar <strong>${elegidos.length}/3</strong></p>
            <button type="button" class="boton boton-primario boton-chico" data-nv-gd-accion="ver-comparacion" ${elegidos.length < 2 ? 'disabled' : ''}>Ver comparación</button>
          </div>` : ''}
          <div class="nv-gd-grilla">${window.Views.grilla(productos)}</div>
          ${!ajena ? '<p class="nv-gd-pie"><button type="button" class="nv-gd-vaciar" data-nv-gd-accion="vaciar">Vaciar la lista</button></p>' : ''}
        </section>`;

      const grilla = vista.querySelector('.nv-gd-grilla');
      corazones(grilla);
      grilla.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        const p = S.producto(t.dataset.id);
        const pb = t.querySelector('.precio-bloque');
        if (!ajena && p && pb) pb.insertAdjacentHTML('afterend', cambioPrecio(p));
        if (eligiendo && !ajena && p) {
          const si = elegidos.indexOf(p.id) !== -1;
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'nv-gd-elegir';
          b.dataset.nvGdElegir = p.id;
          b.setAttribute('aria-pressed', String(si));
          b.setAttribute('aria-label', 'Comparar ' + p.nombre);
          b.disabled = !si && elegidos.length >= 3;
          b.innerHTML = `<span class="nv-gd-caja" aria-hidden="true"></span><span aria-hidden="true">Comparar</span>`;
          t.classList.toggle('nv-gd-elegida', si);
          const cuerpo = t.querySelector('.tarjeta-cuerpo');
          if (cuerpo) cuerpo.prepend(b);
        }
      });
      try { if (window.Movimiento) window.Movimiento.observar(grilla); } catch (e) { /* nada */ }
    }

    const redibujar = () => { if (vistaActual && vistaActual.isConnected) pantalla(vistaActual, infoActual); };

    async function compartir() {
      const url = linkLista(ids());
      const n = ids().length;
      try {
        if (navigator.share) {
          await navigator.share({ title: 'Mi lista de ' + S.config.tienda.nombre, text: `Mi lista de ${S.config.tienda.nombre} (${n} ${n === 1 ? 'producto' : 'productos'})`, url });
          return;
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
      try {
        await navigator.clipboard.writeText(url);
        U.aviso('Link de tu lista copiado. Pegalo donde quieras.');
      } catch (err) {
        window.prompt('Copiá el link de tu lista:', url);
      }
    }

    // ---------- Clics ----------
    document.addEventListener('click', (e) => {
      try {
        const cor = e.target.closest('[data-nv-gd]');
        if (cor) {
          e.preventDefault();
          const id = cor.dataset.nvGd;
          const si = !esta(id);
          const p = S.producto(id);
          poner(id, si);
          if (si) latido(cor);
          const enPantalla = vistaActual && vistaActual.isConnected && vistaActual.contains(cor) && !(infoActual.params && infoActual.params.get('lista') != null);
          if (enPantalla && !si) {
            redibujar();
            U.aviso('Lo sacaste de tus guardados', { accion: { texto: 'Deshacer', fn: () => { poner(id, true); redibujar(); } } });
          } else if (si && p) {
            const cab = document.querySelector('.nv-gd-cab');
            latido(cab);
            if (!avisado) {
              avisado = true;
              U.aviso('Guardado. Tu lista está en el corazón de arriba', { accion: { texto: 'Ver', fn: () => { location.hash = '#/guardados'; } } });
            }
          }
          return;
        }
        const desp = e.target.closest('[data-nv-gd-despues]');
        if (desp) {
          const id = desp.dataset.nvGdDespues;
          poner(id, true);
          window.Cart.quitar(id);
          // El carrito ya muestra "Quitaste… Deshacer": se cambia ese texto para no apilar dos avisos
          const t = document.querySelector('#avisos .aviso:last-child > span');
          const p = S.producto(id);
          if (t) t.textContent = `${p ? p.nombre : 'El producto'} quedó en tus guardados.`;
          else U.aviso('Quedó en tus guardados');
          return;
        }
        const el = e.target.closest('[data-nv-gd-elegir]');
        if (el) {
          const id = el.dataset.nvGdElegir;
          const i = elegidos.indexOf(id);
          if (i === -1 && elegidos.length < 3) elegidos.push(id); else if (i !== -1) elegidos.splice(i, 1);
          const y = window.scrollY;
          redibujar();
          window.scrollTo(0, y);
          const b = document.querySelector(`[data-nv-gd-elegir="${CSS.escape(id)}"]`);
          if (b) b.focus({ preventScroll: true });
          return;
        }
        const acc = e.target.closest('[data-nv-gd-accion]');
        if (!acc) return;
        const que = acc.dataset.nvGdAccion;
        const params = (infoActual && infoActual.params) || new URLSearchParams();
        const ajena = params.get('lista') != null;
        const listaIds = ajena ? params.get('lista').split(',').map((x) => { try { return decodeURIComponent(x); } catch (err) { return ''; } }) : ids();
        const productos = listaIds.map((id) => S.producto(id)).filter(Boolean);
        if (que === 'carrito') {
          const lista = productos.filter(comprable);
          lista.forEach((p, i) => window.Cart.agregar(p.id, 1, { silencioso: i < lista.length - 1 }));
          redibujar();
        } else if (que === 'sumar') {
          const n = sumar(productos.map((p) => p.id));
          U.aviso(n ? `Sumaste ${n} ${n === 1 ? 'producto' : 'productos'} a tus guardados` : 'Ya los tenías a todos guardados', { accion: { texto: 'Ver', fn: () => { location.hash = '#/guardados'; } } });
        } else if (que === 'compartir') compartir();
        else if (que === 'comparar') {
          eligiendo = !eligiendo;
          elegidos = eligiendo ? elegidos : [];
          redibujar();
          const b = document.querySelector('[data-nv-gd-accion="comparar"]');
          if (b) b.focus({ preventScroll: true });
        } else if (que === 'ver-comparacion' && elegidos.length >= 2) {
          U.guardar('nv-comparar', elegidos.slice(0, 3));
          eligiendo = false;
          elegidos = [];
          location.hash = '#/comparar';
        } else if (que === 'vaciar') {
          const antes = leer();
          const prAntes = precios();
          U.guardar(CLAVE, []);
          U.guardar(CLAVE_PRECIOS, {});
          refrescar();
          redibujar();
          U.aviso('Vaciaste tu lista', { accion: { texto: 'Deshacer', fn: () => { U.guardar(CLAVE, antes); U.guardar(CLAVE_PRECIOS, prAntes); refrescar(); redibujar(); } } });
        }
      } catch (err) { console.warn('Guardados:', err); }
    });

    // Tarjetas que aparecen después (filtros, "ver más", filas que se dibujan tarde)
    let obs = null;
    const raiz = () => document.getElementById('contenido');
    function vigilar(si) {
      if (si && !obs && raiz()) {
        obs = new MutationObserver(U.debounce(() => { try { corazones(raiz()); } catch (err) { /* nada */ } }, 120));
        obs.observe(raiz(), { childList: true, subtree: true });
      } else if (!si && obs) { obs.disconnect(); obs = null; }
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.guardados = {
      vista(d) {
        try {
          const p0 = (d && d.partes && d.partes[0]) || '';
          const vale = RUTAS.indexOf(p0) !== -1;
          cabecera();
          vigilarCarrito();
          vigilar(vale);
          if (p0 !== 'guardados') { eligiendo = false; elegidos = []; }
          if (!vale || !d.vista) return;
          corazones(d.vista);
          if (p0 === 'p' && d.partes[1]) ficha(d.vista, d.partes[1]);
        } catch (err) { console.warn('Guardados:', err); }
      },
      pantalla(vista, info) {
        try { pantalla(vista, info); } catch (err) { console.warn('Guardados:', err); vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir tus guardados</h1><p>Probá de nuevo en un rato.</p></section>'; }
      },
      ids,
      esta
    };
    // Otras pestañas del mismo celular
    window.addEventListener('storage', (e) => { if (e.key === 'hivetronic:' + CLAVE) { refrescar(); redibujar(); } });
  } catch (err) { console.warn('Guardados:', err); }
})();
