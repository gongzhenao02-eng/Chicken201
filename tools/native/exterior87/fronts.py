"""Details constrained by projected corners, in local metres. No image decals."""
from math import sin,cos,pi
from mesh83 import Frame, face, tint
from flight import IB_WEST, IB_EAST

# Slender mast centres on the two returns of the IB entrance court.
MASTS=((-162.03,186.927),(-135.533,186.71),(-160.21,170.73),(-137.453,170.49))
SIGNS=((-171.621,168.11),(-135.642,168.706))
# Ring 02:33.5, west-to-south 00:33. The long axis runs towards the gate.
ISLAND=(-149.18,189.15,4.45,6.38)
WEST_BEDS=((25.875,46.179),(56.963,85.214))
# Outer limits in F690, 700, 713. Clear sightline to the entry at 51.88 m.
# Keep a narrow walk alongside the recessed reading room.
LIB_BEDS=((125.94,130.987,30.032,46.944),(126.897,130.987,56.862,77.719))


def lamp(f,h,sign):
    f.post(0,0,.04,.136,.176,'737c80',8)
    f.post(0,0,.164,h-.164,.087,'d1d5d3',8,.049)
    for y,d,w in [(h-.077,sign,2.44),(h*.68,-sign,1.97)]:
        f.beam((0,y,0),(w*d,y+.365,0),.061,'c0c9cb',.076)
        f.box(w*d,y+.337,0,.661,.104,.225,'919b9e','d3d7d5',True)
        f.rect(w*d,0,.536,.18,y+.335,'e5e6d9','F')
    f.box(0,.16,0,.155,.52,.148,'adb7b9',layer='F')


