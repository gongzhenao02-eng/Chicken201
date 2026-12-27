extends Node

const BASE = "user://arcade/"
const DARK = Color("163b36")
const PALE = Color("f7f6ed")
const LIME = Color("d2f35d")
const Stage = preload("res://stage.gd")
var stage = Stage.new()
var url = "http://127.0.0.1:8127"
var cookie = ""
var csrf = ""
var account = {}
var catalog = {}
var pack = {}
var state = {}
var socket
var room_code = ""
var current_game
var generation = 0
var request_node
var reconnect_at = 0
var last_data = 0
var session_check = 0
var next_attempt = 0
var elapsed = 0.0
var canvas = CanvasLayer.new()
var page = Control.new()
var panel
var hint
var overlay
var score
var race_clock
var chat
var meter
var aim_center
var aim_range
var aim_pin
var charge_label
var view_button
var move_yaw = 0.0
var deck
var console_pad
var console_fill
var meeting_status
var hop_input = ""
var toast
var toast_until = 0
var panel_key = ""
var direction = Vector2.ZERO
var busy = false
var server_field
var username
var password
var settings
var cards = {}
var code_input
var layout
var automation = null
var audio = preload("res://feedback.gd").new()
var stats = ConfigFile.new()
var last_fx = ""

func _ready():
    add_child(audio)
    if FileAccess.file_exists("user://arcade-records.cfg"):
        stats.load("user://arcade-records.cfg")
    DirAccess.make_dir_recursive_absolute(BASE)
    add_child(stage)
    add_child(canvas)
    canvas.add_child(page)
    page.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    toast = label(canvas,"",20,LIME)
    toast.position = Vector2(40,835)
    toast.add_theme_color_override("font_outline_color",DARK)
    toast.add_theme_constant_override("outline_size",8)
    if OS.get_environment("DKU_ARCADE_URL"):
        url = OS.get_environment("DKU_ARCADE_URL")
    home()
    if "--arcade-test" in OS.get_cmdline_user_args():
        var script = load("res://smoke.gd")
        automation = script.new()
        add_child(automation)
        automation.call_deferred("run",self)

func note(msg):
    toast.text = msg
    toast_until = Time.get_ticks_msec()+4200

func label(parent,value,size=18,tint=DARK):
    var node = Label.new()
    node.text = str(value)
    node.add_theme_font_size_override("font_size",size)
    node.add_theme_color_override("font_color",tint)
    parent.add_child(node)
    return node

func button(parent,title,fn,alt=false):
    var btn = Button.new()
    btn.text = title
    btn.focus_mode = Control.FOCUS_NONE
    btn.custom_minimum_size = Vector2(104,44)
    btn.add_theme_font_size_override("font_size",17)
    btn.add_theme_color_override("font_color",DARK if alt else PALE)
    btn.add_theme_color_override("font_hover_color",DARK)
    for key in ["normal","hover","pressed"]:
        var style = StyleBoxFlat.new()
        style.bg_color = (LIME if alt else DARK) if key=="normal" else Color("a5dfcb")
        style.set_corner_radius_all(11)
        style.content_margin_left = 16
        style.content_margin_right = 16
        btn.add_theme_stylebox_override(key,style)
    btn.pressed.connect(audio.cue.bind("tap"))
    btn.pressed.connect(fn)
    parent.add_child(btn)
    return btn

func field(parent,placeholder,secret=false):
    var t = LineEdit.new()
    parent.add_child(t)
    t.placeholder_text = placeholder
    t.custom_minimum_size = Vector2(208,44)
    t.secret = secret
    return t

func stack(parent,vertical=true):
    var box = VBoxContainer.new() if vertical else HBoxContainer.new()
    parent.add_child(box)
    box.add_theme_constant_override("separation",14)
    return box

func panel_at(parent,pos,minimum,color):
    var pane = PanelContainer.new()
    parent.add_child(pane)
    pane.position = pos
    pane.custom_minimum_size = minimum
    var style = StyleBoxFlat.new()
    style.bg_color = color
    style.set_corner_radius_all(18)
    style.set_content_margin_all(20)
    pane.add_theme_stylebox_override("panel",style)
    return pane

