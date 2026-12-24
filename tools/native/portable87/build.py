"""Assemble the portable edition using the allowlisted Web release."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import zipfile

here=Path(__file__).resolve().parent
release=here.parents[2]/'build/native/release'
with tempfile.TemporaryDirectory(dir=release) as temp:
    root=Path(temp)
    with zipfile.ZipFile(release/'DKU-Web-87.zip') as archive:
        archive.extractall(root)
    workspace=root/'portable-build'
    shutil.copytree(here/'portable',workspace/'portable')
    subprocess.run([sys.executable,here/'package_assets.py'],cwd=workspace,check=True)
    subprocess.run(['node',here/'buildtools/build.cjs'],cwd=workspace,check=True)
    shutil.make_archive(str(release/'DKU-V87-Portable'),'zip',root_dir=workspace/'portable')
    print('Ready',release/'DKU-V87-Portable.zip')
