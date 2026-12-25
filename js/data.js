const TYPE_COLORS = {
  GRASS:    { bg: '#10b981', text: '#a7f3d0', hex: '#34d399' },
  GHOST:    { bg: '#8b5cf6', text: '#ddd6fe', hex: '#a78bfa' },
  FIRE:     { bg: '#f97316', text: '#fed7aa', hex: '#fb923c' },
  WATER:    { bg: '#3b82f6', text: '#bfdbfe', hex: '#60a5fa' },
  ELECTRIC: { bg: '#eab308', text: '#fef08a', hex: '#facc15' },
  FIGHTING: { bg: '#ef4444', text: '#fecaca', hex: '#f87171' },
  DRAGON:   { bg: '#6366f1', text: '#c7d2fe', hex: '#818cf8' },
  PSYCHIC:  { bg: '#ec4899', text: '#fbcfe8', hex: '#f472b6' },
  ICE:      { bg: '#06b6d4', text: '#cffafe', hex: '#22d3ee' },
  DARK:     { bg: '#475569', text: '#e2e8f0', hex: '#94a3b8' },
  ROCK:     { bg: '#b45309', text: '#fde68a', hex: '#d97706' },
  STEEL:    { bg: '#64748b', text: '#f1f5f9', hex: '#cbd5e1' },
  FAIRY:    { bg: '#f472b6', text: '#fce7f3', hex: '#f472b6' },
  BUG:      { bg: '#84cc16', text: '#ecfccb', hex: '#a3e635' },
  NORMAL:   { bg: '#94a3b8', text: '#f1f5f9', hex: '#e2e8f0' }
};

const TYPE_CHART = {
  GRASS:    { WATER: 2.0, ROCK: 2.0, FIRE: 0.5, GRASS: 0.5, DRAGON: 0.5, STEEL: 0.5, BUG: 0.5 },
  GHOST:    { GHOST: 2.0, PSYCHIC: 2.0, DARK: 0.5 },
  FIRE:     { GRASS: 2.0, ICE: 2.0, STEEL: 2.0, BUG: 2.0, WATER: 0.5, FIRE: 0.5, DRAGON: 0.5, ROCK: 0.5 },
  WATER:    { FIRE: 2.0, ROCK: 2.0, WATER: 0.5, GRASS: 0.5, DRAGON: 0.5 },
  ELECTRIC: { WATER: 2.0, GRASS: 0.5, ELECTRIC: 0.5, DRAGON: 0.5 },
  FIGHTING: { ICE: 2.0, DARK: 2.0, ROCK: 2.0, STEEL: 2.0, GHOST: 0.5, PSYCHIC: 0.5, FAIRY: 0.5, BUG: 0.5 },
  DRAGON:   { DRAGON: 2.0, STEEL: 0.5, FAIRY: 0.5 },
  PSYCHIC:  { FIGHTING: 2.0, PSYCHIC: 0.5, DARK: 0.5, STEEL: 0.5 },
  ICE:      { DRAGON: 2.0, GRASS: 2.0, FIRE: 0.5, WATER: 0.5, ICE: 0.5, STEEL: 0.5 },
  DARK:     { PSYCHIC: 2.0, GHOST: 2.0, FIGHTING: 0.5, DARK: 0.5, FAIRY: 0.5 },
  ROCK:     { FIRE: 2.0, ICE: 2.0, BUG: 2.0, FIGHTING: 0.5, STEEL: 0.5 },
  STEEL:    { ICE: 2.0, ROCK: 2.0, FAIRY: 2.0, FIRE: 0.5, WATER: 0.5, ELECTRIC: 0.5, STEEL: 0.5 },
  FAIRY:    { DRAGON: 2.0, FIGHTING: 2.0, DARK: 2.0, FIRE: 0.5, STEEL: 0.5 },
  BUG:      { GRASS: 2.0, PSYCHIC: 2.0, DARK: 2.0, FIRE: 0.5, FIGHTING: 0.5, GHOST: 0.5, STEEL: 0.5, FAIRY: 0.5 },
  NORMAL:   { ROCK: 0.5, STEEL: 0.5, GHOST: 0.5 }
};

function getTypeMult(atkType, defType) {
  return (TYPE_CHART[atkType] && TYPE_CHART[atkType][defType]) || 1.0;
}

const ACTIVE_ROSTER_IDS = ['charizard', 'blastoise', 'mewtwo', 'deoxys'];

function isFighterUnlocked(id) {
  return ACTIVE_ROSTER_IDS.includes(id);
}

