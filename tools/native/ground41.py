"""Campus surfaces in metres. Only classifiers and footprints are shipped.
Keep the original walk mesh, source image, weather and pathfinding independent.
"""
from io import BytesIO
from math import cos, sin
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

WIDTH, HEIGHT, PPM = 2048, 1536, 2.5


def uv(x,z):
    return WIDTH/2+x*PPM,HEIGHT/2+z*PPM


def surfaces41(g,buf,rules):
    # The geo-referenced texture includes cast shadows, cars and tree tops.
    # Reject dark low-chroma shadows as evidence for a new road, and close
    # isolated holes before building a material map. Never sample it as albedo.
    view=g['bufferViews'][g['images'][0]['bufferView']]
    offset=view.get('byteOffset',0)
    image=Image.open(BytesIO(buf[offset:offset+view['byteLength']])).convert('RGB')
    scale=4.66528/PPM
    sample=image.transform((WIDTH,HEIGHT),Image.Transform.AFFINE,
            (scale,0,1889.496-scale*WIDTH/2,0,scale,1484.598-scale*HEIGHT/2),
            Image.Resampling.BILINEAR,fillcolor=(82,113,69))
    r,gc,b=np.asarray(sample,dtype=np.int16).transpose(2,0,1)
    meadow=(gc*10>r*9+42)&(gc>b+11)
    granite=(gc>145)&(abs(r-b)<42)
    asphalt=(~meadow)&(~granite)&(gc>67)&(gc<=145)&(abs(r-b)<25)
    def broad(m,spread,threshold):
        a=Image.fromarray(m.astype(np.uint8)*255)
        return a.filter(ImageFilter.GaussianBlur(spread)).point(lambda n:255 if n>=threshold else 0)
    grass=broad(meadow,1.56,123)
    roads=broad(asphalt,2.2,148)
    # Reconstruct the survey avenues instead of baking crowns through them.
    lawn=ImageDraw.Draw(grass)
    street=ImageDraw.Draw(roads)
    for x,z,a,c in [(-245,112,-229,154.4),(141.7,-225,154.3,-193),
                    (19.4,-87.4,39.1,-78.1)]:
        lawn.rectangle((uv(x,z),uv(a,c)),255)
        street.rectangle((uv(x,z),uv(a,c)),0)
    for name,x,z,a,c,w in rules['survey37']['segments']:
        if name=='west-avenue' and x<17:continue
        # Narrower than the slabs so turn-outs preserve the verge right up to
        # the stone edging. It also survives a missing low-detail path batch.
        lw=max(1,round(PPM*(w-.12)))
        for pen in (lawn,street):pen.line((uv(x,z),uv(a,c)),0,width=lw)
    # Broad ground footprints only. Thin painted lines are evaluated in metres.
    lawn.rectangle((uv(134,-236.1),uv(171,-228.6)),0)
    street.rectangle((uv(134,-236.1),uv(171,-228.6)),255)
    lawn.rectangle((uv(-248,154.5),uv(-226,157.6)),0)
    # Reconstruct the walkable margins of the three survey buildings. Do
    # this after tracing the paths so the planting strips have clean ends.
    for a,b,c,d in [(-241,-25.6,-154,-19.16),(-213.5,-86.6,-209.37,-20.0),
                    (-275.1,-89.5,-148,-85.2),(-202.,110.1,-65.,116.78)]:
        lawn.rectangle((uv(a,b),uv(c,d)),0)
        street.rectangle((uv(a,b),uv(c,d)),0)
    from creek45 import world
    grove=[uv(*world(u,v)) for u in (-20.1,21.) for v in ((-85.,110.) if u<0 else (110.,-85.))]
    lawn.polygon(grove,255)
    street.polygon(grove,0)
    lane=[uv(*world(u,v)) for u,v in [(14.18,-86.),(19.94,-86.),(19.94,78.),(14.18,78.)]]
    lawn.polygon(lane,0)
    street.polygon(lane,255)
    from lakeshore42 import footprints
    footprints(lawn,street,uv)
    # Clear the old aerial cutouts in the surveyed streets and forecourts.
    # Surface classification and all kerb seams share world-metre anchors.
    # Grass continues behind the white trunks in the west approach
    # and around the parking apron. Keep the main bends over the lawn.
    for x,z,a,b in ((-374.88,-51.26,-333.,-10.164),(-374.71,-2.131,-334.37,4.61),
                    (-296.51,-181.37,-223.66,-156.71)):
        lawn.rectangle((uv(x,z),uv(a,b)),255)
        street.rectangle((uv(x,z),uv(a,b)),0)
    for x,z,a,b in ((-277.87,-176.19,-243.17,-159.064),(-277.87,-159.13,-250.6,-157.0),
                    (-250.44,-160.171,-243.76,-156.754)):
        lawn.rectangle((uv(x,z),uv(a,b)),0)
        street.rectangle((uv(x,z),uv(a,b)),255)
    from precincts43 import streets
    streets(lawn,street,uv)
    import ring49
    ring49.footprints(lawn,street,uv)
    # A parking island is a planting bed inside the asphalt. Outline
    # the kerbs before the final road-distance test trims street trees.
    from waters64 import ISLANDS
    for x in ISLANDS:
        corners=[(.716,-164.55),(.986,-164.372),(1.3125,-162.93),(1.3125,-159.01)]
        contour=[uv(x+a,z) for a,z in corners]+[uv(x-a,z) for a,z in reversed(corners)]
        lawn.polygon(contour,255)
        street.polygon(contour,0)
    # No shortcut through the green strip along the west bend. Paint
    # the two shoulders separately, leaving the real crossing open.
    r=ring49.Drive()
    t=r.at(-333,-30)
    for begin,end in ((184.39,t-1.69),(t+1.69,232.56)):
        points=[uv(*r.pt(j,-r.width(j)-u,0.)[::2])
                for u,seq in ((.196,np.arange(begin,end,.33)),(3.72,np.arange(end,begin,-.33))) for j in seq]
        lawn.polygon(points,255)
        street.polygon(points,0)
    for x,y,z,k,turn in rules['iris']['campus']['fwRedApron']:
        mid=z+2.17*cos(turn)
        lawn.rectangle((uv(x-4.86,mid-3.87),uv(x+4.86,mid+3.87)),0)
        street.rectangle((uv(x-4.86,mid-3.87),uv(x+4.86,mid+3.87)),0)
    # Individual porch aprons. Carve grass and old aerial road paint only
    # under the entrance and stop well short of the opposite kerb.
    for door in rules['doors']:
        if not door['active'] or door['no'] in (6,9,10,53,69,70,71,72):continue
        x,_,z=door['localAnchor']
        nx,nz=door['normal']
        n=door['no']
        span=4.41 if n in (1,4,5,50,57,66) else (3.07 if n in (11,12,13,14,15,51,54,56,59,67,68) else 2.17)
        depth=9.97 if n==1 else 5.641
        vertices=[uv(x+nx*d+nz*u,z+nz*d-nx*u) for u,d in
                  [(-span,0),(span,0),(span,depth),(-span,depth)]]
        for pen in (lawn,street):pen.polygon(vertices,0)
    import north52
    north52.surfaces(lawn,street,uv)
    import return54
    return54.surfaces(lawn,street,uv)
    from campus55 import surfaces
    surfaces(lawn,street,uv)
    from west69 import footprints as west_forecourt
    west_forecourt(lawn,street,uv)
    from westcourt69 import surfaces
    surfaces(lawn,street,uv)
    from community69 import surfaces as community_surfaces
    community_surfaces(lawn,street,uv)
    from northwalk69 import surfaces as north_verges
    north_verges(lawn,street,uv)
    from courtyard69 import surfaces as college_surfaces
    college_surfaces(lawn,street,uv)
    import stairwell69
    stairwell69.surfaces(lawn,street,uv)
    import trackgarden69
    trackgarden69.surfaces(lawn,street,uv)
    import gymcourt69
    gymcourt69.surfaces(lawn,street,uv)
    import dcourt69
    dcourt69.surfaces(lawn,street,uv)
    ring49.finish_margins(lawn,street,uv,r,rules['iris']['campus'])
    # 021, 034. Between the two actual aprons the original ground
    # texture ran continuously across the pedestrian crossing.
    lawn.rectangle((uv(130.81,48.28),uv(203.49,55.48)),0)
    street.rectangle((uv(130.81,48.28),uv(203.49,55.48)),0)
    return grass,roads

