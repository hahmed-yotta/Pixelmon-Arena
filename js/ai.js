// ==================== TACTICAL RIVAL AI CONTROLLER (OVERHAUL) ====================

function getAiProfile() {
  return (typeof DIFFICULTY_PROFILES !== 'undefined' && DIFFICULTY_PROFILES[state.difficulty])
    || { label: 'Rival', reaction: 0.38, spdMult: 0.86, leadAim: 0.35, guardChance: 0.36, justGuardChance: 0.10, comboDepth: 2, canTag: true, chargedHeavyChance: 0.42, beamClashChance: 0.50 };
}

function getRivalPersonality() {
  const tid = state.activeRivalTrainerId || 'blue';
  return (typeof RIVAL_PERSONALITIES !== 'undefined' && RIVAL_PERSONALITIES[tid])
    || { aggression: 1.1, guardBias: 1.0, highGroundBias: 1.0, itemBias: 1.0, barks: {} };
}

function computeLeadAimAngle(actor, target, projSpeed, leadRatio) {
  const dx = target.x - actor.x;
  const dy = target.y - actor.y;
  const dist = Math.hypot(dx, dy) || 1;
  const t = Math.min(0.65, dist / Math.max(220, projSpeed || 460)) * leadRatio;
  const px = target.x + (target.vx || 0) * t;
  const py = target.y + (target.vy || 0) * t;
  return Math.atan2(py - actor.y, px - actor.x);
}

function tryRivalTacticalTag(e, p, prof) {
  if (!prof.canTag || state.enemySquad.length <= 1 || (state.enemyTagCd || 0) > 0) return false;
  if (e.isMega || e.beamCast || e.chargingHeavy) return false;

  const incomingMult = getTypeMult(p.type, e.type);
  const outgoingMult = getTypeMult(e.type, p.type);
  const lowHp = (e.hp / e.maxHp) < 0.28;
  const badMatchup = incomingMult >= 1.5 && outgoingMult <= 1.0;
  const ghostVsSpecial = e.type === 'GHOST' && p.move2 && p.move2.type !== 'NORMAL' && (e.hp / e.maxHp) < 0.55;

  if (!badMatchup && !lowHp && !ghostVsSpecial) return false;

  let bestIdx = -1;
  let bestScore = -99;
  state.enemySquad.forEach((cand, idx) => {
    if (idx === state.enemyIdx || cand.hp <= 0) return;
    const hpRatio = cand.hp / cand.maxHp;
    if (hpRatio < 0.35) return;
    const off = getTypeMult(cand.type, p.type);
    const def = 1 / Math.max(0.5, getTypeMult(p.type, cand.type));
    const score = off * 1.4 + def * 1.2 + hpRatio * 0.8;
    if (score > bestScore) { bestScore = score; bestIdx = idx; }
  });

  if (bestIdx < 0 || bestScore < 2.65) return false;

  const oldX = e.x, oldY = e.y, oldFacing = e.facing;
  e.guarding = false;
  e.chargingHeavy = false;
  e.activeSwing = null;
  state.enemyIdx = bestIdx;
  const next = activeEnemy();
  next.x = oldX;
  next.y = oldY;
  next.facing = oldFacing;
  next.iframe = 0.45;
  state.enemyTagCd = 9.5;
  spawnParticles(next.x, next.y - 16, '#fb7185', 22, 220);
  addPopup(next.x, next.y - 68, `🔄 RIVAL TAG: ${next.name.toUpperCase()}!`, '#fda4af', 1.0);
  sound.dash();
  if (typeof triggerRivalCallout === 'function') triggerRivalCallout('tag');
  syncHUD();
  return true;
}

