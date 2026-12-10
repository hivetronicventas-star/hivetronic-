/* cart.js — Carrito: estado, cálculo en vivo y panel lateral */
(function () {
  'use strict';
  const { $, esc, plata, leer, guardar, aviso, bloquearScroll } = window.U;
  const S = window.Store;

  const Cart = {
    items: leer('carrito', []), // [{ id, cantidad }]
    cupon: leer('cupon', ''),
    _escuchas: new Set(),
    ultimoAgregado: null,

    on(fn) {
      this._escuchas.add(fn);
    },
    _cambio() {
      guardar('carrito', this.items);
      guardar('cupon', this.cupon);
      this._escuchas.forEach((fn) => fn());
    },

    cantidadDe(id) {
      const it = this.items.find((x) => x.id === id);
      return it ? it.cantidad : 0;
    },
    unidades() {
      return this.items.reduce((a, x) => a + x.cantidad, 0);
    },
    lineas() {
      return this.items.map((x) => ({ producto: S.producto(x.id), cantidad: x.cantidad })).filter((l) => l.producto);
    },
    totales(opciones) {
      return window.Pricing.calcularTotales(S.config, this.lineas(), Object.assign({ cupon: this.cupon }, opciones || {}));
    },

    /** Agrega respetando el stock. Devuelve cuántas unidades se sumaron. */
    agregar(id, cantidad, opciones) {
      const op = opciones || {};
      const p = S.producto(id);
      if (!p) return 0;
      if (S.aConsultar(p)) {
        const wa = S.whatsapp(S.textoConsulta(p));
        aviso('Este producto tiene precio a consultar.', wa ? { tipo: 'info', accion: { texto: 'Consultar', fn: () => window.open(wa, '_blank', 'noopener') } } : { tipo: 'info' });
        return 0;
      }
      const actual = this.cantidadDe(id);
      const max = S.maximo(p);
      const disponible = Math.max(0, max - actual);
      const sumar = Math.min(Math.max(1, Math.round(cantidad) || 1), disponible);
      if (!sumar) {
        aviso(max === 0 ? 'Este producto está sin stock.' : `Ya tenés en el carrito todo lo disponible (${max}).`, { tipo: 'error' });
        return 0;
      }
      if (actual) this.items.find((x) => x.id === id).cantidad += sumar;
      else this.items.push({ id, cantidad: sumar });
      if (sumar < cantidad) aviso(`Sumamos ${sumar}: es todo el stock que queda.`, { tipo: 'error' });
      this.ultimoAgregado = id;
      this._cambio();
      if (!op.silencioso) Panel.abrir();
      return sumar;
    },

    cambiar(id, cantidad) {
      const p = S.producto(id);
      const it = this.items.find((x) => x.id === id);
      if (!it || !p) return;
      const n = Math.round(cantidad);
      if (n <= 0) return this.quitar(id);
      const max = S.maximo(p);
      if (n > max) aviso(`Hay ${max} unidades disponibles.`, { tipo: 'error' });
      it.cantidad = Math.min(n, max);
      this._cambio();
    },

    quitar(id) {
      const i = this.items.findIndex((x) => x.id === id);
      if (i < 0) return;
      const [quitado] = this.items.splice(i, 1);
      const p = S.producto(id);
      this._cambio();
      aviso(`Quitaste ${p ? p.nombre : 'un producto'}.`, {
        accion: {
          texto: 'Deshacer',
          fn: () => {
            this.items.splice(i, 0, quitado);
            this._cambio();
          }
        }
      });
    },

    vaciar() {
      this.items = [];
      this.cupon = '';
      this._cambio();
    },

    aplicarCupon(codigo) {
      const t = this.totales();
      const r = window.Pricing.validarCupon(S.config, codigo, t.subtotal);
      if (r && r.valido) {
        this.cupon = r.codigo;
        this._cambio();
      }
      return r;
    },
    quitarCupon() {
      this.cupon = '';
      this._cambio();
    },

    /** Ajusta el carrito si cambió el stock o se borró un producto */
    sanear() {
      let ajustado = false;
      this.items = this.items.filter((x) => {
        const p = S.producto(x.id);
        if (!p || !S.disponible(p) || S.aConsultar(p)) {
          ajustado = true;
          return false;
        }
        if (x.cantidad > S.maximo(p)) {
          x.cantidad = S.maximo(p);
          ajustado = true;
        }
        return true;
      });
      if (ajustado) {
        this._cambio();
        aviso('Actualizamos tu carrito porque cambió el stock de algunos productos.', { tipo: 'info', ms: 5000 });
      }
    }
  };

  // ---------- Panel lateral ----------
  const Panel = {
    abierto: false,
    abrir() {
      const el = $('#carrito');
      this.abierto = true;
      this.render();
      el.hidden = false;
      requestAnimationFrame(() => el.classList.add('abierto'));
      bloquearScroll(true);
      setTimeout(() => {
        const f = el.querySelector('.panel-cerrar');
        f && f.focus();
      }, 50);
    },
    cerrar() {
      const el = $('#carrito');
      this.abierto = false;
      el.classList.remove('abierto');
      bloquearScroll(false);
      setTimeout(() => {
        if (!this.abierto) el.hidden = true;
      }, 260);
      Cart.ultimoAgregado = null;
      const boton = $('#boton-carrito');
      boton && boton.focus();
    },

    render() {
      const el = $('#carrito .panel-contenido');
      if (!el) return;
      const lineas = Cart.lineas();
      if (!lineas.length) {
        el.innerHTML = `
          <div class="vacio">
            ${window.Art.svg({ tipo: 'cable', color: '#D9D7E6', acento: '#B9B5CC', puntas: ['usb-c', 'usb-c'] }, { clase: 'vacio-arte' })}
            <h3>Tu carrito está vacío</h3>
            <p>Mirá las ofertas de la semana o buscá lo que necesitás.</p>
            <a class="boton boton-primario" href="#/ofertas" data-accion="cerrar-carrito">Ver ofertas</a>
          </div>`;
        return;
      }
      const t = Cart.totales();
      const ultimo = Cart.ultimoAgregado && S.producto(Cart.ultimoAgregado);
      const sugeridos = ultimo
        ? S.recomendaciones(ultimo, 6, Cart.items.map((x) => x.id)).filter((p) => S.disponible(p) && !S.aConsultar(p)).slice(0, 2)
        : [];
      const faltaGratis = t.faltaEnvioGratis;

      el.innerHTML = `
        ${ultimo ? `<p class="agregado-ok" role="status"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>Agregaste ${esc(ultimo.nombre)}</p>` : ''}
        ${t.hayEnvioGratis ? `
        <div class="envio-progreso ${faltaGratis ? '' : 'listo'}">
          <p>${faltaGratis ? `Te faltan <strong>${plata(faltaGratis)}</strong> para el envío gratis` : '<strong>¡Tenés envío gratis!</strong>'}</p>
          <div class="barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(t.progresoEnvioGratis * 100)}" aria-label="Progreso hacia el envío gratis"><span style="width:${Math.round(t.progresoEnvioGratis * 100)}%"></span></div>
        </div>` : ''}
        <ul class="lineas">
          ${lineas
            .map(({ producto: p, cantidad }) => `
            <li class="linea" data-id="${esc(p.id)}">
              <a class="linea-img" href="#/p/${encodeURIComponent(p.id)}" data-accion="cerrar-carrito">${window.Art.producto(p)}</a>
              <div class="linea-info">
                <a class="linea-nombre" href="#/p/${encodeURIComponent(p.id)}" data-accion="cerrar-carrito">${esc(p.nombre)}</a>
                <span class="linea-unitario">${plata(p.precio)} c/u${p.stock != null && p.stock <= 5 ? ` <em>Quedan ${p.stock}</em>` : ''}</span>
                <div class="linea-acciones">
                  ${Views.selector(cantidad, S.maximo(p), 'carrito')}
                  <button type="button" class="enlace-quitar" data-accion="quitar" data-id="${esc(p.id)}">Quitar</button>
                </div>
              </div>
              <strong class="linea-total">${plata(p.precio * cantidad)}</strong>
            </li>`)
            .join('')}
        </ul>
        ${sugeridos.length ? `
          <section class="sugeridos" aria-label="Para sumar a tu compra">
            <h4>Suele comprarse junto</h4>
            ${sugeridos.map((p) => `
              <div class="sugerido">
                <a href="#/p/${encodeURIComponent(p.id)}" data-accion="cerrar-carrito" class="sugerido-img">${window.Art.producto(p)}</a>
                <div><a href="#/p/${encodeURIComponent(p.id)}" data-accion="cerrar-carrito" class="sugerido-nombre">${esc(p.nombre)}</a><span class="sugerido-precio">${plata(p.precio)}</span></div>
                <button type="button" class="boton boton-chico boton-secundario" data-accion="agregar-rapido" data-id="${esc(p.id)}" aria-label="Sumar ${esc(p.nombre)}">Sumar</button>
              </div>`).join('')}
          </section>` : ''}
        ${!(S.config.cupones || []).length && !Cart.cupon ? '' : `<form class="cupon" data-form="cupon" novalidate>
          ${Cart.cupon
            ? `<p class="cupon-activo"><span>Cupón <strong>${esc(Cart.cupon)}</strong> aplicado</span><button type="button" class="enlace-quitar" data-accion="quitar-cupon">Quitar</button></p>`
            : `<label for="cupon-input">¿Tenés un cupón?</label>
               <div class="cupon-fila"><input id="cupon-input" name="codigo" autocomplete="off" placeholder="Código" maxlength="20"><button class="boton boton-secundario" type="submit">Aplicar</button></div>
               <p class="cupon-error" aria-live="polite"></p>`}
        </form>`}
        <dl class="resumen">
          <div><dt>Subtotal (${t.unidades} ${t.unidades === 1 ? 'producto' : 'productos'})</dt><dd>${plata(t.subtotal)}</dd></div>
          ${t.ahorroOfertas ? `<div class="ahorro"><dt>Ahorrás en ofertas</dt><dd>${plata(t.ahorroOfertas)}</dd></div>` : ''}
          ${t.descuentoCupon ? `<div class="ahorro"><dt>Cupón ${esc(t.cupon.codigo)}</dt><dd>− ${plata(t.descuentoCupon)}</dd></div>` : ''}
          <div><dt>Entrega</dt><dd>${t.hayEnvioGratis && !faltaGratis ? '<span class="gratis">Envío gratis</span>' : 'Se elige en el próximo paso'}</dd></div>
        </dl>
        <div class="panel-acciones">
          <dl class="resumen"><div class="total"><dt>Total</dt><dd>${plata(t.subtotal - t.descuentoCupon)}</dd></div></dl>
          <p class="resumen-cuotas">${cuotasTexto(t)}</p>
          <a class="boton boton-compra boton-grande" href="#/checkout" data-accion="cerrar-carrito">Finalizar compra</a>
          <button type="button" class="boton boton-fantasma" data-accion="cerrar-carrito">Seguir comprando</button>
        </div>`;
    }
  };

  function cuotasTexto(t) {
    const mejor = t.planCuotas.filter((c) => c.sinInteres).pop();
    if (mejor && mejor.n > 1) return `Hasta <strong>${mejor.n} cuotas sin interés</strong> de ${plata(mejor.valorCuota)}`;
    const transf = (S.config.pagos.metodos || []).find((m) => m.id === 'transferencia' && m.descuento > 0);
    if (transf) return `Con transferencia pagás ${plata(Math.round((t.subtotal - t.descuentoCupon) * (1 - transf.descuento)))}`;
    return 'Efectivo, transferencia o tarjeta';
  }

  // Actualizar contador del header y panel cuando cambia el carrito
  Cart.on(() => {
    const n = Cart.unidades();
    const badge = $('#contador-carrito');
    if (badge) {
      badge.textContent = n;
      badge.hidden = n === 0;
      badge.classList.remove('salto');
      void badge.offsetWidth;
      badge.classList.add('salto');
    }
    const boton = $('#boton-carrito');
    boton && boton.setAttribute('aria-label', `Carrito, ${n} ${n === 1 ? 'producto' : 'productos'}`);
    if (Panel.abierto) Panel.render();
  });

  window.Cart = Cart;
  window.CartPanel = Panel;
})();
