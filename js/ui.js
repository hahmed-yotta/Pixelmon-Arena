// ==================== STATUS EFFECTS ====================
function applyStatus(f, kind, dur) {
  if (!f || f.hp <= 0) return;
  if (kind === 'soaked') {
    f.statuses.burn = 0; // Water clears burn!
    f.statuses.soaked = Math.max(f.statuses.soaked, dur);
  } else if (kind === 'burn') {
    if (f.statuses.soaked > 0) {
      // Fire hits Soaked fighter -> Steam Cloud!
      f.statuses.soaked = 0;
      spawnCloud(f.x, f.y, 'steam', f === activeEnemy());
      recordReaction(f.x, f.y, '☁️ STEAM BURST!', '#e2e8f0');
      return;
    }
    f.statuses.burn = Math.max(f.statuses.burn, dur);
  } else if (kind === 'paralyze') {
    f.statuses.paralyze = Math.max(f.statuses.paralyze, dur);
  } else if (kind === 'poison') {
    f.statuses.poison = Math.max(f.statuses.poison, dur);
  } else if (kind === 'root') {
    f.statuses.root = Math.max(f.statuses.root, dur);
  } else if (kind === 'frost') {
    f.statuses.frost = Math.max(f.statuses.frost, dur);
  }
}

function renderStatusBadges(f) {
  if (!f) return '';
  const out = [];
  if ((f.stunTimer || 0) > 0) out.push(`<span class="text-[10px] px-1 rounded bg-yellow-400/35 text-yellow-100 font-bold border border-yellow-300/60">💫STUN ${f.stunTimer.toFixed(1)}s</span>`);
  if (f.isMega) out.push(`<span class="text-[10px] px-1 rounded bg-fuchsia-500/35 text-fuchsia-200 font-bold border border-fuchsia-400/50">🧬MEGA ${Math.ceil(f.megaTimer)}s</span>`);
  const fElev = (typeof getElevAt === 'function') ? getElevAt(f.x, f.y) : 0;
  if (fElev > 0) out.push('<span class="text-[10px] px-1 rounded bg-amber-500/20 text-amber-200 font-bold">⛰️HIGH</span>');
  else if (fElev < 0) out.push('<span class="text-[10px] px-1 rounded bg-slate-700/70 text-slate-300 font-bold">🕳️LOW</span>');
  if (f.boss) {
    const bs = f.boss.state;
    out.push(`<span class="text-[10px] px-1 rounded bg-rose-500/30 text-rose-200 font-bold border border-rose-400/50">👑 P${f.boss.phase}</span>`);
    if (bs === 'VULNERABLE') out.push('<span class="text-[10px] px-1 rounded bg-yellow-400/40 text-yellow-100 font-black border border-yellow-300 animate-pulse">⚡ OPEN!</span>');
    else if (bs === 'STAGGERED') out.push('<span class="text-[10px] px-1 rounded bg-amber-500/40 text-amber-100 font-black border border-amber-300">💥 STAGGERED</span>');
    else if (f.boss.superArmor) out.push('<span class="text-[10px] px-1 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-400/40">🛡️ ARMOR</span>');
  }
  if (f.slowStart) out.push(`<span class="text-[10px] px-1 rounded bg-slate-700/80 text-amber-300 font-bold border border-amber-400/50">⏳SLOW START ${f.perfectBlockStreak || 0}/5</span>`);
  else if (f.slowStartAwakened) out.push('<span class="text-[10px] px-1 rounded bg-amber-500/35 text-amber-200 font-bold border border-amber-400/70">⚡AWAKENED</span>');
  if (f.phasedInTerrain) out.push(`<span class="text-[10px] px-1 rounded bg-purple-500/35 text-purple-200 font-bold border border-purple-400/50">👻HIDE ${f.phaseHideTimer.toFixed(1)}s</span>`);
  if (f.blastSeedBuff) out.push('<span class="text-[10px] px-1 rounded bg-orange-500/35 text-orange-200 font-bold">🔥BLAST</span>');
  if ((f.powerBuffTimer || 0) > 0) out.push(`<span class="text-[10px] px-1 rounded bg-rose-500/35 text-rose-200 font-bold border border-rose-400/50">⚔️ATK+30% ${Math.ceil(f.powerBuffTimer)}s</span>`);
  if (f.statuses.burn > 0) out.push('<span class="text-[10px] px-1 rounded bg-orange-500/25 text-orange-300 font-bold">🔥BRN</span>');
  if (f.statuses.soaked > 0) out.push('<span class="text-[10px] px-1 rounded bg-sky-500/25 text-sky-300 font-bold">💧WET</span>');
  if (f.statuses.paralyze > 0) out.push('<span class="text-[10px] px-1 rounded bg-yellow-500/25 text-yellow-300 font-bold">⚡PAR</span>');
  if (f.statuses.poison > 0) out.push('<span class="text-[10px] px-1 rounded bg-purple-500/25 text-purple-300 font-bold">☠️PSN</span>');
  if (f.statuses.root > 0) out.push('<span class="text-[10px] px-1 rounded bg-emerald-500/25 text-emerald-300 font-bold">🌿ROOT</span>');
  if (f.statuses.frost > 0) out.push('<span class="text-[10px] px-1 rounded bg-cyan-500/25 text-cyan-200 font-bold">❄️FRST</span>');
  if (f.stealthed) out.push('<span class="text-[10px] px-1 rounded bg-teal-500/25 text-teal-200 font-bold">👁️HIDE</span>');
  if (f.speedBoostStacks > 0) out.push(`<span class="text-[10px] px-1 rounded bg-orange-500/25 text-amber-300 font-bold">🔥SPD×${f.speedBoostStacks}</span>`);
  if (f.staticStacks > 0) out.push(`<span class="text-[10px] px-1 rounded bg-yellow-500/25 text-yellow-200 font-bold">⚡${f.staticStacks}/3</span>`);
  if (f.unburdenTimer > 0) out.push('<span class="text-[10px] px-1 rounded bg-emerald-500/25 text-lime-300 font-bold">🍃SURGE</span>');
  if (f.id === 'lucario' && f.hp < f.maxHp * 0.85) {
    const auraPct = Math.round((1 - f.hp / f.maxHp) * 60);
    out.push(`<span class="text-[10px] px-1 rounded bg-sky-500/25 text-sky-200 font-bold">💠+${auraPct}%</span>`);
  }
  if (f.id === 'charizard' && f.hp < f.maxHp * 0.4) out.push('<span class="text-[10px] px-1 rounded bg-red-500/25 text-orange-300 font-bold">🔥BLAZE</span>');
  if (f.maxDashCharges > 1) out.push(`<span class="text-[10px] px-1 rounded bg-indigo-500/25 text-indigo-200 font-bold">💨${f.dashCharges}/${f.maxDashCharges}</span>`);
  return out.join('');
}

// ==================== SETUP / ROSTER UI ====================
function teamLimit() {
  if (state.mode === '6v6') return 6;
  if (state.mode === '3v3' || state.mode === 'gauntlet') return 3;
  return 1;
}

function resolveRivalTrainerId(enemyIds) {
  if (state.rivalTrainerId && state.rivalTrainerId !== 'auto') return state.rivalTrainerId;
  if (typeof TRAINERS !== 'undefined') {
    const aceMatch = TRAINERS.find(t => t.id !== state.trainerId && t.aces.some(a => enemyIds.includes(a)));
    if (aceMatch) return aceMatch.id;
    const anyOther = TRAINERS.find(t => t.id !== state.trainerId);
    if (anyOther) return anyOther.id;
  }
  return 'blue';
}

function triggerRivalCallout(eventKey) {
  if (!els.rivalCalloutBox || (state.calloutCd || 0) > 0) return;
  const tid = state.activeRivalTrainerId || 'blue';
  const tr = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === tid) || TRAINERS[0]) : null;
  const pers = (typeof RIVAL_PERSONALITIES !== 'undefined' && RIVAL_PERSONALITIES[tid]) || null;
  const line = pers && pers.barks && pers.barks[eventKey];
  if (!tr || !line) return;
  state.calloutCd = eventKey === 'start' ? 2.5 : 4.2;
  els.rivalCalloutImg.src = tr.sprite;
  els.rivalCalloutName.textContent = `${tr.name.toUpperCase()} • ${tr.title.toUpperCase()}`;
  els.rivalCalloutText.textContent = `"${line}"`;
  els.rivalCalloutBox.style.borderColor = '';
  els.rivalCalloutBox.classList.remove('hidden', 'callout-signature', 'callout-pop');
  void els.rivalCalloutBox.offsetWidth;
  els.rivalCalloutBox.classList.add('callout-pop');
  clearTimeout(triggerRivalCallout._t);
  triggerRivalCallout._t = setTimeout(() => els.rivalCalloutBox.classList.add('hidden'), 2600);
}

