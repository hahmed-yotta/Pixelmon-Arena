extends Node2D
class_name Beam

## Textured Pixel-Art Scrolling Beam (Hydro Pump, Twin Hydro Cannon, Blast Burn, Psystrike)
## Uses VFXTextures pixel-art flow strips + energy_beam.gdshader on tapered Polygon2D streams,
## plus muzzle shockwave rings, crashing splash/nova tip, shedding droplets/embers, and Beam Clash detection.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)
signal clash_triggered(beam_a: Beam, beam_b: Beam)

const BEAM_SHADER := preload("res://shaders/energy_beam.gdshader")

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var move_type: String = "WATER"
var vfx_style: String = "hydro_pump"
var hit_kind: String = "standard"
var damage: float = 28.0
var poise_dmg: float = 22.0
var angle: float = 0.0
var origin: Vector2 = Vector2.ZERO
var current_len: float = 20.0
var max_len: float = 520.0
var expand_speed: float = 740.0
var width_start: float = 22.0
var width_end: float = 56.0
var is_twin: bool = false
var life: float = 0.58
var max_life: float = 0.58
var time_sec: float = 0.0
var has_hit: bool = false
var clashed: bool = false

var _stream_polys: Array[Polygon2D] = []
var _beam_mat: ShaderMaterial = null
var _sparks: Array[Dictionary] = []

func setup(p_owner: Fighter, p_target: Fighter, p_arena: GrassySanctuary, p_origin: Vector2, p_angle: float, cfg: Dictionary) -> void:
	owner_fighter = p_owner
	target_fighter = p_target
	arena = p_arena
	origin = p_origin
	angle = p_angle
	move_type = str(cfg.get("type", "WATER"))
	vfx_style = str(cfg.get("vfx", "hydro_pump"))
	hit_kind = str(cfg.get("hit_kind", "standard"))
	damage = float(cfg.get("damage", 28.0))
	poise_dmg = float(cfg.get("poise", 22.0))
	max_len = float(cfg.get("max_len", 520.0))
	expand_speed = float(cfg.get("expand_speed", 740.0))
	width_start = float(cfg.get("width_start", 22.0))
	width_end = float(cfg.get("width_end", 56.0))
	is_twin = bool(cfg.get("is_twin", false))
	life = float(cfg.get("life", 0.58))
	max_life = life
	z_index = 5
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_to_group("active_beams")
	_init_textured_streams()

func _init_textured_streams() -> void:
	var tex_key := "beam_water"
	if move_type == "FIRE":
		var is_blue := is_instance_valid(owner_fighter) and owner_fighter.fighter_id == "charizard" and owner_fighter.is_mega
		tex_key = "beam_fire_blue" if is_blue else "beam_fire"
	elif move_type == "PSYCHIC":
		tex_key = "beam_psychic"
	elif move_type == "ELECTRIC":
		tex_key = "beam_electric"
	elif move_type == "GRASS":
		tex_key = "beam_grass"
	elif move_type == "DRAGON":
		tex_key = "beam_dragon"
	elif move_type == "STEEL":
		tex_key = "beam_steel"
	elif move_type == "DARK":
		tex_key = "beam_dark"
	elif move_type == "GHOST":
		tex_key = "beam_ghost"
	var beam_tex := VFXTextures.get_tex(tex_key)

	_beam_mat = ShaderMaterial.new()
	_beam_mat.shader = BEAM_SHADER
	_beam_mat.set_shader_parameter("scroll_speed", 5.2 if is_twin else 4.2)
	_beam_mat.set_shader_parameter("alpha_mult", 1.0)

	var count := 2 if is_twin else 1
	for i in range(count):
		var poly := Polygon2D.new()
		poly.texture = beam_tex
		poly.texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
		poly.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		poly.material = _beam_mat
		poly.uv = PackedVector2Array([
			Vector2(0.0, 0.0),
			Vector2(64.0, 0.0),
			Vector2(64.0, 32.0),
			Vector2(0.0, 32.0),
		])
		add_child(poly)
		_stream_polys.append(poly)

