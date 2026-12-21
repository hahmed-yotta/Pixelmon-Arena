// ==================== PMD ARENA PICKUPS & STAGE LANDMARKS ====================
const PMD_ITEM_DEFS = {
  oran_berry: { file: 'assets/items/oran_berry.png', label: 'ORAN BERRY', color: '#38bdf8' },
  blast_seed: { file: 'assets/items/blast_seed.png', label: 'BLAST SEED', color: '#f97316' },
  warp_seed:  { file: 'assets/items/warp_seed.png',  label: 'WARP ORB',   color: '#c084fc' },
  mega_shard: { file: 'assets/items/mega_shard.png', label: 'MEGA SHARD', color: '#facc15' },
  honey:      { file: 'assets/items/honey.png',      label: 'GOLDEN HONEY', color: '#fbbf24' },
  power_seed: { file: 'assets/items/blast_seed.png', label: 'POWER SEED', color: '#ef4444' }
};

const pmdItems = {};

function initPmdItems() {
  for (const [k, def] of Object.entries(PMD_ITEM_DEFS)) {
    const img = new Image();
    img.src = def.file;
    pmdItems[k] = { ...def, img };
  }
}

function spawnArenaPickup(forcedKind = null, fx = null, fy = null) {
  if (!state.pickups) state.pickups = [];
  if (state.pickups.length >= 4 && !forcedKind) return;

  const p = activePlayer(), e = activeEnemy();
  const bothLow = !!(p && e && p.hp > 0 && e.hp > 0 && (p.hp / p.maxHp) <= 0.45 && (e.hp / e.maxHp) <= 0.45);
  let pool;
  if (bothLow || state.clutchOverdrive) {
    // Low-HP Showdown: heavily weighted toward offensive damage buffs!
    pool = ['power_seed', 'power_seed', 'blast_seed', 'blast_seed', 'mega_shard'];
  } else if ((state.matchElapsed || 0) < 45) {
    // Early Match: heavily weighted toward Oran Berries & Honey for sustain-rich openings!
    pool = ['oran_berry', 'oran_berry', 'oran_berry', 'oran_berry', 'honey', 'blast_seed', 'mega_shard'];
  } else {
    pool = ['oran_berry', 'oran_berry', 'blast_seed', 'power_seed', 'warp_seed', 'mega_shard'];
  }
  const kind = forcedKind || pool[Math.floor(Math.random() * pool.length)];

  let x = fx, y = fy;
  if (x === null || y === null) {
    const p = activePlayer(), e = activeEnemy();
    const midX = (p && e) ? (p.x + e.x) * 0.5 : state.worldW * 0.5;
    const midY = (p && e) ? (p.y + e.y) * 0.5 : state.worldH * 0.5;
    for (let attempt = 0; attempt < 25; attempt++) {
      const cx = Math.max(120, Math.min(state.worldW - 120, midX + (Math.random() - 0.5) * 680));
      const cy = Math.max(110, Math.min(state.worldH - 110, midY + (Math.random() - 0.5) * 480));
      const ti = getTileAt(cx, cy);
      if (ti && ti.tile.kind !== 'magma') {
        x = cx; y = cy; break;
      }
    }
    if (x === null) { x = state.worldW * 0.5; y = state.worldH * 0.5; }
  }

  state.pickups.push({ kind, x, y, life: 22.0, bobPhase: Math.random() * Math.PI * 2 });
  const def = PMD_ITEM_DEFS[kind];
  addPopup(x, y - 30, `✨ ${def.label}!`, def.color, 0.8);
}

