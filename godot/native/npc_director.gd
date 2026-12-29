extends Node3D
const Behavior = preload("npc_behavior.gd")
const Gesture = preload("conversation_gesture.gd")
const Anime = preload("npc_anime_material.gd")
const PREFIX := "director:"
const SAVE := "user://campus-npc-director.json"
var host
var actors: Dictionary = {}
var defaults: Dictionary = {}
var custom: Dictionary = {}
var bank: Dictionary = {}
var cast: Dictionary = {}
var opened := ""
var last_line := ""
var picker: FileDialog
var status := ""
var float_root: Control
var float_choices: ScrollContainer
var float_list: VBoxContainer
var float_speech: PanelContainer
var float_name: Label
var float_line: Label
var float_keys: Array[Callable] = []

func read_json(path: String) -> Variant:
	if not FileAccess.file_exists(path) or FileAccess.get_size(path) > 16000000:
		return null
	return JSON.parse_string(FileAccess.get_file_as_string(path))

func setup(campus) -> void:
	host = campus
	_make_float()
	var data: Variant = read_json("res://pack/npc-defaults.json")
	var meta: Variant = read_json("res://pack/npc-cast.json")
	var gestures: Variant = read_json("res://pack/npc-gestures.json")
	if not data is Dictionary or not meta is Array or not gestures is Dictionary:
		return
	bank = gestures
	for c in meta:
		cast[c.id] = c
	for cfg in data.npcs:
		defaults[cfg.id] = cfg
	var saved: Variant = read_json(SAVE)
	if saved is Dictionary:
		import_data(saved, false)
	rebuild()

func local(en: String, zh: String) -> String:
	return zh if host.j.lang == "zh" else en

func words(v: Variant) -> String:
	if v is String:
		return v
	if v is Dictionary:
		var x := str(v.get(host.j.lang, ""))
		if not x.is_empty():
			return x
		return str(v.get("en" if host.j.lang == "zh" else "zh", ""))
	return ""

func _map(p: Vector3, scene_key: String) -> Vector2:
	var k: float = host.s.data.meterScale
	if scene_key != "campus":
		return Vector2(p.x, p.z) * k
	var a: Array = host.s.data.anchor
	return (Vector2(p.x, p.z) - Vector2(a[2], a[3])) * k + Vector2(a[0], a[1])

func _floor(p: Vector3, scene_key: String) -> bool:
	var t := _map(p, scene_key)
	for b in [Vector2.ZERO,Vector2.RIGHT,Vector2.LEFT,Vector2.UP,Vector2.DOWN]:
		var c: Vector2 = t + b * (host.s.data.meterScale * 0.22)
		if not host.s.clear(c.x, c.y, scene_key):
			return false
	return true

func _segment(p: Vector3, q: Vector3, scene_key: String) -> bool:
	var d := Vector2(q.x-p.x,q.z-p.z).length()
	if d > 110:
		return false
	var count := maxi(1, ceili(d / .15))
	for i in range(count + 1):
		if not _floor(p.lerp(q,float(i)/count),scene_key):
			return false
	return true

func _profile(raw: Dictionary) -> Dictionary:
	var n := raw.duplicate(true)
	if not n.has("movement"):
		for guide in defaults.values():
			if guide.place == n.get("place"):
				n["movement"] = guide.movement.duplicate(true)
				break
	if not n.has("conversations") or n.conversations is Array and n.conversations.is_empty():
		var nodes: Array = []
		for l in n.get("lines", []):
			if l is Dictionary:
				var bid := str(l.get("id", "line-"+str(nodes.size())))
				var node := {"id":"reply","say":l.get("reply"),"hint":l.get("hint"),"gesture":l.get("gesture","info"),"choices":[]}
				nodes.append({"id":bid,"start":"reply","title":l.get("choice"),"nodes":[node]})
		n["conversations"] = nodes
	return n

