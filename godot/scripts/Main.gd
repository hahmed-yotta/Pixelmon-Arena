extends Node2D

## Poké-Arena: Pixel Clash — Complete Boss Battle Orchestrator (Godot 4.8)
## Wires Setup Screen, Pokéball 3-2-1-GO! Intro, 4-Caster WoL Combat, Blastoise Kit Overhaul,
## Council Boss AI, Beam Clash, Trainer Command Callouts, Spell-Break, Pause Menu, and KO Result.

const FIGHTER_SCENE := preload("res://scenes/entities/Fighter.tscn")

@onready var arena: GrassySanctuary = $GrassySanctuary
@onready var camera: BattleCamera = $BattleCamera

# HUD Nodes
@onready var setup_screen: SetupScreen = $CanvasLayer/SetupScreen

@onready var battle_hud: Control = $CanvasLayer/BattleHUD
@onready var p_portrait_rect: TextureRect = $CanvasLayer/BattleHUD/PlayerBar/HBox/Portrait
@onready var p_name_lbl: Label = $CanvasLayer/BattleHUD/PlayerBar/HBox/VBox/NameLabel
@onready var p_hp_bar: ProgressBar = $CanvasLayer/BattleHUD/PlayerBar/HBox/VBox/HpBar
@onready var p_ult_bar: ProgressBar = $CanvasLayer/BattleHUD/PlayerBar/HBox/VBox/UltBar
@onready var b_portrait_rect: TextureRect = $CanvasLayer/BattleHUD/BossBar/HBox/Portrait
@onready var b_name_lbl: Label = $CanvasLayer/BattleHUD/BossBar/HBox/VBox/NameLabel
@onready var b_hp_bar: ProgressBar = $CanvasLayer/BattleHUD/BossBar/HBox/VBox/HpBar
@onready var b_poise_bar: ProgressBar = $CanvasLayer/BattleHUD/BossBar/HBox/VBox/PoiseBar
@onready var action_bar_lbl: Label = $CanvasLayer/BattleHUD/ActionBarPanel/Margin/ActionBarLabel
@onready var frame_hud_lbl: Label = $CanvasLayer/BattleHUD/FrameHudPanel/Margin/FrameHudLabel

@onready var enemy_callout_panel: PanelContainer = $CanvasLayer/BattleHUD/EnemyCallout
@onready var enemy_callout_lbl: Label = $CanvasLayer/BattleHUD/EnemyCallout/Margin/HBox/CalloutLabel
@onready var enemy_callout_portrait: TextureRect = $CanvasLayer/BattleHUD/EnemyCallout/Margin/HBox/TrainerPortrait
@onready var player_callout_panel: PanelContainer = $CanvasLayer/BattleHUD/PlayerCallout
@onready var player_callout_lbl: Label = $CanvasLayer/BattleHUD/PlayerCallout/Margin/HBox/CalloutLabel
@onready var player_callout_portrait: TextureRect = $CanvasLayer/BattleHUD/PlayerCallout/Margin/HBox/TrainerPortrait
@onready var countdown_lbl: Label = $CanvasLayer/BattleHUD/CountdownLabel
@onready var spell_break_lbl: Label = $CanvasLayer/BattleHUD/SpellBreakBadge

@onready var pause_panel: PanelContainer = $CanvasLayer/PausePanel
@onready var result_panel: PanelContainer = $CanvasLayer/ResultPanel
@onready var result_title_lbl: Label = $CanvasLayer/ResultPanel/Margin/VBox/ResultTitle
@onready var result_sub_lbl: Label = $CanvasLayer/ResultPanel/Margin/VBox/ResultSub

var player: Fighter = null
var boss: Fighter = null
var boss_ai: BossAI = null
var intro: PokeballIntro = null
var active_clash: BeamClash = null

var in_battle: bool = false
var selected_player_id: String = "blastoise"
var selected_boss_id: String = "charizard"
var selected_tier: String = "rival"
var selected_player_trainer: String = "blue"
var selected_rival_trainer: String = "red"

var enemy_callout_timer: float = 0.0
var player_callout_timer: float = 0.0
var _popups: Array[Dictionary] = []
var _floating_callouts: Array[Dictionary] = []
var _last_p_mood: String = ""
var _last_b_mood: String = ""
var _dodge_flash_timer: float = 0.0
var _dodge_flash_overlay: Control = null
var _ult_cutin_overlay: Control = null
var _ult_cutin_state: Dictionary = {}
var _world_overlay: Node2D = null
var _slowmo_token: int = 0
var _ko_token: int = 0

func _ready() -> void:
	setup_screen.start_requested.connect(_on_setup_start_requested)
	$CanvasLayer/PausePanel/Margin/VBox/ResumeBtn.pressed.connect(_toggle_pause)
	$CanvasLayer/PausePanel/Margin/VBox/RestartBtn.pressed.connect(_restart_battle)
	$CanvasLayer/PausePanel/Margin/VBox/SetupBtn.pressed.connect(_return_to_setup)
	$CanvasLayer/ResultPanel/Margin/VBox/RematchBtn.pressed.connect(_restart_battle)
	$CanvasLayer/ResultPanel/Margin/VBox/ChangeBtn.pressed.connect(_return_to_setup)

	intro = PokeballIntro.new()
	intro.pokemon_materialized.connect(_on_pokemon_materialized)
	intro.intro_finished.connect(_on_intro_finished)
	add_child(intro)

	boss_ai = BossAI.new()
	boss_ai.boss_attack_fired.connect(_on_boss_attack_fired)
	boss_ai.trainer_command.connect(_show_enemy_callout)
	add_child(boss_ai)

	arena.terrain_reaction_triggered.connect(func(pos: Vector2, label: String, col: Color) -> void:
		_spawn_popup(pos + Vector2(0.0, -24.0), label, col)
	)

	# Full-screen cyan/gold edge-vignette overlay for Shadow Step Perfect Dodge
	_dodge_flash_overlay = Control.new()
	_dodge_flash_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_dodge_flash_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_dodge_flash_overlay.draw.connect(_draw_dodge_vignette)
	battle_hud.add_child(_dodge_flash_overlay)
	battle_hud.move_child(_dodge_flash_overlay, 0)

	# Full-screen cinematic 100%-meter Ultimate Super-Freeze Cut-In overlay
	_ult_cutin_overlay = Control.new()
	_ult_cutin_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	_ult_cutin_overlay.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_ult_cutin_overlay.draw.connect(_draw_ult_cutin)
	battle_hud.add_child(_ult_cutin_overlay)

	# High-z world overlay so floating callouts, popups, and reticle always render above fighters/VFX
	_world_overlay = Node2D.new()
	_world_overlay.z_index = 95
	_world_overlay.draw.connect(_draw_world_overlay)
	add_child(_world_overlay)

	_show_setup_screen()

