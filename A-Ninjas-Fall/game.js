"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start-button");
const mainMenu = document.getElementById("main-menu");
const levelSelect = document.getElementById("level-select");
const levelSelectButton = document.getElementById("level-select-button");
const levelBackButton = document.getElementById("level-back-button");
const bossButton = document.getElementById("boss-button");
const levelTwoButton = document.getElementById("level-two-button");
const levelThreeButton = document.getElementById("level-three-button");
const levelThreeTwoButton = document.getElementById("level-three-two-button");
const levelThreeThreeButton = document.getElementById("level-three-three-button");
const levelThreeFourButton = document.getElementById("level-three-four-button");
const levelThreeFiveButton = document.getElementById("level-three-five-button");
const bossTwoButton = document.getElementById("boss-two-button");
const creditsButton = document.getElementById("credits-button");
const creditsPanel = document.getElementById("credits-panel");
const creditsBackButton = document.getElementById("credits-back-button");
const bossDialog = document.getElementById("boss-dialog");
const dialogContinue = document.getElementById("dialog-continue");
const bossWarning = document.getElementById("boss-warning");
const runesLabel = document.getElementById("runes");
const scoreLabel = document.getElementById("score");
const levelLabel = document.getElementById("level");
const riftLabel = document.getElementById("rift-status");
const assetStatus = document.getElementById("asset-status");
const soundButton = document.getElementById("sound-button");
const menuButton = document.getElementById("menu-button");
const soundStatus = document.getElementById("sound-status");
const musicStatus = document.getElementById("music-status");
const volumeSlider = document.getElementById("volume-slider");
const volumeValue = document.getElementById("volume-value");
const soundPaths = {
  click: "assets/sfx/ui-click-soft-01.wav",
  jump: "assets/sfx/double-jump-04.wav",
  rune: "assets/sfx/coin-classic-01.wav",
  unlock: "assets/sfx/buff-aura-07.wav",
  defeat: "assets/sfx/debuff-curse-08.wav",
  dialogue: "assets/sfx/comms-incoming-10.wav",
  shot: "assets/sfx/arcane-bolt-13.wav",
  blast: "assets/sfx/blaster-plasma-04.wav",
  warning: "assets/sfx/alarm-warning-05.wav",
  exit: "assets/sfx/chest-open-05.wav"
};
const activeSounds = new Set();
let soundEnabled = true;
const DEFAULT_MASTER_VOLUME = 0.7;
let masterVolume = DEFAULT_MASTER_VOLUME;
const musicPaths = {
  menu: "assets/music/title.mp3",
  level: "assets/music/level.mp3",
  boss: "assets/music/boss.mp3",
  laser: "assets/music/boss-laser.mp3"
};
const BRINGER_SPELL_FRAME_COUNT = 16;
const PORTAL_FRAME_COUNT = 12;
const music = new Audio();
music.loop = true;
music.volume = 0.18;
let currentMusic = null;
let musicAttempt = 0;
let musicNeedsGesture = false;

function updateMasterVolume() {
  const percentage = Number(volumeSlider.value);
  masterVolume = percentage / 100;
  const multiplier = masterVolume / DEFAULT_MASTER_VOLUME;
  music.volume = Math.min(1, 0.18 * multiplier);
  for (const sound of activeSounds) sound.volume = Math.min(1, 0.3 * multiplier);
  volumeSlider.style.setProperty("--volume-level", `${percentage}%`);
  volumeValue.value = `${percentage}%`;
  volumeValue.textContent = `${percentage}%`;
}
updateMasterVolume();

function playMusic() {
  if (!soundEnabled || !currentMusic) return;
  const attempt = ++musicAttempt;
  music.play().then(() => {
    if (attempt !== musicAttempt) return;
    musicNeedsGesture = false;
    musicStatus.hidden = true;
  }).catch(error => {
    if (attempt !== musicAttempt || !soundEnabled) return;
    if (error.name === "NotAllowedError") {
      musicNeedsGesture = true;
      musicStatus.textContent = "Click or press a key to enable music.";
    } else {
      musicNeedsGesture = false;
      console.error("Could not play game music:", musicPaths[currentMusic], error);
      musicStatus.textContent = "Music could not be played. Check your browser's audio settings or reload the page.";
    }
    musicStatus.hidden = false;
  });
}

function setMusic(name) {
  if (currentMusic === name) return;
  musicAttempt++;
  music.pause();
  currentMusic = name;
  musicNeedsGesture = false;
  musicStatus.hidden = true;
  music.src = musicPaths[name];
  playMusic();
}

function retryMusicAfterGesture() {
  if (musicNeedsGesture && soundEnabled) {
    musicNeedsGesture = false;
    playMusic();
  }
}
document.addEventListener("pointerdown", retryMusicAfterGesture);
document.addEventListener("keydown", retryMusicAfterGesture);

function playSound(name) {
  if (!soundEnabled) return;
  const sound = new Audio(soundPaths[name]);
  sound.volume = Math.min(1, 0.3 * masterVolume / DEFAULT_MASTER_VOLUME);
  activeSounds.add(sound);
  let reported = false;
  function reportError(error) {
    if (reported || !activeSounds.has(sound)) return;
    reported = true;
    activeSounds.delete(sound);
    console.error("Could not play game sound:", soundPaths[name], error);
    soundStatus.textContent = "Sound could not be played. Check your browser's audio settings or reload the page.";
    soundStatus.hidden = false;
  }
  sound.addEventListener("ended", () => activeSounds.delete(sound));
  sound.addEventListener("error", () => reportError(sound.error));
  sound.play().catch(error => {
    if (error.name === "AbortError" && !activeSounds.has(sound)) return;
    reportError(error);
  });
}

soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "Sound: on" : "Sound: off";
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  soundStatus.hidden = true;
  if (soundEnabled) {
    playSound("click");
    playMusic();
  } else {
    musicAttempt++;
    music.pause();
    musicNeedsGesture = false;
    musicStatus.hidden = true;
    for (const sound of activeSounds) sound.pause();
    activeSounds.clear();
  }
});
volumeSlider.addEventListener("input", updateMasterVolume);
const assetPaths = {
  ninja: "assets/ninja.png",
  golem: "assets/golem.png",
  bringer: "assets/bringer-of-death.png",
  projectile: "assets/golem-projectile.png",
  laser: "assets/golem-laser.png",
  tiles: "assets/swamp-tiles.png",
  greenTiles: "assets/green-level/decor_free_tile_set.png",
  woodsSky: "assets/green-level/woods/sky.png",
  woodsFirst: "assets/green-level/woods/woods-first.png",
  woodsSecond: "assets/green-level/woods/woods-second.png",
  woodsThird: "assets/green-level/woods/woods-third.png",
  woodsFourth: "assets/green-level/woods/woods-fourth.png",
  woodsBush: "assets/green-level/woods/bush-background.png",
  woodsVines: "assets/green-level/woods/vines.png",
  background2: "assets/swamp-background-2.png",
  background3: "assets/swamp-background-3.png",
  background4: "assets/swamp-background-4.png",
  background5: "assets/swamp-background-5.png",
  rune: "assets/rift/arcane-rune-collectible.png",
  stone1: "assets/swamp-stone-1.png",
  stone2: "assets/swamp-stone-2.png",
  grass: "assets/swamp-grass.png",
  mimic: "assets/monster-mimic-walk.png",
  mimicClosed: "assets/mimic-closed.png",
  mimicOpening: "assets/mimic-opening.png",
  mimicTransform: "assets/mimic-transform.png",
  bat: "assets/monster-bat-fly.png",
  rat: "assets/monster-rat-run.png",
  slime: "assets/monster-slime-walk.png",
  chest: "assets/chest-animation.png",
  riftOpen: "assets/rift/open.png",
  riftIdle: "assets/rift/idle.png",
  arcaneRune: "assets/rift/arcane-rune-circle.png"
};
const levelThreeSpriteSequences = {
  ratMove: { prefix: "assets/green-level/rat/move_animation", frames: 7 },
  larvaMove: { prefix: "assets/green-level/larva/move_animation", frames: 5 },
  larvaAttack: { prefix: "assets/green-level/larva/attack_animation", frames: 12 },
  chimeraMove: { prefix: "assets/green-level/chimera/move_animations", frames: 6 },
  chimeraFly: { prefix: "assets/green-level/chimera/fly&land_animations", frames: 12 }
};
const bringerSpellAssetPaths = Array.from({ length: BRINGER_SPELL_FRAME_COUNT }, (_, index) =>
  `assets/bringer-spell/Bringer-of-Death_Spell_${index + 1}.png`);