func _physics_process(delta: float) -> void:
	time_sec += delta
	life -= delta
	if life <= 0.0 or clashed:
		queue_free()
		return

	# Anchor origin to caster's true mouth/cannon
	if is_instance_valid(owner_fighter) and owner_fighter.hp > 0.0:
		origin = owner_fighter.animator.get_cast_origin(owner_fighter.global_position, angle, "beam")

	current_len = minf(max_len, current_len + expand_speed * delta)

	# Spawn shedding pixel droplets / embers along the beam
	var dir := Vector2(cos(angle), sin(angle))
	var perp := Vector2(-dir.y, dir.x)
	if randf() < 0.78 and _sparks.size() < 26:
		var dist := randf_range(16.0, maxf(24.0, current_len))
		var side := -1.0 if randf() < 0.5 else 1.0
		var bw := lerpf(width_start, width_end, dist / maxf(1.0, max_len)) * 0.45
		_sparks.append({
			"pos": origin + dir * dist + perp * (side * bw),
			"vel": perp * (side * randf_range(45.0, 105.0)) + dir * randf_range(-20.0, 40.0),
			"life": randf_range(0.14, 0.28),
			"max_life": 0.28,
			"size": randf_range(2.2, 4.2),
		})
	for i in range(_sparks.size() - 1, -1, -1):
		_sparks[i]["life"] -= delta
		_sparks[i]["pos"] += _sparks[i]["vel"] * delta
		if _sparks[i]["life"] <= 0.0:
			_sparks.remove_at(i)

	# Update textured Polygon2D stream geometry
	var alpha := clampf(life / minf(0.18, max_life), 0.0, 1.0)
	if _beam_mat != null:
		_beam_mat.set_shader_parameter("alpha_mult", alpha)
	_sync_stream_polys(dir, perp)

	# Check opposing beam for Beam Clash!
	for node in get_tree().get_nodes_in_group("active_beams"):
		var other := node as Beam
		if other == null or other == self or other.clashed or clashed:
			continue
		if other.owner_fighter != null and owner_fighter != null and other.owner_fighter.is_player != owner_fighter.is_player:
			var tip_a := origin + dir * current_len
			var tip_b := other.origin + Vector2(cos(other.angle), sin(other.angle)) * other.current_len
			var mid_dist := _segment_distance(origin, tip_a, other.origin, tip_b)
			if mid_dist <= 44.0:
				clashed = true
				other.clashed = true
				clash_triggered.emit(self, other)
				queue_free()
				other.queue_free()
				return

	# Check hit against target fighter along beam segment
	if not has_hit and is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		var rel := t_center - origin
		var proj := clampf(rel.dot(dir), 0.0, current_len)
		var closest := origin + dir * proj
		var t_frac := proj / maxf(1.0, max_len)
		var beam_half_w := lerpf(width_start, width_end, t_frac) * 0.5
		if t_center.distance_to(closest) <= beam_half_w + float(thb["r"]):
			has_hit = true
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, damage, move_type, hit_kind, poise_dmg, dir, 135.0)
			hit_resolved.emit(closest, res, move_type)
			if arena != null:
				if move_type == "WATER":
					arena.spawn_ground_decal(closest, "water_pool", 56.0, 11.5)
				elif move_type == "FIRE":
					arena.spawn_ground_decal(closest, "scorch", 52.0, 10.5)

	queue_redraw()

func _sync_stream_polys(dir: Vector2, perp: Vector2) -> void:
	if _stream_polys.is_empty():
		return
	var uv_len := maxf(32.0, current_len * 0.45)
	if is_twin and _stream_polys.size() >= 2:
		var sides: Array[float] = [-1.0, 1.0]
		for idx in range(2):
			var off: Vector2 = perp * (sides[idx] * 16.0)
			var start := origin + off
			var tip := start + dir * current_len
			var w0 := width_start * 0.40
			var w1 := width_end * 0.40
			_stream_polys[idx].polygon = PackedVector2Array([
				start - perp * w0,
				tip - perp * w1,
				tip + perp * w1,
				start + perp * w0,
			])
			_stream_polys[idx].uv = PackedVector2Array([
				Vector2(0.0, 0.0),
				Vector2(uv_len, 0.0),
				Vector2(uv_len, 32.0),
				Vector2(0.0, 32.0),
			])
	else:
		var tip := origin + dir * current_len
		var w0 := width_start * 0.56
		var w1 := width_end * 0.56
		_stream_polys[0].polygon = PackedVector2Array([
			origin - perp * w0,
			tip - perp * w1,
			tip + perp * w1,
			origin + perp * w0,
		])
		_stream_polys[0].uv = PackedVector2Array([
			Vector2(0.0, 0.0),
			Vector2(uv_len, 0.0),
			Vector2(uv_len, 32.0),
			Vector2(0.0, 32.0),
		])

