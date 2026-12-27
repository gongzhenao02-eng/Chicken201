extends RefCounted
# Explicitly local. Only numeric timings, frame dimensions, draw counts
# and coarse flags are retained; there are no coordinates or identifiers.
const CAP=4096
const FIELDS=["interval_us","script_us","physics_ms","draw_calls","objects","heap_bytes","texture_bytes","width","height","multimesh_writes","flags","npc_us","world_us","save_us","gallery_us"]
var enabled=false
var ring=PackedFloat64Array()
var frames=0
var then=0
var start=0
var previous=0
var npc=0
var world=0
var saved=0
var gallery=0
var writes=0

func toggle():
    if enabled:
        enabled=false
        return export_json()
    frames=0
    then=0
    saved=0
    writes=0
    ring.resize(CAP*FIELDS.size())
    enabled=true
    return true

func begin():
    start=Time.get_ticks_usec()
    previous=start-then if then else 0
    then=start
    npc=0
    world=0
    gallery=0

func end(game):
    var finish=Time.get_ticks_usec()
    var viewport=game.get_viewport()
    var size=viewport.get_visible_rect().size*viewport.scaling_3d_scale
    var flags=int(game.active)+int(game.panel.visible)*2+int(game.moving)*4+int(game.gallery and game.world.starry)*8+int(game.gallery and game.gallery.room!=null)*16+int(game.s.scene!="campus")*32
    var count=0
    if game.gallery:
        for batch in game.world.flowers.batches.values():count+=batch.changes94
    var offset=(frames%CAP)*FIELDS.size()
    var sample=[previous,finish-start,Performance.get_monitor(Performance.TIME_PHYSICS_PROCESS)*1000.,Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME),Performance.get_monitor(Performance.OBJECT_COUNT),Performance.get_monitor(Performance.MEMORY_STATIC),Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED),roundi(size.x),roundi(size.y),count-writes if frames else 0,flags,npc,world,saved,gallery]
    for i in sample.size():ring[offset+i]=sample[i]
    frames+=1
    writes=count
    saved=0

func export_json():
    var data=[]
    var durations=[]
    var ranked=[]
    var active_time=0.
    var limits=[33333,50000,100000,200000]
    var counts=[0,0,0,0]
    var excess=[0,0,0,0]
    for i in range(maxi(0,frames-CAP),frames):
        var offset=(i%CAP)*FIELDS.size()
        var row=ring.slice(offset,offset+FIELDS.size())
        data.append(row)
        if (int(row[10])&3)!=1 or row[0]<=0:continue
        durations.append(row[0])
        ranked.append([row[0],data.size()-1])
        active_time+=row[0]
        for j in limits.size():
            if row[0]>limits[j]:
                counts[j]+=1
                excess[j]+=row[0]-limits[j]
    durations.sort()
    ranked.sort_custom(func(a,b):return a[0]>b[0])
    var quantiles=[]
    if durations:
        for q in [.50,.95,.99]:quantiles.append(durations[ceili(durations.size()*q)-1])
    var slow=[]
    for pair in ranked.slice(0,10):slow.append({"index":pair[1],"samples":data.slice(maxi(pair[1]-3,0),pair[1]+4)})
    var rates=[]
    for n in counts:rates.append(n*60000000./maxf(active_time,1.))
    var file=FileAccess.open("user://diagnostics94.json",FileAccess.WRITE)
    if not file:return false
    file.store_string(JSON.stringify({"fields":FIELDS,"flag_bits":["active","menu","moving","starry","gallery","interior"],"samples":data,"top10":slow,"active_n":durations.size(),"interval_p50_p95_p99_us":quantiles,"thresholds_us":limits,"over_per_minute":rates,"excess_us":excess,"gpu_timer_available":false}))
    file.close()
    return true