const ROSTER = [
  {
    id: 'sceptile', name: 'Sceptile', dex: 254, type: 'GRASS',
    role: 'Hit-and-Run Assassin', style: 'assassin',
    passiveName: 'Unburden', dashName: 'Twin Leaf-Step', dashCharges: 2, dashCd: 1.0,
    hp: 115, speed: 268, color: '#22c55e',
    move1: { name: 'Leaf Blade', kind: 'melee', vfx: 'leaf_blade', damage: 16, cd: 0.44, range: 84, color: '#4ade80', type: 'GRASS' },
    move2: { name: 'Energy Ball', kind: 'projectile', vfx: 'energy_ball', damage: 21, cd: 1.7, speed: 470, radius: 14, color: '#86efac', type: 'GRASS' },
    ult:   { name: 'Leaf Storm', kind: 'gravity_vortex', vfx: 'leaf_storm', damage: 44, radius: 195, color: '#22c55e', type: 'GRASS' },
    mega:  { name: 'Mega Sceptile', type: 'GRASS', aura: '#4ade80', bonus: 'Lightning Rod + Dual Slash' },
    qcf:   { name: 'Solar Beam', type: 'GRASS', damage: 28, color: '#4ade80', core: '#ecfccb', len: 420 }
  },
  {
    id: 'gengar', name: 'Gengar', dex: 94, type: 'GHOST',
    role: 'Phase Trickster', style: 'trickster',
    passiveName: 'Hex (+35% vs Status)', dashName: 'Shadow Blink', dashCharges: 1, dashCd: 1.1,
    hp: 110, speed: 248, color: '#a855f7',
    move1: { name: 'Shadow Claw', kind: 'melee', vfx: 'shadow_claw', damage: 16, cd: 0.48, range: 78, color: '#c084fc', type: 'GHOST' },
    move2: { name: 'Sludge Ball', kind: 'projectile', vfx: 'sludge_ball', leavesPool: true, phaseRocks: true, damage: 19, cd: 1.75, speed: 430, radius: 16, color: '#9333ea', type: 'GHOST' },
    ult:   { name: 'Nightmare Rift', kind: 'blink_flurry', vfx: 'nightmare_rift', damage: 44, radius: 205, color: '#a855f7', type: 'GHOST' },
    mega:  { name: 'Mega Gengar', type: 'GHOST', aura: '#c084fc', bonus: 'Shadow Tag + Lifesteal' },
    qcf:   { name: 'Night Shade Beam', type: 'GHOST', damage: 26, color: '#a855f7', core: '#f3e8ff', len: 400, phaseRocks: true }
  },
  {
    id: 'charizard', name: 'Charizard', dex: 6, type: 'FIRE',
    role: 'Flame Sovereign (Caster)', style: 'zoner', isFlying: true,
    passiveName: 'Blaze (<40% HP)', dashName: 'Wing Swoop', dashCharges: 1, dashCd: 1.45,
    hp: 128, speed: 238, color: '#f97316',
    move1: { name: 'Ember Volley', kind: 'ranged_basic', vfx: 'flamethrower', damage: 13, cd: 0.34, speed: 560, radius: 10, range: 440, color: '#fb923c', type: 'FIRE' },
    move2: { name: 'Flamethrower', kind: 'cone', vfx: 'flamethrower', damage: 11, count: 5, cd: 4.8, speed: 490, radius: 12, color: '#f97316', type: 'FIRE' },
    ult:   { name: 'Blast Burn', kind: 'mega_beam', vfx: 'blast_burn', damage: 44, cd: 8.5, radius: 200, color: '#ef4444', type: 'FIRE' },
    mega:  { name: 'Mega Charizard X', type: 'DRAGON', aura: '#38bdf8', bonus: 'Tough Claws + Blue Fire' },
    qcf:   { name: 'Hyper Flamethrower', type: 'FIRE', damage: 29, color: '#f97316', core: '#fef08a', len: 410 }
  },
  {
    id: 'blastoise', name: 'Blastoise', dex: 9, type: 'WATER',
    role: 'Tide Sovereign (Tank Caster)', style: 'juggernaut', isHeavy: true,
    passiveName: 'Shell Guard', dashName: 'Rapid Spin', dashCharges: 1, dashCd: 1.55,
    hp: 148, speed: 158, color: '#3b82f6',
    move1: { name: 'Water Pulse', kind: 'ranged_basic', vfx: 'hydro_pump', damage: 14, cd: 0.38, speed: 520, radius: 11, range: 440, color: '#60a5fa', type: 'WATER' },
    move2: { name: 'Hydro Pump', kind: 'beam', vfx: 'hydro_pump', damage: 28, cd: 5.2, speed: 580, radius: 16, color: '#38bdf8', type: 'WATER' },
    ult:   { name: 'Hydro Cannon', kind: 'mega_beam', vfx: 'hydro_cannon', damage: 45, cd: 8.8, radius: 205, color: '#0ea5e9', type: 'WATER' },
    mega:  { name: 'Mega Blastoise', type: 'WATER', aura: '#38bdf8', bonus: 'Mega Launcher + Heavy Armor' },
    qcf:   { name: 'Max Hydro Pump', type: 'WATER', damage: 30, color: '#0ea5e9', core: '#e0f2fe', len: 430 }
  },
  {
    id: 'pikachu', name: 'Pikachu', dex: 25, type: 'ELECTRIC',
    role: 'Hyper-Mobility Zoner', style: 'zoner',
    passiveName: 'Static (3-Hit Stun)', dashName: 'Volt Zip', dashCharges: 1, dashCd: 0.92,
    hp: 98, speed: 288, color: '#facc15',
    move1: { name: 'Iron Tail', kind: 'melee', vfx: 'iron_tail', damage: 15, cd: 0.42, range: 76, color: '#fde047', type: 'ELECTRIC' },
    move2: { name: 'Thunderbolt', kind: 'lightning', vfx: 'thunderbolt', damage: 23, cd: 1.5, speed: 620, radius: 14, color: '#facc15', type: 'ELECTRIC' },
    ult:   { name: 'Volt Tackle', kind: 'charge_rush', vfx: 'volt_tackle', damage: 44, radius: 185, color: '#eab308', type: 'ELECTRIC' },
    mega:  { name: 'Pikachu Libre', type: 'ELECTRIC', aura: '#fde047', bonus: 'Flying Press + Hyper Volt' },
    qcf:   { name: 'Zap Cannon Beam', type: 'ELECTRIC', damage: 27, color: '#facc15', core: '#ffffff', len: 430 }
  },
  {
    id: 'lucario', name: 'Lucario', dex: 448, type: 'FIGHTING',
    role: 'Aura Counter-Duelist', style: 'duelist',
    passiveName: 'Aura Scaling', dashName: 'Aura Parry', dashCharges: 1, dashCd: 1.05,
    hp: 120, speed: 254, color: '#38bdf8',
    move1: { name: 'Force Palm', kind: 'melee', vfx: 'force_palm', damage: 18, cd: 0.48, range: 82, color: '#38bdf8', type: 'FIGHTING' },
    move2: { name: 'Aura Sphere', kind: 'projectile', vfx: 'aura_sphere', homing: true, damage: 21, cd: 1.6, speed: 465, radius: 15, color: '#0ea5e9', type: 'FIGHTING' },
    ult:   { name: 'Close Combat', kind: 'blink_flurry', vfx: 'close_combat', damage: 45, radius: 185, color: '#ef4444', type: 'FIGHTING' },
    mega:  { name: 'Mega Lucario', type: 'FIGHTING', aura: '#38bdf8', bonus: 'Adaptability + Max Aura' },
    qcf:   { name: 'Aura Cannon', type: 'FIGHTING', damage: 28, color: '#38bdf8', core: '#f0f9ff', len: 420 }
  },
  {
    id: 'blaziken', name: 'Blaziken', dex: 257, type: 'FIRE',
    role: 'Combo Rushdown', style: 'rushdown',
    passiveName: 'Speed Boost', dashName: 'Blaze Step', dashCharges: 1, dashCd: 0.62,
    hp: 118, speed: 262, color: '#ef4444',
    move1: { name: 'Blaze Kick', kind: 'melee', vfx: 'blaze_kick', damage: 17, cd: 0.42, range: 84, color: '#f97316', type: 'FIRE' },
    move2: { name: 'Fire Spin', kind: 'cone', vfx: 'fire_spin', damage: 10, count: 4, cd: 1.7, speed: 460, radius: 12, color: '#fb7185', type: 'FIRE' },
    ult:   { name: 'Flare Blitz', kind: 'charge_rush', vfx: 'flare_blitz', damage: 46, radius: 190, color: '#f97316', type: 'FIRE' },
    mega:  { name: 'Mega Blaziken', type: 'FIRE', aura: '#fb923c', bonus: 'Max Speed Boost + Blaze' },
    qcf:   { name: 'Overheat Beam', type: 'FIRE', damage: 29, color: '#ef4444', core: '#fef08a', len: 400 }
  },
  {
    id: 'garchomp', name: 'Garchomp', dex: 445, type: 'DRAGON',
    role: 'Apex Terrain Wrecker', style: 'wrecker',
    passiveName: 'Rough Skin', dashName: 'Land-Shark Rush', dashCharges: 1, dashCd: 1.22,
    hp: 142, speed: 236, color: '#6366f1',
    move1: { name: 'Dragon Rush', kind: 'melee', vfx: 'dragon_rush', damage: 21, cd: 0.60, range: 90, color: '#818cf8', type: 'DRAGON' },
    move2: { name: 'Earthquake', kind: 'quake', vfx: 'earthquake', damage: 24, cd: 1.95, radius: 150, color: '#f59e0b', type: 'DRAGON' },
    ult:   { name: 'Draco Meteor', kind: 'meteors', vfx: 'draco_meteor', damage: 26, count: 5, radius: 52, color: '#6366f1', type: 'DRAGON' },
    mega:  { name: 'Mega Garchomp', type: 'DRAGON', aura: '#818cf8', bonus: 'Sand Force + Super Armor' },
    qcf:   { name: 'Dragon Breath', type: 'DRAGON', damage: 29, color: '#6366f1', core: '#e0e7ff', len: 400 }
  },
  {
    id: 'mewtwo', name: 'Mewtwo', dex: 150, type: 'PSYCHIC',
    role: 'Telekinetic Sovereign (Caster)', style: 'telekinetic',
    passiveName: 'Pressure (Parry Reflect)', dashName: 'Teleport', dashCharges: 1, dashCd: 1.45,
    hp: 118, speed: 256, color: '#e879f9',
    move1: { name: 'Psybolt', kind: 'ranged_basic', vfx: 'aura_sphere', damage: 14, cd: 0.35, speed: 600, radius: 10, range: 470, color: '#f472b6', type: 'PSYCHIC' },
    move2: { name: 'Psychic', kind: 'psychic_parry', vfx: 'psychic_parry', damage: 22, cd: 5.0, radius: 140, color: '#e879f9', type: 'PSYCHIC' },
    ult:   { name: 'Psystrike', kind: 'mega_beam', vfx: 'psystrike', damage: 48, cd: 8.5, radius: 215, color: '#d946ef', type: 'PSYCHIC' },
    mega:  { name: 'Mega Mewtwo Y', type: 'PSYCHIC', aura: '#f0abfc', bonus: 'Insomnia + Wide Parry' },
    qcf:   { name: 'Psybeam', type: 'PSYCHIC', damage: 29, color: '#e879f9', core: '#fdf4ff', len: 440 }
  },
  {
    id: 'rayquaza', name: 'Rayquaza', dex: 384, type: 'DRAGON',
    role: 'Sky Boss / Wind Striker', style: 'skyboss', isFlying: true,
    passiveName: 'Delta Stream (Hover)', dashName: 'Extreme Speed', dashCharges: 1, dashCd: 1.0,
    hp: 136, speed: 256, color: '#10b981',
    move1: { name: 'Dragon Tail', kind: 'melee', vfx: 'dragon_claw', damage: 21, cd: 0.56, range: 98, color: '#34d399', type: 'DRAGON' },
    move2: { name: 'Twister', kind: 'gust', vfx: 'twister', damage: 20, cd: 1.65, radius: 145, color: '#6ee7b7', type: 'DRAGON' },
    ult:   { name: 'Dragon Ascent', kind: 'dive_bomb', vfx: 'dragon_ascent', damage: 50, radius: 210, color: '#10b981', type: 'DRAGON' },
    mega:  { name: 'Mega Rayquaza', type: 'DRAGON', aura: '#34d399', bonus: 'Delta Stream + Mega Gust' },
    qcf:   { name: 'Hyper Beam', type: 'DRAGON', damage: 32, color: '#10b981', core: '#fef9c3', len: 460 }
  },
  {
    id: 'greninja', name: 'Greninja', dex: 658, type: 'WATER',
    role: 'Ninja Zoner', style: 'ninja',
    passiveName: 'Protean (3-Hit Crit)', dashName: 'Double Team', dashCharges: 1, dashCd: 0.90,
    hp: 112, speed: 278, color: '#38bdf8',
    move1: { name: 'Night Slash', kind: 'melee', vfx: 'shadow_claw', damage: 16, cd: 0.44, range: 84, color: '#818cf8', type: 'DARK' },
    move2: { name: 'Water Shuriken', kind: 'shuriken_burst', vfx: 'hydro_pump', damage: 9, count: 3, cd: 1.35, speed: 560, radius: 12, color: '#38bdf8', type: 'WATER' },
    ult:   { name: 'Giant Shuriken', kind: 'boomerang_shuriken', vfx: 'hydro_cannon', damage: 46, radius: 205, color: '#0ea5e9', type: 'WATER' },
    mega:  { name: 'Ash-Greninja', type: 'WATER', aura: '#f43f5e', bonus: 'Battle Bond (5 Shurikens!)' },
    qcf:   { name: 'Hydro Stream', type: 'WATER', damage: 27, color: '#38bdf8', core: '#e0f2fe', len: 420 }
  },
  {
    id: 'weavile', name: 'Weavile', dex: 461, type: 'ICE',
    role: 'Frost Assassin', style: 'frost',
    passiveName: 'Frostbite (Freeze Water)', dashName: 'Ice Skate', dashCharges: 1, dashCd: 0.85,
    hp: 104, speed: 286, color: '#22d3ee',
    move1: { name: 'Icicle Claw', kind: 'melee', vfx: 'aqua_jet', damage: 16, cd: 0.42, range: 82, color: '#67e8f9', type: 'ICE' },
    move2: { name: 'Ice Beam', kind: 'ice_beam', vfx: 'ice_beam', damage: 23, cd: 1.55, speed: 600, radius: 14, color: '#22d3ee', type: 'ICE' },
    ult:   { name: 'Blizzard', kind: 'gravity_vortex', vfx: 'blizzard', damage: 45, radius: 205, color: '#67e8f9', type: 'ICE' },
    mega:  { name: 'Frost Overdrive Weavile', type: 'ICE', aura: '#67e8f9', bonus: 'Permafrost + Arctic Speed' },
    qcf:   { name: 'Frost Breath', type: 'ICE', damage: 27, color: '#22d3ee', core: '#ecfeff', len: 420 }
  },
  {
    id: 'tyranitar', name: 'Tyranitar', dex: 248, type: 'ROCK',
    role: 'Sandstorm Juggernaut', style: 'wrecker',
    passiveName: 'Sand Stream', dashName: 'Sand Rush', dashCharges: 1, dashCd: 1.2,
    hp: 150, speed: 214, color: '#d97706',
    move1: { name: 'Crunch', kind: 'melee', vfx: 'dragon_rush', damage: 22, cd: 0.58, range: 86, color: '#94a3b8', type: 'DARK' },
    move2: { name: 'Stone Edge', kind: 'quake', vfx: 'earthquake', damage: 25, cd: 1.85, radius: 145, color: '#d97706', type: 'ROCK' },
    ult:   { name: 'Giga Impact', kind: 'nova', vfx: 'earthquake', damage: 48, radius: 205, color: '#f59e0b', type: 'ROCK' },
    mega:  { name: 'Mega Tyranitar', type: 'ROCK', aura: '#f59e0b', bonus: 'Sand Stream + Armor' },
    qcf:   { name: 'Dark Pulse Beam', type: 'DARK', damage: 29, color: '#64748b', core: '#f1f5f9', len: 410 }
  },
  {
    id: 'metagross', name: 'Metagross', dex: 376, type: 'STEEL',
    role: 'Armored Psychic Tank', style: 'juggernaut',
    passiveName: 'Clear Body (Anti-Slow)', dashName: 'Magnet Rise', dashCharges: 1, dashCd: 1.15,
    hp: 146, speed: 220, color: '#94a3b8',
    move1: { name: 'Meteor Mash', kind: 'melee', vfx: 'force_palm', damage: 22, cd: 0.56, range: 86, color: '#cbd5e1', type: 'STEEL' },
    move2: { name: 'Zen Headbutt', kind: 'projectile', vfx: 'aura_sphere', homing: true, damage: 23, cd: 1.65, speed: 480, radius: 15, color: '#e879f9', type: 'PSYCHIC' },
    ult:   { name: 'Meteor Nova', kind: 'nova', vfx: 'blast_burn', damage: 47, radius: 205, color: '#cbd5e1', type: 'STEEL' },
    mega:  { name: 'Mega Metagross', type: 'STEEL', aura: '#38bdf8', bonus: 'Tough Claws + Hyper Armor' },
    qcf:   { name: 'Flash Cannon', type: 'STEEL', damage: 30, color: '#cbd5e1', core: '#ffffff', len: 430 }
  },
  {
    id: 'absol', name: 'Absol', dex: 359, type: 'DARK',
    role: 'Crit-Counter Blade', style: 'assassin',
    passiveName: 'Super Luck (+25% Crit)', dashName: 'Sucker Punch', dashCharges: 1, dashCd: 0.92,
    hp: 108, speed: 276, color: '#94a3b8',
    move1: { name: 'Night Slash', kind: 'melee', vfx: 'shadow_claw', damage: 18, cd: 0.44, range: 88, color: '#94a3b8', type: 'DARK' },
    move2: { name: 'Psycho Cut', kind: 'projectile', vfx: 'psycho_cut', damage: 22, cd: 1.5, speed: 520, radius: 15, color: '#f472b6', type: 'PSYCHIC' },
    ult:   { name: 'Nightfall Slash', kind: 'nova', vfx: 'nightmare_rift', damage: 46, radius: 195, color: '#64748b', type: 'DARK' },
    mega:  { name: 'Mega Absol', type: 'DARK', aura: '#f8fafc', bonus: 'Magic Bounce + Winged Crit' },
    qcf:   { name: 'Night Daze Beam', type: 'DARK', damage: 28, color: '#475569', core: '#e2e8f0', len: 420 }
  },
  {
    id: 'luxray', name: 'Luxray', dex: 405, type: 'ELECTRIC',
    role: 'Apex Volt Predator', style: 'rushdown',
    passiveName: 'X-Ray Eyes (Anti-Stealth)', dashName: 'Volt Pounce', dashCharges: 1, dashCd: 0.88,
    hp: 118, speed: 266, color: '#facc15',
    move1: { name: 'Thunder Fang', kind: 'melee', vfx: 'iron_tail', damage: 19, cd: 0.46, range: 84, color: '#facc15', type: 'ELECTRIC' },
    move2: { name: 'Discharge', kind: 'quake', vfx: 'volt_tackle', damage: 22, cd: 1.6, radius: 140, color: '#fde047', type: 'ELECTRIC' },
    ult:   { name: 'Thunder Roar', kind: 'mega_beam', vfx: 'volt_tackle', damage: 46, radius: 200, color: '#facc15', type: 'ELECTRIC' },
    mega:  { name: 'Overdrive Luxray', type: 'ELECTRIC', aura: '#fde047', bonus: 'Guts + Max Voltage' },
    qcf:   { name: 'Lux Bolt Beam', type: 'ELECTRIC', damage: 29, color: '#facc15', core: '#ffffff', len: 430 }
  },
  {
    id: 'gardevoir', name: 'Gardevoir', dex: 282, type: 'FAIRY',
    role: 'Starlight Rift Zoner', style: 'telekinetic',
    passiveName: 'Pixilate (+Starlight)', dashName: 'Fairy Blink', dashCharges: 1, dashCd: 1.05,
    hp: 112, speed: 242, color: '#f472b6',
    move1: { name: 'Dazzling Pulse', kind: 'melee', vfx: 'psycho_cut', damage: 16, cd: 0.48, range: 86, color: '#f9a8d4', type: 'FAIRY' },
    move2: { name: 'Moonblast', kind: 'projectile', vfx: 'aura_sphere', homing: true, damage: 24, cd: 1.65, speed: 460, radius: 16, color: '#f472b6', type: 'FAIRY' },
    ult:   { name: 'Black Hole Rift', kind: 'gravity_vortex', vfx: 'psystrike', damage: 47, radius: 215, color: '#f472b6', type: 'FAIRY' },
    mega:  { name: 'Mega Gardevoir', type: 'FAIRY', aura: '#fbcfe8', bonus: 'Pixilate + Cosmic Grace' },
    qcf:   { name: 'Pixilate Hyper Voice', type: 'FAIRY', damage: 30, color: '#f472b6', core: '#fdf2f8', len: 440 }
  },
  {
    id: 'gallade', name: 'Gallade', dex: 475, type: 'FIGHTING',
    role: 'Dual-Blade Samurai', style: 'duelist',
    passiveName: 'Sacred Guard-Pierce', dashName: 'Blade Step', dashCharges: 2, dashCd: 1.0,
    hp: 120, speed: 256, color: '#34d399',
    move1: { name: 'Sacred Sword', kind: 'melee', vfx: 'leaf_blade', guardPierce: true, damage: 19, cd: 0.46, range: 92, color: '#34d399', type: 'FIGHTING' },
    move2: { name: 'Psycho Cut Wave', kind: 'projectile', vfx: 'psycho_cut', damage: 22, cd: 1.55, speed: 540, radius: 15, color: '#e879f9', type: 'PSYCHIC' },
    ult:   { name: 'Close Combat Barrage', kind: 'blink_flurry', vfx: 'aura_storm', damage: 48, radius: 195, color: '#34d399', type: 'FIGHTING' },
    mega:  { name: 'Mega Gallade', type: 'FIGHTING', aura: '#34d399', bonus: 'Inner Focus + Twin Blades' },
    qcf:   { name: 'Aura Saber Beam', type: 'FIGHTING', damage: 30, color: '#34d399', core: '#ecfdf5', len: 420 }
  },
  {
    id: 'scizor', name: 'Scizor', dex: 212, type: 'BUG',
    role: 'Bullet-Punch Brawler', style: 'rushdown',
    passiveName: 'Technician (Fast Combo)', dashName: 'Bullet Dash', dashCharges: 2, dashCd: 0.92,
    hp: 124, speed: 258, color: '#ef4444',
    move1: { name: 'Bullet Punch', kind: 'melee', vfx: 'blaze_kick', damage: 18, cd: 0.38, range: 82, color: '#f87171', type: 'STEEL' },
    move2: { name: 'X-Scissor Slash', kind: 'cone', vfx: 'leaf_blade', damage: 10, count: 4, cd: 1.55, speed: 520, radius: 13, color: '#a3e635', type: 'BUG' },
    ult:   { name: 'Crimson Blitz', kind: 'charge_rush', vfx: 'blast_burn', damage: 46, radius: 190, color: '#a3e635', type: 'BUG' },
    mega:  { name: 'Mega Scizor', type: 'BUG', aura: '#ef4444', bonus: 'Armored Technician Claws' },
    qcf:   { name: 'Bug Buzz Beam', type: 'BUG', damage: 28, color: '#a3e635', core: '#ecfccb', len: 410 }
  },
  {
    id: 'gyarados', name: 'Gyarados', dex: 130, type: 'WATER',
    role: 'Leviathan Wrecker', style: 'wrecker',
    passiveName: 'Dragon Dance (Ramp)', dashName: 'Waterfall Surge', dashCharges: 1, dashCd: 1.08,
    hp: 142, speed: 224, color: '#0284c7',
    move1: { name: 'Aqua Tail', kind: 'melee', vfx: 'aqua_jet', damage: 21, cd: 0.56, range: 94, color: '#38bdf8', type: 'WATER' },
    move2: { name: 'Whirlpool', kind: 'beam', vfx: 'hydro_pump', damage: 25, cd: 1.8, speed: 540, radius: 18, color: '#0ea5e9', type: 'WATER' },
    ult:   { name: 'Hyper Maelstrom', kind: 'charge_rush', vfx: 'hydro_cannon', damage: 49, radius: 215, color: '#0284c7', type: 'WATER' },
    mega:  { name: 'Mega Gyarados', type: 'DARK', aura: '#1e3a8a', bonus: 'Mold Breaker + Dark Fury' },
    qcf:   { name: 'Leviathan Hyper Beam', type: 'WATER', damage: 32, color: '#38bdf8', core: '#f0f9ff', len: 450 }
  },
  {
    id: 'salamence', name: 'Salamence', dex: 373, type: 'DRAGON',
    role: 'Aerial Dive-Bomber', style: 'skyboss', isFlying: true,
    passiveName: 'Moxie (Aerial Speed)', dashName: 'Dragon Dive', dashCharges: 1, dashCd: 0.96,
    hp: 132, speed: 258, color: '#3b82f6',
    move1: { name: 'Dragon Rush', kind: 'melee', vfx: 'dragon_claw', damage: 20, cd: 0.50, range: 90, color: '#60a5fa', type: 'DRAGON' },
    move2: { name: 'Draco Breath', kind: 'cone', vfx: 'flamethrower', damage: 10, count: 5, cd: 1.7, speed: 500, radius: 14, color: '#ef4444', type: 'DRAGON' },
    ult:   { name: 'Aerilate Meteor', kind: 'dive_bomb', vfx: 'draco_meteor', damage: 44, radius: 195, color: '#3b82f6', type: 'DRAGON' },
    mega:  { name: 'Mega Salamence', type: 'DRAGON', aura: '#38bdf8', bonus: 'Aerilate Glider + Hyper Speed' },
    qcf:   { name: 'Aerilate Hyper Beam', type: 'DRAGON', damage: 31, color: '#60a5fa', core: '#e0f2fe', len: 440 }
  },
  {
    id: 'dragapult', name: 'Dragapult', dex: 887, type: 'GHOST',
    role: 'Supersonic Missile Zoner', style: 'zoner',
    passiveName: 'Phantom Darts', dashName: 'Phantom Force', dashCharges: 2, dashCd: 0.95,
    hp: 112, speed: 282, color: '#818cf8',
    move1: { name: 'Phantom Claw', kind: 'melee', vfx: 'shadow_claw', damage: 16, cd: 0.44, range: 82, color: '#a78bfa', type: 'GHOST' },
    move2: { name: 'Dragon Darts', kind: 'shuriken_burst', vfx: 'shadow_claw', homing: true, damage: 11, count: 2, cd: 1.45, speed: 590, radius: 12, color: '#c084fc', type: 'DRAGON' },
    ult:   { name: 'Dreepy Barrage', kind: 'dreepy_swarm', vfx: 'nightmare_rift', damage: 46, radius: 205, color: '#818cf8', type: 'GHOST' },
    mega:  { name: 'Overdrive Dragapult', type: 'GHOST', aura: '#c084fc', bonus: 'Supersonic Quad-Darts' },
    qcf:   { name: 'Spectral Jet Beam', type: 'GHOST', damage: 29, color: '#a855f7', core: '#f5f3ff', len: 450, phaseRocks: true }
  },
  {
    id: 'deoxys', name: 'Deoxys', dex: 386, type: 'PSYCHIC',
    role: 'Cosmic Sovereign (Caster)', style: 'telekinetic',
    passiveName: 'Dynamic Forme Shift', dashName: 'Speed Warp', dashCharges: 1, dashCd: 1.35,
    hp: 112, speed: 272, color: '#fb7185',
    move1: { name: 'Cosmic Needle', kind: 'ranged_basic', vfx: 'aura_sphere', damage: 12, cd: 0.30, speed: 650, radius: 9, range: 480, color: '#fb7185', type: 'PSYCHIC' },
    move2: { name: 'Psycho Boost Orb', kind: 'projectile', vfx: 'aura_sphere', homing: true, damage: 28, cd: 5.0, speed: 520, radius: 15, color: '#f43f5e', type: 'PSYCHIC' },
    ult:   { name: 'Cosmic Supernova', kind: 'gravity_vortex', vfx: 'psystrike', damage: 50, cd: 9.0, radius: 210, color: '#fb7185', type: 'PSYCHIC' },
    mega:  { name: 'Deoxys-Attack', type: 'PSYCHIC', aura: '#f43f5e', bonus: 'Max Cosmic Forme Power' },
    qcf:   { name: 'Psycho Boost Beam', type: 'PSYCHIC', damage: 34, color: '#f43f5e', core: '#ffe4e6', len: 460 }
  },
  {
    id: 'regigigas', name: 'Regigigas', dex: 486, type: 'ROCK',
    role: 'Colossal Slow-Start Titan', style: 'juggernaut',
    passiveName: 'Slow Start (30% HP or 5 Parries)', dashName: 'Titan Stomp', dashCharges: 1, dashCd: 1.25,
    hp: 290, speed: 222, color: '#facc15',
    move1: { name: 'Crush Grip', kind: 'melee', vfx: 'dragon_rush', damage: 24, cd: 0.62, range: 96, color: '#facc15', type: 'ROCK' },
    move2: { name: 'Rock Quake', kind: 'quake', vfx: 'earthquake', damage: 26, cd: 1.95, radius: 165, color: '#d97706', type: 'ROCK' },
    ult:   { name: 'Giga Impact', kind: 'charge_rush', vfx: 'earthquake', damage: 56, radius: 220, color: '#fde047', type: 'ROCK' },
    mega:  { name: 'Awakened Colossus', type: 'ROCK', aura: '#fde047', bonus: 'Ancient Regi Overdrive' },
    qcf:   { name: 'Titan Hyper Beam', type: 'ROCK', damage: 34, color: '#fbbf24', core: '#fef9c3', len: 450 }
  }
];