static func _segment_distance(a1: Vector2, a2: Vector2, b1: Vector2, b2: Vector2) -> float:
	var best := 99999.0
	for i in range(6):
		var pa := a1.lerp(a2, float(i) / 5.0)
		var pb := Geometry2D.get_closest_point_to_segment(pa, b1, b2)
		best = minf(best, pa.distance_to(pb))
	return best

func _draw() -> void:
	var alpha := clampf(life / minf(0.18, max_life), 0.0, 1.0)
	var dir := Vector2(cos(angle), sin(angle))
	var c_mid := Color("#38bdf8", alpha)
	var c_in := Color("#f0f9ff", alpha)
	if move_type == "FIRE":
		var is_blue := is_instance_valid(owner_fighter) and owner_fighter.fighter_id == "charizard" and owner_fighter.is_mega
		c_mid = Color("#38bdf8", alpha) if is_blue else Color("#fb923c", alpha)
		c_in = Color("#e0f2fe", alpha) if is_blue else Color("#fef08a", alpha)
	elif move_type == "PSYCHIC":
		c_mid = Color("#e879f9", alpha)
		c_in = Color("#fdf4ff", alpha)
	elif move_type == "ELECTRIC":
		c_mid = Color("#facc15", alpha)
		c_in = Color("#fef9c3", alpha)
	elif move_type == "GRASS":
		c_mid = Color("#22c55e", alpha)
		c_in = Color("#dcfce7", alpha)
	elif move_type == "DRAGON":
		c_mid = Color("#10b981", alpha)
		c_in = Color("#fef9c3", alpha)
	elif move_type == "STEEL":
		c_mid = Color("#cbd5e1", alpha)
		c_in = Color("#ffffff", alpha)
	elif move_type == "DARK":
		c_mid = Color("#9333ea", alpha)
		c_in = Color("#fde68a", alpha)
	elif move_type == "GHOST":
		c_mid = Color("#a855f7", alpha)
		c_in = Color("#f3e8ff", alpha)

	# Pressurized muzzle shockwave ring at cannon/mouth origin
	var ring_r := width_start * (0.65 + 0.14 * sin(time_sec * 36.0))
	draw_arc(origin, ring_r, 0.0, TAU, 18, c_in, 3.0)
	draw_circle(origin, width_start * 0.45, Color(c_in.r, c_in.g, c_in.b, 0.55 * alpha))

	# Crashing splash / flame-nova starburst tip
	var tip := origin + dir * current_len
	var tip_r := width_end * (0.50 + 0.08 * sin(time_sec * 42.0))
	draw_circle(tip, tip_r, Color(c_mid.r, c_mid.g, c_mid.b, 0.72 * alpha))
	draw_circle(tip, tip_r * 0.52, Color(c_in.r, c_in.g, c_in.b, 0.92 * alpha))
	for i in range(6):
		var a := time_sec * 9.0 + float(i) * (TAU / 6.0)
		var ray_dir := Vector2(cos(a), sin(a))
		draw_line(tip + ray_dir * (tip_r * 0.3), tip + ray_dir * (tip_r * 1.25), c_in, 2.5)

	# Shedding pixel droplets / sparks
	for sp in _sparks:
		var sa := clampf(sp["life"] / sp["max_life"], 0.0, 1.0) * alpha
		var sz: float = sp["size"]
		draw_rect(Rect2(Vector2(sp["pos"]) - Vector2(sz * 0.5, sz * 0.5), Vector2(sz, sz)), Color(c_in.r, c_in.g, c_in.b, sa))