func _exit_tree() -> void:
	Engine.time_scale = 1.0

func _show_setup_screen() -> void:
	Engine.time_scale = 1.0
	get_tree().paused = false
	in_battle = false
	_dodge_flash_timer = 0.0
	_clear_battle_entities()
	arena.clear_trainers()
	setup_screen.visible = true
	battle_hud.visible = false
	pause_panel.visible = false
	result_panel.visible = false

func _on_setup_start_requested(p_id: String, b_id: String, tier: String, p_trainer: String, r_trainer: String) -> void:
	selected_player_id = p_id
	selected_boss_id = b_id
	selected_tier = tier
	selected_player_trainer = p_trainer
	selected_rival_trainer = r_trainer
	_start_battle()

func _restart_battle() -> void:
	get_tree().paused = false
	pause_panel.visible = false
	result_panel.visible = false
	_start_battle()

func _return_to_setup() -> void:
	_show_setup_screen()

func _clear_battle_entities() -> void:
	for node in get_tree().get_nodes_in_group("battle_fx"):
		node.queue_free()
	if is_instance_valid(player):
		player.queue_free()
		player = null
	if is_instance_valid(boss):
		boss.queue_free()
		boss = null
	if is_instance_valid(active_clash):
		active_clash.queue_free()
		active_clash = null
	_popups.clear()
	_floating_callouts.clear()

func _start_battle() -> void:
	Engine.time_scale = 1.0
	_dodge_flash_timer = 0.0
	_last_p_mood = "normal"
	_last_b_mood = "normal"
	_clear_battle_entities()
	setup_screen.visible = false
	battle_hud.visible = true
	pause_panel.visible = false
	result_panel.visible = false
	enemy_callout_panel.visible = false
	player_callout_panel.visible = false
	spell_break_lbl.visible = false
	in_battle = true

	p_portrait_rect.texture = GameData.get_fighter_portrait_texture(selected_player_id)
	b_portrait_rect.texture = GameData.get_fighter_portrait_texture(selected_boss_id)
	player_callout_portrait.texture = GameData.get_trainer_texture(selected_player_trainer)
	enemy_callout_portrait.texture = GameData.get_trainer_texture(selected_rival_trainer)
	arena.set_trainers(selected_player_trainer, selected_rival_trainer)
	arena.trigger_trainer_hop(true)
	arena.trigger_trainer_hop(false)

	player = FIGHTER_SCENE.instantiate() as Fighter
	player.fighter_id = selected_player_id
	player.is_player = true
	player.position = Vector2(475.0, 558.0)
	player.arena = arena
	player.camera = camera
	player.combat_locked = true
	player.visible = false
	player.scale = Vector2(0.15, 0.15)
	add_child(player)
	player.set_trainer(selected_player_trainer)

	boss = FIGHTER_SCENE.instantiate() as Fighter
	boss.fighter_id = selected_boss_id
	boss.is_player = false
	boss.position = Vector2(1125.0, 558.0)
	boss.face_angle = PI
	boss.arena = arena
	boss.camera = camera
	boss.combat_locked = true
	boss.visible = false
	boss.scale = Vector2(0.15, 0.15)
	add_child(boss)
	boss.set_trainer(selected_rival_trainer)
	boss.spell_break_max_locks = 3 if selected_tier == "champion" else 2
	boss.spell_break_locks = boss.spell_break_max_locks

	player.rival = boss
	boss.rival = player
	camera.target_a = player
	camera.target_b = boss

	player.move_fired.connect(_on_player_move_fired)
	player.perfect_dodge_triggered.connect(_on_perfect_dodge)
	player.hydro_spin_triggered.connect(_on_hydro_spin)
	player.rapid_spin_impact.connect(_on_rapid_spin_impact)
	player.wall_splat_triggered.connect(_on_wall_splat)
	player.ko_triggered.connect(_on_fighter_ko)

	boss.spell_break_triggered.connect(_on_spell_break)
	boss.rapid_spin_impact.connect(_on_rapid_spin_impact)
	boss.wall_splat_triggered.connect(_on_wall_splat)
	boss.ko_triggered.connect(_on_fighter_ko)

	boss_ai.setup(boss, player, selected_tier, selected_rival_trainer)
	intro.start_intro(player.position, boss.position)

func _on_pokemon_materialized() -> void:
	for f: Fighter in [player, boss]:
		if is_instance_valid(f):
			f.visible = true
			f.scale = Vector2(0.15, 0.15)
			f.animator.trigger_hit_flash()
			var tw := create_tween()
			tw.tween_property(f, "scale", Vector2(1.12, 1.12), 0.16).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
			tw.tween_property(f, "scale", Vector2.ONE, 0.10)

func _on_intro_finished() -> void:
	if is_instance_valid(player):
		player.combat_locked = false
	if is_instance_valid(boss):
		boss.combat_locked = false

func _unhandled_input(event: InputEvent) -> void:
	if not in_battle:
		return
	if event.is_action_pressed("pause"):
		_toggle_pause()
	elif event.is_action_pressed("toggle_hitboxes") and is_instance_valid(player) and is_instance_valid(boss):
		player.show_hitboxes = not player.show_hitboxes
		boss.show_hitboxes = player.show_hitboxes
	elif event.is_action_pressed("toggle_mega") and is_instance_valid(player):
		player.toggle_mega()

func _toggle_pause() -> void:
	if result_panel.visible:
		return
	get_tree().paused = not get_tree().paused
	pause_panel.visible = get_tree().paused