const assetEntries = [
  ...Object.entries(assetPaths),
  ...bringerSpellAssetPaths.map((path, index) => [`bringerSpell${index + 1}`, path]),
  ...Object.entries(levelThreeSpriteSequences).flatMap(([sequence, { prefix, frames }]) =>
    Array.from({ length: frames }, (_, index) => [`${sequence}${index + 1}`, `${prefix}${index + 1}.png`]))
];
const assets = {};
let assetsReady = false;
let pendingAssets = assetEntries.length;
for (const [name, path] of assetEntries) {
  const image = new Image();
  assets[name] = image;
  image.onload = () => {
    pendingAssets--;
    if (pendingAssets === 0) {
      assetsReady = true;
      startButton.disabled = false;
      bossButton.disabled = false;
      levelTwoButton.disabled = false;
      levelThreeButton.disabled = false;
      levelThreeTwoButton.disabled = false;
      levelThreeThreeButton.disabled = false;
      levelThreeFourButton.disabled = false;
      levelThreeFiveButton.disabled = false;
      bossTwoButton.disabled = false;
      assetStatus.hidden = true;
    }
  };
  image.onerror = () => {
    assetStatus.textContent = "Game graphics could not be loaded. Reload the page and try again.";
    console.error("Could not load game asset:", path);
  };
  image.src = path;
}
const animations = {
  idle: { row: 0, frames: 6, speed: 9, loop: true },
  startRun: { row: 1, frames: 2, speed: 4, loop: false },
  run: { row: 2, frames: 6, speed: 5, loop: true },
  jump: { row: 3, frames: 3, speed: 5, loop: false },
  apex: { row: 4, frames: 2, speed: 2, loop: false },
  fall: { row: 5, frames: 3, speed: 6, loop: true }
};
const hazardAnimations = {
  enemy: { asset: "mimic", frameWidth: 146, frames: 6, speed: 120, x: 54, y: 48, w: 49, h: 36 },
  bat: { asset: "bat", frameWidth: 87, frames: 11, speed: 100, x: 13, y: 15, w: 69, h: 57 },
  ball: { asset: "rat", frameWidth: 70, frames: 8, speed: 100, x: 2, y: 24, w: 61, h: 22 },
  slime: { asset: "slime", frameWidth: 156, frames: 6, speed: 140, x: 53, y: 67, w: 41, h: 21 }
};
const hazardHitboxes = {
  bat: { x: -8, y: 0, w: 48, h: 32 },
  ball: { x: -8, y: 1, w: 48, h: 30 },
  slime: { x: -7, y: 1, w: 45, h: 30 },
  mimicWalk: {
    right: { x: -5, y: -8, w: 57, h: 42 },
    left: { x: -20, y: -8, w: 57, h: 42 }
  },
  mimicTransform: {
    right: { x: -16, y: -5, w: 57, h: 39 },
    left: { x: -10, y: -5, w: 58, h: 39 }
  },
  mimicClosed: {
    right: { x: -1, y: 10, w: 38, h: 24 },
    left: { x: -5, y: 10, w: 38, h: 24 }
  }
};
const levelThreeSpriteBounds = new Map();
let frameTime = 0;
const MIMIC_TRANSFORM_FRAMES = 7;
const MIMIC_OPENING_FRAMES = 6;
const MIMIC_TRANSFORM_FRAME_TICKS = 5;
const controls = { left: false, right: false, jump: false };
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const SPEED = 4;
const GRAVITY = 0.45;
const JUMP = -10;
const PLAYER_SIZE = 36;
const PLAYER_FOOT_WIDTH = 24;
const PLAYER_HITBOX_WIDTH = 28;
const PLATFORM_TILE_SIZE = 32;
const RIFT_FRAME_TICKS = 5;
const RIFT_OPEN_FRAMES = 14;
const RIFT_IDLE_FRAMES = 24;
const BOSS_X = 550;
const BOSS_SCALE = 8 / 3;
const BOSS_IMAGE_Y = 322 - 68 * BOSS_SCALE;
const BOSS_FRONT_X = BOSS_X - 23 * BOSS_SCALE;
const BOSS_PLAYER_MAX_X = BOSS_FRONT_X - PLAYER_SIZE / 2 - PLAYER_HITBOX_WIDTH / 2;
const STEP = 1000 / 60;
const BOSS_DURATION = 60 * 60;
const BOSS_DEATH_FRAMES = 14;
const BOSS_DEATH_FRAME_TICKS = 8;
const BOSS_FADE_TICKS = 30;
const CHEST_OPEN_TICKS = 24;
const CHEST_FRAME_COUNT = 7;
const CHEST_FRAME_TICKS = CHEST_OPEN_TICKS / (CHEST_FRAME_COUNT - 1);
const PORTAL_OPEN_TICKS = 60;
const PORTAL_SUCTION_TICKS = 60;
const PORTAL_EXPLOSION_TICKS = 36;
const PORTAL_FRAME_TICKS = 6;
const LEVEL_TRANSITION_TICKS = 120;
const ROCKET_WALL_LANE_HEIGHT = 18;
const ROCKET_WALL_LANE_COUNT = Math.ceil(HEIGHT / ROCKET_WALL_LANE_HEIGHT);
const ROCKET_WALL_GAP_LANES = 6;
const ROCKET_WALL_COUNT = 3;
const ROCKET_WALL_INTERVAL_TICKS = 72;
const ROCKET_WALL_SPEED = 1.4;
const ROCKET_WALL_CANNON_PAUSE = 90;
const BRINGER_FRAME_TICKS = 6;
const BRINGER_DEATH_FRAMES = 10;
const BRINGER_PORTAL_WARNING = 90;
const BRINGER_MAX_PORTALS = 3;
const BRINGER_PORTAL_MIN_Y = 64;
const BRINGER_PORTAL_PLAYER_OFFSET = 180;
const BRINGER_PORTAL_PLATFORM_OFFSET = 180;
const BRINGER_SMOKE_HITBOX_SCALE = 0.6;
const BRINGER_SPELL_FRAME_TICKS = 5;
const BRINGER_SPELL_RENDER_SCALE = 2;
const BRINGER_SPELL_ANCHOR_X = 68 * BRINGER_SPELL_RENDER_SCALE;
const BRINGER_SPELL_ANCHOR_Y = 44 * BRINGER_SPELL_RENDER_SCALE;
const BRINGER_SPELL_SMOKE_Y = 53;
const BRINGER_SPELL_SMOKE_HEIGHT = 93 - BRINGER_SPELL_SMOKE_Y;
const BRINGER_SPELL_WARNING_FRAMES = 4;
const bringerSmokePixels = new Map();
const BRINGER_SCALE = 2.2;
const LASER_WARNING = 4 * 60;
const LASER_DURATION = 60;
const LASER_STARTS = [40 * 60, 46 * 60, 52 * 60];
const LASER_EYES = [
  { x: BOSS_X - 3 * BOSS_SCALE, y: BOSS_IMAGE_Y + 35 * BOSS_SCALE },
  { x: BOSS_X + 3 * BOSS_SCALE, y: BOSS_IMAGE_Y + 35 * BOSS_SCALE }
];
const game = { state: "start", score: 0, world: 1, level: 1, runes: 0, camera: 0, cameraY: 0, platforms: [], items: [], hazards: [], rift: null, player: null, boss: null, chest: null };
const WORLD_THREE_HAZARDS = new Map([
  [2, "rat3"],
  [4, "larva"],
  [6, "chimera"],
  [7, "rat3"],
  [9, "larva"],
  [10, "chimera"]
]);
let resumeState = null;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

function worldThreeHazards() {
  const types = shuffle([...WORLD_THREE_HAZARDS.values()]);
  return new Map([...WORLD_THREE_HAZARDS.keys()].map((index, i) => [index, types[i]]));
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function levelThreeSprite(hazard) {
  const sequence = hazard.type === "rat3" ? "ratMove" :
    hazard.type === "larva" ? (hazard.mode === "rolling" ? "larvaAttack" : "larvaMove") :
      (hazard.mode === "walking" ? "chimeraMove" : "chimeraFly");
  const speed = hazard.type === "rat3" ? 85 :
    hazard.type === "larva" ? (hazard.mode === "rolling" ? 50 : 110) :
      (hazard.mode === "walking" ? 110 : 75);
  const frame = Math.floor(frameTime / speed) % levelThreeSpriteSequences[sequence].frames;
  return assets[`${sequence}${frame + 1}`];
}

function levelThreeHazardBox(hazard) {
  const sprite = levelThreeSprite(hazard);
  if (!levelThreeSpriteBounds.has(sprite)) {
    const mask = document.createElement("canvas");
    mask.width = sprite.naturalWidth;
    mask.height = sprite.naturalHeight;
    const context = mask.getContext("2d", { willReadFrequently: true });
    context.drawImage(sprite, 0, 0);
    const pixels = context.getImageData(0, 0, mask.width, mask.height).data;
    let left = mask.width;
    let right = 0;
    let top = mask.height;
    let bottom = 0;
    for (let y = 0; y < mask.height; y++) {
      for (let x = 0; x < mask.width; x++) {
        if (pixels[(y * mask.width + x) * 4 + 3] < 60) continue;
        left = Math.min(left, x);
        right = Math.max(right, x + 1);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y + 1);
      }
    }
    if (right <= left || bottom <= top) throw new Error("Enemy sprite has no visible pixels.");
    levelThreeSpriteBounds.set(sprite, { left, right, top, bottom });
  }
  const bounds = levelThreeSpriteBounds.get(sprite);
  const scaleX = hazard.w / sprite.naturalWidth;
  const scaleY = hazard.h / sprite.naturalHeight;
  return {
    x: hazard.x + (hazard.vx < 0 ? sprite.naturalWidth - bounds.right : bounds.left) * scaleX,
    y: hazard.y + bounds.top * scaleY,
    w: (bounds.right - bounds.left) * scaleX,
    h: (bounds.bottom - bounds.top) * scaleY
  };
}

function hazardCollisionBox(hazard) {
  if (hazard.type === "rat3" || hazard.type === "larva" || hazard.type === "chimera") {
    return levelThreeHazardBox(hazard);
  }
  let hitbox = hazardHitboxes[hazard.type];
  if (hazard.type === "enemy") {
    const state = hazard.mimicState === "disguised" ? "mimicClosed" :
      hazard.mimicState.startsWith("transform-") ? "mimicTransform" : "mimicWalk";
    hitbox = hazardHitboxes[state][hazard.facing < 0 ? "left" : "right"];
  }
  return hitbox ? {
    x: hazard.x + hitbox.x,
    y: hazard.y + hitbox.y,
    w: hitbox.w,
    h: hitbox.h
  } : hazard;
}

function orbHitbox(orb) {
  const length = orb.w * 0.75;
  const thickness = orb.h * 0.5;
  const angle = Math.atan2(orb.vy, orb.vx);
  const w = length * Math.abs(Math.cos(angle)) + thickness * Math.abs(Math.sin(angle));
  const h = length * Math.abs(Math.sin(angle)) + thickness * Math.abs(Math.cos(angle));
  return {
    x: orb.x + (orb.w - w) / 2,
    y: orb.y + (orb.h - h) / 2,
    w,
    h
  };
}

function overlapsTriangle(rect, triangle) {
  const rectangle = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x + rect.w, y: rect.y + rect.h },
    { x: rect.x, y: rect.y + rect.h }
  ];
  const axes = [{ x: 1, y: 0 }, { x: 0, y: 1 }];
  for (let i = 0; i < triangle.length; i++) {
    const start = triangle[i];
    const end = triangle[(i + 1) % triangle.length];
    axes.push({ x: start.y - end.y, y: end.x - start.x });
  }
  return axes.every(axis => {
    const rectProjection = rectangle.map(point => point.x * axis.x + point.y * axis.y);
    const triangleProjection = triangle.map(point => point.x * axis.x + point.y * axis.y);
    return Math.max(...rectProjection) > Math.min(...triangleProjection) &&
      Math.max(...triangleProjection) > Math.min(...rectProjection);
  });
}

function overlapsSmoke(player, smoke) {
  const width = smoke.w * BRINGER_SMOKE_HITBOX_SCALE;
  const height = smoke.h * BRINGER_SMOKE_HITBOX_SCALE;
  const x = smoke.x + (smoke.w - width) / 2;
  const y = smoke.y + (smoke.h - height) / 2;
  const triangle = smoke.vy
    ? [
      { x: x + width / 2, y },
      { x: x + width, y: y + height },
      { x, y: y + height }
    ]
    : [
      { x, y: y + height / 2 },
      { x: x + width, y },
      { x: x + width, y: y + height }
    ];
  return overlapsTriangle(player, triangle);
}

function difficulty() {
  const normalLevels = game.level - Math.floor(game.level / 6) + (game.world - 1) * 5;
  return 1 + 1.7 * (1 - 1 / (1 + (normalLevels - 1) * 0.12));
}

function makeHazard(p, type) {
  const speed = type === "ball" ? 1.1 : type === "bat" ? 1 :
    type === "rat3" ? 1.55 : type === "larva" ? 0.5 : type === "chimera" ? 0.7 : 0.65;
  const width = type === "chimera" ? 64 : 32;
  const min = type === "bat" ? p.x - 2 * PLATFORM_TILE_SIZE :
    type === "chimera" ? p.x : p.x + (type === "slime" ? 0 : 4);
  const max = type === "bat" ? p.x + p.w - 32 + 2 * PLATFORM_TILE_SIZE :
    type === "chimera" ? p.x + p.w - width : p.x + p.w - 32 - (type === "slime" ? 0 : 4);
  const x = type === "slime" ? (randomInt(0, 1) ? min : max) : p.x + (p.w - width) / 2;
  const direction = type === "slime" && x === max ? -1 : 1;
  const hazard = {
    type,
    platform: p,
    x,
    y: p.y - (type === "bat" ? 86 : 32),
    w: width,
    h: 32,
    min,
    max,
    vx: speed * difficulty() * direction
  };
  if (type === "enemy") {
    hazard.facing = Math.sign(hazard.vx);
    hazard.mimicState = "walking";
    hazard.actionTimer = randomInt(180, 360);
    hazard.transformTick = 0;
    hazard.transformTimer = 0;
    hazard.walkVx = hazard.vx;
  } else if (type === "larva") {
    hazard.mode = "moving";
    hazard.modeTimer = randomInt(150, 230);
    hazard.baseSpeed = speed * difficulty();
  } else if (type === "chimera") {
    hazard.mode = "walking";
    hazard.modeTimer = randomInt(100, 160);
    hazard.baseSpeed = speed * difficulty();
    hazard.walkMin = min;
    hazard.walkMax = max;
    hazard.flyTarget = x;
    hazard.flyOrigin = x;
    hazard.flyDistance = 0;
    hazard.flyTravelled = 0;
    hazard.landingTick = 0;
  }
  return hazard;
}

