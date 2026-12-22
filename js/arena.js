// ==================== ORGANIC PROCEDURAL ARENA GENERATOR (4x WORLD) ====================
function buildArenaTerrain(arenaKey) {
  state.grid = [];
  state.rocks = [];
  state.trees = [];
  state.clouds = [];
  state.vortices = [];
  state.vents = [];
  state.rollingLogs = [];
  state.afterimages = [];
  state.ambientMotes = [];
  state.landmarks = [];
  state.dirtyTerrain = true;
  state.dirtyTiles = [];

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));

  // Sea of Stars–Inspired Sunlit Grassy Boss Sanctuary (40x24, clean sightlines + 5 elementally reactive ground features!)
  const sanctMidC = (GRID_COLS - 1) * 0.5; // 19.5
  const sanctMidR = (GRID_ROWS - 1) * 0.5; // 11.5
  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) {
      const seed = ((r * 73 + c * 37 + r * c * 13) & 255);
      const isBorder = (r < 2 || r >= GRID_ROWS - 2 || c < 2 || c >= GRID_COLS - 2);
      const inPlaza = !isBorder && Math.hypot((c - sanctMidC) / 5.0, (r - sanctMidR) / 3.6) <= 1.0;
      const kind = isBorder ? 'ruin_border' : (inPlaza ? 'flagstone' : 'grass');
      row.push({
        kind,
        baseKind: kind,
        elev: 0, ramp: false, permanentPool: false,
        timer: 0, spreadCd: 0, seed, flower: -1, tuft: (seed % 3 === 0), vein: false
      });
    }
    state.grid.push(row);
  }

  // 1. Two Organic Sunken Stone-Rimmed Reflecting Pools (symmetrical NW & SE, zero blocky squares!)
  const paintCleanFeature = (cx, cy, rx, ry, kind, permPool = false) => {
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        if (Math.hypot((c - cx) / rx, (r - cy) / ry) <= 1.0) {
          const t = state.grid[r][c];
          if (t.kind === 'flagstone' || t.kind === 'ruin_border') continue;
          t.kind = kind;
          t.baseKind = kind;
          t.permanentPool = permPool;
          if (permPool) t.timer = 99;
        }
      }
    }
  };
  state.reflectingPools = [
    { x: 11 * TILE_SIZE, y: 6 * TILE_SIZE, rx: 74, ry: 48, electrified: 0, steamCd: 0 },
    { x: 28 * TILE_SIZE, y: 17 * TILE_SIZE, rx: 74, ry: 48, electrified: 0, steamCd: 0 }
  ];
  state.groundDecals = [];

  // 2. Four Dewy Clover / Wildflower Patches (flat, low-profile sunlit flower beds)
  paintCleanFeature(10, 17, 2.4, 1.8, 'clover_bed', false);
  paintCleanFeature(29, 6, 2.4, 1.8, 'clover_bed', false);
  paintCleanFeature(sanctMidC, 4.3, 2.8, 1.4, 'clover_bed', false);
  paintCleanFeature(sanctMidC, 18.7, 2.8, 1.4, 'clover_bed', false);

  // 3. Two Ancient Mossy Floor Runestones (flat solstice pads flush with the grass)
  state.runestones = [
    { x: 12.5 * TILE_SIZE, y: 12 * TILE_SIZE, r: 34, chargeType: null, color: '#94a3b8', timer: 0, cd: 0 },
    { x: 27.5 * TILE_SIZE, y: 12 * TILE_SIZE, r: 34, chargeType: null, color: '#94a3b8', timer: 0, cd: 0 }
  ];

  // 4. Four Perimeter Ancient Braziers (arena corners — flare with Signature element!)
  state.braziers = [
    { x: 2.2 * TILE_SIZE, y: 2.2 * TILE_SIZE, color: '#f97316', type: 'FIRE', flareTimer: 0 },
    { x: (GRID_COLS - 2.2) * TILE_SIZE, y: 2.2 * TILE_SIZE, color: '#f97316', type: 'FIRE', flareTimer: 0 },
    { x: 2.2 * TILE_SIZE, y: (GRID_ROWS - 2.2) * TILE_SIZE, color: '#f97316', type: 'FIRE', flareTimer: 0 },
    { x: (GRID_COLS - 2.2) * TILE_SIZE, y: (GRID_ROWS - 2.2) * TILE_SIZE, color: '#f97316', type: 'FIRE', flareTimer: 0 }
  ];

  state.sidelineTrainers = [];
  state.ambientPokemon = [];
  state.ambientMotes = [];
  state.windLanes = [];
  state.footprints = [];
  state.ripples = [];
  state.weather = {
    kind: 'clear', timer: 0, intensity: 0, flash: 0,
    scores: { sun: 0, rain: 0, storm: 0, hail: 0, mist: 0, sandstorm: 0, starlight: 0, delta_wind: 0, spore_bloom: 0, eclipse: 0 }
  };
  return;

  const baseTileKind = arenaKey === 'verdant_plains' ? 'grass'
    : (arenaKey === 'glacial_cavern' ? 'snow'
    : (arenaKey === 'sunscorched_dunes' ? 'sand'
    : (arenaKey === 'haunted_manor' ? 'manor_floor'
    : (arenaKey === 'volt_spire' ? 'metal_floor' : 'stone'))));

  for (let r = 0; r < GRID_ROWS; r++) {
    const row = [];
    for (let c = 0; c < GRID_COLS; c++) {
      const seed = ((r * 73 + c * 37 + r * c * 13 + randInt(0, 7)) & 255);
      const flower = (arenaKey === 'verdant_plains' && seed % 11 === 0) ? (seed % 4) : -1;
      const tuft = (arenaKey === 'verdant_plains' && seed % 3 === 0);
      const vein = (arenaKey !== 'verdant_plains' && seed % 9 === 0);
      row.push({
        kind: baseTileKind,
        elev: 0, ramp: false,
        timer: 0, spreadCd: 0, seed, flower, tuft, vein
      });
    }
    state.grid.push(row);
  }

  const pSpawn = activePlayer() || { x: 420, y: state.worldH * 0.5 };
  const eSpawn = activeEnemy() || { x: state.worldW - 420, y: state.worldH * 0.5 };
  const nearSpawn = (x, y, pad = 125) =>
    Math.hypot(x - pSpawn.x, y - pSpawn.y) < pad || Math.hypot(x - eSpawn.x, y - eSpawn.y) < pad;

  const paintBlob = (cx, cy, rad, kind, organicJitter = 0.42) => {
    const minC = Math.max(2, Math.floor(cx - rad - 1));
    const maxC = Math.min(GRID_COLS - 3, Math.ceil(cx + rad + 1));
    const minR = Math.max(2, Math.floor(cy - rad - 1));
    const maxR = Math.min(GRID_ROWS - 3, Math.ceil(cy + rad + 1));
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const d = Math.hypot((c - cx) * 0.9, (r - cy) * 1.05);
        if (d <= rad * (1 - organicJitter * 0.4 + Math.random() * organicJitter)) {
          const wx = (c + 0.5) * TILE_SIZE;
          const wy = (r + 0.5) * TILE_SIZE;
          if ((kind === 'magma' || kind === 'puddle') && nearSpawn(wx, wy, 105)) continue;
          state.grid[r][c].kind = kind;
        }
      }
    }
  };

  const paintWindingStream = (kind, steps, widthRad) => {
    let cx = rand(8, GRID_COLS - 9);
    let cy = rand(5, GRID_ROWS - 6);
    let ang = rand(0, Math.PI * 2);
    for (let s = 0; s < steps; s++) {
      paintBlob(cx, cy, widthRad, kind, 0.35);
      ang += rand(-0.65, 0.65);
      cx = Math.max(4, Math.min(GRID_COLS - 5, cx + Math.cos(ang) * 1.45));
      cy = Math.max(4, Math.min(GRID_ROWS - 5, cy + Math.sin(ang) * 1.45));
    }
  };

  // 0. Organic Elevation Plateaus (+1 High Ground with Ramps) & Depressions (-1 Basins)
  const paintElevation = (cx, cy, radX, radY, elevVal) => {
    const minC = Math.max(3, Math.floor(cx - radX - 1));
    const maxC = Math.min(GRID_COLS - 4, Math.ceil(cx + radX + 1));
    const minR = Math.max(3, Math.floor(cy - radY - 1));
    const maxR = Math.min(GRID_ROWS - 4, Math.ceil(cy + radY + 1));
    const placed = [];
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const d = Math.hypot((c - cx) / radX, (r - cy) / radY);
        if (d <= 0.86 + Math.random() * 0.24) {
          const wx = (c + 0.5) * TILE_SIZE;
          const wy = (r + 0.5) * TILE_SIZE;
          if (nearSpawn(wx, wy, 125)) continue;
          state.grid[r][c].elev = elevVal;
          placed.push([r, c]);
        }
      }
    }
    // Carve natural ramps on edges of High Ground plateaus so fighters can walk or dash up
    if (elevVal > 0 && placed.length > 6) {
      const edgeTiles = placed.filter(([r, c]) =>
        (state.grid[r + 1] && state.grid[r + 1][c].elev < elevVal) ||
        (state.grid[r - 1] && state.grid[r - 1][c].elev < elevVal) ||
        (state.grid[r][c + 1] && state.grid[r][c + 1].elev < elevVal) ||
        (state.grid[r][c - 1] && state.grid[r][c - 1].elev < elevVal)
      );
      for (let k = 0; k < Math.min(3, edgeTiles.length); k++) {
        const [rr, cc] = edgeTiles[Math.floor((k + 0.5) * edgeTiles.length / 3)];
        state.grid[rr][cc].ramp = true;
      }
    }
  };

  // Phase 7: Cleaner, less cluttered topography (6-7 plateaus, 4-5 basins) for wide tactical sightlines!
  const plateauCount = randInt(6, 7);
  for (let i = 0; i < plateauCount; i++) {
    paintElevation(rand(7, GRID_COLS - 8), rand(5, GRID_ROWS - 6), rand(3.4, 5.2), rand(2.6, 4.0), 1);
  }
  const basinCount = randInt(4, 5);
  for (let i = 0; i < basinCount; i++) {
    paintElevation(rand(7, GRID_COLS - 8), rand(5, GRID_ROWS - 6), rand(3.0, 4.6), rand(2.4, 3.6), -1);
  }

  if (arenaKey === 'verdant_plains') {
    // 1. Sweeping Kalos woodland rivers & natural rain ponds
    paintWindingStream('puddle', randInt(16, 22), 1.65);
    paintWindingStream('puddle', randInt(10, 15), 1.35);
    const pondCount = randInt(6, 9);
    for (let i = 0; i < pondCount; i++) {
      paintBlob(rand(6, GRID_COLS - 7), rand(4, GRID_ROWS - 5), rand(1.8, 3.0), 'puddle', 0.45);
    }

    // 2. Vast wild Tall Grass meadows & ambush thickets
    const patchCount = randInt(28, 36);
    for (let i = 0; i < patchCount; i++) {
      const cx = rand(4, GRID_COLS - 5);
      const cy = rand(4, GRID_ROWS - 5);
      const rad = rand(2.2, 4.0);
      const minC = Math.max(2, Math.floor(cx - rad - 1));
      const maxC = Math.min(GRID_COLS - 3, Math.ceil(cx + rad + 1));
      const minR = Math.max(2, Math.floor(cy - rad - 1));
      const maxR = Math.min(GRID_ROWS - 3, Math.ceil(cy + rad + 1));
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          if (state.grid[r][c].kind !== 'grass') continue;
          const d = Math.hypot((c - cx) * 0.85, (r - cy) * 1.1);
          if (d <= rad * (0.68 + Math.random() * 0.5)) state.grid[r][c].kind = 'tall_grass';
        }
      }
    }

    // 3. Monumental Kalos-scale Oak & Pine groves (much larger, towering canopies!)
    const groveCenters = Array.from({ length: randInt(12, 16) }, () => ({
      x: rand(140, state.worldW - 140),
      y: rand(130, state.worldH - 130)
    }));
    let treeId = 1;
    for (let attempt = 0; attempt < 360 && state.trees.length < 44; attempt++) {
      let tx, ty;
      if (attempt < 200) {
        const g = groveCenters[attempt % groveCenters.length];
        tx = g.x + rand(-220, 220);
        ty = g.y + rand(-180, 180);
      } else {
        tx = rand(110, state.worldW - 110);
        ty = rand(110, state.worldH - 110);
      }
      if (tx < 100 || tx > state.worldW - 100 || ty < 100 || ty > state.worldH - 100) continue;
      if (nearSpawn(tx, ty, 200)) continue;
      const ti = state.grid[Math.floor(ty / TILE_SIZE)]?.[Math.floor(tx / TILE_SIZE)];
      if (!ti || ti.kind === 'puddle') continue;
      if (state.trees.some(tr => Math.hypot(tr.x - tx, tr.y - ty) < 168)) continue;
      state.trees.push({
        id: treeId++, x: tx, y: ty,
        trunkR: 18, canopyR: rand(56, 76),
        hp: 65, maxHp: 65,
        kind: Math.random() < 0.65 ? 'oak' : 'pine',
        hasHive: (treeId <= 7),
        burning: 0, burnSpreadCd: 0,
        fallen: false, fallAngle: 0, logTimer: 0,
        seed: randInt(0, 255)
      });
    }

    // 4. Organic mossy boulder clusters across the 4x world
    let rockId = 1;
    for (let attempt = 0; attempt < 200 && state.rocks.length < 24; attempt++) {
      const rx = rand(120, state.worldW - 120);
      const ry = rand(110, state.worldH - 110);
      if (nearSpawn(rx, ry, 180)) continue;
      const ti = state.grid[Math.floor(ry / TILE_SIZE)]?.[Math.floor(rx / TILE_SIZE)];
      if (!ti || ti.kind === 'puddle') continue;
      if (state.trees.some(tr => Math.hypot(tr.x - rx, tr.y - ry) < 110)) continue;
      if (state.rocks.some(rk => Math.hypot(rk.x - rx, rk.y - ry) < 125)) continue;
      state.rocks.push({
        id: rockId++, x: rx, y: ry,
        r: rand(22, 29), hp: 55, maxHp: 55, kind: 'boulder', magnetized: 0, zapCd: 0
      });
    }
  } else if (arenaKey === 'glacial_cavern') {
    // Glacial Cavern: Vast frozen turquoise ice lakes, cold springs, giant frosted pines & Crystal Pillars!
    paintWindingStream('ice', randInt(16, 22), 2.0);
    paintWindingStream('ice', randInt(10, 15), 1.65);
    const lakeCount = randInt(7, 10);
    for (let i = 0; i < lakeCount; i++) {
      paintBlob(rand(6, GRID_COLS - 7), rand(4, GRID_ROWS - 5), rand(2.2, 3.6), 'ice', 0.4);
    }
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (state.grid[r][c].kind === 'ice') state.grid[r][c].timer = 999;
      }
    }
    for (let i = 0; i < 3; i++) {
      paintBlob(rand(10, GRID_COLS - 11), rand(6, GRID_ROWS - 7), 2.0, 'puddle', 0.4);
    }

    // Giant Frosted Pine Trees
    let treeId = 1;
    for (let attempt = 0; attempt < 220 && state.trees.length < 26; attempt++) {
      const tx = rand(110, state.worldW - 110);
      const ty = rand(105, state.worldH - 105);
      if (nearSpawn(tx, ty, 195)) continue;
      const ti = state.grid[Math.floor(ty / TILE_SIZE)]?.[Math.floor(tx / TILE_SIZE)];
      if (!ti || ti.kind === 'ice' || ti.kind === 'puddle') continue;
      if (state.trees.some(tr => Math.hypot(tr.x - tx, tr.y - ty) < 175)) continue;
      state.trees.push({
        id: treeId++, x: tx, y: ty,
        trunkR: 18, canopyR: rand(54, 72),
        hp: 65, maxHp: 65, kind: 'pine',
        burning: 0, burnSpreadCd: 0, fallen: false, fallAngle: 0, logTimer: 0,
        seed: randInt(0, 255)
      });
    }

    // Beam-Reflecting Crystal Pillars!
    let rockId = 1;
    for (let attempt = 0; attempt < 220 && state.rocks.length < 24; attempt++) {
      const rx = rand(120, state.worldW - 120);
      const ry = rand(110, state.worldH - 110);
      if (nearSpawn(rx, ry, 180)) continue;
      if (state.trees.some(tr => Math.hypot(tr.x - rx, tr.y - ry) < 110)) continue;
      if (state.rocks.some(rk => Math.hypot(rk.x - rx, rk.y - ry) < 135)) continue;
      state.rocks.push({
        id: rockId++, x: rx, y: ry,
        r: rand(23, 28), hp: 65, maxHp: 65, kind: 'crystal', magnetized: 0, zapCd: 0
      });
    }
  } else if (arenaKey === 'sunscorched_dunes') {
    // Sunscorched Dunes: Golden desert sands, swirling Quicksand Pits in Basins, rare Oases & Sandstone Mesas!
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        if (state.grid[r][c].elev < 0 && Math.random() < 0.72) {
          state.grid[r][c].kind = 'quicksand';
        }
      }
    }
    for (let i = 0; i < 4; i++) {
      paintBlob(rand(8, GRID_COLS - 9), rand(6, GRID_ROWS - 7), rand(1.6, 2.4), 'puddle', 0.4);
    }
    let treeId = 1;
    for (let attempt = 0; attempt < 160 && state.trees.length < 18; attempt++) {
      const tx = rand(120, state.worldW - 120);
      const ty = rand(110, state.worldH - 110);
      if (nearSpawn(tx, ty, 195)) continue;
      const ti = state.grid[Math.floor(ty / TILE_SIZE)]?.[Math.floor(tx / TILE_SIZE)];
      if (!ti || ti.kind === 'quicksand' || ti.kind === 'puddle') continue;
      if (state.trees.some(tr => Math.hypot(tr.x - tx, tr.y - ty) < 190)) continue;
      state.trees.push({
        id: treeId++, x: tx, y: ty,
        trunkR: 17, canopyR: rand(50, 66), hp: 55, maxHp: 55, kind: 'oak',
        burning: 0, burnSpreadCd: 0, fallen: false, fallAngle: 0, logTimer: 0, seed: randInt(0, 255)
      });
    }
    let rockId = 1;
    for (let attempt = 0; attempt < 220 && state.rocks.length < 24; attempt++) {
      const rx = rand(120, state.worldW - 120);
      const ry = rand(110, state.worldH - 110);
      if (nearSpawn(rx, ry, 180)) continue;
      if (state.trees.some(tr => Math.hypot(tr.x - rx, tr.y - ry) < 110)) continue;
      if (state.rocks.some(rk => Math.hypot(rk.x - rx, rk.y - ry) < 130)) continue;
      state.rocks.push({
        id: rockId++, x: rx, y: ry,
        r: rand(22, 29), hp: 60, maxHp: 60, kind: 'boulder', magnetized: 0, zapCd: 0
      });
    }
  } else if (arenaKey === 'haunted_manor') {
    // 5. Haunted Manor: Moonlit Gothic Ballroom, Arcane Rug Center, 4 Candelabra Pillars & Balcony Ridges!
    const midC = Math.floor(GRID_COLS / 2), midR = Math.floor(GRID_ROWS / 2);
    // Flanking elevated gothic balconies with grand stair ramps
    paintElevation(midC - 16, midR - 9, 5.2, 3.4, 1);
    paintElevation(midC + 16, midR - 9, 5.2, 3.4, 1);
    paintElevation(midC - 16, midR + 10, 5.0, 3.2, 1);
    paintElevation(midC + 16, midR + 10, 5.0, 3.2, 1);

    // 4 ornate candelabra stone pillars around the ballroom (prime Ghost terrain-phase spots!)
    let rockId = 1;
    const pillarOffsets = [[-10, -6], [10, -6], [-10, 6], [10, 6]];
    pillarOffsets.forEach(([dc, dr]) => {
      const rx = (midC + dc + 0.5) * TILE_SIZE;
      const ry = (midR + dr + 0.5) * TILE_SIZE;
      state.rocks.push({ id: rockId++, x: rx, y: ry, r: 24, hp: 80, maxHp: 80, kind: 'manor_pillar', magnetized: 0, zapCd: 0 });
      state.landmarks.push({ kind: 'candelabra', x: rx, y: ry - 18 });
    });
    // Outer gothic pillars & spectral mist pockets
    for (let attempt = 0; attempt < 120 && state.rocks.length < 18; attempt++) {
      const rx = rand(140, state.worldW - 140);
      const ry = rand(120, state.worldH - 120);
      if (nearSpawn(rx, ry, 200) || Math.hypot(rx - state.worldW * 0.5, ry - state.worldH * 0.5) < 340) continue;
      if (state.rocks.some(rk => Math.hypot(rk.x - rx, rk.y - ry) < 160)) continue;
      state.rocks.push({ id: rockId++, x: rx, y: ry, r: 22, hp: 70, maxHp: 70, kind: 'manor_pillar', magnetized: 0, zapCd: 0 });
    }
  } else if (arenaKey === 'volt_spire') {
    // 6. Volt Spire: High-Tech Power Plant, Energy Conduit Trenches, Catwalk Bridges & 6 Symmetrical Tesla Pylons!
    const midC = Math.floor(GRID_COLS / 2), midR = Math.floor(GRID_ROWS / 2);
    // Two glowing energy conduit trenches flanking the central platform
    for (let r = midR - 12; r <= midR + 12; r++) {
      for (const tc of [midC - 10, midC - 9, midC + 9, midC + 10]) {
        if (state.grid[r] && state.grid[r][tc]) {
          state.grid[r][tc].kind = 'conduit';
          state.grid[r][tc].elev = -1;
        }
      }
    }
    // Two Metallic Catwalk Bridges spanning the trenches cleanly!
    for (let dc = -11; dc <= 11; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (Math.abs(dc) >= 8 && Math.abs(dc) <= 11) {
          const t = state.grid[midR + dr]?.[midC + dc];
          if (t) { t.kind = 'bridge'; t.elev = 0; }
        }
      }
    }
    // 6 Symmetrical Crackling Tesla Coil Pylons (3 per side, pre-magnetized!)
    let rockId = 1;
    const pylonCols = [-14, 14];
    const pylonRows = [-7, 0, 7];
    pylonCols.forEach(dc => {
      pylonRows.forEach(dr => {
        const rx = (midC + dc + 0.5) * TILE_SIZE;
        const ry = (midR + dr + 0.5) * TILE_SIZE;
        state.rocks.push({ id: rockId++, x: rx, y: ry, r: 23, hp: 85, maxHp: 85, kind: 'tesla_pylon', magnetized: 999, zapCd: 0 });
      });
    });
    // Tiered metal deck plateaus on outer flanks
    paintElevation(midC - 21, midR - 8, 4.6, 3.2, 1);
    paintElevation(midC + 21, midR - 8, 4.6, 3.2, 1);
    paintElevation(midC - 21, midR + 8, 4.6, 3.2, 1);
    paintElevation(midC + 21, midR + 8, 4.6, 3.2, 1);
  } else {
    // Obsidian Gorge: Massive winding magma canyons + lava lakes + towering charred trees + obsidian monoliths + Magma Vents!
    paintWindingStream('magma', randInt(16, 22), 1.55);
    paintWindingStream('magma', randInt(12, 16), 1.35);
    const ventPools = randInt(7, 11);
    for (let i = 0; i < ventPools; i++) {
      paintBlob(rand(6, GRID_COLS - 7), rand(4, GRID_ROWS - 5), rand(1.8, 3.0), 'magma', 0.42);
    }

    // Towering charred volcanic trees along ridges
    let treeId = 1;
    for (let attempt = 0; attempt < 220 && state.trees.length < 28; attempt++) {
      const tx = rand(110, state.worldW - 110);
      const ty = rand(105, state.worldH - 105);
      if (nearSpawn(tx, ty, 195)) continue;
      const ti = state.grid[Math.floor(ty / TILE_SIZE)]?.[Math.floor(tx / TILE_SIZE)];
      if (!ti || ti.kind === 'magma') continue;
      if (state.trees.some(tr => Math.hypot(tr.x - tx, tr.y - ty) < 175)) continue;
      state.trees.push({
        id: treeId++, x: tx, y: ty,
        trunkR: 18, canopyR: rand(52, 68),
        hp: 58, maxHp: 58,
        kind: 'charred',
        burning: 0, burnSpreadCd: 0,
        fallen: false, fallAngle: 0, logTimer: 0,
        seed: randInt(0, 255)
      });
    }

    // Asymmetric Obsidian Monolith ridges
    let rockId = 1;
    for (let attempt = 0; attempt < 220 && state.rocks.length < 26; attempt++) {
      const rx = rand(115, state.worldW - 115);
      const ry = rand(105, state.worldH - 105);
      if (nearSpawn(rx, ry, 180)) continue;
      const ti = state.grid[Math.floor(ry / TILE_SIZE)]?.[Math.floor(rx / TILE_SIZE)];
      if (!ti || ti.kind === 'magma') continue;
      if (state.trees.some(tr => Math.hypot(tr.x - rx, tr.y - ry) < 110)) continue;
      if (state.rocks.some(rk => Math.hypot(rk.x - rx, rk.y - ry) < 130)) continue;
      state.rocks.push({
        id: rockId++, x: rx, y: ry,
        r: rand(23, 30), hp: 65, maxHp: 65, kind: 'obsidian', magnetized: 0, zapCd: 0
      });
    }

    // Telegraphed Explosive Magma Vents!
    for (let attempt = 0; attempt < 160 && state.vents.length < 14; attempt++) {
      const vx = rand(160, state.worldW - 160);
      const vy = rand(130, state.worldH - 130);
      if (nearSpawn(vx, vy, 160)) continue;
      if (state.vents.some(v => Math.hypot(v.x - vx, v.y - vy) < 210)) continue;
      state.vents.push({ x: vx, y: vy, r: 30, timer: rand(4.5, 9.5), telegraph: 0, cd: 0 });
    }
  }

  // Living ambient motes across the expanded 4096x2432 world
  const moteCount = arenaKey === 'verdant_plains' ? 220 : (arenaKey === 'glacial_cavern' ? 260 : 240);
  for (let i = 0; i < moteCount; i++) {
    state.ambientMotes.push({
      x: Math.random() * state.worldW,
      y: Math.random() * state.worldH,
      vx: arenaKey === 'verdant_plains' ? (12 + Math.random() * 18) : (arenaKey === 'glacial_cavern' ? (-14 - Math.random() * 16) : (arenaKey === 'sunscorched_dunes' ? (24 + Math.random() * 26) : ((Math.random() - 0.5) * 18))),
      vy: arenaKey === 'verdant_plains' ? ((Math.random() - 0.5) * 12) : (arenaKey === 'glacial_cavern' ? (18 + Math.random() * 24) : (arenaKey === 'sunscorched_dunes' ? ((Math.random() - 0.5) * 10) : (-16 - Math.random() * 26))),
      size: 1.6 + Math.random() * 2.6,
      phase: Math.random() * Math.PI * 2,
      bright: Math.random() > 0.42
    });
  }

  // Curated Centerpiece Landmarks, Battle Rings & Bridges for ALL 6 Arenas!
  const midC = Math.floor(GRID_COLS / 2), midR = Math.floor(GRID_ROWS / 2);
  const cxW = state.worldW * 0.5, cyW = state.worldH * 0.5;
  for (let dr = -6; dr <= 6; dr++) {
    for (let dc = -7; dc <= 7; dc++) {
      const d = Math.hypot(dc / 7, dr / 6);
      const t = state.grid[midR + dr]?.[midC + dc];
      if (!t) continue;
      if (arenaKey === 'glacial_cavern') {
        if (d <= 0.72) { t.kind = 'ice'; t.elev = 0; }
        else if (d <= 1.0) { t.kind = 'ruin_floor'; t.elev = 0; }
      } else if (d <= 0.88) {
        t.kind = 'ruin_floor';
        t.elev = 0;
      }
    }
  }
  state.landmarks.push({ kind: 'center_ring', arenaKey, x: cxW, y: cyW, rx: 7 * TILE_SIZE, ry: 6 * TILE_SIZE });

  if (arenaKey === 'verdant_plains') {
    // Twin curved crystal streams on West & East approaches + 2 Wooden Footbridges!
    for (let dr = -9; dr <= 9; dr++) {
      for (const sc of [midC - 10, midC + 10]) {
        const curve = Math.round(Math.sin(dr * 0.35) * 1.2);
        for (let dc = -1; dc <= 1; dc++) {
          const t = state.grid[midR + dr]?.[sc + curve + dc];
          if (t) { t.kind = 'puddle'; t.elev = -1; }
        }
      }
    }
    for (const bc of [midC - 10, midC + 10]) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const t = state.grid[midR + dr]?.[bc + dc];
          if (t) { t.kind = 'bridge'; t.elev = 0; }
        }
      }
    }
  } else if (arenaKey === 'obsidian_gorge') {
    // Magma moat ring around central basalt platform + 2 Natural Obsidian Arch Bridges!
    for (let dr = -9; dr <= 9; dr++) {
      for (let dc = -10; dc <= 10; dc++) {
        const d = Math.hypot(dc / 10, dr / 9);
        const t = state.grid[midR + dr]?.[midC + dc];
        if (t && d > 0.76 && d <= 0.96) { t.kind = 'magma'; t.elev = -1; }
      }
    }
    for (const bc of [midC - 9, midC + 9]) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const t = state.grid[midR + dr]?.[bc + dc];
          if (t) { t.kind = 'bridge'; t.elev = 0; }
        }
      }
    }
  } else if (arenaKey === 'glacial_cavern') {
    // 6 Symmetrical Glowing Cyan Crystal Pillars around the Frozen Lake for beam ricochets!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const rx = cxW + Math.cos(a) * 235;
      const ry = cyW + Math.sin(a) * 190;
      state.rocks.push({ id: 900 + i, x: rx, y: ry, r: 23, hp: 75, maxHp: 75, kind: 'crystal', magnetized: 0, zapCd: 0 });
    }
  } else if (arenaKey === 'sunscorched_dunes') {
    // Palm-shaded turquoise Oasis Pool north of courtyard + 4 Sandstone Obelisks!
    paintBlob(midC, midR - 9, 2.6, 'puddle', 0.25);
    const obOffsets = [[-7, -4], [7, -4], [-7, 4], [7, 4]];
    obOffsets.forEach(([dc, dr], i) => {
      const rx = (midC + dc + 0.5) * TILE_SIZE;
      const ry = (midR + dr + 0.5) * TILE_SIZE;
      state.rocks.push({ id: 910 + i, x: rx, y: ry, r: 21, hp: 75, maxHp: 75, kind: 'obelisk', magnetized: 0, zapCd: 0 });
    });
  }

  // Terrain Revamp: Natural Wind Slipstream Lanes (+35% movement speed surge!)
  state.windLanes = [];
  state.ripples = [];
  state.footprints = [];
  const laneOffsets = [
    { x: cxW - 310, y: cyW - 110, len: 210, ang: 0.12 },
    { x: cxW + 310, y: cyW + 110, len: 210, ang: Math.PI + 0.12 },
    { x: cxW,       y: cyW - 230, len: 240, ang: 0 },
    { x: cxW,       y: cyW + 230, len: 240, ang: Math.PI }
  ];
  laneOffsets.forEach(l => state.windLanes.push({ ...l, w: 58, phase: Math.random() * Math.PI * 2 }));

  // Terrain Revamp: Wild Ambient Pokémon living in each biome!
  state.ambientPokemon = [];
  const biomeAmb = {
    verdant_plains:    [{ slug: 'butterfree', fly: true }, { slug: 'pidgey', fly: true }, { slug: 'oddish', fly: false }],
    obsidian_gorge:    [{ slug: 'slugma', fly: false }, { slug: 'torkoal', fly: false }, { slug: 'geodude', fly: false }],
    glacial_cavern:    [{ slug: 'spheal', fly: false }, { slug: 'snorunt', fly: false }],
    sunscorched_dunes: [{ slug: 'trapinch', fly: false }, { slug: 'cacnea', fly: false }],
    haunted_manor:     [{ slug: 'litwick', fly: true }, { slug: 'misdreavus', fly: true }],
    volt_spire:        [{ slug: 'magnemite', fly: true }, { slug: 'rotom', fly: true }]
  };
  const ambPool = biomeAmb[arenaKey] || biomeAmb.verdant_plains;
  for (let i = 0; i < 14; i++) {
    const pick = ambPool[i % ambPool.length];
    const ax = cxW + (Math.random() - 0.5) * 1180;
    const ay = cyW + (Math.random() - 0.5) * 700;
    const aAng = Math.random() * Math.PI * 2;
    state.ambientPokemon.push({
      slug: pick.slug,
      fly: pick.fly,
      src: `assets/ambient/${pick.slug}.png`,
      x: Math.max(100, Math.min(state.worldW - 100, ax)),
      y: Math.max(100, Math.min(state.worldH - 100, ay)),
      vx: Math.cos(aAng) * (pick.fly ? 44 : 20),
      vy: Math.sin(aAng) * (pick.fly ? 30 : 14),
      facing: Math.cos(aAng) >= 0 ? 1 : -1,
      wanderTimer: 1.5 + Math.random() * 3.0,
      hopPhase: Math.random() * Math.PI * 2,
      scaredTimer: 0
    });
  }

  // Terrain Revamp: Sideline Trainers watching & cheering from elevated viewing decks!
  const pTr = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === state.trainerId) || TRAINERS[0]) : null;
  const eTr = (typeof TRAINERS !== 'undefined') ? (TRAINERS.find(t => t.id === state.activeRivalTrainerId) || TRAINERS[5]) : null;
  state.sidelineTrainers = [
    {
      side: 'player',
      name: pTr ? pTr.name : 'Trainer',
      sprite: pTr ? pTr.sprite : 'assets/trainers/ash.png',
      color: '#6366f1',
      x: cxW - 310,
      y: cyW - 210,
      facing: 1,
      cheerTimer: 0,
      emote: ''
    },
    {
      side: 'rival',
      name: eTr ? eTr.name : 'Rival',
      sprite: eTr ? eTr.sprite : 'assets/trainers/blue.png',
      color: '#f43f5e',
      x: cxW + 310,
      y: cyW - 210,
      facing: -1,
      cheerTimer: 0,
      emote: ''
    }
  ];
  // Initialize Innate Biome Weather for this Arena!
  const wCfg = (typeof ARENA_WEATHER_CONFIG !== 'undefined' && ARENA_WEATHER_CONFIG[arenaKey])
    || { innate: 'sunlit_breeze', mutations: [] };
  state.weather = {
    kind: wCfg.innate,
    innateKind: wCfg.innate,
    isInnate: true,
    timer: 0,
    intensity: 0.72,
    flash: 0,
    scores: {},
    alchemyCounts: {},
    leadingMutation: null
  };
}