func clear(parent):
    for n in parent.get_children():
        parent.remove_child(n)
        n.queue_free()

func rush_image(parent,key,width,height):
    var preview = TextureRect.new()
    preview.custom_minimum_size = Vector2(width,height)
    preview.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
    preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
    parent.add_child(preview)
    show_rush_art(preview,key)
    return preview

func show_rush_art(preview,key):
    var image = Image.new()
    var file = "res://previews/rush-"+str(key)+".webp"
    if FileAccess.file_exists(file) and image.load_webp_from_buffer(FileAccess.get_file_as_bytes(file))==OK:
        preview.texture = ImageTexture.create_from_image(image)

func home():
    clear(page)
    stage.clear()
    stage.sky.environment.background_color = PALE
    panel_key = ""
    cards.clear()
    layout = stack(page)
    layout.position = Vector2(72,47)
    layout.custom_minimum_size.x = 1290
    var title = stack(layout,false)
    label(title,"✳  DKU Arcade    /    校园游乐场",34)
    if account.get("id",0)>0:
        label(title,"   "+account.profile.nickname,20)
        button(title,"退出账号",logout)
    else:
        label(layout,"连接 DKU Online · 使用已注册的校园账号",19)
        var line = stack(layout,false)
        server_field = field(line,"服务地址")
        server_field.custom_minimum_size.x = 350
        server_field.text = url
        username = field(line,"用户名")
        password = field(line,"密码",true)
        password.text_submitted.connect(func(_t):login())
        button(line,"登录",login,true)
        return
    if catalog.is_empty():
        return
    var row = stack(layout,false)
    var colors = ["93dbea","fcd77a","a6dbb9","b6bcea"]
    for i in catalog.games.size():
        var g = catalog.games[i]
        var card = stack(panel_at(row,Vector2.ZERO,Vector2(307,250),Color(colors[i])))
        if g.id=="rush":
            rush_image(card,"cover",216,126)
        else:
            label(card,"0"+str(i+1)+"   /   "+g.id.to_upper(),15)
        label(card,g.title,29)
        label(card,"%d–16 人   ·   %d 人在线"%[g.min,g.online])
        var rec = FileAccess.file_exists(filename(g))
        button(card,"开始游戏" if rec else "下载并玩  %.1f KiB"%(g.bytes/1024.0),choose.bind(g))
        if rec:
            var bytes = FileAccess.get_file_as_bytes(filename(g)).size()
            button(card,"移除 %.1f KiB"%(bytes/1024.0),erase.bind(g),true)
        var key = url.sha256_text()+str(int(account.id))+g.id
        if stats.has_section(key):
            label(card,"%s · 最佳 %d 分"%[stats.get_value(key,"badge"),stats.get_value(key,"best")],15)
    settings = stack(layout,false)
    code_input = field(settings,"邀请房间码")
    button(settings,"加入房间",func():join_code(code_input.text.strip_edges().to_lower()))
    button(settings,"刷新",refresh)
    label(layout,"正在组局",25)
    var scroll = ScrollContainer.new()
    scroll.custom_minimum_size = Vector2(1250,173)
    layout.add_child(scroll)
    var list = stack(scroll)
    if catalog.rooms.is_empty():
        label(list,"暂时没有公开房间，选一款游戏来开第一局吧。")
    for r in catalog.rooms:
        var g = game(r.game)
        var line = stack(list,false)
        label(line,"%s    /    %s    %d / %d 人"%[g.title,g.modes[int(r.mode)],r.count,r.max])
        button(line,"加入",join_code.bind(r.code))

func filename(g):
    return BASE+g.id+".gz"

func erase(g):
    if DirAccess.remove_absolute(filename(g)) == OK:
        note("已移除 "+g.title)
    home()

func game(id):
    for g in catalog.games:
        if g.id == id:
            return g

