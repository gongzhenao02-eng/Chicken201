"""Optional HTTP entry points. Leave raw imports in place for portable builds."""
from pathlib import Path
import json, subprocess, shutil


def optimized(web):
    launcher = web/'start114.js'
    text = launcher.read_text().replace('const split116=true;', 'const split116=false;')
    assert 'const split116=false;' in text
    launcher.write_text(text)
    if not shutil.which('node'):
        return []
    result = subprocess.run(['node', str(Path(__file__).with_name('modules116.cjs').resolve()),
                             str(web.resolve())], stdout=subprocess.PIPE, text=True)
    if result.returncode == 42:
        print('esbuild unavailable. Serving the original module graph.')
        return []
    result.check_returncode()
    parts = json.loads(result.stdout)
    assert {'run116.mjs', 'lens116.mjs'} <= set(parts)
    launcher.write_text(text.replace('const split116=false;', 'const split116=true;'))
    return parts
