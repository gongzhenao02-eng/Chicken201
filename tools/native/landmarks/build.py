"""Build the web landmark meshes from campus-space geometry."""
from geometry import write_glb
import gate, observatory, entrance

def assemble():
    return {'tower':gate.build(),'dome':observatory.build(),'entry':entrance.build()}

if __name__=='__main__':
    import sys
    from pathlib import Path
    result=assemble()
    if '--relief' in sys.argv:
        sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
        from exterior87.relief import walking_sheet
        walking_sheet(Path(sys.argv[sys.argv.index('--relief')+1]),result['entry']['relief'])
    write_glb(result)
