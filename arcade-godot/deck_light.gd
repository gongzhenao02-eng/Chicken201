extends RefCounted

# Same 80 m field as Web. Lower sampling rate on the compatibility renderer.
const N = 240
const RATE = 3.0
var pixels = PackedByteArray()

static func gantries(plan):
    if plan.has("_lamps"):
        return plan._lamps
    var lamps = []
    for path in plan.get("routes",[]):
        for j in range(1,path.points.size()):
            var a = path.points[j-1]
            var b = path.points[j]
            var p = Vector2(a[0],a[1])
            var delta = Vector2(b[0],b[1])-p
            var steps = ceili(delta.length()/3.85)
            for k in steps:
                var pos = p+delta*((k+0.5)/steps)
                var skip = false
                for cell in plan.cells:
                    if pos.distance_to(Vector2(cell[0],cell[1]))<4.55:
                        skip = true
                        break
                if skip:
                    continue
                for light in lamps:
                    if pos.distance_to(light[0])<2.35:
                        skip = true
                        break
                if not skip:
                    var i = int(path.a if k%3==1 else path.b)
                    lamps.append([pos,atan2(delta.x,delta.y),plan.lighting[i][2]])
    plan._lamps = lamps
    return lamps

func stamp(x:float,z:float,w:float,d:float,r:float,tint:Color,gain:float):
    var x0 = maxi(0,floori((x-w-r+40)*RATE))
    var x1 = mini(N,ceili((x+w+r+40)*RATE))
    var y0 = maxi(0,floori((z-d-r+40)*RATE))
    var y1 = mini(N,ceili((z+d+r+40)*RATE))
    for j in range(y0,y1):
        var v = maxf(0,absf((j+0.5)/RATE-40-z)-d)
        for i in range(x0,x1):
            var u = maxf(0,absf((i+0.5)/RATE-40-x)-w)
            var fall = 1-(u*u+v*v)/(r*r)
            if fall<=0:
                continue
            var k = 4*(j*N+i)
            var a = fall*fall*gain
            if tint.a==0:
                pixels[k+3] = maxi(pixels[k+3],int(a))
            else:
                pixels[k] = mini(255,pixels[k]+int(tint.r*a))
                pixels[k+1] = mini(255,pixels[k+1]+int(tint.g*a))
                pixels[k+2] = mini(255,pixels[k+2]+int(tint.b*a))

func generate(plan):
    pixels.resize(N*N*4)
    for light in gantries(plan):
        var c = Color(light[2]).srgb_to_linear()
        stamp(light[0].x,light[0].y,0,0,3.15,c,103)
        stamp(light[0].x,light[0].y,0,0,1.82,c,54)
    for light in plan.get("lighting",[]):
        var color = Color(light[5]).srgb_to_linear()
        stamp(light[3],light[4],0.35,0.35,3.92,color,light[6]*5.9)
        stamp(light[3],light[4],0.22,0.22,1.77,color,86)
    for b in plan.bounds:
        stamp(b[0],b[1],b[2]*0.43,b[3]*0.43,0.85,Color.TRANSPARENT,211)
    for b in plan.bounds.slice(int(plan.get("steelwork",plan.bounds.size()))):
        var closest = INF
        var hue = Color.WHITE
        for cell in plan.cells:
            var dist = Vector2(b[0]-cell[0],b[1]-cell[1]).length_squared()
            if dist<closest:
                closest = dist
                hue = Color(cell[4]).srgb_to_linear()
        stamp(b[0],b[1],b[2]*0.44,b[3]*0.44,1.68,hue,77)
        stamp(b[0],b[1],b[2]*0.47,b[3]*0.47,0.42,Color.TRANSPARENT,255)
    for p in plan.get("portals",[]):
        if p[3]<10:
            for sign_dir in [-0.5,0.5]:
                var shift = sign_dir*p[3]
                stamp(p[0]+(0 if p[2] else shift),p[1]+(shift if p[2] else 0),0,0,1.43,Color("73daff").srgb_to_linear(),151)
    for room in plan.cells:
        var tint = Color(room[4]).srgb_to_linear()
        stamp(room[0],room[1],0,0,5.45,tint,56 if room[3]>=0 else 27)
        if room[3]>=0:
            stamp(room[0],room[1],0,0,2.48,tint,66)
    for p in plan.parts:
        if p[0]!="l" or p[2]<0.18 or p[2]>3:
            continue
        var area = maxf(p[4]*p[5],maxf(p[4]*p[6],p[5]*p[6]))
        if area<0.036 or maxf(p[4],maxf(p[5],p[6]))<0.25:
            continue
        var tint = Color(p[7]).srgb_to_linear()
        if maxf(tint.r,maxf(tint.g,tint.b))<0.53:
            continue
        var c = absf(cos(p[8]))
        var s = absf(sin(p[8]))
        stamp(p[1],p[3],(p[4]*c+p[6]*s)*0.32,(p[4]*s+p[6]*c)*0.32,0.7+0.43*p[2],tint,minf(86,15+area*103))
    return ImageTexture.create_from_image(Image.create_from_data(N,N,false,Image.FORMAT_RGBA8,pixels))
