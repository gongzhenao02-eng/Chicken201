"""Georeferenced control channels. No photographed RGB is used as a finish."""
from math import sin, cos, tau, floor
from random import Random
from PIL import Image, ImageDraw, ImageChops

MEADOW=('v41Meadow57Sward','v41Meadow57Sorrel','v41Meadow57Liriope')

def meadow_models(S,objects):
    # Three small, instanced understory plants. Lower leaves are deliberately
    # buried by a few millimetres to meet the slight variation in path height.
    for family,key in enumerate(MEADOW):
        s=objects[key]=S()
        rng=Random(57311+family)
        for j in range(5 if family==0 else 3):
            t=j*2.399
            x,z=.141*cos(t),.088*sin(t)
            for k in range(7):
                a=2.4*k+rng.uniform(-.36,.36)
                tint=rng.choice(('507c3b','6f923e','89a54d','9ca950') if family==0 else
                                ('2c593c','46743e','63894a','799648'))
                if family==1:
                    dx,dz=x+.065*cos(a),z+.065*sin(a)
                    h=rng.uniform(.061,.126)
                    s.leaf(tint,(x,-.012,z),a,.067,h,.008)
                    for k1 in range(3):
                        s.leaf(tint,(dx,h-.013,dz),a+2.094*k1,.057,.023,.026)
                else:
                    h=rng.uniform(.064,.139) if family==0 else rng.uniform(.164,.326)
                    s.leaf(tint,(x,-.011,z),a,h*rng.uniform(.48,1.13),h,
                           rng.uniform(.006,.014) if not family else .024,.005)
            if family and j!=1:
                h=rng.uniform(.167,.218) if family==1 else rng.uniform(.302,.395)
                s.reed('618146',(x,-.012,z),(x+.052,h,z),.0038,3)
                if family==1:s.spray((x+.052,h,z),'fff1c6',.037,j)
                else:
                    for k in range(9):
                        s.leaf(('a490bd','c9bce2','dad4f0')[k%3],
                            (x+.052*(1-.027*k),h*(1-k*.024),z),2.4*k,.032,.027,.014)

def plant(rules,grass,road,ao,roof,water):
    from clearance67 import entrance
    layout=rules['iris']['campus']
    rng=Random(57301)
    rows={key:[] for key in MEADOW}
    doors=[(x,z) for portal in rules['doors'] if portal['active'] for x,_,z in [portal['localAnchor']]]
    cells=set()
    def scatter(x,z,family,scale):
        # Quantize before raster lookup. A sub-millimetre rounding error at
        # a texel boundary must not move an exported clump onto the path.
        x,z,scale=round(x,3),round(z,3),round(scale,3)
        # Use the full root footprint instead of just the plant centre. Never
        # place a seedling in a doorway, under a roof, on a bank or in water.
        if entrance(x,z,.41):return
        if 250.6<x<266.74 and -94.99<z<-63.86 or 249.52<x<265.43 and -222.29<z<-185.88:return
        for a,b,u,v,w,d in rules['paving67']:
            if abs((x-a)*v-(z-b)*u)<w+.37 and abs((x-a)*u+(z-b)*v)<d+.37:return
        if abs(x)>386 or abs(z)>287 or (265<x<369 and -231<z<-48):return
        # The terrain pack replaces this entire circular apron. The new
        # west drive and parking area cover grass in the original atlas.
        if (x+237)**2+(z-170.8)**2<14.36**2:return
        if -376<x<-333 and -10.45<z<-1.86:return
        if -278<x<-243 and -176.68<z<-145.31:return
        if any((x-u)**2+(z-v)**2<10.24 for u,v in doors):return
        cell=(round(2.6*x),round(2.6*z))
        if cell in cells:return
        offsets=(0.,.15,-.15,.30,-.30,.377,-.377)
        for dx,dz in [(t,0) for t in offsets]+[(0,t) for t in offsets[1:]]:
            u,v=x+dx*scale,z+dz*scale
            a,b=(floor(1024+2.5*u),floor(768+2.5*v)),(floor(1280+3*u),floor(960+3*v))
            if grass.getpixel(a)<241 or road.getpixel(a)>16 or ao.getpixel(a)>124:return
            if roof.getpixel(b)>2 or water.getpixel(b)>5:return
        cells.add(cell)
        rows[MEADOW[family]].append([x,.003,z,scale,round(rng.random()*tau,3)])
    for k in range(7):
        for x,y,z,scale,angle in layout['canopy'+str(k)]:
            if abs(y)>.035 or rng.random()>.68:continue
            theta=rng.random()*tau
            r=min(2.36,.921+scale*.69)
            family=rng.choice((0,0,0,1,2))
            for j in range(rng.randint(2,5)):
                t=theta+.242*j+rng.uniform(-.086,.086)
                d=r+rng.uniform(-.24,.43)
                scatter(x+cos(t)*d,z+sin(t)*d,family if j%2==0 else 0,rng.uniform(.72,1.12))
    # Mown centre aisle, narrow bands of sorrel behind the booths.
    for x in (-32.872,-18.951):
        for i in range(84):
            z=-48.84+i*.361
            scatter(x+.128*sin(i*1.78),z,1 if i%6==0 else 0,rng.uniform(.7,.957))
    for z in (-49.595,-17.893):
        for i in range(34):
            x=-32.81+i*.449
            if abs(x+26.09)>2.44:scatter(x,z+.129*sin(i),int(i%3==0),rng.uniform(.7,1.))
    for x,z,_,_ in RESIDENCE[2:]:
        for j in range(10):
            scatter(x+1.15*cos(j*.628),z+.89*sin(j*.628),2 if j%4==0 else 0,.902)
    layout.update(rows)
    return {name:len(items) for name,items in rows.items()}

