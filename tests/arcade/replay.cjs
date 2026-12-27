// Exercise the production HUD and renderer with deterministic Java match snapshots.
// The test-only hook lives in an intercepted response and is never shipped.
const fs=require('node:fs'),{chromium}=require('playwright')
const {origin}=require('./network.cjs')
const folder=process.env.ARCADE_CAPTURE||'build/arcade-review'
fs.mkdirSync(folder+'/web',{recursive:true})
;(async()=>{
 const bench=process.env.ARCADE_BENCH==='1'
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:bench||process.env.ARCADE_GPU?['--enable-gpu','--use-angle=d3d11']:['--enable-unsafe-swiftshader']})
 try{
  const page=await browser.newPage({viewport:bench?{width:1920,height:1080}:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/arcade/app.js',async route=>{
   const r=await route.fetch()
    await route.fulfill({response:r,body:await r.text()+`
window.replay=async ({state:s,zoom,locked=false})=>{
 const before=performance.now()
 const {Stage}=await import('./scene.js')
 stage??=new Stage($('world'),$('tags'))
 await stage.loadPresets?.()
 stage.clear()
 pack=await install(games.find(g=>g.id===s.game),new AbortController().signal)
 snapshot=s;stage.zoom=zoom;stage.lockCamera=locked;$('home').hidden=true;$('play').hidden=false
 lastPanel='';update(s)
 stage.draw(pack,s,.05,1,input)
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
 return Math.round(performance.now()-before)
}
window.testCamera=()=>({third:!stage.overhead,yaw:stage.chase.yaw,perspective:!!stage.activeCamera?.isPerspectiveCamera,iso:!!stage.activeCamera?.isOrthographicCamera})
window.benchmark=async low=>{
 stage.quality(low)
 const gl=stage.r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 let count=0,first
 for(let i=0;i<110;i++){
  await new Promise(r=>requestAnimationFrame(r))
  if(i===9)first=performance.now()
  if(i>9){
   count++
   if(performance.now()-first>2500)break
  }
 }
 return {gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown',fps:Math.round(10000*count/(performance.now()-first))/10}
}
`})
  })
  await page.goto(origin+'/arcade/index.html')
  await page.waitForSelector('#card-hop')
  if(process.env.RUSH_ART){
   // Pose the same kit in the real 3D scene for the storefront, separately from match captures.
   const rows=JSON.parse(fs.readFileSync(folder+'/frames.json'))
   const sharp=require('sharp')
   const bareStage=()=>document.querySelectorAll('#play>:not(canvas)').forEach(n=>{n.hidden=true})
   for(let i=-1;i<6;i++){
    const hero=i===-1
    const row=rows.find(r=>r.name==='rush-course'+Math.max(0,i))
    const shot=structuredClone(row)
    const actors=shot.state.players
    if(hero){
     shot.state.players=actors.slice(0,3)
     for(const [j,p] of shot.state.players.entries()){
      Object.assign(p,{x:[-.04,1.57,-1.8][j],z:[-7,-8.68,-9.2][j],y:[.74,.2,.15][j],yaw:[3.44,2.63,3.63][j],pose:'jump',dive:0,vy:3})
     }
     shot.zoom=.552
    }else shot.zoom=1.2
    await page.setViewportSize(hero?{width:1080,height:792}:{width:1080,height:576})
    await page.evaluate(row=>window.replay(row),shot)
    await page.evaluate(bareStage)
    const src=await page.screenshot({path:folder+'/art-'+i+'.png'})
    await sharp(src).resize(hero?386:220).webp({quality:hero?69:43}).toFile('server/src/main/resources/static/arcade/rush-'+(hero?'cover':i)+'.webp')
   }
   if(errors.length)throw Error(errors.join('\\n'))
   return
  }
  if(bench){
   const network=await page.context().newCDPSession(page)
   await network.send('Network.enable')
   await network.send('Network.emulateNetworkConditions',{offline:false,downloadThroughput:1250000,uploadThroughput:1250000,latency:100})
  }
  for(const row of JSON.parse(fs.readFileSync(folder+'/frames.json'))){
   if(process.env.RUSH_ONLY&&!row.name.startsWith('rush-'))continue
   if(bench){
    if(!row.name.endsWith('-group'))continue
    const cold=await page.evaluate(row=>window.replay(row),row)
    const warm=await page.evaluate(row=>window.replay(row),row)
    const high=await page.evaluate(()=>window.benchmark(false))
    const low=await page.evaluate(()=>window.benchmark(true))
    console.log(JSON.stringify({name:row.name,cold,warm,high,low}))
    continue
   }
   await page.evaluate(row=>window.replay(row),row)
   await page.screenshot({path:folder+'/web/'+row.name+'.png'})
   if(row.name==='orbit-station0'&&await page.locator('#deckGrid canvas').count()){
    await page.click('#deckGrid')
    await page.waitForSelector('#stationMap.large')
    await page.screenshot({path:folder+'/web/orbit-map.png'})
    await page.keyboard.press('g')
    await page.waitForSelector('#stationMap.large',{state:'detached'})
   }
   if(process.env.CHECK_CHASE&&(row.name==='orbit-station0'||row.name==='hop-charge')){
    const orbit=row.name.startsWith('orbit')
    const camera=()=>page.evaluate(()=>window.testCamera())
    const start=await camera()
    if(!orbit){
     await page.keyboard.press('v')
     if(!start.iso||await page.locator('#viewMode').isVisible()||(await camera()).yaw!==0)throw Error('Hop must stay isometric')
     console.log('PASS Hop locked isometric')
     continue
    }
    if(!start.third||!start.perspective)throw Error('Expected third person')
    await page.keyboard.press('v')
    if((await camera()).third)throw Error('Overhead toggle')
    await page.click('#viewMode')
    const button=orbit?'left':'right'
    await page.mouse.move(799,433)
    await page.mouse.down({button})
    await page.mouse.move(963,459,{steps:4})
    await page.mouse.up({button})
    if(Math.abs((await camera()).yaw-start.yaw)<.3)throw Error('Cannot rotate')
    await page.screenshot({path:folder+'/web/'+(orbit?'orbit':'hop')+'-look.png'})
    console.log('PASS toggle and drag',row.name)
   }
   if(process.env.MATCH_CAMERA&&row.name.startsWith('rush-')){
    await page.evaluate(row=>window.replay(row),{...row,locked:true})
    await page.screenshot({path:folder+'/web/'+row.name+'-locked.png'})
   }
   console.log(row.name)
  }
  if(errors.length)throw Error(errors.join('\n'))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
