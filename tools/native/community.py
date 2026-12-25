"""Package the standalone community as a small entry with cacheable, screen-specific data."""
import base64
import json
import re
from pathlib import Path


def build_community(web: Path, template: str):
    files = []

    def emit(name, data):
        path = web / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data if isinstance(data, bytes) else data.encode('utf-8'))
        files.append(path)

    def extract(match):
        name, raw = match.groups()
        if name == 'CAMPUS_IMAGES':
            images = {}
            for key, uri in json.loads(raw).items():
                if not re.fullmatch('[a-z0-9]+', key) or not uri.startswith('data:image/jpeg;base64,'):
                    raise ValueError('Unexpected campus image: ' + key)
                images[key] = 'community/' + key + '.jpg'
                emit(images[key], base64.b64decode(uri.split(',', 1)[1], validate=True))
            return 'const CAMPUS_IMAGES = ' + json.dumps(images, separators=(',', ':')) + ';'
        emit('community/' + name + '.js', 'window.' + name + '=' + raw + ';')
        return 'const ' + name + '=window.' + name + ';'

    markup, script = template.split('<script>')
    script, footer = script.split('</script>')
    script, count = re.subn(r'^const (CAMPUS_IMAGES|campusMesh|facultySeed)\s*=\s*(.+);$', extract, script, flags=re.M)
    if count != 3:
        raise ValueError('Missing campus data in preview')
    # Same-origin classic scripts also work in the portable file distribution.
    emit('community/app.js', script)
    emit('community.html', markup + '<script src="./community/boot.js"></script>' + footer)
    return files
