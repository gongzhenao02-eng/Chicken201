'use strict';
// Offline report validation only. No GPU performance numbers are collected.
const {pathToFileURL}=require('node:url'),path=require('node:path');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
async function main(){
  const [page,folder,extent='sample']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME,args:['--disable-gpu']});
  try{
    const p=await browser.newPage({viewport:{width:1420,height:850}});
    const errors=[],external=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!r.url().startsWith('file:'))external.push(r.url())});
    await p.goto(pathToFileURL(path.resolve(page)).href);
    const ready=()=>p.waitForFunction(()=>!document.querySelector('#status').textContent&&
      ['old','next'].every(k=>document.getElementById(k).naturalWidth>300),null,{timeout:5000});
    await ready();
    const tabs=p.locator('#tabs button');
    const desktop=async name=>p.screenshot({path:path.join(folder,name+'.png')});
    await desktop('default');
    const box=await p.locator('#drag').boundingBox();
    await p.mouse.click(box.x+box.width*.25,box.y+box.height*.5);
    assert(Math.abs(Number(await p.inputValue('#drag'))-25)<2);
    let visits=0;
    for(let i=0;i<await tabs.count();i++){
      await tabs.nth(i).click();await ready();
      const options=p.locator('#scenes button'),n=await options.count();
      const indices=extent==='all'?Array.from({length:n},(_,j)=>j):[0,3,12,n-1];
      for(const index of indices){
        await options.nth(index).click();await ready();
        const frame=await p.evaluate(()=>['old','next'].map(k=>document.getElementById(k).naturalWidth));
        assert.deepEqual(frame,[1920,1920]);
        assert.equal(await p.inputValue('#picker'),String(index));
        visits++;
      }
      await p.keyboard.press('ArrowRight');await ready();
      assert.equal(await p.inputValue('#picker'),'0');
      for(const [key,mode] of [['1','before'],['2','after'],['3','split']]){
        await p.keyboard.press(key);
        assert.equal(await p.getAttribute('#stage','data-style'),mode);
      }
      console.log('group',await tabs.nth(i).innerText(),n);
    }
    await tabs.first().click();await ready();
    await p.locator('[data-mode=pair]').click();
    await desktop('pair');
    await p.locator('[data-mode=split]').click();
    for(const [width,height] of [[1366,768],[1024,720],[412,839],[320,610]]){
      await p.setViewportSize({width,height});
      if(width<800){
        await p.locator('#picker').selectOption('3');
        await ready();
      }
      const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert(overflow<=1,'horizontal overflow '+overflow+' at '+width);
      if(width===412||width===1366)await desktop('layout-'+width);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
    console.log('tested',visits,'views, 5 widths, no external requests');
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
