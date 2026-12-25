extends Node2D
class_name MeleeSlash

## Homing Physical Melee Strike (Pokémon Arena 2D inspired)
## Rapidly homes the caster toward the target with speed afterimages, then delivers
## 1-3 crisp pixel-art slash/claw bursts with physical ATK vs DEF damage & punchy hitstop.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var move_type: String = "FIGHTING"
var hit_kind: String = "basic"
var damage: float = 16.0
var poise_dmg: float = 7.0
var lunge_dist: float = 255.0
var lunge_speed: float = 860.0
var slash_radius: float = 80.0
var total_hits: int = 1
var leaves_scorch: bool = false
var slash_color: Color = Color("#38bdf8")

var _traveled: float = 0.0
var _lunging: bool = true
var _lunge_dir: Vector2 = Vector2.RIGHT
var _hits_done: int = 0
var _hit_timer: float = 0.0
var _slashes: Array[Dictionary] = []
var _afterimage_cd: float = 0.0

func setup(
	caster: Fighter,
	target: Fighter,
	p_arena: GrassySanctuary,
	angle: float,
	cfg: Dictionary
) -> void:
	owner_fighter = caster
	target_fighter = target
	arena = p_arena
	move_type = str(cfg.get("type", "FIGHTING"))
	hit_kind = str(cfg.get("hit_kind", "basic"))
	damage = float(cfg.get("damage", 16.0))
	poise_dmg = float(cfg.get("poise", 7.0))
	lunge_dist = float(cfg.get("lunge_dist", 255.0))
	lunge_speed = float(cfg.get("lunge_speed", 860.0))
	slash_radius = float(cfg.get("slash_radius", 80.0))
	total_hits = maxi(1, int(cfg.get("hits", 1)))
	leaves_scorch = bool(cfg.get("leaves_scorch", false))
	slash_color = Color.html(str(cfg.get("color", "#38bdf8")))
	_lunge_dir = Vector2(cos(angle), sin(angle))
	z_index = 32
	if is_instance_valid(owner_fighter):
		global_position = owner_fighter.global_position
		owner_fighter.animator.set_anim("Attack", true)

func _physics_process(delta: float) -> void:
	if not is_instance_valid(owner_fighter) or owner_fighter.hp <= 0.0:
		queue_free()
		return

	if _lunging:
		var target_pos := owner_fighter.global_position + _lunge_dir * lunge_dist
		if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
			target_pos = target_fighter.global_position
		var to_t := target_pos - owner_fighter.global_position
		var dist := to_t.length()
		if dist > 4.0:
			_lunge_dir = to_t / dist
			owner_fighter.face_angle = _lunge_dir.angle()

		var step := minf(lunge_speed * delta, maxf(0.0, dist - 42.0))
		if dist <= slash_radius * 0.82 or _traveled >= lunge_dist:
			_lunging = false
			_hit_timer = 0.0
		else:
			owner_fighter.global_position += Vector2(_lunge_dir.x, _lunge_dir.y * 0.85) * step
			owner_fighter.global_position.x = clampf(owner_fighter.global_position.x, GrassySanctuary.PLAY_MIN.x + 18.0, GrassySanctuary.PLAY_MAX.x - 18.0)
			owner_fighter.global_position.y = clampf(owner_fighter.global_position.y, GrassySanctuary.PLAY_MIN.y + 18.0, GrassySanctuary.PLAY_MAX.y - 18.0)
			_traveled += step
			_afterimage_cd -= delta
			if _afterimage_cd <= 0.0:
				_afterimage_cd = 0.032
				owner_fighter.spawn_melee_afterimage(slash_color)
		global_position = owner_fighter.global_position
	else:
		global_position = owner_fighter.global_position
		if _hits_done < total_hits:
			_hit_timer -= delta
			if _hit_timer <= 0.0:
				_deliver_strike()
				_hits_done += 1
				_hit_timer = 0.095

	# Tick slash arcs
	for i in range(_slashes.size() - 1, -1, -1):
		_slashes[i]["life"] = float(_slashes[i]["life"]) - delta
		if float(_slashes[i]["life"]) <= 0.0:
			_slashes.remove_at(i)

	if not _lunging and _hits_done >= total_hits and _slashes.is_empty():
		queue_free()
		return
	queue_redraw()

func _deliver_strike() -> void:
	owner_fighter.animator.set_anim("Attack", true)
	var ang := _lunge_dir.angle()
	var strike_pos := owner_fighter.global_position + _lunge_dir * (slash_radius * 0.55)
	var flip_s := -1.0 if (_hits_done % 2 == 1) else 1.0
	_slashes.append({
		"pos": strike_pos,
		"angle": ang,
		"radius": slash_radius,
		"flip": flip_s,
		"life": 0.22,
		"max_life": 0.22,
	})
	SynthAudio.play_cast(total_hits > 1)
	if leaves_scorch and arena != null and _hits_done == total_hits - 1:
		arena.spawn_ground_decal(strike_pos, "scorch", 44.0, 9.0)

	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		var my_hb := owner_fighter.animator.get_hitbox_info()
		var my_center := owner_fighter.global_position + Vector2(my_hb["offset"])
		if my_center.distance_to(t_center) <= slash_radius + float(thb["r"]) + 20.0:
			var per_dmg := damage / float(total_hits)
			var per_poise := poise_dmg / float(total_hits)
			var kb := 115.0 if (_hits_done == total_hits - 1) else 45.0
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, per_dmg, move_type, hit_kind, per_poise, _lunge_dir, kb, true)
			hit_resolved.emit(t_center, res, move_type)

func _draw() -> void:
	for sl in _slashes:
		var prog := 1.0 - clampf(float(sl["life"]) / float(sl["max_life"]), 0.0, 1.0)
		var alpha := clampf(1.0 - prog * prog, 0.0, 1.0)
		var local_p := to_local(Vector2(sl["pos"]))
		var ang: float = float(sl["angle"])
		var rad: float = float(sl["radius"]) * (0.85 + prog * 0.28)
		var flip: float = float(sl["flip"])
		var span := 1.85
		var start_a := ang - span * 0.5 * flip
		var end_a := ang + span * 0.5 * flip
		if start_a > end_a:
			var tmp := start_a
			start_a = end_a
			end_a = tmp
		# Outer elemental crescent arc + white-hot pixel core (Pokémon Arena 2D slash aesthetic)
		draw_arc(local_p, rad * 0.76, start_a, end_a, 18, Color(slash_color.r, slash_color.g, slash_color.b, 0.88 * alpha), 11.0 * (1.0 - prog * 0.45))
		draw_arc(local_p, rad * 0.72, start_a + 0.12, end_a - 0.12, 16, Color(1.0, 1.0, 1.0, 0.95 * alpha), 4.5 * (1.0 - prog * 0.4))
		# Crisp cross-spark at impact point
		var tip := local_p + Vector2(cos(ang), sin(ang)) * (rad * 0.65)
		draw_line(tip + Vector2(-12.0, -12.0) * alpha, tip + Vector2(12.0, 12.0) * alpha, Color(1.0, 1.0, 1.0, 0.9 * alpha), 3.0)
		draw_line(tip + Vector2(12.0, -12.0) * alpha, tip + Vector2(-12.0, 12.0) * alpha, Color(slash_color.r, slash_color.g, slash_color.b, 0.9 * alpha), 3.0)