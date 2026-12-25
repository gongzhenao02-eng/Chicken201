extends Node3D
# Immutable positions and shared prototypes. Refill only the visible portion
# of each buffer when changing lens, room or crossing a half-metre cell.
var groups={}
var patches={}
# The same prototype may be used by thousands of visible instances.
# Keep its writes and visibility in a single typed object, avoiding repeated
# string dictionary lookups in the innermost loop.
class Batch:
    var mm:MultiMesh
    var node:MultiMeshInstance3D
    var written:Array=[]
    var count:int=0
    var submitted:int=0
    var changes94:=0
    func _init(instance:MultiMeshInstance3D):
        node=instance
        mm=instance.multimesh
        written.resize(mm.instance_count)

    # Keep the hot slot checks on the object that owns the data. GDScript
    # accesses these members directly instead of resolving dst.* per slot.
    func put(at:Transform3D,active:Array):
        if count==0:active.append(self)
        if written[count]!=at:
            written[count]=at
            mm.set_instance_transform(count,at)
            changes94+=1
        count+=1

    # Setup and this method are the only writers of the visibility count.
    func submit():
        if submitted==count:return
        mm.visible_instance_count=count
        if submitted==0 or count==0:node.visible=count>0
        submitted=count

var batches:Dictionary={}
const Visibility=preload("res://visibility82.gd")
var indices={}
var active:Array=[]
var previous:Array=[]

class Patch:
    var center:Vector3
    var radius:float
    var items:Array=[]
    var extent:AABB
    var padding:=0.0
    var primary:Batch
    var secondary:Batch
    var horizon:Batch
    var ridge:Batch

# Prepare immutable transforms once. A sphere encloses both the tile's
# centres and the largest per-object culling margin (including bird flight).
func prepare(rooms):
    for scene in rooms:
        var room={}
        patches[scene]=room
        var crowns={}
        for name41 in rooms[scene]:
            if name41.begins_with("canopy"):
                for row in rooms[scene][name41]:crowns[Vector2(row[0],row[2])]=row[3]
        for kind in rooms[scene]:
            var grid={}
            var bound:Vector2=bounds[kind]
            var shadow=not kind.begins_with("fw") and not kind.begins_with("v41") and kind not in ["teaHall","atriumTrim","shoreIris","seal","cord","grass","bird","butterfly","duck","rushes","petals","ginkgo"] and not kind.begins_with("waterRose")
            var strip=kind.begins_with("fwPath")
            var width=2.61 if kind.begins_with("canopy") else (1.62 if kind.begins_with("bed") else 1.06)
            for p in rooms[scene][kind]:
                var pos=Vector3(p[0],p[1],p[2])
                var cell=Vector2i(floori(pos.x/44.),floori(pos.z/44.))
                if not grid.has(cell):grid[cell]=Patch.new()
                var patch:Patch=grid[cell]
                var k:float=p[3]
                var r=bound.y*(maxf(1.,k) if strip else k)+(16. if kind=="bird" else 1.8)
                var center=pos+Vector3.UP*bound.x*(1. if strip else k)
                patch.extent=AABB(center,Vector3.ZERO) if patch.items.is_empty() else patch.extent.expand(center)
                patch.padding=maxf(patch.padding,r)
                var scale41=Vector3(k,1.,1.) if strip else Vector3.ONE*k
                var pose=Transform3D(Basis(Vector3.UP,p[4])*Basis.from_scale(scale41),pos)
                var shade=null
                if shadow:
                    var w=width*k
                    shade=Transform3D(Basis.from_scale(Vector3(w,1,w*.84)),pos+Vector3(.19*w,.031,.11*w))
                var cover=k if kind.begins_with("canopy") else 0.
                if kind=="fwLime" or kind=="fwFineTree" or kind=="fw50Wash":cover=crowns.get(Vector2(p[0],p[2]),0.)
                patch.items.append([pos,k,r,pose,shade,cover])
            room[kind]=grid.values()
            for patch:Patch in room[kind]:
                patch.center=patch.extent.get_center()
                patch.radius=patch.extent.size.length()*.5+patch.padding+.002

