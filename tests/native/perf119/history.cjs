'use strict';
// Regression coverage for map, finder, tablet focus, paging and resource tabs.
// Create no remote accounts. Every click targets the disposable local edition.
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
async function run(){
  const [site,folder,locale]=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,locale?{context:{locale}}:{});
  const {p,info,dev}=session,d=drive(p),log=[],fonts=[];
  const scan=async(label,page)=>{
    await d.raf(4);
    const state=await p.evaluate(()=>{
      const b=document.querySelector('dialog[open]');
      const a=b?.querySelector('article'),i=a?.querySelector('input.finder'),f=document.activeElement;
      return {page:b?.dataset.page,active:f.className,selected:f.dataset.semantic,
        inApp:!!document.querySelector('#tablet.raised')?.contains(f),focus:document.hasFocus(),
        value:i?.value,start:i?.selectionStart,end:i?.selectionEnd,scope:i?.dataset.scope,
        startY:a?.scrollTop,height:a?.scrollHeight,rows:a?.querySelectorAll('.row').length,
        ids:Array.from(a?.querySelectorAll('[data-semantic]')||[],el=>el.dataset.semantic)};
    });
    log.push({label,...state});
    console.log(label,state.page,state.rows,state.value,state.scope,state.inApp);
    if(page)assert.equal(state.page,page);
    return state;
  };
  try{
    const start=await boot(session,{query:''});await observeGame(p);await delay(650);
    await d.panel('map');
    const base=await scan('map','map');
    assert(base.rows>0&&base.inApp);
    await dev.send('DOM.enable');await dev.send('CSS.enable');
    const {root}=await dev.send('DOM.getDocument',{depth:1});
    for(const selector of ['article .map-card strong','article .map-card p','article .map-card button','article>.row','article .finder','dialog h1','article .map-card summary','article .map-legend span']){
      const {nodeId}=await dev.send('DOM.querySelector',{nodeId:root.nodeId,selector:'dialog[open] '+selector.replace('dialog ','')});
      if(!nodeId)continue;
      const {fonts:platform}=await dev.send('CSS.getPlatformFontsForNode',{nodeId});
      fonts.push({selector,platform,style:await p.evaluate(sel=>{
        const s=getComputedStyle(document.querySelector(sel));return [s.fontFamily,s.fontSize,s.fontWeight,s.fontStyle];
      },'dialog[open] '+selector.replace('dialog ',''))});
    }
    await dev.send('CSS.disable');await dev.send('DOM.disable');
    const finder=p.locator('dialog[open] input.finder');
    const find=async query=>{
      await finder.fill(query);await d.raf(4);
      await finder.evaluate(e=>e.setSelectionRange(1,4));
      return await scan('query','map');
    };
    const before=await find('library');
    assert(before.ids.length);
    const selected=await p.locator('dialog[open] .row[data-semantic]').first().getAttribute('data-semantic');
    await d.click('dialog[open] .row[data-semantic]');await scan('detail',selected);
    await d.press('Escape');
    const after=await scan('return','map');
    for(const field of ['value','start','end','ids','rows'])assert.deepEqual(after[field],before[field],field);
    await finder.fill('');await d.raf(4);
    const more=await p.evaluate(()=>{
      const b=document.querySelector('dialog[open] article>button:last-child');
      if(!b||b.classList.contains('row'))return false;
      b.click();return true;
    });
    const expanded=await scan('expanded','map');
    if(more)assert(expanded.rows>base.rows);
    const last=await p.evaluate(()=>{
      const row=[...document.querySelectorAll('dialog[open] .row[data-semantic]')].at(-1);
      row.scrollIntoView();row.focus();const id=row.dataset.semantic;row.click();return id;
    });
    await scan('last',last);await d.press('Escape');
    const back=await scan('restored','map');
    assert.deepEqual(back.ids,expanded.ids);
    assert.equal(back.selected,last);
    await d.close();await d.panel('resources');await scan('resources','resources');
    await d.click('dialog[open] button[data-hub=trails]');await d.raf(3);
    await d.click('dialog[open] button.rh-card[data-hub^="trails/"]');
    const trail=await scan('trail','resources');assert(trail.scope.startsWith('trails/')&&trail.ids.length);
    const chosen=await p.locator('dialog[open] .rh91 button[data-semantic]').first().getAttribute('data-semantic');
    await d.click('dialog[open] .rh91 button[data-semantic]');await scan('item',chosen);
    await d.press('Escape');
    const restored=await scan('trail back','resources');
    assert.equal(restored.scope,trail.scope);assert.deepEqual(restored.ids,trail.ids);
    await d.close();await d.press('Escape');await d.raf(2);
    assert(await p.evaluate(()=>document.activeElement.matches('#tablet.raised .shortcut')));
    await d.close();
    assert.equal(info.crashes.length+info.errors.length,0);
    write(path.join(folder,'history.json.gz'),{start,log,info,fonts});
  }catch(e){
    write(path.join(folder,'failure.json.gz'),{log,info,fonts});
    await diagnostics(p,path.join(folder,'failure'));throw e;
  }finally{await session.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
