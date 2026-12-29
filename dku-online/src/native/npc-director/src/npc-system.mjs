const locales=['en','zh']; const allowed=['greet','guide','info','reminder']; const pair=(en,zh)=>({en,zh});
const hints={
 greet:pair('Need a hand?','需要帮忙吗？'),
 guide:pair('This way!','这边走！'),
 info:pair('Good to know','这里有个小提示'),
 reminder:pair('Quick reminder','小提醒')
};
export const npcTalkHint=(lang='en')=>lang==='zh'?'和向导聊聊':'Talk to guide';
const clean=v=>typeof v==='string'?v.trim().slice(0,1200):'';
const position=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)?[...v]:null;
export const textFor=(v,lang='en')=>typeof v==='string'?v:(v?.[lang]||v?.en||v?.zh||'');
export function normalizeBuilding(b){
 if(!b||typeof b.id!=='string'||!b.id.trim())throw Error('Building requires an ID');
 const en=clean(b.en||b.name?.en||b.label||b.id),zh=clean(b.zh||b.name?.zh||en);
 return {...b,id:b.id.trim(),en,zh,anchor:position(b.anchor||b.position),mapPin:position(b.mapPin)};
}
export function createNpcSystem({buildings,defaults={},storage=null,storageKey='dku-npc-pack-v1'}){
 const rows=buildings.map(normalizeBuilding);const index=new Map(rows.map(b=>[b.id,b]));
 if(index.size!==rows.length)throw Error('Duplicate building IDs');
 let edits=Object.create(null);let volatile=false;const reminderSeen=new Set();
 try{const v=JSON.parse(storage?.getItem(storageKey)||'{}');if(v&&typeof v==='object')for(const [id,e] of Object.entries(v))if(index.has(id))edits[id]=e}catch{}
 function normalizedEdits(raw){
  if(!raw||Object.getPrototypeOf(raw)!==Object.prototype||Array.isArray(raw))throw Error('Expected a JSON object of building overrides.');
  const result={};
  if(raw.remindOnArrival!=null){if(typeof raw.remindOnArrival!=='boolean')throw Error('Arrival reminder must be true or false.');result.remindOnArrival=raw.remindOnArrival;}
  for(const k of ['name',...allowed]){
   if(raw[k]==null)continue;
   if(typeof raw[k]!=='object'||Array.isArray(raw[k]))throw Error(k+' must have en and/or zh text.');
   const t=Object.fromEntries(locales.map(l=>[l,clean(raw[k][l])]).filter(([,v])=>v));
   if(Object.keys(t).length)result[k]=t;
  }
  if(raw.cast!=null){if(typeof raw.cast!=='string'||!/^[a-zA-Z0-9_-]{1,64}$/.test(raw.cast))throw Error('Invalid cast ID');result.cast=raw.cast;}
  if(Object.hasOwn(raw,'anchor')){const xyz=position(raw.anchor);if(raw.anchor!==null&&!xyz)throw Error('Anchor must be [x,y,z] or null');result.anchor=xyz;}
  return result;
 }
 const save=()=>{try{storage?.setItem(storageKey,JSON.stringify(edits));volatile=false}catch{volatile=true}return !volatile};
 const take=(id)=>{const b=index.get(id);if(!b)throw Error('Unknown building: '+id);return b};
 function resolve(id){const b=take(id),d=defaults[id]||{},e=edits[id]||{};const name={...(d.name||{}),...(e.name||{})};
  return {building:b,remindOnArrival:e.remindOnArrival??d.remindOnArrival??false,name:{en:name.en||'Campus guide',zh:name.zh||'校园向导'},cast:e.cast||d.cast||b.cast||null,
   anchor:Object.hasOwn(e,'anchor')?position(e.anchor):(position(d.anchor)||b.anchor),lines:Object.fromEntries(allowed.map(k=>[k,{...(d[k]||{}),...(e[k]||{})}]))};
 }
 function basics(b){
  return {
   greet:pair('Hey, welcome to '+b.en+'! Want to know what’s here, or need a hand finding your way?', '你好，欢迎来到'+b.zh+'！想了解这里，还是需要我帮你找路？'),
   guide:pair('Looking for '+b.en+'? I can point out the building on the campus map. Check the signs when you get there.', '要去'+b.zh+'吗？我可以在校园地图上帮你标出来。到了以后，跟着现场的指示牌走就好。'),
   info:pair(textFor(b.info,'en')||'You’re looking at '+b.en+'. For current hours or room access, check the posted notice or the campus directory.',textFor(b.info,'zh')||'这里是'+b.zh+'。开放时间或房间出入安排，以现场公告和校园目录为准。'),
   reminder:pair('Quick reminder: before heading over, double-check the room and time in your event notice.','小提醒：出发前看一眼活动通知，确认时间和房间。')
  };
 }
 function interact(id,intent='greet',lang='en'){
  if(!allowed.includes(intent))throw Error('Unknown NPC intent');
  const n=resolve(id),b=n.building,locale=lang==='zh'?'zh':'en',specific=n.lines[intent][locale];
  const destination=b.mapPin||n.anchor;
  const text=specific||((intent==='guide'&&!destination)
   ?textFor(pair('Find '+b.en+' by name in the campus directory. I don’t have a verified map marker for it yet.','可以在校园目录里搜索'+b.zh+'。这个地点的地图标记还没有确认。'),locale)
   :textFor(basics(b)[intent],locale));
  return {id,intent,locale,speaker:textFor(n.name,locale),text,hint:textFor(hints[intent],locale),cast:n.cast,waypoint:intent==='guide'&&destination?{id,label:locale==='zh'?b.zh:b.en,position:destination}:null};
 }
 return {
  buildings:rows.slice(),resolve,interact,
  arrivalReminder(id,lang='en'){if(!resolve(id).remindOnArrival||reminderSeen.has(id))return null;reminderSeen.add(id);return interact(id,'reminder',lang)},
  nearby(xyz,radius=3){const p=position(xyz);if(!p||!Number.isFinite(radius)||radius<0)return [];return rows.flatMap(b=>{const a=resolve(b.id).anchor;if(!a)return [];const distance=Math.hypot(...a.map((v,i)=>v-p[i]));return distance<=radius?[{id:b.id,distance}]:[]}).sort((a,b)=>a.distance-b.distance)},
  override(id,value){take(id);edits[id]=normalizedEdits(value);reminderSeen.delete(id);return save()},
  reset(id){take(id);delete edits[id];reminderSeen.delete(id);return save()},
  exportEdits(){return structuredClone(edits)},
  importEdits(input){if(!input||Object.getPrototypeOf(input)!==Object.prototype)throw Error('Expected a building override map');const next=Object.create(null);for(const [id,v] of Object.entries(input)){take(id);next[id]=normalizedEdits(v)}edits=next;reminderSeen.clear();return save()}
 };
}
export function mountNpcSystem(host,system){
 if(typeof host?.showDialogue!=='function')throw Error('Host must supply showDialogue');
 let open=false;
 return {
  nearby:(position,radius)=>system.nearby(position,radius),
  async talk(id,intent='greet',locale='en'){const response=system.interact(id,intent,locale);if(!open){host.setMovementEnabled?.(false);open=true;}
   try{await host.showDialogue(response);return response}catch(error){if(open){open=false;host.setMovementEnabled?.(true)}throw error}},
  mark(id,lang='en'){const p=system.interact(id,'guide',lang).waypoint;return p?(host.setWaypoint?.(p)??true):false},
  close(){if(!open)return;open=false;try{host.hideDialogue?.()}finally{host.setMovementEnabled?.(true)}},
 };
}
