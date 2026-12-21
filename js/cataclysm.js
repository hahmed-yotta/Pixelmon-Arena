// ==================== ARENA-WIDE CATACLYSM MOVES (ALL 10 TYPES) ====================
const CATACLYSM_DEFS = {
  tidal_surf: {
    type: 'WATER', name: 'TIDAL SURF', color: '#0ea5e9',
    warning: '🌊 TIDAL SURF INCOMING — GET TO HIGH GROUND!',
    banner: '🌊 TIDAL SURF FLOOD!',
    telegraphDur: 1.6, activeDur: 2.2
  },
  electric_overcharge: {
    type: 'ELECTRIC', name: 'ELECTRIC OVERCHARGE', color: '#facc15',
    warning: '⚡ ELECTRIC OVERCHARGE — STAY OFF WATER!',
    banner: '⚡ ELECTRIC TERRAIN OVERCHARGE!',
    telegraphDur: 1.6, fieldDur: 12.0
  },
  solar_inferno: {
    type: 'FIRE', name: 'SOLAR INFERNO', color: '#f97316',
    warning: '🔥 SOLAR INFERNO — SEEK WATER OR COVER!',
    banner: '🔥 SOLAR INFERNO!',
    telegraphDur: 1.6, activeDur: 1.2
  },
  frenzy_overgrowth: {
    type: 'GRASS', name: 'FRENZY OVERGROWTH', color: '#22c55e',
    warning: '🌿 FRENZY OVERGROWTH — VINES RISING!',
    banner: '🌿 FRENZY OVERGROWTH!',
    telegraphDur: 1.6, fieldDur: 10.0
  },
  absolute_zero: {
    type: 'ICE', name: 'ABSOLUTE ZERO', color: '#67e8f9',
    warning: '❄️ ABSOLUTE ZERO — KEEP MOVING!',
    banner: '❄️ SHEER COLD!',
    telegraphDur: 1.6, activeDur: 1.2
  },
  draco_cataclysm: {
    type: 'DRAGON', name: 'DRACO CATACLYSM', color: '#6366f1',
    warning: '🐉 DRACO CATACLYSM — TAKE COVER!',
    banner: '🐉 DRACO CATACLYSM!',
    telegraphDur: 1.6, activeDur: 1.2
  },
  gravity_inversion: {
    type: 'PSYCHIC', name: 'GRAVITY INVERSION', color: '#e879f9',
    warning: '🔮 GRAVITY INVERSION — NO FLIGHT!',
    banner: '🔮 GRAVITY INVERSION!',
    telegraphDur: 1.6, fieldDur: 10.0
  },
  phantom_eclipse: {
    type: 'GHOST', name: 'PHANTOM ECLIPSE', color: '#a855f7',
    warning: '👻 PHANTOM ECLIPSE — DARKNESS FALLS!',
    banner: '👻 PHANTOM ECLIPSE!',
    telegraphDur: 1.6, fieldDur: 10.0
  },
  tectonic_shatter: {
    type: 'FIGHTING', name: 'TECTONIC SHATTER', color: '#ef4444',
    warning: '🥊 TECTONIC SHATTER — FLY OR DASH!',
    banner: '🥊 TECTONIC SHATTER!',
    telegraphDur: 1.6, activeDur: 1.2
  },
  nightfall_ambush: {
    type: 'DARK', name: 'NIGHTFALL AMBUSH', color: '#94a3b8',
    warning: '🌑 NIGHTFALL AMBUSH — WATCH YOUR BACK!',
    banner: '🌑 NIGHTFALL AMBUSH!',
    telegraphDur: 1.6, fieldDur: 9.0
  }
};

