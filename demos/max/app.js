/* Orbe · demo nivel Max. Todo corre en el navegador: catálogo, carrito, cuenta y pedidos se guardan en este dispositivo. */
(() => {
'use strict';
const D = window.ORBE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const plata = n => '$ ' + Math.round(n).toLocaleString('es-AR');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); };
const memoria = new Map();
const leer = (k, d) => { try { const v = localStorage.getItem('orbe-' + k); return v === null ? (memoria.has(k) ? memoria.get(k) : d) : JSON.parse(v); } catch (e) { return memoria.has(k) ? memoria.get(k) : d; } };
const guardar = (k, v) => { memoria.set(k, v); try { localStorage.setItem('orbe-' + k, JSON.stringify(v)); } catch (e) {} };

// ---------- catálogo enriquecido (datos de demo, deterministas) ----------
const ENVIO_GRATIS = 150000;
const CATS = D.categorias;
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const P = D.productos.map(p => {
  const h = hash(p.id);
  const d = h % 100 < 24 ? [10, 15, 20, 25, 30][h % 5] : 0;
  const antes = d ? Math.round(p.p / (1 - d / 100) / 100) * 100 : 0;
  return { ...p, desc: d, antes, val: (38 + h % 12) / 10, ops: 12 + h % 480, vend: 40 + (h >> 3) % 2400, stock: 2 + (h >> 5) % 40,
    nuevo: h % 17 === 0, gratis: p.p >= ENVIO_GRATIS, cuotas6: p.p >= 60000 };
});
const POR = Object.fromEntries(P.map(p => [p.id, p]));
const RELAMPAGO = P.filter(p => p.desc >= 20).sort((a, b) => b.desc - a.desc || b.vend - a.vend).slice(0, 10);
const MARCAS_TOP = ['JBL', 'Xiaomi', 'Logitech', 'Redragon', 'Kingston', 'TP-Link Tapo', 'Philips', 'Netmak', 'Amazon', 'Sony'];

// ---------- estado ----------
let carrito = leer('carrito', []), guardados = leer('guardados', []), favs = leer('favs', []), vistos = leer('vistos', []),
    comparar = [], usuario = leer('usuario', null), pedidos = leer('pedidos', []), cp = leer('cp', ''), preguntas = leer('preguntas', {});
