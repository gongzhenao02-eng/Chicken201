extends RefCounted

static func make(stage, parts, tint, own):
    var shapes = parts.duplicate(true)
    for kit in shapes.values():
        for item in kit:
            if item[7]=="seat":
                item[7]=tint
    var root = Node3D.new()
    var body = stage.assemble(shapes.vest)
    var head = stage.assemble(shapes.head)
    root.add_child(body)
    body.add_child(head)
    head.position.y = 1.075
    var limbs = []
    for side in [-1,1]:
        var boot = stage.assemble(shapes.boot)
        var glove = stage.assemble(shapes.glove)
        boot.position = Vector3(side*0.171,0.52,0)
        glove.position = Vector3(side*0.351,1.02,0)
        body.add_child(boot)
        body.add_child(glove)
        limbs.append([boot,glove])
    var tag = Label3D.new()
    tag.billboard = BaseMaterial3D.BILLBOARD_ENABLED
    tag.font_size = 32
    tag.outline_size = 9
    tag.pixel_size = 0.006
    tag.position.y = 2.23
    tag.modulate = Color("ffdf59") if own else Color.WHITE
    root.add_child(tag)
    stage.field.add_child(root)
    return {"node":root,"tag":tag,"body":body,"head":head,"limbs":limbs,"stride":0.0,"pace":0.0,"work":0.0}

static func pose(a,p,s,dt):
    var now = Time.get_ticks_msec()*0.001+p.slot*1.6
    var wind = sqrt(p.get("charge",0)/30.0)
    var flight = sin(PI*p.get("air",0)/(17.0 if p.get("glance",false) else 13.0))
    var slide = sin(p.get("slide",0)*PI)
    var drop = (s.tick-p.land)*0.05 if p.has("land") else 0
    var hit = p.get("contact",0)
    var crowd = s.get("padScale",1)>1
    var brace = maxf(0,1-7*absf(p.air-8)/17.0) if p.get("glance",false) else 0.0
    var bank = p.get("bank",0)
    var squash = exp(-8*drop)*sin(19*drop)*minf(1.2,p.get("landSpeed",9)/9.0)
    a.pace = lerpf(a.pace,p.get("speed",0)/4.45,1-exp(-15*dt))
    if p.has("travel"):
        var goal = p.travel*3.12
        a.stride = goal if goal-a.stride>3 else lerpf(a.stride,goal,1-exp(-28*dt))
    a.work = lerpf(a.work,1.0 if s.uid==p.id and s.has("console") else 0.0,1-exp(-15*dt))
    var walk = sin(a.stride)*a.pace
    var lean = p.get("accel",0)*0.09+wind*0.29+flight*0.21*(1-brace)+a.pace*0.132+a.work*0.175-0.12*slide
    var crush = 0.27*wind+0.26*squash-0.074*flight+0.108*hit
    a.body.scale = Vector3(1+(0.15 if crowd else 0.44)*crush,1-crush,1+0.44*crush)
    a.body.rotation = Vector3(-lean,walk*0.137,lerp_angle(a.body.rotation.z,(0.22 if crowd else 1.32) if p.pose=="down" else walk*0.045+0.22*bank+0.135*slide,1-exp(-dt*19)))
    a.body.position.y = 0.013+0.04*walk*walk+0.013*sin(3*now)+0.04*flight
    a.head.rotation = Vector3(lean*0.66-0.076*a.work*sin(now*9),-0.102*walk+0.065*sin(now*2)*(1-a.pace),-0.035*walk-0.12*bank)
    for i in 2:
        var side = i*2-1
        var leg = a.limbs[i][0]
        var up = maxf(0,side*cos(a.stride))*a.pace
        leg.rotation.x = -0.57*side*walk+(side*0.87+0.22)*flight*(1-brace)+0.29*wind-0.3*up
        leg.position.z = 0.057*side*walk+0.098*up
        leg.position.y = 0.52+0.105*up+0.08*flight*(1-brace)
        a.limbs[i][1].rotation = Vector3(0.16+0.81*side*walk+0.38*hit-1.13*wind+0.53*flight+a.work*(1.14+side*0.23*sin(now*13)),0,side*(0.105+0.08*flight-0.07*hit if crowd else 0.19+1.23*flight+0.32*wind+0.13*squash+0.11*a.pace))
