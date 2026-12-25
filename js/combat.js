// ==================== COMBAT, KNOCKBACK & 9 FIGHTING STYLES ====================
function addAttackShake(mag, ang = null) {
  if (state.settings && state.settings.screenShake === false) return;
  state.shake = Math.max(state.shake || 0, mag);
  if (ang !== null && ang !== undefined) {
    state.shakeX = (state.shakeX || 0) - Math.cos(ang) * mag * 0.55;
    state.shakeY = (state.shakeY || 0) - Math.sin(ang) * mag * 0.55;
  }
}

function getAimAngle(actor, target, isPlayer) {
  if (!isPlayer && actor.aiAimAngle !== null && actor.aiAimAngle !== undefined) {
    return actor.aiAimAngle;
  }
  const ahb = (typeof getFighterHitbox === 'function') ? getFighterHitbox(actor) : { x: actor.x, y: actor.y - 16 };
  const hasTarget = !!(target && target.hp > 0);
  const thb = hasTarget ? ((typeof getFighterHitbox === 'function') ? getFighterHitbox(target) : { x: target.x, y: target.y - 16 }) : null;
  const targetAng = thb ? Math.atan2(thb.y - ahb.y, thb.x - ahb.x) : (actor.faceAngle || 0);

  if (isPlayer) {
    if (state.mouse && state.mouse.active && (performance.now() - state.mouse.lastMoveMs) < 4500) {
      const rawAng = Math.atan2(state.mouse.worldY - ahb.y, state.mouse.worldX - ahb.x);
      if (thb) {
        // Magnetic Soft-Lock Cone (±18°): gently snaps cursor aim onto enemy hitbox center!
        let diff = targetAng - rawAng;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= 0.314) {
          const pull = 0.65 + 0.30 * (1 - Math.abs(diff) / 0.314);
          return rawAng + diff * pull;
        }
      }
      return rawAng;
    }
    // Keyboard-only mode: always target the active enemy so you can kite/strafe without shooting backwards!
    if (hasTarget) return targetAng;
    let ix = 0, iy = 0;
    if (state.keys['KeyW'] || state.keys['ArrowUp'] || state.touchDirs.up) iy -= 1;
    if (state.keys['KeyS'] || state.keys['ArrowDown'] || state.touchDirs.down) iy += 1;
    if (state.keys['KeyA'] || state.keys['ArrowLeft'] || state.touchDirs.left) ix -= 1;
    if (state.keys['KeyD'] || state.keys['ArrowRight'] || state.touchDirs.right) ix += 1;
    if (ix !== 0 || iy !== 0) return Math.atan2(iy, ix);
  }
  return targetAng;
}

function moveFighterWithElevation(f, nextX, nextY) {
  const curTi = getTileAt(f.x, f.y);
  const curElev = curTi ? (curTi.tile.elev || 0) : 0;
  const isGhost = f.type === 'GHOST';
  const canFly = !!f.isFlying || f.dashFlying;
  const canClimbAny = !isGhost && (canFly || f.dashTimer > 0 || (curTi && curTi.tile.ramp));

  const canEnter = (tx, ty) => {
    const ti = getTileAt(tx, ty);
    if (!ti) return false;
    const nextElev = ti.tile.elev || 0;
    // Ghost-types cannot climb onto High Ground (+1) plateaus!
    if (isGhost && nextElev > 0) return false;
    if (nextElev <= curElev) return true;
    return canClimbAny || !!ti.tile.ramp;
  };

  if (canEnter(nextX, nextY)) {
    f.x = nextX;
    f.y = nextY;
  } else if (canEnter(nextX, f.y)) {
    f.x = nextX;
  } else if (canEnter(f.x, nextY)) {
    f.y = nextY;
  }
}

function resolveFighterRockCollision(f, isKnockback = false, kbAttacker = null, isPlayerAttack = false) {
  let splatted = false;
  let splatRock = null;
  let splatTree = null;
  const isGhost = f.type === 'GHOST';
  const canFlyOver = !!f.isFlying || f.dashFlying;
  const canDashOver = !isGhost && f.dashTimer > 0;

  if (f.x < 40 || f.x > state.worldW - 40 || f.y < 48 || f.y > state.worldH - 36) {
    f.x = Math.max(40, Math.min(state.worldW - 40, f.x));
    f.y = Math.max(48, Math.min(state.worldH - 36, f.y));
    if (isKnockback) splatted = true;
  }

  // Keep Ghost-types off High Ground plateaus even after teleports/knockback
  if (isGhost && getElevAt(f.x, f.y) > 0) {
    for (let rad = 32; rad <= 128; rad += 32) {
      let found = false;
      for (let a = 0; a < 8; a++) {
        const tx = Math.max(44, Math.min(state.worldW - 44, f.x + Math.cos(a * Math.PI / 4) * rad));
        const ty = Math.max(52, Math.min(state.worldH - 40, f.y + Math.sin(a * Math.PI / 4) * rad));
        if (getElevAt(tx, ty) <= 0) { f.x = tx; f.y = ty; found = true; break; }
      }
      if (found) break;
    }
  }

  // Flying Pokemon fly freely over rocks & trees; Grounded Pokemon can dash over them!
  if (canFlyOver || (canDashOver && !f.dashRam)) {
    return;
  }

  let insideObstacle = false;
  for (const rk of state.rocks.slice()) {
    const dx = f.x - rk.x;
    const dy = f.y - rk.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    const minDist = rk.r + 16;
    if (dist < minDist) {
      if (f.dashRam && f.id === 'garchomp') {
        damageRock(rk, 38, 'DRAGON', f, f === activePlayer());
        state.shake = Math.max(state.shake, 9);
      } else if (isGhost && !isKnockback && (f.phasedInTerrain || (f.phaseHideCd || 0) <= 0)) {
        // Ghost-type phases INSIDE the boulder for up to 2s of immunity!
        insideObstacle = true;
      } else {
        f.x = rk.x + (dx / dist) * minDist;
        f.y = rk.y + (dy / dist) * minDist;
        if (isKnockback) { splatted = true; splatRock = rk; }
      }
    }
  }

  for (const tr of state.trees.slice()) {
    if (tr.fallen && (tr.logTimer <= 0 || f.dashFlying || f.isFlying)) continue;
    const dx = f.x - tr.x;
    const dy = f.y - tr.y;
    const dist = Math.hypot(dx, dy) || 0.01;
    const minDist = (tr.fallen ? 11 : tr.trunkR) + 15;
    if (dist < minDist) {
      if (f.dashRam && f.id === 'garchomp' && !tr.fallen) {
        damageTree(tr, 40, 'DRAGON', f, f === activePlayer());
        state.shake = Math.max(state.shake, 9);
      } else if (isGhost && !isKnockback && (f.phasedInTerrain || (f.phaseHideCd || 0) <= 0)) {
        insideObstacle = true;
      } else {
        f.x = tr.x + (dx / dist) * minDist;
        f.y = tr.y + (dy / dist) * minDist;
        if (isKnockback) { splatted = true; splatTree = tr; }
      }
    }
  }

  if (isGhost) {
    if (insideObstacle && !f.phasedInTerrain) {
      f.phasedInTerrain = true;
      f.phaseHideTimer = state.arenaKey === 'haunted_manor' ? 3.2 : 2.0;
      addPopup(f.x, f.y - 54, state.arenaKey === 'haunted_manor' ? '👻 MANOR PHASE (3.2s)!' : '👻 PHASE HIDE!', '#c084fc', 0.86);
      spawnParticles(f.x, f.y - 12, '#a855f7', 12, 140);
    } else if (!insideObstacle && f.phasedInTerrain) {
      f.phasedInTerrain = false;
      f.phaseHideCd = state.arenaKey === 'haunted_manor' ? 1.65 : 2.2;
    }
  }

  // Wall Splat bonus when slammed into a rock, tree, or edge at high knockback velocity!
  if (splatted && Math.hypot(f.kbVx || 0, f.kbVy || 0) > 165 && f.hp > 0) {
    f.kbVx = 0;
    f.kbVy = 0;
    f.hp = Math.max(0, f.hp - 10);
    addStunGauge(f, 18); // wall splats build the stun gauge
    f.hitFlash = 0.2;
    state.shake = Math.max(state.shake, 12);
    sound.hit(true);
    spawnHitSpark(f.x, f.y - 16, 'explosion', 1.1, 0.32);
    spawnParticles(f.x, f.y - 14, '#facc15', 16, 210);
    addPopup(f.x, f.y - 68, '💥 WALL SPLAT! -10', '#fde047', 1.0);
    if (splatRock) damageRock(splatRock, 24, 'FIGHTING', kbAttacker, isPlayerAttack);
    if (splatTree && !splatTree.fallen) damageTree(splatTree, 24, 'FIGHTING', kbAttacker, isPlayerAttack);
    if (isPlayerAttack && state.stats) state.stats.wallSplats += 1;
    triggerFallingIcicles(f.x, f.y, isPlayerAttack);
    if (f.hp <= 0) handleKO(f === activeEnemy());
    syncHUD();
  }
}

function spawnParticles(x, y, color, count = 12, speed = 170, shape = 'square') {
  const scaledCount = Math.max(2, Math.round(count * 0.5));
  const room = Math.max(0, 80 - state.particles.length);
  const n = Math.min(scaledCount, room);
  for (let i = 0; i < n; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      size: 2.5 + Math.floor(Math.random() * 3.5), color, shape,
      rot: Math.random() * Math.PI * 2, life: 0.20 + Math.random() * 0.24, maxLife: 0.44
    });
  }
}

function addPopup(x, y, text, color = '#ffffff', scale = 1) {
  if (state.popups.length >= 5) state.popups.shift();
  state.popups.push({
    x, y, text, color, scale: Math.min(1.05, scale * 0.86), life: 0.72,
    vx: (Math.random() - 0.5) * 42,
    vy: -76,
    gravity: 165
  });
}

function triggerPerfectDodge(defender) {
  if (defender.perfectDodgedThisDash) return;
  defender.perfectDodgedThisDash = true;
  defender.ultCharge = Math.min(100, defender.ultCharge + 15);
  if (!defender.isMega) defender.megaCharge = Math.min(100, defender.megaCharge + 12);
  defender.cd1 = 0;
  // Shadow Step: Refund 50% Dash CD & empower next cast (+25% Counter-Cast)!
  if (defender.cdDash > 0) defender.cdDash *= 0.50;
  defender.counterCastTimer = 2.2;
  if (defender === activePlayer() && typeof triggerPlayerTrainerCallout === 'function') {
    const dodgeLines = ['Nice dodge! Counter now!', 'Clean read! Strike back!', 'Shadow Step! Punish them!'];
    triggerPlayerTrainerCallout(dodgeLines[Math.floor(Math.random() * dodgeLines.length)], '#38bdf8', 1500);
  }
  state.hitstop = 0.05;
  state.slowMoTimer = Math.max(state.slowMoTimer || 0, 0.16);
  state.camZoomPulse = Math.max(state.camZoomPulse || 0, 0.06);
  addAttackShake(4.2);
  state.slashes.push({
    x: defender.x, y: defender.y - 12, angle: 0,
    radius: 56, color: '#fde047', vfx: 'perfect_dodge', life: 0.28, maxLife: 0.28, isRing: true
  });
  spawnParticles(defender.x, defender.y - 14, '#fde047', 16, 200);
  sound.tone(880, 0.08, 'triangle', 0.08);
  spawnHitSpark(defender.x, defender.y - 14, 'spark', 1.05, 0.26);
  addPopup(defender.x, defender.y - 62, '⚡ PERFECT DODGE!', '#fde047', 0.92);
  syncHUD();
}

function awakenRegigigas(f) {
  if (!f || !f.slowStart) return;
  f.slowStart = false;
  f.slowStartAwakened = true;
  f.perfectBlockStreak = 5;
  state.flashAlpha = 0.72;
  state.flashColor = '#fde047';
  state.shake = 18;
  state.hitstop = 0.12;
  sound.ult();
  spawnHitSpark(f.x, f.y - 16, 'explosion', 1.8, 0.42);
  spawnParticles(f.x, f.y - 16, '#fde047', 34, 300);
  state.slashes.push({ x: f.x, y: f.y - 14, angle: 0, radius: 175, color: '#fde047', vfx: 'mega_burst', life: 0.5, maxLife: 0.5, isRing: true });
  showBanner('⚡ REGIGIGAS — SLOW START ENDED!', 1300);
  addPopup(f.x, f.y - 76, '⚡ COLOSSUS AWAKENED!', '#fde047', 1.15);
  syncHUD();
}

// ==================== SPRITE-ALIGNED HITBOX & HURTBOX HELPERS ====================
function getSpriteFootFrac(f, animState) {
  if (!f) return 0.38;
  // Blastoise (dex 9, base & Mega) has ~30-38% transparent bottom margin in 40px PMD frames;
  // anchor by actual opaque feet so he stays firmly planted on his ground shadow!
  if (f.dex === 9 || f.id === 'blastoise') {
    const st = animState || f.animState || 'Idle';
    if (st === 'Walk') return 0.19;
    if (st === 'Attack') return 0.24;
    if (st === 'Hurt') return 0.11;
    return 0.16; // Idle / Charge
  }
  return 0.38;
}

function getFighterHitbox(f) {
  if (!f) return { x: 0, y: 0, r: 22, footY: 0, visH: 60 };
  const loreSc = (typeof getLoreScale === 'function') ? getLoreScale(f.dex, !!f.isMega, !!f.isDynamax) : (f.isMega ? 1.1 : 1.0);
  const elevLift = (typeof getElevAt === 'function') ? getElevAt(f.x, f.y) * 9 : 0;
  const airLift = (f.airTimer || 0) > 0 ? Math.sin(Math.PI * (1 - f.airTimer / Math.max(0.01, f.airMax || 0.6))) * 46 : 0;
  const flyLift = (f.dashFlying ? 14 : (f.isFlying ? 10 : 0)) + elevLift + airLift;
  // Match actual PMD sprite frame height when loaded so hurtbox sits dead-center on the visible body!
  let frameH = 40;
  if (typeof pmdCache !== 'undefined') {
    const mc = (typeof pmdMegaCache !== 'undefined') ? pmdMegaCache[f.dex] : null;
    const bc = pmdCache[f.dex];
    const animSet = (f.isMega && mc && mc.anims && (mc.anims.Idle || mc.anims.Walk)) ? mc.anims : (bc && bc.anims);
    const anim = animSet && (animSet.Idle || animSet.Walk);
    if (anim && anim.fh) frameH = anim.fh;
  }
  const visH = frameH * 2.66 * loreSc;
  const footY = f.y + 5 - flyLift;
  const footFrac = getSpriteFootFrac(f, f.animState);
  const cy = footY - visH * footFrac;
  const r = Math.max(20, Math.min(54, Math.round(visH * 0.28)));
  return { x: f.x, y: cy, r, footY, visH };
}

function getCastOrigin(actor, ang, kind = 'basic') {
  const hb = getFighterHitbox(actor);
  const dx = Math.cos(ang), dy = Math.sin(ang);
  let heightFrac = 0.50;
  let fwd = 22;
  if (actor.id === 'charizard' || actor.dex === 6) {
    heightFrac = (kind === 'ult' || kind === 'beam') ? 0.64 : 0.60;
    fwd = 26;
  } else if (actor.id === 'blastoise' || actor.dex === 9) {
    heightFrac = (kind === 'ult' || kind === 'beam' || kind === 'cone') ? 0.56 : 0.48;
    fwd = 22;
  } else if (actor.id === 'mewtwo' || actor.id === 'deoxys') {
    heightFrac = 0.54;
    fwd = 22;
  }
  return {
    x: hb.x + dx * fwd,
    y: hb.footY - hb.visH * heightFrac + dy * 10
  };
}

function isBlastoiseOnWater(f) {
  if (!f || (f.id !== 'blastoise' && f.dex !== 9)) return false;
  if (state.groundDecals) {
    for (let i = 0; i < state.groundDecals.length; i++) {
      const d = state.groundDecals[i];
      if (d.kind === 'water_pool' && Math.hypot(f.x - d.x, f.y - d.y) <= d.r + 16) return true;
    }
  }
  if (state.reflectingPools) {
    for (let i = 0; i < state.reflectingPools.length; i++) {
      const rp = state.reflectingPools[i];
      const rx = (f.x - rp.x) / Math.max(1, rp.rx + 12);
      const ry = (f.y - rp.y) / Math.max(1, rp.ry + 12);
      if (rx * rx + ry * ry <= 1) return true;
    }
  }
  return false;
}

