import assert from 'node:assert/strict';
import {deal,combine,solve,value,won,challenges} from '../../../dku-online/src/native87/twentyfour109.mjs';
const levels=new Set();
for(const [i,nums] of challenges.entries()){
 const h=deal(nums),seen=nums.slice().sort((a,b)=>a-b).join(' ');
 assert(!levels.has(seen));levels.add(seen);
 const solution=solve(h);assert.equal(solution.length,3);
 let r=h;
 for(const move of solution){
  const prior=r;r=combine(r,...move);
  assert.equal(prior.length-r.length,1);
  assert(!r.some(x=>!Number.isSafeInteger(x.n)||!Number.isSafeInteger(x.d)||x.d<1));
  if(!won(r))assert(solve(r));
 }
 assert(won(r));
 if(i<15)assert.equal(solve(h,true),null,'must require fractions '+i);
 else assert(solve(h,true));
}
assert.equal(levels.size,24);
assert.deepEqual(challenges.slice(0,2),[[7,3,3,7],[1,4,5,6]]);
const use=(nums,steps)=>steps.reduce((h,m)=>combine(h,...m),deal(nums));
assert(won(use(challenges[0],[[1,'÷',0],[0,'+',2],[0,'×',1]])));
assert(won(use(challenges[1],[[2,'÷',1],[2,'−',0],[0,'÷',1]])));
assert(won(use([1,4,5,6],[[0,'−',3],[0,'×',2],[1,'−',0]]))===false);
const zero=combine(deal([3,3,7,7]),0,'−',1);
assert.equal(combine(zero,0,'÷',2),null);
assert.equal(combine(zero,0,'+',0),null);
assert.equal(combine(zero,0,'^',1),null);
assert.equal(value(use([3,4,6],[[0,'−',1],[0,'÷',1]])[0]),'-6');
assert.equal(solve(deal([1,1,1,1])),null);
assert(!won(deal([24,1])));
console.log('PASS 24 distinct solvable challenges, 15 fraction-only including both requested sets, exact signs, zero, duplicate tile identities, hints and order.');
