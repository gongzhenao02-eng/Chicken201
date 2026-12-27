// Overhead fixtures: ring, clean-room panel, double run, track, hexagon,
// or narrow battens. Angles follow the equipment rather than a global grid.
// [pattern, degrees, diffuser colour, target dx/dz, work light, power]
const fixtures=[
 [4,0,'ffd988',-3,-3,'ffb552',22],      // Research bench
 [2,-32,'ff9166',3,-2.6,'ff422c',26],    // Switchgear
 [1,0,'dcfffd',-2,-2,'73f2ff',24],      // Scanner
 [5,90,'adffca',3,-3,'57ff9e',24],      // Canopy
 [0,10,'daacff',-2.8,-2.6,'9b62ff',23],
 [3,-30,'79acff',2.7,-2.8,'537aff',20],
 [2,90,'ffc288',2.9,-2.5,'ff9746',19],
 [3,35,'ffe1a0',-2.7,-2.7,'ff682e',26],
 [4,90,'ffafa1',-3.5,0,'ff4b2f',23],
 [3,90,'b1e6ff',-2.8,-2.4,'42bcff',27],
 [1,90,'fff6d1',0,-3.4,'ffa85d',25],
 [0,0,'66f6e6',-2.7,2.6,'34f6d4',19],
 [4,-14,'a7afff',-2.5,-2.4,'886aff',20],
 [5,0,'76ddff',0,3.4,'1cb8ff',31],
 [5,-30,'ff81a2',2.1,2.2,'ff306f',29],
 [0,0,'d3a4ff',0,3.2,'b252ff',30],
 [2,90,'7fedee',-2.7,-2.4,'33c8e4',20],
 [4,0,'ffca8f',2.8,2.5,'ffab55',19],
 [5,35,'a4f8fd',-2.7,-2.4,'39e8ff',25],
 [1,0,'ffcfea',2.3,2.3,'ff72b9',20],
 [3,65,'ffa89a',2.4,-2.6,'ff664a',22],
 [3,90,'ffd184',-2.4,2.4,'ffb74b',20],
 [2,-25,'b9ffd3',-2.4,-2.5,'75ed82',18],
 [1,90,'91e5ff',-2.8,2.5,'2ac9fd',24],
 [0,0,'ffdefd',2.5,-2.4,'ffae4b',20],
 [1,45,'ffd59e',2.6,2.6,'ff7d41',23],
 [2,0,'ffe575',-2.4,-2.6,'f5ae35',19],
 [4,15,'a3dcff',2.5,-2.5,'319bff',27],
 [3,0,'b3dbff',-3.5,0,'56c5ff',22],
 [4,-15,'ffb39d',-2.7,-2.5,'ff4734',25],
 [0,30,'ffb15b',2.3,-2.6,'ff7029',29]
]
export function lightRig(scene){
 return scene.cells.map(([x,z],i)=>{
  const [shape,angle,col,u,v,key,power]=fixtures[i]
  const dist=([a,b])=>(x+u-a)**2+(z+v-b)**2
  const fixture=scene.bounds.slice(scene.steelwork).sort((a,b)=>dist(a)-dist(b))[0]
  const [a,b]=fixture&&dist(fixture)<7?fixture:[x+u,z+v]
  // Pull the light off the wall to key the controls, not the back of a cabinet.
  return [shape,angle,col,+(.78*a+.22*x).toFixed(2),+(.78*b+.22*z).toFixed(2),key,power]
 })
}