const EVOLUTION_LINES = {
  sceptile:  [{ dex: 252, name: 'Treecko' }, { dex: 253, name: 'Grovyle' }, { dex: 254, name: 'Sceptile' }],
  gengar:    [{ dex: 92,  name: 'Gastly' }, { dex: 93, name: 'Haunter' }, { dex: 94, name: 'Gengar' }],
  charizard: [{ dex: 4,   name: 'Charmander' }, { dex: 5, name: 'Charmeleon' }, { dex: 6, name: 'Charizard' }],
  blastoise: [{ dex: 7,   name: 'Squirtle' }, { dex: 8, name: 'Wartortle' }, { dex: 9, name: 'Blastoise' }],
  pikachu:   [{ dex: 172, name: 'Pichu' }, { dex: 25, name: 'Pikachu' }],
  lucario:   [{ dex: 447, name: 'Riolu' }, { dex: 448, name: 'Lucario' }],
  blaziken:  [{ dex: 255, name: 'Torchic' }, { dex: 256, name: 'Combusken' }, { dex: 257, name: 'Blaziken' }],
  garchomp:  [{ dex: 443, name: 'Gible' }, { dex: 444, name: 'Gabite' }, { dex: 445, name: 'Garchomp' }],
  greninja:  [{ dex: 656, name: 'Froakie' }, { dex: 657, name: 'Frogadier' }, { dex: 658, name: 'Greninja' }],
  weavile:   [{ dex: 215, name: 'Sneasel' }, { dex: 461, name: 'Weavile' }],
  tyranitar: [{ dex: 246, name: 'Larvitar' }, { dex: 247, name: 'Pupitar' }, { dex: 248, name: 'Tyranitar' }],
  metagross: [{ dex: 374, name: 'Beldum' }, { dex: 375, name: 'Metang' }, { dex: 376, name: 'Metagross' }],
  luxray:    [{ dex: 403, name: 'Shinx' }, { dex: 404, name: 'Luxio' }, { dex: 405, name: 'Luxray' }],
  gardevoir: [{ dex: 280, name: 'Ralts' }, { dex: 281, name: 'Kirlia' }, { dex: 282, name: 'Gardevoir' }],
  gallade:   [{ dex: 280, name: 'Ralts' }, { dex: 281, name: 'Kirlia' }, { dex: 475, name: 'Gallade' }],
  scizor:    [{ dex: 123, name: 'Scyther' }, { dex: 212, name: 'Scizor' }],
  gyarados:  [{ dex: 129, name: 'Magikarp' }, { dex: 130, name: 'Gyarados' }],
  salamence: [{ dex: 371, name: 'Bagon' }, { dex: 372, name: 'Shelgon' }, { dex: 373, name: 'Salamence' }],
  dragapult: [{ dex: 885, name: 'Dreepy' }, { dex: 886, name: 'Drakloak' }, { dex: 887, name: 'Dragapult' }]
};

