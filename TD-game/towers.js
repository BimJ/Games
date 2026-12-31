'use strict';
/* Data för folk och torn. Varje torn har 3 nivåer: nivå 1, nivå 2 (utveckling enligt referensbilden)
   och nivå 3 (slutlig form). Statsen för nivå 2 läggs ovanpå nivå 1; nivå 3 får automatiskt
   +40% skada, +12 räckvidd och snabbare skott, plus egna ändringar i l3. */

const RACES = {
  humans: {
    name: 'Humans',
    pal: { glow: '#7fc4ff' },
    towers: [
      { cost: 50, names: ['Watchtower', 'Archer Tower', 'Elite Archers'],
        atk: 'Fast homing arrows.', up: ['Faster attacks and double arrows.', 'Triple arrows with increased range.'],
        base: { kind: 'proj', style: 'arrow', dmg: 9, rate: 0.5, range: 125, speed: 430, shots: 1 },
        l2: { shots: 2, rate: 0.45 }, l3: { shots: 3, dmg: 9 } },
      { cost: 95, names: ['Ballista', 'Heavy Ballista', 'Death Ballista'],
        atk: 'Piercing bolts hit every enemy in their path.', up: ['More damage and knockback.', 'Even more damage and stronger knockback.'],
        base: { kind: 'proj', style: 'bolt', mode: 'free', pierce: true, dmg: 38, rate: 1.7, range: 200, speed: 680 },
        l2: { dmg: 56, knock: 16, range: 215 }, l3: { knock: 26 } },
      { cost: 110, names: ['Cannon', 'Heavy Mortar', "King's Mortar"],
        atk: 'Explosive cannonballs deal area damage to ground enemies.', up: ['Longer range and shrapnel on impact.', 'Larger explosions and more shrapnel.'],
        base: { kind: 'proj', style: 'cannon', mode: 'lob', groundOnly: true, dmg: 26, rate: 1.6, range: 140, splash: 52, speed: 260 },
        l2: { dmg: 34, range: 165, splash: 60, splinters: 4 }, l3: { splash: 72, splinters: 6 } },
      { cost: 100, names: ['Mage Tower', 'Arcane Spire', 'Arcane Citadel'],
        atk: 'Arcane missiles ignore armor.', up: ['Fires two homing missiles.', 'Fires three homing missiles.'],
        base: { kind: 'proj', style: 'arcane', dmg: 10, rate: 0.8, range: 140, speed: 340, ap: 1, turn: 5 },
        l2: { shots: 2, dmg: 12 }, l3: { shots: 3, dmg: 14 } },
    ],
  },
  elves: {
    name: 'Elves',
    pal: { glow: '#fff09a' },
    towers: [
      { cost: 55, names: ['Archer Tower', 'Glade Bow', 'Forest Ranger'],
        atk: 'Poison arrows deal damage over time.', up: ['Stronger poison lasts longer.', 'Double poison arrows and stronger poison.'],
        base: { kind: 'proj', style: 'poison', dmg: 6, rate: 0.55, range: 130, speed: 430, poison: [5, 3] },
        l2: { poison: [10, 4] }, l3: { shots: 2, poison: [14, 4] } },
      { cost: 120, names: ['Sun Spire', 'Sunbeam', 'Dawn Spire'],
        atk: 'A continuous sunbeam deals increasing damage.', up: ['The beam jumps to one additional target.', 'The beam jumps to two additional targets.'],
        base: { kind: 'beam', dmg: 15, range: 120, ap: 0.5, jumps: 0 },
        l2: { jumps: 1 }, l3: { jumps: 2 } },
      { cost: 100, names: ['Moonbeam', 'Moon Mirror', 'Full Moon Mirror'],
        atk: 'Chilling light pulses slow nearby enemies.', up: ['Stronger slow and increased range.', 'An even stronger slow affects a larger area.'],
        base: { kind: 'pulse', style: 'frost', dmg: 5, rate: 1.5, range: 105, slow: [0.6, 1.8] },
        l2: { dmg: 9, range: 115, slow: [0.5, 1.8], rate: 1.9 }, l3: { slow: [0.4, 1.8] } },
      { cost: 110, names: ['Nature Totem', 'Ancient Treant', 'World Tree'],
        atk: 'Launches seed pods that deal splash damage to ground enemies.', up: ['Stronger seeds and a larger blast radius.', 'Even stronger seeds and a larger blast radius.'],
        base: { kind: 'proj', style: 'seed', mode: 'lob', groundOnly: true, dmg: 18, rate: 1.3, range: 140, splash: 42, speed: 300 },
        l2: { dmg: 24, splash: 50 }, l3: { dmg: 34, splash: 62 } },
    ],
  },
  orcs: {
    name: 'Orcs',
    pal: { glow: '#ff9a3c' },
    towers: [
      { cost: 55, names: ['Spiked Tower', 'Spear Thrower', 'Blood Spear Thrower'],
        atk: 'Throws heavy spears.', up: ['Flaming spears set targets on fire.', 'Throws two spears with stronger fire.'],
        base: { kind: 'proj', style: 'spear', dmg: 22, rate: 1.1, range: 130, speed: 520 },
        l2: { burn: [6, 3] }, l3: { shots: 2, burn: [9, 3] } },
      { cost: 105, names: ['Catapult', 'Fire Catapult', 'Hellfire Catapult'],
        atk: 'Crushing boulders deal area damage to ground enemies.', up: ['Burning tar sets the ground alight.', 'Larger fire zones burn for longer.'],
        base: { kind: 'proj', style: 'boulder', mode: 'lob', groundOnly: true, dmg: 32, rate: 2.0, range: 175, splash: 50, speed: 220 },
        l2: { zone: { type: 'tar', r: 40, t: 3, dps: 8 } }, l3: { zone: { type: 'tar', r: 52, t: 4, dps: 14 } } },
      { cost: 100, names: ['Fire Totem', 'Magma Totem', 'Volcano Totem'],
        atk: 'Glowing fireballs burn enemies.', up: ['Liquid magma melts armor.', 'Melts armor faster and burns hotter.'],
        base: { kind: 'proj', style: 'fire', dmg: 14, rate: 0.9, range: 130, speed: 360, burn: [4, 2.5] },
        l2: { dmg: 16, shred: 3, burn: [6, 3] }, l3: { shred: 4, burn: [9, 3] } },
      { cost: 120, names: ['War Drum', 'Skull Post', "Warchief's Post"],
        atk: 'A thunderous shockwave damages nearby enemies.', up: ['A stronger shockwave briefly stuns.', 'An even stronger shockwave stuns for longer.'],
        base: { kind: 'pulse', style: 'shock', dmg: 10, rate: 1.8, range: 100 },
        l2: { dmg: 18, range: 112, stun: 0.35 }, l3: { stun: 0.5 } },
    ],
  },
  dwarves: {
    name: 'Dwarves',
    pal: { glow: '#8fe3ff' },
    towers: [
      { cost: 60, names: ['Rune Tower', 'Heavy Crossbow', "Runemaster's Crossbow"],
        atk: 'Mechanical bolts pierce armor.', up: ['Bolts release shrapnel on impact.', 'More shrapnel and stronger bolts.'],
        base: { kind: 'proj', style: 'dbolt', dmg: 12, rate: 0.7, range: 135, speed: 500, ap: 0.7, splinterMultiplier: 0.3 },
        l2: { dmg: 14, splinters: 2 }, l3: { splinters: 3 } },
      { cost: 105, names: ['Steam Cannon', 'Siege Mortar', 'Fortress Mortar'],
        atk: 'Blasts of hot steam deal splash damage to ground enemies.', up: ['Creates scalding steam zones that slow enemies.', 'Larger steam clouds slow enemies further.'],
        base: { kind: 'proj', style: 'steam', mode: 'lob', groundOnly: true, dmg: 20, rate: 1.7, range: 140, splash: 48, speed: 240 },
        l2: { zone: { type: 'steam', r: 42, t: 3, dps: 5, slow: 0.6 } }, l3: { zone: { type: 'steam', r: 54, t: 4, dps: 8, slow: 0.5 } } },
      { cost: 115, names: ['Tesla Spire', 'Lightning Generator', 'Storm Generator'],
        atk: 'Chain lightning retains 90% damage per jump.', up: ['Lightning jumps to more targets.', 'Lightning jumps to even more targets.'],
        base: { kind: 'chain', dmg: 16, rate: 1.2, range: 135, jumps: 2 },
        l2: { jumps: 4 }, l3: { jumps: 6 } },
      { cost: 120, names: ['Magma Forge', 'Lava Launcher', 'Magma Furnace'],
        atk: 'Lumps of molten lava deal splash damage to ground enemies.', up: ['Melts armor over time.', 'Melts armor faster with a larger blast.'],
        base: { kind: 'proj', style: 'lava', mode: 'lob', groundOnly: true, dmg: 22, rate: 1.6, range: 140, splash: 45, speed: 250 },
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
const upgradeCostFor = (race, slot, level) => Math.round(towerCost(race, slot) * (level === 1 ? 1.1 : 1.8));