# ==================== SPELL & ATTACK SPAWNING ====================

func _on_player_move_fired(f: Fighter, move_key: String, origin: Vector2, angle: float) -> void:
	_spawn_fighter_attack(f, boss, move_key, origin, angle)

func _on_boss_attack_fired(f: Fighter, attack_kind: String, origin: Vector2, angle: float) -> void:
	_spawn_fighter_attack(f, player, attack_kind, origin, angle)

func _spawn_fighter_attack(caster: Fighter, target: Fighter, move_key: String, origin: Vector2, angle: float) -> void:
	if is_instance_valid(active_clash):
		return
	var fd := GameData.get_fighter(caster.fighter_id)
	var m1: Dictionary = fd.get("move1", {})
	var m2: Dictionary = fd.get("move2", {})
	var ult: Dictionary = fd.get("ult", {})

	if move_key == "surf_wave":
		var cone := WaterCone.new()
		cone.setup(caster, target, arena, origin, angle, 24.0)
		cone.hit_resolved.connect(_on_hit_resolved)
		cone.add_to_group("battle_fx")
		add_child(cone)
		SynthAudio.play_beam()
		return

	if move_key == "basic" or move_key.begins_with("basic"):
		var is_finisher := (move_key == "basic3")
		var vfx := str(m1.get("vfx", "wol_aqua_arc"))
		if caster.fighter_id == "blastoise" and is_finisher:
			vfx = "wol_bubble_sphere"
		elif caster.fighter_id == "mewtwo" and is_finisher:
			vfx = "wol_mind_lance"
		elif caster.fighter_id == "deoxys" and is_finisher:
			# Tri-Spread Cosmic Star!
			for spread: float in [-0.18, 0.0, 0.18]:
				_spawn_projectile(caster, target, origin, angle + spread, {
					"type": "PSYCHIC", "vfx": "wol_cosmic_star", "hit_kind": "basic",
					"damage": float(m1.get("damage", 12)) * 0.72, "poise": 4.0,
					"speed": 650.0, "radius": 11.0, "range": 480.0,
				})
			return

		_spawn_projectile(caster, target, origin, angle, {
			"type": str(m1.get("type", "WATER")),
			"vfx": vfx,
			"hit_kind": "basic",
			"damage": float(m1.get("damage", 14)) * (1.35 if is_finisher else 1.0),
			"poise": 7.0 if is_finisher else 4.0,
			"speed": float(m1.get("speed", 540)),
			"radius": float(m1.get("radius", 11)) * (1.35 if is_finisher else 1.0),
			"range": float(m1.get("range", 450)),
			"leaves_water": (caster.fighter_id == "blastoise" and is_finisher),
			"leaves_scorch": (caster.fighter_id == "charizard" and is_finisher),
			"pierce": (caster.fighter_id == "mewtwo" and is_finisher),
		})
	elif move_key == "standard":
		match caster.fighter_id:
			"blastoise":
				# Tapered expanding Hydro Pump beam (22 -> 56px, 740 px/s)
				_spawn_beam(caster, target, origin, angle, {
					"type": "WATER", "vfx": "hydro_pump", "hit_kind": "standard",
					"damage": float(m2.get("damage", 28)), "poise": 22.0,
					"max_len": 520.0, "expand_speed": 740.0, "width_start": 22.0, "width_end": 56.0, "life": 0.56
				})
			"charizard":
				# 5-flame Flamethrower cone
				for i in range(5):
					var off := (float(i) - 2.0) * 0.14
					_spawn_projectile(caster, target, origin, angle + off, {
						"type": "FIRE", "vfx": "flamethrower", "hit_kind": "standard",
						"damage": float(m2.get("damage", 11)), "poise": 8.0,
						"speed": 500.0, "radius": 13.0, "range": 380.0, "leaves_scorch": (i == 2)
					})
			"mewtwo":
				# Psychic Parry: reflects nearby enemy projectiles + emits kinetic shockwave
				var reflected_any := false
				for node in get_tree().get_nodes_in_group("battle_fx"):
					var pr := node as Projectile
					if pr != null and pr.owner_fighter != caster and pr.global_position.distance_to(caster.global_position) <= 165.0:
						pr.reflect_by(caster, target)
						reflected_any = true
				if is_instance_valid(target) and caster.global_position.distance_to(target.global_position) <= 175.0:
					var dir := (target.global_position - caster.global_position).normalized()
					var res := CombatResolver.apply_hit(caster, target, 22.0, "PSYCHIC", "standard", 24.0, dir, 240.0)
					_on_hit_resolved(target.global_position, res, "PSYCHIC")
				elif not reflected_any:
					_spawn_projectile(caster, target, origin, angle, {
						"type": "PSYCHIC", "vfx": "wol_mind_lance", "hit_kind": "standard",
						"damage": 22.0, "poise": 22.0, "speed": 620.0, "radius": 16.0, "range": 480.0, "pierce": true
					})
			"pikachu":
				# Thunderbolt: high-speed instant lightning pillar beam
				_spawn_beam(caster, target, origin, angle, {
					"type": "ELECTRIC", "vfx": "thunderbolt", "hit_kind": "standard",
					"damage": float(m2.get("damage", 26)), "poise": 22.0,
					"max_len": 580.0, "expand_speed": 1400.0, "width_start": 18.0, "width_end": 46.0, "life": 0.44,
				})
			"sceptile":
				# Giga Drain: piercing verdant energy orb + heals Sceptile on cast
				caster.hp = minf(caster.max_hp, caster.hp + 12.0)
				_spawn_popup(caster.global_position + Vector2(0.0, -54.0), "+12 HP", Color("#4ade80"))
				_spawn_projectile(caster, target, origin, angle, {
					"type": "GRASS", "vfx": "wol_leaf_blade", "hit_kind": "standard",
					"damage": float(m2.get("damage", 24)), "poise": 22.0,
					"speed": 600.0, "radius": 16.0, "range": 520.0, "pierce": true,
				})
			_:
				# Deoxys Psycho Boost Homing Orb
				_spawn_projectile(caster, target, origin, angle, {
					"type": "PSYCHIC", "vfx": "wol_cosmic_orb", "hit_kind": "standard",
					"damage": float(m2.get("damage", 28)), "poise": 24.0,
					"speed": 520.0, "radius": 16.0, "range": 560.0, "homing": true
				})
	elif move_key == "signature" or move_key == "signature_ult":
		var is_cinematic := (move_key == "signature_ult")
		var is_twin := (caster.fighter_id == "blastoise")
		var ult_name := _get_cinematic_ult_name(caster.fighter_id)
		if is_cinematic:
			_trigger_ult_cutin(caster, ult_name)
			if caster.fighter_id == "charizard":
				# BLUE FLARE OVERDRIVE: massive blue-fire plasma beam + 4 molten scorch craters
				_spawn_beam(caster, target, origin, angle, {
					"type": "FIRE", "vfx": "blast_burn", "hit_kind": "signature",
					"damage": 58.0, "poise": 48.0, "max_len": 780.0, "expand_speed": 1100.0,
					"width_start": 40.0, "width_end": 96.0, "life": 0.85,
				})
				var dir_c := Vector2(cos(angle), sin(angle))
				for k in range(4):
					arena.spawn_ground_decal(origin + dir_c * (130.0 + float(k) * 140.0), "scorch", 54.0, 11.0)
				return
			elif caster.fighter_id == "blastoise":
				# TIDAL CATACLYSM: mega twin Hydro Cannon + 4 courtyard flood puddles
				_spawn_beam(caster, target, origin, angle, {
					"type": "WATER", "vfx": "hydro_cannon", "hit_kind": "signature",
					"damage": 56.0, "poise": 48.0, "max_len": 760.0, "expand_speed": 1120.0,
					"width_start": 38.0, "width_end": 92.0, "is_twin": true, "life": 0.85,
				})
				var dir_b := Vector2(cos(angle), sin(angle))
				for k in range(4):
					arena.spawn_ground_decal(origin + dir_b * (120.0 + float(k) * 140.0), "water_pool", 56.0, 12.0)
				return
			elif caster.fighter_id == "mewtwo":
				# PSYCHIC SINGULARITY: pulls rival toward beam axis + massive Psystrike
				if is_instance_valid(target) and target.hp > 0.0:
					var pull := (origin + Vector2(cos(angle), sin(angle)) * 220.0 - target.global_position).normalized()
					target.knockback_vel += pull * 130.0
				_spawn_beam(caster, target, origin, angle, {
					"type": "PSYCHIC", "vfx": "psystrike", "hit_kind": "signature",
					"damage": 58.0, "poise": 52.0, "max_len": 780.0, "expand_speed": 1150.0,
					"width_start": 38.0, "width_end": 90.0, "life": 0.84,
				})
				return
			elif caster.fighter_id == "deoxys":
				# COSMIC METEOR FALL: 3 sequenced orbital beams (-12°, 0°, +12°)
				for deg_off: float in [-12.0, 0.0, 12.0]:
					_spawn_beam(caster, target, origin, angle + deg_to_rad(deg_off), {
						"type": "PSYCHIC", "vfx": "psycho_boost", "hit_kind": "signature",
						"damage": 24.0, "poise": 20.0, "max_len": 740.0, "expand_speed": 1180.0,
						"width_start": 24.0, "width_end": 58.0, "life": 0.78,
					})
				return

		_spawn_beam(caster, target, origin, angle, {
			"type": str(ult.get("type", "FIRE")),
			"vfx": str(ult.get("vfx", "hydro_cannon")),
			"hit_kind": "signature",
			"damage": float(ult.get("damage", 45)) * (1.25 if is_cinematic else 1.0),
			"poise": 46.0 if is_cinematic else 38.0,
			"max_len": 740.0 if is_cinematic else 640.0,
			"expand_speed": 1040.0 if is_twin else 920.0,
			"width_start": 38.0 if is_cinematic else 32.0,
			"width_end": 88.0 if is_cinematic else 74.0,
			"is_twin": is_twin,
			"life": 0.82 if is_cinematic else 0.72,
		})