function triggerSidelineCheer(isPlayerSide, emote = '🔥') {
  if (!state.sidelineTrainers) return;
  const st = state.sidelineTrainers.find(t => t.side === (isPlayerSide ? 'player' : 'rival'));
  if (st) {
    st.cheerTimer = 1.45;
    st.emote = emote;
  }
}

function scatterAmbientPokemon(x, y, radius = 220) {
  if (!state.ambientPokemon) return;
  for (const am of state.ambientPokemon) {
    const dx = am.x - x, dy = am.y - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < radius) {
      const spd = am.fly ? 190 : 120;
      am.vx = (dx / d) * spd;
      am.vy = (dy / d) * spd;
      am.facing = am.vx >= 0 ? 1 : -1;
      am.scaredTimer = 1.4;
    }
  }
}

function markTileDirty(r, c) {
  if (!state.dirtyTiles) state.dirtyTiles = [];
  state.dirtyTiles.push([r, c]);
}

function getTileAt(x, y) {
  const c = Math.floor(x / TILE_SIZE);
  const r = Math.floor(y / TILE_SIZE);
  if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return null;
  return { tile: state.grid[r][c], r, c };
}

function getElevAt(x, y) {
  const ti = getTileAt(x, y);
  return ti ? (ti.tile.elev || 0) : 0;
}

