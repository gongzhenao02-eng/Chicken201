extends RefCounted
var speed = 0.0

var yaw = 0.0
var pitch = 0.0
var manual = 0.0
var started = false
var reach = 0.0
var last_eye = Vector3.ZERO
var focus = Vector3.ZERO
var sample_position = Vector3.ZERO
var nearby_walls = []

func drag(delta):
    yaw -= delta.x*0.006
    pitch = clampf(pitch+delta.y*0.009,-0.63,2.65)
    manual = 1.75

var action = 0.0

func wall_distance(bounds,foot,axis,distance,spread=0.0):
    # X, Z and the arm normal separate the swept camera segment from a wall.
    # The preview sweep expands its clearance by spread metres per metre of arm.
    var ax = absf(axis.x)
    var az = absf(axis.z)
    var hit = distance
    for wall in bounds:
        var u = wall[0]-foot.x
        var v = wall[1]-foot.z
        var a = wall[2]*0.5+0.16
        var b = wall[3]*0.5+0.16
        var gx = absf(u)-a
        var gz = absf(v)-b
        if gx>(ax+spread)*hit or gz>(az+spread)*hit:
            continue
        var gap = absf(u*axis.z-v*axis.x)-a*az-b*ax
        if gap>(ax+az)*spread*hit:
            continue
        var reach_x = (ax if u*axis.x>0 else 0.0)+spread
        var reach_z = (az if v*axis.z>0 else 0.0)+spread
        if gx>hit*reach_x or gz>hit*reach_z:
            continue
        var entry = maxf(gx/reach_x if gx>0 else 0.0,gz/reach_z if gz>0 else 0.0)
        hit = minf(hit,maxf(entry,gap/((ax+az)*spread) if gap>0 else 0.0))
    return hit

func draw(cam,me,s,pack,foot,zoom,dt):
    var goal = me.get("yaw",0.0)
    manual = maxf(0,manual-dt)
    var reset_arm = not started or focus.distance_to(foot)>4
    var factor = clampf(zoom,0.8,1.34)
    if reset_arm:
        focus = foot
        yaw = goal
    if manual<=0:
        var diff = goal-yaw
        var turn = 3.4*dt/maxf(1.0,factor)
        yaw += clampf(atan2(sin(diff),cos(diff))*(1-exp(-5.8*dt)),-turn,turn)
        pitch = lerpf(pitch,0,1-exp(-5*dt))
    focus = focus.lerp(foot,1-exp(-14*dt))
    var back = Vector3(sin(yaw),0,cos(yaw))
    var side = Vector3(back.z,0,-back.x)
    speed = 0.0 if reset_arm else lerpf(speed,minf(1,me.get("speed",0)/4.45),1-exp(-dt*6))
    var distance = (4.54+0.26*speed)*factor
    # Maximum arm and preview margin fit within 8 m plus 3 m of player motion.
    if reset_arm or absf(foot.x-sample_position.x)>3 or absf(foot.z-sample_position.z)>3:
        sample_position = foot
        nearby_walls.clear()
        for wall in pack.scenes[0].get("bounds",pack.scenes[0].walls):
            if absf(wall[0]-foot.x)<=11+wall[2]*0.5 and absf(wall[1]-foot.z)<=11+wall[3]*0.5:
                nearby_walls.append(wall)
    action = 0.0 if reset_arm else lerpf(action,1 if s.get("console",false) else 0,1-exp(-6*dt))
    var offset = 0.72+0.34*action
    var trail = clampf((focus-foot).dot(back),-0.22,0.22)
    var depth = distance*(1-0.093*action)+trail
    var arm = back*depth+side*offset
    var length = arm.length()
    var preview = wall_distance(nearby_walls,foot,arm/length,length,0.13)
    var safe = maxf(0,wall_distance(nearby_walls,foot,arm/length,length+0.06)-0.06)
    var limit = 0.0 if reset_arm else minf(length,reach-10*dt)
    # Round the inside of a bend by retracting on the old sight line. Validate
    # that line from the new foot position before using it, even for one frame.
    if manual<=0 and safe<limit:
        var axis = last_eye-foot
        axis.y = 0.0
        if axis.length_squared()>0.0025:
            axis = axis.normalized()
            var clear = wall_distance(nearby_walls,foot,axis,limit+0.06)-0.06
            if clear>safe:
                safe = clear
                arm = axis*length
                back = Vector3(axis.x*depth-axis.z*offset,0,axis.z*depth+axis.x*offset)/length
                side = Vector3(back.z,0,-back.x)
                yaw = atan2(back.x,back.z)
    var eased = preview if reset_arm else lerpf(reach,preview,1-exp(-dt*(10 if preview<reach else 5)))
    reach = minf(safe,maxf(limit,eased))
    var k = reach/length
    var lift = 1-smoothstep(0.05,0.9,k)
    var up = 3.37*factor+pitch+1.42*lift
    cam.position = foot+arm*k+Vector3.UP*up
    last_eye = cam.position
    cam.look_at(foot-back*(1.19+0.31*speed-0.58*lift)+Vector3.UP*0.92+side*offset*k)
    started = true
