extends Node2D
class_name PsychicBoulders

## Mewtwo's Telekinetic Psychic Boulders (Up to 4 Boulders)
## 1. Raises 4 courtyard boulders from the ground coated in a pulsing purple psychic aura.
## 2. Orbiting boulders act as a defensive shield: each eats 1 incoming attack & shatters.
## 3. Pressing [K] again (or Boss auto-hurl) hurls orbiting boulders straight at the enemy!

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)
signal all_boulders_spent(owner: Fighter)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var damage: float = 16.0
var poise_dmg: float = 10.0
var orbit_radius: float = 70.0
var orbit_duration: float = 5.5
var hurl_speed: float = 680.0

var _elapsed: float = 0.0
var _boulders: Array[Dictionary] = []
var _boss_hurl_timer: float = 0.95
var _spent_emitted: bool = false

func setup(
	caster: Fighter,
	target: Fighter,
	p_arena: GrassySanctuary,
	cfg: Dictionary
) -> void:
	owner_fighter = caster
	target_fighter = target
	arena = p_arena
	damage = float(cfg.get("damage", 16.0))
	poise_dmg = float(cfg.get("poise", 10.0))
	orbit_radius = float(cfg.get("orbit_radius", 70.0))
	orbit_duration = float(cfg.get("orbit_duration", 5.5))
	hurl_speed = float(cfg.get("hurl_speed", 680.0))
	var count := clampi(int(cfg.get("boulder_count", 4)), 1, 4)
	z_index = 26

	_boulders.clear()
	for i in range(count):
		var a := (float(i) / float(count)) * TAU
		var base_p := caster.global_position + Vector2(cos(a) * orbit_radius, sin(a) * orbit_radius * 0.72)
		_boulders.append({
			"state": "orbit", # "orbit" | "hurled" | "dead"
			"angle": a,
			"pos": base_p,
			"lift": 0.0,
			"vel": Vector2.ZERO,
			"traveled": 0.0,
			"trail": [],
		})
	SynthAudio.play_glint()

func get_orbiting_count() -> int:
	var c := 0
	for b in _boulders:
		if str(b["state"]) == "orbit":
			c += 1
	return c

func try_absorb_attack(attack_pos: Vector2) -> bool:
	# Find closest orbiting boulder and shatter it to block 1 incoming attack!
	var best_idx := -1
	var best_d := 99999.0
	for i in range(_boulders.size()):
		if str(_boulders[i]["state"]) != "orbit":
			continue
		var d := Vector2(_boulders[i]["pos"]).distance_to(attack_pos)
		if d < best_d:
			best_d = d
			best_idx = i
	if best_idx >= 0:
		_boulders[best_idx]["state"] = "dead"
		SynthAudio.play_glint()
		_check_all_spent()
		queue_redraw()
		return true
	return false

func hurl_next_boulder(target: Fighter) -> bool:
	if not is_instance_valid(owner_fighter):
		return false
	for b in _boulders:
		if str(b["state"]) == "orbit":
			b["state"] = "hurled"
			var b_pos: Vector2 = b["pos"]
			var aim_dir := Vector2(cos(owner_fighter.face_angle), sin(owner_fighter.face_angle))
			if is_instance_valid(target) and target.hp > 0.0:
				var thb := target.animator.get_hitbox_info()
				var t_center := target.global_position + Vector2(thb["offset"])
				aim_dir = (t_center - b_pos).normalized()
			b["vel"] = aim_dir * hurl_speed
			b["traveled"] = 0.0
			owner_fighter.animator.set_anim("Shoot", true)
			SynthAudio.play_cast(false)
			_check_all_spent()
			return true
	return false

func _check_all_spent() -> void:
	if _spent_emitted:
		return
	if get_orbiting_count() <= 0:
		_spent_emitted = true
		if is_instance_valid(owner_fighter):
			all_boulders_spent.emit(owner_fighter)

