// ==================== RENDERER ====================
function drawPixelArtMegaOnCanvas(f, img, sx, sy, isDynamax) {
  const sc = Math.min(sx, sy);
  const now = performance.now() * 0.001;
  const loreSc = (typeof getLoreScale === 'function') ? getLoreScale(f.dex, !!f.isMega, !!isDynamax) : (isDynamax ? 1.8 : 1.1);
  const basePx = 76 * loreSc;

  // Grounded procedural pixel-art animation (Idle breath, Walk hop, Attack lunge, Charge crouch, Hurt recoil)
  let hopY = 0;
  let tilt = 0;
  let animSx = 1.0;
  let animSy = 1.0;
  let shakeX = 0;

  if (f.hitFlash > 0 || f.animState === 'Hurt') {
    tilt = -0.20;
    animSx = 0.92;
    animSy = 1.06;
  } else if (f.lungeTimer > 0 || f.animState === 'Attack') {
    tilt = 0.22;
    animSx = 1.15;
    animSy = 0.90;
    hopY = 4;
  } else if (f.chargingHeavy || f.beamCast || f.animState === 'Charge') {
    animSx = 1.08;
    animSy = 0.92;
    shakeX = Math.sin(now * 55) * 2.0;
  } else if (f.moving) {
    hopY = Math.abs(Math.sin(now * 13.5)) * 7;
    tilt = Math.sin(now * 13.5) * 0.09;
    animSx = 1.04;
    animSy = 0.96;
  } else {
    const breath = Math.sin(now * 4.5 + f.dex);
    animSy = 1.0 + breath * 0.035;
    animSx = 1.0 - breath * 0.025;
  }

  const dw = basePx * sc * animSx;
  const dh = basePx * sc * animSy;
  const elevLift = getElevAt(f.x, f.y) * 9;
  const flyLift = (f.dashFlying ? 14 : (f.isFlying ? 10 : 0)) + elevLift + hopY;
  const footX = Math.round((f.x + shakeX) * sx);
  const footY = Math.round((f.y + 8 - flyLift) * sy);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (f.phasedInTerrain) ctx.globalAlpha = 0.28;
  else if (f.iframe > 0) ctx.globalAlpha = 0.52;
  else if (f.stealthed) ctx.globalAlpha = 0.38;

  if (f.hitFlash > 0 || introFlash) ctx.filter = 'brightness(3.2) contrast(1.4)';
  else if (isDynamax) ctx.filter = 'drop-shadow(0 0 14px #f43f5e) saturate(1.22)';
  else ctx.filter = `drop-shadow(0 0 11px ${(f.mega && f.mega.aura) || '#f0abfc'}) saturate(1.18)`;

  // Anchor at feet so every squash/stretch/hop stays planted on the ground shadow!
  ctx.translate(footX, footY);
  // Gen 5 front pixel sprites face left by default; flip horizontally when facing right
  ctx.scale(-(f.facing || 1), 1);
  ctx.rotate(tilt);
  ctx.drawImage(img, Math.round(-dw / 2), Math.round(-dh), Math.round(dw), Math.round(dh));
  ctx.restore();

  // Gigantamax crimson Dynamax clouds orbiting above the sprite!
  if (isDynamax) {
    ctx.save();
    const cloudY = footY - dh * 0.92;
    for (let i = 0; i < 3; i++) {
      const a = now * 1.8 + (i * Math.PI * 2) / 3;
      const cx = footX + Math.cos(a) * (dw * 0.34);
      const cy = cloudY + Math.sin(a) * (6 * sc);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 13 * sc, 5.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(254, 205, 211, 0.55)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1.5 * sc, 7 * sc, 2.5 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  return true;
}

function drawMegaSilhouetteOverlay(f, cx, cy, dw, dh, sc, row, isBehind) {
  const now = performance.now() * 0.001;
  // Facing North (rows 3,4,5) means back attachments render IN FRONT; facing South (0,1,7) means BEHIND!
  const facingNorth = (row >= 3 && row <= 5);
  const drawBackHere = facingNorth ? !isBehind : isBehind;
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  if (f.isMega && f.isDynamax && f.id === 'pikachu' && !isBehind) {
    // Gigantamax Pikachu: orbiting crimson Dynamax clouds overhead!
    const cloudY = cy - dh * 0.48;
    for (let i = 0; i < 3; i++) {
      const a = now * 1.9 + (i * Math.PI * 2) / 3;
      const ox = cx + Math.cos(a) * (dw * 0.34);
      const oy = cloudY + Math.sin(a) * (5.5 * sc);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.78)';
      ctx.beginPath(); ctx.ellipse(ox, oy, 13 * sc, 5 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(254, 205, 211, 0.55)';
      ctx.beginPath(); ctx.ellipse(ox, oy - 1.5 * sc, 6.5 * sc, 2.2 * sc, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.isMega && f.id === 'greninja' && drawBackHere) {
    // Ash-Greninja: Giant spinning translucent Water Shuriken on back!
    ctx.translate(cx, cy - dh * 0.06);
    ctx.rotate(now * 6.5);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 1.6 * sc;
    const sr = dw * 0.38;
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(sr * 0.35, -sr * 0.22); ctx.lineTo(sr, 0); ctx.lineTo(sr * 0.35, sr * 0.22);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (f.isMega && f.id === 'blastoise' && drawBackHere) {
    // Mega Blastoise: Pressurized dorsal hydro-jet mist plumes (no boxy rectangle!)
    for (let i = 0; i < 3; i++) {
      const p = (now * 2.4 + i * 0.33) % 1;
      ctx.fillStyle = `rgba(186, 230, 253, ${((1 - p) * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(now * 6 + i) * 5 * sc, cy - dh * 0.34 - p * 22 * sc, (4 + p * 6) * sc, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.isMega && f.id === 'salamence' && drawBackHere) {
    // Mega Salamence: Sleek aerodynamic cyan-white slipstream wisps trailing off its crescent glider wings!
    const jet = Math.sin(now * 14) * 3 * sc;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 1.6 * sc;
    for (let s = -1; s <= 1; s += 2) {
      ctx.beginPath();
      ctx.moveTo(cx + s * dw * 0.42, cy - dh * 0.04 + jet);
      ctx.lineTo(cx + s * dw * 0.56, cy + dh * 0.14 + jet);
      ctx.stroke();
    }
  } else if (f.isMega && f.id === 'blaziken' && !isBehind) {
    // Mega Blaziken: Tapered blazing wrist flame wisps!
    for (let s = -1; s <= 1; s += 2) {
      const fl = Math.sin(now * 16 + s) * 4 * sc;
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(cx + s * dw * 0.32, cy - dh * 0.06);
      ctx.lineTo(cx + s * dw * 0.44, cy + dh * 0.10 + fl);
      ctx.lineTo(cx + s * dw * 0.28, cy + dh * 0.14 + fl);
      ctx.closePath(); ctx.fill();
    }
  } else if (f.isMega && f.id === 'garchomp' && !isBehind) {
    // Mega Garchomp: Tapered crimson crescent scythe tips!
    for (let s = -1; s <= 1; s += 2) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx + s * dw * 0.30, cy - dh * 0.04);
      ctx.lineTo(cx + s * dw * 0.46, cy + dh * 0.08);
      ctx.lineTo(cx + s * dw * 0.34, cy + dh * 0.18);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPmdFighterOnCanvas(f, sx, sy) {
  if (!state.usePmdSprites || !f || f.hp <= 0) return false;
  const megaCache = pmdMegaCache[f.dex];
  const baseCache = pmdCache[f.dex];

  // Pick 8-directional sheet set: G-Max Pikachu -> Deoxys Attack/Defense/Speed -> Mega Sheet -> Base PMD Sheet!
  let animSet = null;
  if (f.isMega && f.isDynamax && megaCache && megaCache.gmaxAnims && (megaCache.gmaxAnims.Idle || megaCache.gmaxAnims.Walk)) {
    animSet = megaCache.gmaxAnims;
  } else if (f.id === 'deoxys' && !f.isMega && megaCache) {
    if (f.guarding && megaCache.defenseAnims && megaCache.defenseAnims.Idle) animSet = megaCache.defenseAnims;
    else if (f.dashTimer > 0 && megaCache.speedAnims && megaCache.speedAnims.Walk) animSet = megaCache.speedAnims;
    else if ((f.lungeTimer > 0 || f.activeSwing) && megaCache.anims && megaCache.anims.Attack) animSet = megaCache.anims;
  } else if (f.isMega && megaCache && megaCache.ready && (megaCache.anims.Idle || megaCache.anims.Walk)) {
    animSet = megaCache.anims;
  }
  if (!animSet && baseCache && baseCache.ready) animSet = baseCache.anims;
  const anim = animSet && (animSet[f.animState] || animSet.Idle || animSet.Walk);
  if (!anim) return false;

  const totalTicks = anim.durations.reduce((a, b) => a + b, 0) || 1;
  let tickPos = (f.animTime * 60) % totalTicks;
  let frameIdx = 0;
  for (let i = 0; i < anim.durations.length; i++) {
    tickPos -= anim.durations[i];
    if (tickPos <= 0) { frameIdx = i; break; }
  }
  frameIdx = frameIdx % anim.cols;

  const row = anim.rows >= 8 ? angleToPmdRow(f.faceAngle) : 0;
  const loreSc = (typeof getLoreScale === 'function') ? getLoreScale(f.dex, !!f.isMega, !!f.isDynamax) : (f.isMega ? 1.1 : 1.0);
  const sc = Math.min(sx, sy);
  const baseScale = 2.66 * loreSc * sc;
  // Pokéball Emerge Intro Materialization Scale!
  let introScale = 1.0;
  let introFlash = false;
  if (state.intro && state.intro.active) {
    if (state.intro.t < 0.55) return true; // Still inside Pokéball!
    const emProg = Math.min(1, (state.intro.t - 0.55) / 0.38);
    introScale = 0.2 + 0.8 * (1 - Math.pow(1 - emProg, 3));
    introFlash = emProg < 0.55;
  }
  // Expressive Idle breathing rhythm + snappy Attack/Charge squash & stretch + Heavy Tank stomp weight!
  const isHeavyTank = !!(f.isHeavy || f.style === 'juggernaut' || f.id === 'blastoise');
  const idleBreath = (!f.moving && f.animState === 'Idle') ? Math.sin(performance.now() * 0.0055 + f.dex) * 0.032 : 0;
  const gmaxChubbyX = (f.isMega && f.isDynamax && f.id === 'pikachu') ? 1.18 : 1.0;
  const elevLift = getElevAt(f.x, f.y) * 9;
  const airLift = (f.airTimer || 0) > 0 ? Math.sin(Math.PI * (1 - f.airTimer / Math.max(0.01, f.airMax || 0.6))) * 46 : 0;
  const flyLift = (f.dashFlying ? 14 : (f.isFlying ? 10 : 0)) + elevLift + airLift;
  const groundedWalk = !f.isFlying && !f.dashFlying && airLift <= 0 && f.moving && f.animState === 'Walk';
  const heavyStomp = (groundedWalk && isHeavyTank) ? Math.pow(Math.abs(Math.cos(f.animTime * 6.5)), 3) : 0;
  const stretchX = ((f.lungeTimer > 0 ? 1.14 : (f.chargingHeavy && f.heavyChargeTimer > 0.12 ? 0.92 : 1.0)) - idleBreath * 0.6 + heavyStomp * 0.045) * gmaxChubbyX * introScale;
  const stretchY = ((f.lungeTimer > 0 ? 0.92 : (f.chargingHeavy && f.heavyChargeTimer > 0.12 ? 1.08 : 1.0)) + idleBreath - heavyStomp * 0.045) * introScale;
  const dw = anim.fw * baseScale * stretchX;
  const dh = anim.fh * baseScale * stretchY;

  const walkStepBob = groundedWalk
    ? (isHeavyTank ? Math.abs(Math.sin(f.animTime * 6.5)) * 0.65 : Math.abs(Math.sin(f.animTime * 11)) * 2.4)
    : 0;
  const cx = Math.round(f.x * sx);
  // Anchor grounded sprites cleanly onto their shadow at (f.y + 5) using per-sprite opaque foot offset!
  const footY = (f.y + 5 - flyLift - walkStepBob) * sy;
  const footFrac = (typeof getSpriteFootFrac === 'function') ? getSpriteFootFrac(f, f.animState) : 0.38;
  const cy = Math.round(footY - dh * footFrac);

  // Behind-layer 8-direction Mega/G-Max pixel silhouette attachment
  drawMegaSilhouetteOverlay(f, cx, cy, dw, dh, sc, row, true);

  // 60 FPS Optimization: Lightweight radial aura glow instead of heavy per-frame CSS drop-shadow blur!
  const auraGlow = f.isMega
    ? (f.isDynamax ? 'rgba(244, 63, 94, 0.38)' : `${(f.mega && f.mega.aura) || '#f0abfc'}55`)
    : (f.ultCharge >= 100 ? 'rgba(250, 204, 21, 0.30)' : (f.slowStartAwakened ? 'rgba(253, 224, 71, 0.34)' : null));
  if (auraGlow) {
    ctx.save();
    const ar = Math.max(dw, dh) * 0.62;
    const gr = ctx.createRadialGradient(cx, cy, ar * 0.15, cx, cy, ar);
    gr.addColorStop(0, auraGlow);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(cx, cy, ar, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (f.phasedInTerrain) ctx.globalAlpha = 0.28;
  else if (f.iframe > 0) ctx.globalAlpha = 0.52;
  else if (f.stealthed) ctx.globalAlpha = 0.38;

  if (f.hitFlash > 0 || introFlash) ctx.filter = 'brightness(3.2) contrast(1.4)';
  else if (f.isShiny) ctx.filter = 'hue-rotate(38deg) saturate(1.25)';

  ctx.drawImage(
    anim.img,
    frameIdx * anim.fw, row * anim.fh, anim.fw, anim.fh,
    Math.round(cx - dw / 2), Math.round(cy - dh / 2),
    Math.round(dw), Math.round(dh)
  );
  ctx.restore();

  // Front-layer 8-direction Mega/G-Max pixel silhouette attachment
  drawMegaSilhouetteOverlay(f, cx, cy, dw, dh, sc, row, false);
  return true;
}

function renderArena() {
  const w = els.canvas.width;
  const h = els.canvas.height;
  const sx = w / BASE_VIEW_W;
  const sy = h / BASE_VIEW_H;
  const now = performance.now();

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Clear background
  ctx.fillStyle = state.arenaKey === 'verdant_plains' ? '#0b2618' : '#0c080d';
  ctx.fillRect(0, 0, w, h);

  // Smart Battle Camera Transform (smooth follow + dynamic zoom + micro-zoom pulse + directional shake!)
  let activeZoom = state.cam.zoom + (state.camZoomPulse || 0);
  let camX = state.cam.x;
  let camY = state.cam.y;
  if (state.koSlowMo > 0) {
    const progress = 1 - Math.max(0, state.koSlowMo / 1.15);
    activeZoom = Math.max(activeZoom, 1.0) + Math.min(0.52, progress * 0.72);
    camX = state.koFocusX;
    camY = state.koFocusY;
  }

  // Update world-space mouse cursor coordinates for 360° aiming!
  if (state.mouse && state.mouse.active) {
    state.mouse.worldX = camX + (state.mouse.screenX - w / 2) / (sx * activeZoom);
    state.mouse.worldY = camY + (state.mouse.screenY - h / 2) / (sy * activeZoom);
  }

  ctx.translate(w / 2, h / 2);
  ctx.scale(activeZoom, activeZoom);
  const shX = (state.shakeX || 0) + (state.shake > 0.4 ? (Math.random() - 0.5) * state.shake * 0.9 : 0);
  const shY = (state.shakeY || 0) + (state.shake > 0.4 ? (Math.random() - 0.5) * state.shake * 0.9 : 0);
  if (Math.abs(shX) > 0.2 || Math.abs(shY) > 0.2) ctx.translate(shX, shY);
  ctx.translate(-camX * sx, -camY * sy);

  // Compute visible tile bounds for silky 60fps culling across the 4x arena
  const viewHalfW = (BASE_VIEW_W * 0.5) / activeZoom + TILE_SIZE * 2;
  const viewHalfH = (BASE_VIEW_H * 0.5) / activeZoom + TILE_SIZE * 2;
  const minC = Math.max(0, Math.floor((camX - viewHalfW) / TILE_SIZE));
  const maxC = Math.min(GRID_COLS - 1, Math.ceil((camX + viewHalfW) / TILE_SIZE));
  const minR = Math.max(0, Math.floor((camY - viewHalfH) / TILE_SIZE));
  const maxR = Math.min(GRID_ROWS - 1, Math.ceil((camY + viewHalfH) / TILE_SIZE));

  // 1. High-Detail Interactive 32x32 NDS/PMD Pixel-Art Tile Grid
  const isVerdant = state.arenaKey === 'verdant_plains';
  const isGlacial = state.arenaKey === 'glacial_cavern';
  const isDesert  = state.arenaKey === 'sunscorched_dunes';
  const isManor   = state.arenaKey === 'haunted_manor';
  const isVolt    = state.arenaKey === 'volt_spire';
  const flowerColors = ['#fef08a', '#f8fafc', '#93c5fd', '#fda4af'];
  const glowLights = [];

  const tileKindAt = (rr, cc) => (state.grid[rr] && state.grid[rr][cc]) ? state.grid[rr][cc].kind : null;
  const hasForestTiles = isTileReady(pmdTiles.forest);
  const hasCraterTiles = isTileReady(pmdTiles.crater);
  const hasQuarryTiles = isTileReady(pmdTiles.quarry);
  const hasIceTiles = isTileReady(pmdTiles.iceMountain);
  const hasCrystalTiles = isTileReady(pmdTiles.crystalCave);
  const hasDesertTiles = isTileReady(pmdTiles.desert);
  const hasQuicksandTiles = isTileReady(pmdTiles.quicksand);
  const hasHedgeTile = isTileReady(pmdTiles.hedge);
  const hasFlowerTile = isTileReady(pmdTiles.flowers);
  const hasFireAnim = isTileReady(pmdTiles.fireAnim);
  const waterFrameIdx = Math.floor(now / 280) % 3;
  const lavaFrameIdx = Math.floor(now / 240) % 3;
  const waterSheet = isTileReady(pmdTiles.forestWater[waterFrameIdx]) ? pmdTiles.forestWater[waterFrameIdx] : pmdTiles.forest;
  const lavaSheet = isTileReady(pmdTiles.craterLava[lavaFrameIdx]) ? pmdTiles.craterLava[lavaFrameIdx] : pmdTiles.crater;
  const grassCleanCoords = [[12, 1], [13, 1], [12, 2], [14, 1], [13, 2], [15, 1]];
  const grassFlowerCoords = [[12, 0], [13, 0], [14, 0], [15, 0], [14, 2], [15, 3]];
  const basaltCoords = [[12, 0], [13, 0], [12, 1], [13, 1], [14, 1], [15, 1]];

  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const t = state.grid[r][c];
      const x = Math.floor(c * TILE_SIZE * sx);
      const y = Math.floor(r * TILE_SIZE * sy);
      const tw = Math.ceil(TILE_SIZE * sx) + 1;
      const th = Math.ceil(TILE_SIZE * sy) + 1;
      const odd = (r + c) % 2 === 0;
      const sd = t.seed || 0;

      if (t.kind === 'grass') {
        // Sea of Stars–Inspired Sunlit Warm-Emerald Pixel Turf!
        const turfPalette = ['#2e7d47', '#35894f', '#3a9353', '#297240'];
        ctx.fillStyle = turfPalette[(sd + (odd ? 0 : 1)) & 3];
        ctx.fillRect(x, y, tw, th);
        // Subtle sunlit pixel turf blades & golden-hour micro-highlights
        if ((sd & 3) === 0) {
          ctx.fillStyle = '#4cb062';
          ctx.fillRect(x + ((sd * 5) % 22 + 3) * sx, y + ((sd * 7) % 20 + 4) * sy, 3 * sx, 2 * sy);
          ctx.fillRect(x + ((sd * 5) % 22 + 5) * sx, y + ((sd * 7) % 20 + 2) * sy, 2 * sx, 2 * sy);
        } else if ((sd & 7) === 1) {
          ctx.fillStyle = '#215d39';
          ctx.fillRect(x + ((sd * 9) % 20 + 4) * sx, y + ((sd * 3) % 20 + 6) * sy, 4 * sx, 2 * sy);
        }
      } else if (t.kind === 'ruin_border') {
        // Weathered Mossy Limestone Ruin Border framing the 40x24 sanctuary
        const stonePal = ['#7c8a99', '#8a98a8', '#707e8d', '#94a3b8'];
        ctx.fillStyle = stonePal[(sd + (odd ? 1 : 0)) & 3];
        ctx.fillRect(x, y, tw, th);
        // Crisp warm limestone top highlight + dark mortar bevel
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(x + 1 * sx, y + 1 * sy, tw - 3 * sx, 2.5 * sy);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x, y + th - 2.5 * sy, tw, 2.5 * sy);
        ctx.fillRect(x + tw - 2 * sx, y, 2 * sx, th);
        // Emerald moss crevices tucked into stone corners
        if ((sd % 3) === 0) {
          ctx.fillStyle = '#2e7d47';
          ctx.fillRect(x + 2 * sx, y + th - 6 * sy, 7 * sx, 4 * sy);
          ctx.fillStyle = '#4cb062';
          ctx.fillRect(x + 3 * sx, y + th - 6 * sy, 4 * sx, 2 * sy);
        }
      } else if (t.kind === 'flagstone' || t.kind === 'wet_stone') {
        // Sun-Baked Center Flagstone Plaza (Warm Limestone Mosaic)
        const flagPal = ['#c2b8a3', '#b5ab96', '#ccc3ae', '#aba18c'];
        ctx.fillStyle = flagPal[(sd + (odd ? 0 : 1)) & 3];
        ctx.fillRect(x, y, tw, th);
        ctx.fillStyle = 'rgba(255, 251, 235, 0.32)';
        ctx.fillRect(x + 2 * sx, y + 2 * sy, tw - 5 * sx, 2 * sy);
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, th - 1);
        if (t.kind === 'wet_stone') {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
          ctx.fillRect(x, y, tw, th);
          if (((Math.floor(now / 320) + r + c) % 4) === 0) {
            ctx.fillStyle = 'rgba(240, 249, 255, 0.55)';
            ctx.fillRect(x + 6 * sx, y + 8 * sy, 10 * sx, 2.5 * sy);
          }
        }
      } else if (t.kind === 'clover_bed' || t.kind === 'starlight_clover') {
        // Low-Profile Sunlit Dewy Clover & Wildflower Bed (zero sprite obstruction!)
        const isStar = t.kind === 'starlight_clover';
        ctx.fillStyle = isStar ? '#2d6a5e' : (odd ? '#2f854a' : '#389655');
        ctx.fillRect(x, y, tw, th);
        // Flat clover leaf clusters
        ctx.fillStyle = isStar ? '#6ee7b7' : '#4cb062';
        ctx.fillRect(x + 4 * sx, y + 6 * sy, 6 * sx, 4 * sy);
        ctx.fillRect(x + 17 * sx, y + 18 * sy, 7 * sx, 4 * sy);
        // Sunlit pixel blooms (golden/azure) or pulsing Starlight Dust motes!
        const sway = Math.sin(now * 0.004 + c * 0.9 + r) * 1.2 * sx;
        if (isStar) {
          const twk = 0.6 + 0.4 * Math.sin(now * 0.01 + sd);
          ctx.fillStyle = `rgba(232, 121, 249, ${twk.toFixed(2)})`;
          ctx.fillRect(x + (7 + (sd % 12)) * sx + sway, y + (6 + ((sd * 3) % 14)) * sy, 3.5 * sx, 3.5 * sy);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(x + (16 + (sd % 8)) * sx - sway, y + (12 + ((sd * 5) % 10)) * sy, 2.5 * sx, 2.5 * sy);
          glowLights.push({ x: (c + 0.5) * TILE_SIZE * sx, y: (r + 0.5) * TILE_SIZE * sy, r: 34 * Math.min(sx, sy), color: 'rgba(232, 121, 249, 0.14)' });
        } else {
          ctx.fillStyle = (sd % 2 === 0) ? '#fde047' : '#7dd3fc';
          ctx.fillRect(x + (6 + (sd % 14)) * sx + sway, y + (7 + ((sd * 3) % 14)) * sy, 3.5 * sx, 3.5 * sy);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(x + (15 + (sd % 10)) * sx - sway, y + (14 + ((sd * 7) % 10)) * sy, 2.5 * sx, 2.5 * sy);
        }
      } else if (t.kind === 'tall_grass') {
        if (hasForestTiles) {
          const gc = grassCleanCoords[sd % grassCleanCoords.length];
          ctx.drawImage(pmdTiles.forest, gc[0] * 24, gc[1] * 24, 24, 24, x, y, tw, th);
        } else {
          ctx.fillStyle = odd ? '#124628' : '#144e2c';
          ctx.fillRect(x, y, tw, th);
        }
        if ((t.rustle || 0) > 0) t.rustle = Math.max(0, t.rustle - 0.016);
        const rustleShift = (t.rustle || 0) > 0 ? Math.sin(now * 0.036 + c * 1.7 + r) * t.rustle * 9 * sx : 0;
        if (hasHedgeTile) {
          const wave = Math.sin(now * 0.004 + c * 0.8 + r * 0.5) * 1.4 * sx + rustleShift;
          ctx.drawImage(pmdTiles.hedge, 0, 0, 24, 24, x + wave * 0.5, y - 1 * sy, tw, th);
          if (hasFlowerTile && (sd % 3 === 0)) {
            const flFrame = Math.floor(now / 260 + c + r) % 10;
            ctx.drawImage(pmdTiles.flowers, flFrame * 32, 0, 32, 32, x - 2 * sx + rustleShift * 0.4, y - 4 * sy, tw + 4 * sx, th + 4 * sy);
          }
        } else {
          const wave = Math.sin(now * 0.0045 + c * 0.75 + r * 0.4) * 2.4 * sx + rustleShift;
          ctx.fillStyle = '#15803d';
          ctx.fillRect(x + 3 * sx + wave * 0.6, y + 6 * sy, 4 * sx, 18 * sy);
          ctx.fillRect(x + 12 * sx - wave * 0.5, y + 4 * sy, 4 * sx, 20 * sy);
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(x + 6 * sx + wave, y + 5 * sy, 3 * sx, 14 * sy);
        }
      } else if (t.kind === 'burning') {
        // Charred bed + authentic PMD animated pixel flames
        ctx.fillStyle = '#2b1008';
        ctx.fillRect(x, y, tw, th);
        if (hasCraterTiles) {
          ctx.save();
          ctx.globalAlpha = 0.65;
          ctx.drawImage(pmdTiles.crater, 12 * 24, 0, 24, 24, x, y, tw, th);
          ctx.restore();
        }
        if (hasFireAnim) {
          const fIdx = (Math.floor(now / 85) + r * 3 + c * 2) % 9;
          ctx.drawImage(pmdTiles.fireAnim, fIdx * 16, 0, 16, 16, x - 2 * sx, y - 6 * sy, tw + 4 * sx, th + 6 * sy);
        } else {
          const flk = Math.sin(now * 0.018 + r * 2.1 + c * 1.7);
          const f1h = (13 + flk * 4) * sy;
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(x + 4 * sx, y + (25 * sy - f1h), 10 * sx, f1h);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x + 6 * sx, y + (25 * sy - f1h * 0.72), 6 * sx, f1h * 0.65);
        }
        glowLights.push({ x: (c + 0.5) * TILE_SIZE * sx, y: (r + 0.5) * TILE_SIZE * sy, r: 46 * Math.min(sx, sy), color: 'rgba(251, 146, 60, 0.24)' });
      } else if (t.kind === 'scorched') {
        // Cracked volcanic ash & glowing cinders
        if (hasCraterTiles) {
          ctx.drawImage(pmdTiles.crater, (12 + (sd % 3)) * 24, 24, 24, 24, x, y, tw, th);
          ctx.fillStyle = 'rgba(15, 10, 10, 0.48)';
          ctx.fillRect(x, y, tw, th);
        } else {
          ctx.fillStyle = odd ? '#231d1b' : '#1c1715';
          ctx.fillRect(x, y, tw, th);
        }
        if ((sd + Math.floor(now / 450)) % 5 === 0) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(x + (7 + (sd % 16)) * sx, y + (9 + ((sd * 3) % 14)) * sy, 2.5 * sx, 2.5 * sy);
        }
      } else if (t.kind === 'puddle' || t.kind === 'electrified') {
        // Sea of Stars Shallow Sunlit Reflecting Pool (crystal-clear cerulean + pebbles + sky shimmer!)
        const isElec = t.kind === 'electrified';
        const isW = k => k === 'puddle' || k === 'electrified';
        const nTop = isW(tileKindAt(r - 1, c));
        const nBot = isW(tileKindAt(r + 1, c));
        const nLft = isW(tileKindAt(r, c - 1));
        const nRgt = isW(tileKindAt(r, c + 1));

        ctx.fillStyle = isElec ? '#0c4a6e' : (odd ? '#0ea5e9' : '#0284c7');
        ctx.fillRect(x, y, tw, th);
        // Subtle smooth submerged pebbles
        if ((sd % 3) === 0) {
          ctx.fillStyle = 'rgba(3, 105, 161, 0.55)';
          ctx.fillRect(x + (6 + (sd % 14)) * sx, y + (8 + ((sd * 5) % 12)) * sy, 5 * sx, 3.5 * sy);
        }
        // Animated diagonal sky-shimmer caustics
        const shim = ((now * 0.018 + c * 9 + r * 5) % 28);
        ctx.fillStyle = 'rgba(224, 242, 254, 0.34)';
        ctx.fillRect(x + (shim % 20) * sx, y + ((sd * 3) % 18 + 4) * sy, 9 * sx, 2 * sy);
        // Crisp shallow shoreline foam edges against grass
        ctx.fillStyle = '#bae6fd';
        if (!nTop) ctx.fillRect(x, y, tw, 2.5 * sy);
        if (!nBot) ctx.fillRect(x, y + th - 2.5 * sy, tw, 2.5 * sy);
        if (!nLft) ctx.fillRect(x, y, 2.5 * sx, th);
        if (!nRgt) ctx.fillRect(x + tw - 2.5 * sx, y, 2.5 * sx, th);
        if (isElec) {
          const spark = (Math.floor(now / 85) + c + r) % 2 === 0;
          ctx.fillStyle = spark ? '#fef08a' : '#38bdf8';
          ctx.fillRect(x + 4 * sx, y + 14 * sy, 10 * sx, 2.5 * sy);
          ctx.fillRect(x + 12 * sx, y + 11 * sy, 12 * sx, 2.5 * sy);
          glowLights.push({ x: (c + 0.5) * TILE_SIZE * sx, y: (r + 0.5) * TILE_SIZE * sy, r: 44 * Math.min(sx, sy), color: 'rgba(250, 204, 21, 0.22)' });
        }
      } else if (t.kind === 'magma') {
        // Authentic PMD Dark Crater animated molten lava with 4-way crater rim autotiling
        const nTop = tileKindAt(r - 1, c) === 'magma';
        const nBot = tileKindAt(r + 1, c) === 'magma';
        const nLft = tileKindAt(r, c - 1) === 'magma';
        const nRgt = tileKindAt(r, c + 1) === 'magma';
        if (isTileReady(lavaSheet)) {
          const rect = getDtefTileRect(nTop, nBot, nLft, nRgt, 6);
          ctx.drawImage(lavaSheet, rect.sx, rect.sy, 24, 24, x, y, tw, th);
        } else {
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(x, y, tw, th);
        }
        glowLights.push({ x: (c + 0.5) * TILE_SIZE * sx, y: (r + 0.5) * TILE_SIZE * sy, r: 54 * Math.min(sx, sy), color: 'rgba(249, 115, 22, 0.24)' });
      } else if (t.kind === 'sand') {
        if (hasDesertTiles) {
          ctx.drawImage(pmdTiles.desert, (12 + (sd % 4)) * 24, (sd % 2) * 24, 24, 24, x, y, tw, th);
        } else {
          ctx.fillStyle = odd ? '#d97706' : '#b45309';
          ctx.fillRect(x, y, tw, th);
        }
      } else if (t.kind === 'quicksand') {
        if (hasQuicksandTiles) {
          ctx.drawImage(pmdTiles.quicksand, (7 + ((sd + Math.floor(now / 300)) % 2)) * 24, 24, 24, 24, x, y, tw, th);
        } else {
          ctx.fillStyle = odd ? '#92400e' : '#78350f';
          ctx.fillRect(x, y, tw, th);
        }
      } else if (t.kind === 'glass') {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x, y, tw, th);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 4 * sx, y + 4 * sy, 10 * sx, 3 * sy);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x + 12 * sx, y + 18 * sy, 12 * sx, 3 * sy);
      } else if (t.kind === 'snow') {
        // NDS Dark Ice Mountain windswept snowfield floor
        if (hasIceTiles) {
          ctx.drawImage(pmdTiles.iceMountain, (12 + (sd % 4)) * 24, (sd % 2) * 24, 24, 24, x, y, tw, th);
        } else {
          ctx.fillStyle = odd ? '#94a3b8' : '#cbd5e1';
          ctx.fillRect(x, y, tw, th);
        }
      } else if (t.kind === 'ice') {
        // NDS Crystal Cave luminous turquoise frozen ice lake (4-way DTEF autotiling!)
        const nTop = tileKindAt(r - 1, c) === 'ice';
        const nBot = tileKindAt(r + 1, c) === 'ice';
        const nLft = tileKindAt(r, c - 1) === 'ice';
        const nRgt = tileKindAt(r, c + 1) === 'ice';
        if (hasCrystalTiles) {
          const rect = getDtefTileRect(nTop, nBot, nLft, nRgt, 6);
          ctx.drawImage(pmdTiles.crystalCave, rect.sx, rect.sy, 24, 24, x, y, tw, th);
          if ((Math.floor(now / 360) + r + c) % 5 === 0) {
            ctx.fillStyle = 'rgba(236, 254, 255, 0.45)';
            ctx.fillRect(x + 6 * sx, y + 6 * sy, 8 * sx, 2 * sy);
          }
        } else {
          ctx.fillStyle = odd ? '#67e8f9' : '#22d3ee';
          ctx.fillRect(x, y, tw, th);
        }
      } else if (t.kind === 'ruin_floor') {
        // Curated Centerpiece Floor: Mossy Flagstones / Basalt Ring / Snow Walkway / Sun Mosaic / Gothic Arcane Rug / Circuit Platform!
        if (isManor) {
          ctx.fillStyle = odd ? '#3b1548' : '#2e1039';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
          ctx.fillRect(x + 2 * sx, y + 2 * sy, tw - 4 * sx, th - 4 * sy);
        } else if (isVolt) {
          ctx.fillStyle = odd ? '#1e293b' : '#243247';
          ctx.fillRect(x, y, tw, th);
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 2 * sx, y + 2 * sy, tw - 4 * sx, th - 4 * sy);
        } else if (isDesert) {
          ctx.fillStyle = odd ? '#d97706' : '#b45309';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = 'rgba(254, 243, 199, 0.22)';
          ctx.fillRect(x + 3 * sx, y + 3 * sy, tw - 6 * sx, th - 6 * sy);
        } else if (isGlacial) {
          ctx.fillStyle = odd ? '#94a3b8' : '#cbd5e1';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
          ctx.fillRect(x + 2 * sx, y + 2 * sy, tw - 4 * sx, th - 4 * sy);
        } else if (isVerdant) {
          ctx.fillStyle = odd ? '#576b5e' : '#4a5c50';
          ctx.fillRect(x, y, tw, th);
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, tw - 2, th - 2);
        } else {
          ctx.fillStyle = odd ? '#2e222c' : '#261b25';
          ctx.fillRect(x, y, tw, th);
          ctx.strokeStyle = 'rgba(249, 115, 22, 0.22)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 1, y + 1, tw - 2, th - 2);
        }
      } else if (t.kind === 'bridge') {
        // Wooden Footbridge / Obsidian Arch / Metallic Catwalk!
        if (isVolt) {
          ctx.fillStyle = '#334155';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(x, y, tw, Math.max(2, 3 * sy));
          ctx.fillRect(x, y + th - Math.max(2, 3 * sy), tw, Math.max(2, 3 * sy));
          ctx.fillStyle = '#475569';
          for (let px = 4; px < 28; px += 8) ctx.fillRect(x + px * sx, y + 5 * sy, 4 * sx, th - 10 * sy);
        } else if (isVerdant) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = '#92400e';
          for (let px = 2; px < 30; px += 7) ctx.fillRect(x + px * sx, y + 2 * sy, 5 * sx, th - 4 * sy);
          ctx.fillStyle = '#451a03';
          ctx.fillRect(x, y, tw, Math.max(2, 3 * sy));
          ctx.fillRect(x, y + th - Math.max(2, 3 * sy), tw, Math.max(2, 3 * sy));
        } else {
          ctx.fillStyle = '#3b2434';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = '#523248';
          ctx.fillRect(x + 2 * sx, y + 3 * sy, tw - 4 * sx, th - 6 * sy);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(x, y, tw, Math.max(2, 2.5 * sy));
          ctx.fillRect(x, y + th - Math.max(2, 2.5 * sy), tw, Math.max(2, 2.5 * sy));
        }
      } else if (t.kind === 'manor_floor') {
        // Haunted Manor: Checkered Dark Wood & Violet Moonlight Stone
        ctx.fillStyle = odd ? '#1f1630' : '#171026';
        ctx.fillRect(x, y, tw, th);
        if ((sd % 5) === 0) {
          ctx.fillStyle = 'rgba(168, 85, 247, 0.12)';
          ctx.fillRect(x + 3 * sx, y + 3 * sy, tw - 6 * sx, th - 6 * sy);
        }
      } else if (t.kind === 'metal_floor') {
        // Volt Spire: Riveted Industrial Steel Decking
        ctx.fillStyle = odd ? '#1e293b' : '#172030';
        ctx.fillRect(x, y, tw, th);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.fillRect(x + 3 * sx, y + 3 * sy, 2.5 * sx, 2.5 * sy);
        ctx.fillRect(x + tw - 6 * sx, y + th - 6 * sy, 2.5 * sx, 2.5 * sy);
      } else if (t.kind === 'conduit') {
        // Volt Spire: Glowing Cyan-Yellow Energy Conduit Trench!
        ctx.fillStyle = '#082f49';
        ctx.fillRect(x, y, tw, th);
        const pulse = 0.55 + Math.sin(now * 0.008 + r * 0.7) * 0.35;
        ctx.fillStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
        ctx.fillRect(x + 6 * sx, y, tw - 12 * sx, th);
        ctx.fillStyle = `rgba(250, 204, 21, ${(pulse * 0.7).toFixed(2)})`;
        ctx.fillRect(x + 12 * sx, y, tw - 24 * sx, th);
      } else if (t.kind === 'rubble') {
        // Shattered boulder rubble using PMD Boulder Quarry stone tiles
        if (hasQuarryTiles) {
          ctx.drawImage(pmdTiles.quarry, (7 + (sd % 2)) * 24, 24, 24, 24, x, y, tw, th);
        } else {
          ctx.fillStyle = isVerdant ? '#27382e' : '#1b1824';
          ctx.fillRect(x, y, tw, th);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(x + 5 * sx, y + 7 * sy, 7 * sx, 6 * sy);
        }
      } else {
        // Obsidian Gorge: Authentic PMD Dark Crater volcanic basalt floor
        if (hasCraterTiles) {
          const bc = basaltCoords[sd % basaltCoords.length];
          ctx.drawImage(pmdTiles.crater, bc[0] * 24, bc[1] * 24, 24, 24, x, y, tw, th);
        } else {
          const basaltPalette = ['#231a22', '#1e161d', '#271d26', '#1a131a'];
          ctx.fillStyle = basaltPalette[(sd + (odd ? 0 : 1)) & 3];
          ctx.fillRect(x, y, tw, th);
        }
      }

      // 1a. Prominent 2.5D Kalos-Style Elevation Cliffs, Strata, Ramps & Deep Recessed Basins
      const el = t.elev || 0;
      const elevAt = (rr, cc) => (state.grid[rr] && state.grid[rr][cc]) ? (state.grid[rr][cc].elev || 0) : 0;
      if (el > 0) {
        // Warm sunlit plateau lift
        ctx.fillStyle = isGlacial ? 'rgba(224, 242, 254, 0.16)' : (isVerdant ? 'rgba(254, 249, 195, 0.11)' : 'rgba(251, 146, 60, 0.08)');
        ctx.fillRect(x, y, tw, th);

        const cliffTop   = isVerdant ? '#7c5534' : (isGlacial ? '#64748b' : (isManor ? '#4c1d95' : (isVolt ? '#475569' : (isDesert ? '#b45309' : '#57323c'))));
        const cliffMid   = isVerdant ? '#5c3c22' : (isGlacial ? '#475569' : (isManor ? '#3b0764' : (isVolt ? '#334155' : (isDesert ? '#92400e' : '#3d2029'))));
        const cliffDark  = isVerdant ? '#362010' : (isGlacial ? '#1e293b' : (isManor ? '#1e0536' : (isVolt ? '#0f172a' : (isDesert ? '#451a03' : '#1f0e14'))));
        const lipCol     = isVerdant ? '#4ade80' : (isGlacial ? '#e0f2fe' : (isManor ? '#c084fc' : (isVolt ? '#facc15' : (isDesert ? '#fbbf24' : '#f97316'))));
        const rimCol     = isVerdant ? '#bbf7d0' : (isGlacial ? '#f0f9ff' : (isManor ? '#e9d5ff' : (isVolt ? '#fef08a' : (isDesert ? '#fde68a' : '#fdba74'))));

        // Crisp sunlit north & west plateau edges
        if (elevAt(r - 1, c) < el) {
          ctx.fillStyle = rimCol;
          ctx.globalAlpha = 0.65;
          ctx.fillRect(x, y, tw, Math.max(2, 3 * sy));
          ctx.globalAlpha = 1;
        }
        if (elevAt(r, c - 1) < el) {
          ctx.fillStyle = rimCol;
          ctx.globalAlpha = 0.45;
          ctx.fillRect(x, y, Math.max(2, 3 * sx), th);
          ctx.globalAlpha = 1;
        }
        // Darkened east cliff bevel + east drop shadow
        if (elevAt(r, c + 1) < el) {
          const ew = Math.max(3, Math.round(5 * sx));
          ctx.fillStyle = cliffDark;
          ctx.fillRect(x + tw - ew, y, ew, th);
          ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
          ctx.fillRect(x + tw, y + 3 * sy, Math.round(6 * sx), th);
        }
        // Monumental south-facing 2.5D rock cliff wall with strata & cast shadow!
        if (elevAt(r + 1, c) < el) {
          const wallH = Math.round(18 * sy);
          const wy = y + th - wallH;
          // Overhanging grass/snow/magma lip
          ctx.fillStyle = lipCol;
          ctx.fillRect(x, wy - Math.round(2 * sy), tw, Math.round(4 * sy));
          // 3-tone stratified cliff rock face
          ctx.fillStyle = cliffTop;
          ctx.fillRect(x, wy + Math.round(2 * sy), tw, Math.round(5 * sy));
          ctx.fillStyle = cliffMid;
          ctx.fillRect(x, wy + Math.round(7 * sy), tw, Math.round(6 * sy));
          ctx.fillStyle = cliffDark;
          ctx.fillRect(x, y + th - Math.round(5 * sy), tw, Math.round(5 * sy));
          // Vertical pixel crag seams
          ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
          const cragX = x + ((sd * 7) % 20 + 4) * sx;
          ctx.fillRect(cragX, wy + Math.round(3 * sy), Math.max(2, 2 * sx), wallH - Math.round(5 * sy));
          // Soft layered cast drop shadow on lower ground
          ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
          ctx.fillRect(x, y + th, tw, Math.round(6 * sy));
          ctx.fillStyle = 'rgba(2, 6, 23, 0.18)';
          ctx.fillRect(x, y + th + Math.round(6 * sy), tw, Math.round(6 * sy));
        }
        if (t.ramp) {
          // Sculpted Kalos hillside stepped ramp
          ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
          ctx.fillRect(x + 2 * sx, y + 2 * sy, tw - 4 * sx, th - 4 * sy);
          ctx.fillStyle = isGlacial ? '#bae6fd' : '#fde68a';
          ctx.fillRect(x + 4 * sx, y + 4 * sy, tw - 8 * sx, 4 * sy);
          ctx.fillRect(x + 4 * sx, y + 12 * sy, tw - 8 * sx, 4 * sy);
          ctx.fillRect(x + 4 * sx, y + 20 * sy, tw - 8 * sx, 4 * sy);
        }
      } else if (el < 0) {
        // Deep sunken depression basin with recessed inner canyon walls & ambient occlusion
        ctx.fillStyle = 'rgba(2, 6, 23, 0.30)';
        ctx.fillRect(x, y, tw, th);
        const innerWall = isVerdant ? '#3b2616' : (isGlacial ? '#1e293b' : '#241018');
        if (elevAt(r - 1, c) > el) {
          const ih = Math.round(12 * sy);
          ctx.fillStyle = innerWall;
          ctx.fillRect(x, y, tw, ih);
          ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
          ctx.fillRect(x, y + ih, tw, Math.round(6 * sy));
        }
        if (elevAt(r, c - 1) > el) {
          ctx.fillStyle = 'rgba(2, 6, 23, 0.48)';
          ctx.fillRect(x, y, Math.round(7 * sx), th);
        }
        if (elevAt(r, c + 1) > el) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.fillRect(x + tw - Math.round(3 * sx), y, Math.round(3 * sx), th);
        }
        if (elevAt(r + 1, c) > el) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fillRect(x, y + th - Math.round(3 * sy), tw, Math.round(3 * sy));
        }
      }
    }
  }

  // 1a-2. Curated Mockup-Matched Centerpiece Mosaics, Haunted Candelabras & Purple Manor Moonlight Tint!
  if (state.landmarks && state.landmarks.length > 0) {
    state.landmarks.forEach(lm => {
      if (lm.kind === 'center_ring') {
        const lx = lm.x * sx, ly = lm.y * sy, rx = lm.rx * 0.84 * sx, ry = lm.ry * 0.84 * sy;
        const sc = Math.min(sx, sy);
        ctx.save();
        if (isDesert) {
          // Sunscorched Dunes: 8-Ray Golden Sun-Carved Temple Mosaic!
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
          ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(lx + Math.cos(a - 0.14) * rx * 0.3, ly + Math.sin(a - 0.14) * ry * 0.3);
            ctx.lineTo(lx + Math.cos(a) * rx * 0.92, ly + Math.sin(a) * ry * 0.92);
            ctx.lineTo(lx + Math.cos(a + 0.14) * rx * 0.3, ly + Math.sin(a + 0.14) * ry * 0.3);
            ctx.closePath(); ctx.fill();
          }
          ctx.beginPath(); ctx.ellipse(lx, ly, rx * 0.28, ry * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (isVolt) {
          // Volt Spire: Glowing Cyan-Yellow Power Plant Circuit Inlays!
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
          ctx.lineWidth = 3.2 * sc;
          ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
          ctx.lineWidth = 2 * sc;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(lx + Math.cos(a) * rx * 0.28, ly + Math.sin(a) * ry * 0.28);
            ctx.lineTo(lx + Math.cos(a) * rx * 0.96, ly + Math.sin(a) * ry * 0.96);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.beginPath(); ctx.ellipse(lx, ly, rx * 0.28, ry * 0.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        } else if (isManor) {
          // Haunted Manor: Ornate Crimson-Violet Arcane Rug & Gold Trim!
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.58)';
          ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.65)';
          ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.ellipse(lx, ly, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(lx, ly - ry * 0.62); ctx.lineTo(lx + rx * 0.62, ly);
          ctx.lineTo(lx, ly + ry * 0.62); ctx.lineTo(lx - rx * 0.62, ly);
          ctx.closePath(); ctx.stroke();
        } else if (isGlacial) {
          // Glacial Cavern: Mirror-Smooth Ice Specular Glint Streaks + Frosted Stone Rim!
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
          ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
          ctx.lineWidth = 4 * sc;
          ctx.beginPath();
          ctx.moveTo(lx - rx * 0.45, ly - ry * 0.25); ctx.lineTo(lx - rx * 0.1, ly + ry * 0.22);
          ctx.moveTo(lx + rx * 0.1, ly - ry * 0.32); ctx.lineTo(lx + rx * 0.42, ly + ry * 0.15);
          ctx.stroke();
        } else {
          // Verdant Plains (Pokéball Battle Ring) & Obsidian Gorge (Basalt Caldera Ring)!
          ctx.strokeStyle = isVerdant ? 'rgba(187, 247, 208, 0.52)' : 'rgba(251, 146, 60, 0.58)';
          ctx.lineWidth = 3.2 * sc;
          ctx.beginPath(); ctx.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(lx - rx, ly); ctx.lineTo(lx - rx * 0.28, ly);
          ctx.moveTo(lx + rx * 0.28, ly); ctx.lineTo(lx + rx, ly);
          ctx.stroke();
          ctx.beginPath(); ctx.ellipse(lx, ly, rx * 0.28, ry * 0.28, 0, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      } else if (lm.kind === 'candelabra') {
        const fx = lm.x * sx, fy = lm.y * sy;
        const flick = 1 + Math.sin(now * 0.015 + lm.x) * 0.16;
        ctx.save();
        ctx.fillStyle = '#c084fc';
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(fx, fy, 6.5 * flick * Math.min(sx, sy), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.2 * flick * Math.min(sx, sy), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
  }
  if (isManor) {
    ctx.save();
    ctx.fillStyle = 'rgba(88, 28, 135, 0.16)';
    ctx.fillRect(minC * TILE_SIZE * sx, minR * TILE_SIZE * sy, (maxC - minC + 1) * TILE_SIZE * sx, (maxR - minR + 1) * TILE_SIZE * sy);
    ctx.restore();
  }

  // 1b. Sea of Stars Sanctuary Details: Center Solstice Emblem, Floor Runestones, Perimeter Braziers & Dappled Sunlight!
  ctx.save();
  const scSoS = Math.min(sx, sy);
  if (isVerdant) {
    // Inner mossy stone border drop shadow onto the grass
    const bx0 = 2 * TILE_SIZE * sx, by0 = 2 * TILE_SIZE * sy;
    const bw0 = (GRID_COLS - 4) * TILE_SIZE * sx, bh0 = (GRID_ROWS - 4) * TILE_SIZE * sy;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.38)';
    ctx.lineWidth = 5 * scSoS;
    ctx.strokeRect(bx0, by0, bw0, bh0);

    // Sun-Baked Center Flagstone Solstice Ring Mosaic
    const pcx = state.worldW * 0.5 * sx, pcy = state.worldH * 0.5 * sy;
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.42)';
    ctx.lineWidth = 2.4 * scSoS;
    ctx.beginPath(); ctx.ellipse(pcx, pcy, 138 * sx, 98 * sy, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1.6 * scSoS;
    ctx.beginPath(); ctx.ellipse(pcx, pcy, 54 * sx, 38 * sy, 0, 0, Math.PI * 2); ctx.stroke();

    // Organic Sunken Stone-Rimmed Reflecting Basins (Sea of Stars style — zero square edges!)
    if (state.reflectingPools && state.reflectingPools.length > 0) {
      state.reflectingPools.forEach(rp => {
        const px = rp.x * sx, py = rp.y * sy;
        const rx = rp.rx * sx, ry = rp.ry * sy;
        // Mossy limestone outer lip
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.ellipse(px, py + 2 * scSoS, rx + 7 * scSoS, ry + 6 * scSoS, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.ellipse(px, py, rx + 5 * scSoS, ry + 4 * scSoS, 0, 0, Math.PI * 2); ctx.fill();
        // Translucent sunlit cerulean basin gradient
        const pGrad = ctx.createRadialGradient(px - rx * 0.18, py - ry * 0.18, rx * 0.08, px, py, rx);
        if (rp.electrified > 0) {
          pGrad.addColorStop(0, '#38bdf8');
          pGrad.addColorStop(0.7, '#0284c7');
          pGrad.addColorStop(1, '#0c4a6e');
        } else {
          pGrad.addColorStop(0, '#38bdf8');
          pGrad.addColorStop(0.62, '#0ea5e9');
          pGrad.addColorStop(1, '#0369a1');
        }
        ctx.fillStyle = pGrad;
        ctx.beginPath(); ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
        // Subtle submerged river pebbles
        ctx.fillStyle = 'rgba(12, 74, 110, 0.38)';
        ctx.beginPath(); ctx.ellipse(px - rx * 0.32, py + ry * 0.18, 8 * scSoS, 4.5 * scSoS, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(px + rx * 0.26, py - ry * 0.22, 6 * scSoS, 3.5 * scSoS, -0.3, 0, Math.PI * 2); ctx.fill();
        // Soft animated sky-shimmer caustic arcs
        const shimOff = Math.sin(now * 0.0022 + rp.x) * 8 * scSoS;
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
        ctx.lineWidth = 2.0 * scSoS;
        ctx.beginPath();
        ctx.ellipse(px - rx * 0.16 + shimOff, py - ry * 0.24, rx * 0.34, ry * 0.14, -0.18, Math.PI * 1.05, Math.PI * 1.85);
        ctx.stroke();
        // Crisp shallow shoreline highlight
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.lineWidth = 1.6 * scSoS;
        ctx.beginPath(); ctx.ellipse(px, py, rx - 1.5 * scSoS, ry - 1.5 * scSoS, 0, 0, Math.PI * 2); ctx.stroke();
        if (rp.electrified > 0) {
          ctx.strokeStyle = Math.floor(now / 70) % 2 === 0 ? '#fef08a' : '#7dd3fc';
          ctx.lineWidth = 2.2 * scSoS;
          ctx.beginPath();
          ctx.moveTo(px - rx * 0.5, py); ctx.lineTo(px - rx * 0.1, py - ry * 0.3); ctx.lineTo(px + rx * 0.2, py + ry * 0.2); ctx.lineTo(px + rx * 0.55, py - ry * 0.1);
          ctx.stroke();
        }
      });
    }

    // Organic Elemental Ground Decals (Soft water pools & subtle scorch rings — zero blocky square tiles!)
    if (state.groundDecals && state.groundDecals.length > 0) {
      state.groundDecals.forEach(dec => {
        const alpha = Math.min(1, dec.life / Math.min(1.4, dec.maxLife));
        const dx = dec.x * sx, dy = dec.y * sy;
        const dr = dec.r * scSoS;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(dec.rot * 0.35);
        if (dec.kind === 'water') {
          // Translucent multi-lobed cerulean water pool (grass subtly shows through!)
          ctx.globalAlpha = 0.36 * alpha;
          ctx.fillStyle = dec.electrified > 0 ? '#0284c7' : '#0ea5e9';
          ctx.beginPath();
          ctx.ellipse(0, 0, dr, dr * 0.64, 0, 0, Math.PI * 2);
          ctx.ellipse(dr * 0.38, dr * 0.12, dr * 0.52, dr * 0.34, 0.25, 0, Math.PI * 2);
          ctx.ellipse(-dr * 0.35, -dr * 0.08, dr * 0.48, dr * 0.32, -0.2, 0, Math.PI * 2);
          ctx.fill();
          // Crisp 2-tone foam rim & animated ripple
          ctx.globalAlpha = 0.50 * alpha;
          ctx.strokeStyle = dec.electrified > 0 ? '#fef08a' : '#bae6fd';
          ctx.lineWidth = 1.6 * scSoS;
          ctx.beginPath(); ctx.ellipse(0, 0, dr * 0.92, dr * 0.58, 0, 0, Math.PI * 2); ctx.stroke();
          const rip = ((now * 0.0016 + dec.seed) % 1);
          ctx.globalAlpha = 0.32 * alpha * (1 - rip);
          ctx.strokeStyle = '#f0f9ff';
          ctx.lineWidth = 1.2 * scSoS;
          ctx.beginPath(); ctx.ellipse(0, 0, dr * (0.25 + rip * 0.58), dr * (0.16 + rip * 0.36), 0, 0, Math.PI * 2); ctx.stroke();
        } else if (dec.kind === 'scorch') {
          // Soft radial charred earth scorch ring + subtle glowing ember hairline cracks (no noisy square flames!)
          ctx.globalAlpha = 0.44 * alpha;
          const sGrad = ctx.createRadialGradient(0, 0, dr * 0.1, 0, 0, dr);
          sGrad.addColorStop(0, '#1c120d');
          sGrad.addColorStop(0.68, 'rgba(41, 24, 16, 0.72)');
          sGrad.addColorStop(1, 'rgba(41, 24, 16, 0)');
          ctx.fillStyle = sGrad;
          ctx.beginPath(); ctx.ellipse(0, 0, dr, dr * 0.66, 0, 0, Math.PI * 2); ctx.fill();
          // Glowing ember cracks
          const emberPulse = 0.55 + 0.45 * Math.sin(now * 0.008 + dec.seed);
          ctx.globalAlpha = 0.55 * alpha * emberPulse;
          ctx.strokeStyle = '#fb923c';
          ctx.lineWidth = 1.4 * scSoS;
          ctx.beginPath();
          ctx.moveTo(-dr * 0.38, -dr * 0.06); ctx.lineTo(0, dr * 0.04); ctx.lineTo(dr * 0.34, -dr * 0.10);
          ctx.moveTo(0, dr * 0.04); ctx.lineTo(dr * 0.14, dr * 0.24);
          ctx.stroke();
        }
        ctx.restore();
      });
    }

    // Ancient Mossy Floor Runestones (Flat Solstice Pads)
    if (state.runestones && state.runestones.length > 0) {
      state.runestones.forEach(rs => {
        const rx = rs.x * sx, ry = rs.y * sy, rr = rs.r * scSoS;
        const active = rs.timer > 0;
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.ellipse(rx, ry, rr, rr * 0.78, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.ellipse(rx, ry - 1 * scSoS, rr * 0.84, rr * 0.64, 0, 0, Math.PI * 2); ctx.fill();
        // Carved solstice rune glyph (glows when elementally activated!)
        ctx.strokeStyle = active ? rs.color : 'rgba(203, 213, 225, 0.65)';
        ctx.lineWidth = (active ? 3 : 1.8) * scSoS;
        ctx.beginPath(); ctx.ellipse(rx, ry, rr * 0.55, rr * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(rx - rr * 0.45, ry); ctx.lineTo(rx + rr * 0.45, ry);
        ctx.moveTo(rx, ry - rr * 0.34); ctx.lineTo(rx, ry + rr * 0.34);
        ctx.stroke();
        if (active) {
          glowLights.push({ x: rx, y: ry, r: 62 * scSoS, color: rs.chargeType === 'PSYCHIC' ? 'rgba(232, 121, 249, 0.25)' : (rs.chargeType === 'WATER' ? 'rgba(56, 189, 248, 0.25)' : 'rgba(249, 115, 22, 0.25)') });
        }
      });
    }

    // 4 Perimeter Ancient Stone Braziers (flare with Signature element!)
    if (state.braziers && state.braziers.length > 0) {
      state.braziers.forEach(bz => {
        const fx = bz.x * sx, fy = bz.y * sy;
        const flare = bz.flareTimer > 0 ? (1.45 + Math.sin(now * 0.025) * 0.22) : (0.95 + Math.sin(now * 0.012 + bz.x) * 0.12);
        // Stone pedestal basin
        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.arc(fx, fy, 15 * scSoS, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.arc(fx, fy - 1 * scSoS, 11 * scSoS, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath(); ctx.arc(fx, fy - 1 * scSoS, 7.5 * scSoS, 0, Math.PI * 2); ctx.fill();
        // Animated elemental flame
        ctx.fillStyle = bz.color || '#f97316';
        ctx.beginPath(); ctx.arc(fx, fy - 3 * scSoS, 7.5 * flare * scSoS, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(fx, fy - 4 * scSoS, 4 * flare * scSoS, 0, Math.PI * 2); ctx.fill();
        glowLights.push({ x: fx, y: fy, r: (bz.flareTimer > 0 ? 92 : 52) * scSoS, color: bz.type === 'WATER' ? 'rgba(56, 189, 248, 0.22)' : (bz.type === 'PSYCHIC' ? 'rgba(232, 121, 249, 0.22)' : 'rgba(251, 146, 60, 0.20)') });
      });
    }

    // Subtle Sea of Stars Dappled Diagonal Sunlight Bands (rendered UNDER telegraphs & fighters!)
    const sunDrift = (now * 0.008) % (state.worldW * sx);
    ctx.fillStyle = 'rgba(254, 249, 195, 0.065)';
    for (let b = -1; b < 4; b++) {
      const bandX = b * 360 * sx + (sunDrift * 0.15) % (360 * sx);
      ctx.beginPath();
      ctx.moveTo(bandX, 0);
      ctx.lineTo(bandX + 125 * sx, 0);
      ctx.lineTo(bandX - 95 * sx, state.worldH * sy);
      ctx.lineTo(bandX - 220 * sx, state.worldH * sy);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Rugged volcanic canyon rim along world edges
    ctx.fillStyle = 'rgba(13, 8, 16, 0.86)';
    ctx.fillRect(0, 0, state.worldW * sx, 24 * sy);
    ctx.fillRect(0, (state.worldH - 24) * sy, state.worldW * sx, 24 * sy);
    ctx.fillRect(0, 0, 24 * sx, state.worldH * sy);
    ctx.fillRect((state.worldW - 24) * sx, 0, 24 * sx, state.worldH * sy);
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.30)';
    ctx.lineWidth = Math.max(2, 2.5 * Math.min(sx, sy));
    ctx.strokeRect(24 * sx, 24 * sy, (state.worldW - 48) * sx, (state.worldH - 48) * sy);
  }
  ctx.restore();

  // 1d. Dynamic Elemental Ground Glow Pools (Additive)
  if (glowLights.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    glowLights.forEach(gl => {
      const grad = ctx.createRadialGradient(gl.x, gl.y, 2, gl.x, gl.y, gl.r);
      grad.addColorStop(0, gl.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gl.x, gl.y, gl.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // 2. Lingering Toxic Pools (Bubbling Sludge)
  state.hazards.forEach(hz => {
    ctx.save();
    ctx.globalAlpha = Math.min(0.75, hz.life * 0.5);
    ctx.fillStyle = '#581c87';
    ctx.beginPath();
    ctx.ellipse(hz.x * sx, hz.y * sy, hz.radius * sx, hz.radius * 0.6 * sy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7e22ce';
    ctx.beginPath();
    ctx.ellipse(hz.x * sx, hz.y * sy, hz.radius * 0.72 * sx, hz.radius * 0.42 * sy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Bubbling toxic blisters
    const bub = Math.sin(now * 0.008 + hz.x) * 3;
    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc((hz.x - 10) * sx, (hz.y - 3 + bub) * sy, 3.5 * Math.min(sx, sy), 0, Math.PI * 2);
    ctx.arc((hz.x + 12) * sx, (hz.y + 4 - bub) * sy, 2.8 * Math.min(sx, sy), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 2b. Telegraphed Magma Vents (Obsidian Gorge)
  (state.vents || []).forEach(v => {
    const vx = v.x * sx, vy = v.y * sy, vr = v.r * Math.min(sx, sy);
    ctx.save();
    ctx.fillStyle = v.cd > 0 ? '#1c1917' : '#7c2d12';
    ctx.beginPath();
    ctx.ellipse(vx, vy, vr, vr * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = v.cd > 0 ? '#44403c' : '#f97316';
    ctx.beginPath();
    ctx.ellipse(vx, vy, vr * 0.55, vr * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    if (v.telegraph > 0) {
      const pulse = 1 + Math.sin(now * 0.03) * 0.14;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(vx, vy, 108 * pulse * Math.min(sx, sy), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(249, 115, 22, 0.22)';
      ctx.fill();
    }
    ctx.restore();
  });

  // 3. Destructible PMD Boulders, Obsidian Monoliths & Beam-Reflecting Crystal Pillars
  const hasBoulderImg = isTileReady(pmdTiles.boulder);
  const hasObsidianImg = isTileReady(pmdTiles.obsidianRock);
  state.rocks.forEach(rk => {
    if (Math.abs(rk.x - camX) > viewHalfW + 80 || Math.abs(rk.y - camY) > viewHalfH + 80) return;
    const rx = rk.x * sx;
    const ry = rk.y * sy;
    const rr = rk.r * Math.min(sx, sy);
    const isObs = rk.kind === 'obsidian';
    const isCry = rk.kind === 'crystal';
    const isManorPil = rk.kind === 'manor_pillar';
    const isTesla = rk.kind === 'tesla_pylon';
    const isObelisk = rk.kind === 'obelisk';
    const isTallPillar = isCry || isManorPil || isTesla || isObelisk;
    const fighterBehind = isTallPillar && [activePlayer(), activeEnemy()].some(f => f && f.hp > 0 && f.y < rk.y + 8 && Math.hypot(f.x - rk.x, f.y - (rk.y - rk.r * 0.6)) < rk.r * 2.1);
    ctx.save();
    if (fighterBehind) ctx.globalAlpha = 0.40;
    // Soft layered ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(rx + rr * 0.18, ry + rr * 0.56, rr * 1.12, rr * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();

    if (isTesla) {
      // Volt Spire: Metallic Copper-Cyan Tesla Coil Pylon!
      ctx.fillStyle = '#334155';
      ctx.fillRect(rx - rr * 0.65, ry - rr * 0.9, rr * 1.3, rr * 1.45);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(rx - rr * 0.78, ry - rr * 0.45, rr * 1.56, rr * 0.24);
      ctx.fillRect(rx - rr * 0.78, ry + rr * 0.02, rr * 1.56, rr * 0.24);
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(rx, ry - rr * 0.95, rr * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (isManorPil) {
      // Haunted Manor: Ornate Gothic Stone Pillar with Violet Glow!
      ctx.fillStyle = '#3b2b54';
      ctx.fillRect(rx - rr * 0.68, ry - rr * 1.05, rr * 1.36, rr * 1.6);
      ctx.fillStyle = '#581c87';
      ctx.fillRect(rx - rr * 0.82, ry - rr * 1.12, rr * 1.64, rr * 0.28);
      ctx.fillRect(rx - rr * 0.82, ry + rr * 0.32, rr * 1.64, rr * 0.28);
    } else if (isObelisk) {
      // Sunscorched Dunes: Carved Golden Sandstone Obelisk!
      ctx.fillStyle = '#b45309';
      ctx.fillRect(rx - rr * 0.58, ry - rr * 1.1, rr * 1.16, rr * 1.65);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.moveTo(rx, ry - rr * 1.5);
      ctx.lineTo(rx - rr * 0.58, ry - rr * 1.1);
      ctx.lineTo(rx + rr * 0.58, ry - rr * 1.1);
      ctx.closePath();
      ctx.fill();
    } else if (isCry && hasCrystalTiles) {
      // NDS Crystal Cave glowing beam-reflecting crystal cluster!
      const sz = rr * 2.55;
      ctx.filter = 'drop-shadow(0 0 8px #38bdf8)';
      ctx.drawImage(pmdTiles.crystalCave, 0, 5 * 24, 48, 48, Math.round(rx - sz * 0.5), Math.round(ry - sz * 0.62), Math.round(sz), Math.round(sz));
      ctx.filter = 'none';
    } else if (isObs && hasObsidianImg) {
      // Authentic PMD Stone Edge dark obsidian monolith (frame 17 of 32x32 strip)
      const sz = rr * 2.55;
      ctx.drawImage(pmdTiles.obsidianRock, 17 * 32, 0, 32, 32, Math.round(rx - sz * 0.5), Math.round(ry - sz * 0.62), Math.round(sz), Math.round(sz));
    } else if (!isObs && hasBoulderImg) {
      // Phase 7: Harmonize boulder colors to match each arena's palette!
      const frameX = isVerdant ? 0 : 32;
      const sz = rr * 2.35;
      if (isGlacial) ctx.filter = 'hue-rotate(175deg) saturate(0.65) brightness(1.05)';
      else if (!isVerdant) ctx.filter = 'saturate(0.75) brightness(0.72) contrast(1.15)';
      ctx.drawImage(pmdTiles.boulder, frameX, 0, 32, 32, Math.round(rx - sz * 0.5), Math.round(ry - sz * 0.56), Math.round(sz), Math.round(sz));
      ctx.filter = 'none';
    } else if (isObs) {
      ctx.fillStyle = '#1e1b4b';
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Progressive damage fracture cracks
    if (rk.hp < rk.maxHp * 0.7) {
      ctx.strokeStyle = isObs ? '#fb923c' : '#0f172a';
      ctx.lineWidth = Math.max(1.8, 2.2 * Math.min(sx, sy));
      ctx.beginPath();
      ctx.moveTo(rx - rr * 0.42, ry - rr * 0.48);
      ctx.lineTo(rx - rr * 0.05, ry - rr * 0.04);
      ctx.lineTo(rx + rr * 0.38, ry + rr * 0.28);
      if (rk.hp < rk.maxHp * 0.38) {
        ctx.moveTo(rx - rr * 0.05, ry - rr * 0.04);
        ctx.lineTo(rx - rr * 0.35, ry + rr * 0.36);
        ctx.moveTo(rx + rr * 0.3, ry - rr * 0.52);
        ctx.lineTo(rx + rr * 0.08, ry - rr * 0.12);
      }
      ctx.stroke();
    }
    // Magnetized electric aura + animated arcs
    if (rk.magnetized > 0) {
      const magGrad = ctx.createRadialGradient(rx, ry, rr * 0.3, rx, ry, rr * 1.55);
      magGrad.addColorStop(0, 'rgba(250, 204, 21, 0.38)');
      magGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = magGrad;
      ctx.beginPath();
      ctx.arc(rx, ry, rr * 1.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = (Math.floor(now / 80) % 2 === 0) ? '#fde047' : '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2 + now * 0.008;
        const px1 = rx + Math.cos(ang) * rr * 1.15;
        const py1 = ry + Math.sin(ang) * rr * 1.05;
        if (a === 0) ctx.moveTo(px1, py1);
        else ctx.lineTo(px1, py1);
      }
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  });

  // 4. Draco Meteor Reticles
  state.meteors.forEach(mt => {
    const ratio = 1 - (mt.delay / mt.maxDelay);
    ctx.save();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(mt.x * sx, mt.y * sy, mt.radius * Math.min(sx, sy), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
    ctx.beginPath();
    ctx.arc(mt.x * sx, mt.y * sy, mt.radius * ratio * Math.min(sx, sy), 0, Math.PI * 2);
    ctx.fill();
    const dropY = mt.y - (1 - ratio) * 260;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(mt.x * sx, dropY * sy, 14 * Math.min(sx, sy), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // 4b. PMD Tree Shadows, Solid Trunks & Fallen Timber Logs (Layer 1 — Under Fighters)
  const hasTreeImg = isTileReady(pmdTiles.treeOak);
  const hasStumpImg = isTileReady(pmdTiles.stump);
  const hasLogsImg = isTileReady(pmdTiles.logs);
  state.trees.forEach(tr => {
    if (Math.abs(tr.x - camX) > viewHalfW + 90 || Math.abs(tr.y - camY) > viewHalfH + 90) return;
    const tx = tr.x * sx;
    const ty = tr.y * sy;
    const sc = Math.min(sx, sy);
    ctx.save();
    if (tr.fallen) {
      if (hasStumpImg) {
        const stSz = 26 * sc;
        if (tr.burning > 0 || tr.kind === 'charred') ctx.filter = 'brightness(0.45) sepia(0.6)';
        ctx.drawImage(pmdTiles.stump, 0, 0, 16, 16, Math.round(tx - stSz * 0.5), Math.round(ty - stSz * 0.55), Math.round(stSz), Math.round(stSz));
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(tx - 10 * sc, ty - 7 * sc, 20 * sc, 14 * sc);
      }
      if (tr.logTimer > 0) {
        ctx.globalAlpha = Math.min(1, tr.logTimer * 0.5);
        ctx.translate(tx, ty);
        ctx.rotate(tr.fallAngle);
        if (hasLogsImg) {
          if (tr.burning > 0) ctx.filter = 'sepia(1) saturate(3) hue-rotate(-25deg)';
          ctx.drawImage(pmdTiles.logs, 0, 0, 40, 40, Math.round(10 * sc), Math.round(-20 * sc), Math.round(46 * sc), Math.round(40 * sc));
        } else {
          ctx.fillStyle = tr.burning > 0 ? '#7c2d12' : '#573118';
          ctx.fillRect(10 * sc, -9 * sc, 46 * sc, 14 * sc);
        }
      }
    } else {
      // Soft canopy shadow on meadow/basalt floor
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.ellipse(tx + 4 * sc, ty + 6 * sc, tr.canopyR * 0.96 * sc, tr.canopyR * 0.44 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      if (hasTreeImg) {
        // Bottom trunk slice (rows 56..80 of 80x80 PMD Tree_Town) harmonized to arena palette
        const treeW = tr.canopyR * 2.55 * sc;
        const trunkH = treeW * (24 / 80);
        if (tr.kind === 'charred') ctx.filter = 'grayscale(0.9) brightness(0.45) contrast(1.25)';
        else if (isGlacial) ctx.filter = 'hue-rotate(155deg) saturate(0.55) brightness(1.02)';
        ctx.drawImage(pmdTiles.treeOak, 0, 56, 80, 24, Math.round(tx - treeW * 0.5), Math.round(ty - trunkH + 10 * sc), Math.round(treeW), Math.round(trunkH));
        ctx.filter = 'none';
      } else {
        ctx.fillStyle = tr.kind === 'charred' ? '#292524' : '#451a03';
        ctx.fillRect(tx - 10 * sc, ty - 24 * sc, 20 * sc, 30 * sc);
      }
    }
    ctx.restore();
  });

  // 4c. Speed-Scaled Dash Elemental Afterimages
  state.afterimages.forEach(ai => {
    const ratio = Math.max(0, ai.life / ai.maxLife);
    const ax = ai.x * sx;
    const ay = ai.y * sy;
    const sc = Math.min(sx, sy);
    ctx.save();
    ctx.globalAlpha = ratio * 0.58;
    const cache = pmdCache[ai.dex];
    const anim = cache && cache.anims && (cache.anims[ai.animState] || cache.anims.Walk || cache.anims.Idle);
    if (state.usePmdSprites && anim && anim.img.complete && anim.img.naturalWidth > 0) {
      const row = anim.rows >= 8 ? angleToPmdRow(ai.faceAngle) : 0;
      const dw = anim.fw * 2.25 * sc;
      const dh = anim.fh * 2.25 * sc;
      ctx.imageSmoothingEnabled = false;
      ctx.filter = `drop-shadow(0 0 8px ${ai.color}) brightness(1.6) saturate(1.8)`;
      ctx.drawImage(
        anim.img, 0, row * anim.fh, anim.fw, anim.fh,
        Math.round(ax - dw / 2), Math.round((ai.y - 20) * sy - dh / 2),
        Math.round(dw), Math.round(dh)
      );
    } else {
      // Crisp elemental pixel-dash ghost silhouette
      ctx.fillStyle = ai.color;
      ctx.shadowColor = ai.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(ax, ay - 18 * sc, 20 * sc * (0.7 + ratio * 0.3), 24 * sc * (0.7 + ratio * 0.3), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // 4d. Terrain Revamp: Wind Slipstream Lanes, Water Ripples, Sideline Trainers & Wild Ambient Pokémon!
  if (state.windLanes && state.windLanes.length > 0) {
    ctx.save();
    state.windLanes.forEach(wl => {
      if (Math.abs(wl.x - camX) > viewHalfW + 220 || Math.abs(wl.y - camY) > viewHalfH + 220) return;
      ctx.save();
      ctx.translate(wl.x * sx, wl.y * sy);
      ctx.rotate(wl.ang);
      const halfL = (wl.len * 0.5) * sx;
      const halfW = (wl.w * 0.5) * sy;
      ctx.fillStyle = 'rgba(103, 232, 249, 0.08)';
      ctx.fillRect(-halfL, -halfW, halfL * 2, halfW * 2);
      ctx.strokeStyle = 'rgba(165, 243, 252, 0.42)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const prog = ((now * 0.0016 + i * 0.25 + wl.phase) % 1);
        const rx = -halfL + prog * halfL * 2;
        const ry = (i - 1.5) * (halfW * 0.45);
        ctx.beginPath();
        ctx.moveTo(rx - 18 * sx, ry);
        ctx.lineTo(rx + 18 * sx, ry);
        ctx.stroke();
      }
      ctx.restore();
    });
    ctx.restore();
  }

  if (state.footprints && state.footprints.length > 0) {
    ctx.save();
    state.footprints.forEach(fp => {
      const a = Math.max(0, fp.life / fp.maxLife);
      ctx.globalAlpha = a * 0.75;
      ctx.fillStyle = fp.color;
      ctx.beginPath();
      ctx.ellipse(fp.x * sx, fp.y * sy, 4.2 * sx, 2.4 * sy, fp.ang || 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  if (state.ripples && state.ripples.length > 0) {
    ctx.save();
    state.ripples.forEach(rp => {
      const ratio = 1 - rp.life / rp.maxLife;
      ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - ratio) * 0.65).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(rp.x * sx, rp.y * sy, (8 + ratio * 24) * sx, (4 + ratio * 11) * sy, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  // Sideline Trainers on Elevated Viewing Platforms (+ Cheering Bench Spectators in 3v3/6v6!)
  if (state.sidelineTrainers && state.sidelineTrainers.length > 0) {
    state.sidelineTrainers.forEach(st => {
      if (Math.abs(st.x - camX) > viewHalfW + 140 || Math.abs(st.y - camY) > viewHalfH + 140) return;
      const tx = st.x * sx, ty = st.y * sy, sc = Math.min(sx, sy);
      ctx.save();
      // Biome-matched elevated spectator balcony deck (matches all 6 arena mockups!)
      const deckFill = isVerdant ? '#78350f' : (isDesert ? '#b45309' : (isGlacial ? '#334155' : (isManor ? '#3b0764' : (isVolt ? '#1e293b' : '#2e1d26'))));
      const deckTrim = isVerdant ? '#4ade80' : (isDesert ? '#fbbf24' : (isGlacial ? '#67e8f9' : (isManor ? '#c084fc' : (isVolt ? '#facc15' : '#f97316'))));
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.fillRect(Math.round(tx - 54 * sc + 6 * sc), Math.round(ty - 4 * sc + 10 * sc), Math.round(108 * sc), Math.round(28 * sc));
      ctx.fillStyle = deckFill;
      ctx.fillRect(Math.round(tx - 52 * sc), Math.round(ty - 6 * sc), Math.round(104 * sc), Math.round(24 * sc));
      ctx.strokeStyle = deckTrim;
      ctx.lineWidth = 2.2 * sc;
      ctx.strokeRect(Math.round(tx - 52 * sc), Math.round(ty - 6 * sc), Math.round(104 * sc), Math.round(24 * sc));

      // Draw Bench Spectators (non-active squad members cheering beside their Trainer!)
      const squad = st.side === 'player' ? state.playerSquad : state.enemySquad;
      const actIdx = st.side === 'player' ? state.playerIdx : state.enemyIdx;
      let benchSlot = 0;
      squad.forEach((bm, bIdx) => {
        if (bIdx === actIdx || bm.hp <= 0 || benchSlot >= 2) return;
        const bx = tx + (benchSlot === 0 ? -30 : 30) * sc;
        const by = ty + 4 * sc - (st.cheerTimer > 0 ? Math.abs(Math.sin(now * 0.018 + benchSlot)) * 7 * sc : 0);
        const bc = pmdCache[bm.dex];
        if (bc && bc.ready) {
          const ba = bc.anims.Idle || bc.anims.Walk;
          if (ba) {
            ctx.imageSmoothingEnabled = false;
            const bw = ba.fw * 1.15 * sc, bh = ba.fh * 1.15 * sc;
            ctx.drawImage(ba.img, 0, 0, ba.fw, ba.fh, Math.round(bx - bw / 2), Math.round(by - bh * 0.8), Math.round(bw), Math.round(bh));
          }
        }
        benchSlot++;
      });

      // Draw Trainer Pixel Sprite with Idle Breath & Cheer Hop! (Reference ~1.65m human height!)
      const hop = st.cheerTimer > 0 ? Math.abs(Math.sin(now * 0.02)) * 12 * sc : Math.sin(now * 0.004) * 1.8 * sc;
      const tImg = (typeof getLoadedPixelMegaImg === 'function') ? getLoadedPixelMegaImg(st.sprite) : null;
      if (tImg) {
        const tw = 50 * sc, th = 56 * sc;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tImg, Math.round(tx - tw / 2), Math.round(ty - th + 6 * sc - hop), Math.round(tw), Math.round(th));
      }
      // Trainer Nameplate & Anime Cheer Emote Bubble!
      ctx.font = `800 ${Math.max(8, Math.round(9 * sc))}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(st.name.toUpperCase(), tx, ty + 24 * sc);
      if (st.cheerTimer > 0 && st.emote) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(tx, ty - 52 * sc - hop, 13 * sc, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.font = `${Math.round(13 * sc)}px sans-serif`;
        ctx.fillText(st.emote, tx, ty - 47 * sc - hop);
      }
      ctx.restore();
    });
  }

  // 4c. Boss Attack Cues: Natural Mouth/Cannon Elemental Gather + Tekken Glint (Floor AoEs hidden by default!)
  if (state.bossTelegraphs && state.bossTelegraphs.length > 0) {
    const sc = Math.min(sx, sy);
    const showFloorAoe = !!(state.settings && state.settings.floorAoeGuides);
    state.bossTelegraphs.forEach(t => {
      const prog = Math.max(0, Math.min(1, 1 - t.timer / Math.max(0.01, t.maxTimer)));
      ctx.save();
      if (showFloorAoe) {
        if (t.kind === 'line' || t.kind === 'dash_lane' || t.kind === 'signature') {
          ctx.translate(t.x * sx, t.y * sy);
          ctx.rotate(t.angle);
          const w = (t.width || 40) * sc;
          const l = (t.len || 420) * sc;
          ctx.fillStyle = 'rgba(244, 63, 94, 0.18)';
          ctx.fillRect(0, -w * 0.5, l, w);
          ctx.fillStyle = (t.kind === 'dash_lane' || t.isSignature) ? 'rgba(251, 191, 36, 0.42)' : 'rgba(244, 63, 94, 0.44)';
          ctx.fillRect(0, -w * 0.5 * prog, l, w * prog);
          ctx.strokeStyle = (t.kind === 'dash_lane' || t.isSignature) ? '#fbbf24' : '#fb7185';
          ctx.lineWidth = 2.2 * sc;
          ctx.strokeRect(0, -w * 0.5, l, w);
        } else if (t.kind === 'cone') {
          ctx.translate(t.x * sx, t.y * sy);
          const r = 340 * sc;
          const a1 = t.angle - (t.spread || 0.56);
          const a2 = t.angle + (t.spread || 0.56);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a1, a2); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(244, 63, 94, 0.36)';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * prog, a1, a2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a1, a2); ctx.closePath(); ctx.stroke();
        } else if (t.kind === 'ring' && t.rings) {
          t.rings.forEach(rg => {
            const rx = rg.x * sx, ry = rg.y * sy, rr = rg.r * sc;
            ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
            ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
            ctx.beginPath(); ctx.arc(rx, ry, rr * prog, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 2.4 * sc;
            ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
          });
        }
      } else {
        // Natural Pokémon Anime / Tekken Charge Tell: elemental gather at mouth/cannons + 3-frame release glint!
        const cx = t.x * sx, cy = t.y * sy;
        const chargeR = (10 + 16 * prog) * sc;
        ctx.globalAlpha = 0.35 + 0.50 * prog;
        ctx.strokeStyle = t.isSignature ? '#facc15' : (t.color || '#38bdf8');
        ctx.lineWidth = (t.isSignature ? 3.2 : 2.2) * sc;
        ctx.beginPath();
        ctx.arc(cx, cy, chargeR * (1.35 - 0.55 * prog), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = t.isSignature ? '#fef08a' : (t.color || '#38bdf8');
        ctx.beginPath();
        ctx.arc(cx, cy, chargeR * 0.45, 0, Math.PI * 2);
        ctx.fill();
        // Tekken 3-frame crisp white release glint right before launch (final 14%)!
        if (prog >= 0.86) {
          const glint = (prog - 0.86) / 0.14;
          const glR = (18 + 14 * glint) * sc;
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.6 * sc;
          ctx.beginPath();
          ctx.moveTo(cx - glR, cy); ctx.lineTo(cx + glR, cy);
          ctx.moveTo(cx, cy - glR); ctx.lineTo(cx, cy + glR);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(cx, cy, 6 * sc, 0, Math.PI * 2); ctx.fill();
        }
        // Subtle natural ground ripple for ring/whirlpool/fire-spin zones right before eruption
        if (t.kind === 'ring' && t.rings && prog > 0.45) {
          const rAlpha = (prog - 0.45) / 0.55;
          t.rings.forEach(rg => {
            ctx.globalAlpha = 0.25 + 0.35 * rAlpha;
            ctx.strokeStyle = t.color || '#38bdf8';
            ctx.lineWidth = 2.0 * sc;
            ctx.setLineDash([6 * sc, 5 * sc]);
            ctx.beginPath(); ctx.arc(rg.x * sx, rg.y * sy, rg.r * sc * (0.4 + 0.6 * rAlpha), 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]);
          });
        }
      }
      ctx.restore();
    });
  }

  // 5. Fighters (Y-sorted)
  const p = activePlayer();
  const e = activeEnemy();
  const fighters = [
    { f: p, isPlayer: true, el: els.playerSpriteEl },
    { f: e, isPlayer: false, el: els.enemySpriteEl }
  ].sort((a, b) => (a.f?.y || 0) - (b.f?.y || 0));

  fighters.forEach(({ f, isPlayer, el }) => {
    if (!f || f.hp <= 0) { el.style.display = 'none'; return; }
    // Directional Cast Shadow scaled to each Pokémon's lore size, launch height & elevation!
    const isAirborne = !!(f.isFlying || f.dashFlying || (f.airTimer || 0) > 0);
    const isHeavyShadow = !isAirborne && !!(f.isHeavy || f.style === 'juggernaut' || f.id === 'blastoise');
    const loreSc = (typeof getLoreScale === 'function') ? getLoreScale(f.dex, !!f.isMega, !!f.isDynamax) : 1.0;
    const shScale = (isAirborne ? 0.68 : 1.0) * Math.max(0.65, Math.min(1.55, loreSc));
    const shTint = state.arenaKey === 'obsidian_gorge' ? 'rgba(30, 10, 5, 0.52)'
      : (state.arenaKey === 'glacial_cavern' ? 'rgba(15, 28, 56, 0.45)' : (isHeavyShadow ? 'rgba(0, 0, 0, 0.56)' : 'rgba(0, 0, 0, 0.46)'));
    ctx.fillStyle = shTint;
    ctx.beginPath();
    ctx.ellipse((f.x + (isAirborne ? 8 : (isHeavyShadow ? 0 : 3))) * sx, (f.y + 5) * sy, (isHeavyShadow ? 29 : 25) * shScale * sx, (isHeavyShadow ? 11 : 9.5) * shScale * sy, isHeavyShadow ? 0 : 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = f.statuses.root > 0 ? '#4ade80' : (isPlayer ? 'rgba(99, 102, 241, 0.85)' : 'rgba(244, 63, 94, 0.85)');
    ctx.lineWidth = f.statuses.root > 0 ? 3.5 : 2;
    ctx.beginPath();
    ctx.ellipse(f.x * sx, (f.y + 4) * sy, 26 * shScale * sx, 11 * shScale * sy, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Council Boss Poise / Super-Armor Bar directly under the Boss shadow!
    if (!isPlayer && f.boss && f.boss.superArmor) {
      const pMax = f.boss.maxPoise || 100;
      const pVal = Math.max(0, Math.min(pMax, f.boss.poise !== undefined ? f.boss.poise : pMax));
      const bw = 54 * sx, bh = 5.5 * sy;
      const bx = f.x * sx - bw * 0.5, by = (f.y + 18) * sy;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = pVal / pMax < 0.35 ? '#fb7185' : '#facc15';
      ctx.fillRect(bx, by, bw * (pVal / pMax), bh);
    }

    // Blastoise Hydro Glide cyan wake ripples when boosted on water!
    if ((typeof isBlastoiseOnWater === 'function') && isBlastoiseOnWater(f)) {
      const pulse = 0.55 + 0.45 * Math.sin(now * 0.015);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.55 + 0.35 * pulse})`;
      ctx.lineWidth = 2.4 * Math.min(sx, sy);
      ctx.beginPath();
      ctx.ellipse(f.x * sx, (f.y + 6) * sy, (30 + 6 * pulse) * sx, (12 + 3 * pulse) * sy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Boss Anti-Spam Reflect Barrier Dome!
    if ((f.reflectBarrierTimer || 0) > 0) {
      const fhb = getFighterHitbox(f);
      const bPulse = 0.88 + 0.12 * Math.sin(now * 0.03);
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.8 * Math.min(sx, sy);
      ctx.beginPath();
      ctx.arc(fhb.x * sx, fhb.y * sy, (fhb.r + 12) * bPulse * Math.min(sx, sy), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Sea of Stars Floating Spell-Break Badge during Boss Signature Channels!
    if (!isPlayer && f.boss && f.boss.state === 'TELEGRAPH' && f.boss.spellBreakable) {
      const fhb = getFighterHitbox(f);
      const sc = Math.min(sx, sy);
      const bob = Math.sin(now * 0.018) * 3.5 * sc;
      const bx = fhb.x * sx, by = (fhb.y - fhb.visH * 0.62) * sy + bob;
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2 * sc;
      ctx.beginPath();
      ctx.roundRect(bx - 42 * sc, by - 12 * sc, 84 * sc, 20 * sc, 6 * sc);
      ctx.fill();
      ctx.stroke();
      ctx.font = `900 ${Math.max(8, Math.round(9 * sc))}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('⚡ BREAK [K/SPC]', bx, by + 2 * sc);
      ctx.restore();
    }

    if (f.telegraphTimer > 0) {
      ctx.strokeStyle = f.telegraphKind === 'ult' ? '#facc15' : '#fb7185';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(f.x * sx, (f.y - 12) * sy, (36 + Math.sin(now * 0.03) * 8) * sx, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (f.parryWindow > 0) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(f.x * sx, (f.y - 14) * sy, 34 * Math.min(sx, sy), 0, Math.PI * 2);
      ctx.stroke();
    }
    // Phase 7: Active Protect Guard Bubble & Charged Heavy Glint (centered on exact sprite body!)
    const fhbDraw = (typeof getFighterHitbox === 'function') ? getFighterHitbox(f) : { x: f.x, y: f.y - 18, r: 24 };
    if (f.guarding && f.guardHp > 0) {
      const gRad = Math.max(fhbDraw.r + 6, 18 + (f.guardHp / 100) * 18) * Math.min(sx, sy);
      ctx.save();
      ctx.fillStyle = f.guardJustTimer > 0 ? 'rgba(250, 204, 21, 0.28)' : 'rgba(56, 189, 248, 0.20)';
      ctx.strokeStyle = f.guardJustTimer > 0 ? '#fde047' : '#67e8f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(fhbDraw.x * sx, fhbDraw.y * sy, gRad, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    if (f.chargingHeavy && f.heavyChargeTimer >= 0.14) {
      const pct = Math.min(1, f.heavyChargeTimer / 0.34);
      ctx.save();
      ctx.strokeStyle = pct >= 1 ? '#facc15' : '#fde68a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(f.x * sx, (f.y - 16) * sy, (32 - pct * 10) * Math.min(sx, sy), 0, Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }
    if (f.chargingSpecial && f.specialChargeTimer >= 0.10) {
      const pct = Math.min(1, f.specialChargeTimer / 0.32);
      ctx.save();
      ctx.strokeStyle = pct >= 1 ? '#38bdf8' : '#a5f3fc';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(f.x * sx, (f.y - 16) * sy, (36 - pct * 10) * Math.min(sx, sy), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
      ctx.stroke();
      ctx.restore();
    }
    if (f.isMega) {
      const pulse = 1 + Math.sin(now * 0.012) * 0.08;
      ctx.save();
      ctx.strokeStyle = (Math.floor(now / 140) % 2 === 0) ? '#f0abfc' : '#38bdf8';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(f.x * sx, (f.y + 4) * sy, 35 * pulse * sx, 15 * pulse * sy, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    // 0.35s Beam Cast Wind-Up Gathering Orb & Telegraph Ring!
    if (f.beamCast) {
      const chargeProg = 1 - Math.max(0, f.beamCast.timer / f.beamCast.maxTimer);
      const orbX = (f.x + Math.cos(f.beamCast.angle) * 26) * sx;
      const orbY = (f.y - 16 + Math.sin(f.beamCast.angle) * 18) * sy;
      const orbR = (8 + chargeProg * 16) * Math.min(sx, sy);
      ctx.save();
      ctx.strokeStyle = f.beamCast.cfg.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * (1.8 - chargeProg * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = f.beamCast.cfg.color;
      ctx.shadowColor = f.beamCast.cfg.color;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Tekken Startup Wind-up Ring + Blastoise Twin-Cannon Charge & Rapid Spin Whirlpool Wake!
    if (f.moveState === 'startup' && (f.stateMaxTimer || 0) > 0) {
      const sp = 1 - Math.max(0, (f.stateTimer || 0) / f.stateMaxTimer);
      const sc = Math.min(sx, sy);
      ctx.save();
      if (f.id === 'blastoise' && (f.lastMoveKey === 'standard' || f.lastMoveKey === 'signature')) {
        // Twin shoulder-cannon gathering water rings!
        const ang = f.faceAngle || 0;
        const px = -Math.sin(ang) * 14, py = Math.cos(ang) * 14;
        const rRing = (16 - sp * 8) * sc;
        [-1, 1].forEach(side => {
          const cx = (f.x + Math.cos(ang) * 12 + px * side) * sx;
          const cy = (f.y - 18 + Math.sin(ang) * 10 + py * side) * sy;
          ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 4 * sc;
          ctx.beginPath(); ctx.arc(cx, cy, rRing, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.arc(cx, cy, rRing, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = '#f0f9ff';
          ctx.beginPath(); ctx.arc(cx, cy, (3 + sp * 4) * sc, 0, Math.PI * 2); ctx.fill();
        });
      } else {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2.4 * sc;
        ctx.beginPath();
        ctx.ellipse(f.x * sx, (f.y + 4) * sy, (34 - sp * 10) * sc, (14 - sp * 4) * sc, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (f.id === 'blastoise' && f.dashTimer > 0) {
      // WoL Rapid Spin: 3-tone swirling cerulean whirlpool wake!
      const sc = Math.min(sx, sy);
      const spin = now * 0.022;
      ctx.save();
      ctx.translate(f.x * sx, (f.y + 2) * sy);
      ctx.scale(1, 0.45);
      for (let arm = 0; arm < 3; arm++) {
        const a0 = spin + (arm * Math.PI * 2) / 3;
        ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 7 * sc;
        ctx.beginPath(); ctx.arc(0, 0, 32 * sc, a0, a0 + 1.45); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4 * sc;
        ctx.beginPath(); ctx.arc(0, 0, 32 * sc, a0, a0 + 1.35); ctx.stroke();
        ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = 2 * sc;
        ctx.beginPath(); ctx.arc(0, 0, 26 * sc, a0 + 0.2, a0 + 1.1); ctx.stroke();
      }
      ctx.restore();
    }

    const drewPmd = drawPmdFighterOnCanvas(f, sx, sy);
    if (drewPmd) el.style.display = 'none';
    else positionFallbackSprite(el, f, sx, sy, camX, camY, activeZoom, w, h);
  });

  // 5b. Active Quick Assist & Fusion Ultimate Bench Partners!
  if (state.activeAssists && state.activeAssists.length > 0) {
    state.activeAssists.forEach(as => {
      const alpha = Math.min(1, as.life / 0.22);
      const cache = pmdCache[as.dex];
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = as.color || '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(as.x * sx, (as.y + 4) * sy, 28 * sx, 11 * sy, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (cache && cache.ready) {
        const anim = cache.anims.Attack || cache.anims.Idle || cache.anims.Walk;
        if (anim) {
          const row = anim.rows >= 8 ? angleToPmdRow(as.faceAngle) : 0;
          const bScale = 2.2 * Math.min(sx, sy);
          const dw = anim.fw * bScale, dh = anim.fh * bScale;
          ctx.imageSmoothingEnabled = false;
          ctx.filter = `drop-shadow(0 0 10px ${as.color || '#38bdf8'})`;
          ctx.drawImage(anim.img, 0, row * anim.fh, anim.fw, anim.fh, Math.round(as.x * sx - dw / 2), Math.round((as.y - 20) * sy - dh / 2), Math.round(dw), Math.round(dh));
        }
      }
      ctx.restore();
    });
  }

  // 6. Beams, Active Beam Clash, Slashes, Projectiles, Particles
  if (state.beamClash && p && e) {
    const bc = state.beamClash;
    const angPE = Math.atan2(e.y - p.y, e.x - p.x);
    const pOrig = (typeof getCastOrigin === 'function') ? getCastOrigin(p, angPE, 'ult') : { x: p.x, y: p.y - 14 };
    const eOrig = (typeof getCastOrigin === 'function') ? getCastOrigin(e, angPE + Math.PI, 'ult') : { x: e.x, y: e.y - 14 };
    const clashX = pOrig.x + (eOrig.x - pOrig.x) * bc.progress;
    const clashY = pOrig.y + (eOrig.y - pOrig.y) * bc.progress;
    bc.x = clashX; bc.y = clashY;
    ctx.save();
    ctx.lineCap = 'round';
    // Player beam -> clash point
    ctx.strokeStyle = bc.pColor; ctx.shadowColor = bc.pColor; ctx.shadowBlur = 22;
    ctx.lineWidth = 52 * Math.min(sx, sy);
    ctx.beginPath(); ctx.moveTo(pOrig.x * sx, pOrig.y * sy); ctx.lineTo(clashX * sx, clashY * sy); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.shadowBlur = 0; ctx.lineWidth = 18 * Math.min(sx, sy); ctx.stroke();
    // Enemy beam -> clash point
    ctx.strokeStyle = bc.eColor; ctx.shadowColor = bc.eColor; ctx.shadowBlur = 22;
    ctx.lineWidth = 52 * Math.min(sx, sy);
    ctx.beginPath(); ctx.moveTo(eOrig.x * sx, eOrig.y * sy); ctx.lineTo(clashX * sx, clashY * sy); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.shadowBlur = 0; ctx.lineWidth = 18 * Math.min(sx, sy); ctx.stroke();
    // Pulsing struggle clash orb
    const cr = (34 + Math.sin(now * 0.04) * 8) * Math.min(sx, sy);
    ctx.fillStyle = '#fde047'; ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 20;
    ctx.beginPath(); ctx.arc(clashX * sx, clashY * sy, cr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(clashX * sx, clashY * sy, cr * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  state.beams.forEach(bm => {
    const ratio = bm.life / bm.maxLife;
    ctx.save();
    ctx.globalAlpha = ratio;
    if (bm.vfx === 'thunderbolt') {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6 * sx;
      ctx.beginPath();
      ctx.moveTo(bm.x1 * sx, bm.y1 * sy);
      const segs = 8;
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        ctx.lineTo((bm.x1 + (bm.x2 - bm.x1) * t + (Math.random() - 0.5) * 24) * sx, (bm.y1 + (bm.y2 - bm.y1) * t + (Math.random() - 0.5) * 24) * sy);
      }
      ctx.lineTo(bm.x2 * sx, bm.y2 * sy);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5 * sx;
      ctx.stroke();
    } else if (bm.vfx === 'qcf_beam') {
      // Phase 4: Distinct Elemental Beam VFX (Bolts for Electric, Flame+Smoke for Fire, Foam Torrent for Water, Shards for Ice, Helices for Psychic/Fairy, etc.!)
      const bType = bm.type || 'DRAGON';
      const bw = (bm.width || 46) * (0.48 + 0.52 * ratio) * Math.min(sx, sy);
      const x1 = bm.x1 * sx, y1 = bm.y1 * sy, x2 = bm.x2 * sx, y2 = bm.y2 * sy;
      const bdx = x2 - x1, bdy = y2 - y1, bLen = Math.hypot(bdx, bdy) || 1;
      const nx = -bdy / bLen, ny = bdx / bLen;
      ctx.lineCap = 'round';

      if (bType === 'ELECTRIC') {
        // Multi-branch high-voltage lightning bolts!
        for (let b = 0; b < 3; b++) {
          ctx.strokeStyle = b === 0 ? '#facc15' : '#fef08a';
          ctx.lineWidth = (b === 0 ? bw * 0.42 : bw * 0.16);
          ctx.beginPath(); ctx.moveTo(x1, y1);
          const segs = 10;
          for (let s = 1; s < segs; s++) {
            const t = s / segs;
            const jit = (Math.random() - 0.5) * bw * (b === 0 ? 0.9 : 1.4);
            ctx.lineTo(x1 + bdx * t + nx * jit, y1 + bdy * t + ny * jit);
          }
          ctx.lineTo(x2, y2); ctx.stroke();
        }
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = bw * 0.14; ctx.stroke();
      } else if (bType === 'FIRE') {
        // Billowing smoke puffs + undulating blazing flame stream!
        for (let s = 1; s <= 7; s++) {
          const t = s / 8;
          const ox = Math.sin(now * 0.02 + s * 1.4) * bw * 0.35;
          ctx.fillStyle = 'rgba(30, 27, 36, 0.45)';
          ctx.beginPath(); ctx.arc(x1 + bdx * t + nx * ox, y1 + bdy * t + ny * ox - 8, bw * 0.55, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = s % 2 === 0 ? '#f97316' : '#ef4444';
          ctx.beginPath(); ctx.arc(x1 + bdx * t - nx * ox * 0.6, y1 + bdy * t - ny * ox * 0.6, bw * 0.48, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = '#fef08a'; ctx.lineWidth = bw * 0.44;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      } else if (bType === 'WATER') {
        // Pressurized spiraling hydro-torrent with white foam rings!
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = bw * 1.05;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = bw * 0.36; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 2.4;
        for (let s = 1; s <= 6; s++) {
          const t = ((s / 6) + (now * 0.004)) % 1;
          ctx.beginPath(); ctx.arc(x1 + bdx * t, y1 + bdy * t, bw * 0.58, 0, Math.PI * 2); ctx.stroke();
        }
      } else if (bType === 'ICE') {
        // Jagged crystalline frost-prism beam studded with diamond shards!
        ctx.strokeStyle = '#06b6d4'; ctx.lineWidth = bw * 0.95;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.fillStyle = '#ecfeff';
        for (let s = 1; s <= 6; s++) {
          const t = s / 7;
          const px = x1 + bdx * t, py = y1 + bdy * t;
          ctx.beginPath();
          ctx.moveTo(px + nx * bw * 0.7, py + ny * bw * 0.7);
          ctx.lineTo(px + (bdx / bLen) * 10, py + (bdy / bLen) * 10);
          ctx.lineTo(px - nx * bw * 0.7, py - ny * bw * 0.7);
          ctx.lineTo(px - (bdx / bLen) * 10, py - (bdy / bLen) * 10);
          ctx.closePath(); ctx.fill();
        }
      } else if (bType === 'PSYCHIC' || bType === 'FAIRY') {
        // Twin helical starlight waves around radiant core!
        ctx.strokeStyle = bm.color; ctx.lineWidth = bw * 0.75;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        for (let h = -1; h <= 1; h += 2) {
          ctx.strokeStyle = h > 0 ? '#ffffff' : '#fbcfe8'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (let s = 0; s <= 14; s++) {
            const t = s / 14;
            const wave = Math.sin(t * 14 - now * 0.018) * bw * 0.52 * h;
            const px = x1 + bdx * t + nx * wave, py = y1 + bdy * t + ny * wave;
            if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      } else if (bType === 'GHOST' || bType === 'DARK') {
        // Wavy dark-core spectral shadow ribbon!
        ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = bw * 1.15;
        ctx.beginPath();
        for (let s = 0; s <= 10; s++) {
          const t = s / 10;
          const wv = Math.sin(t * 10 - now * 0.015) * bw * 0.35;
          const px = x1 + bdx * t + nx * wv, py = y1 + bdy * t + ny * wv;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = bw * 0.45; ctx.stroke();
      } else {
        // Dragon / Fighting / Grass / Bug / Rock / Steel: Shockwave-ring plasma cannon!
        ctx.strokeStyle = bm.color; ctx.lineWidth = bw * 1.15;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = bm.core || '#ffffff'; ctx.lineWidth = bw * 0.42; ctx.stroke();
        ctx.strokeStyle = bm.core || '#ffffff'; ctx.lineWidth = 2.2;
        for (let s = 1; s <= 5; s++) {
          const t = ((s / 5) + (now * 0.005)) % 1;
          ctx.beginPath(); ctx.arc(x1 + bdx * t, y1 + bdy * t, bw * 0.65, 0, Math.PI * 2); ctx.stroke();
        }
      }
    } else if (bm.vfx === 'wol_hydro_pump' || bm.vfx === 'wol_hydro_cannon') {
      // Wizard of Legend 3-Tone Cel-Shaded Pressurized Water Torrent!
      const isCannon = bm.vfx === 'wol_hydro_cannon';
      const sc = Math.min(sx, sy);
      const bw = (bm.width || (isCannon ? 76 : 44)) * (0.52 + 0.48 * ratio) * sc;
      const x1 = bm.x1 * sx, y1 = bm.y1 * sy, x2 = bm.x2 * sx, y2 = bm.y2 * sy;
      const bdx = x2 - x1, bdy = y2 - y1, bLen = Math.hypot(bdx, bdy) || 1;
      const ux = bdx / bLen, uy = bdy / bLen;
      const nx = -uy, ny = ux;
      ctx.lineCap = 'round';

      // 1. Deep Abyssal Navy Outline (#0369a1)
      if (bm.expanding) {
        // Tapered expanding water torrent (narrow pressurized nozzle -> wide crashing torrent!)
        const sw = (bm.startWidth || 22) * (0.52 + 0.48 * ratio) * sc * 0.5;
        const ew = bw * 0.5;
        const drawTaper = (sMul, eMul, fill) => {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.moveTo(x1 + nx * sw * sMul, y1 + ny * sw * sMul);
          ctx.lineTo(x2 + nx * ew * eMul, y2 + ny * ew * eMul);
          ctx.lineTo(x2 - nx * ew * eMul, y2 - ny * ew * eMul);
          ctx.lineTo(x1 - nx * sw * sMul, y1 - ny * sw * sMul);
          ctx.closePath();
          ctx.fill();
        };
        drawTaper(1.18, 1.18, '#0369a1');
        drawTaper(0.90, 0.92, '#0ea5e9');
        drawTaper(0.54, 0.58, '#38bdf8');
        drawTaper(0.22, 0.26, '#f0f9ff');
      } else {
        if (!isCannon) {
          // Twin shoulder-cannon jets converging into the pressurized stream!
          const sep = 11 * sc;
          [-1, 1].forEach(side => {
            ctx.strokeStyle = '#0369a1'; ctx.lineWidth = bw * 0.56;
            ctx.beginPath(); ctx.moveTo(x1 + nx * sep * side, y1 + ny * sep * side); ctx.lineTo(x2, y2); ctx.stroke();
            ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = bw * 0.36;
            ctx.beginPath(); ctx.moveTo(x1 + nx * sep * side, y1 + ny * sep * side); ctx.lineTo(x2, y2); ctx.stroke();
          });
        }
        ctx.strokeStyle = '#0369a1'; ctx.lineWidth = bw * (isCannon ? 1.18 : 0.96);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        // 2. Vibrant Cerulean Body (#0ea5e9 / #38bdf8)
        ctx.strokeStyle = '#0ea5e9'; ctx.lineWidth = bw * (isCannon ? 0.92 : 0.72);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = bw * (isCannon ? 0.54 : 0.42);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        // 3. Pure White Core & Scrolling Foam Chevrons (#f0f9ff)
        ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = bw * (isCannon ? 0.24 : 0.16);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }

      const chevCount = isCannon ? 8 : 5;
      ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = (isCannon ? 3.5 : 2.4) * sc;
      for (let s = 0; s < chevCount; s++) {
        const t = ((s / chevCount) + (now * (isCannon ? 0.0055 : 0.0045))) % 1;
        const cx = x1 + bdx * t, cy = y1 + bdy * t;
        const cw = bw * (isCannon ? 0.52 : 0.44);
        const cl = (isCannon ? 14 : 9) * sc;
        ctx.beginPath();
        ctx.moveTo(cx - ux * cl + nx * cw, cy - uy * cl + ny * cw);
        ctx.lineTo(cx + ux * cl, cy + uy * cl);
        ctx.lineTo(cx - ux * cl - nx * cw, cy - uy * cl - ny * cw);
        ctx.stroke();
      }
      // 4. Muzzle Mist-Cone / Abyssal Vortex
      const mRad = (isCannon ? 28 : 16) * sc * (0.7 + 0.3 * ratio);
      ctx.fillStyle = '#0369a1';
      ctx.beginPath(); ctx.arc(x1, y1, mRad * 1.15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath(); ctx.arc(x1, y1, mRad * 0.65, 0, Math.PI * 2); ctx.fill();
      // 5. Endpoint Crashing Wave-Crest Splash Nova
      const tipR = (isCannon ? 36 : 22) * sc * (0.75 + 0.35 * Math.sin(now * 0.03));
      ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 4 * sc;
      ctx.beginPath(); ctx.arc(x2, y2, tipR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(x2, y2, tipR * 0.78, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath(); ctx.arc(x2, y2, tipR * 0.45, 0, Math.PI * 2); ctx.fill();
      if (isCannon) {
        // Pulsing elliptical shockwave rings down the Hydro Cannon!
        ctx.strokeStyle = 'rgba(240, 249, 255, 0.85)'; ctx.lineWidth = 2.6 * sc;
        for (let rIdx = 1; rIdx <= 3; rIdx++) {
          const rt = ((rIdx / 3) + now * 0.004) % 1;
          ctx.save();
          ctx.translate(x1 + bdx * rt, y1 + bdy * rt);
          ctx.rotate(Math.atan2(bdy, bdx));
          ctx.beginPath();
          ctx.ellipse(0, 0, bw * 0.24, bw * 0.78, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (bm.vfx === 'ice_beam') {
      const ibw = (bm.width || 32) * (0.48 + 0.52 * ratio) * Math.min(sx, sy);
      ctx.strokeStyle = '#06b6d4';
      ctx.shadowColor = '#06b6d4';
      ctx.shadowBlur = 14;
      ctx.lineWidth = ibw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bm.x1 * sx, bm.y1 * sy);
      ctx.lineTo(bm.x2 * sx, bm.y2 * sy);
      ctx.stroke();
      ctx.strokeStyle = '#ecfeff';
      ctx.shadowBlur = 0;
      ctx.lineWidth = ibw * 0.38;
      ctx.stroke();
    } else {
      const hbw = (bm.width || 34) * (0.48 + 0.52 * ratio) * Math.min(sx, sy);
      ctx.strokeStyle = bm.color || '#0ea5e9';
      ctx.shadowColor = bm.color || '#0ea5e9';
      ctx.shadowBlur = 14;
      ctx.lineWidth = hbw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bm.x1 * sx, bm.y1 * sy);
      ctx.lineTo(bm.x2 * sx, bm.y2 * sy);
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.shadowBlur = 0;
      ctx.lineWidth = hbw * 0.38;
      ctx.stroke();
    }
    ctx.restore();
  });

  // Blastoise Expanding Water Cones (3-Tone Cel-Shaded Surf Wave!)
  if (state.waterCones && state.waterCones.length > 0) {
    const sc = Math.min(sx, sy);
    state.waterCones.forEach(wc => {
      const alpha = Math.max(0, Math.min(1, wc.life / Math.max(0.01, wc.maxLife)));
      const a1 = wc.angle - wc.spread;
      const a2 = wc.angle + wc.spread;
      const cx = wc.x * sx, cy = wc.y * sy;
      const outerR = wc.r * sc;
      const innerR = Math.max(12 * sc, (wc.r - 78) * sc);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * alpha;
      // 1. Translucent cerulean body fill
      ctx.fillStyle = 'rgba(14, 165, 233, 0.44)';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, a1, a2);
      ctx.arc(cx, cy, innerR, a2, a1, true);
      ctx.closePath();
      ctx.fill();
      // 2. Inner bright aqua surge band
      ctx.fillStyle = 'rgba(56, 189, 248, 0.58)';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR * 0.96, a1 + 0.04, a2 - 0.04);
      ctx.arc(cx, cy, Math.max(innerR, outerR - 36 * sc), a2 - 0.04, a1 + 0.04, true);
      ctx.closePath();
      ctx.fill();
      // 3. Abyssal navy outer outline & frothy white leading wave crest
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 5.5 * sc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, a1, a2);
      ctx.stroke();
      ctx.strokeStyle = '#f0f9ff';
      ctx.lineWidth = 3.2 * sc;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR - 3 * sc, a1 + 0.03, a2 - 0.03);
      ctx.stroke();
      // 4. Scrolling foam arcs inside the cone
      ctx.strokeStyle = 'rgba(240, 249, 255, 0.75)';
      ctx.lineWidth = 2.0 * sc;
      for (let f = 1; f <= 3; f++) {
        const fr = innerR + (outerR - innerR) * (f / 4);
        ctx.beginPath();
        ctx.arc(cx, cy, fr, a1 + 0.08 * f, a2 - 0.08 * f);
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  const slashVfxMap = {
    leaf_blade: 'leaf_blade',
    shadow_claw: 'shadow_claw',
    psycho_cut: 'psycho_cut',
    aqua_jet: 'slash_blue',
    force_palm: 'slash_blue',
    dragon_claw: 'slash',
    iron_tail: 'slash',
    blaze_kick: 'slash',
    dragon_rush: 'slash'
  };

  state.slashes.forEach(sl => {
    const ratio = sl.life / sl.maxLife;
    const progress = Math.max(0, Math.min(0.999, 1 - ratio));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (sl.isRing) {
      ctx.globalAlpha = ratio;
      const rad = sl.radius * (1.15 - ratio * 0.65);
      if (sl.vfx === 'wol_splash_ring') {
        const sc = Math.min(sx, sy);
        ctx.save();
        ctx.translate(sl.x * sx, sl.y * sy);
        ctx.scale(1, 0.56);
        ctx.strokeStyle = '#0369a1'; ctx.lineWidth = 9 * ratio * sc;
        ctx.beginPath(); ctx.arc(0, 0, rad * sc, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5 * ratio * sc;
        ctx.beginPath(); ctx.arc(0, 0, rad * sc, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = 2.5 * ratio * sc;
        ctx.beginPath(); ctx.arc(0, 0, rad * 0.82 * sc, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 8 * ratio * sx;
        ctx.beginPath();
        ctx.arc(sl.x * sx, sl.y * sy, rad * Math.min(sx, sy), 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const vfxKey = slashVfxMap[sl.vfx] || 'slash';
      const vfx = getPmdVfx(vfxKey);
      if (vfx) {
        const frameIdx = Math.min(vfx.frames - 1, Math.floor(progress * vfx.frames));
        const sz = sl.radius * 2.15 * Math.min(sx, sy);
        ctx.translate(sl.x * sx, sl.y * sy);
        ctx.rotate(sl.angle);
        ctx.globalAlpha = Math.min(1, ratio * 1.4);
        ctx.drawImage(vfx.img, frameIdx * vfx.fw, 0, vfx.fw, vfx.fh, Math.round(-sz / 2), Math.round(-sz / 2), Math.round(sz), Math.round(sz));
      } else {
        ctx.globalAlpha = ratio;
        ctx.translate(sl.x * sx, sl.y * sy);
        ctx.rotate(sl.angle);
        ctx.strokeStyle = sl.color;
        ctx.lineWidth = 7 * sx;
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius * Math.min(sx, sy), -1.1, 1.1);
        ctx.stroke();
      }
    }
    ctx.restore();
  });

  const projVfxMap = {
    aura_sphere: 'aura_sphere',
    energy_ball: 'energy_ball',
    sludge_ball: 'shadow_ball',
    flamethrower: 'flamethrower',
    fire_spin: 'fire_spin',
    hydro_pump: 'hydro_pump'
  };

  state.projectiles.forEach(pr => {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const prRad = pr.radius || pr.r || 10;
    const sc = Math.min(sx, sy);
    // Battlerite-style Team-Tinted Projectile Rim (Cyan = Friendly, Crimson = Enemy)
    if (state.settings.teamRims !== false) {
      ctx.strokeStyle = pr.ownerIsPlayer ? 'rgba(56, 189, 248, 0.88)' : 'rgba(244, 63, 94, 0.92)';
      ctx.lineWidth = Math.max(1.8, 2.2 * sc);
      ctx.beginPath();
      ctx.arc(pr.x * sx, pr.y * sy, (prRad + 3.5) * sc, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (pr.vfx === 'wol_aqua_arc') {
      // Wizard of Legend 3-Tone Cel-Shaded Crescent Water Blade Arc!
      const ang = Math.atan2(pr.vy, pr.vx);
      const rA = (prRad + 6) * sc;
      const flip = pr.arcFlip || 1;
      ctx.translate(pr.x * sx, pr.y * sy);
      ctx.rotate(ang);
      ctx.scale(1, flip);
      // Outer Abyssal Navy Outline
      ctx.fillStyle = '#0369a1';
      ctx.beginPath();
      ctx.arc(0, 0, rA * 1.15, -1.18, 1.18);
      ctx.arc(-rA * 0.42, 0, rA * 0.88, 1.02, -1.02, true);
      ctx.closePath(); ctx.fill();
      // Mid Cerulean Water Body
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(rA * 0.05, 0, rA * 0.96, -1.06, 1.06);
      ctx.arc(-rA * 0.34, 0, rA * 0.78, 0.92, -0.92, true);
      ctx.closePath(); ctx.fill();
      // Razor-Sharp Pure White Foam Leading Crest
      ctx.strokeStyle = '#f0f9ff';
      ctx.lineWidth = Math.max(2, 3.2 * sc);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(rA * 0.08, 0, rA * 0.92, -0.88, 0.88);
      ctx.stroke();
    } else if (pr.vfx === 'wol_bubble_orb') {
      // Wizard of Legend Surging Bubble Sphere Finisher!
      const rB = (prRad + 4) * sc;
      const spin = now * 0.015;
      ctx.translate(pr.x * sx, pr.y * sy);
      ctx.fillStyle = '#0369a1';
      ctx.beginPath(); ctx.arc(0, 0, rB * 1.14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.arc(0, 0, rB * 0.94, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(-rB * 0.16, -rB * 0.16, rB * 0.68, 0, Math.PI * 2); ctx.fill();
      // Crisp white foam specular crescent + orbiting droplet arc
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath(); ctx.arc(-rB * 0.32, -rB * 0.32, rB * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f0f9ff'; ctx.lineWidth = 2.2 * sc;
      ctx.beginPath(); ctx.arc(0, 0, rB * 1.24, spin, spin + 1.4); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, rB * 1.24, spin + Math.PI, spin + Math.PI + 1.1); ctx.stroke();
    } else if (pr.vfx === 'wol_flame_arc') {
      // Wizard of Legend 3-Tone Cel-Shaded Sweeping Crescent Flame Wave!
      const ang = Math.atan2(pr.vy, pr.vx);
      const rF = (prRad + 6) * sc;
      const flip = pr.arcFlip || 1;
      ctx.translate(pr.x * sx, pr.y * sy);
      ctx.rotate(ang);
      ctx.scale(1, flip);
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.arc(0, 0, rF * 1.16, -1.16, 1.16);
      ctx.arc(-rF * 0.44, 0, rF * 0.86, 1.0, -1.0, true);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(rF * 0.06, 0, rF * 0.96, -1.04, 1.04);
      ctx.arc(-rF * 0.34, 0, rF * 0.76, 0.90, -0.90, true);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = Math.max(2, 3.0 * sc);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(rF * 0.1, 0, rF * 0.9, -0.82, 0.82); ctx.stroke();
    } else if (pr.vfx === 'wol_flame_nova') {
      // WoL Charizard Finisher: 3-Tone Cel-Shaded Fireball Nova!
      const ang = Math.atan2(pr.vy, pr.vx);
      const rN = (prRad + 4) * sc;
      ctx.translate(pr.x * sx, pr.y * sy);
      ctx.rotate(ang);
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath(); ctx.ellipse(-rN * 0.25, 0, rN * 1.45, rN * 0.96, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.ellipse(-rN * 0.12, 0, rN * 1.18, rN * 0.78, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.arc(rN * 0.18, 0, rN * 0.48, 0, Math.PI * 2); ctx.fill();
    } else if (pr.vfx === 'wol_psy_needle' || pr.vfx === 'wol_mind_lance') {
      // WoL Mewtwo: Razor Telekinetic Needle & Piercing Mind Lance!
      const ang = Math.atan2(pr.vy, pr.vx);
      const isLance = pr.vfx === 'wol_mind_lance';
      const rP = (prRad + (isLance ? 8 : 4)) * sc;
      ctx.translate(pr.x * sx, pr.y * sy);
      ctx.rotate(ang);
      ctx.fillStyle = '#581c87';
      ctx.beginPath();
      ctx.moveTo(rP * 1.55, 0); ctx.lineTo(-rP * 0.4, -rP * 0.68); ctx.lineTo(-rP * 1.35, 0); ctx.lineTo(-rP * 0.4, rP * 0.68);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(rP * 1.32, 0); ctx.lineTo(-rP * 0.32, -rP * 0.46); ctx.lineTo(-rP * 1.05, 0); ctx.lineTo(-rP * 0.32, rP * 0.46);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fdf4ff';
      ctx.beginPath();
      ctx.moveTo(rP * 0.95, 0); ctx.lineTo(-rP * 0.15, -rP * 0.18); ctx.lineTo(-rP * 0.65, 0); ctx.lineTo(-rP * 0.15, rP * 0.18);
      ctx.closePath(); ctx.fill();
      if (isLance) {
        ctx.strokeStyle = '#f0abfc'; ctx.lineWidth = 2 * sc;
        ctx.beginPath(); ctx.ellipse(-rP * 0.5, 0, rP * 0.25, rP * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (pr.vfx === 'wol_cosmic_dart' || pr.vfx === 'wol_cosmic_star' || pr.vfx === 'wol_cosmic_orb') {
      // WoL Deoxys: Crystalline Crimson-Cyan DNA Cosmic Projectiles!
      const ang = Math.atan2(pr.vy, pr.vx);
      const rC = (prRad + 4) * sc;
      ctx.translate(pr.x * sx, pr.y * sy);
      if (pr.vfx === 'wol_cosmic_orb') {
        const spin = now * 0.012;
        ctx.fillStyle = '#881337'; ctx.beginPath(); ctx.arc(0, 0, rC * 1.18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(0, 0, rC * 0.92, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#67e8f9'; ctx.beginPath(); ctx.arc(0, 0, rC * 0.46, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2.2 * sc;
        ctx.beginPath(); ctx.ellipse(0, 0, rC * 1.38, rC * 0.52, spin, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fda4af';
        ctx.beginPath(); ctx.ellipse(0, 0, rC * 1.38, rC * 0.52, -spin, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.rotate(ang);
        ctx.fillStyle = '#881337';
        ctx.beginPath(); ctx.moveTo(rC * 1.35, 0); ctx.lineTo(0, -rC * 0.72); ctx.lineTo(-rC * 1.1, 0); ctx.lineTo(0, rC * 0.72); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath(); ctx.moveTo(rC * 1.08, 0); ctx.lineTo(0, -rC * 0.48); ctx.lineTo(-rC * 0.82, 0); ctx.lineTo(0, rC * 0.48); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath(); ctx.arc(rC * 0.15, 0, rC * 0.28, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const vfxKey = pr.type === 'PSYCHIC' ? 'aura_sphere' : projVfxMap[pr.vfx];
      const vfx = vfxKey ? getPmdVfx(vfxKey) : null;
      if (vfx) {
        const fIdx = Math.floor(now / 65) % vfx.frames;
        const sz = Math.max(22, prRad * 2.0) * sc;
        ctx.translate(pr.x * sx, pr.y * sy);
        ctx.rotate(Math.atan2(pr.vy, pr.vx));
        if (pr.type === 'PSYCHIC') ctx.filter = 'hue-rotate(95deg) saturate(1.8) brightness(1.15)';
        ctx.drawImage(vfx.img, fIdx * vfx.fw, 0, vfx.fw, vfx.fh, Math.round(-sz / 2), Math.round(-sz / 2), Math.round(sz), Math.round(sz));
      } else {
        ctx.fillStyle = pr.color;
        ctx.shadowColor = pr.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(pr.x * sx, pr.y * sy, prRad * sc, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pr.x * sx, pr.y * sy, prRad * 0.45 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  });

  // 6b. Overhead Swaying PMD Tree Canopies & Blazing Canopy Wildfires (Layer 2 — Over Fighters!)
  state.trees.forEach(tr => {
    if (tr.fallen) return;
    if (Math.abs(tr.x - camX) > viewHalfW + 100 || Math.abs(tr.y - camY) > viewHalfH + 100) return;
    const tx = tr.x * sx;
    const ty = tr.y * sy;
    const sc = Math.min(sx, sy);
    const cr = tr.canopyR * sc;
    const treeRustle = (tr.rustle || 0) > 0 ? Math.sin(now * 0.045 + tr.seed) * tr.rustle * 6.5 * sc : 0;
    const sway = Math.sin(now * 0.0026 + tr.seed) * 2.2 * sc + treeRustle;

    // Fade canopy smoothly when a fighter walks underneath so you never lose sight of them!
    const fighterUnder = [p, e].some(f => f && f.hp > 0 && Math.hypot(f.x - tr.x, (f.y - 10) - (tr.y - 26)) < tr.canopyR + 10);
    ctx.save();
    ctx.globalAlpha = fighterUnder ? 0.48 : 0.98;

    if (hasTreeImg) {
      // Upper canopy slice (rows 0..60 of 80x80 PMD Tree_Town)
      const treeW = tr.canopyR * 2.55 * sc;
      const canopyH = treeW * (60 / 80);
      const trunkH = treeW * (24 / 80);
      if (tr.burning > 0) {
        ctx.filter = 'sepia(0.95) saturate(3.2) hue-rotate(-32deg) brightness(1.05)';
      } else if (tr.kind === 'charred') {
        ctx.filter = 'grayscale(0.92) brightness(0.42) contrast(1.28)';
      } else if (isGlacial) {
        // Phase 7: Snow-frosted pine foliage harmonized with Glacial Cavern
        ctx.filter = 'hue-rotate(118deg) saturate(0.58) brightness(1.12)';
      }
      ctx.drawImage(
        pmdTiles.treeOak,
        0, 0, 80, 60,
        Math.round(tx - treeW * 0.5 + sway),
        Math.round(ty - trunkH - canopyH + 14 * sc),
        Math.round(treeW),
        Math.round(canopyH)
      );
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = tr.burning > 0 ? '#ea580c' : (tr.kind === 'charred' ? '#292524' : '#16a34a');
      ctx.beginPath();
      ctx.arc(tx + sway, ty - 30 * sc, cr * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden Beehive marker on special Verdant Plains trees!
    if (tr.hasHive) {
      const hx = tx + cr * 0.35;
      const hy = ty - cr * 0.45;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(hx, hy, 8 * sc, 10 * sc, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(hx - 5 * sc, hy - 3 * sc, 10 * sc, 2.5 * sc);
      ctx.fillRect(hx - 4 * sc, hy + 2 * sc, 8 * sc, 2.5 * sc);
    }
    // Roaring PMD canopy wildfire flames!
    if (tr.burning > 0) {
      if (hasFireAnim) {
        const f1 = (Math.floor(now / 80) + tr.id) % 9;
        const f2 = (Math.floor(now / 80) + tr.id + 4) % 9;
        const fSz = cr * 0.95;
        ctx.drawImage(pmdTiles.fireAnim, f1 * 16, 0, 16, 16, Math.round(tx - cr * 0.72), Math.round(ty - cr * 1.45), Math.round(fSz), Math.round(fSz));
        ctx.drawImage(pmdTiles.fireAnim, f2 * 16, 0, 16, 16, Math.round(tx - cr * 0.08), Math.round(ty - cr * 1.65), Math.round(fSz * 1.08), Math.round(fSz * 1.08));
      } else {
        const flk = Math.sin(now * 0.02 + tr.id);
        ctx.fillStyle = '#f97316';
        ctx.fillRect(tx - cr * 0.55, ty - (48 + flk * 6) * sc, cr * 0.36, 26 * sc);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(tx + cr * 0.23, ty - (48 - flk * 4) * sc, cr * 0.22, 20 * sc);
      }
    }
    ctx.restore();
  });

  // 7. Overhead clouds suppressed in Boss Arena for 100% telegraph readability
  if (false && state.clouds.length > 0) state.clouds.forEach(cl => {
    ctx.save();
    const alpha = Math.min(0.72, cl.life * 0.38);
    const cx = cl.x * sx;
    const cy = cl.y * sy;
    const cr = cl.r * Math.min(sx, sy);
    const drift = Math.sin(now * 0.002 + cl.x) * 4 * sx;

    // Soft cloud cast shadow on terrain
    ctx.globalAlpha = alpha * 0.3;
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.ellipse(cx, cy + cr * 0.72, cr * 1.15, cr * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main cloud body puffs
    ctx.globalAlpha = alpha;
    ctx.fillStyle = cl.kind === 'thunderhead' ? '#1e293b' : (cl.kind === 'haunted' ? '#4c1d95' : '#cbd5e1');
    ctx.beginPath();
    ctx.arc(cx + drift, cy, cr * 0.95, 0, Math.PI * 2);
    ctx.arc(cx - cr * 0.58 + drift * 0.6, cy + cr * 0.16, cr * 0.72, 0, Math.PI * 2);
    ctx.arc(cx + cr * 0.58 - drift * 0.6, cy + cr * 0.14, cr * 0.76, 0, Math.PI * 2);
    ctx.arc(cx, cy - cr * 0.3, cr * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Top highlight puff
    ctx.fillStyle = cl.kind === 'thunderhead' ? '#475569' : (cl.kind === 'haunted' ? '#7c3aed' : '#f8fafc');
    ctx.beginPath();
    ctx.arc(cx - cr * 0.15 + drift, cy - cr * 0.28, cr * 0.52, 0, Math.PI * 2);
    ctx.arc(cx + cr * 0.32, cy - cr * 0.12, cr * 0.4, 0, Math.PI * 2);
    ctx.fill();

    if (cl.kind === 'thunderhead') {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Internal crackling lightning flash
      if ((Math.floor(now / 140) + Math.floor(cl.x)) % 4 === 0) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - cr * 0.25, cy - cr * 0.1);
        ctx.lineTo(cx + cr * 0.08, cy + cr * 0.05);
        ctx.lineTo(cx - cr * 0.1, cy + cr * 0.32);
        ctx.stroke();
      }
    } else if (cl.kind === 'haunted') {
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  });

  // 7a. Contested PMD Pickups, Combee Swarms, Falling Icicles, Rockslides, Vortices & Rolling Logs
  (state.pickups || []).forEach(it => {
    const def = pmdItems[it.kind];
    if (!def) return;
    const ix = it.x * sx;
    const iy = (it.y - 6 + Math.sin(now * 0.005 + it.bobPhase) * 4) * sy;
    const sc = Math.min(sx, sy);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(ix, (it.y + 6) * sy, 14 * sc, 6 * sc, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ix, iy, (18 + Math.sin(now * 0.008) * 3) * sc, 0, Math.PI * 2); ctx.stroke();
    if (isTileReady(def.img)) {
      const sz = 28 * sc;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(def.img, Math.round(ix - sz / 2), Math.round(iy - sz / 2), Math.round(sz), Math.round(sz));
    }
    ctx.restore();
  });

  (state.swarms || []).forEach(sw => {
    const sx2 = sw.x * sx, sy2 = sw.y * sy, sc = Math.min(sx, sy);
    ctx.save();
    for (let k = 0; k < 6; k++) {
      const a = now * 0.015 + k * 1.1;
      const bx = sx2 + Math.cos(a) * 14 * sc;
      const by = sy2 + Math.sin(a * 1.3) * 10 * sc;
      ctx.fillStyle = k % 2 === 0 ? '#facc15' : '#0f172a';
      ctx.fillRect(bx - 3 * sc, by - 2 * sc, 6 * sc, 4 * sc);
    }
    ctx.restore();
  });

  (state.icicles || []).forEach(ic => {
    const ratio = 1 - Math.max(0, ic.delay / ic.maxDelay);
    const ix = ic.x * sx, iy = ic.y * sy, sc = Math.min(sx, sy);
    ctx.save();
    ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(ix, iy, ic.r * sc, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(103, 232, 249, 0.22)';
    ctx.beginPath(); ctx.arc(ix, iy, ic.r * ratio * sc, 0, Math.PI * 2); ctx.fill();
    const dropY = (ic.y - (1 - ratio) * 240) * sy;
    ctx.fillStyle = '#ecfeff';
    ctx.beginPath();
    ctx.moveTo(ix, dropY + 18 * sc); ctx.lineTo(ix - 9 * sc, dropY - 14 * sc); ctx.lineTo(ix + 9 * sc, dropY - 14 * sc);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });

  (state.rockslides || []).forEach(rs => {
    const rx = rs.x * sx, ry = rs.y * sy, sc = Math.min(sx, sy);
    ctx.save();
    if (isTileReady(pmdTiles.boulder)) {
      const sz = 36 * sc;
      ctx.drawImage(pmdTiles.boulder, 32, 0, 32, 32, rx - sz / 2, ry - sz / 2, sz, sz);
    } else {
      ctx.fillStyle = '#78716c';
      ctx.beginPath(); ctx.arc(rx, ry, rs.r * sc, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  });

  // 7a. Roaming Firestorm & Blizzard Tornadoes + Rolling Timber Logs
  (state.vortices || []).forEach(v => {
    const vx = v.x * sx, vy = v.y * sy, vr = v.r * Math.min(sx, sy);
    const isFire = v.kind === 'firestorm';
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, v.life * 0.6);
    for (let ring = 0; ring < 3; ring++) {
      const rr = vr * (0.45 + ring * 0.28);
      const ang = now * (0.012 + ring * 0.004) * (ring % 2 === 0 ? 1 : -1);
      ctx.strokeStyle = isFire ? (ring === 0 ? '#fde047' : '#f97316') : (ring === 0 ? '#ecfeff' : '#22d3ee');
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(vx, vy - ring * 10 * sy, rr, ang, ang + Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  });

  (state.rollingLogs || []).forEach(lg => {
    ctx.save();
    ctx.translate(lg.x * sx, lg.y * sy);
    ctx.rotate(lg.angle + now * 0.015);
    if (isTileReady(pmdTiles.logs)) {
      const sz = 42 * Math.min(sx, sy);
      if (lg.burning) ctx.filter = 'sepia(1) saturate(3) hue-rotate(-25deg)';
      ctx.drawImage(pmdTiles.logs, 0, 0, 40, 40, -sz / 2, -sz / 2, sz, sz);
    } else {
      ctx.fillStyle = lg.burning ? '#f97316' : '#78350f';
      ctx.fillRect(-18 * sx, -8 * sy, 36 * sx, 16 * sy);
    }
    ctx.restore();
  });

  // 7b. Living Stage Atmosphere (Drifting Pollen/Fireflies vs Snowfall vs Rising Volcanic Embers)
  ctx.save();
  state.ambientMotes.forEach(m => {
    if (!state.paused) {
      m.x = (m.x + m.vx * 0.016 + state.worldW) % state.worldW;
      m.y = (m.y + m.vy * 0.016 + state.worldH) % state.worldH;
    }
    const mx = m.x * sx;
    const my = m.y * sy;
    const pulse = 0.45 + 0.5 * Math.sin(now * 0.004 + m.phase);
    const ms = m.size * Math.min(sx, sy);
    if (isVerdant) {
      ctx.fillStyle = m.bright ? `rgba(254, 240, 138, ${(pulse * 0.85).toFixed(2)})` : `rgba(240, 253, 244, ${(pulse * 0.55).toFixed(2)})`;
    } else if (isGlacial) {
      ctx.fillStyle = m.bright ? `rgba(236, 254, 255, ${(pulse * 0.92).toFixed(2)})` : `rgba(165, 243, 252, ${(pulse * 0.6).toFixed(2)})`;
    } else {
      ctx.fillStyle = m.bright ? `rgba(251, 146, 60, ${(pulse * 0.9).toFixed(2)})` : `rgba(148, 163, 184, ${(pulse * 0.35).toFixed(2)})`;
    }
    ctx.fillRect(Math.floor(mx), Math.floor(my), Math.ceil(ms), Math.ceil(ms));
  });
  ctx.restore();

  state.particles.forEach(pt => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    const sz = pt.size * Math.min(sx, sy);
    if (pt.shape === 'leaf') {
      ctx.translate(pt.x * sx, pt.y * sy);
      ctx.rotate(pt.rot);
      ctx.fillRect(-sz, -sz * 0.45, sz * 2, sz * 0.9);
    } else {
      ctx.fillRect(Math.floor(pt.x * sx - sz / 2), Math.floor(pt.y * sy - sz / 2), Math.ceil(sz), Math.ceil(sz));
    }
    ctx.restore();
  });

  // PMD Hit Sparks & Impact Explosions
  (state.hitSparks || []).forEach(hs => {
    const vfx = getPmdVfx(hs.kind);
    if (!vfx) return;
    const progress = Math.max(0, Math.min(0.999, 1 - hs.life / hs.maxLife));
    const fIdx = Math.min(vfx.frames - 1, Math.floor(progress * vfx.frames));
    const sz = vfx.fw * 1.15 * hs.scale * Math.min(sx, sy);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      vfx.img, fIdx * vfx.fw, 0, vfx.fw, vfx.fh,
      Math.round(hs.x * sx - sz / 2), Math.round(hs.y * sy - sz / 2),
      Math.round(sz), Math.round(sz)
    );
    ctx.restore();
  });

  // Popups (compact, crisp for WoL readability)
  state.popups.forEach(po => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, po.life * 1.6);
    ctx.font = `900 ${Math.round(10 * po.scale * Math.min(sx, sy))}px "Press Start 2P", monospace`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(po.text, po.x * sx + 1.5, po.y * sy + 1.5);
    ctx.fillStyle = po.color;
    ctx.fillText(po.text, po.x * sx, po.y * sy);
    ctx.restore();
  });

  // Council Boss State Visual Rings (Super Armor Gold vs Yellow-Flash OPEN! vs Player i-Frame Cyan)
  [p, e].forEach(f => {
    if (!f || f.hp <= 0) return;
    const sc = Math.min(sx, sy);
    const fx = f.x * sx, fy = f.y * sy;
    if (f === p && f.iframe > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 2.6 * sc;
      ctx.beginPath(); ctx.arc(fx, fy - 16 * sc, 26 * sc, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (f.boss) {
      ctx.save();
      if (f.boss.state === 'VULNERABLE') {
        const pulse = 0.65 + 0.35 * Math.sin(now * 0.028);
        ctx.strokeStyle = `rgba(253, 224, 71, ${pulse.toFixed(2)})`;
        ctx.lineWidth = 3.6 * sc;
        ctx.beginPath(); ctx.arc(fx, fy - 16 * sc, (34 + pulse * 6) * sc, 0, Math.PI * 2); ctx.stroke();
      } else if (f.boss.superArmor) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.50)';
        ctx.lineWidth = 2.2 * sc;
        ctx.beginPath(); ctx.ellipse(fx, fy + 6 * sc, 28 * sc, 10 * sc, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
  });

  // Phase 1-3: Arena-Wide Cataclysm Telegraphs & Sweeping Tidal Surf Wave!
  if (state.cataclysm) {
    const cat = state.cataclysm;
    ctx.save();
    if (cat.phase === 'telegraph') {
      const flash = 0.22 + 0.16 * Math.sin(now * 0.025);
      ctx.fillStyle = cat.def.color;
      ctx.globalAlpha = flash;
      if (cat.kind === 'tidal_surf') {
        // Highlight all low/normal ground danger tiles!
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            if ((state.grid[r][c].elev || 0) <= 0) {
              ctx.fillRect(c * TILE_SIZE * sx, r * TILE_SIZE * sy, TILE_SIZE * sx + 1, TILE_SIZE * sy + 1);
            }
          }
        }
      } else {
        ctx.fillRect(minC * TILE_SIZE * sx, minR * TILE_SIZE * sy, (maxC - minC + 1) * TILE_SIZE * sx, (maxR - minR + 1) * TILE_SIZE * sy);
      }
    } else if (cat.phase === 'active' && cat.kind === 'tidal_surf') {
      // Colossal foaming Tidal Surf wall sweeping across the 4x arena!
      const wx = cat.waveX * sx;
      const wg = ctx.createLinearGradient(wx - 140 * sx, 0, wx + 40 * sx, 0);
      wg.addColorStop(0, 'rgba(14, 165, 233, 0)');
      wg.addColorStop(0.65, 'rgba(14, 165, 233, 0.72)');
      wg.addColorStop(0.92, 'rgba(224, 242, 254, 0.95)');
      wg.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx - 140 * sx, 0, 180 * sx, state.worldH * sy);
    }
    ctx.restore();
  }

  // Stun Gauge: flashing ring when full + orbiting dizzy stars while stunned
  [p, e].forEach(f => {
    if (!f || f.hp <= 0) return;
    const sc = Math.min(sx, sy);
    const fx = f.x * sx, fy = f.y * sy;
    if ((f.stunGauge || 0) >= 100 && (f.stunTimer || 0) <= 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(253, 224, 71, ${(0.5 + 0.4 * Math.sin(now * 0.02)).toFixed(2)})`;
      ctx.lineWidth = 2.5 * sc;
      ctx.beginPath(); ctx.ellipse(fx, fy + 6 * sc, 22 * sc, 8 * sc, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if ((f.stunTimer || 0) > 0) {
      const headY = fy - 56 * sc;
      for (let i = 0; i < 5; i++) {
        const a = now * 0.007 + i * (Math.PI * 2 / 5);
        const starX = fx + Math.cos(a) * 20 * sc;
        const starY = headY + Math.sin(a) * 6 * sc;
        const r = 4.6 * sc;
        const spin = now * 0.01 + i;
        ctx.save();
        ctx.translate(starX, starY);
        ctx.rotate(spin);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#a16207';
        ctx.lineWidth = 1.2 * sc;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const rr = (k % 2 === 0) ? r : r * 0.45;
          const aa = -Math.PI / 2 + k * Math.PI / 5;
          const px2 = Math.cos(aa) * rr, py2 = Math.sin(aa) * rr;
          if (k === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  });

  // QOL Phase 7: Under-Feet Micro-HUD Arcs (Battlerite-style)
  if (state.settings.microHud !== false && p && p.hp > 0 && state.koSlowMo <= 0) {
    const px = p.x * sx, py = (p.y + 8) * sy;
    const sc = Math.min(sx, sy);
    const arcR = 30 * sc;
    ctx.save();
    // Left Arc: Guard HP (teal) or Guard Cooldown (amber-rose)
    const gCd = Math.max(p.guardCd || 0, p.guardBrokenCd || 0);
    const gFrac = gCd > 0 ? Math.max(0, 1 - gCd / 0.85) : Math.max(0, (p.guardHp || 0) / 100);
    ctx.lineWidth = Math.max(2.5, 3.2 * sc);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath(); ctx.arc(px, py, arcR, Math.PI * 0.68, Math.PI * 1.28); ctx.stroke();
    ctx.strokeStyle = gCd > 0 ? '#fb7185' : (p.guarding ? '#67e8f9' : '#2dd4bf');
    ctx.beginPath(); ctx.arc(px, py, arcR, Math.PI * 0.68, Math.PI * 0.68 + Math.PI * 0.60 * gFrac); ctx.stroke();

    // Right Arc: Special [K] Cooldown (purple)
    const spMax = Math.max(0.4, (p.move2 && p.move2.cd) || 1.4);
    const spFrac = Math.max(0, 1 - (p.cd2 || 0) / spMax);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.beginPath(); ctx.arc(px, py, arcR, -Math.PI * 0.28, Math.PI * 0.32); ctx.stroke();
    ctx.strokeStyle = spFrac >= 0.99 ? '#c084fc' : '#6366f1';
    ctx.beginPath(); ctx.arc(px, py, arcR, Math.PI * 0.32 - Math.PI * 0.60 * spFrac, Math.PI * 0.32); ctx.stroke();

    // Bottom Dash Charge Pips
    const maxD = p.maxDashCharges || 1;
    const curD = p.dashCharges || 0;
    for (let i = 0; i < maxD; i++) {
      const ox = (i - (maxD - 1) / 2) * 10 * sc;
      ctx.fillStyle = i < curD ? '#38bdf8' : 'rgba(51, 65, 85, 0.75)';
      ctx.beginPath(); ctx.arc(px + ox, py + arcR + 4 * sc, 2.8 * sc, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // QOL Phase 6 & 7: High-Contrast Ground Telegraphs (Wobbuffet Counter + Enemy Beam Windups)
  if (e && e.hp > 0) {
    const sc = Math.min(sx, sy);
    if (state.mode === 'training' && state.dummyMode === 'wobbuffet_counter' && state.dummyCounterTelegraph > 0) {
      const frac = 1 - Math.max(0, state.dummyCounterTelegraph / 0.65);
      const ex = e.x * sx, ey = (e.y - 6) * sy;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.92)';
      ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.lineWidth = 2.5 * sc;
      ctx.beginPath(); ctx.arc(ex, ey, 118 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3 * sc;
      ctx.beginPath(); ctx.arc(ex, ey, Math.max(6, 118 * (1 - frac)) * sc, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else if (e.beamCast) {
      const ex = e.x * sx, ey = (e.y - 12) * sy;
      ctx.save();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
      ctx.setLineDash([8 * sc, 6 * sc]);
      ctx.lineWidth = 3 * sc;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex + Math.cos(e.beamCast.angle) * 340 * sx, ey + Math.sin(e.beamCast.angle) * 340 * sy);
      ctx.stroke();
      ctx.restore();
    }
  }

  // QOL Phase 6: Dummy Lab Visual Hitbox / Hurtbox Overlay ([H] Toggle — 1:1 synced with getFighterHitbox & getMeleeSwingHitbox!)
  if (state.mode === 'training' && state.dummyShowHitboxes) {
    const sc = Math.min(sx, sy);
    ctx.save();
    [p, e].forEach(f => {
      if (!f || f.hp <= 0) return;
      const hb = (typeof getFighterHitbox === 'function') ? getFighterHitbox(f) : { x: f.x, y: f.y - 16, r: 24 };
      // Green Hurtbox (exact sprite body center & lore-scaled radius)
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.92)';
      ctx.fillStyle = 'rgba(74, 222, 128, 0.16)';
      ctx.lineWidth = 2 * sc;
      ctx.beginPath(); ctx.arc(hb.x * sx, hb.y * sy, hb.r * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Cyan Guard Bubble
      if (f.guarding) {
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.95)';
        ctx.beginPath(); ctx.arc(hb.x * sx, hb.y * sy, (hb.r + 10) * sc, 0, Math.PI * 2); ctx.stroke();
      }
      // Red Active Melee Hitbox (exact offset circle from getMeleeSwingHitbox!)
      if (f.activeSwing && typeof getMeleeSwingHitbox === 'function') {
        const mhb = getMeleeSwingHitbox(f, f.activeSwing);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.95)';
        ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
        ctx.beginPath(); ctx.arc(mhb.x * sx, mhb.y * sy, mhb.r * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    });
    state.projectiles.forEach(pr => {
      const prRad = pr.radius || pr.r || 10;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.beginPath(); ctx.arc(pr.x * sx, pr.y * sy, prRad * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });
    ctx.restore();
  }

  ctx.restore();

  // Phase 7: Dynamic Volumetric God Rays & Kalos Atmospheric Lighting
  ctx.save();
  const wx = state.weather;
  const fe = state.fieldEffect;
  const suppressRays = (wx && (wx.kind === 'rain' || wx.kind === 'storm')) || (fe && fe.kind === 'phantom_eclipse');
  if (!suppressRays) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rayBoost = (wx && wx.kind === 'sun') ? 1.75 : 1.0;
    const isMistRays = (wx && wx.kind === 'mist') || (fe && fe.kind === 'gravity_inversion');
    const rayCol = isMistRays ? '232, 121, 249'
      : (isGlacial ? '186, 230, 253'
        : (isDesert ? '253, 224, 71'
          : (isVerdant ? '254, 249, 195' : '251, 146, 60')));
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(now * 0.0007 + i * 1.4) * 38;
      const rx = (w * (0.1 + i * 0.2)) + sway;
      const rayW = (58 + (i % 3) * 26) * (rayBoost > 1 ? 1.25 : 1);
      const alpha = (0.045 + 0.025 * Math.sin(now * 0.0012 + i)) * rayBoost;
      const rg = ctx.createLinearGradient(rx, 0, rx + w * 0.22, h);
      rg.addColorStop(0, `rgba(${rayCol}, ${Math.min(0.24, alpha).toFixed(3)})`);
      rg.addColorStop(0.7, `rgba(${rayCol}, ${(alpha * 0.35).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + rayW, 0);
      ctx.lineTo(rx + rayW + w * 0.24, h);
      ctx.lineTo(rx + w * 0.16, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (isVerdant) {
    const sunGrad = ctx.createLinearGradient(0, 0, w * 0.72, h * 0.72);
    sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.18)');
    sunGrad.addColorStop(0.45, 'rgba(134, 239, 172, 0.05)');
    sunGrad.addColorStop(1, 'rgba(2, 6, 23, 0.22)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (isGlacial) {
    const iceGrad = ctx.createLinearGradient(0, 0, w, h);
    iceGrad.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
    iceGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.05)');
    iceGrad.addColorStop(1, 'rgba(15, 23, 42, 0.32)');
    ctx.fillStyle = iceGrad;
    ctx.fillRect(0, 0, w, h);
  } else if (isDesert) {
    const desGrad = ctx.createLinearGradient(0, 0, w, h);
    desGrad.addColorStop(0, 'rgba(253, 224, 71, 0.18)');
    desGrad.addColorStop(0.6, 'rgba(217, 119, 6, 0.06)');
    desGrad.addColorStop(1, 'rgba(28, 25, 23, 0.28)');
    ctx.fillStyle = desGrad;
    ctx.fillRect(0, 0, w, h);
  } else {
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.32, w * 0.5, h * 0.5, Math.max(w, h) * 0.74);
    vig.addColorStop(0, 'rgba(249, 115, 22, 0.06)');
    vig.addColorStop(1, 'rgba(12, 4, 14, 0.50)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Persistent Field Effect Screen Overlay + Pill
  if (fe) {
    if (fe.kind === 'phantom_eclipse' || fe.kind === 'nightfall_ambush') {
      ctx.fillStyle = 'rgba(15, 5, 28, 0.38)';
      ctx.fillRect(0, 0, w, h);
    } else if (fe.kind === 'electric_overcharge') {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }
    const fPillW = 224, fPillH = 24;
    const fpx = Math.round((w - fPillW) / 2), fpy = (wx && wx.kind !== 'clear') ? 42 : 12;
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.strokeStyle = fe.def.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(fpx, fpy, fPillW, fPillH, 12) : ctx.rect(fpx, fpy, fPillW, fPillH);
    ctx.fill(); ctx.stroke();
    ctx.font = '800 8px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = fe.def.color;
    ctx.fillText(`${fe.def.name} ${Math.ceil(fe.timer)}s`, w / 2, fpy + 15);
  }

  // Dynamic Elemental Weather Visuals!
  if (wx && wx.kind !== 'clear' && wx.intensity > 0.02) {
    const a = wx.intensity;
    if (wx.kind === 'sun') {
      const g = ctx.createRadialGradient(w * 0.15, h * 0.08, 10, w * 0.2, h * 0.15, Math.max(w, h) * 0.85);
      g.addColorStop(0, `rgba(254, 240, 138, ${(0.34 * a).toFixed(2)})`);
      g.addColorStop(0.5, `rgba(251, 146, 60, ${(0.12 * a).toFixed(2)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (wx.kind === 'rain' || wx.kind === 'storm') {
      ctx.fillStyle = wx.kind === 'storm' ? `rgba(15, 23, 42, ${(0.34 * a).toFixed(2)})` : `rgba(14, 116, 144, ${(0.18 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.55 * a).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 65; i++) {
        const rx = ((i * 97 + now * 0.45) % (w + 120)) - 60;
        const ry = ((i * 61 + now * 1.15) % (h + 60)) - 30;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 9, ry + 22);
      }
      ctx.stroke();
      if (wx.flash > 0.02) {
        ctx.fillStyle = `rgba(254, 249, 195, ${wx.flash.toFixed(2)})`;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (wx.kind === 'hail') {
      ctx.fillStyle = `rgba(165, 243, 252, ${(0.14 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(236, 254, 255, ${(0.82 * a).toFixed(2)})`;
      for (let i = 0; i < 68; i++) {
        const sx2 = ((i * 83 - now * 0.32) % w + w) % w;
        const sy2 = ((i * 53 + now * 0.48) % h + h) % h;
        const sz = (i % 3) + 2;
        ctx.fillRect(sx2, sy2, sz, sz);
      }
    } else if (wx.kind === 'mist') {
      const mg = ctx.createLinearGradient(0, 0, w, h);
      mg.addColorStop(0, `rgba(232, 121, 249, ${(0.16 * a).toFixed(2)})`);
      mg.addColorStop(1, `rgba(99, 102, 241, ${(0.18 * a).toFixed(2)})`);
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, w, h);
    } else if (wx.kind === 'sandstorm') {
      ctx.fillStyle = `rgba(180, 83, 9, ${(0.22 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(253, 230, 138, ${(0.65 * a).toFixed(2)})`;
      for (let i = 0; i < 60; i++) {
        const sx3 = ((i * 91 + now * 0.85) % w + w) % w;
        const sy3 = ((i * 57 + now * 0.16) % h + h) % h;
        ctx.fillRect(sx3, sy3, 6, 2);
      }
    } else if (wx.kind === 'starlight') {
      const sg = ctx.createLinearGradient(0, 0, w, h * 0.6);
      sg.addColorStop(0, `rgba(244, 114, 182, ${(0.18 * a).toFixed(2)})`);
      sg.addColorStop(0.5, `rgba(56, 189, 248, ${(0.16 * a).toFixed(2)})`);
      sg.addColorStop(1, `rgba(168, 85, 247, ${(0.14 * a).toFixed(2)})`);
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(253, 242, 248, ${(0.85 * a).toFixed(2)})`;
      for (let i = 0; i < 42; i++) {
        const bx = ((i * 113 + now * 0.08) % w + w) % w;
        const by = ((i * 67 + Math.sin(now * 0.002 + i) * 18) % h + h) % h;
        const tw = (Math.sin(now * 0.007 + i) > 0.2) ? 3 : 1.5;
        ctx.fillRect(bx, by, tw, tw);
      }
    } else if (wx.kind === 'delta_wind') {
      ctx.fillStyle = `rgba(16, 185, 129, ${(0.12 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = `rgba(167, 243, 208, ${(0.55 * a).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 24; i++) {
        const wx1 = ((i * 127 + now * 1.15) % (w + 140)) - 70;
        const wy1 = ((i * 61) % h);
        ctx.beginPath();
        ctx.moveTo(wx1, wy1);
        ctx.lineTo(wx1 + 54, wy1 - 6);
        ctx.stroke();
      }
    } else if (wx.kind === 'spore_bloom') {
      ctx.fillStyle = `rgba(132, 204, 22, ${(0.12 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 46; i++) {
        const px2 = ((i * 97 + Math.sin(now * 0.0015 + i) * 35) % w + w) % w;
        const py2 = ((i * 59 + now * 0.06) % h + h) % h;
        ctx.fillStyle = (i % 2 === 0) ? `rgba(190, 242, 100, ${(0.75 * a).toFixed(2)})` : `rgba(253, 224, 71, ${(0.65 * a).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px2, py2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (wx.kind === 'eclipse') {
      ctx.fillStyle = `rgba(15, 23, 42, ${(0.34 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      const eg = ctx.createRadialGradient(w * 0.5, h * 0.2, 20, w * 0.5, h * 0.2, w * 0.55);
      eg.addColorStop(0, `rgba(244, 63, 94, ${(0.22 * a).toFixed(2)})`);
      eg.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = eg;
      ctx.fillRect(0, 0, w, h);
    } else if (wx.kind === 'glassy_downpour') {
      ctx.fillStyle = `rgba(234, 88, 12, ${(0.16 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 64; i++) {
        const gx = ((i * 89 + now * 0.28) % w + w) % w;
        const gy = ((i * 53 + now * 0.85) % h + h) % h;
        ctx.fillStyle = (i % 2 === 0) ? `rgba(255, 255, 255, ${(0.85 * a).toFixed(2)})` : `rgba(253, 186, 116, ${(0.8 * a).toFixed(2)})`;
        ctx.fillRect(gx, gy, 3, 9);
      }
    } else if (wx.kind === 'oasis_fog' || wx.kind === 'steam_deluge') {
      ctx.fillStyle = `rgba(226, 232, 240, ${(0.28 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 10; i++) {
        const fx = ((i * 170 + now * 0.05) % (w + 260)) - 130;
        const fy = ((i * 83) % h);
        ctx.fillStyle = `rgba(248, 250, 252, ${(0.14 * a).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 130, 48, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (wx.kind === 'ashfall_firestorm') {
      ctx.fillStyle = `rgba(127, 29, 29, ${(0.22 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 55; i++) {
        const ax = ((i * 97 + now * 0.42) % w + w) % w;
        const ay = ((i * 61 - now * 0.35) % h + h) % h;
        ctx.fillStyle = (i % 3 === 0) ? `rgba(251, 146, 60, ${(0.85 * a).toFixed(2)})` : `rgba(148, 163, 184, ${(0.55 * a).toFixed(2)})`;
        ctx.fillRect(ax, ay, 3.5, 3.5);
      }
    } else if (wx.kind === 'whiteout_blizzard') {
      ctx.fillStyle = `rgba(224, 242, 254, ${(0.24 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(0.75 * a).toFixed(2)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 54; i++) {
        const bx = ((i * 83 + now * 1.1) % w + w) % w;
        const by = ((i * 47 + now * 0.45) % h + h) % h;
        ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 22, by + 8); ctx.stroke();
      }
    } else if (wx.kind === 'exorcism_radiance') {
      const rg = ctx.createRadialGradient(w * 0.5, 0, 20, w * 0.5, h * 0.5, w * 0.65);
      rg.addColorStop(0, `rgba(254, 240, 138, ${(0.24 * a).toFixed(2)})`);
      rg.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, w, h);
    } else if (wx.kind === 'wisp_surge') {
      ctx.fillStyle = `rgba(59, 7, 100, ${(0.22 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) {
        const wx2 = ((i * 113 + Math.sin(now * 0.002 + i) * 40) % w + w) % w;
        const wy2 = ((i * 71 - now * 0.08) % h + h) % h;
        ctx.fillStyle = `rgba(192, 132, 252, ${(0.7 * a).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(wx2, wy2, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (wx.kind === 'lush_monsoon' || wx.kind === 'freezing_rain' || wx.kind === 'short_circuit') {
      ctx.strokeStyle = wx.kind === 'short_circuit' ? `rgba(250, 204, 21, ${(0.55 * a).toFixed(2)})` : `rgba(125, 211, 252, ${(0.6 * a).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 58; i++) {
        const rx2 = ((i * 79 - now * 0.35) % w + w) % w;
        const ry2 = ((i * 53 + now * 0.95) % h + h) % h;
        ctx.beginPath(); ctx.moveTo(rx2, ry2); ctx.lineTo(rx2 - 6, ry2 + 16); ctx.stroke();
      }
    } else if (wx.kind === 'leaf_dust_devil') {
      ctx.fillStyle = `rgba(180, 83, 9, ${(0.14 * a).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) {
        const lx = ((i * 93 + now * 0.85) % w + w) % w;
        const ly = ((i * 57 + Math.sin(now * 0.006 + i) * 28) % h + h) % h;
        ctx.fillStyle = (i % 2 === 0) ? `rgba(74, 222, 128, ${(0.8 * a).toFixed(2)})` : `rgba(253, 230, 138, ${(0.7 * a).toFixed(2)})`;
        ctx.fillRect(lx, ly, 5, 3);
      }
    }

    // Sleek Top-Center Weather Pill + Live 5-Hit Weather Alchemy Meter!
    const info = (typeof WEATHER_DISPLAY_META !== 'undefined' && WEATHER_DISPLAY_META[wx.kind])
      || { txt: wx.kind.toUpperCase(), col: '#fde047' };
    if (info && state.koSlowMo <= 0) {
      const pillW = 224, pillH = 22;
      const px = Math.round((w - pillW) / 2), py = 40;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
      ctx.strokeStyle = info.col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(px, py, pillW, pillH, 11) : ctx.rect(px, py, pillW, pillH);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 8px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = info.col;
      const suffix = wx.isInnate ? 'INNATE' : `${Math.ceil(wx.timer)}s`;
      ctx.fillText(`${info.txt} • ${suffix}`, w / 2, py + 14);

      // Live Weather Alchemy Progress Bar (e.g. 🔥 3/5 -> 💎 GLASSY DOWNPOUR)
      if (wx.leadingMutation && wx.leadingMutation.count > 0) {
        const lm = wx.leadingMutation;
        const mw = 216, mh = 14;
        const mx = Math.round((w - mw) / 2), my = py + pillH + 4;
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
        ctx.fillRect(mx, my, mw, mh);
        ctx.fillStyle = lm.color || '#f97316';
        ctx.globalAlpha = 0.42;
        ctx.fillRect(mx, my, Math.round(mw * (lm.count / lm.max)), mh);
        ctx.globalAlpha = 1;
        ctx.strokeStyle = lm.color || '#f97316';
        ctx.lineWidth = 1;
        ctx.strokeRect(mx, my, mw, mh);
        ctx.font = '700 9px Inter, sans-serif';
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(`${lm.icon} ${lm.count}/${lm.max} → ${lm.label}`, w / 2, my + 10.5);
      }
    }
  }
  ctx.restore();

  // Beam Clash Tug-of-War Bar (Bottom-Center Screen Space)
  if (state.beamClash) {
    const bc = state.beamClash;
    const barW = Math.min(340, w - 40), barH = 22;
    const bx = Math.round((w - barW) / 2), by = h - 54;
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
    ctx.fillRect(bx - 4, by - 4, barW + 8, barH + 8);
    ctx.fillStyle = bc.pColor;
    ctx.fillRect(bx, by, Math.round(barW * bc.progress), barH);
    ctx.fillStyle = bc.eColor;
    ctx.fillRect(bx + Math.round(barW * bc.progress), by, barW - Math.round(barW * bc.progress), barH);
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
    ctx.strokeRect(bx - 2, by - 2, barW + 4, barH + 4);
    ctx.font = '900 10px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('MASH [J / K] TO WIN CLASH!', w / 2, by - 10);
    ctx.restore();
  }

  // QOL Phase 7: Off-Screen Rival & Item Edge Pointers
  if (state.koSlowMo <= 0) {
    const drawEdgeArrow = (wx2, wy2, col, label) => {
      const sx2 = (wx2 - camX) * sx * activeZoom + w * 0.5;
      const sy2 = (wy2 - camY) * sy * activeZoom + h * 0.5;
      if (sx2 >= 16 && sx2 <= w - 16 && sy2 >= 16 && sy2 <= h - 16) return;
      const ang = Math.atan2(sy2 - h * 0.5, sx2 - w * 0.5);
      const pad = 26;
      const ex = Math.max(pad, Math.min(w - pad, sx2));
      const ey = Math.max(pad + 26, Math.min(h - pad, sy2));
      ctx.save();
      ctx.translate(ex, ey);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.rotate(ang);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(11, -5); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill();
      ctx.rotate(-ang);
      ctx.font = '800 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, 0, 0.5);
      ctx.restore();
    };
    if (e && e.hp > 0) drawEdgeArrow(e.x, e.y, '#f43f5e', '⚡');
    if (state.pickups && state.pickups.length) {
      state.pickups.forEach(pk => drawEdgeArrow(pk.x, pk.y, '#4ade80', '🍓'));
    }
  }

  // Phase 3: Crisp 360° Mouse Aim Reticle with Magnetic Soft-Lock Highlight!
  const reticleMode = state.settings.reticle || 'auto';
  const showReticle = reticleMode !== 'off' && state.mouse && state.koSlowMo <= 0 && (reticleMode === 'always' || (state.mouse.active && (now - state.mouse.lastMoveMs) < 4500));
  if (showReticle) {
    const mx = state.mouse.screenX, my = state.mouse.screenY;
    const nearCrystal = state.rocks.some(rk => rk.kind === 'crystal' && Math.hypot(rk.x - state.mouse.worldX, rk.y - state.mouse.worldY) <= rk.r + 22);
    let softLocked = false;
    if (p && e && p.hp > 0 && e.hp > 0) {
      const phbR = (typeof getFighterHitbox === 'function') ? getFighterHitbox(p) : { x: p.x, y: p.y - 16 };
      const ehbR = (typeof getFighterHitbox === 'function') ? getFighterHitbox(e) : { x: e.x, y: e.y - 16 };
      let dAng = Math.atan2(ehbR.y - phbR.y, ehbR.x - phbR.x) - Math.atan2(state.mouse.worldY - phbR.y, state.mouse.worldX - phbR.x);
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      softLocked = Math.abs(dAng) <= 0.314;
    }
    ctx.save();
    ctx.strokeStyle = nearCrystal ? '#67e8f9' : (softLocked ? '#facc15' : 'rgba(248, 250, 252, 0.72)');
    ctx.lineWidth = (nearCrystal || softLocked) ? 2.4 : 1.8;
    const r = nearCrystal ? 11 + Math.sin(now * 0.02) * 2 : (softLocked ? 10 : 8);
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.moveTo(mx - r - 4, my); ctx.lineTo(mx - r + 3, my);
    ctx.moveTo(mx + r - 3, my); ctx.lineTo(mx + r + 4, my);
    ctx.moveTo(mx, my - r - 4); ctx.lineTo(mx, my - r + 3);
    ctx.moveTo(mx, my + r - 3); ctx.lineTo(mx, my + r + 4);
    ctx.stroke();
    ctx.restore();
  }

  // Pokéball Throw Arcs + Arcade 3-2-1-GO! Intro Banner (Screen Space)
  if (state.intro) {
    if (state.intro.active && state.intro.t < 0.62 && p && e) {
      const prog = Math.min(1, state.intro.t / 0.55);
      const drawBall = (f, fromLeft, isBossBall) => {
        const sxEnd = w * 0.5 + (f.x - camX) * sx * activeZoom;
        const syEnd = h * 0.5 + (f.y - camY) * sy * activeZoom;
        const sxStart = fromLeft ? -24 : w + 24;
        const syStart = syEnd - 120;
        const bx = sxStart + (sxEnd - sxStart) * prog;
        const arcY = Math.sin(prog * Math.PI) * -130;
        const by = syStart + (syEnd - syStart) * prog + arcY;
        const rot = prog * Math.PI * (fromLeft ? 5 : -5);
        const br = 13;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(rot);
        // Top half (Crimson Pokéball for Player, Dark/Gold Ultra Ball for Boss)
        ctx.fillStyle = isBossBall ? '#1e293b' : '#ef4444';
        ctx.beginPath(); ctx.arc(0, 0, br, Math.PI, 0); ctx.closePath(); ctx.fill();
        if (isBossBall) {
          ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(0, 0, br - 3, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
        }
        // Bottom half
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI); ctx.closePath(); ctx.fill();
        // Center band & button
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, br, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-br, 0); ctx.lineTo(br, 0); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      };
      drawBall(p, true, false);
      drawBall(e, false, true);
    }
    // 3 - 2 - 1 - GO! Arcade Countdown Text
    let bannerTxt = null, bannerCol = '#facc15', bannerScale = 1, bannerAlpha = 1;
    if (state.intro.active && state.intro.t >= 0.95) {
      const subT = (state.intro.t - 0.95) % 0.55;
      const pop = 1 + Math.max(0, 1 - subT / 0.16) * 0.45;
      bannerScale = pop;
      if (state.intro.t >= 2.05) { bannerTxt = '1'; bannerCol = '#fb7185'; }
      else if (state.intro.t >= 1.50) { bannerTxt = '2'; bannerCol = '#fb923c'; }
      else { bannerTxt = '3'; bannerCol = '#fde047'; }
    } else if (!state.intro.active && state.intro.goFade > 0) {
      bannerTxt = 'GO!';
      bannerCol = '#4ade80';
      bannerAlpha = Math.min(1, state.intro.goFade / 0.35);
      bannerScale = 1.15 + (0.55 - state.intro.goFade) * 0.5;
    }
    if (bannerTxt) {
      ctx.save();
      ctx.globalAlpha = bannerAlpha;
      ctx.translate(w * 0.5, h * 0.42);
      ctx.scale(bannerScale, bannerScale);
      ctx.font = '900 44px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#020617';
      ctx.strokeText(bannerTxt, 0, 0);
      ctx.fillStyle = bannerCol;
      ctx.fillText(bannerTxt, 0, 0);
      ctx.restore();
    }
  }

  // Tekken-Style Live Frame-Data Micro-HUD Pill (Bottom-Left Screen Space)
  if (p && p.hp > 0 && (p.frameHudTimer || 0) > 0 && state.settings.microHud !== false && state.koSlowMo <= 0) {
    const fd = (typeof MOVE_FRAME_DATA !== 'undefined' && p.lastMoveKey) ? MOVE_FRAME_DATA[p.lastMoveKey] : null;
    const adv = fd ? fd.adv : (p.lastFrameAdv || 0);
    const advStr = adv > 0 ? `+${adv}f` : `${adv}f`;
    const advCol = adv > 0 ? '#4ade80' : (adv === 0 ? '#facc15' : '#fb7185');
    const phase = (p.moveState && p.moveState !== 'idle') ? p.moveState.toUpperCase() : (p.moveHitConfirmed ? 'HIT!' : 'READY');
    const phaseCol = phase === 'STARTUP' ? '#facc15' : (phase === 'ACTIVE' ? '#38bdf8' : (phase === 'RECOVERY' ? '#fb7185' : '#4ade80'));
    const px = 14, py = h - 46;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (p.frameHudTimer || 0) * 1.4);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.strokeStyle = advCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(px, py, 204, 32, 8) : ctx.rect(px, py, 204, 32);
    ctx.fill(); ctx.stroke();
    ctx.font = '800 10px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(fd ? fd.label : 'MOVE', px + 10, py + 14);
    ctx.font = '900 11px monospace';
    ctx.fillStyle = advCol;
    ctx.fillText(advStr, px + 76, py + 14);
    ctx.font = '800 9px Inter, sans-serif';
    ctx.fillStyle = phaseCol;
    ctx.fillText(phase, px + 120, py + 14);
    // Tiny live phase progress bar
    const prog = (p.moveState && p.moveState !== 'idle' && (p.stateMaxTimer || 0) > 0)
      ? Math.max(0, Math.min(1, (p.stateTimer || 0) / p.stateMaxTimer))
      : 0;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.fillRect(px + 10, py + 21, 184, 4);
    if (prog > 0) {
      ctx.fillStyle = phaseCol;
      ctx.fillRect(px + 10, py + 21, Math.round(184 * prog), 4);
    }
    ctx.restore();
  }

  // Arcade Live Combo Meter (Top-Left Screen Space)
  if (state.combo >= 2 && state.koSlowMo <= 0) {
    const pulseScale = 1 + (state.comboPulse || 0) * 0.28;
    const rank = state.combo >= 10 ? { label: 'LEGENDARY!', col: '#f0abfc' }
      : state.combo >= 7 ? { label: 'UNSTOPPABLE!', col: '#fb7185' }
      : state.combo >= 5 ? { label: 'SUPER!', col: '#facc15' }
      : state.combo >= 3 ? { label: 'GREAT!', col: '#38bdf8' }
      : { label: 'NICE!', col: '#4ade80' };

    ctx.save();
    ctx.translate(16, 18);
    // Subtle dark arcade backing pill
    ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
    ctx.strokeStyle = rank.col;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(0, 0, 152, 56, 10) : ctx.rect(0, 0, 152, 56);
    ctx.fill();
    ctx.stroke();

    // Bouncing hit count
    ctx.save();
    ctx.translate(14, 28);
    ctx.scale(pulseScale, pulseScale);
    ctx.font = '900 18px "Press Start 2P", monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(`${state.combo}`, 2, 2);
    ctx.fillStyle = rank.col;
    ctx.fillText(`${state.combo}`, 0, 0);
    ctx.restore();

    ctx.font = '900 9px "Press Start 2P", monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('HITS', 56, 20);
    ctx.fillStyle = rank.col;
    ctx.fillText(rank.label, 56, 34);

    // Draining combo timer bar
    const pct = Math.max(0, Math.min(1, (state.comboTimer || 0) / 3.2));
    ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.fillRect(10, 44, 132, 5);
    ctx.fillStyle = rank.col;
    ctx.fillRect(10, 44, Math.round(132 * pct), 5);
    ctx.restore();
  }

  // Off-Screen Rival Edge Indicator Arrow
  if (e && e.hp > 0 && state.koSlowMo <= 0) {
    const esx = w / 2 + (e.x - camX) * sx * activeZoom;
    const esy = h / 2 + (e.y - camY) * sy * activeZoom;
    if (esx < 16 || esx > w - 16 || esy < 16 || esy > h - 16) {
      const ang = Math.atan2(esy - h / 2, esx - w / 2);
      const pad = 28;
      const ix = Math.max(pad, Math.min(w - pad, esx));
      const iy = Math.max(pad, Math.min(h - pad, esy));
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      const urgent = e.telegraphTimer > 0 || e.ultCharge >= 100;
      ctx.fillStyle = urgent ? '#facc15' : '#f43f5e';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-9, -9);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Live Corner Tactical Minimap (4x Arena Radar)
  if (w >= 420 && state.koSlowMo <= 0) {
    const mmW = Math.min(168, Math.round(w * 0.22));
    const mmH = Math.round(mmW * (state.worldH / state.worldW));
    const mmX = w - mmW - 12;
    const mmY = 12;
    const msx = mmW / state.worldW;
    const msy = mmH / state.worldH;

    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
    ctx.strokeStyle = isVerdant ? 'rgba(74, 222, 128, 0.55)' : 'rgba(251, 146, 60, 0.55)';
    ctx.lineWidth = 2;
    ctx.fillRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4);
    ctx.strokeRect(mmX - 2, mmY - 2, mmW + 4, mmH + 4);

    // Fast 2x2 sampled terrain overview for the 4x larger (100x60) world!
    const twM = Math.ceil(TILE_SIZE * 2 * msx) + 0.5;
    const thM = Math.ceil(TILE_SIZE * 2 * msy) + 0.5;
    for (let r = 0; r < GRID_ROWS; r += 2) {
      for (let c = 0; c < GRID_COLS; c += 2) {
        const k = state.grid[r][c].kind;
        if (k === 'grass') ctx.fillStyle = '#2e7d47';
        else if (k === 'ruin_border') ctx.fillStyle = '#64748b';
        else if (k === 'flagstone') ctx.fillStyle = '#b5ab96';
        else if (k === 'wet_stone') ctx.fillStyle = '#38bdf8';
        else if (k === 'clover_bed') ctx.fillStyle = '#4cb062';
        else if (k === 'starlight_clover') ctx.fillStyle = '#e879f9';
        else if (k === 'sand') ctx.fillStyle = '#b45309';
        else if (k === 'quicksand') ctx.fillStyle = '#78350f';
        else if (k === 'glass') ctx.fillStyle = '#fde047';
        else if (k === 'snow') ctx.fillStyle = '#64748b';
        else if (k === 'tall_grass') ctx.fillStyle = '#22c55e';
        else if (k === 'puddle') ctx.fillStyle = '#0284c7';
        else if (k === 'ice') ctx.fillStyle = '#67e8f9';
        else if (k === 'electrified') ctx.fillStyle = '#fde047';
        else if (k === 'burning') ctx.fillStyle = '#f97316';
        else if (k === 'scorched') ctx.fillStyle = '#292524';
        else if (k === 'magma') ctx.fillStyle = '#ea580c';
        else ctx.fillStyle = '#1e1620';
        ctx.fillRect(mmX + c * TILE_SIZE * msx, mmY + r * TILE_SIZE * msy, twM, thM);
        const mel = state.grid[r][c].elev || 0;
        if (mel > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
          ctx.fillRect(mmX + c * TILE_SIZE * msx, mmY + r * TILE_SIZE * msy, twM, thM);
        } else if (mel < 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
          ctx.fillRect(mmX + c * TILE_SIZE * msx, mmY + r * TILE_SIZE * msy, twM, thM);
        }
      }
    }
    // Trees & Rocks on minimap
    state.trees.forEach(tr => {
      if (tr.fallen) return;
      ctx.fillStyle = tr.burning > 0 ? '#facc15' : '#052e16';
      ctx.fillRect(mmX + tr.x * msx - 2, mmY + tr.y * msy - 2, 4, 4);
    });
    state.rocks.forEach(rk => {
      ctx.fillStyle = rk.kind === 'obsidian' ? '#818cf8' : '#cbd5e1';
      ctx.fillRect(mmX + rk.x * msx - 1.5, mmY + rk.y * msy - 1.5, 3, 3);
    });
    // Contested PMD Pickups on minimap (pulsing golden dots!)
    (state.pickups || []).forEach(it => {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(mmX + it.x * msx - 2.5, mmY + it.y * msy - 2.5, 5, 5);
    });
    // Clouds on minimap
    state.clouds.forEach(cl => {
      ctx.fillStyle = cl.kind === 'thunderhead' ? 'rgba(250, 204, 21, 0.55)' : 'rgba(241, 245, 249, 0.45)';
      ctx.beginPath();
      ctx.arc(mmX + cl.x * msx, mmY + cl.y * msy, Math.max(3, cl.r * msx), 0, Math.PI * 2);
      ctx.fill();
    });
    // Camera viewport rectangle
    const vwM = (BASE_VIEW_W / activeZoom) * msx;
    const vhM = (BASE_VIEW_H / activeZoom) * msy;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mmX + camX * msx - vwM / 2, mmY + camY * msy - vhM / 2, vwM, vhM);

    // Player & Rival dots
    if (p && p.hp > 0) {
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(mmX + p.x * msx, mmY + p.y * msy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (e && e.hp > 0 && !e.stealthed) {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(mmX + e.x * msx, mmY + e.y * msy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (state.koSlowMo > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 3;
    for (let r = 0; r < 18; r++) {
      const a = (r / 18) * Math.PI * 2 + now * 0.002;
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * (w * 0.25), h / 2 + Math.sin(a) * (h * 0.25));
      ctx.lineTo(w / 2 + Math.cos(a) * (w * 0.7), h / 2 + Math.sin(a) * (h * 0.7));
      ctx.stroke();
    }
    ctx.restore();
  }
  if (state.flashAlpha > 0.01) {
    ctx.save();
    ctx.fillStyle = state.flashColor;
    ctx.globalAlpha = state.flashAlpha * 0.35;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function positionFallbackSprite(el, f, sx, sy, camX, camY, zoom, w, h) {
  const screenX = w / 2 + (f.x - camX) * sx * zoom;
  const elevLift = getElevAt(f.x, f.y) * 9;
  const screenY = h / 2 + (f.y - elevLift - camY) * sy * zoom;
  if (screenX < -90 || screenX > w + 90 || screenY < -90 || screenY > h + 90) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'block';

  // Phase 6: Swap to true Mega / Gigantamax pixel sprite when Mega Evolved!
  const img = el.querySelector('img');
  if (img) {
    const megaMeta = (typeof PMD_MEGA_MANIFEST !== 'undefined') ? PMD_MEGA_MANIFEST[String(f.dex)] : null;
    const desiredSrc = (f.isMega && f.isDynamax && megaMeta && megaMeta.gmaxSprite)
      ? megaMeta.gmaxSprite
      : (f.isMega && megaMeta && megaMeta.fallbackSprite)
        ? megaMeta.fallbackSprite
        : getAnimatedSpriteUrl(f.dex);
    if (img.dataset.activeSrc !== desiredSrc) {
      img.dataset.activeSrc = desiredSrc;
      img.src = desiredSrc;
    }
  }

  const baseSize = f.isDynamax ? 132 : (f.isMega ? 98 : 78);
  const size = Math.round(baseSize * Math.min(sx, sy) * zoom);
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  const shakeX = state.shake > 0.4 ? (Math.random() - 0.5) * state.shake : 0;
  const shakeY = state.shake > 0.4 ? (Math.random() - 0.5) * state.shake : 0;
  el.style.left = `${screenX - size / 2 + shakeX}px`;
  el.style.top = `${screenY - size + 10 * sy * zoom + shakeY}px`;
  const flip = f.facing > 0 ? -1 : 1;
  const lungeScale = f.lungeTimer > 0 ? 1.16 : 1;
  el.style.transform = `scaleX(${flip * lungeScale}) scaleY(${lungeScale})`;
  el.style.filter = f.hitFlash > 0
    ? 'brightness(3.2) contrast(1.4)'
    : (f.isDynamax ? 'drop-shadow(0 0 14px #f43f5e) saturate(1.25)'
      : (f.isMega ? `drop-shadow(0 0 11px ${(f.mega && f.mega.aura) || '#f0abfc'}) saturate(1.2)` : ''));
  el.classList.toggle('hit-flash', f.hitFlash > 0);
  el.classList.toggle('ult-glow', f.ultCharge >= 100);
  el.classList.toggle('iframe-fade', f.iframe > 0);
  el.classList.toggle('stealth-fade', f.stealthed && f.iframe <= 0);
  el.style.zIndex = String(Math.floor(f.y));
}

function gameLoop(ts) {
  if (!state.running) return;
  const dt = Math.min(0.05, (ts - state.lastTs) / 1000);
  state.lastTs = ts;
  if (state.settings.showFps && els.fpsCounter) {
    state.fps.frames++;
    if (!state.fps.lastTs) state.fps.lastTs = ts;
    if (ts - state.fps.lastTs >= 500) {
      state.fps.value = Math.round((state.fps.frames * 1000) / (ts - state.fps.lastTs));
      els.fpsCounter.textContent = `${state.fps.value} FPS`;
      state.fps.frames = 0;
      state.fps.lastTs = ts;
    }
  }
  if (!state.paused && !state.gameOver) updateGame(dt);
  renderArena();
  state.rafId = requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
  const rect = els.arenaWrapper.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0) {
    els.canvas.width = Math.floor(rect.width);
    els.canvas.height = Math.floor(rect.height);
    if (state.running || state.paused || state.gameOver) renderArena();
  }
}
