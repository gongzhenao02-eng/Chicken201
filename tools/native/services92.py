"""Build the offline directory from the same public catalogs as the game."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = ('index.html', 'catalog.js', 'hub.js', 'hub.css', 'home.js',
         'forums.js', 'forums.css', 'rooms.js', 'rooms.css', 'clubs.js',
         'clubs.css', 'notices.js', 'notices.css')


def catalog():
    data = {}
    for key, name in [('clubs', 'clubs'), ('resources', 'campus-resources')]:
        with (ROOT / 'data' / (name + '.tsv')).open(encoding='utf-8', newline='') as f:
            data[key] = list(csv.DictReader(f, delimiter='\t'))
        ids = {entry['id'] for entry in data[key]}
        if not ids or len(ids) != len(data[key]):
            raise ValueError('Missing or duplicate service IDs in ' + name)
    js = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    (ROOT / 'dku-online/hub/catalog.js').write_text('window.DKUCatalog=' + js + ';\n', encoding='utf-8')


if __name__ == '__main__':
    catalog()