function movePatrollingHazard(hazard) {
  hazard.x += hazard.vx;
  if (hazard.x <= hazard.min || hazard.x >= hazard.max) {
    hazard.x = Math.max(hazard.min, Math.min(hazard.max, hazard.x));
    hazard.vx *= -1;
    if (hazard.type === "enemy") hazard.facing = Math.sign(hazard.vx);
  }
}

function updateMimic(hazard) {
  if (hazard.mimicState === "walking") {
    movePatrollingHazard(hazard);
    hazard.actionTimer--;
    if (hazard.actionTimer <= 0) {
      hazard.walkVx = hazard.vx;
      hazard.vx = 0;
      hazard.mimicState = "transform-to-chest";
      hazard.transformTick = 0;
    }
    return;
  }
  if (hazard.mimicState === "disguised") {
    hazard.transformTimer--;
    if (hazard.transformTimer <= 0) {
      hazard.mimicState = "transform-to-mimic";
      hazard.transformTick = 0;
    }
    return;
  }
  hazard.transformTick++;
  if (hazard.transformTick >= (MIMIC_OPENING_FRAMES + MIMIC_TRANSFORM_FRAMES) * MIMIC_TRANSFORM_FRAME_TICKS) {
    if (hazard.mimicState === "transform-to-chest") {
      hazard.mimicState = "disguised";
      hazard.transformTimer = randomInt(180, 300);
    } else {
      hazard.mimicState = "walking";
      hazard.vx = hazard.walkVx;
      hazard.actionTimer = randomInt(180, 360);
    }
  }
}

function updateLarva(hazard) {
  movePatrollingHazard(hazard);
  hazard.modeTimer--;
  if (hazard.modeTimer > 0) return;
  if (hazard.mode === "moving") {
    hazard.mode = "rolling";
    hazard.modeTimer = 36;
    hazard.vx = Math.sign(hazard.vx || 1) * hazard.baseSpeed * 2.8;
  } else {
    hazard.mode = "moving";
    hazard.modeTimer = randomInt(150, 230);
    hazard.vx = Math.sign(hazard.vx || 1) * hazard.baseSpeed;
  }
}

function updateChimera(hazard) {
  if (hazard.mode === "walking") {
    movePatrollingHazard(hazard);
    hazard.modeTimer--;
    if (hazard.modeTimer <= 0) {
      hazard.mode = "flying";
      hazard.flyOrigin = hazard.x;
      hazard.flyTarget = hazard.vx > 0 ?
        hazard.platform.x + hazard.platform.w + 4 * PLATFORM_TILE_SIZE - hazard.w / 2 :
        hazard.platform.x - 4 * PLATFORM_TILE_SIZE - hazard.w / 2;
      hazard.flyDistance = Math.abs(hazard.flyTarget - hazard.flyOrigin);
      hazard.flyTravelled = 0;
      hazard.flightDirection = Math.sign(hazard.vx || 1);
      hazard.vx = hazard.flightDirection * hazard.baseSpeed * 2.5;
    }
    return;
  }
  if (hazard.mode === "landing") {
    hazard.landingTick++;
    hazard.y = hazard.platform.y - hazard.h - (8 - hazard.landingTick) * 2;
    if (hazard.landingTick >= 8) {
      hazard.mode = "walking";
      hazard.y = hazard.platform.y - hazard.h;
      hazard.x = Math.max(hazard.walkMin, Math.min(hazard.walkMax, hazard.x));
      hazard.vx = hazard.flightDirection * hazard.baseSpeed;
      hazard.modeTimer = randomInt(100, 160);
    }
    return;
  }
  hazard.x += hazard.vx;
  hazard.flyTravelled += Math.abs(hazard.vx);
  if (!hazard.returning && hazard.flyTravelled >= hazard.flyDistance) {
    hazard.returning = true;
    hazard.vx *= -1;
  }
  if (hazard.returning && hazard.flyTravelled >= hazard.flyDistance * 2) {
    hazard.x = hazard.flyOrigin;
    hazard.mode = "landing";
    hazard.landingTick = 0;
    hazard.returning = false;
    return;
  }
  const flightProgress = Math.min(1, hazard.flyTravelled / (hazard.flyDistance * 2));
  hazard.y = hazard.platform.y - hazard.h - Math.sin(flightProgress * Math.PI) * 40;
}

function generateLevel() {
  game.boss = null;
  game.chest = null;
  bossDialog.hidden = true;
  bossWarning.hidden = true;
  game.runes = 0;
  game.camera = 0;
  game.cameraY = 0;
  game.worldHeight = HEIGHT;
  game.rift = null;
  if (game.world === 2 && game.level !== 6) {
    generateClimbingLevel();
    return;
  }
  if (game.world === 3) {
    generateWorldThreeLevel();
    return;
  }
  if (game.level === 6) {
    generateBossLevel();
    return;
  }
  const choiceIndices = shuffle(Array.from({ length: 10 }, (_, index) => index + 1));
  const hazardTypes = ["enemy", "bat", ...Array.from({ length: 4 }, () =>
    ["enemy", "slime", "ball", "bat"][randomInt(0, 3)])];
  const platformHazards = new Map(choiceIndices.slice(4).map((index, i) => [index, hazardTypes[i]]));
  // Two adjacent edge slimes can make the jump between them impossible.
  for (let i = 2; i <= 10; i++) {
    if (platformHazards.get(i) === "slime" && platformHazards.get(i - 1) === "slime") {
      platformHazards.set(i, "bat");
    }
  }
  const platforms = [{ x: 0, y: 292, w: 290, h: 28 }];
  for (let i = 1; i <= 10; i++) {
    const previous = platforms[platforms.length - 1];
    const y = Math.max(205, Math.min(292, previous.y + (Math.random() < 0.5 ? -1 : 1) * randomInt(12, 45)));
    const type = platformHazards.get(i);
    const minTiles = type === "enemy" || type === "ball" ? 4 : type === "slime" ? 3 : 2;
    const nearSlime = type === "slime" || platformHazards.get(i - 1) === "slime";
    platforms.push({
      x: previous.x + previous.w + randomInt(nearSlime ? 40 : 30, nearSlime ? 60 : 100),
      y,
      w: randomInt(minTiles, 7) * PLATFORM_TILE_SIZE,
      h: 28
    });
  }
  const choices = choiceIndices.map(index => platforms[index]);
  const runePlatforms = choices.slice(0, 3);
  game.platforms = platforms;
  game.items = runePlatforms.map(p => ({ x: p.x + p.w / 2 - 10, y: p.y - 48, w: 20, h: 20, collected: false }));
  game.hazards = choices.slice(4).map((p, index) => {
    const type = platformHazards.get(choiceIndices[index + 4]);
    return makeHazard(p, type);
  });
  game.worldWidth = platforms[platforms.length - 1].x + platforms[platforms.length - 1].w;
  game.player = { x: 30 + (PLAYER_SIZE - PLAYER_HITBOX_WIDTH) / 2, y: 292 - PLAYER_SIZE, w: PLAYER_HITBOX_WIDTH, h: PLAYER_SIZE, vy: 0, grounded: true, facing: 1, animation: "idle", animationTick: 0 };
  updateHud();
}

function generateClimbingLevel() {
  game.worldWidth = WIDTH;
  game.worldHeight = 1200;
  const platforms = [{ x: 16, y: game.worldHeight - 68, w: 160, h: 16 }];
  for (let i = 1; i <= 11; i++) {
    const previous = platforms[i - 1];
    const width = randomInt(3, 5) * PLATFORM_TILE_SIZE;
    const gap = randomInt(48, 56);
    const leftX = previous.x - gap - width;
    const rightX = previous.x + previous.w + gap;
    const choices = [];
    if (leftX >= 16) choices.push(leftX);
    if (rightX + width <= WIDTH - 16) choices.push(rightX);
    if (!choices.length) throw new Error("No reachable position is available for a climbing platform.");
    platforms.push({
      x: choices[randomInt(0, choices.length - 1)],
      y: previous.y - randomInt(72, 80),
      w: width,
      h: 16
    });
  }
  if (Math.random() < 0.5) {
    for (const platform of platforms) platform.x = WIDTH - platform.x - platform.w;
  }
  game.platforms = platforms;
  game.items = [3, 7, 10].map(index => {
    const p = platforms[index];
    return { x: p.x + p.w / 2 - 10, y: p.y - 48, w: 20, h: 20, collected: false };
  });
  game.hazards = [2, 5, 8, 11].map(index => {
    const type = ["enemy", "ball", "bat"][randomInt(0, 2)];
    return makeHazard(platforms[index], type);
  });
  game.player = { x: platforms[0].x + 14 + (PLAYER_SIZE - PLAYER_HITBOX_WIDTH) / 2, y: platforms[0].y - PLAYER_SIZE, w: PLAYER_HITBOX_WIDTH, h: PLAYER_SIZE, vy: 0, grounded: true, facing: 1, animation: "idle", animationTick: 0 };
  game.cameraY = game.worldHeight - HEIGHT;
  updateHud();
}

function generateBossLevel() {
  const floating = [];
  const heights = shuffle([216, 232, 248, 264]);
  let x = randomInt(0, 4);
  for (let i = 0; i < 4; i++) {
    const width = randomInt(64, 68);
    const y = heights[i] + randomInt(-5, 5);
    floating.push({ x, y, w: width, h: 16 });
    x += width + randomInt(45, 55);
  }
  const ground = floating.slice(0, -1).map((platform, index) => {
    const gap = floating[index + 1].x - (platform.x + platform.w);
    const width = 32;
    return {
      x: platform.x + platform.w + Math.floor((gap - width) / 2),
      y: 330,
      w: width,
      h: 60
    };
  });
  const bossPlatform = { x: WIDTH - 148, y: 330, w: 148, h: 60 };
  game.platforms = [...ground, bossPlatform, ...floating];
  game.items = [];
  game.hazards = [];
  game.rift = null;
  game.worldWidth = WIDTH;
  game.player = { x: floating[0].x + (floating[0].w - PLAYER_HITBOX_WIDTH) / 2, y: floating[0].y - PLAYER_SIZE, w: PLAYER_HITBOX_WIDTH, h: PLAYER_SIZE, vy: 0, grounded: true, facing: 1, animation: "idle", animationTick: 0 };
  game.boss = { remaining: BOSS_DURATION, shotTimer: 120, shotAnimation: 0, wallFlash: 0, rockets: [], dialogueShown: false, laser: null, wallVolley: null, phase: "alive", deathTick: 0, platform: bossPlatform, portals: [], portalVolleyCount: 0 };
  updateHud();
}

