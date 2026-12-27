extends RefCounted

# A shared floor shell and one downward-facing ceiling. No rectangular slabs
# behind the actual outlines, so the outside of an angled wall stays in space.
func build(plan, ceiling:bool, material:ShaderMaterial):
    var surface = SurfaceTool.new()
    surface.begin(Mesh.PRIMITIVE_TRIANGLES)
    for i in plan.polygons.size():
        var rim = PackedVector2Array()
        for point in plan.polygons[i]:
            rim.append(Vector2(point[0],point[1]))
        var count = rim.size()
        var faces = Geometry2D.triangulate_polygon(rim)
        assert(not faces.is_empty(),"Invalid deck polygon "+str(i))
        var origin = Vector2(plan.cells[i][0],plan.cells[i][1])
        var lights = plan.lighting[i]
        var color = Color(lights[2] if ceiling else plan.plating[i])
        var theta = deg_to_rad(-lights[1])
        surface.set_uv2(Vector2(lights[0],0))
        for idx in faces:
            var pt = rim[idx]
            surface.set_uv((pt-origin).rotated(theta))
            surface.set_color(color)
            surface.set_normal(Vector3.DOWN if ceiling else Vector3.UP)
            surface.add_vertex(Vector3(pt.x,4.34 if ceiling else 0.0,pt.y))
        if ceiling:
            continue
        surface.set_normal(Vector3.DOWN)
        surface.set_color(color.darkened(0.5))
        for j in range(faces.size()-1,-1,-1):
            var pt = rim[faces[j]]
            surface.add_vertex(Vector3(pt.x,-0.366,pt.y))
        for j in count:
            var a = rim[j]
            var b = rim[(j+1)%count]
            var f = Vector3(a.x,0,a.y)
            var g = Vector3(b.x,0,b.y)
            var lip = Vector3.DOWN*0.366
            surface.set_normal(Vector3(b.y-a.y,0,a.x-b.x).normalized())
            for pt in [f,g+lip,g,g+lip,f,f+lip]:
                surface.add_vertex(pt)
    var result = MeshInstance3D.new()
    result.mesh = surface.commit()
    result.material_override = material
    result.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
    return result

static func thresholds(plan,parent):
    for gate in plan.get("gates",[]):
        var a = Vector2(gate[0][0],gate[0][1])
        var b = Vector2(gate[1][0],gate[1][1])
        var center = (a+b)*0.5
        var toward = (b-a).orthogonal().normalized()
        for i in [gate[2],gate[3]]:
            var cell = plan.cells[i]
            var polygon = PackedVector2Array()
            for point in plan.polygons[i]:
                polygon.append(Vector2(point[0],point[1]))
            var dir = toward if Geometry2D.is_point_in_polygon(center+toward*0.08,polygon) else -toward
            var pt = center-dir*0.65
            var mark = Label3D.new()
            mark.position = Vector3(pt.x,0.052,pt.y)
            mark.rotation = Vector3(-PI*0.5,atan2(-dir.x,-dir.y),0)
            mark.text = "%02d  %s  ↑" % [int(i)+1,cell[2]]
            mark.font_size = 50
            mark.pixel_size = minf(0.005,0.0028*(a.distance_to(b)-0.84))
            mark.modulate = Color(cell[4]).lerp(Color.WHITE,0.4)
            mark.outline_modulate = Color("0c1624")
            mark.outline_size = 10
            mark.visibility_range_end = 14.0
            mark.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
            parent.add_child(mark)

static func illuminate(lamp,plan,focus,dt,blackout):
    var rgb = Color(0,0,0,0)
    var spot = Vector3.ZERO
    var energy = 0.0
    var total = 0.0
    for i in plan.get("lighting",[]).size():
        var cell = plan.cells[i]
        var light = plan.lighting[i]
        var dist = Vector2(focus.x-cell[0],focus.z-cell[1]).length_squared()
        if dist>150:
            continue
        var weight = 1.0/pow(12+dist,3)
        spot+=Vector3(light[3],3.38,light[4])*weight
        rgb+=Color(light[5]).srgb_to_linear()*weight
        total+=weight
        energy+=light[6]*weight
    for strip in preload("res://deck_light.gd").gantries(plan):
        var dist = strip[0].distance_squared_to(Vector2(focus.x,focus.z))
        if dist>48:
            continue
        var weight = 0.38/pow(10+dist,3)
        spot+=Vector3(strip[0].x,3.38,strip[0].y)*weight
        rgb+=Color(strip[2]).srgb_to_linear()*weight
        total+=weight
        energy+=18*weight
    if total==0:
        lamp.light_energy=0
        return
    var snap = lamp.position.distance_to(spot/total)>5 or lamp.position.y==0
    var fraction = 1.0 if snap else 1.0-exp(-dt*10)
    lamp.position = lamp.position.lerp(spot/total,fraction)
    lamp.light_color = lamp.light_color.lerp((rgb/total).linear_to_srgb(),fraction)
    lamp.light_energy = (0.005 if blackout else 0.1)*energy/total
