"""Survey fixtures. Original assets are retained except where a replacement is installed."""
from streets83 import *
from border83 import plants,parkland
from verge84 import soft_bush,hedge_strip
sites=[]
def add(key,cn,en,t,x,z,desc,angle=0):
 sites.append(dict(id=key,cn=cn,en=en,t=t,p=[float(x),float(z)],note=desc,yaw=angle))
def paving(f,width,depth,y=.104,step=.88):
 f.rect(0,0,width,depth,y,'b7b2a7','L')
 for j in range(1,round(width/step)):
  x=width*(j/round(width/step)-.5);f.rect(x,0,.014,depth,y+.002,'857f72','F')
 for z in np.arange(-depth/2+.67,depth/2,.67):f.rect(0,z,width,.012,y+.002,'908a7e','F')
def shrubrow(f,w,d=.81):
 f.box(0,.05,0,w,.119,d,'90897c','b0a692')
 plants(f,w)
def warning(f,x,z,w):
 # Four yellow hazard panels stand in FRONT of the lockers, with a gap in the middle.
 f.box(x,.108,z,w+.24,.097,.195,'343532')
 for xx in np.arange(-w/2+.02,w/2,.138):
  face([f.p(x+xx,.11,z+.101),f.p(x+xx+.078,.11,z+.101),f.p(x+xx+.016,.205,z+.101),f.p(x+xx-.062,.205,z+.101)],'ec9c22','F')
 for d in [-1,1]:
  f.post(x+d*w/2,z,.191,.75,.036,'b5babe');f.post(x+d*w/2,z,.906,.044,.048,'a03426')
 f.box(x,.279,z,w-.05,.591,.04,'e7cf68')
 f.sign(x+.215,.57,z+.027,w-.574,.482,'注意来往车辆|CAUTION    /    APPROACHING VEHICLES','f1dc82','2a3034')
 X=x-w/2+.29
 for a,b in [((-.176,.409),(.176,.409)),((.176,.409),(0,.739)),((0,.739),(-.176,.409))]:
  f.beam((X+a[0],a[1],z+.03),(X+b[0],b[1],z+.03),.027,ink)
 f.box(X,.526,z+.032,.032,.123,.015,ink);f.box(X,.461,z+.032,.032,.032,.015,ink)
 counts['warningPanels']+=1
