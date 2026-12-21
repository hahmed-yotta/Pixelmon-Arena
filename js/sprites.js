// ==================== SPRITE SOURCES & PMD 8-DIR LOADER ====================
function getAnimatedSpriteUrl(dex) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated/${dex}.gif`;
}
function getStaticSpriteUrl(dex) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${dex}.png`;
}
function getPmdBaseUrl(dex) {
  return `https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/sprite/${String(dex).padStart(4, '0')}`;
}
function getPmdPortraitUrl(dex, mood = 'normal', isMega = false, isDynamax = false, isShiny = false) {
  if (isDynamax && typeof PMD_MEGA_MANIFEST !== 'undefined') {
    const megaMeta = PMD_MEGA_MANIFEST[String(dex)];
    if (megaMeta && megaMeta.gmaxPortrait) return megaMeta.gmaxPortrait;
  }
  if (isMega && typeof PMD_MEGA_MANIFEST !== 'undefined') {
    const megaMeta = PMD_MEGA_MANIFEST[String(dex)];
    if (megaMeta && megaMeta.portraits) {
      return megaMeta.portraits[mood] || megaMeta.portraits.normal;
    }
  }
  if (isShiny && typeof PMD_SHINY_MANIFEST !== 'undefined') {
    const sm = PMD_SHINY_MANIFEST[String(dex)];
    if (sm && sm.portrait) return sm.portrait;
  }
  const local = (typeof PMD_MANIFEST !== 'undefined') && PMD_MANIFEST[String(dex)];
  if (local && local.portraits) {
    return local.portraits[mood] || local.portraits.normal;
  }
  const pad = String(dex).padStart(4, '0');
  const file = mood === 'pain' ? 'Pain.png' : (mood === 'angry' ? 'Angry.png' : 'Normal.png');
  return `https://raw.githubusercontent.com/PMDCollab/SpriteCollab/master/portrait/${pad}/${file}`;
}
function getPixelFallbackSvg(f) {
  const c = (f && f.color) ? f.color : '#38bdf8';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="2" width="8" height="2" fill="${c}"/><rect x="3" y="4" width="10" height="7" fill="${c}"/><rect x="2" y="6" width="12" height="4" fill="${c}"/><rect x="4" y="11" width="3" height="3" fill="${c}"/><rect x="9" y="11" width="3" height="3" fill="${c}"/><rect x="5" y="6" width="2" height="2" fill="#0f172a"/><rect x="9" y="6" width="2" height="2" fill="#0f172a"/><rect x="5" y="6" width="1" height="1" fill="#ffffff"/><rect x="9" y="6" width="1" height="1" fill="#ffffff"/><rect x="6" y="9" width="4" height="1" fill="#0f172a"/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}
window.handleSpriteErr = function(img, dex, fighterId) {
  const step = img.dataset.step || '0';
  if (step === '0') {
    img.dataset.step = '1';
    img.src = getStaticSpriteUrl(dex);
  } else if (step === '1') {
    img.dataset.step = '2';
    const f = ROSTER.find(r => r.id === fighterId);
    img.src = getPixelFallbackSvg(f);
  }
};

const pmdCache = {};
const pmdMegaCache = {};
const pmdPixelImgCache = {};

function getLoadedPixelMegaImg(src) {
  if (!src) return null;
  let img = pmdPixelImgCache[src];
  if (!img) {
    img = new Image();
    img.src = src;
    pmdPixelImgCache[src] = img;
  }
  return (img.complete && img.naturalWidth > 0) ? img : null;
}

async function loadPmdMegaSpritesForDex(dex) {
  if (pmdMegaCache[dex]) return pmdMegaCache[dex];
  const entry = { loading: true, ready: false, anims: {}, gmaxAnims: {}, defenseAnims: {}, speedAnims: {} };
  pmdMegaCache[dex] = entry;
  const megaMeta = (typeof PMD_MEGA_MANIFEST !== 'undefined') && PMD_MEGA_MANIFEST[String(dex)];
  if (megaMeta && megaMeta.fallbackSprite) getLoadedPixelMegaImg(megaMeta.fallbackSprite);
  if (megaMeta && megaMeta.gmaxSprite) getLoadedPixelMegaImg(megaMeta.gmaxSprite);
  const loadAnimSet = async (srcMap, dstMap) => {
    if (!srcMap) return;
    const keys = Object.keys(srcMap);
    const loaded = await Promise.all(keys.map(k => {
      const a = srcMap[k];
      return loadPmdSheetImage(a.file, a.fw, a.fh, a.durations, false);
    }));
    keys.forEach((k, i) => { if (loaded[i]) dstMap[k] = loaded[i]; });
  };
  if (megaMeta) {
    try {
      if (megaMeta.hasSpriteSheet && megaMeta.anims) await loadAnimSet(megaMeta.anims, entry.anims);
      if (megaMeta.gmaxAnims) await loadAnimSet(megaMeta.gmaxAnims, entry.gmaxAnims);
      if (megaMeta.defenseAnims) await loadAnimSet(megaMeta.defenseAnims, entry.defenseAnims);
      if (megaMeta.speedAnims) await loadAnimSet(megaMeta.speedAnims, entry.speedAnims);
      if (entry.anims.Walk || entry.anims.Idle || entry.gmaxAnims.Idle) entry.ready = true;
    } catch (_err) {
      entry.ready = false;
    }
  }
  entry.loading = false;
  return entry;
}