func choose(g):
    clear(settings)
    var options = []
    var access = ["公开房间","私人房间"]
    if account.role == "DEVELOPER":
        access.append("官方活动")
    label(settings,g.title,21)
    for items in [g.modes,g.levels,access]:
        var box = OptionButton.new()
        for s in items:
            box.add_item(s)
        settings.add_child(box)
        options.append(box)
    if g.id=="rush":
        var preview = rush_image(settings,"0",155,83)
        options[1].item_selected.connect(func(index):show_rush_art(preview,index))
    button(settings,"创建房间",func():
        var visibility = ["public","private","event"][options[2].selected]
        enter(g,{"game":g.id,"mode":options[0].selected,"level":options[1].selected,"access":visibility}))
    button(settings,"返回",home,true)

func request(path,body=null,binary=false):
    var req = HTTPRequest.new()
    add_child(req)
    req.max_redirects = 0
    req.timeout = 8
    req.body_size_limit = 5*1024*1024
    var headers = PackedStringArray(["X-Campus-Client: Godot","Cache-Control: no-store"])
    if cookie:
        headers.append("Cookie: "+cookie)
    var method = HTTPClient.METHOD_GET
    var payload = ""
    if body != null:
        method = HTTPClient.METHOD_POST
        headers.append("X-CSRF-TOKEN: "+csrf)
        if body is String:
            headers.append("Content-Type: application/x-www-form-urlencoded")
            payload = body
        else:
            headers.append("Content-Type: application/json")
            payload = JSON.stringify(body)
    if binary:
        request_node = req
    if req.request(url+path,headers,method,payload)!=OK:
        req.queue_free()
        return null
    var r = await req.request_completed
    if request_node == req:
        request_node = null
    req.queue_free()
    if r[0]!=HTTPRequest.RESULT_SUCCESS or r[1]<200 or r[1]>=300:
        note("连接失败（%d）· 请检查服务、账号或房间状态"%r[1])
        return null
    for h in r[2]:
        if h.to_lower().begins_with("set-cookie: jsessionid="):
            cookie = h.substr(12).strip_edges().get_slice(";",0)
    if binary:
        return r[3]
    if r[3].size()==0:
        return {}
    return JSON.parse_string(r[3].get_string_from_utf8())

func login():
    if busy:
        return
    var target = server_field.text.strip_edges().trim_suffix("/")
    if not (target.begins_with("https://") or target.begins_with("http://127.0.0.1:") and target.substr(17).is_valid_int()):
        note("请使用 HTTPS 或本机 127.0.0.1 服务")
        return
    url = target
    busy = true
    cookie = ""
    var who = await request("/api/me")
    if who!=null:
        csrf = who.csrf
        var form = "username="+username.text.uri_encode()+"&password="+password.text.uri_encode()
        var result = await request("/login",form)
        if result!=null:
            var user = await request("/api/me")
            if user!=null and user.id>0:
                account = user
                csrf = user.csrf
                await refresh()
    busy = false

func logout():
    await request("/logout","")
    cookie = ""
    csrf = ""
    account = {}
    catalog = {}
    home()

func refresh():
    var response = await request("/api/arcade/catalog")
    if response!=null and room_code.is_empty():
        catalog = response
        home()

func join_code(code):
    if busy or code.length()!=12:
        note("请输入 12 位房间码")
        return
    var data = await request("/api/arcade/rooms/"+code.uri_encode())
    if data!=null:
        await enter(game(data.game),{"code":code})

func load_pack(g):
    if int(g.runtime)!=(10 if g.id=="rush" else 1) or not g.id in ["rush","move","hop","orbit"]:
        return null
    var path = filename(g)
    var bytes
    var saved = FileAccess.file_exists(path) and FileAccess.get_sha256(path)==g.hash
    if saved:
        bytes = FileAccess.get_file_as_bytes(path)
    else:
        bytes = await request("/api/arcade/packs/"+g.id,null,true)
    if bytes==null or bytes.size()!=g.bytes:
        return null
    var digest = HashingContext.new()
    digest.start(HashingContext.HASH_SHA256)
    digest.update(bytes)
    if digest.finish().hex_encode()!=g.hash:
        return null
    var raw = bytes.decompress_dynamic(8388608,FileAccess.COMPRESSION_GZIP)
    var parsed = JSON.parse_string(raw.get_string_from_utf8())
    if not parsed is Dictionary or parsed.get("schema")!=1 or parsed.get("id")!=g.id:
        return null
    if not saved:
        var f = FileAccess.open(path+".part",FileAccess.WRITE)
        if f==null:
            return null
        f.store_buffer(bytes)
        f.close()
        if DirAccess.rename_absolute(path+".part",path)!=OK:
            return null
    return parsed

