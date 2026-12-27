// On-deck inspection. Two running clients, same eyeline and lens, hidden QA actor.
// Optional --film creates a silent split-screen tour of selected cabins.
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const {once}=require('node:events'),{spawn}=require('node:child_process'),{chromium}=require('playwright')
const root=process.env.ARCADE_REVIEW_ROOT||'build/interiors'
const versions=['before','after'],urls=[process.env.OLD_URL,process.env.ARCADE_URL]
const shots=[
 [-1.52,1.09,-3.52,-3.64],[.4,.9,2.94,-2.53],[-1.51,.65,-1.58,-2.42,1.05],[-.47,1.2,-2.27,-2.97,1.36],
 [.76,.37,-2.74,-2.52],[.61,-1.42,2.83,1.82,1.35],[.2,1.7,2.86,-2.57],[-1.69,-1.71,-3.16,1.47,1.22],
 [.58,-1.69,-3.6,0,1.4],[.63,.23,-2.8,-2.37,.85],[-1.43,.2,0,-3.1],[1.9,.2,-2.68,2.55,1.5],
 [.12,-1.24,-2.51,-2.37,1.38],[1.57,-.12,0,3.5,1.3],[1.42,-.83,2.07,2.24],[1.83,-.58,0,3.37,1.5],
 [.7,1.24,-2.73,-2.34],[-.25,-1.3,-2.4,2.3,1.31],[.4,.28,-2.77,-2.41],[.14,-1.39,2.35,2.27],
 [.5,.83,2.45,-2.5],[-.7,-1.22,-2.42,2.42,.74],[-.53,-1.8,-2.15,1.66,1.12],[.2,-1.36,-2.8,2.49],
 [-.3,1,2.55,-2.44],[0,-1.81,0,2.65],[.37,.61,-2.45,-2.55],[.11,1,2.51,-2.55,1.42],
 [1.23,1.9,-3.57,0,1.25],[.9,1,-2.69,-2.5],[1.11,2.51,2.2,-1.33,1.28]
]
const tidal=process.argv.includes('--tidal')
// Four workstations moved to a different wall. Face the same equipment
// on both builds, keeping the height, focal length and dolly speed matched.
const moved={
 4:[.73,.986,2.71,-2.17,1.3],6:[.686,5.146,3,1.73,1.1],
 9:[.217,4.433,-3.29,2.25,.877],16:[.4,1.397,-2.805,-1.39,1.188]
}
const extension=[
 [9,[-.92,-18.71,1.21,-23.75,1.04],'机库北翼 · 运载器'],
 [9,[1.27,-13.86,4.96,-15.5,1.2],'转运区 · 检修架'],
 [8,[.05,-6.16,-3.17,-8.06,1.23],'气闸 · 应急救生舱'],
 [10,[-7.14,.237,-8.79,-1.96,1.219],'舰桥 · 星球推演台']
]
const selected=tidal?[10,2,3,4,6,30,13,15]:[10,2,3,7,6,23,13,15]
const width=960,height=540,fps=30,duration=2.5
async function client(browser,version,origin,errors){
 const page=await browser.newPage({viewport:{width,height}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.route('**/arcade/app.js',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:await response.text()+`
window.prepare=async s=>{
 const {Stage}=await import('./scene.js')
 stage=new Stage($('world'),$('tags'))
 pack=await install(games.find(g=>g.id==='orbit'),new AbortController().signal)
 $('home').hidden=true;$('play').hidden=false
 const me=s.players.find(p=>p.id===s.uid)
 s.players=[me]
 let last=-1
 window.bay=([i,shot,t])=>{
  const [x,z]=pack.scenes[0].cells[i]
  const [u,v,a,b,h=1.1]=shot
  const key=i+':'+u+':'+v
  if(key!==last){
   // Prime the normal local lights, fog, retractable terminals and shadow pass.
   stage.clear()
   me.x=x+u;me.z=z+v
   stage.draw(pack,s,1/60,1,input)
   for(const actor of stage.actors.values())actor.root.visible=false
   last=key
  }
  const cam=stage.camera,len=Math.hypot(a-u,b-v)
  cam.fov=55
  cam.position.set(x+u+t*((a-u)*.14+(v-b)*.49/len),1.78-.13*t,z+v+t*((b-v)*.14+(a-u)*.49/len))
  cam.lookAt(x+a,h,z+b);cam.updateProjectionMatrix()
  stage.r.render(stage.world,cam)
  return stage.r.domElement.toDataURL('image/jpeg',.96).split(',')[1]
 }
 return pack.scenes[0].cells
}`})
 })
 await page.goto(origin+'/arcade/index.html')
 await page.waitForSelector('#card-orbit',{timeout:10000})
 const snap=JSON.parse(fs.readFileSync(root+'/orbit/'+version+'/trace.json'))[0]
 const cells=await page.evaluate(s=>window.prepare(s),snap)
 return {cells,async capture(i,t,override){
  const shot=override||(tidal&&version==='after'&&moved[i])||shots[i]
  const data=await page.evaluate(x=>window.bay(x),[i,shot,t])
  return Buffer.from(data,'base64')
 }}
}
async function label(i,name){
 return sharp(Buffer.from(`<svg width="1920" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#0c1524"/>
 <g fill="#d1def6" font-size="28" font-family="Microsoft YaHei, sans-serif">
 <text x="38" y="51">旧版　/　${name}</text><text x="998" y="51" fill="#6ff1d2">新版　/　${name}</text>
 <text x="1876" y="50" text-anchor="end" fill="#bdcbea" font-family="Arial" font-size="21" letter-spacing="4">DKU　•　DECK　${String(i+1).padStart(2,'0')}</text></g></svg>`)).png().toBuffer()
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--enable-gpu','--use-angle=d3d11']})
 const errors=[]
 let encoder
 try{
  if(process.argv.includes('--annex')){
   const clientAfter=await client(browser,'after',urls[1],errors)
   encoder=spawn(process.env.FFMPEG,['-y','-v','error','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','pipe:0','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-an','-c:v','libx264','-threads','5','-crf','16','-preset','veryfast','-movflags','+faststart',root+'/orbit/annex.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
   const done=once(encoder,'exit')
   for(const index of [2,3,0,1]){
    const [i,view,title]=extension[index]
    for(let k=0;k<112;k++){
     const t=k/111
     if(!encoder.stdin.write(await clientAfter.capture(i,t*t*(3-2*t),view)))await once(encoder.stdin,'drain')
    }
    assert.deepEqual(errors,[])
    console.log(title)
   }
   encoder.stdin.end()
   assert.equal((await done)[0],0)
   return
  }
  const clients=await Promise.all(versions.map((v,i)=>client(browser,v,urls[i],errors)))
  const cells=clients[1].cells
  assert.deepEqual(cells.map(x=>x.slice(0,2)),clients[0].cells.map(x=>x.slice(0,2)))
  assert.equal(cells.length,shots.length)
  const pairs=async(i,t)=>Promise.all(clients.map(c=>c.capture(i,t)))
  const review=root+'/orbit/'
  for(let i=0;i<cells.length;i++){
   const images=await pairs(i,.48)
   for(let k=0;k<2;k++){
    const meta=await sharp(images[k]).metadata()
    assert.equal(meta.width,width);assert.equal(meta.height,height)
    fs.writeFileSync(review+versions[k]+'/web/bay-'+i+'.jpg',images[k])
   }
   assert.deepEqual(errors,[])
  }
  if(tidal)for(const [k,[id,view]] of extension.entries())
   fs.writeFileSync(review+'after/web/annex-'+k+'.jpg',await clients[1].capture(id,.48,view))
  const pair=async(i,t,bar)=>sharp({create:{width:1920,height:620,channels:3,background:'#000'}}).composite([{input:bar,left:0,top:0},...(await pairs(i,t)).map((input,k)=>({input,left:k*width,top:80}))]).jpeg({quality:94}).toBuffer()
  for(const [name,ids] of [['interiors',[2,3,6]],['engines',[7,13,15]]]){
   const slides=[]
   for(const i of ids)slides.push({input:await pair(i,.48,await label(i,cells[i][2])),left:0,top:slides.length*620})
   await sharp({create:{width:1920,height:slides.length*620,channels:3,background:'#000'}}).composite(slides).jpeg({quality:94}).toFile(review+name+'.jpg')
  }
  console.log('31 x 2 paired views')
  if(!process.argv.includes('--film'))return
  encoder=spawn(process.env.FFMPEG,['-v','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','-','-an','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','6','-crf','17','-preset','veryfast','-movflags','+faststart',review+'interiors.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(encoder,'exit')
  for(const i of selected){
   const bar=await label(i,cells[i][2])
   for(let f=0;f<duration*fps;f++){
    const t=f/(duration*fps-1)
    if(!encoder.stdin.write(await pair(i,t,bar)))await once(encoder.stdin,'drain')
   }
   assert.deepEqual(errors,[])
   console.log(cells[i][2])
  }
  encoder.stdin.end();assert.equal((await done)[0],0)
 }finally{if(encoder&&encoder.exitCode===null)encoder.kill();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
