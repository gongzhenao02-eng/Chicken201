extends Node3D
# Local -Z points into the gallery, +X is the visitor's right.
const ROOT="res://pack/gallery94/"
const BRASS="bd8d4d"
var mats={}
var mini={}
var works=[]
var wall
var visitor
var painter
var night_frame
var request_card=""
var active_card=""
var rim
var view
var panes={}
var sparkles=[]
var current_sky=""
var return_mark
var pending94
var token94=-1

class Artwork:
    var file:String
    var image:Image
    func decode():
        var result=Image.new()
        var bytes=FileAccess.get_file_as_bytes(file)
        if file.ends_with(".png.bytes"):
            if result.load_png_from_buffer(bytes)!=OK:return
            result.resize(768,480,Image.INTERPOLATE_BILINEAR)
        elif result.load_webp_from_buffer(bytes)!=OK:return
        result.generate_mipmaps()
        image=result
var cam=Camera3D.new()
var font
var en=false

func paint(hex,kind=0):
    var key=hex+str(kind)
    if not mats.has(key):
        var mat=ShaderMaterial.new()
        mat.shader=preload("res://gallery94.gdshader")
        mat.set_shader_parameter("tint",Color(hex))
        mat.set_shader_parameter("kind",kind)
        mats[key]=mat
    return mats[key]

func put(parent,mesh,pos,mat):
    var m=MeshInstance3D.new()
    m.mesh=mesh
    m.material_override=mat
    m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    parent.add_child(m)
    m.position=pos
    return m

func block(parent,p,size,hex,kind=0):
    var m=BoxMesh.new()
    m.size=size
    return put(parent,m,p,paint(hex,kind))

func oval(parent,p,size,hex):
    var m=SphereMesh.new()
    m.radial_segments=14
    m.rings=8
    var obj=put(parent,m,p,paint(hex))
    obj.scale=size*2.
    return obj

func limb(parent,a,b,r,hex):
    var m=CylinderMesh.new()
    m.radial_segments=10
    m.rings=1
    m.top_radius=r*.84
    m.bottom_radius=r
    m.height=a.distance_to(b)
    var n=put(parent,m,(a+b)*.5,paint(hex))
    n.quaternion=Quaternion(Vector3.UP,(b-a).normalized())
    return n

func sign94(parent,p,t,sz,hex):
    var n=Label3D.new()
    n.text=t
    n.font_size=42
    if font:n.font=font
    n.pixel_size=sz/42.
    n.outline_size=0
    n.modulate=Color(hex)
    n.double_sided=false
    parent.add_child(n)
    n.position=p
    return n

func station(parent,p,yaw=0.):
    var n=Node3D.new()
    parent.add_child(n)
    n.position=p
    n.rotation.y=yaw
    return n

func plate(parent,p,size,tex):
    var q=QuadMesh.new()
    q.size=size
    var m=StandardMaterial3D.new()
    m.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
    m.albedo_texture=tex
    m.texture_filter=BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
    return put(parent,q,p,m)

func texture94(name):
    var path=ROOT+name+".bytes"
    if not FileAccess.file_exists(path):return null
    var im=Image.new()
    if im.load_webp_from_buffer(FileAccess.get_file_as_bytes(path))!=OK:return null
    im.generate_mipmaps()
    return ImageTexture.create_from_image(im)

