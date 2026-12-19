/*
 * reglas.js — Reglas del negocio compartidas por el servidor y el modo demo:
 * validación de productos y categorías, armado de pedidos y ajustes.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./pricing.js'));
  else root.Reglas = factory(root.Pricing);
})(typeof self !== 'undefined' ? self : this, function (Pricing) {
  'use strict';

  const ESTADOS = ['nuevo', 'preparando', 'enviado', 'entregado', 'cancelado'];

  const slug = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);

  function normalizarProducto(p, catalogo, idExistente) {
    const errores = [];
    const nombre = String(p.nombre || '').trim();
    if (nombre.length < 3) errores.push('El nombre debe tener al menos 3 caracteres.');
    // Precio 0 o vacío = "precio a consultar" (se muestra el botón de WhatsApp en lugar de agregar al carrito)
    const precio = p.precio === '' || p.precio == null ? 0 : Math.round(Number(p.precio));
    if (!(precio >= 0)) errores.push('El precio tiene que ser un número (0 o vacío para "a consultar").');
    if (!catalogo.categorias.some((c) => c.id === p.categoria)) errores.push('Elegí una categoría que exista.');
    const precioAnterior = p.precioAnterior ? Math.round(Number(p.precioAnterior)) : 0;
    if (precioAnterior && (precioAnterior <= precio || !precio)) errores.push('El precio anterior tiene que ser mayor al precio actual para mostrarse como oferta.');
    if (errores.length) return { errores };

    let id = idExistente;
    if (!id) {
      const base = slug(p.id || `${p.marca || ''} ${nombre}`) || 'producto';
      id = base;
      let n = 2;
      while (catalogo.productos.some((x) => x.id === id)) id = `${base}-${n++}`;
    }
    const lista = (v) => (Array.isArray(v) ? v : String(v || '').split(','));
    const producto = {
      id,
      sku: String(p.sku || '').trim(),
      nombre,
      marca: String(p.marca || '').trim(),
      categoria: p.categoria,
      subcategoria: String(p.subcategoria || ''),
      precio,
      // Stock vacío = no se controla stock (siempre disponible)
      stock: p.stock === '' || p.stock == null ? null : Math.max(0, Math.round(Number(p.stock) || 0)),
      vendidos: Math.max(0, Math.round(Number(p.vendidos) || 0)),
      rating: Math.min(5, Math.max(0, Number(p.rating) || 0)),
      opiniones: Math.max(0, Math.round(Number(p.opiniones) || 0)),
      cuotasSinInteres: Math.max(1, Math.round(Number(p.cuotasSinInteres) || 1)),
      etiquetas: lista(p.etiquetas).map(slug).filter(Boolean),
      imagen: String(p.imagen || ''),
      imagenes: Array.isArray(p.imagenes) ? p.imagenes.map(String).filter(Boolean).slice(0, 8) : [],
      arte: p.arte && typeof p.arte === 'object' ? p.arte : { tipo: 'generico', color: '#22203A', acento: '#FF2B4E' },
      descripcion: String(p.descripcion || '').trim(),
      especificaciones: p.especificaciones && typeof p.especificaciones === 'object' ? p.especificaciones : {},
      relacionados: lista(p.relacionados).map((x) => String(x).trim()).filter(Boolean),
      activo: p.activo !== false
    };
    if (precioAnterior) producto.precioAnterior = precioAnterior;
    // Vista 360 (la arma scripts/video-360.py); se conserva al editar el producto
    const g = p.giro360;
    if (g && typeof g === 'object' && /^uploads\/360\/[a-z0-9-]+$/.test(String(g.carpeta || '')) && Number(g.cuadros) > 1) {
      producto.giro360 = { carpeta: String(g.carpeta), cuadros: Math.round(Number(g.cuadros)), sentido: Number(g.sentido) === -1 ? -1 : 1, ancho: Math.round(Number(g.ancho) || 0), alto: Math.round(Number(g.alto) || 0) };
    }
    // Auricular 3D ilustrativo: solo colores en formato #rrggbb
    const m3 = p.modelo3d; const hex = (x) => /^#[0-9a-fA-F]{6}$/.test(String(x || ''));
    if (m3 && Array.isArray(m3.colores)) {
      const colores = m3.colores.filter((c) => c && hex(c.copa) && hex(c.almohadilla) && hex(c.vincha)).slice(0, 8)
        .map((c) => ({ nombre: String(c.nombre || '').slice(0, 30), copa: c.copa, almohadilla: c.almohadilla, vincha: c.vincha }));
      if (colores.length) producto.modelo3d = { tipo: 'vincha-max', colores };
    }
    return { producto };
  }

  function normalizarCategoria(c, catalogo, idExistente) {
    const nombre = String(c.nombre || '').trim();
    if (nombre.length < 2) return { errores: ['El nombre de la categoría es obligatorio.'] };
    const id = idExistente || slug(c.id || nombre);
    if (!idExistente && catalogo.categorias.some((x) => x.id === id)) return { errores: ['Ya existe una categoría con ese nombre.'] };
    const actual = catalogo.categorias.find((x) => x.id === id);
    return {
      categoria: {
        id,
        nombre,
        descripcion: String(c.descripcion || '').trim(),
        icono: c.icono || 'generico',
        color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : '#3B12D9',
        orden: Number(c.orden) || (actual ? actual.orden : catalogo.categorias.length + 1),
        subcategorias: (Array.isArray(c.subcategorias) ? c.subcategorias : String(c.subcategorias || '').split(','))
          .map((x) => (typeof x === 'string' ? { id: slug(x), nombre: x.trim() } : { id: slug(x.id || x.nombre), nombre: String(x.nombre || '').trim() }))
          .filter((x) => x.id && x.nombre),
        complementarias: Array.isArray(c.complementarias) ? c.complementarias.filter((x) => x !== id) : []
      }
    };
  }

  /**
   * Valida el pedido, recalcula los totales y descuenta stock del catálogo.
   * Modifica "catalogo" y "pedidos" en memoria: quien llama los guarda.
   */
  function armarPedido(catalogo, config, pedidos, cuerpo) {
    const errores = [];
    const items = Array.isArray(cuerpo.items) ? cuerpo.items : [];
    if (!items.length) errores.push('El carrito está vacío.');

    const lineas = [];
    for (const it of items) {
      const p = catalogo.productos.find((x) => x.id === it.id && x.activo !== false);
      const cantidad = Math.round(Number(it.cantidad));
      if (!p) {
        errores.push('Un producto del carrito ya no está disponible.');
        continue;
      }
      if (!(cantidad > 0)) {
        errores.push(`Cantidad inválida para ${p.nombre}.`);
        continue;
      }
      if (!(Number(p.precio) > 0)) {
        errores.push(`${p.nombre} tiene precio a consultar: escribinos por WhatsApp.`);
        continue;
      }
      if (p.stock != null && cantidad > p.stock) {
        errores.push(p.stock === 0 ? `${p.nombre} se quedó sin stock.` : `De ${p.nombre} quedan ${p.stock} unidades.`);
        continue;
      }
      lineas.push({ producto: p, cantidad });
    }

    const c = cuerpo.comprador || {};
    if (!String(c.nombre || '').trim()) errores.push('Falta el nombre del comprador.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email || ''))) errores.push('El email no es válido.');

    const entrega = cuerpo.entrega || {};
    const ent = config.entregas || {};
    const d = entrega.direccion || {};
    if (entrega.modo === 'retiro') {
      if (!ent.deposito) errores.push('El retiro en depósito no está disponible.');
    } else if (entrega.modo === 'encuentro') {
      if (!(ent.puntosEncuentro || []).some((x) => x.id === entrega.punto)) errores.push('Elegí un punto de encuentro.');
    } else if (entrega.modo === 'envio') {
      if (!Pricing.zonaPorCP(config, entrega.cp)) errores.push('El código postal no es válido.');
      if (!String(d.calle || '').trim() || !String(d.numero || '').trim()) errores.push('Falta la dirección de entrega.');
    } else errores.push('Elegí cómo querés recibir tu compra.');

    const pago = cuerpo.pago || {};
    const metodo = (config.pagos.metodos || []).find((m) => m.id === pago.metodo);
    if (!metodo) errores.push('Elegí un medio de pago.');
    else if (metodo.soloRetiro && entrega.modo === 'envio') errores.push(`${metodo.nombre} solo está disponible si retirás en el depósito o en un punto de encuentro.`);

    if (errores.length) return { errores };

    const totales = Pricing.calcularTotales(config, lineas, {
      cupon: cuerpo.cupon,
      entrega: { modo: entrega.modo, cp: entrega.cp, express: !!entrega.express, punto: entrega.punto },
      pago: { metodo: pago.metodo, cuotas: pago.cuotas }
    });
    if (totales.envio.error) return { errores: [totales.envio.error] };

    for (const l of lineas) {
      if (l.producto.stock != null) l.producto.stock -= l.cantidad;
      l.producto.vendidos = (l.producto.vendidos || 0) + l.cantidad;
    }

    const ultimo = pedidos.reduce((m, p) => Math.max(m, Number(String(p.numero).replace(/\D/g, '')) || 0), 1000);
    const punto = (ent.puntosEncuentro || []).find((x) => x.id === entrega.punto);
    let lugar = null;
    if (entrega.modo === 'retiro') lugar = `${ent.deposito.nombre}: ${ent.deposito.direccion}`;
    if (entrega.modo === 'encuentro') lugar = `Punto de encuentro en ${punto.nombre}${entrega.referencia ? ` (${String(entrega.referencia).slice(0, 120)})` : ''}`;
    const pedido = {
      numero: `HT-${ultimo + 1}`,
      fecha: new Date().toISOString(),
      estado: 'nuevo',
      comprador: {
        nombre: String(c.nombre).trim(),
        email: String(c.email).trim(),
        telefono: String(c.telefono || '').trim(),
        dni: String(c.dni || '').trim()
      },
      entrega: {
        modo: entrega.modo,
        lugar,
        direccion: entrega.modo === 'envio' ? [[d.calle, d.numero].filter(Boolean).join(' '), d.piso, d.localidad, d.provincia].filter(Boolean).join(', ') : null,
        cp: entrega.modo === 'envio' ? entrega.cp : null,
        express: !!totales.envio.express,
        aCoordinar: !!totales.envio.aCoordinar,
        demora: totales.envio.demora,
        zona: totales.envio.zona ? totales.envio.zona.nombre : null
      },
      pago: {
        metodo: metodo.id,
        nombre: metodo.nombre,
        cuotas: totales.cuotas ? totales.cuotas.n : 1,
        valorCuota: totales.cuotas ? totales.cuotas.valorCuota : totales.total,
        detalle: metodo.detalle || ''
      },
      items: totales.lineas.map((l) => ({ id: l.id, nombre: l.nombre, precio: l.precio, cantidad: l.cantidad, subtotal: l.subtotal })),
      cupon: totales.cupon && totales.cupon.valido ? totales.cupon.codigo : null,
      totales: {
        subtotal: totales.subtotal,
        descuentoCupon: totales.descuentoCupon,
        descuentoPago: totales.descuentoPago,
        envio: totales.costoEnvio,
        total: totales.total
      },
      notas: String(cuerpo.notas || '').slice(0, 500)
    };
    pedidos.push(pedido);
    return { pedido };
  }

  /** Cambia el estado de un pedido. Si se cancela, devuelve el stock. */
  function cambiarEstado(catalogo, pedido, estado) {
    if (!ESTADOS.includes(estado)) return { errores: ['Estado inválido.'] };
    if (estado === 'cancelado' && pedido.estado !== 'cancelado') {
      for (const it of pedido.items) {
        const prod = catalogo.productos.find((x) => x.id === it.id);
        if (prod) {
          prod.stock += it.cantidad;
          prod.vendidos = Math.max(0, (prod.vendidos || 0) - it.cantidad);
        }
      }
    }
    pedido.estado = estado;
    return { pedido };
  }

  /** Aplica cambios permitidos a la configuración (datos de contacto, depósito, envío gratis y cupones). */
  function aplicarAjustes(config, cambios) {
    if (cambios.tienda && typeof cambios.tienda === 'object') {
      ['nombre', 'eslogan', 'email', 'whatsapp', 'instagram', 'tiktok', 'horario', 'aviso'].forEach((k) => {
        if (k in cambios.tienda) config.tienda[k] = String(cambios.tienda[k] || '').trim().slice(0, 200);
      });
      if ('whatsapp' in cambios.tienda) {
        // 11 6444-4757 -> 5491164444757 (formato internacional para los enlaces de WhatsApp)
        let n = String(cambios.tienda.whatsapp || '').replace(/\D/g, '');
        if (n.startsWith('54')) n = n.slice(2);
        if (n.startsWith('9')) n = n.slice(1);
        if (n.startsWith('0')) n = n.slice(1);
        n = n.replace(/^(\d{2,4})15/, '$1');
        config.tienda.whatsappInternacional = n ? '549' + n : '';
      }
    }
    if (cambios.deposito && config.entregas && config.entregas.deposito) {
      ['direccion', 'horario'].forEach((k) => {
        if (k in cambios.deposito) config.entregas.deposito[k] = String(cambios.deposito[k] || '').trim().slice(0, 200);
      });
    }
    if (cambios.envio && Number(cambios.envio.gratisDesde) >= 0) config.envio.gratisDesde = Math.round(Number(cambios.envio.gratisDesde));
    if (Array.isArray(cambios.cupones)) {
      config.cupones = cambios.cupones
        .filter((c) => c && String(c.codigo || '').trim() && Number(c.valor) > 0)
        .map((c) => ({
          codigo: String(c.codigo).trim().toUpperCase().replace(/\s+/g, ''),
          tipo: c.tipo === 'fijo' ? 'fijo' : 'porcentaje',
          valor: Number(c.valor),
          minimo: Number(c.minimo) || 0,
          descripcion: String(c.descripcion || '').trim()
        }));
    }
    return config;
  }

  return { ESTADOS, slug, normalizarProducto, normalizarCategoria, armarPedido, cambiarEstado, aplicarAjustes };
});