function loadPmdSheetImage(src, fw, fh, durations, isRemote) {
  return new Promise((resolve) => {
    const img = new Image();
    if (isRemote) img.crossOrigin = 'anonymous';
    img.onload = () => resolve({
      img,
      fw,
      fh,
      cols: Math.max(1, Math.floor(img.naturalWidth / fw)),
      rows: Math.max(1, Math.floor(img.naturalHeight / fh)),
      durations: (durations && durations.length) ? durations : [6]
    });
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadPmdSpritesForDex(dex) {
  if (pmdCache[dex]) return pmdCache[dex];
  const entry = { loading: true, ready: false, anims: {} };
  pmdCache[dex] = entry;

  // 1. Prefer bundled local PMD assets (instant, works offline & over file://)
  const localMeta = (typeof PMD_MANIFEST !== 'undefined') && PMD_MANIFEST[String(dex)];
  if (localMeta && localMeta.anims) {
    try {
      const keys = Object.keys(localMeta.anims);
      const loaded = await Promise.all(keys.map(k => {
        const a = localMeta.anims[k];
        return loadPmdSheetImage(a.file, a.fw, a.fh, a.durations, false);
      }));
      keys.forEach((k, i) => { if (loaded[i]) entry.anims[k] = loaded[i]; });
      if (entry.anims.Walk || entry.anims.Idle) {
        entry.ready = true;
        entry.loading = false;
        return entry;
      }
    } catch (_err) {
      // Fall through to remote PMDCollab CDN
    }
  }

  // 2. Fallback: fetch directly from PMDCollab/SpriteCollab CDN
  const base = getPmdBaseUrl(dex);
  try {
    const res = await fetch(`${base}/AnimData.xml`);
    if (!res.ok) throw new Error('AnimData missing');
    const xmlText = await res.text();
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
    const rawMap = {};
    doc.querySelectorAll('Anim').forEach(node => {
      const name = node.querySelector('Name')?.textContent?.trim();
      if (!name) return;
      const copyOf = node.querySelector('CopyOf')?.textContent?.trim();
      const fw = parseInt(node.querySelector('FrameWidth')?.textContent || '0', 10);
      const fh = parseInt(node.querySelector('FrameHeight')?.textContent || '0', 10);
      const durations = Array.from(node.querySelectorAll('Durations > Duration')).map(d => Math.max(1, parseInt(d.textContent || '6', 10)));
      rawMap[name] = { name, copyOf, fw, fh, durations };
    });

    const resolveAnim = (candidates) => {
      for (const cand of candidates) {
        let cur = rawMap[cand];
        let guard = 0;
        while (cur && cur.copyOf && rawMap[cur.copyOf] && guard < 4) {
          cur = rawMap[cur.copyOf];
          guard++;
        }
        if (cur && cur.fw > 0 && cur.fh > 0) return cur;
      }
      return null;
    };

    const targets = {
      Idle:   resolveAnim(['Idle', 'Walk']),
      Walk:   resolveAnim(['Walk', 'Idle']),
      Attack: resolveAnim(['Attack', 'Strike', 'Shoot', 'QuickStrike', 'Hop', 'Walk']),
      Hurt:   resolveAnim(['Hurt', 'Faint', 'Idle']),
      Charge: resolveAnim(['Charge', 'SpAttack', 'Shoot', 'Attack', 'Idle'])
    };

    const keys = Object.keys(targets);
    const loaded = await Promise.all(keys.map(k => {
      const meta = targets[k];
      if (!meta) return Promise.resolve(null);
      return loadPmdSheetImage(`${base}/${meta.name}-Anim.png`, meta.fw, meta.fh, meta.durations, true);
    }));
    keys.forEach((k, i) => { if (loaded[i]) entry.anims[k] = loaded[i]; });
    if (entry.anims.Walk || entry.anims.Idle) entry.ready = true;
  } catch (_err) {
    entry.ready = false;
  } finally {
    entry.loading = false;
  }
  return entry;
}

function preloadAllPmdSprites() {
  if (typeof ROSTER === 'undefined') return;
  ROSTER.forEach(f => {
    loadPmdSpritesForDex(f.dex);
    loadPmdMegaSpritesForDex(f.dex);
  });
}

function angleToPmdRow(angleRad) {
  const deg = (angleRad * 180 / Math.PI + 360) % 360;
  if (deg >= 67.5 && deg < 112.5) return 0;
  if (deg >= 22.5 && deg < 67.5)  return 1;
  if (deg >= 337.5 || deg < 22.5) return 2;
  if (deg >= 292.5 && deg < 337.5) return 3;
  if (deg >= 247.5 && deg < 292.5) return 4;
  if (deg >= 202.5 && deg < 247.5) return 5;
  if (deg >= 157.5 && deg < 202.5) return 6;
  return 7;
}
