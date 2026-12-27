extends RefCounted

# Matches hull.js. All railing details are recessed into the wall's collision
# skin. Transom windows sit well above the crew and the interaction plane.
var panels = []
var x:float
var z:float
var yaw:float

func add(offset,y,w,h,d,paint,kind="panel"):
    panels.append([kind,x+cos(yaw)*offset,y,z-sin(yaw)*offset,w,h,d,paint,yaw,0])

func make(plan):
    for lamp in preload("res://deck_light.gd").gantries(plan):
        x = lamp[0].x
        z = lamp[0].y
        yaw = lamp[1]
        add(0,4.27,2.21,0.106,0.39,"0e1728")
        add(0,4.209,1.97,0.025,0.271,"4a6375")
        for side in [-1,1]:
            add(0.476*side,4.186,0.846,0.031,0.149,lamp[2],"l")
            add(0.967*side,4.186,0.067,0.05,0.24,"f49935")
    for a in plan.parts:
        var w:float = a[4]
        var h:float = a[5]
        var d:float = a[6]
        var outside = is_equal_approx(h,2.94) and is_equal_approx(d,0.52)
        if a[0]!="b" or (not outside and not (is_equal_approx(h,2.32) and is_equal_approx(d,0.46))):
            continue
        x=a[1]
        z=a[3]
        yaw=a[8]
        if outside:
            add(0,4.14,w,0.48,d,"172d46")
            add(0,3.896,w,0.046,d+0.032,"6e9dac","l")
            var sections = ceili(w/3.5)
            for j in sections+1:
                add((w-0.18)*(float(j)/sections-0.5),3.45,0.19,0.95,d,"263e58")
        if w<1.61:
            continue
        var best = INF
        var hue = "8dc9fa"
        for cell in plan.cells:
            var dist = Vector2(cell[0]-x,cell[1]-z).length_squared()
            if dist<best:
                best=dist
                hue=cell[4]
        var n = ceili((w-0.83)/3.34)
        var span = (w-0.83)/n
        for j in n:
            var u = (j+0.5-n*0.5)*span
            var hatch = outside and j%2==0
            var cy = 1.68 if hatch else 1.389
            add(u,cy,span-0.094,1.35 if hatch else 0.984,d+0.024,"63758c")
            add(u,cy,span-0.164,1.282 if hatch else 0.907,d+0.036,"192e48")
            if hatch:
                add(u,cy,span-0.288,1.18,d+0.05,"0b172b","glass")
                add(u,cy+0.518,span-0.4,0.04,d+0.06,hue,"l")
                for k in [-1,0,1]:
                    add(u+span*0.25*k,cy,0.061,1.21,d+0.062,"364e65")
                    add(u+span*(0.25*k+0.085),cy-0.47,span*0.091,0.05,d+0.076,hue,"l")
            else:
                for k in range(-2,3):
                    add(u,cy+k*0.127,span*0.52,0.058,d+0.074,"415779")
                add(u+span*0.346,cy,0.053,0.564,d+0.082,hue,"l")
                add(u-span*0.346,cy,0.053,0.564,d+0.082,"526e90")
    return panels