function triggerBossCommandCallout(boss, moveName, accentColor, isSignature = false, durationMs = 1500, customText = null) {
  if (!els.rivalCalloutBox || !boss) return;
  const tid = state.activeRivalTrainerId || 'blue';
  const tr = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === tid) || TRAINERS[0]) : null;
  if (!tr) return;
  els.rivalCalloutImg.src = tr.sprite;
  els.rivalCalloutName.textContent = isSignature
    ? `★ ${tr.name.toUpperCase()} • SIGNATURE COMMAND`
    : `${tr.name.toUpperCase()} • COMMAND`;
  els.rivalCalloutText.textContent = '';
  if (customText) {
    els.rivalCalloutText.textContent = customText;
  } else {
    const prefix = document.createTextNode(`"${boss.name}, use `);
    const strong = document.createElement('span');
    strong.textContent = `${moveName}!`;
    strong.style.color = isSignature ? '#fde047' : (accentColor || '#fb7185');
    strong.style.fontWeight = '900';
    const suffix = document.createTextNode('"');
    els.rivalCalloutText.appendChild(prefix);
    els.rivalCalloutText.appendChild(strong);
    els.rivalCalloutText.appendChild(suffix);
  }
  els.rivalCalloutBox.style.borderColor = isSignature ? '#facc15' : (accentColor || '#fb7185');
  els.rivalCalloutBox.classList.remove('hidden', 'callout-pop', 'callout-signature');
  void els.rivalCalloutBox.offsetWidth;
  els.rivalCalloutBox.classList.add('callout-pop');
  if (isSignature) els.rivalCalloutBox.classList.add('callout-signature');
  // Animate the sideline rival trainer hopping with command emote
  if (state.sidelineTrainers) {
    const rSt = state.sidelineTrainers.find(s => !s.isPlayer);
    if (rSt) { rSt.cheerTimer = Math.max(rSt.cheerTimer || 0, 0.95); rSt.emote = isSignature ? '★' : '!'; }
  }
  clearTimeout(triggerRivalCallout._t);
  triggerRivalCallout._t = setTimeout(() => {
    els.rivalCalloutBox.classList.add('hidden');
    els.rivalCalloutBox.classList.remove('callout-signature');
    els.rivalCalloutBox.style.borderColor = '';
  }, durationMs);
}

function triggerPlayerTrainerCallout(line, accentColor = '#38bdf8', durationMs = 1550) {
  if (!els.playerCalloutBox || !line) return;
  const tid = state.trainerId || 'ash';
  const tr = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === tid) || TRAINERS[0]) : null;
  if (!tr) return;
  els.playerCalloutImg.src = tr.sprite;
  els.playerCalloutName.textContent = `${tr.name.toUpperCase()} • TACTIC`;
  els.playerCalloutText.textContent = `"${line}"`;
  els.playerCalloutBox.style.borderColor = accentColor;
  els.playerCalloutBox.classList.remove('hidden', 'callout-pop');
  void els.playerCalloutBox.offsetWidth;
  els.playerCalloutBox.classList.add('callout-pop');
  if (state.sidelineTrainers) {
    const pSt = state.sidelineTrainers.find(s => s.isPlayer);
    if (pSt) { pSt.cheerTimer = Math.max(pSt.cheerTimer || 0, 0.9); pSt.emote = '⚡'; }
  }
  clearTimeout(triggerPlayerTrainerCallout._t);
  triggerPlayerTrainerCallout._t = setTimeout(() => {
    els.playerCalloutBox.classList.add('hidden');
  }, durationMs);
}

function loadQolStorage() {
  try {
    const rawSet = localStorage.getItem('poke_arena_settings_v1');
    if (rawSet) Object.assign(state.settings, JSON.parse(rawSet));
    const rawCar = localStorage.getItem('poke_arena_career_v1');
    if (rawCar) Object.assign(state.career, JSON.parse(rawCar));
  } catch (_) {}
  applySettingsToUI();
  updateCareerBadge();
}

function saveQolSettings() {
  try { localStorage.setItem('poke_arena_settings_v1', JSON.stringify(state.settings)); } catch (_) {}
}

function saveQolCareer() {
  try { localStorage.setItem('poke_arena_career_v1', JSON.stringify(state.career)); } catch (_) {}
  updateCareerBadge();
}

function updateCareerBadge() {
  if (!els.careerStatsBadge) return;
  const c = state.career;
  els.careerStatsBadge.textContent = `🏆 Wins: ${c.wins} • Streak: ${c.streak}${c.gauntletClears ? ` • 👑 Gauntlets: ${c.gauntletClears}` : ''}`;
}

function applySettingsToUI() {
  const s = state.settings;
  sound.volume = (s.volume ?? 100) / 100;
  if (els.setVolume) els.setVolume.value = s.volume ?? 100;
  if (els.setVolumeVal) els.setVolumeVal.textContent = `${s.volume ?? 100}%`;
  if (els.setShake) els.setShake.value = s.shake || 'full';
  if (els.setReticle) els.setReticle.value = s.reticle || 'auto';
  if (els.setDmgNums) els.setDmgNums.checked = s.dmgNums !== false;
  if (els.setMicroHud) els.setMicroHud.checked = s.microHud !== false;
  if (els.setTeamRims) els.setTeamRims.checked = s.teamRims !== false;
  if (els.setAutoPause) els.setAutoPause.checked = s.autoPause !== false;
  if (els.setShowFps) els.setShowFps.checked = !!s.showFps;
  if (els.fpsCounter) els.fpsCounter.classList.toggle('hidden', !s.showFps || !state.running);
  if (els.presetWasd && els.presetArrows) {
    const isArrows = s.controlPreset === 'arrows';
    els.presetWasd.className = `px-2.5 py-1 rounded-md font-bold ${!isArrows ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`;
    els.presetArrows.className = `px-2.5 py-1 rounded-md font-bold ${isArrows ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`;
  }
}

function openFighterInspector(id) {
  const f = ROSTER.find(r => r.id === id);
  if (!f || !els.inspectorModal) return;
  const tc = TYPE_COLORS[f.type] || { bg: '#64748b', text: '#f8fafc' };
  const evoLine = (typeof EVOLUTION_LINES !== 'undefined') ? EVOLUTION_LINES[f.id] : null;
  els.inspImg.src = getPmdPortraitUrl(f.dex, 'normal', false, false, !!(state.shinyMode || state.shinyRosterIds.includes(f.id)));
  els.inspName.textContent = f.name;
  els.inspSub.textContent = `${f.type} • ${f.role} • #${String(f.dex).padStart(3, '0')}`;
  const scaledHp = Math.round(f.hp * 1.45);
  const megaHtml = f.mega ? `<div class="p-2 rounded-xl bg-fuchsia-950/40 border border-fuchsia-500/40"><div class="font-bold text-fuchsia-300">🧬 ${f.mega.name}</div><div class="text-slate-300 mt-0.5">${f.mega.desc || 'Auto-activates at 100% Mega Charge for boosted power & speed!'}</div></div>` : '';
  const evoHtml = evoLine ? `<div class="p-2 rounded-xl bg-emerald-950/30 border border-emerald-500/30"><div class="font-bold text-emerald-300 mb-1">✨ Evolution Line</div><div class="flex items-center gap-2">${evoLine.map(st => `<span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700"><img src="${getPmdPortraitUrl(st.dex, 'normal')}" class="w-4 h-4 pixelated" />${st.name}</span>`).join('<span class="text-slate-500">→</span>')}</div></div>` : '';
  els.inspBody.innerHTML = `
    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="p-2 rounded-xl bg-slate-950/80 border border-slate-800"><div class="text-[10px] text-slate-400">BATTLE HP</div><div class="font-extrabold text-emerald-300">${scaledHp}</div></div>
      <div class="p-2 rounded-xl bg-slate-950/80 border border-slate-800"><div class="text-[10px] text-slate-400">SPEED</div><div class="font-extrabold text-sky-300">${f.speed}</div></div>
      <div class="p-2 rounded-xl bg-slate-950/80 border border-slate-800"><div class="text-[10px] text-slate-400">DASHES</div><div class="font-extrabold text-indigo-300">${f.dashCharges || 1}</div></div>
    </div>
    <div class="p-2 rounded-xl bg-sky-950/35 border border-sky-500/30"><div class="font-bold text-sky-300">◆ Passive: ${f.passiveName}</div><div class="text-slate-300 mt-0.5">${f.passiveDesc || f.role}</div></div>
    <div class="space-y-1.5">
      <div class="p-2 rounded-xl bg-slate-950/75 border border-slate-800"><strong class="text-indigo-300">[J] ${f.move1.name}</strong> <span class="text-slate-400">(${f.move1.dmg} dmg • ${f.move1.cd}s CD)</span></div>
      <div class="p-2 rounded-xl bg-slate-950/75 border border-slate-800"><strong class="text-purple-300">[K] ${f.move2.name}</strong> <span class="text-slate-400">(${f.move2.dmg} dmg • ${f.move2.cd}s CD)</span></div>
      <div class="p-2 rounded-xl bg-slate-950/75 border border-slate-800"><strong class="text-amber-300">[Space] ★ ${f.ult.name}</strong> <span class="text-slate-400">(${f.ult.dmg} dmg • ${f.ult.archetype || 'signature'})</span></div>
    </div>
    ${megaHtml}
    ${evoHtml}
  `;
  els.inspectorModal.classList.remove('hidden');
}