func cancel():
    generation += 1
    if is_instance_valid(request_node):
        request_node.cancel_request()
        request_node.queue_free()
        request_node = null
    busy = false
    home()

func enter(g,opts):
    if busy:
        return
    busy = true
    generation += 1
    var epoch = generation
    clear(page)
    var wait = stack(panel_at(page,Vector2(530,340),Vector2(380,130),PALE))
    label(wait,"正在准备 "+g.title)
    button(wait,"取消下载",cancel)
    var data = await load_pack(g)
    if epoch!=generation:
        return
    if data==null:
        busy = false
        note("资源校验失败，请刷新后重试")
        home()
        return
    pack = data
    current_game = g
    if not await open_socket(opts,epoch) and epoch==generation:
        home()
    busy = false

func open_socket(opts,epoch):
    opts.hash = current_game.hash
    var ticket = await request("/api/arcade/ticket",opts)
    if ticket==null or epoch!=generation:
        return false
    var ws = WebSocketPeer.new()
    ws.handshake_headers = PackedStringArray(["Origin: "+url])
    if ws.connect_to_url(url.replace("https://","wss://").replace("http://","ws://")+"/api/arcade/ws")!=OK:
        return false
    var until = Time.get_ticks_msec()+6000
    while ws.get_ready_state()==WebSocketPeer.STATE_CONNECTING and Time.get_ticks_msec()<until and epoch==generation:
        ws.poll()
        await get_tree().process_frame
    if ws.get_ready_state()!=WebSocketPeer.STATE_OPEN or epoch!=generation:
        return false
    ws.send_text(JSON.stringify({"ticket":ticket.ticket}))
    socket = ws
    room_code = ticket.code
    last_data = Time.get_ticks_msec()
    hud()
    return true

func send(op,more={}):
    if op in ["jump","release"]:
        audio.cue("jump")
    if socket!=null and socket.get_ready_state()==WebSocketPeer.STATE_OPEN:
        var msg = more.duplicate()
        msg.op = op
        socket.send_text(JSON.stringify(msg))

func leave():
    send("leave")
    if socket!=null:
        socket.close()
        socket.poll()
    generation += 1
    socket = null
    busy = false
    state = {}
    pack = {}
    room_code = ""
    reconnect_at = 0
    home()
    refresh()

func retry():
    if busy:
        return
    busy = true
    next_attempt = Time.get_ticks_msec()+1700
    await open_socket({"code":room_code},generation)
    busy = false

func check_session(epoch):
    var user = await request("/api/me")
    if epoch!=generation or user==null:
        return
    if user.id!=account.id:
        account = {}
        catalog = {}
        leave()
        note("校园会话已结束，请重新登录")
    else:
        csrf = user.csrf