func _build(raw: Dictionary) -> Dictionary:
	var cfg := _profile(raw)
	if not cfg.get("id") is String or str(cfg.id).is_empty() or not cast.has(cfg.get("cast")) or not host.s.data.targets.has(cfg.get("place")):
		return {}
	if not cfg.get("conversations") is Array or cfg.conversations.is_empty() or cfg.conversations.size() > 50 or words(cfg.get("name")).is_empty():
		return {}
	var scene_key := str(cfg.get("scene", "campus"))
	if not host.s.data.scenes.has(scene_key):
		return {}
	var state := Behavior.new()
	if not state.configure(cfg,hash(cfg.id)):
		return {}
	var home := state.home_position()
	if not _floor(home,scene_key):
		return {}
	if cfg.get("movement",{}).get("mode") == "roam":
		var prev := home
		for a in cfg.movement.waypoints:
			var p := Vector3(a[0],a[1],a[2])
			if not _segment(prev,p,scene_key):
				return {}
			prev = p
		if cfg.movement.get("loop",true) and not _segment(prev,home,scene_key):
			return {}
	return {"cfg":cfg,"state":state,"scene":scene_key,"pos":home,"view":null,"modifier":null,"bubble":null,"anim":null,"clip":"","blocked":false,"missing":false}

func rebuild() -> void:
	close()
	for r in actors.values():
		if r.view != null:
			r.view.queue_free()
	actors.clear()
	var roster := defaults.duplicate()
	roster.merge(custom,true)
	for raw in roster.values():
		var row := _build(raw)
		if not row.is_empty():
			actors[PREFIX+raw.id] = row

func import_data(data: Variant, save_file: bool = true) -> bool:
	if not data is Dictionary or data.get("version") not in [1,2]:
		return false
	var incoming: Variant = data.get("npcs", [])
	if data.has("npc"):
		incoming = [data.npc]
	if data.has("npcId"):
		var key: Variant = data.npcId
		var source: Variant = custom.get(key,defaults.get(key))
		if not source is Dictionary or not data.get("conversations") is Array or data.conversations.is_empty():
			return false
		var n: Dictionary = _profile(source)
		var by_id: Dictionary = {}
		for b in n.conversations + data.conversations:
			if not b is Dictionary or not b.get("id") is String:
				return false
			by_id[b.id] = b
		n.conversations = by_id.values()
		incoming = [n]
	if not incoming is Array or incoming.size() > 200:
		return false
	var draft := custom.duplicate()
	var seen: Dictionary = {}
	for n in incoming:
		if not n is Dictionary or _build(n).is_empty() or seen.has(n.id):
			return false
		seen[n.id] = true
		draft[n.id] = n
	if draft.size() > 200:
		return false
	if save_file:
		var f := FileAccess.open(SAVE,FileAccess.WRITE)
		if f == null:
			return false
		f.store_string(JSON.stringify({"version":2,"npcs":draft.values()}))
	custom = draft
	if save_file:
		rebuild()
	return true

# A small LRU for immutable source templates, charged in actual serialized
# bytes. The engine keeps live mesh references after their template expires.
const PREFETCH_LIMIT94 := 24*1024*1024
var templates94 := {}
var waiting94 := {}
var cost94 := 0

func _remember94(path:String, scene:PackedScene) -> void:
	if not scene or templates94.has(path):return
	var bytes := int(host.data.assets.get(path.get_file(),{}).get("bytes",0))
	if bytes <= 0 or bytes > PREFETCH_LIMIT94:return
	while cost94+bytes>PREFETCH_LIMIT94 and not templates94.is_empty():
		var discard: String=templates94.keys()[0]
		cost94-=int(host.data.assets[discard.get_file()].bytes)
		templates94.erase(discard)
	templates94[path]=scene
	cost94+=bytes

func _exit_tree() -> void:
	# ResourceLoader owns one request reference until the matching get,
	# including when the user closes the game during a prefetch.
	for path in waiting94:
		ResourceLoader.load_threaded_get(path)
	waiting94.clear()
	templates94.clear()

func _prefetch94(path:String) -> bool:
	if templates94.has(path):return true
	if not host.data.assets.has(path.get_file()):return true
	if not waiting94.has(path):
		if waiting94.size()>=2:return false
		if ResourceLoader.load_threaded_request(path,"PackedScene")!=OK:return true
		waiting94[path]=true
	return false

