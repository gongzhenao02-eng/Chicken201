import assert from 'node:assert/strict';
import {objectState} from '../../../dku-online/native/objects109.mjs';

const pairs={
 A:['plus','plus'],B:['flip','right'],C:['next','next'],
 D:['cw','cw'],E:['wood','metal'],H:['arrive','return']
};
for(const [a,[first,last]] of Object.entries(pairs)){
 const ready=(...actions)=>objectState(a,actions).ready;
 assert.equal(ready(),false);
 assert.equal(ready(first),false);
 assert.equal(ready(last),false);
 assert.equal(ready('win'),false);
 assert.equal(ready(first,last),true);
 assert.equal(ready('noop',first,last),true);
 assert.equal(ready(),false);
}
assert.deepEqual(objectState('A',Array(5).fill('minus')),objectState('A'));
assert.equal(objectState('A',Array(3).fill('minus')).ready,true);
assert.equal(objectState('B',['right','flip','flip']).ready,false);
assert.equal(objectState('B',['flip','left','right','right','left']).ready,true);
assert.equal(objectState('C',Array(8).fill('prev')).n,-2);
assert.equal(objectState('C',Array(8).fill('next')).ready,true);
assert.equal(objectState('D',Array(4).fill('ccw')).ready,true);
assert.equal(objectState('E',['metal','wood']).ready,false);
assert.equal(objectState('E',['wood','metal','rewind']).ready,false);
assert.equal(objectState('H',['return','arrive']).ready,false);
assert.equal(objectState('H',['return','arrive','return']).ready,true);
console.log('PASS six lobby objects, guarded confirmation, alignment, range stops, order, retries and independent replays');