function spawnCloud(x, y, kind, ownerIsPlayer) {
  // Avoid stacking too many clouds in exact same spot
  const existing = state.clouds.find(cl => Math.hypot(cl.x - x, cl.y - y) < 42);
  if (existing) {
    existing.kind = kind;
    existing.life = 5.5;
    existing.maxLife = 5.5;
    return;
  }
  state.clouds.push({
    x: Math.max(60, Math.min(state.worldW - 60, x)),
    y: Math.max(60, Math.min(state.worldH - 60, y)),
    r: 58,
    kind,
    ownerIsPlayer,
    life: 5.5,
    maxLife: 5.5,
    tick: 0.5
  });
}

function spawnVortex(x, y, kind, ownerIsPlayer, vx = 0, vy = 0) {
  if (!state.vortices) state.vortices = [];
  if (state.vortices.length >= 4) state.vortices.shift();
  state.vortices.push({
    x, y, kind, ownerIsPlayer,
    vx: vx || (Math.random() - 0.5) * 90,
    vy: vy || (Math.random() - 0.5) * 90,
    r: 56, life: 5.5, maxLife: 5.5, tick: 0.25
  });
}

function detonateMagmaVent(vent, ownerIsPlayer) {
  if (!vent || vent.cd > 0) return;
  vent.cd = 8.0;
  vent.telegraph = 0;
  vent.timer = 7.5 + Math.random() * 4;
  state.shake = Math.max(state.shake, 12);
  sound.ult();
  spawnHitSpark(vent.x, vent.y - 12, 'explosion', 1.4, 0.36);
  spawnParticles(vent.x, vent.y - 10, '#f97316', 24, 240);
  state.slashes.push({
    x: vent.x, y: vent.y, angle: 0, radius: 110, color: '#f97316', vfx: 'vent', life: 0.35, maxLife: 0.35, isRing: true
  });
  recordReaction(vent.x, vent.y, '🌋 MAGMA ERUPTION!', '#fb923c');
  [activePlayer(), activeEnemy()].forEach(f => {
    if (f && f.hp > 0 && Math.hypot(f.x - vent.x, f.y - vent.y) <= 110) {
      applyStatus(f, 'burn', 4.0);
      applyDamage(null, f, 16, 'FIRE', f === activeEnemy(), true, false, false);
    }
  });
}

