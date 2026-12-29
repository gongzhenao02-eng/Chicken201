import assert from 'node:assert/strict';
import {courtDrill} from '../../../dku-online/src/native87/drills111.mjs';

const attempts=[1.2,1.03,.86];
for(const [offset,expected] of [[0,100],[.034,100],[.06,70],[-.10,35],[.18,0],[-.24,0]]){
  for(const reverse of [false,true]){
    const game=courtDrill('hoops');
    for(let i=0;i<3;i++){
      assert.equal(game.index,i-Number(i>0));
      game.act('go');assert.equal(game.phase,'aim');assert.equal(game.index,i);
      const aim=game.target+offset;
      game.advance(attempts[i]*(reverse?2-aim:aim));
      assert(Math.abs(game.meter-aim)<1e-8);
      game.act('go');
      assert.equal(game.score,expected*(i+1));assert.equal(game.shots[i].points,expected);
      assert.equal(game.phase,i===2?'complete':'result');
    }
    game.act('go');assert.equal(game.shots.length,3);
  }
}
const seen=new Set();
for(let i=0;i<4;i++)for(let j=0;j<3;j++)for(let k=0;k<2;k++){
  for(const right of [0,1,2,3,4]){
    const nums=[(i+.5)/4,(j+.5)/3,(k+.5)/2];
    const game=courtDrill('flight',()=>nums.shift());
    const p=game.order;seen.add(p.join(''));
    assert.deepEqual(p.slice().sort(),[1,2,3,4]);
    game.act('2');assert.equal(game.answers.length,0);
    game.act('go');assert.equal(game.phase,'watch');
    for(let c=0;c<4;c++){
      game.advance(.1);assert.equal(game.cue,p[c]);
      game.act('4');assert.equal(game.answers.length,0);
      game.advance(.65);assert.equal(game.cue,0);
      game.advance(.15);
    }
    game.advance(.01);assert.equal(game.phase,'recall');
    game.act('go');assert.equal(game.phase,'watch');game.advance(4);
    game.act('9');assert.equal(game.answers.length,0);
    for(let c=0;c<4;c++){
      game.act(String(p[(c+(c<right?0:1))%4]));
      game.act('go');assert.equal(game.answers.length,c+1);
    }
    assert.equal(game.phase,'complete');assert.equal(game.score,100*right);
    game.act('1');assert.equal(game.answers.length,4);
  }
}
assert.equal(seen.size,24);
console.log('PASS Off the Glass, 3 shots and 4 scoring bands in both directions. Back to Base, all 24 permutations, all 5 totals and cue/replay guards.');
