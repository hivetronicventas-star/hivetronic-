/* utils.js — Ayudantes generales (formato, DOM, almacenamiento, avisos) */
(function () {
  'use strict';

  const memoria = new Map();
  const fmt = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0, minimumFractionDigits: 0 });

  const U = {
    $: (sel, ctx) => (ctx || document).querySelector(sel),
    $$: (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel)),

    /** $ 89.999 */
    plata(n) {
      return fmt.format(Math.round(Number(n) || 0)).replace(/\s/g, ' ');
    },

    /** Partes del precio para el diseño grande: { signo: '$', entero: '89.999' } */
    plataPartes(n) {
      const entero = Math.round(Number(n) || 0).toLocaleString('es-AR');
      return { signo: '$', entero };
    },

    /** Escapa texto para insertarlo en HTML */
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    },

    /** Normaliza para buscar: minúsculas, sin tildes */
    norm(s) {
      return String(s || '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .trim();
    },

    slug(s) {
      return U.norm(s)
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60);
    },

    debounce(fn, ms) {
      let t;
      return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), ms);
      };
    },

    porcentaje(antes, ahora) {
      if (!antes || antes <= ahora) return 0;
      return Math.round((1 - ahora / antes) * 100);
    },

    plural(n, uno, varios) {
      return `${n} ${n === 1 ? uno : varios}`;
    },

    fecha(iso) {
      try {
        return new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
      } catch {
        return iso;
      }
    },

    /** localStorage con try/catch; si el navegador no deja guardar, queda en memoria mientras la página esté abierta */
    guardar(clave, valor) {
      memoria.set(clave, JSON.stringify(valor));
      try {
        localStorage.setItem('hivetronic:' + clave, JSON.stringify(valor));
        return true;
      } catch {
        return false;
      }
    },
    leer(clave, porDefecto) {
      let v = null;
      try {
        v = localStorage.getItem('hivetronic:' + clave);
      } catch {
        /* sin acceso a localStorage */
      }
      if (v == null) v = memoria.has(clave) ? memoria.get(clave) : null;
      try {
        return v == null ? porDefecto : JSON.parse(v);
      } catch {
        return porDefecto;
      }
    },
    borrar(clave) {
      memoria.delete(clave);
      try {
        localStorage.removeItem('hivetronic:' + clave);
      } catch {
        /* nada */
      }
    },

    /** Estrellas de calificación en SVG */
    estrellas(r) {
      const llenas = Math.round((Number(r) || 0) * 2) / 2;
      let out = '';
      for (let i = 1; i <= 5; i++) {
        const tipo = llenas >= i ? 'llena' : llenas >= i - 0.5 ? 'media' : 'vacia';
        out += `<svg class="estrella ${tipo}" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>`;
      }
      return `<span class="estrellas" role="img" aria-label="${String(r).replace('.', ',')} de 5 estrellas">${out}</span>`;
    },

    /** Avisos flotantes */
    aviso(mensaje, opciones) {
      const op = Object.assign({ tipo: 'ok', ms: 3200, accion: null }, opciones || {});
      let cont = document.getElementById('avisos');
      if (!cont) {
        cont = document.createElement('div');
        cont.id = 'avisos';
        cont.setAttribute('role', 'status');
        cont.setAttribute('aria-live', 'polite');
        document.body.appendChild(cont);
      }
      const el = document.createElement('div');
      el.className = `aviso aviso-${op.tipo}`;
      el.innerHTML = `<span>${U.esc(mensaje)}</span>${op.accion ? `<button type="button">${U.esc(op.accion.texto)}</button>` : ''}`;
      if (op.accion) {
        el.querySelector('button').addEventListener('click', () => {
          op.accion.fn();
          el.remove();
        });
      }
      cont.appendChild(el);
      setTimeout(() => {
        el.classList.add('saliendo');
        setTimeout(() => el.remove(), 300);
      }, op.ms);
    },

    /** Bloquea el scroll del fondo cuando hay un panel abierto */
    bloquearScroll(si) {
      document.documentElement.classList.toggle('sin-scroll', !!si);
    },

    /** Lee un archivo de imagen, lo achica y lo devuelve como data URL (webp/jpeg) */
    async imagenADataUrl(archivo, maxLado = 800) {
      const url = URL.createObjectURL(archivo);
      try {
        const img = await new Promise((ok, mal) => {
          const i = new Image();
          i.onload = () => ok(i);
          i.onerror = mal;
          i.src = url;
        });
        const escala = Math.min(1, maxLado / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * escala);
        c.height = Math.round(img.height * escala);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const webp = c.toDataURL('image/webp', 0.85);
        return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.85);
      } finally {
        URL.revokeObjectURL(url);
      }
    }
  };

  window.U = U;
})();