function carveCrater(x, y, tileRad = 2.0, scarKind = 'rubble') {
  const now = performance.now();
  if (now - (carveCrater._last || 0) < 420) return;
  carveCrater._last = now;
  const cc = Math.floor(x / TILE_SIZE);
  const rr = Math.floor(y / TILE_SIZE);
  const minC = Math.max(2, Math.floor(cc - tileRad));
  const maxC = Math.min(GRID_COLS - 3, Math.ceil(cc + tileRad));
  const minR = Math.max(2, Math.floor(rr - tileRad));
  const maxR = Math.min(GRID_ROWS - 3, Math.ceil(rr + tileRad));
  let changed = 0;
  let crumbledCliff = false;
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (Math.hypot(c - cc, r - rr) > tileRad) continue;
      const t = state.grid[r][c];
      if ((t.elev || 0) > -1) {
        if ((t.elev || 0) > 0) crumbledCliff = true;
        t.elev = Math.max(-1, (t.elev || 0) - 1);
        t.ramp = false;
        changed++;
      }
      if (t.kind !== 'magma' && t.kind !== 'puddle') {
        t.kind = (state.arenaKey === 'obsidian_gorge' && Math.hypot(c - cc, r - rr) < 0.9) ? 'magma' : scarKind;
      }
    }
  }
  if (changed > 0) {
    if (state.stats) state.stats.cratersCarved += 1;
    spawnParticles(x, y, '#94a3b8', 18, 220);
    if (crumbledCliff) recordReaction(x, y - 16, '🪨 CLIFF CRUMBLED!', '#fb923c');
  }
}

