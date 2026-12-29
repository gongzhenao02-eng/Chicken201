extends CanvasLayer
## Preserve journal action IDs and focus order; visual placement is independent.
const Journal = preload("res://journal_data.gd")
const INKS = ["ffbc65","5de2b7","80c9ff","52e1dd","ffa3ba","dce9ff"]
const GLASS = "102b42d6"
const RIM = "caeaff65"
const RAIL = Vector2(86,390)
# Each path uses the same 24-unit grid. The second stroke is a small highlight.
const ICONS = {
    "today":["M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.45 1.45m11.1 11.1L19 19M5 19l1.45-1.45m11.1-11.1L19 5M17.35 12a5.35 5.35 0 1 1-10.7 0 5.35 5.35 0 1 1 10.7 0","M9.2 11.5Q9.6 9.6 12 9"],
    "map":["M2.5 5l6-2.5 7 2.5 6-2.5V19l-6 2.5-7-2.5-6 2.5ZM8.5 3v6m7 6v6","M5 15q4-6 7-3t6-3"],
    "journal":["M12 6Q8 3 2 4.7v14Q8 17 12 20q4-3 10-1.3v-14Q16 3 12 6Zm0 0v14","M5 8l4 .6m-4 3.3 4 .6m6-3.9 4-.6"],
    "resources":["M3 9V6q0-2 2-2h5l2 2h7q2 0 2 2v1M2 10h20l-1.5 8q-.25 2-2 2h-13q-1.75 0-2-2Z","M10 14h4m-2-2v4"],
    "community":["M12 8a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 1 1 7.5 0M2 20q0-6 6.25-6T14.5 20","M15 5a3.4 3.4 0 0 1 0 6.8m2 2.7q5 .3 5 5.5"],
    "more":["M5 12h.1m6.85 0h.1m6.85 0h.1",""],
    "news":["M5 11a7 7 0 0 1 14 0v3l2 3H3l2-3zM10 20q2 2 4 0","M9 8l2-1"],
    "events":["M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4","m9 15 2 2 4-4"],
    "task":["M9 6h12M9 12h12M9 18h12","M2 6l1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2"],
    "board":["M2 10q2 3 5 3h10q3 0 5-3M9 17a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M18 17a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0","M6 6h5m-2 3h8"],
    "lens":["M2 12Q12-3 22 12Q12 27 2 12Z","M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"],
    "jump":["M4 12l8-8 8 8M6 16l6-6 6 6","M4 19q8 3 16 0"],
    "dash":["M12 4l9 8-9 8 3-8z","M4 8h5m-7 4h8m-6 4h5"],
    "interact":["M3 5h18v13H11l-5 4v-4H3Z","M8 11h.1m4 0h.1m4 0h.1"]
}
var buttons: Array[Button] = []
var dock := VBoxContainer.new()
var pace := Button.new()
var cover: PanelContainer
var board: Panel
var more: Button
var toggle: Button
var events: Button
var task: Button
var portrait: Texture2D
var previous := -1
var folded := false
var event_title := ""
var progress_count := -1
var reward_count := -1
var board_lang := ""
var game
signal selected(id: int)

func surface(fill: Color, radius: int, edge: Color) -> StyleBoxFlat:
    var box := StyleBoxFlat.new()
    box.bg_color = fill
    box.set_corner_radius_all(radius)
    box.set_border_width_all(1)
    box.border_color = edge
    return box

func plate(radius: int,fill=GLASS):
    var rim=surface(Color(fill),radius,Color(RIM))
    rim.set_content_margin_all(0)
    rim.shadow_size=6
    rim.shadow_offset=Vector2(0,3)
    rim.shadow_color=Color("061a3236")
    return rim

func icon(key,ink,width=26):
    var image=Image.new()
    var markup='<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="%s" stroke="#%s" stroke-width="%s"/><path d="%s" stroke="#f4fcff" stroke-width="1.65"/></svg>' % [width,width,ICONS[key][0],ink,"4" if key=="more" else "1.85",ICONS[key][1]]
    image.load_svg_from_string(markup)
    return ImageTexture.create_from_image(image)

