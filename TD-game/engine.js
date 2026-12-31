'use strict';

const GAME_TITLE = 'Realm Defense';
document.title = GAME_TITLE;
document.querySelector('#game-title img').alt = GAME_TITLE;

/* ======================= Konfiguration ======================= */
const CELL = 40;
const WORLD_TILE_SIZE = 84;
const COLS = 24;
const ROWS = 15;
const MAX_WAVE = 15;
const START_GOLD = 160;
const DIFFICULTY_CONFIG = {
  easy: {
    name: 'Lätt', hpGrowth: 1.12, speedMultiplier: 0.95, armorBonus: 0,
    startLives: 25, startGoldMultiplier: 1.25,
    goldRewards: { regular: 5, flying: 6, tank: 14, boss: 120 },
  },
  normal: {
    name: 'Normal', hpGrowth: 1.17, speedMultiplier: 1.0, armorBonus: 0,
    startLives: 20, startGoldMultiplier: 1.0,
    goldRewards: { regular: 4, flying: 5, tank: 11, boss: 120 },
  },
  hard: {
    name: 'Svår', hpGrowth: 1.20, speedMultiplier: 1.08, armorBonus: 0.05,
    startLives: 12, startGoldMultiplier: 0.85,
    goldRewards: { regular: 3, flying: 4, tank: 10, boss: 120 },
  },
};
const PORTAL_FRAME_WIDTH = 440;
const PORTAL_FRAME_HEIGHT = 620;
const PORTAL_OPEN_TIME = 0.35;
const PORTAL_CLOSE_TIME = 0.8;
const BASE_FRAME_WIDTH = 440;
const BASE_HIT_FRAME_TIME = 0.14;
const GAME_FRAME_WIDTH = 1000;
const GAME_FRAME_HEIGHT = 860;

function fitDesktopLayout() {
  const root = document.documentElement;
  root.style.setProperty('--game-width', `${GAME_FRAME_WIDTH}px`);
  root.style.setProperty('--game-height', `${GAME_FRAME_HEIGHT}px`);
  root.style.setProperty('--game-scale', Math.min(innerWidth / GAME_FRAME_WIDTH, innerHeight / GAME_FRAME_HEIGHT));
}

window.addEventListener('resize', fitDesktopLayout);
document.addEventListener('fullscreenchange', fitDesktopLayout);
fitDesktopLayout();

function createRoute(previousRoute) {
  const pick = values => values[Math.floor(Math.random() * values.length)];
  const startingRows = [2, 3, 4, 10, 11, 12].filter(row => !previousRoute || row !== previousRoute.cells[0][1]);
  let c = 0, r = pick(startingRows);
  const cells = [[c, r]];
  const add = (targetC, targetR) => {
    while (c !== targetC || r !== targetR) {
      c += Math.sign(targetC - c);
      r += Math.sign(targetR - r);
      cells.push([c, r]);
    }
  };
  const columns = Math.random() < 0.5 ? [3, 8, 13, 18] : [3, 7, 11, 15, 19];
  for (const column of columns) {
    add(column + Math.floor(Math.random() * 2), r);
    add(c, pick(r < 7 ? [10, 11, 12] : [2, 3, 4]));
  }
  add(COLS - 1, r);
  if (Math.random() < 0.5) cells.forEach(cell => { cell[0] = COLS - 1 - cell[0]; });
  return {
    cells,
    pathSet: new Set(cells.map(([col, row]) => `${col},${row}`)),
    waypoints: cells.map(([col, row]) => ({ x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 })),
  };
}

const ENEMY_TYPES = {
  grunt:  { name: 'Rat', hp: 32, speed: 55, rewardType: 'regular', color: '#8f7463', r: 11, leak: 1, armor: 0, spriteCol: 0, spriteRow: 0, spriteWidth: 52 },
  runner: { name: 'Raven (Flying)', hp: 28, speed: 100, rewardType: 'flying', color: '#34485e', r: 9, leak: 1, armor: 0, spriteCol: 0, spriteRow: 3, spriteWidth: 54, flying: true },
  tank:   { name: 'Armored Boar', hp: 130, speed: 36, rewardType: 'tank', color: '#8d6e63', r: 14, leak: 2, armor: 0.4, spriteCol: 4, spriteRow: 0, spriteWidth: 58 },
  boss:   { name: 'Boss', hp: 900, speed: 30, rewardType: 'boss', color: '#6b9b48', r: 20, leak: 5, armor: 0.3, spriteCol: 4, spriteRow: 3, spriteWidth: 68, boss: true },
};

function enemyStats(kind, difficultyKey, wave = 1) {
  const base = ENEMY_TYPES[kind], difficulty = DIFFICULTY_CONFIG[difficultyKey];
  return {
    hp: Math.round(base.hp * Math.pow(difficulty.hpGrowth, wave - 1)),
    speed: base.speed * difficulty.speedMultiplier,
    armor: base.armor + (base.armor > 0 ? difficulty.armorBonus : 0),
    gold: difficulty.goldRewards[base.rewardType],
  };
}

function loadWorldImage(src) {
  const image = new Image();
  image.onerror = () => console.error(`Could not load world artwork: ${src}`);
  image.src = src;
  return image;
}

// The portal and base frames in each supplied sheet are not evenly spaced.
const WORLDS = [
  { name: 'Rural World', file: 'rural', names: ['Rat', 'Raven (Flying)', 'Armored Boar', 'Ogre Boss'], facesLeft: [], portalFrames: [10, 450, 889, 1330, 1770, 2210], baseFrames: [0, 439, 880, 1321, 1760, 2202] },
  { name: 'Enchanted Forest', file: 'forest', names: ['Sapling', 'Fairy (Flying)', 'Crystal Golem', 'Forest Guardian Boss'], facesLeft: ['runner', 'tank', 'boss'], monsterFrames: { width: 308, x: [55, 363, 671, 979, 1395, 1703, 2011, 2319], y: [3, 262, 510, 758, 1014, 1261], height: [252, 252, 252, 255, 247, 251], horizontalOpposite: { runner: [3] } }, portalFrames: [7, 447, 888, 1329, 1771, 2215], baseFrames: [3, 443, 882, 1321, 1760, 2200] },
  { name: 'Undead Realm', file: 'undead', names: ['Skeleton', 'Gargoyle (Flying)', 'Abomination', 'Death Knight Boss'], facesLeft: [], monsterFrames: { width: 287, x: [95, 382, 669, 956, 1443, 1730, 2017, 2304], y: [5, 265, 510, 772, 1024, 1260], height: [252, 252, 252, 255, 235, 252] }, portalFrames: [8, 448, 888, 1330, 1770, 2211], baseFrames: [0, 429, 869, 1309, 1749, 2190] },
  { name: 'Angel Realm', file: 'angel', names: ['Cherub', 'Griffin (Flying)', 'Golden Guardian', 'Archangel Boss'], facesLeft: ['grunt'], monsterFrames: { width: 336, x: [0, 336, 672, 1008, 1344, 1680, 2016, 2352], y: [0, 260, 512, 758, 1020, 1272], height: [252, 252, 252, 262, 252, 240] }, portalFrames: [13, 453, 890, 1330, 1768, 2206], baseFrames: [12, 452, 891, 1331, 1769, 2208] },
].map(world => ({
  ...world,
  background: loadWorldImage(`assets/world/${world.file}.jpg`),
  road: loadWorldImage(`assets/world/${world.file}-road.png`),
  monsters: loadWorldImage(`assets/monsters/${world.file}.png`),
  portal: loadWorldImage(`assets/world/${world.file}-portal.png`),
  base: loadWorldImage(`assets/world/${world.file}-base.png`),
}));

