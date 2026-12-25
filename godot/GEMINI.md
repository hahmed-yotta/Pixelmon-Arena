---
description: Project workflow rule — always plan first and wait for explicit user approval before editing or pushing game files.
---

# Plan-First, Wait-for-Approval Workflow

1. **Always add issues, bugs, and change requests to the active implementation plan first.**
   - When the user reports a bug, visual issue, balance tweak, or feature idea, inspect the codebase read-only if needed, then record the root cause and proposed fix in the active implementation plan artifact.
2. **Never edit game files or push to GitHub without explicit user go-ahead.**
   - Do not modify `index.html`, `styles.css`, `js/*`, or `assets/*`, and do not commit or push changes to `origin main`, until the user explicitly approves the plan or gives the go-ahead to implement.

# Canonical Sprite Source (PMDCollab)

1. **Always source Pokémon sprites and expression portraits from [PMDCollab SpriteCollab](https://sprites.pmdcollab.org/)** (`PMDCollab/SpriteCollab`).
   - Do not use hand-recolored base sprites for Mega Evolutions or alternate formes when official SpriteCollab sheets exist.
   - Use [tools/fetch_pmd_sprite.ps1](file:///c:/Users/hasan_ilivu88/Downloads/Pokemon%20Game/tools/fetch_pmd_sprite.ps1) to fetch `AnimData.xml`, 8-directional sheets (`Idle`, `Walk`, `Attack`, `Shoot`, `SpAttack`/`Special`, `Charge`, `Hurt`, `Faint`), and expression portraits (`Normal`, `Angry`, `Pain`), and automatically update `godot/data/pmd_manifest.json`.
   - Always run Godot headless `--import --quit` after adding or updating sprite textures.