# Trees sculpted into the residence batches are absent from the instance table.
RESIDENCE = [(-213.546-5.781, -122.53+d, 2.41, 7.24) for d in (4.667,9.392)]
RESIDENCE += [(-191.21+x,-113.,1.5,4.49) for x in (-9.831,-2.891,13.228)]

def contacts(imprint):
    from campus55 import fair
    for x,z,rx,rz in fair.solids():
        imprint(x,z,rx,rz,0.,215,2.44)
    for x,z,r,h in RESIDENCE:
        imprint(x,z,.32,.32,0.,253,1.36)
    for z in (-36.96,-42.59):
        imprint(114.15,z,5.24,.41,0.,214,2.33)
    for x,z,rx,rz,h in [
        (-281.66,-72.25,5.39,2.99,.46),(-186.,-110.1,4.22,1.29,2.47),
        (-175.42,-117.,4.24,2.18,4.2),(-249.87,-117.,4.24,2.18,4.2),
        (-213.55,-121.9,2.83,.6,3.62),(118.25,-46.61,.67,.37,1.46),
        (-201.72,-122.22,3.21,.73,.71),(-223.47,-121.83,2.9,.56,.87),
        (-206.62,-117.67,.49,.48,.8),(-217.87,-115.53,.5,.49,.8)]:
        imprint(x,z,rx,rz,0,194,h)

def compile_site(pack,rules):
    # Centre crops retain the original metre-to-texel transforms. Keep alpha
    # above .5 so that 8-bit browser decoders don't lose the mask colours.
    floor=Image.open(pack/'substrate41.png').convert('RGBA')
    beams=Image.open(pack/'sunprint.png').convert('RGBA')
    height=Image.open(pack/'estuary.png').convert('RGB')
    grass,road,ao,cast=floor.split()
    roof,crown,water=height.split()
    # E10: the old lawn was a land mask underneath the west door. Extend
    # the pond to the deck and let the actual stone approach cover it.
    ImageDraw.Draw(water).rectangle((round(1280-3*221.34),round(960-3*19.43),
                                     round(1280-3*211.96),round(960-3*12.05)),fill=236)
    hard,soft,_,lamp=beams.split()
    pen=ImageDraw.Draw(crown)
    for x,z,r,h in RESIDENCE:
        u,v=1280+3*x,960+3*z
        for i in range(9):
            a=2.39996*i+z
            px=u+r*1.43*cos(a)
            py=v+r*1.43*sin(a)
            w=r*(1.37+.21*cos(3*a))
            pen.ellipse((px-w,py-w,px+w,py+w),fill=round(8*h*(.73+.09*sin(a))))
        pen.ellipse((u-1.65*r,v-1.65*r,u+1.65*r,v+1.65*r),fill=round(8*h))
    # Carry signed distances for linear paths at the original survey resolution.
    # Water, streets and the thresholds take precedence over vegetation.
    def resample(img,size,rate):
        return img.transform(size,Image.Transform.AFFINE,
            (rate,0,(img.width-rate*size[0])*.5,0,rate,(img.height-rate*size[1])*.5),
            Image.Resampling.BILINEAR,fillcolor=0)
    lane=ImageDraw.Draw(grass)
    curb=ImageDraw.Draw(road)
    def patch(x,z,a,b,value):
        rect=(1024+x*2.5,768+z*2.5,1024+a*2.5,768+b*2.5)
        lane.rectangle(rect,value)
        curb.rectangle(rect,0)
    # Fill only the club aisle. Retain the straight kerb beyond both flags.
    patch(-33.42,-50.11,-16.47,-17.18,255)
    # CCT direction sign had free-standing reeds in the paving.
    patch(116.27,-47.57,120.94,-45.3,255)
    # Planted ribbon at the residence wing. Do not overlap the cycle racks.
    patch(-206.15,-114.69,-196.4,-111.32,255)
    for x,z,r,h in RESIDENCE[2:]:
        lane.ellipse((1024+x*2.5-2.2,768+z*2.5-2.2,1024+x*2.5+2.2,768+z*2.5+2.2),255)
    for x,z in [(116.4,-39.66),(120.31,-23.96),(-213.4,-119.91)]:
        patch(x-.68,z-.86,x+.68,z+.86,0)
    lamp=resample(lamp,floor.size,3.5/2.5).point(lambda n:max(128,n))
    Image.merge('RGBA',(grass,road,ao,lamp)).save(pack/'site57.png')
    edge=Image.blend(hard,soft,.39)
    building=resample(edge,height.size,3.5/3).point(lambda n:128+int(n*.49))
    local=resample(cast,height.size,2.5/3)
    shadow=ImageChops.lighter(building,local)
    Image.merge('RGBA',(roof,crown,water,shadow)).save(pack/'relief57.png')
    rules['landscape57']={
        'site57.png':['lawn','asphalt','contact','lamplight'],
        'relief57.png':['roofHeight','crownHeight','water','projectedShade'],
        'trees':sum(len(v) for k,v in rules['iris']['campus'].items() if k.startswith('canopy')),
        'residenceTrees':len(RESIDENCE),
        'groundcover':plant(rules,grass,road,ao,roof,water),
        'colour':'geometry, vertex pigment and procedural fragments'
    }
    print('Spatial data, trees:',rules['landscape57']['trees'],'+ residence',len(RESIDENCE),
          'groundcover',rules['landscape57']['groundcover'])
