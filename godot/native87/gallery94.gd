extends Node
# A personal subscene. Save the verified campus landing in the existing
# journal and store local coordinates separately. No synthetic map ID is
# sent to routing, legacy indoor exits, or the multiplayer protocol.
const DOOR="door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3"
const Room=preload("res://gallery_space94.gd")
const Painter=preload("res://painter103.gd")
const PAINTER_POS=Vector2(3.65,-81.8)
const PAINTER_REACH=3.05
var page_index=0
var answer_index=-1
var saved_choice=true
var game
var dorm=preload("res://dorm101.gd").new()
var orbit
var layer=CanvasLayer.new()
var room
var queued=""
var pos=Vector2(0,-2.18)
var state=""
var nearest=""
var panel
var menu
var pointer
var toggle
var action
var toast
var veil
var elapsed=0.
var progress=0.
var hold=0.
var hint=""
var first=false
var avatar
var art
var image
var lens=1.
var pan=Vector2.ZERO
var pinch={}
var saved_zoom=1.
var saved_view=0
var old_owner=""
var fx=-1.
var tint
var seen=[]
var choice=-1
var stamp=""
var original={}
var catalog=[]

func tr2(zh,en):
    return en if game.j.lang=="en" else zh

func install(g):
    game=g
    orbit=game.world.orbit
    layer.layer=13
    add_child(layer)
    menu=HBoxContainer.new()
    layer.add_child(menu)
    menu.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
    menu.grow_horizontal=Control.GROW_DIRECTION_BEGIN
    menu.offset_top=24
    menu.offset_left=-128
    menu.offset_right=-108
    toggle=button(menu,"",toggle_sky,130)
    var map_btn=button(menu,"M · "+tr2("长廊图","Map"),floorplan,116)
    map_btn.name="Floorplan"
    pointer=button(layer,"",activate,320)
    pointer.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM)
    pointer.offset_top=-106
    pointer.offset_bottom=-50
    pointer.offset_left=-160
    pointer.offset_right=160
    panel=PanelContainer.new()
    layer.add_child(panel)
    panel.theme=preload("res://journal.tres")
    var style=game.hud.surface(Color("0e2038f5"),18,Color("d9ad6c"))
    style.set_content_margin_all(20)
    panel.add_theme_stylebox_override("panel",style)
    toast=Label.new()
    layer.add_child(toast)
    toast.theme=panel.theme
    toast.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP)
    toast.grow_horizontal=Control.GROW_DIRECTION_BOTH
    toast.offset_top=28
    toast.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
    var sty=game.hud.surface(Color("10243be6"),14,Color("d4ab67"))
    sty.set_content_margin_all(14)
    toast.add_theme_stylebox_override("normal",sty)
    veil=ColorRect.new()
    layer.add_child(veil)
    veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    veil.mouse_filter=Control.MOUSE_FILTER_IGNORE
    veil.color=Color("101b2c")
    for i in [menu,pointer,panel,toast,veil]:i.hide()
    dorm.install(self)
    restore()
    doorway()

func doorway():
    if not game.s.doors.has(DOOR):return
    var door=game.s.doors[DOOR]
    var p=game.s.world(door.trigger.x,door.trigger.y,"campus")
    p.y=game.world.actor.ground(p.x,p.z)
    var node=Node3D.new()
    game.world.stage.add_child(node)
    node.position=p+Vector3(-.18,0,0)
    var mark=Label3D.new()
    mark.font=preload("res://journal.tres").default_font
    mark.font_size=64
    mark.pixel_size=.007
    mark.modulate=Color("f2d296")
    mark.outline_size=0
    mark.text="F"
    mark.position=Vector3(-.37,3.53,0)
    mark.rotation.y=-PI*.5
    node.add_child(mark)
    var mat=StandardMaterial3D.new()
    mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
    mat.albedo_color=Color("edbb74")
    for v in [-1,1]:
        for vertical in [true,false]:
            var m=MeshInstance3D.new()
            m.mesh=BoxMesh.new()
            m.mesh.size=Vector3(.04,.27,.018) if vertical else Vector3(.04,.018,.218)
            m.position=Vector3(0,1.42+(0. if vertical else .13*v),door.width/game.data.meterScale*.5+.18+(.10*v if vertical else 0.))
            m.material_override=mat
            node.add_child(m)
    var slit=MeshInstance3D.new()
    slit.mesh=BoxMesh.new()
    slit.mesh.size=Vector3(.064,.04,door.width/game.data.meterScale)
    slit.position=Vector3(0,.092,0)
    slit.material_override=mat
    node.add_child(slit)

