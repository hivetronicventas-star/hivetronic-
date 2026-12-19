/*
 * art.js — Ilustraciones vectoriales de productos.
 * Cada producto puede tener una foto (campo "imagen") o una ilustración
 * generada a partir de "arte": { tipo, color, acento, puertos?, puntas? }.
 */
(function () {
  'use strict';
  let contador = 0;

  function tono(hex, cant) {
    let c = String(hex || '#888888').replace('#', '');
    if (c.length === 3) c = c.split('').map((x) => x + x).join('');
    const num = parseInt(c, 16);
    if (isNaN(num)) return hex;
    let r = num >> 16, g = (num >> 8) & 255, b = num & 255;
    const t = cant < 0 ? 0 : 255, p = Math.abs(cant);
    r = Math.round((t - r) * p + r);
    g = Math.round((t - g) * p + g);
    b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function luminancia(hex) {
    const c = String(hex).replace('#', '');
    const n = parseInt(c.length === 3 ? c.split('').map((x) => x + x).join('') : c, 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }

  const METAL = '#C9CCD8';
  const METAL_OSC = '#8E93A6';
  const PUERTO = '#17132E';

  const sombra = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#17132E" opacity=".13"/>`;

  function defs(id, c, a) {
    const borde = tono(c, luminancia(c) > 0.8 ? -0.22 : -0.35);
    return {
      borde,
      html: `<defs>
        <linearGradient id="v${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tono(c, 0.22)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${tono(c, -0.3)}"/></linearGradient>
        <linearGradient id="h${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${tono(c, -0.25)}"/><stop offset=".35" stop-color="${tono(c, 0.18)}"/><stop offset="1" stop-color="${tono(c, -0.32)}"/></linearGradient>
        <linearGradient id="a${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tono(a, 0.2)}"/><stop offset="1" stop-color="${tono(a, -0.25)}"/></linearGradient>
        <radialGradient id="r${id}" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="${tono(c, -0.05)}"/><stop offset="1" stop-color="${tono(c, -0.55)}"/></radialGradient>
        <pattern id="m${id}" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1" fill="#000" opacity=".3"/></pattern>
      </defs>`
    };
  }

  const rayo = (x, y, s, color) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M6 0 L0 11 H5 L3 20 L11 7 H6 L8 0 Z" fill="${color}"/>`;

  // ---------- Conectores para cables ----------
  function enchufe(tipo, x, y, angulo, c, a, id) {
    const cuerpo = (ancho) =>
      `<rect x="${-ancho / 2 + 2}" y="0" width="${ancho - 4}" height="12" rx="3" fill="${tono(c, -0.15)}"/>
       <rect x="${-ancho / 2}" y="10" width="${ancho}" height="26" rx="5" fill="url(#a${id})"/>
       <rect x="${-ancho / 2 + 3}" y="13" width="3" height="20" rx="1.5" fill="#fff" opacity=".25"/>`;
    let punta = '';
    switch (tipo) {
      case 'usb-a':
        punta = `<rect x="-9" y="34" width="18" height="20" rx="1.5" fill="${METAL}" stroke="${METAL_OSC}"/><rect x="-6" y="38" width="12" height="5" fill="${PUERTO}" opacity=".75"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})">${cuerpo(22)}${punta}</g>`;
      case 'lightning':
        punta = `<rect x="-4" y="34" width="8" height="15" rx="3" fill="#E4E6EE" stroke="${METAL_OSC}"/><rect x="-1.5" y="38" width="3" height="8" rx="1.5" fill="#D4A72C" opacity=".8"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})">${cuerpo(16)}${punta}</g>`;
      case 'micro':
        punta = `<path d="M-6 34 H6 L5 42 H-5 Z" fill="${METAL}" stroke="${METAL_OSC}"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})">${cuerpo(18)}${punta}</g>`;
      case 'jack':
        punta = `<rect x="-3" y="34" width="6" height="24" rx="3" fill="${METAL}" stroke="${METAL_OSC}"/><rect x="-3" y="42" width="6" height="2" fill="${PUERTO}"/><rect x="-3" y="48" width="6" height="2" fill="${PUERTO}"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})">${cuerpo(14)}${punta}</g>`;
      case 'hdmi':
        punta = `<path d="M-10 34 H10 V44 L7 48 H-7 L-10 44 Z" fill="${METAL}" stroke="${METAL_OSC}"/><rect x="-7" y="37" width="14" height="5" fill="${PUERTO}" opacity=".7"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})">${cuerpo(24)}${punta}</g>`;
      case 'rca': {
        const plug = (dx, col) => `<g transform="translate(${dx} 0)"><path d="M0 -4 V8" stroke="${c}" stroke-width="5"/><rect x="-6" y="6" width="12" height="22" rx="3" fill="${col}"/><rect x="-6" y="26" width="12" height="9" rx="2" fill="${METAL}" stroke="${METAL_OSC}"/><rect x="-1.5" y="34" width="3" height="9" rx="1.5" fill="${METAL}" stroke="${METAL_OSC}"/></g>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})"><rect x="-8" y="-2" width="16" height="10" rx="4" fill="${tono(c, -0.15)}"/>${plug(-8, '#E11D48')}${plug(8, '#F4F4F8')}</g>`;
      }
      case 'doble': {
        const mini = (dx, t) => {
          const p = t === 'lightning'
            ? `<rect x="-3" y="26" width="6" height="11" rx="2.5" fill="#E4E6EE" stroke="${METAL_OSC}"/>`
            : `<rect x="-5" y="26" width="10" height="10" rx="4" fill="${METAL}" stroke="${METAL_OSC}"/>`;
          return `<g transform="translate(${dx} 0) rotate(${dx * 1.4})"><path d="M0 -4 V8" stroke="${c}" stroke-width="5"/><rect x="-6" y="6" width="12" height="21" rx="4" fill="url(#a${id})"/>${p}</g>`;
        };
        return `<g transform="translate(${x} ${y}) rotate(${angulo})"><rect x="-8" y="-2" width="16" height="12" rx="4" fill="${tono(c, -0.15)}"/>${mini(-8, 'usb-c')}${mini(8, 'lightning')}</g>`;
      }
      case 'multi': {
        const mini = (dx, t) => {
          const p =
            t === 'lightning'
              ? `<rect x="-3" y="26" width="6" height="11" rx="2.5" fill="#E4E6EE" stroke="${METAL_OSC}"/>`
              : t === 'micro'
              ? `<path d="M-5 26 H5 L4 32 H-4 Z" fill="${METAL}" stroke="${METAL_OSC}"/>`
              : `<rect x="-5" y="26" width="10" height="10" rx="4" fill="${METAL}" stroke="${METAL_OSC}"/>`;
          return `<g transform="translate(${dx} 0) rotate(${dx * 1.4})"><path d="M0 -4 V8" stroke="${c}" stroke-width="5"/><rect x="-6" y="6" width="12" height="21" rx="4" fill="url(#a${id})"/>${p}</g>`;
        };
        return `<g transform="translate(${x} ${y}) rotate(${angulo})"><rect x="-8" y="-2" width="16" height="12" rx="4" fill="${tono(c, -0.15)}"/>${mini(-13, 'usb-c')}${mini(0, 'lightning')}${mini(13, 'micro')}</g>`;
      }
      default: // usb-c
        punta = `<rect x="-6.5" y="34" width="13" height="13" rx="5.5" fill="${METAL}" stroke="${METAL_OSC}"/><rect x="-3.5" y="38" width="7" height="2.4" rx="1.2" fill="${PUERTO}" opacity=".6"/>`;
        return `<g transform="translate(${x} ${y}) rotate(${angulo})">${cuerpo(18)}${punta}</g>`;
    }
  }

  // ---------- Dibujos ----------
  const DIBUJOS = {
    'parlante-cilindro'(c, a, id, d) {
      return `${sombra(100, 156, 74, 7)}
        <path d="M181 88 q18 16 0 32" stroke="${tono(c, -0.2)}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <rect x="18" y="64" width="164" height="80" rx="40" fill="url(#a${id})"/>
        <rect x="46" y="64" width="108" height="80" fill="url(#v${id})"/>
        <rect x="46" y="64" width="108" height="80" fill="url(#m${id})"/>
        <rect x="46" y="70" width="108" height="7" fill="#fff" opacity=".16"/>
        <rect x="43" y="64" width="5" height="80" fill="${tono(a, -0.35)}"/>
        <rect x="152" y="64" width="5" height="80" fill="${tono(a, -0.35)}"/>
        <rect x="80" y="58" width="9" height="7" rx="2" fill="${d.borde}"/><rect x="95" y="58" width="9" height="7" rx="2" fill="${d.borde}"/><rect x="110" y="58" width="9" height="7" rx="2" fill="${d.borde}"/>
        <rect x="84" y="98" width="32" height="12" rx="6" fill="url(#a${id})"/>
        <ellipse cx="34" cy="104" rx="8" ry="22" fill="#fff" opacity=".12"/>`;
    },

    'parlante-cubo'(c, a, id, d) {
      const parlante = (cx, cy, r) => `
        <circle cx="${cx}" cy="${cy}" r="${r + 9}" fill="none" stroke="${a}" stroke-width="12" opacity=".25"/>
        <circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="${a}" stroke-width="4"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#r${id})"/>
        <circle cx="${cx}" cy="${cy}" r="${r * 0.72}" fill="none" stroke="#000" stroke-opacity=".25"/>
        <circle cx="${cx}" cy="${cy}" r="${r * 0.32}" fill="${tono(c, 0.12)}"/>
        <circle cx="${cx - r * 0.1}" cy="${cy - r * 0.12}" r="${r * 0.12}" fill="#fff" opacity=".18"/>`;
      return `${sombra(100, 178, 64, 7)}
        <path d="M72 40 v-12 a8 8 0 0 1 8 -8 h40 a8 8 0 0 1 8 8 v12" stroke="${tono(c, 0.08)}" stroke-width="9" fill="none"/>
        <rect x="42" y="36" width="116" height="138" rx="16" fill="url(#v${id})" stroke="${d.borde}" stroke-width="2"/>
        <rect x="52" y="45" width="96" height="14" rx="5" fill="${tono(c, 0.14)}"/>
        <circle cx="64" cy="52" r="3" fill="${a}"/><rect x="74" y="50" width="14" height="4" rx="2" fill="${tono(c, 0.4)}"/><rect x="92" y="50" width="14" height="4" rx="2" fill="${tono(c, 0.4)}"/>
        ${parlante(100, 88, 15)}
        ${parlante(100, 136, 25)}
        <rect x="48" y="166" width="14" height="10" rx="3" fill="${tono(c, -0.4)}"/><rect x="138" y="166" width="14" height="10" rx="3" fill="${tono(c, -0.4)}"/>`;
    },

    'parlante-mini'(c, a, id, d) {
      return `${sombra(100, 166, 46, 6)}
        <g transform="rotate(-8 100 108)">
        <path d="M86 56 q14 -30 28 0" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/>
        <rect x="50" y="54" width="100" height="106" rx="32" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <circle cx="100" cy="104" r="36" fill="${tono(c, -0.28)}"/>
        <circle cx="100" cy="104" r="36" fill="url(#m${id})"/>
        <circle cx="100" cy="104" r="36" fill="none" stroke="${tono(c, 0.2)}" stroke-width="2"/>
        <rect x="88" y="146" width="24" height="6" rx="3" fill="${a}"/>
        <rect x="58" y="64" width="30" height="6" rx="3" fill="#fff" opacity=".18"/>
        </g>`;
    },

    'barra-sonido'(c, a, id, d) {
      return `${sombra(100, 140, 90, 7)}
        <rect x="128" y="50" width="58" height="82" rx="10" fill="${tono(c, -0.12)}" stroke="${d.borde}"/>
        <circle cx="157" cy="84" r="20" fill="url(#r${id})"/><circle cx="157" cy="84" r="7" fill="${tono(c, 0.15)}"/>
        <rect x="8" y="98" width="184" height="34" rx="13" fill="url(#v${id})" stroke="${d.borde}"/>
        <rect x="16" y="104" width="168" height="22" rx="8" fill="url(#m${id})"/>
        <rect x="88" y="110" width="24" height="9" rx="4.5" fill="${a}"/>
        <rect x="88" y="110" width="24" height="9" rx="4.5" fill="${a}" opacity=".4" transform="translate(-4 -2) scale(1.04)"/>
        <rect x="16" y="101" width="168" height="3" rx="1.5" fill="#fff" opacity=".14"/>`;
    },

    'parlante-torre'(c, a, id, d) {
      return `${sombra(100, 172, 42, 7)}
        <rect x="62" y="40" width="76" height="130" rx="32" fill="url(#h${id})" stroke="${d.borde}"/>
        <rect x="62" y="70" width="76" height="96" rx="0" fill="url(#m${id})" opacity=".6"/>
        <ellipse cx="100" cy="48" rx="31" ry="8" fill="${tono(c, 0.1)}"/>
        <ellipse cx="100" cy="48" rx="22" ry="5" fill="none" stroke="${a}" stroke-width="3"/>
        <ellipse cx="100" cy="48" rx="26" ry="6.5" fill="none" stroke="${a}" stroke-width="6" opacity=".2"/>`;
    },

    'cargador-pared'(c, a, id, d, arte) {
      const puertos = Math.max(1, Math.min(3, Number(arte.puertos) || 1));
      let p = '';
      if (puertos === 1) p = `<rect x="89" y="134" width="22" height="8" rx="4" fill="${PUERTO}"/>`;
      if (puertos === 2) p = `<rect x="86" y="122" width="28" height="9" rx="1.5" fill="${PUERTO}"/><rect x="86" y="140" width="28" height="9" rx="1.5" fill="${PUERTO}"/>`;
      if (puertos === 3) p = `<rect x="89" y="116" width="22" height="8" rx="4" fill="${PUERTO}"/><rect x="89" y="131" width="22" height="8" rx="4" fill="${PUERTO}"/><rect x="86" y="146" width="28" height="9" rx="1.5" fill="${PUERTO}"/>`;
      return `${sombra(100, 178, 42, 6)}
        <rect x="78" y="26" width="8" height="28" rx="1.5" fill="${METAL}" stroke="${METAL_OSC}" transform="rotate(22 82 54)"/>
        <rect x="114" y="26" width="8" height="28" rx="1.5" fill="${METAL}" stroke="${METAL_OSC}" transform="rotate(-22 118 54)"/>
        <rect x="60" y="50" width="80" height="122" rx="18" fill="url(#h${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="66" y="56" width="68" height="110" rx="14" fill="url(#v${id})" opacity=".55"/>
        ${rayo(93, 76, 1.3, a)}
        ${p}`;
    },

    'cargador-auto'(c, a, id, d) {
      return `${sombra(100, 182, 30, 5)}
        <path d="M72 88 H128 L118 150 H82 Z" fill="url(#h${id})" stroke="${d.borde}"/>
        <rect x="68" y="80" width="64" height="10" fill="${a}"/>
        <rect x="64" y="80" width="72" height="10" fill="${a}" opacity=".3"/>
        <rect x="64" y="34" width="72" height="50" rx="16" fill="url(#v${id})" stroke="${d.borde}"/>
        <rect x="76" y="52" width="20" height="8" rx="4" fill="${PUERTO}"/><rect x="102" y="51" width="24" height="10" rx="1.5" fill="${PUERTO}"/>
        <rect x="74" y="118" width="6" height="14" rx="2" fill="${METAL}" stroke="${METAL_OSC}"/><rect x="120" y="118" width="6" height="14" rx="2" fill="${METAL}" stroke="${METAL_OSC}"/>
        <rect x="86" y="148" width="28" height="22" rx="5" fill="${tono(c, -0.2)}"/>
        <rect x="95" y="168" width="10" height="9" rx="3" fill="${METAL}" stroke="${METAL_OSC}"/>`;
    },

    'cargador-inalambrico'(c, a, id, d) {
      return `${sombra(104, 146, 78, 12)}
        <path d="M24 136 C 6 144, 6 166, 30 172" stroke="${PUERTO}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <ellipse cx="100" cy="128" rx="72" ry="24" fill="${tono(c, -0.28)}"/>
        <rect x="28" y="116" width="144" height="12" fill="${tono(c, -0.28)}"/>
        <ellipse cx="100" cy="116" rx="72" ry="24" fill="url(#v${id})" stroke="${d.borde}"/>
        <ellipse cx="100" cy="114" rx="40" ry="12" fill="none" stroke="${a}" stroke-width="2.5" opacity=".9"/>
        <ellipse cx="100" cy="114" rx="27" ry="8" fill="none" stroke="${a}" stroke-width="2.5" opacity=".7"/>
        <ellipse cx="100" cy="114" rx="14" ry="4" fill="none" stroke="${a}" stroke-width="2.5" opacity=".5"/>
        <ellipse cx="100" cy="148" rx="7" ry="2.5" fill="${a}"/>
        ${rayo(93, 64, 1.4, a)}`;
    },

    'power-bank'(c, a, id, d) {
      return `${sombra(100, 176, 50, 7)}
        <g transform="rotate(-10 100 104)">
        <rect x="60" y="30" width="80" height="140" rx="18" fill="url(#h${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="68" y="38" width="64" height="124" rx="12" fill="url(#v${id})" opacity=".5"/>
        <rect x="84" y="27" width="14" height="5" rx="2" fill="${PUERTO}"/><rect x="104" y="27" width="14" height="5" rx="1" fill="${PUERTO}"/>
        ${rayo(92, 72, 1.5, a)}
        <circle cx="85" cy="142" r="3.4" fill="${a}"/><circle cx="95" cy="142" r="3.4" fill="${a}"/><circle cx="105" cy="142" r="3.4" fill="${a}"/><circle cx="115" cy="142" r="3.4" fill="${a}" opacity=".3"/>
        </g>`;
    },

    cable(c, a, id, d, arte) {
      const puntas = Array.isArray(arte.puntas) && arte.puntas.length ? arte.puntas : ['usb-a', 'usb-c'];
      const trazo = 'M54 116 C 40 66, 92 30, 124 54 C 154 76, 140 112, 110 110 C 80 108, 74 76, 102 66 C 132 56, 162 82, 146 116';
      return `${sombra(100, 176, 70, 6)}
        <path d="${trazo}" stroke="${tono(c, luminancia(c) > 0.8 ? -0.2 : -0.35)}" stroke-width="11" fill="none" stroke-linecap="round"/>
        <path d="${trazo}" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/>
        <path d="${trazo}" stroke="${tono(c, 0.25)}" stroke-width="8" fill="none" stroke-dasharray="2 3" opacity=".6"/>
        <path d="${trazo}" stroke="#fff" stroke-width="1.5" fill="none" opacity=".35" transform="translate(-1.5 -1.5)"/>
        ${enchufe(puntas[0], 54, 114, 16, c, a, id)}
        ${enchufe(puntas[1] || puntas[0], 146, 114, -16, c, a, id)}`;
    },

    hub(c, a, id, d) {
      return `${sombra(108, 140, 70, 8)}
        <path d="M44 104 C 20 100, 14 70, 30 54" stroke="${a}" stroke-width="7" fill="none" stroke-linecap="round"/>
        ${enchufe('usb-c', 30, 56, 180 + 22, a, a, id)}
        <rect x="40" y="82" width="132" height="48" rx="14" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="48" y="86" width="116" height="5" rx="2.5" fill="#fff" opacity=".3"/>
        <path d="M54 102 h20 l-3 9 h-14 z" fill="${PUERTO}"/>
        <rect x="82" y="101" width="15" height="10" rx="1.5" fill="${PUERTO}"/><rect x="101" y="101" width="15" height="10" rx="1.5" fill="${PUERTO}"/><rect x="120" y="101" width="15" height="10" rx="1.5" fill="${PUERTO}"/>
        <rect x="142" y="104" width="20" height="4" rx="1" fill="${PUERTO}"/>
        <circle cx="158" cy="119" r="2.5" fill="${a}"/>`;
    },

    adaptador(c, a, id, d) {
      return `${sombra(100, 166, 34, 6)}
        <rect x="90" y="34" width="20" height="26" rx="8" fill="${METAL}" stroke="${METAL_OSC}"/>
        <rect x="95" y="44" width="10" height="3" rx="1.5" fill="${PUERTO}" opacity=".6"/>
        <rect x="74" y="56" width="52" height="104" rx="14" fill="url(#h${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="74" y="56" width="52" height="10" rx="5" fill="${a}"/>
        <rect x="84" y="112" width="32" height="14" rx="2" fill="${PUERTO}"/><rect x="88" y="115" width="24" height="4" fill="#3E89F5"/>`;
    },

    soporte(c, a, id, d) {
      return `${sombra(100, 170, 66, 7)}
        <rect x="38" y="152" width="124" height="14" rx="7" fill="url(#v${id})" stroke="${d.borde}"/>
        <path d="M76 154 L104 76 L116 80 L90 156 Z" fill="url(#h${id})" stroke="${d.borde}"/>
        <g transform="rotate(20 120 90)">
          <rect x="92" y="22" width="62" height="116" rx="12" fill="${PUERTO}"/>
          <rect x="97" y="28" width="52" height="104" rx="8" fill="url(#a${id})"/>
          <rect x="103" y="40" width="40" height="5" rx="2.5" fill="#fff" opacity=".5"/>
          <rect x="103" y="52" width="26" height="5" rx="2.5" fill="#fff" opacity=".35"/>
        </g>
        <path d="M100 132 L130 144" stroke="${tono(c, -0.2)}" stroke-width="7" stroke-linecap="round"/>`;
    },

    auriculares(c, a, id, d) {
      const copa = (x, flip) => `
        <rect x="${x}" y="98" width="38" height="62" rx="18" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="${flip ? x - 6 : x + 30}" y="104" width="14" height="50" rx="7" fill="${tono(c, -0.35)}"/>
        <circle cx="${x + 19}" cy="129" r="8" fill="none" stroke="${a}" stroke-width="3"/>`;
      return `${sombra(100, 170, 62, 7)}
        <path d="M50 112 C 44 30, 156 30, 150 112" stroke="${tono(c, -0.1)}" stroke-width="13" fill="none" stroke-linecap="round"/>
        <path d="M58 92 C 58 46, 142 46, 142 92" stroke="${tono(c, 0.25)}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
        ${copa(30, false)}${copa(132, true)}`;
    },

    zapatilla(c, a, id, d) {
      const toma = (cx) => `
        <rect x="${cx - 13}" y="92" width="26" height="26" rx="7" fill="${tono(c, -0.1)}" stroke="${d.borde}"/>
        <rect x="${cx - 8}" y="97" width="3" height="9" rx="1" fill="${PUERTO}" transform="rotate(-30 ${cx - 6.5} 101.5)"/>
        <rect x="${cx + 5}" y="97" width="3" height="9" rx="1" fill="${PUERTO}" transform="rotate(30 ${cx + 6.5} 101.5)"/>
        <rect x="${cx - 1.5}" y="107" width="3" height="7" rx="1" fill="${PUERTO}"/>`;
      return `${sombra(100, 140, 92, 8)}
        <path d="M186 112 C 196 130, 180 150, 160 152" stroke="${tono(c, -0.25)}" stroke-width="6" fill="none" stroke-linecap="round"/>
        <rect x="8" y="80" width="182" height="50" rx="14" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="16" y="94" width="14" height="22" rx="4" fill="${a}"/>
        ${toma(50)}${toma(80)}${toma(110)}${toma(140)}
        <rect x="163" y="94" width="16" height="7" rx="1.5" fill="${PUERTO}"/><rect x="163" y="108" width="16" height="7" rx="1.5" fill="${PUERTO}"/>`;
    },

    'torre-sonido'(c, a, id, d) {
      const woofer = (cy, r) => `
        <circle cx="100" cy="${cy}" r="${r + 6}" fill="none" stroke="${a}" stroke-width="3.5"/>
        <circle cx="100" cy="${cy}" r="${r + 10}" fill="none" stroke="${a}" stroke-width="8" opacity=".22"/>
        <circle cx="100" cy="${cy}" r="${r}" fill="url(#r${id})"/>
        <circle cx="100" cy="${cy}" r="${r * 0.34}" fill="${tono(c, 0.12)}"/>`;
      return `${sombra(100, 190, 48, 6)}
        <rect x="56" y="10" width="88" height="178" rx="10" fill="url(#h${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="64" y="18" width="72" height="12" rx="3" fill="${tono(c, 0.15)}"/>
        <circle cx="72" cy="24" r="2.4" fill="${a}"/><rect x="80" y="22" width="20" height="4" rx="2" fill="#38BDF8" opacity=".8"/>
        <circle cx="100" cy="48" r="9" fill="url(#r${id})" stroke="${a}" stroke-width="2"/>
        ${woofer(88, 22)}${woofer(146, 22)}
        <rect x="58" y="182" width="10" height="7" rx="2" fill="${tono(c, -0.4)}"/><rect x="132" y="182" width="10" height="7" rx="2" fill="${tono(c, -0.4)}"/>`;
    },

    secador(c, a, id, d) {
      return `${sombra(96, 176, 54, 6)}
        <path d="M92 104 L118 104 L112 170 Q110 178 102 178 L98 178 Q92 178 92 170 Z" fill="url(#h${id})" stroke="${d.borde}"/>
        <rect x="98" y="120" width="10" height="20" rx="4" fill="${a}"/>
        <path d="M30 62 Q30 44 52 44 L136 44 Q168 44 168 76 Q168 108 136 108 L52 108 Q30 108 30 90 Z" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="14" y="54" width="22" height="44" rx="6" fill="${tono(c, -0.2)}"/>
        <ellipse cx="14" cy="76" rx="5" ry="20" fill="${a}" opacity=".7"/>
        <circle cx="142" cy="76" r="18" fill="${tono(c, -0.25)}"/><circle cx="142" cy="76" r="18" fill="url(#m${id})"/>
        <rect x="56" y="52" width="60" height="6" rx="3" fill="#fff" opacity=".25"/>`;
    },

    pendrive(c, a, id, d) {
      return `${sombra(100, 172, 36, 6)}
        <g transform="rotate(-18 100 100)">
        <rect x="86" y="24" width="28" height="34" rx="3" fill="${METAL}" stroke="${METAL_OSC}"/>
        <rect x="92" y="32" width="6" height="6" fill="${PUERTO}" opacity=".6"/><rect x="102" y="32" width="6" height="6" fill="${PUERTO}" opacity=".6"/>
        <rect x="76" y="54" width="48" height="112" rx="12" fill="url(#h${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="76" y="54" width="48" height="16" rx="6" fill="${a}"/>
        <circle cx="100" cy="148" r="7" fill="none" stroke="${tono(c, 0.35)}" stroke-width="3"/>
        <rect x="84" y="80" width="6" height="60" rx="3" fill="#fff" opacity=".18"/>
        </g>`;
    },

    'tira-led'(c, a, id, d) {
      const colores = ['#EF4444', '#F59E0B', '#22C55E', '#06B6D4', '#3B82F6', '#A855F7', '#EC4899'];
      let leds = '';
      for (let i = 0; i < 12; i++) {
        const x = 30 + i * 12.5;
        const col = colores[i % colores.length];
        leds += `<circle cx="${x}" cy="${150 - i * 2}" r="9" fill="${col}" opacity=".28"/><rect x="${x - 3.5}" y="${146 - i * 2}" width="7" height="7" rx="1.5" fill="${col}"/>`;
      }
      return `${sombra(100, 174, 72, 6)}
        <circle cx="70" cy="80" r="46" fill="${tono(c, -0.1)}" stroke="${d.borde}" stroke-width="2"/>
        <circle cx="70" cy="80" r="40" fill="none" stroke="${tono(c, -0.22)}" stroke-width="10"/>
        <circle cx="70" cy="80" r="28" fill="none" stroke="${tono(c, -0.22)}" stroke-width="10"/>
        <circle cx="70" cy="80" r="14" fill="${tono(c, 0.2)}" stroke="${d.borde}"/>
        <path d="M108 96 C 130 120, 40 130, 24 150 L176 128" stroke="${tono(c, -0.2)}" stroke-width="12" fill="none" stroke-linecap="round"/>
        <path d="M24 150 L176 128" stroke="${tono(c, 0.1)}" stroke-width="9" stroke-linecap="round"/>
        ${leds}
        <rect x="140" y="40" width="34" height="56" rx="9" fill="${PUERTO}"/><circle cx="157" cy="56" r="7" fill="${a}"/><rect x="148" y="70" width="18" height="4" rx="2" fill="#fff" opacity=".5"/><rect x="148" y="79" width="18" height="4" rx="2" fill="#fff" opacity=".5"/>`;
    },

    neon(c, a, id, d) {
      const trazo = 'M36 140 C 36 60, 92 50, 100 100 C 108 150, 164 140, 164 60';
      return `${sombra(100, 176, 70, 6)}
        <rect x="18" y="26" width="164" height="140" rx="16" fill="url(#v${id})" stroke="${d.borde}"/>
        <path d="${trazo}" stroke="${a}" stroke-width="22" fill="none" stroke-linecap="round" opacity=".18"/>
        <path d="${trazo}" stroke="${a}" stroke-width="12" fill="none" stroke-linecap="round" opacity=".45"/>
        <path d="${trazo}" stroke="${tono(a, 0.55)}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="36" cy="140" r="6" fill="${METAL}"/><circle cx="164" cy="60" r="6" fill="${METAL}"/>
        <rect x="140" y="140" width="30" height="16" rx="5" fill="${PUERTO}"/><circle cx="148" cy="148" r="3" fill="#38BDF8"/>`;
    },

    'soporte-auto'(c, a, id, d) {
      return `${sombra(100, 178, 52, 6)}
        <path d="M70 168 L130 168 L122 146 L78 146 Z" fill="${tono(c, -0.15)}"/>
        <rect x="94" y="110" width="12" height="40" rx="5" fill="url(#h${id})"/>
        <circle cx="100" cy="108" r="12" fill="url(#v${id})" stroke="${d.borde}"/>
        <rect x="48" y="26" width="104" height="84" rx="12" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="40" y="48" width="12" height="40" rx="5" fill="${a}"/><rect x="148" y="48" width="12" height="40" rx="5" fill="${a}"/>
        <rect x="62" y="34" width="76" height="68" rx="8" fill="${PUERTO}"/>
        <rect x="68" y="40" width="64" height="56" rx="5" fill="url(#a${id})" opacity=".85"/>`;
    },

    joystick(c, a, id, d) {
      return `${sombra(100, 160, 70, 8)}
        <path d="M44 70 Q100 54 156 70 Q182 78 186 120 Q190 152 168 154 Q152 156 140 132 L60 132 Q48 156 32 154 Q10 152 14 120 Q18 78 44 70 Z" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="86" y="72" width="28" height="18" rx="4" fill="${tono(c, 0.15)}"/>
        <path d="M48 94 h8 v-8 h8 v8 h8 v8 h-8 v8 h-8 v-8 h-8 z" fill="${tono(c, 0.3)}"/>
        <circle cx="146" cy="88" r="5" fill="${a}"/><circle cx="158" cy="100" r="5" fill="${a}" opacity=".8"/><circle cx="134" cy="100" r="5" fill="${a}" opacity=".8"/><circle cx="146" cy="112" r="5" fill="${a}"/>
        <circle cx="78" cy="118" r="12" fill="${tono(c, -0.3)}" stroke="${tono(c, 0.2)}" stroke-width="2"/><circle cx="122" cy="118" r="12" fill="${tono(c, -0.3)}" stroke="${tono(c, 0.2)}" stroke-width="2"/>`;
    },

    celular(c, a, id, d, ar) {
      // Frente (pantalla) atrás y dorso con cámaras adelante; el módulo cambia según la marca
      const cam = (ar && ar.camara) || 'iphone';
      const lente = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#0d0c14" stroke="${tono(c, -0.35)}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#1d2440"/><circle cx="${x - r * 0.28}" cy="${y - r * 0.3}" r="${r * 0.18}" fill="#fff" opacity=".55"/>`;
      let modulo = '';
      if (cam === 'iphone' || cam === 'iphone-pro') {
        modulo = `<rect x="94" y="40" width="${cam === 'iphone-pro' ? 40 : 34}" height="${cam === 'iphone-pro' ? 40 : 38}" rx="11" fill="${tono(c, luminancia(c) > 0.6 ? -0.08 : 0.12)}" stroke="${d.borde}" stroke-width="1"/>`
          + (cam === 'iphone-pro' ? lente(104, 50, 6.5) + lente(104, 70, 6.5) + lente(123, 60, 6.5) : lente(103, 50, 6.5) + lente(117, 66, 6.5));
      } else if (cam === 'samsung') {
        modulo = lente(103, 48, 7) + lente(103, 66, 7) + lente(103, 84, 7);
      } else if (cam === 'xiaomi') {
        modulo = `<rect x="92" y="38" width="46" height="46" rx="12" fill="${tono(c, -0.12)}" stroke="${d.borde}" stroke-width="1"/>` + lente(104, 50, 6.5) + lente(126, 50, 6.5) + lente(104, 72, 6.5) + `<circle cx="126" cy="72" r="3" fill="#ffe9b0"/>`;
      } else {
        modulo = `<rect x="92" y="38" width="22" height="48" rx="11" fill="${tono(c, -0.12)}" stroke="${d.borde}" stroke-width="1"/>` + lente(103, 51, 7) + lente(103, 73, 7);
      }
      return `${sombra(108, 184, 62, 6)}
        <rect x="36" y="26" width="80" height="154" rx="16" fill="#14121f"/>
        <rect x="40" y="30" width="72" height="146" rx="13" fill="${a}"/>
        <rect x="40" y="30" width="72" height="146" rx="13" fill="url(#v${id})" opacity=".35"/>
        <circle cx="62" cy="80" r="34" fill="#fff" opacity=".18"/><circle cx="92" cy="140" r="26" fill="#fff" opacity=".12"/>
        <rect x="66" y="35" width="20" height="5" rx="2.5" fill="#14121f"/>
        <rect x="84" y="30" width="82" height="154" rx="17" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        <rect x="88" y="34" width="74" height="146" rx="14" fill="none" stroke="#fff" stroke-opacity=".18"/>
        ${modulo}`;
    },
    generico(c, a, id, d) {
      return `${sombra(100, 170, 56, 7)}
        <rect x="46" y="46" width="108" height="118" rx="20" fill="url(#v${id})" stroke="${d.borde}" stroke-width="1.5"/>
        ${rayo(86, 76, 2.6, a)}`;
    }
  };

  const TIPOS = [
    ['parlante-cilindro', 'Parlante portátil'],
    ['parlante-mini', 'Parlante mini'],
    ['parlante-cubo', 'Parlante para fiestas'],
    ['parlante-torre', 'Parlante inteligente'],
    ['barra-sonido', 'Barra de sonido'],
    ['cargador-pared', 'Cargador de pared'],
    ['cargador-auto', 'Cargador para auto'],
    ['cargador-inalambrico', 'Cargador inalámbrico'],
    ['power-bank', 'Power bank'],
    ['cable', 'Cable'],
    ['hub', 'Hub USB'],
    ['adaptador', 'Adaptador'],
    ['auriculares', 'Auriculares'],
    ['soporte', 'Soporte'],
    ['zapatilla', 'Zapatilla eléctrica'],
    ['torre-sonido', 'Torre de sonido'],
    ['secador', 'Secador de pelo'],
    ['pendrive', 'Pendrive'],
    ['tira-led', 'Tira LED'],
    ['neon', 'Neón LED'],
    ['soporte-auto', 'Soporte para auto'],
    ['joystick', 'Joystick'],
    ['celular', 'Celular'],
    ['generico', 'Genérico']
  ];

  const PUNTAS = [
    ['usb-c', 'USB-C'],
    ['usb-a', 'USB-A'],
    ['lightning', 'Lightning'],
    ['micro', 'Micro USB'],
    ['jack', 'Auxiliar 3,5 mm'],
    ['hdmi', 'HDMI'],
    ['rca', 'RCA'],
    ['doble', '2 en 1'],
    ['multi', '3 en 1']
  ];

  /** Devuelve el SVG de la ilustración */
  function svg(arte, opciones) {
    const op = opciones || {};
    const ar = arte || {};
    const fn = DIBUJOS[ar.tipo] || DIBUJOS.generico;
    const id = 'x' + ++contador;
    const c = ar.color || '#22203A';
    const a = ar.acento || '#FF2B4E';
    const d = defs(id, c, a);
    return `<svg class="arte ${op.clase || ''}" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${(op.titulo || '').replace(/"/g, '&quot;')}">${d.html}${fn(c, a, id, d, ar)}</svg>`;
  }

  /** Imagen del producto: foto si tiene, si no la ilustración */
  function producto(p, opciones) {
    const op = opciones || {};
    if (p && p.imagen) {
      return `<img class="foto ${op.clase || ''}" src="${String(p.imagen).replace(/"/g, '&quot;')}" alt="${String(p.nombre || '').replace(/"/g, '&quot;')}" loading="lazy">`;
    }
    return svg(p && p.arte, { clase: op.clase, titulo: p ? p.nombre : '' });
  }

  window.Art = { svg, producto, tono, TIPOS, PUNTAS };
})();
