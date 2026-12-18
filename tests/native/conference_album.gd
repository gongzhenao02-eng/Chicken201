# Recreate both views from the same station. Supply an empty absolute
# output path after -- and optionally a comma-separated list of names.
extends SceneTree
var game
func _initialize():run.call_deferred()
func shot(label,eye,aim,fov):
    var grade="low" if label.begins_with("eco") else "high"
    var walking=label.begins_with("play") or label.begins_with("eco")
    var hud=label.contains("hud")
    var x=aim.x
    var z=aim.z
    var gap=eye-aim
    var yaw=atan2(gap.x,gap.z)
    var angle=asin(gap.y/gap.length())
    var s=game.s
    var world=game.world
    game.j.view=4
    game.j.zoom=1.
    game.j.quiet=false
    game.hide_hud=not hud
    world.sight=null
    s.scene="campus"
    var anchor=s.data.anchor
    s.x=anchor[0]+(x-anchor[2])*s.data.meterScale
    s.y=anchor[1]+(z-anchor[3])*s.data.meterScale
    s.travel.reset()
    s.prefs.mode="gold" if label.ends_with("gold") else ("night" if label.ends_with("night") else "neutral")
    s.prefs.season="autumn" if label.contains("autumn") else ("winter" if label.contains("winter") else ("spring" if label.contains("spring") else "summer"))
    s.prefs.weather="drizzle" if label.contains("rain") else "clear"
    s.prefs.quality=grade
    game.climate.mix(0.)
    var o=world.orbit
    o.yaw=yaw
    o.goal=yaw
    o.tilt=angle-.255
    o.pitch=o.tilt
    game._process(.015)
    if not hud:
        game.hud.hide()
        game.caption.hide()
        game.ui.hide()
    world.phase=12.57
    world.focus=s.world(s.x,s.y)+Vector3.UP*(world.actor.ground(x,z)+1.42)
    world.actor.yaw=yaw+PI
    if not walking:
        world.sight={"bed":"path","light":s.prefs.mode,"aim":aim,"yaw":yaw,"angle":angle,"reach":gap.length(),"fov":fov,"season":-1,"overview":false}
    world.draw_world(0.,false)
    await process_frame
    await RenderingServer.frame_post_draw
    var result=[]
    for _frame in 1:
        world.draw_world(0.,false)
        await process_frame
        await RenderingServer.frame_post_draw
        result.append([root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME),root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME),root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_OBJECTS_IN_FRAME)])
    var img=root.get_texture().get_image()
    if img==null or img.is_empty():
        push_error("No rendered image")
        quit(1)
        return
    if img.save_png(OS.get_cmdline_user_args()[0]+"/"+label+"-"+grade+".png")!=OK:
        push_error("Capture failed")
        quit(1)
        return
    print("DKUBENCH ",JSON.stringify([label,grade,s.clear(s.x,s.y),result,img.get_width(),img.get_height(),str(world.camera.position),root.scaling_3d_scale]))