function renderSetupUI() {
  state.mode = '1v1'; // Boss Battle focus
  const unlockedPool = ROSTER.filter(r => isFighterUnlocked(r.id));
  const limit = 1;
  state.playerTeamIds = state.playerTeamIds.filter(id => isFighterUnlocked(id)).slice(0, limit);
  if (!state.playerTeamIds.length) state.playerTeamIds = [unlockedPool[0].id];
  state.enemyTeamIds = state.enemyTeamIds.filter(id => isFighterUnlocked(id)).slice(0, limit);
  while (state.enemyTeamIds.length < limit) {
    const pick = unlockedPool.find(r => !state.enemyTeamIds.includes(r.id) && !state.playerTeamIds.includes(r.id)) || unlockedPool[0];
    state.enemyTeamIds.push(pick.id);
  }

  els.playerTeamCount.textContent = `${state.playerTeamIds.length}/${limit}`;
  els.enemyTeamCount.textContent = `${state.enemyTeamIds.length}/${limit}`;

  els.playerTeamChips.innerHTML = state.playerTeamIds.map(id => {
    const f = ROSTER.find(r => r.id === id);
    return `<button type="button" data-remove-team="${id}" title="${state.playerTeamIds.length > 1 ? 'Click to remove ' + f.name : f.name}" class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/40 text-xs font-bold text-indigo-100 transition">
      <img src="${getPmdPortraitUrl(f.dex, 'normal')}" data-step="0" onerror="window.handleSpriteErr(this, ${f.dex}, '${f.id}')" alt="${f.name}" class="w-5 h-5 rounded pixelated" />${f.name}${state.playerTeamIds.length > 1 ? '<span class="text-[10px] text-indigo-300/80 ml-0.5">✕</span>' : ''}
    </button>`;
  }).join('');
  els.playerTeamChips.querySelectorAll('[data-remove-team]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.playerTeamIds.length <= 1) return;
      state.playerTeamIds = state.playerTeamIds.filter(x => x !== btn.dataset.removeTeam);
      sound.tone(380, 0.05, 'triangle', 0.05);
      renderSetupUI();
    });
  });

  els.enemyTeamChips.innerHTML = state.enemyTeamIds.map(id => {
    const f = ROSTER.find(r => r.id === id);
    return `<span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-xs font-bold text-rose-100">
      <img src="${getPmdPortraitUrl(f.dex, 'normal')}" data-step="0" onerror="window.handleSpriteErr(this, ${f.dex}, '${f.id}')" alt="${f.name}" class="w-5 h-5 rounded pixelated" />${f.name}
    </span>`;
  }).join('');

  // Render Type Filter Pills
  if (els.rosterTypeFilters) {
    const types = ['ALL', ...Array.from(new Set(ROSTER.map(r => r.type)))];
    els.rosterTypeFilters.innerHTML = types.map(t => {
      const act = state.rosterTypeFilter === t;
      const tc = TYPE_COLORS[t];
      const style = act && tc ? `background:${tc.bg};color:#020617;border-color:${tc.bg}` : '';
      return `<button type="button" data-filter-type="${t}" style="${style}" class="px-2 py-0.5 rounded-md text-[10px] font-extrabold border transition ${act ? (tc ? '' : 'bg-amber-400 text-slate-950 border-amber-300') : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-600'}">${t}</button>`;
    }).join('');
    els.rosterTypeFilters.querySelectorAll('[data-filter-type]').forEach(b => {
      b.addEventListener('click', () => {
        state.rosterTypeFilter = b.dataset.filterType;
        renderSetupUI();
      });
    });
  }

  // Highlight active Saved Squad Slot
  document.querySelectorAll('.squad-load-btn').forEach(b => {
    const slot = parseInt(b.dataset.slot, 10);
    const saved = localStorage.getItem(`poke_arena_squad_${slot}`);
    const isAct = slot === state.activeSquadSlot;
    b.className = `squad-load-btn px-2 py-1 rounded-lg text-[11px] font-bold border transition ${isAct ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'}`;
    b.textContent = saved ? `Slot ${slot} ★` : `Slot ${slot}`;
  });

  // Render Trainer Selector (Phase 8)
  if (els.trainerGrid && typeof TRAINERS !== 'undefined') {
    const curT = TRAINERS.find(t => t.id === state.trainerId) || TRAINERS[0];
    if (els.trainerSummaryBadge) {
      els.trainerSummaryBadge.textContent = `${curT.name}: ${curT.teamBuff} • Ace: ${curT.aceDesc}`;
    }
    els.trainerGrid.innerHTML = TRAINERS.map(t => {
      const sel = t.id === state.trainerId;
      const hasAce = state.playerTeamIds.some(pid => t.aces.includes(pid));
      return `
        <button data-trainer="${t.id}" class="roster-card text-center rounded-xl p-2 border-2 ${sel ? 'border-amber-400 bg-indigo-950/70 shadow-md shadow-amber-500/15' : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'}">
          <div class="h-12 flex items-center justify-center">
            <img src="${t.sprite}" alt="${t.name}" class="max-h-12 w-auto pixelated" />
          </div>
          <div class="font-extrabold text-xs text-white mt-1 truncate">${t.name}</div>
          <div class="text-[9px] font-bold ${hasAce ? 'text-fuchsia-300' : 'text-slate-400'} truncate">${hasAce ? '★ ACE ACTIVE!' : t.title}</div>
        </button>
      `;
    }).join('');
    els.trainerGrid.querySelectorAll('[data-trainer]').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.init();
        state.trainerId = btn.dataset.trainer;
        sound.tone(580, 0.06, 'triangle', 0.05);
        renderSetupUI();
      });
    });
  }

  const q = (state.rosterSearch || '').trim().toLowerCase();
  const filteredRoster = ROSTER.filter(f => {
    if (state.rosterTypeFilter !== 'ALL' && f.type !== state.rosterTypeFilter) return false;
    if (!q) return true;
    return f.name.toLowerCase().includes(q)
      || f.type.toLowerCase().includes(q)
      || f.role.toLowerCase().includes(q)
      || f.move1.name.toLowerCase().includes(q)
      || f.move2.name.toLowerCase().includes(q)
      || f.ult.name.toLowerCase().includes(q);
  }).sort((a, b) => (isFighterUnlocked(b.id) ? 1 : 0) - (isFighterUnlocked(a.id) ? 1 : 0));

  els.rosterGrid.innerHTML = filteredRoster.length ? filteredRoster.map(f => {
    const unlocked = isFighterUnlocked(f.id);
    const selected = unlocked && state.playerTeamIds.includes(f.id);
    const isBoss = unlocked && state.enemyTeamIds.includes(f.id);
    const isShiny = state.shinyMode || state.shinyRosterIds.includes(f.id);
    const tc = TYPE_COLORS[f.type];
    const evoLine = unlocked && (typeof EVOLUTION_LINES !== 'undefined') ? EVOLUTION_LINES[f.id] : null;
    const stageIdx = evoLine ? (state.evolutionMode ? 0 : (state.selectedStages[f.id] !== undefined ? state.selectedStages[f.id] : evoLine.length - 1)) : 0;
    const activeStage = evoLine ? evoLine[stageIdx] : { dex: f.dex, name: f.name };
    const stagePips = evoLine ? `<div class="flex items-center justify-center gap-1 mt-1">${evoLine.map((st, idx) =>
      `<span data-evo-fighter="${f.id}" data-evo-idx="${idx}" title="Play as ${st.name}" class="inline-flex items-center justify-center w-6 h-6 rounded-md border ${idx === stageIdx ? 'border-emerald-400 bg-emerald-500/25' : 'border-slate-700 bg-slate-950/70 hover:border-slate-500'} cursor-pointer"><img src="${getPmdPortraitUrl(st.dex, 'normal')}" class="w-5 h-5 pixelated" alt="${st.name}" /></span>`
    ).join('')}</div>` : '';
    const cardCls = !unlocked
      ? 'border-slate-800/70 bg-slate-950/60 opacity-40 grayscale cursor-not-allowed'
      : (selected ? 'border-amber-400 bg-indigo-950/60 shadow-lg shadow-amber-500/15' : 'border-slate-800 bg-slate-900/80 hover:border-slate-600');
    return `
      <button ${unlocked ? `data-fighter="${f.id}"` : 'disabled'} class="roster-card relative text-left rounded-2xl p-3 border-2 ${cardCls}">
        ${!unlocked ? '<div class="absolute inset-x-2 top-2 z-10 flex justify-end"><span class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900/95 text-slate-300 border border-slate-700">🔒 TUNING</span></div>' : ''}
        <div class="flex items-start justify-between gap-1">
          <div class="min-w-0">
            <div class="font-extrabold text-sm text-white truncate">${isShiny && unlocked ? '✨' : ''}${activeStage.name}</div>
            <div class="text-[11px] text-slate-400 truncate">${unlocked ? f.role : 'Locked — Combat Tuning'}</div>
          </div>
          <div class="flex items-center gap-1 shrink-0 ${!unlocked ? 'invisible' : ''}">
            <span data-inspect-fighter="${f.id}" title="Inspect ${f.name} stats & moves" class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-slate-800 hover:bg-sky-600 text-[10px] text-sky-300 hover:text-white border border-slate-700 cursor-pointer">ℹ️</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded" style="background:${tc.bg}25;color:${tc.text}">${f.type}</span>
          </div>
        </div>
        <div class="h-24 flex flex-col items-center justify-center my-1">
          <img src="${getPmdPortraitUrl(activeStage.dex, 'normal', false, false, isShiny && unlocked)}" data-step="0" onerror="window.handleSpriteErr(this, ${activeStage.dex}, '${f.id}')" alt="${activeStage.name}" class="w-14 h-14 rounded-xl border ${isShiny && unlocked ? 'border-amber-400/80 shadow-amber-400/30' : 'border-slate-700/80'} bg-slate-950/80 pixelated shadow-md" />
          ${stagePips}
        </div>
        <div class="text-[10px] text-slate-300 space-y-0.5 border-t border-slate-800 pt-1.5">
          <div class="flex justify-between"><span>HP ${f.hp}</span><span>SPD ${f.speed}</span></div>
          <div class="text-sky-300 font-semibold truncate">◆ ${f.passiveName}</div>
          <div class="text-slate-400 truncate">${f.move1.name} • ${f.move2.name}</div>
          <div class="flex items-center justify-between gap-1">
            <span class="text-amber-300 font-semibold truncate">★ ${f.ult.name}</span>
            ${unlocked ? `<span data-set-boss="${f.id}" title="Set ${f.name} as Boss Opponent" class="px-1.5 py-0.5 rounded text-[9px] font-black cursor-pointer border ${isBoss ? 'bg-rose-500/30 text-rose-200 border-rose-400' : 'bg-slate-800 hover:bg-rose-600/40 text-slate-300 border-slate-700'}">${isBoss ? '👑 BOSS' : 'VS'}</span>` : ''}
          </div>
        </div>
      </button>
    `;
  }).join('') : `<div class="col-span-full text-center py-8 text-xs text-slate-400">No Pokémon match your filter.</div>`;

  els.rosterGrid.querySelectorAll('[data-set-boss]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      sound.init();
      state.enemyTeamIds = [btn.dataset.setBoss];
      sound.tone(420, 0.06, 'triangle', 0.06);
      renderSetupUI();
    });
  });

  els.rosterGrid.querySelectorAll('[data-inspect-fighter]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openFighterInspector(btn.dataset.inspectFighter);
    });
  });

  els.rosterGrid.querySelectorAll('[data-evo-fighter]').forEach(pip => {
    pip.addEventListener('click', (ev) => {
      ev.stopPropagation();
      sound.init();
      state.selectedStages[pip.dataset.evoFighter] = parseInt(pip.dataset.evoIdx, 10);
      sound.tone(720, 0.06, 'triangle', 0.06);
      renderSetupUI();
    });
  });

  els.rosterGrid.querySelectorAll('[data-fighter]').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      sound.init();
      const id = btn.dataset.fighter;
      if (ev.shiftKey) {
        if (state.shinyRosterIds.includes(id)) state.shinyRosterIds = state.shinyRosterIds.filter(x => x !== id);
        else state.shinyRosterIds.push(id);
        sound.tone(980, 0.08, 'triangle', 0.07);
        renderSetupUI();
        return;
      }
      const lim = teamLimit();
      if (lim === 1) {
        state.playerTeamIds = [id];
      } else {
        if (state.playerTeamIds.includes(id)) {
          if (state.playerTeamIds.length > 1) state.playerTeamIds = state.playerTeamIds.filter(x => x !== id);
        } else if (state.playerTeamIds.length < lim) {
          state.playerTeamIds.push(id);
        } else {
          state.playerTeamIds.shift();
          state.playerTeamIds.push(id);
        }
      }
      sound.tone(520, 0.06, 'square', 0.05);
      renderSetupUI();
    });
  });

  document.querySelectorAll('.arena-select-btn').forEach(btn => {
    const active = btn.dataset.arena === state.arenaKey;
    btn.classList.toggle('border-emerald-500', active && state.arenaKey === 'verdant_plains');
    btn.classList.toggle('border-orange-500', active && state.arenaKey === 'obsidian_gorge');
    btn.classList.toggle('border-cyan-400', active && state.arenaKey === 'glacial_cavern');
    btn.classList.toggle('border-amber-400', active && state.arenaKey === 'sunscorched_dunes');
    btn.classList.toggle('border-purple-400', active && state.arenaKey === 'haunted_manor');
    btn.classList.toggle('border-yellow-400', active && state.arenaKey === 'volt_spire');
    btn.classList.toggle('border-slate-800', !active);
  });
  if (els.btnShinyToggle) {
    els.btnShinyToggle.textContent = state.shinyMode ? '✨ Shiny: ON' : '✨ Shiny: OFF';
    els.btnShinyToggle.classList.toggle('border-amber-400', state.shinyMode);
    els.btnShinyToggle.classList.toggle('bg-amber-500/20', state.shinyMode);
  }
  if (els.btnEvoMode) {
    els.btnEvoMode.textContent = state.evolutionMode ? '🧬 Evo: ON' : '🧬 Evo: OFF';
    els.btnEvoMode.classList.toggle('border-emerald-400', state.evolutionMode);
    els.btnEvoMode.classList.toggle('bg-emerald-500/20', state.evolutionMode);
  }
}

