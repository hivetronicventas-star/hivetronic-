/* novedades/cuanto-entra.js — 2026-12-18 — "¿Cuánto te entra?" en fichas de pendrives, micro SD y discos.
   Idea tomada de Sharge (Sharge Disk: un disco de tapa transparente pensado para grabar el video del celular
   directo ahí, donde se ve cómo los minutos de video se comen el espacio). Acá la capacidad REAL de la ficha
   se vuelve una cápsula transparente que se llena con fotos, canciones y minutos de video, con valores de
   referencia aclarados en la nota. */
(function () {
  'use strict';
  try {
    // Pesos de referencia (MB decimales)
    const TIPOS = [
      { k: 'fotos', nombre: 'Fotos del celular', mb: 4, uno: 'foto', varios: 'fotos', color: '#8B6BFF' },
      { k: 'musica', nombre: 'Canciones', mb: 8, uno: 'canción', varios: 'canciones', color: '#FFD400' },
      { k: 'fhd', nombre: 'Video Full HD', mb: 130, min: true, color: '#FF4D6A' },
      { k: 'uhd', nombre: 'Video 4K', mb: 350, min: true, color: '#2BD9C0' }
    ];
    const INICIO = { fotos: 0.2, musica: 0.08, fhd: 0.1, uhd: 0 };

    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const num = (n, d) => Number(n).toLocaleString('es-AR', { maximumFractionDigits: d || 0 });
    const abajo2 = (n) => { if (n < 100) return Math.floor(n); const p = Math.pow(10, Math.floor(Math.log10(n)) - 1); return Math.floor(n / p) * p; };
    const paso = (max) => { const raw = max / 120; if (raw <= 1) return 1; const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; };
    const minutos = (m) => { m = Math.floor(m); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return h >= 10 || !r ? h + ' h' : `${h} h ${r} min`; };
    const cuanto = (t, v) => (t.min ? minutos(v) : `${num(v)} ${v === 1 ? t.uno : t.varios}`);
    const espacio = (mb) => (mb >= 1e6 ? num(mb / 1e6, 2) + ' TB' : mb >= 1e4 ? num(Math.floor(mb / 1000)) + ' GB' : num(mb / 1000, 1) + ' GB');

    // Capacidad real de la ficha, en GB decimales ("128 GB", "1 TB")
    function capacidad(p) {
      if (!p || p.categoria !== 'almacenamiento') return 0;
      const s = p.especificaciones || {};
      const k = Object.keys(s).find((x) => /^capacidad$/i.test(x));
      const m = k && String(s[k]).replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(GB|TB)\b/i);
      if (!m) return 0;
      const gb = Number(m[1]) * (/tb/i.test(m[2]) ? 1000 : 1);
      return gb >= 1 && gb <= 20000 ? gb : 0;
    }

    const ICO = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false"><rect x="3" y="7" width="15" height="10" rx="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M18 9.5h3v5h-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 10.5v3M9 10.5v3M12 10.5v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

    function montar(vista, id) {
      const p = window.Store && window.Store.producto(id);
      const gb = capacidad(p);
      const info = vista.querySelector('.ficha-info');
      if (!gb || !info || info.querySelector('.nv-ce')) return;
      const total = gb * 1000; // MB
      const capTxt = gb >= 1000 ? num(gb / 1000, 1) + ' TB' : num(gb) + ' GB';
      const bin = (gb * 1e9) / Math.pow(2, 30);
      const binTxt = bin >= 1000 ? num(bin / 1024, 2) + ' TB' : num(bin, 1) + ' GB';

      const filas = TIPOS.map((t) => {
        const max = Math.floor(total / t.mb);
        t.max = max; t.paso = paso(max);
        const lleno = t.min ? minutos(abajo2(max)) : 'unas ' + num(abajo2(max));
        return `<div class="nv-ce-fila" style="--c:${t.color}">
            <label for="nv-ce-${t.k}"><i aria-hidden="true"></i>${t.nombre}<small>Lleno: ${lleno}</small></label>
            <output for="nv-ce-${t.k}" id="nv-ce-o-${t.k}"></output>
            <input type="range" id="nv-ce-${t.k}" min="0" max="${max - (max % t.paso)}" step="${t.paso}" value="0">
          </div>`;
      }).join('');

      const caja = document.createElement('section');
      caja.className = 'nv-ce';
      caja.setAttribute('aria-labelledby', 'nv-ce-t');
      caja.innerHTML = `
        <div class="nv-ce-cab">
          <span class="nv-ce-ico">${ICO}</span>
          <div><h2 id="nv-ce-t">¿Cuánto te entra?</h2><p>Mové las barras y mirá cómo se llena ${/micro/i.test(p.subcategoria) ? 'esta memoria' : /disco/i.test(p.subcategoria) ? 'este disco' : 'este pendrive'} de ${capTxt}.</p></div>
        </div>
        <div class="nv-ce-disco" aria-hidden="true">
          <div class="nv-ce-cuerpo"><div class="nv-ce-relleno">${TIPOS.map((t) => `<i data-k="${t.k}" style="--c:${t.color}"></i>`).join('')}</div><span class="nv-ce-brillo"></span><b class="nv-ce-pct">0 %</b></div>
          <span class="nv-ce-ficha"></span>
        </div>
        <p class="nv-ce-lectura" role="status" aria-live="polite" aria-atomic="true"></p>
        <div class="nv-ce-filas">${filas}</div>
        <div class="nv-ce-acciones"><button type="button" class="nv-ce-vaciar">Vaciar</button><span class="nv-ce-aviso" aria-hidden="true">¡Lleno!</span></div>
        <p class="nv-ce-nota">Es aproximado: fotos de celular de unos 4 MB, canciones de 8 MB y video de celular a 30 cuadros por segundo (Full HD: unos 130 MB por minuto; 4K: unos 350 MB por minuto). Cada archivo puede pesar más o menos. En Windows esta capacidad aparece como unos ${binTxt}: cuenta en otra unidad, no falta espacio.</p>`;
      const ref = info.querySelector('.formas-entrega');
      ref ? info.insertBefore(caja, ref) : info.appendChild(caja);

      const $ = (s) => caja.querySelector(s);
      const rangos = {}, salidas = {}, segs = {};
      TIPOS.forEach((t) => { rangos[t.k] = $('#nv-ce-' + t.k); salidas[t.k] = $('#nv-ce-o-' + t.k); segs[t.k] = $(`.nv-ce-relleno i[data-k="${t.k}"]`); });
      const pct = $('.nv-ce-pct'), lectura = $('.nv-ce-lectura'), disco = $('.nv-ce-disco');
      const fotos = TIPOS[0];
      let espera = 0, aviso = 0;

      const usado = (salvo) => TIPOS.reduce((a, t) => a + (t.k === salvo ? 0 : Number(rangos[t.k].value) * t.mb), 0);

      function pintar(anunciar) {
        const u = usado(null);
        const libre = Math.max(0, total - u);
        const porc = Math.min(100, (u / total) * 100);
        TIPOS.forEach((t) => {
          const v = Number(rangos[t.k].value);
          segs[t.k].style.width = ((v * t.mb) / total * 100).toFixed(3) + '%';
          salidas[t.k].textContent = cuanto(t, v);
          rangos[t.k].setAttribute('aria-valuetext', cuanto(t, v));
          rangos[t.k].style.setProperty('--p', ((v / Number(rangos[t.k].max || 1)) * 100).toFixed(2) + '%');
        });
        const pr = libre < fotos.mb ? '100' : porc > 0 && porc < 1 ? '<1' : num(Math.min(99, Math.floor(porc)));
        pct.textContent = pr + ' %';
        disco.classList.toggle('nv-ce-alto', porc >= 85);
        const texto = libre < fotos.mb
          ? `Usás el 100 %: no entra nada más.`
          : `Usás el ${pr} %. Quedan libres ${espacio(libre)}: unas ${num(abajo2(Math.floor(libre / fotos.mb)))} fotos más.`;
        clearTimeout(espera);
        if (anunciar) espera = setTimeout(() => (lectura.textContent = texto), 350);
        else lectura.textContent = texto;
      }

      TIPOS.forEach((t) => {
        const r = rangos[t.k];
        r.addEventListener('input', () => {
          const tope = Math.floor((total - usado(t.k)) / t.mb);
          if (Number(r.value) > tope) {
            r.value = String(Math.max(0, tope - (tope % t.paso)));
            clearTimeout(aviso);
            caja.classList.add('nv-ce-lleno');
            aviso = setTimeout(() => caja.classList.remove('nv-ce-lleno'), 900);
          }
          pintar(true);
        });
      });
      $('.nv-ce-vaciar').addEventListener('click', () => { TIPOS.forEach((t) => (rangos[t.k].value = '0')); pintar(true); });

      // Arranca con un ejemplo: un poco de fotos, música y video
      TIPOS.forEach((t) => { const v = t.max * INICIO[t.k]; rangos[t.k].value = String(v - (v % t.paso)); });
      if (!reducir()) {
        caja.classList.add('nv-ce-entra');
        setTimeout(() => caja.classList.remove('nv-ce-entra'), 50);
      }
      pintar(false);
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['cuanto-entra'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Cuánto te entra:', err); }
      }
    };
  } catch (err) { console.warn('Cuánto te entra:', err); }
})();
