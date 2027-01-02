/* novedades.js — Cargador de las mejoras diarias de Hivetronic (registro: novedades/registro.md).
   Cada mejora vive en su propio novedades/<nombre>.js (+ .css) y se carga solo cuando hace falta:
   - En cada evento 'hivetronic:vista' (lo dispara app.js con { ruta, partes, params, vista }), si partes[0]
     coincide con alguna de las rutas del módulo ('' es la portada), se carga una sola vez su .js y su .css.
   - El módulo se registra así: window.Novedades.modulos['<nombre>'] = { vista(detail) { … } }.
     El cargador le pasa la vista actual apenas termina de cargar y después cada vista siguiente.
   - Para una pantalla nueva (#/<nombre>): poné pantallas: ['<nombre>'] en la lista y en el módulo
     definí pantalla(vista, { partes, params, ruta }). El cargador registra Novedades.rutas['<nombre>'].
   - v y vcss: primeros 10 caracteres del sha1 del .js y del .css (vcss: null si no tiene .css).
   Todo va con try/catch: un módulo que falla no rompe la tienda ni a los otros. */
(function () {
  'use strict';
  const N = (window.Novedades = window.Novedades || {});
  N.rutas = N.rutas || {};
  N.modulos = N.modulos || {};

  const MODULOS = [
    { nombre: 'rayos-x', rutas: ['p'], v: '8da169259d', vcss: '7350b5a3b3' },
    { nombre: 'cuantas-cargas', rutas: ['p'], v: '73814b69fd', vcss: '035582c33c' },
    { nombre: 'en-avion', rutas: ['p'], v: '0314576feb', vcss: '4749dc958b' },
    { nombre: 'datos-clave', rutas: ['', 'c', 'buscar', 'todo', 'ofertas', 'p'], v: '8b710a5940', vcss: 'b64aa228f9' },
    { nombre: 'probar-teclado', rutas: ['p'], v: '0058b9d24c', vcss: 'a705e6adaa' },
    { nombre: 'tipos-tecla', rutas: ['p'], v: '688573b06a', vcss: '4f79007027' },
    { nombre: 'iconos-pixel', rutas: ['', 'pixel'], v: 'fa5aba8439', vcss: 'd08f24e65d' },
    { nombre: 'escenas', rutas: [''], v: '5fa886eba8', vcss: 'e02149cb7c' },
    { nombre: 'ingresos', rutas: [''], pantallas: ['ingresos'], v: '699ad8e315', vcss: '0b89ea1524' },
    { nombre: 'ficha-panel', rutas: ['p'], v: '6a801095a3', vcss: '0388ad4316' },
    { nombre: 'perilla-precio', rutas: ['c', 'buscar', 'todo', 'ofertas'], v: '027892f855', vcss: '236e2f54c5' },
    { nombre: 'rebobinar', rutas: ['p'], v: '665084676e', vcss: 'a1e03f3a02' },
    { nombre: 'por-partes', rutas: ['p'], v: '204f92102e', vcss: 'f3a96ca900' },
    { nombre: 'contornos', rutas: ['black'], v: '36c32eed39', vcss: '737a45c1dd' },
    { nombre: 'apaga-la-luz', rutas: ['p'], v: '12d07f085d', vcss: '6977ef1b7c' },
    { nombre: 'en-estereo', rutas: ['p'], v: 'c418aece2c', vcss: '32c1cd38a5' },
    { nombre: 'dibujar-pixel', rutas: [], pantallas: ['pixel'], v: 'fb563c66ae', vcss: '93f9e607d8' },
    { nombre: 'a-cuantos-w', rutas: ['p'], v: '25ae4b7dc3', vcss: '10caf4dcb6' },
    { nombre: 'cuanto-entra', rutas: ['p'], v: '439fb1a295', vcss: '97e315c494' },
    { nombre: 'guardados', rutas: ['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'deslizar'], pantallas: ['guardados'], v: '435ff4c68b', vcss: '33f8a33240' },
    { nombre: 'comparar', rutas: ['p', 'guardados'], v: '688ecfe3c3', vcss: '25fdaec1da' },
    { nombre: 'comparar-tabla', rutas: [], pantallas: ['comparar'], v: '15608f3fe5', vcss: 'd5b8462326' },
    { nombre: 'regalos', rutas: [''], pantallas: ['regalos'], v: '3433f0fe8d', vcss: '5d2bd6470a' },
    { nombre: 'versiones', rutas: ['p'], v: 'feac9ae9d5', vcss: 'bfe3f6ecc4' },
    { nombre: 'salud-bateria', rutas: ['p'], v: '25d630f7a0', vcss: 'e02cce3602' },
    { nombre: 'probador', rutas: ['p'], pantallas: ['probador'], v: '2c7b27289c', vcss: 'e465f2941e' },
    { nombre: 'precio-unidad', rutas: ['', 'c', 'buscar', 'todo', 'ofertas', 'p'], v: '16a4abe29c', vcss: 'c98bd71c9c' },
    { nombre: 'galeria-zoom', rutas: ['p'], v: '89c7fed3d2', vcss: '3df8dadd8d' },
    { nombre: 'compartir', rutas: ['p'], v: 'd647476501', vcss: '546fef27fc' },
    { nombre: 'tipo-auricular', rutas: ['p'], v: '445616e551', vcss: '0d0266af23' },
    { nombre: 'ir-a', rutas: ['p'], v: '8f5b1a3f87', vcss: '54204ab5cc' },
    { nombre: 'mi-celu', rutas: ['c', 'buscar', 'p', 'guardados'], v: '872546d8ca', vcss: 'd12dcc1c89' },
    { nombre: 'preguntas', rutas: ['p'], v: '92434050cf', vcss: '3d014859b5' },
    { nombre: 'senal-wifi', rutas: ['p'], v: '40c380a4c6', vcss: '4a3d034bb3' },
    { nombre: 'resolucion', rutas: ['p'], v: '695cd2892a', vcss: '258e3b1314' },
    { nombre: 'probar-joystick', rutas: [], pantallas: ['joystick'], v: 'bf300e38cc', vcss: 'cf2c40a2cf' },
    { nombre: 'con-que-anda', rutas: ['c', 'buscar', 'todo', 'ofertas', 'p'], v: 'befd550fef', vcss: '7fe8d63bb9' },
    { nombre: 'colores', rutas: ['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'guardados'], v: '1427571653', vcss: '3161123357' },
    { nombre: 'vista-rapida', rutas: ['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'guardados'], v: '2902a0e03f', vcss: '0884eac772' },
    { nombre: 'ambiente', rutas: ['p', 'deslizar'], v: '6709472072', vcss: 'b82b6db464' },
    { nombre: 'deslizar', rutas: ['', 'c', 'buscar', 'todo', 'ofertas'], pantallas: ['deslizar'], v: 'e39f5e8e11', vcss: '9f57aaf837' },
    { nombre: 'memoria', rutas: ['p'], v: '38876f7412', vcss: '5b139238e6' },
    { nombre: 'pasar-todo', rutas: ['p'], v: 'b7d0b54eee', vcss: '72c6902018' },
    { nombre: 'probar-mouse', rutas: ['p'], pantallas: ['mouse'], v: 'a542d50d2f', vcss: 'd2efc98aba' },
    { nombre: 'mouse-mano', rutas: ['p'], v: '0e73ad8ef3', vcss: '1c82323c6b' },
    { nombre: 'duracion', rutas: ['p'], v: '03886f0584', vcss: 'd89dea4b81' },
    { nombre: 'al-agua', rutas: ['p'], v: '5dfb9056ed', vcss: '437bf2ba7e' },
    { nombre: 'microfono', rutas: ['p'], v: '9357480a4f', vcss: '7184ea773d' },
    { nombre: 'camara-luz', rutas: ['p'], v: '60f1bc397d', vcss: '12f1eb6ea1' },
    { nombre: 'pasos-3d', rutas: ['p'], v: '75e2e230e7', vcss: '13314570f9' },
    { nombre: 'demora', rutas: ['p'], v: '1590a71d06', vcss: 'd77ec0ece8' }
  ];

  const promesas = {};
  let ultima = null;

  const aviso = (m, err) => { try { console.warn('Novedades · ' + m + ':', err); } catch (e) { /* nada */ } };

  function archivo(tag, attrs) {
    return new Promise((ok) => {
      try {
        const el = document.createElement(tag);
        Object.keys(attrs).forEach((k) => (el[k] = attrs[k]));
        el.onload = () => ok(true);
        el.onerror = () => ok(false);
        document.head.appendChild(el);
      } catch (e) { ok(false); }
    });
  }

  // Carga el .css y el .js del módulo (una sola vez). Responde true si el .js cargó.
  function cargar(m) {
    if (!promesas[m.nombre]) {
      const base = 'novedades/' + encodeURIComponent(m.nombre);
      const css = m.vcss ? archivo('link', { rel: 'stylesheet', href: base + '.css?v=' + m.vcss }) : Promise.resolve(true);
      const js = archivo('script', { src: base + '.js?v=' + m.v, defer: true });
      promesas[m.nombre] = Promise.all([js, css]).then(([okJs, okCss]) => {
        if (!okCss) aviso(m.nombre, 'no cargó el .css');
        if (!okJs) aviso(m.nombre, 'no cargó el .js');
        if (okJs) avisar(m, ultima); // la vista que esté en pantalla cuando termina de cargar
        return okJs;
      });
    }
    return promesas[m.nombre];
  }

  function avisar(m, d) {
    const mod = N.modulos[m.nombre];
    if (!mod || typeof mod.vista !== 'function' || !d) return;
    try { mod.vista(d); } catch (err) { aviso(m.nombre, err); }
  }

  const corresponde = (m, partes) => (m.rutas || []).indexOf(partes[0] || '') !== -1;

  document.addEventListener('hivetronic:vista', (e) => {
    try {
      const d = e.detail || {};
      ultima = d;
      MODULOS.forEach((m) => {
        try {
          if (N.modulos[m.nombre]) return avisar(m, d);
          if (corresponde(m, d.partes || [])) cargar(m);
        } catch (err) { aviso(m.nombre, err); }
      });
    } catch (err) { aviso('cargador', err); }
  });

  // Pantallas nuevas: #/<nombre> carga el módulo y después lo dibuja
  MODULOS.forEach((m) => {
    (m.pantallas || []).forEach((nombre) => {
      if (typeof N.rutas[nombre] === 'function') return;
      N.rutas[nombre] = (vista, info) => {
        try { vista.innerHTML = '<div class="cargando-tienda" aria-live="polite">Cargando…</div>'; } catch (e) { /* nada */ }
        cargar(m).then((ok) => {
          if (!vista.isConnected) return;
          const mod = N.modulos[m.nombre];
          try {
            if (ok && mod && typeof mod.pantalla === 'function') mod.pantalla(vista, info);
            else vista.innerHTML = '<section class="sin-resultados"><h1>No pudimos abrir esta sección</h1><p>Probá de nuevo en un rato.</p></section>';
          } catch (err) { aviso(m.nombre, err); }
        });
      };
    });
  });
})();
