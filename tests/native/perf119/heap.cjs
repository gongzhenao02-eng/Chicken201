'use strict';
// Heap snapshots pause the world. Run this separately, in the test browser
// only. Keep raw snapshots local; share only aggregate counts and sizes.
const {allocate,boot,observeGame,write,delay,metrics,diagnostics}=require('./session.cjs');
const {drive}=require('./drive.cjs'),{hook,sample}=require('./scene.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const zlib=require('node:zlib'),{pipeline}=require('node:stream/promises');
async function main(){
  const [site,folder,mode='return']=process.argv.slice(2);
  fs.mkdirSync(folder,{recursive:true});
  const session=await allocate(site),{p,info,dev}=session,d=drive(p);
  const stats={};
  async function dump(label){
    await dev.send('HeapProfiler.collectGarbage');
    const metricsBefore=await metrics(session);
    const graph=await sample(p);
    const local=await p.evaluate(()=>({estimatedHeap:performance.memory?.usedJSHeapSize,
      site:check104('snapshot'),render:JSON.parse(JSON.stringify(inspect104.r.info.memory)),
      programCount:inspect104.r.info.programs.length,dom:document.getElementsByTagName('*').length}));
    const zip=zlib.createGzip({level:1});
    const file=path.join(folder,label+'.heapsnapshot.gz');
    const writing=pipeline(zip,fs.createWriteStream(file));
    let bytes=0;
    const chunk=e=>{bytes+=Buffer.byteLength(e.chunk);zip.write(e.chunk)};
    dev.on('HeapProfiler.addHeapSnapshotChunk',chunk);
    try{
      await dev.send('HeapProfiler.takeHeapSnapshot',{reportProgress:false,captureNumericValue:false});
    }finally{
      dev.off('HeapProfiler.addHeapSnapshotChunk',chunk);
      zip.end();await writing;
    }
    assert(bytes>1e6);
    stats[label]={metricsBefore,local,bytes,graph};
    console.log(label,'snapshot',bytes,metricsBefore.JSHeapUsedSize,'GL',local.render);
    write(path.join(folder,'summary.json'),{stats,info});
  }
  try{
    await boot(session,{query:''});await observeGame(p);await hook(p);
    await delay(4500);
    await dev.send('HeapProfiler.enable');
    if(mode==='both')await dump('spawn');
    await d.jump('academic');await delay(2000);await d.visitAB();await delay(750);await d.reset();
    await d.dorm('A');await delay(710);await d.outside('A');
    await d.jump('pitch-ramp');await d.turn(2700);
    await d.jump('brook-walk');await d.turn(2700);
    await d.jump('gate');await delay(2000);await dump('return');
    await dev.send('HeapProfiler.disable');
    assert(!info.crashes.length&&!info.errors.length);
  }catch(e){await diagnostics(p,path.join(folder,'failed'));throw e}finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
