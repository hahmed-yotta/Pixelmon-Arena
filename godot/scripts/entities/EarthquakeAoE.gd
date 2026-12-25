extends Node2D
class_name EarthquakeAoE

## Ground-Shattering Earthquake AoE (Pokémon Arena 2D inspired)
## Centered on the caster: triggers heavy seismic camera screenshake, radiating jagged
## ground cracks, flying pixel-art stone debris chunks, a persistent cracked-earth decal,
## and 2 expanding physical shockwave pulses.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var move_type: String = "ROCK"
var hit_kind: String = "standard"
var damage: float = 30.0
var poise_dmg: float = 30.0
var max_radius: float = 235.0

var _elapsed: float = 0.0
var _duration: float = 0.78
var _pulse1_done: bool = false
var _pulse2_done: bool = false
var _cracks: Array[PackedVector2Array] = []
var _debris: Array[Dictionary] = []

func setup(
	caster: Fighter,
	target: Fighter,
	p_arena: GrassySanctuary,
	origin: Vector2,
	cfg: Dictionary
) -> void:
	owner_fighter = caster
	target_fighter = target
	arena = p_arena
	global_position = origin
	move_type = str(cfg.get("type", "ROCK"))
	hit_kind = str(cfg.get("hit_kind", "standard"))
	damage = float(cfg.get("damage", 30.0))
	poise_dmg = float(cfg.get("poise", 30.0))
	max_radius = float(cfg.get("radius", 235.0))
	z_index = 18

	# Generate 9 jagged radiating seismic fault lines
	_cracks.clear()
	for i in range(9):
		var base_a := (float(i) / 9.0) * TAU + randf_range(-0.18, 0.18)
		var pts := PackedVector2Array([Vector2.ZERO])
		var cur := Vector2.ZERO
		for seg in range(1, 6):
			var seg_len := (max_radius * 0.92) / 5.0
			var jitter := randf_range(-0.32, 0.32)
			var d := Vector2(cos(base_a + jitter), sin(base_a + jitter))
			cur += Vector2(d.x, d.y * 0.72) * seg_len
			pts.append(cur)
		_cracks.append(pts)

	# Launch 14 flying pixel-art stone chunks into the air
	_debris.clear()
	for i in range(14):
		var a := randf() * TAU
		var dist := randf_range(26.0, max_radius * 0.72)
		var start_p := Vector2(cos(a) * dist, sin(a) * dist * 0.72)
		_debris.append({
			"pos": start_p,
			"z": 0.0,
			"vz": randf_range(160.0, 290.0),
			"vx": cos(a) * randf_range(35.0, 95.0),
			"vy": sin(a) * randf_range(22.0, 62.0),
			"sz": randf_range(6.0, 13.0),
			"col": Color("#b45309") if (i % 2 == 0) else Color("#78350f"),
		})

	# Heavy seismic camera shake + persistent cracked earth decal on courtyard floor
	if is_instance_valid(owner_fighter) and owner_fighter.camera != null:
		owner_fighter.camera.add_attack_shake(Vector2.DOWN, 11.5, 0.48)
		owner_fighter.camera.add_zoom_pulse(0.04)
	if arena != null:
		arena.spawn_ground_decal(global_position, "cracked_earth", max_radius * 0.52, 14.0)
	SynthAudio.play_step(true)
	SynthAudio.play_cast(true)

func _physics_process(delta: float) -> void:
	_elapsed += delta
	if _elapsed >= _duration:
		queue_free()
		return

	if not _pulse1_done and _elapsed >= 0.04:
		_pulse1_done = true
		_apply_quake_pulse(0.65)
	if not _pulse2_done and _elapsed >= 0.24:
		_pulse2_done = true
		_apply_quake_pulse(0.45)
		if is_instance_valid(owner_fighter) and owner_fighter.camera != null:
			owner_fighter.camera.add_attack_shake(Vector2.UP, 9.0, 0.28)
		SynthAudio.play_step(true)

	# Update airborne rock debris with gravity
	for db in _debris:
		db["pos"] = Vector2(db["pos"]) + Vector2(float(db["vx"]), float(db["vy"])) * delta
		db["z"] = maxf(0.0, float(db["z"]) + float(db["vz"]) * delta)
		db["vz"] = float(db["vz"]) - 720.0 * delta

	queue_redraw()

func _apply_quake_pulse(dmg_frac: float) -> void:
	if not is_instance_valid(owner_fighter) or not is_instance_valid(target_fighter) or target_fighter.hp <= 0.0:
		return
	var d_vec := target_fighter.global_position - global_position
	# Slightly elliptical isometric floor check
	var iso_dist := Vector2(d_vec.x, d_vec.y / 0.76).length()
	if iso_dist <= max_radius:
		var kb_dir := d_vec.normalized() if d_vec.length_squared() > 1.0 else Vector2.RIGHT
		var res := CombatResolver.apply_hit(
			owner_fighter, target_fighter,
			damage * dmg_frac, move_type, hit_kind,
			poise_dmg * dmg_frac, kb_dir, 145.0, true
		)
		hit_resolved.emit(target_fighter.global_position + Vector2(0.0, -24.0), res, move_type)

func _draw() -> void:
	var prog := clampf(_elapsed / _duration, 0.0, 1.0)
	var alpha := clampf(1.0 - maxf(0.0, (prog - 0.55) / 0.45), 0.0, 1.0)
	var expand := clampf(_elapsed / 0.22, 0.0, 1.0)

	# Expanding elliptical ground shockwave rings
	for ring_i in range(2):
		var rp := clampf((_elapsed - float(ring_i) * 0.16) / 0.42, 0.0, 1.0)
		if rp > 0.0 and rp < 1.0:
			var ra := (1.0 - rp) * 0.90
			var rx := max_radius * (0.20 + rp * 0.85)
			var ry := rx * 0.72
			_draw_ellipse_ring(Vector2.ZERO, rx, ry, Color("#f59e0b", ra), 5.0 * (1.0 - rp * 0.5))
			_draw_ellipse_ring(Vector2.ZERO, rx * 0.92, ry * 0.92, Color("#fef08a", ra * 0.8), 2.5)

	# Jagged radiating fault cracks breaking open across the floor
	for crack in _cracks:
		var segs := maxi(1, int(floor(float(crack.size() - 1) * expand)))
		for s in range(segs):
			draw_line(crack[s], crack[s + 1], Color("#292524", 0.95 * alpha), 5.0)
			draw_line(crack[s], crack[s + 1], Color("#f59e0b", 0.78 * alpha), 2.0)

	# Flying stone debris chunks with ground contact shadows
	for db in _debris:
		var p: Vector2 = db["pos"]
		var z_h: float = float(db["z"])
		var sz: float = float(db["sz"])
		var c: Color = db["col"]
		draw_circle(p, sz * 0.45, Color(0.0, 0.0, 0.0, 0.35 * alpha))
		var top_p := p + Vector2(0.0, -z_h)
		draw_rect(Rect2(top_p - Vector2(sz * 0.5, sz * 0.5), Vector2(sz, sz)), Color(c.r, c.g, c.b, alpha))
		draw_rect(Rect2(top_p - Vector2(sz * 0.5, sz * 0.5), Vector2(sz * 0.45, sz * 0.45)), Color("#fcd34d", 0.75 * alpha))

func _draw_ellipse_ring(center: Vector2, rx: float, ry: float, col: Color, width: float) -> void:
	var pts := PackedVector2Array()
	for i in range(29):
		var a := (float(i) / 28.0) * TAU
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	draw_polyline(pts, col, width)