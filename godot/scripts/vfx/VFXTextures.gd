extends RefCounted
class_name VFXTextures

## Procedural Crisp Pixel-Art VFX Texture Cache (Nearest-Neighbor)
## Generates cel-shaded pixel-art textures for projectiles, scrolling beams,
## splash/nova impacts, 4-frame animated organic water puddles, and cracked scorch decals.

static var _cache: Dictionary = {}

static func get_tex(key: String) -> Texture2D:
	if _cache.has(key):
		return _cache[key]
	var tex: Texture2D = null
	match key:
		"aqua_arc":       tex = _make_aqua_arc()
		"bubble_sphere":  tex = _make_bubble_sphere()
		"flame_arc":      tex = _make_flame(Color("#991b1b"), Color("#f97316"), Color("#fef08a"))
		"flame_blue":     tex = _make_flame(Color("#1d4ed8"), Color("#38bdf8"), Color("#e0f2fe"))
		"psy_needle":     tex = _make_psy_lance(false)
		"mind_lance":     tex = _make_psy_lance(true)
		"cosmic_star":    tex = _make_cosmic_star()
		"cosmic_orb":     tex = _make_cosmic_orb()
		"thunder_arc":    tex = _make_thunder_dart()
		"leaf_blade":     tex = _make_leaf_blade()
		"ice_shard":      tex = _make_ice_shard()
		"aura_sphere":    tex = _make_aura_sphere()
		"water_shuriken": tex = _make_water_shuriken(false)
		"water_shuriken_red": tex = _make_water_shuriken(true)
		"dark_slash":     tex = _make_dark_slash()
		"shadow_ball":    tex = _make_shadow_ball()
		"dragon_slash":   tex = _make_dragon_slash()
		"rock_boulder":   tex = _make_rock_boulder()
		"steel_pulse":    tex = _make_steel_pulse()
		"bug_slash":      tex = _make_bug_slash()
		"mach_ember":     tex = _make_flame(Color("#991b1b"), Color("#ef4444"), Color("#fde047"))
		"beam_water":     tex = _make_beam_strip(Color("#0369a1"), Color("#0ea5e9"), Color("#38bdf8"), Color("#f0f9ff"))
		"beam_fire":      tex = _make_beam_strip(Color("#991b1b"), Color("#ea580c"), Color("#fb923c"), Color("#fef08a"))
		"beam_fire_blue": tex = _make_beam_strip(Color("#1e3a8a"), Color("#0284c7"), Color("#38bdf8"), Color("#f0f9ff"))
		"beam_psychic":   tex = _make_beam_strip(Color("#701a75"), Color("#c026d3"), Color("#e879f9"), Color("#fdf4ff"))
		"beam_electric":  tex = _make_beam_strip(Color("#854d0e"), Color("#eab308"), Color("#fde047"), Color("#fefce8"))
		"beam_grass":     tex = _make_beam_strip(Color("#14532d"), Color("#16a34a"), Color("#4ade80"), Color("#dcfce7"))
		"beam_dragon":    tex = _make_beam_strip(Color("#065f46"), Color("#10b981"), Color("#34d399"), Color("#fef9c3"))
		"beam_steel":     tex = _make_beam_strip(Color("#334155"), Color("#64748b"), Color("#cbd5e1"), Color("#f8fafc"))
		"beam_dark":      tex = _make_beam_strip(Color("#1e1b4b"), Color("#4c1d95"), Color("#9333ea"), Color("#fde68a"))
		"beam_ghost":     tex = _make_beam_strip(Color("#3b0764"), Color("#7e22ce"), Color("#c084fc"), Color("#f3e8ff"))
		"puddle_0":       tex = _make_puddle_frame(0)
		"puddle_1":       tex = _make_puddle_frame(1)
		"puddle_2":       tex = _make_puddle_frame(2)
		"puddle_3":       tex = _make_puddle_frame(3)
		"scorch_mark":    tex = _make_scorch_mark()
		"cracked_earth":  tex = _make_cracked_earth()
		_:                tex = _make_bubble_sphere()
	_cache[key] = tex
	return tex

