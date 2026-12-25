extends Node2D
class_name GrassySanctuary

signal terrain_reaction_triggered(pos: Vector2, label: String, col: Color)

## Grand Sanctum Courtyard — Proper 2.5D Pixel-Art Fighting Stage (1600x960)
## Uses crisp pixel-art stage backdrop with 1:1 aligned interactive landmarks:
## - 2 sunken turquoise reflecting basins (NW & SE) with live water shimmer + Hydro Glide
## - 2 glowing arcane floor runestones (Left & Right) with pulsing energy rings
## - 4 corner flaming pillar braziers with flickering fire glow & rising embers
## - Organic ground decals (water pools & ember scorch marks), footprints, and sunlit dust motes.

const STAGE_TEX_PATH := "res://assets/arena/grand_sanctum_stage.jpg"
const PLAY_MIN := Vector2(148.0, 268.0)
const PLAY_MAX := Vector2(1452.0, 865.0)
const MAX_DECALS := 14

var stage_tex: Texture2D = null
var reflecting_pools: Array[Dictionary] = []
var runestones: Array[Dictionary] = []
var braziers: Array[Dictionary] = []
var ground_decals: Array[Dictionary] = []
var footprints: Array[Dictionary] = []
var _puddle_ripples: Array[Dictionary] = []
var _steam_clouds: Array[Dictionary] = []
var _bloom_pods: Array[Dictionary] = []
var _wildfire_rings: Array[Dictionary] = []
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
	# 1:1 aligned to Grand Sanctum Courtyard (1600x960)
	reflecting_pools = [
		{ "pos": Vector2(378.0, 380.0), "rx": 98.0, "ry": 50.0, "electrified": 0.0 },
		{ "pos": Vector2(1215.0, 742.0), "rx": 98.0, "ry": 50.0, "electrified": 0.0 },
	]

	runestones = [
		{ "pos": Vector2(340.0, 558.0), "r": 52.0, "charge_type": "", "color": Color("#38bdf8"), "timer": 0.0 },
		{ "pos": Vector2(1258.0, 558.0), "r": 52.0, "charge_type": "", "color": Color("#38bdf8"), "timer": 0.0 },
	]

	braziers = [
		{ "pos": Vector2(208.0, 218.0), "color": Color("#f97316"), "flare_timer": 0.0 },
		{ "pos": Vector2(1390.0, 218.0), "color": Color("#f97316"), "flare_timer": 0.0 },
		{ "pos": Vector2(208.0, 732.0), "color": Color("#f97316"), "flare_timer": 0.0 },
		{ "pos": Vector2(1390.0, 732.0), "color": Color("#f97316"), "flare_timer": 0.0 },
	]

	_motes.clear()
	for i in range(22):
		_motes.append({
			"pos": Vector2(randf_range(160.0, 1440.0), randf_range(200.0, 850.0)),
			"vel": Vector2(randf_range(6.0, 16.0), randf_range(-8.0, 4.0)),
			"phase": randf() * TAU,
			"size": randf_range(1.6, 2.8),
		})

	ground_decals.clear()
	footprints.clear()
	_puddle_ripples.clear()
	_steam_clouds.clear()
	_bloom_pods.clear()
	_wildfire_rings.clear()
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
		if ground_decals[i].has("electrified") and float(ground_decals[i]["electrified"]) > 0.0:
			ground_decals[i]["electrified"] = maxf(0.0, float(ground_decals[i]["electrified"]) - delta)
			_tick_electrified_zone(ground_decals[i], delta)
		if ground_decals[i]["life"] <= 0.0:
			ground_decals.remove_at(i)

	for rp in reflecting_pools:
		if float(rp.get("electrified", 0.0)) > 0.0:
			rp["electrified"] = maxf(0.0, float(rp["electrified"]) - delta)
			_tick_electrified_zone(rp, delta)

	for rs in runestones:
		if float(rs.get("timer", 0.0)) > 0.0:
			rs["timer"] = maxf(0.0, float(rs["timer"]) - delta)
			if float(rs["timer"]) <= 0.0:
				rs["charge_type"] = ""
				rs["color"] = Color("#38bdf8")

	for i in range(_steam_clouds.size() - 1, -1, -1):
		_steam_clouds[i]["life"] -= delta
		if float(_steam_clouds[i]["life"]) <= 0.0:
			_steam_clouds.remove_at(i)

	for i in range(_bloom_pods.size() - 1, -1, -1):
		var pod: Dictionary = _bloom_pods[i]
		pod["timer"] = float(pod["timer"]) - delta
		if float(pod["timer"]) <= 0.0:
			var p_pos: Vector2 = pod["pos"]
			var rival: Fighter = pod.get("rival", null) as Fighter
			if is_instance_valid(rival) and rival.hp > 0.0 and rival.global_position.distance_to(p_pos) <= 105.0:
				var dir := (rival.global_position - p_pos).normalized()
				rival.take_damage(22.0, dir * 115.0, false)
			_steam_clouds.append({ "pos": p_pos, "r": 74.0, "life": 0.45, "max_life": 0.45, "color": Color("#4ade80") })
			terrain_reaction_triggered.emit(p_pos, "BLOOM BURST!", Color("#4ade80"))
			SynthAudio.play_hit(true)
			_bloom_pods.remove_at(i)

	for i in range(_wildfire_rings.size() - 1, -1, -1):
		var wf: Dictionary = _wildfire_rings[i]
		wf["life"] = float(wf["life"]) - delta
		wf["tick"] = float(wf["tick"]) - delta
		if float(wf["tick"]) <= 0.0:
			wf["tick"] = 0.60
			var rival: Fighter = wf.get("rival", null) as Fighter
			if is_instance_valid(rival) and rival.hp > 0.0 and rival.global_position.distance_to(Vector2(wf["pos"])) <= 92.0:
				rival.take_damage(5.0, Vector2.ZERO, false)
		if float(wf["life"]) <= 0.0:
			_wildfire_rings.remove_at(i)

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
		if m["pos"].x > 1460.0:
			m["pos"].x = 140.0
		if m["pos"].y < 180.0:
			m["pos"].y = 850.0
		elif m["pos"].y > 860.0:
			m["pos"].y = 200.0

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
		"electrified": 0.0,
		"elec_tick": 0.0,
		"elec_target": null,
	})

