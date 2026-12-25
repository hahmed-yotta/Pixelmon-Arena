extends Node

## Procedural 16-bit Retro Synth SFX via AudioStreamGenerator (Godot 4.8 compatible)
## No external .wav files needed; generates crisp chiptune/arcade cues on demand.

const MIX_RATE := 22050.0

var volume: float = 0.55
var muted: bool = false

var _players: Array[AudioStreamPlayer] = []
var _active_sounds: Array[Dictionary] = []

func _ready() -> void:
	for i in range(6):
		var p := AudioStreamPlayer.new()
		var gen := AudioStreamGenerator.new()
		gen.mix_rate = MIX_RATE
		gen.buffer_length = 0.08
		p.stream = gen
		p.volume_db = -6.0
		add_child(p)
		_players.append(p)
		_active_sounds.append({ "active": false, "t": 0.0, "dur": 0.0, "f0": 440.0, "f1": 440.0, "wave": "square", "gain": 0.3, "phase": 0.0 })

func play_tone(f0: float, f1: float, dur: float, wave: String = "square", gain: float = 0.25) -> void:
	if muted or volume <= 0.01:
		return
	var slot := -1
	for i in range(_active_sounds.size()):
		if not _active_sounds[i]["active"]:
			slot = i
			break
	if slot == -1:
		slot = 0
	var s: Dictionary = _active_sounds[slot]
	s["active"] = true
	s["t"] = 0.0
	s["dur"] = maxf(0.02, dur)
	s["f0"] = f0
	s["f1"] = f1
	s["wave"] = wave
	s["gain"] = gain * volume
	s["phase"] = 0.0
	var p: AudioStreamPlayer = _players[slot]
	if not p.playing:
		p.play()

func play_cast(is_heavy: bool = false) -> void:
	if is_heavy:
		play_tone(260.0, 140.0, 0.14, "saw", 0.26)
	else:
		play_tone(520.0, 310.0, 0.09, "square", 0.20)

func play_glint() -> void:
	play_tone(880.0, 1320.0, 0.11, "triangle", 0.24)

func play_hit(is_counter: bool = false) -> void:
	if is_counter:
		play_tone(640.0, 180.0, 0.18, "saw", 0.32)
	else:
		play_tone(240.0, 90.0, 0.10, "noise", 0.24)

func play_dodge(is_perfect: bool = false) -> void:
	if is_perfect:
		# Crystalline chime + bass-drop whoosh for Shadow Step Perfect Dodge
		play_tone(980.0, 1760.0, 0.22, "triangle", 0.30)
		play_tone(190.0, 58.0, 0.24, "sine", 0.32)
	else:
		play_tone(320.0, 620.0, 0.10, "sine", 0.18)

func play_beam() -> void:
	play_tone(180.0, 520.0, 0.26, "saw", 0.28)

func play_spell_break() -> void:
	play_tone(440.0, 1280.0, 0.24, "square", 0.30)

func play_step(heavy: bool = false) -> void:
	if heavy:
		play_tone(95.0, 48.0, 0.07, "sine", 0.18)
	else:
		play_tone(190.0, 120.0, 0.04, "noise", 0.08)

func play_countdown(go: bool = false) -> void:
	if go:
		play_tone(660.0, 990.0, 0.25, "square", 0.28)
	else:
		play_tone(440.0, 440.0, 0.12, "square", 0.22)

func play_ko() -> void:
	play_tone(420.0, 75.0, 0.45, "saw", 0.32)

func play_ult_cutin() -> void:
	play_tone(330.0, 990.0, 0.34, "square", 0.30)
	play_tone(165.0, 660.0, 0.38, "saw", 0.26)

func _process(_delta: float) -> void:
	for i in range(_players.size()):
		var s: Dictionary = _active_sounds[i]
		if not s["active"]:
			continue
		var p: AudioStreamPlayer = _players[i]
		var pb := p.get_stream_playback() as AudioStreamGeneratorPlayback
		if pb == null:
			continue
		var frames := pb.get_frames_available()
		if frames <= 0:
			continue
		var dur: float = s["dur"]
		var t: float = s["t"]
		var ph: float = s["phase"]
		var f0: float = s["f0"]
		var f1: float = s["f1"]
		var wave: String = s["wave"]
		var gain: float = s["gain"]
		var step_dt := 1.0 / MIX_RATE
		for _f in range(frames):
			if t >= dur:
				pb.push_frame(Vector2.ZERO)
				s["active"] = false
				continue
			var prog := clampf(t / dur, 0.0, 1.0)
			var freq := lerpf(f0, f1, prog)
			var env := (1.0 - prog) * gain
			ph += (freq / MIX_RATE) * TAU
			var sample := 0.0
			match wave:
				"square":
					sample = 1.0 if sin(ph) >= 0.0 else -1.0
				"saw":
					sample = 2.0 * (fposmod(ph / TAU, 1.0)) - 1.0
				"triangle":
					sample = 2.0 * absf(2.0 * fposmod(ph / TAU, 1.0) - 1.0) - 1.0
				"noise":
					sample = randf_range(-1.0, 1.0)
				_:
					sample = sin(ph)
			var out_v := sample * env
			pb.push_frame(Vector2(out_v, out_v))
			t += step_dt
		s["t"] = t
		s["phase"] = ph
