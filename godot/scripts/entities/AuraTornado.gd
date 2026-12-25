extends Node2D
class_name AuraTornado

## Centered Swirling Aura Tornado (Lucario's Aura Storm & reusable cyclone archetype)
## Tracks the caster's body, pulls nearby enemies inward, deals rapid multi-hit damage + Poise break,
## and finishes with a climactic outward Aura Burst shockwave.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var move_type: String = "FIGHTING"
var hit_kind: String = "signature"
var total_damage: float = 52.0
var total_poise: float = 48.0
var radius: float = 175.0
var pull_force: float = 160.0
var duration: float = 1.35
var ticks_total: int = 5
var color_main: Color = Color("#38bdf8")
var color_deep: Color = Color("#1d4ed8")
var color_core: Color = Color("#e0f2fe")

var _elapsed: float = 0.0
var _tick_cd: float = 0.0
var _ticks_done: int = 0
var _finisher_fired: bool = false

func setup(
	caster: Fighter,
	target: Fighter,
	p_arena: GrassySanctuary,
	cfg: Dictionary
) -> void:
	owner_fighter = caster
	target_fighter = target
	arena = p_arena
	move_type = str(cfg.get("type", "FIGHTING"))
	hit_kind = str(cfg.get("hit_kind", "signature"))
	total_damage = float(cfg.get("damage", 52.0))
	total_poise = float(cfg.get("poise", 48.0))
	radius = float(cfg.get("radius", 175.0))
	pull_force = float(cfg.get("pull_force", 160.0))
	duration = float(cfg.get("duration", 1.35))
	ticks_total = maxi(1, int(cfg.get("ticks", 5)))
	color_main = Color.html(str(cfg.get("color", "#38bdf8")))
	color_deep = color_main.darkened(0.42)
	color_core = color_main.lightened(0.65)
	if is_instance_valid(owner_fighter):
		global_position = owner_fighter.global_position
	z_index = 25
	SynthAudio.play_beam()

func _physics_process(delta: float) -> void:
	_elapsed += delta
	if is_instance_valid(owner_fighter):
		global_position = owner_fighter.global_position
	else:
		queue_free()
		return

	if _elapsed >= duration:
		if not _finisher_fired:
			_trigger_final_burst()
		queue_free()
		return

	# Continuous gentle inward vortex pull on rival within storm radius
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var to_center := global_position - target_fighter.global_position
		var dist := to_center.length()
		if dist <= radius * 1.25 and dist > 26.0:
			target_fighter.knockback_vel += to_center.normalized() * (pull_force * delta * 2.2)

	# Multi-hit storm damage ticks
	_tick_cd -= delta
	if _tick_cd <= 0.0 and _ticks_done < ticks_total:
		_ticks_done += 1
		_tick_cd = (duration * 0.84) / float(ticks_total)
		_apply_storm_tick()

	queue_redraw()

func _apply_storm_tick() -> void:
	if arena != null:
		arena.resolve_terrain_spell(global_position, move_type, owner_fighter, target_fighter)
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		if t_center.distance_to(global_position) <= radius + float(thb["r"]):
			var dmg_per := total_damage * 0.72 / float(ticks_total)
			var poise_per := total_poise * 0.72 / float(ticks_total)
			var swirl_dir := (global_position - t_center).normalized()
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, dmg_per, move_type, hit_kind, poise_per, swirl_dir, 45.0)
			hit_resolved.emit(t_center, res, move_type)

func _trigger_final_burst() -> void:
	_finisher_fired = true
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		if t_center.distance_to(global_position) <= radius * 1.18 + float(thb["r"]):
			var out_dir := (t_center - global_position).normalized()
			if out_dir.length_squared() < 0.01:
				out_dir = Vector2.RIGHT
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, total_damage * 0.34, move_type, hit_kind, total_poise * 0.34, out_dir, 150.0)
			hit_resolved.emit(t_center, res, move_type)

