extends RefCounted

var data: Dictionary
var interactables={}
var views=[]
var grids: Dictionary
var sites=null
var travel
var doors := {}
var gallery_gate:Callable
var scene := "campus"
var x: float
var y: float
var return_via={}
var lock := ""
var last := ""
var portal := false
var peers={}
var prefs={}
var hide_peers=false
var stroll=false
var running=false
var facing := Vector2.DOWN

func _init(pack: Dictionary, masks: Dictionary):
    data = pack
    travel=preload("res://travel.gd").new(pack)
    grids = masks
    views=data.get("moments",{}).values()
    for t in data.targets.values():
        if t.kind in ["NPC","CAT","POINT","SEAT","CLUB","FACILITY"] and t.has("scene"):
            if not interactables.has(t.scene):interactables[t.scene]=[]
            interactables[t.scene].append(t)
    x = data.spawn.x
    y = data.spawn.y
    for door in data.doors:
        doors[door.id] = door

func world(px: float, py: float, area := scene) -> Vector3:
    var a = data.anchor
    var k = data.meterScale
    if area == "campus":
        return Vector3((px-a[0])/k+a[2],0,(py-a[1])/k+a[3])
    return Vector3(px/k,0,py/k)

func clear(px: float, py: float, area := scene, network := false) -> bool:
    if not data.scenes.has(area) or not is_finite(px+py):
        return false
    var m = data.scenes[area]
    if px<0 or py<0 or px>m.w-1 or py>m.h-1:
        return false
    if area=="campus" and (px>data.bounds[0] or py>data.bounds[1]):
        return false
    var i := int(floor(py+0.5))*int(m.w)+int(floor(px+0.5))
    var mask=sites.original if network and sites and area=="campus" else grids[area]
    return bool(mask[i>>3] & (1<<(i&7)))

func nearest() -> String:
    var best := ""
    var distance := INF
    for t in interactables.get(scene,[]):
        if t.get("silent",false) and not t.has("live"):
            continue
        var p=t.get("live",t)
        var r:float=(p.x-x)*(p.x-x)+(p.y-y)*(p.y-y)
        var limit=data.motion.cat if t.kind=="CAT" else data.motion.reach
        if t.kind=="CAT" and r<=limit*limit:
            var accessible=true
            for f in [.2,.4,.6,.8]:
                if not clear(lerpf(x,p.x,f),lerpf(y,p.y,f)):accessible=false
            if not accessible:continue
        if r<distance and r<=limit*limit:
            distance=r
            best=t.id
    for m in views:
        if m.scene!=scene:
            continue
        var r:float=(m.x-x)*(m.x-x)+(m.y-y)*(m.y-y)
        if r<distance and r<=m.radius*m.radius:
            distance=r
            best=m.id
    if scene=="campus":
        var reach=pow(1.95*data.meterScale,2)
        for stall in data.get("commons55",{}).get("clubs",[]):
            var ds=(stall.x-x)*(stall.x-x)+(stall.y-y)*(stall.y-y)
            if ds<reach:
                best=stall.id
                reach=ds
    return best

# Keep probes in pack coordinates, using the same threshold and width as
# walking. Retired doors are never in a scene's active list.
var exit_via={}

func reachable_door():
    if travel.vertical!=0. or not clear(x,y):return {}
    var outside=scene=="campus"
    var best={}
    var nearest_distance=INF
    for id in data.scenes[scene].doors:
        var d=doors[id]
        var p=d.trigger if outside else d.inside
        var u=x-p.x
        var v=y-p.y
        if absf(u)>4.4 or absf(v)>4.4:continue
        var depth=(u*d.dx+v*d.dy)*(1 if outside else -1)
        if outside and depth< -data.motion.plane:continue
        if absf(u*d.dy-v*d.dx)>d.width*.5:continue
        # Faculty doors 24 and 31 overlap. Give both the actual threshold
        # and the mapped landing a vote, as on the web client.
        var distance=u*u+v*v
        if outside:distance=minf(distance,(x-d.outside.x)**2+(y-d.outside.y)**2)
        if distance>=nearest_distance or not open_path(p):continue
        nearest_distance=distance
        best={"id":id,"via":{}}
    if outside:
        for alt in data.get("commons55",{}).get("passages",[]):
            var u=x-alt.x
            var v=y-alt.y
            var depth=u*alt.nx+v*alt.nz
            if depth< -data.motion.plane or depth>4.4 or absf(v*alt.nx-u*alt.nz)>alt.half:continue
            if u*u+v*v<nearest_distance and open_path(alt):
                nearest_distance=u*u+v*v
                best={"id":alt.id,"via":alt}
    return best

