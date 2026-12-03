// Illustrated scene generator. These are original vector artworks with no third-party imagery.
// Each scene is a 1600x900 SVG drawn for `preserveAspectRatio="xMidYMax slice"`,
// with its subject near the centre so a crop on any screen keeps it.
'use strict';

function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const P = {
  night: '#0c1f17', deep: '#13301f', green: '#1d4330', moss: '#2f5a3f', olive: '#5d6b3c',
  gold: '#c9a35f', amber: '#d99b4e', honey: '#e9c07f', sand: '#e6d4b0', ivory: '#f6efe1', ink: '#0a1611',
  sea: '#1f6a6f', lagoon: '#5fb3ad', foam: '#e9f2ec', rose: '#d98e6b',
};

const defs = (id, extra = '') => `<defs>
<filter id="grain-${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .055 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
${extra}</defs>`;
const grain = (id) => `<rect width="1600" height="900" filter="url(#grain-${id})" fill="#fff" opacity="1"/>`;
const open = (title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" role="img" aria-label="${title}"><title>${title}</title>`;

// Rolling ridge as a closed path
function ridge(r, y, amp, step, color, opacity = 1) {
  let d = `M0,900 L0,${y}`;
  for (let x = 0; x <= 1600; x += step) d += ` Q${x + step / 2},${y - amp * r() + amp / 2} ${x + step},${y + (r() - .5) * amp * .6}`;
  return `<path d="${d} L1600,900 Z" fill="${color}" opacity="${opacity}"/>`;
}

function acacia(x, y, s, color, r) {
  // Umbrella thorn: a forked trunk under a flat layered canopy
  let g = `<g fill="${color}" transform="translate(${x} ${y}) scale(${s})">`;
  g += `<path d="M-6,0 C-4,-40 -10,-70 -40,-104 L-34,-108 C-12,-86 -2,-70 0,-60 C4,-80 14,-96 44,-112 L48,-106 C24,-92 10,-74 6,-44 C6,-28 7,-12 8,0 Z"/>`;
  g += `<path d="M-2,-62 C-14,-90 -60,-110 -96,-118 L-94,-122 C-56,-118 -14,-100 2,-72 Z"/><path d="M4,-70 C20,-96 70,-112 104,-120 L104,-116 C72,-106 26,-92 8,-62 Z"/>`;
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 40; i++) {
    const span = 300 - layer * 70; const cx = -span / 2 + (i / 39) * span + (r() - .5) * 12;
    const cy = -126 - layer * 12 - Math.sin((i / 39) * Math.PI) * (10 + layer * 6) + (r() - .5) * 8;
    g += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(14 + r() * 16).toFixed(1)}" ry="${(6 + r() * 7).toFixed(1)}"/>`;
  }
  return g + '</g>';
}

function giraffe(x, y, s, color, flip = false) {
  return `<g fill="${color}" transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">
<path d="M26,95 L4,16 L-7,21 L-9,17 L3,7 L6,-2 L8,-2 L9,5 L12,-1 L14,-1 L13,7 L16,10 L42,78 L82,90 L87,95 L85,101 L83,150 L79,150 L76,105 L70,105 L69,150 L65,150 L62,104 L40,105 L38,150 L34,150 L32,105 L28,104 L27,150 L23,150 L20,101 Z"/>
<path d="M85,97 L92,128 L89,129 Z"/></g>`;
}

function wildebeest(x, y, s, color, flip) {
  return `<g fill="${color}" transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M2,14 C4,9 10,7 16,8 C20,6 24,5 27,7 L33,10 L37,16 L35,17.5 L31,13.5 C29,15 27,16 26,17 L26,27 L24.5,27 L24,18.5 L21,19 L21,27 L19.5,27 L19,19.5 C15,20 11,20 8,19 L7,27 L5.5,27 L5.5,19.5 L4,27 L2.5,27 L3,17 C1,17 1,15 2,14 Z"/><path d="M27,7.5 C27,3 31,2.5 32.5,4.5 C30.5,4 29,5 28.5,7.5 Z"/></g>`;
}

function elephant(x, y, s, color, flip) {
  return `<g fill="${color}" transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M10,40 C10,15 40,5 70,10 C85,12 95,20 100,30 C108,32 114,40 112,55 C111,65 110,75 113,88 L107,88 C104,76 104,66 101,60 C99,60 98,62 98,64 L98,88 L88,88 L88,66 C80,68 60,68 50,66 L50,88 L40,88 L40,66 C30,64 28,64 26,66 L26,88 L16,88 L16,64 C11,58 10,50 10,40 Z"/><path d="M86,22 C78,24 76,40 84,50 C90,52 94,44 92,34 Z" opacity=".55" fill="#000"/></g>`;
}

