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
        if abs(x+237.)<7.83 and 110.<z<157.5:return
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
    for x,z,_,_ in RESIDENCE[2:]:
        for j in range(10):
            scatter(x+1.15*cos(j*.628),z+.89*sin(j*.628),2 if j%4==0 else 0,.902)
    layout.update(rows)
    return {name:len(items) for name,items in rows.items()}

# Trees sculpted into the residence batches are absent from the instance table.
RESIDENCE = [(-213.546-5.781, -122.53+d, 2.41, 7.24) for d in (4.667,9.392)]
RESIDENCE += [(-191.21+x,-113.,1.5,4.49) for x in (-9.831,-2.891,13.228)]

def contacts(imprint):
    from north52 import BASIN, W, D, GARDENS
    for left,right in GARDENS:
        for side in (-1,1):
            imprint((left+right)/2,-79.71+side*2.17,(right-left)/2,.55,0,184,.79)
    # Temporary stalls use the same visibility switch as their shadows.
    # There must be no fixed stall silhouettes in the diffuse contact map.
    for x,z,r,h in RESIDENCE:
        imprint(x,z,.32,.32,0.,253,1.36)
    for z in (-36.96,-42.59):
        imprint(114.15,z,5.24,.41,0.,214,2.33)
    for x,z,rx,rz,h in [
        (*BASIN,W/2+.36,D/2+.36,.51),(-186.,-110.1,4.22,1.29,2.47),
        (-175.42,-117.,4.24,2.18,4.2),(-249.87,-117.,4.24,2.18,4.2),
        (-213.55,-121.9,2.83,.6,3.62),(118.25,-46.61,.67,.37,1.46),
        (-201.72,-122.22,3.21,.73,.71),(-223.47,-121.83,2.9,.56,.87),
        (-206.62,-117.67,.49,.48,.8),(-217.87,-115.53,.5,.49,.8)]:
        imprint(x,z,rx,rz,0,194,h)

def _site_pixels(points):
    return [(1024+2.5*x,768+2.5*z) for x,z in points]

def compile_site(pack,rules,flight=False):
    # Centre crops retain the original metre-to-texel transforms. Keep alpha
    # above .5 so that 8-bit browser decoders don't lose the mask colours.
    floor=Image.open(pack/'substrate41.png').convert('RGBA')
    beams=Image.open(pack/'sunprint.png').convert('RGBA')
    height=Image.open(pack/'estuary.png').convert('RGB')
    grass,road,ao,cast=floor.split()
    roof,crown,water=height.split()
    if flight:
        # The legacy soft oval crossed the relocated CCTE threshold.
        # Only the two physical sheets may receive the pool material.
        from exterior87.flight import BASIN,EAST_BASIN
        wet=ImageDraw.Draw(water)
        wet.rectangle((1280+3*124,960-3*11,1280+3*201,960-3*2),0)
        for x,z,a,b in (BASIN,EAST_BASIN):
            wet.rectangle((round(1280+3*x+1),round(960+3*z+1),
                           round(1280+3*a-1),round(960+3*b-1)),255)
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
    if flight:
        # Uninterrupted sward either side of the south gate. The stone
        # walk meets the two corners of the real plinth, not a square apron.
        patch(136.38,131.71,195.65,145.06,255)
        lane.polygon(_site_pixels([(136.39,144.94),(159.93,144.94),(159.93,149.31),(136.39,149.31)]),0)
        lane.polygon(_site_pixels([(172.31,144.94),(195.58,144.94),(195.58,149.31),(172.31,149.31)]),0)
        patch(159.93,139.17,172.31,151.58,0)
        patch(127.61,151.38,204.1,155.41,0)
        patch(128.27,161.45,203.93,172.12,0)
        curb.rectangle((1024+128.27*2.5,768+161.5*2.5,1024+203.93*2.5,768+163.24*2.5),255)
        # Realign the drive to the IB atrium and remove canopy/contact
        # shadows where the clipped oval replaces the tall tree.
        patch(-162.189,180.96,-133.82,196.91,0)
        patch(-166.64,181.025,-159.646,188.78,0)
        patch(-166.253,163.48,-160.697,166.834,255)
        patch(-132.441,162.13,-120.64,166.953,255)
        lane.ellipse((1024-155.3*2.5,768+182.9*2.5,1024-143.03*2.5,768+195.37*2.5),255)
        ImageDraw.Draw(crown).ellipse((1280-154*3,960+184*3,1280-143*3,960+196*3),0)
        ImageDraw.Draw(ao).rectangle((1024-152*2.5,768+186*2.5,1024-143*2.5,768+194*2.5),0)
        # No spur crossing the insignia. Align the two long returns with
        # the original 31.02 m wide turf mesh, keep the border paths open.
        patch(-35.75,-8.31,27.8,22.53,255)
        patch(18.9,-10.61,28.89,-8.54,0)
        patch(18.9,22.65,28.89,24.29,0)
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

