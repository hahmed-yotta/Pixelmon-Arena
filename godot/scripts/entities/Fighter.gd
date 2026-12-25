extends CharacterBody2D
class_name Fighter

## 4-Caster Fighter Controller (Charizard, Blastoise, Mewtwo, Deoxys)
## Integrates PMDAnimator, Tekken 60fps FrameStateMachine, heavy tank inertia,
## Sprint Momentum, Blastoise Hydro Glide + Rapid Spin + HYDRO SPIN!,
## Shadow Step Perfect Dodge, Poise/Super-Armor, Reflect Barrier, Spell-Break,
## and in-world mouth/cannon charge gathers + Tekken 3-frame release glints.

signal move_fired(fighter: Fighter, move_key: String, origin: Vector2, angle: float)
signal damaged(fighter: Fighter, amount: float, is_counter: bool)
signal ko_triggered(fighter: Fighter)
signal perfect_dodge_triggered(fighter: Fighter)
signal spell_break_triggered(boss: Fighter, breaker: Fighter)
signal hydro_spin_triggered(fighter: Fighter)
signal rapid_spin_impact(attacker: Fighter, defender: Fighter, pos: Vector2)
signal wall_splat_triggered(fighter: Fighter, pos: Vector2)
signal mega_evolved(fighter: Fighter)
signal aura_sense_countered(defender: Fighter, attacker: Fighter)

@export var fighter_id: String = "blastoise"
@export var is_player: bool = true
@export var is_mega: bool = false

var arena: GrassySanctuary = null
var rival: Fighter = null
var camera: BattleCamera = null
var show_hitboxes: bool = false
var combat_locked: bool = false

var animator: PMDAnimator
var fsm: FrameStateMachine
var hurtbox: Area2D
var hurtbox_shape: CollisionShape2D

# Core Stats & Resources
var max_hp: float = 215.0
var hp: float = 215.0
var max_poise: float = 100.0
var poise: float = 100.0
var base_speed: float = 158.0
var is_heavy: bool = false
var is_flying: bool = false
var face_angle: float = 0.0

# Mobility & Passives
var sprint_timer: float = 0.0
var is_sprinting: bool = false
var on_water: bool = false
var footstep_cd: float = 0.0
var move_vel: Vector2 = Vector2.ZERO
var knockback_vel: Vector2 = Vector2.ZERO

# Cooldowns & Gauges
var dash_cd: float = 0.0
var dash_max_cd: float = 1.55
var dash_charges: int = 1
var dash_max_charges: int = 1
var dash_iframes: float = 0.0
var dash_dir: Vector2 = Vector2.RIGHT
var cd_basic: float = 0.0
var cd_standard: float = 0.0
var cd_signature: float = 0.0
var ult_charge: float = 0.0
var ult_grace_timer: float = 0.0
var counter_cast_timer: float = 0.0
var aura_sense_cd: float = 0.0
var aura_sense_flash_timer: float = 0.0
var sand_veil_timer: float = 0.0
var clutch_overdrive: bool = false
var cd_mult: float = 1.0
var active_psychic_boulders: PsychicBoulders = null

# Blastoise Hydro Spin & Rapid Spin Ram
var hydro_pump_window: float = 0.0
var hydro_spin_cd: float = 0.0
var _rapid_spin_hit_done: bool = false

# Elemental Primer, Alchemical Statuses & Boss Flags
var primed_element: String = ""
var primed_timer: float = 0.0
var mist_boost_timer: float = 0.0
var frost_slow_timer: float = 0.0
var electro_charge_ticks: int = 0
var electro_charge_timer: float = 0.0
var is_boss_telegraphing: bool = false
var is_boss_staggered: bool = false
var is_spell_break_channeling: bool = false
var spell_break_locks: int = 2
var spell_break_max_locks: int = 2
var reflect_barrier_timer: float = 0.0
var consecutive_basic_hits: int = 0
var wall_splat_cd: float = 0.0
var trainer_id: String = ""
var has_ace_synergy: bool = false

# In-world Mouth/Cannon Charge Gather & Tekken 3-frame Release Glint
var charge_gather_timer: float = 0.0
var charge_gather_max: float = 0.35
var charge_gather_color: Color = Color("#38bdf8")
var release_glint_timer: float = 0.0
var _mouse_aim_timer: float = 0.0
var portrait_mood: String = "normal"
var portrait_mood_timer: float = 0.0

var _afterimages: Array[Dictionary] = []

func _ready() -> void:
	z_index = 2
	collision_layer = 2
	collision_mask = 1

	animator = PMDAnimator.new()
	add_child(animator)

	fsm = FrameStateMachine.new()
	add_child(fsm)
	fsm.cast_started.connect(_on_cast_started)
	fsm.cast_fired.connect(_on_cast_fired)
	fsm.cancel_flash_triggered.connect(func() -> void: animator.trigger_cancel_flash())

	hurtbox = Area2D.new()
	hurtbox.name = "Hurtbox"
	hurtbox.collision_layer = 4 if is_player else 8
	hurtbox.collision_mask = 0
	hurtbox_shape = CollisionShape2D.new()
	hurtbox_shape.shape = CircleShape2D.new()
	hurtbox.add_child(hurtbox_shape)
	add_child(hurtbox)

	load_fighter(fighter_id, is_mega)