function baobab(x, y, s, color) {
  return `<g fill="${color}" transform="translate(${x} ${y}) scale(${s})"><path d="M-34,0 C-30,-60 -36,-120 -30,-170 C-44,-190 -70,-196 -84,-214 L-78,-218 C-60,-206 -42,-200 -26,-188 C-24,-206 -34,-226 -30,-244 L-24,-244 C-22,-224 -14,-208 -8,-194 C0,-214 4,-238 16,-250 L22,-246 C12,-232 10,-212 12,-192 C24,-204 46,-214 66,-216 L66,-210 C46,-204 30,-192 26,-176 C34,-120 28,-60 34,0 Z"/></g>`;
}

function sky(id, stops) {
  return `<linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}

const scenes = {
  // Golden hour over the Serengeti, with an acacia and giraffes.
  savanna(seed = 7) {
    const r = rng(seed); const id = 'sav';
    let s = open('Golden hour on the Serengeti plains, an acacia and two giraffes');
    s += defs(id, sky(id, [[0, '#123224'], [.42, '#3f5a3c'], [.7, '#c58f4f'], [.86, '#e8b878'], [1, '#f1d3a0']]) +
      `<radialGradient id="sun-${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3d6"/><stop offset=".55" stop-color="#f6d79c" stop-opacity=".9"/><stop offset="1" stop-color="#f0c27f" stop-opacity="0"/></radialGradient>`);
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/>`;
    s += `<circle cx="1010" cy="640" r="260" fill="url(#sun-${id})"/><circle cx="1010" cy="640" r="74" fill="#fff1d2" opacity=".95"/>`;
    s += ridge(r, 650, 40, 160, '#b98a5c', .55) + ridge(r, 690, 26, 120, '#8a7048', .75) + ridge(r, 728, 18, 100, '#5b5634');
    for (let i = 0; i < 9; i++) s += acacia(80 + r() * 1440, 712 + r() * 14, .12 + r() * .1, '#3a4029', r);
    s += ridge(r, 770, 14, 90, '#2c3a24');
    s += acacia(1270, 842, .95, '#0f1f16', r);
    s += giraffe(640, 640, 1.24, '#12231a') + giraffe(1000, 676, 1.0, '#12231a', true);
    let grass = '';
    for (let x = 0; x < 1600; x += 6) { const h = 14 + r() * 30; grass += `M${x},900 L${x + 2 + r() * 4},${830 - h} L${x + 5},900 Z `; }
    s += `<path d="${grass}" fill="#0c1a12"/><rect y="860" width="1600" height="40" fill="#0c1a12"/>`;
    return s + grain(id) + '</svg>';
  },

  // The Great Migration: a herd crossing open plains under a dusty sky.
  migration(seed = 11) {
    const r = rng(seed); const id = 'mig';
    let s = open('The Great Migration: wildebeest herds crossing the plains');
    s += defs(id, sky(id, [[0, '#3c4a33'], [.45, '#a98d5e'], [.75, '#e0bb82'], [1, '#f0d6a6']]) + `<linearGradient id="haze-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2d9a8" stop-opacity="0"/><stop offset=".5" stop-color="#f2d9a8" stop-opacity=".55"/><stop offset="1" stop-color="#f2d9a8" stop-opacity="0"/></linearGradient>`);
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/><circle cx="420" cy="560" r="58" fill="#fbeccd" opacity=".9"/>`;
    s += ridge(r, 600, 30, 200, '#a88d62', .6) + ridge(r, 640, 16, 140, '#8b7650', .8);
    s += `<rect y="640" width="1600" height="260" fill="#6f6040"/>`;
    // Herd: wider and darker toward the foreground
    for (let row = 0; row < 7; row++) {
      const y = 640 + row * 34; const sc = .55 + row * .18; const n = 34 - row * 3; const col = ['#4a3f2a', '#40361f', '#372e1b', '#2b2416', '#221c11', '#1a150c', '#130f09'][row];
      for (let i = 0; i < n * 1.4; i++) { const cl = r(); const x = -40 + (cl < .7 ? 300 + r() * 1100 : r() * 1680); s += wildebeest(x, y + r() * 20, sc * (.85 + r() * .3), col, r() > .82); }
      if (row === 2) s += `<rect y="560" width="1600" height="160" fill="url(#haze-${id})"/>`;
    }
    s += acacia(1380, 905, .8, '#120e08', r);
    return s + grain(id) + '</svg>';
  },

  // Ngorongoro: layered caldera rim, a soda lake and morning mist.
  crater(seed = 23) {
    const r = rng(seed); const id = 'cra';
    let s = open('Morning mist over the Ngorongoro Crater');
    s += defs(id, sky(id, [[0, '#dfe4d6'], [.5, '#c7cdb4'], [1, '#a9b08f']]) + `<linearGradient id="mist-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6ef" stop-opacity="0"/><stop offset=".5" stop-color="#f4f6ef" stop-opacity=".6"/><stop offset="1" stop-color="#f4f6ef" stop-opacity="0"/></linearGradient><linearGradient id="lake-${id}" x1="0" x2="1"><stop offset="0" stop-color="#b9c7c0"/><stop offset="1" stop-color="#e6ece4"/></linearGradient>`);
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/>`;
    s += `<path d="M0,420 C200,330 420,300 620,330 C820,300 1100,290 1300,330 C1450,350 1550,390 1600,420 L1600,900 L0,900 Z" fill="#7f8f74" opacity=".55"/>`;
    s += `<path d="M0,500 C260,420 520,400 800,410 C1100,400 1340,430 1600,500 L1600,900 L0,900 Z" fill="#647a5c" opacity=".75"/>`;
    s += `<path d="M0,560 C300,600 520,620 700,610 C900,600 1200,640 1600,600 L1600,900 L0,900 Z" fill="#4d6447"/>`;
    s += `<ellipse cx="920" cy="655" rx="360" ry="30" fill="url(#lake-${id})"/>`;
    for (let i = 0; i < 90; i++) s += `<ellipse cx="${(680 + r() * 480).toFixed(0)}" cy="${(645 + r() * 18).toFixed(0)}" rx="2.4" ry="1.5" fill="#e59a94"/>`;
    s += `<rect y="380" width="1600" height="200" fill="url(#mist-${id})"/>`;
    s += `<path d="M0,700 C200,680 400,690 600,720 C800,750 1100,720 1600,700 L1600,900 L0,900 Z" fill="#2f4630"/>`;
    s += elephant(260, 640, .75, '#22301c') + elephant(350, 652, .55, '#22301c');
    s += `<path d="M0,800 C300,760 700,790 1000,820 C1250,840 1450,800 1600,790 L1600,900 L0,900 Z" fill="#1b2b1d"/>`;
    return s + grain(id) + '</svg>';
  },

  // Zanzibar: turquoise shallows, a dhow under sail and a low sun.
  zanzibar(seed = 31) {
    const r = rng(seed); const id = 'znz';
    let s = open('A dhow sailing off Zanzibar at sunset');
    s += defs(id, sky(id, [[0, '#f3d9b5'], [.55, '#f0c79a'], [1, '#e9b48a']]) + `<linearGradient id="sea-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8b88"/><stop offset=".6" stop-color="#5fb3ad"/><stop offset="1" stop-color="#9ed2c6"/></linearGradient>`);
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/><circle cx="1180" cy="520" r="70" fill="#fff4de" opacity=".9"/>`;
    s += `<rect y="560" width="1600" height="340" fill="url(#sea-${id})"/>`;
    for (let i = 0; i < 40; i++) { const y = 575 + r() * 230; const x = r() * 1600; s += `<path d="M${x.toFixed(0)},${y.toFixed(0)} h${(40 + r() * 120).toFixed(0)}" stroke="#e9f6f0" stroke-width="${(1 + r() * 1.5).toFixed(1)}" opacity=".5"/>`; }
    // Dhow
    s += `<g transform="translate(640 600)"><path d="M-120,-6 C-60,26 70,26 140,-14 L120,-10 C60,6 -60,6 -110,-14 Z" fill="#3a2a1c"/><path d="M-10,-8 L-4,-300 L0,-300 L-4,-8 Z" fill="#3a2a1c"/><path d="M-6,-292 C60,-250 150,-150 190,-40 C110,-60 30,-50 -40,-24 C-20,-120 -16,-210 -6,-292 Z" fill="#f6efe1"/><path d="M-6,-292 C60,-250 150,-150 190,-40 C160,-46 140,-50 120,-52 C100,-140 50,-230 -6,-292 Z" fill="#e3d4b8"/></g>`;
    s += `<path d="M0,820 C300,790 600,800 900,830 C1200,860 1400,830 1600,810 L1600,900 L0,900 Z" fill="#f3e6cc"/>`;
    s += `<g fill="#1d3226" transform="translate(1440 860)"><path d="M-6,0 C-2,-120 10,-220 30,-300 L36,-298 C18,-220 8,-120 8,0 Z"/>${Array.from({ length: 7 }, (_, i) => `<path transform="rotate(${-150 + i * 40} 32 -300)" d="M32,-300 C70,-320 120,-310 150,-280 C110,-292 70,-290 32,-296 Z"/>`).join('')}</g>`;
    return s + grain(id) + '</svg>';
  },

  // A lantern-lit tented suite under the stars.
  lodge(seed = 41) {
    const r = rng(seed); const id = 'lod';
    let s = open('A lantern-lit tented suite under the stars');
    s += defs(id, sky(id, [[0, '#07130e'], [.6, '#123022'], [1, '#2c4a35']]) + `<radialGradient id="glow-${id}"><stop offset="0" stop-color="#ffd690" stop-opacity=".95"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient>`);
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/>`;
    for (let i = 0; i < 220; i++) s += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 520).toFixed(0)}" r="${(r() * 1.6 + .3).toFixed(1)}" fill="#f6efe1" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
    s += ridge(r, 640, 30, 180, '#163324');
    s += `<circle cx="800" cy="660" r="300" fill="url(#glow-${id})"/>`;
    s += `<g transform="translate(800 700)"><path d="M-300,40 L-240,-120 L240,-120 L300,40 Z" fill="#d9c49a"/><path d="M-240,-120 L0,-200 L240,-120 Z" fill="#b9a276"/><path d="M-170,40 L-150,-100 L150,-100 L170,40 Z" fill="#ffcf85"/><path d="M-60,40 L-50,-90 L50,-90 L60,40 Z" fill="#ffe2ae"/><path d="M-320,40 L320,40 L340,70 L-340,70 Z" fill="#3b2c1d"/></g>`;
    s += acacia(260, 790, .7, '#06110b', r) + acacia(1380, 800, .55, '#06110b', r);
    s += `<rect y="820" width="1600" height="80" fill="#06110b"/>`;
    return s + grain(id) + '</svg>';
  },

  // Dawn balloon flight above the plains.
  balloon(seed = 53) {
    const r = rng(seed); const id = 'bal';
    let s = open('A hot-air balloon at dawn over the Serengeti');
    s += defs(id, sky(id, [[0, '#d9c8b6'], [.5, '#ebc9a2'], [1, '#f3d8b0']]));
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/>`;
    s += ridge(r, 690, 24, 180, '#b99a72', .6) + ridge(r, 730, 14, 120, '#8f7a57');
    for (let i = 0; i < 10; i++) s += acacia(100 + r() * 1400, 760, .1 + r() * .08, '#5a5236', r);
    s += `<rect y="760" width="1600" height="140" fill="#6c5e3e"/>`;
    s += `<g transform="translate(980 330)"><path d="M0,-170 C110,-170 150,-80 130,-10 C110,60 50,110 26,150 L-26,150 C-50,110 -110,60 -130,-10 C-150,-80 -110,-170 0,-170 Z" fill="#a64d33"/><path d="M0,-170 C50,-170 60,-80 52,-10 C44,60 20,110 10,150 L-10,150 C-20,110 -44,60 -52,-10 C-60,-80 -50,-170 0,-170 Z" fill="#c9a35f"/><path d="M0,-170 C18,-170 20,-80 18,-10 C16,60 6,110 3,150 L-3,150 C-6,110 -16,60 -18,-10 C-20,-80 -18,-170 0,-170 Z" fill="#f6efe1"/><path d="M-22,150 L-14,190 M22,150 L14,190" stroke="#3b2c1d" stroke-width="2"/><rect x="-18" y="188" width="36" height="22" rx="3" fill="#3b2c1d"/></g>`;
    s += `<g transform="translate(420 260) scale(.32)" opacity=".8"><path d="M0,-170 C110,-170 150,-80 130,-10 C110,60 50,110 26,150 L-26,150 C-50,110 -110,60 -130,-10 C-150,-80 -110,-170 0,-170 Z" fill="#7d5a3c"/><rect x="-18" y="188" width="36" height="22" fill="#3b2c1d"/></g>`;
    return s + grain(id) + '</svg>';
  },

  // Tarangire: baobabs and an elephant family.
  tarangire(seed = 61) {
    const r = rng(seed); const id = 'tar';
    let s = open('Elephants beneath baobab trees in Tarangire');
    s += defs(id, sky(id, [[0, '#e9d7b4'], [.6, '#e2bf86'], [1, '#d5a868']]));
    s += `<rect width="1600" height="900" fill="url(#sky-${id})"/>`;
    s += ridge(r, 640, 30, 220, '#b48d5b', .55) + ridge(r, 700, 20, 140, '#8c6c43');
    s += baobab(330, 790, 1.5, '#3a2c1c') + baobab(1250, 760, .9, '#4c3a24');
    s += `<rect y="760" width="1600" height="140" fill="#5b4a2e"/>`;
    s += elephant(600, 690, 1.25, '#2b2117') + elephant(780, 720, .9, '#2b2117') + elephant(900, 740, .55, '#2b2117');
    s += `<rect y="830" width="1600" height="70" fill="#3d3120"/>`;
    return s + grain(id) + '</svg>';
  },
};

module.exports = { scenes, P };
