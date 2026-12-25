'use strict';
/* Tornens sprites och gemensamma canvasfunktioner. */

const TAU = Math.PI * 2;
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, k) => a + (b - a) * k;

// Bounds cover all four phases in each atlas row and must follow the tower artwork.
const TOWER_SPRITE_BOUNDS = Object.fromEntries(Object.entries({
  humans: [
    [34, 40, 94, 123], [31, 31, 115, 123], [25, 15, 107, 123],
    [28, 63, 111, 123], [25, 25, 127, 123], [25, 14, 127, 123],
    [30, 48, 109, 127], [21, 28, 111, 127], [15, 18, 113, 122],
    [34, 21, 93, 127], [34, 25, 93, 127], [13, 5, 114, 123],
  ],
  elves: [
    [28, 40, 109, 122], [9, 28, 119, 123], [6, 18, 118, 122],
    [26, 24, 84, 127], [24, 25, 86, 127], [20, 20, 91, 122],
    [18, 30, 93, 127], [12, 19, 100, 126], [10, 16, 102, 122],
    [13, 38, 99, 122], [4, 27, 107, 123], [3, 17, 110, 123],
  ],
  orcs: [
    [25, 25, 108, 127], [12, 26, 112, 127], [13, 20, 112, 122],
    [13, 34, 108, 127], [13, 15, 109, 125], [2, 11, 123, 123],
    [33, 33, 91, 122], [37, 29, 101, 127], [13, 12, 112, 122],
    [8, 42, 115, 123], [7, 23, 116, 123], [0, 17, 127, 123],
  ],
  dwarves: [
    [30, 37, 103, 122], [23, 23, 105, 122], [22, 20, 106, 122],
    [15, 28, 117, 127], [14, 14, 117, 124], [9, 5, 121, 123],
    [33, 29, 95, 122], [30, 21, 97, 126], [19, 7, 107, 122],
    [16, 37, 109, 127], [15, 16, 110, 122], [13, 11, 115, 122],
  ],
}).map(([race, rows]) => [race, rows.map(([left, top, right, bottom]) => ({ left, top, right, bottom }))]));

const TOWER_SPRITES = {};
for (const race of Object.keys(RACES)) {
  const image = new Image();
  image.onerror = () => console.error(`Could not load tower sprites for ${race}.`);
  image.onload = () => {
    if (image.naturalWidth !== 512 || image.naturalHeight !== 1536) {
      console.error(`Unexpected tower sprite dimensions for ${race}.`);
      TOWER_SPRITE_BOUNDS[race] = [];
    }
  };
  image.src = `assets/towers/phases-${race}.png`;
  TOWER_SPRITES[race] = image;
}

const PROJECTILE_ART = new Image();
PROJECTILE_ART.onerror = () => console.error('Could not load projectile sprites.');
PROJECTILE_ART.src = 'assets/towers/projectiles.png';
const PROJECTILE_ROWS = {
  arrow: 0, bolt: 1, cannon: 2, arcane: 3, poison: 4, sun: 5, frost: 6, seed: 7,
  spear: 8, boulder: 9, fire: 10, shock: 11, dbolt: 12, steam: 13, lightning: 14, lava: 15,
};

function glow(c, x, y, rad, color, a) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y, 0, x, y, rad);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = a === undefined ? 1 : a;
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill();
  c.restore();
}

function polyPath(c, n, rad, rot) {
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = rot + i * TAU / n;
    i ? c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
}

function gearPath(c, rad, teeth, rot) {
  const w = TAU / teeth * 0.3;
  c.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = rot + i * TAU / teeth;
    const pts = [[.78, -w * 1.3], [1, -w * .7], [1, w * .7], [.78, w * 1.3]];
    pts.forEach(([k, d], j) => {
      const x = Math.cos(a + d) * rad * k, y = Math.sin(a + d) * rad * k;
      (i === 0 && j === 0) ? c.moveTo(x, y) : c.lineTo(x, y);
    });
  }
  c.closePath();
}

function zigzag(c, x1, y1, x2, y2, seed, amp, segs) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  c.beginPath(); c.moveTo(x1, y1);
  for (let i = 1; i < segs; i++) {
    const k = i / segs, o = (rnd(seed + i * 3.1) - 0.5) * 2 * amp;
    c.lineTo(x1 + dx * k + nx * o, y1 + dy * k + ny * o);
  }
  c.lineTo(x2, y2);
}

function flame(c, x, y, s, tm, seed) {
  glow(c, x, y, s * 2.4, 'rgba(255,120,30,.9)', 0.5);
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + tm * 1.5 + seed;
    const d = s * (0.45 + 0.2 * Math.sin(tm * 7 + i * 2 + seed));
    c.fillStyle = 'rgba(255,140,30,.55)';
    c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 0.42, 0, TAU); c.fill();
  }
  c.fillStyle = 'rgba(255,220,90,.8)';
  c.beginPath(); c.arc(x, y, s * 0.5 * (1 + 0.1 * Math.sin(tm * 9 + seed)), 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,220,.9)';
  c.beginPath(); c.arc(x, y, s * 0.22, 0, TAU); c.fill();
  c.restore();
}

