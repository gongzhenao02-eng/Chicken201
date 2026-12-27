extends RefCounted

const COLORS = ["fa3052","00caa9","3370ff","ffb718","875deb","fa48a8","82cb2c","ff6520","495ad0","20c7d5","f49228","7951b1","dc347b","18a276","bc628f","cebd26"]

func rotated(mesh,axis):
    var data = mesh.get_mesh_arrays()
    var turn = Basis(axis,PI/2)
    for k in [Mesh.ARRAY_VERTEX, Mesh.ARRAY_NORMAL]:
        for i in data[k].size():
            data[k][i] = turn * data[k][i]
    data[Mesh.ARRAY_TANGENT] = null
    var result = ArrayMesh.new()
    result.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data)
    return result

func geometry(meshes):
    var loop = TorusMesh.new()
    loop.inner_radius = 0.436
    loop.outer_radius = 0.5
    loop.rings = 40
    loop.ring_segments = 8
    meshes.t = loop
    meshes.a = rotated(loop,Vector3.RIGHT)
    meshes.x = rotated(meshes.c,Vector3.BACK)
    meshes.v = meshes.b.duplicate()
    meshes.f = meshes.b.duplicate()
    var helmet = SphereMesh.new()
    helmet.radial_segments = 36
    helmet.rings = 24
    meshes.helmet = helmet
    for kind in ["v","f","x","a","t","helmet"]:
        var mat = ShaderMaterial.new()
        mat.shader = preload("res://athletics.gdshader")
        mat.set_shader_parameter("flooring",kind=="f")
        mat.set_shader_parameter("helmet",kind=="helmet")
        meshes[kind].surface_set_material(0,mat)

func setup(stage,pack):
    var backdrop = stage.assemble([["w",0,-2.45,-52,410,0.5,410,"40c5e3",0,0]] if stage.level>=15 else pack.expertVista if stage.level>=9 else pack.vista)
    for part in backdrop.get_children():
        part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    stage.field.add_child(backdrop)
    for group in ([] if stage.level>=9 else pack.motion):
        var batch = stage.assemble(group)
        for part in batch.get_children():
            part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        stage.field.add_child(batch)
        stage.motion.append(batch)
    if stage.level!=5:
        if stage.level<15:
            stage.field.add_child(stage.assemble(pack.expertLanes if stage.level>=9 else pack.lanes))
        if stage.level>=9:
            for pos in pack.scenes[stage.level].placements:
                var kit = stage.assemble(pack.scenes[int(pack.scenes[stage.level].get("district",stage.level))].marker)
                kit.position = Vector3(pos[0],pos[1],pos[2])
                kit.rotation.y = pos[3]
                kit.scale = Vector3.ONE*pos[4]
                for part in kit.get_children():
                    part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
                stage.field.add_child(kit)
        for z in ([] if stage.level>=9 else [-18,-42,-72,-96]):
            for side in [-1,1]:
                var wheel = stage.assemble(pack.scenes[stage.level].marker)
                stage.field.add_child(wheel)
                wheel.position = Vector3(side*8.4,4.46,z+0.6)
                stage.motion.append(wheel)
    var env = stage.sky.environment
    env.background_mode = Environment.BG_SKY
    env.sky = Sky.new()
    var sky = ProceduralSkyMaterial.new()
    var palette = pack.scenes[stage.level].theme
    sky.sky_horizon_color = Color(palette[1])
    sky.sky_top_color = Color(palette[0])
    var lake = stage.meshes.w.material
    lake.set_shader_parameter("deep",Color(palette[3]))
    lake.set_shader_parameter("shoal",Color(palette[4]))
    stage.sun.light_color = Color("fff8ef").lerp(Color(palette[2]),0.28)
    sky.sky_curve = 0.135
    sky.ground_horizon_color = sky.sky_horizon_color
    env.sky.sky_material = sky
    env.ambient_light_energy = 0.52
    env.fog_enabled = true
    env.fog_light_color = Color(palette[1])
    env.fog_density = 0.0045
    env.fog_sky_affect = 0.0
    stage.sun.rotation_degrees = Vector3(-52,-123,0)
    stage.sun.light_energy = 0.445
    var bounce = DirectionalLight3D.new()
    bounce.rotation_degrees = Vector3(-19,28,0)
    bounce.light_color = Color("fff1de")
    bounce.light_energy = 0.082
    stage.field.add_child(bounce)

