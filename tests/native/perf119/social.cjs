'use strict';
const assert=require('node:assert/strict');
async function chat(p,d){
  await d.jump('guide');
  await d.npc('08:05');
  await d.panel('npc-settings');
  await p.locator('#director-building').selectOption('guide-south-gate');
  await p.locator('.director-time button').filter({hasText:/寻找向导|Find guide/}).click({timeout:6000});
  await d.closed();
  await p.waitForFunction(()=>!!game104.s.npcContext?.near&&document.querySelector('#head')?.textContent.includes('小梅'),null,{timeout:18000});
  await p.locator('#world').focus();await d.raf(3);
  await d.mark('npc/conversation');
  await d.press('KeyQ');
  await p.locator('.npc-chat-switch').first().click({timeout:4800});
  assert(await p.evaluate(()=>location.hostname==='127.0.0.1'&&location.port!=='8092'&&
    document.querySelector('.npc-mode')?.disabled!==false&&!!document.querySelector('.npc-compose input')),'Offline-only guest needed');
  const input=p.locator('.npc-compose input');
  await input.fill('小梅，你今天有什么安排？');await input.press('Enter');
  await p.waitForFunction(()=>document.querySelector('.npc-compose input')?.value===''&&
    document.querySelector('.npc-chat p')?.textContent.length>5,null,{timeout:9000});
  await d.sleep(900);
  await d.press('Escape');
  await p.waitForFunction(()=>document.querySelector('#npcDialogueHud').hidden,null,{timeout:6000});
  const life=await p.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('dku.npc.life.v1.guest'));
    return {minutes:data?.minutes,visits:data?.people?.['guide-south-gate']?.visits};
  });
  assert(life.minutes>=485&&life.visits>0,JSON.stringify(life));
  await d.mark('npc/end');await d.close();
  console.log('local interaction',life);return life;
}
module.exports={chat};