const tema = leer('tema', matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro');
const aplicarTema = t => { document.documentElement.dataset.tema = t; $('#tema').setAttribute('aria-label', t === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'); };
aplicarTema(tema);
$('#tema').onclick = () => { const t = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro'; guardar('tema', t); aplicarTema(t); };

// ---------- utilidades de UI ----------
function toast(txt, link) {
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<span>${txt}</span>${link ? `<a href="${link[1]}">${link[0]}</a>` : ''}`;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3200);
}
function modal(html) { $('#modal').innerHTML = `<button class="cerrar" type="button" data-cerrar aria-label="Cerrar">×</button>${html}`; $('#modal').classList.add('ver'); $('#velo').classList.add('ver'); }
function cerrarModal() { $('#modal').classList.remove('ver'); $('#velo').classList.remove('ver'); $('#filtros')?.classList.remove('ver'); }
const estrellas = v => '★★★★★'.slice(0, Math.round(v)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(v));
const enCuotas = (p, n = 6) => plata(p / n);
function contadores() {
  const n = carrito.reduce((s, l) => s + l.c, 0);
  $('#n-carrito').hidden = !n; $('#n-carrito').textContent = n;
  $('#n-favs').hidden = !favs.length; $('#n-favs').textContent = favs.length;
  $('#txt-cuenta').textContent = usuario ? `Hola, ${usuario.nombre.split(' ')[0]}` : 'Ingresá';
  $('#txt-cp').textContent = cp ? `Enviar a CP ${cp}` : 'Ingresá tu código postal';
}
function fechaEntrega(p, cpx = cp) {
  if (!cpx) return null;
  const n = +cpx; const dias = n >= 1000 && n < 2000 ? 1 : n >= 2000 && n < 3000 ? 2 : 4;
  const d = new Date(); let k = dias + (d.getHours() >= 14 ? 1 : 0);
  while (k > 0) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0) k--; }
  const dia = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  const man = new Date(); man.setDate(man.getDate() + 1);
  return { txt: d.toDateString() === man.toDateString() ? `mañana, ${dia}` : dia, costo: p && p.gratis ? 0 : (n < 2000 ? 4900 : n < 3000 ? 6900 : 9900) };
}

// ---------- tarjeta de producto ----------
function tarjeta(p, o = {}) {
  const fav = favs.includes(p.id);
  return `<article class="tarjeta">
    <div class="etq">${p.desc ? `<span>${p.desc}% OFF</span>` : ''}${p.vend > 2000 ? '<span class="top">Más vendido</span>' : ''}${p.nuevo ? '<span class="nuevo">Nuevo</span>' : ''}</div>
    <button class="corazon" type="button" data-fav="${p.id}" aria-pressed="${fav}" aria-label="${fav ? 'Quitar de' : 'Agregar a'} favoritos"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
    <a class="img" href="#/p/${p.id}"><img src="${p.i}" alt="${esc(p.n)}" loading="lazy" width="300" height="300"></a>
    <div class="cuerpo">
      <span class="marca">${esc(p.m || CAT[p.c]?.n || '')}</span>
      <a href="#/p/${p.id}"><h3>${esc(p.n)}</h3></a>
      <span class="estrellas">${estrellas(p.val)}<small>(${p.ops})</small></span>
      ${p.antes ? `<span class="antes">${plata(p.antes)}</span>` : ''}
      <div class="precio-fila"><span class="precio">${plata(p.p)}</span>${p.desc ? `<span class="desc">${p.desc}% OFF</span>` : ''}</div>
      <span class="cuotas">${p.cuotas6 ? `6 cuotas sin interés de ${enCuotas(p.p, 6)}` : `3 cuotas sin interés de ${enCuotas(p.p, 3)}`}</span>
      ${p.gratis ? '<span class="envio">Envío gratis</span>' : ''}
      ${o.comparar !== false ? `<label class="comparar"><input type="checkbox" data-comp="${p.id}" ${comparar.includes(p.id) ? 'checked' : ''}> Comparar</label>` : ''}
    </div></article>`;
}
const fila = (titulo, prods, link) => prods.length ? `<div class="titulo-sec"><h2>${titulo}</h2>${link ? `<a href="${link}">Ver todo</a>` : ''}</div><div class="fila-prods">${prods.map(p => tarjeta(p, { comparar: false })).join('')}</div>` : '';

// ---------- búsqueda ----------
const SIN = [['auricular', 'auriculares', 'headset', 'audifono', 'audifonos'], ['parlante', 'parlantes', 'bafle', 'speaker'], ['joystick', 'joysticks', 'control', 'mando', 'gamepad'],
  ['reloj', 'relojes', 'smartwatch', 'smartband', 'pulsera'], ['cargador', 'cargadores', 'powerbank', 'bateria'], ['camara', 'camaras', 'seguridad'], ['mouse', 'raton'], ['teclado', 'teclados'], ['pendrive', 'pendrives', 'usb'], ['memoria', 'microsd', 'sd']];
const SINM = new Map(); SIN.forEach(g => g.forEach(w => SINM.set(w, g)));
const INDICE = P.map(p => ({ p, t: norm(`${p.n} ${p.m} ${CAT[p.c]?.n} ${(CAT[p.c]?.subs.find(s => s[0] === p.s) || [])[1] || ''}`).split(/[^a-z0-9ñ.]+/).filter(Boolean) }));
function buscar(q) {
  const toks = norm(q).split(/[^a-z0-9ñ.]+/).filter(w => w.length > 0); if (!toks.length) return [];
  return INDICE.map(({ p, t }) => {
    let s = 0;
    for (const w of toks) {
      const vars = SINM.get(w) || [w]; let m = 0;
      for (const x of t) for (const v of vars) { if (x === v) m = Math.max(m, 3); else if (v.length > 1 && x.startsWith(v)) m = Math.max(m, 2); else if (v.length > 3 && x.includes(v)) m = Math.max(m, 1); }
      if (!m) return null; s += m;
    }
    return { p, s: s + p.vend / 5000 };
  }).filter(Boolean).sort((a, b) => b.s - a.s).map(r => r.p);
}
let sugIdx = -1;
function sugerir() {
  const q = $('#buscar').value.trim(); const box = $('#sugerencias');
  if (q.length < 2) { box.classList.remove('ver'); return; }
  const r = buscar(q).slice(0, 6); const cats = CATS.filter(c => norm(c.n).includes(norm(q))).slice(0, 2);
  box.innerHTML = (cats.length ? `<div class="sug-titulo">Categorías</div>${cats.map(c => `<a class="sug" role="option" href="#/c/${c.id}">${esc(c.n)}</a>`).join('')}` : '')
    + (r.length ? `<div class="sug-titulo">Productos</div>${r.map(p => `<a class="sug" role="option" href="#/p/${p.id}"><img src="${p.i}" alt=""><span>${esc(p.n)}<small>${plata(p.p)}</small></span></a>`).join('')}` : '<div class="sug">Sin coincidencias. Probá con otra palabra.</div>')
    + `<a class="sug" role="option" href="#/buscar?q=${encodeURIComponent(q)}"><b>Ver todos los resultados para “${esc(q)}”</b></a>`;
  box.classList.add('ver'); sugIdx = -1;
}
$('#buscar').addEventListener('input', sugerir);
$('#buscar').addEventListener('keydown', e => {
  const ops = $$('#sugerencias .sug[href]'); if (!ops.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + ops.length) % ops.length; ops.forEach((o, i) => o.classList.toggle('activa', i === sugIdx)); }
  if (e.key === 'Enter' && sugIdx >= 0) { e.preventDefault(); location.hash = ops[sugIdx].getAttribute('href'); $('#sugerencias').classList.remove('ver'); }
  if (e.key === 'Escape') $('#sugerencias').classList.remove('ver');
});
$('#form-buscar').onsubmit = e => { e.preventDefault(); const q = $('#buscar').value.trim(); if (q) location.hash = `#/buscar?q=${encodeURIComponent(q)}`; $('#sugerencias').classList.remove('ver'); };
document.addEventListener('click', e => { if (!e.target.closest('.buscador')) $('#sugerencias').classList.remove('ver'); if (!e.target.closest('#mega, #btn-cats')) { $('#mega').classList.remove('ver'); $('#btn-cats').setAttribute('aria-expanded', 'false'); } });

// ---------- menú de categorías ----------
$('#mega-in').innerHTML = CATS.map(c => `<div><h4><a href="#/c/${c.id}">${esc(c.n)}</a></h4><ul>${c.subs.slice(0, 5).map(([s, n]) => `<li><a href="#/c/${c.id}?sub=${s}">${esc(n)}</a></li>`).join('')}</ul></div>`).join('');
$('#btn-cats').onclick = () => { const v = !$('#mega').classList.contains('ver'); $('#mega').classList.toggle('ver', v); $('#btn-cats').setAttribute('aria-expanded', v); };
$('#mega').addEventListener('click', e => { if (e.target.closest('a')) $('#mega').classList.remove('ver'); });

// ---------- código postal ----------
function pedirCP(despues) {
  modal(`<h2 style="margin-bottom:6px">¿Dónde querés recibir tu compra?</h2><p style="color:var(--gris); margin-bottom:14px">Calculamos costos y fechas de entrega para tu zona.</p>
    <form id="form-cp" style="display:flex; gap:8px; max-width:380px"><input id="in-cp" inputmode="numeric" maxlength="4" placeholder="Código postal (ej. 1884)" value="${esc(cp)}" style="flex:1; border:1.5px solid var(--linea); border-radius:12px; padding:12px; background:var(--sup2)"><button class="btn btn-p">Usar</button></form>`);
  $('#in-cp').focus();
  $('#form-cp').onsubmit = e => { e.preventDefault(); const v = $('#in-cp').value.trim(); if (!/^\d{4}$/.test(v)) { $('#in-cp').style.borderColor = 'var(--coral)'; return; } cp = v; guardar('cp', cp); contadores(); cerrarModal(); toast(`Listo, mostramos entregas para el CP ${cp}`); despues ? despues() : router(); };
}
$('#btn-cp').onclick = () => pedirCP();

// ---------- acciones globales ----------
function agregar(id, c = 1, silencio) {
  const p = POR[id]; const l = carrito.find(x => x.id === id);
  if (l) l.c = Math.min(p.stock, l.c + c); else carrito.push({ id, c: Math.min(p.stock, c) });
  guardar('carrito', carrito); contadores();
  if (!silencio) toast(`Agregaste ${esc(p.n.slice(0, 40))}${p.n.length > 40 ? '…' : ''}`, ['Ver carrito', '#/carrito']);
}
function barraComparar() {
  const b = $('#barra-comp');
  b.classList.toggle('ver', comparar.length > 0);
  b.innerHTML = comparar.length ? `${comparar.map(id => `<img src="${POR[id].i}" alt="${esc(POR[id].n)}">`).join('')}<span style="font-size:14px; font-weight:600">${comparar.length} de 3</span><button class="btn btn-p" type="button" id="ver-comp" ${comparar.length < 2 ? 'disabled' : ''} style="padding:9px 14px">Comparar</button><button class="btn" type="button" id="limpiar-comp" style="color:#fff; padding:9px 10px" aria-label="Quitar comparación">✕</button>` : '';
  if (comparar.length) { $('#ver-comp').onclick = verComparacion; $('#limpiar-comp').onclick = () => { comparar = []; barraComparar(); $$('[data-comp]').forEach(i => i.checked = false); }; }
}
function verComparacion() {
  const ps = comparar.map(id => POR[id]); const min = Math.min(...ps.map(p => p.p)), maxv = Math.max(...ps.map(p => p.val));
  const claves = [...new Set(ps.flatMap(p => Object.keys(p.e || {})))];
  const filaT = (t, f) => `<tr><th>${t}</th>${ps.map(f).join('')}</tr>`;
  modal(`<h2>Comparar productos</h2><div style="overflow-x:auto"><table class="tabla-comp"><tr><th></th>${ps.map(p => `<td><img src="${p.i}" alt=""><a href="#/p/${p.id}" data-cerrar><b style="display:block; margin-top:6px">${esc(p.n)}</b></a></td>`).join('')}</tr>
    ${filaT('Precio', p => `<td class="${p.p === min ? 'mejor' : ''}">${plata(p.p)}${p.p === min ? ' · el más barato' : ''}</td>`)}
    ${filaT('Valoración', p => `<td class="${p.val === maxv ? 'mejor' : ''}">${p.val} ★ (${p.ops})</td>`)}
    ${filaT('Cuotas sin interés', p => `<td>${p.cuotas6 ? 6 : 3} de ${enCuotas(p.p, p.cuotas6 ? 6 : 3)}</td>`)}
    ${filaT('Envío', p => `<td>${p.gratis ? '<span class="mejor">Gratis</span>' : 'Según tu zona'}</td>`)}
    ${claves.map(k => filaT(esc(k), p => `<td>${esc((p.e || {})[k] || '—')}</td>`)).join('')}
    ${filaT('', p => `<td><button class="btn btn-p" type="button" data-agregar="${p.id}">Agregar</button></td>`)}</table></div>`);
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]');
  if (f) { e.preventDefault(); const id = f.dataset.fav; const ya = favs.includes(id); favs = ya ? favs.filter(x => x !== id) : [id, ...favs]; guardar('favs', favs); contadores();
    $$(`[data-fav="${id}"]`).forEach(b => b.setAttribute('aria-pressed', !ya)); toast(ya ? 'Lo sacaste de favoritos' : 'Guardado en favoritos', ya ? null : ['Ver', '#/favoritos']); if (location.hash.startsWith('#/favoritos')) router(); return; }
  const a = e.target.closest('[data-agregar]'); if (a) { agregar(a.dataset.agregar, +(a.dataset.cant || 1)); return; }
  if (e.target.closest('[data-cerrar]') || e.target === $('#velo')) { cerrarModal(); }
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-comp]'); if (!c) return;
  const id = c.dataset.comp;
  if (c.checked) { if (comparar.length >= 3) { c.checked = false; toast('Podés comparar hasta 3 productos'); return; } comparar.push(id); } else comparar = comparar.filter(x => x !== id);
  barraComparar();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarModal(); });
window.addEventListener('scroll', () => $('#arriba').classList.toggle('ver', scrollY > 900), { passive: true });
$('#arriba').onclick = () => scrollTo({ top: 0 });

// ---------- vistas ----------
const app = $('#app');
let relojInt, carruselInt;
function vistaInicio() {
  const slides = [
    { t: 'El sonido que tu juntada necesita', s: 'Parlantes JBL y Xiaomi con hasta 30% OFF y 6 cuotas sin interés.', c: '#2148F5', l: '#/c/parlantes', imgs: ['jbl-xtreme-5', 'parlante-bluetooth-jbl-charge-6'] },
    { t: 'Jugá en otro nivel', s: 'Joysticks, auriculares y mouse gamer. Envío gratis desde $ 150.000.', c: '#7A3DFF', l: '#/c/gaming', imgs: ['auriculares-gamer-razer-blackshark-v3', 'joystick-ps5-dualsense-original'] },
    { t: 'Tu casa, más inteligente', s: 'Alexa, TV Box y cámaras de seguridad con instalación simple.', c: '#00A86B', l: '#/c/tv-hogar', imgs: ['alexa-echo-dot', 'camara-de-seguridad-tapo-c200'] },
  ];
  const vistosP = vistos.map(id => POR[id]).filter(Boolean).slice(0, 10);
  const basadoEn = POR[vistos[0]] || POR[favs[0]];
  const recos = basadoEn ? P.filter(p => p.c === basadoEn.c && p.id !== basadoEn.id).sort((a, b) => b.vend - a.vend).slice(0, 10) : [];
  const bann = (c1, c2, t, s, l, p) => `<a class="banner" href="${l}" style="background:linear-gradient(120deg, ${c1}, ${c2})"><div><h3>${t}</h3><p>${s}</p><span class="btn" style="background:#fff; color:#14182B; padding:9px 16px">Ver más</span></div><img src="img/rec/${p}.webp" alt="" loading="lazy"></a>`;
  app.innerHTML = `
    <section class="carrusel" id="carrusel" aria-roledescription="carrusel">
      <div class="slides" id="slides">${slides.map((s, i) => `<div class="slide" style="background:radial-gradient(120% 140% at 85% 50%, ${s.c}EE, ${s.c})" aria-label="${i + 1} de ${slides.length}">
        <div><span class="chip-of">Hasta 30% OFF</span><h2>${s.t}</h2><p>${s.s}</p><a class="btn" href="${s.l}" style="background:#fff; color:#14182B">Ver productos</a></div>
        <div class="imgs"><img src="img/rec/${s.imgs[0]}.webp" alt="" style="width:66%; height:78%; right:2%; top:8%"><img src="img/rec/${s.imgs[1]}.webp" alt="" style="width:42%; height:50%; left:0; bottom:6%"></div></div>`).join('')}</div>
      <button class="flecha izq" type="button" data-sl="-1" aria-label="Anterior">‹</button><button class="flecha der" type="button" data-sl="1" aria-label="Siguiente">›</button>
      <div class="puntos">${slides.map((_, i) => `<button type="button" data-ir="${i}" aria-label="Ir a ${i + 1}"></button>`).join('')}</div>
    </section>
    <div class="beneficios">
      <div class="beneficio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg><span><b>Envío gratis</b>Desde ${plata(ENVIO_GRATIS)}</span></div>
      <div class="beneficio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/></svg><span><b>Cuotas sin interés</b>Con todas las tarjetas</span></div>
      <div class="beneficio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg><span><b>Compra protegida</b>Devolución en 30 días</span></div>
      <div class="beneficio"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span><b>Llega mañana</b>Comprando antes de las 14 h</span></div>
    </div>
    <div class="cats-circ">${CATS.map(c => { const ej = P.filter(p => p.c === c.id).sort((a, b) => b.vend - a.vend)[0]; return `<a class="cat-c" href="#/c/${c.id}">${ej ? `<img src="${ej.i}" alt="" loading="lazy">` : ''}${esc(c.n)}</a>`; }).join('')}</div>
    <section class="relampago"><div class="cab-r"><h2>⚡ Ofertas relámpago</h2><div class="reloj" aria-label="Tiempo restante">Terminan en <span id="rh">00</span>:<span id="rm">00</span>:<span id="rs">00</span></div></div>
      <div class="fila-prods">${RELAMPAGO.map(p => tarjeta(p, { comparar: false })).join('')}</div></section>
    ${vistosP.length ? fila('Vistos recientemente', vistosP) : ''}
    ${recos.length ? fila(`Porque te interesó ${esc(CAT[basadoEn.c].n.toLowerCase())}`, recos, `#/c/${basadoEn.c}`) : ''}
    <div class="banners">${bann('#14182B', '#7A3DFF', 'Setup gamer completo', 'Mouse, teclados, joysticks y sillas.', '#/c/gaming', 'mouse-gamer-logitech-g203')}${bann('#00A86B', '#00C4A0', 'Cámaras de seguridad', 'Mirá tu casa desde el celular.', '#/c/camaras', 'camara-de-seguridad-exterior-xiaomi-cw300')}</div>
    ${fila('Los más vendidos', [...P].sort((a, b) => b.vend - a.vend).slice(0, 12), '#/buscar?orden=vend')}
    ${fila('Auriculares que la rompen', P.filter(p => p.c === 'auriculares').sort((a, b) => b.val - a.val).slice(0, 12), '#/c/auriculares')}
    <div class="titulo-sec"><h2>Marcas destacadas</h2></div><div class="marcas">${MARCAS_TOP.map(m => `<a href="#/buscar?marca=${encodeURIComponent(m)}">${esc(m)}</a>`).join('')}</div>`;
  // carrusel
  let i = 0; const n = slides.length;
  const ir = k => { i = (k + n) % n; $('#slides').style.transform = `translateX(${-i * 100}%)`; $$('.puntos button').forEach((b, j) => b.classList.toggle('activa', j === i)); };
  ir(0); clearInterval(carruselInt); carruselInt = setInterval(() => ir(i + 1), 5500);
  $('#carrusel').onclick = e => { const s = e.target.closest('[data-sl]'), g = e.target.closest('[data-ir]'); if (s) ir(i + +s.dataset.sl); if (g) ir(+g.dataset.ir); };
  let x0 = null; $('#carrusel').addEventListener('pointerdown', e => x0 = e.clientX); $('#carrusel').addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) ir(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  // reloj de ofertas (hasta la medianoche)
  const tic = () => { const a = new Date(), f = new Date(a); f.setHours(24, 0, 0, 0); let s = Math.max(0, Math.floor((f - a) / 1000)); const h = $('#rh'); if (!h) return clearInterval(relojInt);
    h.textContent = String(Math.floor(s / 3600)).padStart(2, '0'); $('#rm').textContent = String(Math.floor(s % 3600 / 60)).padStart(2, '0'); $('#rs').textContent = String(s % 60).padStart(2, '0'); };
  tic(); clearInterval(relojInt); relojInt = setInterval(tic, 1000);
}
function vistaListado(params) {
  const { cat, sub, q, ofertas, marca, orden: ord } = params;
  let base = q ? buscar(q) : P.slice();
  if (cat) base = base.filter(p => p.c === cat);
  if (ofertas) base = base.filter(p => p.desc);
  const st = vistaListado.st = Object.assign({ marcas: new Set(marca ? [marca] : []), min: '', max: '', gratis: false, oferta: false, sub: sub || '', orden: ord || (q ? 'rel' : 'vend'), pagina: 1, vista: leer('vista', 'grilla') }, vistaListado.st && vistaListado.st.clave === location.hash ? vistaListado.st : {});
  st.clave = location.hash;
  const titulo = q ? `Resultados para “${esc(q)}”` : ofertas ? 'Ofertas' : cat ? esc(CAT[cat]?.n || 'Categoría') : marca ? esc(marca) : 'Todos los productos';
  const pintar = () => {
    const abierto = $('#filtros')?.classList.contains('ver');
    let r = base.filter(p => (!st.sub || p.s === st.sub) && (!st.marcas.size || st.marcas.has(p.m)) && (!st.min || p.p >= +st.min) && (!st.max || p.p <= +st.max) && (!st.gratis || p.gratis) && (!st.oferta || p.desc));
    const ordenes = { rel: null, vend: (a, b) => b.vend - a.vend, menor: (a, b) => a.p - b.p, mayor: (a, b) => b.p - a.p, desc: (a, b) => b.desc - a.desc, val: (a, b) => b.val - a.val };
    if (ordenes[st.orden]) r = [...r].sort(ordenes[st.orden]);
    const POR_PAG = 24, pags = Math.max(1, Math.ceil(r.length / POR_PAG)); st.pagina = Math.min(st.pagina, pags);
    const marcas = [...base.reduce((m, p) => p.m ? m.set(p.m, (m.get(p.m) || 0) + 1) : m, new Map())].sort((a, b) => b[1] - a[1]).slice(0, 12);
    const subs = cat ? CAT[cat].subs.filter(([s]) => base.some(p => p.s === s)) : [];
    const activos = [...st.marcas].map(m => [`Marca: ${m}`, () => st.marcas.delete(m)]).concat(st.sub ? [[`${(subs.find(s => s[0] === st.sub) || [, st.sub])[1]}`, () => st.sub = '']] : [], st.gratis ? [['Envío gratis', () => st.gratis = false]] : [], st.oferta ? [['En oferta', () => st.oferta = false]] : [], (st.min || st.max) ? [[`Precio ${st.min ? plata(st.min) : ''} – ${st.max ? plata(st.max) : ''}`, () => { st.min = ''; st.max = ''; }]] : []);
    app.innerHTML = `<nav class="migas" aria-label="Ubicación"><a href="#/">Inicio</a>›<span>${titulo}</span></nav>
      <div class="listado">
        <aside class="filtros" id="filtros" aria-label="Filtros"><div style="display:flex; justify-content:space-between; align-items:center"><h3>Filtrar</h3><button class="btn btn-l solo-movil" type="button" data-cerrar style="padding:6px 12px">Listo</button></div>
          ${subs.length ? `<div class="f-grupo"><b>Tipo</b>${subs.map(([s, n]) => `<label class="f-op"><input type="radio" name="sub" value="${s}" ${st.sub === s ? 'checked' : ''}> ${esc(n)}<small>${base.filter(p => p.s === s).length}</small></label>`).join('')}<label class="f-op"><input type="radio" name="sub" value="" ${!st.sub ? 'checked' : ''}> Todos</label></div>` : ''}
          <div class="f-grupo"><b>Envío y precio</b><label class="f-op"><input type="checkbox" id="f-gratis" ${st.gratis ? 'checked' : ''}> Envío gratis<small>${base.filter(p => p.gratis).length}</small></label><label class="f-op"><input type="checkbox" id="f-oferta" ${st.oferta ? 'checked' : ''}> En oferta<small>${base.filter(p => p.desc).length}</small></label></div>
          <div class="f-grupo"><b>Precio</b><form class="rango" id="f-rango"><input inputmode="numeric" placeholder="Mínimo" value="${st.min}" aria-label="Precio mínimo"><input inputmode="numeric" placeholder="Máximo" value="${st.max}" aria-label="Precio máximo"><button class="btn btn-s" style="padding:8px 10px" aria-label="Aplicar precio">›</button></form></div>
          ${marcas.length ? `<div class="f-grupo"><b>Marca</b>${marcas.map(([m, n]) => `<label class="f-op"><input type="checkbox" data-marca="${esc(m)}" ${st.marcas.has(m) ? 'checked' : ''}> ${esc(m)}<small>${n}</small></label>`).join('')}</div>` : ''}
        </aside>
        <section>
          <div class="barra-lista"><h1>${titulo} <small>${r.length} resultado${r.length === 1 ? '' : 's'}</small></h1>
            <button class="btn btn-l solo-movil" type="button" id="abrir-filtros" style="padding:9px 14px">Filtros${activos.length ? ` (${activos.length})` : ''}</button>
            <select class="orden" id="orden" aria-label="Ordenar"><option value="rel">Más relevantes</option><option value="vend">Más vendidos</option><option value="menor">Menor precio</option><option value="mayor">Mayor precio</option><option value="desc">Mayor descuento</option><option value="val">Mejor valorados</option></select>
            <button class="vista-btn" type="button" data-vista="grilla" aria-pressed="${st.vista === 'grilla'}" aria-label="Ver en grilla">▦</button><button class="vista-btn" type="button" data-vista="lista" aria-pressed="${st.vista === 'lista'}" aria-label="Ver en lista">☰</button></div>
          ${activos.length ? `<div class="chips-act">${activos.map(([t], k) => `<button type="button" data-quitar="${k}">${esc(t)} ✕</button>`).join('')}</div>` : ''}
          ${r.length ? `<div class="grilla ${st.vista === 'lista' ? 'lista' : ''}">${r.slice((st.pagina - 1) * POR_PAG, st.pagina * POR_PAG).map(p => tarjeta(p)).join('')}</div>` : `<div class="vacio"><h3>No encontramos productos</h3><p>Probá con otras palabras o sacá algún filtro.</p></div>`}
          ${pags > 1 ? `<nav class="paginas" aria-label="Páginas">${Array.from({ length: pags }, (_, k) => `<button type="button" data-pag="${k + 1}" aria-current="${st.pagina === k + 1}">${k + 1}</button>`).join('')}</nav>` : ''}
        </section></div>`;
    $('#orden').value = st.orden;
    $('#orden').onchange = e => { st.orden = e.target.value; pintar(); };
    $$('[data-marca]').forEach(i => i.onchange = () => { i.checked ? st.marcas.add(i.dataset.marca) : st.marcas.delete(i.dataset.marca); st.pagina = 1; pintar(); });
    $$('input[name="sub"]').forEach(i => i.onchange = () => { st.sub = i.value; st.pagina = 1; pintar(); });
    $('#f-gratis').onchange = e => { st.gratis = e.target.checked; st.pagina = 1; pintar(); };
    $('#f-oferta').onchange = e => { st.oferta = e.target.checked; st.pagina = 1; pintar(); };
    $('#f-rango').onsubmit = e => { e.preventDefault(); const [a, b] = $$('#f-rango input'); st.min = a.value.replace(/\D/g, ''); st.max = b.value.replace(/\D/g, ''); st.pagina = 1; pintar(); };
    $$('[data-quitar]').forEach(b => b.onclick = () => { activos[+b.dataset.quitar][1](); pintar(); });
    $$('[data-pag]').forEach(b => b.onclick = () => { st.pagina = +b.dataset.pag; pintar(); scrollTo({ top: 0 }); });
    $$('[data-vista]').forEach(b => b.onclick = () => { st.vista = b.dataset.vista; guardar('vista', st.vista); pintar(); });
    const af = $('#abrir-filtros'); if (af) af.onclick = () => { $('#filtros').classList.add('ver'); $('#velo').classList.add('ver'); };
    if (abierto) $('#filtros').classList.add('ver');
  };
  pintar();
}
function vistaProducto(id) {
  const p = POR[id];
  if (!p) { app.innerHTML = `<div class="vacio"><h2>Ese producto no existe</h2><p><a class="btn btn-p" href="#/">Volver al inicio</a></p></div>`; return; }
  vistos = [id, ...vistos.filter(x => x !== id)].slice(0, 12); guardar('vistos', vistos);
  const c = CAT[p.c]; const sub = c?.subs.find(s => s[0] === p.s);
  const relacionados = P.filter(x => x.c === p.c && x.id !== p.id).sort((a, b) => Math.abs(a.p - p.p) - Math.abs(b.p - p.p)).slice(0, 10);
  const otrasCats = P.filter(x => x.c !== p.c && x.p < p.p * .6).sort((a, b) => b.vend - a.vend);
  const combo = [p, ...otrasCats.filter(x => (hash(x.id + p.id) % 3) === 0).slice(0, 2)];
  const comboTotal = combo.reduce((s, x) => s + x.p, 0);
  const ent = fechaEntrega(p);
  const dist = [5, 4, 3, 2, 1].map(s => { const k = s === 5 ? .58 + (p.val - 4.3) : s === 4 ? .27 : s === 3 ? .09 : s === 2 ? .04 : .02; return [s, Math.max(0, Math.min(.9, k))]; });
  const OPS = [['Mariano', 'Excelente relación precio y calidad. Llegó antes de lo esperado.', 5], ['Lucía', 'Muy bueno, lo uso todos los días. La caja vino impecable.', 5], ['Javier', 'Cumple, aunque esperaba un poco más. Igual lo recomiendo.', 4], ['Sofía', 'Hermoso. Lo compré para regalar y fue un éxito.', 5], ['Diego', 'Anda bien. El envío tardó un día más de lo que decía.', 3]];
  const preg = preguntas[id] || [];
  const especs = Object.entries(p.e || {});
  app.innerHTML = `<nav class="migas" aria-label="Ubicación"><a href="#/">Inicio</a>›<a href="#/c/${p.c}">${esc(c?.n)}</a>${sub ? `›<a href="#/c/${p.c}?sub=${p.s}">${esc(sub[1])}</a>` : ''}</nav>
    <div class="ficha">
      <div><div class="galeria"><div class="etq">${p.desc ? `<span>${p.desc}% OFF</span>` : ''}${p.vend > 2000 ? '<span class="top">Más vendido</span>' : ''}</div>
        <button class="corazon" type="button" data-fav="${p.id}" aria-pressed="${favs.includes(p.id)}" aria-label="Favorito"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
        <div class="principal" id="zoom"><img src="${p.i}" alt="${esc(p.n)}"></div></div>
        <section class="caja"><h2>Comprados juntos</h2><div class="combo">${combo.map((x, k) => `${k ? '<span class="mas">+</span>' : ''}<a class="mini" href="#/p/${x.id}"><img src="${x.i}" alt="" loading="lazy">${esc(x.n.slice(0, 34))}${x.n.length > 34 ? '…' : ''}<br><b>${plata(x.p)}</b></a>`).join('')}
          <div class="total-combo"><span style="color:var(--gris); font-size:13px">Total de los ${combo.length}</span><div class="precio">${plata(comboTotal)}</div><button class="btn btn-s" type="button" id="combo">Agregar los ${combo.length}</button></div></div></section>
        ${especs.length ? `<section class="caja"><h2>Características</h2><table class="specs">${[['Marca', p.m || '—'], ['Categoría', c?.n], ...especs].map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></section>` : ''}
        <section class="caja"><h2>Opiniones del producto</h2><div class="op-resumen"><div class="op-num"><b>${p.val.toFixed(1)}</b><div class="estrellas" style="font-size:18px">${estrellas(p.val)}</div><small style="color:var(--gris)">${p.ops} opiniones</small></div>
          <div>${dist.map(([s, k]) => `<button class="dist" type="button" data-estr="${s}" aria-pressed="false"><span>${s}★</span><i><b style="width:${k * 100}%"></b></i><span>${Math.round(k * p.ops)}</span></button>`).join('')}</div></div>
          <div id="opiniones">${OPS.map(([n, t, s]) => `<div class="op" data-s="${s}"><span class="estrellas">${estrellas(s)}</span><p>${esc(t)}</p><small style="color:var(--gris)">${esc(n)} · compra verificada</small></div>`).join('')}</div></section>
        <section class="caja"><h2>Preguntas y respuestas</h2><form class="form-preg" id="form-preg"><input id="in-preg" placeholder="Escribí tu pregunta…" maxlength="200" aria-label="Tu pregunta"><button class="btn btn-p">Preguntar</button></form>
          <div id="preguntas">${[...preg, { q: '¿Tiene garantía?', a: 'Sí, garantía oficial de 12 meses. Te enviamos la factura con la compra.' }, { q: '¿Hacen envíos a Quilmes?', a: 'Sí, a todo el país. A zona sur llega en 24 a 48 h hábiles.' }].map(x => `<div class="preg"><b>${esc(x.q)}</b><p>${esc(x.a)}</p></div>`).join('')}</div></section>
      </div>
      <aside class="compra">
        <span style="font-size:13px; color:var(--gris)">${p.nuevo ? 'Nuevo · ' : ''}+${p.vend} vendidos</span>
        <h1>${esc(p.n)}</h1>
        <a class="estrellas" href="#opiniones" style="display:inline-block">${estrellas(p.val)}<small>${p.val.toFixed(1)} (${p.ops})</small></a>
        ${p.antes ? `<div class="antes" style="margin-top:8px">${plata(p.antes)}</div>` : ''}
        <div class="precio-fila"><span class="precio">${plata(p.p)}</span>${p.desc ? `<span class="desc">${p.desc}% OFF</span>` : ''}</div>
        <div class="cuotas-caja"><b style="color:var(--verde)">${p.cuotas6 ? 6 : 3} cuotas sin interés de ${enCuotas(p.p, p.cuotas6 ? 6 : 3)}</b><br><span style="color:var(--gris)">${plata(p.p * .9)} con transferencia (10% off)</span><br><button type="button" id="ver-cuotas">Ver medios de pago y cuotas</button></div>
        <div class="entrega-caja">${p.gratis ? '<b style="color:var(--verde)">Envío gratis a todo el país</b><br>' : ''}${ent ? `Llega <b>${ent.txt}</b>${ent.costo ? ` · Envío ${plata(ent.costo)}` : ''} <button type="button" id="cambiar-cp" style="background:none; border:0; color:var(--azul); font-weight:700">Cambiar CP</button>` : `<span>Calculá cuándo te llega</span><form id="form-cp-p"><input id="cp-p" inputmode="numeric" maxlength="4" placeholder="Código postal" aria-label="Código postal"><button class="btn btn-s" style="padding:8px 14px">Calcular</button></form>`}
          <div style="margin-top:6px; color:var(--gris)">Retiro gratis en sucursal: disponible ${new Date().getHours() < 14 ? 'hoy' : 'mañana'}</div></div>
        <div class="stock ${p.stock <= 5 ? 'poco' : ''}">${p.stock <= 5 ? `¡Últimas ${p.stock} unidades!` : 'Stock disponible'}</div>
        <label class="cant-sel">Cantidad <select id="cant">${Array.from({ length: Math.min(p.stock, 6) }, (_, k) => `<option>${k + 1}</option>`).join('')}</select><small style="color:var(--gris)">(${p.stock} disponibles)</small></label>
        <div class="botones-compra"><button class="btn btn-p" type="button" id="comprar-ya">Comprar ahora</button><button class="btn btn-s" type="button" id="agregar-p">Agregar al carrito</button>
          <button class="btn btn-l" type="button" id="compartir">Compartir</button></div>
        <div class="garantias"><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l4 4 10-10"/></svg>Devolución gratis: tenés 30 días desde que lo recibís.</div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l4 4 10-10"/></svg>Compra protegida: si no llega, te devolvemos la plata.</div><div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12l4 4 10-10"/></svg>12 meses de garantía de fábrica.</div></div>
      </aside>
    </div>
    ${fila('Productos relacionados', relacionados, `#/c/${p.c}`)}`;
  const z = $('#zoom'), zi = z.querySelector('img');
  z.addEventListener('mousemove', e => { const r = z.getBoundingClientRect(); zi.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; zi.style.transform = 'scale(1.9)'; });
  z.addEventListener('mouseleave', () => zi.style.transform = '');
  $('#agregar-p').onclick = () => agregar(id, +$('#cant').value);
  $('#comprar-ya').onclick = () => { agregar(id, +$('#cant').value, true); location.hash = '#/checkout'; };
  $('#combo').onclick = () => { combo.forEach(x => agregar(x.id, 1, true)); toast(`Agregaste ${combo.length} productos`, ['Ver carrito', '#/carrito']); };
  $('#compartir').onclick = async () => { const url = location.href; try { if (navigator.share) await navigator.share({ title: p.n, url }); else { await navigator.clipboard.writeText(url); toast('Link copiado'); } } catch (e) {} };
  $('#ver-cuotas').onclick = () => cuotasModal(p.p);
  const fcp = $('#form-cp-p'); if (fcp) fcp.onsubmit = e => { e.preventDefault(); const v = $('#cp-p').value.trim(); if (!/^\d{4}$/.test(v)) { $('#cp-p').style.borderColor = 'var(--coral)'; return; } cp = v; guardar('cp', cp); contadores(); vistaProducto(id); };
  const ccp = $('#cambiar-cp'); if (ccp) ccp.onclick = () => pedirCP(() => vistaProducto(id));
  $$('[data-estr]').forEach(b => b.onclick = () => { const on = b.getAttribute('aria-pressed') !== 'true'; $$('[data-estr]').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', on); $$('#opiniones .op').forEach(o => o.hidden = on && o.dataset.s !== b.dataset.estr); });
  $('#form-preg').onsubmit = e => { e.preventDefault(); const q = $('#in-preg').value.trim(); if (q.length < 5) return; preguntas[id] = [{ q, a: 'Gracias por tu pregunta. Te respondemos en menos de 24 h (demo).' }, ...(preguntas[id] || [])]; guardar('preguntas', preguntas); vistaProducto(id); toast('Pregunta enviada'); };
}
function cuotasModal(monto) {
  const planes = [[1, 0], [3, 0], [6, 0], [9, .18], [12, .28]];
  modal(`<h2>Medios de pago</h2><p style="color:var(--gris)">Precio: ${plata(monto)} · Tasas de ejemplo para la demo.</p>
    <table class="tabla-cuotas">${planes.map(([n, i]) => `<tr><td><b>${n} cuota${n > 1 ? 's' : ''}</b> ${i ? `<small style="color:var(--gris)">CFT ${Math.round(i * 100)}%</small>` : '<small style="color:var(--verde); font-weight:700">sin interés</small>'}</td><td>${n} × ${plata(monto * (1 + i) / n)}</td></tr>`).join('')}
    <tr><td><b>Transferencia</b> <small style="color:var(--verde); font-weight:700">10% off</small></td><td>${plata(monto * .9)}</td></tr><tr><td><b>Billetera virtual</b></td><td>${plata(monto)}</td></tr></table>`);
}
function cuentasCarrito() {
  const items = carrito.map(l => ({ ...l, p: POR[l.id] })).filter(l => l.p);
  const sub = items.reduce((s, l) => s + l.p.p * l.c, 0);
  const ahorro = items.reduce((s, l) => s + (l.p.antes ? (l.p.antes - l.p.p) * l.c : 0), 0);
  const cupon = leer('cupon', ''); const dCupon = cupon === 'ORBE10' ? sub * .1 : 0;
  const ent = fechaEntrega(null); const envio = !items.length ? 0 : (sub >= ENVIO_GRATIS || items.every(l => l.p.gratis)) ? 0 : (ent ? ent.costo : null);
  return { items, sub, ahorro, cupon, dCupon, envio, total: sub - dCupon + (envio || 0) };
}
function vistaCarrito() {
  const k = cuentasCarrito();
  if (!k.items.length && !guardados.length) { app.innerHTML = `<div class="vacio"><h2>Tu carrito está vacío</h2><p style="margin:8px 0 16px">Sumá productos y aprovechá las ofertas relámpago.</p><a class="btn btn-p" href="#/">Descubrir productos</a></div>`; return; }
  const falta = Math.max(0, ENVIO_GRATIS - k.sub);
  app.innerHTML = `<h1 style="font-size:26px; margin-bottom:14px">Carrito</h1><div class="dos-col">
    <div><section class="caja" style="margin-top:0">${k.items.length ? `<div class="barra-envio">${falta ? `Te faltan <b>${plata(falta)}</b> para tener <b>envío gratis</b>.` : '<b style="color:var(--verde)">¡Tenés envío gratis!</b>'}<i><b style="width:${Math.min(100, k.sub / ENVIO_GRATIS * 100)}%"></b></i></div>` : ''}
      ${k.items.map(l => `<div class="item-c"><a href="#/p/${l.id}"><img src="${l.p.i}" alt=""></a><div><a href="#/p/${l.id}"><h3>${esc(l.p.n)}</h3></a>${l.p.gratis ? '<span class="envio">Envío gratis</span>' : ''}
        <div class="acciones-i"><span class="cant"><button type="button" data-c="${l.id}:-1" aria-label="Quitar uno">−</button><span>${l.c}</span><button type="button" data-c="${l.id}:1" aria-label="Agregar uno">+</button></span><button type="button" data-guardar="${l.id}">Guardar para después</button><button type="button" data-borrar="${l.id}">Eliminar</button></div></div>
        <div style="text-align:right"><b style="font-size:18px">${plata(l.p.p * l.c)}</b>${l.p.antes ? `<br><span class="antes">${plata(l.p.antes * l.c)}</span>` : ''}</div></div>`).join('') || '<p style="color:var(--gris)">No hay productos en el carrito.</p>'}</section>
      ${guardados.length ? `<section class="caja"><h2>Guardados para después (${guardados.length})</h2>${guardados.map(id => POR[id]).filter(Boolean).map(p => `<div class="item-c"><img src="${p.i}" alt=""><div><h3>${esc(p.n)}</h3><div class="acciones-i"><button type="button" data-mover="${p.id}">Mover al carrito</button><button type="button" data-sacar="${p.id}">Eliminar</button></div></div><b>${plata(p.p)}</b></div>`).join('')}</section>` : ''}</div>
    <aside class="caja resumen" style="margin-top:0"><h2>Resumen de compra</h2>
      <div class="linea"><span>Productos (${k.items.reduce((s, l) => s + l.c, 0)})</span><span>${plata(k.sub)}</span></div>
      ${k.ahorro ? `<div class="linea verde"><span>Estás ahorrando</span><span>${plata(k.ahorro)}</span></div>` : ''}
      ${k.dCupon ? `<div class="linea verde"><span>Cupón ${k.cupon}</span><span>−${plata(k.dCupon)}</span></div>` : ''}
      <div class="linea"><span>Envío</span><span>${k.envio === 0 ? '<b class="verde">Gratis</b>' : k.envio ? plata(k.envio) : `<button type="button" id="calc-envio" style="background:none; border:0; color:var(--azul); font-weight:700">Calcular</button>`}</span></div>
      <form style="display:flex; gap:6px; margin:10px 0" id="form-cupon"><input id="in-cupon" placeholder="Código de descuento" value="${esc(k.cupon)}" style="flex:1; border:1.5px solid var(--linea); border-radius:10px; padding:9px 12px; background:var(--sup2); text-transform:uppercase" aria-label="Código de descuento"><button class="btn btn-s" style="padding:8px 12px">Aplicar</button></form>
      <small style="color:var(--gris)">Probá con ORBE10</small>
      <div class="linea total"><span>Total</span><span>${plata(k.total)}</span></div>
      <p class="cuotas" style="margin:4px 0 14px">Hasta 6 cuotas sin interés de ${plata(k.total / 6)}</p>
      <button class="btn btn-p" type="button" id="continuar" style="width:100%" ${k.items.length ? '' : 'disabled'}>Continuar compra</button></aside></div>
    ${fila('Te puede interesar', P.filter(p => !carrito.some(l => l.id === p.id) && p.p < 40000).sort((a, b) => b.vend - a.vend).slice(0, 10))}`;
  app.onclick = e => {
    const c = e.target.closest('[data-c]'), b = e.target.closest('[data-borrar]'), g = e.target.closest('[data-guardar]'), m = e.target.closest('[data-mover]'), s = e.target.closest('[data-sacar]');
    if (c) { const [id, d] = c.dataset.c.split(':'); const l = carrito.find(x => x.id === id); l.c = Math.max(1, Math.min(POR[id].stock, l.c + +d)); }
    else if (b) carrito = carrito.filter(x => x.id !== b.dataset.borrar);
    else if (g) { carrito = carrito.filter(x => x.id !== g.dataset.guardar); guardados = [g.dataset.guardar, ...guardados.filter(x => x !== g.dataset.guardar)]; }
    else if (m) { guardados = guardados.filter(x => x !== m.dataset.mover); agregar(m.dataset.mover, 1, true); }
    else if (s) guardados = guardados.filter(x => x !== s.dataset.sacar);
    else return;
    guardar('carrito', carrito); guardar('guardados', guardados); contadores(); vistaCarrito();
  };
  $('#form-cupon').onsubmit = e => { e.preventDefault(); const v = $('#in-cupon').value.trim().toUpperCase(); if (v === 'ORBE10' || !v) { guardar('cupon', v); toast(v ? 'Cupón aplicado: 10% off' : 'Cupón quitado'); } else toast('Ese código no es válido'); vistaCarrito(); };
  const ce = $('#calc-envio'); if (ce) ce.onclick = () => pedirCP(vistaCarrito);
  $('#continuar').onclick = () => location.hash = '#/checkout';
}
// ---------- checkout ----------
let co = leer('co', { paso: 1 });
const luhn = n => { const d = n.replace(/\D/g, ''); let s = 0; for (let i = 0; i < d.length; i++) { let x = +d[d.length - 1 - i]; if (i % 2) { x *= 2; if (x > 9) x -= 9; } s += x; } return d.length >= 13 && s % 10 === 0; };
const marcaTarjeta = n => /^4/.test(n) ? 'VISA' : /^(5[1-5]|2[2-7])/.test(n) ? 'MASTERCARD' : /^3[47]/.test(n) ? 'AMEX' : '';
function vistaCheckout() {
  const k = cuentasCarrito();
  if (!k.items.length) { location.hash = '#/carrito'; return; }
  co.paso = co.paso || 1; guardar('co', co);
  const pasos = `<div class="pasos" aria-label="Paso ${co.paso} de 4">${[1, 2, 3, 4].map(i => `<span class="${i <= co.paso ? 'hecho' : ''}"></span>`).join('')}</div>`;
  const ent = fechaEntrega(null, co.cp || cp);
  const costoEnvio = co.entrega === 'sucursal' ? 0 : (k.sub >= ENVIO_GRATIS || k.items.every(l => l.p.gratis)) ? 0 : (ent ? ent.costo : 0);
  const dTransf = co.pago === 'transferencia' ? (k.sub - k.dCupon) * .1 : 0;
  const total = k.sub - k.dCupon - dTransf + costoEnvio;
  const resumen = `<aside class="caja resumen" style="margin-top:0"><h2>Tu compra</h2>${k.items.map(l => `<div class="linea" style="font-size:14px"><span>${l.c} × ${esc(l.p.n.slice(0, 30))}${l.p.n.length > 30 ? '…' : ''}</span><span>${plata(l.p.p * l.c)}</span></div>`).join('')}
    ${k.dCupon ? `<div class="linea verde"><span>Cupón</span><span>−${plata(k.dCupon)}</span></div>` : ''}${dTransf ? `<div class="linea verde"><span>Transferencia 10% off</span><span>−${plata(dTransf)}</span></div>` : ''}
    <div class="linea"><span>Envío</span><span>${co.paso > 2 ? (costoEnvio ? plata(costoEnvio) : '<b class="verde">Gratis</b>') : '—'}</span></div><div class="linea total"><span>Total</span><span>${plata(total)}</span></div>
    ${co.pago === 'tarjeta' && co.cuotas > 1 ? `<p class="cuotas">${co.cuotas} cuotas de ${plata(total * (1 + ({ 9: .18, 12: .28 }[co.cuotas] || 0)) / co.cuotas)}</p>` : ''}</aside>`;
  let cuerpo = '';
  if (co.paso === 1) cuerpo = `<h2>¿Quién recibe la compra?</h2>${usuario ? '' : `<p style="color:var(--gris); margin-bottom:12px">¿Ya tenés cuenta? <a href="#/cuenta" style="color:var(--azul); font-weight:700">Ingresá</a> o seguí como invitado.</p>`}
    <form id="f1" novalidate><label class="campo">Nombre y apellido<input name="nombre" autocomplete="name" value="${esc(co.nombre || usuario?.nombre || '')}" required><span class="msg">Completá tu nombre</span></label>
    <div class="grid2"><label class="campo">Email<input name="email" type="email" autocomplete="email" value="${esc(co.email || usuario?.email || '')}" required><span class="msg">Revisá el email</span></label>
    <label class="campo">Celular<input name="tel" inputmode="tel" autocomplete="tel" value="${esc(co.tel || '')}" required><span class="msg">Poné un celular válido</span></label></div>
    <label class="campo">DNI<input name="dni" inputmode="numeric" value="${esc(co.dni || '')}" required><span class="msg">El DNI tiene 7 u 8 números</span></label><button class="btn btn-p" style="width:100%">Continuar</button></form>`;
  else if (co.paso === 2) cuerpo = `<h2>¿Cómo querés recibirlo?</h2><form id="f2" novalidate>
    <label class="opcion"><input type="radio" name="entrega" value="domicilio" ${co.entrega !== 'sucursal' ? 'checked' : ''}><span><b>Envío a domicilio</b><small>${ent ? `Llega ${ent.txt}` : 'Ingresá tu código postal'}</small></span><span class="der">${ent ? (k.sub >= ENVIO_GRATIS || k.items.every(l => l.p.gratis) ? 'Gratis' : plata(ent.costo)) : ''}</span></label>
    <label class="opcion"><input type="radio" name="entrega" value="sucursal" ${co.entrega === 'sucursal' ? 'checked' : ''}><span><b>Retiro en sucursal</b><small>Disponible ${new Date().getHours() < 14 ? 'hoy desde las 17 h' : 'mañana desde las 10 h'}</small></span><span class="der">Gratis</span></label>
    <div id="datos-dom"><div class="grid2"><label class="campo">Código postal<input name="cp" inputmode="numeric" maxlength="4" value="${esc(co.cp || cp)}" required><span class="msg">Son 4 números</span></label><label class="campo">Localidad<input name="loc" value="${esc(co.loc || '')}" required><span class="msg">Completá la localidad</span></label></div>
    <label class="campo">Calle y número<input name="dir" autocomplete="street-address" value="${esc(co.dir || '')}" required><span class="msg">Completá la dirección</span></label></div>
    <div id="datos-suc" hidden><label class="campo">Sucursal<select name="suc">${['Quilmes Centro', 'Berazategui', 'Avellaneda', 'Lanús', 'CABA – Microcentro'].map(s => `<option ${co.suc === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div>
    <div style="display:flex; gap:8px"><button type="button" class="btn btn-l" data-volver>Volver</button><button class="btn btn-p" style="flex:1">Continuar</button></div></form>`;
  else if (co.paso === 3) cuerpo = `<h2>¿Cómo querés pagar?</h2><p class="aviso-demo">Página de demostración: no se realiza ningún cobro. Para probar la tarjeta usá 4111 1111 1111 1111.</p><form id="f3" novalidate>
    <label class="opcion"><input type="radio" name="pago" value="tarjeta" ${co.pago !== 'billetera' && co.pago !== 'transferencia' ? 'checked' : ''}><span><b>Tarjeta de crédito o débito</b><small>Hasta 6 cuotas sin interés</small></span></label>
    <div id="datos-tarjeta"><div class="tarjeta-pago"><span class="marca-t" id="t-marca">ORBE PAY</span><span class="num" id="t-num">•••• •••• •••• ••••</span><span id="t-nom" style="font-size:13px; text-transform:uppercase">Nombre en la tarjeta</span></div>
      <label class="campo">Número de tarjeta<input name="num" inputmode="numeric" autocomplete="cc-number" maxlength="19" required><span class="msg">El número no es válido</span></label>
      <label class="campo">Nombre como figura en la tarjeta<input name="tnom" autocomplete="cc-name" required><span class="msg">Completá el nombre</span></label>
      <div class="grid2"><label class="campo">Vencimiento<input name="venc" placeholder="MM/AA" maxlength="5" autocomplete="cc-exp" required><span class="msg">Fecha inválida</span></label><label class="campo">Código de seguridad<input name="cvv" inputmode="numeric" maxlength="4" autocomplete="cc-csc" required><span class="msg">3 o 4 números</span></label></div>
      <label class="campo">Cuotas<select name="cuotas">${[[1, 0], [3, 0], [6, 0], [9, .18], [12, .28]].map(([n, i]) => `<option value="${n}" ${+co.cuotas === n ? 'selected' : ''}>${n} × ${plata(total * (1 + i) / n)}${i ? ` (CFT ${Math.round(i * 100)}%)` : ' sin interés'}</option>`).join('')}</select></label></div>
    <label class="opcion"><input type="radio" name="pago" value="billetera" ${co.pago === 'billetera' ? 'checked' : ''}><span><b>Billetera virtual</b><small>Pagás con el dinero de tu cuenta o QR</small></span></label>
    <label class="opcion"><input type="radio" name="pago" value="transferencia" ${co.pago === 'transferencia' ? 'checked' : ''}><span><b>Transferencia bancaria</b><small>10% de descuento · te enviamos el CBU</small></span><span class="der" style="color:var(--verde)">−10%</span></label>
    <div style="display:flex; gap:8px"><button type="button" class="btn btn-l" data-volver>Volver</button><button class="btn btn-p" style="flex:1">Revisar compra</button></div></form>`;
  else cuerpo = `<h2>Revisá y confirmá</h2><div class="opcion" style="cursor:default"><span><b>Recibe</b><small>${esc(co.nombre)} · ${esc(co.email)} · ${esc(co.tel)}</small></span><button type="button" class="btn btn-l" data-ir-paso="1" style="margin-left:auto; padding:6px 12px">Cambiar</button></div>
    <div class="opcion" style="cursor:default"><span><b>${co.entrega === 'sucursal' ? 'Retiro en sucursal' : 'Envío a domicilio'}</b><small>${co.entrega === 'sucursal' ? esc(co.suc) : `${esc(co.dir)}, ${esc(co.loc)} (CP ${esc(co.cp)})${ent ? ` · llega ${ent.txt}` : ''}`}</small></span><button type="button" class="btn btn-l" data-ir-paso="2" style="margin-left:auto; padding:6px 12px">Cambiar</button></div>
    <div class="opcion" style="cursor:default"><span><b>${{ tarjeta: 'Tarjeta', billetera: 'Billetera virtual', transferencia: 'Transferencia (10% off)' }[co.pago]}</b><small>${co.pago === 'tarjeta' ? `${esc(co.marca || 'Tarjeta')} terminada en ${esc(co.ult4)} · ${co.cuotas} cuota${co.cuotas > 1 ? 's' : ''}` : co.pago === 'transferencia' ? 'Te mandamos los datos por email' : 'Te redirigimos para pagar'}</small></span><button type="button" class="btn btn-l" data-ir-paso="3" style="margin-left:auto; padding:6px 12px">Cambiar</button></div>
    <button class="btn btn-v" type="button" id="confirmar" style="width:100%; padding:16px; font-size:17px">Confirmar compra · ${plata(total)}</button><p style="font-size:12.5px; color:var(--gris); margin-top:8px">Al confirmar aceptás los términos de la demo. No se realiza ningún cobro.</p>`;
  app.innerHTML = `<h1 style="font-size:26px; margin-bottom:14px">Finalizar compra</h1><div class="dos-col"><section class="caja" style="margin-top:0">${pasos}${cuerpo}</section>${resumen}</div>`;
  const ir = n => { co.paso = n; guardar('co', co); vistaCheckout(); scrollTo({ top: 0 }); };
  $$('[data-volver]').forEach(b => b.onclick = () => ir(co.paso - 1));
  $$('[data-ir-paso]').forEach(b => b.onclick = () => ir(+b.dataset.irPaso));
  const validar = (form, reglas) => { let ok = true; for (const [n, f] of Object.entries(reglas)) { const i = form.elements[n]; const bien = f(i.value.trim()); i.closest('.campo').classList.toggle('error', !bien); if (!bien && ok) { i.focus(); ok = false; } } return ok; };
  const f1 = $('#f1'); if (f1) f1.onsubmit = e => { e.preventDefault(); if (!validar(f1, { nombre: v => v.length > 2, email: v => /^\S+@\S+\.\S+$/.test(v), tel: v => v.replace(/\D/g, '').length >= 8, dni: v => /^\d{7,8}$/.test(v.replace(/\./g, '')) })) return;
    ['nombre', 'email', 'tel', 'dni'].forEach(n => co[n] = f1.elements[n].value.trim()); ir(2); };
  const f2 = $('#f2'); if (f2) { const sync = () => { const suc = f2.elements.entrega.value === 'sucursal'; $('#datos-dom').hidden = suc; $('#datos-suc').hidden = !suc; }; sync(); f2.onchange = sync;
    f2.onsubmit = e => { e.preventDefault(); co.entrega = f2.elements.entrega.value;
      if (co.entrega === 'domicilio' && !validar(f2, { cp: v => /^\d{4}$/.test(v), loc: v => v.length > 2, dir: v => v.length > 4 })) return;
      ['cp', 'loc', 'dir', 'suc'].forEach(n => co[n] = f2.elements[n].value.trim()); if (co.entrega === 'domicilio') { cp = co.cp; guardar('cp', cp); contadores(); } ir(3); }; }
  const f3 = $('#f3'); if (f3) {
    const sync = () => { $('#datos-tarjeta').hidden = f3.elements.pago.value !== 'tarjeta'; };
    sync(); f3.addEventListener('change', e => { if (e.target.name === 'pago') { co.pago = f3.elements.pago.value; guardar('co', co); const y = scrollY; vistaCheckout(); scrollTo({ top: y }); } });
    f3.elements.num.oninput = e => { const d = e.target.value.replace(/\D/g, '').slice(0, 16); e.target.value = d.replace(/(.{4})/g, '$1 ').trim(); $('#t-num').textContent = (d + '•'.repeat(16 - d.length)).replace(/(.{4})/g, '$1 ').trim(); $('#t-marca').textContent = marcaTarjeta(d) || 'ORBE PAY'; };
    f3.elements.tnom.oninput = e => $('#t-nom').textContent = e.target.value || 'Nombre en la tarjeta';
    f3.elements.venc.oninput = e => { let d = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; };
    f3.onsubmit = e => { e.preventDefault(); co.pago = f3.elements.pago.value;
      if (co.pago === 'tarjeta') { const hoy = new Date();
        if (!validar(f3, { num: v => luhn(v), tnom: v => v.length > 3, venc: v => { const [m, a] = v.split('/').map(Number); return m >= 1 && m <= 12 && (2000 + a > hoy.getFullYear() || (2000 + a === hoy.getFullYear() && m >= hoy.getMonth() + 1)); }, cvv: v => /^\d{3,4}$/.test(v) })) return;
        const d = f3.elements.num.value.replace(/\D/g, ''); co.ult4 = d.slice(-4); co.marca = marcaTarjeta(d); co.cuotas = +f3.elements.cuotas.value; }
      else co.cuotas = 1;
      ir(4); };
  }
  const conf = $('#confirmar'); if (conf) conf.onclick = () => {
    conf.disabled = true; conf.textContent = 'Procesando…';
    setTimeout(() => {
      const num = 'OR-' + (100000 + Math.floor(Math.random() * 899999));
      const pedido = { num, fecha: Date.now(), items: k.items.map(l => ({ id: l.id, c: l.c, p: l.p.p })), total, entrega: co.entrega, suc: co.suc, dir: co.dir, loc: co.loc, cp: co.cp, pago: co.pago, nombre: co.nombre, email: co.email, llega: ent ? ent.txt : '' };
      pedidos = [pedido, ...pedidos]; guardar('pedidos', pedidos);
      if (usuario) { usuario.puntos = (usuario.puntos || 0) + Math.floor(total / 1000); guardar('usuario', usuario); }
      carrito = []; guardar('carrito', carrito); guardar('cupon', ''); co = { paso: 1, nombre: co.nombre, email: co.email, tel: co.tel, dni: co.dni }; guardar('co', co); contadores();
      location.hash = `#/pedido/${num}`;
    }, 900);
  };
}
function vistaPedido(num) {
  const o = pedidos.find(x => x.num === num);
  if (!o) { app.innerHTML = `<div class="vacio"><h2>No encontramos ese pedido</h2><a class="btn btn-p" href="#/cuenta" style="margin-top:12px">Ver mis compras</a></div>`; return; }
  const min = (Date.now() - o.fecha) / 60000;
  const etapas = [['Compra confirmada', 'Recibimos tu pago', 0], ['Preparando tu pedido', 'Lo estamos embalando', 2], [o.entrega === 'sucursal' ? 'Listo para retirar' : 'En camino', o.entrega === 'sucursal' ? `En ${o.suc}` : 'Salió del centro de distribución', 6], [o.entrega === 'sucursal' ? 'Retirado' : 'Entregado', o.llega ? `Estimado: ${o.llega}` : '', 1e9]];
  const actual = etapas.filter(e => min >= e[2]).length - 1;
  app.innerHTML = `<div class="dos-col"><section class="caja" style="margin-top:0">
    ${min < 1 ? `<div style="background:var(--verde); color:#fff; border-radius:16px; padding:18px; margin-bottom:16px"><b style="font-size:22px; display:block">¡Listo, ${esc(o.nombre.split(' ')[0])}! Tu compra está confirmada.</b>Te enviamos el detalle a ${esc(o.email)}.${usuario ? ` Sumaste ${Math.floor(o.total / 1000)} puntos Orbe.` : ''}</div>` : ''}
    <h2>Pedido ${esc(o.num)}</h2><p style="color:var(--gris)">${new Date(o.fecha).toLocaleString('es-AR')}</p>
    <ul class="seguimiento">${etapas.map((e, i) => `<li class="${i < actual ? 'ok' : i === actual ? 'ahora' : ''}"><i>${i <= actual ? '✓' : ''}</i><span><b>${e[0]}</b><small>${e[1]}</small></span></li>`).join('')}</ul>
    <p style="font-size:13px; color:var(--gris)">El seguimiento de esta demo avanza solo con el paso de los minutos.</p></section>
    <aside class="caja resumen" style="margin-top:0"><h2>Detalle</h2>${o.items.map(l => { const p = POR[l.id]; return `<div class="linea" style="font-size:14px"><span>${l.c} × ${esc(p ? p.n.slice(0, 32) : l.id)}</span><span>${plata(l.p * l.c)}</span></div>`; }).join('')}<div class="linea total"><span>Total</span><span>${plata(o.total)}</span></div>
      <a class="btn btn-s" href="#/" style="width:100%; margin-top:10px">Seguir comprando</a></aside></div>`;
}
function vistaCuenta(seccion = 'compras') {
  if (!usuario) {
    app.innerHTML = `<section class="caja" style="max-width:460px; margin:20px auto"><h1 style="font-size:24px">Ingresá a tu cuenta</h1><p style="color:var(--gris); margin:4px 0 16px">Seguí tus compras, guardá favoritos y sumá puntos. Es una demo: podés usar cualquier dato.</p>
      <form id="f-login" novalidate><label class="campo">Nombre<input name="nombre" autocomplete="name" required><span class="msg">Completá tu nombre</span></label><label class="campo">Email<input name="email" type="email" autocomplete="email" required><span class="msg">Revisá el email</span></label><label class="campo">Contraseña<input name="clave" type="password" autocomplete="new-password" required><span class="msg">Mínimo 6 caracteres</span></label>
      <button class="btn btn-p" style="width:100%">Ingresar</button></form>
      ${pedidos.length ? `<h2 style="font-size:18px; margin-top:22px">Compras hechas como invitado</h2>${pedidos.map(o => `<a class="opcion" href="#/pedido/${o.num}"><span><b>${o.num}</b><small>${new Date(o.fecha).toLocaleDateString('es-AR')} · ${plata(o.total)}</small></span><span class="der">Ver</span></a>`).join('')}` : ''}</section>`;
    $('#f-login').onsubmit = e => { e.preventDefault(); const f = e.target; let ok = true;
      [['nombre', v => v.length > 1], ['email', v => /^\S+@\S+\.\S+$/.test(v)], ['clave', v => v.length >= 6]].forEach(([n, r]) => { const bien = r(f.elements[n].value.trim()); f.elements[n].closest('.campo').classList.toggle('error', !bien); ok = ok && bien; });
      if (!ok) return; usuario = { nombre: f.elements.nombre.value.trim(), email: f.elements.email.value.trim(), puntos: 500 }; guardar('usuario', usuario); contadores(); toast('¡Bienvenido! Te regalamos 500 puntos'); vistaCuenta(); };
    return;
  }
  const secciones = { compras: 'Mis compras', favoritos: 'Favoritos', puntos: 'Puntos Orbe', datos: 'Mis datos' };
  let cuerpo = '';
  if (seccion === 'compras') cuerpo = pedidos.length ? pedidos.map(o => `<a class="opcion" href="#/pedido/${o.num}"><img src="${POR[o.items[0].id]?.i || ''}" alt="" style="width:60px; height:60px; object-fit:contain; background:#fff; border-radius:10px"><span><b>${o.num}</b><small>${new Date(o.fecha).toLocaleDateString('es-AR')} · ${o.items.reduce((s, l) => s + l.c, 0)} producto(s)</small></span><span class="der">${plata(o.total)}</span></a>`).join('') : '<p style="color:var(--gris)">Todavía no hiciste compras.</p>';
  else if (seccion === 'favoritos') cuerpo = favs.length ? `<div class="grilla">${favs.map(id => POR[id]).filter(Boolean).map(p => tarjeta(p, { comparar: false })).join('')}</div>` : '<p style="color:var(--gris)">Tocá el corazón de un producto para guardarlo.</p>';
  else if (seccion === 'puntos') cuerpo = `<div class="puntos-caja"><span>Tenés</span><b>${(usuario.puntos || 0).toLocaleString('es-AR')} puntos</b><span>Equivalen a ${plata((usuario.puntos || 0) * 10)} de descuento en tu próxima compra.</span></div><p style="color:var(--gris); margin-top:12px">Sumás 1 punto cada $ 1.000 de compra.</p>`;
  else cuerpo = `<p><b>Nombre:</b> ${esc(usuario.nombre)}</p><p><b>Email:</b> ${esc(usuario.email)}</p><button class="btn btn-l" type="button" id="salir" style="margin-top:14px">Cerrar sesión</button>`;
  app.innerHTML = `<div class="cuenta-grid"><nav class="menu-cuenta" aria-label="Mi cuenta">${Object.entries(secciones).map(([k, n]) => `<a href="#/cuenta?s=${k}" class="${k === seccion ? 'activo' : ''}">${n}</a>`).join('')}</nav><section class="caja" style="margin-top:0"><h1 style="font-size:24px; margin-bottom:14px">${secciones[seccion]}</h1>${cuerpo}</section></div>`;
  const s = $('#salir'); if (s) s.onclick = () => { usuario = null; guardar('usuario', null); contadores(); vistaCuenta(); };
}
function vistaFavoritos() {
  const fs = favs.map(id => POR[id]).filter(Boolean);
  app.innerHTML = `<h1 style="font-size:26px; margin-bottom:14px">Favoritos</h1>${fs.length ? `<div class="grilla">${fs.map(p => tarjeta(p)).join('')}</div>` : '<div class="vacio"><h2>Todavía no guardaste nada</h2><p>Tocá el corazón de cualquier producto.</p></div>'}`;
}

// ---------- router ----------
function router() {
  clearInterval(carruselInt); app.onclick = null; cerrarModal();
  const [ruta, qs] = (location.hash.slice(1) || '/').split('?'); const params = Object.fromEntries(new URLSearchParams(qs || ''));
  const [, a, b] = ruta.split('/');
  if (!a) vistaInicio();
  else if (a === 'c') vistaListado({ cat: b, sub: params.sub });
  else if (a === 'buscar') { $('#buscar').value = params.q || ''; vistaListado({ q: params.q || '', marca: params.marca, orden: params.orden }); }
  else if (a === 'ofertas') vistaListado({ ofertas: true, orden: 'desc' });
  else if (a === 'p') vistaProducto(decodeURIComponent(b));
  else if (a === 'carrito') vistaCarrito();
  else if (a === 'checkout') vistaCheckout();
  else if (a === 'pedido') vistaPedido(decodeURIComponent(b));
  else if (a === 'cuenta') vistaCuenta(params.s);
  else if (a === 'favoritos') vistaFavoritos();
  else app.innerHTML = `<div class="vacio"><h2>Página no encontrada</h2><a class="btn btn-p" href="#/" style="margin-top:12px">Ir al inicio</a></div>`;
  if (a !== 'buscar') $('#buscar').value = '';
  $('#sugerencias').classList.remove('ver');
  if (!router.primera) scrollTo({ top: 0 }); router.primera = false;
  barraComparar();
}
router.primera = true;
window.addEventListener('hashchange', router);
contadores(); router();
})();