// ==================== BATTLE INITIALIZATION ====================
function createFighterInstance(id, x, y, facing) {
  const base = ROSTER.find(r => r.id === id);
  const scaledHp = Math.round(base.hp * 1.45);
  return {
    ...base,
    hp: scaledHp,
    maxHp: scaledHp,
    x, y,
    facing,
    hitStun: 0,
    guardCd: 0,
    ultLockCd: 0,
    recentHitTimer: 0,
    ultRush: null,
    ultFlurry: null,
    slowStart: id === 'regigigas',
    slowStartAwakened: false,
    perfectBlockStreak: 0,
    faceAngle: facing > 0 ? 0 : Math.PI,
    moving: false,
    stealthed: false,
    stealthBreakTimer: 0,
    animState: 'Idle',
    animTime: 0,
    animLock: 0,
    maxHp: scaledHp,
    hp: scaledHp,
    baseName: base.name,
    baseType: base.type,
    ultCharge: 0,
    megaCharge: 0,
    isMega: false,
    isDynamax: false,
    canDynamax: false,
    isShiny: false,
    matchDamage: 0,
    matchKOs: 0,
    megaTimer: 0,
    megaDuration: 14,
    cd1: 0, cd2: 0, cdDash: 0, cdUlt: 0,
    ultDecayGrace: 0,
    sprintTimer: 0,
    isSprinting: false,
    boss: null,
    dashCharges: base.dashCharges || 1,
    maxDashCharges: base.dashCharges || 1,
    dashTimer: 0, dashVx: 0, dashVy: 0,
    dashFlying: false, dashArmored: false, dashRam: false, dashHitDone: false,
    kbVx: 0, kbVy: 0,
    vx: 0, vy: 0,
    lungeVx: 0, lungeVy: 0, activeSwing: null,
    comboStep: 0, comboWindow: 0, bufferedMove1: 0,
    inputBuffer: null, cancelWindow: 0,
    guarding: false, guardHp: 100, guardJustTimer: 0, guardBrokenCd: 0,
    chargingHeavy: false, heavyChargeTimer: 0,
    beamCast: null, blastSeedBuff: false,
    phasedInTerrain: false, phaseHideTimer: 0, phaseHideCd: 0,
    parryWindow: 0, postDashBuff: 0, unburdenTimer: 0,
    speedBoostStacks: 0, speedBoostTimer: 0,
    staticStacks: 0,
    iframe: 0, hitFlash: 0, lungeTimer: 0,
    telegraphTimer: 0, telegraphKind: null,
    statuses: { burn: 0, soaked: 0, paralyze: 0, poison: 0, root: 0, frost: 0 },
    proteanCount: 0,
    statusTick: 0.7,
    paraStun: 0,
    powerBuffTimer: 0,
    aiAimAngle: null,
    aiState: 'PRESSURE',
    aiComboLeft: 0,
    aiGuardTimer: 0,
    aiDefendCd: 0,
    lowHpBarked: false,
    aiThink: 0.4,
    aiStrafeDir: 1
  };
}