func style(b:Button,radius=16,fill="",ink="f5fcff"):
    b.theme=preload("res://journal.tres")
    b.auto_translate_mode=Node.AUTO_TRANSLATE_MODE_DISABLED
    b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
    b.add_theme_font_size_override("font_size",14)
    for state in ["normal","hover","pressed","hover_pressed","focus"]:
        var box=surface(Color("00000000"),radius,Color("00000000"))
        if state=="focus":
            box.border_color=Color("9ae7ff")
            box.set_border_width_all(2)
            box.draw_center=false
        elif fill!="":
            box=plate(radius,fill)
            if state!="normal":box.bg_color=box.bg_color.lightened(.14)
        elif state!="normal":box.bg_color=Color("b0ecff2a" if state=="hover" else "61baff4c")
        box.set_content_margin_all(0)
        b.add_theme_stylebox_override(state,box)
        b.add_theme_color_override("font_color" if state=="normal" else "font_"+state+"_color",Color(ink))

func row(parent,name_key,at,extent,ink):
    var b=Button.new()
    b.name=name_key
    style(b,10,"",ink)
    b.icon=icon(name_key,ink,19)
    b.add_theme_constant_override("h_separation",8)
    b.alignment=HORIZONTAL_ALIGNMENT_LEFT
    b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
    b.position=at
    b.size=extent
    parent.add_child(b)
    return b

func _ready():
    visible=false
    layer=3
    cover=PanelContainer.new()
    cover.name="NavigationRail"
    add_child(cover)
    var rim=plate(28)
    rim.set_content_margin_all(5)
    cover.add_theme_stylebox_override("panel",rim)
    cover.add_child(dock)
    dock.add_theme_constant_override("separation",1)
    board=Panel.new()
    board.name="CampusUpdates"
    board.position=Vector2(24,92)
    board.size=Vector2(288,145)
    board.add_theme_stylebox_override("panel",plate(20,"102b42bc"))
    add_child(board)
    for i in 8:
        var key=Journal.ACTIONS[i].key
        var b=Button.new() if i!=6 else row(board,"news",Vector2(15,7),Vector2(221,36),INKS[0])
        if i<5:
            dock.add_child(b)
            style(b)
            b.size_flags_vertical=Control.SIZE_EXPAND_FILL
            b.icon_alignment=HORIZONTAL_ALIGNMENT_CENTER
            b.vertical_icon_alignment=VERTICAL_ALIGNMENT_TOP
            b.add_theme_constant_override("v_separation",1)
            b.add_theme_font_size_override("font_size",13)
            b.icon=icon(key,INKS[i])
        elif i==5:
            add_child(b)
            style(b,28,GLASS)
            b.position=Vector2(24,22)
            b.size=Vector2(174,56)
            b.icon_alignment=HORIZONTAL_ALIGNMENT_RIGHT
            b.add_theme_constant_override("h_separation",12)
            b.add_theme_font_size_override("font_size",17)
            for state in ["normal","hover","pressed","hover_pressed"]:
                b.get_theme_stylebox(state).content_margin_right=6
                b.get_theme_stylebox(state).content_margin_left=10
        elif i==6:
            b.add_theme_font_size_override("font_size",16)
        else:
            add_child(b)
            style(b,22,GLASS)
            b.icon=icon("interact",INKS[1],21)
            b.size=Vector2(114,45)
        b.name=key
        b.pressed.connect(activate.bind(i+1))
        buttons.append(b)
    more=Button.new()
    dock.add_child(more)
    style(more)
    more.name="More"
    more.icon=icon("more",INKS[5])
    more.icon_alignment=HORIZONTAL_ALIGNMENT_CENTER
    more.vertical_icon_alignment=VERTICAL_ALIGNMENT_TOP
    more.size_flags_vertical=Control.SIZE_EXPAND_FILL
    more.add_theme_font_size_override("font_size",13)
    more.add_theme_constant_override("v_separation",1)
    more.pressed.connect(open.bind("more"))
    toggle=Button.new()
    style(toggle)
    board.add_child(toggle)
    toggle.position=Vector2(242,7)
    toggle.size=Vector2(36,36)
    toggle.pressed.connect(fold)
    events=row(board,"events",Vector2(15,49),Vector2(258,40),INKS[1])
    events.pressed.connect(open.bind("events"))
    task=row(board,"task",Vector2(15,92),Vector2(258,40),INKS[2])
    task.pressed.connect(open.bind("tasks"))
    add_child(pace)
    pace.name="Pace"
    style(pace,18,GLASS)
    pace.icon=icon("board",INKS[3],25)
    pace.size=Vector2(105,48)
    cover.size=RAIL
    cover.resized.connect(layout)
    get_viewport().size_changed.connect(layout)
    layout()
    fold(false)