def cabinets(f,key,label,full):
 # Two long banks on the north. Less detailed ends on the two map-only sites.
 banks=2 if full else 1;ncol=12 if full else 9;cw=.343;w=ncol*cw+.35
 length=banks*(w+.18)
 paving(f.sub(z=.48),length+1.18,2.29,.125)
 f.rect(0,.44,length+.35,1.11,.139,'6d6757')
 for unit in range(banks):
  o=(unit-(banks-1)*.5)*(w+.18)
  u=f.sub(o);accent=['a34432','dba430'][unit] if full else '4e7f86'
  u.box(0,.142,0,w,.127,.691,'5f6664')
  u.box(0,.235,0,w,1.721,.625,'c7ccca','e3e3dd')
  u.box(0,.267,.315,w-.075,1.518,.015,'737c7f')
  u.box(0,1.794,.32,w-.047,.148,.041,accent)
  for xx in (-w/2+.026,w/2-.026,0):
   u.box(xx,.233,.34,.052,1.703,.065,'e7e7df')
  for j in range(ncol):
   x=(j-(ncol-1)*.5)*cw+(.144 if j>=ncol//2 else -.144)
   # Individual doors, small tinted inspection windows, handle and number tab.
   for k in range(6):
    y=.29+k*.247
    u.box(x,y,.326,cw-.01,.234,.025,'e4e6e0','faf9f2',layer='F')
    u.box(x-.011,y+.049,.351,.191,.139,.01,'aaa59a',layer='F')
    u.box(x-.011,y+.062,.362,.168,.118,.005,'575e5b' if (k+3*j)%5 else '796350',layer='F')
    u.box(x+.123,y+.079,.351,.019,.083,.016,'605f57',layer='F')
    u.box(x-.114,y+.201,.353,.067,.019,.01,accent,layer='F')
    counts['lockerDoors']+=1
  for x in (-w*.28,w*.28):
   u.sign(x,1.865,.345,w*.39,.132,label+'   ·   PICK UP',accent)
  u.box(0,.258,.343,.263,1.526,.04,'dbdfdc')
  u.box(0,1.11,.392,.214,.331,.026,ink)
  u.box(0,1.19,.419,.174,.212,.009,'7aa5ae')
  u.box(0,.86,.384,.142,.111,.032,'404849')
  u.circle(0,.934,.421,.022,'51c79a',n=8)
  u.box(0,1.958,0,w+.114,.059,1.051,'898f8c','b4bcb9',True)
  u.box(0,1.91,.466,w-.046,.037,.047,'fff6d0')
  for x in (-w*.46,w*.46):
   u.box(x,.155,-.32,.057,1.806,.061,'707e80')
   u.beam((x,1.673,-.311),(x,1.955,.293),.037,metal)
  if full:
   for j in [-1,1]:warning(u,j*w/4,.994,w*.485)
  u.block(0,.319,w,.97)
  counts['lockerBanks']+=1
 counts['pickupSites']+=1
def stop(f,text,en):
 # Place on the verge, not in the walking clearance.
 f.box(0,.035,0,.54,.115,.42,'79766d')
 f.post(0,0,.14,2.769,.06,'d0d2cf')
 for y,h,col in [(2.335,.56,'144b70'),(1.367,.972,'d0d5d1')]:
  f.box(0,y,0,.756,h,.11,col)
 for a in [f,f.sub(turn=pi)]:
  a.sign(0,2.69,.06,.714,.231,text,'144b70')
  a.sign(0,2.47,.06,.7,.142,en,'144b70','c7e3f1')
  a.sign(0,2.16,.069,.672,.165,'校园巴士   SHUTTLE','e2e5df','2a4860')
  a.box(0,1.833,.073,.596,.033,.018,'c29a62')
  for x in np.arange(-.244,.29,.122):a.circle(x,1.85,.083,.034,'35627a',n=8)
  for h in (1.55,1.62,1.69):a.box(0,h,.071,.511,.018,.017,'98a4a4')
 f.block(0,0,.29,.26)
 counts['shuttleStops']+=1
def bench(f):
 for x in (-.682,.682):f.box(x,.11,0,.152,.326,.427,'999995')
 for i in range(5):f.box(0,.451,i*.094-.186,1.953,.061,.078,'7b5141','995f40',True)
 counts['benches']+=1
def gatehouse(f):
 # Sandstone frame with recessed glass, mullions, fascias and an articulated door.
 f.box(0,.075,0,3.5,.199,2.626,'88887c')
 f.box(0,.274,0,3.16,.813,2.341,'c6c2b6')
 f.box(0,1.087,0,3.108,1.379,2.29,'415861','4c6065')
 for u in [-1,1]:
  for v in [-1,1]:f.box(u*1.541,1,v*1.152,.121,1.4,.121,'a5a79f')
  for k in range(-2,3):f.box(.508*k,1.057,u*1.161,.037,1.42,.04,metal)
  for k in range(-1,2):f.box(u*1.562,1.084,k*.565,.049,1.4,.04,metal)
  for y in (1.08,2.206):
   f.box(0,y,u*1.161,3.165,.036,.061,silver)
   f.box(u*1.555,y,0,.061,.043,2.35,silver)
 f.box(.88,.271,1.19,.907,2.05,.084,'515f63')
 f.box(.88,.38,1.235,.796,1.833,.022,'3d545e')
 f.box(.58,1.062,1.286,.038,.383,.034,'ede9dc')
 f.box(0,2.432,0,3.396,.225,2.61,'e0dbcd')
 f.box(0,2.667,0,4.053,.147,3.257,'868883','c2c2b9',True)
 f.box(0,2.605,1.584,3.636,.031,.069,'faf1cf')
 f.block(0,0,3.25,2.365)
 counts['booths']+=1
def portal(f,label,en):
 # A two-lane entry island. Booms are upright so both sides remain open.
 f.box(0,.045,0,1.523,.158,6.14,'a09c8e','cbc5b3')
 for m in [-1,1]:
  f.post(0,m*3.07,.062,.131,.763,'b6b1a3',12)
  f.post(m*.416,m*2.27,.208,1.081,.111,'424a4a')
  f.box(m*.416,1.051,m*2.27,.208,.294,.279,ink)
  f.box(m*.416,1.166,m*2.27+m*.142,.135,.056,.015,'69d297')
  f.box(m*.52,.219,m*1.445,.347,.953,.273,'ce9e3e')
  for k in range(9):f.box(m*.52,1.164+k*.297,m*1.445,.107,.298,.108,white if k%2 else 'c04336')
  f.rect(m*2.527,m*4.644,3.06,.192,.127,'e0dbcf')
  for j in range(-2,3):f.rect(m*2.543,m*(6.805+j*.543),2.906,.253,.127,'ece9dd')
 f.box(0,.21,0,1.327,1.333,.401,'7e8281','b8b6ac')
 for a in [f,f.sub(turn=pi)]:
  a.sign(0,1.15,.204,1.239,.567,label+'|'+en,'204761')
 f.block(0,0,1.47,6.207)
 counts['islands']+=1
def drive(points,width,level=.105,c='898780',border=True):
 v=np.array(points,float);dirs=np.gradient(v,axis=0);norm=dirs[:,::-1]*[-1,1];norm/=np.linalg.norm(norm,axis=1)[:,None]
 for i in range(len(v)-1):
  for d,e,y,col in [(-width/2,width/2,level,c)]+([(-width/2,-width/2+.114,level+.003,'c7c4b7'),(width/2-.114,width/2,level+.003,'c7c4b7')]if border else []):
   face([point(v[j]+norm[j]*k,y) for j,k in [(i,d),(i,e),(i+1,e),(i+1,d)]],col,'L')
def basement(f):
 # The canopy in IMG_3749–3751 covers a stair, not a bus stop.
 paving(f,3.72,8.46,.127)
 f.rect(0,0,2.768,7.87,.132,'485353')
 for j in range(8):f.rect(0,3.545-j*.416,2.552,.342,.133,tint('a5a6a0',1-j*.082))
 for i in [-1,1]:
  x=i*1.415
  f.box(x,.123,0,.127,.28,7.86,'93948e')
  for z in [-3.84,-1.92,0,1.92,3.84]:
   y=2.24+z*.18;f.box(x,.34,z,.094,y-.34,.09,'46595e')
   f.beam((-1.457,y,z),(1.457,y,z),.069,'464f52')
  f.beam((x,1.545,-3.84),(x,2.93,3.84),.119,'3c4e50')
  f.beam((x,1.18,3.84),(x,.43,-2.25),.051,'b2b9b6')
  f.beam((x,.428,-3.756),(x,2.02,3.84),.073,'566569')
  face([f.p(x,.34,-3.8),f.p(x,1.56,-3.8),f.p(x,2.88,3.81),f.p(x,.34,3.81)],'d9edf0','M',2)
 face([f.p(-1.52,1.565,-3.97),f.p(-1.52,2.99,3.97),f.p(1.52,2.99,3.97),f.p(1.52,1.565,-3.97)],'dcfafa','M',2)
 f.block(0,-.55,2.95,6.7)
 counts['glassStairs']+=1
def bay(f,count,depth=4.51):
 for i in range(count+1):
  x=(i-count*.5)*2.575
  f.rect(x,0,.093,depth,.132,'e5dfd4')
  if i==count:continue
  f.rect(x+1.286,-depth/2,2.58,.12,.136,'ece2ce')
  for j in [-1,1]:
   f.box(x+1.29+j*.67,.132,-depth*.36,.602,.106,.139,'393a37')
   f.box(x+1.29+j*.67,.239,-depth*.36,.291,.009,.146,'ddb745')
 counts['parkingBays']+=count
def ramp(f,label):
 f.rect(0,0,3.693,18,.106,'606469')
 for j in range(9):
  for d in [-1,1]:
   a=1.58*d;z=j*1.66-7.14
   face([f.p(0,.112,z-.84),f.p(a,.112,z),f.p(a,.112,z+.206),f.p(0,.112,z-.636)],'e2e4da','M')
 for d in [-1,1]:
  f.box(d*1.91,.072,0,.189,.389,18.24,'888980','b5b7b6')
  f.box(d*1.91,.454,0,.084,.756,18.24,'656f73')
  for j in range(12):f.box(d*1.91,.46,-8.39+j*1.521,.117,.892,.174,'b8bdb9')
  f.box(d*1.91,1.301,0,.113,.069,18.218,'b3bdbb')
  f.block(d*1.91,0,.14,18)
 f.rect(0,8.908,3.613,.29,.115,'41403a')
 for j in range(-13,14):f.rect(j*.13,8.908,.018,.255,.116,'9a9991')
 f.box(-1.902,1.436,7.25,.091,1.391,.087,'848e89')
 f.box(-1.902,2.157,7.25,1.544,.611,.089,'194f7b')
 f.sign(-1.902,2.443,7.311,1.458,.422,label,'194f7b')
 counts['rampAprons']+=1
def build_places():
 # West approach. Retain the V64 gatehouse, the canal crossing and CC island.
 drive([(-375.2,6.3),(-352,5.8),(-337,5.2),(-328,5),(-319,1),(-308,-7)],6.44,.116,'aeaa9e')
 drive([(-334,-6.1),(-317,-6.3),(-308,-8.3)],6.3,.112,'aca89f')
 for z in (2.21,9.38):rails(Frame((-359.6,z)),15)
 shrubrow(Frame((-346.,.77)),11)
 sign(Frame((-341.2,1.32),(-1,0)).sub(turn=pi/2),'no')
 sign(Frame((-336.2,9.92)).sub(turn=-pi/2),'walk')
 for x in [-370.7,-368.8,-366.9]:bollard(Frame((x,9)),0,0)
 for x in [-370,-356,-342]:cone(Frame((x,4)),0,0)
 for i in range(12):Frame((-358,6.34)).rect((i-5.5)*2.43,0,.031,5.97,.124,'8e8c85','F')
 add('west-gate','西门','West Gate',166,-363,6.16,'会议中心西侧，保留原岗亭，补另一侧桥面、分流岛和两侧护栏。',-.48)
 cabinets(basis(150,-6.84),'west','西门取餐',False)
 add('west-pickup','西门外卖柜','West Gate Pick-up',150,*at(150,-4.43),'按校方总图定位在进校车道南侧，柜体格数和配色暂用简化模型。',pi/2)
 # North residence crossing. Keep a double line of cabinets with four independent guards.
 north=Frame((146.4,-239.27));cabinets(north,'north','取餐柜',True)
 for x in (140.9,151.9):bollard(north,x-146.4,1.36)
 north.rect(-3.33,4.797,2.42,1.17,.086,'d9b344')
 north.rect(-3.33,4.797,2.267,1.015,.087,'53565a')
 north.sign(-3.33,.088,4.797,2.105,.809,'慢   ↓   车道','53565a','efece3',True)
 for x in [143.02,151.92]:bollard(north,x-146.4,11.68)
 add('food-pickup-locker','北侧宿舍外卖柜','Residence Pick-up',880.2,148.1,-237.1,'H、D 栋之间北望。两组柜、四段警示板、斑马线和黄框车道标线依据近照重建。',0.)
 stop(Frame((132.6,-240.45)),'本科生宿舍','UNDERGRAD RESIDENCE')
 add('north-stop','本科生宿舍站','Undergraduate Residence Stop',865,133,-236.4,'北侧宿舍校车站，与球场北门分开设置。')
 # New northern entry on the east end of Chuanshi Road, immediately north of the stadium.
 drive([(368.5,-256.5),(368.5,-245.8),(368.1,-239.12)],10.52,.11,'727474')
 # Match the north entrance to the curved outer gutter, instead of squaring off its end.
 z0=np.linspace(1086,1115,121)
 rail=at(z0,-3.109)
 for i in range(20):
  l=362.84+i*.526;r=l+.526
  def mouth(x,y):
   return (x,y,float(np.interp(x,rail[:,0],rail[:,1])))
  face([(l,.11,-239.12),mouth(l,.071),mouth(r,.071),(r,.11,-239.12)],'727474','L')
  if i in [0,19]:
   a=l if i==0 else r-.113
   face([(a,.114,-239.12),mouth(a,.075),mouth(a+.113,.075),(a+.113,.114,-239.12)],'c7c4b7','M')
 portal(Frame((368.5,-245.86)),'北 门','NORTH GATE')
 gatehouse(Frame((361.92,-245.09),(0,-1)))
 rails(Frame((353.05,-247.5)),8);rails(Frame((381.51,-247.5)),9)
 for x in [360.69,363.22,373.64,376.01]:bollard(Frame((x,-240)),0,0)
 add('north-gate','北门','North Gate',1100,371.16,-252.75,'传是路一侧，按官网访客图对准球场东北侧，门岛、栏杆和岗亭按示意尺寸制作。',2.82)
 edges()
 parkland()
 # Photos of the stair canopy by the courts and both parking approach aprons.
 basement(Frame((261.74,-225.76)).sub(turn=-pi/2))
 shrubrow(Frame((261.74,-223.67)),8.3)
 paving(Frame((267.22,-226.97)),3.53,4.85,.119)
 add('stair-north','北网球场玻璃梯亭','Tennis Court Stair Canopy',999,266.98,-226.12,'按 IMG_3749、3750、3751 的斜屋面、透明侧墙和下行踏步建模，仅作入口景观。',pi/2)
 ramp(Frame((383.19,-203.6)).sub(turn=pi),'P  ·  访客停车')
 ramp(Frame((382.78,-83.9)),'P  ·  校内停车')
 add('pitch-ramp','球场东侧坡道','Stadium Ramp',1261,383.05,-73.1,'地库入口补白色斜纹、截水沟和金属扶栏，未扩展到地下停车层。')
 # East employee courtyards.
 cabinets(Frame((383.88,66.24),(0,-1)),'east','东侧取餐',False)
 add('east-pickup','员工中心外卖柜','Employee Center Pick-up',1410,386.11,65.58,'校方地图标在员工中心东侧。柜体朝向、格数和颜色按同类设施估算。',pi/2)
 stop(Frame((383.7,82.86),(0,-1)),'员工中心','EMPLOYEE CENTER')
 bench(Frame((383.71,86.66),(0,-1)))
 add('east-stop','员工中心站','Employee Center Stop',1426,386.23,82.51,'位于东环、员工中心外卖柜以南，补候车位置和站牌。',pi/2)
 # Visitor gate. Respect the original central stone, flags, fountain and relief.
 for x,txt in [(131.37,'出  EXIT'),(200.9,'入  ENTRY')]:
  # The measured entrance already has a complete two-way lane, gutter,
  # centreline and a 15.5 m outer turn. Only the public-side tie-in is
  # missing. Do not cover the checkpoint readers or paint with a second road.
  drive([(x,208.91),(x,212.08),(x,226.9)],6.68,.057,'797a79')
  for signum in [-1,1]:
   for z in [213.2,219.1,224.27]:bollard(Frame((x+signum*3.18,z)),0,0)
  q=Frame((x,218.)).sub(turn=pi if x<160 else 0)
  q.sign(0,.082,0,2.331,1.27,txt,'969386','eeeadd',True)
  for i in range(7):q.rect(-2.45+i*.82,-6.2,.484,2.41,.084,'ecebdf')
  for j in (0,1,2):cone(q,-2.587,2.364+j*1.418)
 drive([(131.37,213.733),(166.11,213.71),(200.9,213.72)],3.32,.085,'b4ac9f')
 add('south-gate','南门','South Gate',1697,200.9,215.01,'保留校名石、旗杆和中心景观。新增两侧分流铺地和靠杜克大道的步行连接。',0)
 stop(Frame((100.68,150.84),( -1,0)),'南门','SOUTH GATE')
 add('south-stop','南门站','South Gate Stop',1797,100.3,155.7,'南侧广场偏西的校车停靠点，保留主轴视线。')
 # Residence bays, service apron and IB set-down. Keep original parked-car meshes.
 stop(Frame((-199.86,-160.44)),'学生公寓','RESIDENCE HALL')
 bench(Frame((-203.13,-160.44)))
 add('res-stop','一期学生公寓站','Residence Hall Stop',481,-199.14,-158.15,'北环一期宿舍一侧的站点，补路缘和等候区。')
 for t,n,d in [(468,7,-6.72),(531,6,-6.75),(2021,7,-6.11)]:
  f=basis(t,d);f.rect(0,0,n*2.59+.22,4.61,.094,'716f6c','L');bay(f,n)
  for x in (-n*1.29+.228,n*1.29-.228):cone(f,x,2.38)
 add('north-park','北环停车带','North Loop Bays',466,*at(466,-2.),'结合北环停车实拍与一期车位保留原车阵，补白线、挡车器和端头锥桶。')
 # F1088, F1095, F1106. Light movable bollards are visible along
 # the full set-down instead of in a group of three at the east end.
 for j,x in enumerate((-164.26,-160.39,-157.16,-154.63,-151.849,-149.27,
                       -146.71,-144.06,-141.51,-138.36,-135.78)):
  f=Frame((x,178.187+.059*sin(j*3.11)),layer='M')
  f.box(0,.084,0,.427,.076,.382,'383d40')
  for i in range(5):
   c='996967' if j%3!=1 else '68737e'
   f.post(0,0,.16+.109*i,.109,.161-.021*i,'e1e3df' if i%2==0 else c,8,.14-.021*i)
  f.post(0,0,.705,.05,.064,'454948',8)
  counts['cones']+=1
 add('ib-bend','创新楼南侧','Innovation Building South',2041,*walk(2041),'创新楼南向实拍中的白边、路锥和落客区。')
 drive([(-243,203.93),(-240.9,190),(-239.37,184.8)],2.56,.091,'b79b76')
 # Continuous plank walk on the canal side. Every bay shares both end sections.
 knots=np.linspace(7,137,575)
 for i,(t,u) in enumerate(zip(knots,knots[1:])):
  ribbon(t,u,-8.68,-6.74,.114,'5b4334','L')
  ribbon(t+.008,u-.008,-8.68,-6.74,.133,rng.choice(('8a6041','8c5f41','916046','7c5337')),'M')
 for t,u in zip(knots[:-1:7],knots[7::7]):
  x,z=at(t,-8.52);q,r=at(u,-8.52)
  f=Frame((x,z),(q-x,r-z));l=hypot(q-x,r-z)
  f.box(0,.131,0,.099,1.062,.1,'593928','71462c')
  for y in (.52,.838,1.14):f.box(l*.5,y,0,l+.017,.061,.083,'764631','925b38')
  counts['rails']+=1
 for t in (11,49,77,105,135):
  drive([at(t,-7.78),at(t,-3.13)],1.794,.112,'aa957c')
 for t in [27,98,2125,2182,1520,554,738,1847]:
  f=basis(t,float(garden(t)+.88)).sub(turn=pi)
  x,z=np.rint(pixel(f.x,f.z)).astype(int)
  if grid[z,x]:bench(f)
 add('brook-walk','西溪木栏步道','Creek Walk',105,*at(105,-2.24),'沿溪保留树阵，按西门附近实拍补木板和深色双横栏。')
 add('sw-turn','西南林荫弯道','Southwest Bend',2151,*walk(2151),'环路顺着林带弯回西侧。步道经过天文台旁的支路，避开圆顶台阶。')
 add('service-turn','服务楼折弯','Service Buildings Bend',664,*walk(664),'北段按两期服务楼间的折角接入本科生宿舍区。')
 add('east-corner','员工中心南弯','Southeast Bend',1513,*walk(1513),'员工中心南侧连续转向，衔接访客中心方向。')


def boundary(f,len_m,height=1.42):
 # Recessed steel fence and clipped greens; low detail outside the sightline.
 pieces=int(len_m/2.65)
 step=len_m/pieces
 for i in range(pieces+1):
  x=-len_m/2+step*i
  f.box(x,.038,0,.072,height,.078,'46534e')
  if i<pieces:
   f.box(x+step*.5,.145,0,step,.115,.079,'495650')
   f.box(x+step*.5,height-.06,0,step,.067,.079,'4e5a57')
   for j in range(1,10):f.box(x+j*step/10,.241,0,.023,height-.3,.034,'606c63',layer='F')
 counts['fencePanels']+=pieces
def edges():
 # Road shoulders outside the entry stops prevent the base plane ending at the gate.
 drive([(57,-252),(141,-258.2),(235,-261),(324,-261),(439,-261)],10.86,.068,'666765')
 for i in range(28):
  z= -261+max(0,(220-i*8-141)*.034)
  x=135+8*i
  Frame((x,z)).rect(0,0,3.96,.125,.074,'e7c55b')
 for i in range(10):
  Frame((360+i*.9,-255.6)).rect(0,0,.454,2.18,.138,'ebe8df')
 north=Frame((366,-270))
 north.rect(0,0,147,7,.081,'78804b')
 shrubrow(north,83,1.04)
 boundary(Frame((327,-248.12)),50)
 boundary(Frame((387.4,-248.18)),22)
 for x in [321,340,356,380,398]:lamp(Frame((x,-268.4)))
 for x in [344,356,382,390]:shrubrow(Frame((x,-245.04)),7.1,1.21)
 # Campus side of the pickup points.
 shrubrow(Frame((146.1,-240.92)),15.56,1.23)
 for x in [138.8,154.24]:shrubrow(Frame((x,-239)),3.31)
 for t in [143.6,156.42]:shrubrow(basis(t,-6.83),5.289)
 shrubrow(Frame((382.54,66.28),(0,-1)),8.78)
 for z in (61.86,70.68):shrubrow(Frame((383.85,z),(0,-1)),2.81)
 for f in [Frame((146.51,-239.24)),Frame((383.87,66.23),(0,-1)),basis(150,-6.84)]:
  w=10.393 if f.z<0 else 4.738
  for j in range(4):
   f.rect(0,.856+.207*j,w,.201,.128+j*.002,['88887e','909082','99988b','a9a798'][j])
 # Hedges and a paved path behind the sports complex, including a break at the utility exit.
 for p,q in [(-223,-196),(-194,-162),(-159,-116),(-111,-73),(-71,-35),(-32,2),(8,36),(41,65),(69,103),(107,143)]:
  f=Frame((395.24,(p+q)/2),(0,1))
  f.rect(0,-2.23,q-p,4.31,.072,'646d41','L')
  hedge_strip(f.sub(z=-1.33),q-p,1.34,.689,'597642')
  for i in range(int((q-p)/1.12)):
   soft_bush(f.sub(-.5*(q-p)+i*1.12+.5,-1.317),.326+rng.random()*.223,.697,rng.choice(['546e37','557040','577342','607942']),.396)
 for x in [-371,-362,-352,-342]:shrubrow(Frame((x,12.09)),6.955)
 for x in [359.2,375.14]:
  sign(Frame((x,-249.51)).sub(turn=pi),'walk')
 for x,z,yaw,txt,en in [(-369,1.152,1.57,'西 门','WEST GATE'),(375.71,-244.44,3.14,'北 门','NORTH GATE')]:
  f=Frame((x,z)).sub(turn=yaw)
  f.box(0,.079,0,2.063,.164,.563,'817d72')
  f.box(0,.243,0,1.885,1.043,.251,'d3cebc','e3dfd2')
  f.sign(0,.78,.131,1.682,.624,txt+'|'+en,'d6d3c9','224466')
  f.block(0,0,1.8,.34)
 for x in [119,212]:
  f=Frame((x,213.21))
  shrubrow(f,7.28);bench(f.sub(z=-1.47))

