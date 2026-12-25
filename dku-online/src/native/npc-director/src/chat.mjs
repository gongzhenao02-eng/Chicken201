import {npcWords} from './authoring.mjs';
import {routineAt} from './routines.mjs';
import {factsFrom,memoryReply} from './memory.mjs';

export function chatTurn(question,row,lang,time,memory={}) {
 const {n}=row,p=n.profile??{},zh=lang==='zh',t=(en,cn)=>zh?cn:en;
 const local=v=>npcWords(v,lang);
 const line=id=>local(n.conversations?.[0]?.nodes.find(x=>x.id===id)?.say);
 const q=question.trim().toLowerCase().replace(/[?？!！。\.]+$/u,'');
 const matches=v=>v&&[v.en,v.zh].some(x=>x&&q===x.toLowerCase().replace(/[?？!！。\.]+$/u,''));
 // An authored question can look like a name declaration in either language.
 const exact=p.replies?.find(r=>matches(r.label));
 if(exact)return {answer:local(exact.say)};
 if(matches(p.topic)&&p.interests)return {answer:local(p.interests)};
 const facts=factsFrom(question);
 const remembered=memoryReply(question,memory,lang,p.memory!==false,facts);
 if(remembered)return {answer:remembered,facts};
 return {answer:respond()};

 function respond(){
  if(/schedule|where are you|what are you doing|when (?:do|are|will) you|\b(plans?|next|today)\b|日程|安排|几点|你在哪|你要去|下一站|今天/.test(q)){
   const {now,next}=routineAt(n,time);
   if(!now)return t('I’m free today.','我今天有空。');
   const activity=(row.route&&!row.route.done?t('On my way · ','在路上 · '):'')+local(now.activity);
   return next===now?activity:activity+t('. Next at ','。下一站 ')+next.at+' · '+local(next.activity);
  }
  const tokens=new Set(q.split(/[^a-z0-9]+/));
  const match=p.replies?.find(r=>r.keywords.some(k=>/^[a-z0-9]+$/.test(k)?tokens.has(k):q.includes(k)));
  if(match)return local(match.say);
  if(/hobb|interest|free time|like to do|爱好|兴趣|喜欢做/.test(q)&&p.interests)return local(p.interests);
  if(/your name|who are you|你是谁|叫什么/.test(q))return t('I’m '+local(n.name)+'. ','我是'+local(n.name)+'。')+local(p.interests);
  if(/\b(hi|hey|hello|morning|afternoon|evening)\b|你好|嗨|早上好/.test(q))
   return local(memory.visits?p.returning:p.greeting)||t('Hey, I’m '+local(n.name)+'!','嗨，我是'+local(n.name)+'！');
  if(/thank|谢谢|多谢/.test(q))return t('Anytime! Enjoy your walk.','不客气，逛得开心！');
  if(/\b(bye|goodbye|see you)\b|再见|回头见/.test(q))return t('See you around!','回头见！');
  if(/direction|how (do|can) i get|way to|怎么走|路线/.test(q))return t('Mark your destination on the map for a walking route.','在地图上标记目的地就能看到步行路线。');
  if(/tip|advice|建议|提示/.test(q)&&line('tip'))return line('tip');
  if(/where|here|what is|哪|这里|介绍/.test(q)&&line('about'))return line('about');
  if(p.fallback)return local(p.fallback);
  const ideas=p.replies?.filter(r=>r.label).slice(0,2).map(r=>local(r.label));
  if(ideas?.length)return t('How about a different question? ','换个话题吧。')+ideas.join(' / ');
  return t('Ask me about this place or my plans.','可以问问这里或我的安排。');
 }
}

export function characterContext(d,row,lang,title) {
  const n=row.n,p=n.profile??{},m=d.memory(row),time=d.clock();
  const {now,next}=routineAt(n,time);
  const local=v=>npcWords(v,lang);
  const traveling=row.route&&!row.route.done;
  const activity=[time,traveling?(lang==='zh'?'正在路上':'On the way'):'',local(now?.activity),next&&next!==now?next.at+' '+local(next.activity):''].filter(Boolean).join(' · ');
  const line=id=>local(n.conversations?.[0]?.nodes.find(x=>x.id===id)?.say);
  const memory=m.visits?('Previous encounters: '+m.visits+(m.preference?', study preference: '+m.preference:'')):'';
  const interest=local(p.interests);
  return {name:local(n.name),role:local(n.role),personality:local(p.personality),interests:interest,
    location:row.scene+' / usual post: '+title(n.place),memory,activity:activity.slice(0,600),
    language:lang, facts:[line('about')||local(n.lines?.[0]?.reply),line('tip')].filter(Boolean).join(' ').slice(0,600)};
}

export async function ask({question,row,card,memory,time,turns,online,signal,request=globalThis.fetch}) {
  const local=()=>({answer:chatTurn(question,row,card.language,time??"08:00",memory).answer,source:'local'});
  if(online!==true||row.n.profile?.ai===false||globalThis.navigator?.onLine===false||
     globalThis.location?.protocol==='file:'||signal?.aborted)return local();
  const controller=new AbortController(),stop=()=>controller.abort();
  const timer=setTimeout(stop,8500);
  signal?.addEventListener('abort',stop,{once:true});
  try{
    const matched=row.n.profile?.replies?.find(r=>r.keywords.some(k=>question.toLowerCase().includes(k)));
    const facts=[npcWords(matched?.say,card.language),card.facts].filter(Boolean).join(' ').slice(0,600);
    const response=await request('/api/npc/chat',{method:'POST',redirect:'error',credentials:'omit',
      cache:'no-store',signal:controller.signal,headers:{'Content-Type':'application/json','X-DKU-NPC':'1'},
      body:JSON.stringify({...card,facts,text:question,turns:turns.slice(-2)})});
    if(!response.ok)return local();
    const {reply}=await response.json();
    if(typeof reply!=='string'||!reply.trim()||reply.length>480)return local();
    return {answer:reply,source:'DeepSeek'};
  }catch{return local();}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);}
}
