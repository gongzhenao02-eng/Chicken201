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
    game.j.quiet=label in ["Mochi","Pepper","Socks","Snow"]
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
    var spots=[["CCT", [131, 2.7, -50], [112, 2.75, -34], 61], ["East", [127, 1.6, -32], [119, 1.92, -23], 58], ["West", [121, 2.2, -29], [130, 1.5, -22], 53], ["Pass", [123, 5.6, -53], [125, 0.4, -21], 57], ["Pond", [-272.7, 2.57, -65.5], [-282, 0.79, -73.4], 55], ["Lace", [-283, 1.48, -77.8], [-282, 0.66, -71.7], 47], ["Dorm", [-190, 2.2, -114], [-211, 2.37, -119], 58], ["Hall", [-215.2, 2.23, -110], [-214.7, 4.35, -122], 57], ["HallSide", [-218, 1.8, -117], [-170, 3.1, -116], 58], ["Bikes", [-195, 1.7, -115.6], [-166, 2.7, -120], 50], ["Green", [-53, 3.25, -28], [-25, 1.2, -32], 51], ["Fair", [-51, 17, -5], [-27, 0, -34], 58], ["Cross", [-45, 1.85, -16], [-32, 1.6, -32], 61], ["DormSky", [-222, 49, -73], [-211, 0, -120], 57], ["CCTSky", [134, 47, -8], [126, 0, -35], 53], ["Aisle", [-26.09, 2.15, -54.2], [-26.09, 1.893, -32], 63], ["Birds", [-28.45, 2.05, -27], [-20.93, 1.791, -26], 53], ["Volley", [-24.83, 1.77, -45.62], [-31.5, 1.847, -47.66], 46], ["Arcade", [-25.6, 5.88, -56.6], [-26, 1.574, -33.648], 53], ["Garage", [-190, 1.55, -116.85], [-185.65, 1.31, -110.53], 51], ["Rescue", [-27.3, 1.74, -33.36], [-20.9, 1.668, -34.2], 49], ["Melody", [-24.75, 1.638, -28], [-31, 1.804, -27.37], 54], ["Reading", [-196, 1.76, -115.5], [-214, 2.57, -118.52], 61], ["Hive", [119.42, 1.75, -39.64], [110.03, 1.412, -39.6], 59], ["WestGate", [126.83, 1.94, -24.68], [119.36, 1.613, -23.96], 44], ["Under", [124.8, 1.795, -32.6], [124.1, 2.87, -22.134], 61], ["Mirror", [-274.35, 1.883, -67.33], [-282.34, 0.695, -72.668], 52], ["Rh", [-212.85, 1.98, -108.476], [-213.33, 4.418, -122], 48], ["DormView", [-204.13, 1.771, -113.84], [-215, 2.758, -121.39], 56], ["FairView", [-34, 10.9, -63], [-25.44, 1.06, -35], 55], ["Gate", [-26.199, 1.81, -59.31], [-26.1, 2.222, -42], 46], ["Road", [-26.007, 1.582, -49.79], [-26.125, 2.017, -33], 66], ["Roadgold", [-26.998, 1.601, -49.887], [-25.91, 1.73, -32.8], 65], ["Stage", [-27.78, 3.77, -30.22], [-21, 1.463, -35.96], 58], ["Rest", [-18.7, 1.67, -34.77], [-14.85, 1.36, -27.39], 52], ["Water", [-174.532, 1.14, -81.116], [-175.099, 0.144, -77.3], 38], ["PondBird", [-244.718, 1.683, -41.02], [-238.29, 0.594, -42.3], 41], ["Wings", [-170.42, 1.097, -80.645], [-175, 0.294, -77.537], 38], ["Lamp", [-33.742, 1.76, -9.682], [-31.2, 1.919, -15.234], 59], ["CCTWalk", [124.792, 2.694, -49.016], [110.847, 1.717, -37.784], 51], ["Strip", [142.722, 2.259, -56.222], [145.981, 2.803, -45.944], 51], ["Axle", [-194.44, 1.776, -114.655], [-192.17, 1.261, -110.345], 54], ["Shelter", [-111.841, 0.724, 169.52], [-109.55, 0.563, 166.86], 39], ["Mochi", [-112.03, 0.691, 168.186], [-112.91, 0.325, 166.43], 39], ["Socks", [268.3, 0.611, 14.229], [266.82, 0.341, 13.432], 39], ["Snow", [142.533, 0.674, -192.918], [141.95, 0.331, -194.67], 35], ["Pepper", [79.43, 0.593, 81.098], [78.46, 0.324, 79.28], 36], ["Field", [308.76, 3.267, -182.63], [316.2, 1.618, -191.07], 53], ["Library", [103.096, 1.601, 82.435], [103.872, 1.182, 76.91], 47], ["playhudClub", [-26.194, 2.18, -54.437], [-26.194, 1.37, -48.54], 56], ["playhudHall", [-213.15, 2.32, -110], [-213.15, 1.42, -115.54], 56], ["playhudGate", [124.92, 2.603, -52.68], [120.938, 1.34, -46], 53], ["ClubVolley", [-25.91, 1.78, -46.45], [-31.23, 1.98, -47.71], 50], ["ClubAstro", [-25.91, 1.78, -41.901], [-31.23, 1.98, -43.161], 50], ["ClubKunqu", [-25.91, 1.78, -37.352000000000004], [-31.23, 1.98, -38.612], 50], ["ClubBakery", [-25.91, 1.78, -32.803000000000004], [-31.23, 1.98, -34.063], 50], ["ClubPiano", [-25.91, 1.78, -28.253999999999998], [-31.23, 1.98, -29.514], 50], ["ClubGuitar", [-25.91, 1.78, -23.705], [-31.23, 1.98, -24.965], 50], ["ClubSkate", [-25.91, 1.78, -19.155999999999995], [-31.23, 1.98, -20.415999999999997], 50], ["ClubRacket", [-26.27, 1.78, -48.97], [-20.95, 1.98, -47.71], 50], ["ClubTabletop", [-26.27, 1.78, -44.421], [-20.95, 1.98, -43.161], 50], ["ClubCode", [-26.27, 1.78, -39.872], [-20.95, 1.98, -38.612], 50], ["ClubPaws", [-26.27, 1.78, -35.323], [-20.95, 1.98, -34.063], 50], ["ClubArt", [-26.27, 1.78, -30.774], [-20.95, 1.98, -29.514], 50], ["ClubWildlife", [-26.27, 1.78, -26.225], [-20.95, 2.22, -24.965], 55], ["ClubRun", [-26.27, 1.78, -21.676], [-20.95, 1.98, -20.415999999999997], 50], ["Repair", [-192.97, 1.127, -113.13], [-193.17, 1.043, -110.371], 55]]
    # Lighting checks at pedestrian height. Opt in to avoid changing the
    # original V55 album, which is also used for fixed-angle comparisons.
    if args.size()>1 and args[1]!="":
        spots.append_array([
            ["Gate58",[166.1,9,246],[166,5,169],48],
            ["School58",[176.9,3.5,200.9],[165.3,2.45,175],52],
            ["Tower58gold",[185,5.25,157],[165.8,10.3,144.9],65],
            ["Spire58gold",[189,6.85,166],[163.8,13.4,144.7],57],
            ["South58gold",[179.5,3.2,206.5],[163.3,9.7,168.9],48],
            ["Arch58",[167,2.18,155],[166.1,2.32,143.5],65],
            ["Observatory58",[-227,2.6,179],[-237,1.65,170.8],53],
            ["Observatory58gold",[-248,4.8,158.3],[-237,2.5,170.8],46],
            ["Gate58night",[166.7,4.94,208.7],[165.0,6.68,167],56],
            ["Courtyardgold",[-196,1.76,-115.5],[-214,2.57,-118.52],58],
            ["Poolautumngold",[-275.8,1.83,-64.6],[-282.33,1.76,-72.99],60],
            ["Laneautumn",[-236.95,1.47,116.82],[-237,2.45,142.05],58],
            ["Lanewinter",[-236.95,1.47,116.82],[-237,2.45,142.05],58],
            ["Lanespring",[-236.95,1.47,116.82],[-237,2.45,142.05],58],
            ["CCTrain",[124.792,2.694,-49.016],[117.65,1.87,-44.7],52],
            ["Fairnight",[-33.742,1.76,-9.682],[-31.2,1.919,-15.234],59],
            ["ecoLane",[-236.95,1.47,116.82],[-237,2.45,142.05],58]
        ])
    for row in spots:
        if args.size()>1 and args[1]!="" and not args[1].split(",").has(row[0]):continue
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