const GAME_AUDIO = (() => {
  let enabled = true;
  let masterVolume = 1;
  let suspended = true;
  let waveActive = false;
  let pendingWaveHorn = false;
  const towerSounds = {
    humans: ['arrow_shot_level_{level}', 'ballista_shot', 'cannon_shot_level_{level}', 'magic_shot_level_{level}'],
    elves: ['poison_shot', 'magic_shot_level_{level}', 'frost_shot', 'catapult_launch'],
    orcs: ['ballista_shot', 'catapult_launch', 'fire_shot', 'countdown_tick'],
    dwarves: ['ballista_shot', 'cannon_shot_level_{level}', 'chain_lightning', 'fire_shot'],
  };
  const effects = new Map();
  const towerEffects = new Map();
  const lastTowerSound = new Map();
  const drums = new Audio('assets/audio/war_drums_loop_01.wav');
  drums.loop = true;
  drums.volume = 0.12;

  function play(audio, onFailure) {
    const result = audio.play();
    if (result && typeof result.catch === 'function') {
      result.catch(error => {
        if (onFailure) onFailure();
        console.warn(`Could not play audio ${audio.src}`, error);
      });
    }
  }

  function syncLoops() {
    if (!enabled || suspended) {
      drums.pause();
      return;
    }
    if (waveActive) {
      if (drums.paused) play(drums);
    } else drums.pause();
  }

  function stopEffects() {
    for (const audio of effects.keys()) audio.pause();
    effects.clear();
    towerEffects.clear();
  }

  function effect(name, volume, tower = false) {
    if (!enabled || suspended) return;
    if (tower) {
      const now = performance.now();
      const sameSound = Array.from(towerEffects.values()).filter(sound => sound === name).length;
      if (towerEffects.size >= 8 || sameSound >= 2 || now - (lastTowerSound.get(name) || -Infinity) < 150) return;
      lastTowerSound.set(name, now);
    }
    const variant = String(1 + Math.floor(Math.random() * 3)).padStart(2, '0');
    const audio = new Audio(`assets/audio/${name}_${variant}.wav`);
    audio.volume = volume * masterVolume;
    effects.set(audio, volume);
    if (tower) towerEffects.set(audio, name);
    const remove = () => { effects.delete(audio); towerEffects.delete(audio); };
    audio.addEventListener('ended', remove, { once: true });
    audio.addEventListener('error', remove, { once: true });
    play(audio, remove);
  }

  return {
    start(activeWave, paused) {
      waveActive = activeWave;
      suspended = paused;
      syncLoops();
      if (!activeWave) pendingWaveHorn = false;
      else if (pendingWaveHorn && enabled && !suspended) {
        pendingWaveHorn = false;
        effect('warhorn', 0.5);
      }
    },
    setWave(active) {
      waveActive = active;
      syncLoops();
    },
    portalOpening() { effect('gate_opening', 0.4); },
    portalClosing() { effect('gate_closing', 0.35); },
    waveHorn() {
      if (enabled && suspended) pendingWaveHorn = true;
      else effect('warhorn', 0.5);
    },
    bossIncoming() { effect('boss_incoming', 0.7); },
    waveCleared() { effect('wave_cleared', 0.45); },
    victory() { effect('victory', 0.55); },
    defeat() { effect('defeat', 0.55); },
    placeTower() { effect('place_tower', 0.35); },
    upgradeTower() { effect('upgrade_tower', 0.35); },
    sellTower() { effect('sell_tower', 0.35); },
    towerShot(race, slot, level) {
      effect(towerSounds[race][slot].replace('{level}', level), 0.16, true);
    },
    setVolume(volume) {
      if (!Number.isFinite(volume) || volume < 0 || volume > 1) throw new RangeError('Volume must be between 0 and 1.');
      masterVolume = volume;
      drums.volume = 0.12 * masterVolume;
      for (const [audio, baseVolume] of effects) audio.volume = baseVolume * masterVolume;
    },
    toggle() {
      enabled = !enabled;
      if (!enabled) { pendingWaveHorn = false; stopEffects(); }
      syncLoops();
      return enabled;
    },
    pause() {
      suspended = true;
      stopEffects();
      syncLoops();
    },
  };
})();

const WAVE_COMPOSITION = [
  { grunt: 8 },
  { grunt: 12 },
  { grunt: 10, runner: 4 },
  { grunt: 14, runner: 6 },
  { grunt: 8, tank: 2 },
  { grunt: 12, runner: 8, tank: 2 },
  { runner: 16 },
  { grunt: 16, runner: 6, tank: 4 },
  { grunt: 10, runner: 12, tank: 5 },
  { grunt: 12, tank: 8 },
  { grunt: 20, runner: 12, tank: 4 },
  { runner: 20, tank: 6 },
  { grunt: 24, runner: 14, tank: 8 },
  { grunt: 16, runner: 16, tank: 10 },
  { grunt: 15, runner: 10, tank: 6, boss: 1 },
];

function buildWave(n) {
  const composition = WAVE_COMPOSITION[n - 1];
  const entries = [];
  for (const [kind, count] of Object.entries(composition)) {
    if (kind === 'boss') continue;
    // Spread each type across the wave with a randomized position in each interval.
    for (let i = 0; i < count; i++) entries.push({ kind, position: (i + Math.random()) / count });
  }
  entries.sort((a, b) => a.position - b.position);
  const list = entries.map(entry => entry.kind);
  for (let i = 0; i < (composition.boss || 0); i++) list.push('boss');
  return { list };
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
  return {
    charging: ph >= 1.05 && ph < 1.35,
    flash: ph >= 1.35 && ph < 1.5 ? 1 : 0,
    recoil: ph >= 1.5 && ph < 1.75 ? .5 : 0,
    active: false,
  };
}