func _tick_electrified_zone(zone: Dictionary, delta: float) -> void:
	zone["elec_tick"] = float(zone.get("elec_tick", 0.0)) - delta
	if float(zone["elec_tick"]) > 0.0:
		return
	zone["elec_tick"] = 0.55
	var target: Fighter = zone.get("elec_target", null) as Fighter
	if not is_instance_valid(target) or target.hp <= 0.0:
		return
	var zpos: Vector2 = zone["pos"]
	var rad: float = float(zone.get("rx", zone.get("r", 54.0))) + 14.0
	if target.global_position.distance_to(zpos) <= rad:
		target.take_damage(6.0, Vector2.ZERO, false)
		SynthAudio.play_hit(false)

func spawn_bloom_pod(pos: Vector2, caster: Fighter, rival: Fighter) -> void:
	_bloom_pods.append({ "pos": pos, "caster": caster, "rival": rival, "timer": 1.0, "max_timer": 1.0 })

func spawn_wildfire_ring(pos: Vector2, caster: Fighter, rival: Fighter) -> void:
	_wildfire_rings.append({ "pos": pos, "caster": caster, "rival": rival, "life": 3.0, "max_life": 3.0, "tick": 0.35 })

func resolve_terrain_spell(pos: Vector2, move_type: String, caster: Fighter, rival: Fighter) -> Dictionary:
	var res := { "conduit": false, "reacted": false }
	# 1. Floor Runestone -> ARCANE CONDUIT (+20% projectile speed & size)
	for rs in runestones:
		if pos.distance_to(Vector2(rs["pos"])) <= float(rs["r"]) + 10.0:
			rs["charge_type"] = move_type
			rs["color"] = GameData.get_type_color(move_type)
			rs["timer"] = 4.0
			res["conduit"] = true
			terrain_reaction_triggered.emit(Vector2(rs["pos"]), "ARCANE CONDUIT!", rs["color"])
			break

	# 2. Fire + Water Puddle / Pool -> STEAM BURST!
	if move_type == "FIRE":
		for i in range(ground_decals.size() - 1, -1, -1):
			var d: Dictionary = ground_decals[i]
			if d["kind"] == "water_pool" and pos.distance_to(Vector2(d["pos"])) <= float(d["r"]) + 20.0:
				var dp: Vector2 = d["pos"]
				ground_decals.remove_at(i)
				_trigger_steam_burst(dp, rival)
				res["reacted"] = true
				return res
		for rp in reflecting_pools:
			if pos.distance_to(Vector2(rp["pos"])) <= float(rp["rx"]) + 10.0 and _steam_clouds.size() < 4:
				_trigger_steam_burst(Vector2(rp["pos"]), rival)
				res["reacted"] = true
				return res

	# 3. Water + Scorch Mark -> QUENCH MIST! (+15% speed boost)
	if move_type == "WATER":
		for i in range(ground_decals.size() - 1, -1, -1):
			var d: Dictionary = ground_decals[i]
			if d["kind"] == "scorch" and pos.distance_to(Vector2(d["pos"])) <= float(d["r"]) + 20.0:
				var dp: Vector2 = d["pos"]
				ground_decals.remove_at(i)
				_steam_clouds.append({ "pos": dp, "r": 70.0, "life": 1.2, "max_life": 1.2, "color": Color("#bae6fd") })
				if is_instance_valid(caster):
					caster.mist_boost_timer = 2.5
				terrain_reaction_triggered.emit(dp, "QUENCH MIST!", Color("#7dd3fc"))
				res["reacted"] = true
				return res

	# 4. Electric + Water Puddle / Pool -> ELECTRIFIED POOL!
	if move_type == "ELECTRIC":
		for d in ground_decals:
			if d["kind"] == "water_pool" and pos.distance_to(Vector2(d["pos"])) <= float(d["r"]) + 22.0 and float(d.get("electrified", 0.0)) <= 0.2:
				d["electrified"] = 3.5
				d["elec_target"] = rival
				terrain_reaction_triggered.emit(Vector2(d["pos"]), "ELECTRIFIED POOL!", Color("#fde047"))
				res["reacted"] = true
				return res
		for rp in reflecting_pools:
			if pos.distance_to(Vector2(rp["pos"])) <= float(rp["rx"]) + 12.0 and float(rp.get("electrified", 0.0)) <= 0.2:
				rp["electrified"] = 3.5
				rp["elec_target"] = rival
				terrain_reaction_triggered.emit(Vector2(rp["pos"]), "ELECTRIFIED POOL!", Color("#fde047"))
				res["reacted"] = true
				return res

	return res

