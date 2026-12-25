extends SceneTree
# XDG_DATA_HOME="$(mktemp -d)" godot --headless --path build/native/app87 --script res://test_gallery94.gd
var game
var hall
var problems=[]
var visits=0
func _initialize():run.call_deferred()

func expect(value,label):
    if not value:
        problems.append(label)
        push_error(label)

func tap(key,shift=false):
    var event=InputEventKey.new()
    event.keycode=key
    event.pressed=true
    event.shift_pressed=shift
    game._unhandled_input(event)

func shot(name):
    var output=OS.get_environment("DKU_ROOM_SHOTS")
    if not output or DisplayServer.get_name()=="headless":return
    for frame in 4:
        hall.tick(.016)
        await RenderingServer.frame_post_draw
    var result=root.get_texture().get_image().save_png(output+"/"+name+".png")
    expect(result==OK,"capture "+name)
    if hall.panel.visible:
        var bounds=hall.panel.get_global_rect()
        expect(bounds.position.y>=0 and bounds.end.y<=760.5 and bounds.end.x<=1200.5,"panel fits "+name)
        print("CAPTURE ",name," ",bounds)

func approach(door):
    var s=game.s
    s.scene="campus"
    s.x=door.outside.x
    s.y=door.outside.y
    s.lock=""
    for i in 174:
        s.step(-door.dx,-door.dy)
        if hall.queued or s.scene!="campus":break

func enter():
    var start=Time.get_ticks_usec()
    approach(game.s.doors[hall.DOOR])
    hall.tick(.016)
    visits+=1
    expect(hall.room!=null,"F threshold")
    if not hall.room:return false
    expect(hall.room.works.size()==19,"All 19 works")
    print("VISIT ",visits," enter_ms=",(Time.get_ticks_usec()-start)/1000.," heap=",Performance.get_monitor(Performance.MEMORY_STATIC)," texture=",Performance.get_monitor(Performance.RENDER_TEXTURE_MEM_USED))
    return true

func facing(x,s,yaw):
    hall.pos=Vector2(x,-s)
    hall.align(yaw)
    hall.view(.016)

func account(n):
    game.store.owner="gallery-test-"+str(n)
    var fresh=game.store.restore(game.s)
    game.j.clear()
    game.j.merge(fresh)
    game.apply()
    game.resume()
    hall.tick(.016)

