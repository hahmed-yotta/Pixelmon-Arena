extends Node2D
class_name PMDAnimator

## Runtime 8-Directional PMDCollab Sprite Sheet Animator
## Drives Sprite2D.region_rect from GameData.pmd_manifest.json with exact fw/fh/durations,
## Blastoise foot-grounding offset, Mega Charizard X flying hover, heavy stomp squash,
## centered ground shadow, Mega aura glow, and unified hitbox/cast-origin math.

const BASE_SPRITE_SCALE := 2.66

var fighter_id: String = "blastoise"
var dex: int = 9
var is_mega: bool = false
var is_flying: bool = false
var is_heavy: bool = false
var forme: String = ""
var anim_state: String = "Idle"
var anim_time: float = 0.0
var face_angle: float = 0.0
var is_moving: bool = false
var is_dashing: bool = false
var depth_scale: float = 1.0
var cancel_flash_timer: float = 0.0
var hit_flash_timer: float = 0.0

# Cast animation polish: frame-sync, anticipation squash/recoil, and WoL ground cast rune
var cast_sync_active: bool = false
var cast_sync_progress: float = 0.0
var cast_squash: Vector2 = Vector2.ONE
var cast_offset: Vector2 = Vector2.ZERO
var cast_rune_timer: float = 0.0
var cast_rune_max: float = 0.35
var cast_rune_color: Color = Color("#38bdf8")
var cast_rune_rot: float = 0.0

# KO / Loss faint animation state
var ko_active: bool = false
var ko_timer: float = 0.0
var ko_dir: float = 1.0

# Ultimate elemental pull-in / pillar VFX & Mega Evolution burst ring (ticked in real-time)
var ult_gather_timer: float = 0.0
var ult_gather_max: float = 0.58
var ult_gather_type: String = "FIRE"
var mega_burst_timer: float = 0.0

var sprite: Sprite2D
var _cur_meta: Dictionary = {}
var _cur_tex: Texture2D = null
var _cur_fw: int = 40
var _cur_fh: int = 40
var _cur_cols: int = 1
var _cur_rows: int = 8

func _ready() -> void:
	sprite = Sprite2D.new()
	sprite.centered = true
	sprite.region_enabled = true
	sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_child(sprite)
	_refresh_sheet()

func setup(f_id: String, mega: bool = false) -> void:
	fighter_id = f_id
	is_mega = mega
	var fd := GameData.get_fighter(f_id)
	dex = int(fd.get("dex", 9))
	is_flying = bool(fd.get("is_flying", false))
	is_heavy = bool(fd.get("is_heavy", false))
	anim_state = "Idle"
	anim_time = 0.0
	ko_active = false
	ko_timer = 0.0
	if sprite != null:
		sprite.rotation = 0.0
		sprite.modulate = Color(1.02, 1.00, 0.96, 1.0)
	_refresh_sheet()

func start_ko_anim(knock_dir_x: float = 1.0) -> void:
	ko_active = true
	ko_timer = 0.0
	ko_dir = -1.0 if knock_dir_x < 0.0 else 1.0
	cast_sync_active = false
	cast_rune_timer = 0.0
	set_anim("Hurt", true)
	trigger_hit_flash()

func set_anim(state_name: String, reset: bool = false) -> void:
	if anim_state != state_name or reset:
		anim_state = state_name
		if reset:
			anim_time = 0.0
		_refresh_sheet()

func trigger_cancel_flash() -> void:
	cancel_flash_timer = 0.18

func trigger_hit_flash() -> void:
	hit_flash_timer = 0.12

func set_cast_sync(active: bool, progress: float = 0.0) -> void:
	cast_sync_active = active
	cast_sync_progress = clampf(progress, 0.0, 0.999)

func apply_cast_impulse(squash: Vector2, offset_vec: Vector2) -> void:
	cast_squash = squash
	cast_offset = offset_vec.limit_length(8.0)

func start_ult_gather(duration: float, elem_type: String) -> void:
	ult_gather_timer = maxf(0.15, duration)
	ult_gather_max = ult_gather_timer
	ult_gather_type = elem_type