function applyWeatherMutationEnterEffect(targetKind) {
  const p = activePlayer(), e = activeEnemy();
  const midX = (p && e) ? (p.x + e.x) * 0.5 : state.worldW * 0.5;
  const midY = (p && e) ? (p.y + e.y) * 0.5 : state.worldH * 0.5;
  if (targetKind === 'glassy_downpour') {
    // Fuse sand into razor glass hazard tiles around the battle!
    for (let i = 0; i < 36; i++) {
      const rx = Math.max(96, Math.min(state.worldW - 96, midX + (Math.random() - 0.5) * 760));
      const ry = Math.max(96, Math.min(state.worldH - 96, midY + (Math.random() - 0.5) * 520));
      const ti = getTileAt(rx, ry);
      if (ti && (ti.tile.kind === 'sand' || ti.tile.kind === 'quicksand')) {
        ti.tile.kind = 'glass';
        ti.tile.timer = 22;
      }
    }
  } else if (targetKind === 'leaf_dust_devil') {
    for (let i = 0; i < 2; i++) {
      const a = Math.random() * Math.PI * 2;
      spawnVortex(midX + Math.cos(a) * 180, midY + Math.sin(a) * 140, 'blizzard', true, Math.cos(a + 1.5) * 115, Math.sin(a + 1.5) * 115);
    }
  } else if (targetKind === 'brittle_permafrost') {
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        if (state.grid[r][c].kind === 'magma') { state.grid[r][c].kind = 'ice'; state.grid[r][c].timer = 22; }
      }
    }
  } else if (targetKind === 'lush_monsoon') {
    for (let r = 2; r < GRID_ROWS - 2; r++) {
      for (let c = 2; c < GRID_COLS - 2; c++) {
        if (state.grid[r][c].kind === 'burning' || state.grid[r][c].kind === 'scorched') {
          state.grid[r][c].kind = 'tall_grass';
        }
      }
    }
  } else if (targetKind === 'magnetic_overdrive') {
    state.rocks.forEach(rk => { rk.magnetized = Math.max(rk.magnetized || 0, 22); });
  } else if (targetKind === 'exorcism_radiance') {
    [p, e].forEach(f => {
      if (f && f.phasedInTerrain) {
        f.phasedInTerrain = false;
        f.phaseHideTimer = 0;
        addPopup(f.x, f.y - 64, '🌟 EXORCISED!', '#fde047', 1.0);
      }
    });
  }
}

