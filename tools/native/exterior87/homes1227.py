"""December orbit of the two residential districts.

All dimensions are in the Web campus frame, +x east and +z south.  Heights
and service runs are constrained by the existing eaves and the visible
equipment groups. No aerial images or survey files are required at runtime.
"""
from math import atan2, hypot, pi

import numpy as np

COPING = 'd9d8d0'
FLASH = 'bfc2bc'
LIMESTONE = 'cbc4b4'
SEAL = '575858'
ALLOY = 'a5a8a6'
GLASS = '41545a'
RED = 'b22040'

# In A-D the second survey had already opened these screens. The western
# courts still had white lids above the slats. 09 28–33, 45–48, 56–65 s.
WEST_WELLS = (635, 636, 637, 653, 654, 655, 686, 687, 688, 689, 706, 707, 708, 709)


def reshape(doc, binary):
    """Alter only the decoded mesh. The source GLB stays untouched."""
    from .envelope import mesh_writer
    put = mesh_writer(doc, binary)

    def parts(i):
        node = doc['nodes'][i]
        assert 'matrix' not in node and 'rotation' not in node
        scale, at = np.array(node['scale']), np.array(node['translation'])
        for p in doc['meshes'][node['mesh']]['primitives']:
            attrs = p['attributes']
            acc = doc['accessors'][attrs['POSITION']]
            view = doc['bufferViews'][acc['bufferView']]
            assert acc['componentType'] == 5126 and view.get('byteStride', 12) == 12
            off = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
            local = np.frombuffer(binary, '<f4', acc['count'] * 3, off).reshape(-1, 3).copy()
            world = local * scale + at
            yield doc['materials'][p['material']]['name'], world
            if not np.array_equal(world, local * scale + at):
                attrs['POSITION'] = put(((world-at)/scale).astype('<f4'), 'VEC3', True)

    for i in WEST_WELLS:
        assert doc['nodes'][i]['name'].startswith('Screened roof plant')
        found = 0
        for name, xyz in parts(i):
            if name == 'Aerial':
                assert np.ptp(xyz[:, 1]) < .001
                xyz[:, 1] -= 1.356
                found += 1
        assert found == 1

    # 09 66.57–69.92 s. 14 is a long, narrow blue rooflight with a
    # jog at its west end. Relocate the original enclosure and its slats
    # together and lower just the cap to support the new glazing grid.
    assert doc['nodes'][552]['name'] == 'Roof enclosure 731-449'
    for i in (552, 558, 559):
        for name, xyz in parts(i):
            x, y, z = xyz.T
            keep = y > 22 if i == 559 else np.ones(len(y), bool)
            x[keep] = -.48 + (x[keep]+6.31)*(25.54/28.40)
            z[keep] = -75.57 + (z[keep]+76.27)*(6.26/11.58)
            if i == 552 and name == 'Aerial':
                y[:] = 23.20
            if i == 559:
                # The old standing seams belong to the solid metal lid.
                y[keep] -= .31

    # 11 22.52–40.29 s: lower southern wing and setback longitudinal
    # strip. Preserve the entrance canopies, the two side wings and all
    # ground vertices. In the court a pair of full storeys sits below a
    # narrow clerestory instead of three identical rows of square windows.
    assert doc['nodes'][317]['name'] == 'South residence'
    for i in range(315, 329):
        for _, xyz in parts(i):
            x, y, z = xyz.T
            south = (z > -104.10) & (y > 4.01)
            y[south] = 4.01 + (y[south]-4.01) * ((5.52-4.01)/(9.50-4.01))
            court = (((abs(x+344) < .51) | (abs(x+318.76) < .51)) &
                     (z > -128.67) & (z < -104.75))
            court |= ((abs(z+128.87) < .45) & (x > -342.82) & (x < -318.44))
            # Only detached inset panes, sills, transoms and cladding.
            # The slab, parapet and sidewalls keep their original vertices.
            if i in (319, 320, 321, 322, 323, 326, 327):
                y[court] = np.interp(y[court], (0, 3.14, 3.85, 6.35, 9.50),
                                     (0, 3.91, 4.48, 8.03, 9.50))


