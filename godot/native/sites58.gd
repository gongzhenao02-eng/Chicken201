extends RefCounted
# Optional overlay for solo walks. The base mask remains authoritative online.
const PACK="res://pack/"
const RETIRED=["DKU South Gate | rippled reflecting water","DKU South Gate | raised campus marker letters",
    "DKU South Gate | reflecting basin coping and campus marker","East fluted shell","West fluted shell","Stone plinth",
    "DKU South Gate | panel seams, welds and shoes","DKU South Gate | individually laid granite plinth pavers",
    "DKU South Gate | arch reveal trim and flush base fasteners","FD2 | South | Plinth panel joints"]
var original:PackedByteArray
var heights:PackedByteArray
var fields=[]
var meta={}
var model:PackedByteArray
var details=[]
var navigation={}
var campus_boxes={}
var installed=false

func load_pack(s):
    if not FileAccess.file_exists(PACK+"sites58.json"):return false
    var d=JSON.parse_string(FileAccess.get_file_as_string(PACK+"sites58.json"))
    if not d is Dictionary or d.revision!=s.data.contentRevision:return false
    if FileAccess.get_sha256(PACK+"landmarks.bin.bytes")!=d.modelHash or FileAccess.get_sha256(PACK+"elevations58.bytes")!=d.heightHash:return false
    model=FileAccess.get_file_as_bytes(PACK+"landmarks.bin.bytes").decompress(int(d.raw),FileAccess.COMPRESSION_GZIP)
    heights=FileAccess.get_file_as_bytes(PACK+"elevations58.bytes").decompress(int(d.heightSize),FileAccess.COMPRESSION_DEFLATE)
    if model.size()!=int(d.raw) or heights.size()!=int(d.heightSize):return false
    meta=d.meta
    fields=d.fields
    original=s.grids.campus
    var bits=original.duplicate()
    for row in d.replace:bits[int(row[0])]=int(row[1])
    navigation=s.data.nav.duplicate()
    navigation.tiles=navigation.tiles.duplicate()
    navigation.coords=navigation.coords+d.coords
    navigation.arcs=d.arcs
    navigation.extra=[]
    navigation.tiles.resize(navigation.coords.size())
    for i in d.retired:navigation.tiles[int(i)]=null
    for row in d.extra:
        navigation.tiles[int(row[0])]=row[1]
        navigation.extra.append(int(row[0]))
    s.grids.campus=bits
    return true

func relocate(s,v):
    if v.get("scene")!="campus":return
    if typeof(v.get("x")) not in [TYPE_INT,TYPE_FLOAT] or typeof(v.get("y")) not in [TYPE_INT,TYPE_FLOAT]:return
    if s.clear(v.x,v.y,"campus") or not s.clear(v.x,v.y,"campus",true):return
    var best=INF
    var px=floori(v.x+.5)
    var py=floori(v.y+.5)
    var target=Vector2(v.x,v.y)
    var reach=ceili(s.data.meterScale*3.9)
    for j in range(py-reach,py+reach+1):
        for i in range(px-reach,px+reach+1):
            var d=target.distance_squared_to(Vector2(i,j))
            if d<best and s.clear(i,j,"campus"):
                best=d
                v.x=i
                v.y=j

func ground(x,z):
    if x>=-334.47 and x<=-326.81 and abs(z+74.99)<=1.116:
        return .021+.182*minf(1.0,minf((x+334.47)/4.64,(-326.81-x)/1.62))
    for row in fields:
        var u=(x-row[0])*row[4]
        var v=(z-row[1])*row[4]
        if u<0 or v<0 or u>=row[2]-1 or v>=row[3]-1:continue
        var a=floori(u)
        var b=floori(v)
        var stride=int(row[2])*2
        var offset=int(row[5])+stride*b+2*a
        var p=heights.decode_u16(offset)
        var q=heights.decode_u16(offset+2)
        var r=heights.decode_u16(offset+stride)
        var t=heights.decode_u16(offset+stride+2)
        if mini(mini(p,q),mini(r,t))==0:
            var at=heights.decode_u16(offset+int(u-a>=.5)*2+int(v-b>=.5)*stride)
            return (at-1)*.001 if at>0 else null
        return (lerpf(lerpf(p,q,u-a),lerpf(r,t,u-a),v-b)-1.)*.001
    return null

