extends Node2D
class_name PokeballIntro

## Pokéball Throw Arc + Materialize Flash + Arcade 3-2-1-GO! Intro Sequence

signal pokemon_materialized()
signal intro_finished()

var p_target: Vector2 = Vector2(475.0, 558.0)
var b_target: Vector2 = Vector2(1125.0, 558.0)
var t: float = 0.0
var active: bool = false
var _last_step: int = -1
var _materialized: bool = false

func start_intro(p_pos: Vector2, b_pos: Vector2) -> void:
	p_target = p_pos
	b_target = b_pos
	t = 0.0
	active = true
	_last_step = -1
	_materialized = false
	z_index = 10
	visible = true

func _process(delta: float) -> void:
	if not active:
		return
	t += delta
	if t >= 0.60 and not _materialized:
		_materialized = true
		SynthAudio.play_glint()
		pokemon_materialized.emit()
	var step := int(floor((t - 0.85) / 0.52))
	if t >= 0.85 and step != _last_step and step >= 0 and step <= 3:
		_last_step = step
		SynthAudio.play_countdown(step == 3)

	if t >= 2.85:
		active = false
		visible = false
		intro_finished.emit()
		return
	queue_redraw()

func get_banner_text() -> String:
	if not active or t < 0.85:
		return ""
	var step := int(floor((t - 0.85) / 0.52))
	match step:
		0: return "3"
		1: return "2"
		2: return "1"
		_: return "GO!"

func _draw() -> void:
	if not active:
		return
	if t < 0.60:
		var prog := clampf(t / 0.60, 0.0, 1.0)
		var arc_y := -sin(prog * PI) * 165.0
		var p_ball := Vector2(104.0, 515.0).lerp(p_target, prog) + Vector2(0.0, arc_y)
		var b_ball := Vector2(1496.0, 515.0).lerp(b_target, prog) + Vector2(0.0, arc_y)
		_draw_pokeball(p_ball, prog * TAU * 2.0)
		_draw_pokeball(b_ball, -prog * TAU * 2.0)
	elif t < 0.95:
		var fl := 1.0 - clampf((t - 0.60) / 0.35, 0.0, 1.0)
		draw_circle(p_target, 64.0 * (1.2 - fl * 0.4), Color(1.0, 1.0, 1.0, fl * 0.90))
		draw_circle(b_target, 64.0 * (1.2 - fl * 0.4), Color(1.0, 1.0, 1.0, fl * 0.90))
		draw_arc(p_target, 74.0 * (1.0 - fl * 0.6), 0.0, TAU, 24, Color("#fef08a", fl * 0.85), 3.0)
		draw_arc(b_target, 74.0 * (1.0 - fl * 0.6), 0.0, TAU, 24, Color("#fef08a", fl * 0.85), 3.0)

func _draw_pokeball(pos: Vector2, rot: float) -> void:
	draw_circle(pos, 13.0, Color("#0f172a"))
	draw_arc(pos, 10.5, rot + PI, rot + TAU, 16, Color("#ef4444"), 6.0)
	draw_arc(pos, 10.5, rot, rot + PI, 16, Color("#f8fafc"), 6.0)
	draw_circle(pos, 4.0, Color("#0f172a"))
	draw_circle(pos, 2.2, Color.WHITE)
