'use strict';

const GAME_TITLE = 'TD-game'; // byt namn här senare
document.title = GAME_TITLE;
document.getElementById('game-title').textContent = GAME_TITLE;

/* ======================= Konfiguration ======================= */
const CELL = 40;
const COLS = 24;
const ROWS = 15;
const MAX_WAVE = 15;
const START_LIVES = 20;
const START_GOLD = 160;

const PATH_CELLS = [
  [0, 2], [5, 2], [5, 7], [2, 7], [2, 12], [10, 12], [10, 4],
  [14, 4], [14, 10], [18, 10], [18, 2], [23, 2],
];
const WAYPOINTS = PATH_CELLS.map(([c, r]) => ({ x: c * CELL + CELL / 2, y: r * CELL + CELL / 2 }));

const pathSet = new Set();
for (let i = 0; i < PATH_CELLS.length - 1; i++) {
  let [c, r] = PATH_CELLS[i];
  const [tc, tr] = PATH_CELLS[i + 1];
  const dc = Math.sign(tc - c), dr = Math.sign(tr - r);
  while (c !== tc || r !== tr) { pathSet.add(c + ',' + r); c += dc; r += dr; }
  pathSet.add(tc + ',' + tr);
}

const SCENERY = [
  { src: 'assets/atmosphere/stone-garden.png', x: 320, y: 95, w: 72, h: 60 },
  { src: 'assets/atmosphere/stone-garden.png', x: 820, y: 355, w: 64, h: 54 },
  { src: 'assets/atmosphere/house-market.png', x: 268, y: 8, w: 150, h: 118, collision: { x: 268, y: 8, w: 150, h: 110 } },
  { src: 'assets/atmosphere/house-stall.png', x: 620, y: 4, w: 105, h: 156, collision: { x: 620, y: 4, w: 105, h: 140 } },
  { src: 'assets/atmosphere/house-brick.png', x: 786, y: 224, w: 105, h: 163, collision: { x: 786, y: 224, w: 105, h: 148 } },
  { src: 'assets/atmosphere/village-props.png', x: 475, y: 38, w: 110, h: 58 },
];

const blockedCells = new Set();

function rebuildBlockedCells() {
  blockedCells.clear();
  for (const item of SCENERY) {
    if (!item.collision) continue;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
        if (x < item.collision.x || x >= item.collision.x + item.collision.w ||
            y < item.collision.y || y >= item.collision.y + item.collision.h) continue;
        const sx = Math.floor((x - item.x) * item.image.naturalWidth / item.w);
        const sy = Math.floor((y - item.y) * item.image.naturalHeight / item.h);
        const alpha = item.alpha ? item.alpha[(sy * item.image.naturalWidth + sx) * 4 + 3] : 255;
        if (alpha > 64) blockedCells.add(c + ',' + r);
      }
    }
  }
}

for (const item of SCENERY) {
  item.image = new Image();
  item.image.onerror = () => console.error(`Kunde inte läsa kartdekorationen: ${item.src}`);
  if (item.collision) {
    item.image.onload = () => {
      const mask = document.createElement('canvas');
      mask.width = item.image.naturalWidth;
      mask.height = item.image.naturalHeight;
      const maskContext = mask.getContext('2d');
      maskContext.drawImage(item.image, 0, 0);
      item.alpha = maskContext.getImageData(0, 0, mask.width, mask.height).data;
      rebuildBlockedCells();
    };
  }
  item.image.src = item.src;
}
rebuildBlockedCells();

const ENEMY_TYPES = {
  grunt:  { hp: 32,  speed: 55,  gold: 5,   color: '#7cb342', r: 11, leak: 1, armor: 0, sprite: 'rat-run' },
  runner: { hp: 22,  speed: 100, gold: 6,   color: '#ffb300', r: 9,  leak: 1, armor: 0, sprite: 'bat-fly' },
  tank:   { hp: 130, speed: 36,  gold: 14,  color: '#8d6e63', r: 14, leak: 2, armor: 0.4, sprite: 'slime-walk' },
  boss:   { hp: 900, speed: 30,  gold: 120, color: '#7b1fa2', r: 20, leak: 5, armor: 0.3, boss: true, sprite: 'mimic-walk' },
};

const ENEMY_SPRITES = {};
for (const [kind, type] of Object.entries(ENEMY_TYPES)) {
  const image = new Image();
  image.onerror = () => console.error(`Kunde inte läsa monsterbilden: ${type.sprite}`);
  image.src = `assets/monsters/${type.sprite}.png`;
  ENEMY_SPRITES[kind] = image;
}

const PATH_TILE = new Image();
PATH_TILE.onerror = () => console.error('Kunde inte läsa PALands-markplattan.');
PATH_TILE.src = 'assets/tiles/palands-dirt.png';

const GROUND_TILE = new Image();
GROUND_TILE.onerror = () => console.error('Kunde inte läsa PALands-stenmarken.');
GROUND_TILE.src = 'assets/tiles/palands-stone.png';

const PORTAL_ACTIVE = new Image();
PORTAL_ACTIVE.onerror = () => console.error('Kunde inte läsa portalens aktiva sprite.');
PORTAL_ACTIVE.src = 'assets/portal/portal-electric.png';

const PORTAL_CLOSING = new Image();
PORTAL_CLOSING.onerror = () => console.error('Kunde inte läsa portalens stängningsanimation.');
PORTAL_CLOSING.src = 'assets/portal/portal-electric-close.png';

const GAME_AUDIO = (() => {
  let enabled = true;
  let started = false;
  const ambience = new Audio('assets/audio/deep_forest_loop_01.wav');
  const drums = new Audio('assets/audio/war_drums_loop_01.wav');
  ambience.loop = true;
  ambience.volume = 0.3;
  drums.loop = true;
  drums.volume = 0.16;

  function play(audio) {
    const result = audio.play();
    if (result && typeof result.catch === 'function') {
      result.catch(error => console.warn(`Kunde inte spela ljudet ${audio.src}`, error));
    }
  }

  function effect(file, volume) {
    if (!enabled) return;
    const audio = new Audio(`assets/audio/${file}`);
    audio.volume = volume;
    play(audio);
  }

  return {
    start() {
      started = true;
      if (enabled) play(ambience);
    },
    setWave(active) {
      if (!enabled || !started) return;
      if (active) play(drums);
      else drums.pause();
    },
    portalOpening() { effect('gate_opening_01.wav', 0.55); },
    portalClosing() { effect('gate_closing_01.wav', 0.55); },
    waveHorn() { effect('warhorn_01.wav', 0.55); },
    toggle() {
      enabled = !enabled;
      if (enabled && started) {
        play(ambience);
        if (G && G.waveActive) play(drums);
      } else {
        ambience.pause();
        drums.pause();
      }
      return enabled;
    },
    pause() {
      ambience.pause();
      drums.pause();
    },
  };
})();

function buildWave(n) {
  const list = [];
  const hpScale = 1 + (n - 1) * 0.22;
  for (let i = 0; i < 6 + n * 2; i++) list.push('grunt');
  if (n >= 3) for (let i = 0; i < n; i++) list.push('runner');
  if (n >= 5) for (let i = 0; i < Math.floor(n / 2); i++) list.push('tank');
  if (n % 5 === 0) list.push('boss');
  list.sort((a, b) => (a === 'boss') - (b === 'boss') || Math.random() - 0.5);
  return { list, hpScale };
}