function generateWorldThreeLevel() {
  if (game.level >= 2) {
    generateWorldThreeTwoLevel();
    return;
  }
  const hazards = worldThreeHazards();
  const ratPlatforms = new Set([...hazards]
    .filter(([, type]) => type === "rat3")
    .map(([index]) => index));
  const platforms = [];
  const elevationSteps = [-56, -40, -24, 24, 40, 56];
  for (let index = 0; index < 12; index++) {
    const previous = platforms[index - 1];
    const heightChoices = previous ?
      elevationSteps.map(step => previous.y + step).filter(y => y >= 160 && y <= 292) :
      [292];
    const y = heightChoices[randomInt(0, heightChoices.length - 1)];
    const minWidthTiles = index === 0 || ratPlatforms.has(index) ? 5 : 3;
    const width = randomInt(minWidthTiles, 6) * PLATFORM_TILE_SIZE;
    platforms.push({
      x: previous ? previous.x + previous.w + randomInt(2, 3) * PLATFORM_TILE_SIZE : 0,
      y,
      w: width,
      h: 32
    });
  }
  game.worldWidth = platforms[platforms.length - 1].x + platforms[platforms.length - 1].w;
  game.worldHeight = HEIGHT;
  game.platforms = platforms;
  game.items = [1, 5, 8].map(index => {
    const platform = platforms[index];
    return { x: platform.x + platform.w / 2 - 10, y: platform.y - 48, w: 20, h: 20, collected: false };
  });
  game.hazards = [...hazards].map(([index, type]) => makeHazard(platforms[index], type));
  game.boss = null;
  game.chest = null;
  game.rift = null;
  game.camera = 0;
  game.cameraY = 0;
  const start = platforms[0];
  game.player = {
    x: start.x + 30,
    y: start.y - PLAYER_SIZE,
    w: PLAYER_HITBOX_WIDTH,
    h: PLAYER_SIZE,
    vy: 0,
    grounded: true,
    facing: 1,
    animation: "idle",
    animationTick: 0
  };
  updateHud();
}

function generateWorldThreeTwoLevel() {
  const profiles = {
    3: { minMoving: 1, maxMoving: 2, ups: 3, downs: 4, initialUps: 4, axis: "x", speedMin: 5, speedMax: 8 },
    4: { minMoving: 3, maxMoving: 4, ups: 7, downs: 2, axis: "y", speedMin: 5, speedMax: 8 },
    5: { minMoving: 3, maxMoving: 4, ups: 6, downs: 3, axis: null, speedMin: 7, speedMax: 10 }
  };
  const profile = profiles[game.level] || { minMoving: 2, maxMoving: 4, ups: 6, downs: 3, axis: null, speedMin: 5, speedMax: 9 };
  const movingPlatformIndices = new Set(shuffle([1, 3, 5, 8]).slice(0, randomInt(profile.minMoving, profile.maxMoving)));
  const mixedAxes = game.level === 5 ? shuffle(["x", "y"]) : [];
  const elevationSteps = shuffle([
    ...Array(profile.ups).fill(-1),
    ...Array(profile.downs).fill(1)
  ]);
  elevationSteps.unshift(...Array(profile.initialUps || 2).fill(-1));
  const platforms = [];
  const hazards = worldThreeHazards();
  const ratPlatforms = new Set([...hazards]
    .filter(([, type]) => type === "rat3")
    .map(([index]) => index));
  for (let index = 0; index < 12; index++) {
    const previous = platforms[index - 1];
    const width = randomInt(index === 0 || ratPlatforms.has(index) ? 5 : 3, 6) * PLATFORM_TILE_SIZE;
    const gapTiles = previous && movingPlatformIndices.has(index - 1) ?
      8 : randomInt(2, 3);
    platforms.push({
      x: previous ? previous.x + previous.w + gapTiles * PLATFORM_TILE_SIZE : 0,
      y: previous ? previous.y +
        (elevationSteps[index - 1] < 0 ? -randomInt(48, 64) : randomInt(32, 40)) : 840,
      w: width,
      h: 32
    });
  }

  const movingPlatforms = [...movingPlatformIndices].map((index, movingIndex) => {
    const left = platforms[index];
    const right = platforms[index + 1];
    const gap = right.x - (left.x + left.w);
    const width = randomInt(2, 3) * PLATFORM_TILE_SIZE;
    const axis = profile.axis || mixedAxes[movingIndex] || (Math.random() < 0.5 ? "x" : "y");
    const range = randomInt(24, 40);
    const x = left.x + left.w + Math.floor((gap - width) / 2);
    const y = Math.round((left.y + right.y) / 2);
    const position = axis === "x" ? x : y;
    return {
      x,
      y,
      w: width,
      h: 32,
      moving: true,
      axis,
      direction: Math.random() < 0.5 ? -1 : 1,
      speed: randomInt(profile.speedMin, profile.speedMax) / 10,
      min: position - range,
      max: position + range
    };
  });
  game.worldWidth = platforms[platforms.length - 1].x + platforms[platforms.length - 1].w;
  game.worldHeight = 900;
  game.platforms = [...platforms, ...movingPlatforms];
  game.items = [1, 5, 8].map(index => {
    const platform = platforms[index];
    return { x: platform.x + platform.w / 2 - 10, y: platform.y - 48, w: 20, h: 20, collected: false };
  });
  game.hazards = [...hazards].map(([index, type]) => makeHazard(platforms[index], type));
  game.boss = null;
  game.chest = null;
  game.rift = null;
  game.camera = 0;
  game.cameraY = 0;
  const start = platforms[0];
  game.player = {
    x: start.x + 30,
    y: start.y - PLAYER_SIZE,
    w: PLAYER_HITBOX_WIDTH,
    h: PLAYER_SIZE,
    vy: 0,
    grounded: true,
    supportPlatform: start,
    facing: 1,
    animation: "idle",
    animationTick: 0
  };
  game.cameraY = Math.max(0, Math.min(game.worldHeight - HEIGHT, game.player.y - HEIGHT * 0.55));
  updateHud();
}

function levelName() {
  return `${game.world}-${game.level}`;
}

function updateHud() {
  document.getElementById("objective-label").textContent = game.boss ? "TIME LEFT" : "RUNES";
  if (game.boss) {
    const seconds = Math.ceil(game.boss.remaining / 60);
    runesLabel.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  } else {
    runesLabel.textContent = `${game.runes} / 3`;
  }
  scoreLabel.textContent = String(game.score).padStart(4, "0");
  levelLabel.textContent = levelName();
  document.getElementById("game-tip").textContent = game.world === 3 && game.level >= 2 ? "✳  RIDE MOVING PLATFORMS. EVADE THE HIVE CREATURES." :
    game.world === 3 ? "✳  COLLECT RUNES. EVADE THE HIVE CREATURES. FIND THE RIFT." : game.chest ?
    "✳  THE BRINGER HAS FALLEN. FIND THE CHEST." :
    game.boss ?
      game.boss.phase === "alive" ? (game.world === 2 ? "✳  DODGE THE SMOKE AND PORTAL STRIKES." : "✳  DODGE ROCKETS AND COLLECT POTIONS TO SURVIVE LASERS.") : (game.world === 2 ? "✳  THE BOSS IS DEFEATED." : "✳  THE BOSS IS DEFEATED. FIND THE RIFT.") :
      game.world === 2 ? "✳  CLIMB UP, COLLECT RUNES AND FIND THE RIFT." : "✳  COLLECT RUNES. FIND THE RIFT. KEEP EXPLORING.";
  updateRiftStatus();
}

function updateRiftStatus() {
  let status = "RIFT CLOSED";
  if (game.rift) {
    const opening = game.rift.tick < RIFT_OPEN_FRAMES * RIFT_FRAME_TICKS;
    const horizontal = game.rift.x + game.rift.w / 2 - (game.player.x + game.player.w / 2);
    let direction = horizontal < 0 ? "←" : "→";
    if (game.world === 2 || (game.world === 3 && game.worldHeight > HEIGHT)) {
      const vertical = game.rift.y + game.rift.h - (game.player.y + game.player.h);
      const arrows = [];
      if (Math.abs(vertical) > 24) arrows.push(vertical < 0 ? "↑" : "↓");
      if (Math.abs(horizontal) > 24) arrows.push(direction);
      if (arrows.length) direction = arrows.join(" ");
    }
    status = `RIFT ${opening ? "OPENING" : "OPEN"} ${direction}`;
  } else if (game.chest) {
    status = game.chest.phase === "closed" ? "CHEST ON THE BOSS PLATFORM" :
      game.chest.phase === "opening" ? "THE CHEST OPENS" :
        game.chest.phase === "portal" ? "A PORTAL OPENS" :
          game.chest.phase === "sucking" ? "THE PORTAL PULLS YOU IN" :
            game.chest.phase === "exploding" ? "THE PORTAL EXPLODES" : "PORTAL COLLAPSED";
  } else if (game.boss) {
    status = game.boss.phase === "alive" ? "BOSS LEVEL — SURVIVE FOR 60 SECONDS" : "BOSS DEFEATED";
  }
  if (riftLabel.textContent !== status) riftLabel.textContent = status;
}

function openRift(player) {
  const center = player.x + player.w / 2;
  const fixedPlatforms = game.platforms.filter(platform => !platform.moving);
  const distance = platform => Math.max(platform.x - center, 0, center - (platform.x + platform.w)) +
    (game.world === 2 ? Math.abs(platform.y - (player.y + player.h)) : 0);
  const currentIndex = fixedPlatforms.reduce((best, platform, index) =>
    distance(platform) < distance(fixedPlatforms[best]) ? index : best, 0);
  const candidates = fixedPlatforms.filter((platform, index) =>
    index !== currentIndex && Math.abs(index - currentIndex) <= 2 &&
    !game.hazards.some(hazard => hazard.platform === platform && (hazard.vx === 0 || hazard.type === "slime")));
  if (!candidates.length) throw new Error("No suitable platform for the rift.");
  const higher = game.world === 2 ? candidates.filter(platform => platform.y < game.platforms[currentIndex].y) : [];
  const available = higher.length ? higher : candidates;
  const camera = Math.max(0, Math.min(game.worldWidth - WIDTH, player.x - WIDTH * 0.35));
  const visible = available.filter(platform => {
    const center = platform.x + platform.w / 2;
    return center - 48 >= camera && center + 48 <= camera + WIDTH &&
      (game.world !== 2 || (platform.y - 84 >= game.cameraY && platform.y <= game.cameraY + HEIGHT));
  });
  const choices = visible.length ? visible : available;
  const platform = choices[randomInt(0, choices.length - 1)];
  game.rift = { x: platform.x + platform.w / 2 - 18, y: platform.y - 64, w: 36, h: 64, tick: 0, scale: 1 };
}

function clearControls() {
  heldKeys.clear();
  controls.left = false;
  controls.right = false;
  controls.jump = false;
  document.querySelectorAll("[data-control]").forEach(button => button.classList.remove("pressed"));
}

function startRun(level = 1, world = 1) {
  if (!assetsReady) return;
  playSound("click");
  resumeState = null;
  clearControls();
  game.score = 0;
  game.world = world;
  game.level = level;
  generateLevel();
  game.state = "playing";
  overlay.hidden = true;
  mainMenu.hidden = false;
  levelSelect.hidden = true;
  creditsPanel.hidden = true;
  levelSelectButton.setAttribute("aria-expanded", "false");
  creditsButton.setAttribute("aria-expanded", "false");
  setMusic(game.boss ? "boss" : "level");
}

function endRun() {
  playSound("defeat");
  game.state = "over";
  setMusic("menu");
  clearControls();
  bossWarning.hidden = true;
  document.getElementById("overlay-kicker").textContent = "THE ADVENTURE ISN'T OVER";
  document.getElementById("overlay-title").innerHTML = "TRY AGAIN<span>.</span>";
  document.getElementById("overlay-text").textContent = `You reached level ${levelName()} and earned ${game.score} points. A new adventure awaits!`;
  startButton.innerHTML = 'PLAY AGAIN <span aria-hidden="true">↗</span>';
  overlay.hidden = false;
  startButton.focus();
}

