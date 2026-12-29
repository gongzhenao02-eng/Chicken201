"""Research court and Library, matched to WDR1 and WDR2.

Units in metres. Visible bends, relative sizes and open screens follow the
flight, not a reconstruction of plant function or inaccessible interiors.
"""
from math import pi

# Roof heights after envelope.research() and reading_trim().
LAB = 19.45
LIB = 22.983


def reshape(doc, binary):
    """Keep the old roof footprints as plinths instead of solid penthouses."""
    for i in (726, 727, 728, 777, 778, 780, 279, 280):
        node = doc['nodes'][i]
        group = '09' if i >= 720 else '11'
        assert node['extras']['Campus group'].startswith(group + ' ')
        assert 'rotation' not in node
        h = LAB if group == '09' else LIB
        # Remap the old cap seams and louvers together with their shell.
        node['translation'][1] = h + (node['translation'][1]-h)*.085
        node['scale'][1] *= .085


def ducts(f, y, path, size, color='90999a', layer='M'):
    # Broad trunk with a narrow folded seam across each straight run.
    for (x,z),(u,v) in zip(path,path[1:]):
        assert x == u or z == v
        w,d = abs(u-x)+size,abs(v-z)+size
        f.box((x+u)/2,y,(z+v)/2,w,size*.79,d,color,'b3b8b6',layer=layer)
        if w+d > 4.6:
            f.rect((x+u)/2,(z+v)/2,.077 if w>d else w,d if w>d else .077,
                   y+size*.79+.021,'647073','M')


def screen(f, x, z, span, depth, base, high, gates=()):
    # The lower edge stands on posts. Leave open intervals for the ducts.
    for sign in (-1,1):
        line = x+sign*span*.5
        count = max(2,round(depth/2.15))
        for j in range(count+1):
            p = z+(j/count-.5)*depth
            f.box(line,base,p,.115,high,.13,'939490',layer='M')
        for j in range(count):
            p = z+((j+.5)/count-.5)*depth
            h = high*(.32 if j in gates and sign<0 else .685)
            f.box(line,base+high-h,p,.151,h,depth/count-.032,
                  ('aaa9a6','b3b1ae','bcbab5')[j%3],'cbc8c0',base=True)
    for s in (-1,1):
        p = z+s*depth*.5
        f.box(x,base+high-.93,p,span,.93,.153,'b8b5b0','d8d5cc',base=True)
        for j in range(4):
            f.box(x,base+high-1.08-.112*j,p,span,.055,.136,'888984','adaeab',layer='M')
        f.box(x+.23*span,base,p,.22*span,high-.93,.14,'acaaa5',layer='M')


def plant(f, x, z, w, d, y, h, hood=False):
    # Recessed base, panel cabinet, air return. No extra texture atlas.
    f.box(x,y,z,w-.23,.24,d-.22,'5b6466',layer='M')
    f.box(x,y+.24,z,w,h-.24,d,'939899','c8cbc7',True)
    f.box(x,y+.36,z-d*.5,w*.74,(h-.44)*.76,.08,'485456',layer='M')
    if hood:
        f.rect(x,z,w*.81,d*.78,y+h+.021,'535e60','M')
        for s in (-1,1):
            f.circle(x,y+h+.052,z+s*d*.18,min(w*.23,d*.15),'929895',True,10)
    else:
        f.rect(x,z,w*.92,d*.9,y+h+.02,'dadad4','M')


