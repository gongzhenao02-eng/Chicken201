'use strict';
// Interleave a stationary hold and full rotations to expose the CPU cost of
// updating the index stream as well as any GPU savings in dense corridors.
const {allocate,boot,observeGame,snapshot,write,metrics,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');

async function main(){
  const [folder,out,resolution='1080',round='1']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const base=path.join(out,'interior-'+round);
  assert(!fs.existsSync(base+'.json.gz'));
  const s=await allocate(folder,{prefs:{resolution,quality:'dynamic'}});
  const {p,info}=s,d=drive(p);
  try{
    const start=await boot(s),metrics0=await metrics(s);
    await observeGame(p);
    await d.jump('academic');await d.sleep(2750);
    await d.visitAB();
    await d.sample('atrium','AB',()=>d.turn(3100));
    for(const lap of [1,2]){
      for(const k of [1,2,0]){
        await d.floor(k);
        const name='level'+(k+1)+'-'+lap;
        await d.sample(name+'-still','AB',()=>d.sleep(1150));
        await d.sample(name,'AB',()=>d.turn(3050));
      }
    }
    await d.reset();
    await p.evaluate(()=>{mark104('end');observe104('route')});
    const metrics1=await metrics(s),data=await snapshot(p);
    console.log('Interior',data.raw.rows.length,data.raw.gpu,info.errors.length);
    assert(!data.raw.overwritten&&!info.errors.length);
    write(base+'.json.gz',{info,start,metrics0,metrics1,...data});
  }catch(e){
    await diagnostics(p,base);
    throw e;
  }finally{await s.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
