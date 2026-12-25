// Run against an unpackaged native build served on localhost. The only
// hooks expose state and freeze exterior drawing during synthetic jumps
// between unrelated buildings. Interiors and sky use the real WebGL renderer.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const base=process.argv[2],dir=process.argv[3];
const time=Date.now(),note=(...v)=>console.log(Math.round((Date.now()-time)/100)/10,...v);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio']});
 try{
  const p=await browser.newPage({viewport:{width:750,height:470},locale:'zh-CN',serviceWorkers:'block',reducedMotion:'reduce'});
  p.setDefaultTimeout(120000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);note('ERROR',e.stack.slice(0,360))});
  p.on('console',m=>{if(m.type()==='error'){const msg=m.text();if(msg.includes('net::ERR_FAILED')&&attempts===1)note('expected sky request failure');else errors.push(msg.slice(0,170));}});
  await p.addInitScript(()=>{
    localStorage.setItem('dku.pond21.prefs',JSON.stringify({mute:true,quality:'low',mode:'gold'}));
    // Begin in a previously visited room to avoid loading the outdoor LODs
    // while hopping between the test positions under a software renderer.
    localStorage.setItem('dku.native.v2.guest',JSON.stringify({
      version:2,owner:'guest',scene:'gallery-15f',x:0,y:-5,
      last:'door:undergraduate-student-residence-courtyard-iii-west-1fsd4b3',
      avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,view:4,quiet:true,music:false,marker:'',
      progress:[],saved:[],seen:[],plans:[],stamps:[]
    }));
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(window.failSave&&k==='dku.native.v2.guest')throw new DOMException('quota','QuotaExceededError');
      return set.call(this,k,v);
    };
  });
  const point='  const id=L.target(location.search,data.targets,data.aliases);';
  await p.route('**/api/hosts',r=>r.fulfill({json:[]}));
  await p.route('**/main.mjs',async r=>{
    const res=await r.fetch(),script=await res.text();assert(script.includes(point));
    await r.fulfill({response:res,body:script.replace(point,'  window.game={s,j,show,action,arrival,steering,cam:()=>camera,stop,canvas,hall,dorm,save,apply,restore,clear,npcUi,hint:()=>shownDoor,near:()=>npcNear||near};\n'+point)});
  });
  let attempts=0;
  await p.route('**/starry93.webp',r=>++attempts===1?r.abort():r.continue());
  await p.goto(base);
  await p.locator('button[data-lang]').first().click();
  await p.locator('dialog [data-semantic=start]').click();
  await p.waitForFunction(()=>window.game?.cam()&&!game.arrival.open&&!game.cam().streaming);
  const screen=async n=>{if(dir)await p.screenshot({path:dir+'/'+n+'.jpg',quality:89})};
  const door=p.locator('#door103');
  const painter=k=>p.locator('[data-painter="'+k+'"]');
  const key=k=>p.keyboard.press(k);
  const records=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dku.native.v2.guest')).progress.filter(v=>/^gallery94\/[012]\//.test(v)));
  const place=async mode=>{
    const id=await p.evaluate(mode=>{
      const {s,clear,hall}=game;clear();s.travel.reset();
      const d=mode==='F'?s.doors[hall.door]:s.data.doors.find(d=>{
        if(!d.active||d.scene==='academic-building'||game.dorm.gate(d.id)||d.id===hall.door)return false;
        Object.assign(s,d.inside,{scene:d.scene});const inside=s.nearest();
        Object.assign(s,d.outside,{scene:'campus'});
        return !s.nearest()&&(!inside)===(mode==='empty')&&s.doorHint()?.id===d.id;
      });
      Object.assign(s,d.outside,{scene:'campus',lock:'',last:'',returnVia:null,portal:false});
      s.facing=[-d.dx,-d.dy];s.loopJump=true;game.canvas.focus();
      return d.id;
    },mode);
    await p.waitForFunction(id=>game.hint()?.id===id&&game.hint().inward,id);await door.waitFor();note('door',id,await door.textContent());return id;
  };
  note('ready');
  await p.evaluate(()=>game.show('climate'));
  assert.equal(await p.locator('[data-pref=starry93]').count(),0);
  await p.evaluate(()=>{
    const cam=game.cam(),draw=cam.draw;let last='';
    cam.draw=(...args)=>{
      const {s}=game,k=[s.scene,s.x,s.y,s.starry93,!!s.pending93].join('|');
      if(s.scene==='campus'||k===last&&!s.pending93&&!cam.streaming)return true;
      last=k;return draw(...args);
    };
    game.stop();
  });
  await place('empty');
  await key('KeyQ');note('after Q',await p.evaluate(()=>[game.s.scene,game.near()?.n?.id]));
  await p.waitForFunction(()=>game.s.scene!=='campus');
  await door.waitFor();await screen('door');
  assert.match(await door.textContent(),/离开/);
  await door.click();await p.waitForFunction(()=>game.s.scene==='campus');
  await door.waitFor();
  note('PASS Q entrance, button exit');
  await place('near');await door.click();
  await p.waitForFunction(()=>game.s.scene!=='campus'&&game.near());
  await door.waitFor();assert.match(await door.textContent(),/Shift/);
  await key('Shift+KeyQ');await p.waitForFunction(()=>game.s.scene==='campus');
  note('PASS Shift+Q when interactable overlaps');
  await place('F');await door.click();
  await p.waitForFunction(()=>game.hall.active());
  await p.evaluate(()=>{
    const {s,steering}=game,k=s.data.meterScale;
    Object.assign(s,{x:3.65*k,y:-80*k,loopJump:true});
    Object.assign(steering.orbit,{yaw:0,goal:0,pitch:0,tilt:0});
    game.canvas.focus();
  });
  await p.locator('#beyond94 .target').waitFor();await key('KeyQ');
  await painter('answers').waitFor();await screen('painter');
  await painter('answers').click();await p.evaluate(()=>window.failSave=true);
  await painter('reply1').click();await painter('retry').waitFor();
  await p.waitForFunction(()=>game.hall.owned&&!game.s.starry93&&!game.s.pending93);
  assert.equal(attempts,1);assert.equal((await records()).length,0);
  await screen('failed');
  await p.evaluate(()=>window.failSave=false);await painter('retry').click();
  assert.equal((await records()).length,1);await painter('toggle').click();
  await p.waitForFunction(()=>game.s.starry93&&!game.s.pending93&&!document.querySelector('[data-painter=retry]'));
  await p.waitForTimeout(950);await p.waitForFunction(()=>game.s.starry93&&!game.s.pending93);assert.equal(attempts,2);
  assert.match((await records())[0],/\/1$/);
  await screen('reward');await painter('finish').click();
  note('PASS F door, painter, simultaneous quota + sky failure, in-place retry');
  await p.evaluate(()=>game.show('climate'));
  const theme=p.locator('[data-pref=starry93]');
  assert.equal(await theme.getAttribute('aria-pressed'),'true');
  await theme.click();assert.equal(await theme.getAttribute('aria-pressed'),'false');
  await p.evaluate(()=>{game.stop();game.s.prefs.bind='X';});
  await key('Shift+KeyX');assert(await p.evaluate(()=>game.s.starry93));
  await key('KeyN');assert(await p.evaluate(()=>game.hall.owned&&!game.s.starry93));
  assert.equal((await records()).length,1);assert.match((await records())[0],/\/0$/);
  assert.deepEqual(errors,[]);
  note('PASS owned-only preference, Shift+X fallback and N preserves reward');
 }finally{await browser.close();}
})().catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=1;});
