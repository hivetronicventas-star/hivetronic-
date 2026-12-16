/* novedades/ficha-panel.js — 2026-12-16 — Ficha técnica tipo panel (idea: Teenage Engineering, equipos donde cada dato tiene su indicador).
   La tabla de Características pasa a verse como el frente de un equipo: placa con marca y modelo, grilla de celdas y un
   indicador por dato (aguja para los watts, celdas para la batería, un punto por hora, enchufes, colores, regla…).
   Solo datos REALES de la ficha, con el texto completo a la vista. La tabla original queda en "Lista" y se elige con un toque. */
(function () {
  'use strict';
  try {
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
    const numero = (s) => parseFloat(String(s).replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    const miles = (n) => Number(n).toLocaleString('es-AR');
    const lista = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    const svg = (w, h, dentro, clase) => `<svg class="nv-ft-svg${clase ? ' ' + clase : ''}" viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h}" aria-hidden="true" focusable="false">${dentro}</svg>`;
    const rot = (t) => `<span class="nv-ft-rot" aria-hidden="true">${t}</span>`;

    // ---------- Indicadores (cada uno devuelve dibujo + leyenda chica) ----------
    const ESCALAS = [5, 10, 15, 20, 30, 50, 75, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000];
    function aguja(n) {
      const max = ESCALAS.find((e) => e >= n * 1.15);
      if (!max) return null;
      const pol = (g, r) => [65 + Math.sin(g * Math.PI / 180) * r, 66 + -Math.cos(g * Math.PI / 180) * r].map((x) => x.toFixed(1));
      const marcas = lista(13, (i) => { const g = -54 + i * 9, a = pol(g, 56), b = pol(g, i % 3 ? 51 : 46); return `<path class="nv-ft-tic${i / 12 <= n / max ? ' l' : ''}" style="--i:${i}" d="M${a}L${b}"/>`; });
      return svg(130, 62, `${marcas}<g class="nv-ft-aguja" style="--a:${(-54 + 108 * n / max).toFixed(1)}deg"><path d="M65 66V15"/></g><circle class="nv-ft-eje" cx="65" cy="66" r="9"/>`) + rot(`<i>0</i><i>${miles(max)}</i>`);
    }
    function celdas(n, unidad) {
      const u = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find((x) => n / x <= 10);
      if (!u) return null;
      const c = Math.ceil(n / u - 1e-6), W = 11.4;
      return svg(130, 38, `<rect class="nv-ft-caja" x="1" y="3" width="121" height="32" rx="6"/><path class="nv-ft-caja" d="M126.5 13v12"/>` + lista(10, (i) => {
        const parte = Math.max(0, Math.min(1, n / u - i));
        return `<rect class="nv-ft-off" x="${(5 + i * W).toFixed(1)}" y="8" width="9" height="22" rx="2"/>` + (i < c ? `<rect class="nv-ft-seg" style="--i:${i}" x="${(5 + i * W).toFixed(1)}" y="${(8 + 22 * (1 - parte)).toFixed(1)}" width="9" height="${(22 * parte).toFixed(1)}" rx="2"/>` : '');
      })) + rot(`<i>1 celda = ${miles(u)} ${unidad}</i>`);
    }
    function horas(a, b) {
      const n = b || a;
      if (!(n >= 1) || n > 48) return null;
      const filas = Math.ceil(n / 12);
      return svg(130, filas * 11 + 2, lista(Math.round(n), (i) => `<circle class="${b && i >= a ? 'nv-ft-medio' : 'nv-ft-seg'}" style="--i:${i / 2}" cx="${6 + (i % 12) * 10.7}" cy="${6.5 + Math.floor(i / 12) * 11}" r="4"/>`)) + rot('<i>1 punto = 1 hora</i>');
    }
    function memoria(gb) {
      const P = [8, 16, 32, 64, 128, 256, 512, 1024, 2048];
      return svg(130, 44, P.map((x, i) => `<rect class="nv-ft-${x <= gb * 1.1 ? 'seg' : 'off'}" style="--i:${i}" x="${(i * 14.5 + .5).toFixed(1)}" y="${36 - i * 4}" width="11" height="${8 + i * 4}" rx="2"/>`).join('')) + rot('<i>8 GB</i><i>cada barra, el doble</i><i>2 TB</i>');
    }
    const ondas = () => svg(130, 44, `<circle class="nv-ft-seg" cx="12" cy="22" r="6"/>` + lista(6, (i) => { const r = 16 + i * 14; return `<path class="nv-ft-onda" style="--i:${i}" d="M${(12 + r * .8).toFixed(1)} ${(22 - Math.min(20, r * .6)).toFixed(1)}A${r} ${r} 0 0 1 ${(12 + r * .8).toFixed(1)} ${(22 + Math.min(20, r * .6)).toFixed(1)}"/>`; }));
    function proteccion(polvo, agua) {
      const fila = (y, n, tope, txt) => `<text x="0" y="${y + 9}">${txt}</text>` + lista(tope, (i) => `<rect class="nv-ft-${i < n ? 'seg' : 'off'}" style="--i:${i}" x="${36 + i * 10.4}" y="${y}" width="8" height="11" rx="2"/>`);
      const conPolvo = /\d/.test(polvo);
      return svg(130, conPolvo ? 32 : 14, (conPolvo ? fila(1, +polvo, 6, 'polvo') : '') + fila(conPolvo ? 18 : 1, +agua, 9, 'agua')) + rot('<i>niveles de la norma IP</i>');
    }
    function regla(m) {
      const tope = Math.max(1, Math.ceil(m)), k = 126 / tope;
      return svg(130, 34, `<rect class="nv-ft-off" x="2" y="3" width="126" height="9" rx="2"/><rect class="nv-ft-tira" x="2" y="3" width="${(m * k).toFixed(1)}" height="9" rx="2"/>` + lista(tope * 10 + 1, (i) => `<path class="nv-ft-fijo" d="M${(2 + i * k / 10).toFixed(1)} 16v${i % 10 ? (i % 5 ? 5 : 9) : 14}"/>`)) + rot(`<i>0</i><i>${tope} m</i>`);
    }
    function caja(d) {
      if (d.length === 2) { const e = Math.min(110 / d[0], 46 / d[1]), w = d[0] * e, h = d[1] * e; return svg(130, 52, `<rect class="nv-ft-cara" x="2" y="${50 - h}" width="${w}" height="${h}" rx="2"/>`) + rot('<i>a escala</i>'); }
      const [w, p, h] = d, c = .82, s = .42, e = Math.min(120 / ((w + p) * c), 66 / (h + (w + p) * s));
      const X = 4 + p * c * e, Y = 69, q = (a, b, z) => `${(X + (a - b) * c * e).toFixed(1)} ${(Y - (a + b) * s * e - z * e).toFixed(1)}`;
      return svg(130, 72, `<path class="nv-ft-cara" d="M${q(0, 0, 0)}L${q(w, 0, 0)}L${q(w, 0, h)}L${q(0, 0, h)}Z"/><path class="nv-ft-cara b" d="M${q(0, 0, 0)}L${q(0, p, 0)}L${q(0, p, h)}L${q(0, 0, h)}Z"/><path class="nv-ft-cara c" d="M${q(0, 0, h)}L${q(w, 0, h)}L${q(w, p, h)}L${q(0, p, h)}Z"/>`) + rot('<i>proporciones reales</i>');
    }
    function escalones(v) {
      const max = Math.max(...v), w = 126 / v.length;
      return svg(130, 46, v.map((x, i) => `<rect class="nv-ft-seg" style="--i:${i * 2}" x="${(2 + i * w).toFixed(1)}" y="${(46 - 44 * x / max).toFixed(1)}" width="${(w - 5).toFixed(1)}" height="${(44 * x / max).toFixed(1)}" rx="2"/>`).join(''));
    }
    const COLORES = [['azul oscuro', '#1C2C6B'], ['gris claro', '#CFCDD8'], ['negro', '#17151F'], ['blanco', '#FFFFFF'], ['rojo', '#E0202F'], ['rosa', '#F4A9C0'], ['naranja', '#FF7A1A'], ['gris', '#8E8B99'], ['celeste', '#8CCBEE'], ['azul', '#2459D6'], ['lila', '#B79BE8'], ['beige', '#E3D3B4'], ['verde', '#2FA35B'], ['amarillo', '#FFD400'], ['violeta', '#6B3FD9'], ['dorado', '#C9A24B'], ['plateado', '#C4C6CE'], ['marron', '#7A4B2A']];
    function muestras(v) {
      let t = ' ' + norm(v); const hay = [];
      COLORES.forEach(([n, h]) => { const i = t.indexOf(n); if (i > 0) { hay.push([i, h]); t = t.replace(n, '_'.repeat(n.length)); } });
      if (!hay.length) return null;
      hay.sort((a, b) => a[0] - b[0]);
      return `<span class="nv-ft-muestras" aria-hidden="true">${hay.map(([, h]) => `<i style="background:${h}"></i>`).join('')}</span>`;
    }
    function leds(v) {
      const t = norm(v), tono = /rgb|color/.test(t) ? null : /bicolor/.test(t) ? ['#2459D6', '#FF2B4E'] : /azul/.test(t) ? ['#2459D6'] : ['#FFB800'];
      return svg(130, 22, lista(9, (i) => `<circle class="nv-ft-led" style="--i:${i};--c:${tono ? tono[i % tono.length] : `hsl(${i * 40},90%,52%)`}" cx="${8 + i * 14.2}" cy="11" r="5"/>`));
    }
    const perillitas = (n) => svg(130, 22, lista(n, (i) => `<circle class="nv-ft-seg" style="--i:${i}" cx="${9 + i * 15}" cy="11" r="6"/>`));

    // ---------- Enchufes y conexiones ----------
    const ICONO = {
      usbc: ['USB-C', '<rect x="5" y="9" width="28" height="12" rx="6"/><path d="M12 15h14"/>'],
      usba: ['USB', '<rect x="6" y="8" width="26" height="14" rx="1.5"/><path d="M10 12.5h18" stroke-width="4"/>'],
      musb: ['Micro USB', '<path d="M8 10h22v5l-3 6H11l-3-6z"/><path d="M14 14.5h10"/>'],
      light: ['Lightning', '<rect x="9" y="9" width="20" height="12" rx="4"/><path d="M14 13v4M17.5 13v4M21 13v4M24.5 13v4"/>'],
      sd: ['Micro SD', '<path d="M12 5h11l4 5v15H12z"/><path d="M16 9v4M20 9v4"/>'],
      jack: ['Auxiliar', '<circle cx="19" cy="15" r="10"/><circle cx="19" cy="15" r="3.5"/>'],
      rca: ['RCA', '<circle cx="19" cy="15" r="10" stroke-width="4"/><circle cx="19" cy="15" r="2.5"/>'],
      fm: ['Radio FM', '<path d="M19 13v12M13 25h12M11 5a11 11 0 000 14M27 5a11 11 0 010 14"/><circle cx="19" cy="12" r="2.5"/>'],
      aire: ['Inalámbrica', '<circle cx="9" cy="15" r="2.5"/><path d="M15 9a9 9 0 010 12M20.5 6a14 14 0 010 18M26 3.5a19 19 0 010 23"/>'],
      mic: ['Micrófono', '<rect x="14.5" y="4" width="9" height="14" rx="4.5"/><path d="M10 14a9 9 0 0018 0M19 23v4"/>'],
      guitarra: ['Guitarra', '<circle cx="19" cy="15" r="11"/><circle cx="19" cy="15" r="6"/>'],
      enchufe: ['Enchufe', '<circle cx="19" cy="15" r="11"/><path d="M14 10.500l3 4.500M24 10.5L21 15M19 18v4.5"/>'],
      iman: ['Magnética', '<circle cx="19" cy="15" r="11" stroke-dasharray="4 3"/><circle cx="19" cy="15" r="5"/>']
    };
    const FICHAS = /(?:(\d+)\s*(?:×\s*)?)?(usb[- ]?c\b|usb tipo c|tipo c\b|micro ?usb|usb(?:-a)?|lightning|micro ?sd|tarjeta|aux\w*|3,5 mm|\bfm\b|rca|bluetooth|inalambric\w*|microfono|guitarra|enchufe|magnetica)/g;
    const CUAL = (t) => /usb[- ]?c\b|tipo c/.test(t) ? 'usbc' : /micro ?usb/.test(t) ? 'musb' : /usb/.test(t) ? 'usba' : /light/.test(t) ? 'light' : /sd|tarjeta/.test(t) ? 'sd' : /aux|3,5/.test(t) ? 'jack' : /rca/.test(t) ? 'rca' : /fm/.test(t) ? 'fm' : /bluet|inal/.test(t) ? 'aire' : /microf/.test(t) ? 'mic' : /guit/.test(t) ? 'guitarra' : /ench/.test(t) ? 'enchufe' : 'iman';
    const NOMBRE = (id, t) => id === 'aire' && /bluet/.test(t) ? 'Bluetooth' : id === 'jack' && /3,5/.test(t) ? 'Jack 3,5' : id === 'sd' && /tarjeta/.test(t) ? 'Tarjeta' : ICONO[id][0];
    function fichas(texto) {
      const out = []; let m; FICHAS.lastIndex = 0;
      while ((m = FICHAS.exec(texto))) { const id = CUAL(m[2]), n = /^(usb|rca)/.test(m[2]) ? Math.min(4, Number(m[1]) || 1) : 1; for (let i = 0; i < n; i++) out.push([id, NOMBRE(id, m[2])]); }
      return out;
    }
    const enchufe = ([id, n], i) => `<span class="nv-ft-ench" style="--i:${i * 2}"><svg viewBox="0 0 38 30" aria-hidden="true" focusable="false">${ICONO[id][1]}</svg>${n}</span>`;
    function conexiones(k, v) {
      const t = norm(v), cable = /^conectores$/.test(k) && t.split(/ a (?=usb|lightning|3,5|\d rca)/);
      if (cable && cable.length === 2) {
        const a = fichas(cable[0]), b = fichas(cable[1]);
        if (a.length && b.length) return { d: `<span class="nv-ft-enchs cable" aria-hidden="true">${a.map(enchufe).join('')}<b></b>${b.map((x, i) => enchufe(x, i + 3)).join('')}</span>`, n: a.length + b.length + 1 };
      }
      const f = fichas(t);
      return f.length && f.length <= 6 ? { d: `<span class="nv-ft-enchs" aria-hidden="true">${f.map(enchufe).join('')}</span>`, n: f.length } : null;
    }

    // ---------- De cada especificación a su celda ----------
    function celda(k, v) {
      const kk = norm(k), texto = String(v).trim(), nota = (texto.match(/\(([^)]*)\)/g) || []).map((x) => x.slice(1, -1)).join(' · ');
      const ppal = texto.replace(/\s*\([^)]*\)/g, '').trim() || texto, c = { k, ppal, nota: ppal === texto ? '' : nota, d: null, ancho: 1 };
      const m = (re) => ppal.match(re); let r;
      try {
        if (/^(nota|cuidado|seguridad)$/.test(kk)) { c.alerta = true; c.ancho = 2; return c; }
        if ((r = m(/([\d.]+)\s*mAh/i))) c.d = celdas(numero(r[1]), 'mAh');
        else if (/^(bateria|duracion|en espera|tiempo de carga)/.test(kk) && (r = m(/([\d,]+)(?:\s*a\s*([\d,]+))?\s*h(?:oras?)?\b/i))) c.d = horas(numero(r[1]), r[2] ? numero(r[2]) : 0);
        else if (/^potencia/.test(kk) && (r = m(/^(?:hasta\s+)?([\d.,]+)\s*W\b/i))) c.d = aguja(numero(r[1]));
        else if (/^peso/.test(kk) && (r = m(/([\d.,]+)\s*k?g\b/i))) c.d = aguja(numero(r[1]));
        else if ((r = m(/([\d.,]+)\s*(?:MB\/s|Mbps)/i))) c.d = aguja(numero(r[1]));
        else if (/^capacidad$/.test(kk) && (r = m(/([\d.,]+)\s*(GB|TB)\b/i))) c.d = memoria(numero(r[1]) * (/TB/i.test(r[2]) ? 1024 : 1));
        else if (kk === 'bluetooth') c.d = ondas();
        else if ((r = m(/\bIP([X\d])(\d)\b/i))) c.d = proteccion(r[1], r[2]);
        else if (/^largo$/.test(kk) && (r = m(/^([\d,]+)\s*m$/))) c.d = regla(numero(r[1]));
        else if (/^(medidas|tamano)$/.test(kk) && (r = m(/^([\d,]+)\s*×\s*([\d,]+)(?:\s*×\s*([\d,]+))?\s*[cm]?m$/))) c.d = caja(r.slice(1, 4).filter(Boolean).map(numero));
        else if (kk === 'dpi' && ppal.indexOf('/') > 0) c.d = escalones(ppal.split('/').map(numero).filter((x) => x > 0));
        else if (/^color(es)?( |$)/.test(kk) && !/laser/.test(kk)) c.d = muestras(ppal);
        else if (/^(luces|luz|led)$/.test(kk)) c.d = leds(texto);
        else if (/^(conexion|conector(es)?|salidas?|entradas?|puertos( de carga)?|cables incorporados|carga|reproduccion)$/.test(kk)) { const x = conexiones(kk, ppal); if (x) { c.d = x.d; if (x.n > 3) c.ancho = 2; } }
        else if (/^(botones|velocidades|temperaturas)$/.test(kk) && /^\d$/.test(ppal)) c.d = perillitas(Number(ppal));
        else if (/^si(,|$|\.)/.test(norm(ppal))) c.d = '<span class="nv-ft-piloto" aria-hidden="true"></span>';
      } catch (err) { c.d = null; }
      if (ppal.length > (c.d ? 30 : 22)) c.ancho = 2;
      return c;
    }

    function armar(p) {
      const specs = Object.entries(p.especificaciones || {}).filter(([k, v]) => k && v != null && String(v).trim() !== '');
      const de = (n) => { const x = specs.find(([k]) => norm(k) === n); return x ? String(x[1]) : ''; };
      const marca = de('marca') || p.marca || '', modelo = de('modelo') || p.sku || '';
      const cs = specs.filter(([k]) => !/^(marca|modelo)$/.test(norm(k))).map(([k, v]) => celda(k, v));
      if (!cs.length || (cs.length < 3 && !cs.some((c) => c.d))) return null;
      // Sin huecos: si una celda chica queda sin pareja, ocupa todo el ancho
      for (let i = 0, solo = null; i <= cs.length; i++) { const c = cs[i]; if (!c || c.ancho === 2) { if (solo) solo.ancho = 2; solo = null; } else solo = solo ? null : c; }
      const talle = (t) => t.length <= 9 ? 'xl' : t.length <= 18 ? 'l' : t.length <= 34 ? 'm' : 's';
      return `<dl class="nv-ft-placa">${marca ? `<div><dt>Marca</dt><dd>${esc(marca)}</dd></div>` : ''}${modelo ? `<div><dt>Modelo</dt><dd>${esc(modelo)}</dd></div>` : ''}${!marca && !modelo ? `<div><dt>Producto</dt><dd>${esc((window.Store.categoria(p.categoria) || {}).nombre || 'Hivetronic')}</dd></div>` : ''}<i class="nv-ft-luz" aria-hidden="true"></i></dl>
        <dl class="nv-ft-grilla">${cs.map((c, i) => `<div class="nv-ft-celda${c.ancho === 2 ? ' ancha' : ''}${c.alerta ? ' alerta' : ''}${c.d ? ' con' : ''}" style="--c:${i}"><dt>${esc(c.k)}</dt><dd>${c.d ? `<span class="nv-ft-ind">${c.d}</span>` : ''}<span class="nv-ft-val ${talle(c.ppal)}">${esc(c.ppal.replace(/(\d) (?=(?:mAh|[GT]B|MB\/s|Mbps|k?g|c?m|W|h|V)(?![a-zñ]))/gi, '$1\u00a0'))}</span>${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</dd></div>`).join('')}</dl>
        <p class="nv-ft-pie">Datos tal cual figuran en la ficha. Las agujas y barras son una escala de referencia.</p>`;
    }

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id), tabla = vista.querySelector('.ficha-detalles .specs');
      const sec = tabla && tabla.closest('section'), h2 = sec && sec.querySelector('h2');
      if (!p || !h2 || sec.querySelector('.nv-ft')) return;
      const html = armar(p);
      if (!html) return;
      const panel = document.createElement('div');
      panel.className = 'nv-ft';
      panel.innerHTML = html;
      const cab = document.createElement('div');
      cab.className = 'nv-ft-cab';
      const llave = document.createElement('div');
      llave.className = 'nv-ft-llave';
      llave.setAttribute('role', 'group');
      llave.setAttribute('aria-label', 'Cómo ver las características');
      llave.innerHTML = '<button type="button" data-ver="panel">Panel</button><button type="button" data-ver="lista">Lista</button>';
      h2.before(cab);
      cab.append(h2, llave);
      sec.classList.add('nv-ft-sec');
      cab.after(panel);
      const U = window.U, ver = (cual, guardar) => {
        const lst = cual === 'lista';
        panel.hidden = lst; tabla.hidden = !lst;
        llave.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ver === cual)));
        llave.classList.toggle('der', lst);
        if (guardar) { try { U.guardar('nv-ficha', cual); } catch (e) { /* nada */ } if (!lst) { panel.classList.remove('on'); void panel.offsetWidth; panel.classList.add('on'); } }
      };
      llave.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ver(b.dataset.ver, true); });
      let pref = 'panel';
      try { pref = U.leer('nv-ficha', 'panel') === 'lista' ? 'lista' : 'panel'; } catch (e) { /* nada */ }
      ver(pref, false);
      // Se "enciende" cuando aparece en pantalla
      try {
        const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { panel.classList.add('on'); io.disconnect(); } }, { threshold: .15 });
        io.observe(panel);
      } catch (e) { panel.classList.add('on'); }
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['ficha-panel'] = {
      vista(d) {
        try { if (d && d.vista && (d.partes || [])[0] === 'p') montar(d.vista, d.partes[1]); } catch (err) { console.warn('Ficha tipo panel:', err); }
      }
    };
  } catch (err) { console.warn('Ficha tipo panel:', err); }
})();