static func _to_tex(img: Image) -> ImageTexture:
	return ImageTexture.create_from_image(img)

static func _make_aqua_arc() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var cx := 14.0
	var cy := 16.0
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - cx
			var dy := float(y) - cy
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			# Crescent wave facing right (angle 0)
			if absf(a) <= 1.25 and r >= 6.0 and r <= 14.0:
				var edge := absf(r - 10.2) + absf(a) * 1.4
				if edge < 1.6:
					img.set_pixel(x, y, Color("#f0f9ff"))
				elif edge < 3.0:
					img.set_pixel(x, y, Color("#38bdf8"))
				elif edge < 4.2:
					img.set_pixel(x, y, Color("#0ea5e9"))
				else:
					img.set_pixel(x, y, Color("#0369a1"))
	# Shedding pixel droplets behind crescent
	for pt: Vector2i in [Vector2i(5, 11), Vector2i(6, 11), Vector2i(4, 16), Vector2i(7, 21), Vector2i(8, 21), Vector2i(9, 8)]:
		img.set_pixel(pt.x, pt.y, Color("#bae6fd"))
	return _to_tex(img)

static func _make_bubble_sphere() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 15.5
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - c
			var dy := float(y) - c
			var r := sqrt(dx * dx + dy * dy)
			if r <= 13.5:
				var swirl := sin(atan2(dy, dx) * 3.0 + r * 0.55)
				if r >= 11.4:
					img.set_pixel(x, y, Color("#0369a1"))
				elif r >= 9.0:
					img.set_pixel(x, y, Color("#0ea5e9") if swirl < 0.25 else Color("#38bdf8"))
				elif r >= 4.5:
					img.set_pixel(x, y, Color("#38bdf8") if swirl < 0.45 else Color("#bae6fd"))
				else:
					img.set_pixel(x, y, Color("#e0f2fe"))
			# Specular crescent highlight top-left
			var hx := float(x) - 11.0
			var hy := float(y) - 10.5
			if hx * hx + hy * hy <= 8.5:
				img.set_pixel(x, y, Color("#ffffff"))
	return _to_tex(img)

static func _make_flame(c_out: Color, c_mid: Color, c_in: Color) -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	for y in range(sz):
		for x in range(sz):
			var dx := (float(x) - 18.0)
			var dy := (float(y) - 16.0)
			# Teardrop fireball pointing right with flickering tail to the left
			var tail_w := 10.5 * clampf((float(x) - 2.0) / 18.0, 0.0, 1.0)
			if dx > 0.0:
				var r := sqrt(dx * dx + dy * dy)
				if r <= 10.0:
					if r <= 4.5: img.set_pixel(x, y, c_in)
					elif r <= 7.8: img.set_pixel(x, y, c_mid)
					else: img.set_pixel(x, y, c_out)
			else:
				var wave := sin(float(x) * 0.65) * 1.8
				var ay := absf(dy + wave)
				if ay <= tail_w and x >= 3:
					if ay <= tail_w * 0.35 and x >= 11: img.set_pixel(x, y, c_in)
					elif ay <= tail_w * 0.72: img.set_pixel(x, y, c_mid)
					else: img.set_pixel(x, y, c_out)
	return _to_tex(img)

static func _make_aura_sphere() -> ImageTexture:
	# 48x48 swirling azure-cobalt plasma sphere with white-hot core & crackling corona
	var sz := 48
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 23.5
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - c
			var dy := float(y) - c
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			var swirl := sin(a * 4.0 + r * 0.48)
			if r <= 22.0:
				if r <= 7.0:
					img.set_pixel(x, y, Color("#ffffff"))
				elif r <= 12.5:
					img.set_pixel(x, y, Color("#bae6fd") if swirl > -0.2 else Color("#38bdf8"))
				elif r <= 17.5:
					img.set_pixel(x, y, Color("#0284c7") if swirl < 0.15 else Color("#38bdf8"))
				elif r <= 20.5:
					if swirl > -0.35:
						img.set_pixel(x, y, Color("#1d4ed8", 0.92))
				elif swirl > 0.45:
					img.set_pixel(x, y, Color("#7dd3fc", 0.85))
	return _to_tex(img)

