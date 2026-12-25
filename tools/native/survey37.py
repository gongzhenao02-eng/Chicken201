"""Small-scale December fieldwork in local metres. +X east, +Z south.
Dimensions are estimates from site photos, calibrated to the existing campus.
No source photographs, phone locations or EXIF records are bundled in the game.
"""
from math import sin,cos,pi,atan2,hypot,ceil,sqrt
from pathlib import Path
import hashlib,json,struct,gzip,random
import numpy as np
from fieldwork import box,quad,tile,tone,walkgrid,GEOMETRY,ROOT

# A site is identified by the image sequence, not by phone GPS alone. Keep
# wayfinding independent of the university's permanent building identifiers.
FACULTY_BAY=(-322.14,-145.25)
HOOP_PITCH=1.27
SITES=[
 ('rim-drain',279,-76,'弯道排水沟','Track drain','3562–3575','沿内弯看线性排水沟、白色塔灯和矮篱。','Look for the channel, white mast and clipped hedge.'),
 ('spc-east-turn',382.21,-54.54,'体育馆东转角','Sports east turn','3576–3582','车道边可见斜纹禁停区和灰色缘石。','Look for the hatched apron and granite kerb.'),
 ('rear-north',380.7,-197,'看台北梯','North stand stairs','3583–3613','台阶旁有双侧扶手、平台和浅灰色挡墙。','Find the twin rails, landing and pale side walls.'),
 ('tier-back',381,-163,'看台背廊','Rear stand walk','3635–3643','循金属屏风走向看台中间的洞口。','Follow the perforated screen to the underpass.'),
 ('rear-south',380.5,-81,'看台南梯','South stand stairs','3583–3586','对照两端看台的台阶扶手和防滑收边。','Compare the rails and tread edges at both ends.'),
 ('pitch-gate',377.7,-142,'看台东口','East tunnel exit','3628–3635','回头能看到场地、窄排水沟和洞口梁底。','Face the pitch to see the drain and portal beams.'),
 ('north-screen',274,-214,'北网球场边','North tennis verge','3614–3623','网球场外沿的窄路接向东看台。','The outside path leads towards the stand.'),
 ('spc-east',378.667,6.116,'体育馆东池','Sports east basin','3644–3664','草坪东端是浅水池，石沿向四角分开。','Look for the diagonals running to the corners of the shallow pool.'),
 ('spc-bench',303,0,'体育馆长凳','Sports ribbon bench','3665–3698','沿树池看木条坐面、收边和外挑遮阳格栅。','Follow the slats, stone edging and projecting sunshades.'),
 ('spc-west',214,-13,'体育馆西转角','Sports west corner','3699–3711','从树篱和灯杆之间看向玻璃转角。','Look past the hedge to the glass corner.'),
 ('cycle-east',238,-57,'体育馆北车位','North cycle bays','3712–3722','顺着灰砖步道看自行车架与车位。','Follow the grey pavers past the cycle stands.'),
 ('south-screen',269,-82,'南网球场边','South tennis verge','3723–3733','沿球场围网走向跑道边。','Follow the dark windscreen along the path.'),
 ('track-hydrant',269,-108,'跑道西侧花带','Trackside flower border','3734–3747','花带里有消防栓，西边是红色转角窗。','Find the hydrant and the projecting corner windows.'),
 ('bike-ramp',273,-221,'车库玻璃雨棚','Glazed stair canopy','3748–3752','雨棚有斜梁、顶板和地面收口，地下层未开放。','Inspect the inclined frame and entrance. The basement is closed.'),
 ('north-road',210,-234,'北路骑行段','North cycle road','3753–3764','沿着路缘、间断标线和北侧绿篱行走。','Follow the kerb, road markings and hedge.'),
 ('north-bike',222,-228.91,'北侧停车棚','North cycle shelter','3765–3777','沿浅色立柱看雨棚下的红色吊件。','Look for the red fittings under the canopy.'),
 ('stepping-cut',162.315,-228.806,'宿舍汀步','Residence stepping slabs','3780–3789','小块浅灰石板穿过地被，通向楼下。','Individual stone slabs run across the ground cover.'),
 ('north-zebra',149,-232,'北路斑马线','North crossing','3790–3800','观察路缘不锈钢短柱的反光圈。','Look for reflective bands around the bollards.'),
 ('striped-square',207,-192,'条石广场','Striped court','3801–3825','深浅石带横穿庭院，红框下有斜撑。','Dark bands cross the court beside the angled supports.'),
 ('red-reveal',107,-182,'红框斜撑','Red bay braces','3826–3839','观察红色折板、后退的玻璃和支柱。','Look for folded panels and recessed glass.'),
 ('seat-wall',86,-174,'庭院坐墙','Courtyard seat wall','3840–3861','树下长凳前留出一条窄排水槽。','A slot drain runs along the bench.'),
 ('red-lobby',201,-151,'红门前庭','Red entrance court','3862–3882','红色门套、灰玻璃和窄铺地围成入口。','The red portal frames a recessed entry.'),
 ('track-corner',268,-126,'红窗转角','Trackside red bay','3883–3891','从林下小路向西看外挑的窗框。','Look west towards projecting window boxes.'),
 ('east-beds',229,-105,'宿舍花境','Residence planting beds','3892–3916','低矮花境按块分开，石板间留缝。','Find the low planted blocks and open joints.'),
 ('res-directory',151.16,-103.85,'宿舍导览牌','Residence directory','3917–3932','导览牌在小路一侧，旁边有树木支撑。','Find the directory and the nearby tree braces.'),
 ('tree-axis',149,-83,'宿舍林道','Residence avenue','3933–3954','沿两排行道树向南前往社区中心。','Go south between the two rows of trees.'),
 ('quad-lawn',-20,-38,'学术草坪','Academic lawn','4952–4956','从草坪边缘观察支撑木和白色树干。','Look from the lawn towards the tree supports.'),
 ('ab-plinth',-56,36,'学术楼檐下','Academic portico','4957–4967','观察弧形幕墙下的深檐和花池。','Look under the eaves at the curved facade.'),
 ('ib-entry',-137,154,'创新楼南阶','Innovation south steps','4968–4983','入口外是浅色踏面、扶手和深蓝标牌。','Find the pale steps, rails and navy sign.'),
 ('ib-side',-57,136,'创新楼东转角','Innovation east corner','4988–4995','体量交界处留有通往檐下的窄路。','A short paved walk leads around the facade.'),
 ('ib-rail',-108,114,'水廊栏杆','Waterside rail','4996–5008','沿栏杆看圆柱、金属夹和木色檐底。','Look for the columns, steel clips and soffit.'),
 ('water-fingers',-126,89.9,'创新楼水阶','Innovation water steps','5009–5015','深色挡墙之间是浅色水阶和碎石槽，请在岸上观赏。','See the stone fins and gravel strips from the bank.'),
 ('parasol-row',-146,45,'蓝伞桌椅','Blue parasol tables','5016–5026','金属网椅和折起的蓝伞沿水边排列。','Notice the slatted chairs and folded blue parasols.'),
 ('ab-rill',-121,19,'教学楼树池','Academic tree wells','5027–5044','条形树池与铺地间留有窄槽。','Find the joints around the planting beds.'),
 ('pond-crossing',-182,-23.86,'水亭东桥','East pavilion bridge','5045–5060','沿窄桥向西，留意桥头与水边的收口。','Walk west past the edging along the bridge.'),
 ('pond-trees',-211.4,-53,'北池树阵','North basin trees','5061–5088','近看凹槽花池、支撑杆和分格石材。','Look for fluted planters, braces and slab joints.'),
 ('quay-turn',-211.5,-88.5,'北岸转角','North quay turn','5089–5097','从栈桥转上北岸步道。','Turn from the crossing onto the northern bank.'),
 ('east-pier',-170,-81.42,'东木平台','East timber landing','5098–5106','平台边缘和草地之间有排水带。','A drainage strip separates the deck and planting.'),
 ('service-passage',-328,-151,'林间窄巷','Woodland passage','5107–5118','弯管栏杆沿树篱排列。','Hoop rails follow the hedge.'),
 ('dome-avenue',-237,138,'天文台树径','Observatory avenue','5126–5132','沿两列白干树和圆形地被向南。','Follow the whitewashed trunks south.'),
 ('dome-rise',-237,161,'天文台坡阶','Observatory rise','5133–5136','从方砖路走上缓坡石阶，前面是银色穹顶。','Climb the stone treads towards the dome.'),
 ('assembly-lane',-47,-143,'学术楼北路','Academic north lane','4026–4040','在过街处找白色单臂灯和蓝色路牌。','Look for the single-arm lamp and navy direction sign.'),
]
def stops():
    return tuple((key,x,z,zh,en,body,note) for key,x,z,zh,en,src,body,note in SITES)