func load_fighter(f_id: String, mega: bool = false) -> void:
	fighter_id = f_id
	is_mega = mega
	var fd := GameData.get_fighter(f_id)
	var eff := GameData.get_effective_stats(f_id, is_mega)
	var role_mult := 1.70 if not is_player else 1.0
	max_hp = roundf((90.0 + float(eff["hp"]) * 1.15) * role_mult * float(eff.get("balance_hp_mult", 1.0)))
	hp = max_hp
	max_poise = 100.0
	poise = max_poise
	is_heavy = bool(fd.get("is_heavy", false))
	is_flying = bool(fd.get("is_flying", false))
	var raw_spd := clampf(145.0 + float(eff["spe"]) * 1.12, 130.0, 295.0)
	base_speed = raw_spd * (0.78 if is_heavy else 1.0)
	cd_mult = float(eff.get("cd_mult", 1.0))
	dash_max_cd = float(fd.get("dash_cd", 1.45)) * clampf(cd_mult, 0.85, 1.15)
	dash_max_charges = maxi(1, int(fd.get("dash_charges", 1)))
	dash_charges = dash_max_charges
	ult_charge = 0.0
	cd_basic = 0.0
	cd_standard = 0.0
	cd_signature = 0.0
	dash_cd = 0.0
	sand_veil_timer = 0.0
	clutch_overdrive = false
	active_psychic_boulders = null
	primed_element = ""
	primed_timer = 0.0
	mist_boost_timer = 0.0
	frost_slow_timer = 0.0
	electro_charge_ticks = 0
	electro_charge_timer = 0.0
	counter_cast_timer = 0.0
	reflect_barrier_timer = 0.0
	is_boss_telegraphing = false
	is_boss_staggered = false
	is_spell_break_channeling = false
	spell_break_locks = 2
	spell_break_max_locks = 2
	consecutive_basic_hits = 0
	wall_splat_cd = 0.0
	_mouse_aim_timer = 0.0
	portrait_mood = "normal"
	portrait_mood_timer = 0.0
	_afterimages.clear()
	animator.setup(f_id, is_mega)
	_sync_hurtbox()

func set_trainer(tid: String) -> void:
	trainer_id = tid
	var tr := GameData.get_trainer(tid)
	var aces: Array = tr.get("aces", [])
	has_ace_synergy = aces.has(fighter_id)
	if tid == "gold":
		base_speed *= 1.10
	elif tid == "silver":
		dash_max_cd *= 0.85

func get_portrait_mood() -> String:
	if hp <= 0.0 or is_boss_staggered:
		return "pain"
	if portrait_mood_timer > 0.0:
		return portrait_mood
	if counter_cast_timer > 0.0 or is_boss_telegraphing:
		return "angry"
	return "normal"

func _spawn_afterimage(world_pos: Vector2, life: float, tint: Color) -> void:
	var snap := animator.get_sprite_snapshot()
	if snap.is_empty():
		return
	_afterimages.append({
		"pos": world_pos,
		"tex": snap["tex"],
		"region": snap["region"],
		"scale": snap["scale"],
		"offset": snap["offset"],
		"tint": tint,
		"life": life,
		"max_life": maxf(0.05, life),
	})

func _unhandled_input(event: InputEvent) -> void:
	if not is_player or combat_locked or hp <= 0.0:
		return
	if event is InputEventMouseMotion:
		var mm := event as InputEventMouseMotion
		if mm.relative.length_squared() >= 9.0:
			_mouse_aim_timer = 2.5
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.pressed:
			_mouse_aim_timer = 2.5

func is_mouse_aim_active() -> bool:
	return _mouse_aim_timer > 0.0

func spawn_melee_afterimage(tint: Color) -> void:
	_spawn_afterimage(global_position, 0.22, Color(tint.r, tint.g, tint.b, 0.58))

func on_psychic_boulders_spent(_owner: Fighter) -> void:
	var fd := GameData.get_fighter(fighter_id)
	cd_standard = float(fd.get("move2", {}).get("cd", 6.2)) * cd_mult * (0.88 if trainer_id == "blue" else 1.0)
	active_psychic_boulders = null

func toggle_mega() -> void:
	if not is_mega:
		trigger_mega_evolution()
	else:
		is_mega = false
		var eff := GameData.get_effective_stats(fighter_id, false)
		var raw_spd := clampf(145.0 + float(eff["spe"]) * 1.12, 130.0, 295.0)
		base_speed = raw_spd * (0.78 if is_heavy else 1.0) * (1.10 if trainer_id == "gold" else 1.0)
		cd_mult = float(eff.get("cd_mult", 1.0))
		animator.setup(fighter_id, false)
		_sync_hurtbox()

func trigger_mega_evolution() -> void:
	if is_mega:
		return
	is_mega = true
	var eff := GameData.get_effective_stats(fighter_id, true)
	var raw_spd := clampf(145.0 + float(eff["spe"]) * 1.12, 130.0, 295.0)
	base_speed = raw_spd * (0.78 if is_heavy else 1.0) * (1.10 if trainer_id == "gold" else 1.0) * 1.05
	cd_mult = float(eff.get("cd_mult", 1.0))
	portrait_mood = "angry"
	portrait_mood_timer = 1.0
	animator.setup(fighter_id, true)
	animator.trigger_mega_burst()
	_sync_hurtbox()
	SynthAudio.play_spell_break()
	mega_evolved.emit(self)

func _sync_hurtbox() -> void:
	var hb := animator.get_hitbox_info()
	hurtbox.position = hb["offset"]
	var circle := hurtbox_shape.shape as CircleShape2D
	if circle != null:
		circle.radius = float(hb["r"])

