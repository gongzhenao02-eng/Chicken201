"""Export the V53 scene overlays. Run from the repository root."""
from pathlib import Path
import sys, json, argparse
import numpy as np
from export52 import export, generate, Sculpture
from studio53 import install
from checklist53 import inventory

def build(folder):
    parts,fronts=generate()
    groups=[]
    def add(key,s,x,z,profile):
        v,c,f=s.shade()
        base=np.array([x,0,z])
        parts[key]=(v-base,c,f,base,0.,1.,profile)
    install(Sculpture,add,None,None,groups)
    output=folder/'DKU-V53.glb'
    export(output,parts,fronts['fronts'],revision=53)
    for name,area,site,entries in groups:
        key='fw53'+name
        export(folder/'objects'/(name+'.glb'),{key:parts[key]},{},True,revision=53)
    changes=inventory(groups)
    (folder/'changes.json').write_text(json.dumps(changes,ensure_ascii=False,indent=2))
    (folder/'locations.json').write_text(json.dumps({key:dict(area=area,site=site)
         for key,area,site,_ in groups},ensure_ascii=False,indent=2))
    print('V53',len(parts),'meshes,',len(groups),'new groups,',len(changes),'categories')

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    build(parser.parse_args().output)