const FUSION_ULTIMATES = [
  { id: 'wildfire_pledge',   a: ['FIRE'], b: ['GRASS'],            name: '🔥 WILDFIRE PLEDGE',      color: '#f97316', sec: '#4ade80', dmg: 56, radius: 240, status: 'burn',     weather: 'sun' },
  { id: 'tempest_surge',     a: ['WATER'], b: ['ELECTRIC'],        name: '⚡ TEMPEST SURGE',         color: '#38bdf8', sec: '#facc15', dmg: 55, radius: 245, status: 'paralyze', weather: 'storm' },
  { id: 'scalding_nova',     a: ['FIRE'], b: ['WATER'],            name: '☁️ SCALDING STEAM NOVA',   color: '#fb923c', sec: '#60a5fa', dmg: 56, radius: 240, status: 'soaked',   weather: 'rain' },
  { id: 'glacial_shatter',   a: ['ICE'], b: ['FIGHTING','DRAGON'], name: '❄️ GLACIAL SHATTER STRIKE',color: '#67e8f9', sec: '#818cf8', dmg: 60, radius: 230, status: 'frost',    weather: 'hail' },
  { id: 'eclipse_rift',      a: ['GHOST'], b: ['PSYCHIC','DARK'],  name: '🌑 ECLIPSE RIFT',          color: '#a855f7', sec: '#f43f5e', dmg: 58, radius: 245, status: 'poison',   weather: 'eclipse' },
  { id: 'starlight_sing',    a: ['FAIRY'], b: ['DRAGON','PSYCHIC'],name: '✨ STARLIGHT SINGULARITY', color: '#f472b6', sec: '#38bdf8', dmg: 56, radius: 250, healPct: 0.15,        weather: 'starlight' },
  { id: 'iron_meteor',       a: ['ROCK'], b: ['STEEL','DRAGON'],   name: '☄️ IRON METEOR STORM',     color: '#d97706', sec: '#cbd5e1', dmg: 58, radius: 240, crater: true,         weather: 'sandstorm' },
  { id: 'volt_dragon',       a: ['DRAGON'], b: ['ELECTRIC'],       name: '🐉⚡ VOLT DRAGON ASCENT',  color: '#6366f1', sec: '#fde047', dmg: 58, radius: 235, status: 'paralyze', weather: 'delta_wind' },
  { id: 'blazing_scythe',    a: ['BUG'], b: ['FIRE','STEEL'],      name: '🪲🔥 BLAZING SCYTHE BLITZ',color: '#a3e635', sec: '#ef4444', dmg: 57, radius: 230, status: 'burn',     weather: 'spore_bloom' },
  { id: 'absolute_zero',     a: ['WATER'], b: ['ICE'],             name: '🌊❄️ ABSOLUTE ZERO TSUNAMI',color: '#0ea5e9', sec: '#67e8f9', dmg: 56, radius: 250, status: 'frost',   weather: 'hail' },
  { id: 'railgun_sing',      a: ['ELECTRIC'], b: ['STEEL','PSYCHIC'],name: '🧲⚡ RAILGUN SINGULARITY',color: '#facc15', sec: '#e879f9', dmg: 58, radius: 250, status: 'paralyze', weather: 'storm' },
  { id: 'rising_nova',       a: ['FIGHTING'], b: ['FIRE','ELECTRIC'],name: '🥊🔥 RISING NOVA RUSH',  color: '#ef4444', sec: '#fbbf24', dmg: 59, radius: 225, status: 'burn',     weather: 'sun' }
];