function findBestNearbyPickup(e, p, pers) {
  if (!state.pickups || state.pickups.length === 0) return null;
  let best = null, bestScore = 0;
  const hpRatio = e.hp / e.maxHp;
  for (const item of state.pickups) {
    const dE = Math.hypot(item.x - e.x, item.y - e.y);
    if (dE > 420) continue;
    const dP = Math.hypot(item.x - p.x, item.y - p.y);
    let val = 1.0;
    if (item.kind === 'oran_berry' || item.kind === 'honey') {
      val = hpRatio < 0.65 ? (2.6 - hpRatio * 2.0) : 0.35;
    } else if (item.kind === 'power_seed' || item.kind === 'blast_seed') {
      val = 2.1;
    } else if (item.kind === 'mega_shard') {
      val = e.isMega ? 0.5 : 1.7;
    }
    if (dE < dP + 40) val *= 1.35;
    const score = (val * pers.itemBias) / Math.max(80, dE) * 200;
    if (score > bestScore && score > 0.85) { bestScore = score; best = item; }
  }
  return best;
}

function getHazardAvoidVector(e) {
  let ax = 0, ay = 0;
  const ti = getTileAt(e.x, e.y);
  if (ti && (ti.tile.kind === 'magma' || (ti.tile.kind === 'fire' && e.type !== 'FIRE') || (ti.tile.kind === 'poison' && e.type !== 'GHOST'))) {
    // Push toward center of arena away from hazard tile
    const cx = state.worldW * 0.5 - e.x;
    const cy = state.worldH * 0.5 - e.y;
    const cl = Math.hypot(cx, cy) || 1;
    ax += (cx / cl) * 1.8;
    ay += (cy / cl) * 1.8;
  }
  for (const h of state.hazards) {
    if (h.ownerIsPlayer) {
      const d = Math.hypot(e.x - h.x, e.y - h.y);
      if (d < h.radius + 36) {
        const dx = (e.x - h.x) / (d || 1);
        const dy = (e.y - h.y) / (d || 1);
        ax += dx * 2.0;
        ay += dy * 2.0;
      }
    }
  }
  if (state.icicles) {
    for (const ic of state.icicles) {
      const d = Math.hypot(e.x - ic.x, e.y - ic.y);
      if (d < ic.r + 32) {
        ax += ((e.x - ic.x) / (d || 1)) * 2.2;
        ay += ((e.y - ic.y) / (d || 1)) * 2.2;
      }
    }
  }
  return { ax, ay };
}

function findNearestHighGroundDir(e) {
  let best = null, bestD = 340;
  const cr = Math.floor(e.y / TILE_SIZE);
  const cc = Math.floor(e.x / TILE_SIZE);
  for (let dr = -9; dr <= 9; dr += 2) {
    for (let dc = -9; dc <= 9; dc += 2) {
      const r = cr + dr, c = cc + dc;
      if (r < 2 || r >= GRID_ROWS - 2 || c < 2 || c >= GRID_COLS - 2) continue;
      const t = state.grid[r][c];
      if (t.elev > 0 && t.kind !== 'magma') {
        const tx = (c + 0.5) * TILE_SIZE;
        const ty = (r + 0.5) * TILE_SIZE;
        const d = Math.hypot(tx - e.x, ty - e.y);
        if (d < bestD) { bestD = d; best = { x: tx, y: ty, d }; }
      }
    }
  }
  return best;
}