function towerCanvas(race, slot, level, px) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = px * 2;
  cv.style.width = cv.style.height = px + 'px';
  addLive(cv, (c, tm) => drawTower(c, px, px, px * 1.5, race, slot, level, -0.6 + Math.sin(tm * .8) * .6, tm, demoFx(tm)));
  return cv;
}

function drawMonsterSprite(c, enemy, world, kind, x, y, width, angle, animation, flash = false, poisoned = false) {
  if (!world.monsters.complete || !world.monsters.naturalWidth) return false;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const horizontal = Math.abs(dx) > Math.abs(dy);
  const row = enemy.spriteRow + (horizontal ? 1 : dy > 0 ? 0 : 2);
  const frame = Math.floor(animation) % 4;
  const col = enemy.spriteCol + frame;
  const sourceWidth = world.monsterFrames ? world.monsterFrames.width : 336;
  const sourceX = world.monsterFrames ? world.monsterFrames.x[col] : col * 336;
  const sourceY = world.monsterFrames ? world.monsterFrames.y[row] : row * 252;
  const sourceHeight = world.monsterFrames ? world.monsterFrames.height[row] : 252;
  const spriteWidth = width * sourceWidth / 336;
  const height = width * sourceHeight / 336;
  c.save();
  c.translate(x, y);
  const oppositeFrames = world.monsterFrames && world.monsterFrames.horizontalOpposite;
  const opposite = oppositeFrames && oppositeFrames[kind] && oppositeFrames[kind].includes(frame);
  if (horizontal && ((dx < 0) !== world.facesLeft.includes(kind)) !== Boolean(opposite)) c.scale(-1, 1);
  if (flash) c.filter = 'brightness(0) invert(1)';
  else if (poisoned) c.filter = 'sepia(1) saturate(3) hue-rotate(65deg) brightness(1.1)';
  c.drawImage(world.monsters, sourceX, sourceY, sourceWidth, sourceHeight, -spriteWidth / 2, -height / 2, spriteWidth, height);
  c.restore();
  return true;
}

/* ======================= Spelstate ======================= */
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let selectedRace = 'humans';
let selectedWorld = 0;
let selectedDifficulty = 'normal';
let G = null;

