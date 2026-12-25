extends Node2D
class_name GrassySanctuary

## Grand Sanctum Courtyard — Proper 2.5D Pixel-Art Fighting Stage (1280x768)
## Uses crisp pixel-art stage backdrop with 1:1 aligned interactive landmarks:
## - 2 sunken turquoise reflecting basins (NW & SE) with live water shimmer + Hydro Glide
## - 2 glowing arcane floor runestones (Left & Right) with pulsing energy rings
## - 4 corner flaming pillar braziers with flickering fire glow & rising embers
## - Organic ground decals (water pools & ember scorch marks), footprints, and sunlit dust motes.

const STAGE_TEX_PATH := "res://assets/arena/grand_sanctum_stage.jpg"
const PLAY_MIN := Vector2(118.0, 214.0)
const PLAY_MAX := Vector2(1162.0, 692.0)
const MAX_DECALS := 12

var stage_tex: Texture2D = null
var reflecting_pools: Array[Dictionary] = []
var runestones: Array[Dictionary] = []
var braziers: Array[Dictionary] = []
var ground_decals: Array[Dictionary] = []
var footprints: Array[Dictionary] = []
var _puddle_ripples: Array[Dictionary] = []
var _motes: Array[Dictionary] = []
var _embers: Array[Dictionary] = []
var time_sec: float = 0.0

var player_trainer_tex: Texture2D = null
var boss_trainer_tex: Texture2D = null
var player_trainer_hop: float = 0.0
var boss_trainer_hop: float = 0.0
var show_sideline_trainers: bool = false

func _ready() -> void:
	z_index = -10
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	stage_tex = GameData.get_cached_texture(STAGE_TEX_PATH)
	_build_landmarks()

func _build_landmarks() -> void:
	# 1:1 aligned to Grand Sanctum Courtyard (1280x768)
	reflecting_pools = [
		{ "pos": Vector2(302.0, 304.0), "rx": 78.0, "ry": 40.0, "electrified": 0.0 },
		{ "pos": Vector2(972.0, 594.0), "rx": 78.0, "ry": 40.0, "electrified": 0.0 },
	]

	runestones = [
		{ "pos": Vector2(272.0, 446.0), "r": 42.0, "charge_type": "", "color": Color("#38bdf8"), "timer": 0.0 },
		{ "pos": Vector2(1006.0, 446.0), "r": 42.0, "charge_type": "", "color": Color("#38bdf8"), "timer": 0.0 },
	]

	braziers = [
		{ "pos": Vector2(166.0, 174.0), "color": Color("#f97316"), "flare_timer": 0.0 },
		{ "pos": Vector2(1112.0, 174.0), "color": Color("#f97316"), "flare_timer": 0.0 },
		{ "pos": Vector2(166.0, 586.0), "color": Color("#f97316"), "flare_timer": 0.0 },
		{ "pos": Vector2(1112.0, 586.0), "color": Color("#f97316"), "flare_timer": 0.0 },
	]

	_motes.clear()
	for i in range(18):
		_motes.append({
			"pos": Vector2(randf_range(140.0, 1140.0), randf_range(160.0, 680.0)),
			"vel": Vector2(randf_range(6.0, 16.0), randf_range(-8.0, 4.0)),
			"phase": randf() * TAU,
			"size": randf_range(1.6, 2.8),
		})

	ground_decals.clear()
	footprints.clear()
	_puddle_ripples.clear()
	_embers.clear()
	queue_redraw()