def substrate(path,g,buf,rules):
    import north52
    from creek45 import world
    grass,roads=surfaces41(g,buf,rules)
    # Trace both outer and inner outlines to preserve courtyard openings.
    contact=Image.new('L',(WIDTH,HEIGHT))
    for building in rules['plans']:
        strips=[]
        for ring in building['rings']:
            if building['name']=='Library':
                px,_,pz=rules['library']['pivot']
                k=rules['library']['factor']
                ring=[(px+(x-px)*k,-pz+(y+pz)*k) for x,y in ring]
            strips.append([uv(x,-y) for x,y in ring])
        for strip in strips:
            if strip:ImageDraw.Draw(contact).line(strip+[strip[0]],fill=220,width=4)
    brush=ImageDraw.Draw(contact)
    cast=Image.new('L',(WIDTH,HEIGHT),128)
    projection=ImageDraw.Draw(cast)
    def imprint(x,z,rx,rz,angle,strength,height):
        s,c=sin(angle),cos(angle)
        corners=[(x+a*c+b*s,z+b*c-a*s) for a,b in [(-rx,-rz),(rx,-rz),(rx,rz),(-rx,rz)]]
        brush.polygon([uv(*p) for p in corners],fill=strength)
        # Local contact shadow follows the neutral sun direction. Its weight
        # falls away as the simulated sun moves, leaving diffuse occlusion.
        for t in (.35,.68,1.):
            projection.polygon([uv(u-.838*t*height,v-.365*t*height) for u,v in corners],fill=239)
    fixtures={'fw45Edge':(2.76,.108),
              'fw45End':(.918,.108),'fw45Roots':(.35,.82),'fw45Rock':(.28,.78),'fwFluted':(1.71,1.71),'fwSeatEdge':(2.1,.45),'bench':(1.05,.32),
              'v38Hedge':(1.6,.39),'v38Clipped':(.48,.48),'v40Azalea':(1.28,.48),
              'fwSedge':(.66,.66),'fw52NorthBasin':(north52.W/2+.36,north52.D/2+.36),'fwCycleRoof':(2.95,1.47),
              'fwTerrace':(1.26,.82),'fwPier':(.29,.29),'lantern':(.24,.24),
              'v41Bed':(.85,.86),'fwDirectory':(.52,.23),'fwHydrant':(.22,.22),
              'fwNote':(.17,.12),'v41Skirt':(.86,.86),'fwLime':(.19,.19)}
    heights={'fwLime':1.48,'fwCloud':.78,'fwFluted':.61,'fwNote':.7,'fwCycleRoof':2.64,
             'v41Bed':.28,'v41Skirt':.27,'fwDirectory':1.8,'fwPier':4.61}
    from lakeshore42 import OCCLUSION
    imprint(*north52.SEAT,1.99,.392,0.,228,.49)
    for x,z,a in north52.CHAIRS:imprint(x,z,.36,.374,a,219,.765)
    # Under the bridge and along the sleepers. This does not add shadow
    # draws to either client.
    from creek45 import ANGLE, PATHS, path as creek_path
    imprint(*world(.0,.0),6.38,1.07,ANGLE,248,1.8)
    for side,begin,end in PATHS:
        for v in np.arange(begin,end,.7):
            x,z=world(creek_path(v,side)-side*.993,v)
            imprint(x,z,.066,.379,ANGLE,227,1.19)
    for key,(rx,rz,height) in OCCLUSION.items():
        fixtures['fw42'+key]=(rx,rz)
        heights['fw42'+key]=height
    for key,rows in rules['iris']['campus'].items():
        if key.startswith('canopy'):
            for x,y,z,k,turn in rows:
                u,v=uv(x,z)
                radius=max(1.08,k*1.57)
                brush.ellipse((u-radius,v-radius,u+radius,v+radius),fill=255)
        elif key in fixtures or key.startswith('fwBorder'):
            rx,rz=fixtures.get(key,(1.02,.38))
            for x,y,z,k,turn in rows:imprint(x,z,rx*k,rz*k,turn,227,k*heights.get(key,.48))
        elif key=='fwRedEntry':
            for x,y,z,k,turn in rows:
                for sign in (-1,1):imprint(x+3.41*sign,z-.512*cos(turn),.177,.177,turn,255,4.28)
                projection.polygon([uv(x+dx-3.61,z+dz-1.58) for dx,dz in
                                    [(-4.,-1.48),(4.,-1.48),(4.,.71),(-4.,.71)]],fill=233)
    from studio53 import SOLIDS
    for u,v,w,h in SOLIDS:imprint(u,v,w,h,0.,193,.51)
    for x in (-3.076,3.076):imprint(96+x,-103.095,.07,.09,0.,158,2.94)
    from north52 import SEAT, STONES, STONE_SCALE, CHAIRS
    from survey_parts52 import stone_shapes
    for x,z,r,rz,h in stone_shapes():
        cx,cz=STONES[0]+STONE_SCALE*x,STONES[1]+STONE_SCALE*z
        r,rz,h=[v*STONE_SCALE/1.177 for v in (r,rz,h)]
        brush.ellipse([uv(cx-1.26*r,cz-1.26*rz),uv(cx+1.26*r,cz+1.26*rz)],fill=249)
        projection.ellipse([uv(cx-1.26*r-h*.77,cz-1.26*rz-h*.28),uv(cx+1.12*r,cz+1.12*rz)],fill=225)
    for x,z,turn in CHAIRS:imprint(x,z,.343,.394,turn,206,.475)
    for x in (-3.031,-8.377):imprint(x,-93.683,.31,.305,0,193,.452)
    for x in (1.88,6.563,9.722):imprint(x,-98.23,.149,.14,0,241,.261)
    imprint(*SEAT,1.97,.356,0,207,.432)
    for j in range(7):imprint(-61.9,118.36+j*4.94,.374,.374,0,242,.63)
    for j in range(3):imprint(-57.57,121.41+j*10.444,.931,3.91,0,205,.52)
    for x in (-284.54,-280.15):imprint(x,-61.593,2.17,.259,0,223,.443)
    for door in rules['doors']:
        if not door['active'] or door['no']>=69:continue
        x,_,z=door['localAnchor']
        nx,nz=door['normal']
        length=1.85 if door['no'] in (1,4,5,12,15,53,66) else .924
        imprint(x+.416*length*nx,z+.416*length*nz,2.107,.58*length,
                1.5707963 if nx else 0,149,1.26)
    from landscape57 import contacts
    contacts(imprint)
    occlusion=Image.blend(contact.filter(ImageFilter.GaussianBlur(.86)),
                          contact.filter(ImageFilter.GaussianBlur(3.27)),.36)
    # Field edges use a controlled transition at the fragment footprint.
    Image.merge('RGBA',(grass.filter(ImageFilter.GaussianBlur(.65)),
                        roads.filter(ImageFilter.GaussianBlur(.65)),occlusion,
                        cast.filter(ImageFilter.GaussianBlur(.69)))).save(path)
    # The shore meshes were exported separately with vertex colours. These
    # names bind the same material in Godot and Three without altering the GLB.
    rules['shore']['finish41']={'IBTrim':44,'Atrium':44,'Wing':44,'Guest':44,'Gable':44,'Laboratory':44,
                                  'Terrace':31,'Coping':32,'Meridian':32,'Observatory':24,
                                  'Quay':25}