func _drain94() -> void:
	for path in waiting94.keys():
		if ResourceLoader.load_threaded_get_status(path)==ResourceLoader.THREAD_LOAD_IN_PROGRESS:continue
		waiting94.erase(path)
		var template=ResourceLoader.load_threaded_get(path)
		if template:_remember94(path,template)

func _spawn(row: Dictionary) -> void:
	var path := "res://pack/npc-"+str(row.cfg.cast)+".scn"
	var template: PackedScene = templates94.get(path)
	if template:
		templates94.erase(path)
		templates94[path]=template
	elif ResourceLoader.exists(path):
		template=ResourceLoader.load(path,"PackedScene")
		_remember94(path,template)
	var model:Node3D
	if template:
		model=template.instantiate() as Node3D
	else:
		# Keep support for non-default outfits and older offline bundles.
		var raw := FileAccess.get_file_as_bytes("res://pack/npc-"+str(row.cfg.cast)+".bytes")
		if raw.is_empty():
			row.missing = true
			return
		var doc := GLTFDocument.new()
		var state := GLTFState.new()
		if doc.append_from_buffer(raw,"",state) != OK:
			row.missing = true
			return
		model = doc.generate_scene(state) as Node3D
	if model == null:
		row.missing = true
		return
	var pivot := Node3D.new()
	var aligned := Node3D.new()
	add_child(pivot)
	pivot.add_child(aligned)
	aligned.add_child(model)
	var meta: Dictionary = cast[row.cfg.cast]
	var x_axis: bool = meta.get("facing","x") == "x"
	aligned.rotation.y = -PI*.5 if x_axis else 0.0
	var limits:Vector2=model.get_meta("bounds94",Vector2(INF,-INF))
	var min_y:=limits.x
	var max_y:=limits.y
	if min_y>max_y:
		for node in model.find_children("*","MeshInstance3D",true,false):
			var mesh := node as MeshInstance3D
			var bounds := mesh.get_aabb()
			for i in range(8):
				var p := aligned.to_local(mesh.to_global(bounds.get_endpoint(i)))
				min_y = minf(min_y,p.y)
				max_y = maxf(max_y,p.y)
	if max_y-min_y > .01:
		var scale_factor: float = (1.72 if meta.get("skinned",true) else .85)/(max_y-min_y)
		model.scale *= scale_factor
		model.position.y -= min_y * scale_factor
	Anime.apply(model)
	var rigs := model.find_children("*","Skeleton3D",true,false)
	if not rigs.is_empty():
		var mod := Gesture.new()
		rigs[0].add_child(mod)
		mod.configure(bank,aligned,PI*.5 if x_axis else 0.0)
		row.modifier = mod
	var players := model.find_children("*","AnimationPlayer",true,false)
	row.anim = players[0] if not players.is_empty() else null
	var label := Label3D.new()
	label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	label.position.y = 2.04 if meta.get("skinned",true) else 1.06
	label.font_size = 34
	label.pixel_size = .006
	label.outline_size = 8
	label.outline_modulate = Color("214e65")
	label.hide()
	pivot.add_child(label)
	row.bubble = label
	row.view = pivot
	row.clip = ""
	_play(row,false)

func _play(row: Dictionary, walking: bool) -> void:
	var p: AnimationPlayer = row.anim
	if p == null:
		return
	var kind := "walk_forward" if walking else "idle"
	if row.clip == kind:
		return
	for a in p.get_animation_list():
		if String(a).get_file().to_lower().replace(" ","_") != kind:
			continue
		p.get_animation(a).loop_mode = Animation.LOOP_LINEAR
		p.play(a,.14)
		row.clip = kind
		return

