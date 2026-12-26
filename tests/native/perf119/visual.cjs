// Image regression only, not timed. The game still constructs all real geometry,
// shaders, lights and rigs. Hold the animation timestamp at the same phase for
// both captures and read the unscaled WebGL buffer before the rAF callback ends.
'use strict';
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook}=require('./scene.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
function guest({spawn,exact}){
  if(window!==window.top)return;
  const j={version:2,owner:'guest',scene:'campus',x:spawn.x,y:spawn.y,last:'',avatar:'01-qinghe',lang:'zh',sky:0,zoom:1,view:4,
    quiet:false,music:false,marker:'',progress:['gallery94/1/2026-12-01/0'],saved:[],seen:[],plans:[],stamps:[]};
  if(!localStorage.getItem('dku.native.v2.guest'))localStorage.setItem('dku.native.v2.guest',JSON.stringify(j));
  if(exact){
    const next=requestAnimationFrame.bind(window);
    Date.now=()=>Date.UTC(2026,10,12,6,30);
    // Isolate this fixture from regular play. No performance numbers are
    // ever taken from here. Keep asynchronous asset loaders on real time.
    // V116 minifies the callback name. Freeze the actual game clock, both
    // raw and bundled. During V119's shader gate a strictly positive delta
    // enables *wall-clock* readiness. Stay below a single simulation tick.
    const clock=window.stillClock119={t:0,hold:false};
    let frame;
    window.requestAnimationFrame=fn=>{
      if(!frame&&typeof fn==='function'){
        const src=Function.prototype.toString.call(fn);
        if(src.includes('.openNow')&&src.includes('.skip('))frame=fn;
      }
      if(!frame||fn!==frame)return next(fn);
      return next(()=>fn(clock.hold?clock.t:(clock.t+=1e-7)));
    };
  }
}
async function capture(p,out,label){
  const result=await p.evaluate(()=>new Promise((done,reject)=>{
    const {s}=game104,{world,r}=inspect104,original=world.onAfterRender;
    const id=setTimeout(()=>{world.onAfterRender=original;reject(Error('no camera'))},8000);
    world.onAfterRender=function(renderer,scene,cam,...rest){
      original.call(this,renderer,scene,cam,...rest);
      if(renderer.getRenderTarget())return;
      world.onAfterRender=original;clearTimeout(id);
      const data=renderer.domElement.toDataURL('image/png').split(',')[1];
      done({camera:[...cam.matrixWorld.elements],projection:[...cam.projectionMatrix.elements],
        shaders:[...new Set(r.renderLists.get(world,0).opaque.filter(x=>x.material.uniforms?.pigment26&&!x.material.defines?.SPORTS_WINDOW)
          .map(x=>x.material.fragmentShader.length))],
        state:check104('frame'),calls:r.info.render.calls,triangles:r.info.render.triangles,programs:r.info.programs.length,
        buffer:[renderer.domElement.width,renderer.domElement.height],data});
    };
  }));
  const {data,...meta}=result;
  const bytes=Buffer.from(data,'base64');
  assert(bytes.length>35000,'empty screenshot '+label);
  fs.writeFileSync(path.join(out,label+'.png'),bytes);
  return meta;
}
async function main(){
  const [folder,out,mode='still',quality='dynamic']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const {spawn}=JSON.parse(fs.readFileSync(path.join(folder,'native/pack/campus.json')));
  const session=await allocate(folder,{prefs:{quality}});
  const {p,info}=session,d=drive(p),metadata={info,mode,frames:{}};
  try{
    await p.addInitScript(guest,{spawn,exact:mode==='still'});
    await boot(session,{query:''});await observeGame(p);await hook(p);
    if(!['mobile','low'].includes(quality)){
      // V119 switches from a single arrival program to both calibrated
      // materials and loads sun and reflection arrays independently.
      metadata.calibrated=await require('./scene.cjs').calibrated(p);
      console.log('V119 calibrated facade, sunlight and reflection arrays ready');
    }
    if(mode==='still')await p.evaluate(()=>{
      const c=window.stillClock119;
      if(!(c.t>0&&c.t<1))throw Error('Uncontrolled animation clock');
      c.hold=true;
    });
    const snap=async (key,wait=600)=>{
      await delay(wait);
      const result=metadata.frames[key]=await capture(p,out,key);
      console.log(key,result.state.scene,result.state.pos.join(','),result.calls,result.triangles);
      write(path.join(out,'cameras.json'),metadata);
    };
    await snap('01-gate',3800);
    if(mode==='motion'){
      await p.keyboard.down('KeyW');
      for(let i=0;i<8;i++)await snap('walk-'+i,210);
      await p.keyboard.up('KeyW');
      await d.jump('waterfront');
      for(let i=0;i<20;i++){
        await p.evaluate(()=>game104.orbit.drag(-Math.min(innerWidth,innerHeight*1.65)/10,0,innerWidth,innerHeight,4));
        await snap('turn-'+i,140);
      }
      await d.visitAB();await snap('ab');
      await p.keyboard.down('KeyW');
      for(let i=0;i<5;i++)await snap('indoor-'+i,185);
      await p.keyboard.up('KeyW');
    }else{
      for(const [key,point] of [['02-plaza','plaza'],['03-library','library'],['04-academic','academic'],
        ['05-brook','brook-walk'],['06-bridge','bridge'],['07-sport','pitch-ramp'],
        ['08-forest','sw-turn'],['09-residence','north-stop'],['10-reflection','waterfront']]){
        await d.jump(point);await snap(key);
      }
      await d.climate('gold','clear','summer');await snap('11-sunset');
      await d.climate('night','clear','winter');await snap('12-night');
      await d.climate('noon','downpour','spring');await snap('13-rain');
      await d.climate('neutral','clear','autumn');
      await d.press('KeyX');await p.waitForFunction(()=>game104.s.starry93&&!game104.s.pending93,null,{timeout:20000});
      await snap('14-starry');await d.press('KeyX');
      await d.visitAB();await snap('15-ab');
      for(const k of [1,2]){await d.floor(k);await snap('16-ab-'+(k+1))}
      await d.reset();await d.dorm('A');await snap('17-dorm');await d.dorm('H');await snap('18-cloud');await d.outside('H');
      await d.jump('gate');
      await d.press('KeyO');await d.raf(3);
      for(let i=0;i<20;i++){
        await snap('look-'+(i+1).toString().padStart(2,'0'),290);
        if(i<19)await d.press('ArrowRight');
      }
      await d.press('Escape');
    }
    assert.deepEqual(info.errors,[]);
  }catch(e){await diagnostics(p,path.join(out,'failure'));throw e}
  finally{await session.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={guest,capture};
