/* Auricular en 3D en la ficha: modelo ilustrativo que se gira con el dedo y cambia de color.
   El motor (three.js) está en js/auricular3d.js y se baja solo cuando alguien abre el 3D. */
(function () {
  const { esc } = window.U;
  const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VERSION = (window.TIENDA_SEED && window.TIENDA_SEED.version) || 'dev';
  const valido = (p) => !!(p && p.modelo3d && Array.isArray(p.modelo3d.colores) && p.modelo3d.colores.length);
  const CUBO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 20 7.2v9.6L12 21.2 4 16.8V7.2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M4.4 7.4 12 11.8l7.6-4.4M12 11.8v9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>';
  let vivo = null;

  function miniatura() {
    return `<button type="button" class="miniatura miniatura-3d" data-m3d aria-label="Ver el auricular en 3D">${CUBO}<span aria-hidden="true">3D</span></button>`;
  }
  function boton() {
    return `<button type="button" class="m3d-abrir" data-m3d-abrir>${CUBO}Girá el auricular en 3D</button>`;
  }
  function abrir(visor, p, inicial = 0) {
    const colores = p.modelo3d.colores;
    visor.innerHTML = `<div class="m3d">
        <canvas class="m3d-lienzo" role="img" aria-label="Modelo 3D ilustrativo de ${esc(p.nombre)}. Arrastralo o usá las flechas para girarlo."></canvas>
        ${colores.length > 1 ? `<div class="m3d-colores" role="group" aria-label="Elegí el color">${colores.map((c, k) => `<button type="button" class="m3d-color" data-k="${k}" aria-pressed="${k === inicial}" aria-label="Color ${esc(c.nombre)}" title="${esc(c.nombre)}" style="--c1:${esc(c.vincha)};--c2:${esc(c.copa)}"></button>`).join('')}</div>` : ''}
        <span class="m3d-aviso">Modelo 3D ilustrativo · Giralo con el dedo</span>
        <span class="m3d-carga" aria-live="polite">Cargando el 3D…</span>
      </div>`;
    const caja = visor.querySelector('.m3d'), lienzo = caja.querySelector('canvas');
    if (vivo) { try { vivo.destruir(); } catch (e) { /* nada */ } vivo = null; }
    import(`./auricular3d.js?v=${VERSION}`).then((m) => {
      if (!lienzo.isConnected) return;
      vivo = m.iniciar(lienzo, { colores, inicial, reducir });
      caja.classList.add('listo');
      caja.querySelectorAll('.m3d-color').forEach((b) => b.addEventListener('click', () => {
        vivo.color(Number(b.dataset.k));
        caja.querySelectorAll('.m3d-color').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));
    }).catch(() => {
      caja.classList.add('sin-3d');
      const c = caja.querySelector('.m3d-carga'); if (c) c.textContent = 'Tu navegador no puede mostrar el 3D. Mirá las fotos.';
    });
  }
  window.Modelo3D = { valido, miniatura, boton, abrir };
})();