// Lore-accurate height scaling relative to a ~1.65m Trainer (~54px tall on sidelines)
const DEX_LORE_SCALE = {
  // Tiny Stage 1 Pre-Evos (0.3m - 0.7m)
  172: 0.62, 252: 0.68, 4: 0.70, 7: 0.68, 255: 0.66, 656: 0.64,
  280: 0.66, 371: 0.70, 403: 0.68, 885: 0.66, 374: 0.70, 443: 0.72,
  246: 0.70, 447: 0.74, 215: 0.80, 129: 0.76,
  // Mid Stage 2 Pre-Evos & Compact Fighters (0.8m - 1.3m)
  25:  0.76, 461: 0.88, 253: 0.86, 5: 0.90, 8: 0.88, 256: 0.88,
  657: 0.84, 281: 0.82, 372: 0.92, 404: 0.88, 886: 0.96, 375: 0.98,
  444: 0.98, 247: 0.92, 92:  0.86, 93: 1.00,
  // Human-Sized Fighters (1.2m - 1.8m)
  448: 0.96, 359: 0.96, 405: 1.02, 94: 1.04, 658: 1.04, 123: 1.06,
  9:   1.12, 282: 1.08, 475: 1.08, 6:  1.16, 254: 1.12, 386: 1.12,
  212: 1.14, 376: 1.24, 373: 1.26,
  // Towering Titans (1.9m - 3.0m)
  257: 1.18, 445: 1.22, 150: 1.24, 248: 1.28, 887: 1.32,
  // Colossal Leviathans & Legendaries (3.7m - 7.0m)
  130: 1.50, 384: 1.58, 486: 1.65
};

