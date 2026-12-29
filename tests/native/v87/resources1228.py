"""Pin Web118, the independent 797a2e7 model build and the new Web bakes.

Run from a complete development build. The historical resources117.py and
v117-static.json remain usable on their original archive. No Git history,
network, writable source or user profile is needed here.
"""
import argparse
import base64
import gzip
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
import zlib


HERE = Path(__file__).resolve().parent
MODEL = '../assets/dku-campus-geometry.glb'
PART = re.compile(r'part116-[A-Z0-9]{8}\.mjs')
EXTRA = {n + '.mjs' for n in ('depth105', 'guideMotion105', 'palette105', 'stream105', 'warm105')}
# These modules are generated from reviewed TS + shared shaders, or copied
# from the checkout. They are checked against source, not exempted by name.
TYPES = 'atelier cast climate daylight iris landmarks main motion orbit pond public-assets route save shore surface view visibility82'.split()
COPIED = """
ab/appearance ab/guide arena111 blocks85 compile86 footprint119 geometry85 hall94 interiors119
loop83 map119 npc-director/actors pacing113 plans102 rally111 region-codec88 regions86
residences101 resource-hub91 ride120 role-items120 rooms101 student tablet/os tablet/shell
trim85 waterways wayfinding102
""".split()


def require(ok, detail):
    if not ok:
        raise ValueError(detail)


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def file_hash(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def canonical(value):
    return digest(json.dumps(value, sort_keys=True, separators=(',', ':')).encode())


def read(path):
    return json.loads(path.read_bytes())


def reference(root, stage):
    old = read(root/'tests/native/v87/v117-static.json')
    proof = read(HERE/'resources1228.json')
    require(len(old) == 631 and canonical(old) ==
            '658129a16d89570f581a6278c1fe91c94a1a2eb9f73d0dde900ac9cb1b0bb280', 'V117 archive drift')
    require(canonical(proof) == '70a6c87cd70662b85ec74db72526119b6d15ae08dd6dc18214e30f6ffebcff03',
            'Review fixture changes separately from candidate builds')
    # Recover the clean 9fc732d --v118 release, with esbuild-generated names.
    stock = {**old, **proof['baseDelta']}
    # Reused chunks that are byte-identical to V117 have no delta.
    # A publishes six parts. Three were renamed in the Windows release.
    for k in ('part116-GP26URZ5.mjs', 'part116-PULLLFLK.mjs', 'part116-QBOV4SOK.mjs'):
        del stock[k]
    require(len(stock) == 680 and canonical(stock) ==
            '349aafc5e063d5f612d8bec99629ff3169154e950184b7edf792e60d581d789b', 'Web118 stock revision')
    require(len([k for k in stock if k.startswith('welcome121')]) == 10, 'Orientation module count')
    updated = proof['modelDelta'] if stage != 'A' else {}
    require(updated.keys() <= stock.keys(), 'A model update must not remove archive resources')
    expected = {**stock, **updated}
    lock = proof['A' if stage == 'A' else 'B']
    if stage in ('courts', 'unified'):
        # The original A–D model remains independently reproducible. Pin
        # only reviewed differences for the combined residence/lawn pass.
        survey = read(HERE/'courts118.json')
        require(canonical(survey) == 'e5a5c682d44222bfbdf64f76061211078b58f122573167e79cce33e5e54d2906',
                'Review the combined survey reference before changing it')
        delta = survey.pop('delta')
        decoded = survey.pop('decoded')
        require(delta.keys() <= expected.keys() and decoded.keys() <= lock['decoded'].keys(),
                'Unexpected resource set in survey reference')
        expected.update(delta)
        lock = {**lock, **survey, 'decoded': {**lock['decoded'], **decoded}}
    if stage == 'unified':
        # Web118 tablet f226454 over the verified courts/lawn world. Keep
        # previous stages reproducible and do not bless a generated manifest.
        tablet = read(HERE/'tablet118.json')
        require(canonical(tablet) == '23ef69e348efe3869c6af382c183f694962b0025e607dfeeaa8636e56b265473',
                'Review the tablet reference before changing it')
        require(tablet.keys() <= expected.keys(), 'Unexpected tablet resource')
        expected.update(tablet)
        lock = {**lock, 'tablet': tablet}
    return old, stock, expected, lock


def verify_install(root, web, manifest, expected):
    files = manifest['files']
    require(list(files) == sorted(files), 'Unordered manifest')
    revision = digest(json.dumps(dict(sorted(files.items()))).encode())
    require(revision == manifest['revision'], 'Offline revision drift')
    header, worker = (web/'sw.js').read_text(encoding='utf-8').split('\n', 1)
    require(header == f'const revision="{revision}", files={json.dumps(dict(sorted(files.items())))};',
            'Worker does not install this exact manifest')
    require(worker == (root/'tools/native/worker87.js').read_text(encoding='utf-8')
            and digest(worker.encode()) == '3d532bceeab1d292bd0363fb00e05a29d9d6460e9568bd6e0ece728df7f7f128',
            'Unreviewed Service Worker body')
    total = 0
    for name, checksum in files.items():
        require(name in expected or PART.fullmatch(name) or
                re.fullmatch(r'pack/guides105/[a-f0-9]{24}\.bin', name), 'Unexpected file ' + name)
        path = web/name
        require(path.resolve().is_relative_to(web.parent.resolve()), 'Resource outside Web root')
        require(file_hash(path) == checksum, 'Damaged offline file ' + name)
        total += path.stat().st_size
    require(total == manifest['bytes'], 'Total installed bytes')


def verify_story(web, files, old, optimized, tablet):
    if tablet:
        for name, checksum in tablet.items():
            require(digest((web/name).read_bytes().replace(b'\r\n', b'\n')) == checksum,
                    'Unexpected tablet change ' + name)
    key = 'design/language.js'
    body = (web/key).read_bytes().replace(b'\r\n', b'\n')
    hook = (b"    if(mode==='native'&&/^https?:$/.test(location.protocol)){\n"
            b"      import(new URL('welcome121-entry.mjs',location.href).href)"
            b".then(m=>m.mountEntry121(gate,block,edition)).catch(()=>{});\n    }\n")
    require(body.count(hook) == 1, 'Missing Orientation language entry')
    if tablet:
        require(b"const appLink=mode==='native'&&entryParams.has('app');" in body and
                b'const gate112=!appLink&&' in body, 'Tablet deep-link gate changed')
    else:
        require(digest(body.replace(hook, b'')) == old[key], 'Language gate changed')
    key = 'tablet/os.mjs'
    body = (web/key).read_bytes().replace(b'\r\n', b'\n')
    hook = b'    world.cancelVisit?.();\n'
    require(body.count(hook) == 2, 'Keep both pending AB visit cancellation hooks')
    if tablet:
        require(digest(body) == tablet[key], 'Unexpected tablet OS change')
    elif optimized:
        require(digest(body) == '529be0eaa1948f61cc75691450c4c542beadfa2e934b9b32c10e72a1bc0bb944',
                'Unexpected changes beyond the reviewed 53b451c tablet OS')
    else:
        require(digest(body.replace(hook, b'')) == old[key], 'Unexpected OS change')
    js = (web/'main.mjs').read_text(encoding='utf-8')
    for token in ("'./welcome121.mjs'", "e.code==='KeyL'", 'welcome.frame(', 'welcome.projector.draw(',
                  "get('story')==='welcome'", 'welcome.dispose()', 'welcome.render()'):
        require(token in js, 'Missing Orientation hook ' + token)
    if optimized:
        require('pose.reset()' in js and not re.search(r'\bfrom(?:Scene|X|Y)\b', js),
                'Stale pre-interpolation movement state in main.mjs')
    require('welcome121' in (web/'tablet/registry.mjs').read_text(encoding='utf-8'), 'Orientation tablet entry')
    require('pack/iris.bin' not in files and 'pack/loop83.bin' in files, 'Streaming pack')


def verify_world(root, web, files, lock):
    build = root/'build/native'
    pack = web/'pack'
    data = read(pack/'campus.json')
    shared = read(build/'public/campus.json')
    pond = read(root/'server/src/main/resources/geometry/pond.json')
    world = shared.pop('contentRevision')
    source = shared.pop('sourceHash')
    # waterside.py stores signed *integer* row keys before build.py hashes
    # sorted rules. JSON turns those into strings; recover the numeric order.
    shared['banks'] = {int(k): row for k,row in shared['banks'].items()}
    require(source == digest(json.dumps(shared, sort_keys=True).encode()) and
            world == 'campus-26-' + source[:16], 'Canonical shared world revision')
    require(data.pop('sourceHash') == source and data.pop('contentRevision') == world, 'Web and shared revision')
    require(data.pop('modelHash') == shared['modelHash'] == files[MODEL] ==
            file_hash(build/'app/campus.bin'), 'Web/standalone GLB drift')
    # pond.py publishes the shared world before the 14 Web-only additions.
    expected = {k: shared[k] for k in ('motion', 'bounds', 'spawn', 'meterScale', 'travel')}
    expected['contentRevision'] = world
    expected['gaits'] = {k: v * shared['meterScale'] for k, v in shared['cast']['gaits'].items()}
    expected['targets'] = {k: True for k, v in shared['targets'].items() if v['kind'] in ('PLACE','POINT','DOOR')}
    expected['scenes'] = {k: {n: v[n] for n in ('w','h','doors')} for k, v in shared['scenes'].items()}
    keys = ('id','dx','dy','width','trigger','inside','outside','scene')
    expected['doors'] = [{k: d[k] for k in keys} for d in shared['doors'] if d['active']]
    require(pond == expected, 'Server projection differs from the shared world')
    count = lock.get('sharedTargets', 461)
    require(len(data['scenes']) == 25 and len(data['doors']) == 72 and len(data['targets']) == count + 14
            and len(shared['targets']) == count and len(pond['doors']) == 66, 'Scene and portal counts')
    if 'sharedTargets' in lock:
        key = 'point:media-arts-cage'
        require(key in pond['targets'] and shared['targets'][key] == data['targets'][key]
                and data['targets'][key]['kind'] == 'POINT', '15B stop differs from the shared world')
    require(len(read(pack/'npc-defaults.json')['npcs']) == 26, 'Missing NPCs')
    masks = []
    for name, scene in data['scenes'].items():
        path = name + '.stand'
        require(scene['sha256'] == files['pack/'+path], 'Wrong mask ' + name)
        flags = (pack/path).read_bytes()
        require(len(flags) == (scene['w']*scene['h']+7)//8, 'Truncated mask ' + name)
        masks.append(flags)
    require((pack/'arrival116.bin').read_bytes() == b''.join(masks), 'Startup mask order')
    tree = read(pack/'iris86.json')
    pages = set()
    for page in tree['chunks']:
        name = page['file']
        require(re.fullmatch(r'iris86-\d\d\.gz\.bin', name) and page['encoding']=='gzip', name)
        require(page.pop('wireBytes') == (pack/name).stat().st_size, 'Region length ' + name)
        pages.add('pack/'+name)
    require(len(pages) == 39 and pages == {k for k in files if k.startswith('pack/iris86-')},
            'Unreferenced or missing region')
    require(canonical(tree) == lock['tree'], 'Region payload digests, bounds or index changed')
    for name, info in data['assets'].items():
        stamp, size = info.pop('sha256'), info.pop('bytes')
        if name == 'iris.bin':
            require((stamp, size) == (tree['sha256'], tree['length']), 'Full iris revision')
        else:
            require(files['pack/'+name] == stamp and (pack/name).stat().st_size == size, name)
    for name in ('sunField', 'surround'):
        info = data['flightSurvey'][name]
        require(info.pop('sha256') == files['pack/'+info['file']] and
                info.pop('bytes') == (pack/info['file']).stat().st_size, name)
    require(canonical(data) == lock['scene'], 'Campus data changed beyond platform packaging')
    return world, tree['chunks']

def verify_guides(root, web, files):
    source = (root/'dku-online/src/native87/guideMotion105.mjs').read_bytes()
    loader = (web/'guideMotion105.mjs').read_bytes()
    raw = loader.split(b'const files=', 1)[1].split(b';', 1)[0]
    motions = json.loads(raw)
    require(source.replace(b'/* guideMotion105 */{}', raw) == loader, 'Unrelated guide loader change')
    cast = {row['id']: row for row in read(web/'npc-director/assets/cast.json') if row.get('skinned')}
    require(len(motions) == len(cast) == 43 and motions.keys() == cast.keys(), 'Skinned guide IDs')
    require(list(motions.values()) == read(root/'build/native/guide-motion105.json'), 'Guide index order')
    keys = set()
    for name, rel in motions.items():
        key = 'pack/' + rel
        require(re.fullmatch(r'guides105/[a-f0-9]{24}\.bin', rel) and
                files[key].startswith(Path(rel).stem), 'Guide digest ' + name)
        body = gzip.decompress((web/key).read_bytes())
        magic, length = struct.unpack_from('<II', body)
        info = json.loads(body[8:8+length])
        require(magic == 0x31474B44 and 8+((length+3)&~3)+info['bytes'] == len(body), name)
        require(info['id'] == name and info['file'] == cast[name]['file'] and
                info.get('facing') == cast[name].get('facing') and
                info['exactBind'] == bool(cast[name].get('exactBind')), name)
        require(sorted(row['name'] for row in info['clips'] if row['tracks'] and row['duration'] > 0) ==
                ['Idle','Run forward','Walk forward'], 'Motion coverage ' + name)
        keys.add(key)
    return keys


def stage_prediction(root, web, stage, lock):
    """Recreate the two register.cjs injections without running game code."""
    # The courts include additional recovery cells for older outdoor saves.
    opening = re.findall(rb'(?m)^const openings=\[.*?\];(?=\r?$)', (web/'save.mjs').read_bytes())
    legacy = '759d5411f3eb247917546b494a934a983a05e71a413cdcced3eaf9a943371207'
    require(len(opening) == 1 and digest(opening[0]) == lock.get('openings', legacy),
            'Save recovery cells differ from the surveyed mask')
    path = stage/'save.mjs'
    body, count = re.subn(rb'(?m)^const openings[ \t]*=\[\];(?=\r?$)', opening[0], path.read_bytes())
    require(count == 1, 'Save recovery placeholder changed')
    path.write_bytes(body)

    geo = root/'server/src/main/resources/geometry'
    server_grid = (geo/'campus.stand').read_bytes()
    web_grid = (web/'pack/campus.stand').read_bytes()
    require(len(web_grid) == len(server_grid) <= 0x1000000 and digest(server_grid) ==
            read(geo/'index.json')['scenes']['campus']['sha256'] ==
            '84a036cb85c8e9b0ccc7f14bb296d298d2450382602a17a785b4fba4862dd0f5',
            'Unexpected v1 invitation grid')
    changes = bytearray()
    for offset, (old, new) in enumerate(zip(web_grid, server_grid)):
        if old != new:
            changes.extend(offset.to_bytes(3, 'big'))
            changes.append(old ^ new)

    def xy(door):
        return [door[field][axis] for field in ('trigger', 'outside') for axis in ('x', 'y')]

    positions = []
    web_doors = {d['id']: d for d in read(web/'pack/campus.json')['doors'] if d['active']}
    for original in read(geo/'pond.json')['doors']:
        key = original['id']
        current = web_doors[key]
        require(all(current[k] == original[k] for k in ('scene', 'width', 'dx', 'dy')) and
                all(current['inside'][axis] == original['inside'][axis] for axis in ('x','y')), key)
        if xy(current) != xy(original):
            positions.append([key, *xy(original)])
    if 'shifted' in lock:
        require([row[0] for row in positions] == lock['shifted'], 'Wrong relocated invitation portals')
    else:
        require(len(positions) == 5, 'Unexpected relocated invitation portals')
    path = stage/'pond.mjs'
    body = path.read_bytes()
    mask = b"const invitationDelta='';"
    doors = b'const roomPositions=[];'
    require(body.count(mask) == body.count(doors) == 1, 'Pond prediction placeholder changed')
    encoded = json.dumps(positions, ensure_ascii=False, separators=(',', ':')).encode()
    body = body.replace(mask, b"const invitationDelta='" + base64.b64encode(changes) + b"';")
    path.write_bytes(body.replace(doors, b'const roomPositions=' + encoded + b';'))



def verify_modules(root, web, files, optimized, lock):
    """Recreate candidate-dependent code in an isolated temporary directory."""
    src = root/'dku-online/src'
    native = root/'tools/native'
    covered = set()
    if optimized:
        for key in {n+'.mjs' for n in COPIED} | (EXTRA - {'guideMotion105.mjs'}):
            path = src/'native87'/key
            if not path.exists():
                path = src/'native'/key
            require(path.read_bytes() == (web/key).read_bytes(), 'Wrong source ' + key)
            covered.add(key)
    parts = {name for name in files if PART.fullmatch(name)}
    todo, seen = ['run116.mjs','lens116.mjs'], set()
    while todo:
        key = todo.pop()
        if key in seen:
            continue
        seen.add(key)
        require(key in files, 'Missing import ' + key)
        todo.extend(re.findall(r'''["']\./(part116-[A-Z0-9]{8}\.mjs)["']''',
                               (web/key).read_text(encoding='utf-8')))
    require(seen - {'run116.mjs','lens116.mjs'} == parts, 'Broken or unreachable esbuild chunks')
    with TemporaryDirectory(prefix='release-check-', dir=root/'build/native') as work:
        tmp = Path(work)
        stage = tmp/'dku-online/native'
        stage.mkdir(parents=True)
        if optimized:
            app = tmp/'app'
            app.mkdir()
            for name in ('native','native87'):
                for path in (root/'godot'/name).glob('*.gdshader'):
                    shutil.copyfile(path, app/path.name)
            ts = {path.stem: str(path) for name in ('native','native87')
                  for path in (src/name).glob('*.ts') if path.stem in TYPES}
            require(set(ts) == set(TYPES), 'Missing TypeScript sources')
            strip = """
const fs = require('node:fs'), path = require('node:path'), mod = require('node:module');
const [dest, inputs] = process.argv.slice(1);
for (const [name, file] of Object.entries(JSON.parse(inputs))) {
    const source = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(path.join(dest, name + '.mjs'), mod.stripTypeScriptTypes(source));
}
"""
            subprocess.run(['node', '--disable-warning=ExperimentalWarning', '-e', strip,
                            str(stage), json.dumps(ts)], check=True, cwd=root)
            stage_prediction(root, web, stage, lock)
            shaders = """import sys
from pathlib import Path
sys.path.insert(0, 'tools/native')
from finish import shaders
shaders(Path(sys.argv[1]),Path(sys.argv[2]),True)
"""
            subprocess.run([sys.executable,'-B','-c',shaders,str(app),str(stage)], check=True, cwd=root)
            marks = stage/'landmarks.mjs'
            marks.write_text(marks.read_text(encoding='utf-8').replace(
                '__LANDMARKS_SHA256__', files['pack/landmarks.bin']), encoding='utf-8')
            (stage/'ab').mkdir()
            for name in ('paths.mjs','building.mjs'):
                shutil.copyfile(src/'native/ab'/name, stage/'ab'/name)
            subprocess.run(['node', str(native/'floor-index105.mjs'), str(stage/'ab/paths.mjs')],
                           check=True, cwd=root)
            for key in [*(name+'.mjs' for name in TYPES), 'ab/building.mjs','ab/paths.mjs']:
                require((web/key).read_bytes() == (stage/key).read_bytes(), 'Rebuild mismatch ' + key)
                covered.add(key)
        # A content-hash chunk name alone is insufficient. Re-run the actual
        # bundle from the validated raw modules, including lazy AB imports.
        for key in files:
            if key in seen or not (key.endswith(('.js','.mjs','.stand')) or key == 'pack/campus.json'):
                continue
            target = stage/key
            target.parent.mkdir(parents=True, exist_ok=True)
            if not target.exists():
                shutil.copyfile(web/key, target)
        graph = json.loads(subprocess.check_output(['node', str(native/'modules116.cjs'), str(stage)], cwd=root))
        require(set(graph) == seen | {'pack/arrival116.bin'}, 'esbuild output set drift')
        for key in graph:
            require(file_hash(stage/key) == files[key], 'Bundle mismatch ' + key)
    return covered | seen


def verify_generated(web, files, expected, stock, old, lock, world, pages, covered):
    # Alternate encodings are accepted only after comparing decoded content.
    # The separate regions86.py verify step also reassembles the complete GLB.
    changed = {k for k in expected.keys() & files.keys() if files[k] != expected[k]} - covered
    page_info = {'pack/'+p['file']: p for p in pages}
    checked = []
    for name in sorted(changed):
        path = web/name
        short = name.removeprefix('pack/')
        if name in {'pack/iris86.json','pack/campus.json'}:
            continue  # Canonical content and all asset links checked in verify_world.
        if name == 'outdoor107.mjs':
            body = path.read_bytes().replace(b'\r\n', b'\n')
            require(body.count(world.encode()) == 1 and
                    digest(body.replace(world.encode(), lock['revision'].encode())) == expected[name], name)
        elif name in page_info:
            raw = gzip.decompress(path.read_bytes())
            item = page_info[name]
            require(len(raw) == item['bytes'] and digest(raw) == item['sha256'], name)
        elif short in lock['decoded']:
            if short.endswith('.png'):
                from PIL import Image
                with Image.open(path) as image:
                    sig = [image.mode,*image.size,digest(image.convert('RGBA').tobytes())]
            elif short == 'night94.bin':
                sig = digest(zlib.decompress(path.read_bytes()))
            else:
                with gzip.open(path, 'rb') as stream:
                    sig = hashlib.file_digest(stream, 'sha256').hexdigest()
            require(sig == lock['decoded'][short], 'Decoded asset changed ' + name)
        elif name == 'landmarks.mjs':
            # The digest is embedded at build time. Re-encode only the exact
            # generated marker; no other source or shader bytes may change.
            body = path.read_bytes().replace(b'\r\n',b'\n')
            stamp = files['pack/landmarks.bin'].encode()
            require(body.count(stamp) == 1, name)
            body = body.replace(stamp, expected['pack/landmarks.bin'].encode())
            require(expected[name] in {digest(body),digest(body.replace(b'\n',b'\r\n'))}, name)
        else:
            allowed = {expected[name]}
            # A historic V117 alternative cannot replace a changed 1227 model.
            if expected[name] == stock[name] and name in old and not name.endswith('.mjs'):
                allowed.add(old[name])
            candidates = {files[name]}
            if name.endswith(('.js','.mjs','.css','.json','.html','.txt')):
                body = path.read_bytes().replace(b'\r\n',b'\n')
                candidates.update((digest(body),digest(body.replace(b'\n',b'\r\n'))))
            require(candidates & allowed, 'Unreviewed resource change ' + name)
        checked.append(name)
    return checked


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=HERE.parents[2])
    parser.add_argument('--stage', choices=('A', 'B', 'C', 'D', 'courts', 'unified'), default='C')
    parser.add_argument('--report', type=Path)
    args = parser.parse_args()
    root = args.root.resolve()
    web = root/'dku-online/native'
    optimized = args.stage in ('C','D','courts','unified')
    old, stock, expected, lock = reference(root, args.stage)
    manifest = read(root/'build/native/static.json')
    files = manifest['files']
    permitted = set(expected)
    if optimized:
        permitted.update(EXTRA)
    verify_install(root, web, manifest, permitted)
    if optimized:
        permitted.update(verify_guides(root, web, files))
    actual = {k for k in files if not PART.fullmatch(k)}
    needed = {k for k in permitted if not PART.fullmatch(k)}
    require(actual == needed, 'Missing or unexpected resources ' + str(sorted(actual ^ needed)))
    verify_story(web, files, old, optimized, lock.get('tablet'))
    world, pages = verify_world(root, web, files, lock)
    covered = verify_modules(root, web, files, optimized, lock)
    alternate = verify_generated(web, files, expected, stock, old, lock, world, pages, covered)
    result = dict(stage=args.stage, count=len(files), bytes=manifest['bytes'], revision=manifest['revision'],
                  world=world, sourceVerified=sorted(covered), otherEncodings=alternate,
                  changedFromA=sorted(k for k in stock if files.get(k) != stock[k]),
                  addedToA=sorted(files.keys()-stock.keys()))
    if args.report:
        args.report.write_text(json.dumps(result, indent=1)+'\n',encoding='utf-8')
    print('PASS Web118 integration', args.stage, len(files), 'files', world, manifest['revision'])


if __name__ == '__main__':
    main()
