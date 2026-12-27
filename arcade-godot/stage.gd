extends Node3D

const COLORS = ["ff612f","15aa95","387def","f4b221","ae77e4","ff7595","5fae47","cf5332","6484cb","0ba3b9","e08335","8144bb","bf385f","427844","9b6243","f1d64c"]
const Scout = preload("res://scout.gd")
var chase = preload("res://chase.gd").new()
var overhead = false
var instruments = []
var arm_distance = 0.0
var race = preload("res://race.gd").new()
var rush_avatar: Callable
var avatar: Callable
var crew = preload("res://crew.gd").new()
var lock_camera = false
var camera = Camera3D.new()
var sky = WorldEnvironment.new()
var sun = DirectionalLight3D.new()
var lamp = OmniLight3D.new()
var bay_light = OmniLight3D.new()
var plating: ShaderMaterial
var trim: Node3D
var canopy: ShaderMaterial
var meshes = {}
var actors = {}
var wrist
var plane
var clouds
var props = {}
var motion = []
var level = -1
var field
var focus = Vector3.ZERO
var bearing := 0.0
var fresh = true
var zoom = 1.0
var low = false

func _ready():
    var box = BoxMesh.new()
    box.subdivide_width = 3
    box.subdivide_depth = 3
    box.subdivide_height = 3
    var data = box.get_mesh_arrays()
    for i in data[Mesh.ARRAY_VERTEX].size():
        var a = data[Mesh.ARRAY_VERTEX][i]
        var b = a.clamp(Vector3.ONE * -0.44,Vector3.ONE * 0.44)
        var normal = (a-b).normalized()
        data[Mesh.ARRAY_VERTEX][i] = b+normal*0.06
        data[Mesh.ARRAY_NORMAL][i] = normal
    var rounded = ArrayMesh.new()
    rounded.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
    var tube = CylinderMesh.new()
    tube.height = 1
    tube.radial_segments = 24
    var sphere = SphereMesh.new()
    sphere.radial_segments = 18
    sphere.rings = 12
    meshes = {"s":sphere,"b":rounded,"c":tube,"l":BoxMesh.new(),"w":BoxMesh.new(),"panel":BoxMesh.new()}
    for kind in meshes:
        var mat = StandardMaterial3D.new()
        mat.vertex_color_use_as_albedo = true
        mat.vertex_color_is_srgb = true
        mat.roughness = 0.7
        if kind == "l":
            mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
        meshes[kind].surface_set_material(0,mat)
    meshes.glass = BoxMesh.new()
    meshes.glass.material = ShaderMaterial.new()
    meshes.glass.material.shader = preload("res://porthole.gdshader")
    var visor = SphereMesh.new()
    visor.height = 1
    visor.radius = 0.5
    visor.radial_segments = 32
    visor.rings = 24
    visor.material = ShaderMaterial.new()
    visor.material.shader = preload("res://visor.gdshader")
    meshes.visor = visor
    race.geometry(meshes)
    var lake = ShaderMaterial.new()
    lake.shader = load("res://lake.gdshader")
    meshes.w.material = lake
    sky.environment = Environment.new()
    sky.environment.background_mode = Environment.BG_COLOR
    sky.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    sky.environment.ambient_light_color = Color("dfecff")
    sky.environment.ambient_light_energy = 0.64
    add_child(sky)
    add_child(camera)
    camera.current = true
    camera.fov = 48
    add_child(sun)
    sun.rotation_degrees = Vector3(-56,-48,0)
    sun.light_color = Color("fff1d0")
    sun.shadow_enabled = true
    sun.directional_shadow_max_distance = 56
    sun.light_energy = 1.55
    add_child(lamp)
    add_child(bay_light)
    bay_light.omni_range = 8.0
    lamp.omni_range = 8

func assemble(parts):
    var root = Node3D.new()
    var bins = {}
    for a in parts:
        if not bins.has(a[0]):
            bins[a[0]] = []
        bins[a[0]].append(a)
    for kind in bins:
        var multi = MultiMesh.new()
        multi.transform_format = MultiMesh.TRANSFORM_3D
        multi.use_colors = true
        multi.mesh = meshes[kind]
        multi.instance_count = bins[kind].size()
        for i in multi.instance_count:
            var a = bins[kind][i]
            var basis = Basis.from_euler(Vector3(0,a[8],a[9])) * Basis.from_scale(Vector3(a[4],a[5],a[6]))
            multi.set_instance_transform(i,Transform3D(basis,Vector3(a[1],a[2],a[3])))
            multi.set_instance_color(i,Color(a[7]))
        var mi = MultiMeshInstance3D.new()
        mi.name = kind
        mi.multimesh = multi
        root.add_child(mi)
    return root