func restore():
    if room:leave(false)
    queued=""
    var record=game.j.get("gallery",{})
    # Neither an old visual preference nor an arbitrary boolean grants access.
    var selected=record.get("answer",-1)
    # JSON.parse_string returns floats, including integral choices.
    choice=int(selected) if record.get("story")=="gallery-15f/v1" and typeof(selected) in [TYPE_FLOAT,TYPE_INT] and selected==int(selected) and int(selected) in [0,1,2] else -1
    stamp=str(record.get("date",""))
    seen=record.seen if record.get("seen") is Array else []
    game.world.gallery_unlocked=choice>=0
    var requested=choice>=0 and record.get("active")==true
    game.world.set_starry(requested)
    game.sky_failed=requested and not game.world.starry
    game.lighting_until=Time.get_ticks_msec()+7000 if game.sky_failed else 0
    saved_choice=true
    game.s.return_via={}
    if game.s.scene!="campus" and record.get("side_door")==game.s.last:
        for alt in game.data.get("commons55",{}).get("passages",[]):
            if alt.id==game.s.last:game.s.return_via=alt
    if record.get("inside")==true and game.s.scene=="campus" and dorm.matches(5,game.s.last):
        queued="restore"
    dorm.restore(record.get("rooms101",{}))
    if dorm.pending>=0:queued="restore"
    old_owner=game.store.owner

func snapshot():
    if old_owner!=game.store.owner:return
    if queued=="restore":return
    var record={"inside":room!=null and dorm.current<0,"seen":seen,"rooms101":dorm.record()}
    if game.s.scene!="campus" and game.s.return_via.get("id")==game.s.last:
        record.side_door=game.s.last
    if choice>=0:
        record.merge({"story":"gallery-15f/v1","answer":choice,"date":stamp,"active":game.world.starry})
    if room:
        record.merge({"u":pos.x,"s":-pos.y,"yaw":orbit.yaw,"pitch":orbit.pitch})
    game.j.gallery=record

func busy():
    return room!=null or state=="online"

func gate(id,online):
    if id!=DOOR:return false
    if not room and not queued:queued="online" if online or game.pond.room else "enter"
    return true

# Stop before the shared server's ordinary door test. Keep sending
# stationary updates while the visitor decides whether to leave the room.
func online_approach(direction:Vector2):
    if game.pond.room=="" or game.s.scene!="campus" or game.s.lock==DOOR or state or queued:return false
    var door=game.s.doors[DOOR]
    var normal=Vector2(door.dx,door.dy)
    var offset=Vector2(game.s.x-door.trigger.x,game.s.y-door.trigger.y)
    var d=offset.dot(normal)
    if direction.dot(normal)>=-.12 or d<-.05 or d>4.75 or absf(offset.cross(normal))>door.width*.5:return false
    queued="online"
    game.s.lock=DOOR
    return true

func lobby():
    game.pond.leave()
    close()
    enter()

func enter(resume=false):
    if room or game.pond.room!="":return false
    if dorm.pending>=0 and dorm.pending!=5:
        room=dorm.build()
        if not room:return false
    else:
        # F keeps its own local coordinates. Preserve the actual threshold
        # when arriving through the north lobby or restoring a gallery save.
        var id=DOOR
        if dorm.pending==5 or resume:
            dorm.pending=-1
            if not dorm.matches(5,game.s.last):return false
            id=game.s.last
        var door=game.s.doors[id]
        if not game.s.clear(door.outside.x,door.outside.y,"campus"):return false
        game.s.scene="campus"
        game.s.x=door.outside.x
        game.s.y=door.outside.y
        game.s.last=id
        game.s.return_via={}
        game.s.lock=id
        var data=Room.ROOT+"catalog.json"
        catalog=JSON.parse_string(FileAccess.get_file_as_string(data)) if FileAccess.file_exists(data) else null
        var n=Room.new()
        n.name="gallery-15f"
        add_child(n)
        if not catalog is Array or catalog.size()!=19 or not n.build(catalog,game):
            n.free()
            game.notice=tr2("画廊资源未就绪，请稍后重新进门。","Gallery unavailable. Please try the door again.")
            return false
        room=n
        room.show_card(choice)
    game.passage.cancel()
    game.keys.clear()
    game.s.travel.reset()
    var record=game.j.get("gallery",{}) if resume else {}
    saved_zoom=game.j.zoom
    saved_view=game.j.view
    for k in ["u","s","yaw","pitch"]:
        if typeof(record.get(k,0)) not in [TYPE_INT,TYPE_FLOAT] or not is_finite(record.get(k,0)):record={}
    if dorm.current>=0 and (not record.get("rooms101") is Dictionary or record.rooms101.get("floorplan")!=102):
        record={}
    pos=Vector2(float(record.get("u",0)),-float(record.get("s",2.18)))
    if dorm.current>=0 and (not record.has("u") or not passable(pos)):
        # V101 coordinates are in the old single-aisle plan. Keep clues and
        # seals but use the redesigned entrance when loading a prior save.
        pos=room.home
        record={"yaw":room.entry_yaw,"pitch":room.entry_pitch}
    elif not passable(pos):pos=Vector2(0,-2.18)
    align(float(record.get("yaw",0)),float(record.get("pitch",0)))
    game.world.draw_world(.016,false)
    avatar=game.world.actor.people[game.j.avatar].pivot
    game.world.actor.yaw=PI+orbit.yaw
    game.world.actor.prev=Vector3(pos.x,0,pos.y)
    avatar.reparent(room,false)
    game.world.hide()
    game.hud.hide()
    game.ui.hide()
    orbit.pad.reparent(layer,false)
    game.world.sitting=false
    room.cam.make_current()
    fx=-1.
    hold=0.
    progress=0.
    veil.modulate.a=.85
    veil.show()
    close()
    update_glow()
    view(.016)
    var at=dorm.current if dorm.current>=0 else 5
    if dorm.relay.active_at(at):
        tell(dorm.relay.objective()+"   ·   "+tr2("M 查看任务","M for the quest"))
    elif dorm.current>=0:
        tell(dorm.title(dorm.current)+"   ·   "+tr2("M 查看本层地图","M to see this floor"))
    game.save()
    return true

