'use strict';
// Detailed startup attribution; standard route timing does not install these wrappers.
const {allocate,boot,observeGame,diagnostics,write,delay,snapshot}=require('./session.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');

function instrument(){
  if(window!==window.top||location.protocol!=='http:')return;
  const t=()=>performance.now();
  const stages=window.stages105={mem:[],spans:[],phases:[],submit:[]};
  const memory=()=>stages.mem.push([t(),performance.memory?.usedJSHeapSize,performance.memory?.totalJSHeapSize]);
  function span(name,start){stages.spans.push([name,start,t()-start]);memory()}
  const ct=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type){
    if(type!=='webgl2'||this.id!=='world'||stages.webgl)return ct.apply(this,arguments);
    const start=t(),v=ct.apply(this,arguments);
    span('getContext',start);stages.webgl=true;return v;
  };
  const prev=Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer=function(){
    const start=t(),body=prev.apply(this,arguments);
    const name=this.url?.split('/').at(-1);
    if(name&&name.length<80)body.then(x=>{
      if(x.byteLength>1000000)span(name,start);
    },()=>{});
    return body;
  };
  document.addEventListener('DOMContentLoaded',async()=>{
    const launch=document.querySelector('#campusEntry');
    let last=null;
    function phase(){
      const state=[launch.open,[...launch.querySelectorAll('.enterTrack i')].findIndex(v=>v.classList.contains('working'))];
      const id=state.join('/');
      if(id!==last){stages.phases.push([t(),...state]);last=id;memory()}
    }
    phase();
    new MutationObserver(phase).observe(launch,{attributes:true,subtree:true});
    const T=await import('three');
    // V116+ bundles GLTFLoader in a shared chunk. Intercept construction on
    // the external THREE.Loader, preserving the loader's own data property.
    if(!('meshoptDecoder' in T.Loader.prototype))Object.defineProperty(T.Loader.prototype,'meshoptDecoder',{
      configurable:true,
      set(value){
        Object.defineProperty(this,'meshoptDecoder',{configurable:true,enumerable:true,writable:true,value});
        const method=this.parseAsync;
        if(typeof method!=='function')return;
        this.parseAsync=function(data){
          const start=t(),result=method.apply(this,arguments);
          const size=data?.byteLength||data?.buffers?.[0]?.byteLength||0;
          result.then(()=>span('parse-'+(data instanceof ArrayBuffer?'glb-':'json-')+size,start),()=>{});
          return result;
        };
      }
    });
    const old=T.Scene.prototype.onAfterRender;
    T.Scene.prototype.onAfterRender=function(r,...args){
      if(r.domElement.id==='world'&&!r.getRenderTarget()&&stages.submit.length<250)stages.submit.push(t());
      return old.call(this,r,...args);
    };
    memory();let n=0;function tick(){memory();if(++n<2000&&stages.submit.length<100)requestAnimationFrame(tick)}
    requestAnimationFrame(tick);
  },{once:true});
}
async function main(){
  const [site,folder,rounds='1',hot='0']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  for(let i=1;i<=Number(rounds);i++){
    if(fs.existsSync(path.join(folder,'warm-'+i+'.json.gz')))continue;
    const session=await allocate(site),{p,info}=session;
    try{
      await p.addInitScript(instrument);
      for(let k=0;k<=Number(hot);k++){
        if(k)await p.goto('about:blank');
        const start=await boot(session,{query:''});
        await observeGame(p);
        const motion=await p.evaluate(()=>check104('start'));
        await p.keyboard.down('KeyW');
        try{
          await p.waitForFunction(([x,y])=>Math.hypot(game104.s.x-x,game104.s.y-y)>.001,motion.xy,{timeout:3000});
        }finally{await p.keyboard.up('KeyW')}
        const active=await p.evaluate(()=>check104('move'));
        await delay(760);
        const stages=await p.evaluate(()=>stages105);
        const result=await snapshot(p,false);
        const name=(k?'warm-':'cold-')+i;
        write(path.join(folder,name+'.json.gz'),{start,active,motion,stages,info,...result});
        const campus=result.requests.filter(a=>a[0].endsWith('/dku-campus-geometry.glb'));
        assert.equal(campus.length,1);
        const parse=stages.spans.find(row=>row[0].startsWith('parse-')&&Number(row[0].split('-').at(-1))>60000000);
        assert(parse&&stages.submit.length&&active.valid&&active.focus!==false);
        console.log(name,'context',Math.round(stages.spans.find(q=>q[0]==='getContext')[2]),
          'transfer',campus[0].slice(1,3).map(Math.round),'parse',parse.slice(1).map(Math.round),
          'first',Math.round(stages.submit[0]),'moved',Math.round(active.t),
          'peak',Math.round(Math.max(...stages.mem.map(q=>q[1]))/1048576));
        assert(start.focus&&!info.crashes.length&&!info.errors.length);
        if(!k&&+hot)await p.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:90000});
      }
    }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
    finally{await session.close()}
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
