// Uses only the rendered controls and counters. WebGL can be several hundred
// milliseconds behind on a software renderer. Schedule each swing in the page
// and verify the outcome independently of the exact judging window.
async function play(p,id){
 const assert=require('node:assert/strict');
 const volley=id==='volley',hoops=id==='hoops';
 assert(volley||hoops||id==='flight');
 const sel=volley?'#rally111':'#drills111[data-id="'+id+'"]';
 const root=p.locator(sel);
 const phase=state=>p.locator(sel+'[data-phase="'+state+'"]').waitFor({state:'visible',timeout:30000});
 const moves=volley?[0,4,-7,9,-11,8]:[0,0,0];
 const times=volley?[1240,1190,1100,1020,940,860]:[468,762,473];
 await phase('ready');
 if(volley||hoops){
  for(let n=0;n<times.length;n++){
   if(volley&&n){
    await root.locator('[data-rally=go]').click();
    await phase('ready');
   }
   const started=await root.evaluate((host,{volley,delta,delay})=>{
    const btn=key=>host.shadowRoot.querySelector(volley?'[data-rally="'+key+'"]':'[data-drill="'+key+'"]');
    const go=btn('go');
    for(let i=0;i<Math.abs(delta);i++)btn(delta<0?'left':'right').click();
    const dist=el=>host.shadowRoot.querySelector(el).innerText.match(/\d+[.]\d+/)?.[0];
    if(volley&&dist('.goal')!==dist('.aim'))throw Error('Aim failed');
    go.click();
    const mode=host.dataset.phase;
    // A late release must never trigger a second toss or a replay.
    return new Promise(done=>setTimeout(()=>{
     if(host.isConnected&&host.dataset.phase===mode)go.click();
     done(mode);
    },delay));
   },{volley,delta:moves[n],delay:times[n]});
   assert.equal(started,volley?'toss':'aim');
   await phase(n===times.length-1?'complete':'result');
   assert.equal(await root.locator(volley?'.steps .saved,.steps .fault':'.scores i.good,.scores i.miss').count(),n+1);
  }
 }else{
  // Observe the public cue as soon as it is drawn. If an entire frame was
  // skipped, the game's Watch Again button can demonstrate the pattern again.
  let order=[];
  for(let trial=0;trial<3&&order.length<4;trial++){
   order=await root.evaluate(host=>{
    const shadow=host.shadowRoot;
    return new Promise((resolve,reject)=>{
     const seen=[];
     const timer=setTimeout(()=>{obs.disconnect();reject(Error('Pattern did not finish'));},25000);
     const obs=new MutationObserver(()=>{
      const hot=shadow.querySelector('.court button.hot')?.dataset.drill;
      if(hot&&!seen.includes(hot))seen.push(hot);
      if(host.dataset.phase==='recall'){
       obs.disconnect();clearTimeout(timer);resolve(seen);
      }
     });
     obs.observe(shadow.querySelector('.court'),{attributes:true,subtree:true,attributeFilter:['class']});
     obs.observe(host,{attributes:true,attributeFilter:['data-phase']});
     shadow.querySelector('[data-drill=go]').click();
    });
   });
   await phase('recall');
  }
  assert(order.length>=1,'No corner was shown');
  for(const key of ['1','2','3','4'])if(!order.includes(key))order.push(key);
  for(const key of order)await root.locator('[data-drill="'+key+'"]').click();
  assert.equal(await root.locator('.scores i.good,.scores i.miss').count(),4);
 }
 await phase('complete');
 const value=await root.locator(volley?'.stats span':'.stats b').innerText();
 const m=value.match(/^(\d+)\s*\/\s*(\d+)$/);
 assert(m&&+m[2]===(volley?600:hoops?300:400)&&+m[1]<=+m[2],id+' invalid score '+value);
 assert(await root.locator(volley?'[data-rally=exit]':'[data-drill=exit]').isEnabled());
 console.log('PASS',id,'complete using visible inputs',value);
 return +m[1];
}

