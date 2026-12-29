"""Check the road surface, verge planting and both runtime representations."""
import json
import struct
import sys
from pathlib import Path
from zipfile import ZipFile
from PIL import Image

directory = Path(__file__).resolve().parents[2] / 'build/native'
out = directory / 'public'
data = json.loads((out / 'campus.json').read_bytes())
layout = data['iris']['campus']
survey = data['precincts43']
details = {k: len(rows) for k, rows in layout.items() if k.startswith('fw43')}
assert details == survey['components'] and len(details) == 10
# Return to the observatory in 5129–35. The old cast root rings
# have been replaced by two planted rows without concrete collars.
assert {k for k,v in details.items() if not v}=={'fw43Root2'}
assert survey['relocatedNorthTrees']==0
row={(round(x,2),z) for x,_,z,*_ in layout['fw50Wash']}
assert {(round(-237.+q*3.17,2),111.+6*j) for q in (-1,1) for j in range(8)}<=row
assert survey['clearedNorthTrees']==39
# No planting or washed stems should be relocated onto invented verges.
# Includes the two seats formerly across the residence entrances.
assert details['fw43SeatPlinth']==5
assert details=={'fw43SeatPlinth':5,'fw43Edge':9,'fw43Root0':139,'fw43Root1':76,
                 'fw43Down':17,'fw43Root3':85,'fw43Grille':2,'fw43Root2':0,
                 'fw43Slot':136,'fw43Coping':40},details
# Keep the planted strip north of the gallery, with no ground cover on the
# water court or its dry paths. Four clumps moved out, three fit the strip.
assert not any(-330.1<x<-298.33 and -82.88<z<-61.92 for x,_,z,*_ in layout['fw43Root3'])
assert sum(-331<x<-292 and -85.8<z<-82.88 for x,_,z,*_ in layout['fw43Root3'])==6
assert not any(220<x<380 and -10<z<23 for x,_,z,*_ in layout['fw43SeatPlinth'])
assert not any(228<x<361 and abs(z-3.125)<.01 for x,_,z,*_ in layout['fw43Slot'])
assert data['ring49']['lamps']==data['ring49']['relocated']==0
assert 'fw64Corner' in layout
for name in ('fw42Planter','fw42Green','fw43Root3'):
    assert not any(abs(x+224.28)<1.65 and 51.62<z<54.05 for x,_,z,*_ in layout[name]),name
trees = {(x,z) for i in range(7) for x,_,z,*_ in layout['canopy'+str(i)]}
assert not any(31.8 < x < 276.1 and -237.5 < z < -229.17 for x,z in trees)
assert all((x,z) in trees for x,_,z,*_ in layout['fw43Grille'])
assert min(y for _,y,*_ in layout['fw43Down']) > 4.4
with Image.open(out/'site57.png') as im:
    def mask(x,z):
        return im.getpixel((round(1024+2.5*x), round(768+2.5*z)))
    for x in (45,75,148,168,230,260):
        for z in (-235.,-233.1,-231.):
            grass, road, *_ = mask(x,z)
            assert road > 230 and grass < 20, (x,z,grass,road)
    assert mask(-234,128)[0] > 220
with (out/'iris.bin').open('rb') as f:
    header = f.read(20)
    index = json.loads(f.read(struct.unpack_from('<I',header,12)[0]))
counts = {m['name']: index['accessors'][m['primitives'][0]['indices']]['count']
          for m in index['meshes']}
for key in details:
    assert data['relief36'][key] == data['relief36']['far'+key]
    assert 0 < counts['far'+key] <= counts[key], key
if '--local' not in sys.argv:
    with ZipFile(directory/'release/DKU-Web-26.zip') as web, ZipFile(directory/'release/DKU-Godot-26-project.zip') as game:
        for source in (game.read('surface.gdshader'), web.read('native/surface.mjs')):
            assert b'precinct43' in source and b'recessed43' in source
        for source in (game.read('visibility82.gd'), web.read('native/visibility82.mjs')):
            assert b'fw43' in source
        assert b'V43' in web.read('Start-DKU.txt')
print('PASS V43 north road, 39 retired verge trees, 10 detail pairs,', sum(details.values()), 'placements')