func student(tint,own):
    var root = Node3D.new()
    var body = assemble([
        ["s",0,0.94,0,0.69,0.82,0.55,tint,0,0],
        ["b",0,1.02,0.27,0.48,0.46,0.19,"153648",0,0],
        ["b",0,1.41,0,0.81,0.68,0.69,"fff7e3",0,0],
        ["b",0,1.41,-0.322,0.68,0.37,0.15,"122d46",0,0],
        ["b",0,1.736,0,0.18,0.05,0.52,tint,0,0],
        ["s",-0.135,1.42,-0.397,0.064,0.13,0.027,"acfff8",0,0],
        ["s",0.135,1.42,-0.397,0.064,0.13,0.027,"acfff8",0,0]])
    root.add_child(body)
    var limbs = []
    for side in [-1,1]:
        var leg = assemble([["c",0,-0.22,0,0.21,0.38,0.21,"1e3544",0,0],["b",0,-0.42,-0.04,0.26,0.21,0.4,"fff5dc",0,0]])
        leg.position = Vector3(side*0.17,0.54,0)
        var arm = assemble([["s",0,-0.163,0,0.232,0.46,0.257,tint,0,0],["s",0,-0.36,0,0.226,0.21,0.217,"fff8eb",0,0]])
        arm.position = Vector3(side*0.354,1.077,0)
        body.add_child(leg)
        body.add_child(arm)
        limbs.append([leg,arm])
    var tag = Label3D.new()
    tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
    tag.font_size = 32
    tag.outline_size = 9
    tag.pixel_size = 0.006
    tag.position.y = 2.17
    tag.modulate = Color("d9ff72") if own else Color.WHITE
    root.add_child(tag)
    field.add_child(root)
    return {"node":root,"body":body,"limbs":limbs,"tag":tag}

func clear():
    if sky.environment:
        sky.environment.background_mode = Environment.BG_COLOR
        sky.environment.fog_enabled = false
    plating = null
    if field:
        field.queue_free()
        field = null
    chase.started = false
    chase.manual = 0
    chase.yaw = 0
    chase.pitch = 0
    instruments.clear()
    motion.clear()
    props.clear()
    actors.clear()
    level = -1
    fresh = true

