// ==================== GAME LOOP & ENVIRONMENT TICK ====================
function updateFighterState(f, dt, isPlayer) {
  const rival = isPlayer ? activeEnemy() : activePlayer();
  // Mewtwo Pressure passive: slows nearby rival cooldown recovery by 22%!
  const underPressure = rival && rival.hp > 0 && rival.id === 'mewtwo' && Math.hypot(rival.x - f.x, rival.y - f.y) <= 280;
  // Blaziken Speed Boost, Mega Evolution & Harsh Sun cooldown acceleration!
  const boostCdMult = (1 + (f.speedBoostStacks || 0) * 0.12) * (f.isMega ? 1.25 : 1.0);
  const manorGhostCd = (state.arenaKey === 'haunted_manor' && f.type === 'GHOST') ? 1.33 : 1.0;
  const sunCdMult = (state.weather && state.weather.kind === 'sun' && (f.type === 'FIRE' || f.type === 'GRASS')) ? 1.25 : 1.0;
  const cdRate = dt * boostCdMult * manorGhostCd * (underPressure ? 0.78 : 1.0);

  // Beam Cast 0.35s Wind-Up Animation (continuously tracks rival so beams never snap on clash!)
  if (f.beamCast) {
    f.beamCast.timer -= dt;
    f.moving = false;
    if (rival && rival.hp > 0) {
      f.beamCast.angle = Math.atan2((rival.y - 14) - (f.y - 14), rival.x - f.x);
      f.faceAngle = f.beamCast.angle;
      f.facing = Math.cos(f.beamCast.angle) >= 0 ? 1 : -1;
    }
    if (state.particles.length < 240 && Math.random() < 0.65) {
      const ang = Math.random() * Math.PI * 2;
      state.particles.push({
        x: f.x + Math.cos(ang) * 34, y: f.y - 14 + Math.sin(ang) * 34,
        vx: -Math.cos(ang) * 140, vy: -Math.sin(ang) * 140,
        size: 4, color: f.beamCast.cfg.color, shape: 'square', rot: 0, life: 0.18, maxLife: 0.18
      });
    }
    if (f.beamCast.timer <= 0) {
      const bc = f.beamCast;
      f.beamCast = null;
      fireBeamWithRicochet(f, rival, bc.isPlayer, bc.angle, bc.cfg);
    }
  }

  // Auto Mega Evolution / Dynamax the moment Mega Gauge hits 100%! (Disabled in Dummy Test Mode so Mega is toggleable!)
  if (state.mode !== 'training' && !f.isMega && f.megaCharge >= 100 && f.hp > 0 && state.koSlowMo <= 0 && !state.beamClash) {
    performMegaEvolution(f, rival, isPlayer);
  }

  if (f.isMega) {
    if (state.mode === 'training') {
      f.megaTimer = f.megaDuration || 14;
    } else {
      f.megaTimer -= dt;
    }
    if (state.particles.length < 240 && Math.random() < 0.25) {
      const auraCol = (f.mega && f.mega.aura) || '#f0abfc';
      state.particles.push({
        x: f.x + (Math.random() - 0.5) * 38, y: f.y - 8 + (Math.random() - 0.5) * 26,
        vx: (Math.random() - 0.5) * 24, vy: -30 - Math.random() * 45,
        size: 4, color: Math.random() < 0.5 ? auraCol : '#38bdf8', shape: 'square', rot: 0, life: 0.35, maxLife: 0.35
      });
    }
    if (f.megaTimer <= 0) {
      f.isMega = false;
      f.isDynamax = false;
      f.megaTimer = 0;
      f.type = f.baseType || f.type;
      addPopup(f.x, f.y - 54, 'MEGA ENDED', '#cbd5e1', 0.8);
    }
  }

  f.cd1 = Math.max(0, f.cd1 - cdRate);
  f.cd2 = Math.max(0, f.cd2 - cdRate * sunCdMult);
  f.cdDash = Math.max(0, f.cdDash - cdRate);
  f.cdUlt = Math.max(0, (f.cdUlt || 0) - cdRate);
  // Wizard of Legend Signature Charge Decay (drains if you stop landing hits for >1.45s)
  if ((f.ultCharge || 0) > 0 && isPlayer) {
    f.ultDecayGrace = Math.max(0, (f.ultDecayGrace || 0) - dt);
    if (f.ultDecayGrace <= 0) {
      f.ultCharge = Math.max(0, f.ultCharge - 6.5 * dt);
    }
  }
  if (state.mode === 'training' && isPlayer) {
    f.cd1 = 0;
    f.cd2 = 0;
    f.cdDash = 0;
    f.dashCharges = f.maxDashCharges;
    f.ultCharge = 100;
    f.guardHp = 100;
    f.guardBrokenCd = 0;
  }
  if (f.maxDashCharges > 1 && f.dashCharges < f.maxDashCharges && f.cdDash <= 0) {
    f.dashCharges += 1;
    if (f.dashCharges < f.maxDashCharges) f.cdDash = f.dashCd || 1.0;
  }

  f.iframe = Math.max(0, f.iframe - dt);
  if ((f.counterCastTimer || 0) > 0) f.counterCastTimer = Math.max(0, f.counterCastTimer - dt);
  if ((f.deoxysTempoTimer || 0) > 0) f.deoxysTempoTimer = Math.max(0, f.deoxysTempoTimer - dt);
  f.hitFlash = Math.max(0, f.hitFlash - dt);
  f.lungeTimer = Math.max(0, f.lungeTimer - dt);
  f.stealthBreakTimer = Math.max(0, f.stealthBreakTimer - dt);
  f.paraStun = Math.max(0, f.paraStun - dt);
  f.hitStun = Math.max(0, (f.hitStun || 0) - dt);
  f.stunImmune = Math.max(0, (f.stunImmune || 0) - dt);
  f.stunTimer = Math.max(0, (f.stunTimer || 0) - dt);
  f.airTimer = Math.max(0, (f.airTimer || 0) - dt);
  if ((f.stunGauge || 0) > 0 && f.stunTimer <= 0) {
    f.stunIdle = (f.stunIdle || 0) - dt;
    if (f.stunIdle <= 0) {
      f.stunGauge = Math.max(0, f.stunGauge - 8 * dt); // drains when not under pressure
      if (f.stunGauge < 100) f.stunWarned = false;
    }
  }
  f.guardCd = Math.max(0, (f.guardCd || 0) - dt);
  f.ultLockCd = Math.max(0, (f.ultLockCd || 0) - dt);
  f.recentHitTimer = Math.max(0, (f.recentHitTimer || 0) - dt);
  f.dewHealCd = Math.max(0, (f.dewHealCd || 0) - dt);

  // Signature Ultimate: Full-Body Charge Rush (Volt Tackle, Flare Blitz, Giga Impact, etc.!)
  if (f.ultRush) {
    const ur = f.ultRush;
    ur.timer -= dt;
    if (rival && rival.hp > 0) {
      const ang = Math.atan2(rival.y - f.y, rival.x - f.x);
      f.faceAngle = ang;
      f.facing = Math.cos(ang) >= 0 ? 1 : -1;
      moveFighterWithElevation(f, f.x + Math.cos(ang) * ur.speed * dt, f.y + Math.sin(ang) * ur.speed * dt);
      resolveFighterRockCollision(f);
      if (Math.random() < 0.75) {
        spawnParticles(f.x, f.y - 12, ur.color, 3, 180);
        applyElementToTerrain(f.x, f.y, ur.type, ur.isPlayer, 40);
      }
      if (!ur.hitDone) {
        const fhb = getFighterHitbox(f), rhb = getFighterHitbox(rival);
        if (Math.hypot(rhb.x - fhb.x, rhb.y - fhb.y) <= fhb.r + rhb.r + 14) {
          ur.hitDone = true;
          ur.timer = 0;
          if (ur.crater && typeof carveCrater === 'function') carveCrater(rival.x, rival.y, 2.5, 'rubble');
          state.slashes.push({ x: rhb.x, y: rhb.y, angle: 0, radius: 170, color: ur.color, vfx: 'mega_burst', life: 0.45, maxLife: 0.45, isRing: true });
          spawnHitSpark(rhb.x, rhb.y, 'explosion', 1.85, 0.42);
          applyDamage(f, rival, ur.dmg, ur.type, ur.isPlayer, true, false, true, true);
        }
      }
    }
    if (ur.timer <= 0) f.ultRush = null;
  }

  // Signature Ultimate: Anime 5-Hit Blink Flurry (Close Combat, Gallade, Absol, Gengar!)
  if (f.ultFlurry) {
    const uf = f.ultFlurry;
    uf.tick -= dt;
    if (uf.tick <= 0 && rival && rival.hp > 0) {
      uf.tick = 0.095;
      uf.hitsLeft -= 1;
      const sideAng = (uf.hitsLeft * 1.35) + Math.random() * 0.4;
      f.x = Math.max(52, Math.min(state.worldW - 52, rival.x + Math.cos(sideAng) * 58));
      f.y = Math.max(56, Math.min(state.worldH - 44, rival.y + Math.sin(sideAng) * 44));
      f.faceAngle = Math.atan2(rival.y - f.y, rival.x - f.x);
      f.facing = Math.cos(f.faceAngle) >= 0 ? 1 : -1;
      setFighterAnim(f, 'Attack', 0.20, true);
      state.slashes.push({ x: rival.x, y: rival.y - 14, angle: f.faceAngle, radius: 78, color: uf.color, vfx: 'psycho_cut', life: 0.22, maxLife: 0.22 });
      spawnParticles(rival.x, rival.y - 14, uf.color, 10, 210);
      sound.slash();
      applyDamage(f, rival, uf.dmgPerHit, uf.type, uf.isPlayer, uf.hitsLeft === 0, false, true, true);
      if (uf.hitsLeft <= 0) f.ultFlurry = null;
    } else if (!rival || rival.hp <= 0) {
      f.ultFlurry = null;
    }
  }
  f.parryWindow = Math.max(0, (f.parryWindow || 0) - dt);
  f.postDashBuff = Math.max(0, (f.postDashBuff || 0) - dt);
  f.unburdenTimer = Math.max(0, (f.unburdenTimer || 0) - dt);
  f.powerBuffTimer = Math.max(0, (f.powerBuffTimer || 0) - dt);
  f.cancelWindow = Math.max(0, (f.cancelWindow || 0) - dt);
  f.guardJustTimer = Math.max(0, (f.guardJustTimer || 0) - dt);
  f.guardBrokenCd = Math.max(0, (f.guardBrokenCd || 0) - dt);
  f.guarding = false;
  f.chargingHeavy = false;
  f.chargingSpecial = false;
  // Dynamic Mid-Battle Evolution!
  if (state.evolutionMode && (f.evoExp || 0) >= 48 && typeof evolveFighterStage === 'function') {
    f.evoExp = 0;
    evolveFighterStage(f, 1);
  }
  // Spore Bloom Weather: gentle HP regen for Grass & Bug fighters!
  if (state.weather && state.weather.kind === 'spore_bloom' && (f.type === 'GRASS' || f.type === 'BUG') && f.hp > 0 && f.hp < f.maxHp) {
    f.hp = Math.min(f.maxHp, f.hp + dt * 2.5);
  }
  f.phaseHideCd = Math.max(0, (f.phaseHideCd || 0) - dt);
  if (f.phasedInTerrain) {
    f.phaseHideTimer -= dt;
    if (f.phaseHideTimer <= 0) {
      f.phasedInTerrain = false;
      f.phaseHideTimer = 0;
      f.phaseHideCd = state.arenaKey === 'haunted_manor' ? 2.6 : 3.5;
      resolveFighterRockCollision(f);
      addPopup(f.x, f.y - 54, '👻 PHASE ENDED!', '#a855f7', 0.82);
      spawnParticles(f.x, f.y - 12, '#a855f7', 14, 160);
    }
  }
  f.comboWindow = Math.max(0, (f.comboWindow || 0) - dt);
  if (f.comboWindow <= 0) f.comboStep = 0;

  if (f.speedBoostTimer > 0) {
    f.speedBoostTimer -= dt;
    if (f.speedBoostTimer <= 0) f.speedBoostStacks = 0;
  }

  // Tekken-Style 60fps Frame State Machine (startup -> active -> recovery -> idle)
  if ((f.frameHudTimer || 0) > 0) f.frameHudTimer = Math.max(0, f.frameHudTimer - dt);
  if (f.moveState && f.moveState !== 'idle') {
    if (f.paraStun > 0 || (f.hitStun || 0) > 0 || f.hp <= 0) {
      f.moveState = 'idle';
      f.stateTimer = 0;
      f.pendingCast = null;
    } else {
      f.stateTimer = (f.stateTimer || 0) - dt;
      if (f.stateTimer <= 0) {
        if (f.moveState === 'startup') {
          if (typeof finishMoveStartupAndFire === 'function') finishMoveStartupAndFire(f);
        } else if (f.moveState === 'active') {
          const fd = (typeof MOVE_FRAME_DATA !== 'undefined' && f.lastMoveKey) ? MOVE_FRAME_DATA[f.lastMoveKey] : null;
          const recFrames = fd ? (f.moveHitConfirmed ? fd.recHit : fd.recWhiff) : 16;
          f.moveState = 'recovery';
          f.stateTimer = recFrames * (typeof FRAME_SEC !== 'undefined' ? FRAME_SEC : (1 / 60));
          f.stateMaxTimer = f.stateTimer;
        } else {
          // Exiting recovery: whiffing Basic 1 or 2 resets the combo string!
          if (!f.moveHitConfirmed && (f.lastMoveKey === 'basic1' || f.lastMoveKey === 'basic2')) {
            f.comboStep = 0;
            f.comboWindow = 0;
          }
          f.moveState = 'idle';
          f.stateTimer = 0;
        }
      }
    }
  }

  // Phase 2: Universal 150ms Input Buffer (zero dropped inputs!)
  if (f.inputBuffer) {
    f.inputBuffer.timer -= dt;
    const b = f.inputBuffer;
    let fired = false;
    const canBufCast = typeof canActorCastMove === 'function' ? canActorCastMove(f, b.action) : true;
    if (b.action === 'move1' && canBufCast && f.cd1 <= 0 && rival) { performMove1(f, rival, isPlayer); fired = true; }
    else if (b.action === 'move2' && canBufCast && f.cd2 <= 0 && rival) { performMove2(f, rival, isPlayer); fired = true; }
    else if (b.action === 'qcf' && canBufCast && f.cd2 <= 0 && rival) { performQcfBeam(f, rival, isPlayer); fired = true; }
    else if (b.action === 'dash' && f.moveState !== 'startup' && (f.maxDashCharges > 1 ? f.dashCharges > 0 : f.cdDash <= 0)) { performDash(f, b.dx || 0, b.dy || 0); fired = true; }
    else if (b.action === 'ult' && canBufCast && (f.ultCharge >= 100 || (f.cdUlt || 0) <= 0) && rival) { performUltimate(f, rival, isPlayer); fired = true; }
    else if (b.action === 'tag' && state.tagCd <= 0 && isPlayer) { tagNextPlayer(); fired = true; }
    if (fired || b.timer <= 0) f.inputBuffer = null;
  }

  // Phase 1: Smooth Melee Lunge Velocity + Active 0.10s Sweep Hitbox + Projectile Slicing!
  if (Math.hypot(f.lungeVx || 0, f.lungeVy || 0) > 15) {
    const lnx = f.x + f.lungeVx * dt;
    const lny = f.y + f.lungeVy * dt;
    moveFighterWithElevation(f, lnx, lny);
    resolveFighterRockCollision(f);
    const lDrag = Math.pow(0.0008, dt);
    f.lungeVx *= lDrag;
    f.lungeVy *= lDrag;
  } else {
    f.lungeVx = 0; f.lungeVy = 0;
  }

  if (f.activeSwing) {
    const sw = f.activeSwing;
    sw.timer -= dt;
    const mhb = getMeleeSwingHitbox(f, sw);
    const fhb = getFighterHitbox(f);
    // Phase 7: Finishers & Charged Heavies slice incoming normal projectiles!
    if (sw.isFinisher || sw.isChargedHeavy) {
      for (let pi = state.projectiles.length - 1; pi >= 0; pi--) {
        const pr = state.projectiles[pi];
        const prRad = pr.radius || pr.r || 10;
        if (pr.ownerIsPlayer !== sw.isPlayer && !pr.heavy && Math.hypot(pr.x - mhb.x, pr.y - mhb.y) <= mhb.r + prRad) {
          spawnHitSpark(pr.x, pr.y, 'spark', 0.9, 0.20);
          addPopup(pr.x, pr.y - 24, '⚔️ SLICED!', '#fde047', 0.8);
          state.projectiles.splice(pi, 1);
        }
      }
    }
    if (!sw.hitDone && rival && rival.hp > 0) {
      const rhb = getFighterHitbox(rival);
      const dSwing = Math.hypot(rhb.x - mhb.x, rhb.y - mhb.y);
      const dBody  = Math.hypot(rhb.x - fhb.x, rhb.y - fhb.y);
      if (dSwing <= mhb.r + rhb.r || dBody <= fhb.r + rhb.r) {
        sw.hitDone = true;
        if (sw.wasStealthed) addPopup(f.x, f.y - 54, 'AMBUSH!', '#5eead4', 0.88);
        if (sw.isFinisher && !sw.isChargedHeavy) addPopup(mhb.x, mhb.y - 26, 'FINISHER!', '#fde047', 0.82);
        // Phase 7: Combo Finisher Dash Refund (50% Dash CD refunded on landing Finisher!)
        if (sw.isFinisher) f.cdDash = Math.max(0, f.cdDash * 0.5);
        f.hitMeta = { launcher: !!sw.isLauncher, super: !!sw.isSuper, step: sw.step };
        applyDamage(f, rival, Math.round(sw.dmgOut * sw.stealthBonus), sw.type, sw.isPlayer, sw.isFinisher, false, true);
        f.hitMeta = null;
      }
    }
    if (sw.timer <= 0) f.activeSwing = null;
  }

  const isHeavyWalk = !!(f.isHeavy || f.style === 'juggernaut' || f.id === 'blastoise');
  f.animTime += dt * (f.animState === 'Attack' ? 1.45 : (f.animState === 'Walk' ? (isHeavyWalk ? 0.82 : 1.28) : 1.0));
  if (f.animLock > 0) f.animLock = Math.max(0, f.animLock - dt);
  else f.animState = f.moving ? 'Walk' : 'Idle';

  // Smooth knockback slide with friction + Wall Splat & Cliff Drop check!
  if (Math.hypot(f.kbVx || 0, f.kbVy || 0) > 12) {
    const prevElev = getElevAt(f.x, f.y);
    f.x += f.kbVx * dt;
    f.y += f.kbVy * dt;
    const drag = Math.pow(0.0025, dt);
    f.kbVx *= drag;
    f.kbVy *= drag;
    // Phase 5: Knockback slide dust trail!
    if (state.particles.length < 240 && Math.hypot(f.kbVx, f.kbVy) > 130 && Math.random() < 0.45) {
      state.particles.push({
        x: f.x + (Math.random() - 0.5) * 14, y: f.y + 4,
        vx: -f.kbVx * 0.12, vy: -14 - Math.random() * 18,
        size: 4, color: '#cbd5e1', shape: 'square', rot: 0, life: 0.24, maxLife: 0.24
      });
    }
    resolveFighterRockCollision(f, true, f.lastKbAttacker, !!f.lastKbPlayerAttack);
    const newElev = getElevAt(f.x, f.y);
    if (prevElev > newElev && Math.hypot(f.kbVx, f.kbVy) > 110 && f.hp > 0) {
      f.hp = Math.max(0, f.hp - 8);
      addStunGauge(f, 12); // cliff drops build the stun gauge
      f.hitFlash = 0.16;
      if (f === activeEnemy() && state.stats) state.stats.cliffDrops += 1;
      state.shake = Math.max(state.shake, 9);
      spawnParticles(f.x, f.y, '#cbd5e1', 14, 180);
      addPopup(f.x, f.y - 62, '⬇️ CLIFF DROP! -8', '#fb923c', 0.92);
      if (f.hp <= 0) handleKO(f === activeEnemy());
      syncHUD();
    }
  } else {
    f.kbVx = 0;
    f.kbVy = 0;
  }

  if (f.dashTimer > 0) {
    f.dashTimer -= dt;
    f.afterimageTick = (f.afterimageTick || 0) - dt;
    if (f.afterimageTick <= 0) {
      f.afterimageTick = 0.032;
      state.afterimages.push({
        x: f.x, y: f.y, dex: f.dex, faceAngle: f.faceAngle, facing: f.facing,
        animState: f.animState, animTime: f.animTime,
        color: (TYPE_COLORS[f.type] && TYPE_COLORS[f.type].hex) || '#38bdf8',
        life: 0.30, maxLife: 0.30
      });
      // Charizard Wing Swoop leaves fire; Blastoise Rapid Spin sheds cerulean whirlpool wake; Weavile Ice Skate freezes water!
      if (f.id === 'charizard' && f.dashFlying) {
        applyElementToTerrain(f.x, f.y, 'FIRE', isPlayer, 26);
      } else if (f.id === 'blastoise') {
        applyElementToTerrain(f.x, f.y, 'WATER', isPlayer, 26);
        if (state.ripples && state.ripples.length < 32) {
          state.ripples.push({ x: f.x, y: f.y + 4, life: 0.45, maxLife: 0.45 });
        }
        spawnParticles(f.x, f.y - 6, Math.random() < 0.5 ? '#f0f9ff' : '#38bdf8', 3, 130);
      } else if (f.id === 'weavile') {
        applyElementToTerrain(f.x, f.y, 'ICE', isPlayer, 26);
      }
    }
    f.x += f.dashVx * dt;
    f.y += f.dashVy * dt;
    resolveFighterRockCollision(f);

    // Blastoise Rapid Spin (Physical NORMAL-type) & Garchomp Land-Shark Rush contact impact!
    if (f.dashRam && !f.dashHitDone && rival && rival.hp > 0 && Math.hypot(rival.x - f.x, rival.y - f.y) <= 46) {
      f.dashHitDone = true;
      const ramDmg = f.id === 'garchomp' ? 16 : 15;
      const ramType = f.dashRamPhysical ? 'NORMAL' : f.type;
      applyDamage(f, rival, ramDmg, ramType, isPlayer, true, false, true);
    }

    if (f.dashTimer <= 0) {
      f.dashFlying = false;
      f.dashArmored = false;
      f.dashRam = false;
      f.dashRamPhysical = false;
    }
  }
  if ((f.hydroSpinCd || 0) > 0) f.hydroSpinCd = Math.max(0, f.hydroSpinCd - dt);

  // Status decay & ticks
  for (const k of Object.keys(f.statuses)) {
    f.statuses[k] = Math.max(0, f.statuses[k] - dt);
  }

  // Check current terrain tile underfoot (Flying Pokemon hover unless Gravity Inversion is active!)
  const gravityActive = !!(state.fieldEffect && state.fieldEffect.kind === 'gravity_inversion');
  const effectivelyFlying = (f.dashFlying || f.isFlying) && !gravityActive;
  const ti = getTileAt(f.x, f.y);
  const rivalHasXray = rival && rival.hp > 0 && rival.id === 'luxray';
  f.stealthed = !!(ti && ti.tile.kind === 'tall_grass' && f.stealthBreakTimer <= 0 && !rivalHasXray);
  if (ti && !effectivelyFlying) {
    if (ti.tile.kind === 'burning') applyStatus(f, 'burn', 2.6);
    else if (ti.tile.kind === 'puddle') applyStatus(f, 'soaked', 2.2);
    else if (ti.tile.kind === 'electrified') applyStatus(f, 'paralyze', 2.6);
    else if (ti.tile.kind === 'magma' && f.type !== 'FIRE') applyStatus(f, 'burn', 2.4);
    else if (ti.tile.kind === 'quicksand' && f.dashTimer <= 0) {
      // Swirling Quicksand Pit pulls grounded fighters toward the center of the tile!
      const qcx = (ti.c + 0.5) * TILE_SIZE, qcy = (ti.r + 0.5) * TILE_SIZE;
      f.x += (qcx - f.x) * 1.4 * dt;
      f.y += (qcy - f.y) * 1.4 * dt;
    }
  }

  f.statusTick -= dt;
  if (f.statusTick <= 0 && f.hp > 0) {
    f.statusTick = 0.85;
    if (ti && !effectivelyFlying && ti.tile.kind === 'glass') applyDamage(null, f, 4, 'FIRE', !isPlayer, false, true);
    if (state.weather && state.weather.kind === 'sandstorm' && f.type !== 'ROCK' && f.type !== 'STEEL' && !effectivelyFlying) {
      applyDamage(null, f, 3, 'ROCK', !isPlayer, false, true);
    }
    if (f.statuses.burn > 0) applyDamage(null, f, 4, 'FIRE', !isPlayer, false, true);
    if (f.statuses.poison > 0) applyDamage(null, f, 4, 'GHOST', !isPlayer, false, true);
    if (f.statuses.paralyze > 0 && Math.random() < 0.35) {
      f.paraStun = 0.25;
      addPopup(f.x, f.y - 52, '⚡ STUN!', '#fde047', 0.78);
    }
  }
}

