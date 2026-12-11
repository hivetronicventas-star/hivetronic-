/* novedades.js — Mejoras diarias de Hivetronic.
   Cada día se suma una mejora acá (y sus estilos en css/novedades.css). El registro está en novedades/registro.md.
   Cómo engancharse:
   - Después de cada pantalla, app.js dispara el evento 'hivetronic:vista' con { ruta, partes, params, vista }.
   - Para una pantalla nueva: Novedades.rutas['nombre'] = (vista, { partes, params, ruta }) => { ... }  → #/nombre
   - Herramientas: window.Store (productos y config), window.U ($, $$, esc, plata, aviso), window.Cart, window.Art, window.Max. */
(function () {
  'use strict';
  window.Novedades = window.Novedades || { rutas: {} };
})();
