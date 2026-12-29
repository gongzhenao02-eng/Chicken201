"""5126 and 5129–5135. The court fence is west, on the right when
looking along the avenue at the observatory. Distances are estimates."""
from math import cos, sin, hypot, tau
from random import Random
from survey_parts52 import box, quad, tile, tone, hedge
from study69 import add_tree

X=-237.
ROW=3.17
CENTRES=(111.,117.,123.,129.,135.,141.,147.,153.)
BEDS=((112.83,121.26),(125.2,137.76),(140.24,152.72))
LEAF=('213828','31492f','425b33','4c6735','5e7636','6c803d')


def layout(flat):
    from clearance67 import discard_sites
    # Remove earlier rings of rigid leaves and the isolated proposed seat.
    for k in ('fw43Root2','fw43Root3','fw42Green','fw42Sofa','v38Ground',
              'v38Hedge','v38Grass','ginkgo','grass','v41GrassEdge'):
        if k in flat:
            flat[k][:]=[p for p in flat[k] if not (abs(p[0]-X)<7.51 and 99<p[2]<155.86)]
    # Same run on both sides. Stop before the circular walk. No braces
    # on the two rows or on the next trees showing past the low hedge.
    discard_sites(flat,lambda x,z:abs(x-X)<4.728 and 109.84<z<154.16)
    for k in ('fwLime','fwFineTree'):
        for p in flat[k]:
            if abs(p[0]-X)<11.68 and 105.<p[2]<165.:
                flat['fw50Wash'].append(p.copy())
        flat[k][:]=[p for p in flat[k] if not(abs(p[0]-X)<11.68 and 105.<p[2]<165.)]
    for q in (-1,1):
        for i,z in enumerate(CENTRES):
            add_tree(flat,3,X+q*ROW,z,1.195+.058*sin(i*2.179+q*.638),2.07*i-.66*q,'fw50Wash')
    # 5126, 5133, 5135. The dark background is a continuous belt seen
    # from either flank. Avoid inferring individual species from the canopy.
    for j,(x,z) in enumerate(((-254.58,182.82),(-251.6,186.48),(-246.3,192.62),
                               (-240.13,186.47),(-235.1,185.69),(-231.7,193.05),
                               (-226.63,191.36),(-221.4,182.74),(-232.63,187.53),
                               (-244.54,186.7),(-222.66,188.01),(-236.6,193.87),
                               (-255.38,188.64),(-249.18,191.34),(-228.02,185.94))):
        if any(hypot(p[0]-x,p[2]-z)<2.02 for k,rows in flat.items() if k.startswith('canopy') for p in rows):continue
        add_tree(flat,0,x,z,1.77+.156*cos(j*2.59),j*1.774,'fw50Wash')
    for k in ('canopy0','fw50Wash'):
        for p in flat[k]:
            if abs(p[0]-X)<19 and 185<p[2]<194 and p[3]<1.53:
                p[3]=round(1.599+.149*cos(p[0]),3)


def surface(s):
    # One course of small bricks between narrow flush kerbs. Match the
    # top of the curved ring at z=157.08 and the old walk at z=100.
    z0,z1=100.,157.19
    quad(s,'a6a8a1',[(X+q*1.492,h,z) for q,h,z in
         ((-1,.038,z0),(-1,.069,z1),(1,.069,z1),(1,.038,z0))])
    for q in (-1,1):
        for j in range(45):
            u=(j+.5)/45
            z=z0+u*(z1-z0)
            y=.038+.031*u
            box(s,'a9a89c',X+q*1.535,y-.019,z,.093,.054,(z1-z0)/45-.009)
            box(s,'4d5046',X+q*1.486,y-.006,z,.009,.017,(z1-z0)/45-.003)
    # A short gap in the left border where the branch joins (5132).
    for z in (137.919,140.11):
        box(s,'b7b5ad',X+3.91,.052,z,4.676,.103,.136)
    tile(s,'99968a',X+3.846,.048,139.014,4.573,2.118)


def paving(grid):
    for i in range(-954,-941):
        for j in range(400,629):
            grid[i*8192+j]=round(38+31*(j-400)/228)
    for i in range(-941,-923):
        for j in range(552,561):grid[i*8192+j]=48


def root(s,x,z,i,low):
    # 5131. Each individual tuft rises near the trunk then rolls over
    # the outer lip. The core stays closed when blades thin at distance.
    k=.946+.054*cos(i*5.711+x)
    rng=Random(5129+i+round(11*x))
    s.disk('393922',x,.029,z,.814*k,.047,.78*k,n=21)
    rings=[(.157,.153),(.24,.319),(.39,.357),(.596,.29),(.725,.098),(.793,.031)]
    for j in range(18):
        for n,(a,b) in enumerate(zip(rings,rings[1:])):
            def p(m,data):
                r,h=data
                t=m*tau/18
                return x+k*r*cos(t),k*h+.009*sin(4*t+n),z+k*r*sin(t)
            quad(s,LEAF[(1,2,2,1,0)[n]],[p(j,a),p(j,b),p(j+1,b),p(j+1,a)],.86,True)
    for j in range(61 if low else 218):
        t=j*2.399962+rng.uniform(-.083,.083)
        root=rng.uniform(.123,.331)
        r=rng.uniform(.61,.919) if j%3 else rng.uniform(.364,.64)
        h=rng.uniform(.308,.449)
        w=rng.uniform(.0065,.0156) if not low else .031
        col=rng.choice(LEAF[1:] if j%4 else LEAF[2:5])
        pts=[];rgb=[];tri=[]
        for f in ((0,.46,.77,1.) if low else (0,.186,.398,.616,.841,1.)):
            u=t+.22*f*f
            reach=k*(root+(r-root)*(1-cos(f*2.071))*.681)
            y=.052+k*h*(sin(f*2.961)**.7)
            width=w*(1.047-.997*f**3)
            start=len(pts)
            for side in (-1,1):
                pts.append((x+cos(u)*reach-sin(u)*width*side,y+.004*side,z+sin(u)*reach+cos(u)*width*side))
                rgb.append(tone(col,.598+.607*sin(f*3.228)+.08*side))
            if start:
                for face in ((start-2,start-1,start),(start-1,start+1,start)):
                    tri.extend((face,face[::-1]))
        s.facet(pts,rgb,tri)