# Each polyline is independently checked against the eroded stand grid. Paths
# under the projected roofs and across ponds stay on their authored surfaces.
# Width describes the strip of paving, not the width of free movement.
LINES=[
 ('east-stand',2.17,[(380.895,-206),(381.238,-143),(380.259,-136.76)]),
 ('east-stand',1.453,[(380.259,-136.76),(379.76,-130.14),(379.76,-116.45),
                     (381.836,-111.66),(381.836,-81.779),(382.446,-75)]),
 ('east-stand',3.4,[(382.446,-75),(383.527,-56.671),(384.005,-44.019)]),
 ('sports-east',1.402,[(384.005,-44.019),(383.997,-19),(383.998,-4.011),(383,6)]),
 ('sports-north',3.4,[(207,-56),(244,-56),(269,-56),(287,-54),(304,-50.13),(332,-50.13),
                     (340.764,-54.124),(341.459,-59.278),(344.294,-61.766),
                     (366.2,-61.766),(375.822,-61.633),(382.874,-61.21)]),
 ('track-west',2.7,[(269,-56),(272.536,-65.832),(272.45,-74.914),(269,-81.912),(269,-92),(269,-141),(269,-188),(269,-224)]),
 ('sports-west',3.2,[(214,-55),(214,-28),(214,6)]),
 ('tennis-path',2.1,[(248,-99),(266,-99),(269,-99)]),
 ('stand-mouth',3.25,[(379,-142),(388,-142)]),
 ('north-approach',3.3,[(265,-222),(269,-226),(302,-228),(341,-228),(378,-223)]),
 ('northern-kerb',2.1,[(43,-221.8),(140,-224.1),(151,-228.73)]),
 ('northern-kerb',1.05,[(151,-228.59),(259.5,-228.59)]),
 ('west-court',3.6,[(38,-216),(38,-144),(38,-60)]),
 ('res-cross',3.6,[(39,-142),(139,-142),(156,-146),(235,-146)]),
 # Facing doors on C and D. The walk to H meets the dark paving
 # at right angles, a whole planting bed south of the D junction.
 ('res-north',3.4,[(41,-179),(97,-179),(140,-179),(148,-178.747)]),
 ('res-north',3.4,[(148,-187.773),(198,-187.773),(198,-181.863),(267.62,-181.863)]),
 # The E/F and A/B approaches are staggered by one planting bed.
 ('res-south',3.151,[(37,-99.119),(108.641,-99.119),(146.081,-99.119)]),
 ('res-south',3.077,[(149.919,-103.335),(188.546,-103.335),(214.26,-103.335)]),
 ('res-south',3.079,[(223.41,-100.486),(250,-100.486),(267.64,-100.486)]),
 ('res-central',3.8,[(148,-225),(148,-213),(148,-183.614),(153.938,-183.614),
                      (153.938,-138.354),(148,-138.354),(148,-111),(148,-57)]),
 # 3882. The former second continuous avenue at x=140 crossed
 # the grass. The actual short secondary walk turns under C.
 ('res-track-link',3.212,[(234.36,-142.41),(267.648,-142.41)]),
 ('res-track-link',.881,[(259.526,-144.016),(259.526,-156.49),(267.648,-156.49)]),
 ('east-west',3.2,[(37,-56),(100,-56),(148,-56),(208,-56)]),
 ('student',3.1,[(-40,-96),(35,-96),(36,-60),(36,-10)]),
 ('academic-west',3.7,[(-53,-155),(-53,-90),(-52,-56),(-52,-2),(-52,63),(-50,95),(-49,155)]),
 ('academic-east',3.1,[(21,-91),(21,-53),(21,-22),(21,62)]),
 ('academic-south',3.2,[(-56,82),(-60,86),(-107,86),(-144,86),(-151,86)]),
 ('ab-trees',2.8,[(-130,-20),(-127,9),(-121,41),(-115,77)]),
 ('lakeside',3.1,[(-153,-21),(-146,7),(-145,34),(-145,80),(-147,88)]),
 # Keep both shoulders outside the raised west steps and planter walls.
 ('ib-west',3.2,[(-206.35,114),(-206.35,149),(-199,155),(-75,155),(-55,153.55)]),
 ('ib-colonnade',2.3,[(-193,113.9),(-151,113.9),(-135,113.9),(-67,113.9)]),
 ('bridge-west',2.35,[(-334,-26),(-295,-26),(-257,-26)]),
 ('conference',2.55,[(-250,-21),(-245,5),(-241,31),(-236,45),(-202,45),(-184,49),(-184,83)]),
 ('north-quay',2.55,[(-276,-88),(-210,-88),(-155,-88),(-126,-88)]),
 ('service-corner',2.4,[(-360,-151),(-310,-151),(-275,-151),(-209,-151),(-144,-151),(-53,-151)]),
 ('west-quay',2.9,[(-310,-84),(-297,-84),(-294,-62),(-306,-60)]),
 ('service-alley',2.1,[(-307,-145),(-307,-104),(-307,-86)]),
 ('dome-walk',3.15,[(-237,100),(-237,130),(-237,157.5)]),
 ('dome-court',2.1,[(-249,155),(-237,155),(-211,155),(-205,150)]),
 ('west-avenue',3.5,[(-53,7),(17,7),(39,7)]),
 ('library-west',3.05,[(31,12),(31,76),(30,141)]),
 ('library-east',3.05,[(130,18),(130,86),(130,147)]),
 ('library-south',3.8,[(35,87),(91,87),(131,87),(203,87)]),
 ('library-ellipse',2.1,[(81+22*cos(t*pi/20),116+13*sin(t*pi/20)) for t in range(41)]),
 ('library-diagonal',2.75,[(66,89),(90,109),(126,142),(131,145)]),
 ('visitor-axis',3.15,[(200,12),(201,85),(201,146),(233,150),(256,150)]),
 ('sports-prom',3.8,[(209,-1.711),(264,-1.711),(339,-1.711),(382.991,-1.711)]),
 ('east-avenue',3.9,[(128,15),(202,15),(261,15),(353,15),(383,15)]),
 ('east-employee',2.7,[(273,16),(273,76),(273,143),(260,151)]),
 ('gate-west',3.2,[(130,218),(130,169),(130,148)]),
 ('gate-east',3.2,[(202,216),(202,166),(201,149)]),
]
SITES += [
 ('garden-seat',54,-54,'学生中心花坛','Student garden beds','3955–3966','在树下看一层花坛和透空底层。','Look under the trees for beds and open ground floors.'),
 ('cloud-seat',11,-96,'白云草地','Cloud lawn','3967–3978','草坪旁有白色曲面装置和矮木凳。','Find the white sculptural forms and timber bench.'),
 ('cobble',28,-68,'卵石树庭','Cobbled grove','3979–3985','树池边使用不规则拼石。','Irregular stone blocks surround the tree wells.'),
 ('low-bay',37,-131,'西侧挑窗','West projecting bays','3986–4007','从步道回望挑窗、矮灌木和浅灰色檐下。','Look back at the bays above the planted verge.'),
 ('supply',32,-163,'北侧服务路','Service walk','4008–4025','此段连接北侧宿舍与服务楼。','Follow the path past the service building.'),
 ('lake-garden',-288,-87,'湖西林荫道','Western grove','5103–5106','沿碎石和木座椅走向北岸。','Pass the gravel beds and seats on the way to the bank.'),
 ('ab-letter',-61,-21,'学术楼镜池','Academic reflecting basin','4958–4962','水池边可见白色字母、红心和蓝色校名缩写。','Look for the lettering beside the water.'),
 ('dome-arc',-249,171,'穹顶环道','Dome circuit','5126、5135','弧形铺地环绕缓坡，内侧有凸起的石边。','Follow the curved kerb around the mound.'),
]
SITES.extend([
 ('stands-high-north',375.7,-179.,'北看台高排','North upper seats','3587–3613','从跑道边沿座席间的台阶上到护栏前。','Take the aisle from the track up to the top rail.'),
 ('stands-high-south',375.7,-101.,'南看台高排','South upper seats','3624–3634','从座椅之间的台阶登高，回望跑道和球场。','Climb between the seats to look back over the track.'),
])

# A westward flight at either end now meets the continuous walkway.
from terrace69 import AISLES,ENDS,STAIRS as STEP_CENTRES,height as stair_height


def aisles(mask,u,v,e,b,k):
    from terrace69 import access
    # Limit the stamp to the stand and the two end flights.
    x0,x1=round(u+(361-e)*k),round(u+(381.76-e)*k)
    z0,z1=round(v+(-211-b)*k),round(v+(-75-b)*k)
    z,x=np.ogrid[z0:z1,x0:x1]
    access(mask[z0:z1,x0:x1],(x-u)/k+e,(z-v)/k+b)


