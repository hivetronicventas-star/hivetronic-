/* novedades/memoria.js — 2026-12-29 — "¿Te alcanza la memoria?" en las fichas de celulares.
   Idea tomada de Google Store (store.google.com: al armar el Pixel se elige la memoria, y su guía de almacenamiento
   explica cómo ver en Ajustes cuánto usás, y qué hacer si te quedás sin lugar: memoria más grande, nube o micro SD).
   Hecho a la manera de Hivetronic, pensado para el celular:
   - Ponés cuántos GB usás hoy (lo que dice Ajustes › Almacenamiento) y hace cuánto tenés ese celu.
   - Con eso calcula a qué ritmo sumás GB por año (aproximado y a lo seguro: incluye el sistema) y llena un tanque
     por cada versión de ESTE modelo que hay en la tienda (memoria real de la ficha, precio de hoy), año por año.
   - Dice cuánto te dura cada una dejando un 10 % libre, cuál te alcanza para los años que elijas y, si ninguna,
     los celus de la tienda que sí. Lo que ponés queda solo en este celu (para comparar entre fichas). */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const CLAVE = 'nv-memoria';
    const MARGEN = 0.9; // dejamos un 10 % libre para que el celu ande fluido
    const PASOS = [4, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 110, 128, 150, 175, 200, 230, 256, 300, 350, 400, 450, 512, 600, 700, 800, 900, 1000];
    const ANTIG = [{ v: 0.5, t: 'Menos de 1 año' }, { v: 1, t: '1 año' }, { v: 2, t: '2 años' }, { v: 3, t: '3 años' }, { v: 4, t: '4 o más' }];
    const PLAZOS = [2, 3, 4];
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const esc = U.esc, plata = (n) => U.plata(n);
    const num = (n, d) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: d || 0 });
    const spec = (p, k) => String(((p && p.especificaciones) || {})[k] || '').trim();
    const norm = (s) => String(s == null ? '' : s).trim().toLowerCase();

    // "128 GB" → 128 · "1 TB" → 1024
    function gb(txt) {
      const m = String(txt || '').match(/(\d+(?:[.,]\d+)?)\s*(tb|gb)/i);
      if (!m) return 0;
      const n = parseFloat(m[1].replace(',', '.'));
      return /tb/i.test(m[2]) ? n * 1024 : n;
    }
    const capacidad = (p) => gb(spec(p, 'Almacenamiento'));
    const rotuloGB = (g) => (g >= 1024 ? num(g / 1024, 1) + ' TB' : num(g) + ' GB');
    const estadoCorto = (p) => norm(spec(p, 'Estado').replace(/\s*\(.*?\)\s*/g, ''));
    const clave = (p) => (spec(p, 'Modelo') ? [norm(spec(p, 'Marca') || p.marca), norm(spec(p, 'Modelo')), p.categoria].join('|') : '');
    const conPrecio = (p) => !S.aConsultar(p) && Number(p.precio) > 0;
    const esApple = (p) => /apple|iphone/i.test(spec(p, 'Marca') + ' ' + (p.marca || '') + ' ' + p.nombre);

    function leer() {
      const g = U.leer(CLAVE, null) || {};
      return {
        usado: Number(g.usado) > 0 ? Math.min(2000, Number(g.usado)) : 64,
        anios: ANTIG.some((a) => a.v === g.anios) ? g.anios : 2,
        plazo: PLAZOS.indexOf(g.plazo) !== -1 ? g.plazo : 3
      };
    }
    let estado = leer();
    const guardar = () => U.guardar(CLAVE, estado);
    let salto = null; // al tocar otra versión: para dejar el cuadro en el mismo lugar de la pantalla

    // Las versiones de este modelo en la tienda (misma marca y modelo), una por memoria, ordenadas de menor a mayor
    function versiones(p) {
      const k = clave(p);
      let lista = k ? S.productos.filter((x) => x && x.activo !== false && clave(x) === k && capacidad(x) > 0) : [];
      const mismo = lista.filter((x) => estadoCorto(x) === estadoCorto(p));
      if (mismo.length) lista = mismo;
      const porCap = new Map();
      lista.forEach((x) => {
        const c = capacidad(x), ya = porCap.get(c);
        if (!ya || x.id === p.id || (ya.id !== p.id && conPrecio(x) && (!conPrecio(ya) || x.precio < ya.precio))) porCap.set(c, x);
      });
      if (!porCap.has(capacidad(p))) porCap.set(capacidad(p), p);
      return [...porCap.values()].sort((a, b) => capacidad(a) - capacidad(b)).slice(-5);
    }

    const ritmo = () => estado.usado / estado.anios; // GB por año, aproximado

    function cuenta(cap) {
      const util = cap * MARGEN, r = ritmo();
      if (estado.usado > cap) return { tipo: 'no', anios: 0 };
      if (estado.usado >= util) return { tipo: 'justo', anios: 0 };
      const anios = r > 0 ? (util - estado.usado) / r : Infinity;
      return { tipo: anios >= estado.plazo ? 'ok' : 'corto', anios };
    }
    function aniosTxt(a) {
      if (!isFinite(a) || a >= 8) return 'más de 8 años';
      if (a < 1) return 'menos de 1 año';
      const ent = Math.floor(a), medio = a - ent >= 0.5;
      return `${ent} ${ent === 1 ? 'año' : 'años'}${medio ? ' y medio' : ''}`;
    }
    function veredicto(c) {
      if (c.tipo === 'no') return 'No te entra';
      if (c.tipo === 'justo') return 'Te queda justo';
      return '≈ ' + aniosTxt(c.anios);
    }

    const ICONO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="5" y="5" width="14" height="14" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 2.5v2.5M15 2.5v2.5M9 19v2.5M15 19v2.5M2.5 9H5M2.5 15H5M19 9h2.5M19 15h2.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 15.5h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".55"/></svg>';

    function htmlBase(p) {
      const apple = esApple(p);
      return `
        <div class="nv-mem-cab">
          <span class="nv-mem-ico">${ICONO}</span>
          <div>
            <h2 id="nv-mem-t">¿Te alcanza la memoria?</h2>
            <p>Poné lo que usás hoy en tu celu y mirá cuánto te dura cada versión.</p>
          </div>
        </div>
        <div class="nv-mem-datos">
          <div class="nv-mem-uso">
            <label for="nv-mem-n">Hoy usás</label>
            <div class="nv-mem-n-fila">
              <input id="nv-mem-n" class="nv-mem-n" type="number" inputmode="numeric" min="1" max="2000" step="1" aria-describedby="nv-mem-donde-s">
              <span class="nv-mem-gb">GB</span>
            </div>
            <input id="nv-mem-r" class="nv-mem-r" type="range" min="0" max="${PASOS.length - 1}" step="1" aria-label="GB que usás hoy">
          </div>
          <details class="nv-mem-donde">
            <summary id="nv-mem-donde-s">¿Dónde lo veo?</summary>
            <p><b>Android:</b> Ajustes › Almacenamiento (si no lo encontrás, escribí “almacenamiento” en el buscador de Ajustes).</p>
            <p><b>iPhone:</b> Configuración › General › Almacenamiento del iPhone (o Ajustes, según el idioma).</p>
            <p>Fijate el número de <b>usado</b>: ya incluye el sistema, las apps, las fotos y los chats.</p>
          </details>
          <fieldset class="nv-mem-chips">
            <legend>Ese celu lo tenés hace</legend>
            <div>${ANTIG.map((a) => `<label><input type="radio" name="nv-mem-a" value="${a.v}"><span>${esc(a.t)}</span></label>`).join('')}</div>
          </fieldset>
          <fieldset class="nv-mem-chips">
            <legend>Lo querés para</legend>
            <div>${PLAZOS.map((n) => `<label><input type="radio" name="nv-mem-p" value="${n}"><span>${n} años</span></label>`).join('')}</div>
          </fieldset>
        </div>
        <div class="nv-mem-panel">
          <p class="nv-mem-ritmo"></p>
          <div class="nv-mem-tanques" role="list"></div>
          <ul class="nv-mem-ref" aria-hidden="true">
            <li><i class="nv-mem-r-hoy"></i>Lo que usás hoy</li>
            <li><i class="nv-mem-r-crece"></i>Lo que sumás por año</li>
            <li><i class="nv-mem-r-linea"></i>10 % libre</li>
          </ul>
        </div>
        <p class="nv-mem-res" aria-live="polite"></p>
        <div class="nv-mem-otros"></div>
        <p class="nv-mem-nota">${apple
          ? 'Los iPhone no llevan tarjeta de memoria: la memoria que elijas es la que va a tener.'
          : `Si el celu tiene bandeja para micro SD, podés sumar lugar para fotos y videos (la ficha de este no lo dice: preguntanos). <a href="#/c/almacenamiento?sub=micro-sd">Ver memorias micro SD</a>.`}
          Es un cálculo aproximado con lo que ponés vos: si sacás muchos videos o bajás juegos grandes, se llena más rápido.</p>`;
    }

    function tanque(x, p, rec) {
      const cap = capacidad(x), c = cuenta(cap), r = ritmo();
      const pc = (g) => Math.max(0, Math.min(100, (g / cap) * 100));
      const hoy = pc(estado.usado);
      let capas = '', prev = hoy;
      for (let k = 1; k <= estado.plazo; k++) {
        const h = pc(estado.usado + r * k);
        if (h > prev) capas += `<i class="nv-mem-crece${(h - prev) < 11 ? ' nv-mem-fino' : ''}" style="--b:${prev.toFixed(2)};--h:${(h - prev).toFixed(2)};--k:${k}"><b>+${k}</b></i>`;
        prev = h;
      }
      const desborda = estado.usado + r * estado.plazo > cap;
      const viendo = x.id === p.id;
      const pie = viendo
        ? '<span class="nv-mem-viendo" title="Estás viendo esta versión">Esta</span>'
        : `<a class="nv-mem-ver" href="#/p/${encodeURIComponent(x.id)}" aria-label="Ver la versión de ${esc(rotuloGB(cap))}${conPrecio(x) ? ', ' + esc(plata(x.precio)) : ''}">Ver</a>`;
      return `<div class="nv-mem-col nv-mem-${c.tipo}${rec ? ' nv-mem-rec' : ''}${viendo ? ' nv-mem-esta' : ''}" role="listitem">
          ${rec ? '<span class="nv-mem-badge">Te alcanza</span>' : ''}
          <div class="nv-mem-tanque${desborda ? ' nv-mem-lleno' : ''}" aria-hidden="true">
            <i class="nv-mem-hoy" style="--h:${hoy.toFixed(2)}"></i>${capas}
            <span class="nv-mem-linea"></span>
          </div>
          <b class="nv-mem-cap">${esc(rotuloGB(cap))}</b>
          <span class="nv-mem-dura">${esc(veredicto(c))}</span>
          <span class="nv-mem-precio">${conPrecio(x) ? esc(plata(x.precio)) : 'A consultar'}</span>
          ${pie}
          <span class="visualmente-oculto">${esc(rotuloGB(cap))}: ${esc(c.tipo === 'no' ? 'no te entra lo que usás hoy' : c.tipo === 'justo' ? 'te queda justo, sin el 10 % libre' : 'te dura ' + aniosTxt(c.anios))}.</span>
        </div>`;
    }

    // Si ninguna versión alcanza: celus de la tienda con memoria suficiente (misma marca primero, después el precio)
    function otros(p, necesita) {
      const marca = norm(spec(p, 'Marca'));
      const vistos = new Set();
      return S.productos
        .filter((x) => x && x.activo !== false && x.categoria === 'celulares' && x.id !== p.id && capacidad(x) >= necesita && conPrecio(x) && S.disponible(x))
        .sort((a, b) => (norm(spec(b, 'Marca')) === marca) - (norm(spec(a, 'Marca')) === marca) || a.precio - b.precio)
        .filter((x) => { const k = clave(x) || x.id; if (vistos.has(k)) return false; vistos.add(k); return true; })
        .slice(0, 3);
    }

    function pintar(caja, p) {
      const lista = versiones(p);
      const recIdx = lista.findIndex((x) => cuenta(capacidad(x)).tipo === 'ok');
      const r = ritmo();
      caja.querySelector('.nv-mem-ritmo').innerHTML = `Venís sumando <b>≈ ${esc(num(r, r < 10 ? 1 : 0))} GB por año</b> <span>(${esc(num(estado.usado))} GB en ${esc(ANTIG.find((a) => a.v === estado.anios).t.toLowerCase())})</span>`;
      caja.querySelector('.nv-mem-tanques').innerHTML = lista.map((x, i) => tanque(x, p, i === recIdx)).join('');
      caja.querySelector('.nv-mem-tanques').style.setProperty('--n', String(lista.length));
      caja.querySelector('.nv-mem-tanques').classList.toggle('nv-mem-uno', lista.length === 1);

      const res = caja.querySelector('.nv-mem-res');
      const otrosEl = caja.querySelector('.nv-mem-otros');
      const actual = cuenta(capacidad(p));
      const plazo = `${estado.plazo} años`;
      otrosEl.innerHTML = '';
      if (recIdx !== -1) {
        const rec = lista[recIdx];
        if (rec.id === p.id) {
          res.innerHTML = `<strong>Para ${esc(plazo)}, te alcanza esta (${esc(rotuloGB(capacidad(p)))}).</strong> Al ritmo que venís, te dura ${esc(aniosTxt(actual.anios))}.`;
        } else {
          const dif = conPrecio(rec) && conPrecio(p) ? Math.round(rec.precio - p.precio) : 0;
          const motivo = actual.tipo === 'no' ? 'no te entra lo que usás hoy' : actual.tipo === 'justo' ? 'te queda justo' : 'te dura ' + aniosTxt(actual.anios);
          res.innerHTML = `Con ${esc(rotuloGB(capacidad(p)))} ${esc(motivo)}. <strong>Para ${esc(plazo)}, te conviene la de ${esc(rotuloGB(capacidad(rec)))}</strong>${dif ? ` (${dif > 0 ? '+ ' : '− '}${esc(plata(Math.abs(dif)))})` : ''}. <a href="#/p/${encodeURIComponent(rec.id)}">Ver esa versión</a>`;
        }
      } else {
        const necesita = (estado.usado + r * estado.plazo) / MARGEN;
        res.innerHTML = `<strong>${lista.length > 1 ? 'Ninguna versión de este modelo' : 'Esta memoria no'} te alcanza para ${esc(plazo)}</strong> al ritmo que venís: necesitarías unos ${esc(rotuloGB(Math.ceil(necesita)))}.`;
        const alt = otros(p, necesita);
        if (alt.length) {
          otrosEl.innerHTML = `<p class="nv-mem-otros-t">Con esa memoria o más, en la tienda:</p><ul>${alt.map((x) => `
            <li><a href="#/p/${encodeURIComponent(x.id)}">
              <span class="nv-mem-foto">${window.Art ? window.Art.producto(x) : ''}</span>
              <span class="nv-mem-onom">${esc(x.nombre)}</span>
              <span class="nv-mem-odat"><b>${esc(rotuloGB(capacidad(x)))}</b> · ${esc(plata(x.precio))}</span>
            </a></li>`).join('')}</ul>`;
        } else {
          otrosEl.innerHTML = `<p class="nv-mem-otros-t">Hoy no hay en la tienda un celu con tanta memoria. Probá con menos años o liberá lugar subiendo fotos a la nube.</p>`;
        }
      }
    }

    function sincronizar(caja) {
      const n = caja.querySelector('#nv-mem-n'), r = caja.querySelector('#nv-mem-r');
      n.value = String(Math.round(estado.usado));
      let idx = 0;
      PASOS.forEach((v, i) => { if (Math.abs(v - estado.usado) < Math.abs(PASOS[idx] - estado.usado)) idx = i; });
      r.value = String(idx);
      r.setAttribute('aria-valuetext', `${num(estado.usado)} GB`);
      caja.querySelectorAll('input[name="nv-mem-a"]').forEach((i) => (i.checked = Number(i.value) === estado.anios));
      caja.querySelectorAll('input[name="nv-mem-p"]').forEach((i) => (i.checked = Number(i.value) === estado.plazo));
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!p || p.categoria !== 'celulares' || !capacidad(p)) { salto = null; return; }
      if (vista.querySelector('.nv-mem')) return;
      const specs = vista.querySelector('.ficha-detalles .specs');
      const ref = specs ? specs.closest('section') : null;
      const det = vista.querySelector('.ficha-detalles');
      if (!det) return;

      estado = leer();
      const caja = document.createElement('section');
      caja.className = 'nv-mem';
      caja.setAttribute('aria-labelledby', 'nv-mem-t');
      caja.innerHTML = htmlBase(p);
      if (ref && ref.parentNode === det) det.insertBefore(caja, ref.nextSibling);
      else det.appendChild(caja);

      sincronizar(caja);
      pintar(caja, p);

      const cambio = () => { guardar(); sincronizar(caja); pintar(caja, p); };
      const n = caja.querySelector('#nv-mem-n'), r = caja.querySelector('#nv-mem-r');
      n.addEventListener('input', () => {
        const v = Math.round(Number(n.value));
        if (!(v >= 1 && v <= 2000)) return;
        estado.usado = v; guardar();
        r.value = String(PASOS.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(PASOS[b] - v) ? i : b), 0));
        r.setAttribute('aria-valuetext', `${num(v)} GB`);
        pintar(caja, p);
      });
      n.addEventListener('change', () => { if (!(Number(n.value) >= 1)) n.value = String(Math.round(estado.usado)); });
      r.addEventListener('input', () => { estado.usado = PASOS[Number(r.value)] || 64; cambio(); });
      caja.addEventListener('change', (e) => {
        const t = e.target;
        if (t.name === 'nv-mem-a') { estado.anios = Number(t.value); cambio(); }
        if (t.name === 'nv-mem-p') { estado.plazo = Number(t.value); cambio(); }
      });

      // Tocar "Ver" otra versión: la ficha cambia y el cuadro queda donde estaba
      caja.addEventListener('click', (e) => {
        const a = e.target.closest('a.nv-mem-ver, .nv-mem-res a');
        if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        salto = { top: caja.getBoundingClientRect().top };
      });
      if (salto) {
        const s0 = salto;
        salto = null;
        requestAnimationFrame(() => {
          try {
            if (!caja.isConnected) return;
            window.scrollTo({ top: Math.max(0, window.scrollY + caja.getBoundingClientRect().top - s0.top), behavior: 'instant' });
            const t = caja.querySelector('.nv-mem-esta') || caja.querySelector('h2');
            if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
          } catch (err) { /* nada */ }
        });
      }

      // Los tanques se llenan al llegar
      const encender = () => caja.classList.add('nv-mem-on');
      if (reducir() || typeof IntersectionObserver !== 'function') { caja.classList.add('nv-mem-quieta'); encender(); return; }
      const io = new IntersectionObserver((ents) => {
        if (ents.some((e) => e.isIntersecting)) { encender(); io.disconnect(); }
      }, { threshold: 0.3 });
      io.observe(caja.querySelector('.nv-mem-panel'));
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['memoria'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) { salto = null; return; }
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('¿Te alcanza la memoria?:', err); }
      }
    };
  } catch (err) { console.warn('¿Te alcanza la memoria?:', err); }
})();