def lab(f):
    from west import curb
    # WDR2 00:24 / 01:04. West: two banks set in one continuous rectangular
    # screen interrupted by a recessed return. East: smaller, shorter bank.
    for x,z,w,d in ((-15.53,120.08,13.7,58.7),(15.68,123.8,10.07,33.63)):
        f.rect(x,z,w,d,LAB+.211,'737a79','L')
        screen(f,x,z,w,d,LAB+.2,2.94,(2,3,11,12,17,20))
    for x,z,w,d in ((-11.22,101.86,4.41,15.4),(-13.55,125.92,7.9,11.3),
                    (-12.28,140.5,6.67,13.7),(13.69,115.46,4.24,10.3)):
        plant(f,x,z,w,d,LAB+.225,2.54)
    for j,z in enumerate((95.,101.,108.,115.,120.,135.,141.,146.)):
        plant(f,-18.63,z,3.43,3.93,LAB+.228,1.64+.18*(j%3),j%3==0)
    for j,z in enumerate((111.,116.,122.,127.,133.,137.)):
        plant(f,18.08,z,3.14,3.27,LAB+.22,1.82,j%3==0)
    # WDR1 00:38. Exposed south pipe train and the return across the west.
    for k in range(4):
        z = 150.23+.32*k
        x = -25.3-.32*k
        f.box((x+13.4)/2,LAB+.42,z,13.4-x,.204,.193,'aaaead','d1d1c9',True,'M')
        f.box(x,LAB+.42,(z+90.1)/2,.193,.204,z-90.1,'aaacab','d1d1c9',True,'M')
    for p in range(-24,14,5):
        f.box(p,LAB,150.74,.21,.426,1.45,'6f7778',layer='M')
    for p in range(92,151,5):
        f.box(-25.79,LAB,p,1.49,.426,.2,'6f7778',layer='M')
    for path in [
        [(-19.,98.),(-23.3,98.),(-23.3,112.),(-18.4,112.)],
        [(-16.,103.),(-16.,116.),(-10.8,116.),(-10.8,121.)],
        [(-17.,135.),(-20.8,135.),(-20.8,144.),(-14.1,144.)],
        [(13.,116.),(16.,116.),(16.,131.),(13.4,131.),(13.4,137.)],
        [(18.,128.),(21.8,128.),(21.8,139.),(19.,139.)]]:
        ducts(f,LAB+1.13,path,1.16)
    ducts(f,LAB+.23,[(13.,144.),(18.8,144.),(18.8,141.)],1.67)
    for x,z,d in ((23.15,120.,19.6),(-28.35,104.,21.6),(-28.35,143.,19.7)):
        ducts(f,LAB+.11,[(x,z-d/2),(x,z+d/2)],.68,'77848a')
    # WDR2 00:24. The warm, weathered covers are visible from the grove.
    for j in range(8):
        f.box(23.62,LAB+.1,110.+1.28*j,1.54,.91,1.23,'817970',
              ('91604d','a46d57','8a7770')[j%3],layer='M')
    plant(f,11.52,142.2,3.2,3.1,LAB,1.67)
    # Court upstands follow the existing stepped void. No cap across it.
    for x,z,u,v in [(-6.29,97.39,-6.29,139.4),(-6.27,139.4,9.8,139.4),
                     (9.8,139.4,9.8,104.66),(9.76,104.66,14.64,104.66),
                     (14.64,104.66,14.64,97.48),(-31.94,81.2,-31.94,124.69),
                     (-31.94,132.55,-31.94,157.6),(-31.94,157.6,-17.,157.6),
                     (-6.2,157.6,25.09,157.6),(25.09,103.54,25.09,157.48)]:
        f.box((x+u)/2,LAB,(z+v)/2,abs(u-x)+.23,.58,abs(v-z)+.23,'b9b6af','dad7cf')
    # West service notch and southern wing. Leave the door centre clear.
    for j in range(13):
        p=133.12+1.947*j
        f.box(-32.31,4.15,p,.715,15.24,.359,'c9c5bd','e3ddd5')
    for z,d in ((145.03,25.22),(103.11,43.76)):
        for y in (4.04,19.32):
            f.box(-32.46,y,z,.884,.26,d,'bdbab1','dad7cc')
    f.box(-30.68,7.87,128.59,2.72,.36,7.51,'777c7e','a2a19d',True)
    for x,w in ((-24.34,15.3),(9.44,31.4)):
        for y in (4.12,19.1):
            f.box(x,y,158.05,w,.375,.715,'ccc7bc','dfdace')
        for y in (7.46,12.02,16.34):
            for k in range(3):
                f.box(x,y+.233*k,158.05,w,.093,.44,'535d62','868f91',True,'M')
        for side in (-1,1):
            f.box(x+side*(w/2-.66),4.13,158.076,1.32,15.01,.74,'ccc9bf','dbdad2')
    f.box(-13.45,4.13,153.74,6.36,.156,2.89,'47676e','759395',True,'M')


