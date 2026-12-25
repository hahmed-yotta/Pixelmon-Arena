extends Node2D
class_name Projectile

## Textured Pixel-Art Projectile (Nearest-Neighbor)
## Uses VFXTextures sprites (Aqua Arc, Bubble Sphere, Flame Arc / Blue Flame,
## Psy Needle / Mind Lance, Cosmic Star / Orb) with tapered afterimage trail,
## shedding pixel sparks, soft homing, Reflect Barrier reflection, and ground decals.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var move_type: String = "WATER"
var vfx_style: String = "wol_aqua_arc"
var hit_kind: String = "basic"
var damage: float = 14.0
var poise_dmg: float = 4.0
var speed: float = 540.0
var radius: float = 12.0
var max_range: float = 460.0
var traveled: float = 0.0
var angle: float = 0.0
var soft_homing: bool = true
var strong_homing: bool = false
var leaves_water: bool = false
var leaves_scorch: bool = false
var pierce: bool = false
var reflected: bool = false
var time_sec: float = 0.0

var _hit_ids: Dictionary = {}
var _tex: Texture2D = null
var _trail: Array[Vector2] = []
var _trail_color: Color = Color("#38bdf8")
var _conduit_boosted: bool = false
var _terrain_reacted: bool = false

func setup(p_owner: Fighter, p_target: Fighter, p_arena: GrassySanctuary, origin: Vector2, p_angle: float, cfg: Dictionary) -> void:
	owner_fighter = p_owner
	target_fighter = p_target
	arena = p_arena
	global_position = origin
	angle = p_angle
	move_type = str(cfg.get("type", "WATER"))
	vfx_style = str(cfg.get("vfx", "wol_aqua_arc"))
	hit_kind = str(cfg.get("hit_kind", "basic"))
	damage = float(cfg.get("damage", 14.0))
	poise_dmg = float(cfg.get("poise", 4.0))
	speed = float(cfg.get("speed", 540.0))
	radius = float(cfg.get("radius", 12.0))
	max_range = float(cfg.get("range", 460.0))
	soft_homing = bool(cfg.get("soft_homing", true))
	strong_homing = bool(cfg.get("homing", false))
	leaves_water = bool(cfg.get("leaves_water", false))
	leaves_scorch = bool(cfg.get("leaves_scorch", false))
	pierce = bool(cfg.get("pierce", false))
	z_index = 4
	texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_resolve_texture()

func _resolve_texture() -> void:
	match vfx_style:
		"wol_aqua_arc":
			_tex = VFXTextures.get_tex("aqua_arc")
			_trail_color = Color("#38bdf8")
		"wol_bubble_sphere":
			_tex = VFXTextures.get_tex("bubble_sphere")
			_trail_color = Color("#7dd3fc")
		"wol_flame_arc", "flamethrower":
			var is_blue := is_instance_valid(owner_fighter) and owner_fighter.fighter_id == "charizard" and owner_fighter.is_mega
			_tex = VFXTextures.get_tex("flame_blue" if is_blue else "flame_arc")
			_trail_color = Color("#38bdf8") if is_blue else Color("#fb923c")
		"wol_psy_needle":
			_tex = VFXTextures.get_tex("psy_needle")
			_trail_color = Color("#e879f9")
		"wol_mind_lance":
			_tex = VFXTextures.get_tex("mind_lance")
			_trail_color = Color("#f0abfc")
		"wol_cosmic_orb":
			_tex = VFXTextures.get_tex("cosmic_orb")
			_trail_color = Color("#fb7185")
		"wol_thunder_arc":
			_tex = VFXTextures.get_tex("thunder_arc")
			_trail_color = Color("#fde047")
		"wol_leaf_blade":
			_tex = VFXTextures.get_tex("leaf_blade")
			_trail_color = Color("#4ade80")
		"wol_ice_shard":
			_tex = VFXTextures.get_tex("ice_shard")
			_trail_color = Color("#22d3ee")
		"wol_aura_sphere":
			_tex = VFXTextures.get_tex("aura_sphere")
			_trail_color = Color("#38bdf8")
		"wol_water_shuriken":
			var is_ash_g := is_instance_valid(owner_fighter) and owner_fighter.fighter_id == "greninja" and owner_fighter.is_mega
			_tex = VFXTextures.get_tex("water_shuriken_red" if is_ash_g else "water_shuriken")
			_trail_color = Color("#ef4444") if is_ash_g else Color("#38bdf8")
		"wol_dark_slash":
			_tex = VFXTextures.get_tex("dark_slash")
			_trail_color = Color("#818cf8")
		"wol_shadow_ball":
			_tex = VFXTextures.get_tex("shadow_ball")
			_trail_color = Color("#a855f7")
		"wol_dragon_slash":
			_tex = VFXTextures.get_tex("dragon_slash")
			_trail_color = Color("#34d399")
		"wol_rock_boulder":
			_tex = VFXTextures.get_tex("rock_boulder")
			_trail_color = Color("#f59e0b")
		"wol_steel_pulse":
			_tex = VFXTextures.get_tex("steel_pulse")
			_trail_color = Color("#cbd5e1")
		"wol_bug_slash":
			_tex = VFXTextures.get_tex("bug_slash")
			_trail_color = Color("#a3e635")
		"wol_mach_ember":
			_tex = VFXTextures.get_tex("mach_ember")
			_trail_color = Color("#ef4444")
		_:
			_tex = VFXTextures.get_tex("cosmic_star")
			_trail_color = Color("#fda4af")