function getLoreScale(dex, isMega = false, isDynamax = false) {
  if (isDynamax) return 1.82;
  const base = DEX_LORE_SCALE[dex] || 1.0;
  return base * (isMega ? 1.10 : 1.0);
}

// ==================== INNATE BIOME WEATHER & 5-HIT WEATHER ALCHEMY ====================
const ARENA_WEATHER_CONFIG = {
  sunscorched_dunes: {
    innate: 'sandstorm',
    mutations: [
      { types: ['FIRE'],            target: 'glassy_downpour', label: '💎 GLASSY DOWNPOUR',  icon: '🔥', color: '#f97316' },
      { types: ['WATER'],           target: 'oasis_fog',       label: '🌫️ OASIS FOG',        icon: '💧', color: '#94a3b8' },
      { types: ['GRASS', 'DRAGON'], target: 'leaf_dust_devil', label: '🌪️ LEAF DUST-DEVIL',  icon: '🍃', color: '#4ade80' }
    ]
  },
  verdant_plains: {
    innate: 'sunlit_breeze',
    mutations: [
      { types: ['FIRE'],            target: 'ashfall_firestorm', label: '🔥 ASHFALL FIRESTORM', icon: '🔥', color: '#fb923c' },
      { types: ['WATER'],           target: 'lush_monsoon',      label: '🌈 LUSH MONSOON',      icon: '💧', color: '#38bdf8' },
      { types: ['BUG', 'GRASS'],    target: 'spore_bloom',       label: '🌸 HYPER SPORE BLOOM', icon: '🌸', color: '#a3e635' }
    ]
  },
  obsidian_gorge: {
    innate: 'volcanic_haze',
    mutations: [
      { types: ['WATER'],           target: 'steam_deluge',       label: '☁️ SCALDING STEAM',    icon: '💧', color: '#cbd5e1' },
      { types: ['ELECTRIC'],        target: 'volcanic_lightning', label: '⚡ VOLCANIC LIGHTNING', icon: '⚡', color: '#facc15' },
      { types: ['ICE'],             target: 'brittle_permafrost', label: '🪨 BRITTLE PERMAFROST', icon: '❄️', color: '#67e8f9' }
    ]
  },
  glacial_cavern: {
    innate: 'subzero_snow',
    mutations: [
      { types: ['ICE', 'WATER'],    target: 'whiteout_blizzard', label: '🌨️ WHITEOUT BLIZZARD', icon: '❄️', color: '#bae6fd' },
      { types: ['FIRE'],            target: 'freezing_rain',     label: '💧 FREEZING RAIN',     icon: '🔥', color: '#38bdf8' },
      { types: ['FAIRY', 'PSYCHIC'],target: 'starlight',         label: '✨ POLAR AURORA',      icon: '✨', color: '#f472b6' }
    ]
  },
  haunted_manor: {
    innate: 'spectral_moon',
    mutations: [
      { types: ['GHOST', 'DARK'],   target: 'eclipse',           label: '🌑 BLOOD MOON ECLIPSE', icon: '🌑', color: '#fb7185' },
      { types: ['FAIRY', 'ELECTRIC'],target: 'exorcism_radiance',label: '🌟 EXORCISM RADIANCE',  icon: '🌟', color: '#fde047' },
      { types: ['FIRE'],            target: 'wisp_surge',        label: '🕯️ WILL-O-WISP SURGE',  icon: '🕯️', color: '#c084fc' }
    ]
  },
  volt_spire: {
    innate: 'static_hum',
    mutations: [
      { types: ['ELECTRIC', 'STEEL'],target: 'magnetic_overdrive',label: '🧲 MAGNETIC OVERDRIVE',icon: '⚡', color: '#facc15' },
      { types: ['WATER'],            target: 'short_circuit',     label: '⛈️ SHORT-CIRCUIT',     icon: '💧', color: '#38bdf8' },
      { types: ['ROCK', 'DRAGON'],   target: 'delta_wind',        label: '🌪️ IONIZED GALE',      icon: '🌪️', color: '#34d399' }
    ]
  }
};

