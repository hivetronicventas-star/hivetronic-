/* colores.js — "Colores a la vista" (idea tomada del tema Horizon de Shopify: muestras de color en cada
   tarjeta y filtro por color en los listados).
   - Sale SOLO de la ficha real: "Colores" / "Colores de la línea" (opciones, separadas por comas, "y" u "o")
     y "Color" (uno solo, que puede ser de dos tonos: "Negro con aro naranja"). El nombre no se usa: ahí
     "rojo y blanco" puede ser el color de las fichas RCA o un secador de dos tonos.
   - Tarjetas: una fila de puntitos con el color o la cantidad de colores, antes del precio.
   - Listados (#/c, #/buscar, #/todo, #/ofertas): chips "Color" con la cantidad de cada uno; al tocar uno se
     ven solo esos y avisa cuántos no dicen el color.
   - Otros módulos (Vista rápida) pueden usar Novedades.modulos.colores.de(p). */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const { esc } = U;
    const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

    // Familias para el filtro (orden fijo de desempate)
    const FAM = {
      negro: ['Negro', '#1B1A20'], blanco: ['Blanco', '#FFFFFF'], gris: ['Gris y plateado', '#9A97A6'],
      azul: ['Azul', '#2459D6'], celeste: ['Celeste', '#8CCBEE'], verde: ['Verde', '#2FA35B'],
      rosa: ['Rosa', '#F4A9C0'], violeta: ['Violeta y lila', '#7B4FE0'], rojo: ['Rojo y bordó', '#E0202F'],
      amarillo: ['Amarillo', '#FFD400'], naranja: ['Naranja', '#FF7A1A'], beige: ['Beige y dorado', '#D9C49A']
    };
    const ORDEN_FAM = Object.keys(FAM);

    // nombre normalizado → [cómo se muestra, familia (o null si no está claro), color del puntito]
    // Los nombres comerciales en inglés (celulares) se dejan como vienen, con una ayuda en castellano.
    const DIC = {
      'azul oscuro': ['Azul oscuro', 'azul', '#1C2C6B'], 'gris claro': ['Gris claro', 'gris', '#CFCDD8'], 'gris oscuro': ['Gris oscuro', 'gris', '#4A4756'],
      'negro mate': ['Negro mate', 'negro', '#26252B'], negro: ['Negro', 'negro', '#1B1A20'], blanco: ['Blanco', 'blanco', '#FFFFFF'],
      gris: ['Gris', 'gris', '#8E8B99'], plateado: ['Plateado', 'gris', '#C4C6CE'], azul: ['Azul', 'azul', '#2459D6'], celeste: ['Celeste', 'celeste', '#8CCBEE'],
      verde: ['Verde', 'verde', '#2FA35B'], rosa: ['Rosa', 'rosa', '#F4A9C0'], lila: ['Lila', 'violeta', '#B79BE8'], violeta: ['Violeta', 'violeta', '#6B3FD9'],
      rojo: ['Rojo', 'rojo', '#E0202F'], bordo: ['Bordó', 'rojo', '#7A1F33'], amarillo: ['Amarillo', 'amarillo', '#FFD400'], naranja: ['Naranja', 'naranja', '#FF7A1A'],
      beige: ['Beige', 'beige', '#E3D3B4'], crema: ['Crema', 'beige', '#F1E6CC'], dorado: ['Dorado', 'beige', '#C9A24B'], marron: ['Marrón', null, '#7A4B2A'],
      arandano: ['Arándano', 'azul', '#3A3F8F'],
      'space black': ['Space Black (negro)', 'negro', '#2B2A2F'], black: ['Negro', 'negro', '#1D1D1F'], midnight: ['Midnight (negro azulado)', 'negro', '#232A31'],
      'star white': ['Star White (blanco)', 'blanco', '#F5F5F2'], 'frost white': ['Frost White (blanco)', 'blanco', '#F2F4F7'], white: ['Blanco', 'blanco', '#FFFFFF'],
      starlight: ['Starlight (blanco crema)', 'blanco', '#F0E9DF'], silver: ['Plateado', 'gris', '#D7D8DC'], graphite: ['Graphite (grafito)', 'gris', '#545458'],
      natural: ['Natural (titanio natural)', 'gris', '#BAB4A9'], charcoal: ['Charcoal (gris carbón)', 'gris', '#3D3E42'], gray: ['Gris', 'gris', '#8E8E93'], grey: ['Gris', 'gris', '#8E8E93'],
      'glacier blue': ['Glacier Blue (celeste)', 'celeste', '#BFD9EA'], 'mint blue': ['Mint Blue (celeste menta)', 'celeste', '#A7DDD6'], skyblue: ['SkyBlue (celeste)', 'celeste', '#9CC9EC'],
      'sky blue': ['Sky Blue (celeste)', 'celeste', '#9CC9EC'], skyteal: ['SkyTeal (turquesa)', 'celeste', '#7CCFC9'], 'night sky': ['Night Sky (azul noche)', 'azul', '#232B45'],
      ultramarine: ['Ultramarine (azul ultramar)', 'azul', '#5468C9'], blueberry: ['Blueberry (azul arándano)', 'azul', '#3A3F8F'], blue: ['Azul', 'azul', '#3E6FD8'],
      teal: ['Teal (verde azulado)', 'verde', '#4E9C96'], pistachio: ['Pistachio (verde pistacho)', 'verde', '#B9CF9A'], green: ['Verde', 'verde', '#5C8F6A'],
      pink: ['Rosa', 'rosa', '#F2C3CF'], 'deep purple': ['Deep Purple (violeta oscuro)', 'violeta', '#5A4A6B'], purple: ['Violeta', 'violeta', '#B9A6D6'], violet: ['Violeta', 'violeta', '#8D7BC4'],
      burgundy: ['Burgundy (bordó)', 'rojo', '#6E2235'], yellow: ['Amarillo', 'amarillo', '#F5E27A'], gold: ['Dorado', 'beige', '#E3CBA0'], desert: ['Desert (arena)', 'beige', '#C8AE8F']
    };
    const CLAVES = Object.keys(DIC).sort((a, b) => b.length - a.length);
    const capital = (t) => t.charAt(0).toUpperCase() + t.slice(1);

    // Un color de la ficha → { nombre, fam, hex, acento }
    function uno(txt) {
      const crudo = String(txt || '').replace(/\s+/g, ' ').trim();
      const t = norm(crudo);
      if (!t || /confirmar|varios|surtido/.test(t)) return null;
      if (DIC[t]) return { nombre: DIC[t][0], fam: DIC[t][1], hex: DIC[t][2], acento: null };
      // Buscar los colores que nombra, en orden: el primero es el principal y el siguiente, el detalle
      let resto = ' ' + t.replace(/\b(negr|blanc|roj|amarill|dorad|platead)a(s?)\b/g, '$1o$2') + ' ';
      const hay = [];
      CLAVES.forEach((k) => {
        const i = resto.search(new RegExp('[^a-z]' + k.replace(/ /g, ' ') + '(s|es)?[^a-z]'));
        if (i !== -1) { hay.push([i, k]); resto = resto.slice(0, i + 1) + '_'.repeat(k.length) + resto.slice(i + 1 + k.length); }
      });
      if (!hay.length) return { nombre: capital(crudo), fam: null, hex: null, acento: null };
      hay.sort((a, b) => a[0] - b[0]);
      const ppal = DIC[hay[0][1]], acento = hay[1] ? DIC[hay[1][1]][2] : null;
      return { nombre: capital(crudo), fam: ppal[1], hex: ppal[2], acento };
    }

    // Colores de un producto, solo de la ficha
    const cache = new Map();
    function de(p) {
      if (!p) return null;
      if (cache.has(p.id)) return cache.get(p.id);
      let r = null;
      try {
        const e = p.especificaciones || {};
        const k = Object.keys(e).find((x) => /^colou?res( de la l[ií]nea)?$/i.test(x.trim())) || '';
        const k1 = Object.keys(e).find((x) => /^colou?r$/i.test(x.trim())) || '';
        let lista = [], segunStock = false;
        if (k && e[k]) {
          const v = String(e[k]);
          segunStock = /seg[uú]n (stock|disponibilidad)/i.test(v);
          lista = v.replace(/\([^)]*\)/g, ' ').split(/,|\s+y\s+|\s+o\s+|\//i).map((x) => x.trim()).filter(Boolean).map(uno).filter(Boolean);
        } else if (k1 && e[k1]) {
          const c = uno(String(e[k1]).replace(/\([^)]*\)/g, ' '));
          if (c) lista = [c];
        }
        const vistos = new Set();
        lista = lista.filter((c) => { const id = norm(c.nombre); if (vistos.has(id)) return false; vistos.add(id); return true; });
        if (lista.length) r = { lista, segunStock, varios: !!k, fams: [...new Set(lista.map((c) => c.fam).filter(Boolean))] };
      } catch (err) { r = null; }
      cache.set(p.id, r);
      return r;
    }

    const claro = (hex) => {
      const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
      if (!m) return false;
      const n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b > 215;
    };
    const estiloDot = (c) => c.hex ? `--c:${c.hex}${c.acento ? `;--c2:${c.acento}` : ''}` : '';
    const dot = (c, extra) => `<span class="nv-col-dot${c.hex ? '' : ' nv-col-dot-nn'}${c.acento ? ' nv-col-dot-2' : ''}${claro(c.hex) ? ' nv-col-dot-claro' : ''}${extra ? ' ' + extra : ''}" style="${estiloDot(c)}" aria-hidden="true"></span>`;
    const listaTexto = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);

    // Fila de muestras con los nombres (para la Vista rápida u otros)
    function muestrasHTML(p) {
      const r = de(p);
      if (!r) return '';
      return `<ul class="nv-col-muestras" role="list">${r.lista.map((c) => `<li>${dot(c)}<span>${esc(c.nombre)}</span></li>`).join('')}</ul>${r.segunStock ? '<p class="nv-col-nota">Según stock: preguntanos por el que querés.</p>' : ''}`;
    }

    // ---------- Tarjetas ----------
    const MAX_DOTS = 5;
    function tarjetas(raiz) {
      if (!raiz) return;
      raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
        try {
          if (t.dataset.nvCol != null) return;
          const r = de(S.producto(t.dataset.id));
          t.dataset.nvCol = r ? r.fams.join(' ') || '?' : '';
          if (!r) return;
          const ref = t.querySelector('.tarjeta-cuerpo .precio-bloque');
          if (!ref) return;
          const el = document.createElement('p');
          el.className = 'nv-col-linea';
          const nombres = r.lista.map((c) => c.nombre);
          const extra = r.lista.length - MAX_DOTS;
          const leyenda = r.lista.length === 1 ? r.lista[0].nombre : `${r.lista.length} colores`;
          el.innerHTML = `<span class="nv-col-dots">${r.lista.slice(0, extra > 0 ? MAX_DOTS - 1 : MAX_DOTS).map((c) => dot(c)).join('')}${extra > 0 ? `<span class="nv-col-mas" aria-hidden="true">+${extra + 1}</span>` : ''}</span><span class="nv-col-ley" aria-hidden="true">${esc(leyenda)}</span><span class="visualmente-oculto">${r.lista.length === 1 ? 'Color' : 'Colores'}: ${esc(listaTexto(nombres))}${r.segunStock ? ' (según stock)' : ''}</span>`;
          ref.before(el);
        } catch (err) { /* una tarjeta rara no frena a las demás */ }
      });
      contar();
    }

    // ---------- Listados: chips de color ----------
    let barra = null, elegido = '', claveLista = '';
    function montarBarra(d) {
      const v = d.vista, grilla = v.querySelector('.catalogo-principal > .grilla');
      if (!grilla || v.querySelector('.nv-col-barra')) return;
      const clave = (d.partes || []).join('/') + '?' + ((d.params && d.params.get && d.params.get('q')) || '');
      if (clave !== claveLista) { elegido = ''; claveLista = clave; }
      const ts = [...grilla.querySelectorAll('.tarjeta[data-id]')];
      const cuenta = {};
      let conColor = 0;
      ts.forEach((t) => { const r = de(S.producto(t.dataset.id)); if (r && r.fams.length) { conColor++; r.fams.forEach((f) => (cuenta[f] = (cuenta[f] || 0) + 1)); } });
      const fams = ORDEN_FAM.filter((f) => cuenta[f]).sort((a, b) => cuenta[b] - cuenta[a] || ORDEN_FAM.indexOf(a) - ORDEN_FAM.indexOf(b));
      // Solo si sirve: varias familias y bastantes tarjetas que dicen su color
      if (fams.length < 2 || !(conColor >= 10 || (conColor >= 6 && conColor / ts.length >= 0.25))) { barra = null; return; }
      if (elegido && !cuenta[elegido]) elegido = '';
      barra = document.createElement('section');
      barra.className = 'nv-col-barra';
      barra.setAttribute('aria-labelledby', 'nv-col-t');
      barra.innerHTML = `<div class="nv-col-cab"><h2 id="nv-col-t">Color</h2><p class="nv-col-cuenta" aria-live="polite"></p></div>
        <div class="nv-col-chips" role="group" aria-label="Mostrar solo los de un color">
          <button type="button" class="nv-col-op" data-fam="" aria-pressed="${!elegido}">Todos</button>
          ${fams.map((f) => `<button type="button" class="nv-col-op" data-fam="${f}" aria-pressed="${elegido === f}">${dot({ hex: FAM[f][1] }, '')}${esc(FAM[f][0])}<small>${cuenta[f]}</small></button>`).join('')}
        </div>`;
      grilla.before(barra);
      barra.addEventListener('click', (e) => {
        const b = e.target.closest('[data-fam]');
        if (!b) return;
        elegido = b.dataset.fam;
        barra.querySelectorAll('[data-fam]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        contar();
        if (elegido) {
          // Si la barra quedó arriba de la pantalla, acomodarla para ver los resultados
          const r = barra.getBoundingClientRect();
          if (r.top < 0) window.scrollBy({ top: r.top - 70, behavior: 'auto' });
        }
      });
      contar();
    }

    function contar() {
      if (!barra || !barra.isConnected) return;
      const v = barra.closest('#vista');
      if (!v) return;
      const ts = [...v.querySelectorAll('.catalogo-principal > .grilla .tarjeta[data-id]')];
      v.classList.toggle('nv-col-filtrando', !!elegido);
      ts.forEach((t) => t.classList.toggle('nv-col-va', !!elegido && (t.dataset.nvCol || '').split(' ').indexOf(elegido) !== -1));
      const el = barra.querySelector('.nv-col-cuenta');
      const sinTodos = ts.filter((t) => !t.dataset.nvCol).length;
      let txt = sinTodos ? `${ts.length - sinTodos} de ${ts.length} dicen su color en la ficha. Tocá uno para ver solo esos.` : 'Sale de lo que dice cada ficha. Tocá uno para ver solo esos.';
      if (elegido) {
        const n = ts.filter((t) => t.getClientRects().length).length;
        txt = `${n === 1 ? 'Se ve 1' : `Se ven ${n}`} en ${FAM[elegido][0].toLowerCase()}.${sinTodos ? ` ${sinTodos === 1 ? 'Hay 1 que no dice' : `Hay ${sinTodos} que no dicen`} de qué color ${sinTodos === 1 ? 'es' : 'son'}: preguntanos.` : ''}`;
      }
      if (el.textContent !== txt) el.textContent = txt;
    }

    // Tarjetas que aparecen después (filas que se dibujan solas, guardados…)
    let obs = null;
    function vigilar(si) {
      const r = document.getElementById('contenido') || document.body;
      if (si && !obs && r) {
        obs = new MutationObserver(U.debounce(() => { try { tarjetas(document.getElementById('vista')); } catch (e) { /* nada */ } }, 150));
        obs.observe(r, { childList: true, subtree: true });
      } else if (!si && obs) { obs.disconnect(); obs = null; }
    }

    const CON_TARJETAS = ['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'guardados'];
    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.colores = {
      de, muestrasHTML, dot,
      vista(d) {
        try {
          if (!d || !d.vista) return;
          const p0 = (d.partes || [])[0] || '';
          barra = null;
          vigilar(CON_TARJETAS.indexOf(p0) !== -1);
          if (['c', 'buscar', 'todo', 'ofertas'].indexOf(p0) !== -1) montarBarra(d);
          tarjetas(d.vista);
        } catch (err) { console.warn('Colores:', err); }
      }
    };
  } catch (err) { console.warn('Colores:', err); }
})();
