"""Remove image references and their bytes from a decoded GLB."""
from pathlib import Path
import json,struct,sys

source,target=map(Path,sys.argv[1:3])
raw=source.read_bytes()
assert raw[:4]==b'glTF' and struct.unpack_from('<I',raw,4)[0]==2
json_size=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+json_size])
binary_start=20+json_size
binary_size=struct.unpack_from('<I',raw,binary_start)[0]
binary=raw[binary_start+8:binary_start+8+binary_size]

if '--flight' in sys.argv:
    from exterior87.envelope import register
    binary=register(doc,binary)

removed=len(doc.get('images',[]))
for material in doc['materials']:
    pbr=material.get('pbrMetallicRoughness',{})
    pbr.pop('baseColorTexture',None);pbr.pop('metallicRoughnessTexture',None)
    for key in ('normalTexture','occlusionTexture','emissiveTexture'):
        material.pop(key,None)
doc.pop('images',None);doc.pop('textures',None);doc.pop('samplers',None)

used=set()
def collect(value):
    if isinstance(value,dict):
        for key,item in value.items():
            if key=='bufferView':used.add(item)
            else:collect(item)
    elif isinstance(value,list):
        for item in value:collect(item)
collect({k:v for k,v in doc.items() if k!='bufferViews'})
old=doc['bufferViews'];order=sorted(used);remap={value:i for i,value in enumerate(order)}
chunks=[];offset=0;views=[]
for index in order:
    view=dict(old[index]);start=view.get('byteOffset',0);size=view['byteLength']
    body=binary[start:start+size];assert len(body)==size
    view['byteOffset']=offset;views.append(view);chunks.extend((body,b'\0'*(-size%4)))
    offset+=(size+3)&~3
def rewrite(value):
    if isinstance(value,dict):
        for key,item in value.items():
            if key=='bufferView':value[key]=remap[item]
            else:rewrite(item)
    elif isinstance(value,list):
        for item in value:rewrite(item)
rewrite(doc);doc['bufferViews']=views;doc['buffers']=[{'byteLength':offset}]
encoded=json.dumps(doc,separators=(',',':')).encode();encoded+=b' '*(-len(encoded)%4)
blob=b''.join(chunks)
target.write_bytes(struct.pack('<4sII',b'glTF',2,28+len(encoded)+len(blob))+
    struct.pack('<I4s',len(encoded),b'JSON')+encoded+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print('Stripped',removed,'images and',len(old)-len(views),'image-only views;',len(raw)-target.stat().st_size,'bytes')
