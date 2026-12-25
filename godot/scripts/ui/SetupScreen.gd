extends PanelContainer
class_name SetupScreen

## HTML-Game-Inspired Selection Screen GUI (1280x768)
## Mirrors the dark-slate card layout of index.html:
## - Top Header Banner + Boss Duel badge + 4-Tier AI Selector + START BATTLE button
## - Matchup Summary Strip (Your Team [Indigo] vs Council Boss [Rose]) with Trainer & PMD portraits
## - 8-Card Pixel-Art Trainer Grid with live Buff & Ace Synergy summary
## - 4-Card Active Caster Roster Grid (Left-Click = You, Right-Click / SET BOSS = Boss)

signal start_requested(player_id: String, boss_id: String, tier: String, player_trainer_id: String, rival_trainer_id: String)

var selected_player_id: String = "blastoise"
var selected_boss_id: String = "charizard"
var selected_tier: String = "rival"
var selected_player_trainer: String = "blue"
var selected_rival_trainer: String = "auto" # "auto" or a trainer id

var _tier_buttons: Dictionary = {}
var _trainer_cards: Dictionary = {}
var _fighter_cards: Dictionary = {}
var _type_filter_buttons: Dictionary = {}
var selected_type_filter: String = "ALL"

# Dynamic summary widgets
var _p_trainer_tex: TextureRect
var _p_mon_tex: TextureRect
var _p_summary_lbl: Label
var _b_trainer_tex: TextureRect
var _b_mon_tex: TextureRect
var _b_summary_lbl: Label
var _b_trainer_btn: Button
var _trainer_buff_lbl: Label
var _res_opt: OptionButton
var _mode_btn: Button

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	offset_left = 0.0
	offset_top = 0.0
	offset_right = 0.0
	offset_bottom = 0.0
	add_theme_stylebox_override("panel", _make_box(Color(0.035, 0.05, 0.09, 0.93), Color(0.12, 0.16, 0.25, 0.9), 0, 0))
	_build_ui()
	_refresh_ui()

func _make_box(bg: Color, border: Color, bw: int = 2, radius: int = 10) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.border_width_left = bw
	sb.border_width_top = bw
	sb.border_width_right = bw
	sb.border_width_bottom = bw
	sb.corner_radius_top_left = radius
	sb.corner_radius_top_right = radius
	sb.corner_radius_bottom_right = radius
	sb.corner_radius_bottom_left = radius
	return sb

func _style_button(btn: Button, bg: Color, border: Color, text_col: Color = Color.WHITE, radius: int = 8) -> void:
	btn.add_theme_stylebox_override("normal", _make_box(bg, border, 2, radius))
	btn.add_theme_stylebox_override("hover", _make_box(bg.lightened(0.14), border.lightened(0.18), 2, radius))
	btn.add_theme_stylebox_override("pressed", _make_box(bg.darkened(0.12), border, 2, radius))
	btn.add_theme_color_override("font_color", text_col)
	btn.add_theme_color_override("font_hover_color", text_col)
	btn.add_theme_color_override("font_pressed_color", text_col)

