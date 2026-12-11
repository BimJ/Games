"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start-button");
const bossButton = document.getElementById("boss-button");
const bossDialog = document.getElementById("boss-dialog");
const dialogContinue = document.getElementById("dialog-continue");
const bossWarning = document.getElementById("boss-warning");
const coinsLabel = document.getElementById("coins");
const scoreLabel = document.getElementById("score");
const levelLabel = document.getElementById("level");
const doorLabel = document.getElementById("door-status");
const controls = { left: false, right: false, jump: false };
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const SPEED = 2.8;
const GRAVITY = 0.38;
const JUMP = -8;
const PLAYER_SIZE = 18;
const STEP = 1000 / 60;
const BOSS_DURATION = 60 * 60;
const LASER_WARNING = 4 * 60;
const LASER_DURATION = 60;
const COVER_RISE = 45;
const LASER_STARTS = [40 * 60, 46 * 60, 52 * 60];
const LASER_EYES = [{ x: 600, y: 272 }, { x: 616, y: 272 }];
const game = { state: "start", score: 0, level: 1, coins: 0, camera: 0, platforms: [], items: [], hazards: [], door: null, player: null, boss: null };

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

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function difficulty() {
  const normalLevels = game.level - Math.floor(game.level / 6);
  return 1 + 1.7 * (1 - 1 / (1 + (normalLevels - 1) * 0.12));
}

function generateLevel() {
  game.boss = null;
  bossDialog.hidden = true;
  bossWarning.hidden = true;
  game.coins = 0;
  game.camera = 0;
  if (game.level % 6 === 0) {
    generateBossLevel();
    return;
  }
  const platforms = [{ x: 0, y: 292, w: 145, h: 14 }];
  for (let i = 0; i < 10; i++) {
    const previous = platforms[platforms.length - 1];
    const y = Math.max(205, Math.min(292, previous.y + (Math.random() < 0.5 ? -1 : 1) * randomInt(18, 30)));
    platforms.push({ x: previous.x + previous.w + randomInt(35, 48), y, w: randomInt(90, 120), h: 14 });
  }
  const choices = shuffle(platforms.slice(1));
  const coinPlatforms = choices.slice(0, 3);
  const doorPlatform = choices[3];
  game.platforms = platforms;
  game.items = coinPlatforms.map(p => ({ x: p.x + p.w / 2 - 7, y: p.y - 28, w: 14, h: 18, collected: false }));
  game.door = { x: doorPlatform.x + doorPlatform.w / 2 - 12, y: doorPlatform.y - 35, w: 24, h: 35 };
  game.hazards = choices.slice(4).map((p, index) => {
    const type = index === 0 ? "enemy" : index === 1 ? "bat" : ["enemy", "spike", "ball", "bat"][randomInt(0, 3)];
    const speed = type === "spike" ? 0 : type === "ball" ? 1.1 : type === "bat" ? 1 : 0.65;
    return { type, x: p.x + 20, y: p.y - (type === "bat" ? 43 : 16), w: 16, h: 16, min: p.x + 2, max: p.x + p.w - 18, vx: speed * difficulty() };
  });
  game.worldWidth = platforms[platforms.length - 1].x + platforms[platforms.length - 1].w;
  game.player = { x: 30, y: 292 - PLAYER_SIZE, w: PLAYER_SIZE, h: PLAYER_SIZE, vy: 0, grounded: true, facing: 1 };
  updateHud();
}

function generateBossLevel() {
  game.platforms = [
    { x: 0, y: 330, w: 165, h: 30 },
    { x: 200, y: 330, w: 145, h: 30 },
    { x: 380, y: 330, w: 180, h: 30 },
    { x: 580, y: 330, w: 60, h: 30 },
    { x: 38, y: 268, w: 125, h: 14 },
    { x: 191, y: 228, w: 120, h: 14 },
    { x: 330, y: 270, w: 115, h: 14 },
    { x: 457, y: 220, w: 100, h: 14 }
  ];
  game.items = [];
  game.hazards = [];
  game.door = null;
  game.worldWidth = WIDTH;
  game.player = { x: 55, y: 268 - PLAYER_SIZE, w: PLAYER_SIZE, h: PLAYER_SIZE, vy: 0, grounded: true, facing: 1 };
  game.boss = { remaining: BOSS_DURATION, shotTimer: 120, rockets: [], dialogueShown: false, laser: null, lastGapLane: null };
  updateHud();
}

