// ==================== PMD MOVE PARTICLE & HIT SPARK LOADER ====================
const PMD_VFX_DEFS = {
  hit_neutral:     { file: 'assets/vfx/hit_neutral.png',     fw: 64,  fh: 64,  frames: 4 },
  hit_super:       { file: 'assets/vfx/hit_super.png',       fw: 64,  fh: 64,  frames: 6 },
  aura_sphere:     { file: 'assets/vfx/aura_sphere.png',     fw: 32,  fh: 32,  frames: 6 },
  energy_ball:     { file: 'assets/vfx/energy_ball.png',     fw: 32,  fh: 32,  frames: 12 },
  shadow_ball:     { file: 'assets/vfx/shadow_ball.png',     fw: 24,  fh: 24,  frames: 2 },
  flamethrower:    { file: 'assets/vfx/flamethrower.png',    fw: 54,  fh: 54,  frames: 12 },
  fire_spin:       { file: 'assets/vfx/fire_spin.png',       fw: 8,   fh: 8,   frames: 7 },
  hydro_pump:      { file: 'assets/vfx/hydro_pump.png',      fw: 32,  fh: 32,  frames: 4 },
  spark:           { file: 'assets/vfx/spark.png',           fw: 72,  fh: 72,  frames: 4 },
  leaf_blade:      { file: 'assets/vfx/leaf_blade.png',      fw: 88,  fh: 88,  frames: 31 },
  shadow_claw:     { file: 'assets/vfx/shadow_claw.png',     fw: 64,  fh: 64,  frames: 14 },
  slash:           { file: 'assets/vfx/slash.png',           fw: 48,  fh: 48,  frames: 8 },
  slash_blue:      { file: 'assets/vfx/slash_blue.png',      fw: 32,  fh: 32,  frames: 4 },
  psycho_cut:      { file: 'assets/vfx/psycho_cut.png',      fw: 56,  fh: 56,  frames: 31 },
  draco_explosion: { file: 'assets/vfx/draco_explosion.png', fw: 104, fh: 104, frames: 7 },
  explosion:       { file: 'assets/vfx/explosion.png',       fw: 88,  fh: 88,  frames: 15 }
};

const pmdVfx = {};

function initPmdVfx() {
  for (const [key, def] of Object.entries(PMD_VFX_DEFS)) {
    const img = new Image();
    img.src = def.file;
    pmdVfx[key] = { ...def, img };
  }
}

function getPmdVfx(key) {
  const entry = pmdVfx[key];
  if (!entry || !entry.img || !entry.img.complete || entry.img.naturalWidth <= 0) return null;
  return entry;
}

function spawnHitSpark(x, y, kind = 'hit_neutral', scale = 1.0, life = 0.24) {
  if (!state.hitSparks) state.hitSparks = [];
  if (state.hitSparks.length >= 24) state.hitSparks.shift();
  state.hitSparks.push({ x, y, kind, scale, life, maxLife: life });
}

initPmdVfx();
