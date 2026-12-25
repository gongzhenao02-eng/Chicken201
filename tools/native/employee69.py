"""3655, 3663–64. Two elevations across the sports plaza.

Keep the courtyard sides, entrances and surveyed roof steps. The photograph
resolves the light frame, three rows of lights and the narrow, dark end caps.
The spacing of the repeated bays is estimated from the two corner views.
"""
from collections import defaultdict
from math import ceil
import numpy as np
from colleges69 import source_reader,stream
from hall69 import Wall

PALE='limestone light'
ASH='link frame'
DARK='dark frame'
VISION='blue glass'
COOL='cool glass'


class Envelope:
    def __init__(self):
        self.faces=defaultdict(list)

    def face(self,finish,points,tier=None):
        self.faces[finish].append(points)


def affected(tag,x,z):
    if tag=='07F':
        return (x>279.97)&(z<32.314)
    return (z<np.where(x<365.97,48.027,45.051)) | (
        (x>329.721)&(x<363.238)&(z>68.333)&(z<70.537))


def install(doc,raw,offset,extra,flight=False):
    """Replace only complete quads before the pane compiler runs.

    Re-use existing mesh/material slots, with the source scale and origin.
    The top and bottom polygons and roof equipment remain the original ones.
    """
    read=source_reader(doc,raw,offset)
    shells={'07D':Envelope(),'07F':Envelope()}
    east_end(shells['07D'])
    rear_link(shells['07D'])
    avenue(shells['07F'])
    tags={'Apartment ranges.003':'07D','Apartment ranges.005':'07F'}
    if flight:
        from exterior87 import employee_courts
        for key in employee_courts.BANDS:shells.setdefault(key,Envelope())
        employee_courts.draw(shells)
    targets={'Stone corner returns':(PALE,),'Metal window frames':(DARK,ASH),
             'Window wells and inset glazing':(VISION,COOL)}
    for node in doc['nodes']:
        name=node.get('name','')
        if name in tags:
            tag=tags[name]
            section='outer shell'
        elif name.startswith(('OC | 07F | ','OC | 07D | ')) or (
                flight and name.startswith('OC | 07') and name[5:8] in shells):
            _,tag,section=name.split(' | ',2)
            if section.startswith(('Parapet cap','Utility','Service','Inset façade')):continue
        else:continue
        scale=np.array(node.get('scale',[1]*3))
        origin=np.array(node.get('translation',[0]*3))
        assert 'rotation' not in node and 'matrix' not in node
        mesh=doc['meshes'][node['mesh']]
        assert sum(o.get('mesh')==node['mesh'] for o in doc['nodes'])==1
        for p in mesh['primitives']:
            label=doc['materials'][p['material']]['name'].split(' •')[0]
            if not label.startswith('OC | '):continue
            finish=label[5:]
            attrs=p['attributes']
            parts={k:read(i) for k,i in attrs.items()}
            xyz=parts['POSITION']*scale+origin
            tri=read(p['indices']).reshape(-1,6)
            assert len(xyz)==4*len(tri),(name,label)
            # Blender can share material slots between disconnected wings.
            # Preserve the original index winding and per-face attributes.
            pts=xyz[tri]
            x,y,z=(.5*(pts.min(axis=1)+pts.max(axis=1))).T
            remove=affected(tag,x,z)&(y<17.613) if tag in ('07D','07F') else np.zeros(len(x),dtype=bool)
            if flight and section!='outer shell':
                remove|=employee_courts.covered(tag,x,y,z)
            more=shells[tag].faces.pop(finish,[]) if finish in targets.get(section,()) else []
            if not more and not np.any(remove):continue
            ids,idx=np.unique(tri[~remove],return_inverse=True)
            idx=idx.reshape(-1,6)
            kept={k:v[ids] for k,v in parts.items()}
            if more:
                faces=np.array(more)
                normal=np.cross(faces[:,1]-faces[:,0],faces[:,3]-faces[:,0])
                size=np.linalg.norm(normal,axis=1)
                assert np.all(size>1e-8),(name,faces[size.argmin()])
                normal=np.repeat(normal/size[:,None],4,axis=0)
                pos=faces.reshape(-1,3)
                axis=np.argmax(abs(normal),axis=1)
                uv=np.column_stack((np.where(axis==0,pos[:,2],pos[:,0]),
                                    np.where(axis==1,pos[:,2],pos[:,1])))
                new=dict(POSITION=(pos-origin)/scale,NORMAL=normal,TEXCOORD_0=uv,TEXCOORD_1=uv)
                kept={k:np.vstack((v,new[k])) for k,v in kept.items()}
                add=len(ids)+np.arange(len(more))[:,None]*4+[0,1,2,0,2,3]
                idx=np.vstack((idx,add))
            assert 0<len(kept['POSITION'])<65536,(name,label)
            for key,v in kept.items():attrs[key]=stream(doc,extra,v)
            p['indices']=stream(doc,extra,idx,True)
    for g in shells.values():assert not g.faces,g.faces.keys()


