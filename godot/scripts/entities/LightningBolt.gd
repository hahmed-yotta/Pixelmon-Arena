extends Node2D
class_name LightningBolt

## Procedural Jagged Lightning Bolt (Pikachu Thunderbolt body-arc & Thunder sky-to-ground strike)
## Replaces horizontal laser beams with authentic crackling Electric bolts + full-body discharge aura.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var mode: String = "arc" # "arc" (body-to-target) | "sky_strike" (sky-to-ground)
var start_pos: Vector2 = Vector2.ZERO
var end_pos: Vector2 = Vector2.ZERO
var aim_angle: float = 0.0
var max_len: float = 540.0
var damage: float = 26.0
var poise_dmg: float = 22.0
var hit_kind: String = "standard"
var delay_timer: float = 0.0
var life: float = 0.42
var max_life: float = 0.42
var struck: bool = false
var has_hit: bool = false
var strike_radius: float = 64.0

var _regen_timer: float = 0.0
var _main_pts: PackedVector2Array = PackedVector2Array()
var _branches: Array[PackedVector2Array] = []

func setup_arc(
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
	mode = "arc"
	start_pos = origin
	aim_angle = ang
	max_len = float(cfg.get("max_len", 540.0))
	damage = float(cfg.get("damage", 26.0))
	poise_dmg = float(cfg.get("poise", 22.0))
	hit_kind = str(cfg.get("hit_kind", "standard"))
	life = float(cfg.get("life", 0.42))
	max_life = life
	delay_timer = 0.0
	struck = true
	z_index = 26

	var dir := Vector2(cos(ang), sin(ang))
	end_pos = start_pos + dir * max_len
	# Snap bolt endpoint onto rival if they are within a generous forward cone
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		var to_t := t_center - start_pos
		var dist := to_t.length()
		if dist <= max_len + 40.0 and dist > 1.0:
			var ang_diff := absf(angle_difference(ang, to_t.angle()))
			if ang_diff <= 0.34:
				end_pos = t_center
	_rebuild_jagged_segments()
	_check_arc_hit()

func setup_sky_strike(
	caster: Fighter,
	target: Fighter,
	p_arena: GrassySanctuary,
	ground_pos: Vector2,
	delay: float,
	cfg: Dictionary
) -> void:
	owner_fighter = caster
	target_fighter = target
	arena = p_arena
	mode = "sky_strike"
	end_pos = ground_pos
	start_pos = ground_pos + Vector2(randf_range(-28.0, 28.0), -620.0)
	damage = float(cfg.get("damage", 32.0))
	poise_dmg = float(cfg.get("poise", 28.0))
	hit_kind = str(cfg.get("hit_kind", "signature"))
	strike_radius = float(cfg.get("radius", 76.0))
	delay_timer = maxf(0.0, delay)
	life = float(cfg.get("life", 0.46))
	max_life = life
	struck = (delay_timer <= 0.0)
	z_index = 28
	if struck:
		_trigger_sky_impact()

func _process(delta: float) -> void:
	if not struck:
		delay_timer -= delta
		if delay_timer <= 0.0:
			struck = true
			_trigger_sky_impact()
		queue_redraw()
		return

	life -= delta
	if life <= 0.0:
		queue_free()
		return

	if mode == "arc" and is_instance_valid(owner_fighter):
		var hb := owner_fighter.animator.get_hitbox_info()
		start_pos = owner_fighter.global_position + Vector2(0.0, float(hb["foot_y"]) - float(hb["vis_h"]) * 0.42)

	_regen_timer -= delta
	if _regen_timer <= 0.0:
		_regen_timer = 0.055
		_rebuild_jagged_segments()
	queue_redraw()

func _trigger_sky_impact() -> void:
	_rebuild_jagged_segments()
	SynthAudio.play_beam()
	if arena != null:
		arena.resolve_terrain_spell(end_pos, "ELECTRIC", owner_fighter, target_fighter)
		arena.spawn_ground_decal(end_pos, "scorch", 42.0, 6.0)
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0 and not has_hit:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		var d := t_center.distance_to(end_pos)
		if d <= strike_radius + float(thb["r"]):
			has_hit = true
			var kb_dir := (t_center - end_pos).normalized()
			if kb_dir.length_squared() < 0.01:
				kb_dir = Vector2.RIGHT
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, damage, "ELECTRIC", hit_kind, poise_dmg, kb_dir, 145.0)
			hit_resolved.emit(t_center, res, "ELECTRIC")

