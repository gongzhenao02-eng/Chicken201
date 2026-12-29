// Character cards contain public game data only. Imported files never run code.
import {checkedId} from './director.mjs';

const fields = ['personality','interests','topic','greeting','returning','fallback'];
function check(value, message) {
  if (!value) throw Error(message);
}
function object(v) { return v && typeof v==='object' && !Array.isArray(v); }
function only(v, allowed) {
  check(object(v),'Expected a JSON object.');
  for(const key of Object.keys(v)) check(allowed.includes(key),'Unknown character field: '+key);
}
function words(input) {
  const v=typeof input==='string'?{en:input}:input;
  only(v,['en','zh']);
  const out={};
  for(const [lang,s] of Object.entries(v)){
    check(typeof s==='string' && s.length<=450,'Use up to 450 characters per language.');
    out[lang]=s.trim();
  }
  check(out.zh||out.en,'Provide English or Chinese text.');
  return out;
}
export function normalizeProfile(p) {
  only(p,[...fields,'ai','memory','replies','schedule']);
  const result={};
  for(const k of fields) if(p[k]!=null) result[k]=words(p[k]);
  // Discard the retired flag on older saved cards.
  if(p.memory!=null) {
    check(typeof p.memory==='boolean','memory must be true or false.');
    result.memory=p.memory;
  }
  if(p.replies!=null) {
    check(Array.isArray(p.replies)&&p.replies.length<=40,'Provide up to 40 local replies.');
    result.replies=p.replies.map(r=>{
      only(r,['keywords','say','label']);
      check(Array.isArray(r.keywords)&&r.keywords.length>0&&r.keywords.length<=24 &&
        r.keywords.every(k=>typeof k==='string'&&k.trim()&&k.length<=50),'Each reply needs 1–24 short keywords.');
      return {...(r.label!=null?{label:words(r.label)}:{}),keywords:r.keywords.map(k=>k.trim().toLowerCase()),say:words(r.say)};
    });
  }
  if(p.schedule!=null) {
    check(Array.isArray(p.schedule)&&p.schedule.length<=24,'Provide up to 24 daily stops.');
    let last='';
    result.schedule=p.schedule.map(stop=>{
      only(stop,['at','activity','destination','speed']);
      const {at,destination:d}=stop;
      if(stop.speed!==undefined)check(Number.isFinite(stop.speed)&&stop.speed>=0.1&&stop.speed<=6,
        'Use a travel speed between 0.1 and 6 metres per second.');
      check(typeof at==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(at)&&at>last,'Put unique HH:MM times in ascending order.');
      last=at;
      if(d!=null&&d!=='home'){
        only(d,['scene','x','y']);
        checkedId(d.scene,'Destination scene');
        check(d.scene!=='academic-building'&&Number.isFinite(d.x)&&Number.isFinite(d.y),
          'Use a standard scene and numeric map coordinates. The separate AB tour is unsupported.');
      }
      return {at,activity:words(stop.activity),...(d!=null?{destination:d}:{}),
        ...(stop.speed!==undefined?{speed:stop.speed}:{})};
    });
  }
  return result;
}

export function expandCards(pack, defaults) {
  only(pack,['version','characters']);
  check(pack.version===3&&Array.isArray(pack.characters)&&pack.characters.length<=200,'Expected version 3 and a characters array.');
  const byId=new Map(defaults.map(n=>[n.id,n]));
  const seen=new Set();
  return pack.characters.map(card=>{
    only(card,['id','name','role','cast','place','scene','movement','profile','lines','conversations']);
    const id=checkedId(card.id,'Character ID');
    check(!seen.has(id),'Duplicate character '+id);
    seen.add(id);
    const base=byId.get(id);
    check(base||card.place&&card.cast&&card.name,'New characters need a place, cast and name.');
    const n={...base,...card};
    for(const k of ['name','role'])if(card[k]!=null)n[k]=words(card[k]);
    if(Object.hasOwn(card,'profile'))check(object(card.profile),'Expected a profile object for '+id+'.');
    n.profile=normalizeProfile({...base?.profile,...card.profile});
    return n;
  });
}
