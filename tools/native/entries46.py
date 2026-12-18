"""Facade joinery in engine metres. No access control, indoor slots or new
navigation targets are inferred from a rendered door. All batches use the
existing instanced cube path on both platforms.
"""
from pathlib import Path
import json
import math

ALLOY, EDGE, SEAL, CHROME='adb6b8','707f85','2f3e45','d0d6d3'
CLEAR, TINT, LIGHT='617986','496472','768e98'
STONE, DRIP, SHADOW='e4e0d4','a0a3a0','394044'


def frame(box,x,z,nx,nz):
    def add(u,y,d,w,h,t,col):
        box(x+nz*u+nx*d,y,z-nx*u+nz*d,w if nz else t,h,t if nz else w,col)
    return add


def pull(add,u,y,d,h):
    for t in (-.44,.44):
        add(u,y+t*h,d-.035,.026,.029,.086,EDGE)
    add(u,y,d,.032,h,.036,CHROME)
    add(u+.013,y,d+.012,.008,h,.015,EDGE)


def opening(add,width,height,top,count,style,depth=.18,base=.082):
    # Depth is positive toward the street. The order is backing, leaves,
    # pressure plate, rubber seal, then the narrow face of each cap.
    gap=width/count
    hotel=style=='hotel'
    heavy=style=='service'
    cap=EDGE if style in ('research','hotel') else ALLOY
    rail=.069 if style=='atrium' else .092
    add(0,base-.008,depth+.013,width+.11,.04,.25,EDGE)
    add(0,base+.018,depth+.09,width,.018,.057,CHROME)
    for k in range(count+1):
        u=k*gap-width*.5
        jamb=rail*(1.44 if k in (0,count) else .76)
        add(u,(base+top)/2,depth,jamb+.025,top-base,.142,SEAL)
        add(u,(base+top)/2,depth+.076,jamb,top-base,.032,cap)
        add(u-jamb*.43,(base+top)/2,depth+.096,.011,top-base,.01,CHROME)
    for k in range(count):
        u=(k+.5)*gap-width*.5
        side=style=='atrium' and k in (0,4,8)
        if heavy:
            add(u,(base+height)/2,depth+.01,gap-.035,height-base,.064,EDGE)
            add(u,1.722,depth+.056,gap*.53,.485,.035,SEAL)
            add(u,1.722,depth+.08,gap*.53-.065,.421,.02,TINT)
        else:
            film=TINT if side or hotel else CLEAR
            add(u,(base+height)/2,depth+.013,gap-.026,height-base-.006,.035,film)
            if side:
                add(u,1.068,depth+.071,gap-.04,.069,.067,cap)
            else:
                # Thin manifestation line, interrupted by each stile.
                add(u,1.058,depth+.039,gap-.086,.027,.008,DRIP)
                add(u,1.083,depth+.039,gap-.086,.006,.008,CHROME)
        add(u,base+.051,depth+.058,gap-.052,.092,.054,cap)
        if top-height>.16:
            add(u,(height+top)*.5,depth+.009,gap-.033,top-height,.036,LIGHT)
        if not side and style!='atrium':
            pull(add,u+(.5*gap-.145)*(1 if k%2==0 else -1),1.216,depth+.158,.485 if heavy else .866)
    add(0,height,depth+.035,width+.123,.121,.15,cap)
    add(0,height-.069,depth+.106,width-.062,.018,.026,SEAL)
    add(0,top,depth+.044,width+.14,.085,.13,cap)
    if style=='atrium':
        add(0,height+.025,depth+.114,.31,.065,.061,SEAL)
        add(0,height+.011,depth+.149,.12,.031,.02,EDGE)
    if style=='residence':
        add(0,height+.072,depth+.036,width+.124,.06,.172,EDGE)


def limestone(add,wide,h,t,projection):
    # The projecting cheeks end under the stone head, not inside the glazed
    # span. Keep fine horizontal joints, a recessed soffit and a drip shadow.
    for sign in (-1,1):
        u=sign*(wide+t)*.5
        add(u,h*.5,projection*.5,t-.024,h,projection,DRIP)
        for i in range(4):
            add(u,h*(i+.5)/4,projection*.5+.021,t,h/4-.014,projection,STONE)
        add(u,h*.5,.13,t+.056,h,.16,SHADOW)
    add(0,h+t*.5,projection*.5,wide+2*t,t,projection,STONE)
    add(0,h-.038,projection*.5,wide,.074,projection-.008,DRIP)
    add(0,h-.066,projection-.084,wide,.03,.021,SHADOW)
    for i in range(1,9):
        add((wide+2*t)*(i/9-.5),h+t*.5,projection+.006,.013,t,.014,DRIP)
    for i in (-.36,-.12,.12,.36):
        add(i*wide,h-.081,projection*.57,.33,.036,.127,'ffcb7b')


def innovation(add,model):
    width=model['jambSpacing']*model['panelCount']
    opening(add,width,model['transom'],model['head'],model['panelCount'],'atrium',.209,.13)
    limestone(add,width+.27,3.21,.466,1.17)
    # The lobby glazing is set back below the bronze soffit. Continue the
    # surveyed nine divisions up to the head of the four-metre storey.
    for k in range(10):
        add((k-4.5)*model['jambSpacing'],4.128,.171,.058,1.024,.092,EDGE)
    add(0,4.636,.17,width+.115,.086,.094,ALLOY)
    for k in range(9):
        add((k-4)*model['jambSpacing'],4.14,.087,1.145,1.013,.042,LIGHT)
    # Slab covers the imported flat plinth, with a shadow gap at the mat.
    add(0,.063,1.51,15.71,.031,2.923,'c6c3b9')
    add(0,.089,.84,8.844,.022,1.236,SHADOW)
    for k in range(10):
        add(0,.101,.285+.119*k,8.785,.009,.018,EDGE)
    for k in (-1,1):
        add(k*5.09,.135,1.064,.63,.092,1.816,STONE)