def adjust_shore(pack,rules,flight=False):
    """Move the existing dome intact. The mound and steps share its datum."""
    path=pack/'shore.bin'
    blob=gzip.decompress(path.read_bytes())
    n=struct.unpack_from('<I',blob,12)[0]
    doc=json.loads(blob[20:20+n])
    obs,=[o for o in doc['nodes'] if o['name']=='Observatory']
    p=obs.setdefault('translation',[0,0,0])
    p[1]+=1.12
    rest=bytearray(blob[n+20:])
    import waterfront45
    waterfront45.trim(doc,rest)
    if flight:
        from exterior87.envelope import reading_trim
        reading_trim(doc,rest)
        from exterior87.entry_arcade import shore
        rules['shore']['triangles']-=shore(doc,rest)
    # The 15A door has two feet, and hall69 now owns the gallery trim
    # at 3690 and 3701. Remove the retired primitives from the export,
    # including their mesh records so the shipping triangle count agrees.
    # 034. The old shoreline Portico added a second canopy and a solid
    # panel across the left door. Keep the surveyed AD entry and handles.
    for name in ('Colonnade','SPCTrim','Portico'):
        i,=[j for j,n in enumerate(doc['nodes']) if n['name']==name]
        doc['scenes'][0]['nodes'].remove(i)
        index=doc['nodes'][i].pop('mesh')
        retired=doc['meshes'].pop(index)
        for n in doc['nodes']:
            if 'mesh' not in n:continue
            assert n['mesh']!=index
            if n['mesh']>index:n['mesh']-=1
        rules['shore']['triangles']-=sum(doc['accessors'][p['indices']]['count']//3 for p in retired['primitives'])
    rules['shore']['triangles']-=waterfront45.clear_forecourt(doc,rest)
    from pavilion69 import shell
    rules['shore']['triangles']-=shell(doc,rest)
    rules['shore']['replace'].append('OC | Water | Glazing | wrapped end mullions')
    meta=json.dumps(doc,separators=(",",":")).encode()
    meta+=b" "*(-len(meta)%4)
    raw=struct.pack('<4sIII4s',b'glTF',2,20+len(rest)+len(meta),len(meta),b'JSON')+meta+rest
    rules['shore']['raw']=len(raw)
    path.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))

def mound(x,z):
    r=hypot(x+237,z-170.8)
    if r>11.42:return .004
    h=.102+1.03*min(1.,(11.42-r)/4.91)
    if abs(x+237)<.87 and abs(z-170.8)>6.0:
        h=max(h,.104+.104*max(0,min(10,ceil((11.42-abs(z-170.8))/.49))))
    return h

def heights(table):
    # The collision plane remains in game units. Vertical offsets use the
    # existing quarter-metre samples shared by actor, foot IK and camera.
    grid={i+t:mm for i,n,mm in table for t in range(n)}
    for a in range(-996,-899):
        for b in range(635,731):
            h=mound(a*.25,b*.25)
            if h>.01:grid[a*8192+b]=round(h*1000)
    for x in range(-953,-942):
        for z in range(440,638):
            q=x*8192+z
            grid[q]=max(grid.get(q,0),39)
    for a in range(1454,1517):
        for b in range(-824,-306):
            stairs=stair_height(a*.25,b*.25)
            if stairs:grid[a*8192+b]=round(stairs*1000)
    import field44
    field44.heights(grid)
    import waterfront45
    waterfront45.heights(grid)
    import creek45
    creek45.heights(grid)
    import court47
    court47.heights(grid)
    import conference48
    conference48.heights(grid)
    import west49
    west49.heights(grid)
    import alignment52
    alignment52.heights(grid)
    import waters64
    waters64.heights(grid)
    import innovation65
    innovation65.heights(grid)
    import survey68
    survey68.heights(grid)
    import north69
    north69.heights(grid)
    import trellis69
    trellis69.heights(grid)
    from meridian69 import paving
    paving(grid)
    from community69 import heights as community_levels
    community_levels(grid)
    from northwalk69 import heights as north_walk
    north_walk(grid)
    from courtyard69 import heights as college_levels
    college_levels(grid)
    import trackgarden69
    trackgarden69.heights(grid)
    import gymcourt69
    gymcourt69.heights(grid)
    import dcourt69
    dcourt69.heights(grid)
    rows=[]
    for i,h in sorted(grid.items()):
        if rows and sum(rows[-1][:2])==i and rows[-1][2]==h:rows[-1][1]+=1
        else:rows.append([i,1,h])
    return rows

def hill(S):
    s=S()
    # A radial surface with a stone apron and two short flights. The stair
    # envelope follows the same radial profile used for both foot contacts.
    def ring(r,y,i):
        a=i*pi/60
        return (r*sin(a),y,r*cos(a))
    rings=[(2.32,1.131),(6.51,1.131),(8.9,.628),(11.42,.102),(11.42,-.01)]
    for i in range(120):
        for j,((r,y),(t,h)) in enumerate(zip(rings,rings[1:])):
            c=['87964c','939b54','95a351','777974'][j]
            quad(s,c,[ring(r,y,i),ring(t,h,i),ring(t,h,i+1),ring(r,y,i+1)],.96+.04*cos(i*.18+j),True)
        if i%60 not in (0,1,58,59):
            for (r,y),(t,h) in [((11.28,.134),(11.51,.134)),((11.51,.134),(11.51,.014))]:
                quad(s,'bab5ab',[ring(r,y,i+.008),ring(t,h,i+.008),ring(t,h,i+.992),ring(r,y,i+.992)],1 if r!=t else .65,True)
    # Individually jointed granite pavers around the observatory apron.
    for row in range(6):
        R=11.53+.367*row
        for a in range(180):
            pts=[]
            for t,r in [(a+.012,R),(a+.012,R+.362),(a+.988,R+.362),(a+.988,R)]:
                pts.append(ring(r,.039+.0014*cos(3*a+row),(t+row*.5)/1.5))
            quad(s,'b9b7ab',pts,.94+.047*cos(a*4.33+row*.76),True)
    for sign in [-1,1]:
        for i in range(10):
            z=(11.42-(i+.5)*.49)*sign
            h=.104+(i+1)*.104
            box(s,'b9b7ac',0,h-.077,z,1.82,.154,.487)
            box(s,'e0ddd3',0,h+.009,z+.202*sign,1.82,.02,.083)
            for j in (0,1):
                box(s,'858786',0,h+.005,z+(.064+.043*j)*sign,1.79,.012,.009)
        box(s,'c3bfb0',0,1.12,4.5*sign,1.82,.06,4.)
    return s

def table(S,low=False):
    # IMG_5022. Square tubular table, perforated green chairs, folded navy
    # fabric with stitched folds and a crank. Local X runs along the bank.
    s=S()
    steel='40564e'
    s.disk('394649',0,.057,0,.39,.113,n=12)
    s.disk('35413f',0,1.69,0,.037,3.38,n=8)
    for i in range(12):
        a=i*pi/6
        c=['17416b','113966','0c2c55','23527c'][i%4]
        def panel(v,y,r):
            return r*sin(v),y,r*cos(v)
        for u,v,ua,va in [(1.18+(i%3)*.073,1.9,.29,.16),(1.9,2.22,.16,.142),(2.22,3.22,.142,.071),(3.22,3.35,.071,.015)]:
            for j in (0,1):
                ang=a+pi*j/12
                quad(s,c,[panel(ang,u,ua*(1-.28*j)),panel(ang+pi/12,u,ua*(.72+.28*j)),
                          panel(ang+pi/12,v,va*(.72+.28*j)),panel(ang,v,va*(1-.28*j))],1-.2*j,True)
    s.disk('24354c',0,2.01,0,.169,.112,n=12)
    s.disk('abb5ab',0,3.31,0,.058,.033,n=9)
    box(s,'1f3233',.046,1.08,0,.14,.16,.074)
    if not low:s.reed('898b74',(.09,1.08,0),(.18,.96,0),.017)
    for i in [-1,1]:
        for j in [-1,1]:
            box(s,steel,i*.65,.414,j*.354,.034,.77,.032)
        box(s,steel,0,.787,i*.395,1.39,.047,.033)
    n=5 if low else 31
    for i in range(n):box(s,steel,(i-(n-1)/2)*1.38/n,.814,0,1.12/n,.023,.785)
    for ix,iz in [(-.41,-.81),(.41,-.87),(-.4,.82),(.43,.84)]:
        sg=1 if iz>0 else -1
        for i in (-1,1):
            for j in (-1,1):
                s.reed(steel,(ix+.209*i,.035,iz+.201*j),(ix+.181*i,.47,iz+.175*j),.014,4)
            s.reed(steel,(ix+.18*i,.46,iz+.18*sg),(ix+.18*i,.865,iz+.273*sg),.016,4)
        if low:
            box(s,'496152',ix,.469,iz,.38,.034,.38)
            box(s,steel,ix,.68,iz+.223*sg,.38,.375,.048)
        else:
            for j in range(8):
                a=ix+(j-3.5)*.05
                box(s,'4c6458',a,.469,iz,.039,.018,.397)
                s.reed(steel,(a,.542,iz+.197*sg),(a,.859,iz+.275*sg),.016,4)
        for y in (.545,.86):box(s,steel,ix,y,iz+(.196 if y<.6 else .272)*sg,.385,.038,.028)
    return s