func draw(pack,s,dt,direction):
    var me
    for p in s.players:
        if p.id == s.uid:
            me = p
    if me == null:
        return
    var space = s.game == "orbit"
    var hop = s.game == "hop"
    var moving = s.game == "move"
    var racing = s.game=="rush"
    var following = space and not overhead and s.phase=="play" and not me.waiting
    if level != s.level:
        clear()
        level = int(s.level)
        field = assemble(pack.scenes[level].parts)
        if space:
            trim = assemble(preload("res://bulkheads.gd").new().make(pack.scenes[level]))
            for part in trim.get_children():
                part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
            field.add_child(trim)
            preload("res://deck_surface.gd").thresholds(pack.scenes[level],field)
            canopy = ShaderMaterial.new()
            canopy.shader = preload("res://canopy.gdshader")
            if pack.scenes[level].has("polygons"):
                var builder = preload("res://deck_surface.gd").new()
                trim.add_child(builder.build(pack.scenes[level],true,canopy))
            plating = ShaderMaterial.new()
            plating.shader = preload("res://hull.gdshader")
            plating.set_shader_parameter("deck_field",preload("res://deck_light.gd").new().generate(pack.scenes[level]))
            if pack.scenes[level].has("polygons"):
                field.add_child(preload("res://deck_surface.gd").new().build(pack.scenes[level],false,plating))
            for batch in field.get_children():
                if batch.name in ["b","c"]:
                    batch.material_override = plating
        add_child(field)
        sky.environment.background_color = Color({"orbit":"091926","hop":"9dd8d7","move":"97c6aa","rush":"a6def5"}[s.game])
        sky.environment.ambient_light_energy = 0.34 if space else 0.47
        sun.light_energy = 0.38 if space else 0.43
        camera.projection = Camera3D.PROJECTION_ORTHOGONAL if moving or hop else Camera3D.PROJECTION_PERSPECTIVE
        lamp.visible = space
        bay_light.visible = space
        sky.environment.background_mode = Environment.BG_COLOR
        sky.environment.fog_enabled = false
        sun.rotation_degrees = Vector3(-56,-48,0)
        sun.light_color = Color("fff1d0")
        camera.fov = 53 if racing and not lock_camera else 48
        if space and pack.models.has("wrist"):
            wrist = assemble(pack.models.wrist)
            field.add_child(wrist)
            wrist.scale = Vector3.ONE*0.01
        if space and pack.has("instruments"):
            for i in pack.instruments.size():
                var panel = assemble(pack.instruments[i])
                panel.position = Vector3(pack.stations[i][1],0,pack.stations[i][2])
                field.add_child(panel)
                instruments.append(panel)
        if hop and pack.has("clouds"):
            if pack.models.has("plane"):
                plane = assemble(pack.models.plane)
                field.add_child(plane)
                plane.scale = Vector3.ONE*0.72
                for batch in plane.get_children():
                    batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
            clouds = assemble(pack.clouds)
            field.add_child(clouds)
            for batch in clouds.get_children():
                batch.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
            var background = MeshInstance3D.new()
            background.mesh = QuadMesh.new()
            background.mesh.size = Vector2(2,2)
            background.material_override = ShaderMaterial.new()
            background.material_override.shader = preload("res://hop_sky.gdshader")
            background.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
            background.extra_cull_margin = 100
            camera.add_child(background)
            field.tree_exiting.connect(background.queue_free)
        if racing:
            race.setup(self,pack)
    if racing:
        race.animate_view(motion,Time.get_ticks_msec()*0.001,level)
    var keep = {}
    for a in s.props:
        var key = a[0]
        if moving and key != "door" and not key.begins_with("m"+str(int(me.team))+"-"):
            continue
        keep[key] = true
        var pt = Vector3(a[2],a[3],a[4])
        if not props.has(key):
            var obj = assemble(pack.models[race.model(a[1],key,level) if racing else a[1]])
            obj.rotation = Vector3(0,a[8],a[9])
            field.add_child(obj)
            props[key] = obj
            obj.position = pt
        var ob = props[key]
        ob.position = pt if hop else ob.position.lerp(pt,1-exp(-dt*26))
        ob.scale = Vector3(a[5],a[6],a[7])
        if hop:
            if a[1]=="aim" or a[1]=="landing":
                ob.visible = not s.players.any(func(other):return other.has("x") and other.y<0.25 and Vector2(other.x-pt.x,other.z-pt.z).length()<0.81)
                if a[1]=="landing":
                    ob.scale = Vector3.ONE*(0.76 if s.power>=s.band[0] and s.power<=s.band[1] else 0.47)
            if a[1]=="echo":
                var pulse = 1.12+a[5]*(0.25 if s.get("padScale",1)>1 else 0.58)
                ob.scale = Vector3(pulse,0.49,pulse)
            if a[1]=="confetti":
                ob.scale = Vector3(0.54+0.6*a[5],a[6],0.54+0.6*a[7])
        if racing:
            if a[1]=="wall":
                ob.visible = pt.z<=me.get("z",0)+1.15
            race.animate(ob,key,a[1],s,dt,a[8],a[9])
        else:
            ob.rotation = Vector3(0,a[8],a[9])
    for key in props.keys():
        if not keep.has(key):
            props[key].queue_free()
            props.erase(key)
    for actor in actors.values():
        actor.node.hide()
    for p in s.players:
        if not p.has("x") or (p.out and space) or (moving and p.team != me.team):
            continue
        var point = Vector3(p.x,p.y,p.z)
        if p.id == me.id and not hop and not space and s.phase == "play" and p.pose!="down":
            point += Vector3(direction.x,0,direction.y).rotated(Vector3.UP,s.get("bearing",0.0))*0.16
        var peer = p.id!=me.id and hop
        if not actors.has(p.id):
            var color = COLORS[int(p.slot)]
            if s.game == "rush" and s.mode == 2:
                color = ["3288fe","ff783d"][int(p.team)]
            var person = race.athlete(self,pack.athlete,p,s.mode==2,p.id==me.id) if racing else crew.make(self,pack,color,p.id==me.id)
            actors[p.id] = person
            person.node.rotation.y = p.yaw
            var provider = rush_avatar if racing and rush_avatar.is_valid() else avatar
            var spec = provider.call(p) if provider.is_valid() else {}
            for attempt in 2:
                if spec.is_empty():
                    spec = crew.preset(p,s.game,color)
                var skin = preload("res://athlete_skin.gd").new()
                if skin.attach(person,pack.get("humanoid",{}),spec):
                    person.skin = skin
                    break
                spec.model.queue_free()
                spec = {}
            actors[p.id].node.position = point
        var a = actors[p.id]
        a.node.show()
        var returned = racing and a.get("respawns",0)!=p.get("respawns",0)
        a.respawns = p.get("respawns",0)
        if returned and p.id==s.uid:
            fresh = true
        a.node.position = a.node.position.lerp(point,1-exp(-dt*(31 if hop else 22))) if not returned and a.node.position.distance_to(point)<5 else point
        if hop and p.get("slide",-1)==0:
            a.node.position = a.node.position.lerp(point,1-exp(-76*dt))
        a.node.rotation.y = lerp_angle(a.node.rotation.y,p.yaw,1-exp(-dt*15) if space else min(1,dt*24))
        if racing:
            race.pose(a,p,s,dt)
            a.tag.text = p.fx if p.fx else ("▼" if p.id==me.id else p.name)
            a.tag.visible = s.phase=="play"
            continue
        if a.has("crew"):
            crew.pose(a,p,s,dt)
            var marker = hop and not peer and s.get("padScale",1)>1 and not p.fx
            a.tag.text = "▼" if marker else p.fx if p.fx else p.name
            a.tag.visible = s.phase=="play" and not peer and (marker or not hop or not p.fx.is_empty())
            if hop and a.tag.visible:
                for o in s.players:
                    if o.get("glance",false) and o.y>p.y+0.48 and Vector2(o.x-p.x,o.z-p.z).length()<1:
                        a.tag.visible = false
            continue
    if hop and s.get("padScale",1)>1:
        crew.separate(actors,s)
    var target = Vector3.ZERO
    if actors.has(me.id) and not moving:
        target = actors[me.id].node.position
        target.y = clampf(target.y*0.173,-0.16,0.4) if racing else 0
        if racing and level>=9:
            target.y = clampf(actors[me.id].node.position.y*0.79,-0.16,4.36)
    if racing and s.has("bearing"):
        bearing = float(s.bearing) if fresh else lerp_angle(bearing,float(s.bearing),1-exp(-dt*12))
        var altitude = actors[me.id].node.position.y
        target.y = me.surface+maxf(0,altitude-me.surface)*0.54 if me.surface> -10 else altitude-0.56
    if hop and s.has("target"):
        if s.has("origin"):
            target = Vector3(s.origin[0],0,s.origin[1])
        target = target.lerp(Vector3(s.target[0],0,s.target[1]),0.48)
        if s.get("padScale",1)>1:
            target.y = 0.85
    focus = focus.lerp(target,1 if fresh or (racing and target.distance_to(focus)>7) else 1-exp(-dt*(6.5 if hop else 9)))
    fresh = false
    camera.size = (21.8 if moving else 10.36)*zoom
    if space or hop:
        camera.projection = Camera3D.PROJECTION_ORTHOGONAL if hop else Camera3D.PROJECTION_PERSPECTIVE
        camera.fov = 57 if following else 48
    if space and is_instance_valid(wrist) and actors.has(me.id):
        var actor = actors[me.id].node
        var shown = s.has("console") and not me.out and s.phase=="play"
        var k = lerpf(wrist.scale.x,1 if shown else 0.001,1-exp(-dt*21))
        wrist.visible = k>0.03
        wrist.scale = Vector3.ONE*k
        wrist.position = actor.position+Vector3(0.7,1.29+0.023*sin(Time.get_ticks_msec()*0.005),-0.83).rotated(Vector3.UP,actor.rotation.y)
        wrist.rotation = Vector3(-0.33,actor.rotation.y-0.24,0.053)
    for idx in instruments.size():
        var panel = instruments[idx]
        var nearest = INF
        for actor in actors.values():
            if actor.node.visible:
                var offset = actor.node.position-panel.position
                nearest = minf(nearest,Vector2(offset.x,offset.z).length())
        panel.position.y = -1.56*(1-smoothstep(0.88,1.54,nearest))
        for kind in ["checked","warning"]:
            var marker = props.get("station"+str(idx)+kind)
            if marker:
                marker.visible = nearest>1.16
                marker.rotation.y = chase.yaw if following else 0.0
    if moving:
        camera.position = Vector3(2,27,16)
    elif hop:
        camera.position = focus+Vector3(14,16,14)
        if is_instance_valid(clouds):
            var now = Time.get_ticks_msec()/1000.0
            if is_instance_valid(plane):
                var u = fmod(now*1.68+5,26)-13
                var b = -9.55+0.38*cos(now*0.74)
                plane.position = focus+Vector3(u*0.707+b,-6.26+0.18*sin(now*2),-u*0.707+b)
                plane.rotation = Vector3(0.11*cos(now*1.7),PI/4,0.08*sin(now*2))
            clouds.rotation.y = 0
            clouds.scale = Vector3.ONE
            clouds.position = focus+Vector3(0.19*sin(now*0.41),0.13*cos(now*0.68),0)
    elif racing and s.has("bearing") and not lock_camera:
        camera.position = focus+Vector3(0,5.24,7.4).rotated(Vector3.UP,bearing)*zoom
        target = focus+Vector3(0,1.04,-2.7).rotated(Vector3.UP,bearing)
    elif racing and not lock_camera:
        camera.position = focus+(Vector3(0,6.95,9.8) if level==5 else Vector3(0,4.65 if level>=9 else 3.83,6.7))*zoom
        if level!=5:
            camera.position.y = minf(10.1 if level>=9 else 4.32,camera.position.y)
        target = focus+(Vector3(0,0,-1.8) if level==5 else Vector3(0,1.21,-2.55))
    else:
        camera.position = focus+(Vector3(0,7.83,4.55) if space else Vector3(0,5.65,8.5))*zoom
        if space:
            trim.visible = following
            canopy.set_shader_parameter("power",0.25 if s.get("alarm",-1)==1 else 1.0)
            plating.set_shader_parameter("deck_power",0.25 if s.get("alarm",-1)==1 else 1.0)
            lamp.position = focus+Vector3(-1.1,4.18,0.47)
            preload("res://deck_surface.gd").illuminate(bay_light,pack.scenes[0],focus,dt,s.get("alarm",-1)==1)
            lamp.light_color = Color("ff724e") if s.get("alarm",-1) >= 0 else Color("fff2d1")
            lamp.light_energy = 0.22 if s.get("alarm",-1) == 1 else 1.14
            var limit = 4.55*zoom
            for wall in pack.scenes[0].walls:
                var gap = wall[1]-wall[3]/2-focus.z
                if gap>0 and gap<=2.55:
                    var along = smoothstep(0,0.75,abs(focus.x-wall[0])-wall[2]/2)
                    limit = minf(limit,4.55*zoom*(0.24+0.76*maxf(along,smoothstep(0.62,2.55,gap))))
            arm_distance = lerpf(arm_distance,limit,1-exp(-15*dt)) if arm_distance>0 else limit
            camera.position.z = focus.z+arm_distance
            target = focus+Vector3(0,0.65,-0.76)
        else:
            target = focus+Vector3(0,0,-3.2)
    if following and actors.has(me.id):
        chase.draw(camera,me,s,pack,actors[me.id].node.position,zoom,dt)
    else:
        camera.look_at(focus if hop or moving else target)
    if (racing or space) and s.phase=="play":
        var labels = []
        var ids = actors.keys()
        if actors.has(me.id):
            ids.erase(me.id)
            ids.push_front(me.id)
        for id in ids:
            var tag = actors[id].tag
            if not actors[id].node.visible or camera.is_position_behind(tag.global_position):
                tag.visible = false
                continue
            var screen = camera.unproject_position(tag.global_position)
            if id!=me.id:
                tag.visible = screen.y>82
                for other in labels:
                    if abs(screen.x-other.x)<78 and abs(screen.y-other.y)<26:
                        tag.visible = false
            if tag.visible:
                labels.append(screen)