def curb(f, x, z, w, d, y, h=.37, side='a9aaa3', top=COPING, width=.24):
    """Upstand with open centre, including the returns at the two ends."""
    for sign in (-1, 1):
        f.box(x, y, z+sign*(d-width)*.5, w, h, width, side, top)
        f.box(x+sign*(w-width)*.5, y, z, width, h, d-2*width, side, top)


def unit(f, x, z, y, w, d, h, lid=COPING):
    f.box(x, y, z, w+.13, .135, d+.14, SEAL, ALLOY)
    f.box(x, y+.12, z, w, h-.12, d, '9da4a3', lid)
    if w > 2.25:
        f.box(x, y+h-.04, z, w+.12, .112, d+.106, FLASH, lid)
        for j in range(1, int(w)):
            f.rect(x-w*.5+j*w/int(w), z, .036, d-.02, y+h+.079, ALLOY, layer='M')


def duct(f, points, y, w=.75, h=.46, colour=FLASH):
    """Segmented trunk with real elbows and exposed ends."""
    for (a,b),(c,d) in zip(points, points[1:]):
        length = hypot(c-a, d-b)
        g = f.sub((a+c)/2, (b+d)/2, atan2(d-b, c-a))
        g.box(0, y, 0, length+.04, h, w, '929b9e', colour, base=True)


