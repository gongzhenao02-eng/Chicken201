"""Facade joinery in engine metres. No access control, indoor slots or new
navigation targets are inferred from a rendered door. Surrounds and infill use instanced geometry.
The detailed banks are batched per facade in conference48 and fronts51.
"""
from pathlib import Path
import json

ALLOY, EDGE, SEAL, CHROME='adb6b8','707f85','2f3e45','d0d6d3'
CLEAR, TINT, LIGHT='617986','496472','768e98'
STONE, DRIP, SHADOW='e4e0d4','a0a3a0','394044'


def frame(box,x,z,nx,nz):
    def add(u,y,d,w,h,t,col):
        box(x+nz*u+nx*d,y,z-nx*u+nz*d,w if nz else t,h,t if nz else w,col)
    return add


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
    for t in data['doors']:
        if not t['active']:continue
        i=t['no']
        x,_,z=t['localAnchor']
        nx,nz=t['normal']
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
        elif i==15:
            limestone(frame(box,x,z,nx,nz),4.756,3.478,.249,1.16)
    data['infill46']=infill(box)
    return model['rows']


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