def cassette(w,a,b,lo,hi,d,cols=1):
    """Dark zinc infill with a narrow, non-glazed joint."""
    w.block(a,b,lo,hi,d-.197,d,DARK)
    rows=round((hi-lo)/1.297)
    for i in range(cols):
        for j in range(rows):
            u=a+(b-a)*i/cols
            y=lo+(hi-lo)*j/rows
            w.panel(u+.009,u+(b-a)/cols-.009,y+.009,y+(hi-lo)/rows-.009,d+.021,ASH)


def curtain(w,a,b,lo,hi,d,n,storeys):
    for j in range(n):
        u=a+j*(b-a)/n
        v=u+(b-a)/n
        w.block(u-.032,u+.032,lo,hi,d-.086,d+.133,DARK)
        for i in range(storeys):
            y=lo+i*(hi-lo)/storeys
            w.panel(u,v,y,y+(hi-lo)/storeys,d,COOL if (i+j)%5==2 else VISION)
            if i:
                w.block(u,v,y-.223,y+.087,d+.022,d+.107,DARK)
                w.block(u,v,y-.023,y+.086,d+.102,d+.213,ASH)
    w.block(b-.032,b+.032,lo,hi,d-.086,d+.133,DARK)


def vent(w,a,b,lo,hi,d):
    w.block(a,b,lo,hi,d-.123,d-.04,DARK)
    for u in (a,b):w.block(u-.061,u+.066,lo,hi,d-.09,d+.217,ASH)
    rows=max(1,round((hi-lo)/.247))
    for j in range(rows):
        y=lo+(hi-lo)*(j+.34)/rows
        w.block(a,b,y-.053,y+.053,d,d+.19,ASH)
    for j in (1,2):
        y=lo+(hi-lo)*j/3
        w.block(a,b,y-.106,y+.051,d+.006,d+.216,PALE)


def lights(w,a,b,d,n,openings=()):
    """The pale horizontal edges terminate at the tall end cheeks."""
    lo,hi=4.039,16.244
    out=d+1.33
    w.block(a,b,3.151,lo,d-.589,out,PALE)
    w.block(a,b,hi,17.595,d-.602,out,PALE)
    w.block(a,b,lo,lo+.108,d-.327,out-.07,DARK)
    w.block(a,b,hi-.101,hi,d-.164,out-.057,DARK)
    for u in (a,b-.643):w.block(u,u+.643,lo,hi,d-.313,out,PALE)
    a+=.643
    b-=.643
    for j in range(n):
        u=a+(b-a)*j/n
        v=a+(b-a)*(j+1)/n
        if j in openings:vent(w,u,v,lo+.104,hi-.101,d+.114)
        else:curtain(w,u,v,lo+.106,hi-.102,d,2,3)
        if j:
            # The broad piers sit behind the perimeter beam. Only their
            # slender metal edge reaches its leading plane.
            w.block(u-.121,u+.121,lo,hi,d-.104,d+.501,ASH)
            w.block(u-.032,u+.032,lo,hi,d+.454,d+.911,ASH)
    for j in (1,2):
        y=lo+(hi-lo)*j/3
        w.block(a,b,y-.084,y+.091,d+.439,d+.908,PALE)

