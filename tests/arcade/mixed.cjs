const {chromium}=require('playwright')
const {Peer,origin,until,delay}=require('./network.cjs')
const {spawn}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
;(async()=>{
 const full=process.argv.includes('--full')
 if(full)assert(['localhost','127.0.0.1','[::1]'].includes(new URL(origin).hostname))
 const a=await new Peer().auth(1),b=await new Peer().auth(2)
 const web=await chromium.launch({executablePath:process.env.CHROME||undefined,args:process.env.ARCADE_GPU?['--enable-gpu','--use-angle=d3d11']:['--enable-unsafe-swiftshader']})
 let native
 const game=process.env.ARCADE_GAME||'rush'
 const seats=full?16:game==='orbit'?5:2
 const extra=[]
 try{
  for(let i=3;i<=seats;i++){
   // Leave room for the two real clients to establish their own sessions.
   if(i===14)await delay(61500)
   const p=new Peer()
   await p.auth(i)
   extra.push(p)
  }
  const page=await web.newPage({viewport:{width:1440,height:900}})
  const webErrors=[]
  page.on('pageerror',e=>webErrors.push(e.message))
  page.setDefaultTimeout(18000)
  await page.goto(origin+'/arcade/')
  await page.click('#card-'+game+' .dark')
  await page.fill('[name=username]',a.username)
  await page.fill('[name=password]',a.password)
  await page.click('#submit')
  await page.waitForSelector('#settings')
  if(game==='rush'&&process.env.ARCADE_LEVEL){
   const level=process.env.ARCADE_LEVEL
   if(+level>=15)await page.click('#challengeSet')
   await page.locator('#courseArt button').nth(Number(level)).click()
   assert.equal(await page.inputValue('#level'),level)
  }
  if(game==='hop')await page.selectOption('#mode','2')
  await page.click('#settings button')
  await page.waitForSelector('#roomCode')
  const room=(await page.innerText('#roomCode')).match(/[a-f0-9]{12}/)[0]
  for(const p of extra){
    await p.join(game,room)
    p.send('ready')
  }
  const capture=process.env.ARCADE_CAPTURE||'build/arcade-review'
  const folder=path.resolve(capture,'godot')
  fs.mkdirSync(path.resolve(capture,'web'),{recursive:true})
  fs.mkdirSync(folder,{recursive:true})
  const gpu=process.env.ARCADE_GPU
  native=spawn(process.env.GODOT,['--path','arcade-godot',...(gpu?['--position','16000,16000']:['--headless']),'--','--arcade-test'],{windowsHide:true,env:{...process.env,ARCADE_USER:b.username,ARCADE_PASSWORD:b.password,DKU_ARCADE_URL:origin,ARCADE_ROOM:room,ARCADE_REVIEW:gpu?folder:''}})
  let output='',nativeErrors=''
  native.stdout.on('data',x=>{output+=x;console.log(String(x).trim())})
  native.stderr.on('data',x=>{nativeErrors+=String(x);console.error(String(x).slice(0,230))})
  await page.waitForFunction(()=>document.querySelector('#seats').textContent.includes('Rider 2 · 已准备'))
  await page.waitForFunction(n=>document.querySelector('#seats').childElementCount===n,seats)
  await page.click('#ready')
  await page.waitForSelector(game==='hop'?'#power:not([hidden]) #track':game==='orbit'?'#stationMap:not([hidden]) #deckGrid i':'#tags span')
  if(full){
   await until(()=>extra.every(p=>p.snap.phase==='play'&&p.snap.players.length===16))
   await page.waitForFunction(()=>document.querySelector('#stage').textContent.includes('16 人'))
   if(game==='hop'){
    const ticks=extra[0].snap.center-1
    for(const p of extra)p.send('press')
    await page.keyboard.down('Space')
    await delay(ticks*50)
    await page.keyboard.up('Space')
    for(const p of extra)p.send('release')
    await delay(230)
   }else{
    for(const p of extra){
     const me=p.snap.players.find(r=>r.id===p.id)
     const norm=Math.max(1,Math.hypot(me.x,me.z))
     p.send('input',{x:me.x/norm,z:me.z/norm})
    }
    await page.keyboard.down('w')
    await delay(570)
    await page.keyboard.up('w')
   }
  }else await page.waitForTimeout(600)
  await page.screenshot({path:capture+'/web/mixed'+(game==='rush'?'':'-'+game)+'.png'})
  await until(()=>native.exitCode!=null,20000)
  assert.deepEqual(webErrors,[])
  assert.equal(native.exitCode,0)
  assert.doesNotMatch(nativeErrors,/SCRIPT ERROR|Parse Error/)
  assert.match(output,/PASS native delete/)
  if(full)assert.match(output,/received 16 players/)
  console.log('PASS Web ↔ Godot',game)
 }finally{if(native&&native.exitCode===null)native.kill();await Promise.all(extra.filter(p=>p.ws?.readyState===1).map(p=>p.leave()));await web.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