static func _make_water_shuriken(is_crimson: bool) -> ImageTexture:
	# 32x32 4-blade razor ninja shuriken
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 15.5
	var c_out := Color("#991b1b") if is_crimson else Color("#0369a1")
	var c_mid := Color("#ef4444") if is_crimson else Color("#38bdf8")
	var c_hi  := Color("#fecaca") if is_crimson else Color("#e0f2fe")
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - c
			var dy := float(y) - c
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			var blade := absf(cos(a * 2.0)) # 4 sharp blades
			var max_r := 4.5 + pow(blade, 2.2) * 10.5
			if r <= max_r:
				if r <= 3.0:
					img.set_pixel(x, y, Color("#ffffff"))
				elif r <= max_r * 0.58:
					img.set_pixel(x, y, c_hi)
				elif r <= max_r * 0.85:
					img.set_pixel(x, y, c_mid)
				else:
					img.set_pixel(x, y, c_out)
	return _to_tex(img)

static func _make_ice_shard() -> ImageTexture:
	# 32x32 faceted crystalline diamond spearhead pointing right
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	for y in range(sz):
		for x in range(sz):
			var dy := absf(float(y) - 15.5)
			var half_w := 0.0
			if x >= 4 and x <= 29:
				if x <= 14:
					half_w = (float(x) - 4.0) * 0.72
				else:
					half_w = (29.0 - float(x)) * 0.48
			if half_w > 0.5 and dy <= half_w:
				if dy <= half_w * 0.35 and x >= 9 and x <= 25:
					img.set_pixel(x, y, Color("#ecfeff"))
				elif dy <= half_w * 0.72:
					img.set_pixel(x, y, Color("#22d3ee"))
				else:
					img.set_pixel(x, y, Color("#0e7490"))
	return _to_tex(img)

static func _make_leaf_blade() -> ImageTexture:
	# 32x32 curved emerald razor leaf crescent pointing right
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var cx := 12.0
	var cy := 16.0
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - cx
			var dy := float(y) - cy
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			if absf(a) <= 1.35 and r >= 7.0 and r <= 15.5:
				var d := absf(r - 11.4) + absf(a) * 1.1
				if d < 1.3:
					img.set_pixel(x, y, Color("#dcfce7"))
				elif d < 2.8:
					img.set_pixel(x, y, Color("#4ade80"))
				elif d < 4.0:
					img.set_pixel(x, y, Color("#16a34a"))
				else:
					img.set_pixel(x, y, Color("#14532d"))
	return _to_tex(img)

static func _make_thunder_dart() -> ImageTexture:
	# 32x32 jagged crackling lightning dart pointing right
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	for x in range(3, 29):
		var zig := sin(float(x) * 0.55) * 4.2
		var cy := 15.5 + zig
		var thick := 3.6 if x > 14 else (2.0 + float(x) * 0.12)
		for y in range(sz):
			var dy := absf(float(y) - cy)
			if dy <= thick:
				if dy <= thick * 0.35:
					img.set_pixel(x, y, Color("#ffffff"))
				elif dy <= thick * 0.72:
					img.set_pixel(x, y, Color("#fef08a"))
				else:
					img.set_pixel(x, y, Color("#eab308"))
	return _to_tex(img)