const rot = (c, a, fn) => { c.save(); c.rotate(a); fn(); c.restore(); };

/* ---------- Återanvändbara vapen (pekar mot +x) ---------- */
function bow(c, r, wood, recoil, arrowCol, withArrow, vine) {
  c.save(); c.lineCap = 'round';
  c.strokeStyle = wood; c.lineWidth = r * 0.13;
  c.beginPath(); c.arc(-r * .35, 0, r * .7, -1.1, 1.1); c.stroke();
  if (vine) {
    c.strokeStyle = '#4fa83d'; c.lineWidth = r * 0.05;
    c.beginPath(); c.arc(-r * .35, 0, r * .7, -1.1, 1.1); c.stroke();
    c.fillStyle = '#7fd35a';
    for (let i = 0; i < 5; i++) {
      const a = -1 + i * 0.5;
      c.beginPath(); c.ellipse(-r * .35 + Math.cos(a) * r * .74, Math.sin(a) * r * .74, r * .09, r * .045, a, 0, TAU); c.fill();
    }
  }
  const tipX = -r * .35 + Math.cos(1.1) * r * .7, tipY = Math.sin(1.1) * r * .7;
  const nx = tipX - r * .28 * (1 - recoil);
  c.strokeStyle = '#efe6c8'; c.lineWidth = r * .035;
  c.beginPath(); c.moveTo(tipX, -tipY); c.lineTo(nx, 0); c.lineTo(tipX, tipY); c.stroke();
  if (withArrow && recoil < 0.6) {
    c.strokeStyle = arrowCol; c.lineWidth = r * .06;
    c.beginPath(); c.moveTo(nx, 0); c.lineTo(nx + r * 1.05, 0); c.stroke();
    c.fillStyle = arrowCol;
    c.beginPath(); c.moveTo(nx + r * 1.25, 0); c.lineTo(nx + r * .98, -r * .1); c.lineTo(nx + r * .98, r * .1); c.fill();
  }
  c.restore();
}

function crossbow(c, r, lv, wood, metal, tip, recoil, tipGlow) {
  const w = r * (0.5 + 0.08 * lv);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = wood; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .04;
  c.beginPath(); c.rect(-r * .6, -r * .08, r * 1.15, r * .16); c.fill(); c.stroke();
  c.strokeStyle = metal; c.lineWidth = r * (0.09 + 0.02 * lv);
  c.beginPath(); c.moveTo(r * .1, -w); c.quadraticCurveTo(r * .55, 0, r * .1, w); c.stroke();
  const nx = r * .1 - r * .3 * (1 - recoil);
  c.strokeStyle = '#efe6c8'; c.lineWidth = r * .03;
  c.beginPath(); c.moveTo(r * .1, -w); c.lineTo(nx, 0); c.lineTo(r * .1, w); c.stroke();
  if (recoil < 0.6) {
    const bolts = lv >= 3 ? 3 : lv >= 2 ? 2 : 1;
    for (let i = 0; i < bolts; i++) {
      const oy = (i - (bolts - 1) / 2) * r * .17;
      c.strokeStyle = '#4a3320'; c.lineWidth = r * .06;
      c.beginPath(); c.moveTo(nx, oy); c.lineTo(nx + r * 1.0, oy); c.stroke();
      c.fillStyle = tip;
      c.beginPath(); c.moveTo(nx + r * 1.22, oy); c.lineTo(nx + r * .95, oy - r * .1); c.lineTo(nx + r * .95, oy + r * .1); c.fill();
      if (tipGlow) glow(c, nx + r * 1.15, oy, r * .35, tipGlow, 0.7);
    }
  }
  c.restore();
}

function cannon(c, r, lv, metal, band, recoil, glowCol, flash) {
  const hw = r * (0.19 + 0.04 * lv), back = recoil * r * 0.2;
  c.save(); c.translate(-back, 0); c.lineJoin = 'round';
  c.fillStyle = metal; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = r * .05;
  c.beginPath(); c.roundRect(-r * .4, -hw, r * 1.15, hw * 2, hw * .4); c.fill(); c.stroke();
  c.fillStyle = band;
  [0.05, 0.5, 0.72].forEach(x => c.fillRect(r * x, -hw * 1.12, r * .09, hw * 2.24));
  c.fillStyle = '#23252a';
  c.beginPath(); c.arc(-r * .3, 0, hw * 1.05, 0, TAU); c.fill(); c.stroke();
  c.restore();
  if (flash > 0) glow(c, r * .85, 0, r * .8, glowCol, flash);
}

