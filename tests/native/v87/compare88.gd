extends SceneTree

# Run through compare88.py. Alternate which scanner runs first at each
# pose. Timings exclude assertions, hashing, rendering, input and UI.
func _initialize():
    call_deferred("run")

func run():
    if not OS.is_debug_build():
        push_error("Run with Godot editor, assertions must be enabled")
        quit(1)
        return
    var start=Time.get_ticks_usec()
    var app=load("res://campus.tscn").instantiate()
    root.add_child(app)
    if not app.initialized:app.select_language("zh",false)
    if not app.initialized:
        quit(1)
        return
    print("BOOT ",(Time.get_ticks_usec()-start)/1000.0," ms | peak ",Performance.get_monitor(Performance.MEMORY_STATIC_MAX)/1048576.0," MiB")
    var sim=app.s
    var flowers=app.world.flowers
    var old=preload("res://iris87.gd").new()
    app.world.add_child(old)
    if not old.init(sim.data,app.world.finishes):
        quit(1)
        return
    sim.sites.filter_props(old,sim.data.scenes.campus.boxes.duplicate())
    old.index_room("campus")
    var baseline=[]
    # Dummy renderers return identity for all MultiMesh GPU readbacks. Inspect
    # the cached transforms that were actually submitted on each version.
    var batches=flowers.get("batches")
    # Count indexed triangles for the visible MultiMesh prefixes. These are
    # submitted instances before GPU clipping, not timings or measured FPS.
    var faces={}
    for key in flowers.groups:
        var mesh:Mesh=flowers.groups[key].mesh
        var count=0
        if mesh is ArrayMesh:
            for i in mesh.get_surface_count():
                var size=mesh.surface_get_array_index_len(i)
                count+=(size if size>0 else mesh.surface_get_array_len(i))/3
        else:
            count=mesh.get_faces().size()/3
        faces[key]=count
    var triangles=0
    var path=sim.data.loop83.path
    var frames=[]
    var snapshots=[]
    var visible=0
    for k in 432:
        var pt=path[floori(k*path.size()/432.0)]
        var aim=sim.world(pt[0],pt[1])+Vector3.UP*1.4
        var yaw=k*.25
        var reach=5.35
        var ry=2.38
        if k%12==0:
            reach=0.
            ry=42.
        var air={"season":floori(k/108.0),"sky":Vector2(0.,.31 if k%15==2 else 0.),"wind":0.7}
        sim.prefs.quality="high" if k%3==0 else "dynamic"
        root.scaling_3d_scale=.72 if k%5==0 else 1.0
        var mode=["neutral","gold","night"][k%3]
        for j in 2:
            var target=old if (j+k)%2==0 else flowers
            var t=Time.get_ticks_usec()
            target.scan(sim,aim,ry*1.72,ry,.15,1./60.,mode,false,yaw,aim,reach,air,false)
            var elapsed=Time.get_ticks_usec()-t
            if target==old:baseline.append(elapsed)
            else:frames.append(elapsed)
        var snap=[]
        for key in flowers.groups:
            var group:MultiMesh=flowers.groups[key]
            var count=group.visible_instance_count
            assert(count==old.groups[key].visible_instance_count)
            assert(flowers.group_nodes[key].visible==old.group_nodes[key].visible)
            if count>0:
                visible+=count
                triangles+=faces[key]*count
                snap.append(key)
                snap.append(count)
                var slots:Array=batches[key].written
                assert(slots.slice(0,count)==old.batches[key].written.slice(0,count))
                for j in count:snap.append(slots[j])
        snapshots.append(hash(snap))
    frames.sort()
    baseline.sort()
    print("SCAN87 ",baseline.size()," | mean ",baseline.reduce(func(a,b):return a+b,0)/float(baseline.size())," us | p50 ",baseline[baseline.size()/2]," us | p95 ",baseline[floori(baseline.size()*.95)]," us")
    print("SCAN88 ",frames.size()," | mean ",frames.reduce(func(a,b):return a+b,0)/float(frames.size())," us | p50 ",frames[frames.size()/2]," us | p95 ",frames[floori(frames.size()*.95)]," us")
    print("VISIBLE ",visible," | hash ",hash(snapshots))
    print("LOOP avg submitted triangles ",triangles/432.)
    # Two eight-metre walks with a full pan. Keep the same quality, season
    # and FOV on both builds. Count all instance slots outside the timer.
    for pt in [sim.data.spawn,sim.data.loop83.sites[0]]:
        sim.prefs.quality="dynamic"
        root.scaling_3d_scale=1.0
        var at=sim.world(pt.x,pt.y)
        var air={"season":1,"sky":Vector2.ZERO,"wind":.7}
        var aim:Vector3
        var total=0
        triangles=0
        frames.clear()
        baseline.clear()
        snapshots.clear()
        for i in 144:
            aim=at+Vector3(i*8./143.,1.4,0.)
            var yaw=TAU*i/144.
            for j in 2:
                var target=old if (j+i)%2==0 else flowers
                var t=Time.get_ticks_usec()
                target.scan(sim,aim,2.38*1.72,2.38,.15,1./60.,"neutral",false,yaw,aim,5.35,air,false)
                var elapsed=Time.get_ticks_usec()-t
                if target==old:baseline.append(elapsed)
                else:frames.append(elapsed)
            var snap=[]
            for key in flowers.groups:
                var group:MultiMesh=flowers.groups[key]
                var count=group.visible_instance_count
                assert(count==old.groups[key].visible_instance_count)
                assert(flowers.group_nodes[key].visible==old.group_nodes[key].visible)
                if count<=0:continue
                total+=count
                triangles+=faces[key]*count
                snap.append(key)
                snap.append(count)
                var slots:Array=batches[key].written
                assert(slots.slice(0,count)==old.batches[key].written.slice(0,count))
                for j in count:snap.append(slots[j])
            snapshots.append(hash(snap))
        frames.sort()
        baseline.sort()
        print("PAN87 ",pt.get("id","spawn")," | p50 ",baseline[72]," us | p95 ",baseline[136]," us")
        print("PAN88 ",pt.get("id","spawn")," | p50 ",frames[72]," us | p95 ",frames[136]," us | instances ",total," | hash ",hash(snapshots)," | avg submitted triangles ",triangles/144.)
    # Other rooms, close and long lens, orthographic and perspective, player
    # separated from the lens, seasonal color and wet weather, rapid return.
    var fake={"scene":"campus","prefs":{"quality":"high"}}
    var count88=0
    for scene in sim.data.iris:
        fake.scene=scene
        var site=sim.data.iris[scene]
        var base=Vector3.ZERO
        for kg in site:
            if site[kg].size():
                var item=site[kg][0]
                base=Vector3(item[0],item[1],item[2])
                break
        for k in (128 if scene=="campus" else 4):
            var at=base
            if scene=="campus":
                var p=path[floori(k*path.size()/128.)]
                at=sim.world(p[0],p[1])
            var direction=0.137*k
            var reach=[0.0,2.05,5.35,7.2,36.0][k%5]
            var ry=[2.38,9.17,16.,23.,44.,65.][k%6] if not reach else reach*.45
            var air={"season":k%4,"sky":Vector2(0.,.45 if k%3==2 else 0.),"wind":.67}
            fake.prefs.quality=["low","dynamic","high"][k%3]
            root.scaling_3d_scale=.7 if k%7==0 else 1.
            for target2 in [old,flowers]:
                target2.scan(fake,at+Vector3(k%3,1.42,2.1),ry*(.51 if k%3==0 else 1.7),ry,.03+k*.001,1./60.,["gold","night","neutral","noon","mist"][k%5],k%2==1,direction,at,reach,air,k%2==0)
            for key in flowers.groups:
                var n=flowers.groups[key].visible_instance_count
                assert(n==old.groups[key].visible_instance_count)
                assert(flowers.group_nodes[key].visible==old.group_nodes[key].visible)
                if n>0:assert(batches[key].written.slice(0,n)==old.batches[key].written.slice(0,n))
            count88+=1
    print("MATCHED ",count88," add-on cases over ",sim.data.iris.size()," rooms")
    var actor=app.world.actor
    var poses=[]
    for id in ["01-qinghe","cat-0"]:
        var body=actor.spawn(id,"profile-"+id)
        var clips=["tail","pace","sit","turn"] if body.cat else ["idle","walk","run","wave","ask","finish","skate"]
        for name85 in clips:
            for step in 12:
                actor.paint(body,name85,step/12.0,1./60.)
                for j in body.rig.get_bone_count():poses.append(body.rig.get_bone_pose(j))
    print("POSES ",poses.size()," | hash ",hash(poses))
    for k in 60:
        app.world.orbit.yaw=k*.14
        app.world.draw_world(1./60.,false)
    print("SMOKE 60 camera turns")
    quit()
