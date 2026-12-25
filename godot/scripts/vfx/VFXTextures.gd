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
		"thunder_arc":    tex = _make_flame(Color("#a16207"), Color("#facc15"), Color("#fef9c3"))
		"leaf_blade":     tex = _make_flame(Color("#14532d"), Color("#22c55e"), Color("#dcfce7"))
		"beam_water":     tex = _make_beam_strip(Color("#0369a1"), Color("#0ea5e9"), Color("#38bdf8"), Color("#f0f9ff"))
		"beam_fire":      tex = _make_beam_strip(Color("#991b1b"), Color("#ea580c"), Color("#fb923c"), Color("#fef08a"))
		"beam_fire_blue": tex = _make_beam_strip(Color("#1e3a8a"), Color("#0284c7"), Color("#38bdf8"), Color("#f0f9ff"))
		"beam_psychic":   tex = _make_beam_strip(Color("#701a75"), Color("#c026d3"), Color("#e879f9"), Color("#fdf4ff"))
		"beam_electric":  tex = _make_beam_strip(Color("#854d0e"), Color("#eab308"), Color("#fde047"), Color("#fefce8"))
		"beam_grass":     tex = _make_beam_strip(Color("#14532d"), Color("#16a34a"), Color("#4ade80"), Color("#dcfce7"))
		"puddle_0":       tex = _make_puddle_frame(0)
		"puddle_1":       tex = _make_puddle_frame(1)
		"puddle_2":       tex = _make_puddle_frame(2)
		"puddle_3":       tex = _make_puddle_frame(3)
		"scorch_mark":    tex = _make_scorch_mark()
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
