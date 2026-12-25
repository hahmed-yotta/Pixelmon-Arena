extends Node
class_name FrameStateMachine

## Tekken-Style 60fps Frame Data State Machine
## Phases: IDLE -> STARTUP -> ACTIVE -> RECOVERY -> IDLE (plus DASH & HITSTUN)
## Supports 150ms input buffer, startup commitment, hit-confirm late-recovery cancel,
## Dash-Cancel out of recovery, 0.42s post-Finisher recharge beat, and micro-hitstop.

enum Phase { IDLE, STARTUP, ACTIVE, RECOVERY, DASH, HITSTUN }

signal cast_started(move_key: String, payload: Dictionary)
signal cast_fired(move_key: String, payload: Dictionary)
signal dash_cancelled(from_phase: int)
signal cancel_flash_triggered()
signal state_changed(phase: int, move_key: String)

var phase: int = Phase.IDLE
var state_timer: float = 0.0
var state_max_timer: float = 0.01
var last_move_key: String = ""
var last_frame_adv: int = 0
var frame_hud_timer: float = 0.0
var move_hit_confirmed: bool = false
var pending_cast: Dictionary = {}

# 3-hit Basic combo & 0.42s post-Finisher recharge beat
var combo_step: int = 0
var combo_window: float = 0.0
var finisher_recharge: float = 0.0

# 150ms-180ms input buffer
var buffered_action: String = ""
var buffer_timer: float = 0.0

# Micro-hitstop (2-3f)
var hitstop_timer: float = 0.0

func is_in_startup_or_active() -> bool:
	return phase == Phase.STARTUP or phase == Phase.ACTIVE

func is_counter_vulnerable() -> bool:
	# Counter-Hit window: caught during Startup or whiffed Recovery
	return phase == Phase.STARTUP or (phase == Phase.RECOVERY and not move_hit_confirmed)

func get_move_speed_mult() -> float:
	match phase:
		Phase.STARTUP:
			return 0.25
		Phase.ACTIVE:
			return 0.20
		Phase.RECOVERY:
			return 0.35
		Phase.HITSTUN:
			return 0.0
		_:
			return 1.0

func can_cast(move_kind: String) -> bool:
	if phase == Phase.HITSTUN or phase == Phase.DASH:
		return false
	if move_kind == "move1" and finisher_recharge > 0.0:
		return false
	if phase == Phase.IDLE:
		return true
	if phase == Phase.STARTUP or phase == Phase.ACTIVE:
		return false
	# Hit-Confirm Cancel: Landing Basic 1 or Basic 2 lets you cancel late recovery into next Basic or Standard
	if phase == Phase.RECOVERY and move_hit_confirmed and (last_move_key == "basic1" or last_move_key == "basic2"):
		var fd := GameData.get_frame_data(last_move_key)
		var rec_hit := float(fd.get("rec_hit", 14)) * GameData.FRAME_SEC
		if (move_kind == "move1" or move_kind == "move2") and state_timer <= rec_hit * 0.55:
			cancel_flash_triggered.emit()
			return true
	return false

func can_dash_cancel() -> bool:
	# Never cancel Startup or Active; Dash-Cancel allowed out of IDLE or RECOVERY
	return phase == Phase.IDLE or phase == Phase.RECOVERY

func buffer_input(action: String) -> void:
	buffered_action = action
	buffer_timer = 0.16

func begin_startup(frame_key: String, payload: Dictionary) -> void:
	var fd := GameData.get_frame_data(frame_key)
	phase = Phase.STARTUP
	state_timer = float(fd.get("startup", 6)) * GameData.FRAME_SEC
	state_max_timer = maxf(0.001, state_timer)
	last_move_key = frame_key
	last_frame_adv = int(fd.get("adv", 0))
	frame_hud_timer = 2.0
	move_hit_confirmed = false
	pending_cast = payload
	buffered_action = ""
	buffer_timer = 0.0
	cast_started.emit(frame_key, payload)
	state_changed.emit(phase, frame_key)

