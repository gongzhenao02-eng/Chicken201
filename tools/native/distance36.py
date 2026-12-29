"""Compile far architecture from the production GLB. No physics, names or door
transforms are rewritten. A district switches as a unit, never a single facade."""
import json, gzip, struct, re
from collections import defaultdict
from io import BytesIO
import numpy as np
from PIL import Image

def rotation(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
        [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
        [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])

def compile_far(g,body,path,rules):
    regions=defaultdict(list)
    for i in g['scenes'][0]['nodes']:
        n=g['nodes'][i]
        key=n.get('extras',{}).get('Campus group','')
        if not re.match(r'^[0-9]{2}',key) or 'mesh' not in n:continue
        if any(rules['finishes'][p['material']][1]<0 for p in g['meshes'][n['mesh']]['primitives']):continue
        if n.get('name') in rules.get('court47',{}).get('retire',[]):continue
        regions[key].append(i)
    doc=dict(asset={'version':'2.0'},scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],accessors=[],bufferViews=[])
    buf=bytearray()
    def read(a):
        item=g['accessors'][a]
        v=g['bufferViews'][item['bufferView']]
        start=v.get('byteOffset',0)+item.get('byteOffset',0)
        n=3 if item['type']=='VEC3' else 1
        assert 'byteStride' not in v
        return np.frombuffer(body,('<f4' if n==3 else '<u2'),count=n*item['count'],offset=start).reshape(-1,3)
    def add(arr,kind,dtype):
        data=np.ascontiguousarray(arr,dtype=dtype)
        start=len(buf)
        buf.extend(data.tobytes())
        doc['bufferViews'].append(dict(buffer=0,byteOffset=start,byteLength=data.nbytes))
        buf.extend(bytes(-len(buf)%4))
        info=dict(bufferView=len(doc['bufferViews'])-1,componentType={'<f4':5126,'<u4':5125,'u1':5121}[dtype],
                  count=len(arr),type=kind)
        if kind=='VEC3':info.update(min=data.min(0).tolist(),max=data.max(0).tolist())
        if dtype=='u1':info['normalized']=True
        doc['accessors'].append(info)
        return len(doc['accessors'])-1
    light={}
    def swatch(m):
        if m in light:return light[m]
        row=rules['finishes'][m]
        c=np.array(row[5:8],dtype=float)
        tex=g['materials'][m]['pbrMetallicRoughness'].get('baseColorTexture')
        if tex:
            bitmap=g['images'][g['textures'][tex['index']]['source']]
            v=g['bufferViews'][bitmap['bufferView']]
            j=v.get('byteOffset',0)
            img=Image.open(BytesIO(body[j:j+v['byteLength']])).convert('RGB')
            c*=np.asarray(img.resize((1,1),Image.Resampling.BOX))[0,0]/255.
        light[m]=np.uint8(np.clip(np.rint(np.r_[c,1.]*255),0,255))
        return light[m]
    campus=[]
    for name,ids in regions.items():
        points,normals,colors,uv,indices=[],[],[],[],[]
        vcount=0
        for i in ids:
            n=g['nodes'][i]
            assert 'matrix' not in n
            if any(phrase in n['name'].lower() for _,terms in rules['detailBands'] for phrase in terms):continue
            scale=np.array(n.get('scale',[1,1,1]))
            r=rotation(n.get('rotation',[0,0,0,1]))
            for p in g['meshes'][n['mesh']]['primitives']:
                a=p['attributes']
                xyz=(read(a['POSITION'])*scale)@r.T+n.get('translation',[0,0,0])
                faces=read(p['indices'])
                tri=xyz[faces]
                cross=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0])
                # Subpixel trim and tiny interior details disappear only at range.
                f=faces[(cross*cross).sum(1)>.0256]
                if not f.size:continue
                ix,order=np.unique(f.ravel(),return_inverse=True)
                norm=(read(a['NORMAL'])[ix]/scale)@r.T
                norm/=np.maximum(1e-6,np.linalg.norm(norm,axis=1,keepdims=True))
                indices.append(order.ravel()+vcount)
                vcount+=len(ix)
                points.append(xyz[ix])
                normals.append(norm)
                colors.append(np.tile(swatch(p['material']),(len(ix),1)))
                uv.append(np.tile([rules['finishes'][p['material']][1],0.],(len(ix),1)))
        if not points:continue
        xyz=np.round(np.concatenate(points),3)
        anchor=(xyz.min(0)+xyz.max(0))/2
        extent=np.linalg.norm(xyz-anchor,axis=1).max()
        # Render as one draw, with the original finish class in UV.x.
        attrs={'POSITION':add(xyz,'VEC3','<f4'),'NORMAL':add(np.round(np.concatenate(normals),4),'VEC3','<f4'),
               'COLOR_0':add(np.concatenate(colors),'VEC4','u1'),'TEXCOORD_0':add(np.concatenate(uv),'VEC2','<f4')}
        index=add(np.concatenate(indices),'SCALAR','<u4')
        number=len(doc['nodes'])
        label='Block%02d'%number
        doc['meshes'].append(dict(name=label,primitives=[dict(attributes=attrs,indices=index)]))
        doc['nodes'].append(dict(name=label,mesh=number))
        doc['scenes'][0]['nodes'].append(number)
        campus.append([label,name,ids,*np.round(anchor,3).tolist(),round(float(extent),3)])
    doc['buffers']=[dict(byteLength=len(buf))]
    header=json.dumps(doc,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    raw=struct.pack('<4s4I',b'glTF',2,28+len(header)+len(buf),len(header),0x4e4f534a)+header+struct.pack('<2I',len(buf),0x004e4942)+buf
    path.write_bytes(gzip.compress(raw,compresslevel=4,mtime=0))
    rules['lod36']=dict(raw=len(raw),groups=campus,count=len(g['scenes'][0]['nodes']))
    print('V36 distant models',len(campus),'groups',sum(len(row[2]) for row in campus),'nodes',path.stat().st_size,'bytes')