func tick(dt: float, modal: bool, disabled: bool = false) -> void:
	_drain94()
	var spawned:=false
	var scene_key: String = host.s.scene
	var player: Vector3 = host.s.world(host.s.x,host.s.y,scene_key)
	if actors.has(opened):
		var p0: Vector3 = actors[opened].pos
		if modal or disabled or actors[opened].scene != scene_key or Vector2(p0.x-player.x,p0.z-player.z).length()>3.35:
			close()
	for id in actors:
		var r: Dictionary = actors[id]
		var p: Vector3 = r.pos
		var distance := Vector2(p.x-player.x,p.z-player.z).length()
		var same: bool = r.scene == scene_key and not disabled
		if same and distance < 42.0 and r.view == null and not r.missing:
			var path:="res://pack/npc-"+str(r.cfg.cast)+".scn"
			if _prefetch94(path) and distance<28. and not spawned:
				_spawn(r)
				spawned=true
		if r.view == null:
			continue
		if not same or distance > 40.0:
			r.view.queue_free()
			r.view = null
			r.modifier = null
			r.anim = null
			r.bubble = null
			continue
		var walking := false
		if id != opened and not modal and not r.blocked and not host.j.get("quiet",false):
			r.state.advance_clock(dt)
			var goal: Variant = r.state.movement_target()
			if goal is Vector3:
				var next := p.move_toward(goal,dt*r.state.movement_speed())
				# Reuse a validated straight leg until a goal, scene or position
				# discontinuity. Never skip validation of the actual next step.
				var leg_valid:bool=r.get("leg_to94")==goal and r.get("leg_at94")==p and r.get("leg_scene94")==scene_key
				if (leg_valid or _segment(p,goal,scene_key)) and _segment(p,next,scene_key):
					r.leg_to94=goal
					r.leg_at94=next
					r.leg_scene94=scene_key
					var delta := next-p
					walking = delta.length_squared() > .000001
					if walking:
						r.view.rotation.y = rotate_toward(r.view.rotation.y,atan2(delta.x,delta.z),dt*6)
					r.pos = next
					if next.distance_to(goal) < .02:
						r.state.arrived(next)
				elif r.cfg.movement.mode == "roam":
					r.blocked = true
				else:
					r.state.arrived(p)
		if id == opened:
			var delta := player-p
			r.view.rotation.y = rotate_toward(r.view.rotation.y,atan2(delta.x,delta.z),dt*6)
		var pos: Vector3 = r.pos
		pos.y = host.world.actor.ground(pos.x,pos.z) if scene_key == "campus" else 0.0
		r.view.position = pos
		_play(r,walking)

func nearby(existing: String = "") -> String:
	if existing == "track":
		return ""
	var scene_key: String = host.s.scene
	var player: Vector3 = host.s.world(host.s.x,host.s.y,scene_key)
	var best := 2.35
	var t: Variant = host.s.data.targets.get(existing,host.s.data.get("moments",{}).get(existing))
	for booth in host.s.data.get("commons55",{}).get("clubs",[]):
		if booth.get("id") == existing:
			t = booth
	if t is Dictionary and t.has("x"):
		best = minf(best,(Vector2(t.x-host.s.x,t.y-host.s.y).length()/host.s.data.meterScale)-.18)
	var winner := ""
	for id in actors:
		var r: Dictionary = actors[id]
		if r.view == null or scene_key != r.scene:
			continue
		var p: Vector3 = r.pos
		var d := Vector2(p.x-player.x,p.z-player.z).length()
		if d < best and _segment(player,p,scene_key):
			winner = id
			best = d
	return winner

func close() -> void:
	if actors.has(opened):
		var r: Dictionary = actors[opened]
		r.state.close()
		if r.modifier != null:
			r.modifier.clear()
		if r.bubble != null:
			r.bubble.hide()
	opened = ""
	last_line = ""
	float_keys.clear()
	if float_root != null:
		float_root.hide()