func hud():
    clear(page)
    panel_key = ""
    var racing = pack.id=="rush"
    var ink = Color("352078ed")
    var top = stack(panel_at(page,Vector2(1010,18) if racing else Vector2(25,22),Vector2(0,0),ink if racing else DARK),false)
    if racing:
        top.get_parent().get_theme_stylebox("panel").set_content_margin_all(6)
        hint = label(panel_at(page,Vector2(25,18),Vector2.ZERO,ink),pack.title,20,PALE)
        hint.get_parent().get_theme_stylebox("panel").set_content_margin_all(13)
        race_clock = label(panel_at(page,Vector2(667,18),Vector2(106,52),ink),"",25,PALE)
        race_clock.get_parent().get_theme_stylebox("panel").set_content_margin_all(8)
        race_clock.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    else:
        hint = label(top,pack.title,19,PALE)
    button(top,"复制房间码",func():DisplayServer.clipboard_set(room_code);note("已复制 "+room_code),true)
    if pack.id=="orbit":
        view_button = button(top,("俯视 V" if stage.overhead else "第三人称 V"),toggle_view,true)
    button(top,"画质",func():stage.sun.shadow_enabled=not stage.sun.shadow_enabled,true)
    button(top,"退出",leave,true)
    if racing:
        for btn in top.get_children():
            btn.get_theme_stylebox("normal").bg_color = Color.WHITE
        score = label(panel_at(page,Vector2(25,79),Vector2.ZERO,Color("ffdd41")),"",16,ink)
        score.get_parent().get_theme_stylebox("panel").set_content_margin_all(10)
        var tip = label(panel_at(page,Vector2(457,828),Vector2(526,43),ink),pack.tip,15,PALE)
        tip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
        tip.get_parent().get_theme_stylebox("panel").set_content_margin_all(10)
    else:
        score = label(panel_at(page,Vector2(25,124),Vector2.ZERO,DARK),"",18,PALE)
        label(panel_at(page,Vector2(335,796),Vector2(0,65),DARK),pack.tip,18,PALE)
    meter = ProgressBar.new()
    page.add_child(meter)
    meter.position = Vector2(560,743)
    meter.size = Vector2(300,24)
    meter.max_value = 30
    meter.visible = pack.id=="hop"
    if racing:
        meter.max_value = pack.span+1
        meter.position = Vector2(637,79)
        meter.show_percentage = false
        var fill = StyleBoxFlat.new()
        fill.bg_color = Color("ffdc11")
        fill.set_corner_radius_all(6)
        meter.add_theme_stylebox_override("fill",fill)
        meter.size = Vector2(166,11)
    if pack.id=="orbit":
        deck = preload("res://deck.gd").new()
        page.add_child(deck)
        deck.hide()
        console_pad = button(page,"",func(): send("use"),true)
        console_pad.position = Vector2(960,667)
        console_pad.size = Vector2(450,90)
        console_pad.hide()
        console_fill = ProgressBar.new()
        console_pad.add_child(console_fill)
        console_fill.position = Vector2(20,66)
        console_fill.size = Vector2(410,12)
        console_fill.show_percentage = false
        console_fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
    if pack.id=="hop":
        meter.position = Vector2(570,741)
        meter.show_percentage = false
        meter.size = Vector2(300,15)
        aim_range = ColorRect.new()
        aim_range.mouse_filter = Control.MOUSE_FILTER_IGNORE
        meter.add_child(aim_range)
        aim_center = ColorRect.new()
        aim_center.mouse_filter = Control.MOUSE_FILTER_IGNORE
        aim_center.color = Color("fff39d")
        aim_center.size = Vector2(24,15)
        meter.add_child(aim_center)
        aim_pin = ColorRect.new()
        aim_pin.mouse_filter = Control.MOUSE_FILTER_IGNORE
        aim_pin.size = Vector2(7,25)
        meter.add_child(aim_pin)
        charge_label = label(meter,"",19,Color.WHITE)
        charge_label.add_theme_constant_override("outline_size",7)
        charge_label.add_theme_color_override("font_outline_color",DARK)
        charge_label.position = Vector2(0,-38)
        charge_label.size = Vector2(300,32)
        charge_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
    hop_input = ""
    overlay = Control.new()
    page.add_child(overlay)

