// Render snapshots through the bundled Stage and production HUD at a fixed timestep.
const {chromium}=require('playwright'),fs=require('node:fs'),{spawn}=require('node:child_process')
const {once}=require('node:events'),assert=require('node:assert/strict')
const tour=process.env.SHIP_TOUR==='1'
const dir=process.env.ARCADE_CAPTURE,origin=process.env.ARCADE_URL,game=process.env.ARCADE_GAME||'hop'
;(async()=>{
 const web=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-gpu','--use-angle=d3d11']})
 const errors=[]
 let encoder
 try{
  const page=await web.newPage({viewport:tour?{width:1600,height:900}:{width:1152,height:648}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/arcade/app.js',async route=>{
   const r=await route.fetch()
   await route.fulfill({response:r,body:await r.text()+`
window.prepare=async()=>{
 const {Stage}=await import('./scene.js')
 stage=new Stage($('world'),$('tags'))
 await stage.loadPresets?.()
 pack=await install(games.find(g=>g.id==='${game}'),new AbortController().signal)
 $('home').hidden=true;$('play').hidden=false
}
window.tour=(s,i,n)=>{
 if(i===0&&n===0){
  stage.draw(pack,s,1/60,1,input)
  stage.world.fog=null
  for(const el of $('play').children)if(el!==$('world')&&!el.contains($('world')))el.hidden=true
  $('tags').hidden=true
  $('world').style.visibility='visible'
 }
 const cam=stage.camera,phase=(i*3+n)/479,u=phase*phase*(3-2*phase)
 const theta=-.77+u*1.84,r=94-54*u
 cam.fov=47
 cam.position.set(r*Math.sin(theta),74-47*u,r*Math.cos(theta))
 cam.lookAt(0,0,3+u*6)
 cam.updateProjectionMatrix()
 stage.r.render(stage.world,cam)
}
window.take=(s,i,n)=>{
 if(n===0){
  if(s.tick===1)stage.clear()
  update(s)
 }
 stage.draw(pack,s,1/60,1+(i+n/3)/20,input)
}`})
  })
  await page.goto(origin+'/arcade/index.html')
  await page.waitForSelector('#card-'+game,{timeout:10000})
  await page.evaluate(()=>window.prepare())
  const trace=JSON.parse(fs.readFileSync(dir+'/trace.json'))
  const rows=tour?Array(160).fill(trace[0]):trace
  encoder=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','60','-i','-','-an','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','6','-crf','17','-preset','veryfast','-movflags','+faststart',dir+(tour?'/ship.mp4':'/gameplay.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  const session=await page.context().newCDPSession(page)
  await page.evaluate(rows=>window.sequence=rows,rows)
  for(let i=0;i<rows.length;i++){
   for(let n=0;n<3;n++){
    await page.evaluate(([i,n,tour])=>(tour?window.tour:window.take)(window.sequence[i],i,n),[i,n,tour])
    if(tour&&n===0&&[0,67,105,151].includes(i))await page.screenshot({path:dir+'/web/ship-'+i+'.png'})
    const {data}=await session.send('Page.captureScreenshot',{format:'jpeg',quality:93,optimizeForSpeed:true})
    if(!encoder.stdin.write(Buffer.from(data,'base64')))await once(encoder.stdin,'drain')
   }
   if(i%100===0)console.log(game,i,'of',rows.length)
   assert.deepEqual(errors,[])
  }
  encoder.stdin.end()
  assert.equal((await done)[0],0);console.log(rows.length*3,'frames')
 }finally{if(encoder&&encoder.exitCode===null)encoder.kill();await web.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