function collectPickup(f, item, isPlayer) {
  const rival = isPlayer ? activeEnemy() : activePlayer();
  const isGold = isPlayer ? (state.trainerId === 'gold') : (state.activeRivalTrainerId === 'gold');
  if (item.kind === 'oran_berry') {
    const heal = Math.round(f.maxHp * (isGold ? 0.28 : 0.22));
    f.hp = Math.min(f.maxHp, f.hp + heal);
    for (const k of Object.keys(f.statuses)) f.statuses[k] = 0;
    addPopup(f.x, f.y - 54, `🫐 +${heal} HP!`, '#38bdf8', 0.95);
    spawnParticles(f.x, f.y - 14, '#38bdf8', 16, 170);
    sound.tone(660, 0.1, 'triangle', 0.08);
  } else if (item.kind === 'honey') {
    const heal = Math.round(f.maxHp * (isGold ? 0.19 : 0.15));
    f.hp = Math.min(f.maxHp, f.hp + heal);
    addPopup(f.x, f.y - 54, `🍯 +${heal} HP!`, '#fbbf24', 0.92);
    spawnParticles(f.x, f.y - 14, '#fbbf24', 14, 160);
    sound.tone(620, 0.1, 'triangle', 0.08);
  } else if (item.kind === 'power_seed') {
    f.powerBuffTimer = 8.0;
    addPopup(f.x, f.y - 54, '⚔️ +30% ATK (8s)!', '#ef4444', 1.0);
    spawnParticles(f.x, f.y - 14, '#ef4444', 18, 200);
    sound.tone(600, 0.1, 'sawtooth', 0.08);
  } else if (item.kind === 'blast_seed') {
    f.blastSeedBuff = true;
    addPopup(f.x, f.y - 54, '🔥 BLAST SEED READY!', '#f97316', 0.95);
    spawnParticles(f.x, f.y - 14, '#f97316', 16, 180);
    sound.tone(520, 0.09, 'sawtooth', 0.07);
  } else if (item.kind === 'warp_seed') {
    if (rival && rival.hp > 0) {
      // Teleport rival into a Low Ground Basin or random far spot!
      let tx = Math.max(120, Math.min(state.worldW - 120, rival.x + (Math.random() < 0.5 ? -360 : 360)));
      let ty = Math.max(110, Math.min(state.worldH - 110, rival.y + (Math.random() - 0.5) * 320));
      for (let r = 4; r < GRID_ROWS - 4; r += 3) {
        for (let c = 4; c < GRID_COLS - 4; c += 3) {
          if (state.grid[r][c].elev < 0 && state.grid[r][c].kind !== 'magma') {
            tx = (c + 0.5) * TILE_SIZE; ty = (r + 0.5) * TILE_SIZE;
            if (Math.random() < 0.25) break;
          }
        }
      }
      spawnParticles(rival.x, rival.y - 14, '#c084fc', 18, 200);
      rival.x = tx; rival.y = ty;
      resolveFighterRockCollision(rival);
      spawnParticles(rival.x, rival.y - 14, '#c084fc', 18, 200);
      addPopup(rival.x, rival.y - 56, '⚡ WARPED!', '#c084fc', 1.0);
      sound.dash();
    }
  } else if (item.kind === 'mega_shard') {
    if (!f.isMega) f.megaCharge = Math.min(100, f.megaCharge + 35);
    else f.megaTimer = Math.min(f.megaDuration, f.megaTimer + 4);
    addPopup(f.x, f.y - 54, '🧬 +35% MEGA!', '#facc15', 0.95);
    spawnParticles(f.x, f.y - 14, '#facc15', 18, 200);
    sound.tone(780, 0.12, 'triangle', 0.09);
  }
  syncHUD();
}

function triggerFallingIcicles(cx, cy, ownerIsPlayer) {
  if (state.arenaKey !== 'glacial_cavern') return;
  if (!state.icicles) state.icicles = [];
  if (state.icicles.length >= 6) return;
  for (let i = 0; i < 2; i++) {
    const ix = Math.max(90, Math.min(state.worldW - 90, cx + (Math.random() - 0.5) * 240));
    const iy = Math.max(90, Math.min(state.worldH - 90, cy + (Math.random() - 0.5) * 180));
    state.icicles.push({ x: ix, y: iy, r: 44, delay: 0.85 + i * 0.22, maxDelay: 0.85 + i * 0.22, ownerIsPlayer });
  }
  addPopup(cx, cy - 50, '❄️ FALLING ICICLES!', '#67e8f9', 0.86);
}

function triggerCliffRockslide(cx, cy, ownerIsPlayer) {
  if (state.arenaKey !== 'obsidian_gorge') return;
  if (getElevAt(cx, cy) <= 0) return;
  if (!state.rockslides) state.rockslides = [];
  if (state.rockslides.length >= 8) return;
  const target = ownerIsPlayer ? activeEnemy() : activePlayer();
  const baseAng = target ? Math.atan2(target.y - cy, target.x - cx) : Math.random() * Math.PI * 2;
  for (let i = -1; i <= 1; i++) {
    const a = baseAng + i * 0.28;
    state.rockslides.push({
      ownerIsPlayer, x: cx, y: cy,
      vx: Math.cos(a) * 320, vy: Math.sin(a) * 320,
      r: 16, life: 1.25
    });
  }
  recordReaction(cx, cy - 16, '🪨 ROCKSLIDE!', '#fb923c');
}

initPmdItems();