func add_ult_charge(amount: float) -> void:
	if amount <= 0.0:
		return
	var mult := 1.15 if (trainer_id == "ash" or trainer_id == "zinnia") else 1.0
	if clutch_overdrive:
		mult *= 1.25
	ult_charge = minf(100.0, ult_charge + amount * mult)
	ult_grace_timer = 1.45
	if is_player and ult_charge >= 100.0 and not is_mega:
		trigger_mega_evolution()

func try_aura_sense_counter(attacker: Fighter) -> bool:
	if fighter_id != "lucario" or aura_sense_cd > 0.0 or hp <= 0.0 or is_boss_staggered:
		return false
	aura_sense_cd = 4.5 if is_mega else 6.0
	aura_sense_flash_timer = 0.36
	portrait_mood = "angry"
	portrait_mood_timer = 0.85
	if is_instance_valid(attacker):
		var to_atk := attacker.global_position - global_position
		if to_atk.length_squared() > 1.0:
			face_angle = to_atk.angle()
	animator.set_anim("SpAttack", true)
	animator.trigger_cancel_flash()
	trigger_release_glint()
	add_ult_charge(12.0)
	SynthAudio.play_dodge(true)
	aura_sense_countered.emit(self, attacker)
	return true

func trigger_perfect_dodge() -> void:
	if dash_charges < dash_max_charges:
		dash_charges = mini(dash_max_charges, dash_charges + 1)
		if dash_charges >= dash_max_charges:
			dash_cd = 0.0
	else:
		dash_cd *= 0.50
	counter_cast_timer = 2.6
	portrait_mood = "angry"
	portrait_mood_timer = 0.65
	animator.trigger_cancel_flash()
	# Stamp 4 translucent cyan/violet pixel-art ghost afterimages along the Shadow Step path
	var step_dir := dash_dir.normalized() if dash_dir.length_squared() > 0.01 else Vector2(cos(face_angle), sin(face_angle))
	for i in range(4):
		var g_col := Color("#38bdf8", 0.72) if (i % 2 == 0) else Color("#a78bfa", 0.66)
		_spawn_afterimage(global_position - step_dir * (float(i) * 18.0), 0.38 - float(i) * 0.04, g_col)
	SynthAudio.play_dodge(true)
	perfect_dodge_triggered.emit(self)

func trigger_spell_break(breaker: Fighter) -> void:
	is_spell_break_channeling = false
	is_boss_telegraphing = false
	is_boss_staggered = true
	charge_gather_timer = 0.0
	poise = 0.0
	portrait_mood = "pain"
	portrait_mood_timer = 1.2
	breaker.add_ult_charge(20.0)
	SynthAudio.play_spell_break()
	spell_break_triggered.emit(self, breaker)

func apply_poise_damage(amount: float) -> bool:
	if is_boss_staggered:
		return false
	poise = maxf(0.0, poise - amount)
	if poise <= 0.0:
		is_boss_staggered = true
		is_boss_telegraphing = false
		is_spell_break_channeling = false
		charge_gather_timer = 0.0
		return true
	return false

func take_damage(amount: float, kb: Vector2, is_counter: bool) -> void:
	if hp <= 0.0:
		return
	hp = maxf(0.0, hp - amount)
	var kb_mult := 0.35 if is_heavy else 1.0
	var max_kb := 65.0 if is_heavy else 155.0
	knockback_vel = (knockback_vel + kb * kb_mult).limit_length(max_kb)
	portrait_mood = "pain"
	portrait_mood_timer = 0.55
	animator.trigger_hit_flash()
	if is_player:
		animator.set_anim("Hurt", true)
	if camera != null:
		camera.add_attack_shake(kb, 6.0 if is_counter else 3.2, 0.14)
	damaged.emit(self, amount, is_counter)
	if hp <= 0.0:
		animator.start_ko_anim(kb.x if absf(kb.x) > 1.0 else (-1.0 if is_player else 1.0))
		knockback_vel = (kb.normalized() if kb.length_squared() > 1.0 else Vector2(-1.0 if is_player else 1.0, 0.0)) * 110.0
		SynthAudio.play_ko()
		ko_triggered.emit(self)

func start_charge_gather(duration: float, color: Color) -> void:
	charge_gather_timer = duration
	charge_gather_max = maxf(0.05, duration)
	charge_gather_color = color
	animator.start_cast_rune(duration + 0.14, color)
	SynthAudio.play_glint()

func trigger_release_glint() -> void:
	release_glint_timer = 3.0 * GameData.FRAME_SEC # Tekken 3-frame release glint!
	SynthAudio.play_glint()

func get_aim_angle() -> float:
	var hb := animator.get_hitbox_info()
	var my_center := global_position + Vector2(hb["offset"])
	var has_rival := is_instance_valid(rival) and rival.hp > 0.0
	var rival_ang := face_angle
	if has_rival:
		var rhb := rival.animator.get_hitbox_info()
		var to_rival := (rival.global_position + Vector2(rhb["offset"])) - my_center
		if to_rival.length_squared() > 1.0:
			rival_ang = to_rival.angle()

	if is_player and _mouse_aim_timer > 0.0:
		var mouse_world := get_global_mouse_position()
		var aim_vec := mouse_world - my_center
		if aim_vec.length_squared() > 4.0:
			var ang := aim_vec.angle()
			if has_rival and absf(angle_difference(ang, rival_ang)) <= deg_to_rad(18.0):
				return rival_ang
			return ang

	if has_rival:
		return rival_ang
	return face_angle

