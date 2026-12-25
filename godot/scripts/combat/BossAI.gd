extends Node
class_name BossAI

## Council Boss State Machine (COMBO -> TELEGRAPH -> VULNERABLE -> STAGGERED -> RESET)
## Features:
## - Phase scaling at 100% (3 attacks) / 65% (4 attacks + Phase Surge) / 35% (5 attacks + Phase Surge)
## - Poise / Super-Armor bar + Staggered 1.30x punish window (2.6s or 22% HP cap)
## - Anti-Spam Reflect Barrier after 4+ consecutive Basic hits
## - Sea of Stars Spell-Break (Signature channel breakable by Standard/Signature)
## - Pokémon-style Enemy Trainer Command Popups
## - Boss Blastoise kit (Surf Wave cone, Hydro Pump beam, Rapid Spin ram, Hydro Cannon twin streams)

enum State { COMBO, TELEGRAPH, VULNERABLE, STAGGERED, RESET }

signal boss_attack_fired(boss: Fighter, attack_kind: String, origin: Vector2, angle: float)
signal trainer_command(speaker: String, line: String, color: Color)

var boss: Fighter = null
var target: Fighter = null
var ai_tier: String = "rival"
var trainer_id: String = "blue"

var state: int = State.COMBO
var state_timer: float = 0.8
var attacks_left: int = 3
var pending_attack: String = "basic"
var pending_angle: float = 0.0

var phase_65_triggered: bool = false
var phase_35_triggered: bool = false
var stagger_start_hp: float = 0.0
var strafe_sign: float = 1.0
var _reflect_cd: float = 0.0

func setup(p_boss: Fighter, p_target: Fighter, p_tier: String = "rival", p_trainer_id: String = "") -> void:
	boss = p_boss
	target = p_target
	ai_tier = p_tier
	trainer_id = p_trainer_id if not p_trainer_id.is_empty() else GameData.get_auto_rival_trainer(p_boss.fighter_id)
	state = State.COMBO
	state_timer = 0.9
	attacks_left = 3
	phase_65_triggered = false
	phase_35_triggered = false
	_reflect_cd = 0.0

func _get_tier_speed_mult() -> float:
	match ai_tier:
		"casual": return 0.78
		"rival": return 0.94
		"ace": return 1.08
		"champion": return 1.22
		_: return 1.0

func _get_phase_attack_count() -> int:
	if boss == null:
		return 3
	var hp_frac := boss.hp / maxf(1.0, boss.max_hp)
	if hp_frac <= 0.35:
		return 5
	if hp_frac <= 0.65:
		return 4
	return 3

func _get_trainer_name() -> String:
	var tr := GameData.get_trainer(trainer_id)
	var nm := str(tr.get("name", "RIVAL")).to_upper()
	var title := str(tr.get("title", ""))
	if trainer_id == "red":
		return "CHAMPION RED"
	if not title.is_empty():
		return nm
	return "RIVAL"

func _get_reflect_move_name() -> String:
	if boss == null:
		return "PROTECT"
	match boss.fighter_id:
		"blastoise": return "WITHDRAW"
		"charizard": return "WING DEFLECT"
		"mewtwo": return "BARRIER"
		"deoxys": return "PHASE SHIFT"
		_: return "REFLECT"