func _trigger_steam_burst(pos: Vector2, rival: Fighter) -> void:
	_steam_clouds.append({ "pos": pos, "r": 84.0, "life": 1.35, "max_life": 1.35, "color": Color("#f1f5f9") })
	if is_instance_valid(rival) and rival.hp > 0.0 and rival.global_position.distance_to(pos) <= 98.0:
		var dir := (rival.global_position - pos).normalized()
		rival.take_damage(14.0, dir * 95.0, false)
	terrain_reaction_triggered.emit(pos, "STEAM BURST!", Color("#e2e8f0"))
	SynthAudio.play_cast(true)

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
		if float(rp.get("electrified", 0.0)) > 0.0:
			_draw_ellipse_outline(p, rx * 0.92, ry * 0.92, Color("#fde047", 0.85), 2.4)
			var z1 := p + Vector2(sin(time_sec * 24.0) * rx * 0.5, cos(time_sec * 19.0) * ry * 0.4)
			var z2 := p + Vector2(cos(time_sec * 28.0) * rx * 0.5, sin(time_sec * 22.0) * ry * 0.4)
			draw_line(z1, z2, Color("#fef08a", 0.95), 2.2)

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
			if float(d.get("electrified", 0.0)) > 0.0:
				_draw_ellipse_outline(p, r * 0.95, r * 0.65, Color("#fde047", 0.88), 2.2)
		elif d["kind"] == "cracked_earth":
			var ce_tex := VFXTextures.get_tex("cracked_earth")
			draw_texture_rect(ce_tex, Rect2(p.x - w * 0.5, p.y - h * 0.5, w, h), false, Color(1.0, 1.0, 1.0, 0.92 * alpha))
		else:
			var s_tex := VFXTextures.get_tex("scorch_mark")
			var glow := 0.85 + 0.15 * sin(time_sec * 6.0 + sd)
			draw_texture_rect(s_tex, Rect2(p.x - w * 0.5, p.y - h * 0.5, w, h), false, Color(glow, glow, 1.0, 0.90 * alpha))

	# Reactive water step / Hydro Glide ripples
	for rp_item in _puddle_ripples:
		var prog := 1.0 - clampf(rp_item["life"] / rp_item["max_life"], 0.0, 1.0)
		var ra := (1.0 - prog) * 0.82
		_draw_ellipse_outline(rp_item["pos"], 10.0 + prog * 28.0, 6.0 + prog * 17.0, Color("#f0f9ff", ra), 2.0)

	# Alchemical Terrain FX: Steam/Mist Clouds, Bloom Dew Seed Pods & Wildfire Rings
	for sc in _steam_clouds:
		var sa := clampf(float(sc["life"]) / float(sc["max_life"]), 0.0, 1.0)
		var sp: Vector2 = sc["pos"]
		var sr: float = float(sc["r"]) * (1.0 + (1.0 - sa) * 0.32)
		var scol: Color = sc["color"]
		draw_circle(sp, sr, Color(scol.r, scol.g, scol.b, 0.36 * sa))
		draw_circle(sp + Vector2(-sr * 0.35, -sr * 0.15), sr * 0.62, Color(scol.r, scol.g, scol.b, 0.42 * sa))
		draw_circle(sp + Vector2(sr * 0.32, sr * 0.12), sr * 0.56, Color(scol.r, scol.g, scol.b, 0.42 * sa))

	for pod in _bloom_pods:
		var pt := 1.0 - clampf(float(pod["timer"]) / float(pod["max_timer"]), 0.0, 1.0)
		var pp: Vector2 = pod["pos"]
		var pr := lerpf(12.0, 24.0, pt) + sin(time_sec * 22.0) * 2.5
		_draw_ellipse_outline(pp, 105.0 * pt, 68.0 * pt, Color("#4ade80", 0.55), 2.0)
		draw_circle(pp, pr, Color("#22c55e", 0.88))
		draw_circle(pp, pr * 0.52, Color("#dcfce7", 0.95))

	for wf in _wildfire_rings:
		var wa := clampf(float(wf["life"]) / float(wf["max_life"]), 0.0, 1.0)
		var wp: Vector2 = wf["pos"]
		_draw_ellipse_outline(wp, 92.0, 58.0, Color("#f97316", 0.85 * wa), 3.2)
		_draw_ellipse_outline(wp, 80.0, 50.0, Color("#fde047", 0.68 * wa), 1.8)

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
		var x0 := 240.0 + i * 425.0 + sin(time_sec * 0.35 + i) * 14.0
		var poly := PackedVector2Array([
			Vector2(x0, 0.0),
			Vector2(x0 + 130.0, 0.0),
			Vector2(x0 - 200.0, GameData.WORLD_H),
			Vector2(x0 - 330.0, GameData.WORLD_H),
		])
		draw_colored_polygon(poly, Color("#fef9c3", 0.038))

	for m in _motes:
		var glow := 0.35 + 0.45 * sin(time_sec * 2.2 + m["phase"])
		draw_circle(m["pos"], m["size"], Color("#fef9c3", glow * 0.45))

	# 8. Pixel-Art Sideline Trainers on West & East Sanctum Balconies
	if show_sideline_trainers:
		_draw_sideline_trainer(player_trainer_tex, Vector2(96.0, 558.0), false, player_trainer_hop)
		_draw_sideline_trainer(boss_trainer_tex, Vector2(1504.0, 558.0), true, boss_trainer_hop)

func _draw_sideline_trainer(tex: Texture2D, foot_pos: Vector2, flip_h: bool, hop_timer: float) -> void:
	if tex == null:
		return
	var idle_bob := sin(time_sec * 3.2 + (2.4 if flip_h else 0.0)) * 1.8
	var hop_lift := sin((hop_timer / 0.36) * PI) * 14.0 if hop_timer > 0.0 else 0.0
	_draw_ellipse(foot_pos + Vector2(2.0, 3.0), 26.0, 9.0, Color(0.04, 0.06, 0.05, 0.52), 18)
	var draw_size := Vector2(96.0, 96.0)
	var top_y := foot_pos.y - draw_size.y + 6.0 - hop_lift + idle_bob
	# Use draw_set_transform for horizontal flip (negative-width Rect2 culls in Godot 4 GL Compatibility)
	draw_set_transform(Vector2(foot_pos.x, top_y), 0.0, Vector2(-1.0 if flip_h else 1.0, 1.0))
	draw_texture_rect(tex, Rect2(-draw_size.x * 0.5, 0.0, draw_size.x, draw_size.y), false, Color(1.02, 1.00, 0.96, 1.0))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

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