func _physics_process(delta: float) -> void:
	if hp <= 0.0:
		if knockback_vel.length_squared() > 2.0:
			velocity = knockback_vel
			knockback_vel = knockback_vel.move_toward(Vector2.ZERO, 420.0 * delta)
			move_and_slide()
			_clamp_to_arena_bounds()
		queue_redraw()
		return

	# Tick timers
	if dash_charges < dash_max_charges:
		dash_cd = maxf(0.0, dash_cd - delta)
		if dash_cd <= 0.0:
			dash_charges += 1
			if dash_charges < dash_max_charges:
				dash_cd = dash_max_cd
	else:
		dash_cd = 0.0
	dash_iframes = maxf(0.0, dash_iframes - delta)
	cd_basic = maxf(0.0, cd_basic - delta)
	cd_standard = maxf(0.0, cd_standard - delta)
	cd_signature = maxf(0.0, cd_signature - delta)
	counter_cast_timer = maxf(0.0, counter_cast_timer - delta)
	aura_sense_cd = maxf(0.0, aura_sense_cd - delta)
	aura_sense_flash_timer = maxf(0.0, aura_sense_flash_timer - delta)
	sand_veil_timer = maxf(0.0, sand_veil_timer - delta)
	if fighter_id == "metagross":
		frost_slow_timer = 0.0 # Clear Body: immune to Frostbite slow!
	hydro_pump_window = maxf(0.0, hydro_pump_window - delta)
	hydro_spin_cd = maxf(0.0, hydro_spin_cd - delta)
	reflect_barrier_timer = maxf(0.0, reflect_barrier_timer - delta)
	charge_gather_timer = maxf(0.0, charge_gather_timer - delta)
	release_glint_timer = maxf(0.0, release_glint_timer - delta)
	_mouse_aim_timer = maxf(0.0, _mouse_aim_timer - delta)
	portrait_mood_timer = maxf(0.0, portrait_mood_timer - delta)
	wall_splat_cd = maxf(0.0, wall_splat_cd - delta)

	if primed_timer > 0.0:
		primed_timer = maxf(0.0, primed_timer - delta)
		if primed_timer <= 0.0:
			primed_element = ""
	mist_boost_timer = maxf(0.0, mist_boost_timer - delta)
	frost_slow_timer = maxf(0.0, frost_slow_timer - delta)
	if electro_charge_ticks > 0:
		electro_charge_timer -= delta
		if electro_charge_timer <= 0.0:
			electro_charge_ticks -= 1
			electro_charge_timer = 0.48
			take_damage(7.0, Vector2.ZERO, false)

	# Signature Ult Charge grace & decay
	if ult_charge > 0.0 and ult_charge < 100.0:
		if ult_grace_timer > 0.0:
			ult_grace_timer = maxf(0.0, ult_grace_timer - delta)
		else:
			ult_charge = maxf(0.0, ult_charge - 6.5 * delta)

	# Tick afterimages
	for i in range(_afterimages.size() - 1, -1, -1):
		_afterimages[i]["life"] -= delta
		if _afterimages[i]["life"] <= 0.0:
			_afterimages.remove_at(i)

	# Check Blastoise Hydro Glide on water
	on_water = (fighter_id == "blastoise") and (arena != null) and arena.is_point_on_water(global_position)

	if combat_locked:
		move_vel = Vector2.ZERO
		knockback_vel = Vector2.ZERO
		velocity = Vector2.ZERO
		animator.face_angle = face_angle
		animator.is_moving = false
		animator.set_anim("Idle")
		queue_redraw()
		return

	# Tick Tekken 60fps FSM
	var buffered := fsm.tick(delta)
	if is_player:
		_handle_player_actions(buffered)
		_handle_player_movement(delta)
		if fsm.phase == FrameStateMachine.Phase.STARTUP and _mouse_aim_timer <= 0.0 and is_instance_valid(rival) and rival.hp > 0.0:
			face_angle = get_aim_angle()
	else:
		# Boss locomotion velocity (move_vel) is driven by BossAI; compose with bounded knockback_vel
		velocity = move_vel + knockback_vel
		knockback_vel = knockback_vel.move_toward(Vector2.ZERO, 1400.0 * delta)
		move_and_slide()
		_clamp_to_arena_bounds()

	# Blastoise Physical Rapid Spin Dash-Ram collision check!
	if fighter_id == "blastoise" and fsm.phase == FrameStateMachine.Phase.DASH and not _rapid_spin_hit_done and is_instance_valid(rival) and rival.hp > 0.0:
		var my_hb := animator.get_hitbox_info()
		var r_hb := rival.animator.get_hitbox_info()
		var dist := (global_position + Vector2(my_hb["offset"])).distance_to(rival.global_position + Vector2(r_hb["offset"]))
		if dist <= float(my_hb["r"]) + float(r_hb["r"]) + 8.0:
			_rapid_spin_hit_done = true
			rapid_spin_impact.emit(self, rival, rival.global_position)

	# Sync 2.5D isometric perspective depth scale (0.90x at north wall -> 1.08x at south wall) & Y-sort!
	var depth_t := clampf((global_position.y - GrassySanctuary.PLAY_MIN.y) / maxf(1.0, GrassySanctuary.PLAY_MAX.y - GrassySanctuary.PLAY_MIN.y), 0.0, 1.0)
	animator.depth_scale = lerpf(0.90, 1.08, depth_t)
	z_index = 2 + int(global_position.y * 0.05)

	# Sync animator state & frame-synced cast phases
	animator.face_angle = face_angle
	animator.is_moving = velocity.length() > 14.0
	animator.is_dashing = (fsm.phase == FrameStateMachine.Phase.DASH)
	var phase_prog := clampf(1.0 - (fsm.state_timer / maxf(0.001, fsm.state_max_timer)), 0.0, 1.0)
	if fsm.phase == FrameStateMachine.Phase.STARTUP:
		var is_heavy_cast := (fsm.last_move_key == "standard" or fsm.last_move_key == "signature")
		animator.set_cast_sync(true, phase_prog if is_heavy_cast else lerpf(0.0, 0.42, phase_prog))
	elif fsm.phase == FrameStateMachine.Phase.ACTIVE:
		animator.set_cast_sync(true, lerpf(0.42, 0.72, phase_prog))
	elif fsm.phase == FrameStateMachine.Phase.RECOVERY:
		animator.set_cast_sync(true, lerpf(0.72, 1.0, phase_prog))
	else:
		animator.set_cast_sync(false)
		if fsm.phase == FrameStateMachine.Phase.IDLE and not is_boss_telegraphing:
			animator.set_anim("Walk" if animator.is_moving else "Idle")
		elif fsm.phase == FrameStateMachine.Phase.DASH:
			animator.set_anim("Walk")

	_sync_hurtbox()
	queue_redraw()

