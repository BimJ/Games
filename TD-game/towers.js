'use strict';
/* Data för folk och torn. Varje torn har 3 nivåer: nivå 1, nivå 2 (utveckling enligt referensbilden)
   och nivå 3 (slutlig form). Statsen för nivå 2 läggs ovanpå nivå 1; nivå 3 får automatiskt
   +40% skada, +12 räckvidd och snabbare skott, plus egna ändringar i l3. */

const RACES = {
  humans: {
    name: 'Människor', sv: 'Humans',
    pal: { glow: '#7fc4ff' },
    towers: [
      { cost: 50, names: ['Skvattorn', 'Bågskyttetorn', 'Elitbågskytte'],
        atk: 'Snabba målsökande pilar.', up: ['Snabbare skott, dubbla pilar.', 'Tredubbla pilar med längre räckvidd.'],
        base: { kind: 'proj', style: 'arrow', dmg: 9, rate: 0.5, range: 125, speed: 430, shots: 1 },
        l2: { shots: 2, rate: 0.45 }, l3: { shots: 3 } },
      { cost: 95, names: ['Ballista', 'Tung ballista', 'Dödsballista'],
        atk: 'Genomträngande spjut (Pierce) som träffar alla på linjen.', up: ['Högre skada, knuffar tillbaka.', 'Ännu hårdare skott och kraftig knuff.'],
        base: { kind: 'proj', style: 'bolt', mode: 'free', pierce: true, dmg: 38, rate: 1.7, range: 200, speed: 680 },
        l2: { dmg: 56, knock: 16, range: 215 }, l3: { knock: 26 } },
      { cost: 110, names: ['Kanon', 'Tung mörsare', 'Kungens mörsare'],
        atk: 'Explosiv kanonkula (AoE).', up: ['Längre räckvidd, splitter vid explosion.', 'Större explosion och fler splitter.'],
        base: { kind: 'proj', style: 'cannon', mode: 'lob', dmg: 26, rate: 1.6, range: 140, splash: 52, speed: 260 },
        l2: { dmg: 34, range: 165, splash: 60, splinters: 4 }, l3: { splash: 72, splinters: 6 } },
      { cost: 100, names: ['Magikertorn', 'Arkan spira', 'Arkan citadell'],
        atk: 'Arkan missil som ignorerar rustning (Armor-pierce).', up: ['Delar sig till 3 målsökande skott.', 'Fyra målsökande missiler.'],
        base: { kind: 'proj', style: 'arcane', dmg: 12, rate: 0.8, range: 140, speed: 340, ap: 1, turn: 5 },
        l2: { shots: 3, dmg: 12 }, l3: { shots: 4 } },
    ],
  },
  elves: {
    name: 'Alver', sv: 'Elves',
    pal: { glow: '#fff09a' },
    towers: [
      { cost: 55, names: ['Bågskyttetorn', 'Glade Bow', 'Skogsvaktare'],
        atk: 'Giftpilar (Damage over Time).', up: ['Ranker som saktar ner fiender.', 'Dubbla giftpilar, starkare gift.'],
        base: { kind: 'proj', style: 'poison', dmg: 6, rate: 0.55, range: 130, speed: 430, poison: [5, 3] },
        l2: { poison: [8, 4], slow: [0.65, 1.2] }, l3: { shots: 2, poison: [12, 4] } },
      { cost: 120, names: ['Solspira', 'Solstråle', 'Gryningsspira'],
        atk: 'Kontinuerlig solstråle, skadan ökar över tid.', up: ['Strålen hoppar vidare till ett till mål.', 'Strålen hoppar till två extra mål.'],
        base: { kind: 'beam', dmg: 15, range: 120, ap: 0.5, jumps: 0 },
        l2: { jumps: 1 }, l3: { jumps: 2 } },
      { cost: 100, names: ['Månstråle', 'Månspegel', 'Fullmånespegel'],
        atk: 'Kylande ljuspulser som saktar ner alla i närheten.', up: ['Frostvåg som fryser fiender en kort stund.', 'Kraftigare frostvåg med längre frysning.'],
        base: { kind: 'pulse', style: 'frost', dmg: 5, rate: 1.5, range: 105, slow: [0.5, 1.8] },
        l2: { dmg: 9, range: 115, stun: 0.5, rate: 1.9 }, l3: { stun: 0.8 } },
      { cost: 110, names: ['Naturtotem', 'Ur-Treant', 'Världsträd'],
        atk: 'Slungande frökapslar (Splash).', up: ['Skogsfrön som rotar fienderna.', 'Större sprängradie och längre rotning.'],
        base: { kind: 'proj', style: 'seed', mode: 'lob', dmg: 18, rate: 1.3, range: 140, splash: 42, speed: 300 },
        l2: { splash: 50, stun: 0.8 }, l3: { splash: 62, stun: 1.2 } },
    ],
  },
  orcs: {
    name: 'Orcher', sv: 'Orcs',
    pal: { glow: '#ff9a3c' },
    towers: [
      { cost: 55, names: ['Taggtorn', 'Spjutkastare', 'Blodspjutkastare'],
        atk: 'Tunga kastspjut.', up: ['Eldfängda spjut sätter eld på målet.', 'Tre spjut åt gången, hetare eld.'],
        base: { kind: 'proj', style: 'spear', dmg: 22, rate: 1.1, range: 130, speed: 520 },
        l2: { burn: [6, 3] }, l3: { shots: 3, burn: [9, 3] } },
      { cost: 105, names: ['Katapult', 'Eldkatapult', 'Helveteskatapult'],
        atk: 'Krossande stenblock (AoE).', up: ['Brinnande tjära med markbrand.', 'Större brandfält som svider längre.'],
        base: { kind: 'proj', style: 'boulder', mode: 'lob', dmg: 32, rate: 2.0, range: 175, splash: 50, speed: 220 },
        l2: { zone: { type: 'tar', r: 40, t: 3, dps: 8 } }, l3: { zone: { type: 'tar', r: 52, t: 4, dps: 14 } } },
      { cost: 100, names: ['Eldtotem', 'Magmatotem', 'Vulkantotem'],
        atk: 'Glödande eldbollar som bränner.', up: ['Smälter rustning med flytande magma.', 'Smälter rustning snabbare och brinner hetare.'],
        base: { kind: 'proj', style: 'fire', dmg: 14, rate: 0.9, range: 130, speed: 360, burn: [4, 2.5] },
        l2: { dmg: 16, shred: 3, burn: [6, 3] }, l3: { shred: 4, burn: [9, 3] } },
      { cost: 120, names: ['Krigstrumma', 'Skallpost', 'Krigshövdingens post'],
        atk: 'Dånande chockvåg (AoE) runt tornet.', up: ['Kraftigare tryckvåg med kort stun.', 'Ännu kraftigare chockvåg, längre stun.'],
        base: { kind: 'pulse', style: 'shock', dmg: 10, rate: 1.8, range: 100 },
        l2: { dmg: 18, range: 112, stun: 0.5 }, l3: { stun: 0.9 } },
    ],
  },
  dwarves: {
    name: 'Dvärgar', sv: 'Dwarves',
    pal: { glow: '#8fe3ff' },
    towers: [
      { cost: 60, names: ['Runtorn', 'Tung armbåst', 'Runmästarens armbåst'],
        atk: 'Mekaniska bultar som penetrerar rustning (Armor-piercing).', up: ['Splitterbultar vid träff.', 'Mer splitter och starkare bultar.'],
        base: { kind: 'proj', style: 'dbolt', dmg: 12, rate: 0.7, range: 135, speed: 500, ap: 0.7 },
        l2: { dmg: 14, splinters: 3 }, l3: { splinters: 5 } },
      { cost: 105, names: ['Ångkanon', 'Belägringsmörsare', 'Fästningsmörsare'],
        atk: 'Tryckvågor av het ånga (Splash).', up: ['Skapar kokande ångpölar som saktar ner.', 'Större ångmoln som saktar ner mer.'],
        base: { kind: 'proj', style: 'steam', mode: 'lob', dmg: 20, rate: 1.7, range: 140, splash: 48, speed: 240 },
        l2: { zone: { type: 'steam', r: 42, t: 3, dps: 5, slow: 0.6 } }, l3: { zone: { type: 'steam', r: 54, t: 4, dps: 8, slow: 0.5 } } },
      { cost: 115, names: ['Teslaspira', 'Blixtgenerator', 'Stormgenerator'],
        atk: 'Kedjeblixt som hoppar mellan mål.', up: ['Fler hopp och chans till paralysering.', 'Ännu fler hopp, större chans att paralysera.'],
        base: { kind: 'chain', dmg: 16, rate: 1.2, range: 135, jumps: 2 },
        l2: { jumps: 4, stun: 0.7, stunChance: 0.25 }, l3: { jumps: 6, stunChance: 0.35 } },
      { cost: 120, names: ['Magmasmedja', 'Lavakastare', 'Magmaugn'],
        atk: 'Klumpar av flytande lava (Splash).', up: ['Smälter rustning över tid.', 'Smälter rustning snabbare, större splash.'],
        base: { kind: 'proj', style: 'lava', mode: 'lob', dmg: 22, rate: 1.6, range: 140, splash: 45, speed: 250 },
        l2: { shred: 3, burn: [5, 3] }, l3: { splash: 58, shred: 4, burn: [8, 3] } },
    ],
  },
};

function towerStage(race, slot, level) {
  const d = RACES[race].towers[slot];
  const s = Object.assign({}, d.base);
  if (level >= 2) Object.assign(s, d.l2);
  if (level >= 3) {
    s.dmg = Math.round(s.dmg * 1.4);
    s.range += 12;
    s.rate = (s.rate || 1) * 0.92;
    Object.assign(s, d.l3);
  }
  s.dmg = Math.round(s.dmg);
  s.name = d.names[level - 1];
  return s;
}

const towerCost = (race, slot) => RACES[race].towers[slot].cost;
const upgradeCostFor = (race, slot, level) => Math.round(towerCost(race, slot) * (level === 1 ? 0.9 : 1.4));