function shiftWeatherFromElement(element, weight = 1) {
  const w = state.weather;
  if (!w) return;
  const cfg = (typeof ARENA_WEATHER_CONFIG !== 'undefined') ? ARENA_WEATHER_CONFIG[state.arenaKey] : null;
  if (cfg && cfg.mutations) {
    const mut = cfg.mutations.find(m => m.types.includes(element));
    if (mut && w.kind !== mut.target) {
      if (!w.alchemyCounts) w.alchemyCounts = {};
      const nextCnt = (w.alchemyCounts[mut.target] || 0) + 1;
      w.alchemyCounts[mut.target] = nextCnt;
      w.leadingMutation = { target: mut.target, count: Math.min(5, nextCnt), max: 5, label: mut.label, icon: mut.icon, color: mut.color };
      if (nextCnt >= 5) {
        w.kind = mut.target;
        w.isInnate = false;
        w.timer = (state.trainerId === 'zinnia') ? 26.0 : 22.0;
        w.intensity = 0.25;
        w.alchemyCounts = {};
        w.leadingMutation = null;
        applyWeatherMutationEnterEffect(mut.target);
        sound.ult();
        showBanner(`⚡ ${mut.label}!`, 1250);
      }
      return;
    }
  }
}

function triggerBrazierFlare(type, color) {
  if (!state.braziers) return;
  const col = color || (type === 'WATER' ? '#38bdf8' : (type === 'PSYCHIC' ? '#e879f9' : '#f97316'));
  state.braziers.forEach(bz => {
    bz.type = type || 'FIRE';
    bz.color = col;
    bz.flareTimer = 3.2;
  });
}

function recordReaction(x, y, label, color) {
  state.reactionsTriggered += 1;
  sound.react();
  addPopup(x, y - 34, label, color, 0.92);
  spawnParticles(x, y, color, 18, 200);
}

// Core Elemental Chemistry Engine
function spawnGroundDecal(x, y, kind, radius = 34, life = 5.5) {
  if (!state.groundDecals) state.groundDecals = [];
  // Merge into nearby same-kind decal to keep the floor clean and organic!
  for (let i = 0; i < state.groundDecals.length; i++) {
    const d = state.groundDecals[i];
    if (d.kind === kind && Math.hypot(d.x - x, d.y - y) < Math.max(36, radius * 0.85)) {
      d.life = Math.max(d.life, life);
      d.maxLife = Math.max(d.maxLife, life);
      d.r = Math.min(58, Math.max(d.r, radius * 1.05));
      return d;
    }
  }
  if (state.groundDecals.length >= 12) state.groundDecals.shift();
  const dec = {
    x, y, kind,
    r: Math.max(22, Math.min(54, radius)),
    rot: Math.random() * Math.PI,
    seed: Math.floor(Math.random() * 1000),
    life, maxLife: life,
    electrified: 0
  };
  state.groundDecals.push(dec);
  return dec;
}