func _handle_player_actions(buffered: String) -> void:
	if Input.is_action_just_pressed("dodge_dash") or buffered == "dash":
		_try_dash()
	elif Input.is_action_just_pressed("basic_attack") or buffered == "move1":
		_try_basic()
	elif Input.is_action_just_pressed("standard_attack") or buffered == "move2":
		_try_standard()
	elif Input.is_action_just_pressed("signature_attack") or buffered == "ult":
		_try_signature()

func _try_basic() -> void:
	if not fsm.can_cast("move1"):
		if fsm.phase == FrameStateMachine.Phase.RECOVERY and fsm.state_timer <= 0.18:
			fsm.buffer_input("move1")
		return
	if cd_basic > 0.0:
		if cd_basic <= 0.16:
			fsm.buffer_input("move1")
		return
	var step := fsm.combo_step % 3 if fsm.combo_window > 0.0 else 0
	var frame_key := "basic1" if step == 0 else ("basic2" if step == 1 else "basic3")
	var ang := get_aim_angle()
	face_angle = ang
	fsm.begin_startup(frame_key, { "kind": "basic", "step": step, "angle": ang })

func _try_standard() -> void:
	# Mewtwo Psychic Boulders: pressing [K] again while boulders orbit hurls the next boulder immediately!
	if is_instance_valid(active_psychic_boulders) and active_psychic_boulders.get_orbiting_count() > 0:
		active_psychic_boulders.hurl_next_boulder(rival)
		return
	if not fsm.can_cast("move2"):
		if fsm.phase == FrameStateMachine.Phase.RECOVERY and fsm.state_timer <= 0.18:
			fsm.buffer_input("move2")
		return
	if cd_standard > 0.0:
		return
	var ang := get_aim_angle()
	face_angle = ang
	var fd := GameData.get_fighter(fighter_id)
	start_charge_gather(14.0 * GameData.FRAME_SEC, Color.html(str(fd.get("color", "#38bdf8"))))
	fsm.begin_startup("standard", { "kind": "beam", "angle": ang })

func _try_signature() -> void:
	if not fsm.can_cast("ult"):
		return
	if cd_signature > 0.0 and ult_charge < 100.0:
		return
	var ang := get_aim_angle()
	face_angle = ang
	var is_charged := ult_charge >= 100.0
	if is_charged:
		ult_charge = 0.0
		dash_iframes = 0.65
	var fd := GameData.get_fighter(fighter_id)
	start_charge_gather(12.0 * GameData.FRAME_SEC, Color.html(str(fd.get("color", "#38bdf8"))))
	fsm.begin_startup("signature", { "kind": "ult", "angle": ang, "charged": is_charged })

func _try_dash() -> void:
	if dash_charges <= 0:
		return
	var fd := GameData.get_fighter(fighter_id)
	var dur := float(fd.get("dash_iframes", 0.25))
	if not fsm.start_dash(dur):
		return
	var inp := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	dash_dir = inp.normalized() if inp.length_squared() > 0.01 else Vector2(cos(face_angle), sin(face_angle))
	face_angle = dash_dir.angle()
	dash_charges -= 1
	if dash_cd <= 0.0:
		dash_cd = dash_max_cd
	dash_iframes = dur
	sprint_timer = 0.0
	is_sprinting = false
	_rapid_spin_hit_done = false
	SynthAudio.play_dodge(false)
	var dash_col := Color.html(str(fd.get("color", "#38bdf8")))
	_spawn_afterimage(global_position, 0.24, Color(dash_col.r, dash_col.g, dash_col.b, 0.55))

	# Blastoise Hydro Pump + Rapid Spin -> HYDRO SPIN! arena flood synergy!
	if fighter_id == "blastoise" and hydro_pump_window > 0.0 and hydro_spin_cd <= 0.0:
		_trigger_hydro_spin()

	if camera != null:
		camera.add_attack_shake(dash_dir, 2.2, 0.08)

func _trigger_hydro_spin() -> void:
	hydro_spin_cd = 3.2
	hydro_pump_window = 0.0
	if arena != null:
		arena.spawn_ground_decal(global_position, "water_pool", 52.0, 11.5)
		for i in range(4):
			var a := (float(i) / 4.0) * TAU + 0.4
			var wp := Vector2(
				clampf(global_position.x + cos(a) * 86.0, 74.0, GameData.WORLD_W - 74.0),
				clampf(global_position.y + sin(a) * 68.0, 74.0, GameData.WORLD_H - 74.0)
			)
			arena.spawn_ground_decal(wp, "water_pool", 46.0, 11.5)
	SynthAudio.play_beam()
	hydro_spin_triggered.emit(self)