func animate_view(motion,t,level):
    for i in motion.size():
        if i<2:
            motion[i].position = Vector3(0.37*cos(0.66*t+i),0.36*sin(0.85*t+i*3),0)
        else:
            var side = -1 if i%2 else 1
            match level:
                0: motion[i].rotation.z = side*(0.46*t+(i-2)*0.44)
                1: motion[i].rotation.z = side*0.37*sin(t*2+(i-2)*0.27)
                2: motion[i].rotation.z = side*0.3*cos(t*1.44+(i-2))
                3: motion[i].rotation.z = side*0.21*t
                4: motion[i].position.y = 4.46+0.29*sin(t*3.4)

func model(kind,key,level):
    if kind=="bar":
        return "fence" if key.begins_with("h") else "spinner"
    if kind=="deck":
        if level>=15:
            if int(key.substr(4))%5==0:
                return "circuit"
            return ["deck9","deck10","deck11","deck12","deck13","drum"][level-15]
        if key.begins_with("gold"):
            return "gold"
        if key.begins_with("azure"):
            return "azure"
        if key.begins_with("live"):
            return "live"
        if key.begins_with("warn"):
            return "warn"
        return "deck"+str(level)
    return kind

func animate(obj,key,kind,s,dt,ry,rz):
    var angle = ry if kind=="bar" else rz
    if kind=="bar" or kind=="fruit":
        var axis = 1 if kind=="bar" else 2
        var old = obj.rotation[axis]
        var weight = 1.0 if abs(angle_difference(old,angle))>0.45 else 1-exp(-dt*52)
        obj.rotation[axis] = lerp_angle(old,angle,weight)
    else:
        obj.rotation = Vector3(0,ry,rz)
    if kind=="deck" and s.level==3:
        var age = s.sinking[int(key.substr(1))]
        if age>0 and age<22:
            obj.rotation.x = 0.032*sin(age*1.3)
    elif kind=="pad":
        for p in s.players:
            if p.has("x") and absf(p.y-obj.position.y)<0.24 and Vector2(p.x-obj.position.x,p.z-obj.position.z).length()<1.5:
                obj.scale.y = 0.1
                break
    elif kind=="belt":
        obj.get_node("b").position.z = 0.09-(int(s.courseTick)%10)*0.018

