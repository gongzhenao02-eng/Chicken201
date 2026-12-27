'use strict';
// Regression: an explicit timetable change during asynchronous WebGL startup
// must survive the later walk mask / per-account journal validation.
// Mirrors the file edition's portable105 test without modifying the game.
const {allocate,write,diagnostics}=require('./session.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

async function main(){
  const [site,folder,kind='candidate']=process.argv.slice(2);
  const session=await allocate(site),{p,info}=session;
  try{
    const pack=name=>JSON.parse(fs.readFileSync(path.join(site,'native/pack',name+'.json')));
    const data=pack('campus');
    const guide=pack('npc-defaults').npcs.find(n=>n.id==='guide-south-gate');
    const [u,v,x,z]=data.anchor,[a,,b]=guide.movement.home;
    await p.addInitScript(at=>{
      if(window!==window.top||location.protocol!=='http:')return;
      const journal={version:2,owner:'guest',scene:'campus',...at,last:'',avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,
        view:4,quiet:true,music:false,marker:'',progress:[],saved:[],seen:[],plans:[],stamps:[]};
      localStorage.setItem('dku.native.v2.guest',JSON.stringify(journal));
      localStorage.setItem('dku.npc.life.v1.guest',JSON.stringify({
        version:1,minutes:482,people:{'guide-library':{visits:3,preference:'quiet'}},locations:{}
      }));
    },{x:u+(a-x)*data.meterScale,y:v+(b-z)*data.meterScale+1.5});
    await p.goto(session.url,{waitUntil:'domcontentloaded'});
    await p.locator('#tablet.raised .put-away,button[data-lang=zh]').first().waitFor({state:'attached',timeout:15000});
    if(await p.locator('button[data-lang=zh]:visible').count())await p.locator('button[data-lang=zh]:visible').first().click();
    await p.locator('#tablet.raised .put-away').waitFor({state:'attached',timeout:15000});
    await require('./drive.cjs').drive(p).panel('npc-settings');
    const sel=p.locator('#director-building');
    await sel.selectOption('guide-south-gate',{timeout:5000});
    const log=[];
    async function check(action){
      const row=await p.evaluate(action=>{
        const life=JSON.parse(localStorage.getItem('dku.npc.life.v1.guest'));
        return {action,screen:document.querySelector('.director-timetable time')?.textContent,
          t:performance.now(),width:document.querySelector('#world').width,minutes:life?.minutes,
          library:life?.people?.['guide-library'],visits:life?.people?.['guide-south-gate']?.visits};
      },action);
      log.push(row);
      console.log(row.action,Math.round(row.t),row.width,row.minutes,row.visits,row.library?.visits);
      return row;
    }
    await check('begin');
    await p.locator('.director-time input').fill('08:05');
    await p.locator('.director-time button').first().click();
    await p.waitForFunction(()=>document.querySelector('.director-timetable time')?.textContent.includes('08:05'));
    const pending=await check('during-boot');
    await p.locator('.director-time button').filter({hasText:/寻找向导|Find guide/}).click({timeout:6000});
    await p.waitForFunction(()=>!document.querySelector('dialog[open],#tablet.raised')&&document.querySelector('#head')?.textContent.includes('小梅'),null,{timeout:20000});
    await check('arrival');
    await p.locator('#world').focus();await p.keyboard.press('KeyQ');
    await p.locator('.npc-chat-switch').first().click();
    assert(await p.evaluate(()=>location.hostname==='127.0.0.1'&&location.port!=='8092'&&
    document.querySelector('.npc-mode')?.disabled!==false&&!!document.querySelector('.npc-compose input')),'Offline-only guest needed');
    const input=p.locator('.npc-compose input');await input.fill('小梅，你今天有什么安排？');
    await input.press('Enter');
    await p.waitForFunction(()=>document.querySelector('.npc-compose input')?.value===''&&document.querySelector('.npc-chat p')?.textContent.length>5);
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>document.querySelector('#npcDialogueHud').hidden);
    const result=await check('after-chat');
    write(path.join(folder,'clock.json'),{info,log});
    assert(result.library?.visits===3&&result.library.preference==='quiet'&&result.visits>0);
    assert(!info.errors.length&&!info.crashes.length);
    assert(pending.minutes===482,'Early save must not overwrite an unread journal');
    if(kind!=='baseline')assert(result.minutes>=485,'Boot lost explicit 08:05 setting');
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
