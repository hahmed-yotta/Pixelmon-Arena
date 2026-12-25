extends Camera2D
class_name BattleCamera

## Smart Battle Camera with look-ahead, zoom pulse, and tiered directional attack screenshake.

var shake_timer: float = 0.0
var shake_duration: float = 0.01
var shake_intensity: float = 0.0
var shake_dir: Vector2 = Vector2.ZERO
var zoom_pulse: float = 0.0
var base_zoom: float = 0.92
var shake_enabled: bool = true

var target_a: Node2D = null
var target_b: Node2D = null
var focus_override_target: Node2D = null
var focus_override_timer: float = 0.0
var focus_override_zoom: float = 0.0

func _ready() -> void:
	position = Vector2(GameData.WORLD_W * 0.5, GameData.WORLD_H * 0.5)
	limit_left = 0
	limit_top = 0
	limit_right = int(GameData.WORLD_W)
	limit_bottom = int(GameData.WORLD_H)
	zoom = Vector2(base_zoom, base_zoom)

func add_attack_shake(dir: Vector2, intensity: float = 4.0, duration: float = 0.14) -> void:
	if not shake_enabled:
		return
	if intensity >= shake_intensity or shake_timer <= 0.0:
		shake_dir = dir.normalized() if dir.length_squared() > 0.001 else Vector2.RIGHT
		shake_intensity = intensity
		shake_timer = duration
		shake_duration = maxf(0.01, duration)

func add_zoom_pulse(amount: float = 0.035) -> void:
	zoom_pulse = maxf(zoom_pulse, amount)

func focus_on_target(target: Node2D, duration: float = 0.58, zoom_boost: float = 0.34) -> void:
	focus_override_target = target
	focus_override_timer = maxf(0.10, duration)
	focus_override_zoom = zoom_boost

func _process(delta: float) -> void:
	var real_dt := delta / maxf(0.05, Engine.time_scale)
	var focus := Vector2(GameData.WORLD_W * 0.5, GameData.WORLD_H * 0.5)
	var desired_zoom := 0.92
	var lerp_speed := 6.5

	if focus_override_timer > 0.0 and is_instance_valid(focus_override_target):
		focus_override_timer = maxf(0.0, focus_override_timer - real_dt)
		focus = focus_override_target.global_position + Vector2(0.0, -24.0)
		desired_zoom = 1.0 + focus_override_zoom
		lerp_speed = 11.0
	else:
		focus_override_target = null
		# Smooth midpoint tracking & distance-based dynamic zoom across 1600x960 courtyard
		if is_instance_valid(target_a) and is_instance_valid(target_b):
			focus = target_a.global_position.lerp(target_b.global_position, 0.46)
			var sep := target_a.global_position.distance_to(target_b.global_position)
			var t_sep := clampf((sep - 420.0) / 560.0, 0.0, 1.0)
			desired_zoom = lerpf(1.0, 0.84, t_sep)
		elif is_instance_valid(target_a):
			focus = target_a.global_position
			desired_zoom = 0.96

	position = position.lerp(focus, clampf(real_dt * lerp_speed, 0.0, 1.0))
	base_zoom = lerpf(base_zoom, desired_zoom, clampf(real_dt * (9.5 if focus_override_timer > 0.0 else 4.5), 0.0, 1.0))

	# Zoom pulse decay (real-time so Shadow Step / KO slow-mo zoom feels crisp)
	if zoom_pulse > 0.0:
		zoom_pulse = maxf(0.0, zoom_pulse - real_dt * 0.22)
	var z := clampf(base_zoom + zoom_pulse, 0.80, 1.48)
	zoom = Vector2(z, z)

	# Directional attack screenshake
	if shake_timer > 0.0:
		shake_timer = maxf(0.0, shake_timer - real_dt)
		var decay := shake_timer / shake_duration
		var kick := shake_dir * (shake_intensity * decay * 0.65)
		var jitter := Vector2(randf_range(-1.0, 1.0), randf_range(-1.0, 1.0)) * (shake_intensity * decay * 0.55)
		offset = kick + jitter
	else:
		offset = Vector2.ZERO
		shake_intensity = 0.0