function getAvailableCataclysm(actor) {
  if (!actor || !actor.ult) return null;
  const t = actor.ult.type || actor.type;
  const wk = state.weather ? state.weather.kind : 'clear';
  const el = getElevAt(actor.x, actor.y);
  if (t === 'WATER' && (wk === 'rain' || wk === 'storm')) return 'tidal_surf';
  if (t === 'ELECTRIC' && (wk === 'storm' || wk === 'rain' || state.clouds.some(c => c.kind === 'thunderhead'))) return 'electric_overcharge';
  if (t === 'FIRE' && (wk === 'sun' || state.arenaKey === 'obsidian_gorge' || state.arenaKey === 'sunscorched_dunes')) return 'solar_inferno';
  if (t === 'GRASS' && (wk === 'sun' || wk === 'rain')) return 'frenzy_overgrowth';
  if (t === 'ICE' && (wk === 'hail' || state.arenaKey === 'glacial_cavern')) return 'absolute_zero';
  if (t === 'DRAGON' && (wk === 'mist' || wk === 'storm' || wk === 'sandstorm' || el > 0)) return 'draco_cataclysm';
  if (t === 'PSYCHIC' && (wk === 'mist' || actor.isMega)) return 'gravity_inversion';
  if (t === 'GHOST' && (wk === 'mist' || state.clouds.some(c => c.kind === 'haunted'))) return 'phantom_eclipse';
  if ((t === 'FIGHTING' || t === 'ROCK' || t === 'STEEL') && (el > 0 || wk === 'sandstorm' || state.rocks.length > 0)) return 'tectonic_shatter';
  if (t === 'DARK' && (wk === 'storm' || wk === 'mist' || el < 0)) return 'nightfall_ambush';
  return null;
}

function startArenaCataclysm(kind, actor, isPlayer) {
  const def = CATACLYSM_DEFS[kind];
  if (!def) return false;
  actor.ultCharge = 0;
  actor.stealthBreakTimer = 2.5;
  setFighterAnim(actor, 'Charge', 0.6);
  state.cataclysm = {
    kind, def, ownerIsPlayer: isPlayer, actor,
    phase: 'telegraph',
    timer: def.telegraphDur,
    maxTimer: def.telegraphDur,
    waveX: 0, hitRival: false
  };
  if (isPlayer && state.stats) state.stats.cataclysmsUsed += 1;
  state.shake = 12;
  sound.ult();
  showBanner(def.warning, 1550);
  syncHUD();
  return true;
}

