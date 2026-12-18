extends SceneTree
var game
func _initialize():run.call_deferred()
func shot(label,eye,aim,fov):
    var grade="high"
    var save=true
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
    game.hide_hud=true
    s.scene="campus"
    var anchor=s.data.anchor
    s.x=anchor[0]+(x-anchor[2])*s.data.meterScale
    s.y=anchor[1]+(z-anchor[3])*s.data.meterScale
    s.travel.reset()
    s.prefs.mode="neutral"
    s.prefs.season="summer"
    s.prefs.weather="clear"
    s.prefs.quality=grade
    game.climate.mix(0.)
    var o=world.orbit
    o.yaw=yaw
    o.goal=yaw
    o.tilt=angle-.255
    o.pitch=o.tilt
    game._process(.015)
    game.hud.hide()
    game.caption.hide()
    game.ui.hide()
    world.phase=12.57
    world.focus=s.world(s.x,s.y)+Vector3.UP*(world.actor.ground(x,z)+1.42)
    world.actor.yaw=yaw+PI
    world.sight={"bed":"path","light":"neutral","aim":aim,"yaw":yaw,"angle":angle,"reach":gap.length(),"fov":fov,"season":3 if label=="winter" else 0,"overview":false}
    world.draw_world(0.,false)
    await process_frame
    await RenderingServer.frame_post_draw
    var result=[]
    for i in 1:
        world.draw_world(0.,false)
        await process_frame
        await RenderingServer.frame_post_draw
        result.append([root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_DRAW_CALLS_IN_FRAME),root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_PRIMITIVES_IN_FRAME),root.get_render_info(Viewport.RENDER_INFO_TYPE_VISIBLE,Viewport.RENDER_INFO_OBJECTS_IN_FRAME)])
    var img=root.get_texture().get_image()
    if save and img.save_png(OS.get_cmdline_user_args()[0]+"/"+label+"-"+grade+".png")!=OK:
        push_error("Capture failed")
        quit(1)
        return
    print("DKUBENCH ",JSON.stringify([label,grade,s.clear(s.x,s.y),result,img.get_width(),img.get_height(),str(world.camera.position),root.scaling_3d_scale]))
func run():
    var args=OS.get_cmdline_user_args()
    if args.size()!=1 or not args[0].is_absolute_path() or DirAccess.make_dir_recursive_absolute(args[0])!=OK:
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
        ["hill",[-237.,1.65,153.5],[-237.,1.65,170.7],40.],
        ["avenue",[-236.7,1.68,124.],[-237.,.27,145.],43.],
        ["tables",[-144.22,1.54,34.6],[-149.4,1.28,38.65],36.],
        ["sills",[-124.8,2.43,88.9],[-125.9,.44,98.86],45.],
        ["arcade",[-114.2,1.65,114.4],[-125.,1.43,112.72],58.],
        ["grove",[-211.1,1.93,-39.3],[-211.4,1.33,-52.25],48.],
        ["standside",[359.6,1.4,-153.],[369.,2.02,-165.7],48.],
        ["fold",[384.1,1.72,-146.53],[378.52,2.36,-159.3],51.],
        ["stair",[365.4,1.71,-203.7],[367.65,1.64,-197.15],48.],
        ["bikes",[188.4,1.65,-233.2],[185.4,1.28,-226.4],45.],
        ["bench",[301.6,1.68,-.59],[296.2,.73,-4.68],47.],
        ["blades",[308.,1.65,-57.],[303.,10.,-46.49],64.],
        ["red",[196.,1.66,-178.],[205.61,6.5,-185.8],58.],
        ["curve",[383.,1.63,-59.5],[382.,.8,-77.45],50.],
        ["lawn",[35.17,1.53,-87.55],[29.3,.71,-81.8],49.],
        ["stone",[33.,1.6,-64.3],[28.,.15,-68.2],52.],
        ["hydrant",[271.6,1.63,-112.],[266.25,.97,-109.94],46.],
        ["cover",[272.2,1.64,-176.],[266.46,1.01,-182.],42.],
        ["gate",[205.45,1.68,-142.9],[205.5,2.55,-151.33],48.],
        ["sign",[-56.,1.76,-19.],[-64.6,1.,-20.45],46.],
        ["rise",[-235.,1.77,157.3],[-237.56,1.13,166.15],45.],
        ["front",[339.,1.85,-168.],[370.,3.8,-163.],32.],
        ["street",[148.22,1.7,-214.],[148.9,1.,-229.],44.],
        ["upper",[375.74,7.32,-179.],[354.,1.46,-166.7],48.],
        ["winter",[-237.,1.6,136.],[-237.,.89,157.],47.],
        ["entrance",[184.,1.7,-231.75],[190.1,2.5,-226.],51.],
        ["cross",[-211.5,1.65,-17.],[-211.3,1.04,-35.],46.]]
    for row in spots:
        await shot(row[0],vec(row[1]),vec(row[2]),row[3])
    quit()

func vec(p):
    return Vector3(p[0],p[1],p[2])
