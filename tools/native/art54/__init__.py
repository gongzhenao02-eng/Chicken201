"""V54. Hand-authored studios in campus coordinates."""
import json
import re
from pathlib import Path
from .staging import breaks, plinth, shelter, HUES
from math import sin,cos
import numpy as np
from .figures import figure, nature
from .shop import Form, seat, body, fittings, COL, DARK, BRASS, ASH, MILK

HERE=Path(__file__).resolve().parent
PITCH=(.77,.059,.114,.169,.224,.286,.348,.418,.501,.602)

def read():
    groups=[]
    for row in (HERE/'studios.txt').read_text().splitlines():
        if not row.strip() or row.startswith('#'):continue
        if row[0]=='@':
            k,title,style=row[1:].split()
            group=dict(key=k,topic=title,style=style,items=[])
            groups.append(group)
            continue
        for token in row.split():
            match=re.fullmatch(r'([a-zA-Z]+)([0-9]{3})([a-z])([^a-zA-Z0-9]+)',token)
            if not match:raise ValueError((group['key'],token))
            form,size,col,name=match.groups()
            assert col in COL and len(set(form[1:]))==len(form)-1,(token,col)
            group['items'].append((name,form,size,col))
    return groups

def shape(item):
    name,form,size,col=item
    o=Form()
    if not (figure(o,name,COL[col]) or nature(o,name,COL[col])):
        body(o,form[0],COL[col])
        seat(o,form,COL[col])
        for ch in form[1:]:fittings(o,ch,COL[col])
    pts,c,f=o.shade()
    lo=pts.min(0);hi=pts.max(0)
    pts=(pts-(lo+hi)*.5)/(hi-lo)+[0,.5,0]
    return pts,c,f

def dims(item):
    return np.array([PITCH[int(i)] for i in item[2]])

def specs():
    return json.loads((HERE/'positions.json').read_text())

# Keep the items on stepped supports and do not bake the stations as flat decals.
STYLES={
    # back height, front height, frame, top, accent
    '架':(1.16,.64,'455960','c99f69','269488'),
    '台':(.947,.749,'465563','c58456','d48349'),
    '柜':(1.057,.73,'574638','e3d9bd','764738'),
    '场':(.72,.204,'445454','b3ae93','d99038'),
    '岛':(.821,.372,'868c83','ddd9c7','62907f'),
    '阶':(.553,.229,'716859','ac8860','91704b'),
    '车':(.976,.675,'354b55','e1d2bb','387e87'),
    '藤':(.617,.321,'645a41','b19b65','698649'),
    '窗':(1.196,.666,'344650','c9b18a','689b9c'),
    '坊':(.908,.64,'454c53','b99872','b45538')
}

def base(o,g,j,x,y,z,w,d,far):
    sty=g['style']
    _,_,frame,top,accent=STYLES[sty]
    B=o.box
    # Separate cap leaves a shadow line across the interrupted support structure.
    if sty=='岛':
        o.loft(frame,[(.012,w-.18,d-.115,x,z),(.065,w-.12,d-.06,x,z),(y-.082,w-.095,d-.056,x,z)],8,.22)
        o.loft(top,[(y-.082,w-.04,d-.022,x,z),(y,w,d,x,z)],8,.24)
    else:
        B(top,x,y-.039,z,w,.078,d)
        B(frame,x,y-.104,z,w-.121,.071,d-.106)
        if sty in '柜阶窗':
            B(frame,x,(y-.115)/2,z,w-.207,y-.115,d-.185)
            if not far and j==1:
                for i in range(6):
                    B(top if sty=='柜'else accent,x+w*(i-2.5)/6.36,(y-.144)*.5+.014,z+d*.5-.089,w/6.56,y-.197,.029)
                    if sty=='柜':B(BRASS,x+w*(i-2.5)/6.36,y-.241,z+d*.5-.044,.113,.027,.041)
        elif y>.17:
            n=4 if w>3.6 else 3
            for i in range(n):
                u=x+(w-.28)*(i/(n-1)-.5)
                if sty=='场':
                    for q in [-1,1]:o.bar(frame,(u,.024,z+q*.302),(u,y-.09,z-q*.257),.027)
                else:
                    B(frame,u,(y-.12)/2,z,.086,y-.09,d-.21)
                if not far:
                    B(DARK,u,.043,z,.154,.075,d-.076)
                    if sty=='车':
                        o.face(DARK,u,.09,z+.301,.161,.161,.08)
                        o.face('cbd0c9',u,.09,z+.35,.081,.081,.025)
            if not far:B(accent,x,.125,z-.006,w-.176,.077,.12)
        if not far and j==1:
            B(accent,x,y-.063,z+d*.5+.004,w-.146,.022,.016)
    if j==0 and sty in '架窗坊':
        h=y+.946
        for sign in (-1,1):
            B(frame,x+sign*(w*.5-.044),h/2,z-d*.5+.051,.091,h,.12)
        B(frame,x,h,z-.145,w,.078,.538)
        B(accent,x,h-.073,z+.082,w,.073,.074)
        if sty=='窗':
            B('526567',x,y+.427,z-d*.5+.02,w-.13,.913,.065)
        if sty=='坊':
            for i in range(9):
                B(top,x+(i-4)*w/9,h+.095,z-.127,w*.1,.115,.608)
        if not far:
            B('ffe7ad',x,h-.062,z-.181,w-.241,.023,.069)
            if sty=='架':
                for i in range(4):B(frame,x,y+.152+i*.193,z-d*.5,w,.04,.047)
    if j==0 and sty=='车':
        for side in (-1,1):B(frame,x+side*(w*.5-.058),1.018,z-.239,.064,2.029,.064)
        for i in range(13):
            u=x+w*(i-6)/13
            c=COL[HUES[g['key'][0]]] if i%2==0 else MILK
            B(c,u,2.094,z+.358,w/13,.054,1.6)
            B(c,u,2.055,z+1.125,w/13,.14,.086)