function executeCataclysmEffect(cat) {
  const { kind, def, ownerIsPlayer, actor } = cat;
  const rival = ownerIsPlayer ? activeEnemy() : activePlayer();
  state.flashAlpha = 0.72;
  state.flashColor = def.color;
  state.shake = 20;
  sound.ult();
  showBanner(def.banner, 1150);

  if (kind === 'tidal_surf') {
    // Flood all low & normal ground tiles across the arena & extinguish fires into Steam!
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        const t = state.grid[r][c];
        if ((t.elev || 0) <= 0 && t.kind !== 'magma') {
          if (t.kind === 'burning') {
            t.kind = 'puddle'; t.timer = 14;
            if ((r + c) % 5 === 0) spawnCloud((c + 0.5) * TILE_SIZE, (r + 0.5) * TILE_SIZE, 'steam', ownerIsPlayer);
          } else if (t.kind !== 'puddle' && Math.random() < 0.72) {
            t.kind = 'puddle'; t.timer = 14;
          }
        }
      }
    }
    state.trees.forEach(tr => { if (tr.burning > 0) tr.burning = 0; });
    cat.phase = 'active';
    cat.timer = def.activeDur;
    cat.maxTimer = def.activeDur;
    cat.waveX = 0;
    return;
  }

  if (kind === 'solar_inferno') {
    state.trees.forEach(tr => {
      if (!tr.fallen) { tr.burning = 9.0; tr.burnSpreadCd = 1.0; }
    });
    (state.vents || []).forEach(v => { if (v.cd <= 0) detonateMagmaVent(v, ownerIsPlayer); });
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        const t = state.grid[r][c];
        if (t.kind === 'tall_grass' && Math.random() < 0.65) { t.kind = 'burning'; t.timer = 5.0; t.spreadCd = 1.3; }
        else if (t.kind === 'puddle' && Math.random() < 0.5) { t.kind = state.arenaKey === 'verdant_plains' ? 'grass' : 'stone'; }
      }
    }
    if (rival && rival.hp > 0) {
      const rTi = getTileAt(rival.x, rival.y);
      const sheltered = rTi && rTi.tile.kind === 'puddle';
      if (!sheltered) {
        const dmg = (rival.type === 'GRASS' || rival.type === 'ICE') ? 46 : 30;
        applyStatus(rival, 'burn', 5.0);
        applyDamage(actor, rival, dmg, 'FIRE', ownerIsPlayer, true, false, false);
      } else {
        addPopup(rival.x, rival.y - 54, '💧 SHELTERED!', '#38bdf8', 0.9);
      }
    }
    state.cataclysm = null;
    return;
  }

  if (kind === 'absolute_zero') {
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        const t = state.grid[r][c];
        if (t.kind === 'puddle' || t.kind === 'electrified') { t.kind = 'ice'; t.timer = 16; }
      }
    }
    if (rival && rival.hp > 0) {
      for (let i = 0; i < 4; i++) {
        state.icicles.push({
          x: Math.max(80, Math.min(state.worldW - 80, rival.x + (Math.random() - 0.5) * 240)),
          y: Math.max(80, Math.min(state.worldH - 80, rival.y + (Math.random() - 0.5) * 180)),
          r: 48, delay: 0.45 + i * 0.18, maxDelay: 0.45 + i * 0.18, ownerIsPlayer
        });
      }
      applyStatus(rival, 'frost', 5.5);
      const bonus = (rival.type === 'DRAGON' || rival.type === 'GRASS') ? 44 : 30;
      applyDamage(actor, rival, bonus, 'ICE', ownerIsPlayer, true, false, false);
    }
    state.cataclysm = null;
    return;
  }

  if (kind === 'draco_cataclysm') {
    if (rival && rival.hp > 0) {
      for (let i = 0; i < 7; i++) {
        state.meteors.push({
          ownerIsPlayer,
          x: Math.max(80, Math.min(state.worldW - 80, rival.x + (Math.random() - 0.5) * 320)),
          y: Math.max(80, Math.min(state.worldH - 80, rival.y + (Math.random() - 0.5) * 240)),
          delay: 0.3 + i * 0.15, maxDelay: 0.3 + i * 0.15,
          radius: 58, damage: 24, type: 'DRAGON', color: '#6366f1'
        });
      }
      spawnVortex(actor.x + 80, actor.y, 'firestorm', ownerIsPlayer, 110, 60);
      spawnVortex(actor.x - 80, actor.y, 'blizzard', ownerIsPlayer, -110, -60);
      triggerCliffRockslide(rival.x, rival.y, ownerIsPlayer);
    }
    state.cataclysm = null;
    return;
  }

  if (kind === 'tectonic_shatter') {
    if (typeof carveCrater === 'function') carveCrater(actor.x, actor.y, 4.2, 'rubble');
    triggerFallingIcicles(actor.x, actor.y, ownerIsPlayer);
    triggerCliffRockslide(actor.x, actor.y, ownerIsPlayer);
    // 3 Massive Expanding Seismic Shockwave Rings across the 4096x2432 arena!
    [260, 440, 640].forEach((rad, i) => {
      state.slashes.push({
        x: actor.x, y: actor.y, angle: 0,
        radius: rad, color: i === 0 ? '#fde047' : '#ef4444', vfx: 'earthquake',
        life: 0.42 + i * 0.12, maxLife: 0.42 + i * 0.12, isRing: true
      });
    });
    spawnParticles(actor.x, actor.y - 10, '#f59e0b', 42, 380);
    state.shake = Math.max(state.shake, 22);
    state.rocks.slice().forEach(rk => {
      if (Math.hypot(rk.x - actor.x, rk.y - actor.y) <= 680) damageRock(rk, 85, 'FIGHTING', actor, ownerIsPlayer);
    });
    if (rival && rival.hp > 0 && !rival.isFlying && !rival.dashFlying) {
      rival.paraStun = Math.max(rival.paraStun, 0.65);
      applyDamage(actor, rival, 42, 'FIGHTING', ownerIsPlayer, true, false, false, true);
    } else if (rival && (rival.isFlying || rival.dashFlying)) {
      addPopup(rival.x, rival.y - 54, '🪽 DODGED QUAKE!', '#38bdf8', 0.9);
    }
    state.cataclysm = null;
    return;
  }

  // Persistent Field Cataclysms (Electric Overcharge, Frenzy Overgrowth, Gravity Inversion, Phantom Eclipse, Nightfall Ambush)
  state.fieldEffect = { kind, def, ownerIsPlayer, timer: def.fieldDur || 10.0, maxTimer: def.fieldDur || 10.0, tick: 0.6 };

  if (kind === 'electric_overcharge') {
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        if (state.grid[r][c].kind === 'puddle') { state.grid[r][c].kind = 'electrified'; state.grid[r][c].timer = 12; }
      }
    }
    state.rocks.forEach(rk => { if (rk.kind === 'obsidian') rk.magnetized = 12.0; });
  } else if (kind === 'frenzy_overgrowth') {
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        const t = state.grid[r][c];
        if ((t.elev || 0) <= 0 && (t.kind === 'scorched' || t.kind === 'rubble' || t.kind === 'puddle')) {
          t.kind = 'tall_grass'; t.timer = 0;
        }
      }
    }
    if (rival && rival.hp > 0 && !rival.isFlying && getElevAt(rival.x, rival.y) <= 0) {
      applyStatus(rival, 'root', 2.0);
      applyDamage(actor, rival, 28, 'GRASS', ownerIsPlayer, true, false, false);
    }
  } else if (kind === 'phantom_eclipse') {
    if (rival && rival.hp > 0 && rival.type !== 'GHOST') {
      rival.ultCharge = Math.max(0, rival.ultCharge - 25);
      addPopup(rival.x, rival.y - 56, '-25% ULT!', '#c084fc', 0.95);
    }
    spawnCloud(actor.x, actor.y, 'haunted', ownerIsPlayer);
  } else if (kind === 'nightfall_ambush') {
    actor.nightfallCrits = 3;
  }

  state.cataclysm = null;
}

