/* app.js — Arranque, navegación por # y acciones globales */
(function () {
  'use strict';
  const { $, esc, aviso, bloquearScroll } = window.U;
  const S = window.Store;

  // ---------- Router ----------
  function rutaActual() {
    const h = location.hash.replace(/^#/, '') || '/';
    const [ruta, qs] = h.split('?');
    return { ruta: ruta || '/', partes: ruta.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(qs || '') };
  }

  let rutaAnterior = null;
  function render() {
    const { ruta, partes, params } = rutaActual();
    // Cada pantalla recibe un contenedor nuevo (así no se acumulan eventos)
    if (window.Max) window.Max.antes();
    if (window.Lab) window.Lab.salir();
    const viejo = $('#vista');
    const vista = document.createElement('div');
    vista.id = 'vista';
    viejo.replaceWith(vista);
    document.body.classList.remove('en-admin');
    cerrarHojas();

    const [p0, p1] = partes;
    if (!p0) {
      document.title = `${S.config.tienda.nombre} | ${S.config.tienda.eslogan}`;
      window.Views.inicio(vista);
    } else if (p0 === 'c') window.Views.catalogo(vista, { tipo: 'categoria', id: p1, params, ruta });
    else if (p0 === 'buscar') window.Views.catalogo(vista, { tipo: 'busqueda', params, ruta });
    else if (p0 === 'ofertas') window.Views.catalogo(vista, { tipo: 'ofertas', params, ruta });
    else if (p0 === 'todo') window.Views.catalogo(vista, { tipo: 'todo', params, ruta });
    else if (p0 === 'p') window.Views.producto(vista, p1);
    else if (p0 === 'checkout') window.Checkout.render(vista, p1);
    else if (p0 === 'pedido') window.Views.pedidoConfirmado(vista, p1);
    else if (p0 === 'ayuda') window.Views.ayuda(vista);
    else if (p0 === 'arrepentimiento') window.Views.arrepentimiento(vista);
    else if (p0 === 'black' && window.Max) window.Max.black(vista);
    else if (p0 === 'lab' && window.Lab) window.Lab.vista(vista, { params });
    else if (p0 === 'admin' && window.Admin) window.Admin.render(vista, p1, params.get('editar'));
    else if (window.Novedades && window.Novedades.rutas && typeof window.Novedades.rutas[p0] === 'function') window.Novedades.rutas[p0](vista, { partes, params, ruta });
    else window.Views.noEncontrado(vista);

    window.Views.nav();
    if (window.Max) window.Max.despues(vista);
    try { document.dispatchEvent(new CustomEvent('hivetronic:vista', { detail: { ruta, partes, params, vista } })); } catch (e) { console.warn(e); }
    // Volver arriba al cambiar de pantalla (no al cambiar filtros de la misma)
    const base = ruta;
    if (base !== rutaAnterior) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    rutaAnterior = base;
    // Llevar el foco al contenido para lectores de pantalla
    const h1 = vista.querySelector('h1');
    if (h1 && document.activeElement === document.body) {
      h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
    }
  }

  function cerrarHojas() {
    const hoja = $('#hoja-filtros');
    if (hoja) hoja.hidden = true;
    if (window.CartPanel.abierto) window.CartPanel.cerrar();
    bloquearScroll(false);
  }

  // ---------- Cantidades en tarjetas, ficha y carrito ----------
  function cantidadDe(contenedor) {
    const input = contenedor && contenedor.querySelector('.selector input');
    return input ? Math.max(1, Math.round(Number(input.value)) || 1) : 1;
  }

  function cambiarSelector(sel, delta) {
    const input = sel.querySelector('input');
    const max = Number(input.max) || 1;
    let v = Math.round(Number(input.value)) || 1;
    v = Math.min(max, Math.max(sel.dataset.contexto === 'carrito' ? 0 : 1, v + delta));
    input.value = v;
    actualizarBotonesSelector(sel);
    if (sel.dataset.contexto === 'carrito') {
      const id = sel.closest('[data-id]').dataset.id;
      window.Cart.cambiar(id, v);
    }
  }

  function actualizarBotonesSelector(sel) {
    const input = sel.querySelector('input');
    const v = Number(input.value);
    const [menos, mas] = sel.querySelectorAll('button');
    if (sel.dataset.contexto !== 'carrito') menos.disabled = v <= 1;
    mas.disabled = v >= Number(input.max);
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-accion]');
    if (!el) return;
    const accion = el.dataset.accion;

    if (accion === 'menos' || accion === 'mas') {
      e.preventDefault();
      cambiarSelector(el.closest('.selector'), accion === 'mas' ? 1 : -1);
      return;
    }
    if (accion === 'agregar' || accion === 'comprar-ahora') {
      const id = el.dataset.id;
      const cont = el.closest('.tarjeta, .ficha-botones');
      const n = window.Cart.agregar(id, cantidadDe(cont), { silencioso: accion === 'comprar-ahora' });
      if (accion === 'comprar-ahora' && n) location.hash = '#/checkout';
      else if (n) refrescarProducto(id);
      return;
    }
    if (accion === 'agregar-rapido') {
      window.Cart.agregar(el.dataset.id, 1);
      return;
    }
    if (accion === 'agregar-combo') {
      const ids = [...document.querySelectorAll('[data-combo]:checked')].map((c) => c.value);
      let total = 0;
      ids.forEach((id, i) => (total += window.Cart.agregar(id, 1, { silencioso: i < ids.length - 1 })));
      return;
    }
    if (accion === 'quitar') return window.Cart.quitar(el.dataset.id);
    if (accion === 'abrir-carrito') return window.CartPanel.abrir();
    if (accion === 'cerrar-carrito') {
      if (el.tagName !== 'A') e.preventDefault();
      return window.CartPanel.cerrar();
    }
    if (accion === 'quitar-cupon') return window.Cart.quitarCupon();
    if (accion === 'abrir-filtros') {
      const hoja = $('#hoja-filtros');
      hoja.hidden = false;
      bloquearScroll(true);
      requestAnimationFrame(() => hoja.classList.add('abierta'));
      hoja.querySelector('.panel-cerrar').focus();
      return;
    }
    if (accion === 'cerrar-filtros') {
      const hoja = $('#hoja-filtros');
      hoja.classList.remove('abierta');
      bloquearScroll(false);
      setTimeout(() => (hoja.hidden = true), 220);
      return;
    }
  });

  // Escribir la cantidad a mano
  document.addEventListener('change', (e) => {
    const input = e.target.closest('.selector input');
    if (!input) return;
    const sel = input.closest('.selector');
    const max = Number(input.max) || 1;
    let v = Math.round(Number(input.value)) || 1;
    if (v > max) aviso(`Hay ${max} ${max === 1 ? 'unidad disponible' : 'unidades disponibles'}.`, { tipo: 'error' });
    v = Math.min(max, Math.max(1, v));
    input.value = v;
    actualizarBotonesSelector(sel);
    if (sel.dataset.contexto === 'carrito') window.Cart.cambiar(sel.closest('[data-id]').dataset.id, v);
  });

  // Cupón (carrito y checkout)
  document.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-form="cupon"]');
    if (!f) return;
    e.preventDefault();
    const codigo = f.codigo.value.trim();
    const error = f.querySelector('.cupon-error');
    if (!codigo) {
      error.textContent = 'Escribí el código del cupón.';
      return;
    }
    const r = window.Cart.aplicarCupon(codigo);
    if (r && r.valido) aviso(`Cupón ${r.codigo} aplicado: ${r.mensaje}.`);
    else {
      error.textContent = r ? r.mensaje : 'Ese cupón no existe.';
      f.codigo.setAttribute('aria-invalid', 'true');
      f.codigo.select();
    }
  });

  // Teclado: Escape cierra paneles
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (window.CartPanel.abierto) window.CartPanel.cerrar();
    const hoja = $('#hoja-filtros');
    if (hoja && !hoja.hidden) hoja.querySelector('[data-accion="cerrar-filtros"]').click();
  });

  // Después de agregar, actualizar el estado de los botones de ese producto en pantalla
  function refrescarProducto(id) {
    const p = S.producto(id);
    if (!p) return;
    const restante = S.maximo(p) - window.Cart.cantidadDe(id);
    document.querySelectorAll(`.tarjeta[data-id="${CSS.escape(id)}"]`).forEach((t) => {
      const input = t.querySelector('.selector input');
      const b = t.querySelector('[data-accion="agregar"]');
      if (input) {
        input.max = Math.max(1, restante);
        input.value = 1;
        actualizarBotonesSelector(input.closest('.selector'));
      }
      if (b && restante <= 0) {
        b.disabled = true;
        b.textContent = 'En tu carrito';
      }
    });
    const ficha = document.querySelector(`.ficha-botones[data-id="${CSS.escape(id)}"]`);
    if (ficha) {
      const input = ficha.querySelector('.selector input');
      input.max = Math.max(1, restante);
      input.value = 1;
      actualizarBotonesSelector(input.closest('.selector'));
      const det = document.querySelector('.stock-detalle');
      if (det) det.textContent = `(${p.stock} disponibles, ${window.Cart.cantidadDe(id)} en tu carrito)`;
      if (restante <= 0) ficha.querySelectorAll('[data-accion="agregar"], [data-accion="comprar-ahora"]').forEach((b) => (b.disabled = true));
    }
  }

  // ---------- Arranque ----------
  async function iniciar() {
    try {
      await S.iniciar();
    } catch (e) {
      $('#vista').innerHTML = `<section class="sin-resultados pagina-404"><h1>No pudimos abrir la tienda</h1><p>${esc(e.message)}</p></section>`;
      document.body.classList.add('listo');
      return;
    }
    pintarDatosTienda();
    S.on(pintarDatosTienda);
    if (S.modo === 'demo' && !window.TIENDA_PUBLICA) {
      const b = $('#banda-demo');
      if (b) b.hidden = false;
    }

    window.Cart.sanear();
    window.Cart._cambio();
    window.Views.iniciarBuscador();
    S.on(() => {
      // Si el catálogo cambia (por ejemplo desde el panel), redibujar la pantalla actual
      if (!document.body.classList.contains('en-admin')) render();
    });
    window.addEventListener('hashchange', () => (window.Movimiento ? window.Movimiento.transicion(render) : render()));
    render();
    document.body.classList.add('listo');
  }

  /** Datos de contacto en encabezado, pie y botón flotante (se actualizan si cambian en el panel) */
  function pintarDatosTienda() {
    const t = S.config.tienda;
    const ent = S.config.entregas || {};
    document.querySelectorAll('[data-tienda="nombre"]').forEach((el) => (el.textContent = t.nombre));
    const avisoTop = $('#aviso-superior');
    if (avisoTop) avisoTop.innerHTML = (t.aviso || '').split('·').filter((x) => x.trim()).map((x) => `<span>${esc(x.trim())}</span>`).join('');
    const wa = S.whatsapp(`Hola ${t.nombre}! `);
    const pie = $('#pie-contacto');
    if (pie) {
      pie.innerHTML = `
        ${wa ? `<li><a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp ${esc(t.whatsapp)}</a></li>` : ''}
        ${t.email ? `<li><a href="mailto:${esc(t.email)}">${esc(t.email)}</a></li>` : ''}
        ${ent.deposito ? `<li>Depósito: ${esc(ent.deposito.direccion)}</li>` : ''}
        ${t.horario ? `<li>${esc(t.horario)}</li>` : ''}
        ${t.instagram ? `<li><a href="https://www.instagram.com/${encodeURIComponent(t.instagram)}/" target="_blank" rel="noopener">Instagram @${esc(t.instagram)}</a></li>` : ''}
        ${t.tiktok ? `<li><a href="https://www.tiktok.com/@${encodeURIComponent(t.tiktok)}" target="_blank" rel="noopener">TikTok @${esc(t.tiktok)}</a></li>` : ''}`;
    }
    const flotante = $('#wa-flotante');
    if (flotante) {
      flotante.hidden = !wa;
      if (wa) flotante.href = wa;
    }
    const cabWa = $('#cab-wa');
    if (cabWa) {
      cabWa.hidden = !wa;
      if (wa) {
        cabWa.href = wa;
        cabWa.querySelector('span').textContent = t.whatsapp;
      }
    }
    document.querySelector('meta[name="description"]') &&
      document.querySelector('meta[name="description"]').setAttribute('content', `${t.nombre}: ${t.eslogan}. Parlantes, auriculares, secadores, cargadores, cables y más. ${t.zona || ''}`);
  }

  window.App = { render };
  document.addEventListener('DOMContentLoaded', iniciar);
})();