def faculty(f):
    # 11 28.03, 30.03, 43.04, 123.12. Pairs of white, four-bay
    # loggias overlooking the court. The floor plate is above clear head
    # height. There is no new obstruction on the ground-floor route.
    for x, sign, depth in ((-344., 1, 13.15), (-318.76, -1, 12.63)):
        g = f.sub(x, -116.77, -sign*pi/2)
        for k in range(4):
            u = (k-1.5)*5.52
            g.box(u, 3.84, 1.036, 5.45, .351, 2.16, 'c9c8be', '8d8e83', base=True)
            g.box(u, 7.946, 1.025, 5.45, .341, 2.18, COPING, FLASH, base=True)
            for s in (-1,1):
                g.box(u+s*2.602, 4.17, 1.033, .257, 3.789, 2.16, COPING)
            # The balustrade has two dark lites with a central rail.
            for s in (-1,1):
                g.box(u+s*1.208, 4.194, 1.885, 2.359, .947, .041, GLASS)
            for t in (-2.42,0,2.42):
                g.box(u+t, 4.172, 1.89, .05, 1.085, .066, '393f42', layer='M')
            g.box(u, 5.217, 1.887, 4.872, .088, .089, SEAL, ALLOY)
        # The narrow raised longitudinal monitor sits between two recessed
        # service terraces. The far eave is higher than the courtyard edge.
        curb(g, 0, -depth/2, 23.19, depth, 9.47, .52, width=.284)
        g.box(0, 9.49, -depth/2, 21.12, 1.095, 4.33, '546568', ALLOY)
        for s in (-1,1):
            for j in range(10):
                g.box((j-4.5)*2.26, 9.535, -depth/2+s*2.189,
                      .077, 1.05, .095, '757977', layer='M')
            for j in range(7 if sign == 1 else 6):
                unit(g, -5.75+j*1.511, -depth/2+s*3.74, 9.506,
                     1.324, .973, .624, 'b7b8b0' if j%3 else COPING)
            duct(g, [(-9., -depth/2+s*4.65), (6.45, -depth/2+s*4.65),
                     (7.63, -depth/2+s*3.46)], 9.681, .201, .166)
        g.box(0, 10.51, -depth/2, 21.78, .226, 4.85, SEAL, 'ccc9c1', base=True)
        curb(g, 0, -depth/2, 21.46, 4.69, 10.72, .145, width=.185)

    # 11 25–30 and 43. A branching duct and grouped housings distinguish
    # the northern bar from the raised monitors on the two flanking roofs.
    curb(f, -330.595, -136.235, 23.68, 14.73, 9.47, .481)
    for j,x in enumerate((-339.05,-333.28,-328.38,-322.18)):
        f.box(x, 3.86, -128.165, 4.74, .268, 1.50, LIMESTONE, FLASH, base=True)
        for s in (-1,1):
            f.box(x+s*2.218, 4.105, -128.165, .294, 4.08, 1.50, COPING)
        f.box(x, 8.172, -128.165, 4.74, .271, 1.49, COPING, FLASH, base=True)
        f.box(x, 4.126, -127.70, 4.16, .951, .071, GLASS, ALLOY)
        f.box(x, 5.084, -127.70, 4.18, .074, .096, SEAL)
        unit(f, x, -135.34, 9.51, 1.124, .885, .96, '7b675f')
        v = -333.1 if j < 2 else -329.46
        duct(f, [(x,-135.39), (x,-136.73), (v,-138.24), (v,-141.31)], 9.776)
    unit(f,-331.13,-139.61,9.51,3.77,1.65,1.387,'a98371')
    for j in range(2):
        duct(f, [(-320.2-j*.24,-130.), (-320.2-j*.24,-137.4),
                 (-330.8,-137.4-j*.24)], 9.684, .163, .165, 'adafad')
    # 11 33.5–40.5, 52–68, 123 s. Glazed clerestory and a real open
    # louvered projection over the path at the east end.
    curb(f,-333.75,-97.31,35.29,11.58,5.50,.284,FLASH,COPING)
    f.box(-333.75,5.513,-95.266,35.24,1.581,7.5,'adb5b5','cecfc9')
    f.box(-333.75,6.232,-99.047,34.12,.605,.123,'657479')
    f.box(-334.43,7.094,-95.288,36.76,.208,8.19,'c4c7c4','d0cfc8',base=True)
    curb(f,-334.43,-95.288,36.75,8.19,7.28,.165,FLASH,COPING,.455)
    for j in range(14):
        f.box(-350.2+j*2.566,6.176,-99.125,.068,.724,.085,FLASH,layer='M')
    for s in (-1,1):
        f.box(-312.29,6.844,-95.33+s*3.816,7.75,.421,.51,'cecfc9',COPING,base=True)
    f.box(-308.517,6.865,-95.33,.334,.394,7.168,FLASH,COPING,base=True)
    for j in range(14):
        f.box(-315.84+j*.536,7.017,-95.33,.148,.241,7.20,'919491',COPING,base=True)

    # A staggered open white trellis, 11 28–44. The feet lie inside the
    # inherited planter/wall masks. Keep the middle of the square clear.
    for a,b,z in ((-334.5,-319.31,-108.93),(-332.1,-319.31,-109.67)):
        f.box((a+b)/2, 3.084, z, b-a, .241, .126,'c6c5ba',COPING,base=True)
    for x in (-336.62,-334.51):
        f.box(x, 3.051, -113.54, .132, .25, 13.95, FLASH,COPING,base=True)
    for x,z in ((-336.62,-120.24),(-334.51,-120.24),
                (-331.78,-108.93),(-331.78,-109.67),
                (-319.53,-108.93),(-319.53,-109.67)):
        f.box(x,.009,z,.133,3.109,.135,FLASH)
    for j in range(5):
        for x,z,w in ((-329.68,-108.12,10.27),(-327.02,-109.24,11.93),(-327.42,-110.36,8.65)):
            f.box(x,3.326,z+j*.205,w,.221,.115,'bfc2b9',COPING,base=True)
        for x,z,d in ((-336.96,-114.03,12.41),(-335.89,-117.15,6.56),(-334.85,-113.89,12.96)):
            f.box(x+j*.206,3.308,z,.121,.213,d,'c2c4bd',COPING,base=True)
    for z in (-108.95,-112.2,-119.99):
        f.box(-335.44,3.073,z,3.36,.232,.129,FLASH,base=True)
    for x in (-331.78,-324.95):
        f.box(x,3.086,-108.93,.126,.24,3.38,FLASH,base=True)