func exhibit(row):
    var last=row.id=="END"
    var side=-1 if row.id.begins_with("L") else 1
    var art=texture94(row.small)
    if not art:
        if last:return false
        var unavailable=station(self,Vector3(side*3.48,1.56,-row.s),-side*PI*.5)
        block(unavailable,Vector3.ZERO,Vector3(2.12,.58,.045),"936f41",2)
        sign94(unavailable,Vector3(0,0,.03),row.id+"  ·  "+("Unavailable" if en else "作品暂缺"),.134,"ffe2ac")
        return true
    var ratio=art.get_size().aspect()
    var w=4.6 if last else minf(2.79,2.06*ratio)
    var h=w/ratio
    var pos=Vector3(0,2.55,-83.88) if last else Vector3(side*3.48,1.56,-row.s)
    var frame=station(self,pos,0. if last else -side*PI*.5)
    block(frame,Vector3(.024,-.047,-.046),Vector3(w+.23,h+.22,.042),"30241f")
    block(frame,Vector3.ZERO,Vector3(w+.18,h+.18,.115),"705032",2)
    block(frame,Vector3(0,0,.068),Vector3(w+.065,h+.065,.027),"eadbc0")
    for i in 4:
        var d=-1 if i<2 else 1
        var along=i%2==0
        var at=Vector3(0,d*(h*.5+.068),.072) if along else Vector3(d*(w*.5+.068),0,.072)
        var extent=Vector3(w+.18,.054,.049) if along else Vector3(.054,h+.18,.049)
        block(frame,at,extent,BRASS,7+i if last else 2)
    var canvas=plate(frame,Vector3(0,0,.085),Vector2(w,h),art)
    var tag=Vector3(-.25,-h*.5-.36,-.077) if last else Vector3(w*.5+.51,-.39,-.077)
    block(frame,tag,Vector3(.608,.242,.037),"c99f64",2)
    sign94(frame,tag+Vector3(0,.048,.023),row.id+"   "+row.year,.043,"35271c")
    var label=row.en if en else row.zh
    sign94(frame,tag+Vector3(0,-.039,.023),label,minf(.052,.65/maxi(1,label.length())),"231d16")
    works.append({"row":row,"at":Vector2(pos.x,pos.z),"canvas":canvas.material_override,"small":art,"full":null})
    return true

func show_card(index):
    if index in [0,1,2]:
        request_card=ROOT+"card"+str(index)+".png.bytes"
        if not FileAccess.file_exists(request_card):request_card=""

func stream(eye,look):
    # At most one decode per frame. The remaining miniatures never disappear.
    var chosen
    var best=INF
    for item in works:
        var delta=item.at-eye
        var d=delta.length()
        if d>14. and item.full:
            item.canvas.albedo_texture=item.small
            item.full=null
        if d<best and d<10. and not item.full and delta.dot(look)>-.4:
            chosen=item
            best=d
    if token94>=0:
        if not WorkerThreadPool.is_task_completed(token94):return
        WorkerThreadPool.wait_for_task_completion(token94)
        token94=-1
        if pending94.file==request_card:
            active_card=request_card
            if pending94.image:
                night_frame.material_override.albedo_texture=ImageTexture.create_from_image(pending94.image)
                night_frame.show()
        for item in works:
            if pending94.file==ROOT+item.row.file+".bytes" and not item.full and eye.distance_to(item.at)<14. and pending94.image:
                item.full=ImageTexture.create_from_image(pending94.image)
                item.canvas.albedo_texture=item.full
        pending94=null
        return
    var need_card=request_card!="" and request_card!=active_card
    if chosen or need_card:
        # Decode only pixels off-thread. GPU upload and material changes
        # are confined to the main thread, after checking distance again.
        pending94=Artwork.new()
        pending94.file=request_card if need_card else ROOT+chosen.row.file+".bytes"
        token94=WorkerThreadPool.add_task(pending94.decode)

func _exit_tree():
    if token94>=0:WorkerThreadPool.wait_for_task_completion(token94)

