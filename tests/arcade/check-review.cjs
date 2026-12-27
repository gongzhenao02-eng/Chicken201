// Decode every review link, including the two optional slow replay views.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
const {execFileSync}=require('node:child_process'),{pathToFileURL}=require('node:url'),path=require('node:path')
const root=process.env.ARCADE_REVIEW_ROOT||'build/interiors'
async function main(){
 const errors=[],files=JSON.parse(fs.readFileSync(root+'/review-files.json'))
 const expected={'highlights.mp4':files.includes('hop/waves.mp4')?1352:1232,'hop/waves.mp4':402,'orbit/flyover.mp4':480,'orbit/interiors.mp4':600,'orbit/detail.mp4':318,'hop/detail.mp4':381,'hop/landing-slow.mp4':237,'orbit/after/ship.mp4':480}
 const routes=files.includes('orbit/passages.mp4')
 if(routes){
  expected['highlights.mp4']=1800
  expected['orbit/passages.mp4']=JSON.parse(fs.readFileSync(root+'/orbit/after/passages/chapters.json')).reduce((n,r)=>n+3*r.ticks,0)
 }
 if(!process.argv.includes('--ui'))for(const f of files.filter(x=>x.endsWith('.mp4'))){
  const stats=execFileSync(process.env.FFMPEG,['-v','error','-xerror','-i',root+'/'+f,'-progress','pipe:1','-nostats','-f','null','-'],{windowsHide:true,encoding:'utf8'})
  const n=Number([...stats.matchAll(/frame=(\d+)/g)].at(-1)[1])
  console.log(f,n)
  assert.equal(n,expected[f]|| (f.startsWith('hop/')?1290:1122))
 }
 const browser=await chromium.launch({executablePath:process.env.REVIEW_BROWSER||process.env.CHROME})
 try{
  const page=await browser.newPage({viewport:{width:1320,height:920}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(path.resolve(root,'arcade-review.html')).href)
  await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0))
  await page.screenshot({path:root+'/index.jpg'})
  const videos=await page.evaluate(()=>Array.from(document.querySelectorAll('video'),v=>[v.duration,v.canPlayType('video/mp4; codecs="avc1.4D401E"')]))
  if(videos[0][1]){
   for(const id of ['orbit','hop']){
    const controls=page.locator('#'+id+' .links a')
    for(let k=0;k<await controls.count();k++){
     await controls.nth(k).click()
     await page.waitForFunction(id=>{const v=document.querySelector('#'+id+' video'); return v.readyState>=2&&v.currentTime>.05&&v.duration>2},id)
    }
    await page.locator('#'+id+' .chapters button').last().click()
    await page.waitForFunction(id=>document.querySelector('#'+id+' video').currentTime>11,id)
   }
   if(routes){
    const controls=page.locator('#routes button')
    assert.equal(await controls.count(),7)
    for(const button of await controls.all()){
     const offset=Number(await button.getAttribute('data-at'))
     await button.click()
     await page.waitForFunction(t=>{
      const player=document.querySelector('#routes video')
      return player.readyState>=2&&player.currentTime>=t&&player.currentTime<t+1&&!player.paused
     },offset)
    }
    await page.locator('#routes').screenshot({path:root+'/routes.jpg'})
   }
  }
  const tested=await page.evaluate(async()=>{
   for(const v of document.querySelectorAll('video'))v.pause()
   const all=[...document.querySelectorAll('#deck g,#devices button')]
   for(const el of all){
    el.onclick()
    await Promise.all([...document.images].map(i=>i.decode()))
   }
   return all.length
  })
  assert.equal(tested,routes?41:39)
  if(routes)await page.locator('#devices').screenshot({path:root+'/devices.jpg'})
  await page.locator('#deck g').nth(2).click()
  await page.locator('#deck').screenshot({path:root+'/gallery.jpg'})
  await page.setViewportSize({width:390,height:844})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow')
  assert.deepEqual(errors,[])
  console.log('PASS desktop and phone widths, media pairs',tested,'decoder',videos)
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