function triggerHydroSpinCombo(actor, target, isPlayer) {
  if (!actor || (actor.hydroSpinCd || 0) > 0) return;
  actor.hydroSpinCd = 3.2;
  const ahb = getFighterHitbox(actor);
  // Flood surrounding arena with 5 organic water pools for Hydro Glide speed advantage!
  if (typeof spawnGroundDecal === 'function') {
    spawnGroundDecal(actor.x, actor.y, 'water_pool', 52, 11.5);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const wx = Math.max(54, Math.min(state.worldW - 54, actor.x + Math.cos(a) * 86));
      const wy = Math.max(54, Math.min(state.worldH - 54, actor.y + Math.sin(a) * 68));
      spawnGroundDecal(wx, wy, 'water_pool', 46, 11.5);
    }
  }
  state.slashes.push({
    x: ahb.x, y: ahb.y, angle: 0,
    radius: 138, color: '#38bdf8', vfx: 'wol_bubble_splash',
    life: 0.44, maxLife: 0.44, isRing: true
  });
  spawnParticles(ahb.x, ahb.y, '#38bdf8', 22, 260);
  spawnParticles(ahb.x, ahb.y, '#f0f9ff', 12, 220);
  sound.ult();
  addPopup(actor.x, actor.y - 76, '🌊 HYDRO SPIN! FLOODED!', '#38bdf8', 1.1);
  if (isPlayer && typeof triggerPlayerTrainerCallout === 'function') {
    triggerPlayerTrainerCallout('Hydro Spin! Flood the field for speed!', '#38bdf8', 1800);
  }
  // Pushback & splash damage if opponent is caught inside the vortex
  if (target && target.hp > 0) {
    const thb = getFighterHitbox(target);
    const dist = Math.hypot(thb.x - ahb.x, thb.y - ahb.y);
    if (dist <= 138 + thb.r) {
      const pushAng = Math.atan2(thb.y - ahb.y, thb.x - ahb.x);
      target.kbVx = Math.cos(pushAng) * 320;
      target.kbVy = Math.sin(pushAng) * 320;
      applyDamage(actor, target, 16, 'WATER', isPlayer, false, false, false);
    }
  }
}

function getMeleeSwingHitbox(f, sw) {
  const hb = getFighterHitbox(f);
  const offset = (sw.reach || 80) * 0.50;
  const hx = hb.x + Math.cos(sw.ang) * offset;
  const hy = hb.y + Math.sin(sw.ang) * offset * 0.85;
  const hr = Math.max(24, (sw.reach || 80) * 0.56);
  return { x: hx, y: hy, r: hr };
}

// ==================== HIT COMBO + STUN GAUGE SYSTEM ====================
const EXTENDED_COMBO_STYLES = ['rushdown', 'duelist', 'assassin', 'ninja', 'bruiser', 'frost'];

function getComboLength(f, isPlayer) {
  if (!isPlayer && state.difficulty === 'casual') return 3; // Easy AI sticks to 3-hit strings
  if (f && (EXTENDED_COMBO_STYLES.includes(f.style) || f.type === 'FIGHTING')) return 6;
  return 3;
}

function addStunGauge(f, amt) {
  if (!f || f.hp <= 0 || amt <= 0) return;
  if ((f.stunImmune || 0) > 0 || (f.stunTimer || 0) > 0) return;
  let mult = 1;
  if (f.type === 'GHOST') mult *= 1.25;
  if (f.style === 'juggernaut' || f.style === 'wrecker') mult *= 0.8;
  if (f.isMega) mult *= 0.85;
  if (f.id === 'regigigas' && f.slowStart) mult *= 0.7;
  f.stunGauge = Math.min(100, (f.stunGauge || 0) + amt * mult);
  f.stunIdle = 3.0;
  if (f.stunGauge >= 100 && !f.stunWarned) {
    f.stunWarned = true;
    addPopup(f.x, f.y - 90, '⚠️ DIZZY!', '#fde047', 0.85);
  }
}

function triggerStun(f) {
  f.stunGauge = 0;
  f.stunWarned = false;
  f.stunTimer = 2.0;
  f.stunImmune = 6.0; // 2s stun + 4s immunity
  f.paraStun = Math.max(f.paraStun || 0, 2.0);
  f.guarding = false;
  f.chargingHeavy = false;
  f.chargingSpecial = false;
  f.beamCast = null;
  f.activeSwing = null;
  f.dashTimer = 0;
  f.telegraphTimer = 0;
  f.telegraphKind = null;
  f.airTimer = 0;
  setFighterAnim(f, 'Hurt', 2.0, true);
  state.hitstop = Math.max(state.hitstop || 0, 0.08);
  state.shake = Math.max(state.shake, 10);
  sound.tone(300, 0.18, 'triangle', 0.1, 120);
  setTimeout(() => sound.tone(520, 0.14, 'square', 0.07, 260), 90);
  addPopup(f.x, f.y - 92, '💫 STUNNED!', '#fde047', 1.15);
  spawnParticles(f.x, f.y - 40, '#fde047', 14, 170);
}

function performPointBlankPulse(actor, target, isPlayer) {
  const m = actor.move2;
  const radius = 70;
  actor.cd2 = m.cd; // Blast puts Special on cooldown
  actor.comboStep = 0;
  actor.comboWindow = 0;
  actor.comboHitConfirm = false;
  actor.cd1 = Math.max(actor.cd1, 0.30);
  actor.stealthBreakTimer = 1.6;
  const ang = target ? Math.atan2(target.y - actor.y, target.x - actor.x) : actor.faceAngle;
  actor.faceAngle = ang;
  actor.facing = Math.cos(ang) >= 0 ? 1 : -1;
  setFighterAnim(actor, 'Attack', 0.34, true);
  const ahb = getFighterHitbox(actor);
  const col = m.color || '#fde047';
  state.slashes.push({ x: ahb.x, y: ahb.y, angle: 0, radius, color: col, vfx: 'mega_burst', life: 0.34, maxLife: 0.34, isRing: true });
  spawnHitSpark(ahb.x + Math.cos(ang) * 30, ahb.y + Math.sin(ang) * 22, 'explosion', 1.3, 0.34);
  spawnParticles(ahb.x, ahb.y, col, 20, 260);
  sound.hit(true);
  applyElementToTerrain(actor.x, actor.y, m.type, isPlayer, 56);
  shiftWeatherFromElement(m.type, 1.2);
  state.rocks.slice().forEach(rk => {
    if (Math.hypot(rk.x - actor.x, rk.y - actor.y) <= radius + rk.r + 10) damageRock(rk, 22, m.type, actor, isPlayer);
  });
  addPopup(actor.x, actor.y - 64, '💥 POINT-BLANK PULSE!', col, 1.0);
  if (target && target.hp > 0) {
    const thb = getFighterHitbox(target);
    if (Math.hypot(thb.x - ahb.x, thb.y - ahb.y) <= radius + thb.r) {
      actor.hitMeta = { pulse: true };
      applyDamage(actor, target, Math.round((m.damage || 18) * 1.55), m.type, isPlayer, true, false, false);
      actor.hitMeta = null;
    }
  }
  syncHUD();
}

