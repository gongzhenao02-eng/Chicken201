"""Assemble the portable edition using the allowlisted Web release."""
from pathlib import Path
import gzip
import json
import shutil
import subprocess
import sys
import tempfile
import zipfile

here=Path(__file__).resolve().parent
release=here.parents[2]/'build/native/release'
with tempfile.TemporaryDirectory(dir=release) as temp:
    root=Path(temp)
    with zipfile.ZipFile(release/'DKU-Web-119.zip') as archive:
        archive.extractall(root)
    # The file adapter already compresses four-MiB slices. Keep them
    # independently decodable instead of inflating each full region twice.
    pack=root/'native/pack'
    index=pack/'iris86.json'
    data=json.loads(index.read_bytes())
    for page in data['chunks']:
        if page.get('encoding')!='gzip':
            continue
        p=pack/page['file']
        raw=p.with_name(p.name.replace('.gz.bin','.bin'))
        raw.write_bytes(gzip.decompress(p.read_bytes()))
        p.unlink()
        page['file']=raw.name
        del page['encoding'],page['wireBytes']
    index.write_text(json.dumps(data,separators=(',',':')))
    workspace=root/'portable-build'
    shutil.copytree(here/'portable',workspace/'portable')
    subprocess.run([sys.executable,here/'package_assets.py'],cwd=workspace,check=True)
    subprocess.run(['node',here/'buildtools/build.cjs'],cwd=workspace,check=True)
    dest = workspace / 'portable'
    shutil.copy(root/'DKU-Resources-91.html',dest)
    shutil.copy(root/'PLAY119.md',dest)
    for part in ('finder113.html','finder113.js','finder113.css'):
        shutil.copy(root/'native'/part,dest/'native')
    shutil.copy(root/'native/gallery94/catalog.json',dest/'gallery-credits.json')
    # Include the actual local forums as well as the campus directory.
    for folder in ('hub', 'design', 'forum'):
        shutil.copytree(root / folder, dest / folder)
    shutil.copytree(root / 'assets', dest / 'assets', ignore=shutil.ignore_patterns('*.glb'))
    for name in ('profile.html lobby.js lobby.css world.html world.js campus.css world.css gestures.js '
                 'social.html social-hub.css social-hub.js social-posts.js social-live.css social-live.js '
                 'rooms.html channels.js channels.css workspace.css ocean.css reef.css current.css tides.css sky.css '
                 'campus-space.css campus-space.js space-directory.js space-bodies.css').split():
        shutil.copy(root / name, dest)
    shutil.make_archive(str(release/'DKU-V119-Portable'),'zip',root_dir=workspace/'portable')
    print('Ready',release/'DKU-V119-Portable.zip')