function updateEnvironment(dt) {
  // Tile Grid Timers (Wildfire Spread & Cooling)
  const toIgnite = [];
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const t = state.grid[r][c];
      if (t.eruptCd > 0) t.eruptCd = Math.max(0, t.eruptCd - dt);
      if (t.kind === 'burning') {
        t.timer -= dt;
        t.spreadCd -= dt;
        if (t.spreadCd <= 0) {
          t.spreadCd = 1.35;
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
          const [dc, dr] = dirs[Math.floor(Math.random() * 4)];
          const nr = r + dr, nc = c + dc;
          if (state.grid[nr] && state.grid[nr][nc] && (state.grid[nr][nc].kind === 'grass' || state.grid[nr][nc].kind === 'tall_grass')) {
            toIgnite.push([nr, nc]);
          }
        }
        if (t.timer <= 0) t.kind = 'scorched';
      } else if (t.kind === 'puddle' || t.kind === 'electrified' || t.kind === 'ice') {
        if (t.permanentPool && t.kind === 'puddle') {
          t.timer = 99;
        } else {
          const basinSlow = (t.elev || 0) < 0 ? 0.6 : 1.0;
          t.timer -= dt * basinSlow;
          if (t.timer <= 0) {
            t.kind = (t.kind === 'electrified' || t.kind === 'ice') ? 'puddle' : (t.baseKind || (state.arenaKey === 'verdant_plains' ? 'grass' : (state.arenaKey === 'glacial_cavern' ? 'snow' : 'stone')));
            if (t.kind === 'puddle') t.timer = t.permanentPool ? 99 : 4.0;
          }
        }
      } else if (t.kind === 'wet_stone' || t.kind === 'starlight_clover') {
        t.timer -= dt;
        if (t.timer <= 0) {
          t.kind = t.baseKind || (t.kind === 'wet_stone' ? 'flagstone' : 'clover_bed');
        }
      } else if (t.kind === 'scorched' && t.timer > 0) {
        t.timer -= dt;
        if (t.timer <= 0) t.kind = t.baseKind || 'grass';
      }
    }
  }
  if (state.runestones) {
    state.runestones.forEach(rs => {
      if (rs.cd > 0) rs.cd = Math.max(0, rs.cd - dt);
      if (rs.timer > 0) {
        rs.timer = Math.max(0, rs.timer - dt);
        if (rs.timer <= 0) { rs.chargeType = null; rs.color = '#94a3b8'; }
      }
    });
  }
  if (state.braziers) {
    state.braziers.forEach(bz => {
      if (bz.flareTimer > 0) bz.flareTimer = Math.max(0, bz.flareTimer - dt);
    });
  }
  if (state.reflectingPools) {
    state.reflectingPools.forEach(rp => {
      if (rp.electrified > 0) rp.electrified = Math.max(0, rp.electrified - dt);
      if (rp.steamCd > 0) rp.steamCd = Math.max(0, rp.steamCd - dt);
    });
  }
  if (state.groundDecals) {
    for (let i = state.groundDecals.length - 1; i >= 0; i--) {
      const dec = state.groundDecals[i];
      dec.life -= dt;
      if (dec.electrified > 0) dec.electrified = Math.max(0, dec.electrified - dt);
      if (dec.life <= 0) state.groundDecals.splice(i, 1);
    }
  }
  toIgnite.forEach(([r, c]) => {
    state.grid[r][c].kind = 'burning';
    state.grid[r][c].timer = 3.2;
    state.grid[r][c].spreadCd = 1.6;
  });

  // Flammable Trees: Canopy Wildfires spread embers to grass & neighboring trees!
  for (let i = state.trees.length - 1; i >= 0; i--) {
    const tr = state.trees[i];
    if (tr.fallen) {
      tr.logTimer -= dt;
      if (tr.burning > 0) tr.burning = Math.max(0, tr.burning - dt * 1.6);
      continue;
    }
    if (tr.burning > 0) {
      tr.burning -= dt;
      tr.burnSpreadCd -= dt;
      tr.hp -= dt * 4.2;
      if (Math.random() < 0.32) {
        state.particles.push({
          x: tr.x + (Math.random() - 0.5) * tr.canopyR * 1.4,
          y: tr.y - 16 + (Math.random() - 0.5) * tr.canopyR,
          vx: (Math.random() - 0.5) * 45, vy: -35 - Math.random() * 55,
          size: 4, color: Math.random() < 0.5 ? '#f97316' : '#facc15', shape: 'square', rot: 0, life: 0.45, maxLife: 0.45
        });
      }
      if (tr.burnSpreadCd <= 0) {
        tr.burnSpreadCd = 1.15;
        // Ignite ground grass tiles underneath burning canopy
        const ti = getTileAt(tr.x + (Math.random() - 0.5) * 70, tr.y + (Math.random() - 0.5) * 70);
        if (ti && (ti.tile.kind === 'grass' || ti.tile.kind === 'tall_grass')) {
          ti.tile.kind = 'burning';
          ti.tile.timer = 3.8;
          ti.tile.spreadCd = 1.4;
        }
        // Spread canopy wildfire to nearby trees!
        state.trees.forEach(other => {
          if (!other.fallen && other.id !== tr.id && other.burning <= 0 && Math.hypot(other.x - tr.x, other.y - tr.y) < 110) {
            other.burning = 8.5;
            other.burnSpreadCd = 1.1;
            recordReaction(other.x, other.y - 26, '🔥 CANOPY FIRE!', '#fb923c');
          }
        });
        // Burn fighters standing too close to a roaring tree
        [activePlayer(), activeEnemy()].forEach(f => {
          if (f && f.hp > 0 && f.type !== 'FIRE' && Math.hypot(f.x - tr.x, f.y - tr.y) < tr.canopyR + 12) {
            applyStatus(f, 'burn', 2.4);
          }
        });
      }
      if (tr.hp <= 0) {
        damageTree(tr, 99, 'FIRE', null, false);
      }
    }
  }

  // Fade dash afterimages
  for (let i = state.afterimages.length - 1; i >= 0; i--) {
    state.afterimages[i].life -= dt;
    if (state.afterimages[i].life <= 0) state.afterimages.splice(i, 1);
  }

  // Magnetized Obsidian Rocks zap nearby enemies!
  state.rocks.forEach(rk => {
    if (rk.magnetized > 0) {
      rk.magnetized -= dt;
      rk.zapCd -= dt;
      if (rk.zapCd <= 0) {
        rk.zapCd = 0.65;
        [activePlayer(), activeEnemy()].forEach(f => {
          if (f && f.hp > 0 && f.type !== 'ELECTRIC' && Math.hypot(f.x - rk.x, f.y - rk.y) <= 95) {
            state.beams.push({ x1: rk.x, y1: rk.y, x2: f.x, y2: f.y - 12, color: '#facc15', vfx: 'thunderbolt', life: 0.16, maxLife: 0.16 });
            applyDamage(null, f, 8, 'ELECTRIC', f === activeEnemy(), false, true);
            applyStatus(f, 'paralyze', 2.2);
          }
        });
        // Tesla Chain Pillar: electrifies nearby water puddles automatically!
        applyElementToTerrain(rk.x, rk.y, 'ELECTRIC', true, 100);
      }
    }
  });

  // Roaming Firestorm & Blizzard Tornadoes
  for (let i = (state.vortices ? state.vortices.length - 1 : -1); i >= 0; i--) {
    const v = state.vortices[i];
    v.x += v.vx * dt;
    v.y += v.vy * dt;
    if (v.x < 60 || v.x > state.worldW - 60) v.vx *= -1;
    if (v.y < 60 || v.y > state.worldH - 60) v.vy *= -1;
    v.life -= dt;
    v.tick -= dt;
    if (v.tick <= 0) {
      v.tick = 0.35;
      const el = v.kind === 'firestorm' ? 'FIRE' : 'ICE';
      applyElementToTerrain(v.x, v.y, el, v.ownerIsPlayer, 40);
      [activePlayer(), activeEnemy()].forEach(f => {
        if (f && f.hp > 0 && Math.hypot(f.x - v.x, f.y - v.y) <= v.r + 16) {
          applyStatus(f, v.kind === 'firestorm' ? 'burn' : 'frost', 3.0);
          applyDamage(null, f, 7, el, f === activeEnemy(), false, true);
        }
      });
    }
    if (v.life <= 0) state.vortices.splice(i, 1);
  }

  // Telegraphed Magma Vents (Obsidian Gorge)
  (state.vents || []).forEach(v => {
    if (v.cd > 0) { v.cd -= dt; return; }
    if (v.telegraph > 0) {
      v.telegraph -= dt;
      if (v.telegraph <= 0) detonateMagmaVent(v, false);
    } else {
      v.timer -= dt;
      if (v.timer <= 0) v.telegraph = 1.15;
    }
  });

  // Pushable Rolling Timber Logs
  for (let i = (state.rollingLogs ? state.rollingLogs.length - 1 : -1); i >= 0; i--) {
    const lg = state.rollingLogs[i];
    lg.x += lg.vx * dt;
    lg.y += lg.vy * dt;
    lg.life -= dt;
    if (lg.burning) applyElementToTerrain(lg.x, lg.y, 'FIRE', lg.ownerIsPlayer, 26);
    const tgt = lg.ownerIsPlayer ? activeEnemy() : activePlayer();
    if (tgt && tgt.hp > 0 && Math.hypot(tgt.x - lg.x, tgt.y - lg.y) <= 36) {
      applyDamage(lg.ownerIsPlayer ? activePlayer() : activeEnemy(), tgt, 18, lg.burning ? 'FIRE' : 'GRASS', lg.ownerIsPlayer, true);
      spawnHitSpark(lg.x, lg.y - 12, 'explosion', 1.1, 0.28);
      state.rollingLogs.splice(i, 1);
      continue;
    }
    if (lg.life <= 0 || lg.x < 30 || lg.x > state.worldW - 30 || lg.y < 30 || lg.y > state.worldH - 30) {
      state.rollingLogs.splice(i, 1);
    }
  }

  // Drifting Clouds (Steam / Thunderhead / Haunted Fog)
  for (let i = state.clouds.length - 1; i >= 0; i--) {
    const cl = state.clouds[i];
    cl.life -= dt;
    cl.tick -= dt;
    cl.x += Math.sin(performance.now() * 0.001 + i) * 8 * dt;
    if (cl.tick <= 0) {
      cl.tick = 0.85;
      if (cl.kind === 'thunderhead') {
        const target = cl.ownerIsPlayer ? activeEnemy() : activePlayer();
        if (target && target.hp > 0 && Math.hypot(target.x - cl.x, target.y - cl.y) <= cl.r + 36) {
          state.beams.push({ x1: cl.x, y1: cl.y - 36, x2: target.x, y2: target.y - 10, color: '#fde047', vfx: 'thunderbolt', life: 0.18, maxLife: 0.18 });
          sound.zap();
          applyDamage(null, target, 10, 'ELECTRIC', cl.ownerIsPlayer, false, true);
          applyStatus(target, 'paralyze', 2.0);
        }
      } else if (cl.kind === 'haunted') {
        const target = cl.ownerIsPlayer ? activeEnemy() : activePlayer();
        if (target && target.hp > 0 && Math.hypot(target.x - cl.x, target.y - cl.y) <= cl.r + 22) {
          target.ultCharge = Math.max(0, target.ultCharge - 6);
          applyStatus(target, 'poison', 2.0);
        }
      }
    }
    if (cl.life <= 0) state.clouds.splice(i, 1);
  }
}

