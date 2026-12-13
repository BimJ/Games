import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinnedModel } from 'three/addons/utils/SkeletonUtils.js';

const canvas = document.getElementById('arena');
const arenaWrap = document.getElementById('arena-wrap');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.28;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#1d2822');
scene.fog = new THREE.Fog('#1d2822', 23, 42);

const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 80);
camera.position.set(0, 14.5, 17.5);
camera.lookAt(0, 0, 0);

scene.add(new THREE.HemisphereLight('#e6f4d0', '#3b3544', 2.45));
const keyLight = new THREE.DirectionalLight('#ffe4bb', 3.7);
keyLight.position.set(-8, 15, 8);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1536, 1536);
keyLight.shadow.camera.left = -14;
keyLight.shadow.camera.right = 14;
keyLight.shadow.camera.top = 14;
keyLight.shadow.camera.bottom = -14;
keyLight.shadow.normalBias = 0.035;
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight('#c0dcff', 1.65);
fillLight.position.set(7, 9, -10);
scene.add(fillLight);

function makeStoneTexture() {
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = 512;
  canvasTexture.height = 512;
  const context = canvasTexture.getContext('2d');
  context.fillStyle = '#777761';
  context.fillRect(0, 0, 512, 512);

  for (let row = 0; row < 11; row++) {
    for (let column = -1; column < 9; column++) {
      const x = column * 64 + (row % 2) * 32;
      const y = row * 48;
      const shade = 88 + Math.floor(Math.random() * 42);
      context.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade - 14})`;
      context.fillRect(x + 2, y + 2, 60, 44);
      context.strokeStyle = 'rgba(24, 28, 21, .5)';
      context.lineWidth = 3;
      context.strokeRect(x + 2, y + 2, 60, 44);
      context.strokeStyle = 'rgba(220, 213, 173, .12)';
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x + 6, y + 5);
      context.lineTo(x + 57, y + 5);
      context.stroke();
      for (let speck = 0; speck < 16; speck++) {
        const px = x + 5 + Math.random() * 53;
        const py = y + 7 + Math.random() * 33;
        const alpha = 0.04 + Math.random() * 0.12;
        context.fillStyle = Math.random() > 0.5
          ? `rgba(235, 225, 190, ${alpha})`
          : `rgba(20, 24, 20, ${alpha})`;
        context.fillRect(px, py, 1 + Math.random() * 3, 1 + Math.random() * 2);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return texture;
}

function makeMetalTexture() {
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const context = metalCanvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 256, 256);
  gradient.addColorStop(0, '#657781');
  gradient.addColorStop(0.45, '#aeb8b4');
  gradient.addColorStop(0.68, '#71818a');
  gradient.addColorStop(1, '#46555e');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 800; i++) {
    const y = Math.random() * 256;
    context.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(10,18,24,.08)';
    context.lineWidth = Math.random() * 1.4 + 0.3;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(256, y + (Math.random() - 0.5) * 5);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(metalCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeLeatherTexture() {
  const leatherCanvas = document.createElement('canvas');
  leatherCanvas.width = 256;
  leatherCanvas.height = 256;
  const context = leatherCanvas.getContext('2d');
  context.fillStyle = '#61382c';
  context.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    context.fillStyle = Math.random() > 0.5 ? 'rgba(218,161,96,.12)' : 'rgba(20,12,13,.16)';
    context.beginPath();
    context.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 1 + Math.random() * 2, Math.random(), 0, Math.PI * 2);
    context.fill();
  }
  const texture = new THREE.CanvasTexture(leatherCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const stoneTexture = makeStoneTexture();
const metalTexture = makeMetalTexture();
const leatherTexture = makeLeatherTexture();
const gltfLoader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();
const kenneyAssets = new Map();
const kaykitAssets = new Map();
const kaykitAnimationClips = [];
const orcRawSheets = new Map();
const orcSheets = new Map();
let orcSpriteAspect = 1;
const KENNEY_FILES = {
  knight: 'character-knight.glb',
  shield: 'shield-round.glb'
};
const KAYKIT_FILES = {
  skeleton: 'skeleton-warrior.glb',
  general: 'animations-general.glb',
  movement: 'animations-movement.glb'
};
const ORC_SHEETS = {
  idle: { file: 'idle.png', frames: 6, fps: 7, loop: true },
  walk: { file: 'walk.png', frames: 8, fps: 10, loop: true },
  attack1: { file: 'attack-1.png', frames: 6, fps: 12, loop: false },
  attack2: { file: 'attack-2.png', frames: 6, fps: 12, loop: false },
  hurt: { file: 'hurt.png', frames: 4, fps: 12, loop: false },
  death: { file: 'death.png', frames: 4, fps: 10, loop: false }
};
const KAYKIT_ANIMATION_ALIASES = {
  idle: 'Idle_A',
  walk: 'Walking_A',
  'attack-melee-right': 'Use_Item',
  hit: 'Hit_A',
  death: 'Death_A'
};

const materials = {
  ground: new THREE.MeshStandardMaterial({ color: '#aeb399', map: stoneTexture, bumpMap: stoneTexture, bumpScale: 0.075, roughness: 0.96 }),
  stone: new THREE.MeshStandardMaterial({ color: '#a0a08a', map: stoneTexture, bumpMap: stoneTexture, bumpScale: 0.055, roughness: 0.92 }),
  edge: new THREE.MeshStandardMaterial({ color: '#c4b987', metalness: 0.26, roughness: 0.62 }),
  armor: new THREE.MeshStandardMaterial({ color: '#b8c5c6', map: metalTexture, metalness: 0.58, roughness: 0.34 }),
  darkArmor: new THREE.MeshStandardMaterial({ color: '#82919a', map: metalTexture, metalness: 0.52, roughness: 0.4 }),
  gold: new THREE.MeshStandardMaterial({ color: '#f0c65f', metalness: 0.55, roughness: 0.3 }),
  blade: new THREE.MeshStandardMaterial({ color: '#eef7f4', metalness: 0.8, roughness: 0.18, emissive: '#92b8ab', emissiveIntensity: 0.28 }),
  bone: new THREE.MeshStandardMaterial({ color: '#e2dabb', roughness: 0.82 }),
  skeletonDark: new THREE.MeshStandardMaterial({ color: '#554739', roughness: 0.95 }),
  orcSkin: new THREE.MeshStandardMaterial({ color: '#88b96a', roughness: 0.72 }),
  orcCloth: new THREE.MeshStandardMaterial({ color: '#aa7355', map: leatherTexture, roughness: 0.86 }),
  slime: new THREE.MeshPhysicalMaterial({ color: '#a3f65d', roughness: 0.16, metalness: 0.02, transparent: true, opacity: 0.88, clearcoat: 0.9, clearcoatRoughness: 0.12, emissive: '#2c7919', emissiveIntensity: 0.28 }),
  eye: new THREE.MeshStandardMaterial({ color: '#291c1a', roughness: 0.4 }),
  spark: new THREE.MeshStandardMaterial({ color: '#ffe69a', emissive: '#ff9d42', emissiveIntensity: 2 }),
  dragon: new THREE.MeshStandardMaterial({ color: '#8f3429', roughness: 0.62, metalness: 0.12 }),
  dragonBelly: new THREE.MeshStandardMaterial({ color: '#c27b45', roughness: 0.8 }),
  dragonWing: new THREE.MeshStandardMaterial({ color: '#562723', roughness: 0.74, side: THREE.DoubleSide }),
  dragonFire: new THREE.MeshBasicMaterial({ color: '#ff6a24', transparent: true, opacity: 0.74, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
  dragonInnerFire: new THREE.MeshBasicMaterial({ color: '#ffd15d', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
};

const ground = new THREE.Mesh(new THREE.CircleGeometry(28, 64), materials.ground);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.3;
ground.receiveShadow = true;
scene.add(ground);

const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(10.3, 10.3, 0.35, 64), materials.stone);
arenaFloor.position.y = -0.12;
arenaFloor.receiveShadow = true;
arenaFloor.castShadow = true;
scene.add(arenaFloor);

const floorTop = new THREE.Mesh(new THREE.CircleGeometry(9.9, 64), materials.ground);
floorTop.rotation.x = -Math.PI / 2;
floorTop.position.y = 0.061;
floorTop.receiveShadow = true;
scene.add(floorTop);

const runeMaterial = new THREE.MeshStandardMaterial({
  color: '#d8bd72',
  emissive: '#967d3e',
  emissiveIntensity: 0.22,
  metalness: 0.42,
  roughness: 0.5
});
for (const radius of [2.4, 2.52, 5.5, 5.57]) {
  const runeRing = new THREE.Mesh(new THREE.TorusGeometry(radius, radius < 3 ? 0.025 : 0.018, 6, 96), runeMaterial);
  runeRing.rotation.x = Math.PI / 2;
  runeRing.position.y = 0.085;
  scene.add(runeRing);
}
for (let i = 0; i < 24; i++) {
  const angle = i / 24 * Math.PI * 2;
  const mark = new THREE.Group();
  mark.position.set(Math.sin(angle) * 3.95, 0.1, Math.cos(angle) * 3.95);
  mark.rotation.y = angle;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.34), runeMaterial);
  stem.position.z = -0.12;
  mark.add(stem);
  if (i % 2 === 0) {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.026, 0.055), runeMaterial);
    crossbar.position.set(0, 0, -0.18);
    mark.add(crossbar);
  }
  scene.add(mark);
}
const centerSeal = new THREE.Mesh(
  new THREE.CircleGeometry(1.55, 12),
  new THREE.MeshStandardMaterial({ color: '#a7a48a', emissive: '#363323', emissiveIntensity: 0.18, roughness: 0.88, map: stoneTexture })
);
centerSeal.rotation.x = -Math.PI / 2;
centerSeal.position.y = 0.079;
scene.add(centerSeal);
for (let i = 0; i < 6; i++) {
  const angle = i / 6 * Math.PI * 2;
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 1.05), runeMaterial);
  spoke.position.set(Math.sin(angle) * 0.55, 0.11, Math.cos(angle) * 0.55);
  spoke.rotation.y = angle;
  scene.add(spoke);
}

const outerRing = new THREE.Mesh(new THREE.TorusGeometry(10.22, 0.16, 8, 80), materials.edge);
outerRing.rotation.x = Math.PI / 2;
outerRing.position.y = 0.13;
outerRing.castShadow = true;
scene.add(outerRing);

for (let i = 0; i < 32; i++) {
  const angle = i / 32 * Math.PI * 2;
  const radius = 9.55;
  const tick = new THREE.Mesh(new THREE.BoxGeometry(i % 4 === 0 ? 0.18 : 0.09, 0.035, i % 4 === 0 ? 0.52 : 0.28), materials.edge);
  tick.position.set(Math.sin(angle) * radius, 0.09, Math.cos(angle) * radius);
  tick.rotation.y = angle;
  scene.add(tick);
}

const torchFlames = [];
for (let i = 0; i < 10; i++) {
  const angle = i / 10 * Math.PI * 2;
  const pillar = new THREE.Group();
  pillar.position.set(Math.sin(angle) * 11.6, 0, Math.cos(angle) * 11.6);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.42, 7), materials.stone);
  base.position.y = 0.02;
  base.castShadow = true;
  base.receiveShadow = true;
  pillar.add(base);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.45, 2.35, 7), materials.stone);
  column.position.y = 1.38;
  column.castShadow = true;
  pillar.add(column);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.36, 0.32, 7), materials.edge);
  cap.position.y = 2.72;
  cap.castShadow = true;
  pillar.add(cap);
  if (i % 2 === 0) {
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.24, 7), materials.darkArmor);
    brazier.position.y = 2.98;
    brazier.castShadow = true;
    pillar.add(brazier);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.58, 7),
      new THREE.MeshBasicMaterial({ color: '#ff8b38' })
    );
    flame.position.y = 3.36;
    pillar.add(flame);
    const heart = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 8, 7),
      new THREE.MeshBasicMaterial({ color: '#fff2b0' })
    );
    heart.position.y = 3.16;
    pillar.add(heart);
    const fireLight = new THREE.PointLight('#ff9a4a', 2.4, 7, 2);
    fireLight.position.y = 3.32;
    pillar.add(fireLight);
    torchFlames.push({ flame, heart, light: fireLight, phase: i });
  }
  scene.add(pillar);
}

const player = {
  root: null,
  body: null,
  swordPivot: null,
  assetSword: null,
  animation: null,
  leftLeg: null,
  rightLeg: null,
  leftArm: null,
  rightArm: null,
  hp: 100,
  maxHp: 100,
  damage: 28,
  speed: 5.2,
  attackTime: 0,
  attackCooldown: 0,
  attackHitDone: false,
  invulnerable: 0,
  direction: new THREE.Vector3(0, 0, -1)
};

const state = {
  mode: 'ready',
  wave: 0,
  gold: 0,
  enemies: [],
  effects: [],
  spawnQueue: 0,
  spawnIndex: 0,
  spawnTimer: 0,
  time: 0
};

const ui = {
  wave: document.getElementById('wave-value'),
  gold: document.getElementById('gold-value'),
  hp: document.getElementById('health-value'),
  healthFill: document.getElementById('health-fill'),
  enemyCount: document.getElementById('enemy-count'),
  status: document.getElementById('wave-status'),
  ready: document.getElementById('ready-screen'),
  shop: document.getElementById('shop-screen'),
  gameover: document.getElementById('gameover-screen'),
  victory: document.getElementById('victory-screen'),
  shopGold: document.getElementById('shop-gold-value'),
  finishedWave: document.getElementById('finished-wave'),
  shopMessage: document.getElementById('shop-message'),
  startButton: document.getElementById('start-button')
};

const raycaster = new THREE.Raycaster();
const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.07);
const pointerNdc = new THREE.Vector2();
const keys = new Set();
const temporaryVector = new THREE.Vector3();
const clock = new THREE.Clock();
const ATTACK_DURATION = 0.28;
const ATTACK_HIT_TIME = 0.075;
const ATTACK_COOLDOWN = 0.34;
const ENEMY_ATTACKS = {
  skeleton: { duration: 0.38, hitTime: 0.21 },
  orc: { duration: 0.52, hitTime: 0.29 },
  slime: { duration: 0.42, hitTime: 0.27 }
};

function createCharacterAnimator(model, clips, aliases = null) {
  const mixer = new THREE.AnimationMixer(model);
  const clipNames = aliases || {
    idle: 'idle',
    walk: 'walk',
    'attack-melee-right': 'attack-melee-right'
  };
  const actions = new Map();
  for (const [name, clipName] of Object.entries(clipNames)) {
    const clip = clips.find(candidate => candidate.name === clipName);
    if (clip) actions.set(name, mixer.clipAction(clip));
  }
  return { mixer, actions, current: null };
}

function playCharacterAnimation(animator, name, duration) {
  const action = animator?.actions.get(name);
  if (!action) return false;
  const oneShot = ['attack-melee-right', 'hit', 'death'].includes(name);
  if (animator.current === name && !oneShot) return true;

  const previous = animator.current ? animator.actions.get(animator.current) : null;
  if (previous) previous.fadeOut(0.08);

  action.reset();
  action.enabled = true;
  action.setEffectiveWeight(1);
  if (oneShot) {
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    if (duration) action.setDuration(duration);
  } else {
    action.setLoop(THREE.LoopRepeat, Infinity);
    action.clampWhenFinished = false;
    action.setEffectiveTimeScale(1);
  }
  action.fadeIn(0.08).play();
  animator.current = name;
  return true;
}

function attachKenneyCharacter(root, assetName, targetHeight, preserve = [], equipment = []) {
  const source = kenneyAssets.get(assetName);
  if (!source) return null;

  const model = cloneSkinnedModel(source.scene);
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const modelHeight = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(modelHeight) || modelHeight <= 0) {
    throw new Error(`Invalid model bounds for ${assetName}`);
  }

  const scale = targetHeight / modelHeight;
  const wrapper = new THREE.Group();
  wrapper.rotation.y = Math.PI;
  wrapper.scale.setScalar(scale);
  wrapper.position.y = -bounds.min.y * scale;
  wrapper.add(model);
  model.traverse(object => {
    if (object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  const attachedEquipment = new Map();
  for (const item of equipment) {
    const equipmentAsset = kenneyAssets.get(item.asset);
    const bone = model.getObjectByName(item.bone);
    if (!equipmentAsset || !bone) {
      console.error(`Could not attach Kenney ${item.asset} to ${assetName}.${item.bone}`);
      continue;
    }
    const object = equipmentAsset.scene.clone(true);
    object.scale.setScalar(item.scale);
    object.position.set(...item.position);
    object.rotation.set(...item.rotation);
    object.traverse(child => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    bone.add(object);
    attachedEquipment.set(item.asset, object);
  }

  for (const child of root.children) {
    if (!preserve.includes(child)) child.visible = false;
  }
  root.add(wrapper);
  return {
    model,
    wrapper,
    animation: createCharacterAnimator(model, source.animations),
    equipment: attachedEquipment
  };
}

function tryAttachKenneyCharacter(root, assetName, targetHeight, preserve = [], equipment = []) {
  try {
    return attachKenneyCharacter(root, assetName, targetHeight, preserve, equipment);
  } catch (error) {
    console.error(`Could not set up Kenney character ${assetName}; using the procedural model instead.`, error);
    return null;
  }
}

function tryAttachKayKitSkeleton(root, preserve = []) {
  try {
    const source = kaykitAssets.get('skeleton');
    if (!source) return null;

    const model = cloneSkinnedModel(source.scene);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const modelHeight = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(modelHeight) || modelHeight <= 0) {
      throw new Error('Invalid KayKit skeleton model bounds.');
    }

    const animation = createCharacterAnimator(model, kaykitAnimationClips, KAYKIT_ANIMATION_ALIASES);
    const requiredActions = ['idle', 'walk', 'attack-melee-right', 'hit', 'death'];
    const missingActions = requiredActions.filter(name => !animation.actions.has(name));
    if (missingActions.length) {
      throw new Error(`KayKit skeleton is missing animation clips: ${missingActions.join(', ')}`);
    }

    const scale = 2.15 / modelHeight;
    const wrapper = new THREE.Group();
    wrapper.rotation.y = Math.PI;
    wrapper.scale.setScalar(scale);
    wrapper.position.y = -bounds.min.y * scale;
    wrapper.add(model);
    model.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    for (const child of root.children) {
      if (!preserve.includes(child)) child.visible = false;
    }
    root.add(wrapper);
    return { model, wrapper, animation };
  } catch (error) {
    console.error('Could not set up KayKit skeleton; using the procedural model instead.', error);
    return null;
  }
}

function prepareOrcSpriteSheets() {
  const prepared = new Map();
  let maxWidth = 0;
  let maxHeight = 0;

  for (const [name, config] of Object.entries(ORC_SHEETS)) {
    const texture = orcRawSheets.get(name);
    if (!texture) continue;

    const image = texture.image;
    if (image.width !== config.frames * 100 || image.height !== 100) {
      throw new Error(`Unexpected Orc sprite sheet dimensions for ${config.file}.`);
    }

    const scratch = document.createElement('canvas');
    scratch.width = 100;
    scratch.height = 100;
    const context = scratch.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('Could not create a canvas for Orc sprite sheets.');

    const frames = [];
    for (let frame = 0; frame < config.frames; frame++) {
      context.clearRect(0, 0, scratch.width, scratch.height);
      context.drawImage(image, frame * 100, 0, 100, 100, 0, 0, 100, 100);
      const pixels = context.getImageData(0, 0, 100, 100).data;
      let left = 100;
      let top = 100;
      let right = -1;
      let bottom = -1;
      for (let y = 0; y < 100; y++) {
        for (let x = 0; x < 100; x++) {
          if (pixels[(y * 100 + x) * 4 + 3] <= 8) continue;
          left = Math.min(left, x);
          top = Math.min(top, y);
          right = Math.max(right, x);
          bottom = Math.max(bottom, y);
        }
      }
      if (right < left || bottom < top) throw new Error(`Empty frame ${frame} in ${config.file}.`);
      const bounds = { left, top, width: right - left + 1, height: bottom - top + 1 };
      maxWidth = Math.max(maxWidth, bounds.width);
      maxHeight = Math.max(maxHeight, bounds.height);
      frames.push(bounds);
    }
    prepared.set(name, { image, frames, config });
    texture.dispose();
  }

  if (maxWidth === 0 || maxHeight === 0) return;
  orcSpriteAspect = maxWidth / maxHeight;

  for (const [name, entry] of prepared) {
    const canvas = document.createElement('canvas');
    canvas.width = maxWidth * entry.config.frames;
    canvas.height = maxHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not create an Orc animation canvas.');

    entry.frames.forEach((bounds, index) => {
      context.drawImage(
        entry.image,
        index * 100 + bounds.left,
        bounds.top,
        bounds.width,
        bounds.height,
        index * maxWidth + Math.floor((maxWidth - bounds.width) / 2),
        maxHeight - bounds.height,
        bounds.width,
        bounds.height
      );
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1 / entry.config.frames, 1);
    orcSheets.set(name, { texture, frames: entry.config.frames, fps: entry.config.fps, loop: entry.config.loop });
  }
}

function createOrcSpriteAnimator(root, preserve = []) {
  if (!orcSheets.has('idle') || !orcSheets.has('walk')) return null;

  const textures = new Map(
    [...orcSheets].map(([name, sheet]) => [name, sheet.texture.clone()])
  );
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: textures.get('idle'),
    transparent: true,
    alphaTest: 0.02,
    depthWrite: false
  }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(1.9 * orcSpriteAspect, 1.9, 1);
  root.add(sprite);
  for (const child of root.children) {
    if (child !== sprite && !preserve.includes(child)) child.visible = false;
  }
  return { sprite, textures, action: 'idle', sheetName: 'idle', elapsed: 0, frame: -1 };
}

function playOrcSpriteAnimation(animator, action, restart = false) {
  if (!animator) return false;
  const sheetName = action === 'attack'
    ? (Math.random() < 0.5 ? 'attack1' : 'attack2')
    : action;
  const sheet = orcSheets.get(sheetName);
  const texture = animator.textures.get(sheetName);
  if (!sheet || !texture) return false;
  if (!restart && animator.action === action) return true;

  animator.action = action;
  animator.sheetName = sheetName;
  animator.elapsed = 0;
  animator.frame = -1;
  animator.sprite.material.map = texture;
  texture.offset.x = 0;
  return true;
}

function updateOrcSpriteAnimation(animator, dt) {
  const sheet = orcSheets.get(animator.sheetName);
  const texture = animator.textures.get(animator.sheetName);
  if (!sheet || !texture) return;

  animator.elapsed += dt;
  let frame = Math.floor(animator.elapsed * sheet.fps);
  frame = sheet.loop ? frame % sheet.frames : Math.min(frame, sheet.frames - 1);
  if (frame !== animator.frame) {
    animator.frame = frame;
    texture.offset.x = frame / sheet.frames;
  }
}

function disposeOrcSpriteAnimator(animator) {
  if (!animator) return;
  for (const texture of animator.textures.values()) texture.dispose();
  animator.sprite.material.dispose();
}

function box(parent, width, height, depth, material, x, y, z, castShadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function ball(parent, radius, material, x, y, z, scale = [1, 1, 1]) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), material);
  mesh.position.set(x, y, z);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, top, bottom, height, material, x, y, z, sides = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, sides), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function createKnightSword(handBone) {
  const sword = new THREE.Group();
  sword.position.set(-0.28, 0.02, 0.1);
  sword.rotation.z = -Math.PI / 12;
  sword.scale.setScalar(0.82);

  cylinder(sword, 0.022, 0.022, 0.14, materials.skeletonDark, 0, -0.035, 0, 8);
  ball(sword, 0.035, materials.gold, 0, -0.12, 0, [1, 1, 0.8]);
  box(sword, 0.18, 0.035, 0.045, materials.gold, 0, 0.035, 0, false);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.045, 0.055);
  bladeShape.lineTo(0.045, 0.055);
  bladeShape.lineTo(0.034, 0.32);
  bladeShape.lineTo(0, 0.43);
  bladeShape.lineTo(-0.034, 0.32);
  bladeShape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008
  });
  const blade = new THREE.Mesh(bladeGeometry, materials.blade);
  blade.castShadow = true;
  blade.receiveShadow = true;
  sword.add(blade);
  handBone.add(sword);
  return sword;
}

function createKnight() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const capeShape = new THREE.Shape();
  capeShape.moveTo(-0.31, 1.48);
  capeShape.lineTo(0.31, 1.48);
  capeShape.lineTo(0.46, 0.46);
  capeShape.lineTo(0, 0.27);
  capeShape.lineTo(-0.46, 0.46);
  capeShape.closePath();
  const cape = new THREE.Mesh(
    new THREE.ShapeGeometry(capeShape),
    new THREE.MeshStandardMaterial({ color: '#843a3e', map: leatherTexture, roughness: 0.92, side: THREE.DoubleSide })
  );
  cape.position.z = 0.32;
  cape.castShadow = true;
  body.add(cape);

  box(body, 0.7, 0.8, 0.48, materials.darkArmor, 0, 1.12, 0.02);
  box(body, 0.53, 0.56, 0.1, materials.armor, 0, 1.2, -0.28);
  const breastplate = ball(body, 0.39, materials.armor, 0, 1.19, -0.32, [0.93, 1, 0.34]);
  breastplate.scale.z = 0.44;
  box(body, 0.18, 0.12, 0.12, materials.gold, 0, 1.14, -0.38, false);
  box(body, 0.88, 0.18, 0.64, materials.darkArmor, 0, 0.69, 0.01);
  box(body, 0.9, 0.1, 0.66, materials.gold, 0, 0.78, -0.02, false);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.2, 0.62, 0);
  body.add(leftLeg);
  cylinder(leftLeg, 0.14, 0.16, 0.58, materials.armor, 0, -0.27, 0, 8);
  box(leftLeg, 0.26, 0.14, 0.4, materials.darkArmor, 0, -0.56, -0.06);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.2, 0.62, 0);
  body.add(rightLeg);
  cylinder(rightLeg, 0.14, 0.16, 0.58, materials.armor, 0, -0.27, 0, 8);
  box(rightLeg, 0.26, 0.14, 0.4, materials.darkArmor, 0, -0.56, -0.06);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.47, 1.43, 0);
  body.add(leftArm);
  cylinder(leftArm, 0.12, 0.14, 0.54, materials.armor, 0, -0.25, 0, 8);
  ball(leftArm, 0.15, materials.darkArmor, 0, -0.51, -0.02, [1, 0.85, 0.9]);
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.29, 0.12, 6), materials.darkArmor);
  shield.position.set(-0.17, -0.39, -0.18);
  shield.rotation.x = Math.PI / 2;
  shield.rotation.z = Math.PI / 6;
  shield.castShadow = true;
  leftArm.add(shield);
  const shieldBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 6), materials.gold);
  shieldBoss.position.set(-0.17, -0.39, -0.26);
  shieldBoss.rotation.x = Math.PI / 2;
  leftArm.add(shieldBoss);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.47, 1.43, 0);
  body.add(rightArm);
  cylinder(rightArm, 0.12, 0.14, 0.54, materials.armor, 0, -0.25, 0, 8);
  ball(rightArm, 0.15, materials.darkArmor, 0, -0.51, -0.02, [1, 0.85, 0.9]);
  for (const side of [-1, 1]) {
    ball(body, 0.28, materials.darkArmor, side * 0.47, 1.43, 0, [1.18, 0.72, 1.05]);
    ball(body, 0.055, materials.gold, side * 0.47, 1.45, -0.25, [1, 1, 0.5]);
    ball(body, 0.05, materials.gold, side * 0.47, 1.4, 0.22, [1, 1, 0.5]);
  }
  ball(body, 0.34, materials.armor, 0, 1.82, -0.01, [0.9, 1, 0.85]);
  const helmet = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.42, 6), materials.darkArmor);
  helmet.position.set(0, 2.12, 0.01);
  helmet.castShadow = true;
  body.add(helmet);
  box(body, 0.44, 0.12, 0.08, materials.darkArmor, 0, 1.79, -0.31);
  box(body, 0.08, 0.035, 0.025, materials.gold, 0, 1.8, -0.365, false);
  const crest = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.54, 6),
    new THREE.MeshStandardMaterial({ color: '#c95f47', roughness: 0.72 })
  );
  crest.position.set(0, 2.3, 0.06);
  crest.rotation.z = -0.22;
  crest.castShadow = true;
  body.add(crest);
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.5, -0.04);
  rightArm.add(swordPivot);
  const grip = cylinder(swordPivot, 0.045, 0.045, 0.34, materials.skeletonDark, 0, 0, 0.25, 8);
  grip.rotation.x = Math.PI / 2;
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), materials.gold);
  pommel.position.set(0, 0, 0.46);
  pommel.castShadow = true;
  swordPivot.add(pommel);
  box(swordPivot, 0.38, 0.08, 0.09, materials.gold, 0, 0, 0.06);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.1, 0.08);
  bladeShape.lineTo(0.1, 0.08);
  bladeShape.lineTo(0.075, 0.78);
  bladeShape.lineTo(0, 1.08);
  bladeShape.lineTo(-0.075, 0.78);
  bladeShape.closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelSegments: 1,
    bevelSize: 0.018,
    bevelThickness: 0.018
  });
  bladeGeometry.rotateX(-Math.PI / 2);
  const blade = new THREE.Mesh(bladeGeometry, materials.blade);
  blade.position.z = 0.015;
  blade.castShadow = true;
  blade.receiveShadow = true;
  swordPivot.add(blade);
  const bladeEdge = box(swordPivot, 0.018, 0.02, 0.7, new THREE.MeshStandardMaterial({
    color: '#ffffff',
    metalness: 0.86,
    roughness: 0.12,
    emissive: '#b4d7e2',
    emissiveIntensity: 0.28
  }), 0.055, 0.065, -0.4, false);
  bladeEdge.rotation.x = 0;
  root.position.y = 0.08;
  scene.add(root);
  return { root, swordPivot, body, leftLeg, rightLeg, leftArm, rightArm };
}

function makeHealthBar(root, type) {
  const canvasTexture = document.createElement('canvas');
  canvasTexture.width = 256;
  canvasTexture.height = 32;
  const context = canvasTexture.getContext('2d');
  const texture = new THREE.CanvasTexture(canvasTexture);
  texture.colorSpace = THREE.SRGBColorSpace;
  const color = type === 'dragon' ? '#f26b4a' : type === 'slime' ? '#b7f36a' : type === 'orc' ? '#f0a755' : '#f17b69';
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false
  }));
  sprite.scale.set(type === 'dragon' ? 2.6 : 1.28, type === 'dragon' ? 0.24 : 0.16, 1);
  sprite.renderOrder = 10;
  sprite.position.y = type === 'dragon' ? 4.25 : type === 'slime' ? 1.56 : type === 'orc' ? 2.48 : 2.2;
  root.add(sprite);

  function draw(progress) {
    context.clearRect(0, 0, canvasTexture.width, canvasTexture.height);
    context.beginPath();
    context.roundRect(2, 2, 252, 28, 9);
    context.fillStyle = '#171a15';
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = '#e0d4ac';
    context.stroke();
    const width = Math.max(0, 244 * Math.min(1, progress));
    if (width > 0) {
      const gradient = context.createLinearGradient(6, 0, 250, 0);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, '#fff0bd');
      context.beginPath();
      context.roundRect(6, 6, width, 20, 6);
      context.fillStyle = gradient;
      context.fill();
    }
    texture.needsUpdate = true;
  }

  draw(1);
  return {
    sprite,
    update: draw,
    dispose() {
      texture.dispose();
      sprite.material.dispose();
    }
  };
}

function createDragon(root) {
  const body = ball(root, 0.96, materials.dragon, 0, 1.55, 0.05, [1.12, 0.86, 1.42]);
  ball(root, 0.7, materials.dragonBelly, 0, 1.37, -0.34, [0.94, 0.57, 1.05]);
  ball(root, 0.56, materials.dragon, 0, 2.04, -0.82, [0.78, 0.82, 1.12]);

  const head = new THREE.Group();
  head.position.set(0, 2.42, -1.35);
  root.add(head);
  ball(head, 0.47, materials.dragon, 0, 0, 0, [1.12, 0.88, 1.08]);
  ball(head, 0.3, materials.dragon, 0, -0.16, -0.42, [0.9, 0.62, 1.18]);
  for (const side of [-1, 1]) {
    ball(head, 0.09, materials.gold, side * 0.31, 0.1, -0.32, [1, 0.8, 0.7]);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.58, 6), materials.bone);
    horn.position.set(side * 0.28, 0.48, 0.08);
    horn.rotation.z = side * -0.32;
    horn.rotation.x = -0.18;
    horn.castShadow = true;
    head.add(horn);
  }
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.22, -0.38);
  head.add(jaw);
  ball(jaw, 0.27, materials.dragonBelly, 0, -0.08, -0.17, [0.88, 0.36, 0.82]);

  const wings = [];
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(0.72, 0.3);
  wingShape.lineTo(1.72, 0.9);
  wingShape.lineTo(1.52, 0.18);
  wingShape.lineTo(1.43, -0.63);
  wingShape.lineTo(0.86, -0.36);
  wingShape.lineTo(0.36, -0.68);
  wingShape.closePath();
  const wingGeometry = new THREE.ShapeGeometry(wingShape);
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    wing.position.set(side * 0.72, 2.02, 0.18);
    wing.scale.x = side;
    const membrane = new THREE.Mesh(wingGeometry, materials.dragonWing);
    membrane.castShadow = true;
    wing.add(membrane);
    const ribMaterial = new THREE.LineBasicMaterial({ color: '#bc6a49' });
    for (const point of [[0.72, 0.3], [1.72, 0.9], [1.52, 0.18], [1.43, -0.63], [0.86, -0.36], [0.36, -0.68]]) {
      const rib = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0.01), new THREE.Vector3(point[0], point[1], 0.01)]),
        ribMaterial
      );
      wing.add(rib);
    }
    root.add(wing);
    wings.push({ group: wing, side });
  }

  const hands = [];
  for (const side of [-1, 1]) {
    const hand = new THREE.Group();
    hand.position.set(side * 0.82, 1.8, -0.48);
    cylinder(hand, 0.18, 0.21, 0.62, materials.dragon, 0, -0.25, 0, 8);
    ball(hand, 0.24, materials.dragon, 0, -0.57, -0.1, [1, 0.8, 1]);
    for (let clawIndex = -1; clawIndex <= 1; clawIndex++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 5), materials.bone);
      claw.position.set(clawIndex * 0.15, -0.68, -0.29);
      claw.rotation.x = -Math.PI / 2;
      claw.castShadow = true;
      hand.add(claw);
    }
    root.add(hand);
    hands.push({ group: hand, side });
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.48, 0.82, 0.45);
    cylinder(leg, 0.22, 0.27, 0.62, materials.dragon, 0, -0.26, 0, 8);
    box(leg, 0.48, 0.2, 0.58, materials.dragon, 0, -0.57, -0.16);
    root.add(leg);
    legs.push({ group: leg, side });
  }

  for (let segment = 0; segment < 4; segment++) {
    const radius = 0.36 - segment * 0.075;
    ball(root, radius, materials.dragon, 0, 1.42 - segment * 0.08, 1.15 + segment * 0.48, [0.88, 0.82, 1.18]);
  }
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.62, 6), materials.dragon);
  tailTip.position.set(0, 1.18, 3.05);
  tailTip.rotation.x = Math.PI / 2;
  root.add(tailTip);

  const breath = new THREE.Group();
  breath.position.set(0, 2.22, -2.35);
  breath.visible = false;
  const outerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.72, 3.8, 12), materials.dragonFire);
  outerFlame.rotation.x = -Math.PI / 2;
  outerFlame.position.z = -1.9;
  breath.add(outerFlame);
  const innerFlame = new THREE.Mesh(new THREE.ConeGeometry(0.38, 3.2, 10), materials.dragonInnerFire);
  innerFlame.rotation.x = -Math.PI / 2;
  innerFlame.position.z = -1.6;
  breath.add(innerFlame);
  const fireLight = new THREE.PointLight('#ff702b', 0, 6, 2);
  fireLight.position.z = -0.6;
  breath.add(fireLight);
  root.add(breath);

  return { body, head, jaw, wings, hands, legs, breath, fireLight };
}

function makeEnemy(name, wave) {
  const root = new THREE.Group();
  let hp;
  let speed;
  let damage;
  let reward;
  let scale = 1;
  let attackArm = null;
  let attackWeapon = null;
  let slimeBody = null;
  let dragonParts = null;
  const legs = [];

  if (name === 'orc') {
    hp = 72 + wave * 9;
    speed = 1.3 + Math.min(wave * 0.025, 0.35);
    damage = 15 + Math.floor(wave * 1.1);
    reward = 14 + Math.floor(wave * 1.5);
    box(root, 0.88, 1.02, 0.57, materials.orcCloth, 0, 1.02, 0.02);
    ball(root, 0.47, materials.orcSkin, 0, 1.8, -0.03, [1, 1, 0.9]);
    box(root, 0.55, 0.14, 0.1, materials.skeletonDark, 0, 2.03, -0.38);
    box(root, 0.16, 0.76, 0.1, materials.skeletonDark, 0, 1.08, -0.31).rotation.z = 0.48;
    box(root, 0.16, 0.76, 0.1, materials.skeletonDark, 0, 1.08, -0.32).rotation.z = -0.48;
    for (const side of [-1, 1]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), materials.bone);
      tusk.position.set(side * 0.22, 1.53, -0.35);
      tusk.rotation.z = side * -0.16;
      tusk.castShadow = true;
      root.add(tusk);
      cylinder(root, 0.15, 0.19, 0.65, materials.orcSkin, side * 0.55, 1.05, 0, 8);
      const leg = new THREE.Group();
      leg.position.set(side * 0.25, 0.65, 0);
      cylinder(leg, 0.15, 0.18, 0.53, materials.orcSkin, 0, -0.27, 0, 7);
      box(leg, 0.31, 0.14, 0.38, materials.skeletonDark, 0, -0.56, -0.06);
      root.add(leg);
      legs.push(leg);
      ball(root, 0.055, materials.gold, side * 0.19, 1.86, -0.43, [1, 0.8, 0.45]);
      ball(root, 0.3, materials.skeletonDark, side * 0.58, 1.47, 0.02, [1.2, 0.72, 1]);
      for (let spike = 0; spike < 3; spike++) {
        const point = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 5), materials.gold);
        point.position.set(side * (0.46 + spike * 0.12), 1.69, -0.02 + spike * 0.11);
        point.rotation.z = side * -0.32;
        point.castShadow = true;
        root.add(point);
      }
    }
    box(root, 0.65, 0.18, 0.67, materials.skeletonDark, 0, 0.52, 0.02);
    const club = new THREE.Group();
    club.position.set(-0.76, 0.86, -0.04);
    club.rotation.z = -0.45;
    cylinder(club, 0.075, 0.12, 1.05, new THREE.MeshStandardMaterial({ color: '#79502f', map: leatherTexture, roughness: 0.88 }), 0, 0, 0, 7);
    const clubHead = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), materials.darkArmor);
    clubHead.position.y = 0.57;
    clubHead.castShadow = true;
    club.add(clubHead);
    root.add(club);
    attackWeapon = club;
  } else if (name === 'slime') {
    hp = 38 + wave * 5;
    speed = 1.65 + Math.min(wave * 0.025, 0.35);
    damage = 8 + Math.floor(wave * 0.7);
    reward = 8 + Math.floor(wave * 1.1);
    scale = 0.82;
    const body = ball(root, 0.74, materials.slime, 0, 0.7, 0, [1.12, 0.8, 1]);
    body.userData.slime = true;
    slimeBody = body;
    ball(root, 0.18, new THREE.MeshBasicMaterial({ color: '#e5ff9a', transparent: true, opacity: 0.72 }), -0.24, 1.05, -0.25, [1, 0.55, 0.75]);
    for (const side of [-1, 1]) {
      ball(root, 0.11, materials.eye, side * 0.22, 0.74, -0.58, [0.8, 1, 0.55]);
      ball(root, 0.04, new THREE.MeshBasicMaterial({ color: '#f5f0d7' }), side * 0.19, 0.77, -0.625, [0.6, 0.6, 0.5]);
    }
    const mouth = box(root, 0.19, 0.035, 0.035, materials.eye, 0, 0.48, -0.665, false);
    mouth.rotation.z = -0.08;
    for (let spot = 0; spot < 5; spot++) {
      const angle = spot * 2.4;
      const dot = ball(root, 0.055 + (spot % 2) * 0.025, new THREE.MeshBasicMaterial({ color: '#d8ff8a', transparent: true, opacity: 0.7 }), Math.sin(angle) * 0.43, 0.92 + (spot % 2) * 0.16, Math.cos(angle) * 0.43, [1, 0.65, 0.7]);
      dot.userData.slimeSpot = true;
    }
  } else if (name === 'dragon') {
    hp = 520;
    speed = 0.92;
    damage = 18;
    reward = 150;
    scale = 1.35;
    dragonParts = createDragon(root);
  } else {
    hp = 48 + wave * 6;
    speed = 1.85 + Math.min(wave * 0.03, 0.4);
    damage = 10 + Math.floor(wave * 0.8);
    reward = 10 + Math.floor(wave * 1.2);
    box(root, 0.4, 0.13, 0.4, materials.bone, 0, 0.67, 0.02);
    cylinder(root, 0.065, 0.08, 0.66, materials.bone, 0, 1.05, 0.02, 6);
    for (let rib = 0; rib < 4; rib++) {
      const ribMesh = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.036, 5, 12), materials.bone);
      ribMesh.rotation.x = Math.PI / 2;
      ribMesh.position.set(0, 0.82 + rib * 0.16, 0.02);
      ribMesh.castShadow = true;
      ribMesh.receiveShadow = true;
      root.add(ribMesh);
    }
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.set(side * 0.2, 0.61, 0);
      cylinder(leg, 0.08, 0.09, 0.52, materials.bone, 0, -0.26, 0, 6);
      box(leg, 0.2, 0.11, 0.35, materials.skeletonDark, 0, -0.53, -0.07);
      root.add(leg);
      legs.push(leg);
      if (side === 1) {
        attackArm = new THREE.Group();
        attackArm.position.set(0.4, 1.28, 0);
        cylinder(attackArm, 0.065, 0.08, 0.5, materials.bone, 0, -0.25, 0, 6);
        ball(attackArm, 0.09, materials.skeletonDark, 0, -0.5, -0.02);
        root.add(attackArm);
      } else {
        cylinder(root, 0.065, 0.08, 0.5, materials.bone, side * 0.4, 1.03, 0, 6);
        ball(root, 0.09, materials.skeletonDark, side * 0.4, 0.78, -0.02);
      }
    }
    ball(root, 0.29, materials.bone, 0, 1.7, -0.04, [0.92, 1, 0.85]);
    box(root, 0.33, 0.08, 0.06, materials.skeletonDark, 0, 1.68, -0.29, false);
    box(root, 0.29, 0.09, 0.08, materials.bone, 0, 1.5, -0.25);
    for (let tooth = -2; tooth <= 2; tooth++) box(root, 0.035, 0.07, 0.045, materials.skeletonDark, tooth * 0.05, 1.48, -0.305, false);
    for (const side of [-1, 1]) {
      ball(root, 0.095, materials.eye, side * 0.12, 1.75, -0.29, [1, 0.9, 0.65]);
      ball(root, 0.035, materials.gold, side * 0.12, 1.75, -0.33, [1, 0.9, 0.65]);
    }
    const sword = new THREE.Group();
    sword.position.set(0.17, -0.38, -0.03);
    sword.rotation.z = -0.3;
    cylinder(sword, 0.025, 0.035, 0.48, materials.skeletonDark, 0, 0, 0.06, 6);
    box(sword, 0.24, 0.06, 0.07, materials.gold, 0, 0, -0.02);
    box(sword, 0.1, 0.055, 0.55, materials.blade, 0, 0.02, -0.34);
    attackArm.add(sword);
    attackWeapon = sword;
  }

  root.scale.setScalar(scale);
  root.traverse(object => {
    if (object.isMesh) object.castShadow = true;
  });
  const healthFill = makeHealthBar(root, name);
  const angle = Math.random() * Math.PI * 2;
  const radius = name === 'dragon' ? 6.4 : 8.1 + Math.random() * 0.6;
  root.position.set(Math.sin(angle) * radius, 0.08, Math.cos(angle) * radius);
  scene.add(root);
  const enemy = {
    name,
    root,
    baseScale: scale,
    hp,
    maxHp: hp,
    healthBar: healthFill,
    speed,
    damage,
    reward,
    attackArm,
    attackWeapon,
    slimeBody,
    dragonParts,
    legs,
    fireZones: [],
    bossAttack: null,
    bossAttackIndex: 0,
    attackTimer: name === 'dragon' ? 2 : 0.3 + Math.random(),
    attackTime: 0,
    attackHitDone: false,
    phase: Math.random() * Math.PI * 2,
    hitTime: 0,
    hitReactionTime: 0,
    knockback: new THREE.Vector3()
  };
  if (name === 'skeleton') {
    const visual = tryAttachKayKitSkeleton(root, [healthFill.sprite]);
    if (visual) {
      enemy.animation = visual.animation;
      playCharacterAnimation(enemy.animation, 'idle');
    }
  }
  if (name === 'orc') {
    enemy.spriteAnimator = createOrcSpriteAnimator(root, [healthFill.sprite]);
    if (enemy.spriteAnimator) playOrcSpriteAnimation(enemy.spriteAnimator, 'idle');
  }
  return enemy;
}

function makeKnightAtCenter() {
  if (player.root) scene.remove(player.root);
  const knight = createKnight();
  player.root = knight.root;
  player.body = knight.body;
  player.swordPivot = knight.swordPivot;
  player.leftLeg = knight.leftLeg;
  player.rightLeg = knight.rightLeg;
  player.leftArm = knight.leftArm;
  player.rightArm = knight.rightArm;
}

async function loadGameAssets() {
  const failures = [];
  const assets = [
    ...Object.entries(KENNEY_FILES).map(([key, file]) => ({ group: 'Kenney', folder: 'kenney', key, file })),
    ...Object.entries(KAYKIT_FILES).map(([key, file]) => ({ group: 'KayKit', folder: 'kaykit', key, file })),
    ...Object.entries(ORC_SHEETS).map(([key, config]) => ({ group: 'Orc', folder: 'orc', key, file: config.file }))
  ];

  await Promise.all(assets.map(async asset => {
    const url = new URL(`./assets/${asset.folder}/${asset.file}`, import.meta.url);
    try {
      if (asset.group === 'Orc') {
        orcRawSheets.set(asset.key, await textureLoader.loadAsync(url.href));
        return;
      }

      const gltf = await gltfLoader.loadAsync(url.href);
      if (asset.group === 'Kenney') {
        kenneyAssets.set(asset.key, gltf);
      } else if (asset.key === 'skeleton') {
        kaykitAssets.set(asset.key, gltf);
      } else {
        kaykitAnimationClips.push(...gltf.animations);
      }
    } catch (error) {
      failures.push(`${asset.group} ${asset.key}`);
      console.error(`Could not load ${asset.group} asset ${url.href}; using the procedural fallback where available.`, error);
    }
  }));

  try {
    prepareOrcSpriteSheets();
  } catch (error) {
    failures.push('Orc sprite sheets');
    console.error('Could not prepare Orc sprite sheets; using the procedural model instead.', error);
    orcSheets.clear();
  }

  const knight = tryAttachKenneyCharacter(
    player.root,
    'knight',
    2.2,
    [],
    [
      { asset: 'shield', bone: 'arm-left', scale: 0.72, position: [0.28, 0.02, 0.16], rotation: [0, 0, 0] }
    ]
  );
  if (knight) {
    player.animation = knight.animation;
    const rightArm = knight.model.getObjectByName('arm-right');
    if (rightArm) player.assetSword = createKnightSword(rightArm);
    else console.error('Kenney knight model is missing the arm-right bone; the procedural sword remains in use.');
    playCharacterAnimation(player.animation, 'idle');
  }

  ui.startButton.disabled = false;
  ui.status.textContent = failures.length
    ? 'Vissa speltillgångar kunde inte laddas. Procedurmodeller används där det behövs.'
    : 'Speltillgångar laddade. Arenan väntar på dig.';
}

function clearEnemies() {
  for (const enemy of state.enemies) {
    removeDragonFireZones(enemy);
    scene.remove(enemy.root);
    enemy.healthBar.dispose();
  }
  state.enemies.length = 0;
  for (const effect of state.effects) {
    scene.remove(effect.mesh);
    if (effect.death) disposeOrcSpriteAnimator(effect.spriteAnimator);
  }
  state.effects.length = 0;
}

function setScreens(active) {
  ui.ready.hidden = active !== 'ready';
  ui.shop.hidden = active !== 'shop';
  ui.gameover.hidden = active !== 'gameover';
  ui.victory.hidden = active !== 'victory';
}

function updateHud() {
  ui.wave.textContent = String(state.wave);
  ui.gold.textContent = String(state.gold);
  ui.hp.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
  ui.healthFill.style.width = `${Math.max(0, player.hp / player.maxHp * 100)}%`;
  ui.healthFill.style.background = player.hp / player.maxHp < 0.3 ? '#e87463' : '#c9e883';
  ui.enemyCount.textContent = `FIENDER: ${state.enemies.length + state.spawnQueue}`;
  ui.shopGold.textContent = String(state.gold);
  document.querySelectorAll('.shop-item').forEach(button => {
    const price = Number(button.querySelector('b').textContent.replace(/[^\d]/g, ''));
    button.disabled = state.gold < price;
  });
}

function startRun() {
  clearEnemies();
  state.mode = 'wave';
  state.wave = 0;
  state.gold = 0;
  state.spawnQueue = 0;
  state.spawnIndex = 0;
  player.hp = 100;
  player.maxHp = 100;
  player.damage = 28;
  player.speed = 5.2;
  player.attackTime = 0;
  player.attackCooldown = 0;
  player.attackHitDone = false;
  player.invulnerable = 0;
  playCharacterAnimation(player.animation, 'idle');
  player.direction.set(0, 0, -1);
  player.root.position.set(0, 0.08, 0);
  player.root.rotation.y = 0;
  beginWave();
}

function beginWave() {
  state.wave++;
  state.mode = 'wave';
  state.spawnIndex = 0;
  if (state.wave === 5) {
    state.spawnQueue = 0;
    state.spawnTimer = 0;
    state.enemies.push(makeEnemy('dragon', state.wave));
  } else {
    state.spawnQueue = Math.min(5 + state.wave * 2, 28);
    state.spawnTimer = 0.5;
  }
  setScreens('playing');
  ui.status.textContent = state.wave === 5 ? 'VÅG 5 — DEN URÅLDRIGA DRAKEN' : `VÅG ${state.wave} — FIENDER NÄRMAR SIG`;
  updateHud();
}

function completeWave() {
  if (state.mode !== 'wave' || state.spawnQueue > 0 || state.enemies.length > 0) return;
  if (state.wave === 5) {
    state.mode = 'victory';
    ui.status.textContent = 'DRAKEN ÄR BESEGRAD — ARENAN ÄR RÄDDAD';
    setScreens('victory');
    updateHud();
    return;
  }
  state.mode = 'shop';
  ui.finishedWave.textContent = String(state.wave);
  ui.shopMessage.textContent = 'Du kan handla flera gånger om du har råd.';
  ui.status.textContent = `VÅG ${state.wave} KLAR`;
  setScreens('shop');
  updateHud();
}

function spawnEnemy() {
  const index = state.spawnIndex++;
  let type = 'skeleton';
  if (state.wave >= 2 && index % 4 === 3) type = 'orc';
  else if (index % 3 === 2) type = 'slime';
  const enemy = makeEnemy(type, state.wave);
  state.enemies.push(enemy);
  state.spawnQueue--;
}

function makeSparks(position, color = '#ffe69a') {
  for (let i = 0; i < 8; i++) {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 7, 6), material);
    mesh.position.copy(position);
    scene.add(mesh);
    const velocity = new THREE.Vector3((Math.random() - 0.5) * 4.5, 1 + Math.random() * 3, (Math.random() - 0.5) * 4.5);
    state.effects.push({ mesh, velocity, life: 0.38 + Math.random() * 0.22, age: 0 });
  }
}

function makeSlash() {
  const material = new THREE.MeshBasicMaterial({
    color: '#eafaff',
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const shape = new THREE.Shape();
  if (player.assetSword) {
    shape.moveTo(-0.025, -0.02);
    shape.quadraticCurveTo(-0.24, 0.2, -0.04, 0.43);
    shape.lineTo(0.045, 0.37);
    shape.quadraticCurveTo(-0.12, 0.18, 0.035, 0.015);
  } else {
    shape.moveTo(-0.12, 0.08);
    shape.quadraticCurveTo(-0.55, 0.62, -0.12, 1.18);
    shape.lineTo(0.06, 1.04);
    shape.quadraticCurveTo(-0.34, 0.56, 0.08, 0.14);
  }
  shape.closePath();
  const geometry = new THREE.ShapeGeometry(shape, 16);
  if (!player.assetSword) geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  if (player.assetSword) mesh.position.z = 0.035;
  else mesh.position.y = 0.08;
  mesh.visible = true;
  (player.assetSword || player.swordPivot).add(mesh);
  state.effects.push({ mesh, velocity: new THREE.Vector3(), life: 0.19, age: 0, slash: true });
}

function makeEnemyDeathEffect(enemy) {
  let animation = null;
  let life = 0;
  if (enemy.spriteAnimator) {
    const deathSheet = orcSheets.get('death');
    if (!deathSheet || !playOrcSpriteAnimation(enemy.spriteAnimator, 'death', true)) return false;
    life = deathSheet.frames / deathSheet.fps;
  } else if (enemy.animation && playCharacterAnimation(enemy.animation, 'death', 0.85)) {
    animation = enemy.animation;
    life = 0.85;
  } else {
    return false;
  }

  enemy.healthBar.dispose();
  enemy.root.scale.setScalar(enemy.baseScale);
  state.effects.push({
    death: true,
    mesh: enemy.root,
    animation,
    spriteAnimator: enemy.spriteAnimator,
    age: 0,
    life
  });
  return true;
}

function makeEnemyHitEffect(enemy) {
  const color = enemy.name === 'dragon' ? '#ff7047' : enemy.name === 'slime' ? '#b9ff66' : enemy.name === 'orc' ? '#ff9b56' : '#fff1ca';
  const position = enemy.root.position.clone().add(new THREE.Vector3(0, enemy.name === 'dragon' ? 2 : 1, 0));
  makeSparks(position, color);

  const material = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.48,
    wireframe: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), material);
  flash.position.copy(position);
  const baseScale = enemy.name === 'dragon'
    ? new THREE.Vector3(2.2, 2.5, 2.2)
    : enemy.name === 'orc'
    ? new THREE.Vector3(1.45, 1.8, 1.2)
    : enemy.name === 'slime'
      ? new THREE.Vector3(1.1, 0.9, 1.1)
      : new THREE.Vector3(0.9, 1.45, 0.9);
  flash.scale.copy(baseScale);
  scene.add(flash);
  state.effects.push({ mesh: flash, velocity: new THREE.Vector3(), life: 0.2, age: 0, hitFlash: true, baseScale });
}

function attack() {
  if (state.mode !== 'wave' || player.attackCooldown > 0) return;
  player.attackTime = ATTACK_DURATION;
  player.attackCooldown = ATTACK_COOLDOWN;
  player.attackHitDone = false;
  playCharacterAnimation(player.animation, 'attack-melee-right', ATTACK_DURATION);
}

function resolveAttack() {
  makeSlash();
  const origin = player.root.position;
  const forward = player.direction;
  let hit = false;
  for (const enemy of state.enemies) {
    const offset = temporaryVector.copy(enemy.root.position).sub(origin);
    const distance = offset.length();
    if (distance > (enemy.name === 'dragon' ? 3.2 : 2.25)) continue;
    offset.normalize();
    if (forward.dot(offset) < 0.12) continue;
    enemy.hp -= player.damage;
    enemy.hitTime = 0.13;
    enemy.hitReactionTime = enemy.name === 'orc' ? 0.28 : 0.22;
    if (enemy.spriteAnimator) {
      playOrcSpriteAnimation(enemy.spriteAnimator, 'hurt', true);
    } else if (enemy.animation) {
      playCharacterAnimation(enemy.animation, 'hit', enemy.hitReactionTime);
    }
    enemy.root.userData.hitScale = 1.12;
    enemy.healthBar.update(enemy.hp / enemy.maxHp);
    makeEnemyHitEffect(enemy);
    enemy.knockback.addScaledVector(offset, 5.5);
    hit = true;
  }
  if (hit) ui.status.textContent = 'TRÄFF!';
}

function takeDamage(amount) {
  if (player.invulnerable > 0 || state.mode !== 'wave') return;
  player.hp = Math.max(0, player.hp - amount);
  player.invulnerable = 0.62;
  makeSparks(player.root.position.clone().add(new THREE.Vector3(0, 1.1, 0)), '#ff9075');
  updateHud();
  if (player.hp <= 0) {
    state.mode = 'gameover';
    document.getElementById('final-wave').textContent = String(state.wave);
    ui.status.textContent = 'DU BLEV ÖVERMANNAD';
    setScreens('gameover');
  }
}

function updatePlayer(dt) {
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  if (player.attackTime > 0) {
    player.attackTime = Math.max(0, player.attackTime - dt);
    const elapsed = ATTACK_DURATION - player.attackTime;
    if (!player.attackHitDone && elapsed >= ATTACK_HIT_TIME) {
      resolveAttack();
      player.attackHitDone = true;
    }
  }
  player.invulnerable = Math.max(0, player.invulnerable - dt);

  let x = 0;
  let z = 0;
  if (keys.has('a') || keys.has('arrowleft') || keys.has('left')) x -= 1;
  if (keys.has('d') || keys.has('arrowright') || keys.has('right')) x += 1;
  if (keys.has('w') || keys.has('arrowup') || keys.has('up')) z -= 1;
  if (keys.has('s') || keys.has('arrowdown') || keys.has('down')) z += 1;
  if (state.mode === 'wave' && (x !== 0 || z !== 0)) {
    const length = Math.hypot(x, z);
    x /= length;
    z /= length;
    player.root.position.x += x * player.speed * dt;
    player.root.position.z += z * player.speed * dt;
  }

  player.root.position.y = 0.08 + Math.sin(state.time * 8) * (x !== 0 || z !== 0 ? 0.045 : 0.012);
  const limit = 8.8;
  const radius = Math.hypot(player.root.position.x, player.root.position.z);
  if (radius > limit) {
    player.root.position.x *= limit / radius;
    player.root.position.z *= limit / radius;
  }
  player.root.rotation.y = Math.atan2(-player.direction.x, -player.direction.z);
  const walking = x !== 0 || z !== 0;
  const stride = walking ? Math.sin(state.time * 11) * 0.44 : Math.sin(state.time * 1.7) * 0.025;
  const attackElapsed = ATTACK_DURATION - player.attackTime;
  let lift = 0;
  let downstroke = 0;
  let shoulderPitch = 0;
  let shoulderSweep = 0;
  let wristPitch = 0;
  if (player.attackTime > 0 && attackElapsed < 0.075) {
    const t = Math.min(1, attackElapsed / 0.075);
    lift = t * t * (3 - 2 * t);
    shoulderPitch = lift * 2;
    shoulderSweep = lift * -0.18;
    wristPitch = lift * -0.25;
  } else if (player.attackTime > 0 && attackElapsed < 0.18) {
    const t = Math.min(1, (attackElapsed - 0.075) / 0.105);
    downstroke = t * t * (3 - 2 * t);
    shoulderPitch = 2 - downstroke * 1.35;
    shoulderSweep = -0.18 + downstroke * 0.18;
    wristPitch = -0.25 - downstroke * 0.95;
  } else if (player.attackTime > 0) {
    const t = Math.min(1, (attackElapsed - 0.18) / (ATTACK_DURATION - 0.18));
    const recovery = t * t * (3 - 2 * t);
    shoulderPitch = 0.65 * (1 - recovery);
    wristPitch = -1.2 * (1 - recovery);
  }
  player.leftLeg.rotation.x = stride;
  player.rightLeg.rotation.x = -stride;
  player.leftArm.rotation.x = -stride * 0.28;
  player.rightArm.rotation.x = stride * 0.22 + shoulderPitch;
  player.rightArm.rotation.z = shoulderSweep;
  player.body.rotation.z = walking ? -x * 0.045 : Math.sin(state.time * 1.8) * 0.012;
  player.swordPivot.rotation.x = wristPitch;
  player.swordPivot.rotation.y = 0;
  player.swordPivot.rotation.z = 0;
  if (player.animation && player.attackTime <= 0) {
    playCharacterAnimation(player.animation, walking ? 'walk' : 'idle');
  }
  player.root.visible = player.invulnerable <= 0 || Math.floor(state.time * 18) % 2 === 0;
}

function easeAttack(progress) {
  const t = Math.max(0, Math.min(1, progress));
  return t * t * (3 - 2 * t);
}

function updateEnemyAttackPose(enemy, progress) {
  if (enemy.animation) return;
  if (enemy.name === 'skeleton') {
    let armPitch;
    let wristPitch;
    if (progress < 0.27) {
      const windup = easeAttack(progress / 0.27);
      armPitch = windup * 1.5;
      wristPitch = windup * -0.2;
    } else if (progress < 0.72) {
      const swing = easeAttack((progress - 0.27) / 0.45);
      armPitch = 1.5 - swing * 1.1;
      wristPitch = -0.2 - swing * 0.8;
    } else {
      const recovery = easeAttack((progress - 0.72) / 0.28);
      armPitch = 0.4 * (1 - recovery);
      wristPitch = -1 * (1 - recovery);
    }
    enemy.attackArm.rotation.x = armPitch;
    enemy.attackWeapon.rotation.x = wristPitch;
  } else if (enemy.name === 'orc') {
    let clubPitch;
    let clubSweep;
    if (progress < 0.32) {
      const windup = easeAttack(progress / 0.32);
      clubPitch = windup * 0.75;
      clubSweep = -0.45 - windup * 0.2;
    } else if (progress < 0.7) {
      const swing = easeAttack((progress - 0.32) / 0.38);
      clubPitch = 0.75 - swing * 1.7;
      clubSweep = -0.65 + swing * 1.05;
    } else {
      const recovery = easeAttack((progress - 0.7) / 0.3);
      clubPitch = -0.95 * (1 - recovery);
      clubSweep = 0.4 - recovery * 0.85;
    }
    enemy.attackWeapon.rotation.x = clubPitch;
    enemy.attackWeapon.rotation.z = clubSweep;
  } else {
    const jump = Math.sin(progress * Math.PI);
    const squash = progress < 0.22
      ? easeAttack(progress / 0.22)
      : progress > 0.78
        ? easeAttack((1 - progress) / 0.22)
        : 0;
    const breathing = Math.sin(state.time * 6 + enemy.phase) * 0.08;
    enemy.root.position.y = 0.08 + Math.sin(state.time * 5 + enemy.phase) * 0.08 + jump * 0.42;
    enemy.slimeBody.scale.set(
      1.12 * (1 + squash * 0.16 - jump * 0.08),
      0.78 + breathing - squash * 0.18 + jump * 0.4,
      1 + squash * 0.12 - jump * 0.08
    );
  }
}

function makeFireWarning(position) {
  const group = new THREE.Group();
  group.position.set(position.x, 0.09, position.z);
  const marker = new THREE.Mesh(
    new THREE.CircleGeometry(0.82, 32),
    new THREE.MeshBasicMaterial({ color: '#ff4b28', transparent: true, opacity: 0.2, depthWrite: false })
  );
  marker.rotation.x = -Math.PI / 2;
  group.add(marker);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.78, 0.045, 6, 40),
    new THREE.MeshBasicMaterial({ color: '#ff9a37', transparent: true, opacity: 0.72, depthWrite: false })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.025;
  group.add(ring);
  scene.add(group);
  return { group, marker, ring, position: position.clone(), pillar: null, innerPillar: null, age: 0, erupted: false };
}

function eruptFireZone(zone) {
  const outer = new THREE.Mesh(
    new THREE.ConeGeometry(0.68, 2.8, 10),
    new THREE.MeshBasicMaterial({ color: '#ff5625', transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  outer.position.y = 1.3;
  outer.scale.y = 0.08;
  zone.group.add(outer);
  const inner = new THREE.Mesh(
    new THREE.ConeGeometry(0.34, 2.2, 8),
    new THREE.MeshBasicMaterial({ color: '#ffd36b', transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  inner.position.y = 1.1;
  inner.scale.y = 0.08;
  zone.group.add(inner);
  zone.pillar = outer;
  zone.innerPillar = inner;
  zone.erupted = true;
}

function updateDragonFireZones(enemy, dt) {
  for (let i = enemy.fireZones.length - 1; i >= 0; i--) {
    const zone = enemy.fireZones[i];
    zone.age += dt;
    if (zone.age < 0.82) {
      const pulse = 0.5 + Math.sin(state.time * 17) * 0.5;
      zone.marker.material.opacity = 0.16 + pulse * 0.24;
      zone.ring.material.opacity = 0.55 + pulse * 0.4;
      zone.group.scale.setScalar(0.88 + pulse * 0.14);
    } else {
      if (!zone.erupted) eruptFireZone(zone);
      const eruptionTime = zone.age - 0.82;
      const strength = Math.min(1, eruptionTime * 8);
      zone.pillar.scale.y = 0.08 + strength * (1 + Math.sin(state.time * 25) * 0.12);
      zone.innerPillar.scale.y = 0.08 + strength * (1 + Math.sin(state.time * 31 + 1) * 0.12);
      zone.pillar.material.opacity = Math.max(0, 0.86 * (1 - eruptionTime / 0.58));
      zone.innerPillar.material.opacity = Math.max(0, 0.95 * (1 - eruptionTime / 0.48));
      if (zone.age >= 1.42) {
        scene.remove(zone.group);
        zone.group.traverse(object => {
          if (object.geometry) object.geometry.dispose();
          if (object.material && object.material !== materials.dragonFire) object.material.dispose();
        });
        enemy.fireZones.splice(i, 1);
      }
    }
  }
}

function removeDragonFireZones(enemy) {
  for (const zone of enemy.fireZones) {
    scene.remove(zone.group);
    zone.group.traverse(object => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) object.material.dispose();
    });
  }
  enemy.fireZones.length = 0;
}

function createDragonStompZones(enemy) {
  const dx = player.root.position.x - enemy.root.position.x;
  const dz = player.root.position.z - enemy.root.position.z;
  const distance = Math.hypot(dx, dz) || 1;
  const sideX = -dz / distance;
  const sideZ = dx / distance;
  const target = player.root.position;
  const positions = [
    new THREE.Vector3(target.x, 0, target.z),
    new THREE.Vector3(target.x + sideX * 1.3, 0, target.z + sideZ * 1.3),
    new THREE.Vector3(target.x - sideX * 1.3, 0, target.z - sideZ * 1.3)
  ];
  for (const position of positions) {
    const radius = Math.hypot(position.x, position.z);
    if (radius > 8.55) {
      position.x *= 8.55 / radius;
      position.z *= 8.55 / radius;
    }
    enemy.fireZones.push(makeFireWarning(position));
  }
}

function startDragonAttack(enemy) {
  const attacks = ['breath', 'stomp', 'hands'];
  const type = attacks[enemy.bossAttackIndex % attacks.length];
  enemy.bossAttackIndex++;
  enemy.bossAttack = {
    type,
    time: 0,
    hitDone: false,
    zonesCreated: false,
    direction: new THREE.Vector3(-Math.sin(enemy.root.rotation.y), 0, -Math.cos(enemy.root.rotation.y)),
    lunge: 0
  };
  ui.status.textContent = type === 'breath'
    ? 'DRAKEN: ELDEN KOMMER!'
    : type === 'stomp'
      ? 'DRAKEN: MARKEN SPRICKER — FLYTTA PÅ DIG!'
      : 'DRAKEN: SE UPP FÖR HÄNDERNA!';
}

function updateDragonBoss(enemy, dt) {
  const dx = player.root.position.x - enemy.root.position.x;
  const dz = player.root.position.z - enemy.root.position.z;
  const distance = Math.hypot(dx, dz) || 0.001;
  if (!enemy.bossAttack || enemy.bossAttack.time < 0.45) {
    enemy.root.rotation.y = Math.atan2(-dx, -dz);
  }
  enemy.root.position.y = 0.08 + Math.sin(state.time * 2.4 + enemy.phase) * 0.025;
  for (const wing of enemy.dragonParts.wings) {
    wing.group.rotation.z = wing.side * Math.sin(state.time * 3.2 + enemy.phase) * 0.08;
  }

  if (!enemy.bossAttack && distance > 4.2) {
    enemy.root.position.x += dx / distance * enemy.speed * dt;
    enemy.root.position.z += dz / distance * enemy.speed * dt;
  }
  enemy.attackTimer -= dt;
  if (!enemy.bossAttack && enemy.attackTimer <= 0) startDragonAttack(enemy);

  const attack = enemy.bossAttack;
  if (attack) {
    attack.time += dt;
    const time = attack.time;
    const { jaw, hands, legs, breath, fireLight } = enemy.dragonParts;
    if (attack.type === 'breath') {
      const active = time >= 0.68 && time < 1.62;
      jaw.rotation.x = -0.34 * Math.min(1, time / 0.45);
      breath.visible = active;
      fireLight.intensity = active ? 2.8 + Math.sin(state.time * 28) * 1.2 : 0;
      breath.scale.setScalar(active ? 0.96 + Math.sin(state.time * 24) * 0.08 : 1);
      if (active && !attack.hitDone && time >= 0.86) {
        const facingX = -Math.sin(enemy.root.rotation.y);
        const facingZ = -Math.cos(enemy.root.rotation.y);
        const towardPlayer = (dx * facingX + dz * facingZ) / distance;
        if (distance <= 6.4 && towardPlayer >= 0.82) takeDamage(20);
        attack.hitDone = true;
      }
      if (time >= 1.62) {
        breath.visible = false;
        fireLight.intensity = 0;
        jaw.rotation.x = 0;
      }
      if (time >= 2.15) {
        enemy.bossAttack = null;
        enemy.attackTimer = 1.05;
      }
    } else if (attack.type === 'stomp') {
      const windup = easeAttack(time / 0.42);
      enemy.root.position.y -= Math.sin(Math.min(1, time / 0.58) * Math.PI) * 0.16;
      legs[0].group.position.y = 0.82 - windup * 0.24;
      legs[1].group.position.y = 0.82 + windup * 0.1;
      hands[0].group.rotation.x = windup * 0.45;
      hands[1].group.rotation.x = windup * 0.45;
      if (time >= 0.42 && !attack.zonesCreated) {
        createDragonStompZones(enemy);
        attack.zonesCreated = true;
      }
      if (!attack.hitDone && enemy.fireZones.some(zone => zone.age >= 0.82)) {
        if (enemy.fireZones.some(zone => Math.hypot(player.root.position.x - zone.position.x, player.root.position.z - zone.position.z) <= 0.88)) {
          takeDamage(28);
        }
        attack.hitDone = true;
      }
      if (time >= 2.35) {
        legs[0].group.position.y = 0.82;
        legs[1].group.position.y = 0.82;
        hands[0].group.rotation.x = 0;
        hands[1].group.rotation.x = 0;
        enemy.bossAttack = null;
        enemy.attackTimer = 1.05;
      }
    } else {
      const desiredLunge = time < 0.48
        ? 1.65 * easeAttack(time / 0.48)
        : time < 0.82
          ? 1.65
          : 1.65 * (1 - easeAttack((time - 0.82) / 0.38));
      enemy.root.position.addScaledVector(attack.direction, desiredLunge - attack.lunge);
      attack.lunge = desiredLunge;
      for (const hand of hands) {
        if (time < 0.48) {
          const windup = easeAttack(time / 0.48);
          hand.group.rotation.x = 0.45 * windup;
          hand.group.rotation.z = hand.side * 0.62 * windup;
        } else if (time < 0.82) {
          const strike = easeAttack((time - 0.48) / 0.34);
          hand.group.rotation.x = 0.45 + strike * 0.72;
          hand.group.rotation.z = hand.side * (0.62 - strike * 1.55);
        } else {
          const recovery = easeAttack((time - 0.82) / 0.38);
          hand.group.rotation.x = 1.17 * (1 - recovery);
          hand.group.rotation.z = -hand.side * 0.93 * (1 - recovery);
        }
      }
      if (!attack.hitDone && time >= 0.66) {
        const attackDx = player.root.position.x - enemy.root.position.x;
        const attackDz = player.root.position.z - enemy.root.position.z;
        const attackDistance = Math.hypot(attackDx, attackDz) || 0.001;
        const facingDot = (attackDx * attack.direction.x + attackDz * attack.direction.z) / attackDistance;
        if (attackDistance <= 3.5 && facingDot >= 0.45) takeDamage(24);
        attack.hitDone = true;
      }
      if (time >= 1.2) {
        for (const hand of hands) {
          hand.group.rotation.x = 0;
          hand.group.rotation.z = 0;
        }
        enemy.bossAttack = null;
        enemy.attackTimer = 1.05;
      }
    }
  }

  updateDragonFireZones(enemy, dt);
}

function updateEnemies(dt) {
  if (state.spawnQueue > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnEnemy();
      state.spawnTimer = Math.max(0.38, 0.82 - state.wave * 0.025);
      updateHud();
    }
  }

  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const enemy = state.enemies[i];
    enemy.hitTime = Math.max(0, enemy.hitTime - dt);
    enemy.hitReactionTime = Math.max(0, enemy.hitReactionTime - dt);
    const hitScale = enemy.root.userData.hitScale || 1;
    enemy.root.scale.setScalar(enemy.baseScale * (1 + (hitScale - 1) * Math.min(1, enemy.hitTime / 0.13)));
    if (enemy.hitTime <= 0) enemy.root.userData.hitScale = 1;
    if (enemy.dragonParts) {
      updateDragonBoss(enemy, dt);
    } else {
      enemy.attackTimer -= dt;
      enemy.root.position.y = 0.08 + Math.sin(state.time * 5 + enemy.phase) * (enemy.name === 'slime' ? 0.08 : 0.025);
      if (enemy.slimeBody) {
        enemy.slimeBody.scale.set(1.12, 0.78 + Math.sin(state.time * 6 + enemy.phase) * 0.08, 1);
      }
      const dx = player.root.position.x - enemy.root.position.x;
      const dz = player.root.position.z - enemy.root.position.z;
      const distance = Math.hypot(dx, dz) || 0.001;
      enemy.root.rotation.y = Math.atan2(-dx, -dz);
      const walking = distance > 1.18 && enemy.attackTime <= 0;
      const stride = walking ? Math.sin(state.time * 9 + enemy.phase) * 0.48 : 0;
      if (enemy.animation && enemy.attackTime <= 0 && enemy.hitReactionTime <= 0) {
        playCharacterAnimation(enemy.animation, walking ? 'walk' : 'idle');
      }
      if (enemy.spriteAnimator) {
        const spriteAction = enemy.hitReactionTime > 0
          ? 'hurt'
          : enemy.attackTime > 0
            ? 'attack'
            : walking
              ? 'walk'
              : 'idle';
        playOrcSpriteAnimation(enemy.spriteAnimator, spriteAction);
        updateOrcSpriteAnimation(enemy.spriteAnimator, dt);
      }
      if (enemy.legs.length === 2) {
        enemy.legs[0].rotation.x = stride;
        enemy.legs[1].rotation.x = -stride;
      }
      if (distance > 1.18) {
        enemy.root.position.x += dx / distance * enemy.speed * dt;
        enemy.root.position.z += dz / distance * enemy.speed * dt;
      } else if (enemy.attackTimer <= 0 && enemy.attackTime <= 0) {
        const attack = ENEMY_ATTACKS[enemy.name];
        enemy.attackTime = attack.duration;
        enemy.attackTimer = 1.15;
        enemy.attackHitDone = false;
        playCharacterAnimation(enemy.animation, 'attack-melee-right', attack.duration);
      }
      if (enemy.attackTime > 0) {
        const attack = ENEMY_ATTACKS[enemy.name];
        enemy.attackTime = Math.max(0, enemy.attackTime - dt);
        const elapsed = attack.duration - enemy.attackTime;
        updateEnemyAttackPose(enemy, elapsed / attack.duration);
        if (!enemy.attackHitDone && elapsed >= attack.hitTime) {
          if (distance <= 1.5) takeDamage(enemy.damage);
          enemy.attackHitDone = true;
        }
      } else if (enemy.name === 'skeleton') {
        enemy.attackArm.rotation.x = 0;
        enemy.attackWeapon.rotation.x = 0;
      } else if (enemy.name === 'orc') {
        enemy.attackWeapon.rotation.x = 0;
        enemy.attackWeapon.rotation.z = -0.45;
      }
      if (enemy.animation) enemy.animation.mixer.update(dt);
    }
    if (enemy.knockback.lengthSq() > 0.01) {
      enemy.root.position.addScaledVector(enemy.knockback, dt);
      enemy.knockback.multiplyScalar(Math.exp(-8 * dt));
    }

    if (enemy.hp <= 0) {
      state.gold += enemy.reward;
      makeSparks(enemy.root.position.clone().add(new THREE.Vector3(0, 0.85, 0)), '#f2ce75');
      removeDragonFireZones(enemy);
      if (!makeEnemyDeathEffect(enemy)) {
        scene.remove(enemy.root);
        enemy.healthBar.dispose();
      }
      state.enemies.splice(i, 1);
      updateHud();
    }
  }
  completeWave();
}

function updateEffects(dt) {
  for (let i = state.effects.length - 1; i >= 0; i--) {
    const effect = state.effects[i];
    if (effect.death) {
      effect.age += dt;
      if (effect.animation) effect.animation.mixer.update(dt);
      if (effect.spriteAnimator) updateOrcSpriteAnimation(effect.spriteAnimator, dt);
      if (effect.age >= effect.life) {
        scene.remove(effect.mesh);
        disposeOrcSpriteAnimator(effect.spriteAnimator);
        state.effects.splice(i, 1);
      }
      continue;
    }

    effect.age += dt;
    if (effect.slash) {
      effect.mesh.material.opacity = Math.max(0, 0.92 * (1 - effect.age / effect.life));
    } else if (effect.hitFlash) {
      const progress = effect.age / effect.life;
      effect.mesh.material.opacity = Math.max(0, 0.48 * (1 - progress));
      effect.mesh.scale.copy(effect.baseScale).multiplyScalar(1 + progress * 0.18);
    } else {
      effect.mesh.position.addScaledVector(effect.velocity, dt);
      effect.velocity.y -= 5 * dt;
      effect.mesh.material.opacity = Math.max(0, 1 - effect.age / effect.life);
    }
    effect.mesh.scale.setScalar(effect.slash ? 0.8 + effect.age / effect.life * 0.35 : Math.max(0.05, 1 - effect.age / effect.life));
    if (effect.age >= effect.life) {
      effect.mesh.parent?.remove(effect.mesh);
      effect.mesh.geometry.dispose();
      effect.mesh.material.dispose();
      state.effects.splice(i, 1);
    }
  }
}

function updateAim(event) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = (event.clientX - rect.left) / rect.width * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const point = raycaster.ray.intersectPlane(aimPlane, temporaryVector);
  if (point && player.root) {
    const dx = point.x - player.root.position.x;
    const dz = point.z - player.root.position.z;
    if (Math.hypot(dx, dz) > 0.2) {
      player.direction.set(dx, 0, dz).normalize();
      player.root.rotation.y = Math.atan2(-player.direction.x, -player.direction.z);
    }
  }
}

function resize() {
  const width = Math.max(1, arenaWrap.clientWidth);
  const height = Math.max(1, arenaWrap.clientHeight);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

document.getElementById('start-button').addEventListener('click', startRun);
document.getElementById('restart-button').addEventListener('click', () => {
  state.mode = 'ready';
  setScreens('ready');
  ui.status.textContent = 'Arenan väntar på dig.';
});
document.getElementById('victory-button').addEventListener('click', startRun);
document.getElementById('next-wave-button').addEventListener('click', beginWave);
document.querySelectorAll('.shop-item').forEach(button => {
  button.addEventListener('click', () => {
    if (state.mode !== 'shop') return;
    const upgrade = button.dataset.upgrade;
    const price = Number(button.querySelector('b').textContent.replace(/[^\d]/g, ''));
    if (state.gold < price) return;
    state.gold -= price;
    if (upgrade === 'heal') {
      player.hp = Math.min(player.maxHp, player.hp + 40);
      ui.shopMessage.textContent = 'Du återhämtar dig. Håll dig på benen!';
    } else if (upgrade === 'blade') {
      player.damage += 8;
      ui.shopMessage.textContent = `Svärdet gör nu ${player.damage} skada per träff.`;
    } else {
      player.maxHp += 20;
      player.hp += 20;
      ui.shopMessage.textContent = `Rustningen höjer maxhälsan till ${player.maxHp}.`;
    }
    updateHud();
  });
});

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === ' ' || key === 'j') attack();
});
window.addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointermove', updateAim);
canvas.addEventListener('pointerdown', event => {
  updateAim(event);
  if (event.button === 0) attack();
});

makeKnightAtCenter();
setScreens('ready');
ui.startButton.disabled = true;
ui.status.textContent = 'Laddar figurer och animationer...';
resize();
new ResizeObserver(resize).observe(arenaWrap);
window.addEventListener('resize', resize);
loadGameAssets();

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  state.time += dt;
  if (state.mode === 'wave') {
    updatePlayer(dt);
    updateEnemies(dt);
  } else {
    player.root.position.y = 0.08 + Math.sin(state.time * 2) * 0.018;
    player.root.rotation.y += dt * 0.18;
    player.swordPivot.rotation.y = Math.sin(state.time * 1.6) * 0.08;
    player.swordPivot.rotation.x = 0;
    player.swordPivot.rotation.z = 0;
    player.rightArm.rotation.x = 0;
    player.rightArm.rotation.z = 0;
  }
  if (player.animation) player.animation.mixer.update(dt);
  updateEffects(dt);
  for (const torch of torchFlames) {
    const flicker = 0.9 + Math.sin(state.time * 12 + torch.phase) * 0.12 + Math.sin(state.time * 19 + torch.phase) * 0.06;
    torch.flame.scale.set(0.84 + flicker * 0.12, flicker, 0.84 + flicker * 0.12);
    torch.heart.scale.setScalar(0.85 + flicker * 0.18);
    torch.light.intensity = 1.8 + flicker * 1.2;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
