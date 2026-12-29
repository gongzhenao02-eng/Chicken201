"""Build the offline directory from the same public catalogs as the game."""
import csv
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = ('index.html', 'catalog.js', 'clubs-data115.js', 'hub.js', 'hub.css', 'home.js',
         'forums.js', 'forums.css', 'rooms.js', 'rooms.css', 'clubs.js',
         'clubs.css', 'notices.js', 'notices.css', 'trails.js', 'trails.css',
         'resources114.js', 'resources114.css', 'events114.js', 'events114.css', 'today114.js', 'today114.css', 'meetup114.css', 'meetup114.js',
         'atlas114.css', 'atlas114.js', 'map-data114.js', 'places114.js', 'exchange115.css', 'exchange115.js', 'account116.js',
         'offline116.js', 'small116/01.webp', 'daily116.css', 'daily116.js', 'thumbs115/14.webp', 'thumbs115/05.webp', 'thumbs115/06.webp')


def catalog():
    data = {}
    for key, name in [('clubs', 'clubs'), ('resources', 'campus-resources')]:
        with (ROOT / 'data' / (name + '.tsv')).open(encoding='utf-8', newline='') as f:
            data[key] = list(csv.DictReader(f, delimiter='\t'))
        ids = {entry['id'] for entry in data[key]}
        if not ids or len(ids) != len(data[key]):
            raise ValueError('Missing or duplicate service IDs in ' + name)
    # A route can request the clubs or service directory independently.
    for key, name in [('clubs', 'clubs-data115.js'), ('resources', 'catalog.js')]:
        js = json.dumps(data[key], ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
        (ROOT / 'dku-online/hub' / name).write_text(f'window.DKUCatalog.{key}=' + js + ';\n', encoding='utf-8')


    home_pack()


# Keep factories in the same order as Hub.prepare(). No eval, runtime
# compilation, inline script or persistent API data in the delivery bundle.
def home_pack():
    folder = ROOT / 'dku-online/hub'
    sources = {
        'js': ['account116','rooms','events114','notices','clubs-data115','clubs','today114','trails','offline116','home'],
        'css': ['exchange115','today114','trails'],
    }
    for kind, names in sources.items():
        separator = '\n;\n' if kind == 'js' else '\n'
        source = separator.join((folder / f'{name}.{kind}').read_text(encoding='utf-8') for name in names)
        # The full Portable build already uses esbuild. A plain source
        # checkout can still create the Web pack without installing it.
        script = """
const fs=require('node:fs');
let builder;
try{builder=require('esbuild')}catch(e){process.exit(42)}
process.stdout.write(builder.transformSync(fs.readFileSync(0,'utf8'), {
  loader:process.argv[1], charset:'utf8', target:'es2021',
  minifyWhitespace:true, minifyIdentifiers:true, minifySyntax:true,
  legalComments:'inline'
}).code);
"""
        try:
            result = subprocess.run(['node','-e',script,kind],cwd=ROOT,
                                    input=source.encode('utf-8'),stdout=subprocess.PIPE)
            if result.returncode != 42:
                result.check_returncode()
                source=result.stdout.decode('utf-8')
        except FileNotFoundError:
            pass
        (folder / f'daily116.{kind}').write_text(source,encoding='utf-8')


if __name__ == '__main__':
    catalog()
