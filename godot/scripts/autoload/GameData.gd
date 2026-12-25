extends Node

## Autoload singleton: loads fighters, type chart, frame data, and PMD sprite manifests.

const TILE_SIZE: int = 32
const GRID_COLS: int = 50
const GRID_ROWS: int = 30
const WORLD_W: float = 1600.0
const WORLD_H: float = 960.0
const FRAME_SEC: float = 1.0 / 60.0

const RESOLUTIONS: Array[Vector2i] = [
	Vector2i(1280, 720),
	Vector2i(1600, 900),
	Vector2i(1920, 1080),
	Vector2i(2560, 1440),
]
const RESOLUTION_LABELS: Array[String] = [
	"1280x720 (720p)",
	"1600x900 (900p)",
	"1920x1080 (1080p)",
	"2560x1440 (1440p)",
]
const DISPLAY_MODE_LABELS: Array[String] = [
	"Windowed",
	"Borderless",
	"Fullscreen",
]
const DISPLAY_CFG_PATH := "user://display_settings.cfg"

var display_res_idx: int = 0
var display_mode_idx: int = 0
var _foot_frac_cache: Dictionary = {}

var active_roster_ids: Array[String] = []
var fighters: Dictionary = {}
var frame_data: Dictionary = {}
var type_colors: Dictionary = {}
var type_chart: Dictionary = {}
var pmd_base: Dictionary = {}
var pmd_mega: Dictionary = {}
var trainer_order: Array[String] = []
var trainers: Dictionary = {}

var _texture_cache: Dictionary = {}

func _ready() -> void:
	_load_json_data()
	_load_display_settings()

func _load_display_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(DISPLAY_CFG_PATH) == OK:
		display_res_idx = clampi(int(cfg.get_value("display", "res_idx", 0)), 0, RESOLUTIONS.size() - 1)
		display_mode_idx = clampi(int(cfg.get_value("display", "mode_idx", 0)), 0, DISPLAY_MODE_LABELS.size() - 1)
		apply_display_settings(display_res_idx, display_mode_idx, false)

func apply_display_settings(res_idx: int, mode_idx: int, save: bool = true) -> void:
	display_res_idx = clampi(res_idx, 0, RESOLUTIONS.size() - 1)
	display_mode_idx = clampi(mode_idx, 0, DISPLAY_MODE_LABELS.size() - 1)
	if DisplayServer.get_name() == "headless":
		return
	match display_mode_idx:
		0: # Windowed (clamped to usable screen size & centered)
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
			DisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, false)
			var screen_idx := DisplayServer.window_get_current_screen()
			var usable := DisplayServer.screen_get_usable_rect(screen_idx)
			var target := RESOLUTIONS[display_res_idx]
			var clamped := Vector2i(mini(target.x, usable.size.x), mini(target.y, usable.size.y))
			DisplayServer.window_set_size(clamped)
			var pos := usable.position + (usable.size - clamped) / 2
			DisplayServer.window_set_position(pos)
		1: # Borderless Fullscreen
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
		2: # Exclusive Fullscreen
			DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_EXCLUSIVE_FULLSCREEN)
	if save:
		var cfg := ConfigFile.new()
		cfg.set_value("display", "res_idx", display_res_idx)
		cfg.set_value("display", "mode_idx", display_mode_idx)
		cfg.save(DISPLAY_CFG_PATH)

func toggle_fullscreen() -> void:
	var next_mode := 0 if display_mode_idx != 0 else 1
	apply_display_settings(display_res_idx, next_mode, true)

func get_sheet_foot_frac(tex: Texture2D, fw: int, fh: int) -> float:
	if tex == null or fw <= 0 or fh <= 0:
		return 0.36
	var cache_key := "%d_%d_%d" % [tex.get_rid().get_id(), fw, fh]
	if _foot_frac_cache.has(cache_key):
		return float(_foot_frac_cache[cache_key])
	var img := tex.get_image()
	if img == null or img.is_empty():
		return 0.36
	var w := mini(fw, img.get_width())
	var h := mini(fh, img.get_height())
	var max_y := -1
	for y in range(h - 1, -1, -1):
		for x in range(w):
			if img.get_pixel(x, y).a > 0.15:
				max_y = y
				break
		if max_y >= 0:
			break
	var frac := 0.36
	if max_y >= 0:
		# Exact distance from sprite center (0.5) to lowest opaque foot pixel
		frac = clampf((float(max_y + 1) / float(h)) - 0.5, 0.05, 0.49)
	_foot_frac_cache[cache_key] = frac
	return frac

var _opaque_bounds_cache: Dictionary = {}