def hall(f):
    # 11 3.5, 12, 78, 85, 90, 107 and 114.5 s. The high glass lobby
    # was only 3.20 m deep at roof level. Carry its white cap to the
    # north return. Retain fw55Residence's front 3.20 m and its doors.
    f.box(-213.16,11.97,-134.62,11.37,2.267,19.84,'d4d6d4','caccc6')
    curb(f,-213.16,-134.62,11.4,19.89,14.221,.439,'dfdfdb','e7e8e1',.483)
    for s in (-1,1):
        unit(f,-211.67,-133.87+s*2.16,14.241,1.27,1.02,.895)
        f.box(-211.67,14.38,-133.87+s*2.73,.986,.64,.141,'78574f')
        for j in range(14):
            f.box(-213.16+s*5.695,12.066,-143.72+j*1.396,.031,2.566,.032,ALLOY,layer='M')
    # Two roof bridges. The existing east link already has its head.
    for x,z,w,d,y in ((-249.85,-116.643,3.158,17.576,8.084),
                      (-175.42,-117.536,3.615,17.064,8.235)):
        for j in range(5):
            f.box(x+(j-2)*.318,y+.111,z,.125,.126,d,'8c8e90',FLASH)
        for s in (-1,1):
            f.box(x+s*(w/2-.121),y-.019,z,.176,.257,d,ALLOY,COPING)
        for j in range(6):
            f.box(x,y-.005,z+(j-2.5)*2.98,1.79,.134,.177,'898f8f')

    # The pair of end blocks at the lake use a darker mineral surround.
    # Keep the southeast skin and the glazing already in fw67NorthWing.
    for x,z,w,d,y,count,dark in (
            (-262.44,-132.91,24.13,15.06,12.03,3,True),
            (-235.91,-133.24,28.58,15.03,12.03,4,False),
            (-192.14,-133.84,30.59,15.01,12.03,4,False),
            (-165.61,-134.24,22.48,15.24,12.03,3,True),
            (-270.36,-100.19,35.69,15.24,12.03,5,False),
            (-238.16,-100.19,15.34,15.24,12.03,2,True),
            (-186.92,-101.28,16.75,15.95,12.48,2,True),
            (-155.83,-101.51,39.94,14.72,12.03,5,False)):
        top = '797571' if dark else LIMESTONE
        g = f.sub(x,z,-.010 if z < -120 else 0)
        if dark:
            g.box(0,y-.065,0,w,.422,d,top,'d2d3cc')
            y += .357
        curb(g,0,0,w,d,y-.035,.359,top,'cbccc6',.19)
        # Small curb-mounted outlets occur in paired rows along one seam.
        g.rect(0,0,w-.746,.26,y+.017,ALLOY)
        for k in range(count):
            u = w*(k-(count-1)/2)/(count+.24)
            for s in (-1,1):
                v = s*1.686
                g.box(u,y-.01,v,.633,.256,.674,ALLOY,FLASH)
                g.post(u,v,y+.222,.636,.21,'868886',6,layer='M')
                g.box(u,y+.807,v,.456,.158,.476,'989c9c',FLASH,base=True)
        x1 = (-.286*w if x < -208 else .286*w) if not dark else .074*w
        unit(g,x1,-1.069,y,1.296,1.865,1.057)
        duct(g,[(x1,-1.),(x1,.714),(x1+1.135,1.856),(x1+2.3,1.856)],y+.273)
        g.box(x1+2.13,y,1.838,.643,.858,.798,ALLOY,'86645a')
        # Upper-level returns remain clear of every entry.
        if not (-205<x<-130 and z>-120):
            h = 7.963 if dark else 11.76
            span = w*.769 if dark else w-.6
            front = d*.5+.328
            g.box(0,h-.409,front,span,.649,.516,LIMESTONE,COPING,base=True)
            for j in range(count+1):
                u = span*(j/count-.5)
                g.box(u,3.99,front,.564,h-4.361,.542,LIMESTONE,COPING,base=True)
                if j<count:
                    g.box(u+.275*span/count,4.,front-.018,.852,h-4.384,.406,'bfb7a8')
            if dark:
                g.box(0,11.619,front-.185,w,.811,.437,'64615e','a69f94')
    # The longitudinal roofs abut the central transverse block; keep the
    # glazed neck to each wing legible from the southern waterfront.
    for x,z in ((-249.61,-100.19),(-175.99,-101.51)):
        f.box(x,12.012,z,5.73,.151,14.706,'a1a09a','c1c0b9')