function applyElementToTerrain(x, y, element, ownerIsPlayer, radius = 36) {
  const minC = Math.max(0, Math.floor((x - radius) / TILE_SIZE));
  const maxC = Math.min(GRID_COLS - 1, Math.floor((x + radius) / TILE_SIZE));
  const minR = Math.max(0, Math.floor((y - radius) / TILE_SIZE));
  const maxR = Math.min(GRID_ROWS - 1, Math.floor((y + radius) / TILE_SIZE));

  let madeSteam = false;
  let madeOvergrowth = false;
  let frozeWater = false;
  let meltedIce = false;
  let shatteredIce = false;

  // 0. Check Magma Vents detonation on Fire or Earthquake
  if ((element === 'FIRE' || element === 'DRAGON') && state.vents) {
    state.vents.forEach(v => {
      if (v.cd <= 0 && Math.hypot(v.x - x, v.y - y) <= radius + v.r) {
        detonateMagmaVent(v, ownerIsPlayer);
      }
    });
  }
  let electrifiedWater = false;
  let cooledMagma = false;
  let eruptedMagma = false;

  // 0b. Ancient Mossy Floor Runestones (Psychic -> Arcane Conduit, Fire/Water -> Elemental Pulse Ring!)
  if (state.runestones && state.runestones.length > 0) {
    state.runestones.forEach(rs => {
      if (rs.cd > 0 || Math.hypot(rs.x - x, rs.y - y) > radius + rs.r) return;
      const caster = ownerIsPlayer ? activePlayer() : activeEnemy();
      const target = ownerIsPlayer ? activeEnemy() : activePlayer();
      if (element === 'PSYCHIC') {
        rs.chargeType = 'PSYCHIC';
        rs.color = '#e879f9';
        rs.timer = 4.5;
        rs.cd = 4.5;
        if (caster && caster.hp > 0) caster.powerBuffTimer = Math.max(caster.powerBuffTimer || 0, 3.5);
        state.slashes.push({ x: rs.x, y: rs.y, angle: 0, radius: 74, color: '#e879f9', vfx: 'psychic_parry', life: 0.34, maxLife: 0.34, isRing: true });
        recordReaction(rs.x, rs.y - 10, '✨ ARCANE CONDUIT!', '#f0abfc');
      } else if (element === 'FIRE' || element === 'WATER') {
        rs.chargeType = element;
        rs.color = element === 'FIRE' ? '#f97316' : '#38bdf8';
        rs.timer = 3.5;
        rs.cd = 4.8;
        state.slashes.push({
          x: rs.x, y: rs.y, angle: 0, radius: 105,
          color: rs.color, vfx: element === 'WATER' ? 'wol_splash_ring' : 'mega_burst',
          life: 0.36, maxLife: 0.36, isRing: true
        });
        recordReaction(rs.x, rs.y - 10, element === 'FIRE' ? '🔥 SOLAR RUNE!' : '💧 TIDAL RUNE!', rs.color);
        if (target && target.hp > 0 && Math.hypot(target.x - rs.x, target.y - rs.y) <= 115) {
          applyDamage(caster, target, 12, element, ownerIsPlayer, false, false, false);
        }
      }
    });
  }

  // 0c. Organic Reflecting Pools & Ground Decals Chemistry (Zero blocky square tiles!)
  if (state.reflectingPools && state.reflectingPools.length > 0) {
    state.reflectingPools.forEach(rp => {
      const normDist = Math.hypot((x - rp.x) / (rp.rx + radius * 0.7), (y - rp.y) / (rp.ry + radius * 0.7));
      if (normDist > 1.0) return;
      if (element === 'FIRE' && (rp.steamCd || 0) <= 0 && !madeSteam) {
        madeSteam = true;
        rp.steamCd = 1.6;
        state.slashes.push({ x: rp.x, y: rp.y, angle: 0, radius: 92, color: '#e2e8f0', vfx: 'mega_burst', life: 0.34, maxLife: 0.34, isRing: true });
        recordReaction(rp.x, rp.y - 10, '☁️ STEAM BURST!', '#e2e8f0');
        const caster = ownerIsPlayer ? activePlayer() : activeEnemy();
        const tgt = ownerIsPlayer ? activeEnemy() : activePlayer();
        if (tgt && tgt.hp > 0 && Math.hypot(tgt.x - rp.x, tgt.y - rp.y) <= 105) {
          applyDamage(caster, tgt, 12, 'FIRE', ownerIsPlayer, false, true);
        }
      } else if (element === 'ELECTRIC') {
        rp.electrified = 4.0;
        electrifiedWater = true;
      }
    });
  }
  if (state.groundDecals && state.groundDecals.length > 0) {
    for (let i = state.groundDecals.length - 1; i >= 0; i--) {
      const dec = state.groundDecals[i];
      if (Math.hypot(dec.x - x, dec.y - y) > dec.r + radius * 0.85) continue;
      if (element === 'FIRE' && dec.kind === 'water') {
        state.groundDecals.splice(i, 1);
        if (!madeSteam) {
          madeSteam = true;
          state.slashes.push({ x: dec.x, y: dec.y, angle: 0, radius: 82, color: '#e2e8f0', vfx: 'mega_burst', life: 0.30, maxLife: 0.30, isRing: true });
          recordReaction(dec.x, dec.y, '☁️ STEAM BURST!', '#e2e8f0');
          const caster = ownerIsPlayer ? activePlayer() : activeEnemy();
          const tgt = ownerIsPlayer ? activeEnemy() : activePlayer();
          if (tgt && tgt.hp > 0 && Math.hypot(tgt.x - dec.x, tgt.y - dec.y) <= 90) {
            applyDamage(caster, tgt, 10, 'FIRE', ownerIsPlayer, false, true);
          }
        }
      } else if (element === 'WATER' && dec.kind === 'scorch') {
        state.groundDecals.splice(i, 1);
        if (!madeSteam) {
          madeSteam = true;
          state.slashes.push({ x: dec.x, y: dec.y, angle: 0, radius: 68, color: '#e2e8f0', vfx: 'mega_burst', life: 0.28, maxLife: 0.28, isRing: true });
        }
      } else if (element === 'ELECTRIC' && dec.kind === 'water') {
        dec.electrified = 4.0;
        electrifiedWater = true;
      }
    }
  }
  // Spawn subtle organic scorch/water decal on grass/flagstone instead of square tiles!
  if (element === 'FIRE' && radius >= 22) {
    spawnGroundDecal(x, y, 'scorch', Math.min(44, radius * 0.85), 4.6);
  } else if (element === 'WATER' && radius >= 22) {
    spawnGroundDecal(x, y, 'water', Math.min(46, radius * 0.90), 6.0);
  }

  // 1. Check interaction with existing Clouds first
  state.clouds.forEach(cl => {
    if (Math.hypot(cl.x - x, cl.y - y) <= cl.r + radius * 0.7) {
      if (element === 'ELECTRIC' && cl.kind === 'steam') {
        cl.kind = 'thunderhead';
        cl.life = 6.0;
        cl.ownerIsPlayer = ownerIsPlayer;
        recordReaction(cl.x, cl.y, '⚡ THUNDERHEAD!', '#fde047');
      } else if (element === 'GHOST' && cl.kind === 'steam') {
        cl.kind = 'haunted';
        cl.life = 5.5;
        cl.ownerIsPlayer = ownerIsPlayer;
        recordReaction(cl.x, cl.y, '👻 HAUNTED FOG!', '#c084fc');
      } else if (element === 'FIGHTING') {
        // Kinetic gust pushes cloud away from attacker
        const ang = Math.atan2(cl.y - y, cl.x - x);
        cl.x = Math.max(60, Math.min(state.worldW - 60, cl.x + Math.cos(ang) * 75));
        cl.y = Math.max(60, Math.min(state.worldH - 60, cl.y + Math.sin(ang) * 75));
        addPopup(cl.x, cl.y - 30, '💨 GUST!', '#bae6fd', 0.8);
      }
    }
  });

  // 2. Fire + Sludge Pool -> Toxic Ignition Explosion!
  if (element === 'FIRE') {
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const hz = state.hazards[i];
      if (Math.hypot(hz.x - x, hz.y - y) <= hz.radius + radius) {
        recordReaction(hz.x, hz.y, '💥 TOXIC BLAST!', '#e879f9');
        state.shake = Math.max(state.shake, 14);
        state.slashes.push({
          x: hz.x, y: hz.y, angle: 0, radius: 95, color: '#e879f9', vfx: 'toxic_blast', life: 0.35, maxLife: 0.35, isRing: true
        });
        [activePlayer(), activeEnemy()].forEach(f => {
          if (f && f.hp > 0 && Math.hypot(f.x - hz.x, f.y - hz.y) <= 105) {
            const attacker = ownerIsPlayer ? activePlayer() : activeEnemy();
            applyDamage(attacker, f, 26, 'FIRE', ownerIsPlayer, true);
            applyStatus(f, 'burn', 3.5);
          }
        });
        state.hazards.splice(i, 1);
      }
    }
  }

  // 2b. Flammable Trees Chemistry (Fire ignites canopy, Water douses into Steam Blanket, Heavy hits topple)
  state.trees.forEach(tr => {
    if (tr.fallen) return;
    const dist = Math.hypot(tr.x - x, tr.y - y);
    if (dist > radius + tr.canopyR * 0.72) return;
    if (element === 'FIRE') {
      if (tr.burning <= 0) {
        tr.burning = 9.0;
        tr.burnSpreadCd = 0.85;
        recordReaction(tr.x, tr.y - 26, '🔥 TREE IGNITED!', '#f97316');
        spawnParticles(tr.x, tr.y - 20, '#fb923c', 14, 180);
      } else {
        tr.burning = Math.min(11, tr.burning + 3.0);
      }
    } else if (element === 'WATER' && tr.burning > 0) {
      tr.burning = 0;
      spawnCloud(tr.x - 18, tr.y - 10, 'steam', ownerIsPlayer);
      spawnCloud(tr.x + 22, tr.y + 8, 'steam', ownerIsPlayer);
      recordReaction(tr.x, tr.y - 26, '☁️ STEAM BLANKET!', '#e2e8f0');
      spawnParticles(tr.x, tr.y - 16, '#bae6fd', 16, 170);
    } else if (element === 'FIGHTING' || element === 'DRAGON') {
      const attacker = ownerIsPlayer ? activePlayer() : activeEnemy();
      damageTree(tr, 18, element, attacker, ownerIsPlayer);
    }
  });

  // 3. Tile Grid Chemistry
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      const tx = (c + 0.5) * TILE_SIZE;
      const ty = (r + 0.5) * TILE_SIZE;
      if (Math.hypot(tx - x, ty - y) > radius + 10) continue;
      const t = state.grid[r][c];

      if (t.kind === 'ruin_border') continue;

      if (element === 'FIRE') {
        if (t.kind === 'puddle' || t.kind === 'electrified') {
          if (!t.permanentPool) t.kind = t.baseKind === 'flagstone' ? 'flagstone' : 'grass';
          if (!madeSteam) {
            madeSteam = true;
            state.slashes.push({ x: tx, y: ty, angle: 0, radius: 85, color: '#e2e8f0', vfx: 'mega_burst', life: 0.32, maxLife: 0.32, isRing: true });
            recordReaction(tx, ty, '☁️ STEAM BURST!', '#e2e8f0');
            const caster = ownerIsPlayer ? activePlayer() : activeEnemy();
            const tgt = ownerIsPlayer ? activeEnemy() : activePlayer();
            if (tgt && tgt.hp > 0 && Math.hypot(tgt.x - tx, tgt.y - ty) <= 90) {
              applyDamage(caster, tgt, 10, 'FIRE', ownerIsPlayer, false, true);
            }
          }
        } else if (t.kind === 'ice') {
          t.kind = 'puddle';
          t.timer = 8.0;
          meltedIce = true;
        } else if (t.kind === 'snow') {
          t.kind = 'puddle';
          t.timer = 7.0;
        } else if (t.kind === 'sand' && radius >= 34 && Math.random() < 0.45) {
          t.kind = 'glass';
          t.timer = 12.0;
          recordReaction(tx, ty, '🔥 GLASS FUSION!', '#fde047');
        } else if (t.kind === 'magma' && !eruptedMagma) {
          const nowMs = performance.now();
          if (nowMs >= (t.geyserCooldownUntil || 0) && nowMs >= (state.lastGeyserMs || 0) + 350 && state.projectiles.length < 48) {
            eruptedMagma = true;
            t.geyserCooldownUntil = nowMs + 2500;
            state.lastGeyserMs = nowMs;
            recordReaction(tx, ty, '🌋 LAVA GEYSER!', '#fb923c');
            for (let k = 0; k < 4; k++) {
              const a = (k / 4) * Math.PI * 2 + Math.random() * 0.5;
              state.projectiles.push({
                ownerIsPlayer, fromGeyser: true, vfx: 'flamethrower', x: tx, y: ty,
                vx: Math.cos(a) * 320, vy: Math.sin(a) * 320,
                radius: 11, damage: 12, type: 'FIRE', color: '#f97316', life: 0.75
              });
            }
          }
        }
      } else if (element === 'WATER') {
        if (t.kind === 'burning') {
          t.kind = 'puddle';
          t.timer = 9.0;
          if (!madeSteam) {
            madeSteam = true;
            spawnCloud(tx, ty, 'steam', ownerIsPlayer);
            recordReaction(tx, ty, '☁️ STEAM CLOUD!', '#e2e8f0');
          }
        } else if (t.kind === 'scorched') {
          t.kind = t.baseKind === 'flagstone' ? 'wet_stone' : (t.baseKind || 'grass');
          t.timer = t.kind === 'wet_stone' ? 6.5 : 0;
        } else if (t.kind === 'flagstone') {
          t.kind = 'wet_stone';
          t.timer = 7.0;
        } else if (t.kind === 'clover_bed') {
          // Water blooms Dewy Clover -> Soothing Dew tiny regen for non-boss player!
          const caster = ownerIsPlayer ? activePlayer() : activeEnemy();
          if (caster && !caster.boss && caster.hp > 0 && caster.hp < caster.maxHp && (caster.dewHealCd || 0) <= 0 && Math.hypot(caster.x - tx, caster.y - ty) <= 95) {
            caster.dewHealCd = 3.5;
            caster.hp = Math.min(caster.maxHp, caster.hp + 4);
            recordReaction(tx, ty, '💧 SOOTHING DEW +4', '#6ee7b7');
          }
        } else if (t.kind === 'quicksand') {
          recordReaction(tx, ty, '💧 OASIS BLOOM!', '#38bdf8');
          t.kind = 'grass';
          t.timer = 0;
        } else if (t.kind === 'magma' && !cooledMagma) {
          cooledMagma = true;
          t.kind = 'stone';
          // Spawn new Obsidian Boulder cover + Steam Cloud!
          if (state.rocks.length < 10) {
            state.rocks.push({
              id: Date.now() + Math.random(),
              x: tx, y: ty, r: 22, hp: 55, maxHp: 55, kind: 'obsidian', magnetized: 0, zapCd: 0
            });
          }
          spawnCloud(tx, ty, 'steam', ownerIsPlayer);
          recordReaction(tx, ty, '🪨 OBSIDIAN WALL!', '#94a3b8');
        }
      } else if (element === 'PSYCHIC') {
        if (t.kind === 'clover_bed') {
          t.kind = 'starlight_clover';
          t.timer = 7.5;
          if (!madeOvergrowth) {
            madeOvergrowth = true;
            recordReaction(tx, ty, '✨ STARLIGHT DUST!', '#e879f9');
          }
        }
      } else if (element === 'ELECTRIC') {
        if (t.kind === 'puddle' || t.kind === 'wet_stone') {
          t.kind = 'electrified';
          t.timer = 4.0;
          electrifiedWater = true;
        }
      } else if (element === 'GRASS') {
        if (t.kind === 'puddle' || t.kind === 'scorched') {
          t.kind = 'tall_grass';
          t.timer = 0;
          madeOvergrowth = true;
        }
      } else if (element === 'ICE') {
        if (t.kind === 'puddle' || t.kind === 'electrified') {
          t.kind = 'ice';
          t.timer = 11.0;
          frozeWater = true;
        }
      } else if ((element === 'FIGHTING' || element === 'DRAGON') && t.kind === 'ice' && !shatteredIce) {
        shatteredIce = true;
        t.kind = 'rubble';
        t.timer = 0;
        recordReaction(tx, ty, '❄️ ICE SHATTER!', '#67e8f9');
        if (state.projectiles.length < 48) {
          for (let k = 0; k < 2; k++) {
            const a = Math.random() * Math.PI * 2;
            state.projectiles.push({
              ownerIsPlayer, fromGeyser: true, vfx: 'hydro_pump', x: tx, y: ty,
              vx: Math.cos(a) * 370, vy: Math.sin(a) * 370,
              radius: 9, damage: 11, type: 'ICE', color: '#67e8f9', life: 0.65
            });
          }
        }
      }
    }
  }

  if (electrifiedWater) recordReaction(x, y, '⚡ ELECTRIFIED!', '#fde047');
  if (madeOvergrowth) recordReaction(x, y, '🌿 OVERGROWTH!', '#4ade80');
  if (frozeWater) recordReaction(x, y, '❄️ FROZEN ICE!', '#67e8f9');
  if (meltedIce) recordReaction(x, y, '💧 MELTED!', '#38bdf8');
}