func _build_ui() -> void:
	clip_contents = true
	var margin := MarginContainer.new()
	margin.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	margin.size_flags_vertical = Control.SIZE_EXPAND_FILL
	margin.add_theme_constant_override("margin_left", 14)
	margin.add_theme_constant_override("margin_top", 6)
	margin.add_theme_constant_override("margin_right", 14)
	margin.add_theme_constant_override("margin_bottom", 6)
	add_child(margin)

	var root_vbox := VBoxContainer.new()
	root_vbox.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	root_vbox.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root_vbox.add_theme_constant_override("separation", 6)
	margin.add_child(root_vbox)

	# ==================== 1. TOP HEADER BANNER ====================
	var header_panel := PanelContainer.new()
	header_panel.add_theme_stylebox_override("panel", _make_box(Color("#0f172a"), Color("#1e293b"), 2, 12))
	root_vbox.add_child(header_panel)

	var h_pad := MarginContainer.new()
	h_pad.add_theme_constant_override("margin_left", 12)
	h_pad.add_theme_constant_override("margin_top", 6)
	h_pad.add_theme_constant_override("margin_right", 12)
	h_pad.add_theme_constant_override("margin_bottom", 6)
	header_panel.add_child(h_pad)

	var h_row := HBoxContainer.new()
	h_row.add_theme_constant_override("separation", 10)
	h_pad.add_child(h_row)

	var title_box := VBoxContainer.new()
	title_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title_box.add_theme_constant_override("separation", 2)
	h_row.add_child(title_box)

	var badge_lbl := Label.new()
	badge_lbl.text = "COUNCIL BOSS DUELS  •  ELEMENTAL ARCANA  •  MEGA FORMS"
	badge_lbl.clip_text = true
	badge_lbl.add_theme_font_size_override("font_size", 10)
	badge_lbl.add_theme_color_override("font_color", Color("#fbbf24"))
	title_box.add_child(badge_lbl)

	var main_title := Label.new()
	main_title.text = "POKÉ-ARENA: PIXEL CLASH"
	main_title.clip_text = true
	main_title.add_theme_font_size_override("font_size", 19)
	main_title.add_theme_color_override("font_color", Color.WHITE)
	title_box.add_child(main_title)

	var sub_lbl := Label.new()
	sub_lbl.text = "Time Shadow Steps, trigger alchemical reactions, and unleash 100% Ultimates."
	sub_lbl.clip_text = true
	sub_lbl.add_theme_font_size_override("font_size", 11)
	sub_lbl.add_theme_color_override("font_color", Color("#94a3b8"))
	title_box.add_child(sub_lbl)

	# Resolution & Display Mode Controls (720p / 900p / 1080p / 1440p + Windowed / Borderless / Fullscreen)
	var disp_box := HBoxContainer.new()
	disp_box.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	disp_box.add_theme_constant_override("separation", 6)
	h_row.add_child(disp_box)

	_res_opt = OptionButton.new()
	_res_opt.custom_minimum_size = Vector2(142, 34)
	_res_opt.add_theme_font_size_override("font_size", 11)
	for lbl: String in GameData.RESOLUTION_LABELS:
		_res_opt.add_item(lbl)
	_res_opt.selected = GameData.display_res_idx
	_res_opt.item_selected.connect(func(idx: int) -> void:
		GameData.apply_display_settings(idx, GameData.display_mode_idx, true)
	)
	disp_box.add_child(_res_opt)

	_mode_btn = Button.new()
	_mode_btn.custom_minimum_size = Vector2(90, 34)
	_mode_btn.add_theme_font_size_override("font_size", 11)
	_style_button(_mode_btn, Color("#1e293b"), Color("#475569"), Color("#e2e8f0"), 7)
	_mode_btn.pressed.connect(func() -> void:
		var nxt := (GameData.display_mode_idx + 1) % GameData.DISPLAY_MODE_LABELS.size()
		GameData.apply_display_settings(GameData.display_res_idx, nxt, true)
		_refresh_ui()
	)
	disp_box.add_child(_mode_btn)

	# AI Tier Pill Bar
	var tier_panel := PanelContainer.new()
	tier_panel.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	tier_panel.add_theme_stylebox_override("panel", _make_box(Color("#020617"), Color("#1e293b"), 1, 10))
	h_row.add_child(tier_panel)

	var tier_pad := MarginContainer.new()
	tier_pad.add_theme_constant_override("margin_left", 6)
	tier_pad.add_theme_constant_override("margin_top", 5)
	tier_pad.add_theme_constant_override("margin_right", 6)
	tier_pad.add_theme_constant_override("margin_bottom", 5)
	tier_panel.add_child(tier_pad)

	var tier_row := HBoxContainer.new()
	tier_row.add_theme_constant_override("separation", 4)
	tier_pad.add_child(tier_row)

	var tiers: Array[Array] = [["casual", "Casual"], ["rival", "Rival"], ["ace", "Ace"], ["champion", "Champ"]]
	for t_pair: Array in tiers:
		var t_id: String = str(t_pair[0])
		var t_lbl: String = str(t_pair[1])
		var tb := Button.new()
		tb.text = t_lbl
		tb.custom_minimum_size = Vector2(64, 34)
		tb.add_theme_font_size_override("font_size", 12)
		tb.pressed.connect(func() -> void:
			selected_tier = t_id
			_refresh_ui()
		)
		tier_row.add_child(tb)
		_tier_buttons[t_id] = tb

	# Bold START BATTLE button
	var start_btn := Button.new()
	start_btn.text = "START BATTLE ▶"
	start_btn.custom_minimum_size = Vector2(182, 46)
	start_btn.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	start_btn.add_theme_font_size_override("font_size", 16)
	_style_button(start_btn, Color("#f59e0b"), Color("#fde047"), Color("#020617"), 10)
	start_btn.pressed.connect(_on_start_pressed)
	h_row.add_child(start_btn)

	# ==================== 2. MATCHUP SUMMARY STRIP (YOUR TEAM vs COUNCIL BOSS) ====================
	var match_row := HBoxContainer.new()
	match_row.add_theme_constant_override("separation", 14)
	root_vbox.add_child(match_row)

	# Player Team Card (Indigo)
	var p_card := PanelContainer.new()
	p_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	p_card.add_theme_stylebox_override("panel", _make_box(Color(0.08, 0.11, 0.20, 0.95), Color("#6366f1", 0.72), 2, 12))
	match_row.add_child(p_card)

	var p_pad := MarginContainer.new()
	p_pad.add_theme_constant_override("margin_left", 10)
	p_pad.add_theme_constant_override("margin_top", 6)
	p_pad.add_theme_constant_override("margin_right", 10)
	p_pad.add_theme_constant_override("margin_bottom", 6)
	p_card.add_child(p_pad)

	var p_hbox := HBoxContainer.new()
	p_hbox.add_theme_constant_override("separation", 10)
	p_pad.add_child(p_hbox)

	_p_trainer_tex = _make_pixel_portrait(40)
	p_hbox.add_child(_p_trainer_tex)
	_p_mon_tex = _make_pixel_portrait(40)
	p_hbox.add_child(_p_mon_tex)

	var p_info := VBoxContainer.new()
	p_info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	p_info.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	p_hbox.add_child(p_info)

	var p_tag := Label.new()
	p_tag.text = "YOUR TEAM (LEFT-CLICK ROSTER)"
	p_tag.add_theme_font_size_override("font_size", 10)
	p_tag.add_theme_color_override("font_color", Color("#818cf8"))
	p_info.add_child(p_tag)

	_p_summary_lbl = Label.new()
	_p_summary_lbl.add_theme_font_size_override("font_size", 15)
	_p_summary_lbl.add_theme_color_override("font_color", Color.WHITE)
	p_info.add_child(_p_summary_lbl)

	var rand_p_btn := Button.new()
	rand_p_btn.text = "Random"
	rand_p_btn.custom_minimum_size = Vector2(78, 34)
	rand_p_btn.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_style_button(rand_p_btn, Color("#1e293b"), Color("#475569"), Color("#e2e8f0"), 8)
	rand_p_btn.pressed.connect(func() -> void:
		if not GameData.active_roster_ids.is_empty():
			selected_player_id = GameData.active_roster_ids[randi() % GameData.active_roster_ids.size()]
		if not GameData.trainer_order.is_empty():
			selected_player_trainer = GameData.trainer_order[randi() % GameData.trainer_order.size()]
		_refresh_ui()
	)
	p_hbox.add_child(rand_p_btn)

	# Council Boss Card (Rose)
	var b_card := PanelContainer.new()
	b_card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b_card.add_theme_stylebox_override("panel", _make_box(Color(0.16, 0.08, 0.12, 0.95), Color("#f43f5e", 0.72), 2, 12))
	match_row.add_child(b_card)

	var b_pad := MarginContainer.new()
	b_pad.add_theme_constant_override("margin_left", 10)
	b_pad.add_theme_constant_override("margin_top", 6)
	b_pad.add_theme_constant_override("margin_right", 10)
	b_pad.add_theme_constant_override("margin_bottom", 6)
	b_card.add_child(b_pad)

	var b_hbox := HBoxContainer.new()
	b_hbox.add_theme_constant_override("separation", 10)
	b_pad.add_child(b_hbox)

	_b_trainer_tex = _make_pixel_portrait(40)
	b_hbox.add_child(_b_trainer_tex)
	_b_mon_tex = _make_pixel_portrait(40)
	b_hbox.add_child(_b_mon_tex)

	var b_info := VBoxContainer.new()
	b_info.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b_info.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	b_hbox.add_child(b_info)

	var b_tag := Label.new()
	b_tag.text = "COUNCIL BOSS (RIGHT-CLICK OR SET BOSS)"
	b_tag.add_theme_font_size_override("font_size", 10)
	b_tag.add_theme_color_override("font_color", Color("#fb7185"))
	b_info.add_child(b_tag)

	_b_summary_lbl = Label.new()
	_b_summary_lbl.add_theme_font_size_override("font_size", 15)
	_b_summary_lbl.add_theme_color_override("font_color", Color.WHITE)
	b_info.add_child(_b_summary_lbl)

	var b_btns := HBoxContainer.new()
	b_btns.add_theme_constant_override("separation", 6)
	b_btns.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	b_hbox.add_child(b_btns)

	_b_trainer_btn = Button.new()
	_b_trainer_btn.custom_minimum_size = Vector2(102, 34)
	_b_trainer_btn.add_theme_font_size_override("font_size", 11)
	_style_button(_b_trainer_btn, Color("#1e1b2e"), Color("#fb7185", 0.6), Color("#fecdd3"), 8)
	_b_trainer_btn.pressed.connect(_cycle_rival_trainer)
	b_btns.add_child(_b_trainer_btn)

	var mirror_btn := Button.new()
	mirror_btn.text = "Mirror"
	mirror_btn.custom_minimum_size = Vector2(64, 34)
	_style_button(mirror_btn, Color("#1e293b"), Color("#38bdf8", 0.6), Color("#7dd3fc"), 8)
	mirror_btn.pressed.connect(func() -> void:
		selected_boss_id = selected_player_id
		_refresh_ui()
	)
	b_btns.add_child(mirror_btn)

	var shuf_btn := Button.new()
	shuf_btn.text = "Shuffle"
	shuf_btn.custom_minimum_size = Vector2(68, 34)
	_style_button(shuf_btn, Color("#1e293b"), Color("#475569"), Color("#e2e8f0"), 8)
	shuf_btn.pressed.connect(func() -> void:
		if not GameData.active_roster_ids.is_empty():
			selected_boss_id = GameData.active_roster_ids[randi() % GameData.active_roster_ids.size()]
		_refresh_ui()
	)
	b_btns.add_child(shuf_btn)

	# ==================== 3. PIXEL-ART TRAINER SELECTION (8 CARDS) ====================
	var tr_panel := PanelContainer.new()
	tr_panel.add_theme_stylebox_override("panel", _make_box(Color("#0f172a"), Color("#1e293b"), 2, 12))
	root_vbox.add_child(tr_panel)

	var tr_pad := MarginContainer.new()
	tr_pad.add_theme_constant_override("margin_left", 10)
	tr_pad.add_theme_constant_override("margin_top", 6)
	tr_pad.add_theme_constant_override("margin_right", 10)
	tr_pad.add_theme_constant_override("margin_bottom", 6)
	tr_panel.add_child(tr_pad)

	var tr_vbox := VBoxContainer.new()
	tr_vbox.add_theme_constant_override("separation", 4)
	tr_pad.add_child(tr_vbox)

	var tr_head := HBoxContainer.new()
	tr_vbox.add_child(tr_head)

	var tr_title := Label.new()
	tr_title.text = "SELECT YOUR TRAINER & ACE SYNERGY"
	tr_title.add_theme_font_size_override("font_size", 11)
	tr_title.add_theme_color_override("font_color", Color("#fbbf24"))
	tr_head.add_child(tr_title)

	_trainer_buff_lbl = Label.new()
	_trainer_buff_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_trainer_buff_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_trainer_buff_lbl.add_theme_font_size_override("font_size", 12)
	_trainer_buff_lbl.add_theme_color_override("font_color", Color("#cbd5e1"))
	tr_head.add_child(_trainer_buff_lbl)

	var tr_grid := HBoxContainer.new()
	tr_grid.add_theme_constant_override("separation", 8)
	tr_vbox.add_child(tr_grid)

	for tid: String in GameData.trainer_order:
		var tr_data := GameData.get_trainer(tid)
		var card := _build_trainer_card(tid, tr_data)
		tr_grid.add_child(card)
		_trainer_cards[tid] = card

	# ==================== 4. TYPE FILTER PILL BAR + SCROLLABLE 3-COL ROSTER GRID ====================
	var filter_row := HBoxContainer.new()
	filter_row.add_theme_constant_override("separation", 4)
	root_vbox.add_child(filter_row)

	var filter_types: Array[String] = ["ALL", "FIRE", "WATER", "GRASS", "ELECTRIC", "PSYCHIC", "ICE", "FIGHTING", "GHOST", "DRAGON", "ROCK", "STEEL", "BUG"]
	for ft: String in filter_types:
		var fb := Button.new()
		fb.text = ft
		fb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		fb.custom_minimum_size = Vector2(0, 22)
		fb.add_theme_font_size_override("font_size", 10)
		fb.pressed.connect(func() -> void:
			selected_type_filter = ft
			_refresh_ui()
		)
		filter_row.add_child(fb)
		_type_filter_buttons[ft] = fb

	var roster_scroll := ScrollContainer.new()
	roster_scroll.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	roster_scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	roster_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	roster_scroll.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	root_vbox.add_child(roster_scroll)

	var roster_grid := GridContainer.new()
	roster_grid.columns = 3
	roster_grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	roster_grid.add_theme_constant_override("h_separation", 10)
	roster_grid.add_theme_constant_override("v_separation", 8)
	roster_scroll.add_child(roster_grid)

	for fid: String in GameData.active_roster_ids:
		var fd := GameData.get_fighter(fid)
		var card := _build_fighter_card(fid, fd)
		card.custom_minimum_size = Vector2(0, 102)
		roster_grid.add_child(card)
		_fighter_cards[fid] = card

	# ==================== 5. FOOTER STAGE & CONTROLS BAR ====================
	var footer_panel := PanelContainer.new()
	footer_panel.add_theme_stylebox_override("panel", _make_box(Color(0.06, 0.09, 0.14, 0.9), Color("#1e293b"), 1, 10))
	root_vbox.add_child(footer_panel)

	var f_pad := MarginContainer.new()
	f_pad.add_theme_constant_override("margin_left", 14)
	f_pad.add_theme_constant_override("margin_top", 7)
	f_pad.add_theme_constant_override("margin_right", 14)
	f_pad.add_theme_constant_override("margin_bottom", 7)
	footer_panel.add_child(f_pad)

	var f_row := HBoxContainer.new()
	f_pad.add_child(f_row)

	var stage_lbl := Label.new()
	stage_lbl.text = "STAGE: GRAND SANCTUM COURTYARD (2.5D PIXEL ARENA)"
	stage_lbl.add_theme_font_size_override("font_size", 11)
	stage_lbl.add_theme_color_override("font_color", Color("#34d399"))
	f_row.add_child(stage_lbl)

	var ctrl_lbl := Label.new()
	ctrl_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	ctrl_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	ctrl_lbl.text = "WASD: Move  •  J/LMB: 3-Hit Basic  •  K/RMB: Standard  •  Shift: Dash  •  Space: Signature  •  H: Hitboxes  •  Esc: Pause"
	ctrl_lbl.add_theme_font_size_override("font_size", 11)
	ctrl_lbl.add_theme_color_override("font_color", Color("#94a3b8"))
	f_row.add_child(ctrl_lbl)

