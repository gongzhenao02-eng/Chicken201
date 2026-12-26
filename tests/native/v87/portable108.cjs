// CHROME=/path/to/chromium node tests/native/v87/portable108.cjs <extracted portable>
// Each fresh offline context receives the last real journal with only x/y
// changed. No injected game calls, unlocks, catalogue entries or quest flags.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.argv[2],'index.html')).href;
const {meterScale:k}=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../../dku-online/native/pack/campus.json')));
const entrance='door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3';
const scene='gallery-15f';
const places=[
  ['Stella',-9,68.15],['R09',2,62],['W06',-25.2,70.65],['W05',-25.2,64.35],
  ['frame',-55.6,67.5],['reply',-9,68.15]
];
let journal={version:2,owner:'guest',scene,x:0,y:0,last:entrance,avatar:'01-qinghe',
  lang:'zh',sky:0,zoom:1,view:4,quiet:true,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
async function visit(browser,i){
  const [name,x,z]=places[i],mobile=i===0;
  const ctx=await browser.newContext({offline:true,locale:'zh-CN',reducedMotion:'reduce',
    hasTouch:mobile,viewport:mobile?{width:390,height:790}:{width:930,height:590}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(90000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,340));});
  try{
    await p.addInitScript(j=>{
      localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'neutral'}));
      if(location.pathname.endsWith('/native/index.html'))
        localStorage.setItem('dku.native.v2.guest',JSON.stringify(j));
    },{...journal,x:x*k,y:-z*k});
    await p.goto(url);
    await p.locator('button[data-lang]').first().click();
    await p.locator('dialog [data-semantic=start]').click();
    const panel=p.locator('#beyond94 section'),target=p.locator('#beyond94 .target');
    const button=id=>panel.locator('[data-stella="'+id+'"]');
    const press=async code=>{await p.locator('#world').focus();await p.keyboard.press(code);};
    const talk=async()=>{await target.waitFor();await press('KeyQ');await panel.waitFor();};
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
    const checkPage=async (kind,n)=>{
      assert.equal(await panel.getAttribute('data-scene'),'stella-'+kind);
      assert.equal(await panel.getAttribute('data-page'),String(n));
      assert((await panel.locator('p.lines').innerText()).length>8);
      assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'horizontal overflow '+name+' '+n);
    };
    const marks=j=>j.progress.filter(v=>v.startsWith('stella108/'));
    await talk();
    if(i===0){
      await checkPage('read',1);
      await p.keyboard.press('Digit2');
      await checkPage('read',1);
      for(let n=2;n<=6;n++){
        await p.keyboard.press('KeyQ');await checkPage('read',n);
        if(n===3){
          const text=await panel.locator('p.lines').innerText();
          await button('later').tap();await panel.waitFor({state:'hidden'});
          assert.deepEqual(marks(await read()),['stella108/2/-/0']);
          await talk();await checkPage('read',3);
          assert.equal(await panel.locator('p.lines').innerText(),text);
        }
      }
      assert.equal(await panel.locator('.choices button').count(),3);
      await p.keyboard.press('Digit2');await checkPage('read',7);
      assert.match(await panel.locator('.memory').innerText(),/留一盏灯/);
      assert.match(await panel.locator('p.lines').innerText(),/指纹/);
      await p.keyboard.press('ArrowLeft');await checkPage('read',6);
      assert.equal(await panel.locator('.choices button').count(),0);
      await p.keyboard.press('ArrowRight');await checkPage('read',7);
      for(let n=8;n<=16;n++){await p.keyboard.press('KeyQ');await checkPage('read',n);}
      assert.deepEqual(marks(await read()),['stella108/15/1/1']);
      await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
      await press('KeyM');await panel.locator('.trace108 strong').filter({hasText:'Stella'}).waitFor();
      await button('travel').first().tap();await panel.waitFor({state:'hidden'});
    }else if(i<=3){
      await panel.locator('.stage img').waitFor();
      assert.match(await panel.locator('h2').innerText(),new RegExp(name));
      const trace=panel.locator('.trace108 strong');
      await trace.waitFor();
      assert((await trace.innerText()).includes(i+' / 3'));
      assert(await panel.locator('.stage img').evaluate(im=>im.complete&&im.naturalWidth>0));
      await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
    }else if(i===4){
      await checkPage('frame',1);
      assert.match(await panel.innerText(),/隐藏画作/);
      await p.keyboard.press('KeyQ');await checkPage('frame',2);
      assert.match(await panel.locator('p.lines').innerText(),/Stella/);
      await button('later').click();
    }else{
      await checkPage('ending',1);
      for(let n=2;n<=5;n++){
        await p.keyboard.press('KeyQ');await checkPage('ending',n);
        if(n===2)assert.match(await panel.locator('p.lines').innerText(),/留一盏灯回应/);
      }
      assert.match(await panel.innerText(),/两盏灯/);
      await button('reread').click();await checkPage('replay',1);
      await p.keyboard.press('Escape');await panel.waitFor({state:'hidden'});
      await press('KeyM');await panel.locator('.trace108').filter({hasText:'两盏灯'}).first().waitFor();
    }
    journal=await read();
    assert.equal(journal.scene,scene);
    assert.equal(journal.last,entrance);
    assert.deepEqual(marks(journal),['stella108/15/1/'+(i+1)]);
    assert(!journal.progress.some(v=>/^gallery94\/[012]\//.test(v)||v.startsWith('relay105/')));
    assert.deepEqual(errors,[]);
    console.log('PASS',name,marks(journal)[0]);
  }catch(e){
    console.error(name,errors,await p.locator('body').innerText({timeout:2000}).then(v=>v.slice(-530)).catch(()=>''));
    throw e;
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME,
    args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  try{
    for(let i=0;i<places.length;i++)await visit(browser,i);
    console.log('PASS offline Stella, mobile bookmark, 16 pages, R09/W06/W05, hidden frame, five-page reply, keepsake and replay');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