def prepare(data,box):
    model=json.loads(Path('shared/doors/frames46.json').read_text())
    actual=model['rows']
    trace=[]
    # Retain each distinct residence entrance from the model, including those
    # without a linked interior. The sign comes from the exterior footprint.
    for group,x,z,nz,top in actual:
        add=frame(box,x,z,0,nz)
        opening(add,2.581,2.7,top,2,'residence',.231)
        trace.append([group,x,z,nz,top])
    for t in data['doors']:
        if not t['active']:
            continue
        i=t['no']
        x,_,z=t['localAnchor']
        nx,nz=t['normal']
        add=frame(box,x,z,nx,nz)
        if t["model"] or i in (1,4,5,69,70,71,72):
            # Conference entries have dedicated diagonal and stone bays.
            # Keep generic frames off the elevated glazed pavilion as well.
            continue
        if any(nz==direction and math.hypot(x-u,z-v)<1.15 for _,u,v,direction,_ in actual):
            continue
        if i in (9,10):
            a=model['atrium']
            offset=frame(box,a['centreX'],z,0,nz)
            # Only the south doors stand above the six step forecourt.
            # Preserve the survey head at 4.636 m by shortening the lights.
            if i==9:
                def raised(u,y,d,w,h,t,c):
                    if y<3.7:y+=.601
                    elif y<4.5:y,h=y+.3,h-.60
                    offset(u,y,d,w,h,t,c)
                innovation(raised,a)
            else:innovation(offset,a)
        elif i in (17,18,19,20):
            opening(add,2.036,2.318,2.397,2,'service',.382)
        elif i==12:
            # Recessed 7.01 m bay, just under the eastern return.
            opening(add,3.226,2.556,3.319,4,'research',.29)
        elif i==15:
            # East side per field notes. West door hardware is retained in
            # its original angled mesh. The south bank remains non-navigable.
            opening(add,4.536,2.592,3.389,4,'library',.339)
            limestone(add,4.756,3.478,.249,1.16)
        elif i in (11,13,14,51,54,56,59,67,68):
            opening(add,4.272,2.518,3.177,4,'research',.391)
        else:
            opening(add,2.47,2.565,3.195,2,'residence',.384)
    data['infill46']=infill(box)
    return trace


def infill(box):
    """Split only identified blank shell faces. Dimensions are taken from
    the envelope, while subdivisions on unmeasured stretches are estimates.
    Keep gaps for entrance banks and never build across a returning wall.
    """
    inventory=[]
    def wall(group,x,z,nx,nz,width,count,tiers):
        add=frame(box,x,z,nx,nz)
        step=width/count
        top=tiers[-1]
        for k in range(count+1):
            u=k*step-width/2
            add(u,top*.5,.069,.068,top,.103,SEAL)
            add(u,top*.5,.126,.034,top,.031,EDGE)
        for j in range(1,len(tiers)):
            h=tiers[j]-tiers[j-1]
            center=(tiers[j]+tiers[j-1])*.5
            if h<1.1:
                add(0,center,.024,width,h-.023,.032,'425560')
            else:
                for k in range(count):
                    u=(k+.5)*step-width/2
                    add(u,center,.025,step-.031,h-.03,.028,TINT)
                    inventory.append([group,round(x+u*nz+.025*nx,4),round(center,4),
                                      round(z-u*nx+.025*nz,4),nx,nz,round(step-.031,4),round(h-.03,4)])
            add(0,tiers[j],.055,width,.062,.085,EDGE)
        add(0,.129,.048,width,.107,.097,SEAL)
    # IB. The two long glazed strips terminate at the stone door cheeks.
    for z,nz in ((116.246,-1),(149.384,1)):
        for a,b,count in ((-199.354,-155.348,26),(-143.746,-64.172,47)):
            wall('IB',(a+b)*.5,z,0,nz,b-a,count,[.167,3.801,4.051,4.728])
    for a,b,count in ((116.246,131.54,9),(136.04,149.384,8)):
        wall('IB',-199.354,(a+b)*.5,-1,0,b-a,count,[.167,3.801,4.052,4.728])
    # AB. The tall vestibule bank on the east is already modelled.
    for a,b,count in ((-6.07,19.57,15),(24.11,45.66,13)):
        wall('AB',-103.87,(a+b)*.5,-1,0,b-a,count,[.165,3.61,4.301,5.294])
    # The stepped south outline of WDR is not a continuous plane. Preserve
    # the uncovered gap under the lintel and the recessed entry mat.
    tiers=[.177,3.743,4.126,7.262,8.06,11.322,12.024,15.101,15.895,19.273]
    for a,b,count,z in ((-32.086,-16.87,10,157.8),(-6.4,25.248,21,157.8),
                         (-9.86,-6.4,2,154.642)):
        wall('WDR',(a+b)*.5,z,0,1,b-a,count,tiers)
    wall('WDR',-16.87,154.941,1,0,5.718,4,tiers)
    wall('WDR',-9.86,153.362,-1,0,2.56,2,tiers)
    wall('WDR',-13.365,152.082,0,1,7.01,5,tiers)
    return inventory