func _spawn_projectile(caster: Fighter, target: Fighter, origin: Vector2, angle: float, cfg: Dictionary) -> void:
	var pr := Projectile.new()
	pr.setup(caster, target, arena, origin, angle, cfg)
	pr.hit_resolved.connect(_on_hit_resolved)
	pr.add_to_group("battle_fx")
	add_child(pr)

func _spawn_beam(caster: Fighter, target: Fighter, origin: Vector2, angle: float, cfg: Dictionary) -> void:
	var bm := Beam.new()
	bm.setup(caster, target, arena, origin, angle, cfg)
	bm.hit_resolved.connect(_on_hit_resolved)
	bm.clash_triggered.connect(_on_beam_clash_triggered)
	bm.add_to_group("battle_fx")
	add_child(bm)

func _on_rapid_spin_impact(attacker: Fighter, defender: Fighter, pos: Vector2) -> void:
	var dir := (defender.global_position - attacker.global_position).normalized()
	var res := CombatResolver.apply_hit(attacker, defender, 19.0, "NORMAL", "dash", 16.0, dir, 125.0)
	_on_hit_resolved(pos, res, "NORMAL")

func _on_beam_clash_triggered(beam_a: Beam, beam_b: Beam) -> void:
	if is_instance_valid(active_clash) or not is_instance_valid(player) or not is_instance_valid(boss):
		return
	var col_p := GameData.get_type_color(beam_a.move_type if beam_a.owner_fighter == player else beam_b.move_type)
	var col_b := GameData.get_type_color(beam_b.move_type if beam_b.owner_fighter == boss else beam_a.move_type)
	active_clash = BeamClash.new()
	active_clash.setup(player, boss, col_p, col_b, selected_tier)
	active_clash.clash_finished.connect(_on_beam_clash_finished)
	active_clash.add_to_group("battle_fx")
	add_child(active_clash)
	player.combat_locked = true
	boss.combat_locked = true
	_show_player_callout("BEAM CLASH! MASH J / K / SPACE!", Color("#facc15"))

