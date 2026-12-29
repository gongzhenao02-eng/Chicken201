extends SceneTree
# Reproducible CPU visibility benchmark. Use a fresh profile and the packaged app.
const SITES=[[370,5],[153,-96],[-202,-42],[-66,75],[352,-133],[-239,145],[207,-229],[165,155]]
var elapsed:Array[int]=[]
var checks=0
var existing=0
var additions=0
var signature=HashingContext.new()

func _initialize():
    run.call_deferred()

func run():
    var game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    await process_frame
    if game.chooser:game.select_language("zh",false)
    game.resume()
    game.set_process(false)
    game.set_physics_process(false)
    game.j.quiet=true
    game.j.view=4
    var flowers=game.world.flowers
    var air={"season":1,"sky":Vector3.ZERO,"wind":0.}
    signature.start(HashingContext.HASH_SHA256)
    var laps=2
    if OS.get_cmdline_user_args().size():laps=int(OS.get_cmdline_user_args()[0])
    for lap in laps+1:
        for n in SITES.size():
            var pt=SITES[n]
            game.s.prefs.quality="low" if n==6 else ("high" if n in [1,2] else "dynamic")
            root.scaling_3d_scale=.70 if n==6 else 1.
            air.season=[1,3,0,2][n%4]
            for i in 96:
                var t=i*TAU/96
                var angle=.24+.16*cos(t)
                var player=Vector3(pt[0]+sin(t)*4,0,pt[1]+cos(t)*4)
                var eye=player+Vector3.UP*1.46
                var reach=4.5+sin(.177*i)
                var ry=reach*tan(deg_to_rad(24))
                var start=Time.get_ticks_usec()
                flowers.scan(game.s,eye,ry*1.6,ry,angle,1./60,"neutral",true,.083*i,player,reach,air,false)
                var delta=Time.get_ticks_usec()-start
                if lap>0:elapsed.append(delta)
                elif i%8==0:sample(flowers)
    assert(existing>checks*20)
    elapsed.sort()
    var result={"checks":checks,"visible":existing,"extra":additions,"digest":signature.finish().hex_encode(),
        "frames":elapsed.size(),"p50":pct(.5),"p95":pct(.95),"p99":pct(.99),"max":pct(1.0),
        "over16":elapsed.filter(func(t):return t>16667).size()}
    print("SWEEP ",JSON.stringify(result))
    game.queue_free()
    await process_frame
    quit()

func pct(p):
    return elapsed[ceili(elapsed.size()*p)-1]/1000.

func sample(flowers):
    checks+=1
    for key in flowers.count:
        var total=flowers.count[key]
        assert(flowers.group_nodes[key].visible==(total>0))
        assert(flowers.groups[key].visible_instance_count==total)
        if total==0:continue
        if key.begins_with("fw82"):
            additions+=total
            continue
        existing+=total
        signature.update(key.to_utf8_buffer())
        signature.update(var_to_bytes(flowers.written[key].slice(0,total)))