def basin(S,low):
    # Photo 5012: two parallel sets of pale stone ledges are separated by
    # dark, capped divider walls. This is a water feature, not a bridge.
    s=S()
    for x in [-6,-2,2,6]:
        # The sluices in commons63 sit on this cap. Two staggered
        # charcoal courses and a wetted toe replace the blue monolith.
        box(s,'343633',x,.114,0,.36,.65,10.35)
        for j in range(8):
            box(s,'86857e',x,.475,(j-3.5)*1.297,.426,.069,1.284)
        for row,(lo,hi) in enumerate(((-.084,.064),(.074,.247),(.257,.438))):
            offset=.5*(row%2)
            for i in range(8+row%2):
                a=max(0,i-offset)
                b=min(8,i+1-offset)
                c='363934' if not row else ('52534f','565550','5b5c57')[(i+row)%3]
                box(s,c,x,(lo+hi)*.5,(a+b-8)*.646875,.393,hi-lo,(b-a)*1.29375-.012)
    # IMG_5012. Looking south, +X is on the viewer's left. The steps
    # descend into the shallow gravel bed, beside three parallel stone ribs.
    for x in (-4,0,4):
        ridge=x+.258
        box(s,'ada998',ridge,.052,0,.239,.373,10.312)
        for k in range(9):
            box(s,'c4bdac',ridge,.244,(k-4)*1.144,.242,.039,1.133)
        for j in range(5):
            top=(.075,.053,.031,.009,-.036)[j]
            z=-4.909+j*.477
            box(s,('aaa99e','98968c','89877a','747164','625f55')[j],x+1.077,top-.128,z,1.393,.256,.472)
            box(s,'b4b0a5' if j<2 else '817f73',x+1.077,top-.011,z+.223,1.394,.025,.028)
            if not low:
                box(s,'797970',x+1.077,top-.027,z+.237,1.387,.013,.014)
        # Diagonal mitre on the head stone, flush with the coping.
        if not low:
            s.reed('696960',(ridge-.118,.266,-5.13),(ridge+.117,.266,-4.931),.006,5)
        for j in range(3):
            u=x-1.457+j*.667
            top=.125-.049*j
            for k in range(6):
                z=-4.294+k*1.718
                box(s,'78746a',u,top-.154,z,.524,.264,1.711)
                box(s,'beb9aa',u,top-.019,z,.533,.036,1.709)
                if not low:
                    for q in (-1,1):
                        for t in range(5):
                            box(s,'66645e',u+.263*q,top-.066-.021*(t%3),z-.656+.326*t,.012,.052,.059+.026*(t%2))
        if not low:
            rubble=random.Random(5012+x)
            for i in range(26):
                u=x-1.78+i*.14
                v=4.93+rubble.uniform(-.11,.13)
                s.blob(rubble.choice(('524e48','564f46','4d4944')),
                       (u,-.021,v),(.112,.069,.151),5,3)
            rng=random.Random(137+x)
            for i in range(145):
                u=x+rng.uniform(.477,1.682)
                z=rng.uniform(-2.49,5.07)
                s.blob(rng.choice(['524d47','776c5c','898578','605851']),
                       (u,-.044+.018*sin(z*2.71),z),(.117,.061,.158),5,2)
    return s

def rail(S):
    s=S()
    for i in range(4):
        x=(i-1.5)*1.5
        s.disk('848e8d',x,.542,0,.024,.924,n=9)
        box(s,'aab8b5',x,.075,0,.121,.11,.121)
        for y in (.19,.76):box(s,'c3cac6',x,y,0,.149,.047,.064)
    box(s,'536867',0,.125,-.033,6,.022,.021)
    return s

def tree_well(S,low=False):
    # The surrounding walls and seat slats are drawn once in lakeside67
    # and basin69. Keep only the planting within this instanced insert.
    from basin69 import liriope
    s=S()
    liriope(s,.0,.457,.0,3.491,3.728,5078,low)
    return s


def trunk(S):
    s=S()
    s.disk('d8d5c9',0,.585,0,.202,1.17,.15,n=16)
    for i in range(3):
        t=i*2*pi/3
        s.reed('68533e',(.786*sin(t),-.011,.786*cos(t)),(.113*sin(t),1.622,.113*cos(t)),.025,7)
        s.disk('4d483f',0,1.49+.037*i,0,.157,.028,n=13)
        s.reed('2d3534',(.19*sin(t),1.412,.19*cos(t)),(.16*sin(t),1.516,.16*cos(t)),.033,6)
    return s

def plant(S,kind,low=False):
    # Garden groundcover, variegated shrubs, flowers and seasonal grasses.
    rng=random.Random(2157+kind)
    s=S()
    shades=[['2d502e','4b6b34','749541','9aa745'],['563c34','754633','9d523b','a96e44'],
            ['2f5036','50763e','658841','99b455'],['38492c','495d33','66813d','92a356']]
    a,b,c,d=shades[kind]
    for i in range(5):
        x=(i-2)*.43
        h=.315+.057*cos(i*9.6)
        s.bough((x,h,.045*sin(i*2)),.423,.324,a,b,c,i,low)
    if not low:
        for j in range(161):
            x=rng.uniform(-1.14,1.14)
            z=rng.uniform(-.416,.416)
            y=.303+.303*(1-(z/.50)**2)+rng.uniform(-.064,.065)
            t=rng.uniform(0,6.29)
            s.leaf(rng.choice((b,c,c,d)),(x,y,z),t,.126,.084,.05)
            if kind==2 and j%6==0:
                for i in range(5):s.leaf('ce5362' if j%3 else 'd99187',(x,y+.054,z),i*1.257,.063,.047,.037)
            if kind==3 and j%4==1:
                s.leaf('b7a677',(x,y,z),t,.157,.62,.022)
    return s

def sedge(S,low):
    # Soft mounded box and liriope around each whitewashed trunk. Distinct
    # radii keep the base organic even when viewed along a formal double row.
    from landscape41 import blades
    s=S()
    rnd=random.Random(413)
    s.disk('574c38',0,.015,0,.674,.026,.654,n=23)
    for i in range(10):
        a=i*2.39996
        r=.335+.127*sin(3.54*i)
        x,z=r*cos(a),r*sin(a)
        h=rnd.uniform(.134,.219)
        s.bough((x,h*.61,z),.232,h,'394d2f','5e7133','829344',a,low)
    if not low:
        for j in range(28):
            u=j*2.39996
            r=.35+.232*rnd.random()
            blades(s,rnd,r*cos(u),.045,r*sin(u),9,.97)
        for j in range(160):
            u=j*2.39996
            r=.241+.332*rnd.random()
            s.leaf(rnd.choice(['5e7f3c','788f42','91a948','6a8342']),
                   (r*cos(u),.296-.23*(r-.24)+.042*sin(3.*u),r*sin(u)),u,.103,.05,.027,.009)
    return s

def bench37(S,far):
    s=S()
    box(s,'605345',0,.347,0,4.387,.09,.604)
    for x in (-1.81,0,1.81):
        box(s,'999890',x,.154,0,.122,.308,.553)
        box(s,'77756c',x,.022,0,.252,.044,.582)
        box(s,'3c4240',x,.315,0,.185,.053,.58)
    for i in range(6 if far else 40):
        w=4.4/(6 if far else 40)
        x=(i+.5)*w-2.2
        c=('996146','b67851','ad6949','b2724a','9f613c')[i%5]
        box(s,c,x,.431,0,w-.007,.096,.673)
        for d in (-1,1):
            box(s,c,x,.369,d*.338,w-.007,.141,.028)
            if not far:s.disk('806847',x,.482,d*.25,.009,.006,n=5)
    return s

def shelter37(S,low):
    s=S()
    # E-bike canopy at the north perimeter, 3767, 3770 and 4040.
    for x in (-3,0,3):
        box(s,'55646b',x,1.26,-1.28,.117,2.52,.15)
        box(s,'7f8886',x,2.62,0,.099,.168,3.424)
        s.reed('6f7c7d',(x,1.94,-1.28),(x,2.57,.488),.065,6)
        box(s,'717b75',x,.12,-1.28,.25,.24,.26)
    for z in [-1.69,-.59,.59,1.69]:box(s,'53626a',0,2.71,z,5.998,.138,.093)
    for j in range(6):
        box(s,'838e8a',j-2.5,2.728,0,.039,.041,3.299)
        box(s,'788387',j-2.99,2.76,0,.042,.057,3.412)
    for x in (-1.5,1.5):
        s.disk('636665',x,2.657,.81,.019,.164,n=7)
        s.disk('a13932',x,2.514,.81,.149,.158,.149,n=12)
        s.disk('f1d6b1',x,2.435,.81,.119,.032,n=10)
    box(s,'697873',0,.716,-1.152,5.98,.13,.081)
    if not low:
        for i in range(8):
            x=(i-3.5)*.709
            box(s,'e6e1d5',x,.726,-1.093,.15,.088,.045)
            box(s,'39413f',x,.727,-1.06,.046,.057,.013)
            box(s,'d2ccad',x,.053,.09,.045,.012,2.24)
    return s