function damageTree(tree, dmg, element, attacker, isPlayer) {
  if (!tree || tree.fallen) return;
  // Beehive Tree landmark interaction (Verdant Plains): drops Golden Honey or unleashes Swarm!
  if (tree.hasHive) {
    tree.hasHive = false;
    if (Math.random() < 0.5) {
      spawnArenaPickup('honey', tree.x + (Math.random() - 0.5) * 40, tree.y + 22);
      recordReaction(tree.x, tree.y - 34, '🍯 HONEY DROP!', '#fbbf24');
    } else {
      if (!state.swarms) state.swarms = [];
      state.swarms.push({ x: tree.x, y: tree.y - 14, life: 5.0, tick: 0.35, ownerIsPlayer: isPlayer });
      recordReaction(tree.x, tree.y - 34, '🐝 COMBEE SWARM!', '#facc15');
    }
  }
  if (element === 'FIRE') {
    if (tree.burning <= 0) {
      tree.burning = 9.0;
      tree.burnSpreadCd = 0.85;
      recordReaction(tree.x, tree.y - 26, '🔥 TREE IGNITED!', '#f97316');
    }
  } else if (element === 'WATER' && tree.burning > 0) {
    tree.burning = 0;
    spawnCloud(tree.x - 16, tree.y - 10, 'steam', isPlayer);
    spawnCloud(tree.x + 18, tree.y + 10, 'steam', isPlayer);
    recordReaction(tree.x, tree.y - 26, '☁️ STEAM BLANKET!', '#e2e8f0');
    return;
  }
  const mult = (element === 'FIGHTING' || element === 'DRAGON' || element === 'FIRE') ? 1.55 : 0.85;
  tree.hp -= Math.round(dmg * mult);
  spawnParticles(tree.x, tree.y - 14, tree.burning > 0 ? '#f97316' : '#4ade80', 8, 150, 'leaf');
  if (tree.hp <= 0) {
    tree.fallen = true;
    tree.logTimer = 10.0;
    const ang = attacker ? Math.atan2(tree.y - attacker.y, tree.x - attacker.x) : (Math.random() * Math.PI * 2);
    tree.fallAngle = ang;
    recordReaction(tree.x, tree.y - 24, '🪵 TIMBER!', '#fbbf24');
    state.shake = Math.max(state.shake, 9);
    sound.hit(true);
    spawnParticles(tree.x, tree.y - 10, '#78350f', 16, 200);
    // Falling trunk impact check
    const tipX = tree.x + Math.cos(ang) * 48;
    const tipY = tree.y + Math.sin(ang) * 48;
    [activePlayer(), activeEnemy()].forEach(f => {
      if (f && f.hp > 0 && Math.hypot(f.x - tipX, f.y - tipY) < 42) {
        applyDamage(attacker, f, 14, tree.burning > 0 ? 'FIRE' : 'FIGHTING', isPlayer, false);
        if (tree.burning > 0) applyStatus(f, 'burn', 3.0);
      }
    });
  }
}

function damageRock(rock, dmg, element, attacker, isPlayer) {
  if (element === 'ELECTRIC' && rock.kind === 'obsidian') {
    rock.magnetized = 4.5;
    rock.zapCd = 0.25;
    recordReaction(rock.x, rock.y, '⚡ MAGNETIZED!', '#fde047');
  }
  const mult = (element === 'FIGHTING' || element === 'DRAGON') ? 1.65 : 1.0;
  rock.hp -= Math.round(dmg * mult);
  spawnParticles(rock.x, rock.y, rock.kind === 'obsidian' ? '#6366f1' : '#94a3b8', 8, 150);

  if (rock.hp <= 0) {
    sound.rockBreak();
    state.shake = Math.max(state.shake, 9);
    const tileInfo = getTileAt(rock.x, rock.y);
    if (tileInfo) tileInfo.tile.kind = 'rubble';
    spawnParticles(rock.x, rock.y, '#cbd5e1', 20, 220);

    // Fighting/Dragon shatters rocks into directional shrapnel toward the rival!
    if (element === 'FIGHTING' || element === 'DRAGON') {
      const target = isPlayer ? activeEnemy() : activePlayer();
      const ang = Math.atan2(target.y - rock.y, target.x - rock.x);
      recordReaction(rock.x, rock.y, '💥 SHRAPNEL!', '#fbbf24');
      for (let i = -1; i <= 1; i++) {
        const a = ang + i * 0.22;
        state.projectiles.push({
          ownerIsPlayer: isPlayer, vfx: 'shrapnel', x: rock.x, y: rock.y,
          vx: Math.cos(a) * 440, vy: Math.sin(a) * 440,
          radius: 9, damage: 13, type: 'FIGHTING', color: '#cbd5e1', life: 0.8
        });
      }
    }
    state.rocks = state.rocks.filter(rk => rk.id !== rock.id);
  }
}
