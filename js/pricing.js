/*
 * pricing.js — Cálculo de precios, envíos, cupones y cuotas.
 * Se usa igual en el navegador (window.Pricing) y en el servidor (require).
 * Así el total que ve el cliente es exactamente el que valida el servidor.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Pricing = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const redondear = (n) => Math.round(Number(n) || 0);

  /** Extrae el número de un código postal argentino: "C1425ABC" -> 1425, "1663" -> 1663 */
  function numeroCP(cp) {
    const m = String(cp || '').toUpperCase().match(/(\d{4})/);
    return m ? parseInt(m[1], 10) : null;
  }

  function zonaPorCP(config, cp) {
    const n = numeroCP(cp);
    if (n == null) return null;
    return (config.envio.zonas || []).find((z) => n >= z.cpDesde && n <= z.cpHasta) || null;
  }

  /**
   * Cotiza la entrega.
   * entrega = { modo: 'envio' | 'retiro', cp, express }
   * Devuelve { costo, gratis, zona, demora, express, error }
   */
  /** Monto desde el que el envío es gratis (0 o vacío = no hay envío gratis) */
  const gratisDesde = (config) => Number(config.envio && config.envio.gratisDesde) || 0;

  function cotizarEnvio(config, entrega, subtotal) {
    const e = entrega || {};
    const ent = config.entregas || {};
    if (e.modo === 'retiro') {
      return { costo: 0, gratis: true, modo: 'retiro', demora: (ent.deposito && ent.deposito.horario) || 'Coordinamos el retiro por WhatsApp' };
    }
    if (e.modo === 'encuentro') {
      const punto = (ent.puntosEncuentro || []).find((p) => p.id === e.punto);
      if (!punto) return { costo: null, modo: 'encuentro', pendiente: true };
      const costo = redondear(punto.costo || 0);
      return { costo, gratis: costo === 0, modo: 'encuentro', punto, demora: ent.detalleEncuentro || 'Lo coordinamos por WhatsApp' };
    }
    if (!e.cp) return { costo: null, modo: 'envio', error: null, pendiente: true };
    const zona = zonaPorCP(config, e.cp);
    if (!zona) return { costo: null, modo: 'envio', error: 'No encontramos ese código postal. Revisá que tenga 4 números.' };
    const exCfg = config.envio.express;
    const llegaExpress = !!(exCfg && (exCfg.zonas || []).includes(zona.id));
    // Zona sin costo cargado: el envío se cotiza por WhatsApp (no se suma al total)
    if (zona.costo === null || zona.costo === undefined || zona.costo === '') {
      if (e.express && !llegaExpress) return { costo: 0, gratis: false, aCoordinar: true, zona, demora: zona.demora, modo: 'envio', express: false, error: 'El envío express no llega a tu zona.' };
      return { costo: 0, gratis: false, aCoordinar: true, zona, demora: e.express ? exCfg.demora : zona.demora, modo: 'envio', express: !!e.express };
    }
    const gratis = gratisDesde(config) > 0 && subtotal >= gratisDesde(config);
    let costo = gratis ? 0 : redondear(zona.costo);
    let demora = zona.demora;
    let express = false;
    if (e.express) {
      const ex = config.envio.express;
      if (ex && (ex.zonas || []).includes(zona.id)) {
        costo += redondear(ex.costo);
        demora = ex.demora;
        express = true;
      } else {
        return { costo, gratis, zona, demora, modo: 'envio', express: false, error: 'El envío express no llega a tu zona.' };
      }
    }
    return { costo, gratis, zona, demora, modo: 'envio', express };
  }

  /** Valida un cupón contra el subtotal. */
  function validarCupon(config, codigo, subtotal) {
    if (!codigo) return null;
    const c = (config.cupones || []).find((x) => x.codigo.toUpperCase() === String(codigo).trim().toUpperCase());
    if (!c) return { codigo, valido: false, monto: 0, mensaje: 'Ese cupón no existe o ya venció.' };
    if (subtotal < (c.minimo || 0)) {
      return { codigo: c.codigo, valido: false, monto: 0, mensaje: `Este cupón es para compras desde $ ${Number(c.minimo).toLocaleString('es-AR')}.` };
    }
    const monto = c.tipo === 'porcentaje' ? redondear((subtotal * c.valor) / 100) : Math.min(redondear(c.valor), subtotal);
    return { codigo: c.codigo, valido: true, monto, mensaje: c.descripcion || 'Cupón aplicado' };
  }

  /** Cuántas cuotas sin interés admite el carrito (la menor entre sus productos). */
  function cuotasSinInteresCarrito(lineas) {
    if (!lineas.length) return 1;
    return Math.max(1, Math.min(...lineas.map((l) => Number(l.producto.cuotasSinInteres) || 1)));
  }

  /**
   * Plan de cuotas. El interés se calcula producto por producto:
   * cada uno conserva sus propias cuotas sin interés aunque se compre junto a otros.
   * partes: [{ monto, cuotasSinInteres, nombre }]  (el envío va sin interés)
   */
  function planCuotas(config, partes, totalContado) {
    return (config.pagos.cuotas || []).map((c) => {
      const tasa = Number(c.interes) || 0;
      let interes = 0;
      const conInteres = [];
      for (const p of partes) {
        if (c.n > (Number(p.cuotasSinInteres) || 1)) {
          interes += p.monto * tasa;
          if (tasa > 0) conInteres.push(p.nombre);
        }
      }
      interes = redondear(interes);
      const totalFinanciado = totalContado + interes;
      return { n: c.n, tasa, interes, sinInteres: interes === 0, conInteres, totalFinanciado, valorCuota: redondear(totalFinanciado / c.n) };
    });
  }

  /** Cuotas sin interés para un solo producto (para mostrar en la tarjeta). */
  function cuotasProducto(config, producto) {
    const n = Math.max(1, Number(producto.cuotasSinInteres) || 1);
    const disponibles = (config.pagos.cuotas || []).map((c) => c.n).filter((x) => x <= n);
    const mejor = disponibles.length ? Math.max(...disponibles) : 1;
    return { n: mejor, valor: redondear(producto.precio / mejor) };
  }

  /**
   * Calcula todo el pedido.
   * items: [{ producto, cantidad }]
   * opciones: { cupon, entrega: {modo, cp, express}, pago: {metodo, cuotas} }
   */
  function calcularTotales(config, items, opciones) {
    const op = opciones || {};
    const lineas = (items || [])
      .filter((i) => i.producto && i.cantidad > 0 && Number(i.producto.precio) > 0)
      .map((i) => {
        const precio = redondear(i.producto.precio);
        const lista = redondear(i.producto.precioAnterior || i.producto.precio);
        return {
          id: i.producto.id,
          nombre: i.producto.nombre,
          producto: i.producto,
          cantidad: i.cantidad,
          precio,
          subtotal: precio * i.cantidad,
          ahorro: Math.max(0, lista - precio) * i.cantidad
        };
      });

    const subtotal = lineas.reduce((a, l) => a + l.subtotal, 0);
    const ahorroOfertas = lineas.reduce((a, l) => a + l.ahorro, 0);
    const unidades = lineas.reduce((a, l) => a + l.cantidad, 0);

    const cupon = validarCupon(config, op.cupon, subtotal);
    const descCupon = cupon && cupon.valido ? cupon.monto : 0;

    const metodo = op.pago && (config.pagos.metodos || []).find((m) => m.id === op.pago.metodo);
    const baseProductos = Math.max(0, subtotal - descCupon);
    const descPago = metodo && metodo.descuento ? redondear(baseProductos * metodo.descuento) : 0;

    const envio = cotizarEnvio(config, op.entrega, subtotal);
    const costoEnvio = envio.costo || 0;

    const totalContado = Math.max(0, baseProductos - descPago + costoEnvio);

    const maxSinInteres = cuotasSinInteresCarrito(lineas);
    // Monto neto de cada producto después de descuentos (para calcular intereses por producto)
    const factor = subtotal ? (baseProductos - descPago) / subtotal : 0;
    const partes = lineas.map((l) => ({ monto: l.subtotal * factor, cuotasSinInteres: l.producto.cuotasSinInteres, nombre: l.nombre }));
    const plan = planCuotas(config, partes, totalContado);
    let cuotas = null;
    if (metodo && metodo.cuotas) {
      cuotas = plan.find((p) => p.n === Number(op.pago.cuotas)) || plan[0];
    }
    const total = cuotas ? cuotas.totalFinanciado : totalContado;

    const desde = gratisDesde(config);
    const faltaEnvioGratis = desde ? Math.max(0, desde - subtotal) : 0;

    return {
      lineas,
      unidades,
      subtotal,
      ahorroOfertas,
      cupon,
      descuentoCupon: descCupon,
      metodoPago: metodo || null,
      descuentoPago: descPago,
      envio,
      costoEnvio,
      totalContado,
      cuotas,
      planCuotas: plan,
      maxCuotasSinInteres: maxSinInteres,
      total,
      hayEnvioGratis: desde > 0,
      faltaEnvioGratis,
      progresoEnvioGratis: desde ? Math.min(1, subtotal / desde) : 0
    };
  }

  return { numeroCP, zonaPorCP, gratisDesde, cotizarEnvio, validarCupon, planCuotas, cuotasProducto, cuotasSinInteresCarrito, calcularTotales };
});
