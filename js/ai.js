// ==================== WIZARD OF LEGEND COUNCIL BOSS AI ====================

function getBossPhaseConfig(phase, difficulty) {
  const diffSpeed = difficulty === 'casual' ? 1.18 : (difficulty === 'ace' ? 0.90 : (difficulty === 'champion' ? 0.82 : 1.0));
  if (phase >= 3) {
    return { attacks: 3, telegraph: 0.68 * diffSpeed, gap: 0.65 * diffSpeed, openDur: 2.35, ringCount: 2, dmgMult: 1.15 };
  }
  if (phase === 2) {
    return { attacks: 3, telegraph: 0.78 * diffSpeed, gap: 0.80 * diffSpeed, openDur: 2.65, ringCount: 2, dmgMult: 1.08 };
  }
  return { attacks: 2, telegraph: 0.88 * diffSpeed, gap: 0.95 * diffSpeed, openDur: 3.00, ringCount: 1, dmgMult: 1.0 };
}

function pickBossPattern(e, phase) {
  // Each of the 4 Elemental Council Bosses favors its own signature mix of telegraphed patterns
  const kits = {
    charizard: phase >= 2 ? ['cone', 'ring', 'dash_lane', 'line'] : ['cone', 'ring', 'dash_lane'],
    blastoise: phase >= 2 ? ['line', 'ring', 'cone', 'dash_lane'] : ['line', 'cone', 'ring'],
    mewtwo:    phase >= 2 ? ['line', 'ring', 'dash_lane', 'cone'] : ['line', 'ring', 'cone'],
    deoxys:    phase >= 2 ? ['dash_lane', 'cone', 'ring', 'line'] : ['dash_lane', 'cone', 'ring']
  };
  const pool = kits[e.id] || ['line', 'cone', 'ring', 'dash_lane'];
  const filtered = pool.filter(k => k !== e.boss.lastPattern);
  const pick = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
  e.boss.lastPattern = pick;
  return pick;
}

function startBossTelegraph(e, p, cfg) {
  const b = e.boss;
  const kind = pickBossPattern(e, b.phase);
  const ang = Math.atan2(p.y - e.y, p.x - e.x);
  e.faceAngle = ang;
  e.facing = Math.cos(ang) >= 0 ? 1 : -1;
  setFighterAnim(e, 'Charge', cfg.telegraph, true);

  const col = (TYPE_COLORS[e.type] && TYPE_COLORS[e.type].hex) || '#f43f5e';
  const ehb = getFighterHitbox(e);
  const tele = {
    kind,
    color: col,
    type: e.type,
    timer: cfg.telegraph,
    maxTimer: cfg.telegraph,
    x: ehb.x,
    y: ehb.y,
    angle: ang,
    len: kind === 'dash_lane' ? 280 : 440,
    width: kind === 'line' ? 38 : 44,
    spread: 0.56,
    rings: []
  };

  if (kind === 'ring') {
    const count = cfg.ringCount;
    for (let i = 0; i < count; i++) {
      const ox = i === 0 ? 0 : (Math.cos(ang + i * 2.2) * 95);
      const oy = i === 0 ? 0 : (Math.sin(ang + i * 2.2) * 75);
      tele.rings.push({
        x: Math.max(60, Math.min(state.worldW - 60, p.x + ox)),
        y: Math.max(60, Math.min(state.worldH - 60, p.y + oy)),
        r: 72
      });
    }
  }

  state.bossTelegraphs.push(tele);
  b.pendingAttack = tele;
  b.state = 'TELEGRAPH';
  b.timer = cfg.telegraph;
  sound.tone(kind === 'line' ? 520 : 420, 0.09, 'sawtooth', 0.05);
}

