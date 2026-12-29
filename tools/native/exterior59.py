"""Walk-scale construction details. X east, Z south, in campus metres.

These are visual estimates. The passage centreline and landings stay on
the registered navigation grid, independent of the joinery.
"""
from math import hypot,pi
from survey_parts52 import Plane, box, quad, tile

# Long street-facing lines of the existing 15A–H curtain walls, from
# facades46. Ends are cropped at the returns, stairs and red study bays.
# 3765/3795/3882 show white round piers under a dark, open slat ceiling.
WINGS = {
    'A':(-71.50, 1,((160.231,187.663),(190.122,205.051),(224,248))),
    'B':(-136.31,-1,((175,201),(222,252))),
    'C':(-153.74,1,((177,201),(212,224),(236,263.659))),
    'D':(-224.385,-1,((158.85,188.681),(234.86,250.38))),
    'E':(-64.62,1,((44.107,81.923),(92.973,104.989),(107.36,134.921))),
    'F':(-128.40,-1,((42,76),(97,119))),
    'G':(-144.10,1,((48,80),(104,129))),
    'H':(-214.50,-1,((97.174,132),)),
}

def residences(S,put,flat,data):
    # Use a common survey axis for the roof, fascia, underside and columns.
    doors=[d['localAnchor'][::2] for d in data['doors'] if d['active']]
    doors.append((102.071,-63.21))
    for letter,(z,n,spans) in WINGS.items():
        s=S()
        for left,right in spans:
            w=right-left
            x=(left+right)*.5
            a=Plane(s,x,z,0,n)
            a(0,4.361,.869,w,.286,2.12,'9d9b8e')
            a(0,4.444,1.937,w,.438,.119,'dcd9cd')
            a(0,4.216,1.912,w,.058,.172,'424344')
            a(0,4.65,1.92,w,.044,.18,'ebe7db')
            a(0,4.169,.91,w,.102,1.97,'222629')
            for i in range(12):
                a(0,4.099,.12+i*.153,w,.138,.042,'323436' if letter=='D' else '535757')
            if letter=='D' and left<166:
                a(0,4.188,-1.164,w,.184,2.417,'242728')
                for i in range(15):a(0,4.049,-.043-.156*i,w,.152,.046,'292c2d')
                # The exposed end is on the west side, hence positive U.
                a(w*.5,4.377,.183,.155,.523,4.301,'d2cfc8')
            if letter in ('A','E'):
                a(0,4.031,.915,w,.049,2.002,'202426')
                a(0,3.994,1.844,w,.039,.121,'383c3f')
                for i in range(max(1,int(w/.713))):
                    a(-w*.5+.247+.713*i,4.001,.963,.018,.042,1.88,'636565')
            count=round(w/5.85)
            step=w/count
            for j in range(count+1):
                u=(j-count*.5)*(w-.89)/count
                # In 3882 the last two piers flank the stepping walk
                # and line up with those behind them. None in its axis.
                if letter=='C' and left==236 and j>=count-1:
                    u=(257.447 if j==count-1 else 262.337)-x
                if letter=='D' and left<166:
                    # Coordinate the two columns either side of the
                    # stepping path with the actual slope and walk mask.
                    if j==count-1:u=x-165.981
                cx,_,cz=a.p(u,0,1.437)
                if min(hypot(cx-p,cz-q) for p,q in doors)<1.31:continue
                s.disk('c8c7c2',cx,2.057,cz,.266,4.112,n=22)
                for h,r,d,c in [(.079,.285,.158,'969995'),(.164,.274,.014,'5e6260'),
                                (4.04,.292,.096,'777a74')]:
                    s.disk(c,cx,h,cz,r,d,n=18)
            for j in range(count):
                u=(j+.5-count*.5)*step
                a(u,4.039,.871,.092,.038,.083,'ddd6bb')
                for k in range(4):
                    a(u+(k-2)*step*.25,4.44,2.001,.012,.41,.013,'8c8f89')
        put('fw59Gallery'+letter,s,spans[0][0],z,24)

def arcade(S,put):
    # 4983, 4993, 4996–5007. The glazing sits outside the fixing clamps.
    # Stop at each pier instead of cutting a glass sheet through it.
    from survey37 import COLS
    panes=S()
    s=S()
    for j in range(44):
        left=-140+1.5*j
        for i in range(2):
            a=left+.75*i+.009
            b=a+.732
            for x,z in COLS:
                if a<x+.17 and b>x-.17:
                    if a<x:b=x-.17
                    else:a=x+.17
            if b-a<.18:continue
            quad(panes,'c6d8d7',[(a,.169,112.624),(b,.169,112.624),
                                  (b,1.118,112.624),(a,1.118,112.624)])
            box(s,'6d8a87',(a+b)/2,1.119,112.624,b-a,.012,.014)
        # Glazed light strip above the columns and a folded sill.
        box(s,'374141',left+.75,4.065,112.697,1.5,.076,.061)
        box(s,'676b65',left,4.366,112.694,.045,.562,.065)
        quad(panes,'b4cdc9',[(left,4.1,112.68),(left+1.5,4.1,112.68),
                             (left+1.5,4.65,112.68),(left,4.65,112.68)])
    put('fw59Glass',panes,-107,112.62,38)
    put('fw59Beads',s,-107,112.62,24)
    # Stone plinth and the dark slot underneath the top lip of the weir,
    # measured from the four original divider axes (5010–5015, 4967).
    s=S()
    for x in [-132,-128,-124,-120]:
        for side in (-1,1):
            box(s,'222c2e',x+side*.191,.386,98.2,.016,.077,10.35)
            box(s,'617174',x+side*.212,.446,98.2,.013,.045,10.35)
        for j in range(7):
            box(s,'343a3d',x,.511,98.2+(j-3)*1.297,.421,.007,.011)
        for q in (-1,1):
            for j in range(8):
                box(s,'32383b',x+q*.189,.141,93.668+j*1.295,.014,.437,.014)
    put('fw59Weir',s,-126,98.2,24)

def quay(S,put):
    from conference48 import LAGOON,RIVER,LOBBY
    # Follow both sloping runs, keeping the gallery approach free.
    for k,(lo,hi) in enumerate(((LOBBY+4.13,21.35),(21.35,53.55))):
        s=S()
        z=.5*(lo+hi)
        a=Plane(s,LAGOON+RIVER*z,z,1,-RIVER)
        span=(hi-lo)*hypot(1,RIVER)
        pitch=span/7
        # 4051 and 4055. The narrow white lattice stands clear of the
        # deeper limestone piers, with the dark ribbon visible behind.
        for j in range(8):
            u=(j-3.5)*pitch
            if k and j==7:break
            a(u,8.04,1.091,.081,14.546,.043,'ebe9e0')
            a(u+.044,8.04,1.088,.012,14.546,.034,'86898a')
            if j==7:continue
            for side in (-1,1):
                v=u+pitch/2+side*(pitch-.631)*.334
                for h in (7.94,11.41,15.084):
                    a(v,h-.064,.39,1.058,.092,.202,'50565a')
                    a(v,h-.115,.48,1.064,.018,.085,'b7b8b4')
        a(0,15.365,.782,span,.139,.197,'e5e4dc')
        a(0,15.292,.783,span,.022,.159,'767877')
        put('fw59Quay'+str(k),s,a.x,z,24)

def install(S,put,flat,data):
    residences(S,put,flat,data)
    arcade(S,put)
    quay(S,put)