func _make_pixel_portrait(size_px: int) -> TextureRect:
	var tr := TextureRect.new()
	tr.custom_minimum_size = Vector2(size_px, size_px)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tr.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	return tr

func _build_trainer_card(tid: String, tr_data: Dictionary) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

	var pad := MarginContainer.new()
	pad.add_theme_constant_override("margin_left", 4)
	pad.add_theme_constant_override("margin_top", 4)
	pad.add_theme_constant_override("margin_right", 4)
	pad.add_theme_constant_override("margin_bottom", 4)
	panel.add_child(pad)

	var vb := VBoxContainer.new()
	vb.alignment = BoxContainer.ALIGNMENT_CENTER
	vb.add_theme_constant_override("separation", 2)
	pad.add_child(vb)

	var pic := _make_pixel_portrait(32)
	pic.size_flags_horizontal = Control.SIZE_SHRINK_CENTER
	pic.texture = GameData.get_trainer_texture(tid)
	vb.add_child(pic)

	var nm := Label.new()
	nm.text = str(tr_data.get("name", tid.capitalize()))
	nm.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	nm.add_theme_font_size_override("font_size", 11)
	nm.add_theme_color_override("font_color", Color.WHITE)
	vb.add_child(nm)

	var tt := Label.new()
	tt.text = str(tr_data.get("title", ""))
	tt.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tt.add_theme_font_size_override("font_size", 9)
	tt.add_theme_color_override("font_color", Color("#94a3b8"))
	tt.clip_text = true
	vb.add_child(tt)

	panel.gui_input.connect(func(ev: InputEvent) -> void:
		if ev is InputEventMouseButton:
			var mb := ev as InputEventMouseButton
			if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT:
				selected_player_trainer = tid
				_refresh_ui()
			elif mb.pressed and mb.button_index == MOUSE_BUTTON_RIGHT:
				selected_rival_trainer = tid
				_refresh_ui()
	)
	return panel

