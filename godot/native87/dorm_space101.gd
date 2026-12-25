extends Node3D
# Each active room uses one shared shader and at most four static batches.
var cam=Camera3D.new()
var letter=-1
var material=ShaderMaterial.new()
var batches=[[],[],[],[]]
var rng=RandomNumberGenerator.new()
var font
var obstacles=[]
var actor
var host
var focus
var moving=[]
var tick=0.
var badge
var last_pose=-1.
var gold="d2a558"
var color
var tone
var accent
var dark
var stage
const PALETTES=[
    ["c9985f","f2d29b","ffc452","573431"],["103354","114670","39efe9","071932"],
    ["53303a","441b28","ffb774","261a28"],["816047","37444a","ffd47b","242533"],
    ["986643","783932","ffb758","352632"],[],["1b1740","181634","23d5fa","0c1124"],
    ["7a96a0","9dbbd5","fff2cf","244460"]]
const NPC=["club:literature","club:astronomy","club:curtain-call","club:computer-science","club:cooking","","club:acg","club:ballet"]

func piece(kind,p,scale101,hex,flag=0,b=Basis.IDENTITY):
    var c=Color(hex).srgb_to_linear()
    c.a=flag
    batches[kind].append([Transform3D(b.scaled_local(scale101),p),c])

func box(p,sz,hex,flag=0,rot=0.):
    piece(0,p,sz,hex,flag,Basis(Vector3.FORWARD,rot))

func orb(p,r,hex,flag=0):
    piece(1,p,r*2.,hex,flag)

func rod(a,b,r,hex,flag=0):
    piece(2,(a+b)*.5,Vector3(r*2.,a.distance_to(b),r*2.),hex,flag,Basis(Quaternion(Vector3.UP,(b-a).normalized())))

func stamp_batches():
    var shapes=[BoxMesh.new(),SphereMesh.new(),CylinderMesh.new(),triangle()]
    shapes[1].radial_segments=10
    shapes[1].rings=5
    shapes[2].radial_segments=10
    shapes[2].height=1.
    for i in shapes.size():
        if batches[i].is_empty():continue
        var mm=MultiMesh.new()
        mm.mesh=shapes[i]
        mm.transform_format=MultiMesh.TRANSFORM_3D
        mm.use_custom_data=true
        mm.instance_count=batches[i].size()
        for j in batches[i].size():
            mm.set_instance_transform(j,batches[i][j][0])
            mm.set_instance_custom_data(j,batches[i][j][1])
        var part=MultiMeshInstance3D.new()
        part.multimesh=mm
        part.material_override=material
        part.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        add_child(part)
        batches[i].clear()

func letters(p,text,h,hex,yaw=0.):
    var title=Label3D.new()
    title.font=font
    title.font_size=55
    title.pixel_size=h/55.
    title.text=text
    title.outline_size=6
    title.outline_modulate=Color("172037")
    title.double_sided=false
    title.modulate=Color(hex)
    add_child(title)
    title.position=p
    title.rotation.y=yaw
    return title

func edge(x,z,w,d):
    obstacles.append(Rect2(x-w*.5-.29,z-d*.5-.29,w+.58,d+.58))


var ring=PackedVector2Array()
var disks=[]
var home=Vector2(0,-3.4)
var entry_yaw=0.
var entry_pitch=.02
var anchor
var clerk
var token

func disk(p,r):
    disks.append(Vector3(p.x,p.z,r+.29))

func point(v,h=0.):
    return Vector3(v.x,h,v.y)

func xz(v):
    return Vector2(v.x,v.z)

func safe(v):
    if not Geometry2D.is_point_in_polygon(v,ring):return false
    for i in ring.size():
        if Geometry2D.get_closest_point_to_segment(v,ring[i-1],ring[i]).distance_squared_to(v)<.1089:return false
    if v.distance_squared_to(clerk)<.3364:return false
    for o in obstacles:
        if o.has_point(v):return false
    for c in disks:
        if v.distance_squared_to(Vector2(c.x,c.y))<c.z*c.z:return false
    return true

func elevation(v):
    if letter!=3:return 0.
    return clampf((-4.5-v.y)*.36,0.,3.6)

static func triangle():
    var a=[]
    a.resize(Mesh.ARRAY_MAX)
    a[Mesh.ARRAY_VERTEX]=PackedVector3Array([Vector3.ZERO,Vector3.RIGHT,Vector3.BACK])
    a[Mesh.ARRAY_NORMAL]=PackedVector3Array([Vector3.UP,Vector3.UP,Vector3.UP])
    var m=ArrayMesh.new()
    m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,a)
    return m

func plate(y,shade,flag):
    var indices=Geometry2D.triangulate_polygon(ring)
    for n in range(0,indices.size(),3):
        var p=point(ring[indices[n]],y)
        var u=point(ring[indices[n+1]],y)-p
        var v=point(ring[indices[n+2]],y)-p
        piece(3,p,Vector3.ONE,shade,flag,Basis(u,Vector3.UP,v))

func line(a,b,height,size,depth,shade,flag=0,offset=0.):
    var v=b-a
    var dir=Vector2(-v.y,v.x).normalized()
    piece(0,point((a+b)*.5+dir*offset,height),Vector3(v.length()+.025,size,depth),shade,flag,Basis(Vector3.UP,-v.angle()))

func shape(points,roof):
    for pair in points:ring.append(Vector2(pair[0],pair[1]))
    if letter!=3:plate(0,color,1)
    if roof>0:plate(roof,tone,0)
    for i in ring.size():
        var a=ring[i-1]
        var b=ring[i]
        if roof>0:
            line(a,b,roof*.5,roof,.17,tone)
            line(a,b,.22,.44,.25,dark)
            line(a,b,roof-.32,.42,.42,dark)
            line(a,b,roof-.63,.048,.30,accent,2)
            rod(point(a),point(a,roof),.178,dark)
        elif i!=0 and a.y!= -12:
            line(a,b,1.01,.084,.09,dark)
            line(a,b,.31,.058,.075,gold)
            var n=ceili(a.distance_to(b)/1.8)
            for j in n:
                var v=a.lerp(b,float(j)/n)
                rod(point(v),point(v,1.02),.043,dark)
    box(Vector3(0,1.56,-.099),Vector3(2.7,3.12,.18),dark)
    for s in [-1,1]:box(Vector3(s*1.39,1.56,-.11),Vector3(.075,3.12,.15),accent,2)
    box(Vector3(0,3.18,-.11),Vector3(2.91,.12,.15),accent,2)
    letters(Vector3(0,2.29,-.22),"CAMPUS   /   出口",.18,"fffde8",PI)