function applyDamage(attacker, defender, baseDamage, moveType, isPlayerAttack, heavy = false, isDoT = false, isMelee = false, isUlt = false) {
  if (!defender || defender.hp <= 0 || state.koSlowMo > 0) return;

  // Ghost-type Terrain Phase Immunity (hidden inside boulder/tree for up to 2s!)
  if (!isDoT && defender.phasedInTerrain) {
    addPopup(defender.x, defender.y - 54, '👻 IMMUNE!', '#c084fc', 0.85);
    return;
  }

  // Phase 9: Ethereal Ghost-Type Physical Immunity! Non-Ghost/Dark physical melee phases right through!
  if (!isDoT && isMelee && defender.type === 'GHOST' && moveType !== 'GHOST' && moveType !== 'DARK') {
    state.slashes.push({
      x: defender.x, y: defender.y - 14, angle: 0, radius: 42, color: '#c084fc', vfx: 'ghost_phase', life: 0.22, maxLife: 0.22, isRing: true
    });
    spawnParticles(defender.x, defender.y - 14, '#a855f7', 10, 150);
    addPopup(defender.x, defender.y - 56, '👻 PHASED!', '#c084fc', 0.9);
    return;
  }

  // Active Protect Guard & Just-Guard (0.18s perfect parry window)! (Gallade Sacred Sword pierces Guard!)
  let blockedHit = false;
  const piercesGuard = !!(attacker && isMelee && attacker.move1 && attacker.move1.guardPierce);
  if (piercesGuard && defender.guarding) {
    addPopup(defender.x, defender.y - 68, '⚔️ GUARD PIERCE!', '#34d399', 0.92);
  }
  if (!isDoT && !piercesGuard && defender.guarding && (defender.guardHp || 0) > 0) {
    if ((defender.guardJustTimer || 0) > 0) {
      defender.guardJustTimer = 0;
      defender.stunGauge = Math.max(0, (defender.stunGauge || 0) - 10); // Perfect Block lowers your stun gauge
      defender.iframe = Math.max(defender.iframe || 0, 0.25);
      defender.cd1 = 0;
      defender.ultCharge = Math.min(100, defender.ultCharge + 16);
      if (!defender.isMega) defender.megaCharge = Math.min(100, defender.megaCharge + 12);
      state.hitstop = 0.065;
      state.slowMoTimer = Math.max(state.slowMoTimer || 0, 0.16);
      state.camZoomPulse = Math.max(state.camZoomPulse || 0, 0.055);
      state.slashes.push({
        x: defender.x, y: defender.y - 14, angle: 0,
        radius: 66, color: '#67e8f9', vfx: 'perfect_dodge', life: 0.28, maxLife: 0.28, isRing: true
      });
      spawnParticles(defender.x, defender.y - 14, '#67e8f9', 18, 220);
      spawnHitSpark(defender.x, defender.y - 14, 'spark', 1.2, 0.26);
      sound.tone(980, 0.09, 'triangle', 0.09);
      addPopup(defender.x, defender.y - 66, '🛡️ JUST GUARD!', '#67e8f9', 1.0);
      if (defender === activeEnemy() && typeof triggerRivalCallout === 'function') triggerRivalCallout('guard');
      // Regigigas Slow Start: 5 consecutive Perfect Blocks awakens Regigigas!
      if (state.mode === 'training' && defender === activePlayer()) {
        state.dummyTelemetry.blockStreak = (state.dummyTelemetry.blockStreak || 0) + 1;
        if (typeof updateDummyTelemetryUI === 'function') updateDummyTelemetryUI();
      }
      if (defender.id === 'regigigas' && defender.slowStart) {
        defender.perfectBlockStreak = (defender.perfectBlockStreak || 0) + 1;
        addPopup(defender.x, defender.y - 84, `⏳ PARRY ${defender.perfectBlockStreak}/5!`, '#fde047', 0.92);
        if (defender.perfectBlockStreak >= 5) awakenRegigigas(defender);
      }
      if (attacker && isMelee && attacker.hp > 0) {
        // Balance Plan Phase 5: Perfect Block stuns melee attacker (0.65s counter window)!
        attacker.paraStun = Math.max(attacker.paraStun || 0, 0.65);
        addPopup(attacker.x, attacker.y - 68, '🛡️ COUNTER OPENING!', '#67e8f9', 0.95);
        const pushAng = Math.atan2(attacker.y - defender.y, attacker.x - defender.x);
        attacker.kbVx = Math.cos(pushAng) * 240;
        attacker.kbVy = Math.sin(pushAng) * 240;
      }
      syncHUD();
      return;
    }
    if (defender.id === 'regigigas' && defender.slowStart) defender.perfectBlockStreak = 0;
    blockedHit = true;
    addStunGauge(defender, 8); // chip pressure: non-perfect blocks build the stun gauge
    const shieldDmg = Math.max(12, Math.round(baseDamage * (heavy ? 1.45 : 0.95)));
    defender.guardHp = Math.max(0, defender.guardHp - shieldDmg);
    spawnParticles(defender.x, defender.y - 14, '#38bdf8', 10, 150);
    sound.tone(320, 0.06, 'square', 0.06);
    if (defender.guardHp <= 0) {
      defender.guarding = false;
      defender.guardBrokenCd = 5.5;
      defender.paraStun = Math.max(defender.paraStun || 0, 1.15);
      state.hitstop = 0.09;
      state.slowMoTimer = Math.max(state.slowMoTimer || 0, 0.22);
      state.camZoomPulse = Math.max(state.camZoomPulse || 0, 0.065);
      state.shake = Math.max(state.shake, 14);
      spawnHitSpark(defender.x, defender.y - 14, 'explosion', 1.25, 0.32);
      spawnParticles(defender.x, defender.y - 14, '#f87171', 22, 240);
      addPopup(defender.x, defender.y - 72, '💥 GUARD BREAK!', '#f87171', 1.1);
      if (defender === activePlayer() && typeof triggerRivalCallout === 'function') triggerRivalCallout('guardBreak');
      blockedHit = false;
    } else {
      addPopup(defender.x, defender.y - 60, '🛡️ GUARDED!', '#7dd3fc', 0.85);
    }
  }

  // Lucario Aura Parry counter!
  if (!isDoT && defender.id === 'lucario' && defender.parryWindow > 0) {
    defender.parryWindow = 0;
    defender.iframe = 0.35;
    defender.cd1 = 0;
    defender.ultCharge = Math.min(100, defender.ultCharge + 18);
    if (!defender.isMega) defender.megaCharge = Math.min(100, defender.megaCharge + 14);
    state.hitstop = 0.07;
    state.shake = 10;
    state.slashes.push({
      x: defender.x, y: defender.y - 12, angle: 0,
      radius: 95, color: '#38bdf8', vfx: 'aura_parry', life: 0.32, maxLife: 0.32, isRing: true
    });
    spawnParticles(defender.x, defender.y - 14, '#38bdf8', 22, 230);
    sound.hit(true);
    spawnHitSpark(defender.x, defender.y - 14, 'spark', 1.25, 0.28);
    addPopup(defender.x, defender.y - 64, '💠 AURA COUNTER!', '#38bdf8', 1.05);
    if (attacker && attacker.hp > 0 && Math.hypot(attacker.x - defender.x, attacker.y - defender.y) <= 160) {
      applyDamage(defender, attacker, 20, 'FIGHTING', defender === activePlayer(), true, false, false);
    }
    syncHUD();
    return;
  }

  // Perfect Dodge ("Just Evade") check during dash iframes!
  if (!isDoT && defender.iframe > 0) {
    if (defender.dashTimer > 0) triggerPerfectDodge(defender);
    return;
  }

  // Balance Plan Phase 1: 3-Bucket Damage Formula (Calibrated Type + Additive Capped Buffs + Combo Scaling + HP% Cap!)
  if (!isDoT && !blockedHit && (defender.stunGauge || 0) >= 100 && (defender.stunImmune || 0) <= 0) triggerStun(defender);
  const hm = (attacker && attacker.hitMeta) || null;
  const rawTypeMult = getTypeMult(moveType, defender.type);
  const superEff = rawTypeMult >= 1.5;
  const resisted = rawTypeMult <= 0.65;
  const typeMult = superEff ? 1.45 : (resisted ? 0.72 : 1.0);

  let bonusAdd = 0;
  let defMult = 1.0;
  let flatPostBonus = 0;

  if (moveType === 'ELECTRIC' && defender.statuses.soaked > 0) bonusAdd += 0.25;
  if (moveType === 'ELECTRIC' && attacker && state.clouds.some(cl => cl.kind === 'thunderhead' && Math.hypot(cl.x - attacker.x, cl.y - attacker.y) <= cl.r + 40)) bonusAdd += 0.25;
  if (attacker && attacker.statuses.burn > 0 && !isDoT) defMult *= 0.88;
  if (moveType === 'GRASS' && attacker) {
    const ti = getTileAt(attacker.x, attacker.y);
    if (ti && (ti.tile.kind === 'grass' || ti.tile.kind === 'tall_grass')) bonusAdd += 0.12;
  }

  // Fighting Style Passives (smoothed into additive bucket!)
  if (attacker && !isDoT) {
    if (attacker.id === 'gengar' && Object.values(defender.statuses).some(v => v > 0)) {
      bonusAdd += 0.25;
      addPopup(defender.x, defender.y - 78, 'HEX!', '#c084fc', 0.82);
    }
    if (attacker.id === 'charizard' && moveType === 'FIRE' && attacker.hp < attacker.maxHp * 0.4) bonusAdd += 0.20;
    if (attacker.id === 'lucario') bonusAdd += (1 - attacker.hp / attacker.maxHp) * 0.35;
    if (attacker.id === 'sceptile' && (attacker.postDashBuff > 0 || attacker.stealthed)) {
      bonusAdd += 0.22;
      attacker.postDashBuff = 0;
      attacker.unburdenTimer = 2.2;
      addPopup(attacker.x, attacker.y - 56, '🍃 UNBURDEN!', '#4ade80', 0.84);
    }
    if (attacker.id === 'greninja') {
      attacker.proteanCount = (attacker.proteanCount || 0) + 1;
      if (attacker.proteanCount >= 3) {
        attacker.proteanCount = 0;
        bonusAdd += 0.25;
        addPopup(defender.x, defender.y - 78, '🥷 PROTEAN CRIT!', '#38bdf8', 0.88);
      }
    }
    if (attacker.id === 'absol' && Math.random() < 0.25) {
      bonusAdd += 0.22;
      addPopup(defender.x, defender.y - 80, '★ SUPER LUCK!', '#e2e8f0', 0.86);
    }
    if (attacker.nightfallCrits > 0) {
      attacker.nightfallCrits -= 1;
      bonusAdd += 0.28;
      addPopup(defender.x, defender.y - 84, '🌑 NIGHTFALL CRIT!', '#94a3b8', 0.92);
    }
  }

  // Blastoise Shell Guard
  if (!isDoT && defender.id === 'blastoise' && (defender.lungeTimer > 0 || defender.animLock > 0 || defender.dashArmored)) defMult *= 0.72;

  // Freeze -> Shatter Crit
  if (!isDoT && heavy && defender.statuses.frost > 0) {
    bonusAdd += (state.weather && state.weather.kind === 'brittle_permafrost') ? 0.35 : 0.22;
    defender.statuses.frost = 0;
    spawnHitSpark(defender.x, defender.y - 16, 'spark', 1.35, 0.30);
    addPopup(defender.x, defender.y - 82, '❄️ SHATTER CRIT!', '#67e8f9', 1.0);
  }

  // Blast Seed: clean flat +12 post-multiplier bonus!
  if (attacker && attacker.blastSeedBuff && !isDoT) {
    attacker.blastSeedBuff = false;
    flatPostBonus += 12;
    heavy = true;
    spawnHitSpark(defender.x, defender.y - 16, 'explosion', 1.45, 0.34);
    applyElementToTerrain(defender.x, defender.y, 'FIRE', isPlayerAttack, 54);
    addPopup(defender.x, defender.y - 88, '🔥 BLAST SEED!', '#f97316', 1.0);
  }

  // Weather & Field Bonuses (additive!)
  const wk = state.weather ? state.weather.kind : 'clear';
  if ((wk === 'sun' || wk === 'sunlit_breeze') && (moveType === 'FIRE' || moveType === 'GRASS')) bonusAdd += 0.14;
  else if (wk === 'ashfall_firestorm' && moveType === 'FIRE') bonusAdd += 0.20;
  else if ((wk === 'rain' || wk === 'lush_monsoon') && moveType === 'WATER') bonusAdd += 0.18;
  else if ((wk === 'rain' || wk === 'lush_monsoon') && moveType === 'FIRE') defMult *= 0.88;
  else if ((wk === 'storm' || wk === 'volcanic_lightning' || wk === 'magnetic_overdrive') && moveType === 'ELECTRIC') bonusAdd += 0.20;
  else if ((wk === 'hail' || wk === 'subzero_snow' || wk === 'whiteout_blizzard') && moveType === 'ICE') bonusAdd += 0.18;
  else if ((wk === 'sandstorm' || wk === 'volcanic_haze') && (moveType === 'ROCK' || moveType === 'DRAGON' || moveType === 'FIRE')) bonusAdd += 0.15;
  else if (wk === 'mist' && (moveType === 'PSYCHIC' || moveType === 'GHOST')) bonusAdd += 0.15;
  else if (wk === 'starlight' && (moveType === 'FAIRY' || moveType === 'PSYCHIC' || moveType === 'ICE')) bonusAdd += 0.18;
  else if (wk === 'exorcism_radiance' && (moveType === 'FAIRY' || moveType === 'ELECTRIC')) bonusAdd += 0.20;
  else if (wk === 'delta_wind' && moveType === 'DRAGON') bonusAdd += 0.15;
  else if (wk === 'spore_bloom' && (moveType === 'BUG' || moveType === 'GRASS')) bonusAdd += 0.18;
  else if (wk === 'eclipse' && (moveType === 'DARK' || moveType === 'GHOST')) bonusAdd += 0.20;

  if (state.fieldEffect && !isDoT) {
    if (state.fieldEffect.kind === 'electric_overcharge' && moveType === 'ELECTRIC') bonusAdd += 0.15;
    if (state.fieldEffect.kind === 'gravity_inversion' && moveType === 'PSYCHIC') bonusAdd += 0.18;
  }

  if (attacker && !isDoT && getElevAt(attacker.x, attacker.y) > getElevAt(defender.x, defender.y)) {
    bonusAdd += 0.12;
    if (heavy) addPopup(attacker.x, attacker.y - 68, '⛰️ HIGH GROUND!', '#fde047', 0.82);
  }

  // Ghost-Type Tradeoff (smoothed to +22% vs Special/Beam)
  if (!isDoT && !isMelee && defender.type === 'GHOST') {
    bonusAdd += 0.22;
    if (heavy) {
      defender.paraStun = Math.max(defender.paraStun, 0.34);
      addPopup(defender.x, defender.y - 76, '👻 SPIRIT STAGGER!', '#f0abfc', 0.84);
    }
  }

  // Trainer, Power Seed, Clutch Overdrive & Mega bonuses (additive!)
  if (attacker && !isDoT) {
    const tId = isPlayerAttack ? state.trainerId : state.activeRivalTrainerId;
    if (tId === 'cynthia' && (superEff || getElevAt(attacker.x, attacker.y) > getElevAt(defender.x, defender.y))) bonusAdd += 0.12;
    if (tId === 'giovanni' && heavy) bonusAdd += 0.12;
    if (tId === 'silver' && attacker.id === 'gengar' && Object.values(defender.statuses).some(v => v > 0)) bonusAdd += 0.12;
    if (tId === 'cynthia' && attacker.id === 'lucario') bonusAdd += 0.15;
    if ((attacker.powerBuffTimer || 0) > 0) bonusAdd += 0.20;
    if (state.clutchOverdrive) bonusAdd += 0.15;
    if (attacker.isMega) {
      bonusAdd += 0.18;
      if (attacker.id === 'gengar' && attacker.hp < attacker.maxHp) attacker.hp = Math.min(attacker.maxHp, attacker.hp + 4);
    }
  }

  if (!isDoT && !defender.isFlying && defender.type !== 'GHOST') defMult *= (defender.id === 'garchomp' ? 0.88 : 0.92);
  if (defender.isMega && !isDoT) defMult *= 0.88;
  if (blockedHit) defMult *= 0.35;

  // Regigigas Slow Start (0.55x) vs Awakened Colossus (1.35x)!
  let regiMult = 1.0;
  if (attacker && attacker.slowStart) regiMult = 0.55;
  else if (attacker && attacker.slowStartAwakened) regiMult = 1.35;

  // Fighting-Game Combo Scaling + Multi-Hit Volley Proration
  const comboScale = (!isDoT && !isUlt && isPlayerAttack)
    ? Math.max(0.65, 1.0 - Math.max(0, state.combo) * 0.08)
    : 1.0;
  const volleyScale = (!isMelee && !isDoT && !isUlt && (defender.recentHitTimer || 0) > 0) ? 0.52 : 1.0;
  if (!isDoT) defender.recentHitTimer = 0.14;

  // Tekken-Style Counter-Hit Bonus (+25% dmg when catching Startup, Whiff Recovery, or Boss Telegraph/Vulnerable!)
  let isCounterHit = false;
  if (!isDoT && attacker) {
    // Perfect Dodge Counter-Cast (+25% dmg on next cast!)
    if ((attacker.counterCastTimer || 0) > 0) {
      attacker.counterCastTimer = 0;
      bonusAdd += 0.25;
      addPopup(defender.x, defender.y - 96, '⚡ SHADOW COUNTER! +25%', '#fde047', 1.0);
    }
    // Deoxys Forme-Shift Tempo (+15% crit right after dashing!)
    if (attacker.id === 'deoxys' && (attacker.deoxysTempoTimer || 0) > 0) {
      bonusAdd += 0.15;
    }
    // Primer -> Detonator Elemental Reactions!
    if (moveType === 'FIRE' && defender.statuses.soaked > 0) {
      defender.statuses.soaked = 0;
      bonusAdd += 0.30;
      state.slashes.push({ x: defender.x, y: defender.y - 12, angle: 0, radius: 78, color: '#e2e8f0', vfx: 'mega_burst', life: 0.30, maxLife: 0.30, isRing: true });
      recordReaction(defender.x, defender.y - 18, '💨 VAPORIZE! +30%', '#e2e8f0');
    } else if (moveType === 'PSYCHIC' && defender.statuses.burn > 0) {
      defender.statuses.burn = 0;
      if (defender.boss && (defender.boss.state === 'VULNERABLE' || defender.boss.state === 'STAGGERED')) {
        defender.boss.timer += 0.5;
        if (defender.paraStun > 0) defender.paraStun += 0.5;
      }
      recordReaction(defender.x, defender.y - 18, '🧠 MIND MELT! +0.5s', '#f0abfc');
    } else if (moveType === 'PSYCHIC' && defender.statuses.soaked > 0) {
      defender.statuses.soaked = 0;
      if (attacker.cd2 > 0) attacker.cd2 = Math.max(0, attacker.cd2 - (attacker.move2.cd || 5) * 0.15);
      if (defender.boss && defender.boss.superArmor) {
        defender.boss.poise = Math.max(0, (defender.boss.poise !== undefined ? defender.boss.poise : 100) - 24);
      }
      recordReaction(defender.x, defender.y - 18, '✨ RESONANCE NOVA!', '#67e8f9');
    }

    const defInStartupOrWhiff = (defender.moveState === 'startup') || (defender.moveState === 'recovery' && !defender.moveHitConfirmed);
    const bossVulnerableCounter = !!(defender.boss && defender.boss.state === 'VULNERABLE');
    if (defInStartupOrWhiff || bossVulnerableCounter) {
      isCounterHit = true;
      bonusAdd += 0.25;
      state.hitstop = Math.max(state.hitstop || 0, 0.045);
      addAttackShake(6.2);
      addPopup(defender.x, defender.y - 84, '⚡ COUNTER! +25%', '#facc15', 1.0);
    } else if (heavy || isUlt) {
      state.hitstop = Math.max(state.hitstop || 0, 0.036);
      addAttackShake(isUlt ? 7.8 : 4.2);
    } else {
      addAttackShake(1.8);
    }
    // Blastoise Passive Shell Poise: reduced damage & flinch immunity during Standard Hydro Pump startup!
    if (defender.id === 'blastoise' && defender.moveState === 'startup' && defender.lastMoveKey === 'standard') {
      defMult *= 0.65;
    }
    // Hit-Confirm Frame Advantage: Landing a hit shaves whiff recovery down to on-hit recovery!
    if (!attacker.boss && attacker.moveState && attacker.moveState !== 'idle' && !attacker.moveHitConfirmed) {
      attacker.moveHitConfirmed = true;
      const fd = attacker.lastMoveKey && MOVE_FRAME_DATA[attacker.lastMoveKey];
      if (fd && attacker.moveState === 'recovery') {
        const shave = Math.max(0, (fd.recWhiff - fd.recHit) * FRAME_SEC);
        attacker.stateTimer = Math.max(0.03, attacker.stateTimer - shave);
      }
    }
  }

  // Council Boss State Modifiers (Super Armor Poise Bar, Sea of Stars Spell-Break & Anti-Spam Comeback!)
  let bossMult = 1.0;
  if (defender.boss && !isDoT) {
    if (defender.boss.poise === undefined) { defender.boss.poise = 100; defender.boss.maxPoise = 100; }
    if (defender.boss.state === 'VULNERABLE') {
      // Catching the Yellow-Flash opening immediately STAGGERS the boss!
      defender.boss.state = 'STAGGERED';
      defender.boss.superArmor = false;
      defender.boss.poise = 0;
      defender.boss.timer = 2.6;
      defender.boss.staggerDmg = 0;
      defender.boss.yellowFlash = 0;
      defender.paraStun = 2.6;
      defender.stunTimer = 2.6;
      state.bossTelegraphs = [];
      state.hitstop = Math.max(state.hitstop, 0.08);
      addAttackShake(7.5);
      sound.hit(true);
      addPopup(defender.x, defender.y - 74, '💥 GUARD BROKEN!', '#fde047', 1.1);
      bossMult = 1.30;
    } else if (defender.boss.state === 'STAGGERED') {
      bossMult = 1.30;
    } else if (defender.boss.state === 'TELEGRAPH') {
      // Sea of Stars Spell-Break: Heavy/Standard or Signature breaks Signature/Surge channels; Basic spam bounces off!
      if (defender.boss.spellBreakable && (heavy || isUlt)) {
        defender.boss.state = 'STAGGERED';
        defender.boss.superArmor = false;
        defender.boss.spellBreakable = false;
        defender.boss.pendingAttack = null;
        defender.boss.poise = 0;
        defender.boss.timer = 2.7;
        defender.boss.staggerDmg = 0;
        defender.paraStun = 2.7;
        defender.stunTimer = 2.7;
        state.bossTelegraphs = [];
        state.hitstop = Math.max(state.hitstop, 0.09);
        addAttackShake(8.2);
        sound.hit(true);
        if (attacker) attacker.ultCharge = Math.min(100, (attacker.ultCharge || 0) + 20);
        addPopup(defender.x, defender.y - 78, '⚡ SPELL BREAK!', '#fde047', 1.15);
        if (isPlayerAttack && typeof triggerPlayerTrainerCallout === 'function') {
          triggerPlayerTrainerCallout('Spell broken! Pour on the damage!', '#facc15', 1650);
        }
        bossMult = 1.35;
      } else {
        // True Super Armor during Telegraph: cannot be interrupted by Basic ranged spam!
        bossMult = defender.boss.spellBreakable ? 0.35 : 0.48;
        const telePoise = isUlt ? 24 : (heavy ? 10 : 2);
        defender.boss.poise = Math.max(12, defender.boss.poise - telePoise);
      }
    } else if (defender.boss.superArmor) {
      bossMult = 0.72;
      const poiseHit = (heavy ? 12 : 4) + (isUlt ? 22 : 0) + (isCounterHit ? 8 : 0);
      defender.boss.poise = Math.max(0, defender.boss.poise - poiseHit);
      // Anti-Spam Tracker: consecutive Basic ranged hits during COMBO/RESET trigger Boss Comeback!
      if (!heavy && !isUlt) {
        const nowSec = performance.now() / 1000;
        if (nowSec - (defender.boss.lastSpamHitAt || 0) > 2.2) defender.boss.spamHits = 0;
        defender.boss.lastSpamHitAt = nowSec;
        defender.boss.spamHits = (defender.boss.spamHits || 0) + 1;
        if (defender.boss.spamHits >= 4 && (defender.boss.comebackCd || 0) <= 0) {
          defender.boss.triggerComeback = true;
          defender.boss.spamHits = 0;
        }
      }
      if (defender.boss.poise <= 0) {
        defender.boss.state = 'VULNERABLE';
        defender.boss.superArmor = false;
        defender.boss.timer = 2.6;
        defender.boss.yellowFlash = 0.9;
        state.bossTelegraphs = [];
        state.hitstop = Math.max(state.hitstop, 0.06);
        addAttackShake(6.8);
        sound.tone(980, 0.14, 'triangle', 0.09);
        addPopup(defender.x, defender.y - 76, '⚡ ARMOR CRACKED!', '#fde047', 1.1);
      }
    }
  }

  const cappedBonusMult = 1 + Math.min(0.80, bonusAdd);
  const rawDmg = Math.round(baseDamage * typeMult * cappedBonusMult * defMult * regiMult * comboScale * volleyScale * bossMult) + flatPostBonus;
  const maxAllowed = Math.round(defender.maxHp * (isUlt ? 0.25 : 0.16));
  const dmg = Math.max(isDoT ? 2 : 4, Math.min(maxAllowed, rawDmg));
  defender.hp = Math.max(0, defender.hp - dmg);

  // Council Boss anti-infinite Stagger Cap (22% max HP -> safe reset pulse!)
  if (defender.boss && defender.boss.state === 'STAGGERED' && !isDoT && defender.hp > 0) {
    defender.boss.staggerDmg += dmg;
    if (defender.boss.staggerDmg >= defender.boss.staggerCap) {
      defender.boss.state = 'RESET';
      defender.boss.timer = 0.42;
      defender.boss.superArmor = true;
      defender.paraStun = 0;
      defender.stunTimer = 0;
      defender.hitFlash = 0.25;
      state.slashes.push({ x: defender.x, y: defender.y - 12, angle: 0, radius: 130, color: '#f8fafc', vfx: 'blink', life: 0.30, maxLife: 0.30, isRing: true });
      if (attacker && attacker.hp > 0) {
        const rx = attacker.x - defender.x, ry = attacker.y - defender.y;
        const rd = Math.hypot(rx, ry) || 1;
        if (rd < 190) { attacker.kbVx = (rx / rd) * 320; attacker.kbVy = (ry / rd) * 320; }
      }
      addPopup(defender.x, defender.y - 74, '⚡ ARMOR UP!', '#e2e8f0', 0.92);
    }
  }

  if (defender.id === 'regigigas' && defender.slowStart) {
    defender.perfectBlockStreak = 0;
    if (defender.hp > 0 && (defender.hp / defender.maxHp) <= 0.30) awakenRegigigas(defender);
  }
  const hasSuperArmor = blockedHit || defender.dashArmored
    || !!(defender.boss && defender.boss.superArmor)
    || (defender.id === 'garchomp' && (defender.lungeTimer > 0 || defender.isMega))
    || (defender.slowStartAwakened && (defender.lungeTimer > 0 || defender.chargingHeavy));
  if (!isDoT) {
    defender.hitFlash = 0.16;
    if (!hasSuperArmor) {
      setFighterAnim(defender, 'Hurt', 0.22, true);
      // Balance Plan Phase 5: Melee Hit-Stagger so J1->J2->J3 combos chain reliably!
      if (isMelee && !blockedHit) {
        defender.hitStun = Math.max(defender.hitStun || 0, heavy ? 0.30 : 0.24);
        if ((defender.airTimer || 0) > 0) defender.hitStun = Math.max(defender.hitStun, 0.36); // juggle
      }
    }
  }

  // Stun Gauge fill + Launcher / Super Finisher (hit combo system)
  if (!isDoT && !blockedHit) {
    let sg = (heavy || (hm && hm.launcher)) ? 10 : 6;
    if (hm && hm.super) sg += 20;
    if (hm && hm.pulse) sg = 10;
    addStunGauge(defender, sg);
    if (attacker && hm && hm.step !== undefined) attacker.comboHitConfirm = true;
    const heavyBody = defender.style === 'juggernaut' || defender.style === 'wrecker';
    if (hm && hm.launcher && !hasSuperArmor) {
      defender.airMax = heavyBody ? 0.30 : 0.62;
      defender.airTimer = defender.airMax;
      defender.hitStun = Math.max(defender.hitStun || 0, heavyBody ? 0.36 : 0.58);
      addPopup(defender.x, defender.y - 70, '⬆️ LAUNCH!', '#7dd3fc', 0.95);
    }
    if (hm && hm.super && !hasSuperArmor) {
      defender.airTimer = 0;
      defender.hitStun = Math.max(defender.hitStun || 0, 0.5);
      spawnParticles(defender.x, defender.y, '#cbd5e1', 16, 220);
      state.shake = Math.max(state.shake, 13);
      addPopup(defender.x, defender.y - 74, '💫 SUPER FINISHER!', '#f0abfc', 1.1);
    }
  }

  if (attacker && !isDoT) {
    attacker.cancelWindow = 0.24;
    attacker.ultDecayGrace = 1.45;
    attacker.ultCharge = Math.min(100, attacker.ultCharge + (heavy ? 16 : 9));
    if (!defender.boss) defender.ultCharge = Math.min(100, defender.ultCharge + 6);
    if (state.evolutionMode) {
      attacker.evoExp = (attacker.evoExp || 0) + (heavy ? 16 : 10);
      defender.evoExp = (defender.evoExp || 0) + 8;
    }

    // Mega Evolution Gauge: charges MUCH faster (+28%) when getting hit by Super Effective moves!
    if (!attacker.isMega) {
      attacker.megaCharge = Math.min(100, attacker.megaCharge + (heavy ? 10 : 6));
    }
    if (!defender.isMega && !defender.boss) {
      const megaGain = superEff ? 28 : 10;
      defender.megaCharge = Math.min(100, defender.megaCharge + megaGain);
      if (superEff) {
        addPopup(defender.x, defender.y - 84, `🧬 MEGA SURGE +${megaGain}%!`, '#f0abfc', 0.84);
      }
    }

    // Smooth Knockback Velocity (for fluid slides & Wall Splats!)
    if (!hasSuperArmor) {
      const dx = defender.x - attacker.x;
      const dy = defender.y - attacker.y;
      const dist = Math.hypot(dx, dy) || 1;
      const kbSpeed = ((hm && hm.super) ? 470 : ((hm && hm.launcher) ? 300 : (heavy ? 390 : 185))) * ((isPlayerAttack && state.trainerId === 'giovanni') ? 1.18 : 1.0);
      defender.kbVx = (dx / dist) * kbSpeed;
      defender.kbVy = (dy / dist) * kbSpeed;
      defender.lastKbAttacker = attacker;
      defender.lastKbPlayerAttack = isPlayerAttack;
    }

    // Blaziken: Speed Boost stacks on consecutive hits
    if (attacker.id === 'blaziken') {
      attacker.speedBoostStacks = Math.min(3, (attacker.speedBoostStacks || 0) + 1);
      attacker.speedBoostTimer = 4.2;
    }

    // Pikachu: Static 3-hit discharge micro-stun
    if (attacker.id === 'pikachu') {
      attacker.staticStacks = (attacker.staticStacks || 0) + 1;
      if (attacker.staticStacks >= 3) {
        attacker.staticStacks = 0;
        defender.paraStun = Math.max(defender.paraStun, 0.35);
        defender.hp = Math.max(0, defender.hp - 9);
        spawnParticles(defender.x, defender.y - 16, '#fde047', 16, 220);
        sound.zap();
        addPopup(defender.x, defender.y - 78, '⚡ STATIC BURST! -9', '#fde047', 0.9);
      }
    }

    // Garchomp: Rough Skin chip damage against melee attackers
    if (defender.id === 'garchomp' && isMelee && attacker.hp > 6) {
      attacker.hp = Math.max(1, attacker.hp - 6);
      attacker.hitFlash = 0.1;
      addPopup(attacker.x, attacker.y - 52, 'ROUGH SKIN -6', '#818cf8', 0.78);
    }

    // Apply elemental status effects on hit
    if (moveType === 'FIRE' && Math.random() < 0.45) applyStatus(defender, 'burn', 4.0);
    if (moveType === 'WATER') applyStatus(defender, 'soaked', 4.5);
    if (moveType === 'ELECTRIC' && Math.random() < 0.45) applyStatus(defender, 'paralyze', 3.5);
    if (moveType === 'GHOST' && Math.random() < 0.35) applyStatus(defender, 'poison', 4.0);
    if (moveType === 'ICE' && (attacker.isMega || (isPlayerAttack && state.trainerId === 'silver' && attacker.id === 'weavile') || Math.random() < 0.65)) {
      applyStatus(defender, 'frost', defender.type === 'GHOST' ? 5.2 : 3.6);
    }
  }

  if (isPlayerAttack) {
    state.damageDealt += dmg;
    if (attacker) attacker.matchDamage = (attacker.matchDamage || 0) + dmg;
    if (!isDoT) {
      state.combo += 1;
      state.comboTimer = 3.2;
      state.comboPulse = 1.0;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    }
  } else if (!isDoT) {
    state.combo = 0;
    state.comboTimer = 0;
  }

  if (!isDoT) {
    state.hitstop = (heavy ? 0.075 : (superEff ? 0.055 : 0.028)) + ((hm && (hm.super || hm.pulse)) ? 0.035 : 0) + (isCounterHit ? 0.032 : 0);
    const shakeMult = state.settings.shake === 'off' ? 0 : (state.settings.shake === 'reduced' ? 0.4 : 1.0);
    state.shake = (heavy ? 12 : (superEff ? 8 : 4.5)) * shakeMult;
    if (attacker && shakeMult > 0) {
      const kickAng = Math.atan2(defender.y - attacker.y, defender.x - attacker.x);
      const kickMag = (heavy ? 11 : (superEff ? 7.5 : 4.0)) * shakeMult;
      state.shakeX = (state.shakeX || 0) + Math.cos(kickAng) * kickMag;
      state.shakeY = (state.shakeY || 0) + Math.sin(kickAng) * kickMag;
    }
    if (heavy || superEff) {
      state.camZoomPulse = Math.max(state.camZoomPulse || 0, heavy ? 0.048 : 0.032);
      if (typeof triggerSidelineCheer === 'function') triggerSidelineCheer(isPlayerAttack, superEff ? '⚡' : '🔥');
      if (typeof scatterAmbientPokemon === 'function') scatterAmbientPokemon(defender.x, defender.y, 210);
    }
    sound.hit(superEff);
    spawnHitSpark(defender.x, defender.y - 16, (superEff || heavy) ? 'hit_super' : 'hit_neutral', superEff ? 1.35 : (heavy ? 1.2 : 0.95), superEff ? 0.30 : 0.22);
    spawnParticles(defender.x, defender.y - 16, (TYPE_COLORS[moveType] && TYPE_COLORS[moveType].hex) || '#f8fafc', superEff ? 20 : 12, superEff ? 240 : 165);
  }

  if (state.settings.dmgNums !== false) {
    addPopup(defender.x, defender.y - 44, `-${dmg}`, superEff ? '#facc15' : (isDoT ? '#fb923c' : (resisted ? '#94a3b8' : '#ffffff')), superEff ? 1.2 : (isDoT ? 0.78 : 0.95));
  }
  if (!isDoT && superEff) addPopup(defender.x, defender.y - 66, 'SUPER EFFECTIVE!', '#fde047', 0.85);
  else if (!isDoT && resisted) addPopup(defender.x, defender.y - 66, 'RESISTED', '#94a3b8', 0.78);

  if (state.mode === 'training') {
    if (isPlayerAttack) {
      state.dummyTelemetry.lastHit = dmg;
      state.dummyTelemetry.comboDmg = (state.comboTimer > 0 ? state.dummyTelemetry.comboDmg : 0) + dmg;
      state.dummyTelemetry.dpsWindow.push({ ts: performance.now(), dmg });
      if (typeof updateDummyTelemetryUI === 'function') updateDummyTelemetryUI();
    } else if (defender === activePlayer()) {
      state.dummyTelemetry.blockStreak = 0;
      if (typeof updateDummyTelemetryUI === 'function') updateDummyTelemetryUI();
    }
    state.dummyRegenTimer = 2.5;
    if (defender.hp <= 0) {
      defender.hp = defender.maxHp;
      addPopup(defender.x, defender.y - 60, '🎯 FULL HP RESET!', '#38bdf8', 0.92);
    }
    syncHUD();
    return;
  }

  if (defender.hp <= 0) handleKO(defender === activeEnemy());
  syncHUD();
}