function executeBossTelegraph(e, p, cfg) {
  const tele = e.boss.pendingAttack;
  e.boss.pendingAttack = null;
  state.bossTelegraphs = state.bossTelegraphs.filter(t => t !== tele);
  if (!tele || !p || p.hp <= 0) return;

  const ang = tele.angle;
  const col = tele.color;
  const baseDmg = Math.round(18 * cfg.dmgMult);
  setFighterAnim(e, 'Attack', 0.34, true);

  if (tele.kind === 'line') {
    const x1 = tele.x, y1 = tele.y;
    const x2 = x1 + Math.cos(ang) * tele.len;
    const y2 = y1 + Math.sin(ang) * tele.len;
    const lineVfx = e.id === 'blastoise' ? 'wol_hydro_pump' : 'qcf_beam';
    state.beams.push({
      ownerIsPlayer: false,
      x1, y1, x2, y2,
      color: col, core: '#ffffff',
      vfx: lineVfx, moveType: e.type,
      width: tele.width,
      life: 0.34, maxLife: 0.34
    });
    if (typeof addAttackShake === 'function') addAttackShake(4.8, ang);
    sound.ult();
    // Point-to-segment hit check against player hitbox
    const phb = getFighterHitbox(p);
    const vx = x2 - x1, vy = y2 - y1;
    const l2 = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((phb.x - x1) * vx + (phb.y - y1) * vy) / l2));
    const cx = x1 + t * vx, cy = y1 + t * vy;
    if (Math.hypot(phb.x - cx, phb.y - cy) <= tele.width * 0.55 + phb.r) {
      applyDamage(e, p, Math.round(baseDmg * 1.15), e.type, false, true, false, false);
    }
    applyElementToTerrain(x1 + vx * 0.5, y1 + vy * 0.5, e.type, false, 44);
  } else if (tele.kind === 'cone') {
    const count = e.boss.phase >= 3 ? 7 : 5;
    const spd = 430 + e.boss.phase * 35;
    const bossConeVfx = e.id === 'blastoise' ? 'wol_aqua_arc'
      : (e.id === 'charizard' ? 'wol_flame_arc'
      : (e.id === 'mewtwo' ? 'wol_psy_needle'
      : (e.id === 'deoxys' ? 'wol_cosmic_dart' : (e.move2 ? e.move2.vfx : 'aura_sphere'))));
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? (i / (count - 1) - 0.5) : 0;
      const a = ang + frac * tele.spread * 2;
      state.projectiles.push({
        ownerIsPlayer: false,
        x: tele.x + Math.cos(a) * 20,
        y: tele.y + Math.sin(a) * 16,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 11,
        damage: Math.round(baseDmg * 0.85),
        color: col,
        vfx: bossConeVfx,
        type: e.type,
        life: 1.35,
        heavy: false
      });
    }
    if (typeof addAttackShake === 'function') addAttackShake(3.2, ang);
    sound.shoot();
    spawnParticles(tele.x, tele.y, col, 10, 180);
  } else if (tele.kind === 'ring') {
    sound.ult();
    const phb = getFighterHitbox(p);
    tele.rings.forEach(rg => {
      state.slashes.push({
        x: rg.x, y: rg.y, angle: 0,
        radius: rg.r, color: col, vfx: 'mega_burst',
        life: 0.34, maxLife: 0.34, isRing: true
      });
      spawnHitSpark(rg.x, rg.y, 'explosion', 1.25, 0.30);
      spawnParticles(rg.x, rg.y, col, 10, 200);
      applyElementToTerrain(rg.x, rg.y, e.type, false, rg.r * 0.65);
      if (Math.hypot(phb.x - rg.x, phb.y - rg.y) <= rg.r + phb.r * 0.7) {
        applyDamage(e, p, Math.round(baseDmg * 1.1), e.type, false, true, false, false);
      }
    });
  } else if (tele.kind === 'dash_lane') {
    // Sovereign Dash along telegraphed lane + 3-bolt cross volley!
    const destX = Math.max(60, Math.min(state.worldW - 60, e.x + Math.cos(ang) * tele.len));
    const destY = Math.max(60, Math.min(state.worldH - 60, e.y + Math.sin(ang) * tele.len));
    const startX = e.x, startY = e.y;
    for (let s = 0.25; s <= 1.0; s += 0.25) {
      const px = startX + (destX - startX) * s;
      const py = startY + (destY - startY) * s;
      state.afterimages.push({
        x: px, y: py, dex: e.dex, faceAngle: ang, facing: e.facing,
        animState: 'Attack', animTime: 0, color: col, life: 0.28, maxLife: 0.28
      });
      applyElementToTerrain(px, py, e.type, false, 30);
      const phb = getFighterHitbox(p);
      if (Math.hypot(phb.x - px, phb.y - py) <= 40 + phb.r) {
        applyDamage(e, p, baseDmg, e.type, false, false, false, false);
      }
    }
    e.x = destX;
    e.y = destY;
    resolveFighterRockCollision(e);
    sound.dash();
    // Follow-up 3-bolt aimed volley from new position
    const followAng = Math.atan2(p.y - e.y, p.x - e.x);
    [-0.22, 0, 0.22].forEach(off => {
      const a = followAng + off;
      state.projectiles.push({
        ownerIsPlayer: false,
        x: e.x + Math.cos(a) * 20, y: e.y - 12 + Math.sin(a) * 16,
        vx: Math.cos(a) * 450, vy: Math.sin(a) * 450,
        radius: 10, damage: Math.round(baseDmg * 0.78),
        color: col, vfx: e.move1 ? e.move1.vfx : 'aura_sphere',
        type: e.type, life: 1.25, heavy: false
      });
    });
  }
}

