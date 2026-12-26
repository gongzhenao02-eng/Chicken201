extends SceneTree
# Start in an isolated XDG_DATA_HOME. Use the production movement, prompt,
# conversation, save and restoration functions, including the F north door.
var g
var h
var d
var relay
var issues=[]

func _initialize():run.call_deferred()

func check(ok,reason):
    if ok:return
    issues.append(reason)
    push_error(reason)

func tap(k):
    var e=InputEventKey.new()
    e.keycode=k
    e.pressed=true
    g._unhandled_input(e)

func load_profile():
    var file=g.store.restore(g.s)
    g.j.clear()
    g.j.merge(file)
    g.apply()
    g.resume()
    h.tick(.016)

func outside(i):
    g.resume()
    var id=d.front(i)
    var gate=g.s.doors[id]
    var end=g.graph.graph.get_point_position(g.graph.gate[id])
    g.s.scene="campus"
    g.s.x=end.x
    g.s.y=end.y
    g.s.last=""
    g.s.lock=""
    g.s.travel.reset()
    g.near=""
    g.face_door(gate,true)
    g.sync_door()
    check(g.available_door().get("id")==id and g.commons_prompt.is_visible_in_tree(),"two choices "+id)
    check(g.door_prompt.text.contains("15"+char(65+i)),"door label "+id)
    return gate

func enter(i,walk=false):
    var gate=outside(i)
    if walk:
        g.keys[KEY_W]=true
        for n in 200:
            g._physics_process(1./60.)
            if h.queued:break
        g.keys.clear()
    else:tap(KEY_Q)
    h.tick(.016)
    check(h.room and relay.here()==i and gate.id==g.s.last,"correct lobby "+str(i))
    return h.room!=null

func speak(i):
    if i==5:
        h.pos=Vector2(3.65,-80.)
        h.align(0.)
    else:
        for k in 24:
            var p=h.room.clerk+Vector2.from_angle(k*TAU/24.)*1.6
            if h.passable(p):
                h.pos=p
                break
    h.view(.016)
    tap(KEY_Q)
    check(h.state==("talk" if i==5 else "host"),"speak "+str(i))
    tap(KEY_R)
    check(h.state=="relay" and relay.speaker==i,"relay "+str(i))

func back_out(gate):
    h.leave()
    var v=Vector2(g.s.x-gate.outside.x,g.s.y-gate.outside.y)
    check(g.s.scene=="campus" and g.s.last==gate.id and v.length()<.001,"same exit "+gate.id)
    check(g.world.orbit.intent(Vector2.UP).dot(Vector2(gate.dx,gate.dy))>.999,"exit facing "+gate.id)