func trigger_mega_burst() -> void:
	mega_burst_timer = 0.65
	trigger_cancel_flash()

func start_cast_rune(duration: float, color: Color) -> void:
	cast_rune_timer = maxf(0.10, duration)
	cast_rune_max = cast_rune_timer
	cast_rune_color = color

func get_sprite_snapshot() -> Dictionary:
	if sprite == null or _cur_tex == null:
		return {}
	return {
		"tex": _cur_tex,
		"region": sprite.region_rect,
		"scale": sprite.scale,
		"offset": sprite.position,
	}

func _refresh_sheet() -> void:
	_cur_meta = GameData.get_pmd_anim_meta(dex, anim_state, is_mega, forme)
	if _cur_meta.is_empty():
		return
	var path := str(_cur_meta.get("file", ""))
	_cur_tex = GameData.get_cached_texture(path)
	if _cur_tex == null:
		return
	_cur_fw = int(_cur_meta.get("fw", 40))
	_cur_fh = int(_cur_meta.get("fh", 40))
	_cur_cols = maxi(1, int(_cur_tex.get_width() / maxi(1, _cur_fw)))
	_cur_rows = maxi(1, int(_cur_tex.get_height() / maxi(1, _cur_fh)))
	if sprite != null:
		sprite.texture = _cur_tex

static func angle_to_pmd_row(angle_rad: float) -> int:
	var deg := fposmod(rad_to_deg(angle_rad) + 360.0, 360.0)
	if deg >= 67.5 and deg < 112.5: return 0
	if deg >= 22.5 and deg < 67.5:  return 1
	if deg >= 337.5 or deg < 22.5:  return 2
	if deg >= 292.5 and deg < 337.5: return 3
	if deg >= 247.5 and deg < 292.5: return 4
	if deg >= 202.5 and deg < 247.5: return 5
	if deg >= 157.5 and deg < 202.5: return 6
	return 7

func get_sprite_foot_frac() -> float:
	if _cur_tex != null:
		return GameData.get_sheet_foot_frac(_cur_tex, _cur_fw, _cur_fh)
	return 0.36

func get_hitbox_info() -> Dictionary:
	var lore_sc := GameData.get_lore_scale(fighter_id, is_mega) * depth_scale
	var fly_lift := 14.0 if is_dashing and is_flying else (10.0 if is_flying else 0.0)
	var idle_meta := GameData.get_pmd_anim_meta(dex, "Idle", is_mega, forme)
	var frame_w := int(idle_meta.get("fw", _cur_fw))
	var frame_h := float(idle_meta.get("fh", _cur_fh))
	var idle_tex := GameData.get_cached_texture(str(idle_meta.get("file", "")))
	var bounds := GameData.get_sheet_opaque_bounds(idle_tex, frame_w, int(frame_h)) if idle_tex != null else { "top_frac": 0.14, "bottom_frac": 0.86, "body_frac": 0.72 }
	var full_vis_h := frame_h * BASE_SPRITE_SCALE * lore_sc
	var body_h := clampf(full_vis_h * float(bounds["body_frac"]), 46.0, 155.0)
	var foot_y := 5.0 - fly_lift
	var cy := foot_y - body_h * 0.46
	var r := clampf(roundf(body_h * 0.34), 22.0, 52.0)
	return { "offset": Vector2(0.0, cy), "r": r, "foot_y": foot_y, "vis_h": body_h }

