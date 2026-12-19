/*
 * store.js — Datos de la tienda.
 * Funciona en dos modos:
 *  - "servidor": habla con server.js por /api (los cambios se guardan en /data).
 *  - "demo": sin servidor; usa los datos incluidos en la página y guarda en el navegador.
 */
(function () {
  'use strict';
  const { leer, guardar, borrar } = window.U;

  const Store = {
    modo: null,
    categorias: [],
    productos: [],
    config: null,
    _escuchas: new Set(),

    on(fn) {
      this._escuchas.add(fn);
      return () => this._escuchas.delete(fn);
    },
    emitir(motivo) {
      this._escuchas.forEach((fn) => fn(motivo));
    },

    async iniciar() {
      if (window.TIENDA_SEED) {
        this.modo = 'demo';
        Demo.cargar();
        await this.recargar();
      } else if (await servidorDisponible()) {
        this.modo = 'servidor';
        await this.recargar();
      } else {
        throw new Error('No se encontró el servidor. Abrí la tienda con "npm start" o usá la demo de la carpeta dist.');
      }
    },

    async recargar() {
      const d = this.modo === 'servidor' ? await http('GET', '/api/tienda') : Demo.publico();
      this.categorias = d.categorias.slice().sort((a, b) => (a.orden || 0) - (b.orden || 0));
      this.productos = d.productos;
      this.config = d.config;
      this.emitir('catalogo');
    },

    producto(id) {
      return this.productos.find((p) => p.id === id) || null;
    },
    categoria(id) {
      return this.categorias.find((c) => c.id === id) || null;
    },
    productosDe(catId) {
      return this.productos.filter((p) => p.categoria === catId);
    },
    marcas(lista) {
      return [...new Set((lista || this.productos).map((p) => p.marca).filter(Boolean))].sort();
    },

    /** Precio 0 = "a consultar" por WhatsApp */
    aConsultar(p) {
      return !p || !(Number(p.precio) > 0);
    },
    /** Stock vacío (null) = no se controla stock */
    disponible(p) {
      return !!p && (p.stock == null || p.stock > 0);
    },
    /** Unidades que se pueden pedir de un producto */
    maximo(p) {
      return p.stock == null ? 99 : Math.max(0, p.stock);
    },
    enOferta(p) {
      return Number(p.precio) > 0 && Number(p.precioAnterior) > Number(p.precio);
    },

    /** Enlace de WhatsApp con un mensaje ya escrito */
    whatsapp(texto) {
      const n = this.config && this.config.tienda.whatsappInternacional;
      if (!n) return null;
      return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
    },
    textoConsulta(p) {
      return `Hola ${this.config.tienda.nombre}! Quiero consultar por: ${p.nombre}${Number(p.precio) > 0 ? ` (${window.U.plata(p.precio)})` : ''}. ¿Tienen disponible?`;
    },

    /** "Más vendido": los que tengan la etiqueta mas-vendido, o los 2 que más se vendieron en cada categoría */
    esMasVendido(p) {
      if (!p) return false;
      if ((p.etiquetas || []).includes('mas-vendido')) return true;
      if (!(p.vendidos > 0)) return false;
      const top = this.productosDe(p.categoria)
        .slice()
        .sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0))
        .slice(0, 2);
      return top.some((x) => x.id === p.id);
    },

    envioGratis(p) {
      const desde = window.Pricing.gratisDesde(this.config);
      return (desde > 0 && p.precio >= desde) || (p.etiquetas || []).includes('envio-gratis');
    },

    /** Etiquetas automáticas para mostrar en las tarjetas */
    insignias(p) {
      const out = [];
      const desc = this.enOferta(p) ? window.U.porcentaje(p.precioAnterior, p.precio) : 0;
      if (desc) out.push({ tipo: 'oferta', texto: `${desc}% OFF` });
      if (this.esMasVendido(p)) out.push({ tipo: 'top', texto: 'Más vendido' });
      if ((p.etiquetas || []).includes('nuevo')) out.push({ tipo: 'nuevo', texto: 'Nuevo' });
      if ((p.etiquetas || []).includes('seminuevo')) out.push({ tipo: 'seminuevo', texto: 'Seminuevo' });
      return out;
    },

    /**
     * Recomendaciones "inteligentes":
     * prioriza los relacionados elegidos a mano, después productos de categorías
     * complementarias que comparten etiquetas (ej. usb-c, iphone), y por último los más vendidos.
     */
    recomendaciones(p, cantidad = 4, excluir = []) {
      if (!p) return [];
      const cat = this.categoria(p.categoria);
      const compl = (cat && cat.complementarias) || [];
      const etiquetas = new Set(p.etiquetas || []);
      const fuera = new Set([p.id, ...excluir]);
      const puntaje = (x) => {
        let s = 0;
        if ((p.relacionados || []).includes(x.id)) s += 100;
        const complementario = compl.includes(x.categoria);
        if (complementario) s += 30;
        if (x.categoria === p.categoria) s += 4;
        // Etiquetas compartidas (usb-c, iphone, notebook…) pesan más entre categorías complementarias
        (x.etiquetas || []).forEach((t) => etiquetas.has(t) && !['nuevo', 'envio-gratis'].includes(t) && (s += complementario ? 12 : 2));
        s += Math.min(10, (x.vendidos || 0) / 100);
        if (x.imagen) s += 3;
        if (!Store.disponible(x)) s -= 50;
        return s;
      };
      return this.productos
        .filter((x) => !fuera.has(x.id))
        .map((x) => ({ x, s: puntaje(x) }))
        .sort((a, b) => b.s - a.s)
        .slice(0, cantidad)
        .map((o) => o.x);
    },

    async crearPedido(datos) {
      const r = this.modo === 'servidor' ? await http('POST', '/api/pedidos', datos) : Demo.crearPedido(datos);
      await this.recargar();
      return r.pedido;
    },

    // ----- Panel de administración -----
    admin: {
      get token() {
        return leer('admin-token', null);
      },
      conectado() {
        return !!this.token;
      },
      async ingresar(clave) {
        const r = Store.modo === 'servidor' ? await http('POST', '/api/admin/login', { clave }) : Demo.login(clave);
        guardar('admin-token', r.token);
      },
      salir() {
        borrar('admin-token');
      },
      async datos() {
        return Store.modo === 'servidor' ? auth('GET', '/api/admin/tienda') : Demo.todo();
      },
      async guardarProducto(p, idExistente) {
        const r = Store.modo === 'servidor'
          ? await auth(idExistente ? 'PUT' : 'POST', `/api/admin/productos${idExistente ? '/' + encodeURIComponent(idExistente) : ''}`, p)
          : Demo.guardarProducto(p, idExistente);
        await Store.recargar();
        return r.producto;
      },
      async cambiarProducto(id, cambios) {
        const r = Store.modo === 'servidor' ? await auth('PATCH', `/api/admin/productos/${encodeURIComponent(id)}`, cambios) : Demo.cambiarProducto(id, cambios);
        await Store.recargar();
        return r.producto;
      },
      async borrarProducto(id) {
        Store.modo === 'servidor' ? await auth('DELETE', `/api/admin/productos/${encodeURIComponent(id)}`) : Demo.borrarProducto(id);
        await Store.recargar();
      },
      async guardarCategoria(c, idExistente) {
        const r = Store.modo === 'servidor'
          ? await auth(idExistente ? 'PUT' : 'POST', `/api/admin/categorias${idExistente ? '/' + encodeURIComponent(idExistente) : ''}`, c)
          : Demo.guardarCategoria(c, idExistente);
        await Store.recargar();
        return r.categoria;
      },
      async borrarCategoria(id) {
        Store.modo === 'servidor' ? await auth('DELETE', `/api/admin/categorias/${encodeURIComponent(id)}`) : Demo.borrarCategoria(id);
        await Store.recargar();
      },
      async pedidos() {
        const r = Store.modo === 'servidor' ? await auth('GET', '/api/admin/pedidos') : Demo.pedidos();
        return r.pedidos;
      },
      async estadoPedido(numero, estado) {
        Store.modo === 'servidor' ? await auth('PATCH', `/api/admin/pedidos/${encodeURIComponent(numero)}`, { estado }) : Demo.estadoPedido(numero, estado);
        await Store.recargar();
      },
      async guardarAjustes(cambios) {
        Store.modo === 'servidor' ? await auth('PUT', '/api/admin/config', cambios) : Demo.guardarAjustes(cambios);
        await Store.recargar();
      },
      async subirImagen(dataUrl, nombre) {
        // En modo demo la imagen queda guardada dentro del producto (data URL)
        if (Store.modo !== 'servidor') return dataUrl;
        const r = await auth('POST', '/api/admin/imagenes', { dataUrl, nombre });
        return r.url;
      },
      async exportar() {
        return Store.modo === 'servidor' ? auth('GET', '/api/admin/exportar') : Demo.exportar();
      },
      async importar(datos) {
        const r = Store.modo === 'servidor' ? await auth('POST', '/api/admin/importar', datos) : Demo.importar(datos);
        await Store.recargar();
        return r;
      },
      async reiniciarDemo() {
        Demo.reiniciar();
        await Store.recargar();
      }
    }
  };

  // ---------- HTTP ----------
  async function servidorDisponible() {
    if (location.protocol === 'file:') return false;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 2500);
      const r = await fetch('/api/salud', { signal: ctrl.signal });
      clearTimeout(t);
      if (!r.ok) return false;
      const d = await r.json();
      return d && d.modo === 'servidor';
    } catch {
      return false;
    }
  }

  async function http(metodo, url, cuerpo, headers) {
    let r;
    try {
      r = await fetch(url, {
        method: metodo,
        headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {}),
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
      });
    } catch {
      throw new Error('No hay conexión con el servidor. Revisá que siga corriendo.');
    }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) {
      const e = new Error(d.error || `Error ${r.status}`);
      e.errores = d.errores;
      e.estado = r.status;
      if (r.status === 401 && url.startsWith('/api/admin') && !url.endsWith('/login')) Store.admin.salir();
      throw e;
    }
    return d;
  }

  const auth = (metodo, url, cuerpo) => http(metodo, url, cuerpo, { Authorization: 'Bearer ' + Store.admin.token });

  // ---------- Modo demo (todo en el navegador) ----------
  const fallo = (errores) => {
    const e = new Error(errores[0]);
    e.errores = errores;
    throw e;
  };

  const Demo = {
    db: null,
    cargar() {
      const seed = window.TIENDA_SEED;
      const guardado = leer('db', null);
      if (guardado && guardado.version === seed.version) this.db = guardado;
      else this.reiniciar();
    },
    reiniciar() {
      const seed = JSON.parse(JSON.stringify(window.TIENDA_SEED));
      this.db = { version: seed.version, catalogo: seed.catalogo, config: seed.config, pedidos: [] };
      this.persistir();
    },
    persistir() {
      if (!guardar('db', this.db) && !this.avisado && Store.config) {
        this.avisado = true;
        window.U.aviso('Este navegador no deja guardar datos: los cambios duran hasta que cierres la página.', { tipo: 'info', ms: 6000 });
      }
    },
    configPublica() {
      const { admin, ...resto } = this.db.config;
      return resto;
    },
    publico() {
      return { categorias: this.db.catalogo.categorias, productos: this.db.catalogo.productos.filter((p) => p.activo !== false), config: this.configPublica() };
    },
    todo() {
      return { ...this.db.catalogo, config: this.configPublica() };
    },
    login(clave) {
      if (String(clave) !== String((this.db.config.admin || {}).clave || 'hivetronic123')) fallo(['Clave incorrecta.']);
      return { token: 'demo-' + Date.now() };
    },
    crearPedido(datos) {
      const r = window.Reglas.armarPedido(this.db.catalogo, this.db.config, this.db.pedidos, datos);
      if (r.errores) {
        // armarPedido no modifica nada si hay errores
        fallo(r.errores);
      }
      this.persistir();
      return r;
    },
    guardarProducto(p, idExistente) {
      const cat = this.db.catalogo;
      const r = window.Reglas.normalizarProducto(p, cat, idExistente);
      if (r.errores) fallo(r.errores);
      const i = cat.productos.findIndex((x) => x.id === idExistente);
      if (idExistente && i >= 0) cat.productos[i] = r.producto;
      else cat.productos.push(r.producto);
      this.persistir();
      return r;
    },
    cambiarProducto(id, cambios) {
      const p = this.db.catalogo.productos.find((x) => x.id === id);
      if (!p) fallo(['Ese producto no existe.']);
      if ('stock' in cambios) p.stock = cambios.stock === '' || cambios.stock == null ? null : Math.max(0, Math.round(Number(cambios.stock) || 0));
      if ('precio' in cambios && Number(cambios.precio) >= 0) p.precio = Math.round(Number(cambios.precio) || 0);
      if (p.precioAnterior && !(p.precioAnterior > p.precio && p.precio > 0)) delete p.precioAnterior;
      if ('activo' in cambios) p.activo = !!cambios.activo;
      this.persistir();
      return { producto: p };
    },
    borrarProducto(id) {
      const cat = this.db.catalogo;
      cat.productos = cat.productos.filter((x) => x.id !== id);
      cat.productos.forEach((p) => (p.relacionados = (p.relacionados || []).filter((r) => r !== id)));
      this.persistir();
    },
    guardarCategoria(c, idExistente) {
      const cat = this.db.catalogo;
      const r = window.Reglas.normalizarCategoria(c, cat, idExistente);
      if (r.errores) fallo(r.errores);
      const i = cat.categorias.findIndex((x) => x.id === idExistente);
      if (idExistente && i >= 0) cat.categorias[i] = r.categoria;
      else cat.categorias.push(r.categoria);
      this.persistir();
      return r;
    },
    borrarCategoria(id) {
      const cat = this.db.catalogo;
      const usados = cat.productos.filter((p) => p.categoria === id).length;
      if (usados) fallo([`No se puede borrar: tiene ${usados} productos. Pasalos a otra categoría primero.`]);
      cat.categorias = cat.categorias.filter((c) => c.id !== id);
      cat.categorias.forEach((c) => (c.complementarias = (c.complementarias || []).filter((x) => x !== id)));
      this.persistir();
    },
    pedidos() {
      return { pedidos: this.db.pedidos.slice().reverse() };
    },
    estadoPedido(numero, estado) {
      const p = this.db.pedidos.find((x) => x.numero === numero);
      if (!p) fallo(['Ese pedido no existe.']);
      const r = window.Reglas.cambiarEstado(this.db.catalogo, p, estado);
      if (r.errores) fallo(r.errores);
      this.persistir();
    },
    guardarAjustes(cambios) {
      window.Reglas.aplicarAjustes(this.db.config, cambios);
      this.persistir();
    },
    exportar() {
      return { ...this.db.catalogo, exportado: new Date().toISOString() };
    },
    importar(datos) {
      if (!Array.isArray(datos.categorias) || !Array.isArray(datos.productos)) fallo(['El archivo tiene que tener "categorias" y "productos".']);
      this.db.catalogo = { categorias: datos.categorias, productos: datos.productos };
      this.persistir();
      return { productos: datos.productos.length, categorias: datos.categorias.length };
    }
  };

  window.Store = Store;
})();