def avenue(g):
    # The two ends in 3655 & 3663 belong to the same long wing. Their
    # recessed fronts are separated at the notch in the footprint.
    for i,x in enumerate((353.984,316.804)):
        w=Wall(g,x,25.842,0,-1)
        length=35.378
        lights(w,0.,length,0.,10,(1,5,8) if not i else (1,4,8))
        # Return to the original roof edge at the stepped perimeter.
        w.block(0.,length,17.481,17.588,-.489,.012,ASH)
        # Keep the existing north entry, its alcove, sill, hardware and
        # trigger. The shaded base recedes behind the white frame.
        end=length if i else x-321.758
        curtain(w,.613,end,.191,3.151,-.312,round(end/1.487),1)
        w.block(.574,end,.006,.202,-.497,-.151,DARK)
        w.block(0.,.633,.018,3.152,-.431,1.053,DARK)
        for j in range(1,10):
            u=.642+(length-1.286)*j/10
            if u+.284<end:w.block(u-.21,u+.214,.01,3.155,-.458,.067,ASH)
        if not i:
            w.block(end,end+.223,.011,3.283,-.412,1.125,DARK)
            w.block(end+.202,length,.03,3.151,.779,.938,DARK)
        # Close the reveal at the inner notch without bridging across it.
        if not i:
            w.block(length-.681,length,.024,3.151,-.422,1.096,ASH)
        else:
            w.block(length-.681,length,.021,3.151,-.411,1.096,DARK)
    for x,nx in ((316.804,1),(318.606,-1)):
        side=Wall(g,x,26.731,nx,0)
        a,b=(-1.913,2.222) if nx==1 else (-2.222,1.913)
        cassette(side,a,b,.006,17.589,.008,3)
    back=Wall(g,318.61,28.62,0,-1)
    cassette(back,0.,1.811,.006,17.589,.01,2)
    for x,nx in ((353.984,1),(281.426,-1)):
        # Photograph 3664. A single broad pale pier rises from the shrub
        # line. The two zinc planes on either side have no window holes.
        w=Wall(g,x,28.974,nx,0)
        a,b=(-3.376,4.464) if nx==1 else (-4.464,3.376)
        c,d=(0.,3.104) if nx==1 else (-3.104,0.)
        cassette(w,a,c,.013,17.593,.041,round(c-a))
        cassette(w,d,b,.013,17.593,.041,round(b-d))
        w.block(c,d,.009,17.608,-.177,1.143,PALE)
        for u in (c,d):w.block(u-.029,u+.029,.01,17.597,-.071,.957,DARK)
        w.block(a,b,.008,.257,-.112,.133,DARK)
        # Follow the return of the original end stair volume.
        if nx>0:w.block(a,a+.203,.007,17.588,-1.37,.038,ASH)
        else:w.block(b-.211,b,.007,17.588,-1.37,.038,ASH)


def east_end(g):
    # 3664. This is the short end of 07D. Do not continue the north
    # windows through the solid pier directly opposite the pool.
    w=Wall(g,374.538,41.098,0,-1)
    width=11.614
    cassette(w,0.,2.863,.009,17.635,.052,3)
    cassette(w,7.963,width,.009,17.635,-.026,3)
    w.block(2.865,7.966,.012,17.629,-.235,1.224,PALE)
    for u in (2.815,8.019):w.block(u-.062,u+.062,.009,17.605,-.187,.189,DARK)
    w.block(0.,width,.009,.188,-.171,.167,DARK)
    # East and west returns of the same frame visible across the pool.
    for x,nx,z,length in ((374.538,1,45.087,4.108),(362.924,-1,41.125,6.946)):
        side=Wall(g,x,z,nx,0)
        lights(side,0.,length,-.397,2)
        side.block(0.,length,.005,.182,-.779,.086,DARK)
        curtain(side,0.,length,.178,3.151,-.436,3,1)
        side.block(0.,.471,.041,3.155,-.613,.057,ASH)
        side.block(length-.417,length,.012,3.157,-.613,.057,ASH)
        side.block(0.,length,17.517,17.586,-.669,.863,ASH)
        side.block(-.014,.189,3.149,17.582,-.553,.939,PALE)
        side.block(length-.188,length,3.149,17.582,-.553,.939,PALE)


def rear_link(g):
    # The opening in 3664 frames a recessed third elevation beyond the
    # two short end walls. Only its visible north plane changes here.
    w=Wall(g,363.236,69.628,0,-1)
    lights(w,0.,33.297,0.,10)
    w.block(0.,33.297,17.479,17.59,-.826,.129,ASH)
    curtain(w,0.,33.297,.178,3.151,-.46,22,1)
    w.block(0.,33.297,.007,.201,-.63,-.403,DARK)
    for j in range(10):
        u=.143+3.651*j
        w.block(u-.111,u+.153,.0,3.187,-.553,.067,DARK)
    w.block(32.996,33.298,.021,17.54,-.142,1.341,PALE)
    w.block(-.179,.261,.021,17.54,-.135,1.339,PALE)