func get_cast_origin(world_pos: Vector2, ang: float, kind: String = "basic", anchor: String = "") -> Vector2:
	var hb := get_hitbox_info()
	var fd := GameData.get_fighter(fighter_id)
	var co: Dictionary = fd.get("cast_origin", { "basic_h": 0.50, "beam_h": 0.54, "fwd": 22 })
	var dir := Vector2(cos(ang), sin(ang))
	var eff_anchor := anchor
	if eff_anchor.is_empty():
		eff_anchor = str(co.get("default_anchor", ""))
	match eff_anchor:
		"body_aura":
			# Centered on the Pokemon's body (e.g., Pikachu Thunderbolt/Thunder, Mewtwo Psychic pulse)
			return Vector2(
				world_pos.x,
				world_pos.y + float(hb["foot_y"]) - float(hb["vis_h"]) * 0.42
			)
		"mouth":
			# Upper-front mouth origin along facing vector (e.g., Charizard Flamethrower / Ember)
			var mh := float(co.get("beam_h", 0.64))
			var mfwd := float(co.get("fwd", 26.0))
			return Vector2(
				world_pos.x + dir.x * mfwd,
				world_pos.y + float(hb["foot_y"]) - float(hb["vis_h"]) * mh + dir.y * 10.0
			)
		"twin_cannons":
			# Upper shoulder-cannon origin (e.g., Blastoise Hydro Pump / Hydro Cannon)
			var ch := float(co.get("beam_h", 0.58))
			var cfwd := float(co.get("fwd", 22.0))
			return Vector2(
				world_pos.x + dir.x * cfwd,
				world_pos.y + float(hb["foot_y"]) - float(hb["vis_h"]) * ch + dir.y * 8.0
			)
		"hands_palm":
			# Mid-body forward palm/blade origin (Mewtwo, Deoxys, Sceptile)
			var ph := float(co.get("basic_h", 0.52))
			var pfwd := float(co.get("fwd", 24.0))
			return Vector2(
				world_pos.x + dir.x * pfwd,
				world_pos.y + float(hb["foot_y"]) - float(hb["vis_h"]) * ph + dir.y * 10.0
			)
		"ground_erupt", "sky_strike":
			# Anchor near the ground/body center while strike erupts at target
			return Vector2(
				world_pos.x + dir.x * 14.0,
				world_pos.y + float(hb["foot_y"]) - float(hb["vis_h"]) * 0.36
			)
		_:
			var is_beam := (kind == "ult" or kind == "beam" or kind == "cone")
			var h_frac := float(co.get("beam_h", 0.54)) if is_beam else float(co.get("basic_h", 0.50))
			var fwd := float(co.get("fwd", 22.0))
			return Vector2(
				world_pos.x + dir.x * fwd,
				world_pos.y + float(hb["foot_y"]) - float(hb["vis_h"]) * h_frac + dir.y * 10.0
			)

func _process(delta: float) -> void:
	var real_dt := delta / maxf(0.05, Engine.time_scale)
	if ko_active:
		ko_timer += real_dt
	if ult_gather_timer > 0.0:
		ult_gather_timer = maxf(0.0, ult_gather_timer - real_dt)
	if mega_burst_timer > 0.0:
		mega_burst_timer = maxf(0.0, mega_burst_timer - real_dt)
	if cancel_flash_timer > 0.0:
		cancel_flash_timer = maxf(0.0, cancel_flash_timer - delta)
	if hit_flash_timer > 0.0:
		hit_flash_timer = maxf(0.0, hit_flash_timer - delta)
	if cast_rune_timer > 0.0:
		cast_rune_timer = maxf(0.0, cast_rune_timer - delta)
		cast_rune_rot += delta * 2.8

	# Spring-damped recovery of cast anticipation squash & beam recoil offset
	cast_squash = cast_squash.lerp(Vector2.ONE, clampf(delta * 14.0, 0.0, 1.0))
	cast_offset = cast_offset.lerp(Vector2.ZERO, clampf(delta * 16.0, 0.0, 1.0))

	# Advance animation timer (heavy tanks walk with deliberate stomp cadence)
	var speed_mult := 1.0
	if anim_state == "Attack" or anim_state == "Shoot" or anim_state == "SpAttack":
		speed_mult = 1.45
	elif anim_state == "Walk":
		speed_mult = 0.82 if is_heavy else 1.28
	anim_time += delta * speed_mult

	_update_sprite_transform()
	queue_redraw()