/* ======================= Hjälpfunktioner ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; };

const STYLE_COLOR = {
  cannon: '#ffb347', boulder: '#d2b07a', seed: '#9be56a', steam: '#ffffff', lava: '#ff7a1a',
  frost: '#9fdcff', shock: '#ffe0a0', fire: '#ff8a2a', arcane: '#8fd8ff', poison: '#8cf07a',
};

/* ======================= Levande canvas (animerade ikoner) ======================= */
const live = new Set();
function addLive(cv, draw) { live.add({ cv, draw }); }
function tickLive(tm) {
  for (const o of live) {
    if (!o.cv.isConnected) { live.delete(o); continue; }
    if (o.cv.offsetParent === null) continue;
    const c = o.cv.getContext('2d');
    c.clearRect(0, 0, o.cv.width, o.cv.height);
    o.draw(c, tm);
  }
}

function demoFx(tm) {
  const ph = tm % 2.2;
  const k = ph < 0.35 ? 1 - ph / 0.35 : 0;
  return { recoil: k, flash: k, alt: Math.floor(tm / 2.2) % 2, active: true };
}

function towerCanvas(race, slot, level, px) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = px * 2;
  cv.style.width = cv.style.height = px + 'px';
  addLive(cv, (c, tm) => drawTower(c, px, px, px * 1.5, race, slot, level, -0.6 + Math.sin(tm * .8) * .6, tm, demoFx(tm)));
  return cv;
}

/* ======================= Spelstate ======================= */
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let selectedRace = 'humans';
let G = null;

function newGame(raceKey) {
  G = {
    race: raceKey, lives: START_LIVES, gold: START_GOLD, wave: 0, waveActive: false,
    queue: [], spawnTimer: 0, hpScale: 1,
    portal: { state: 'open', elapsed: 0 },
    enemies: [], towers: [], projectiles: [], effects: [], parts: [], zones: [],
    speed: 1, paused: false, over: false, time: 0,
    placing: null, selected: null, mouse: { x: -1, y: -1, inside: false },
  };
  document.getElementById('btn-pause').textContent = '⏸ Paus';
  document.getElementById('btn-speed').textContent = '⏩ x1';
  GAME_AUDIO.start();
  GAME_AUDIO.setWave(false);
  GAME_AUDIO.portalOpening();
  closeOverlay();
  buildTowerButtons();
  updateHud(); updateInfo(); updateWaveButton();
}

/* ======================= Startskärm & tornguide ======================= */
const raceSelectEl = document.getElementById('race-select');

function buildRaceCards() {
  raceSelectEl.innerHTML = '';
  Object.entries(RACES).forEach(([key, race]) => {
    const card = document.createElement('div');
    card.className = 'race-card' + (key === selectedRace ? ' selected' : '');
    const cv = document.createElement('canvas');
    cv.width = 480; cv.height = 120;
    addLive(cv, (c, tm) => {
      const lv = 1 + Math.floor(tm / 3) % 3;
      for (let i = 0; i < 4; i++) {
        const a = -0.5 + Math.sin(tm * .9 + i) * .7;
        drawTower(c, 60 + i * 120, 60, 104, key, i, lv, a, tm + i, demoFx(tm + i * .6));
      }
    });
    card.appendChild(cv);
    card.insertAdjacentHTML('beforeend', `<h3>${race.name}</h3><div class="sv">${race.sv}</div>`);
    card.addEventListener('click', () => {
      selectedRace = key;
      raceSelectEl.querySelectorAll('.race-card').forEach(el => el.classList.toggle('selected', el === card));
    });
    raceSelectEl.appendChild(card);
  });
}

function buildGuide() {
  const el = document.getElementById('guide-body');
  el.innerHTML = '';
  Object.entries(RACES).forEach(([key, race]) => {
    const sec = document.createElement('section');
    sec.className = 'guide-race';
    sec.innerHTML = `<h3>${race.name} <span>${race.sv}</span></h3>`;
    const grid = document.createElement('div');
    grid.className = 'guide-grid';
    race.towers.forEach((d, slot) => {
      const cell = document.createElement('div');
      cell.className = 'guide-cell';
      const row = document.createElement('div');
      row.className = 'guide-row';
      for (let lv = 1; lv <= 3; lv++) {
        row.appendChild(towerCanvas(key, slot, lv, 60));
        if (lv < 3) row.insertAdjacentHTML('beforeend', '<span class="arrow">→</span>');
      }
      cell.appendChild(row);
      cell.insertAdjacentHTML('beforeend',
        `<div class="gnames">${d.names.join(' → ')}</div>
         <div class="gtxt"><b>Attack:</b> ${d.atk}</div>
         <div class="gtxt"><b>Nivå 2:</b> ${d.up[0]}</div>
         <div class="gtxt"><b>Nivå 3:</b> ${d.up[1]}</div>`);
      grid.appendChild(cell);
    });
    sec.appendChild(grid);
    el.appendChild(sec);
  });
}