func align(yaw,pitch=0.):
    orbit.clear()
    orbit.yaw=yaw
    orbit.goal=yaw
    orbit.pitch=clampf(pitch,-.4,.46)
    orbit.tilt=orbit.pitch

func leave(write=true,ordinary=false):
    if not room:return
    close()
    avatar.reparent(game.world.actor,false)
    orbit.pad.reparent(game.hud,false)
    game.world.camera.make_current()
    game.world.show()
    game.ui.show()
    game.hud.show()
    room.free()
    room=null
    pointer.hide()
    menu.hide()
    toast.hide()
    veil.hide()
    hold=0.
    game.keys.clear()
    var side=dorm.current
    dorm.current=-1
    if not write:return
    # Both entrances lead back to their own original, navigable landing.
    var door=game.s.doors[game.s.last]
    var p=door.inside if ordinary else door.outside
    var scene=door.scene if ordinary else "campus"
    if (ordinary and side<0 or not ordinary and side>=0) and game.s.clear(p.x,p.y,scene):
        game.s.scene=scene
        game.s.x=p.x
        game.s.y=p.y
        game.s.return_via={}
    game.j.view=saved_view
    game.j.zoom=saved_zoom
    game.s.travel.reset()
    game.s.lock=game.s.last
    game.s.travel.floor_height=game.s.travel.platform(game.s.x,game.s.y,game.s.scene)
    game.s.travel.height=game.s.travel.floor_height
    game.face_door(game.s.doors[game.s.last],game.s.scene!="campus")
    game.world.draw_world(0.,false)
    game.save()

func passable(v):
    if dorm.current>=0:return room.safe(v)
    var s=-v.y
    var x=absf(v.x)
    if s<.38 or s>83.36 or x>5.64:return false
    if s<5.29 and (x>2.32 or (x>1.48 and absf(s-3.53)<.68)):return false
    if s>70.34:
        return v.distance_to(Vector2(3.65,-81.8))>.62 and not (v.x>4.28 and s>81.63)
    if absf(s-67.)<.47:return x<1.53
    if s>41.32 and s<46.68:
        return v.x>-2.21 and v.x<3.31
    if (absf(s-53.)<1.14 or absf(s-59.)<1.14) and x>2.44:return false
    return x<3.10

func walk(dt):
    if not room or state or not game.active:return
    orbit.advance(dt,game.j.quiet)
    var keys=game.keys
    var rotate=int(KEY_LEFT in keys)-int(KEY_RIGHT in keys)
    orbit.goal=wrapf(orbit.goal+dt*rotate*1.95,-PI,PI)
    var ax=int(KEY_D in keys)-int(KEY_A in keys)
    var ay=int(KEY_S in keys or KEY_DOWN in keys)-int(KEY_W in keys or KEY_UP in keys)
    var input_axis=Vector2(ax,ay) if ax or ay else orbit.axis
    var direction=orbit.intent(input_axis)
    var running=KEY_SHIFT in keys or orbit.running
    var step=direction*dt*(5.6 if running else 2.95)
    var next=pos+step
    if next.y>-.48 and absf(next.x)<1.18 and step.y>0:
        leave()
        return
    if passable(Vector2(next.x,pos.y)):pos.x=next.x
    if passable(Vector2(pos.x,next.y)):pos.y=next.y
    game.moving=direction.length_squared()>.0001
    game.world.actor.run_mode=running