func _on_beam_clash_finished(winner: Fighter, loser: Fighter, impact_pos: Vector2) -> void:
	active_clash = null
	if is_instance_valid(player):
		player.combat_locked = false
	if is_instance_valid(boss):
		boss.combat_locked = false
	if is_instance_valid(winner) and is_instance_valid(loser):
		var dir := (loser.global_position - winner.global_position).normalized()
		var res := CombatResolver.apply_hit(winner, loser, 38.0, "NORMAL", "signature", 45.0, dir, 155.0)
		_on_hit_resolved(impact_pos, res, "NORMAL")
		camera.add_attack_shake(dir, 9.0, 0.28)
		camera.add_zoom_pulse(0.05)

# ==================== EVENTS, CALLOUTS & POPUPS ====================

func _on_hit_resolved(pos: Vector2, res: Dictionary, _move_type: String) -> void:
	if res.get("perfect_dodge", false):
		_spawn_popup(pos, "SHADOW STEP!", Color("#38bdf8"))
		return
	if res.get("bounced", false):
		_spawn_popup(pos, "USE [K/SPC]!", Color("#facc15"))
		return
	if not res.get("hit", false):
		return
	var dmg := int(res.get("damage", 0))
	var col := Color("#facc15") if res.get("counter", false) else Color.WHITE
	var txt := "%d!" % dmg if res.get("counter", false) else "%d" % dmg
	_spawn_popup(pos, txt, col)
	if res.get("counter", false):
		_spawn_popup(pos + Vector2(0, -20), "COUNTER!", Color("#fbbf24"))
	var react := str(res.get("reaction", ""))
	if not react.is_empty():
		_spawn_popup(pos + Vector2(0, -38), react + "!", Color("#38bdf8"))
	if res.get("poise_broken", false):
		_spawn_popup(pos + Vector2(0, -54), "STAGGERED!", Color("#facc15"))
	if res.get("lock_cracked", false):
		_spawn_popup(pos + Vector2(0, -54), "LOCK CRACKED!", Color("#fde047"))

func _on_wall_splat(_f: Fighter, pos: Vector2) -> void:
	_spawn_popup(pos + Vector2(0.0, -48.0), "WALL SPLAT! +14", Color("#fb923c"))

func _on_perfect_dodge(f: Fighter) -> void:
	if f.is_player:
		_show_player_callout("SHADOW STEP! +25% COUNTER-CAST!", Color("#38bdf8"))
		_trigger_shadow_step_slowmo()

func _trigger_shadow_step_slowmo() -> void:
	_slowmo_token += 1
	var my_token := _slowmo_token
	Engine.time_scale = 0.25
	_dodge_flash_timer = 0.32
	if camera != null:
		camera.add_zoom_pulse(0.055)
	var t := get_tree().create_timer(0.14, true, false, true)
	t.timeout.connect(func() -> void:
		if _slowmo_token == my_token:
			Engine.time_scale = 1.0
	)

func _get_cinematic_ult_name(f_id: String) -> String:
	match f_id:
		"charizard": return "BLUE FLARE OVERDRIVE!"
		"blastoise": return "TIDAL CATACLYSM!"
		"mewtwo": return "PSYCHIC SINGULARITY!"
		"deoxys": return "COSMIC METEOR FALL!"
		"pikachu": return "VOLT OVERLOAD!"
		"sceptile": return "FRENZY PLANT!"
		_: return "ULTIMATE BURST!"

func _trigger_ult_cutin(caster: Fighter, ult_name: String) -> void:
	var fd := GameData.get_fighter(caster.fighter_id)
	var col := Color.html(str(fd.get("color", "#38bdf8")))
	var tr_id := selected_player_trainer if caster.is_player else selected_rival_trainer
	_ult_cutin_state = {
		"timer": 0.62,
		"max_timer": 0.62,
		"name": ult_name,
		"color": col,
		"poke_tex": GameData.get_fighter_portrait_texture(caster.fighter_id, "angry"),
		"trainer_tex": GameData.get_trainer_texture(tr_id),
	}
	arena.flare_braziers(col, 3.5)
	SynthAudio.play_ult_cutin()
	_slowmo_token += 1
	var my_token := _slowmo_token
	Engine.time_scale = 0.08
	if camera != null:
		camera.add_zoom_pulse(0.075)
	var t := get_tree().create_timer(0.42, true, false, true)
	t.timeout.connect(func() -> void:
		if _slowmo_token == my_token:
			Engine.time_scale = 1.0
	)

func _draw_ult_cutin() -> void:
	if _ult_cutin_state.is_empty() or _ult_cutin_overlay == null:
		return
	var rem: float = _ult_cutin_state["timer"]
	if rem <= 0.0:
		return
	var max_t: float = _ult_cutin_state["max_timer"]
	var prog := 1.0 - clampf(rem / max_t, 0.0, 1.0)
	var alpha := clampf(rem / 0.16, 0.0, 1.0)
	var sz := _ult_cutin_overlay.size
	var col: Color = _ult_cutin_state["color"]
	# Dimmed arena backdrop
	_ult_cutin_overlay.draw_rect(Rect2(Vector2.ZERO, sz), Color(0.02, 0.03, 0.08, 0.52 * alpha))
	# Bold diagonal cut-in band sliding across center screen
	var slide := lerpf(-220.0, 0.0, clampf(prog / 0.22, 0.0, 1.0))
	var band_y := sz.y * 0.5 - 64.0
	var band_h := 128.0
	var poly := PackedVector2Array([
		Vector2(0.0, band_y + 18.0),
		Vector2(sz.x, band_y - 18.0),
		Vector2(sz.x, band_y + band_h - 18.0),
		Vector2(0.0, band_y + band_h + 18.0),
	])
	_ult_cutin_overlay.draw_colored_polygon(poly, Color(0.04, 0.06, 0.14, 0.94 * alpha))
	_ult_cutin_overlay.draw_line(poly[0], poly[1], Color(col.r, col.g, col.b, 0.95 * alpha), 4.0)
	_ult_cutin_overlay.draw_line(poly[3], poly[2], Color(col.r, col.g, col.b, 0.95 * alpha), 4.0)
	# Speed-lines
	for i in range(6):
		var ly := band_y + 14.0 + float(i) * 20.0
		var lx := fmod(prog * 900.0 + float(i) * 210.0, sz.x)
		_ult_cutin_overlay.draw_line(Vector2(lx, ly), Vector2(lx + 180.0, ly - 5.0), Color(col.r, col.g, col.b, 0.42 * alpha), 2.0)
	var p_tex: Texture2D = _ult_cutin_state.get("poke_tex", null)
	if p_tex != null:
		_ult_cutin_overlay.draw_texture_rect(p_tex, Rect2(140.0 + slide, band_y + 8.0, 112.0, 112.0), false, Color(1.0, 1.0, 1.0, alpha))
	var t_tex: Texture2D = _ult_cutin_state.get("trainer_tex", null)
	if t_tex != null:
		_ult_cutin_overlay.draw_texture_rect(t_tex, Rect2(sz.x - 248.0 - slide, band_y + 12.0, 104.0, 104.0), false, Color(1.0, 1.0, 1.0, alpha))
	var font := ThemeDB.fallback_font
	var title: String = _ult_cutin_state["name"]
	_ult_cutin_overlay.draw_string(font, Vector2(280.0 + slide * 0.4 + 2.0, band_y + 78.0 + 2.0), title, HORIZONTAL_ALIGNMENT_CENTER, sz.x - 560.0, 34, Color(0.0, 0.0, 0.0, 0.90 * alpha))
	_ult_cutin_overlay.draw_string(font, Vector2(280.0 + slide * 0.4, band_y + 78.0), title, HORIZONTAL_ALIGNMENT_CENTER, sz.x - 560.0, 34, Color(1.0, 0.98, 0.86, alpha))