func hanging(p,top,r):
    rod(p,Vector3(p.x,top,p.z),.025,dark)
    rod(p+Vector3.UP*r,p+Vector3.UP*(r+.08),r*.85,gold)
    orb(p,Vector3(r,r*1.42,r),accent,2)

func hoop(origin,r,hex,gauge=.045,flag=0):
    for i in 48:
        var a=TAU*i/48.
        var b=TAU*(i+1)/48.
        rod(origin+Vector3(sin(a),0,cos(a))*r,origin+Vector3(sin(b),0,cos(b))*r,gauge,hex,flag)

func set_pins(p,npc):
    stage=p
    anchor=xz(p)
    clerk=npc

func waypoint(p,t):
    var lbl=letters(p,t,.168,"fffae5")
    lbl.billboard=BaseMaterial3D.BILLBOARD_FIXED_Y
    return lbl

func wheel(p,r,hex,teeth=0):
    for i in 48:
        var a=i*TAU/48.
        var ray=Vector3(sin(a),cos(a),0)
        box(p+ray*r,Vector3(r*.14,.1,.1),hex,0,a)
        if teeth>0 and i%teeth==0:
            box(p+ray*(r+.16),Vector3(.18,.25,.1),gold,0,a)

func node101(mesh,p,sz,hex):
    var n=MeshInstance3D.new()
    var mat=StandardMaterial3D.new()
    mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
    mat.albedo_color=Color(hex)
    n.mesh=mesh
    n.material_override=mat
    n.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(n)
    n.position=p
    n.scale=sz
    return n

func build(g,id,completed,guide):
    letter=id
    font=preload("res://journal.tres").default_font
    rng.seed=3446+letter
    add_child(cam)
    cam.set_perspective(65,.053,65.)
    color=PALETTES[id][0]
    tone=PALETTES[id][1]
    accent=PALETTES[id][2]
    dark=PALETTES[id][3]
    material.shader=preload("res://dorm101.gdshader")
    material.set_shader_parameter("spill",Color(accent))
    material.set_shader_parameter("district",id)
    match id:
        0:post()
        1:tank()
        2:cinema()
        3:tower()
        4:noodles()
        6:arcade()
        7:station()

    material.set_shader_parameter("focus_a",anchor)
    material.set_shader_parameter("focus_b",clerk)
    token=waypoint(stage+Vector3.UP*1.03,guide)
    stamp_batches()
    actor=g.world.actor
    var identity=NPC[id]
    if not actor.spec.people.has(identity):identity="03-zhenshu"
    host=actor.spawn(identity,"dorm-host101")
    actor.people.erase("dorm-host101")
    host.pivot.reparent(self,false)
    host.pivot.position=point(clerk,elevation(clerk))
    host.mesh.material_override=actor.local_ink
    actor.paint(host,"idle",.25)
    badge=waypoint(host.pivot.position+Vector3.UP*2.17,"")
    finish_task(completed)
    return true

func finish_task(active):
    material.set_shader_parameter("answered",1. if active else 0.)
    if focus:focus.visible=not active

func frame(dt,quiet,player):
    if not quiet:tick+=dt
    var t=tick
    material.set_shader_parameter("clock101",t)
    material.set_shader_parameter("walker",player)
    if last_pose<0. or t-last_pose>.05:
        host.pivot.rotation.y=atan2(player.x-clerk.x,player.y-clerk.y)
        actor.paint(host,"idle",fmod(t*.29,1.),.05)
        last_pose=t
    if focus:focus.position.y=stage.y+.43+.066*sin(t*1.7)
    for m in moving:
        if letter==3:
            m.rotation.z=t*.32
        elif letter==1:
            m.position.x=m.get_meta("x")+.96*sin(t*.4)
        elif letter==0:
            m.position.y=3.97-fmod(t*.74+m.get_meta("s"),3.81)
            m.rotation.y=t*1.5+m.get_meta("s")
        elif letter==4:
            m.position.y=1.57+fmod(t*.28+m.get_meta("s"),.88)
            m.position.x=m.get_meta("x")+.07*sin(t*4.+m.get_meta("s"))
        elif letter==7:
            m.position.x=m.get_meta("x")+.83*sin(t*.3)
        elif letter==6:
            m.position.y=1.55+absf(sin(t*1.58))*1.36