document.getElementById('start-btn').addEventListener('click', () => {
  document.getElementById('start-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
  document.getElementById('hud-max').textContent = MAX_WAVE;
  newGame(selectedRace);
  lastTs = performance.now();
});
document.getElementById('btn-menu').addEventListener('click', () => {
  GAME_AUDIO.pause();
  document.getElementById('game-screen').classList.add('hidden');
  document.getElementById('start-screen').classList.remove('hidden');
});
document.getElementById('guide-btn').addEventListener('click', () => {
  buildGuide();
  document.getElementById('guide').classList.remove('hidden');
});
document.getElementById('guide-close').addEventListener('click', () => document.getElementById('guide').classList.add('hidden'));

/* ======================= UI ======================= */
const towerListEl = document.getElementById('tower-list');
const infoEl = document.getElementById('info');
const waveBtn = document.getElementById('btn-wave');
const soundBtn = document.getElementById('btn-sound');

soundBtn.addEventListener('click', () => {
  const enabled = GAME_AUDIO.toggle();
  soundBtn.textContent = enabled ? '🔊 Ljud på' : '🔇 Ljud av';
  soundBtn.setAttribute('aria-pressed', String(enabled));
});

function buildTowerButtons() {
  const race = RACES[G.race];
  document.getElementById('race-name').textContent = race.name;
  towerListEl.innerHTML = '';
  race.towers.forEach((d, i) => {
    const b = document.createElement('button');
    b.className = 'tower-btn';
    b.dataset.index = i;
    b.title = d.atk;
    b.innerHTML = `<span class="key">${i + 1}</span>`;
    b.appendChild(towerCanvas(G.race, i, 1, 56));
    b.insertAdjacentHTML('beforeend', `<div class="tname">${d.names[0]}</div><div class="tcost">🪙 ${d.cost}</div>`);
    b.addEventListener('click', () => selectPlacement(i));
    towerListEl.appendChild(b);
  });
}

function selectPlacement(i) {
  if (!G || G.over) return;
  G.placing = G.placing === i ? null : i;
  G.selected = null;
  updateInfo(); refreshTowerButtons();
}

function refreshTowerButtons() {
  towerListEl.querySelectorAll('.tower-btn').forEach(b => {
    const i = +b.dataset.index;
    b.classList.toggle('active', G.placing === i);
    b.classList.toggle('poor', G.gold < towerCost(G.race, i));
  });
}

function updateHud() {
  document.getElementById('hud-lives').textContent = G.lives;
  document.getElementById('hud-gold').textContent = Math.floor(G.gold);
  document.getElementById('hud-wave').textContent = G.wave;
  refreshTowerButtons();
  refreshInfoButtons();
}

function updateWaveButton() {
  if (G.waveActive) { waveBtn.disabled = true; waveBtn.textContent = `Våg ${G.wave} pågår…`; }
  else { waveBtn.disabled = G.over || G.wave >= MAX_WAVE; waveBtn.textContent = `Starta våg ${G.wave + 1}`; }
}

const upgradeCost = t => upgradeCostFor(G.race, t.slot, t.level);
const sellValue = t => Math.round(t.invested * 0.7);

function statRows(s) {
  const rows = [];
  if (s.kind === 'beam') rows.push(['Skada/sek', `${s.dmg} (ökar)`]);
  else rows.push(['Skada', (s.shots > 1 ? `${s.dmg} ×${s.shots}` : s.dmg)]);
  rows.push(['Räckvidd', s.range]);
  if (s.kind !== 'beam') rows.push(['Skott/sek', (1 / s.rate).toFixed(1)]);
  if (s.splash) rows.push(['Sprängradie', s.splash]);
  if (s.pierce) rows.push(['Genomborrar', 'alla på linjen']);
  if (s.ap >= 0.5) rows.push(['Rustning', 'ignoreras']);
  if (s.jumps) rows.push(['Hopp', s.jumps]);
  if (s.poison) rows.push(['Gift', `${s.poison[0]}/s i ${s.poison[1]}s`]);
  if (s.burn) rows.push(['Brand', `${s.burn[0]}/s i ${s.burn[1]}s`]);
  if (s.slow) rows.push(['Saktar', `${Math.round((1 - s.slow[0]) * 100)}% i ${s.slow[1]}s`]);
  if (s.stun) rows.push([s.stunChance ? 'Paralys' : 'Stun', s.stunChance ? `${Math.round(s.stunChance * 100)}% · ${s.stun}s` : `${s.stun}s`]);
  if (s.shred) rows.push(['Smälter rustning', `${s.shred}s`]);
  if (s.knock) rows.push(['Knuff', s.knock]);
  if (s.splinters) rows.push(['Splitter', s.splinters]);
  if (s.zone) rows.push(['Mark-effekt', `${s.zone.t}s`]);
  return rows.map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join('');
}

function updateInfo() {
  const race = RACES[G.race];
  infoEl.classList.toggle('has-selected-tower', Boolean(G.selected));
  if (G.selected) {
    const t = G.selected, s = towerStage(G.race, t.slot, t.level), d = race.towers[t.slot];
    const maxed = t.level >= 3;
    infoEl.innerHTML = `
      <h4>${s.name} <small>(nivå ${t.level})</small></h4>
      <p class="muted atk">${d.atk}</p>
      <div class="stats">${statRows(s)}</div>
      ${maxed ? '' : `<div class="evo"><span id="pv-cur"></span><span class="arrow">→</span><span id="pv-next"></span></div>
        <p class="muted atk"><b>${d.names[t.level]}:</b> ${d.up[t.level - 1]}</p>`}
      <div class="btns">
        <button class="up" id="btn-up">${maxed ? 'Max nivå' : `Uppgradera 🪙${upgradeCost(t)}`}</button>
        <button class="sell" id="btn-sell">Sälj 🪙${sellValue(t)}</button>
      </div>`;
    if (!maxed) {
      document.getElementById('pv-cur').appendChild(towerCanvas(G.race, t.slot, t.level, 48));
      document.getElementById('pv-next').appendChild(towerCanvas(G.race, t.slot, t.level + 1, 48));
    }
    document.getElementById('btn-up').addEventListener('click', upgradeSelected);
    document.getElementById('btn-sell').addEventListener('click', sellSelected);
    refreshInfoButtons();
  } else if (G.placing !== null) {
    const s = towerStage(G.race, G.placing, 1), d = race.towers[G.placing];
    infoEl.innerHTML = `
      <h4>${s.name}</h4>
      <p class="muted atk">${d.atk}</p>
      <div class="stats">${statRows(s)}</div>
      <p class="muted" style="margin-top:8px">Placera där tornets förhandsvisning visar en ledig plats. Esc avbryter.</p>`;
  } else {
    infoEl.innerHTML = '<p class="muted">Välj ett torn ovan (eller tangent 1–4) och klicka på kartan för att placera det. Klicka på ett placerat torn för att uppgradera.</p>';
  }
}

function refreshInfoButtons() {
  const up = document.getElementById('btn-up');
  if (up && G && G.selected) up.disabled = G.selected.level >= 3 || G.gold < upgradeCost(G.selected);
}

function upgradeSelected() {
  const t = G.selected;
  if (!t || t.level >= 3 || G.gold < upgradeCost(t)) return;
  const cost = upgradeCost(t);
  G.gold -= cost; t.invested += cost; t.level++;
  t.flash = 1;
  addEffect(t.x, t.y, 'pulse', '#ffd54a', 46);
  burst(t.x, t.y, 18, { color: '#ffd54a', speed: 90, life: 0.7, size: 2.5, add: true });
  updateHud(); updateInfo();
}

function sellSelected() {
  const t = G.selected;
  if (!t) return;
  G.gold += sellValue(t);
  G.towers = G.towers.filter(x => x !== t);
  burst(t.x, t.y, 10, { color: '#ffffff', speed: 60, life: 0.5, size: 2, add: true });
  G.selected = null;
  updateHud(); updateInfo();
}

/* ======================= Input ======================= */
function canvasPos(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: (e.clientX - rect.left) * canvas.width / rect.width, y: (e.clientY - rect.top) * canvas.height / rect.height };
}

function cellFree(c, r) {
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return false;
  if (pathSet.has(c + ',' + r) || blockedCells.has(c + ',' + r)) return false;
  return !G.towers.some(t => t.c === c && t.r === r);
}

canvas.addEventListener('pointermove', e => { if (G) { const p = canvasPos(e); G.mouse = { x: p.x, y: p.y, inside: true }; } });
canvas.addEventListener('pointerleave', () => { if (G) G.mouse.inside = false; });