func view(dt):
    var forward=Vector2.UP.rotated(-orbit.yaw)
    var pitch=clampf(orbit.tilt,-.4,.46)
    var distance=2.47
    # Shorten the shoulder boom before the lens crosses a side wall,
    # a changing ceiling height or either end of the corridor.
    for i in 13:
        var step=.14+.19*i
        if not passable(pos-forward*step):
            distance=maxf(.045,step-.22)
            break
    var eye=pos-forward*distance
    if dorm.current>=0:
        var shoulder=Vector2(-forward.y,forward.x)
        var max_shift=minf(.54,distance*.27)
        for i in range(1,5):
            var shifted=eye+shoulder*(i*.25*max_shift)
            if not passable(shifted):break
            var middle=shifted.lerp(pos,.5)
            if not passable(middle):break
            if i==4:eye=shifted
    var cam=room.cam
    var height=room.elevation(pos) if dorm.current>=0 else 0.
    cam.position=Vector3(eye.x,height+1.57+(.14+pitch)*distance,eye.y)
    if dorm.current>=0:
        cam.position.y=maxf(cam.position.y,room.elevation(eye)+.64)
    cam.rotation=Vector3(-.076-pitch,orbit.yaw,0.)
    if dorm.current>=0:
        var lateral=(eye-pos).dot(Vector2(-forward.y,forward.x))
        cam.rotation.y+=atan2(lateral,distance+1.96)
        if dorm.current==2:
            var rise=smoothstep(-6.,-2.,pos.y)
            cam.position.y+=rise*.84
            cam.rotation.x-=rise*.102
    var actor=game.world.actor
    actor.walk_mode=true
    actor.update(game.s,game.j,Vector3(pos.x,0,pos.y),dt,game.moving,false,370.,null,"",null,null,false,true)
    avatar.position.y=height
    avatar.visible=distance>.69
    avatar.rotation.x=0.
    if dorm.current>=0:
        dorm.frame(dt)
        return
    # Frame both the speaker and the canvas above the dialogue controls.
    if state in ["talk","play"]:
        avatar.hide()
        cam.position=Vector3(1.88,1.31,-79.9)
        cam.rotation=Vector3(-.265,-.31,0.)
        room.painter.rotation.y=-.75
    else:room.painter.rotation.y=-1.79
    room.stream(pos,forward)
    room.rim.scale.z=.4+smoothstep(-2.88,-.61,pos.y)
    var normal=game.climate.p.mode
    if normal=="legacy":normal=game.data.pond.legacy[int(game.j.sky)]
    if normal=="auto":normal=game.data.pond.hours[(Time.get_time_dict_from_system(true).hour+8)%24]
    var sky="starry" if game.world.starry and fx<0. else normal
    if sky not in ["gold","night","starry"]:sky="neutral"
    if room.current_sky!=sky:
        room.current_sky=sky
        room.view.material_override.albedo_texture=room.texture94(sky+".webp")
        var rain=game.climate.p.weather in ["drizzle","rain","storm"]
        room.view.material_override.albedo_color=Color("abbcca") if rain and sky!="starry" else Color.WHITE
    if room.return_mark:room.return_mark.visible=choice>=0 and pos.y< -11. and forward.y>.52
    if state:return
    nearest=""
    var nearest_score=0.
    for item in room.works:
        var d=item.at-pos
        var score=d.normalized().dot(forward)
        if score>.68 and score>nearest_score and d.length()<=2.24:
            nearest_score=score
            nearest=item.row.id
    var painter=PAINTER_POS-pos
    if painter.length()<=PAINTER_REACH and (painter.length()<1.35 or painter.normalized().dot(forward)>.34 or not nearest):
        nearest="painter"
    if pos.x<-3.72 and absf(pos.y+81)<1.86:nearest="back"
    if pos.x>1.95 and absf(pos.y+44)<1.43:nearest="album"
    if pos.y>-1.92 and absf(pos.x)<1.66:nearest="exit"
    pointer.visible=nearest!=""
    if pointer.visible:
        var labels={"painter":tr2("和画家说话","Talk to the painter"),"back":tr2("回到门厅","Return to entrance"),"album":tr2("翻阅展册","Open guide"),"exit":tr2("回到校园","Back to campus")}
        pointer.text=game.climate.p.bind+"  ·  "+labels.get(nearest,tr2("端详","Study")+"  "+nearest)
        if nearest=="painter" and dorm.relay.active_at(5):pointer.text+="   ◆"