def graduate(f):
    # 09 66.57–69.92 s. Four blue lights across the east end and a
    # narrower west end. Slight colour variation, no imagery or baked sun.
    x,z = -.48,-75.57
    f.box(x,23.196,z,25.56,.237,6.25,'7d8584','647580')
    for j in range(15):
        for k in range(4):
            if k == 0 and j < 4:
                continue
            f.rect(x+(j-7)*1.69,z+(k-1.5)*1.531,1.619,1.46,23.454,
                   ('9eb9c5','a8bfcb','9ab3c1')[(j+k*2)%3])
    curb(f,x,z,25.912,6.486,23.39,.141,ALLOY,COPING,.149)
    unit(f,-9.856,-80.13,20.92,6.653,5.78,2.588)
    for a,b,w,d,h in ((-17.2,-75.87,4.32,5.74,2.81),(16.25,-74.99,4.81,5.57,2.6)):
        unit(f,a,b,20.91,w,d,h)
        curb(f,a,b,w,d,20.98+h,.223,width=.14)
        f.box(a,20.98+h,b,.235,.21,d-.27,FLASH,COPING)
    for x,z,w,d in ((-17.65,-68.674,6.36,2.298),(-6.99,-68.832,3.54,2.119),
                    (6.47,-68.941,4.253,2.19),(3.25,-81.044,4.15,2.24),
                    (12.657,-81.19,3.16,2.036)):
        unit(f,x,z,20.91,w,d,1.32)
        duct(f,[(x-w/2,-.08+z),(x-w/2-1.248,z),(x-w/2-2.27,z+1.043)],21.254)
    for j in range(3):
        duct(f,[(-19.,-67.134-j*.292), (13.9,-67.134-j*.292),
                (13.9,-72.5)],21.058+j*.012,.172,.147)
        duct(f,[(-3.,-83.441+j*.327),(11.55-j*.32,-83.441+j*.327),
                (11.55-j*.32,-79.)],21.091+j*.012,.172,.147)
    for x in (-23.07,21.68):
        unit(f,x,-80.956,20.913,2.639,2.59,1.568)
    f.box(-24.67,20.894,-75.28,.293,.582,19.62,ALLOY,COPING)
    f.box(.111,20.894,-85.066,50.132,.582,.281,ALLOY,COPING)
    f.box(-3.812,20.894,-65.757,41.56,.499,.25,ALLOY,COPING)
    # AB 142.39 s resolves the outer slatted screen in front of the
    # roof units. 09 68.07 s shows the jog around the small west recess.
    # Split at the open return and stop short of the red east lounge.
    for x0,x1,z0,z1,n in ((-23.15,-23.15,-72.61,-66.67,3),
                         (-23.15,-13.78,-66.67,-66.67,4),
                         (-13.78,-13.78,-66.67,-70.15,2),
                         (-13.78,-10.52,-70.15,-70.15,2),
                         (-10.52,-10.52,-70.15,-66.67,2),
                         (-10.52,14.63,-66.67,-66.67,11),
                         (14.63,14.63,-66.67,-72.07,3)):
        g=f.sub((x0+x1)*.5,(z0+z1)*.5,atan2(z1-z0,x1-x0))
        width=hypot(x1-x0,z1-z0)
        for j in range(n):
            g.box(width*(j/n-.5),20.89,0,.111,2.315,.152,'585f5f',ALLOY)
        g.box(0,23.18,0,width+.08,.127,.241,'737a78',ALLOY,base=True)
        for j in range(9):
            g.box(0,21.062+j*.245,0,width,.128,.123,'656963','888d8a',base=True)
    f.box(14.63,20.89,-72.07,.111,2.315,.152,'585f5f',ALLOY)