func get_sheet_opaque_bounds(tex: Texture2D, fw: int, fh: int) -> Dictionary:
	if tex == null or fw <= 0 or fh <= 0:
		return { "top_frac": 0.14, "bottom_frac": 0.86, "body_frac": 0.72 }
	var cache_key := "%d_%d_%d" % [tex.get_rid().get_id(), fw, fh]
	if _opaque_bounds_cache.has(cache_key):
		return _opaque_bounds_cache[cache_key]
	var img := tex.get_image()
	if img == null or img.is_empty():
		return { "top_frac": 0.14, "bottom_frac": 0.86, "body_frac": 0.72 }
	var w := mini(fw, img.get_width())
	var h := mini(fh, img.get_height())
	var min_y := h
	var max_y := -1
	for y in range(h):
		for x in range(w):
			if img.get_pixel(x, y).a > 0.15:
				if y < min_y:
					min_y = y
				if y > max_y:
					max_y = y
				break
	var res := { "top_frac": 0.14, "bottom_frac": 0.86, "body_frac": 0.72 }
	if max_y >= min_y and max_y >= 0:
		var top_f := clampf(float(min_y) / float(h), 0.0, 0.85)
		var bot_f := clampf(float(max_y + 1) / float(h), top_f + 0.12, 1.0)
		res = { "top_frac": top_f, "bottom_frac": bot_f, "body_frac": clampf(bot_f - top_f, 0.18, 1.0) }
	_opaque_bounds_cache[cache_key] = res
	return res

func get_effective_stats(fighter_id: String, is_mega: bool = false) -> Dictionary:
	var fd := get_fighter(fighter_id)
	var src: Dictionary = fd.get("mega_stats", fd.get("base_stats", {})) if is_mega else fd.get("base_stats", {})
	var hp_s := float(src.get("hp", 80))
	var atk_s := float(src.get("atk", 100))
	var def_s := float(src.get("def", 85))
	var spa_s := float(src.get("spa", 100))
	var spd_s := float(src.get("spd", 85))
	var spe_s := float(src.get("spe", 100))
	# Heavy Pokemon balance bonus: higher Defense & Attack to offset slower movement speed
	if bool(fd.get("is_heavy", false)):
		def_s *= 1.18
		atk_s *= 1.14
		if fighter_id == "blastoise":
			spa_s *= 1.10
	# Pikachu Light Ball clause
	var lb := float(fd.get("light_ball_mult", 1.0))
	if lb != 1.0:
		atk_s *= lb
		spa_s *= lb
	return {
		"hp": hp_s,
		"atk": atk_s,
		"def": def_s,
		"spa": spa_s,
		"spd": spd_s,
		"spe": spe_s,
		"balance_hp_mult": float(fd.get("balance_hp_mult", 1.0)),
		"balance_dmg_mult": float(fd.get("balance_dmg_mult", 1.0)),
		"cd_mult": clampf(1.22 - (spe_s / 150.0) * 0.42, 0.78, 1.18),
	}

func _load_json_data() -> void:
	var f_data: Variant = _read_json("res://data/fighters.json")
	if f_data is Dictionary:
		for id in f_data.get("active_roster_ids", []):
			active_roster_ids.append(str(id))
		fighters = f_data.get("fighters", {})
		frame_data = f_data.get("frame_data", {})

	var t_data: Variant = _read_json("res://data/type_chart.json")
	if t_data is Dictionary:
		type_colors = t_data.get("colors", {})
		type_chart = t_data.get("chart", {})

	var p_data: Variant = _read_json("res://data/pmd_manifest.json")
	if p_data is Dictionary:
		pmd_base = p_data.get("base", {})
		pmd_mega = p_data.get("mega", {})

	var tr_data: Variant = _read_json("res://data/trainers.json")
	if tr_data is Dictionary:
		for tid in tr_data.get("order", []):
			trainer_order.append(str(tid))
		trainers = tr_data.get("trainers", {})

func _read_json(path: String) -> Variant:
	if not FileAccess.file_exists(path):
		push_error("GameData: Missing JSON file: %s" % path)
		return null
	var f := FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("GameData: Failed to open JSON file: %s" % path)
		return null
	var text := f.get_as_text()
	var parsed: Variant = JSON.parse_string(text)
	if parsed == null:
		push_error("GameData: Failed to parse JSON: %s" % path)
	return parsed

func get_fighter(fighter_id: String) -> Dictionary:
	return fighters.get(fighter_id, fighters.get("blastoise", {}))

func get_frame_data(move_key: String) -> Dictionary:
	return frame_data.get(move_key, frame_data.get("basic1", {}))