function openPauseMenu() {
  if (!overlay.hidden || !["playing", "dialogue", "finale"].includes(game.state)) return;
  playSound("click");
  resumeState = game.state;
  game.state = "paused";
  clearControls();
  bossDialog.hidden = true;
  document.getElementById("overlay-kicker").textContent = "PAUSED";
  document.getElementById("overlay-title").innerHTML = "A NINJA’S FALL<span>.</span>";
  document.getElementById("overlay-text").textContent = "Adjust the volume or resume your adventure.";
  startButton.innerHTML = 'RESUME <span aria-hidden="true">↗</span>';
  mainMenu.hidden = false;
  levelSelect.hidden = true;
  creditsPanel.hidden = true;
  levelSelectButton.setAttribute("aria-expanded", "false");
  creditsButton.setAttribute("aria-expanded", "false");
  overlay.hidden = false;
  startButton.focus();
}

function resumeGame() {
  if (game.state !== "paused") return;
  game.state = resumeState || "playing";
  resumeState = null;
  levelSelect.hidden = true;
  mainMenu.hidden = false;
  levelSelectButton.setAttribute("aria-expanded", "false");
  overlay.hidden = true;
  if (game.state === "dialogue") {
    bossDialog.hidden = false;
    dialogContinue.focus({ preventScroll: true });
  } else {
    menuButton.focus();
  }
}

function completeBossLevel() {
  playSound("exit");
  game.world = 2;
  game.level = 1;
  clearControls();
  generateLevel();
  setMusic("level");
}

function loadLevelThree() {
  game.world = 3;
  game.level = 1;
  resumeState = null;
  clearControls();
  generateLevel();
  game.state = "playing";
  overlay.hidden = true;
  mainMenu.hidden = false;
  levelSelect.hidden = true;
  levelSelectButton.setAttribute("aria-expanded", "false");
  setMusic("level");
}

function spawnVictoryChest() {
  const platform = game.boss.platform;
  game.chest = {
    x: platform.x + platform.w / 2 - 28,
    y: platform.y - 40,
    w: 56,
    h: 40,
    phase: "closed",
    timer: 0
  };
  updateHud();
}

function beginVictoryFinale() {
  if (!game.chest || game.chest.phase !== "closed") {
    throw new Error("The victory chest is not ready to open.");
  }
  game.chest.phase = "opening";
  game.chest.timer = 0;
  clearControls();
  playSound("exit");
  riftLabel.textContent = "THE CHEST OPENS";
  document.getElementById("game-tip").textContent = "✳  THE CHEST IS OPENING. KEEP MOVING!";
}

function updateVictoryFinale() {
  if (!game.chest) throw new Error("The victory finale has no chest.");
  const chest = game.chest;
  chest.timer++;
  if (chest.phase === "opening" && chest.timer >= CHEST_OPEN_TICKS) {
    chest.phase = "portal";
    chest.timer = 0;
    playSound("unlock");
    riftLabel.textContent = "A PORTAL OPENS";
    document.getElementById("game-tip").textContent = "✳  THE PORTAL IS PULLING YOU IN!";
  } else if (chest.phase === "portal" && chest.timer >= PORTAL_OPEN_TICKS) {
    chest.phase = "sucking";
    chest.timer = 0;
    chest.playerStart = {
      x: game.player.x + game.player.w / 2,
      y: game.player.y + 10
    };
    game.state = "finale";
    clearControls();
    playSound("warning");
    riftLabel.textContent = "THE PORTAL PULLS YOU IN";
    document.getElementById("game-tip").textContent = "✳  YOU CAN'T ESCAPE THE PORTAL!";
  } else if (chest.phase === "sucking") {
    const progress = Math.min(1, chest.timer / PORTAL_SUCTION_TICKS);
    const eased = progress * progress;
    const portalX = chest.x + chest.w / 2;
    const portalY = chest.y - 36;
    game.player.x = chest.playerStart.x +
      (portalX - chest.playerStart.x) * eased - game.player.w / 2;
    game.player.y = chest.playerStart.y +
      (portalY - chest.playerStart.y) * eased - 10;
    if (chest.timer >= PORTAL_SUCTION_TICKS) {
      chest.phase = "exploding";
      chest.timer = 0;
      chest.playerHidden = true;
      playSound("blast");
      riftLabel.textContent = "THE PORTAL EXPLODES";
      document.getElementById("game-tip").textContent = "✳  THE PORTAL COLLAPSES.";
    }
  } else if (chest.phase === "exploding" && chest.timer >= PORTAL_EXPLOSION_TICKS) {
    chest.phase = "waiting";
    chest.timer = 0;
    setMusic("menu");
    riftLabel.textContent = "PORTAL COLLAPSED";
  } else if (chest.phase === "waiting" && chest.timer >= LEVEL_TRANSITION_TICKS) {
    loadLevelThree();
  }
}

function updatePortalPull(player, chest) {
  const progress = Math.min(1, chest.timer / PORTAL_OPEN_TICKS);
  const strength = 0.004 + progress * 0.12;
  const portalX = chest.x + chest.w / 2;
  const portalY = chest.y - 36;
  const pullX = (portalX - (player.x + player.w / 2)) * strength;
  const pullY = (portalY - (player.y + 10)) * strength;
  player.x += pullX;
  player.y += pullY;
  if (pullY < 0) {
    player.vy = Math.min(player.vy, pullY);
    player.grounded = false;
  }
}

function jump() {
  if (game.state === "playing" && game.player.grounded) {
    playSound("jump");
    game.player.vy = JUMP;
    game.player.grounded = false;
    game.player.supportPlatform = null;
  }
}

function showBossDialogue() {
  playSound("dialogue");
  game.boss.dialogueShown = true;
  game.state = "dialogue";
  clearControls();
  bossDialog.hidden = false;
  dialogContinue.focus({ preventScroll: true });
}

function makeLaserPotion() {
  const platforms = game.platforms.filter(platform =>
    platform.h === 16 && platform.x + platform.w <= BOSS_FRONT_X);
  const platform = platforms[randomInt(0, platforms.length - 1)];
  return { x: platform.x + (platform.w - 20) / 2, y: platform.y - 26, w: 20, h: 26 };
}

function updateBossWarning(boss, elapsed) {
  let message = "";
  if (boss.laser) {
    if (boss.laser.timer < LASER_WARNING) {
      const seconds = Math.ceil((LASER_WARNING - boss.laser.timer) / 60);
      message = boss.laser.protected ?
        `SHIELD READY! LASER IN · ${seconds}` :
        `EYES CHARGING! COLLECT THE SHIELD POTION · ${seconds}`;
    } else {
      message = boss.laser.protected ? "LASER! SHIELD ACTIVE" : "LASER! COLLECT THE SHIELD POTION";
    }
  } else if (elapsed < BOSS_DURATION - 60 && elapsed % 600 >= 540 &&
    !LASER_STARTS.some(start => elapsed + (600 - elapsed % 600) >= start &&
      elapsed + (600 - elapsed % 600) < start + LASER_WARNING + LASER_DURATION)) {
    message = "ROCKET VOLLEY INCOMING — FIND THE GAP!";
  }
  if (message && bossWarning.hidden && !boss.laser) playSound("warning");
  if (bossWarning.textContent !== message) bossWarning.textContent = message;
  bossWarning.hidden = !message;
}

function launchRocketWall(boss) {
  const gapCandidates = new Set();
  for (const platform of game.platforms.filter(platform =>
    platform.x + platform.w <= BOSS_FRONT_X)) {
    const centerLane = Math.floor((platform.y - PLAYER_SIZE / 2) / ROCKET_WALL_LANE_HEIGHT);
    const preferredGap = centerLane - Math.floor(ROCKET_WALL_GAP_LANES / 2);
    for (let offset = -1; offset <= 1; offset++) {
      const gapLane = preferredGap + offset;
      if (gapLane >= 0 && gapLane + ROCKET_WALL_GAP_LANES <= ROCKET_WALL_LANE_COUNT) {
        gapCandidates.add(gapLane);
      }
    }
  }
  const availableGaps = [...gapCandidates].filter(gapLane =>
    !boss.wallVolley.gapLanes.includes(gapLane));
  if (!availableGaps.length) throw new Error("No distinct rocket-wall gap is available.");
  const gapLane = availableGaps[randomInt(0, availableGaps.length - 1)];
  boss.wallVolley.gapLanes.push(gapLane);
  const speed = ROCKET_WALL_SPEED * difficulty();
  for (let lane = 0; lane < ROCKET_WALL_LANE_COUNT; lane++) {
    if (lane >= gapLane && lane < gapLane + ROCKET_WALL_GAP_LANES) continue;
    boss.rockets.push({
      type: "wall",
      x: BOSS_FRONT_X,
      y: lane * ROCKET_WALL_LANE_HEIGHT,
      w: 16,
      h: 12,
      vx: -speed,
      vy: 0
    });
  }
  boss.shotAnimation = 0;
  boss.wallFlash = ROCKET_WALL_INTERVAL_TICKS;
  playSound("blast");
}

function updateBoss() {
  const boss = game.boss;
  if (!boss.dialogueShown || game.state !== "playing") return;
  if (boss.phase === "defeated") return;
  if (boss.phase === "dying") {
    boss.deathTick++;
    const deathDuration = game.world === 2 ? BRINGER_DEATH_FRAMES * BOSS_DEATH_FRAME_TICKS : BOSS_DEATH_FRAMES * BOSS_DEATH_FRAME_TICKS;
    if (boss.deathTick >= deathDuration + BOSS_FADE_TICKS) {
      boss.phase = "defeated";
      if (game.world === 2) {
        spawnVictoryChest();
        return;
      }
      const platform = boss.platform;
      game.rift = { x: platform.x + platform.w / 2 - 27, y: platform.y - 96, w: 54, h: 96, tick: 0, scale: 1.5 };
      playSound("unlock");
      setMusic("level");
      updateHud();
    }
    return;
  }
  if (boss.shotAnimation > 0) boss.shotAnimation--;
  if (boss.wallFlash > 0) boss.wallFlash--;
  boss.remaining--;
  const elapsed = BOSS_DURATION - boss.remaining;
  if (boss.remaining % 60 === 0) updateHud();
  if (boss.remaining <= 0) {
    boss.phase = "dying";
    if (game.world === 2) playSound("defeat");
    boss.rockets = [];
    boss.laser = null;
    boss.wallVolley = null;
    boss.portals = [];
    bossWarning.hidden = true;
    updateHud();
    return;
  }
  if (game.world === 2) {
    updateBringer(boss, elapsed);
    return;
  }
  if (LASER_STARTS.includes(elapsed)) {
    setMusic("laser");
    playSound("warning");
    boss.laser = { potion: makeLaserPotion(), protected: false, timer: 0 };
    boss.shotAnimation = 0;
    boss.wallFlash = 0;
    boss.rockets = boss.rockets.filter(rocket => rocket.type === "orb");
  }
  if (!boss.laser && elapsed % 600 === 0) {
    boss.wallVolley = { remaining: ROCKET_WALL_COUNT, timer: 0, gapLanes: [] };
  }
  let wallFired = false;
  if (boss.wallVolley) {
    if (boss.wallVolley.timer > 0) boss.wallVolley.timer--;
    if (boss.wallVolley.timer === 0) {
      launchRocketWall(boss);
      wallFired = true;
      boss.wallVolley.remaining--;
      if (boss.wallVolley.remaining > 0) {
        boss.wallVolley.timer = ROCKET_WALL_INTERVAL_TICKS;
      } else {
        boss.wallVolley = null;
        boss.shotTimer = Math.max(boss.shotTimer, ROCKET_WALL_CANNON_PAUSE);
      }
    }
  }
  if (!boss.laser && !boss.wallVolley && !boss.wallFlash && !wallFired &&
    boss.shotTimer === 54) {
    boss.shotAnimation = 54;
  }
  if (!boss.laser && !boss.wallVolley && !boss.wallFlash && !wallFired) {
    boss.shotTimer--;
    if (boss.shotTimer <= 0) {
      playSound("shot");
      const x = BOSS_FRONT_X;
      const y = BOSS_IMAGE_Y + 29 * BOSS_SCALE;
      const dx = game.player.x + game.player.w / 2 - x;
      const dy = game.player.y + game.player.h / 2 - y;
      const distance = Math.hypot(dx, dy);
      const speed = 2.8 * difficulty();
      boss.rockets.push({ type: "orb", x, y, w: 32, h: 20, vx: dx / distance * speed, vy: dy / distance * speed });
      boss.shotTimer = Math.max(90, Math.round(180 / difficulty()));
    }
  }
  if (boss.laser && !boss.laser.protected && overlaps(game.player, boss.laser.potion)) {
    boss.laser.protected = true;
    playSound("unlock");
  }
  const remainingRockets = [];
  for (const rocket of boss.rockets) {
    rocket.x += rocket.vx;
    rocket.y += rocket.vy;
    const hitbox = rocket.type === "orb" ? orbHitbox(rocket) : rocket;
    if (overlaps(game.player, hitbox) && !(boss.laser && boss.laser.protected)) {
      endRun();
      return;
    }
    if (rocket.x > -30 && rocket.x < WIDTH + 30 && rocket.y > -30 && rocket.y < HEIGHT + 30) remainingRockets.push(rocket);
  }
  boss.rockets = remainingRockets;
  if (boss.laser) {
    boss.laser.timer++;
    if (boss.laser.timer === LASER_WARNING) playSound("blast");
    if (boss.laser.timer >= LASER_WARNING + LASER_DURATION) {
      boss.laser = null;
    } else if (boss.laser.timer >= LASER_WARNING && !boss.laser.protected) {
      endRun();
      return;
    }
  }
  updateBossWarning(boss, elapsed);
}

