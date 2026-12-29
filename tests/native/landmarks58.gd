extends SceneTree

# A separate instance of the original motion grid represents server prediction.
func _initialize():
    var pack="res://pack/"
    var data=JSON.parse_string(FileAccess.get_file_as_string(pack+"campus.json"))
    var grids={}
    for scene in data.scenes:grids[scene]=FileAccess.get_file_as_bytes(pack+scene+".stand")
    var base=load("res://motion.gd").new(data,grids.duplicate())
    var s=load("res://motion.gd").new(data,grids)
    var sites=load("res://sites58.gd").new()
    var loaded=sites.load_pack(s)
    assert(loaded)
    s.sites=sites
    for point in [[-334.47,.021],[-329.83,.203],[-328.43,.203],[-326.81,.021]]:
        assert(abs(sites.ground(point[0],-74.99)-point[1])<.0001)
    var nav=data.duplicate()
    nav.nav=sites.navigation
    var graph=load("res://route.gd").new(nav)
    var k=data.meterScale
    var a=data.anchor
    assert(absf(sites.ground(a[2],a[3])-.815)<.002)
    assert(absf(sites.ground(-237.,170.8)-1.568)<.002)
    assert(sites.ground(166.,180.)>sites.ground(166.,189.)+.76)
    assert(sites.ground(0.,0.)==null)
    assert(sites.camera_limit(Vector3(-237,2.5,167),0.,0.,6.)<3.)
    for axis in [Vector2.RIGHT,Vector2.DOWN,Vector2.LEFT,Vector2.UP]:
        s.x=a[0]-axis.x*8*k
        s.y=a[1]-axis.y*8*k
        var dx=a[0]+axis.x*8*k
        var dy=a[1]+axis.y*8*k
        var route=graph.plan(s,{"kind":"POINT","x":dx,"y":dy})
        assert(route.has("points") and route.points.size()>1)
        for step in range(480):s.step(axis.x,axis.y,false,k*2)
        assert(Vector2(s.x,s.y).distance_to(Vector2(dx,dy))<.01)
    for peer in [base,s]:
        peer.x=a[0]-8*k
        peer.y=a[1]
        for step in range(200):peer.step(1,0,false,k*2,true)
    assert(absf(s.x-base.x)<.001 and absf(s.y-base.y)<.001 and s.world(s.x,s.y).x<a[2]-4)
    var store=load("res://store.gd").new()
    var pond=load("res://pond.gd").new({"s":s})
    var opened=0
    var moved=0
    var width=int(data.scenes.campus.w)
    for byte in range(sites.original.size()):
        if sites.original[byte]==grids.campus[byte]:continue
        for bit in range(8):
            var i=byte*8+bit
            var x=i%width
            var y=floori(float(i)/width)
            assert(base.clear(x,y)==s.clear(x,y,"campus",true))
            if base.clear(x,y)==s.clear(x,y):continue
            var old=store.blank(s)
            old.x=x
            old.y=y
            old.plans=["study"]
            var journal=store.recover_doors(s,old)
            assert(store.valid(s,journal) and journal.plans==old.plans and old.x==x and old.y==y)
            if s.clear(x,y):
                assert(journal.x==x and journal.y==y)
                opened+=1
            else:
                s.x=x
                s.y=y
                pond.leave()
                assert(s.clear(s.x,s.y) and s.x==journal.x and s.y==journal.y)
                moved+=1
    # Offline landmark deltas measured on the V74 server mask and
    # cross-checked with the Web terrain. AD is common to both grids.
    assert(opened==324 and moved==779)
    var recovered=0
    for rect in data.adminRecovery75:
        for x in range(int(rect[0]),int(rect[2])+1):
            for y in range(int(rect[1]),int(rect[3])+1):
                var old=store.blank(s)
                old.x=x+.26
                old.y=y-.23
                old.plans=["study"]
                var journal=store.recover_doors(s,old)
                assert(not s.clear(old.x,old.y) and store.valid(s,journal))
                assert(journal.x==rect[0]-1 and journal.y==old.y)
                assert(old.x==x+.26 and journal.plans==old.plans)
                recovered+=1
    assert(recovered==223)
    var dry=0
    var open_cells=0
    for run in data.siteRecovery77+data.parkingRecovery80:
        for col in range(int(run[1]),int(run[2])+1):
            var old=store.blank(s)
            old.x=col+.13
            old.y=run[0]-.23
            old.plans=["study"]
            var journal=store.recover_doors(s,old)
            if s.clear(old.x,old.y):
                assert(store.valid(s,journal) and old.x==journal.x and old.y==journal.y and journal.plans==old.plans)
                open_cells+=1
                continue
            assert(store.valid(s,journal))
            assert(journal.plans==old.plans and old.x==col+.13)
            assert(Vector2(old.x,old.y).distance_to(Vector2(journal.x,journal.y))<16.5)
            dry+=1
    if data.has("exterior87"):
        # V89 adds 76 closed cells. The final outdoor pass also reopens 25
        # legacy cells, whose still-valid saves must stay exactly in place.
        assert(dry==2715 and open_cells==25)
    else:
        assert(dry==2444+220 and open_cells==0)
    print("PASS Godot court, ring and parking journal positions ",dry)
    print("PASS Godot AD V74 journal positions ",recovered)
    print("PASS Godot V58 four tower walks, online prediction, ",opened," new cells and ",moved," journal/leave recoveries")
    quit()