def scooter(S,body,low):
    s=S()
    for z in (-.538,.564):
        # Two separate tyre tori in the local YZ plane.
        for j in range(14):
            t=j*pi/7;v=(j+1)*pi/7
            a=(0,.248+.206*sin(t),z+.206*cos(t));b=(0,.248+.206*sin(v),z+.206*cos(v))
            s.reed('283336',a,b,.052,5)
            if j%2==0 and not low:s.reed('a2a7a3',(0,.248,z),a,.013,4)
        s.blob('49575a',(0,.248,z),(.063,.125,.125),8,4)
    box(s,'34434a',0,.301,0,.349,.096,.969)
    s.blob(body,(0,.534,-.34),(.226,.247,.416),10,5)
    s.blob('293739',(0,.762,-.342),(.224,.078,.374),10,5)
    for i in [-1,1]:
        s.reed('445159',(i*.084,.25,.56),(i*.084,.962,.353),.024,5)
        s.reed('4c5b5e',(0,.949,.344),(.33*i,1.043,.218),.024)
        s.reed('253237',(.225*i,1.013,.258),(.36*i,1.043,.203),.035)
        if not low:
            s.reed('344550',(.21*i,1.025,.246),(.294*i,1.246,.30),.012)
            s.blob('8c9ea0',(.294*i,1.246,.30),(.078,.051,.029))
    s.blob(body,(0,.71,.412),(.208,.327,.104),10,6)
    s.blob('f5ecc7',(0,.971,.443),(.117,.079,.081))
    box(s,'cf3c32',0,.622,-.729,.241,.086,.057)
    box(s,'374446',0,.64,.676,.368,.038,.289)
    for v in (-1,1):
        box(s,'344544',v*.19,.753,.676,.022,.217,.305)
        box(s,'344544',0,.798,.676+v*.149,.38,.106,.023)
    return s

from stand69 import screen as rear


from terrace69 import stair as steps


def side_guard(S):
    # The same sloped cheek at each open end. A flat underside meets
    # the paving. Each shutter panel has a sloped coping and tie holes.
    from survey_parts52 import Plane
    s=S()
    a=Plane(s,0,1.95,0,1)
    def top(x):return min(7.038,3.306+(x-1.435)*.396)
    for j in range(7):
        u=1.435+j*1.814
        v=u+1.803
        for side in (-1,1):
            d=.101*side
            quad(s,'d9d6ca' if j%2 else 'd4d2c9',
                 [a.p(u,0,d),a.p(v,0,d),a.p(v,top(v),d),a.p(u,top(u),d)],1.,True)
            for x in (u+.33,v-.33):
                for y in (.63,top(x)-.42):
                    a.line('99988f',(x,y,d),(x,y,d*1.09),.024,6)
            x=u if side<0 else v
            a(x,top(x)/2,0,.012,top(x),.201,'a29f93')
        quad(s,'e5e2d7',[a.p(x,top(x),d) for x,d in
                [(u,-.127),(u,.127),(v,.127),(v,-.127)]],1.,True)
    return s

def lamp37(S,banner=True):
    s=S()
    s.disk('bbbfb7',0,.2,0,.15 if banner else .083,.4,n=9)
    s.disk('dadcd4',0,3.35,0,.094 if banner else .061,6.67,.055 if banner else .039,n=10)
    s.reed('dadbd4',(0,6.16,0),(.91,6.32,0),.044,7)
    s.blob('728187',(1.083,6.31,0),(.406,.077,.154),9,4)
    s.blob('fff4d2',(1.132,6.264,0),(.338,.054,.137),9,4)
    if not banner:return s
    for h in (3.46,4.66):box(s,'a5a89c',.331,h,.014,.783,.04,.065)
    box(s,'28446c',.387,4.05,.016,.575,1.166,.023)
    for z in [-.002,.037]:
        for y in (4.137,4.22,4.303):box(s,'efeee3',.383,y,z,.369,.021,.012)
    return s

def fixture(S,kind):
    s=S()
    if kind=='grate':
        box(s,'2f393e',0,.015,0,.676,.014,.356)
        for i in range(15):box(s,'757875',(i-7)*.043,.025,0,.02,.007,.33)
        for i in (-1,1):
            box(s,'888983',0,.025,i*.173,.679,.009,.021)
            box(s,'92938d',i*.33,.025,0,.018,.009,.34)
            for j in (-1,1):s.disk('434744',i*.305,.03,j*.156,.008,.002,n=6)
    if kind=='well':
        s.disk('43494b',0,.017,0,.381,.014,n=40)
        s.disk('777b78',0,.024,0,.354,.006,n=40)
        for i in range(-4,5):
            box(s,'55595a',0,.028,i*.066,.61*sqrt(1-(i/5)**2),.003,.021)
    if kind=='post':
        for h,r,t,c in [(.063,.156,.126,'7a807d'),(.353,.092,.685,'98a3a3'),(.602,.094,.081,'efd053'),(.682,.098,.04,'d5d8d1')]:
            s.disk(c,0,h,0,r,t,n=12)
    if kind=='hydrant':
        for h,r,t in [(.29,.095,.58),(.18,.128,.06),(.48,.138,.045),(.764,.137,.35),(.905,.153,.044)]:
            s.disk('b13a2d',0,h,0,r,t,n=10)
        s.blob('d94931',(0,.926,0),(.146,.102,.146))
        s.reed('d74a32',(-.25,.694,0),(.25,.694,0),.067,8)
        for i in [-1,1]:s.reed('bab09b',(.213*i,.694,0),(.268*i,.694,0),.091,8)
    if kind=='hoop':
        # The slab runs across the hoop. Adjacent units meet at a narrow
        # expansion joint; shoes and anchor plates share the same draw call.
        box(s,'938e81',0,.032,0,1.08,.084,HOOP_PITCH-.018)
        for i in (-1,1):
            x=.331*i
            box(s,'ada897',x,.084,0,.208,.022,.246)
            s.disk('66706e',x,.102,0,.076,.016,n=8)
            s.reed('99a3a3',(x,.108,0),(x,.551,0),.032)
        for i in range(10):
            def point(j):return (.331*cos(j*pi/10),.551+.331*sin(j*pi/10),0)
            s.reed('aeb6b3',point(i),point(i+1),.032)
    if kind=='sign':
        for a in [-1,1]:
            box(s,'32414a',.62*a,.735,0,.049,1.47,.074)
            box(s,'dfdacc',0,1.023,a*.049,1.231,.944,.017)
            box(s,'1c3458',0,1.023,a*.064,1.189,.907,.026)
            for i in range(3):
                box(s,'efe8d5',.044,1.14-i*.127,a*.086,.771-i*.077,.021,.012)
                box(s,'efe8d5',-.456,1.14-i*.127,a*.086,.035,.035,.013)
            quad(s,'eeeade',[(-.095,1.275,.085*a),(0,1.411,.085*a),(.095,1.275,.085*a),(0,1.25,.085*a)],1.,True)
    if kind=='directory':
        box(s,'585e60',0,.947,0,.843,1.894,.137)
        box(s,'9c9d96',0,1.05,.071,.811,1.657,.031)
        box(s,'d2d2bc',0,1.52,.091,.719,.454,.021)
        for j in range(6):box(s,'334663',-.032,.693+.071*j,.096,.547-.039*(j%4),.019,.016)
        for i in range(-2,3):
            for j in range(3):box(s,'70808c',i*.124,1.405+j*.117,.111,.077,.072,.022)
    if kind=='cloud':
        from landscape41 import cloud
        cloud(s)
    if kind=='line':
        for j in (-1,1):box(s,'a6a698',0,.042,.553*j,4,.073,.16)
        for i in range(7):box(s,'c8c1b2' if i%2 else 'ada99e',(i-3)*.571,.054,0,.446,.074,.963)
    if kind=='zebra':
        for j in range(9):tile(s,'f6eed9',(j-4)*.96,.052,0,.471,4.194)
        for j in [-1,1]:tile(s,'cdc4a0',4.69*j,.052,0,.118,4.207)
    if kind=='stud':
        for j in range(12):
            box(s,'e4bd51' if j%2 else '343e45',(j-5.5)*.345,.06,0,.337,.097,.256)
            box(s,'efe1ab',(j-5.5)*.345,.116,0,.11,.019,.063)
    if kind=='hatch':
        for j in range(7):
            for side in [-1,1]:
                quad(s,'e5e4d8',[(x,.047,z+.842*j-2.74) for x,z in ((0,.0),(2.07*side,1.04),(2.07*side,1.18),(0,.14))],1.,True)
    return s

