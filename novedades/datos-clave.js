/* novedades/datos-clave.js — 2026-12-13 — Datos clave en las tarjetas de cargadores, power banks y cables.
   Idea tomada de Anker (cada producto muestra en el listado sus números clave: capacidad, watts, cable).
   Debajo del nombre aparecen hasta 3 chips con datos REALES de la ficha: mAh, watts, salidas,
   conectores, largo y carga rápida. Si la ficha no tiene esos datos, la tarjeta queda igual. */
(function () {
  'use strict';
  try {
    const CATEGORIAS = ['cargadores', 'cables-adaptadores'];
    const MAX_CHIPS = 3;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const num = (n) => Number(n).toLocaleString('es-AR');
    const cache = new Map();

    const limpiar = (v) => String(v).replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    const usbC = (v) => v.replace(/\bUSB tipo C\b/gi, 'USB-C').replace(/\btipo C\b/gi, 'USB-C');

    function datos(p) {
      if (cache.has(p.id)) return cache.get(p.id);
      const s = p.especificaciones || {};
      const clave = (re) => Object.keys(s).find((k) => re.test(k.trim()));
      const out = [];

      const kc = clave(/^(capacidad|bater[ií]a)$/i);
      if (kc) {
        const m = String(s[kc]).match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,6})\s*mAh/i);
        if (m) out.push({ t: num(Number(m[1].replace(/[.\s]/g, ''))) + ' mAh', fuerte: true });
      }

      // Watts: solo si la ficha los da sin otra aclaración ("88 W (según la caja)", "Hasta 130 W", "40 W (hasta 60 W …)").
      // Si trae una salvedad ("el iPhone usa menos") no se resume en un chip. El nombre solo se usa en power banks.
      let w = null;
      const kp = clave(/^potencia/i);
      if (kp) {
        const v = String(s[kp]).replace(/según la caja/gi, '').replace(/\(\s*hasta\s+[\d,]+\s*W\s*\)/gi, '').replace(/\(\s*\)/g, '').replace(/^\s*hasta\s+/i, '').trim();
        const m = v.match(/^(\d+(?:,\d+)?)\s*W$/);
        if (m) w = m[1];
      }
      if (!w && !kp && p.subcategoria === 'powerbank') { const m = String(p.nombre || '').match(/(\d+(?:,\d+)?)\s*W\b/); if (m) w = m[1]; }
      if (w) out.push({ t: w + ' W', fuerte: !out.length });

      const ks = clave(/^salidas?$/i);
      if (ks) {
        const v = usbC(limpiar(s[ks]).replace(/\s*con PD$/i, '').replace(/\b1 × /g, '').replace(/ y /g, ' + '));
        if (v && v.length <= 20) out.push({ t: v });
      }

      const kn = clave(/^conectores$/i);
      if (kn) {
        const v = usbC(limpiar(s[kn]).replace(/ macho/g, ''));
        if (v && v.length <= 22 && v.indexOf(',') === -1) out.push({ t: v });
      }

      const kl = clave(/^largo$/i);
      if (kl) { const v = limpiar(s[kl]); if (/^\d+(,\d+)? m$/.test(v)) out.push({ t: v }); }

      const kr = clave(/^carga r[aá]pida$/i);
      if (kr && out.length < MAX_CHIPS && /^s[ií](?![a-z])|\bpd\b|power delivery/i.test(String(s[kr]))) out.push({ t: /\bpd\b|power delivery/i.test(String(s[kr])) ? 'Carga rápida PD' : 'Carga rápida', rapida: true });

      const r = out.slice(0, MAX_CHIPS);
      cache.set(p.id, r);
      return r;
    }

    function poner(raiz) {
      const S = window.Store;
      if (!S || !raiz) return;
      raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        try {
          if (t.querySelector('.nv-dc')) return;
          const p = S.producto(t.dataset.id);
          if (!p || CATEGORIAS.indexOf(p.categoria) === -1) return;
          const d = datos(p);
          const nombre = t.querySelector('.tarjeta-nombre');
          if (!d.length || !nombre) return;
          const el = document.createElement('p');
          el.className = 'nv-dc';
          el.innerHTML = '<span class="visualmente-oculto">Datos clave: </span>' + d
            .map((x) => `<span class="nv-dc-chip${x.fuerte ? ' nv-dc-fuerte' : ''}${x.rapida ? ' nv-dc-rapida' : ''}">${esc(x.t)}</span>`)
            .join('<span class="visualmente-oculto">, </span>');
          nombre.after(el);
        } catch (err) { /* una tarjeta rara no frena a las demás */ }
      });
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['datos-clave'] = {
      vista(d) {
        try { if (d && d.vista) poner(d.vista); } catch (err) { console.warn('Datos clave:', err); }
      }
    };
  } catch (err) { console.warn('Datos clave:', err); }
})();