func _process(delta: float) -> void:
	time_sec += delta
	if player_trainer_hop > 0.0:
		player_trainer_hop = maxf(0.0, player_trainer_hop - delta)
	if boss_trainer_hop > 0.0:
		boss_trainer_hop = maxf(0.0, boss_trainer_hop - delta)

	for i in range(ground_decals.size() - 1, -1, -1):
		ground_decals[i]["life"] -= delta
		if ground_decals[i]["life"] <= 0.0:
			ground_decals.remove_at(i)

	for i in range(footprints.size() - 1, -1, -1):
		footprints[i]["life"] -= delta
		if footprints[i]["life"] <= 0.0:
			footprints.remove_at(i)

	for i in range(_puddle_ripples.size() - 1, -1, -1):
		_puddle_ripples[i]["life"] -= delta
		if _puddle_ripples[i]["life"] <= 0.0:
			_puddle_ripples.remove_at(i)

	for b in braziers:
		if b["flare_timer"] > 0.0:
			b["flare_timer"] = maxf(0.0, b["flare_timer"] - delta)
		if randf() < delta * 5.0:
			_embers.append({
				"pos": Vector2(b["pos"]) + Vector2(randf_range(-6.0, 6.0), -6.0),
				"vel": Vector2(randf_range(-10.0, 10.0), randf_range(-34.0, -18.0)),
				"color": b["color"],
				"life": randf_range(0.45, 0.85),
				"max_life": 0.85,
			})

	for i in range(_embers.size() - 1, -1, -1):
		_embers[i]["life"] -= delta
		_embers[i]["pos"] += _embers[i]["vel"] * delta
		if _embers[i]["life"] <= 0.0:
			_embers.remove_at(i)

	for m in _motes:
		m["pos"] += m["vel"] * delta
		if m["pos"].x > 1160.0:
			m["pos"].x = 120.0
		if m["pos"].y < 140.0:
			m["pos"].y = 680.0
		elif m["pos"].y > 690.0:
			m["pos"].y = 160.0

	queue_redraw()

func spawn_ground_decal(pos: Vector2, kind: String, radius: float = 48.0, duration: float = 11.0) -> void:
	var clamped := Vector2(clampf(pos.x, PLAY_MIN.x + 24.0, PLAY_MAX.x - 24.0), clampf(pos.y, PLAY_MIN.y + 24.0, PLAY_MAX.y - 24.0))
	for d in ground_decals:
		if d["kind"] == kind and d["pos"].distance_to(clamped) < radius * 0.72:
			d["r"] = minf(84.0, maxf(d["r"], radius) + 6.0)
			d["life"] = maxf(d["life"], duration)
			d["max_life"] = maxf(d["max_life"], duration)
			return
	if ground_decals.size() >= MAX_DECALS:
		ground_decals.remove_at(0)
	ground_decals.append({
		"pos": clamped,
		"kind": kind,
		"r": radius,
		"life": duration,
		"max_life": duration,
		"seed": randf() * TAU,
	})

func spawn_footprint(pos: Vector2, color: Color = Color(0.08, 0.16, 0.10, 0.30), radius: float = 5.0) -> void:
	if footprints.size() > 36:
		footprints.remove_at(0)
	footprints.append({ "pos": pos, "color": color, "r": radius, "life": 1.1, "max_life": 1.1 })

func spawn_puddle_ripple(pos: Vector2) -> void:
	if _puddle_ripples.size() > 20:
		_puddle_ripples.remove_at(0)
	_puddle_ripples.append({ "pos": pos, "life": 0.62, "max_life": 0.62 })

func flare_braziers(color: Color, duration: float = 3.0) -> void:
	for b in braziers:
		b["color"] = color
		b["flare_timer"] = duration

func set_trainers(player_trainer_id: String, boss_trainer_id: String) -> void:
	player_trainer_tex = GameData.get_trainer_texture(player_trainer_id)
	boss_trainer_tex = GameData.get_trainer_texture(boss_trainer_id)
	show_sideline_trainers = true
	queue_redraw()

func clear_trainers() -> void:
	show_sideline_trainers = false
	queue_redraw()

func trigger_trainer_hop(is_player: bool) -> void:
	if is_player:
		player_trainer_hop = 0.36
	else:
		boss_trainer_hop = 0.36

func is_point_on_water(pos: Vector2) -> bool:
	for rp in reflecting_pools:
		var rel: Vector2 = pos - rp["pos"]
		var nx := rel.x / maxf(1.0, rp["rx"] + 12.0)
		var ny := rel.y / maxf(1.0, rp["ry"] + 12.0)
		if nx * nx + ny * ny <= 1.0:
			return true
	for d in ground_decals:
		if d["kind"] == "water_pool" and pos.distance_to(d["pos"]) <= d["r"] + 16.0:
			return true
	return false