def innovation():
    # Frames 1088–1140. The white head runs past the two stepped plant
    # floors. The clear gap above the timber soffit remains open to the sky.
    f=Frame((0,0),layer='L')
    def band(x1,x2,y,z,h,d,col,layer='L',base=True):
        f.box((x1+x2)/2,y,z,x2-x1,h,d,col,'e3e2d9',base,layer)
    band(-171.506,-65.11,20.49,150.998,1.184,4.694,'e0e1dc')
    band(-171.506,-157.274,16.41,153.657,4.125,.182,'e4e4dc')
    band(-173.49,-65.11,16.426,154.28,.953,.23,'dedfd9')
    band(-173.49,-65.11,17.37,154.39,.074,.14,'f5f2ec','M')
    band(-157.27,-141.17,20.441,151.453,.086,3.778,'e6e6df')
    # The south wing overhang has a continuous shadowed underside.
    # Return to the original ground-level colonnade, not the path below.
    band(-199.86,-157.26,4.639,154.619+IB_WEST/2,.169,IB_WEST+.117,'a3a298')
    band(-140.967,-61.091,4.543,150.846+IB_EAST/2,.251,IB_EAST+.233,'78442a')
    band(-199.69,-157.194,4.414,154.626+IB_WEST,.287,.209,'adafa9')
    band(-140.941,-61.064,4.439,150.803+IB_EAST,.306,.262,'545c5e')
    band(-157.297,-141.096,16.093,154.242,.337,.309,'dfded6')
    for i in range(13):
        f.rect(-157.091+i*1.317,154.214,.018,.321,16.092,'88898a','M')
    # The slot above the entry is open in the head frame. Preserve its
    # rear glazing. Angled sun reaches the top of the recessed return.
    band(-157.267,-141.159,17.412,154.376,.172,.211,'dcdbd7')
    for i in range(25):
        f.rect(-100.941,150.93+.0736*i,79.897,.014,4.537,'553729','M')
    # Inset horizontal louvres and darker vertical bays. Full-depth corner
    # returns avoid a floating white strip when seen from the west entrance.
    band(-141.1,-65.16,17.41,150.245,3.07,.216,'4a5963')
    band(-141.1,-65.16,17.28,152.184,.147,4.236,'969893')
    for x,dx in [(-140.89,.39),(-65.37,.42)]:
        f.box(x,16.31,150.808,dx,4.22,5.042,'dfe0dc')
    for i in range(18):
        x=-140.98+4.204*i
        band(x,x+2.656,17.41,153.042,3.061,.123,'505a5f')
        for j in range(2):
            f.box(x+j*2.651,17.38,153.207,.095,3.109,.222,'e1e2df')
        for j in range(15):
            # The recessed metal lips read as a continuous light band from
            # a distance. Keep the dark reveal between individual bays.
            f.beam((x,17.49+j*.21,153.228),(x+2.651,17.49+j*.21,153.228),
                   .107,'c6cecf',.143,'M')
        f.box(x+3.46,17.39,150.608,.081,3.106,.46,'c2c6c5',layer='M')
    # Warm folded soffit continues across the east wing. The timber on the
    # atrium itself is the source mesh with calibrated material and recesses.
    for i in range(24):
        x=-141.153+3.1563*i
        f.rect(x+1.576,152.739,3.152,3.204,16.124,tint('b96543',1.-.006*(i%4)))
        f.box(x+1.575,16.085,154.211,3.148,.362,.307,'d6d7d2','e2e2de',True)
        f.box(x+1.575,16.29,151.397+IB_EAST,3.15,.107,.19,'52585a',layer='M')
    # Alternate pale ceramic spandrels and clear, narrow vision lights on
    # the south lab wing. Keep the mullions and original sun blades.
    for i in range(48):
        x=-140.96+1.665*(i+.5)
        if i%3==1:
            for bottom,top in [(4.89,7.91),(9.08,11.59),(12.84,15.46)]:
                f.box(x,bottom,151.004+IB_EAST,1.475,top-bottom,.035,'c0c8cd',layer='L')
        if i%3==2:
            for h in (7.87,11.53,15.43):
                f.box(x,h,151.03+IB_EAST,1.519,.25,.075,'454e55',layer='M')
    # Seat the short rakes into the existing stepped rooftop of the west wing.
    # Short plant-room recess to the west of the taller frame.
    band(-187.52,-171.448,16.312,153.28,1.573,.649,'dddcd7')
    band(-186.842,-174.307,16.496,153.628,.642,.12,'8a9190')
    band(-186.842,-174.307,17.101,153.714,.074,.226,'565e5e')
    band(-187.521,-171.446,17.82,153.317,.073,.79,'e4e3de')
    band(-187.52,-186.64,16.312,151.002,1.572,4.557,'d6d6ce')
    # Reflective safety boxes and small inspection lights at the edge of
    # the existing drive. Never place fixed obstructions in the travel lanes.
    for i,(x,z) in enumerate(MASTS):
        lamp(Frame((x,z),layer='M'),8.613 if i<2 else 7.518,1 if i%2==0 else -1)
    for side in (-1,1):
        q=Frame(ISLAND[:2],layer='M')
        for z in (-3.18,.0):
            x=side*(.814 if z<0 else .922)*ISLAND[2]
            # The broad metal back of the lamp guard remains unmarked.
            shield=q.sub(x,z,turn=-.46*side,layer='M')
            shield.box(side*.133,.148,0,.216,1.579,.621,'a6afb7','cdd0d2',True)
            shield.box(side*.014,.17,.272,.076,1.531,.05,'737b82')
            q.box(x,.135,z,.242,1.126,.256,'a9b2b4','dddcd4')
            q.box(x,1.206,z,.258,.068,.271,'515959','d5d9d6')
            q.beam((x,1.181,z+.19),(x-.173*side,1.631,z+.22),.068,'606664',.074,'F')
            q.box(x-.181*side,1.641,z+.212,.215,.163,.226,'536167','858d90',True,layer='F')
            q.box(x-.181*side,1.648,z+.338,.162,.121,.028,'273642',layer='F')
        # Wayfinding backs at the head of the formal planting beds.
        x,z=SIGNS[int(side>0)]
        f.box(x,.074,z,1.171,1.611,.166,'253341','4d5c60',layer='M')
        f.box(x,.142,z+.091,1.148,.225,.028,'99a4a5',layer='M')
        f.box(x,.067,z,1.31,.126,.541,'919591',layer='M')
        for i in range(4):
            f.box(x,1.349-.216*i,z+.093,.846-(i%2)*.17,.052,.018,'bcc6cb',layer='F')
    # Shallow arc cut in the west lawn, with the low, two-panel litter
    # bin visible on its tangent at the left of the moving view.
    q=Frame((-167.572,188.09),(.467,-.884),'M')
    q.box(0,.041,0,1.184,.134,.443,'363d3c')
    for x,c in ((-.281,'85493b'),(.281,'5b737b')):
        q.box(x,.155,0,.525,.696,.415,'343c39')
        q.box(x,.186,.21,.423,.484,.012,c)
        q.box(x,.721,.209,.388,.094,.014,'191f1d')
        q.box(x,.876,0,.568,.085,.507,'454b4a','98958b')
    # F1088,1095,1106. The outer planter is round at the north-west
    # corner. Two inner arcs bound the drop-off, close to the mast bases.
    # The lane is through at the head. The heel runs into the footway.
    def turn(cx,cz,radius,sign,hedge):
        def pt(i,d,y):
            a=max(i,0)*pi/44
            return (cx+sign*(radius+d)*cos(a),y,cz-(radius+d)*sin(a)-min(i,0)*.573)
        n=-24 if not hedge else -22
        for i in range(n,22):
            for l,r,y,h,c in ((-.008,-.008,.014,.141,'76756c'),(-.008,.197,.141,.141,'bebdb6'),
                              (.197,.204,.141,.023,'686861'),(.204,.392,.039,.039,'898a88')):
                face([pt(i,l,y),pt(i+1,l,y),pt(i+1,r,h),pt(i,r,h)],tint(c,.992-.023*(i%3)),'M')
            if i%2==0:
                # Expansion joints run across the coping, never across
                # the pavement used by the pedestrians.
                face([pt(i,0,.142),pt(i+.041,0,.142),pt(i+.041,.19,.142),pt(i,.19,.142)],'71706b','F')
            if not hedge:continue
            for j,(start,end,y,h,col) in enumerate(((-2.35,-.57,.18,.427,'535f34'),
                       (-.57,-.21,.427,.393,'596732'),(-.21,-.12,.393,.287,'40562c'),
                       (-.12,-.085,.287,.022,'354426'))):
                # Continuous clipped inner leaf mass behind the granite.
                face([pt(i,start,y),pt(i+1,start,y),pt(i+1,end,h),pt(i,end,h)],
                     tint(col,.959+.089*sin(i*.693+j*.51)),'M')
    turn(-172.241,184.193,5.045,1,True)
    turn(-166.273,184.28,5.042,1,False)
    turn(-132.00,184.28,5.042,-1,False)