func _build_fighter_card(fid: String, fd: Dictionary) -> PanelContainer:
	var panel := PanelContainer.new()
	panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	panel.size_flags_vertical = Control.SIZE_EXPAND_FILL
	panel.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

	var pad := MarginContainer.new()
	pad.add_theme_constant_override("margin_left", 8)
	pad.add_theme_constant_override("margin_top", 5)
	pad.add_theme_constant_override("margin_right", 8)
	pad.add_theme_constant_override("margin_bottom", 5)
	panel.add_child(pad)

	var vb := VBoxContainer.new()
	vb.add_theme_constant_override("separation", 3)
	pad.add_child(vb)

	# Top row: PMD Portrait + Name/Type + Badges
	var top := HBoxContainer.new()
	top.add_theme_constant_override("separation", 8)
	vb.add_child(top)

	var pic_frame := PanelContainer.new()
	pic_frame.add_theme_stylebox_override("panel", _make_box(Color("#020617"), Color.html(str(fd.get("color", "#38bdf8"))), 2, 8))
	top.add_child(pic_frame)

	var pic := _make_pixel_portrait(36)
	pic.texture = GameData.get_fighter_portrait_texture(fid)
	pic_frame.add_child(pic)

	var head_vb := VBoxContainer.new()
	head_vb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head_vb.add_theme_constant_override("separation", 2)
	top.add_child(head_vb)

	var nm := Label.new()
	nm.text = str(fd.get("name", fid.capitalize()))
	nm.clip_text = true
	nm.add_theme_font_size_override("font_size", 15)
	nm.add_theme_color_override("font_color", Color.WHITE)
	head_vb.add_child(nm)

	var f_type := str(fd.get("type", "NORMAL"))
	var type_col := GameData.get_type_color(f_type)
	var bs: Dictionary = fd.get("base_stats", {})
	var m1_melee := bool(fd.get("move1", {}).get("is_melee", false))
	var tag_str := "MELEE" if m1_melee else "RANGED"
	var type_lbl := Label.new()
	type_lbl.text = "%s • %s • HP%d A%d D%d SA%d SD%d SP%d" % [
		f_type, tag_str,
		int(bs.get("hp", 80)), int(bs.get("atk", 90)), int(bs.get("def", 80)),
		int(bs.get("spa", 90)), int(bs.get("spd", 80)), int(bs.get("spe", 90)),
	]
	type_lbl.clip_text = true
	type_lbl.add_theme_font_size_override("font_size", 9)
	type_lbl.add_theme_color_override("font_color", type_col.lightened(0.2))
	head_vb.add_child(type_lbl)

	var role_lbl := Label.new()
	role_lbl.name = "RoleBadge"
	role_lbl.clip_text = true
	role_lbl.add_theme_font_size_override("font_size", 10)
	role_lbl.add_theme_color_override("font_color", Color("#facc15"))
	head_vb.add_child(role_lbl)

	# Compact 2-line Move Kit list
	var m1: Dictionary = fd.get("move1", {})
	var m2: Dictionary = fd.get("move2", {})
	var ult: Dictionary = fd.get("ult", {})
	var kit_lbl := Label.new()
	kit_lbl.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	kit_lbl.clip_text = true
	kit_lbl.add_theme_font_size_override("font_size", 10)
	kit_lbl.add_theme_color_override("font_color", Color("#cbd5e1"))
	kit_lbl.text = "[J] %s • [K] %s • [Spc] %s" % [
		str(m1.get("name", "Basic")),
		str(m2.get("name", "Standard")),
		str(ult.get("name", "Signature")),
	]
	vb.add_child(kit_lbl)

	# Bottom quick-select buttons
	var btn_row := HBoxContainer.new()
	btn_row.add_theme_constant_override("separation", 6)
	vb.add_child(btn_row)

	var pick_you := Button.new()
	pick_you.text = "PLAY"
	pick_you.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pick_you.custom_minimum_size = Vector2(0, 22)
	pick_you.add_theme_font_size_override("font_size", 10)
	_style_button(pick_you, Color("#312e81"), Color("#6366f1"), Color("#e0e7ff"), 6)
	pick_you.pressed.connect(func() -> void:
		selected_player_id = fid
		_refresh_ui()
	)
	btn_row.add_child(pick_you)

	var pick_boss := Button.new()
	pick_boss.text = "SET BOSS"
	pick_boss.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pick_boss.custom_minimum_size = Vector2(0, 22)
	pick_boss.add_theme_font_size_override("font_size", 10)
	_style_button(pick_boss, Color("#4c0519"), Color("#f43f5e"), Color("#ffe4e6"), 6)
	pick_boss.pressed.connect(func() -> void:
		selected_boss_id = fid
		_refresh_ui()
	)
	btn_row.add_child(pick_boss)

	panel.gui_input.connect(func(ev: InputEvent) -> void:
		if ev is InputEventMouseButton:
			var mb := ev as InputEventMouseButton
			if mb.pressed and mb.button_index == MOUSE_BUTTON_LEFT:
				selected_player_id = fid
				_refresh_ui()
			elif mb.pressed and mb.button_index == MOUSE_BUTTON_RIGHT:
				selected_boss_id = fid
				_refresh_ui()
	)
	return panel

