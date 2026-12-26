// Open the shipped offline game saved by the NPC in each lobby. Only the
// position is seeded between stops; every journal mutation comes from the UI.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const data=JSON.parse(fs.readFileSync('dku-online/native/pack/campus.json'));
const script=JSON.parse(fs.readFileSync('shared/gallery94/relay105.json'));
const url=pathToFileURL(path.resolve(process.argv[2],'index.html')).href;
(async()=>{
 const {plans,targetAt}=await import('../../../dku-online/src/native87/plans102.mjs');
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,
  args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 const capture=process.env.DKU_SCREENSHOTS;
 let journal={version:2,owner:'guest',scene:'campus',x:0,y:0,last:'',avatar:'01-qinghe',lang:'zh',
  sky:0,zoom:1,view:4,quiet:true,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
 try{
  for(const [i,c] of script.chapters.entries()){
   const a=c.letter;
   const ctx=await b.newContext({offline:true,viewport:i===3?{width:390,height:790}:{width:1000,height:690},locale:'zh-CN',reducedMotion:'reduce'});
   const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(60000);
   p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',a,e.message.slice(0,118))});
   let point=a==='F'?[3.65,80]:null;
   if(!point){
    const plan=plans[a],[x,z]=plan.points.talk,yaw=plan.spawn[2];
    for(let d=1.6;!point&&d>.72;d-=.1)for(const m of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6]){
     const u=x+d*Math.sin(yaw+.14*m),v=z-d*Math.cos(yaw+.14*m);
     if(plan.clear(u,v)&&targetAt(a,u,v,yaw)==='talk'){point=[u,v];break;}
    }
   }
   assert(point,a+' has a reachable interaction');
   const gate=data.doors.find(v=>v.no===[47,46,39,38,43,42,35,34][i]);
   Object.assign(journal,{scene:a==='F'?'gallery-15f':'residence-15'+a.toLowerCase()+'-102',
     last:gate.id,x:point[0]*data.meterScale,y:-point[1]*data.meterScale});
   await p.addInitScript(j=>{
    localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:false,quality:'low',mode:'neutral'}));
    if(location.pathname.endsWith('/native/index.html'))localStorage.setItem('dku.native.v2.guest',JSON.stringify(j));
   },journal);
   await p.goto(url);await p.locator('button[data-lang]').first().click();
   await p.locator('dialog [data-semantic=start]').click();
   const key=async k=>{await p.locator('#world').focus();await p.keyboard.press(k)};
   const target=p.locator(a==='F'?'#beyond94 .target':'#r101-hud [data-dorm=point]');
   await target.waitFor();
   console.log('Ready',a,(await target.innerText()).slice(0,30));
   await key('KeyQ');
   await p.locator(a==='F'?'[data-painter=relay]':'[data-story=relay105]').click();
   const ui=p.locator('#relay105'),act=id=>ui.locator('[data-relay="'+id+'"]').click();
   await ui.waitFor();
   assert((await ui.innerText()).includes(c.lines[0][0]),a);
   assert(await ui.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'overflow '+a);
   if(a==='A'||a==='F')await act('prop');
   if(a==='B'||a==='E')await act('listen');
   if(a==='C'||a==='G')await ui.locator('input[type=range]').fill('10');
   if(capture)await p.screenshot({path:path.join(capture,a+'.png')});
   await act('investigate');await act('pick-'+(c.correct+1)%3);
   assert((await ui.innerText()).includes(c.hint[0]));
   await act('pick-'+c.correct);
   assert((await ui.innerText()).includes(c.reply[0]));
   if(a==='H'){
    await act('screen');await act('ending-1');
    assert((await ui.innerText()).includes(script.endings[1].souvenir[0]));
    if(capture)await p.screenshot({path:path.join(capture,'finale.png')});
   }
   journal=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
   assert(journal.progress.includes('relay105/'+(i+1)+'/'+(a==='H'?2:0)));
   assert(!journal.progress.some(v=>v.startsWith('gallery94/')));
   if(a!=='H'){
    const next=script.chapters[i+1].letter;
    await act('travel');
    await p.waitForFunction(next=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).scene===(next==='F'?'gallery-15f':'residence-15'+next.toLowerCase()+'-102'),next);
   }
   assert.deepEqual(errors,[]);
   console.log('PASS',a,'Q, clue, deduction, save and handoff');
   await ctx.close();
  }
  console.log('PASS offline A-H relay with all live NPC controls, mobile D and independent F story.');
 }finally{await b.close();}
})().catch(e=>{console.error(e.stack?.slice(0,620));process.exitCode=1;});
