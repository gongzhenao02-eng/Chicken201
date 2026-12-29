extends RefCounted
## Consumes one NPC record validated/exported by Director. No references to live scenes.

var _profile: Dictionary = {}
var _conversations: Dictionary = {}
var _open: Dictionary = {}
var _node_id := ""
var _lang := "en"
var _mode := "stay"
var _home := Vector3.ZERO
var _preview_position := Vector3.ZERO
var _route: Array[Vector3] = []
var _cursor := 0
var _goal: Variant
var _pause := 1.0
var _wait := 0.0
var _radius := 3.0
var _speed := 1.15
var _loop := true
var _rng := RandomNumberGenerator.new()

static func _point(raw: Variant) -> Variant:
	if not raw is Array or raw.size() != 3:
		return null
	for n in raw:
		if not (n is float or n is int) or not is_finite(float(n)):
			return null
	return Vector3(float(raw[0]), float(raw[1]), float(raw[2]))

static func _num(raw: Variant, fallback: float, minimum: float, maximum: float) -> float:
	if not (raw is float or raw is int) or not is_finite(float(raw)):
		return fallback
	return clampf(float(raw), minimum, maximum)

static func _text(raw: Variant, locale: String) -> String:
	if raw is String:
		return raw
	if raw is Dictionary:
		var main := str(raw.get(locale, ""))
		return main if not main.is_empty() else str(raw.get("zh" if locale == "en" else "en", ""))
	return ""

func configure(profile: Dictionary, seed: int = 1) -> bool:
	if not profile.get("id") is String or str(profile["id"]).is_empty():
		return false
	var parsed: Dictionary = {}
	var branches: Variant = profile.get("conversations", [])
	if not branches is Array:
		return false
	for b in branches:
		if not b is Dictionary or not b.get("id") is String or not b.get("nodes") is Array:
			return false
		var bid := str(b["id"])
		if bid.is_empty() or parsed.has(bid):
			return false
		var table: Dictionary = {}
		for node in b["nodes"]:
			if not node is Dictionary or not node.get("id") is String or not node.get("choices", []) is Array:
				return false
			var nid := str(node["id"])
			if nid.is_empty() or table.has(nid):
				return false
			table[nid] = node.duplicate(true)
		if not table.has(b.get("start", "")):
			return false
		for node in table.values():
			for choice in node.get("choices", []):
				if not choice is Dictionary or not choice.has("next"):
					return false
				if choice["next"] != null and (not choice["next"] is String or not table.has(choice["next"])):
					return false
		parsed[bid] = {"id": bid, "start": b["start"], "title": b.get("title", {}), "table": table}
	var movement: Variant = profile.get("movement", {})
	if not movement is Dictionary:
		return false
	var mode := str(movement.get("mode", "stay"))
	var home: Variant = _point(movement.get("home", [0, 0, 0]))
	var points: Variant = movement.get("waypoints", [])
	if not mode in ["stay", "roam", "wander"] or home == null or not points is Array:
		return false
	var route: Array[Vector3] = []
	var previous: Vector3 = home
	for raw in points:
		var pt: Variant = _point(raw)
		if pt == null:
			return false
		if previous.distance_to(pt) > 0.01:
			route.append(pt)
		previous = pt
	if (mode == "roam" and route.is_empty()) or (mode != "roam" and not route.is_empty()):
		return false
	_profile = profile.duplicate(true)
	_conversations = parsed
	close()
	_mode = mode
	_home = home
	_preview_position = home
	_loop = bool(movement.get("loop", true))
	_route = route
	if _mode == "roam" and _loop and _route.back().distance_to(_home) > 0.01:
		_route.append(_home)
	_cursor = 0
	_goal = null
	_pause = _num(movement.get("pause"), 1.0, 0.0, 60.0)
	_wait = _pause
	_radius = _num(movement.get("radius"), 3.0, 0.25, 50.0)
	_speed = _num(movement.get("speed"), 1.15, 0.1, 6.0)
	_rng.seed = seed
	return true

func start(id: String, locale: String = "en") -> Dictionary:
	if not _conversations.has(id):
		return {}
	_open = _conversations[id]
	_node_id = _open["start"]
	_lang = "zh" if locale == "zh" else "en"
	return current()

func set_locale(locale: String) -> void:
	_lang = "zh" if locale == "zh" else "en"

func current() -> Dictionary:
	if _open.is_empty():
		return {}
	var node: Dictionary = _open["table"][_node_id]
	var labels: Array[String] = []
	for ch in node.get("choices", []):
		labels.append(_text(ch.get("label", {}), _lang))
	return {"conversation": _open["id"], "node": _node_id, "title": _text(_open["title"], _lang), "speaker": _text(_profile.get("name"), _lang), "say": _text(node.get("say"), _lang), "hint": _text(node.get("hint"), _lang), "gesture": str(node.get("gesture", "info")), "choices": labels, "terminal": labels.is_empty()}

func choose(index: int) -> Dictionary:
	if _open.is_empty():
		return {}
	var options: Array = _open["table"][_node_id].get("choices", [])
	if index < 0 or index >= options.size():
		return current()
	var next: Variant = options[index]["next"]
	if next == null:
		close()
		return {}
	_node_id = next
	return current()

func close() -> void:
	_open = {}
	_node_id = ""

func home_position() -> Vector3:
	return _home

func movement_speed() -> float:
	return _speed

func movement_target() -> Variant:
	return _goal if _open.is_empty() else null

func advance_clock(delta: float) -> void:
	if not _open.is_empty() or not is_finite(delta) or delta < 0.0:
		return
	_wait = maxf(0.0, _wait - delta)
	if _wait > 0.0 or _goal != null:
		return
	if _mode == "roam" and not _route.is_empty():
		if _cursor >= _route.size():
			if not _loop:
				return
			_cursor = 0
		_goal = _route[_cursor]
		_cursor += 1
	elif _mode == "wander":
		var angle := _rng.randf_range(0.0, TAU)
		var radius := _radius * (0.42 + 0.58 * sqrt(_rng.randf()))
		_goal = _home + Vector3(cos(angle) * radius, 0.0, sin(angle) * radius)

## Call only when the host's navigation completes, not when the target is assigned.
func arrived(actual_position: Vector3) -> bool:
	if _goal == null or not _open.is_empty() or not actual_position.is_finite():
		return false
	_preview_position = actual_position
	_goal = null
	_wait = _pause
	return true

## For isolated preview only. The campus host must use its navmesh, not this method.
func tick_preview(delta: float) -> Vector3:
	if not is_finite(delta) or delta < 0.0:
		return _preview_position
	var dt := minf(delta, 0.25)
	var usable := maxf(0.0, dt - _wait) if _goal == null else dt
	advance_clock(dt)
	var target: Variant = movement_target()
	if target is Vector3:
		_preview_position = _preview_position.move_toward(target, usable * _speed)
		if _preview_position.is_equal_approx(target):
			arrived(_preview_position)
	return _preview_position
