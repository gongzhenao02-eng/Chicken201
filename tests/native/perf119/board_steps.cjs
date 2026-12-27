'use strict';
const {boardSteps}=require('./route.cjs'),{drive}=require('./drive.cjs');
const {allocate,boot,observeGame,diagnostics,write,delay}=require('./session.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
async function main(){
  const [site,out,reps='3']=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const session=await allocate(site),{p,info}=session,d=drive(p);
  const runs=[];
  try{
    const launch=await boot(session,{query:''});await observeGame(p);await delay(2200);
    for(let i=0;i<+reps;i++){
      await d.jump('gate');await d.press('KeyF');
      assert(!(await d.check('board')).pace);
      const rows=await boardSteps(p);await d.press('KeyF');
      const end=await d.check('end');
      console.log(i,rows.map(r=>r.ticks).join('/'),end.pos);
      runs.push({rows,end});write(path.join(out,'steps.json'),{info,launch,runs});
      assert(rows.every(row=>row.valid&&row.ticks===row.wanted)&&end.scene==='campus'&&end.pace);
      if(i)assert.deepEqual(rows.map(r=>r.pos),runs[0].rows.map(r=>r.pos));
    }
    assert(!info.errors.length&&!info.crashes.length);
  }catch(e){await diagnostics(p,path.join(out,'failed'));throw e}finally{await session.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