func post():
    shape([[-5,0],[-11,-5],[-11,-14],[-6,-19],[6,-19],[11,-14],[11,-5],[5,0]],9.)
    set_pins(Vector3(6,1.1,-6),Vector2(-6,-11.7))
    home=Vector2(-1.,-3.1)
    entry_yaw=-.29
    entry_pitch=-.23
    var tree=Vector3(0,0,-9.)
    disk(tree,1.94)
    hoop(tree+Vector3.UP*.022,2.17,accent,.034,2)
    hoop(tree+Vector3.UP*.022,3.66,gold,.065)
    rod(tree+Vector3.UP*8.8,tree+Vector3.UP*8.88,5.14,"fceacc",2)
    for i in 12:
        var ray=Vector3(sin(i*PI/6),0,cos(i*PI/6))
        rod(tree+Vector3.UP*8.72,tree+Vector3.UP*8.72+ray*5.6,.074,dark)
        hanging(tree+ray*5.7+Vector3.UP*(5.2+.92*cos(i*PI*.5)),8.9,.23)
    for r in [4.86,5.1,5.42]:hoop(tree+Vector3.UP*8.67,r,dark,.1)
    for i in 16:
        var a=i*PI/8.
        var pos=tree+Vector3(sin(a)*1.72,.43,cos(a)*1.72)
        piece(0,pos,Vector3(.72,.13,.54),"814a26",0,Basis(Vector3.UP,a))
        rod(pos,pos-Vector3.UP*.42,.14,dark)
    for k in 4:
        var pos=Vector3(6 if k%2==0 else -6,.51,-6 if k<2 else -13.5)
        edge(pos.x,pos.z,3.19,1.57)
        box(pos,Vector3(3.16,1.02,1.39),"7b3d29")
        box(pos+Vector3.UP*.55,Vector3(3.33,.11,1.52),"bd764b")
        for t in 13:box(pos+Vector3(-1.41+t*.235,0,.73),Vector3(.055,.88,.063),"a5542b")
        for t in 7:
            box(pos+Vector3(1.+sin(t)*.084,.64+.043*t,0),Vector3(.55,.04,.37),"f3cc8b")
        var sign=pos+Vector3.UP*3.06
        box(sign,Vector3(3.07,.62,.16),dark)
        for a in [-1,1]:
            rod(sign+Vector3(a*1.21,0,0),sign+Vector3(a*1.21,5.37,0),.034,gold)
        letters(sign+Vector3.BACK*.1,["退件   RETURNS","包裹   PARCELS","邮票   STAMPS","信件   LETTERS"][k],.218,"fff1d3")
    focus=node101(BoxMesh.new(),stage,Vector3(.53,.32,.025),"ffffde")

    rod(tree,tree+Vector3.UP*.28,1.62,dark)
    rod(tree+Vector3.UP*.28,tree+Vector3.UP*.36,1.52,"895f41")
    rod(tree,tree+Vector3.UP*4.4,.32,"754229")
    for i in 15:
        var d=Vector3(cos(i*2.4),0,sin(i*2.4))
        var branch=tree+d*rng.randf_range(1.6,3.8)+Vector3.UP*rng.randf_range(3.6,5.69)
        rod(tree+Vector3.UP*rng.randf_range(1.7,3.5),branch,.096,"774e32")
        for j in 17:
            var pt=branch+Vector3(rng.randf_range(-1.,1.),rng.randf_range(-.46,.67),rng.randf_range(-1.,1.))
            orb(pt,Vector3(.34,.18,.37),["f9bb39","e49226","ffc832","f7d775","ef9e38"][j%5])
    for i in 106:
        var leaf=tree+Vector3(rng.randf_range(-4.5,4.5),.026,rng.randf_range(-2.8,6.))
        piece(0,leaf,Vector3(.116,.02,.094),accent,0,Basis(Vector3.UP,i*.853))
    for i in 10:
        var leaf=node101(BoxMesh.new(),tree+Vector3(rng.randf_range(-2.7,2.7),1.,rng.randf_range(.2,2.4)),Vector3(.11,.025,.094),"ffe297")
        leaf.set_meta("s",.41*i)
        moving.append(leaf)
    for side in [-1,1]:
        edge(10.48*side,-9.5,.82,8.74)
        for i in 16:
            for j in 7:
                var p=Vector3(side*10.48,.44+j*.47,-5.37-i*.54)
                box(p,Vector3(.68,.43,.51),["953f32","326054","844734","4f413c"][(i*7+j*3)%4])
                box(p+Vector3(-side*.356,.08,0),Vector3(.025,.076,.33),gold)
                box(p+Vector3(-side*.356,-.063,0),Vector3(.025,.045,.32),dark)

func tank():
    var sides=[]
    var c=Vector3(0,0,-10.)
    for i in 32:
        var a=TAU*(i+.5)/32.
        sides.append([-sin(a)*10.05,cos(a)*10.05-10.])
    shape(sides,9.6)
    home=Vector2(1.6,-2.85)
    entry_yaw=.19
    entry_pitch=-.246
    set_pins(Vector3(0,1.03,-6.48),Vector2(6.84,-11.7))
    disk(c,3.59)
    rod(c,c+Vector3.UP*.57,3.35,"1d4054")
    rod(c+Vector3.UP*8.44,c+Vector3.UP*9.6,3.33,dark)
    for y in [.64,1.,8.42,8.64]:hoop(c+Vector3.UP*y,3.41,accent,.043,2)
    for r in [4.06,6.5,9.67]:
        hoop(c+Vector3.UP*.027,r,accent,.023,2)
        hoop(c+Vector3.UP*9.33,r,"66a8ff",.054,2)
    for i in 16:
        var a=i*PI*.125
        var ray=Vector3(sin(a),0,cos(a))
        rod(c+ray*3.4,c+ray*3.4+Vector3.UP, .042,"678fa4")
        rod(c+ray*3.32+Vector3.UP*8.5,c+ray*9.98+Vector3.UP*9.49,.11,"4d8f9a")
        if i!=0:
            var p=c+ray*9.84
            rod(p+Vector3.UP*.48,p+Vector3.UP*7.56,.063,"2af3f7",2)
    var glass=CylinderMesh.new()
    glass.radial_segments=48
    glass.cap_top=false
    glass.cap_bottom=false
    var water=node101(glass,c+Vector3.UP*4.48,Vector3(6.41,4.,6.41),"2a99e6")
    water.material_override.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
    water.material_override.albedo_color=Color(.14,.67,.85,.17)
    for i in 130:
        var a=rng.randf()*TAU
        var p=c+Vector3(sin(a),0,cos(a))*rng.randf_range(.08,2.87)+Vector3.UP*.57
        var tip=p+Vector3(.17,rng.randf_range(.25,1.72),.14)
        var ink=["36ca9b","ff6d96","f08d5b","a666c0"][i%4]
        rod(p,tip,.072,ink)
        for j in [-1,1]:
            var v=tip+Vector3(.185*j,-.11,.03)
            rod(tip.lerp(p,.53),v,.042,ink)
            rod(v,v+Vector3.UP*.17,.032,ink)
        orb(tip+Vector3.UP*rng.randf_range(.1,5.46),Vector3.ONE*rng.randf_range(.024,.071),"beffff",2)
    focus=node101(CylinderMesh.new(),stage,Vector3(.27,.136,.27),"87faff")
    wheel(stage,.34,"fca352")
    for i in 69:
        var a=rng.randf()*TAU
        var f=c+Vector3(sin(a)*2.74,rng.randf_range(2.5,7.7),cos(a)*2.74)
        orb(f,Vector3(.165,.077,.064),"ffe881")
        box(f-Vector3(.17,0,0),Vector3(.118,.12,.035),accent,2,.78)
    for i in [5,7,9,11]:
        var a=TAU*i/16.
        var pos=c+Vector3(sin(a)*9.15,.49,cos(a)*9.15)
        piece(0,pos,Vector3(2.17,.16,.74),"5499a2",0,Basis(Vector3.UP,a))
        rod(pos,pos-Vector3.UP*.49,.22,dark)
        disk(pos,1.04)
    var p=c+Vector3(.14,4.45,.32)

    orb(p,Vector3(2.8,.88,.94),"366490")
    orb(p+Vector3(.33,-.27,.16),Vector3(2.53,.64,.84),"bce1df")
    orb(p+Vector3(1.91,.05,.69),Vector3(.071,.069,.04),dark)
    for side in [-1,1]:
        var fin=p+Vector3(.06,-.59,side*.9)
        rod(fin,fin+Vector3(-.94,-.36,side*.6),.145,"31547a")
        rod(p-Vector3(2.32,0,0),p+Vector3(-3.69,.38,side*.93),.19,"4a7097")
    for i in 21:
        var bubble=node101(SphereMesh.new(),Vector3(0,rng.randf_range(1.85,4.63),-8.24),Vector3(.35,.09,.08),"84ddd9")
        bubble.set_meta("x",rng.randf_range(-1.42,1.42))
        moving.append(bubble)

