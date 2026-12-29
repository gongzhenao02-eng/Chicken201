"""Run Web V115 vs V116 against isolated packaged servers with ephemeral data."""
from contextlib import ExitStack
from pathlib import Path
import sys,subprocess
from timing115 import serve

if __name__=='__main__':
    with ExitStack() as stack:
        a,b=[stack.enter_context(serve(Path(jar))) for jar in sys.argv[1:3]]
        subprocess.run(['node',str(Path(__file__).with_suffix('.cjs')),a,b],check=True,timeout=400)