def lettering(S):
    # 4961 at 00:14. The heart replaces the O in LOVE. Keep the low white
    # letters and the leaning blue capitals separate, with solid side faces.
    s=S()
    blue,white,red='214b91','f7f5e9','b52238'
    def face(c,path,depth=.22,z=0):
        n=len(path)
        def p(j,d):
            x,y=path[j]
            return (x+.133*y,y+.201,z+d)
        for i in range(n):
            j=(i+1)%n
            quad(s,c,[p(i,-depth/2),p(i,depth/2),p(j,depth/2),p(j,-depth/2)],.66,True)
        for d in (-depth/2,depth/2):
            pts=[p(i,d) for i in range(n)]
            s.facet(pts,[tone(c,1.04)]*n,[(0,i,i+1) for i in range(1,n-1)]+[(0,i+1,i) for i in range(1,n-1)])
    def rect(c,x,y,w,h):face(c,[(x,y),(x+w,y),(x+w,y+h),(x,y+h)])
    rect(white,-2.55,0,.175,1.02)
    rect(white,-2.375,0,.42,.16)
    points=[]
    for i in range(49):
        a=i*pi/24
        points.append((-1.733+.278*sin(a)**3,.358+.018*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))))
    for a,b in zip(points,points[1:]):face(red,[(-1.733,.317),a,b],.23)
    face(white,[(-1.498,.604),(-1.337,.604),(-1.204,0),(-1.345,0)])
    face(white,[(-1.351,0),(-1.192,0),(-.89,.604),(-1.055,.604)])
    rect(white,-.87,0,.145,.604)
    for y in (0,.244,.482):rect(white,-.725,y,.31,.122)
    rect(blue,-.328,0,.203,1.02)
    for y in (0,.837):rect(blue,-.125,y,.188,.183)
    def arc(c,x,y,w,h,r,t,start,end):
        for i in range(18):
            def pt(k,u,v):
                a=start+(end-start)*k/18
                return x+u*cos(a),y+v*sin(a)
            face(c,[pt(i,w,h),pt(i+1,w,h),pt(i+1,r,t),pt(i,r,t)])
    arc(blue,.063,.51,.492,.51,.275,.327,-pi/2,pi/2)
    rect(blue,.65,0,.201,1.02)
    face(blue,[(.836,.307),(.836,.604),(1.194,1.02),(1.457,1.02)])
    face(blue,[(.902,.444),(1.049,.615),(1.473,0),(1.201,0)])
    for x in (1.526,2.14):rect(blue,x,.371,.206,.649)
    arc(blue,1.936,.371,.41,.371,.204,.181,pi,2*pi)
    box(s,'e3dfd0',0,.114,0,5.24,.171,.54)
    box(s,'888580',0,.056,.903,5.69,.11,.093)
    for x in (-2.79,2.79):box(s,'888580',x,.056,.559,.095,.11,.682)
    return s

def cobbles(S,low):
    # Uneven polygonal pavers using a clipped Voronoi tessellation.
    s=S()
    tile(s,'646869',0,.038,0,5,5)
    if low:return s
    rng=random.Random(3984)
    pts=[np.array([(i+rng.uniform(-.28,.28))*.429,(j+rng.uniform(-.28,.28))*.429]) for i in range(-6,7) for j in range(-6,7)]
    for p in pts:
        poly=[np.array(q) for q in ((-2.5,-2.5),(-2.5,2.5),(2.5,2.5),(2.5,-2.5))]
        for b in pts:
            if b is p or np.dot(p-b,p-b)>1.2:continue
            n=p-b;c=(p+b)/2
            new=[]
            for u,v in zip(poly,poly[1:]+poly[:1]):
                a=(u-c)@n;z=(v-c)@n
                if a>=0:new.append(u)
                if (a>=0)!=(z>=0):new.append(u+(v-u)*a/(a-z))
            poly=new
        if len(poly)<3:continue
        center=np.mean(poly,axis=0)
        h=rng.uniform(.045,.06)
        rgb=tone(rng.choice(('adaea4','bbbcb4','a1a19b','b5b1a7','afa997')),1)
        size=len(poly)
        coords=[(a,y,b) for t,y in [(.967,.039),(.901,h)] for a,b in center+(np.array(poly)-center)*t]
        triangles=[(size,size+i,size+i+1) for i in range(1,size-1)]
        for i in range(size):
            j=(i+1)%size
            triangles+= [(i,j,j+size),(i,j+size,i+size)]
        s.facet(coords,[rgb*.57]*size+[rgb]*size,triangles)
    return s

def portal37(S):
    # IMG_3813, IMG_3819: the red return wraps the *upper* curtain wall.
    # Keep a walk-through sheltered floor under the projecting enclosure.
    s=S()
    for sign in (-1,1):
        x=sign*3.74
        box(s,'96282b',x,11.19,-.863,.54,13.88,2.908)
        box(s,'bc342e',x,11.19,.613,.553,13.88,.059)
        for j in range(1,12):box(s,'742125',x,4.23+j*1.159,.648,.549,.016,.013)
        # The angled support terminates inside a dark floor shoe.
        s.reed('978f82',(sign*3.41,.04,-.512),(sign*3.73,4.27,.233),.142,12)
        s.disk('514e48',sign*3.41,.047,-.512,.176,.086,n=16)
        box(s,'673231',sign*3.422,11.18,.501,.056,13.04,.163)
    box(s,'b8332b',0,4.46,-.867,8.02,.63,2.946)
    box(s,'633533',0,4.134,-.859,7.59,.032,2.956)
    box(s,'cb3e34',0,17.902,-.869,8.03,.522,2.991)
    # Full-depth opaque cap, with a fine panel joint on its underside.
    box(s,'555553',0,18.166,-.855,8.021,.051,2.934)
    for i in range(-4,5):box(s,'453733',i*.792,4.114,-.856,.014,.021,2.928)
    for i in range(-3,4):box(s,'7f2928',i,4.461,.612,.012,.598,.016)
    # Glazing and stainless caps are separately shaded by the shared profile.
    for i in range(5):
        for j in range(4):
            x=(i-2)*1.369
            box(s,'547986' if (i+j)%3 else '60818c',x,6.376+j*3.218,.411,1.362,3.21,.058)
            box(s,'59646a',x,4.805+j*3.218,.473,1.369,.052,.054)
    for i in range(6):box(s,'a0aaa8',-3.425+i*1.37,11.21,.489,.038,12.914,.068)
    for x in (-2.77,0.,2.77):s.disk('e8d6a7',x,4.109,.181,.094,.023,n=12)
    return s

def ribbons(mask,rules):
    """Subdivide and clip both shoulders and centre to the actual stand map."""
    u,v,e,b=rules['anchor'];k=rules['meterScale']
    def clear(x,z):return mask[round(v+(z-b)*k),round(u+(x-e)*k)]>0
    for name,w,line in LINES:
        for (x,z),(a,c) in zip(line,line[1:]):
            length=hypot(a-x,c-z)
            nx,nz=(a-x)/length,(c-z)/length
            bins=ceil(length*2.5);start=None
            for i in range(bins+1):
                t=(i+.5)*length/bins
                good=(i<bins and all(clear(x+nx*t-nz*off,z+nz*t+nx*off) for off in [-w*.48,0,w*.48]))
                if good and start is None:start=i
                if not good and start is not None:
                    if (i-start)*length/bins>1.36:
                        # Stop at the first and last confirmed samples beside a
                        # barrier. Keep the full span at open polyline joins.
                        p=(start+.5)*length/bins if start else 0.
                        q=(i-.5)*length/bins if i<bins else length
                        if not clear(x+nx*p,z+nz*p):p+=.5*length/bins
                        if not clear(x+nx*q,z+nz*q):q-=.5*length/bins
                        if q-p<1.25:
                            start=None
                            continue
                        yield (name,round(x+nx*p,3),round(z+nz*p,3),round(x+nx*q,3),round(z+nz*q,3),w)
                    start=None

# Only solid objects enter the eroded grid. Contiguous beds and signs remain
# thin enough to preserve all entrances. These surfaces never open water cells.
WELLS=[(-216.65,-46.65),(-216.65,-55.1),(-206.42,-46.65),(-206.42,-55.1)]
from concourse69 import OPEN_BAYS, WALL_BIKES, CLEAR_SLOTS
PARK=[(212.792,-226.624,pi),(218.792,-226.624,pi),(224.792,-226.624,pi),
      (230.792,-226.624,pi),*OPEN_BAYS,(-41,-175,0),(-35,-175,0)]
SEATS=[(185,-109.3,0),(-288,-89.8,0),(-274,-89.8,0),(28,-85.2,0),(-124,34,pi*.5),(-122,48,pi*.5)]
TREE_ROWS=[(-237+sign*3.17,z) for sign in (-1,1) for z in (117,123,129,135,141,147,153)]
COLS=[(x,112.91) for x in (-133,-125,-117,-109,-101,-93,-85,-77,-69)]
from stands67 import PITS as RAMPS
OBSOLETE_POLES=([(x,-6.45) for x in (249,273,297,321,345,369)]
                +[(-43,z) for z in (-146,-124,-102,-82)]
                +[(383.7,z) for z in (-153,-129,-99,-71)]
                +[(-147.4,z) for z in (17,31,56)]+[(266.69,-101),(266.69,-120),(155,-91),(240,-142)])