function updateHud() {
  document.getElementById("objective-label").textContent = game.boss ? "TID KVAR" : "MYNT";
  if (game.boss) {
    const seconds = Math.ceil(game.boss.remaining / 60);
    coinsLabel.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  } else {
    coinsLabel.textContent = `${game.coins} / 3`;
  }
  scoreLabel.textContent = String(game.score).padStart(4, "0");
  levelLabel.textContent = String(game.level).padStart(2, "0");
  document.getElementById("game-tip").textContent = game.boss ? "✳  HOPPA MELLAN PLATTFORMARNA OCH UNDVIK RAKETERNA." : "✳  SAMLA MYNT. HITTA UT. FORTSÄTT UTFORSKA.";
  doorLabel.textContent = game.boss ? "BOSSBANA — ÖVERLEV I 60 SEKUNDER" : game.coins === 3 ? "DÖRREN ÄR ÖPPEN" : "DÖRREN ÄR LÅST";
}

function clearControls() {
  heldKeys.clear();
  controls.left = false;
  controls.right = false;
  controls.jump = false;
  document.querySelectorAll("[data-control]").forEach(button => button.classList.remove("pressed"));
}

function startRun(level = 1) {
  clearControls();
  game.score = 0;
  game.level = level;
  generateLevel();
  game.state = "playing";
  overlay.hidden = true;
}

function endRun() {
  game.state = "over";
  clearControls();
  bossWarning.hidden = true;
  document.getElementById("overlay-kicker").textContent = "ÄVENTYRET ÄR INTE ÖVER";
  document.getElementById("overlay-title").innerHTML = "FÖRSÖK IGEN<span>.</span>";
  document.getElementById("overlay-text").textContent = `Du nådde nivå ${game.level} och samlade ${game.score} poäng. Ett nytt äventyr väntar!`;
  startButton.innerHTML = 'SPELA IGEN <span aria-hidden="true">↗</span>';
  overlay.hidden = false;
  startButton.focus();
}

function jump() {
  if (game.state === "playing" && game.player.grounded) {
    game.player.vy = JUMP;
    game.player.grounded = false;
  }
}

function showBossDialogue() {
  game.boss.dialogueShown = true;
  game.state = "dialogue";
  clearControls();
  bossDialog.hidden = false;
  dialogContinue.focus({ preventScroll: true });
}

function makeCover() {
  const p = game.player;
  const platforms = game.platforms.slice(4);
  const distance = platform => Math.abs(p.x + p.w / 2 - (platform.x + platform.w / 2)) + Math.abs(p.y + p.h - platform.y) * 0.45;
  const platform = platforms.reduce((closest, candidate) => distance(candidate) < distance(closest) ? candidate : closest);
  return { wall: { x: platform.x + platform.w - 14, y: platform.y - 120, w: 14, h: 160 } };
}

function visibleCover(laser) {
  const { wall, timer } = laser;
  const height = wall.h * Math.min(1, timer / COVER_RISE);
  return { x: wall.x, y: wall.y + wall.h - height, w: wall.w, h: height };
}

function wallIntersection(start, end, wall) {
  let enter = 0;
  let exit = 1;
  for (const [origin, delta, min, max] of [
    [start.x, end.x - start.x, wall.x, wall.x + wall.w],
    [start.y, end.y - start.y, wall.y, wall.y + wall.h]
  ]) {
    if (delta === 0) {
      if (origin < min || origin > max) return null;
      continue;
    }
    const a = (min - origin) / delta;
    const b = (max - origin) / delta;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return null;
  }
  return { x: start.x + (end.x - start.x) * enter, y: start.y + (end.y - start.y) * enter };
}

function laserBeams(laser, player) {
  const target = { x: player.x + player.w / 2, y: player.y + player.h / 2 };
  return LASER_EYES.map(start => {
    const hit = wallIntersection(start, target, visibleCover(laser));
    return { start, end: hit || target, blocked: hit !== null };
  });
}

function updateBossWarning(boss, elapsed) {
  let message = "";
  if (boss.laser) {
    if (boss.laser.timer < LASER_WARNING) {
      const seconds = Math.ceil((LASER_WARNING - boss.laser.timer) / 60);
      message = `ÖGONEN LADDAR! GÖM DIG BAKOM VÄGGEN · ${seconds}`;
    } else {
      message = "LASER! STANNA BAKOM VÄGGEN";
    }
  } else if (elapsed < BOSS_DURATION - 60 && elapsed % 600 >= 540 &&
    !LASER_STARTS.some(start => elapsed + (600 - elapsed % 600) >= start &&
      elapsed + (600 - elapsed % 600) < start + LASER_WARNING + LASER_DURATION)) {
    message = "RAKETSALVA PÅ VÄG — HITTA LUCKAN!";
  }
  if (bossWarning.textContent !== message) bossWarning.textContent = message;
  bossWarning.hidden = !message;
}

