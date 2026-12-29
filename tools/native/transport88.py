"""Lossless transport for region pages. Keep offsets and decoded hashes intact."""
import gzip
import hashlib
import json
from pathlib import Path


def encode(pack):
    index = pack / 'iris86.json'
    manifest = json.loads(index.read_bytes())
    decoded = encoded = 0
    for chunk in manifest['chunks']:
        path = pack / chunk['file']
        raw = path.read_bytes()
        if len(raw) != chunk['bytes'] or hashlib.sha256(raw).hexdigest() != chunk['sha256']:
            raise ValueError(f'Unexpected region input {path.name}')
        payload = gzip.compress(raw, compresslevel=4, mtime=0)
        decoded += len(raw)
        if len(payload) < len(raw) * .95:
            target = path.with_suffix('.gz.bin')
            target.write_bytes(payload)
            chunk.update(file=target.name, encoding='gzip', wireBytes=len(payload))
            path.unlink()
            encoded += len(payload)
        else:
            encoded += len(raw)
    index.write_text(json.dumps(manifest, separators=(',', ':')))
    print('Region payload bytes', decoded, '->', encoded)


if __name__ == '__main__':
    import sys
    encode(Path(sys.argv[1]))