func _clamp_to_arena_bounds() -> void:
	var pad := 18.0
	var min_x := GrassySanctuary.PLAY_MIN.x + pad
	var max_x := GrassySanctuary.PLAY_MAX.x - pad
	var min_y := GrassySanctuary.PLAY_MIN.y + pad
	var max_y := GrassySanctuary.PLAY_MAX.y - pad
	var hit_wall := global_position.x < min_x or global_position.x > max_x or global_position.y < min_y or global_position.y > max_y
	global_position.x = clampf(global_position.x, min_x, max_x)
	global_position.y = clampf(global_position.y, min_y, max_y)
	# Tekken WALL SPLAT! corner pressure when slammed into courtyard wall under heavy knockback
	if hit_wall and hp > 0.0 and knockback_vel.length() >= 92.0 and wall_splat_cd <= 0.0:
		wall_splat_cd = 3.0
		var center_dir := (Vector2(GameData.WORLD_W * 0.5, GameData.WORLD_H * 0.5) - global_position).normalized()
		knockback_vel = center_dir * 65.0
		fsm.apply_hitstun(0.35)
		hp = maxf(1.0, hp - 14.0)
		animator.trigger_hit_flash()
		portrait_mood = "pain"
		portrait_mood_timer = 0.65
		if camera != null:
			camera.add_attack_shake(center_dir, 7.2, 0.18)
		SynthAudio.play_step(true)
		wall_splat_triggered.emit(self, global_position)

func _handle_player_movement(delta: float) -> void:
	if fsm.phase == FrameStateMachine.Phase.DASH:
		var spd_ratio := maxf(0.82, base_speed / 235.0) if is_heavy else (base_speed / 235.0)
		var dash_speed := 560.0 * spd_ratio
		move_vel = Vector2(dash_dir.x, dash_dir.y * 0.85).normalized() * dash_speed
		velocity = move_vel
		knockback_vel = Vector2.ZERO
		move_and_slide()
		_clamp_to_arena_bounds()
		if randf() < 0.45:
			var fd_dash := GameData.get_fighter(fighter_id)
			var d_col := Color.html(str(fd_dash.get("color", "#38bdf8")))
			_spawn_afterimage(global_position, 0.20, Color(d_col.r, d_col.g, d_col.b, 0.48))
		return

	var inp := Input.get_vector("move_left", "move_right", "move_up", "move_down")
	var moving := inp.length_squared() > 0.01

	if moving and fsm.phase == FrameStateMachine.Phase.IDLE:
		sprint_timer += delta
		var ramp := 1.25 if is_heavy else 0.65
		is_sprinting = sprint_timer >= ramp
	else:
		sprint_timer = 0.0
		is_sprinting = false

	var spd_mult := fsm.get_move_speed_mult()
	if is_sprinting:
		spd_mult *= (1.10 if is_heavy else 1.20)
	if on_water:
		spd_mult *= 1.32 # Blastoise Hydro Glide!
	if mist_boost_timer > 0.0:
		spd_mult *= 1.15 # Quench Mist speed boost!
	if frost_slow_timer > 0.0:
		spd_mult *= 0.65 # Frostbite slow!

	var target_vel := Vector2(inp.x, inp.y * 0.82) * base_speed * spd_mult
	var accel := 14.0 if on_water else ((4.8 if moving else 7.2) if is_heavy else 22.0)
	move_vel = move_vel.lerp(target_vel, clampf(accel * delta, 0.0, 1.0))
	velocity = move_vel + knockback_vel
	knockback_vel = knockback_vel.move_toward(Vector2.ZERO, 1400.0 * delta)

	if moving and fsm.phase == FrameStateMachine.Phase.IDLE:
		face_angle = inp.angle()

	move_and_slide()
	_clamp_to_arena_bounds()

	# Grounded footsteps, puddle ripples & Hydro Glide cyan wake
	if moving and not is_flying and arena != null:
		footstep_cd -= delta
		if footstep_cd <= 0.0:
			footstep_cd = 0.30 if is_heavy else 0.17
			var step_col := Color("#38bdf8", 0.52) if on_water else Color(0.10, 0.30, 0.18, 0.32)
			arena.spawn_footprint(global_position + Vector2(0, 5), step_col, 7.5 if is_heavy else 4.5)
			if on_water:
				arena.spawn_puddle_ripple(global_position + Vector2(0, 5))
			SynthAudio.play_step(is_heavy)

func _get_move_dict_for_key(move_key: String) -> Dictionary:
	var fd := GameData.get_fighter(fighter_id)
	if move_key == "standard":
		return fd.get("move2", {})
	elif move_key == "signature" or move_key == "signature_ult":
		return fd.get("ult", {})
	return fd.get("move1", {})

func _on_cast_started(move_key: String, _payload: Dictionary) -> void:
	var mv := _get_move_dict_for_key(move_key)
	var is_melee := bool(mv.get("is_melee", false))
	var release_anim := "Attack" if is_melee else "Shoot"
	var anim_name := "Charge" if ((move_key == "standard" or move_key == "signature") and not is_melee) else release_anim
	animator.set_anim(anim_name, true)
	portrait_mood = "angry"
	portrait_mood_timer = 0.55
	var dir := Vector2(cos(face_angle), sin(face_angle))
	# Anticipation crouch / lean-back during startup
	animator.apply_cast_impulse(Vector2(1.12, 0.88), -dir * 5.0)