var bounds={}
var group_nodes={}
var dye=ShaderMaterial.new()
var blades=ShaderMaterial.new()
var trees41=[]
var lights=ShaderMaterial.new()
var drops
var rain
var pets={}
var current_leaves=-1
const PALETTES=[["ffd5c9","f9ada6","efbec0","fff6e6"],["9db852","e1e99b","b3cf7d","f5edaa"],["f4c339","bf5e28","e49333","f7ca65"],["ffffff","d6ecff","fffafa","f2faff"]]
const FAUNA={"butterfly":1.,"bird":2.,"duck":3.}
var mark=[]
var phase=0.0
var season=""
var star_canopy:=false
var fireflies:Batch
const WIDTHS={"posters":1.05,"vending":.67,"parcel":1.32,"rack":1.18,"bicycle":.8,"bicycleOchre":.8,"pennant":1.64,"lantern":.55,"shelf":1.58,"planter":.53}
var tints={"neutral":"ffffff","mist":"ddeefa","gold":"ffd29b","night":"8096d0","noon":"fffaed"}

func batch(key,mesh,capacity):
    var node=MultiMeshInstance3D.new()
    var mm=MultiMesh.new()
    mm.transform_format=MultiMesh.TRANSFORM_3D
    mm.mesh=mesh
    mm.instance_count=capacity
    mm.visible_instance_count=0
    node.multimesh=mm
    # scan() already compacts visible transforms. Avoid one-frame-old GPU bounds
    # dropping entire batches when jumping between distant lookout shots.
    node.custom_aabb=AABB(Vector3(-480,-20,-340),Vector3(960,138,680))
    if FAUNA.has(key):node.extra_cull_margin=18.
    add_child(node)
    node.visible=false
    group_nodes[key]=node
    groups[key]=mm
    batches[key]=Batch.new(node)