static func _make_dark_slash() -> ImageTexture:
	# 32x32 wide curved violet-indigo shadow crescent blade pointing right
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var cx := 10.0
	var cy := 16.0
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - cx
			var dy := float(y) - cy
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			if absf(a) <= 1.30 and r >= 9.0 and r <= 17.5:
				var d := absf(r - 13.5) + absf(a) * 1.2
				if d < 1.3:
					img.set_pixel(x, y, Color("#e0e7ff"))
				elif d < 2.8:
					img.set_pixel(x, y, Color("#818cf8"))
				elif d < 4.2:
					img.set_pixel(x, y, Color("#4338ca"))
				else:
					img.set_pixel(x, y, Color("#1e1b4b"))
	return _to_tex(img)

static func _make_shadow_ball() -> ImageTexture:
	var sz := 36
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 17.5
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - c
			var dy := float(y) - c
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			var wisp := sin(a * 5.0 + r * 0.55)
			if r <= 16.0:
				if r <= 5.5:
					img.set_pixel(x, y, Color("#1e1b4b"))
				elif r <= 10.0:
					img.set_pixel(x, y, Color("#6b21a8") if wisp < 0.25 else Color("#a855f7"))
				elif r <= 13.5:
					img.set_pixel(x, y, Color("#c084fc") if wisp > 0.15 else Color("#4c1d95"))
				elif wisp > 0.35:
					img.set_pixel(x, y, Color("#e9d5ff", 0.85))
	return _to_tex(img)

static func _make_dragon_slash() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var cx := 10.0
	var cy := 16.0
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - cx
			var dy := float(y) - cy
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			if absf(a) <= 1.32 and r >= 8.0 and r <= 16.5:
				var d := absf(r - 12.4) + absf(a) * 1.15
				if d < 1.3:
					img.set_pixel(x, y, Color("#fef9c3"))
				elif d < 2.8:
					img.set_pixel(x, y, Color("#34d399"))
				elif d < 4.0:
					img.set_pixel(x, y, Color("#6366f1"))
				else:
					img.set_pixel(x, y, Color("#312e81"))
	return _to_tex(img)

static func _make_rock_boulder() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 15.5
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - c
			var dy := float(y) - c
			var a := atan2(dy, dx)
			var jag := 10.5 + 2.6 * cos(a * 5.0) + 1.4 * sin(a * 3.0)
			var r := sqrt(dx * dx + dy * dy)
			if r <= jag:
				var hi := (dx + dy) < -3.0
				if r >= jag - 2.0:
					img.set_pixel(x, y, Color("#451a03"))
				elif hi:
					img.set_pixel(x, y, Color("#fcd34d"))
				elif r <= 5.5:
					img.set_pixel(x, y, Color("#d97706"))
				else:
					img.set_pixel(x, y, Color("#92400e"))
	return _to_tex(img)

static func _make_steel_pulse() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	for y in range(sz):
		for x in range(sz):
			var dy := absf(float(y) - 15.5)
			var half_w := 0.0
			if x >= 4 and x <= 29:
				half_w = (float(x) - 4.0) * 0.65 if x <= 18 else (29.0 - float(x)) * 0.82
			if half_w > 0.5 and dy <= half_w:
				if dy <= half_w * 0.32:
					img.set_pixel(x, y, Color("#ffffff"))
				elif dy <= half_w * 0.72:
					img.set_pixel(x, y, Color("#cbd5e1"))
				else:
					img.set_pixel(x, y, Color("#475569"))
	return _to_tex(img)

static func _make_bug_slash() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var cx := 10.0
	var cy := 16.0
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - cx
			var dy := float(y) - cy
			var r := sqrt(dx * dx + dy * dy)
			var a := atan2(dy, dx)
			if absf(a) <= 1.28 and r >= 8.0 and r <= 16.0:
				var d := absf(r - 12.2) + absf(a) * 1.1
				if d < 1.3:
					img.set_pixel(x, y, Color("#ecfccb"))
				elif d < 2.8:
					img.set_pixel(x, y, Color("#a3e635"))
				elif d < 4.0:
					img.set_pixel(x, y, Color("#ef4444"))
				else:
					img.set_pixel(x, y, Color("#7f1d1d"))
	return _to_tex(img)