func _on_cast_fired(move_key: String, payload: Dictionary) -> void:
	var fd := GameData.get_fighter(fighter_id)
	var mv := _get_move_dict_for_key(move_key)
	var is_melee := bool(mv.get("is_melee", false))
	var release_anim := "Attack" if is_melee else "Shoot"
	var origin_anchor := str(mv.get("origin_anchor", ""))
	portrait_mood = "angry"
	portrait_mood_timer = 0.70 if move_key == "signature" else 0.45
	if move_key.begins_with("basic"):
		var b_cd := float(fd.get("move1", {}).get("cd", 0.34)) * cd_mult
		if fighter_id == "infernape" and hp <= max_hp * 0.40:
			b_cd *= 0.85 # Blaze + Iron Fist rapid cadence below 40% HP
		cd_basic = b_cd
		animator.set_anim(release_anim, true)
		SynthAudio.play_cast(false)
	elif move_key == "standard":
		var arch := str(mv.get("archetype", ""))
		if arch != "psychic_boulders":
			cd_standard = float(fd.get("move2", {}).get("cd", 5.0)) * cd_mult * (0.88 if trainer_id == "blue" else 1.0)
		if fighter_id == "blastoise":
			hydro_pump_window = 1.65 # Enables HYDRO SPIN! if followed by Rapid Spin
		animator.set_anim(release_anim, true)
		trigger_release_glint()
		SynthAudio.play_beam()
	elif move_key == "signature":
		cd_signature = float(fd.get("ult", {}).get("cd", 8.5)) * cd_mult
		animator.set_anim(release_anim, true)
		trigger_release_glint()
		SynthAudio.play_beam()
		if arena != null:
			arena.flare_braziers(Color.html(str(fd.get("color", "#38bdf8"))), 2.8)

	var ang := float(payload.get("angle", face_angle))
	var kind := str(payload.get("kind", "basic"))
	var origin := animator.get_cast_origin(global_position, ang, kind, origin_anchor)
	if is_player and _mouse_aim_timer <= 0.0 and is_instance_valid(rival) and rival.hp > 0.0:
		var rhb := rival.animator.get_hitbox_info()
		var t_center := rival.global_position + Vector2(rhb["offset"])
		ang = (t_center - origin).angle()
		origin = animator.get_cast_origin(global_position, ang, kind, origin_anchor)
		ang = (t_center - origin).angle()
	face_angle = ang
	var dir := Vector2(cos(ang), sin(ang))
	if move_key == "signature":
		animator.apply_cast_impulse(Vector2(0.84, 1.18), -dir * 14.0)
	elif move_key == "standard":
		animator.apply_cast_impulse(Vector2(0.88, 1.14), -dir * 9.5)
	else:
		animator.apply_cast_impulse(Vector2(1.14, 0.90), dir * 7.5)
	if camera != null:
		var shake := 5.5 if move_key == "signature" else (3.5 if move_key == "standard" else 1.8)
		camera.add_attack_shake(dir, shake, 0.12)
	var emit_key := "signature_ult" if (move_key == "signature" and bool(payload.get("charged", false))) else move_key
	move_fired.emit(self, emit_key, origin, ang)

