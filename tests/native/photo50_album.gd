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
        ["04-North", [-281.0, 1.62, -79.0], [-295.0, 4.54, -50.43], 48.0],
        ["06-Dock", [-211.1, 2.19, -19.63], [-245.0, 5.95, -15.7], 44.0],
        ["10-AB", [-135.0, 1.72, 23.9], [-104.0, 5.42, 25.0], 44.0],
        ["18-Grove", [-145.4, 1.7, 25.45], [-112.0, 4.2, -13.0], 56.0],
        ["22-Fountain", [-334.0, 1.77, -1.0], [-270.0, 6.0, -7.4], 43.0],
        ["26-Road", [-332.4, 1.66, -25.0], [-342.59, 2.43, -67.1], 51.0],
        ["28-Curve", [70.0, 1.74, 173.45], [89.01, 2.36, 155.1], 50.0],
        ["31-Lane", [-101.0, 1.7, -156.0], [-57.0, 2.3, -158.1], 47.0],
        ["37-Loop", [390.61, 1.58, -87.0], [390.24, 1.63, -129.0], 49.0],
        ["39-Arrival", [-301.0, 1.63, -6.25], [-270.7, 6.23, -6.25], 39.0],
        ["41-Water", [-115.91, 1.75, 40.77], [-110.85, 2.71, 50.1], 54.0],
        ["43-Forecourt", [-305.36, 1.73, -21.0], [-270.7, 5.56, -6.25], 40.0],
        ["44-Night-night", [-126.0, 1.68, 26.0], [-109.6, 4.53, 23.0], 48.0],
        ["45-Gate", [-236.9, 1.75, -19.58], [-245.6, 3.82, -15.1], 56.0],
        ["49-Canal", [-316.3, 1.71, -59.13], [-302.0, 2.0, -59.0], 58.0],
        ["50-Service", [-291.9, 1.66, -68.0], [-291.5, 4.38, -50.88], 47.0],
        ["54-Quay", [-229.0, 1.9, -21.41], [-244.92, 6.0, -15.17], 50.0],
        ["56-Arc", [-323.3, 1.68, -10.51], [-309.2, 2.23, -11.09], 53.0],
        ["57-WestDoor", [-280.71, 1.67, -8.55], [-271.36, 2.23, -6.08], 43.0],
        ["58-Sill", [-118.4, 1.63, 48.97], [-110.8, 4.22, 48.91], 64.0],
        ["59-Reflection", [-114.86, 1.59, 35.14], [-112.96, 1.09, 42.51], 56.0],
        ["60-Portal", [-119.65, 1.66, 18.81], [-109.35, 2.79, 22.83], 45.0],
        ["61-NorthWalk", [-287.9, 1.61, -59.18], [-278.0, 1.4, -58.71], 57.0],
        ["63-Quay", [-234.4, 1.67, -21.11], [-245.6, 3.7, -14.52], 44.0],
        ["64-Arcade", [-127.2, 1.67, 36.22], [-110.64, 6.19, 55.88], 51.0],
        ["65-Screen", [-136.0, 1.68, 9.0], [-118.6, 4.34, -14.64], 51.0],
        ["68-Ripple", [-114.97, 1.54, 44.55], [-111.09, 1.01, 39.57], 55.0],
        ["69-Table", [-138.0, 1.62, 2.31], [-129.67, 1.82, 5.62], 47.0],
        ["71-Rail", [-319.19, 1.56, -15.73], [-313.01, 1.58, -11.1], 52.0],
        ["73-Edge", [-116.65, 1.63, 33.68], [-111.91, 1.84, 46.3], 51.0],
        ["75-Seats", [-125.28, 1.64, -4.39], [-133.0, 1.66, 6.4], 43.0],
        ["76-Walk", [-314.29, 1.69, -59.24], [-296.33, 1.37, -58.47], 53.0],
        ["79-Road", [-331.11, 1.57, -37.16], [-345.12, 1.48, -64.73], 47.0],
        ["85-West", [167.0, 1.66, -233.34], [139.0, 1.72, -233.51], 50.0],
        ["87-Tunnel", [354.51, 1.69, -139.83], [366.24, 2.63, -140.12], 46.0],
        ["88-Dugout", [355.59, 1.56, -116.46], [362.51, 1.77, -115.96], 41.0],
        ["89-Striped", [194.0, 1.65, -180.0], [204.0, 4.61, -201.66], 51.0],
        ["90-Red", [206.21, 1.71, -187.9], [210.84, 6.32, -202.58], 52.0],
        ["93-Gallery", [-112.0, 1.63, 113.12], [-125.42, 1.99, 115.01], 56.0],
        ["94-Dome", [-237.0, 1.62, 148.0], [-237.0, 2.12, 170.8], 36.0],
        ["95-Stands", [367.15, 4.58, -145.76], [372.22, 4.27, -151.45], 55.0],
        ["97-Eave", [-127.2, 1.68, 113.21], [-134.22, 2.36, 116.43], 47.0],
        ["98-Athletic", [338.0, 1.64, 0.64], [339.41, 2.23, -9.99], 46.0],
        ["101-East", [-157.2, 1.68, 70.8], [-186.2, 6.27, 70.52], 46.0],
        ["102-West", [-336.2, 1.63, -38.0], [-317.4, 4.25, -34.96], 47.0],
        ["103-Reception", [-175.3, 1.64, 67.7], [-186.18, 3.08, 70.62], 44.0],
        ["104-Wings", [-154.1, 2.8, 42.6], [-191.0, 6.55, 64.0], 35.0],
        ["105-Gallery", [-208.0, 1.72, 27.0], [-211.0, 6.4, 54.18], 42.0],
        ["106-River", [-212.4, 1.62, 16.0], [-242.0, 6.1, 10.5], 43.0],
        ["107-Terrace", [-229.0, 1.74, -6.1], [-239.0, 4.11, 28.2], 35.0],
        ["108-Grove", [-286.0, 2.03, -79.0], [-292.9, 6.4, -50.5], 41.0],
        ["109-Canal", [-201.0, 2.3, 102.0], [-215.0, 4.8, 83.5], 46.0],
        ["110-Axis", [-149.0, 19.0, 3.0], [-224.0, 2.0, 28.0], 52.0],
        ["111-Dusk-gold", [-166.6, 1.72, 76.63], [-186.0, 5.6, 69.8], 46.0],
        ["112-Bridge", [-221.0, 1.65, -15.52], [-203.0, 2.3, -15.8], 46.0],
        ["113-Academic", [-115.87, 1.68, 19.84], [-103.87, 3.49, 21.84], 48.0],
        ["114-Pool", [-58.32, 1.68, -14.9], [-72.32, 3.84, -20.9], 48.0],
        ["115-Innovation", [-156.55, 1.68, 169.38], [-149.55, 4.87, 149.38], 48.0],
        ["116-Mirror", [-140.2, 1.68, 98.25], [-148.2, 4.53, 116.25], 48.0],
        ["117-Terracotta", [-210.35, 1.68, 134.79], [-199.35, 3.32, 133.79], 48.0],
        ["118-Institute", [-8.69, 1.68, 168.08], [-11.69, 4.18, 152.08], 48.0],
        ["119-Lab", [44.25, 1.68, 137.23], [25.25, 4.7, 128.23], 48.0],
        ["120-Library", [142.08, 1.68, 47.88], [121.08, 5.04, 51.88], 48.0],
        ["121-Services", [-98.72, 1.68, -154.56], [-99.72, 3.67, -167.56], 48.0],
        ["122-Utility", [-43.03, 1.68, -178.44], [-31.03, 3.49, -181.44], 48.0],
        ["123-Faculty", [-348.91, 1.68, -79.52], [-344.91, 3.49, -91.52], 48.0],
        ["124-Hall", [-164.98, 1.68, -75.15], [-170.98, 4.7, -94.15], 48.0],
        ["125-Graduate", [-9.17, 1.68, -45.26], [-5.17, 4.87, -65.26], 48.0],
        ["126-H", [81.65, 1.68, -233.39], [86.65, 4.7, -214.39], 48.0],
        ["127-G", [145.62, 1.68, -147.86], [135.62, 3.15, -151.86], 48.0],
        ["128-D", [209.5, 1.68, -242.39], [205.5, 4.53, -224.39], 48.0],
        ["129-C", [276.58, 1.68, -158.19], [264.58, 3.49, -164.19], 48.0],
        ["130-F", [18.03, 1.68, -117.79], [31.03, 3.67, -120.79], 48.0],
        ["131-E", [93.97, 1.68, -49.7], [88.97, 4.01, -64.7], 48.0],
        ["132-B", [275.0, 1.68, -137.18], [263.0, 3.49, -133.18], 48.0],
        ["133-A", [206.01, 1.68, -59.77], [209.01, 3.84, -73.77], 48.0],
        ["134-Commons", [81.57, 1.68, 1.85], [75.57, 4.01, -13.15], 48.0],
        ["135-Community", [175.28, 1.68, 5.48], [179.28, 4.18, -10.52], 48.0],
        ["136-Administration", [235.38, 1.68, 101.05], [228.38, 4.35, 84.05], 48.0],
        ["137-Visitor", [220.41, 1.68, 153.23], [217.41, 4.35, 136.23], 48.0],
        ["138-StaffE", [319.87, 1.68, 92.98], [313.87, 3.32, 81.98], 48.0],
        ["139-StaffF", [315.09, 1.68, 10.81], [320.09, 3.84, 24.81], 48.0],
        ["140-StaffB", [257.36, 1.68, 140.53], [270.36, 3.67, 137.53], 48.0],
        ["141-StaffA", [388.22, 1.68, 135.43], [374.22, 3.84, 138.43], 48.0],
        ["142-StaffB2", [307.26, 1.68, 90.32], [301.26, 4.18, 106.32], 48.0],
        ["143-StaffC", [339.07, 1.68, 90.37], [342.07, 3.32, 101.37], 48.0],
        ["144-Sports", [332.41, 1.68, 9.01], [339.41, 4.7, -9.99], 48.0],
        ["145-Dome", [-240.0, 1.68, 185.33], [-237.0, 3.49, 173.33], 48.0],
        ["146-Pavilion", [-200.35, 1.68, -35.49], [-197.35, 3.67, -22.49], 48.0],
        ["147-Lantern-night", [-168.2, 1.68, 74.58], [-186.2, 4.53, 70.58], 48.0],
        ["148-StaffD", [346.3, 1.68, 94.31], [348.0, 3.21, 83.108], 46.0],
        ["149-LibraryWest", [16.0, 1.68, 48.0], [41.0, 6.0, 53.0], 41.0],
        ["150-Waterside-gold", [-205.0, 1.87, 22.4], [-241.3, 6.1, 6.47], 38.0],
        ["151-Threshold", [-230.31, 1.64, 5.46], [-240.7, 4.76, 7.66], 58.0],
        ["152-Walk", [-180.12, 1.68, 80.46], [-185.0, 3.142, 65.06], 61.0],
        ["153-WestDoor", [-325.15, 1.66, -32.71], [-317.52, 2.735, -35.138], 43.0],
        ["154-Arcade", [-228.0, 2.25, 12.3], [-200.0, 2.2, -15.78], 38.0],
        ["155-PoolEnd", [-62.0, 1.7, 88.0], [-74.0, 6.5, 68.6], 50.0],
        ["156-LongPool", [-55.5, 1.58, 40.2], [-71.52, 4.0, 24.2], 48.0],
        ["157-IBDeck", [-117.0, 4.32, 95.6], [-148.8, 6.56, 117.4], 44.0],
        ["158-Court", [180.0, 4.3, 16.0], [147.0, 6.0, -19.0], 39.0],
        ["159-Stand", [307.0, 10.0, -99.0], [366.0, 3.4, -142.0], 32.0],
        ["160-Track", [351.0, 1.64, -139.0], [369.0, 3.8, -160.0], 44.0],
        ["161-North", [146.0, 1.8, -232.0], [186.0, 4.25, -228.0], 44.0],
        ["162-Courtyard", [144.0, 1.69, -136.0], [143.0, 4.03, -98.0], 44.0],
        ["163-Creek", [-342.72, 1.71, 95.0], [-326.7, 1.41, 98.37], 45.0],
        ["164-Avenue", [-237.0, 1.67, 141.0], [-237.0, 1.94, 171.0], 35.0],
        ["165-SouthGate", [188.0, 9.0, 217.0], [165.0, 7.0, 142.0], 39.0],
        ["166-GraduateWest", [-49.0, 1.71, -69.1], [-35.5, 4.61, -75.2], 46.0],
        ["167-WestLab", [-49.2, 1.75, 95.73], [-32.0, 3.57, 99.15], 48.0],
        ["168-HalfLight-rain", [-176.54, 2.14, 55.45], [-185.91, 4.49, 70.2], 47.0],
        ["169-Side", [-211.45, 1.66, 45.33], [-211.5, 3.26, 54.18], 53.0],
        ["170-Atria", [-101.86, 1.56, 113.27], [-149.0, 2.71, 114.35], 43.0],
        ["171-Pier", [-212.0, 1.64, -58.51], [-201.0, 2.16, -13.8], 44.0],
        ["172-AdWest", [177.0, 4.4, 70.0], [220.0, 8.0, 53.0], 42.0]
    ]
    for row in spots:
        if args.size()>1 and args[1]!="" and not args[1].split(",").has(row[0]):continue
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
