// CHROME=/path/to/chromium node tests/native/v87/portable-doors105.cjs /path/to/extracted-portable
// Only seed a normal guest save. All crossings use release controls in the offline build.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const campus=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../../dku-online/native/pack/campus.json')));
const outer=pathToFileURL(path.resolve(process.argv[2],'index.html')).href;
async function exercise(browser,a,no,theme,touch){
  const door=campus.doors.find(d=>d.no===no);
  const ctx=await browser.newContext({offline:true,locale:'zh-CN',reducedMotion:'reduce',hasTouch:touch,
    viewport:touch?{width:588,height:455}:{width:824,height:532}});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message.slice(0,198)));
  p.setDefaultTimeout(150000);
  try{
    await p.addInitScript(({x,y})=>{
      localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'}));
      if(location.pathname.endsWith('/native/index.html')){
        const guest={version:2,owner:'guest',scene:'campus',x,y,last:'',avatar:'01-qinghe',lang:'zh',
          sky:0,zoom:1,view:4,quiet:true,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
        localStorage.setItem('dku.native.v2.guest',JSON.stringify(guest));
      }
    },door.outside);
    const primary=p.locator('#door103'),secondary=p.locator('#lobby105');
    const key=async code=>{await p.locator('#world').focus();await p.keyboard.press(code);};
    const press=loc=>touch?loc.tap():loc.click();
    const saved=async scene=>{
      await p.waitForFunction(args=>{
        const j=JSON.parse(localStorage.getItem('dku.native.v2.guest')||'{}');
        return j.scene===args.scene&&j.last===args.id;
      },{scene,id:door.id});
      if(scene==='campus'){
        const pos=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
        assert(Math.hypot(pos.x-door.outside.x,pos.y-door.outside.y)<.01,'exit used another door');
      }
    };
    async function approach(){
      await secondary.waitFor();await primary.waitFor();
      assert((await primary.innerText()).includes(a+' '),await primary.innerText());
      assert.match(await secondary.innerText(),/公共大厅/);
      const boxes=await p.evaluate(()=>['door103','lobby105'].map(id=>{
        const el=document.getElementById(id),{left,top,right,bottom,width,height}=el.getBoundingClientRect();
        return {top,bottom,width,height,inside:left>=0&&right<=innerWidth&&top>=0&&bottom<=innerHeight,
          hit:el.contains(document.elementFromPoint(left+width/2,top+height/2))};
      }));
      assert(boxes.every(r=>r.inside&&r.hit&&r.height>=43),JSON.stringify(boxes));
      assert(boxes[0].bottom<=boxes[1].top,JSON.stringify(boxes));
    }
    await p.goto(outer);await p.locator('button[data-lang]').first().click();
    await p.locator('dialog [data-semantic=start]').click();
    await approach();console.log('PASS',a,'front prompt, primary and commons buttons unobstructed');
    await press(secondary);await saved(door.scene);
    await primary.waitFor();assert(await secondary.isHidden());
    await press(primary);await saved('campus');await approach();
    console.log('PASS',a,'commons round trip');
    if(touch)await press(primary);else await key('Shift+KeyQ');
    await saved(theme);
    assert(await primary.isHidden()&&await secondary.isHidden());
    const panel=a==='F'?p.locator('#beyond94 section'):p.locator('dialog #r101');
    if(a==='F'){
      await p.locator('#beyond94 nav button').first().waitFor();
      await press(p.locator('#beyond94 nav button').first());
    }else{
      await p.locator('#r101-hud [data-dorm=menu]').waitFor();await key('KeyM');
    }
    await panel.locator('[data-relay=log]').waitFor();
    await press(panel.getByRole('button',{name:'回到校园',exact:true}));
    await saved('campus');await approach();
    assert.deepEqual(errors,[]);
    console.log('PASS',a,'themed entry, quest log available, return to same front door');
  }catch(error){
    console.error('Door',no,a,errors,await p.evaluate(()=>({
      scene:JSON.parse(localStorage.getItem('dku.native.v2.guest')||'{}').scene,
      prompt:document.getElementById('door103')?.textContent,dialog:document.querySelector('dialog[open]')?.dataset.page
    })).catch(()=>null));
    throw error;
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME,headless:true,
    args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  try{
    if(!process.argv[3]||process.argv[3]==='A')await exercise(browser,'A',47,'residence-15a-102',false);
    if(!process.argv[3]||process.argv[3]==='F')await exercise(browser,'F',42,'gallery-15f',true);
  }finally{await browser.close();}
})().catch(e=>{console.error(e.stack.slice(0,730));process.exitCode=1;});
