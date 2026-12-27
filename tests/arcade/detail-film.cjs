// Side-on QA lens on the SAME server ticks as hud-film.cjs. Advance each
// renderer at 60 Hz, write 30 fps without synthesizing any intermediate poses.
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const {once}=require('node:events'),{spawn}=require('node:child_process'),{chromium}=require('playwright')
const root=process.env.ARCADE_REVIEW_ROOT||'build/interiors'
const game=process.env.ARCADE_GAME||'hop',versions=['before','after']
const urls=[process.env.OLD_URL,process.env.ARCADE_URL]
const width=960,height=540
const waves=process.argv.includes('--waves')
const scenes=waves?[
 [0,32,90,'两批落地 · 十六人','wave'],
 [90,142,180,'落在蓄力队友头顶','crouch'],
 [180,232,270,'下方队友起跳','depart']
]:game==='hop'?[
 // Telephoto, oblique, then wide views of the whole group.
 [169,193,214,'单人落地','sole'],[169,214,250,'踩头与侧滑','slide'],
 [169,314,347,'四人同时落地','group'],[356,374,411,'十六人同台','full']
]:[[0,4,23,'头盔与服装','suit'],[0,23,67,'穿过舱门','run'],[0,85,128,'终端校准','task']]
async function client(browser,version,origin,errors){
 const page=await browser.newPage({viewport:{width,height}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.route('**/arcade/app.js',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+`
window.prepare=async trace=>{
 const {Stage}=await import('./scene.js')
 stage=new Stage($('world'),$('tags'))
 await stage.loadPresets?.()
 pack=await install(games.find(g=>g.id==='${game}'),new AbortController().signal)
 $('home').hidden=true;$('play').hidden=false
 window.step=([i,n,mode])=>{
  const s=trace[i]
  if(n===0){
   if(s.tick===1)stage.clear()
   update(s)
  }
  stage.draw(pack,s,1/60,1+(i+n/3)/20,input)
  if(!mode)return
  const player=stage.actors.get(s.uid).root.position
  if(s.game==='hop'){
   const cam=stage.iso
   const views={
    sole:[player.x,player.y+.46,player.z,2.8,2.1,8,1.45],
    slide:[6.22,1.92,0,4.6,2.05,8,4.68],
    group:[6.27,1.51,player.z,7.6,3.74,5,4.9],
    full:[player.x,1.63,player.z,5.4,5,9,6.48],
    wave:[8.68,1.81,0,3.5,4.61,9,6.51],
    crouch:[6.21,1.8,0,5,1.62,8,4.52],
    depart:[6.39,1.79,-1.64,7,2.22,6,4.91]
   }
   const [x,y,z,dx,dy,dz,span]=views[mode]
   cam.position.set(x+dx,y+dy,z+dz);cam.lookAt(x,y,z)
   cam.top=span/2;cam.bottom=-cam.top;cam.right=span*8/9;cam.left=-cam.right
   cam.updateProjectionMatrix();stage.r.render(stage.world,cam)
  }else{
   const cam=stage.camera
   // Swing to the side after passing the jamb. Otherwise the inspection
   // lens goes straight through the active medical console before it retracts.
   const k=Math.min(1,Math.max(0,(-player.z-3.7)/3.6)),angle=.37+k*k*(3-2*k)*.49
   const [x,y,z,h,fov]=mode==='suit'?[1.06,1.62,-2.19,1.41,34]:mode==='task'?[1.63,1.83,1.53,1.24,52]:[2.54*Math.sin(angle),1.41,-2.54*Math.cos(angle),.96,53]
   cam.fov=fov;cam.position.set(player.x+x,y,player.z+z)
   cam.lookAt(player.x,h,player.z)
   cam.updateProjectionMatrix();stage.r.render(stage.world,cam)
  }
  return stage.r.domElement.toDataURL('image/jpeg',.96).split(',')[1]
 }
}`})
 })
 await page.goto(origin+'/arcade/index.html')
 await page.waitForSelector('#card-'+game,{timeout:10000})
 const trace=JSON.parse(fs.readFileSync(root+'/'+game+'/'+version+(waves?'/waves':'')+'/trace.json'))
 await page.evaluate(s=>window.prepare(s),trace)
 return async (i,n,mode)=>{
  const data=await page.evaluate(x=>window.step(x),[i,n,mode])
  return data?Buffer.from(data,'base64'):null
 }
}
async function label(name){
 return sharp(Buffer.from(`<svg width="1920" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0c1524"/>
 <g fill="#d1def6" font-size="28" font-family="Microsoft YaHei, sans-serif">
 <text x="38" y="51">旧版　/　${name}</text><text x="998" y="51" fill="#6ff1d2">新版　/　${name}</text>
 <text x="1876" y="50" text-anchor="end" fill="#bdcbea" font-family="Arial" font-size="23" letter-spacing="3">0.5×　•　REPLAY</text></g></svg>`)).png().toBuffer()
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-gpu','--use-angle=d3d11']})
 const errors=[],film=process.argv.includes('--film')
 const path=root+'/'+game+'/'
 const key=waves?'/waves/controls.txt':'/controls.txt'
 assert.equal(fs.readFileSync(path+'before'+key,'utf8'),fs.readFileSync(path+'after'+key,'utf8'))
 let encoder,done
 try{
  const clients=await Promise.all(versions.map((v,i)=>client(browser,v,urls[i],errors)))
  if(film){
   encoder=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','-','-an','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','6','-crf','16','-preset','veryfast','-movflags','+faststart',path+(waves?'waves.mp4':'detail.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
   done=once(encoder,'exit')
  }
  let prev=-1
  for(const [from,start,end,title,mode] of scenes){
   const bar=await label(title)
   for(let i=prev<from?from:prev;i<end;i++)for(let n=0;n<3;n++){
    const still=n===1&&([start,end-1,Math.floor((start+end)/2)].includes(i)||(waves?[71,73,76,79,161,166,251,256]:[207,225,230,234,331,394]).includes(i))
    const take=still||film&&i>=start
    const images=await Promise.all(clients.map(f=>f(i,n,take?mode:null)))
    if(!take)continue
    assert.deepEqual(errors,[])
    const frame=await sharp({create:{width:1920,height:620,channels:3,background:'#000'}}).composite([{input:bar,left:0,top:0},...images.map((input,k)=>({input,left:k*width,top:80}))]).jpeg({quality:94}).toBuffer()
    if(still)fs.writeFileSync(path+mode+'-'+i+'.jpg',frame)
    if(film&&!encoder.stdin.write(frame))await once(encoder.stdin,'drain')
   }
   prev=end
   console.log(mode)
  }
  if(film){encoder.stdin.end();assert.equal((await done)[0],0)}
 }finally{if(encoder&&encoder.exitCode===null)encoder.kill();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