func tick(dt):
    if queued and not game.panel.visible and game.active:
        var request=queued
        queued=""
        if request=="online":
            var pane=popup("online")
            label(pane,tr2("馆内是单人空间。离开联机房间，独自参观？","The gallery is private. Leave multiplayer for a solo visit?"))
            button(pane,tr2("单人参观","Visit solo"),lobby)
            button(pane,tr2("取消","Cancel"),close)
        else:enter(request=="restore")
    var free=not state and not game.panel.visible and not game.lookout.showing and not game.atelier.showing and not game.hide_hud and not game.world.closeup
    menu.visible=free and (room!=null or (choice>=0 and game.npc_director.opened==""))
    menu.get_node("Floorplan").visible=room!=null
    if room:
        menu.get_node("Floorplan").text="M · "+(tr2("导览","Guide") if dorm.current>=0 else tr2("长廊图","Map"))
    toggle.visible=choice>=0
    if choice>=0:toggle.text="X · "+(tr2("恢复光影","Restore") if game.world.starry else tr2("星月夜","Starry Night"))
    if not room:return false
    if not game.active:return true
    progress+=dt
    if progress>4.:
        progress=0.
        game.save()
    if veil.visible:
        veil.modulate.a=maxf(0.,veil.modulate.a-dt*2.75)
        if veil.modulate.a<=0.:veil.hide()
    if hold>0:
        hold-=dt
        if hold<=0:toast.hide()
    if state=="play" and fx>=0.:
        elapsed+=dt
        fx=6. if game.j.quiet else elapsed
        for m in room.mats.values():m.set_shader_parameter("pulse",fx)
        room.animate94(fx,game.j.quiet)
        # The lighting sequence can end at any speed. The words stay put.
        if game.j.quiet or elapsed>=6.:
            fx=-1.
            update_glow()
    view(minf(.12,dt))
    return true

func label(parent,t,size=17):
    var n=Label.new()
    n.text=t
    n.add_theme_font_size_override("font_size",size)
    n.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
    n.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
    n.size_flags_horizontal=Control.SIZE_EXPAND_FILL
    parent.add_child(n)
    return n

func button(parent,t,fn,w=110):
    var n=Button.new()
    n.text=t
    game.hud.style(n,10,"193552f2","ffe4ae")
    if state in ["talk","play"]:n.add_theme_font_size_override("font_size",18 if game.climate.p.large else 16)
    n.custom_minimum_size=Vector2(w,42)
    n.pressed.connect(fn)
    n.size_flags_horizontal=Control.SIZE_EXPAND_FILL
    parent.add_child(n)
    return n

func close():
    state=""
    art=null
    image=null
    pinch.clear()
    panel.hide()
    panel.release_focus()
    for c in panel.get_children():
        panel.remove_child(c)
        c.queue_free()
    game.keys.clear()
    game.moving=false
    orbit.clear()
    if room:orbit.pad.visible=DisplayServer.is_touchscreen_available()

func popup(name94,width=690,height=228,bottom=false):
    close()
    state=name94
    pointer.hide()
    menu.hide()
    if room:orbit.pad.hide()
    var col=VBoxContainer.new()
    col.add_theme_constant_override("separation",10)
    panel.add_child(col)
    panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_BOTTOM if bottom else Control.PRESET_CENTER)
    panel.offset_left=-width*.5
    panel.offset_right=width*.5
    panel.offset_top=-height-25 if bottom else -height*.5
    panel.offset_bottom=-25 if bottom else height*.5
    panel.show()
    return col

func activate():
    if state or not room or not game.active:return
    if dorm.current>=0:
        dorm.inspect()
        return
    match nearest:
        "exit":leave()
        "back":
            pos=Vector2(0,-2.44)
            align(PI)
        "painter":talk()
        "album":album(0)
        _:
            for item in room.works:
                if item.row.id==nearest:study(item)

func album(page):
    var pane=popup("book",820,512)
    label(pane,tr2("画框之外  ·  展册","Beyond the Frame  ·  Visitor guide"),23)
    var count=6
    for i in range(page*count,mini(page*count+count,18)):
        var row=catalog[i]
        var caption=tr2(row.zh+"    "+row.author,row.en+"    "+row.artist)
        label(pane,row.id+"     "+caption+"     "+row.year,18)
        label(pane,tr2(row.hint,row.hintEn),15)
    var controls=HBoxContainer.new()
    pane.add_child(controls)
    button(controls,"‹",(album.bind((page+2)%3)))
    button(controls,"%s / 3    ·    "%(page+1)+tr2("合上","Close"),close,204)
    button(controls,"›",album.bind((page+1)%3))

