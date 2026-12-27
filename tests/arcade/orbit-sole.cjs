// Measure the rendered shoes and head in all phases, not just at startup.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-gpu','--use-angle=d3d11']})
 try{
 const page=await browser.newPage()
 await page.goto(process.env.ARCADE_URL+'/arcade/')
 const result=await page.evaluate(async rows=>{
  const {Stage}=await import('/arcade/scene.js')
  const {Vector3}=await import('/vendor/three.module.js')
  const r=await fetch('/api/arcade/packs/orbit')
  const pack=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  const stage=new Stage(document.createElement('canvas'),document.createElement('div'))
  await stage.loadPresets()
  stage.r.render=()=>stage.world.updateMatrixWorld(true)
  const pt=new Vector3(),samples=[],set=new WeakMap()
  let count=0,min=Infinity,max=-Infinity,low=Infinity,high=-Infinity
  for(const [i,s] of rows.entries())for(let n=0;n<3;n++){
   stage.draw(pack,s,1/60,1+(i+n/3)/20,{x:0,z:0})
   for(const [id,a] of stage.actors){
    if(!a.root.visible)continue
    let body
    a.root.traverse(m=>{if(m.isSkinnedMesh)body=m})
    if(!body)throw Error('no body')
    const pos=body.geometry.attributes.position
    if(!set.has(pos)){
     const ids=[]
     for(let j=0;j<pos.count;j++)if(pos.getY(j)<.10)ids.push(j)
     set.set(pos,ids)
    }
    let foot=Infinity
    for(const j of set.get(pos)){
     const v=body.getVertexPosition(j,pt).applyMatrix4(body.matrixWorld)
     foot=Math.min(foot,v.y);count++
    }
    const gap=foot-a.rig.floor
    const state={i,n,id,gap,foot,deck:a.rig.floor,lift:a.rig.lift,ankle:a.rig.pivot.position.y,y:a.root.position.y}
    if(id===s.uid&&n===1&&[0,21,32,45,48,51,66,76,83,106,122,127].includes(i))samples.push(state)
    min=Math.min(min,gap);max=Math.max(max,gap)
    const hip=body.skeleton.bones.find(b=>b.name==='Hip').getWorldPosition(pt).y-a.rig.floor
    low=Math.min(low,hip);high=Math.max(high,hip)
   }
  }
  return {min,max,count,low,high,samples}
 },JSON.parse(fs.readFileSync(process.env.ARCADE_CAPTURE+'/trace.json')))
 if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2))
 console.log(result.min,result.max,result.count,result.low,result.high)
 assert(result.low>.68&&result.high<1.27,'pelvis too low or high')
 assert(result.min>=0&&result.max<.055,'sole clearance out of bounds')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
