extends Node2D
class_name WaterCone

## 3-Tone Cel-Shaded Expanding Surf Wave Water Cone (Boss Blastoise Kit Overhaul)
## Expands to max_r = 350px and leaves an organic water_pool ground decal.

signal hit_resolved(pos: Vector2, result: Dictionary, move_type: String)

var owner_fighter: Fighter = null
var target_fighter: Fighter = null
var arena: GrassySanctuary = null

var origin: Vector2 = Vector2.ZERO
var angle: float = 0.0
var spread_rad: float = 0.62
var cur_r: float = 28.0
var max_r: float = 350.0
var expand_speed: float = 520.0
var damage: float = 24.0
var life: float = 0.72
var max_life: float = 0.72
var has_hit: bool = false
var decal_spawned: bool = false

func setup(p_owner: Fighter, p_target: Fighter, p_arena: GrassySanctuary, p_origin: Vector2, p_angle: float, p_damage: float = 24.0) -> void:
	owner_fighter = p_owner
	target_fighter = p_target
	arena = p_arena
	origin = p_origin
	angle = p_angle
	damage = p_damage
	z_index = 4

func _physics_process(delta: float) -> void:
	life -= delta
	if life <= 0.0:
		queue_free()
		return

	cur_r = minf(max_r, cur_r + expand_speed * delta)
	if not decal_spawned and cur_r >= max_r * 0.55 and arena != null:
		decal_spawned = true
		var mid_pos := origin + Vector2(cos(angle), sin(angle)) * (max_r * 0.52)
		arena.spawn_ground_decal(mid_pos, "water_pool", 64.0, 11.5)

	if not has_hit and is_instance_valid(target_fighter) and target_fighter.hp > 0.0:
		var thb := target_fighter.animator.get_hitbox_info()
		var t_pos := target_fighter.global_position + Vector2(thb["offset"])
		var rel := t_pos - origin
		var dist := rel.length()
		if dist <= cur_r + float(thb["r"]) and absf(angle_difference(angle, rel.angle())) <= spread_rad * 0.55:
			has_hit = true
			var res := CombatResolver.apply_hit(owner_fighter, target_fighter, damage, "WATER", "standard", 16.0, rel.normalized(), 115.0)
			hit_resolved.emit(t_pos, res, "WATER")

	queue_redraw()

func _draw() -> void:
	var alpha := clampf(life / minf(0.22, max_life), 0.0, 1.0)
	var a0 := angle - spread_rad * 0.5
	var a1 := angle + spread_rad * 0.5
	_draw_wedge(origin, cur_r + 5.0, a0, a1, Color("#0369a1", 0.72 * alpha))
	_draw_wedge(origin, cur_r, a0 + 0.03, a1 - 0.03, Color("#0ea5e9", 0.68 * alpha))
	_draw_wedge(origin, cur_r * 0.84, a0 + 0.08, a1 - 0.08, Color("#38bdf8", 0.54 * alpha))
	# Turbulent pixel surf crest streaks & foaming wave front
	draw_arc(origin, cur_r * 0.72, a0 + 0.08, a1 - 0.08, 18, Color("#bae6fd", 0.55 * alpha), 3.0)
	draw_arc(origin, cur_r * 0.90, a0 + 0.04, a1 - 0.04, 20, Color("#e0f2fe", 0.76 * alpha), 4.0)
	draw_arc(origin, cur_r, a0, a1, 22, Color("#ffffff", 0.94 * alpha), 5.0)
	for i in range(7):
		var frac := float(i) / 6.0
		var sa := lerpf(a0, a1, frac)
		var pt := origin + Vector2(cos(sa), sin(sa)) * (cur_r + 4.0 + sin(cur_r * 0.08 + float(i)) * 4.0)
		draw_rect(Rect2(pt - Vector2(3.0, 3.0), Vector2(6.0, 6.0)), Color("#f0f9ff", 0.88 * alpha))

func _draw_wedge(center: Vector2, r: float, a0: float, a1: float, col: Color, segs: int = 16) -> void:
	var pts := PackedVector2Array()
	pts.append(center)
	for i in range(segs + 1):
		var a := lerpf(a0, a1, float(i) / float(segs))
		pts.append(center + Vector2(cos(a) * r, sin(a) * r))
	draw_colored_polygon(pts, col)
