"""Build the web landmark meshes from campus-space geometry."""
from geometry import write_glb
import gate, observatory, entrance

def assemble():
    return {'tower':gate.build(),'dome':observatory.build(),'entry':entrance.build()}

if __name__=='__main__':
    write_glb(assemble())