func _cycle_rival_trainer() -> void:
	var opts: Array[String] = ["auto"]
	for tid: String in GameData.trainer_order:
		opts.append(tid)
	var idx := opts.find(selected_rival_trainer)
	selected_rival_trainer = opts[(idx + 1) % opts.size()]
	_refresh_ui()

func _resolved_rival_trainer() -> String:
	if selected_rival_trainer == "auto":
		return GameData.get_auto_rival_trainer(selected_boss_id)
	return selected_rival_trainer

func _refresh_ui() -> void:
	if _res_opt != null:
		_res_opt.selected = GameData.display_res_idx
	if _mode_btn != null:
		_mode_btn.text = GameData.DISPLAY_MODE_LABELS[GameData.display_mode_idx]
	# Tier buttons
	for t_id: String in _tier_buttons.keys():
		var btn: Button = _tier_buttons[t_id]
		if t_id == selected_tier:
			_style_button(btn, Color("#059669"), Color("#34d399"), Color.WHITE, 7)
		else:
			_style_button(btn, Color("#0f172a"), Color("#1e293b"), Color("#94a3b8"), 7)

	# Player & Boss Matchup Summary
	var p_fd := GameData.get_fighter(selected_player_id)
	var b_fd := GameData.get_fighter(selected_boss_id)
	var p_tr := GameData.get_trainer(selected_player_trainer)
	var rival_tid := _resolved_rival_trainer()
	var b_tr := GameData.get_trainer(rival_tid)

	_p_trainer_tex.texture = GameData.get_trainer_texture(selected_player_trainer)
	_p_mon_tex.texture = GameData.get_fighter_portrait_texture(selected_player_id)
	_p_summary_lbl.text = "%s  +  %s (%s)" % [
		str(p_tr.get("name", "Blue")),
		str(p_fd.get("name", "Blastoise")),
		str(p_fd.get("type", "WATER")),
	]

	_b_trainer_tex.texture = GameData.get_trainer_texture(rival_tid)
	_b_mon_tex.texture = GameData.get_fighter_portrait_texture(selected_boss_id)
	_b_summary_lbl.text = "%s  +  %s (%s)" % [
		str(b_tr.get("name", "Red")),
		str(b_fd.get("name", "Charizard")),
		str(b_fd.get("type", "FIRE")),
	]
	_b_trainer_btn.text = "Rival: Auto" if selected_rival_trainer == "auto" else ("Rival: %s" % str(b_tr.get("name", "")))

	# Trainer Buff summary & card highlights
	_trainer_buff_lbl.text = "%s (%s): %s  •  %s" % [
		str(p_tr.get("name", "")),
		str(p_tr.get("title", "")),
		str(p_tr.get("team_buff", "")),
		str(p_tr.get("ace_desc", "")),
	]

	for tid: String in _trainer_cards.keys():
		var card: PanelContainer = _trainer_cards[tid]
		var tr_col := Color.html(str(GameData.get_trainer(tid).get("color", "#38bdf8")))
		if tid == selected_player_trainer:
			card.add_theme_stylebox_override("panel", _make_box(Color(tr_col.r * 0.24, tr_col.g * 0.24, tr_col.b * 0.24, 0.95), tr_col, 2, 10))
		else:
			card.add_theme_stylebox_override("panel", _make_box(Color("#0b1120"), Color("#1e293b"), 1, 10))

	# Type Filter pills highlight & Roster card filtering
	for ft: String in _type_filter_buttons.keys():
		var fbtn: Button = _type_filter_buttons[ft]
		if ft == selected_type_filter:
			var t_col := Color("#f59e0b") if ft == "ALL" else GameData.get_type_color(ft)
			_style_button(fbtn, t_col.darkened(0.35), t_col, Color.WHITE, 6)
		else:
			_style_button(fbtn, Color("#0f172a"), Color("#1e293b"), Color("#94a3b8"), 6)

	# Fighter Roster card highlights & Ace synergy tag
	var p_aces: Array = p_tr.get("aces", [])
	for fid: String in _fighter_cards.keys():
		var card: PanelContainer = _fighter_cards[fid]
		var f_type := str(GameData.get_fighter(fid).get("type", "NORMAL"))
		card.visible = (selected_type_filter == "ALL" or f_type == selected_type_filter)
		var is_p := (fid == selected_player_id)
		var is_b := (fid == selected_boss_id)
		var is_ace := p_aces.has(fid)

		if is_p and is_b:
			card.add_theme_stylebox_override("panel", _make_box(Color(0.14, 0.10, 0.20, 0.96), Color("#e879f9"), 3, 12))
		elif is_p:
			card.add_theme_stylebox_override("panel", _make_box(Color(0.09, 0.12, 0.24, 0.96), Color("#6366f1"), 3, 12))
		elif is_b:
			card.add_theme_stylebox_override("panel", _make_box(Color(0.20, 0.08, 0.12, 0.96), Color("#f43f5e"), 3, 12))
		else:
			card.add_theme_stylebox_override("panel", _make_box(Color("#0f172a"), Color("#1e293b"), 2, 12))

		var badge: Label = card.find_child("RoleBadge", true, false) as Label
		if badge != null:
			var tags: Array[String] = []
			if is_p: tags.append("★ YOUR FIGHTER")
			if is_b: tags.append("⚔ COUNCIL BOSS")
			if is_ace: tags.append("⚡ ACE SYNERGY")
			badge.text = "  •  ".join(tags) if not tags.is_empty() else "Click to select"

func _on_start_pressed() -> void:
	start_requested.emit(
		selected_player_id,
		selected_boss_id,
		selected_tier,
		selected_player_trainer,
		_resolved_rival_trainer()
	)