func _make_float() -> void:
	var layer := CanvasLayer.new()
	layer.layer = 12
	add_child(layer)
	float_root = Control.new()
	layer.add_child(float_root)
	float_root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	float_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	float_choices = ScrollContainer.new()
	float_choices.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	float_choices.follow_focus = true
	float_root.add_child(float_choices)
	float_list = VBoxContainer.new()
	float_list.add_theme_constant_override("separation",7)
	float_list.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	float_choices.add_child(float_list)
	float_speech = PanelContainer.new()
	float_speech.mouse_filter = Control.MOUSE_FILTER_IGNORE
	float_speech.add_theme_stylebox_override("panel",_float_style(Color("112331eb"),Color("98bbc57f"),15))
	float_root.add_child(float_speech)
	var lines := VBoxContainer.new()
	lines.mouse_filter = Control.MOUSE_FILTER_IGNORE
	float_speech.add_child(lines)
	float_name = Label.new()
	float_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	float_name.mouse_filter = Control.MOUSE_FILTER_IGNORE
	float_name.add_theme_color_override("font_color",Color("f6dfa5"))
	float_name.add_theme_font_size_override("font_size",18)
	lines.add_child(float_name)
	var speech_scroll := ScrollContainer.new()
	speech_scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	speech_scroll.custom_minimum_size.y = 48
	lines.add_child(speech_scroll)
	float_line = Label.new()
	float_line.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	float_line.mouse_filter = Control.MOUSE_FILTER_IGNORE
	float_line.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	float_line.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	float_line.add_theme_color_override("font_color",Color("fffdf5"))
	float_line.add_theme_font_size_override("font_size",17)
	speech_scroll.add_child(float_line)
	get_viewport().size_changed.connect(_layout_float)
	float_root.hide()

func _float_style(fill: Color, edge: Color, radius: int) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = fill
	box.border_color = edge
	box.set_border_width_all(1)
	box.set_corner_radius_all(radius)
	box.content_margin_left = 14
	box.content_margin_right = 14
	box.content_margin_top = 8
	box.content_margin_bottom = 8
	return box

func _layout_float() -> void:
	var sz := get_viewport().get_visible_rect().size
	var narrow := sz.x < 720
	var outer := 12.0 if narrow else 35.0
	var width := minf(sz.x-outer*2,345.0 if narrow else sz.x*.34)
	var speech_width := minf(sz.x-outer*2,670.0 if narrow else sz.x*.67)
	var speech_height := 110.0 if narrow else 109.0
	float_speech.size = Vector2(speech_width,speech_height)
	float_speech.position = Vector2((sz.x-speech_width)*.5,sz.y-speech_height-outer)
	var height := minf(maxf(46.0,float_list.get_combined_minimum_size().y+6.0),sz.y*.47)
	var top := maxf(8.0,float_speech.position.y-height-8.0) if narrow else sz.y*.5-height*.45
	float_choices.position = Vector2(sz.x-outer-width,top)
	float_choices.size = Vector2(width,height)

func _float_option(label: String, callback: Callable, numbered: bool = true) -> void:
	var b := Button.new()
	var size := get_viewport().get_visible_rect().size
	if numbered and float_keys.size()<8:
		float_keys.append(callback)
		b.text = ("%d   %s" % [float_keys.size(),label]) if size.x>=720 else label
	else:
		b.text = label
	b.tooltip_text = label
	b.alignment = HORIZONTAL_ALIGNMENT_LEFT
	b.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
	b.custom_minimum_size.y = 42
	b.add_theme_font_size_override("font_size",16)
	b.add_theme_stylebox_override("normal",_float_style(Color("152a39e8"),Color("a8c7cd80"),17))
	b.add_theme_stylebox_override("hover",_float_style(Color("395361"),Color("edcf91"),17))
	b.add_theme_stylebox_override("focus",_float_style(Color(0,0,0,0),Color("f1d699"),17))
	b.add_theme_stylebox_override("pressed",_float_style(Color("465f66"),Color("f6dfa5"),17))
	b.pressed.connect(callback)
	float_list.add_child(b)

func _start(id: String, branch: String) -> void:
	if id == opened:
		actors[id].state.start(branch,host.j.lang)
		_render_float()

func _choose(id: String, index: int) -> void:
	if id != opened:
		return
	if actors[id].state.choose(index).is_empty():
		close()
	else:
		_render_float()