func _draw() -> void:
	# 1. Grand Sanctum Courtyard pixel-art stage backdrop
	if stage_tex != null:
		draw_texture_rect(stage_tex, Rect2(0.0, 0.0, GameData.WORLD_W, GameData.WORLD_H), false)
	else:
		draw_rect(Rect2(0.0, 0.0, GameData.WORLD_W, GameData.WORLD_H), Color("#2d5a3c"))

	# 2. Animated water shimmer & ripples over the 2 painted reflecting basins
	for rp in reflecting_pools:
		var p: Vector2 = rp["pos"]
		var rx: float = rp["rx"]
		var ry: float = rp["ry"]
		var shim := sin(time_sec * 2.5 + p.x * 0.01) * 7.0
		_draw_ellipse(p + Vector2(-14.0 + shim, -6.0), rx * 0.28, ry * 0.14, Color("#e0f2fe", 0.32))
		_draw_ellipse(p + Vector2(16.0 - shim * 0.7, 7.0), rx * 0.20, ry * 0.11, Color("#bae6fd", 0.26))
		var rip := fmod(time_sec * 0.65 + p.x * 0.002, 1.0)
		_draw_ellipse_outline(p, rx * (0.35 + rip * 0.50), ry * (0.35 + rip * 0.50), Color("#f0f9ff", 0.34 * (1.0 - rip)), 1.5)

	# 3. Animated arcane pulse over the 2 painted floor runestones
	for rs in runestones:
		var p: Vector2 = rs["pos"]
		var rad: float = rs["r"]
		var pulse := 0.55 + 0.45 * sin(time_sec * 3.2 + p.x * 0.01)
		var col: Color = rs["color"]
		_draw_ellipse_outline(p, rad * 0.96, rad * 0.78, Color(col.r, col.g, col.b, 0.28 * pulse), 2.0)

	# 4. Animated Pixel-Art Ground Decals (Multi-Lobed Water Puddles & Cracked Scorch Marks)
	for d in ground_decals:
		var alpha := clampf(d["life"] / minf(2.0, d["max_life"]), 0.0, 1.0)
		var p: Vector2 = d["pos"]
		var r: float = d["r"]
		var sd: float = d["seed"]
		var w := r * 2.35
		var h := r * 1.62
		if d["kind"] == "water_pool":
			var frame_idx := int(floor(time_sec * 5.5 + sd)) % 4
			var p_tex := VFXTextures.get_tex("puddle_%d" % frame_idx)
			draw_texture_rect(p_tex, Rect2(p.x - w * 0.5, p.y - h * 0.5, w, h), false, Color(1.0, 1.0, 1.0, 0.92 * alpha))
			# Subtle bubbling foam pops + expanding ambient ripple
			var rip := fmod(time_sec * 0.85 + sd, 1.0)
			_draw_ellipse_outline(p, r * (0.28 + rip * 0.62), r * 0.64 * (0.28 + rip * 0.62), Color("#f0f9ff", 0.42 * (1.0 - rip) * alpha), 1.6)
			var bx := p.x + cos(sd * 2.0 + floor(time_sec * 3.0)) * r * 0.42
			var by := p.y + sin(sd * 3.0 + floor(time_sec * 3.0)) * r * 0.24
			draw_rect(Rect2(bx, by, 3.0, 3.0), Color("#ffffff", 0.72 * alpha))
		else:
			var s_tex := VFXTextures.get_tex("scorch_mark")
			var glow := 0.85 + 0.15 * sin(time_sec * 6.0 + sd)
			draw_texture_rect(s_tex, Rect2(p.x - w * 0.5, p.y - h * 0.5, w, h), false, Color(glow, glow, 1.0, 0.90 * alpha))

	# Reactive water step / Hydro Glide ripples
	for rp_item in _puddle_ripples:
		var prog := 1.0 - clampf(rp_item["life"] / rp_item["max_life"], 0.0, 1.0)
		var ra := (1.0 - prog) * 0.82
		_draw_ellipse_outline(rp_item["pos"], 10.0 + prog * 28.0, 6.0 + prog * 17.0, Color("#f0f9ff", ra), 2.0)

	# 5. Grounded Footprints
	for fp in footprints:
		var a := clampf(fp["life"] / fp["max_life"], 0.0, 1.0)
		var c: Color = fp["color"]
		c.a *= a
		_draw_ellipse(fp["pos"], fp["r"], fp["r"] * 0.65, c, 12)

	# 6. Live flickering glow & embers on the 4 corner pillar braziers
	for b in braziers:
		var p: Vector2 = b["pos"]
		var flare := 1.0 + (0.65 if b["flare_timer"] > 0.0 else 0.0)
		var flick := sin(time_sec * 13.0 + p.x * 0.1) * 3.0
		var col: Color = b["color"]
		draw_circle(p, (28.0 + flick) * flare, Color(col.r, col.g, col.b, 0.18))
		draw_circle(p + Vector2(0, -4), (13.0 + flick * 0.4) * flare, Color(col.r, col.g, col.b, 0.32))

	for em in _embers:
		var a := clampf(em["life"] / em["max_life"], 0.0, 1.0)
		var c: Color = em["color"]
		draw_circle(em["pos"], 2.0, Color(c.r, c.g, c.b, a * 0.85))

	# 7. Subtle sunlit diagonal rays & drifting golden dust motes
	for i in range(3):
		var x0 := 190.0 + i * 340.0 + sin(time_sec * 0.35 + i) * 12.0
		var poly := PackedVector2Array([
			Vector2(x0, 0.0),
			Vector2(x0 + 105.0, 0.0),
			Vector2(x0 - 160.0, 768.0),
			Vector2(x0 - 265.0, 768.0),
		])
		draw_colored_polygon(poly, Color("#fef9c3", 0.038))

	for m in _motes:
		var glow := 0.35 + 0.45 * sin(time_sec * 2.2 + m["phase"])
		draw_circle(m["pos"], m["size"], Color("#fef9c3", glow * 0.45))

	# 8. Pixel-Art Sideline Trainers on West & East Sanctum Balconies
	if show_sideline_trainers:
		_draw_sideline_trainer(player_trainer_tex, Vector2(62.0, 446.0), false, player_trainer_hop)
		_draw_sideline_trainer(boss_trainer_tex, Vector2(1218.0, 446.0), true, boss_trainer_hop)