func athlete(stage,kit,p,team,own):
    var tint = ["1666f5","ff7431"][int(p.team)] if team else COLORS[int(p.slot)]
    var trim = ["ffd23a","eff6f7","6cf6ef","ff4659"][int(p.slot)%4]
    var piece = func(key,parent,x,y,z):
        var parts = kit[key].duplicate(true)
        for part in parts:
            if part[7]=="team":
                part[7] = tint
            elif part[7]=="trim":
                part[7] = trim
        var group = stage.assemble(parts)
        parent.add_child(group)
        group.position = Vector3(x,y,z)
        return group
    var root = Node3D.new()
    stage.field.add_child(root)
    var pivot = Node3D.new()
    root.add_child(pivot)
    var body = piece.call("torso",pivot,0,-0.625,0)
    var hat = piece.call("head",pivot,0,0.93,0)
    var scarf = piece.call("scarf",pivot,0.214,0.557,0.273)
    var limbs = []
    for side in [-1,1]:
        var thigh = piece.call("thigh",pivot,side*0.171,-0.048,0)
        var shin = piece.call("shin",thigh,0,-0.25,0)
        var shoe = piece.call("shoe",shin,0,-0.2,0)
        var arm = piece.call("arm",pivot,side*0.377,0.441,0)
        var hand = piece.call("hand",arm,0,-0.237,0)
        limbs.append({"side":side,"thigh":thigh,"shin":shin,"shoe":shoe,"arm":arm,"hand":hand})
    var tag = Label3D.new()
    tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
    tag.font_size = 32
    tag.outline_size = 10
    tag.pixel_size = 0.005
    tag.position.y = 2.39
    tag.modulate = Color("ffdd41") if own else Color.WHITE
    root.add_child(tag)
    var shadow = MeshInstance3D.new()
    shadow.mesh = PlaneMesh.new()
    shadow.mesh.size = Vector2(2,1.64)
    shadow.material_override = ShaderMaterial.new()
    shadow.material_override.shader = preload("res://contact.gdshader")
    shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    root.add_child(shadow)
    var dust = []
    for i in 9:
        dust.append(["s",0,0,0,1,1,1,"c6fffc",0,0])
    var particles = stage.assemble(dust)
    root.add_child(particles)
    var puffs = particles.get_child(0)
    puffs.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    return {"node":root,"pivot":pivot,"body":body,"hat":hat,"scarf":scarf,"limbs":limbs,"tag":tag,
        "shadow":shadow,"puffs":puffs,"phase":p.slot*2.41,"air":0.0,"speed":0.0,"prone":0.0,
        "history":[],"fade":0.0,"height":0.0,"lean":0.0,"last":"","impact":0.0,"force":0.0,"burst":0.0,"axis":0.0,"hit":0,"roll":0.0,"fin":false,"land":0,"travel":0.0}