func _draw_dodge_vignette() -> void:
	if _dodge_flash_timer <= 0.0 or _dodge_flash_overlay == null:
		return
	var a := clampf(_dodge_flash_timer / 0.32, 0.0, 1.0)
	var sz := _dodge_flash_overlay.size
	var border := 46.0
	var c_cyan := Color("#38bdf8", 0.34 * a)
	var c_gold := Color("#fde047", 0.55 * a)
	# Crisp luminous edge bands framing the viewport
	_dodge_flash_overlay.draw_rect(Rect2(0.0, 0.0, sz.x, border), c_cyan)
	_dodge_flash_overlay.draw_rect(Rect2(0.0, sz.y - border, sz.x, border), c_cyan)
	_dodge_flash_overlay.draw_rect(Rect2(0.0, border, border, sz.y - border * 2.0), c_cyan)
	_dodge_flash_overlay.draw_rect(Rect2(sz.x - border, border, border, sz.y - border * 2.0), c_cyan)
	_dodge_flash_overlay.draw_rect(Rect2(3.0, 3.0, sz.x - 6.0, sz.y - 6.0), c_gold, false, 4.0)

func _on_hydro_spin(f: Fighter) -> void:
	if f.is_player:
		_show_player_callout("HYDRO SPIN! ARENA FLOODED!", Color("#38bdf8"))

func _on_spell_break(_boss: Fighter, breaker: Fighter) -> void:
	if breaker.is_player:
		_show_player_callout("SPELL-BREAK! +20% ULT!", Color("#facc15"))
	camera.add_zoom_pulse(0.04)

func _on_fighter_ko(ko_fighter: Fighter) -> void:
	in_battle = false
	if is_instance_valid(player):
		player.combat_locked = true
	if is_instance_valid(boss):
		boss.combat_locked = true
	var player_won := not ko_fighter.is_player
	result_title_lbl.text = "VICTORY!" if player_won else "DEFEATED..."
	result_title_lbl.add_theme_color_override("font_color", Color("#4ade80") if player_won else Color("#f87171"))
	result_sub_lbl.text = "%s defeated %s (%s Tier)" % [
		selected_player_id.capitalize() if player_won else selected_boss_id.capitalize(),
		selected_boss_id.capitalize() if player_won else selected_player_id.capitalize(),
		selected_tier.capitalize(),
	]
	# Brief KO slow-mo + zoom-in so the player sees the full 1.15s KO faint animation before ResultPanel
	_ko_token += 1
	var my_ko := _ko_token
	_slowmo_token += 1
	var my_sl := _slowmo_token
	Engine.time_scale = 0.25
	if camera != null:
		camera.add_zoom_pulse(0.07)
	var t_sl := get_tree().create_timer(0.32, true, false, true)
	t_sl.timeout.connect(func() -> void:
		if _slowmo_token == my_sl:
			Engine.time_scale = 1.0
	)
	var t_res := get_tree().create_timer(1.25, true, false, true)
	t_res.timeout.connect(func() -> void:
		if _ko_token == my_ko and not setup_screen.visible:
			result_panel.visible = true
	)

func _show_enemy_callout(_speaker: String, line: String, col: Color) -> void:
	enemy_callout_panel.visible = false
	if is_instance_valid(boss):
		_spawn_floating_callout(boss, line, col, GameData.get_trainer_texture(selected_rival_trainer))
	arena.trigger_trainer_hop(false)

func _show_player_callout(line: String, col: Color) -> void:
	player_callout_panel.visible = false
	if is_instance_valid(player):
		_spawn_floating_callout(player, line, col, GameData.get_trainer_texture(selected_player_trainer))
	arena.trigger_trainer_hop(true)

func _spawn_floating_callout(target_f: Fighter, text: String, col: Color, trainer_tex: Texture2D) -> void:
	# Replace any existing callout on the same fighter so bubbles stay crisp & readable
	for i in range(_floating_callouts.size() - 1, -1, -1):
		if _floating_callouts[i]["fighter"] == target_f:
			_floating_callouts.remove_at(i)
	_floating_callouts.append({
		"fighter": target_f,
		"pos": target_f.global_position,
		"text": text,
		"color": col,
		"tex": trainer_tex,
		"age": 0.0,
		"max_life": 1.65,
	})

