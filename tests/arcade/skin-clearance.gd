# Run with --path arcade-godot --headless --script <absolute-path-to-this-file>.
# ARCADE_PACKS and ARCADE_CAPTURE are absolute pack and replay directories.
# Evaluate the final full skeleton transform including the visible wrapper offset,
# sampling a wider strip than the runtime contact solver. Reuse only pad profiles.
extends SceneTree

var groups={}
var crowns={}
var min_head_gap=INF
var max_head_gap=-INF
var head_checks=0
var n=0
var samples=0
var mins=INF
var maxs=-INF
var low_hip=INF
var high_hip=-INF
func _initialize():
    run.call_deferred()

func inspect_soles(stage,s):
    var heads={}
    var shoes={}
    for p in s.players:
        if p.get("slide",1)==0:
            heads[p.support]=-INF
    for p in s.players:
        var rider=p.get("slide",1)==0
        if (p.get("air",0) and not rider) or not p.has("x") or p.x==null or not stage.actors.has(p.id):
            continue
        var a=stage.actors[p.id]
        var id=int(p.slot)%3
        var mesh=a.node.find_children("*","MeshInstance3D",true,false)[0]
        var skel=a.skin.skel
        assert(skel.get_bone_count()==78)
        if not groups.has(id):
            var arrays=mesh.mesh.surface_get_arrays(0)
            var vertices=arrays[Mesh.ARRAY_VERTEX]
            var weights=arrays[Mesh.ARRAY_WEIGHTS]
            var joints=arrays[Mesh.ARRAY_BONES]
            var points=[]
            var top=-INF
            for v in vertices:
                top=maxf(top,v.y)
            crowns[id]=[]
            for k in vertices.size():
                if vertices[k].y>=0.042 and vertices[k].y<top-0.042:
                    continue
                var terms=[]
                for j in 4:
                    if weights[k*4+j]>0:
                        terms.append([weights[k*4+j],joints[k*4+j]])
                if vertices[k].y<0.042:
                    points.append([vertices[k],terms])
                else:
                    crowns[id].append([vertices[k],terms])
            groups[id]=points
        var frame=skel.global_transform
        if s.game=="orbit":
            var hip=(frame*skel.get_bone_global_pose(skel.find_bone("Hip"))).origin.y-a.surface
            low_hip=minf(low_hip,hip)
            high_hip=maxf(high_hip,hip)
        var palette=[]
        for j in mesh.skin.get_bind_count():
            var idx=mesh.skin.get_bind_bone(j)
            if idx<0:
                idx=skel.find_bone(mesh.skin.get_bind_name(j))
            palette.append(frame*skel.get_bone_global_pose(idx)*mesh.skin.get_bind_pose(j))
        if heads.has(p.id):
            for row in crowns[id]:
                var pt=Vector3.ZERO
                for t in row[1]:
                    pt+=t[0]*(palette[t[1]]*row[0])
                heads[p.id]=maxf(heads[p.id],pt.y)
        var low=INF
        for row in groups[id]:
            var pt=Vector3.ZERO
            for t in row[1]:
                pt+=t[0]*(palette[t[1]]*row[0])
            if rider:
                low=minf(low,pt.y)
            else:
                low=minf(low,pt.y-(a.surface if s.game=="orbit" else a.skin.local_level(a.tops,pt)))
                samples+=1
        assert(low!=INF)
        if rider:
            shoes[p.support]=low
            continue
        n+=1
        mins=minf(mins,low)
        maxs=maxf(maxs,low)
    for support in shoes:
        var gap=shoes[support]-heads[support]
        min_head_gap=minf(min_head_gap,gap)
        max_head_gap=maxf(max_head_gap,gap)
        head_checks+=1

func run():
    var dir=OS.get_environment("ARCADE_CAPTURE")
    var rows=JSON.parse_string(FileAccess.get_file_as_string(dir+"/trace.json"))
    var game=rows[0].game
    var pack=JSON.parse_string(FileAccess.get_file_as_bytes(OS.get_environment("ARCADE_PACKS")+"/"+game+".gz").decompress_dynamic(2097152,FileAccess.COMPRESSION_GZIP).get_string_from_utf8())
    var stage=preload("res://stage.gd").new()
    root.add_child(stage)
    var full
    for s in rows:
        if s.tick==1:
            stage.clear()
            if s.players.size()==16:
                full=s
        for k in 3:
            stage.draw(pack,s,1.0/60,Vector2.ZERO)
            inspect_soles(stage,s)
    print("Ground checks ",n," samples ",samples," min ",mins," max ",maxs)
    if game=="orbit":
        print("Hip height ",low_hip," - ",high_hip)
        quit(0 if n>0 and mins>=0 and maxs<0.055 and low_hip>0.68 and high_hip<1.27 else 1)
        return
    var success=n>0 and mins>=0 and maxs<0.01
    if head_checks:
        print("Paired head checks ",head_checks," min ",min_head_gap," max ",max_head_gap)
        success=success and min_head_gap>=0 and max_head_gap<0.02
    n=0
    mins=INF
    maxs=-INF
    for id in pack.objects.size():
        for phase in 3:
            var s=full.duplicate(true)
            s.props[0][1]="step"+str(id)
            for p in s.players:
                p.yaw=phase*1.57
                p.slot=(int(p.slot)+phase)%16
                p.charge=30 if phase==1 else 0
                p.pose="charge" if p.charge else "idle"
            stage.clear()
            stage.draw(pack,s,0.15,Vector2.ZERO)
            inspect_soles(stage,s)
            await process_frame
    print("Platform checks ",n," samples ",samples," min ",mins," max ",maxs)
    quit(0 if success and n>0 and mins>=0 and maxs<0.01 else 1)