func update_hud(s):
    var me
    for p in s.players:
        if p.id == s.uid:
            me = p
    var host = s.host == s.uid
    if me.get("fx","")!=last_fx:
        last_fx = me.get("fx","")
        if last_fx:
            audio.cue("hit")
    if s.phase=="result" and s.has("matchId") and not me.waiting and not me.practice:
        var record = url.sha256_text()+str(int(s.uid))+s.game
        if stats.get_value(record,"last","")!=s.matchId:
            var count = stats.get_value(record,"rounds",0)+1
            stats.set_value(record,"rounds",count)
            stats.set_value(record,"last",s.matchId)
            stats.set_value(record,"best",max(stats.get_value(record,"best",0),me.score))
            stats.set_value(record,"badge","常驻选手" if count>=10 else "三局热身" if count>=3 else "首次完赛")
            stats.save("user://arcade-records.cfg")
    var lobby = s.phase in ["lobby","result"]
    var meeting = s.phase=="meeting" and not me.out and not me.waiting
    hint.text = "%s   /   %s   ·   %d 人   ·   %s"%[pack.title,pack.scenes[int(s.level)].name,s.players.size(),"∞" if s.left < 0 else str(int(s.left))+" s"]
    if s.game=="rush":
        hint.text = "%s   ·   %d 人"%[pack.scenes[int(s.level)].name,s.players.size()]
        race_clock.text = "∞" if s.left<0 else "%d:%02d"%[int(s.left/60),int(s.left)%60]
        meter.visible = s.level!=5 and not lobby and not me.waiting and not me.out
        meter.max_value = s.span+1
        meter.value = meter.max_value if me.finish else 2+me.get("meters",-me.get("z",2))
        if meter.visible:
            hint.text += "  ·  旗门 %d/%d"%[int(s.check/5),int(s.gates)]
    else:
        meter.value = s.get("power",0)
    var lines = ["第 %d 轮　%d 分"%[s.round,me.score]]
    if s.game=="hop":
        lines = ["%d 分   ·   %d 跳   ·   连中 %d"%[me.score,s.step,me.get("streak",0)]]
        meter.visible = not lobby and not me.waiting and (not s.turn or s.turn==s.uid)
        if meter.visible and s.has("band"):
            var ready_now = s.power>=s.band[0] and s.power<=s.band[1]
            aim_range.position.x = (s.band[0]-0.5)*10
            aim_range.size = Vector2((s.band[1]-s.band[0]+1)*10,15)
            aim_range.color = Color("b7fb5c") if ready_now else Color("30cabc")
            aim_center.position.x = clampf(s.get("center",15)*10-12,0,276)
            aim_pin.position = Vector2(s.power*10-3,-5)
            var cue = "飞跃中" if me.get("air",0) else "按住蓄力" if not s.power else "松开起跳" if ready_now else "继续蓄力" if s.power<s.band[0] else "蓄力过头"
            if me.get("queued",false):
                cue = "已衔接下一跳"
            elif me.has("slide"):
                cue = "滑向空位"
            elif s.power==s.get("center",-1):
                cue = "正中 · 松开！"
            charge_label.text = s.destination+"   ·   "+cue
    if s.notice:
        lines.append(s.notice)
    if me.practice:
        lines.append("练习中 · 下一轮计分")
    if me.out:
        lines.append("本轮已出局")
    if s.game=="move" or s.game=="rush" and s.mode==2:
        lines.append("第 %d 队"%(me.team+1))
    if s.game=="move":
        lines.append("已送达 %d / 5"%s.get("deliveries",0))
    if s.get("turn",0)>0:
        for p in s.players:
            if p.id==s.turn:
                lines.append("轮到 "+p.name)
    if s.game=="orbit":
        deck.refresh(pack,s,me)
        console_pad.visible = deck.visible and s.has("console") and not s.get("report",0)
        if console_pad.visible:
            var task = s.console
            console_pad.text = s.work
            console_fill.value = task.fill
            var fill_box = StyleBoxFlat.new()
            fill_box.bg_color = Color("169a85") if task.ready else Color("da8531")
            fill_box.set_corner_radius_all(6)
            console_fill.add_theme_stylebox_override("fill",fill_box)
    if s.has("role"):
        lines = [s.role+"   ·   %d/%d 轮   ·   %d/%d 站"%[s.get("pass",1),s.get("passes",1),s.tasks.size(),pack.stations.size()]]
        if s.get("report",0):
            lines.append("R  报告失联信标")
        elif s.get("bodies",[]).size()>0:
            lines.append("靠近信标后按 R 报告")
        if s.get("target",0):
            for player in s.players:
                if player.id==s.target:
                    lines.append("F  淘汰 "+player.name)
        if s.has("meetings"):
            lines.append("M  会议 "+("%d 秒"%s.meetingCool if s.meetingCool else "%d 次"%s.meetings))
        if s.role=="潜伏者":
            lines.append("淘汰 %d s　破坏 %d s"%[s.cool,s.sabotage])
            for p in s.players:
                if p.id!=s.uid and p.id in s.allies:
                    lines.append("同阵营 "+p.name)
        if s.alarm>=0:
            lines.append("故障 "+pack.stations[int(s.alarm)][0]+" %d s"%s.danger)
        if s.near>=0:
            lines.append("E · "+pack.stations[int(s.near)][0])
        if s.near>=0 and s.near in s.tasks:
            lines.append("本终端已完成")
    if me.out and s.game=="orbit":
        lines = ["已出局 · 等待本局结束"]
    score.text = "\n".join(lines)
    var key = str([s.phase,s.host,me.waiting,s.get("voted",false),s.players.map(func(p):return [p.id,p.online,p.out,p.waiting])])
    if lobby or meeting or me.waiting:
        for p in s.players:
            key += str([p.id,p.ready,p.online,p.out,p.waiting])
    if key!=panel_key:
        panel_key = key
        clear(overlay)
        if lobby or me.waiting:
            var racing = s.game=="rush"
            var tint = Color.WHITE if racing else DARK
            var box = stack(panel_at(overlay,Vector2(28,180) if racing else Vector2(428,142),Vector2(590,0),Color("37267bea") if racing else PALE))
            label(box,"房间 "+room_code+"　%d–%d 人"%[s.min,s.max],17,Color("ffdf33") if racing else DARK)
            var title = pack.scenes[int(s.level)].name+"　准备出发" if racing else "准备出发"
            label(box,s.result if s.phase=="result" else "等待下一局" if me.waiting else title,22,tint)
            var seats = GridContainer.new()
            seats.columns = 2
            box.add_child(seats)
            var roster = s.players.duplicate()
            if racing and s.phase=="result":
                roster.sort_custom(func(a,b):return a.score>b.score)
            for p in roster:
                var flag = "离线" if not p.online else "已准备" if p.ready or p.id==s.host else "未准备"
                if s.phase=="result":
                    flag = "潜伏者" if p.get("bad",false) else "%d 分"%p.score
                label(seats,("★ " if p.id==s.host else "")+p.name.left(10)+" · "+flag,17,tint).custom_minimum_size.x=259
            var actions = stack(box,false)
            if lobby:
                button(actions,"再来一局" if host and s.phase=="result" else "开始游戏" if host else "取消准备" if me.ready else "准备",send.bind("start" if host else "ready"))
            button(actions,"换游戏",leave,true)
            if racing:
                actions.get_child(0).get_theme_stylebox("normal").bg_color = Color("fa267a")
        elif meeting:
            var box = stack(panel_at(overlay,Vector2(379,122),Vector2(695,0),PALE))
            label(box,"紧急会议 · 谁是潜伏者？",25)
            meeting_status = label(box,"",17)
            if not s.voted:
                var votes = GridContainer.new()
                votes.columns = 4
                box.add_child(votes)
                for p in s.players:
                    if not p.out and not p.waiting:
                        button(votes,p.name.left(6)+("" if p.online else " · 离线"),send.bind("vote",{"id":p.id}))
                button(votes,"弃票",send.bind("vote",{"id":0}),true)
            chat = label(box,"",16)
            var line = field(box,"输入线索后按回车")
            line.max_length = 100
            line.text_submitted.connect(func(msg):send("say",{"text":msg});line.clear())
    if meeting:
        meeting_status.text = "%s  ·  已投 %d / %d  ·  %d 秒"%[s.get("reason",""),s.get("votes",0),s.get("voters",0),s.left]
        chat.text = "\n".join(s.chat.slice(-6).map(func(x):return x.left(34)))

