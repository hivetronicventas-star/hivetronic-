/* novedades/comparar-tabla.js — 2026-12-19 — "Comparalos": la pantalla #/comparar.
   Idea tomada de Samsung (samsung.com, "Compare models": hasta 3 equipos en columnas, el botón
   "Show me the differences" y un botón de compra en cada columna). Hecho a la manera de Hivetronic:
   columnas con foto, precio y botón para agregar; filas con los datos REALES de cada ficha (precio con
   transferencia, stock, marca, modelo y todas las características), las que cambian marcadas,
   "Mostrame solo las diferencias", barras cuando los números se pueden comparar (mAh, W, GB, horas…),
   "Sumá otro" con parecidos, guardados y vistos, link para compartir y consulta por WhatsApp.
   La elección vive en 'nv-comparar' (la arma novedades/comparar.js desde la ficha); el link lleva los productos. */
(function () {
  'use strict';
  try {
    const CLAVE = 'nv-comparar';
    const MAX = 3;
    const U = window.U;
    const S = window.Store;
    const esc = U.esc;
    const reducir = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const CRUZ = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

    // ---------- Lista ----------
    function leer() {
      const v = U.leer(CLAVE, []);
      return Array.isArray(v) ? v.filter((id, i, a) => typeof id === 'string' && S.producto(id) && a.indexOf(id) === i).slice(0, MAX) : [];
    }
    const esta = (id) => leer().indexOf(id) !== -1;
    function guardar(lista) {
      U.guardar(CLAVE, lista.slice(0, MAX));
    }
    const linkComparacion = (lista) => location.href.split('#')[0] + '#/comparar?ids=' + lista.map(encodeURIComponent).join(',');
    const foto = (p) => window.Art.producto(p).replace(/\salt="[^"]*"/, ' alt=""');
    const corto = (t, n) => (t.length > n ? t.slice(0, n - 1).trim() + '…' : t);

    // ---------- Datos de la comparación (todo sale de window.Store) ----------
    function descuentoTransferencia() {
      const m = ((S.config.pagos || {}).metodos || []).find((x) => x.id === 'transferencia');
      return m && m.descuento > 0 ? m.descuento : 0;
    }
    function tipo(p) {
      const c = S.categoria(p.categoria);
      const sub = c && (c.subcategorias || []).find((x) => x.id === p.subcategoria);
      return c ? c.nombre + (sub ? ' · ' + sub.nombre : '') : null;
    }
    function disponibilidad(p) {
      if (S.aConsultar(p)) return 'Precio a consultar';
      return S.disponible(p) ? 'Disponible' : 'Sin stock';
    }
    const UNIDADES = { mah: 'mAh', wh: 'Wh', w: 'W', gb: 'GB', tb: 'TB', mb: 'MB', h: 'h', hs: 'h', hora: 'h', horas: 'h', m: 'm', metro: 'm', metros: 'm', cm: 'cm', mm: 'mm', hz: 'Hz', khz: 'kHz', dpi: 'DPI', mbps: 'Mbps', v: 'V', a: 'A' };
    const RE_MEDIDA = /(\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?)\s*(mAh|Wh|W|GB|TB|MB|horas|hora|hs|h|metros|metro|m|cm|mm|kHz|Hz|DPI|Mbps|V|A)(?![a-zA-ZáéíóúñÁÉÍÓÚÑ])/g;
    // Un solo número con unidad en el texto; si hay más ("5 V / 2 A") no se dibuja barra
    const NOMBRE = [['mAh', 'Capacidad'], ['W', 'Potencia'], ['GB', 'Capacidad'], ['TB', 'Capacidad']];
    function medida(v) {
      if (v == null) return null;
      const ms = Array.from(String(v).matchAll(RE_MEDIDA));
      if (ms.length !== 1) return null;
      const n = Number(ms[0][1].replace(/\./g, '').replace(',', '.'));
      const u = UNIDADES[ms[0][2].toLowerCase()];
      return n > 0 && u ? { n, u } : null;
    }

    function filas(ps) {
      const out = [];
      const dt = descuentoTransferencia();
      const esp = (p) => p.especificaciones || {};
      out.push({ grupo: 'Precio y stock' });
      if (dt) out.push({ k: 'Con transferencia', vals: ps.map((p) => (S.aConsultar(p) ? null : U.plata(Math.round(p.precio * (1 - dt))))) });
      if (ps.some((p) => S.enOferta(p))) out.push({ k: 'Precio anterior', vals: ps.map((p) => (S.enOferta(p) ? U.plata(p.precioAnterior) : null)) });
      out.push({ k: 'Disponibilidad', vals: ps.map(disponibilidad) });
      out.push({ grupo: 'De la ficha' });
      out.push({ k: 'Marca', vals: ps.map((p) => p.marca || esp(p).Marca || null) });
      out.push({ k: 'Modelo', vals: ps.map((p) => p.sku || esp(p).Modelo || null) });
      out.push({ k: 'Categoría', vals: ps.map(tipo) });
      const claves = [];
      ps.forEach((p) => Object.keys(esp(p)).forEach((k) => { if (!/^(marca|modelo)$/i.test(k.trim()) && claves.indexOf(k) === -1) claves.push(k); }));
      claves.forEach((k) => out.push({ k, vals: ps.map((p) => { const v = esp(p)[k]; return v == null || String(v).trim() === '' ? null : String(v); }) }));
      // Si la ficha no trae mAh, W o GB pero el nombre del producto sí (una sola vez), se usa y se aclara "según el nombre"
      NOMBRE.forEach(([u, etiqueta]) => {
        const delNombre = ps.map((p) => {
          const ms = Array.from(String(p.nombre || '').matchAll(RE_MEDIDA)).filter((m) => UNIDADES[m[2].toLowerCase()] === u);
          return ms.length === 1 ? ms[0][1] + ' ' + u : null;
        });
        if (!delNombre.some(Boolean)) return;
        const misma = (m) => m && (m.u === u || (/^[GT]B$/.test(u) && /^[GT]B$/.test(m.u)));
        let f = out.find((x) => x.vals && x.vals.some((v) => misma(medida(v))));
        if (!f) { f = { k: etiqueta, vals: ps.map(() => null) }; out.push(f); }
        f.vals.forEach((v, i) => {
          if (v == null && delNombre[i]) { f.vals[i] = delNombre[i]; (f.origen = f.origen || [])[i] = true; }
        });
      });
      return out.filter((f) => f.grupo || f.vals.some((v) => v != null)).map((f) => {
        if (f.grupo) return f;
        const claveV = (v) => (v == null ? '—' : U.norm(v).replace(/\s+/g, ' '));
        const conDato = f.vals.filter((v) => v != null);
        // "Cambia" solo si al menos dos fichas dan el dato y no coinciden; si alguna no lo dice, queda "parcial" (sin marcar)
        f.distinto = conDato.length > 1 && new Set(conDato.map(claveV)).size > 1;
        f.parcial = !f.distinto && ps.length > 1 && conDato.length < ps.length;
        const ms = f.vals.map(medida);
        const unidad = ms.find(Boolean) && ms.find(Boolean).u;
        if (ps.length > 1 && conDato.length > 1 && f.vals.every((v, i) => v == null || (ms[i] && ms[i].u === unidad))) {
          const max = Math.max.apply(null, ms.filter(Boolean).map((m) => m.n));
          f.barras = ms.map((m) => (m ? Math.max(0.04, m.n / max) : 0));
        }
        return f;
      });
    }

    // ---------- Pantalla ----------
    let vistaActual = null;
    let soloDif = false;
    let primeraVez = true;
    let io = null;

    function columnaProducto(p, precioMin, varios) {
      const cat = S.categoria(p.categoria);
      const consultar = S.aConsultar(p);
      const barato = varios && !consultar && Number(p.precio) === precioMin;
      let boton;
      if (consultar) boton = S.whatsapp('') ? `<a class="boton boton-wa boton-chico nv-cmp-btn" href="${esc(S.whatsapp(S.textoConsulta(p)))}" target="_blank" rel="noopener">Consultar</a>` : '';
      else if (!S.disponible(p)) boton = '<button type="button" class="boton boton-apagado boton-chico nv-cmp-btn" disabled>Sin stock</button>';
      else boton = `<button type="button" class="boton boton-compra boton-chico nv-cmp-btn" data-accion="agregar-rapido" data-id="${esc(p.id)}" aria-label="Agregar ${esc(p.nombre)} al carrito">Agregar</button>`;
      return `<div class="nv-cmp-prod" role="columnheader" style="--cat:${esc(cat ? cat.color : '#3B12D9')}">
        <button type="button" class="nv-cmp-quitar" data-nv-cmp-quitar="${esc(p.id)}" aria-label="Sacar ${esc(p.nombre)} de la comparación">${CRUZ}</button>
        <a class="nv-cmp-foto" href="#/p/${encodeURIComponent(p.id)}" tabindex="-1" aria-hidden="true">${foto(p)}</a>
        <a class="nv-cmp-nombre" href="#/p/${encodeURIComponent(p.id)}">${esc(p.nombre)}</a>
        <p class="nv-cmp-precio">${consultar ? '<span class="nv-cmp-consultar">A consultar</span>' : esc(U.plata(p.precio))}</p>
        ${barato ? '<p class="nv-cmp-tag">Más barato</p>' : ''}
        ${boton}
      </div>`;
    }

    function dibujar(vista) {
      vistaActual = vista;
      const lista = leer();
      const ps = lista.map((id) => S.producto(id));
      const cols = ps.length >= MAX ? MAX : ps.length + 1;
      document.title = 'Comparalos | ' + S.config.tienda.nombre;
      try { history.replaceState(history.state, '', lista.length ? '#/comparar?ids=' + lista.map(encodeURIComponent).join(',') : '#/comparar'); } catch (e) { /* nada */ }
      if (io) { io.disconnect(); io = null; }
      const mini = document.querySelector('.nv-cmp-mini');
      if (mini) mini.remove();

      const cabeza = `<header class="nv-cmp-cabeza">
          <div class="nv-cmp-slots" aria-hidden="true">${[0, 1, 2].map((i) => `<span class="${i < ps.length ? 'nv-cmp-slot-si' : ''}"></span>`).join('')}</div>
          <p class="nv-cmp-ojo">Comparador</p>
          <h1>Comparalos</h1>
          <p class="nv-cmp-bajada">Hasta 3 productos lado a lado, con los datos de cada ficha.</p>
        </header>`;

      if (!ps.length) {
        vista.innerHTML = `<section class="nv-cmp">${cabeza}
          <div class="nv-cmp-vacio">
            <p><strong>Todavía no elegiste nada para comparar.</strong></p>
            <p>En cualquier producto tocá <span class="nv-cmp-chip">${ICONO}Comparar</span>, o elegí desde acá.</p>
            <button type="button" class="boton boton-primario" data-nv-cmp="sumar">${ICONO}Elegir productos</button>
          </div></section>`;
        return;
      }

      const precios = ps.filter((p) => !S.aConsultar(p)).map((p) => Number(p.precio));
      const precioMin = precios.length > 1 && new Set(precios).size > 1 ? Math.min.apply(null, precios) : -1;
      const fs = filas(ps);
      const cuantasDif = fs.filter((f) => !f.grupo && f.distinto).length;
      const hueco = ps.length < MAX ? `<div class="nv-cmp-prod nv-cmp-hueco" role="columnheader"><button type="button" class="nv-cmp-sumar" data-nv-cmp="sumar"><span class="nv-cmp-mas" aria-hidden="true">+</span><span>${ps.length === 1 ? 'Sumá otro para comparar' : 'Sumá un tercero'}</span></button></div>` : '';
      const celdaHueco = ps.length < MAX ? '<span class="nv-cmp-v nv-cmp-v-hueco" role="cell"></span>' : '';
      let i = 0;
      const cuerpo = fs.map((f) => {
        if (f.grupo) return `<div class="nv-cmp-grupo" aria-hidden="true"><span>${esc(f.grupo)}</span></div>`;
        i += 1;
        return `<div class="nv-cmp-fila${f.distinto ? ' nv-cmp-distinto' : f.parcial ? ' nv-cmp-parcial' : ''}" role="row" style="--i:${Math.min(i, 14)}">
          <span class="nv-cmp-k" role="rowheader">${esc(f.k)}${f.distinto ? '<span class="nv-cmp-dif"><span class="visualmente-oculto">(</span>cambia<span class="visualmente-oculto">)</span></span>' : ''}</span>
          ${f.vals.map((v, j) => `<span class="nv-cmp-v" role="cell">${v == null ? '<span class="nv-cmp-nada">—<span class="visualmente-oculto">sin dato</span></span>' : `<span class="nv-cmp-txt">${esc(v)}</span>${f.origen && f.origen[j] ? '<span class="nv-cmp-origen">según el nombre</span>' : ''}`}${f.barras && v != null ? `<span class="nv-cmp-barra" aria-hidden="true"><i style="--b:${f.barras[j].toFixed(3)}"></i></span>` : ''}</span>`).join('')}
          ${celdaHueco}
        </div>`;
      }).join('');

      vista.innerHTML = `<section class="nv-cmp${soloDif ? ' nv-cmp-solo' : ''}">${cabeza}
        ${ps.length === 1 ? '<p class="nv-cmp-aviso">Sumá otro producto para ver en qué se diferencian.</p>' : ''}
        <div class="nv-cmp-control">
          <button type="button" class="nv-cmp-switch" role="switch" aria-checked="${soloDif}" data-nv-cmp="solo" ${ps.length < 2 ? 'disabled' : ''}><span class="nv-cmp-switch-pista" aria-hidden="true"><span></span></span>Mostrame solo las diferencias</button>
          ${ps.length > 1 ? `<p class="nv-cmp-cuenta"><strong>${cuantasDif}</strong> ${cuantasDif === 1 ? 'dato cambia' : 'datos cambian'}</p>` : ''}
        </div>
        <div class="nv-cmp-tabla${primeraVez && !reducir() ? ' nv-cmp-escanea' : ''}" role="table" aria-label="Comparación de ${ps.length} ${ps.length === 1 ? 'producto' : 'productos'}" style="--cols:${cols}">
          <div class="nv-cmp-fila nv-cmp-prods" role="row">
            <span class="nv-cmp-k nv-cmp-k-cab" role="columnheader"><span class="visualmente-oculto">Dato</span></span>
            ${ps.map((p) => columnaProducto(p, precioMin, ps.length > 1)).join('')}
            ${hueco}
          </div>
          ${cuerpo}
          ${soloDif && !fs.some((f) => f.distinto || f.parcial) ? '<p class="nv-cmp-iguales">En lo demás, la ficha dice lo mismo para todos.</p>' : ''}
        </div>
        <p class="nv-cmp-fuente">Datos tomados de la ficha de cada producto. Si falta alguno, aparece con una raya.</p>
        <div class="nv-cmp-pie">
          ${S.whatsapp('') && ps.length > 1 ? `<a class="boton boton-wa" href="${esc(S.whatsapp(textoWhatsapp(ps)))}" target="_blank" rel="noopener">${window.Views && window.Views.iconoWa ? window.Views.iconoWa() : ''}Preguntanos cuál te conviene</a>` : ''}
          <button type="button" class="boton boton-secundario" data-nv-cmp="compartir">Compartir la comparación</button>
          <button type="button" class="nv-cmp-vaciar" data-nv-cmp="vaciar">Empezar de nuevo</button>
        </div>
      </section>
      <div class="nv-cmp-mini" aria-hidden="true" style="--cols:${cols}"><div class="nv-cmp-mini-in">
        <span class="nv-cmp-mini-k"></span>
        ${ps.map((p) => `<span class="nv-cmp-mini-p"><span class="nv-cmp-mini-f">${foto(p)}</span><span class="nv-cmp-mini-n">${esc(corto(p.nombre, 42))}</span></span>`).join('')}
        ${ps.length < MAX ? '<span></span>' : ''}
      </div></div>`;
      primeraVez = false;
      miniCabecera(vista);
    }

    function topeEncabezado() {
      const h = document.querySelector('.encabezado');
      if (!h) return 0;
      const r = h.getBoundingClientRect();
      return Math.max(0, Math.round(r.bottom));
    }

    function miniCabecera(vista) {
      const prods = vista.querySelector('.nv-cmp-prods');
      const mini = vista.querySelector('.nv-cmp-mini');
      if (!prods || !mini || !window.IntersectionObserver) return;
      document.body.appendChild(mini);
      const actualizar = () => {
        if (!vista.isConnected) { mini.remove(); if (io) { io.disconnect(); io = null; } return; }
        const tope = topeEncabezado();
        mini.style.top = tope + 'px';
        const r = prods.getBoundingClientRect();
        const tabla = vista.querySelector('.nv-cmp-tabla');
        const fin = tabla ? tabla.getBoundingClientRect().bottom : 0;
        mini.classList.toggle('nv-cmp-mini-ve', r.bottom < tope + 8 && fin > tope + 90);
      };
      io = new IntersectionObserver(actualizar, { threshold: [0, 0.25, 0.5, 1] });
      io.observe(prods);
      const tabla = vista.querySelector('.nv-cmp-tabla');
      if (tabla) io.observe(tabla);
      window.addEventListener('scroll', onScroll, { passive: true });
      escuchaScroll = actualizar;
      actualizar();
    }
    let escuchaScroll = null;
    let pendiente = false;
    function onScroll() {
      if (pendiente || !escuchaScroll) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; if (escuchaScroll) escuchaScroll(); });
    }

    function textoWhatsapp(ps) {
      const lineas = ps.map((p) => `• ${p.nombre}${S.aConsultar(p) ? ' — precio a consultar' : ' — ' + U.plata(p.precio)}`);
      return `Hola ${S.config.tienda.nombre}! Estoy comparando:\n${lineas.join('\n')}\n¿Cuál me conviene? ${linkComparacion(ps.map((p) => p.id))}`;
    }

    async function compartir() {
      const lista = leer();
      if (!lista.length) return;
      const url = linkComparacion(lista);
      try {
        if (navigator.share) { await navigator.share({ title: 'Comparación en ' + S.config.tienda.nombre, text: lista.map((id) => S.producto(id).nombre).join(' vs. '), url }); return; }
      } catch (err) { if (err && err.name === 'AbortError') return; }
      try {
        await navigator.clipboard.writeText(url);
        U.aviso('Link de la comparación copiado.');
      } catch (err) { window.prompt('Copiá el link de la comparación:', url); }
    }

    // ---------- Hoja "Sumá otro" ----------
    let hoja = null;
    let volverA = null;

    function opcion(p) {
      return `<button type="button" class="nv-cmp-op" data-nv-cmp-sumar="${esc(p.id)}">
        <span class="nv-cmp-op-f">${foto(p)}</span>
        <span class="nv-cmp-op-t"><span class="nv-cmp-op-n">${esc(p.nombre)}</span><span class="nv-cmp-op-p">${S.aConsultar(p) ? 'Precio a consultar' : esc(U.plata(p.precio))}${S.disponible(p) ? '' : ' · sin stock'}</span></span>
        <span class="nv-cmp-op-mas" aria-hidden="true">+</span>
        <span class="visualmente-oculto">Sumar a la comparación</span>
      </button>`;
    }

    function sugerencias(q) {
      const lista = leer();
      const libre = (p) => p && lista.indexOf(p.id) === -1;
      const orden = (base) => (a, b) => (S.disponible(a) ? 0 : 1) - (S.disponible(b) ? 0 : 1) || (base && a.subcategoria === base.subcategoria ? 0 : 1) - (base && b.subcategoria === base.subcategoria ? 0 : 1) || (b.imagen ? 1 : 0) - (a.imagen ? 1 : 0);
      if (q) {
        const partes = U.norm(q).split(/\s+/).filter(Boolean);
        const r = S.productos.filter((p) => {
          if (!libre(p)) return false;
          const c = S.categoria(p.categoria);
          const t = U.norm(`${p.nombre} ${p.marca || ''} ${c ? c.nombre : ''}`);
          return partes.every((x) => t.indexOf(x) !== -1);
        }).sort(orden(null)).slice(0, 24);
        return r.length ? `<h3>Resultados</h3>${r.map(opcion).join('')}` : '<p class="nv-cmp-hoja-nada">No encontramos productos con esa búsqueda.</p>';
      }
      const base = lista.length ? S.producto(lista[0]) : null;
      let html = '';
      if (base) {
        const par = S.productos.filter((p) => libre(p) && p.categoria === base.categoria).sort(orden(base)).slice(0, 12);
        if (par.length) html += `<h3>Parecidos</h3>${par.map(opcion).join('')}`;
      }
      const gd = (U.leer('nv-guardados', []) || []).map((id) => S.producto(id)).filter(libre).slice(0, 8);
      if (gd.length) html += `<h3>Tus guardados</h3>${gd.map(opcion).join('')}`;
      const vistos = (U.leer('vistos', []) || []).map((id) => S.producto(id)).filter(libre).slice(0, 8);
      if (vistos.length) html += `<h3>Vistos hace poco</h3>${vistos.map(opcion).join('')}`;
      return html || '<p class="nv-cmp-hoja-nada">Buscá un producto por nombre o marca.</p>';
    }

    function abrirHoja(desde) {
      cerrarHoja(true);
      volverA = desde || document.activeElement;
      hoja = document.createElement('div');
      hoja.className = 'nv-cmp-hoja';
      hoja.innerHTML = `<div class="nv-cmp-hoja-fondo" data-nv-cmp="cerrar"></div>
        <div class="nv-cmp-hoja-caja" role="dialog" aria-modal="true" aria-labelledby="nv-cmp-hoja-t">
          <header class="nv-cmp-hoja-cab"><h2 id="nv-cmp-hoja-t" tabindex="-1">Sumá a la comparación</h2><button type="button" class="nv-cmp-hoja-x" data-nv-cmp="cerrar" aria-label="Cerrar">${CRUZ}</button></header>
          <label class="visualmente-oculto" for="nv-cmp-q">Buscar un producto</label>
          <input id="nv-cmp-q" class="nv-cmp-hoja-q" type="search" placeholder="Buscá por nombre o marca" autocomplete="off" enterkeyhint="search">
          <div class="nv-cmp-hoja-lista">${sugerencias('')}</div>
        </div>`;
      document.body.appendChild(hoja);
      U.bloquearScroll(true);
      const q = hoja.querySelector('.nv-cmp-hoja-q');
      const listaEl = hoja.querySelector('.nv-cmp-hoja-lista');
      q.addEventListener('input', U.debounce(() => { listaEl.innerHTML = sugerencias(q.value.trim()); listaEl.scrollTop = 0; }, 120));
      requestAnimationFrame(() => {
        if (!hoja) return;
        hoja.classList.add('nv-cmp-hoja-abierta');
        // Con mouse se escribe directo; en el celular no se abre el teclado encima de las sugerencias
        const fino = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
        (fino ? q : hoja.querySelector('#nv-cmp-hoja-t')).focus();
      });
    }

    function cerrarHoja(sinFoco) {
      if (!hoja) return;
      hoja.remove();
      hoja = null;
      U.bloquearScroll(false);
      if (!sinFoco && volverA && volverA.isConnected) volverA.focus({ preventScroll: true });
      volverA = null;
    }

    document.addEventListener('keydown', (e) => {
      if (!hoja) return;
      if (e.key === 'Escape') { e.preventDefault(); cerrarHoja(); return; }
      if (e.key !== 'Tab') return;
      const f = Array.from(hoja.querySelectorAll('button, input, [href]')).filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });

    // ---------- Clics ----------
    const redibujar = (foco) => {
      if (!vistaActual || !vistaActual.isConnected) return;
      dibujar(vistaActual);
      const f = foco && vistaActual.querySelector(foco);
      if (f) f.focus({ preventScroll: true });
    };
    document.addEventListener('click', (e) => {
      try {
        const quitar = e.target.closest('[data-nv-cmp-quitar]');
        if (quitar) {
          const id = quitar.dataset.nvCmpQuitar;
          const antes = leer();
          guardar(antes.filter((x) => x !== id));
          redibujar('[data-nv-cmp-quitar], [data-nv-cmp="sumar"]');
          const p = S.producto(id);
          U.aviso(`Sacaste ${p ? corto(p.nombre, 40) : 'el producto'}`, { accion: { texto: 'Deshacer', fn: () => { guardar(antes); redibujar(); } } });
          return;
        }
        const sumar = e.target.closest('[data-nv-cmp-sumar]');
        if (sumar) {
          const lista = leer();
          if (lista.length < MAX) guardar(lista.concat(sumar.dataset.nvCmpSumar));
          cerrarHoja(true);
          redibujar('.nv-cmp-switch');
          return;
        }
        const acc = e.target.closest('[data-nv-cmp]');
        if (!acc) return;
        const que = acc.dataset.nvCmp;
        if (que === 'sumar') abrirHoja(acc);
        else if (que === 'cerrar') cerrarHoja();
        else if (que === 'solo') { soloDif = !soloDif; redibujar('.nv-cmp-switch'); }
        else if (que === 'compartir') compartir();
        else if (que === 'vaciar') {
          const antes = leer();
          guardar([]);
          redibujar();
          U.aviso('Vaciaste la comparación', { accion: { texto: 'Deshacer', fn: () => { guardar(antes); redibujar(); } } });
        }
      } catch (err) { console.warn('Comparar:', err); }
    });

    window.addEventListener('resize', U.debounce(() => { if (escuchaScroll) escuchaScroll(); }, 150));
    window.addEventListener('storage', (e) => { if (e.key === 'hivetronic:' + CLAVE) redibujar(); });

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['comparar-tabla'] = {
      vista(d) {
        try {
          if (((d && d.partes && d.partes[0]) || '') === 'comparar') return;
          vistaActual = null;
          escuchaScroll = null;
          if (io) { io.disconnect(); io = null; }
          const mini = document.querySelector('.nv-cmp-mini');
          if (mini) mini.remove();
          cerrarHoja(true);
        } catch (err) { console.warn('Comparar:', err); }
      },
      pantalla(vista, info) {
        try {
          const ids = info && info.params && info.params.get('ids');
          if (ids) {
            const lista = ids.split(',').map((x) => { try { return decodeURIComponent(x); } catch (e) { return ''; } }).filter((id) => S.producto(id));
            if (lista.length) U.guardar(CLAVE, lista.slice(0, MAX));
          }
          primeraVez = true;
          cerrarHoja(true);
          dibujar(vista);
        } catch (err) {
          console.warn('Comparar:', err);
          vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir el comparador</h1><p>Probá de nuevo en un rato.</p></section>';
        }
      }
    };
  } catch (err) { console.warn('Comparar:', err); }
})();
