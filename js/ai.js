// ==================== WIZARD OF LEGEND COUNCIL BOSS AI ====================

const BOSS_MOVE_NAMES = {
  blastoise: {
    line: 'Hydro Pump',
    cone: 'Surf Wave',
    ring: 'Whirlpool',
    dash_lane: 'Rapid Spin',
    signature: 'Hydro Cannon',
    comeback: 'Withdraw'
  },
  charizard: {
    line: 'Fire Blast',
    cone: 'Flamethrower',
    ring: 'Fire Spin',
    dash_lane: 'Flare Blitz',
    signature: 'Blast Burn',
    comeback: 'Wing Deflect'
  },
  mewtwo: {
    line: 'Psychic Beam',
    cone: 'Psywave',
    ring: 'Future Sight',
    dash_lane: 'Teleport Strike',
    signature: 'Psystrike',
    comeback: 'Barrier'
  },
  deoxys: {
    line: 'Hyper Beam',
    cone: 'Cosmic Barrage',
    ring: 'Gravity Well',
    dash_lane: 'Extreme Speed',
    signature: 'Psycho Boost',
    comeback: 'Phase Shift'
  }
};

function getBossMoveName(e, kind) {
  const map = BOSS_MOVE_NAMES[e.id] || BOSS_MOVE_NAMES.mewtwo;
  return map[kind] || 'Signature Strike';
}

function getBossPhaseConfig(phase, difficulty) {
  const diffSpeed = difficulty === 'casual' ? 1.18 : (difficulty === 'ace' ? 0.90 : (difficulty === 'champion' ? 0.82 : 1.0));
  if (phase >= 3) {
    return { attacks: 4, telegraph: 0.72 * diffSpeed, gap: 0.62 * diffSpeed, openDur: 2.45, ringCount: 2, dmgMult: 1.15 };
  }
  if (phase === 2) {
    return { attacks: 3, telegraph: 0.80 * diffSpeed, gap: 0.76 * diffSpeed, openDur: 2.75, ringCount: 2, dmgMult: 1.08 };
  }
  return { attacks: 3, telegraph: 0.90 * diffSpeed, gap: 0.88 * diffSpeed, openDur: 3.10, ringCount: 1, dmgMult: 1.0 };
}

function pickBossPattern(e, phase, p) {
  // Each of the 4 Elemental Council Bosses favors its own signature mix of telegraphed patterns
  const kits = {
    charizard: phase >= 2 ? ['cone', 'ring', 'dash_lane', 'line'] : ['cone', 'ring', 'dash_lane'],
    blastoise: phase >= 2 ? ['line', 'cone', 'dash_lane', 'ring'] : ['line', 'cone', 'dash_lane'],
    mewtwo:    phase >= 2 ? ['line', 'ring', 'dash_lane', 'cone'] : ['line', 'ring', 'cone'],
    deoxys:    phase >= 2 ? ['dash_lane', 'cone', 'ring', 'line'] : ['dash_lane', 'cone', 'ring']
  };
  let pool = (kits[e.id] || ['line', 'cone', 'ring', 'dash_lane']).slice();
  // Blastoise uses Physical Rapid Spin more often against Water-resistant opponents or right after Hydro Pump!
  if (e.id === 'blastoise' && p) {
    const waterMult = (typeof getTypeMult === 'function') ? getTypeMult('WATER', p.type) : 1;
    if (waterMult < 1 || (phase >= 2 && e.boss.lastPattern === 'line')) {
      pool.push('dash_lane', 'dash_lane');
    }
  }
  const filtered = pool.filter(k => k !== e.boss.lastPattern);
  const pick = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
  e.boss.lastPattern = pick;
  return pick;
}

function playBossTelegraphCue(kind, isSignature) {
  if (isSignature) {
    sound.tone(240, 0.16, 'sawtooth', 0.08);
    sound.tone(480, 0.14, 'triangle', 0.07);
    return;
  }
  if (kind === 'line') {
    sound.tone(360, 0.12, 'sawtooth', 0.06);
  } else if (kind === 'cone') {
    sound.tone(280, 0.13, 'triangle', 0.07);
  } else if (kind === 'ring') {
    sound.tone(660, 0.10, 'sine', 0.06);
  } else {
    sound.tone(520, 0.08, 'square', 0.05);
  }
}

