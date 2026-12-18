/* max.js — Nivel Max de Hivetronic:
   parlante 3D en la portada, Vitrina Black, productos que se mueven en 3D y el asistente "Tu parlante en 3 preguntas". */
(function () {
  'use strict';
  const { $, $$, esc, plata, bloquearScroll } = window.U;
  const S = window.Store;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VERSION = (window.TIENDA_SEED && window.TIENDA_SEED.version) || 'dev';

  const iconoHex = (clase) => `<svg class="${clase || ''}" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 1l17 9.75v19.5L20 40 3 30.25v-19.5z" fill="currentColor"/><path d="M22.5 8L13 22h6.5l-2 10L27 18h-6.5z" fill="#0B0910"/></svg>`;

  // ---------- Vitrina Black: productos ----------
  // Los productos con la etiqueta "black" (se puede cambiar desde el panel). Estos tienen foto recortada sin fondo.
  const RECORTES = new Set(['jbl-boombox-3', 'jbl-xtreme-5', 'jbl-xtreme-4', 'barra-de-sonido-jbl-cinema-sb180-2-1', 'alexa-echo-show-8', 'parlante-bluetooth-jbl-charge-6',
    'auriculares-gamer-razer-blackshark-v3', 'auriculares-bluetooth-jbl-780nc', 'torre-de-sonido-netmak-nonstop-con-microfonos', 'parlante-bluetooth-xiaomi-sound-party-50-w',
    'joystick-ps5-dualsense-colores-especiales', 'volante-pxn-v3-pro', 'lidimi-ld-s986ac']);
  function productosBlack() {
    const marcados = S.productos.filter((p) => (p.etiquetas || []).includes('black'));
    const base = marcados.length ? marcados : [...RECORTES].map((id) => S.producto(id)).filter(Boolean);
    return base.filter((p) => S.disponible(p)).sort((a, b) => (Number(b.precio) || 0) - (Number(a.precio) || 0));
  }
  const fotoBlack = (p) => (RECORTES.has(p.id) ? `uploads/black/${p.id}.webp` : p.imagen);
  const corto = (txt, n) => { const t = String(txt || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, t.lastIndexOf(' ', n)) + '…' : t; };

  // ---------- Portada: parlante 3D ----------
  function heroHTML() {
    return `<section class="hero-max" aria-labelledby="hero-max-titulo">
      <div class="hero-max-escena" id="hero-escena">
        <div class="hero-max-poster" aria-hidden="true">${iconoHex()}</div>
        <canvas id="hero-canvas" role="img" aria-label="Parlantes que vendemos, en movimiento: movelo con el dedo y tocalo para ver otro."></canvas>
        <p class="hero-max-pista" aria-hidden="true">Movelo con el dedo. Tocalo para ver otro parlante.</p>
        <a class="hero-chip" id="hero-chip" href="#/c/parlantes" hidden></a>
        <button type="button" class="hero-otro" data-accion="otro-parlante" aria-label="Ver otro parlante" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        ${lucesHTML()}
      </div>
      <div class="hero-max-texto">
        <h1 id="hero-max-titulo">Sonido que se siente.</h1>
        <p>Parlantes, auriculares y tecnología con retiro en Berazategui y envíos a todo el país.</p>
        <div class="hero-max-botones">
          <button type="button" class="boton hero-boton-asistente" data-accion="abrir-asistente">Encontrá tu parlante en 3 preguntas</button>
          <a class="boton hero-boton-sec" href="#/c/parlantes">Ver parlantes</a>
        </div>
        <a class="hero-max-black" href="#/black">${iconoHex('hex-oro')}<span>Entrá a la Vitrina Black</span></a>
        <a class="hero-max-lab" href="#/lab"><span class="hero-max-lab-ico" aria-hidden="true"></span><span>Probá el Laboratorio de sonido</span></a>
        ${botonMovimiento()}
      </div>
    </section>`;
  }

  const MODOS_LUZ = [
    { id: 'arcoiris', n: 'Arcoíris', c: 'conic-gradient(#ff2b4e, #ffd400, #2bff88, #00c8f5, #7b5cff, #ff2b4e)' },
    { id: 'ritmo', n: 'Al ritmo', c: 'linear-gradient(135deg, #ffd400 0 50%, #7b5cff 50%)' },
    { id: 'pulso', n: 'Pulso', c: 'radial-gradient(circle, #fff 0, #7b5cff 60%)' },
    { id: 'violeta', n: 'Violeta', c: '#7B5CFF' }, { id: 'cian', n: 'Cian', c: '#00C8F5' }, { id: 'rojo', n: 'Rojo', c: '#FF2B4E' },
    { id: 'amarillo', n: 'Amarillo', c: '#FFD400' }, { id: 'verde', n: 'Verde', c: '#2BFF88' }
  ];
  const luzGuardada = () => { try { return localStorage.getItem('hive-luz') || 'arcoiris'; } catch (e) { return 'arcoiris'; } };
  function lucesHTML() {
    const actual = luzGuardada();
    return `<div class="hero-luces" role="group" aria-label="Luz del parlante"><span aria-hidden="true">Luz</span>${MODOS_LUZ.map((m) => `<button type="button" class="hero-luz" data-luz="${m.id}" aria-pressed="${m.id === actual}" aria-label="Luz: ${m.n}" title="${m.n}" style="--c:${m.c}"></button>`).join('')}</div>`;
  }
  let hero = null;
  // Parlantes reales de la portada (fotos recortadas de la Vitrina Black); al tocarlo pasa al siguiente
  const PORTADA = ['jbl-boombox-3', 'jbl-xtreme-4', 'parlante-bluetooth-jbl-charge-6', 'lidimi-ld-s986ac'];
  function parlantesPortada() {
    return PORTADA.map((id) => S.producto(id)).filter((p) => p && S.disponible(p))
      .map((p) => ({ id: p.id, src: `uploads/black/${p.id}.webp`, nombre: p.nombre, precio: p.precio, giro: p.giro360 || null }));
  }
  function mostrarChip(p) {
    const chip = document.getElementById('hero-chip');
    if (!chip || !p) return;
    const precio = Number(p.precio) > 0 ? plata(p.precio) : 'Consultar';
    chip.classList.add('cambia');
    setTimeout(() => {
      chip.href = `#/p/${encodeURIComponent(p.id)}`;
      chip.setAttribute('aria-label', `${p.nombre}, ${precio}. Ver producto`);
      chip.innerHTML = `<span class="hero-chip-nombre">${esc(corto(p.nombre.replace(/^Parlante (Bluetooth )?/i, ''), 30))}</span><span class="hero-chip-precio">${esc(precio)}</span><span class="hero-chip-ver">Ver</span>`;
      chip.hidden = false; chip.classList.remove('cambia');
    }, 160);
  }
  function iniciarHero(main) {
    const canvas = main.querySelector('#hero-canvas');
    if (!canvas) return;
    const escena = canvas.parentElement;
    let gl = false;
    try { const c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { gl = false; }
    if (!gl) { escena.classList.add('sin-3d'); return; }
    const cargar = () => {
      if (!document.contains(canvas)) return;
      import(`./hive3d.js?v=${VERSION}`)
        .then((m) => {
          if (!document.contains(canvas)) return;
          salirHero();
          const lista = parlantesPortada();
          hero = m.iniciar(canvas, { reducir, luz: luzGuardada(), parlantes: lista, alCambiar: (i) => mostrarChip(lista[i]) });
          const otro = escena.querySelector('.hero-otro'); if (otro && lista.length > 1) otro.hidden = false;
          escena.classList.add('listo');
          const quitarPista = () => escena.classList.add('usado');
          canvas.addEventListener('pointerdown', quitarPista, { once: true });
          setTimeout(quitarPista, 7000);
        })
        .catch(() => escena.classList.add('sin-3d'));
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(cargar, { timeout: 900 });
    else setTimeout(cargar, 250);
  }
  function salirHero() { if (hero) { try { hero.destruir(); } catch (e) { /* nada */ } hero = null; } }

  // ---------- Portada: bandas Black y asistente ----------
  function teaserBlackHTML() {
    const ps = productosBlack().filter((p) => RECORTES.has(p.id)).slice(0, 3);
    if (ps.length < 3) return '';
    return `<section class="black-teaser" aria-labelledby="black-teaser-titulo">
      <div class="black-teaser-texto">
        <p class="black-sello">${iconoHex('hex-oro')}Hivetronic Black</p>
        <h2 id="black-teaser-titulo">Lo mejor que tenemos, en una vitrina aparte.</h2>
        <p>Los parlantes y equipos más top del depósito, presentados como se merecen.</p>
        <a class="boton boton-oro" href="#/black">Entrar a la Vitrina Black</a>
      </div>
      <div class="black-teaser-piezas">${ps.map((p, i) => `<a class="black-teaser-pieza p${i}" href="#/black" tabindex="-1" aria-hidden="true" data-tilt><img src="${esc(fotoBlack(p))}" alt="" loading="lazy"></a>`).join('')}</div>
    </section>`;
  }
  function bandaAsistenteHTML() {
    return `<section class="banda-asistente">
      <div><h2>¿No sabés cuál elegir?</h2><p>Contestá 3 preguntas y te mostramos los parlantes y auriculares que mejor te quedan, con precio y stock de hoy.</p></div>
      <button type="button" class="boton boton-asistente" data-accion="abrir-asistente">Empezar</button>
    </section>`;
  }

  // ---------- Vitrina Black: página ----------
  function black(main) {
    document.title = `Vitrina Black | ${S.config.tienda.nombre}`;
    const ps = productosBlack();
    const wa = S.whatsapp(`Hola ${S.config.tienda.nombre}! Vengo de la Vitrina Black y quiero consultar por: `);
    main.innerHTML = `<div class="black">
      <header class="black-cab">
        <p class="black-sello">${iconoHex('hex-oro')}Hivetronic Black</p>
        <h1><span>La vitrina</span> <span>de lo mejor.</span></h1>
        <p class="black-bajada">${ps.length} productos elegidos uno por uno: lo más top en sonido, gaming y tecnología que tenemos en el depósito. Precio y stock de hoy.</p>
        ${botonMovimiento()}
      </header>
      ${ps.length ? `<ol class="black-lista">${ps.map(piezaBlack).join('')}</ol>` : '<p class="black-bajada">Estamos armando la vitrina. Volvé en un rato.</p>'}
      <section class="black-servicio" aria-labelledby="black-servicio-titulo">
        <h2 id="black-servicio-titulo">Atención Black</h2>
        <ul>
          <li><b>Te asesoramos antes de comprar</b><span>Escribinos y te mandamos fotos reales del producto.</span></li>
          <li><b>Retiro sin cargo</b><span>En nuestro depósito de Berazategui.</span></li>
          <li><b>Envíos a todo el país</b><span>Te pasamos el costo y el plazo por WhatsApp.</span></li>
        </ul>
        ${wa ? `<a class="boton boton-oro" href="${esc(wa)}" target="_blank" rel="noopener">Hablar con un asesor</a>` : ''}
      </section>
    </div>`;
  }
  function piezaBlack(p, i) {
    const consultar = S.aConsultar(p);
    const recorte = RECORTES.has(p.id);
    const wa = S.whatsapp(S.textoConsulta(p));
    return `<li class="black-pieza ${i % 2 ? 'invertida' : ''}" data-id="${esc(p.id)}">
      <a class="black-escenario ${recorte ? '' : 'con-marco'}" href="#/p/${encodeURIComponent(p.id)}" data-tilt tabindex="-1" aria-hidden="true">
        <span class="black-luz"></span>
        <img src="${esc(fotoBlack(p))}" alt="" ${i < 2 ? '' : 'loading="lazy"'}>
        <span class="black-pedestal"></span>
      </a>
      <div class="black-info">
        <p class="black-marca">${esc(p.marca || (S.categoria(p.categoria) || {}).nombre || '')}</p>
        <h2><a href="#/p/${encodeURIComponent(p.id)}">${esc(p.nombre)}</a></h2>
        ${p.descripcion ? `<p class="black-desc">${esc(corto(p.descripcion, 150))}</p>` : ''}
        <p class="black-precio">${consultar ? 'Precio a consultar' : plata(p.precio)}</p>
        <div class="black-botones">
          ${consultar
            ? (wa ? `<a class="boton boton-oro" href="${esc(wa)}" target="_blank" rel="noopener">Consultar por WhatsApp</a>` : '')
            : `<button type="button" class="boton boton-oro" data-accion="agregar-rapido" data-id="${esc(p.id)}">Agregar al carrito</button>`}
          <a class="boton boton-black-sec" href="#/p/${encodeURIComponent(p.id)}">Ver detalles</a>
        </div>
      </div>
    </li>`;
  }

  // ---------- Productos que se mueven (giroscopio, dedo o mouse) ----------
  const necesitaPermiso = typeof window.DeviceOrientationEvent !== 'undefined' && typeof window.DeviceOrientationEvent.requestPermission === 'function';
  let permisoDado = false;
  function botonMovimiento() {
    return necesitaPermiso && !permisoDado && !reducir ? '<button type="button" class="boton-movimiento" data-accion="activar-movimiento">Activar el efecto 3D al mover el celular</button>' : '';
  }
  const activos = new Set();
  let io = null, gx = 0, gy = 0, baseBeta = null, raf = 0;
  const intensidad = (el) => (el.classList.contains('tarjeta-img') ? 6 : el.classList.contains('ficha-imagen') ? 7 : 11);
  function aplicar(el, x, y) {
    const k = intensidad(el);
    el.style.setProperty('--rx', `${(-y * k).toFixed(2)}deg`);
    el.style.setProperty('--ry', `${(x * k).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(50 + x * 45).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(50 + y * 45).toFixed(1)}%`);
  }
  function cuadroGiro() { raf = 0; activos.forEach((el) => { if (!el.classList.contains('tilt-mouse')) aplicar(el, gx, gy); }); }
  function alGiro(e) {
    if (e.gamma == null || e.beta == null || reducir) return;
    if (baseBeta == null) baseBeta = e.beta;
    baseBeta += (e.beta - baseBeta) * 0.01; // se acomoda solo a cómo sostenés el celular
    const nx = Math.max(-1, Math.min(1, e.gamma / 28)), ny = Math.max(-1, Math.min(1, (e.beta - baseBeta) / 22));
    gx += (nx - gx) * 0.3; gy += (ny - gy) * 0.3;
    if (!document.documentElement.classList.contains('con-giro')) { document.documentElement.classList.add('con-giro'); document.documentElement.classList.remove('pedir-giro'); }
    if (!raf) raf = requestAnimationFrame(cuadroGiro);
  }
  window.addEventListener('deviceorientation', alGiro);
  // En iPhone hay que pedir permiso: el botón aparece solo si es un celular y no llegan datos del giroscopio
  if (necesitaPermiso && !reducir) setTimeout(() => {
    const h = document.documentElement;
    if (window.matchMedia('(pointer: coarse)').matches && !h.classList.contains('con-giro')) h.classList.add('pedir-giro');
  }, 1800);
  function observar(raiz) {
    if (window.Giro360) window.Giro360.tarjetas(raiz);
    if (window.Movimiento) window.Movimiento.observar(raiz);
    if (reducir) return;
    if (!io) io = new IntersectionObserver((es) => es.forEach((x) => (x.isIntersecting ? activos.add(x.target) : activos.delete(x.target))), { rootMargin: '80px' });
    $$('[data-tilt], .tarjeta-img, .ficha-imagen', raiz).forEach((el) => {
      if (el.dataset.tilt === 'listo') return;
      el.dataset.tilt = 'listo';
      el.classList.add('tilt');
      io.observe(el);
      el.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        el.classList.add('tilt-mouse');
        aplicar(el, ((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2);
      });
      el.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        el.classList.remove('tilt-mouse');
        aplicar(el, 0, 0);
      });
    });
  }
  async function activarMovimiento(boton) {
    try {
      const r = await window.DeviceOrientationEvent.requestPermission();
      permisoDado = r === 'granted';
    } catch (e) { permisoDado = false; }
    $$('.boton-movimiento').forEach((b) => b.remove());
    document.documentElement.classList.remove('pedir-giro');
    if (!permisoDado && boton) window.U.aviso('Sin permiso no podemos mover los productos con el celular. Igual podés tocarlos y arrastrar el parlante.', { tipo: 'error' });
  }

  // ---------- Asistente: tu parlante en 3 preguntas ----------
  const texto = (p) => [p.nombre, p.marca, (p.etiquetas || []).join(' '), p.descripcion, JSON.stringify(p.especificaciones || '')].join(' ');
  const USOS = [
    { id: 'fiestas', t: 'Fiestas y juntadas', d: 'Que se escuche en todo el patio', filtro: (p) => p.categoria === 'parlantes' && ['grandes', 'torres', 'medianos', '', undefined].includes(p.subcategoria), prios: ['potencia', 'luces', 'microfono', 'marca'] },
    { id: 'llevar', t: 'Llevarlo a todos lados', d: 'Mochila, plaza, pileta', filtro: (p) => p.categoria === 'parlantes' && ['chicos', 'medianos'].includes(p.subcategoria), prios: ['potencia', 'luces', 'marca', 'precio'] },
    { id: 'casa', t: 'Música y series en casa', d: 'Para la tele o la compu', filtro: (p) => p.categoria === 'parlantes' && ['barras', 'pc'].includes(p.subcategoria), prios: ['potencia', 'marca', 'precio'] },
    { id: 'solo', t: 'Escuchar solo', d: 'Auriculares para todos los días', filtro: (p) => p.categoria === 'auriculares' && ['bluetooth', 'con-cable'].includes(p.subcategoria), prios: ['ruido', 'marca', 'precio'] },
    { id: 'jugar', t: 'Para jugar', d: 'Auriculares y parlantes gamer', filtro: (p) => (p.categoria === 'auriculares' && p.subcategoria === 'gamer') || (p.categoria === 'parlantes' && p.subcategoria === 'pc'), prios: ['luces', 'microfono', 'marca', 'precio'] },
  ];
  const PRESUPUESTOS = [
    { id: 'a', t: 'Hasta $40.000', min: 0, max: 40000 },
    { id: 'b', t: 'De $40.000 a $120.000', min: 40000, max: 120000 },
    { id: 'c', t: 'De $120.000 a $300.000', min: 120000, max: 300000 },
    { id: 'd', t: 'Más de $300.000', min: 300000, max: Infinity },
    { id: 'e', t: 'Lo que haga falta', min: 0, max: Infinity },
  ];
  const MARCAS = /^(jbl|sony|xiaomi|logitech|razer|philips|samsung|amazon|redragon|hyperx|genius|lenovo|motorola|soundcore|anker)$/i;
  const PRIORIDADES = {
    potencia: { t: 'Que suene fuerte', d: 'Graves y volumen', prueba: (p) => /x-?bass|bajos|potencia|\b\d{2,3}\s?w\b|torre|boombox|xtreme|party/i.test(texto(p)) || ['grandes', 'torres'].includes(p.subcategoria), motivo: 'Pensado para sonar fuerte' },
    luces: { t: 'Luces RGB', d: 'Que se vea en la oscuridad', prueba: (p) => /\brgb\b|luces|\bled\b/i.test(texto(p)), motivo: 'Tiene luces' },
    microfono: { t: 'Micrófono', d: 'Karaoke o charlar mientras jugás', prueba: (p) => /micr[oó]fono|karaoke|\bmic\b/i.test(texto(p)), motivo: 'Trae micrófono' },
    marca: { t: 'Marca reconocida', d: 'JBL, Sony, Xiaomi, Logitech…', prueba: (p) => MARCAS.test(p.marca || ''), motivo: 'Marca reconocida' },
    ruido: { t: 'Que aísle el ruido', d: 'Para el colectivo o la oficina', prueba: (p) => /\d\s?nc\b|\bnc\b|\banc\b|cancelaci[oó]n/i.test(texto(p)), motivo: 'Cancelación de ruido' },
    precio: { t: 'Gastar lo menos posible', d: 'Lo más económico que sirva', prueba: null, motivo: 'De los más económicos' },
  };
  let resp = {}, paso = 0, focoPrevio = null;

  function crearAsistente() {
    let el = $('#asistente');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'asistente'; el.className = 'asistente'; el.hidden = true;
    el.innerHTML = `<div class="asistente-fondo" data-accion="cerrar-asistente"></div>
      <section class="asistente-caja" role="dialog" aria-modal="true" aria-labelledby="asistente-titulo">
        <header class="asistente-cab"><div class="asistente-progreso" aria-hidden="true"><i></i><i></i><i></i></div><button type="button" class="asistente-cerrar" data-accion="cerrar-asistente" aria-label="Cerrar el asistente">×</button></header>
        <div class="asistente-cuerpo" aria-live="polite"></div>
      </section>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      const op = e.target.closest('[data-op]');
      if (op && !op.disabled) { elegir(op.dataset.op); return; }
      if (e.target.closest('[data-volver]')) { paso = Math.max(0, paso - 1); pintar(); return; }
      if (e.target.closest('[data-reiniciar]')) { resp = {}; paso = 0; pintar(); return; }
      if (e.target.closest('a[href^="#/"]')) cerrarAsistente(true);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') cerrarAsistente();
      if (e.key !== 'Tab') return;
      const f = $$('button:not([disabled]), a[href]', el.querySelector('.asistente-caja')).filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    return el;
  }
  function abrirAsistente() {
    const el = crearAsistente();
    focoPrevio = document.activeElement;
    resp = {}; paso = 0;
    el.hidden = false; bloquearScroll(true);
    requestAnimationFrame(() => el.classList.add('abierto'));
    pintar();
  }
  function cerrarAsistente(navegando) {
    const el = $('#asistente');
    if (!el || el.hidden) return;
    el.classList.remove('abierto'); bloquearScroll(false);
    setTimeout(() => { el.hidden = true; }, 200);
    if (!navegando && focoPrevio && document.contains(focoPrevio)) focoPrevio.focus();
  }
  const candidatosUso = (uso) => S.productos.filter((p) => uso.filtro(p) && S.disponible(p));
  function elegir(valor) {
    if (paso === 0) resp.uso = valor;
    else if (paso === 1) resp.presupuesto = valor;
    else resp.prioridad = valor;
    paso++;
    pintar();
  }
  function opcion(id, titulo, detalle, extra, deshabilitada) {
    return `<button type="button" class="asistente-op" data-op="${esc(id)}" ${deshabilitada ? 'disabled' : ''}><b>${esc(titulo)}</b><span>${esc(detalle)}</span>${extra ? `<small>${esc(extra)}</small>` : ''}</button>`;
  }
  function pintar() {
    const el = $('#asistente');
    const cuerpo = el.querySelector('.asistente-cuerpo');
    $$('.asistente-progreso i', el).forEach((i, k) => i.classList.toggle('hecho', k < Math.min(paso + 1, 3)));
    const uso = USOS.find((u) => u.id === resp.uso);
    let html = '';
    if (paso === 0) {
      html = `<p class="asistente-num">Pregunta 1 de 3</p><h2 id="asistente-titulo">¿Para qué lo querés?</h2>
        <div class="asistente-ops">${USOS.map((u) => opcion(u.id, u.t, u.d, `${candidatosUso(u).length} productos`, !candidatosUso(u).length)).join('')}</div>`;
    } else if (paso === 1) {
      const c = candidatosUso(uso);
      html = `<p class="asistente-num">Pregunta 2 de 3</p><h2 id="asistente-titulo">¿Cuánto querés gastar?</h2>
        <div class="asistente-ops">${PRESUPUESTOS.map((r) => {
          const n = c.filter((p) => !S.aConsultar(p) && p.precio >= r.min && p.precio <= r.max).length;
          return opcion(r.id, r.t, n ? `${n} ${n === 1 ? 'opción' : 'opciones'}` : 'No tenemos en ese rango', '', !n && r.id !== 'e');
        }).join('')}</div>
        <button type="button" class="asistente-volver" data-volver>Volver</button>`;
    } else if (paso === 2) {
      html = `<p class="asistente-num">Pregunta 3 de 3</p><h2 id="asistente-titulo">¿Qué no le puede faltar?</h2>
        <div class="asistente-ops">${uso.prios.map((k) => opcion(k, PRIORIDADES[k].t, PRIORIDADES[k].d)).join('')}</div>
        <button type="button" class="asistente-volver" data-volver>Volver</button>`;
    } else {
      const res = recomendar();
      const wa = S.whatsapp(`Hola ${S.config.tienda.nombre}! Usé el asistente: busco algo para "${uso.t}". ¿Me ayudan a elegir?`);
      html = res.length
        ? `<p class="asistente-num">Listo</p><h2 id="asistente-titulo">Esto es lo que mejor te queda</h2>
          <ol class="asistente-res">${res.map((r, i) => resultado(r, i)).join('')}</ol>
          <p class="asistente-nota">Lo elegimos con los precios y el stock de hoy, según lo que dice cada producto.</p>
          <div class="asistente-pie"><button type="button" class="asistente-volver" data-reiniciar>Empezar de nuevo</button>${wa ? `<a class="asistente-wa" href="${esc(wa)}" target="_blank" rel="noopener">Preguntale a un asesor</a>` : ''}</div>`
        : `<h2 id="asistente-titulo">No encontramos algo justo para eso</h2><p class="asistente-nota">Escribinos y te ayudamos a elegir entre lo que hay en el depósito.</p>
          <div class="asistente-pie"><button type="button" class="asistente-volver" data-reiniciar>Empezar de nuevo</button>${wa ? `<a class="asistente-wa" href="${esc(wa)}" target="_blank" rel="noopener">Preguntale a un asesor</a>` : ''}</div>`;
    }
    cuerpo.innerHTML = html;
    const primero = cuerpo.querySelector('.asistente-op:not([disabled]), .asistente-res a, button');
    if (primero) primero.focus({ preventScroll: true });
    cuerpo.scrollTop = 0;
  }
  function recomendar() {
    const uso = USOS.find((u) => u.id === resp.uso);
    const pres = PRESUPUESTOS.find((r) => r.id === resp.presupuesto) || PRESUPUESTOS[4];
    const prio = PRIORIDADES[resp.prioridad] || {};
    const c = candidatosUso(uso);
    const precios = c.filter((p) => !S.aConsultar(p)).map((p) => p.precio).sort((a, b) => a - b);
    const rango = (v) => (precios.length > 1 ? precios.indexOf(v) / (precios.length - 1) : 0);
    return c
      .map((p) => {
        let s = 0;
        const motivos = [];
        const consultar = S.aConsultar(p);
        if (!consultar && p.precio >= pres.min && p.precio <= pres.max) { s += 6; if (pres.id !== 'e') motivos.push('Entra en tu presupuesto'); }
        else if (!consultar) s -= Math.min(5, (p.precio < pres.min ? (pres.min - p.precio) / pres.min : (p.precio - pres.max) / pres.max) * 6);
        else s -= 4;
        if (prio.prueba && prio.prueba(p)) { s += 3; motivos.push(prio.motivo); }
        if (resp.prioridad === 'precio' && !consultar) { s += 3 * (1 - rango(p.precio)); if (rango(p.precio) < 0.34) motivos.push(prio.motivo); }
        if (resp.prioridad === 'potencia' && !consultar) s += 1.2 * rango(p.precio);
        if (p.imagen) s += 1;
        if (S.enOferta(p)) { s += 0.6; motivos.push('Está en oferta'); }
        if ((p.etiquetas || []).includes('black')) motivos.push('Está en la Vitrina Black');
        return { p, s, motivos };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, 3);
  }
  function resultado(r, i) {
    const p = r.p;
    const consultar = S.aConsultar(p);
    return `<li class="asistente-item ${i === 0 ? 'mejor' : ''}">
      ${i === 0 ? '<p class="asistente-mejor">Tu mejor opción</p>' : ''}
      <a class="asistente-foto" href="#/p/${encodeURIComponent(p.id)}" tabindex="-1" aria-hidden="true">${window.Art.producto(p)}</a>
      <div class="asistente-datos">
        <h3><a href="#/p/${encodeURIComponent(p.id)}">${esc(p.nombre)}</a></h3>
        <p class="asistente-precio">${consultar ? 'Precio a consultar' : plata(p.precio)}</p>
        ${r.motivos.length ? `<p class="asistente-motivos">${r.motivos.slice(0, 3).map((m) => `<span>${esc(m)}</span>`).join('')}</p>` : ''}
        ${consultar ? '' : `<button type="button" class="boton boton-compra asistente-agregar" data-accion="agregar-rapido" data-id="${esc(p.id)}">Agregar al carrito</button>`}
      </div>
    </li>`;
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-accion]');
    if (!el) return;
    const a = el.dataset.accion;
    if (a === 'abrir-asistente') { e.preventDefault(); abrirAsistente(); }
    else if (a === 'cerrar-asistente') { e.preventDefault(); cerrarAsistente(); }
    else if (a === 'activar-movimiento') { e.preventDefault(); activarMovimiento(el); }
    else if (a === 'otro-parlante') { e.preventDefault(); if (hero && hero.siguiente) hero.siguiente(); }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.hero-luz');
    if (!b) return;
    const m = b.dataset.luz;
    try { localStorage.setItem('hive-luz', m); } catch (err) { /* nada */ }
    $$('.hero-luz').forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (hero && hero.luz) hero.luz(m);
  });

  // Los productos nuevos que aparecen en pantalla (filtros, carruseles) también se mueven
  let pendiente = 0;
  const mo = new MutationObserver(() => {
    if (pendiente) return;
    pendiente = requestAnimationFrame(() => { pendiente = 0; observar(document.getElementById('contenido')); });
  });
  document.addEventListener('DOMContentLoaded', () => {
    const c = document.getElementById('contenido');
    if (c) mo.observe(c, { childList: true, subtree: true });
  });

  /** Lo llama el router antes y después de cada pantalla */
  function antes() { salirHero(); cerrarAsistente(true); }
  function despues(vista) {
    document.body.classList.toggle('en-black', !!vista.querySelector('.black'));
    observar(vista);
  }

  window.Max = { heroHTML, iniciarHero, teaserBlackHTML, bandaAsistenteHTML, black, productosBlack, abrirAsistente, antes, despues, observar };
})();
