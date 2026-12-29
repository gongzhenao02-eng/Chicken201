// A conversation is opened only by the in-room NPC controls. Reading the
// casebook remotely, looking at an object, or replaying a clue cannot advance it.
// Short, non-tonal impact sounds for the rail and cup in the field recording.
// Generate the noise only on explicit playback and reuse one audio context.
let audio;
function prepareKnocks(){
  if(!globalThis.AudioContext)return;
  try{
    audio??=new AudioContext();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function knock(index){
  prepareKnocks();
  if(audio?.state!=='running')return;
  const rate=audio.sampleRate,duration=[.15,.15,.5,.18][index];
  const buffer=audio.createBuffer(1,Math.ceil(rate*duration),rate),v=buffer.getChannelData(0);
  let prev=0;
  for(let i=0;i<v.length;i++){
    const t=i/rate,noise=Math.random()*2-1;
    prev=.86*prev+.14*noise;
    v[i]=Math.exp(-6*t/duration)*(index===3?.19*(noise-prev):.68*prev);
  }
  const source=audio.createBufferSource();source.buffer=buffer;
  source.connect(audio.destination);source.start();
}

const route='ABCDEFGH';
const record=/^relay105\/(?:[0-7]\/0|8\/[012])$/;
export function relayState(j){
  const key=j.progress.find(v=>record.test(v));
  const count=Number(key?.split('/')[1]||0),ending=Number(key?.split('/')[2]||0);
  return {key,count,ending,next:ending?'':route[Math.min(count,7)]};
}
export function lobbyRelay({data,s,j,say,save,show,stop,dorm,hall,toast}){
  const pick=pair=>say(...pair);
  const chapters=data.chapters;
  const person=c=>say(c.name[1]+' · '+c.name[0],c.name[1]);
  const chapter=a=>chapters[route.indexOf(a)];
  const here=()=>hall.active()?'F':dorm.letter();
  const state=()=>relayState(j);
  const title=()=>pick(data.title);
  let pending,unsaved,cache;
  function open(a=''){
    pending={a,owner:j.progress};
    show('relay105');
  }
  function talk(a){
    if(!chapter(a)||a!==here())return false;
    open(a);return true;
  }
  function label(a){
    const st=state();
    return (st.ending?say('放映后','After the show'):st.next===a?say('联动任务','Follow the lead'):say('问起短片','Ask about the film'))+'  ·  '+title();
  }
  // This is read in the room HUD. Do not scan the whole journal each frame.
  function hint(a){
    const rows=j.progress;
    if(!cache||cache.owner!==rows||cache.len!==rows.length||cache.a!==a||cache.lang!==j.lang||
       (cache.index>=0&&rows[cache.index]!==cache.key)){
      const st=state();
      cache={owner:rows,len:rows.length,a,lang:j.lang,index:st.key?rows.indexOf(st.key):-1,key:st.key,
        text:st.next===a?say('联动任务 · 找','Quest · Find ')+person(chapter(a)):''};
    }
    return cache.text;
  }
  function write(count,ending=0){
    const st=state(),entries=j.progress;
    if(ending?st.ending||st.count!==8||count!==8||![1,2].includes(ending):st.count+1!==count||count>8)return false;
    const i=st.key?entries.indexOf(st.key):-1;
    const key='relay105/'+count+'/'+ending;
    if(i<0){
      // Leave space for the existing stamp book, room state and painter award.
      const reserve=['platform94/','rooms101/','gallery94/'].filter(prefix=>!entries.some(v=>v.startsWith(prefix))).length;
      if(entries.length+reserve>=500){
        toast(say('手记空间不足，暂时无法记录新任务。','Make space in your journal before starting this quest.'));
        return false;
      }
      entries.push(key);
    }else entries[i]=key;
    cache=null;
    unsaved=save()===false?entries:null;
    return true;
  }
  function el(parent,tag,text='',cls=''){
    const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e;
  }
  function button(parent,id,text,fn,cls=''){
    const owner=j.progress,b=el(parent,'button',text,cls);b.type='button';b.dataset.relay=id;
    b.onclick=()=>{if(owner===j.progress&&b.isConnected)fn();};return b;
  }
  function banner(parent,at='',before){
    const st=state(),end=data.endings[st.ending-1];
    const b=button(parent,'log','',()=>{before?.();open();},'relay-cover');
    const info=el(b,'span');
    el(info,'small',say('联动任务','Residence quest')+'    /    '+st.count+' · 8');
    el(info,'strong',title());
    el(info,'span',end?'✓  '+pick(end.title):pick(chapter(st.next).task));
    el(b,'b',st.ending?'✓':st.next);
    return b;
  }
  function render(parent){
    const owner=j.progress,req=pending;pending=null;
    const a=req?.owner===owner&&req.a===here()?req.a:'';
    const root=el(parent,'section','','relay-case');root.id='relay105';
    const text=(t,cls='')=>el(root,'p',t,cls);
    const act=(id,t,fn,cls='')=>button(root,id,t,fn,cls);
    function page(head,tag){
      const focus=root.childElementCount>0;
      root.replaceChildren();
      const st=state();
      const strip=el(root,'div','','relay-strip');
      el(strip,'span',tag);
      el(strip,'span',String(st.count).padStart(2,'0')+' / 08');
      const h=el(root,'h2',head);h.tabIndex=-1;
      const track=el(root,'div','','relay-track');
      [...route].forEach((l,i)=>{
        const node=el(track,'span',l,i<st.count?'punched':l===st.next?'current':'');
        if(l===st.next)node.setAttribute('aria-current','step');
      });
      if(unsaved===owner){
        const warning=text(say('进度暂存于本次游戏，关闭前请重试保存。','Only saved for this session. Retry before closing.'),'relay-error');
        const retry=act('retry',say('重试保存','Retry save'),()=>{
          if(save()!==false){unsaved=null;warning.remove();retry.remove();}
        });
      }
      if(focus){root.closest('dialog')?.scrollTo(0,0);h.focus({preventScroll:true});}
    }
    function navigation(){
      const {next}=state();if(!next)return;
      text(pick(chapter(next).task),'relay-goal');
      if(here()===next)act('resume',say('回到现场','Back to the room'),stop);
      else{
        if(s.scene==='campus')act('route',say('步行至 '+next+' 栋正门','Walk to '+next+' front entrance'),()=>dorm.route(next));
        act('travel',say('直接进入 ','Enter ')+dorm.title(next),()=>dorm.arrive(next),'quiet');
      }
    }
    function notebook(){
      const st=state(),end=data.endings[st.ending-1];
      page(title(),say('请柬   /   现场收音','INVITATION   /   LOCATION SOUND'));
      if(end){
        text(pick(end.souvenir),'relay-goal');
        act('review',pick(end.title),finale);
      }else{
        if(!st.count)text(pick(data.intro));
        if(st.count===8)text(say('八件线索都在了。找小纪决定这场放映的开场。','All eight clues are in. Ask Ji how to open the show.'));
        navigation();
      }
      if(st.count)el(root,'h3',say('随身线索 · 轻点回看','Evidence · Tap to review'));
      for(let i=st.count-1;i>=0;i--){
        const c=chapters[i];
        act('clue-'+c.letter,c.letter+'   /   '+person(c)+'   ·   '+pick(c.item),()=>receipt(c,true),'clue');
      }
      act('rooms',say('查看八栋宿舍','All eight halls'),()=>show('dorm101'),'quiet');
    }
    function receipt(c,replay=false){
      const st=state();
      page(pick(c.item),c.letter+'   /   '+person(c));
      if(replay){for(const row of c.lines)text(pick(row));text(pick(c.options[c.correct]),'relay-tag');}
      text(pick(c.reply),'relay-line');
      if(!replay&&st.count===8&&!st.ending&&here()==='H'&&a==='H'){
        act('screen',pick(data.endingQuestion),decide);
      }else if(!replay)navigation();
      act('book',say('回看已收集的线索','Review collected clues'),notebook,'quiet');
      act('close',say('收起请柬','Put away invitation'),stop,'quiet');
    }
    function decide(){
      if(a!=='H'||here()!=='H'||state().count!==8||state().ending)return notebook();
      page(pick(data.endingQuestion),'H   /   '+person(chapters[7]));
      text(say('本次选择会保存在当前档案，八个人都会记住这次放映。','Your choice stays in this profile. All eight people will remember this screening.'),'relay-goal');
      data.endings.forEach((end,i)=>act('ending-'+i,pick(end.choice),()=>{
        if(a==='H'&&here()==='H'&&write(8,i+1))finale();
      },i?'quiet':''));
      act('later',say('先等等','Decide later'),stop,'quiet');
    }
    function finale(){
      const st=state(),end=data.endings[st.ending-1];if(!end)return notebook();
      page(pick(end.title),say('散场   /   放映纪念','AFTER THE SHOW   /   KEEPSAKE'));
      for(const line of end.lines)text(pick(line));
      text(pick(end.souvenir),'relay-goal');
      text(say('再去和各栋的老朋友聊一聊，听听他们散场后怎么说。','Return to the eight residents to hear what stayed with them.'));
      act('book',say('查看请柬','View invitation'),notebook);
      act('close',say('回到游戏','Back to campus'),stop,'quiet');
    }
    // Small props work offline. Every audible fact has a text equivalent.
    function evidence(c){
      const box=el(root,'div','','relay-prop');
      const caption=el(box,'small');caption.setAttribute('aria-live','polite');
      const toggle=(off,on,changed)=>{
        let enabled=false;
        const control=button(box,'prop',off,()=>{
          enabled=!enabled;control.textContent=enabled?on:off;
          control.setAttribute('aria-pressed',String(enabled));changed(enabled);
        },'quiet');
        changed(false);
      };
      if(c.letter==='A'){
        const flap=el(box,'div','','envelope');
        toggle(say('翻到寄件面','Turn over'),say('看收件面','To the addressee'),on=>{
          caption.textContent=on?say('寄件戳 · 墨迹洇开','Sender · Ink smudged'):say('西溪木桥 · 重映请柬','Xixi Bridge · Invitation');
          flap.textContent=on?say('请勿敲击玻……','Please do not tap the gl…'):say('「第四声」亲启','For the fourth sound');
        });
      }else if(c.letter==='B'||c.letter==='E'){
        const mug=c.letter==='E';
        caption.textContent=mug?say('杯沿   /   一声脆响','Rim   /   One bright click'):say('扶手   /   短 · 短 · 长　　窗边   /   响一下','Rail   /   Short · short · long     Window   /   Click');
        const track=el(box,'div','','knocks');
        const ticks=[0,.25,.57,1.02].map((_,i)=>el(track,'i',String(i+1)));
        ticks[3].className='rim';
        const play=button(box,'listen',s.prefs.mute?say('静音 · 查看敲击顺序','Muted · Show sequence'):
          mug?say('重听杯响和原录音','Compare the cup with the recording'):say('重听四声','Replay the recording'),()=>{
          if(play.disabled)return;
          play.disabled=true;
          const hits=mug?[[0,3],[.72,0],[.97,1],[1.29,2],[1.74,3]]:[[0,0],[.25,1],[.57,2],[1.02,3]];
          hits.forEach(([delay,i])=>setTimeout(()=>{
            if(!play.isConnected||owner!==j.progress)return;
            for(const t of ticks)t.className='';
            ticks[i].className='lit';
            if(!s.prefs.mute)knock(i);
          },delay*1000));
          setTimeout(()=>{if(play.isConnected){play.disabled=false;ticks.forEach(t=>t.className='');ticks[3].className='rim';}},(hits.at(-1)[0]+.34)*1000);
        },'quiet');
        if(!s.prefs.mute)play.onpointerdown=prepareKnocks;
      }else if(c.letter==='C'||c.letter==='G'){
        const frame=el(box,'div','','timecode');
        const scrub=el(box,'input');scrub.type='range';scrub.min=0;scrub.max=18;scrub.step=1;scrub.value=11;
        scrub.setAttribute('aria-label',say('拖动查看短片时间轴','Scrub the film'));
        const sync=()=>{
          const t=Number(scrub.value);
          caption.textContent=say('放映计数器 · 拖动查看','Projection counter · Drag to inspect');
          frame.textContent='00:'+String(t).padStart(2,'0')+'   /   '+(t<10?say('黑场','Black leader'):t===10?say('黑场 · 杯响','Black · Cup click'):t<18?say('伞下的七秒','Under the umbrella'):say('收伞','Umbrella closed'));
          frame.style.backgroundColor=t<11?'#071b22':'#325d65';
        };
        scrub.oninput=sync;sync();
      }else if(c.letter==='D'){
        const strip=el(box,'div','','splice');
        for(let n=1;n<=11;n++)el(strip,'i',String(n<=4?n:n-4),n<=4?'bridge':'window');
        caption.textContent=say('拼接带   /   桥板 4 秒  ＋  窗边 7 秒','Splice   /   4 s on the bridge + 7 s at the window');
      }else if(c.letter==='F'){
        const pane=el(box,'div','','glass');
        const cup=el(pane,'span','','cup');cup.setAttribute('aria-hidden','true');
        toggle(say('用大衣挡住反光','Shade the glass'),say('移开大衣','Lift the coat'),on=>{
          pane.className='glass'+(on?' shade':'');
          caption.textContent=on?say('速写二   /   蓝边杯，松开的围裙带','Study II   /   A blue rim, apron strings untied'):say('速写一   /   并肩的两个人','Study I   /   Two figures side by side');
        });
      }else if(c.letter==='H'){
        caption.textContent=say('第九排   /   左区六座，过道右侧是小满','Row 9   /   Six seats left of the aisle. Molly sits across it.');
        const seats=el(box,'div','','seat-row');
        for(let n=1;n<=7;n++)el(seats,'i',String(n),[1,5,6].includes(n)?'empty':'');
      }
    }
    function conversation(c){
      const st=state(),idx=route.indexOf(a);
      page(person(c),a+'   /   '+title());
      if(st.ending||idx!==st.count){
        text(pick(st.ending?c.after[st.ending-1]:idx>st.count?c.early:c.reply),'relay-line');
        if(st.ending)act('review',say('回看这场放映','Review the screening'),finale);
        else if(st.count===8&&a==='H')act('screen',pick(data.endingQuestion),decide);
        else navigation();
        act('book',say('查看请柬','View invitation'),notebook,'quiet');
        return;
      }
      if(!idx)text(pick(data.intro));
      else text(say('带来  ·  ','Brought along  ·  ')+pick(chapters[idx-1].item),'relay-tag');
      for(const line of c.lines)text(pick(line),'relay-line');
      evidence(c);
      act('investigate',pick(c.question),()=>investigate(c));
      act('later',say('等一下再来','Come back later'),stop,'quiet');
    }
    function investigate(c){
      page(pick(c.question),a+'   /   '+person(c));
      const hint=text('','relay-tag');hint.setAttribute('aria-live','polite');hint.hidden=true;
      c.options.forEach((opt,i)=>{
        const b=act('pick-'+i,pick(opt),()=>{
          if(here()!==a||state().next!==a||state().count!==route.indexOf(a))return notebook();
          if(i!==c.correct){
            hint.hidden=false;hint.textContent=pick(c.hint);b.disabled=true;
            hint.scrollIntoView?.({block:'nearest'});return;
          }
          if(write(route.indexOf(a)+1))receipt(c);
        },'option');
      });
      act('read',say('再听一遍','Listen again'),()=>conversation(c),'quiet');
      act('book',say('翻看请柬','Check the invitation'),notebook,'quiet');
    }
    if(a)conversation(chapter(a));else notebook();
  }
  return {banner,talk,label,render,hint,state};
}
