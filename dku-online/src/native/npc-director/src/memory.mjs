// A bounded set of explicit facts. Never persist chat transcripts.
export const fields=['nickname','subject','hobby','place','preference'];
const patterns=[
 ['nickname',/^(?:please call me |call me |my (?:nick)?name is |叫我|我叫|我的名字是)\s*(.+)$/iu],
 ['subject',/^(?:i study |my major is |i major in |我的专业是|我主修)\s*(.+)$/iu],
 ['hobby',/^(?:my hobby is |i enjoy |my favorite hobby is |我的爱好是|我爱好)\s*(.+)$/iu],
 ['place',/^(?:my favou?rite (?:campus )?(?:spot|place) is |我最喜欢的地方是|我最喜欢的校园地点是)\s*(.+)$/iu]
];
export function preference(text) {
 if(/\bi (?:like|prefer|want|love) (?:a )?(?:quiet|silent)\b|我(?:喜欢|想要|偏好)安静/i.test(text))return 'quiet';
 if(/\bi (?:like|prefer|want|love) (?:a )?(?:group|company|studying together)\b|我喜欢(?:小组|一起)/i.test(text))return 'group';
}
function valid(k,v){
 if(k==='preference')return v==='quiet'||v==='group';
 return typeof v==='string'&&v.length<=(k==='nickname'?30:60)&&/^[\p{L}][\p{L}\p{M} '’&-]*$/u.test(v)&&
  !/sk-|password|api key|secret|token|密码|密钥/i.test(v);
}
export function factsFrom(input){
 const text=input.trim().replace(/[.!。！]+$/u,'').trim();
 // Several Chinese questions begin with the same words as declarations.
 if(/[?？]$/.test(text)||/^(?:我叫|我的名字是|我的专业是|我的爱好是|我最喜欢的(?:校园)?地方是)\s*(?:什么|啥|哪|谁)/u.test(text))return null;
 for(const [key,re] of patterns){
  const m=re.exec(text);
  if(m)return valid(key,m[1])?{[key]:m[1]}:{};
 }
 const p=preference(input);
 return p?{preference:p}:null;
}
export function cleanFacts(data){
 const out={};
 for(const field of fields)if(valid(field,data?.[field]))out[field]=data[field];
 return out;
}
export function recall(question,m,lang){
 const zh=lang==='zh',t=(a,b)=>zh?b:a;
 const direct=[
  ['nickname',/what(?:'s| is) my (?:nick)?name|who am i|我叫什么|我的名字/i],
  ['subject',/my major|what do i study|我学什么|我的专业/i],
  ['hobby',/my hobby|my hobbies|我的爱好/i],
  ['place',/my favou?rite (?:campus )?(?:spot|place)|我最喜欢的地方/i]
 ].find(([,re])=>re.test(question))?.[0];
 if(!direct&&!/remember|last time|what do you know about me|记得|上次|还记着/i.test(question))return '';
 const lines={
  nickname:t('You asked me to call you '+m.nickname+'.','你让我叫你'+m.nickname+'。'),
  subject:t('You study '+m.subject+'.','你学的是'+m.subject+'。'),
  hobby:t('You enjoy '+m.hobby+'.','你的爱好是'+m.hobby+'。'),
  place:t('Your favorite place is '+m.place+'.','你最喜欢的地方是'+m.place+'。'),
  preference:m.preference==='quiet'?t('You told me you like quiet study spots.','你喜欢安静的自习角落。'):t('You like studying with company.','你喜欢一起学习。')
 };
 if(direct)return m[direct]?lines[direct]:t('I don’t know that yet.','这件事我还不知道。');
 return fields.filter(k=>m[k]).map(k=>lines[k]).join(zh?'':' ')||
   (m.visits?t('We’ve talked before. How have you been?','我们聊过呀。最近怎么样？'):t('We’re just getting acquainted. What do you like doing?','我们刚认识呢。你有什么爱好？'));
}
export function memoryReply(question,m,lang,enabled,facts){
 const zh=lang==='zh',t=(a,b)=>zh?b:a;
 const answer=recall(question,m,lang);
 if(!facts&&!answer)return '';
 if(!enabled)return t('My memory is turned off. I won’t save personal details.','我的记忆已关闭，不会保存个人信息。');
 if(!facts)return answer;
 if(facts.nickname)return t('Nice to meet you, '+facts.nickname+'!','很高兴认识你，'+facts.nickname+'！');
 if(facts.hobby)return t('What first got you into '+facts.hobby+'?','你是怎么喜欢上'+facts.hobby+'的？');
 if(facts.subject)return t('What’s your favorite part of studying '+facts.subject+'?','学'+facts.subject+'最有趣的是什么？');
 if(facts.place)return t('What do you like most about '+facts.place+'?','你最喜欢'+facts.place+'的什么地方？');
 if(facts.preference)return facts.preference==='quiet'?t('A quiet corner, then. I’d start with the Library.','想要安静一点呀，我会先去图书馆看看。'):
  t('I like studying together too. Try looking up group rooms in the Library.','我也喜欢一起学习。可以看看图书馆的小组学习室。');
 return t('Try a short name or phrase without numbers or private details.','请使用不含数字或私人信息的简短名称或短语。');
}
