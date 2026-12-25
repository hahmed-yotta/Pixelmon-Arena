extends Node2D
class_name DrainTether

## Sceptile Giga Drain — True Hit-Confirm Lifesteal & HP Siphon Orbs
## Travels as a verdant drain seed/bolt; ONLY heals on actual hit (50% lifesteal),
## visually pulling glowing emerald HP orbs from the struck enemy back into Sceptile.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)
signal drain_healed(caster: Fighter, amount: float)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var phase: String = "travel" # "travel" | "siphoning"
var velocity: Vector2 = Vector2.ZERO
var travel_dist: float = 0.0
var max_range: float = 520.0
var radius: float = 15.0
var damage: float = 24.0
var poise_dmg: float = 20.0
var lifesteal_ratio: float = 0.50
var hit_kind: String = "standard"

var siphon_timer: float = 0.0
var siphon_duration: float = 0.56
var siphon_start: Vector2 = Vector2.ZERO
var pending_heal: float = 0.0
var _orbs: Array[Dictionary] = []

func setup(
	caster: Fighter,
	target: Fighter,
	p_arena: GrassySanctuary,
	origin: Vector2,
	ang: float,
	cfg: Dictionary
) -> void:
	owner_fighter = caster
	target_fighter = target
	arena = p_arena
	global_position = origin
	var spd := float(cfg.get("speed", 580.0))
	velocity = Vector2(cos(ang), sin(ang)) * spd
	max_range = float(cfg.get("range", 520.0))
	radius = float(cfg.get("radius", 15.0))
	damage = float(cfg.get("damage", 24.0))
	poise_dmg = float(cfg.get("poise", 20.0))
	lifesteal_ratio = float(cfg.get("lifesteal_ratio", 0.50))
	hit_kind = str(cfg.get("hit_kind", "standard"))
	z_index = 25

func _physics_process(delta: float) -> void:
	if phase == "travel":
		# Soft forward-cone homing toward target
		if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
			var thb := target_fighter.animator.get_hitbox_info()
			var t_center := target_fighter.global_position + Vector2(thb["offset"])
			var to_t := t_center - global_position
			if to_t.length_squared() > 1.0:
				var cur_ang := velocity.angle()
				var diff := angle_difference(cur_ang, to_t.angle())
				if absf(diff) <= 0.42:
					var spd := velocity.length()
					var new_ang := cur_ang + clampf(diff, -2.4 * delta, 2.4 * delta)
					velocity = Vector2(cos(new_ang), sin(new_ang)) * spd

		var step := velocity * delta
		global_position += step
		travel_dist += step.length()
		if travel_dist >= max_range:
			queue_free()
			return

		if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
			var thb := target_fighter.animator.get_hitbox_info()
			var t_center := target_fighter.global_position + Vector2(thb["offset"])
			if global_position.distance_to(t_center) <= radius + float(thb["r"]):
				var res := CombatResolver.apply_hit(
					owner_fighter, target_fighter, damage, "GRASS", hit_kind, poise_dmg,
					velocity.normalized(), 95.0
				)
				hit_resolved.emit(t_center, res, "GRASS")
				if bool(res.get("hit", false)):
					var dealt := float(res.get("damage", damage))
					pending_heal = maxf(6.0, roundf(dealt * lifesteal_ratio))
					_begin_siphon(t_center)
				else:
					queue_free()
				return
	else:
		siphon_timer += delta
		if siphon_timer >= siphon_duration:
			if is_instance_valid(owner_fighter) and owner_fighter.hp > 0.0 and pending_heal > 0.0:
				owner_fighter.hp = minf(owner_fighter.max_hp, owner_fighter.hp + pending_heal)
				drain_healed.emit(owner_fighter, pending_heal)
			queue_free()
			return
	queue_redraw()

func _begin_siphon(hit_pos: Vector2) -> void:
	phase = "siphoning"
	siphon_timer = 0.0
	siphon_start = hit_pos
	_orbs.clear()
	for i in range(6):
		_orbs.append({
			"delay": float(i) * 0.05,
			"arc_side": (-1.0 if (i % 2 == 0) else 1.0) * randf_range(38.0, 82.0),
			"size": randf_range(5.0, 8.5),
		})

func _draw() -> void:
	if phase == "travel":
		# Glowing emerald drain sphere + orbiting leaf sparks
		var t := Time.get_ticks_msec() * 0.012
		draw_circle(Vector2.ZERO, radius * 1.25, Color("#16a34a", 0.30))
		draw_circle(Vector2.ZERO, radius * 0.88, Color("#22c55e", 0.92))
		draw_circle(Vector2.ZERO, radius * 0.45, Color("#dcfce7", 0.95))
		for i in range(3):
			var a := t + float(i) * (TAU / 3.0)
			var p := Vector2(cos(a), sin(a)) * (radius * 1.15)
			draw_circle(p, 3.8, Color("#86efac", 0.88))
		return

	# Siphoning phase: draw glowing tether + emerald HP orbs curving from enemy to caster
	if not is_instance_valid(owner_fighter):
		return
	var caster_center := to_local(owner_fighter.global_position + Vector2(0.0, -32.0))
	var enemy_center := to_local(
		(target_fighter.global_position + Vector2(0.0, -32.0)) if is_instance_valid(target_fighter) else siphon_start
	)
	var fade := clampf(1.0 - (siphon_timer / siphon_duration), 0.0, 1.0)

	# Faint emerald siphon tether line
	draw_line(enemy_center, caster_center, Color("#22c55e", 0.28 * fade), 6.0)
	draw_line(enemy_center, caster_center, Color("#bbf7d0", 0.45 * fade), 2.0)

	# Curved HP orbs traveling from enemy -> caster
	var diff := caster_center - enemy_center
	var perp := Vector2(-diff.y, diff.x).normalized()
	for orb in _orbs:
		var dly := float(orb["delay"])
		var local_t := clampf((siphon_timer - dly) / maxf(0.15, siphon_duration - dly), 0.0, 1.0)
		if local_t <= 0.0 or local_t >= 1.0:
			continue
		var mid := enemy_center.lerp(caster_center, 0.5) + perp * float(orb["arc_side"])
		var q0 := enemy_center.lerp(mid, local_t)
		var q1 := mid.lerp(caster_center, local_t)
		var pos := q0.lerp(q1, local_t)
		var sz := float(orb["size"]) * (1.15 - local_t * 0.35)
		draw_circle(pos, sz * 1.5, Color("#22c55e", 0.35))
		draw_circle(pos, sz, Color("#4ade80", 0.95))
		draw_circle(pos, sz * 0.45, Color("#ffffff", 0.95))