// ==================== TEKKEN-STYLE 60FPS FRAME DATA SYSTEM ====================
const FRAME_SEC = 1 / 60;
const MOVE_FRAME_DATA = {
  basic1:    { startup: 6,  active: 4, recHit: 14, recWhiff: 20, adv:  2, label: 'BASIC 1' },
  basic2:    { startup: 7,  active: 4, recHit: 16, recWhiff: 24, adv:  0, label: 'BASIC 2' },
  basic3:    { startup: 10, active: 5, recHit: 28, recWhiff: 38, adv: -10, label: 'FINISHER' },
  standard:  { startup: 14, active: 5, recHit: 26, recWhiff: 36, adv: -8, label: 'STANDARD' },
  signature: { startup: 12, active: 6, recHit: 30, recWhiff: 36, adv: -12, label: 'SIGNATURE' }
};

function canActorCastMove(actor, moveKind) {
  if (!actor || actor.hp <= 0) return false;
  if (state.intro && state.intro.active) return false;
  if (actor.boss) return true; // Bosses use the Council Boss telegraph state machine
  const ms = actor.moveState || 'idle';
  if (ms === 'idle') return true;
  // Never cancel during Startup or Active frames!
  if (ms === 'startup' || ms === 'active') return false;
  // Hit-Confirm Cancel: Landing Basic 1 or Basic 2 lets you cancel late recovery into next Basic or Standard!
  if (ms === 'recovery' && actor.moveHitConfirmed && (actor.lastMoveKey === 'basic1' || actor.lastMoveKey === 'basic2')) {
    const fd = MOVE_FRAME_DATA[actor.lastMoveKey];
    if ((moveKind === 'move1' || moveKind === 'move2') && actor.stateTimer <= (fd.recHit * 0.55) * FRAME_SEC) {
      // On-Character Cancel Flash at caster's feet!
      state.slashes.push({ x: actor.x, y: actor.y + 4, angle: 0, radius: 34, color: '#fef08a', vfx: 'blink', life: 0.16, maxLife: 0.16, isRing: true });
      return true;
    }
  }
  return false;
}

function beginMoveStartup(actor, frameKey, castPayload) {
  const fd = MOVE_FRAME_DATA[frameKey] || MOVE_FRAME_DATA.basic1;
  actor.moveState = 'startup';
  actor.stateTimer = fd.startup * FRAME_SEC;
  actor.stateMaxTimer = actor.stateTimer;
  actor.lastMoveKey = frameKey;
  actor.lastFrameAdv = fd.adv;
  actor.frameHudTimer = 1.85;
  actor.moveHitConfirmed = false;
  actor.pendingCast = castPayload;
  actor.sprintTimer = 0;
  actor.isSprinting = false;
  const ang = getAimAngle(actor, castPayload.target, castPayload.isPlayer);
  actor.faceAngle = ang;
  actor.facing = Math.cos(ang) >= 0 ? 1 : -1;
  setFighterAnim(actor, frameKey === 'standard' || frameKey === 'signature' ? 'Charge' : 'Attack', fd.startup * FRAME_SEC + 0.14, true);
}

function finishMoveStartupAndFire(actor) {
  const pc = actor.pendingCast;
  actor.pendingCast = null;
  if (!pc || actor.hp <= 0) {
    actor.moveState = 'idle';
    actor.stateTimer = 0;
    return;
  }
  const fd = MOVE_FRAME_DATA[pc.frameKey] || MOVE_FRAME_DATA.basic1;
  actor.moveState = 'active';
  actor.stateTimer = fd.active * FRAME_SEC;
  actor.stateMaxTimer = actor.stateTimer;
  if (pc.kind === 'move1') executeMove1Cast(actor, pc.target, pc.isPlayer, pc.step, pc.isFinisher);
  else if (pc.kind === 'move2') executeMove2Cast(actor, pc.target, pc.isPlayer, pc.isEmpowered);
  else if (pc.kind === 'ult') executeUltimateCast(actor, pc.target, pc.isPlayer, pc.isCharged);
}

function performMove1(actor, target, isPlayer) {
  if (!actor || actor.hp <= 0 || state.koSlowMo > 0 || actor.paraStun > 0 || (actor.hitStun || 0) > 0) return;
  if (!canActorCastMove(actor, 'move1')) {
    if (actor.moveState === 'recovery' && (actor.stateTimer || 0) <= 0.18) {
      actor.inputBuffer = { action: 'move1', timer: 0.18 };
    }
    return;
  }
  if (actor.cd1 > 0) {
    if (actor.cd1 <= 0.16) actor.inputBuffer = { action: 'move1', timer: 0.18 };
    return;
  }
  const step = actor.comboWindow > 0 ? (actor.comboStep % 3) : 0;
  const isFinisher = step === 2;
  const frameKey = step === 0 ? 'basic1' : (step === 1 ? 'basic2' : 'basic3');

  if (!actor.boss) {
    beginMoveStartup(actor, frameKey, { kind: 'move1', target, isPlayer, step, isFinisher, frameKey });
    return;
  }
  executeMove1Cast(actor, target, isPlayer, step, isFinisher);
}

