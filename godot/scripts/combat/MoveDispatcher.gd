extends RefCounted
class_name MoveDispatcher

## Data-Driven Combat Move Dispatcher (Phase 12)
## Executes any fighter move purely from its fighters.json archetype dictionary —
## zero hardcoded fighter_id switches!

static func execute_move(
	parent: Node,
	arena: GrassySanctuary,
	caster: Fighter,
	target: Fighter,
	move_key: String,
	origin: Vector2,
	angle: float,
	callbacks: Dictionary
) -> void:
	var fd := GameData.get_fighter(caster.fighter_id)
	var is_cinematic := (move_key == "signature_ult")
	var is_finisher := (move_key == "basic3")

	# 1. Resolve the move configuration dictionary purely from JSON
	var mv: Dictionary = {}
	var hit_kind := "basic"
	if move_key == "basic" or move_key.begins_with("basic"):
		mv = fd.get("move1", {}).duplicate(true)
		hit_kind = "basic"
		if is_finisher:
			var fin: Dictionary = fd.get("finisher", {})
			var dmg_mult := float(fin.get("dmg_mult", 1.35))
			var rad_mult := float(fin.get("radius_mult", 1.35))
			mv["damage"] = float(mv.get("damage", 13.0)) * dmg_mult
			mv["radius"] = float(mv.get("radius", 10.0)) * rad_mult
			mv["poise"] = float(fin.get("poise", 7.0))
			for k in fin.keys():
				if k != "dmg_mult" and k != "radius_mult":
					mv[k] = fin[k]
	elif move_key == "standard":
		mv = fd.get("move2", {}).duplicate(true)
		hit_kind = "standard"
	elif move_key == "signature" or is_cinematic:
		mv = fd.get("ult", {}).duplicate(true)
		hit_kind = "signature"
		if is_cinematic:
			var cin: Dictionary = fd.get("cinematic_ult", {})
			for k in cin.keys():
				mv[k] = cin[k]
	else:
		# Check boss_extra_moves (e.g., surf_wave)
		var extras: Array = fd.get("boss_extra_moves", [])
		for ex in extras:
			if ex is Dictionary and str(ex.get("key", "")) == move_key:
				mv = ex.duplicate(true)
				hit_kind = "standard"
				break

	if mv.is_empty():
		return

	var archetype := str(mv.get("archetype", "projectile"))
	var move_type := str(mv.get("type", fd.get("type", "NORMAL")))
	var on_hit: Callable = callbacks.get("on_hit", Callable())
	var on_clash: Callable = callbacks.get("on_clash", Callable())
	var on_heal: Callable = callbacks.get("on_heal", Callable())

	# Optional shared secondary effects (pull force, ground decal trail)
	var pull_force := float(mv.get("pull_force", 0.0))
	if pull_force > 0.0 and is_instance_valid(target) and target.hp > 0.0:
		var pull := (origin + Vector2(cos(angle), sin(angle)) * 220.0 - target.global_position).normalized()
		target.knockback_vel += pull * pull_force

	var decal_trail := str(mv.get("decal_trail", ""))
	if not decal_trail.is_empty() and arena != null:
		var d_count := int(mv.get("decal_count", 4))
		var dir_d := Vector2(cos(angle), sin(angle))
		for k in range(d_count):
			arena.spawn_ground_decal(origin + dir_d * (120.0 + float(k) * 140.0), decal_trail, 56.0, 12.0)

	# 2. Dispatch cleanly by archetype
	match archetype:
		"projectile":
			_spawn_projectile(parent, arena, caster, target, origin, angle, {
				"type": move_type,
				"vfx": str(mv.get("vfx", "wol_aqua_arc")),
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 14.0)),
				"poise": float(mv.get("poise", 4.0)),
				"speed": float(mv.get("speed", 540.0)),
				"radius": float(mv.get("radius", 11.0)),
				"range": float(mv.get("range", 460.0)),
				"homing": bool(mv.get("homing", false)),
				"pierce": bool(mv.get("pierce", false)),
				"leaves_water": bool(mv.get("leaves_water", false)),
				"leaves_scorch": bool(mv.get("leaves_scorch", false)),
			}, on_hit)

		"spread":
			var count := maxi(1, int(mv.get("count", 3)))
			var spread_rad := float(mv.get("spread_rad", 0.16))
			var center_idx := count / 2
			var half := float(count - 1) * 0.5
			for i in range(count):
				var off := (float(i) - half) * spread_rad
				_spawn_projectile(parent, arena, caster, target, origin, angle + off, {
					"type": move_type,
					"vfx": str(mv.get("vfx", "flamethrower")),
					"hit_kind": hit_kind,
					"damage": float(mv.get("damage", 11.0)),
					"poise": float(mv.get("poise", 6.0)),
					"speed": float(mv.get("speed", 520.0)),
					"radius": float(mv.get("radius", 12.0)),
					"range": float(mv.get("range", 400.0)),
					"homing": bool(mv.get("homing", false)),
					"pierce": bool(mv.get("pierce", false)),
					"leaves_scorch": bool(mv.get("leaves_scorch", false)) or (bool(mv.get("center_scorch", false)) and i == center_idx),
					"leaves_water": bool(mv.get("leaves_water", false)),
				}, on_hit)

		"beam", "twin_beam":
			_spawn_beam(parent, arena, caster, target, origin, angle, {
				"type": move_type,
				"vfx": str(mv.get("vfx", "hydro_pump")),
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 32.0)),
				"poise": float(mv.get("poise", 24.0)),
				"max_len": float(mv.get("max_len", 580.0)),
				"expand_speed": float(mv.get("expand_speed", 860.0)),
				"width_start": float(mv.get("width_start", 24.0)),
				"width_end": float(mv.get("width_end", 60.0)),
				"is_twin": (archetype == "twin_beam"),
				"life": float(mv.get("life", 0.62)),
			}, on_hit, on_clash)

		"water_cone":
			var cone := WaterCone.new()
			cone.setup(caster, target, arena, origin, angle, float(mv.get("damage", 24.0)))
			if on_hit.is_valid():
				cone.hit_resolved.connect(on_hit)
			cone.add_to_group("battle_fx")
			parent.add_child(cone)
			SynthAudio.play_beam()

		"lightning_arc":
			var lb := LightningBolt.new()
			lb.setup_arc(caster, target, arena, origin, angle, {
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 26.0)),
				"poise": float(mv.get("poise", 22.0)),
				"max_len": float(mv.get("max_len", 560.0)),
				"life": float(mv.get("life", 0.42)),
			})
			if on_hit.is_valid():
				lb.hit_resolved.connect(on_hit)
			lb.add_to_group("battle_fx")
			parent.add_child(lb)

		"sky_thunder":
			var strike_base := target.global_position if is_instance_valid(target) else (origin + Vector2(cos(angle), sin(angle)) * 280.0)
			var bolt_count := maxi(1, int(mv.get("count", 2)))
			for b_i in range(bolt_count):
				var off := Vector2.ZERO if b_i == 0 else Vector2(randf_range(-85.0, 85.0), randf_range(-45.0, 45.0))
				var gpos := Vector2(
					clampf(strike_base.x + off.x, GrassySanctuary.PLAY_MIN.x + 28.0, GrassySanctuary.PLAY_MAX.x - 28.0),
					clampf(strike_base.y + off.y, GrassySanctuary.PLAY_MIN.y + 28.0, GrassySanctuary.PLAY_MAX.y - 28.0)
				)
				var sb := LightningBolt.new()
				sb.setup_sky_strike(caster, target, arena, gpos, 0.14 + float(b_i) * 0.16, {
					"hit_kind": hit_kind,
					"damage": float(mv.get("damage", 26.0)),
					"poise": float(mv.get("poise", 28.0)),
					"radius": float(mv.get("radius", 78.0)),
					"life": float(mv.get("life", 0.46)),
				})
				if on_hit.is_valid():
					sb.hit_resolved.connect(on_hit)
				sb.add_to_group("battle_fx")
				parent.add_child(sb)

		"drain_tether":
			var dt := DrainTether.new()
			dt.setup(caster, target, arena, origin, angle, {
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 24.0)),
				"poise": float(mv.get("poise", 20.0)),
				"speed": float(mv.get("speed", 600.0)),
				"radius": float(mv.get("radius", 15.0)),
				"range": float(mv.get("range", 540.0)),
				"lifesteal_ratio": float(mv.get("lifesteal_ratio", 0.50)),
			})
			if on_hit.is_valid():
				dt.hit_resolved.connect(on_hit)
			if on_heal.is_valid():
				dt.drain_healed.connect(on_heal)
			dt.add_to_group("battle_fx")
			parent.add_child(dt)

		"ground_eruption":
			var ge := GroundEruption.new()
			var use_blue := bool(mv.get("blue_fire", false)) or (bool(mv.get("blue_fire_on_mega", false)) and caster.is_mega)
			ge.setup(caster, target, arena, origin, angle, {
				"style": str(mv.get("style", "roots")),
				"type": move_type,
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 48.0)),
				"poise": float(mv.get("poise", 38.0)),
				"count": int(mv.get("count", 5)),
				"spacing": float(mv.get("spacing", 92.0)),
				"stagger": float(mv.get("stagger", 0.08)),
				"radius": float(mv.get("radius", 54.0)),
				"blue_fire": use_blue,
			})
			if on_hit.is_valid():
				ge.hit_resolved.connect(on_hit)
			ge.add_to_group("battle_fx")
			parent.add_child(ge)

		"aura_tornado":
			var at := AuraTornado.new()
			at.setup(caster, target, arena, {
				"type": move_type,
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 52.0)),
				"poise": float(mv.get("poise", 48.0)),
				"radius": float(mv.get("radius", 175.0)),
				"pull_force": float(mv.get("pull_force", 160.0)),
				"duration": float(mv.get("duration", 1.35)),
				"ticks": int(mv.get("ticks", 5)),
				"color": str(mv.get("color", "#38bdf8")),
			})
			if on_hit.is_valid():
				at.hit_resolved.connect(on_hit)
			at.add_to_group("battle_fx")
			parent.add_child(at)

		"melee_strike":
			var ms := MeleeSlash.new()
			ms.setup(caster, target, arena, angle, {
				"type": move_type,
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 16.0)),
				"poise": float(mv.get("poise", 7.0)),
				"lunge_dist": float(mv.get("lunge_dist", 255.0)),
				"lunge_speed": float(mv.get("lunge_speed", 860.0)),
				"slash_radius": float(mv.get("slash_radius", 80.0)),
				"hits": int(mv.get("hits", 1)),
				"leaves_scorch": bool(mv.get("leaves_scorch", false)),
				"color": str(mv.get("color", "#38bdf8")),
			})
			if on_hit.is_valid():
				ms.hit_resolved.connect(on_hit)
			ms.add_to_group("battle_fx")
			parent.add_child(ms)

		"earthquake":
			var eq := EarthquakeAoE.new()
			eq.setup(caster, target, arena, caster.global_position, {
				"type": move_type,
				"hit_kind": hit_kind,
				"damage": float(mv.get("damage", 30.0)),
				"poise": float(mv.get("poise", 30.0)),
				"radius": float(mv.get("radius", 235.0)),
			})
			if on_hit.is_valid():
				eq.hit_resolved.connect(on_hit)
			eq.add_to_group("battle_fx")
			parent.add_child(eq)

		"psychic_boulders":
			if is_instance_valid(caster.active_psychic_boulders) and caster.active_psychic_boulders.get_orbiting_count() > 0:
				caster.active_psychic_boulders.hurl_next_boulder(target)
			else:
				var pb := PsychicBoulders.new()
				pb.setup(caster, target, arena, {
					"damage": float(mv.get("damage", 16.0)),
					"poise": float(mv.get("poise", 10.0)),
					"boulder_count": int(mv.get("boulder_count", 4)),
					"orbit_radius": float(mv.get("orbit_radius", 70.0)),
					"orbit_duration": float(mv.get("orbit_duration", 5.5)),
					"hurl_speed": float(mv.get("hurl_speed", 680.0)),
				})
				if on_hit.is_valid():
					pb.hit_resolved.connect(on_hit)
				pb.all_boulders_spent.connect(caster.on_psychic_boulders_spent)
				pb.add_to_group("battle_fx")
				caster.active_psychic_boulders = pb
				parent.add_child(pb)

		"psychic_parry":
			var reflect_r := float(mv.get("reflect_radius", 165.0))
			var shock_r := float(mv.get("shockwave_radius", 175.0))
			var reflected_any := false
			for node in parent.get_tree().get_nodes_in_group("battle_fx"):
				var pr := node as Projectile
				if pr != null and pr.owner_fighter != caster and pr.global_position.distance_to(caster.global_position) <= reflect_r:
					pr.reflect_by(caster, target)
					reflected_any = true
			if is_instance_valid(target) and caster.global_position.distance_to(target.global_position) <= shock_r:
				var dir := (target.global_position - caster.global_position).normalized()
				var res := CombatResolver.apply_hit(caster, target, float(mv.get("damage", 22.0)), move_type, hit_kind, float(mv.get("poise", 24.0)), dir, 240.0)
				if on_hit.is_valid():
					on_hit.call(target.global_position, res, move_type)
			elif not reflected_any:
				_spawn_projectile(parent, arena, caster, target, origin, angle, {
					"type": move_type,
					"vfx": str(mv.get("fallback_vfx", "wol_mind_lance")),
					"hit_kind": hit_kind,
					"damage": float(mv.get("damage", 22.0)),
					"poise": float(mv.get("poise", 22.0)),
					"speed": float(mv.get("fallback_speed", 620.0)),
					"radius": float(mv.get("fallback_radius", 16.0)),
					"range": float(mv.get("fallback_range", 480.0)),
					"pierce": bool(mv.get("fallback_pierce", true)),
				}, on_hit)

static func _spawn_projectile(parent: Node, arena: GrassySanctuary, caster: Fighter, target: Fighter, origin: Vector2, angle: float, cfg: Dictionary, on_hit: Callable) -> void:
	var pr := Projectile.new()
	pr.setup(caster, target, arena, origin, angle, cfg)
	if on_hit.is_valid():
		pr.hit_resolved.connect(on_hit)
	pr.add_to_group("battle_fx")
	parent.add_child(pr)

static func _spawn_beam(parent: Node, arena: GrassySanctuary, caster: Fighter, target: Fighter, origin: Vector2, angle: float, cfg: Dictionary, on_hit: Callable, on_clash: Callable) -> void:
	var bm := Beam.new()
	bm.setup(caster, target, arena, origin, angle, cfg)
	if on_hit.is_valid():
		bm.hit_resolved.connect(on_hit)
	if on_clash.is_valid():
		bm.clash_triggered.connect(on_clash)
	bm.add_to_group("battle_fx")
	parent.add_child(bm)