function createBringerPortals(boss, count) {
  const player = game.player;
  const portals = [{
    x: Math.max(24, Math.min(WIDTH - 24, player.x + player.w / 2)),
    y: Math.max(BRINGER_PORTAL_MIN_Y, player.y - BRINGER_PORTAL_PLAYER_OFFSET),
    timer: 0,
    targetsPlayer: true
  }];
  const playerCenter = player.x + player.w / 2;
  const playerPlatform = game.platforms
    .filter(platform => playerCenter >= platform.x && playerCenter <= platform.x + platform.w &&
      platform.y >= player.y + player.h)
    .sort((a, b) => a.y - b.y)[0];
  const platforms = game.platforms.filter(platform =>
    platform !== playerPlatform && platform !== boss.platform &&
    (playerCenter < platform.x || playerCenter > platform.x + platform.w));
  const usedPlatforms = new Set();
  while (portals.length < count) {
    const availablePlatforms = platforms.filter(platform => !usedPlatforms.has(platform));
    if (!availablePlatforms.length) throw new Error("No other platform is available for a Bringer portal.");
    const platform = availablePlatforms[randomInt(0, availablePlatforms.length - 1)];
    usedPlatforms.add(platform);
    portals.push({
      x: randomInt(platform.x + 16, platform.x + platform.w - 16),
      y: Math.max(BRINGER_PORTAL_MIN_Y, platform.y - BRINGER_PORTAL_PLATFORM_OFFSET),
      timer: 0,
      targetsPlayer: false
    });
  }
  return portals;
}

function bringerPortalFrame(portal) {
  if (portal.timer < BRINGER_PORTAL_WARNING) {
    return Math.floor(portal.timer / BRINGER_SPELL_FRAME_TICKS) % BRINGER_SPELL_WARNING_FRAMES;
  }
  return BRINGER_SPELL_WARNING_FRAMES +
    Math.floor((portal.timer - BRINGER_PORTAL_WARNING) / BRINGER_SPELL_FRAME_TICKS);
}

function bringerPortalSmoke(portal) {
  const y = portal.y - BRINGER_SPELL_ANCHOR_Y + BRINGER_SPELL_SMOKE_Y * BRINGER_SPELL_RENDER_SCALE;
  const platform = game.platforms
    .filter(candidate => portal.x >= candidate.x && portal.x <= candidate.x + candidate.w && candidate.y > y)
    .sort((a, b) => a.y - b.y)[0];
  return {
    x: portal.x - BRINGER_SPELL_ANCHOR_X,
    y,
    w: 140 * BRINGER_SPELL_RENDER_SCALE,
    h: (platform ? platform.y : HEIGHT) - y
  };
}

function overlapsBringerPortalSmoke(player, portal, frame) {
  if (frame < BRINGER_SPELL_WARNING_FRAMES || frame >= BRINGER_SPELL_FRAME_COUNT) return false;
  const smoke = bringerPortalSmoke(portal);
  if (!overlaps(player, smoke)) return false;
  // Use the same sprite pixels and scaling as the visible smoke.
  if (!bringerSmokePixels.has(frame)) {
    const mask = document.createElement("canvas");
    mask.width = 140;
    mask.height = BRINGER_SPELL_SMOKE_HEIGHT;
    const maskContext = mask.getContext("2d", { willReadFrequently: true });
    maskContext.drawImage(assets[`bringerSpell${frame + 1}`],
      0, BRINGER_SPELL_SMOKE_Y, 140, BRINGER_SPELL_SMOKE_HEIGHT, 0, 0, 140, BRINGER_SPELL_SMOKE_HEIGHT);
    bringerSmokePixels.set(frame, maskContext.getImageData(0, 0, mask.width, mask.height).data);
  }
  const pixels = bringerSmokePixels.get(frame);
  const minX = Math.max(0, Math.floor((player.x - smoke.x) / BRINGER_SPELL_RENDER_SCALE));
  const maxX = Math.min(140, Math.ceil((player.x + player.w - smoke.x) / BRINGER_SPELL_RENDER_SCALE));
  const minY = Math.max(0, Math.floor((player.y - smoke.y) / smoke.h * BRINGER_SPELL_SMOKE_HEIGHT));
  const maxY = Math.min(BRINGER_SPELL_SMOKE_HEIGHT,
    Math.ceil((player.y + player.h - smoke.y) / smoke.h * BRINGER_SPELL_SMOKE_HEIGHT));
  for (let y = minY; y < maxY; y++) {
    for (let x = minX; x < maxX; x++) {
      if (pixels[(y * 140 + x) * 4 + 3] >= 60) return true;
    }
  }
  return false;
}

function updateBringer(boss, elapsed) {
  if (elapsed === 20 * 60) {
    setMusic("laser");
    playSound("warning");
    boss.shotTimer = 30;
    boss.shotAnimation = 0;
  }
  boss.shotTimer--;
  if (boss.shotTimer === 54) {
    boss.shotAnimation = 54;
    if (elapsed >= 20 * 60) {
      boss.portalVolleyCount = Math.min(BRINGER_MAX_PORTALS, boss.portalVolleyCount + 1);
      boss.portals = createBringerPortals(boss, boss.portalVolleyCount);
      playSound("warning");
    }
  }
  if (elapsed < 20 * 60 && boss.shotTimer === 24) {
    const y = Math.max(0, Math.min(HEIGHT - 64, game.player.y + game.player.h - 64));
    boss.rockets.push({ type: "smoke", x: BOSS_FRONT_X - 48, y, w: 48, h: 64, vx: -4.5, vy: 0 });
    playSound("blast");
  }
  if (boss.shotTimer <= 0) {
    boss.shotTimer = elapsed < 20 * 60 ? 180 : 210;
  }
  let portalAttackStarted = false;
  for (const portal of boss.portals) {
    portal.timer++;
    if (portal.timer === BRINGER_PORTAL_WARNING) {
      portalAttackStarted = true;
    }
    if (overlapsBringerPortalSmoke(game.player, portal, bringerPortalFrame(portal))) {
      endRun();
      return;
    }
  }
  if (portalAttackStarted) playSound("blast");
  boss.portals = boss.portals.filter(portal => bringerPortalFrame(portal) < BRINGER_SPELL_FRAME_COUNT);
  const active = [];
  for (const projectile of boss.rockets) {
    projectile.x += projectile.vx;
    projectile.y += projectile.vy;
    if (projectile.type === "smoke" && overlapsSmoke(game.player, projectile)) {
      endRun();
      return;
    }
    if (projectile.x + projectile.w > 0 && projectile.y < HEIGHT) active.push(projectile);
  }
  boss.rockets = active;
}

function updatePlayerAnimation(p, direction) {
  let next;
  if (!p.grounded) {
    next = p.vy < -1 ? "jump" : p.vy <= 1 ? "apex" : "fall";
  } else if (!direction) {
    next = "idle";
  } else if (p.animation === "idle") {
    next = "startRun";
  } else if (p.animation === "startRun" && p.animationTick < animations.startRun.frames * animations.startRun.speed) {
    next = "startRun";
  } else {
    next = "run";
  }
  if (next !== p.animation) {
    p.animation = next;
    p.animationTick = 0;
  } else {
    p.animationTick++;
  }
}

function update() {
  if (game.state === "finale") {
    updateVictoryFinale();
    return;
  }
  if (game.state !== "playing") return;
  if (game.chest && (game.chest.phase === "opening" || game.chest.phase === "portal")) {
    updateVictoryFinale();
    if (game.state !== "playing") return;
  }
  const p = game.player;
  for (const platform of game.platforms) {
    if (!platform.moving) continue;
    const previousPosition = platform[platform.axis];
    platform[platform.axis] += platform.direction * platform.speed;
    if (platform[platform.axis] <= platform.min || platform[platform.axis] >= platform.max) {
      platform[platform.axis] = Math.max(platform.min, Math.min(platform.max, platform[platform.axis]));
      platform.direction *= -1;
    }
    if (p.grounded && p.supportPlatform === platform) {
      const movement = platform[platform.axis] - previousPosition;
      if (platform.axis === "x") p.x += movement;
      else p.y += movement;
    }
  }
  const direction = Number(controls.right) - Number(controls.left);
  if (direction) p.facing = direction;
  const maxX = game.boss && game.boss.phase !== "defeated" ? BOSS_PLAYER_MAX_X : game.worldWidth - p.w;
  const previousX = p.x;
  p.x = Math.max(0, Math.min(maxX, p.x + direction * SPEED));
  for (const platform of game.platforms) {
    if (overlaps(p, platform)) {
      if (direction > 0 && previousX + p.w <= platform.x) p.x = platform.x - p.w;
      if (direction < 0 && previousX >= platform.x + platform.w) p.x = platform.x + platform.w;
    }
  }
  const previousY = p.y;
  if (!controls.jump && p.vy < 0) p.vy += 0.14;
  p.vy += GRAVITY;
  p.y += p.vy;
  p.grounded = false;
  p.supportPlatform = null;
  for (const platform of game.platforms) {
    if (!overlaps(p, platform)) continue;
    const footX = p.x + (p.w - PLAYER_FOOT_WIDTH) / 2;
    if (p.vy >= 0 && previousY + p.h <= platform.y &&
      footX < platform.x + platform.w && footX + PLAYER_FOOT_WIDTH > platform.x) {
      p.y = platform.y - p.h;
      p.vy = 0;
      p.grounded = true;
      p.supportPlatform = platform;
    } else if (p.vy < 0 && previousY >= platform.y + platform.h) {
      p.y = platform.y + platform.h;
      p.vy = 0;
    }
  }
  if (game.chest && game.chest.phase === "portal") updatePortalPull(p, game.chest);
  updatePlayerAnimation(p, direction);
  for (const item of game.items) {
    if (!item.collected && overlaps(p, item)) {
      item.collected = true;
      game.runes++;
      game.score += 10;
      playSound("rune");
      if (game.runes === 3) {
        openRift(p);
        playSound("unlock");
      }
      updateHud();
    }
  }
  const playerHitbox = { x: p.x + 4, y: p.y + 2, w: p.w - 8, h: p.h - 4 };
  for (const hazard of game.hazards) {
    if (hazard.type === "enemy") updateMimic(hazard);
    else if (hazard.type === "larva") updateLarva(hazard);
    else if (hazard.type === "chimera") updateChimera(hazard);
    else movePatrollingHazard(hazard);
    if (overlaps(playerHitbox, hazardCollisionBox(hazard))) {
      endRun();
      return;
    }
  }
  if (p.y > game.worldHeight + 30) {
    endRun();
    return;
  }
  game.camera = Math.max(0, Math.min(game.worldWidth - WIDTH, p.x - WIDTH * 0.35));
  game.cameraY = Math.max(0, Math.min(game.worldHeight - HEIGHT, p.y - HEIGHT * 0.55));
  if (game.boss) {
    if (!game.boss.dialogueShown && p.x + p.w / 2 >= WIDTH / 2) {
      showBossDialogue();
      return;
    }
    updateBoss();
  }
  if (game.chest && game.chest.phase === "closed" && overlaps(p, game.chest)) {
    beginVictoryFinale();
    return;
  }
  if (game.state !== "playing") return;
  if (game.rift) {
    game.rift.tick++;
    updateRiftStatus();
    if (game.rift.tick >= RIFT_OPEN_FRAMES * RIFT_FRAME_TICKS && overlaps(p, game.rift)) {
      if (game.boss) {
        completeBossLevel();
      } else {
        playSound("exit");
        game.level++;
        generateLevel();
        setMusic(game.boss ? "boss" : "level");
      }
    }
  }
}