func cinema():
    shape([[-5.6,0],[-11.2,-12],[-11.2,-18],[11.2,-18],[11.2,-12],[7.1,-5],[10.4,-5],[10.4,0]],8.6)
    home=Vector2(-.54,-2.32)
    entry_pitch=.064
    entry_yaw=-.163
    set_pins(Vector3(-2.4,1.,-5.29),Vector2(8.21,-2.51))
    focus=node101(BoxMesh.new(),stage,Vector3(.51,.25,.042),"fcba5b")
    # The booth opens to the rear aisle and looks across the screen.
    edge(8.64,-4.88,3.46,.44)
    edge(6.89,-4.13,.27,1.57)
    box(Vector3(8.64,1.,-4.88),Vector3(3.46,2.,.4),dark)
    box(Vector3(8.64,4.77,-4.88),Vector3(3.46,3.32,.4),dark)
    box(Vector3(6.98,3.15,-4.13),Vector3(.31,6.33,1.63),dark)
    box(Vector3(7.02,4.3,-1.66),Vector3(.28,2.68,3.34),"85213a")
    letters(Vector3(6.82,3.49,-1.66),"放映间     /     BOOTH",.22,"ffd582",-PI*.5)
    for j in 3:
        var x=7.32+j*1.19
        box(Vector3(x,1.73,-.189),Vector3(1.11,2.47,.13),"4a1c32")
        box(Vector3(x,1.73,-.27),Vector3(.97,2.29,.078),["862b30","383d65","b67345"][j])
        orb(Vector3(x,2.,-.33),Vector3(.412,.408,.024),accent,2)
    hanging(Vector3(8.37,3.72,-2.23),8.6,.239)
    var proj=Vector3(8.3,2.35,-4.53)
    box(proj,Vector3(1.,.62,.71),"212330")
    for q in [-1,1]:
        wheel(proj+Vector3(q*.41,.56,.4),.387,accent)
        rod(proj+Vector3(q*.41,.56,.3),proj+Vector3(q*.41,.56,.41),.258,"707783")
    rod(proj+Vector3(-.37,0,-.37),proj+Vector3(-.92,.14,-.88),.239,"eec682",2)
    for side in [-1,1]:
        var start=Vector2(5.6*side,0)
        var far=Vector2(11.2*side,-12.)
        for j in 27:
            var p=start.lerp(far,j/26.)
            if side<0 or p.y< -5.4:
                rod(point(p),point(p,8.45),.31,"942340" if j%2 else "681327")
                if j%6==0:hanging(point(p+Vector2(-side*.55,0),2.87),8.6,.16)
        for j in 12:
            var p=Vector3(10.93*side,0,-12.-j*.5)
            rod(p,p+Vector3.UP*8.56,.31,"942340" if j%2 else "681327")
        for j in 10:
            rod(Vector3(side*(10.31-.34*j),0,-17.02-.09*j),Vector3(side*(10.31-.34*j),8.49,-17.02-.09*j),.28,"9a1a36" if j%2 else "751632")
        for row in 6:
            var z=-3.58-row*1.69
            var n=5+floori(row*.81)
            for k in n:
                var x=.53+.838*k+(1.38 if k>=3 else 0.)
                var at=Vector3(side*x,.468,z-.031*x*x)
                var turn=atan2(side*x,20.-row*1.22)
                var basis=Basis(Vector3.UP,turn)
                var special=side<0 and row==1 and k==2
                var cloth=gold if special else "ad243c" if row%2 else "c43a52"
                if special:
                    stage=at+Vector3(0,.605,.061)
                    anchor=xz(stage)
                    focus.position=stage
                edge(at.x,at.z,.70,.705)
                piece(0,at,Vector3(.693,.15,.67),cloth,0,basis)
                piece(0,at+basis*Vector3(0,.31,.29),Vector3(.71,.86,.175),cloth,0,basis)
                piece(0,at+basis*Vector3(.35,.104,0),Vector3(.089,.18,.64),dark,0,basis)
                piece(0,at-Vector3.UP*.265,Vector3(.39,.46,.26),dark,0,basis)
                if k==n-1:
                    box(at+Vector3(side*.44,-.437,0),Vector3(.095,.046,.6),accent,2)
    for r in 4:
        var z=-13.8-r*.64
        box(Vector3(0,7.65+.18*r,z),Vector3(15.2,.22,.13),accent,2)
    edge(0,-17.32,22.,1.86)
    box(Vector3(0,.34,-17.32),Vector3(22.,.68,1.86),dark)
    box(Vector3(0,4.08,-17.41),Vector3(14.93,6.99,.2),dark)
    box(Vector3(0,4.08,-17.23),Vector3(14.38,6.53,.09),"64859c",4)
    var p=Vector3(.64,3.54,-16.95)
    box(p-Vector3(.61,.92,.02),Vector3(14.28,.09,.1),"cfb796")
    for i in 14:
        box(Vector3(-6.5+i,1.91,-17.07),Vector3(.08,1.33,.08),"283446")
        box(Vector3(-6.4+i*.95,4.4+sin(i*.56),-17.15),Vector3(.016,1.4,.02),"abcddb",0,.24)

    box(p,Vector3(.65,1.76,.08),dark)
    orb(p+Vector3.UP*1.016,Vector3(.4,.4,.11),dark)
    rod(p+Vector3(-.38,.1,.14),p+Vector3(-1.19,.78,.14),.065,dark)
    rod(p+Vector3(-1.19,.67,.14),p+Vector3(-1.19,1.69,.14),.045,dark)
    orb(p+Vector3(-1.19,1.66,.11),Vector3(1.74,.54,.21),"fcc850",2)
    letters(Vector3(3.86,1.28,-16.75),"017   /   024",.2,"fff0c4")