func _physics_process(delta: float) -> void:
	_elapsed += delta
	if not is_instance_valid(owner_fighter) or owner_fighter.hp <= 0.0:
		queue_free()
		return

	# Boss Mewtwo automatically holds shield briefly, then hurls boulders sequentially
	if not owner_fighter.is_player and get_orbiting_count() > 0:
		_boss_hurl_timer -= delta
		if _boss_hurl_timer <= 0.0:
			hurl_next_boulder(target_fighter)
			_boss_hurl_timer = 0.42

	# Auto-expire orbiting boulders after orbit_duration
	if _elapsed >= orbit_duration and get_orbiting_count() > 0:
		for b in _boulders:
			if str(b["state"]) == "orbit":
				b["state"] = "dead"
		_check_all_spent()

	var any_alive := false
	var hb := owner_fighter.animator.get_hitbox_info()
	var center := owner_fighter.global_position + Vector2(hb["offset"])

	for b in _boulders:
		var st := str(b["state"])
		if st == "dead":
			continue
		any_alive = true
		if st == "orbit":
			b["lift"] = minf(1.0, float(b["lift"]) + delta * 3.8)
			b["angle"] = float(b["angle"]) + delta * 3.2
			var a: float = float(b["angle"])
			var target_p := center + Vector2(cos(a) * orbit_radius, sin(a) * orbit_radius * 0.68)
			var ground_p := owner_fighter.global_position + Vector2(cos(a) * orbit_radius, sin(a) * orbit_radius * 0.68)
			b["pos"] = ground_p.lerp(target_p, float(b["lift"]))
		elif st == "hurled":
			var vel: Vector2 = b["vel"]
			if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
				var thb := target_fighter.animator.get_hitbox_info()
				var t_center := target_fighter.global_position + Vector2(thb["offset"])
				var desired := (t_center - Vector2(b["pos"])).angle()
				var cur_a := vel.angle()
				var diff := angle_difference(cur_a, desired)
				cur_a += clampf(diff, -4.2 * delta, 4.2 * delta)
				vel = Vector2(cos(cur_a), sin(cur_a)) * hurl_speed
				b["vel"] = vel
			var step := vel * delta
			b["pos"] = Vector2(b["pos"]) + step
			b["traveled"] = float(b["traveled"]) + step.length()
			var tr_arr: Array = b["trail"]
			tr_arr.append(Vector2(b["pos"]))
			if tr_arr.size() > 6:
				tr_arr.remove_at(0)

			var bp: Vector2 = b["pos"]
			if float(b["traveled"]) > 640.0 or bp.x < GrassySanctuary.PLAY_MIN.x or bp.x > GrassySanctuary.PLAY_MAX.x or bp.y < GrassySanctuary.PLAY_MIN.y or bp.y > GrassySanctuary.PLAY_MAX.y:
				b["state"] = "dead"
				continue

			if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
				var thb := target_fighter.animator.get_hitbox_info()
				var t_center := target_fighter.global_position + Vector2(thb["offset"])
				if bp.distance_to(t_center) <= 22.0 + float(thb["r"]):
					b["state"] = "dead"
					var res := CombatResolver.apply_hit(owner_fighter, target_fighter, damage, "PSYCHIC", "standard", poise_dmg, vel.normalized(), 110.0, false)
					hit_resolved.emit(bp, res, "PSYCHIC")

	if not any_alive:
		_check_all_spent()
		queue_free()
		return
	queue_redraw()

func _draw() -> void:
	var rock_tex := VFXTextures.get_tex("rock_boulder")
	for b in _boulders:
		var st := str(b["state"])
		if st == "dead":
			continue
		var bp: Vector2 = b["pos"]
		# Purple psychic trail when hurled
		if st == "hurled":
			var tr_arr: Array = b["trail"]
			for i in range(tr_arr.size()):
				var t := float(i + 1) / float(tr_arr.size() + 1)
				draw_circle(Vector2(tr_arr[i]), 12.0 * t, Color("#c084fc", 0.42 * t))
		# Pulsing purple telekinetic aura wrapping the boulder
		var pulse := 1.0 + sin(_elapsed * 14.0 + float(b["angle"])) * 0.12
		draw_circle(bp, 22.0 * pulse, Color("#a855f7", 0.34))
		draw_arc(bp, 19.0 * pulse, _elapsed * 5.0, _elapsed * 5.0 + PI * 1.4, 16, Color("#e879f9", 0.90), 2.6)
		# Crisp rock boulder sprite tinted slightly with purple psychic energy
		if rock_tex != null:
			draw_texture_rect(rock_tex, Rect2(bp - Vector2(15.0, 15.0), Vector2(30.0, 30.0)), false, Color(0.95, 0.84, 1.0, 1.0))