func floorplan():
    if not room:return
    if dorm.current>=0:
        dorm.explain()
        return
    var pane=popup("map",878,416)
    label(pane,tr2("画框之外  ·  长廊图","Beyond the Frame  ·  Floor plan"),25)
    var bar=Control.new()
    bar.custom_minimum_size=Vector2(772,96)
    pane.add_child(bar)
    bar.draw.connect(func():
        bar.draw_rect(Rect2(8,24,754,44),Color("344664"))
        for row in catalog:
            var x=8.+754.*row.s/84.
            bar.draw_rect(Rect2(x-6,21 if row.side=="L" else 64,12,7),Color("ffcb77"))
        bar.draw_rect(Rect2(377,21,48,49),Color("8f4247"))
        bar.draw_circle(Vector2(8.-754.*pos.y/84.,46+4.*pos.x),10.,Color("73e6d0")))
    label(pane,tr2(("北门出口" if dorm.fronts.has(game.s.last) else "西门出口")+"   ─   目光   ─   风和水   ─   红窗   ─   黄昏   ─   静场   ─   终厅",("North exit" if dorm.fronts.has(game.s.last) else "West exit")+"   ·   Gaze   ·   Wind & water   ·   Red window   ·   Dusk   ·   Pause   ·   Hall"),17)
    label(pane,tr2("你在 %.1f 米处。拖动画面或用方向键转身，靠近并面向展品。","You are %.1f m inside. Drag or use ← → to face a work up close.")%(-pos.y))
    if choice>=0:
        label(pane,stamp+"     "+game.local(Painter.ANSWERS[choice]))
    else:
        label(pane,tr2("终厅右侧有位画家。靠近他，按 "+game.climate.p.bind+" 交谈。","Meet the painter on the right in the final hall. Press "+game.climate.p.bind+" nearby."))
    var controls=HBoxContainer.new()
    pane.add_child(controls)
    button(controls,tr2("继续参观","Continue"),close)
    dorm.relay.map_link(controls)
    button(controls,tr2("进入原宿舍","Original residence"),leave.bind(true,true))
    button(controls,tr2("回到校园","Back to campus"),leave)

func study(item):
    if not item.full:
        item.full=room.texture94(item.row.file)
        if item.full:item.canvas.albedo_texture=item.full
    if not item.full:
        tell(tr2("画作未载入，请重试。","Unable to load the work. Try again."))
        return
    var pane=popup("art",1080,708)
    art=item
    var row=item.row
    var title=tr2(row.zh+"   ·   "+row.author,row.en+"   ·   "+row.artist)
    label(pane,row.id+"     "+title+"     "+row.year,21)
    var clip=Control.new()
    clip.custom_minimum_size=Vector2(800,475)
    clip.clip_contents=true
    clip.size_flags_vertical=Control.SIZE_EXPAND_FILL
    clip.gui_input.connect(drag)
    clip.resized.connect(layout_art)
    pane.add_child(clip)
    image=TextureRect.new()
    image.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
    image.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
    image.mouse_filter=Control.MOUSE_FILTER_IGNORE
    image.texture=item.full
    clip.add_child(image)
    label(pane,tr2(row.hint,row.hintEn),17)
    label(pane,row.museum+("   ·   "+tr2("放大展示","Enlarged display") if row.id=="END" else ""),14)
    var controls=HBoxContainer.new()
    pane.add_child(controls)
    button(controls,"−",zoom.bind(.8))
    button(controls,"+",zoom.bind(1.25))
    button(controls,tr2("复位","Reset"),zoom.bind(0.))
    if row.id=="END" and pos.distance_to(PAINTER_POS)<=PAINTER_REACH:
        button(controls,tr2("和画家说话","Talk to the painter"),talk)
    button(controls,tr2("关闭   Esc","Close   Esc"),close)
    zoom(0.)
    if row.id not in seen:
        seen.append(row.id)
        game.save()

func layout_art():
    if not image:return
    var size=image.get_parent().size
    image.size=size*lens
    var lim=(image.size-size)*.5
    pan=pan.clamp(-lim,lim)
    image.position=pan-lim

func zoom(f):
    lens=clampf(lens*f,1.,6.)
    if lens==1.:pan=Vector2.ZERO
    layout_art()

func drag(e):
    if e is InputEventMouseButton and e.pressed:
        if e.button_index==MOUSE_BUTTON_WHEEL_UP:zoom(1.15)
        if e.button_index==MOUSE_BUTTON_WHEEL_DOWN:zoom(.87)
    elif e is InputEventScreenTouch:
        if e.pressed:pinch[e.index]=e.position
        else:pinch.erase(e.index)
    elif e is InputEventScreenDrag:
        if pinch.size()==2 and pinch.has(e.index):
            var other=pinch.keys()[0] if pinch.keys()[1]==e.index else pinch.keys()[1]
            var old=pinch[other].distance_to(pinch[e.index])
            if old>4:zoom(pinch[other].distance_to(e.position)/old)
        else:pan+=e.relative
        pinch[e.index]=e.position
    elif e is InputEventMouseMotion and e.button_mask & MOUSE_BUTTON_MASK_LEFT:
        pan+=e.relative
    layout_art()

func conversation():
    return Painter.FIRST if choice<0 else Painter.RETURNING