function executeMove1Cast(actor, target, isPlayer, step, isFinisher) {
  const m = actor.move1;
  actor.comboStep = isFinisher ? 0 : step + 1;
  actor.comboWindow = isFinisher ? 0 : 0.72;
  actor.cd1 = isFinisher ? Math.max(0.42, m.cd * 1.25) : m.cd * 0.72; // Crisp post-finisher cadence beat
  actor.stealthBreakTimer = 1.4;
  actor.sprintTimer = 0;
  actor.isSprinting = false;

  const ang = getAimAngle(actor, target, isPlayer);
  actor.faceAngle = ang;
  actor.facing = Math.cos(ang) >= 0 ? 1 : -1;
  setFighterAnim(actor, 'Attack', isFinisher ? 0.32 : 0.20, true);

  const orig = getCastOrigin(actor, ang, 'basic');
  const spd = m.speed || 560;
  const rad = (m.radius || 10) * (isFinisher ? 1.25 : 1.0);
  const dmg = Math.round((m.damage || 13) * (isFinisher ? 1.45 : (step === 1 ? 1.08 : 0.95)));
  const sx = orig.x;
  const sy = orig.y;

  const tempoSpdMult = (actor.id === 'deoxys' && (actor.deoxysTempoTimer || 0) > 0) ? 1.22 : 1.0;
  const fireBolt = (aOffset, boltDmg, boltRad, boltSpd, extra = {}) => {
    const a = ang + aOffset;
    const finalSpd = boltSpd * tempoSpdMult;
    state.projectiles.push({
      ownerIsPlayer: isPlayer,
      x: sx, y: sy,
      vx: Math.cos(a) * finalSpd,
      vy: Math.sin(a) * finalSpd,
      radius: boltRad,
      damage: boltDmg,
      color: isFinisher ? '#fde047' : m.color,
      vfx: m.vfx,
      type: m.type,
      life: 1.05,
      heavy: isFinisher,
      softHoming: 1.85,
      ...extra
    });
  };

  if (actor.id === 'charizard') {
    // WoL Charizard: Hits 1-2 = Sweeping 3-Tone Flame Arcs, Hit 3 = Twin Fireball Nova!
    if (isFinisher) {
      fireBolt(-0.12, Math.round(dmg * 0.62), rad * 1.15, spd * 1.05, { vfx: 'wol_flame_nova', color: '#f97316' });
      fireBolt(0.12, Math.round(dmg * 0.62), rad * 1.15, spd * 1.05, { vfx: 'wol_flame_nova', color: '#f97316' });
    } else {
      fireBolt(0, dmg, rad * 1.1, spd * 1.04, { vfx: 'wol_flame_arc', color: '#f97316', arcFlip: step === 1 ? -1 : 1 });
    }
  } else if (actor.id === 'deoxys') {
    // WoL Deoxys: Hits 1-2 = DNA-Helix Cosmic Darts, Hit 3 = Tri-Spread Cosmic Star Prism!
    if (isFinisher) {
      fireBolt(-0.17, Math.round(dmg * 0.48), rad * 0.95, spd * 1.08, { vfx: 'wol_cosmic_star', color: '#fb7185' });
      fireBolt(0, Math.round(dmg * 0.58), rad * 1.1, spd * 1.14, { vfx: 'wol_cosmic_star', color: '#fb7185' });
      fireBolt(0.17, Math.round(dmg * 0.48), rad * 0.95, spd * 1.08, { vfx: 'wol_cosmic_star', color: '#fb7185' });
    } else {
      fireBolt(0, dmg, rad, spd * 1.06, { vfx: 'wol_cosmic_dart', color: '#fb7185' });
    }
  } else if (actor.id === 'mewtwo') {
    // WoL Mewtwo: Hits 1-2 = Telekinetic Razor Needles, Hit 3 = Piercing Mind Lance!
    if (isFinisher) {
      fireBolt(0, dmg, rad * 1.15, spd * 1.24, { pierce: true, vfx: 'wol_mind_lance', color: '#c084fc' });
    } else {
      fireBolt(0, dmg, rad * 1.05, spd * 1.08, { vfx: 'wol_psy_needle', color: '#c084fc', arcFlip: step === 1 ? -1 : 1 });
    }
  } else if (actor.id === 'blastoise') {
    // WoL Blastoise: Hits 1-2 = Crescent Aqua Arcs, Hit 3 = Surging Bubble Sphere (+ splash ring & organic pool!)
    if (isFinisher) {
      fireBolt(0, dmg, rad * 1.35, spd * 0.92, { vfx: 'wol_bubble_orb', color: '#38bdf8', splashFinisher: true });
    } else {
      fireBolt(0, dmg, rad * 1.15, spd * 1.06, { vfx: 'wol_aqua_arc', color: '#38bdf8', arcFlip: step === 1 ? -1 : 1 });
    }
  } else {
    // Crisp single elemental bolt
    fireBolt(0, dmg, rad, spd);
  }

  addAttackShake(isFinisher ? 3.4 : 1.5, ang);
  spawnParticles(sx, sy, m.color, isFinisher ? 8 : 4, 130);
  sound.shoot();
}

function performMove2(actor, target, isPlayer, isEmpowered = false) {
  if (!actor || actor.cd2 > 0 || actor.hp <= 0 || state.koSlowMo > 0 || actor.paraStun > 0) return;
  if (!canActorCastMove(actor, 'move2')) {
    if (actor.moveState === 'recovery' && (actor.stateTimer || 0) <= 0.18) {
      actor.inputBuffer = { action: 'move2', timer: 0.18 };
    }
    return;
  }
  if (!actor.boss) {
    beginMoveStartup(actor, 'standard', { kind: 'move2', target, isPlayer, isEmpowered, frameKey: 'standard' });
    return;
  }
  executeMove2Cast(actor, target, isPlayer, isEmpowered);
}