const WEATHER_DISPLAY_META = {
  // Innate Biome Weathers
  sandstorm:          { txt: '🏜️ DESERT SANDSTORM',   col: '#fbbf24' },
  sunlit_breeze:      { txt: '☀️ SUNLIT BREEZE',      col: '#fde047' },
  volcanic_haze:      { txt: '🌋 VOLCANIC HAZE',      col: '#fb923c' },
  subzero_snow:       { txt: '❄️ SUBZERO SNOW',       col: '#bae6fd' },
  spectral_moon:      { txt: '🌙 SPECTRAL MOON',      col: '#c084fc' },
  static_hum:         { txt: '⚡ STATIC HUM',          col: '#facc15' },
  // 18 Evolved Mutations + Classic Weathers
  glassy_downpour:    { txt: '💎 GLASSY DOWNPOUR',    col: '#f97316' },
  oasis_fog:          { txt: '🌫️ OASIS FOG',          col: '#cbd5e1' },
  leaf_dust_devil:    { txt: '🌪️ LEAF DUST-DEVIL',    col: '#4ade80' },
  ashfall_firestorm:  { txt: '🔥 ASHFALL FIRESTORM',  col: '#ef4444' },
  lush_monsoon:       { txt: '🌈 LUSH MONSOON',       col: '#38bdf8' },
  spore_bloom:        { txt: '🌸 HYPER SPORE BLOOM',  col: '#a3e635' },
  steam_deluge:       { txt: '☁️ SCALDING STEAM',     col: '#e2e8f0' },
  volcanic_lightning: { txt: '⚡ VOLCANIC LIGHTNING', col: '#fde047' },
  brittle_permafrost: { txt: '🪨 BRITTLE PERMAFROST', col: '#67e8f9' },
  whiteout_blizzard:  { txt: '🌨️ WHITEOUT BLIZZARD',  col: '#e0f2fe' },
  freezing_rain:      { txt: '💧 FREEZING RAIN',      col: '#38bdf8' },
  starlight:          { txt: '✨ POLAR AURORA',       col: '#f472b6' },
  eclipse:            { txt: '🌑 BLOOD MOON ECLIPSE', col: '#fb7185' },
  exorcism_radiance:  { txt: '🌟 EXORCISM RADIANCE',  col: '#fde047' },
  wisp_surge:         { txt: '🕯️ WILL-O-WISP SURGE',  col: '#c084fc' },
  magnetic_overdrive: { txt: '🧲 MAGNETIC OVERDRIVE', col: '#facc15' },
  short_circuit:      { txt: '⛈️ SHORT-CIRCUIT',      col: '#38bdf8' },
  delta_wind:         { txt: '🌪️ IONIZED GALE',       col: '#34d399' },
  sun:                { txt: '☀️ HARSH SUN',          col: '#fde047' },
  rain:               { txt: '🌧️ HEAVY RAIN',         col: '#38bdf8' },
  storm:              { txt: '⛈️ THUNDERSTORM',       col: '#facc15' },
  hail:               { txt: '❄️ HAILSTORM',          col: '#67e8f9' },
  mist:               { txt: '✨ PSYCHIC MIST',       col: '#f0abfc' }
};

const TRAINERS = [
  {
    id: 'ash', name: 'Ash', title: 'World Monarch', sprite: 'assets/trainers/ash.png', color: '#facc15',
    teamBuff: '+15% Ult/Mega on 3+ combos & +30% Tag Assist',
    aces: ['pikachu', 'greninja'],
    aceDesc: 'Pikachu → Gigantamax Dynamax! • Greninja starts +50% Mega'
  },
  {
    id: 'red', name: 'Red', title: 'Mt. Silver Legend', sprite: 'assets/trainers/red.png', color: '#ef4444',
    teamBuff: '+12% QCF Beam dmg & +20% Beam Clash power',
    aces: ['charizard'],
    aceDesc: 'Charizard starts battle in Mega Charizard X (24s)!'
  },
  {
    id: 'silver', name: 'Silver', title: 'Johto Rival', sprite: 'assets/trainers/silver.png', color: '#f43f5e',
    teamBuff: '+20% Wall-Splat/Cliff-Drop dmg & -15% Dash CD',
    aces: ['weavile', 'gengar'],
    aceDesc: 'Weavile 100% Frostbite • Gengar +15% Hex dmg'
  },
  {
    id: 'gold', name: 'Gold', title: 'Johto Champion', sprite: 'assets/trainers/gold.png', color: '#fbbf24',
    teamBuff: '+10% Move Speed & +25% Berry/Honey healing',
    aces: ['blaziken', 'pikachu'],
    aceDesc: 'Blaziken/Pikachu start with +1 Passive Stack'
  },
  {
    id: 'cynthia', name: 'Cynthia', title: 'Sinnoh Champion', sprite: 'assets/trainers/cynthia.png', color: '#a855f7',
    teamBuff: '+15% High Ground & Super-Effective damage',
    aces: ['garchomp', 'lucario'],
    aceDesc: 'Garchomp starts +50% Mega • Lucario +20% base Aura'
  },
  {
    id: 'blue', name: 'Blue', title: 'Kanto Tactician', sprite: 'assets/trainers/blue.png', color: '#38bdf8',
    teamBuff: '+20% Reaction dmg & -12% Special CD',
    aces: ['blastoise'],
    aceDesc: 'Blastoise starts +60% Mega & 40% Shell Guard'
  },
  {
    id: 'giovanni', name: 'Giovanni', title: 'Rocket Boss', sprite: 'assets/trainers/giovanni.png', color: '#e879f9',
    teamBuff: '+15% Heavy damage & knockback force',
    aces: ['mewtwo'],
    aceDesc: 'Mewtwo Psychic reflects at 1.75x & stronger Pressure'
  },
  {
    id: 'zinnia', name: 'Zinnia', title: 'Draconid Lorekeeper', sprite: 'assets/trainers/zinnia.png', color: '#34d399',
    teamBuff: '+20% Weather duration & +15% Mega gain in Weather',
    aces: ['rayquaza', 'sceptile'],
    aceDesc: 'Rayquaza starts +60% Mega • Sceptile gets 3 Dashes!'
  }
];