function createWobbuffetDummyInstance(x, y) {
  const base = {
    id: 'wobbuffet',
    name: 'Wobbuffet (Dummy)',
    dex: 202,
    type: 'PSYCHIC',
    role: 'Punching Bag',
    hp: 9999,
    speed: 95,
    passiveName: 'Shadow Tag Dummy',
    passiveDesc: '9999 HP Punching Bag with auto-refill & Counter-Test mode!',
    move1: { name: 'Counter', type: 'FIGHTING', dmg: 14, cd: 1.2, range: 95 },
    move2: { name: 'Mirror Coat', type: 'PSYCHIC', dmg: 16, cd: 1.6, range: 260, projSpeed: 380, projRadius: 12 },
    ult:   { name: 'Destiny Bond', type: 'GHOST', dmg: 22, range: 200 }
  };
  return {
    ...base,
    hp: 9999, maxHp: 9999,
    x, y, facing: -1,
    hitStun: 0, guardCd: 0, ultLockCd: 0, recentHitTimer: 0,
    ultRush: null, ultFlurry: null,
    slowStart: false, slowStartAwakened: false, perfectBlockStreak: 0,
    faceAngle: Math.PI, moving: false, stealthed: false, stealthBreakTimer: 0,
    animState: 'Idle', animTime: 0, animLock: 0,
    baseName: 'Wobbuffet', baseType: 'PSYCHIC',
    ultCharge: 0, megaCharge: 0, isMega: false, isDynamax: false, canDynamax: false, isShiny: false,
    matchDamage: 0, matchKOs: 0, megaTimer: 0, megaDuration: 14,
    cd1: 0, cd2: 0, cdDash: 0, dashCharges: 1, maxDashCharges: 1,
    dashTimer: 0, dashVx: 0, dashVy: 0, dashFlying: false, dashArmored: false, dashRam: false, dashHitDone: false,
    kbVx: 0, kbVy: 0, vx: 0, vy: 0, lungeVx: 0, lungeVy: 0, activeSwing: null,
    comboStep: 0, comboWindow: 0, bufferedMove1: 0, inputBuffer: null, cancelWindow: 0,
    guarding: false, guardHp: 100, guardJustTimer: 0, guardBrokenCd: 0,
    chargingHeavy: false, heavyChargeTimer: 0, beamCast: null, blastSeedBuff: false,
    phasedInTerrain: false, phaseHideTimer: 0, phaseHideCd: 0,
    parryWindow: 0, postDashBuff: 0, unburdenTimer: 0, speedBoostStacks: 0, speedBoostTimer: 0,
    staticStacks: 0, iframe: 0, hitFlash: 0, lungeTimer: 0, telegraphTimer: 0, telegraphKind: null,
    statuses: { burn: 0, soaked: 0, paralyze: 0, poison: 0, root: 0, frost: 0 },
    proteanCount: 0, statusTick: 0.7, paraStun: 0, powerBuffTimer: 0,
    aiAimAngle: null, aiState: 'PRESSURE', aiComboLeft: 0, aiGuardTimer: 0, aiDefendCd: 0,
    lowHpBarked: false, aiThink: 0.4, aiStrafeDir: 1, isWobbuffetDummy: true
  };
}

function activePlayer() { return state.playerSquad[state.playerIdx]; }
function activeEnemy()  { return state.enemySquad[state.enemyIdx]; }

function setFighterAnim(f, animName, lockDur = 0, forceRestart = false) {
  if (f.animState !== animName || forceRestart) {
    f.animState = animName;
    f.animTime = 0;
  }
  if (lockDur > 0) f.animLock = Math.max(f.animLock, lockDur);
}

function initAmbientDots() {
  state.ambientDots = [];
  for (let i = 0; i < 24; i++) {
    state.ambientDots.push({
      x: Math.random() * state.worldW,
      y: Math.random() * state.worldH,
      r: 2 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 18,
      vy: -8 - Math.random() * 16,
      alpha: 0.18 + Math.random() * 0.35
    });
  }
}

function syncTrainingBar() {
  if (!els.trainingBar) return;
  const p = activePlayer(), e = activeEnemy();
  if (els.btnTrainToggleMega && p) {
    const lbl = p.isDynamax ? 'G-MAX' : (p.isMega ? 'ON' : 'OFF');
    els.btnTrainToggleMega.textContent = `🧬 Mega [M]: ${lbl}`;
  }
  if (els.btnTrainRivalMega && e) {
    const lbl = e.isDynamax ? 'G-MAX' : (e.isMega ? 'ON' : 'OFF');
    els.btnTrainRivalMega.textContent = `⚡ Rival Mega: ${lbl}`;
    els.btnTrainRivalMega.classList.toggle('hidden', !!e.isWobbuffetDummy);
  }
  if (els.btnTrainDummyMode) {
    const modeLabels = {
      wobbuffet_passive: '🥊 Wobbuffet: Passive',
      wobbuffet_counter: '🛡️ Wobbuffet: Counter',
      rival_spar: '🤖 Rival AI Spar'
    };
    els.btnTrainDummyMode.textContent = modeLabels[state.dummyMode] || '🥊 Wobbuffet: Passive';
  }
  if (els.btnTrainHitbox) {
    els.btnTrainHitbox.textContent = state.dummyShowHitboxes ? '🟥 Hitbox [H]: ON' : '🟥 Hitbox [H]';
    els.btnTrainHitbox.classList.toggle('border-rose-400', !!state.dummyShowHitboxes);
  }
  if (els.btnTrainTape) {
    els.btnTrainTape.textContent = state.dummyShowTape ? '⌨️ Tape: ON' : '⌨️ Tape';
    els.btnTrainTape.classList.toggle('border-sky-400', !!state.dummyShowTape);
  }
  if (els.inputTapeBox) {
    els.inputTapeBox.classList.toggle('hidden', !(state.mode === 'training' && state.dummyShowTape));
  }
  if (els.btnTrainWeather) {
    const wk = (state.weather && state.weather.kind) ? state.weather.kind.replace(/_/g, ' ') : 'clear';
    els.btnTrainWeather.textContent = `🌦️ ${wk}`;
  }
}

function pushInputTape(symbol) {
  if (state.mode !== 'training' || !state.dummyShowTape) return;
  state.inputTape.unshift(symbol);
  if (state.inputTape.length > 9) state.inputTape.length = 9;
  if (els.inputTapeBox) {
    els.inputTapeBox.innerHTML = state.inputTape.map((s, i) =>
      `<div class="${i === 0 ? 'text-amber-300 font-black' : 'text-slate-300 opacity-80'} truncate">${s}</div>`
    ).join('');
  }
}

