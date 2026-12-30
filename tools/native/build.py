"""Assemble isolated native roots. This builder never opens a user profile."""
import sys
import csv, hashlib, json, math, os, shutil, struct, subprocess
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[2])
root = Path('build/native')
web = Path('dku-online/native')
# Keep the existing baseline replay independent of the streaming client.
release87 = any('--v'+str(v) in sys.argv for v in (87,88,89,90,91,92,93,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118))
if release87:
    from services92 import catalog
    catalog()
app = root / 'app'
geo = Path('server/src/main/resources/geometry')
pack = root / 'public'
for path in (root, web, app, pack):
    path.mkdir(exist_ok=True, parents=True)

def read(p):
    return json.loads(Path(p).read_text())

def write(p, obj):
    p.write_text(json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(',', ':'))+'\n')

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def rows(p):
    with open(p) as f:
        return list(csv.DictReader(f, delimiter='\t'))

def require(test, why):
    if not test:
        raise ValueError(why)

rules = read('shared/campus/rules.json')
props = dict(l.split('=',1) for l in Path('data/campus-model/library-paving.properties').read_text().splitlines() if '=' in l)
rules['library']['factor'] = float(props['library.scale'])
write(root/'lib.json', rules['library'])
model = Path('dku-online/assets/dku-campus.glb')
source_model_hash = sha(model)
rules['modelHash'] = source_model_hash
with open(root/'model.json','w') as report:
    subprocess.run(['node','tools/native/convert.mjs',str(app/'campus.bin'),str(root/'lib.json')],stdout=report,check=True)
