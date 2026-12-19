extends SceneTree
func _initialize():
	call_deferred("_check")

func _check():
	var campus = load("res://campus.tscn").instantiate()
	root.add_child(campus)
	await process_frame
	if campus.s == null:
		campus.select_language("en",false)
		await process_frame
	var d = campus.npc_director
	var ok: bool = d != null and d.actors.size() == 26
	if not ok:
		quit(1)
		return
	campus.resume()
	var id := "director:guide-south-gate"
	var actor: Dictionary = d.actors[id]
	var p: Vector2 = d._map(actor.pos,"campus")
	campus.s.x = p.x
	campus.s.y = p.y
	d.tick(.1,false)
	ok = ok and actor.view != null and actor.anim != null and d.nearby() == id
	campus.near=id
	campus.keys[KEY_W]=true
	campus.action("interact")
	ok = ok and d.opened==id and not campus.panel.visible and d.float_root.visible
	ok = ok and actor.state.current().get("node")=="hello" and campus.keys.is_empty()
	var key := InputEventKey.new()
	key.pressed=true
	key.keycode=KEY_2
	campus._input(key)
	ok = ok and actor.state.current().get("node")=="route" and d.float_root.visible and not campus.panel.visible
	key.keycode=KEY_W
	campus._unhandled_input(key)
	campus.travel_action(0)
	campus._physics_process(1.0/60.0)
	ok = ok and campus.keys.is_empty() and campus.s.travel.queued==0 and Vector2(campus.s.x,campus.s.y).is_equal_approx(p)
	key.keycode=KEY_ESCAPE
	campus._input(key)
	ok = ok and d.opened.is_empty() and not d.float_root.visible
	campus.action("interact")
	d.float_list.get_child(0).pressed.emit()
	ok = ok and actor.state.current().get("node")=="about" and not campus.panel.visible
	d.close()
	key.keycode=KEY_W
	campus._unhandled_input(key)
	campus._physics_process(1.0/60.0)
	ok = ok and campus.keys.has(KEY_W) and not Vector2(campus.s.x,campus.s.y).is_equal_approx(p)
	print("Floating native NPC HUD: prompt, choices, lock, escape, click and resume: ",ok)
	quit(0 if ok else 1)