func _pop_callout_banner(panel: PanelContainer, accent: Color) -> void:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.05, 0.07, 0.12, 0.94)
	sb.border_color = accent.lightened(0.15)
	sb.border_width_left = 3
	sb.border_width_top = 3
	sb.border_width_right = 3
	sb.border_width_bottom = 3
	sb.corner_radius_top_left = 12
	sb.corner_radius_top_right = 12
	sb.corner_radius_bottom_right = 12
	sb.corner_radius_bottom_left = 12
	sb.shadow_color = Color(accent.r, accent.g, accent.b, 0.35)
	sb.shadow_size = 10
	panel.add_theme_stylebox_override("panel", sb)
	panel.visible = true
	panel.pivot_offset = panel.size * 0.5
	panel.scale = Vector2(0.88, 0.88)
	var tw := create_tween()
	tw.tween_property(panel, "scale", Vector2(1.03, 1.03), 0.10).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_property(panel, "scale", Vector2.ONE, 0.08)

func _spawn_popup(pos: Vector2, text: String, col: Color) -> void:
	if _popups.size() >= 6:
		_popups.remove_at(0)
	_popups.append({ "pos": pos, "vel": Vector2(randf_range(-18, 18), -52.0), "text": text, "color": col, "life": 0.85, "max_life": 0.85 })

# ==================== HUD & POPUP TICK ====================

func _process(delta: float) -> void:
	var real_dt := delta / maxf(0.05, Engine.time_scale)
	if _dodge_flash_timer > 0.0:
		_dodge_flash_timer = maxf(0.0, _dodge_flash_timer - real_dt)
		if _dodge_flash_overlay != null:
			_dodge_flash_overlay.queue_redraw()
	if not _ult_cutin_state.is_empty():
		_ult_cutin_state["timer"] = float(_ult_cutin_state["timer"]) - real_dt
		if _ult_cutin_overlay != null:
			_ult_cutin_overlay.queue_redraw()
		if float(_ult_cutin_state["timer"]) <= 0.0:
			_ult_cutin_state.clear()
	if enemy_callout_timer > 0.0:
		enemy_callout_timer -= delta
		if enemy_callout_timer <= 0.0:
			enemy_callout_panel.visible = false
	if player_callout_timer > 0.0:
		player_callout_timer -= delta
		if player_callout_timer <= 0.0:
			player_callout_panel.visible = false

	for i in range(_popups.size() - 1, -1, -1):
		_popups[i]["life"] -= delta
		_popups[i]["pos"] += _popups[i]["vel"] * delta
		_popups[i]["vel"] *= 0.94
		if _popups[i]["life"] <= 0.0:
			_popups.remove_at(i)

	for i in range(_floating_callouts.size() - 1, -1, -1):
		var fc: Dictionary = _floating_callouts[i]
		fc["age"] = float(fc["age"]) + real_dt
		var tf: Fighter = fc["fighter"] as Fighter
		if is_instance_valid(tf):
			fc["pos"] = tf.global_position
		if float(fc["age"]) >= float(fc["max_life"]):
			_floating_callouts.remove_at(i)

	if in_battle and is_instance_valid(player) and is_instance_valid(boss):
		_sync_hud()
	if _world_overlay != null:
		_world_overlay.queue_redraw()

func _sync_hud() -> void:
	var p_fd := GameData.get_fighter(player.fighter_id)
	var b_fd := GameData.get_fighter(boss.fighter_id)
	var p_mood := player.get_portrait_mood()
	if p_mood != _last_p_mood:
		_last_p_mood = p_mood
		p_portrait_rect.texture = GameData.get_fighter_portrait_texture(player.fighter_id, p_mood)
	var b_mood := boss.get_portrait_mood()
	if b_mood != _last_b_mood:
		_last_b_mood = b_mood
		b_portrait_rect.texture = GameData.get_fighter_portrait_texture(boss.fighter_id, b_mood)
	p_name_lbl.text = "%s%s" % [str(p_fd.get("name", "")), " (MEGA)" if player.is_mega else ""]
	p_hp_bar.max_value = player.max_hp
	p_hp_bar.value = player.hp
	p_ult_bar.value = player.ult_charge

	b_name_lbl.text = "BOSS %s (%s)" % [str(b_fd.get("name", "")).to_upper(), selected_tier.to_upper()]
	b_hp_bar.max_value = boss.max_hp
	b_hp_bar.value = boss.hp
	b_poise_bar.max_value = boss.max_poise
	b_poise_bar.value = boss.poise

	var cd_k := "RDY" if player.cd_standard <= 0.0 else "%.1fs" % player.cd_standard
	var cd_sh := "RDY" if player.dash_cd <= 0.0 else "%.1fs" % player.dash_cd
	var cd_sp := "CHARGED!" if player.ult_charge >= 100.0 else ("RDY" if player.cd_signature <= 0.0 else "%.1fs" % player.cd_signature)
	action_bar_lbl.text = "[J] %s  |  [K] %s: %s  |  [Shift] %s: %s  |  [Space] %s: %s" % [
		str(p_fd.get("move1", {}).get("name", "Basic")),
		str(p_fd.get("move2", {}).get("name", "Standard")), cd_k,
		str(p_fd.get("dash_name", "Dash")), cd_sh,
		str(p_fd.get("ult", {}).get("name", "Signature")), cd_sp,
	]

	var fsm := player.fsm
	var move_label := "READY"
	if not fsm.last_move_key.is_empty():
		var mfd := GameData.get_frame_data(fsm.last_move_key)
		move_label = "%s (S:%df A:%df Adv:%+df)" % [
			str(mfd.get("label", fsm.last_move_key)),
			int(mfd.get("startup", 0)), int(mfd.get("active", 0)), int(mfd.get("adv", 0)),
		]
	var tag := " [HYDRO GLIDE!]" if player.on_water else (" [SPRINT]" if player.is_sprinting else "")
	frame_hud_lbl.text = "PHASE: %-8s (%2df) | %s%s" % [fsm.get_phase_label(), fsm.get_remaining_frames(), move_label, tag]

	# Pokéball 3-2-1-GO! banner
	var banner := intro.get_banner_text()
	countdown_lbl.visible = not banner.is_empty()
	countdown_lbl.text = banner

	# Sea of Stars Spell-Break Badge over Boss (converted to screen coordinates for dynamic camera)
	spell_break_lbl.visible = boss.is_spell_break_channeling
	if spell_break_lbl.visible:
		var screen_p := get_viewport().get_canvas_transform() * (boss.global_position + Vector2(0.0, -108.0))
		spell_break_lbl.position = Vector2(clampf(screen_p.x - 88.0, 12.0, 1090.0), clampf(screen_p.y, 82.0, 680.0))

