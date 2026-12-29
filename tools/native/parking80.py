"""North parking court, 055. Geometry and reserved cells share one schedule.

Positions are estimates from the two rows in the panorama. The five
vehicles are generic parked props. No plates or personal identifiers.
"""
from math import sin,cos,tau,ceil,floor
from survey_parts52 import box,tile,quad,tone

# Bay, body colour, direction towards lane, compact roof, lateral offset.
PARKED=((1,'9faeb2',1,False,.06),(3,'dfded4',1,True,-.053),
        (6,'d3d5cd',-1,False,0.),(9,'385366',1,True,.05),
        (11,'d4c3b6',-1,False,-.079))

def cars():
    for bay,paint,direction,short,dx in PARKED:
        yield -277.25+2.574*(bay+.5)+dx,-173.306,paint,direction,short

def closed(rules):
    u,v,a,b=rules['anchor']
    k=rules['meterScale']
    for x,z,*_ in cars():
        left=ceil(u+(x-a-1.083)*k)
        right=floor(u+(x-a+1.083)*k)
        for y in range(ceil(v+(z-b-2.358)*k),floor(v+(z-b+2.358)*k)+1):
            yield [y,left,right]

def reserve(mask,rules):
    for row,l,r in closed(rules):
        mask[row,l:r+1]=0

def install(s):
    for x,z,c,front,short in cars():
        vehicle(s,x,z,c,front,short)
    # Rubber end stops with twin amber inserts, terminating inside each bay.
    for i in range(13):
        x=-277.25+2.574*(i+.5)
        for side in (-1,1):
            u=x+side*.669
            box(s,'242728',u,.132,-175.606,.494,.097,.144)
            for d in (-.127,.127):box(s,'c6a354',u+d,.146,-175.531,.114,.036,.013)

def vehicle(s,x,z,paint,front,short):
    def p(u,y,v):return (x+front*u,y+.079,z+front*v)
    def slab(col,u,y,v,w,h,d):box(s,col,*p(u,y,v),w,h,d)
    def axis(col,a,b,r,n=6):s.reed(col,p(*a),p(*b),r,n)
    def face(col,pts,g=1.):quad(s,col,[p(*v) for v in pts],g,both=True)
    h=1.482 if short else 1.623
    # Soft contact patch. Its edges fade into the existing asphalt.
    pts=[p(0,.009,0)]
    cols=[tone('171b21',.81)]
    for j in range(24):
        a=j*tau/24
        pts.append(p(1.071*sin(a),.009,2.422*cos(a)))
        cols.append(tone('555555',.96))
    s.facet(pts,cols,[(0,1+(j+1)%24,j+1) for j in range(24)])
    # Octagonal sections with a shoulder line, belt, hood, and bevelled roof.
    def ring(y,w,rear,nose,bevel):
        return [(-w+bevel,y,rear),(w-bevel,y,rear),(w,y,rear+bevel),(w,y,nose-bevel),
                (w-bevel,y,nose),(-w+bevel,y,nose),(-w,y,nose-bevel),(-w,y,rear+bevel)]
    def loft(sections):
        prev=sections[0][0]
        for row,col,g in sections[1:]:
            for j in range(8):
                face(col,[prev[j-1],prev[j],row[j],row[j-1]],g*(.872+.089*cos(j*1.57)))
            prev=row
        return prev
    base=ring(.213,.814,-2.097,2.072,.197)
    belt=ring(.941,.879,-2.104,1.184,.196)
    loft([(base,None,None),(ring(.335,.889,-2.196,2.188,.192),'283136',1.),
          (ring(.471,.91,-2.17,2.203,.19),paint,.81),(ring(.793,.912,-2.158,2.183,.194),paint,1.),
          (ring(.878,.89,-2.163,2.051,.19),paint,1.16),(belt,paint,1.12)])
    roof=ring(h,.712,-1.392 if short else -1.721,.399,.154)
    waist=ring(.996,.86,-2.014,1.115,.184)
    top=loft([(belt,None,None),(waist,'1c272e',1.),(roof,'324859',1.06),
          (ring(h+.052,.673,roof[0][2]+.048,.334,.133),paint,1.32)])
    cap=[p(*v) for v in top]+[p(0,h+.084,-.53)]
    s.facet(cap,[tone(paint,1.19)]*8+[tone(paint,1.29)],
            [(j,(j-1)%8,8) for j in range(8)])
    for q in (-1,1):
        for i in ((2,3) if q==1 else (7,6)):
            axis(paint,waist[i],roof[i],.048,6)
        axis('18252b',(q*.87,.974,-.322),(q*.72,h,-.426),.057)
        axis('adb6b6',(q*.879,.974,-1.833),(q*.879,.974,.931),.016)
        axis('273237',(q*.867,.948,.737),(q*1.013,1.046,.741),.033)
        s.blob(paint,p(q*1.002,1.046,.73),(.114,.071,.087),8,4)
        for v in (-1.293,.063):
            slab('b7c0c1',q*.919,.821,v,.022,.033,.191)
        slab('394149',q*.915,.621,-.324,.016,.453,.013)
        slab('e1ebe9',q*.567,.738,2.184,.311,.134,.059)
        slab('af2b2a',q*.544,.737,-2.171,.349,.149,.052)
        for v in (-1.418,1.423):
            # Tyres, inset rims and five open, tapering spokes.
            def wheel(c,a,b,r,n=16):axis(c,(q*a,.334,v),(q*b,.334,v),r,n)
            wheel('1c2025',.737,.957,.339,20)
            wheel('b3b7b4',.954,.965,.246)
            wheel('384047',.966,.972,.201)
            wheel('9ea4ab',.973,.987,.073,8)
            for j in range(5):
                a=j*tau/5
                axis('c4c8c7',(q*.98,.334,v),(q*.98,.334+.211*sin(a),v+.211*cos(a)),.024,5)
    slab('243038',0,.544,2.202,.913,.227,.037)
    for j in range(3):slab('798385',0,.475+j*.067,2.224,.891,.013,.018)
    slab('2a3842',0,.606,-2.179,.483,.156,.029)
    if not short:
        for q in (-1,1):axis('858f90',(q*.588,h+.091,-1.468),(q*.588,h+.091,.209),.027)


def west(S,put,flat):
    """Reuse the campus cars as instanced props, without number plates."""
    from math import atan2,pi,sqrt
    from exterior87.flight import parking_positions, roadside, WEST_SLOPE
    for i,(paint,short) in enumerate((('cfd3d3',False),('344454',True),('a42c35',True))):
        key='fw92Estate'+str(i)
        positions=[]
        for u,d,shade,sign in parking_positions():
            if i!=shade:continue
            x=-270.708+(u-6*d)/sqrt(37)
            z=-6.25+(6*u+d)/sqrt(37)
            yaw=-atan2(6,1)+(pi if sign<0 else 0)
            positions.append([round(x,4),0.,round(z,4),1.,round(yaw,5)])
        for x,z,shade,sign in roadside():
            if i!=shade:continue
            yaw=atan2(WEST_SLOPE,1)+(pi if sign<0 else 0)
            positions.append([round(x,4),0.,round(z,4),1.,round(yaw,5)])
        model=S()
        vehicle(model,0,0,paint,1,short)
        put(key,model,0,0,28)
        flat[key][:]=positions