function updateDummyTelemetryUI() {
  if (state.mode !== 'training' || !els.dummyTelemetry) return;
  const t = state.dummyTelemetry;
  const now = performance.now();
  t.dpsWindow = t.dpsWindow.filter(x => now - x.ts <= 3000);
  const sum3s = t.dpsWindow.reduce((a, b) => a + b.dmg, 0);
  const dps = Math.round(sum3s / 3);
  if (els.telLastHit) els.telLastHit.textContent = Math.round(t.lastHit);
  if (els.telComboDmg) els.telComboDmg.textContent = Math.round(t.comboDmg);
  if (els.telDps) els.telDps.textContent = dps;
  if (els.telBlocks) els.telBlocks.textContent = t.blockStreak;
  if (els.telHits) els.telHits.textContent = state.combo || 0;
  const rv = activeEnemy();
  if (els.telStun) els.telStun.textContent = rv ? Math.round(rv.stunGauge || 0) : 0;
}

function showBanner(text, ms = 1100) {
  els.arenaBannerText.textContent = text;
  els.arenaBanner.classList.remove('hidden');
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => els.arenaBanner.classList.add('hidden'), ms);
}

function syncHUD() {
  const p = activePlayer();
  const e = activeEnemy();
  if (!p || !e) return;

  const pNameBase = p.isDynamax ? 'G-Max Pikachu' : (p.isMega && p.mega ? p.mega.name : (p.displayName || p.name));
  els.hudPlayerName.textContent = (p.isShiny ? '✨' : '') + pNameBase;
  els.hudPlayerType.textContent = p.type;
  els.hudPlayerType.style.background = `${TYPE_COLORS[p.type].bg}28`;
  els.hudPlayerType.style.color = TYPE_COLORS[p.type].text;
  els.hudPlayerStatus.innerHTML = renderStatusBadges(p);
  els.hudPlayerHpText.textContent = `${Math.max(0, Math.ceil(p.hp))}/${p.maxHp}`;
  const pPct = Math.max(0, (p.hp / p.maxHp) * 100);
  els.hudPlayerHpBar.style.width = `${pPct}%`;
  els.hudPlayerHpBar.className = `hp-bar-fill h-full ${pPct < 26 ? 'bg-gradient-to-r from-rose-600 to-red-400' : pPct < 55 ? 'bg-gradient-to-r from-amber-500 to-yellow-400' : 'bg-gradient-to-r from-emerald-500 to-lime-400'}`;
  const pUlt = Math.min(100, Math.floor(p.ultCharge));
  els.hudPlayerUltBar.style.width = `${pUlt}%`;
  els.hudPlayerUltText.textContent = `${pUlt}%`;
  const pMegaPct = p.isMega ? Math.max(0, Math.round((p.megaTimer / p.megaDuration) * 100)) : Math.min(100, Math.floor(p.megaCharge));
  if (els.hudPlayerMegaBar) els.hudPlayerMegaBar.style.width = `${pMegaPct}%`;
  if (els.hudPlayerMegaText) els.hudPlayerMegaText.textContent = p.isMega ? `${Math.ceil(p.megaTimer)}s` : `${pMegaPct}%`;
  const pMood = (p.hitFlash > 0 || pPct < 30) ? 'pain' : ((pUlt >= 100 || p.isMega) ? 'angry' : 'normal');
  setPortraitWithFallback(els.hudPlayerIcon, p.dex, p.id, pMood, !!p.isMega, !!p.isDynamax, !!p.isShiny);

  const eNameBase = e.isMega && e.mega ? e.mega.name : (e.displayName || e.name);
  els.hudEnemyName.textContent = (e.isShiny ? '✨' : '') + eNameBase;
  els.hudEnemyType.textContent = e.type;
  els.hudEnemyType.style.background = `${TYPE_COLORS[e.type].bg}28`;
  els.hudEnemyType.style.color = TYPE_COLORS[e.type].text;
  els.hudEnemyStatus.innerHTML = renderStatusBadges(e);
  els.hudEnemyHpText.textContent = `${Math.max(0, Math.ceil(e.hp))}/${e.maxHp}`;
  const ePct = Math.max(0, (e.hp / e.maxHp) * 100);
  els.hudEnemyHpBar.style.width = `${ePct}%`;
  const setStun = (el, f) => {
    if (!el) return;
    const g = Math.min(100, f.stunGauge || 0);
    el.style.width = `${g}%`;
    el.classList.toggle('animate-pulse', g >= 100 || (f.stunTimer || 0) > 0);
  };
  setStun(els.hudPlayerStunBar, p);
  setStun(els.hudEnemyStunBar, e);
  const eUlt = Math.min(100, Math.floor(e.ultCharge));
  els.hudEnemyUltBar.style.width = `${eUlt}%`;
  els.hudEnemyUltText.textContent = `${eUlt}%`;
  const eMegaPct = e.isMega ? Math.max(0, Math.round((e.megaTimer / e.megaDuration) * 100)) : Math.min(100, Math.floor(e.megaCharge));
  if (els.hudEnemyMegaBar) els.hudEnemyMegaBar.style.width = `${eMegaPct}%`;
  if (els.hudEnemyMegaText) els.hudEnemyMegaText.textContent = e.isMega ? `${Math.ceil(e.megaTimer)}s` : `${eMegaPct}%`;
  const eMood = (e.hitFlash > 0 || ePct < 30) ? 'pain' : ((eUlt >= 100 || e.isMega) ? 'angry' : 'normal');
  setPortraitWithFallback(els.hudEnemyIcon, e.dex, e.id, eMood, !!e.isMega, false, !!e.isShiny);

  if (state.playerSquad.length > 1) {
    els.hudPlayerTeamDots.innerHTML = state.playerSquad.map((f, i) => {
      const pct = Math.max(0, Math.round((f.hp / f.maxHp) * 100));
      const act = i === state.playerIdx;
      return `<button type="button" onclick="tagNextPlayer(${i})" title="[${i + 1}] Tag ${f.displayName || f.name} (${Math.ceil(f.hp)}/${f.maxHp} HP)" class="inline-flex items-center gap-1 px-1 py-0.5 rounded-md border text-[9px] font-bold transition ${f.hp > 0 ? (act ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-slate-800/90 border-slate-600 text-slate-200 hover:border-emerald-400 cursor-pointer') : 'bg-slate-900 border-slate-800 opacity-40'}">
        <span class="text-[8px] text-slate-400">${i + 1}</span>
        <img src="${getPmdPortraitUrl(f.dex, 'normal', !!f.isMega, !!f.isDynamax, !!f.isShiny)}" class="w-4 h-4 rounded pixelated" />
        <span class="w-6 h-1.5 rounded-full bg-slate-950 overflow-hidden inline-block"><span class="block h-full ${pct < 30 ? 'bg-rose-500' : 'bg-emerald-400'}" style="width:${pct}%"></span></span>
      </button>`;
    }).join('');
  } else {
    els.hudPlayerTeamDots.innerHTML = '';
  }
  els.hudEnemyTeamDots.innerHTML = state.enemySquad.map((f, i) =>
    `<span title="${f.name}" class="w-2.5 h-2.5 rounded-full border ${f.hp > 0 ? (i === state.enemyIdx ? 'bg-amber-400 border-white scale-110' : 'bg-rose-400 border-rose-200') : 'bg-slate-700 border-slate-600 opacity-50'}"></span>`
  ).join('');

  els.lblMove1.textContent = p.move1.name;
  els.lblMove2.textContent = p.move2.name;
  if (els.btnMove1) els.btnMove1.title = `[J] ${p.move1.name} (${p.move1.dmg} dmg • ${p.move1.cd}s CD) — Hold = Charged Heavy • Mid-Dash = Dash Strike`;
  if (els.btnMove2) els.btnMove2.title = `[K] ${p.move2.name} (${p.move2.dmg} dmg • ${p.move2.cd}s CD) — Hold = Empowered • ↓→+K = Elemental Beam`;
  const catReady = (typeof getAvailableCataclysm === 'function') ? getAvailableCataclysm(p) : null;
  const fusReady = (typeof findFusionPartner === 'function') ? findFusionPartner(p, true) : null;
  els.lblUlt.textContent = (pUlt >= 100 && fusReady) ? fusReady.fusion.name : ((pUlt >= 100 && catReady) ? `⚡ ${CATACLYSM_DEFS[catReady].name}` : p.ult.name);
  if (els.btnUlt) els.btnUlt.title = `[Space] ${p.ult.name} (${p.ult.dmg} dmg • ${p.ult.archetype || 'Signature Ultimate'})`;
  if (els.lblGuard) els.lblGuard.textContent = p.guarding ? `SHIELD ${Math.round(p.guardHp)}%` : `Guard ${Math.round(p.guardHp)}%`;
  if (els.lblMega) els.lblMega.textContent = p.isMega ? `${Math.ceil(p.megaTimer)}s ACTIVE` : `${pMegaPct}% Charge`;

  if (els.btnMega) {
    if (!p.isMega && p.megaCharge >= 100) {
      els.btnMega.classList.add('ult-ready', 'bg-gradient-to-r', 'from-cyan-400', 'via-fuchsia-500', 'to-amber-400', 'text-slate-950');
      els.btnMega.classList.remove('bg-fuchsia-500/20', 'text-fuchsia-200');
    } else if (p.isMega) {
      els.btnMega.classList.remove('ult-ready', 'bg-fuchsia-500/20', 'text-fuchsia-200');
      els.btnMega.classList.add('bg-gradient-to-r', 'from-fuchsia-600', 'to-cyan-500', 'text-white');
    } else {
      els.btnMega.classList.remove('ult-ready', 'bg-gradient-to-r', 'from-cyan-400', 'via-fuchsia-500', 'to-amber-400', 'from-fuchsia-600', 'to-cyan-500', 'text-slate-950', 'text-white');
      els.btnMega.classList.add('bg-fuchsia-500/20', 'text-fuchsia-200');
    }
  }

  if (pUlt >= 100) {
    els.btnUlt.classList.add('ult-ready', 'bg-gradient-to-r', 'from-amber-500', 'to-orange-500', 'text-slate-950');
    els.btnUlt.classList.remove('bg-amber-500/20', 'text-amber-200', 'opacity-60');
    els.lblUlt.textContent = `★ ${p.ult.name}`;
  } else if ((p.cdUlt || 0) <= 0) {
    els.btnUlt.classList.remove('ult-ready', 'from-amber-500', 'to-orange-500', 'text-slate-950', 'opacity-60');
    els.btnUlt.classList.add('bg-amber-500/25', 'text-amber-100');
    els.lblUlt.textContent = p.ult.name;
  } else {
    els.btnUlt.classList.remove('ult-ready', 'bg-gradient-to-r', 'from-amber-500', 'to-orange-500', 'text-slate-950');
    els.btnUlt.classList.add('bg-amber-500/20', 'text-amber-200', 'opacity-60');
    els.lblUlt.textContent = `${p.ult.name} (${p.cdUlt.toFixed(1)}s)`;
  }

  const showCd = (el, val) => {
    if (!el) return;
    if (val > 0.05) {
      el.textContent = val.toFixed(1);
      el.classList.remove('hidden');
      el.classList.add('flex');
    } else {
      el.classList.add('hidden');
      el.classList.remove('flex');
    }
  };
  showCd(els.cdMove1, p.cd1);
  showCd(els.cdMove2, p.cd2);
  showCd(els.cdGuard, Math.max(p.guardCd || 0, p.guardBrokenCd || 0));
  showCd(els.cdDash, p.cdDash);
  showCd(els.cdTag, state.tagCd);
  showCd(els.cdAssist, state.assistCd || 0);
}