function newGame(raceKey, worldIndex, difficultyKey = selectedDifficulty) {
  const difficulty = DIFFICULTY_CONFIG[difficultyKey];
  if (!difficulty) throw new RangeError(`Unknown difficulty: ${difficultyKey}`);
  const route = createRoute(G && G.route);
  selectedWorld = worldIndex;
  selectedDifficulty = difficultyKey;
  document.getElementById('difficulty-select').value = difficultyKey;
  document.getElementById('world-select').value = String(worldIndex);
  G = {
    race: raceKey, worldIndex, difficulty: difficultyKey, route,
    lives: difficulty.startLives, gold: Math.round(START_GOLD * difficulty.startGoldMultiplier), wave: 0, waveActive: false,
    queue: [], spawnTimer: 0,
    portal: { state: 'open', elapsed: 0 },
    base: { hitElapsed: null },
    enemies: [], towers: [], projectiles: [], effects: [], parts: [], zones: [],
    speed: 1, paused: false, over: false, time: 0,
    placing: null, selected: null, mouse: { x: -1, y: -1, inside: false },
  };
  document.getElementById('btn-pause').textContent = 'Pause';
  document.getElementById('btn-pause').setAttribute('aria-pressed', 'false');
  document.getElementById('btn-speed').textContent = 'x1';
  document.getElementById('race-name').dataset.race = raceKey;
  GAME_AUDIO.pause();
  GAME_AUDIO.start(false, false);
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
    const emblem = document.createElement('img');
    emblem.className = 'faction-emblem';
    emblem.src = `assets/ui/${key}.png`;
    emblem.alt = '';
    card.appendChild(emblem);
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
    card.insertAdjacentHTML('beforeend', `<h3>${race.name}</h3>`);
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
    sec.innerHTML = `<h3>${race.name}</h3>`;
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
         <div class="gtxt"><b>Level 2:</b> ${d.up[0]}</div>
         <div class="gtxt"><b>Level 3:</b> ${d.up[1]}</div>`);
      grid.appendChild(cell);
    });
    sec.appendChild(grid);
    el.appendChild(sec);
  });
}

function buildMonsterGuide() {
  const el = document.getElementById('monster-guide-body');
  const onTitle = gameScreen.classList.contains('hidden');
  const world = WORLDS[onTitle ? selectedWorld : G.worldIndex];
  const difficulty = onTitle ? selectedDifficulty : G.difficulty;
  document.getElementById('monster-guide-title').textContent = `Monster Facts – ${world.name} – ${DIFFICULTY_CONFIG[difficulty].name}`;
  el.innerHTML = '';
  Object.entries(ENEMY_TYPES).forEach(([kind, enemy], index) => {
    const stats = enemyStats(kind, difficulty);
    const cell = document.createElement('div');
    cell.className = 'guide-cell monster-card';
    const cv = document.createElement('canvas');
    cv.width = 120; cv.height = 90;
    addLive(cv, (c, tm) => drawMonsterSprite(c, enemy, world, kind, 60, 45, 110, Math.PI / 2, tm * 7));
    cell.appendChild(cv);
    cell.insertAdjacentHTML('beforeend', `<h3>${world.names[index]}</h3>
      <div class="gtxt"><b>Base health:</b> ${enemy.hp}</div>
      <div class="gtxt"><b>Speed:</b> ${Number(stats.speed.toFixed(2))}</div>
      <div class="gtxt"><b>Armor:</b> ${Math.round(stats.armor * 100)}%</div>
      <div class="gtxt"><b>Gold:</b> ${stats.gold}</div>
      <div class="gtxt"><b>Lives lost if it escapes:</b> ${enemy.leak}</div>`);
    el.appendChild(cell);
  });
}

const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const gameMenu = document.getElementById('game-menu');
const guide = document.getElementById('guide');
const monsterGuide = document.getElementById('monster-guide');
const credits = document.getElementById('credits');
const continueBtn = document.getElementById('continue-btn');
const menuBtn = document.getElementById('btn-menu');
let guideReturnFocus = null;
let monsterGuideReturnFocus = null;
let creditsReturnFocus = null;

function showGame() {
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  document.getElementById('hud-max').textContent = MAX_WAVE;
  lastTs = performance.now();
}

function resumeGame() {
  gameMenu.classList.add('hidden');
  showGame();
  GAME_AUDIO.start(G.waveActive && !G.over, G.paused);
  menuBtn.focus();
}

document.getElementById('start-btn').addEventListener('click', () => {
  showGame();
  newGame(selectedRace, selectedWorld);
  lastTs = performance.now();
});
document.getElementById('world-select').addEventListener('change', event => {
  selectedWorld = Number(event.target.value);
});
document.getElementById('difficulty-select').addEventListener('change', event => {
  selectedDifficulty = event.target.value;
});
continueBtn.addEventListener('click', resumeGame);
menuBtn.addEventListener('click', () => {
  GAME_AUDIO.pause();
  gameMenu.classList.remove('hidden');
  document.getElementById('menu-resume').focus();
});
document.getElementById('menu-resume').addEventListener('click', resumeGame);
document.getElementById('menu-new').addEventListener('click', () => {
  gameMenu.classList.add('hidden');
  newGame(G.race, G.worldIndex, G.difficulty);
  lastTs = performance.now();
  menuBtn.focus();
});
document.getElementById('menu-title').addEventListener('click', () => {
  gameMenu.classList.add('hidden');
  gameScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  continueBtn.classList.remove('hidden');
  continueBtn.focus();
});

function openGuide() {
  guideReturnFocus = document.activeElement;
  buildGuide();
  guide.classList.remove('hidden');
  document.getElementById('guide-close').focus();
}
function closeGuide() {
  guide.classList.add('hidden');
  if (guideReturnFocus) guideReturnFocus.focus();
}
function openMonsterGuide() {
  monsterGuideReturnFocus = document.activeElement;
  buildMonsterGuide();
  monsterGuide.classList.remove('hidden');
  document.getElementById('monster-guide-close').focus();
}
function closeMonsterGuide() {
  monsterGuide.classList.add('hidden');
  if (monsterGuideReturnFocus) monsterGuideReturnFocus.focus();
}
function openCredits() {
  creditsReturnFocus = document.activeElement;
  credits.classList.remove('hidden');
  document.getElementById('credits-close').focus();
}
function closeCredits() {
  credits.classList.add('hidden');
  if (creditsReturnFocus) creditsReturnFocus.focus();
}
document.getElementById('guide-btn').addEventListener('click', openGuide);
document.getElementById('menu-towers').addEventListener('click', openGuide);
document.getElementById('guide-close').addEventListener('click', closeGuide);
document.getElementById('monster-guide-btn').addEventListener('click', openMonsterGuide);
document.getElementById('menu-monsters').addEventListener('click', openMonsterGuide);
document.getElementById('monster-guide-close').addEventListener('click', closeMonsterGuide);
document.getElementById('menu-credits').addEventListener('click', openCredits);
document.getElementById('credits-close').addEventListener('click', closeCredits);

/* ======================= UI ======================= */
const towerListEl = document.getElementById('tower-list');
const infoEl = document.getElementById('info');
const waveBtn = document.getElementById('btn-wave');
const soundBtn = document.getElementById('btn-sound');
const volumeSlider = document.getElementById('sound-volume');
const volumeValue = document.getElementById('sound-volume-value');

volumeSlider.addEventListener('input', () => {
  const volume = volumeSlider.valueAsNumber;
  GAME_AUDIO.setVolume(volume / 100);
  volumeValue.value = `${volume}%`;
  volumeSlider.setAttribute('aria-valuetext', `${volume}%`);
});

soundBtn.addEventListener('click', () => {
  const enabled = GAME_AUDIO.toggle();
  soundBtn.textContent = enabled ? 'Sound on' : 'Sound off';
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
    b.insertAdjacentHTML('beforeend', `<div class="tname">${d.names[0]}</div><div class="tcost">Gold ${d.cost}</div>`);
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
  document.getElementById('hud-world').textContent = `${G.worldIndex + 1}. ${WORLDS[G.worldIndex].name}`;
  document.getElementById('hud-difficulty').textContent = DIFFICULTY_CONFIG[G.difficulty].name;
  document.getElementById('hud-lives').textContent = G.lives;
  document.getElementById('hud-gold').textContent = Math.floor(G.gold);
  document.getElementById('hud-wave').textContent = G.wave;
  refreshTowerButtons();
  refreshInfoButtons();
}

function updateWaveButton() {
  if (G.over) { waveBtn.disabled = true; waveBtn.textContent = G.lives > 0 ? 'World complete' : 'Defeated'; }
  else if (G.waveActive) { waveBtn.disabled = true; waveBtn.textContent = `Wave ${G.wave} in progress…`; }
  else { waveBtn.disabled = G.wave >= MAX_WAVE; waveBtn.textContent = `Start wave ${G.wave + 1}`; }
}

const upgradeCost = t => upgradeCostFor(G.race, t.slot, t.level);
const sellValue = t => Math.round(t.invested * 0.7);

function statRows(s) {
  const rows = [];
  if (s.kind === 'beam') rows.push(['Damage/sec', `${s.dmg} (increases)`]);
  else rows.push(['Damage', (s.shots > 1 ? `${s.dmg} ×${s.shots}` : s.dmg)]);
  rows.push(['Range', s.range]);
  rows.push(['Targets', s.groundOnly ? 'Ground only' : 'Ground and flying']);
  if (s.kind !== 'beam') rows.push(['Shots/sec', (1 / s.rate).toFixed(1)]);
  if (s.splash) rows.push(['Blast radius', s.splash]);
  if (s.pierce) rows.push(['Pierces', 'all enemies in line']);
  if (s.ap >= 0.5) rows.push(['Armor penetration', `${Math.round(s.ap * 100)}%`]);
  if (s.jumps) rows.push(['Jumps', s.jumps]);
  if (s.poison) rows.push(['Poison', `${s.poison[0]}/s for ${s.poison[1]}s`]);
  if (s.burn) rows.push(['Burn', `${s.burn[0]}/s for ${s.burn[1]}s`]);
  if (s.slow) rows.push(['Slow', `${Math.round((1 - s.slow[0]) * 100)}% for ${s.slow[1]}s`]);
  if (s.stun) rows.push([s.stunChance ? 'Paralysis' : 'Stun', s.stunChance ? `${Math.round(s.stunChance * 100)}% · ${s.stun}s` : `${s.stun}s`]);
  if (s.shred) rows.push(['Armor melt', `${s.shred}s`]);
  if (s.knock) rows.push(['Knockback', s.knock]);
  if (s.splinters) rows.push(['Shrapnel', s.splinters]);
  if (s.zone) rows.push(['Ground effect', `${s.zone.t}s`]);
  return rows.map(([a, b]) => `<div class="row"><span>${a}</span><b>${b}</b></div>`).join('');
}

function updateInfo() {
  const race = RACES[G.race];
  infoEl.classList.toggle('has-selected-tower', Boolean(G.selected));
  if (G.selected) {
    const t = G.selected, s = towerStage(G.race, t.slot, t.level), d = race.towers[t.slot];
    const maxed = t.level >= 3;
    infoEl.innerHTML = `
      <h4>${s.name} <small>(level ${t.level})</small></h4>
      <p class="muted atk">${d.atk}</p>
      <div class="stats">${statRows(s)}</div>
      ${maxed ? '' : `<div class="evo"><span id="pv-cur"></span><span class="arrow">→</span><span id="pv-next"></span></div>
        <p class="muted atk"><b>${d.names[t.level]}:</b> ${d.up[t.level - 1]}</p>`}
      <div class="btns">
        <button class="up" id="btn-up">${maxed ? 'Max level' : `Upgrade ${upgradeCost(t)} gold`}</button>
        <button class="sell" id="btn-sell">Sell ${sellValue(t)} gold</button>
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
      <p class="muted" style="margin-top:8px">Place the tower where its preview shows an available spot. Right-click or press Esc to cancel.</p>`;
  } else {
    infoEl.innerHTML = '<p class="muted">Choose a tower on the left (or press 1–4), then click the map to place it. Click a placed tower to upgrade it.</p>';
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
  GAME_AUDIO.upgradeTower();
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
  GAME_AUDIO.sellTower();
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
  if (G.route.pathSet.has(c + ',' + r)) return false;
  const [baseCol, baseRow] = G.route.cells[G.route.cells.length - 1];
  if (c === baseCol && r === baseRow - 1) return false;
  return !G.towers.some(t => t.c === c && t.r === r);
}

canvas.addEventListener('pointermove', e => { if (G) { const p = canvasPos(e); G.mouse = { x: p.x, y: p.y, inside: true }; } });
canvas.addEventListener('pointerleave', () => { if (G) G.mouse.inside = false; });

gameScreen.addEventListener('contextmenu', e => {
  if (!G || G.over || G.placing === null || !gameMenu.classList.contains('hidden')) return;
  e.preventDefault();
  G.placing = null;
  updateInfo(); refreshTowerButtons();
});

canvas.addEventListener('pointerdown', e => {
  if (!G || G.over || e.button !== 0) return;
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
      GAME_AUDIO.placeTower();
      addEffect(x, y, 'pulse', '#ffffff', 34);
      burst(x, y, 12, { color: '#ffffff', speed: 70, life: 0.5, size: 2, add: true });
      if (G.gold < cost && !e.shiftKey) G.placing = null;
      updateHud(); updateInfo();
    } else if (G.gold < cost) {
      addEffect(p.x, p.y, 'text', '#ff5252', 0, 'Not enough gold');
    }
    return;
  }
  G.placing = null;
  G.selected = existing || null;
  updateInfo(); refreshTowerButtons();
});

window.addEventListener('keydown', e => {
  const dialog = !credits.classList.contains('hidden') ? credits
    : !monsterGuide.classList.contains('hidden') ? monsterGuide
    : !guide.classList.contains('hidden') ? guide
    : !gameMenu.classList.contains('hidden') ? gameMenu : null;
  if (!dialog) return;
  if (e.key === 'Tab') {
    const buttons = Array.from(dialog.querySelectorAll('button:not(:disabled), a[href]'));
    const index = buttons.indexOf(document.activeElement);
    if (index < 0 || (e.shiftKey && index === 0) || (!e.shiftKey && index === buttons.length - 1)) {
      buttons[e.shiftKey ? buttons.length - 1 : 0].focus();
      e.preventDefault();
    }
    return;
  }
  if (e.key !== 'Escape' || document.fullscreenElement) return;
  if (dialog === credits) closeCredits();
  else if (dialog === monsterGuide) closeMonsterGuide();
  else if (dialog === guide) closeGuide();
  else resumeGame();
  e.preventDefault();
  e.stopPropagation();
}, true);

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && e.defaultPrevented) return;
  if (!credits.classList.contains('hidden') || !monsterGuide.classList.contains('hidden') || !guide.classList.contains('hidden') || !gameMenu.classList.contains('hidden')) return;
  if (e.target === volumeSlider) return;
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
  if (G.paused) GAME_AUDIO.pause();
  else GAME_AUDIO.start(G.waveActive, false);
  document.getElementById('btn-pause').textContent = G.paused ? 'Resume' : 'Pause';
  document.getElementById('btn-pause').setAttribute('aria-pressed', String(G.paused));
}
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-speed').addEventListener('click', () => {
  if (!G) return;
  G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1;
  document.getElementById('btn-speed').textContent = `x${G.speed}`;
});

function startWave() {
  if (!G || G.waveActive || G.over || G.wave >= MAX_WAVE) return;
  G.wave++;
  const w = buildWave(G.wave);
  G.queue = w.list; G.spawnTimer = 0; G.waveActive = true;
  if (G.portal.state !== 'open') {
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
function showOverlay(title, text, canAdvance = false) {
  document.getElementById('overlay-title').textContent = title;
  document.getElementById('overlay-text').textContent = text;
  document.getElementById('overlay-next').classList.toggle('hidden', !canAdvance);
  overlay.classList.remove('hidden');
}
function closeOverlay() { overlay.classList.add('hidden'); }
document.getElementById('overlay-btn').addEventListener('click', () => newGame(G.race, G.worldIndex, G.difficulty));
document.getElementById('overlay-next').addEventListener('click', () => {
  if (G.over && G.wave >= MAX_WAVE && G.lives > 0 && G.worldIndex < WORLDS.length - 1) newGame(G.race, G.worldIndex + 1, G.difficulty);
});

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
  const WAYPOINTS = G.route.waypoints;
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
  const WAYPOINTS = G.route.waypoints;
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
  let armor = e.armor * (e.shredT > 0 ? 0.5 : 1);
  armor *= 1 - (ap || 0);
  let a = amt * (1 - armor);
  if (e.shredT > 0) a *= 1.1;
  e.hp -= a;
  e.flash = 0.1;
}

function canHitEnemy(s, e) {
  return !s.groundOnly || !ENEMY_TYPES[e.kind].flying;
}

function applyHit(e, s, mul) {
  if (e.dead || !canHitEnemy(s, e)) return;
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
  addEffect(t.x, t.y, 'pulse', STYLE_COLOR[s.style] || '#fff', s.range, null, { life: 0.6, thick: true, style: s.style });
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
    applyHit(best, s, Math.pow(0.9, i + 1));
    cur = best;
  }
  addEffect(t.x, t.y, 'bolt', '#9fe8ff', 0, null, { pts });
  pts.slice(1).forEach(p => burst(p.x, p.y, 4, { color: '#bff3ff', speed: 70, life: .25, size: 1.8, add: true }));
}

function updateBeam(t, s, first, dt) {
  if (t.target !== first) { t.target = first; t.beamT = 0; }
  t.beamT += dt;
  t.active = true;
  const mult = 1 + Math.min(1.5, t.beamT * 0.7);
  damage(first, s.dmg * mult * dt, s.ap);
  t.beams.push({ x1: t.x, y1: t.y - CELL * .25, x2: first.x, y2: first.y, w: 0.7 + mult * 0.3 });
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
    addEffect(x, y, 'hit', col, 14, null, { style: p.style });
    burst(x, y, 5, { color: col, speed: 70, life: .3, size: 1.8, add: true });
  }
  if (s.zone) G.zones.push(Object.assign({ x, y, age: 0, life: s.zone.t, groundOnly: s.groundOnly }, s.zone));
  if (s.splinters) {
    for (let i = 0; i < s.splinters; i++) {
      const a = Math.random() * TAU;
      G.projectiles.push({
        s: { dmg: Math.max(2, Math.round(s.dmg * (s.splinterMultiplier || 0.4))), ap: s.ap || 0, speed: 320, groundOnly: s.groundOnly }, style: 'shard', mode: 'free',
        x, y, ang: a, dist: 0, max: 75, age: 0, trail: [], hit: new Set(primary ? [primary] : []), dead: false,
      });
    }
  }
}

/* ======================= Uppdatering ======================= */
function spawnEnemy(kind) {
  const stats = enemyStats(kind, G.difficulty, Math.max(1, G.wave));
  const WAYPOINTS = G.route.waypoints;
  G.enemies.push({
    kind, ...stats, maxHp: stats.hp, x: WAYPOINTS[0].x, y: WAYPOINTS[0].y, seg: 0,
    dead: false, progress: 0, angle: 0, animTime: Math.random() * 4,
    stunT: 0, shredT: 0, slow: null, poison: null, burn: null, flash: 0, zoneSlow: 1,
  });
  if (kind === 'boss') GAME_AUDIO.bossIncoming();
}

function closePortal() {
  if (!G || G.portal.state !== 'open') return;
  G.portal.state = 'closing';
  G.portal.elapsed = 0;
  GAME_AUDIO.portalClosing();
}

function updateEnemies(dt) {
  const WAYPOINTS = G.route.waypoints;
  for (const e of G.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    e.shredT = Math.max(0, e.shredT - dt);
    e.stunT = Math.max(0, e.stunT - dt);
    if (e.slow && (e.slow.t -= dt) <= 0) e.slow = null;
    if (e.poison) { e.hp -= e.poison.dps * dt; if ((e.poison.t -= dt) <= 0) e.poison = null; }
    if (e.burn) { e.hp -= e.burn.dps * dt; if ((e.burn.t -= dt) <= 0) e.burn = null; else if (Math.random() < dt * 10) burst(e.x, e.y, 1, { color: '#ff9a3c', speed: 20, life: .4, size: 2, add: true, rise: -30 }); }
    for (const z of G.zones) {
      if (canHitEnemy(z, e) && Math.hypot(e.x - z.x, e.y - z.y) <= z.r) {
        if (z.dps) e.hp -= z.dps * dt;
        if (z.slow) e.slow = { f: z.slow, t: 0.3 };
      }
    }
    const spd = e.stunT > 0 ? 0 : e.speed * (e.slow ? e.slow.f : 1);
    e.animTime += dt * spd / e.speed * 7;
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
      G.lives = Math.max(0, G.lives - leak);
      G.base.hitElapsed = 0;
      addEffect(e.x, e.y, 'text', '#ff5252', 0, '-' + leak + ' ❤');
      if (G.lives <= 0 && !G.over) {
        G.over = true;
        GAME_AUDIO.setWave(false);
        GAME_AUDIO.defeat();
        updateWaveButton();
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
    const wasActive = t.active;
    t.active = false;
    t.charging = false;
    t.beams = [];
    // eldljus-partiklar för eld/lava-torn
    if ((G.race === 'orcs' && t.slot === 2) || (G.race === 'dwarves' && t.slot === 3 && t.level >= 2)) {
      if (Math.random() < dt * (2 + t.level * 2)) burst(t.x + (Math.random() - .5) * 14, t.y + (Math.random() - .5) * 14, 1, { color: '#ff9a3c', speed: 12, life: 1, size: 1.8, add: true, rise: -35 });
    }
    const cands = G.enemies.filter(e => !e.dead && canHitEnemy(s, e) && Math.hypot(e.x - t.x, e.y - t.y) <= s.range).sort((a, b) => b.progress - a.progress);
    if (!cands.length) {
      if (s.kind === 'beam' && wasActive) t.recoil = 1;
      t.target = null; t.beamT = 0; continue;
    }
    const first = cands[0];
    if (s.kind !== 'pulse') t.angle = Math.atan2(first.y - t.y, first.x - t.x);
    if (s.kind === 'beam') {
      if (!wasActive) GAME_AUDIO.towerShot(G.race, t.slot, t.level);
      updateBeam(t, s, first, dt); continue;
    }
    if (t.cooldown > 0) {
      t.charging = t.cooldown <= Math.min(.3, s.rate * .3);
      continue;
    }
    t.cooldown = s.rate;
    t.recoil = 1; t.flash = 1; t.alt = 1 - t.alt;
    GAME_AUDIO.towerShot(G.race, t.slot, t.level);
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
        if (e.dead || p.hit.has(e) || !canHitEnemy(s, e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= ENEMY_TYPES[e.kind].r + 4) {
          p.hit.add(e);
          if (s.pierce) { applyHit(e, s, 1); addEffect(e.x, e.y, 'hit', '#fff2b0', 12, null, { style: p.style }); burst(e.x, e.y, 4, { color: '#fff2b0', speed: 70, life: .25, size: 1.8, add: true }); }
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

function updateBaseAnimation(dt) {
  if (G.base.hitElapsed === null) return;
  G.base.hitElapsed += dt;
  if (G.base.hitElapsed >= 5 * BASE_HIT_FRAME_TIME) {
    G.base.hitElapsed = null;
    if (G.over && G.lives <= 0) showOverlay('Defeat', `You reached wave ${G.wave} of ${MAX_WAVE}.`);
  }
}

function update(dt) {
  G.time += dt;
  updateBaseAnimation(dt);
  if (G.portal.state !== 'closed') {
    G.portal.elapsed += dt;
    if (G.portal.state === 'closing' && G.portal.elapsed >= PORTAL_CLOSE_TIME) G.portal.state = 'closed';
  }
  if (G.waveActive && G.queue.length) {
    G.spawnTimer -= dt;
    if (G.spawnTimer <= 0) {
      spawnEnemy(G.queue.shift());
      if (!G.queue.length) closePortal();
      else G.spawnTimer = G.queue[0] === 'runner' ? 0.6 : 1;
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
      const gold = e.gold;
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
    addEffect(canvas.width / 2, 40, 'text', '#ffd54a', 0, `Wave ${G.wave} complete! +${bonus}`);
    if (G.wave >= MAX_WAVE) {
      G.over = true;
      GAME_AUDIO.victory();
      const canAdvance = G.worldIndex < WORLDS.length - 1;
      const text = canAdvance
        ? `${WORLDS[G.worldIndex].name} is saved! Continue to ${WORLDS[G.worldIndex + 1].name} with a fresh defense.`
        : 'The final realm is saved – campaign complete!';
      showOverlay('Victory!', text, canAdvance);
    } else GAME_AUDIO.waveCleared();
    updateWaveButton();
  }
  updateHud();
}

/* ======================= Rendering ======================= */
function drawMap() {
  const world = WORLDS[G.worldIndex];
  ctx.fillStyle = '#799b43';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (world.background.complete && world.background.naturalWidth) {
    const sourceWidth = COLS * WORLD_TILE_SIZE, sourceHeight = ROWS * WORLD_TILE_SIZE;
    const sourceX = Math.floor((world.background.naturalWidth - sourceWidth) / (2 * WORLD_TILE_SIZE)) * WORLD_TILE_SIZE;
    const sourceY = Math.floor((world.background.naturalHeight - sourceHeight) / (2 * WORLD_TILE_SIZE)) * WORLD_TILE_SIZE;
    ctx.drawImage(world.background, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
  }

  for (const cell of G.route.pathSet) {
    const [c, r] = cell.split(',').map(Number);
    const x = c * CELL, y = r * CELL;
    if (world.road.complete && world.road.naturalWidth) ctx.drawImage(world.road, x, y, CELL, CELL);
    else {
      ctx.fillStyle = '#49382b';
      ctx.fillRect(x, y, CELL, CELL);
    }
  }

  const g = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.height * 0.45, canvas.width / 2, canvas.height / 2, canvas.width * 0.65);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(9,17,13,.4)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawBase() {
  const world = WORLDS[G.worldIndex], image = world.base;
  if (!image.complete || !image.naturalWidth) return;
  const frame = G.base.hitElapsed === null
    ? (Math.floor(G.time * 2) % 2 ? 5 : 0)
    : 1 + Math.floor(G.base.hitElapsed / BASE_HIT_FRAME_TIME);
  const scale = Math.min(CELL / BASE_FRAME_WIDTH, 2 * CELL / image.naturalHeight);
  const width = BASE_FRAME_WIDTH * scale, height = image.naturalHeight * scale;
  const point = G.route.waypoints[G.route.waypoints.length - 1];
  ctx.drawImage(image, world.baseFrames[frame], 0, BASE_FRAME_WIDTH, image.naturalHeight,
    point.x - width / 2, point.y + CELL / 2 - height, width, height);
}

function drawPortal() {
  if (!G || G.portal.state === 'closed') return;
  const world = WORLDS[G.worldIndex], image = world.portal;
  if (!image.complete || !image.naturalWidth) return;
  const scale = G.portal.state === 'closing'
    ? Math.max(0, 1 - G.portal.elapsed / PORTAL_CLOSE_TIME)
    : Math.min(1, G.portal.elapsed / PORTAL_OPEN_TIME);
  const frame = Math.floor(G.time * 6) % world.portalFrames.length;
  const point = G.route.waypoints[0];
  const height = CELL * PORTAL_FRAME_HEIGHT / PORTAL_FRAME_WIDTH;
  ctx.save();
  ctx.translate(point.x, point.y + CELL / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(image, world.portalFrames[frame], 0, PORTAL_FRAME_WIDTH, PORTAL_FRAME_HEIGHT,
    -CELL / 2, -height, CELL, height);
  ctx.restore();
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

function drawPoisonEffect(e, d) {
  const radius = Math.max(d.r * 1.5, d.spriteWidth * .38);
  ctx.save();
  ctx.translate(e.x, e.y);
  for (let i = 0; i < 4; i++) {
    const phase = (G.time * .7 + i / 4) % 1;
    const side = i % 2 ? 1 : -1;
    const x = side * radius * (.7 + .15 * Math.sin(G.time * 3 + i));
    const y = d.r * .5 - phase * d.spriteWidth * .85;
    glow(ctx, x, y, radius * (.4 + phase * .3), '#8cf07a', .5 * Math.sin(phase * Math.PI));
  }
  ctx.restore();
}

function drawEnemy(e) {
  const d = ENEMY_TYPES[e.kind];
  if (e.slow) glow(ctx, e.x, e.y, d.r * 1.8, '#6fd8ff', .45);
  if (e.poison) glow(ctx, e.x, e.y, d.r * 1.7, '#7cff6a', .35);
  if (e.burn) glow(ctx, e.x, e.y, d.r * 2, '#ff7a1a', .5);
  if (e.shredT > 0) glow(ctx, e.x, e.y, d.r * 1.8, '#ff4040', .4);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(2, d.r * .7, d.r * 1.1, d.r * .4, 0, 0, TAU); ctx.fill();
  const flightOffset = d.flying ? -3 + Math.sin(e.animTime * Math.PI / 2) * 1.5 : 0;
  if (!drawMonsterSprite(ctx, d, WORLDS[G.worldIndex], e.kind, 0, flightOffset, d.spriteWidth, e.angle, e.animTime, e.flash > 0, Boolean(e.poison))) {
    ctx.rotate(e.angle);
    ctx.fillStyle = e.flash > 0 ? '#fff' : e.poison ? '#8cf07a' : d.color;
    ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, d.r, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  if (e.poison) drawPoisonEffect(e, d);
  const w = d.r * 2;
  const barY = e.y - d.spriteWidth * 252 / 336 / 2 - (d.flying ? 5 : 0) - 7;
  if (e.stunT > 0) {
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i++) { const a = G.time * 5 + i * TAU / 3; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * d.r * .8, barY - 5 + Math.sin(a) * 3, 2.2, 0, TAU); ctx.fill(); }
  }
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
  const row = PROJECTILE_ROWS[p.style];
  const hasSprite = row !== undefined && PROJECTILE_ART.complete && PROJECTILE_ART.naturalWidth;
  if (!hasSprite && p.trail.length > 1 && (!['cannon', 'boulder', 'seed', 'steam', 'lava'].includes(p.style) || p.mode === 'lob')) {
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
  if (hasSprite) {
    const angle = p.mode === 'lob' ? Math.atan2(p.ty - p.sy, p.tx - p.sx) : p.ang;
    const tilt = ['arrow', 'bolt', 'poison', 'spear', 'dbolt'].includes(p.style) ? .3 : 0;
    ctx.rotate((angle || 0) + tilt);
    ctx.drawImage(PROJECTILE_ART, 200, row * 72, 135, 72, -16, -8.5, 32, 17);
    ctx.restore();
    return;
  }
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
  if (PROJECTILE_ART.complete && PROJECTILE_ART.naturalWidth) {
    ctx.save();
    ctx.translate(b.x1, b.y1);
    ctx.rotate(Math.atan2(b.y2 - b.y1, b.x2 - b.x1));
    ctx.drawImage(PROJECTILE_ART, 360, PROJECTILE_ROWS.sun * 72, 140, 72,
      0, -9 * b.w, Math.hypot(b.x2 - b.x1, b.y2 - b.y1), 18 * b.w);
    ctx.restore();
  }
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
  } else if ((f.kind === 'boom' || f.kind === 'hit') && PROJECTILE_ROWS[f.style] !== undefined &&
             PROJECTILE_ART.complete && PROJECTILE_ART.naturalWidth) {
    const size = f.kind === 'boom' ? Math.min(64, f.size * 1.1) : 25;
    ctx.drawImage(PROJECTILE_ART, 550, PROJECTILE_ROWS[f.style] * 72, 120, 72,
      f.x - size / 2, f.y - size / 2, size, size);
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
    if (PROJECTILE_ROWS[f.style] !== undefined && PROJECTILE_ART.complete && PROJECTILE_ART.naturalWidth) {
      const size = Math.min(60, f.size * .6);
      ctx.drawImage(PROJECTILE_ART, 550, PROJECTILE_ROWS[f.style] * 72, 120, 72,
        f.x - size / 2, f.y - size / 2, size, size);
    }
  } else if (f.kind === 'bolt') {
    ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    const seed = Math.floor(f.age * 40);
    for (const [w, col] of [[7, 'rgba(90,190,255,.4)'], [2.5, '#e6fbff']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      for (let i = 1; i < f.pts.length; i++) { zigzag(ctx, f.pts[i - 1].x, f.pts[i - 1].y, f.pts[i].x, f.pts[i].y, seed * 3 + i * 11, 6, 6); ctx.stroke(); }
    }
    if (PROJECTILE_ART.complete && PROJECTILE_ART.naturalWidth) {
      for (let i = 1; i < f.pts.length; i++) {
        const from = f.pts[i - 1], to = f.pts[i];
        ctx.save();
        ctx.translate(from.x, from.y);
        ctx.rotate(Math.atan2(to.y - from.y, to.x - from.x));
        ctx.drawImage(PROJECTILE_ART, 360, PROJECTILE_ROWS.lightning * 72, 140, 72,
          0, -9, Math.hypot(to.x - from.x, to.y - from.y), 18);
        ctx.restore();
      }
    }
  } else {
    ctx.strokeStyle = f.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(f.x, f.y, (f.size || 12) * (0.3 + 0.7 * k), 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

function drawBoardTower(x, y, race, slot, level, angle, time, fx) {
  const bounds = TOWER_SPRITE_BOUNDS[race] && TOWER_SPRITE_BOUNDS[race][slot * 3 + level - 1];
  if (!bounds) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x - CELL / 2, y - CELL / 2, CELL, CELL); ctx.clip();
    drawTower(ctx, x, y, CELL * .8, race, slot, level, angle, time, fx);
    ctx.restore();
    return;
  }
  const width = bounds.right - bounds.left + 1;
  const height = bounds.bottom - bounds.top + 1;
  const scale = CELL / Math.max(width, height);
  const imageSize = 128 * scale;
  const imageX = x - (bounds.left + width / 2) * scale;
  const imageY = y + CELL / 2 - (bounds.bottom + 1) * scale;
  ctx.save();
  // Keep interpolated edge pixels inside the placement cell.
  ctx.beginPath(); ctx.rect(x - CELL / 2, y - CELL / 2, CELL, CELL); ctx.clip();
  drawTower(ctx, imageX + imageSize / 2, imageY + imageSize / 2, imageSize / 1.12, race, slot, level, angle, time, fx);
  ctx.restore();
}

function render() {
  drawMap();
  if (!G) return;
  drawPortal();

  G.zones.forEach(drawZone);
  if (G.selected) drawRange(G.selected.x, G.selected.y, towerStage(G.race, G.selected.slot, G.selected.level).range, true);

  for (const t of G.towers) drawBoardTower(t.x, t.y, G.race, t.slot, t.level, t.angle, G.time + t.c, t);
  if (G.selected) {
    ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
    ctx.strokeRect(G.selected.c * CELL + 1, G.selected.r * CELL + 1, CELL - 2, CELL - 2);
  }
  for (const t of G.towers) t.beams.forEach(b => drawBeam(b, t));

  G.enemies.forEach(drawEnemy);
  drawBase();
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
    drawBoardTower(x, y, G.race, G.placing, 1, -Math.PI / 4, G.time, null);
    ctx.globalAlpha = 1;
  }

  if (G.paused) {
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
  }
}

/* ======================= Loop ======================= */
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (G && !document.getElementById('game-screen').classList.contains('hidden')) {
    if (gameMenu.classList.contains('hidden') && !G.paused) {
      if (G.over) updateBaseAnimation(dt * G.speed);
      else for (let i = 0; i < G.speed && !G.over; i++) update(dt);
    }
    render();
  }
  tickLive(ts / 1000);
  requestAnimationFrame(frame);
}

buildRaceCards();
requestAnimationFrame(frame);