canvas.addEventListener('pointerdown', e => {
  if (!G || G.over) return;
  const p = canvasPos(e);
  G.mouse = { x: p.x, y: p.y, inside: true };
  const c = Math.floor(p.x / CELL), r = Math.floor(p.y / CELL);
  const existing = G.towers.find(t => t.c === c && t.r === r);

  if (G.placing !== null && !existing) {
    const cost = towerCost(G.race, G.placing);
    if (cellFree(c, r) && G.gold >= cost) {
      G.gold -= cost;
      const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
      G.towers.push({ c, r, x, y, slot: G.placing, level: 1, cooldown: 0, angle: -Math.PI / 4, invested: cost,
        recoil: 0, flash: 0, alt: 0, active: false, beams: [], target: null, beamT: 0 });
      addEffect(x, y, 'pulse', '#ffffff', 34);
      burst(x, y, 12, { color: '#ffffff', speed: 70, life: 0.5, size: 2, add: true });
      if (G.gold < cost && !e.shiftKey) G.placing = null;
      updateHud(); updateInfo();
    } else if (G.gold < cost) {
      addEffect(p.x, p.y, 'text', '#ff5252', 0, 'För lite guld');
    }
    return;
  }
  G.placing = null;
  G.selected = existing || null;
  updateInfo(); refreshTowerButtons();
});

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && e.defaultPrevented) return;
  if (e.target instanceof Element && e.target.matches('[data-fullscreen-toggle]') && (e.key === ' ' || e.key === 'Enter')) return;
  if (!G || document.getElementById('game-screen').classList.contains('hidden')) return;
  if (e.key >= '1' && e.key <= '4') selectPlacement(+e.key - 1);
  else if (e.key === 'Escape') { G.placing = null; G.selected = null; updateInfo(); refreshTowerButtons(); }
  else if (e.key === ' ') { e.preventDefault(); togglePause(); }
  else if (e.key === 'Enter' && !G.waveActive) startWave();
  else if ((e.key === 'u' || e.key === 'U') && G.selected) upgradeSelected();
  else if ((e.key === 's' || e.key === 'S') && G.selected) sellSelected();
});

function togglePause() {
  if (!G || G.over) return;
  G.paused = !G.paused;
  document.getElementById('btn-pause').textContent = G.paused ? '▶ Fortsätt' : '⏸ Paus';
}
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-speed').addEventListener('click', () => {
  if (!G) return;
  G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1;
  document.getElementById('btn-speed').textContent = `⏩ x${G.speed}`;
});

function startWave() {
  if (!G || G.waveActive || G.over || G.wave >= MAX_WAVE) return;
  G.wave++;
  const w = buildWave(G.wave);
  G.queue = w.list; G.hpScale = w.hpScale; G.spawnTimer = 0; G.waveActive = true;
  if (G.portal.state === 'closed') {
    G.portal.state = 'open';
    G.portal.elapsed = 0;
    GAME_AUDIO.portalOpening();
  }
  GAME_AUDIO.setWave(true);
  GAME_AUDIO.waveHorn();
  updateHud(); updateWaveButton();
}
waveBtn.addEventListener('click', startWave);

const overlay = document.getElementById('overlay');
function showOverlay(title, text) {
  document.getElementById('overlay-title').textContent = title;
  document.getElementById('overlay-text').textContent = text;
  overlay.classList.remove('hidden');
}
function closeOverlay() { overlay.classList.add('hidden'); }
document.getElementById('overlay-btn').addEventListener('click', () => newGame(G.race));

/* ======================= Effekter & partiklar ======================= */
function addEffect(x, y, kind, color, size, text, extra) {
  const life = kind === 'text' ? 0.9 : kind === 'bolt' ? 0.28 : kind === 'pulse' ? 0.55 : 0.4;
  G.effects.push(Object.assign({ x, y, kind, color, size, text, age: 0, life }, extra || {}));
}

function burst(x, y, n, o) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, sp = (o.speed || 60) * (0.4 + Math.random() * 0.8);
    G.parts.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.rise || 0), age: 0,
      life: (o.life || 0.5) * (0.6 + Math.random() * 0.6), size: (o.size || 2) * (0.6 + Math.random() * 0.8),
      color: o.color || '#fff', add: !!o.add, grow: o.grow || 0, drag: o.drag === undefined ? 1.5 : o.drag,
    });
  }
}

/* ======================= Strid ======================= */
function predictPos(e, time) {
  let x = e.x, y = e.y, seg = e.seg;
  let dist = e.speed * (e.slow ? e.slow.f : 1) * time;
  while (dist > 0 && seg < WAYPOINTS.length - 1) {
    const n = WAYPOINTS[seg + 1], d = Math.hypot(n.x - x, n.y - y);
    if (d <= dist) { x = n.x; y = n.y; seg++; dist -= d; }
    else { x += (n.x - x) / d * dist; y += (n.y - y) / d * dist; dist = 0; }
  }
  return { x, y };
}

function pushBack(e, px) {
  while (px > 0) {
    const prev = WAYPOINTS[e.seg], d = Math.hypot(e.x - prev.x, e.y - prev.y);
    if (d >= px) { e.x += (prev.x - e.x) / d * px; e.y += (prev.y - e.y) / d * px; return; }
    e.x = prev.x; e.y = prev.y; px -= d;
    if (e.seg === 0) return;
    e.seg--;
  }
}

function damage(e, amt, ap) {
  if (e.dead) return;
  let armor = e.shredT > 0 ? 0 : ENEMY_TYPES[e.kind].armor;
  armor *= 1 - (ap || 0);
  let a = amt * (1 - armor);
  if (e.shredT > 0) a *= 1.2;
  e.hp -= a;
  e.flash = 0.1;
}

function applyHit(e, s, mul) {
  if (e.dead) return;
  const boss = ENEMY_TYPES[e.kind].boss;
  damage(e, s.dmg * mul, s.ap);
  if (s.poison) e.poison = { dps: s.poison[0], t: s.poison[1] };
  if (s.burn) e.burn = { dps: s.burn[0], t: s.burn[1] };
  if (s.slow && (!e.slow || s.slow[0] <= e.slow.f)) e.slow = { f: s.slow[0], t: s.slow[1] };
  if (s.stun && (!s.stunChance || Math.random() < s.stunChance)) e.stunT = Math.max(e.stunT, s.stun * (boss ? 0.4 : 1));
  if (s.shred) e.shredT = Math.max(e.shredT, s.shred);
  if (s.knock && !boss) pushBack(e, s.knock);
}

/* ======================= Attacker ======================= */
function fireProj(t, s, cands) {
  const n = s.shots || 1;
  for (let i = 0; i < n; i++) {
    const e = cands[i % cands.length];
    const ang = Math.atan2(e.y - t.y, e.x - t.x);
    const off = i - (n - 1) / 2;
    const p = {
      s, style: s.style, mode: s.mode || 'home', age: 0, trail: [], hit: new Set(), dead: false,
      x: t.x + Math.cos(ang) * 14 - Math.sin(ang) * off * 6,
      y: t.y + Math.sin(ang) * 14 + Math.cos(ang) * off * 6,
    };
    if (p.mode === 'lob') {
      const pr = predictPos(e, Math.hypot(e.x - p.x, e.y - p.y) / s.speed);
      p.sx = p.x; p.sy = p.y; p.tx = pr.x; p.ty = pr.y;
      p.dur = Math.max(0.3, Math.hypot(pr.x - p.x, pr.y - p.y) / s.speed); p.p = 0;
    } else if (p.mode === 'free') {
      const pr = predictPos(e, Math.hypot(e.x - p.x, e.y - p.y) / s.speed);
      p.ang = Math.atan2(pr.y - p.y, pr.x - p.x); p.dist = 0; p.max = s.range * 1.2;
    } else {
      p.target = e; p.tx = e.x; p.ty = e.y;
      p.ang = ang + (s.turn ? off * 0.9 : 0);
    }
    G.projectiles.push(p);
  }
}