func _check_arc_hit() -> void:
	if arena != null:
		for step_i in range(1, 5):
			var p := start_pos.lerp(end_pos, float(step_i) / 4.0)
			arena.resolve_terrain_spell(p, "ELECTRIC", owner_fighter, target_fighter)
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0 and not has_hit:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		var closest := Geometry2D.get_closest_point_to_segment(t_center, start_pos, end_pos)
		if closest.distance_to(t_center) <= float(thb["r"]) + 28.0:
			has_hit = true
			var kb_dir := (end_pos - start_pos).normalized()
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, damage, "ELECTRIC", hit_kind, poise_dmg, kb_dir, 130.0)
			hit_resolved.emit(t_center, res, "ELECTRIC")

func _rebuild_jagged_segments() -> void:
	var segs := 12 if mode == "sky_strike" else 10
	var diff := end_pos - start_pos
	var dist := maxf(1.0, diff.length())
	var perp := Vector2(-diff.y, diff.x) / dist
	var jitter := 26.0 if mode == "sky_strike" else 20.0

	var pts := PackedVector2Array()
	pts.resize(segs + 1)
	pts[0] = start_pos
	pts[segs] = end_pos
	for i in range(1, segs):
		var t := float(i) / float(segs)
		var env := sin(t * PI)
		pts[i] = start_pos.lerp(end_pos, t) + perp * randf_range(-jitter, jitter) * env
	_main_pts = pts

	_branches.clear()
	for b in range(3):
		var idx := randi_range(2, segs - 2)
		var b_start := pts[idx]
		var b_dir := (diff.normalized() + perp * randf_range(-0.9, 0.9)).normalized()
		var b_len := randf_range(38.0, 88.0)
		var b_pts := PackedVector2Array([
			b_start,
			b_start + b_dir * (b_len * 0.5) + perp * randf_range(-14.0, 14.0),
			b_start + b_dir * b_len,
		])
		_branches.append(b_pts)

func _draw() -> void:
	if not struck:
		# Sky-strike warning reticle on ground before bolt slams down
		var pulse := 0.55 + 0.45 * sin(Time.get_ticks_msec() * 0.025)
		draw_circle(end_pos, strike_radius * 0.85, Color("#facc15", 0.14 * pulse))
		draw_arc(end_pos, strike_radius * 0.85, 0.0, TAU, 24, Color("#fef08a", 0.78 * pulse), 2.5)
		draw_arc(end_pos, strike_radius * 0.42, 0.0, TAU, 16, Color("#ffffff", 0.65 * pulse), 1.8)
		return

	var alpha := clampf(life / maxf(0.01, max_life), 0.0, 1.0)
	if _main_pts.size() < 2:
		return

	# Full-body static discharge aura around caster on arc mode
	if mode == "arc":
		var r := 24.0 + (1.0 - alpha) * 28.0
		draw_circle(start_pos, r * 0.65, Color("#fef08a", alpha * 0.24))
		draw_arc(start_pos, r, 0.0, TAU, 18, Color("#facc15", alpha * 0.85), 3.0)

	# Outer electric glow + bright yellow body + white-hot core
	var w_outer := 16.0 if mode == "sky_strike" else 11.0
	var w_mid := 8.5 if mode == "sky_strike" else 5.5
	var w_core := 3.5 if mode == "sky_strike" else 2.2
	draw_polyline(_main_pts, Color("#eab308", alpha * 0.38), w_outer)
	draw_polyline(_main_pts, Color("#facc15", alpha * 0.92), w_mid)
	draw_polyline(_main_pts, Color("#ffffff", alpha * 0.98), w_core)

	# Crackling side branches
	for br in _branches:
		draw_polyline(br, Color("#facc15", alpha * 0.68), 3.2)
		draw_polyline(br, Color("#ffffff", alpha * 0.80), 1.4)

	# Impact starburst & shockwave ring at end_pos
	var imp_r := (strike_radius if mode == "sky_strike" else 34.0) * (0.45 + (1.0 - alpha) * 0.65)
	draw_circle(end_pos, imp_r * 0.48, Color("#fef9c3", alpha * 0.55))
	draw_arc(end_pos, imp_r, 0.0, TAU, 22, Color("#facc15", alpha * 0.88), 3.2)
