extends Control

const SPAN = 82.0
var footprints = []
var expanded = false
var pack
var state
var player
var current
var route = []
var route_key = ""

func _ready():
    mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
    set_view(false)

func set_view(big):
    expanded = big
    size = Vector2(676,706) if big else Vector2(246,276)
    position = Vector2(382,94) if big else Vector2(1168,117)
    queue_redraw()

func _gui_input(event):
    if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT and event.pressed:
        set_view(not expanded)
        accept_event()

func refresh(game,s,me):
    visible = s.phase=="play" and not me.out and not me.waiting and me.has("x")
    if not visible:
        if expanded:
            set_view(false)
        return
    state = s
    if pack == null or pack.id != game.id or footprints.is_empty():
        pack = game
        footprints.clear()
        for poly in pack.scenes[0].polygons:
            var points = PackedVector2Array()
            for point in poly:
                points.append(Vector2(point[0],point[1]))
            footprints.append(points)
    player = me
    current = null
    for i in range(footprints.size()):
        if Geometry2D.is_point_in_polygon(Vector2(me.x,me.z),footprints[i]):
            current = pack.scenes[0].cells[i]
            break
    var scene = pack.scenes[0]
    var start = scene.cells.find(current)
    if scene.has("nav") and start>=0 and s.alarm>=0:
        var room_id = start
        var best = INF
        for i in scene.nav.points.size():
            var node = scene.nav.points[i]
            if node.find(room_id,2)<0:
                continue
            var distance_sq = Vector2(node[0]-me.x,node[1]-me.z).length_squared()
            if distance_sq<best:
                best = distance_sq
                start = i
    var key = str([current,start,s.alarm])
    if key!=route_key:
        route_key = key
        route = repair_path(start)
    queue_redraw()

func repair_path(start):
    if current==null or state.alarm<0:
        return []
    if pack.scenes[0].has("nav"):
        var nav = pack.scenes[0].nav
        var line = []
        while start!=state.alarm and line.size()<nav.points.size():
            line.append(nav.points[start])
            start = int(nav.next[start][int(state.alarm)])
        line.append(nav.points[start])
        return line
    var paths = [[current]]
    var seen = [current]
    while not paths.is_empty():
        var path = paths.pop_front()
        var cell = path.back()
        if cell[3]==state.alarm:
            return path
        for dest in pack.scenes[0].cells:
            if dest not in seen and abs(dest[0]-cell[0])+abs(dest[1]-cell[1])==10:
                seen.append(dest)
                paths.append(path+[dest])
    return []

func at(x,z):
    return Vector2.ONE*size.x*0.5+Vector2(x,z)*(size.x-16)/SPAN

func caption(pos,title,px,tint,width):
    draw_string(ThemeDB.fallback_font,pos+Vector2(-width/2,px*0.34),title,HORIZONTAL_ALIGNMENT_CENTER,width,px,tint)

func _draw():
    if not player or not visible:
        return
    var scale_unit = (size.x-16)/SPAN
    var font = ThemeDB.fallback_font
    draw_rect(Rect2(Vector2.ZERO,size),Color("0a1c33f9"))
    for n in range(-35,36,5):
        draw_line(at(n,-38),at(n,38),Color("1d3750"))
        draw_line(at(-38,n),at(38,n),Color("1d3750"))
    if current!=null:
        caption(at(-25,-33),current[2],19 if expanded else 12,Color("ffe77a"),24*scale_unit)
    caption(at(27,-31),"▲ 北",16 if expanded else 11,Color("95c4e6"),17*scale_unit)
    for x in [-20,0,20]:
        var glow = Color("71dfff" if x<0 else "ff91a3" if x>0 else "ba97ff")
        for k in [-1,0,1]:
            draw_line(at(x+k*1.3,37.27),at(x+k*1.3,38.58 if k else 39.15),glow,scale_unit*0.85)
    var scene = pack.scenes[0]
    for i in range(footprints.size()):
        var cell = scene.cells[i]
        var points = PackedVector2Array()
        for point in footprints[i]:
            points.append(at(point.x,point.y))
        var tint = Color("a52a49") if cell[3]>=0 and cell[3]==state.alarm else Color(Color(scene.plating[i]),0.67)
        draw_colored_polygon(points,tint)
        if cell==current:
            points.append(points[0])
            draw_polyline(points,Color("ffe864"),1.08*scale_unit,true)
    if expanded and scene.has("steelwork"):
        for index in range(int(scene.steelwork),scene.bounds.size()):
            var item = scene.bounds[index]
            var footprint = Vector2(item[2],item[3])*scale_unit
            draw_rect(Rect2(at(item[0],item[1])-footprint/2,footprint),Color("081b2f92"))
    for wall in scene.segments:
        draw_line(at(wall[0],wall[1]),at(wall[2],wall[3]),Color("9bbed4"),scale_unit*wall[4],true)
    for i in range(1,route.size()):
        var a = route[i-1]
        var b = route[i]
        draw_dashed_line(at(a[0],a[1]),at(b[0],b[1]),Color("ff9875"),scale_unit*0.41,scale_unit*0.79)
    for cell in pack.scenes[0].cells:
        var id = cell[3]
        var mid = at(cell[0],cell[1])
        if expanded or id>=0:
            var name_px = 13 if expanded else 11
            var title = cell[2] if expanded else cell[5]
            caption(mid-Vector2(0,scale_unit*1.72 if id>=0 else 0),title,name_px,Color("f1fbff" if id>=0 else "bfdaec"),scale_unit*9)
        if id>=0:
            var spot = mid+Vector2(0,scale_unit*2)
            if id==state.alarm or id in state.tasks:
                caption(spot,"!" if id==state.alarm else "✓",22 if expanded else 12,Color("ffdbc0" if id==state.alarm else "71ffd2"),scale_unit*8)
            else:
                draw_circle(spot,scale_unit*(0.72 if expanded else 1.04),Color(cell[4]))
    var pin = at(player.x,player.z)
    var arrow = PackedVector2Array()
    for v in [Vector2(0,-11),Vector2(9,9),Vector2(0,5),Vector2(-9,9)]:
        arrow.append(pin+v.rotated(-player.yaw)*(1.2 if expanded else 0.78))
    draw_colored_polygon(arrow,Color("ffed28"))
    arrow.append(arrow[0])
    draw_polyline(arrow,Color("171420"),1.5,true)
    draw_string(font,Vector2(0,size.y-11),"舱图 · G 收起" if expanded else "舱图 · 点击放大 G",HORIZONTAL_ALIGNMENT_CENTER,size.x,15,Color("d1e9ff"))