function firePulse(t, s) {
  addEffect(t.x, t.y, 'pulse', STYLE_COLOR[s.style] || '#fff', s.range, null, { life: 0.6, thick: true });
  for (const e of G.enemies) {
    if (!e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range) { applyHit(e, s, 1); burst(e.x, e.y, 3, { color: STYLE_COLOR[s.style], speed: 40, life: .3, size: 2, add: true }); }
  }
}

function fireChain(t, s, first) {
  const pts = [{ x: t.x, y: t.y }, { x: first.x, y: first.y }];
  const hit = new Set([first]);
  applyHit(first, s, 1);
  let cur = first;
  for (let i = 0; i < s.jumps; i++) {
    let best = null, bd = 100;
    for (const e of G.enemies) {
      if (e.dead || hit.has(e)) continue;
      const d = Math.hypot(e.x - cur.x, e.y - cur.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) break;
    hit.add(best); pts.push({ x: best.x, y: best.y });
    applyHit(best, s, Math.pow(0.85, i + 1));
    cur = best;
  }
  addEffect(t.x, t.y, 'bolt', '#9fe8ff', 0, null, { pts });
  pts.slice(1).forEach(p => burst(p.x, p.y, 4, { color: '#bff3ff', speed: 70, life: .25, size: 1.8, add: true }));
}

function updateBeam(t, s, first, dt) {
  if (t.target !== first) { t.target = first; t.beamT = 0; }
  t.beamT += dt;
  t.active = true;
  const mult = 1 + Math.min(2, t.beamT * 0.7);
  damage(first, s.dmg * mult * dt, s.ap);
  t.beams.push({ x1: t.x, y1: t.y, x2: first.x, y2: first.y, w: 0.7 + mult * 0.3 });
  let prev = first;
  const used = new Set([first]);
  for (let j = 0; j < (s.jumps || 0); j++) {
    let best = null, bd = 95;
    for (const e of G.enemies) {
      if (e.dead || used.has(e)) continue;
      const d = Math.hypot(e.x - prev.x, e.y - prev.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (!best) break;
    used.add(best);
    damage(best, s.dmg * mult * dt * 0.5, s.ap);
    t.beams.push({ x1: prev.x, y1: prev.y, x2: best.x, y2: best.y, w: 0.5 });
    prev = best;
  }
  if (Math.random() < dt * 20) burst(first.x, first.y, 1, { color: '#ffe38a', speed: 50, life: .3, size: 1.8, add: true });
}

function impact(p, x, y, primary) {
  const s = p.s, col = STYLE_COLOR[p.style] || '#fff2b0';
  if (s.splash) {
    for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) <= s.splash) applyHit(e, s, 1);
    addEffect(x, y, 'boom', col, s.splash, null, { style: p.style });
    burst(x, y, 14, { color: col, speed: 110, life: .5, size: 2.6, add: p.style !== 'boulder', drag: 2.5 });
    if (p.style === 'steam') burst(x, y, 8, { color: 'rgba(255,255,255,.7)', speed: 40, life: 1, size: 6, grow: 8, rise: -10 });
    if (p.style === 'boulder') burst(x, y, 8, { color: '#8a6a40', speed: 80, life: .5, size: 2.4, drag: 3 });
  } else if (primary && !primary.dead) {
    applyHit(primary, s, 1);
    addEffect(x, y, 'hit', col, 14);
    burst(x, y, 5, { color: col, speed: 70, life: .3, size: 1.8, add: true });
  }
  if (s.zone) G.zones.push(Object.assign({ x, y, age: 0, life: s.zone.t }, s.zone));
  if (s.splinters) {
    for (let i = 0; i < s.splinters; i++) {
      const a = Math.random() * TAU;
      G.projectiles.push({
        s: { dmg: Math.max(2, Math.round(s.dmg * 0.4)), ap: s.ap || 0 }, style: 'shard', mode: 'free',
        x, y, ang: a, dist: 0, max: 75, speed: 320, age: 0, trail: [], hit: new Set(primary ? [primary] : []), dead: false,
      });
    }
  }
}

/* ======================= Uppdatering ======================= */
function spawnEnemy(kind) {
  const d = ENEMY_TYPES[kind], hp = Math.round(d.hp * G.hpScale);
  G.enemies.push({
    kind, hp, maxHp: hp, speed: d.speed, x: WAYPOINTS[0].x, y: WAYPOINTS[0].y, seg: 0,
    dead: false, progress: 0, angle: 0, animOffset: Math.random() * 12,
    stunT: 0, shredT: 0, slow: null, poison: null, burn: null, flash: 0, zoneSlow: 1,
  });
}

function closePortal() {
  if (!G || G.portal.state !== 'open') return;
  G.portal.state = 'closing';
  G.portal.elapsed = 0;
  GAME_AUDIO.portalClosing();
}

function updateEnemies(dt) {
  for (const e of G.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.shredT = Math.max(0, e.shredT - dt);
    e.stunT = Math.max(0, e.stunT - dt);
    if (e.slow && (e.slow.t -= dt) <= 0) e.slow = null;
    if (e.poison) { e.hp -= e.poison.dps * dt; if ((e.poison.t -= dt) <= 0) e.poison = null; else if (Math.random() < dt * 4) burst(e.x, e.y, 1, { color: '#8cf07a', speed: 15, life: .5, size: 2, rise: -15 }); }
    if (e.burn) { e.hp -= e.burn.dps * dt; if ((e.burn.t -= dt) <= 0) e.burn = null; else if (Math.random() < dt * 10) burst(e.x, e.y, 1, { color: '#ff9a3c', speed: 20, life: .4, size: 2, add: true, rise: -30 }); }
    for (const z of G.zones) {
      if (Math.hypot(e.x - z.x, e.y - z.y) <= z.r) {
        if (z.dps) e.hp -= z.dps * dt;
        if (z.slow) e.slow = { f: z.slow, t: 0.3 };
      }
    }
    const spd = e.stunT > 0 ? 0 : e.speed * (e.slow ? e.slow.f : 1);
    let move = spd * dt;
    while (move > 0 && e.seg < WAYPOINTS.length - 1) {
      const tgt = WAYPOINTS[e.seg + 1], dx = tgt.x - e.x, dy = tgt.y - e.y, dist = Math.hypot(dx, dy);
      if (dist > 0.001) e.angle = Math.atan2(dy, dx);
      if (dist <= move) { e.x = tgt.x; e.y = tgt.y; e.seg++; move -= dist; }
      else { e.x += dx / dist * move; e.y += dy / dist * move; move = 0; }
    }
    if (e.seg >= WAYPOINTS.length - 1) {
      e.dead = true;
      const leak = ENEMY_TYPES[e.kind].leak;
      G.lives -= leak;
      addEffect(e.x, e.y, 'text', '#ff5252', 0, '-' + leak + ' ❤');
      if (G.lives <= 0 && !G.over) {
        G.lives = 0; G.over = true;
        GAME_AUDIO.setWave(false);
        showOverlay('Nederlag', `Du nådde våg ${G.wave} av ${MAX_WAVE}.`);
      }
    } else {
      const nx = WAYPOINTS[e.seg + 1];
      e.progress = e.seg * 100000 - Math.hypot(nx.x - e.x, nx.y - e.y);
    }
  }
}

function updateTowers(dt) {
  for (const t of G.towers) {
    const s = towerStage(G.race, t.slot, t.level);
    t.recoil = Math.max(0, t.recoil - dt * 4);
    t.flash = Math.max(0, t.flash - dt * 6);
    t.cooldown -= dt;
    t.active = false;
    t.beams = [];
    // eldljus-partiklar för eld/lava-torn
    if ((G.race === 'orcs' && t.slot === 2) || (G.race === 'dwarves' && t.slot === 3 && t.level >= 2)) {
      if (Math.random() < dt * (2 + t.level * 2)) burst(t.x + (Math.random() - .5) * 14, t.y + (Math.random() - .5) * 14, 1, { color: '#ff9a3c', speed: 12, life: 1, size: 1.8, add: true, rise: -35 });
    }
    const cands = G.enemies.filter(e => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range).sort((a, b) => b.progress - a.progress);
    if (!cands.length) { t.target = null; t.beamT = 0; continue; }
    const first = cands[0];
    if (s.kind !== 'pulse') t.angle = Math.atan2(first.y - t.y, first.x - t.x);
    if (s.kind === 'beam') { updateBeam(t, s, first, dt); continue; }
    if (t.cooldown > 0) continue;
    t.cooldown = s.rate;
    t.recoil = 1; t.flash = 1; t.alt = 1 - t.alt;
    if (s.kind === 'proj') fireProj(t, s, cands);
    else if (s.kind === 'pulse') firePulse(t, s);
    else if (s.kind === 'chain') fireChain(t, s, first);
  }
}

function updateProjectiles(dt) {
  for (const p of G.projectiles) {
    p.age += dt;
    p.trail.push({ x: p.x, y: p.y });
    if (p.trail.length > 8) p.trail.shift();
    const s = p.s;
    if (p.mode === 'lob') {
      p.p += dt / p.dur;
      const k = Math.min(1, p.p);
      p.x = lerp(p.sx, p.tx, k); p.y = lerp(p.sy, p.ty, k);
      if (p.p >= 1) { p.dead = true; impact(p, p.tx, p.ty, null); }
    } else if (p.mode === 'free') {
      const step = s.speed * dt;
      p.x += Math.cos(p.ang) * step; p.y += Math.sin(p.ang) * step; p.dist += step;
      for (const e of G.enemies) {
        if (e.dead || p.hit.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= ENEMY_TYPES[e.kind].r + 4) {
          p.hit.add(e);
          if (s.pierce) { applyHit(e, s, 1); addEffect(e.x, e.y, 'hit', '#fff2b0', 12); burst(e.x, e.y, 4, { color: '#fff2b0', speed: 70, life: .25, size: 1.8, add: true }); }
          else { p.dead = true; impact(p, p.x, p.y, e); break; }
        }
      }
      if (p.dist >= p.max) p.dead = true;
    } else {
      if (p.target && !p.target.dead) { p.tx = p.target.x; p.ty = p.target.y; }
      const want = Math.atan2(p.ty - p.y, p.tx - p.x);
      const turn = (s.turn || 40) * (1 + p.age * 5) * dt;
      p.ang += clamp(angDiff(p.ang, want), -turn, turn);
      const step = s.speed * dt, dist = Math.hypot(p.tx - p.x, p.ty - p.y);
      if (dist <= Math.max(step, 7)) { p.dead = true; impact(p, p.tx, p.ty, p.target); }
      else { p.x += Math.cos(p.ang) * step; p.y += Math.sin(p.ang) * step; }
      if (p.age > 4) p.dead = true;
    }
  }
  G.projectiles = G.projectiles.filter(p => !p.dead);
}

function update(dt) {
  G.time += dt;
  if (G.portal.state === 'closing') {
    G.portal.elapsed += dt;
    if (G.portal.elapsed >= 0.8) G.portal.state = 'closed';
  }
  if (G.waveActive && G.queue.length) {
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) {
      spawnEnemy(G.queue.shift());
      if (!G.queue.length) closePortal();
      G.spawnTimer = Math.max(0.35, 0.9 - G.wave * 0.04);
    }
  }
  updateEnemies(dt);
  updateTowers(dt);
  updateProjectiles(dt);

  for (const z of G.zones) {
    z.age += dt;
    if (z.type === 'tar' && Math.random() < dt * 14) burst(z.x + (Math.random() - .5) * z.r * 1.4, z.y + (Math.random() - .5) * z.r * 1.4, 1, { color: '#ff9a3c', speed: 10, life: .7, size: 2.4, add: true, rise: -30 });
    if (z.type === 'steam' && Math.random() < dt * 8) burst(z.x + (Math.random() - .5) * z.r, z.y + (Math.random() - .5) * z.r, 1, { color: 'rgba(255,255,255,.5)', speed: 10, life: 1.2, size: 5, grow: 6, rise: -15 });
  }
  G.zones = G.zones.filter(z => z.age < z.life);

  for (const f of G.effects) f.age += dt;
  G.effects = G.effects.filter(f => f.age < f.life);
  for (const q of G.parts) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - Math.min(1, q.drag * dt); q.vy *= 1 - Math.min(1, q.drag * dt); q.size += q.grow * dt; }
  G.parts = G.parts.filter(q => q.age < q.life);

  for (const e of G.enemies) {
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      const gold = ENEMY_TYPES[e.kind].gold;
      G.gold += gold;
      addEffect(e.x, e.y, 'text', '#ffd54a', 0, '+' + gold);
      burst(e.x, e.y, 10, { color: ENEMY_TYPES[e.kind].color, speed: 80, life: .5, size: 2.6 });
    }
  }
  G.enemies = G.enemies.filter(e => !e.dead);

  if (G.waveActive && !G.queue.length && !G.enemies.length && !G.over) {
    G.waveActive = false;
    GAME_AUDIO.setWave(false);
    const bonus = 20 + G.wave * 5;
    G.gold += bonus;
    addEffect(canvas.width / 2, 40, 'text', '#ffd54a', 0, `Våg ${G.wave} klar! +${bonus}`);
    if (G.wave >= MAX_WAVE) { G.over = true; showOverlay('Seger!', 'Riket är räddat – alla vågor besegrade.'); }
    updateWaveButton();
  }
  updateHud();
}

