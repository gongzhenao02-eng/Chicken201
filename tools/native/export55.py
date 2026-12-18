"""Run from repository root with one argument, a new delivery directory."""
from pathlib import Path
import sys,zipfile
sys.path[:0]=['tools/doors','tools/cast']
from campus55.inventory import generate,write
from campus55.fair import zones
from export52 import export

def main(dest):
    dest.mkdir(parents=True,exist_ok=True)
    items,entries=generate()
    write(dest/'DKU-V55-Checklist.csv',entries)
    full=dest/'DKU-V55-Sites.glb'
    export(full,items,{},revision=55)
    with zipfile.ZipFile(dest/'DKU-V55-Models.zip','w',zipfile.ZIP_DEFLATED) as z:
        z.write(full,full.name)
        for key,*_ in zones:
            name=key[len('fw55Club'):]+'.glb'
            tmp=dest/name
            export(tmp,{key:items[key]}, {},recenter=True,revision=55)
            z.write(tmp,'Clubs/'+name)
            tmp.unlink()
        z.write(dest/'DKU-V55-Checklist.csv','DKU-V55-Checklist.csv')
    print(len(items),'meshes',len(entries),'entries')
if __name__=='__main__':main(Path(sys.argv[1]))