static func _make_psy_lance(is_large: bool) -> ImageTexture:
	var w := 40 if is_large else 32
	var h := 20 if is_large else 16
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var cy := float(h) * 0.5
	var mid_x := float(w) * 0.58
	for y in range(h):
		for x in range(w):
			var dy := absf(float(y) - cy)
			var max_y := 0.0
			if float(x) <= mid_x:
				max_y = (float(x) / mid_x) * (cy - 1.5)
			else:
				max_y = ((float(w - 1 - x)) / maxf(1.0, float(w) - mid_x)) * (cy - 1.5)
			if dy <= max_y and max_y > 0.5:
				var frac := dy / maxf(0.1, max_y)
				if frac < 0.32:
					img.set_pixel(x, y, Color("#fdf4ff"))
				elif frac < 0.68:
					img.set_pixel(x, y, Color("#e879f9"))
				else:
					img.set_pixel(x, y, Color("#86198f"))
	return _to_tex(img)

static func _make_cosmic_star() -> ImageTexture:
	var sz := 32
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 15.5
	for y in range(sz):
		for x in range(sz):
			var dx := absf(float(x) - c)
			var dy := absf(float(y) - c)
			# 4-point pixel star
			var star_d := pow(dx, 0.62) + pow(dy, 0.62)
			if star_d <= 5.6:
				if star_d <= 2.4: img.set_pixel(x, y, Color("#fff1f2"))
				elif star_d <= 4.1: img.set_pixel(x, y, Color("#fb7185"))
				else: img.set_pixel(x, y, Color("#9f1239"))
	return _to_tex(img)

static func _make_cosmic_orb() -> ImageTexture:
	var sz := 36
	var img := Image.create(sz, sz, false, Image.FORMAT_RGBA8)
	var c := 17.5
	for y in range(sz):
		for x in range(sz):
			var dx := float(x) - c
			var dy := float(y) - c
			var r := sqrt(dx * dx + dy * dy)
			var ang := atan2(dy, dx)
			var ring := absf(r - 14.0)
			if ring <= 1.6 and sin(ang * 2.0 + 0.6) > -0.2:
				img.set_pixel(x, y, Color("#fda4af"))
			elif r <= 11.5:
				var band := sin(ang * 3.0 + r * 0.7)
				if r <= 4.5: img.set_pixel(x, y, Color("#fff1f2"))
				elif r <= 8.5: img.set_pixel(x, y, Color("#fb7185") if band < 0.2 else Color("#fda4af"))
				else: img.set_pixel(x, y, Color("#881337"))
	return _to_tex(img)

static func _make_beam_strip(c_out: Color, c_mid: Color, c_hi: Color, c_core: Color) -> ImageTexture:
	# 64x32 seamlessly tileable horizontal pixel-art energy/water stream
	var w := 64
	var h := 32
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var cy := 15.5
	for y in range(h):
		for x in range(w):
			var u := (float(x) / float(w)) * TAU
			var dy := absf(float(y) - cy)
			var edge_wave := sin(u * 2.0) * 1.8 + cos(u * 4.0 + 1.1) * 1.1
			var max_r := 13.0 + edge_wave
			if dy > max_r:
				continue
			var norm := dy / maxf(1.0, max_r)
			# Chevron flow streaks along beam
			var chev := sin(u * 3.0 - dy * 0.55)
			var streak := sin(u * 2.0 + float(y) * 0.8)
			if norm < 0.24 or (norm < 0.36 and chev > 0.45):
				img.set_pixel(x, y, c_core)
			elif norm < 0.56 or (norm < 0.70 and streak > 0.35):
				img.set_pixel(x, y, c_hi)
			elif norm < 0.84:
				img.set_pixel(x, y, c_mid)
			else:
				img.set_pixel(x, y, c_out)
	return _to_tex(img)

