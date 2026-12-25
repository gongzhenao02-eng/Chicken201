import {npcWords} from './authoring.mjs';
import {routineAt} from './routines.mjs';

export function preference(text) {
  if(/\b(i (?:like|prefer|want|love) (?:a )?(?:quiet|silent))\b|我(?:喜欢|想要|偏好)安静/i.test(text))return 'quiet';
  if(/\bi (?:like|prefer|want|love) (?:a )?(?:group|company|studying together)\b|我喜欢(?:小组|一起)/i.test(text))return 'group';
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

export function localAnswer(question,row,card,memory) {
  const p=row.n.profile??{},zh=card.language==='zh',local=v=>npcWords(v,card.language);
  const t=(en,cn)=>zh?cn:en;
  const q=question.trim().toLowerCase();
  const pref=preference(q);
  if(pref)return pref==='quiet'?t('A quiet corner, then. I’d start with the Library.','想要安静一点呀，我会先去图书馆看看。'):
     t('I like studying together too. Try looking up group rooms in the Library.','我也喜欢一起学习。可以看看图书馆的小组学习室。');
  if(/remember|last time|记得|上次/.test(q)){
    if(memory.preference==='quiet')return t('You told me you like quiet study spots. Did you find one?','我记得你喜欢安静的自习角落。找到了吗？');
    if(memory.preference==='group')return t('You like studying with company. How’s your group doing?','你喜欢一起学习。小组最近怎么样？');
    return memory.visits?t('We’ve talked before. How have you been?','我们聊过呀。最近怎么样？'):t('We’re just getting acquainted. What do you like doing?','我们刚认识呢。你有什么爱好？');
  }
  if(/schedule|where are you|what are you doing|when |plan[s ]|日程|安排|几点|你在哪|你要去/.test(q))
    return card.activity.length>5?card.activity:t('Today I’m helping out at ','今天我在这里帮忙：')+card.location.split(' / usual post: ').at(-1);
  const match=p.replies?.find(r=>r.keywords.some(k=>q.includes(k)));
  if(match)return local(match.say);
  if(/hobb|interest|free time|like to do|爱好|兴趣|喜欢做/.test(q)&&card.interests)return card.interests;
  if(/your name|who are you|你是谁|叫什么/.test(q))return t('I’m ','我是')+card.name+' · '+card.role+'. '+card.interests;
  if(/\b(hi|hey|hello|morning|afternoon|evening)\b|你好|嗨|早上好/.test(q))
    return local(memory.visits?p.returning:p.greeting)||t('Hi, I’m ','你好，我是')+card.name+'! '+card.interests;
  if(/thank|谢谢|多谢/.test(q))return t('Anytime! Enjoy the rest of your walk.','不客气，祝你逛得开心！');
  const line=id=>local(row.n.conversations?.[0]?.nodes.find(x=>x.id===id)?.say);
  if(/direction|how (do|can) i get|way to|怎么走|路线/.test(q))return t('Open the map and search for your destination. Mark it to see a walking route.','打开地图搜索目的地，标记后就能看到步行路线。');
  if(/tip|advice|建议|提示/.test(q)&&line('tip'))return line('tip');
  if(/where|here|what is|哪|这里|介绍/.test(q)&&line('about'))return line('about');
  return local(p.fallback)||t('I’m not sure about that. Ask me about this place, my plans, or my hobbies.',
    '这个我不太确定。你可以问问这里的情况、我的安排或爱好。');
}

export async function ask({question,row,card,memory,turns,online,signal,request=globalThis.fetch}) {
  const local=()=>({answer:localAnswer(question,row,card,memory),source:'local'});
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
