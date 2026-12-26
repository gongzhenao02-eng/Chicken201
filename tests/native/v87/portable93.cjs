// CHROME=/path/to/chromium node tests/native/v87/portable93.cjs <extracted portable>
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const relayTest=process.argv.includes('--front105');
async function check(browser,room,journal=null){
  const ctx=await browser.newContext({offline:true,viewport:{width:750,height:470},locale:'zh-CN',reducedMotion:room?'no-preference':'reduce'});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,640))});
  // Start by the artist in an unawarded guest journal. The subsequent AB
  // session is restored from the actual dialogue reward of the first session.
  await p.addInitScript(({journal,relayTest})=>{
    if(location.pathname.endsWith('/native/index.html')){
      const guest={version:2,owner:'guest',scene:'gallery-15f',x:3.65*2.0902826968889388,y:-80*2.0902826968889388,
        last:'door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3',
        avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,view:4,quiet:false,music:false,marker:'',
        progress:[],saved:[],seen:[],plans:[],stamps:[]};
      if(relayTest){
        guest.last='door:undergraduate-student-residence-courtyard-iii-north-1h74caa';
        guest.progress.push('relay105/6/0');
      }
      localStorage.setItem('dku.native.v2.guest',journal||JSON.stringify(guest));
    }
    localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'gold'}));
    window.messages=[];
    new MutationObserver(events=>{
      for(const event of events)if(event.target.nodeName==='OUTPUT')messages.push(event.target.textContent);
    }).observe(document,{childList:true,subtree:true});
  },{journal,relayTest});
  p.setDefaultTimeout(180000);
  try{
    const url=pathToFileURL(path.resolve(process.argv[2],'index.html'));
    if(room)url.search='?ab=visit';
    await p.goto(url.href);
    if(!room)await p.locator('button[data-lang]').first().click();
    if(!room){
      await p.locator('dialog [data-semantic=start]').waitFor();
      await p.keyboard.press('KeyX');
      assert.equal(await p.evaluate(()=>messages.includes('星月夜')),false);
      await p.locator('dialog [data-semantic=start]').click();
    }
    await p.waitForFunction(inside=>document.querySelector('#world')?.width>310&&!document.querySelector('dialog[open]')&&(!inside||document.querySelector('.ab-tools:not([hidden])')),room);
    const press=async key=>{await p.locator('#world').focus();await p.keyboard.press(key);};
    const hit=async(key,text)=>{
      await p.evaluate(()=>{window.messages.length=0;});
      await press(key);
      assert((await p.evaluate(()=>window.messages)).includes(text),text);
    };
    await press('KeyJ');
    await press('Shift+KeyJ');
    assert.equal(await p.evaluate(()=>messages.includes('星月夜')),false);
    if(!room){
      await press('KeyX');
      assert.equal(await p.evaluate(()=>messages.includes('星月夜')),false);
      const panel=p.locator('#beyond94 section');
      const control=id=>panel.locator('[data-painter="'+id+'"]');
      const records=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).progress.filter(v=>/^gallery94\/[012]\//.test(v)));
      const talk=async()=>{
        await p.locator('#beyond94 .target').waitFor();
        await press('KeyQ');
        await control('next').waitFor();
      };
      await talk();
      await control('answers').click();
      await p.keyboard.press('Escape');await press('KeyX');
      assert.equal(await p.evaluate(()=>messages.includes('星月夜')),false);
      assert.deepEqual(await records(),[]);
      await talk();
      await p.keyboard.press('Digit3'); // Not an answer until the question is visible.
      assert.equal(await panel.getAttribute('data-scene'),'story');
      assert.deepEqual(await records(),[]);
      for(let step=1;step<5;step++)await p.keyboard.press('KeyQ');
      await control('reply2').waitFor();await p.keyboard.press('Digit2');
      await control('finish').waitFor();
      const awarded=await records();
      assert.equal(awarded.length,1);
      assert.match(awarded[0],/^gallery94\/1\/\d{4}-\d{2}-\d{2}\/1$/);
      assert(await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
      const reading=await panel.innerText();
      assert.match(reading,/已解锁/);
      // Longer than the normal six-second reveal, and much longer than
      // the old 240 ms reduced-motion reply. Reading must never time out.
      await p.waitForTimeout(7250);
      assert(await panel.isVisible());assert.equal(await panel.innerText(),reading);
      await control('next').click();await control('next').click();
      assert.match(await panel.innerText(),/银河/);
      await control('finish').click();
      await talk();assert.match(await panel.innerText(),/第一次的回答.*AB/);
      await p.keyboard.press('End');await control('reply3').click();
      await control('finish').waitFor();assert.deepEqual(await records(),awarded);
      await p.keyboard.press('Escape');
      if(relayTest){
        const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')));
        assert(saved.progress.includes('relay105/6/0'));
        assert.equal(saved.last,'door:undergraduate-student-residence-courtyard-iii-north-1h74caa');
        assert.deepEqual(errors,[]);
        console.log('PASS north F, active relay, starry choice, 7250 ms reading, replay, unique award and both journal records');
        return;
      }
      await p.locator('#beyond94 nav').getByText('回到校园').click();
      assert.deepEqual(await records(),awarded);
      console.log('PASS first choice, 7250 ms reduced-motion persistence, replay and identical reward');
      await hit('KeyX','已恢复原光影');
    }
    await hit('KeyX','星月夜');
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
    await hit('KeyX','已恢复原光影');
    await hit('KeyX','星月夜');
    await press('KeyN');
    await hit('KeyX','星月夜');
    if(room){
      await p.locator('.ab-go').click();
      await p.waitForFunction(()=>document.querySelector('.ab-go')?.textContent==='暂停巡视');
      await press('KeyJ');
      await p.waitForFunction(()=>document.querySelector('.ab-tools.ab-paused'));
      await hit('KeyX','已恢复原光影');
      assert.equal(await p.locator('.ab-tools.ab-paused').count(),1);
      await press('KeyJ');
      await p.waitForFunction(()=>document.querySelector('.ab-go')?.textContent==='暂停巡视');
    }
    assert.deepEqual(errors,[]);
    console.log('Offline X, N and WebGL passed',room?'Academic Building':'Campus');
    if(!room){
      await hit('KeyX','已恢复原光影');
      const restored=await p.evaluate(()=>localStorage.getItem('dku.native.v2.guest'));
      assert(JSON.parse(restored).progress.some(v=>v.startsWith('gallery94/1/')));
      return restored;
    }
  }catch(e){
    console.log(errors,await p.locator('body').innerText({timeout:3000}).then(t=>t.slice(0,220)).catch(()=>''));throw e;
  }finally{await ctx.close();}
}
(async()=>{
  const b=await chromium.launch({headless:true,executablePath:process.env.CHROME,
    args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  try{const journal=await check(b,false);if(!relayTest)await check(b,true,journal);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
