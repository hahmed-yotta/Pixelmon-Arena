shader_type canvas_item;

uniform float scroll_speed = 4.6;
uniform float alpha_mult = 1.0;

void fragment() {
	vec2 uv = UV;
	// Subtle pixel-stepped vertical wave along the beam length
	float wave = sin(uv.x * 18.0 - TIME * 16.0) * 0.035;
	uv.y = clamp(uv.y + wave, 0.0, 1.0);
	uv.x = fract(uv.x * 3.5 - TIME * scroll_speed);
	vec4 col = texture(TEXTURE, uv);
	col.a *= alpha_mult;
	COLOR = col;
}