def administration():
    # Compare F454 (west screen), F582 (oblique south) and F1158 (roof).
    # Existing glazing remains visible between the two bands of fins.
    f=Frame((0,0),layer='L')
    def band(x1,x2,y,z,h,d,c,layer='L'):
        f.box((x1+x2)*.5,y,z,x2-x1,h,d,c,tint(c,1.07),True,layer=layer)
    for x in (209.18,224.69):
        f.box(x,4.18,87.31,.697,11.99,1.101,'cbc7ba','ddd9d0',True)
    for y,h in [(4.18,1.81),(8.662,1.981),(13.623,1.742)]:
        band(209.17,221.62,y,87.094,h,.556,'b6ad99')
        band(221.62,224.43,y,87.042,h,.406,'4d5556')
        band(209.25,224.41,y+h-.029,87.38,.089,.358,'535858','M')
    for lo in (6.06,10.77):
        for k in range(4):
            band(209.47,224.45,lo+k*.729,87.389,.088,.815,'374043')
        for k in range(10):
            f.box(209.74+1.563*k,lo,87.696,.042,2.269,.041,'555754',layer='M')
    band(208.828,225.039,15.368,87.345,.808,1.24,'d5cdbf')
    band(209.56,224.37,15.29,87.285,.141,1.04,'454d4e','M')
    for j in range(17):
        x=209.084+1.741*j
        lo=16.18 if x<=225.23 else (12.21 if x<231.18 else .314)
        f.box(x,lo,86.996,.108,24.383-lo,.38,'aab1af','dadad2')
    for x in (225.94,230.87):
        f.box(x,.21,87.117,.25,11.63,.769,'4b5355','81898a')
    band(225.82,230.995,11.669,87.074,.353,.685,'4f5959')
    # Clad the south and west rooftop enclosures. The shadow return
    # wraps the existing office parapet, not the main entrance.
    band(216.415,236.121,24.44,82.254,1.576,3.488,'c7c2b3')
    band(211.514,213.074,24.412,39.102,2.49,20.746,'606876')
    band(211.425,213.169,26.881,39.102,.071,20.813,'9b9e9c')
    for j in range(14):
        f.box(211.49,24.489,43.72+j*.391,.068,1.768,.348,'35434b',layer='M')
    # The complete planted strips are visible in F1141/1158/1177.
    # Keep their ground-level greenery accessible on the journal lane.
    from banks87 import blade
    from random import Random
    brush=Random(1158177)
    for z0,z1 in WEST_BEDS:
        z=(z0+z1)*.5
        # Low grass is traversable. The original narrow hedge meshes now
        # meet the screen, within the existing solid edge of the AD footprint.
        f.box(205.48,.021,z,5.813,.058,z1-z0,'6d7064','555f37')
        f.box(202.588,.052,z,.073,.042,z1-z0,'727166','928d7f',layer='M')
        for u in (z0+.035,z1-.035):
            f.box(205.415,.056,u,5.612,.046,.073,'858775','a4a392',layer='M')
        # Scattered short tips above the continuous ground cover. Keep
        # the clipped evergreen row separate, behind the low strip.
        for j in range(round((z1-z0)*8.86)):
            x=brush.uniform(202.781,206.87)
            u=brush.uniform(z0+.118,z1-.118)
            for b in range(5):
                blade(f,x,u,.072,b*2.4+x,brush.uniform(.116,.263),
                      brush.uniform(.087,.244),brush.uniform(.044,.11),
                      brush.choice(('6c772c','6f753b','776839','857643','8c9344')),
                      'M' if b<2 else 'F')
        for j in range(round(z1-z0)):
            d=(z1-z0)/round(z1-z0)
            f.box(207.191,.052,z0+(j+.5)*d,.689,.283+.022*(j%3),d+.004,
                  tint('3c4c2c',.97+.052*(j%3)),'475d2c',layer='M')


    # Short dark wayfinding blade at the northern corner of the entry.
    f.box(202.998,.08,45.991,.221,.961,.165,'4d5150','79817c',layer='M')
    f.box(202.884,.843,45.991,.016,.095,.126,'9dacad',layer='F')
    # The white trunks and bushes form one continuous backdrop along
    # the short path north of the glass screen. Leave the through-walk.
    f.box(229.012,.012,22.601,50.91,.048,2.693,'64694f','485636')
    f.box(229.012,.028,21.26,50.911,.047,.09,'7b7c76','abafa6',layer='M')
    f.box(229.012,.028,23.951,50.911,.047,.09,'7b7c76','a5a497',layer='M')


