"""Surveyed centre axis. Static detail only; the original animated water,
cloth and reflector shader keep ownership of the moving surfaces."""
from pathlib import Path
from math import sin, cos, pi
import gzip
import json
import struct
import numpy as np
from mesh83 import Frame, face, tint
from flight import LIB_REACH, LIB_SCREEN, LIB_FOLD, LIB_SOUTH, LIB_SILL, LIB_BAYS, LIB_PITCH


def _tower():
    # Read each crease from the shipped pleats. Two panel normals meet at
    # each valley. Their bisector points outwards even at the arched feet.
    src=Path(__file__).resolve().parent.parent/'native/pack/landmarks.bin'
    buf=gzip.decompress(src.read_bytes())
    end=20+struct.unpack_from('<I',buf,12)[0]
    scene=json.loads(buf[20:end])
    shell=next(n for n in scene['nodes'] if n['name']=='Gate.Pleats')
    attrs=scene['meshes'][shell['mesh']]['primitives'][0]['attributes']
    def vertices(key,k):
        a=scene['accessors'][attrs[key]]
        v=scene['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and 'byteStride' not in v
        offset=end+8+v.get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(buf,'<f4',a['count']*k,offset).reshape(-1,k)
    uv=vertices('TEXCOORD_0',2)
    valleys=(uv[:,0]<.5)&(uv[:,1]==.83)
    # Only fully fluted samples carry the valley UV. The new rolled
    # sheet above 15.36 m no longer has a recess or a shadow strip.
    count=int(valleys.sum())
    # 4 quarters × (15 wide and 10 narrow folds). Accept the original
    # 14 + 10 at both vertical resolutions on legacy exports.
    nfolds=100 if count==100*2*15 else 96
    rows=vertices('POSITION',3)[valleys].reshape(nfolds,2,-1,3)
    assert rows.shape[2] in (8,15)
    normal=vertices('NORMAL',3)[valleys].reshape(rows.shape)
    order=rows[...,1].argsort(axis=2)[...,None]
    rows=np.take_along_axis(rows,order,axis=2)
    assert np.allclose(rows[:,0],rows[:,1],atol=1e-5)
    n=np.take_along_axis(normal,order,axis=2).sum(axis=1)
    n/=np.linalg.norm(n,axis=-1,keepdims=True)
    p=rows[:,0]+shell['translation']
    t=np.cross(np.gradient(p,axis=1),n)
    t/=np.linalg.norm(t,axis=-1,keepdims=True)
    # Shade the recessed joint only. The bright crests remain fully reflective.
    w=(.0026+.0047*np.clip(1-p[...,1]/23,0,1))[...,None]
    p=p+n*(1.9*w)
    a,b=p-w*t,p+w*t
    for j in range(len(rows)):
        steps=rows.shape[2]-1
        for k in range(steps):
            col=('323944','464b51','535965','686e79')[round(3*k/(steps-1))]
            face([a[j,k],b[j,k],b[j,k+1],a[j,k+1]],col,'F')


def _poles():
    for x in (164.17,166.1,168.03):
        f=Frame((x,168.51),layer='M')
        # Lock the luff to its two small, existing metal rings. Leave all
        # vertices beyond the luff free for the original wind simulation.
        f.beam((.088,11.04,0),(.088,12.19,0),.025,'ced4d0')
        for y in (11.065,12.179):
            f.box(.072,y-.025,0,.075,.05,.061,'a6acaa','e5e6df')
        f.beam((.054,1.2,-.079),(.086,12.224,-.01),.013,'5c6269')
        f.beam((.054,1.2,.079),(.086,12.224,.01),.013,'c2bcae')
        f.box(.047,1.145,0,.074,.14,.196,'687783','b9c0c1',layer='F')
        f.post(0,0,.508,.028,.096,'758494',10,.082,'F')
        for j in range(6):
            a=(j+.5)*pi/3
            f.post(.181*cos(a),.181*sin(a),.098,.026,.016,'8e958e',6,layer='F')


def _basin():
    f=Frame((166.06,189.78),layer='M')
    # A 12.4% sloping tray. Follow its existing front and side arrises,
    # leaving the water, continent mesh and nozzle footprints untouched.
    def side(x,z):
        return f.p(x,.085-.124*z,z)
    for sign in (-1,1):
        x=sign*19.7
        for j in range(10):
            z0=-j*1.03-.004
            z1=z0-1.022
            rim=[side(x,z1),side(x,z0),side(x+sign*.165,z0),side(x+sign*.165,z1)]
            face(rim if sign>0 else rim[::-1],tint('485255',1-.04*(j%3)),'M')
            lip=[side(x,z1),side(x,z0),side(x+sign*.025,z0),side(x+sign*.025,z1)]
            lip=[(a,b+.009,c) for a,b,c in lip]
            face(lip if sign>0 else lip[::-1],'a8acaa','F')
    for j in range(36):
        x=(j-17.5)*1.105
        f.rect(x,.108,1.099,.197,.087,'444f55')
        f.rect(x,.203,1.099,.026,.094,'9b9e9c','F')
        f.rect(x,-10.375,1.099,.14,1.375,'596266')
        f.rect(x,1.18,.018,1.942,.079,'686c6a','F')
    # Thin dark collars around the existing two rows of 25 silver outlets.
    for z in (-.37,-9.93):
        y=.089-z*.124
        for i in range(-12,13):
            x=i*1.533333
            for j in range(8):
                def v(k,r):
                    u=j*pi/4+k*pi/4
                    return f.p(x+r*cos(u),y+.124*r*sin(u),z-r*sin(u))
                face([v(0,.058),v(0,.096),v(1,.096),v(1,.058)],'4a5458','F')


def _seat_strip(f,left,right,start,stop,length):
    # Dark recess and pale sawn stone with a continuous slatted overlay.
    # All faces share a single datum with the walker height grid.
    from flight import QUAD_CAP, QUAD_DECK
    f.box((left+right)/2,.004,0,right-left,.227,length-.092,'686966','777871')
    f.box((left+right)/2,.225,0,right-left,.027,length-.046,'444545')
    n=round((right-left)/1.173)
    step=(right-left)/n
    for j in range(n):
        u=left+(j+.5)*step
        f.box(u,.251,0,step-.006,QUAD_CAP-.251,length,'bcbdbb',
              tint('cdcfcb',1.-.014*((j*5)%4)))
        f.rect(u,0,step-.017,.011,QUAD_CAP+.002,'a5a6a5','F')
    f.box((start+stop)/2,QUAD_CAP,0,stop-start,.034,length-.035,'46413c','403836')
    n=max(1,round((stop-start)/2.65))
    step=(stop-start)/n
    for j in range(n):
        for r in range(5):
            x=start+(j+.5)*step
            z=(r-2)*(length-.042)/5
            lid=tint(('805d50','795247','755349','836357','7f5b50')[r],1.-.032*((j*7+r)%3))
            f.box(x,QUAD_CAP+.033,z,step-.009,QUAD_DECK-QUAD_CAP-.033,
                  (length-.042)/5-.007,'5e412f',lid,layer='M')
            if not r or r==4:
                for end in (-1,1):
                    f.post(x+end*(step/2-.065),z,QUAD_DECK,.003,.006,'9d9383',5,layer='F')
        f.rect(start+(j+.5)*step,0,step-.01,length-.067,QUAD_CAP+.036,'80594b','L')


def _lawn():
    from flight import QUAD_END, QUAD_SEATS, QUAD_DEPTH, QUAD_HALF
    # F816 and 986. The north reveal starts closer to the crest. Retain
    # the white line on the lawn side and the expansion joints on the walk.
    for side,left,right,a,b,z in QUAD_SEATS:
        f=Frame((0,z),layer='L')
        _seat_strip(f,left,right,a,b,QUAD_DEPTH)
        n=round((right-left)/1.547)
        for j in range(n):
            step=(right-left)/n
            u=left+(j+.5)*step
            f.rect(u,-side*(.5*QUAD_DEPTH+.048),step-.008,.124,.055,'c4c5bf','M')
            f.rect(u,side*(.5*QUAD_DEPTH+.019),step-.01,.044,.056,'555758','M')
        # Twin wayfinding tabs and the lower twin-lens lights are
        # different fittings. Keep both outside the clear path.
        for x in (-26.47,-5.88,12.327):
            f=Frame((x,7.102+side*21.83),layer='L')
            f.post(0,0,.021,3.897,.054,'c6cac8',8,.035)
            f.box(0,3.365,0,.07,.053,.43,'aeb1b2',layer='M')
            if x<10:
                f.box(0,3.119,0,.059,.052,1.163,'b8b9b7')
                for sign in (-1,1):
                    f.box(0,2.331,sign*.311,.029,.782,.448,'9baeb8','b4bbb7')
                    f.box(0,2.559,sign*.311,.034,.197,.431,'dae0de',layer='M')
                    f.box(0,2.383,sign*.311,.032,.133,.439,'587389',layer='M')
            else:
                for j in (-1,1):
                    f.box(.016,3.474+j*.218,j*.122,.189,.159,.176,'919694','d0d0ce')
                    f.box(.118,3.493+j*.218,j*.122,.032,.13,.131,'414746',layer='M')
        for x,zz in [(11.52,23.843)]+([(24.967,13.338)] if side<0 else []):
            f=Frame((x,7.112+side*zz),layer='M')
            for dx in (-.286,.286):
                f.box(dx,.018,0,.055,.232,.567,'434647')
                f.box(dx,.013,0,.154,.036,.613,'37383a',layer='F')
            f.beam((-.363,.203,0),(.354,.389,0),.996,'2c3339',.11)
            f.beam((-.346,.265,0),(.313,.444,0),.924,'343f49',.017,layer='F')
    # East turn. In F986 the wood stops at the change in stone colour.
    end=Frame((QUAD_END,0),(0,1),layer='L')
    low=7.101-QUAD_HALF-QUAD_DEPTH
    _seat_strip(end,low,14.202-low,low+.037,14.172,QUAD_DEPTH)
    # F986/1016. A small upright case behind the near floodlight,
    # with three dark sockets in the stone on the north side. F1046
    # also resolves four low covers between the crest and the lamps.
    f=Frame((24.737,7.101-QUAD_HALF+.326))
    f.box(0,.007,0,.695,.065,.497,'5d6560')
    f.box(0,.071,0,.627,.742,.418,'7b8075','91998f')
    f.box(.318,.114,0,.017,.663,.373,'969990','a4aca3')
    f.box(0,.809,0,.674,.033,.466,'686f66','979f95')
    for j in range(4):
        f.box(.335,.631+.017*j,.003,.012,.006,.286,'515852',layer='F')
    f=Frame((0,0))
    for i in range(3):
        x=19.09+.94*i
        f.rect(x,-9.723,.239,.173,.391,'363934')
        f.rect(x,-9.723,.175,.113,.394,'61625b','F')
    for x,z,w,d in [(18.68,6.214,.211,.284),(18.71,5.437,.207,.282),
                    (17.94,4.781,.236,.177),(17.283,4.69,.275,.192)]:
        f.rect(x,z,w+.027,d+.027,.014,'413b31')
        f.rect(x,z,w,d,.017,'a1aaa1')
        for off in (-1,1):f.rect(x+off*w*.389,z,.012,d*.681,.019,'7d8582','F')
    # Small flush cover in the apron visible between the steps in F986.
    f.rect(31.087,7.194,.661,.673,.032,'61625f')
    f.rect(31.087,7.194,.615,.632,.037,'94938f')
    f.rect(31.087,7.194,.461,.465,.039,'82827e','F')


def _arcade():
    from flight import VC_TOP as top, VC_PITCH as pitch, VC_LIP as lip
    from entry_arcade import FIRST,LAST,END,POST_Z,PITCH,CAP,DOOR,GLASS,WALL
    f=Frame((0,0),layer='L')
    # F353 and F382 resolve the six arches and the free span beyond.
    # The last column is a single return on the outer edge of the apron.
    for j in range(8):
        x=FIRST+j*PITCH if j<7 else END
        base=CAP if j<7 else .41
        f.box(x,base-.012,POST_Z,.368,.084,.452,'636968','939896',layer='M')
        f.box(x,base+.069,POST_Z,.326,.044,.428,'808581','afb3ad',layer='M')
    # Split coursing runs through both exposed ends. On the walkway the
    # three courses sit on the upper landing. Five are visible outside.
    a,b=FIRST-.312,LAST+.321
    mid=(a+b)*.5
    f.box(mid,.009,144.57,b-a,1.125,1.056,'837d72','b4af9f')
    for count,datum,z in [(3,.502,143.989),(5,.014,145.153)]:
        for j in range(count):
            size=(b-a)/14.
            height=(1.158-datum)/count
            for k in range(-1,14):
                u=a+(k+.5*(j%2))*size
                start=max(a,u)
                end=min(b,u+size)
                if end-start<.063:continue
                f.box((start+end)*.5,datum+height*j,z,end-start-.008,height-.006,.148,
                      tint('d2c9b8',.941+.017*((k*7+j*3)%6)),layer='M')
    for x in (a,b):
        for j in range(5):f.box(x,.014+j*.2288,144.57,.084,.223,1.106,'ccc3b4',layer='M')
    f.box(mid,1.144,144.57,b-a+.109,CAP-1.144,1.337,'bcb5a6','dedacc')
    # The long planted strip stops at the large gap. Low coping and
    # the separate steel marker are both outside the clear stair width.
    f.box(mid,.005,147.385,b-a,.317,.123,'838078','b3aa9a')
    for x in (a+.069,b-.069):
        f.box(x,.006,146.289,.129,.306,2.196,'838078','b3aa9a')
    # Align terraces with the same ground samples used by the feet.
    f.box(227.125,-.012,140.01,44.75,top+.012,7.48,'83827e','a6a193')
    f.box(208.055,-.012,129.385,6.61,top+.012,13.77,'868580','9b998f')
    stepX=(204.75+a)*.5
    for k in range(4):
        y=top-.125*k
        z=lip+k*pitch
        if k==0:
            # The lower three granite treads and nosings come from
            # the landing batch, with their heights matched to this one.
            f.box(stepX,.001,z+pitch*.5,a-204.75,y-.001,pitch,'807e73','a6a194')
            f.rect(stepX,z+.335,a-204.75,.048,y+.002,'d0cabc','M')
        for dz in (.221,.241,.261):
            f.rect(stepX,z+dz,a-204.75,.011,y+.003,'67655d','F')
        for j in range(1,8):
            f.rect(204.75+j*(a-204.75)/8.,z+.186,.009,.368,y+.002,'68645d','F')
    # A pale edge stone continues past the four risers. Its low west
    # return transitions into the sloped connection to the existing path.
    f.box(204.844,.004,134.018,.317,top+.032,22.616,'a39e8f','dbd6c8')
    f.box(204.843,top+.036,134.018,.321,.017,22.616,'bcb6a7','e4dec9')
    y=.006
    for corners in [
        ((203.25,y,118.5),(203.25,y,144.125),(204.75,top,144.125),(204.75,top,122.5)),
        ((203.25,y,118.5),(204.75,top,122.5),(211.36,top,122.5),(211.36,y,118.5)),
        ((249.50,top,136.27),(249.50,top,143.75),(254.,y,143.75),(254.,y,136.27)),
        ((b,top,143.75),(b,y,145.125),(249.50,y,145.125),(249.50,top,143.75)),
        ((249.50,top,143.75),(249.50,y,145.125),(254.,y,143.75))]:
        if len(corners)==4:face(corners,'a5a298','L')
        else:face([*corners,corners[-1]],'a5a298','L')
    for x,z,w,d in [(DOOR,136.47,3.181,.218),(DOOR,137.61,3.209,1.096)]:
        f.rect(x,z,w,d,top+.022,'454540','M')
    # Folded aluminium jamb linings and shallow paving returns below
    # the fixed glazing. Both interior doorway leaves stay visible.
    for sign in (-1,1):
        f.box(DOOR+1.596*sign,.519,136.063,.054,2.716,.373,'646b6d','848983',True,layer='M')
        f.box(DOOR+2.382*sign,.512,136.281,1.524,.098,.177,'817d70','a9a390',layer='M')
    f.box(DOOR,3.206,136.04,3.192,.076,.408,'726e62','929086',True,layer='M')
    # Low sill and the small flush rectangular lights in the paving.
    f.box((GLASS+WALL)*.5,top,136.284,WALL-GLASS,.179,.189,'9d8d76','cbbca3',layer='M')
    for j in range(12):
        for z in (137.89,142.275):
            x=218.15+j*2.657
            f.rect(x,z,.143,.148,top+.006,'595851','M')
            f.rect(x,z,.092,.096,top+.007,'989e8f','F')


def _library():
    # The sill left of the door crosses the face of the doorway,
    # not the path. In F700 and F767 the first floor is in continuous
    # shadow behind it. In F733 there is no full-height return in front.
    span=LIB_SOUTH-LIB_FOLD
    screen=Frame((LIB_SCREEN,LIB_FOLD),(0,-1),layer='L')
    for i in range(16):
        for k,t in enumerate((.224,.502,.674,.856)):
            if k==2 and i%3==1:continue
            x=-(i+t)*span/16.
            col=('8c8e78','676f65','b1ae96','42484b','cac5b5')[(i+2*k)%5]
            dep=(.157,.262,.116,.216)[k]
            screen.box(x,LIB_SILL,dep*.5-.008,.046,8.664-LIB_SILL,dep,col,
                       tint(col,1.06),layer='M')
            face([screen.p(x+dx,y,dep+.003)
                  for dx,y in ((-.021,LIB_SILL),(.021,LIB_SILL),(.021,8.596),(-.021,8.596))],
                 tint(col,1.19),'F')
    # The long narrow soffit behind the trim meets the existing small
    # canopy. Fold back into the north end, leaving the door swing clear.
    def return_strip(u,y,w,h,inner,outer,*args,**kwargs):
        reach=LIB_SCREEN+outer-inner
        assert reach>.03
        screen.box(u,y,outer-reach*.5,w,h,reach,*args,**kwargs)
    return_strip(-span*.5,LIB_SILL-.098,span,.138,121.104,.314,'303941','5e605b',True)
    screen.box(-span*.5,LIB_SILL-.037,.334,span,.116,.084,'d8d5c4','e5e3ce',True)
    screen.box(-span*.5,8.568,.146,span,.134,.331,'343a3e','5a605e',True)
    return_strip(-span*.5,8.775,span,.152,121.244,.358,'2a343e','505453',True)
    # From the south the dark end panel is hidden behind the corner
    # post. At the north fold (F717/733/745) the glazing continues
    # through the recess. A full-depth panel blocked the view of the
    # next bay and cast a second, solid return into the mirror above.
    return_strip(-span+.031,LIB_SILL,.107,5.243,121.132,.328,'2a3033','606764')
    screen.box(-.031,LIB_SILL,.208,.064,4.721,.238,'272e33','606764')
    for u in (-span+.031,-.031):
        screen.box(u,LIB_SILL-.029,.331,.069,4.668,.072,'c7c7bf')
    for j in range(17):
        return_strip(-j*span/16,LIB_SILL-.114,.026,.022,121.205,.281,'222831',layer='F')
    # Continuous spandrel and a shallow shadow gap at the fold of
    # the head. Do not cover the reading room glass and seating below.
    f=Frame((121.79,LIB_FOLD),(0,-1),layer='M')
    n=LIB_FOLD-28.331
    # F717, F733, F745. A continuous dark head with a thin drip on
    # its lower edge. Carry both courses round the change of depth to
    # the projecting screen, independently of the 3.39 m silver sill.
    f.box(n*.5,8.184,-.14,n,.614,.453,'24292d','353b3e',True)
    f.box(n*.5,7.569,.061,n,.624,.125,'171e26','292d2f',True)
    f.box(n*.5,7.512,.086,n,.06,.102,'8f8f82','9b9c91',True)
    f.box(n*.5,8.178,.082,n,.054,.108,'0d141e','191f23',True)
    return_strip(.027,7.563,.084,.764,121.835,.364,'1b202a','353839',True)
    return_strip(.027,7.506,.085,.057,121.835,.371,'87877c','949185',True)
    return_strip(-span*.5,7.531,span,.662,121.84,.365,'151a24','252831',True)
    screen.box(-span*.5,7.476,.34,span,.061,.096,'939185','a8a395',True)
    return_strip(-span*.5,8.191,span,.375,121.975,.36,'252d36','333942',True)
    screen.box(-span*.5,8.172,.361,span,.056,.041,'141c25',layer='M')
    # Close the small open arris where the two separate extrusions
    # end. The north and east cassettes keep their different exposures.
    coping=Frame((126.45,28.34),layer='L')
    coping.box(.118,18.47,-.117,.331,4.33,.323,'bec5c6','e6e6e1',True)
    coping.box(.109,18.534,-.311,.354,4.276,.057,'606c79','a8b2b2')
    coping.box(.311,18.529,-.122,.052,4.334,.361,'dce0dc','dedfd8')
    coping.box(.064,17.894,-.067,.557,.669,.554,'293447','797d84')
    # The mechanical screen, cappings and glass share the new arris.
    east=123.06+LIB_REACH
    f=Frame((east,76.795),(0,-1))
    # Match the actual joints of the glazed lights and crown above.
    for j in range(1,LIB_BAYS):
        x=j*LIB_PITCH
        for y in (13.63,15.867,17.033):
            f.box(x,y,.154,.047,.052,.055,'c6cecb',layer='F')
    # Keep the long silver head tight to the dark roof break.
    f.box(24.22,22.608,.215,48.47,.122,.186,'e0e2e1','ebebe6',True,layer='L')
    # Narrow dark blue band at the change of plane and the vertical
    # shadow beneath the metal-clad head. F696–713.
    for plane,w in [(f,48.455),(Frame((east,28.34),(-1.,0.)),65.76+LIB_REACH),
                    (Frame((57.30,76.795)),65.76+LIB_REACH)]:
        plane.box(w*.5,17.987,.339,w,.491,.036,'404b71','354355',True,layer='L')
        plane.box(w*.5,18.475,.344,w,.084,.068,'182431','a2abb2',True,layer='L')
        plane.box(w*.5,9.436,.167,w,.078,.109,'abb7b9','cbd0ce',True,layer='L')
    # Keep the east doorway and its visible dark mat clear.
    for side in (-1,1):
        z=51.88+side*2.466
        f2=Frame((121.151,z))
        f2.box(.403,.071,0,1.19,3.107,.142,'666861','94978f')
        f2.box(1.022,.076,0,.066,3.105,.165,'b5b3a9',layer='F')
    mat=Frame((124.151,51.88))
    # Narrow bronze return and light anodized jamb around the doorway.
    mat.box(-1.817,2.732,0,.311,.412,5.096,'a39f93','cdc7b8',True)
    for a in (-1,1):
        mat.box(-1.852,.08,2.332*a,.286,2.722,.372,'b5afa0','d5d4cc')
    # Dark paving continues behind the projecting screen south of the door.
    mat.rect(-.989,14.12,3.767,19.922,.064,'696668','M')
    for j in range(12):
        mat.rect(-.989,4.355+1.61*j,3.765,.016,.067,'383839','M')


def _community():
    # The upswept edge in 868-927 belongs to AB. Retain the CC lobby’s
    # existing straight leading edge and small curtain-wall joint covers.
    f=Frame((154.359,-8.955),layer='F')
    for j in range(1,24):
        x=j*47.164/24
        for y in (16.391,17.444,18.497,19.55):
            f.box(x,y-.044,.013,.092,.088,.056,'afb8b6','d2d4ce')


def _avenue():
    # Narrow paving strips facing the trees outside the two parallel walks.
    # Stop ahead of the water feature and at the eastern plaza.
    for z,direction in ((-4.97,-1),(19.96,1)):
        f=Frame((47.34,z),layer='M')
        for j in range(24):
            x=(j+.5)*3.04
            f.rect(x,0,3.027,.278,.073,tint('a85b42',.962+.017*(j%4)))
            f.rect(x,.164*direction,3.024,.05,.077,'cab8a2','F')
            f.rect(x,-.166*direction,3.024,.046,.074,'695650','F')


def _crossing_edges():
    # IMG_8997: low grey dressed kerb, dropped through the zebra.
    # Tie into the actual landmark apron and public-side path heights.
    # All raised ends are outside the 5.72 m wide painted opening.
    f=Frame((166.10,0),layer='M')
    for z,floor,side in ((202.89,.054,-1),(212.17,.085,1)):
        for sign in (-1,1):
            for j in range(17):
                a=2.94+j*1.12
                b=a+1.111
                def point(x,d,top):
                    h=floor+.003+min(1.,(x-2.94)/1.73)*(.116-floor)
                    return f.p(sign*x,h if top else .041,z+d*side)
                for d,e,c in ((-.099,-.077,'a6a6a0'),(-.077,.11,'969893')):
                    face([point(a,d,1),point(b,d,1),point(b,e,1),point(a,e,1)],c,'M')
                for d in (-.099,.11):
                    face([point(a,d,0),point(b,d,0),point(b,d,1),point(a,d,1)],'696c69','M')
                for x in (a,b):
                    face([point(x,-.099,0),point(x,-.099,1),point(x,.11,1),point(x,.11,0)],'626561','M')
        # Estimated buff indicators on the two landings. Use a single
        # fine-distance sector for the raised studs and keep the mat flush.
        for i in range(12):
            u=(i-5.5)*.386
            v=z+.47*side
            f.rect(u,v,.382,.391,floor+.005,'b6a076' if i%3 else 'b39d77')
            for a in range(5):
                for b in range(4):
                    x=u+(a-2)*.074
                    s=v+(b-1.5)*.089
                    f.rect(x,s,.041,.048,floor+.009,'88744f','F')
                    f.rect(x,s-.007,.032,.031,floor+.012,'d3bf91','F')
    for side in (-1,1):
        # The dark line sits on asphalt, outside the stop bars.
        for j in range(7):
            x=side*(5.8+j*2.37)
            f.rect(x,203.099,2.345,.046,.047,'484847')
            f.rect(x,211.914,2.345,.043,.047,'474849')
            f.rect(x+1.18,207.5,.016,8.81,.046,'595856')
        # The glass kiosk sits on an existing island. Finish the curb
        # return on the base itself, away from the barrier and reader.
        k=Frame((166.10+side*44.04,173.305),layer='F')
        for j in range(6):
            k.box((j-2.5)*1.095,.098,1.984,1.088,.028,.054,'636966','aaa9a0')
        for j in range(4):
            k.box(-side*3.298,.098,(j-1.5)*.965,.061,.028,.954,'636966','aaa9a0')


def _sills():
    # Existing door planes, not approximate building centres. IMG_9017/18
    # and 9002 show the slotted shoe grate and silver returned frames.
    # None of these surfacing parts contributes to the blocking mask.
    adm=Frame((211.263,52.78),(0,1),layer='F')
    adm.rect(0,1.02,5.76,1.38,.261,'464b4b')
    for j in range(34):
        adm.rect(0,.354+j*.0404,5.718,.012,.264,'747978')
    for x in (-2.861,-1.433,0,1.433,2.861):
        adm.rect(x,1.02,.017,1.379,.265,'9a9d99')
    for x in (-1.93,-.19,.19,1.93):
        # Keep the existing four stainless pulls, return them into the door.
        for y in (.889,1.368):
            adm.box(x,y,.069,.043,.034,.128,'a1a6a5','d9dcd7')
    for f,w,y,h in ((adm,6.24,.258,2.731),
                    (Frame((121.476,51.88),(0,-1),layer='F'),4.02,.092,2.543),
                    (Frame((167.20,-10.574),layer='F'),4.18,.101,2.764)):
        f.box(0,y,.061,w,.017,.11,'646963','b6b9b4')
        for side in (-1,1):
            f.box(side*(w*.5-.018),y,.047,.036,h-y,.083,'797f80','bbc0be')
        f.box(0,h,.074,w,.047,.097,'858e90','c4c7c2',True)
        for i in (-1.5,-.5,.5,1.5):
            f.box(i*w*.25,h-.116,.064,.269,.061,.084,'969e9e','bfc1bf',True)
    # Return the deep, dark library head to the reveal. A thin metal bead
    # separates the soffit panels, retaining the surveyed folding screen.
    for j in range(5):
        x=121.72+.136*j
        for z in (50.71,53.05):
            adm_local=Frame((x,z),layer='F')
            adm_local.box(0,2.708,0,.019,.029,2.327,'93938b','7c807b',True)


def build():
    _tower()
    _poles()
    _basin()
    _lawn()
    _arcade()
    _library()
    _community()
    _avenue()
    _crossing_edges()
    _sills()