func reflect_by(new_owner: Fighter, new_target: Fighter) -> void:
	if reflected:
		return
	reflected = true
	owner_fighter = new_owner
	target_fighter = new_target
	_hit_ids.clear()
	if is_instance_valid(new_target):
		var thb := new_target.animator.get_hitbox_info()
		angle = ((new_target.global_position + Vector2(thb["offset"])) - global_position).angle()
	else:
		angle += PI
	speed *= 1.18
	traveled = 0.0
	SynthAudio.play_glint()

func _physics_process(delta: float) -> void:
	time_sec += delta

	# Homing steering
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_pos := target_fighter.global_position + Vector2(thb["offset"])
		var desired := (t_pos - global_position).angle()
		var diff := angle_difference(angle, desired)
		if strong_homing:
			angle += clampf(diff, -3.4 * delta, 3.4 * delta)
		elif soft_homing and absf(diff) <= deg_to_rad(48.0):
			angle += clampf(diff, -1.65 * delta, 1.65 * delta)

	_trail.append(global_position)
	if _trail.size() > 7:
		_trail.remove_at(0)

	var step := Vector2(cos(angle), sin(angle)) * speed * delta
	global_position += step
	traveled += step.length()

	# Element x Terrain Chemistry (Runestone Arcane Conduit, Steam Burst, Quench Mist, Electrified Pool)
	if arena != null and (not _conduit_boosted or not _terrain_reacted):
		var tres := arena.resolve_terrain_spell(global_position, move_type, owner_fighter, target_fighter)
		if bool(tres.get("conduit", false)) and not _conduit_boosted:
			_conduit_boosted = true
			speed *= 1.20
			radius *= 1.20
			damage *= 1.15
		if bool(tres.get("reacted", false)):
			_terrain_reacted = true

	# Grand Sanctum Courtyard wall bounds
	if global_position.x < GrassySanctuary.PLAY_MIN.x or global_position.x > GrassySanctuary.PLAY_MAX.x \
		or global_position.y < GrassySanctuary.PLAY_MIN.y or global_position.y > GrassySanctuary.PLAY_MAX.y \
		or traveled >= max_range:
		_on_expire()
		return

	# Check hit against target fighter hurtbox
	if is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var tid := target_fighter.get_instance_id()
		if not _hit_ids.has(tid):
			var thb := target_fighter.animator.get_hitbox_info()
			var t_center := target_fighter.global_position + Vector2(thb["offset"])
			var hit_dist := radius + float(thb["r"])
			if global_position.distance_to(t_center) <= hit_dist:
				# Anti-Spam Reflect Barrier check on Boss!
				if target_fighter.reflect_barrier_timer > 0.0 and hit_kind == "basic" and not reflected:
					reflect_by(target_fighter, owner_fighter)
					return
				_hit_ids[tid] = true
				var dir := Vector2(cos(angle), sin(angle))
				var res := CombatResolver.apply_hit(owner_fighter, target_fighter, damage, move_type, hit_kind, poise_dmg, dir, 75.0)
				hit_resolved.emit(global_position, res, move_type)
				if not pierce:
					_on_expire()
					return

	queue_redraw()

func _on_expire() -> void:
	if arena != null:
		if leaves_water:
			arena.spawn_ground_decal(global_position, "water_pool", 48.0, 10.5)
		elif leaves_scorch:
			arena.spawn_ground_decal(global_position, "scorch", 40.0, 9.0)
	queue_free()

func _draw() -> void:
	# Tapered pixel-art energy trail
	for i in range(_trail.size()):
		var t := float(i + 1) / float(_trail.size() + 1)
		var local_p := to_local(_trail[i])
		var sz := radius * 0.92 * t
		draw_rect(Rect2(local_p - Vector2(sz * 0.5, sz * 0.5), Vector2(sz, sz)), Color(_trail_color.r, _trail_color.g, _trail_color.b, 0.42 * t))

	# Soft elemental outer halo behind every projectile
	var halo_r := maxf(16.0, radius * 1.48)
	draw_circle(Vector2.ZERO, halo_r, Color(_trail_color.r, _trail_color.g, _trail_color.b, 0.20))

	# Extra orbiting aura rings on Lucario's oversized Aura Sphere!
	if vfx_style == "wol_aura_sphere" and radius >= 18.0:
		var ring_r := radius * (1.28 + sin(time_sec * 18.0) * 0.08)
		draw_arc(Vector2.ZERO, ring_r, time_sec * 6.0, time_sec * 6.0 + PI * 1.35, 22, Color("#7dd3fc", 0.78), 2.8)
		draw_arc(Vector2.ZERO, ring_r * 0.82, -time_sec * 8.0, -time_sec * 8.0 + PI * 1.25, 18, Color("#ffffff", 0.65), 2.0)

	# Crisp pixel-art projectile texture rotated along flight vector (with spin for star/orb/shuriken/aura)
	if _tex != null:
		var draw_ang := angle
		if vfx_style == "wol_cosmic_star" or vfx_style == "wol_cosmic_orb" or vfx_style == "wol_water_shuriken" or vfx_style == "wol_aura_sphere" or vfx_style == "wol_shadow_ball" or vfx_style == "wol_rock_boulder":
			draw_ang = time_sec * (14.0 if vfx_style == "wol_water_shuriken" else 10.0)
		var pulse := 1.0 + sin(time_sec * 24.0) * 0.07
		var scale_mult := 3.15 if vfx_style == "wol_aura_sphere" else 2.85
		var draw_w := maxf(30.0, radius * scale_mult) * pulse
		var aspect := float(_tex.get_height()) / maxf(1.0, float(_tex.get_width()))
		var draw_h := draw_w * aspect
		draw_set_transform(Vector2.ZERO, draw_ang, Vector2.ONE)
		draw_texture_rect(_tex, Rect2(-draw_w * 0.5, -draw_h * 0.5, draw_w, draw_h), false)
		draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)