func tower():
    shape([[-5,0],[-7.8,-2.1],[-7.8,-16.9],[-5,-19],[5,-19],[7.8,-16.9],[7.8,-2.1],[5,0]],21.)
    home=Vector2(-1.78,-2.66)
    entry_yaw=-.22
    entry_pitch=-.39
    set_pins(Vector3(2.68,1.,-3.88),Vector2(-2.2,-16.46))
    # The north landing is 3.6 m higher than the entrance. Identical
    # stepped runs slope down from it on either side of the open shaft.
    edge(0,-9.5,7.76,10.13)
    box(Vector3(0,-.18,-2.25),Vector3(15.6,.36,4.5),color,1)
    box(Vector3(0,3.42,-16.75),Vector3(15.6,.36,4.5),color,1)
    box(Vector3(0,-5.55,-9.5),Vector3(15.6,.2,20),dark)
    for side in [-1,1]:
        box(Vector3(3.81*side,-2.8,-9.5),Vector3(.12,5.62,10.03),"513628")
        for j in 24:
            var z=-4.5-(j+.5)*10./24.
            box(Vector3(3.81*side,.075*j,z),Vector3(.13,.15*j+.071,.42),"77402b")
        for i in 4:
            var p=Vector3(side*3.7,-2.9,-5.44-2.57*i)
            rod(p-Vector3.UP*2.55,p+Vector3.UP*2.49,.047,gold,2)
        for j in 24:
            var at=Vector3(side*5.81,.15*j,-4.5-(j+.5)*10./24.)
            box(at,Vector3(3.98,.3,.418),["995237","865b42"][j%2])
            box(at+Vector3(0,.151,.192),Vector3(3.96,.025,.029),gold,2)
            if j%3==0:
                var pt=at-Vector3(side*1.94,0,0)
                rod(pt,pt+Vector3.UP*1.12,.048,accent)
        var a=Vector3(side*3.89,1.08,-4.5)
        var b=a+Vector3(0,3.6,-10.)
        rod(a,b,.072,gold)
        rod(a-Vector3.UP*.54,b-Vector3.UP*.54,.043,dark)
        for y in [0.,3.6]:
            var z=-4.5-y/.36
            for t in [.51,1.08]:
                rod(Vector3(0,y+t,z),Vector3(side*3.9,y+t,z),.052,gold)
            for j in 4:
                var at=Vector3(j*side,y,z)
                rod(at,at+Vector3.UP*1.08,.041,dark)
        for i in 4:
            var p=Vector3(side*6.8,0,-4.6-i*3.4)
            rod(p,p+Vector3.UP*21.,.21,dark)
            hanging(p+Vector3.UP*(3.12+i*1.31),20.9,.237)
            for y in [8.,14.,18.]:
                box(p+Vector3.UP*y,Vector3(1.54,.32,3.4),dark)
                box(p+Vector3.UP*(y+.31),Vector3(1.57,.085,3.4),gold)
        for y in [11.,15.,19.]:
            var p=Vector3(side*5.51,y,-9.51)
            wheel(p,1.55,"c2924d",2)
            rod(p,p+Vector3(0,0,.1),1.11,"956345")
    for j in 3:
        var frame=Vector3((j-1)*3.1,6.05,-18.78)
        box(frame,Vector3(2.13,3.66,.16),"8c573d")
        box(frame+Vector3.BACK*.14,Vector3(1.91,3.48,.044),"e99e50",2)
        box(frame+Vector3.BACK*.21,Vector3(.055,3.48,.08),dark)
        box(frame+Vector3.BACK*.21,Vector3(1.91,.07,.08),dark)
    for j in 2:
        var z=-4.5-j*10.
        box(Vector3(0,-2.75+j*1.8,z),Vector3(7.58,5.5+j*3.6,.14),dark)

    wheel(stage+Vector3.UP*.32,.288,gold)
    edge(2.68,-3.88,1.16,.61)
    box(stage-Vector3.UP*.48,Vector3(1.21,.96,.63),dark)
    var center=Vector3(0,0,-9.5)
    rod(center-Vector3.UP*5.,center+Vector3.UP*21.,.34,"76493c")
    for i in 6:
        var p=center+Vector3.UP*(i*3.33-2.44)
        hoop(p,2.43,"ba8a49",.097)
        for j in 16:
            var ray=Vector3(sin(j*PI*.125),0,cos(j*PI*.125))
            piece(0,p+ray*2.63,Vector3(.34,.29,.48),gold,0,Basis(Vector3.UP,j*PI*.125))
            if j%4==0:rod(p,p+ray*2.43,.079,gold)
        for j in 4:
            var q=center+Vector3(2.73*sin(.36+j*PI*.5),0,2.73*cos(.36+j*PI*.5))
            if i==0:rod(q-Vector3.UP*5.,q+Vector3.UP*21.,.049,accent)
    var hub=Vector3(0,5.14,-6.49)

    rod(hub-Vector3(0,0,.24),hub,2.67,dark)
    wheel(hub,2.73,accent)
    for i in 60:
        var ray=Vector3(sin(i*TAU/60.),cos(i*TAU/60.),0)
        box(hub+ray*2.33,Vector3(.043,.32 if i%5==0 else .095,.047),accent,2,i*TAU/60.)
        if i%5==0:letters(hub+ray*1.94+Vector3(0,0,.09),str(12-i/5),.26,"fbd589")
    rod(hub+Vector3(0,0,.045),hub+Vector3(1.13,.77,.045),.048,gold)
    rod(hub+Vector3(0,0,.045),hub+Vector3(-1.13,1.44,.045),.045,gold)
    moving.append(node101(BoxMesh.new(),hub+Vector3(0,0,.13),Vector3(.029,4.4,.036),"ff8667"))
    orb(hub+Vector3(0,0,.21),Vector3.ONE*.16,gold)