func _draw_world_overlay() -> void:
	# Subtle aiming reticle only when player is actively mouse-aiming (gold inside ±18° soft-lock cone)
	if in_battle and is_instance_valid(player) and not player.combat_locked and player.is_mouse_aim_active():
		var m_pos := get_global_mouse_position()
		var locked := false
		if is_instance_valid(boss) and boss.hp > 0.0:
			var phb := player.animator.get_hitbox_info()
			var bhb := boss.animator.get_hitbox_info()
			var p_center := player.global_position + Vector2(phb["offset"])
			var b_center := boss.global_position + Vector2(bhb["offset"])
			var raw_ang := (m_pos - p_center).angle()
			var boss_ang := (b_center - p_center).angle()
			locked = absf(angle_difference(raw_ang, boss_ang)) <= deg_to_rad(18.0)
		var r_col := Color("#facc15", 0.92) if locked else Color("#e0f2fe", 0.72)
		var r_sz := 11.0 if locked else 9.0
		_world_overlay.draw_arc(m_pos, r_sz, 0.0, TAU, 20, r_col, 2.0)
		_world_overlay.draw_circle(m_pos, 2.2, r_col)
		_world_overlay.draw_line(m_pos + Vector2(-r_sz - 4.0, 0.0), m_pos + Vector2(-r_sz + 3.0, 0.0), r_col, 1.8)
		_world_overlay.draw_line(m_pos + Vector2(r_sz - 3.0, 0.0), m_pos + Vector2(r_sz + 4.0, 0.0), r_col, 1.8)
		_world_overlay.draw_line(m_pos + Vector2(0.0, -r_sz - 4.0), m_pos + Vector2(0.0, -r_sz + 3.0), r_col, 1.8)
		_world_overlay.draw_line(m_pos + Vector2(0.0, r_sz - 3.0), m_pos + Vector2(0.0, r_sz + 4.0), r_col, 1.8)

	var font := ThemeDB.fallback_font
	for pop in _popups:
		var a := clampf(pop["life"] / pop["max_life"], 0.0, 1.0)
		var c: Color = pop["color"]
		c.a = a
		_world_overlay.draw_string(font, pop["pos"] + Vector2(1, 1), pop["text"], HORIZONTAL_ALIGNMENT_CENTER, -1, 16, Color(0, 0, 0, a * 0.85))
		_world_overlay.draw_string(font, pop["pos"], pop["text"], HORIZONTAL_ALIGNMENT_CENTER, -1, 16, c)

	# On-Pokémon Floating Attack Callouts (pop-in scale + gentle upward float + fade-out)
	for fc in _floating_callouts:
		var age: float = fc["age"]
		var max_l: float = fc["max_life"]
		var fade_in := clampf(age / 0.12, 0.0, 1.0)
		var fade_out := clampf((max_l - age) / 0.45, 0.0, 1.0)
		var alpha := fade_in * fade_out
		var pop_sc := lerpf(0.75, 1.04, clampf(age / 0.12, 0.0, 1.0)) if age < 0.12 else lerpf(1.04, 1.0, clampf((age - 0.12) / 0.10, 0.0, 1.0))
		var drift_y := -18.0 * clampf(age / max_l, 0.0, 1.0)
		var base_pos: Vector2 = fc["pos"]
		var head_off := 88.0
		var tf: Fighter = fc["fighter"] as Fighter
		if is_instance_valid(tf):
			var hb := tf.animator.get_hitbox_info()
			head_off = float(hb["vis_h"]) + 28.0
		var anchor := Vector2(
			clampf(base_pos.x, 165.0, GameData.WORLD_W - 165.0),
			clampf(base_pos.y - head_off + drift_y, 70.0, GameData.WORLD_H - 90.0)
		)
		var txt: String = fc["text"]
		var txt_w := font.get_string_size(txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x
		var has_tex: bool = fc["tex"] != null
		var box_w := clampf(txt_w + (54.0 if has_tex else 28.0), 120.0, 340.0)
		var box_h := 36.0
		var col: Color = fc["color"]
		_world_overlay.draw_set_transform(anchor, 0.0, Vector2(pop_sc, pop_sc))
		var bg_rect := Rect2(-box_w * 0.5, -box_h, box_w, box_h)
		_world_overlay.draw_rect(bg_rect, Color(0.05, 0.07, 0.12, 0.90 * alpha))
		_world_overlay.draw_rect(bg_rect, Color(col.r, col.g, col.b, 0.95 * alpha), false, 2.2)
		# Small speech tail pointing down toward the Pokémon
		var tail := PackedVector2Array([Vector2(-6.0, 0.0), Vector2(6.0, 0.0), Vector2(0.0, 8.0)])
		_world_overlay.draw_colored_polygon(tail, Color(col.r, col.g, col.b, 0.92 * alpha))
		var text_x := -box_w * 0.5 + 12.0
		if has_tex:
			var t_tex: Texture2D = fc["tex"]
			_world_overlay.draw_texture_rect(t_tex, Rect2(-box_w * 0.5 + 6.0, -box_h + 4.0, 28.0, 28.0), false, Color(1.0, 1.0, 1.0, alpha))
			text_x = -box_w * 0.5 + 40.0
		var txt_col := col.lightened(0.32)
		txt_col.a = alpha
		_world_overlay.draw_string(font, Vector2(text_x + 1.0, -12.0 + 1.0), txt, HORIZONTAL_ALIGNMENT_LEFT, box_w - 44.0, 15, Color(0.0, 0.0, 0.0, 0.85 * alpha))
		_world_overlay.draw_string(font, Vector2(text_x, -12.0), txt, HORIZONTAL_ALIGNMENT_LEFT, box_w - 44.0, 15, txt_col)
		_world_overlay.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
