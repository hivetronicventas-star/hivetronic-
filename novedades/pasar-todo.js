/* novedades/pasar-todo.js — 2026-12-29 — "Pasá todo a tu celu nuevo" en las fichas de celulares.
   Idea tomada de Google Store (store.google.com: la guía para pasarse al Pixel —qué preparar antes, con qué cable,
   qué hacer con iMessage— y la de pasar los datos desde el iPhone o desde otro Android).
   Hecho a la manera de Hivetronic, pensado para el celular:
   - Elegís de qué celu venís (si ya lo elegiste en "¿Le sirve a tu celu?", viene marcado) y el celu nuevo es el de la ficha.
   - Arma los pasos para ESE camino (iPhone → iPhone, Android → iPhone, iPhone → Samsung, Android → Android…), en tres
     etapas que se tildan: antes de prenderlo, el pase y después. Lo tildado queda guardado solo en este celu.
   - Si se puede por cable, dice cuál hace falta y muestra los cables de la tienda que pasan datos (según su ficha).
   - Arriba, los dos celus con tus cosas viajando de uno al otro y cuánto te falta. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    if (!S || !U) return;
    const CLAVE = 'nv-pasar-todo';
    const esc = U.esc;
    const spec = (p, k) => String(((p && p.especificaciones) || {})[k] || '').trim();
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    const ORIGENES = [
      { id: 'iphone-c', so: 'iphone', puerto: 'c', t: 'iPhone con USB-C', d: '15 o más nuevo' },
      { id: 'iphone-l', so: 'iphone', puerto: 'l', t: 'iPhone con Lightning', d: 'Hasta el 14' },
      { id: 'android-c', so: 'android', puerto: 'c', t: 'Android con tipo C', d: 'Ficha ovalada' },
      { id: 'android-m', so: 'android', puerto: 'm', t: 'Android con micro USB', d: 'Ficha más chata de un lado' }
    ];

    function leer() {
      const g = U.leer(CLAVE, null) || {};
      let origen = ORIGENES.some((o) => o.id === g.origen) ? g.origen : '';
      if (!origen) {
        // Si ya eligió su celu en "¿Le sirve a tu celu?", arrancamos con ese
        const mc = U.leer('nv-mi-celu', null);
        const op = mc && mc.op;
        if (op === 'iphone-lj') origen = 'iphone-l';
        else if (ORIGENES.some((o) => o.id === op)) origen = op;
      }
      return { origen, hechos: g.hechos && typeof g.hechos === 'object' ? g.hechos : {} };
    }
    let estado = leer();
    const guardar = () => U.guardar(CLAVE, estado);

    const destinoDe = (p) => {
      const t = spec(p, 'Marca') + ' ' + (p.marca || '') + ' ' + p.nombre;
      return /apple|iphone/i.test(t) ? 'iphone' : /samsung|galaxy/i.test(t) ? 'samsung' : 'android';
    };
    const NOMBRE_DESTINO = { iphone: 'iPhone', samsung: 'Samsung', android: 'Android' };

    // Los pasos para cada camino. Lo que cambia según la marca o la versión se dice así, sin inventar menús.
    function pasos(origen, destino) {
      const deIphone = origen.so === 'iphone', aIphone = destino === 'iphone';
      const antes = [
        { id: 'carga', t: 'Cargá los dos celus', d: 'Que estén cargados o enchufados, y conectados al mismo WiFi.' },
        { id: 'copia', t: 'Hacé una copia de seguridad', d: deIphone ? 'En el iPhone, en iCloud (Configuración › tu nombre › iCloud). Si algo sale mal, no perdés nada.' : 'En el Android, en tu cuenta de Google (buscá “copia de seguridad” en Ajustes). Si algo sale mal, no perdés nada.' },
        { id: 'wa', t: 'Guardá los chats de WhatsApp', d: 'En WhatsApp: Ajustes (o Configuración) › Chats › Copia de seguridad.' },
        { id: 'claves', t: 'Tené a mano tus contraseñas', d: `La de tu cuenta de ${deIphone ? 'Apple' : 'Google'}, la del WiFi y el PIN del chip, si tiene.` }
      ];
      if (deIphone && !aIphone) antes.push({ id: 'imessage', t: 'Apagá iMessage y FaceTime', d: 'En el iPhone: Configuración › Mensajes y Configuración › FaceTime. Si no, los mensajes que te manden desde un iPhone pueden no llegarte.' });
      if (!deIphone && aIphone) antes.push({ id: 'moveios', t: 'Bajá “Trasladar a iOS” en el Android', d: 'Es la app gratis de Apple para pasarte al iPhone. Está en Google Play (también figura como “Move to iOS”).' });

      let pase;
      if (deIphone && aIphone) pase = [
        { id: 'cerca', t: 'Ponelos uno al lado del otro', d: 'Prendé el iPhone nuevo y acercale el viejo, con Bluetooth prendido. En el viejo aparece la opción de configurar el nuevo (Inicio rápido): tocá Continuar.' },
        { id: 'anima', t: 'Escaneá la animación', d: 'Con la cámara del viejo, apuntá a la animación que aparece en el nuevo. Después poné en el nuevo el código del viejo.' },
        { id: 'transf', t: 'Elegí pasar los datos desde el iPhone', d: 'Pasan tus apps con sus datos, las fotos, los chats y los ajustes. Dejalos juntos y enchufados hasta que termine.' }
      ];
      else if (aIphone) pase = [
        { id: 'desdeand', t: 'En el iPhone, elegí “Desde Android”', d: 'Durante la configuración: en Inicio rápido tocá “Configurar sin otro dispositivo” y después, en “Transfiere tus apps y datos”, elegí “Desde Android”. Si ya lo configuraste, hay que borrarlo y empezar de nuevo para que aparezca.' },
        { id: 'codigo', t: 'Abrí “Trasladar a iOS” y poné el código', d: 'El iPhone te muestra un código: escribilo en el Android. El iPhone arma una red WiFi temporal y el Android se conecta a esa.' },
        { id: 'elegi', t: 'Elegí qué pasar', d: 'Contactos, mensajes, fotos y videos, calendarios y los chats de WhatsApp, entre otras cosas. Dejalos enchufados hasta que termine.' }
      ];
      else if (destino === 'samsung') pase = [
        { id: 'smart', t: 'Aceptá copiar apps y datos (Smart Switch)', d: 'Aparece al prender el Samsung, durante la configuración. ' + (deIphone ? 'Elegí que venís de un iPhone.' : 'Si el celu viejo te lo pide, bajá Smart Switch de Google Play.') },
        { id: 'conecta', t: 'Conectalos', d: deIphone ? 'Con un cable (mirá abajo cuál) o sin cable, trayendo lo que tenés en iCloud.' : 'Con un cable (mirá abajo cuál) o sin cable, por WiFi.' },
        { id: 'elegi', t: 'Elegí qué pasar y esperá', d: 'Contactos, fotos, mensajes, apps y más. Dejalos enchufados hasta que termine.' }
      ];
      else pase = [
        { id: 'copiar', t: 'Aceptá “Copiar apps y datos”', d: 'Aparece al prender el celu nuevo, durante la configuración. ' + (deIphone ? 'Elegí que venís de un iPhone.' : 'Entrá con la misma cuenta de Google.') },
        { id: 'conecta', t: 'Conectalos', d: deIphone ? 'Con un cable (mirá abajo cuál) o sin cable, según lo que te ofrezca el celu. Si te pide, escaneá con el iPhone el código QR que aparece.' : 'Con un cable (mirá abajo cuál) o sin cable, por WiFi. Si no se conectan, podés traer la copia de tu cuenta de Google.' },
        { id: 'elegi', t: 'Elegí qué pasar y esperá', d: deIphone ? 'Contactos, fotos, mensajes y más. Las apps que existen para Android se bajan de nuevo desde Google Play.' : 'Apps, contactos, fotos, mensajes y ajustes. Dejalos enchufados hasta que termine.' }
      ];

      let waTexto;
      if (aIphone) waTexto = deIphone ? 'Si no aparecen los chats, elegí restaurar la copia de iCloud.' : 'Usá el mismo número para terminar de pasar los chats que mandaste con Trasladar a iOS.';
      else waTexto = deIphone ? 'Si los chats no se pasaron en la configuración, fijate en la ayuda de WhatsApp cómo pasarlos de iPhone a Android.' : 'Si no aparecen los chats, elegí restaurar la copia de Google Drive (o usá “Transferir chats”, en Ajustes › Chats).';
      const despues = [
        { id: 'chip', t: 'Pasá el chip', d: 'Poné el chip (SIM) en el nuevo. Si usás eSIM, cada compañía tiene su forma de pasarla: consultala.' },
        { id: 'wa2', t: 'Abrí WhatsApp con tu número', d: waTexto },
        { id: 'revisa', t: 'Revisá que esté todo', d: 'Fotos, contactos y chats, antes de borrar nada del celu viejo.' },
        { id: 'viejo', t: 'Si vas a dar o vender el viejo', d: deIphone ? 'Apagá “Buscar mi iPhone”, cerrá sesión de tu cuenta de Apple y borralo de fábrica (Configuración › General › Transferir o restablecer el iPhone).' : 'Cerrá sesión de tu cuenta de Google y borralo de fábrica (buscá “restablecer” en Ajustes).' },
        { id: 'proba', t: 'Probalo de punta a punta', d: 'Pantalla, táctil, sonido, cámaras y más, desde el mismo celu.', link: '#/probador', linkT: 'Abrir “Probá tu celu”' }
      ];
      return [
        { id: 'antes', t: 'Antes de prenderlo', items: antes },
        { id: 'pase', t: 'El pase', items: pase },
        { id: 'despues', t: 'Después', items: despues }
      ];
    }

    // El cable para el pase por cable (solo cuando el nuevo es Android) y los de la tienda que pasan datos según su ficha
    function cable(origen, destino) {
      if (destino === 'iphone') return { sin: true };
      if (origen.puerto === 'm') return { otg: true };
      const lightning = origen.puerto === 'l';
      const busca = lightning ? /usb-?c\s*a\s*lightning|lightning\s*a\s*usb-?c/i : /usb-?c\s*a\s*usb-?c/i;
      const lista = S.productos.filter((x) => {
        if (!x || x.activo === false || x.categoria !== 'cables-adaptadores' || !S.disponible(x)) return false;
        if (!busca.test(spec(x, 'Conectores'))) return false;
        const texto = JSON.stringify(x.especificaciones || {}) + ' ' + (x.descripcion || '');
        return /datos|archivos/i.test(texto);
      }).sort((a, b) => (S.aConsultar(a) - S.aConsultar(b)) || (a.precio || 0) - (b.precio || 0)).slice(0, 2);
      return { nombre: lightning ? 'USB-C a Lightning' : 'USB-C a USB-C', lista };
    }

    const ICONO = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect x="2.5" y="4" width="7" height="13" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/><rect x="14.5" y="7" width="7" height="13" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 20.5c3 0 5-1.2 6.2-3.6M12.2 16.6l2 .3.4-2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const COSAS = [
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M4.5 17.5 10 13l3 2.5 3-3 4 4"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="3.6"/><path d="M5 20c.9-3.6 3.7-5.4 7-5.4s6.1 1.8 7 5.4"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/></svg>',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.8"/></svg>'
    ];

    function htmlBase(p) {
      const destino = destinoDe(p);
      const modelo = spec(p, 'Modelo') || NOMBRE_DESTINO[destino];
      return `
        <div class="nv-pasa-cab">
          <span class="nv-pasa-ico">${ICONO}</span>
          <div>
            <h2 id="nv-pasa-t">Pasá todo a tu celu nuevo</h2>
            <p>Fotos, contactos, WhatsApp y apps: los pasos según de qué celu venís.</p>
          </div>
        </div>
        <div class="nv-pasa-escena" aria-hidden="true">
          <div class="nv-pasa-cel nv-pasa-viejo"><small>Tu celu</small><b class="nv-pasa-so">¿Cuál?</b></div>
          <div class="nv-pasa-camino">${COSAS.map((c, i) => `<span class="nv-pasa-cosa" style="--i:${i}">${c}</span>`).join('')}<i class="nv-pasa-riel"></i></div>
          <div class="nv-pasa-cel nv-pasa-nuevo"><small>Nuevo</small><b>${esc(modelo)}</b><span class="nv-pasa-pc">0%</span></div>
        </div>
        <fieldset class="nv-pasa-origen">
          <legend>¿De qué celu venís?</legend>
          <div>${ORIGENES.map((o) => `<label><input type="radio" name="nv-pasa-o" value="${o.id}"><span><b>${esc(o.t)}</b><small>${esc(o.d)}</small></span></label>`).join('')}</div>
        </fieldset>
        <div class="nv-pasa-cuerpo" aria-live="polite"></div>`;
    }

    function itemsHTML(etapa, hechos) {
      return etapa.items.map((it) => {
        const id = etapa.id + '-' + it.id;
        return `<li class="nv-pasa-item${hechos.indexOf(id) !== -1 ? ' nv-pasa-ok' : ''}">
            <label><input type="checkbox" data-paso="${esc(id)}"${hechos.indexOf(id) !== -1 ? ' checked' : ''}><span class="nv-pasa-tilde" aria-hidden="true"></span>
              <span class="nv-pasa-txt"><b>${esc(it.t)}</b><small>${esc(it.d)}</small></span></label>
            ${it.link ? `<a class="nv-pasa-link" href="${esc(it.link)}">${esc(it.linkT)}</a>` : ''}
          </li>`;
      }).join('');
    }

    function cableHTML(c) {
      if (c.sin) return '<p class="nv-pasa-cable nv-pasa-cable-sin"><b>No hace falta cable:</b> al iPhone se pasa por WiFi.</p>';
      if (c.otg) return '<p class="nv-pasa-cable"><b>¿Por cable?</b> Con micro USB hace falta un adaptador OTG (de tipo C a USB) más el cable de tu celu viejo. Es más simple sin cable, por WiFi. <a href="#/c/cables-adaptadores?sub=adaptadores">Ver adaptadores</a></p>';
      const filas = c.lista.map((x) => `
          <li>
            <a class="nv-pasa-prod" href="#/p/${encodeURIComponent(x.id)}"><span class="nv-pasa-foto">${window.Art ? window.Art.producto(x) : ''}</span><span class="nv-pasa-pnom">${esc(x.nombre)}</span></a>
            ${S.aConsultar(x) ? `<a class="nv-pasa-agregar" href="${esc(S.whatsapp(S.textoConsulta(x)))}" target="_blank" rel="noopener">Consultar</a>`
              : `<span class="nv-pasa-precio">${esc(U.plata(x.precio))}</span><button type="button" class="nv-pasa-agregar" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button>`}
          </li>`).join('');
      return `<div class="nv-pasa-cable"><p><b>¿Por cable?</b> Va más rápido. Necesitás uno <b>${esc(c.nombre)}</b> que pase datos, no solo carga.</p>${filas ? `<ul>${filas}</ul><p class="nv-pasa-chico">${c.lista.length === 1 ? 'Según su ficha, pasa datos.' : 'Según sus fichas, pasan datos.'}</p>` : ''}</div>`;
    }

    function pintar(caja, p) {
      const destino = destinoDe(p);
      const origen = ORIGENES.find((o) => o.id === estado.origen);
      caja.querySelectorAll('input[name="nv-pasa-o"]').forEach((i) => (i.checked = i.value === estado.origen));
      caja.querySelector('.nv-pasa-so').textContent = origen ? (origen.so === 'iphone' ? 'iPhone' : 'Android') : '¿Cuál?';
      const cuerpo = caja.querySelector('.nv-pasa-cuerpo');
      if (!origen) {
        caja.classList.remove('nv-pasa-elegido');
        caja.querySelector('.nv-pasa-pc').textContent = '0%';
        cuerpo.innerHTML = '<p class="nv-pasa-elegi">Elegí de qué celu venís y te mostramos los pasos.</p>';
        return;
      }
      caja.classList.add('nv-pasa-elegido');
      const ruta = origen.so + '>' + destino;
      const hechos = Array.isArray(estado.hechos[ruta]) ? estado.hechos[ruta] : [];
      const etapas = pasos(origen, destino);
      const total = etapas.reduce((n, e) => n + e.items.length, 0);
      const listos = etapas.reduce((n, e) => n + e.items.filter((it) => hechos.indexOf(e.id + '-' + it.id) !== -1).length, 0);
      const pc = Math.round((listos / total) * 100);
      caja.querySelector('.nv-pasa-pc').textContent = pc === 100 ? '¡Listo!' : pc + '%';
      caja.classList.toggle('nv-pasa-fin', pc === 100);
      const abierta = etapas.findIndex((e) => e.items.some((it) => hechos.indexOf(e.id + '-' + it.id) === -1));
      const metodo = destino === 'iphone' ? (origen.so === 'iphone' ? 'con Inicio rápido, sin cable' : 'con la app Trasladar a iOS, por WiFi')
        : destino === 'samsung' ? 'con Smart Switch, con cable o sin cable' : 'desde la configuración del celu, con cable o sin cable';
      cuerpo.innerHTML = `
        <p class="nv-pasa-ruta">De <b>${origen.so === 'iphone' ? 'iPhone' : 'Android'}</b> a <b>${esc(NOMBRE_DESTINO[destino])}</b>: ${esc(metodo)}.</p>
        <div class="nv-pasa-avance"><span>Listo: <b>${listos}</b> de ${total}</span><span class="nv-pasa-barra"><i style="width:${pc}%"></i></span></div>
        <ol class="nv-pasa-etapas">${etapas.map((e, k) => {
          const n = e.items.filter((it) => hechos.indexOf(e.id + '-' + it.id) !== -1).length;
          return `<li><details class="nv-pasa-etapa${n === e.items.length ? ' nv-pasa-etapa-ok' : ''}" data-etapa="${e.id}"${k === abierta ? ' open' : ''}>
            <summary><span class="nv-pasa-num" aria-hidden="true">${k + 1}</span><span class="nv-pasa-et">${esc(e.t)}</span><span class="nv-pasa-cuenta">${n}/${e.items.length}</span></summary>
            <ul>${itemsHTML(e, hechos)}</ul>
            ${e.id === 'pase' ? cableHTML(cable(origen, destino)) : ''}
          </details></li>`;
        }).join('')}</ol>
        <p class="nv-pasa-nota">Los nombres de los menús cambian según la marca y la versión del sistema. Si te trabás, <a href="${esc(S.whatsapp(`Hola ${S.config.tienda.nombre}! Quiero ayuda para pasar mis cosas al ${p.nombre}.`))}" target="_blank" rel="noopener">escribinos por WhatsApp</a> y te damos una mano.</p>`;
    }

    function montar(vista, id) {
      const p = S.producto(id);
      if (!p || p.categoria !== 'celulares') return;
      if (vista.querySelector('.nv-pasa')) return;
      const det = vista.querySelector('.ficha-detalles');
      if (!det) return;
      estado = leer();

      const caja = document.createElement('section');
      caja.className = 'nv-pasa';
      caja.setAttribute('aria-labelledby', 'nv-pasa-t');
      caja.innerHTML = htmlBase(p);
      const mem = det.querySelector(':scope > .nv-mem');
      const specs = det.querySelector('.specs');
      const ref = mem || (specs ? specs.closest('section') : null);
      if (ref && ref.parentNode === det) det.insertBefore(caja, ref.nextSibling);
      else det.appendChild(caja);
      if (reducir()) caja.classList.add('nv-pasa-quieta');
      pintar(caja, p);

      caja.addEventListener('change', (e) => {
        const t = e.target;
        if (t.name === 'nv-pasa-o') {
          estado.origen = t.value; guardar(); pintar(caja, p);
          const r = caja.querySelector('.nv-pasa-ruta');
          if (r && !reducir() && r.getBoundingClientRect().top > window.innerHeight - 60) r.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        if (t.dataset && t.dataset.paso) {
          const origen = ORIGENES.find((o) => o.id === estado.origen);
          if (!origen) return;
          const ruta = origen.so + '>' + destinoDe(p);
          const lista = Array.isArray(estado.hechos[ruta]) ? estado.hechos[ruta].slice() : [];
          const i = lista.indexOf(t.dataset.paso);
          if (t.checked && i === -1) lista.push(t.dataset.paso);
          if (!t.checked && i !== -1) lista.splice(i, 1);
          estado.hechos[ruta] = lista; guardar();
          // Actualiza sin redibujar todo (para no perder el foco ni cerrar la etapa)
          t.closest('.nv-pasa-item').classList.toggle('nv-pasa-ok', t.checked);
          const etapas = [...caja.querySelectorAll('.nv-pasa-etapa')];
          let total = 0, listos = 0;
          etapas.forEach((d) => {
            const cs = [...d.querySelectorAll('input[data-paso]')], n = cs.filter((c) => c.checked).length;
            total += cs.length; listos += n;
            d.querySelector('.nv-pasa-cuenta').textContent = `${n}/${cs.length}`;
            d.classList.toggle('nv-pasa-etapa-ok', n === cs.length);
          });
          const pc = Math.round((listos / total) * 100);
          caja.querySelector('.nv-pasa-avance b').textContent = String(listos);
          caja.querySelector('.nv-pasa-barra i').style.width = pc + '%';
          caja.querySelector('.nv-pasa-pc').textContent = pc === 100 ? '¡Listo!' : pc + '%';
          caja.classList.toggle('nv-pasa-fin', pc === 100);
        }
      });
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos['pasar-todo'] = {
      vista(d) {
        try {
          const partes = (d && d.partes) || [];
          if (partes[0] !== 'p' || !d.vista) return;
          montar(d.vista, partes[1]);
        } catch (err) { console.warn('Pasá todo a tu celu nuevo:', err); }
      }
    };
  } catch (err) { console.warn('Pasá todo a tu celu nuevo:', err); }
})();