func hold_jump(id,pressed):
    if pressed and hop_input.is_empty():
        hop_input = id
        send("press")
    elif not pressed and id==hop_input:
        hop_input = ""
        send("release")

func cancel_jump():
    if not hop_input.is_empty():
        hop_input = ""
        send("cancel")

func _notification(what):
    if what==NOTIFICATION_APPLICATION_FOCUS_OUT:
        cancel_jump()

func _unhandled_input(event):
    if state.get("phase","")!="play" or pack.id!="hop":
        return
    if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
        hold_jump("mouse",event.pressed)
    elif event is InputEventScreenTouch:
        if event.canceled:
            cancel_jump()
        else:
            hold_jump("touch"+str(event.index),event.pressed)

func toggle_view():
    stage.overhead = not stage.overhead
    stage.chase.started = false
    stage.chase.manual = 0
    stage.chase.pitch = 0
    stage.chase.yaw = 0
    move_yaw = 0
    view_button.text = "俯视 V" if stage.overhead else "第三人称 V"

func _input(event):
    if state.get("phase","")!="play":
        return
    if event is InputEventMouseMotion and not stage.overhead and pack.id=="orbit":
        if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT) or (pack.id=="orbit" and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)):
            stage.chase.drag(event.relative)
            move_yaw = stage.chase.yaw
    if event is InputEventMouseButton:
        if event.button_index==MOUSE_BUTTON_WHEEL_UP:
            stage.zoom = max(0.61,stage.zoom-0.09)
        elif event.button_index==MOUSE_BUTTON_WHEEL_DOWN:
            stage.zoom = min(1.52,stage.zoom+0.09)
    if event is InputEventKey and not event.echo:
        if event.keycode==KEY_V and event.pressed and pack.id=="orbit":
            toggle_view()
        elif event.keycode==KEY_G and event.pressed and pack.id=="orbit" and deck.visible:
            deck.set_view(not deck.expanded)
        elif event.keycode==KEY_SPACE and pack.id=="hop":
            hold_jump("key",event.pressed)
        elif event.keycode==KEY_ESCAPE:
            cancel_jump()
            if event.pressed and state.has("console"):
                send("cancel")
        elif event.pressed:
            var keys = {KEY_R:"report",KEY_SPACE:"jump",KEY_F:"dive",KEY_Q:"sabotage",KEY_E:"use",KEY_M:"meeting"}
            if keys.has(event.keycode):
                send(keys[event.keycode])