func _draw() -> void:
	# Pixel-art Ghost Afterimage Trails (dash & Shadow Step Perfect Dodge)
	for ai in _afterimages:
		var a := clampf(float(ai["life"]) / float(ai["max_life"]), 0.0, 1.0)
		var local_pos := to_local(Vector2(ai["pos"]))
		var tex: Texture2D = ai.get("tex", null)
		if tex != null:
			var reg: Rect2 = ai["region"]
			var sc: Vector2 = ai["scale"]
			var off: Vector2 = ai["offset"]
			var tint: Color = ai["tint"]
			var draw_size := reg.size * sc
			var dest := Rect2(local_pos + off - draw_size * 0.5, draw_size)
			draw_texture_rect_region(tex, dest, reg, Color(tint.r, tint.g, tint.b, tint.a * a))

	# Hydro Glide cyan wake
	if on_water and velocity.length() > 25.0:
		draw_arc(Vector2(0, 5), 26.0, 0.0, TAU, 24, Color("#38bdf8", 0.65), 2.5)

	# Active Elemental Primer ring indicator
	if not primed_element.is_empty() and primed_timer > 0.0:
		var pcol := GameData.get_type_color(primed_element)
		var pa := clampf(primed_timer / 0.8, 0.0, 1.0)
		var hb_p := animator.get_hitbox_info()
		draw_arc(Vector2(hb_p["offset"]), float(hb_p["r"]) + 5.0, 0.0, TAU * clampf(primed_timer / 4.0, 0.05, 1.0), 20, Color(pcol.r, pcol.g, pcol.b, 0.78 * pa), 2.4)

	# Counter-Cast gold aura + orbiting golden sparks + micro-indicator after Shadow Step Perfect Dodge
	if counter_cast_timer > 0.0:
		var t_now := Time.get_ticks_msec() * 0.005
		var pulse := 1.0 + sin(t_now * 2.2) * 0.08
		draw_arc(Vector2(0, 5), 32.0 * pulse, 0.0, TAU, 24, Color("#facc15", 0.85), 2.6)
		draw_arc(Vector2(0, 5), 24.0 * pulse, 0.0, TAU, 20, Color("#fef08a", 0.45), 1.5)
		for i in range(5):
			var oa := t_now * 1.8 + (float(i) / 5.0) * TAU
			var sp := Vector2(cos(oa) * 34.0, -24.0 + sin(oa) * 16.0)
			var pts := PackedVector2Array([
				sp + Vector2(0.0, -5.0), sp + Vector2(3.5, 0.0),
				sp + Vector2(0.0, 5.0), sp + Vector2(-3.5, 0.0),
			])
			draw_colored_polygon(pts, Color("#fde047", 0.92))
		var hb_cc := animator.get_hitbox_info()
		var tag_pos := Vector2(0.0, float(hb_cc["foot_y"]) - float(hb_cc["vis_h"]) - 10.0)
		var font := ThemeDB.fallback_font
		draw_string(font, tag_pos + Vector2(-46.0, 1.0), "COUNTER +25%", HORIZONTAL_ALIGNMENT_CENTER, 92, 12, Color(0.0, 0.0, 0.0, 0.85))
		draw_string(font, tag_pos + Vector2(-46.0, 0.0), "COUNTER +25%", HORIZONTAL_ALIGNMENT_CENTER, 92, 12, Color("#fde047", 0.98))

	# Lucario Aura Sense passive indicator (subtle pulsing azure ring when armed + counter shockwave)
	if fighter_id == "lucario" and hp > 0.0:
		if aura_sense_cd <= 0.0:
			var ap := 0.55 + 0.45 * sin(Time.get_ticks_msec() * 0.008)
			draw_arc(Vector2(0.0, 2.0), 30.0 + ap * 4.0, 0.0, TAU, 24, Color("#38bdf8", 0.38 * ap), 2.2)
		if aura_sense_flash_timer > 0.0:
			var ft := 1.0 - (aura_sense_flash_timer / 0.36)
			draw_arc(Vector2(0.0, -24.0), 22.0 + ft * 64.0, 0.0, TAU, 28, Color("#7dd3fc", (1.0 - ft) * 0.95), 4.0)
			draw_circle(Vector2(0.0, -24.0), 16.0 * (1.0 - ft), Color("#ffffff", (1.0 - ft) * 0.85))

	# Boss Anti-Spam Reflect Barrier hex shield
	if reflect_barrier_timer > 0.0:
		var hb := animator.get_hitbox_info()
		draw_arc(Vector2(hb["offset"]), float(hb["r"]) + 10.0, 0.0, TAU, 6, Color("#38bdf8", 0.88), 3.5)
		draw_circle(Vector2(hb["offset"]), float(hb["r"]) + 8.0, Color("#38bdf8", 0.16))

	# Boss Staggered golden ring
	if is_boss_staggered:
		var hb := animator.get_hitbox_info()
		draw_arc(Vector2(hb["offset"]), float(hb["r"]) + 12.0, 0.0, TAU, 24, Color("#facc15", 0.9), 3.0)

	# Sea of Stars Multi-Pip Spell-Break Locks above Boss during channel
	if is_spell_break_channeling:
		var hb_sb := animator.get_hitbox_info()
		var base_y := float(hb_sb["foot_y"]) - float(hb_sb["vis_h"]) - 22.0
		var spacing := 20.0
		var start_x := -0.5 * float(spell_break_max_locks - 1) * spacing
		for i in range(spell_break_max_locks):
			var lp := Vector2(start_x + float(i) * spacing, base_y)
			var intact := i < spell_break_locks
			var pts := PackedVector2Array([
				lp + Vector2(0.0, -7.5), lp + Vector2(7.0, 0.0),
				lp + Vector2(0.0, 7.5), lp + Vector2(-7.0, 0.0),
			])
			if intact:
				draw_colored_polygon(pts, Color("#facc15", 0.96))
				draw_polyline(PackedVector2Array([pts[0], pts[1], pts[2], pts[3], pts[0]]), Color("#ffffff", 0.92), 1.6)
			else:
				draw_colored_polygon(pts, Color(0.15, 0.18, 0.25, 0.55))
				draw_polyline(PackedVector2Array([pts[0], pts[1], pts[2], pts[3], pts[0]]), Color("#94a3b8", 0.65), 1.4)

	# In-world Mouth/Cannon Charge Gather & Tekken 3-Frame Release Glint
	if charge_gather_timer > 0.0:
		var prog := 1.0 - (charge_gather_timer / charge_gather_max)
		var co := to_local(animator.get_cast_origin(global_position, face_angle, "beam"))
		var r := lerpf(32.0, 8.0, prog)
		draw_arc(co, r, 0.0, TAU, 20, charge_gather_color, 3.0)
		draw_circle(co, 6.0 + prog * 7.0, Color(charge_gather_color.r, charge_gather_color.g, charge_gather_color.b, 0.65))
	if release_glint_timer > 0.0:
		var co := to_local(animator.get_cast_origin(global_position, face_angle, "beam"))
		draw_line(co - Vector2(22, 0), co + Vector2(22, 0), Color.WHITE, 3.0)
		draw_line(co - Vector2(0, 22), co + Vector2(0, 22), Color.WHITE, 3.0)
		draw_circle(co, 10.0, Color("#fef08a", 0.9))

	# Debug [H] Hitbox & Cast Origin Visualizer
	if show_hitboxes:
		var hb := animator.get_hitbox_info()
		var off: Vector2 = hb["offset"]
		var r: float = hb["r"]
		draw_arc(off, r, 0.0, TAU, 28, Color("#4ade80", 0.9) if is_player else Color("#f87171", 0.9), 2.0)
		draw_circle(Vector2(0, hb["foot_y"]), 4.0, Color("#facc15"))
		var co := to_local(animator.get_cast_origin(global_position, face_angle, "basic"))
		draw_circle(co, 5.0, Color("#38bdf8"))
		draw_line(co, co + Vector2(cos(face_angle), sin(face_angle)) * 28.0, Color("#38bdf8"), 2.0)