POLES=[(265.838,-120),(266.83,-82.26)]+[(266.69,z) for z in (-154,-173)]+[(x,-230.) for x in (55,86,117,173,213,241)]
SIGNS=[(141,-157),(82,-113),(195,-119),(112,-194),(-51,-111),(30,-142)]
def solids():
    for x,z in WELLS:yield x,z,2.11,2.11
    for x,z,a in PARK:yield x,z,3.39,1.49
    for x,z,a in SEATS:yield (x,z,.81,2.55) if a else (x,z,2.55,.81)
    for x,z,a in STEP_CENTRES:yield x,z,1.926,1.593
    for z in (-196.,-84.):yield 370.95,z,4.04,.16
    for j,(x,z) in enumerate(RAMPS):
        if j==2:yield (x,z,1.51,5.946)
        else:yield (x,z,3.55,1.76) if j==1 else (x,z,1.76,3.55)
    for x,z in COLS+TREE_ROWS+POLES+SIGNS:yield x,z,.73,.73
    for x in [186,190,194,198,202]:yield x,-119.6,.59,.59
    yield 30.,-82.,2.66,1.69
    yield -64.1,-14.51,.85,3.17
    yield -106.8,112.66,32.9,.34
    for z in (-170.5,-109.5):yield 378.4,z,1.1,25.42

def bake():
    src=GEOMETRY/'index.json';path=GEOMETRY/'campus.stand'
    data=json.loads(src.read_text())
    rules=json.loads((ROOT/'shared/campus/rules.json').read_text())
    mask=walkgrid(data)
    u,v,e,b=rules['anchor'];k=rules['meterScale']
    before=mask.sum()
    for x,z,w,h in solids():
        x0,x1=ceil(u+(x-w-e)*k),int(u+(x+w-e)*k)+1
        z0,z1=ceil(v+(z-h-b)*k),int(v+(z+h-b)*k)+1
        mask[z0:z1,x0:x1]=0
    aisles(mask,u,v,e,b,k)
    from parking80 import reserve
    reserve(mask,rules)
    prev=data['scenes']['campus']['sha256']
    assert prev==hashlib.sha256(path.read_bytes()).hexdigest()
    payload=np.packbits(mask,bitorder='little').tobytes()
    path.write_bytes(payload)
    src.write_text(src.read_text().replace(prev,hashlib.sha256(payload).hexdigest()))
    print('Grid cells newly reserved',int(before)-int(mask.sum()))

def paving37(S,w,low):
    s=S()
    # The oblique aggregate strip sits below the coping instead of floating
    # across the cross joints. Both LODs keep the same outer cross section.
    tile(s,'bdbab0',0,.031,0,3.,w)
    for sign in [-1,1]:
        tile(s,'737a76',0,.033,sign*(w/2-.146),3,.042)
        box(s,'a6a399',0,.019,sign*(w/2-.061),2.997,.038,.122)
        if not low:tile(s,'777973',0,.034,sign*(w/2-.189),3,.012)
    return s

def shade37(draw,layout,w,h):
    # Baked direct light for the stationary parts of the survey.
    for key,rx,rz,height in [('fwCycleRoof',3.05,1.69,2.73),('fwGauge',1.39,3.19,1.99),
             ('fw69StandStair',1.36,5.94,1.99),('fw69TrackHatch',1.397,3.69,2.391),('fw69FieldCover',1.39,3.19,1.99),
             ('fwSeatEdge',2.23,.47,.5),('fwFluted',1.72,1.72,.66),('fwPier',.29,.29,4.7),
             ('fw69CollegeLamp',.13,.13,6.7),('fw69TrackLamp',.13,.13,6.3),('fwWhiteLamp',.13,.13,6.3),('fwCloud',2.23,1.17,.71)]:
        for x,y,z,k,a in layout[key]:
            u,v=x*3.5+w*.5,z*3.5+h*.5
            if rx<.4:
                draw.line((u,v,u-1.68*height,v-1.1375*height),fill=174,width=max(1,round(7*rx)))
            else:
                pts=[(u+3.5*(i*cos(a)+j*sin(a)-.48*height),v+3.5*(j*cos(a)-i*sin(a)-.325*height))
                     for i,j in [(-rx,-rz),(-rx,rz),(rx,rz),(rx,-rz)]]
                draw.polygon(pts,fill=182)

