import {buildingInfo} from './campus-lines.mjs';
const firstLooks={
 'academic-building':'Cozy Knitwear',
 'library':'Cardigan and Tote',
 'innovation-building':'Maker',
 'sports-complex':'Varsity Jacket',
 'student-center':'Campus Event',
 'conference-center':'Smart Casual',
 'water-pavilion':'Sol',
};
const normal=s=>(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function createCastDefaults(buildings,cast=[]){
 const students=cast.filter(c=>c.skinned);
 const list=students.length?students:cast;
 return Object.fromEntries(buildings.map((b,i)=>{
  const site=b.id.replace(/^place:/,'');
  const target=firstLooks[site];
  const character=(target&&list.find(c=>normal(c.label||c.en)===normal(target)))||list[i%list.length];
  const row={cast:character?.id??null,name:{en:b.en+' Guide',zh:b.zh+'向导'}};
  const info=buildingInfo[site];if(info)row.info={en:info[0],zh:info[1]};
  if(b.siteKind==='building')row.reminder={en:'Before you head in, check the room number and time on your event notice. The signs inside can help with the last bit.',zh:'进去前先看一眼活动通知，确认时间和房间号。到了里面，再跟着指示牌走。'};
  return [b.id,row];
 }));
}