# Ordered outlines from the sculpted top polygons after the 15A/B/C
# cuts, simplified at the small notches. 578 and 618 already have partial
# coping in banks87. The red study rooms have their own oblique plane.
ROOMS = (
    (22.73, ((217.24,-95.73),(209.35,-92.58),(212.5,-86.26),(220.39,-89.42))),
    (18.83, ((229.34,-122.03),(219.87,-123.61),(216.71,-116.77),(226.18,-113.62))),
    (22.73, ((217.24,-209.87),(209.87,-212.5),(206.72,-204.09),(214.61,-201.46))),
    (18.83, ((72.06,-119.4),(64.17,-116.25),(67.85,-108.36),(75.74,-112.04))),
    (22.73, ((84.16,-203.56),(76.8,-199.35),(80.48,-190.94),(88.37,-194.62))),
    (18.83, ((228.81,-178.31),(221.45,-175.16),(224.08,-168.32),(231.97,-170.95))),
    (22.73, ((77.32,-91.),(74.17,-84.69),(83.11,-79.95),(85.74,-86.79))),
    (18.83, ((77.32,-169.37),(74.17,-162.01),(82.58,-158.85),(85.74,-165.69))),
)
WELLS = (
    # A, B, C and D: retain the equipment in the old trackside pass.
    (24.6, ((162.11,-72.8),(186.77,-72.8),(186.77,-77.21),(187.71,-77.21),(187.71,-85.19),(172.62,-85.19),(172.62,-99.73),(162.11,-99.73))),
    (24.6, ((193.3,-72.8),(207.12,-72.8),(207.12,-74.72),(214.04,-74.72),(214.04,-72.8),(218.44,-72.8),(218.44,-84.14),(206.88,-84.14),(206.88,-87.43),(193.82,-87.43),(193.82,-85.19),(193.3,-85.19))),
    (20.7, ((193.32,-134.97),(170.72,-134.97),(170.72,-118.64),(165.54,-118.64),(165.54,-109.33),(169.66,-109.33),(169.66,-115.9),(171.96,-115.9),(171.96,-110.17),(181.31,-110.17),(181.31,-117.84),(182.55,-117.84),(182.55,-122.39),(193.32,-122.39))),
    (20.7, ((199.38,-122.39),(218.26,-122.39),(219.57,-125.34),(226.64,-125.34),(226.64,-134.97),(199.38,-134.97))),
    (20.7, ((233.21,-122.56),(233.21,-134.97),(247.4,-134.97),(247.4,-121.38),(243.28,-121.38),(243.28,-122.56))),
    (20.7, ((175.24,-154.69),(199.76,-154.69),(199.76,-159.56),(200.7,-159.56),(200.7,-167.85),(185.68,-167.85),(185.68,-182.84),(175.24,-182.84))),
    (20.7, ((206.26,-154.69),(220,-154.69),(220,-157),(226.89,-157),(226.89,-154.69),(231.25,-154.69),(231.25,-166.76),(219.75,-166.76),(219.75,-170.15),(206.77,-170.15),(206.77,-167.85),(206.26,-167.85))),
    (20.7, ((237.27,-153.8),(245.84,-153.8),(245.84,-154.69),(246.11,-154.69),(246.11,-167.98),(240.78,-167.98),(240.78,-166.82),(237.27,-166.82))),
    (24.6, ((162.06,-204.63),(168.84,-204.63),(168.84,-205.25),(171.26,-205.25),(171.26,-210.18),(187.22,-210.18),(187.22,-223.34),(162.06,-223.34))),
    (24.6, ((192.72,-210.18),(207.32,-210.18),(207.32,-213.32),(217.43,-213.32),(217.43,-222.42),(207.32,-222.42),(207.32,-223.34),(192.72,-223.34))),
    # E, F, G, H. At the long ends the return is in a different bay.
    (24.6, ((71.99,-65.96),(71.99,-77.85),(67.07,-77.85),(67.07,-79.01),(56.34,-79.01),(56.34,-87.11),(46.39,-87.07),(46.39,-65.96))),
    (24.6, ((77.58,-65.96),(81.04,-65.96),(81.04,-67.96),(87.96,-67.96),(87.96,-65.96),(102.72,-65.96),(102.72,-78.88),(101.27,-78.88),(101.27,-81.19),(88.21,-81.19),(88.21,-77.78),(77.58,-77.78))),
    (24.6, ((132.98,-93.94),(122.47,-93.94),(122.47,-78.88),(108.77,-78.88),(108.77,-65.96),(132.98,-65.96))),
    (20.7, ((34.26,-97.52),(42.57,-97.52),(42.57,-104.51),(44.37,-104.51),(44.37,-114.4),(50.49,-114.4),(50.49,-115.54),(59.57,-115.54),(59.57,-127.08),(34.26,-127.08))),
    (20.7, ((65.09,-117.97),(65.94,-117.97),(72.52,-120.6),(75.13,-115.38),(89.95,-115.38),(89.95,-127.08),(65.09,-127.08))),
    (20.7, ((95.93,-127.08),(95.93,-115.38),(110.48,-115.38),(110.48,-111.),(111.71,-111.),(111.71,-103.61),(119.86,-103.61),(119.86,-127.08))),
    (20.7, ((72.36,-145.39),(72.36,-155.47),(67.46,-155.47),(67.46,-156.61),(56.79,-156.61),(56.79,-164.56),(46.9,-164.52),(46.9,-145.39))),
    (20.7, ((77.91,-145.39),(81.35,-145.39),(81.35,-145.8),(88.24,-145.8),(88.24,-145.39),(102.91,-145.39),(102.91,-156.48),(101.46,-156.48),(101.46,-158.75),(88.49,-158.75),(88.49,-155.41),(77.91,-155.41))),
    (20.7, ((132.99,-171.27),(122.55,-171.27),(122.55,-156.48),(108.92,-156.48),(108.92,-145.39),(132.99,-145.39))),
    (24.6, ((46.39,-180.1),(55.02,-180.1),(55.02,-187.68),(57.27,-187.68),(57.27,-198.62),(62.33,-198.62),(62.33,-200.18),(71.99,-200.18),(71.99,-212.43),(69.44,-212.43),(69.44,-213.35),(46.39,-213.35))),
    (24.6, ((77.58,-212.43),(77.58,-202.98),(81.83,-203.32),(84.58,-204.89),(86.92,-203.32),(86.92,-200.18),(102.72,-200.18),(102.72,-213.35),(86.91,-213.35),(86.91,-212.43))),
    (24.6, ((108.77,-213.35),(108.77,-200.18),(123.6,-200.18),(123.6,-194.95),(126.05,-194.95),(126.05,-186.96),(132.98,-186.96),(132.98,-213.35))),
)


