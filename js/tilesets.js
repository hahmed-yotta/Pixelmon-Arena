// ==================== PMD TILESET & ENVIRONMENT PROP LOADER ====================
const pmdTiles = {
  forest: null,
  forestWater: [],
  crater: null,
  craterLava: [],
  quarry: null,
  iceMountain: null,
  crystalCave: null,
  desert: null,
  quicksand: null,
  treeOak: null,
  stump: null,
  logs: null,
  hedge: null,
  flowers: null,
  boulder: null,
  obsidianRock: null,
  fireAnim: null
};

function loadTileImg(src) {
  const img = new Image();
  img.src = src;
  return img;
}

function isTileReady(img) {
  return !!(img && img.complete && img.naturalWidth > 0);
}

function initPmdTilesets() {
  pmdTiles.forest = loadTileImg('assets/tiles/forest_path_tileset_0.png');
  pmdTiles.forestWater = [
    loadTileImg('assets/tiles/forest_water_0.png'),
    loadTileImg('assets/tiles/forest_water_1.png'),
    loadTileImg('assets/tiles/forest_water_2.png')
  ];
  pmdTiles.crater = loadTileImg('assets/tiles/dark_crater_tileset_0.png');
  pmdTiles.craterLava = [
    loadTileImg('assets/tiles/dark_crater_lava_0.png'),
    loadTileImg('assets/tiles/dark_crater_lava_1.png'),
    loadTileImg('assets/tiles/dark_crater_lava_2.png')
  ];
  pmdTiles.quarry = loadTileImg('assets/tiles/boulder_quarry_tileset_0.png');
  pmdTiles.iceMountain = loadTileImg('assets/tiles/ice_mountain_tileset_0.png');
  pmdTiles.crystalCave = loadTileImg('assets/tiles/crystal_cave_tileset_0.png');
  pmdTiles.desert = loadTileImg('assets/tiles/desert_tileset_0.png');
  pmdTiles.quicksand = loadTileImg('assets/tiles/quicksand_tileset_0.png');
  pmdTiles.treeOak = loadTileImg('assets/tiles/tree_town.png');
  pmdTiles.stump = loadTileImg('assets/tiles/stump.png');
  pmdTiles.logs = loadTileImg('assets/tiles/logs_large.png');
  pmdTiles.hedge = loadTileImg('assets/tiles/hedge.png');
  pmdTiles.flowers = loadTileImg('assets/tiles/flower_1.png');
  pmdTiles.boulder = loadTileImg('assets/tiles/boulder.png');
  pmdTiles.obsidianRock = loadTileImg('assets/tiles/obsidian_rock.png');
  pmdTiles.fireAnim = loadTileImg('assets/tiles/fire_anim.png');
}

// Maps 4-way neighbor booleans to DTEF 24x24 autotile [col, row] inside a 6x8 block
// Bitmask: Top=1, Right=2, Bottom=4, Left=8
const DTEF_AUTOTILE_LUT = [
  [4, 1], // 0: isolated 1x1
  [4, 4], // 1: T
  [3, 3], // 2: R
  [0, 2], // 3: T+R (BL corner)
  [4, 2], // 4: B
  [4, 3], // 5: T+B (vertical)
  [0, 0], // 6: R+B (TL corner)
  [0, 1], // 7: T+R+B (left edge)
  [5, 3], // 8: L
  [2, 2], // 9: T+L (BR corner)
  [1, 0], // 10: L+R (horizontal)
  [1, 2], // 11: T+R+L (bottom edge)
  [2, 0], // 12: B+L (TR corner)
  [2, 1], // 13: T+B+L (right edge)
  [1, 0], // 14: R+B+L (top edge)
  [1, 1]  // 15: T+R+B+L (center)
];

function getDtefTileRect(nTop, nBot, nLft, nRgt, blockColOffset = 6) {
  const mask = (nTop ? 1 : 0) | (nRgt ? 2 : 0) | (nBot ? 4 : 0) | (nLft ? 8 : 0);
  const pos = DTEF_AUTOTILE_LUT[mask];
  return { sx: (blockColOffset + pos[0]) * 24, sy: pos[1] * 24 };
}

// Kick off image loading immediately
initPmdTilesets();