function updateCamera(dt) {
  const p = activePlayer();
  const e = activeEnemy();
  if (!p) return;
  const hasE = e && e.hp > 0;
  const dist = hasE ? Math.hypot(p.x - e.x, p.y - e.y) : 0;
  // Zoom in tightly for close brawls, pull out smoothly across the expanded 4096x2432 arena + velocity look-ahead!
  const targetZoom = hasE
    ? Math.max(0.60, Math.min(1.04, 1.04 - Math.max(0, dist - 200) / 1180))
    : 0.94;
  const lookX = (p.vx || 0) * 0.16;
  const lookY = (p.vy || 0) * 0.16;
  const targetX = (hasE ? (p.x * 0.60 + e.x * 0.40) : p.x) + lookX;
  const targetY = (hasE ? (p.y * 0.60 + e.y * 0.40) : p.y) + lookY;

  const lerp = 1 - Math.exp(-5.8 * dt);
  state.cam.zoom += (targetZoom - state.cam.zoom) * lerp;
  state.cam.x += (targetX - state.cam.x) * lerp;
  state.cam.y += (targetY - state.cam.y) * lerp;

  const halfW = (BASE_VIEW_W * 0.5) / state.cam.zoom;
  const halfH = (BASE_VIEW_H * 0.5) / state.cam.zoom;
  state.cam.x = Math.max(halfW, Math.min(state.worldW - halfW, state.cam.x));
  state.cam.y = Math.max(halfH, Math.min(state.worldH - halfH, state.cam.y));
}