const DIFFICULTY_PROFILES = {
  casual:   { label: 'Casual',   reaction: 0.65, spdMult: 0.72, leadAim: 0.0,  guardChance: 0.14, justGuardChance: 0.0,  comboDepth: 1, canTag: false, chargedHeavyChance: 0.15, beamClashChance: 0.25 },
  rival:    { label: 'Rival',    reaction: 0.38, spdMult: 0.86, leadAim: 0.35, guardChance: 0.36, justGuardChance: 0.10, comboDepth: 2, canTag: true,  chargedHeavyChance: 0.42, beamClashChance: 0.50 },
  ace:      { label: 'Ace',      reaction: 0.24, spdMult: 0.96, leadAim: 0.70, guardChance: 0.58, justGuardChance: 0.22, comboDepth: 3, canTag: true,  chargedHeavyChance: 0.68, beamClashChance: 0.72 },
  champion: { label: 'Champion', reaction: 0.15, spdMult: 1.03, leadAim: 0.95, guardChance: 0.76, justGuardChance: 0.35, comboDepth: 3, canTag: true,  chargedHeavyChance: 0.85, beamClashChance: 0.88 }
};

const RIVAL_PERSONALITIES = {
  ash: {
    aggression: 1.15, guardBias: 0.85, highGroundBias: 0.9, itemBias: 1.25,
    barks: {
      start: "I choose you! Let's give this everything we've got!",
      mega: "Our bond is at full power — let's go!",
      clash: "Push back! We're not losing this beam clash!",
      guard: "Nice try! I saw that one coming!",
      guardBreak: "Break right through their defense!",
      tag: "Take a breather — you're up next!",
      lowHp: "It's never over until the very last second!"
    }
  },
  red: {
    aggression: 1.30, guardBias: 1.10, highGroundBias: 1.0, itemBias: 0.9,
    barks: {
      start: "...!",
      mega: "...!!",
      clash: "...!",
      guard: "...",
      guardBreak: "...!!",
      tag: "...",
      lowHp: "...!!!"
    }
  },
  silver: {
    aggression: 1.22, guardBias: 0.9, highGroundBias: 0.95, itemBias: 1.1,
    barks: {
      start: "Don't waste my time. Show me real strength!",
      mega: "Hmph. Now you'll see true power!",
      clash: "My beam will overwhelm yours!",
      guard: "Too slow. Completely predictable!",
      guardBreak: "Shatter that pathetic guard!",
      tag: "Switch in! Finish them off!",
      lowHp: "Tch... I refuse to lose to you!"
    }
  },
  gold: {
    aggression: 1.1, guardBias: 0.95, highGroundBias: 1.0, itemBias: 1.35,
    barks: {
      start: "Alright! Let's make this a battle to remember!",
      mega: "Whoa — Mega Evolution time!",
      clash: "Here comes maximum output!",
      guard: "Blocked it clean!",
      guardBreak: "Boom! Right through your shield!",
      tag: "Tagging in a fresh partner!",
      lowHp: "Now my heart's really pumping!"
    }
  },
  cynthia: {
    aggression: 1.05, guardBias: 1.30, highGroundBias: 1.45, itemBias: 1.1,
    barks: {
      start: "Show me the bond you share with your Pokémon.",
      mega: "Witness the zenith of our training!",
      clash: "Impressive resolve... let's test our limits!",
      guard: "Read and countered.",
      guardBreak: "Your stance left an opening.",
      tag: "A tactical pivot — step forward!",
      lowHp: "My heart races... this is a true Championship clash!"
    }
  },
  blue: {
    aggression: 1.12, guardBias: 1.18, highGroundBias: 1.2, itemBias: 1.15,
    barks: {
      start: "Smell ya later? Nah, let's settle this right now!",
      mega: "Check out this Mega Evolution!",
      clash: "No way I'm losing a beam struggle!",
      guard: "Ha! Read you like an open book!",
      guardBreak: "Crack! Shield's gone!",
      tag: "Smart switch — try handling this matchup!",
      lowHp: "Okay, you're good... time to get serious!"
    }
  },
  giovanni: {
    aggression: 1.25, guardBias: 1.05, highGroundBias: 1.1, itemBias: 0.85,
    barks: {
      start: "Witness the overwhelming might of Team Rocket.",
      mega: "Behold perfection unleashed!",
      clash: "Futile resistance!",
      guard: "Is that the best you can muster?",
      guardBreak: "Crush their defenses utterly!",
      tag: "Step aside. Send in the next enforcer.",
      lowHp: "Insolent... I will end this myself!"
    }
  },
  zinnia: {
    aggression: 1.18, guardBias: 0.95, highGroundBias: 1.25, itemBias: 1.15,
    barks: {
      start: "Let the skies and earth bear witness to our clash!",
      mega: "Heed the call of the ancients — ascend!",
      clash: "Feel the roar of the heavens!",
      guard: "Not a scratch!",
      guardBreak: "Tear through their guard!",
      tag: "Rotate! Keep the momentum soaring!",
      lowHp: "This storm is only getting fiercer!"
    }
  }
};

const GAUNTLET_LADDER = [
  { round: 1, trainerId: 'silver',   difficulty: 'rival',    arenaKey: 'glacial_cavern',    team: ['weavile', 'tyranitar', 'gengar'],   subtitle: 'Round 1 • Johto Rival' },
  { round: 2, trainerId: 'giovanni', difficulty: 'ace',      arenaKey: 'obsidian_gorge',    team: ['tyranitar', 'metagross', 'mewtwo'], subtitle: 'Round 2 • Rocket Boss' },
  { round: 3, trainerId: 'cynthia',  difficulty: 'ace',      arenaKey: 'sunscorched_dunes', team: ['absol', 'lucario', 'garchomp'],     subtitle: 'Round 3 • Sinnoh Champion' },
  { round: 4, trainerId: 'red',      difficulty: 'champion', arenaKey: 'verdant_plains',    team: ['pikachu', 'blastoise', 'charizard'], subtitle: 'FINAL • Mt. Silver Legend' }
];
