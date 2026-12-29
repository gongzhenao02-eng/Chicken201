// Run with node tests/native/v87/rally111.mjs after the Web build.
import assert from 'node:assert/strict';
import {serve111,sixUp} from '../../../dku-online/native/rally111.mjs';

const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
for(let aim=2;aim<=8.5;aim+=.5){
  const serve=serve111(aim,1,aim);
  assert.equal(serve.score,100);assert(!serve.fault);
  near(serve.at(serve.time).x,aim);near(serve.at(serve.time).y,.105);
  const p=serve.at(0),q=serve.at(.1),r=serve.at(.2);
  near(r.x-2*q.x+p.x,0);near(r.y-2*q.y+p.y,-.0981);
  const net=serve.at(-p.x*.1/(q.x-p.x));
  near(net.x,0);assert(net.y>=2.43+.105);
}
assert.equal(serve111(5,1,5.5).score,65);
assert.equal(serve111(5,1,7).score,25);
assert.equal(serve111(3,.6,3).fault,'net');
assert.equal(serve111(8.5,1.4,8.5).fault,'out');
assert.equal(serve111(5,.31,5).fault,'drop');
for(const x of [2,2.5,3,4,5,6,7,7.5,8,8.5]){
  for(let i=0;i<=190;i++){
    const s=serve111(x,i/100,5);
    assert(s.time>0&&s.time<3);
    near(s.at(s.time).y,.105);
    assert([0,25,65,100].includes(s.score));
    assert.equal(!!s.fault,s.score===0);
    assert.equal(s.x<=0||s.x>9,!!s.fault);
    for(let j=0;j<=20;j++)assert(s.at(s.time*j/20).y>.10499);
  }
}
for(const missed of [false,true]){
  const g=sixUp();
  const goals=[5,7,3.5,8,2.5,6.5],seconds=[1.24,1.19,1.1,1.02,.94,.86];
  for(let i=0;i<6;i++){
    assert.equal(g.phase,'ready');assert.equal(g.index,i);assert.equal(g.target,goals[i]);
    g.aimAt(-9);assert.equal(g.aim,2);g.aimAt(400);assert.equal(g.aim,8.5);
    g.aimAt(goals[i]-.12);g.go();g.aimAt(4);
    assert.equal(g.phase,'toss');assert.equal(g.aim,goals[i]);
    if(missed)g.advance(3);
    else{
      for(let j=0;j<50;j++)g.advance(seconds[i]/50);
      near(g.u,1);g.go();
    }
    assert.equal(g.phase,'flight');g.go();g.advance(NaN);g.advance(-.02);
    assert.equal(g.scores.length,i);
    g.advance(4);assert.equal(g.phase,i===5?'complete':'result');
    assert.equal(g.total,missed?0:(i+1)*100);
    assert.equal(g.scores.length,i+1);g.go();
  }
  g.advance(3);g.go();assert.equal(g.phase,'complete');assert.equal(g.scores.length,6);
}
console.log('PASS Six Up, 14 aims, 1910 flight and fault checks, net clearance, timing, six misses and six bullseyes');
