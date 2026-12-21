# Poké-Arena: Pixel Clash — Architecture & Progress Flowchart

A complete visual map of all systems, files, content, and combat loops built so far — saved in the workspace for easy access during future updates.

## 1. Module & Asset Architecture

```mermaid
flowchart TD
    HTML["index.html + styles.css (Offline Classic Script Loader)"] --> MANIFESTS["Sprite Manifests"]
    MANIFESTS --> M1["js/pmd-manifest.js (16 Base Fighters)"]
    MANIFESTS --> M2["js/pmd-mega-manifest.js (Megas + G-Max Pixel Art)"]
    MANIFESTS --> M3["js/pmd-evo-manifest.js (7 New Fighters + 31 Pre-Evos + Deoxys Formes)"]
    MANIFESTS --> M4["js/pmd-shiny-manifest.js (Official Shiny Portraits)"]

    HTML --> ASSETS["Asset & Data Layer"]
    ASSETS --> TILES["js/tilesets.js + js/vfx.js (NDS Tiles & PMD VFX)"]
    ASSETS --> ITEMS["js/items.js (Oran Berry, Honey, Blast/Power/Warp Seed, Mega Shard)"]
    ASSETS --> SPRITES["js/sprites.js (PMD 8-Dir Sheet Loader + Pixel Mega Cache)"]
    ASSETS --> DATA["js/data.js (23 Fighters, 14 Types, 8 Trainers, 19 Evo Lines, 12 Fusions, 4 AI Tiers, Gauntlet, Lore Scale)"]
    ASSETS --> AUDIO["js/audio.js (WebAudio Synth SFX)"]

    HTML --> CORE["Core Game Engine"]
    CORE --> STATE["js/state.js (128x76 World State, Mouse, Timer, Gauntlet, DOM Refs)"]
    CORE --> ARENA["js/arena.js (4 Biomes, 2.5D Cliffs, 10 Weathers, Wind Lanes, Ambient Mons, Sideline Trainers)"]
    CORE --> UI["js/ui.js (Roster & Stage Picker, Dual VS Splash, HUD, Training Bar, Callouts)"]
    CORE --> CAT["js/cataclysm.js (10 Arena-Wide Cataclysm Moves & Destructible Craters)"]
    CORE --> COMBAT["js/combat.js (Melee/Guard/Parry/Beams/Clashes/Assists/Fusions/Evolution/KO)"]
    CORE --> AI["js/ai.js (Tactical State Machine, Lead-Aim, Guard/Punish, 3v3-6v6 Tag-Outs)"]
    CORE --> ENGINE["js/engine.js (60fps Loop, Slow-Mo, Inertia, Look-Ahead Camera, 2-Min Timer, Clutch)"]
    CORE --> RENDER["js/renderer.js (2.5D Canvas, Directional Shadows, Lore Scale, Reticle, God Rays, Minimap)"]
    CORE --> MAIN["js/main.js (Controls, 150ms Input Buffer, Hold-J/K, QCF Detector, 1-6 Hotkeys)"]
```

## 2. Live Combat & Synergy Loop

```mermaid
flowchart LR
    INPUT["Player Input (WASD + Mouse 360 + 150ms Buffer)"] --> MOVE["Movement & Traversal"]
    INPUT --> OFFENSE["Attacks & Synergies"]
    INPUT --> DEFENSE["Defense & Counters"]

    MOVE --> INERTIA["Snappy Inertia + Ice Traction + Footstep Splashes"]
    MOVE --> WIND["Wind Slipstream Lanes (+35% Speed) + Cliff Leap (+22% Dash)"]
    MOVE --> TERRAIN["Flying Over All / Ground Dash-Over / Ghost Terrain Phase (2s)"]

    OFFENSE --> MELEE["J: 3-Hit Combo / Dash Strike / Hold-J Charged Heavy (Slices Projectiles)"]
    OFFENSE --> SPEC["K: Special / Hold-K Empowered (+45%) / QCF Enemy-Locked Wide Beam"]
    OFFENSE --> TEAM["R: Quick Assist (No Swap) / Q or 1-6: Snap-Tag Cancel"]
    OFFENSE --> ULT["Space (100% Ult): 12 Elemental Fusion Ultimates OR 10 Arena Cataclysms"]

    DEFENSE --> GUARD["F: Protect Guard (0.18s Just-Guard Parry / Guard Break Stun)"]
    DEFENSE --> DODGE["Shift: Dash Iframes (Perfect Dodge Micro-Slow-Mo)"]
    DEFENSE --> CLASH["Beam vs Beam -> Tug-of-War Beam Clash (Mash J/K)"]

    MELEE --> DMG["applyDamage() + Directional Camera Kick + Zoom Pulse + Arcing Popups"]
    SPEC --> DMG
    ULT --> DMG
    DMG --> EVO["Dynamic Evolution + Auto-Mega (100% Gauge) + Clutch Overdrive (Both <= 45% HP)"]
    DMG --> WORLD["Weather Shifts (10 States) + Terrain Reactions + Sideline Trainer Cheers"]
```

## 3. Game Modes & Progression Flow

```mermaid
flowchart TD
    SETUP["Setup Screen (Choose Mode, Difficulty, Arena, Trainer, Rival Trainer, Evo/Shiny)"] --> M1["1v1 Duel (Default)"]
    SETUP --> M2["3v3 Team"]
    SETUP --> M3["6v6 Full Squad"]
    SETUP --> M4["Champion Gauntlet (4-Round Boss Tower)"]
    SETUP --> M5["Dummy Test Lab (No Cooldowns + Toggle Mega/G-Max + Evolve)"]

    M4 --> G1["Round 1: Silver (Glacial Cavern - Rival AI)"]
    G1 --> G2["Round 2: Giovanni (Obsidian Gorge - Ace AI)"]
    G2 --> G3["Round 3: Cynthia (Sunscorched Dunes - Ace AI)"]
    G3 --> G4["Round 4: Champion Red (Verdant Plains - Champion AI)"]
    G4 --> CROWN["Champion Crown + Arcade S/A/B/C Rank & MVP Scoreboard"]

    M1 --> TIMER["2:00 Match Timer -> HP % Tiebreaker or Sudden Death"]
    M2 --> TIMER
    M3 --> TIMER
    TIMER --> RESULT["Post-Match MVP, Rank Grade & Combat Stats"]
```

## 4. Content & Feature Summary
- **23 Fighters** (`FAIRY` & `BUG` included) + **31 Pre-Evolution Stages** (8-dir PMDCollab sheets) + **Pixel-Art Megas, G-Max Pikachu & Deoxys Formes** + **Lore-Accurate Scaling**.
- **8 Iconic Trainers** with Ace Synergies, Auto-Match/Manual Rival Trainer, Dual VS Splash, Sideline Viewing Decks & Dynamic Callouts.
- **4 Expanded Arenas (`4096×2432`)**, 2.5D cliffs/plateaus, directional shadows, 10 wild ambient Pokémon, Wind Slipstreams, God Rays, and **10 Dynamic Weather States**.
- **Combat & Team Synergies**: 150ms input buffer, 360° mouse reticle, Protect Guard & Just-Guard, Charged Heavy, Dash Attacks, Hold-`K` Empowered Specials, Enemy-Locked Wide Beams & Beam Clashes, Quick Assist (`R`), Snap-Tag (`Q`/`1–6`), **12 Elemental Fusion Ultimates**, **10 Arena-Wide Cataclysms**, **2:00 Timer**, **Clutch Overdrive**, **4 AI Tiers**, **Champion Gauntlet**, and **🎯 Dummy Test Lab**.