function executeMove2Cast(actor, target, isPlayer, isEmpowered = false) {
  const m = actor.move2;
  const empMult = isEmpowered ? 1.35 : 1.0;
  actor.cd2 = m.cd;
  actor.stealthBreakTimer = 1.6;
  actor.sprintTimer = 0;
  actor.isSprinting = false;
  if (actor.phasedInTerrain) { actor.phasedInTerrain = false; actor.phaseHideCd = 2.5; resolveFighterRockCollision(actor); }
  const baseAng = getAimAngle(actor, target, isPlayer);
  actor.faceAngle = baseAng;
  actor.facing = Math.cos(baseAng) >= 0 ? 1 : -1;
  setFighterAnim(actor, 'Charge', 0.26);

  // Mewtwo's Psychic: Telekinetic Pulse that PARRIES & REFLECTS enemy projectiles!
  if (m.kind === 'psychic_parry') {
    const parryRad = m.radius + (actor.isMega ? 38 : 0);
    sound.ult();
    state.slashes.push({
      x: actor.x, y: actor.y - 12, angle: 0,
      radius: parryRad, color: m.color, vfx: 'psychic_parry', life: 0.34, maxLife: 0.34, isRing: true
    });
    spawnParticles(actor.x, actor.y - 14, '#e879f9', 22, 210);

    let parriedCount = 0;
    state.projectiles.forEach(pr => {
      if (pr.ownerIsPlayer !== isPlayer) {
        const d = Math.hypot(pr.x - actor.x, pr.y - (actor.y - 12));
        if (d <= parryRad + pr.radius + 22) {
          parriedCount++;
          pr.ownerIsPlayer = isPlayer;
          const reflectAng = Math.atan2((target.y - 14) - pr.y, target.x - pr.x);
          const spd = Math.max(540, Math.hypot(pr.vx, pr.vy) * 1.45);
          pr.vx = Math.cos(reflectAng) * spd;
          pr.vy = Math.sin(reflectAng) * spd;
          pr.damage = Math.round(pr.damage * 1.4);
          pr.type = 'PSYCHIC';
          pr.color = '#e879f9';
          pr.heavy = true;
          pr.homing = true;
          pr.life = Math.max(pr.life, 1.5);
          spawnHitSpark(pr.x, pr.y, 'hit_super', 1.15, 0.26);
          spawnParticles(pr.x, pr.y, '#f0abfc', 14, 220);
        }
      }
    });

    if (parriedCount > 0) {
      state.hitstop = 0.08;
      state.shake = 12;
      actor.ultCharge = Math.min(100, actor.ultCharge + 15 * parriedCount);
      if (!actor.isMega) actor.megaCharge = Math.min(100, actor.megaCharge + 12 * parriedCount);
      actor.cd2 = m.cd * 0.45; // Rewarding parry cooldown refund!
      sound.hit(true);
      addPopup(actor.x, actor.y - 68, `🔮 PSYCHIC PARRY ×${parriedCount}!`, '#f0abfc', 1.1);
    }

    state.rocks.slice().forEach(rk => {
      if (Math.hypot(rk.x - actor.x, rk.y - actor.y) <= m.radius + rk.r) {
        damageRock(rk, 24, 'PSYCHIC', actor, isPlayer);
      }
    });

    if (Math.hypot(target.x - actor.x, target.y - actor.y) <= m.radius + 22) {
      applyDamage(actor, target, m.damage, m.type, isPlayer, true, false, false);
    }
    syncHUD();
    return;
  }

  // Rayquaza's Twister: Delta Stream cyclone that blows clouds, deflects shots & knocks back!
  if (m.kind === 'gust') {
    const rad = m.radius + (actor.isMega ? 35 : 0);
    sound.ult();
    state.slashes.push({
      x: actor.x, y: actor.y - 12, angle: 0,
      radius: rad, color: m.color, vfx: 'twister', life: 0.38, maxLife: 0.38, isRing: true
    });
    spawnParticles(actor.x, actor.y - 14, '#6ee7b7', 22, 240, 'leaf');
    state.clouds.forEach(cl => {
      if (Math.hypot(cl.x - actor.x, cl.y - actor.y) <= rad + 90) {
        cl.x = Math.max(60, Math.min(state.worldW - 60, cl.x + Math.cos(baseAng) * 140));
        cl.y = Math.max(60, Math.min(state.worldH - 60, cl.y + Math.sin(baseAng) * 140));
      }
    });
    state.projectiles.forEach(pr => {
      if (pr.ownerIsPlayer !== isPlayer && Math.hypot(pr.x - actor.x, pr.y - actor.y) <= rad + 30) {
        pr.vx = Math.cos(baseAng) * 420;
        pr.vy = Math.sin(baseAng) * 420;
      }
    });
    // Whip up Firestorm or Blizzard Tornado if Twister crosses burning or ice terrain!
    const tiC = getTileAt(actor.x + Math.cos(baseAng) * 60, actor.y + Math.sin(baseAng) * 60);
    const nearBurn = state.trees.some(tr => tr.burning > 0 && Math.hypot(tr.x - actor.x, tr.y - actor.y) < rad + 60) || (tiC && tiC.tile.kind === 'burning');
    const nearIce = tiC && tiC.tile.kind === 'ice';
    if (nearBurn) {
      spawnVortex(actor.x + Math.cos(baseAng) * 55, actor.y + Math.sin(baseAng) * 55, 'firestorm', isPlayer, Math.cos(baseAng) * 115, Math.sin(baseAng) * 115);
      recordReaction(actor.x, actor.y - 20, '🔥 FIRESTORM!', '#fb923c');
    } else if (nearIce) {
      spawnVortex(actor.x + Math.cos(baseAng) * 55, actor.y + Math.sin(baseAng) * 55, 'blizzard', isPlayer, Math.cos(baseAng) * 115, Math.sin(baseAng) * 115);
      recordReaction(actor.x, actor.y - 20, '❄️ BLIZZARD VORTEX!', '#67e8f9');
    }
    if (Math.hypot(target.x - actor.x, target.y - actor.y) <= rad + 20) {
      applyDamage(actor, target, m.damage, m.type, isPlayer, true, false, false);
    }
    return;
  }

  // Weavile's Ice Beam: Always focuses directly on enemy & widens for epic Beam Clashes!
  if (m.kind === 'ice_beam') {
    const lockAng = target ? Math.atan2((target.y - 14) - (actor.y - 14), target.x - actor.x) : baseAng;
    fireBeamWithRicochet(actor, target, isPlayer, lockAng, {
      name: m.name, type: 'ICE', damage: Math.round(m.damage * empMult), color: '#06b6d4', core: '#ecfeff', len: 360, width: 34, vfx: 'ice_beam'
    });
    return;
  }

  // Greninja's Water Shuriken & Dragapult's Dragon Darts!
  if (m.kind === 'shuriken_burst') {
    sound.shoot();
    const cnt = (actor.isMega ? (m.count === 2 ? 4 : 5) : (m.count || 3)) + (isEmpowered ? 2 : 0);
    for (let i = 0; i < cnt; i++) {
      const spread = (i - (cnt - 1) / 2) * 0.12;
      const ang = baseAng + spread;
      state.projectiles.push({
        ownerIsPlayer: isPlayer, vfx: m.vfx, elev: getElevAt(actor.x, actor.y),
        homing: !!m.homing,
        x: actor.x + Math.cos(ang) * 26, y: actor.y - 14 + Math.sin(ang) * 18,
        vx: Math.cos(ang) * m.speed, vy: Math.sin(ang) * m.speed,
        radius: m.radius + (isEmpowered ? 4 : 0), damage: Math.round(m.damage * empMult), type: m.type, color: m.color, life: 1.2, heavy: isEmpowered
      });
    }
    spawnParticles(actor.x + Math.cos(baseAng) * 22, actor.y - 14, m.color || '#38bdf8', 10, 150);
    return;
  }

  if (m.kind === 'lightning') {
    sound.zap();
    const voltExt = state.arenaKey === 'volt_spire' ? 1.25 : 1.0;
    const maxBolt = Math.round(350 * voltExt);
    const dist = Math.min(maxBolt, Math.hypot(target.x - actor.x, target.y - actor.y) + 40);
    const endX = actor.x + Math.cos(baseAng) * dist;
    const endY = actor.y - 14 + Math.sin(baseAng) * dist;
    state.beams.push({
      x1: actor.x, y1: actor.y - 16, x2: endX, y2: endY,
      color: m.color, vfx: 'thunderbolt', life: 0.24, maxLife: 0.24
    });
    applyElementToTerrain(endX, endY, 'ELECTRIC', isPlayer, 52);
    applyElementToTerrain((actor.x + endX) / 2, (actor.y + endY) / 2, 'ELECTRIC', isPlayer, 48);
    state.rocks.slice().forEach(rk => {
      if (Math.hypot(rk.x - endX, rk.y - endY) <= rk.r + 48) {
        damageRock(rk, 12, 'ELECTRIC', actor, isPlayer);
      }
    });
    spawnParticles(endX, endY, '#facc15', 18, 220);
    // Hit check along beam direction
    const toTargetAng = Math.atan2(target.y - actor.y, target.x - actor.x);
    let angDiff = Math.abs(toTargetAng - baseAng);
    if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
    if (Math.hypot(target.x - actor.x, target.y - actor.y) <= 360 && angDiff < 0.42) {
      applyDamage(actor, target, m.damage, m.type, isPlayer, false);
    }
    return;
  }

  if (m.kind === 'quake') {
    sound.ult();
    state.shake = 11;
    state.slashes.push({
      x: actor.x, y: actor.y, angle: 0,
      radius: m.radius, color: m.color, vfx: 'earthquake', life: 0.38, maxLife: 0.38, isRing: true
    });
    spawnParticles(actor.x, actor.y, '#f59e0b', 22, 220);
    state.rocks.slice().forEach(rk => {
      if (Math.hypot(rk.x - actor.x, rk.y - actor.y) <= m.radius + rk.r) {
        damageRock(rk, 35, 'DRAGON', actor, isPlayer);
      }
    });
    if (Math.hypot(target.x - actor.x, target.y - actor.y) <= m.radius + 20) {
      applyDamage(actor, target, m.damage, m.type, isPlayer, true);
    }
    triggerFallingIcicles(actor.x, actor.y, isPlayer);
    triggerCliffRockslide(actor.x, actor.y, isPlayer);
    if (typeof carveCrater === 'function') carveCrater(actor.x, actor.y, 1.8, 'rubble');
    return;
  }

  if (m.kind === 'beam') {
    sound.shoot();
    const lockAng = getAimAngle(actor, target, isPlayer);
    actor.faceAngle = lockAng;
    actor.facing = Math.cos(lockAng) >= 0 ? 1 : -1;
    const origB = getCastOrigin(actor, lockAng, 'beam');
    const x1 = origB.x;
    const y1 = origB.y;
    const isBlastoise = actor.id === 'blastoise';
    const beamLen = isBlastoise ? 420 : 350;
    const beamObj = {
      ownerIsPlayer: isPlayer,
      x1, y1,
      x2: x1 + Math.cos(lockAng) * 32,
      y2: y1 + Math.sin(lockAng) * 32,
      angle: lockAng,
      curLen: 32,
      maxLen: beamLen,
      speed: isBlastoise ? 740 : 1200,
      color: m.color || '#0ea5e9',
      core: '#f0f9ff',
      vfx: isBlastoise ? 'wol_hydro_pump' : 'hydro_pump',
      expanding: isBlastoise,
      startWidth: isBlastoise ? 22 : 36,
      width: isBlastoise ? 56 : 36,
      damage: Math.round((m.damage || 22) * empMult),
      type: m.type || 'WATER',
      hitDone: false,
      ricocheted: false,
      paintStep: 0,
      life: isBlastoise ? 0.56 : 0.44,
      maxLife: isBlastoise ? 0.56 : 0.44
    };
    const rivalBeam = state.beams.find(b => b.ownerIsPlayer !== isPlayer && b.life > 0.12 && (b.vfx === 'qcf_beam' || b.vfx === 'ice_beam' || b.vfx === 'hydro_pump' || b.vfx === 'wol_hydro_pump' || b.vfx === 'wol_hydro_cannon'));
    if (rivalBeam) {
      startBeamClash(beamObj, rivalBeam);
      return;
    }
    state.beams.push(beamObj);
    // Blastoise Hydro Pump recoil + Rapid Spin combo hook!
    if (isBlastoise) {
      const nowSec = performance.now() / 1000;
      actor.lastHydroPumpAt = nowSec;
      if (nowSec - (actor.lastRapidSpinAt || 0) <= 0.95) {
        triggerHydroSpinCombo(actor, target, isPlayer);
      }
      if (actor.statuses.root <= 0) {
        actor.kbVx = -Math.cos(lockAng) * 195;
        actor.kbVy = -Math.sin(lockAng) * 195;
        spawnParticles(x1, y1, '#f0f9ff', 8, 170);
      }
    }
    addAttackShake(4.4, lockAng);
    return;
  }

  const blazeBoost = (actor.id === 'charizard' && actor.hp < actor.maxHp * 0.4);
  const auraRatio = actor.id === 'lucario' ? (1 - actor.hp / actor.maxHp) : 0;
  const count = m.kind === 'cone' ? (m.count + (blazeBoost ? 2 : 0) + (isEmpowered ? 2 : 0)) : 1;
  const orig2 = getCastOrigin(actor, baseAng, m.kind === 'cone' ? 'cone' : 'basic');
  const projVfx = (actor.id === 'charizard' && m.kind === 'cone')
    ? 'wol_flame_arc'
    : (actor.id === 'deoxys' && m.kind === 'projectile' ? 'wol_cosmic_orb' : m.vfx);
  sound.shoot();
  addAttackShake(3.8, baseAng);
  for (let i = 0; i < count; i++) {
    const spread = count === 1 ? 0 : (i - (count - 1) / 2) * (blazeBoost ? 0.16 : 0.14);
    const ang = baseAng + spread;
    state.projectiles.push({
      ownerIsPlayer: isPlayer,
      vfx: projVfx,
      elev: getElevAt(actor.x, actor.y),
      homing: !!m.homing,
      homingRate: m.homing ? 3.4 : 0,
      softHoming: m.homing ? 0 : (m.kind === 'cone' ? 1.15 : 1.85),
      leavesPool: !!m.leavesPool,
      phaseRocks: !!m.phaseRocks,
      x: orig2.x + Math.cos(ang) * 8,
      y: orig2.y + Math.sin(ang) * 6,
      vx: Math.cos(ang) * m.speed,
      vy: Math.sin(ang) * m.speed,
      radius: Math.round(m.radius * (1 + auraRatio * 0.45)) + (isEmpowered ? 5 : 0),
      damage: Math.round(m.damage * empMult),
      type: m.type,
      color: m.color,
      heavy: true,
      life: m.kind === 'cone' ? 0.85 : 1.9
    });
  }
  spawnParticles(orig2.x, orig2.y, m.color, 10, 130);
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function startBeamClash(b1, b2) {
  if (state.beamClash) return;
  const pBeam = b1.ownerIsPlayer ? b1 : b2;
  const eBeam = b1.ownerIsPlayer ? b2 : b1;
  const p = activePlayer(), e = activeEnemy();
  const angPE = Math.atan2(e.y - p.y, e.x - p.x);
  const pOrig = (typeof getCastOrigin === 'function') ? getCastOrigin(p, angPE, 'ult') : { x: p.x, y: p.y - 14 };
  const eOrig = (typeof getCastOrigin === 'function') ? getCastOrigin(e, angPE + Math.PI, 'ult') : { x: e.x, y: e.y - 14 };
  if (p) { p.moveState = 'idle'; p.stateTimer = 0; p.pendingCast = null; }
  state.bossTelegraphs = [];
  state.beamClash = {
    x: (pOrig.x + eOrig.x) * 0.5,
    y: (pOrig.y + eOrig.y) * 0.5,
    pColor: pBeam.color || '#38bdf8',
    eColor: eBeam.color || '#f97316',
    pDmg: pBeam.damage || 28,
    eDmg: eBeam.damage || 28,
    pType: pBeam.type || p.type,
    eType: eBeam.type || e.type,
    progress: 0.5,
    timer: 2.3
  };
  state.beams = [];
  state.shake = 16;
  state.flashAlpha = 0.55;
  state.flashColor = '#ffffff';
  sound.ult();
  showBanner('⚡ BEAM CLASH! MASH [J / K / CLICK]!', 1100);
  if (typeof triggerRivalCallout === 'function') triggerRivalCallout('clash');
}

function fireBeamWithRicochet(actor, target, isPlayer, baseAng, cfg) {
  sound.shoot();
  const thb = (target && target.hp > 0) ? getFighterHitbox(target) : null;
  const ahb = getFighterHitbox(actor);
  // Always lock beams directly onto the enemy's hitbox center so flying/tall sprites align seamlessly!
  const lockAng = thb
    ? Math.atan2(thb.y - ahb.y, thb.x - ahb.x)
    : baseAng;
  actor.faceAngle = lockAng;
  actor.facing = Math.cos(lockAng) >= 0 ? 1 : -1;
  const orig = getCastOrigin(actor, lockAng, 'ult');
  const perpX = -Math.sin(lockAng) * (cfg.lateralOffset || 0);
  const perpY = Math.cos(lockAng) * (cfg.lateralOffset || 0);
  const x1 = orig.x + perpX;
  const y1 = orig.y + perpY;
  const actorElev = getElevAt(actor.x, actor.y);
  const voltBeamExt = (state.arenaKey === 'volt_spire' && cfg.type === 'ELECTRIC') ? 1.25 : 1.0;
  const maxLen = cfg.len * (actorElev > 0 ? 1.18 : 1.0) * voltBeamExt;

  // Wide extending beam locked onto enemy so opposing beams meet head-on!
  const beamObj = {
    ownerIsPlayer: isPlayer,
    x1, y1,
    x2: x1 + Math.cos(lockAng) * 28,
    y2: y1 + Math.sin(lockAng) * 28,
    angle: lockAng,
    curLen: 28,
    maxLen,
    speed: cfg.speed || 780,
    color: cfg.color,
    core: cfg.core || '#ffffff',
    vfx: cfg.vfx || 'qcf_beam',
    expanding: !!cfg.expanding,
    startWidth: cfg.startWidth || cfg.width || 46,
    width: cfg.width || 46,
    damage: cfg.damage,
    type: cfg.type,
    phaseRocks: !!cfg.phaseRocks,
    hitDone: false,
    ricocheted: false,
    paintStep: 0,
    life: cfg.life || 0.96,
    maxLife: cfg.life || 0.96
  };

  // Immediate clash check if rival already has an active beam!
  const rivalBeam = state.beams.find(b => b.ownerIsPlayer !== isPlayer && b.life > 0.12 && (b.vfx === 'qcf_beam' || b.vfx === 'ice_beam' || b.vfx === 'hydro_pump' || b.vfx === 'wol_hydro_pump' || b.vfx === 'wol_hydro_cannon'));
  if (rivalBeam) {
    startBeamClash(beamObj, rivalBeam);
    return;
  }

  state.beams.push(beamObj);
  triggerCliffRockslide(actor.x, actor.y, isPlayer);
}

function performQcfBeam(actor, target, isPlayer) {
  if (!actor || actor.cd2 > 0 || actor.hp <= 0 || actor.beamCast || state.beamClash || state.koSlowMo > 0 || actor.paraStun > 0) return;
  const q = actor.qcf;
  if (!q) { performMove2(actor, target, isPlayer); return; }
  actor.cd2 = Math.max(1.85, actor.move2.cd * 1.15);
  actor.stealthBreakTimer = 1.8;
  const baseAng = (target && target.hp > 0)
    ? Math.atan2((target.y - 14) - (actor.y - 14), target.x - actor.x)
    : getAimAngle(actor, target, isPlayer);
  actor.faceAngle = baseAng;
  actor.facing = Math.cos(baseAng) >= 0 ? 1 : -1;
  setFighterAnim(actor, 'Charge', 0.42);
  shiftWeatherFromElement(q.type, 2.4);

  // 0.35s cast wind-up animation locked onto enemy so counter-beams collide seamlessly!
  const qcfDmg = (isPlayer && state.trainerId === 'red') ? Math.round(q.damage * 1.12) : q.damage;
  actor.beamCast = {
    timer: 0.35,
    maxTimer: 0.35,
    angle: baseAng,
    isPlayer,
    cfg: { ...q, damage: qcfDmg, vfx: 'qcf_beam', width: actor.isMega ? 58 : 46 }
  };
  sound.tone(440, 0.12, 'triangle', 0.08);
  addPopup(actor.x, actor.y - 62, `⚡ ${q.name.toUpperCase()}!`, q.color, 0.92);
  syncHUD();
}

function performDash(actor, dx, dy) {
  if (actor.hp <= 0 || state.koSlowMo > 0 || actor.statuses.root > 0 || actor.paraStun > 0) return;
  if (state.intro && state.intro.active) return;
  // Tekken Startup Commitment: cannot dash-cancel out of Startup frames (only out of Recovery!)
  if (!actor.boss && actor.moveState === 'startup') return;
  if (!actor.boss && actor.moveState === 'recovery') {
    // On-Character Dash-Cancel Flash!
    state.slashes.push({ x: actor.x, y: actor.y + 4, angle: 0, radius: 38, color: '#f8fafc', vfx: 'blink', life: 0.18, maxLife: 0.18, isRing: true });
  }
  if (actor.id === 'deoxys') actor.deoxysTempoTimer = 0.65;
  if (actor.maxDashCharges > 1) {
    if (actor.dashCharges <= 0) return;
  } else if (actor.cdDash > 0) {
    return;
  }

  const isPlayer = actor === activePlayer();
  const target = isPlayer ? activeEnemy() : activePlayer();
  const inHaunted = actor.type === 'GHOST' && state.clouds.some(cl => cl.kind === 'haunted' && Math.hypot(cl.x - actor.x, cl.y - actor.y) <= cl.r + 20);
  const baseCd = actor.dashCd || 1.05;
  const finalCd = inHaunted ? Math.min(0.45, baseCd * 0.5) : baseCd;

  if (actor.maxDashCharges > 1) {
    actor.dashCharges -= 1;
    if (actor.cdDash <= 0) actor.cdDash = finalCd;
  } else {
    actor.cdDash = finalCd;
  }

  // Dash-cancel spell recovery cleanly (Wizard of Legend fluidity!)
  if (actor.moveState === 'recovery' || actor.moveState === 'active') {
    actor.moveState = 'idle';
    actor.stateTimer = 0;
    actor.pendingCast = null;
  }
  if (actor.cd1 > 0.08) actor.cd1 *= 0.72;
  actor.animLock = 0;
  actor.lungeTimer = 0;
  actor.lungeVx = 0;
  actor.lungeVy = 0;
  actor.activeSwing = null;
  actor.guarding = false;
  actor.chargingHeavy = false;
  actor.heavyChargeTimer = 0;
  actor.perfectDodgedThisDash = false;
  actor.dashFlying = false;
  actor.dashArmored = false;
  actor.dashRam = false;
  actor.dashHitDone = false;

  const len = Math.hypot(dx, dy);
  const dirX = len > 0.1 ? dx / len : actor.facing;
  const dirY = len > 0.1 ? dy / len : 0;
  actor.faceAngle = Math.atan2(dirY, dirX);
  if (Math.abs(dirX) > 0.1) actor.facing = dirX > 0 ? 1 : -1;

  const startX = actor.x;
  const startY = actor.y;
  const trailCol = (TYPE_COLORS[actor.type] && TYPE_COLORS[actor.type].hex) || '#38bdf8';

  // ---- TELEPORT / BLINK DASHES (Gengar, Mewtwo, Pikachu) ----
  if (actor.id === 'gengar' || actor.id === 'mewtwo' || actor.id === 'pikachu') {
    const blinkDist = actor.id === 'mewtwo' ? 205 : (actor.id === 'pikachu' ? 190 : 175);
    actor.iframe = 0.28;
    actor.dashTimer = 0.08;
    actor.dashVx = 0;
    actor.dashVy = 0;

    // Departure ring & afterimage
    state.afterimages.push({
      x: startX, y: startY, dex: actor.dex, faceAngle: actor.faceAngle, facing: actor.facing,
      animState: actor.animState, animTime: actor.animTime, color: trailCol, life: 0.36, maxLife: 0.36
    });
    state.slashes.push({
      x: startX, y: startY - 12, angle: 0, radius: 46, color: trailCol, vfx: 'blink', life: 0.24, maxLife: 0.24, isRing: true
    });

    actor.x = Math.max(44, Math.min(state.worldW - 44, startX + dirX * blinkDist));
    actor.y = Math.max(52, Math.min(state.worldH - 40, startY + dirY * blinkDist));
    resolveFighterRockCollision(actor);

    // Arrival ring
    state.slashes.push({
      x: actor.x, y: actor.y - 12, angle: 0, radius: 48, color: trailCol, vfx: 'blink', life: 0.26, maxLife: 0.26, isRing: true
    });
    spawnParticles(startX, startY - 12, trailCol, 12, 160);
    spawnParticles(actor.x, actor.y - 12, trailCol, 14, 180);

    if (actor.id === 'gengar') {
      sound.dash();
      // Cursed burst left behind at origin!
      if (target && target.hp > 0 && Math.hypot(target.x - startX, target.y - startY) <= 78) {
        applyStatus(target, 'poison', 3.5);
        applyDamage(actor, target, 10, 'GHOST', isPlayer, false, false, false);
      }
    } else if (actor.id === 'pikachu') {
      sound.zap();
      state.beams.push({
        x1: startX, y1: startY - 14, x2: actor.x, y2: actor.y - 14,
        color: '#facc15', vfx: 'thunderbolt', life: 0.22, maxLife: 0.22
      });
      // Electrify water along Volt Zip path + zap rival if crossed
      for (let s = 0.25; s <= 1.0; s += 0.25) {
        const px = startX + (actor.x - startX) * s;
        const py = startY + (actor.y - startY) * s;
        applyElementToTerrain(px, py, 'ELECTRIC', isPlayer, 28);
        if (target && target.hp > 0 && !actor.dashHitDone && Math.hypot(target.x - px, target.y - py) <= 44) {
          actor.dashHitDone = true;
          applyDamage(actor, target, 11, 'ELECTRIC', isPlayer, false, false, false);
        }
      }
    } else {
      // Mewtwo Teleport
      sound.dash();
      addPopup(actor.x, actor.y - 54, 'TELEPORT', '#f0abfc', 0.72);
    }
    syncHUD();
    return;
  }

  // ---- MOMENTUM DASHES (Sceptile, Charizard, Blastoise, Lucario, Blaziken, Garchomp) ----
  const isHeavyDash = !!(actor.isHeavy || actor.style === 'juggernaut' || actor.id === 'blastoise');
  const spdRatio = isHeavyDash ? Math.max(0.82, actor.speed / 235) : (actor.speed / 235);
  actor.dashTimer = actor.id === 'blaziken' ? 0.14 : (0.16 + 0.055 * spdRatio);
  actor.iframe = actor.dashTimer + 0.11;
  actor.afterimageTick = 0;

  if (actor.id === 'sceptile') actor.postDashBuff = 0.70;
  if (actor.id === 'charizard' || actor.id === 'rayquaza') actor.dashFlying = true;
  if (actor.id === 'greninja') {
    spawnParticles(startX, startY - 12, '#cbd5e1', 14, 150);
    state.afterimages.push({
      x: startX, y: startY, dex: actor.dex, faceAngle: actor.faceAngle, facing: actor.facing,
      animState: 'Attack', animTime: 0, color: '#38bdf8', life: 0.55, maxLife: 0.55
    });
  }
  if (actor.id === 'weavile') {
    applyElementToTerrain(startX, startY, 'ICE', isPlayer, 30);
  }
  if (actor.id === 'blastoise') {
    actor.dashArmored = true;
    actor.dashRam = true;
    actor.dashRamPhysical = true; // Physical NORMAL-type Rapid Spin bypasses Water resistance!
    const nowSec = performance.now() / 1000;
    actor.lastRapidSpinAt = nowSec;
    if (nowSec - (actor.lastHydroPumpAt || 0) <= 1.45) {
      const opp = isPlayer ? activeEnemy() : activePlayer();
      triggerHydroSpinCombo(actor, opp, isPlayer);
    }
    // Rapid Spin clears nearby toxic hazards!
    state.hazards = state.hazards.filter(hz => Math.hypot(hz.x - actor.x, hz.y - actor.y) > 95);
  }
  if (actor.id === 'garchomp') {
    actor.dashArmored = true;
    actor.dashRam = true;
  }
  if (actor.id === 'lucario') {
    actor.parryWindow = 0.26;
    state.slashes.push({
      x: actor.x, y: actor.y - 12, angle: 0, radius: 52, color: '#38bdf8', vfx: 'aura_parry', life: 0.24, maxLife: 0.24, isRing: true
    });
  }
  if (actor.id === 'blaziken') {
    applyElementToTerrain(startX, startY, 'FIRE', isPlayer, 28);
  }

  // Cliff-Edge Leap Boost + Ionized Gale (+28% dash reach!)
  const highLeap = getElevAt(actor.x, actor.y) > 0;
  const galeBoost = (state.weather && state.weather.kind === 'delta_wind') ? 1.28 : 1.0;
  const dashSpd = (actor.id === 'garchomp' ? 620 : 560) * Math.pow(spdRatio, 1.25) * (highLeap ? 1.22 : 1.0) * galeBoost;
  if (highLeap) {
    actor.dashTimer += 0.05;
    addPopup(actor.x, actor.y - 54, '🌪️ CLIFF LEAP!', '#a5f3fc', 0.82);
  }
  actor.dashVx = dirX * dashSpd;
  actor.dashVy = dirY * dashSpd;
  sound.dash();
  spawnParticles(actor.x, actor.y - 12, trailCol, 12, 160);
  syncHUD();
}

function toggleTrainingMega(actor, isPlayer = true) {
  if (!actor || actor.hp <= 0) return;
  const mega = actor.mega || { name: `Mega ${actor.name}`, type: actor.baseType, aura: '#f0abfc' };
  if (actor.id === 'pikachu') {
    // Cycle Pikachu: Base -> Pikachu Libre (Mega) -> Gigantamax Pikachu -> Base
    if (!actor.isMega) {
      actor.isMega = true; actor.isDynamax = false; actor.megaTimer = actor.megaDuration || 14; actor.type = mega.type || actor.baseType;
      addPopup(actor.x, actor.y - 62, '🧬 PIKACHU LIBRE!', '#fde047', 0.95);
    } else if (!actor.isDynamax) {
      actor.isMega = true; actor.isDynamax = true; actor.megaTimer = actor.megaDuration || 14; actor.type = 'ELECTRIC';
      addPopup(actor.x, actor.y - 68, '⚡ GIGANTAMAX PIKACHU!', '#f43f5e', 1.0);
    } else {
      actor.isMega = false; actor.isDynamax = false; actor.megaTimer = 0; actor.type = actor.baseType;
      addPopup(actor.x, actor.y - 58, 'BASE FORM', '#cbd5e1', 0.85);
    }
  } else {
    actor.isMega = !actor.isMega;
    actor.isDynamax = false;
    actor.megaTimer = actor.isMega ? (actor.megaDuration || 14) : 0;
    actor.type = actor.isMega ? (mega.type || actor.baseType) : actor.baseType;
    addPopup(actor.x, actor.y - 62, actor.isMega ? `🧬 ${mega.name.toUpperCase()}!` : 'BASE FORM', actor.isMega ? (mega.aura || '#f0abfc') : '#cbd5e1', 0.92);
  }
  spawnParticles(actor.x, actor.y - 16, actor.isDynamax ? '#f43f5e' : (mega.aura || '#f0abfc'), 18, 220);
  sound.tone(actor.isMega ? 880 : 420, 0.09, 'triangle', 0.08);
  if (typeof syncTrainingBar === 'function') syncTrainingBar();
  syncHUD();
}

function performMegaEvolution(actor, target, isPlayer) {
  if (!actor || actor.hp <= 0 || actor.isMega || actor.megaCharge < 100 || state.koSlowMo > 0) return;
  const mega = actor.mega || { name: `Mega ${actor.name}`, type: actor.type, aura: '#f0abfc' };
  // Phase 8: Ash empowers Pikachu to Dynamax / Gigantamax Pikachu!
  const doDynamax = !!(actor.canDynamax && actor.id === 'pikachu');
  actor.isMega = true;
  actor.isDynamax = doDynamax;
  actor.megaCharge = 0;
  actor.megaTimer = actor.megaDuration || 14;
  actor.type = doDynamax ? 'ELECTRIC' : (mega.type || actor.baseType);
  actor.iframe = 0.65;
  actor.cd1 = 0;
  actor.cd2 = 0;
  actor.cdDash = 0;
  actor.dashCharges = actor.maxDashCharges;
  if (actor.id === 'blaziken') { actor.speedBoostStacks = 3; actor.speedBoostTimer = 6.0; }

  // Heal +20% max HP on Mega Evolution (+40% on Dynamax Pikachu!)
  const heal = Math.round(actor.maxHp * (doDynamax ? 0.40 : 0.20));
  actor.hp = Math.min(actor.maxHp, actor.hp + heal);

  state.flashAlpha = 0.72;
  state.flashColor = doDynamax ? '#f43f5e' : (mega.aura || '#f0abfc');
  state.shake = 16;
  state.hitstop = 0.11;
  setFighterAnim(actor, 'Charge', 0.45);
  sound.ult();
  showBanner(doDynamax ? '⚡ GIGANTAMAX PIKACHU!' : `🧬 ${mega.name.toUpperCase()}!`, 1150);
  if (typeof triggerSidelineCheer === 'function') triggerSidelineCheer(isPlayer, '✨');
  if (typeof scatterAmbientPokemon === 'function') scatterAmbientPokemon(actor.x, actor.y, 280);
  if (!isPlayer && typeof triggerRivalCallout === 'function') triggerRivalCallout('mega');
  addPopup(actor.x, actor.y - 62, `+${heal} HP`, '#4ade80', 0.95);

  // Prismatic DNA burst rings + shockwave pushback
  state.slashes.push({
    x: actor.x, y: actor.y - 14, angle: 0,
    radius: 155, color: '#f0abfc', vfx: 'mega_burst', life: 0.48, maxLife: 0.48, isRing: true
  });
  state.slashes.push({
    x: actor.x, y: actor.y - 14, angle: 0,
    radius: 105, color: '#38bdf8', vfx: 'mega_burst', life: 0.36, maxLife: 0.36, isRing: true
  });
  spawnHitSpark(actor.x, actor.y - 16, 'explosion', 1.75, 0.42);
  spawnParticles(actor.x, actor.y - 16, '#f0abfc', 22, 270);
  spawnParticles(actor.x, actor.y - 16, '#38bdf8', 18, 250);

  if (target && target.hp > 0) {
    const dx = target.x - actor.x;
    const dy = target.y - actor.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist <= 155) {
      target.kbVx = (dx / dist) * 340;
      target.kbVy = (dy / dist) * 340;
    }
  }
  syncHUD();
}