func run():
    if FileAccess.file_exists("user://visitor-v2.json"):
        push_error("Use an empty user directory")
        quit(1)
        return
    g=load("res://campus.tscn").instantiate()
    root.add_child(g)
    if not g.initialized:g.select_language("zh",false)
    g.set_process(false)
    g.set_physics_process(false)
    g.resume()
    h=g.gallery
    d=h.dorm
    relay=d.relay
    if not relay.story:
        push_error("Missing relay105.json")
        quit(1)
        return
    check(d.doors.size()==16 and d.fronts.size()==8,"16 thresholds")
    check(relay.step==0 and not relay.ending,"empty journal")
    for i in 8:
        var gate=outside(i)
        check(gate.no==[47,46,39,38,43,42,35,34][i],"calibrated front "+str(i))
        g.commons_prompt.pressed.emit()
        h.tick(.016)
        check(not h.room and not h.queued and g.s.scene==gate.scene,"shared residence "+str(i))
        d.reopen()
        h.tick(.016)
        check(h.room and relay.here()==i,"commons to lobby "+str(i))
        if not h.room:
            quit(1)
            return
        h.leave(true,true)
        check(g.s.scene==gate.scene and g.s.last==gate.id,"lobby to commons "+str(i))
        tap(KEY_Q)
        check(g.s.scene=="campus","exit residence "+str(i))
        if not enter(i,true):
            quit(1)
            return
        tap(KEY_M)
        relay.journal()
        check(relay.page=="journal" and not relay.step,"no remote reward")
        tap(KEY_ESCAPE)
        if i==7:
            speak(i)
            tap(KEY_1)
            check(relay.page=="early" and not relay.step and not relay.ending,"early H")
            tap(KEY_ESCAPE)
        back_out(gate)
    g.j.progress=["relay105/5/1","relay105/8/9","test/other"]
    relay.restore()
    check(relay.step==0,"reject invalid progress")
    g.show_page("tasks")
    g.resume()
    for i in 8:
        g.j.lang="en" if i%2 else "zh"
        if not enter(i):
            quit(1)
            return
        if i==5 or i==3:
            g.save()
            load_profile()
            check(h.room and relay.here()==i and relay.step==i and g.s.last==d.front(i),"front save and restore "+str(i))
        speak(i)
        check(relay.page=="first" and relay.step==i,"first page "+str(i))
        tap(KEY_SPACE)
        tap(KEY_LEFT)
        check(relay.page=="first","back")
        tap(KEY_SPACE)
        tap(KEY_SPACE)
        check(relay.page=="question","question "+str(i))
        var correct=int(relay.story.chapters[i].correct)
        for other in [1,2]:
            tap(KEY_1+(correct+other)%3)
            check(relay.page=="wrong" and relay.step==i,"wrong answer "+str(i))
        if i==0:g.store.blocked=true
        tap(KEY_1+correct)
        check(relay.page=="reward" and relay.step==i+1,"reward "+str(i))
        if i==0:
            check(relay.save_failed,"failure is visible")
            g.store.blocked=false
            relay.retry()
            check(not relay.save_failed,"retry successful")
        tap(KEY_1+correct)
        check(relay.step==i+1 and g.j.progress.has("relay105/%d/0"%(i+1)),"single reward")
        check("test/other" in g.j.progress and g.j.progress.filter(func(k):return k.begins_with("relay105/")).size()==1,"journal isolation")
        if i==5:check(h.choice==-1 and not g.world.gallery_unlocked,"F relay independent from painter")
        if i==7:break
        if i==0:
            relay.walk()
            check(not h.room and g.passage.route and g.j.marker==d.front(1),"follow next clue")
            g.passage.cancel()
        else:back_out(g.s.doors[d.front(i)])
    load_profile()
    check(relay.step==8 and not relay.ending,"ending pending after reload")
    speak(7)
    check(relay.page=="final","choice pending")
    tap(KEY_2)
    check(relay.ending==2 and relay.page=="credits","second ending")
    tap(KEY_1)
    check(relay.ending==2,"immutable ending")
    tap(KEY_SPACE)
    check(relay.page=="last","last page")
    h.close()
    h.floorplan()
    relay.journal()
    relay.screening()
    check(relay.page=="screening","review screening")
    tap(KEY_LEFT)
    check(relay.page=="journal","return to inventory")
    for i in 8:
        relay.evidence(i)
        check(relay.page=="evidence" and relay.step==8 and relay.ending==2,"review clue "+str(i))
        tap(KEY_LEFT)
    h.leave()
    if not enter(0):
        quit(1)
        return
    speak(0)
    check(relay.page=="again" and relay.ending==2,"postscript")
    relay.show_page("first")
    tap(KEY_SPACE)
    tap(KEY_SPACE)
    check(relay.page=="again" and relay.step==8 and relay.ending==2,"safe replay")
    h.leave()
    g.store.owner="relay-test"
    load_profile()
    check(relay.step==0 and not relay.ending,"other profile isolated")
    g.j.progress=["relay105/8/0"]
    relay.restore()
    if not enter(7):
        quit(1)
        return
    speak(7)
    tap(KEY_1)
    check(relay.ending==1 and "relay105/8/1" in g.j.progress,"first ending")
    h.leave()
    g.store.owner="guest"
    load_profile()
    check(relay.ending==2 and relay.step==8 and d.count()==0,"old ending restored independently")
    print("LOBBIES 8 fronts, walk, Q, shared button, two-way, saved F, 8 clues, 16 retries, 2 endings, 2 profiles. Issues ",issues)
    quit(0 if issues.is_empty() else 1)
