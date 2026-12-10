/* checkout.js — Finalizar compra en 4 pasos con resumen calculado en vivo */
(function () {
  'use strict';
  const { $, $$, esc, plata, leer, guardar, aviso } = window.U;
  const S = window.Store;

  const PASOS = [
    { id: 'datos', titulo: 'Tus datos' },
    { id: 'entrega', titulo: 'Entrega' },
    { id: 'pago', titulo: 'Pago' },
    { id: 'revisar', titulo: 'Confirmar' }
  ];

  const PROVINCIAS = ['Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'];

  // Estado del checkout (se guarda en el navegador para no perder lo escrito)
  const guardado = leer('checkout', {});
  const estado = {
    comprador: Object.assign({ nombre: '', email: '', telefono: '', dni: '' }, guardado.comprador),
    entrega: Object.assign({ modo: '', cp: '', express: false, punto: '', referencia: '' }, guardado.entrega),
    pago: Object.assign({ metodo: '', cuotas: 1 }, guardado.pago),
    notas: guardado.notas || ''
  };
  estado.entrega.direccion = Object.assign({ calle: '', numero: '', piso: '', localidad: '', provincia: '' }, (guardado.entrega || {}).direccion);
  let enviando = false;
  let refrescarActual = null;

  const persistir = () => guardar('checkout', estado);

  function totales() {
    return window.Cart.totales({
      entrega: { modo: estado.entrega.modo, cp: estado.entrega.cp, express: estado.entrega.express, punto: estado.entrega.punto },
      pago: { metodo: estado.pago.metodo, cuotas: estado.pago.cuotas }
    });
  }

  const metodos = () => S.config.pagos.metodos || [];
  const ent = () => S.config.entregas || {};

  // ---------- Validaciones ----------
  function erroresPaso(paso) {
    const e = {};
    if (paso === 'datos') {
      const c = estado.comprador;
      if (c.nombre.trim().split(/\s+/).length < 2) e.nombre = 'Escribí tu nombre y apellido.';
      if (c.telefono.replace(/\D/g, '').length < 8) e.telefono = 'Dejanos un celular con código de área (al menos 8 números).';
      if (c.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email.trim())) e.email = 'Revisá el email: tiene que ser como nombre@correo.com.';
      if (!c.email.trim()) e.email = 'Dejanos un email para mandarte el resumen.';
    }
    if (paso === 'entrega') {
      const en = estado.entrega;
      if (!en.modo) e.modo = 'Elegí cómo querés recibir tu compra.';
      if (en.modo === 'encuentro' && !en.punto) e.punto = 'Elegí la zona del punto de encuentro.';
      if (en.modo === 'envio') {
        const t = totales();
        if (!en.cp) e.cp = 'Ingresá tu código postal.';
        else if (t.envio.error && !en.express) e.cp = t.envio.error;
        else if (t.envio.error) e.express = t.envio.error;
        const d = en.direccion;
        if (!d.calle.trim()) e.calle = 'Falta la calle.';
        if (!d.numero.trim()) e.numero = 'Falta la altura.';
        if (!d.localidad.trim()) e.localidad = 'Falta la localidad.';
        if (!d.provincia) e.provincia = 'Elegí la provincia.';
      }
    }
    if (paso === 'pago') {
      const m = metodos().find((x) => x.id === estado.pago.metodo);
      if (!m) e.metodo = 'Elegí cómo vas a pagar.';
      else if (m.soloRetiro && estado.entrega.modo === 'envio') e.metodo = `${m.nombre} solo está disponible si retirás o en el punto de encuentro.`;
    }
    return e;
  }

  function primerPasoIncompleto() {
    for (const p of PASOS.slice(0, 3)) if (Object.keys(erroresPaso(p.id)).length) return p.id;
    return null;
  }

  // ---------- Render ----------
  function render(main, pasoPedido) {
    if (!window.Cart.lineas().length) {
      document.title = `Carrito vacío | ${S.config.tienda.nombre}`;
      main.innerHTML = `<section class="sin-resultados pagina-404">
        ${window.Art.svg({ tipo: 'cable', color: '#D9D7E6', acento: '#B9B5CC', puntas: ['usb-c', 'usb-c'] }, { clase: 'vacio-arte' })}
        <h1>No hay nada para confirmar todavía</h1><p>Sumá productos al carrito y volvé acá para finalizar la compra.</p>
        <a class="boton boton-primario" href="#/">Ir a la tienda</a></section>`;
      return;
    }
    let paso = PASOS.some((p) => p.id === pasoPedido) ? pasoPedido : 'datos';
    const indicePedido = PASOS.findIndex((p) => p.id === paso);
    for (let i = 0; i < indicePedido; i++) {
      if (Object.keys(erroresPaso(PASOS[i].id)).length) {
        paso = PASOS[i].id;
        break;
      }
    }
    if (paso !== pasoPedido) history.replaceState(null, '', `#/checkout/${paso}`);
    document.title = `Finalizar compra | ${S.config.tienda.nombre}`;
    const indice = PASOS.findIndex((p) => p.id === paso);

    main.innerHTML = `
      <div class="checkout">
        <header class="checkout-cabecera">
          <h1>Finalizar compra</h1>
          <ol class="pasos">
            ${PASOS.map((p, i) => `<li class="${i < indice ? 'hecho' : i === indice ? 'actual' : ''}" ${i === indice ? 'aria-current="step"' : ''}>
              ${i < indice ? `<a href="#/checkout/${p.id}"><span class="paso-num">${i + 1}</span>${p.titulo}</a>` : `<span><span class="paso-num">${i + 1}</span>${p.titulo}</span>`}
            </li>`).join('')}
          </ol>
        </header>
        <div class="checkout-cuerpo">
          <form class="checkout-form" id="form-checkout" novalidate>
            <div class="errores-generales" role="alert" hidden></div>
            ${({ datos: pasoDatos, entrega: pasoEntrega, pago: pasoPago, revisar: pasoRevisar })[paso]()}
            <div class="checkout-navegacion">
              ${indice > 0 ? `<a class="boton boton-fantasma" href="#/checkout/${PASOS[indice - 1].id}">Volver</a>` : '<a class="boton boton-fantasma" href="#/">Seguir comprando</a>'}
              <button type="submit" class="boton ${paso === 'revisar' ? 'boton-compra' : 'boton-primario'} boton-grande">${paso === 'revisar' ? 'Confirmar pedido' : 'Continuar'}</button>
            </div>
          </form>
          <aside class="checkout-resumen" aria-label="Resumen de tu compra"></aside>
        </div>
      </div>`;

    const form = $('#form-checkout', main);
    const resumen = $('.checkout-resumen', main);
    const refrescar = () => {
      resumen.innerHTML = htmlResumen(paso);
      if (paso === 'entrega') refrescarEnvio(form);
    };

    form.addEventListener('input', (e) => {
      leerCampo(e.target);
      if (e.target.closest('.campo')) limpiarError(e.target);
      refrescar();
    });
    form.addEventListener('change', (e) => {
      leerCampo(e.target);
      if (e.target.name === 'modo' || e.target.name === 'metodo') {
        render(main, paso);
        const foco = $(`[name="${e.target.name}"][value="${e.target.value}"]`, main);
        foco && foco.focus();
        return;
      }
      if (e.target.type === 'radio') {
        const err = document.getElementById('e-' + e.target.name);
        if (err) err.textContent = '';
      }
      if (e.target.name === 'punto') $$('.opcion', form).forEach((o) => o.classList.toggle('elegida', !!o.querySelector('input:checked')));
      refrescar();
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (paso === 'revisar') return confirmar(main, form);
      const errores = erroresPaso(paso);
      if (Object.keys(errores).length) return mostrarErrores(form, errores);
      location.hash = `#/checkout/${PASOS[indice + 1].id}`;
    });
    refrescar();
    refrescarActual = () => {
      if (!document.contains(form)) return (refrescarActual = null);
      if (!window.Cart.lineas().length) return render(main, paso);
      refrescar();
    };
    const primero = $('input:not([type=hidden]):not([type=radio]), select', form);
    if (primero && paso === 'datos') setTimeout(() => primero.focus({ preventScroll: true }), 30);
  }

  function leerCampo(el) {
    const n = el.name;
    if (!n) return;
    const v = el.type === 'checkbox' ? el.checked : el.value;
    if (['nombre', 'email', 'telefono', 'dni'].includes(n)) estado.comprador[n] = v;
    else if (n === 'modo') estado.entrega.modo = v;
    else if (n === 'cp') estado.entrega.cp = v.trim();
    else if (n === 'express') estado.entrega.express = v;
    else if (n === 'punto') estado.entrega.punto = v;
    else if (n === 'referencia') estado.entrega.referencia = v;
    else if (['calle', 'numero', 'piso', 'localidad', 'provincia'].includes(n)) estado.entrega.direccion[n] = v;
    else if (n === 'metodo') {
      estado.pago.metodo = v;
      estado.pago.cuotas = 1;
    } else if (n === 'cuotas') estado.pago.cuotas = Number(v);
    else if (n === 'notas') estado.notas = v;
    persistir();
  }

  // ---------- Campos ----------
  const campo = (nombre, etiqueta, valor, extra) => {
    const x = Object.assign({ tipo: 'text', auto: '', ayuda: '', modo: '', max: '' }, extra || {});
    return `<div class="campo ${x.clase || ''}">
      <label for="c-${nombre}">${etiqueta}${x.opcional ? ' <span class="opcional">(opcional)</span>' : ''}</label>
      <input id="c-${nombre}" name="${nombre}" type="${x.tipo}" value="${esc(valor)}" ${x.auto ? `autocomplete="${x.auto}"` : ''} ${x.modo ? `inputmode="${x.modo}"` : ''} ${x.max ? `maxlength="${x.max}"` : ''} ${x.placeholder ? `placeholder="${esc(x.placeholder)}"` : ''} aria-describedby="e-${nombre}${x.ayuda ? ` a-${nombre}` : ''}">
      ${x.ayuda ? `<p class="ayuda" id="a-${nombre}">${x.ayuda}</p>` : ''}
      <p class="error-campo" id="e-${nombre}"></p>
    </div>`;
  };

  function pasoDatos() {
    const c = estado.comprador;
    return `<fieldset class="checkout-paso">
      <legend>¿Quién compra?</legend>
      <div class="campos-2">
        ${campo('nombre', 'Nombre y apellido', c.nombre, { auto: 'name', clase: 'ancho' })}
        ${campo('telefono', 'Celular (WhatsApp)', c.telefono, { tipo: 'tel', auto: 'tel', modo: 'tel', placeholder: '11 2345 6789', ayuda: 'Por acá coordinamos la entrega y el pago.' })}
        ${campo('email', 'Email', c.email, { tipo: 'email', auto: 'email', ayuda: 'Te sirve para tener el resumen del pedido.' })}
        ${campo('dni', 'DNI', c.dni, { modo: 'numeric', max: 10, opcional: true, ayuda: 'Solo si querés factura a tu nombre.' })}
      </div>
    </fieldset>`;
  }

  function pasoEntrega() {
    const en = estado.entrega;
    const d = en.direccion;
    const cfg = S.config;
    const e = ent();
    const puntos = e.puntosEncuentro || [];
    return `<fieldset class="checkout-paso">
      <legend>¿Cómo querés recibirlo?</legend>
      <div class="opciones-tarjeta tres" role="radiogroup" aria-describedby="e-modo">
        ${e.deposito ? `<label class="opcion ${en.modo === 'retiro' ? 'elegida' : ''}">
          <input type="radio" name="modo" value="retiro" ${en.modo === 'retiro' ? 'checked' : ''}>
          <span class="opcion-titulo">Retiro en el depósito</span>
          <span class="opcion-detalle">Sin cargo. ${esc(e.deposito.direccion)}.</span>
        </label>` : ''}
        ${puntos.length ? `<label class="opcion ${en.modo === 'encuentro' ? 'elegida' : ''}">
          <input type="radio" name="modo" value="encuentro" ${en.modo === 'encuentro' ? 'checked' : ''}>
          <span class="opcion-titulo">Punto de encuentro</span>
          <span class="opcion-detalle">${esc(puntos.filter((x) => x.id !== 'otro').map((x) => x.nombre).join(', '))} y alrededores.</span>
        </label>` : ''}
        <label class="opcion ${en.modo === 'envio' ? 'elegida' : ''}">
          <input type="radio" name="modo" value="envio" ${en.modo === 'envio' ? 'checked' : ''}>
          <span class="opcion-titulo">Envío a domicilio</span>
          <span class="opcion-detalle">${window.Pricing.gratisDesde(cfg) ? `Gratis desde ${plata(cfg.envio.gratisDesde)}. ` : ''}A todo el país.</span>
        </label>
      </div>
      <p class="error-campo" id="e-modo"></p>

      ${en.modo === 'retiro' && e.deposito ? `
        <div class="nota-pago">
          <p><strong>${esc(e.deposito.nombre)}</strong></p>
          <p>${esc(e.deposito.direccion)}</p>
          <p>${esc(e.deposito.horario || '')}. No es un local a la calle: te avisamos cuando esté listo.</p>
        </div>` : ''}

      ${en.modo === 'encuentro' ? `
        <div class="sucursales" role="radiogroup" aria-label="Zona del punto de encuentro" aria-describedby="e-punto">
          ${puntos.map((x) => `
            <label class="opcion opcion-fila ${en.punto === x.id ? 'elegida' : ''}">
              <input type="radio" name="punto" value="${esc(x.id)}" ${en.punto === x.id ? 'checked' : ''}>
              <span class="opcion-titulo">${esc(x.nombre)}</span>
              <span class="opcion-detalle">${x.costo ? plata(x.costo) : 'Sin cargo'}</span>
            </label>`).join('')}
        </div>
        <p class="error-campo" id="e-punto"></p>
        <div class="campos-2 bloque-envio">
          ${campo('referencia', 'Lugar que te queda cómodo', en.referencia, { opcional: true, clase: 'ancho', placeholder: 'Ej.: estación de tren, plaza o esquina', ayuda: esc(e.detalleEncuentro || '') })}
        </div>` : ''}

      ${en.modo === 'envio' ? `
        <div class="campos-2 bloque-envio">
          ${campo('cp', 'Código postal', en.cp, { auto: 'postal-code', max: 8, placeholder: '1884', ayuda: 'Con los 4 números alcanza.' })}
          <div class="cotizacion" aria-live="polite"></div>
          ${campo('calle', 'Calle', d.calle, { auto: 'address-line1', clase: 'ancho' })}
          ${campo('numero', 'Altura', d.numero, { modo: 'numeric', max: 6 })}
          ${campo('piso', 'Piso y depto.', d.piso, { opcional: true, placeholder: '3º B' })}
          ${campo('localidad', 'Localidad', d.localidad, { auto: 'address-level2' })}
          <div class="campo">
            <label for="c-provincia">Provincia</label>
            <select id="c-provincia" name="provincia" autocomplete="address-level1" aria-describedby="e-provincia">
              <option value="">Elegí una</option>
              ${PROVINCIAS.map((p) => `<option ${d.provincia === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
            <p class="error-campo" id="e-provincia"></p>
          </div>
          ${cfg.envio.express ? `<div class="campo ancho express-campo">
            <label class="check grande"><input type="checkbox" name="express" ${en.express ? 'checked' : ''}><span>Quiero envío express <small>(${plata(cfg.envio.express.costo)} extra. ${esc(cfg.envio.express.demora)})</small></span></label>
            <p class="error-campo" id="e-express"></p>
          </div>` : ''}
        </div>` : ''}
    </fieldset>`;
  }

  function refrescarEnvio(form) {
    const caja = $('.cotizacion', form);
    if (!caja) return;
    const t = totales();
    const en = estado.entrega;
    if (!en.cp) {
      caja.innerHTML = '';
      return;
    }
    if (t.envio.error && !en.express) {
      caja.innerHTML = `<p class="cotizacion-error">${esc(t.envio.error)}</p>`;
      return;
    }
    const zona = t.envio.zona || window.Pricing.zonaPorCP(S.config, en.cp);
    caja.innerHTML = zona
      ? `<p class="cotizacion-ok"><strong>${t.envio.error ? '' : t.envio.aCoordinar ? 'Costo a coordinar' : t.costoEnvio ? plata(t.costoEnvio) : 'Envío gratis'}</strong> a ${esc(zona.nombre)}<span>${esc(t.envio.demora || zona.demora)}</span></p>`
      : '';
    const ex = $('[name="express"]', form);
    if (ex && zona) {
      const permitido = S.config.envio.express.zonas.includes(zona.id);
      ex.disabled = !permitido;
      if (!permitido && ex.checked) {
        ex.checked = false;
        estado.entrega.express = false;
        persistir();
      }
      ex.closest('.express-campo').classList.toggle('deshabilitado', !permitido);
    }
  }

  function pasoPago() {
    const p = estado.pago;
    const metodo = metodos().find((m) => m.id === p.metodo);
    return `<fieldset class="checkout-paso">
      <legend>¿Cómo vas a pagar?</legend>
      <div class="opciones-tarjeta col" role="radiogroup" aria-describedby="e-metodo">
        ${metodos().map((m) => {
          const bloqueado = m.soloRetiro && estado.entrega.modo === 'envio';
          return `<label class="opcion opcion-fila ${p.metodo === m.id ? 'elegida' : ''} ${bloqueado ? 'deshabilitada' : ''}">
            <input type="radio" name="metodo" value="${m.id}" ${p.metodo === m.id ? 'checked' : ''} ${bloqueado ? 'disabled' : ''}>
            <span class="opcion-titulo">${esc(m.nombre)}${m.descuento ? ` <span class="insignia insignia-oferta">${Math.round(m.descuento * 100)}% OFF</span>` : ''}</span>
            <span class="opcion-detalle">${bloqueado ? 'Disponible si retirás en el depósito o en un punto de encuentro.' : esc(m.detalle || '')}</span>
          </label>`;
        }).join('')}
      </div>
      <p class="error-campo" id="e-metodo"></p>
      ${metodo ? `<p class="nota-pago">No cobramos nada en la web. Cuando confirmás, nos mandás el pedido por WhatsApp y ahí te pasamos ${metodo.id === 'efectivo' ? 'el día y el lugar para retirarlo' : 'los datos para pagar'}.</p>` : ''}
    </fieldset>`;
  }

  function lugarEntrega() {
    const en = estado.entrega;
    const e = ent();
    if (en.modo === 'retiro') return `Retiro en ${esc(e.deposito.nombre)}<br>${esc(e.deposito.direccion)}`;
    if (en.modo === 'encuentro') {
      const pt = (e.puntosEncuentro || []).find((x) => x.id === en.punto);
      return `Punto de encuentro en ${esc(pt ? pt.nombre : '')}${en.referencia ? `<br>${esc(en.referencia)}` : ''}`;
    }
    const d = en.direccion;
    return `${en.express ? 'Envío express' : 'Envío a domicilio'}<br>${esc([d.calle, d.numero, d.piso].filter(Boolean).join(' '))}, ${esc(d.localidad)}, ${esc(d.provincia)} (CP ${esc(en.cp)})`;
  }

  function pasoRevisar() {
    const c = estado.comprador;
    const t = totales();
    const metodo = metodos().find((m) => m.id === estado.pago.metodo);
    return `<div class="checkout-paso revisar">
      <h2 class="legend-like">Revisá y confirmá</h2>
      <section class="revisar-bloque">
        <header><h3>Tus datos</h3><a href="#/checkout/datos" class="enlace-fuerte">Cambiar</a></header>
        <p>${esc(c.nombre)}<br>${esc(c.telefono)}<br>${esc(c.email)}${c.dni ? `<br>DNI ${esc(c.dni)}` : ''}</p>
      </section>
      <section class="revisar-bloque">
        <header><h3>Entrega</h3><a href="#/checkout/entrega" class="enlace-fuerte">Cambiar</a></header>
        <p>${lugarEntrega()}<br><span class="dato-suave">${esc(t.envio.demora || '')}</span></p>
      </section>
      <section class="revisar-bloque">
        <header><h3>Pago</h3><a href="#/checkout/pago" class="enlace-fuerte">Cambiar</a></header>
        <p>${esc(metodo ? metodo.nombre : '')}<br><span class="dato-suave">${esc(metodo ? metodo.detalle : '')}</span></p>
      </section>
      <div class="campo">
        <label for="c-notas">Notas para el pedido <span class="opcional">(opcional)</span></label>
        <textarea id="c-notas" name="notas" rows="2" maxlength="500" placeholder="Ej.: horario en el que te queda cómodo">${esc(estado.notas)}</textarea>
      </div>
    </div>`;
  }

  function htmlResumen(paso) {
    const t = totales();
    const en = estado.entrega;
    const hayCupones = (S.config.cupones || []).length > 0;
    let envio = 'A definir';
    if (en.modo === 'retiro') envio = '<span class="gratis">Sin cargo</span>';
    else if (en.modo === 'encuentro') envio = t.envio.pendiente ? 'Elegí la zona' : t.costoEnvio ? plata(t.costoEnvio) : '<span class="gratis">Sin cargo</span>';
    else if (en.modo === 'envio') envio = t.envio.pendiente ? 'Ingresá tu CP' : t.envio.error ? '—' : t.envio.aCoordinar ? 'A coordinar' : t.costoEnvio ? plata(t.costoEnvio) : '<span class="gratis">Gratis</span>';
    return `<div class="resumen-caja">
      <h2>Tu compra</h2>
      <ul class="resumen-items">
        ${t.lineas.map((l) => `<li><span class="ri-img">${window.Art.producto(l.producto)}<span class="ri-cant" aria-label="${l.cantidad} unidades">${l.cantidad}</span></span><span class="ri-nombre">${esc(l.nombre)}</span><span class="ri-precio">${plata(l.subtotal)}</span></li>`).join('')}
      </ul>
      ${paso !== 'revisar' ? '<button type="button" class="enlace-fuerte" data-accion="abrir-carrito">Editar carrito</button>' : ''}
      <dl class="resumen">
        <div><dt>Productos</dt><dd>${plata(t.subtotal)}</dd></div>
        ${t.descuentoCupon ? `<div class="ahorro"><dt>Cupón ${esc(t.cupon.codigo)}</dt><dd>− ${plata(t.descuentoCupon)}</dd></div>` : ''}
        ${t.descuentoPago ? `<div class="ahorro"><dt>${esc(t.metodoPago.nombre)}</dt><dd>− ${plata(t.descuentoPago)}</dd></div>` : ''}
        <div><dt>${en.modo === 'envio' ? 'Envío' : 'Entrega'}</dt><dd>${envio}</dd></div>
        <div class="total"><dt>Total</dt><dd>${plata(t.total)}</dd></div>
      </dl>
      ${!hayCupones ? '' : !t.cupon || !t.cupon.valido ? `<form class="cupon mini" data-form="cupon" novalidate><label for="cupon-input-2">Cupón de descuento</label><div class="cupon-fila"><input id="cupon-input-2" name="codigo" autocomplete="off" placeholder="Código" maxlength="20"><button class="boton boton-secundario boton-chico" type="submit">Aplicar</button></div><p class="cupon-error" aria-live="polite"></p></form>` : `<p class="cupon-activo"><span>Cupón <strong>${esc(t.cupon.codigo)}</strong></span><button type="button" class="enlace-quitar" data-accion="quitar-cupon">Quitar</button></p>`}
      <p class="sello-seguro"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 9V6a5 5 0 0110 0v3M4 9h12v9H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>No pedimos datos de tarjeta. El pago se coordina por WhatsApp.</p>
    </div>`;
  }

  function mostrarErrores(form, errores) {
    $$('.error-campo', form).forEach((p) => (p.textContent = ''));
    $$('[aria-invalid]', form).forEach((x) => x.removeAttribute('aria-invalid'));
    let primero = null;
    Object.entries(errores).forEach(([k, msg]) => {
      const p = $(`#e-${k}`, form);
      if (p) p.textContent = msg;
      const input = $(`[name="${k}"]`, form);
      if (input) {
        input.setAttribute('aria-invalid', 'true');
        if (!primero) primero = input;
      } else if (!primero && p) primero = p;
    });
    if (primero) {
      primero.scrollIntoView({ block: 'center', behavior: 'smooth' });
      if (primero.focus) primero.focus({ preventScroll: true });
    }
  }

  function limpiarError(input) {
    input.removeAttribute('aria-invalid');
    const p = document.getElementById('e-' + input.name);
    if (p) p.textContent = '';
  }

  async function confirmar(main, form) {
    if (enviando) return;
    const falta = primerPasoIncompleto();
    if (falta) {
      aviso('Falta completar un paso. Te llevamos ahí.', { tipo: 'error' });
      location.hash = `#/checkout/${falta}`;
      return;
    }
    const boton = $('button[type="submit"]', form);
    enviando = true;
    boton.disabled = true;
    boton.textContent = 'Confirmando…';
    try {
      const en = estado.entrega;
      const pedido = await S.crearPedido({
        items: window.Cart.items.map((x) => ({ id: x.id, cantidad: x.cantidad })),
        comprador: estado.comprador,
        entrega: { modo: en.modo, cp: en.cp, express: en.express, punto: en.punto, referencia: en.referencia, direccion: en.direccion },
        pago: { metodo: estado.pago.metodo, cuotas: estado.pago.cuotas },
        cupon: window.Cart.cupon,
        notas: estado.notas
      });
      guardar('ultimo-pedido', pedido);
      refrescarActual = null;
      window.Cart.vaciar();
      estado.pago = { metodo: '', cuotas: 1 };
      estado.notas = '';
      persistir();
      location.hash = `#/pedido/${encodeURIComponent(pedido.numero)}`;
    } catch (err) {
      const caja = $('.errores-generales', form);
      const lista = err.errores && err.errores.length ? err.errores : [err.message];
      caja.innerHTML = `<p><strong>No pudimos confirmar el pedido:</strong></p><ul>${lista.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
      caja.hidden = false;
      caja.scrollIntoView({ block: 'center', behavior: 'smooth' });
      window.Cart.sanear();
      $('.checkout-resumen', main).innerHTML = htmlResumen('revisar');
    } finally {
      enviando = false;
      boton.disabled = false;
      boton.textContent = 'Confirmar pedido';
    }
  }

  window.Cart.on(() => refrescarActual && refrescarActual());

  window.Checkout = { render };
})();