function loadActiveSprites() {
  const p = activePlayer();
  const e = activeEnemy();
  setSpriteWithFallback(els.playerSpriteImg, p.dex, p.id);
  setSpriteWithFallback(els.enemySpriteImg, e.dex, e.id);
  setPortraitWithFallback(els.hudPlayerIcon, p.dex, p.id, 'normal');
  setPortraitWithFallback(els.hudEnemyIcon, e.dex, e.id, 'normal');
  loadPmdSpritesForDex(p.dex);
  loadPmdSpritesForDex(e.dex);
}

function applyTrainerAceBuffs(squad, trainerId) {
  squad.forEach(f => {
    if (trainerId === 'ash') {
      if (f.id === 'pikachu') f.canDynamax = true;
      if (f.id === 'greninja') f.megaCharge = 50;
    } else if (trainerId === 'red' && f.id === 'charizard') {
      f.isMega = true; f.megaTimer = 24; f.megaDuration = 24; f.type = 'DRAGON';
    } else if (trainerId === 'gold') {
      if (f.id === 'blaziken') { f.speedBoostStacks = 1; f.speedBoostTimer = 6; }
      if (f.id === 'pikachu') f.staticStacks = 1;
    } else if (trainerId === 'cynthia' && f.id === 'garchomp') {
      f.megaCharge = 50;
    } else if (trainerId === 'blue' && f.id === 'blastoise') {
      f.megaCharge = 60;
    } else if (trainerId === 'zinnia') {
      if (f.id === 'rayquaza') f.megaCharge = 60;
      if (f.id === 'sceptile') { f.maxDashCharges = 3; f.dashCharges = 3; }
    }
  });
}

