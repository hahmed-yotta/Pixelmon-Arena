extends Node2D
class_name BeamClash

## Tug-of-War Beam Clash anchored to both fighters' mouth/cannon cast origins!
## Mash J / K / Space / LMB / RMB to push the clash orb into the rival.

signal clash_finished(winner: Fighter, loser: Fighter, impact_pos: Vector2)

var player: Fighter = null
var boss: Fighter = null
var color_p: Color = Color("#38bdf8")
var color_b: Color = Color("#f97316")
var ai_tier: String = "rival"

var progress: float = 0.5 # 0.0 = boss wins, 1.0 = player wins
var timer: float = 3.2
var time_sec: float = 0.0

func setup(p_player: Fighter, p_boss: Fighter, col_p: Color, col_b: Color, p_tier: String = "rival") -> void:
	player = p_player
	boss = p_boss
	color_p = col_p
	color_b = col_b
	ai_tier = p_tier
	z_index = 8
	SynthAudio.play_beam()

func mash_player() -> void:
	progress = minf(1.0, progress + 0.072)
	SynthAudio.play_glint()

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("basic_attack") or event.is_action_pressed("standard_attack") or event.is_action_pressed("signature_attack"):
		mash_player()

func _process(delta: float) -> void:
	time_sec += delta
	timer -= delta

	# AI resistance scaled by actual AI tier
	var ai_push := 0.24
	match ai_tier:
		"casual": ai_push = 0.16
		"rival": ai_push = 0.25
		"ace": ai_push = 0.34
		"champion": ai_push = 0.43
	progress -= ai_push * delta

	if progress >= 1.0 or progress <= 0.0 or timer <= 0.0:
		var p_wins := progress >= 0.5
		var winner := player if p_wins else boss
		var loser := boss if p_wins else player
		var impact := loser.global_position if is_instance_valid(loser) else Vector2(640, 384)
		clash_finished.emit(winner, loser, impact)
		queue_free()
		return

	queue_redraw()

func _draw() -> void:
	if not is_instance_valid(player) or not is_instance_valid(boss):
		return
	var ang_p := (boss.global_position - player.global_position).angle()
	var ang_b := (player.global_position - boss.global_position).angle()
	var p_orig := player.animator.get_cast_origin(player.global_position, ang_p, "beam")
	var b_orig := boss.animator.get_cast_origin(boss.global_position, ang_b, "beam")
	var clash_pt := p_orig.lerp(b_orig, clampf(progress, 0.08, 0.92))

	# Player beam
	draw_line(p_orig, clash_pt, color_p.darkened(0.35), 26.0)
	draw_line(p_orig, clash_pt, color_p, 16.0)
	draw_line(p_orig, clash_pt, Color.WHITE, 6.0)

	# Boss beam
	draw_line(b_orig, clash_pt, color_b.darkened(0.35), 26.0)
	draw_line(b_orig, clash_pt, color_b, 16.0)
	draw_line(b_orig, clash_pt, Color.WHITE, 6.0)

	# Pulsing central clash core
	var pulse := 26.0 + sin(time_sec * 32.0) * 6.0
	draw_circle(clash_pt, pulse + 10.0, Color("#fef08a", 0.45))
	draw_circle(clash_pt, pulse, Color.WHITE)
	draw_arc(clash_pt, pulse + 16.0, time_sec * 12.0, time_sec * 12.0 + PI, 16, Color("#38bdf8"), 3.0)
	draw_arc(clash_pt, pulse + 16.0, time_sec * 12.0 + PI, time_sec * 12.0 + TAU, 16, Color("#f97316"), 3.0)