func run():
    var args=OS.get_cmdline_user_args()
    if args.is_empty() or not args[0].is_absolute_path() or DirAccess.make_dir_recursive_absolute(args[0])!=OK:
        push_error("Pass an output directory after --")
        quit(1)
        return
    if DirAccess.get_files_at(args[0]).size()>0:
        push_error("Use an empty output directory for captures")
        quit(1)
        return
    game=load("res://campus.tscn").instantiate()
    root.add_child(game)
    await process_frame
    if game.chooser:game.select_language("zh",false)
    game.resume()
    game.set_process(false)
    game.set_physics_process(false)
    game.climate.mix(0.)
    game.j.avatar="01-qinghe"
    print("RENDERER ",RenderingServer.get_video_adapter_name())
    var spots=[
        ["01-East", [-157.2, 1.68, 70.8], [-186.2, 6.27, 70.52], 46],
        ["02-West", [-336.2, 1.63, -38], [-317.4, 4.25, -34.96], 47],
        ["03-Reception", [-175.3, 1.64, 67.7], [-186.18, 3.08, 70.62], 44],
        ["04-Wings", [-154.1, 2.8, 42.6], [-191, 6.55, 64], 35],
        ["05-Gallery", [-208, 1.72, 27], [-211, 6.4, 54.18], 42],
        ["06-River", [-212.4, 1.62, 16], [-242, 6.1, 10.5], 43],
        ["07-Terrace", [-229, 1.74, -6.1], [-239, 4.11, 28.2], 35],
        ["08-Grove", [-286, 2.03, -79], [-292.9, 6.4, -50.5], 41],
        ["09-Canal", [-201, 2.3, 102], [-215, 4.8, 83.5], 46],
        ["10-Axis", [-149, 19, 3], [-224, 2, 28], 52],
        ["11-Dusk-gold", [-166.6, 1.72, 76.63], [-186, 5.6, 69.8], 46],
        ["12-Bridge", [-221, 1.65, -15.52], [-203, 2.3, -15.8], 46],
        ["13-Academic", [-115.87, 1.68, 19.84], [-103.87, 3.49, 21.84], 48],
        ["14-Pool", [-58.32, 1.68, -14.9], [-72.32, 3.84, -20.9], 48],
        ["15-Innovation", [-156.55, 1.68, 169.38], [-149.55, 4.87, 149.38], 48],
        ["16-Mirror", [-140.2, 1.68, 98.25], [-148.2, 4.53, 116.25], 48],
        ["17-Terracotta", [-210.35, 1.68, 134.79], [-199.35, 3.32, 133.79], 48],
        ["18-Institute", [-8.69, 1.68, 168.08], [-11.69, 4.18, 152.08], 48],
        ["19-Lab", [44.25, 1.68, 137.23], [25.25, 4.7, 128.23], 48],
        ["20-Library", [142.08, 1.68, 47.88], [121.08, 5.04, 51.88], 48],
        ["21-Services", [-98.72, 1.68, -154.56], [-99.72, 3.67, -167.56], 48],
        ["22-Utility", [-43.03, 1.68, -178.44], [-31.03, 3.49, -181.44], 48],
        ["23-Faculty", [-348.91, 1.68, -79.52], [-344.91, 3.49, -91.52], 48],
        ["24-Hall", [-164.98, 1.68, -75.15], [-170.98, 4.7, -94.15], 48],
        ["25-Graduate", [-9.17, 1.68, -45.26], [-5.17, 4.87, -65.26], 48],
        ["26-H", [81.65, 1.68, -233.39], [86.65, 4.7, -214.39], 48],
        ["27-G", [145.62, 1.68, -147.86], [135.62, 3.15, -151.86], 48],
        ["28-D", [209.5, 1.68, -242.39], [205.5, 4.53, -224.39], 48],
        ["29-C", [276.58, 1.68, -158.19], [264.58, 3.49, -164.19], 48],
        ["30-F", [18.03, 1.68, -117.79], [31.03, 3.67, -120.79], 48],
        ["31-E", [93.97, 1.68, -49.7], [88.97, 4.01, -64.7], 48],
        ["32-B", [275.0, 1.68, -137.18], [263.0, 3.49, -133.18], 48],
        ["33-A", [206.01, 1.68, -59.77], [209.01, 3.84, -73.77], 48],
        ["34-Commons", [81.57, 1.68, 1.85], [75.57, 4.01, -13.15], 48],
        ["35-Community", [175.28, 1.68, 5.48], [179.28, 4.18, -10.52], 48],
        ["36-Administration", [235.38, 1.68, 101.05], [228.38, 4.35, 84.05], 48],
        ["37-Visitor", [220.41, 1.68, 153.23], [217.41, 4.35, 136.23], 48],
        ["38-StaffE", [319.87, 1.68, 92.98], [313.87, 3.32, 81.98], 48],
        ["39-StaffF", [315.09, 1.68, 10.81], [320.09, 3.84, 24.81], 48],
        ["40-StaffB", [257.36, 1.68, 140.53], [270.36, 3.67, 137.53], 48],
        ["41-StaffA", [388.22, 1.68, 135.43], [374.22, 3.84, 138.43], 48],
        ["42-StaffB2", [307.26, 1.68, 90.32], [301.26, 4.18, 106.32], 48],
        ["43-StaffC", [339.07, 1.68, 90.37], [342.07, 3.32, 101.37], 48],
        ["44-Sports", [332.41, 1.68, 9.01], [339.41, 4.7, -9.99], 48],
        ["45-Dome", [-240.0, 1.68, 185.33], [-237.0, 3.49, 173.33], 48],
        ["46-Pavilion", [-200.35, 1.68, -35.49], [-197.35, 3.67, -22.49], 48],
        ["47-Lantern-night", [-168.2, 1.68, 74.58], [-186.2, 4.53, 70.58], 48],
        ["48-StaffD", [346.3, 1.68, 94.31], [348, 3.21, 83.108], 46],
        ["49-LibraryWest", [16, 1.68, 48], [41, 6, 53], 41],
        ["50-Waterside-gold", [-205, 1.87, 22.4], [-241.3, 6.1, 6.47], 38],
        ["51-Threshold", [-230.31, 1.64, 5.46], [-240.7, 4.76, 7.66], 58],
        ["52-Walk", [-180.12, 1.68, 80.46], [-185, 3.142, 65.06], 61],
        ["53-WestDoor", [-325.15, 1.66, -32.71], [-317.52, 2.735, -35.138], 43],
        ["54-Arcade", [-228, 2.25, 12.3], [-200, 2.2, -15.78], 38],
        ["55-PoolEnd", [-62, 1.7, 88], [-74, 6.5, 68.6], 50],
        ["56-LongPool", [-55.5, 1.58, 40.2], [-71.52, 4.0, 24.2], 48],
        ["57-IBDeck", [-117, 4.32, 95.6], [-148.8, 6.56, 117.4], 44],
        ["58-Court", [180, 4.3, 16], [147, 6, -19], 39],
        ["59-Stand", [307, 10, -99], [366, 3.4, -142], 32],
        ["60-Track", [351, 1.64, -139], [369, 3.8, -160], 44],
        ["61-North", [146, 1.8, -232], [186, 4.25, -228], 44],
        ["62-Courtyard", [144, 1.69, -136], [143, 4.03, -98], 44],
        ["63-Creek", [-342.72, 1.71, 95], [-326.7, 1.41, 98.37], 45],
        ["64-Avenue", [-237, 1.67, 141], [-237, 1.94, 171], 35],
        ["65-SouthGate", [188, 9, 217], [165, 7, 142], 39],
        ["66-GraduateWest", [-49, 1.71, -69.1], [-35.5, 4.61, -75.2], 46],
        ["67-WestLab", [-49.2, 1.75, 95.73], [-32, 3.57, 99.15], 48],
        ["68-HalfLight-rain", [-176.54, 2.14, 55.45], [-185.91, 4.49, 70.2], 47],
        ["69-Side", [-211.45, 1.66, 45.33], [-211.5, 3.26, 54.18], 53],
        ["70-Atria", [-101.86, 1.56, 113.27], [-149, 2.71, 114.35], 43],
        ["71-Pier", [-212, 1.64, -58.51], [-201, 2.16, -13.8], 44],
        ["72-AdWest", [177, 4.4, 70], [220, 8, 53], 42]
    ]
    for row in spots:
        if args.size()>1 and args[1]!="" and not args[1].split(",").has(row[0]):continue
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