func key(event: InputEventKey) -> bool:
	if opened.is_empty() or event.alt_pressed or event.ctrl_pressed or event.meta_pressed:
		return false
	var k := event.keycode
	if k==KEY_ESCAPE:
		if event.pressed and not event.echo:
			close()
		return true
	var slot := int(k)-int(KEY_1)
	if slot<0 or slot>=8:
		slot = int(k)-int(KEY_KP_1)
	if slot>=0 and slot<8:
		if event.pressed and not event.echo and slot<float_keys.size():
			float_keys[slot].call()
		return true
	if (k==KEY_UP or k==KEY_DOWN) and event.pressed:
		var nodes:=float_list.get_children()
		if not nodes.is_empty():
			var i:=nodes.find(get_viewport().gui_get_focus_owner())
			var offset: int=1 if k==KEY_DOWN else -1
			nodes[posmod(i+offset,nodes.size())].grab_focus()
		return true
	return false

func engage(id: String) -> void:
	if not actors.has(id) or actors[id].view==null:
		return
	close()
	host.passage.cancel()
	host.keys.clear()
	host.world.orbit.clear()
	host.s.travel.stop()
	host.moving=false
	opened=id
	var cfg: Dictionary=actors[id].cfg
	if cfg.conversations.size()==1:
		_start(id,str(cfg.conversations[0].id))
	else:
		_render_float()

func _mark_active(id: String) -> void:
	var place: String=actors[id].cfg.place
	close()
	host.mark(place)

func _render_float() -> void:
	if not actors.has(opened):
		return
	var r: Dictionary=actors[opened]
	var id:=opened
	r.state.set_locale(host.j.lang)
	var line: Dictionary=r.state.current()
	float_keys.clear()
	for child in float_list.get_children():
		float_list.remove_child(child)
		child.queue_free()
	float_name.text=words(r.cfg.name)
	float_line.text=local("What would you like to ask?","想问点什么？") if line.is_empty() else line.say
	if line.is_empty():
		for b in r.cfg.conversations:
			_float_option(words(b.title),_start.bind(id,b.id))
	else:
		if r.bubble!=null:
			r.bubble.text=str(line.hint).left(88)
			r.bubble.visible=not r.bubble.text.is_empty()
		var sign:=str(line.conversation)+":"+str(line.node)
		if r.modifier!=null and sign!=last_line and not host.j.get("quiet",false):
			r.modifier.begin(line.gesture)
		last_line=sign
		for i in range(line.choices.size()):
			_float_option(line.choices[i],_choose.bind(id,i))
		if line.choices.is_empty():
			_float_option(local("Continue","继续"),close)
		if line.gesture=="guide":
			_float_option(local("Mark on map","在地图上标记"),_mark_active.bind(id),false)
	_float_option(local("End conversation","结束对话"),close,false)
	float_root.show()
	float_choices.scroll_vertical=0
	_layout_float()
	_layout_float.call_deferred()
	_focus_float.call_deferred()

func _focus_float() -> void:
	if float_root.is_visible_in_tree() and float_list.get_child_count()>0:
		var first:=float_list.get_child(0) as Control
		if first!=null and first.is_visible_in_tree():
			first.grab_focus()

func settings() -> void:
	host.line(local("Campus NPCs","校园 NPC"),25)
	host.line(local("Import a Director JSON file. Changes stay on this device.","导入 Director JSON，修改仅保存在本机。"))
	host.button(local("Import NPC JSON","导入 NPC JSON"),_pick_file)
	host.button(local("Back","返回"),host.back)
	if not status.is_empty():
		host.line(status)

func _pick_file() -> void:
	if picker == null:
		picker = FileDialog.new()
		picker.file_mode = FileDialog.FILE_MODE_OPEN_FILE
		picker.access = FileDialog.ACCESS_FILESYSTEM
		picker.add_filter("*.json","NPC JSON")
		picker.file_selected.connect(_import_file)
		host.add_child(picker)
	picker.popup_centered_ratio(.75)

func _import_file(path: String) -> void:
	var ok := import_data(read_json(path))
	status = local("NPC JSON imported.","已导入 NPC JSON。") if ok else local("Import rejected. Check the JSON, model IDs and walkable coordinates.","导入失败，请检查 JSON、模型 ID 和可行走坐标。")
	host.show_page("npc-settings",true)
