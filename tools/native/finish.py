"""Compile the campus finish data and a deterministic, tileable packed detail map."""
from pathlib import Path
import json,struct,re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

def classify(m):
    name=m['name'].lower()
    finish=m.get('extras',{}).get('DKU facade finish')
    if name.startswith('canopy') or name.endswith(('water','pool surface')):return -1
    if name=='aerial' or name.startswith(('dku ground | campus streets','dku ground | south gate drive')):return 1
    if 'soft meadow' in name:return 2
    if finish=='thermal-granite' or 'flamed granite' in name:return 3
    if finish in ('bedded-limestone','honed-limestone') or 'ashlar' in name or 'limestone' in name:return 4
    if finish in ('brushed-metal','powder-coat') or 'stainless' in name or 'satin' in name:return 5
    if 'timber' in name or 'oak veneer' in name:return 6
    if 'roof' in name:return 7
    if 'emissiveFactor' in m:return 8
    if name.endswith('bay panel seam'):return 5
    if name in ('oc | curtain amber','oc | curtain white'):return 0
    if re.search(r'glass|glazing|glazed|curtain|sky pane|bay pane\b|\bpane [0-9]|clear doors|vestibule clear|spandrel|housing_room',name) and not re.search('behind|frame|through',name):return 9
    if 'boxwood' in name:return 10
    if 'concrete' in name or 'facade panels' in name:return 11
    # Previously unclassified trims and interior materials in the survey GLB.
    if re.search(r'louver|standing lap|flash|metal|polish|brass|framing|thermal-break|signage|ribbon|subframe|graphite coping|blade',name):return 5
    if re.search(r'limestone|stone|courtyard cream',name):return 4
    if re.search(r'edge|slab|nosing|court depth|fascia|soffit|curb|atrium liner|back wall',name):return 11
    if re.search(r'bench seat|seat ochre|deck joint',name):return 6
    return 0

def recipe(m):
    p=m['pbrMetallicRoughness']
    tex=p.get('baseColorTexture')
    col=[round(v**(1/2.2),5) for v in p.get('baseColorFactor',[1,1,1])[:3]]
    if 'emissiveFactor' in m:col=m['emissiveFactor']
    if m['name']=='Ib Limestone Slots':
        # The earlier 14 m tile painted four windows on every wall, including
        # the end returns. IBTrim already has all 73 exterior-file openings.
        tex=None
        col=[.823,.805,.748]
    return [m['name'],classify(m),int(tex is not None),int((tex or {}).get('texCoord',0)),int('normalTexture' in m),*col]

def detail(path):
    # The channels encode mineral aggregate, woven grain and turf. They are
    # scalar fields, sampled in world metres independently of the ortho atlas.
    side=2048
    rng=np.random.default_rng(2603)
    def noise(w,h=None):
        h=h or w
        source=rng.standard_normal(size=(h,w),dtype=np.float32)
        def roll(field,n,axis):
            t=np.arange(side,dtype=np.float32)*(n/side)
            idx=t.astype(np.int32)
            t-=idx
            u=t*t*(3-2*t)
            if axis==0:u=u[:,None]
            return field.take(idx,axis)*(1-u)+field.take((idx+1)%n,axis)*u
        return roll(roll(source,w,1),h,0)
    rock=0.20*noise(11)+.23*noise(39)+.22*noise(128)+.47*noise(497)+.37*noise(997)
    rock+=.31*noise(2048)
    # Quartz inclusions and pits, with a fine lit lip.
    grain=noise(692)
    pits=grain>1.21
    rock-=.88*pits
    rock+=.29*np.roll(pits,(1,-1),axis=(0,1))+.68*(grain<-1.51)
    fines=noise(73,17)*.35+noise(14,93)*.33+noise(18,312)*.51+noise(88,1353)*.32
    turf=noise(18)*.36+noise(85)*.26+noise(436,256)*.31+noise(1008,560)*.52
    # Overlapping blade tips, gently inclined towards the prevailing wind.
    bins=rng.random((side,side),dtype=np.float32)
    for i in range(10):
        tip=np.roll(bins,(i,-int(i*.55)),axis=(0,1))
        turf+=(tip>.968)*(.18+i*.108)-(tip<.024)*(.79-i*.074)
    fields=np.stack([rock,fines,turf],axis=2)
    # Sixteen levels per channel keep storage low. Hardware interpolation
    # and trilinear mip sampling provide intermediate values.
    levels=np.clip(np.rint(7.5+fields*3.6),0,15).astype('uint8')
    Image.fromarray(levels*17).save(path,compress_level=6)