def library_court():
    # Lime edging, darker recessed soil and two short staggered hedges.
    # The existing portal, entry mat, hard paving and narrow trees are retained.
    from banks87 import blade
    from random import Random
    f=Frame((0,0),layer='L')
    r=Random(700)
    for k,(x0,x1,z0,z1) in enumerate(LIB_BEDS):
        z=(z0+z1)/2
        f.box((x0+x1)/2,.024,z,x1-x0,.082,z1-z0,'676759','627934')
        f.box(x1-.042,.076,z,.086,.043,z1-z0,'72715f','959280',layer='M')
        for a in (z0+.04,z1-.04):
            f.box((x0+x1)/2,.076,a,x1-x0-.18,.043,.081,'72715f','878573',layer='M')
        if not k:
            # Wayfinding slab by the northeast bed. No invented lettering.
            f.box(129.563,.079,46.61,.702,1.254,.102,'3d4440','727971')
            f.box(129.563,.104,46.553,.608,1.153,.023,'42493d',layer='F')
        for j in range(2):
            a,b=((57.343,63.983),(63.983,71.46))[j] if k else ((34.82,40.106),(40.106,46.57))[j]
            centre=(127.986 if k else 127.324)+(0. if k==j else .292)
            f.box(centre,.094,(a+b)/2,1.48,.236,b-a,'797365','afa99a')
            f.rect(centre,(a+b)/2,1.314,b-a-.149,.336,'564d40')
            f.box(centre+1.324,.109,(a+b)/2,1.126,.191,b-a,'494e28','76863c')
            f.box(centre+.823,.115,(a+b)/2,.206,.114,b-a,'303a30','313b38')
            # Seed heads: dry tan against yellow-green, especially F700.
            m=round((b-a)/.213)
            for i in range(m):
                a0=a+.07+(b-a-.14)*(i+.5)/m
                x=centre+r.uniform(-.38,.41)
                for u in range(6):
                    blade(f,x,a0,.32,u*2.4+r.uniform(-.72,.72),r.uniform(.412,.897),
                          r.uniform(.066,.374),r.uniform(.037,.097),
                          r.choice(('aa9468','8a793f','bda675','d7c399','97865b')), 'M' if u<4 else 'F')
                for u in range(3):
                    blade(f,centre+r.uniform(.973,1.737),a0,.267,u*2.1,r.uniform(.148,.281),
                          r.uniform(.09,.20),r.uniform(.082,.139),
                          r.choice(('949f44','667b30','acaf46')), 'F')


def build():
    innovation()
    administration()
    library_court()