function updateGame(rawDt) {
  if (state.koSlowMo > 0) {
    state.koSlowMo -= rawDt;
    const slowDt = rawDt * 0.22;
    state.shake = Math.max(0, state.shake - rawDt * 18);
    state.flashAlpha = Math.max(0, state.flashAlpha - rawDt * 1.4);
    state.particles.forEach(pt => { pt.x += pt.vx * slowDt; pt.y += pt.vy * slowDt; pt.life -= slowDt; });
    state.slashes.forEach(sl => { sl.life -= slowDt; });
    if (state.koSlowMo <= 0) finishMatch(state.koVictoryPending);
    return;
  }

  if (state.hitstop > 0) { state.hitstop -= rawDt; return; }
  // Phase 8: Cinematic Micro-Slow-Mo on Just-Guards, Perfect Dodges, Guard Breaks!
  let dt = rawDt;
  if (state.slowMoTimer > 0) {
    state.slowMoTimer = Math.max(0, state.slowMoTimer - rawDt);
    dt = rawDt * 0.32;
  }
  state.shake = Math.max(0, state.shake - rawDt * 36);
  const shakeDecay = Math.pow(0.0005, rawDt);
  state.shakeX = (state.shakeX || 0) * shakeDecay;
  state.shakeY = (state.shakeY || 0) * shakeDecay;
  state.camZoomPulse = Math.max(0, (state.camZoomPulse || 0) - rawDt * 0.32);
  state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.2);

  // Pokéball Emerge + Arcade 3-2-1-GO! Battle Intro Sequence
  if (state.intro) {
    if (state.intro.active) {
      state.intro.t += rawDt;
      const pI = activePlayer(), eI = activeEnemy();
      // Keep camera smoothly centered during intro
      if (pI && eI) {
        const midX = (pI.x + eI.x) * 0.5, midY = (pI.y + eI.y) * 0.5;
        state.cam.x += (midX - state.cam.x) * Math.min(1, rawDt * 6);
        state.cam.y += (midY - state.cam.y) * Math.min(1, rawDt * 6);
      }
      // Pop Pokéballs open at 0.55s with bright materialize burst!
      if (!state.intro.ballPopped && state.intro.t >= 0.55) {
        state.intro.ballPopped = true;
        sound.tone(520, 0.08, 'triangle', 0.09, 980);
        setTimeout(() => sound.tone(880, 0.12, 'sine', 0.08, 1320), 65);
        [pI, eI].forEach(f => {
          if (!f) return;
          const col = (TYPE_COLORS[f.type] && TYPE_COLORS[f.type].hex) || '#f8fafc';
          state.slashes.push({ x: f.x, y: f.y - 12, angle: 0, radius: 74, color: '#ffffff', vfx: 'blink', life: 0.34, maxLife: 0.34, isRing: true });
          state.slashes.push({ x: f.x, y: f.y - 12, angle: 0, radius: 92, color: col, vfx: 'mega_burst', life: 0.38, maxLife: 0.38, isRing: true });
          spawnParticles(f.x, f.y - 14, '#ffffff', 12, 180);
          spawnParticles(f.x, f.y - 14, col, 10, 150);
        });
        state.flashAlpha = Math.max(state.flashAlpha, 0.28);
        state.flashColor = '#ffffff';
      }
      // Arcade 3 - 2 - 1 countdown synth chimes
      const countVal = state.intro.t >= 2.05 ? 1 : (state.intro.t >= 1.50 ? 2 : (state.intro.t >= 0.95 ? 3 : 4));
      if (countVal < state.intro.lastCount) {
        state.intro.lastCount = countVal;
        const freqs = { 3: 523.25, 2: 587.33, 1: 659.25 };
        sound.tone(freqs[countVal] || 523, 0.14, 'square', 0.06);
      }
      // Tick visual bursts (slashes & particles) while holding combat
      for (let i = state.slashes.length - 1; i >= 0; i--) {
        state.slashes[i].life -= rawDt;
        if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
      }
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx * rawDt; pt.y += pt.vy * rawDt; pt.life -= rawDt;
        if (pt.life <= 0) state.particles.splice(i, 1);
      }
      if (state.intro.t >= state.intro.dur) {
        state.intro.active = false;
        state.intro.goFade = 0.55;
        sound.tone(783.99, 0.10, 'square', 0.08, 1046.5);
        setTimeout(() => sound.tone(1046.5, 0.22, 'triangle', 0.09), 70);
        state.camZoomPulse = 0.04;
      }
      return;
    } else if (state.intro.goFade > 0) {
      state.intro.goFade = Math.max(0, state.intro.goFade - rawDt);
      if (state.intro.goFade <= 0) state.intro = null;
    }
  }
  state.tagCd = Math.max(0, state.tagCd - dt);
  state.assistCd = Math.max(0, (state.assistCd || 0) - dt);
  if (state.activeAssists && state.activeAssists.length > 0) {
    for (let i = state.activeAssists.length - 1; i >= 0; i--) {
      state.activeAssists[i].life -= dt;
      if (state.activeAssists[i].life <= 0) state.activeAssists.splice(i, 1);
    }
  }
  state.enemyTagCd = Math.max(0, (state.enemyTagCd || 0) - dt);
  state.calloutCd = Math.max(0, (state.calloutCd || 0) - rawDt);
  state.matchElapsed = (state.matchElapsed || 0) + dt;
  state.comboPulse = Math.max(0, (state.comboPulse || 0) - dt * 4.5);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      if (state.mode === 'training') {
        state.dummyTelemetry.comboDmg = 0;
        if (typeof updateDummyTelemetryUI === 'function') updateDummyTelemetryUI();
      }
    }
  }

  // Dummy Test Mode: Wobbuffet auto-refill (2.5s idle) + Counter-Test telegraphed strikes!
  if (state.mode === 'training') {
    const dummy = activeEnemy();
    const pl = activePlayer();
    if (dummy && dummy.hp < dummy.maxHp) {
      state.dummyRegenTimer = Math.max(0, (state.dummyRegenTimer || 0) - dt);
      if (state.dummyRegenTimer <= 0) {
        dummy.hp = Math.min(dummy.maxHp, dummy.hp + dummy.maxHp * dt * 1.4);
        syncHUD();
      }
    }
    if (dummy && pl && state.dummyMode === 'wobbuffet_counter' && dummy.paraStun <= 0 && (dummy.hitStun || 0) <= 0) {
      const angToP = Math.atan2(pl.y - dummy.y, pl.x - dummy.x);
      dummy.faceAngle = angToP;
      dummy.facing = Math.cos(angToP) >= 0 ? 1 : -1;
      if (state.dummyCounterTelegraph > 0) {
        state.dummyCounterTelegraph -= dt;
        if (state.dummyCounterTelegraph <= 0) {
          setFighterAnim(dummy, 'Attack', 0.35, true);
          const distP = Math.hypot(pl.x - dummy.x, pl.y - dummy.y);
          if (distP <= 125) {
            // Melee Counter strike (triggers Perfect Block & Regigigas Slow Start!)
            state.slashes.push({ x: dummy.x, y: dummy.y - 12, angle: angToP, radius: 118, color: '#f43f5e', vfx: 'slash', life: 0.22, maxLife: 0.22, isRing: false });
            sound.slash();
            applyDamage(dummy, pl, 14, 'FIGHTING', false, false, false, true);
          } else {
            // Ranged Mirror Coat orb!
            sound.shoot();
            const dhb = getFighterHitbox(dummy);
            state.projectiles.push({
              x: dhb.x + Math.cos(angToP) * 20, y: dhb.y + Math.sin(angToP) * 20,
              vx: Math.cos(angToP) * 340, vy: Math.sin(angToP) * 340,
              radius: 13, color: '#e879f9', type: 'PSYCHIC', vfx: 'orb',
              ownerIsPlayer: false, damage: 14, life: 1.8, maxLife: 1.8, hitDone: false
            });
          }
          state.dummyCounterCd = 2.2;
        }
      } else {
        state.dummyCounterCd = Math.max(0, (state.dummyCounterCd || 2.2) - dt);
        if (state.dummyCounterCd <= 0) {
          state.dummyCounterTelegraph = 0.65;
          setFighterAnim(dummy, 'Charge', 0.65, true);
          sound.tone(620, 0.08, 'triangle', 0.06, 880);
          addPopup(dummy.x, dummy.y - 62, '⚠️ COUNTER!', '#f43f5e', 0.88);
        }
      }
    }
    if (typeof updateDummyTelemetryUI === 'function') updateDummyTelemetryUI();
  }

  // Phase 9: 2-Minute Match Timer Countdown! (Disabled in Dummy Test Mode)
  if (state.mode !== 'training' && !state.suddenDeath && state.matchTimer > 0) {
    state.matchTimer = Math.max(0, state.matchTimer - dt);
    if (els.hudMatchTimer) {
      const secs = Math.ceil(state.matchTimer);
      const mm = Math.floor(secs / 60);
      const ss = String(secs % 60).padStart(2, '0');
      els.hudMatchTimer.textContent = `${mm}:${ss}`;
      els.hudMatchTimer.className = secs <= 10
        ? 'font-mono font-black text-base text-rose-400 animate-pulse'
        : (secs <= 30 ? 'font-mono font-black text-base text-amber-300' : 'font-mono font-black text-base text-white');
    }
    if (state.matchTimer <= 0) {
      const pPct = state.playerSquad.reduce((s, f) => s + Math.max(0, f.hp) / f.maxHp, 0) / Math.max(1, state.playerSquad.length);
      const ePct = state.enemySquad.reduce((s, f) => s + Math.max(0, f.hp) / f.maxHp, 0) / Math.max(1, state.enemySquad.length);
      if (Math.abs(pPct - ePct) < 0.005) {
        state.suddenDeath = true;
        if (els.hudMatchTimer) {
          els.hudMatchTimer.textContent = 'SD!';
          els.hudMatchTimer.className = 'font-mono font-black text-base text-rose-400 animate-pulse';
        }
        showBanner('⚡ SUDDEN DEATH! NEXT KO WINS!', 1500);
      } else {
        showBanner('⏱ TIME UP!', 1100);
        finishMatch(pPct > ePct);
        return;
      }
    }
  }

  // Phase 9: Low-HP Clutch Overdrive (both active fighters <= 45% HP -> +20% dmg + Power Seed drop!)
  const pCurC = activePlayer(), eCurC = activeEnemy();
  if (pCurC && eCurC && pCurC.hp > 0 && eCurC.hp > 0) {
    const pRatio = pCurC.hp / pCurC.maxHp;
    const eRatio = eCurC.hp / eCurC.maxHp;
    if (!state.clutchOverdrive && pRatio <= 0.45 && eRatio <= 0.45) {
      state.clutchOverdrive = true;
      showBanner('🔥 CLUTCH OVERDRIVE! +20% DMG!', 1200);
      if (typeof spawnArenaPickup === 'function') spawnArenaPickup('power_seed');
      if (els.hudClutchBadge) els.hudClutchBadge.classList.remove('hidden');
    } else if (state.clutchOverdrive && (pRatio > 0.55 || eRatio > 0.55)) {
      state.clutchOverdrive = false;
      if (els.hudClutchBadge) els.hudClutchBadge.classList.add('hidden');
    }
  }

  // Dynamic Weather Tick + High-Impact Gameplay Mechanics (6 Innate + 18 Evolved Weathers!)
  const w = state.weather;
  if (w) {
    w.flash = Math.max(0, (w.flash || 0) - dt * 2.2);
    if (w.kind !== 'clear') {
      w.intensity = Math.min(1, w.intensity + dt * 0.9);
      if (!w.isInnate) w.timer -= dt;
      if ((w.kind === 'storm' || w.kind === 'volcanic_lightning' || w.kind === 'short_circuit') && Math.random() < dt * 0.34) {
        w.flash = 0.42;
        sound.zap();
      }

      // Continuous per-frame weather physics & rules!
      const pW = activePlayer(), eW = activeEnemy();
      [pW, eW].forEach(f => {
        if (!f || f.hp <= 0) return;
        if (w.kind === 'whiteout_blizzard' && f.type !== 'ICE') {
          // Physical crosswind drift pushing non-Ice fighters!
          moveFighterWithElevation(f, f.x + 38 * dt, f.y + 12 * dt);
        }
        if (w.kind === 'exorcism_radiance') {
          if (f.phasedInTerrain) { f.phasedInTerrain = false; f.phaseHideTimer = 0; }
          f.stealthed = false;
        }
        if (w.kind === 'lush_monsoon') {
          const tiL = getTileAt(f.x, f.y);
          if (tiL && tiL.tile.kind === 'tall_grass' && f.hp < f.maxHp) {
            f.hp = Math.min(f.maxHp, f.hp + dt * 4.0);
          }
        }
      });
      // Fog & Steam disable projectile homing; Ionized Gale deflects slow projectiles!
      if (w.kind === 'oasis_fog' || w.kind === 'steam_deluge') {
        state.projectiles.forEach(pr => { pr.homing = false; });
      } else if (w.kind === 'delta_wind') {
        state.projectiles.forEach(pr => { pr.vy += 85 * dt; });
      }

      state.weatherTick = (state.weatherTick || 1.8) - dt;
      if (state.weatherTick <= 0) {
        state.weatherTick = 2.0;
        const pCur = activePlayer(), eCur = activeEnemy();
        const midX = (pCur && eCur) ? (pCur.x + eCur.x) * 0.5 : state.worldW * 0.5;
        const midY = (pCur && eCur) ? (pCur.y + eCur.y) * 0.5 : state.worldH * 0.5;

        if (w.kind === 'sandstorm') {
          // Innate Desert Sandstorm: chips non-Rock/Steel/Dragon fighters!
          [pCur, eCur].forEach(f => {
            if (f && f.hp > 4 && f.type !== 'ROCK' && f.type !== 'STEEL' && f.type !== 'DRAGON') {
              f.hp = Math.max(1, f.hp - 2);
              addPopup(f.x, f.y - 46, '🏜️ -2', '#fbbf24', 0.72);
            }
          });
        } else if (w.kind === 'glassy_downpour') {
          // 5x FIRE on Dunes -> Glassy Downpour: slows & chips ALL grounded fighters + spawns glass tiles!
          [pCur, eCur].forEach(f => {
            if (f && f.hp > 4 && !f.isFlying) {
              f.hp = Math.max(1, f.hp - 4);
              spawnParticles(f.x, f.y - 12, '#fdba74', 6, 120);
              addPopup(f.x, f.y - 48, '💎 GLASS -4', '#f97316', 0.8);
            }
          });
          for (let tries = 0; tries < 6; tries++) {
            const rx = Math.max(64, Math.min(state.worldW - 64, midX + (Math.random() - 0.5) * 620));
            const ry = Math.max(64, Math.min(state.worldH - 64, midY + (Math.random() - 0.5) * 440));
            const ti = getTileAt(rx, ry);
            if (ti && ti.tile.kind === 'sand') { ti.tile.kind = 'glass'; ti.tile.timer = 14; }
          }
        } else if (w.kind === 'ashfall_firestorm') {
          [pCur, eCur].forEach(f => {
            if (f && f.hp > 4 && (f.type === 'ICE' || f.type === 'GRASS' || f.type === 'BUG')) {
              f.hp = Math.max(1, f.hp - 3);
              addPopup(f.x, f.y - 46, '🔥 ASH -3', '#fb923c', 0.76);
            }
          });
        } else if (w.kind === 'steam_deluge') {
          [pCur, eCur].forEach(f => {
            if (f && f.hp > 4 && f.type !== 'FIRE' && f.type !== 'WATER') {
              f.hp = Math.max(1, f.hp - 3);
              addPopup(f.x, f.y - 46, '☁️ SCALD -3', '#cbd5e1', 0.76);
            }
          });
        } else if (w.kind === 'rain' || w.kind === 'lush_monsoon') {
          for (let tries = 0; tries < 14; tries++) {
            const rx = Math.max(64, Math.min(state.worldW - 64, midX + (Math.random() - 0.5) * 700));
            const ry = Math.max(64, Math.min(state.worldH - 64, midY + (Math.random() - 0.5) * 500));
            const ti = getTileAt(rx, ry);
            if (ti && ti.tile.elev < 0 && ti.tile.kind !== 'magma') { ti.tile.kind = 'puddle'; ti.tile.timer = 12; }
            if (ti && ti.tile.kind === 'burning') { ti.tile.kind = 'puddle'; ti.tile.timer = 8; spawnCloud(rx, ry, 'steam', true); }
          }
        } else if (w.kind === 'storm' || w.kind === 'volcanic_lightning') {
          for (let tries = 0; tries < 18; tries++) {
            const rx = Math.max(96, Math.min(state.worldW - 96, midX + (Math.random() - 0.5) * 650));
            const ry = Math.max(96, Math.min(state.worldH - 96, midY + (Math.random() - 0.5) * 480));
            if (getElevAt(rx, ry) > 0 || tries === 17) {
              state.meteors.push({
                ownerIsPlayer: true, x: rx, y: ry, delay: 0.75, maxDelay: 0.75,
                radius: 56, damage: 16, type: 'ELECTRIC', color: '#facc15'
              });
              applyElementToTerrain(rx, ry, 'ELECTRIC', true, 75);
              break;
            }
          }
        } else if (w.kind === 'hail' || w.kind === 'whiteout_blizzard') {
          for (let tries = 0; tries < 12; tries++) {
            const rx = Math.max(64, Math.min(state.worldW - 64, midX + (Math.random() - 0.5) * 700));
            const ry = Math.max(64, Math.min(state.worldH - 64, midY + (Math.random() - 0.5) * 500));
            const ti = getTileAt(rx, ry);
            if (ti && (ti.tile.kind === 'puddle' || ti.tile.kind === 'electrified')) { ti.tile.kind = 'ice'; ti.tile.timer = 12; }
          }
          if (w.kind === 'whiteout_blizzard' && pCur) triggerFallingIcicles(midX, midY, true);
        } else if (w.kind === 'freezing_rain') {
          [pCur, eCur].forEach(f => { if (f && f.hp > 0 && !f.isFlying) applyStatus(f, 'soaked', 3.5); });
        } else if (w.kind === 'eclipse') {
          [pCur, eCur].forEach(f => {
            if (f && f.hp > 0 && f.type !== 'GHOST' && f.type !== 'DARK') {
              f.ultCharge = Math.max(0, f.ultCharge - 3);
              if (!f.isMega) f.megaCharge = Math.max(0, f.megaCharge - 3);
            }
          });
        } else if (w.kind === 'wisp_surge' && pCur && eCur) {
          // Spawn homing ghostly blue Will-O'-Wisp toward each fighter!
          const a = Math.random() * Math.PI * 2;
          const wx0 = midX + Math.cos(a) * 260, wy0 = midY + Math.sin(a) * 200;
          const tgt = Math.random() < 0.5 ? eCur : pCur;
          const wAng = Math.atan2(tgt.y - wy0, tgt.x - wx0);
          state.projectiles.push({
            ownerIsPlayer: tgt === eCur, vfx: 'sludge_ball', homing: true,
            x: wx0, y: wy0, vx: Math.cos(wAng) * 240, vy: Math.sin(wAng) * 240,
            radius: 13, damage: 10, type: 'FIRE', color: '#c084fc', life: 2.2
          });
        } else if (w.kind === 'short_circuit') {
          [pCur, eCur].forEach(f => {
            if (!f || f.hp <= 4 || f.isFlying || f.type === 'ELECTRIC') return;
            const tiS = getTileAt(f.x, f.y);
            if (tiS && (tiS.tile.kind === 'puddle' || tiS.tile.kind === 'electrified' || tiS.tile.kind === 'conduit')) {
              f.hp = Math.max(1, f.hp - 5);
              f.paraStun = Math.max(f.paraStun || 0, 0.25);
              addPopup(f.x, f.y - 52, '⛈️ SHORT-CIRCUIT -5!', '#38bdf8', 0.85);
            }
          });
        } else if (w.kind === 'leaf_dust_devil' && state.vortices.length < 2) {
          const a = Math.random() * Math.PI * 2;
          spawnVortex(midX + Math.cos(a) * 200, midY + Math.sin(a) * 160, 'blizzard', true, Math.cos(a + 1.4) * 110, Math.sin(a + 1.4) * 110);
        }
      }
      if (!w.isInnate && w.timer <= 0) {
        // Revert cleanly back to the Arena's Innate Biome Weather!
        w.kind = w.innateKind || 'sunlit_breeze';
        w.isInnate = true;
        w.timer = 0;
        w.intensity = 0.72;
      }
    }
  }

  // Beam Clash Tug-of-War Resolution!
  if (state.beamClash) {
    const bc = state.beamClash;
    const pC = activePlayer(), eC = activeEnemy();
    const aiPushMap = { casual: 0.20, rival: 0.27, ace: 0.34, champion: 0.40 };
    const aiPush = aiPushMap[state.difficulty] || 0.27;
    bc.progress -= aiPush * dt;
    bc.timer -= dt;
    state.shake = Math.max(state.shake, 7);
    if (Math.random() < 0.7) spawnParticles(bc.x, bc.y, Math.random() < 0.5 ? bc.pColor : bc.eColor, 3, 240);
    if (bc.progress >= 1 || bc.progress <= 0 || bc.timer <= 0) {
      const playerWon = bc.progress >= 0.5;
      const winner = playerWon ? pC : eC;
      const loser = playerWon ? eC : pC;
      const winDmg = Math.round((playerWon ? bc.pDmg : bc.eDmg) * 1.45);
      const winType = playerWon ? bc.pType : bc.eType;
      state.beamClash = null;
      state.flashAlpha = 0.75;
      state.flashColor = playerWon ? bc.pColor : bc.eColor;
      state.shake = 18;
      sound.ult();
      spawnHitSpark(loser.x, loser.y - 16, 'explosion', 1.8, 0.42);
      addPopup(loser.x, loser.y - 74, playerWon ? '⚡ CLASH WON!' : '💥 OVERPOWERED!', '#fde047', 1.15);
      if (playerWon && state.stats) state.stats.clashesWon += 1;
      if (typeof carveCrater === 'function') carveCrater(loser.x, loser.y, 2.0, 'scorched');
      applyDamage(winner, loser, winDmg, winType, playerWon, true, false, false);
      triggerFallingIcicles(loser.x, loser.y, playerWon);
    }
    syncHUD();
    return;
  }

  const p = activePlayer();
  const e = activeEnemy();

  // Pickups disabled in clean Boss Arena so bosses never get surprise Oran Berry heals
  if (false) {
    state.pickupSpawnCd = (state.pickupSpawnCd || 10) - dt;
    if (state.pickupSpawnCd <= 0) {
      state.pickupSpawnCd = 11 + Math.random() * 4;
      spawnArenaPickup();
    }
  }
  for (let i = (state.pickups ? state.pickups.length - 1 : -1); i >= 0; i--) {
    const it = state.pickups[i];
    it.life -= dt;
    if (p && p.hp > 0 && Math.hypot(p.x - it.x, p.y - it.y) <= 36) {
      collectPickup(p, it, true); state.pickups.splice(i, 1); continue;
    }
    if (e && e.hp > 0 && Math.hypot(e.x - it.x, e.y - it.y) <= 36) {
      collectPickup(e, it, false); state.pickups.splice(i, 1); continue;
    }
    if (it.life <= 0) state.pickups.splice(i, 1);
  }

  // Beehive Combee Swarms
  for (let i = (state.swarms ? state.swarms.length - 1 : -1); i >= 0; i--) {
    const sw = state.swarms[i];
    sw.life -= dt;
    sw.tick -= dt;
    const tgt = sw.ownerIsPlayer ? e : p;
    if (tgt && tgt.hp > 0) {
      const a = Math.atan2(tgt.y - sw.y, tgt.x - sw.x);
      sw.x += Math.cos(a) * 165 * dt;
      sw.y += Math.sin(a) * 165 * dt;
      if (sw.tick <= 0 && Math.hypot(tgt.x - sw.x, tgt.y - sw.y) <= 36) {
        sw.tick = 0.55;
        applyDamage(null, tgt, 6, 'GRASS', sw.ownerIsPlayer, false, true);
      }
    }
    if (sw.life <= 0) state.swarms.splice(i, 1);
  }

  // Glacial Cavern Falling Giant Icicles
  for (let i = (state.icicles ? state.icicles.length - 1 : -1); i >= 0; i--) {
    const ic = state.icicles[i];
    ic.delay -= dt;
    if (ic.delay <= 0) {
      sound.hit(true);
      state.shake = Math.max(state.shake, 9);
      spawnHitSpark(ic.x, ic.y - 10, 'spark', 1.3, 0.30);
      applyElementToTerrain(ic.x, ic.y, 'ICE', ic.ownerIsPlayer, 52);
      [p, e].forEach(f => {
        if (f && f.hp > 0 && Math.hypot(f.x - ic.x, f.y - ic.y) <= ic.r + 16) {
          applyStatus(f, 'frost', 3.5);
          applyDamage(null, f, 15, 'ICE', f === e, true, false, false);
        }
      });
      state.icicles.splice(i, 1);
    }
  }

  // Terrain Revamp: Ambient Pokémon wander, Sideline Trainer cheer timers, Water Ripples, Wind Slipstreams & Footstep Splashes!
  if (state.ambientPokemon) {
    state.ambientPokemon.forEach(am => {
      if (am.scaredTimer > 0) am.scaredTimer = Math.max(0, am.scaredTimer - dt);
      am.wanderTimer -= dt;
      if (am.wanderTimer <= 0 && am.scaredTimer <= 0) {
        am.wanderTimer = 1.6 + Math.random() * 3.0;
        const a = Math.random() * Math.PI * 2;
        const spd = am.fly ? (34 + Math.random() * 24) : (14 + Math.random() * 14);
        am.vx = Math.cos(a) * spd;
        am.vy = Math.sin(a) * spd;
        am.facing = am.vx >= 0 ? 1 : -1;
      }
      am.x = Math.max(90, Math.min(state.worldW - 90, am.x + am.vx * dt));
      am.y = Math.max(90, Math.min(state.worldH - 90, am.y + am.vy * dt));
      if (am.x <= 95 || am.x >= state.worldW - 95) am.vx = -am.vx;
      if (am.y <= 95 || am.y >= state.worldH - 95) am.vy = -am.vy;
    });
  }
  if (state.sidelineTrainers) {
    state.sidelineTrainers.forEach(st => { if (st.cheerTimer > 0) st.cheerTimer = Math.max(0, st.cheerTimer - dt); });
  }
  if (state.ripples) {
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      state.ripples[i].life -= dt;
      if (state.ripples[i].life <= 0) state.ripples.splice(i, 1);
    }
  }
  if (state.footprints) {
    for (let i = state.footprints.length - 1; i >= 0; i--) {
      state.footprints[i].life -= dt;
      if (state.footprints[i].life <= 0) state.footprints.splice(i, 1);
    }
  }
  // Decay rustle timers on swaying trees & grass tiles
  if (state.trees) {
    for (const tr of state.trees) {
      if ((tr.rustle || 0) > 0) tr.rustle = Math.max(0, tr.rustle - dt);
    }
  }
  // Natural Wind Slipstreams (+35% glide boost!) & Grounded Footstep / Leaf-Rustle Interactions
  [p, e].forEach((f, idx) => {
    if (!f || f.hp <= 0) return;
    if (state.windLanes) {
      for (const wl of state.windLanes) {
        const dxW = f.x - wl.x, dyW = f.y - wl.y;
        const ca = Math.cos(-wl.ang), sa = Math.sin(-wl.ang);
        const lx = dxW * ca - dyW * sa;
        const ly = dxW * sa + dyW * ca;
        if (Math.abs(lx) < wl.len * 0.5 && Math.abs(ly) < wl.w * 0.5) {
          const boost = f.speed * 0.35 * dt;
          moveFighterWithElevation(f, f.x + Math.cos(wl.ang) * boost, f.y + Math.sin(wl.ang) * boost);
          if (Math.random() < 0.25 && state.particles.length < 240) {
            spawnParticles(f.x, f.y - 6, '#a5f3fc', 1, 90);
          }
          break;
        }
      }
    }
    const cdKey = idx === 0 ? 'footstepCdP' : 'footstepCdE';
    state[cdKey] = Math.max(0, (state[cdKey] || 0) - dt);
    const spdNow = Math.hypot(f.vx || 0, f.vy || 0);
    const isHeavyStep = !!(f.isHeavy || f.style === 'juggernaut' || f.id === 'blastoise');
    const isWalking = (f.moving || spdNow > 36) && !f.isFlying && !f.dashFlying && (f.airTimer || 0) <= 0;
    if (isWalking && state[cdKey] <= 0) {
      state[cdKey] = isHeavyStep ? 0.28 : 0.17;
      f.stepSide = -(f.stepSide || 1);
      const perpX = -Math.sin(f.faceAngle || 0) * (isHeavyStep ? 7 : 5) * f.stepSide;
      const perpY = Math.cos(f.faceAngle || 0) * (isHeavyStep ? 4 : 3) * f.stepSide;
      const fx = f.x + perpX, fy = f.y + 4 + perpY;
      if (isHeavyStep) {
        spawnParticles(fx, fy, '#cbd5e1', 3, 52);
        if (idx === 0) sound.tone(72 + Math.random() * 12, 0.048, 'triangle', 0.032, 42);
      }

      // Brush past nearby trees -> shake canopy & shed falling leaves!
      if (state.trees) {
        for (const tr of state.trees) {
          if (!tr.fallen && Math.hypot(f.x - tr.x, f.y - tr.y) < tr.canopyR + 18) {
            tr.rustle = 0.55;
            const leafCol = tr.burning > 0 ? '#fb923c' : (state.arenaKey === 'glacial_cavern' ? '#e0f2fe' : '#4ade80');
            spawnParticles(tr.x + (Math.random() - 0.5) * 24, tr.y - 26, leafCol, 2, 75, 'leaf');
            break;
          }
        }
      }

      const tiF = getTileAt(f.x, f.y);
      if (tiF) {
        const k = tiF.tile.kind;
        if (k === 'puddle' || k === 'water') {
          if (state.ripples.length < 32) state.ripples.push({ x: fx, y: fy, life: 0.55, maxLife: 0.55 });
          spawnParticles(fx, fy, '#7dd3fc', 3, 75);
        } else if (k === 'grass' || k === 'tall_grass') {
          tiF.tile.rustle = 0.45;
          const cnt = k === 'tall_grass' ? 4 : 2;
          spawnParticles(fx, fy - 2, k === 'tall_grass' ? '#22c55e' : '#4ade80', cnt, 78, 'leaf');
          if (idx === 0 && k === 'tall_grass' && Math.random() < 0.6) {
            sound.tone(175 + Math.random() * 65, 0.032, 'triangle', 0.022, 110);
          }
        } else if (k === 'snow' || k === 'ice') {
          spawnParticles(fx, fy, '#e0f2fe', 3, 62);
          if (k === 'snow' && state.footprints) {
            if (state.footprints.length >= 42) state.footprints.shift();
            state.footprints.push({ x: fx, y: fy, ang: f.faceAngle || 0, color: 'rgba(148, 163, 184, 0.52)', life: 2.2, maxLife: 2.2 });
          }
        } else if (k === 'sand' || k === 'quicksand') {
          spawnParticles(fx, fy, '#fde68a', 3, 68);
          if (state.footprints) {
            if (state.footprints.length >= 42) state.footprints.shift();
            state.footprints.push({ x: fx, y: fy, ang: f.faceAngle || 0, color: 'rgba(146, 64, 14, 0.38)', life: 2.0, maxLife: 2.0 });
          }
        } else if (k === 'scorched' || k === 'magma' || state.arenaKey === 'obsidian_gorge') {
          spawnParticles(fx, fy, k === 'scorched' ? '#fb923c' : '#a8a29e', 2, 65);
        } else if (state.arenaKey === 'haunted_manor') {
          spawnParticles(fx, fy, '#c084fc', 2, 55);
        } else if (state.arenaKey === 'volt_spire') {
          spawnParticles(fx, fy, '#fde047', 2, 70);
        } else {
          spawnParticles(fx, fy, '#cbd5e1', 2, 55);
        }
      }
    }
  });

  // Obsidian Gorge Cliff Rockslides
  for (let i = (state.rockslides ? state.rockslides.length - 1 : -1); i >= 0; i--) {
    const rs = state.rockslides[i];
    rs.x += rs.vx * dt; rs.y += rs.vy * dt; rs.life -= dt;
    const tgt = rs.ownerIsPlayer ? e : p;
    if (tgt && tgt.hp > 0 && Math.hypot(tgt.x - rs.x, tgt.y - rs.y) <= rs.r + 22) {
      applyDamage(rs.ownerIsPlayer ? p : e, tgt, 14, 'DRAGON', rs.ownerIsPlayer, true);
      spawnParticles(rs.x, rs.y, '#94a3b8', 14, 190);
      state.rockslides.splice(i, 1); continue;
    }
    if (rs.life <= 0 || rs.x < 30 || rs.x > state.worldW - 30 || rs.y < 30 || rs.y > state.worldH - 30) {
      state.rockslides.splice(i, 1);
    }
  }

  p.moving = false;
  if (p.dashTimer <= 0 && !p.beamCast && !p.guarding && p.hp > 0 && p.statuses.root <= 0 && p.paraStun <= 0) {
    let ix = 0, iy = 0;
    if (state.keys['KeyW'] || state.keys['ArrowUp'] || state.touchDirs.up) iy -= 1;
    if (state.keys['KeyS'] || state.keys['ArrowDown'] || state.touchDirs.down) iy += 1;
    if (state.keys['KeyA'] || state.keys['ArrowLeft'] || state.touchDirs.left) ix -= 1;
    if (state.keys['KeyD'] || state.keys['ArrowRight'] || state.touchDirs.right) ix += 1;

    let spdMult = 1.0;
    const isHeavyMover = !!(p.isHeavy || p.style === 'juggernaut' || p.id === 'blastoise');
    if (ix !== 0 || iy !== 0) {
      p.sprintTimer = (p.sprintTimer || 0) + dt;
      p.isSprinting = p.sprintTimer >= (isHeavyMover ? 1.05 : 0.65);
      if (p.isSprinting) spdMult *= (isHeavyMover ? 1.12 : 1.20); // Wizard of Legend Sprint Momentum (heavier ramp for tanks)
    } else {
      p.sprintTimer = 0;
      p.isSprinting = false;
    }
    if (p.slowStart) spdMult *= 0.62;
    else if (p.slowStartAwakened) spdMult *= 1.08;
    if ((p.hitStun || 0) > 0) spdMult *= 0.15;
    // Tekken Frame Commitment: Startup (25% speed) & Recovery (35% speed) punish mindless spam!
    if (p.moveState === 'startup') spdMult *= 0.25;
    else if (p.moveState === 'active' || p.moveState === 'recovery') spdMult *= 0.35;
    if (state.trainerId === 'gold') spdMult *= 1.1;
    if (p.isMega) spdMult *= 1.18;
    if (state.arenaKey === 'volt_spire' && p.type === 'ELECTRIC') spdMult *= 1.18;
    if (state.weather) {
      if (state.weather.kind === 'glassy_downpour' && !p.isFlying) spdMult *= 0.75;
      else if (state.weather.kind === 'whiteout_blizzard' && p.type !== 'ICE') spdMult *= 0.82;
      else if (state.weather.kind === 'spore_bloom' && p.type !== 'GRASS' && p.type !== 'BUG') spdMult *= 0.82;
      else if (state.weather.kind === 'delta_wind' && (p.type === 'DRAGON' || p.isFlying)) spdMult *= 1.16;
    }
    if (state.fieldEffect && state.fieldEffect.kind === 'electric_overcharge' && p.type === 'ELECTRIC') spdMult *= 1.25;
    if (p.stealthed) spdMult *= 1.12;
    if (p.unburdenTimer > 0) spdMult *= 1.24;
    if (p.speedBoostStacks > 0) spdMult *= 1 + p.speedBoostStacks * 0.11;
    if (p.id !== 'metagross') {
      if (p.statuses.paralyze > 0) spdMult *= 0.7;
      if (p.statuses.frost > 0) spdMult *= 0.68;
      if (p.statuses.soaked > 0) spdMult *= 0.92;
    }
    const pTile = getTileAt(p.x, p.y);
    const onIce = !!(pTile && pTile.tile.kind === 'ice' && !p.isFlying);
    const onBlastoiseWater = (typeof isBlastoiseOnWater === 'function') && isBlastoiseOnWater(p);
    if (onIce && p.id === 'weavile') spdMult *= 1.22;
    if (onBlastoiseWater) spdMult *= 1.28; // Hydro Glide speed advantage on flooded terrain!
    if (pTile && pTile.tile.kind === 'starlight_clover') spdMult *= 1.12;

    // Phase 4: Movement Inertia & Reversal Skid Dust (Heavy tanks have weighty ramp-up & braking!)
    const len = Math.hypot(ix, iy);
    const targetVx = len > 0 ? (ix / len) * p.speed * spdMult : 0;
    const targetVy = len > 0 ? (iy / len) * p.speed * spdMult : 0;
    const prevSpd = Math.hypot(p.vx || 0, p.vy || 0);
    const skidThreshold = isHeavyMover ? 95 : 140;
    if (len > 0 && prevSpd > skidThreshold && ((p.vx * targetVx + p.vy * targetVy) / (prevSpd * Math.max(1, p.speed * spdMult))) < -0.35) {
      spawnParticles(p.x, p.y + 4, onIce ? '#cffafe' : (onBlastoiseWater ? '#38bdf8' : '#cbd5e1'), isHeavyMover ? 5 : 3, isHeavyMover ? 88 : 75);
    }
    const accel = (onIce && p.type !== 'ICE')
      ? 5.5
      : (onBlastoiseWater ? 16.0 : (isHeavyMover ? (len > 0 ? 7.5 : 10.5) : 22.0));
    const blend = Math.min(1, accel * dt);
    p.vx = (p.vx || 0) + (targetVx - (p.vx || 0)) * blend;
    p.vy = (p.vy || 0) + (targetVy - (p.vy || 0)) * blend;

    if (Math.hypot(p.vx, p.vy) > 12) {
      p.moving = len > 0;
      const nx = p.x + p.vx * dt;
      const ny = p.y + p.vy * dt;
      moveFighterWithElevation(p, nx, ny);
      resolveFighterRockCollision(p);
      if (len > 0) {
        p.faceAngle = Math.atan2(iy, ix);
        if (ix !== 0) p.facing = ix > 0 ? 1 : -1;
      }
    }
  } else {
    p.vx = (p.vx || 0) * Math.pow(0.001, dt);
    p.vy = (p.vy || 0) * Math.pow(0.001, dt);
  }

  updateEnemyAI(dt);
  updateFighterState(p, dt, true);
  updateFighterState(e, dt, false);
  if (typeof updateCataclysmAndField === 'function') updateCataclysmAndField(dt);
  updateEnvironment(dt);
  updateCamera(dt);

  // Projectiles + Rock Cover Collisions + Terrain Painting
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const pr = state.projectiles[i];
    const target = pr.ownerIsPlayer ? e : p;
    const attacker = pr.ownerIsPlayer ? p : e;

    if ((pr.homing || pr.softHoming) && target && target.hp > 0) {
      const thbH = (typeof getFighterHitbox === 'function') ? getFighterHitbox(target) : { x: target.x, y: target.y - 16 };
      const desired = Math.atan2(thbH.y - pr.y, thbH.x - pr.x);
      const curAng = Math.atan2(pr.vy, pr.vx);
      const spd = Math.hypot(pr.vx, pr.vy);
      let diff = desired - curAng;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const distT = Math.hypot(thbH.x - pr.x, thbH.y - pr.y);
      if (pr.homing) {
        const turnRate = pr.homingRate || 3.4;
        const newAng = curAng + Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
        pr.vx = Math.cos(newAng) * spd;
        pr.vy = Math.sin(newAng) * spd;
      } else if (pr.softHoming > 0 && Math.abs(diff) <= 0.84 && distT < 540) {
        // Natural forward-cone soft homing (curves cleanly into strafing enemies without 180° loops!)
        const turnRate = pr.softHoming;
        const newAng = curAng + Math.max(-turnRate * dt, Math.min(turnRate * dt, diff));
        pr.vx = Math.cos(newAng) * spd;
        pr.vy = Math.sin(newAng) * spd;
      }
    }

    const projSpdMult = (state.fieldEffect && state.fieldEffect.kind === 'gravity_inversion' && pr.ownerIsPlayer !== state.fieldEffect.ownerIsPlayer) ? 0.45 : 1.0;
    pr.x += pr.vx * projSpdMult * dt;
    pr.y += pr.vy * projSpdMult * dt;
    pr.life -= dt;

    // Fire, Water, Grass & Psychic projectiles interact with tiles & runestones as they fly!
    if (!pr.fromGeyser && (pr.type === 'FIRE' || pr.type === 'WATER' || pr.type === 'GRASS' || pr.type === 'PSYCHIC') && Math.random() < 0.35) {
      applyElementToTerrain(pr.x, pr.y, pr.type, pr.ownerIsPlayer, 22);
    }

    if (state.particles.length < 80 && Math.random() < 0.55) {
      if (pr.vfx === 'wol_aqua_arc' || pr.vfx === 'wol_bubble_orb') {
        // WoL directional perpendicular droplet shedding (crisp white foam + cerulean drops)
        const ang = Math.atan2(pr.vy, pr.vx);
        const side = Math.random() < 0.5 ? 1 : -1;
        const pAng = ang + side * (Math.PI * 0.5 + (Math.random() - 0.5) * 0.5);
        const pSpd = 45 + Math.random() * 55;
        state.particles.push({
          x: pr.x, y: pr.y, vx: Math.cos(pAng) * pSpd, vy: Math.sin(pAng) * pSpd,
          size: 2.5 + Math.random() * 1.5, color: Math.random() < 0.45 ? '#f0f9ff' : '#38bdf8',
          shape: 'square', rot: 0, life: 0.16, maxLife: 0.16
        });
      } else {
        state.particles.push({
          x: pr.x, y: pr.y, vx: (Math.random() - 0.5) * 35, vy: (Math.random() - 0.5) * 35,
          size: pr.vfx === 'flamethrower' ? 6 : 4, color: pr.color, shape: 'square', rot: 0, life: 0.16, maxLife: 0.16
        });
      }
    }

    // Tactical Rock, Cliff Elevation & Tree Trunk Cover Collision (Ghost phases right through!)
    const prRad = pr.radius || pr.r || 10;
    if (!pr.phaseRocks) {
      if (!pr.homing && getElevAt(pr.x, pr.y) > (pr.elev || 0)) {
        spawnParticles(pr.x, pr.y, '#94a3b8', 8, 130);
        state.projectiles.splice(i, 1);
        continue;
      }
      const hitRock = state.rocks.find(rk => Math.hypot(pr.x - rk.x, pr.y - rk.y) < rk.r + prRad * 0.65);
      if (hitRock) {
        damageRock(hitRock, pr.damage, pr.type, attacker, pr.ownerIsPlayer);
        if (!pr.fromGeyser) applyElementToTerrain(pr.x, pr.y, pr.type, pr.ownerIsPlayer, 32);
        state.projectiles.splice(i, 1);
        continue;
      }
      const hitTree = state.trees.find(tr => !tr.fallen && Math.hypot(pr.x - tr.x, pr.y - tr.y) < tr.trunkR + prRad * 0.75);
      if (hitTree) {
        damageTree(hitTree, pr.damage, pr.type, attacker, pr.ownerIsPlayer);
        if (!pr.fromGeyser) applyElementToTerrain(pr.x, pr.y, pr.type, pr.ownerIsPlayer, 34);
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    const thb = getFighterHitbox(target);
    const hitTarget = Math.hypot(pr.x - thb.x, pr.y - thb.y) <= prRad + thb.r;
    if (hitTarget) {
      // Boss Anti-Spam Comeback Barrier: reflects incoming Basic projectiles back at the player!
      if ((target.reflectBarrierTimer || 0) > 0 && !pr.heavy && !pr.reflected) {
        pr.ownerIsPlayer = !pr.ownerIsPlayer;
        pr.reflected = true;
        const revAng = Math.atan2(getFighterHitbox(attacker).y - pr.y, getFighterHitbox(attacker).x - pr.x);
        const spdNow = Math.max(460, Math.hypot(pr.vx, pr.vy) * 1.15);
        pr.vx = Math.cos(revAng) * spdNow;
        pr.vy = Math.sin(revAng) * spdNow;
        pr.life = Math.max(pr.life, 0.95);
        pr.color = '#38bdf8';
        sound.tone(860, 0.08, 'triangle', 0.08);
        spawnParticles(pr.x, pr.y, '#e0f2fe', 7, 170);
        addPopup(target.x, target.y - 68, '🛡 DEFLECT!', '#38bdf8', 0.85);
        continue;
      }
      applyDamage(attacker, target, pr.damage, pr.type, pr.ownerIsPlayer, !!pr.heavy);
      if (!pr.fromGeyser) applyElementToTerrain(pr.x, target.y, pr.type, pr.ownerIsPlayer, pr.splashFinisher ? 54 : 38);
      if (pr.splashFinisher) {
        // WoL Bubble Sphere 360° Splash Ring + elliptical water ripple!
        state.slashes.push({
          x: pr.x, y: target.y - 6, angle: 0, radius: 64,
          color: '#38bdf8', vfx: 'wol_splash_ring', life: 0.28, maxLife: 0.28, isRing: true
        });
        spawnParticles(pr.x, target.y - 8, '#f0f9ff', 10, 190);
        if (state.ripples && state.ripples.length < 32) state.ripples.push({ x: pr.x, y: target.y + 4, life: 0.6, maxLife: 0.6 });
      }
      if (pr.leavesPool) {
        state.hazards.push({
          ownerIsPlayer: pr.ownerIsPlayer, x: pr.x, y: target.y, radius: 44,
          damage: 5, tick: 0.4, type: pr.type, color: '#9333ea', life: 3.4, maxLife: 3.4
        });
      }
      state.projectiles.splice(i, 1);
      continue;
    }

    if (pr.life <= 0 || pr.x < 0 || pr.x > state.worldW || pr.y < 0 || pr.y > state.worldH) {
      if (pr.leavesPool && pr.life <= 0) {
        state.hazards.push({
          ownerIsPlayer: pr.ownerIsPlayer, x: pr.x, y: pr.y, radius: 44,
          damage: 5, tick: 0.4, type: pr.type, color: '#9333ea', life: 3.0, maxLife: 3.0
        });
      }
      state.projectiles.splice(i, 1);
    }
  }

  // Lingering Toxic Hazards
  for (let i = state.hazards.length - 1; i >= 0; i--) {
    const hz = state.hazards[i];
    hz.life -= dt;
    hz.tick -= dt;
    const target = hz.ownerIsPlayer ? e : p;
    const attacker = hz.ownerIsPlayer ? p : e;
    if (hz.tick <= 0) {
      hz.tick = 0.55;
      if (Math.hypot(target.x - hz.x, target.y - hz.y) <= hz.radius + 14) {
        applyDamage(attacker, target, hz.damage, hz.type, hz.ownerIsPlayer, false, true);
        applyStatus(target, 'poison', 3.0);
      }
    }
    if (hz.life <= 0) state.hazards.splice(i, 1);
  }

  // Draco Meteors (smash rocks too!)
  for (let i = state.meteors.length - 1; i >= 0; i--) {
    const mt = state.meteors[i];
    mt.delay -= dt;
    if (mt.delay <= 0) {
      const target = mt.ownerIsPlayer ? e : p;
      const attacker = mt.ownerIsPlayer ? p : e;
      state.shake = Math.max(state.shake, 11);
      sound.hit(true);
      spawnHitSpark(mt.x, mt.y - 8, 'draco_explosion', 1.35, 0.38);
      spawnParticles(mt.x, mt.y, '#f97316', 24, 240);
      applyElementToTerrain(mt.x, mt.y, 'FIRE', mt.ownerIsPlayer, 48);
      state.rocks.slice().forEach(rk => {
        if (Math.hypot(rk.x - mt.x, rk.y - mt.y) <= mt.radius + rk.r) damageRock(rk, 40, 'DRAGON', attacker, mt.ownerIsPlayer);
      });
      state.trees.slice().forEach(tr => {
        if (!tr.fallen && Math.hypot(tr.x - mt.x, tr.y - mt.y) <= mt.radius + tr.canopyR * 0.65) damageTree(tr, 45, 'FIRE', attacker, mt.ownerIsPlayer);
      });
      state.slashes.push({
        x: mt.x, y: mt.y, angle: 0, radius: mt.radius,
        color: '#f97316', vfx: 'meteor_impact', life: 0.3, maxLife: 0.3, isRing: true
      });
      if (Math.hypot(target.x - mt.x, target.y - mt.y) <= mt.radius + 20) {
        applyDamage(attacker, target, mt.damage, mt.type, mt.ownerIsPlayer, true);
      }
      state.meteors.splice(i, 1);
    }
  }

  for (let i = state.slashes.length - 1; i >= 0; i--) {
    state.slashes[i].life -= dt;
    if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
  }
  // Expanding Water Cones (Blastoise Surf Wave)
  if (state.waterCones) {
    for (let i = state.waterCones.length - 1; i >= 0; i--) {
      const wc = state.waterCones[i];
      wc.life -= dt;
      const prog = Math.max(0, Math.min(1, 1 - wc.life / Math.max(0.01, wc.maxLife)));
      wc.r = 28 + (wc.maxR - 28) * (1 - Math.pow(1 - prog, 1.8));
      const target = wc.ownerIsPlayer ? e : p;
      const attacker = wc.ownerIsPlayer ? p : e;
      if (!wc.hitDone && target && target.hp > 0) {
        const thb = getFighterHitbox(target);
        const dx = thb.x - wc.x, dy = thb.y - wc.y;
        const dist = Math.hypot(dx, dy);
        const innerR = Math.max(0, wc.r - 68);
        if (dist <= wc.r + thb.r * 0.65 && dist >= innerR - thb.r * 0.5) {
          let diff = Math.atan2(dy, dx) - wc.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= wc.spread + 0.10) {
            wc.hitDone = true;
            const pushAng = Math.atan2(dy, dx);
            target.kbVx = Math.cos(pushAng) * 260;
            target.kbVy = Math.sin(pushAng) * 260;
            applyDamage(attacker, target, wc.damage, wc.type || 'WATER', wc.ownerIsPlayer, true, false, false);
            spawnParticles(thb.x, thb.y, '#f0f9ff', 10, 190);
          }
        }
      }
      if (wc.life <= 0) {
        if (typeof spawnGroundDecal === 'function') {
          const mx = wc.x + Math.cos(wc.angle) * (wc.maxR * 0.55);
          const my = wc.y + Math.sin(wc.angle) * (wc.maxR * 0.55);
          spawnGroundDecal(mx, my, 'water_pool', 46, 9.0);
        }
        state.waterCones.splice(i, 1);
      }
    }
  }
  for (let i = state.beams.length - 1; i >= 0; i--) {
    const bm = state.beams[i];
    bm.life -= dt;
    // Extending Wide Beam update (for QCF Beams & Ice Beams!)
    if (bm.speed && bm.curLen < bm.maxLen) {
      bm.curLen = Math.min(bm.maxLen, bm.curLen + bm.speed * dt);
      bm.x2 = bm.x1 + Math.cos(bm.angle) * bm.curLen;
      bm.y2 = bm.y1 + Math.sin(bm.angle) * bm.curLen;

      // Paint terrain along beam head
      if (bm.curLen - (bm.paintStep || 0) >= 56) {
        bm.paintStep = bm.curLen;
        applyElementToTerrain(bm.x2, bm.y2, bm.type, bm.ownerIsPlayer, 34);
      }

      // Check collision with opposing beam -> BEAM CLASH!
      const otherBeam = state.beams.find((ob, idx) => idx !== i && ob.ownerIsPlayer !== bm.ownerIsPlayer && (ob.vfx === 'qcf_beam' || ob.vfx === 'ice_beam' || ob.vfx === 'hydro_pump' || ob.vfx === 'wol_hydro_pump' || ob.vfx === 'wol_hydro_cannon'));
      if (otherBeam && pointToSegmentDist(bm.x2, bm.y2, otherBeam.x1, otherBeam.y1, otherBeam.x2, otherBeam.y2) <= 44) {
        startBeamClash(bm, otherBeam);
        break;
      }

      // Crystal Pillar ricochet!
      if (!bm.phaseRocks && !bm.ricocheted) {
        const hitCrystal = state.rocks.find(rk => rk.kind === 'crystal' && Math.hypot(rk.x - bm.x2, rk.y - bm.y2) <= rk.r + 18 && Math.hypot(rk.x - bm.x1, rk.y - bm.y1) > 40);
        if (hitCrystal) {
          bm.ricocheted = true;
          bm.maxLen = bm.curLen;
          const tgt = bm.ownerIsPlayer ? e : p;
          if (tgt && tgt.hp > 0) {
            const bAng = Math.atan2((tgt.y - 14) - hitCrystal.y, tgt.x - hitCrystal.x);
            state.beams.push({
              ownerIsPlayer: bm.ownerIsPlayer, x1: hitCrystal.x, y1: hitCrystal.y - 6,
              x2: hitCrystal.x + Math.cos(bAng) * 20, y2: hitCrystal.y - 6 + Math.sin(bAng) * 20,
              angle: bAng, curLen: 20, maxLen: 360, speed: 820,
              color: '#67e8f9', core: '#ffffff', vfx: 'qcf_beam', width: bm.width * 1.1,
              damage: Math.round(bm.damage * 1.25), type: bm.type, ricocheted: true, hitDone: false,
              paintStep: 0, life: 0.72, maxLife: 0.72
            });
            spawnHitSpark(hitCrystal.x, hitCrystal.y - 6, 'spark', 1.35, 0.28);
            recordReaction(hitCrystal.x, hitCrystal.y - 16, '💎 CRYSTAL RICOCHET!', '#67e8f9');
          }
        }
      }

      // Psybeam parries enemy projectiles along the beam
      if (bm.type === 'PSYCHIC') {
        state.projectiles.forEach(pr => {
          if (pr.ownerIsPlayer !== bm.ownerIsPlayer && pointToSegmentDist(pr.x, pr.y, bm.x1, bm.y1, bm.x2, bm.y2) <= 36) {
            pr.ownerIsPlayer = bm.ownerIsPlayer;
            pr.vx = -pr.vx * 1.35; pr.vy = -pr.vy * 1.35;
            pr.type = 'PSYCHIC'; pr.color = '#e879f9';
          }
        });
      }

      // Hit target check (aligned to exact sprite hurtbox center & scaled radius!)
      const tgt = bm.ownerIsPlayer ? e : p;
      const atk = bm.ownerIsPlayer ? p : e;
      if (!bm.hitDone && tgt && tgt.hp > 0) {
        const bthb = getFighterHitbox(tgt);
        if (pointToSegmentDist(bthb.x, bthb.y, bm.x1, bm.y1, bm.x2, bm.y2) <= (bm.width * 0.55 + bthb.r)) {
          bm.hitDone = true;
          applyDamage(atk, tgt, bm.damage, bm.type, bm.ownerIsPlayer, true, false, false);
        }
      }
    }
    if (bm.life <= 0) state.beams.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.rot += dt * 7; pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = (state.hitSparks ? state.hitSparks.length - 1 : -1); i >= 0; i--) {
    const hs = state.hitSparks[i];
    hs.life -= dt;
    if (hs.life <= 0) state.hitSparks.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const po = state.popups[i];
    po.x += (po.vx || 0) * dt;
    po.y += po.vy * dt;
    if (po.gravity) po.vy += po.gravity * dt;
    po.life -= dt;
    if (po.life <= 0) state.popups.splice(i, 1);
  }

  state.ambientDots.forEach(d => {
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.y < -10) { d.y = state.worldH + 10; d.x = Math.random() * state.worldW; }
    if (d.x < -10) d.x = state.worldW + 10;
    if (d.x > state.worldW + 10) d.x = -10;
  });

  syncHUD();
}
