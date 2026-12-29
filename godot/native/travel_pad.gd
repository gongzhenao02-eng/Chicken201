extends RefCounted
# Keep the thumb on the travel stick when another finger taps an action.
var controls: Array[Button]=[]
var last_lang=""
var last_view=-1
var previous_size:=Vector2.ZERO
var previous_left=false
var remaining=-1
var ready_fraction:=1.
var airborne:=false

func install(hud,action):
    for i in 3:
        var b=Button.new()
        b.name=["Jump","Dash","Lens"][i]
        b.auto_translate_mode=Node.AUTO_TRANSLATE_MODE_DISABLED
        b.focus_mode=Control.FOCUS_NONE
        b.size=Vector2.ONE*[78,68,54][i]
        hud.style(b,int(b.size.x*.5),"168afa" if i==0 else hud.GLASS)
        b.add_theme_font_size_override("font_size",13 if i!=2 else 11)
        b.icon=hud.icon(["jump","dash","lens"][i],["ffffff","5de2b7","80c9ff"][i],[31,28,22][i])
        b.icon_alignment=HORIZONTAL_ALIGNMENT_CENTER
        b.vertical_icon_alignment=VERTICAL_ALIGNMENT_TOP
        b.add_theme_constant_override("v_separation",2)
        hud.add_child(b)
        controls.append(b)
        b.draw.connect(draw.bind(i))
        # Actual touches use hit() before GUI dispatch, so synthesized mouse
        # presses must not fire a second action.
        b.gui_input.connect(mouse.bind(i,action))

func mouse(e,i,action):
    if e is InputEventMouseButton and e.device!=InputEvent.DEVICE_ID_EMULATION and e.pressed and e.button_index==MOUSE_BUTTON_LEFT:
        action.call(i)

func hit(e):
    if e is InputEventScreenTouch and e.pressed and not e.canceled:
        for i in controls.size():
            var b=controls[i]
            if b.is_visible_in_tree() and b.get_global_rect().has_point(e.position):return i
    return -1

func sync(world,j,t,left):
    var size=controls[0].get_viewport_rect().size
    var changed=last_lang!=j.lang or last_view!=j.view
    if changed:
        last_lang=j.lang
        last_view=j.view
        var labels=["跳跃","冲刺","俯视" if j.view==4 else "跟随"] if j.lang=="zh" else ["Jump","Dash","Above" if j.view==4 else "Follow"]
        for i in controls.size():
            var b=controls[i]
            b.text=labels[i]
            b.tooltip_text=b.text+" · "+["Space","C","T"][i]
            b.accessibility_name=b.tooltip_text
    for b in controls:b.visible=not world.closeup
    if previous_size!=size or previous_left!=left:
        previous_size=size
        previous_left=left
        controls[0].position=Vector2(26 if left else size.x-104,size.y-102)
        controls[1].position=Vector2(119 if left else size.x-187,size.y-94)
        controls[2].position=world.orbit.compass.position+Vector2(0,64)
        var hud=controls[0].get_parent()
        hud.pace.position=Vector2(206 if left else size.x-311,size.y-82)
        hud.buttons[7].position.x=77. if left else size.x-191
    if remaining!=t.cooldown:
        remaining=t.cooldown
        ready_fraction=1.-float(remaining)/t.config.cooldown
        controls[1].queue_redraw()
    if airborne!=(t.vertical!=0):
        airborne=t.vertical!=0
        controls[0].queue_redraw()

func draw(i):
    if i==2:return
    var b=controls[i]
    var center=b.size*.5
    if i==1:
        b.draw_arc(center,36.,-PI*.5,-PI*.5+TAU*ready_fraction,64,Color("5de2b7"),3.,true)
    elif airborne:b.draw_circle(center,40.,Color("ffdf9c"),false,3.,true)