function evolveFighterStage(f, stepDelta = 1) {
  const line = (typeof EVOLUTION_LINES !== 'undefined') ? EVOLUTION_LINES[f.id] : null;
  if (!line || line.length <= 1) return false;
  const curStage = (typeof f.evoStage === 'number') ? f.evoStage : (line.length - 1);
  const nextStage = Math.max(0, Math.min(line.length - 1, curStage + stepDelta));
  if (nextStage === curStage) return false;
  f.evoStage = nextStage;
  const st = line[nextStage];
  f.dex = st.dex;
  f.displayName = st.name;
  loadPmdSpritesForDex(f.dex);
  if (stepDelta > 0) {
    const heal = Math.round(f.maxHp * 0.15);
    f.hp = Math.min(f.maxHp, f.hp + heal);
    state.flashAlpha = 0.52;
    state.flashColor = '#ffffff';
    spawnParticles(f.x, f.y - 16, '#fde047', 24, 240);
    sound.ult();
    addPopup(f.x, f.y - 68, `✨ EVOLVED → ${st.name.toUpperCase()}!`, '#fde047', 1.05);
  }
  loadActiveSprites();
  syncHUD();
  return true;
}

function findFusionPartner(actor, isPlayer) {
  const squad = isPlayer ? state.playerSquad : state.enemySquad;
  const activeIdx = isPlayer ? state.playerIdx : state.enemyIdx;
  if (!squad || squad.length <= 1 || typeof FUSION_ULTIMATES === 'undefined') return null;
  for (let i = 0; i < squad.length; i++) {
    if (i === activeIdx || squad[i].hp <= 0) continue;
    const partner = squad[i];
    const match = FUSION_ULTIMATES.find(fu =>
      (fu.a.includes(actor.type) && fu.b.includes(partner.type)) ||
      (fu.b.includes(actor.type) && fu.a.includes(partner.type))
    );
    if (match) return { partner, fusion: match };
  }
  return null;
}

function performQuickAssist(isPlayer = true) {
  const squad = isPlayer ? state.playerSquad : state.enemySquad;
  const activeIdx = isPlayer ? state.playerIdx : state.enemyIdx;
  const actor = isPlayer ? activePlayer() : activeEnemy();
  const target = isPlayer ? activeEnemy() : activePlayer();
  if (!actor || !target || squad.length <= 1 || !state.running || state.paused || state.gameOver || state.koSlowMo > 0) return;
  if (isPlayer && state.assistCd > 0 && state.mode !== 'training') return;

  const partnerIdx = squad.findIndex((f, i) => i !== activeIdx && f.hp > 0);
  if (partnerIdx === -1) {
    if (isPlayer) showToast('No healthy bench partner for Assist!');
    return;
  }
  const partner = squad[partnerIdx];
  if (isPlayer) state.assistCd = state.mode === 'training' ? 0 : 5.5;

  const ang = Math.atan2(target.y - actor.y, target.x - actor.x);
  const ax = Math.max(52, Math.min(state.worldW - 52, actor.x + Math.cos(ang - 0.6) * 58));
  const ay = Math.max(56, Math.min(state.worldH - 44, actor.y + Math.sin(ang - 0.6) * 58));
  loadPmdSpritesForDex(partner.dex);
  state.activeAssists.push({
    dex: partner.dex, name: partner.displayName || partner.name,
    x: ax, y: ay, faceAngle: ang, facing: Math.cos(ang) >= 0 ? 1 : -1,
    color: (TYPE_COLORS[partner.type] && TYPE_COLORS[partner.type].hex) || '#38bdf8',
    life: 0.72, maxLife: 0.72
  });
  spawnParticles(ax, ay - 14, partner.color || '#38bdf8', 16, 190);
  sound.dash();
  addPopup(ax, ay - 56, `🤝 ASSIST: ${(partner.displayName || partner.name).toUpperCase()}!`, '#67e8f9', 0.92);

  // Fire partner's signature Assist Attack!
  const pm = partner.move2;
  if (pm.kind === 'psychic_parry') {
    state.projectiles.forEach(pr => {
      if (pr.ownerIsPlayer !== isPlayer && Math.hypot(pr.x - ax, pr.y - ay) < 160) {
        pr.ownerIsPlayer = isPlayer;
        pr.vx = -pr.vx * 1.3; pr.vy = -pr.vy * 1.3;
      }
    });
    state.slashes.push({ x: ax, y: ay - 12, angle: 0, radius: 135, color: '#e879f9', vfx: 'psychic_parry', life: 0.34, maxLife: 0.34, isRing: true });
  } else {
    const pAng = Math.atan2((target.y - 14) - (ay - 14), target.x - ax);
    state.projectiles.push({
      ownerIsPlayer: isPlayer, vfx: pm.vfx || 'aura_sphere', elev: getElevAt(ax, ay),
      homing: true, x: ax, y: ay - 14,
      vx: Math.cos(pAng) * 520, vy: Math.sin(pAng) * 520,
      radius: 16, damage: Math.round((pm.damage || 18) * 0.9), type: partner.type,
      color: (TYPE_COLORS[partner.type] && TYPE_COLORS[partner.type].hex) || '#38bdf8', life: 1.5, heavy: false
    });
  }
  syncHUD();
}

function performFusionUltimate(actor, partner, fusion, target, isPlayer) {
  actor.ultCharge = 0;
  actor.stealthBreakTimer = 2.0;
  state.flashAlpha = 0.78;
  state.flashColor = fusion.color;
  state.shake = 20;
  state.hitstop = 0.13;
  state.camZoomPulse = 0.075;
  setFighterAnim(actor, 'Attack', 0.5);
  sound.ult();
  if (fusion.weather) {
    state.weather.kind = fusion.weather;
    state.weather.timer = 18;
    state.weather.intensity = 0.9;
  }
  showBanner(`⚡ FUSION: ${fusion.name}!`, 1350);

  // Summon partner visually beside active fighter!
  const ang = Math.atan2(target.y - actor.y, target.x - actor.x);
  const px = Math.max(52, Math.min(state.worldW - 52, actor.x - Math.sin(ang) * 54));
  const py = Math.max(56, Math.min(state.worldH - 44, actor.y + Math.cos(ang) * 54));
  loadPmdSpritesForDex(partner.dex);
  state.activeAssists.push({
    dex: partner.dex, name: partner.displayName || partner.name,
    x: px, y: py, faceAngle: ang, facing: Math.cos(ang) >= 0 ? 1 : -1,
    color: fusion.sec, life: 1.05, maxLife: 1.05
  });

  state.slashes.push({ x: actor.x, y: actor.y - 14, angle: 0, radius: fusion.radius, color: fusion.color, vfx: 'mega_burst', life: 0.55, maxLife: 0.55, isRing: true });
  state.slashes.push({ x: px, y: py - 14, angle: 0, radius: fusion.radius * 0.85, color: fusion.sec, vfx: 'mega_burst', life: 0.5, maxLife: 0.5, isRing: true });
  spawnHitSpark(target.x, target.y - 16, 'explosion', 2.0, 0.45);
  spawnParticles(actor.x, actor.y - 14, fusion.color, 30, 320);
  spawnParticles(px, py - 14, fusion.sec, 28, 300);
  applyElementToTerrain(target.x, target.y, actor.type, isPlayer, 110);

  if (fusion.healPct) {
    const squad = isPlayer ? state.playerSquad : state.enemySquad;
    squad.forEach(m => { if (m.hp > 0) m.hp = Math.min(m.maxHp, m.hp + Math.round(m.maxHp * fusion.healPct)); });
    addPopup(actor.x, actor.y - 68, '✨ TEAM HEAL +15%!', '#f472b6', 0.95);
  }
  if (fusion.crater && typeof carveCrater === 'function') carveCrater(target.x, target.y, 2.2, 'rubble');
  if (fusion.status && target.hp > 0) applyStatus(target, fusion.status, 4.5);

  // Guaranteed dual-beam / shockwave impact on rival!
  state.beams.push({ x1: actor.x, y1: actor.y - 16, x2: target.x, y2: target.y - 16, color: fusion.color, vfx: 'qcf_beam', width: 32, life: 0.45, maxLife: 0.45 });
  state.beams.push({ x1: px, y1: py - 16, x2: target.x, y2: target.y - 16, color: fusion.sec, vfx: 'qcf_beam', width: 26, life: 0.45, maxLife: 0.45 });
  applyDamage(actor, target, fusion.dmg, actor.type, isPlayer, true, false, false);
  syncHUD();
}

function performUltimate(actor, target, isPlayer) {
  if (!actor || actor.hp <= 0 || state.koSlowMo > 0 || (actor.ultLockCd || 0) > 0) return;
  const isCharged = actor.ultCharge >= 100;
  if (!isCharged && (actor.cdUlt || 0) > 0) return;
  if (!canActorCastMove(actor, 'ult')) {
    if (actor.moveState === 'recovery' && (actor.stateTimer || 0) <= 0.18) {
      actor.inputBuffer = { action: 'ult', timer: 0.18 };
    }
    return;
  }
  if (!actor.boss) {
    if (isCharged) actor.iframe = Math.max(actor.iframe || 0, 0.65); // Charged Signature has startup i-frames!
    beginMoveStartup(actor, 'signature', { kind: 'ult', target, isPlayer, isCharged, frameKey: 'signature' });
    return;
  }
  executeUltimateCast(actor, target, isPlayer, isCharged);
}

