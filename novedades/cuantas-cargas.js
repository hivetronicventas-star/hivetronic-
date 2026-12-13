/* novedades/cuantas-cargas.js — 2026-12-13 — "¿Cuántas cargas te da?" en las fichas de power banks.
   Idea tomada de Anker (sus páginas de power banks explican cuántas veces cargan un celular).
   Elegís la batería de tu celular (4.000, 5.000, 6.000 mAh u otra) y calcula, aproximado:
   mAh del power bank × 0,65 ÷ mAh del celular. Solo usa la capacidad real que figura en la ficha. */
(function () {
  'use strict';
  try {
    const FACTOR = 0.65;
    const OPCIONES = [4000, 5000, 6000];
    const POR_DEFECTO = 5000;
    const MIN = 1000, MAX = 20000;
    const CLAVE = 'nv-bateria-celu';
    const MAX_PILAS = 12;

    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const num = (n, dec) => Number(n).toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: dec || 0 });
    const leer = () => { try { return Number(localStorage.getItem(CLAVE)) || 0; } catch (e) { return 0; } };
    const guardar = (v) => { try { localStorage.setItem(CLAVE, String(v)); } catch (e) { /* sin almacenamiento, igual anda */ } };
    let animacion = 0;

    // Capacidad real de la ficha ("20.000 mAh"), solo en power banks
    function capacidad(p) {
      if (!p || p.subcategoria !== 'powerbank') return 0;
      const specs = p.especificaciones || {};
      for (const k of Object.keys(specs)) {
        if (!/bater|capacidad/i.test(k)) continue;
        const m = String(specs[k]).match(/(\d{1,3}(?:[.\s]\d{3})+|\d{4,6})\s*mAh/i);
        if (m) {
          const n = Number(m[1].replace(/[.\s]/g, ''));
          if (n >= 1000 && n <= 100000) return n;
        }
      }
      return 0;
    }

    const RAYO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M13.5 2 5 13.5h6L9.8 22 19 10h-6.2z" fill="currentColor"/></svg>';

    function html(mah) {
      const ops = OPCIONES.map((v) => `<label class="nv-cg-op"><input type="radio" name="nv-cg-bat" value="${v}"><span>${num(v)}<small>mAh</small></span></label>`).join('');
      return `
        <div class="nv-cg-cab">
          <span class="nv-cg-ico">${RAYO}</span>
          <div>
            <h2 id="nv-cg-t">¿Cuántas cargas te da?</h2>
            <p>Elegí cuánta batería tiene tu celular.</p>
          </div>
        </div>
        <fieldset class="nv-cg-opciones">
          <legend class="visualmente-oculto">Batería de tu celular</legend>
          ${ops}
          <label class="nv-cg-op"><input type="radio" name="nv-cg-bat" value="otra"><span>Otra</span></label>
        </fieldset>
        <div class="nv-cg-otra" hidden>
          <label for="nv-cg-mah">Batería de tu celular</label>
          <div class="nv-cg-campo">
            <input id="nv-cg-mah" type="text" inputmode="numeric" autocomplete="off" maxlength="6" placeholder="Ej.: 4500" aria-describedby="nv-cg-ayuda">
            <span aria-hidden="true">mAh</span>
          </div>
          <p class="nv-cg-ayuda" id="nv-cg-ayuda">Suele figurar en la caja o en la ficha técnica de tu modelo.</p>
        </div>
        <div class="nv-cg-res">
          <p class="nv-cg-cifra" aria-hidden="true"><span class="nv-cg-aprox">≈</span><strong>–</strong><span class="nv-cg-unidad"></span></p>
          <div class="nv-cg-pilas" aria-hidden="true"></div>
          <p class="nv-cg-cuenta" aria-hidden="true"></p>
          <p class="visualmente-oculto nv-cg-lector" aria-live="polite" aria-atomic="true"></p>
        </div>
        <p class="nv-cg-nota">Es aproximado: al cargar se pierde parte de la energía (calor y conversión), y el resultado cambia según el celular, el cable y el uso. Capacidad del power bank: ${num(mah)} mAh, según la ficha.</p>`;
    }

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id);
      const mah = capacidad(p);
      const info = vista.querySelector('.ficha-info');
      if (!mah || !info || info.querySelector('.nv-cg')) return;

      const caja = document.createElement('section');
      caja.className = 'nv-cg';
      caja.setAttribute('aria-labelledby', 'nv-cg-t');
      caja.innerHTML = html(mah);
      // Va arriba de "Cómo te llega" (y arriba del aviso del avión, si ya está)
      const ref = info.querySelector('.nv-av') || info.querySelector('.formas-entrega');
      ref ? info.insertBefore(caja, ref) : info.appendChild(caja);

      const radios = [...caja.querySelectorAll('input[name="nv-cg-bat"]')];
      const otra = caja.querySelector('.nv-cg-otra');
      const campo = caja.querySelector('#nv-cg-mah');
      const ayuda = caja.querySelector('.nv-cg-ayuda');
      const cifra = caja.querySelector('.nv-cg-cifra strong');
      const unidad = caja.querySelector('.nv-cg-unidad');
      const pilas = caja.querySelector('.nv-cg-pilas');
      const cuenta = caja.querySelector('.nv-cg-cuenta');
      const lector = caja.querySelector('.nv-cg-lector');
      const res = caja.querySelector('.nv-cg-res');
      const AYUDA = ayuda.textContent;

      function mostrar(bat, animar) {
        cancelAnimationFrame(animacion);
        if (!bat) {
          res.classList.add('nv-cg-vacio');
          cifra.textContent = '–';
          unidad.textContent = 'escribí la batería';
          pilas.innerHTML = '';
          cuenta.textContent = '';
          lector.textContent = '';
          return;
        }
        res.classList.remove('nv-cg-vacio');
        const cargas = (mah * FACTOR) / bat;
        const redondo = Math.round(cargas * 10) / 10;
        const texto = num(redondo, 1);
        unidad.textContent = redondo < 1 ? 'de una carga completa' : redondo === 1 ? 'carga completa' : 'cargas completas';
        cuenta.textContent = `${num(mah)} mAh × 0,65 ÷ ${num(bat)} mAh`;
        lector.textContent = `Con un celular de ${num(bat)} mAh, este power bank da aproximadamente ${texto} ${unidad.textContent}.`;

        const total = Math.min(MAX_PILAS, Math.max(1, Math.ceil(cargas - 1e-9)));
        let pilasHtml = '';
        for (let i = 0; i < total; i++) {
          const nivel = Math.max(0.06, Math.min(1, cargas - i));
          pilasHtml += `<span class="nv-cg-pila${nivel < 1 ? ' nv-cg-parcial' : ''}" style="--n:${nivel.toFixed(3)};--i:${i}"><i></i></span>`;
        }
        if (cargas > MAX_PILAS) pilasHtml += '<span class="nv-cg-mas">+</span>';
        pilas.innerHTML = pilasHtml;
        pilas.classList.toggle('nv-cg-anima', !!animar && !reducir());

        if (!animar || reducir()) { cifra.textContent = texto; return; }
        const t0 = performance.now(), dur = 520;
        const paso = (t) => {
          const k = Math.min(1, (t - t0) / dur);
          const e = 1 - Math.pow(1 - k, 3);
          cifra.textContent = k < 1 ? num(Math.round(redondo * e * 10) / 10, 1) : texto;
          if (k < 1) animacion = requestAnimationFrame(paso);
        };
        animacion = requestAnimationFrame(paso);
      }

      function valorOtra() {
        const n = Number(String(campo.value).replace(/\D/g, ''));
        return n >= MIN && n <= MAX ? n : 0;
      }

      function elegir(valor, animar, enfocar) {
        const esOtra = valor === 'otra';
        otra.hidden = !esOtra;
        if (esOtra) {
          const n = valorOtra();
          if (n) guardar(n);
          mostrar(n, animar);
          if (enfocar) campo.focus();
        } else {
          guardar(Number(valor));
          mostrar(Number(valor), animar);
        }
      }

      // Al tocar "Otra" se enfoca el campo; con las flechas del teclado, el foco queda en las opciones
      let tocado = false;
      caja.querySelector('.nv-cg-opciones').addEventListener('pointerdown', () => { tocado = true; });
      radios.forEach((r) => r.addEventListener('change', () => {
        if (r.checked) elegir(r.value, true, tocado);
        tocado = false;
      }));

      let espera = 0;
      campo.addEventListener('input', () => {
        clearTimeout(espera);
        espera = setTimeout(() => {
          const limpio = String(campo.value).replace(/\D/g, '');
          const n = valorOtra();
          ayuda.textContent = limpio && !n ? `Escribí un número entre ${num(MIN)} y ${num(MAX)} mAh.` : AYUDA;
          ayuda.classList.toggle('nv-cg-error', !!(limpio && !n));
          campo.setAttribute('aria-invalid', limpio && !n ? 'true' : 'false');
          if (n) guardar(n);
          mostrar(n, false);
        }, 250);
      });

      // Arranca con lo que eligió la última vez (en este celular), o 5.000 mAh
      const previo = leer();
      if (previo >= MIN && previo <= MAX && OPCIONES.indexOf(previo) === -1) {
        radios[radios.length - 1].checked = true;
        campo.value = String(previo);
        elegir('otra', false, false);
      } else {
        const v = OPCIONES.indexOf(previo) !== -1 ? previo : POR_DEFECTO;
        radios.find((r) => r.value === String(v)).checked = true;
        elegir(String(v), false, false);
      }
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['cuantas-cargas'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Cuántas cargas:', err); }
      }
    };
  } catch (err) { console.warn('Cuántas cargas:', err); }
})();