/* ---------- Ramar per folk ---------- */
function drawFrame(c, r, race, lv, inner, tm, pal) {
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(0,0,0,.55)';
  c.lineWidth = Math.max(1.5, r * .07);
  if (race === 'humans') {
    c.fillStyle = '#7a5230';
    c.beginPath(); c.arc(0, 0, r * .98, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = '#4f3219'; c.lineWidth = r * .03;
    for (let i = 0; i < 16; i++) {
      const a = i * TAU / 16;
      c.beginPath(); c.moveTo(Math.cos(a) * r * .8, Math.sin(a) * r * .8); c.lineTo(Math.cos(a) * r * .97, Math.sin(a) * r * .97); c.stroke();
    }
    if (lv >= 2) {
      c.fillStyle = '#a3a8b0'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = r * .03;
      for (let i = 0; i < 8; i++) {
        c.save(); c.rotate(i * TAU / 8);
        c.beginPath(); c.rect(r * .8, -r * .1, r * .17, r * .2); c.fill(); c.stroke();
        c.restore();
      }
    }
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = r * .06;
    c.fillStyle = inner;
    c.beginPath(); c.arc(0, 0, r * .78, 0, TAU); c.fill(); c.stroke();
    if (lv >= 3) { c.strokeStyle = '#e0b84a'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .84, 0, TAU); c.stroke(); }
  } else if (race === 'elves') {
    c.fillStyle = '#cdbb78';
    c.beginPath(); c.arc(0, 0, r * .98, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#f2ecd0'; c.lineWidth = r * .04;
    c.beginPath(); c.arc(0, 0, r * .86, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#4f9b3d'; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = r * .02;
    const n = 6 + lv * 3;
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + Math.sin(tm * 1.5 + i) * 0.03;
      c.beginPath(); c.ellipse(Math.cos(a) * r * .92, Math.sin(a) * r * .92, r * .13, r * .06, a + Math.PI / 2 * 0, 0, TAU); c.fill(); c.stroke();
    }
    if (lv >= 2) {
      c.strokeStyle = '#d8b440'; c.lineWidth = r * .03;
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; c.beginPath(); c.arc(Math.cos(a) * r * .86, Math.sin(a) * r * .86, r * .07, 0, TAU); c.stroke(); }
    }
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = r * .05; c.fillStyle = inner;
    c.beginPath(); c.arc(0, 0, r * .74, 0, TAU); c.fill(); c.stroke();
  } else if (race === 'orcs') {
    const n = 10 + lv * 3, len = r * (1.12 + .05 * lv);
    c.fillStyle = '#dcd1b3'; c.lineWidth = r * .03;
    for (let i = 0; i < n; i++) {
      c.save(); c.rotate(i * TAU / n);
      c.beginPath(); c.moveTo(r * .85, -r * .1); c.lineTo(len, 0); c.lineTo(r * .85, r * .1); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    c.fillStyle = '#5a3720'; c.lineWidth = r * .07;
    c.beginPath(); c.arc(0, 0, r * .96, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = '#3a2210'; c.lineWidth = r * .03;
    for (let i = 0; i < 14; i++) {
      const a = i * TAU / 14;
      c.beginPath(); c.moveTo(Math.cos(a) * r * .78, Math.sin(a) * r * .78); c.lineTo(Math.cos(a) * r * .95, Math.sin(a) * r * .95); c.stroke();
    }
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = r * .06; c.fillStyle = inner;
    c.beginPath(); c.arc(0, 0, r * .78, 0, TAU); c.fill(); c.stroke();
    if (lv >= 3) {
      c.strokeStyle = '#ff5a3c'; c.lineWidth = r * .04;
      c.beginPath(); c.arc(0, 0, r * .84, 0, TAU); c.stroke();
      glow(c, 0, 0, r * 1.1, 'rgba(255,60,20,.8)', 0.25);
    }
  } else { // dvärgar
    polyPath(c, 8, r * .98, Math.PI / 8); c.fillStyle = '#6a7078'; c.fill(); c.stroke();
    polyPath(c, 8, r * .86, Math.PI / 8); c.fillStyle = lv >= 2 ? '#b87333' : '#9aa1ab'; c.fill(); c.stroke();
    polyPath(c, 8, r * .72, Math.PI / 8); c.fillStyle = inner; c.fill(); c.stroke();
    c.fillStyle = lv >= 2 ? '#f0c27a' : '#d8dce2';
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8 + Math.PI / 8;
      c.beginPath(); c.arc(Math.cos(a) * r * .8, Math.sin(a) * r * .8, r * .045, 0, TAU); c.fill();
    }
    if (lv >= 2) {
      for (let i = 0; i < 4; i++) {
        const a = i * TAU / 4 + Math.PI / 4;
        c.save(); c.translate(Math.cos(a) * r * .8, Math.sin(a) * r * .8);
        gearPath(c, r * .15, 8, tm * (i % 2 ? 1 : -1)); c.fillStyle = '#5c3a1a'; c.fill(); c.stroke();
        c.restore();
      }
    }
  }
}

/* ---------- Överdelar: TOPS[folk][plats](c, r, nivå, vinkel, tid, fx) ---------- */
const INNER = {
  humans: ['#35609e', '#8a8f98', '#6e737c', '#27508f'],
  elves: ['#5a9a40', '#f3e8b8', '#aebccd', '#5c8a3a'],
  orcs: ['#8a5a36', '#7a4e2a', '#3a3030', '#cdbd98'],
  dwarves: ['#7d838c', '#70767e', '#a07a3a', '#34302e'],
};

const TOPS = {
  humans: [
    (c, r, lv, ang, tm, fx) => { // Skvattorn -> Bågskyttetorn
      c.strokeStyle = 'rgba(10,30,70,.55)'; c.lineWidth = r * .03;
      for (let i = 1; i <= 4; i++) { c.beginPath(); c.arc(0, 0, r * .17 * i, 0, TAU); c.stroke(); }
      const n = lv >= 2 ? 4 : 2;
      c.strokeStyle = '#7a5230'; c.lineWidth = r * .1; c.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const a = i * Math.PI / n + Math.PI / 4;
        c.beginPath(); c.moveTo(Math.cos(a) * r * .7, Math.sin(a) * r * .7); c.lineTo(-Math.cos(a) * r * .7, -Math.sin(a) * r * .7); c.stroke();
      }
      rot(c, ang, () => {
        const bows = lv >= 3 ? 3 : lv >= 2 ? 2 : 1, sc = bows === 1 ? .62 : bows === 2 ? .5 : .42;
        for (let i = 0; i < bows; i++) {
          c.save(); c.translate(0, (i - (bows - 1) / 2) * r * .33);
          bow(c, r * sc * 1.2, '#5b3a1a', fx.recoil, '#f2ead0', true);
          c.restore();
        }
      });
      c.fillStyle = '#5b3a1a'; c.beginPath(); c.arc(0, 0, r * .1, 0, TAU); c.fill();
    },
    (c, r, lv, ang, tm, fx) => { // Ballista -> Tung ballista
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = r * .03;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * .75, Math.sin(a) * r * .75); c.stroke(); }
      rot(c, ang, () => crossbow(c, r * (lv >= 2 ? 1 : .88), lv, '#6b4a2b', lv >= 2 ? '#4a4f58' : '#7a5a35', lv >= 3 ? '#f2d27a' : '#cfd3da', fx.recoil, lv >= 3 ? 'rgba(255,200,90,.9)' : null));
    },
    (c, r, lv, ang, tm, fx) => { // Kanon -> Tung mörsare
      polyPath(c, 6, r * .68, 0); c.fillStyle = 'rgba(0,0,0,.18)'; c.fill();
      if (lv >= 2) { c.fillStyle = '#23252a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-r * .5 + i * r * .13, r * .5, r * .07, 0, TAU); c.fill(); } }
      rot(c, ang, () => cannon(c, r, lv, lv >= 2 ? '#a8782f' : '#3a3d44', lv >= 3 ? '#e8c66a' : lv >= 2 ? '#6b4a1a' : '#8a8f98', fx.recoil, 'rgba(255,170,60,.9)', fx.flash));
    },
    (c, r, lv, ang, tm, fx) => { // Magikertorn -> Arkan spira
      c.strokeStyle = 'rgba(120,200,255,.6)'; c.lineWidth = r * .04;
      c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.stroke();
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + tm * .3; c.fillStyle = 'rgba(160,220,255,.85)'; c.beginPath(); c.arc(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .04, 0, TAU); c.fill(); }
      glow(c, 0, 0, r * (.8 + fx.flash * .4), 'rgba(90,170,255,.9)', 0.55);
      if (lv === 1) {
        c.save(); c.rotate(tm * .6); polyPath(c, 4, r * .34, 0);
        c.fillStyle = '#9ad8ff'; c.strokeStyle = '#e8f8ff'; c.lineWidth = r * .04; c.fill(); c.stroke(); c.restore();
      } else {
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r * .36);
        g.addColorStop(0, '#fff'); g.addColorStop(.5, '#8fd8ff'); g.addColorStop(1, '#2d6cd6');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .34, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(190,235,255,.9)'; c.lineWidth = r * .04;
        for (let i = 0; i < 2; i++) { c.save(); c.rotate(tm * (i ? -.9 : .9) + i); c.beginPath(); c.ellipse(0, 0, r * .6, r * .24, 0, 0, TAU); c.stroke(); c.restore(); }
      }
      if (lv >= 3) for (let i = 0; i < 3; i++) {
        const a = tm * 1.4 + i * TAU / 3;
        c.save(); c.translate(Math.cos(a) * r * .62, Math.sin(a) * r * .62); c.rotate(a);
        polyPath(c, 4, r * .12, 0); c.fillStyle = '#e8fbff'; c.fill(); c.restore();
      }
    },
  ],

  elves: [
    (c, r, lv, ang, tm, fx) => { // Bågskyttetorn -> Glade Bow
      c.fillStyle = 'rgba(40,110,40,.9)'; c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = r * .02;
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + Math.sin(tm + i) * .08;
        c.beginPath(); c.ellipse(Math.cos(a) * r * .45, Math.sin(a) * r * .45, r * .3, r * .13, a, 0, TAU); c.fill(); c.stroke();
      }
      rot(c, ang, () => {
        const sc = lv >= 3 ? 1.05 : lv >= 2 ? .95 : .8;
        bow(c, r * sc, lv >= 2 ? '#8a6a30' : '#7a5a2a', fx.recoil, '#8cf07a', true, lv >= 2);
        if (lv >= 3) { c.save(); c.translate(0, 0); c.rotate(.0); glow(c, r * .6, 0, r * .5, 'rgba(120,255,120,.8)', .5); c.restore(); }
      });
      if (lv >= 2) { c.fillStyle = '#ffd6e8'; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .5; c.beginPath(); c.arc(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .05, 0, TAU); c.fill(); } }
    },
    (c, r, lv, ang, tm, fx) => { // Solspira -> Solstråle
      glow(c, 0, 0, r * (.95 + (fx.active ? .25 : 0)), 'rgba(255,200,60,1)', 0.7);
      const rays = 8 + lv * 4;
      c.save(); c.rotate(tm * .5); c.fillStyle = '#ffd54a'; c.strokeStyle = 'rgba(180,120,0,.6)'; c.lineWidth = r * .02;
      for (let i = 0; i < rays; i++) {
        const a = i * TAU / rays, len = r * (.55 + .09 * lv) * (i % 2 ? 1 : .78);
        c.beginPath(); c.moveTo(Math.cos(a - .12) * r * .28, Math.sin(a - .12) * r * .28);
        c.lineTo(Math.cos(a) * len, Math.sin(a) * len); c.lineTo(Math.cos(a + .12) * r * .28, Math.sin(a + .12) * r * .28); c.closePath(); c.fill(); c.stroke();
      }
      c.restore();
      if (lv >= 2) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,230,120,.7)'; c.lineWidth = r * .05;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, r * (.4 + i * .1), tm * (1 + i * .3) + i * 2, tm * (1 + i * .3) + i * 2 + 1.6); c.stroke(); }
        c.restore();
      }
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * .3);
      g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#f2a91a');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .28, 0, TAU); c.fill();
      glow(c, Math.cos(ang) * r * .4, Math.sin(ang) * r * .4, r * .3, 'rgba(255,255,200,1)', 0.8);
    },
    (c, r, lv, ang, tm, fx) => { // Månstråle -> Månspegel
      glow(c, 0, 0, r * .95, 'rgba(120,190,255,.9)', 0.35 + fx.flash * .4);
      c.save(); c.beginPath(); c.arc(0, 0, r * .5, 0, TAU); c.clip();
      c.fillStyle = '#e8f1ff'; c.beginPath(); c.rect(-r, -r, r * 2, r * 2); c.arc(r * .22, -r * .08, r * .42, 0, TAU); c.fill('evenodd'); c.restore();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * .03; c.beginPath(); c.arc(0, 0, r * .5, 0, TAU); c.stroke();
      c.fillStyle = '#6fd8ff'; c.beginPath(); c.arc(r * .22, -r * .05, r * .14, 0, TAU); c.fill();
      glow(c, r * .22, -r * .05, r * .35, '#6fd8ff', .9);
      if (lv >= 2) {
        c.save(); c.rotate(tm * .5);
        for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * TAU / 6); c.fillStyle = '#d6ecff'; c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = r * .02; c.beginPath(); c.ellipse(r * .68, 0, r * .1, r * .06, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
        c.restore();
      }
      const ph = (tm * .7) % 1;
      c.strokeStyle = `rgba(180,230,255,${.5 * (1 - ph)})`; c.lineWidth = r * .04;
      c.beginPath(); c.arc(0, 0, r * (.3 + ph * .55), 0, TAU); c.stroke();
      if (lv >= 3) for (let i = 0; i < 4; i++) {
        const a = tm * 1.2 + i * TAU / 4;
        glow(c, Math.cos(a) * r * .72, Math.sin(a) * r * .72, r * .16, '#cfeaff', 1);
      }
    },
    (c, r, lv, ang, tm, fx) => { // Naturtotem -> Ur-Treant
      const n = 5 + lv, sw = Math.sin(tm * 1.3) * .04;
      for (let layer = 0; layer < 2; layer++) {
        for (let i = 0; i < n; i++) {
          const a = i * TAU / n + sw + layer * .5, d = r * (layer ? .22 : .42);
          c.fillStyle = layer ? '#5fae45' : '#3f8a35'; c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = r * .03;
          c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, r * (layer ? .28 : .32) * (1 + .03 * lv), 0, TAU); c.fill(); c.stroke();
        }
      }
      c.fillStyle = '#6b4a2b'; c.beginPath(); c.arc(0, 0, r * .2, 0, TAU); c.fill();
      const p = .5 + .5 * Math.sin(tm * 3) + fx.flash;
      glow(c, 0, 0, r * .55, 'rgba(120,255,120,.9)', .45 + .3 * p);
      c.fillStyle = '#c9ffb0'; c.beginPath(); c.arc(0, 0, r * .1, 0, TAU); c.fill();
      if (lv >= 2) for (let i = 0; i < 3; i++) {
        const a = i * TAU / 3 + .6; glow(c, Math.cos(a) * r * .6, Math.sin(a) * r * .6, r * .2, '#ffd66a', .9);
      }
      if (lv >= 3) { c.fillStyle = '#ffb8dc'; for (let i = 0; i < 7; i++) { const a = i * 2.4; c.beginPath(); c.arc(Math.cos(a) * r * (.3 + .3 * rnd(i)), Math.sin(a) * r * (.3 + .3 * rnd(i + 9)), r * .06, 0, TAU); c.fill(); } }
    },
  ],

  orcs: [
    (c, r, lv, ang, tm, fx) => { // Taggtorn -> Spjutkastare
      c.fillStyle = '#e9e1c8'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .04;
      c.beginPath(); c.arc(0, -r * .02, r * .3, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.rect(-r * .15, r * .2, r * .3, r * .14); c.fill(); c.stroke();
      c.fillStyle = '#222'; c.beginPath(); c.arc(-r * .12, -r * .05, r * .07, 0, TAU); c.arc(r * .12, -r * .05, r * .07, 0, TAU); c.fill();
      rot(c, ang, () => {
        const n = lv >= 3 ? 3 : 1;
        for (let i = 0; i < n; i++) {
          c.save(); c.translate(-fx.recoil * r * .25, (i - (n - 1) / 2) * r * .32);
          c.strokeStyle = '#6b4423'; c.lineWidth = r * .08; c.lineCap = 'round';
          c.beginPath(); c.moveTo(-r * .6, 0); c.lineTo(r * .75, 0); c.stroke();
          c.fillStyle = '#c8ccd2'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .03;
          c.beginPath(); c.moveTo(r * 1.0, 0); c.lineTo(r * .7, -r * .11); c.lineTo(r * .7, r * .11); c.closePath(); c.fill(); c.stroke();
          if (lv >= 2) flame(c, r * .98, 0, r * (.12 + .02 * lv), tm, i);
          c.restore();
        }
      });
    },
    (c, r, lv, ang, tm, fx) => { // Katapult -> Eldkatapult
      rot(c, ang, () => {
        c.fillStyle = '#6b4423'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .04;
        c.beginPath(); c.rect(-r * .65, -r * .5, r * 1.3, r * 1.0); c.fill(); c.stroke();
        c.strokeStyle = '#4a2c14'; c.lineWidth = r * .09;
        c.beginPath(); c.moveTo(-r * .65, -r * .5); c.lineTo(r * .65, r * .5); c.moveTo(-r * .65, r * .5); c.lineTo(r * .65, -r * .5); c.stroke();
        if (lv >= 2) { c.strokeStyle = '#6a6e75'; c.lineWidth = r * .06; c.strokeRect(-r * .6, -r * .45, r * 1.2, r * .9); }
        const bx = -r * .55 + r * 1.15 * fx.recoil;
        c.strokeStyle = '#8a5a2b'; c.lineWidth = r * .12; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-r * .05, 0); c.lineTo(bx, 0); c.stroke();
        c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(bx, 0, r * .22, 0, TAU); c.fill(); c.stroke();
        if (fx.recoil < .35) { c.fillStyle = lv >= 2 ? '#b85a1a' : '#8a8f98'; c.beginPath(); c.arc(bx, 0, r * .16, 0, TAU); c.fill(); }
        if (lv >= 2) flame(c, bx, 0, r * (.14 + .02 * lv), tm, 3);
        c.fillStyle = '#2a1a0c'; c.beginPath(); c.arc(-r * .05, 0, r * .1, 0, TAU); c.fill();
      });
    },
    (c, r, lv, ang, tm, fx) => { // Eldtotem -> Magmatotem
      if (lv >= 2) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,110,20,.85)'; c.lineWidth = r * .05;
        for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + .3; zigzag(c, Math.cos(a) * r * .25, Math.sin(a) * r * .25, Math.cos(a) * r * .72, Math.sin(a) * r * .72, i * 5, r * .08, 4); c.stroke(); }
        c.restore();
        c.fillStyle = '#e8dfc4'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = r * .03;
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * .6, -r * .6); c.quadraticCurveTo(s * r * .95, -r * .75, s * r * .85, -r * 1.0); c.quadraticCurveTo(s * r * .78, -r * .72, s * r * .5, -r * .5); c.closePath(); c.fill(); c.stroke(); }
      }
      flame(c, 0, 0, r * (.3 + .06 * lv + fx.flash * .08), tm, lv);
      glow(c, 0, 0, r * 1.3, 'rgba(255,90,10,.7)', .18 + lv * .04);
    },
    (c, r, lv, ang, tm, fx) => { // Krigstrumma -> Skallpost
      c.fillStyle = '#d9c9a3'; c.strokeStyle = '#7a5a35'; c.lineWidth = r * .06;
      c.beginPath(); c.arc(0, 0, r * .62, 0, TAU); c.fill(); c.stroke();
      c.strokeStyle = '#5a3a1a'; c.lineWidth = r * .03;
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; c.beginPath(); c.moveTo(Math.cos(a) * r * .5, Math.sin(a) * r * .5); c.lineTo(Math.cos(a + .2) * r * .62, Math.sin(a + .2) * r * .62); c.stroke(); }
      c.fillStyle = 'rgba(150,110,60,.4)'; c.beginPath(); c.arc(0, 0, r * .28, 0, TAU); c.fill();
      if (lv >= 2) {
        c.fillStyle = '#efe6cc'; c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = r * .03;
        c.beginPath(); c.arc(0, -r * .04, r * .2, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#222'; c.beginPath(); c.arc(-r * .07, -r * .06, r * .045, 0, TAU); c.arc(r * .07, -r * .06, r * .045, 0, TAU); c.fill();
      }
      for (let k = 0; k < 2; k++) {
        const sx = k ? r * .3 : -r * .3, active = (fx.alt === k) ? fx.recoil : 0;
        c.save(); c.translate(sx, r * .05); c.rotate((k ? .5 : -.5) - active * (k ? .6 : -.6));
        c.strokeStyle = '#8a5a2b'; c.lineWidth = r * .07; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * .5); c.stroke();
        c.fillStyle = '#5a3a1a'; c.beginPath(); c.arc(0, -r * .52, r * .09, 0, TAU); c.fill(); c.restore();
      }
      for (const s of [-1, 1]) {
        c.save(); c.translate(s * r * .72, -r * .7); c.rotate(Math.sin(tm * 2 + s) * .12);
        if (lv >= 2) flame(c, 0, 0, r * .12 + lv * r * .02, tm, s);
        else { c.fillStyle = '#b8352a'; c.strokeStyle = '#3a1a10'; c.lineWidth = r * .02; c.beginPath(); c.moveTo(-r * .1, 0); c.lineTo(r * .12, -r * .05); c.lineTo(r * .12, r * .15); c.lineTo(-r * .1, r * .2); c.closePath(); c.fill(); c.stroke(); }
        c.restore();
      }
      if (fx.flash > 0) { c.strokeStyle = `rgba(255,220,140,${fx.flash})`; c.lineWidth = r * .08; c.beginPath(); c.arc(0, 0, r * (.7 + (1 - fx.flash) * .3), 0, TAU); c.stroke(); }
    },
  ],

  dwarves: [
    (c, r, lv, ang, tm, fx) => { // Runtorn -> Tung armbåst
      gearPath(c, r * .52, 10, tm * .3); c.fillStyle = '#b87333'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .04; c.fill(); c.stroke();
      c.fillStyle = '#5c3a1a'; c.beginPath(); c.arc(0, 0, r * .16, 0, TAU); c.fill();
      if (lv >= 3) glow(c, 0, 0, r * .5, 'rgba(255,170,60,.9)', .5);
      rot(c, ang, () => crossbow(c, r * .9, lv + 0.5, '#5b3a1a', '#8a9099', '#d8dce2', fx.recoil, lv >= 3 ? 'rgba(255,170,60,.9)' : null));
    },
    (c, r, lv, ang, tm, fx) => { // Ångkanon -> Belägringsmörsare
      for (const s of [-1, 1]) {
        const vx = -r * .5, vy = s * r * .5;
        c.fillStyle = '#4a4f58'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .03;
        c.beginPath(); c.arc(vx, vy, r * .14, 0, TAU); c.fill(); c.stroke();
        for (let k = 0; k < 3; k++) {
          const ph = (tm * .6 + k / 3 + (s > 0 ? .4 : 0)) % 1;
          c.fillStyle = `rgba(255,255,255,${.4 * (1 - ph)})`;
          c.beginPath(); c.arc(vx - ph * r * .3, vy + s * ph * r * .35, r * (.08 + .18 * ph), 0, TAU); c.fill();
        }
      }
      rot(c, ang, () => cannon(c, r, lv + 1, '#b08a3a', lv >= 3 ? '#e8c66a' : '#6b4a1a', fx.recoil, 'rgba(255,255,255,.9)', fx.flash));
      if (fx.flash > 0) {
        c.fillStyle = `rgba(255,255,255,${fx.flash * .6})`;
        c.beginPath(); c.arc(Math.cos(ang) * r * 1.0, Math.sin(ang) * r * 1.0, r * (.2 + (1 - fx.flash) * .4), 0, TAU); c.fill();
      }
    },
    (c, r, lv, ang, tm, fx) => { // Teslaspira -> Blixtgenerator
      const pulse = .5 + .5 * Math.sin(tm * 5);
      gearPath(c, r * .66, 12, tm * .4); c.fillStyle = '#b87333'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = r * .04; c.fill(); c.stroke();
      c.fillStyle = '#4a3418'; c.beginPath(); c.arc(0, 0, r * .42, 0, TAU); c.fill(); c.stroke();
      glow(c, 0, 0, r * (.75 + .12 * pulse + fx.flash * .3), '#6fd8ff', .85);
      c.fillStyle = '#d6f8ff'; c.beginPath(); c.arc(0, 0, r * .2, 0, TAU); c.fill();
      const n = lv >= 2 ? 6 : 3;
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(150,230,255,.95)'; c.lineWidth = r * .05; c.lineJoin = 'round';
      for (let i = 0; i < n; i++) {
        const a = i * TAU / n + tm * .7;
        zigzag(c, Math.cos(a) * r * .2, Math.sin(a) * r * .2, Math.cos(a) * r * .88, Math.sin(a) * r * .88, Math.floor(tm * 14) * 7 + i * 3, r * .1, 5); c.stroke();
      }
      c.restore();
      if (lv >= 3) { c.strokeStyle = 'rgba(190,240,255,.8)'; c.lineWidth = r * .04; c.beginPath(); c.arc(0, 0, r * .5, tm, tm + 4); c.stroke(); }
    },
    (c, r, lv, ang, tm, fx) => { // Magmasmedja -> Lavakastare
      const pulse = .5 + .5 * Math.sin(tm * 3);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,120,20,${.6 + .3 * pulse})`; c.lineWidth = r * .06; c.lineCap = 'round';
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .2; zigzag(c, Math.cos(a) * r * .2, Math.sin(a) * r * .2, Math.cos(a) * r * .66, Math.sin(a) * r * .66, i * 4, r * .07, 4); c.stroke(); }
      if (lv >= 2) { c.strokeStyle = 'rgba(255,170,50,.8)'; c.lineWidth = r * .08; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, r * .55, tm * .8 + i * 2.1, tm * .8 + i * 2.1 + 1.2); c.stroke(); } }
      c.restore();
      glow(c, 0, 0, r * (.8 + .1 * pulse), 'rgba(255,100,10,.95)', .8);
      c.fillStyle = lv >= 3 ? '#fff3c0' : '#ffb347'; c.beginPath(); c.arc(0, 0, r * (.2 + .03 * pulse), 0, TAU); c.fill();
      rot(c, ang, () => {
        c.fillStyle = '#2a2a2e'; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = r * .04;
        c.beginPath(); c.roundRect(r * .1 - fx.recoil * r * .12, -r * .13, r * .75, r * .26, r * .06); c.fill(); c.stroke();
        glow(c, r * .88, 0, r * (.28 + fx.flash * .3), 'rgba(255,140,40,1)', .9);
      });
    },
  ],
};

/* ---------- Huvudfunktion ---------- */
function drawTower(c, x, y, size, race, slot, level, ang, tm, fx) {
  fx = fx || { recoil: 0, flash: 0, alt: 0, active: false };
  const image = TOWER_SPRITES[race];
  if (image.complete && image.naturalWidth) {
    const drawSize = size * 1.12;
    const dx = x - drawSize / 2, dy = y - drawSize / 2;
    const base = RACES[race].towers[slot].base;
    const phase = fx.flash > .2 ? 2
      : base.kind === 'beam' && fx.active ? (fx.beamT < .2 ? 1 : 2)
      : fx.recoil > 0 ? 3 : fx.charging ? 1 : 0;
    c.drawImage(image, phase * 128, (slot * 3 + level - 1) * 128, 128, 128, dx, dy, drawSize, drawSize);
    return;
  }
  const r = size * 0.45, pal = RACES[race].pal;
  c.save();
  c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,.28)';
  c.beginPath(); c.ellipse(r * .12, r * .52, r * 1.12, r * .55, 0, 0, TAU); c.fill();

  const topY = r * .24, depth = r * .36;
  c.fillStyle = '#302b25';
  c.beginPath();
  c.ellipse(0, topY, r * 1.04, r * .58, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#514536';
  c.beginPath();
  c.moveTo(-r * 1.04, topY);
  c.lineTo(-r * 1.04, topY + depth);
  c.quadraticCurveTo(0, topY + depth + r * .32, r * 1.04, topY + depth);
  c.lineTo(r * 1.04, topY);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(19,17,14,.72)';
  c.lineWidth = Math.max(1.5, r * .06);
  c.stroke();
  c.fillStyle = '#817257';
  c.beginPath(); c.ellipse(0, topY, r * 1.04, r * .58, 0, 0, TAU); c.fill();
  c.strokeStyle = '#b09a6d';
  c.lineWidth = Math.max(1.5, r * .055);
  c.beginPath(); c.ellipse(0, topY, r * .94, r * .49, 0, .12, Math.PI - .12); c.stroke();

  c.translate(0, -r * .16);
  c.scale(1, .82);
  if (level >= 3) glow(c, 0, 0, r * 1.5, pal.glow, 0.26 + 0.08 * Math.sin(tm * 3));
  drawFrame(c, r, race, level, INNER[race][slot], tm, pal);
  c.save();
  c.beginPath(); c.arc(0, 0, r * 1.5, 0, TAU); c.clip();
  TOPS[race][slot](c, r, level, ang, tm, fx);
  c.restore();
  if (level >= 3) {
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = pal.glow; c.lineWidth = r * .06; c.setLineDash([r * .2, r * .45]); c.lineDashOffset = -tm * r * .8;
    c.beginPath(); c.arc(0, 0, r * 1.04, 0, TAU); c.stroke(); c.restore();
  }
  c.fillStyle = '#ffd54a'; c.strokeStyle = 'rgba(0,0,0,.65)'; c.lineWidth = 1;
  for (let i = 0; i < level; i++) {
    const px = (i - (level - 1) / 2) * r * .3;
    c.beginPath(); c.arc(px, r * 1.05, r * .09, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
}