func bowl(p):
    orb(p,Vector3(.238,.147,.238),"edd2a1")
    orb(p+Vector3(0,.074,0),Vector3(.226,.084,.226),"b35825")
    orb(p+Vector3(.027,.151,0),Vector3(.12,.021,.107),"fff5ce")
    orb(p+Vector3(.017,.169,0),Vector3(.063,.031,.063),"ffbb38")
    for i in 2:
        rod(p+Vector3(.08+.04*i,.12,.07),p+Vector3(.22+.04*i,.52,-.11),.008,dark)

func noodles():
    shape([[-6,0],[-6,-15],[14,-15],[14,-6],[4,-6],[4,0]],5.74)
    home=Vector2(-.32,-2.85)
    entry_yaw=-.11
    entry_pitch=-.048
    set_pins(Vector3(8,.82,-9.18),Vector2(-.47,-10.96))
    # A long open kitchen turns the corner with the dining room.
    edge(-4.58,-8.99,2.73,11.5)
    edge(-1.8,-13.82,8.29,2.)
    edge(2.25,-11.83,.71,3.85)
    edge(-.35,-10.08,5.48,1.05)
    for k in 3:
        var v=[Vector3(-3.73,.54,-6.57),Vector3(-.63,.54,-10.08),Vector3(2.25,.54,-11.85)][k]
        var w=[Vector3(1.18,1.08,7.38),Vector3(6.05,1.08,1.07),Vector3(.91,1.08,4.47)][k]
        box(v,w,"93472d")
        box(v+Vector3.UP*.58,Vector3(w.x+.08,.09,w.z+.09),"d79552")
    for i in 7:
        var x=-4.4+i
        box(Vector3(x,3.77,-9.87),Vector3(.96,1.28+.19*sin(i),.08),"a32722")
        hanging(Vector3(x,4.83,-9.82),5.72,.237)
        if absf(x+.47)>.65:bowl(Vector3(x,1.32,-10.))
        box(Vector3(x,.52,-14.24),Vector3(.96,1.05,1.29),"5b4541")
        var pot=Vector3(x,1.07,-14.23)
        rod(pot,pot+Vector3.UP*.43,.36,"b3a498")
        rod(pot+Vector3.UP*.44,pot+Vector3.UP*.46,.38,"d7ba8f")
        for j in 4:
            var steam=node101(SphereMesh.new(),pot+Vector3(0,0,.03*j),Vector3(.046,.19,.04),"fcddc7")
            steam.set_meta("s",j*.27)
            steam.set_meta("x",x+.1)
            moving.append(steam)
    box(Vector3(-1.,3.56,-14.37),Vector3(7.48,.54,1.21),"a08e7a")
    box(Vector3(-.9,4.81,-14.47),Vector3(3.47,2.16,.82),"756b5f")
    letters(Vector3(-1.3,3.81,-9.79),"深    夜    食    堂     /     23 : 59",.389,"fff0c9")
    for j in 5:
        box(Vector3(-5.76,2.17,-3.49-j*1.41),Vector3(.095,2.58,1.32),"1c2d46")
        hanging(Vector3(-4.27,3.48,-3.49-j*1.41),5.7,.178)
    for i in 6:
        var x=3.88+i*1.76
        box(Vector3(x,2.41,-14.82),Vector3(1.64,3.36,.12),"273a51")
        for j in 18:
            var p=Vector3(x+rng.randf_range(-.7,.7),rng.randf_range(1.,3.94),-14.73)
            rod(p,p+Vector3(.037,-.215,0),.007,"9bb5d4")
    for v in [Vector2(1.94,-3.21),Vector2(.78,-7.25),Vector2(4.7,-7.79),Vector2(4.94,-12.89),Vector2(8.,-9.18),Vector2(11.64,-12.69),Vector2(11.94,-7.88)]:
        var p=point(v,.82)
        var is_task=v==anchor
        disk(p,1.12)
        hanging(p+Vector3.UP*2.37,5.72,.254)
        if is_task:
            box(p,Vector3(1.98,.11,1.14),"cd9a6a")
            box(p+Vector3(.32,.091,.059),Vector3(.67,.073,.47),"204464")
            box(p+Vector3(.32,.16,.059),Vector3(.67,.063,.47),"e5d0ad")
            bowl(p+Vector3(.32,.31,.059))
            bowl(p+Vector3(-.34,.2,.08))
        else:
            rod(p-Vector3.UP*.055,p+Vector3.UP*.04,.83,"bc713f")
            bowl(p+Vector3(.28,.187,0))
        rod(p-Vector3.UP*.82,p,.17,"583135")
        for i in [-1,1]:
            var seat=p+Vector3(0,-.398,i*.984)
            rod(seat,seat-Vector3.UP*.42,.21,"572f31")
            orb(seat,Vector3(.328,.085,.328),"873029")
    var p=Vector3(1.73,1.07,-3.21)

    orb(p,Vector3(.44,.24,.21),"d98738")
    orb(p+Vector3(-.38,.22,.04),Vector3(.232,.188,.219),"efa643")
    for i in [-1,1]:
        orb(p+Vector3(-.38+i*.128,.39,.04),Vector3(.084,.12,.046),"df7a46")
        orb(p+Vector3(-.38+i*.082,.22,.246),Vector3(.018,.023,.013),dark)