func get_type_mult(atk_type: String, def_type: String) -> float:
	if type_chart.has(atk_type) and type_chart[atk_type].has(def_type):
		return float(type_chart[atk_type][def_type])
	return 1.0

func get_type_color(type_name: String) -> Color:
	if type_colors.has(type_name):
		return Color.html(str(type_colors[type_name].get("hex", "#e2e8f0")))
	return Color.WHITE

func get_lore_scale(fighter_id: String, is_mega: bool = false) -> float:
	var fd := get_fighter(fighter_id)
	var base := float(fd.get("lore_scale", 1.0))
	return base * (1.10 if is_mega else 1.0)

func get_pmd_anim_meta(dex: int, anim_state: String, is_mega: bool = false, forme: String = "") -> Dictionary:
	var key := str(dex)
	var anim_set: Dictionary = {}

	if is_mega and pmd_mega.has(key):
		var m: Dictionary = pmd_mega[key]
		if forme == "defense" and m.has("defenseAnims"):
			anim_set = m["defenseAnims"]
		elif forme == "speed" and m.has("speedAnims"):
			anim_set = m["speedAnims"]
		elif m.get("hasSpriteSheet", false) and m.has("anims"):
			anim_set = m["anims"]

	if anim_set.is_empty() and pmd_base.has(key):
		var b: Dictionary = pmd_base[key]
		if b.has("anims"):
			anim_set = b["anims"]

	if anim_set.has(anim_state):
		return anim_set[anim_state]
	# Semantic fallback chains (e.g. Shoot -> SpAttack -> Special -> Attack)
	if anim_state == "Shoot":
		for fb: String in ["SpAttack", "Special", "Attack"]:
			if anim_set.has(fb):
				return anim_set[fb]
	elif anim_state == "SpAttack":
		for fb: String in ["Shoot", "Special", "Attack"]:
			if anim_set.has(fb):
				return anim_set[fb]
	elif anim_state == "Faint":
		if anim_set.has("Hurt"):
			return anim_set["Hurt"]
	if anim_set.has("Idle"):
		return anim_set["Idle"]
	if anim_set.has("Walk"):
		return anim_set["Walk"]
	return {}

func get_trainer(trainer_id: String) -> Dictionary:
	return trainers.get(trainer_id, trainers.get("red", {}))

func get_auto_rival_trainer(boss_id: String) -> String:
	match boss_id:
		"charizard": return "red"
		"blastoise": return "blue"
		"mewtwo": return "giovanni"
		"deoxys": return "zinnia"
		"pikachu": return "ash"
		"sceptile": return "gold"
		"weavile": return "silver"
		"lucario": return "cynthia"
		"greninja": return "ash"
		"gengar": return "giovanni"
		"garchomp": return "cynthia"
		"tyranitar": return "silver"
		"metagross": return "blue"
		"rayquaza": return "zinnia"
		"scizor": return "gold"
		"infernape": return "ash"
		_: return "blue"

func get_trainer_texture(trainer_id: String) -> Texture2D:
	var tr := get_trainer(trainer_id)
	var path := str(tr.get("sprite", ""))
	return get_cached_texture(path)

func get_fighter_portrait_texture(fighter_id: String, mood: String = "normal", is_mega: bool = false) -> Texture2D:
	var fd := get_fighter(fighter_id)
	var key := str(int(fd.get("dex", 9)))
	if is_mega and pmd_mega.has(key):
		var m: Dictionary = pmd_mega[key]
		var m_ports: Dictionary = m.get("portraits", {})
		var mp := str(m_ports.get(mood, m_ports.get("normal", "")))
		if not mp.is_empty():
			var mtex := get_cached_texture(mp)
			if mtex != null:
				return mtex
	if pmd_base.has(key):
		var b: Dictionary = pmd_base[key]
		var ports: Dictionary = b.get("portraits", {})
		var p_path := str(ports.get(mood, ports.get("normal", "")))
		if p_path.is_empty():
			p_path = str(ports.get("normal", ""))
		if not p_path.is_empty():
			var tex := get_cached_texture(p_path)
			if tex != null:
				return tex
	return null

func get_cached_texture(res_path: String) -> Texture2D:
	if res_path.is_empty():
		return null
	if _texture_cache.has(res_path):
		return _texture_cache[res_path]
	if not ResourceLoader.exists(res_path):
		push_warning("GameData: Missing texture %s" % res_path)
		return null
	var tex := load(res_path) as Texture2D
	if tex != null:
		_texture_cache[res_path] = tex
	return tex