function updateEnemyAI(dt) {
  const e = activeEnemy();
  const p = activePlayer();
  if (!e || !p || e.hp <= 0 || p.hp <= 0 || e.paraStun > 0 || (e.hitStun || 0) > 0) return;

  const prof = getAiProfile();
  const pers = getRivalPersonality();

  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const dist = Math.hypot(dx, dy) || 1;
  e.faceAngle = Math.atan2(dy, dx);
  e.facing = dx >= 0 ? 1 : -1;

  if (state.mode === 'training' && !state.trainingDummySpar) {
    e.moving = false;
    e.vx = 0;
    e.vy = 0;
    return;
  }

  // Low-HP comeback callout once per fighter
  if (!e.lowHpBarked && (e.hp / e.maxHp) < 0.32) {
    e.lowHpBarked = true;
    if (typeof triggerRivalCallout === 'function') triggerRivalCallout('lowHp');
  }

  let spdMult = prof.spdMult;
  if (e.slowStart) spdMult *= 0.62;
  else if (e.slowStartAwakened) spdMult *= 1.08;
  if (e.isMega) spdMult *= 1.18;
  if (e.unburdenTimer > 0) spdMult *= 1.24;
  if (e.speedBoostStacks > 0) spdMult *= 1 + e.speedBoostStacks * 0.11;
  if (e.statuses.paralyze > 0) spdMult *= 0.7;
  if (e.statuses.frost > 0) spdMult *= 0.68;
  if (e.statuses.soaked > 0) spdMult *= 0.9;
  if (state.activeRivalTrainerId === 'gold') spdMult *= 1.08;
  if (state.arenaKey === 'volt_spire' && e.type === 'ELECTRIC') spdMult *= 1.18;
  if (state.fieldEffect && state.fieldEffect.kind === 'electric_overcharge' && e.type === 'ELECTRIC') spdMult *= 1.22;

  // Handle active Rival Charged Heavy release!
  if (e.chargingHeavy) {
    e.moving = false;
    if ((e.heavyChargeTimer || 0) >= 0.36) {
      e.chargingHeavy = false;
      e.heavyChargeTimer = 0;
      e.aiAimAngle = Math.atan2(dy, dx);
      performMove1(e, p, false, true);
      e.aiAimAngle = null;
      return;
    }
    return;
  }

  // Handle active Rival Protect Guard timer
  if (e.guarding) {
    e.aiGuardTimer = (e.aiGuardTimer || 0) - dt;
    e.moving = false;
    if (e.aiGuardTimer <= 0 || (e.guardHp || 0) < 22 || (e.guardBrokenCd || 0) > 0) {
      e.guarding = false;
      e.guardCd = 0.85;
    } else {
      return;
    }
  }

  // Handle telegraphed Move2 / Ult release
  if (e.telegraphTimer > 0) {
    e.moving = false;
    e.telegraphTimer -= dt;
    if (e.telegraphTimer <= 0) {
      if (e.telegraphKind === 'ult') {
        performUltimate(e, p, false);
      } else if (e.telegraphKind === 'move2') {
        const projSpd = (e.move2 && e.move2.speed) ? e.move2.speed : 480;
        e.aiAimAngle = computeLeadAimAngle(e, p, projSpd, prof.leadAim);
        performMove2(e, p, false);
        e.aiAimAngle = null;
      }
      e.telegraphKind = null;
    }
    return;
  }

  // 1. Arena-Wide Cataclysm Survival Reaction
  if (state.cataclysm && state.cataclysm.phase === 'telegraph') {
    if (state.cataclysm.kind === 'tidal_surf' && getElevAt(e.x, e.y) <= 0 && !e.isFlying) {
      const hg = findNearestHighGroundDir(e);
      if (hg && e.cdDash <= 0) {
        performDash(e, hg.x - e.x, hg.y - e.y);
        return;
      }
    } else if (state.cataclysm.ownerIsPlayer && e.cdDash <= 0 && Math.random() < 0.15) {
      performDash(e, -dy, dx);
      return;
    }
  }

  // 2. Counter-Beam Reaction -> Epic Beam Clashes!
  const playerBeaming = p.beamCast || state.beams.some(b => b.ownerIsPlayer && b.life > 0.2 && (b.vfx === 'qcf_beam' || b.vfx === 'ice_beam'));
  if (playerBeaming && e.cd2 <= 0 && !e.beamCast && dist < 460 && Math.random() < prof.beamClashChance) {
    e.aiAimAngle = computeLeadAimAngle(e, p, 740, prof.leadAim * 0.5);
    performQcfBeam(e, p, false);
    e.aiAimAngle = null;
    return;
  }

  // 3. Reactive Defense (Protect Guard / Just-Guard / Mewtwo Psychic / Side-Dash)
  const incomingProj = state.projectiles.find(pr => pr.ownerIsPlayer && Math.hypot(pr.x - e.x, pr.y - (e.y - 12)) < 135);
  const playerThreatMelee = (p.activeSwing && dist < (p.move1.range + 42)) || (p.chargingHeavy && dist < (p.move1.range + 62))
    || (p.comboStep >= 3 && p.comboWindow > 0 && dist < (p.move1.range + 60)); // read mid-string pressure
  if ((incomingProj || playerThreatMelee) && (e.aiDefendCd || 0) <= 0) {
    // Mewtwo Psychic Parry first!
    if (incomingProj && e.id === 'mewtwo' && e.cd2 <= 0 && Math.random() < Math.min(0.92, prof.guardChance + 0.25)) {
      performMove2(e, p, false);
      e.aiDefendCd = 0.55;
      return;
    }
    // Finisher Projectile Slicing when close!
    if (incomingProj && e.cd1 <= 0 && e.comboStep === 2 && dist < 160 && Math.random() < 0.5) {
      performMove1(e, p, false, false);
      e.aiDefendCd = 0.45;
      return;
    }
    // Active Protect Guard (with Just-Guard roll & 0.85s anti-spam Guard Cooldown!)
    const canGuard = (e.guardCd || 0) <= 0 && (e.guardBrokenCd || 0) <= 0 && (e.guardHp || 0) > 32 && !e.beamCast;
    if (canGuard && Math.random() < Math.min(0.88, prof.guardChance * pers.guardBias)) {
      e.guarding = true;
      e.aiGuardTimer = 0.28 + Math.random() * 0.24;
      e.aiDefendCd = 0.7;
      if (Math.random() < prof.justGuardChance * pers.guardBias) {
        e.guardJustTimer = 0.18;
      }
      return;
    }
    // Side-dash evade
    if ((e.maxDashCharges > 1 ? e.dashCharges > 0 : e.cdDash <= 0) && Math.random() < prof.guardChance) {
      const sx = incomingProj ? -incomingProj.vy : -dy;
      const sy = incomingProj ? incomingProj.vx : dx;
      performDash(e, sx, sy);
      e.aiDefendCd = 0.6;
      return;
    }
  }
  if ((e.aiDefendCd || 0) > 0) e.aiDefendCd = Math.max(0, e.aiDefendCd - dt);

  // 4. Combo Continuation & Hit-Confirm Cancels (Combat Overhaul mastery!)
  const playerIsGhost = p.type === 'GHOST' && e.move1.type !== 'GHOST' && e.move1.type !== 'DARK';
  // Point-Blank Pulse cancel after hit 2 (or hit 5 on extended strings)
  if (e.comboWindow > 0 && e.comboHitConfirm && e.cd2 <= 0 && dist <= 92 && !playerIsGhost
      && (e.comboStep === 2 || (getComboLength(e, false) === 6 && e.comboStep === 5))
      && Math.random() < 0.30 + prof.guardChance * 0.3) {
    e.aiComboLeft = 0;
    performMove2(e, p, false);
    return;
  }
  if ((e.aiComboLeft || 0) > 0 && !playerIsGhost && dist <= e.move1.range + 28 && e.cd1 <= 0) {
    e.aiComboLeft -= 1;
    performMove1(e, p, false, false);
    return;
  }
  if ((e.cancelWindow || 0) > 0 && e.cd2 <= 0 && dist < 190 && prof.comboDepth >= 3 && Math.random() < 0.42) {
    e.cancelWindow = 0;
    e.aiAimAngle = computeLeadAimAngle(e, p, (e.move2 && e.move2.speed) || 480, prof.leadAim);
    performMove2(e, p, false);
    e.aiAimAngle = null;
    return;
  }

  // 5. Periodic Tactical Brain Tick
  e.aiThink = (e.aiThink || 0) - dt;
  if (e.aiThink <= 0) {
    const isRushdown = e.style === 'rushdown' || e.style === 'assassin' || e.style === 'wrecker';
    e.aiThink = prof.reaction * (isRushdown ? 0.85 : 1.05) + Math.random() * (prof.reaction * 0.55);
    e.aiStrafeDir = Math.random() < 0.5 ? 1 : -1;

    // 3v3 / 6v6 Tactical Tag-Out check
    if (tryRivalTacticalTag(e, p, prof)) return;

    // Auto-Mega check
    if (!e.isMega && e.megaCharge >= 100 && e.hp > 0) {
      performMegaEvolution(e, p, false);
      return;
    }

    // Ultimate check
    if (e.ultCharge >= 100 && dist < 275) {
      e.telegraphTimer = Math.max(0.28, prof.reaction * 0.95 + 0.14);
      e.telegraphKind = 'ult';
      setFighterAnim(e, 'Charge', 0.4);
      addPopup(e.x, e.y - 56, '⚠ ULT!', '#facc15', 1);
      return;
    }

    // Guard-Break Punish: if player is holding Protect Guard, charge a Charged Heavy!
    if (p.guarding && !playerIsGhost && dist < e.move1.range + 65 && e.cd1 <= 0 && Math.random() < prof.chargedHeavyChance) {
      e.chargingHeavy = true;
      e.heavyChargeTimer = 0;
      addPopup(e.x, e.y - 60, '⚡ HEAVY CHARGE!', '#facc15', 0.88);
      return;
    }

    // Punish Dizzy/Stunned player with Charged Heavy or QCF Beam!
    if (p.paraStun > 0.35 && dist < 280) {
      if (!playerIsGhost && dist < e.move1.range + 50 && e.cd1 <= 0) {
        e.chargingHeavy = true;
        e.heavyChargeTimer = 0;
        addPopup(e.x, e.y - 60, '⚡ PUNISH!', '#facc15', 0.9);
        return;
      } else if (e.cd2 <= 0 && !e.beamCast) {
        e.aiAimAngle = Math.atan2(dy, dx);
        performQcfBeam(e, p, false);
        e.aiAimAngle = null;
        return;
      }
    }

    // Choose Tactical AI State
    const bestItem = findBestNearbyPickup(e, p, pers);
    const playerHigher = getElevAt(p.x, p.y) > getElevAt(e.x, e.y);
    const eElev = getElevAt(e.x, e.y);
    const nearHg = (!e.isFlying && e.type !== 'GHOST' && eElev <= 0) ? findNearestHighGroundDir(e) : null;

    if (bestItem) {
      e.aiState = 'HUNT_ITEM';
      e.aiTargetItem = bestItem;
    } else if (nearHg && (playerHigher || Math.random() < 0.25 * pers.highGroundBias)) {
      e.aiState = 'SEEK_HIGH_GROUND';
      e.aiTargetPos = nearHg;
    } else if ((e.hp / e.maxHp) < 0.28 && e.cd1 > 0.2 && e.cd2 > 0.5) {
      e.aiState = 'RETREAT';
    } else if (isRushdown || pers.aggression >= 1.2) {
      e.aiState = 'PRESSURE';
    } else {
      e.aiState = dist < 130 ? 'PRESSURE' : 'ZONING';
    }

    // Gap-close dash or cliff-climb dash
    if ((e.aiState === 'PRESSURE' || playerHigher) && dist > 95 && dist < 270 && (e.maxDashCharges > 1 ? e.dashCharges > 0 : e.cdDash <= 0) && Math.random() < 0.42 * pers.aggression) {
      performDash(e, dx, dy);
      return;
    }

    // Melee Combo Opener
    if (!playerIsGhost && dist <= e.move1.range + 20 && e.cd1 <= 0) {
      const chain = getComboLength(e, false);
      const depthByTier = { casual: 2, rival: 3, ace: 4, champion: 5 }[state.difficulty] || 2;
      e.aiComboLeft = Math.max(0, Math.min(chain - 1, chain === 6 ? depthByTier : 2));
      performMove1(e, p, false, false);
      return;
    }

    // QCF Beam (Ace/Champion loves firing QCF beams at mid-long range or near Crystal Pillars!)
    if (e.cd2 <= 0 && !e.beamCast && !p.stealthed && dist > 170 && dist < 410 && Math.random() < prof.beamClashChance * 0.45) {
      e.aiAimAngle = computeLeadAimAngle(e, p, 740, prof.leadAim * 0.7);
      performQcfBeam(e, p, false);
      e.aiAimAngle = null;
      return;
    }

    // Special Move 2
    const wantMove2 = playerIsGhost || (e.move2.kind === 'quake' || e.move2.kind === 'psychic_parry' || e.move2.kind === 'gust'
      ? dist < (e.move2.radius + 16)
      : dist > 90);
    if (wantMove2 && e.cd2 <= 0 && !p.stealthed) {
      e.telegraphTimer = Math.max(0.18, prof.reaction * 0.65);
      e.telegraphKind = 'move2';
      setFighterAnim(e, 'Charge', 0.3);
      return;
    }
  }

  if (e.statuses.root > 0 || e.dashTimer > 0) { e.moving = false; return; }

  // 6. State-Driven Movement + Hazard Avoidance + Smooth Inertia
  const prefByStyle = {
    rushdown: 68, wrecker: 76, assassin: 92, duelist: 108, bruiser: 124,
    telekinetic: 175, juggernaut: 180, trickster: 190, zoner: 205,
    skyboss: 140, ninja: 168, frost: 82
  };
  const prefDist = (prefByStyle[e.style] || 145) / Math.max(0.85, pers.aggression);

  let mx = 0, my = 0;
  if (e.aiState === 'HUNT_ITEM' && e.aiTargetItem && state.pickups.includes(e.aiTargetItem)) {
    const idx = e.aiTargetItem.x - e.x;
    const idy = e.aiTargetItem.y - e.y;
    const il = Math.hypot(idx, idy) || 1;
    mx = idx / il;
    my = idy / il;
  } else if (e.aiState === 'SEEK_HIGH_GROUND' && e.aiTargetPos) {
    const hdx = e.aiTargetPos.x - e.x;
    const hdy = e.aiTargetPos.y - e.y;
    const hl = Math.hypot(hdx, hdy) || 1;
    mx = hdx / hl;
    my = hdy / hl;
    if (hl < 28) e.aiState = 'PRESSURE';
  } else if (e.aiState === 'RETREAT') {
    mx = -(dx / dist) * 0.85 + (-dy / dist) * 0.45 * (e.aiStrafeDir || 1);
    my = -(dy / dist) * 0.85 + (dx / dist) * 0.45 * (e.aiStrafeDir || 1);
  } else {
    if (dist > prefDist + 20) { mx = dx / dist; my = dy / dist; }
    else if (dist < prefDist - 35) { mx = -(dx / dist) * 0.65; my = -(dy / dist) * 0.65; }
    mx += (-dy / dist) * 0.58 * (e.aiStrafeDir || 1);
    my += (dx / dist) * 0.58 * (e.aiStrafeDir || 1);
  }

  // Hazard avoidance steering
  const haz = getHazardAvoidVector(e);
  mx += haz.ax;
  my += haz.ay;

  // Obstacle-avoidance whisker for boulders/trees (for grounded non-ghosts)
  if (!e.isFlying && e.type !== 'GHOST') {
    for (const rk of state.rocks) {
      const rdx = e.x - rk.x, rdy = e.y - rk.y;
      const rd = Math.hypot(rdx, rdy) || 1;
      if (rd < rk.r + 44) {
        mx += (rdx / rd) * 1.1;
        my += (rdy / rd) * 1.1;
      }
    }
  }

  const mlen = Math.hypot(mx, my) || 1;
  const maxSpd = e.speed * spdMult;
  const targetVx = (mx / mlen) * maxSpd;
  const targetVy = (my / mlen) * maxSpd;
  const curTi = getTileAt(e.x, e.y);
  const onIce = curTi && curTi.tile.kind === 'ice' && e.type !== 'ICE' && !e.isFlying;
  const accel = onIce ? 5.5 : 15.0;
  const blend = Math.min(1, accel * dt);

  e.vx = (e.vx || 0) + (targetVx - (e.vx || 0)) * blend;
  e.vy = (e.vy || 0) + (targetVy - (e.vy || 0)) * blend;
  e.moving = Math.hypot(e.vx, e.vy) > 14;

  const nx = e.x + e.vx * dt;
  const ny = e.y + e.vy * dt;
  moveFighterWithElevation(e, nx, ny);
  resolveFighterRockCollision(e);
}