def bank_surface(pack,rules):
    """Overlay the surveyed banks after seeding from the historic field.

    The supplementary trees use the new banks directly. Changing the lawn
    mask ahead of the original placement pass would move unrelated trees
    beside the residence halls and the west courts.
    """
    image=pack/'site57.png'
    grass,road,ao,lamp=Image.open(image).split()
    lane=ImageDraw.Draw(grass)
    curb=ImageDraw.Draw(road)
    def patch(x,z,a,b,value):
        rect=(1024+x*2.5,768+z*2.5,1024+a*2.5,768+b*2.5)
        lane.rectangle(rect,value)
        curb.rectangle(rect,0)
    # The tree placement pass uses the old lawn. Do the edge correction
    # here, after placement, together with the visible walkable turf mesh.
    from exterior87.flight import QUAD_WEST,QUAD_HALF,QUAD_END,QUAD_DEPTH
    patch(-36.36,-52.061,QUAD_WEST,65.152,0)
    patch(QUAD_WEST,-14.983,29.12,29.215,0)
    patch(QUAD_WEST,7.101-QUAD_HALF,QUAD_END-QUAD_DEPTH*.5,7.101+QUAD_HALF,255)
    # Continue the bank exposed beside the relocated sports hall wall.
    # Leave the hard path, both ends of the west walk and the entire
    # north apron intact. The grass mask is used by all Web presets.
    from exterior87.sports_west import SILL as west_door
    patch(224.31,-46.624,west_door-.825,-23.52,255)
    patch(224.31,-19.023,west_door-.451,-14.15,255)
    # Aprons beside the west car park. Keep the road mask inside the
    # actual oblique kerbs, including the two ends of the return lane.
    from exterior87.aprons import WEST,AISLES
    def rectangle(a,b,c,d,value):
        pixels=_site_pixels([(WEST[0]+(u-6*v)/37**.5,WEST[1]+(6*u+v)/37**.5)
                             for u,v in ((a,c),(b,c),(b,d),(a,d))])
        lane.polygon(pixels,255-value)
        curb.polygon(pixels,value)
    rectangle(9.,98.,12.,45.,0)
    for a,b,c,d in AISLES:
        rectangle(a+.11,b-.11,c+.11,d-.11,255)
    # The two short south returns meet the old cross aisle between the
    # established tree islands. Do not interrupt either lane with turf.
    rectangle(95.12,101.12,18.38,23.29,255)
    rectangle(98.42,102.01,33.71,39.11,255)
    rectangle(98.18,101.12,23.16,33.94,255)
    from exterior87.flight import PARK_SPANS
    for a,b in PARK_SPANS:rectangle(a,b,23.36,33.61,255)
    # The adjoining residential car park has a continuous transverse
    # aisle behind two distinct planted bays. Aerial crown shadows formerly
    # produced jagged fragments of pavement and lawn across the drive.
    def stall(x,z,a,b,value):
        rect=(1024+x*2.5,768+z*2.5,1024+a*2.5,768+b*2.5)
        lane.rectangle(rect,255-value)
        curb.rectangle(rect,value)
    stall(-225.,-179.75,-182.5,-161.9,0)
    stall(-223.15,-175.78,-182.5,-170.35,255)
    stall(-223.15,-170.35,-217.9,-163.36,255)
    stall(-205.29,-170.35,-183.86,-163.36,255)
    for left,right in ((-223.15,-218.93),(-213.51,-204.02),(-198.41,-184.57)):
        stall(left,-178.56,right,-175.72,255)
    # North roadside. Replace thresholded aerial shadows and pale patches
    # with a continuous road and a planted shoulder, following the orthophoto.
    def road_edge(x):
        return -190.37-.1667*(x+260.)
    for rear,front,val in ((-6.,5.6,255),(5.6,9.1,0)):
        pixels=_site_pixels([(x,road_edge(x)+d) for x,d in
                      ((-319.,rear),(-183.,rear),(-183.,front),(-319.,front))])
        lane.polygon(pixels,255-val)
        curb.polygon(pixels,val)
    # F004 and F093. Behind the kerbs the two banks are planted.
    # Cover the obsolete map's broken road dashes under the new lane.
    # Retain the paving between the campus walk and the central deck.
    def bank(x):
        west=max(0.,-x)
        return 238.32-.0512*x+.016*max(0.,x-329.)+.029*west-.000025*west*west
    path=list(range(-315,362,3))
    band=[(x,bank(x)-min(12.1,max(4.46,bank(x)-215.3))) for x in path]
    band.extend([(x,bank(x)+14.52) for x in reversed(path)])
    lane.polygon(_site_pixels(band),255)
    curb.polygon(_site_pixels(band),0)
    patch(162.47,213.2,169.77,231.1,0)
    for x in (131.37,200.90):patch(x-3.345,211.42,x+3.345,231.27,0)
    # F1088..1106. The previous map still has an isolated bitumen
    # mark and the projecting lawn intrudes across the west footpath.
    # F004/035, F353, F451/454 and F672 show one narrow crossing
    # of the lawn, at z=88. Retain the flanking stone door aprons.
    patch(136.647,46.138,195.61,57.215,255)
    # South gate F206..263 and 325..383. The pale walks behind the
    # two control booths turn away from the road in the same places as
    # the legacy paths. Reconnect the missing 1-3 m runs in the raster.
    def edge(points,value=0):
        shape=_site_pixels(points)
        lane.polygon(shape,value)
        curb.polygon(shape,0)
    patch(78.75,178.432,119.03,183.146,255)
    patch(212.876,178.432,239.56,183.146,255)
    for points in [[(75.1,186.056),(82.41,180.639),(124.436,180.639)],
                   [(207.712,180.639),(235.703,180.639),(251.912,188.494)]]:
        for (x,z),(a,b) in zip(points,points[1:]):
            edge([(x,z-1.113),(a,b-1.113),(a,b+1.113),(x,z+1.113)])
    for side in [-1,1]:
        # Outside curve of the turning lane and the approach to the
        # readers. The planted shoulder stops before the granite kerb.
        def turn(x,z):return (166.1+side*x,172.39+z)
        edge([turn(x,z) for x,z in [(37.65,-11.5),(44.2,-11.5),(44.2,-7.71),
             (42.45,-7.54),(40.25,-6.953),(39.,-5.835),(38.336,-4.42),
             (38.174,-3.111),(47.419,-3.111),(47.419,6.755),(37.65,6.755)]])
    patch(116.808,166.782,124.44,179.12,255)
    patch(208.786,166.782,217.066,179.12,255)
    patch(114.318,161.11,121.229,166.96,255)
    patch(211.026,161.11,217.23,166.96,255)
    patch(122.734,160.614,209.778,164.552,0)
    # Taper the planted shoulders into the new quarter-circle kerbs.
    # Above the common grade the cut stone and paving remain visible.
    patch(118.12,161.372,128.272,169.674,255)
    patch(203.81,161.372,216.112,169.674,255)
    patch(116.617,168.432,121.754,179.214,255)
    patch(210.449,168.432,215.744,179.214,255)
    patch(136.51,144.896,195.645,152.621,0)
    patch(135.718,131.616,195.977,145.043,255)
    patch(159.93,139.17,172.31,151.58,0)
    for x0,x1 in ((137.4,159.6),(172.78,192.44)):
        ImageDraw.Draw(ao).rectangle((1024+x0*2.5,768+140.1*2.5,
                                       1024+x1*2.5,768+150.41*2.5),0)
    # F1178/1203: the planted edge wraps around the zinc-clad end
    # of 07F. The other side of this bed is the fountain forecourt.
    patch(355.06,16.13,366.858,25.524,255)
    patch(354.96,24.119,361.88,31.377,255)
    patch(366.911,15.94,372.25,28.616,0)
    patch(362.11,25.815,369.22,29.61,0)
    patch(-151.92,199.72,-145.33,204.63,0)
    # Clear the rectangular asphalt tail left north of the curved loop.
    # Under the curve keep grass and footway intact.
    curb.rectangle((1024-200.127*2.5,768+166.295*2.5,1024-149.842*2.5,768+174.354*2.5),0)
    lane.polygon(_site_pixels([(-201.,165.61),(-180.27,165.61),(-178.838,171.67),
                               (-184.771,174.43),(-200.54,178.63)]),255)
    ImageDraw.Draw(ao).rectangle((1024-165.*2.5,768+191.*2.5,1024-160.22*2.5,768+196.1*2.5),0)
    patch(-167.41,179.321,-159.504,196.979,0)
    patch(-170.25,183.871,-167.374,197.012,255)
    # Registered to the outer hedge and curb in fronts.innovation.
    lane.pieslice((1024-177.302*2.5,768+179.142*2.5,1024-167.19*2.5,768+189.24*2.5),270,360,255)
    from exterior87.planting_edges import lawn_mask
    grass=lawn_mask(grass,rules)
    from exterior87 import north_walk,residence_court,east_court,residence_entries
    grass,road=north_walk.ground_masks(grass,road)
    grass,road=residence_court.ground_masks(grass,road)
    grass,road=east_court.ground_masks(grass,road)
    grass,road=residence_entries.ground_masks(grass,road)
    Image.merge('RGBA',(grass,road,ao,lamp)).save(image)
    import hashlib
    raw=image.read_bytes()
    rules['assets'][image.name].update(bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest())