function updateEnemyAI(dt) {
  const e = activeEnemy();
  const p = activePlayer();
  if (!e || !p || e.hp <= 0 || p.hp <= 0) return;

  // Ensure Boss state exists
  if (!e.boss) {
    e.boss = {
      phase: 1, state: 'COMBO', attacksLeft: 3, timer: 0.8,
      staggerDmg: 0, staggerCap: Math.round(e.maxHp * 0.22),
      superArmor: true, pendingAttack: null, yellowFlash: 0, lastPattern: ''
    };
  }
  const b = e.boss;

  // Phase escalation check (65% -> Phase 2, 35% -> Phase 3)
  const hpRatio = e.hp / Math.max(1, e.maxHp);
  const targetPhase = hpRatio <= 0.35 ? 3 : (hpRatio <= 0.65 ? 2 : 1);
  if (targetPhase > b.phase) {
    b.phase = targetPhase;
    b.superArmor = true;
    state.bossTelegraphs = [];
    b.pendingAttack = null;
    b.state = 'RESET';
    b.timer = 0.65;
    e.paraStun = 0;
    e.stunTimer = 0;
    state.slashes.push({ x: e.x, y: e.y - 12, angle: 0, radius: 160, color: '#fde047', vfx: 'blink', life: 0.40, maxLife: 0.40, isRing: true });
    sound.ult();
    showBanner(targetPhase === 2 ? `🔥 PHASE 2 — ${e.name.toUpperCase()} OVERDRIVE!` : `⚡ FINAL PHASE — ${e.name.toUpperCase()} FURY!`, 1250);
    syncHUD();
    return;
  }

  const cfg = getBossPhaseConfig(b.phase, state.difficulty);
  if (b.yellowFlash > 0) b.yellowFlash = Math.max(0, b.yellowFlash - dt);

  // Update active ground telegraph timers
  state.bossTelegraphs.forEach(t => { t.timer = Math.max(0, t.timer - dt); });

  // 1. STAGGERED (Player Punish Window!)
  if (b.state === 'STAGGERED') {
    e.moving = false;
    e.vx = 0;
    e.vy = 0;
    b.timer -= dt;
    if (b.timer <= 0) {
      b.state = 'RESET';
      b.timer = 0.40;
      b.superArmor = true;
      b.poise = b.maxPoise || 100;
      e.paraStun = 0;
      e.stunTimer = 0;
      state.slashes.push({ x: e.x, y: e.y - 12, angle: 0, radius: 120, color: '#f8fafc', vfx: 'blink', life: 0.28, maxLife: 0.28, isRing: true });
      addPopup(e.x, e.y - 68, '⚡ ARMOR UP!', '#e2e8f0', 0.9);
      syncHUD();
    }
    return;
  }

  // 2. VULNERABLE (Yellow-Flash Opening — First Hit Staggers!)
  if (b.state === 'VULNERABLE') {
    e.moving = false;
    e.vx = 0;
    e.vy = 0;
    b.superArmor = false;
    b.timer -= dt;
    if (b.timer <= 0) {
      b.state = 'RESET';
      b.timer = 0.35;
      b.superArmor = true;
      b.poise = b.maxPoise || 100;
      syncHUD();
    }
    return;
  }

  // 3. RESET (Brief Super-Armor Recovery -> Start Next Attack String)
  if (b.state === 'RESET') {
    e.moving = false;
    e.vx = 0;
    e.vy = 0;
    b.superArmor = true;
    b.timer -= dt;
    if (b.timer <= 0) {
      b.state = 'COMBO';
      b.attacksLeft = cfg.attacks;
      b.timer = 0.90;
      syncHUD();
    }
    return;
  }

  // 4. TELEGRAPH (Locked Aim, Filling Ground Indicator -> Execute!)
  if (b.state === 'TELEGRAPH') {
    e.moving = false;
    e.vx = 0;
    e.vy = 0;
    b.superArmor = true;
    b.timer -= dt;
    if (b.timer <= 0) {
      executeBossTelegraph(e, p, cfg);
      b.attacksLeft -= 1;
      if (b.attacksLeft <= 0) {
        // Combo finished -> Drop Super Armor & Yellow-Flash Opening!
        b.state = 'VULNERABLE';
        b.superArmor = false;
        b.timer = cfg.openDur;
        b.yellowFlash = 0.9;
        sound.tone(980, 0.14, 'triangle', 0.08);
        addPopup(e.x, e.y - 72, '⚡ OPEN!', '#fde047', 1.05);
        syncHUD();
      } else {
        b.state = 'COMBO';
        b.timer = cfg.gap;
      }
    }
    return;
  }

  // 5. COMBO (Positioning between telegraphed strikes)
  b.superArmor = true;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.faceAngle = Math.atan2(dy, dx);
  e.facing = dx >= 0 ? 1 : -1;

  const prefDist = 235;
  let mx = 0, my = 0;
  if (dist > prefDist + 40) { mx = dx / dist; my = dy / dist; }
  else if (dist < prefDist - 55) { mx = -(dx / dist) * 0.7; my = -(dy / dist) * 0.7; }
  mx += (-dy / dist) * 0.55 * (e.aiStrafeDir || 1);
  my += (dx / dist) * 0.55 * (e.aiStrafeDir || 1);
  const ml = Math.hypot(mx, my) || 1;
  const isHeavyBoss = !!(e.isHeavy || e.style === 'juggernaut' || e.id === 'blastoise');
  const spd = e.speed * (isHeavyBoss ? (b.phase >= 3 ? 0.92 : 0.82) : (b.phase >= 3 ? 1.05 : 0.90));
  const tgtVx = (mx / ml) * spd;
  const tgtVy = (my / ml) * spd;
  if (isHeavyBoss) {
    const bossBlend = Math.min(1, 7.5 * dt);
    e.vx = (e.vx || 0) + (tgtVx - (e.vx || 0)) * bossBlend;
    e.vy = (e.vy || 0) + (tgtVy - (e.vy || 0)) * bossBlend;
  } else {
    e.vx = tgtVx;
    e.vy = tgtVy;
  }
  e.moving = true;
  moveFighterWithElevation(e, e.x + e.vx * dt, e.y + e.vy * dt);
  resolveFighterRockCollision(e);

  b.timer -= dt;
  if (b.timer <= 0) {
    e.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;
    startBossTelegraph(e, p, cfg);
  }
}