function startBossTelegraph(e, p, cfg, forceSignature = false) {
  const b = e.boss;
  const isSignature = forceSignature || (b.attacksLeft === 1);
  const kind = isSignature ? 'signature' : pickBossPattern(e, b.phase, p);
  const ehb = getFighterHitbox(e);
  const phb = getFighterHitbox(p);
  const ang = Math.atan2(phb.y - ehb.y, phb.x - ehb.x);
  e.faceAngle = ang;
  e.facing = Math.cos(ang) >= 0 ? 1 : -1;

  const teleDur = isSignature ? cfg.telegraph * 1.18 : cfg.telegraph;
  setFighterAnim(e, 'Charge', teleDur, true);

  const col = (TYPE_COLORS[e.type] && TYPE_COLORS[e.type].hex) || '#f43f5e';
  const orig = (typeof getCastOrigin === 'function')
    ? getCastOrigin(e, ang, isSignature ? 'ult' : (kind === 'line' ? 'beam' : kind))
    : { x: ehb.x, y: ehb.y };

  const moveName = getBossMoveName(e, kind);
  const tele = {
    kind,
    isSignature,
    moveName,
    color: col,
    type: e.type,
    timer: teleDur,
    maxTimer: teleDur,
    x: orig.x,
    y: orig.y,
    angle: ang,
    len: kind === 'dash_lane' ? 280 : (isSignature ? 540 : 420),
    width: kind === 'line' ? 46 : (isSignature ? 64 : 44),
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
  b.timer = teleDur;
  b.spellBreakable = isSignature;
  playBossTelegraphCue(kind, isSignature);

  // Pokémon-Style Enemy Trainer Command Callout!
  if (typeof triggerBossCommandCallout === 'function') {
    const durMs = Math.round((teleDur + 0.75) * 1000);
    triggerBossCommandCallout(e, moveName, col, isSignature, durMs);
  }
}

function executeBossTelegraph(e, p, cfg) {
  const tele = e.boss.pendingAttack;
  e.boss.pendingAttack = null;
  e.boss.spellBreakable = false;
  state.bossTelegraphs = state.bossTelegraphs.filter(t => t !== tele);
  if (!tele || !p || p.hp <= 0) return;

  const ang = tele.angle;
  const col = tele.color;
  const baseDmg = Math.round(18 * cfg.dmgMult);
  const orig = (typeof getCastOrigin === 'function')
    ? getCastOrigin(e, ang, tele.isSignature ? 'ult' : (tele.kind === 'line' ? 'beam' : tele.kind))
    : { x: tele.x, y: tele.y };
  setFighterAnim(e, 'Attack', 0.36, true);

  if (tele.kind === 'signature') {
    // Wizard of Legend Signature Finale!
    if (e.id === 'blastoise') {
      // Twin-Stream Hydro Cannon: 2 high-pressure streams with tighter dodge timing!
      [-18, 18].forEach(lat => {
        const px = -Math.sin(ang) * lat, py = Math.cos(ang) * lat;
        state.beams.push({
          ownerIsPlayer: false,
          x1: orig.x + px, y1: orig.y + py,
          x2: orig.x + px + Math.cos(ang) * 32,
          y2: orig.y + py + Math.sin(ang) * 32,
          angle: ang,
          curLen: 32,
          maxLen: 560,
          speed: 1040,
          color: '#0ea5e9', core: '#f0f9ff',
          vfx: 'wol_hydro_cannon', moveType: 'WATER',
          expanding: true, startWidth: 26, width: 42,
          damage: Math.round(baseDmg * 0.92),
          type: 'WATER',
          hitDone: false, ricocheted: false, paintStep: 0,
          life: 0.72, maxLife: 0.72
        });
      });
    } else {
      // Charizard Blast Burn / Mewtwo Psystrike / Deoxys Psycho Boost: Colossal traveling beam from mouth/hands!
      state.beams.push({
        ownerIsPlayer: false,
        x1: orig.x, y1: orig.y,
        x2: orig.x + Math.cos(ang) * 34,
        y2: orig.y + Math.sin(ang) * 34,
        angle: ang,
        curLen: 34,
        maxLen: 560,
        speed: 880,
        color: col, core: '#ffffff',
        vfx: 'qcf_beam', moveType: e.type,
        width: 66,
        damage: Math.round(baseDmg * 1.45),
        type: e.type,
        phaseRocks: e.type === 'PSYCHIC',
        hitDone: false, ricocheted: false, paintStep: 0,
        life: 0.76, maxLife: 0.76
      });
    }
    if (typeof triggerBrazierFlare === 'function') triggerBrazierFlare(e.type, col);
    if (typeof addAttackShake === 'function') addAttackShake(6.4, ang);
    sound.ult();
    return;
  }

  if (tele.kind === 'line') {
    const isBlastoise = e.id === 'blastoise';
    if (isBlastoise) {
      // Blastoise Hydro Pump: Expanding traveling beam with fair dodge timing!
      e.lastHydroPumpAt = performance.now() / 1000;
      state.beams.push({
        ownerIsPlayer: false,
        x1: orig.x, y1: orig.y,
        x2: orig.x + Math.cos(ang) * 30,
        y2: orig.y + Math.sin(ang) * 30,
        angle: ang,
        curLen: 30,
        maxLen: 430,
        speed: 740,
        color: '#38bdf8', core: '#f0f9ff',
        vfx: 'wol_hydro_pump', moveType: 'WATER',
        expanding: true, startWidth: 22, width: 56,
        damage: Math.round(baseDmg * 1.15),
        type: 'WATER',
        hitDone: false, ricocheted: false, paintStep: 0,
        life: 0.62, maxLife: 0.62
      });
    } else {
      // Traveling elemental beam from mouth/hands so flying sprites align properly!
      state.beams.push({
        ownerIsPlayer: false,
        x1: orig.x, y1: orig.y,
        x2: orig.x + Math.cos(ang) * 30,
        y2: orig.y + Math.sin(ang) * 30,
        angle: ang,
        curLen: 30,
        maxLen: tele.len,
        speed: 820,
        color: col, core: '#ffffff',
        vfx: 'qcf_beam', moveType: e.type,
        width: tele.width,
        damage: Math.round(baseDmg * 1.15),
        type: e.type,
        hitDone: false, ricocheted: false, paintStep: 0,
        life: 0.56, maxLife: 0.56
      });
    }
    if (typeof addAttackShake === 'function') addAttackShake(4.8, ang);
    sound.ult();
  } else if (tele.kind === 'cone') {
    if (e.id === 'blastoise') {
      // Blastoise Surf Wave: Single expanding 3-tone cel-shaded cone of water!
      if (!state.waterCones) state.waterCones = [];
      state.waterCones.push({
        ownerIsPlayer: false,
        x: orig.x,
        y: orig.y,
        angle: ang,
        spread: tele.spread || 0.56,
        r: 28,
        maxR: 350,
        damage: Math.round(baseDmg * 1.05),
        type: 'WATER',
        life: 0.55,
        maxLife: 0.55,
        hitDone: false
      });
      if (typeof addAttackShake === 'function') addAttackShake(3.6, ang);
      sound.shoot();
      spawnParticles(orig.x, orig.y, '#38bdf8', 12, 190);
    } else {
      const count = e.boss.phase >= 3 ? 7 : 5;
      const spd = 430 + e.boss.phase * 35;
      const bossConeVfx = e.id === 'charizard' ? 'wol_flame_arc'
        : (e.id === 'mewtwo' ? 'wol_psy_needle'
        : (e.id === 'deoxys' ? 'wol_cosmic_dart' : (e.move2 ? e.move2.vfx : 'aura_sphere')));
      for (let i = 0; i < count; i++) {
        const frac = count > 1 ? (i / (count - 1) - 0.5) : 0;
        const a = ang + frac * tele.spread * 2;
        state.projectiles.push({
          ownerIsPlayer: false,
          x: orig.x + Math.cos(a) * 14,
          y: orig.y + Math.sin(a) * 12,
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
      spawnParticles(orig.x, orig.y, col, 10, 180);
    }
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
    // Sovereign Dash / Blastoise Physical Rapid Spin!
    const isBlastoiseSpin = e.id === 'blastoise';
    const destX = Math.max(60, Math.min(state.worldW - 60, e.x + Math.cos(ang) * tele.len));
    const destY = Math.max(60, Math.min(state.worldH - 60, e.y + Math.sin(ang) * tele.len));
    const startX = e.x, startY = e.y;
    let dashHitDone = false;
    for (let s = 0.25; s <= 1.0; s += 0.25) {
      const px = startX + (destX - startX) * s;
      const py = startY + (destY - startY) * s;
      state.afterimages.push({
        x: px, y: py, dex: e.dex, faceAngle: ang, facing: e.facing,
        animState: 'Attack', animTime: 0, color: col, life: 0.28, maxLife: 0.28
      });
      if (isBlastoiseSpin && typeof spawnGroundDecal === 'function') {
        spawnGroundDecal(px, py, 'water_pool', 34, 8.5);
      } else {
        applyElementToTerrain(px, py, e.type, false, 30);
      }
      const phb = getFighterHitbox(p);
      if (!dashHitDone && Math.hypot(phb.x - px, phb.y - py) <= 44 + phb.r) {
        dashHitDone = true;
        // Rapid Spin deals Physical NORMAL-type damage so Blastoise threatens Water-resistant foes!
        applyDamage(e, p, Math.round(baseDmg * (isBlastoiseSpin ? 1.1 : 1.0)), isBlastoiseSpin ? 'NORMAL' : e.type, false, isBlastoiseSpin, false, false);
      }
    }
    e.x = destX;
    e.y = destY;
    resolveFighterRockCollision(e);
    sound.dash();
    // Blastoise Hydro Pump + Rapid Spin Combo: floods the arena for speed advantage!
    if (isBlastoiseSpin) {
      const nowSec = performance.now() / 1000;
      if (e.boss.phase >= 2 || (nowSec - (e.lastHydroPumpAt || 0) <= 3.5)) {
        if (typeof triggerHydroSpinCombo === 'function') triggerHydroSpinCombo(e, p, false);
        if (typeof triggerBossCommandCallout === 'function') {
          triggerBossCommandCallout(e, 'Hydro Spin', '#38bdf8', false, 1500, '"Blastoise, Hydro Pump into Rapid Spin — flood the field!"');
        }
      }
    } else {
      // Follow-up 3-bolt aimed volley from new position for non-Blastoise bosses
      const origFollow = (typeof getCastOrigin === 'function') ? getCastOrigin(e, ang, 'basic') : { x: e.x, y: e.y - 12 };
      const phbF = getFighterHitbox(p);
      const followAng = Math.atan2(phbF.y - origFollow.y, phbF.x - origFollow.x);
      [-0.22, 0, 0.22].forEach(off => {
        const a = followAng + off;
        state.projectiles.push({
          ownerIsPlayer: false,
          x: origFollow.x + Math.cos(a) * 14, y: origFollow.y + Math.sin(a) * 12,
          vx: Math.cos(a) * 450, vy: Math.sin(a) * 450,
          radius: 10, damage: Math.round(baseDmg * 0.78),
          color: col, vfx: e.move1 ? e.move1.vfx : 'aura_sphere',
          type: e.type, life: 1.25, heavy: false
        });
      });
    }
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
      superArmor: true, pendingAttack: null, yellowFlash: 0, lastPattern: '',
      spamHits: 0, lastSpamHitAt: 0, comebackCd: 0, triggerComeback: false, spellBreakable: false
    };
  }
  const b = e.boss;
  if (b.comebackCd > 0) b.comebackCd = Math.max(0, b.comebackCd - dt);
  if ((e.reflectBarrierTimer || 0) > 0) e.reflectBarrierTimer = Math.max(0, e.reflectBarrierTimer - dt);

  const cfg = getBossPhaseConfig(b.phase, state.difficulty);

  // Phase escalation check (65% -> Phase 2, 35% -> Phase 3) with Comeback Signature Surge!
  const hpRatio = e.hp / Math.max(1, e.maxHp);
  const targetPhase = hpRatio <= 0.35 ? 3 : (hpRatio <= 0.65 ? 2 : 1);
  if (targetPhase > b.phase) {
    b.phase = targetPhase;
    b.superArmor = true;
    b.poise = b.maxPoise || 100;
    state.bossTelegraphs = [];
    b.pendingAttack = null;
    e.paraStun = 0;
    e.stunTimer = 0;
    // Knockback pulse to break player pressure
    const phb = getFighterHitbox(p);
    const ehb = getFighterHitbox(e);
    if (Math.hypot(phb.x - ehb.x, phb.y - ehb.y) < 220) {
      const pushAng = Math.atan2(phb.y - ehb.y, phb.x - ehb.x);
      p.kbVx = Math.cos(pushAng) * 340;
      p.kbVy = Math.sin(pushAng) * 340;
    }
    state.slashes.push({ x: e.x, y: e.y - 12, angle: 0, radius: 170, color: '#fde047', vfx: 'blink', life: 0.42, maxLife: 0.42, isRing: true });
    sound.ult();
    showBanner(targetPhase === 2 ? `🔥 PHASE 2 — ${e.name.toUpperCase()} OVERDRIVE!` : `⚡ FINAL PHASE — ${e.name.toUpperCase()} FURY!`, 1250);
    // Immediately launch a Spell-Breakable Signature Finale comeback!
    b.attacksLeft = 1;
    startBossTelegraph(e, p, getBossPhaseConfig(b.phase, state.difficulty), true);
    syncHUD();
    return;
  }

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

  // 2. VULNERABLE (Yellow-Flash Exhausted Opening — First Hit Staggers!)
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
      b.timer = 0.85;
      syncHUD();
    }
    return;
  }

  // 4. TELEGRAPH (Trainer Command Issued, Mouth/Cannon Charge -> Execute!)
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
        // Signature Finale finished -> Exhausted Yellow-Flash Opening!
        b.state = 'VULNERABLE';
        b.superArmor = false;
        b.timer = cfg.openDur;
        b.yellowFlash = 1.1;
        sound.tone(980, 0.14, 'triangle', 0.08);
        addPopup(e.x, e.y - 72, '⚡ OPEN!', '#fde047', 1.1);
        syncHUD();
      } else {
        b.state = 'COMBO';
        b.timer = cfg.gap;
      }
    }
    return;
  }

  // Anti-Spam Comeback Reaction: Reflect Barrier + Immediate Counter-Attack!
  if (b.triggerComeback) {
    b.triggerComeback = false;
    b.comebackCd = 6.5;
    e.reflectBarrierTimer = 0.90;
    const cbName = getBossMoveName(e, 'comeback');
    const col = (TYPE_COLORS[e.type] && TYPE_COLORS[e.type].hex) || '#38bdf8';
    sound.tone(720, 0.14, 'triangle', 0.09);
    state.slashes.push({ x: e.x, y: e.y - 16, angle: 0, radius: 68, color: col, vfx: 'blink', life: 0.35, maxLife: 0.35, isRing: true });
    addPopup(e.x, e.y - 74, `🛡 ${cbName.toUpperCase()}!`, '#38bdf8', 1.0);
    if (typeof triggerBossCommandCallout === 'function') {
      triggerBossCommandCallout(e, cbName, '#38bdf8', false, 1500, `"${e.name}, ${cbName}! Deflect those shots!"`);
    }
    // Cut gap timer so boss punishes immediately instead of getting kited
    b.timer = Math.min(b.timer, 0.32);
  }

  // 5. COMBO (Positioning between Trainer-called strikes)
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
  const onWaterBoost = (typeof isBlastoiseOnWater === 'function' && isBlastoiseOnWater(e)) ? 1.28 : 1.0;
  const spd = e.speed * onWaterBoost * (isHeavyBoss ? (b.phase >= 3 ? 0.92 : 0.82) : (b.phase >= 3 ? 1.05 : 0.90));
  const tgtVx = (mx / ml) * spd;
  const tgtVy = (my / ml) * spd;
  if (isHeavyBoss) {
    const accelRate = onWaterBoost > 1 ? 16.0 : 7.5;
    const bossBlend = Math.min(1, accelRate * dt);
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