/* ======================= Rendering ======================= */
function drawMap() {
  ctx.fillStyle = '#211a2b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (GROUND_TILE.complete && GROUND_TILE.naturalWidth) {
    const ground = ctx.createPattern(GROUND_TILE, 'repeat');
    if (ground) {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }

  for (const item of SCENERY) {
    if (item.image.complete && item.image.naturalWidth) {
      ctx.drawImage(item.image, item.x, item.y, item.w, item.h);
    }
  }

  for (const cell of pathSet) {
    const [c, r] = cell.split(',').map(Number);
    const x = c * CELL, y = r * CELL;
    ctx.fillStyle = 'rgba(19,15,12,.42)';
    ctx.fillRect(x, y, CELL, CELL);
    if (PATH_TILE.complete && PATH_TILE.naturalWidth) ctx.drawImage(PATH_TILE, x, y, CELL, CELL);
    else {
      ctx.fillStyle = '#49382b';
      ctx.fillRect(x, y, CELL, CELL);
    }
  }

  const end = WAYPOINTS[WAYPOINTS.length - 1];
  ctx.fillStyle = 'rgba(18,24,19,.45)';
  ctx.beginPath(); ctx.ellipse(end.x + 2, end.y + 21, 22, 11, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#463c2d'; ctx.fillRect(end.x - 11, end.y - 27, 24, 56);
  ctx.fillStyle = '#867457'; ctx.fillRect(end.x - 8, end.y - 29, 19, 53);
  ctx.fillStyle = '#b09a6d'; ctx.fillRect(end.x - 8, end.y - 29, 4, 51);
  ctx.fillStyle = '#493b2c'; ctx.fillRect(end.x - 1, end.y - 15, 13, 30);
  const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.45, canvas.width / 2, canvas.height / 2, canvas.width * 0.65);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(9,17,13,.4)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawPortal() {
  if (!G || G.portal.state === 'closed') return;
  const image = G.portal.state === 'closing' ? PORTAL_CLOSING : PORTAL_ACTIVE;
  if (!image.complete || !image.naturalWidth) return;
  const frameCount = Math.floor(image.naturalWidth / image.naturalHeight);
  const frame = G.portal.state === 'closing'
    ? Math.min(frameCount - 1, Math.floor(G.portal.elapsed / 0.1))
    : Math.floor(G.time * 8) % frameCount;
  const size = 56;
  const x = Math.max(0, WAYPOINTS[0].x - size / 2);
  const y = WAYPOINTS[0].y - size / 2;
  ctx.drawImage(image, frame * image.naturalHeight, 0, image.naturalHeight, image.naturalHeight, x, y, size, size);
}

function drawZone(z) {
  const k = 1 - z.age / z.life, flick = 0.8 + 0.2 * Math.sin(G.time * 12 + z.x);
  ctx.save();
  if (z.type === 'tar') {
    ctx.fillStyle = `rgba(30,15,5,${.6 * Math.min(1, k * 2)})`;
    ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * .8, 0, 0, TAU); ctx.fill();
    glow(ctx, z.x, z.y, z.r * 1.1, 'rgba(255,110,20,.9)', .45 * k * flick);
  } else {
    glow(ctx, z.x, z.y, z.r * 1.1, 'rgba(255,255,255,.6)', .3 * k);
    ctx.fillStyle = `rgba(230,240,250,${.25 * k})`;
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawEnemy(e) {
  const d = ENEMY_TYPES[e.kind];
  if (e.slow) glow(ctx, e.x, e.y, d.r * 1.8, '#6fd8ff', .45);
  if (e.poison) glow(ctx, e.x, e.y, d.r * 1.7, '#7cff6a', .35);
  if (e.burn) glow(ctx, e.x, e.y, d.r * 2, '#ff7a1a', .5);
  const image = ENEMY_SPRITES[e.kind];
  const spriteSize = d.boss ? 165 : d.r * 9;
  const spriteReady = image && image.complete && image.naturalWidth > 0;
  const frameSize = spriteReady ? image.naturalHeight : 150;
  const spriteFrames = spriteReady ? Math.max(1, Math.floor(image.naturalWidth / frameSize)) : 1;
  const frame = spriteReady ? Math.floor((G.time * 8 + e.animOffset) % spriteFrames) : 0;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(2, d.r * .5, spriteSize * .38, spriteSize * .12, 0, 0, TAU); ctx.fill();
  if (spriteReady) {
    if (Math.cos(e.angle) < 0) ctx.scale(-1, 1);
    ctx.drawImage(image, frame * frameSize, 0, frameSize, frameSize, -spriteSize / 2, -spriteSize * .67, spriteSize, spriteSize);
    if (e.flash > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = `rgba(255,255,255,${Math.min(1, e.flash * 5)})`;
      ctx.fillRect(-spriteSize / 2, -spriteSize * .67, spriteSize, spriteSize);
    }
  } else {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.slow ? '#8fd0ff' : d.color;
    ctx.strokeStyle = e.shredT > 0 ? '#ff4040' : 'rgba(0,0,0,.65)'; ctx.lineWidth = e.shredT > 0 ? 3 : 2;
    ctx.beginPath(); ctx.arc(0, 0, d.r, 0, TAU); ctx.fill(); ctx.stroke();
    if (d.armor > 0 && e.shredT <= 0) { ctx.strokeStyle = 'rgba(210,215,225,.8)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, d.r * .72, -1, 1); ctx.stroke(); }
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(d.r * .45, -d.r * .38, d.r * .22, 0, TAU); ctx.arc(d.r * .45, d.r * .38, d.r * .22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(d.r * .52, -d.r * .38, d.r * .1, 0, TAU); ctx.arc(d.r * .52, d.r * .38, d.r * .1, 0, TAU); ctx.fill();
    if (d.boss) {
      ctx.fillStyle = '#ffd54a';
      ctx.beginPath(); ctx.moveTo(-d.r * .6, -d.r * .9); ctx.lineTo(-d.r * .2, -d.r * 1.4); ctx.lineTo(0, -d.r * .9); ctx.fill();
    }
  }
  ctx.restore();
  if (e.stunT > 0) {
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) { const a = G.time * 5 + i * TAU / 3; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * d.r * .8, e.y - d.r - 3 + Math.sin(a) * 3, 2.2, 0, TAU); ctx.fill(); }
  }
  const w = d.r * 2;
  const barY = e.y - spriteSize * .31 - 7;
  ctx.fillStyle = 'rgba(12,17,14,.82)'; ctx.fillRect(e.x - w / 2 - 1, barY - 1, w + 2, 6);
  const f = Math.max(0, e.hp / e.maxHp);
  ctx.fillStyle = f > 0.5 ? '#8bd37a' : f > 0.25 ? '#efbf65' : '#e97865';
  ctx.fillRect(e.x - w / 2, barY, w * f, 4);
}

function drawRange(x, y, range, ok) {
  ctx.fillStyle = ok ? 'rgba(255,255,255,.16)' : 'rgba(255,60,60,.18)';
  ctx.strokeStyle = ok ? 'rgba(255,255,255,.75)' : 'rgba(255,60,60,.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, range, 0, TAU); ctx.fill(); ctx.stroke();
}

function drawProjectile(p) {
  const col = STYLE_COLOR[p.style];
  // svans
  if (p.trail.length > 1 && !['cannon', 'boulder', 'seed', 'steam', 'lava'].includes(p.style) || (p.mode === 'lob' && p.trail.length > 1)) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const tc = col || '#fff2b0';
    for (let i = 1; i < p.trail.length; i++) {
      ctx.strokeStyle = tc; ctx.globalAlpha = i / p.trail.length * 0.5;
      ctx.lineWidth = (p.p !== undefined ? 3 : 2) * i / p.trail.length + 0.5;
      ctx.beginPath(); ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y); ctx.lineTo(p.trail[i].x, p.trail[i].y); ctx.stroke();
    }
    ctx.restore();
  }
  let x = p.x, y = p.y;
  if (p.mode === 'lob') {
    const arc = Math.min(46, Math.hypot(p.tx - p.sx, p.ty - p.sy) * 0.35);
    const h = Math.sin(Math.min(1, p.p) * Math.PI) * arc;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(x, y, 5, 3, 0, 0, TAU); ctx.fill();
    y -= h;
  }
  ctx.save(); ctx.translate(x, y);
  switch (p.style) {
    case 'arrow': case 'poison': ctx.rotate(p.ang); ctx.strokeStyle = p.style === 'poison' ? '#8cf07a' : '#f2ead0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(5, -3); ctx.lineTo(5, 3); ctx.fill();
      if (p.style === 'poison') glow(ctx, 0, 0, 9, '#6aff5a', .7); break;
    case 'bolt': ctx.rotate(p.ang); ctx.strokeStyle = '#4a3320'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.fillStyle = '#e8ebf0'; ctx.beginPath(); ctx.moveTo(17, 0); ctx.lineTo(9, -4); ctx.lineTo(9, 4); ctx.fill(); glow(ctx, 6, 0, 14, '#ffe9a0', .45); break;
    case 'dbolt': ctx.rotate(p.ang); ctx.strokeStyle = '#9aa1ab'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(7, 0); ctx.stroke(); glow(ctx, 5, 0, 8, '#ffb060', .6); break;
    case 'spear': ctx.rotate(p.ang); ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(7, -4); ctx.lineTo(7, 4); ctx.fill(); if (p.s.burn) glow(ctx, 12, 0, 12, '#ff7a1a', .8); break;
    case 'shard': ctx.rotate(p.ang); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.stroke(); break;
    case 'arcane': glow(ctx, 0, 0, 12, '#5aa9ff', .9); ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, TAU); ctx.fill(); break;
    case 'fire': glow(ctx, 0, 0, 14, '#ff7a1a', .95); ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, TAU); ctx.fill(); break;
    case 'cannon': ctx.fillStyle = '#222'; ctx.strokeStyle = '#666'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, TAU); ctx.fill(); ctx.stroke(); break;
    case 'boulder': ctx.rotate(p.age * 6); ctx.fillStyle = '#8a7a66'; ctx.strokeStyle = '#4a3f33'; ctx.lineWidth = 1.5; polyPath(ctx, 7, 7, 0); ctx.fill(); ctx.stroke(); if (p.s.zone) glow(ctx, 0, 0, 14, '#ff7a1a', .7); break;
    case 'seed': ctx.fillStyle = '#8bd35a'; ctx.strokeStyle = '#2f6a24'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, 5, 3.5, p.age * 8, 0, TAU); ctx.fill(); ctx.stroke(); glow(ctx, 0, 0, 10, '#9fff7a', .4); break;
    case 'steam': glow(ctx, 0, 0, 14, '#ffffff', .8); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, TAU); ctx.fill(); break;
    case 'lava': glow(ctx, 0, 0, 14, '#ff6a10', .9); ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#c0300a'; ctx.beginPath(); ctx.arc(-1, 1, 3, 0, TAU); ctx.fill(); break;
    default: ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawBeam(b, t) {
  const flick = 0.85 + 0.15 * Math.sin(G.time * 40 + b.x1);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,190,50,.35)'; ctx.lineWidth = 9 * b.w * flick;
  ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,150,.8)'; ctx.lineWidth = 4 * b.w;
  ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke();
  ctx.restore();
  glow(ctx, b.x2, b.y2, 16 * b.w, '#ffd54a', .8);
}

