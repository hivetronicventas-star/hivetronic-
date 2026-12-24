/* novedades/mi-celu.js — 2026-12-24 — "¿Le sirve a tu celu?". Idea de Mercado Libre (compatibilidades de autopartes).
   Elegís tu celu una vez (queda en este navegador) y cables, cargadores, power banks, auriculares con cable,
   adaptadores y pendrives tipo C dicen si le van, con datos reales de la ficha (sin dato, no se muestra nada).
   Ficha: panel con veredicto y los que sí le van. Tarjetas: chip. Listados: barra y "solo los que le van". */
(function () {
  'use strict';
  try {
  const S = window.Store, U = window.U, CLAVE = 'nv-mi-celu';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const reducir = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const SI = 'Le va a tu celu', NO = 'No le va a tu celu';
  const PUERTO = { 'usb-c': 'tipo C', lightning: 'Lightning', 'micro-usb': 'micro USB', jack: 'ficha de 3,5 mm', 'usb-a': 'USB común' };
  const OPCIONES = [
    { id: 'iphone-c', so: 'iphone', puerto: 'usb-c', jack: false, nombre: 'iPhone 15 o más nuevo', det: 'También el 16e. Entrada tipo C' },
    { id: 'iphone-l', so: 'iphone', puerto: 'lightning', jack: false, nombre: 'iPhone 7 al 14', det: 'Y los SE de 2.ª y 3.ª generación. Lightning' },
    { id: 'iphone-lj', so: 'iphone', puerto: 'lightning', jack: true, nombre: 'iPhone 5 al 6s', det: 'Y el SE de 1.ª generación. Lightning' },
    { id: 'android-c', so: 'android', puerto: 'usb-c', jack: null, nombre: 'Android con tipo C', det: 'Ovalada, entra de los dos lados' },
    { id: 'android-m', so: 'android', puerto: 'micro-usb', jack: null, nombre: 'Android con micro USB', det: 'Más chata de un lado, entra de una sola forma' }
  ];

  // ---------- Tu celu ----------
  function celu() {
    const g = U.leer(CLAVE, null), o = g && OPCIONES.find((x) => x.id === g.op);
    if (!o) return null;
    return Object.assign({}, o, { op: o.id, jack: o.jack !== null ? o.jack : typeof g.jack === 'boolean' ? g.jack : null });
  }
  function guardarCelu(cambios) {
    const antes = U.leer(CLAVE, {}) || {}, g = Object.assign({}, antes, cambios);
    if (cambios.op && antes.op !== cambios.op) delete g.jack;
    U.guardar(CLAVE, g);
    refrescar();
  }

  // ---------- Qué puntas tiene cada producto (solo datos de la ficha) ----------
  function puntasEn(txt) {
    const t = norm(txt), out = [];
    if (/lightning/.test(t)) out.push('lightning');
    if (/micro ?usb/.test(t)) out.push('micro-usb');
    if (/usb-?c\b|tipo ?c\b|type ?c\b/.test(t)) out.push('usb-c');
    if (/3[,.]5 ?mm|\bauxiliar\b/.test(t)) out.push('jack');
    if (!out.length && /\busb(-?a)?\b/.test(t)) out.push('usb-a');
    return out;
  }
  const tramos = (txt) => String(txt || '').split(/\s+a\s+/i);
  const deCelu = (txt) => puntasEn(txt).filter((x) => x !== 'usb-a' && x !== 'jack');
  const spec = (p, re) => { const e = p.especificaciones || {}, k = Object.keys(e).find((x) => re.test(x.trim())); return k ? String(e[k]) : ''; };
  const cache = new Map();
  function perfil(p) {
    if (!p) return null;
    if (!cache.has(p.id)) { let r = null; try { r = armar(p); } catch (e) { /* nada */ } cache.set(p.id, r); }
    return cache.get(p.id);
  }
  function armar(p) {
    const nombre = p.nombre || '', n = norm(nombre), cat = p.categoria, sub = p.subcategoria, con = spec(p, /^conectores?$/i);
    if (cat === 'cables-adaptadores') {
      if (/bluetooth|receptor|transmisor|hdmi|\brca\b(?!.*3,5)/.test(n) && !/3,5/.test(con)) return null;
      const txt = con || nombre.replace(/\(.*?\)/g, (m) => (/en 1/.test(n) ? m : '')), tr = tramos(txt);
      if (sub === 'usb' || sub === 'multiples') {
        if (tr.length >= 2) { const puntas = deCelu(tr[tr.length - 1]); return puntas.length ? { tipo: 'cable', puntas, origen: puntasEn(tr[0]).indexOf('usb-c') !== -1 ? 'usb-c' : 'usb-a' } : null; }
        const varias = deCelu(txt);
        return /en 1/.test(n) && varias.length >= 2 ? { tipo: 'cable', puntas: varias, origen: 'usb-a' } : null;
      }
      if ((sub === 'audio-video' || sub === 'adaptadores') && tr.length >= 2) {
        const lado = puntasEn(tr[0]), otro = norm(tr[1]);
        if (lado.length !== 1) return null;
        if (lado[0] === 'jack') return { tipo: 'audio', puntas: ['jack'], destino: /rca/.test(otro) ? 'rca' : 'jack' };
        if (/3[,.]5/.test(otro)) return /hembra/.test(otro) ? { tipo: 'adaptador', puntas: lado } : { tipo: 'audio', puntas: lado, destino: 'jack' };
      }
      return null;
    }
    if (cat === 'cargadores' && sub !== 'notebook') {
      const integ = spec(p, /^cables? (incorporados?|retr[aá]ctiles)$/i), puertos = puertosCargador(p);
      if (integ) { const puntas = deCelu(integ); return puntas.length ? { tipo: 'cargador', integrado: true, puntas, puertos } : null; }
      if (sub === 'powerbank') return null;
      const inc = spec(p, /^incluye$/i);
      let puntas = null;
      if (inc) { if (/solo el cabezal|sin cable/i.test(inc)) puntas = []; else if (/cable/i.test(inc)) { const tr = tramos(inc); if (tr.length >= 2) puntas = deCelu(tr[tr.length - 1]); } }
      else if (/con cable/.test(n)) { const tr = tramos(nombre.split(/con cable/i)[1] || ''); if (tr.length >= 2) puntas = deCelu(tr[tr.length - 1]); }
      if (puntas === null && !puertos.length) return null;
      return { tipo: 'cargador', integrado: false, puntas: puntas || [], sinDato: puntas === null, puertos };
    }
    if (cat === 'auriculares' && sub === 'con-cable') { const c = puntasEn(spec(p, /^conector$/i) || nombre).filter((x) => x !== 'usb-a'); return c.length === 1 ? { tipo: 'auricular', puntas: c } : null; }
    if (cat === 'almacenamiento') { const c = puntasEn(con || nombre).filter((x) => x === 'usb-c' || x === 'lightning'); return c.length ? { tipo: 'pendrive', puntas: c } : null; }
    if (cat === 'relojes' && con) { const c = deCelu(con); return c.length ? { tipo: 'cable', puntas: c, origen: 'usb-a' } : null; }
    return null;
  }
  function puertosCargador(p) {
    const t = norm([spec(p, /^salidas?$/i), spec(p, /^puertos( de carga)?$/i)].join(' ')), out = [];
    if (/usb-?c|tipo ?c/.test(t)) out.push('usb-c');
    if (/usb-?a\b|\busb\b(?!-?c)(?! tipo)/.test(t.replace(/usb-?c|usb tipo c/g, ''))) out.push('usb-a');
    return out;
  }

  // ---------- Veredicto ----------
  const tienda = (f) => S.productos.filter((x) => x && x.activo !== false && S.disponible(x) && !S.aConsultar(x) && f(x, perfil(x))).sort((a, b) => a.precio - b.precio);
  const lista = (ps) => { const t = ps.map((x) => PUERTO[x]); return t.length > 1 ? t.slice(0, -1).join(', ') + ' y ' + t[t.length - 1] : t[0] || ''; };
  const cables = (puerto, extra) => tienda((x, q) => q && q.tipo === 'cable' && x.categoria === 'cables-adaptadores' && q.puntas.indexOf(puerto) !== -1 && (!extra || extra(x, q)));

  function veredicto(p, pf, c) {
    const v = { estado: 'si', titulo: SI, texto: '', puerto: c.puerto, punta: null, sug: [], sugTitulo: '', pregunta: null };
    const no = (texto) => Object.assign(v, { estado: 'no', titulo: NO, texto });
    const varios = pf.tipo === 'auricular' ? ['Se enchufan', 'Tienen', 'los'] : ['Se enchufa', 'Tiene', 'lo'];
    const pj = pf.puntas && (pf.puntas.indexOf(c.puerto) !== -1 ? c.puerto : pf.puntas[0]);
    v.punta = pj || null;

    if ((pf.tipo === 'auricular' || pf.tipo === 'audio') && pj === 'jack') {
      const audio = pf.tipo === 'audio', sin = `Tu ${esc(c.nombre)} no tiene entrada de auriculares`;
      if (c.jack === true) Object.assign(v, { puerto: 'jack', texto: `${varios[0]} en la entrada de auriculares (3,5 mm) de tu celu.` });
      else if (c.jack === null) Object.assign(v, { puerto: 'jack', estado: 'duda', titulo: '¿Tu celu tiene entrada de auriculares?', texto: `${varios[0]} con ficha de 3,5 mm: el agujerito redondo que algunos celulares tienen al lado de la entrada de carga.`, pregunta: { tipo: 'jack' } });
      else if (c.puerto === 'usb-c') Object.assign(v, { estado: 'casi', titulo: 'Le va con un adaptador', chip: 'Con adaptador', texto: `${sin}. Con un adaptador de tipo C a 3,5 mm ${varios[2]} podés usar (te confirmamos que ande con tu modelo).`, sug: tienda((x, q) => q && q.tipo === 'adaptador' && q.puntas[0] === 'usb-c').slice(0, 2), sugTitulo: 'El adaptador para tu celu' });
      else if (c.puerto === 'lightning' && !audio) Object.assign(v, { estado: 'casi', titulo: 'Le va con un adaptador', chip: 'Con adaptador', texto: `${sin}: necesitás un adaptador de Lightning a 3,5 mm. Consultanos si hay.` });
      else if (c.puerto === 'lightning' && pf.destino === 'jack') Object.assign(no(`${sin}. Para el estéreo o el parlante, te conviene un cable Lightning a 3,5 mm.`), { sug: tienda((x, q) => q && q.tipo === 'audio' && q.puntas[0] === 'lightning' && q.destino === 'jack').slice(0, 2), sugTitulo: 'El cable para tu celu' });
      else no(`${sin}: ${audio ? 'este cable sale de una ficha de 3,5 mm' : 'estos usan ficha de 3,5 mm'}.`);
    } else if (pf.tipo === 'auricular' || pf.tipo === 'audio') {
      if (pj === c.puerto) v.texto = `${varios[0]} en la entrada ${PUERTO[pj]} de tu celu.`;
      else {
        no(`${varios[1]} ficha ${PUERTO[pj]} y tu celu usa ${PUERTO[c.puerto]}.`);
        if (pf.tipo === 'auricular' && c.puerto !== 'micro-usb') Object.assign(v, { sug: tienda((x, q) => q && q.tipo === 'auricular' && q.puntas[0] === c.puerto && x.id !== p.id).slice(0, 2), sugTitulo: 'Con cable, para tu celu' });
      }
    } else if (pf.tipo === 'adaptador' || pf.tipo === 'pendrive') {
      const ad = pf.tipo === 'adaptador';
      if (pj === c.puerto) v.texto = ad ? `Lo enchufás en la entrada ${PUERTO[pj]} de tu celu y le conectás auriculares o un cable de 3,5 mm.` : `Se enchufa directo en la entrada ${PUERTO[pj]} de tu celu para pasar fotos y archivos.`;
      else no(`${ad ? 'Se enchufa' : 'Entra'} por ${PUERTO[pj]} y tu celu usa ${PUERTO[c.puerto]}.`);
    } else if (pf.tipo === 'cable') {
      const mas = pf.puntas.length > 1;
      if (pj === c.puerto) v.texto = mas ? `Trae puntas ${lista(pf.puntas)}: usás la ${PUERTO[pj]}, la de tu celu.` : `Termina en ${PUERTO[pj]}, como la entrada de tu celu.`;
      else Object.assign(no(`${mas ? 'Trae puntas' : 'Termina en'} ${lista(pf.puntas)} y tu celu usa ${PUERTO[c.puerto]}.`), { sug: cables(c.puerto, (x) => x.id !== p.id).slice(0, 2), sugTitulo: 'Los que le van a tu celu' });
    } else if (pf.tipo === 'cargador') {
      const varias = pf.puntas.length > 1;
      if (pj === c.puerto) v.texto = pf.integrado ? `Trae ${varias ? 'cables ' + lista(pf.puntas) + ' incorporados' : 'el cable incorporado'}: usás el ${PUERTO[pj]}, el de tu celu.` : `Trae el cable ${PUERTO[pj]} para tu celu.`;
      else if (!pf.puertos.length) { if (pf.sinDato) return null; no(`Trae cable ${lista(pf.puntas)} y tu celu usa ${PUERTO[c.puerto]}.`); }
      else {
        const sug = cables(c.puerto, (x, q) => pf.puertos.indexOf(q.origen) !== -1).slice(0, 2);
        const sale = sug.length ? perfil(sug[0]).origen : pf.puertos[0];
        const viene = pf.sinDato ? 'La ficha no dice si trae cable' : pf.puntas.length ? `${pf.integrado ? 'Sus cables incorporados son' : 'El cable que trae termina en'} ${lista(pf.puntas)}` : 'Viene sin cable';
        Object.assign(v, { estado: 'casi', titulo: pf.sinDato ? 'Te sirve con el cable de tu celu' : 'Te sirve con otro cable', chip: pf.sinDato ? '' : 'Con otro cable', sug, sugTitulo: 'El cable para tu celu',
          texto: `Sirve para cargar tu celu. ${viene}: usalo con un cable ${sale === 'usb-c' ? 'tipo C' : 'USB'} a ${PUERTO[c.puerto]}.` });
      }
    } else return null;
    if (v.chip === undefined) v.chip = v.estado === 'si' ? SI : v.estado === 'no' ? NO : '';
    return v;
  }

  // ---------- Dibujos ----------
  let contactos = '';
  for (let i = 0; i < 5; i++) contactos += `<rect x="${139 + i * 9}" y="58.5" width="5" height="3" rx="1"/>`;
  const R = (x, y, w, h, c) => `<rect${c ? ` class="nv-mc-${c}"` : ''} x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}"/>`;
  const FORMA = {
    'usb-c': [R(128, 50, 64, 20), R(130.5, 52.5, 59, 15, 'metal') + R(140, 58, 40, 4, 'ranura')],
    lightning: [R(131, 53.5, 58, 13), `${R(133, 55.5, 54, 9, 'metal')}<g class="nv-mc-ranura">${contactos}</g>`],
    'micro-usb': ['<path d="M130 52.5h60l-6 15h-48z"/>', '<path class="nv-mc-metal" d="M132.5 54.5h55l-4.6 11h-45.8z"/>' + R(142, 58.5, 36, 3, 'ranura')],
    jack: ['<circle cx="160" cy="60" r="11"/>', '<circle class="nv-mc-metal" cx="160" cy="60" r="8.5"/><circle class="nv-mc-ranura" cx="160" cy="60" r="3.2"/>']
  };
  const SVG = (clase, cont) => `<svg class="nv-mc-svg${clase}" viewBox="0 0 320 120" aria-hidden="true">${cont}</svg>`;
  function dibujo(v) {
    const f = FORMA[v.puerto] || FORMA['usb-c'], pu = v.punta && FORMA[v.punta];
    let parlante = '';
    if (v.puerto !== 'jack') for (let i = 0; i < 6; i++) parlante += `<circle cx="${62 + i * 10}" cy="60" r="2.6"/><circle cx="${208 + i * 10}" cy="60" r="2.6"/>`;
    return SVG('', `<rect class="nv-mc-cuerpo" x="16" y="30" width="288" height="60" rx="30"/><g class="nv-mc-agujero">${parlante}</g><g class="nv-mc-hueco">${f[0]}</g>${pu ? `<g class="nv-mc-enchufe">${pu[1]}</g>` : '<g class="nv-mc-falta"><path d="M160 22v12M160 86v12"/></g>'}`);
  }
  const ICONO = { si: '<path d="M5 12.5l4.2 4.2L19 7"/>', no: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', casi: '<path d="M12 5v14M5 12h14"/>', duda: '<path d="M9.2 9a2.9 2.9 0 1 1 3.9 2.7c-.7.3-1.1.9-1.1 1.6v.7M12 17.6v.4"/>' };
  const RIBETE = { si: 'ENCAJA', no: 'NO ENTRA', casi: 'CON ALGO MÁS', duda: '¿COINCIDE?' };
  const icono = (e, clase) => `<svg${clase ? ` class="${clase}"` : ''} viewBox="0 0 24 24" aria-hidden="true">${ICONO[e]}</svg>`;
  const puerto = (o) => `<svg class="nv-mc-mini" viewBox="0 0 40 24" aria-hidden="true">${o.puerto === 'usb-c' ? '<rect x="6" y="5.5" width="28" height="13" rx="6.5"/><rect class="r" x="11" y="10.8" width="18" height="2.4" rx="1.2"/>' : o.puerto === 'lightning' ? '<rect x="7" y="9.5" width="26" height="5" rx="2.5"/>' : '<path d="M5 7.5h30l-3.5 9h-23z"/><rect class="r" x="11" y="11" width="18" height="2" rx="1"/>'}</svg>`;

  function item(x) {
    const foto = window.Art ? window.Art.producto(x).replace(/\salt="[^"]*"/, ' alt=""') : '', link = '#/p/' + encodeURIComponent(x.id);
    return `<li class="nv-mc-item"><a class="nv-mc-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}</a><span class="nv-mc-item-txt"><a href="${link}">${esc(x.nombre)}</a><strong>${U.plata(x.precio)}</strong></span><button type="button" class="nv-mc-agregar" data-accion="agregar-rapido" data-id="${esc(x.id)}" aria-label="Agregar ${esc(x.nombre)} al carrito">Agregar</button></li>`;
  }
  function selector(c, id) {
    const grupo = (so) => OPCIONES.filter((o) => o.so === so).map((o) => `<button type="button" class="nv-mc-op" data-nv-mc-op="${o.id}" aria-pressed="${!!(c && c.op === o.id)}">${puerto(o)}<span><strong>${esc(o.nombre)}</strong><small>${esc(o.det)}</small></span></button>`).join('');
    return `<div class="nv-mc-elegir" role="group" aria-labelledby="${id}-t"><p class="nv-mc-elegir-t" id="${id}-t">¿Qué celu tenés? <span>Mirá la entrada de carga de abajo: ¿cuál se parece?</span></p>
      <p class="nv-mc-so">iPhone</p><div class="nv-mc-ops">${grupo('iphone')}</div><p class="nv-mc-so">Android</p><div class="nv-mc-ops">${grupo('android')}</div>
      <p class="nv-mc-nota">Queda guardado solo en este celu, sin cuentas. Lo cambiás cuando quieras.</p></div>`;
  }
  const foco = (raiz, sel) => { try { const el = raiz && raiz.querySelector(sel); if (el) { if (!/^(BUTTON|A|INPUT)$/.test(el.tagName)) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); } } catch (e) { /* nada */ } };

  // ---------- Ficha ----------
  let ficha = null; // { caja, p, pf, eligiendo }
  function montarFicha(vista, id) {
    const p = S.producto(id), pf = perfil(p), info = vista.querySelector('.ficha-info');
    if (!pf || !info || vista.querySelector('.nv-mc')) return;
    const caja = document.createElement('section');
    caja.className = 'nv-mc';
    caja.setAttribute('aria-labelledby', 'nv-mc-t');
    const ref = info.querySelector('.nv-aw') || info.querySelector('.formas-entrega');
    ref ? info.insertBefore(caja, ref) : info.appendChild(caja);
    ficha = { caja, p, pf, eligiendo: false };
    pintarFicha(true);
    caja.addEventListener('click', (e) => {
      const op = e.target.closest('[data-nv-mc-op]'), r = e.target.closest('[data-nv-mc-resp]');
      if (op) { ficha.eligiendo = false; guardarCelu({ op: op.dataset.nvMcOp }); foco(caja, '.nv-mc-veredicto'); }
      else if (e.target.closest('[data-nv-mc-cambiar]')) { ficha.eligiendo = true; pintarFicha(false); foco(caja, '.nv-mc-op[aria-pressed="true"], .nv-mc-op'); }
      else if (e.target.closest('[data-nv-mc-volver]')) { ficha.eligiendo = false; pintarFicha(false); foco(caja, '[data-nv-mc-cambiar]'); }
      else if (r) {
        guardarCelu({ jack: r.dataset.nvMcResp === 'si' });
        foco(caja, '.nv-mc-veredicto');
      }
    });
  }

  function pintarFicha(animar) {
    const f = ficha;
    if (!f || !f.caja.isConnected) return;
    const c = celu(), caja = f.caja;
    const cab = `<div class="nv-mc-cab"><h2 id="nv-mc-t">¿Le sirve a tu celu?</h2>${c && !f.eligiendo ? `<button type="button" class="nv-mc-tucelu" data-nv-mc-cambiar aria-label="Tu celu: ${esc(c.nombre)}. Cambiar">${puerto(c)}<span>${esc(c.nombre)}</span><em>Cambiar</em></button>` : ''}</div>`;
    if (!c || f.eligiendo) {
      caja.hidden = false;
      caja.className = 'nv-mc nv-mc-sin';
      caja.innerHTML = cab + `<p class="nv-mc-intro">Elegí tu celu una vez y te decimos si le va, con lo que dice la ficha.</p>${selector(c, 'nv-mc-sel')}${c ? '<button type="button" class="nv-mc-link" data-nv-mc-volver>Dejar el que tenía</button>' : ''}`;
      return;
    }
    const v = veredicto(f.p, f.pf, c);
    caja.hidden = !v;
    if (!v) return;
    const quieto = !animar || reducir();
    caja.className = `nv-mc nv-mc-${v.estado}${quieto ? ' nv-mc-quieto' : ''}`;
    const boton = (val, t) => `<button type="button" class="nv-mc-resp" data-nv-mc-resp="${val}">${t}</button>`;
    const preg = v.pregunta ? `<div class="nv-mc-preg" role="group" aria-label="¿Tu celu tiene entrada de auriculares?">${boton('si', 'Sí, la tiene')}${boton('no', 'No tiene')}</div>` : '';
    const wa = S.whatsapp(`Hola ${S.config.tienda.nombre}! ¿${f.p.nombre} le sirve a mi celu? Tengo un ${c.nombre}.`);
    const rot = v.puerto === 'jack' ? 'TU CELU · ENTRADA DE AURICULARES' : 'ENTRADA DE TU CELU · ' + PUERTO[v.puerto].toUpperCase();
    caja.innerHTML = cab + `<div class="nv-mc-pantalla"><span class="nv-mc-rot nv-mc-rot-a">${esc(rot)}</span>${dibujo(v)}<span class="nv-mc-rot nv-mc-rot-b" aria-hidden="true">${RIBETE[v.estado]}</span></div>
      <div class="nv-mc-veredicto" aria-live="polite">${icono(v.estado, 'nv-mc-icono')}<div><p class="nv-mc-titulo">${v.titulo}</p><p class="nv-mc-texto">${v.texto}</p></div></div>${preg}
      ${v.sug.length ? `<div class="nv-mc-sug"><p class="nv-mc-sug-t">${esc(v.sugTitulo)}</p><ul class="nv-mc-lista" role="list">${v.sug.map(item).join('')}</ul></div>` : ''}
      <p class="nv-mc-pie">Sale de la ficha y de lo que elegiste.${wa ? ` <a href="${esc(wa)}" target="_blank" rel="noopener">¿Dudas? Preguntanos por WhatsApp</a>` : ''}</p>`;
    const anda = () => { try { caja.classList.add('nv-mc-anda'); } catch (e) { /* nada */ } };
    quieto ? anda() : requestAnimationFrame(() => requestAnimationFrame(anda));
  }

  // ---------- Tarjetas ----------
  function chips(raiz) {
    if (!raiz) return;
    const c = celu();
    raiz.querySelectorAll('.tarjeta[data-id]').forEach((t) => {
      try {
        const p = S.producto(t.dataset.id), pf = perfil(p), v = c && pf ? veredicto(p, pf, c) : null, txt = v && v.chip;
        let el = t.querySelector('.nv-mc-chip');
        t.dataset.nvMc = v ? (v.estado === 'no' ? 'no' : v.estado === 'duda' ? 'duda' : 'si') : '';
        if (!txt) { if (el) el.remove(); return; }
        if (el && el.dataset.txt === txt) return;
        const ref = t.querySelector('.tarjeta-compra');
        if (!el) { if (!ref) return; el = document.createElement('p'); ref.before(el); }
        el.dataset.txt = txt;
        el.className = 'nv-mc-chip nv-mc-chip-' + v.estado;
        el.innerHTML = icono(v.estado) + esc(txt);
      } catch (err) { /* una tarjeta rara no frena a las demás */ }
    });
    contar();
  }

  // ---------- Barra de los listados ----------
  const CATS = ['cables-adaptadores', 'cargadores', 'auriculares', 'almacenamiento'];
  let barra = null, solo = false, abierta = false;
  function montarBarra(d) {
    const v = d.vista, pt = d.partes || [], ancla = v.querySelector('.catalogo-cabecera');
    const ok = (pt[0] === 'c' && CATS.indexOf(pt[1]) !== -1) || (pt[0] === 'buscar' && [...v.querySelectorAll('.tarjeta[data-id]')].filter((t) => perfil(S.producto(t.dataset.id))).length >= 3);
    if (!ancla || !ok || v.querySelector('.nv-mc-barra')) return;
    barra = document.createElement('section');
    barra.setAttribute('aria-labelledby', 'nv-mc-bt');
    (v.querySelector('nav.subcats') || ancla).after(barra);
    solo = false; abierta = false;
    pintarBarra();
    barra.addEventListener('click', (e) => {
      const op = e.target.closest('[data-nv-mc-op]');
      if (op) { abierta = false; guardarCelu({ op: op.dataset.nvMcOp }); foco(barra, '[data-nv-mc-cambiar]'); }
      else if (e.target.closest('[data-nv-mc-cambiar]')) { abierta = !abierta; pintarBarra(); if (abierta) foco(barra, '.nv-mc-op'); }
    });
    barra.addEventListener('change', (e) => { if (e.target.matches('[data-nv-mc-solo]')) { solo = e.target.checked; filtrar(); contar(); } });
  }
  function pintarBarra() {
    if (!barra || !barra.isConnected) return;
    const c = celu();
    barra.className = 'nv-mc-barra';
    barra.innerHTML = `<div class="nv-mc-barra-fila"><span class="nv-mc-barra-ico" aria-hidden="true">${puerto(c || OPCIONES[3])}</span>
      <div class="nv-mc-barra-txt"><h2 id="nv-mc-bt">${c ? 'Tu celu: ' + esc(c.nombre) : '¿Le sirve a tu celu?'}</h2><p class="nv-mc-cuenta" aria-live="polite">${c ? '' : 'Elegilo y te marcamos cuáles le van.'}</p></div>
      <button type="button" class="nv-mc-barra-btn" data-nv-mc-cambiar aria-expanded="${abierta}">${abierta ? 'Cerrar' : c ? 'Cambiar' : 'Elegir mi celu'}</button></div>
      ${c && !abierta ? `<label class="nv-mc-solo"><input type="checkbox" data-nv-mc-solo${solo ? ' checked' : ''}><span class="nv-mc-llave" aria-hidden="true"></span>Mostrar solo los que le van</label>` : ''}${abierta ? selector(c, 'nv-mc-bsel') : ''}`;
    filtrar();
    contar();
  }
  function filtrar() { const v = barra && barra.closest('#vista'); if (v) v.classList.toggle('nv-mc-filtrando', !!(solo && celu())); }
  function contar() {
    const el = barra && barra.isConnected && celu() && barra.querySelector('.nv-mc-cuenta');
    if (!el) return;
    const ts = [...barra.closest('#vista').querySelectorAll('.grilla .tarjeta[data-id]')].filter((t) => t.dataset.nvMc), van = ts.filter((t) => t.dataset.nvMc === 'si').length;
    const txt = !ts.length ? 'En esta lista no hay productos para revisar.' : solo ? `Mostrando ${van} que le ${van === 1 ? 'va' : 'van'}.` : `Le ${van === 1 ? 'va' : 'van'} ${van} de los ${ts.length} que pudimos revisar con la ficha.`;
    if (el.textContent !== txt) el.textContent = txt;
  }

  function refrescar() {
    [() => pintarFicha(true), pintarBarra, () => chips(document.getElementById('vista'))].forEach((fn) => { try { fn(); } catch (e) { console.warn('Mi celu:', e); } });
  }
  // Tarjetas que aparecen después (filtros, filas que se dibujan tarde, carrito que redibuja)
  let obs = null;
  function vigilar(si) {
    const r = document.getElementById('contenido');
    if (si && !obs && r) {
      obs = new MutationObserver(U.debounce(() => { try { chips(document.getElementById('vista')); } catch (e) { /* nada */ } }, 150));
      obs.observe(r, { childList: true, subtree: true });
    } else if (!si && obs) { obs.disconnect(); obs = null; }
  }

  window.Novedades = window.Novedades || {};
  window.Novedades.modulos = window.Novedades.modulos || {};
  window.Novedades.modulos['mi-celu'] = {
    perfil, veredicto, celu,
    vista(d) {
      try {
        if (!d || !d.vista) return;
        const pt = d.partes || [];
        ficha = null; barra = null;
        vigilar(['', 'c', 'buscar', 'todo', 'ofertas', 'p', 'guardados'].indexOf(pt[0] || '') !== -1);
        if (pt[0] === 'p' && pt[1]) montarFicha(d.vista, pt[1]);
        if (pt[0] === 'c' || pt[0] === 'buscar') montarBarra(d);
        chips(d.vista);
      } catch (err) { console.warn('Mi celu:', err); }
    }
  };
  } catch (err) { console.warn('Mi celu:', err); }
})();