func camera_limit(eye,yaw,angle,wanted):
    var tower=meta.tower
    var dome=meta.dome
    var entry=meta.entry
    var start=Vector2(eye.x,eye.z)
    var tower_at=Vector2(tower.center[0],tower.center[2])
    var dome_at=Vector2(dome.center[0],dome.center[2])
    var gate_at=Vector2(entry.center[0],entry.center[2])
    var delta=(start-gate_at).abs()
    var gate=delta.x<59 and delta.y<15
    var under=start.distance_squared_to(tower_at)<440.
    if not gate and not under and start.distance_squared_to(dome_at)>390.:return wanted
    var axis=Vector2(sin(yaw),cos(yaw))*cos(angle)
    var cap=wanted
    var d=.25
    while d<wanted+.36:
        var at=start+axis*d
        var h=eye.y+sin(angle)*d
        var margin=0.
        if gate:
            var side=absf(at.x-gate_at.x)
            var z=at.y-gate_at.y
            var top=entry.high if side<entry.flat+.44 else entry.low
            margin=maxf(side-entry.half,maxf(absf(z)-.32,h-top))
            if side>30.:
                for box in entry.approach:
                    var roof=1. if box[0]>40 and h>3.07 else 0.
                    var a=absf(side-box[0]+.385*roof)-box[2]-.754*roof
                    var b=absf(z-box[1])-box[3]-.528*roof
                    margin=minf(margin,maxf(maxf(a,b),h-box[4]))
        elif under:
            var p=(at-tower_at).abs()
            var up=maxf(0,h-tower.deck)
            var width=sqrt(maxf(0.,1.-pow(up/2.51,2)))
            margin=maxf(maxf(p.x-tower.outer[0]+.183*up,p.y-tower.outer[1]+.145*up),maxf(tower.arch[0]*width-p.x,tower.arch[1]*width-p.y))
        else:
            margin=sqrt(at.distance_squared_to(dome_at)+pow(maxf(0.,h-dome.axis),2))-2.64
        if margin<=.6:cap=minf(cap,lerpf(maxf(1.79,d-.28),wanted,smoothstep(.04,.58,margin)))
        d+=.145
    return cap

func filter_props(flowers,boxes):
    var patch=flowers.patches.campus
    for key in ["fwCrownSteps","fw48Dome","fw50Observatory"]:patch.erase(key)
    var x=meta.entry.center[0]
    var z=meta.entry.center[2]
    var apron=func(a,b):return absf(a-x)>18.8 and absf(a-x)<28.75 and b>z+.8 and b<z+22.11
    var lane=func(a,b):return absf(a-x)>28.8 and absf(a-x)<37.91 and b>z-11.12 and b<z+41.04
    for kind in ["bed0","bed2","lantern","fwPath320","fwGrate","fwWell"]:
        for tile in patch.get(kind,[]):
            for i in range(tile.items.size()-1,-1,-1):
                var p=tile.items[i][0]
                var remove=apron.call(p.x,p.z) if kind in ["bed0","bed2"] else lane.call(p.x,p.z)
                if kind=="lantern":remove=absf(p.x-x)<28.5 and absf(p.z-z)<.57
                if remove:tile.items.remove_at(i)
    boxes.ad684b=boxes.ad684b.filter(func(b):return not apron.call(b[0],b[2]))