function drawEffect(f) {
  const k = f.age / f.life;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - k);
  if (f.kind === 'text') {
    ctx.fillStyle = f.color; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3;
    ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeText(f.text, f.x, f.y - k * 26); ctx.fillText(f.text, f.x, f.y - k * 26);
  } else if (f.kind === 'boom') {
    const col = f.color;
    ctx.globalCompositeOperation = 'lighter';
    const rad = f.size * (0.35 + 0.75 * k);
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, rad);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.4, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, TAU); ctx.fill();
  } else if (f.kind === 'pulse') {
    ctx.globalCompositeOperation = 'lighter';
    const rad = f.size * (0.15 + 0.85 * Math.min(1, k * 1.6));
    ctx.strokeStyle = f.color; ctx.lineWidth = f.thick ? 6 : 3;
    ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, TAU); ctx.stroke();
    if (f.thick) { ctx.globalAlpha *= .25; ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(f.x, f.y, rad, 0, TAU); ctx.fill(); }
  } else if (f.kind === 'bolt') {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    const seed = Math.floor(f.age * 40);
    for (const [w, col] of [[7, 'rgba(90,190,255,.4)'], [2.5, '#e6fbff']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      for (let i = 1; i < f.pts.length; i++) { zigzag(ctx, f.pts[i - 1].x, f.pts[i - 1].y, f.pts[i].x, f.pts[i].y, seed * 3 + i * 11, 6, 6); ctx.stroke(); }
    }
  } else {
    ctx.strokeStyle = f.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(f.x, f.y, (f.size || 12) * (0.3 + 0.7 * k), 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function render() {
  drawMap();
  if (!G) return;
  drawPortal();

  G.zones.forEach(drawZone);
  if (G.selected) drawRange(G.selected.x, G.selected.y, towerStage(G.race, G.selected.slot, G.selected.level).range, true);

  for (const t of G.towers) drawTower(ctx, t.x, t.y, CELL * 1.05, G.race, t.slot, t.level, t.angle, G.time + t.c, t);
  if (G.selected) {
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
    ctx.strokeRect(G.selected.c * CELL + 1, G.selected.r * CELL + 1, CELL - 2, CELL - 2);
  }
  for (const t of G.towers) t.beams.forEach(b => drawBeam(b, t));

  G.enemies.forEach(drawEnemy);
  G.projectiles.forEach(drawProjectile);
  G.effects.forEach(drawEffect);

  for (const q of G.parts) {
    const k = q.age / q.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k);
    if (q.add) ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = q.color;
    ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(0.3, q.size * (q.add ? 1 - k * 0.5 : 1)), 0, TAU); ctx.fill();
    ctx.restore();
  }

  if (G.placing !== null && G.mouse.inside && !G.over) {
    const c = Math.floor(G.mouse.x / CELL), r = Math.floor(G.mouse.y / CELL);
    const s = towerStage(G.race, G.placing, 1);
    const ok = cellFree(c, r) && G.gold >= towerCost(G.race, G.placing);
    const x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
    drawRange(x, y, s.range, ok);
    ctx.globalAlpha = 0.85;
    drawTower(ctx, x, y, CELL * 1.05, G.race, G.placing, 1, -Math.PI / 4, G.time, null);
    ctx.globalAlpha = 1;
  }

  if (G.paused) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUS', canvas.width / 2, canvas.height / 2);
  }
}

/* ======================= Loop ======================= */
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (G && !document.getElementById('game-screen').classList.contains('hidden')) {
    if (!G.paused && !G.over) for (let i = 0; i < G.speed; i++) update(dt);
    render();
  }
  tickLive(ts / 1000);
  requestAnimationFrame(frame);
}

buildRaceCards();
requestAnimationFrame(frame);