func machine(pos,turn,index):
    var b=Basis(Vector3.UP,turn)
    var cyan="22e8ec" if index%2 else "ff3bc0"
    var p=point(pos,.83)
    var x=b.x
    var y=b.y
    var z=b.z
    piece(0,p,Vector3(1.32,1.66,1.12),"352754",0,b)
    piece(0,p+y*.94,Vector3(1.49,1.57,.97),"271c48",0,b)
    piece(0,p+y*.967+z*.512,Vector3(1.3,1.16,.095),cyan,2,b)
    piece(0,p+y*.967+z*.56,Vector3(1.21,1.074,.068),"120e28",0,b)
    piece(0,p+y*1.79,Vector3(1.3,.064,1.1),cyan,2,b)
    piece(0,p+y*.14+z*.67,Vector3(1.42,.158,.52),cyan,2,b)
    for k in 7:
        var h=sin(k*.88+index*.83)*.258
        piece(0,p+y*(1.+h)+x*(k*.14-.42)+z*.607,Vector3(.105,.123,.06),cyan,2,b)
    for j in 3:orb(p+y*.252+z*.672+x*(j*.145+.094),Vector3(.054,.033,.054),"ffe057")
    var joy=p+y*.394+z*.67-x*.347
    rod(joy,joy-y*.24,.023,gold)
    orb(joy,Vector3.ONE*.085,"fb365d")
    var start=pos+xz(z)*.16
    if absf(x.x)>.5:edge(start.x,start.y,1.48,1.54)
    else:edge(start.x,start.y,1.54,1.48)

func arcade():
    shape([[-6,0],[-6,-4],[-11,-4],[-11,-13],[-5,-13],[-5,-18],[8,-18],[8,-11],[12,-11],[12,-3],[6,-3],[6,0]],7.4)
    home=Vector2(-.73,-2.92)
    entry_yaw=.218
    entry_pitch=-.113
    set_pins(Vector3(-5.,1.04,-7.88),Vector2(5.,-14.94))
    for ix in ring.size():
        for y in [1.07,4.04,4.32,5.92]:
            if ix!=0 or y>2.:line(ring[ix-1],ring[ix],y,.063,.28,"e83bb6" if ix%3==0 else "1bcedc",2)
    for j in 3:
        var r=1.48+j*.56
        var h=4.71+j*.39
        for i in 6:
            var u=Vector2(sin(i*PI/3),cos(i*PI/3))*r
            var v=Vector2(sin((i+1)*PI/3),cos((i+1)*PI/3))*r
            line(u+Vector2(-5,-8.7),v+Vector2(-5,-8.7),h,.127,.18,"16defb" if j%2 else "f737ce",2)
    for i in 5:
        line(Vector2(-.16+i*.18,-6.43),Vector2(-.16+i*.18,-13.72),.013,.013,.042,"4a7dc9" if i%2 else "792f94",2)
        line(Vector2(-.16+i*.18,-13.72),Vector2(1.91+i*.18,-15.79),.013,.013,.042,"4a7dc9" if i%2 else "792f94",2)
        var p=Vector3(-8.58+4.05*i,6.44,-8.13)
        box(p,Vector3(.09,.123,7.78),"e538ae",2)
    for j in 4:
        machine(Vector2(-9.44,-5.31-j*1.6),PI*.5,j)
        machine(Vector2(10.48,-4.43-j*1.6),-PI*.5,j)
    for j in 3:
        machine(Vector2(3.+j*1.56,-4.),0,j)
        machine(Vector2(-3.43+j*1.56,-15.44),0,j)
        machine(Vector2(1.67,-7.3-j*1.56),-PI*.5,j)
        machine(Vector2(3.,-7.3-j*1.56),PI*.5,j+1)
        machine(Vector2(4.+j*1.56,-12.68),PI,j+1)
    for j in 2:
        machine(Vector2(-3.87+j*1.56,-4.51),0,j)
        machine(Vector2(-2.77+j*1.56,-11.81),0,j)
        machine(Vector2(6.67+j*1.56,-8.9),0,j+1)
    edge(-5.,-8.93,3.25,2.64)
    var base=Vector3(-5.,.52,-8.91)
    box(base,Vector3(3.25,1.04,2.35),"38245a")
    box(base+Vector3.UP*.52,Vector3(3.27,.077,2.45),"ff3fbf",2)
    box(base+Vector3.UP*1.76,Vector3(3.32,2.54,1.38),dark)
    box(base+Vector3.UP*1.73,Vector3(3.11,2.32,1.43),"21ebe4",2)
    box(base+Vector3.UP*1.73,Vector3(3.,2.21,1.56),"18142e")
    for i in [-1,1]:
        var p=stage+Vector3(.625*i,.32,0)
        rod(p,p-Vector3.UP*.3,.042,gold)
        orb(p,Vector3.ONE*.125,"fb355d")
        box(base+Vector3(i*1.33,1.5,.83),Vector3(.074,.58,.061),"ff47c8",2)
    letters(base+Vector3(0,2.45,.84),"G–00    /    100%   ·   00",.183,"ff68ba")
    moving.append(node101(SphereMesh.new(),base+Vector3(0,1.72,.93),Vector3.ONE*.245,"ffe675"))
    letters(Vector3(4.57,3.97,-17.79),"PLAYER   TWO    /    02",.42,"83fffb")
    for i in 4:
        var p=Vector3(1.73+1.72*i,0,-17.66)
        rod(p,p+Vector3.UP*2.87,.146,"a142eb",2)


