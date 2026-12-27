# Godot headless. Use --path arcade-godot --script <absolute path> and set
# ARCADE_PACKS to the directory of the packed ship. The native AABB check is
# independent of the swept camera calculation in chase.gd.
extends SceneTree

func _initialize():
    run.call_deferred()

func run():
    var file = OS.get_environment("ARCADE_PACKS") + "/orbit.gz"
    var data = FileAccess.get_file_as_bytes(file).decompress_dynamic(2097152, FileAccess.COMPRESSION_GZIP)
    var pack = JSON.parse_string(data.get_string_from_utf8())
    if pack == null or not pack.scenes[0].has("routes") or pack.scenes[0].routes.is_empty():
        push_error("No route data in " + file)
        quit(1)
        return
    var boxes: Array[AABB] = []
    for wall in pack.scenes[0].bounds:
        var w = wall[2] + 0.3
        var d = wall[3] + 0.3
        boxes.append(AABB(Vector3(wall[0]-w/2, -1, wall[1]-d/2), Vector3(w, 12, d)))
    var cam = Camera3D.new()
    root.add_child(cam)
    for zoom in [0.8, 1.0, 1.34]:
        var count = 0
        var max_step = 0.0
        var distance = 0.0
        for route in pack.scenes[0].routes:
            var path = route.points.duplicate()
            for direction in [1, -1]:
                if direction == -1:
                    path.reverse()
                var rig = preload("res://chase.gd").new()
                for k in range(1, path.size()):
                    var a = Vector3(path[k-1][0], 0, path[k-1][1])
                    var b = Vector3(path[k][0], 0, path[k][1])
                    var frames = ceili(a.distance_to(b)*60/4.45)
                    var actor = {"speed":4.45, "yaw":atan2(a.x-b.x,a.z-b.z)}
                    var nearby: Array[AABB] = []
                    for box in boxes:
                        if box.grow(8).intersects_segment(a, b) != null:
                            nearby.append(box)
                    for j in frames:
                        var foot = a.lerp(b, float(j)/frames)
                        var prev = cam.position
                        rig.draw(cam, actor, {}, pack, foot, zoom, 1.0/60.0)
                        if k > 1 or j > 0:
                            max_step = maxf(max_step, prev.distance_to(cam.position))
                        distance += rig.reach
                        count += 1
                        for box in nearby:
                            if box.intersects_segment(foot, cam.position) != null:
                                push_error("Camera obstruction at %s, eye %s" % [foot,cam.position])
                                quit(1)
                                return
        print("zoom ",zoom," poses ",count," max step ",max_step," mean arm ",distance/count)
        if max_step >= 0.48:
            push_error("Excessive camera displacement")
            quit(1)
            return
    quit()
