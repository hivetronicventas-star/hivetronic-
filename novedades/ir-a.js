/* novedades/ir-a.js — 2026-12-23 — "Ir a…": barra de la ficha con índice y compra a mano.
   Idea tomada de Sonos (sonos.com, el menú de la ficha que lleva directo a cada parte: características,
   medidas, conexiones, qué trae la caja). Hecho a la manera de Hivetronic, pensado para el celular:
   - Cuando la compra queda arriba (ya bajaste), aparece abajo una barra con el precio de hoy y "Agregar".
   - El botón de la izquierda dice en qué parte de la ficha estás y abre la lista de todas las partes que
     tiene ESA ficha (se arma sola con los títulos, incluidas las mejoras que se carguen), con un riel que
     se llena a medida que bajás. Tocás una y te lleva ahí.
   - Una línea fina arriba de la barra muestra cuánto de la ficha recorriste.
   - Si el producto es a consultar o está sin stock, en lugar de "Agregar" va el botón de WhatsApp.
   - La barra se esconde con el teclado abierto, con paneles abiertos y arriba de todo. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const plata = (n) => '$ ' + Math.round(n).toLocaleString('es-AR');
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const raiz = document.documentElement;

    const ICONO_LISTA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="6" r="1.6"/><circle cx="5" cy="12" r="1.6"/><circle cx="5" cy="18" r="1.6"/><path d="M9.5 6H20M9.5 12H20M9.5 18H17"/></svg>';
    const ICONO_FLECHA = '<svg class="nv-ir-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14l5-5 5 5"/></svg>';

    let barra = null, fondo = null, producto = null, vistaActual = null, secciones = [], actual = 0, visible = false;
    let ultimaLectura = 0, pendiente = false, tecladoAbierto = false;

    // ---------- La barra (una sola, se reutiliza entre fichas) ----------
    function crear() {
      if (barra) return;
      fondo = document.createElement('div');
      fondo.className = 'nv-ir-fondo';
      fondo.hidden = true;
      fondo.addEventListener('click', () => cerrar(false));
      barra = document.createElement('div');
      barra.className = 'nv-ir';
      barra.setAttribute('role', 'region');
      barra.setAttribute('aria-label', 'Índice y compra de esta ficha');
      barra.innerHTML = `
        <div class="nv-ir-pop" id="nv-ir-pop" hidden>
          <p class="nv-ir-pop-t" id="nv-ir-pop-t">En esta ficha</p>
          <ol class="nv-ir-items" aria-labelledby="nv-ir-pop-t"></ol>
        </div>
        <div class="nv-ir-avance" aria-hidden="true"><i></i></div>
        <div class="nv-ir-fila">
          <button type="button" class="nv-ir-menu" aria-expanded="false" aria-controls="nv-ir-pop">
            ${ICONO_LISTA}<span class="nv-ir-donde"><small>Ir a</small><b class="nv-ir-aca"></b></span>${ICONO_FLECHA}
          </button>
          <div class="nv-ir-compra"></div>
        </div>`;
      barra.setAttribute('inert', '');
      barra.setAttribute('aria-hidden', 'true');
      document.body.appendChild(fondo);
      document.body.appendChild(barra);
      const menu = barra.querySelector('.nv-ir-menu');
      menu.addEventListener('click', () => (barra.classList.contains('abierta') ? cerrar(true) : abrir()));
      barra.querySelector('.nv-ir-items').addEventListener('click', (e) => {
        const b = e.target.closest('button[data-i]');
        if (b) ir(Number(b.dataset.i));
      });
      barra.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && barra.classList.contains('abierta')) { e.preventDefault(); cerrar(true); return; }
        if (!barra.classList.contains('abierta') || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
        const bs = [...barra.querySelectorAll('.nv-ir-items button')];
        const i = bs.indexOf(document.activeElement);
        if (i === -1) return;
        e.preventDefault();
        bs[(i + (e.key === 'ArrowDown' ? 1 : bs.length - 1)) % bs.length].focus();
      });
      // Con el teclado del celular abierto (escribiendo el código postal, por ejemplo) la barra se corre
      document.addEventListener('focusin', (e) => {
        const t = e.target;
        tecladoAbierto = !!(t && t.matches && t.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select') && !barra.contains(t));
        pedir();
      });
      document.addEventListener('focusout', () => { tecladoAbierto = false; setTimeout(pedir, 60); });
      window.addEventListener('scroll', pedir, { passive: true });
      window.addEventListener('resize', pedir, { passive: true });
      if (window.Cart && typeof window.Cart.on === 'function') window.Cart.on(() => { try { pintarCompra(); } catch (e) { /* nada */ } });
    }

    // ---------- Partes de la ficha ----------
    function leerSecciones() {
      const v = vistaActual;
      if (!v || !v.isConnected) return [];
      const lista = [];
      const ficha = v.querySelector('.ficha');
      if (ficha) lista.push({ nombre: 'Foto y precio', el: ficha, titulo: ficha.querySelector('h1') });
      let conPartes = false;
      v.querySelectorAll('h2').forEach((h) => {
        if (!h.getClientRects().length || h.closest('.tarjeta, [hidden], .nv-ir')) return;
        const pp = h.closest('.nv-pp');
        if (pp) {
          if (conPartes) return;
          conPartes = true;
          lista.push({ nombre: (pp.querySelector('h2') || h).textContent.trim(), el: pp, titulo: pp.querySelector('h2') || h });
          return;
        }
        const nombre = h.textContent.replace(/\s+/g, ' ').trim();
        if (!nombre) return;
        lista.push({ nombre, el: h, titulo: h });
      });
      return lista;
    }

    // Nombre corto para la barra (en la lista va el título completo)
    const CORTOS = {
      'Cómo te llega': 'Envío y retiro',
      'Llevalo con lo que suele comprarse junto': 'Combo',
      '¿Qué tipo de auricular te conviene?': 'Tipo de auricular',
      '¿Lo podés llevar en el avión?': 'En el avión',
      'También te puede interesar': 'Te puede interesar',
      'Rebobiná lo que viste': 'Lo que viste'
    };
    const corto = (n) => CORTOS[n] || String(n).replace(/^¿\s*/, '').replace(/\s*\?$/, '');

    function altoEncabezado() {
      const e = document.querySelector('.encabezado');
      if (!e) return 0;
      const r = e.getBoundingClientRect();
      return Math.max(0, r.bottom);
    }
    const arriba = (el) => el.getBoundingClientRect().top + window.scrollY;

    // ---------- Lectura de la posición (una vez por cuadro) ----------
    function pedir() {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; try { leer(); } catch (e) { /* nada */ } });
    }

    function leer() {
      if (!barra || !producto || !vistaActual || !vistaActual.isConnected) return mostrar(false);
      const ahora = Date.now();
      if (ahora - ultimaLectura > 700 || !secciones.length) { secciones = leerSecciones(); ultimaLectura = ahora; pintarLista(); }
      const cab = altoEncabezado();
      // Se muestra cuando la compra ya quedó arriba
      const compra = vistaActual.querySelector('.ficha-compra') || vistaActual.querySelector('.ficha-info') || vistaActual.querySelector('.ficha');
      const pasada = compra ? compra.getBoundingClientRect().bottom < cab + 8 : window.scrollY > 600;
      // "Miralo por partes" ocupa toda la pantalla mientras se recorre: ahí la barra no se pone encima
      const pp = vistaActual.querySelector('.nv-pp');
      const rpp = pp && pp.getClientRects().length ? pp.getBoundingClientRect() : null;
      const enPartes = !!rpp && rpp.top <= cab + 2 && rpp.bottom >= window.innerHeight - 2;
      mostrar(pasada && !tecladoAbierto && !enPartes);
      // En qué parte estás: la última cuyo título ya pasó la línea del 35 % de la pantalla
      const linea = cab + (window.innerHeight - cab) * 0.35;
      let i = 0;
      secciones.forEach((s, k) => { if (s.el.getBoundingClientRect().top <= linea) i = k; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        // Al llegar al final, la última parte que se ve en pantalla
        secciones.forEach((s, k) => { const r = s.el.getBoundingClientRect(); if (r.top < window.innerHeight - 40) i = Math.max(i, k); });
      }
      if (i !== actual || !barra.querySelector('.nv-ir-aca').textContent) marcar(i);
      // Cuánto de la ficha recorriste
      const ini = vistaActual.querySelector('.ficha') ? arriba(vistaActual.querySelector('.ficha')) : 0;
      const fin = Math.max(ini + 1, document.documentElement.scrollHeight - window.innerHeight);
      const u = Math.max(0, Math.min(1, (window.scrollY - ini) / (fin - ini)));
      barra.style.setProperty('--nv-ir-u', u.toFixed(4));
    }

    function mostrar(si) {
      if (!barra) return;
      if (si === visible) return;
      visible = si;
      barra.classList.toggle('visible', si);
      raiz.classList.toggle('nv-ir-on', si);
      if (si) raiz.style.setProperty('--nv-ir-alto', (barra.querySelector('.nv-ir-fila').offsetHeight + (window.innerWidth < 640 ? 0 : 16)) + 'px');
      if (!si) cerrar(false);
      barra.toggleAttribute('inert', !si);
      barra.setAttribute('aria-hidden', String(!si));
    }

    function marcar(i) {
      actual = i;
      const s = secciones[i];
      barra.querySelector('.nv-ir-aca').textContent = s ? corto(s.nombre) : '';
      barra.querySelectorAll('.nv-ir-items li').forEach((li, k) => {
        li.classList.toggle('visto', k < i);
        const b = li.querySelector('button');
        if (k === i) b.setAttribute('aria-current', 'location'); else b.removeAttribute('aria-current');
      });
      const items = barra.querySelector('.nv-ir-items');
      const n = Math.max(1, secciones.length - 1);
      items.style.setProperty('--nv-ir-riel', (i / n).toFixed(4));
    }

    function pintarLista() {
      const ol = barra.querySelector('.nv-ir-items');
      const firma = secciones.map((s) => s.nombre).join('|');
      if (ol.dataset.firma === firma) return;
      ol.dataset.firma = firma;
      ol.innerHTML = secciones.map((s, k) => `<li class="${k < actual ? 'visto' : ''}"><button type="button" data-i="${k}"${k === actual ? ' aria-current="location"' : ''}><span class="nv-ir-punto" aria-hidden="true"></span><span>${esc(s.nombre)}</span></button></li>`).join('');
      marcar(Math.min(actual, secciones.length - 1));
    }

    function pintarCompra() {
      if (!barra || !producto) return;
      const p = producto;
      const caja = barra.querySelector('.nv-ir-compra');
      if (S.aConsultar(p) || !S.disponible(p)) {
        const wa = S.whatsapp(S.textoConsulta(p));
        caja.innerHTML = `<span class="nv-ir-precio"><b>${S.aConsultar(p) ? 'Precio a consultar' : 'Sin stock hoy'}</b></span>
          ${wa ? `<a class="nv-ir-btn nv-ir-btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${S.aConsultar(p) ? 'Consultar' : 'Avisame'}</a>` : ''}`;
        return;
      }
      const en = window.Cart ? window.Cart.cantidadDe(p.id) : 0;
      const resta = S.maximo(p) - en;
      caja.innerHTML = `<span class="nv-ir-precio"><b>${esc(plata(p.precio))}</b>${en ? `<small>${en} en tu carrito</small>` : '<small>Precio de hoy</small>'}</span>
        <button type="button" class="nv-ir-btn" data-accion="agregar-rapido" data-id="${esc(p.id)}" ${resta <= 0 ? 'disabled' : ''} aria-label="${resta <= 0 ? 'Ya tenés todo el stock en el carrito' : `Agregar ${esc(p.nombre)} al carrito`}">${resta <= 0 ? 'Sin más stock' : en ? 'Sumar' : 'Agregar'}</button>`;
    }

    // ---------- Abrir, cerrar e ir ----------
    function abrir() {
      secciones = leerSecciones(); ultimaLectura = Date.now(); pintarLista();
      const pop = barra.querySelector('.nv-ir-pop');
      pop.hidden = false;
      fondo.hidden = false;
      barra.classList.add('abierta');
      barra.querySelector('.nv-ir-menu').setAttribute('aria-expanded', 'true');
      const b = barra.querySelector('.nv-ir-items [aria-current]') || barra.querySelector('.nv-ir-items button');
      if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest' }); }
    }

    function cerrar(devolverFoco) {
      if (!barra || !barra.classList.contains('abierta')) return;
      barra.classList.remove('abierta');
      barra.querySelector('.nv-ir-pop').hidden = true;
      fondo.hidden = true;
      barra.querySelector('.nv-ir-menu').setAttribute('aria-expanded', 'false');
      if (devolverFoco) barra.querySelector('.nv-ir-menu').focus({ preventScroll: true });
    }

    function ir(i) {
      const s = secciones[i];
      cerrar(false);
      if (!s || !s.el.isConnected) return;
      const y = Math.max(0, arriba(s.el) - altoEncabezado() - 12);
      window.scrollTo({ top: y, behavior: reducir() ? 'auto' : 'smooth' });
      const t = s.titulo || s.el;
      if (t) {
        if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
        t.focus({ preventScroll: true });
      }
      marcar(i);
    }

    N.modulos['ir-a'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          const p = partes[0] === 'p' ? S.producto(partes[1]) : null;
          if (!p || !d.vista) {
            producto = null; vistaActual = null; secciones = [];
            if (barra) { mostrar(false); }
            return;
          }
          crear();
          producto = p; vistaActual = d.vista; secciones = []; actual = 0; ultimaLectura = 0;
          barra.querySelector('.nv-ir-items').dataset.firma = '';
          barra.querySelector('.nv-ir-aca').textContent = '';
          cerrar(false);
          pintarCompra();
          mostrar(false);
          pedir();
          // Las mejoras de la ficha se cargan después: se vuelve a leer el índice un rato más tarde
          setTimeout(() => { ultimaLectura = 0; pedir(); }, 1500);
        } catch (err) { console.warn('Ir a:', err); }
      }
    };
  } catch (err) { console.warn('Ir a:', err); }
})();