function updateBoss() {
  const boss = game.boss;
  if (!boss.dialogueShown || game.state !== "playing") return;
  boss.remaining--;
  const elapsed = BOSS_DURATION - boss.remaining;
  if (boss.remaining % 60 === 0) updateHud();
  if (boss.remaining <= 0) {
    game.level++;
    generateLevel();
    return;
  }
  if (LASER_STARTS.includes(elapsed)) {
    boss.laser = { ...makeCover(), timer: 0 };
    boss.rockets = boss.rockets.filter(rocket => rocket.type === "orb");
  }
  if (!boss.laser && elapsed % 600 === 0) {
    const gapLanes = [...new Set(game.platforms.slice(4).map(platform => Math.floor((platform.y - PLAYER_SIZE / 2) / 18)))];
    const choices = gapLanes.filter(lane => lane !== boss.lastGapLane);
    const gapLane = choices[randomInt(0, choices.length - 1)];
    boss.lastGapLane = gapLane;
    for (let lane = 0; lane < 20; lane++) {
      if (Math.abs(lane - gapLane) <= 1) continue;
      boss.rockets.push({ x: 585, y: lane * 18, w: 16, h: 12, vx: -2.8 * difficulty(), vy: 0 });
    }
  }
  boss.shotTimer--;
  if (boss.shotTimer <= 0) {
    const x = 585;
    const y = 290;
    const dx = game.player.x + game.player.w / 2 - x;
    const dy = game.player.y + game.player.h / 2 - y;
    const distance = Math.hypot(dx, dy);
    const speed = 2.8 * difficulty();
    boss.rockets.push({ type: "orb", x, y, w: 16, h: 10, vx: dx / distance * speed, vy: dy / distance * speed });
    boss.shotTimer = Math.max(90, Math.round(180 / difficulty()));
  }
  const remainingRockets = [];
  for (const rocket of boss.rockets) {
    rocket.x += rocket.vx;
    rocket.y += rocket.vy;
    if (boss.laser && boss.laser.timer > 0 && overlaps(rocket, visibleCover(boss.laser))) continue;
    if (overlaps(game.player, rocket)) {
      endRun();
      return;
    }
    if (rocket.x > -30 && rocket.x < WIDTH + 30 && rocket.y > -30 && rocket.y < HEIGHT + 30) remainingRockets.push(rocket);
  }
  boss.rockets = remainingRockets;
  if (boss.laser) {
    boss.laser.timer++;
    if (boss.laser.timer >= LASER_WARNING + LASER_DURATION) {
      boss.laser = null;
    } else if (boss.laser.timer >= LASER_WARNING && laserBeams(boss.laser, game.player).some(beam => !beam.blocked)) {
      endRun();
      return;
    }
  }
  updateBossWarning(boss, elapsed);
}

function update() {
  if (game.state !== "playing") return;
  const p = game.player;
  const direction = Number(controls.right) - Number(controls.left);
  if (direction) p.facing = direction;
  const maxX = game.boss ? 555 : game.worldWidth - p.w;
  p.x = Math.max(0, Math.min(maxX, p.x + direction * SPEED));
  for (const platform of game.platforms) {
    if (overlaps(p, platform)) {
      if (direction > 0) p.x = platform.x - p.w;
      if (direction < 0) p.x = platform.x + platform.w;
    }
  }
  const previousY = p.y;
  if (!controls.jump && p.vy < 0) p.vy += 0.14;
  p.vy += GRAVITY;
  p.y += p.vy;
  p.grounded = false;
  for (const platform of game.platforms) {
    if (!overlaps(p, platform)) continue;
    if (p.vy >= 0 && previousY + p.h <= platform.y) {
      p.y = platform.y - p.h;
      p.vy = 0;
      p.grounded = true;
    } else if (p.vy < 0 && previousY >= platform.y + platform.h) {
      p.y = platform.y + platform.h;
      p.vy = 0;
    }
  }
  for (const item of game.items) {
    if (!item.collected && overlaps(p, item)) {
      item.collected = true;
      game.coins++;
      game.score += 10;
      updateHud();
    }
  }
  for (const hazard of game.hazards) {
    hazard.x += hazard.vx;
    if (hazard.x <= hazard.min || hazard.x >= hazard.max) {
      hazard.x = Math.max(hazard.min, Math.min(hazard.max, hazard.x));
      hazard.vx *= -1;
    }
    if (overlaps(p, hazard)) {
      endRun();
      return;
    }
  }
  if (p.y > HEIGHT + 30) {
    endRun();
    return;
  }
  game.camera = Math.max(0, Math.min(game.worldWidth - WIDTH, p.x - WIDTH * 0.35));
  if (game.boss) {
    if (!game.boss.dialogueShown && p.x + p.w / 2 >= WIDTH / 2) {
      showBossDialogue();
      return;
    }
    updateBoss();
  } else if (game.coins === 3 && overlaps(p, game.door)) {
    game.level++;
    generateLevel();
  }
}

