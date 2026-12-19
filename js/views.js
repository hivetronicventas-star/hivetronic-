/* views.js — Pantallas de la tienda: inicio, catálogo, búsqueda y detalle */
(function () {
  'use strict';
  const { $, $$, esc, plata, porcentaje, leer, guardar, estrellas, debounce } = window.U;
  const S = window.Store;
  const Art = window.Art;
  const G = window.Giro360;

  const urlProducto = (p) => `#/p/${encodeURIComponent(p.id)}`;

  // ---------- Componentes ----------
  function selector(cantidad, max, contexto) {
    const tope = Math.max(1, max);
    return `<div class="selector" data-contexto="${contexto}">
      <button type="button" data-accion="menos" aria-label="Restar uno" ${cantidad <= 1 && contexto !== 'carrito' ? 'disabled' : ''}>−</button>
      <input type="number" inputmode="numeric" min="1" max="${tope}" value="${cantidad}" aria-label="Cantidad" ${max <= 0 ? 'disabled' : ''}>
      <button type="button" data-accion="mas" aria-label="Sumar uno" ${cantidad >= max ? 'disabled' : ''}>+</button>
    </div>`;
  }

  function descuentoTransferencia() {
    const m = (S.config.pagos.metodos || []).find((x) => x.id === 'transferencia');
    return m && m.descuento > 0 ? m.descuento : 0;
  }

  function precio(p, tam) {
    if (S.aConsultar(p)) {
      return `<div class="precio-bloque ${tam || ''}"><p class="precio-consultar">Precio a consultar</p></div>`;
    }
    const desc = S.enOferta(p) ? porcentaje(p.precioAnterior, p.precio) : 0;
    const c = window.Pricing.cuotasProducto(S.config, p);
    const entero = Math.round(p.precio).toLocaleString('es-AR');
    const dt = descuentoTransferencia();
    return `<div class="precio-bloque ${tam || ''}">
      ${desc ? `<p class="precio-antes"><s><span class="visualmente-oculto">Antes </span>${plata(p.precioAnterior)}</s><span class="precio-off">${desc}% OFF</span></p>` : ''}
      <p class="precio"><span class="precio-signo">$</span><span class="precio-num">${entero}</span></p>
      ${c.n > 1 ? `<p class="cuotas"><strong>${c.n} cuotas sin interés</strong> de ${plata(c.valor)}</p>` : dt ? `<p class="cuotas">${plata(Math.round(p.precio * (1 - dt)))} con transferencia</p>` : ''}
    </div>`;
  }

  function botonWhatsapp(p, clase, texto) {
    const url = S.whatsapp(S.textoConsulta(p));
    if (!url) return '';
    return `<a class="boton boton-wa ${clase || ''}" href="${esc(url)}" target="_blank" rel="noopener">${iconoWa()}${esc(texto || 'Consultar por WhatsApp')}</a>`;
  }

  function iconoWa() {
    return '<svg class="icono-wa" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-3.6A8 8 0 1 1 8.1 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.5c.3 2.6 2.3 4.9 5 5.6l1.2-1.1 1.8.9-.4 1.6c-3.9.3-8.3-3.6-8-7.8l1.6-.4.9 1.8z" fill="currentColor"/></svg>';
  }

  function iconoIg() {
    return '<svg class="icono-ig" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none"/></svg>';
  }

  function nombreCategoriaCorta(p) {
    const cat = S.categoria(p.categoria);
    if (!cat) return '';
    const sub = (cat.subcategorias || []).find((x) => x.id === p.subcategoria);
    return sub ? `${cat.nombre} ${sub.nombre.toLowerCase()}` : cat.nombre;
  }

  function estadoStock(p) {
    if (p.stock == null) return S.aConsultar(p) ? '' : '<span class="stock stock-ok">Disponible</span>';
    if (p.stock <= 0) return '<span class="stock stock-sin">Sin stock</span>';
    if (p.stock <= 5) return `<span class="stock stock-poco">${p.stock === 1 ? '¡Última unidad!' : `¡Últimas ${p.stock} unidades!`}</span>`;
    return `<span class="stock stock-ok">Stock disponible</span>`;
  }

  function insignias(p) {
    const lista = S.insignias(p);
    if (!lista.length) return '';
    return `<div class="insignias">${lista.map((i) => `<span class="insignia insignia-${i.tipo}">${esc(i.texto)}</span>`).join('')}</div>`;
  }

  function tarjeta(p) {
    const cat = S.categoria(p.categoria);
    const enCarrito = window.Cart.cantidadDe(p.id);
    const restante = S.maximo(p) - enCarrito;
    let compra;
    if (S.aConsultar(p)) compra = botonWhatsapp(p, 'boton-ancho', 'Consultar');
    else if (!S.disponible(p)) compra = `<button type="button" class="boton boton-apagado" disabled>Sin stock</button>`;
    else
      compra = `${selector(1, Math.max(1, restante), 'tarjeta')}
               <button type="button" class="boton boton-compra" data-accion="agregar" data-id="${esc(p.id)}" ${restante <= 0 ? 'disabled' : ''}>${restante <= 0 ? 'En tu carrito' : 'Agregar'}</button>`;
    return `<article class="tarjeta ${!S.disponible(p) ? 'agotado' : ''} ${S.aConsultar(p) ? 'consultar' : ''}" data-id="${esc(p.id)}">
      <a class="tarjeta-img" href="${urlProducto(p)}" style="--cat:${cat ? cat.color : '#3B12D9'}" tabindex="-1" aria-hidden="true"${G.datosTarjeta(p)}>
        ${Art.producto(p)}
        <span class="tarjeta-brillo" aria-hidden="true"></span>
        ${insignias(p)}${G.marcaTarjeta(p)}
      </a>
      <div class="tarjeta-cuerpo">
        <p class="tarjeta-marca">${esc(p.marca || nombreCategoriaCorta(p))}</p>
        <h3 class="tarjeta-nombre"><a href="${urlProducto(p)}">${esc(p.nombre)}</a></h3>
        ${p.opiniones ? `<p class="valoracion">${estrellas(p.rating)}<span>(${p.opiniones})</span></p>` : ''}
        ${precio(p)}
        <p class="logistica">${S.envioGratis(p) ? '<span class="envio-gratis">Envío gratis</span>' : ''}${estadoStock(p)}${p.imagenes && p.imagenes.length ? `<span class="fotos-mas">${p.imagenes.length + 1} fotos</span>` : ''}</p>
        <div class="tarjeta-compra">${compra}</div>
      </div>
    </article>`;
  }

  function grilla(productos) {
    return `<div class="grilla">${productos.map(tarjeta).join('')}</div>`;
  }

  function fila(titulo, productos, enlace, textoEnlace) {
    if (!productos.length) return '';
    return `<section class="fila">
      <header class="fila-cabecera"><h2>${esc(titulo)}</h2>${enlace ? `<a href="${enlace}" class="enlace-fuerte">${esc(textoEnlace || 'Ver todos')}</a>` : ''}</header>
      <div class="carril" tabindex="0" aria-label="${esc(titulo)}">${productos.map(tarjeta).join('')}</div>
    </section>`;
  }

  function migas(items) {
    return `<nav class="migas" aria-label="Estás en"><ol>${items
      .map((it, i) => (i < items.length - 1 ? `<li><a href="${it[1]}">${esc(it[0])}</a></li>` : `<li aria-current="page">${esc(it[0])}</li>`))
      .join('')}</ol></nav>`;
  }

  // ---------- Inicio ----------
  let temporizadorCarrusel = null;

  function inicio(main) {
    const cfg = S.config;
    const ofertas = S.productos.filter((p) => S.enOferta(p) && S.disponible(p)).sort((a, b) => porcentaje(b.precioAnterior, b.precio) - porcentaje(a.precioAnterior, a.precio));
    const top = S.productos.filter((p) => S.disponible(p) && (p.vendidos > 0 || (p.etiquetas || []).includes('mas-vendido'))).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0)).slice(0, 10);
    // Filas por categoría: las que tienen productos con foto primero
    const conFoto = (lista) => lista.slice().sort((a, b) => (b.imagen ? 1 : 0) - (a.imagen ? 1 : 0));
    const filasCategorias = S.categorias
      .map((c) => ({ c, lista: conFoto(S.productosDe(c.id)) }))
      .filter((x) => x.lista.filter((p) => p.imagen).length >= 2)
      .slice(0, 4);
    const vistos = leer('vistos', []).map((id) => S.producto(id)).filter(Boolean).slice(0, 10);
    const banners = cfg.banners || [];

    main.innerHTML = `
      ${window.Max ? window.Max.heroHTML() : ''}
      ${window.Lab ? window.Lab.tickerHTML() : ''}

      <ul class="beneficios">
        <li><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 9h16v13H3zM19 13h5l4 4v5h-9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="8" cy="23" r="2.6" fill="var(--blanco)" stroke="currentColor" stroke-width="2"/><circle cx="23" cy="23" r="2.6" fill="var(--blanco)" stroke="currentColor" stroke-width="2"/></svg><div><strong>${window.Pricing.gratisDesde(cfg) ? 'Envío gratis' : 'Envíos'}</strong><span>${window.Pricing.gratisDesde(cfg) ? `desde ${plata(cfg.envio.gratisDesde)}` : 'a todo el país'}</span></div></li>
        <li><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 13l2-7h20l2 7M4 13h24v13H4zM12 26v-7h8v7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><div><strong>Retiro sin cargo</strong><span>en nuestro depósito de Berazategui</span></div></li>
        <li><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29s9-8.6 9-16a9 9 0 0 0-18 0c0 7.4 9 16 9 16z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="16" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/></svg><div><strong>Puntos de encuentro</strong><span>${esc((cfg.entregas.puntosEncuentro || []).filter((x) => x.id !== 'otro').map((x) => x.nombre).join(', '))}</span></div></li>
        <li><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 27l2-6a11 11 0 1 1 4 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 12c.4 3.4 3 6.4 6.6 7.3l1.6-1.4 2.3 1.2-.5 2.1c-5.2.4-11-4.7-10.6-10.2l2.1-.5 1.2 2.3z" fill="currentColor"/></svg><div><strong>Atención por WhatsApp</strong><span>${esc(cfg.tienda.whatsapp)}</span></div></li>
      </ul>

      <section class="categorias-destacadas" aria-labelledby="titulo-cats">
        <h2 id="titulo-cats" class="visualmente-oculto">Categorías</h2>
        ${S.categorias
          .map((c) => {
            const n = S.productosDe(c.id).length;
            const ejemplo = S.productosDe(c.id).filter((p) => p.imagen && !/-caja/.test(p.imagen)).sort((a, b) => (b.vendidos || 0) - (a.vendidos || 0))[0];
            return `<a class="cat-tile" href="#/c/${encodeURIComponent(c.id)}" style="--cat:${esc(c.color)}">
              <span class="cat-nombre">${esc(c.nombre)}</span>
              <span class="cat-cantidad">${n} ${n === 1 ? 'producto' : 'productos'}</span>
              <span class="cat-arte">${ejemplo ? Art.producto(ejemplo) : Art.svg({ tipo: c.icono, color: '#F4F4F8', acento: c.color })}</span>
            </a>`;
          })
          .join('')}
      </section>

      ${window.Movimiento ? window.Movimiento.cintaHTML() : ''}

      ${window.Max ? window.Max.teaserBlackHTML() : ''}

      <section class="vidriera" aria-roledescription="carrusel" aria-label="Promociones">
        <div class="vidriera-pista">
          ${banners
            .map(
              (b, i) => `<article class="vidriera-slide ${i === 0 ? 'activa' : ''}" style="--slide:${esc(b.fondo || '#3B12D9')}" aria-roledescription="diapositiva" aria-label="${i + 1} de ${banners.length}" ${i === 0 ? '' : 'aria-hidden="true"'}>
                <div class="vidriera-texto">
                  <h2>${esc(b.titulo)}</h2>
                  <p>${esc(b.texto)}</p>
                  <a class="boton boton-vidriera" href="${esc(b.enlace || '#/')}" ${i === 0 ? '' : 'tabindex="-1"'}>${esc(b.boton || 'Ver más')}</a>
                </div>
                <div class="vidriera-arte ${(b.fotos || []).length === 1 ? 'una' : ''}">${(b.fotos || []).length
                  ? b.fotos.map((f, j) => `<div class="vidriera-pieza p${j}"><img src="${esc(f)}" alt="" ${i === 0 ? '' : 'loading="lazy"'}></div>`).join('')
                  : (b.arte || []).map((a, j) => `<div class="vidriera-pieza p${j}">${Art.svg(a)}</div>`).join('')}</div>
              </article>`
            )
            .join('')}
        </div>
        ${banners.length > 1 ? `
        <div class="vidriera-controles">
          <button type="button" class="vidriera-flecha" data-dir="-1" aria-label="Promoción anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
          <div class="vidriera-puntos">${banners.map((_, i) => `<button type="button" data-ir="${i}" aria-label="Ir a la promoción ${i + 1}" ${i === 0 ? 'aria-current="true"' : ''}></button>`).join('')}</div>
          <button type="button" class="vidriera-flecha" data-dir="1" aria-label="Promoción siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        </div>` : ''}
      </section>

      ${fila('Ofertas', ofertas, '#/ofertas', 'Ver todas las ofertas')}
      ${window.Max ? window.Max.bandaAsistenteHTML() : ''}
      ${top.length >= 3 ? fila('Los más vendidos', top, '#/todo?orden=vendidos', 'Ver ranking completo') : ''}
      ${filasCategorias.map(({ c, lista }) => fila(c.nombre, lista.slice(0, 10), `#/c/${encodeURIComponent(c.id)}`, `Ver ${c.nombre.toLowerCase()}`)).join('')}
      <section class="banda-contacto">
        <div>
          <h2>¿Buscás algo que no ves acá?</h2>
          <p>Tenemos más modelos en el depósito. Escribinos y te mandamos fotos y precio.</p>
        </div>
        <div class="banda-acciones">
          ${S.whatsapp() ? `<a class="boton boton-wa boton-grande" href="${esc(S.whatsapp(`Hola ${cfg.tienda.nombre}! Estoy buscando: `))}" target="_blank" rel="noopener">${iconoWa()}Escribinos al ${esc(cfg.tienda.whatsapp)}</a>` : ''}
          ${cfg.tienda.instagram ? `<a class="boton boton-ig boton-grande" href="https://www.instagram.com/${encodeURIComponent(cfg.tienda.instagram)}/" target="_blank" rel="noopener">${iconoIg()}Seguinos en @${esc(cfg.tienda.instagram)}</a>` : ''}
        </div>
      </section>
      ${vistos.length ? fila('Vistos recientemente', vistos) : ''}
    `;
    iniciarCarrusel(main);
    if (window.Max) window.Max.iniciarHero(main);
    if (window.Lab) window.Lab.iniciarTicker(main);
  }

  function iniciarCarrusel(main) {
    clearInterval(temporizadorCarrusel);
    const slides = $$('.vidriera-slide', main);
    if (slides.length < 2) return;
    let actual = 0;
    const ir = (i) => {
      actual = (i + slides.length) % slides.length;
      slides.forEach((s, j) => {
        s.classList.toggle('activa', j === actual);
        s.setAttribute('aria-hidden', j === actual ? 'false' : 'true');
        const a = s.querySelector('a');
        if (a) a.tabIndex = j === actual ? 0 : -1;
      });
      $$('.vidriera-puntos button', main).forEach((b, j) => (j === actual ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    };
    main.querySelector('.vidriera-controles').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.dir) ir(actual + Number(b.dataset.dir));
      if (b.dataset.ir) ir(Number(b.dataset.ir));
      reiniciar();
    });
    const vid = main.querySelector('.vidriera');
    let pausa = false;
    vid.addEventListener('mouseenter', () => (pausa = true));
    vid.addEventListener('mouseleave', () => (pausa = false));
    vid.addEventListener('focusin', () => (pausa = true));
    vid.addEventListener('focusout', () => (pausa = false));
    // Deslizar con el dedo
    let x0 = null;
    vid.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    vid.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) ir(actual + (dx < 0 ? 1 : -1));
      x0 = null;
      reiniciar();
    });
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function reiniciar() {
      clearInterval(temporizadorCarrusel);
      if (reducir) return;
      temporizadorCarrusel = setInterval(() => {
        if (!pausa && document.contains(vid)) ir(actual + 1);
        else if (!document.contains(vid)) clearInterval(temporizadorCarrusel);
      }, 6500);
    }
    reiniciar();
  }

  // ---------- Catálogo, ofertas y búsqueda ----------
  function leerFiltros(params) {
    return {
      rapidos: new Set((params.get('f') || '').split(',').filter(Boolean)),
      marcas: new Set((params.get('marca') || '').split(',').filter(Boolean)),
      min: Number(params.get('min')) || 0,
      max: Number(params.get('max')) || 0,
      orden: params.get('orden') || 'relevancia',
      sub: params.get('sub') || ''
    };
  }

  function escribirFiltros(base, f) {
    const p = new URLSearchParams();
    if (base.q) p.set('q', base.q);
    if (f.sub) p.set('sub', f.sub);
    if (f.rapidos.size) p.set('f', [...f.rapidos].join(','));
    if (f.marcas.size) p.set('marca', [...f.marcas].join(','));
    if (f.min) p.set('min', f.min);
    if (f.max) p.set('max', f.max);
    if (f.orden && f.orden !== 'relevancia') p.set('orden', f.orden);
    const qs = p.toString();
    return `#${base.ruta}${qs ? '?' + qs : ''}`;
  }

  function catalogo(main, ctx) {
    const params = ctx.params;
    const f = leerFiltros(params);
    let base = [];
    let titulo = '';
    let subtitulo = '';
    let rutaMigas = [['Inicio', '#/']];
    let correccion = null;
    let subcats = [];
    const q = params.get('q') || '';

    if (ctx.tipo === 'categoria') {
      const cat = S.categoria(ctx.id);
      if (!cat) return noEncontrado(main, 'Esa categoría no existe o se renombró.');
      base = S.productosDe(cat.id);
      subcats = (cat.subcategorias || []).filter((sc) => base.some((p) => p.subcategoria === sc.id));
      const sub = subcats.find((x) => x.id === f.sub);
      if (sub) base = base.filter((p) => p.subcategoria === sub.id);
      titulo = sub ? `${cat.nombre} ${sub.nombre.toLowerCase()}` : cat.nombre;
      subtitulo = cat.descripcion;
      rutaMigas.push(sub ? [cat.nombre, `#/c/${encodeURIComponent(cat.id)}`] : [cat.nombre]);
      if (sub) rutaMigas.push([sub.nombre]);
      document.title = `${titulo} | ${S.config.tienda.nombre}`;
    } else if (ctx.tipo === 'busqueda') {
      base = window.Search.buscar(q);
      if (!base.length) correccion = window.Search.sugerirCorreccion(q);
      titulo = q ? `Resultados para “${q}”` : 'Buscar';
      rutaMigas.push(['Búsqueda']);
      document.title = `${q} | ${S.config.tienda.nombre}`;
    } else if (ctx.tipo === 'ofertas') {
      base = S.productos.filter((p) => S.enOferta(p));
      titulo = 'Ofertas';
      subtitulo = 'Precios rebajados por tiempo limitado, mientras haya stock.';
      rutaMigas.push(['Ofertas']);
      document.title = `Ofertas | ${S.config.tienda.nombre}`;
    } else {
      base = S.productos.slice();
      titulo = 'Todos los productos';
      rutaMigas.push(['Todos los productos']);
      document.title = `Productos | ${S.config.tienda.nombre}`;
    }

    if (ctx.tipo !== 'busqueda' && f.orden === 'relevancia') {
      // Primero lo que tiene foto y precio, después lo más vendido
      const peso = (p) => (p.imagen ? 1000 : 0) + (p.precio > 0 ? 500 : 0) + (S.disponible(p) ? 200 : 0) + Math.min(199, p.vendidos || 0);
      base = base.slice().sort((a, b) => peso(b) - peso(a));
    }

    const resultado = window.Search.filtrar(base, f);
    const marcas = S.marcas(base);
    const rangos = window.Search.rangosPrecio(base);
    const conteo = (id) => {
      const r = window.Search.FILTROS_RAPIDOS.find((x) => x.id === id);
      return base.filter(r.prueba).length;
    };
    const rutaBase = { ruta: ctx.ruta, q };
    const activos = f.rapidos.size + f.marcas.size + (f.min || f.max ? 1 : 0);

    const panelFiltros = `
      <div class="filtros-grupo">
        <h3>Filtrar por</h3>
        <ul class="filtros-lista">
          ${window.Search.FILTROS_RAPIDOS.filter((r) => !(ctx.tipo === 'ofertas' && r.id === 'ofertas'))
            .map((r) => {
              const n = conteo(r.id);
              if (!n && !f.rapidos.has(r.id)) return '';
              return `<li><label class="check"><input type="checkbox" data-filtro="f" value="${r.id}" ${f.rapidos.has(r.id) ? 'checked' : ''}><span>${esc(r.texto)}</span><small>${n}</small></label></li>`;
            })
            .join('')}
        </ul>
      </div>
      ${marcas.length > 1 ? `
      <div class="filtros-grupo">
        <h3>Marca</h3>
        <ul class="filtros-lista">
          ${marcas.map((m) => `<li><label class="check"><input type="checkbox" data-filtro="marca" value="${esc(m)}" ${f.marcas.has(m) ? 'checked' : ''}><span>${esc(m)}</span><small>${base.filter((p) => p.marca === m).length}</small></label></li>`).join('')}
        </ul>
      </div>` : ''}
      <div class="filtros-grupo">
        <h3>Precio</h3>
        ${rangos.length ? `<ul class="filtros-rangos">${rangos
          .map((r) => {
            const activo = f.min === r.min && f.max === r.max;
            const texto = !r.min ? `Hasta ${plata(r.max)}` : !r.max ? `Más de ${plata(r.min)}` : `${plata(r.min)} a ${plata(r.max)}`;
            return `<li><button type="button" class="rango ${activo ? 'activo' : ''}" data-rango="${r.min}-${r.max}" aria-pressed="${activo}">${texto}</button></li>`;
          })
          .join('')}</ul>` : ''}
        <form class="filtros-precio" data-form="precio">
          <label><span class="visualmente-oculto">Precio mínimo</span><input type="number" inputmode="numeric" name="min" placeholder="Mínimo" value="${f.min || ''}" min="0"></label>
          <span aria-hidden="true">–</span>
          <label><span class="visualmente-oculto">Precio máximo</span><input type="number" inputmode="numeric" name="max" placeholder="Máximo" value="${f.max || ''}" min="0"></label>
          <button type="submit" class="boton boton-secundario boton-chico" aria-label="Aplicar rango de precio">Ir</button>
        </form>
      </div>
      ${activos ? `<a class="enlace-fuerte limpiar" href="${escribirFiltros(rutaBase, { rapidos: new Set(), marcas: new Set(), min: 0, max: 0, orden: f.orden, sub: f.sub })}">Limpiar filtros</a>` : ''}`;

    main.innerHTML = `
      ${migas(rutaMigas)}
      <header class="catalogo-cabecera">
        <div>
          <h1>${esc(titulo)}</h1>
          ${subtitulo ? `<p class="catalogo-sub">${esc(subtitulo)}</p>` : ''}
        </div>
        <p class="catalogo-cuenta" aria-live="polite">${resultado.length} ${resultado.length === 1 ? 'producto' : 'productos'}</p>
      </header>
      ${subcats.length ? `<nav class="subcats" aria-label="Tipos de ${esc(S.categoria(ctx.id).nombre.toLowerCase())}">
        <a href="${escribirFiltros(rutaBase, Object.assign({}, f, { sub: '' }))}" class="${!f.sub ? 'activo' : ''}" ${!f.sub ? 'aria-current="page"' : ''}>Todos</a>
        ${subcats.map((sc) => `<a href="${escribirFiltros(rutaBase, Object.assign({}, f, { sub: sc.id }))}" class="${f.sub === sc.id ? 'activo' : ''}" ${f.sub === sc.id ? 'aria-current="page"' : ''}>${esc(sc.nombre)}<small>${S.productosDe(ctx.id).filter((p) => p.subcategoria === sc.id).length}</small></a>`).join('')}
      </nav>` : ''}
      <div class="catalogo">
        <aside class="filtros" aria-label="Filtros">${panelFiltros}</aside>
        <div class="catalogo-principal">
          <div class="barra-herramientas">
            <div class="chips" role="group" aria-label="Filtros rápidos">
              ${window.Search.FILTROS_RAPIDOS.filter((r) => !(ctx.tipo === 'ofertas' && r.id === 'ofertas') && (conteo(r.id) || f.rapidos.has(r.id)))
                .slice(0, 5)
                .map((r) => `<button type="button" class="chip ${f.rapidos.has(r.id) ? 'activo' : ''}" data-chip="${r.id}" aria-pressed="${f.rapidos.has(r.id)}">${esc(r.texto)}</button>`)
                .join('')}
            </div>
            <div class="herramientas-der">
              <button type="button" class="boton boton-secundario boton-filtros" data-accion="abrir-filtros">Filtros${activos ? ` <span class="contador-mini">${activos}</span>` : ''}</button>
              <label class="orden"><span>Ordenar por</span>
                <select data-orden>${window.Search.ORDENES.map((o) => `<option value="${o.id}" ${o.id === f.orden ? 'selected' : ''}>${o.texto}</option>`).join('')}</select>
              </label>
            </div>
          </div>
          ${resultado.length
            ? grilla(resultado)
            : `<div class="sin-resultados">
                <h2>${base.length ? 'Ningún producto coincide con esos filtros' : q ? `No encontramos productos para “${esc(q)}”` : 'Todavía no hay productos acá'}</h2>
                ${correccion ? `<p>¿Quisiste decir <a class="enlace-fuerte" href="#/buscar?q=${encodeURIComponent(correccion)}">${esc(correccion)}</a>?</p>` : ''}
                <p>${base.length ? 'Probá sacando algún filtro.' : 'Revisá cómo lo escribiste o probá con algo más general, por ejemplo:'}</p>
                ${base.length ? `<a class="boton boton-secundario" href="${escribirFiltros(rutaBase, { rapidos: new Set(), marcas: new Set(), min: 0, max: 0, orden: f.orden, sub: f.sub })}">Limpiar filtros</a>` : `<div class="chips">${window.Search.POPULARES.map((t) => `<a class="chip" href="#/buscar?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}</div>`}
              </div>`}
        </div>
      </div>
      <div class="hoja" id="hoja-filtros" hidden>
        <div class="hoja-fondo" data-accion="cerrar-filtros"></div>
        <div class="hoja-panel" role="dialog" aria-modal="true" aria-label="Filtros">
          <header><h2>Filtros</h2><button type="button" class="panel-cerrar" data-accion="cerrar-filtros" aria-label="Cerrar filtros">×</button></header>
          <div class="hoja-cuerpo">${panelFiltros}</div>
          <footer><button type="button" class="boton boton-primario boton-grande" data-accion="cerrar-filtros">Ver ${resultado.length} ${resultado.length === 1 ? 'producto' : 'productos'}</button></footer>
        </div>
      </div>`;

    // Interacciones de filtros
    const navegar = (nuevo) => {
      location.hash = escribirFiltros(rutaBase, nuevo);
    };
    const copia = () => ({ rapidos: new Set(f.rapidos), marcas: new Set(f.marcas), min: f.min, max: f.max, orden: f.orden, sub: f.sub });

    main.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('[data-filtro]')) {
        const n = copia();
        const set = t.dataset.filtro === 'f' ? n.rapidos : n.marcas;
        t.checked ? set.add(t.value) : set.delete(t.value);
        navegar(n);
      } else if (t.matches('[data-orden]')) {
        const n = copia();
        n.orden = t.value;
        navegar(n);
      }
    });
    main.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-chip]');
      if (chip) {
        const n = copia();
        n.rapidos.has(chip.dataset.chip) ? n.rapidos.delete(chip.dataset.chip) : n.rapidos.add(chip.dataset.chip);
        return navegar(n);
      }
      const rango = e.target.closest('[data-rango]');
      if (rango) {
        const [min, max] = rango.dataset.rango.split('-').map(Number);
        const n = copia();
        const activo = f.min === min && f.max === max;
        n.min = activo ? 0 : min;
        n.max = activo ? 0 : max;
        return navegar(n);
      }
    });
    main.addEventListener('submit', (e) => {
      if (!e.target.matches('[data-form="precio"]')) return;
      e.preventDefault();
      const fd = new FormData(e.target);
      const n = copia();
      n.min = Math.max(0, Number(fd.get('min')) || 0);
      n.max = Math.max(0, Number(fd.get('max')) || 0);
      if (n.min && n.max && n.min > n.max) [n.min, n.max] = [n.max, n.min];
      navegar(n);
    });
  }

  // ---------- Detalle de producto ----------
  function producto(main, id) {
    const p = S.producto(id);
    if (!p) return noEncontrado(main, 'Ese producto no existe o ya no está a la venta.');
    const cat = S.categoria(p.categoria);
    const sub = cat && (cat.subcategorias || []).find((x) => x.id === p.subcategoria);
    const cfg = S.config;
    document.title = `${p.nombre} | ${cfg.tienda.nombre}`;

    // Guardar en "vistos recientemente"
    guardar('vistos', [p.id, ...leer('vistos', []).filter((x) => x !== p.id)].slice(0, 12));

    const consultar = S.aConsultar(p);
    const enCarrito = window.Cart.cantidadDe(p.id);
    const restante = S.maximo(p) - enCarrito;
    const combo = consultar ? [] : S.recomendaciones(p, 8).filter((x) => S.disponible(x) && !S.aConsultar(x) && x.categoria !== p.categoria).slice(0, 2);
    const similares = S.productos
      .filter((x) => x.categoria === p.categoria && x.id !== p.id)
      .sort((a, b) => (S.disponible(a) ? 0 : 1) - (S.disponible(b) ? 0 : 1) || (a.subcategoria === p.subcategoria ? 0 : 1) - (b.subcategoria === p.subcategoria ? 0 : 1) || (b.imagen ? 1 : 0) - (a.imagen ? 1 : 0))
      .slice(0, 8);
    const complementos = S.recomendaciones(p, 8, combo.map((x) => x.id)).filter((x) => x.categoria !== p.categoria);
    const dt = descuentoTransferencia();
    const cpGuardado = leer('cp', '');
    const specs = Object.entries(p.especificaciones || {});
    const fotos = [p.imagen, ...(p.imagenes || [])].filter(Boolean);
    const con360 = G.valido(p);
    const M3 = window.Modelo3D; const con3d = !!(M3 && M3.valido(p));
    const ent = cfg.entregas || {};
    const puntos = (ent.puntosEncuentro || []).filter((x) => x.id !== 'otro').map((x) => x.nombre);

    let compra;
    if (consultar) {
      compra = `<div class="ficha-consultar">
          <p>Pasanos tu consulta y te respondemos con el precio y la disponibilidad.</p>
          ${botonWhatsapp(p, 'boton-grande boton-ancho', 'Consultar precio por WhatsApp')}
          <p class="dato-suave">O escribinos al ${esc(cfg.tienda.whatsapp)}${cfg.tienda.email ? ` o a ${esc(cfg.tienda.email)}` : ''}.</p>
        </div>`;
    } else if (S.disponible(p)) {
      compra = `<div class="ficha-botones" data-id="${esc(p.id)}">
          <label class="ficha-cantidad"><span>Cantidad</span>${selector(1, Math.max(1, restante), 'ficha')}</label>
          <button type="button" class="boton boton-compra boton-grande" data-accion="comprar-ahora" data-id="${esc(p.id)}" ${restante <= 0 ? 'disabled' : ''}>Comprar ahora</button>
          <button type="button" class="boton boton-secundario boton-grande" data-accion="agregar" data-id="${esc(p.id)}" ${restante <= 0 ? 'disabled' : ''}>${restante <= 0 ? 'Ya tenés todo el stock' : 'Agregar al carrito'}</button>
          ${botonWhatsapp(p, 'boton-fantasma-wa', 'Consultar por WhatsApp')}
        </div>`;
    } else {
      compra = `<p class="aviso-sin-stock">Se agotó. Escribinos y te avisamos cuando vuelva.</p>${botonWhatsapp(p, 'boton-ancho', 'Avisame cuando vuelva')}`;
    }

    main.innerHTML = `
      ${migas([['Inicio', '#/'], [cat ? cat.nombre : 'Productos', cat ? `#/c/${encodeURIComponent(cat.id)}` : '#/todo'], ...(sub ? [[sub.nombre, `#/c/${encodeURIComponent(cat.id)}?sub=${encodeURIComponent(sub.id)}`]] : []), [p.nombre]])}
      <article class="ficha">
        <div class="ficha-galeria" style="--cat:${cat ? cat.color : '#3B12D9'}">
          ${insignias(p)}
          <div class="ficha-imagen" data-galeria>${con360 ? G.html(p) : Art.producto(p, { clase: 'grande' })}</div>
          ${con3d ? M3.boton() : ''}
          ${fotos.length > 1 || (con360 && fotos.length) || con3d ? `<div class="miniaturas" role="group" aria-label="Fotos del producto">${con360 ? `<button type="button" class="miniatura miniatura-360 activa" data-giro aria-label="Ver el producto en 360 grados" aria-current="true"><img src="${esc(G.ruta(p.giro360, 0, true))}" alt="" loading="lazy"><span aria-hidden="true">360°</span></button>` : ''}${con3d ? M3.miniatura() : ''}${fotos
            .map((f, i) => `<button type="button" class="miniatura ${i === 0 && !con360 ? 'activa' : ''}" data-foto="${esc(f)}" aria-label="Ver foto ${i + 1} de ${fotos.length}" ${i === 0 && !con360 ? 'aria-current="true"' : ''}><img src="${esc(f)}" alt="" loading="lazy"></button>`)
            .join('')}</div>` : ''}
        </div>
        <div class="ficha-info">
          <p class="ficha-marca">${p.marca ? `<a href="#/buscar?q=${encodeURIComponent(p.marca)}">${esc(p.marca)}</a>` : `<span>${esc(nombreCategoriaCorta(p))}</span>`}${p.sku ? `<span class="sku">Modelo ${esc(p.sku)}</span>` : ''}</p>
          <h1>${esc(p.nombre)}</h1>
          ${p.opiniones ? `<p class="valoracion grande">${estrellas(p.rating)}<span>${String(p.rating).replace('.', ',')} (${p.opiniones} opiniones)</span>${p.vendidos ? `<span class="vendidos">+${p.vendidos} vendidos</span>` : ''}</p>` : ''}
          ${precio(p, 'grande')}
          ${!consultar && dt ? `<p class="precio-alternativo">${plata(Math.round(p.precio * (1 - dt)))} pagando con transferencia</p>` : ''}

          <div class="ficha-compra">
            ${consultar ? '' : `<p class="ficha-stock">${estadoStock(p)}${p.stock != null && p.stock > 0 ? `<span class="stock-detalle">(${p.stock} disponibles${enCarrito ? `, ${enCarrito} en tu carrito` : ''})</span>` : enCarrito ? `<span class="stock-detalle">(${enCarrito} en tu carrito)</span>` : ''}</p>`}
            ${compra}
          </div>

          <section class="formas-entrega" aria-labelledby="titulo-entrega">
            <h2 id="titulo-entrega">Cómo te llega</h2>
            <ul>
              <li><strong>Retiro sin cargo en el depósito</strong><span>${esc(ent.deposito ? ent.deposito.direccion : '')}</span></li>
              ${puntos.length ? `<li><strong>Punto de encuentro</strong><span>${esc(puntos.join(', '))} y alrededores</span></li>` : ''}
              <li><strong>Envío a domicilio</strong><span>Calculalo con tu código postal</span></li>
            </ul>
            <form class="calculadora-envio" data-form="cp" novalidate>
              <label for="cp-input" class="visualmente-oculto">Código postal</label>
              <div class="cp-fila">
                <input id="cp-input" name="cp" inputmode="numeric" autocomplete="postal-code" placeholder="Tu código postal" value="${esc(cpGuardado)}" maxlength="8">
                <button type="submit" class="boton boton-secundario">Calcular envío</button>
              </div>
              <div class="cp-resultado" aria-live="polite"></div>
            </form>
          </section>
        </div>
      </article>

      ${combo.length ? `
      <section class="combo" aria-labelledby="titulo-combo">
        <h2 id="titulo-combo">Llevalo con lo que suele comprarse junto</h2>
        <div class="combo-cuerpo">
          <div class="combo-items">
            ${[p, ...combo]
              .map((x, i) => `
              ${i ? '<span class="combo-mas" aria-hidden="true">+</span>' : ''}
              <label class="combo-item">
                <input type="checkbox" value="${esc(x.id)}" checked ${i === 0 ? 'disabled' : ''} data-combo>
                <span class="combo-img">${Art.producto(x)}</span>
                <span class="combo-nombre">${i === 0 ? 'Este producto' : esc(x.nombre)}</span>
                <span class="combo-precio">${plata(x.precio)}</span>
              </label>`)
              .join('')}
          </div>
          <div class="combo-total">
            <p>Total del combo</p>
            <p class="combo-monto" data-combo-total></p>
            <button type="button" class="boton boton-compra" data-accion="agregar-combo">Agregar los seleccionados</button>
          </div>
        </div>
      </section>` : ''}

      ${p.descripcion || specs.length ? `<div class="ficha-detalles">
        ${p.descripcion ? `<section><h2>Descripción</h2><p>${esc(p.descripcion)}</p></section>` : ''}
        ${specs.length ? `<section><h2>Características</h2><table class="specs"><tbody>${specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>` : ''}
      </div>` : ''}

      ${fila(`Más ${cat ? cat.nombre.toLowerCase() : 'productos'}`, similares, cat ? `#/c/${encodeURIComponent(cat.id)}` : null, 'Ver todos')}
      ${fila('También te puede interesar', complementos)}
    `;

    // Galería de fotos
    const visor = $('[data-galeria]', main);
    $$('.miniatura', main).forEach((b) =>
      b.addEventListener('click', () => {
        $$('.miniatura', main).forEach((x) => {
          x.classList.toggle('activa', x === b);
          x === b ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current');
        });
        if (b.hasAttribute('data-giro')) { visor.innerHTML = G.html(p); G.iniciar($('[data-giro360]', visor), p); }
        else if (b.hasAttribute('data-m3d')) M3.abrir(visor, p);
        else visor.innerHTML = `<img class="foto grande" src="${esc(b.dataset.foto)}" alt="${esc(p.nombre)}">`;
      })
    );
    if (con360) G.iniciar($('[data-giro360]', visor), p);
    const abrir3d = $('[data-m3d-abrir]', main);
    if (abrir3d) abrir3d.addEventListener('click', () => { const m = $('.miniatura[data-m3d]', main); if (m) m.click(); visor.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });

    // Combo: total dinámico
    const combos = $$('[data-combo]', main);
    const actualizarCombo = () => {
      const ids = combos.filter((c) => c.checked).map((c) => c.value);
      const total = ids.reduce((a, id) => a + S.producto(id).precio, 0);
      const el = $('[data-combo-total]', main);
      if (el) el.textContent = plata(total);
      const b = $('[data-accion="agregar-combo"]', main);
      if (b) b.textContent = ids.length > 1 ? `Agregar los ${ids.length}` : 'Agregar solo este';
    };
    combos.forEach((c) => c.addEventListener('change', actualizarCombo));
    actualizarCombo();

    // Calculadora de envío
    const formCP = $('[data-form="cp"]', main);
    const calcular = () => {
      const cp = formCP.cp.value.trim();
      const out = $('.cp-resultado', formCP);
      if (!cp) {
        out.innerHTML = '';
        return;
      }
      const r = window.Pricing.cotizarEnvio(cfg, { modo: 'envio', cp }, p.precio || 0);
      if (r.error) {
        out.innerHTML = `<p class="error">${esc(r.error)}</p>`;
        return;
      }
      guardar('cp', cp);
      const ex = cfg.envio.express;
      const conExpress = ex && !r.aCoordinar && ex.zonas.includes(r.zona.id);
      out.innerHTML = `
        <ul class="cp-opciones">
          <li><span>Envío a ${esc(r.zona.nombre)}<small>${esc(r.demora)}</small></span><strong>${r.aCoordinar ? 'A coordinar' : r.costo ? plata(r.costo) : '<span class="gratis">Gratis</span>'}</strong></li>
          ${conExpress ? `<li><span>Envío express<small>${esc(ex.demora)}</small></span><strong>${plata((r.costo || 0) + ex.costo)}</strong></li>` : ''}
        </ul>`;
    };
    formCP.addEventListener('submit', (e) => {
      e.preventDefault();
      calcular();
    });
    if (cpGuardado) calcular();
  }

  // ---------- Pedido confirmado ----------
  function mensajePedido(pedido) {
    const e = pedido.entrega;
    const lineas = [
      `Hola ${S.config.tienda.nombre}! Te paso mi pedido ${pedido.numero}:`,
      '',
      ...pedido.items.map((it) => `• ${it.cantidad} x ${it.nombre}: ${plata(it.subtotal)}`),
      '',
      e.aCoordinar ? 'Envío: a coordinar' : pedido.totales.envio ? `Envío: ${plata(pedido.totales.envio)}` : null,
      pedido.totales.descuentoCupon ? `Cupón ${pedido.cupon}: -${plata(pedido.totales.descuentoCupon)}` : null,
      pedido.totales.descuentoPago ? `Descuento por medio de pago: -${plata(pedido.totales.descuentoPago)}` : null,
      `Total: ${plata(pedido.totales.total)}${e.aCoordinar ? ' + envío' : ''}`,
      `Pago: ${pedido.pago.nombre}`,
      `Entrega: ${e.modo === 'envio' ? `${e.express ? 'Envío express' : 'Envío'} a ${e.direccion} (CP ${e.cp})` : e.lugar}`,
      '',
      `A nombre de ${pedido.comprador.nombre}${pedido.comprador.telefono ? `, tel. ${pedido.comprador.telefono}` : ''}.`,
      pedido.notas ? `Nota: ${pedido.notas}` : null
    ];
    return lineas.filter((x) => x !== null).join('\n');
  }

  function pedidoConfirmado(main, numero) {
    const pedido = leer('ultimo-pedido', null);
    if (!pedido || pedido.numero !== numero) return noEncontrado(main, 'No encontramos ese pedido en este dispositivo.');
    document.title = `Pedido ${pedido.numero} | ${S.config.tienda.nombre}`;
    const e = pedido.entrega;
    const wa = S.whatsapp(mensajePedido(pedido));
    main.innerHTML = `
      <section class="confirmado">
        <div class="confirmado-sello" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="currentColor"/><path d="M19 33l9 9 17-19" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <h1>¡Listo, ${esc(pedido.comprador.nombre.split(' ')[0])}! Reservamos tu pedido</h1>
        <p class="confirmado-numero">Número de pedido <strong>${esc(pedido.numero)}</strong></p>
        ${wa ? `<div class="confirmado-paso">
          <p><strong>Último paso:</strong> mandanos el pedido por WhatsApp y te confirmamos stock, ${pedido.pago.metodo === 'efectivo' ? 'día y lugar de entrega' : 'los datos de pago y la entrega'}.</p>
          <a class="boton boton-wa boton-grande" href="${esc(wa)}" target="_blank" rel="noopener">${iconoWa()}Enviar pedido por WhatsApp</a>
        </div>` : ''}
        <div class="confirmado-grilla">
          <section>
            <h2>${e.modo === 'retiro' ? 'Retiro en depósito' : e.modo === 'encuentro' ? 'Punto de encuentro' : e.express ? 'Envío express' : 'Envío a domicilio'}</h2>
            <p>${e.modo === 'envio' ? `${esc(e.direccion || '')} (CP ${esc(e.cp)})` : esc(e.lugar || '')}</p>
            <p class="dato-suave">${esc(e.demora || '')}</p>
          </section>
          <section>
            <h2>Pago</h2>
            <p>${esc(pedido.pago.nombre)}</p>
            <p class="dato-suave">${esc(pedido.pago.detalle || '')}</p>
          </section>
        </div>
        <table class="tabla-pedido">
          <tbody>
            ${pedido.items.map((it) => `<tr><td>${it.cantidad} ×</td><td>${esc(it.nombre)}</td><td>${plata(it.subtotal)}</td></tr>`).join('')}
          </tbody>
          <tfoot>
            ${pedido.totales.descuentoCupon ? `<tr><td></td><td>Cupón ${esc(pedido.cupon)}</td><td>− ${plata(pedido.totales.descuentoCupon)}</td></tr>` : ''}
            ${pedido.totales.descuentoPago ? `<tr><td></td><td>Descuento por medio de pago</td><td>− ${plata(pedido.totales.descuentoPago)}</td></tr>` : ''}
            <tr><td></td><td>${e.modo === 'envio' ? 'Envío' : 'Entrega'}</td><td>${e.aCoordinar ? 'A coordinar' : pedido.totales.envio ? plata(pedido.totales.envio) : 'Sin cargo'}</td></tr>
            <tr class="total"><td></td><td>Total</td><td>${plata(pedido.totales.total)}</td></tr>
          </tfoot>
        </table>
        ${S.modo === 'demo' ? '<p class="nota-demo">Esto es una demo: el pedido queda guardado solo en este navegador.</p>' : ''}
        <a class="boton boton-fantasma" href="#/">Volver a la tienda</a>
      </section>`;
  }

  // ---------- Cómo comprar ----------
  function ayuda(main) {
    const cfg = S.config;
    const t = cfg.tienda;
    const ent = cfg.entregas || {};
    document.title = `Cómo comprar | ${t.nombre}`;
    const zonas = (cfg.envio.zonas || []).map((z) => `<li><strong>${esc(z.nombre)}</strong><span>${z.costo === null || z.costo === undefined || z.costo === '' ? esc(z.demora) : `${z.costo ? plata(z.costo) : 'Sin cargo'}, ${esc(z.demora)}`}</span></li>`).join('');
    const ex = cfg.envio.express;
    main.innerHTML = `
      ${migas([['Inicio', '#/'], ['Cómo comprar']])}
      <article class="pagina-texto">
        <h1>Cómo comprar en ${esc(t.nombre)}</h1>
        <p class="bajada">Elegís los productos, confirmás el pedido en la web y lo terminamos de coordinar por WhatsApp.</p>

        <section>
          <h2>Pasos</h2>
          <ol class="pasos-compra">
            <li><strong>Armá tu carrito.</strong> Si un producto dice "precio a consultar", escribinos por WhatsApp desde el mismo producto.</li>
            <li><strong>Elegí cómo recibirlo:</strong> envío a domicilio, retiro en el depósito o punto de encuentro.</li>
            <li><strong>Confirmá el pedido</strong> y mandanos el resumen por WhatsApp con el botón que aparece al final.</li>
            <li><strong>Te confirmamos stock y pago</strong> y coordinamos la entrega.</li>
          </ol>
        </section>

        <section>
          <h2>Entregas</h2>
          <ul class="lista-datos">
            ${ent.deposito ? `<li><strong>Retiro en el depósito, sin cargo</strong><span>${esc(ent.deposito.direccion)}. ${esc(ent.deposito.horario || '')}. No tenemos local a la calle.</span></li>` : ''}
            ${(ent.puntosEncuentro || []).length ? `<li><strong>Punto de encuentro</strong><span>${esc(ent.puntosEncuentro.filter((x) => x.id !== 'otro').map((x) => x.nombre).join(', '))} y alrededores. ${esc(ent.detalleEncuentro || '')}</span></li>` : ''}
          </ul>
          <h3>Envío a domicilio</h3>
          <ul class="lista-datos">${zonas}${ex ? `<li><strong>Express en moto</strong><span>${plata(ex.costo)} extra. ${esc(ex.demora)}.</span></li>` : ''}</ul>
        </section>

        <section>
          <h2>Formas de pago</h2>
          <ul class="lista-datos">${(cfg.pagos.metodos || []).map((m) => `<li><strong>${esc(m.nombre)}</strong><span>${esc(m.detalle || '')}</span></li>`).join('')}</ul>
        </section>

        <section>
          <h2>Contacto</h2>
          <ul class="lista-datos">
            <li><strong>WhatsApp</strong><span>${esc(t.whatsapp)}${t.horario ? `. ${esc(t.horario)}` : ''}</span></li>
            ${t.email ? `<li><strong>Email</strong><span>${esc(t.email)}</span></li>` : ''}
            ${t.zona ? `<li><strong>Zona</strong><span>${esc(t.zona)}</span></li>` : ''}
          </ul>
          ${S.whatsapp() ? `<a class="boton boton-wa" href="${esc(S.whatsapp(`Hola ${t.nombre}! Tengo una consulta: `))}" target="_blank" rel="noopener">${iconoWa()}Escribinos por WhatsApp</a>` : ''}
        </section>
      </article>`;
  }

  // ---------- Botón de arrepentimiento ----------
  function arrepentimiento(main) {
    const t = S.config.tienda;
    document.title = `Botón de arrepentimiento | ${t.nombre}`;
    main.innerHTML = `
      ${migas([['Inicio', '#/'], ['Botón de arrepentimiento']])}
      <article class="pagina-texto">
        <h1>Botón de arrepentimiento</h1>
        <p class="bajada">Si compraste a distancia, tenés 10 días corridos desde que recibiste el producto para cancelar la compra, sin explicar el motivo.</p>
        <form class="form-arrepentimiento" id="form-arrepentimiento" novalidate>
          <div class="campos-2">
            <div class="campo"><label for="ar-pedido">Número de pedido</label><input id="ar-pedido" name="pedido" placeholder="Ej.: HT-1001" autocomplete="off"></div>
            <div class="campo"><label for="ar-nombre">Nombre y apellido</label><input id="ar-nombre" name="nombre" autocomplete="name"></div>
            <div class="campo"><label for="ar-contacto">Teléfono o email</label><input id="ar-contacto" name="contacto" autocomplete="email"></div>
            <div class="campo ancho"><label for="ar-detalle">Productos que querés devolver <span class="opcional">(opcional)</span></label><textarea id="ar-detalle" name="detalle" rows="2"></textarea></div>
          </div>
          <p class="error-campo" id="e-ar" role="alert"></p>
          <div class="botones-fila">
            ${S.whatsapp() ? `<button type="submit" class="boton boton-primario" data-via="wa">Enviar por WhatsApp</button>` : ''}
            ${t.email ? `<button type="submit" class="boton boton-secundario" data-via="mail">Enviar por email</button>` : ''}
          </div>
          <p class="ayuda">No hace falta registrarse. Te respondemos con un código de solicitud y cómo seguir.${t.email ? ` Si el botón no abre tu correo, escribinos a ${esc(t.email)}.` : ''}</p>
        </form>
      </article>`;
    const form = $('#form-arrepentimiento', main);
    let via = 'wa';
    form.addEventListener('click', (e) => {
      const b = e.target.closest('[data-via]');
      if (b) via = b.dataset.via;
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      if (!String(d.nombre).trim() || !String(d.contacto).trim()) {
        $('#e-ar', main).textContent = 'Completá tu nombre y un teléfono o email para responderte.';
        return;
      }
      const texto = `Hola ${t.nombre}. Quiero usar el botón de arrepentimiento.\nPedido: ${d.pedido || 'sin número'}\nNombre: ${d.nombre}\nContacto: ${d.contacto}${d.detalle ? `\nProductos: ${d.detalle}` : ''}`;
      const url = via === 'mail' ? `mailto:${t.email}?subject=${encodeURIComponent('Botón de arrepentimiento ' + (d.pedido || ''))}&body=${encodeURIComponent(texto)}` : S.whatsapp(texto);
      window.open(url, '_blank', 'noopener');
    });
  }

  function noEncontrado(main, mensaje) {
    document.title = `No encontrado | ${S.config.tienda.nombre}`;
    main.innerHTML = `
      <section class="sin-resultados pagina-404">
        ${Art.svg({ tipo: 'cable', color: '#D9D7E6', acento: '#B9B5CC', puntas: ['usb-c', 'usb-a'] }, { clase: 'vacio-arte' })}
        <h1>Esta página se desenchufó</h1>
        <p>${esc(mensaje || 'No encontramos lo que buscabas.')}</p>
        <a class="boton boton-primario" href="#/">Ir al inicio</a>
      </section>`;
  }

  // ---------- Buscador del encabezado ----------
  function iniciarBuscador() {
    const form = $('#buscador');
    const input = $('#buscar-input');
    const lista = $('#sugerencias');
    let activo = -1;

    const cerrar = () => {
      lista.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      activo = -1;
    };
    const opciones = () => $$('[role="option"]', lista);
    const marcar = (i) => {
      const ops = opciones();
      ops.forEach((o, j) => o.setAttribute('aria-selected', j === i ? 'true' : 'false'));
      activo = i;
      if (ops[i]) input.setAttribute('aria-activedescendant', ops[i].id);
      else input.removeAttribute('aria-activedescendant');
    };

    const resaltar = (texto, q) => {
      const ts = window.Search.tokens(q).filter((t) => t.length > 1);
      let out = esc(texto);
      ts.forEach((t) => {
        const re = new RegExp(`(^|[\\s(])(${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        out = out.replace(re, '$1<mark>$2</mark>');
      });
      return out;
    };

    const mostrar = () => {
      const q = input.value.trim();
      let html = '';
      let n = 0;
      if (!q) {
        const rec = window.Search.recientes.lista();
        if (rec.length) {
          html += `<li class="sug-titulo" role="presentation">Búsquedas recientes <button type="button" class="enlace-chico" data-accion="limpiar-recientes">Borrar</button></li>`;
          html += rec.map((t) => `<li role="option" id="sug-${n++}" data-ir="#/buscar?q=${encodeURIComponent(t)}" class="sug-termino">${esc(t)}</li>`).join('');
        }
        html += `<li class="sug-titulo" role="presentation">Lo más buscado</li>`;
        html += window.Search.POPULARES.map((t) => `<li role="option" id="sug-${n++}" data-ir="#/buscar?q=${encodeURIComponent(t)}" class="sug-termino">${esc(t)}</li>`).join('');
      } else {
        const s = window.Search.sugerencias(q);
        html += s.categorias.map((c) => `<li role="option" id="sug-${n++}" data-ir="#/c/${encodeURIComponent(c.id)}" class="sug-categoria">Ver todo en <strong>${esc(c.nombre)}</strong></li>`).join('');
        html += s.productos
          .map((p) => `<li role="option" id="sug-${n++}" data-ir="${urlProducto(p)}" class="sug-producto">
            <span class="sug-img">${Art.producto(p)}</span>
            <span class="sug-texto"><span class="sug-nombre">${resaltar(p.nombre, q)}</span><span class="sug-precio">${S.aConsultar(p) ? 'Precio a consultar' : plata(p.precio)}${!S.disponible(p) ? ' <em>Sin stock</em>' : ''}</span></span>
          </li>`)
          .join('');
        if (s.total) html += `<li role="option" id="sug-${n++}" data-ir="#/buscar?q=${encodeURIComponent(q)}" class="sug-todos">Ver los ${s.total} resultados para “${esc(q)}”</li>`;
        else {
          const corr = window.Search.sugerirCorreccion(q);
          html += corr
            ? `<li role="option" id="sug-${n++}" data-ir="#/buscar?q=${encodeURIComponent(corr)}" class="sug-todos">¿Quisiste decir <strong>${esc(corr)}</strong>?</li>`
            : `<li class="sug-vacio" role="presentation">No hay productos que coincidan con “${esc(q)}”</li>`;
        }
      }
      lista.innerHTML = html;
      lista.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      activo = -1;
    };

    const actualizar = debounce(mostrar, 90);
    input.addEventListener('input', actualizar);
    input.addEventListener('focus', mostrar);
    input.addEventListener('keydown', (e) => {
      const ops = opciones();
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (lista.hidden) mostrar();
        marcar(Math.min(ops.length - 1, activo + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        marcar(Math.max(-1, activo - 1));
      } else if (e.key === 'Escape') {
        cerrar();
      } else if (e.key === 'Enter' && activo >= 0 && ops[activo]) {
        e.preventDefault();
        ir(ops[activo].dataset.ir);
      }
    });
    lista.addEventListener('mousedown', (e) => {
      if (e.target.closest('[data-accion="limpiar-recientes"]')) {
        e.preventDefault();
        window.Search.recientes.limpiar();
        mostrar();
        return;
      }
      const op = e.target.closest('[data-ir]');
      if (op) {
        e.preventDefault();
        ir(op.dataset.ir);
      }
    });
    input.addEventListener('blur', () => setTimeout(cerrar, 120));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      if (!q) return input.focus();
      ir(`#/buscar?q=${encodeURIComponent(q)}`);
    });

    function ir(destino) {
      const m = /[?&]q=([^&]+)/.exec(destino);
      if (m) {
        const q = decodeURIComponent(m[1]);
        window.Search.recientes.sumar(q);
        input.value = q;
      } else input.value = '';
      cerrar();
      input.blur();
      location.hash = destino;
    }
  }

  // ---------- Navegación de categorías ----------
  function nav() {
    const el = $('#nav-categorias');
    if (!el) return;
    const ruta = location.hash;
    const hayOfertas = S.productos.some((p) => S.enOferta(p));
    el.innerHTML = `
      ${window.Max ? `<li><a href="#/black" class="nav-black ${ruta.startsWith('#/black') ? 'activo' : ''}">Black</a></li>` : ''}
      ${window.Lab ? `<li><a href="#/lab" class="nav-lab ${ruta.startsWith('#/lab') ? 'activo' : ''}">Lab</a></li>` : ''}
      ${hayOfertas ? `<li><a href="#/ofertas" class="nav-oferta ${ruta.startsWith('#/ofertas') ? 'activo' : ''}">Ofertas</a></li>` : ''}
      ${S.categorias.map((c) => `<li><a href="#/c/${encodeURIComponent(c.id)}" class="${ruta.startsWith('#/c/' + c.id) ? 'activo' : ''}" style="--cat:${esc(c.color)}">${esc(c.nombre)}</a></li>`).join('')}
      <li><a href="#/todo" class="${ruta.startsWith('#/todo') ? 'activo' : ''}">Todo</a></li>`;
  }

  window.Views = { selector, precio, tarjeta, grilla, fila, inicio, catalogo, producto, pedidoConfirmado, ayuda, arrepentimiento, noEncontrado, iniciarBuscador, nav, urlProducto, iconoWa };
})();