func _physics_process(delta: float) -> void:
	if boss == null or target == null or boss.hp <= 0.0 or target.hp <= 0.0 or boss.combat_locked:
		return

	_reflect_cd = maxf(0.0, _reflect_cd - delta)
	var bhb := boss.animator.get_hitbox_info()
	var thb := target.animator.get_hitbox_info()
	var to_target := (target.global_position + Vector2(thb["offset"])) - (boss.global_position + Vector2(bhb["offset"]))
	var dist := to_target.length()
	var ang := to_target.angle()

	# Check Poise Break -> STAGGERED transition
	if boss.is_boss_staggered and state != State.STAGGERED:
		state = State.STAGGERED
		state_timer = 2.6
		stagger_start_hp = boss.hp
		boss.move_vel = Vector2.ZERO
		boss.animator.set_anim("Hurt", true)
		return

	# Check Phase-Transition Signature Surge (65% & 35% HP)
	var hp_frac := boss.hp / maxf(1.0, boss.max_hp)
	if not phase_65_triggered and hp_frac <= 0.65:
		phase_65_triggered = true
		_start_phase_surge(ang)
		return
	if not phase_35_triggered and hp_frac <= 0.35:
		phase_35_triggered = true
		if not boss.is_mega:
			boss.trigger_mega_evolution()
		_start_phase_surge(ang)
		return

	# Check Anti-Spam Comeback Reflect Barrier (4+ consecutive Basic hits)
	if boss.consecutive_basic_hits >= 4 and _reflect_cd <= 0.0 and state != State.STAGGERED:
		boss.consecutive_basic_hits = 0
		boss.reflect_barrier_timer = 2.4
		_reflect_cd = 6.5
		var rname := _get_reflect_move_name()
		trainer_command.emit(_get_trainer_name(), "%s, use %s!" % [boss.fighter_id.capitalize(), rname], Color("#38bdf8"))
		SynthAudio.play_glint()
		if state == State.VULNERABLE:
			state_timer = minf(state_timer, 0.25)

	match state:
		State.COMBO:
			boss.face_angle = ang
			# Melee Bosses close to strike range; ranged casters hold spacing while strafing
			var b_fd := GameData.get_fighter(boss.fighter_id)
			var is_melee_boss := bool(b_fd.get("move1", {}).get("is_melee", false))
			var desired_dist := 170.0 if is_melee_boss else (255.0 if boss.fighter_id == "blastoise" else 290.0)
			var move_dir := Vector2.ZERO
			if dist > desired_dist + 45.0:
				move_dir = to_target.normalized()
			elif dist < desired_dist - 65.0:
				move_dir = -to_target.normalized()
			else:
				move_dir = Vector2(-to_target.y, to_target.x).normalized() * strafe_sign
			var spd := boss.base_speed * (1.32 if boss.on_water else 1.0) * _get_tier_speed_mult()
			var b_accel := 14.0 if boss.on_water else (4.8 if boss.is_heavy else 10.0)
			var iso_dir := Vector2(move_dir.x, move_dir.y * 0.82)
			boss.move_vel = boss.move_vel.lerp(iso_dir * spd, clampf(b_accel * delta, 0.0, 1.0))

			state_timer -= delta
			if state_timer <= 0.0:
				_begin_telegraph(ang)

		State.TELEGRAPH:
			var brake := 7.2 if boss.is_heavy else 11.0
			boss.move_vel = boss.move_vel.lerp(Vector2.ZERO, clampf(brake * delta, 0.0, 1.0))
			# Mild tracking during early windup only
			if state_timer > 0.20:
				pending_angle = lerp_angle(pending_angle, ang, clampf(3.0 * delta, 0.0, 1.0))
				boss.face_angle = pending_angle
			state_timer -= delta
			if state_timer <= 0.0:
				_execute_telegraphed_attack()

		State.VULNERABLE:
			boss.is_boss_telegraphing = false
			boss.is_spell_break_channeling = false
			boss.move_vel = boss.move_vel.lerp(Vector2.ZERO, clampf(12.0 * delta, 0.0, 1.0))
			boss.face_angle = ang
			state_timer -= delta
			if state_timer <= 0.0:
				state = State.RESET
				state_timer = 0.45

		State.STAGGERED:
			boss.move_vel = boss.move_vel.lerp(Vector2.ZERO, clampf(12.0 * delta, 0.0, 1.0))
			state_timer -= delta
			# Anti-infinite cap: end stagger early if boss loses 22% max HP
			var dmg_taken := stagger_start_hp - boss.hp
			if state_timer <= 0.0 or dmg_taken >= boss.max_hp * 0.22:
				boss.is_boss_staggered = false
				state = State.RESET
				state_timer = 0.45

		State.RESET:
			# Armor Up + push away slightly + start next combo cycle
			boss.poise = boss.max_poise
			var away := -to_target.normalized() if dist < 210.0 else Vector2.ZERO
			var r_accel := 5.5 if boss.is_heavy else 10.0
			boss.move_vel = boss.move_vel.lerp(Vector2(away.x, away.y * 0.82) * boss.base_speed * 1.15, clampf(r_accel * delta, 0.0, 1.0))
			state_timer -= delta
			if state_timer <= 0.0:
				strafe_sign = -strafe_sign
				attacks_left = _get_phase_attack_count()
				state = State.COMBO
				state_timer = 0.65

func _start_phase_surge(ang: float) -> void:
	# Phase-Transition Signature Surge: immediate Spell-Breakable Signature Finale!
	boss.poise = boss.max_poise
	boss.is_boss_staggered = false
	boss.is_boss_telegraphing = true
	boss.is_spell_break_channeling = true
	pending_attack = "signature"
	pending_angle = ang
	boss.face_angle = ang
	state = State.TELEGRAPH
	state_timer = 1.25 # Generous Sea of Stars Spell-Break window!
	var fd := GameData.get_fighter(boss.fighter_id)
	var ult_name := str(fd.get("ult", {}).get("name", "SIGNATURE")).to_upper()
	var col := Color.html(str(fd.get("color", "#f97316")))
	boss.start_charge_gather(state_timer, col)
	boss.animator.set_anim("Charge", true)
	trainer_command.emit(_get_trainer_name(), "%s, unleash %s!" % [boss.fighter_id.capitalize(), ult_name], col)