function updateCataclysmAndField(dt) {
  const p = activePlayer(), e = activeEnemy();

  // Active Cataclysm Telegraph or Tidal Surf Wave Front
  if (state.cataclysm) {
    const cat = state.cataclysm;
    cat.timer -= dt;
    if (cat.phase === 'telegraph') {
      state.shake = Math.max(state.shake, 4);
      if (cat.timer <= 0) executeCataclysmEffect(cat);
    } else if (cat.phase === 'active' && cat.kind === 'tidal_surf') {
      const progress = 1 - Math.max(0, cat.timer / cat.maxTimer);
      cat.waveX = progress * state.worldW;
      const rival = cat.ownerIsPlayer ? e : p;
      if (!cat.hitRival && rival && rival.hp > 0 && Math.abs(rival.x - cat.waveX) < 90) {
        cat.hitRival = true;
        const onHighGround = getElevAt(rival.x, rival.y) > 0;
        if (onHighGround || rival.isFlying || rival.dashFlying) {
          addPopup(rival.x, rival.y - 58, '⛰️ SURF DODGED!', '#67e8f9', 0.95);
        } else {
          const isFireLow = rival.type === 'FIRE';
          const dmg = isFireLow ? 52 : 34;
          rival.kbVx = 420;
          applyStatus(rival, 'soaked', 5.0);
          applyDamage(cat.actor, rival, dmg, 'WATER', cat.ownerIsPlayer, true, false, false);
          if (isFireLow) addPopup(rival.x, rival.y - 84, '🌊 FLOOD CRUSH!', '#38bdf8', 1.1);
        }
      }
      if (cat.timer <= 0) state.cataclysm = null;
    }
  }

  // Persistent Field Effects (Electric Overcharge, Gravity Inversion, Phantom Eclipse, Frenzy Overgrowth, Nightfall)
  if (state.fieldEffect) {
    const fe = state.fieldEffect;
    fe.timer -= dt;
    fe.tick -= dt;
    if (fe.tick <= 0) {
      fe.tick = 1.25;
      if (fe.kind === 'electric_overcharge') {
        [p, e].forEach(f => {
          if (f && f.hp > 0 && f.type !== 'ELECTRIC' && !f.isFlying && Math.random() < 0.45) {
            f.paraStun = Math.max(f.paraStun, 0.28);
            addPopup(f.x, f.y - 52, '⚡ OVERCHARGE STUN!', '#facc15', 0.8);
          }
        });
      } else if (fe.kind === 'frenzy_overgrowth') {
        [p, e].forEach(f => {
          if (f && f.hp > 0 && f.type === 'GRASS') f.hp = Math.min(f.maxHp, f.hp + 5);
        });
      }
    }
    if (fe.timer <= 0) state.fieldEffect = null;
  }
}
