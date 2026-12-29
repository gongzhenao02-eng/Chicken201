// Standalone offline browser check of the sports directory. Use the real local
// controller, masks and CSS. The minimal host only supplies the dialog lifecycle.
const {chromium}=require('playwright');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../../dku-online');
const read=id=>readFileSync(path.join(root,id));
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:840,height:850},offline:true});
  const errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  p.setDefaultTimeout(8000);
  // All responses come from this checkout. No server or bundle required.
  await p.route('**/*',route=>{
   const url=new URL(route.request().url()),name=url.pathname.slice(1);
   if(url.host!=='court.test')return route.abort();
   if(!name)return route.fulfill({contentType:'text/html',body:
    '<meta charset="utf-8"><link rel="stylesheet" href="/native/style.css">'+
    '<dialog aria-labelledby="heading" data-page="field111"><header></header><article></article></dialog>'});
   if(!/^(?:native|src\/native87)\/[\w.-]+\.(?:css|mjs)$/.test(name))return route.abort();
   return route.fulfill({body:read(name),contentType:name.endsWith('css')?'text/css':'text/javascript'});
  });
  await p.goto('http://court.test/');
  await p.evaluate(async({data,grids})=>{
   const {Motion}=await import('/native/motion.mjs');
   const {installField}=await import('/src/native87/field111.mjs');
   const dialog=document.querySelector('dialog'),body=document.querySelector('article');
   const s=new Motion(data,Object.fromEntries(Object.entries(grids).map(([id,x])=>[id,Uint8Array.from(atob(x),c=>c.charCodeAt(0))])));
   const f=installField(s),j={lang:'en',progress:[]};
   const render=()=>{body.replaceChildren();f.render(body);if(!dialog.open)dialog.showModal();};
   s.prefs={bind:'Q'};
   f.bind({j,show:render,stop:()=>dialog.close(),arrive:()=>f.stamp(j),say:(cn,en)=>j.lang==='zh'?cn:en,
    clear(){},allowed:()=>true,steering:{orbit:{}},changeLanguage(){j.lang=j.lang==='zh'?'en':'zh';render();},
    toast(message){throw Error(message);}});
   window.openGuide=()=>{f.frame(true);document.querySelector('#hud111 [data-field=map]').click();};
   window.state=()=>[s.scene,f.level,s.x,s.y,...s.facing,j.progress.join('|')];
   window.interact=()=>f.interact();
   f.enter();window.openGuide();
  },{data:JSON.parse(read('native/pack/campus.json')),
     grids:Object.fromEntries(['sports-complex','campus'].map(id=>[id,read('native/pack/'+id+'.stand').toString('base64')]))});
  const click=id=>p.locator('#field111 [data-field="'+id+'"]').click();
  const plan=p.locator('.fc-plan'),canvas=plan.locator('canvas');
  const state=()=>p.evaluate(()=>window.state());
  const open=()=>p.evaluate(()=>window.openGuide());
  const start=await state();
  for(const width of [840,370]){
   if(width===370){
    await p.setViewportSize({width,height:760});await click('language');
    assert.match(await plan.innerText(),/中庭咖啡区/);
   }
   for(let n=1;n<=4;n++){
    await click('plan-'+n);
    assert.equal(await plan.getAttribute('data-floor'),String(n));
    assert.equal(await plan.locator('.fc-tabs [aria-pressed=true]').innerText(),n+'F');
    assert.equal(await plan.locator('[data-field^="zone-door:"]').count(),n===1?3:0);
    assert.equal(await plan.locator('[data-field="zone-stairs"]').count(),1);
    assert.doesNotMatch(await plan.innerText(),/Lane Nine|第九/);
    assert(await plan.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    assert(await canvas.evaluate(c=>c.getContext('2d').getImageData(0,0,1,1).data[3]===255));
    assert.deepEqual(await state(),start,'Floor preview must not move or save');
    if(process.env.DKU_SCREENSHOTS)await plan.screenshot({path:path.join(process.env.DKU_SCREENSHOTS,'gym-'+width+'-'+n+'.png')});
   }
  }
  await click('plan-1');
  await p.locator('[data-field="zone-pool"]').hover();
  assert.match(await p.locator('.fc-hint').innerText(),/步行约 \d+ m/);
  assert.deepEqual(await state(),start);
  // Select the centre of the pool. The controller must choose a dry spot.
  const box=await canvas.boundingBox();
  await canvas.click({position:{x:box.width*.26,y:box.height*.5}});
  const k=JSON.parse(read('native/pack/campus.json')).meterScale;
  assert(Math.abs((await state())[2]/k-147)<.01);
  for(const [n,dest] of [[2,'dance'],[3,'spin'],[4,'line'],[1,'changing']]){
   await open();await click('plan-'+n);await click('zone-'+dest);
   assert.equal((await state())[1],n);
  }
  await open();await click('stairs3');assert(await p.evaluate(()=>window.interact()));
  assert.equal(await plan.getAttribute('data-floor'),'3');
  await click('volley');assert(await p.evaluate(()=>window.interact()));
  assert.match(await p.locator('#field111').innerText(),/Ivy Park/);
  await click('guide');await click('exit');assert.equal((await state())[0],'campus');
  assert.deepEqual(errors,[]);
  console.log('PASS sports map in English and Chinese, mobile fit, 4 previews, route, pool, floor transfers, athlete and campus.');
 }finally{await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
