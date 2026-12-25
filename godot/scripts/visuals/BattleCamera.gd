extends Camera2D
class_name BattleCamera

## Smart Battle Camera with look-ahead, zoom pulse, and tiered directional attack screenshake.

var shake_timer: float = 0.0
var shake_duration: float = 0.01
var shake_intensity: float = 0.0
var shake_dir: Vector2 = Vector2.ZERO
var zoom_pulse: float = 0.0
var shake_enabled: bool = true

var target_a: Node2D = null
var target_b: Node2D = null

func _ready() -> void:
	position = Vector2(GameData.WORLD_W * 0.5, GameData.WORLD_H * 0.5)
	limit_left = 0
	limit_top = 0
	limit_right = int(GameData.WORLD_W)
	limit_bottom = int(GameData.WORLD_H)
	zoom = Vector2.ONE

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

func _process(delta: float) -> void:
	var real_dt := delta / maxf(0.05, Engine.time_scale)
	# Smooth look-ahead framing between player & rival (clamped inside 1280x768)
	var focus := Vector2(GameData.WORLD_W * 0.5, GameData.WORLD_H * 0.5)
	if is_instance_valid(target_a) and is_instance_valid(target_b):
		focus = target_a.global_position.lerp(target_b.global_position, 0.42)
	elif is_instance_valid(target_a):
		focus = target_a.global_position
	position = position.lerp(focus, clampf(real_dt * 6.5, 0.0, 1.0))

	# Zoom pulse decay (real-time so Shadow Step slow-mo zoom feels crisp)
	if zoom_pulse > 0.0:
		zoom_pulse = maxf(0.0, zoom_pulse - real_dt * 0.22)
	var z := 1.0 + zoom_pulse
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