func build(catalog,game):
    en=game.j.lang=="en"
    font=preload("res://journal.tres").default_font
    add_child(cam)
    cam.set_perspective(63,.057,108.)
    var areas=[
        [0,5,2.7,3.2,"d6c1a2","af9980"],[5,23,3.6,4.6,"f3eadd","cbbda9"],
        [23,41,3.6,5.2,"b2c1b4","9caaa8"],[41,47,5.,5.2,"9caeaf","899894"],
        [47,53,3.6,4.6,"dbab80","a58770"],[53,59,3.6,4.6,"ba8168","8a7569"],
        [59,65,3.6,4.6,"7e8196","747589"],[65,70,3.6,3.5,"454c66","596078"],
        [70,84,6.,6.6,"304575","485878"]]
    var prev=areas[0]
    for area in areas:
        var begin=area[0]
        var length=area[1]-area[0]
        var w=area[2]
        var h=area[3]
        var p=-begin-length*.5
        block(self,Vector3(0,-.08,p),Vector3(w*2,.16,length),area[5],1)
        block(self,Vector3(0,h+.08,p),Vector3(w*2,.16,length),area[4],3)
        if h!=prev[3]:
            block(self,Vector3(0,(h+prev[3])*.5,-begin),Vector3(maxf(w,prev[2])*2,absf(h-prev[3]),.17),area[4])
        for side in [-1,1]:
            if w!=prev[2]:
                block(self,Vector3(side*(w+prev[2])*.5,h*.5,-begin),Vector3(absf(w-prev[2]),h,.17),area[4])
            block(self,Vector3(side*(w+.08),h*.5,p),Vector3(.16,h,length),area[4])
            block(self,Vector3(side*(w-.031),.096,p),Vector3(.069,.192,length),"82593d" if begin<47 else "422d33")
            block(self,Vector3(side*(w-.08),h-.17,p),Vector3(.16,.16,length),area[5])
            block(self,Vector3(side*(w-.14),h-.26,p),Vector3(.079,.041,length),"ffdf9f",4)
        prev=area
    for a in [8,14,20,26,32,38,44,50,56,62,75,81]:
        var h=5.2 if a>=23 and a<47 else (6.6 if a>=70 else 4.6)
        block(self,Vector3(0,h-.035,-a),Vector3(5.63,.08,.58 if h==5.2 else .15),"fff1c6",4)
    block(self,Vector3(0,3.3,-84.11),Vector3(12,6.6,.22),"263b68")
    block(self,Vector3(0,1.6,.11),Vector3(5.4,3.2,.22),"b29573")
    for d in [-1,1]:
        block(self,Vector3(d*.81,.007,-42),Vector3(.027,.014,84),BRASS,5)
        block(self,Vector3(d*.61,1.3,-.06),Vector3(1.19,2.6,.076),"532e36")
        block(self,Vector3(d*.61,1.42,-.108),Vector3(1.04,2.22,.036),"506479",6)
        block(self,Vector3(d*.19,1.2,-.16),Vector3(.036,.45,.058),BRASS,2)
        block(self,Vector3(d*2.71,1.71,-67),Vector3(1.73,3.42,.16),"6b2729")
        block(self,Vector3(d*2.71,1.71,-66.995),Vector3(1.46,3.13,.187),"414967",6)
        block(self,Vector3(d*2.08,.5,-3.53),Vector3(.56,1.,.56),"704e35")
        for k in 3:
            block(self,Vector3(d*2.08,1.03+k*.038,-3.53),Vector3(.34,.032,.24),"ffe4b6" if k%2 else "ac6538")
    block(self,Vector3(0,3.34,-67),Vector3(7.2,.32,.22),"782f31")
    rim=block(self,Vector3(0,.013,-.42),Vector3(2.6,.02,.055),"e7bc6f",4)
    sign94(station(self,Vector3(-1.97,1.75,-.12),PI),Vector3.ZERO,"F",.7,"ffbf6a")
    var motto=station(self,Vector3(-2.62,1.94,-2.73),PI*.5)
    sign94(motto,Vector3.ZERO,"The farther you walk, the later the hour." if en else "这条走廊，越往里走，天色越晚。",.136,"523820")
    for x in [-1,1]:
        for s in [53.,59.]:
            bench(Vector3(x*3.12,0,-s))
    var alcove=station(self,Vector3(-4.12,2.5,-44),PI*.5-.408)
    view=plate(alcove,Vector3.ZERO,Vector2(3.92,2.57),null)
    for i in [-1,0,1]:
        block(alcove,Vector3(i*1.962,0,.045),Vector3(.079,2.71,.106),"943531")
        block(alcove,Vector3(0,i*1.293,.045),Vector3(4.,.081,.106),"943531")
    for s in [43.,45.]:bench(Vector3(-2.87,0,-s))
    block(self,Vector3(4.04,.48,-44),Vector3(.76,.96,1.3),"836244")
    block(self,Vector3(4.04,.984,-44),Vector3(.45,.05,.64),"ffe1a7")
    var exit=station(self,Vector3(-5.88,1.47,-81),PI*.5)
    block(exit,Vector3.ZERO,Vector3(1.84,.53,.07),"172d49")
    sign94(exit,Vector3(0,0,.046),"←  Entrance" if en else "←  回到门厅",.19,"f4cf90")
    # Empty until the player picks a place for the sky.
    var small_frame=station(self,Vector3(3.4,1.53,-83.91))
    for i in [-1,1]:
        block(small_frame,Vector3(0,i*.484,0),Vector3(1.60,.056,.095),BRASS,2)
        block(small_frame,Vector3(i*.771,0,0),Vector3(.058,.966,.095),BRASS,2)
    night_frame=plate(small_frame,Vector3(0,0,.013),Vector2(1.50,.9375),null)
    night_frame.hide()
    painter=station(self,Vector3(3.65,0,-81.8),-1.79)
    model()
    return_mark=sign94(station(self,Vector3(0,.32,-5.4),PI),Vector3.ZERO,"F",.52,"ffd779")
    return_mark.visible=false
    for k in 42:
        var spark=oval(self,Vector3.ZERO,Vector3(.021,.012,.043),"ffd363" if k%3 else "5099ed")
        spark.visible=false
        sparkles.append(spark)
    for row in catalog:
        if not exhibit(row):return false
    return true

