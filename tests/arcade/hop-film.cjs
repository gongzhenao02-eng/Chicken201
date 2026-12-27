// Render snapshots through the bundled Stage and production HUD at a fixed timestep.
const {chromium}=require('playwright'),fs=require('node:fs'),{spawn}=require('node:child_process')
const {once}=require('node:events'),assert=require('node:assert/strict')
const dir=process.env.ARCADE_CAPTURE,origin=process.env.ARCADE_URL,game=process.env.ARCADE_GAME||'hop'
;(async()=>{
 const web=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-gpu','--use-angle=d3d11']})
 const errors=[]
 let encoder
 try{
  const page=await web.newPage({viewport:{width:1152,height:648}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.route('**/arcade/app.js',async route=>{
   const r=await route.fetch()
   await route.fulfill({response:r,body:await r.text()+`
window.prepare=async()=>{
 const {Stage}=await import('./scene.js')
 stage=new Stage($('world'),$('tags'))
 pack=await install(games.find(g=>g.id==='${game}'),new AbortController().signal)
 $('home').hidden=true;$('play').hidden=false
}
window.take=(rows,i)=>rows.flatMap((s,k)=>{
 if(s.tick===1)stage.clear()
 update(s)
 return Array.from({length:3},(_,n)=>{
  stage.draw(pack,s,1/60,1+(i+k+n/3)/20,input)
  return $('world').toDataURL('image/jpeg',.945).split(',')[1]
 })
})`})
  })
  await page.goto(origin+'/arcade/index.html')
  await page.waitForSelector('#card-'+game,{timeout:10000})
  await page.evaluate(()=>window.prepare())
  const rows=JSON.parse(fs.readFileSync(dir+'/trace.json'))
  encoder=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','60','-i','-','-an','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','6','-crf','17','-preset','veryfast','-movflags','+faststart',dir+'/gameplay.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  for(let i=0;i<rows.length;i+=4){
   const images=await page.evaluate(([c,i])=>window.take(c,i),[rows.slice(i,i+4),i])
   for(let img of images)if(!encoder.stdin.write(Buffer.from(img,'base64')))await once(encoder.stdin,'drain')
   assert.deepEqual(errors,[])
  }
  encoder.stdin.end()
  assert.equal((await done)[0],0);console.log(rows.length*3,'frames')
 }finally{if(encoder&&encoder.exitCode===null)encoder.kill();await web.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