func _update_sprite_transform() -> void:
	if sprite == null or _cur_tex == null:
		return
	var frame_idx := 0
	if cast_sync_active and (anim_state == "Attack" or anim_state == "Shoot" or anim_state == "SpAttack" or anim_state == "Charge"):
		frame_idx = clampi(int(floor(cast_sync_progress * float(_cur_cols))), 0, maxi(0, _cur_cols - 1))
	else:
		var durations: Array = _cur_meta.get("durations", [6])
		var total_ticks := 0.0
		for d in durations:
			total_ticks += float(d)
		if total_ticks <= 0.0:
			total_ticks = 1.0

		var tick_pos := fmod(anim_time * 60.0, total_ticks)
		for i in range(durations.size()):
			tick_pos -= float(durations[i])
			if tick_pos <= 0.0:
				frame_idx = i
				break
		frame_idx = frame_idx % maxi(1, _cur_cols)
	var row := angle_to_pmd_row(face_angle) if _cur_rows >= 8 else 0
	sprite.region_rect = Rect2(frame_idx * _cur_fw, row * _cur_fh, _cur_fw, _cur_fh)

	# Expressive idle breathing, heavy stomp squash, cast anticipation/recoil, 2.5D depth scale, and grounded foot offset
	var lore_sc := GameData.get_lore_scale(fighter_id, is_mega) * depth_scale
	var base_sc := BASE_SPRITE_SCALE * lore_sc
	var idle_breath := sin(Time.get_ticks_msec() * 0.0055 + float(dex)) * 0.032 if (not is_moving and anim_state == "Idle") else 0.0
	var grounded_walk := (not is_flying) and is_moving and anim_state == "Walk"
	var heavy_stomp := pow(absf(cos(anim_time * 6.5)), 3.0) if (grounded_walk and is_heavy) else 0.0
	var stretch_x := (1.0 - idle_breath * 0.6 + heavy_stomp * 0.045) * cast_squash.x
	var stretch_y := (1.0 + idle_breath - heavy_stomp * 0.045) * cast_squash.y

	var fly_bob := sin(Time.get_ticks_msec() * 0.007 + float(dex)) * 3.5 if is_flying else 0.0
	var fly_lift := (14.0 if is_dashing and is_flying else (10.0 if is_flying else 0.0)) + fly_bob
	var walk_bob := 0.0
	if grounded_walk:
		walk_bob = absf(sin(anim_time * 6.5)) * 0.65 if is_heavy else absf(sin(anim_time * 11.0)) * 2.4

	var dh := float(_cur_fh) * base_sc * stretch_y
	var foot_y := 5.0 - fly_lift - walk_bob
	var cy := foot_y - dh * get_sprite_foot_frac()

	sprite.scale = Vector2(base_sc * stretch_x, base_sc * stretch_y)
	sprite.position = Vector2(0.0, cy) + cast_offset
	sprite.rotation = 0.0

	if ko_active:
		# 3-stage KO Faint Sequence: Impact Tremble -> Collapse & Faint -> Pokéball Recall Beam Fade
		var shake_x := 0.0
		var collapse_t := 0.0
		var recall_t := 0.0
		if ko_timer < 0.28:
			shake_x = sin(ko_timer * 75.0) * 6.0 * (1.0 - ko_timer / 0.28)
		elif ko_timer < 0.85:
			collapse_t = clampf((ko_timer - 0.28) / 0.57, 0.0, 1.0)
		else:
			collapse_t = 1.0
			recall_t = clampf((ko_timer - 0.85) / 0.30, 0.0, 1.0)
		var ease_c := 1.0 - pow(1.0 - collapse_t, 2.0)
		sprite.rotation = ko_dir * 1.18 * ease_c
		sprite.scale = Vector2(base_sc * (1.0 + 0.14 * ease_c) * (1.0 - 0.55 * recall_t), base_sc * (1.0 - 0.28 * ease_c) * (1.0 + 0.35 * recall_t))
		sprite.position = Vector2(shake_x + ko_dir * 12.0 * ease_c, cy + 20.0 * ease_c - 18.0 * recall_t)
		if ko_timer < 0.22 and int(floor(ko_timer * 30.0)) % 2 == 0:
			sprite.modulate = Color(2.5, 2.5, 2.5, 1.0)
		elif recall_t > 0.0:
			var r_col := Color(1.0, 0.45, 0.45, 1.0).lerp(Color(1.0, 1.0, 1.0, 0.0), recall_t)
			sprite.modulate = r_col
		else:
			sprite.modulate = Color(0.82, 0.78, 0.82, 1.0)
		return

	if hit_flash_timer > 0.0:
		sprite.modulate = Color(2.4, 2.4, 2.4, 1.0)
	elif is_dashing:
		sprite.modulate = Color(1.25, 1.45, 1.8, 0.82)
	else:
		# Subtle warm sunlit courtyard tint so PMD pixel sprites sit naturally in the Grand Sanctum lighting
		sprite.modulate = Color(1.02, 1.00, 0.96, 1.0)

