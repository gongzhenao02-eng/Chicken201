extends RefCounted

const PRESETS = ["campus-event","hoodie-and-jeans","smart-casual"]
const HEAD = [0.8613,0.877,0.8809]
var presets = {}
var meshes = {}
var soles = {}
var supports = {}

# Cache shared sole weights only, independent of the per-player skeleton pose.
func foot_strip(item, skeleton, id):
    if soles.has(id):
        return soles[id]
    var palette = []
    var records = []
    var arrays = item.mesh.surface_get_arrays(0)
    var points = arrays[Mesh.ARRAY_VERTEX]
    var crown = []
    var top = -INF
    for v in points:
        top = maxf(top,v.y)
    var joints = arrays[Mesh.ARRAY_BONES]
    var weights = arrays[Mesh.ARRAY_WEIGHTS]
    var remap = {}
    for i in points.size():
        if points[i].y>=0.014 and points[i].y<=top-0.018:
            continue
        var terms = []
        for j in 4:
            var w = weights[4*i+j]
            if w<=0:
                continue
            var index = joints[4*i+j]
            if not remap.has(index):
                var bone = item.skin.get_bind_bone(index)
                if bone<0:
                    bone = skeleton.find_bone(item.skin.get_bind_name(index))
                remap[index] = palette.size()
                palette.append([bone,item.skin.get_bind_pose(index)])
            terms.append([remap[index],w])
        if points[i].y<0.014:
            records.append([points[i],terms])
        else:
            crown.append([points[i],terms])
    soles[id] = [palette,records,crown]
    return soles[id]

# UV2 stores a rest-pose tailoring coordinate, invariant under skin deformation.
func garment(mesh, id, suit):
    var key = id*2+int(suit)
    if meshes.has(key):
        return meshes[key]
    var arrays = mesh.surface_get_arrays(0)
    var coords = PackedVector2Array()
    var verts = arrays[Mesh.ARRAY_VERTEX]
    var normals = arrays[Mesh.ARRAY_NORMAL]
    for i in verts.size():
        var pos = verts[i]
        coords.append(Vector2(pos.y,absf(pos.z)))
        if suit:
            verts[i] += normals[i]*0.009*smoothstep(0.065,0.118,pos.y)*(1-smoothstep(0.8,0.846,pos.y))
    arrays[Mesh.ARRAY_TEX_UV2] = coords
    arrays[Mesh.ARRAY_VERTEX] = verts
    var made = ArrayMesh.new()
    made.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,arrays)
    meshes[key] = made
    return made

func preset(p,game,tint):
    var id = int(p.slot)%PRESETS.size()
    if not presets.has(id):
        var bytes = FileAccess.get_file_as_bytes("res://presets/"+PRESETS[id]+".glb.gz").decompress_dynamic(2097152,FileAccess.COMPRESSION_GZIP)
        var doc = GLTFDocument.new()
        var state = GLTFState.new()
        if doc.append_from_buffer(bytes,"",state)!=OK:
            push_error("DKU preset load failed")
            return {}
        var length = bytes.decode_u32(12)
        var header = JSON.parse_string(bytes.slice(20,20+length).get_string_from_utf8())
        var template = doc.generate_scene(state)
        var packed = PackedScene.new()
        var status = packed.pack(template)
        template.free()
        if status!=OK:
            push_error("Could not instance DKU preset")
            return {}
        presets[id] = [packed,header.asset.extras.map]
    var bundle = presets[id]
    var model = bundle[0].instantiate()
    var skeleton = model.find_children("*","Skeleton3D",true,false)[0]
    var support = []
    for item in model.find_children("*","MeshInstance3D",true,false):
        var material = ShaderMaterial.new()
        material.shader = preload("res://uniform.gdshader")
        material.set_shader_parameter("base",item.mesh.surface_get_material(0).albedo_texture)
        material.set_shader_parameter("team",Color(tint))
        material.set_shader_parameter("suit",game=="orbit")
        if game!="rush":
            support = foot_strip(item,skeleton,id)
        item.mesh = garment(item.mesh,id,game=="orbit")
        item.material_override = material
        item.extra_cull_margin = 3.0
    return {"model":model,"soles":support,"skeleton":skeleton,"yaw":PI/2,"map":bundle[1],"height":1.88 if game=="rush" else 1.87*HEAD[id]/0.88}

