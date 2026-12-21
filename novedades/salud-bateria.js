/* novedades/salud-bateria.js — 2026-12-21 — "Salud de la batería" en las fichas de seminuevos.
   Idea tomada de Back Market (backmarket.com: en los celulares reacondicionados explica la salud de la batería
   —mínimo 80 % de capacidad— como parte de lo que te asegura antes de comprar).
   Toma la "Condición de batería" real de la ficha (100 %, "Más del 90 %", "Entre 85 % y 100 %, según la unidad"),
   la muestra en una batería de 20 celdas con la línea del 80 %, calcula cuánto rinde aproximado y dice dónde verlo.
   Los datos de Apple (80 % a los 500 o 1000 ciclos completos) salen de support.apple.com (106348). */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    const CELDAS = 20;
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const num = (n, dec) => Number(n).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: dec || 0 });

    // "Entre 85 % y 100 %, según la unidad" → { min: 85, max: 100, unidad: true }
    function rango(txt) {
      const t = String(txt || '');
      const nums = (t.match(/\d{1,3}(?:[.,]\d+)?/g) || []).map((n) => parseFloat(n.replace(',', '.'))).filter((n) => n > 0 && n <= 100);
      if (!nums.length) return null;
      let r;
      if (/m[aá]s del?\b/i.test(t)) r = { min: nums[0], max: 100, mas: true };
      else if (nums.length >= 2) r = { min: Math.min(nums[0], nums[1]), max: Math.max(nums[0], nums[1]) };
      else r = { min: nums[0], max: nums[0] };
      r.unidad = r.min !== r.max || /unidad/i.test(t);
      return r;
    }

    function condicion(p) {
      const e = (p && p.especificaciones) || {};
      const k = Object.keys(e).find((x) => /condici[oó]n de (la )?bater/i.test(x));
      return k ? { texto: String(e[k]), r: rango(e[k]) } : null;
    }

    // iPhone 15 o posterior: 1000 ciclos; iPhone 14 o anterior: 500 (support.apple.com/106348)
    function iphone(p) {
      const e = p.especificaciones || {};
      if (!/apple/i.test(e.Marca || p.marca || '')) return 0;
      const m = String(e.Modelo || p.nombre).match(/iphone\s*(\d{1,2})\b/i);
      return m ? Number(m[1]) : 0;
    }

    const ICONO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="2.5" y="7" width="16.5" height="10" rx="2.4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M21.5 10.5v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M11.3 8.6 7.6 12.6h3l-.9 2.8 3.8-4h-3z" fill="currentColor"/></svg>';

    function cifra(r) {
      if (r.mas) return `<span class="nv-sb-signo">+</span>${num(r.min)}<span class="nv-sb-pc">%</span>`;
      if (r.min !== r.max) return `${num(r.min)}<span class="nv-sb-guion">–</span>${num(r.max)}<span class="nv-sb-pc">%</span>`;
      return `${num(r.min)}<span class="nv-sb-pc">%</span>`;
    }

    function celdas(r) {
      let out = '';
      for (let i = 0; i < CELDAS; i++) {
        const tope = (i + 1) * (100 / CELDAS);
        const clase = tope <= r.min + 1e-9 ? 'nv-sb-llena' : tope <= r.max + 1e-9 ? 'nv-sb-quizas' : '';
        out += `<i class="${clase}" style="--i:${i}"></i>`;
      }
      return out;
    }

    function html(p, c) {
      const r = c.r;
      const n = iphone(p);
      const ciclos = n >= 15 ? 1000 : n ? 500 : 0;
      const ruta = n >= 15 ? 'Configuración › Batería › Estado de la batería' : 'Configuración › Batería › Estado de la batería y carga';
      const lector = r.mas ? `más del ${num(r.min)} %` : r.min !== r.max ? `entre ${num(r.min)} y ${num(r.max)} %` : `${num(r.min)} %`;
      const wa = r.unidad ? S.whatsapp(`Hola ${S.config.tienda.nombre}! Me interesa el ${p.nombre}. ¿Qué condición de batería tiene la unidad? Si pueden, mándenme la captura de "Estado de la batería".`) : null;
      return `
        <div class="nv-sb-cab">
          <span class="nv-sb-ico">${ICONO}</span>
          <div>
            <h2 id="nv-sb-t">Salud de la batería</h2>
            <p>Cuánta carga guarda hoy, comparada con cuando era nueva.</p>
          </div>
        </div>
        <div class="nv-sb-lectura">
          <p class="nv-sb-cifra" aria-hidden="true">${cifra(r)}</p>
          <p class="nv-sb-fuente">${r.unidad ? 'Varía según la unidad' : 'Dato de la ficha'}</p>
        </div>
        <p class="visualmente-oculto">Condición de batería: ${lector}${r.unidad ? ', según la unidad' : ''}.</p>
        <div class="nv-sb-bat" aria-hidden="true">
          <div class="nv-sb-celdas">${celdas(r)}<span class="nv-sb-80"></span></div>
          <span class="nv-sb-borne"></span>
        </div>
        <ul class="nv-sb-ref" aria-hidden="true">
          <li><i class="nv-sb-llena"></i>${r.min !== r.max ? `Seguro: ${num(r.min)} %` : 'Capacidad de hoy'}</li>
          ${r.min !== r.max ? `<li><i class="nv-sb-quizas"></i>Según la unidad: hasta ${num(r.max)} %</li>` : ''}
          <li><i class="nv-sb-linea"></i>80 %</li>
        </ul>
        ${ciclos ? `<p class="nv-sb-nota">Apple diseña la batería del ${U.esc((p.especificaciones || {}).Modelo || 'iPhone')} para conservar el 80 % de su capacidad a los ${num(ciclos)} ciclos completos de carga, en condiciones ideales.</p>` : ''}
        <div class="nv-sb-rinde">
          <label for="nv-sb-h">Si con batería nueva te dura <output class="nv-sb-horas" for="nv-sb-h"></output> de uso</label>
          <input id="nv-sb-h" type="range" min="4" max="20" step="1" value="10" aria-describedby="nv-sb-res">
          <p class="nv-sb-res" id="nv-sb-res" aria-live="polite"></p>
          <p class="nv-sb-aclara">Es aproximado: también influyen el brillo, la señal y las apps que uses.</p>
        </div>
        ${n ? `<p class="nv-sb-donde"><strong>Cuando lo tengas, miralo en:</strong> ${U.esc(ruta)} (o Ajustes, según el idioma del iPhone).</p>` : ''}
        ${wa ? `<a class="nv-sb-wa" href="${U.esc(wa)}" target="_blank" rel="noopener">Preguntá el % de la unidad</a>` : ''}`;
    }

    function horas(h) {
      const hh = Math.floor(h + 1e-9);
      const mm = Math.round((h - hh) * 60 / 5) * 5;
      if (mm === 60) return `${hh + 1} h`;
      return mm ? `${hh} h ${mm} min` : `${hh} h`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      const c = condicion(p);
      const info = vista.querySelector('.ficha-info');
      if (!c || !c.r || !info || info.querySelector('.nv-sb')) return;

      const caja = document.createElement('section');
      caja.className = 'nv-sb';
      caja.setAttribute('aria-labelledby', 'nv-sb-t');
      caja.innerHTML = html(p, c);
      const ref = info.querySelector('.formas-entrega');
      ref ? info.insertBefore(caja, ref) : info.appendChild(caja);

      // Cuánto rinde: horas con batería nueva × condición
      const r = c.r;
      const rango = caja.querySelector('#nv-sb-h');
      const out = caja.querySelector('.nv-sb-horas');
      const res = caja.querySelector('.nv-sb-res');
      const calcular = () => {
        const h = Number(rango.value) || 10;
        out.textContent = `${h} h`;
        rango.setAttribute('aria-valuetext', `${h} horas`);
        const a = horas((h * r.min) / 100), b = horas((h * r.max) / 100);
        res.innerHTML = r.min === r.max
          ? `Con esta batería: <strong>≈ ${a}</strong>`
          : `Con esta batería: <strong>≈ ${r.mas ? 'más de ' + a : a + ' a ' + b}</strong>`;
      };
      rango.addEventListener('input', calcular);
      calcular();

      // Se enciende al llegar: las celdas se llenan de a una
      const encender = () => caja.classList.add('nv-sb-on');
      if (reducir() || typeof IntersectionObserver !== 'function') { caja.classList.add('nv-sb-quieta'); encender(); return; }
      const io = new IntersectionObserver((ents) => {
        if (ents.some((e) => e.isIntersecting)) { encender(); io.disconnect(); }
      }, { threshold: 0.35 });
      io.observe(caja.querySelector('.nv-sb-bat'));
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['salud-bateria'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Salud de la batería:', err); }
      }
    };
  } catch (err) { console.warn('Salud de la batería:', err); }
})();
