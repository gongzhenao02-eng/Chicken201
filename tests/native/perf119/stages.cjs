'use strict';
// Diagnostic only. Time sub-steps in the published module, without changing
// its control flow or using this instrumented run in the acceptance tables.
// Disable SW in this disposable context so the instrumented response cannot
// participate in the offline install. No files in the release are modified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {allocate,boot,observeGame,write,diagnostics,delay}=require('./session.cjs');
const {drive}=require('./drive.cjs');

const markers=[
  ['frustum',"perf94?.mark('cameraMs');",true],
  ['loop','drawLoop(third?cam.position:aim'],
  ['architecture','if(model.visible)cull(aim.x'],
  ['districts','adjustDistricts(cam.position,'],
  ['batches','if(model.visible)drawBlocks(frustum);'],
  ['garden','flowers(s,j,aim,'],
  ['stream','if(!regions.visible(flowers.active86,'],
  ['trim','trimSurvey(frustum);'],
  ['player',"perf94?.mark('visibilityMs');"],
  ['npc','guides?.update(cam,'],
  ['fx',"perf94?.mark('npcMs');"],
  ['water',"perf94?.pass('reflect47');"],
  ['floor',"perf94?.pass('floorReflection');"],
  ['occlude','if(model.visible&&third&&!portraitSession&&!inAB)occlude.apply(cam,frustum);'],
  ['submit',"perf94?.pass('main');"],
  ['end','perf94?.submitted(displayX,displayY,yaw);']
];
function instrument(text){
  let at=0;
  for(const [i,[label,match,after]] of markers.entries()){
    const pos=text.indexOf(match);
    assert(pos>at&&pos===text.lastIndexOf(match),'Review marker '+label);
    const offset=pos+(after?match.length:0);
    const insertion='window.cutPerf104('+i+');';
    text=text.slice(0,offset)+insertion+text.slice(offset);at=offset+insertion.length;
  }
  return text;
}
function record(n){
  const current=new Float64Array(n);
  const data=window.stageResults104={key:'',values:{}};
  window.cutPerf104=i=>{
    if(!data.key)return;
    if(!i)current.fill(-1);
    current[i]=performance.now();
    if(i===n-1&&current[0]>0)data.values[data.key].push(Array.from(current));
  };
}
async function main(){
  const [site,folder,scale='1',check]=process.argv.slice(2);
  const src=instrument(fs.readFileSync(path.join(site,'native/view.mjs'),'utf8'));
  if(check==='check')return;
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site,{context:{serviceWorkers:'block'}});
  const {p,info,dev,url}=session,d=drive(p);
  try{
    await p.route(url+'view.mjs',route=>route.fulfill({body:src,contentType:'text/javascript'}));
    await p.addInitScript(record,markers.length);
    const start=await boot(session,{query:'?modules=raw&profile=1'});
    await observeGame(p);await delay(3200);
    if(+scale>1)await dev.send('Emulation.setCPUThrottlingRate',{rate:+scale});
    async function capture(key,work){
      await p.evaluate(key=>{
        stageResults104.values[key]=[];stageResults104.key=key;
      },key);
      await work();
      const count=await p.evaluate(()=>{const key=stageResults104.key;stageResults104.key='';return stageResults104.values[key].length});
      assert(count>=20,'No samples at '+key);
      console.log(key,count);
    }
    for(const id of ['gate','library','academic','pitch-ramp','brook-walk','forest','waterfront','plaza']){
      await d.jump(id);await d.sleep(420);
      await capture(id+'-idle',()=>d.sleep(1250));
      await capture(id+'-turn',()=>d.turn(3500,1.5));
      await capture(id+'-walk',()=>d.move(1750));
    }
    const {values}=await p.evaluate(()=>stageResults104);
    write(path.join(folder,'stages.json.gz'),{scale,info,start,markers:markers.map(x=>x[0]),values});
    assert(!info.crashes.length&&!info.errors.length);
  }catch(e){await diagnostics(p,path.join(folder,'failure'));throw e}
  finally{await session.close()}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
module.exports={instrument};