func bench(at):
    block(self,at+Vector3.UP*.48,Vector3(.63,.11,1.47),"b47e52")
    for i in [-1,1]:block(self,at+Vector3(0,.22,i*.54),Vector3(.46,.44,.079),"433744")

func model():
    var a=painter
    var navy="244572"
    var face="e8a870"
    for i in [-1,1]:
        limb(a,Vector3(.115*i,.11,.01),Vector3(.087*i,.87,0),.103,"293247")
        oval(a,Vector3(.115*i,.077,.042),Vector3(.109,.068,.179),"503332")
    oval(a,Vector3(0,1.045,0),Vector3(.256,.396,.174),navy)
    oval(a,Vector3(0,1.155,.107),Vector3(.13,.239,.086),"bd7735")
    for i in [-1,1]:
        limb(a,Vector3(i*.19,.79,.083),Vector3(i*.12,1.361,.13),.084,"285284")
        var elbow=Vector3(.284*i,1.012,.045)
        var hand=Vector3(.201*i,1.13+.087*i,.321)
        limb(a,Vector3(.174*i,1.325,0),elbow,.104,navy)
        limb(a,elbow,hand,.085,navy)
        oval(a,hand,Vector3(.055,.06,.064),face)
        oval(a,hand.lerp(elbow,.26)+Vector3(0,.058,0),Vector3(.036,.023,.041),"eec045")
    limb(a,Vector3(.2,1.22,.31),Vector3(.09,1.48,.45),.012,"e4a953")
    limb(a,Vector3(0,1.31,0),Vector3(0,1.51,0),.101,face)
    oval(a,Vector3(0,1.57,0),Vector3(.148,.191,.162),face)
    oval(a,Vector3(0,1.49,.057),Vector3(.148,.147,.142),"a94d23")
    oval(a,Vector3(0,1.587,.091),Vector3(.126,.097,.093),face)
    oval(a,Vector3(0,1.568,.189),Vector3(.029,.046,.032),face)
    for i in [-1,1]:
        oval(a,Vector3(.058*i,1.612,.17),Vector3(.013,.011,.009),"333646")
        oval(a,Vector3(.058*i,1.635,.164),Vector3(.044,.009,.012),"8f4228")
    for k in 24:
        var t=k*2.399
        var y=k/23.
        var radius=.136*sqrt(1.-y*y)
        oval(a,Vector3(cos(t)*radius,1.646+y*.126-.135*maxf(0,-sin(t)),sin(t)*radius-.025),Vector3(.046,.045,.048),"b95326" if k%3 else "ce7136")
    oval(a,Vector3(-.173,1.072,.389),Vector3(.191,.027,.125),"be9059")
    for i in 5:
        oval(a,Vector3(-.286+.054*i,1.098,.421),Vector3(.027,.012,.027),["ffd029","305ea0","ac3727","eee7ca","5c8759"][i])
    bench(Vector3(4.93,0,-82.8))
    block(self,Vector3(4.82,.69,-82.91),Vector3(.45,.33,.58),"bf8250")


func animate94(t,quiet):
    # The two copper rails start at the bottom of the frame. Stagger
    # the leading glints without a full-screen bloom or flashing overlay.
    for i in sparkles.size():
        var node=sparkles[i]
        var u=(t-.72-float(i%21)*.068)*.23
        node.visible=not quiet and u>0. and u<1.
        if not node.visible:continue
        var side=-1. if i<21 else 1.
        var x=side*(.81+.61*sin(37.*u+i)*exp(-16.*u))
        var y=.047+.87*exp(-39.*u)+.16*absf(sin(i+u*52.))
        node.position=Vector3(x,y,-83.52+82.*u)
        node.rotation.y=u*3.+i