func pose(a,p,s,dt):
    var dive = p.dive>0
    var down = p.pose=="down"
    var jump = p.pose=="jump" or dive
    var run = p.pose=="run" and not p.finish
    var initial = a.last.is_empty()
    if p.has("land") and p.land!=a.land:
        a.land = p.land
        a.force = clampf(p.impact/9.0,0,1.15)
        if a.force>0.24:
            a.impact = 1.0
            a.burst = 1.0
    if down and p.has("hit") and a.hit!=p.hit:
        a.hit = p.hit
        a.roll = 0.0
        a.axis = p.get("axis",0.0)
        a.burst = 1.0
    if not down:
        a.hit = 0
    if p.finish and not a.fin:
        a.burst = 1.0
    a.fin = p.finish>0
    a.last = p.pose
    var velocity = clampf(p.speed/6.0,0,1.33) if run else 0.0
    a.travel = lerpf(a.travel,p.travel,1.0 if initial or p.travel<a.travel else 1-exp(-dt*29))
    a.phase = a.travel*2.64+p.slot*2.41
    a.speed = lerpf(a.speed,velocity,1.0 if initial else 1-exp(-dt*19))
    a.air = lerpf(a.air,float(jump),1.0 if initial else 1-exp(-dt*24))
    a.prone = lerpf(a.prone,float(dive),1.0 if initial else 1-exp(-dt*17))
    var rise = smoothstep(0.0,6.0,p.down) if down and p.ground else 1.0
    a.lean = lerpf(a.lean,rise if down else 0.0,1-exp(-dt*20))
    var raw = 1.42 if down and not p.has("rag") else 0.0
    var rest = round(raw/TAU)*TAU
    a.roll = lerp_angle(a.roll,lerpf(rest,raw,rise),1-exp(-dt*32))
    var contact = a.impact*sin((1-a.impact)*PI)*a.force
    var stride = sin(a.phase)
    var move = minf(a.speed,1.0)*(1-a.air)*(1-a.lean)
    var swim = clampf(p.vy*0.137,-1,1)
    var tuck = (1-abs(swim))*a.air
    var idle = sin(Time.get_ticks_msec()*0.0035+p.slot)*0.011*(1-move)
    var flail = a.lean*sin(a.roll*1.37)
    var bounce = 0.5+0.5*sin(Time.get_ticks_msec()*0.008) if a.fin else 0.0
    var hip = 0.637-0.039*move*cos(a.phase*2)+0.14*bounce+idle-0.083*contact
    a.pivot.position.y = hip+0.77*maxf(0,-cos(a.roll))-0.104*a.lean*abs(sin(a.roll))
    var pitch = -0.184*a.speed-0.15*a.air-0.99*a.prone-0.29*contact
    var axis = Vector3(cos(a.axis),0,-sin(a.axis)).normalized()
    a.pivot.basis = Basis(axis,a.roll)*Basis.from_euler(Vector3(pitch,0.15*stride*move,0.062*stride*move))
    a.pivot.scale = Vector3(1+0.085*contact,1-0.112*contact+0.04*a.air,1+0.085*contact)
    a.body.rotation.y = -stride*move*0.09
    a.hat.rotation = Vector3(0.125*a.speed+0.42*a.prone+0.12*swim-0.24*flail,-0.135*move*stride,0.052*stride+0.2*flail)
    a.scarf.rotation = Vector3(0.68-0.56*a.speed-0.6*a.air+0.14*sin(a.phase+Time.get_ticks_msec()*0.008),0.54+cos(a.phase)*0.23,0.21)
    for part in a.limbs:
        var side = part.side
        var f = side*stride
        var lift = maxf(0,side*cos(a.phase))*move
        var forward = 0.272*f*move+0.05*contact
        var drop = clampf(hip-0.19-0.217*lift-0.054*contact,0.164,0.45)
        var distance = clampf(Vector2(forward,drop).length(),0.07,0.45)
        var knee = acos(clampf((distance*distance-0.1025)/0.1,-1,1))
        var hip_angle = atan2(forward,drop)+atan2(0.2*sin(knee),0.25+0.2*cos(knee))
        var gait = (1-a.air)*(1-a.lean)
        part.thigh.rotation.x = (hip_angle-pitch)*gait+a.air*(0.54+side*0.55+swim*0.23+tuck*0.45)-a.prone*0.74+a.lean*(0.57+side*0.58*flail)
        part.thigh.rotation.z = side*(0.055+0.205*a.air+0.24*a.lean)
        part.shin.rotation.x = -knee*gait-a.air*(0.72+side*0.21+0.44*tuck)-a.lean*(0.77-side*0.52*flail)
        part.shoe.rotation.x = (knee-hip_angle-0.28*lift)*gait-0.27*a.air-0.37*a.lean
        part.arm.rotation.x = (-f*0.92-0.18)*move+0.28*a.air+1.72*a.prone+side*flail*1.19-0.57*contact
        part.arm.rotation.z = side*(0.26+(2.07+0.22*bounce if a.fin else 0.0)+0.19*move+(1.57+0.36*swim)*a.air-1.41*a.prone+0.76*a.lean)
        part.hand.rotation.x = 0.18+0.88*move+0.32*a.air-0.32*a.prone+0.62*a.lean
    if not p.has("rag"):
        var shove = Vector3(p.get("pushX",0),0,p.get("pushZ",0)).rotated(Vector3.UP,-p.yaw)
        a.pivot.rotation.z -= 0.38*shove.x
        a.pivot.rotation.x += 0.32*shove.z
        a.pivot.scale.y -= 0.09*shove.length()
        for limb in a.limbs:
            limb.arm.rotation.z += limb.side*0.57*abs(shove.x)
    physical_pose(a,p,dt)
    if a.has("skin"):
        a.skin.animate(a)
    var slope = 0.0
    var ground = 0.0
    var supported = s.level==5 or abs(p.z)<4 or abs(p.z+s.get("span",60))<4
    if p.has("surface"):
        ground = p.surface
        supported = ground> -10
    for deck in ([] if p.has("surface") else s.props):
        if deck[1]=="deck" and abs(p.z-deck[4])<deck[7]/2 and abs(p.x-deck[2])<deck[5]/2:
            slope = deck[9]
            ground = deck[3]+tan(slope)*(p.x-deck[2])
            supported = true
            break
    a.shadow.visible = supported and p.y>ground-0.15
    a.shadow.rotation = Vector3(0,-a.node.rotation.y,slope)
    a.shadow.position.y = 0.061+ground-a.node.position.y
    a.shadow.scale = Vector3.ONE*(0.91+a.air*0.24)
    a.puffs.visible = a.burst>0
    if a.burst>0:
        for j in 9:
            var mult = (0.144+0.086*cos(j))*a.burst
            var r = 0.23+(1-a.burst)*(0.68+j*0.053)
            var pos = Vector3(cos(j*2.4)*r,0.08+sin(a.burst*PI)*(0.18+j*0.026),sin(j*2.4)*r)
            var size = Vector3.ONE*mult
            if a.hit or a.fin:
                size.y *= 2.3
                pos.y += 0.64+0.7*sin(a.burst*2.95)
            a.puffs.multimesh.set_instance_color(j,Color(["ffca11","ff3490","ffffff"][j%3]) if a.hit or a.fin else Color.WHITE)
            a.puffs.multimesh.set_instance_transform(j,Transform3D(Basis(Vector3.BACK,j*2.4+a.burst*3.4)*Basis.from_scale(size),pos))
    a.impact = maxf(0,a.impact-dt*4.3)
    a.burst = maxf(0,a.burst-dt*2.9)

