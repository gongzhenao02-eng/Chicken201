shader_type spatial;
render_mode cull_back, ambient_light_disabled, specular_disabled, diffuse_lambert;

uniform sampler2D base_map : source_color, hint_default_white, filter_linear_mipmap, repeat_enable;
uniform vec4 base_tint : source_color = vec4(1.0);
uniform bool use_vertex_color = false;
uniform vec2 uv_scale = vec2(1.0);
uniform vec2 uv_offset = vec2(0.0);
uniform float alpha_cutoff : hint_range(0.0, 1.0) = 0.5;
uniform float shadow_floor : hint_range(0.0, 1.0) = 0.66;
uniform float mid_level : hint_range(0.0, 1.0) = 0.19;
uniform float lit_level : hint_range(0.0, 1.0) = 0.33;
uniform float band_softness : hint_range(0.01, 0.15) = 0.045;

void fragment() {
  vec4 base = texture(base_map, UV * uv_scale + uv_offset) * base_tint;
  if (use_vertex_color) { base *= COLOR; }
  // ALPHA_MODE_SLOT
  ALBEDO = base.rgb;
  ROUGHNESS = 1.0;
  EMISSION = base.rgb * shadow_floor;
}

void light() {
  float n = clamp(dot(NORMAL, LIGHT), 0.0, 1.0);
  float mid = smoothstep(0.27 - band_softness, 0.27 + band_softness, n);
  float bright = smoothstep(0.65 - band_softness, 0.65 + band_softness, n);
  float light_band = mid * mid_level + bright * (lit_level - mid_level);
  DIFFUSE_LIGHT += light_band * ATTENUATION * LIGHT_COLOR / PI;
}
