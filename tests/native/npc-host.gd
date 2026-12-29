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
	if campus.npc_director == null:
		push_error("NPC Director did not initialize.")
		quit(1)
		return
	var d = campus.npc_director
	var ok: bool = d.actors.size() == 26
	var id := "director:guide-south-gate"
	if not d.actors.has(id):
		quit(1)
		return
	var actor: Dictionary = d.actors[id]
	var p: Vector2 = d._map(actor.pos,"campus")
	campus.s.x = p.x
	campus.s.y = p.y
	d.tick(.1,false)
	ok = ok and actor.view != null and actor.anim != null
	if actor.anim != null:
		ok = ok and actor.anim.get_animation_list().size() >= 7 and actor.clip == "idle"
	ok = ok and d.nearby() == id
	campus.show_page(id)
	d._start(id,"campus-help")
	ok = ok and actor.state.current().get("node") == "hello"
	d._choose(id,1)
	ok = ok and actor.state.current().get("node") == "route"
	campus.resume()
	ok = ok and d.opened == ""
	var bad := {"version":2,"npc":{"id":"bad","place":"place:south-gate","cast":"NOT-IN-CAST","name":{"en":"Unknown"}}}
	ok = ok and not d.import_data(bad,false)
	print("NPC native host, actual model+clips, dialogue open/branch/close: ",ok)
	quit(0 if ok else 1)
