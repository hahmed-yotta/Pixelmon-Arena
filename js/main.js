// ==================== EVENT WIRING ====================
function wireControls() {
  els.btnGuide.addEventListener('click', () => els.guideModal.classList.remove('hidden'));
  els.btnCloseGuide.addEventListener('click', () => els.guideModal.classList.add('hidden'));
  els.guideModal.addEventListener('click', (ev) => {
    if (ev.target === els.guideModal) els.guideModal.classList.add('hidden');
  });

  if (els.btnControls && els.controlsModal) {
    els.btnControls.addEventListener('click', () => els.controlsModal.classList.remove('hidden'));
    els.btnCloseControls.addEventListener('click', () => els.controlsModal.classList.add('hidden'));
    els.controlsModal.addEventListener('click', (ev) => { if (ev.target === els.controlsModal) els.controlsModal.classList.add('hidden'); });
  }
  if (els.presetWasd) els.presetWasd.addEventListener('click', () => { state.settings.controlPreset = 'wasd'; saveQolSettings(); applySettingsToUI(); showToast('🎮 Controls: WASD + J / K / F'); });
  if (els.presetArrows) els.presetArrows.addEventListener('click', () => { state.settings.controlPreset = 'arrows'; saveQolSettings(); applySettingsToUI(); showToast('🎮 Controls: Arrows + Z / X / C'); });

  if (els.btnSettings && els.settingsModal) {
    els.btnSettings.addEventListener('click', () => els.settingsModal.classList.remove('hidden'));
    els.btnCloseSettings.addEventListener('click', () => els.settingsModal.classList.add('hidden'));
    els.settingsModal.addEventListener('click', (ev) => { if (ev.target === els.settingsModal) els.settingsModal.classList.add('hidden'); });
  }
  if (els.btnCloseInspector && els.inspectorModal) {
    els.btnCloseInspector.addEventListener('click', () => els.inspectorModal.classList.add('hidden'));
    els.inspectorModal.addEventListener('click', (ev) => { if (ev.target === els.inspectorModal) els.inspectorModal.classList.add('hidden'); });
  }

  // Settings Inputs
  if (els.setVolume) els.setVolume.addEventListener('input', () => { state.settings.volume = parseInt(els.setVolume.value, 10); saveQolSettings(); applySettingsToUI(); });
  if (els.setShake) els.setShake.addEventListener('change', () => { state.settings.shake = els.setShake.value; saveQolSettings(); });
  if (els.setReticle) els.setReticle.addEventListener('change', () => { state.settings.reticle = els.setReticle.value; saveQolSettings(); });
  if (els.setDmgNums) els.setDmgNums.addEventListener('change', () => { state.settings.dmgNums = els.setDmgNums.checked; saveQolSettings(); });
  if (els.setMicroHud) els.setMicroHud.addEventListener('change', () => { state.settings.microHud = els.setMicroHud.checked; saveQolSettings(); });
  if (els.setTeamRims) els.setTeamRims.addEventListener('change', () => { state.settings.teamRims = els.setTeamRims.checked; saveQolSettings(); });
  if (els.setAutoPause) els.setAutoPause.addEventListener('change', () => { state.settings.autoPause = els.setAutoPause.checked; saveQolSettings(); });
  if (els.setShowFps) els.setShowFps.addEventListener('change', () => { state.settings.showFps = els.setShowFps.checked; saveQolSettings(); applySettingsToUI(); });

  // Setup QOL: Random Arena, Mirror Match, Search, Saved Squads
  if (els.btnRandomArena) {
    els.btnRandomArena.addEventListener('click', () => {
      const arenas = ['verdant_plains', 'obsidian_gorge', 'glacial_cavern', 'sunscorched_dunes', 'haunted_manor', 'volt_spire'];
      const others = arenas.filter(a => a !== state.arenaKey);
      state.arenaKey = others[Math.floor(Math.random() * others.length)];
      sound.tone(620, 0.06, 'triangle', 0.05);
      renderSetupUI();
    });
  }
  if (els.btnMirrorMatch) {
    els.btnMirrorMatch.addEventListener('click', () => {
      state.enemyTeamIds = state.playerTeamIds.slice();
      sound.tone(740, 0.07, 'triangle', 0.05);
      renderSetupUI();
      showToast('🪞 Mirror Match set!');
    });
  }
  if (els.rosterSearch) {
    els.rosterSearch.addEventListener('input', () => {
      state.rosterSearch = els.rosterSearch.value;
      if (els.btnClearSearch) els.btnClearSearch.classList.toggle('hidden', !state.rosterSearch);
      renderSetupUI();
    });
  }
  if (els.btnClearSearch) {
    els.btnClearSearch.addEventListener('click', () => {
      state.rosterSearch = '';
      if (els.rosterSearch) els.rosterSearch.value = '';
      els.btnClearSearch.classList.add('hidden');
      renderSetupUI();
    });
  }
  document.querySelectorAll('.squad-load-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const slot = parseInt(btn.dataset.slot, 10);
      state.activeSquadSlot = slot;
      const raw = localStorage.getItem(`poke_arena_squad_${slot}`);
      if (raw) {
        try {
          const data = JSON.parse(raw);
          if (Array.isArray(data.team) && data.team.length) {
            state.playerTeamIds = data.team.slice(0, teamLimit());
            if (data.trainerId) state.trainerId = data.trainerId;
            if (data.selectedStages) state.selectedStages = data.selectedStages;
            if (typeof data.shinyMode === 'boolean') state.shinyMode = data.shinyMode;
            sound.tone(760, 0.07, 'triangle', 0.06);
            showToast(`📂 Loaded Squad Slot ${slot}!`);
          }
        } catch (_) {}
      } else {
        showToast(`Slot ${slot} is empty — click 💾 Save to store your team!`);
      }
      renderSetupUI();
    });
  });
  if (els.btnSaveSquad) {
    els.btnSaveSquad.addEventListener('click', () => {
      const slot = state.activeSquadSlot || 1;
      const payload = {
        team: state.playerTeamIds.slice(),
        trainerId: state.trainerId,
        selectedStages: state.selectedStages,
        shinyMode: state.shinyMode
      };
      try { localStorage.setItem(`poke_arena_squad_${slot}`, JSON.stringify(payload)); } catch (_) {}
      sound.tone(880, 0.08, 'triangle', 0.06);
      renderSetupUI();
      showToast(`💾 Saved Squad to Slot ${slot}!`);
    });
  }

  els.btnSpriteMode.addEventListener('click', () => {
    state.usePmdSprites = !state.usePmdSprites;
    els.btnSpriteMode.textContent = state.usePmdSprites ? 'Sprites: PMD 8-Dir' : 'Sprites: Gen 5 GIF';
    showToast(state.usePmdSprites ? '8-Directional PMD SpriteCollab enabled' : 'Gen 5 Animated GIF sprites enabled');
  });

  const setMode = (m) => {
    state.mode = m;
    const activeCls = 'px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white';
    const idleCls = 'px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-400 hover:text-white';
    const gauntActive = 'px-2.5 py-1.5 rounded-lg text-xs font-bold bg-amber-500 text-slate-950';
    const gauntIdle = 'px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-300 hover:text-amber-200';
    const trainActive = 'px-2.5 py-1.5 rounded-lg text-xs font-bold bg-cyan-500 text-slate-950';
    const trainIdle = 'px-2.5 py-1.5 rounded-lg text-xs font-bold text-cyan-300 hover:text-cyan-200';
    els.mode1v1.className = m === '1v1' ? activeCls : idleCls;
    els.mode3v3.className = m === '3v3' ? activeCls : idleCls;
    if (els.mode6v6) els.mode6v6.className = m === '6v6' ? activeCls : idleCls;
    if (els.modeGauntlet) els.modeGauntlet.className = m === 'gauntlet' ? gauntActive : gauntIdle;
    if (els.modeTraining) els.modeTraining.className = m === 'training' ? trainActive : trainIdle;
    const lim = teamLimit();
    while (state.playerTeamIds.length < lim) {
      const next = ROSTER.find(r => !state.playerTeamIds.includes(r.id));
      if (next) state.playerTeamIds.push(next.id); else break;
    }
    renderSetupUI();
  };
  els.mode1v1.addEventListener('click', () => setMode('1v1'));
  els.mode3v3.addEventListener('click', () => setMode('3v3'));
  if (els.mode6v6) els.mode6v6.addEventListener('click', () => setMode('6v6'));
  if (els.modeGauntlet) els.modeGauntlet.addEventListener('click', () => setMode('gauntlet'));
  if (els.modeTraining) els.modeTraining.addEventListener('click', () => setMode('training'));

  const setDifficulty = (d) => {
    state.difficulty = d;
    const map = [
      [els.diffCasual, 'casual', 'bg-sky-600 text-white'],
      [els.diffRival, 'rival', 'bg-emerald-600 text-white'],
      [els.diffAce, 'ace', 'bg-amber-600 text-white'],
      [els.diffChampion, 'champion', 'bg-rose-600 text-white']
    ];
    map.forEach(([el, key, cls]) => {
      if (!el) return;
      el.className = `px-2 py-1.5 rounded-lg text-[11px] font-bold ${d === key ? cls : 'text-slate-400 hover:text-white'}`;
    });
  };
  if (els.diffCasual) els.diffCasual.addEventListener('click', () => setDifficulty('casual'));
  if (els.diffRival) els.diffRival.addEventListener('click', () => setDifficulty('rival'));
  if (els.diffAce) els.diffAce.addEventListener('click', () => setDifficulty('ace'));
  if (els.diffChampion) els.diffChampion.addEventListener('click', () => setDifficulty('champion'));

  if (els.rivalTrainerSelect) {
    els.rivalTrainerSelect.addEventListener('change', () => {
      state.rivalTrainerId = els.rivalTrainerSelect.value;
    });
  }

  document.querySelectorAll('.arena-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.arenaKey = btn.dataset.arena;
      renderSetupUI();
    });
  });

  if (els.btnShinyToggle) {
    els.btnShinyToggle.addEventListener('click', () => {
      sound.init();
      state.shinyMode = !state.shinyMode;
      sound.tone(state.shinyMode ? 1046 : 440, 0.08, 'triangle', 0.07);
      renderSetupUI();
    });
  }
  if (els.btnEvoMode) {
    els.btnEvoMode.addEventListener('click', () => {
      sound.init();
      state.evolutionMode = !state.evolutionMode;
      sound.tone(state.evolutionMode ? 880 : 440, 0.08, 'triangle', 0.07);
      renderSetupUI();
    });
  }

  els.btnRandomTeam.addEventListener('click', () => {
    const shuffled = [...ROSTER].sort(() => Math.random() - 0.5);
    state.playerTeamIds = shuffled.slice(0, teamLimit()).map(r => r.id);
    renderSetupUI();
  });
  els.btnSwapRival.addEventListener('click', () => {
    const pool = ROSTER.filter(r => !state.playerTeamIds.includes(r.id)).sort(() => Math.random() - 0.5);
    const fallback = [...ROSTER].sort(() => Math.random() - 0.5);
    state.enemyTeamIds = (pool.length >= teamLimit() ? pool : fallback).slice(0, teamLimit()).map(r => r.id);
    renderSetupUI();
  });

  els.btnStartBattle.addEventListener('click', () => startBattle(false));

  const goToRoster = () => {
    state.running = false;
    state.paused = false;
    state.gameOver = false;
    if (state.rafId) cancelAnimationFrame(state.rafId);
    els.battleScreen.classList.add('hidden');
    els.battleScreen.classList.remove('flex');
    els.setupScreen.classList.remove('hidden');
    els.btnPause.classList.add('hidden');
    if (els.btnMainMenu) els.btnMainMenu.classList.add('hidden');
    els.battleOverlay.classList.add('hidden');
    if (els.arenaBanner) els.arenaBanner.classList.add('hidden');
    if (els.trainerIntroSplash) els.trainerIntroSplash.classList.add('hidden');
    if (els.rivalCalloutBox) els.rivalCalloutBox.classList.add('hidden');
    if (els.dummyTelemetry) els.dummyTelemetry.classList.add('hidden');
    if (els.inputTapeBox) els.inputTapeBox.classList.add('hidden');
    if (els.fpsCounter) els.fpsCounter.classList.add('hidden');
    renderSetupUI();
  };
  if (els.btnMainMenu) els.btnMainMenu.addEventListener('click', goToRoster);
  if (els.btnRosterView) els.btnRosterView.addEventListener('click', goToRoster);
  els.btnBackToRoster.addEventListener('click', goToRoster);

  const togglePause = () => {
    if (!state.running || state.gameOver || state.koSlowMo > 0) return;
    state.paused = !state.paused;
    els.btnPause.textContent = state.paused ? '▶ Resume' : '⏸ Pause';
    if (state.paused) {
      els.overlayBadge.textContent = 'PAUSED';
      els.overlayTitle.textContent = 'BATTLE PAUSED';
      if (els.overlayGrade) els.overlayGrade.classList.add('hidden');
      if (els.overlayMvpRow) els.overlayMvpRow.classList.add('hidden');
      if (els.overlayStatsGrid) els.overlayStatsGrid.classList.add('hidden');
      if (els.btnRestartMatch) els.btnRestartMatch.classList.remove('hidden');
      els.overlayStats.textContent = `Damage: ${state.damageDealt}  •  Max Combo: ${state.maxCombo}  •  Reactions: ${state.reactionsTriggered}`;
      els.btnResumeOrRematch.textContent = '▶ RESUME';
      els.battleOverlay.classList.remove('hidden');
    } else {
      els.battleOverlay.classList.add('hidden');
      if (els.btnRestartMatch) els.btnRestartMatch.classList.add('hidden');
      state.lastTs = performance.now();
    }
  };
  els.btnPause.addEventListener('click', togglePause);
  if (els.btnRestartMatch) {
    els.btnRestartMatch.addEventListener('click', () => startBattle(false));
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.settings.autoPause && state.running && !state.paused && !state.gameOver && state.koSlowMo <= 0) {
      togglePause();
    }
  });

  els.btnResumeOrRematch.addEventListener('click', () => {
    if (state.paused && !state.gameOver) togglePause();
    else if (state.gauntlet && state.gauntlet.nextPending) startBattle(true);
    else startBattle(false);
  });

  els.btnMute.addEventListener('click', () => {
    sound.muted = !sound.muted;
    els.btnMute.textContent = sound.muted ? '🔇 Muted' : '🔊 SFX';
  });

  els.btnMove1.addEventListener('click', () => { if (state.running && !state.paused && !state.gameOver) performMove1(activePlayer(), activeEnemy(), true); });
  els.btnMove2.addEventListener('click', () => { if (state.running && !state.paused && !state.gameOver) performMove2(activePlayer(), activeEnemy(), true); });
  if (els.btnGuard) {
    const startGuard = (ev) => {
      ev.preventDefault();
      if (!state.running || state.paused || state.gameOver) return;
      const p = activePlayer();
      if (p && (p.guardCd || 0) <= 0 && p.guardBrokenCd <= 0 && p.guardHp > 12) {
        p.guarding = true;
        p.guardJustTimer = 0.18;
      }
    };
    const endGuard = () => {
      const p = activePlayer();
      if (p && p.guarding) { p.guardCd = 0.85; p.guarding = false; }
    };
    els.btnGuard.addEventListener('pointerdown', startGuard);
    els.btnGuard.addEventListener('pointerup', endGuard);
    els.btnGuard.addEventListener('pointerleave', endGuard);
    els.btnGuard.addEventListener('pointercancel', endGuard);
  }
  els.btnDash.addEventListener('click', () => {
    if (!state.running || state.paused || state.gameOver) return;
    const p = activePlayer(), e = activeEnemy();
    performDash(p, p.x - e.x, p.y - e.y);
  });
  els.btnUlt.addEventListener('click', () => { if (state.running && !state.paused && !state.gameOver) performUltimate(activePlayer(), activeEnemy(), true); });
  if (els.btnMega) els.btnMega.addEventListener('click', () => {
    if (!state.running || state.paused || state.gameOver) return;
    if (state.mode === 'training') toggleTrainingMega(activePlayer(), true);
    else performMegaEvolution(activePlayer(), activeEnemy(), true);
  });
  els.btnTag.addEventListener('click', () => tagNextPlayer());
  if (els.btnAssist) els.btnAssist.addEventListener('click', () => performQuickAssist(true));

  if (els.btnTrainToggleMega) els.btnTrainToggleMega.addEventListener('click', () => {
    if (state.running && state.mode === 'training') toggleTrainingMega(activePlayer(), true);
  });
  if (els.btnTrainEvolve) els.btnTrainEvolve.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training') return;
    const p = activePlayer();
    const line = (typeof EVOLUTION_LINES !== 'undefined') ? EVOLUTION_LINES[p.id] : null;
    if (!line) { showToast(`${p.name} has no pre-evolutions!`); return; }
    const cur = (typeof p.evoStage === 'number') ? p.evoStage : (line.length - 1);
    const next = (cur + 1) % line.length;
    evolveFighterStage(p, next - cur);
  });
  if (els.btnTrainRivalMega) els.btnTrainRivalMega.addEventListener('click', () => {
    if (state.running && state.mode === 'training') toggleTrainingMega(activeEnemy(), false);
  });
  if (els.btnTrainDummyMode) els.btnTrainDummyMode.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training') return;
    const order = ['wobbuffet_passive', 'wobbuffet_counter', 'rival_spar'];
    const nextIdx = (order.indexOf(state.dummyMode) + 1) % order.length;
    state.dummyMode = order[nextIdx];
    state.trainingDummySpar = (state.dummyMode === 'rival_spar');
    const curE = activeEnemy();
    const ex = curE ? curE.x : state.worldW * 0.5 + 190;
    const ey = curE ? curE.y : state.worldH * 0.5;
    if (state.dummyMode === 'rival_spar') {
      const rid = state.enemyTeamIds[0] || 'blastoise';
      state.enemySquad = [createFighterInstance(rid, ex, ey, -1)];
      loadPmdSpritesForDex(state.enemySquad[0].dex);
    } else if (!curE || !curE.isWobbuffetDummy) {
      state.enemySquad = [createWobbuffetDummyInstance(ex, ey)];
      loadPmdSpritesForDex(202);
    }
    state.enemyIdx = 0;
    state.dummyCounterCd = 1.6;
    state.dummyCounterTelegraph = 0;
    loadActiveSprites();
    syncHUD();
    syncTrainingBar();
    const msg = state.dummyMode === 'wobbuffet_passive' ? '🥊 Wobbuffet: Passive Punching Bag'
      : (state.dummyMode === 'wobbuffet_counter' ? '🛡️ Wobbuffet: Telegraphed Counter Mode (Practice Perfect Block!)' : '🤖 Rival AI Sparring Active');
    showToast(msg);
  });
  if (els.btnTrainWeather) els.btnTrainWeather.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training') return;
    const biomeWeathers = {
      verdant_plains: ['breeze', 'spore_bloom', 'firestorm', 'rain', 'overgrowth_surge'],
      obsidian_gorge: ['ashfall', 'obsidian_rain', 'acid_smog', 'magma_surge', 'clear'],
      glacial_cavern: ['snowfall', 'brittle_permafrost', 'whiteout_blizzard', 'glacial_mist', 'hail'],
      sunscorched_dunes: ['sandstorm', 'glassy_downpour', 'oasis_fog', 'leaf_dust_devil', 'sun'],
      haunted_manor: ['spectral_mist', 'exorcism_radiance', 'wisp_surge', 'poltergeist_gale', 'eclipse'],
      volt_spire: ['static_charge', 'short_circuit', 'magnetic_storm', 'overclock_surge', 'storm']
    };
    const list = biomeWeathers[state.arenaKey] || ['clear', 'sun', 'rain', 'storm', 'hail', 'sandstorm'];
    const cur = state.weather ? state.weather.kind : 'clear';
    const nextW = list[(list.indexOf(cur) + 1) % list.length];
    state.weather.kind = nextW;
    state.weather.timer = 99;
    state.weather.intensity = 1;
    syncTrainingBar();
    showToast(`🌦️ Weather set to ${nextW.replace(/_/g, ' ').toUpperCase()}`);
  });
  if (els.btnTrainHitbox) els.btnTrainHitbox.addEventListener('click', () => {
    state.dummyShowHitboxes = !state.dummyShowHitboxes;
    syncTrainingBar();
    showToast(state.dummyShowHitboxes ? '🟥 Hitbox / Hurtbox Overlay ON' : 'Hitbox Overlay OFF');
  });
  if (els.btnTrainTape) els.btnTrainTape.addEventListener('click', () => {
    state.dummyShowTape = !state.dummyShowTape;
    syncTrainingBar();
  });
  if (els.btnTrainSave) els.btnTrainSave.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training') return;
    const p = activePlayer(), e = activeEnemy();
    if (!p || !e) return;
    state.dummySavedState = {
      px: p.x, py: p.y, pHp: p.hp, pUlt: p.ultCharge, pMega: p.megaCharge,
      ex: e.x, ey: e.y, eHp: e.hp,
      weather: state.weather ? state.weather.kind : 'clear'
    };
    sound.tone(860, 0.06, 'triangle', 0.06);
    showToast('💾 Saved Lab State [F6 to Load]');
  });
  if (els.btnTrainLoad) els.btnTrainLoad.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training' || !state.dummySavedState) {
      showToast('No saved state yet — click 💾 Save [F5] first!');
      return;
    }
    const s = state.dummySavedState;
    const p = activePlayer(), e = activeEnemy();
    if (p) { p.x = s.px; p.y = s.py; p.hp = s.pHp; p.ultCharge = s.pUlt; p.megaCharge = s.pMega; p.vx = 0; p.vy = 0; p.kbVx = 0; p.kbVy = 0; }
    if (e) { e.x = s.ex; e.y = s.ey; e.hp = s.eHp; e.vx = 0; e.vy = 0; e.kbVx = 0; e.kbVy = 0; }
    if (state.weather) state.weather.kind = s.weather;
    syncHUD();
    syncTrainingBar();
    sound.tone(640, 0.06, 'triangle', 0.06);
    showToast('📥 Loaded Lab State!');
  });
  if (els.btnTrainSwap) els.btnTrainSwap.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training') return;
    const p = activePlayer();
    const curIdx = ROSTER.findIndex(r => r.id === (p ? p.id : 'charizard'));
    const nextBase = ROSTER[(curIdx + 1) % ROSTER.length];
    const px = p ? p.x : state.worldW * 0.5 - 190;
    const py = p ? p.y : state.worldH * 0.5;
    const inst = createFighterInstance(nextBase.id, px, py, 1);
    inst.ultCharge = 100;
    inst.isShiny = !!(state.shinyMode || state.shinyRosterIds.includes(nextBase.id));
    state.playerSquad[state.playerIdx] = inst;
    loadPmdSpritesForDex(inst.dex);
    loadActiveSprites();
    syncHUD();
    syncTrainingBar();
    showToast(`🔀 Swapped to ${inst.name}!`);
  });
  if (els.btnTrainReset) els.btnTrainReset.addEventListener('click', () => {
    if (!state.running || state.mode !== 'training') return;
    const p = activePlayer(), e = activeEnemy();
    if (p) { p.hp = p.maxHp; p.ultCharge = 100; p.x = state.worldW * 0.5 - 190; p.y = state.worldH * 0.5; p.vx = 0; p.vy = 0; p.kbVx = 0; p.kbVy = 0; p.perfectBlockStreak = 0; for (const k of Object.keys(p.statuses)) p.statuses[k] = 0; }
    if (e) { e.hp = e.maxHp; e.x = state.worldW * 0.5 + 190; e.y = state.worldH * 0.5; e.vx = 0; e.vy = 0; e.kbVx = 0; e.kbVy = 0; for (const k of Object.keys(e.statuses)) e.statuses[k] = 0; }
    state.dummyTelemetry = { lastHit: 0, comboDmg: 0, dpsWindow: [], blockStreak: 0 };
    updateDummyTelemetryUI();
    syncHUD();
    showToast('🎯 Dummy Lab Reset!');
  });

  els.arenaWrapper.addEventListener('mousemove', (ev) => {
    const rect = els.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    state.mouse.screenX = (ev.clientX - rect.left) * (els.canvas.width / rect.width);
    state.mouse.screenY = (ev.clientY - rect.top) * (els.canvas.height / rect.height);
    state.mouse.active = true;
    state.mouse.lastMoveMs = performance.now();
  });
  els.arenaWrapper.addEventListener('mouseleave', () => { state.mouse.active = false; });

  els.arenaWrapper.addEventListener('mousedown', (ev) => {
    if (!state.running || state.paused || state.gameOver) return;
    if (ev.button === 0) performMove1(activePlayer(), activeEnemy(), true);
    if (ev.button === 2) performMove2(activePlayer(), activeEnemy(), true);
  });
  els.arenaWrapper.addEventListener('contextmenu', (ev) => ev.preventDefault());

  document.querySelectorAll('.touch-dir').forEach(btn => {
    const dir = btn.dataset.dir;
    const start = (ev) => { ev.preventDefault(); state.touchDirs[dir] = true; };
    const end = (ev) => { ev.preventDefault(); state.touchDirs[dir] = false; };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
    btn.addEventListener('pointercancel', end);
  });

  function recordDirInput(code) {
    const now = performance.now();
    let dir = null;
    if (code === 'KeyS' || code === 'ArrowDown') dir = 'down';
    else if (code === 'KeyD' || code === 'ArrowRight') dir = 'right';
    else if (code === 'KeyA' || code === 'ArrowLeft') dir = 'left';
    if (!dir) return;
    state.inputHistory.push({ dir, t: now });
    if (state.inputHistory.length > 12) state.inputHistory.shift();
  }

  function hasQcfMotion() {
    const now = performance.now();
    const recent = state.inputHistory.filter(e => now - e.t <= 440);
    const downIdx = recent.findIndex(e => e.dir === 'down');
    if (downIdx === -1) return false;
    const afterDown = recent.slice(downIdx + 1);
    return afterDown.some(e => e.dir === 'right' || e.dir === 'left');
  }

  function bufferPlayerAction(action, dx = 0, dy = 0) {
    const p = activePlayer();
    if (p) p.inputBuffer = { action, timer: 0.16, dx, dy };
  }

  window.addEventListener('keydown', (ev) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    // Escape closes modals first, or toggles Pause / returns to Main Menu
    if (ev.code === 'Escape') {
      const openModal = [els.guideModal, els.controlsModal, els.settingsModal, els.inspectorModal].find(m => m && !m.classList.contains('hidden'));
      if (openModal) { openModal.classList.add('hidden'); return; }
      if (state.running) {
        if (state.gameOver || state.paused) { goToRoster(); return; }
        togglePause();
      }
      return;
    }
    if (ev.code === 'Enter' && state.running && (state.gameOver || state.paused)) {
      ev.preventDefault();
      els.btnResumeOrRematch.click();
      return;
    }
    if (!ev.repeat) recordDirInput(ev.code);
    state.keys[ev.code] = true;
    if (!state.running) return;
    if (ev.code === 'KeyP') { togglePause(); return; }
    if (state.paused || state.gameOver) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F5', 'F6'].includes(ev.code)) ev.preventDefault();

    // Dummy Lab quick hotkeys
    if (state.mode === 'training' && !ev.repeat) {
      if (ev.code === 'KeyH') { state.dummyShowHitboxes = !state.dummyShowHitboxes; syncTrainingBar(); return; }
      if (ev.code === 'F5' && els.btnTrainSave) { els.btnTrainSave.click(); return; }
      if (ev.code === 'F6' && els.btnTrainLoad) { els.btnTrainLoad.click(); return; }
    }

    const isArrowsPreset = state.settings.controlPreset === 'arrows';
    const isPrimary = ev.code === 'KeyJ' || (isArrowsPreset && ev.code === 'KeyZ');
    const isSpecial = ev.code === 'KeyK' || (isArrowsPreset && ev.code === 'KeyX');
    const isGuardKey = ev.code === 'KeyF' || (isArrowsPreset && ev.code === 'KeyC');

    if (!ev.repeat && state.mode === 'training' && state.dummyShowTape) {
      if (ev.code === 'KeyW' || ev.code === 'ArrowUp') pushInputTape('↑');
      else if (ev.code === 'KeyS' || ev.code === 'ArrowDown') pushInputTape('↓');
      else if (ev.code === 'KeyA' || ev.code === 'ArrowLeft') pushInputTape('←');
      else if (ev.code === 'KeyD' || ev.code === 'ArrowRight') pushInputTape('→');
    }

    const p = activePlayer(), e = activeEnemy();
    if (isGuardKey && !ev.repeat && p && (p.stunTimer || 0) <= 0 && (p.guardCd || 0) <= 0 && p.guardBrokenCd <= 0 && p.guardHp > 12) {
      p.guarding = true;
      p.guardJustTimer = 0.18;
      pushInputTape('🛡️ F');
    }
    if (isPrimary) {
      if (state.beamClash) { state.beamClash.progress = Math.min(1, state.beamClash.progress + (state.trainerId === 'red' ? 0.092 : 0.075)); sound.tone(680, 0.04, 'square', 0.05); return; }
      if (!ev.repeat) {
        pushInputTape('⚔️ J');
        if (p) { p.chargingHeavy = true; p.heavyChargeTimer = 0; }
        if (state.hitstop > 0 || (p && p.cd1 > 0)) bufferPlayerAction('move1');
        else performMove1(p, e, true);
      }
    }
    if (isSpecial) {
      if (state.beamClash) { state.beamClash.progress = Math.min(1, state.beamClash.progress + (state.trainerId === 'red' ? 0.092 : 0.075)); sound.tone(740, 0.04, 'square', 0.05); return; }
      if (!ev.repeat) {
        const isQcf = hasQcfMotion();
        if (isQcf) {
          pushInputTape('↓→ + K ⚡');
          state.inputHistory = [];
          if (state.hitstop > 0 || (p && p.cd2 > 0 && p.cancelWindow <= 0)) bufferPlayerAction('qcf');
          else performQcfBeam(p, e, true);
        } else {
          pushInputTape('✨ K');
          if (p) { p.chargingSpecial = true; p.specialChargeTimer = 0; }
          if (state.hitstop > 0 || (p && p.cd2 > 0 && p.cancelWindow <= 0)) bufferPlayerAction('move2');
          else performMove2(p, e, true, false);
        }
      }
    }
    if ((ev.code === 'ShiftLeft' || ev.code === 'ShiftRight' || ev.code === 'KeyL') && !ev.repeat) {
      pushInputTape('💨 Dash');
      let dx = 0, dy = 0;
      if (state.keys['KeyW'] || state.keys['ArrowUp']) dy -= 1;
      if (state.keys['KeyS'] || state.keys['ArrowDown']) dy += 1;
      if (state.keys['KeyA'] || state.keys['ArrowLeft']) dx -= 1;
      if (state.keys['KeyD'] || state.keys['ArrowRight']) dx += 1;
      if (state.hitstop > 0) bufferPlayerAction('dash', dx, dy);
      else performDash(p, dx, dy);
    }
    if ((ev.code === 'Space' || ev.code === 'KeyU') && !ev.repeat) {
      pushInputTape('★ ULT');
      if (state.hitstop > 0) bufferPlayerAction('ult');
      else performUltimate(p, e, true);
    }
    if ((ev.code === 'KeyE' || (ev.code === 'KeyM' && state.mode === 'training')) && !ev.repeat) {
      if (state.mode === 'training') toggleTrainingMega(p, true);
      else performMegaEvolution(p, e, true);
    }
    if (ev.code === 'KeyQ' && !ev.repeat) {
      if (state.hitstop > 0) bufferPlayerAction('tag');
      else tagNextPlayer();
    }
    if (ev.code === 'KeyR' && !ev.repeat) performQuickAssist(true);
    if (/^Digit[1-6]$/.test(ev.code)) {
      const slotIdx = parseInt(ev.code.slice(5), 10) - 1;
      tagNextPlayer(slotIdx);
    }
  });

  window.addEventListener('keyup', (ev) => {
    state.keys[ev.code] = false;
    const p = activePlayer(), e = activeEnemy();
    if (!p) return;
    const isArrowsPreset = state.settings.controlPreset === 'arrows';
    if (ev.code === 'KeyF' || (isArrowsPreset && ev.code === 'KeyC')) {
      if (p.guarding) p.guardCd = 0.85; // Anti-spam Guard Cooldown!
      p.guarding = false;
    }
    if (ev.code === 'KeyJ' || (isArrowsPreset && ev.code === 'KeyZ')) {
      if (p.chargingHeavy && p.heavyChargeTimer >= 0.34 && state.running && !state.paused && !state.gameOver) {
        performMove1(p, e, true, true); // Release Charged Heavy!
      }
      p.chargingHeavy = false;
      p.heavyChargeTimer = 0;
    }
    if (ev.code === 'KeyK' || (isArrowsPreset && ev.code === 'KeyX')) {
      if (p.chargingSpecial && p.specialChargeTimer >= 0.32 && state.running && !state.paused && !state.gameOver) {
        performMove2(p, e, true, true); // Release Empowered Special!
      }
      p.chargingSpecial = false;
      p.specialChargeTimer = 0;
    }
  });
  window.addEventListener('resize', resizeCanvas);
}

window.onload = () => {
  loadQolStorage();
  wireControls();
  renderSetupUI();
  preloadAllPmdSprites();
  resizeCanvas();
};
