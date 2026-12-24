extends SceneTree
var g
func _initialize():
    call_deferred("go")
func find(key):
    for b in g.list.find_children("*","Button",true,false):
        if b.get_meta("action","")==key:return b
    return null
func click(key):
    var b=find(key)
    assert(b,key)
    b.pressed.emit()
    assert(g.present==key,key)
func go():
    root.size=Vector2i(1200,760)
    g=load("res://campus.tscn").instantiate()
    root.add_child(g)
    if not g.initialized:g.select_language("zh",false)
    assert(g.initialized)
    g.j.music=false
    assert(g.data.hub91.groups.size()>=9 and g.data.hub91.trails.size()>=14)
    g.resume()
    for lang in ["zh","en"]:
        if g.j.lang!=lang:g.action("language")
        g.show_page("resources")
        await process_frame
        await process_frame
        print("hub ",lang," ",find("hub91:groups").get_global_rect()," ",find("hub91:trails").get_global_rect())
        assert(find("study") and find("clubs") and find("resource:library"))
        click("hub91:trails")
        click("hub91:trails:room")
        assert(find("resource:library-hours").text.begins_with("01"))
        click("resource:library-hours")
        for b in g.list.find_children("*","Button",true,false):
            if b.text==g.text("star"):
                b.pressed.emit()
                break
        assert("resource:library-hours" in g.j.saved)
        g.back()
        assert(g.present=="hub91:trails:room")
        g.back()
        g.back()
        click("hub91:saved")
        click("resource:library-hours")
        g.back()
        g.back()
        click("hub91:groups")
        click("hub91:groups:library")
        click("resource:floor-plan")
        g.back()
        g.back()
        g.back()
        click("place:library")
        click("hub91:related:place:library")
        click("resource:library")
        g.show_page("place:food-pickup-locker")
        click("hub91:related:place:food-pickup-locker")
        click("resource:dining")
        g.show_page("npc:academic_1")
        click("hub91:related:npc:academic_1")
        click("resource:tutoring")
        g.show_page("resources")
        var box=g.list.find_children("*","LineEdit",true,false)[0]
        g.reuse(box,"LIB 1001")
        assert(find("resource:floor-plan"))
        g.reuse(box,"ab-1087")
        assert(find("resource:official-campus-map"))
        assert(not find("resource:floor-plan"))
        g.reuse(box,"")
        g.resume()
        await process_frame
    print("RESOURCE HUB PASS")
    quit()
