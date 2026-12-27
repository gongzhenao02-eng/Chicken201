import * as T from '/vendor/three.module.js'
const damp=T.MathUtils.damp
// Each pivot uses the same coordinates and mesh data as the native client.
export function scout(parts,color,assemble,shadow){
 const root=new T.Group(),model=name=>assemble(parts[name].map(a=>a[7]==='seat'?a.map(v=>v==='seat'?color:v):a))
 const body=model('vest'),head=model('head'),sides=[-1,1]
 root.add(body,shadow);body.add(head);head.position.y=1.075
 const limbs=sides.map(sign=>{
  const boot=model('boot'),glove=model('glove')
  body.add(boot,glove)
  boot.position.set(sign*.171,.52,0);glove.position.set(sign*.351,1.02,0)
  return {sign,boot,glove}
 })
 let stride=0,pace=0,operate=0,lastTick=-1,age=0
 return {root,pose(p,t,dt,s){
  const hop=s.game==='hop',running=p.pose==='run'
  if(s.tick!==lastTick){lastTick=s.tick;age=0}else age=Math.min(1,age+dt*20)
  const time=t+p.slot*1.6,hold=(p.charge||0)/30
  const jump=p.air?Math.min(1,((p.glance?17:13)-p.air+age)/(p.glance?17:13)):0
  const slide=p.slide!=null?Math.sin(Math.min(1,p.slide+age/8)*Math.PI):0
  const flight=Math.sin(Math.PI*jump),drop=p.land?(s.tick-p.land+age)*.05:0
  const hit=p.contact||0,crowd=hop&&s.padScale>1
  const squash=drop?Math.exp(-8*drop)*Math.sin(19*drop)*Math.min(1.2,(p.landSpeed||9)/9):0
  const wind=hold?Math.sqrt(hold):0
  pace=damp(pace,p.speed==null?(running?1:0):Math.min(1,p.speed/4.45),15,dt)
  if(p.travel!=null){
   const goal=p.travel*3.12
   stride=goal-stride>3?goal:damp(stride,goal,28,dt)
  }else stride+=dt*(10+4*pace)
  const step=Math.sin(stride)*pace
  operate=damp(operate,p.id===s.uid&&s.console?1:0,15,dt)
  const bank=p.bank||0,drive=p.accel||0
  const brace=crowd&&p.glance?Math.max(0,1-7*Math.abs(jump-9/17)):0
  const lean=drive*.09+wind*.29+flight*(.21-.21*brace)+pace*.132+operate*.175-.12*slide
  const compression=.27*wind+.26*squash-.074*flight+.108*hit
  body.scale.set(1+(crowd?.15:.44)*compression,1-compression,1+.44*compression)
  body.rotation.set(-lean,step*.137,damp(body.rotation.z,p.pose==='down'?(crowd?.22:1.32):step*.045+bank*.22+.135*slide,19,dt))
  body.position.y=.013+.04*step*step+.013*Math.sin(3*time)+.04*flight
  head.rotation.set(lean*.66-.076*operate*Math.sin(time*9),-.102*step+.065*Math.sin(time*2)*(1-pace),-.035*step-bank*.12)
  for(const {sign,boot,glove} of limbs){
   const strideZ=sign*step,swing=sign*flight*(1-brace)
   const up=Math.max(0,sign*Math.cos(stride))*pace
   boot.rotation.x=-.57*strideZ+swing*.87+.29*wind+.22*flight*(1-brace)-.3*up
   boot.position.z=.057*strideZ+.098*up
   boot.position.y=.52+.105*up+.08*flight*(1-brace)
   glove.rotation.set( .16+.81*strideZ+.38*hit-1.13*wind+.53*flight+operate*(1.14+sign*.23*Math.sin(t*13)),0,sign*(crowd?.105+.08*flight-.07*hit:.19+1.23*flight+.32*wind+.13*squash+.11*pace))
  }
  shadow.position.y=((hop?.11:.13)-root.position.y)/root.scale.y
  shadow.visible=!hop||p.y<.25
  shadow.scale.setScalar(1.13+.19*wind)
 }}
}