def seed_heads(s,x,z,rng):
    # 5130. Fine apricot panicles bend back over the thin green blades.
    # Each follows a single rachis. Avoid the regular fan of rigid leaves.
    for i in range(4):
        a=2.4*i+.66*z+rng.uniform(-.35,.35)
        h=rng.uniform(1.17,1.72)
        r=rng.uniform(.151,.445)
        dx,dz=cos(a),sin(a)
        for j in range(7):
            s.leaf(rng.choice(('69743e','827c48','899147','575c2d')),
                   (x,.029,z),a+j*.902,.214+rng.random()*.433,rng.uniform(.542,1.011),.018,.011)
        bend=rng.uniform(.361,.701)
        def p(t,w=0.,v=0.):
            d=r*(.39+.61*t)+.127*t*t
            return x+dx*d-dz*w,h*(.72+.463*t-.301*bend*t*t)+v,z+dz*d+dx*w
        s.reed('898254',(x,.021,z),p(0.),.007,4)
        c=rng.choice(('b7ab8f','d7c5a0','c3b599','dfd0b2'))
        for j in range(4):
            s.reed(c,p(j/4),p((j+1)/4),.005,3)
        for j in range(13):
            t=j/15.
            length=(.164-.091*t)*rng.uniform(.73,1.08)
            shade=rng.choice(('dccca8','b2a58a','d1be9a','c3b69a','dcd2ba'))
            for sign in (-1,1):
                w=sign*length*.37
                u=t+length
                dy=.012*rng.uniform(-1.,1.)
                quad(s,shade,[p(t),p(u,w*.84,dy+.018),p(u+.074,w,dy),
                              p(u,w*.55,dy-.016)],rng.uniform(.71,1.08),True)


def avenue(S,put):
    s=S()
    surface(s)
    from detail80 import stone_run
    stone_run(s)
    put('fw67Approach',s,X,129.,28)
    for q in (-1,1):
        x=X+q*ROW
        for low,prefix in ((False,''),(True,'far')):
            s=S()
            for i,z in enumerate(CENTRES):root(s,x,z,i,low)
            put(prefix+'fw67Sedge'+str(q),s,x,132.,51)
    # First screen, twiggy face and soil trench. The west bed carries
    # the pale inflorescences. The east bed carries the high dark screen.
    rng=Random(5130)
    for q in (-1,1):
        for j,(b,e) in enumerate(BEDS):
            s=S()
            x=X+5.712*q
            hedge(s,(x,b),(x,e),1.031,.674,5130+j+q,
                  ('3f4124','565033','686333','45432c','606435','72733d'))
            if q>0:
                hedge(s,(x+.98,b+.071),(x+.98,e-.122),1.098,1.265,5136+j,
                      ('223423','394727','2c4227','203429','304228','42522c'))
            if q<0:
                for i in range(round((e-b)/.454)):
                    seed_heads(s,x-.747,b+.126+.454*i,rng)
            for i in range(round((e-b)/.147)):
                u=b+.097+i*.147
                foot=(x-q*.542,.02,u)
                bud=(x-q*(.452+.127*rng.random()),.43+.256*rng.random(),u+rng.uniform(-.107,.107))
                s.reed('544331',foot,bud,.012,4)
                s.reed('6c583f',((foot[0]+bud[0])*.5,bud[1]*.5,u),
                       (bud[0]+q*.053,bud[1]-.056,u-.129),.008,4)
            put('fw67DomeHedge'+str(q)+'x'+str(j),s,x,(b+e)*.5,51)
    s=S()
    for q in (-1,1):
        for b,e in BEDS:
            x=X+q*5.044
            box(s,'564635',x,.009,(b+e)/2,.473,.024,e-b)
            for i in range(int(14*(e-b))):
                z=rng.uniform(b,e)
                s.leaf(rng.choice(('806244','9b713d','634328','887040')),
                       (x+q*rng.uniform(-.418,.223),.024,z),rng.random()*tau,.041,.014,.027,.006)
    put('fw50DomeGrass',s,X,132.,52)
    s=S()
    for z in (119.825,133.768,148.962):
        # 5129. Small square lights sit just inside the western bed.
        x=X-4.774
        box(s,'777465',x,.423,z,.162,.85,.15)
        box(s,'474741',x,.853,z,.213,.043,.206)
        box(s,'cccbb8',x,.899,z,.237,.056,.232)
        box(s,'50504b',x,.953,z,.27,.061,.267)
    put('fw69AvenueLight',s,X-4.774,134.,52)