func aim(part,start,end,parent):
    var dir = parent.inverse()*(end-start).normalized()
    if dir.length_squared()>0.99:
        part.quaternion = Quaternion(Vector3.DOWN,dir.normalized())

func physical_pose(a,p,dt):
    var nodes = [a.pivot,a.hat]
    for limb in a.limbs:
        nodes.append_array([limb.thigh,limb.shin,limb.shoe,limb.arm,limb.hand])
    if p.has("rag"):
        var bytes = Marshalls.base64_to_raw(p.rag)
        if bytes.size()!=45:
            return
        var j = []
        for i in range(0,45,3):
            j.append(Vector3(bytes.decode_s8(i),bytes.decode_s8(i+1),bytes.decode_s8(i+2))/64.0)
        var up = (j[1]-j[0]).normalized()
        var right = (j[12]-j[6]).normalized()
        var back = right.cross(up).normalized()
        var world = Basis(up.cross(back),up,back)
        a.pivot.basis = a.node.basis.inverse()*world
        a.pivot.position.y = j[0].y
        a.hat.quaternion = Quaternion(Vector3.UP,(world.inverse()*(j[2]-j[1])).normalized())
        for limb in a.limbs:
            var k = 3 if limb.side<0 else 9
            aim(limb.thigh,j[k],j[k+1],world)
            aim(limb.shin,j[k+1],j[k+2],world*limb.thigh.basis)
            limb.shoe.rotation = Vector3(-0.11,0,0)
            aim(limb.arm,j[k+3],j[k+4],world)
            aim(limb.hand,j[k+4],j[k+5],world*limb.arm.basis)
        a.fade = 0.18
    else:
        a.fade -= dt
    var k = 1.0 if a.history.is_empty() or a.fade<=0 else 1.0-exp(-dt*(33 if p.has("rag") else 19))
    for i in nodes.size():
        var part = nodes[i]
        var current = part.quaternion.normalized()
        if i>=a.history.size():
            a.history.append(current)
        else:
            a.history[i] = a.history[i].slerp(current,k).normalized()
            part.quaternion = a.history[i]
    a.height = lerpf(a.height,a.pivot.position.y,k)
    a.pivot.position.y = a.height
