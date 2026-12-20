/* novedades/amigo-invisible.js — 2026-12-20 — "Amigo invisible" en #/regalos.
   Idea tomada de Best Buy (bestbuy.com: regalos para el "Secret Santa" con tope de precio). A la manera de Hivetronic:
   el sorteo se hace en el celu, cada participante recibe su link por WhatsApp y, al abrirlo, la caja de LEDs se abre,
   dice a quién le regala y muestra ideas REALES de la tienda que entran en el tope. Sin cuentas ni servidores:
   los nombres quedan en el celular de quien organiza y cada link lleva adentro (cifrado simple) solo su resultado.
   Usa window.Novedades.regalos (novedades/regalos.js), que se carga en la misma pantalla. */
(function () {
  'use strict';
  try {
    const N = (window.Novedades = window.Novedades || {});
    N.modulos = N.modulos || {};
    const S = window.Store, U = window.U, esc = U.esc, plata = U.plata;
    const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const TOPES = [5000, 10000, 15000, 20000, 30000];
    const MIN = 3, MAX = 30, CLAVE = 'hivetronic-amigo';
    const REGALO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20"/><path d="M12 7.5C10.5 4 6.5 3.6 6.5 5.6S10 7.5 12 7.5zm0 0c1.5-3.5 5.5-3.9 5.5-1.9S14 7.5 12 7.5z"/></svg>';
    const TILDE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    // ---------- Links: cada uno lleva { d: quién regala, a: a quién, t: tope, g: grupo } ----------
    function cifrar(o) {
      const b = new TextEncoder().encode(JSON.stringify(o));
      let s = '';
      b.forEach((x, i) => { s += String.fromCharCode(x ^ CLAVE.charCodeAt(i % CLAVE.length) ^ ((i * 29) & 255)); });
      return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    function descifrar(c) {
      try {
        c = String(c || '').replace(/-/g, '+').replace(/_/g, '/');
        const s = atob(c + '='.repeat((4 - (c.length % 4)) % 4));
        const b = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) ^ CLAVE.charCodeAt(i % CLAVE.length) ^ ((i * 29) & 255);
        const o = JSON.parse(new TextDecoder().decode(b));
        const ok = (x) => typeof x === 'string' && x.trim() && x.length <= 40;
        if (!o || !ok(o.d) || !ok(o.a) || !(o.t > 0 && o.t <= 1e8)) return null;
        return { d: o.d.trim(), a: o.a.trim(), t: Math.round(o.t), g: typeof o.g === 'string' ? o.g.trim().slice(0, 30) : '' };
      } catch (e) { return null; }
    }
    const link = (par, so) => location.href.split('#')[0] + '#/regalos?amigo=' + cifrar({ d: par[0], a: par[1], t: so.tope, g: so.grupo || undefined });
    const mensaje = (par, so) => `🎁 ¡Hola ${par[0]}! Ya hicimos el sorteo del amigo invisible${so.grupo ? ' (' + so.grupo + ')' : ''}. El tope es ${plata(so.tope)}. Abrí este link para ver a quién le regalás, y no se lo muestres a nadie: ${link(par, so)}`;

    // ---------- Lo que queda guardado en el celu de quien organiza ----------
    const vacio = () => ({ nombres: [], tope: 10000, grupo: '', sorteo: null, enviados: {} });
    let E = vacio();
    try { const g = U.leer('amigo', null); if (g && Array.isArray(g.nombres)) E = Object.assign(vacio(), g); } catch (e) { /* nada */ }
    const guardar = () => { try { U.guardar('amigo', E); } catch (e) { /* nada */ } };
    const azar = (n) => { try { return crypto.getRandomValues(new Uint32Array(1))[0] % n; } catch (e) { return Math.floor(Math.random() * n); } };
    function sortear(nombres) {
      const a = nombres.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = azar(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      const pares = a.map((d, i) => [d, a[(i + 1) % a.length]]); // un solo círculo: nadie se saca a sí mismo
      return nombres.map((n) => pares.find((p) => p[0] === n));
    }

    let sec = null, cuerpo = null, L = null, reloj = 0;
    const parar = () => { clearInterval(reloj); reloj = 0; if (L) { try { L.parar(); } catch (e) { /* nada */ } L = null; } };

    // ---------- Organizar ----------
    function organizar(lugar, saltar) {
      lugar.innerHTML = `<section class="nv-ai" aria-labelledby="nv-ai-t" tabindex="-1">
        <div class="nv-ai-cab"><span class="nv-ai-sello">${REGALO}</span>
          <div><p class="nv-ai-kicker">Amigo invisible</p><h2 id="nv-ai-t">Sorteá el amigo invisible desde el celu</h2></div></div>
        <p class="nv-ai-intro">Anotá quiénes participan y el tope. Después le mandás a cada uno su link por WhatsApp: al abrirlo, solo esa persona ve a quién le regala, con ideas de la tienda que entran en el tope.</p>
        <div class="nv-ai-cuerpo"></div>
      </section>`;
      sec = lugar.querySelector('.nv-ai');
      cuerpo = sec.querySelector('.nv-ai-cuerpo');
      E.sorteo ? verSorteo() : armar();
      sec.addEventListener('click', clic);
      if (saltar) setTimeout(() => { if (!sec || !sec.isConnected) return; sec.scrollIntoView({ block: 'start', behavior: reducir() ? 'auto' : 'smooth' }); sec.focus({ preventScroll: true }); }, 120);
    }

    function armar(foco) {
      const n = E.nombres.length, otro = TOPES.indexOf(E.tope) === -1;
      cuerpo.innerHTML = `<form class="nv-ai-form" novalidate>
        <label class="nv-ai-label" for="nv-ai-nombre">¿Quiénes participan?</label>
        <div class="nv-ai-fila"><input id="nv-ai-nombre" class="nv-ai-input" type="text" maxlength="200" autocomplete="off" autocapitalize="words" enterkeyhint="done" placeholder="Escribí un nombre" aria-describedby="nv-ai-ayuda nv-ai-error">
          <button type="submit" class="nv-ai-sumar">Sumar</button></div>
        <p class="nv-ai-ayuda" id="nv-ai-ayuda">${n ? `${n} de ${MAX} · ` : ''}Mínimo ${MIN} personas. Podés pegar varios nombres separados por coma.</p>
        <p class="nv-ai-error" id="nv-ai-error" role="alert"></p>
        ${n ? `<ul class="nv-ai-nombres" aria-label="Participantes">${E.nombres.map((x, i) => `<li><span>${esc(x)}</span><button type="button" data-ai="sacar" data-i="${i}" aria-label="Sacar a ${esc(x)}">×</button></li>`).join('')}</ul>` : ''}
        <fieldset class="nv-ai-grupo"><legend class="nv-ai-label">Tope del regalo</legend><div class="nv-ai-chips">
          ${TOPES.map((t) => `<label class="nv-ai-chip"><input type="radio" name="tope" value="${t}" ${t === E.tope ? 'checked' : ''}><span>${esc(plata(t))}</span></label>`).join('')}
          <label class="nv-ai-chip"><input type="radio" name="tope" value="otro" ${otro ? 'checked' : ''}><span>Otro</span></label></div>
          <label class="nv-ai-otro" ${otro ? '' : 'hidden'}><span>Tope en pesos</span><input class="nv-ai-input" type="number" inputmode="numeric" min="500" step="500" name="otro" value="${otro ? E.tope : ''}" placeholder="Ej.: 12000"></label></fieldset>
        <label class="nv-ai-label" for="nv-ai-grupo">Nombre del grupo <span>(opcional)</span></label>
        <input id="nv-ai-grupo" class="nv-ai-input" type="text" maxlength="30" autocomplete="off" placeholder="Ej.: Familia, Oficina, Las chicas" value="${esc(E.grupo)}">
        <button type="button" class="nv-ai-sortear" data-ai="sortear" ${n < MIN ? 'disabled' : ''}>${n < MIN ? `Sumá ${MIN - n} más para sortear` : `Sortear entre ${n}`}</button>
        <p class="nv-ai-nota">Queda guardado solo en este celular. No hace falta cuenta.</p>
      </form>`;
      const f = cuerpo.querySelector('form'), inp = f.querySelector('#nv-ai-nombre');
      f.addEventListener('submit', (e) => { e.preventDefault(); sumar(inp.value); });
      f.addEventListener('change', (e) => {
        if (e.target.name === 'tope') {
          const otroSel = e.target.value === 'otro', caja = f.querySelector('.nv-ai-otro');
          caja.hidden = !otroSel;
          if (otroSel) { const v = Number(f.otro.value); if (v >= 500) E.tope = Math.round(v); f.otro.focus(); } else E.tope = Number(e.target.value);
          guardar();
        }
      });
      f.addEventListener('input', (e) => {
        if (e.target.name === 'otro') { const v = Math.round(Number(e.target.value)); if (v >= 500 && v <= 1e7) { E.tope = v; guardar(); } }
        if (e.target.id === 'nv-ai-grupo') { E.grupo = e.target.value.replace(/\s+/g, ' ').slice(0, 30); guardar(); }
      });
      if (foco) inp.focus();
    }

    function error(t) { const p = cuerpo && cuerpo.querySelector('.nv-ai-error'); if (p) p.textContent = t || ''; }

    function sumar(texto) {
      const nuevos = String(texto || '').split(/[,;\n]+/).map((x) => x.replace(/\s+/g, ' ').trim().slice(0, 24)).filter(Boolean);
      if (!nuevos.length) return error('Escribí un nombre.');
      const ya = E.nombres.map(U.norm), repetidos = [];
      nuevos.forEach((x) => {
        if (ya.indexOf(U.norm(x)) !== -1) return repetidos.push(x);
        if (E.nombres.length < MAX) { E.nombres.push(x); ya.push(U.norm(x)); }
      });
      guardar();
      armar(true);
      if (repetidos.length) error(`${repetidos.join(', ')} ya está en la lista. Si hay dos con el mismo nombre, sumale una inicial.`);
      else if (E.nombres.length >= MAX) error(`Llegaste al máximo de ${MAX} personas.`);
    }

    function hacerSorteo() {
      if (E.nombres.length < MIN) return;
      const f = cuerpo.querySelector('form');
      if (f && f.otro && !f.querySelector('.nv-ai-otro').hidden && !(Number(f.otro.value) >= 500)) { error('Poné un tope de al menos ' + plata(500) + '.'); f.otro.focus(); return; }
      E.sorteo = { pares: sortear(E.nombres), tope: E.tope, grupo: E.grupo.trim() };
      E.enviados = {};
      guardar();
      if (reducir()) return verSorteo(true);
      // Barajar: los nombres pasan rápido antes del resultado
      cuerpo.innerHTML = `<div class="nv-ai-baraja" aria-live="polite"><span class="visualmente-oculto">Sorteando…</span><b aria-hidden="true"></b></div>`;
      const b = cuerpo.querySelector('b');
      let i = 0;
      clearInterval(reloj);
      reloj = setInterval(() => {
        if (!b.isConnected) return clearInterval(reloj);
        b.textContent = E.nombres[azar(E.nombres.length)];
        if (++i > 14) { clearInterval(reloj); reloj = 0; verSorteo(true); }
      }, 70);
    }

    function verSorteo(recien) {
      const so = E.sorteo, n = so.pares.length, mandados = so.pares.filter((p) => E.enviados[p[0]]).length;
      cuerpo.innerHTML = `<div class="nv-ai-listo ${recien ? 'nv-ai-recien' : ''}"><span class="nv-ai-check">${TILDE}</span>
          <div><h3 tabindex="-1">¡Sorteo hecho!</h3><p>${n} participantes · tope <strong>${esc(plata(so.tope))}</strong>${so.grupo ? ' · ' + esc(so.grupo) : ''}</p></div></div>
        <p class="nv-ai-paso">Mandale a cada uno su link. Al abrirlo ve a quién le regala, y nadie más. <span class="nv-ai-cuenta">${mandados} de ${n} mandados</span></p>
        <ul class="nv-ai-envios">${so.pares.map((p, i) => `<li class="${E.enviados[p[0]] ? 'nv-ai-ok' : ''}" style="--i:${i}">
            <span class="nv-ai-quien"><b>${esc(p[0])}</b><small>${estado(E.enviados[p[0]])}</small></span>
            <a class="nv-ai-wa" href="https://wa.me/?text=${encodeURIComponent(mensaje(p, so))}" target="_blank" rel="noopener" data-ai="mandar" data-i="${i}" aria-label="Mandarle a ${esc(p[0])} su link por WhatsApp">WhatsApp</a>
            <button type="button" class="nv-ai-copiar" data-ai="copiar" data-i="${i}" aria-label="Copiar el mensaje para ${esc(p[0])}">Copiar</button></li>`).join('')}</ul>
        <p class="nv-ai-nota">Si vos también participás, abrí solo tu link. Los links no se vencen y la lista queda guardada en este celular.</p>
        <div class="nv-ai-acciones"><button type="button" data-ai="otra">Volver a sortear</button><button type="button" data-ai="cero">Empezar de cero</button></div>`;
      if (recien) { const h = cuerpo.querySelector('h3'); if (h) h.focus({ preventScroll: true }); }
    }
    const estado = (v) => (v === 'wa' ? 'Se lo mandaste por WhatsApp' : v === 'copia' ? 'Copiaste su mensaje' : 'Falta mandarle');
    function marcar(i, como) {
      const p = E.sorteo && E.sorteo.pares[i];
      if (!p) return;
      E.enviados[p[0]] = como; guardar();
      const li = cuerpo.querySelectorAll('.nv-ai-envios li')[i];
      if (li) { li.classList.add('nv-ai-ok'); li.querySelector('small').textContent = estado(como); }
      const c = cuerpo.querySelector('.nv-ai-cuenta');
      if (c) c.textContent = `${E.sorteo.pares.filter((x) => E.enviados[x[0]]).length} de ${E.sorteo.pares.length} mandados`;
    }

    async function copiar(i) {
      const p = E.sorteo && E.sorteo.pares[i];
      if (!p) return;
      const txt = mensaje(p, E.sorteo);
      try { await navigator.clipboard.writeText(txt); U.aviso(`Copiamos el mensaje para ${p[0]}. Pegalo en su chat.`); marcar(i, 'copia'); }
      catch (e) { window.prompt('Copiá el mensaje para ' + p[0] + ':', txt); marcar(i, 'copia'); }
    }

    function clic(e) {
      const b = e.target.closest('[data-ai]');
      if (!b || !sec.contains(b)) return;
      const que = b.dataset.ai, i = Number(b.dataset.i);
      if (que === 'sacar') { E.nombres.splice(i, 1); guardar(); armar(); const inp = cuerpo.querySelector('#nv-ai-nombre'); if (inp) inp.focus(); }
      else if (que === 'sortear') hacerSorteo();
      else if (que === 'mandar') marcar(i, 'wa');
      else if (que === 'copiar') copiar(i);
      else if (que === 'otra') { if (window.confirm('¿Sortear de nuevo? Los links que ya mandaste quedan viejos: vas a tener que mandarle el nuevo a cada uno.')) hacerSorteo(); }
      else if (que === 'cero') { if (window.confirm('¿Borrar el sorteo y la lista de nombres?')) { E = Object.assign(vacio(), { tope: E.tope }); guardar(); armar(true); } }
    }

    // ---------- Revelar (quien abre su link) ----------
    const paraLed = (s) => String(s).toUpperCase().replace(/[^A-Z0-9ÁÉÍÓÚÜÑ .!¿?-]/g, '').trim();
    function revelar(lugar, codigo) {
      const o = descifrar(codigo), R = N.regalos;
      if (!o) {
        lugar.innerHTML = `<section class="nv-ai nv-ai-revela"><p class="nv-ai-kicker">Amigo invisible</p><h2>Este link no funciona</h2>
          <p class="nv-ai-sub">Puede que se haya cortado al copiarlo. Pedile a quien organizó el sorteo que te lo mande de nuevo.</p>
          <a class="nv-ai-otro-link" href="#/regalos?ver=amigo">Organizar un amigo invisible</a></section>`;
        return;
      }
      document.title = 'Tu amigo invisible | ' + S.config.tienda.nombre;
      window.scrollTo(0, 0); // si se llega desde otra vista de #/regalos, el enrutador no sube solo
      let lista = R ? R.ideas('todo', { min: Math.round(o.t * 0.4), max: o.t }) : [];
      if (R && lista.length < 4) lista = R.ideas('todo', { min: 0, max: o.t });
      lista = lista.slice(0, 6);
      lugar.innerHTML = `<section class="nv-ai nv-ai-revela" aria-labelledby="nv-ai-rt">
        <p class="nv-ai-kicker">Amigo invisible${o.g ? ' · ' + esc(o.g) : ''}</p>
        <h2 id="nv-ai-rt">Hola, ${esc(o.d)}</h2>
        <p class="nv-ai-sub">Tocá el regalo para ver a quién le regalás.</p>
        <div class="nv-ai-pantalla" data-ai="abrir" aria-hidden="true"><canvas></canvas></div>
        <button type="button" class="nv-ai-abrir" data-ai="abrir">${REGALO}<span>Abrir mi regalo</span></button>
        <div class="nv-ai-res" tabindex="-1" hidden>
          <p class="nv-ai-le">Le regalás a</p>
          <p class="nv-ai-a">${esc(o.a)}</p>
          <p class="nv-ai-tope">Tope del regalo: <strong>${esc(plata(o.t))}</strong></p>
        </div>
        ${lista.length ? `<div class="nv-ai-ideas" hidden><h3>Ideas hasta ${esc(plata(o.t))} en ${esc(S.config.tienda.nombre)}</h3>
          <ul class="nv-rg-lista" aria-label="Ideas de regalo">${lista.map(R.tarjeta).join('')}</ul>
          ${R.elegir ? '<button type="button" class="nv-ai-mas" data-ai="mas">Ver más ideas en el generador</button>' : ''}</div>` : ''}
        <p class="nv-ai-nota">Guardá este link: lo podés abrir de nuevo cuando quieras. No se lo muestres a nadie.</p>
        <a class="nv-ai-otro-link" href="#/regalos?ver=amigo">¿Organizás otro amigo invisible? Sorteálo acá</a>
      </section>`;
      sec = lugar.querySelector('.nv-ai');
      L = R && R.led ? R.led(sec.querySelector('canvas'), { W: 64, H: 22, caja: { cx: 32, bw: 20, bh: 8 } }) : null;
      let abierto = false;
      sec.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ai]');
        if (!b) return;
        if (b.dataset.ai === 'mas') { R.elegir('todo', R.bandaDe(o.t)); return; }
        if (b.dataset.ai !== 'abrir' || abierto) return;
        abierto = true;
        const res = sec.querySelector('.nv-ai-res'), ideas = sec.querySelector('.nv-ai-ideas'), boton = sec.querySelector('.nv-ai-abrir');
        if (L) L.abrir();
        const nombre = paraLed(o.a) || 'SORPRESA';
        const mostrar = () => {
          if (!sec || !sec.isConnected) return;
          boton.hidden = true;
          sec.querySelector('.nv-ai-sub').textContent = '¡Ya sabés a quién le regalás!';
          res.hidden = false; if (ideas) ideas.hidden = false;
          if (L) L.marquesina({ s: 'LE REGALAS A ' + nombre + '!', corto: nombre, y: 1 });
          res.focus({ preventScroll: true });
          res.scrollIntoView({ block: 'nearest', behavior: reducir() ? 'auto' : 'smooth' });
        };
        reducir() ? mostrar() : setTimeout(mostrar, 650);
      });
    }

    function montar(vista, params) {
      const lugar = vista && vista.querySelector('.nv-ai-lugar:not([data-listo])');
      if (!lugar) return;
      lugar.setAttribute('data-listo', '');
      parar();
      if (lugar.dataset.nvAi === 'revelar') revelar(lugar, params.get('amigo'));
      else organizar(lugar, params.get('ver') === 'amigo');
    }

    document.addEventListener('nv:regalos-listo', (e) => { try { montar(e.detail.vista, e.detail.params); } catch (err) { console.warn('Amigo invisible:', err); } });
    N.modulos['amigo-invisible'] = {
      vista(d) {
        try {
          if (((d && d.partes) || [])[0] === 'regalos') montar(d.vista, d.params || new URLSearchParams());
          else { parar(); sec = null; }
        } catch (err) { console.warn('Amigo invisible:', err); }
      }
    };
  } catch (err) { console.warn('Amigo invisible:', err); }
})();