function executeUltimateCast(actor, target, isPlayer, isCharged) {
  actor.ultLockCd = 0.55;
  const u = actor.ult;
  // Flare Perimeter Arena Braziers with the Signature's element!
  if (typeof triggerBrazierFlare === 'function') triggerBrazierFlare(u.type, u.color);
  if (isCharged) {
    actor.ultCharge = 0;
    actor.iframe = Math.max(actor.iframe || 0, 0.65); // Charged Signature grants i-frames!
  } else {
    actor.cdUlt = u.cd || 8.5;
  }
  actor.stealthBreakTimer = 2.0;
  state.flashAlpha = isCharged ? 0.45 : 0.22;
  state.flashColor = u.color;
  state.shake = isCharged ? 12 : 7;
  state.hitstop = isCharged ? 0.08 : 0.04;
  setFighterAnim(actor, 'Attack', 0.45, true);
  sound.ult();
  if (isCharged) showBanner(`★ CHARGED ${u.name.toUpperCase()}!`, 950);

  const ahbU = getFighterHitbox(actor);
  const thbU = getFighterHitbox(target);
  const lockAng = Math.atan2(thbU.y - ahbU.y, thbU.x - ahbU.x);
  actor.faceAngle = lockAng;
  actor.facing = Math.cos(lockAng) >= 0 ? 1 : -1;

  // 1. CHARGE RUSH (Volt Tackle, Flare Blitz, Hyper Maelstrom, Crimson Blitz, Giga Impact, Meteor Mash!)
  if (u.kind === 'charge_rush') {
    actor.iframe = 0.65;
    actor.ultRush = { timer: 0.52, speed: 860, dmg: u.damage, type: u.type, color: u.color, isPlayer, hitDone: false, crater: actor.id === 'regigigas' || actor.id === 'metagross' };
    spawnParticles(actor.x, actor.y - 14, u.color, 26, 260);
    syncHUD();
    return;
  }

  // 2. BLINK FLURRY (Close Combat, Gallade Barrage, Night Slash Storm, Nightmare Rift!)
  if (u.kind === 'blink_flurry') {
    actor.iframe = 0.65;
    actor.ultFlurry = { hitsLeft: 5, tick: 0.02, dmgPerHit: Math.round(u.damage * 0.24), type: u.type, color: u.color, isPlayer };
    syncHUD();
    return;
  }

  // 3. GRAVITY VORTEX (Black Hole Rift, Leaf Storm, Blizzard, Cosmic Supernova!)
  if (u.kind === 'gravity_vortex') {
    const vx = target.x, vy = target.y;
    spawnVortex(vx, vy, u.type === 'ICE' ? 'blizzard' : 'firestorm', isPlayer, 0, 0);
    state.slashes.push({ x: vx, y: vy - 12, angle: 0, radius: u.radius, color: u.color, vfx: u.vfx, life: 0.65, maxLife: 0.65, isRing: true });
    spawnHitSpark(vx, vy - 14, 'explosion', 1.85, 0.42);
    spawnParticles(vx, vy - 14, u.color, 38, 300);
    applyElementToTerrain(vx, vy, u.type, isPlayer, u.radius * 0.72);
    applyDamage(actor, target, u.damage, u.type, isPlayer, true, false, false, true);
    syncHUD();
    return;
  }

  // 4. MEGA BEAM (Hydro Cannon = Twin Shoulder-Cannon Streams, Psystrike, Blast Burn, Thunder Roar!)
  if (u.kind === 'mega_beam') {
    const isBlastoise = actor.id === 'blastoise' || u.vfx === 'hydro_cannon';
    if (isBlastoise) {
      // Twin-Stream Hydro Cannon: 2 high-pressure streams with tighter dodge timing than Hydro Pump!
      [-18, 18].forEach(lat => {
        fireBeamWithRicochet(actor, target, isPlayer, lockAng, {
          name: u.name, type: u.type, damage: Math.round(u.damage * 0.56), color: u.color, core: '#f0f9ff',
          len: 580, width: 42, startWidth: 26, expanding: true, speed: 1040, lateralOffset: lat,
          vfx: 'wol_hydro_cannon', phaseRocks: false, life: 0.82
        });
      });
    } else {
      fireBeamWithRicochet(actor, target, isPlayer, lockAng, {
        name: u.name, type: u.type, damage: u.damage, color: u.color, core: '#ffffff',
        len: 580, width: 76, vfx: 'qcf_beam', phaseRocks: u.type === 'PSYCHIC'
      });
    }
    syncHUD();
    return;
  }

  // 5. BOOMERANG GIANT SHURIKEN (Greninja!)
  if (u.kind === 'boomerang_shuriken') {
    state.projectiles.push({
      ownerIsPlayer: isPlayer, vfx: 'hydro_pump', homing: true,
      x: actor.x + Math.cos(lockAng) * 32, y: actor.y - 16 + Math.sin(lockAng) * 24,
      vx: Math.cos(lockAng) * 640, vy: Math.sin(lockAng) * 640,
      radius: 36, damage: u.damage, type: u.type, color: '#38bdf8', life: 1.6, heavy: true
    });
    spawnParticles(actor.x, actor.y - 14, '#38bdf8', 24, 240);
    syncHUD();
    return;
  }

  // 6. DREEPY SWARM (Dragapult — 6 staggered homing Dreepy missiles!)
  if (u.kind === 'dreepy_swarm') {
    for (let i = 0; i < 6; i++) {
      const sp = (i - 2.5) * 0.24;
      const a = lockAng + sp;
      state.projectiles.push({
        ownerIsPlayer: isPlayer, vfx: 'shadow_claw', homing: true,
        x: actor.x + Math.cos(a) * 28, y: actor.y - 16 + Math.sin(a) * 22,
        vx: Math.cos(a) * (540 + i * 25), vy: Math.sin(a) * (540 + i * 25),
        radius: 15, damage: Math.round(u.damage * 0.26), type: 'DRAGON', color: '#c084fc', life: 1.8, heavy: false
      });
    }
    syncHUD();
    return;
  }

  // 7. SEISMIC SPIRES (Tyranitar — 4 racing stone spires toward the rival!)
  if (u.kind === 'seismic_spires') {
    for (let i = 1; i <= 4; i++) {
      const sx0 = Math.max(60, Math.min(state.worldW - 60, actor.x + Math.cos(lockAng) * (i * 95)));
      const sy0 = Math.max(60, Math.min(state.worldH - 60, actor.y + Math.sin(lockAng) * (i * 95)));
      state.meteors.push({ ownerIsPlayer: isPlayer, x: sx0, y: sy0, delay: i * 0.14, maxDelay: i * 0.14, radius: 74, damage: Math.round(u.damage * 0.45), type: u.type, color: u.color });
    }
    syncHUD();
    return;
  }

  if (u.kind === 'dive_bomb') {
    // Rayquaza Dragon Ascent / Salamence Aerilate Dive: dives right onto rival with shockwave & crater!
    actor.x = Math.max(52, Math.min(state.worldW - 52, target.x));
    actor.y = Math.max(56, Math.min(state.worldH - 44, target.y));
    resolveFighterRockCollision(actor);
    if (typeof carveCrater === 'function') carveCrater(actor.x, actor.y, 2.4, 'rubble');
    spawnHitSpark(actor.x, actor.y - 16, 'draco_explosion', 1.85, 0.44);
    state.slashes.push({
      x: actor.x, y: actor.y - 14, angle: 0,
      radius: u.radius, color: u.color, vfx: u.vfx, life: 0.5, maxLife: 0.5, isRing: true
    });
    spawnParticles(actor.x, actor.y - 16, u.color, 36, 320, 'leaf');
    state.rocks.slice().forEach(rk => {
      if (Math.hypot(rk.x - actor.x, rk.y - actor.y) <= u.radius) damageRock(rk, 45, u.type, actor, isPlayer);
    });
    if (Math.hypot(target.x - actor.x, target.y - actor.y) <= u.radius + 36) {
      applyDamage(actor, target, u.damage, u.type, isPlayer, true, false, false, true);
    }
    syncHUD();
    return;
  }

  if (u.kind === 'meteors') {
    for (let i = 0; i < u.count; i++) {
      const ox = (Math.random() - 0.5) * 180;
      const oy = (Math.random() - 0.5) * 140;
      const tx = Math.max(70, Math.min(state.worldW - 70, target.x + ox));
      const ty = Math.max(75, Math.min(state.worldH - 65, target.y + oy));
      state.meteors.push({
        ownerIsPlayer: isPlayer, x: tx, y: ty,
        delay: 0.35 + i * 0.16, maxDelay: 0.35 + i * 0.16,
        radius: u.radius, damage: u.damage, type: u.type, color: u.color
      });
    }
    syncHUD();
    return;
  }

  applyElementToTerrain(actor.x, actor.y, u.type, isPlayer, u.radius * 0.72);
  state.rocks.slice().forEach(rk => {
    if (Math.hypot(rk.x - actor.x, rk.y - actor.y) <= u.radius) {
      damageRock(rk, 40, u.type, actor, isPlayer);
    }
  });

  state.slashes.push({
    x: actor.x, y: actor.y - 14, angle: 0,
    radius: u.radius, color: u.color, vfx: u.vfx, life: 0.5, maxLife: 0.5, isRing: true
  });
  triggerFallingIcicles(actor.x, actor.y, isPlayer);
  triggerCliffRockslide(actor.x, actor.y, isPlayer);
  if ((u.vfx === 'blast_burn' || u.vfx === 'psystrike' || u.vfx === 'earthquake') && typeof carveCrater === 'function') {
    carveCrater(actor.x, actor.y, 2.0, u.vfx === 'blast_burn' ? 'scorched' : 'rubble');
  }
  spawnHitSpark(actor.x, actor.y - 16, 'explosion', 1.9, 0.44);
  spawnParticles(actor.x, actor.y - 16, u.color, 40, 330, u.vfx === 'leaf_storm' ? 'leaf' : 'square');

  const dist = Math.hypot(target.x - actor.x, target.y - actor.y);
  if (dist <= u.radius + 36) {
    applyDamage(actor, target, u.damage, u.type, isPlayer, true);
  } else {
    const ang = Math.atan2(target.y - actor.y, target.x - actor.x);
    for (let i = -1; i <= 1; i++) {
      const a = ang + i * 0.16;
      state.projectiles.push({
        ownerIsPlayer: isPlayer, vfx: u.vfx,
        x: actor.x, y: actor.y - 16,
        vx: Math.cos(a) * 570, vy: Math.sin(a) * 570,
        radius: 18, damage: Math.round(u.damage * 0.68), type: u.type, color: u.color, life: 1.9, heavy: true
      });
    }
  }
  syncHUD();
}

function tagNextPlayer(targetIdx = null) {
  if (state.playerSquad.length <= 1 || !state.running || state.paused || state.gameOver || state.koSlowMo > 0 || state.tagCd > 0) return;
  let nextIdx = -1;
  if (targetIdx !== null && targetIdx >= 0 && targetIdx < state.playerSquad.length) {
    if (targetIdx === state.playerIdx || state.playerSquad[targetIdx].hp <= 0) return;
    nextIdx = targetIdx;
  } else {
    nextIdx = state.playerSquad.findIndex((f, i) => i !== state.playerIdx && f.hp > 0);
  }
  if (nextIdx === -1) {
    showToast('No other healthy Pokémon left!');
    return;
  }
  const cur = activePlayer();
  const target = activeEnemy();
  const isSnapTag = !!(cur && cur.cancelWindow > 0);
  state.playerIdx = nextIdx;
  state.tagCd = isSnapTag ? 0.95 : 1.3;
  const nxt = activePlayer();
  nxt.x = cur.x;
  nxt.y = cur.y;
  nxt.iframe = 0.55;
  nxt.cd1 = 0;

  if (isSnapTag) {
    state.hitstop = 0.065;
    state.comboTimer = 3.5;
    addPopup(nxt.x, nxt.y - 76, '⚡ SNAP TAG!', '#fde047', 1.08);
    if (target && target.hp > 0) {
      target.kbVx = (target.kbVx || 0) * 0.35;
      target.kbVy = (target.kbVy || 0) * 0.35;
    }
  }

  // Phase 5: 3v3 Tag-In Assist Strike! Incoming teammate leaps in with an elemental burst!
  const ang = target ? Math.atan2(target.y - nxt.y, target.x - nxt.x) : nxt.facing;
  nxt.faceAngle = ang;
  nxt.facing = Math.cos(ang) >= 0 ? 1 : -1;
  setFighterAnim(nxt, 'Attack', 0.30);

  const assistCol = (TYPE_COLORS[nxt.type] && TYPE_COLORS[nxt.type].hex) || '#38bdf8';
  state.slashes.push({
    x: nxt.x, y: nxt.y - 12, angle: 0,
    radius: 112, color: assistCol, vfx: 'tag_assist', life: 0.32, maxLife: 0.32, isRing: true
  });
  applyElementToTerrain(nxt.x, nxt.y, nxt.type, true, 64);
  spawnHitSpark(nxt.x, nxt.y - 14, 'spark', 1.2, 0.26);
  spawnParticles(nxt.x, nxt.y - 16, assistCol, 22, 220);
  sound.dash();

  if (target && target.hp > 0 && Math.hypot(target.x - nxt.x, target.y - nxt.y) <= 135) {
    const ashBonus = (state.trainerId === 'ash') ? 1.3 : 1.0;
    applyDamage(nxt, target, Math.round(14 * ashBonus), nxt.type, true, false, false, false);
    addPopup(nxt.x, nxt.y - 60, '🔄 TAG ASSIST!', assistCol, 0.95);
  }

  loadActiveSprites();
  syncHUD();
  showBanner(`🔄 TAG ASSIST: ${nxt.name.toUpperCase()}!`, 850);
}

function handleKO(enemyFainted) {
  sound.ko();
  const fallen = enemyFainted ? activeEnemy() : activePlayer();
  spawnParticles(fallen.x, fallen.y - 16, '#facc15', 38, 280);

  if (state.suddenDeath) {
    triggerFinalKoSlowMo(fallen.x, fallen.y, enemyFainted);
    return;
  }

  if (enemyFainted) {
    const nextE = state.enemySquad.findIndex(f => f.hp > 0);
    if (nextE !== -1) {
      const oldPos = { x: fallen.x, y: fallen.y };
      state.enemyIdx = nextE;
      activeEnemy().x = Math.min(state.worldW - 100, Math.max(120, oldPos.x));
      activeEnemy().y = oldPos.y;
      activeEnemy().iframe = 0.7;
      resolveFighterRockCollision(activeEnemy());
      loadActiveSprites();
      showBanner(`RIVAL SENDS OUT ${activeEnemy().name.toUpperCase()}!`, 1050);
      return;
    }
    triggerFinalKoSlowMo(fallen.x, fallen.y, true);
  } else {
    const nextP = state.playerSquad.findIndex(f => f.hp > 0);
    if (nextP !== -1) {
      const oldPos = { x: fallen.x, y: fallen.y };
      state.playerIdx = nextP;
      activePlayer().x = oldPos.x;
      activePlayer().y = oldPos.y;
      activePlayer().iframe = 0.7;
      resolveFighterRockCollision(activePlayer());
      loadActiveSprites();
      showBanner(`GO, ${activePlayer().name.toUpperCase()}!`, 1050);
      return;
    }
    triggerFinalKoSlowMo(fallen.x, fallen.y, false);
  }
}

function triggerFinalKoSlowMo(x, y, victory) {
  state.koSlowMo = 1.15;
  state.koFocusX = x;
  state.koFocusY = y;
  state.koVictoryPending = victory;
  state.flashAlpha = 0.85;
  state.flashColor = '#ffffff';
  state.shake = 18;
  showBanner('K.O.!', 1150);
}

function finishMatch(victory) {
  state.gameOver = true;
  state.running = false;
  if (els.btnRestartMatch) els.btnRestartMatch.classList.add('hidden');
  if (state.mode !== 'training') {
    if (victory) {
      state.career.wins = (state.career.wins || 0) + 1;
      state.career.streak = (state.career.streak || 0) + 1;
      state.career.bestStreak = Math.max(state.career.bestStreak || 0, state.career.streak);
      if (state.gauntlet && state.gauntlet.active && state.gauntlet.round >= state.gauntlet.maxRounds) {
        state.career.gauntletClears = (state.career.gauntletClears || 0) + 1;
      }
    } else {
      state.career.losses = (state.career.losses || 0) + 1;
      state.career.streak = 0;
    }
    if (typeof saveQolCareer === 'function') saveQolCareer();
  }
  if (state.gauntlet && state.gauntlet.active && victory) {
    if (state.gauntlet.round < state.gauntlet.maxRounds) {
      state.gauntlet.nextPending = true;
      els.overlayBadge.textContent = `🏆 GAUNTLET ROUND ${state.gauntlet.round}/${state.gauntlet.maxRounds} CLEARED`;
      els.overlayTitle.textContent = 'CHALLENGER DEFEATED!';
    } else {
      state.gauntlet.nextPending = false;
      state.gauntlet.completed = true;
      els.overlayBadge.textContent = '👑 CHAMPION CROWN EARNED!';
      els.overlayTitle.textContent = 'GAUNTLET CHAMPION!';
    }
  } else {
    if (state.gauntlet) state.gauntlet.nextPending = false;
    els.overlayBadge.textContent = victory ? 'ARENA CHAMPION' : 'DEFEAT';
    els.overlayTitle.textContent = victory ? 'VICTORY!' : 'KNOCKED OUT';
  }
  els.overlayStats.textContent = `Damage: ${state.damageDealt}  •  Max Combo: ${state.maxCombo}  •  Reactions: ${state.reactionsTriggered}`;

  // Phase 6: Post-Match Arcade MVP & Rank Grade!
  const st = state.stats || {};
  const score = (victory ? 50 : 15) + Math.min(25, state.maxCombo * 3) + Math.min(20, state.reactionsTriggered * 2) + (st.clashesWon || 0) * 10 + (st.cataclysmsUsed || 0) * 8;
  const grade = score >= 88 ? 'S' : (score >= 68 ? 'A' : (score >= 48 ? 'B' : 'C'));
  if (els.overlayGrade) {
    els.overlayGrade.textContent = grade;
    els.overlayGrade.classList.remove('hidden');
  }
  if (els.overlayMvpRow && state.playerSquad.length > 0) {
    const mvp = [...state.playerSquad].sort((a, b) => (b.matchDamage || 0) - (a.matchDamage || 0))[0];
    els.overlayMvpImg.src = getPmdPortraitUrl(mvp.dex, 'normal', !!mvp.isMega, !!mvp.isDynamax, !!mvp.isShiny);
    els.overlayMvpName.textContent = `${mvp.isShiny ? '✨ ' : ''}${mvp.isMega && mvp.mega ? mvp.mega.name : mvp.name}`;
    els.overlayMvpSub.textContent = `${mvp.matchDamage || state.damageDealt} Damage • Rank ${grade}`;
    els.overlayMvpRow.classList.remove('hidden');
  }
  if (els.overlayStatsGrid) {
    const cells = [
      ['Clashes Won', st.clashesWon || 0],
      ['Cataclysms', st.cataclysmsUsed || 0],
      ['Craters', st.cratersCarved || 0],
      ['Wall Splats', st.wallSplats || 0],
      ['Cliff Drops', st.cliffDrops || 0],
      ['Reactions', state.reactionsTriggered || 0]
    ];
    els.overlayStatsGrid.innerHTML = cells.map(([k, v]) =>
      `<div class="p-1.5 rounded-lg bg-slate-950/80 border border-slate-800"><div class="text-slate-400 text-[9px] uppercase">${k}</div><div class="font-extrabold text-amber-300 text-xs">${v}</div></div>`
    ).join('');
    els.overlayStatsGrid.classList.remove('hidden');
  }

  els.btnResumeOrRematch.textContent = (state.gauntlet && state.gauntlet.nextPending)
    ? `NEXT CHALLENGER (ROUND ${state.gauntlet.round + 1}/4) ▶`
    : (state.gauntlet && state.gauntlet.active ? 'RETRY GAUNTLET ▶' : 'REMATCH ▶');
  els.battleOverlay.classList.remove('hidden');
}
