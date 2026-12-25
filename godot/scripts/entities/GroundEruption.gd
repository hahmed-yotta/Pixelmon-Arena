extends Node2D
class_name GroundEruption

## Sequential Ground-Burst Pillars & Orbital Meteors
## - "roots": Sceptile Frenzy Plant thorny emerald roots erupting from the courtyard floor
## - "volcanic": Charizard Blast Burn / Blue Flare magma geysers + scorch craters
## - "meteor": Deoxys Cosmic Supernova angled orbital meteors crashing from above

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var style: String = "roots" # "roots" | "volcanic" | "meteor"
var move_type: String = "GRASS"
var damage: float = 46.0
var poise_dmg: float = 42.0
var hit_kind: String = "signature"
var is_blue_fire: bool = false

var _pillars: Array[Dictionary] = []
var _elapsed: float = 0.0
var _total_duration: float = 1.2
var _hit_target_count: int = 0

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
	style = str(cfg.get("style", "roots"))
	move_type = str(cfg.get("type", "GRASS"))
	damage = float(cfg.get("damage", 46.0))
	poise_dmg = float(cfg.get("poise", 42.0))
	hit_kind = str(cfg.get("hit_kind", "signature"))
	is_blue_fire = bool(cfg.get("blue_fire", false))
	z_index = 24

	var count := int(cfg.get("count", 5))
	var spacing := float(cfg.get("spacing", 92.0))
	var stagger := float(cfg.get("stagger", 0.085))
	var radius := float(cfg.get("radius", 48.0))
	var dir := Vector2(cos(ang), sin(ang))

	_pillars.clear()
	for i in range(count):
		var pos := origin + dir * (78.0 + float(i) * spacing)
		if (style == "meteor" or style == "dragon") and is_instance_valid(target_fighter):
			var spread_off := Vector2(randf_range(-65.0, 65.0), randf_range(-42.0, 42.0))
			pos = target_fighter.global_position + spread_off if i > 0 else target_fighter.global_position
		pos.x = clampf(pos.x, GrassySanctuary.PLAY_MIN.x + 20.0, GrassySanctuary.PLAY_MAX.x - 20.0)
		pos.y = clampf(pos.y, GrassySanctuary.PLAY_MIN.y + 20.0, GrassySanctuary.PLAY_MAX.y - 20.0)
		_pillars.append({
			"pos": pos,
			"delay": float(i) * stagger,
			"life": 0.52,
			"radius": radius,
			"erupted": false,
		})
	_total_duration = float(count) * stagger + 0.65

func _process(delta: float) -> void:
	_elapsed += delta
	if _elapsed >= _total_duration:
		queue_free()
		return

	for p in _pillars:
		if not bool(p["erupted"]) and _elapsed >= float(p["delay"]):
			p["erupted"] = true
			_on_pillar_erupt(p)
	queue_redraw()

func _on_pillar_erupt(p: Dictionary) -> void:
	var pos: Vector2 = p["pos"]
	var r: float = float(p["radius"])
	SynthAudio.play_cast(true)
	if arena != null:
		arena.resolve_terrain_spell(pos, move_type, owner_fighter, target_fighter)
		if style == "volcanic":
			arena.spawn_ground_decal(pos, "scorch", r * 0.95, 9.0)

	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0 and _hit_target_count < 2:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_center := target_fighter.global_position + Vector2(thb["offset"])
		if t_center.distance_to(pos) <= r + float(thb["r"]):
			_hit_target_count += 1
			var hit_dmg := damage * (0.72 if _hit_target_count == 1 else 0.42)
			var kb_dir := (t_center - pos).normalized()
			if kb_dir.length_squared() < 0.01:
				kb_dir = Vector2.UP
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, hit_dmg, move_type, hit_kind, poise_dmg * 0.6, kb_dir, 140.0)
			hit_resolved.emit(t_center, res, move_type)