const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({offline:true,locale:'zh-CN',viewport:{width:840,height:635}});
 const errors=[];
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message);});
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,270));errors.push(m.text());}});
 p.setDefaultTimeout(45000);
 const shot=async n=>{
  if(process.env.DKU_SCREENSHOTS)await p.screenshot({path:path.resolve(process.env.DKU_SCREENSHOTS,n+'.png')});
 };
 const journal=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
 const click=id=>p.locator('#field111 [data-field='+id+']').click();
 const hud=p.locator('#hud111');
 const world=async k=>{await p.locator('#world').focus();await p.keyboard.press('Key'+k);};
 const map=async()=>{await world('M');await p.locator('#field111[data-mode=map]').waitFor();};
 const enter=async id=>{
  await map();await click(id);await hud.waitFor();
  assert.equal((await journal()).scene,'sports-complex');
 };
 try{
  await p.addInitScript(()=>localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'})));
  await p.goto(pathToFileURL(path.resolve(process.argv[2],'index.html')).href);
  await p.locator('button[data-lang=en]').click();
  await p.locator('.launcher [data-launch=map]').click();
  await p.locator('.os-tabs').getByText('Wayfinding',{exact:true}).click();
  await p.frameLocator('.os-content iframe:not([inert])').locator('a[href="#tours"]').click();
  await p.locator('[data-semantic=field111]').first().click();
  await hud.waitFor();
  console.log('PASS entry 1F');
  await map();
  const screen=p.locator('#field111');
  assert.doesNotMatch(await screen.innerText(),/Lane Nine|第九|[\u4e00-\u9fff]{3}/u);
  await click('language');await screen.getByText('综合体育馆',{exact:true}).waitFor();
  await shot('guide-cn');
  await click('language');await screen.getByText('DKU Sports Complex',{exact:true}).waitFor();
  await click('stairs2');await hud.waitFor();await world('Q');await screen.waitFor();
  assert.match(await hud.innerText(),/2F/);
  await click('stairs3');await hud.waitFor();await world('Q');await screen.waitFor();
  assert.match(await hud.innerText(),/3F/);
  await click('line');await hud.waitFor();assert.match(await hud.innerText(),/4F/);
  assert((await journal()).progress.includes('fieldLevel111/4'));
  console.log('PASS bilingual guide, 2F, 3F, 4F transfers via Q');
  const scores=[];
  for(const [i,id] of ['volley','hoops','flight'].entries()){
   await enter(id);await world('Q');await p.locator('#field111[data-mode=talk]').waitFor();
   assert.match(await screen.innerText(),[/Ivy Park/,/Miles Shaw/,/Nora Wells/][i]);
   if(i===0){await click('language');await screen.getByText('六球挑战',{exact:false}).waitFor();await click('language');}
   await click('start');await p.locator('#field111[data-mode=game]').waitFor();
   await shot(id+'-drill');
   scores.push(await play(p,id));await p.keyboard.press('Escape');
   await p.locator('#field111[data-mode=talk] aside').waitFor();
   await click('close');await hud.waitFor();
  }
  const record='field111/'+scores.join('/')+'/7/0';
  assert((await journal()).progress.includes(record));
  await enter('pool');await map();assert.match(await screen.innerText(),/brass lines/);
  await click('close');await hud.waitFor();
  // Place the existing journal near a specific panel. The real masks and
  // route from the pool deck are checked by field111.mjs. Never set flags.
  const k=require('../../../dku-online/native/pack/campus.json').meterScale;
  await p.addInitScript(()=>{
   const seed=sessionStorage.getItem('field111-position');
   if(!seed)return;
   sessionStorage.removeItem('field111-position');
   const {x,z,k}=JSON.parse(seed);
    const id='dku.native.v2.guest';const j=JSON.parse(localStorage.getItem(id));
    j.x=x*k;j.y=z*k;localStorage.setItem(id,JSON.stringify(j));
  });
  async function resumeAt(x,z){
   await p.evaluate(pt=>sessionStorage.setItem('field111-position',JSON.stringify(pt)),{x,z,k});
   await p.reload();
   // A normal launch now opens DKU OS. Continue the restored save without
   // invoking the tour link again, since that link moves the player to 1F.
   await p.locator('.welcome112 [data-lang=en],#tablet.raised .put-away').first().waitFor();
   const en=p.locator('.welcome112 [data-lang=en]');
   if(await en.isVisible())await en.click();
   await p.locator('#tablet.raised .put-away').click();
   await hud.waitFor();
   assert.equal((await journal()).scene,'sports-complex');
  }
  await resumeAt(181.5,35.35);
  await hud.getByText(/brass inlay/).waitFor();
  await world('Q');await hud.getByText(/Lane Nine/).waitFor();
  assert((await journal()).progress.includes('fieldLevel111/5'));
  console.log('PASS unobtrusive physical seam with all scores saved');
  await shot('secret');
  await world('Q');await hud.getByText(/brass inlay/).waitFor();
  await world('Q');await hud.getByText(/Lane Nine/).waitFor();
  await resumeAt(186.2,35.35);
  await hud.getByText(/Read the note/).waitFor();
  await world('Q');await screen.getByText(/Lights on Wednesday/).waitFor();
  assert((await journal()).progress.includes(record.slice(0,-1)+'1'));
  await click('language');await screen.getByText(/周三留灯/).waitFor();
  await shot('letter-cn');await click('back');await hud.waitFor();
  await map();await click('exit');await hud.waitFor({state:'hidden'});
  assert.equal((await journal()).scene,'campus');assert(!(await journal()).progress.some(v=>v.startsWith('fieldLevel111/')));
  assert.deepEqual(errors,[]);
  console.log('PASS saved note, two-way concealed door, restored interior, returned to campus, no console errors');
 }catch(err){
  console.error((await p.locator('body').innerText()).slice(-590));await shot('failed-field');throw err;
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