func _process(dt):
    var now = Time.get_ticks_msec()
    if toast and now>toast_until:
        toast.text = ""
    if room_code.is_empty():
        return
    if socket==null:
        if now-reconnect_at>29000:
            leave()
            note("连接超时")
        elif now>next_attempt:
            retry()
        return
    socket.poll()
    if socket.get_ready_state()!=WebSocketPeer.STATE_OPEN or now-last_data>5500:
        if reconnect_at==0:
            reconnect_at = now
        socket = null
        note("连接中断，重连中…")
        return
    var msg
    while socket.get_available_packet_count()>0:
        msg = socket.get_packet().get_string_from_utf8()
    if msg!=null:
        state = JSON.parse_string(msg)
        reconnect_at = 0
        last_data = now
        update_hud(state)
    if state.is_empty():
        return
    if now>=session_check:
        session_check = now+60000
        check_session(generation)
    if direction.is_zero_approx():
        move_yaw = stage.chase.yaw
    direction = Vector2(int(Input.is_key_pressed(KEY_D))-int(Input.is_key_pressed(KEY_A)),int(Input.is_key_pressed(KEY_S))-int(Input.is_key_pressed(KEY_W)))
    if pack.id=="orbit" and not stage.overhead:
        direction = direction.rotated(-move_yaw)
    elapsed += dt
    if elapsed>=0.05 and state.phase=="play":
        elapsed = 0.0
        send("input",{"x":direction.x,"z":direction.y,"run":Input.is_key_pressed(KEY_SHIFT)})
    stage.draw(pack,state,dt,direction)