func _draw() -> void:
	for p in _pillars:
		var pos: Vector2 = p["pos"]
		var dly: float = float(p["delay"])
		var r: float = float(p["radius"])
		var l_max: float = float(p["life"])
		if not bool(p["erupted"]):
			# Ground crack / telegraph ring before eruption
			var pre_col := Color("#4ade80", 0.55) if style == "roots" else (Color("#f59e0b", 0.55) if style == "rock" else (Color("#818cf8", 0.55) if style == "dragon" else (Color("#38bdf8", 0.55) if is_blue_fire else Color("#fb7185", 0.55))))
			draw_arc(pos, r * 0.65, 0.0, TAU, 18, pre_col, 2.0)
			continue

		var age := _elapsed - dly
		if age > l_max:
			continue
		var prog := clampf(age / l_max, 0.0, 1.0)
		var alpha := clampf(1.0 - maxf(0.0, (prog - 0.55) / 0.45), 0.0, 1.0)
		var rise := sin(minf(prog * 2.4, 1.0) * (PI * 0.5))

		if style == "roots":
			# Thorny emerald Frenzy Plant root spikes bursting out of the ground
			var h := 115.0 * rise
			draw_circle(pos, r * 0.72, Color("#14532d", alpha * 0.48))
			draw_arc(pos, r * (0.6 + prog * 0.4), 0.0, TAU, 18, Color("#4ade80", alpha * 0.75), 2.5)
			var poly_main := PackedVector2Array([
				pos + Vector2(-14.0, 4.0),
				pos + Vector2(-7.0, -h * 0.55),
				pos + Vector2(0.0, -h),
				pos + Vector2(8.0, -h * 0.52),
				pos + Vector2(14.0, 4.0),
			])
			draw_colored_polygon(poly_main, Color("#16a34a", alpha * 0.95))
			var poly_hi := PackedVector2Array([
				pos + Vector2(-5.0, 2.0),
				pos + Vector2(0.0, -h * 0.92),
				pos + Vector2(5.0, 2.0),
			])
			draw_colored_polygon(poly_hi, Color("#86efac", alpha * 0.85))
			# Side thorns
			for side: float in [-1.0, 1.0]:
				var thorn := PackedVector2Array([
					pos + Vector2(side * 8.0, -h * 0.25),
					pos + Vector2(side * 28.0, -h * 0.52),
					pos + Vector2(side * 10.0, -h * 0.48),
				])
				draw_colored_polygon(thorn, Color("#22c55e", alpha * 0.92))
		elif style == "ice":
			# Jagged crystalline glacial ice spires bursting out of the floor (Weavile Icicle Crash / Glacial Execution)
			var h := 124.0 * rise
			draw_circle(pos, r * 0.78, Color("#0891b2", alpha * 0.42))
			draw_arc(pos, r * (0.58 + prog * 0.45), 0.0, TAU, 18, Color("#67e8f9", alpha * 0.85), 2.5)
			var spire := PackedVector2Array([
				pos + Vector2(-18.0, 4.0),
				pos + Vector2(-9.0, -h * 0.62),
				pos + Vector2(0.0, -h),
				pos + Vector2(10.0, -h * 0.58),
				pos + Vector2(18.0, 4.0),
			])
			draw_colored_polygon(spire, Color("#06b6d4", alpha * 0.94))
			var facet := PackedVector2Array([
				pos + Vector2(-6.0, 2.0),
				pos + Vector2(0.0, -h * 0.94),
				pos + Vector2(7.0, 2.0),
			])
			draw_colored_polygon(facet, Color("#cffafe", alpha * 0.90))
			for side: float in [-1.0, 1.0]:
				var shard := PackedVector2Array([
					pos + Vector2(side * 10.0, 2.0),
					pos + Vector2(side * 24.0, -h * 0.46),
					pos + Vector2(side * 16.0, 2.0),
				])
				draw_colored_polygon(shard, Color("#22d3ee", alpha * 0.88))
		elif style == "rock":
			# Jagged Stone Edge / Earthquake rock spires bursting from the ground
			var h := 126.0 * rise
			draw_circle(pos, r * 0.80, Color("#78350f", alpha * 0.48))
			draw_arc(pos, r * (0.58 + prog * 0.42), 0.0, TAU, 18, Color("#f59e0b", alpha * 0.85), 2.5)
			var spire := PackedVector2Array([
				pos + Vector2(-20.0, 4.0),
				pos + Vector2(-12.0, -h * 0.58),
				pos + Vector2(-2.0, -h),
				pos + Vector2(11.0, -h * 0.62),
				pos + Vector2(20.0, 4.0),
			])
			draw_colored_polygon(spire, Color("#b45309", alpha * 0.95))
			var facet := PackedVector2Array([
				pos + Vector2(-8.0, 2.0),
				pos + Vector2(-2.0, -h * 0.92),
				pos + Vector2(6.0, 2.0),
			])
			draw_colored_polygon(facet, Color("#fcd34d", alpha * 0.88))
			for side: float in [-1.0, 1.0]:
				var rock_side := PackedVector2Array([
					pos + Vector2(side * 12.0, 4.0),
					pos + Vector2(side * 28.0, -h * 0.44),
					pos + Vector2(side * 20.0, 4.0),
				])
				draw_colored_polygon(rock_side, Color("#d97706", alpha * 0.90))
		elif style == "dragon":
			# Crimson-indigo Draco Meteor crashing from the sky
			var sky_from := pos + Vector2(-130.0, -340.0)
			var cur := sky_from.lerp(pos, minf(prog * 3.0, 1.0))
			draw_line(sky_from, cur, Color("#6366f1", alpha * 0.62), 16.0)
			draw_line(sky_from, cur, Color("#f43f5e", alpha * 0.88), 8.0)
			draw_circle(cur, 14.0, Color("#fef08a", alpha * 0.95))
			draw_circle(pos, r * (0.48 + prog * 0.65), Color("#6366f1", alpha * 0.36))
			draw_arc(pos, r * (0.52 + prog * 0.62), 0.0, TAU, 20, Color("#818cf8", alpha * 0.92), 3.4)
		elif style == "volcanic":
			# Molten Fire / Blue Flare geyser pillar
			var h := 132.0 * rise
			var col_out := Color("#2563eb", alpha * 0.45) if is_blue_fire else Color("#dc2626", alpha * 0.45)
			var col_mid := Color("#38bdf8", alpha * 0.88) if is_blue_fire else Color("#f97316", alpha * 0.88)
			var col_core := Color("#e0f2fe", alpha * 0.95) if is_blue_fire else Color("#fef08a", alpha * 0.95)
			draw_circle(pos, r * 0.82, col_out)
			draw_rect(Rect2(pos.x - 22.0, pos.y - h, 44.0, h), col_out)
			draw_rect(Rect2(pos.x - 13.0, pos.y - h * 0.92, 26.0, h * 0.92), col_mid)
			draw_rect(Rect2(pos.x - 5.0, pos.y - h * 0.82, 10.0, h * 0.82), col_core)
			draw_arc(pos, r * (0.55 + prog * 0.55), 0.0, TAU, 20, col_mid, 3.0)
		else:
			# Angled orbital Cosmic Meteor strike from sky
			var sky_from := pos + Vector2(-140.0, -340.0)
			var cur := sky_from.lerp(pos, minf(prog * 3.0, 1.0))
			draw_line(sky_from, cur, Color("#f43f5e", alpha * 0.55), 14.0)
			draw_line(sky_from, cur, Color("#fda4af", alpha * 0.88), 6.0)
			draw_circle(pos, r * (0.45 + prog * 0.65), Color("#f43f5e", alpha * 0.35))
			draw_arc(pos, r * (0.5 + prog * 0.6), 0.0, TAU, 20, Color("#fb7185", alpha * 0.90), 3.2)