func speech_panel(mode,total,height):
    var pane=popup(mode,856,height,true)
    toast.hide()
    veil.hide()
    var heading=label(pane,tr2("守夜的画家","The Night Painter")+"      %d / %d"%[page_index+1,total],21)
    heading.add_theme_color_override("font_color",Color("f3cb84"))
    return pane

func speech(pane,words):
    var line=label(pane,game.local(words),22 if game.climate.p.large else 19)
    line.add_theme_constant_override("line_spacing",5)
    line.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
    line.custom_minimum_size.y=92
    line.size_flags_vertical=Control.SIZE_EXPAND_FILL

func talk(index=0):
    if not room or dorm.current>=0 or pos.distance_to(PAINTER_POS)>PAINTER_REACH:return
    nearest="painter"
    var pages=conversation()
    var question=pages.size()-1
    page_index=clampi(index,0,question)
    var pane=speech_panel("talk",pages.size(),398 if page_index==question else (358 if page_index==0 else 262))
    speech(pane,pages[page_index])
    if choice>=0 and page_index==0:
        label(pane,tr2("上回你说   「","Your first answer   “")+game.local(Painter.ANSWERS[choice])+tr2("」","”"),17)
    if page_index==0:dorm.relay.invite(pane,5)
    if page_index==question:
        for i in 3:button(pane,str(i+1)+"     "+game.local(Painter.ANSWERS[i]),answer.bind(i))
    var row=HBoxContainer.new()
    pane.add_child(row)
    if page_index>0:button(row,tr2("←  上一页","←  Back"),talk.bind(page_index-1))
    if page_index<question:
        button(row,tr2("继续  ·  空格","Next  ·  Space"),talk.bind(page_index+1))
        if page_index+1<question:button(row,tr2("跳到问题","Go to question"),talk.bind(question))
    button(row,tr2("暂别  ·  Esc","Leave  ·  Esc"),close)

func answer(id):
    if state!="talk" or nearest!="painter" or not room or id not in [0,1,2]:return
    if page_index!=conversation().size()-1 or pos.distance_to(PAINTER_POS)>PAINTER_REACH:return
    first=choice<0
    if first:
        choice=id
        stamp=Time.get_date_string_from_system()
    game.world.gallery_unlocked=true
    game.world.set_starry(true)
    game.sky_failed=not game.world.starry
    answer_index=id
    # Commit before any animation or UI transition. Later answers replay
    # the chosen route without replacing the dated first keepsake.
    saved_choice=game.save()
    room.show_card(id)
    elapsed=0.
    fx=0. if game.world.starry else -1.
    for m in room.mats.values():m.set_shader_parameter("route",float(id))
    respond(0)

func respond(index):
    if answer_index<0 or not room:return
    var pages=Painter.REPLY[answer_index]
    page_index=clampi(index,0,pages.size()-1)
    var pane=speech_panel("play",pages.size(),292 if saved_choice else 350)
    speech(pane,pages[page_index])
    var status=tr2("星月夜已解锁","Starry Night unlocked") if first else tr2("星月夜","Starry Night")
    if game.sky_failed:
        status+="   ·   "+tr2("光影载入失败，按 X 重试","Lighting failed. Press X to retry")
    else:
        status+="   ·   "+(tr2("已开启，按 X 恢复原光影","On · X to restore") if game.world.starry else tr2("原光影，按 X 再开启","Off · X to enable"))
    label(pane,status,17).add_theme_color_override("font_color",Color("ffdb92"))
    if not saved_choice:
        button(pane,tr2("存档写入失败，仅本次有效  ·  重试保存","Save failed. This session only  ·  Retry saving"),retry_save)
    var row=HBoxContainer.new()
    pane.add_child(row)
    if page_index>0:button(row,tr2("←  上一页","←  Back"),respond.bind(page_index-1))
    if page_index<pages.size()-1:
        button(row,tr2("继续  ·  空格","Next  ·  Space"),respond.bind(page_index+1))
    else:
        button(row,tr2("回到校园","Back to campus"),leave)
    button(row,tr2("结束交谈  ·  Esc","Finish  ·  Esc"),finish)

func retry_save():
    if state!="play":return
    saved_choice=game.save()
    respond(page_index)

func finish():
    if state!="play":return
    fx=-1.
    close()
    update_glow()
    tell(game.starry_status() if saved_choice else tr2("存档写入失败，请在退出前重试保存。","Save failed. Retry before leaving."))