def library(f):
    from west import curb
    # WDR1 00:57–01:45. Distinct central rooflight, west service court
    # and broad, mostly clear eastern apron. The original transoms stay.
    curb(f,91.87,52.57,LIB,69.01,48.35,.43)
    f.rect(91.875,52.57,68.5,47.87,LIB+.024,'d5d4cc','L')
    for j in range(19):
        f.rect(59.8+3.68*j,52.57,.089,47.7,LIB+.046,'a5a8a4','M')
    for j in range(13):
        f.rect(91.85,30.15+j*3.73,68.41,.076,LIB+.049,'a5a8a4','M')
    for j in range(21):
        for k in range(7):
            f.rect(72.127+(j+.5)*1.507,46.635+(k+.5)*1.907,1.431,1.828,
                   23.905,('82959e','8598a1','889aa3')[(k+j*2)%3],'L')
    for x,z,w,d in ((87.95,46.61,32.1,.28),(87.95,60.01,32.1,.28),
                    (72.09,53.32,.28,13.1),(103.86,53.32,.28,13.1)):
        f.box(x,LIB,z,w,1.011,d,'b7b9b3','d4d4cb')
    for side in (1,-1):
        z=68.64 if side==1 else 37.24
        dep=11.49 if side==1 else 13.85
        f.rect(78.32,z,32.44,dep,LIB+.183,'717b7b','L')
        curb(f,78.32,z,LIB+.16,32.44,dep,1.42)
        for j in range(5):
            x=65.51+6.27*j
            plant(f,x,z+side*1.82,4.79,3.02,LIB+.196,1.74+.28*(j%2),j%2==0)
            plant(f,x-1.02,z-side*1.96,2.37,2.21,LIB+.196,1.16)
            ducts(f,LIB+1.32,[(x-1.2,z+side*1.94),(x-1.2,z-side*.33),
                               (x+1.7,z-side*.33),(x+1.7,z-side*3.88)],1.025,'a3a9a9','L')
    for k in range(3):
        f.box(60.43+.345*k,LIB+.19,52.6,.218,.213,37.3,'8b9597','b4bbb9',layer='M')
    # Existing podium terrace has five narrow planters. Extend its planted
    # edge into the three U-shaped strips visible at 01:49, keeping the walk.
    for j in range(3):
        z=37.49+15.15*j
        for x,c,w,d in ((50.36,z-5.4,9.78,1.33),(50.36,z+5.4,9.78,1.33),(54.58,z,1.34,9.47)):
            f.box(x,8.944,c,w,.346,d,'7b7e70','575d42')
            for k in range(6):
                a=(k-2.5)/6
                f.box(x+(w*a if w>d else 0),9.29,c+(d*a if d>w else 0),
                      w/6 if w>d else w,.39+.057*((k+j)%3),d/6 if d>w else d,
                      '525936',('666b39','707642','7b803e','5a6436')[(k+j)%4],layer='M')
    for x in (57.064,126.68):
        f.box(x,18.08,52.57,.129,.33,48.59,'33435e')
    for z in (28.064,77.086):
        f.box(91.88,18.08,z,69.56,.33,.128,'33435e')


def build():
    from mesh83 import Frame
    frame = Frame((0,0),layer='L')
    lab(frame)
    library(frame)