static func _make_puddle_frame(frame_idx: int) -> ImageTexture:
	# 64x44 organic 5-lobed animated pixel-art water puddle with caustics & foam
	var w := 64
	var h := 44
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var phase := (float(frame_idx) / 4.0) * TAU
	var cx := 31.5
	var cy := 21.5
	for y in range(h):
		for x in range(w):
			var nx := (float(x) - cx) / 27.0
			var ny := (float(y) - cy) / 17.5
			var ang := atan2(ny, nx)
			# Multi-lobed organic puddle radius
			var lobe := 0.84 + 0.12 * sin(ang * 3.0 + 0.4) + 0.08 * cos(ang * 5.0 - 0.9)
			var d := sqrt(nx * nx + ny * ny) / lobe
			if d > 1.0:
				continue
			if d > 0.88:
				# Wet-stone dark navy rim + occasional white foam pixel
				var foam := sin(ang * 7.0 + phase) > 0.72
				img.set_pixel(x, y, Color("#e0f2fe", 0.82) if foam else Color("#0369a1", 0.72))
			elif d > 0.68:
				var caust := sin(float(x) * 0.32 + float(y) * 0.28 + phase)
				img.set_pixel(x, y, Color("#38bdf8", 0.70) if caust > 0.45 else Color("#0ea5e9", 0.62))
			else:
				# Animated scrolling pixel caustics & specular glint bands
				var shimmer := sin(float(x) * 0.26 - float(y) * 0.42 + phase) + cos(float(x) * 0.18 + phase)
				if shimmer > 1.25:
					img.set_pixel(x, y, Color("#f0f9ff", 0.84))
				elif shimmer > 0.45:
					img.set_pixel(x, y, Color("#7dd3fc", 0.66))
				else:
					img.set_pixel(x, y, Color("#0ea5e9", 0.56))
	return _to_tex(img)

static func _make_scorch_mark() -> ImageTexture:
	var w := 64
	var h := 44
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var cx := 31.5
	var cy := 21.5
	for y in range(h):
		for x in range(w):
			var nx := (float(x) - cx) / 26.0
			var ny := (float(y) - cy) / 17.0
			var ang := atan2(ny, nx)
			var lobe := 0.82 + 0.14 * sin(ang * 4.0 + 0.7) + 0.08 * cos(ang * 7.0)
			var d := sqrt(nx * nx + ny * ny) / lobe
			if d > 1.0:
				continue
			# Cracked molten ember veins radiating from center
			var crack := absf(sin(ang * 5.0 + d * 4.5))
			if d < 0.55 and crack < 0.14:
				img.set_pixel(x, y, Color("#fde047", 0.88) if d < 0.28 else Color("#f97316", 0.82))
			elif d < 0.75:
				img.set_pixel(x, y, Color("#292524", 0.72) if crack > 0.22 else Color("#ea580c", 0.56))
			else:
				img.set_pixel(x, y, Color("#1c1917", 0.48))
	return _to_tex(img)

static func _make_cracked_earth() -> ImageTexture:
	var w := 72
	var h := 50
	var img := Image.create(w, h, false, Image.FORMAT_RGBA8)
	var cx := 35.5
	var cy := 24.5
	for y in range(h):
		for x in range(w):
			var nx := (float(x) - cx) / 31.0
			var ny := (float(y) - cy) / 20.0
			var ang := atan2(ny, nx)
			var lobe := 0.85 + 0.12 * sin(ang * 5.0 + 0.4) + 0.08 * cos(ang * 8.0)
			var d := sqrt(nx * nx + ny * ny) / lobe
			if d > 1.0:
				continue
			var fault := absf(sin(ang * 6.0 + d * 3.8))
			if fault < 0.14 and d < 0.92:
				img.set_pixel(x, y, Color("#1c1917", 0.92))
			elif fault < 0.22 and d < 0.85:
				img.set_pixel(x, y, Color("#b45309", 0.72))
			elif d < 0.55:
				img.set_pixel(x, y, Color("#44403c", 0.56))
			else:
				img.set_pixel(x, y, Color("#292524", 0.34))
	return _to_tex(img)
