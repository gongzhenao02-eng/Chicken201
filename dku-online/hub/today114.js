// One student-facing read model. Server access always goes through the journal's
// own audience checks. No restricted content is written into offline caches.
(()=>{
  'use strict';
  const H=window.Hub,{t,en,icon,esc,link,toast,api}=H;
  const $=(n,q)=>n.querySelector(q);
  const topics=[
    ['academic','课程与选课','Courses','课程|选课|退课|考试|教务|课表|office hours|exam|registrar|course|enrolment|enrollment|add/drop|academic'],
    ['research','研究与讲座','Research','研究|实验室|讲座|科研|学术|研讨|workshop|symposium|research|seminar|colloquium|lecture|lab meeting'],
    ['career','实习与职业','Careers','实习|招聘|职业|校友|简历|面试|申请|career|intern|resume|interview|hiring|employer|alumni'],
    ['clubs','社团招新','Clubs','社团|招新|学生组织|社联|club|recruit|student organization|student org|society'],
    ['sport','体育与运动','Sports','运动|体育|比赛|训练|排球|足球|羽毛球|篮球|跑步|健身|田径|sport|fitness|athletic|soccer|basketball|volleyball|badminton|running|swim|tennis'],
    ['life','住宿与生活','Campus life','宿舍|维修|校车|公交|食堂|餐饮|停水|停电|快递|housing|dining|shuttle|residence|maintenance|dorm|cafeteria|campus life'],
    ['arts','艺术与演出','Arts','展览|音乐|艺术|电影|阅读|演出|戏剧|concert|gallery|cinema|screening|exhibition|music|theatre|theater|performance|arts'],
    ['community','志愿与公益','Volunteering','公益|社区服务|义工|志愿|支教|volunteer|outreach|nonprofit|community service']
  ].map(([id,zh,eng,words])=>({id,label:t(zh,eng),test:new RegExp(words,'i')}));
  const blank=()=>({topics:[],words:[],clubs:true,digest:true});
  const valid=o=>o&&Array.isArray(o.topics)&&Array.isArray(o.words)?{
    topics:topics.filter(a=>o.topics.includes(a.id)).map(a=>a.id),
    words:o.words.filter(w=>typeof w==='string'&&w.length&&w.length<=42).slice(0,12),clubs:o.clubs!==false,digest:o.digest!==false
  }:blank();
  const owner=()=>H.me?.id||0;
  const localKey=tag=>'dku.desk114.'+(owner()||'guest')+'.'+tag;
  const volatile=new Map();
  function read(tag,fallback){
    const k=localKey(tag);
    if(volatile.has(k))return volatile.get(k);
    try{return JSON.parse(localStorage.getItem(k))??fallback;}catch{return fallback;}
  }
  function write(tag,value){
    const k=localKey(tag);
    try{localStorage.setItem(k,JSON.stringify(value));volatile.delete(k);return true;}
    catch{volatile.set(k,value);return false;}
  }
  const zone='Asia/Shanghai',clock=new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
  const dayFmt=new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{timeZone:zone,day:'numeric',month:'short'});
  const finite=v=>Number.isFinite(Date.parse(v)),ms=v=>Date.parse(v)||0;
  const day=v=>new Date(v+28800000).toISOString().slice(0,10);
  const time=v=>finite(v)?clock.format(new Date(v)):'';
  const short=v=>finite(v)?(day(ms(v))===day(Date.now())?t('今天','Today'):dayFmt.format(new Date(v)))+' '+time(v):'';
  const compact=x=>String(x??'').normalize('NFKC').toLowerCase().replace(/[\s·–-]/gu,'');
  const community=route=>'/?lang='+(en?'en':'zh')+'#'+route;
  const anyUrl=x=>typeof x==='string'&&/^#[a-z]+(?:\?|$)/.test(x)?x:'#home';
  const prefs=()=>owner()?serverFocus?.preferences||blank():valid(read('focus',null));
  let serverFocus=null,last=null,flight,sequence=0,searchHits=[],active=null;
  const localData=()=>({items:[],upcoming:[],offline:true});
  const empty=()=>({questions:[],replies:[],notices:[]});
  function invalidate(){last=null;flight=null;sequence++;searchHits=[];}
  function changed(){invalidate();if(active?.node.isConnected)active.reload();}
  for(const event of ['dku-resources115','dku-exchange115','dku-agenda114','dku-rooms114','dku-notices114'])window.addEventListener(event,changed);
  window.addEventListener('storage',e=>{
    if(!e.key||/^dku\.(hub\.|desk114\.|agenda)/.test(e.key))changed();
  });
  // No 3D code is needed for the dashboard. Coalesce reads across page changes.
  async function snapshot(force=false){
    const uid=owner();
    if(!force&&last?.uid===uid&&Date.now()-last.at<28000)return last;
    if(flight?.uid===uid)return flight.p;
    const version=++sequence;
    const pending=Promise.allSettled([
      H.me?api('student/brief'):Promise.resolve(null),
      H.agendaSummary114?H.agendaSummary114():Promise.resolve(localData())
    ]).then(([feed,agenda])=>{
      if(uid!==owner()||version!==sequence)return null;
      if(feed.value&&feed.value.focus?.account!==uid){
        serverFocus=null;invalidate();throw Error('session');
      }
      const remote=feed.value||empty();
      if(uid)serverFocus=feed.value?.focus||null;
      const a=agenda.value||localData();
      const result={uid,remote,agenda:a,problem:!!H.me&&!feed.value,localIssue:a.localIssue,partial:!!a.localIssue||agenda.status==='rejected'||!!a.offline&&!!H.me,at:Date.now()};
      last=result;return result;
    }).finally(()=>{if(flight?.p===pending)flight=null;});
    flight={uid,p:pending};return pending;
  }
  const topicHits=(s,p,clubs)=>{
    const corpus=compact(s);
    const words=p.words.filter(k=>corpus.includes(compact(k)));
    const labels=topics.filter(x=>p.topics.includes(x.id)&&x.test.test(s)).map(x=>x.label);
    if(p.clubs)for(const c of clubs){
      if([c.name,c.title,c.label,c.id].some(text=>text&&compact(text).length>=2&&corpus.includes(compact(text))))labels.push(c.title);
    }
    return [...new Set([...labels,...words])];
  };
  function combine(s){
    const p=prefs(),clubs=H.savedClubs114?.()||[],now=Date.now(),list=[];
    const board=H.noticeFeed114?.(s.remote.notices||[])||[];
    const recent=read('cleared',[]),cleared=new Set(Array.isArray(recent)?recent:[]);
    const add=r=>{
      r.matches=topicHits([r.title,r.source,r.text,r.all].join(' '),p,clubs);
      r.follows=r.matches.length>0;r.hidden=cleared.has(r.key)&&!r.ack;
      r.attention=!!(r.ack||(!r.seen&&!r.hidden&&(r.important||r.follows||r.kind==='replies')));
      r.priority=r.ack?7:r.important?6:r.kind==='replies'?5:r.follows?4:0;
      list.push(r);
    };
    for(const n of board)add({...n,key:(n.local?'l':'n')+n.id+'@'+n.revision,
      text:n.summary||n.body,kind:'notices',important:n.important||n.change});
    const entry=(x,kind)=>{
      const id=Number(x.id),parent=Number(x.root_id||id);
      if(!Number.isSafeInteger(id)||!Number.isSafeInteger(parent))return;
      add({key:'d'+id+'@'+(x.edited_at||x.created_at),kind,title:x.title||x.question||x.excerpt||x.room_name,
        text:x.excerpt,source:[x.channel_name,x.nickname].filter(Boolean).join(' · '),when:x.created_at,seen:!!x.seen,
        href:(x.root_kind==='QUESTION'||x.kind==='QUESTION')?link('commons',{id:parent,...(parent===id?{}:{reply:id})}):community('entry/'+parent)+(parent===id?'':'/'+id)});
    };
    for(const row of s.remote.replies||[])entry(row,'replies');
    for(const row of s.remote.questions||[])entry(row,'questions');
    for(const x of s.agenda.upcoming||[]){
      if(!x.cancelled&&finite(x.start)&&ms(x.end||x.start)>now)add({key:'a'+x.id+'@'+x.start,kind:'events',title:x.title,when:x.start,
        source:x.place||t('校园活动','Campus event'),href:anyUrl(x.href),text:x.description||'',seen:false});
    }
    const entries=[...(s.agenda.items||[]),...(H.roomPlans114?.()||[])];
    // Include the tail of a just-finished class or room plan in buffer
    // calculations, even when it aged out during this snapshot's lifetime.
    const recentBusy=[...(s.agenda.recentBusy||[])];
    for(const x of entries){
      const end=ms(x.end);
      if(!x.cancelled&&end<=now&&end>now-30*60000)recentBusy.push({start:x.start,end:x.end});
    }
    const plans=entries.filter(x=>!x.cancelled&&finite(x.start)
      &&ms(x.end||x.start)>now&&ms(x.start)<now+7*86400000).sort((a,b)=>ms(a.start)-ms(b.start));
    for(const x of plans){
      if(x.needsConfirmation){
        add({key:'confirm'+x.id+'@'+x.start,kind:'events',title:x.title,when:x.start,
          source:t('活动有变 · 请重新确认','Event updated · Confirm again'),text:x.place,ack:true,important:true,href:anyUrl(x.href),seen:false});
      }
      if((x.remind&&ms(x.remind)&&ms(x.remind)<=now)||(x.id?.startsWith?.('room:')&&ms(x.start)-now<=1800000)){
        add({key:'r'+x.id+'@'+x.start,kind:'remind',title:x.title,when:x.start,source:x.place||t('我的日程','My calendar'),
          text:t('即将开始或正在进行','Coming up or already in progress'),important:true,href:anyUrl(x.href),seen:false});
      }
    }
    list.sort((a,b)=>Number(a.hidden)-Number(b.hidden)||b.priority-a.priority||Number(a.seen)-Number(b.seen)||
      (a.kind==='events'&&b.kind==='events'?ms(a.when)-ms(b.when):ms(b.when)-ms(a.when)));
    searchHits=list.map(r=>[r.title,r.href,[r.source,r.text,r.all].join(' ')]).concat(plans.map(x=>[x.title,anyUrl(x.href),x.place]));
    return {list,plans,recentBusy,clubs,p,board};
  }
  H.searchDesk114=()=>last?.uid===owner()&&Date.now()-last.at<28000?searchHits:[];
  window.addEventListener('pageshow',e=>{if(e.persisted&&H.me)location.reload();});
  H.enableSearch114=async()=>{const snap=await snapshot();if(snap)combine(snap);};
  const tagNames={notices:t('公告','Notice'),events:t('活动','Event'),questions:t('待解答','Question'),replies:t('回复','Reply'),remind:t('提醒','Reminder')};
  function line(r,index=-1){
    const label=r.ack?t('待确认','Acknowledge'):r.change?t('安排变更','Changed'):r.important&&r.kind!=='remind'?t('重要','Important'):tagNames[r.kind];
    const subtitle=[r.source,short(r.when)].filter(Boolean).join(' · ');
    return '<article class="td-news'+(r.important||r.ack?' urgent':'')+(r.hidden?' cleared':'')+'"><a href="'+esc(r.href)+'">'+
      '<span class="td-meta"><b>'+label+'</b><span>'+esc(subtitle)+'</span></span>'+
      '<strong>'+esc(r.title)+'</strong>'+
      (index>=0&&r.text&&r.text!==r.title?'<span class="td-copy">'+esc(r.text.slice(0,240))+'</span>':'')+
      (r.follows?'<small>'+t('匹配 ','Matched ')+esc(r.matches.join(' · '))+'</small>':'')+'</a>'+
      (index<0?icon('chevron-right',17):r.ack?'':'<button data-clear="'+index+'">'+(r.hidden?t('恢复','Restore'):t('收起','Dismiss'))+'</button>')+'</article>';
  }
  function badge(rows){
    const unread=rows.filter(x=>x.attention);
    const nav=document.querySelector('.h-nav a[href="#inbox"]');
    if(!nav)return;
    nav.classList.toggle('td-unread',unread.length>0);
    nav.setAttribute('aria-label',H.labels.inbox+' · '+unread.length+t(' 条需关注',' priority items'));
  }
  function watch(root,render,status){
    let prior,revision=0,updating=false;
    const current=()=>root.isConnected&&active?.node===root;
    async function reload(force=false){
      if(!current())return;
      if(updating&&!force)return;
      const seq=++revision;updating=true;
      try{
        const s=await snapshot(force);
        if(!current()||seq!==revision)return;
        if(!s){updating=false;return reload();}
        const model=combine(s);
        badge(model.list);
        if(prior&&model.p.digest){
          const n=model.list.filter(x=>x.attention&&!prior.has(x.key)).length;
          if(n)toast(t('收件箱新增 '+n+' 条需关注信息',n+' new priority items in your inbox'));
        }
        prior=new Set(model.list.filter(x=>x.attention).map(x=>x.key));
        // Shortcut changes preserve keyboard focus when the list is unchanged.
        render(model,s);
        status.textContent=s.problem?t('校园信息暂不可用，已保留本机入口。','Campus feed unavailable. Local tools still work.'):
          s.partial?t('日程暂未完全加载，请稍后刷新。','Calendar incomplete. Refresh shortly.'):
          H.me?t('已更新 ','Updated ')+time(new Date(s.at).toISOString()):t('本机模式 · 仅显示本机内容','Local mode · On this device only');
      }catch{
        if(current()){
          serverFocus=null;invalidate();badge([]);
          root.querySelector('dialog[open]')?.close();
          const settings=root.querySelector('#td-set');if(settings)settings.disabled=true;
          root.querySelectorAll('[data-dynamic]').forEach(e=>e.replaceChildren());
          status.textContent=t('账号或连接有变化，请重新载入。','Session or connection changed. Reload the page.');
        }
      }finally{if(revision===seq)updating=false;}
    }
    const refresh=()=>{if(current()&&!document.hidden&&!window.frameElement?.inert&&!root.querySelector('dialog[open]'))reload(true);};
    const timer=setInterval(refresh,90000);
    const foreground=()=>{if(!updating&&!document.hidden&&(!last||Date.now()-last.at>15000))refresh();};
    document.addEventListener('visibilitychange',foreground);
    window.addEventListener('tablet-resume',foreground);
    active={node:root,reload,close(){
      clearInterval(timer);document.removeEventListener('visibilitychange',foreground);
      window.removeEventListener('tablet-resume',foreground);active=null;
    }};
    const btn=$(root,'[data-refresh]');
    if(btn)btn.onclick=()=>{status.textContent=t('正在刷新…','Refreshing…');refresh();};
    reload();
  }
  H.leaveDesk114=()=>{active?.close();if(H.me)invalidate();};
  // Suggest a possible personal study hour, never a claim about school
  // opening hours or availability. Respect the exact 7-day Shanghai window.
  // Merge busy intervals on a Shanghai timeline once. A day or a long
  // overlapping appointment must never be bridged by a suggested slot.
  const durationChoices=[30,60,90,120];
  const pinned=[
    ['time',t('碰个面','Find a time'),'#meetup',t('找共同空闲','Compare availability'),'users'],
    ['room',t('教室预约','Book a room'),'#rooms',t('选择空间与时段','Choose a room and time'),'calendar'],
    ['plans',t('我的日程','My schedule'),'#events?view=mine',t('查看未来七天','Plan the week'),'clock'],
    ['ask',t('校园互助','Campus exchange'),'#commons',t('提问和回复','Ask and reply'),'chat'],
    ['found',t('失物招领','Lost and found'),'#commons?topic=ITEMS',t('寻物与招领','Look for an item'),'search'],
    ['events',t('找活动','Find events'),'#events',t('浏览活动和报名','Browse the calendar'),'calendar'],
    ['forum',t('论坛导航','Forums'),'#forums',t('选择社区板块','Browse boards'),'chat'],
    ['inbox',t('收件箱','Inbox'),'#inbox',t('查看需要处理的消息','Check priority items'),'bell'],
    ['map',t('校园地图','Campus map'),'#atlas',t('搜索楼宇和入口','Find an entrance'),'map-pin'],
    ['club',t('社团跟进','Club follow-ups'),'#clubs?view=follow',t('查看待办和笔记','Review notes and dates'),'users'],
    ['guides',t('办事指南','Resources'),'#resources',t('查找校园办事入口','Look up a service'),'file'],
    ['trails',t('校园路线册','Campus trails'),'#trails',t('8 条主题路线','Eight walks'),'map-pin'],
    ['calendar',t('学校活动日历','University calendar'),'#resources?id=events-calendar',t('校方入口','Official source'),'school'],
    ['notices',t('校园公告','Notices'),'#notices',t('阅读和起草公告','Read or draft a notice'),'file']
  ];
  const pinMap=new Map(pinned.map(([k,...rest])=>[k,rest]));
  function settings(){
    const p=read('home116',{})||{};
    return {pins:[...new Set(Array.isArray(p.pins)?p.pins.filter(k=>pinMap.has(k)):[])].slice(0,4),
      length:durationChoices.includes(p.length)?p.length:60, buffer:[0,10,15,30].includes(p.buffer)?p.buffer:0,
      period:['day','am','pm','eve'].includes(p.period)?p.period:'day'};
  }
  function gaps(plans,options,now=Date.now()){
    const step=900000,buffer=options.buffer*60000,len=options.length*60000;
    const [a,b]=({day:[9,21],am:[9,12],pm:[12,18],eve:[18,21]})[options.period];
    const base=Date.parse(day(now)+'T00:00:00+08:00'),busy=[];
    for(const x of plans){
      if(x.cancelled)continue;
      const s=Date.parse(x.start),e=Date.parse(x.end);
      if(Number.isFinite(s)&&Number.isFinite(e)&&e>s)busy.push([s-buffer,e+buffer]);
    }
    busy.sort((l,r)=>l[0]-r[0]);
    const results=[];
    let i=0;
    for(let d=0;d<7;d++){
      const midnight=base+d*86400000,close=midnight+b*3600000;
      let start=Math.max(midnight+a*3600000,Math.ceil((now+step)/step)*step);
      while(start+len<=close){
        while(busy[i]&&busy[i][1]<=start)i++;
        if(!busy[i]||busy[i][0]>=start+len){results.push(start);break;}
        start=Math.ceil(busy[i][1]/step)*step;
      }
    }
    return results;
  }
  H.freeSlots116=gaps;
  function customize(root,redraw){
    const pref=settings(),who=owner(),box=document.createElement('dialog');
    const ranges=[['day',t('全天','Day'),'09:00–21:00'],['am',t('上午','Morning'),'09:00–12:00'],['pm',t('下午','Afternoon'),'12:00–18:00'],['eve',t('晚上','Evening'),'18:00–21:00']];
    box.className='td-modal pref116';box.setAttribute('aria-labelledby','pf-title');
    box.innerHTML='<form><div class="td-heading"><h2 id="pf-title">'+t('我的首页','Customize Today')+'</h2><button type="button" aria-label="'+t('关闭','Close')+'" data-close>×</button></div>'+
      '<h3>'+t('优先显示的入口','Pinned shortcuts')+' <small data-total></small></h3>'+
      '<p>'+t('按点击顺序排列，最多四个。剩余位置自动补充最近使用的服务。','Choose up to four in order. Recent services fill any unused spaces.')+'</p>'+
      '<div class="pf-grid">'+pinned.map(([key,label])=>'<button type="button" data-pin="'+key+'"><span></span>'+label+'</button>').join('')+'</div>'+
      '<h3>'+t('找自习空档','Study time')+'</h3>'+
      '<div class="pf-grid"><label>'+t('时段 · 北京时间','Hours · Shanghai')+'<select name="period">'+ranges.map(([k,n,h])=>'<option value="'+k+'">'+n+' '+h+'</option>').join('')+'</select></label>'+
      [['length',t('自习时长','Duration'),durationChoices],['buffer',t('前后预留','Gap on either side'),[0,10,15,30]]].map(([key,name,values])=>'<label>'+name+'<select name="'+key+'">'+values.map(n=>'<option value="'+n+'">'+n+t(' 分钟',' min')+'</option>').join('')+'</select></label>').join('')+'</div>'+
      '<p>'+t('偏好仅保存在本机。空档依据当前日程计算，教室空位请在学校系统确认。','Preferences stay on this browser. Open times reflect your plans. Confirm space with the university.')+'</p>'+
      '<div class="pf-actions"><button type="button" data-reset>'+t('恢复默认','Reset')+'</button><button type="submit" class="td-strong">'+t('保存首页','Save changes')+'</button></div></form>';
    root.append(box);
    const form=box.querySelector('form'),list=form.querySelectorAll('[data-pin]');
    const refresh=()=>{
      form.querySelector('[data-total]').textContent=pref.pins.length+' / 4';
      for(const b of list){
        const i=pref.pins.indexOf(b.dataset.pin);
        b.setAttribute('aria-pressed',String(i!==-1));b.disabled=i<0&&pref.pins.length===4;
        b.firstChild.textContent=i<0?'+':i+1;
      }
    };
    for(const b of list)b.onclick=()=>{
      const k=b.dataset.pin;
      if(pref.pins.includes(k))pref.pins=pref.pins.filter(v=>v!==k);
      else if(pref.pins.length<4)pref.pins.push(k);
      refresh();
    };
    for(const name of ['buffer','period','length'])form.elements.namedItem(name).value=String(pref[name]);
    form.querySelector('[data-reset]').onclick=()=>{
      pref.pins=[];form.reset();form.elements.namedItem('length').value='60';refresh();
    };
    form.querySelector('[data-close]').onclick=()=>box.close();
    form.onsubmit=e=>{
      e.preventDefault();
      if(who!==owner()||!root.isConnected){box.close();return;}
      pref.length=Number(form.elements.namedItem('length').value);
      pref.buffer=Number(form.elements.namedItem('buffer').value);
      pref.period=form.elements.namedItem('period').value;
      const persisted=write('home116',pref);
      box.close();redraw();
      toast(persisted?t('已更新首页','Today updated'):t('无法保存到本机，仅本次有效','Storage unavailable. This session only.'));
    };
    refresh();box.onclose=()=>box.remove();box.showModal();
  }
  // Home section: keep the photo and manually chosen slide stable on refresh.
  H.mountToday114=(root)=>{
    const fmt=new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{timeZone:zone,weekday:'long',month:'long',day:'numeric'});
    const opening=$(root,'.h-feature');
    const feature=document.createElement('div');feature.className='td-feature';opening.before(feature);feature.append(opening);
    const date=$(opening,'.h-date');
    $(opening,'h1').textContent=t('今日校园','Campus today');
    $(opening,'p').textContent=t('安排一天的学习，看看校园里有什么新鲜事。','Plan your day and catch up with campus life.');
    const primary=$(opening,'a');primary.href='#events';
    primary.innerHTML=t('找活动','Browse events')+icon('arrowRight',17);
    primary.insertAdjacentHTML('afterend','<a class="td-outline" href="#resources">'+t('查办事指南','Find services')+'</a><a class="td-outline" href="#atlas">'+icon('map-pin',16)+t('校园地图','Map')+'</a>');
    feature.insertAdjacentHTML('afterend','<div class="td-sync"><span role="status">'+t('正在整理信息…','Preparing your brief…')+'</span><button data-refresh>'+icon('refresh',14)+t('刷新','Refresh')+'</button></div>');
    feature.insertAdjacentHTML('beforeend','<section class="td-timeline td-card"><div class="td-heading"><h2>'+t('我的日程','My schedule')+'</h2><a href="#events?view=mine">'+t('全部日程','Calendar')+icon('arrowRight',16)+'</a></div><div data-dynamic id="td-plans"></div><a class="td-plus" href="#events?view=add">'+icon('plus',16)+t('添加安排','Add a plan')+'</a></section>');
    $(root,'.td-sync').insertAdjacentHTML('afterend','<div class="td-columns"><section class="td-card"><div class="td-heading"><h2>'+t('值得关注','For your attention')+'</h2><a href="#inbox">'+t('收件箱','Inbox')+icon('arrowRight',15)+'</a></div><div data-dynamic id="td-news"></div></section><section class="td-card"><div class="td-heading"><h2>'+t('我的常用入口','My shortcuts')+'</h2><a href="#resources">'+t('办事指南','All resources')+icon('arrowRight',15)+'</a></div><div data-dynamic id="td-links"></div></section></div>');
    const shortcuts=$(root,'#td-links'),sync=$(root,'.td-sync');
    const tools=document.createElement('div');tools.className='tools116';sync.append(tools);
    const customizeButton=document.createElement('button');customizeButton.type='button';customizeButton.dataset.custom116='';
    customizeButton.innerHTML=icon('grid',14)+t('自定义首页','Customize');
    tools.append(customizeButton);H.mountOffline116?.(tools);
    tools.append($(root,'[data-refresh]'));
    let state,position=0;
    customizeButton.onclick=()=>customize(root,()=>{position=0;if(state)fill(...state);});
    const previous=new WeakMap();
    const apply=(box,html)=>{if(previous.get(box)!==html){box.innerHTML=html;previous.set(box,html);}};

    function fill({list,plans,recentBusy,clubs,p},snapshot){
      date.textContent=fmt.format(new Date())+t(' · 昆山',' · Kunshan');
      const valid=list.filter(x=>!x.hidden),matches=valid.filter(x=>x.priority>0);
      const shown=matches.concat(valid.filter(x=>!x.priority)).slice(0,3);
      const f=H.resourceSummary114?.()||{};
      state=[{list,plans,recentBusy,clubs,p},snapshot];
      const pref=settings();
      const choices=pref.pins.map(key=>pinMap.get(key));
      if(f.active)choices.push([f.active.title,anyUrl(f.active.href),f.active.done+' / '+f.active.total,'check']);
      for(const item of (f.recent||[]).slice(0,2))choices.push([item.title,anyUrl(item.href),t('最近访问','Recent'),'clock']);
      if(clubs.length)choices.push([t('收藏社团','My clubs'),'#clubs?saved=1',clubs.length+' '+t('个社团','saved'),'users']);
      choices.push([t('碰个面','Find a time'), '#meetup',t('找小组共同空闲时间','Compare group availability'),'users'],[t('教室预约','Book a room'),'#rooms',t('空间与时段','Plan a study session'),'calendar'],[t('学校活动日历','University calendar'),'#resources?id=events-calendar',t('校方入口','Official source'),'school'],[t('求助与交流','Ask the community'),'#commons',t('校内讨论','Discussions'),'chat'],[t('校园路线册','Campus trails'),'#trails',t('8 条主题路线','Eight walks'),'map-pin']);
      apply(shortcuts,choices.filter((x,i)=>choices.findIndex(y=>y[1]===x[1])===i).slice(0,4).map(([name,url,desc,key])=>'<a class="td-short" href="'+esc(url)+'"><i>'+icon(key,18)+'</i><span>'+esc(name)+'<small>'+esc(desc)+'</small></span>'+icon('chevron-right',16)+'</a>').join(''));
      const overlaps=x=>plans.some(y=>x!==y&&ms(x.start)<ms(y.end)&&ms(y.start)<ms(x.end));
      $(root,'#td-plans').innerHTML=plans.length?plans.slice(0,3).map(x=>'<a class="td-plan" href="'+esc(anyUrl(x.href))+'"><time>'+esc(short(x.start))+'</time><span><b>'+esc(x.title)+'</b><small>'+esc(x.place||time(x.end))+(x.id?.startsWith?.('room:')?t(' · 待自行预约',' · Request separately'):'')+(overlaps(x)?'<em>'+t('时间重叠','Overlap')+'</em>':'')+'</small></span></a>').join(''):'<div class="td-quiet">'+icon('calendar',25)+'<strong>'+t('接下来七天没有安排','No plans in the next seven days')+'</strong><p>'+t('可以添加课表、导入日历，或先挑一间自习室。','Add a class, import a calendar or pick a study room.')+'</p></div>';
      if(snapshot?.localIssue){
        $(root,'#td-plans').innerHTML='<a class="td-plus" href="#events">'+icon('calendar',18)+t('本机日程需要检查，前往活动页恢复','Check local data and recover plans in Events')+'</a>';
      }else if(snapshot&&!snapshot.partial){
        const options=gaps(pref.buffer?plans.concat(recentBusy):plans,pref);
        if(position>=options.length)position=0;
        const free=options[position];
        if(free){
          const start=new Date(free).toISOString();
          const url=link('rooms',{id:'lib-1124',day:day(free),start:time(start),minutes:pref.length});
          $(root,'#td-plans').insertAdjacentHTML('beforeend','<a class="td-slot" href="'+esc(url)+'"><span>'+icon('clock',15)+t('日程空档','Open in your schedule')+'</span><strong>'+esc(short(start))+'–'+esc(time(new Date(free+60000*pref.length).toISOString()))+'</strong><span>'+t('查自习室','Find a room')+icon('arrowRight',14)+'</span></a>');
          if(options.length>1){
            const next=document.createElement('button');next.type='button';next.className='next116';
            next.textContent=t('换一天','Another day')+'  '+(position+1)+' / '+options.length;
            next.onclick=()=>{position=(position+1)%options.length;fill(...state);$(root,'.next116')?.focus({preventScroll:true});};
            $(root,'#td-plans').append(next);
          }
        }else{
          const adjust=document.createElement('button');adjust.className='next116';adjust.textContent=t('本周没有匹配的空档，调整条件','No matching times. Adjust hours');
          adjust.onclick=customizeButton.onclick;$(root,'#td-plans').append(adjust);
        }
      }else if(!plans.length){
        $(root,'#td-plans').innerHTML='<p class="td-sync">'+(snapshot?t('未能完整读取日程，请刷新后核对。','Schedule incomplete. Refresh to check your plans.'):t('正在读取日程…','Checking your calendar…'))+'</p>';
      }
      H.renderPulse115?.(root,{plans,list,clubs});
      const feed=$(root,'#td-news');
      feed.innerHTML=shown.length?shown.map(x=>line(x)).join(''):'<div class="td-quiet">'+icon('bell',25)+'<strong>'+t('暂时没有新消息','Nothing new right now')+'</strong><p>'+t('设置你关心的主题，让讲座、招聘和社团招新更容易找到。','Choose topics so talks, internships and club news are easier to spot.')+'</p></div>';
      feed.insertAdjacentHTML('beforeend','<a class="td-plus" href="#inbox?edit=1">'+icon('star',15)+(p.topics.length||p.words.length?t('调整我的关注','Edit my interests'):t('选择关注主题','Choose interests'))+'</a>');
    }
    fill(combine({remote:empty(),agenda:localData()}));
    watch(root,fill,$(root,'.td-sync span'));
  };
  H.pages.inbox=(node,params)=>{
    let data,summary,mode='all',shown=15,word='',first=true;
    const tabs=[
      ['all',t('全部','All')],['priority',t('需关注','Priority')],['follow',t('我的关注','Following')],
      ['notices',t('公告','Notices')],['events',t('活动','Events')],['questions',t('同学求助','Questions')],
      ['replies',t('回复与提及','Replies')],['muted',t('已收起','Dismissed')]
    ];
    if(tabs.some(([k])=>k===params.get('view')))mode=params.get('view');
    node.innerHTML='<section class="td-box"><div class="td-topline"><div><h1>'+(H.tablet?H.labels.inbox:t('校园收件箱','Campus inbox'))+'</h1><p>'+t('集中查看公告、活动、同学提问和给你的回复。','Notices, events, open questions and replies in one place.')+'</p></div>'+
      '<button class="td-strong" id="td-set">'+icon('star',16)+t('管理关注','Edit interests')+'</button></div>'+
      '<div class="td-sync"><span role="status">'+t('正在刷新…','Refreshing…')+'</span><button data-refresh>'+icon('refresh',15)+t('刷新','Refresh')+'</button></div>'+
      '<div class="td-inbox"><div><div class="td-buttons">'+tabs.map(([id,label])=>'<button data-filter114="'+id+'">'+label+'</button>').join('')+'</div>'+
      '<div class="td-search">'+icon('search',17)+'<input type="search" maxlength="100" aria-label="'+t('搜索收件箱','Search inbox')+'" placeholder="'+t('搜索标题、正文和来源','Search titles, text and sources')+'"><span id="td-count"></span></div>'+
      '<div id="td-feed" class="td-card" data-dynamic></div></div><div class="td-side"><aside class="td-card"><h2>'+t('我的关注','My interests')+'</h2><div id="td-sub" data-dynamic></div>'+
      '<p>'+t('关注会调整排序。需要确认的公告、安排变更和提醒会单独标记。','Interests change the order. Acknowledgements, schedule changes and reminders stay visible.')+'</p></aside>'+
      '<aside class="td-card"><h2>'+t('发布与交流','Share and discuss')+'</h2>'+
      '<a class="td-plus" href="#notices?compose=1">'+icon('file',17)+t('起草公告','Draft a notice')+'</a>'+
      (H.me?'<a class="td-plus" href="#commons">'+icon('chat',17)+t('向社区提问','Ask the community')+'</a><a class="td-plus" href="'+community('inbox')+'">'+icon('bell',17)+t('在线消息中心','Online messages')+'</a>':'<a class="td-plus" href="#forums">'+icon('chat',17)+t('浏览讨论区','Browse forums')+'</a>')+
      '<a class="td-plus" href="#events">'+icon('calendar',17)+t('查看活动日历','View events')+'</a></aside>'+
      '<p class="td-fine">'+t('页面打开时每 90 秒检查一次，最多显示最近 40 条公告、40 条提问、40 条未读回复和本周活动。收起只影响本机。','Refreshes every 90 seconds while visible. Includes up to 40 notices, 40 open questions, 40 unread replies and this week’s events. Dismissals stay on this device.')+'</p></div></div>'+
      '<dialog class="td-modal" aria-labelledby="td-dialog-title"></dialog></section>';
    const dialog=$(node,'dialog'),feed=$(node,'#td-feed'),set=$(node,'#td-set');
    set.disabled=true;
    function edit(){
      if(dialog.open||!data)return;
      const f=data.p,identity=owner(),stamp=serverFocus?.revision||0;
      if(identity&&!serverFocus){toast(t('请先重新连接，避免覆盖账号偏好。','Reconnect before changing account preferences.'));return;}
      dialog.innerHTML='<form><div class="td-heading"><h2 id="td-dialog-title">'+t('关注哪些信息？','What matters to you?')+'</h2><button type="button" aria-label="'+t('关闭','Close')+'">'+icon('x',19)+'</button></div>'+
        '<p>'+ (identity?t('保存后，你选择的主题和关键词会随登录账号同步。','Your topics and keywords sync to this account when saved.'):t('游客偏好保存在此浏览器。同一浏览器的游客共用这些设置。','Guest preferences are shared by guests in this browser.'))+'</p>'+
        '<div class="td-topic">'+topics.map(x=>'<label><input type="checkbox" value="'+x.id+'" '+(f.topics.includes(x.id)?'checked':'')+'>'+x.label+'</label>').join('')+'</div>'+
        '<label class="td-words">'+t('自定义关键词','Custom keywords')+'<textarea maxlength="530" placeholder="'+t('如 数据科学，排球，暑研','e.g. data science, volleyball, summer research')+'"></textarea></label>'+
        '<p>'+t('最多 12 个，用逗号或换行分隔。将匹配原文和双语版本。','Up to 12 terms separated by commas or new lines. Matches original and bilingual text.')+'</p>'+
        '<label class="td-tick"><input name="clubs" type="checkbox" '+(f.clubs?'checked':'')+'>'+t('优先显示本设备收藏社团的动态','Prioritize clubs saved on this device')+'</label>'+
        '<label class="td-tick"><input name="digest" type="checkbox" '+(f.digest?'checked':'')+'>'+t('停留在首页或收件箱时提示新消息','Show new priority alerts on Today and Inbox')+'</label>'+
        '<p role="alert"></p><button type="submit" class="td-strong">'+t('保存关注','Save interests')+'</button></form>';
      $(dialog,'textarea').value=f.words.join(', ');
      $(dialog,'button[type=button]').onclick=()=>dialog.close();
      const form=$(dialog,'form');
      form.onsubmit=async e=>{
        e.preventDefault();
        const error=$(form,'[role=alert]');
        const raw=$(form,'textarea').value.split(/[，,;；\n]+/).map(x=>x.trim()).filter(Boolean);
        const words=[...new Map(raw.map(x=>[x.toLowerCase(),x])).values()];
        if(words.length>12||words.some(x=>x.length>42||/[\x00-\x1F\x7F]/.test(x))){
          error.textContent=t('请填写不超过 12 个关键词，每个不超过 42 个字符。','Use at most 12 keywords of up to 42 characters each.');return;
        }
        const next={words,topics:[...form.querySelectorAll('.td-topic :checked')].map(x=>x.value),clubs:form.elements.clubs.checked,digest:form.elements.digest.checked};
        const submit=$(form,'[type=submit]');if(submit.disabled)return;
        submit.disabled=true;error.textContent='';
        try{
          if(identity){
            serverFocus=await api('student/focus','PUT',{...next,revision:stamp,account:identity});
            if(!node.isConnected)return;
          }else if(!write('focus',next))toast(t('无法写入本机，仅本次浏览有效。','Storage unavailable. Changes apply to this visit only.'));
          dialog.close();
          if(!owner()||identity===owner()){
            update(combine(summary),summary);
            mode='follow';shown=15;draw();
          }
        }catch(err){
          error.textContent=err.status===409?t('已有更新。关闭此窗口并刷新后再修改。','Changed elsewhere. Close and refresh before editing again.'):t('未能同步。请检查账号与网络后重试。','Could not sync. Check your account and connection.');
        }finally{submit.disabled=false;}
      };
      dialog.showModal();
    }
    set.onclick=edit;
    const filters={
      all:r=>!r.hidden,priority:r=>r.attention,follow:r=>r.follows&&!r.hidden,muted:r=>r.hidden
    };
    function draw(){
      if(!data)return;
      node.querySelectorAll('[data-filter114]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter114===mode)));
      const query=compact(word);
      const rows=data.list.filter(r=>(filters[mode]?filters[mode](r):r.kind===mode&&!r.hidden)&&
        (!query||compact([r.title,r.text,r.all,r.source].join(' ')).includes(query)));
      $(node,'#td-count').textContent=String(rows.length);
      feed.innerHTML=rows.slice(0,shown).map((r,i)=>line(r,i)).join('')+
        (rows.length>shown?'<button class="td-plus" id="td-more">'+t('显示更多','Show more')+'</button>':'');
      if(!rows.length){
        const noTopics=mode==='follow'&&!data.p.topics.length&&!data.p.words.length&&!data.clubs.length;
        const noOnline=!H.me&&['replies','questions'].includes(mode);
        const prompt=word?t('换个关键词试试','Try a different search'):noTopics?t('先选择感兴趣的主题','Choose your interests first'):noOnline?t('本机模式无法接收在线讨论','Online discussions require a connection'):t('这个分类暂时没有新内容','Nothing here yet');
        feed.innerHTML='<div class="td-quiet">'+icon('bell',26)+'<strong>'+prompt+'</strong><p>'+(!H.me?t('完整服务端版可接收校园公告、活动和回复。','Connect to the server edition for campus notices, events and replies.'):t('也可以从学校资源页继续查找。','You can also look in university resources.'))+'</p><a class="td-plus" href="#resources">'+t('浏览学校资源','Browse resources')+icon('arrowRight',15)+'</a></div>';
      }
      feed.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{
        const row=rows[Number(b.dataset.clear)],latest=read('cleared',[]);
        const keys=new Set(Array.isArray(latest)?latest:[]);
        if(row.hidden)keys.delete(row.key);else keys.add(row.key);
        if(!write('cleared',[...keys].slice(-350)))toast(t('已在本页更新。','Changed for this visit.'));
        update(combine(summary),summary);
      });
      const more=$(feed,'#td-more');
      if(more)more.onclick=()=>{shown+=15;draw();};
    }
    function update(model,snap){
      data=model;summary=snap;badge(data.list);
      set.disabled=!!owner()&&!serverFocus;
      const tags=[...topics.filter(x=>model.p.topics.includes(x.id)).map(x=>x.label),...model.p.words];
      if(model.p.clubs&&model.clubs.length)tags.push(...model.clubs.slice(0,6).map(c=>c.title));
      $(node,'#td-sub').innerHTML=tags.length?tags.map(x=>'<span>'+esc(x)+'</span>').join(''):'<small>'+t('还没有选择关注主题。','No topics selected yet.')+'</small>';
      draw();
      if(first&&params.get('edit')==='1'&&!set.disabled)edit();
      first=false;
    }
    $(node,'.td-search input').oninput=e=>{word=e.target.value;shown=15;draw();};
    node.querySelectorAll('[data-filter114]').forEach(btn=>btn.onclick=()=>{mode=btn.dataset.filter114;shown=15;draw();});
    watch(node,update,$(node,'.td-sync span'));
  };
})();