func start_dash(duration: float) -> bool:
	if not can_dash_cancel():
		return false
	var was_recovery := (phase == Phase.RECOVERY)
	phase = Phase.DASH
	state_timer = duration
	state_max_timer = maxf(0.001, duration)
	pending_cast.clear()
	if was_recovery:
		dash_cancelled.emit(Phase.RECOVERY)
		cancel_flash_triggered.emit()
	state_changed.emit(phase, "dash")
	return true

func apply_hitstun(duration: float) -> void:
	phase = Phase.HITSTUN
	state_timer = duration
	state_max_timer = maxf(0.001, duration)
	pending_cast.clear()
	state_changed.emit(phase, "hitstun")

func confirm_hit() -> void:
	move_hit_confirmed = true
	if phase == Phase.RECOVERY and not last_move_key.is_empty():
		var fd := GameData.get_frame_data(last_move_key)
		var rec_hit := float(fd.get("rec_hit", 14)) * GameData.FRAME_SEC
		state_timer = minf(state_timer, rec_hit)

func trigger_hitstop(frames: int = 3) -> void:
	hitstop_timer = maxf(hitstop_timer, float(frames) * GameData.FRAME_SEC)

func tick(delta: float) -> String:
	if frame_hud_timer > 0.0:
		frame_hud_timer = maxf(0.0, frame_hud_timer - delta)
	if combo_window > 0.0:
		combo_window = maxf(0.0, combo_window - delta)
		if combo_window <= 0.0:
			combo_step = 0
	if finisher_recharge > 0.0:
		finisher_recharge = maxf(0.0, finisher_recharge - delta)
	if buffer_timer > 0.0:
		buffer_timer = maxf(0.0, buffer_timer - delta)
		if buffer_timer <= 0.0:
			buffered_action = ""

	if hitstop_timer > 0.0:
		hitstop_timer = maxf(0.0, hitstop_timer - delta)
		return ""

	if phase != Phase.IDLE:
		state_timer -= delta
		if state_timer <= 0.0:
			match phase:
				Phase.STARTUP:
					_enter_active()
				Phase.ACTIVE:
					_enter_recovery()
				Phase.RECOVERY, Phase.DASH, Phase.HITSTUN:
					phase = Phase.IDLE
					state_timer = 0.0
					state_changed.emit(phase, "")

	if phase == Phase.IDLE and not buffered_action.is_empty():
		var act := buffered_action
		buffered_action = ""
		buffer_timer = 0.0
		return act
	return ""

func _enter_active() -> void:
	var fd := GameData.get_frame_data(last_move_key)
	phase = Phase.ACTIVE
	state_timer = float(fd.get("active", 4)) * GameData.FRAME_SEC
	state_max_timer = maxf(0.001, state_timer)
	var payload := pending_cast.duplicate()
	pending_cast.clear()
	if last_move_key == "basic1":
		combo_step = 1
		combo_window = 0.85
	elif last_move_key == "basic2":
		combo_step = 2
		combo_window = 0.85
	elif last_move_key == "basic3":
		combo_step = 0
		combo_window = 0.0
		finisher_recharge = 0.42
	cast_fired.emit(last_move_key, payload)
	state_changed.emit(phase, last_move_key)

func _enter_recovery() -> void:
	var fd := GameData.get_frame_data(last_move_key)
	var rec_frames := float(fd.get("rec_hit", 14)) if move_hit_confirmed else float(fd.get("rec_whiff", 20))
	phase = Phase.RECOVERY
	state_timer = rec_frames * GameData.FRAME_SEC
	state_max_timer = maxf(0.001, state_timer)
	state_changed.emit(phase, last_move_key)

func get_phase_label() -> String:
	match phase:
		Phase.STARTUP: return "STARTUP"
		Phase.ACTIVE: return "ACTIVE"
		Phase.RECOVERY: return "RECOVERY"
		Phase.DASH: return "DASH"
		Phase.HITSTUN: return "HITSTUN"
		_: return "IDLE"

func get_remaining_frames() -> int:
	return int(ceil(maxf(0.0, state_timer) / GameData.FRAME_SEC))