def penumbra(path,g,buf,layout):
    # Fixed orthographic sunlight projection, baked only onto the ground.
    # Use roof triangles instead of rectangular building envelopes so courts
    # and recesses remain bright. No extra shadow-map pass during gameplay.
    w,h=3072,2048
    def array(i):
        a=g['accessors'][i]
        v=g['bufferViews'][a['bufferView']]
        n=3 if a['type']=='VEC3' else 1
        tp=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']])
        return np.ndarray((a['count'],n),tp,buf,v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',tp.itemsize*n),tp.itemsize))
    canvas=Image.new('L',(w,h))
    draw=ImageDraw.Draw(canvas)
    for i in g['scenes'][0]['nodes']:
        node=g['nodes'][i]
        if node.get('extras',{}).get('Campus group')=='Athletics grandstand':continue
        if 'mesh' not in node or 'rotation' in node or 'matrix' in node:continue
        for prim in g['meshes'][node['mesh']]['primitives']:
            pos=array(prim['attributes']['POSITION'])*node.get('scale',[1,1,1])+node.get('translation',[0,0,0])
            # convert.mjs has already applied the library pivot and scale.
            if np.max(pos[:,1])<2.4:continue
            ids=array(prim['indices']).reshape(-1,3) if 'indices' in prim else np.arange(len(pos)).reshape(-1,3)
            projected=(pos[:,[0,2]]-pos[:,1:2]*[.48,.325])*3.5+[w*.5,h*.5]
            tri=projected[ids]
            a=tri[:,1]-tri[:,0]
            b=tri[:,2]-tri[:,0]
            keep=(np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0])>1.45)&(np.max(pos[ids,1],axis=1)>2.)
            for t in tri[keep]:draw.polygon(t.ravel().tolist(),fill=235)
    # Survey objects replace the former sealed press-box shadow.
    for left,right,a,b in [(365.,378.,-196.,-145.),(365.,378.,-135.,-84.),(365.4,377.8,-145.,-135.)]:
        draw.rectangle(((left-1.9)*3.5+w*.5,(a-1.3)*3.5+h*.5,right*3.5+w*.5,b*3.5+h*.5),fill=221)
    for x,_,z,_,_ in layout['fwTerrace']:
        u,v=x*3.5+w*.5,z*3.5+h*.5
        draw.ellipse((u-3.1,v-4.9,u+2.,v+4.4),fill=203)
        draw.line((u,v,u-5.25,v-3.75),fill=190,width=2)
    from survey37 import shade37
    shade37(draw,layout,w,h)
    foliage=Image.new('L',(w,h))
    brush=ImageDraw.Draw(foliage)
    for kind,trees in layout.items():
        if kind in ('lantern','pennant') or kind.startswith('bed'):
            for x,y,z,size,heading in trees:
                u=x*3.5+w*.5
                v=z*3.5+h*.5
                if kind.startswith('bed'):
                    dx,dz=3.29*size*np.cos(heading),-3.29*size*np.sin(heading)
                    brush.line((u-dx,v-dz,u+dx,v+dz),fill=159,width=5)
                else:
                    brush.line((u,v,u-5.73*size,v-3.86*size),fill=198,width=2)
            continue
        if not kind.startswith('canopy'):continue
        spread=(1.03,1.08,.97,.77,1.12,.72,.66)[int(kind[-1])]
        for x,y,z,size,heading in trees:
            for a in range(11):
                angle=heading+a*2.399
                u=(x+size*(spread*1.48*np.cos(angle)-1.79))*3.5+w*.5
                v=(z+size*(spread*1.31*np.sin(angle)-1.32))*3.5+h*.5
                r=size*spread*(2.86+.66*(a%4))
                brush.ellipse((u-r,v-r*.85,u+r,v+r*.85),fill=154+23*(a%5))
    low=canvas.filter(ImageFilter.GaussianBlur(5.8))
    edge=canvas.filter(ImageFilter.GaussianBlur(1.18))
    leaves=foliage.filter(ImageFilter.GaussianBlur(.84))
    # A fourth channel encodes the union of fixed pools of lantern light.
    # No moving light sources, runtime loop over lamps or extra texture reads.
    pools=np.zeros((h,w),dtype=np.uint8)
    for x,y,z,size,heading in layout['lantern']:
        u=x*3.5+w*.5
        v=z*3.5+h*.5
        r=max(2.0,12.35*size)
        a,b=max(0,int(u-r)),min(w,int(u+r+1))
        c,d=max(0,int(v-r)),min(h,int(v+r+1))
        if b<=a or d<=c:continue
        yy,xx=np.ogrid[c:d,a:b]
        glow=np.maximum(0,1-((yy-v)**2+(xx-u)**2)/r**2)**2
        pools[c:d,a:b]=np.maximum(pools[c:d,a:b],np.rint(255*glow).astype('uint8'))
    Image.merge('RGBA',(edge,low,leaves,Image.fromarray(128+pools//2))).save(path,compress_level=5)

def landings(rules):
    # A thin recessed joint beneath each actual deck replaces the repeated
    # square mosaic that spilled onto grass, stairs and the pond.
    stones=[]
    for door in rules['doors']:
        if not door['active']:continue
        x,_,z=door['localAnchor']
        nx,nz=door['normal']
        w=door['width']/rules['meterScale']
        stones.append([round(x+.52*nx,5),.021,round(z+.52*nz,5),
                       w if nz else .088,.012,w if nx else .088])
    rules['scenes']['campus']['boxes']['638c89']=stones

def build(app,pack,rules,flight=False):
    raw=(app/'campus.bin').read_bytes()
    n=struct.unpack_from('<I',raw,12)[0]
    gltf=json.loads(raw[20:20+n])
    recipes=[recipe(m) for m in gltf['materials']]
    rules['finishes']=recipes
    body=memoryview(raw)[28+n:]
    if flight:
        # The far proxy and the caster atlas are baked before strip_glb.
        # Use the same court-facing sheets and root IDs in both passes.
        from exterior87.residence_court import reshape,place_tree
        place_tree(rules['iris']['campus'])
        body=bytearray(body)
        reshape(gltf,body)
    from distance36 import compile_far
    compile_far(gltf,body,pack/'horizon36.bin',rules)
    penumbra(pack/'sunprint.png',gltf,body,rules['iris']['campus'])
    from ground41 import substrate
    substrate(pack/'substrate41.png',gltf,body,rules)
    landings(rules)
    print('Surface profiles',len(recipes),'materials, projected geometry and procedural grain')

def shaders(app,web,release87=False):
    # Preserve the original shader bytes across platforms and multiple includes.
    # Our release checks compare shared GLSL directly in both archives.
    def insert(target,tag,source):
        template=target.read_bytes()
        token=tag.encode('ascii')
        assert template.count(token)==1, (target,tag)
        target.write_bytes(template.replace(token,source))

    def shader(name):
        return Path('shared/campus',name+'.glsl').read_bytes()

    procedural=shader('procedural56')+b'\n'
    if release87:
        for key,name in [('grove','lacquer'),('rain','rain')]:
            insert(app/(name+'.gdshader'),'// DKU_SHARED_'+key.upper(),procedural+shader('grove87' if key=='grove' else key))
        # The Web vertex programs do not use the procedural texture helpers.
        # The grove also reads per-species uniforms and handles two-sided leaf cards.
        insert(web/'iris.mjs','// DKU_SHARED_GROVE',shader('grove-web86'))
        insert(web/'iris.mjs','// DKU_SHARED_RAIN',shader('rain'))
        for target in (app/'atrium78.gdshader',web/'iris.mjs'):
            insert(target,'// DKU_SHARED_ATRIUM',shader('atrium78'))
        # Only hash56 and noise56 are used by the leaf fragment shader.
        noise, _ = procedural.split(b'float fbm56(',1)
        insert(web/'iris.mjs','// DKU_SHARED_PROCEDURAL',noise+shader('botany57'))
    else:
        for key,name in [('grove','lacquer'),('rain','rain')]:
            for target in (app/(name+'.gdshader'),web/'iris.mjs'):
                insert(target,'// DKU_SHARED_'+key.upper(),procedural+shader(key))
        for target in (app/'atrium78.gdshader',web/'iris.mjs'):
            insert(target,'// DKU_SHARED_ATRIUM',shader('atrium78'))
        insert(web/'iris.mjs','// DKU_SHARED_PROCEDURAL',procedural+shader('botany57'))
    insert(app/'lacquer.gdshader','// DKU_SHARED_BOTANY',shader('botany57'))
    for key in ('glass','jet','eave'):
        for target in (app/(key+'.gdshader'),web/'shore.mjs'):
            insert(target,'// DKU_SHARED_'+key.upper(),shader(key))
    for target in (app/'court47.gdshader',web/'view.mjs'):
        insert(target,'// DKU_SHARED_COURT',shader('court47'))
    for target in (app/'horizon.gdshader',web/'view.mjs'):
        insert(target,'// DKU_SHARED_HORIZON',procedural+shader('horizon'))
    common=procedural+b'\n'.join(shader(name) for name in ('elements','finish36','surface87' if release87 else 'surface'))
    if release87:
        from exterior87.flight import CC_X
        common=common.replace(b'179.28',f'{CC_X:.2f}'.encode('ascii'))
    assert common.count(b'// End of weather and stride helpers')==1
    landmark=shader('landmarks58')
    insert(web/'landmarks.mjs','// DKU_SHARED_LANDMARKS',landmark)
    weather=common.split(b'// End of weather and stride helpers')[0]
    insert(app/'landmarks58.gdshader','// DKU_SHARED_LANDMARKS',weather+landmark)
    for target in (app/'surface.gdshader',web/'surface.mjs'):
        body=common
        if release87 and target.suffix=='.mjs':
            # Keep the same smoothstep interpolant and metre-space octave
            # transforms, but sample a shared 256 KiB lattice. Inlining four
            # hashes per octave per finish stalls some D3D11 drivers on entry.
            i=body.index(b'float noise56(')
            j=body.index(b'float fbm56(',i)
            body=body[:i]+b'''uniform sampler2D field92;
float noise56(vec2 p){
    vec2 f=fract(p);
    return textureLod(field92,(floor(p)+f*f*(3.-2.*f)+.5)/512.,0.).r;
}
'''+body[j:]
            start=body.index(b'// DKU_SURROUND_BEGIN')
            end=body.index(b'// DKU_SURROUND_END',start)
            body=body[:start]+shader('surround-web92')+b'\n'+body[end:]
            # The Web close-up uses the scalar noise path for masonry speckles.
            body=body.replace(b'proceduralTexture56(coord.yx*.422).r',b'fbm56(coord.yx*.422)')
        insert(target,'// DKU_SHARED_SURFACE',body)

if __name__=='__main__':
    path=Path('build/native')
    d=json.loads((path/'public/campus.json').read_text())
    target=Path('build/clear26/design')
    target.mkdir(parents=True,exist_ok=True)
    build(path/'app',target,d)
    (target/'finishes.json').write_text(json.dumps(d['finishes']))