func _draw() -> void:
	var lore_sc := GameData.get_lore_scale(fighter_id, is_mega) * depth_scale
	var sh_scale := lore_sc * (0.85 if is_flying else 1.0)
	var rx := (29.0 if is_heavy else 25.0) * sh_scale
	var ry := (10.5 if is_heavy else 8.8) * sh_scale
	# Directional sunlit ground contact shadow (top-left light -> slight down-right shadow cast)
	var sh_offset := Vector2(9.0 if is_flying else (2.0 if is_heavy else 4.0), 5.5)
	var sh_alpha := 0.58 if is_heavy else 0.48
	_draw_ellipse(sh_offset, rx, ry, Color(0.04, 0.06, 0.05, sh_alpha))

	# Mega Aura soft ring under feet
	if is_mega:
		var fd := GameData.get_fighter(fighter_id)
		var mega_dict: Dictionary = fd.get("mega", {})
		var aura_col := Color.html(str(mega_dict.get("aura", "#38bdf8")))
		var pulse := 1.0 + sin(Time.get_ticks_msec() * 0.008) * 0.08
		_draw_ellipse(Vector2(0, 5), rx * 1.25 * pulse, ry * 1.35 * pulse, Color(aura_col.r, aura_col.g, aura_col.b, 0.28))

	# Wizard of Legend rotating elemental cast rune circle under feet during Standard/Signature startup
	if cast_rune_timer > 0.0:
		var prog := 1.0 - (cast_rune_timer / maxf(0.05, cast_rune_max))
		var fade := clampf(cast_rune_timer / 0.10, 0.0, 1.0)
		var r_base := (38.0 if is_heavy else 33.0) * lore_sc * lerpf(0.72, 1.08, prog)
		var ry_scale := 0.42
		var rc := cast_rune_color
		var center := Vector2(0.0, 5.0)
		_draw_ellipse(center, r_base, r_base * ry_scale, Color(rc.r, rc.g, rc.b, 0.14 * fade))
		# Outer & inner isometric rings
		var outer_pts := PackedVector2Array()
		var inner_pts := PackedVector2Array()
		for i in range(25):
			var a := (float(i) / 24.0) * TAU + cast_rune_rot
			outer_pts.append(center + Vector2(cos(a) * r_base, sin(a) * r_base * ry_scale))
			inner_pts.append(center + Vector2(cos(a) * r_base * 0.72, sin(a) * r_base * 0.72 * ry_scale))
		draw_polyline(outer_pts, Color(rc.r, rc.g, rc.b, 0.85 * fade), 2.2)
		draw_polyline(inner_pts, Color(1.0, 1.0, 1.0, 0.55 * fade), 1.4)
		# Rotating inscribed hexagram triangles + 4 cardinal rune pips
		for tri in range(2):
			var base_ang := cast_rune_rot * (1.0 if tri == 0 else -1.0) + float(tri) * (PI / 3.0)
			var tri_pts := PackedVector2Array()
			for k in range(4):
				var ta := base_ang + float(k % 3) * (TAU / 3.0)
				tri_pts.append(center + Vector2(cos(ta) * r_base * 0.86, sin(ta) * r_base * 0.86 * ry_scale))
			draw_polyline(tri_pts, Color(rc.r, rc.g, rc.b, 0.62 * fade), 1.5)
		for p_i in range(4):
			var pa := cast_rune_rot * 1.4 + float(p_i) * (PI * 0.5)
			var pip := center + Vector2(cos(pa) * r_base * 1.06, sin(pa) * r_base * 1.06 * ry_scale)
			draw_circle(pip, 3.0, Color(1.0, 0.98, 0.85, 0.92 * fade))

	# On-Character Cancel Flash ring
	if cancel_flash_timer > 0.0:
		var t := 1.0 - (cancel_flash_timer / 0.18)
		draw_arc(Vector2(0, 4), 20.0 + t * 26.0, 0.0, TAU, 24, Color("#fef08a", (1.0 - t) * 0.9), 3.0)

	# Mega Evolution Prism Burst Ring
	if mega_burst_timer > 0.0:
		var mt := 1.0 - (mega_burst_timer / 0.65)
		var ma := 1.0 - mt
		var m_rad := lerpf(16.0, 118.0, mt)
		draw_arc(Vector2(0.0, -24.0), m_rad, 0.0, TAU, 32, Color("#f472b6", 0.90 * ma), 4.5)
		draw_arc(Vector2(0.0, -24.0), m_rad * 0.76, 0.0, TAU, 28, Color("#38bdf8", 0.85 * ma), 3.2)
		draw_arc(Vector2(0.0, -24.0), m_rad * 0.52, 0.0, TAU, 24, Color("#fde047", 0.95 * ma), 2.5)

	# Bespoke Elemental Ultimate Gather VFX (runs smoothly during slow-motion camera zoom!)
	if ult_gather_timer > 0.0:
		var prog := 1.0 - clampf(ult_gather_timer / maxf(0.05, ult_gather_max), 0.0, 1.0)
		var fade := clampf(ult_gather_timer / 0.12, 0.0, 1.0)
		var center := Vector2(0.0, -28.0)
		match ult_gather_type:
			"FIRE":
				# Spiraling crimson/blue fire ribbons & ember streaks pulling inward into Charizard
				var c_outer := Color("#38bdf8") if is_mega else Color("#f97316")
				var c_inner := Color("#e0f2fe") if is_mega else Color("#fef08a")
				for i in range(6):
					var base_a := prog * 11.0 + float(i) * (TAU / 6.0)
					var pts := PackedVector2Array()
					for s in range(7):
						var frac := float(s) / 6.0
						var r_sp := lerpf(124.0 * (1.0 - prog * 0.55), 14.0, frac)
						var ang := base_a + frac * 1.45
						pts.append(center + Vector2(cos(ang) * r_sp, sin(ang) * r_sp * 0.65))
					draw_polyline(pts, Color(c_outer.r, c_outer.g, c_outer.b, 0.88 * fade), 3.6)
					draw_circle(pts[0], 4.5, Color(c_inner.r, c_inner.g, c_inner.b, 0.92 * fade))
			"WATER":
				# 5 erupting turquoise water pillars rising around Blastoise + inward foam droplets
				for i in range(5):
					var pa := (float(i) / 5.0) * TAU + prog * 1.6
					var px := cos(pa) * 66.0
					var py := 6.0 + sin(pa) * 26.0
					var h_pil := lerpf(18.0, 118.0, sin(clampf(prog * 1.25, 0.0, 1.0) * PI * 0.5))
					var w_pil := lerpf(18.0, 10.0, prog * 0.4)
					draw_rect(Rect2(px - w_pil * 0.5, py - h_pil, w_pil, h_pil), Color("#0ea5e9", 0.68 * fade))
					draw_rect(Rect2(px - w_pil * 0.22, py - h_pil, w_pil * 0.44, h_pil), Color("#e0f2fe", 0.85 * fade))
					_draw_ellipse(Vector2(px, py), w_pil * 0.8, 5.5, Color("#bae6fd", 0.75 * fade), 12)
				for k in range(8):
					var da := prog * 8.0 + float(k) * (TAU / 8.0)
					var dr := lerpf(110.0, 12.0, prog)
					draw_circle(center + Vector2(cos(da) * dr, sin(da) * dr * 0.7), 3.5, Color("#f0f9ff", 0.90 * fade))
			"ELECTRIC":
				# Crackling golden lightning bolts converging on Pikachu
				for i in range(6):
					var la := prog * 9.0 + float(i) * (TAU / 6.0)
					var p0 := center + Vector2(cos(la) * 116.0, sin(la) * 86.0)
					var p1 := center.lerp(p0, 0.62) + Vector2(sin(prog * 40.0 + float(i)) * 14.0, cos(prog * 35.0 + float(i)) * 10.0)
					var p2 := center.lerp(p0, 0.28) + Vector2(-sin(prog * 44.0 + float(i)) * 10.0, sin(prog * 38.0) * 8.0)
					draw_polyline(PackedVector2Array([p0, p1, p2, center]), Color("#facc15", 0.92 * fade), 3.2)
					draw_polyline(PackedVector2Array([p0, p1, p2, center]), Color("#fefce8", 0.90 * fade), 1.4)
			"GRASS":
				# Swirling emerald leaf vortex pulling inward into Sceptile
				for i in range(8):
					var ga := prog * 10.0 + float(i) * (TAU / 8.0)
					var gr := lerpf(118.0, 14.0, prog)
					var gp := center + Vector2(cos(ga) * gr, sin(ga) * gr * 0.65)
					var dir_g := Vector2(-sin(ga), cos(ga) * 0.65).normalized()
					var perp_g := Vector2(-dir_g.y, dir_g.x)
					var leaf := PackedVector2Array([gp + dir_g * 9.0, gp + perp_g * 4.5, gp - dir_g * 9.0, gp - perp_g * 4.5])
					draw_colored_polygon(leaf, Color("#22c55e", 0.92 * fade))
					draw_circle(gp, 2.5, Color("#dcfce7", 0.90 * fade))
			_:
				# Contracting magenta/violet telekinetic rings + cosmic shards (Mewtwo / Deoxys)
				for i in range(3):
					var rr := lerpf(126.0 - float(i) * 24.0, 16.0, prog)
					draw_arc(center, maxf(10.0, rr), 0.0, TAU, 28, Color("#e879f9", 0.85 * fade), 3.0)
				for k in range(8):
					var ca := prog * 9.5 + float(k) * (TAU / 8.0)
					var cr := lerpf(115.0, 12.0, prog)
					draw_circle(center + Vector2(cos(ca) * cr, sin(ca) * cr * 0.72), 4.0, Color("#f0abfc", 0.92 * fade))

	# KO Faint Sequence VFX: dizzy stars during collapse + crimson-white Pokéball recall beam
	if ko_active:
		if ko_timer >= 0.28 and ko_timer < 0.90:
			var star_a := clampf((0.90 - ko_timer) / 0.20, 0.0, 1.0)
			for i in range(3):
				var sa := ko_timer * 6.5 + float(i) * (TAU / 3.0)
				var sp := Vector2(ko_dir * 10.0 + cos(sa) * 26.0, -34.0 + sin(sa) * 9.0)
				var pts := PackedVector2Array([
					sp + Vector2(0.0, -5.0), sp + Vector2(4.0, 0.0),
					sp + Vector2(0.0, 5.0), sp + Vector2(-4.0, 0.0),
				])
				draw_colored_polygon(pts, Color("#fde047", 0.92 * star_a))
		if ko_timer >= 0.82 and ko_timer <= 1.22:
			var rt := clampf((ko_timer - 0.82) / 0.40, 0.0, 1.0)
			var beam_a := sin(rt * PI)
			var bw := lerpf(38.0, 8.0, rt)
			draw_rect(Rect2(-bw * 0.5, -240.0, bw, 250.0), Color("#f87171", 0.55 * beam_a))
			draw_rect(Rect2(-bw * 0.24, -240.0, bw * 0.48, 250.0), Color("#ffffff", 0.85 * beam_a))
			draw_circle(Vector2(0.0, -18.0), 26.0 * beam_a, Color("#fecaca", 0.72 * beam_a))

func _draw_ellipse(center: Vector2, rx: float, ry: float, color: Color, segments: int = 24) -> void:
	var pts := PackedVector2Array()
	pts.resize(segments)
	for i in range(segments):
		var a := (float(i) / float(segments)) * TAU
		pts[i] = center + Vector2(cos(a) * rx, sin(a) * ry)
	draw_colored_polygon(pts, color)