# Single-frame monochrome lettering, using the same embedded font as the journal.
func lettering(world,flag):
    var viewport=SubViewport.new()
    viewport.size=Vector2i(512,336) if flag else Vector2i(768,96)
    viewport.disable_3d=true
    viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
    world.add_child(viewport)
    var paper=ColorRect.new()
    paper.size=viewport.size
    paper.color=Color.BLACK if flag else Color.WHITE
    viewport.add_child(paper)
    var font=preload("res://journal.tres").default_font
    if not font:font=ThemeDB.fallback_font
    paper.draw.connect(func():
        if flag:
            paper.draw_colored_polygon(PackedVector2Array([Vector2(59,209),Vector2(120,108),Vector2(181,209)]),Color.WHITE)
            paper.draw_polyline(PackedVector2Array([Vector2(85,164),Vector2(111,180),Vector2(120,209),Vector2(129,180),Vector2(155,164)]),Color.BLACK,6,true)
            paper.draw_string(font,Vector2(204,163),"昆山杜克大学",HORIZONTAL_ALIGNMENT_CENTER,258,39,Color.WHITE)
            paper.draw_string(font,Vector2(204,195),"DUKE KUNSHAN UNIVERSITY",HORIZONTAL_ALIGNMENT_CENTER,258,18,Color.WHITE)
        else:
            paper.draw_arc(Vector2(46,48),33,0,TAU,48,Color.BLACK,6,true)
            paper.draw_line(Vector2(23,25),Vector2(69,71),Color.BLACK,6,true)
            paper.draw_string(font,Vector2(96,68),"NO CLIMBING  禁止攀爬",HORIZONTAL_ALIGNMENT_CENTER,662,54,Color.BLACK)
    ,CONNECT_ONE_SHOT)
    return viewport.get_texture()

func install(world):
    var gltf=GLTFDocument.new()
    var state=GLTFState.new()
    if gltf.append_from_buffer(model,"",state)!=OK:return false
    var group=gltf.generate_scene(state)
    model=PackedByteArray()
    if not group:return false
    var old=[]
    var relief=[]
    for node in world.stage.find_children("*","MeshInstance3D",true,false):
        var label=String(node.name)
        if label in RETIRED or label in ["Meridian","Observatory"]:old.append(node)
        elif label in ["DKU South Gate | raised stainless continents, Pacific-centred","DKU South Gate | fountain nozzle rows"]:relief.append(node)
    if old.size()!=12 or relief.size()!=2:
        push_error("Landmark anchors: %s old, %s relief"%[old.size(),relief.size()])
        group.free()
        return false
    var material=ShaderMaterial.new()
    material.shader=preload("res://landmarks58.gdshader")
    var r=meta.entry.relief
    var mask=Image.create_from_data(int(r.w),int(r.h),false,Image.FORMAT_R8,Marshalls.base64_to_raw(r.values))
    material.set_shader_parameter("reliefBounds",Vector4(r.left,r.top,r.cells/r.w,r.cells/r.h))
    material.set_shader_parameter("coast",ImageTexture.create_from_image(mask))
    material.set_shader_parameter("relief57",world.finishes.relief57)
    material.set_shader_parameter("silk",lettering(world,true))
    material.set_shader_parameter("engraving",lettering(world,false))
    for index in range(state.json.nodes.size()):
        var item=state.json.nodes[index]
        # Godot substitutes mesh instances during import. The GLTFState
        # node handles may still point at the temporary import nodes.
        var node=group.get_node_or_null(NodePath(item.name.replace(".","_")))
        if not node is MeshInstance3D:
            group.free()
            return false
        node.material_override=material
        node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
        var level=item.extras.level
        var long_view=item.extras.site!="dome"
        var limit=113. if level=="sign" else ((37. if long_view else 32.) if level=="detail" else (570. if long_view else 235.))
        details.append([node,limit,level=="detail"])
    world.stage.add_child(group)
    for o in old:o.hide()
    world.shore_nodes=world.shore_nodes.filter(func(row):return row[0] not in old)
    var grade=meta.entry.grade
    var tilt=Transform3D(Basis(Vector3.RIGHT,Vector3.UP,Vector3(0,-grade,1)),Vector3.UP*189.78*grade)
    for o in relief:
        o.transform=tilt*o.transform
        if not str(o.name).contains("continents"):continue
        for i in range(o.mesh.get_surface_count()):
            var steel=material.duplicate()
            steel.set_shader_parameter("inset58",float(29+i))
            o.set_surface_override_material(i,steel)
    campus_boxes=world.s.data.scenes.campus.boxes.duplicate()
    filter_props(world.flowers,campus_boxes)
    world.flowers.index_room("campus")
    installed=true
    print("Landmarks 58: ",details.size()," meshes, ",navigation.extra.size()," replacement walk rectangles")
    return true

func adjust(eye,eco):
    for row in details:
        var radius=row[1]*(.7 if eco and row[2] else 1.)+(3. if row[2] and row[0].visible else 0.)
        var delta=eye-row[0].position
        row[0].visible=delta.x*delta.x+delta.z*delta.z<radius*radius