def colleges(f):
    from mesh83 import face
    # Open centre, continuous pale folding above the louvers.
    for y, poly in WELLS + ROOMS:
        room = y in (18.83,22.73)
        if room:
            # The red welded corners of the original door kit projected
            # above these eight roofs. Lap them below the existing coping,
            # preserving the actual skew at each return.
            p=np.array([f.p(x,y+.113,z) for x,z in poly])
            if np.cross(p[1]-p[0],p[2]-p[0])[1]<0:p=p[::-1]
            # Follow the skew of each roof. Split the membrane at the
            # laps, avoiding a second nearly coplanar decal in aerial LOD.
            def course(a,b,shade):
                face([tuple(p[u]+t*(p[v]-p[u])) for u,v,t in
                      ((0,1,a),(0,1,b),(3,2,b),(3,2,a))],shade,'L',
                     shade=(.91,.91,1.,1.))
            for k in range(6):
                a,b=k/6,(k+1)/6
                if k:course(a-.0014,a+.0014,'696f71')
                course(a+(.0014 if k else 0),b-(.0014 if k<5 else 0),
                       ('929a9e','989fa2','969c9e')[k%3])
        for j, (a,b) in enumerate(poly):
            c,d = poly[j-1]
            g = f.sub((a+c)/2, (b+d)/2, atan2(d-b,c-a))
            g.box(0,y-.07,0,hypot(c-a,d-b)+.128,.314 if room else .241,
                  .533 if room else .401,RED if room else ALLOY,
                  'c83150' if room else COPING)
    # 09 07–12, 19–27, 33, 43, 49–51, 59–64. Separate the boxy
    # housings from the smaller paired banks and their angular trunks.
    # A-D already have large east-end units. Do not make a second set.
    for y, x, z, sign in (
        (23.244,167.7,-79.82,1), (19.344,175.77,-127.66,1),
        (19.344,180.75,-161.63,1), (23.244,169.45,-216.57,1),
        (23.244,53.15,-71.99,1), (23.244,93.68,-73.7,-1),
        (23.244,126.96,-71.97,-1), (19.344,40.5,-121.4,1),
        (19.344,82.38,-121.9,-1), (19.344,113.8,-121.48,-1),
        (19.344,53.91,-151.8,1), (19.344,96.99,-152.3,-1),
        (19.344,127.4,-151.11,-1), (23.244,52.51,-206.4,1),
        (23.244,97.19,-207.38,-1), (23.244,127.69,-206.6,-1),
        (23.244,230.91,-216.2,1)):
        g = f.sub(x,z,0 if sign>0 else pi)
        unit(g,0,0,y,4.17,4.36,1.945,'c3c2bb')
        curb(g,0,0,4.21,4.39,y+1.99,.26,width=.19)
        unit(g,6.93,1.82,y,4.56,2.36,1.36)
        unit(g,10.6,-1.91,y,2.25,2.647,1.061,FLASH)
        duct(g,[(1.,-.927),(3.6,-.927),(5.17,-2.44),(7.39,-2.44),
                (8.81,-1.201),(8.81,1.06)],y+.448,1.083,.862,COPING)
        duct(g,[(2.,1.75),(3.2,1.75),(4.9,1.75)],y+.358,.61,.474)
        g.box(4.075,y+.04,-1.441,.557,.522,.817,'7b6a5d','986c4d')
    for y, x, z, sign in (
        (19.344,38.59,-102.3,-1),(19.344,115.75,-108.01,-1),
        (23.244,50.59,-185.12,-1),(23.244,129.50,-191.51,-1),
        (23.244,127.25,-88.29,1),(19.344,127.27,-165.97,1),
        (23.244,166.66,-94.65,1),(19.344,180.25,-177.42,1)):
        unit(f,x,z,y,4.688,4.1,1.103,'c3c3bd')
        duct(f,[(x,z+sign*1.491),(x,z+sign*4.128),
                (x+.986,z+sign*5.181),(x+.986,z+sign*7.318)],y+.353)
    for y, x, z, length in ((23.05,166,-75,60),(19.15,175,-132,74),
                            (19.15,179,-158,63),(23.05,165,-220,69),
                            (23.05,49,-69,78),(19.15,38,-125,76),
                            (19.15,52,-147.87,77),(23.05,49,-210.92,79)):
        for j in range(3):
            f.box(x+length/2,y+.547,z+j*.293,length,.161,.181,
                  '7d8380',FLASH if j==0 else COPING,base=True)
        for j in range(9):
            f.box(x+length*(j+.5)/9,y,z+.297,.147,.548,1.076,ALLOY,layer='M')


def build():
    from mesh83 import Frame
    f = Frame((0,0), layer='L')
    for make in (faculty, hall, graduate, colleges):
        make(f)
