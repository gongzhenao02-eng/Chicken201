"""Lock the V117 resource set to the original Web archive, independent of Git."""
from pathlib import Path
import hashlib,json,re,sys
root=Path(__file__).resolve().parents[3]
old=json.loads(Path(__file__).with_name('v117-static.json').read_bytes())
new=json.loads((root/'build/native/static.json').read_bytes())['files']
modifiable=set("""
deck travel stride route pond hud90
blocks85 cast climate geometry85 iris landmarks lens116 loop83 main
npc-director/actors npc-director/src/motions npc-director/src/routines npc-director/world-runtime
occlusion86 passage profile94 public-assets region-codec88 regions86 run116
stats85 surface view motion save field111 nets111 playbook111 roof111
ab/appearance annex108 arena111 floor111 hallways107 rooms101 atriums102 tablet/shell tablet/registry tablet/icons hall94 residences101 wayfinding102 ab/guide
""".split())
added={'cadence117.mjs','telemetry117.mjs','spatial117.mjs'}
added.update('''
welcome121.mjs welcome121-art.mjs welcome121-content.mjs welcome121-entry.mjs welcome121-journal.mjs
welcome121-lamps.mjs welcome121-route.mjs welcome121-signal.mjs welcome121-style.mjs welcome121-watch.mjs
boundary120.mjs encounter-room120.mjs encounters120.mjs mystery120.mjs mystery-case120.mjs mystery-art120.mjs
ride120.mjs ride-model120.mjs mobility120.mjs details120.mjs people120.mjs role-items120.mjs
atlas119.mjs footprint119.mjs campus119.mjs community119.mjs gsc119.mjs ib119.mjs interiors119.mjs lib119.mjs map119.mjs
ab/art118.mjs court118.mjs interior-art118.mjs salon118.mjs interior-bays118.mjs walk118.mjs room118.mjs roomLight118.mjs
score118.mjs score118/day.mp3 score118/lake.mp3 score118/laps.mp3
score118/pages.mp3 score118/stars.mp3 tablet/handset118.css
'''.split())
def parts(files):
    return {k for k in files if re.fullmatch(r'part116-[A-Z0-9]{8}\.mjs',k)}
assert len(old)==631
assert len(parts(old))==len(parts(new))
lost=set(old)-set(new)-parts(old)
extra=set(new)-set(old)-parts(new)
assert not lost,sorted(lost)
assert extra==added,sorted(extra^added)
changes={name for name in old.keys()&new.keys() if old[name]!=new[name]}
unexpected=changes-{m+'.mjs' for m in modifiable}
# Leaving a panel must cancel an in-flight AB visit. Verify exactly the two
# new cancellation hooks, retaining V117's digest for the entire remaining OS.
key='tablet/os.mjs'
os_body=(root/'dku-online/native'/key).read_bytes()
assert hashlib.sha256(os_body).hexdigest()==new[key]
hook=b'    world.cancelVisit?.();\n'
assert os_body.count(hook)==2
assert hashlib.sha256(os_body.replace(hook,b'')).hexdigest()==old[key]
unexpected.discard(key)
# The native language gate may mount one optional orientation scene.
# Pin every other byte of the language selector to the V117 snapshot.
key='design/language.js'
body=(root/'dku-online/native'/key).read_bytes()
hook=b"    if(mode==='native'&&/^https?:$/.test(location.protocol)){\n      import(new URL('welcome121-entry.mjs',location.href).href).then(m=>m.mountEntry121(gate,block,edition)).catch(()=>{});\n    }\n"
assert body.count(hook)==1
assert hashlib.sha256(body).hexdigest()==new[key]
assert hashlib.sha256(body.replace(hook,b'')).hexdigest()==old[key]
unexpected.discard(key)
assert not unexpected,sorted(unexpected)
unchanged=sum(new.get(k)==v for k,v in old.items())
result=dict(originalCount=len(old),currentCount=len(new),unchanged=unchanged,
            protectedNonModuleFiles=sum(not k.endswith('.mjs') for k in old),
            changed=sorted(changes),added=sorted(new.keys()-old.keys()),removed=sorted(old.keys()-new.keys()))
if len(sys.argv)>1:
    Path(sys.argv[1]).write_text(json.dumps(dict(result,old=old,new=new),indent=1)+'\n')
print('PASS V117 resources',json.dumps(result,separators=(',',':')))