func layout():
    var size=get_viewport().get_visible_rect().size
    cover.position=Vector2(size.x-20-cover.size.x,round((size.y-cover.size.y)*.5))
    buttons[7].position=Vector2(size.x-169,size.y-155)

func open(key):
    if game:game.action("community" if key=="events" and game.feed.is_empty() else key)

func fold(state=null):
    folded=not folded if state==null else state
    board.size.y=50 if folded else 145
    toggle.text="+" if folded else "−"
    events.visible=not folded
    task.visible=not folded

func update_board(en):
    if not game or not visible or folded:return
    var first=game.feed.events[0].get("title","") if game.feed and not game.feed.events.is_empty() else ""
    if board_lang==game.j.lang and first==event_title and progress_count==game.j.progress.size() and reward_count==game.j.stamps.size():return
    event_title=first
    board_lang=game.j.lang
    progress_count=game.j.progress.size()
    reward_count=game.j.stamps.size()
    events.text=first if first else ("Explore clubs and events" if en else "探索社团与校园活动")
    events.tooltip_text=events.text
    task.text="Campus missions" if en else "校园任务"
    for q in game.data.tasks:
        if q.reward not in game.j.stamps:
            task.text=q[game.j.lang]+"   "+str(game.task_done(q))+" / "+str(q.steps.size())
            break
    task.tooltip_text=task.text

func badge(picture,walking,lang):
    if picture and portrait!=picture:
        portrait=picture
        var img=picture.get_image()
        if img==null or img.is_empty():return
        img.convert(Image.FORMAT_RGBA8)
        img.resize(46,46,Image.INTERPOLATE_LANCZOS)
        for x in 46:
            for y in 46:
                var point=Vector2(x,y)
                var dist=point.distance_to(Vector2(22.5,22.5))
                var c=img.get_pixel(x,y)
                c=c.lerp(Color.WHITE,clampf(dist-20.5,0,1))
                c.a*=clampf(23.-dist,0,1)
                var dot=point.distance_to(Vector2(38,38))
                c=c.lerp(Color("10324b"),clampf(6.2-dot,0,1))
                c=c.lerp(Color("5de2b7"),clampf(4.65-dot,0,1))
                img.set_pixel(x,y,c)
        buttons[5].icon=ImageTexture.create_from_image(img)
    var mode=("滑板" if walking else "步行") if lang=="zh" else ("Board" if walking else "Walk")
    if pace.text!=mode:
        pace.text=mode
        pace.tooltip_text=mode+" · F"

func activate(id:int):
    buttons[id-1].release_focus()
    selected.emit(id)

func focus_controls():
    if visible:buttons[0].grab_focus()

func sync(flags:int):
    var en=bool(flags&8)
    var next=flags&13
    if previous!=next or visible!=bool(flags&1):
        previous=next
        visible=bool(flags&1)
        buttons[7].visible=bool(flags&4)
        for i in buttons.size():
            var b=buttons[i]
            var title=Journal.ACTIONS[i].en if en else Journal.ACTIONS[i].zh
            b.tooltip_text=title
            b.text=("Campus notices" if en else "校园公告") if i==6 else title
        more.text="More" if en else "更多"
        toggle.tooltip_text="Toggle updates" if en else "收起或展开动态"
    update_board(en)
