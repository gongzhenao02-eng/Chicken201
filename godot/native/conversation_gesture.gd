extends SkeletonModifier3D

const FADE_MS := 170.0
var enabled := true
var _actor: Node3D
var _forward_yaw := PI * 0.5
var _library: Dictionary = {}
var _cue := ""
var _started := 0
var _fade_at := 0
var _previous: Dictionary = {}
var _last: Dictionary = {}
var _engaged := false
var _voice := false
var _wrist_max := deg_to_rad(26.0)

func configure(data: Dictionary, actor: Node3D = null, native_yaw: float = PI * 0.5) -> bool:
	if data.get("version") != 1 or data.get("space") != "actor-front-positive-z" or not (data.get("gestures") is Dictionary):
		return false
	_library = data["gestures"]
	_wrist_max = deg_to_rad(clampf(float(data.get("wristFlexDegrees",26.0)),15.0,40.0))
	_actor = actor
	_forward_yaw = native_yaw
	return true

func begin(intent: String) -> bool:
	if intent not in ["greet", "guide", "info", "reminder"]:
		return false
	_engaged = true
	_voice = false
	return cue(intent)

func speaking(is_speaking: bool) -> void:
	_voice = is_speaking
	if _cue in ["greet", "guide", "info", "reminder"]:
		return
	if _voice:
		_engaged = true
		cue("talk")
	elif _engaged:
		cue("listen")

func cue(cue_id: String) -> bool:
	if not _library.has(cue_id):
		return false
	_previous = _last.duplicate()
	_cue = cue_id
	_started = Time.get_ticks_msec()
	_fade_at = _started
	return true

func clear() -> void:
	_engaged = false
	_voice = false
	_previous = _last.duplicate()
	_cue = ""
	_fade_at = Time.get_ticks_msec()

func _sample(keys: Array, seconds: float) -> Vector3:
	if keys.is_empty():
		return Vector3.ZERO
	var first: Array = keys[0]
	var left := Vector3(first[1], first[2], first[3])
	var lt: float = first[0]
	for i in range(1, keys.size()):
		var next: Array = keys[i]
		var rt: float = next[0]
		var right := Vector3(next[1], next[2], next[3])
		if seconds <= rt:
			var s := clampf((seconds - lt) / maxf(rt - lt, 0.0001), 0.0, 1.0)
			return left.lerp(right, s * s * (3.0 - 2.0 * s))
		lt = rt
		left = right
	return left

func _process_modification() -> void:
	if not enabled:
		return
	var skel := get_skeleton()
	if skel == null:
		return
	var actor_basis := _actor.global_transform.basis if is_instance_valid(_actor) else skel.global_transform.basis
	var facing := actor_basis.orthonormalized().get_rotation_quaternion() * Quaternion(Vector3.UP, _forward_yaw)
	var arm := skel.find_bone("R_Upperarm")
	var hip := skel.find_bone("Hip")
	var mirror := 1.0
	if arm >= 0 and hip >= 0:
		var rest_vector := skel.get_bone_global_rest(arm).origin - skel.get_bone_global_rest(hip).origin
		if (facing.inverse() * (skel.global_transform.basis * rest_vector)).x > 0.0:
			mirror = -1.0
	var now := Time.get_ticks_msec()
	var target: Dictionary = {}
	if _library.has(_cue):
		var g: Dictionary = _library[_cue]
		var duration: float = g.get("duration", 0.0)
		var elapsed := (now - _started) * 0.001
		if duration > 0.0 and (g.get("loop", false) or elapsed <= duration):
			var phase := fposmod(elapsed, duration) if g.get("loop", false) else elapsed
			for joint in g.get("keys", {}):
				var i := skel.find_bone(joint)
				if i < 0:
					continue
				var v := _sample(g["keys"][joint], phase) * (PI / 180.0)
				if joint.begins_with("R_") or joint.begins_with("L_"):
					v.y *= mirror
					v.z *= mirror
				target[i] = Basis.from_euler(v, EULER_ORDER_XYZ).get_rotation_quaternion()
		elif _engaged:
			cue("talk" if _voice else "listen")
		else:
			clear()
	var fade := clampf((now - _fade_at) / FADE_MS, 0.0, 1.0)
	var joint_ids: Array = target.keys()
	if fade < 1.0:
		for i in _previous:
			if not joint_ids.has(i):
				joint_ids.append(i)
	else:
		_previous.clear()
	joint_ids.sort()
	_last.clear()
	for i in joint_ids:
		var parent := skel.get_bone_parent(i)
		var frame := skel.global_transform.basis
		if parent >= 0:
			frame *= skel.get_bone_global_pose(parent).basis
		var original: Quaternion = _previous.get(i, Quaternion.IDENTITY)
		var next: Quaternion = target.get(i, Quaternion.IDENTITY)
		var delta := original.slerp(next, fade)
		_last[i] = delta
		var basis := frame.orthonormalized().get_rotation_quaternion().inverse() * facing
		var local_delta := basis * delta * basis.inverse()
		skel.set_bone_pose_rotation(i, (local_delta * skel.get_bone_pose_rotation(i)).normalized())

	if _cue in ["greet", "guide", "info", "reminder", "talk"]:
		_align_wrist(skel, "R")
		_align_wrist(skel, "L")

func _align_wrist(skel: Skeleton3D, side: String) -> void:
	var hand := skel.find_bone(side + "_Hand")
	var elbow := skel.find_bone(side + "_Forearm")
	var knuckle_a := skel.find_bone(side + "_Index1")
	var knuckle_b := skel.find_bone(side + "_Ring1")
	if mini(mini(hand, elbow), mini(knuckle_a, knuckle_b)) < 0:
		return
	var h := skel.get_bone_global_pose(hand).origin
	var arm_axis := (h - skel.get_bone_global_pose(elbow).origin).normalized()
	var palm_axis := ((skel.get_bone_global_pose(knuckle_a).origin + skel.get_bone_global_pose(knuckle_b).origin) * 0.5 - h).normalized()
	var angle := palm_axis.angle_to(arm_axis)
	if angle <= _wrist_max or is_zero_approx(palm_axis.length_squared()) or is_zero_approx(arm_axis.length_squared()):
		return
	var correction := Quaternion.IDENTITY.slerp(Quaternion(palm_axis, arm_axis), 1.0 - _wrist_max / angle)
	var parent_rotation := skel.get_bone_global_pose(skel.get_bone_parent(hand)).basis.orthonormalized().get_rotation_quaternion()
	var local := parent_rotation.inverse() * correction * parent_rotation
	skel.set_bone_pose_rotation(hand, (local * skel.get_bone_pose_rotation(hand)).normalized())