def install(S,objects,add,layout,data):
    from fieldwork import BANKS
    rng=random.Random(3770)
    flat=layout['campus']
    slots=data['relief36']
    def mesh(name,obj,channel=27,low=None):
        key='fw'+name
        objects[key]=obj
        slots[key]=channel
        if low is not None:
            objects['far'+key]=low
            slots['far'+key]=channel
    def pair(name,fn,channel,*args):
        mesh(name,fn(S,*args,False),channel,fn(S,*args,True))
    pair('Terrace',table,26)
    for z in (26,39,49):add('fwTerrace',-149,z,angle=pi*.5)
    mesh('CrownSteps',hill(S),36)
    add('fwCrownSteps',-237,170.8)
    pair('Weir',basin,24)
    add('fwWeir',-126,98.2)
    mesh('Clips',rail(S),24)
    pier=S()
    pier.disk('a4a5a1',0,2.572,0,.275,4.102,n=32)
    pier.disk('565a58',0,.298,0,.256,.547,n=20)
    for y,r,h,c in ((.074,.263,.048,'323634'),(.502,.278,.044,'868683'),
                    (.554,.279,.058,'5e605e'),(4.618,.28,.11,'535553')):
        pier.disk(c,0,y,0,r,h,n=32)
    mesh('Pier',pier,24)
    for x,z in COLS:add('fwPier',x,z)
    for x in range(-137,-71,6):add('fwClips',x,112.66)
    pair('Fluted',tree_well,51)
    pair('Sedge',sedge,27)
    mesh('Lime',trunk(S))
    # These planting pockets still exclude imported scatter. Dropping the
    # seat meshes must not reseed unrelated species in vegetation38.
    pockets=[(245,-4.65),(255,-4.65),(279,-5.65),(289,-5.65),
             (299,-4.65),(317,-4.65),(326,-4.65),(369,8.)]
    # Remove decorative scatter only where it intersects surveyed beds and steps.
    for key in ('canopy0','canopy1','canopy2','canopy3','planter','fwFineTree','bench','rack','lantern','bins'):
        if key not in flat:continue
        def overlap(x,y,z,*_):
            if hypot(x+237,z-170.8)<11.66 or (abs(x+237)<4.74 and 114<z<158):return True
            if any(hypot(x-i,z-j)<2.46 for i,j in WELLS):return True
            if any(abs(x-i)<3.37 and abs(z-j)<1.99 for i,j,a in PARK):return True
            if any(abs(x-i)<2.48 and abs(z-j)<.84 for i,j in pockets):return True
            return any(abs(x-i)<(2.48 if not a else .8) and abs(z-j)<(.84 if not a else 2.55) for i,j,a in SEATS)
        flat[key][:]=[row for row in flat[key] if not overlap(*row)]
    for i,(x,z) in enumerate(WELLS+TREE_ROWS):
        bed=i<len(WELLS)
        if bed:add('fwFluted',x,z,y=.211)
        else:add('fwSedge',x,z)
        base=.67 if bed else .012
        add('canopy3',x,z,rng.uniform(.68,.805) if not bed else .82,rng.random()*6.28,base)
        add('fwLime',x,z,1,rng.random()*6.28,base)
    pair('SeatEdge',bench37,26)
    for x,z,a in SEATS:add('fwSeatEdge',x,z,angle=a)
    pair('Screen',rear,29)
    mesh('ScreenAccess',rear(S,False,True),29,rear(S,True,True))
    for z in BANKS:add('fwScreenAccess' if z in (-126.5,-109.5) else 'fwScreen',377.6,z)
    mesh('StandStair',steps(S),59)
    for x,z,a in STEP_CENTRES:add('fwStandStair',x,z,angle=a)
    mesh('EdgeGuard',side_guard(S),59)
    # Mirror across the middle of the field, retaining the uphill direction.
    add('fwEdgeGuard',365.472,-197.947)
    add('fwEdgeGuard',365.472,-85.96)
    from terrace69 import endwalk,switchback
    for key,part,cx,cz in (('69Landing',endwalk(S),371.,-140.),
                           ('69Switchback',switchback(S),371.,-79.)):
        v,col,faces=part.shade()
        part=S()
        part.facet(v-[cx,0.,cz],col,faces)
        mesh(key,part,59)
        add('fw'+key,cx,cz)
    from stands67 import gauge,glazing
    mesh('Gauge',gauge(S),24)
    mesh('67Glass',glazing(S),24)
    mesh('69TrackHatch',gauge(S,True),24)
    mesh('67GlassRoad',glazing(S,True),24)
    from oval69 import WEST_COVER
    mesh('69FieldCover',gauge(S,field=True),24)
    add('fw69FieldCover',*WEST_COVER)
    add('fw67Glass',*WEST_COVER)
    x,z=RAMPS[0]
    add('fw69TrackHatch',x,z,y=.408)
    add('fw67GlassRoad',x,z,y=.408)
    x,z=RAMPS[1]
    add('fwGauge',x,z,angle=-pi*.5)
    add('fw67Glass',x,z,angle=-pi*.5)
    from stand69 import covered_stair
    frame,guard=covered_stair(S)
    mesh('69StandStair',frame,24)
    mesh('67GlassStand',guard,24)
    add('fw69StandStair',*RAMPS[2])
    add('fw67GlassStand',*RAMPS[2])
    pair('CycleRoof',shelter37,24)
    for i,c in enumerate(['b4bebd','284059','8d3936','394643','8fbf27']):pair('Scoot'+str(i),scooter,24,c)
    for x,z,a in PARK:
        if (x,z,a) not in OPEN_BAYS:add('fwCycleRoof',x,z,angle=a)
        for j in range(7):
            if rng.random()>.79:continue
            # Keep the same stream for all other locations.
            shade=rng.randrange(4)
            u,v=x+(j-3)*.812,z+rng.uniform(-.05,.21)
            size,angle=rng.uniform(.88,1.),a+rng.uniform(-.086,.13)
            if (x,z,a)==OPEN_BAYS[-1]:continue
            open_air=(x,z,a) in OPEN_BAYS
            if open_air and CLEAR_SLOTS[0]<u<CLEAR_SLOTS[1]:continue
            add('fwScoot'+str(shade),u,v,size,angle,.033 if open_air else 0.)
    for x,z,shade,size,angle in WALL_BIKES:
        add('fwScoot'+str(shade),x,z,size,angle,.033)
    mesh('WhiteLamp',lamp37(S),24)
    mesh('69TrackLamp',lamp37(S,False),24)
    for x,z in POLES:
        if z!=-230.:add('fw69TrackLamp' if x>264 else 'fwWhiteLamp',x,z)
    from oval69 import COURSE_LAMPS
    for x,z,h,banner in COURSE_LAMPS:
        add('fwWhiteLamp' if banner else 'fw69TrackLamp',x,z,angle=h)
    from north69 import POLES as COURT_D_POLES
    from stairwell69 import street_light
    mesh('69CollegeLamp',street_light(S),24)
    for i,x in enumerate(COURT_D_POLES):
        if i==2:add('fw69CollegeLamp',x,-229.31)
        else:add('fw69TrackLamp',x,-229.31,angle=pi*.5)
    add('fw69CollegeLamp',92.489,-221.764)
    mesh('RedEntry',portal37(S),38)
    for x,z,a in [(93.2,-140.4,0),(205.5,-151.6,0),(89.,-62.5,0),(209,-71.6,0),
                  (86.6,-216.5,pi),(205.5,-226.5,pi),(88.1,-139.4,pi),(210.4,-147.3,pi)]:
        add('fwRedEntry',x,z,angle=a)
    for kind in ['grate','well','post','hydrant','hoop','sign','directory','cloud','line','zebra','stud','hatch']:
        channel=24 if kind in ('grate','well','post','hydrant','hoop','sign','directory') else 27
        mesh(kind.capitalize(),fixture(S,kind),33 if kind=='cloud' else channel)
    mesh('Letters',lettering(S),24)
    add('fwLetters',-64,-20,angle=pi*.5)
    inset=S()
    tile(inset,'30484b',0,.068,.56,5.55,.603)
    mesh('Mirror',inset,30)
    add('fwMirror',-64,-20,angle=pi*.5)
    add('fwCloud',30.,-82.)
    pair('Cobbles',cobbles,27)
    for x in (23,28,33):
        for z in (-68,-73):add('fwCobbles',x,z,angle=pi*.5*rng.randrange(4))
    for x,z in SIGNS:add('fwSign',x,z,angle=pi*.5 if x in (155,141,-51) else 0.)
    for x,z in [(154,-114),(98,-140.5),(200,-151.2),(-29,-87.2),(218.552,-58.997)]:add('fwDirectory',x,z)
    for x,z in [(266.9,-110),(200.71,-226.854),(107,-141),(-40,-93),(-304.8,-127)]:add('fwHydrant',x,z)
    for x in [186,190,194,198,202]:add('fwPost',x,-119.6)
    # IMG 5107–5118. Fit the hoops along the north facade, east of the
    # entrance at X=-331.538. The former north–south row crossed the lane,
    # the through walk, a tree and the building. Spacing is a model estimate.
    bay_x,bay_z=FACULTY_BAY
    for i in range(-2,3):add('fwHoop',bay_x+HOOP_PITCH*i,bay_z,angle=pi/2)
    for x,z,a in [(148,-232,0),(-46,-144,pi*.5),(206,-56,0)]:
        add('fwZebra',x,z,angle=a)
    for x,z in [(381,-208),(39,-203),(-51,-108)]:add('fwStud',x,z)
    add('fwHatch',148,-175)
    for x,z,a,n in [(144,-200,pi/2,3),(224,-104,0,3),(76,-96,pi/2,3),(162,-122,0,2)]:
        for j in range(n):add('fwLine',x+4*j*cos(a),z-4*j*sin(a),angle=a)
    for i in range(4):pair('Border'+str(i),plant,27,i)
    def verge(x,z,n,angle,kind,scale=1.):
        for i in range(n):
            t=i*2.15*scale
            add('fwBorder'+str(kind),x+t*cos(angle),z-t*sin(angle),scale*rng.uniform(.954,1.07),angle+pi*(i%2))
    for x,z,n,kind in [(88,-175.02,10,0),(178,-107,8,1),(206,-106.8,6,2),
                       (44,-49,11,0),(49,-214,7,3),
                       (22,-88,8,0),(-300,-91,14,3),(-134,87.9,7,0),(-218,-58,7,2),
                       (-24,-43,13,0),(85,-87,9,2),(164,-149,12,0),(119,-222,8,1)]:
        verge(x,z,n,0,kind)
    for x,z,n,kind in [(265.7,-171,11,0),(265.7,-132,16,2),(265.7,-94,12,1),
                        (235,-119,9,0),(229,-102,10,1),(135,-202,10,0),
                        (145,-193,16,3),(153,-115,16,0)]:
        verge(x,z,n,-pi*.5,kind,.88)
    # Keep a narrow strip under the windows behind the parking slabs.
    # Retain the original eleven random draws to avoid reseeding other beds.
    verge(bay_x-1.72,bay_z+1.05,3,0,0,.8)
    for _ in range(11-3):rng.random()
    for x,z,n,kind in [(-185,51,9,3),(-151,21,7,3),(-151,53,12,3),(-122,25,4,1),(-120,52,9,0)]:
        verge(x,z,n,-pi*.5,kind,.88)
    mask=walkgrid(data)
    strips=list(ribbons(mask,data))
    # Keep one small mesh per nominal width. The elements share draw batches,
    # just like the other props, and retain their long range silhouette.
    inlaid={'east-avenue','sports-prom','res-track-link','sports-west','sports-east'}
    for width in sorted({s[-1] for s in strips if s[0] not in inlaid and
                         not (s[0]=='east-stand' and -207.<s[2]<-74.56)}):
        pair('Path'+str(round(width*100)),paving37,23,width)
    for j,(name,x,z,a,c,w) in enumerate(strips):
        # Keep the routing axes but do not stamp a second raised path and
        # kerbs over the continuous east plaza. Paving is in precinct43.
        if name in inlaid:continue
        # The inset arc, fine pavers and planting gaps are one surface.
        # Do not lay the kerbs of the old rectangle across the turns.
        if name=='east-stand' and -207.<z< -40.51:continue
        if name=='sports-north' and x>=207.:continue
        if name=='res-south' and 108.63<=x<214.3:continue
        if name=='res-central' and z>=-213.01:continue
        if name=='res-north' and x>=139.99:continue
        # 027, 4952–56. The route crosses turf. Keep the navigation axis
        # but no paving, drains or inspection cover on the middle green.
        if name=='west-avenue' and x<17:continue
        # One continuous apron alongside the AB pool, no inset second road.
        if name=='academic-west' and -56<=z and c<=75:continue
        # 5091 and 5097. A continuous pavement is already drawn along the
        # shore. Clipped fragments here made a raised threshold at the bridge.
        if name in ('north-quay','dome-walk'):continue
        if name=='dome-court':
            # No transverse path through the avenue (5133). Clip the
            # continuation to the east before subdividing its pavement.
            if max(x,a)<=-229.5:continue
            x=max(x,-229.5)
            a=max(a,-229.5)
        length=hypot(a-x,c-z)
        n=max(1,round(length/3.))
        for i in range(n):
            t=(i+.5)/n
            if name in ('visitor-axis','library-east','east-employee','sports-west') and -3<z+t*(c-z)<25:
                continue
            add('fwPath'+str(round(w*100)),x+t*(a-x),z+t*(c-z),length/(3*n),atan2(z-c,a-x),.001*(j%6))
        if length<9 or name.startswith('library-ellipse'):continue
        angle=atan2(z-c,a-x)
        for i in range(int(length/13)):
            t=(i+.5)*13/length
            add('fwGrate',x+t*(a-x)+sin(angle)*(w*.5-.4),z+t*(c-z)+cos(angle)*(w*.5-.4),angle=angle,y=.006+.001*(j%6))
        if length>28:add('fwWell',x+(a-x)*.69,z+(c-z)*.69,angle=angle,y=.006+.001*(j%6))
    data['survey37']=dict(sites=[[slug,src] for slug,x,z,zh,en,src,*_ in SITES],
        segments=strips,sourceLines=len({route for route,_,_ in LINES}),lengthM=round(sum(hypot(a-x,c-z) for _,x,z,a,c,_ in strips),1),
        measures='Estimated in existing model coordinates')

if __name__=='__main__':bake()
