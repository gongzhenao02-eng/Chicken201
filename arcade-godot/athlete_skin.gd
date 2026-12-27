extends RefCounted

var skel: Skeleton3D
var links = []
var bones = {}
var origin: Transform3D
var base: float
var wrapper: Node3D
var neutral: float
var soles = []
var footprints: MultiMesh

func local_frame(node,ancestor):
    var transform = Transform3D.IDENTITY
    while node!=ancestor:
        transform = node.transform*transform
        node = node.get_parent()
    return transform

func rest_position(id):
    return origin*skel.get_bone_global_rest(id).origin

func attach(actor,names,spec):
    skel = spec.skeleton
    var model = spec.model
    var mapping = spec.get("map",{})
    var normalized = {}
    var regex = RegEx.new()
    regex.compile("[^a-z0-9]")
    for i in skel.get_bone_count():
        var key = skel.get_bone_name(i).to_lower().split(":")[-1].trim_prefix("mixamorig")
        normalized[regex.sub(key,"",true)] = i
    for key in (names if not names.is_empty() else mapping):
        var id = -1
        if mapping.has(key):
            id = skel.find_bone(mapping[key])
        else:
            for alias in names[key]:
                if normalized.has(alias):
                    id = normalized[alias]
                    break
        if id<0 and key in ["spine","chest","neck"]:
            continue
        if id<0 or id in bones.values():
            push_warning("Unsupported humanoid bone "+key)
            return false
        bones[key] = id
    wrapper = Node3D.new()
    wrapper.rotation.y = spec.get("yaw",0.0)
    wrapper.add_child(model)
    origin = local_frame(skel,null)
    var pelvis = rest_position(bones.hips)
    var sole = spec.get("sole",0.0)
    var span = rest_position(bones.head).y-sole
    var height = spec.get("height",1.96)
    if span<=0 or pelvis.y<=sole or height<=0:
        wrapper.remove_child(model)
        wrapper.free()
        return false
    var ratio = height*0.88/span
    wrapper.scale = Vector3.ONE*ratio
    wrapper.position = -Vector3(pelvis.x,sole,pelvis.z)*ratio
    base = (pelvis.y-sole)*ratio
    var sources = {"hips":actor.pivot,"spine":actor.body,"chest":actor.body,"neck":actor.hat,"head":actor.hat}
    var targets = {}
    if actor.has("crew") and actor.pack.id=="orbit":
        var shade = MultiMeshInstance3D.new()
        footprints = MultiMesh.new()
        footprints.transform_format = MultiMesh.TRANSFORM_3D
        footprints.mesh = PlaneMesh.new()
        footprints.mesh.size = Vector2(0.38,0.56)
        footprints.instance_count = 2
        shade.multimesh = footprints
        shade.material_override = ShaderMaterial.new()
        shade.material_override.shader = preload("res://contact.gdshader")
        shade.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        actor.node.add_child(shade)
    for limb in actor.limbs:
        var prefix = "left" if limb.side<0 else "right"
        for segment in [["UpperArm",limb.arm,"LowerArm"],["LowerArm",limb.hand,"Hand"],["Hand",limb.hand,""],["UpperLeg",limb.thigh,"LowerLeg"],["LowerLeg",limb.shin,"Foot"],["Foot",limb.shoe,""]]:
            sources[prefix+segment[0]] = segment[1]
            if segment[2]!="":
                targets[prefix+segment[0]] = prefix+segment[2]
    for key in bones:
        var id = bones[key]
        var bind = (origin*skel.get_bone_global_rest(id)).basis.orthonormalized()
        if targets.has(key):
            var dir = rest_position(bones[targets[key]])-rest_position(id)
            if dir.length_squared()<0.000000000001:
                wrapper.remove_child(model)
                wrapper.free()
                return false
            bind = Basis(Quaternion(dir.normalized(),Vector3.DOWN))*bind
        var depth = 0
        var parent = skel.get_bone_parent(id)
        while parent>=0:
            depth += 1
            parent = skel.get_bone_parent(parent)
        links.append([depth,id,sources[key],bind])
    links.sort_custom(func(a,b):return a[0]<b[0])
    origin = local_frame(skel,null)
    neutral = wrapper.position.y
    soles = spec.get("soles",[])
    if actor.has("crew"):
        for l in actor.limbs:
            var side = "left" if l.side<0 else "right"
            var knee = rest_position(bones[side+"LowerLeg"])
            l.femur = knee.distance_to(rest_position(bones[side+"UpperLeg"]))
            l.tibia = knee.distance_to(rest_position(bones[side+"Foot"]))
            l.elbow = bones[side+"LowerArm"]
    actor.node.add_child(wrapper)
    actor.pivot.visible = actor.has("crew")
    return true