def deck(group):
    # Taller instruments sit in the back. Measure every solid, including its
    # fittings, before assigning space. Vary gaps instead of intersecting meshes.
    items=group['items']
    rows=[[],[]]
    widths=np.array([0.,0.])
    for i in sorted(range(len(items)),key=lambda i:-dims(items[i])[1]):
        j=int(widths[0]>=sum(dims(q)[0]+.09 for q in items)*.464)
        rows[j].append(i)
        widths[j]+=dims(items[i])[0]+.089
    order=sum(map(ord,group['key']))
    for j,row in enumerate(rows):
        if not row:continue
        row.sort(key=lambda i:(i*7+order)%len(items) if len(items)%7 else (i*8+order)%len(items))
        w=4.94 if j==0 else 4.788
        z=-.376 if not j else .399
        y=STYLES[group['style']][j]
        dims0=[dims(items[i]) for i in row]
        factor=min(1.14,(w-.27-len(row)*.108)/sum(p[0] for p in dims0),.642/max(p[2]for p in dims0))
        space=(w-.243-factor*sum(p[0]for p in dims0))/len(row)
        x=-(w-.243)*.5
        slots=[]
        for n,(p,i) in enumerate(zip(dims0,row)):
            size=p*factor
            yaw=.082*sin(order+3*i) if space>.084 else .028*cos(order+i)
            mid=x+(size[0]+space)*.5
            shift=(.283-size[2]*.45)*sin(n*3.65+order)*.576
            slots.append((i,np.array([mid,y,z+shift]),size,yaw))
            x+=size[0]+space
        yield j,y,z,w,slots

def loc(site):
    x,z,nx,nz=site
    return np.array([x,0,z]),np.array([[nz,0,-nx],[0,1,0],[nx,0,nz]])

def studio(group,site,far=False,notes=None):
    out=Form()
    shift,mat=loc(site)
    for j,y,z,w,slots in deck(group):
        if breaks(group,j):
            plinth(out,group,j,slots,y,len(slots),far)
        else:
            base(out,group,j,0,y,z,w,.76,far)
            if not j:shelter(out,group,y,z,w,far)
        for i,center,size,yaw in slots:
            y=center[1]
            item=group['items'][i]
            name,form,_,col=item
            if far:
                # Occupied silhouette only, at exactly the same envelope.
                u,_,d=center
                sw,h,sd=size
                if form[0] in 'mndPjfVgqeHB':
                    out.loft(COL[col],[(y,sw*.76,sd*.76,u,d),(y+.56*h,sw,sd,u,d),
                                           (y+h,sw*.48,sd*.48,u,d)],4)
                else:out.box(COL[col],u,y+h*.5,d,sw,h,sd)
                continue
            pts,c,f=shape(item)
            rot=np.array([[cos(yaw),0,-sin(yaw)],[0,1,0],[sin(yaw),0,cos(yaw)]])
            pts=(pts*size)@rot+center
            # Low contact falloff is baked per vertex. The shadow never clips a neighbour.
            c*=np.clip(.711+(pts[:,1:2]-y)*4,.71,1)
            count=len(out.vertices)
            out.include((pts,c,f))
            p=pts@mat+shift
            if notes is not None:
                notes.append(dict(name=name,form=form,topic=group['topic'],key=group['key'],
                    ref=group['key']+'-%02d'%(i+1),lo=p.min(0).round(4).tolist(),hi=p.max(0).round(4).tolist(),
                    start=count,count=len(p),triangles=len(f)))
            if size[0]>.085:
                u,_,d=center
                out.loft('6e604c',[(y+.00062,size[0]*.92,size[2]*.86,u,d),(y+.00193,size[0]*.79,size[2]*.815,u,d)],8)
    out.vertices=np.asarray(out.vertices)@mat+shift
    return out

def install(put):
    places=specs()
    for group in read():
        key=group['key']
        site=places[key]
        for far in (False,True):
            part=studio(group,site,far)
            put(('far' if far else '')+'fw54'+key,part,*site[:2],40)

def obstacles(mask,x,z):
    # Clearance is measured against the complete footprint, including both tiers.
    for u,v,nx,nz in specs().values():
        hw,hd=(2.47,.787)if nz else(.787,2.47)
        rows=np.flatnonzero(abs(z.ravel()-v)<hd+.76)
        cols=np.flatnonzero(abs(x.ravel()-u)<hw+.76)
        dx=np.maximum(0,abs(x.ravel()[cols]-u)-hw)
        dz=np.maximum(0,abs(z.ravel()[rows]-v)-hd)
        mask[np.ix_(rows,cols)]&=(dz[:,None]**2+dx**2>=.76**2).astype(mask.dtype)