func joint(parent,h=0.0):
    var n = Node3D.new()
    parent.add_child(n)
    n.position.y = h
    return n

func make(stage,pack,tint,own):
    var root = joint(stage.field)
    var pivot = joint(root,0.625)
    var body = joint(pivot,0.424)
    var hat = joint(body,0.686)
    var limbs = []
    for k in [-1,1]:
        var thigh = joint(pivot)
        var shin = joint(thigh)
        var arm = joint(body)
        limbs.append({"side":k,"thigh":thigh,"shin":shin,"shoe":joint(shin),"arm":arm,"hand":joint(arm)})
    if pack.has("flightKit"):
        var kits = pack.flightKit.duplicate(true)
        for key in kits:
            for part in kits[key]:
                if part[7]=="seat":
                    part[7] = tint
            if key=="cuff":
                for limb in limbs:
                    limb.cuff = stage.assemble(kits[key])
                    limb.hand.add_child(limb.cuff)
            else:
                var socket = body if key=="chest" else hat
                socket.add_child(stage.assemble(kits[key]))
    var tag = Label3D.new()
    tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
    tag.font_size = 27
    tag.outline_size = 7
    tag.pixel_size = 0.0055
    tag.position.y = 2.18
    tag.modulate = Color("ffdf59") if own else Color.WHITE
    root.add_child(tag)
    return {"node":root,"pivot":pivot,"body":body,"hat":hat,"limbs":limbs,"tag":tag,"crew":true,"pack":pack,"tops":[],"last_tick":-1,"sub":0.0,"flight":0.0,"sway":0.0,"rock":0.0,"pace":0.0,"stride":0.0,"work":0.0,"bend":0.0,"bank":0.0,"hit":0.0}

func support_height(pack,s,p,a):
    a.tops.clear()
    if pack.id=="orbit":
        var height = 0.034
        for stop in pack.stations:
            var d = Vector2(p.x-stop[1],p.z-stop[2]).length()
            if d<2.32:
                height = maxf(height,0.034+0.066*(1-smoothstep(1.99,2.32,d)))
        return height
    if pack.id!="hop":
        return 0.0
    var air = p.get("air",0)>0
    var point = Vector2(p.x,p.z) if air else Vector2(a.node.position.x,a.node.position.z)
    if p.has("slide") and p.has("support"):
        for other in s.players:
            if p.support==other.id:
                if p.slide==0 and supports.has(other.slot):
                    var floor_info = supports[other.slot]
                    if floor_info[0]==other.id and floor_info[1]==s.tick:
                        return floor_info[2]
                point = Vector2(other.x,other.z).lerp(point,smoothstep(0.12,0.74,p.slide))
                break
    var top = 0.0
    for prop in s.props:
        if not prop[1].begins_with("step"):
            continue
        var offset = (point-Vector2(prop[2],prop[4]))/prop[5]
        if maxf(absf(offset.x),absf(offset.y))>1.4:
            continue
        var radius = (0.34 if air else 0.45)/prop[5]
        for part in pack.models[prop[1]]:
            var rim = part[0]=="t"
            var h = part[2]+part[5]*(0.032 if rim else 0.5)
            if part[9]!=0 or h<=0 or h>0.14:
                continue
            var v = offset-Vector2(part[1],part[3])
            var excess = v.rotated(part[8]).abs()-Vector2(part[4],part[6])*0.5
            if maxf(excess.x,excess.y)>radius:
                continue
            if rim and absf(v.length()-part[4]*0.468)>radius+part[4]*0.032:
                continue
            if part[0]=="c" and v.length()>radius+0.5*part[4]:
                continue
            if not air:
                var center = Vector2(prop[2],prop[4])+Vector2(part[1],part[3])*prop[5]
                var size = Vector2(part[4],part[6])*prop[5]
                var projection = Transform2D(part[8],Vector2.ZERO).scaled(Vector2.ONE/size)
                projection.origin = -(projection*center)
                a.tops.append([h,part[0],projection,part[2],part[5]])
            top = maxf(top,h)
    return top