func _begin_telegraph(ang: float) -> void:
	boss.is_boss_telegraphing = true
	pending_angle = ang
	boss.face_angle = ang
	state = State.TELEGRAPH

	var fd := GameData.get_fighter(boss.fighter_id)
	var col := Color.html(str(fd.get("color", "#38bdf8")))
	var is_last := attacks_left <= 1

	if is_last:
		# Signature Finale (Spell-Breakable!)
		pending_attack = "signature"
		boss.is_spell_break_channeling = true
		state_timer = 1.15 / _get_tier_speed_mult()
		var ult_name := str(fd.get("ult", {}).get("name", "SIGNATURE")).to_upper()
		trainer_command.emit(_get_trainer_name(), "%s, use %s!" % [boss.fighter_id.capitalize(), ult_name], col)
	else:
		boss.is_spell_break_channeling = false
		var roll := randf()
		var extras: Array = fd.get("boss_extra_moves", [])
		var picked_extra: Dictionary = {}
		if not extras.is_empty():
			var tgt_type := str(GameData.get_fighter(target.fighter_id).get("type", "NORMAL"))
			var accum := 0.0
			for ex in extras:
				if not (ex is Dictionary):
					continue
				var pref_type := str(ex.get("prefer_vs_type_resist", ""))
				if not pref_type.is_empty() and GameData.get_type_mult(pref_type, tgt_type) >= 1.0:
					continue
				accum += float(ex.get("weight", 0.30))
				if roll < accum:
					picked_extra = ex
					break

		if not picked_extra.is_empty():
			pending_attack = str(picked_extra.get("key", "standard"))
			state_timer = float(picked_extra.get("telegraph", 0.62)) / _get_tier_speed_mult()
			var ex_label := str(picked_extra.get("label", pending_attack.to_upper()))
			var ex_col := Color.html(str(picked_extra.get("color", str(fd.get("color", "#38bdf8")))))
			trainer_command.emit(_get_trainer_name(), "%s, use %s!" % [boss.fighter_id.capitalize(), ex_label], ex_col)
		elif roll < 0.54:
			pending_attack = "standard"
			state_timer = 0.68 / _get_tier_speed_mult()
			var m2_name := str(fd.get("move2", {}).get("name", "SPECIAL")).to_upper()
			trainer_command.emit(_get_trainer_name(), "%s, use %s!" % [boss.fighter_id.capitalize(), m2_name], col)
		else:
			pending_attack = "basic"
			state_timer = 0.42 / _get_tier_speed_mult()

	boss.start_charge_gather(state_timer, col)
	boss.animator.set_anim("Charge" if pending_attack != "basic" else "Shoot", true)

func _execute_telegraphed_attack() -> void:
	boss.is_boss_telegraphing = false
	boss.is_spell_break_channeling = false
	boss.trigger_release_glint()

	var fd := GameData.get_fighter(boss.fighter_id)
	var extra_mv: Dictionary = {}
	for ex in fd.get("boss_extra_moves", []):
		if ex is Dictionary and str(ex.get("key", "")) == pending_attack:
			extra_mv = ex
			break

	if str(extra_mv.get("kind", "")) == "dash_ram":
		boss.animator.set_anim(str(extra_mv.get("anim", "Attack")), true)
		boss.dash_dir = Vector2(cos(pending_angle), sin(pending_angle))
		boss.fsm.start_dash(0.32)
		boss.move_vel = boss.dash_dir * 480.0
	else:
		var mv: Dictionary = extra_mv
		if mv.is_empty():
			var mv_key := "ult" if pending_attack == "signature" else ("move2" if pending_attack == "standard" else "move1")
			mv = fd.get(mv_key, {})
		var is_melee_mv := bool(mv.get("is_melee", false))
		var release_anim := "Attack" if is_melee_mv else "Shoot"
		var anchor := str(mv.get("origin_anchor", ""))
		boss.animator.set_anim(release_anim, true)
		var kind := "beam" if (pending_attack == "standard" or pending_attack == "signature") else "basic"
		var origin := boss.animator.get_cast_origin(boss.global_position, pending_angle, kind, anchor)
		if is_instance_valid(target) and target.hp > 0.0:
			var thb := target.animator.get_hitbox_info()
			var t_center := target.global_position + Vector2(thb["offset"])
			pending_angle = (t_center - origin).angle()
			origin = boss.animator.get_cast_origin(boss.global_position, pending_angle, kind, anchor)
			pending_angle = (t_center - origin).angle()
		boss_attack_fired.emit(boss, pending_attack, origin, pending_angle)

	attacks_left -= 1
	if attacks_left <= 0:
		state = State.VULNERABLE
		state_timer = 1.65 / _get_tier_speed_mult()
	else:
		state = State.COMBO
		state_timer = 0.75 / _get_tier_speed_mult()