func init(data,finishes):
    # Read renderer-ready immutable ArrayMesh resources. External caches must
    # not preserve material overrides between two fresh campus scenes.
    var collection:=ResourceLoader.load("res://pack/iris86.res","Resource",ResourceLoader.CACHE_MODE_IGNORE)
    var prototypes:Dictionary=collection.get_meta("prototypes",{}) if collection else {}
    collection=null
    if prototypes.is_empty():
        push_error("Invalid native mesh pack. Rebuild with bake_iris86.gd.")
        return false
    var capacity={}
    var total=0
    for room in data.iris.values():
        for key in room:
            capacity[key]=maxi(capacity.get(key,0),room[key].size())
    for n in capacity.values():total+=n
    capacity.blossom=capacity.canopy2
    capacity.bare=capacity.get("canopy1",0)+capacity.get("canopy2",0)+capacity.get("canopy3",0)+capacity.get("canopy4",0)+capacity.get("canopy6",0)
    dye.shader=preload("res://lacquer.gdshader")
    blades.shader=dye.shader
    blades.set_shader_parameter("botanical",true)
    trees41=[blades]
    for family in range(1,9):
        var leaf_mat=blades.duplicate()
        leaf_mat.set_shader_parameter("family41",float(family))
        trees41.append(leaf_mat)
    lights.shader=dye.shader
    lights.set_shader_parameter("bulb",1.)
    for key in FAUNA:
        var mat=ShaderMaterial.new()
        mat.shader=dye.shader
        mat.set_shader_parameter("species",FAUNA[key])
        pets[key]=mat
    var aquatic=dye.duplicate()
    aquatic.set_shader_parameter("petal94",true)
    # Mixed shoreline meshes contain painted leaves, planter rims,
    # retaining walls and posts. Do not assign the wind/cutout shader.
    var borders94=RegEx.create_from_string("^(?:far)?(?:planter|fw.*(?:Fluted|Bed|Hedge|Shrub|Plant|Sedge|Wells|Border|Bush|Reeds|Meadow|BrookRow|BrookTips|Garden|Grass|81107))")
    var borderPlants94=dye.duplicate()
    borderPlants94.set_shader_parameter("borderPlants94",true)
    pets["borderPlants94"]=borderPlants94
    var finishes36={}
    for key:String in prototypes:
        var mesh: ArrayMesh=prototypes[key]
        var stem=key.trim_prefix("far").trim_prefix("sky")
        var family=8 if key.ends_with("blossom") else 0
        for prefix in ["canopy","distant","horizon","ridge"]:
            if key.begins_with(prefix) and key.right(1).is_valid_int():
                family=int(key.right(1))+1
                break
        var foliage=family>0 or stem.begins_with("bed") or stem.begins_with("v38") or stem.begins_with("v40") or stem.begins_with("v41") or stem in ["grass","rushes","shoreIris"]
        var mixed94=borders94.search(key)!=null
        var lit=key.ends_with("lantern") or key=="cord"
        mesh.surface_set_material(0,pets.get(key,trees41[family] if foliage else (lights if lit or key=="teaHall" else dye)))
        if stem.begins_with("waterRose") or stem in ["petals","ginkgo"]:
            pets[key]=aquatic
            mesh.surface_set_material(0,aquatic)
        elif key.begins_with("fw67GuardAtrium"):
            var pane=ShaderMaterial.new()
            pane.shader=preload("res://atrium78.gdshader")
            pane.set_shader_parameter("is_community",key=="fw67GuardAtriumCenter")
            mesh.surface_set_material(0,pane)
        elif data.relief36.has(key):
            var slot=int(data.relief36[key])
            # The same relief slot may also be used by pure architecture.
            var variant=Vector2i(slot,int(mixed94))
            if not finishes36.has(variant):
                var mat=finishes.material(slot,null,null,[slot,0.,0.,0.,1.,1.,1.])
                mat.set_shader_parameter("borderPlants94",mixed94)
                finishes36[variant]=mat
            mesh.surface_set_material(0,finishes36[variant])
        elif mixed94:
            mesh.surface_set_material(0,borderPlants94)
        var box=mesh.get_aabb()
        bounds[key]=Vector2(box.get_center().y,box.size.length()*.5)
        var source_key=key.replace("horizon","canopy").replace("distant","canopy").trim_prefix("far").trim_prefix("sky")
        if key.begins_with("ridge"):
            var tail=key.trim_prefix("ridge")
            source_key=tail if tail in ["bare","blossom"] else "canopy"+tail
        batch(key,mesh,capacity.get(source_key,1))
    prototypes.clear()
    prepare(data.iris)
    var curtain=QuadMesh.new()
    curtain.material=ShaderMaterial.new()
    curtain.material.shader=preload("res://rain.gdshader")
    rain=MultiMeshInstance3D.new()
    var shower=MultiMesh.new()
    shower.transform_format=MultiMesh.TRANSFORM_3D
    shower.mesh=curtain
    shower.instance_count=1430
    shower.visible_instance_count=0
    for i in 1430:shower.set_instance_transform(i,Transform3D.IDENTITY)
    rain.multimesh=shower
    rain.custom_aabb=AABB(Vector3(-500,-10,-500),Vector3(1000,64,1000))
    rain.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    add_child(rain)
    var plane=PlaneMesh.new()
    plane.size=Vector2(2,2)
    var mat=ShaderMaterial.new()
    mat.shader=preload("res://contact.gdshader")
    mat.set_shader_parameter("density",.275)
    plane.material=mat
    batch("shade",plane,total)
    var glow=QuadMesh.new()
    glow.size=Vector2(2,2)
    glow.material=ShaderMaterial.new()
    glow.material.shader=preload("res://glow.gdshader")
    batch("glow",glow,capacity.lantern)
    var petal=SphereMesh.new()
    petal.radial_segments=5
    petal.rings=3
    var milk=StandardMaterial3D.new()
    milk.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
    milk.vertex_color_use_as_albedo=true
    petal.material=milk
    drops=MultiMeshInstance3D.new()
    var mm=MultiMesh.new()
    mm.transform_format=MultiMesh.TRANSFORM_3D
    mm.use_colors=true
    mm.mesh=petal
    mm.instance_count=64

    drops.multimesh=mm
    add_child(drops)
    return true

func index_room(scene:String):
    indices[scene]=Visibility.new(patches.get(scene,{}),bounds,groups,WIDTHS)
    # Batches never change while visiting a room. Resolve their keys once
    # after the landmark pass instead of hashing them for every camera turn.
    var index:Visibility=indices[scene]
    for i in index.patches.size():
        var patch:Patch=index.patches[i]
        var model:Visibility.Model=index.models[i]
        patch.primary=batches[model.kind]
        patch.secondary=batches[model.alt] if model.alternate else patch.primary
        if model.tree:
            patch.horizon=batches[model.sky]
            patch.ridge=batches[model.distant]
    mark.clear()

