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
        ["01-West", [-339.0, 1.72, -32.0], [-317.0, 5.0, -35.0], 48.0],
        ["02-Arrival", [-316.0, 1.72, -12.0], [-272.0, 4.72, -13.0], 44.0],
        ["03-Bank", [-251.0, 2.06, -95.0], [-289.0, 4.7, -50.0], 46.0],
        ["04-North", [-281.0, 1.62, -79.0], [-295.0, 4.54, -50.43], 48.0],
        ["05-Guest", [-299.0, 2.2, 11.0], [-263.0, 5.7, -7.0], 52.0],
        ["06-Dock", [-211.1, 2.19, -19.63], [-245.0, 5.95, -15.7], 44.0],
        ["07-East", [-206.0, 2.64, -9.0], [-242.0, 6.0, -9.0], 43.0],
        ["08-Lake", [-176.0, 3.1, -4.0], [-242.0, 7.0, 8.0], 49.0],
        ["09-South", [-166.0, 1.68, 68.5], [-186.2, 4.9, 68.7], 48.0],
        ["10-AB", [-135.0, 1.72, 23.9], [-104.0, 5.42, 25.0], 44.0],
        ["11-Plaza", [-141.0, 1.65, -7.0], [-105.0, 4.0, 26.0], 50.0],
        ["12-Wall", [-173.0, 1.67, -82.0], [-138.0, 4.1, -51.0], 47.0],
        ["13-Trees", [-151.5, 1.61, 71.0], [-108.0, 4.2, 31.0], 51.0],
        ["14-Arch", [-183.0, 2.2, -19.55], [-150.0, 4.05, -35.0], 45.0],
        ["15-Ridge", [-265.0, 75.0, -6.0], [-264.0, 0.0, -9.0], 87.0],
        ["16-Map", [-124.0, 72.0, -4.0], [-123.0, 0.0, -5.0], 91.0],
        ["17-Quay", [-284.0, 1.68, -24.0], [-291.0, 4.4, -26.4], 56.0],
        ["18-Grove", [-145.4, 1.7, 25.45], [-112.0, 4.2, -13.0], 56.0],
        ["19-Side", [-255.0, 1.84, -18.8], [-265.0, 6.44, -36.0], 55.0],
        ["20-Hotel", [-326.0, 1.71, -52.0], [-314.0, 4.61, -41.0], 53.0],
        ["21-Lobby", [-295.61, 1.67, -3.4], [-270.71, 5.13, -6.25], 48.0],
        ["22-Fountain", [-334.0, 1.77, -1.0], [-270.0, 6.0, -7.4], 43.0],
        ["23-Quay", [-225.0, 2.04, -21.5], [-245.6, 5.68, -15.1], 47.0],
        ["24-Pool", [-121.0, 1.66, 66.0], [-110.65, 3.86, 43.0], 50.0],
        ["25-Steps", [-125.0, 1.69, 14.7], [-110.2, 4.77, 25.0], 52.0],
        ["26-Road", [-332.4, 1.66, -25.0], [-342.59, 2.43, -67.1], 51.0],
        ["27-Avenue", [185.0, 1.62, -231.8], [156.0, 2.62, -233.5], 49.0],
        ["28-Curve", [70.0, 1.74, 173.45], [89.01, 2.36, 155.1], 50.0],
        ["29-Bywater", [-309.0, 1.61, 108.0], [-315.0, 1.78, 71.0], 45.0],
        ["30-Stadium", [383.4, 1.68, -83.0], [381.0, 1.32, -145.0], 45.0],
        ["31-Lane", [-101.0, 1.7, -156.0], [-57.0, 2.3, -158.1], 47.0],
        ["32-Front", [-149.0, 1.59, -21.0], [-121.0, 4.16, -20.0], 52.0],
        ["33-Motor", [-331.0, 1.64, -53.0], [-304.0, 3.49, -48.0], 45.0],
        ["34-Westside", [-287.3, 1.69, 40.0], [-268.0, 4.64, 9.0], 46.0],
        ["35-Turn", [377.8, 1.75, -216.0], [367.0, 2.0, -230.0], 50.0],
        ["36-Drive", [31.0, 1.7, 175.12], [65.0, 1.11, 173.5], 48.0],
        ["37-Loop", [390.61, 1.58, -87.0], [390.24, 1.63, -129.0], 49.0],
        ["38-Bend", [84.0, 1.69, 158.0], [57.0, 1.77, 171.36], 50.0],
        ["39-Arrival", [-301.0, 1.63, -6.25], [-270.7, 6.23, -6.25], 39.0],
        ["40-Canopy", [-321.65, 1.71, -59.0], [-288.0, 3.45, -55.0], 50.0],
        ["41-Water", [-115.91, 1.75, 40.77], [-110.85, 2.71, 50.1], 54.0],
        ["42-Bays", [-142.66, 1.73, 46.0], [-109.9, 6.8, 26.0], 44.0],
        ["43-Forecourt", [-305.36, 1.73, -21.0], [-270.7, 5.56, -6.25], 40.0],
        ["44-Night-night", [-126.0, 1.68, 26.0], [-109.6, 4.53, 23.0], 48.0],
        ["45-Gate", [-236.9, 1.75, -19.58], [-245.6, 3.82, -15.1], 56.0],
        ["46-Court", [-125.67, 1.69, -3.23], [-142.8, 5.0, -24.0], 54.0],
        ["47-Terrace", [-281.0, 1.7, -11.0], [-271.0, 3.55, -6.25], 51.0],
        ["48-Road", [390.52, 1.61, -154.0], [391.0, 1.0, -173.0], 45.0],
        ["49-Canal", [-316.3, 1.71, -59.13], [-302.0, 2.0, -59.0], 58.0],
        ["50-Service", [-291.9, 1.66, -68.0], [-291.5, 4.38, -50.88], 47.0],
        ["51-Entry", [-283.0, 1.68, -5.98], [-270.78, 3.9, -6.42], 52.0],
        ["52-Street", [-110.0, 1.68, -156.61], [-61.53, 1.1, -156.73], 48.0],
        ["53-Stripe", [390.64, 1.68, -78.0], [390.0, 1.98, -110.0], 52.0],
        ["54-Quay", [-229.0, 1.9, -21.41], [-244.92, 6.0, -15.17], 50.0],
        ["55-Gate", [-138.0, 1.74, -4.0], [-114.0, 4.4, -7.5], 53.0]
    ]
    for row in spots:
        if args.size()>1 and args[1]!="" and not args[1].split(",").has(row[0]):continue
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