function drawBackground() {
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
}

function drawBoss(boss) {
  const breath = Math.sin(performance.now() / 550);
  const charging = boss.laser && boss.laser.timer < LASER_WARNING;
  const glow = charging ? 12 + 9 * (0.5 + 0.5 * Math.sin(performance.now() / 110)) : 8;
  ctx.save();
  ctx.translate(608, 330);
  ctx.scale(1 + breath * 0.025, 1 + breath * 0.035);
  ctx.fillStyle = "#634668";
  ctx.beginPath();
  ctx.ellipse(-13, -7, 9, 7, 0, 0, Math.PI * 2);
  ctx.ellipse(13, -7, 9, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#815b81";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-17, -48);
  ctx.quadraticCurveTo(-31, -39, -27, -18);
  ctx.moveTo(17, -48);
  ctx.quadraticCurveTo(29, -39, 26, -18);
  ctx.stroke();
  ctx.fillStyle = "#8c638d";
  ctx.beginPath();
  ctx.ellipse(0, -30, 21, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#a578a1";
  ctx.beginPath();
  ctx.moveTo(-20, -58);
  ctx.lineTo(-21, -79);
  ctx.lineTo(-8, -69);
  ctx.quadraticCurveTo(0, -72, 8, -69);
  ctx.lineTo(21, -79);
  ctx.lineTo(20, -58);
  ctx.quadraticCurveTo(18, -41, 0, -41);
  ctx.quadraticCurveTo(-18, -41, -20, -58);
  ctx.fill();
  ctx.shadowColor = "#ff4059";
  ctx.shadowBlur = glow;
  ctx.fillStyle = charging ? "#fff0bc" : "#ff8895";
  ctx.beginPath();
  ctx.ellipse(-8, -58, 4, 3, -0.3, 0, Math.PI * 2);
  ctx.ellipse(8, -58, 4, 3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLaser(laser) {
  const { wall, timer } = laser;
  if (timer >= LASER_WARNING) {
    ctx.save();
    ctx.shadowColor = "#ff4059";
    ctx.shadowBlur = 12;
    ctx.strokeStyle = "#ffd1c9";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (const beam of laserBeams(laser, game.player)) {
      ctx.moveTo(beam.start.x, beam.start.y);
      ctx.lineTo(beam.end.x, beam.end.y);
    }
    ctx.stroke();
    ctx.restore();
  }
  const visible = visibleCover(laser);
  ctx.save();
  ctx.beginPath();
  ctx.rect(wall.x - 2, visible.y, wall.w + 4, visible.h);
  ctx.clip();
  for (let i = 0; i < Math.ceil(wall.h / 15) + 1; i++) {
    const x = wall.x + wall.w / 2 + (i % 2 ? -1 : 1);
    const y = wall.y + wall.h - 7 - i * 15;
    ctx.fillStyle = i % 2 ? "#716078" : "#5c4d63";
    ctx.strokeStyle = "#3e3548";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, wall.w / 2 + 2, 10, i % 2 ? -0.15 : 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = "#ae98b2";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x - 1, y - 1, 5, Math.PI * 1.1, Math.PI * 1.7);
    ctx.stroke();
  }
  ctx.restore();
}

function draw() {
  drawBackground();
  ctx.save();
  ctx.translate(-Math.round(game.camera), 0);
  for (const p of game.platforms) {
    ctx.fillStyle = "#292237";
    ctx.fillRect(p.x, p.y + 8, p.w, p.h + 5);
    ctx.fillStyle = "#74627f";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = "#b39bc1";
    ctx.fillRect(p.x, p.y, p.w, 4);
  }
  if (game.door) {
    const door = game.door;
    ctx.fillStyle = game.coins === 3 ? "#d9c0ef" : "#493b52";
    ctx.fillRect(door.x, door.y, door.w, door.h);
    ctx.fillStyle = game.coins === 3 ? "#392b43" : "#2b2433";
    ctx.fillRect(door.x + 4, door.y + 4, door.w - 8, door.h - 4);
    ctx.fillStyle = game.coins === 3 ? "#ffda8b" : "#84738a";
    ctx.fillRect(door.x + 16, door.y + 18, 3, 3);
  }
  for (const item of game.items) {
    if (item.collected) continue;
    ctx.save();
    ctx.shadowColor = "#ffc976";
    ctx.shadowBlur = 12;
    ctx.strokeStyle = "#ffda91";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(item.x + 7, item.y + 9, 4, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const h of game.hazards) {
    ctx.fillStyle = "#e69da9";
    if (h.type === "spike") {
      ctx.beginPath();
      ctx.moveTo(h.x, h.y + h.h);
      ctx.lineTo(h.x + h.w / 2, h.y);
      ctx.lineTo(h.x + h.w, h.y + h.h);
      ctx.fill();
    } else if (h.type === "ball") {
      ctx.beginPath();
      ctx.arc(h.x + 8, h.y + 8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6b4158";
      ctx.fillRect(h.x + 5, h.y + 5, 6, 6);
    } else if (h.type === "bat") {
      ctx.beginPath();
      ctx.moveTo(h.x, h.y + 3);
      ctx.lineTo(h.x + 5, h.y + 6);
      ctx.lineTo(h.x + 8, h.y + 2);
      ctx.lineTo(h.x + 11, h.y + 6);
      ctx.lineTo(h.x + 16, h.y + 3);
      ctx.lineTo(h.x + 14, h.y + 14);
      ctx.lineTo(h.x + 8, h.y + 11);
      ctx.lineTo(h.x + 2, h.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#3a2638";
      ctx.fillRect(h.x + 6, h.y + 7, 2, 2);
      ctx.fillRect(h.x + 10, h.y + 7, 2, 2);
    } else {
      ctx.fillRect(h.x, h.y + 3, h.w, h.h - 3);
      ctx.fillStyle = "#3a2638";
      ctx.fillRect(h.x + 4, h.y + 7, 3, 3);
      ctx.fillRect(h.x + 10, h.y + 7, 3, 3);
    }
  }
  if (game.boss) {
    drawBoss(game.boss);
    for (const rocket of game.boss.rockets) {
      ctx.save();
      ctx.translate(rocket.x + rocket.w / 2, rocket.y + rocket.h / 2);
      if (rocket.type === "orb") {
        ctx.shadowColor = "#e7a4ff";
        ctx.shadowBlur = 14;
        const glow = ctx.createRadialGradient(-1, -1, 1, 0, 0, 5);
        glow.addColorStop(0, "#fff5ff");
        glow.addColorStop(0.45, "#e4a4ff");
        glow.addColorStop(1, "#9a5cce");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }
      ctx.rotate(Math.atan2(rocket.vy, rocket.vx));
      ctx.fillStyle = "#f6c887";
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -5);
      ctx.lineTo(-5, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#f28681";
      ctx.beginPath();
      ctx.moveTo(-5, -3);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-5, 3);
      ctx.fill();
      ctx.restore();
    }
    if (game.boss.laser) drawLaser(game.boss.laser);
  }
  const p = game.player;
  ctx.fillStyle = "#d8b8ee";
  ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = "#392644";
  ctx.fillRect(p.x + (p.facing > 0 ? 12 : 3), p.y + 5, 3, 3);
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
  if (event.code === "Space" && event.target instanceof Element && event.target.matches("[data-fullscreen-toggle]")) return;
  const control = keyMap[event.code];
  if (!control) return;
  if (game.state !== "playing") {
    if (game.state !== "dialogue" && event.code === "Space" && event.target.tagName !== "BUTTON") {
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
startButton.addEventListener("click", () => startRun());
bossButton.addEventListener("click", () => startRun(6));
dialogContinue.addEventListener("click", () => {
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

generateLevel();
let lastTime = 0;
let accumulator = 0;
function frame(time) {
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
