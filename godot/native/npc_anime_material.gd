extends RefCounted

const BASE_SHADER := preload("bright_anime.gdshader")
const SAVED := &"dku_bright_anime_originals"
static var _variants: Dictionary = {}

static func _shader_for(cull: int, alpha: int) -> Shader:
	var key := Vector2i(cull, alpha)
	if _variants.has(key):
		return _variants[key]
	var cull_name := "cull_back"
	if cull == BaseMaterial3D.CULL_FRONT:
		cull_name = "cull_front"
	elif cull == BaseMaterial3D.CULL_DISABLED:
		cull_name = "cull_disabled"
	var alpha_code := ""
	if alpha == 1:
		alpha_code = "if (base.a < alpha_cutoff) { discard; }"
	elif alpha == 2:
		alpha_code = "ALPHA = base.a;"
	var result := Shader.new()
	result.code = BASE_SHADER.code.replace("cull_back", cull_name).replace("// ALPHA_MODE_SLOT", alpha_code)
	_variants[key] = result
	return result

static func _convert(original: Material, look: Dictionary) -> ShaderMaterial:
	var src := original as BaseMaterial3D
	var alpha := 0
	var cull := BaseMaterial3D.CULL_BACK
	if src != null:
		cull = src.cull_mode
		if src.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR or src.transparency == BaseMaterial3D.TRANSPARENCY_ALPHA_HASH:
			alpha = 1
		elif src.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED:
			alpha = 2
	var result := ShaderMaterial.new()
	result.shader = _shader_for(cull, alpha)
	if src != null:
		result.set_shader_parameter("base_map", src.albedo_texture)
		result.set_shader_parameter("base_tint", src.albedo_color)
		result.set_shader_parameter("use_vertex_color", src.vertex_color_use_as_albedo)
		result.set_shader_parameter("uv_scale", Vector2(src.uv1_scale.x, src.uv1_scale.y))
		result.set_shader_parameter("uv_offset", Vector2(src.uv1_offset.x, src.uv1_offset.y))
		result.set_shader_parameter("alpha_cutoff", src.alpha_scissor_threshold)
		result.render_priority = src.render_priority
	for param in [&"shadow_floor", &"mid_level", &"lit_level", &"band_softness"]:
		if look.has(param):
			result.set_shader_parameter(param, look[param])
	return result

static func _converted(original: Material, cache: Dictionary, look: Dictionary) -> ShaderMaterial:
	var key := original.get_instance_id() if original != null else 0
	if not cache.has(key):
		cache[key] = _convert(original, look)
	return cache[key]

static func _mesh_nodes(actor: Node) -> Array[Node]:
	var meshes: Array[Node] = actor.find_children("*", "MeshInstance3D", true, false)
	if actor is MeshInstance3D:
		meshes.push_front(actor)
	return meshes

static func apply(actor: Node, look: Dictionary = {}) -> int:
	var count := 0
	var cache: Dictionary = {}
	for node in _mesh_nodes(actor):
		var part := node as MeshInstance3D
		if part.mesh == null:
			continue
		if not part.has_meta(SAVED):
			var originals: Array[Material] = []
			for surface in range(part.mesh.get_surface_count()):
				originals.append(part.get_surface_override_material(surface))
			part.set_meta(SAVED, {"whole": part.material_override, "surfaces": originals})
		var saved: Dictionary = part.get_meta(SAVED)
		var whole: Material = saved["whole"]
		if whole != null:
			if whole is BaseMaterial3D:
				part.material_override = _converted(whole, cache, look)
				count += 1
			continue
		for surface in range(part.mesh.get_surface_count()):
			var source: Material = saved["surfaces"][surface]
			if source == null:
				source = part.mesh.surface_get_material(surface)
			if source == null or source is BaseMaterial3D:
				part.set_surface_override_material(surface, _converted(source, cache, look))
				count += 1
	return count

static func restore(actor: Node) -> void:
	for node in _mesh_nodes(actor):
		var part := node as MeshInstance3D
		if not part.has_meta(SAVED):
			continue
		var saved: Dictionary = part.get_meta(SAVED)
		part.material_override = saved["whole"]
		if part.mesh != null:
			var count: int = mini(part.mesh.get_surface_count(), saved["surfaces"].size())
			for surface in range(count):
				part.set_surface_override_material(surface, saved["surfaces"][surface])
		part.remove_meta(SAVED)