# A single, lazily created pair of quads per nearby tree. Their positions
# are animated in the shader, so an idle camera never resubmits the batch.
func star_batch():
    var mote=QuadMesh.new()
    mote.material=ShaderMaterial.new()
    mote.material.shader=preload("res://stardust93.gdshader")
    batch("stardust93",mote,384)
    fireflies=batches.stardust93
    fireflies.node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

func scan(s,aim:Vector3,rx:float,ry:float,angle:float,dt:float,mode:String,quiet:bool,yaw:float=0.,actor=null,reach:float=0.,air=null,lookout:bool=false):
    var player:Vector3=aim if actor==null else actor
    var foliage_index=air.season if air else 0
    var rainfall=air.sky.y if air else 0.
    var breeze=air.wind if air else 0.
    var enable_rain=rainfall>.015 and breeze>.1 and ry<24. and not quiet
    rain.visible=enable_rain
    if enable_rain:
        rain.multimesh.visible_instance_count=roundi(1430*rainfall)
        rain.multimesh.mesh.material.set_shader_parameter("center28",Vector4(aim.x,aim.y,aim.z,1.))
    if current_leaves!=foliage_index:
        current_leaves=foliage_index
        drops.multimesh.visible_instance_count=[18,9,36,0][current_leaves]
        for i in 64:drops.multimesh.set_instance_color(i,Color(PALETTES[current_leaves][i%4]))
    var starry:bool=air!=null and air.get("starry",false)
    if mode!=season or starry!=star_canopy:
        star_canopy=starry
        for mat in pets.values():mat.set_shader_parameter("season",Color(tints[mode]))
        dye.set_shader_parameter("season",Color(tints[mode]))
        for mat in trees41:mat.set_shader_parameter("season",Color.WHITE if starry else Color(tints[mode]))
        lights.set_shader_parameter("season",Color(tints[mode]))
        lights.set_shader_parameter("evening",1. if mode=="night" else (.48 if mode=="gold" else .0))
        season=mode
    var eco:bool=get_viewport().scaling_3d_scale<.8
    drops.visible=not starry and not quiet and not eco and s.scene=="campus" and ry<35 and rainfall<.2 and current_leaves!=3
    if not quiet:phase+=minf(dt,.08)
    if drops.visible:
        var eye=aim+Vector3(sin(yaw)*cos(angle),sin(angle),cos(yaw)*cos(angle))*reach
        for i in drops.multimesh.visible_instance_count:
            var u=phase+i*17.32
            var size=.024+.032*(i%6)/5
            var pos=Vector3(aim.x+fmod(i*3.79,19)-9.5+sin(u*.62)*1.5,7-fmod(.68*phase+5.41*i,7),aim.z+fmod(i*6.633,20)-10+cos(.6*u))
            # Keep near-camera petals from becoming oversized polygons.
            if reach>0.:size*=smoothstep(1.25,3.82,eye.distance_to(pos))
            var weight=Vector3(.754,.72,.75) if current_leaves==3 else Vector3(1.56,.469,.84)
            var basis=Basis.from_euler(Vector3(u*.93,sin(u),u*.83))*Basis.from_scale(weight*size)
            drops.multimesh.set_instance_transform(i,Transform3D(basis,pos))
    for mat in trees41:mat.set_shader_parameter("breeze",Vector2(phase,breeze if ry<35 else 0.))
    var full:bool=s.prefs.get("quality","dynamic")=="high"
    var key=[full,lookout,s.scene,(aim*2).round(),rx,ry,angle,yaw,(player*2).round(),reach,eco,mode,current_leaves,rainfall>.24,starry]
    if key==mark:return
    mark=key
    previous.clear()
    var tmp=previous
    previous=active
    active=tmp
    for dst:Batch in previous:dst.count=0
    var shades:Batch=batches.shade
    var glows:Batch=batches.glow
    var glints:bool=starry and s.scene=="campus" and ry<30. and not eco
    if glints and fireflies==null:star_batch()
    var sn:=sin(yaw)
    var cs:=cos(yaw)
    var a:=sin(angle)
    var b:=cos(angle)
    # A long scenic lens can focus on a tower across a flower bed. Keep
    # the bed's close mesh when the camera itself is still beside it.
    var lens44:=Vector2(aim.x+sn*reach*b,aim.z+cs*reach*b)
    if not indices.has(s.scene):
        index_room(s.scene)
    var index:Visibility=indices[s.scene]
    index.select(aim,sn,cs,a,b,reach,rx,ry)
    var level:int=0 if eco else (2 if full else 1)
    var aim_xz:=Vector2(aim.x,aim.z)
    var player_xz:=Vector2(player.x,player.z)
    var near_detail:float=16. if eco else (38. if full else 25.)
    var lamp_on:bool=mode=="gold" or mode=="night"
    var night:bool=mode=="night"
    var wet:bool=rainfall>.24
    var height_limit:float=20. if eco else 40.
    var near_tree:=200. if eco else (824. if full else 441.)
    var wide_tree:=ry>(17. if eco else 29.)
    var horizon:=39. if eco else (82. if full else 63.)
    var ridge_at:=68. if eco else (144. if full else 105.)
    var wide:=not reach and ry>height_limit
    var ground_limit:=361. if eco else (1600. if full else 900.)
    var far_limit:=184. if eco else 286.
    var wide_near:=ry>(15. if eco else 21.)
    var wide_canopy:=ry>(33. if eco else 52.)
    var far_canopy:=39. if eco else 66.
    var tan_h:=rx/reach if reach else 0.
    var tan_v:=ry/reach if reach else 0.
    var limit_ground:=sqrt(ground_limit)
    for i in index.selected:
        var patch:Patch=index.patches[i]
        var offset:=patch.center-aim
        var radius:=patch.radius
        var along:=offset.x*sn+offset.z*cs
        var depth_max:=reach-offset.y*a-along*b
        if reach and (depth_max< -radius or depth_max>210.+radius):continue
        var span:=depth_max+radius
        if absf(offset.x*cs-offset.z*sn)>(tan_h*span if reach else rx)+radius or absf(offset.y*b-along*a)>(tan_v*span if reach else ry)+radius:continue
        var rule:Visibility.Model=index.models[i]
        var threshold:float=rule.limits[level]
        var bound:=rule.bound
        var culled_at_end:=rule.trim
        if rule.winter and current_leaves!=3:continue
        if culled_at_end and (wide or (reach and depth_max>threshold+radius)):continue
        var primary:=patch.primary
        var secondary:=patch.secondary
        var depth_only:=rule.depth_only
        var alternate:=rule.alternate
        # Survey pieces use only plane and depth gates. Once the entire
        # padded tile is in one LOD, direct submission preserves ordering.
        if depth_only and patch.items.size()>=4 and reach and depth_max>radius and depth_max+radius<210.:
            var last_d:=depth_max+radius
            var first_d:=depth_max-radius
            if (not alternate and not culled_at_end or last_d<threshold or first_d>threshold) and absf(offset.x*cs-offset.z*sn)+radius<tan_h*first_d and absf(offset.y*b-along*a)+radius<tan_v*first_d:
                var dst:=secondary if alternate and first_d>threshold else primary
                for part:Array in patch.items:dst.put(part[3],active)
                continue
        var skyline_batch:Batch
        var ridge_batch:Batch
        var kind:String
        var tree:bool
        var small:bool
        var shore:bool
        var single:bool
        if not depth_only:
            skyline_batch=patch.horizon
            ridge_batch=patch.ridge
            kind=rule.kind
            tree=rule.tree
            small=rule.small
            shore=rule.shore
            single=rule.single
            if small and (eco or ry>21) or shore and (ry>44 or current_leaves==3):continue
            if kind=="ginkgo" and current_leaves!=2 or kind=="petals" and current_leaves!=0:continue
            if kind=="butterfly" and (night or current_leaves==3 or wet):continue
            if kind=="bird" and (night or wet):continue
            # A distant lawn patch can contain dozens of blades. Use the
            # same two anchors as its item test and the padded radius.
            if small or shore or rule.detail or (rule.ground and not single):
                var max_distance:=64. if shore else (17. if small else (limit_ground if rule.ground else near_detail))
                var centre44:=Vector2(patch.center.x,patch.center.z)
                var anchor:=player_xz if rule.detail or rule.ground else aim_xz
                if minf(centre44.distance_squared_to(lens44),centre44.distance_squared_to(anchor))>(max_distance+radius)**2:continue
            # Resolve seasonal substitutions per patch, including the legacy
            # winter convention where the skyline uses the normal bare LOD.
            if tree and current_leaves==0 and kind=="canopy2":
                primary=batches.blossom
                secondary=batches.farblossom
                skyline_batch=batches.skyblossom
                ridge_batch=batches.ridgeblossom
            elif tree and current_leaves==3 and rule.bare:
                primary=batches.bare
                secondary=batches.farbare
                skyline_batch=null
                ridge_batch=batches.ridgebare
        for item:Array in patch.items:
            var pos:Vector3=item[0]
            var r:float=item[2]
            var dx:=pos.x-aim.x
            var dz:=pos.z-aim.z
            var depth:=dx*sn+dz*cs
            var k:float=item[1]
            var dy:=pos.y+bound.x*k-aim.y
            var ahead:=reach-dy*a-depth*b
            if reach and (ahead< -r or ahead>210+r):continue
            var spread:=ahead+r
            if absf(dx*cs-dz*sn)>(tan_h*spread if reach else rx)+r or absf(dy*b-depth*a)>(tan_v*spread if reach else ry)+r:continue
            # Survey props need depth checks only. The same frustum test
            # serves all props, including animated foliage and silhouettes.
            if depth_only:
                if (alternate or culled_at_end) and (wide or (ahead if reach else sqrt(dx*dx+dz*dz))>threshold):
                    if alternate:secondary.put(item[3],active)
                else:primary.put(item[3],active)
                continue
            var hx:=pos.x-player.x
            var hz:=pos.z-player.z
            var side:=absf(hx*cs-hz*sn)
            var forward:=hx*sn+hz*cs
            # Each tripod and its crown obey the same player occlusion.
            # In scenic views the raised trees are part of the foreground.
            var cover:float=item[5]
            if cover>0. and not (lookout and pos.y>.46) and side<2.46*cover+.48 and forward>0 and forward*a<b*(5.75*cover-player.y)+1.9*cover:continue
            if tree:
                var crown:=clampf(.35+.565*k,.71,1.)
                var dist:=side*side+forward*forward
                var use_far:=wide_tree or dist>near_tree*crown*crown
                var lod:=ahead if reach else sqrt(dx*dx+dz*dz)
                var skyline:=lod>horizon*crown if reach>0. else (not full and (wide_canopy or lod>far_canopy))
                var destination:=secondary if use_far else primary
                if skyline:
                    if reach>0. and lod>ridge_at*crown:destination=ridge_batch
                    elif skyline_batch:destination=skyline_batch
                destination.put(item[3],active)
                if glints and not use_far and fireflies.count<fireflies.mm.instance_count:
                    fireflies.put(item[3],active)
                    fireflies.put(item[3],active)
                shades.put(item[4],active)
                continue
            if rule.width>0. and forward>-.38 and side<rule.width*k+.85 and forward*a<(bound.x+bound.y)*k*b+.5:continue
            if kind=="cord" and forward>0 and (4.08*k-2.93)*b<forward*a:continue
            # No LOD or distance rule can change the outcome for these.
            if single:
                primary.put(item[3],active)
                if item[4]!=null:shades.put(item[4],active)
                continue
            var dist2:=side*side+forward*forward
            if reach:dist2=minf(dist2,lens44.distance_squared_to(Vector2(pos.x,pos.z)))
            if rule.detail and dist2>(near_detail+r)*(near_detail+r):continue
            var far:=wide_near or dist2>far_limit
            if small and far or shore and dist2>4096.:continue
            if rule.ground and dist2>ground_limit:continue
            var depth_lod:=ahead if reach else sqrt(dx*dx+dz*dz)
            if rule.screen:
                far=depth_lod>(48. if eco else 85.) or ry>40.
            elif rule.skirt and k<.6:
                far=depth_lod>(6. if eco else 11.)
            if rule.survey:
                far=wide or depth_lod>threshold
                if far and not alternate and rule.fine:continue
            if shore:far=not full and (ry>14 or depth_lod>(9 if eco else 16))
            var target:=secondary if far else primary
            target.put(item[3],active)
            if kind=="lantern" and lamp_on:
                var bulb:=pos+Vector3(.275*k*sn,3.02*k,.275*k*cs)
                glows.put(Transform3D(Basis(Vector3.UP,yaw)*Basis(Vector3.RIGHT,-angle).scaled(Vector3.ONE*(1.16*k)),bulb),active)
            if item[4]!=null:shades.put(item[4],active)
    # Only last frame's active batches can disappear. Unchanged visible
    # counts do not need another round trip to the renderer.
    for dst:Batch in previous:
        if dst.count==0:dst.submit()
    for dst:Batch in active:dst.submit()
