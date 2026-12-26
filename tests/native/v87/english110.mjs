// Content checks pair with portable110.cjs (real buttons and the offline bundle).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {identities} from '../../../dku-online/native/names110.mjs';
import {stories} from '../../../dku-online/native/secrets109.mjs';
import relay from '../../../dku-online/native/relay-data105.mjs';
import {plans} from '../../../dku-online/native/plans102.mjs';

const ids='ABCDEFGH';
assert.equal(Object.keys(identities).join(''),ids);
assert.equal(relay.chapters.map(c=>c.letter).join(''),ids);
assert.deepEqual(relay,JSON.parse(readFileSync('shared/gallery94/relay105.json')));
const names=new Set(),han=/\p{Script=Han}/u;
const former=/\b(?:Cheng He|Chi An|Wen Yao|Yao|Yu Qing|Cen Yu|Shao|Liang He|Qian|Meng|Lu|Mei|Tang|Ji|Ayu|Xiaoman|Autumn Post|Ginkgo Post|Neon Arcade|Cloud Station|Midnight Kitchen|Time Cinema)\b/;
function english(text){
 assert.equal(typeof text,'string');
 assert.match(text,/[a-z]/i);
 assert.doesNotMatch(text,han);
 assert.doesNotMatch(text,former);
}
let count=0;
function pairs(obj){
 if(Array.isArray(obj)&&obj.length===2&&obj.every(x=>typeof x==='string')){
  assert(obj[0].trim());english(obj[1]);count++;
 }else if(obj&&typeof obj==='object'){
  for(const value of Object.values(obj))pairs(value);
 }
}
for(const a of ids){
 const unit=identities[a],{hall,keeper,guest,main,tale,prize}=unit;
 for(const text of [hall,keeper,guest,main,tale,prize]){
  english(text);assert(!names.has(text),text);names.add(text);
 }
 const chapter=relay.chapters[ids.indexOf(a)];
 assert.equal(chapter.name[1],keeper);
 assert(chapter.task[1].includes(hall)&&chapter.task[1].includes(keeper.split(' ')[0]));
 if(a==='F')continue;
 const d=stories[a];
 assert.equal(d.name[1],guest);assert(d.name[0].includes(guest));
 assert.equal(d.title[1],tale);assert.equal(d.reward[1],prize);
 pairs(plans[a].name);pairs(d);
}
pairs(relay);
const art=JSON.parse(readFileSync('dku-online/native/gallery94/catalog.json'));
assert.equal(art.length,35);
for(const row of art)for(const key of ['en','artist','hintEn','museum'])english(row[key]);
assert(count>300);
console.log('PASS 8 halls, 16 distinct English names, 16 story titles, 8 keepsakes,',count,'bilingual entries and 35 artwork records');
