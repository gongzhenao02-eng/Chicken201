import assert from 'node:assert/strict';
import {lightPuzzle} from '../../../dku-online/native/arcade109.mjs';

// Every reachable orientation must admit a solution by incremental assists.
// Check manually found mirror turns independently of the assist and victory UI.
const solutions=[[0],[0,1,2],[0,1,2,4,5]];
let count=0;
for(const [stage,moves] of solutions.entries()){
  const start=lightPuzzle(stage),n=start.mirrors.length;
  assert.equal(start.trace().won,false);
  const orientations=start.tilt.slice();
  for(const move of moves)start.flip(move);
  const result=start.trace();
  assert.equal(result.won,true);assert.equal(result.lit.size,n);
  assert.deepEqual(result.path.at(-1),[7,start.to]);
  assert.equal(start.assist(),-1);
  let wins=0;
  for(let mask=0;mask<2**n;mask++){
    const board=lightPuzzle(stage);
    assert.deepEqual(board.tilt,orientations);
    for(let i=0;i<n;i++)if(mask&(1<<i))board.flip(i);
    const {path,won}=board.trace();
    const [x,y]=path.at(-1);
    assert.ok(x===7||x===-1||y===-1||y===5);
    assert.equal(won,x===7&&y===board.to);
    if(won)wins++;
    for(let i=0;i<n&&!board.trace().won;i++){
      const before=board.tilt.slice();
      assert.ok(board.assist()>=0);
      assert.equal(before.filter((v,j)=>board.tilt[j]!==v).length,1);
    }
    assert.equal(board.trace().won,true);
    count++;
  }
  assert.equal(wins,1);
}
console.log('PASS Borrowed Light · 3 unique paths, manual solutions, independent resets and one-step assists from all',count,'orientations');