func pose(a,p,s,dt):
    if a.last_tick!=s.tick:
        a.last_tick = s.tick
        a.sub = 0.0
    else:
        a.sub = minf(1,a.sub+dt*20)
    var speed = minf(1.0,p.get("speed",4.45 if p.pose=="run" else 0)/4.45)
    a.pace = lerpf(a.pace,speed,1-exp(-17*dt))
    var goal = p.travel/3.0*TAU if p.has("travel") else a.stride+dt*10
    var suit = a.pack.id=="orbit"
    if not suit or not p.has("travel") or absf(goal-a.stride)>2:
        a.stride = goal if not p.has("travel") or absf(goal-a.stride)>2 else lerpf(a.stride,goal,1-exp(-28*dt))
    else:
        var rate = speed*4.45*TAU/3
        var error = goal-(1-a.sub)*rate/20-a.stride
        a.stride += maxf(0,rate*dt+error*(1-exp(-11*dt)))
    a.work = lerpf(a.work,1 if p.pose=="carry" or s.has("console") and p.id==s.uid else 0,1-exp(-17*dt))
    var air = p.get("air",0)
    var roll = p.get("roll",1)
    if a.pack.id=="hop":
        if air==1:
            a.node.position.y = minf(a.node.position.y,0.026+1.38*p.y*(1-a.sub))
        if not air and p.has("land"):
            a.node.position.y = p.y
    var slide = sin(PI*minf(1,p.slide+a.sub/8)) if p.has("slide") else 0.0
    var spring = maxf(0,(s.tick-p.land+a.sub)*0.05) if not air and p.has("land") else 1.0
    var impulse = minf(1.17,p.get("landSpeed",9)/9.0)
    var hop = a.pack.id=="hop"
    var on_head = p.get("glance",false) or p.get("released",false)
    var remaining = air-(8 if on_head else 0)
    var progress = 1-maxf(0,remaining-a.sub*0.5)/(9 if on_head else 13) if air else 0.0
    var arc = sin(PI*progress)
    var drive = sin(TAU*progress)
    a.flight = lerpf(a.flight,arc,1-exp(-33*dt))
    a.hit = lerpf(a.hit,p.get("contact",0),1-exp(-25*dt))
    a.sway = lerpf(a.sway,p.get("sway",0),1-exp(-21*dt))
    a.rock = lerpf(a.rock,p.get("rock",0),1-exp(-17*dt))
    var brace = (1-smoothstep(0.1,3.4,minf(air-a.sub,absf(remaining-a.sub))) if air else 1-smoothstep(0.02,0.31,spring)) if hop else 0.0
    var compression = impulse*(spring/0.079)*exp(1-spring/0.079) if hop and spring<0.5 else 0.0
    var press = sqrt(p.get("charge",0)/30.0)*0.91
    var absorb = (0.14*brace+0.56*compression+0.24*a.hit)*(1-0.72*press) if hop else 0.93*impulse*exp(-9*spring)*sin(19*spring)+0.185*a.hit
    a.bend = lerpf(a.bend,minf(1.06,press+absorb)+(0.92 if p.pose=="down" else 0.0),1-exp(-30*dt))
    a.bank = lerpf(a.bank,p.get("bank",0),1-exp(-15*dt))
    var phase = a.stride/TAU+p.slot*0.381966
    var wave = cos(TAU*(phase-0.044))*a.pace
    var push = sin(TAU*(phase-0.044))*a.pace
    var lift = maxf(0,-cos(4*PI*(phase-0.14)))
    var lean = 0.59*a.bend+0.18*a.pace+0.24*a.flight+0.09*p.get("accel",0)+0.16*a.work-0.09*slide+0.16*a.rock
    a.surface = support_height(a.pack,s,p,a)
    a.plant = 1-smoothstep(0.01,0.33,maxf(arc,slide))
    a.lift = 0.05*a.pace*lift*lift
    a.pivot.position = Vector3(0.027*wave+0.013*push,0.625-0.86*(1-cos(a.bend)),0.14*a.bend)
    a.pivot.rotation = Vector3(0,0.081*wave,-0.027*wave+0.053*a.bank)
    a.body.rotation = Vector3(-lean,-0.247*wave+0.036*push,0.046*wave+0.13*a.bank-0.18*slide*roll-0.23*a.sway)
    a.hat.rotation = Vector3(lean*0.72-0.15*a.work+0.018*cos(0.15*s.tick+p.slot),0.15*wave-0.029*push,-0.105*a.bank-0.02*wave+0.12*a.sway+0.09*slide*roll)
    if hop:
        a.pivot.position.x += 0.034*a.sway+0.051*slide*roll
        a.body.rotation.y += 0.15*slide*roll-0.065*a.sway
        a.body.rotation.x -= 0.12*compression
        a.hat.rotation.x += 0.16*brace+0.1*compression
    if suit:
        var turn = clampf(angle_difference(a.node.rotation.y,p.yaw),-0.73,0.73)
        var breath = sin(2.27*(s.tick+a.sub)/20+p.slot)*(1-a.pace)
        var impact = cos(4*PI*(phase-0.115))*a.pace
        a.lift = 0.036*a.pace*lift*lift
        a.pivot.position.x = 0.023*wave+0.019*push
        a.pivot.rotation.y = 0.092*wave-0.044*push
        a.pivot.rotation.z = -0.042*push+0.063*a.bank
        a.body.rotation = Vector3(-lean+0.04*a.pace-0.024*impact+0.011*breath,-0.221*wave+0.056*push+0.19*turn,0.052*push+0.113*a.bank)
        a.hat.rotation = Vector3(-0.81*a.body.rotation.x-0.19*a.work+0.013*breath,0.122*wave-0.013*push+0.38*turn,-0.14*a.bank-0.014*push)
    for l in a.limbs:
        var k = l.side
        var lead = 1 if int(p.slot)%2 else -1
        var u = fmod(phase+(0.5 if k<0 else 0),1.0)
        var f = maxf(0,(u-0.28)/0.72)
        var swing = sin(PI*f)
        var forward = a.pace*(-0.42*cos(PI*f)-0.24*sin(TAU*f) if f>0 else 3*(0.14-u))
        var rise = a.pace*(0.296 if suit else 0.355)*swing*swing*(1+(0.71 if suit else 0.51)*cos(PI*f))
        var thigh = l.get("femur",0.43)
        var shin = l.get("tibia",0.435)
        var load_factor = 0.096+0.021*cos(4*PI*(phase-0.115)) if suit else 0.09
        var drop = thigh+shin-0.029-load_factor*a.pace*a.pace-rise
        var reach = minf(thigh+shin-0.002,Vector2(forward,drop).length())
        var upper = acos(clampf((thigh*thigh+reach*reach-shin*shin)/(2*thigh*reach),-1,1))*a.pace
        # Flexion, not the interior angle, is zero at full extension.
        var lower = acos(clampf((reach*reach-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))*a.pace
        var side = k*lead
        var kick = a.flight*(0.28+0.51*side)+0.18*slide*k*roll+0.11*drive*side
        var knee = clampf(lower+2*a.bend+a.flight*(1.14+0.24*side)+0.46*slide-0.21*drive*side,0.0,2.42)
        l.thigh.rotation = Vector3(atan2(forward,drop)+upper+0.5*(knee-lower)+kick,0,k*0.068*a.flight)
        l.shin.rotation.x = -knee
        l.shoe.rotation.x = -l.thigh.rotation.x+knee-a.pace*(0.67*maxf(0,sin(f*TAU))+0.16*swing)-0.29*a.flight-0.13*drive
        var swing_arm = k*(0.68*wave+0.079*push)
        l.arm.rotation = Vector3(-0.15-0.34*a.pace-swing_arm-0.91*a.bend+a.flight*(0.54-0.51*side)+0.18*drive+1.11*a.work-0.26*a.rock,0,k*(0.13+0.085*a.pace+0.44*a.flight+0.43*slide-0.09*a.hit)-0.16*a.sway)
        l.hand.rotation.x = 0.27+0.83*a.pace-0.16*k*push+0.38*a.work+0.45*a.hit+0.33*a.flight+0.22*slide+0.14*absf(a.rock)
        if hop:
            var toe = 0.12*side*brace
            l.thigh.rotation.x += toe+0.12*slide*k*roll
            l.thigh.rotation.z += 0.092*slide*roll+0.045*k*brace
            l.shoe.rotation.x -= toe+0.12*slide*k*roll
            l.arm.rotation.x += 1.18*brace+0.4*compression+0.36*k*slide*roll+0.16*a.hit
            l.arm.rotation.z += k*(0.16*brace+0.14*a.hit)-0.14*slide*roll
            l.hand.rotation.x += 0.29*compression+0.29*slide-0.12*brace
        elif suit:
            var heel = 1-smoothstep(0,0.084,minf(u,1-u))
            var toe = smoothstep(0.185,0.29,u)*(1-smoothstep(0.29,0.43,u))
            l.shoe.rotation.x += a.pace*(0.14*heel-0.21*toe)
            l.arm.rotation.x += 0.115*a.pace+k*(0.048*wave+0.079*push)-0.073*k*a.bank
            l.arm.rotation.y = 0.13*k*a.pace-0.065*push
            l.arm.rotation.z += 0.025*k*push-0.085*a.bank
            l.hand.rotation.x += 0.16*a.pace-0.157*k*wave-0.062*k*push
            l.hand.rotation.z = -k*0.185*a.pace
    if a.has("skin"):
        a.skin.animate(a)
    if not air and a.pack.id=="hop":
        supports[p.slot] = [p.id,s.tick,a.surface]

func extremity(actor,crown):
    if not actor.has("skin") or actor.skin.soles.size()<3:
        return null
    var skin = actor.skin
    var palette = []
    var frame = skin.skel.global_transform
    for entry in skin.soles[0]:
        palette.append(frame*skin.skel.get_bone_global_pose(entry[0])*entry[1])
    var best = null
    for point in skin.soles[2 if crown else 1]:
        var sample = Vector3.ZERO
        for term in point[1]:
            sample += term[1]*(palette[term[0]]*point[0])
        if best==null or (sample.y>best.y if crown else sample.y<best.y):
            best = sample
    return best

func separate(actors,s):
    var players = []
    var goals = []
    var riders = {}
    for p in s.players:
        if actors.has(p.id) and actors[p.id].node.visible:
            players.append(actors[p.id])
            goals.append(Vector3(p.x,0,p.z))
        if p.get("slide",1)>0.375:
            continue
        var base = actors.get(p.support)
        var actor = actors.get(p.id)
        if not base or not actor or not base.node.visible or not actor.node.visible:
            continue
        riders[actor.node] = base.node
        if p.slide>0.25:
            continue
        var crown = extremity(base,true)
        var shoe = extremity(actor,false)
        if crown==null or shoe==null:
            continue
        var offset = clampf(crown.y+0.004-shoe.y,-0.25,0.25)
        actor.node.position.y += offset if offset>0 else offset*(1-smoothstep(0,0.33,p.slide))
        if p.slide==0:
            actor.node.position.x += clampf(crown.x-actor.node.position.x,-0.19,0.19)
            actor.node.position.z += clampf(crown.z-actor.node.position.z,-0.19,0.19)
    for iteration in 10:
        var touched = false
        for i in players.size():
            var a = players[i].node
            for j in i:
                var b = players[j].node
                var delta = a.position-b.position
                var height = absf(delta.y)
                if height>=1.9 or riders.get(a)==b or riders.get(b)==a:
                    continue
                delta.y = 0
                var radius = (1.14-0.18*smoothstep(0.55,1.26,height))*(1-smoothstep(1.56,1.9,height))
                var d = delta.length()
                if radius-d<0.0001:
                    continue
                var split = 0.0 if a.position.y<0.04 else 1.0 if b.position.y<0.04 else 0.5 if riders.has(a)==riders.has(b) else 0.0 if riders.has(a) else 1.0
                var target = goals[i]-goals[j]
                var guide = iteration<3 and d<radius-0.09 and target.length()>radius-0.04
                var normal = target.normalized() if guide else Vector3.RIGHT if d<0.00001 else delta.normalized()
                var push = normal*(radius-normal.dot(delta))
                a.position += split*push
                b.position -= (1-split)*push
                touched = true
        if not touched:
            break
