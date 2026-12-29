"""Academic Quad, 027/029 and the continuous walk from 4952 to 4966.
All positions are fitted in campus metres, not surveyed botanical records.
"""
from math import sin,cos,tau
from random import Random
from survey_parts52 import box,tile,hedge,tone

# 4952 looking south, 4953–56 turning west: two low forks on the left,
# a narrow opening to the white portal, two taller boles on the right.
# None of the four roots is in the two temporary club rows.
LAWN=(
    ( 1.42,-31.63, .899, .77,2),
    (-4.34,-34.85, .964,2.41,2),
    (-4.78,-43.41,1.265,1.17,4),
    (  .48,-47.83,1.386,3.37,4),
)
# In 029 and 4958 the trees in paving have no outward-projecting braces.
# Existing roots are re-used. These are not another row in front of them.
WALK=(
    (-54.868,-57.083),(-54.189,-50.097),(-54.235,-42.408),
    (-54.201,-34.878),(-55.29,43.661),(-53.999,51.579),
    (-54.15,67.844),(-54.2,76.133),
)

def planting(flat):
    # Remove the obsolete strip that used to cut across the open foreground.
    for name in ('fwBorder0','v38Hedge','v38Ground','fw43Root0','fw43Root1','fw43Root2','fw43Root3'):
        flat[name][:]=[p for p in flat[name] if not (-36.3<p[0]<12.65 and -52<p[2]<-15.36)]
    roots={}
    for family in range(7):
        rows=flat['canopy'+str(family)]
        for row in rows:
            k=row[0],row[2]
            if k in WALK:roots[k]=row
        rows[:]=[row for row in rows if (row[0],row[2]) not in WALK]
    for key in ('fwFineTree','fwLime','fw50Wash'):
        flat[key][:]=[row for row in flat[key] if (row[0],row[2]) not in WALK]
    for x,z in WALK:
        if (x,z) not in roots:continue
        row=roots[x,z]
        row[3]=round(max(.923+.064*cos(z),row[3]),3)
        flat['canopy4'].append(row)
        flat['fw50Wash'].append(row.copy())
    for x,z,k,t,f in LAWN:
        row=[x,0,z,k,t]
        flat['canopy'+str(f)].append(row)
        flat['fwFineTree'].append(row.copy())

def wells(S,put):
    s=S()
    rng=Random(4956)
    for x,z,k,t,_ in LAWN:
        # Patches of soil, no raised circular fixture or kerb in the grass.
        rim=[]
        for j in range(19):
            a=j*tau/19
            r=k*rng.uniform(.46,.613)
            rim.append((x+r*cos(a),.012,z+.81*r*sin(a)))
        for i,p in enumerate(rim):
            u,v,w=p
            c=tone(rng.choice(('574837','534638','5c503c','514838')),1.)
            s.facet([(x,.012,z),p,rim[i-1]],[c]*3,[(0,1,2),(0,2,1)])
            if i%4==0:continue
            for j in range(4):
                s.leaf(rng.choice(('596036','706a38','788249','47562f')),
                       (u,.01,w),rng.random()*tau,.048,.031+.054*rng.random(),.011)
    put('fw69Roots',s,-2,-40,27)

def shoulders(S,put,flat):
    # 4963, 4964: shorter planting on the parking side, longer on the
    # stair side. The rail returns into the path between the beds.
    s=S()
    for x,north,south in [(-82.35,72.73,77.51),(-78.681,74.685,78.968)]:
        z=(north+south)/2
        length=south-north
        box(s,'8f8776',x,.334,z,1.704,.611,length-.046)
        tile(s,'574c39',x,.653,z,1.681,length-.061)
        for j in range(5):
            y=.105+.115*j
            # Staggered ends keep the bonding pattern on both return faces.
            for turn,span in enumerate([length,1.752]):
                pitch=span/(7 if turn==0 else 3)
                u=-span/2
                while u<span/2-.001:
                    b=min(span/2,u+(pitch*.5 if j%2 and u==-span/2 else pitch))
                    m=(u+b)/2
                    color=('c9bea7','c4b89f','d1c6ad','cdc2aa')[(round(u*11)+j)%4]
                    for q in (-1,1):
                        if turn:box(s,color,x+m,y,z+q*(length*.5-.014),b-u-.01,.106,.067)
                        else:box(s,color,x+q*.854,y,z+m,.063,.106,b-u-.01)
                    u=b
        for q in (-1,1):
            box(s,'d8cfbd',x+q*.836,.674,z,.129,.061,length+.041)
            box(s,'cfc6b3',x,.674,z+q*(length*.5-.047),1.547,.061,.129)
        hedge(s,(x,north+.136),(x,south-.143),1.509,1.106,int(abs(x)*100),
              ('3b4526','5a602e','73763a','374124','555f25','858446'))
    from entries80 import south_beds
    south_beds(s)
    put('fw69SouthBed',s,-80,76,24)
    for x,z,k,t in [(-82.47,73.613,.728,2.1),(-82.31,76.578,.632,3.6),
                    (-78.54,75.574,.782,.34),(-78.84,77.846,.714,1.74)]:
        row=[x,.647,z,k,t]
        flat['canopy2'].append(row)
        flat['fw50Wash'].append(row.copy())
    # The crown behind the row of scooters rises over the metal hoops.
    for row in flat['canopy0']:
        if (row[0],row[2])==(-88.416,74.66):row[3]=1.652

def install(S,put,flat):
    planting(flat)
    wells(S,put)
    shoulders(S,put,flat)