function drawBackground() {
  if (game.world === 3) {
    if (!assetsReady) {
      ctx.fillStyle = "#183a31";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      return;
    }
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(assets.woodsSky, 0, 0, WIDTH, HEIGHT);
    drawForestLayer(assets.woodsFirst, 0.08);
    drawForestLayer(assets.woodsSecond, 0.13);
    drawForestLayer(assets.woodsThird, 0.19);
    drawForestLayer(assets.woodsFourth, 0.25);
    drawForestLayer(assets.woodsBush, 0.3);
    drawForestLayer(assets.woodsVines, 0.35);
    ctx.restore();
    return;
  }
  const gradient = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, "#211d31");
  gradient.addColorStop(1, "#3a2d49");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const moonX = 440 - game.camera * 0.08;
  const glow = ctx.createRadialGradient(moonX, 120, 25, moonX, 120, 155);
  glow.addColorStop(0, "#b99dcc44");
  glow.addColorStop(1, "#b99dcc00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "#b09bc5";
  ctx.beginPath();
  ctx.arc(moonX, 120, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d5c2e0";
  for (let i = 0; i < 18; i++) {
    const x = ((i * 193 + 42 - game.camera * 0.12) % (WIDTH + 30) + WIDTH + 30) % (WIDTH + 30);
    ctx.globalAlpha = i % 3 === 0 ? 0.5 : 0.22;
    ctx.fillRect(x, 25 + (i * 79) % 205, 2, 2);
  }
  ctx.globalAlpha = 1;
  if (assetsReady) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const [image, speed, opacity, filter] of [
      [assets.background3, 0.15, 0.16, "none"],
      [assets.background2, 0.25, 1, "brightness(45%)"],
      [assets.background4, 0.35, 0.24, "none"],
      [assets.background5, 0.45, 0.3, "none"]
    ]) {
      ctx.globalAlpha = opacity;
      ctx.filter = filter;
      const offset = game.camera * speed;
      const first = Math.floor(offset / WIDTH);
      for (let tile = first; tile <= Math.floor((offset + WIDTH) / WIDTH); tile++) {
        ctx.save();
        ctx.translate(tile * WIDTH - offset, 0);
        if (tile % 2 !== 0) {
          ctx.translate(WIDTH, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

function drawForestLayer(image, speed) {
  const offset = (game.camera * speed) % WIDTH;
  for (let tile = -1; tile <= 1; tile++) {
    const x = tile * WIDTH - offset;
    ctx.save();
    if (tile % 2 !== 0) {
      ctx.translate(x + WIDTH, 0);
      ctx.scale(-1, 1);
    } else {
      ctx.translate(x, 0);
    }
    ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }
}

function drawBoss(boss) {
  if (game.world === 2) {
    let row = 0;
    let frame = Math.floor(performance.now() / 120) % 8;
    if (boss.phase === "dying") {
      row = 2;
      frame = Math.min(BRINGER_DEATH_FRAMES - 1, Math.floor(boss.deathTick / BOSS_DEATH_FRAME_TICKS));
    } else if (boss.shotAnimation > 0) {
      row = boss.remaining <= BOSS_DURATION - 20 * 60 ? 3 : 1;
      frame = Math.min(row === 3 ? 8 : 9, Math.floor((54 - boss.shotAnimation) / BRINGER_FRAME_TICKS));
    }
    ctx.save();
    if (boss.phase === "dying") {
      ctx.globalAlpha = 1 - Math.max(0, boss.deathTick - BRINGER_DEATH_FRAMES * BOSS_DEATH_FRAME_TICKS) / BOSS_FADE_TICKS;
    }
    ctx.drawImage(assets.bringer, frame * 140, row * 93, 140, 93,
      480 - 70 * BRINGER_SCALE, 239 - 46.5 * BRINGER_SCALE,
      140 * BRINGER_SCALE, 93 * BRINGER_SCALE);
    ctx.restore();
    return;
  }
  let row = 0;
  let frame = Math.floor(performance.now() / 160) % 4;
  if (boss.phase === "dying") {
    const deathFrame = Math.min(BOSS_DEATH_FRAMES - 1, Math.floor(boss.deathTick / BOSS_DEATH_FRAME_TICKS));
    row = 7 + Math.floor(deathFrame / 10);
    frame = deathFrame % 10;
  } else if (boss.laser) {
    row = 5;
    frame = Math.min(6, Math.floor(boss.laser.timer / 8));
  } else if (boss.shotAnimation > 0) {
    row = 2;
    frame = Math.min(8, Math.floor((54 - boss.shotAnimation) / 6));
  }
  ctx.save();
  if (boss.phase === "dying") {
    const fadeTick = Math.max(0, boss.deathTick - BOSS_DEATH_FRAMES * BOSS_DEATH_FRAME_TICKS);
    ctx.globalAlpha = 1 - fadeTick / BOSS_FADE_TICKS;
  } else if (boss.wallFlash > 0 && Math.floor(boss.wallFlash / 6) % 2 === 0) {
    ctx.filter = "brightness(2.5)";
  }
  ctx.translate(BOSS_X, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(assets.golem, frame * 100, row * 100, 100, 100,
    -50 * BOSS_SCALE, BOSS_IMAGE_Y, 100 * BOSS_SCALE, 100 * BOSS_SCALE);
  ctx.restore();
}

function drawLaser(laser) {
  const { timer } = laser;
  if (timer >= LASER_WARNING) {
    const frame = 9 + Math.floor((timer - LASER_WARNING) / 5) % 6;
    const target = { x: game.player.x + game.player.w / 2, y: game.player.y + game.player.h / 2 };
    for (const start of LASER_EYES) {
      const dx = target.x - start.x;
      const dy = target.y - start.y;
      ctx.save();
      ctx.translate(start.x, start.y);
      ctx.rotate(Math.atan2(dy, dx));
      ctx.drawImage(assets.laser, 40, frame * 100 + 16, 260, 36, 0, -7, Math.hypot(dx, dy), 14);
      ctx.restore();
    }
  }
  if (!laser.protected) {
    const potion = laser.potion;
    ctx.save();
    ctx.shadowColor = "#8fffea";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#f3d9a3";
    ctx.fillRect(potion.x + 7, potion.y, 6, 5);
    ctx.fillStyle = "#b5fff1";
    ctx.fillRect(potion.x + 5, potion.y + 5, 10, 4);
    ctx.fillRect(potion.x + 2, potion.y + 9, 16, 15);
    ctx.fillStyle = "#42cbb6";
    ctx.fillRect(potion.x + 4, potion.y + 14, 12, 8);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(potion.x + 5, potion.y + 11, 3, 5);
    ctx.restore();
  }
}

function drawPlatform(platform) {
  const tileSize = PLATFORM_TILE_SIZE;
  const ground = platform.h > tileSize;
  const variant = game.boss && !ground ? 0 : Math.floor(platform.x / 32) % 2;
  const tileSheet = game.world === 3 ? assets.greenTiles : assets.tiles;
  ctx.save();
  ctx.beginPath();
  ctx.rect(platform.x, platform.y, platform.w, platform.h);
  ctx.clip();
  function drawColumn(x, column) {
    const sourceColumn = game.world === 3 ? column : column + (ground ? 0 : variant ? 1 : 6);
    const sourceRow = game.world === 3 ? 0 : variant ? (ground ? 4 : 3) : 0;
    ctx.drawImage(tileSheet, sourceColumn * 32, sourceRow * 32, 32, 32, x, platform.y, tileSize, tileSize);
    if (ground) {
      const bodyColumn = game.world === 3 ? column : column + (variant ? 0 : 3);
      const bodyRow = game.world === 3 ? 1 : variant ? 1 : 0;
      ctx.drawImage(tileSheet, bodyColumn * 32, bodyRow * 32, 32, 32, x, platform.y + tileSize, tileSize, tileSize);
    }
  }
  drawColumn(platform.x, 0);
  for (let x = platform.x + tileSize; x < platform.x + platform.w - tileSize; x += tileSize) {
    drawColumn(x, 1);
  }
  drawColumn(platform.x + platform.w - tileSize, 2);
  ctx.restore();
}

function drawVictoryChest(chest) {
  const centerX = chest.x + chest.w / 2;
  const portalY = chest.y - 36;
  const chestFrame = chest.phase === "closed" ? 0 :
    chest.phase === "opening" ? Math.min(CHEST_FRAME_COUNT - 1, Math.floor(chest.timer / CHEST_FRAME_TICKS)) :
      CHEST_FRAME_COUNT - 1;
  const portalVisible = chest.phase === "portal" || chest.phase === "sucking" || chest.phase === "exploding";

  ctx.save();
  if (chest.phase === "opening" || portalVisible) {
    const glow = ctx.createRadialGradient(centerX, portalY, 4, centerX, portalY, 74);
    glow.addColorStop(0, "#e6b9ff88");
    glow.addColorStop(1, "#b46aff00");
    ctx.fillStyle = glow;
    ctx.fillRect(centerX - 76, portalY - 76, 152, 152);
  }

  ctx.drawImage(assets.chest, chestFrame * 64 + 16, 3 * 64, 64, 64,
    centerX - 40, chest.y + chest.h - 80, 80, 80);

  if (portalVisible) {
    const explosionProgress = chest.phase === "exploding" ?
      Math.min(1, chest.timer / PORTAL_EXPLOSION_TICKS) : 0;
    const portalProgress = chest.phase === "portal" ?
      Math.min(1, chest.timer / PORTAL_OPEN_TICKS) : 1;
    const size = chest.phase === "portal" ? 38 + portalProgress * 58 :
      chest.phase === "exploding" ? 80 + explosionProgress * 56 :
        92 + Math.sin(chest.timer * 0.12) * 4;
    const frame = Math.floor(chest.timer / PORTAL_FRAME_TICKS) % PORTAL_FRAME_COUNT;
    ctx.save();
    if (chest.phase === "exploding") ctx.globalAlpha = 1 - explosionProgress;
    ctx.shadowColor = "#d6a1ff";
    ctx.shadowBlur = 14;
    ctx.translate(centerX, portalY);
    if (chest.phase !== "exploding") ctx.rotate(chest.timer * 0.035);
    ctx.drawImage(assets.arcaneRune, frame * 64, 0, 64, 64,
      -size / 2, -size / 2, size, size);
    if (chest.phase === "exploding") {
      ctx.globalAlpha = 1 - explosionProgress;
      ctx.fillStyle = "#fff2c2";
      ctx.beginPath();
      ctx.arc(0, 0, explosionProgress * 32, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const angle = Math.PI * 2 * i / 12;
        const distance = explosionProgress * (30 + (i % 3) * 12);
        ctx.fillStyle = i % 2 ? "#e5aaff" : "#fff0a8";
        ctx.fillRect(Math.cos(angle) * distance - 2,
          Math.sin(angle) * distance - 2, 4, 4);
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function draw() {
  drawBackground();
  if (!assetsReady) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(-Math.round(game.camera), -Math.round(game.cameraY));
  for (const [index, p] of game.platforms.entries()) {
    if (game.world !== 3 && index % 2 === 0) {
      ctx.drawImage(assets.grass, p.x + 16, p.y - 18, 20, 20);
    }
    drawPlatform(p);
  }
  if (game.rift) {
    const rift = game.rift;
    const opening = rift.tick < RIFT_OPEN_FRAMES * RIFT_FRAME_TICKS;
    const frame = opening ? Math.floor(rift.tick / RIFT_FRAME_TICKS) :
      Math.floor((rift.tick - RIFT_OPEN_FRAMES * RIFT_FRAME_TICKS) / RIFT_FRAME_TICKS) % RIFT_IDLE_FRAMES;
    ctx.drawImage(opening ? assets.riftOpen : assets.riftIdle, frame * 64, 0, 64, 64,
      rift.x + rift.w / 2 - 48 * rift.scale, rift.y + rift.h - 84 * rift.scale, 96 * rift.scale, 96 * rift.scale);
  }
  for (const item of game.items) {
    if (item.collected) continue;
    const frame = Math.floor(performance.now() / 100) % 12;
    ctx.drawImage(assets.rune, frame * 32, 0, 32, 32, item.x, item.y, 20, 20);
  }
  for (const h of game.hazards) {
    if (h.type === "rat3" || h.type === "larva" || h.type === "chimera") {
      const sprite = levelThreeSprite(h);
      ctx.save();
      ctx.translate(h.x + h.w / 2, h.y + h.h);
      ctx.scale(h.vx < 0 ? -1 : 1, 1);
      ctx.drawImage(sprite, -h.w / 2, -h.h, h.w, h.h);
      ctx.restore();
      continue;
    }
    const animation = hazardAnimations[h.type];
    ctx.save();
    if (h.type === "enemy" && h.mimicState.startsWith("transform-")) {
      const totalFrames = MIMIC_OPENING_FRAMES + MIMIC_TRANSFORM_FRAMES;
      const step = Math.min(totalFrames - 1, Math.floor(h.transformTick / MIMIC_TRANSFORM_FRAME_TICKS));
      const frame = h.mimicState === "transform-to-chest" ? totalFrames - 1 - step : step;
      const image = frame < MIMIC_OPENING_FRAMES ? assets.mimicOpening : assets.mimicTransform;
      const imageFrame = frame < MIMIC_OPENING_FRAMES ? frame : frame - MIMIC_OPENING_FRAMES;
      ctx.translate(h.x + h.w / 2, h.y + h.h);
      ctx.scale(h.facing, 1);
      ctx.drawImage(image, imageFrame * 146 + 42, 45, 60, 40, -36, -44, 72, 48);
    } else if (h.type === "enemy" && h.mimicState === "disguised") {
      ctx.translate(h.x + h.w / 2, h.y + h.h);
      ctx.scale(h.facing, 1);
      ctx.drawImage(assets.mimicClosed, 42, 45, 60, 40, -36, -44, 72, 48);
    } else {
      const frame = Math.floor(performance.now() / animation.speed) % animation.frames;
      ctx.translate(h.x + h.w / 2, h.y + h.h);
      ctx.scale(h.type === "enemy" ? h.facing : h.vx < 0 ? -1 : 1, 1);
      ctx.drawImage(assets[animation.asset], frame * animation.frameWidth + animation.x, animation.y,
        animation.w, animation.h, -24, -32, 48, 32);
    }
    ctx.restore();
  }
  if (game.boss) {
    if (game.boss.phase !== "defeated") drawBoss(game.boss);
    for (const rocket of game.boss.rockets) {
      ctx.save();
      ctx.translate(rocket.x + rocket.w / 2, rocket.y + rocket.h / 2);
      if (rocket.type === "smoke") {
        if (rocket.vy) {
          ctx.rotate(-Math.PI / 2);
          ctx.drawImage(assets.bringer, 5 * 140, 93 + 9, 76, 72, -rocket.h / 2, -rocket.w / 2, rocket.h, rocket.w);
        } else {
          ctx.drawImage(assets.bringer, 5 * 140, 93 + 9, 76, 72, -rocket.w / 2, -rocket.h / 2, rocket.w, rocket.h);
        }
        ctx.restore();
        continue;
      }
      ctx.rotate(Math.atan2(rocket.vy, rocket.vx));
      if (rocket.type === "orb") {
        ctx.shadowColor = "#e7a4ff";
        ctx.shadowBlur = 10;
      }
      ctx.drawImage(assets.projectile, 60, 30, 35, 14, -rocket.w / 2, -rocket.h / 2, rocket.w, rocket.h);
      ctx.restore();
    }
    if (game.boss.laser) drawLaser(game.boss.laser);
    for (const portal of game.boss.portals) {
      const frame = bringerPortalFrame(portal);
      const image = assets[`bringerSpell${frame + 1}`];
      const smoke = bringerPortalSmoke(portal);
      ctx.drawImage(image, 0, 0, 140, BRINGER_SPELL_SMOKE_Y,
        smoke.x, portal.y - BRINGER_SPELL_ANCHOR_Y,
        smoke.w, BRINGER_SPELL_SMOKE_Y * BRINGER_SPELL_RENDER_SCALE);
      ctx.drawImage(image, 0, BRINGER_SPELL_SMOKE_Y, 140, BRINGER_SPELL_SMOKE_HEIGHT,
        smoke.x, smoke.y, smoke.w, smoke.h);
    }
  }
  if (game.chest) drawVictoryChest(game.chest);
  const p = game.player;
  if (assetsReady && !(game.chest && game.chest.playerHidden)) {
    if (game.boss && game.boss.laser && game.boss.laser.protected) {
      ctx.save();
      ctx.strokeStyle = "#8fffea";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#8fffea";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, 26, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const animation = animations[p.animation];
    const frame = Math.floor(p.animationTick / animation.speed);
    const index = animation.loop ? frame % animation.frames : Math.min(frame, animation.frames - 1);
    const size = 64;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(p.x + p.w / 2, p.y + 10);
    if (game.chest && game.chest.phase === "sucking") {
      const progress = Math.min(1, game.chest.timer / PORTAL_SUCTION_TICKS);
      const scale = 1 - progress;
      ctx.rotate(progress * Math.PI * 8);
      ctx.scale(p.facing * scale, scale);
    } else {
      ctx.scale(p.facing, 1);
    }
    ctx.drawImage(assets.ninja, index * 96, animation.row * 96, 96, 96, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  ctx.restore();
}

const keyMap = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump" };
const heldKeys = new Set();
function syncKeys() {
  for (const control of ["left", "right", "jump"]) {
    controls[control] = [...heldKeys].some(code => keyMap[code] === control) || document.querySelector(`[data-control="${control}"]`).classList.contains("pressed");
  }
}
window.addEventListener("keydown", event => {
  if (event.code === "Space" && event.target instanceof Element && event.target.matches("[data-fullscreen-toggle], #sound-button, #menu-button")) return;
  if (event.target instanceof HTMLInputElement && event.target.type === "range") return;
  const control = keyMap[event.code];
  if (!control) return;
  if (game.state !== "playing") {
    if (game.state === "paused") return;
    if (game.state !== "dialogue" && game.state !== "finale" &&
        levelSelect.hidden && creditsPanel.hidden && event.code === "Space" && event.target.tagName !== "BUTTON") {
      event.preventDefault();
      startRun();
    }
    return;
  }
  event.preventDefault();
  const wasJumping = controls.jump;
  heldKeys.add(event.code);
  syncKeys();
  if (control === "jump" && !wasJumping) jump();
});
window.addEventListener("keyup", event => {
  if (!keyMap[event.code]) return;
  heldKeys.delete(event.code);
  syncKeys();
});
window.addEventListener("blur", clearControls);
startButton.addEventListener("click", () => {
  if (game.state === "paused") {
    resumeGame();
    return;
  }
  startRun();
});
bossButton.addEventListener("click", () => startRun(6));
levelTwoButton.addEventListener("click", () => startRun(1, 2));
levelThreeButton.addEventListener("click", () => startRun(1, 3));
levelThreeTwoButton.addEventListener("click", () => startRun(2, 3));
levelThreeThreeButton.addEventListener("click", () => startRun(3, 3));
levelThreeFourButton.addEventListener("click", () => startRun(4, 3));
levelThreeFiveButton.addEventListener("click", () => startRun(5, 3));
bossTwoButton.addEventListener("click", () => startRun(6, 2));
levelSelectButton.addEventListener("click", () => {
  playSound("click");
  mainMenu.hidden = true;
  levelSelect.hidden = false;
  levelSelectButton.setAttribute("aria-expanded", "true");
  (bossButton.disabled ? levelBackButton : bossButton).focus();
});
levelBackButton.addEventListener("click", () => {
  playSound("click");
  levelSelect.hidden = true;
  mainMenu.hidden = false;
  levelSelectButton.setAttribute("aria-expanded", "false");
  levelSelectButton.focus();
});
creditsButton.addEventListener("click", () => {
  playSound("click");
  mainMenu.hidden = true;
  creditsPanel.hidden = false;
  creditsButton.setAttribute("aria-expanded", "true");
  creditsBackButton.focus();
});
creditsBackButton.addEventListener("click", () => {
  playSound("click");
  creditsPanel.hidden = true;
  mainMenu.hidden = false;
  creditsButton.setAttribute("aria-expanded", "false");
  creditsButton.focus();
});
document.querySelector("[data-fullscreen-toggle]").addEventListener("click", () => playSound("click"));
dialogContinue.addEventListener("click", () => {
  playSound("click");
  bossDialog.hidden = true;
  game.state = "playing";
});
document.querySelectorAll("[data-control]").forEach(button => {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    const wasJumping = controls.jump;
    button.setPointerCapture(event.pointerId);
    button.classList.add("pressed");
    syncKeys();
    if (control === "jump" && !wasJumping) jump();
  });
  function release() {
    button.classList.remove("pressed");
    syncKeys();
  }
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
});
menuButton.addEventListener("click", openPauseMenu);

generateLevel();
setMusic("menu");
let lastTime = 0;
let accumulator = 0;
function frame(time) {
  frameTime = time;
  if (!lastTime) lastTime = time;
  accumulator += Math.min(time - lastTime, 100);
  lastTime = time;
  while (accumulator >= STEP) {
    update();
    accumulator -= STEP;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