func run():
    if FileAccess.file_exists("user://visitor-v2.json") or FileAccess.file_exists("user://player-gallery-test-0.json"):
        push_error("Use an empty temporary user profile.")
        quit(1)
        return
    game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    if not game.initialized:game.select_language("zh",false)
    game.set_process(false)
    game.set_physics_process(false)
    game.resume()
    hall=game.gallery
    var west=game.s.doors[hall.DOOR]
    var count=0
    for door in game.data.doors:
        if door.scene==west.scene and door.id!=west.id:
            approach(door)
            expect(game.s.scene==west.scene and not hall.queued,"unchanged "+door.id)
            count+=1
    expect(count==3,"3 unchanged doors")
    game.s.scene="campus"
    game.s.last=""
    game.s.x=west.outside.x
    game.s.y=west.outside.y
    game.s.lock=""
    game.save()
    var old=game.j.duplicate(true)
    old.erase("gallery")
    var migrated=game.store.recover_doors(game.s,old)
    expect(game.store.valid(game.s,migrated) and not migrated.gallery,"V2 migration")
    for i in 3:
        account(i)
        game.j.gallery={"active":true}
        hall.restore()
        tap(KEY_X)
        tap(KEY_J)
        tap(KEY_J,true)
        tap(KEY_N)
        expect(not game.world.starry and not game.world.gallery_unlocked,"locked owner "+str(i))
        if not enter():
            quit(1)
            return
        game.j.quiet=i==2
        game.j.lang="en" if i==1 else "zh"
        game.climate.p.large=i==1
        game.climate.p.bind="J" if i==1 else "Q"
        var key=KEY_J if i==1 else KEY_Q
        if i==0:
            game.keys[KEY_W]=true
            for step in 890:game._physics_process(1./60.)
            expect(hall.pos.y< -43. and hall.pos.y> -47.,"free movement through the corridor")
            game.keys.clear()
            game.save()
            var pause_position=hall.pos
            account(0)
            expect(hall.room and hall.pos.distance_to(pause_position)<.04,"restore midway")
            tap(KEY_M)
            expect(hall.state=="map","corridor map")
            tap(KEY_ESCAPE)
            for item in hall.room.works:
                var row=item.row
                var x=-1.94 if row.side=="L" else 1.94
                facing(0 if row.id=="END" else x,82 if row.id=="END" else row.s,0 if row.id=="END" else signf(-x)*PI*.5)
                expect(hall.nearest==row.id,"focus "+row.id)
                tap(key)
                expect(hall.state=="art" and hall.art.full!=null,"study "+row.id)
                tap(KEY_EQUAL)
                expect(hall.lens>1.,"zoom "+row.id)
                tap(KEY_HOME)
                tap(KEY_ESCAPE)
                expect(not hall.state and hall.lens==1. and not game.world.starry,"close "+row.id)
            expect(hall.seen.size()==19,"private study log")
        facing(3.65,80.,0)
        tap(key)
        expect(hall.state=="talk","dialogue")
        tap(KEY_ESCAPE)
        expect(not game.world.gallery_unlocked,"cancel")
        hall.view(.016)
        tap(key)
        tap(KEY_1+i)
        expect(hall.page_index==0 and not game.world.gallery_unlocked and hall.state=="talk","early answer ignored")
        for frame in 80:hall.tick(.1)
        if i==0:await shot("F-start")
        if i==1:await shot("F-english")
        tap(KEY_SPACE)
        expect(hall.page_index==1,"turn page")
        tap(KEY_LEFT)
        expect(hall.page_index==0,"previous")
        var held=InputEventKey.new()
        held.keycode=KEY_ENTER
        held.pressed=true
        held.echo=true
        game._unhandled_input(held)
        expect(hall.page_index==0,"key echo ignored")
        if i==0:
            for j in 4:tap(key)
        else:tap(KEY_END)
        tap(KEY_ENTER)
        expect(hall.state=="talk" and hall.page_index==4,"five pages and explicit question")
        if i==0:await shot("F-question")
        if i==1:await shot("F-question-en")
        if i==2:game.store.blocked=true
        var before=Time.get_ticks_usec()
        tap(KEY_1+i)
        print("FIRST ANSWER ",i," ms=",(Time.get_ticks_usec()-before)*.001)
        expect(game.world.starry and game.world.gallery_unlocked and hall.state=="play","unlock "+str(i))
        hall.answer((i+1)%3)
        expect(hall.choice==i,"first choice preserved")
        if i==2:
            expect(not hall.saved_choice,"failed save shown")
            game.store.blocked=false
            hall.retry_save()
            expect(hall.saved_choice,"retry persisted")
        if i==1:tap(KEY_ESCAPE)
        else:
            for frame in 180:hall.tick(.10)
            expect(hall.state=="play" and hall.fx<0. and hall.page_index==0,"response outlasts animation")
            if i==0:await shot("F-unlocked")
            tap(KEY_RIGHT)
            tap(KEY_SPACE)
            tap(KEY_LEFT)
            expect(hall.page_index==1 and hall.state=="play","reply paging")
            tap(KEY_X)
            expect(not game.world.starry and hall.page_index==1,"manual X from reply")
            tap(KEY_X)
            tap(KEY_N)
            expect(not game.world.starry and hall.state=="play","manual N from reply")
            tap(KEY_X)
            tap(KEY_ENTER)
            if i==0:await shot("F-last")
            tap(KEY_ENTER)
        expect(not hall.state and game.world.starry,"finish or skip")
        account(i)
        expect(game.world.starry and hall.room and not hall.state and hall.choice==i,"restore account and no replay")
        hall.view(.016)
        tap(KEY_X)
        expect(not game.world.starry,"disable before reentry")
        tap(key)
        if i==0:await shot("F-return")
        tap(KEY_ENTER)
        tap(KEY_ENTER)
        expect(hall.page_index==2,"three returning pages")
        tap(KEY_1+(i+1)%3)
        expect(hall.answer_index==(i+1)%3,"different response on return")
        tap(KEY_ESCAPE)
        expect(hall.choice==i and game.world.starry,"revisit restores theme without changing initial choice")
        print("PASS route ",i," quiet=",game.j.quiet," first 5 + reply 3 + return 3, persisted ",hall.choice," active ",game.world.starry)
        tap(KEY_X)
        facing(0,1.,PI)
        game.keys[KEY_W]=true
        for step in 18:game._physics_process(1./60.)
        game.keys.clear()
        expect(not hall.room and not game.world.starry and game.s.lock==hall.DOOR,"walk out and preserve lighting")
    account(0)
    expect(hall.choice==0 and not game.world.starry,"separate owners")
    while visits<10:
        if not enter():
            quit(1)
            return
        hall.leave()
        await process_frame
        print("AFTER ",visits," heap=",Performance.get_monitor(Performance.MEMORY_STATIC)," objects=",Performance.get_monitor(Performance.OBJECT_COUNT))
    game.diag94.toggle()
    game._process(.016)
    game._process(.016)
    game.diag94.toggle()
    expect(FileAccess.file_exists("user://diagnostics94.json"),"diagnostics")
    for i in 10:
        game.show_page("map")
        var ids={}
        for child in game.list.get_children():
            var id=child.get_meta("action","")
            if id:
                expect(not ids.has(id),"no duplicate "+id)
                ids[id]=true
        expect(ids.size()>=24,"first map page")
        game.resume()
        await process_frame
    print("GALLERY RESULTS ",problems)
    quit(0 if not problems else 1)