func station():
    shape([[-5,0],[-5,-4],[-17,-4],[-17,-12],[17,-12],[17,-1],[8,-1],[8,-4],[5,-4],[5,0]],0.)
    set_pins(Vector3(-9.,1.07,-11.24),Vector2(11.63,-3.21))
    home=Vector2(1.44,-3.31)
    entry_yaw=.73
    entry_pitch=-.115
    # The track is entirely outside the island platform, open on four sides.
    orb(Vector3.ZERO,Vector3(42.,36.,42.),"5788d6",3)
    orb(Vector3(-27.,8.,-24.),Vector3.ONE*3.06,"ffeeaa",2)
    box(Vector3(0,-.74,-13.96),Vector3(52.,.48,3.77),"536373")
    for i in [-1,1]:
        box(Vector3(0,-.45,-13.95+.88*i),Vector3(52.,.16,.12),dark)
    box(Vector3(0,.016,-11.31),Vector3(34.,.02,.147),gold,2)
    for j in 52:
        box(Vector3(-16.65+j*.65,.026,-10.93),Vector3(.44,.031,.145),"ebdfb0")
    for i in 18:
        var x=-16.86+i*1.95
        var p=Vector3(x,1.41,-14.)
        box(p,Vector3(1.931,3.47,3.57),"d9e2dd")
        box(p+Vector3.UP*1.76,Vector3(1.948,.235,3.3),"7596a0")
        box(p+Vector3(0,-.88,1.796),Vector3(1.947,.164,.063),"a3473b")
        box(p+Vector3(0,.89,1.796),Vector3(1.947,1.57,.068),"21354c")
        box(p+Vector3(0,.81,1.842),Vector3(1.46,1.13,.049),"ffe2b0",2)
        if i%5==1:
            box(p+Vector3(0,.1,1.89),Vector3(1.63,2.69,.13),dark)
            for s in [-1,1]:
                box(p+Vector3(.387*s,.115,1.969),Vector3(.73,2.51,.046),"83acb3")
                box(p+Vector3(.387*s,.65,2.014),Vector3(.49,.92,.046),"3b5169")
        if i%5==4:letters(p+Vector3(-.48,-.405,1.89),"%02d"%(i/5+1),.291,"fff7de")
    for s in [-1,1]:
        var p=Vector3(s*17.82,1.25,-14.)
        orb(p,Vector3(2.75,1.65,1.82),"dde1d8")
        orb(p+Vector3(.49*s,.41,.1),Vector3(2.13,1.,1.85),"254655")
    for k in 4:
        var x=-1.67+k*4.67
        var a=Vector3(x,0,-6.71)
        disk(a,.25)
        rod(a,a+Vector3.UP*4.31,.151,dark)
        for s in [-1,1]:
            rod(a+Vector3.UP*3.2,a+Vector3(0,4.87,s*2.66),.089,dark)
        rod(a+Vector3(0,4.21,0),a+Vector3(0,5.,3.37),.108,dark)
        rod(a+Vector3(0,4.21,0),a+Vector3(0,5.,-4.71),.108,dark)
    for j in 23:
        var z=(j-13)*.35
        var p=Vector3(5.31,4.38+absf(z)*.187,-6.71+z)
        box(p,Vector3(18.44,.13,.34),"466079" if j%2 else "7995a2")
        if j%6==1:box(p-Vector3.UP*.097,Vector3(18.,.073,.09),"fff1bd",2)
    edge(-9,-11.24,1.7,1.05)
    box(stage,Vector3(1.71,.12,1.02),"906041")
    for i in [-1,1]:box(stage+Vector3(i*.65,-.54,0),Vector3(.095,1.07,.71),dark)
    focus=node101(BoxMesh.new(),stage,Vector3(.42,.257,.047),"fff4ca")
    rod(stage+Vector3(.47,.07,0),stage+Vector3(.47,.33,0),.121,"ede1d2")
    edge(12.56,-1.65,8.,.83)
    box(Vector3(12.56,1.74,-1.65),Vector3(8.,3.48,.64),dark)
    letters(Vector3(12.56,2.84,-2.01),"候车室     /     LOUNGE",.299,"ffe9af",PI)
    for x in [9.37,11.51,13.64,15.78]:
        box(Vector3(x,1.47,-1.988),Vector3(1.91,1.95,.061),"8297b8")
        box(Vector3(x,1.47,-2.034),Vector3(1.76,1.76,.043),"e8d7ad",2)
        box(Vector3(x,1.47,-2.071),Vector3(.058,1.79,.053),dark)
    for x in [-12.,-6.,6.,10.,14.]:
        var z=-5.16
        edge(x,z,2.96,.73)
        var p=Vector3(x,.51,z)
        box(p,Vector3(2.96,.147,.65),"b07e59")
        for j in 3:box(p+Vector3(0,.21+j*.164,.31),Vector3(2.96,.133,.089),"985e38")
        for s in [-1,1]:
            rod(p+Vector3(s,0,0),p+Vector3(s,-.51,0),.074,dark)
    var notice=Vector3(5.31,3.47,-6.68)
    box(notice,Vector3(4.77,1.7,.19),dark)
    for i in 3:
        var p=notice+Vector3(0,.479-i*.466,.112)
        letters(p,["01     SPRING      12:05","02     SUMMER     14:06","03     HOME        16:07"][i],.246,"ffeda7")
    for i in 245:
        var a=rng.randf()*TAU
        var r=rng.randf_range(17.,33.)
        var p=Vector3(r*sin(a),rng.randf_range(-3.2,3.8),r*cos(a))
        if absf(p.x)<20 and p.z<0:p.z-=11.
        if absf(p.x)<18 and p.z<1 and p.z> -16:continue
        orb(p,Vector3(3.42,2.11,2.39),["ffecc9","d5e2e8","fefffa","bacfdd"][i%4])
    for i in 18:
        var cloud=node101(SphereMesh.new(),Vector3(0,-.9+(i%5)*.41,-21.-i%3),Vector3(6.8,3.88,6.7),"fffbe8")
        cloud.set_meta("x",-25.+i*3.)
        moving.append(cloud)
