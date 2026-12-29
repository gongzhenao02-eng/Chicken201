extends Control
# Render the exact movement outline of this room, including columns and furniture.
var room
var here
var facing
var factor
var offset

func pin(pos,col):
    var p=offset+pos*factor
    draw_circle(p,7.9,Color("061322"))
    draw_circle(p,5.7,Color(col))

func _draw():
    if not is_instance_valid(room):return
    var line=PackedVector2Array()
    var bounds=Rect2(room.ring[0],Vector2.ZERO)
    for v in room.ring:bounds=bounds.expand(v)
    factor=minf((size.x-22.)/bounds.size.x,(size.y-22.)/bounds.size.y)
    offset=(size-bounds.size*factor)*.5-bounds.position*factor
    for v in room.ring:line.append(offset+v*factor)
    draw_colored_polygon(line,Color("36556d"))
    var prop=Color("152f45")
    for o in room.obstacles:
        var b=o.grow(-.19)
        draw_rect(Rect2(offset+b.position*factor,b.size*factor),prop)
    for c in room.disks:
        var center=offset+Vector2(c.x,c.y)*factor
        draw_circle(center,(c.z-.16)*factor,prop)
        draw_arc(center,(c.z-.26)*factor,0,TAU,30,Color("5c7892"),1.,true)
    if room.letter==3:
        for s in [-1,1]:
            for i in 14:
                draw_line(offset+Vector2(4.16*s,-4.71-i*.72)*factor,offset+Vector2(7.49*s,-4.71-i*.72)*factor,Color("7597a9"),1.)
    line.append(line[0])
    draw_polyline(line,Color("8daab9"),2.,true)
    draw_line(offset+Vector2(-1.3,0)*factor,offset+Vector2(1.3,0)*factor,Color("ffecca"),5.)
    pin(room.anchor,"ffbe55")
    pin(room.clerk,"eb9ae9")
    var p=offset+here*factor
    var a=Vector2.UP.rotated(-facing)
    var b=Vector2(-a.y,a.x)
    draw_colored_polygon(PackedVector2Array([p+a*11.,p-a*6.+b*6.,p-a*6.-b*6.]),Color("76ffff"))
