/* novedades/camara-luz.js — 2027-01-01 — "¿Cómo se te ve?" en las fichas de webcams y aros de luz.
   Idea tomada de Elgato (elgato.com, sus guías para videollamadas: cámara a la altura de los ojos, luz suave de
   frente y a la altura de la cara —nunca una ventana atrás—, ojos en el tercio de arriba con cabeza y hombros, y
   mirar la vista previa antes de la llamada). Con permiso, abre la cámara de adelante o la webcam en el navegador,
   sin grabar ni mandar nada: guías de encuadre, luz en la zona de la cara, contraluz, si la luz llega pareja, lo que
   está dando la cámara y "antes y después" para comparar con otra luz. No reconoce caras: mide la zona marcada. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store, U = window.U;
    if (!S) return;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const esAro = (p) => !!p && p.categoria === 'iluminacion-led' && (p.subcategoria === 'aros' || /aro de luz/i.test(p.nombre || ''));
    const esWebcam = (p) => !!p && (p.subcategoria === 'webcams' || /\bwebcam\b/i.test(p.nombre || ''));
    const plata = (n) => (U && U.plata ? U.plata(n) : '$' + Number(n).toLocaleString('es-AR'));
    const RES = { 480: '640 × 480', 720: '1280 × 720', 1080: '1920 × 1080', 1440: '2560 × 1440', 2160: '3840 × 2160' };
    const MARCA = {
      si: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
      ojo: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 6v7.5"/><path d="M12 18h.01"/></svg>',
      no: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6.5 6.5 11 11m0-11-11 11"/></svg>'
    };
    const CAM = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="6.5" width="13" height="11" rx="2.5"/><path d="m16 10.5 5-3v9l-5-3"/></svg>';

    // Geometría de las guías (en unidades del visor: ancho 100, alto H)
    function geo(H) {
      const r = Math.min(100, H) * 0.15, cx = 50, ojos = H / 3;
      const ry = r * 1.25, cy = ojos + r * 0.1, sy = cy + ry + r * 0.4;
      return { H, r, cx, ojos, ry, cy, sy, z: { x0: (cx - r * 1.3) / 100, x1: (cx + r * 1.3) / 100, y0: Math.max(0, cy - ry) / H, y1: Math.min(H, cy + ry * 1.05) / H } };
    }
    function guiasSVG(H) {
      const g = geo(H), r = g.r, cx = g.cx, sy = g.sy;
      const hombros = `M${cx - r * 3.4} ${H} C${cx - r * 3.3} ${sy + r * 0.5} ${cx - r * 2.2} ${sy} ${cx - r * 0.9} ${sy} L${cx + r * 0.9} ${sy} C${cx + r * 2.2} ${sy} ${cx + r * 3.3} ${sy + r * 0.5} ${cx + r * 3.4} ${H}`;
      const zx0 = g.z.x0 * 100, zx1 = g.z.x1 * 100, zy0 = g.z.y0 * H, zy1 = g.z.y1 * H, k = r * 0.45;
      const esq = `M${zx0} ${zy0 + k}V${zy0}H${zx0 + k}M${zx1 - k} ${zy0}H${zx1}V${zy0 + k}M${zx1} ${zy1 - k}V${zy1}H${zx1 - k}M${zx0 + k} ${zy1}H${zx0}V${zy1 - k}`;
      return `<svg class="nv-cl-guias" viewBox="0 0 100 ${H.toFixed(2)}" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path class="nv-cl-tercios" d="M33.33 0V${H}M66.67 0V${H}M0 ${H / 3}H100M0 ${(2 * H) / 3}H100"/>
        <path class="nv-cl-ojos" d="M0 ${g.ojos}H100"/>
        <ellipse class="nv-cl-sil" cx="${cx}" cy="${g.cy}" rx="${r}" ry="${g.ry}"/><path class="nv-cl-sil" d="${hombros}"/>
        <path class="nv-cl-esq" d="${esq}"/>
      </svg><span class="nv-cl-etq" style="top:${(100 / 3).toFixed(2)}%">Ojos acá</span>`;
    }

    const H0 = () => { try { return window.matchMedia('(min-width: 720px)').matches ? 56.25 : 133.33; } catch (e) { return 133.33; } };
    function html(p) {
      const specs = p.especificaciones || {};
      const aro = esAro(p);
      const m = [p.nombre].concat(Object.keys(specs).map((k) => specs[k])).join(' ').match(/\b(480|720|1080|1440|2160)p\b/i);
      const res = m ? `${m[1]}p` : '';
      const modos = specs['Modos de luz'] ? String(specs['Modos de luz']) : '', mm = modos.match(/^(\d+)\s*(\(.*\))?$/);
      const delAro = aro && (modos || specs.Brillo)
        ? `<p class="nv-cl-dato">Este aro, según la ficha: ${[modos ? (mm ? mm[1] + ' modos de luz' + (mm[2] ? ' ' + mm[2] : '') : 'modos de luz: ' + modos) : '', specs.Brillo ? 'brillo ' + String(specs.Brillo).toLowerCase() : ''].filter(Boolean).map(esc).join(' y ')}. Para videollamadas, elegí un blanco y un brillo que dejen el medidor en «Bien».</p>` : '';
      const aros = aro ? [] : S.productos.filter((q) => esAro(q) && q.id !== p.id && S.disponible(q) && q.precio > 0).slice(0, 2);
      return `
        <header class="nv-cl-cab">
          <p class="nv-cl-chip">${CAM}Probalo</p>
          <h2 id="nv-cl-t">¿Cómo se te ve?</h2>
          <p>${aro
            ? 'Abrí la cámara de adelante y fijate cuánta luz te llega a la cara hoy. Guardá la medición y, con el aro prendido, compará el antes y el después.'
            : 'Abrí la cámara de la compu o la de adelante del celu y fijate cómo te ve: cuánta luz te llega a la cara, si hay contraluz y cómo quedás en el cuadro.'} La imagen no sale de tu equipo.</p>
          ${delAro}
        </header>
        <div class="nv-cl-visor" data-on="no">
          <video class="nv-cl-video" playsinline muted autoplay aria-hidden="true"></video>
          <div class="nv-cl-capa">${guiasSVG(H0())}</div>
          <p class="nv-cl-hud" aria-hidden="true"><span class="nv-cl-rec">En vivo</span><span class="nv-cl-res"></span></p>
          <div class="nv-cl-tapa">
            <button type="button" class="nv-cl-on">${CAM}<span>Abrir la cámara</span></button>
            <small>Te va a pedir permiso. No se graba nada.</small>
          </div>
        </div>
        <div class="nv-cl-ctrl">
          <button type="button" class="nv-cl-off" hidden>Apagar la cámara</button>
          <button type="button" class="nv-cl-gu" aria-pressed="true">Guías</button>
          <label class="nv-cl-ent" hidden><span>Cámara</span><select></select></label>
        </div>
        <p class="nv-cl-linea" role="status"></p>
        <div class="nv-cl-med" data-e="">
          <p class="nv-cl-ver"><i aria-hidden="true"></i><span><b>Abrí la cámara para medir</b><small>Poné la cara dentro de las esquinas amarillas.</small></span></p>
          <div class="nv-cl-fila" data-k="cara"><span class="nv-cl-nom">Luz en la cara</span><span class="nv-cl-val">—</span>
            <span class="nv-cl-esc" aria-hidden="true"><i class="nv-cl-aguja"></i><i class="nv-cl-antes"></i></span><small class="nv-cl-zonas" aria-hidden="true"><span>Falta</span><span></span><span>Bien</span><span>Mucha</span></small></div>
          <div class="nv-cl-fila" data-k="fondo"><span class="nv-cl-nom">Contraluz</span><span class="nv-cl-val">—</span></div>
          <div class="nv-cl-fila" data-k="lado"><span class="nv-cl-nom">Luz pareja</span><span class="nv-cl-val">—</span></div>
          <div class="nv-cl-fila" data-k="cam"><span class="nv-cl-nom">La cámara da</span><span class="nv-cl-val">—</span>${res ? `<small class="nv-cl-sub">Esta webcam, según la ficha: ${res}${RES[m[1]] ? ' (' + RES[m[1]] + ')' : ''}. Elegila en «Cámara» cuando la conectes.</small>` : ''}</div>
          <div class="nv-cl-ab"><button type="button" class="nv-cl-guardar" disabled>Guardar esta luz</button><span class="nv-cl-abtxt">Guardala y cambiá la luz (prendé una lámpara, el aro o correte de lugar) para ver el antes y el después.</span></div>
        </div>
        <div class="nv-cl-tips">
          <h3>Para verte mejor en una videollamada</h3>
          <ul>
            <li><b>La cámara, a la altura de los ojos.</b> Si queda abajo, mirás a todos desde arriba: subila con libros o un soporte.</li>
            <li><b>La luz, de frente</b> y a la altura de la cara: una ventana adelante o una luz suave. Con una ventana atrás, quedás a oscuras.</li>
            <li><b>Ojos en la línea de arriba</b>, que se vean la cabeza y los hombros, con un poco de aire arriba de la cabeza.</li>
            <li><b>Un fondo ordenado</b>, sin nada que parezca salirte de la cabeza. Mirá la vista previa antes de la llamada.</li>
          </ul>
        </div>
        ${aros.length ? `<div class="nv-cl-aros"><h3>Para sumar luz de frente</h3><ul>${aros.map((q) => `<li><a class="nv-cl-aro" href="#/p/${esc(q.id)}"><span class="nv-cl-foto">${window.Art ? window.Art.producto(q).replace(/alt="[^"]*"/, 'alt=""') : ''}</span><span class="nv-cl-aron">${esc(q.nombre)}</span><b>${plata(q.precio)}</b></a>${S.aConsultar && S.aConsultar(q) ? '' : `<button type="button" class="nv-cl-mas" data-accion="agregar-rapido" data-id="${esc(q.id)}" aria-label="Agregar ${esc(q.nombre)} al carrito">Agregar</button>`}</li>`).join('')}</ul></div>` : ''}
        <p class="nv-cl-nota">Es una guía: mide el brillo dentro de las esquinas amarillas (no reconoce caras) y cada cámara ajusta la imagen a su manera. Nada se graba, se guarda ni se manda; la cámara se apaga sola al salir de la ficha o de la página.</p>
        <p class="visualmente-oculto nv-cl-vivo" aria-live="polite"></p>`;
    }

    // ---------- Estado ----------
    let st = null;
    const nuevo = (caja) => ({ caja, on: false, stream: null, timer: 0, cv: null, cx: null, g: geo(H0()), m: null, antes: null, ver: '', verT: 0, dicho: '', pedido: 0 });
    const linea = (t, err) => { const l = st && st.caja.querySelector('.nv-cl-linea'); if (l) { l.textContent = t; l.classList.toggle('nv-cl-err', !!err); } };
    const decir = (t) => { const v = st && st.caja.querySelector('.nv-cl-vivo'); if (v && t !== st.dicho) { st.dicho = t; v.textContent = t; } };

    async function encender(devId) {
      const yo = st, md = navigator.mediaDevices;
      if (!window.isSecureContext || !md || !md.getUserMedia) { linea('Este navegador no deja usar la cámara acá. Probá con Chrome o Safari actualizados.', true); return; }
      const pedido = ++yo.pedido;
      linea('Esperando el permiso de la cámara…');
      let stream;
      try {
        stream = await md.getUserMedia({ audio: false, video: devId ? { deviceId: { exact: devId }, width: { ideal: 1920 }, height: { ideal: 1080 } } : { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } } });
      } catch (e) {
        if (st !== yo || pedido !== yo.pedido) return;
        const n = e && e.name;
        linea(n === 'NotAllowedError' || n === 'SecurityError'
          ? 'No hay permiso para la cámara. Permitila en el aviso del navegador (o tocando el candado, al lado de la dirección) y volvé a tocar «Abrir la cámara».'
          : n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No encontramos una cámara conectada.'
            : n === 'NotReadableError' ? 'La cámara la está usando otra app. Cerrala y probá de nuevo.' : 'No pudimos abrir la cámara. Probá de nuevo.', true);
        return;
      }
      if (st !== yo || pedido !== yo.pedido || !yo.caja.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; }
      cortar();
      yo.stream = stream;
      const c = yo.caja, v = c.querySelector('.nv-cl-video');
      v.srcObject = stream;
      try { await v.play(); } catch (e) { /* con autoplay y muted igual arranca */ }
      if (st !== yo || !yo.stream) return;
      yo.on = true;
      const listo = () => {
        if (st !== yo || !v.videoWidth) return;
        const ar = v.videoWidth / v.videoHeight;
        const visor = c.querySelector('.nv-cl-visor');
        visor.style.aspectRatio = v.videoWidth + ' / ' + v.videoHeight;
        visor.style.maxWidth = 'calc(72vh * ' + ar.toFixed(4) + ')';
        const H = 100 / ar;
        yo.g = geo(H);
        c.querySelector('.nv-cl-capa').innerHTML = guiasSVG(H);
        const w = 48, h = Math.max(12, Math.round(48 / ar));
        yo.cv = document.createElement('canvas'); yo.cv.width = w; yo.cv.height = h;
        yo.cx = yo.cv.getContext('2d', { willReadFrequently: true });
        camDa();
      };
      // también si gira el celu y la cámara cambia de tamaño
      v.onresize = listo;
      if (v.videoWidth) listo(); else v.onloadedmetadata = listo;
      c.querySelector('.nv-cl-visor').dataset.on = 'si';
      c.querySelector('.nv-cl-off').hidden = false;
      c.querySelector('.nv-cl-guardar').disabled = false;
      const tr = stream.getVideoTracks()[0];
      linea('Cámara abierta' + (tr && tr.label ? ': «' + tr.label + '»' : '') + '. Poné la cara dentro de las esquinas.');
      entradas(tr);
      yo.timer = setInterval(medir, 250);
    }

    function camDa() {
      const tr = st.stream && st.stream.getVideoTracks()[0];
      const s = tr && tr.getSettings ? tr.getSettings() : {};
      const v = st.caja.querySelector('.nv-cl-video');
      const w = s.width || v.videoWidth, h = s.height || v.videoHeight;
      const txt = w && h ? `${Math.max(w, h)} × ${Math.min(w, h)}${s.frameRate ? ' · ' + Math.round(s.frameRate) + ' cuadros por segundo' : ''}` : '—';
      st.caja.querySelector('.nv-cl-fila[data-k="cam"] .nv-cl-val').textContent = txt;
      st.caja.querySelector('.nv-cl-res').textContent = w && h ? `${Math.max(w, h)}×${Math.min(w, h)}` : '';
    }

    async function entradas(tr) {
      const yo = st;
      try {
        const lista = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
        if (st !== yo) return;
        const lab = yo.caja.querySelector('.nv-cl-ent');
        if (lista.length < 2) { lab.hidden = true; return; }
        const actual = tr && tr.getSettings ? tr.getSettings().deviceId : '';
        lab.querySelector('select').innerHTML = lista.map((d, i) => `<option value="${esc(d.deviceId)}"${d.deviceId === actual ? ' selected' : ''}>${esc(d.label || 'Cámara ' + (i + 1))}</option>`).join('');
        lab.hidden = false;
      } catch (e) { /* queda la de siempre */ }
    }

    function cortar() {
      if (!st) return;
      if (st.timer) clearInterval(st.timer); st.timer = 0;
      if (st.stream) st.stream.getTracks().forEach((t) => t.stop());
      st.stream = null;
      const v = st.caja.querySelector('.nv-cl-video');
      if (v) { try { v.pause(); } catch (e) { /* nada */ } v.srcObject = null; }
    }

    function apagar(msg) {
      if (!st) return;
      st.pedido++;
      const habia = st.on;
      cortar();
      st.on = false;
      const c = st.caja;
      const visor = c.querySelector('.nv-cl-visor');
      if (visor) visor.dataset.on = 'no';
      const off = c.querySelector('.nv-cl-off'); if (off) off.hidden = true;
      const g = c.querySelector('.nv-cl-guardar'); if (g) g.disabled = true;
      const r = c.querySelector('.nv-cl-res'); if (r) r.textContent = '';
      if (habia && msg) linea(msg);
    }

    // ---------- Medición (4 veces por segundo, sobre una copia de 48 px) ----------
    function medir() {
      const yo = st;
      if (!yo || !yo.on || !yo.cx || !yo.caja.isConnected) return;
      const v = yo.caja.querySelector('.nv-cl-video');
      if (!v || v.readyState < 2) return;
      const w = yo.cv.width, h = yo.cv.height;
      let d;
      try { yo.cx.drawImage(v, 0, 0, w, h); d = yo.cx.getImageData(0, 0, w, h).data; } catch (e) { return; }
      const z = yo.g.z;
      const X0 = Math.floor(z.x0 * w), X1 = Math.ceil(z.x1 * w), Y0 = Math.floor(z.y0 * h), Y1 = Math.ceil(z.y1 * h), XM = (X0 + X1) / 2;
      let sc = 0, nc = 0, sq = 0, sf = 0, nf = 0, siz = 0, niz = 0, sde = 0, nde = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const L = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if (x >= X0 && x < X1 && y >= Y0 && y < Y1) {
            sc += L; nc++; if (L > 245) sq++;
            // la imagen se ve en espejo: la mitad derecha del cuadro es la izquierda de la pantalla
            if (x < XM) { sde += L; nde++; } else { siz += L; niz++; }
          } else if ((y < h * 0.75 && (x < w * 0.2 || x >= w * 0.8)) || y < h * 0.1) { sf += L; nf++; }
        }
      }
      if (!nc) return;
      const ahora = { cara: sc / nc, quema: sq / nc, fondo: nf ? sf / nf : 0, iz: niz ? siz / niz : 0, de: nde ? sde / nde : 0 };
      const m = yo.m;
      yo.m = m ? Object.keys(ahora).reduce((o, k) => ((o[k] = m[k] + (ahora[k] - m[k]) * 0.35), o), {}) : ahora;
      pintar();
    }

    function leer(m) {
      const cara = Math.round((m.cara / 255) * 100);
      const contra = m.fondo - m.cara > 45 && m.fondo > 150;
      const lado = m.iz - m.de;
      if (contra) return { e: 'no', k: 'contra', t: 'Hay contraluz', x: 'La luz fuerte está detrás tuyo y la cámara te oscurece la cara. Ponete de frente a la ventana o sumá una luz adelante, a la altura de la cara.', cara, contra, lado };
      if (cara < 28) return { e: 'no', k: 'falta', t: 'Falta luz en tu cara', x: 'Sumá una luz suave de frente, a la altura de la cara. Con poca luz, la cámara sube el brillo y la imagen se llena de grano.', cara, contra, lado };
      if (m.quema > 0.2 || cara > 84) return { e: 'ojo', k: 'mucha', t: 'Demasiada luz', x: 'Se te quema la cara y se pierden los detalles: alejá la luz o bajale el brillo.', cara, contra, lado };
      if (cara < 40) return { e: 'ojo', k: 'justa', t: 'Te falta un poco de luz', x: 'Se te ve, pero oscuro. Acercá la luz o sumá otra de frente.', cara, contra, lado };
      if (Math.abs(lado) > 38) return { e: 'ojo', k: 'lado', t: 'La luz te da de un costado', x: 'Te queda media cara en sombra. Ponete de frente a la luz o sumá luz del otro lado.', cara, contra, lado };
      return { e: 'si', k: 'bien', t: 'Buena luz', x: 'Te llega luz pareja a la cara. Ahora fijate el encuadre: los ojos en la línea de arriba.', cara, contra, lado };
    }

    const difTxt = (a, b) => { const d = Math.round(b - a); return d === 0 ? 'igual' : (d > 0 ? '+' : '−') + Math.abs(d); };
    function pintar() {
      const c = st.caja, r = leer(st.m), a = st.antes;
      const med = c.querySelector('.nv-cl-med');
      const ver = c.querySelector('.nv-cl-ver');
      if (med.dataset.e !== r.e || ver.dataset.k !== r.k) {
        med.dataset.e = r.e; ver.dataset.k = r.k;
        ver.querySelector('i').innerHTML = MARCA[r.e];
        ver.querySelector('b').textContent = r.t;
        ver.querySelector('small').textContent = r.x + (r.e === 'no' && c.querySelector('.nv-cl-aros') ? ' Abajo tenés aros de luz de la tienda.' : '');
        st.ver = r.k; st.verT = Date.now();
      } else if (st.ver === r.k && Date.now() - st.verT > 1500) decir(r.t + '. ' + r.x); // solo lo que se mantiene
      const fila = (k) => c.querySelector(`.nv-cl-fila[data-k="${k}"]`);
      const zonaCara = r.cara < 28 ? 'Falta' : r.cara < 40 ? 'Justa' : r.cara <= 84 && st.m.quema <= 0.2 ? 'Bien' : 'Mucha';
      fila('cara').querySelector('.nv-cl-val').innerHTML = `<b>${r.cara}</b>/100 · ${zonaCara}${a ? ` <em>antes ${a.cara} (${difTxt(a.cara, r.cara)})</em>` : ''}`;
      fila('cara').querySelector('.nv-cl-aguja').style.left = Math.max(0, Math.min(100, r.cara)) + '%';
      const ant = fila('cara').querySelector('.nv-cl-antes');
      ant.hidden = !a; if (a) ant.style.left = Math.max(0, Math.min(100, a.cara)) + '%';
      const fondoTxt = r.contra ? 'Sí: la luz está atrás tuyo' : st.m.fondo - st.m.cara > 25 ? 'Un poco: el fondo brilla más que vos' : 'No';
      fila('fondo').querySelector('.nv-cl-val').innerHTML = esc(fondoTxt) + (a ? ` <em>antes: ${a.contra ? 'sí' : 'no'}</em>` : '');
      fila('fondo').dataset.e = r.contra ? 'no' : st.m.fondo - st.m.cara > 25 ? 'ojo' : 'si';
      const ladoTxt = Math.abs(r.lado) <= 20 ? 'Pareja' : `${Math.abs(r.lado) <= 38 ? 'Un poco más de luz' : 'Más luz'} a la ${r.lado > 0 ? 'izquierda' : 'derecha'} de la imagen`;
      fila('lado').querySelector('.nv-cl-val').innerHTML = esc(ladoTxt) + (a ? ` <em>antes: ${Math.abs(a.lado) <= 20 ? 'pareja' : 'de costado'}</em>` : '');
      fila('lado').dataset.e = Math.abs(r.lado) <= 20 ? 'si' : Math.abs(r.lado) <= 38 ? 'ojo' : 'no';
    }

    function guardar() {
      if (!st || !st.m) return;
      const r = leer(st.m);
      st.antes = { cara: r.cara, contra: r.contra, lado: r.lado };
      const c = st.caja;
      c.querySelector('.nv-cl-guardar').textContent = 'Guardar de nuevo';
      c.querySelector('.nv-cl-abtxt').textContent = `Guardada: ${r.cara}/100. Ahora cambiá la luz y mirá la diferencia en cada línea.`;
      decir(`Luz guardada: ${r.cara} sobre 100.`);
      pintar();
    }

    // ---------- Armado ----------
    function montar(vista, id) {
      const p = S.producto(id);
      if (!(esWebcam(p) || esAro(p)) || p.categoria === 'camaras' || vista.querySelector('.nv-cl')) return;
      const ref = vista.querySelector('.ficha-detalles') || vista.querySelector('.ficha');
      if (!ref) return;
      const caja = document.createElement('section');
      caja.className = 'nv-cl';
      caja.setAttribute('aria-labelledby', 'nv-cl-t');
      caja.innerHTML = html(p);
      ref.insertAdjacentElement('afterend', caja);
      if (st) apagar();
      st = nuevo(caja);
      caja.querySelector('.nv-cl-on').addEventListener('click', () => encender());
      caja.querySelector('.nv-cl-off').addEventListener('click', () => { apagar('Cámara apagada.'); caja.querySelector('.nv-cl-on').focus(); });
      caja.querySelector('.nv-cl-gu').addEventListener('click', (e) => {
        const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
        e.currentTarget.setAttribute('aria-pressed', String(on));
        caja.querySelector('.nv-cl-visor').classList.toggle('nv-cl-sin', !on);
      });
      caja.querySelector('.nv-cl-ent select').addEventListener('change', (e) => { cortar(); st.on = false; encender(e.target.value); });
      caja.querySelector('.nv-cl-guardar').addEventListener('click', guardar);
    }

    document.addEventListener('visibilitychange', () => { if (st && document.hidden) apagar('Apagamos la cámara porque saliste de la página.'); });
    window.addEventListener('pagehide', () => { if (st) apagar(); });

    N.modulos['camara-luz'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (st && (!st.caja.isConnected || partes[0] !== 'p')) apagar();
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Cámara y luz:', err); }
      }
    };
  } catch (err) { console.warn('Cámara y luz:', err); }
})();
