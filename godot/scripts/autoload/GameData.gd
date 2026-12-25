extends Node

## Autoload singleton: loads fighters, type chart, frame data, and PMD sprite manifests.

const TILE_SIZE: int = 32
const GRID_COLS: int = 50
const GRID_ROWS: int = 30
const WORLD_W: float = 1600.0
const WORLD_H: float = 960.0
const FRAME_SEC: float = 1.0 / 60.0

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
		_: return "blue"

func get_trainer_texture(trainer_id: String) -> Texture2D:
	var tr := get_trainer(trainer_id)
	var path := str(tr.get("sprite", ""))
	return get_cached_texture(path)

func get_fighter_portrait_texture(fighter_id: String, mood: String = "normal") -> Texture2D:
	var fd := get_fighter(fighter_id)
	var key := str(int(fd.get("dex", 9)))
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
