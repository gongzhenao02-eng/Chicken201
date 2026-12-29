extends SceneTree
# Use only with an isolated user:// directory. Optionally export DKU_ROOM_SHOTS.
var g
var h
var d
var bad=0
var output=""
func _initialize():run.call_deferred()

func expect(value,label):
    if not value:
        push_error(label)
        bad+=1

func shot(key):
    if output=="" or DisplayServer.get_name()=="headless":return
    for i in 3:
        h.tick(.016)
        await RenderingServer.frame_post_draw
    var status=root.get_texture().get_image().save_png(output+"/"+key+".png")
    expect(status==OK,"capture "+key)

func enter(i):
    var door=g.s.doors[d.key(i)]
    g.s.scene="campus"
    g.s.x=door.outside.x
    g.s.y=door.outside.y
    g.s.lock=""
    h.align(0.)
    g.keys[KEY_A if door.dx>0 else KEY_D]=true
    for k in 174:
        g._physics_process(1./60.)
        if h.queued:break
    g.keys.clear()
    h.tick(.016)
    h.veil.hide()
    h.toast.hide()
    return h.room!=null and (d.current==i or i==5 and d.current==-1)

func tap(key):
    var event=InputEventKey.new()
    event.keycode=key
    event.pressed=true
    g._unhandled_input(event)

func move_to(target,radius=1.57):
    var start=h.pos
    var nodes=[Vector2i.ZERO]
    var links={Vector2i.ZERO:Vector2i.ZERO}
    var cursor=0
    var cell=Vector2i.ZERO
    var stride=.295
    var found=false
    var keys={Vector2i.LEFT:KEY_A,Vector2i.RIGHT:KEY_D,Vector2i.DOWN:KEY_S,Vector2i.UP:KEY_W}
    while cursor<nodes.size():
        cell=nodes[cursor]
        cursor+=1
        var p=start+Vector2(cell)*stride
        if p.distance_to(target)<radius:
            found=true
            break
        for direction in keys:
            var next=cell+direction
            if links.has(next):continue
            if not h.passable(start+Vector2(next)*stride):continue
            if not h.passable(p+Vector2(direction)*stride*.5):continue
            links[next]=cell
            nodes.append(next)
    if not found:
        print("NO PATH ",d.current," ",target)
        return false
    h.align(0.)
    var route=[]
    while cell!=Vector2i.ZERO:
        route.push_front(cell-links[cell])
        cell=links[cell]
    for step in route:
        g.keys[keys[step]]=true
        for j in 6:
            g._physics_process(1./60.)
            if not h.room:return false
        g.keys.clear()
    var look=target-h.pos
    h.align(atan2(-look.x,-look.y),-.058)
    h.view(.016)
    print(" WALK ",route.size()," cells to ",h.pos," floor ",h.avatar.position.y)
    return h.pos.distance_to(target)<radius+.04


func run():
    if FileAccess.file_exists("user://visitor-v2.json") or FileAccess.file_exists("user://visitor-v2.json.bak"):
        push_error("Run in an empty XDG_DATA_HOME.")
        quit(1)
        return
    output=OS.get_environment("DKU_ROOM_SHOTS")
    g=load("res://campus.tscn").instantiate()
    root.add_child(g)
    if not g.initialized:g.select_language("zh",false)
    g.resume()
    g.set_process(false)
    g.set_physics_process(false)
    g.j.view=4
    h=g.gallery
    d=h.dorm
    g.show_page("map")
    g.resume()
    for i in 8:
        var plan=g.graph.plan(g.s,d.key(i))
        expect(plan and plan.points,"route "+str(i))
    for i in 8:
        var id=char(65+i)
        var start=Time.get_ticks_usec()
        if not enter(i):
            push_error("Failed door "+id)
            quit(1)
            return
        print("ENTER ",id," elapsed ms ",(Time.get_ticks_usec()-start)/1000.)
        if i==5:
            expect(h.room.works.size()==19,"F artworks")
            h.pos=Vector2(3.65,-80)
            h.align(0.)
            h.view(.016)
            h.activate()
            tap(KEY_END)
            h.answer(2)
            h.finish()
            h.toast.hide()
            await shot("F")
            h.leave()
            continue
        var n=h.room
        expect(h.passable(h.pos),"spawn")
        expect(h.pos==n.home,"entry")
        h.view(.016)
        await shot(id)
        expect(not h.passable(n.anchor),"item solid")
        expect(not h.passable(n.clerk),"host solid")
        expect(not h.passable(Vector2(0,.67)),"door wall")
        tap(KEY_M)
        expect(h.state=="map","guide")
        await shot(id+"-map")
        tap(KEY_ESCAPE)
        expect(move_to(n.anchor),"reach item "+id)
        await shot(id+"-item")
        expect(h.nearest=="clue","clue "+id)
        tap(KEY_Q)
        expect(h.state=="clue","inspection")
        if i==2:await shot("C-inspect")
        d.attempt(-1)
        expect(not d.clues.has(str(i)),"reject invalid")
        for code in [[7],[0,0,1],[17],[4,7],[1],[],[1],[1]][i]:d.attempt(code)
        expect(h.state=="found","found "+id)
        h.close()
        g.save()
        var here=h.pos
        var save=g.store.restore(g.s)
        g.j.clear()
        g.j.merge(save)
        g.apply()
        g.resume()
        h.tick(.016)
        expect(d.current==i and h.pos.distance_to(here)<.03 and d.clues.has(str(i)),"room restore "+id)
        h.veil.hide()
        h.toast.hide()
        expect(move_to(h.room.clerk,1.98),"reach host "+id)
        if i==3:expect(h.avatar.position.y>3.59,"upstairs")
        await shot(id+"-host")
        expect(h.nearest=="host","host "+id)
        tap(KEY_Q)
        expect(h.state=="host","dialogue")
        if i==4:await shot("E-dialogue")
        tap(KEY_1+i%2)
        expect(d.decisions.get(str(i))==i%2,"seal "+id)
        if i==7:
            expect(d.count()==8 and h.state=="finale","all eight")
            await shot("H-finale")
            for outcome in 3:
                d.finale()
                d.choose_end(outcome)
                expect(h.state=="credits","ending "+str(outcome))
            expect(d.endings==7,"three endings")
        h.close()
        if i==3:
            expect(move_to(Vector2(5.68,-9.5),.54),"east stair")
            expect(h.avatar.position.y>1.5 and h.avatar.position.y<2.1,"on stair")
        expect(move_to(Vector2(0.,-1.01),.35),"walk to exit "+id)
        expect(h.nearest=="exit","exit prompt "+id)
        tap(KEY_Q)
        expect(g.s.scene=="campus" and g.s.last==d.key(i) and g.s.lock==d.key(i),"campus exit "+id)
    for i in [0,1,2,3,4,6,7]:
        expect(enter(i),"return")
        expect(d.decisions.has(str(i)),"saved")
        var legacy=g.j.gallery
        legacy.rooms101.erase("floorplan")
        legacy.u=-1.7
        legacy.s=6.8
        h.restore()
        h.tick(.016)
        expect(h.pos==h.room.home and d.decisions.has(str(i)),"V101 migration "+str(i))
        h.leave(true,true)
        expect(g.s.scene==g.s.doors[d.key(i)].scene,"legacy "+str(i))
    expect(g.store.valid(g.s,g.store.restore(g.s)),"final save")
    print("DONE 8 halls, 19 paintings, 7 clues, 7 NPC answers, seals ",d.count(),", endings ",int(d.endings==7)*3,", failures ",bad)
    quit(1 if bad else 0)