func conversation_key(k):
    if k==KEY_ESCAPE:
        if state=="play":finish()
        else:close()
    elif state=="talk" and k>=KEY_1 and k<=KEY_3:answer(k-KEY_1)
    elif k==KEY_END and state=="talk":talk(conversation().size()-1)
    elif k in [KEY_X,KEY_N] and state=="play":
        fx=-1.
        if k==KEY_X:saved_choice=game.toggle_starry()
        else:
            game.action("sky")
            saved_choice=game.save()
        update_glow()
        respond(page_index)
    elif k in [KEY_LEFT,KEY_BACKSPACE,KEY_PAGEUP] and page_index>0:
        if state=="talk":talk(page_index-1)
        else:respond(page_index-1)
    elif k in [KEY_SPACE,KEY_ENTER,KEY_KP_ENTER,KEY_RIGHT,KEY_PAGEDOWN,OS.find_keycode_from_string(game.climate.p.bind)]:
        if state=="talk":
            if page_index+1<conversation().size():talk(page_index+1)
        elif page_index+1<Painter.REPLY[answer_index].size():respond(page_index+1)
        else:finish()

func update_glow():
    if room and dorm.current<0:
        room.animate94(6.,true)
        for m in room.mats.values():m.set_shader_parameter("pulse",6. if game.world.starry else -1.)

func tell(t):
    toast.text=t
    toast.show()
    hold=9.

func toggle_sky():
    if choice<0 or state or not game.active or game.panel.visible:return
    toggle.release_focus()
    saved_choice=game.toggle_starry()
    update_glow()
    if room:tell(game.starry_status())

func capture(e):
    if e is InputEventKey and not e.pressed:game.keys.erase(e.keycode)
    if not state and room:
        orbit.capture(e,get_viewport().get_visible_rect().size,game.world,game.j)

func input(e):
    if not game.active:return
    if not e is InputEventKey:
        if room and not state:orbit.press(e,game.world,game.j)
        return
    if not e.pressed or e.echo or e.ctrl_pressed or e.alt_pressed or e.meta_pressed:return
    var k=e.keycode
    if state:
        if state=="relay":dorm.relay.key(k)
        elif k==KEY_R and game.climate.p.bind!="R" and state in ["host","talk"] and (state=="host" or page_index==0):
            dorm.relay.open_story(dorm.current if state=="host" else 5)
        elif state in ["talk","play"]:conversation_key(k)
        elif k==KEY_ESCAPE or (state=="map" and k==KEY_M):close()
        elif state=="host" and k in [KEY_1,KEY_2]:dorm.pick(k-KEY_1)
        elif state=="art":
            if k in [KEY_PLUS,KEY_EQUAL,KEY_KP_ADD]:zoom(1.25)
            if k in [KEY_MINUS,KEY_KP_SUBTRACT]:zoom(.8)
            if k in [KEY_HOME,KEY_0]:zoom(0.)
            if e.is_action("ui_left"):pan.x+=68
            if e.is_action("ui_right"):pan.x-=68
            if e.is_action("ui_up"):pan.y+=68
            if e.is_action("ui_down"):pan.y-=68
            layout_art()
    elif k==OS.find_keycode_from_string(game.climate.p.bind):activate()
    elif k==KEY_M or k==KEY_ESCAPE:floorplan()
    elif k==KEY_X:
        if choice<0:tell(tr2("去终厅右侧，和画家聊聊。","Find the painter on the right in the final hall.") if dorm.current<0 else tr2("去 F 栋终厅找画家。","Find the painter in F’s final hall."))
        else:toggle_sky()
    elif k==KEY_N:
        game.action("sky")
        update_glow()
        if choice>=0:tell(game.starry_status())
    elif k==KEY_HOME:align(0)
    else:game.keys[k]=true
    get_viewport().set_input_as_handled()


func keepsake():
    if choice<0:return
    game.line(tr2("画框之外","Beyond the Frame")+"    ·    "+stamp,22)
    var im=Image.new()
    var path=Room.ROOT+"card"+str(choice)+".png.bytes"
    if FileAccess.file_exists(path) and im.load_png_from_buffer(FileAccess.get_file_as_bytes(path))==OK:
        var picture=TextureRect.new()
        picture.texture=ImageTexture.create_from_image(im)
        picture.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
        picture.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
        picture.custom_minimum_size.y=244
        game.list.add_child(picture)
    game.line(game.local(Painter.ANSWERS[choice]),18)
    game.line(game.local(Painter.REPLY[choice][-1]))
    var place=["place:water-pavilion","place:academic-building",DOOR][choice]
    game.button(tr2("故地重游","Revisit")+"    ·    "+game.title(place),game.mark.bind(place))
    if not catalog:catalog=JSON.parse_string(FileAccess.get_file_as_string(Room.ROOT+"catalog.json"))
    if not catalog:return
    var read=0
    for row in catalog:
        if row.id!="END" and row.id in seen:read+=1
    if read==18:game.line(tr2("画廊纪念章   ·   十八幅画","Gallery seal   ·   Eighteen works"),18)
