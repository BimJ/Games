"use strict";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start-button");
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
const game = { state: "start", score: 0, level: 1, coins: 0, camera: 0, platforms: [], items: [], hazards: [], door: null, player: null };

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

function generateLevel() {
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
    const type = index === 0 ? "enemy" : ["enemy", "spike", "ball"][randomInt(0, 2)];
    return { type, x: p.x + 20, y: p.y - 16, w: 16, h: 16, min: p.x + 2, max: p.x + p.w - 18, vx: type === "spike" ? 0 : type === "ball" ? 1.1 : 0.65 };
  });
  game.worldWidth = platforms[platforms.length - 1].x + platforms[platforms.length - 1].w;
  game.player = { x: 30, y: 292 - PLAYER_SIZE, w: PLAYER_SIZE, h: PLAYER_SIZE, vy: 0, grounded: true, facing: 1 };
  game.coins = 0;
  game.camera = 0;
  updateHud();
}

function updateHud() {
  coinsLabel.textContent = `${game.coins} / 3`;
  scoreLabel.textContent = String(game.score).padStart(4, "0");
  levelLabel.textContent = String(game.level).padStart(2, "0");
  doorLabel.textContent = game.coins === 3 ? "DÖRREN ÄR ÖPPEN" : "DÖRREN ÄR LÅST";
}

function clearControls() {
  heldKeys.clear();
  controls.left = false;
  controls.right = false;
  controls.jump = false;
  document.querySelectorAll("[data-control]").forEach(button => button.classList.remove("pressed"));
}

function startRun() {
  clearControls();
  game.score = 0;
  game.level = 1;
  generateLevel();
  game.state = "playing";
  overlay.hidden = true;
}

function endRun() {
  game.state = "over";
  clearControls();
  document.getElementById("overlay-kicker").textContent = "ÄVENTYRET ÄR INTE ÖVER";
  document.getElementById("overlay-title").innerHTML = "FÖRSÖK IGEN<span>.</span>";
  document.getElementById("overlay-text").textContent = `Du nådde nivå ${game.level} och samlade ${game.score} poäng. En ny grotta väntar!`;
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

function update() {
  if (game.state !== "playing") return;
  const p = game.player;
  const direction = Number(controls.right) - Number(controls.left);
  if (direction) p.facing = direction;
  p.x = Math.max(0, Math.min(game.worldWidth - p.w, p.x + direction * SPEED));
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
  if (game.coins === 3 && overlaps(p, game.door)) {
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
  const door = game.door;
  ctx.fillStyle = game.coins === 3 ? "#d9c0ef" : "#493b52";
  ctx.fillRect(door.x, door.y, door.w, door.h);
  ctx.fillStyle = game.coins === 3 ? "#392b43" : "#2b2433";
  ctx.fillRect(door.x + 4, door.y + 4, door.w - 8, door.h - 4);
  ctx.fillStyle = game.coins === 3 ? "#ffda8b" : "#84738a";
  ctx.fillRect(door.x + 16, door.y + 18, 3, 3);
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
    } else {
      ctx.fillRect(h.x, h.y + 3, h.w, h.h - 3);
      ctx.fillStyle = "#3a2638";
      ctx.fillRect(h.x + 4, h.y + 7, 3, 3);
      ctx.fillRect(h.x + 10, h.y + 7, 3, 3);
    }
  }
  const p = game.player;
  ctx.fillStyle = "#31263d";
  ctx.fillRect(p.x - 3, p.y - 3, p.w + 6, p.h + 3);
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
  const control = keyMap[event.code];
  if (!control) return;
  if (game.state !== "playing") {
    if (event.code === "Space" && event.target.tagName !== "BUTTON") {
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
startButton.addEventListener("click", startRun);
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
