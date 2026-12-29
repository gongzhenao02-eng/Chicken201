"""Build deterministic fields from the same model space as the walkable campus."""
from pathlib import Path
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter

def water_mask():
    """Same unblurred shoreline for placement and for the weather texture."""
    w,h=2560,1920
    def pixel(x,y):return (w*.5+3*x,h*.5-3*y)
    def path(row):return [pixel(*map(float,v.split(','))) for v in row.split()]
    def mask(rings):
        m=Image.new('1',(w,h))
        for r in rings:
            layer=Image.new('1',(w,h))
            ImageDraw.Draw(layer).polygon(r,fill=1)
            m=ImageChops.logical_xor(m,layer)
        return m
    water=Image.new('L',(w,h))
    # Preserve the measured podium and timber walkways through the two ponds.
    rows=[v.split('\t') for v in Path('data/campus-model/plans.tsv').read_text().splitlines() if v.startswith('G\t')]
    for k,tone in [('water',255),('boardwalk',0),('pavilion_deck',0)]:
        for _,name,kind,loops in rows:
            if kind!=k:continue
            if name in ('SC | East plaza | modeled water surface',
                        'Fountain | Reflective water and expanding ripples'):
                from gymcourt69 import POOL_X,POOL_Z,POOL_RX,POOL_RZ
                ring=[pixel(POOL_X+i*(POOL_RX-.125),-POOL_Z+j*(POOL_RZ-.175))
                      for i,j in ((-1,1),(1,1),(1,-1),(-1,-1))]
                water.paste(tone,(0,0,w,h),mask([ring]))
            else:water.paste(tone,(0,0,w,h),mask([path(r) for r in loops.split('|')]))
    brush=ImageDraw.Draw(water)
    for x,right in [(-190.2,-152.2),(-144.6,-74.)]:
        brush.rectangle((pixel(x,-93),pixel(right,-109.5)),fill=255)
    # The pavilion and east-west crossing are above water. Under the
    # thin deck only its supports reach the pond. Match fronts51.
    brush.polygon([pixel(*p) for p in ((-238.0,27.),(-238.0,23.44),
                   (-169.6,23.65),(-169.6,27.))],fill=255)
    brush.polygon([pixel(*p) for p in ((-235.99,22.11),(-158.94,22.57),
                   (-158.88,18.4),(-187.2,16.7),(-187.2,7.71),
                   (-212.79,7.71),(-213.12,18.7),(-235.99,18.7))],fill=255)
    brush.line([pixel(-211.45,40.08),pixel(-211.45,86.35)],fill=0,width=9)
    from creek45 import ribbon
    brush.polygon([pixel(x,-z) for x,z in ribbon()],fill=255)
    return water,sum(row[2]=='water' for row in rows)+2

def basin_field(pack, data):
    # One cell covers 1/3 metre. Red and green keep skyline heights in metres
    # (0..32) for buildings and foliage, blue is shoreline distance and coverage.
    w,h=2560,1920
    def pixel(x,y):return (w*.5+3*x,h*.5-3*y)
    def mask(rings):
        m=Image.new('1',(w,h))
        for r in rings:
            layer=Image.new('1',(w,h))
            ImageDraw.Draw(layer).polygon(r,fill=1)
            m=ImageChops.logical_xor(m,layer)
        return m
    roofs=Image.new('L',(w,h))
    for zone in sorted(data['plans'],key=lambda a:a['height']):
        polys=[]
        for ring in zone['rings']:
            if zone['name']=='Library':
                px,_,pz=data['library']['pivot']
                scale=data['library']['factor']
                ring=[(px+(x-px)*scale,-pz+(y+pz)*scale) for x,y in ring]
            polys.append([pixel(x,y) for x,y in ring])
        roofs.paste(round(zone['height']*255/32),(0,0,w,h),mask(polys))
    crowns=Image.new('L',(w,h))
    brush=ImageDraw.Draw(crowns)
    for key,trees in data['iris']['campus'].items():
        if not key.startswith('canopy'):continue
        family=int(key[-1])
        breadth=(1.03,1.08,.97,.77,1.12,.72,.66)[family]
        top=(5.17,4.89,5.11,5.73,5.17,5.04,6.43)[family]
        for x,_,z,size,turn in trees:
            for j in range(8):
                a=j*2.399+turn
                u,v=pixel(x+size*breadth*1.26*cos(a),-z+size*breadth*1.14*sin(a))
                radius=3.36*size*breadth*(1.+.14*sin(a*7))
                brush.ellipse((u-radius,v-radius,u+radius,v+radius),fill=round(8*size*(top*.66+.73*sin(2*a))))
            u,v=pixel(x,-z)
            r=4*size*breadth
            brush.ellipse((u-r,v-r,u+r,v+r),fill=round(8*size*top))
    water,n=water_mask()
    # 0 is dry, 0.5 is the bank, the rest encodes depth for the turquoise shelf.
    shore=ImageChops.multiply(water,Image.blend(Image.new('L',(w,h),128),water.filter(ImageFilter.GaussianBlur(10)),.92))
    Image.merge('RGB',(roofs,crowns,shore)).save(pack/'estuary.png')
    print("Weather field",w,h,"basins",n)

def vapour(pack):
    # Seamless value noise, turbulent erosion and wavelets. No network data
    # or time-dependent build inputs. Reused by both renderers.
    n=512
    rng=np.random.default_rng(2806)
    def noise(m):
        a=rng.standard_normal((m,m))
        t=np.arange(n)*m/n
        i=t.astype(int)
        f=t-i
        f=f*f*(3.-2.*f)
        a=a[:,i]*(1.-f)+a[:,(i+1)%m]*f
        return a[i]*(1.-f[:,None])+a[(i+1)%m]*f[:,None]
    soft=sum(noise(4<<j)*(.568**j) for j in range(7))
    torn=sum(abs(noise(8<<j))*(.54**j) for j in range(6))
    chop=noise(42)+noise(108)*.61+noise(211)*.24
    field=np.stack([(a-a.mean())/a.std() for a in [soft,torn,chop]],axis=2)
    Image.fromarray(np.clip(128+field*44,0,255).astype('uint8')).save(pack/'vapour.png')

def bake(pack, data):
    basin_field(pack,data)
    vapour(pack)