from fronts51 import realign
realign(app/'campus.bin',flight=release87)
from facades46 import register
rules['facades46']=register(app/'campus.bin',root/'facades46.csv',pack/'panes46.bin')
data=read(geo/'index.json')
rules.update({k:data[k] for k in ('scenes','spawn','doors','gates')})
rules['geometryRevision']=data['sourceCommit']
require(data['modelHash']==source_model_hash,'wrong campus model')
for sc,info in rules['scenes'].items():
    path=geo/(sc+'.stand')
    require(sha(path)==info['sha256'] and path.stat().st_size==(info['w']*info['h']+7)//8,sc)
    shutil.copy(path,pack)
    info['floor']=0 if sc=='campus' else 1
    info['doors']=[]
    if sc!='campus':
        # Compact rows into runs for the indoor floor. This is a walking surface,
        # independent of decorative walls, furniture and building footprints.
        bits=path.read_bytes()
        runs=[]
        for y in range(info['h']):
            start=None
            for x in range(info['w']+1):
                i=y*info['w']+x
                if x<info['w'] and bits[i>>3] & (1<<(i&7)):
                    if start is None: start=x
                elif start is not None:
                    runs.append([(start+x-1)/2,y,x-start])
                    start=None
        info['runs']=runs
doors={}
for door in rules['doors']:
    key=door['id']
    require(key not in doors and abs(door['dx'])+abs(door['dy'])==1,key)
    doors[key]=door
    for sc in ('campus',door['scene']):
        rules['scenes'][sc]['doors'].append(key)
require(all(s['doors'] for s in rules['scenes'].values()),'orphan scene')
targets=read(geo.parent/'landmarks.json')
alias={k:v['aliasFor'] for k,v in targets.items() if 'aliasFor' in v}
for old,new in alias.items():
    del targets[old]
    require(new in targets,new)
for key,v in data['defaults'].items():
    k=alias.get(key,key)
    if k in targets and targets[k]['kind'] in ('NPC','CLUB'):
        targets[k]['text']=v['text']
for r in rows('migration/catalog.tsv'):
    k=r['id']
    if k.startswith('facility:'):
        targets[k]=dict(id=k,scene=r['scene'],kind='FACILITY',title=r['title'])
    if k.startswith(('cat-','seat:')):
        targets[k]=dict(id=k,scene=r['scene'],kind='CAT' if k.startswith('cat-') else 'SEAT',title=r['title'])
    if k in targets and r['x'] and targets[k]['kind'] in ('NPC','CLUB','CAT','POINT','SEAT','FACILITY'):
        targets[k].update(x=float(r['x']),y=float(r['y']))
for key,t in targets.items():
    require(t['id']==key and all(d in doors for d in t.get('doors',[])),key)
    if 'x' in t:
        require(t['scene'] in rules['scenes'] and math.isfinite(t['x']+t['y']),key)
require(all(k in targets for k in doors),'door target')
rules.update(targets=targets,aliases=alias,actions=read('design/actions.json'))
rules['missing']=[k for k,p in read('migration/missing.json') if not Path(p).is_file()]
rules['cameras']={}
for t in rows('migration/parity.tsv'):
    if t['stableId'].startswith('camera:'):
        rules['cameras'][t['stableId']]=list(map(float,t['触发条件'].split(','))) if ',' in t['触发条件'] else next(d['inside'] for d in doors.values() if d['scene']=='library' and d['dy']==1)
rules['plans']=[]
for l in Path('data/campus-model/plans.tsv').read_text().splitlines():
    if l.startswith('B\t'):
        _,group,name,height,outline=l.split('\t')[:5]
        rings=[[[float(v) for v in pt.split(',')] for pt in ring.split()] for ring in outline.split('|')]
        require(all(len(r)>=3 for r in rings),group)
        rules['plans'].append(dict(group=group,name=name,height=float(height),rings=rings,fill='evenodd'))
rules['furniture']=[]
for l in Path('data/campus-model/furniture.tsv').read_text().splitlines():
    kind,points=l.split('\t')
    pairs=[list(map(float,p.split(','))) for p in points.split()]
    rules['furniture'].append([kind,pairs])
import sys
sys.path.insert(0,str(Path('tools/doors').resolve()))
from registry import patch
patch(rules,targets)
from hall69 import align as align_hall
align_hall(rules,targets)
from journey import apply as apply_journey
apply_journey(rules)
from scenery import make
make(rules)
rules['copy']=read('shared/campus/copy.json')
# Distances measured from the nearest edge of each authored detail's
# enclosing sphere. Never range-cull walls, roof shells, doors or glazing.
rules['detailBands']=[
    [56,['compact book stacks','reading tables','oak benches','lit office hints','utility fixtures','door frame and pulls','connection plates']],
    [78,['folded rooftop laps','flashing cover joints','panel joints','mortar joints','service louver fins','soffit planks','continuous floor drip trim','profiled sills','louver blades','panel seams']],
    [112,['mullion','metal window frames','extruded frames','transoms','stone corner returns','roof detail','coping joints']]
]
from moments import compile_moments
compile_moments(rules)
from promenade import compile_walks, compile_lanes
compile_walks(rules)
shore = read('shared/campus/shore.json')
layer = Path('shared/campus/shore.bin')
require(sha(layer)==shore['sha256'] and layer.stat().st_size<8*1024**2,'shore payload')
require(sum(shore['batches'].values())==shore['triangles']<350000,'shore geometry')
shutil.copy(layer,pack)
rules['shore']={k:shore[k] for k in ('replace','raw','triangles')}
rules['lookouts']=read('shared/campus/lookouts.json')
angles44=read('shared/campus/angles44.json')
require(set(angles44)=={q['to'] for q in rules['lookouts']},'paired lookout targets')
require(len(set(v['to'] for v in rules['lookouts']))==len(rules['lookouts'])==16,'atlas targets')
for shot in rules['lookouts']:
    other=angles44[shot['to']]
    require(20<other['fov']<65 and 1<math.dist(other['eye'],other['at'])<225 and len(other['note'])==2,'second angle')
    shot['pair']=other
    require(shot.get('bed') in ('water','grass','path','sports'),'soundscape')
    require(shot['to'] in rules['moments'] or shot['to'] in rules['targets'],shot['to'])
    require(20<shot['fov']<65 and 1<math.dist(shot['eye'],shot['at'])<225,'framing')
for q,(id,reward,steps) in zip(rules['tasks'],read('shared/campus/steps.json'),strict=True):
    q.update(id=id,reward=reward,steps=steps)
rules['services']={'notices':'/campus/notices','events':'/campus/events','ask':'/campus/go/point:south-gate-space'}
from locale_catalog import compile_catalog
compile_catalog(rules)
from paths import compile_routes
compile_routes(rules)
from life import compile_life
compile_life(rules)
shutil.copy('dku-online/design/letters.png',pack)
shutil.copy('dku-online/design/watercourt.png',pack)
from pond import soundbank
# Remove identical accessor payloads but preserve the names, joints, UVs
# and motion clips of both the Godot and Three.js source libraries.
def share_views(path):
    import json,struct
    raw=path.read_bytes()
    size=struct.unpack_from('<I',raw,12)[0]
    glb=json.loads(raw[20:20+size])
    source=memoryview(raw)[28+size:]
    unique={}
    packed=bytearray()
    for v in glb['bufferViews']:
        start=v.get('byteOffset',0)
        body=bytes(source[start:start+v['byteLength']])
        if body not in unique:
            unique[body]=len(packed)
            packed.extend(body)
            packed.extend(bytes(-len(packed)%4))
        v['byteOffset']=unique[body]
    glb['buffers'][0]['byteLength']=len(packed)
    encoded=json.dumps(glb,separators=(',',':')).encode()
    encoded+=b' '*(-len(encoded)%4)
    path.write_bytes(struct.pack('<4s4I',b'glTF',2,28+len(encoded)+len(packed),len(encoded),0x4e4f534a)+encoded+
                     struct.pack('<2I',len(packed),0x004e4942)+packed)
    print('GLB shared bytes',path.name,len(raw)-path.stat().st_size)

soundbank(pack)
rules['pond']=read('shared/pond/landscape.json')
rules['audio']=[]
for p in sorted(Path('music').glob('*.wav')):
    shutil.copy(p,pack)
    rules['audio'].append(p.name)
import sys
sys.path.insert(0,str(Path('tools/cast').resolve()))
from export05 import compile_cast
rules['avatars']['legacy']='初代访客'
rules['cast']=compile_cast(rules,pack)
from bloom import make
from detail67 import record_paving
rules['paving67']=[]
with record_paving(rules['paving67']):
    rules['iris']=make(pack/'iris.bin',app/'campus.bin',rules)
for payload in ['people05.bin','atelier29.bin','iris.bin']:share_views(pack/payload)
# Resolve exterior footprints before shadows, paths and the light atlas.
from clearance67 import clear
from ground41 import surfaces41
with (app/'campus.bin').open('rb') as campus:
    buf67=campus.read()
n67=struct.unpack_from('<I',buf67,12)[0]
_,roads67=surfaces41(json.loads(buf67[20:20+n67]),memoryview(buf67)[28+n67:],rules)
from PIL import ImageFilter
removed67=clear(rules,roads67.filter(ImageFilter.GaussianBlur(.65)))
(root/'clearances67.json').write_text(json.dumps(removed67))
del buf67,roads67
from ground import runs
rules['cast']['ground']=runs(app/'campus.bin',rules,layer)
import survey37
survey37.adjust_shore(pack,rules,flight=release87)
rules["cast"]["ground"]=survey37.heights(rules["cast"]["ground"])
import finish
finish.build(app,pack,rules)
from atmosphere import bake
bake(pack,rules)
from waterside import garden
garden(pack,rules)
import waterfront45
waterfront45.aquatic(rules["iris"]["campus"])
# The final exclusion of rushes in the navigation channel also changes
# the number of bank clumps. Report the placed, visible groups.
flora=rules['iris']['campus']
rules['vegetation38']['finishPass']={
    'azaleaBorders':len(flora['v40Azalea']),
    'wetlandClumps':len(flora['v40Wetland']),
    'speciesGroundCues':len(flora['ginkgo'])+len(flora['petals']),
}
from landscape57 import compile_site
compile_site(pack,rules,flight=release87)
from waterside import destinations
destinations(pack,rules)
from fieldwork import destinations as field_destinations
field_destinations(rules)
for shot in read('shared/campus/river45.json'):
    target=shot['to']
    require(target in rules['targets'] and all(v['to']!=target for v in rules['lookouts']),target)
    require(shot['bed']=='water' and len(shot['title'])==2,'river stop')
    for camera in (shot,shot['pair']):
        require(20<camera['fov']<65 and 1<math.dist(camera['eye'],camera['at'])<225 and len(camera['note'])==2,'river angle')
    shot['place']=target
    rules['lookouts'].append(shot)
from atlas import plate
plate(pack,rules)
from travel import compile_travel
compile_travel(rules)
compile_lanes(rules)
shutil.copy('shared/cast/magnolia.png',pack)
for p in Path('shared/cast/portraits').glob('*.png'):
    shutil.copy(p,pack)
# Remove image chunks only after all survey compilers have read the authored
# source. The resulting GLB is shared byte-for-byte by Web and Godot.
stripped=root/'campus-geometry.glb'
subprocess.run([sys.executable,'tools/native/strip_glb.py',str(app/'campus.bin'),str(stripped),
                *(['--flight'] if release87 else [])],check=True)
shutil.copyfile(stripped,app/'campus.bin')
geometry_model=Path('dku-online/assets/dku-campus-geometry.glb')
shutil.copyfile(stripped,geometry_model)
rules['modelHash'] = sha(geometry_model)
# Only classification, height and light data reach the landscape shaders.
# No original surface imagery, cutout atlas or painted colour map is shipped.
material_maps=['weave.png','sunprint.png','estuary.png','vapour.png','substrate41.png','branches.png','reflect46.png']
for name in material_maps:
    (pack/name).unlink(missing_ok=True)
rules['textureless56']={'worldBitmaps':['site57.png','relief57.png'], 'colourMaps':[], 'procedural':'shared/campus/procedural56.glsl',
                        'strippedModelImages':True, 'realtimeBuffers':['mirror47']}
rules['assets']={p.name:{'sha256':sha(p),'bytes':p.stat().st_size} for p in sorted(pack.iterdir()) if p.suffix in ('.stand','.wav','.png','.bin')}
for name,a in rules['assets'].items():
    if name.endswith('.png'):
        a['pixels']=struct.unpack('>II',(pack/name).read_bytes()[16:24])
# Inclusive V74 grid rectangles, measured from the exact old/new mask XOR.
# Keep these historical coordinates stable when editing current geometry.
# A journal within a former gap moves only as far as the adjoining lawn.
rules['adminRecovery75']=[[1355,739,1356,775],[1355,798,1356,831],[1354,832,1356,858]]
rules['siteRecovery77']=read('tools/native/changes77.json')['closed']
from parking80 import closed
rules['parkingRecovery80']=list(closed(rules))
rules['sourceHash']=hashlib.sha256(json.dumps(rules,sort_keys=True).encode()).hexdigest()
rules['contentRevision']='campus-26-'+rules['sourceHash'][:16]
from pond import publish
publish(rules)
write(pack/'campus.json',rules)
subprocess.run(['node','tools/native/npc-defaults.mjs',str(pack),str(pack/'npc-defaults.json')],check=True)
for out in (app,web):
    shutil.copytree(pack,out/'pack',dirs_exist_ok=True)
from npc_pack import stage as stage_npc_pack
npc_assets = web/'npc-director/assets'
stage_npc_pack(npc_assets)
decoded_npcs, baked_npcs = root/'npc-decoded', root/'npc-models'
npc_source_hash = hashlib.sha256(''.join(sha(p) for p in sorted(npc_assets.rglob('*')) if p.is_file()).encode()+Path('tools/native/npc-assets/bake.mjs').read_bytes()+Path('tools/native/npc-assets/decode.mjs').read_bytes()+Path('dku-online/src/native/npc-director/src/motions.mjs').read_bytes()).hexdigest()
stamp = baked_npcs/'source.sha256'
if not stamp.is_file() or stamp.read_text()!=npc_source_hash:
    subprocess.run(['node','tools/native/npc-assets/decode.mjs',str(npc_assets),str(decoded_npcs)],check=True)
    subprocess.run(['node','tools/native/npc-assets/bake.mjs',str(decoded_npcs),str(baked_npcs),str(npc_assets)],check=True)
    stamp.write_text(npc_source_hash)
for item in read(npc_assets/'cast.json'):
    f = 'npc-'+item['id']+'.bytes'
    shutil.copyfile(baked_npcs/f,app/'pack'/f)
for name in ('cast','gestures'):
    shutil.copyfile(npc_assets/(name+'.json'),app/'pack'/('npc-'+name+'.json'))
for file in ('fieldbook.gd','journal_data.gd','journal.tres'):
    shutil.copy(Path('godot')/file,app)
shutil.copytree('godot/native',app,dirs_exist_ok=True)
if not release87:
    # Both desktop targets use the shared campus controller and its timing ring.
    shutil.copyfile('godot/native87/diagnostics94.gd',app/'diagnostics94.gd')
def ignore_sources(folder,names):
    exclude=shutil.ignore_patterns('*.ts')(folder,names)
    if Path(folder).name=='npc-director':
        exclude.add('assets')
    return exclude
shutil.copytree('dku-online/src/native',web,dirs_exist_ok=True,ignore=ignore_sources)
if release87:
    shutil.copytree('godot/native87',app,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__'))
    shutil.copytree('dku-online/src/native87',web,dirs_exist_ok=True,ignore=shutil.ignore_patterns('*.ts','west108'))
    # The AB sources are part of the meeting revision. Index just the staged
    # Web copy, and build guide motion data from the actual shipped rigs.
    if '--v118' in sys.argv:
        subprocess.run(['node','tools/native/floor-index105.mjs',str(web/'ab'/'paths.mjs')],check=True)
        subprocess.run(['node','tools/native/npc-assets/guide-motion105.mjs',str(npc_assets),str(web),str(root/'guide-motion105.json')],check=True)
        from crowd122 import bake as bake_crowd
        bake_crowd(decoded_npcs,npc_assets)
    with (web/'style.css').open('a',encoding='utf-8') as styles:
        for sheet in ['hud90.css','resource-hub91.css','relay105.css']:
            styles.write('\n'+Path('dku-online/src/native87',sheet).read_text(encoding='utf-8'))
            (web/sheet).unlink(missing_ok=True)
with (web/'style.css').open('a',encoding='utf-8') as styles:
    styles.write('\n'+(web/'npc-director/dialogue.css').read_text(encoding='utf-8'))
shutil.copytree('dku-online/design',web/'design',dirs_exist_ok=True,ignore=shutil.ignore_patterns('watercourt.png','letters.png'))
# Keep UI resources separate from the multiplayer simulation revision.
fonts=Path('shared/typography')
for name in ['CampusUI.otf','OFL.txt']:
    shutil.copyfile(fonts/name,web/'design'/name)
    shutil.copyfile(fonts/name,app/'pack'/(name+'.bytes' if name.endswith('otf') else name))
css=web/'design/language.css'
css.write_text(css.read_text().replace('url(watercourt.png)','url(../pack/watercourt.png)'))
css=web/'design/letters.css'
css.write_text(css.read_text().replace('url(letters.png)','url(../pack/letters.png)'))
scripts = {p.name:p for p in Path('dku-online/src/native').glob('*.ts')}
if release87:
    scripts.update({p.name:p for p in Path('dku-online/src/native87').glob('*.ts')})
for path in scripts.values():
    subprocess.run(['node','--disable-warning=ExperimentalWarning','--input-type=module','-e',
        'import {stripTypeScriptTypes as strip} from "node:module";import fs from "node:fs";fs.writeFileSync(process.argv[2],strip(fs.readFileSync(process.argv[1],"utf8")));',
        path,web/(path.stem+'.mjs')],check=True)
finish.shaders(app,web,release87)
# The additional web geometry must not change the shared world revision.
subprocess.run([sys.executable,'tools/native/landmarks/build.py',
                *(['--relief',str(stripped)] if release87 else [])],check=True)
landmarks=web/'landmarks.mjs'
source=landmarks.read_text()
require(source.count('__LANDMARKS_SHA256__')==1,'landmark digest')
landmarks.write_text(source.replace('__LANDMARKS_SHA256__',sha(web/'pack/landmarks.bin')))
if release87:
    # Use the original shoreline coordinates for both ground cuts and banks.
    # The two ponds meet beneath the pavilion crossing. The cut continues
    # under its structural deck and the north causeway, unlike the walk mask.
    from creek45 import SECTIONS, ORIGIN, PATHS, path as creek_path
    shapes={}
    for line in Path('data/campus-model/plans.tsv').read_text().splitlines():
        if line.startswith('G\tWater | '):
            _,name,kind,ring=line.split('\t')
            if kind=='water':
                shapes[name]=[[float(x),-float(z)] for x,z in (v.split(',') for v in ring.split())]
    north=shapes['Water | north reflecting pond']
    south=shapes['Water | south planted pond']
    require(north[4]==[-238.274,-24.202] and north[-1]==[-169.378,-25.254], 'changed pavilion joins')
    lake=north[4:]+[[-169.378,-21.614],[-158.856,-21.614]]+south
    # Use the packed instance rotation. The compiler rounds it to 3 decimals.
    anchor=rules['iris']['campus']['fw45Brook'][0]
    require(tuple(anchor[::2][:2])==ORIGIN,'creek moved')
    c,s=math.cos(anchor[4]),math.sin(anchor[4])
    creek=[[round(ORIGIN[0]+u*c+v*s,5),round(ORIGIN[1]-u*s+v*c,5)]
           for side in (1,2) for row in (SECTIONS if side==1 else reversed(SECTIONS))
           for v,u in [(row[0],row[side])]]
    # Match the posts along both curved timber walks and the east jetty.
    stakes=[]
    for side,begin,end in PATHS:
        runs=[(begin,-1.081)]+([(1.081,5.12),(9.02,end)] if side>0 else [(1.081,end)])
        for a,b in runs:
            n=round((b-a)/1.876)
            for i in range(n+1):
                v=a+(b-a)*i/n
                stakes.append((float(creek_path(v,side))-side*.993,v))
    stakes.extend((2.48,v) for v in (5.12,7.07,9.02))
    posts=[[round(ORIGIN[0]+u*c+v*s,5),round(ORIGIN[1]-u*s+v*c,5)] for u,v in stakes]
    (web/'water-lines.mjs').write_text('export const [lake,creek,posts]='+json.dumps([lake,creek,posts])+';\n')
    from upgrade87 import upgrade
    upgrade(compress='--raw-regions' not in sys.argv)
    # The outdoor pass changes collision cells. Rebuild only the local route
    # graph against the final mask before baking the Web and Godot overlays.
    from paths import compile_navigation
    local_pack=web/'pack'
    local_rules=read(local_pack/'campus.json')
    from landscape57 import bank_surface
    bank_surface(local_pack,local_rules)
    from exterior87.daylight import bake as bake_light, FILE as light_file
    bake_light(local_pack,geometry_model,local_rules,root/'iris84.bin')
    from exterior87.surround import bake as bake_surround, FILE as surround_file
    bake_surround(local_pack,geometry_model,local_rules,root/'iris84.bin')
    from exterior87.camera122 import bake as bake_camera, FILE as camera_file
    bake_camera(local_pack,geometry_model,local_rules,root/'iris84.bin')
    from foley122 import bake as bake_foley
    foley_files = bake_foley(local_pack,local_rules)
    compile_navigation(local_rules,local_pack)
    write(local_pack/'campus.json',local_rules)
    # The CC and visitor guides must follow the new forecourts. AB uses
    # its unchanged west entrance. Preserve all other dialogue and patrols.
    import tempfile
    with tempfile.TemporaryDirectory(dir=root) as tmp:
        proposed=Path(tmp)/'guides.json'
        subprocess.run(['node','tools/native/npc-defaults.mjs',str(local_pack),str(proposed)],check=True)
        npc_path=local_pack/'npc-defaults.json'
        guides=read(npc_path)
        proposed_by_id={g['id']:g for g in read(proposed)['npcs']}
        for guide in guides['npcs']:
            key=guide['id']
            if key in {'guide-community-center-e','guide-visitor-center'}:
                guide['movement']=proposed_by_id[key]['movement']
        write(npc_path,guides)
subprocess.run(['node','tools/native/landmarks/register.cjs'],check=True)
print(rules['contentRevision'],len(doors),'doors',len(targets),'targets',len(rules['scenes']),'scenes')
# Only declared public inputs are part of the installation. Offline never
# intercepts authentication, API responses, profile or community requests.
inputs=[web/n for n in ['index.html','start114.js','style.css','public-assets.mjs','distance36.mjs','main.mjs','orbit.mjs','travel.mjs','deck.mjs','view.mjs','shore.mjs','lookouts.mjs','cast.mjs','doors.mjs','identity.mjs','route.mjs','passage.mjs','prints.mjs','stride.mjs','motion.mjs','lap.mjs','save.mjs','tasks.mjs','pond.mjs','climate.mjs','elements.mjs','atelier.mjs','iris.mjs','visibility82.mjs','surface.mjs']]
# Tower Fold has one editable source and a separate, local-only data store.
# Ship it under the native worker scope so offline map links stay in-app.
template=Path('frontend-preview/index.html').read_text(encoding='utf-8').replace('../dku-online/design/','./design/')
script=Path('frontend-preview/community-app112.js').read_text(encoding='utf-8')
template=template.replace('<script src="./community-app112.js"></script>', '<script>'+script+'</script>')
marker='const originalPages=null;'
require(template.count(marker)==1,'Missing community link placeholder')
for route in rules['links'].values():
    page=route.split('?',1)[0]
    require(Path(page).name==page and page.endswith('.html') and (web.parent/page).is_file(),route)
routes=json.dumps(rules['links'],ensure_ascii=True).replace('<',r'\u003c')
from community import build_community
inputs.extend(build_community(web,template.replace(marker,'const originalPages='+routes+';')))
inputs.extend([web/'community/boot.js',web/'community/schedule.js'])
inputs += [web/name for name in ('site.mjs','outdoor107.mjs','courts122.mjs','landmarks.mjs','pack/landmarks.bin')]
# Keep the optional character rigs, gestures and editor in the Web release.
# They are not part of the server movement revision or the Godot pack.
inputs += [web/name for name in (
    'student.mjs','student-profile.mjs','student-motion.mjs','student-ik.mjs',
    'student-material.mjs','student-contact.mjs','student-seat.mjs','student-treads.mjs',
    'student-peers.mjs','student-presence.mjs','pack/student.bin','pack/student-motion.json',
    'pack/student-wardrobe.bin','pack/student-license.txt',
    'lab/index.html','lab/style.css','lab/stage.mjs','lab/workbench.mjs')]
inputs += [Path('dku-online/vendor/OrbitControls.js')]
# The AB tour belongs to the local Web client. Keep it outside the shared
# simulation revision, but hash the complete room into the offline install.
inputs += [web/'ab'/name for name in (
    'academic.glb','grounds.jpg','welcome.jpg','guide.css','LICENSE-flag-icons.txt',
    'appearance.mjs','building.mjs','floor.mjs','guide.mjs','paths.mjs','places.mjs','plan.mjs')]
inputs += sorted((web/'gallery').glob('*.webp'))
inputs += sorted(p for p in (web/'npc-director').rglob('*') if p.is_file() and p.suffix in ('.html','.css','.mjs','.glb','.json','.webp'))
inputs += [web/'pack'/'npc-defaults.json']
inputs += [web/'pack'/n for n in [*rules['assets'],'campus.json']]
inputs += [web/'design'/p.name for p in Path('dku-online/design').iterdir() if p.suffix in ('.css','.svg','.js')]
inputs += [web/'design'/name for name in ('CampusUI.otf','OFL.txt')]
inputs += [geometry_model]+[Path('dku-online/vendor')/n for n in ['three.module.js','three.core.min.js','GLTFLoader.js','BufferGeometryUtils.js','meshopt_decoder.module.js']]
if release87:
    shutil.copyfile('images/water-pavilion.png',web/'tablet/water-pavilion.png')
    inputs.extend(sorted(p for p in (web/'tablet').iterdir() if p.suffix in ('.mjs','.css','.png')))
    subprocess.run(['node','tools/native/leaf117.cjs',str(web/'pack/leaf-mask117.bin')],check=True)
    inputs.extend(web/'score118'/(key+'.mp3') for key in ('day','pages','lake','laps','stars'))
    inputs.extend([web/'ab'/'art118.mjs',web/'score118.mjs',web/'interior-art118.mjs',web/'room118.mjs',web/'court118.mjs',web/'roomLight118.mjs',web/'salon118.mjs',web/'interior-bays118.mjs',web/'walk118.mjs'])
    inputs.extend(web/name for name in ('atlas119.mjs','gsc119.mjs','campus119.mjs','community119.mjs','footprint119.mjs',
                                        'ib119.mjs','lib119.mjs','map119.mjs','interiors119.mjs','stairs122.mjs','windows122.mjs'))
    inputs.extend(sorted(web.glob('*120.mjs')))
    inputs.extend(sorted(web.glob('welcome121*.mjs')))
    inputs.extend([web/'leaf117.mjs',web/'pack/leaf-mask117.bin'])
    inputs.extend([web/'foley122.mjs',web/'foley-data122.mjs'])
    inputs.extend(web/'pack'/name for name in foley_files)
    inputs.remove(web/'pack/iris.bin')
    inputs.extend([web/'starry93.mjs',web/'starry93.webp',web/'meet100.mjs',web/'gallery94.mjs',web/'hall94.mjs',web/'profile94.mjs',web/'platform94.mjs',web/'residences101.mjs',web/'plans102.mjs',web/'atriums102.mjs',web/'wings102.mjs',web/'wayfinding102.mjs',web/'rooms101.mjs',web/'story101.mjs'])
    if '--v118' in sys.argv:
        inputs.extend(web/'pack'/name for name in read(root/'guide-motion105.json'))
    inputs.extend(web/name for name in ('warm105.mjs','guideMotion105.mjs','stream105.mjs','palette105.mjs','depth105.mjs','pacing113.mjs','ninth113.mjs','finder113.html','finder113.js','finder113.css'))
    # Ship the same casebook in the file bundle and the native export.
    # Plain JS also works on browsers without JSON module support.
    relay = read(Path('shared/gallery94/relay105.json'))
    if ''.join(c['letter'] for c in relay['chapters']) != 'ABCDEFGH':
        raise ValueError('Invalid residence relay')
    (web/'relay-data105.mjs').write_text('export default '+json.dumps(relay, ensure_ascii=False, separators=(',',':'))+';\n', encoding='utf-8')
    inputs.extend([web/'relay105.mjs',web/'relay-data105.mjs'])
    shutil.copytree('shared/gallery94',web/'gallery94',dirs_exist_ok=True,ignore=shutil.ignore_patterns('relay105.json'))
    from gallery108 import extend_gallery
    extend_gallery(web/'gallery94')
    inputs.extend(sorted((web/'gallery94').glob('*')))
    from native87 import night_field
    # Pennant has three lamp heads already fused into its shore geometry.
    lamps=local_rules['iris']['campus']
    extra=[[-49.94,-.25,z,1,0] for z in (-1.45,30.6,64.65)]
    (web/'pack/night94.bin').write_bytes(night_field(dict(lamps,fwWhiteLamp=lamps.get('fwWhiteLamp',[])+extra)))
    inputs.append(web/'pack/night94.bin')
    regions=read(web/'pack/iris86.json')
    inputs.extend(web/'pack'/entry['file'] for entry in regions['chunks'])
    inputs.extend([web/'pack/iris86.json', web/'pack/loop83.bin',web/'pack'/light_file,web/'pack'/surround_file,web/'pack'/camera_file,web/'camera122.mjs',web/'daylight.mjs'])
    inputs.extend(web/(name+'.mjs') for name in (
        'water-lines','waterways','ib-pools','approaches','blocks85','circuit83','hud90','resource-hub91','compile86','geometry85','loop83','occlusion86',
        'spatial117','cadence117','telemetry117','regions86','region-codec88','resolution','stats85','trim85','walkmask106','hallways107','stella108','annex108',
        'objects109','journal109','secrets109','twentyfour109','arcade109','letters109','echoes109','prints109','tokens109','names110',
        'arena111','field111','playbook111','floor111','roof111','atrium111','spiral122','players111','gym111','nets111','natatorium111','rally111','drills111'))
    if any(flag in sys.argv for flag in ('--v116','--v117','--v118')):
        from fast116 import optimized
        inputs.extend(web/name for name in optimized(web))
    if len(set(inputs)) != len(inputs):
        raise ValueError('Duplicate public resource')
files={Path(os.path.relpath(p,web)).as_posix():sha(p) for p in sorted(inputs)}
if release87:
    files=dict(sorted(files.items()))
worker=Path('tools/native/worker87.js' if release87 else 'tools/native/worker.js').read_text()
revision=hashlib.sha256((json.dumps(files)+('' if release87 else worker)).encode()).hexdigest()
(web/'sw.js').write_text(f'const revision="{revision}", files={json.dumps(files)};\n'+worker)
write(root/'static.json',dict(files=files,bytes=sum(p.stat().st_size for p in inputs),revision=revision))
for t in rules['tasks']:
    require(all(i in targets for i in t['ids']),t)