func _draw_sideline_trainer(tex: Texture2D, foot_pos: Vector2, flip_h: bool, hop_timer: float) -> void:
	if tex == null:
		return
	var idle_bob := sin(time_sec * 3.2 + (2.4 if flip_h else 0.0)) * 1.8
	var hop_lift := sin((hop_timer / 0.36) * PI) * 14.0 if hop_timer > 0.0 else 0.0
	_draw_ellipse(foot_pos + Vector2(2.0, 3.0), 24.0, 8.5, Color(0.04, 0.06, 0.05, 0.52), 18)
	var draw_size := Vector2(88.0, 88.0)
	var top_left := Vector2(foot_pos.x - draw_size.x * 0.5, foot_pos.y - draw_size.y + 6.0 - hop_lift + idle_bob)
	var rect := Rect2(top_left, draw_size)
	if flip_h:
		rect = Rect2(top_left.x + draw_size.x, top_left.y, -draw_size.x, draw_size.y)
	draw_texture_rect(tex, rect, false, Color(1.02, 1.00, 0.96, 1.0))

func _draw_ellipse(center: Vector2, rx: float, ry: float, color: Color, segments: int = 24) -> void:
	var pts := PackedVector2Array()
	pts.resize(segments)
	for i in range(segments):
		var a := (float(i) / float(segments)) * TAU
		pts[i] = center + Vector2(cos(a) * rx, sin(a) * ry)
	draw_colored_polygon(pts, color)

func _draw_ellipse_outline(center: Vector2, rx: float, ry: float, color: Color, width: float = 1.5, segments: int = 24) -> void:
	var pts := PackedVector2Array()
	pts.resize(segments + 1)
	for i in range(segments + 1):
		var a := (float(i) / float(segments)) * TAU
		pts[i] = center + Vector2(cos(a) * rx, sin(a) * ry)
	draw_polyline(pts, color, width)