func _draw() -> void:
	var prog := clampf(_elapsed / maxf(0.05, duration), 0.0, 1.0)
	var fade_in := clampf(prog / 0.14, 0.0, 1.0)
	var fade_out := clampf(1.0 - maxf(0.0, (prog - 0.80) / 0.20), 0.0, 1.0)
	var alpha := fade_in * fade_out
	var spin := _elapsed * 11.5

	# Ground vortex shockwave rings around Lucario's feet
	var base_rx := radius * (0.85 + sin(_elapsed * 14.0) * 0.06)
	var base_ry := base_rx * 0.42
	_draw_ellipse(Vector2(0.0, 4.0), base_rx, base_ry, Color(color_deep.r, color_deep.g, color_deep.b, 0.22 * alpha), 28)
	_draw_ellipse_outline(Vector2(0.0, 4.0), base_rx, base_ry, Color(color_main.r, color_main.g, color_main.b, 0.72 * alpha), 3.0, 28)
	_draw_ellipse_outline(Vector2(0.0, 4.0), base_rx * 0.62, base_ry * 0.62, Color(color_core.r, color_core.g, color_core.b, 0.68 * alpha), 2.0, 22)

	# Multi-tiered rising tornado funnel rings (widening from feet -> sky!)
	var funnel_h := 220.0 * fade_in
	var layers := 9
	for i in range(layers):
		var lt := float(i) / float(layers - 1)
		var y_off := 4.0 - lt * funnel_h
		var wobble := sin(spin * 0.7 + lt * 5.0) * (10.0 * lt)
		var rx := lerpf(36.0, radius * 0.92, pow(lt, 0.85))
		var ry := rx * 0.32
		var col := color_core if (i % 3 == 0) else color_main
		var w := lerpf(4.5, 2.4, lt)
		var a_start := spin + lt * 3.4
		_draw_ellipse_arc(Vector2(wobble, y_off), rx, ry, a_start, a_start + PI * 1.45, Color(col.r, col.g, col.b, (0.78 - lt * 0.22) * alpha), w)
		_draw_ellipse_arc(Vector2(wobble, y_off), rx * 0.86, ry * 0.86, a_start + PI, a_start + PI * 2.1, Color(color_deep.r, color_deep.g, color_deep.b, 0.55 * alpha), w * 0.8)

	# Orbiting glowing aura shards rising up the funnel
	for s in range(12):
		var st := fmod(float(s) / 12.0 + _elapsed * 1.35, 1.0)
		var ang := spin * 1.25 + float(s) * 1.7
		var rx := lerpf(34.0, radius * 0.88, st)
		var ry := rx * 0.34
		var p := Vector2(cos(ang) * rx, 4.0 - st * funnel_h + sin(ang) * ry)
		draw_circle(p, 5.0 * (1.0 - st * 0.4), Color(color_core.r, color_core.g, color_core.b, 0.92 * alpha))
		draw_circle(p, 9.0 * (1.0 - st * 0.4), Color(color_main.r, color_main.g, color_main.b, 0.34 * alpha))

func _draw_ellipse(center: Vector2, rx: float, ry: float, color: Color, segments: int = 24) -> void:
	var pts := PackedVector2Array()
	pts.resize(segments)
	for i in range(segments):
		var a := (float(i) / float(segments)) * TAU
		pts[i] = center + Vector2(cos(a) * rx, sin(a) * ry)
	draw_colored_polygon(pts, color)

func _draw_ellipse_outline(center: Vector2, rx: float, ry: float, color: Color, width: float = 2.0, segments: int = 24) -> void:
	var pts := PackedVector2Array()
	pts.resize(segments + 1)
	for i in range(segments + 1):
		var a := (float(i) / float(segments)) * TAU
		pts[i] = center + Vector2(cos(a) * rx, sin(a) * ry)
	draw_polyline(pts, color, width)

func _draw_ellipse_arc(center: Vector2, rx: float, ry: float, a0: float, a1: float, color: Color, width: float = 2.5) -> void:
	var segs := 16
	var pts := PackedVector2Array()
	pts.resize(segs + 1)
	for i in range(segs + 1):
		var a := lerpf(a0, a1, float(i) / float(segs))
		pts[i] = center + Vector2(cos(a) * rx, sin(a) * ry)
	draw_polyline(pts, color, width)