# Check raised details under each skinned point, including the curved
# lip of the coffee cup and the pin of the clock.
func local_level(tops,point):
    var level = 0.0
    var xz = Vector2(point.x,point.z)
    for top in tops:
        if top[0]<=level:
            continue
        var uv: Vector2 = top[2]*xz
        if maxf(absf(uv.x),absf(uv.y))>0.5:
            continue
        match top[1]:
            "b":
                level = top[0]
            "c":
                if uv.length_squared()<=0.25:
                    level = top[0]
            "t","s":
                var square = 0.032*0.032-pow(uv.length()-0.468,2) if top[1]=="t" else 0.25-uv.length_squared()
                if square>0:
                    level = maxf(level,top[3]+top[4]*sqrt(square))
    return level

func animate(actor):
    var target = actor.pivot.position
    target.y += (base-0.625)*smoothstep(0.2,0.98,actor.pivot.basis.y.normalized().y)
    for link in links:
        var id = link[1]
        var parent = skel.get_bone_parent(id)
        var transform = origin
        if parent>=0:
            transform = transform*skel.get_bone_global_pose(parent)
        if id==bones.hips:
            skel.set_bone_pose_position(id,transform.affine_inverse()*target)
        var src = Basis.IDENTITY
        var source = link[2]
        while source!=actor.node:
            src = Basis(source.quaternion)*src
            source = source.get_parent()
        var local = transform.basis.orthonormalized().inverse()*src*link[3]
        skel.set_bone_pose_rotation(id,local.orthonormalized().get_rotation_quaternion())
    if not actor.has("crew"):
        return
    var correction = actor.surface
    if not soles.is_empty() and actor.plant>0:
        var palette = []
        for entry in soles[0]:
            palette.append(origin*skel.get_bone_global_pose(entry[0])*entry[1])
        var bottom = INF
        var lowest = INF
        var active = not actor.tops.is_empty()
        var frame = actor.node.transform
        for point in soles[1]:
            var sample = Vector3.ZERO
            for term in point[1]:
                sample += term[1]*(palette[term[0]]*point[0])
            lowest = minf(lowest,sample.y)
            if sample.y-actor.surface<bottom:
                var level = local_level(actor.tops,frame*sample) if active else 0.0
                bottom = minf(bottom,sample.y-level)
        if bottom!=INF:
            if active:
                actor.surface = lowest-bottom
                correction = 0.0
            correction += actor.plant*(actor.lift+0.0015-bottom)
    wrapper.position.y = neutral+correction
    actor.pivot.position.y += correction
    for l in actor.limbs:
        if footprints:
            var id = bones.leftFoot if l.side<0 else bones.rightFoot
            var ankle = (origin*skel.get_bone_global_pose(id)).origin+Vector3.UP*correction
            var weight = maxf(0.001,1-smoothstep(0.105,0.285,ankle.y-actor.surface))
            var pos = Vector3(ankle.x,actor.surface+0.005,ankle.z-0.058)
            footprints.set_instance_transform(0 if l.side<0 else 1,Transform3D(Basis.from_scale(Vector3(weight,1,weight)),pos))
        if l.has("cuff"):
            var elbow = (origin*skel.get_bone_global_pose(l.elbow)).origin+Vector3.UP*correction
            l.hand.position = local_frame(l.arm,actor.node).affine_inverse()*elbow