function startBattle(keepGauntletSquad = false) {
  sound.init();
  const isGauntlet = state.mode === 'gauntlet';
  if (isGauntlet) {
    if (!keepGauntletSquad) {
      state.gauntlet = { active: true, round: 1, maxRounds: GAUNTLET_LADDER.length, completed: false, nextPending: false };
    } else {
      state.gauntlet.round = Math.min(state.gauntlet.maxRounds, state.gauntlet.round + 1);
      state.gauntlet.nextPending = false;
    }
    const stage = GAUNTLET_LADDER[state.gauntlet.round - 1] || GAUNTLET_LADDER[0];
    state.arenaKey = stage.arenaKey;
    state.difficulty = stage.difficulty;
    state.enemyTeamIds = stage.team.slice();
    state.activeRivalTrainerId = stage.trainerId;
  } else {
    state.gauntlet = { active: false, round: 0, maxRounds: 4, completed: false, nextPending: false };
  }

  const lim = teamLimit();
  while (state.playerTeamIds.length < lim) {
    const next = ROSTER.find(r => !state.playerTeamIds.includes(r.id)) || ROSTER[0];
    state.playerTeamIds.push(next.id);
  }
  while (state.enemyTeamIds.length < lim) {
    const next = ROSTER.find(r => !state.enemyTeamIds.includes(r.id) && !state.playerTeamIds.includes(r.id)) || ROSTER[state.enemyTeamIds.length % ROSTER.length];
    state.enemyTeamIds.push(next.id);
  }
  if (!isGauntlet) {
    state.activeRivalTrainerId = resolveRivalTrainerId(state.enemyTeamIds);
  }

  const py0 = state.worldH * 0.5 + (Math.random() - 0.5) * 140;
  const ey0 = state.worldH * 0.5 + (Math.random() - 0.5) * 140;
  if (isGauntlet && keepGauntletSquad && state.playerSquad.length > 0) {
    // Between-round Gauntlet recovery: heal living +50% HP, revive fainted at 40% HP!
    state.playerSquad.forEach(f => {
      if (f.hp > 0) f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.50));
      else f.hp = Math.round(f.maxHp * 0.40);
      f.x = state.worldW * 0.5 - 260;
      f.y = py0;
      f.facing = 1;
      f.vx = 0; f.vy = 0; f.kbVx = 0; f.kbVy = 0; f.lungeVx = 0; f.lungeVy = 0;
      f.cd1 = 0; f.cd2 = 0; f.cdDash = 0; f.paraStun = 0; f.guarding = false; f.guardHp = 100; f.guardBrokenCd = 0;
      f.chargingHeavy = false; f.heavyChargeTimer = 0; f.activeSwing = null; f.beamCast = null; f.powerBuffTimer = 0;
      for (const k of Object.keys(f.statuses)) f.statuses[k] = 0;
    });
  } else {
    state.playerSquad = state.playerTeamIds.map(id => {
      const inst = createFighterInstance(id, state.worldW * 0.5 - 190, py0, 1);
      inst.isShiny = !!(state.shinyMode || state.shinyRosterIds.includes(id));
      const evoLine = (typeof EVOLUTION_LINES !== 'undefined') ? EVOLUTION_LINES[id] : null;
      if (evoLine) {
        const sIdx = state.evolutionMode ? 0 : (state.selectedStages[id] !== undefined ? state.selectedStages[id] : evoLine.length - 1);
        inst.evoStage = sIdx;
        inst.dex = evoLine[sIdx].dex;
        inst.displayName = evoLine[sIdx].name;
      }
      return inst;
    });
  }
  if (state.mode === 'training' && state.dummyMode !== 'rival_spar') {
    state.enemySquad = [createWobbuffetDummyInstance(state.worldW * 0.5 + 190, ey0)];
  } else {
    state.enemySquad = state.enemyTeamIds.map(id => {
      const inst = createFighterInstance(id, state.worldW * 0.5 + 210, ey0, -1);
      inst.isShiny = Math.random() < 0.10;
      // Scale enemy into an Elemental Council Boss!
      const diffMult = state.difficulty === 'casual' ? 2.4 : (state.difficulty === 'ace' ? 3.4 : (state.difficulty === 'champion' ? 4.0 : 3.0));
      const bossHp = Math.round(inst.hp * (diffMult / 1.45));
      inst.maxHp = bossHp;
      inst.hp = bossHp;
      inst.boss = {
        phase: 1,
        state: 'COMBO',      // 'COMBO' | 'TELEGRAPH' | 'VULNERABLE' | 'STAGGERED' | 'RESET'
        attacksLeft: 2,
        timer: 1.0,
        staggerDmg: 0,
        staggerCap: Math.round(bossHp * 0.22),
        superArmor: true,
        pendingAttack: null,
        yellowFlash: 0,
        lastPattern: ''
      };
      return inst;
    });
  }
  state.cam = { x: state.worldW * 0.5, y: (py0 + ey0) * 0.5, zoom: 0.85 };
  state.playerIdx = 0;
  state.enemyIdx = 0;
  state.projectiles = [];
  state.bossTelegraphs = [];
  state.waterCones = [];
  state.slashes = [];
  state.beams = [];
  state.hazards = [];
  state.meteors = [];
  state.particles = [];
  state.hitSparks = [];
  state.vortices = [];
  state.vents = [];
  state.rollingLogs = [];
  state.pickups = [];
  state.swarms = [];
  state.icicles = [];
  state.rockslides = [];
  state.beamClash = null;
  state.cataclysm = null;
  state.fieldEffect = null;
  state.pickupSpawnCd = 7.5;
  state.weatherTick = 1.6;
  // Weather is initialized to each arena's Innate Biome Weather inside buildArenaTerrain()!
  state.stats = { clashesWon: 0, cataclysmsUsed: 0, wallSplats: 0, cliffDrops: 0, cratersCarved: 0, pickupsGrabbed: 0 };
  state.popups = [];
  state.hitstop = 0;
  state.slowMoTimer = 0;
  state.shake = 0;
  state.shakeX = 0;
  state.shakeY = 0;
  state.camZoomPulse = 0;
  state.flashAlpha = 0;
  state.koSlowMo = 0;
  state.koVictoryPending = null;
  state.combo = 0;
  state.comboTimer = 0;
  state.comboPulse = 0;
  state.maxCombo = 0;
  state.damageDealt = 0;
  state.reactionsTriggered = 0;
  state.tagCd = 0;
  state.assistCd = 0;
  state.activeAssists = [];
  state.enemyTagCd = 0;
  state.calloutCd = 0;
  state.matchTimer = 120;
  state.matchElapsed = 0;
  state.suddenDeath = false;
  state.clutchOverdrive = false;
  state.trainingDummySpar = (state.mode === 'training' && state.dummyMode === 'rival_spar');
  state.dummyCounterCd = 2.0;
  state.dummyCounterTelegraph = 0;
  state.dummyTelemetry = { lastHit: 0, comboDmg: 0, dpsWindow: [], blockStreak: 0 };
  state.inputTape = [];
  state.dummyRegenTimer = 0;
  state.paused = false;
  state.gameOver = false;
  state.running = true;
  state.intro = state.mode === 'training'
    ? null
    : { active: true, t: 0, dur: 2.65, ballPopped: false, lastCount: 4, goFade: 0 };

  if (els.hudMatchTimer) {
    els.hudMatchTimer.textContent = state.mode === 'training' ? '∞' : '2:00';
    els.hudMatchTimer.className = state.mode === 'training'
      ? 'font-mono font-black text-base text-cyan-300'
      : 'font-mono font-black text-base text-white';
  }
  if (els.trainingBar) els.trainingBar.classList.toggle('hidden', state.mode !== 'training');
  if (els.dummyTelemetry) els.dummyTelemetry.classList.toggle('hidden', state.mode !== 'training');
  if (els.inputTapeBox) {
    els.inputTapeBox.innerHTML = '';
    els.inputTapeBox.classList.toggle('hidden', !(state.mode === 'training' && state.dummyShowTape));
  }
  if (els.fpsCounter) els.fpsCounter.classList.toggle('hidden', !state.settings.showFps);
  if (els.btnMainMenu) els.btnMainMenu.classList.remove('hidden');
  if (els.btnRestartMatch) els.btnRestartMatch.classList.add('hidden');
  if (els.hudClutchBadge) els.hudClutchBadge.classList.add('hidden');
  if (els.hudGauntletBadge) {
    if (state.gauntlet.active) {
      els.hudGauntletBadge.textContent = `🏆 GAUNTLET ${state.gauntlet.round}/${state.gauntlet.maxRounds}`;
      els.hudGauntletBadge.classList.remove('hidden');
    } else {
      els.hudGauntletBadge.classList.add('hidden');
    }
  }
  if (els.rivalCalloutBox) els.rivalCalloutBox.classList.add('hidden');
  if (els.playerCalloutBox) els.playerCalloutBox.classList.add('hidden');

  buildArenaTerrain(state.arenaKey);

  els.setupScreen.classList.add('hidden');
  els.battleScreen.classList.remove('hidden');
  els.battleScreen.classList.add('flex');
  els.btnPause.classList.remove('hidden');
  els.btnPause.textContent = 'Pause';
  els.battleOverlay.classList.add('hidden');
  els.btnTag.classList.toggle('hidden', state.playerSquad.length <= 1);
  if (els.btnAssist) els.btnAssist.classList.toggle('hidden', state.playerSquad.length <= 1);

  resizeCanvas();
  initAmbientDots();
  loadActiveSprites();
  [...state.playerSquad, ...state.enemySquad].forEach(f => loadPmdSpritesForDex(f.dex));

  // Apply Player & Rival Trainer Buffs + Dual VS Trainer Intro Splash!
  const trainer = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === state.trainerId) || TRAINERS[0]) : null;
  const rivalTrainer = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === state.activeRivalTrainerId) || TRAINERS[5]) : null;
  if (state.mode !== 'training') {
    if (trainer && !keepGauntletSquad) applyTrainerAceBuffs(state.playerSquad, trainer.id);
    if (rivalTrainer) applyTrainerAceBuffs(state.enemySquad, rivalTrainer.id);
  } else {
    state.playerSquad.forEach(f => { f.ultCharge = 100; });
  }

  if (trainer && els.trainerIntroSplash) {
    const lead = activePlayer();
    const aceTriggered = state.playerSquad.some(f => trainer.aces.includes(f.id));
    els.introTrainerImg.src = trainer.sprite;
    els.introTrainerTitle.textContent = `${trainer.name.toUpperCase()} — ${trainer.title.toUpperCase()}`;
    els.introTeamBuff.textContent = trainer.teamBuff;
    els.introAceBuff.textContent = aceTriggered ? `★ ACE: ${trainer.aceDesc}` : `Ace: ${trainer.aces.map(a => a.toUpperCase()).join(' / ')}`;
    els.introAceImg.src = getPmdPortraitUrl(lead.dex, 'normal', !!lead.isMega, !!lead.isDynamax);
    if (rivalTrainer && els.introRivalImg) {
      els.introRivalImg.src = rivalTrainer.sprite;
      els.introRivalTitle.textContent = `${rivalTrainer.name.toUpperCase()} — ${rivalTrainer.title.toUpperCase()}`;
      els.introRivalBuff.textContent = rivalTrainer.teamBuff;
    }
    els.trainerIntroSplash.classList.remove('hidden');
    clearTimeout(startBattle._trainerT);
    startBattle._trainerT = setTimeout(() => els.trainerIntroSplash.classList.add('hidden'), 2600);
  }

  syncHUD();
  if (state.mode === 'training') syncTrainingBar();
  const bannerTxt = state.mode === 'training'
    ? '🎯 DUMMY TEST LAB — NO COOLDOWNS!'
    : (state.gauntlet.active ? `🏆 ROUND ${state.gauntlet.round}: VS ${(rivalTrainer ? rivalTrainer.name : 'RIVAL').toUpperCase()}!` : 'FIGHT!');
  showBanner(bannerTxt, 1100);
  sound.ult();
  if (state.mode !== 'training') setTimeout(() => triggerRivalCallout('start'), 550);

  if (state.rafId) cancelAnimationFrame(state.rafId);
  state.lastTs = performance.now();
  state.rafId = requestAnimationFrame(gameLoop);
}
