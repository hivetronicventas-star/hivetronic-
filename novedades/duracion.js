/* novedades/duracion.js — 2026-12-31 — "¿Hasta qué hora suena?" en las fichas que dicen cuántas horas dura.
   Idea tomada de JBL (jbl.com: cada parlante se presenta por sus horas de música —"hasta 16 horas", con
   "Playtime Boost"— y la ficha técnica separa el tiempo máximo de reproducción y el de carga).
   Hecho a la manera de Hivetronic, pensado para el celular:
   - Toma las horas solo de la ficha (Duración, Batería…: "Hasta 28 h", "10 a 15 h según el volumen");
     si no figuran, no aparece. Nunca inventa horas: con un rango muestra los dos extremos.
   - "De un tirón": elegís a qué hora lo prendés y una pantalla con el día y la noche muestra hasta qué
     hora suena; arrastrando por la línea ves cuánta batería le queda a cada hora (aproximado, pareja).
   - "Unas horas por día": elegís cuántas horas por día y te dice para cuántos días te alcanza, con los
     días de la semana y el día que toca cargarlo. Lo que elegís queda solo en ese celu. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const num = (n) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: 1 });
    const CLAVE_HPD = 'nv-du-hpd';
    const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* nada */ } };

    // ---------- Las horas de la ficha ----------
    const horas = (t) => Number(String(t).replace(',', '.'));
    function leerHoras(v) {
      const t = String(v == null ? '' : v);
      if (/espera/i.test(t)) return null;
      let m = t.match(/(\d{1,3}(?:,\d)?)\s*a\s*(\d{1,3}(?:,\d)?)\s*(?:h\b|horas?\b)/i);
      if (m) { const a = horas(m[1]), b = horas(m[2]); if (a > 0 && b > a && b <= 200) return { min: a, max: b }; }
      m = t.match(/(\d{1,3}(?:,\d)?)\s*(?:h\b|horas?\b)/i);
      if (m) { const b = horas(m[1]); if (b > 0 && b <= 200) return { min: b, max: b }; }
      return null;
    }
    function duracion(p) {
      if (!p) return null;
      const specs = p.especificaciones || {};
      const claves = Object.keys(specs);
      const orden = [/^duraci[oó]n$/i, /reproducci|autonom|m[uú]sica/i, /bater/i, /duraci[oó]n/i];
      for (const re of orden) {
        for (const k of claves) {
          if (!re.test(k) || /carga|espera/i.test(k)) continue;
          const h = leerHoras(specs[k]);
          if (!h) continue;
          const v = String(specs[k]);
          let carga = null;
          claves.forEach((c) => { if (/tiempo de carga/i.test(c)) { const hc = leerHoras(specs[c]); if (hc) carga = hc; } });
          return {
            min: h.min, max: h.max, rango: h.max > h.min, llamada: /llamada/i.test(k),
            aprox: /\bunas?\b|aprox/i.test(v), hasta: /hasta/i.test(v), segunCaja: /según la caja/i.test(v), segunUso: /según el uso/i.test(v),
            carga
          };
        }
      }
      return null;
    }

    // ---------- Fechas ----------
    const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const CORTO = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
    function hoy0() { const d = new Date(); d.setHours(0, 0, 0, 0); return d; }
    const fecha = (h) => new Date(hoy0().getTime() + h * 3600e3);
    const hora = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    function cualDia(d) {
      const dif = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - hoy0()) / 864e5);
      if (dif === 0) return 'de hoy';
      if (dif === 1) return 'de mañana';
      if (dif === 2) return 'de pasado mañana';
      return 'del ' + DIAS[d.getDay()] + ' ' + d.getDate();
    }
    const redondear = (h) => Math.round(h * 4) / 4; // de a 15 minutos
    function ahora() { const d = new Date(); return Math.min(23.75, Math.ceil((d.getHours() + d.getMinutes() / 60) * 4) / 4); }

    // ---------- La pantalla de la línea de tiempo ----------
    const VB = { w: 360, h: 150, x0: 12, x1: 348, arriba: 42, abajo: 112 };
    function tramo(d) { return Math.max(12, Math.ceil((d.max + 2) / 6) * 6); }
    const xDe = (h, span) => VB.x0 + (h / span) * (VB.x1 - VB.x0);

    function svgLinea(d, inicio, span) {
      const partes = [];
      // Día y noche (noche de 20 a 7)
      let desde = 0;
      const noche = (h) => { const x = ((inicio + h) % 24 + 24) % 24; return x >= 20 || x < 7; };
      for (let h = 0; h <= span; h += 0.25) {
        const fin = h >= span || noche(h) !== noche(h + 0.25);
        if (!fin) continue;
        const hasta = Math.min(span, h + 0.25);
        partes.push(`<rect x="${xDe(desde, span).toFixed(1)}" y="16" width="${(xDe(hasta, span) - xDe(desde, span)).toFixed(1)}" height="${VB.abajo - 16}" class="${noche(desde) ? 'nv-du-noche' : 'nv-du-dia'}"/>`);
        desde = hasta;
      }
      // Sol al mediodía, luna a las 2 y estrellitas
      const iconos = [];
      for (let h = 0; h <= span; h += 0.25) {
        const reloj = ((inicio + h) % 24 + 24) % 24;
        const x = xDe(h, span);
        if (Math.abs(reloj - 13) < 0.01 && x > 48 && x < 336) iconos.push(`<circle cx="${x.toFixed(1)}" cy="28" r="6" class="nv-du-sol"/>`);
        if (Math.abs(reloj - 2) < 0.01 && x > 24 && x < 336) iconos.push(`<path d="M${(x + 2).toFixed(1)} 21a7 7 0 1 0 4 12 6 6 0 1 1-4-12z" class="nv-du-luna"/>`);
        if (Math.abs(reloj - 23) < 0.01 || Math.abs(reloj - 4.5) < 0.01) {
          [[-9, 24], [6, 33], [-2, 19]].forEach(([dx, y]) => { const xs = x + dx; if (xs > 14 && xs < 346) iconos.push(`<circle cx="${xs.toFixed(1)}" cy="${y}" r="1.1" class="nv-du-estrella"/>`); });
        }
      }
      // Marcas de hora
      const paso = span <= 18 ? 3 : 6;
      const marcas = [];
      const primera = Math.ceil(inicio / paso) * paso - inicio;
      for (let h = primera; h <= span + 0.001; h += paso) {
        const x = xDe(h, span);
        const f = fecha(inicio + h);
        const reloj = f.getHours();
        const medianoche = reloj === 0 && f.getMinutes() === 0;
        marcas.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${VB.abajo}" y2="${VB.abajo + (medianoche ? 8 : 5)}" class="nv-du-tick"/>`);
        if (x > 8 && x < 352) {
          marcas.push(`<text x="${x.toFixed(1)}" y="${VB.abajo + 18}" class="nv-du-hora">${String(reloj).padStart(2, '0')}</text>`);
          if (medianoche) {
            const nuevo = f.getMonth() === 0 && f.getDate() === 1;
            marcas.push(`<text x="${x.toFixed(1)}" y="${VB.abajo + 31}" class="nv-du-dianombre${nuevo ? ' nv-du-anio' : ''}">${nuevo ? 'año nuevo' : CORTO[f.getDay()] + ' ' + f.getDate()}</text>`);
          }
        }
      }
      const xMax = xDe(d.max, span), xMin = xDe(d.min, span);
      const area = `<path d="M${VB.x0} ${VB.arriba}L${xMax.toFixed(1)} ${VB.abajo}H${VB.x0}z" class="nv-du-area"/>`;
      const linea = `<path d="M${VB.x0} ${VB.arriba}L${xMax.toFixed(1)} ${VB.abajo}" class="nv-du-trazo" pathLength="1"/>`;
      const min = d.rango ? `<path d="M${VB.x0} ${VB.arriba}L${xMin.toFixed(1)} ${VB.abajo}" class="nv-du-min"/>` : '';
      const fin = `<line x1="${xMax.toFixed(1)}" x2="${xMax.toFixed(1)}" y1="${VB.arriba - 8}" y2="${VB.abajo}" class="nv-du-fin"/>`;
      return `<svg class="nv-du-svg" viewBox="0 0 ${VB.w} ${VB.h}" aria-hidden="true" focusable="false">
        <defs><linearGradient id="nv-du-g" gradientUnits="userSpaceOnUse" x1="${VB.x0}" y1="0" x2="${xMax.toFixed(1)}" y2="0">
          <stop offset="0" stop-color="#1DB560"/><stop offset=".55" stop-color="#FFD400"/><stop offset="1" stop-color="#FF2B4E"/></linearGradient></defs>
        ${partes.join('')}${iconos.join('')}
        <text x="${VB.x0}" y="${VB.arriba - 7}" class="nv-du-rot">100 %</text>
        <line x1="${VB.x0}" x2="${VB.x1}" y1="${VB.abajo}" y2="${VB.abajo}" class="nv-du-base"/>
        ${area}${min}${linea}${fin}${marcas.join('')}
        <g class="nv-du-cabezal"><line x1="0" x2="0" y1="16" y2="${VB.abajo}"/><circle cx="0" cy="0" r="6"/></g>
      </svg>`;
    }

    // ---------- Armado ----------
    function html(p, d) {
      const parlante = p.categoria === 'parlantes';
      const fuente = d.segunCaja ? 'la caja' : 'la ficha';
      const que = d.rango ? `${num(d.min)} a ${num(d.max)} h según el volumen`
        : `${d.aprox ? 'unas' : 'hasta'} ${num(d.max)} h ${d.llamada ? 'en llamada' : parlante ? 'de música' : 'de uso'}${d.segunUso ? ' según el uso' : ''}`;
      const hpd = Math.min(12, Math.max(1, Number(leer(CLAVE_HPD)) || (parlante ? 3 : 2)));
      const inicios = [['ahora', 'Ahora'], ['12', '12:00'], ['17', '17:00'], ['21', '21:00']];
      return `
        <header class="nv-du-cab">
          <h2 id="nv-du-t">${parlante ? '¿Hasta qué hora suena?' : '¿Cuánto te dura la batería?'}</h2>
          <p>Con la batería llena, según ${fuente}: <b>${esc(que)}</b>.${d.carga ? ` Se carga en ${esc(d.carga.max > d.carga.min ? num(d.carga.min) + ' a ' + num(d.carga.max) : num(d.carga.max))} h.` : ''}</p>
        </header>
        <div class="nv-du-modos" role="tablist" aria-label="Cómo lo vas a usar">
          <button type="button" role="tab" id="nv-du-tab-a" aria-controls="nv-du-pa" aria-selected="true" class="nv-du-modo">De un tirón</button>
          <button type="button" role="tab" id="nv-du-tab-b" aria-controls="nv-du-pb" aria-selected="false" tabindex="-1" class="nv-du-modo">Unas horas por día</button>
        </div>
        <div class="nv-du-panel" id="nv-du-pa" role="tabpanel" aria-labelledby="nv-du-tab-a">
          <fieldset class="nv-du-inicio">
            <legend>¿A qué hora lo prendés?</legend>
            <div class="nv-du-chips">${inicios.map(([v, t], i) => `<button type="button" class="nv-du-chip" data-ini="${v}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
            <label class="nv-du-fino"><span class="visualmente-oculto">Hora en que lo prendés</span>
              <input type="range" min="0" max="95" step="1" value="0" class="nv-du-rango"><output class="nv-du-hora-ini" aria-hidden="true"></output></label>
          </fieldset>
          <p class="nv-du-lectura" aria-live="polite"><b></b> <span></span></p>
          <div class="nv-du-pantalla">
            <div class="nv-du-linea" role="slider" tabindex="0" aria-label="Batería a cada hora" aria-valuemin="0">
              <div class="nv-du-dibujo"></div>
              <p class="nv-du-globo" aria-hidden="true"></p>
            </div>
            ${d.rango ? `<p class="nv-du-leyenda" aria-hidden="true"><span><i class="nv-du-l-llena"></i>Volumen bajo: ${num(d.max)} h</span><span><i class="nv-du-l-punto"></i>A todo volumen: ${num(d.min)} h</span></p>` : ''}
            <p class="nv-du-ayuda">La línea es la batería: arranca llena y se vacía pareja. Arrastrá para ver cuánto le queda a cada hora.</p>
          </div>
        </div>
        <div class="nv-du-panel" id="nv-du-pb" role="tabpanel" aria-labelledby="nv-du-tab-b" hidden>
          <label class="nv-du-hpd"><span>¿Cuántas horas por día lo usás?</span>
            <span class="nv-du-hpd-fila"><input type="range" min="1" max="12" step="1" value="${hpd}" class="nv-du-rango-hpd"><output class="nv-du-hpd-n"></output></span></label>
          <p class="nv-du-lectura nv-du-lectura-b" aria-live="polite"><b></b> <span></span></p>
          <ol class="nv-du-semana" aria-label="Los próximos días"></ol>
          <p class="nv-du-ref" aria-hidden="true"><span><i class="nv-du-ref-fin"></i>⚡ Ese día se termina: cargalo</span>${d.rango ? '<span><i class="nv-du-ref-min"></i>A todo volumen, se termina ese día</span>' : ''}</p>
        </div>
        <p class="nv-du-nota">Son las horas que dice ${d.segunCaja ? 'la ficha (según la caja)' : 'la ficha'}, con la batería llena y nueva${d.llamada ? '; es la duración en llamada, y con música puede ser distinta' : ''}. Con más volumen, más graves o las luces prendidas dura menos, y la batería rinde menos con los años: lo que ves es aproximado.</p>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      const d = duracion(p);
      if (!d || vista.querySelector('.nv-du')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.combo') || vista.querySelector('.ficha');
      if (!ref) return;
      const caja = document.createElement('section');
      caja.className = 'nv-du';
      caja.setAttribute('aria-labelledby', 'nv-du-t');
      caja.innerHTML = html(p, d);
      ref.insertAdjacentElement('afterend', caja);
      iniciar(caja, p, d);
    }

    function iniciar(caja, p, d) {
      const $ = (s) => caja.querySelector(s);
      const span = tramo(d);
      let inicio = ahora(), cabeza = d.max, animando = 0, yaAnimo = false;
      const linea = $('.nv-du-linea'), dibujo = $('.nv-du-dibujo'), globo = $('.nv-du-globo');
      const rango = $('.nv-du-rango'), horaIni = $('.nv-du-hora-ini');
      linea.setAttribute('aria-valuemax', String(span * 4));

      const pct = (h, total) => Math.max(0, Math.round((1 - h / total) * 100));
      function textoCabeza(h) {
        const f = fecha(inicio + h);
        const a = pct(h, d.max), b = pct(h, d.min);
        const queda = d.rango && a !== b ? `entre ${b} y ${a} %` : `${a} %`;
        return { corto: `${hora(f)} · ${queda}`, largo: `A las ${hora(f)} ${cualDia(f)} le queda ${a === 0 && b === 0 ? 'nada' : 'cerca de ' + queda}` };
      }
      function ponerCabeza(h) {
        cabeza = Math.max(0, Math.min(span, h));
        const svg = dibujo.querySelector('svg');
        const x = xDe(cabeza, span);
        const y = VB.arriba + Math.min(1, cabeza / d.max) * (VB.abajo - VB.arriba);
        const g = svg && svg.querySelector('.nv-du-cabezal');
        if (g) { g.setAttribute('transform', `translate(${x.toFixed(1)} 0)`); g.querySelector('circle').setAttribute('cy', y.toFixed(1)); }
        const t = textoCabeza(cabeza);
        globo.textContent = t.corto;
        globo.style.setProperty('--x', ((x / VB.w) * 100).toFixed(2) + '%');
        globo.classList.toggle('nv-du-globo-der', x > VB.w * 0.78);
        globo.classList.toggle('nv-du-globo-izq', x < VB.w * 0.2);
        linea.setAttribute('aria-valuenow', String(Math.round(cabeza * 4)));
        linea.setAttribute('aria-valuetext', t.largo);
      }
      function pintarA() {
        dibujo.innerHTML = svgLinea(d, inicio, span);
        const fMax = fecha(inicio + d.max), fMin = fecha(inicio + d.min);
        const b = $('.nv-du-lectura b'), s = $('.nv-du-lectura span');
        if (d.rango) {
          if (cualDia(fMin) === cualDia(fMax)) {
            b.textContent = `Entre las ${hora(fMin)} y las ${hora(fMax)}`;
            s.textContent = `${cualDia(fMax)}, según el volumen`;
          } else {
            b.textContent = `Entre las ${hora(fMin)} ${cualDia(fMin)} y las ${hora(fMax)} ${cualDia(fMax)}`;
            s.textContent = 'según el volumen';
          }
        } else {
          b.textContent = `${d.aprox ? 'Hasta eso de las' : 'Hasta las'} ${hora(fMax)}`;
          s.textContent = cualDia(fMax);
        }
        horaIni.textContent = 'Arranca ' + hora(fecha(inicio));
        rango.value = String(Math.round(inicio * 4));
        rango.setAttribute('aria-valuetext', 'A las ' + hora(fecha(inicio)));
        ponerCabeza(Math.min(cabeza, span));
      }
      function animar() {
        if (reducir() || yaAnimo) { ponerCabeza(d.max); return; }
        yaAnimo = true;
        const t0 = performance.now(), dur = 2200;
        cancelAnimationFrame(animando);
        const paso = (t) => {
          if (!caja.isConnected) return;
          const u = Math.min(1, (t - t0) / dur);
          ponerCabeza(d.max * (1 - Math.pow(1 - u, 3)));
          if (u < 1) animando = requestAnimationFrame(paso);
        };
        animando = requestAnimationFrame(paso);
        const svg = dibujo.querySelector('svg');
        if (svg) svg.classList.add('nv-du-dibuja');
      }

      // Inicio: chips y control fino
      caja.querySelector('.nv-du-chips').addEventListener('click', (e) => {
        const b = e.target.closest('.nv-du-chip');
        if (!b) return;
        inicio = b.dataset.ini === 'ahora' ? ahora() : Number(b.dataset.ini);
        caja.querySelectorAll('.nv-du-chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
        cabeza = d.max;
        pintarA();
      });
      rango.addEventListener('input', () => {
        inicio = redondear(Number(rango.value) / 4);
        const ah = ahora();
        caja.querySelectorAll('.nv-du-chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.ini === 'ahora' ? inicio === ah : Number(c.dataset.ini) === inicio)));
        cancelAnimationFrame(animando);
        pintarA();
      });

      // Arrastrar por la línea (dedo, mouse o teclado)
      let arrastrando = false;
      const horaEn = (e) => { const r = linea.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * VB.w; return ((x - VB.x0) / (VB.x1 - VB.x0)) * span; };
      linea.addEventListener('pointerdown', (e) => {
        arrastrando = true; cancelAnimationFrame(animando); yaAnimo = true;
        try { linea.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
        ponerCabeza(horaEn(e)); linea.classList.add('nv-du-tocando');
      });
      linea.addEventListener('pointermove', (e) => { if (arrastrando) ponerCabeza(horaEn(e)); });
      const soltar = () => { arrastrando = false; linea.classList.remove('nv-du-tocando'); };
      linea.addEventListener('pointerup', soltar);
      linea.addEventListener('pointercancel', soltar);
      linea.addEventListener('keydown', (e) => {
        const mov = { ArrowRight: 0.25, ArrowUp: 0.25, ArrowLeft: -0.25, ArrowDown: -0.25, PageUp: 1, PageDown: -1 }[e.key];
        if (mov != null) { e.preventDefault(); cancelAnimationFrame(animando); yaAnimo = true; ponerCabeza(cabeza + mov); return; }
        if (e.key === 'Home') { e.preventDefault(); ponerCabeza(0); }
        if (e.key === 'End') { e.preventDefault(); ponerCabeza(d.max); }
      });

      // Por día
      const hpdIn = $('.nv-du-rango-hpd'), hpdN = $('.nv-du-hpd-n'), semana = $('.nv-du-semana');
      function pintarB() {
        const h = Number(hpdIn.value);
        hpdN.textContent = h + ' h por día';
        hpdIn.setAttribute('aria-valuetext', h + ' horas por día');
        const diasMax = d.max / h, diasMin = d.min / h;
        const b = $('.nv-du-lectura-b b'), s = $('.nv-du-lectura-b span');
        const dias = (n) => { const e = Math.floor(n + 1e-9); return e === 1 ? '1 día' : e + ' días'; };
        if (diasMax < 1) {
          b.textContent = 'No te llega a un día';
          s.textContent = `Con ${h} h por día, se queda sin batería a las ${num(d.max)} h de uso: cargalo en el medio.`;
        } else if (d.rango && Math.floor(diasMin) !== Math.floor(diasMax)) {
          b.textContent = Math.floor(diasMin) < 1 ? `Te dura entre menos de 1 día y ${dias(diasMax)}` : `Te dura entre ${Math.floor(diasMin)} y ${dias(diasMax)}`;
          s.textContent = 'según el volumen. Después, a cargarlo.';
        } else {
          const resto = Math.round((d.max - Math.floor(diasMax) * h) * 10) / 10;
          b.textContent = `Te dura ${dias(diasMax)}`;
          s.textContent = resto > 0 ? `y te sobran ${num(resto)} h para el día siguiente.` : 'justo: después, a cargarlo.';
        }
        // Los próximos días (hasta 14)
        const total = Math.min(14, Math.max(7, Math.ceil(diasMax) + 1));
        const celdas = [];
        const hoy = hoy0();
        for (let i = 0; i < total; i++) {
          const f = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
          const usadoAntes = i * h, usadoDespues = (i + 1) * h;
          const nivel = Math.max(0, 1 - usadoDespues / d.max);
          const clase = usadoAntes >= d.max ? 'nv-du-d-sin' : usadoDespues >= d.max ? 'nv-du-d-fin' : '';
          const finMin = d.rango && usadoAntes < d.min && usadoDespues >= d.min && !clase ? ' nv-du-d-finmin' : '';
          const nombre = i === 0 ? 'hoy' : CORTO[f.getDay()];
          const lectura = clase === 'nv-du-d-sin' ? 'sin batería' : clase === 'nv-du-d-fin' ? 'se termina la batería: cargalo' : `le queda cerca del ${Math.round(nivel * 100)} %`;
          celdas.push(`<li class="nv-du-d ${clase}${finMin}"><span class="nv-du-d-n">${nombre}</span><span class="nv-du-d-pila" aria-hidden="true"><i class="nv-du-n-${nivel > 0.5 ? 'a' : nivel > 0.2 ? 'm' : 'b'}" style="--n:${(clase ? 0 : nivel).toFixed(3)}"></i></span>${clase === 'nv-du-d-fin' ? '<span class="nv-du-d-rayo" aria-hidden="true">⚡</span>' : ''}<span class="visualmente-oculto">: ${lectura}</span></li>`);
        }
        semana.innerHTML = celdas.join('');
        semana.classList.toggle('nv-du-sigue', diasMax >= 14);
      }
      hpdIn.addEventListener('input', () => { guardar(CLAVE_HPD, hpdIn.value); pintarB(); });

      // Pestañas
      const tabs = [$('#nv-du-tab-a'), $('#nv-du-tab-b')], paneles = [$('#nv-du-pa'), $('#nv-du-pb')];
      function modo(i, enfocar) {
        tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; paneles[k].hidden = k !== i; });
        if (enfocar) tabs[i].focus();
        if (i === 1) pintarB();
      }
      tabs.forEach((t, i) => t.addEventListener('click', () => modo(i, false)));
      caja.querySelector('.nv-du-modos').addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(e.key) === -1) return;
        e.preventDefault();
        const i = tabs.indexOf(document.activeElement);
        modo(e.key === 'Home' ? 0 : e.key === 'End' ? 1 : i === 0 ? 1 : 0, true);
      });

      pintarA();
      pintarB();
      cabeza = 0; ponerCabeza(0);
      try {
        if (window.IntersectionObserver && !reducir()) {
          const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { io.disconnect(); animar(); } }, { threshold: 0.45 });
          io.observe(linea);
        } else ponerCabeza(d.max);
      } catch (e) { ponerCabeza(d.max); }
    }

    N.modulos['duracion'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Duración:', err); }
      },
      duracion
    };
  } catch (err) { console.warn('Duración:', err); }
})();
