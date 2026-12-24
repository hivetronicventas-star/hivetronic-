/* novedades/preguntas.js — 2026-12-24 — "Preguntas": preguntale a la ficha.
   Idea tomada de Mercado Libre (mercadolibre.com.ar: cada publicación tiene su sección de Preguntas, donde
   escribís tu duda y ves la respuesta ahí mismo, debajo de las características).
   Acá la respuesta sale al toque y SOLO de datos reales: las características y la descripción de la ficha,
   el precio y el stock de hoy, y los envíos, retiros y pagos de la configuración de la tienda. La pantallita
   muestra en qué partes de la ficha buscó y cuáles usó. Si la ficha no lo dice, no se inventa nada: te arma
   el mensaje para mandarle la pregunta a Hivetronic por WhatsApp. No se guarda nada. */
(function () {
  'use strict';
  try {
    const S = window.Store, U = window.U;
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const norm = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[¿?¡!.,;:()"'«»]/g, ' ').replace(/\s+/g, ' ').trim();
    const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

    // Temas: qué palabras de la pregunta llevan a qué datos de la ficha (claves de Características y palabras de la descripción)
    const TEMAS = [
      { id: 'bateria', q: /bateri|dura\b|duran|duracion|autonomi|horas|mah\b/, k: /bater|duraci|autonom|^capacidad$|condici/, d: /bateri|horas|autonomi|duraci|mah\b/ },
      { id: 'color', q: /\bcolou?r|colores|negro|blanco|rojo|azul|rosa|gris|verde|violeta|lila|celeste|beige/, k: /^colou?r|colores|terminaci/, d: /colou?r/ },
      { id: 'conexion', q: /bluetooth|inalambric|wi ?fi|conexion|conecta|vincul|sin cable/, k: /conexi|bluetooth|wi-?fi|inal|app/, d: /bluetooth|inalambric|wi-?fi|se conecta/ },
      { id: 'agua', q: /agua|moja|lluvia|ducha|pileta|\bipx?\d|sumerg|transpira/, k: /agua|^ip|resisten/, d: /agua|ipx?\d|lluvia/ },
      { id: 'incluye', q: /incluye|\btrae\b|viene con|que viene|\bcaja\b|accesorio|cable incluido/, k: /incluye|estuche|^extras?$|cantidad|accesorio|cables? incorporados|retractil/, d: /incluye|viene con|\btrae\b|en caja/ },
      { id: 'medidas', q: /medida|\bmide\b|tamano|grande|chic[oa]|largo|ancho|\balto\b|metros?\b|\bcm\b/, k: /medida|largo|tama|dimensi/, d: /\bmide\b|metros|\bcm\b|largo/ },
      { id: 'peso', q: /\bpeso\b|\bpesa\b|liviano|pesad/, k: /peso/, d: /\bpesa\b|liviano|\bgramos\b|\d ?g\b|\bkg\b/ },
      { id: 'pantalla', q: /pantalla|pulgada|display/, k: /pantalla/, d: /pantalla|pulgada/ },
      { id: 'potencia', q: /potencia|watts?\b|\d+ ?w\b|fuerte|volumen|suena|sonido|grave/, k: /potencia|watts|graves|sonido|audio|parlante/, d: /potencia|watts|\d+ ?w\b|graves|sonido/ },
      { id: 'memoria', q: /memoria|\bgb\b|\btb\b|almacena|capacidad|espacio|\bram\b/, k: /almacen|capacidad|memoria/, d: /\bgb\b|memoria/ },
      { id: 'llamadas', q: /microfono|\bmic\b|llamad|hablar|manos libres|atender/, k: /micr|manos libres|llamad/, d: /microfono|llamad|manos libres/ },
      { id: 'luces', q: /\bluz\b|luces|\brgb\b|\bled\b|ilumina/, k: /^luce?s?$|^luz|rgb|led|efectos/, d: /luces|\brgb\b|\bled\b/ },
      { id: 'velocidad', q: /velocidad|rapid|mbps|lectura|escritura|\bdpi\b/, k: /velocidad|carga rapida|lectura|escritura|dpi/, d: /velocidad|rapid|mbps/ },
      { id: 'estado', q: /nuevo|usado|seminuevo|estado|condicion|sellad|caja cerrada/, k: /^estado$|condici/, d: /nuevo|seminuevo|usado/ },
      { id: 'marca', q: /\bmarca\b|modelo/, k: /^marca$|^modelo$|^linea$/, d: null },
      { id: 'carga', q: /como se carga|recarga|cargador|se carga|enchuf|pilas?\b|alimenta|\busb\b|tipo c/, k: /^carga$|alimentaci|entrada|conector|puertos?|salidas?/, d: /se carga|recargable|pilas|usb|tipo c/ },
      { id: 'uso', q: /sirve para|para que|funciona con|anda con|compatib|\bps[2345]\b|\bpc\b|notebook|\btele\b|\btv\b|auto\b|xbox|nintendo/, k: /compatib|ideal para|sirve para|^uso$|funciones|montaje/, d: /sirve para|ideal para|compatible|funciona/ },
      { id: 'original', q: /original|oficial|trucho|replica|copia|generic/, k: /^nota$/, d: /oficial|original/ }
    ];
    const TIENDA = [
      { id: 'precio', q: /precio|cuanto (sale|cuesta|esta|vale)|\bcuesta\b|\bvale\b|costo|valor/ },
      { id: 'stock', q: /stock|disponib|quedan?\b|tenes\b|tienen\b|\bhay\b|agotad/ },
      { id: 'envio', q: /envi[oa]|envian|mandan|llega|domicilio|correo|interior|provincia|despach|delivery|demora|tarda/ },
      { id: 'retiro', q: /retir|pasar a buscar|paso a buscar|deposito|\blocal\b|direccion|donde (estan|queda)|encuentro|berazategui|quilmes|bernal|ezpeleta/ },
      { id: 'pago', q: /pag[oa]r?\b|pagos?|tarjeta|transferencia|efectivo|mercado ?pago|cuotas?|debito|credito|alias/ },
      { id: 'devolucion', q: /devol|arrepent|cambiar(lo|la)?\b|cambio/ },
      { id: 'garantia', q: /garantia|falla|defect|se rompe|roto/ },
      { id: 'celu', q: /\bcelu|celular|iphone|samsung|android|motorola|xiaomi|redmi|le sirve a mi|sirve para mi/ }
    ];
    const VACIAS = new Set('que cual cuales como cuanto cuanta cuantos cuantas tiene tienen este esta estos estas para con del los las una uno unos unas por sus hay ese esa eso son esta estan tengo quiero saber puedo puede pueden viene vienen trae sirve hola gracias favor algo mas muy tambien cuando donde porque solo bien'.split(' '));

    // Corta en oraciones (sin cortar "50.000" ni "1,5 m.")
    const frases = (t) => String(t || '').replace(/([.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡«("])/g, '$1\u0001').split('\u0001').map((x) => x.trim()).filter((x) => x.length > 8);
    const reEsc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    function responder(p, pregunta) {
      const q = norm(pregunta);
      const specs = Object.entries(p.especificaciones || {});
      const usados = new Set(), filas = [], tienda = [];
      let desc = [];
      const sumarFila = (k, v) => { if (!filas.some((f) => f[0] === k)) { filas.push([k, v]); usados.add(k); } };

      // 1) Lo de la tienda (precio, stock, envíos, retiro, pagos…)
      TIENDA.forEach((t) => { if (t.q.test(q)) tienda.push(t.id); });
      // "¿hay en rojo?" o "¿tienen garantía?" no son de stock: "hay/tenés/tienen" solos cuentan si no hay otro tema
      const temas = TEMAS.filter((t) => t.q.test(q));
      if (tienda.indexOf('stock') !== -1 && !/stock|disponib|queda|agotad/.test(q) && (temas.length || tienda.length > 1)) tienda.splice(tienda.indexOf('stock'), 1);

      // 2) Temas de la ficha
      temas.forEach((t) => {
        specs.forEach(([k, v]) => { if (t.k.test(norm(k))) sumarFila(k, v); });
        if (t.d) frases(p.descripcion).forEach((f) => { if (t.d.test(norm(f)) && desc.indexOf(f) === -1) desc.push(f); });
      });

      // 3) Palabras sueltas que aparezcan en la ficha
      if (!filas.length && !desc.length && !tienda.length) {
        const palabras = q.split(' ').filter((w) => w.length >= 4 && !VACIAS.has(w)).map((w) => reEsc(w.slice(0, Math.max(4, w.length - 2))));
        if (palabras.length) {
          specs.forEach(([k, v]) => { const t = norm(k + ' ' + v); if (palabras.some((w) => new RegExp('\\b' + w).test(t))) sumarFila(k, v); });
          // Las oraciones con más palabras de la pregunta; si ya hay datos, solo las que coinciden en 2 o más
          const pts = frases(p.descripcion).map((f) => { const t = norm(f); return { f, n: palabras.filter((w) => new RegExp('\\b' + w).test(t)).length }; });
          const max = Math.max(0, ...pts.map((x) => x.n));
          const minimo = filas.length && palabras.length > 1 ? 2 : 1;
          pts.forEach((x) => { if (x.n && x.n === max && x.n >= minimo) desc.push(x.f); });
        }
      }
      desc = desc.slice(0, filas.length ? 1 : 2);
      if (desc.length) usados.add('Descripción');
      return { filas: filas.slice(0, 5), desc, tienda: tienda.slice(0, 2), usados, temas: temas.map((t) => t.id) };
    }

    // Respuestas de la tienda, con los datos de la configuración
    function textoTienda(id, p) {
      const cfg = S.config || {}, ent = cfg.entregas || {}, dep = ent.deposito || {};
      const puntos = (ent.puntosEncuentro || []).filter((x) => x.id !== 'otro').map((x) => x.nombre);
      const lista = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1] : a[0] || '');
      if (id === 'precio') {
        if (S.aConsultar(p)) return { fuente: 'Precio', html: 'El precio de este producto se consulta por WhatsApp.' };
        return { fuente: 'Precio', html: `Hoy sale <strong>${U.plata(p.precio)}</strong>${S.enOferta(p) ? ` (antes ${U.plata(p.precioAnterior)})` : ''}. Es el precio de la tienda de hoy.` };
      }
      if (id === 'stock') {
        if (S.aConsultar(p)) return { fuente: 'Stock', html: 'Escribinos y te confirmamos precio y disponibilidad.' };
        if (!S.disponible(p)) return { fuente: 'Stock', html: 'Ahora está <strong>sin stock</strong>. Escribinos y te avisamos cuando vuelva.' };
        if (p.stock != null) return { fuente: 'Stock', html: `Sí: hay <strong>${p.stock} disponible${p.stock === 1 ? '' : 's'}</strong>.` };
        return { fuente: 'Stock', html: 'Figura <strong>disponible</strong>. Antes de cerrar el pedido te lo confirmamos por WhatsApp.' };
      }
      if (id === 'envio') {
        const z = ((cfg.envio || {}).zonas || [])[0];
        return { fuente: 'Envío y retiro', html: `${/todo el pa[ií]s/i.test((cfg.tienda || {}).aviso || '') ? 'Hacemos envíos a todo el país. ' : ''}${esc(z && z.demora ? z.demora : 'El costo y el plazo te los pasamos por WhatsApp')} según tu código postal. También podés calcularlo en «Cómo te llega».`, ir: '.formas-entrega', irTxt: 'Ir a Cómo te llega' };
      }
      if (id === 'retiro') {
        return { fuente: 'Envío y retiro', html: `${dep.direccion ? `Lo podés retirar sin cargo en el depósito: <strong>${esc(dep.direccion)}</strong>. ${esc(dep.horario || '')}` : ''}${puntos.length ? ` También hay puntos de encuentro en ${esc(lista(puntos))}. ${esc(ent.detalleEncuentro || '')}` : ''}`.trim() };
      }
      if (id === 'pago') {
        const m = ((cfg.pagos || {}).metodos || []).map((x) => `<li><strong>${esc(x.nombre)}:</strong> ${esc(x.detalle || '')}</li>`).join('');
        return m ? { fuente: 'Pagos', html: `Podés pagar con:<ul>${m}</ul>` } : null;
      }
      if (id === 'devolucion') return { fuente: 'Devoluciones', html: 'Si te arrepentís de la compra, usá el <a href="#/arrepentimiento">Botón de arrepentimiento</a>. Para un cambio, escribinos por WhatsApp.' };
      if (id === 'celu') {
        const mc = document.querySelector('#vista .nv-mc');
        return mc && !mc.hidden ? { fuente: 'Tu celu', html: 'Fijate en «¿Le sirve a tu celu?»: elegís tu celu y te dice si le va, con lo que dice la ficha.', ir: '.nv-mc', irTxt: 'Ir a ¿Le sirve a tu celu?' } : null;
      }
      return null; // garantía y lo demás: no hay dato, va por WhatsApp
    }

    function enlaceWa(p, pregunta) {
      const url = location.href.split('#')[0] + '#/p/' + encodeURIComponent(p.id);
      return S.whatsapp(`Hola ${S.config.tienda.nombre}! Tengo una pregunta sobre «${p.nombre}»${S.aConsultar(p) ? '' : ` (${U.plata(p.precio)})`}: ${pregunta.trim()}\n${url}`);
    }

    // Preguntas rápidas: solo las que la ficha (o la tienda) puede contestar
    function rapidas(p) {
      const keys = Object.keys(p.especificaciones || {}).map(norm);
      const tiene = (re) => keys.some((k) => re.test(k));
      const out = [];
      if (tiene(/incluye|estuche|cables? incorporados/)) out.push('¿Qué trae?');
      if (tiene(/^bateria$|duracion|autonomia/)) out.push('¿Cuánto dura la batería?');
      if (tiene(/condicion de bateria/)) out.push('¿Cómo está la batería?');
      if (tiene(/^colou?r|colores/)) out.push('¿Qué colores hay?');
      if (tiene(/conexion|bluetooth/)) out.push('¿Es inalámbrico?');
      if (tiene(/agua/)) out.push('¿Se puede mojar?');
      if (tiene(/medidas|largo/)) out.push('¿Cuánto mide?');
      if (tiene(/potencia/)) out.push('¿Qué potencia tiene?');
      if (tiene(/microfono|manos libres/)) out.push('¿Sirve para llamadas?');
      try { const mc = window.Novedades.modulos['mi-celu']; if (mc && mc.perfil(p)) out.unshift('¿Le sirve a mi celu?'); } catch (e) { /* nada */ }
      return out.slice(0, 3).concat(S.aConsultar(p) ? ['¿Cuánto sale?', '¿Cómo me llega?'] : ['¿Hay stock?', '¿Cómo me llega?', '¿Cómo pago?']);
    }

    function fuentes(p, usados) {
      const ks = Object.keys(p.especificaciones || {});
      const vis = ks.slice(0, 9).concat(ks.slice(9).filter((k) => usados.has(k)));
      return ['Precio', 'Stock', ...vis, 'Descripción', 'Envío y retiro', 'Pagos'];
    }

    // ---------- Pantalla ----------
    let actual = null; // { caja, p, n }
    function montar(vista, id) {
      const p = S.producto(id);
      if (!p || vista.querySelector('.nv-pq')) return;
      const det = vista.querySelector('.ficha-detalles');
      const caja = document.createElement('section');
      caja.className = 'nv-pq';
      caja.setAttribute('aria-labelledby', 'nv-pq-t');
      caja.innerHTML = `
        <div class="nv-pq-cab">
          <h2 id="nv-pq-t">Preguntas</h2>
          <p>Escribí tu duda y te contestamos al toque con lo que dice la ficha. Si no está, se la mandás a ${esc(S.config.tienda.nombre)} por WhatsApp.</p>
        </div>
        <form class="nv-pq-form" novalidate>
          <label for="nv-pq-in" class="visualmente-oculto">Tu pregunta sobre este producto</label>
          <input id="nv-pq-in" type="text" maxlength="160" autocomplete="off" enterkeyhint="send" placeholder="Ej.: ¿Qué trae la caja?">
          <button type="submit" class="nv-pq-enviar">Preguntar</button>
        </form>
        <div class="nv-pq-rapidas" role="group" aria-label="Preguntas rápidas">${rapidas(p).map((t) => `<button type="button" class="nv-pq-chip" data-nv-pq="${esc(t)}">${esc(t)}</button>`).join('')}</div>
        <ol class="nv-pq-chat" aria-live="polite"></ol>`;
      if (det) det.appendChild(caja);
      else { const f = vista.querySelector('.ficha'); if (!f) return; f.insertAdjacentElement('afterend', caja); }
      actual = { caja, p, n: 0 };
      const input = caja.querySelector('#nv-pq-in');
      caja.querySelector('.nv-pq-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const t = input.value.trim();
        if (t.length < 2) { input.focus(); return; }
        preguntar(t); input.value = '';
        try { if (window.matchMedia('(pointer: coarse)').matches) input.blur(); } catch (er) { /* nada */ } // en el celu, que baje el teclado y se vea la respuesta
      });
      caja.addEventListener('click', (e) => {
        const c = e.target.closest('[data-nv-pq]');
        if (c) { preguntar(c.dataset.nvPq); return; }
        const ir = e.target.closest('[data-nv-pq-ir]');
        if (ir) {
          const el = document.querySelector('#vista ' + ir.dataset.nvPqIr);
          if (el) { el.scrollIntoView({ behavior: reducir() ? 'auto' : 'smooth', block: 'start' }); const h = el.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
        }
      });
    }

    function preguntar(texto) {
      const a = actual;
      if (!a || !a.caja.isConnected) return;
      const p = a.p, r = responder(p, texto), chat = a.caja.querySelector('.nv-pq-chat');
      const n = ++a.n;
      const tienda = r.tienda.map((id) => textoTienda(id, p)).filter(Boolean);
      tienda.forEach((t) => r.usados.add(t.fuente));
      const hay = r.filas.length || r.desc.length || tienda.length;
      const quieto = reducir();
      const fs = fuentes(p, r.usados);
      const deDonde = r.filas.length || r.desc.length ? (tienda.length ? 'Según la ficha y la tienda' : 'Según la ficha') : tienda.every((t) => t.fuente === 'Tu celu') ? 'En esta ficha' : 'Según la tienda';
      const wa = enlaceWa(p, texto);
      const li = document.createElement('li');
      li.className = 'nv-pq-par' + (quieto ? '' : ' nv-pq-buscando');
      li.innerHTML = `
        <p class="nv-pq-q"><span class="visualmente-oculto">Tu pregunta: </span>${esc(texto)}</p>
        <div class="nv-pq-a">
          <div class="nv-pq-lee" aria-hidden="true"><span class="nv-pq-lee-t">${hay ? 'Lo encontré en' : 'Busqué en'}</span>${fs.map((f, i) => `<span class="nv-pq-f${r.usados.has(f) ? ' nv-pq-f-si' : ''}" style="--i:${i}">${esc(f)}</span>`).join('')}</div>
          <div class="nv-pq-resp">
            ${hay ? `<p class="nv-pq-fuente">${deDonde}</p>
              ${r.filas.length ? `<dl class="nv-pq-filas">${r.filas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
              ${r.desc.map((f) => `<blockquote class="nv-pq-cita">${esc(f)}</blockquote>`).join('')}
              ${tienda.map((t) => `<div class="nv-pq-tienda"><p>${t.html}</p>${t.ir ? `<button type="button" class="nv-pq-ir" data-nv-pq-ir="${esc(t.ir)}">${esc(t.irTxt)}</button>` : ''}</div>`).join('')}
              ${wa ? `<a class="nv-pq-wa-chico" href="${esc(wa)}" target="_blank" rel="noopener">¿No era eso? Preguntale a ${esc(S.config.tienda.nombre)}</a>` : ''}`
            : `<p class="nv-pq-nada">${r.tienda.indexOf('garantia') !== -1 ? 'La garantía de este producto no figura en la ficha.' : 'Eso no figura en la ficha de este producto.'} Mandale la pregunta a ${esc(S.config.tienda.nombre)} y te responden por WhatsApp.</p>
              ${wa ? `<a class="nv-pq-wa" href="${esc(wa)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20l1.2-3.6A8 8 0 1 1 8.1 19z"/></svg>Preguntar por WhatsApp</a>` : ''}`}
          </div>
        </div>`;
      chat.appendChild(li);
      while (chat.children.length > 3) chat.removeChild(chat.firstElementChild);
      if (!quieto) setTimeout(() => { try { if (n === a.n || li.isConnected) li.classList.remove('nv-pq-buscando'); } catch (e) { /* nada */ } }, 120 + fs.length * 60);
      setTimeout(() => { try { const top = li.getBoundingClientRect().top; if (top > window.innerHeight * 0.55 || top < 60) li.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' }); } catch (e) { /* nada */ } }, 60);
    }

    window.Novedades = window.Novedades || {};
    window.Novedades.modulos = window.Novedades.modulos || {};
    window.Novedades.modulos.preguntas = {
      responder,
      vista(d) {
        try {
          actual = null;
          const partes = (d && d.partes) || [];
          if (partes[0] === 'p' && partes[1] && d.vista) montar(d.vista, partes[1]);
        } catch (err) { console.warn('Preguntas:', err); }
      }
    };
  } catch (err) { console.warn('Preguntas:', err); }
})();