func open_path(p):
    # Prevent button presses across walls or sealed spaces.
    for i in range(1,7):
        if not clear(lerpf(x,p.x,i/6.),lerpf(y,p.y,i/6.)):return false
    return true

func cross_door(door,via={},online=false):
    var outside=scene=="campus"
    var dest=door.inside if outside else door.outside
    var to=door.scene if outside else "campus"
    var returning=not online and not outside and return_via.get("id")==door.id
    if returning:dest=return_via.point
    if not clear(dest.x,dest.y,to,online):return ""
    if outside and gallery_gate.is_valid() and gallery_gate.call(door.id,online):
        lock=door.id
        return ""
    exit_via=return_via if returning else {}
    return_via=via
    x=dest.x
    y=dest.y
    scene=to
    lock=door.id
    last=door.id
    return door.id

func step(ax: float, ay: float, run := false, rate:=0., network:=false, assist:=false) -> String:
    var c = data.motion
    var length := sqrt(ax*ax+ay*ay)
    if length==0:
        return ""
    facing=Vector2(ax/length,ay/length)
    running=run
    var speed = (data.meterScale*data.cast.gaits["run" if run else "walk"] if stroll else (c.run if run else c.walk))/c.hz
    if rate:speed=rate/c.hz
    var n := ceili(speed/c.substep)
    var dx = ax*speed/maxf(1,length)/n
    var dy = ay*speed/maxf(1,length)/n
    var outside := scene=="campus"
    # Guided walks suppress portals but follow the local landmark mask.
    var online := network and not assist
    for i in range(n):
        if outside and not network and not assist:
            for alt in data.get("commons55",{}).get("passages",[]):
                var du=x-alt.x
                var dv=y-alt.y
                var depth=du*alt.nx+dv*alt.nz
                if depth<0 or depth+dx*alt.nx+dy*alt.nz>=0 or absf(dv*alt.nx-du*alt.nz)>alt.half:continue
                return cross_door(doors[alt.id],alt)
        for id in data.scenes[scene].doors:
            var door=doors[id]
            var p=door.trigger if outside else door.inside
            var u=x-p.x
            var v=y-p.y
            if id==lock:
                if u*u+v*v>=c.release*c.release:
                    lock=""
                elif network:
                    continue
                # Solo landings sit on the navigable side of the plane.
                # Only a fresh crossing toward the door can go back.
            if absf(u)>5 or absf(v)>5:
                continue
            var side=1 if outside else -1
            var a=(u*door.dx+v*door.dy)*side
            var b=(dx*door.dx+dy*door.dy)*side
            if a<=-c.plane or a+b> -c.plane or b>=0:
                continue
            var f=(-c.plane-a)/b
            var cx=u+dx*f
            var cy=v+dy*f
            if absf(cx*door.dy-cy*door.dx)>door.width/2 or not clear(p.x+cx,p.y+cy,scene,online):
                continue
            if assist:return ""
            return cross_door(door,{},online)
        if clear(x+dx,y,scene,online) and (not rate or travel.can_step(x+dx,y,scene)):
            x+=dx
        if clear(x,y+dy,scene,online) and (not rate or travel.can_step(x,y+dy,scene)):
            y+=dy
        if outside and not network:
            var p=data.targets["point:south-gate-space"]
            var radii=data.portal
            var margin=c.radius+(radii[2] if portal else 0)
            var inside=((x-p.x)/(radii[0]+margin))**2+((y-p.y)/(radii[1]+margin))**2<=1
            var trigger=inside and not portal
            portal=inside
            if trigger:
                return p.id
    return ""
