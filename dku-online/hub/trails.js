// Three-stop, self-guided activities. All destinations come from the live
// catalog or a named 3D target. Marking a stop never books a room or posts.
(() => {
  'use strict';
  const {t, en, icon, data, asset, link, esc, toast, pages} = Hub;
  const topics={
    start:t('初来昆杜','First days'), play:t('运动','Sports'),
    create:t('创作','Creative'), study:t('研究','Research'), people:t('社群','Community'),mine:t('自选','Custom')
  };
  const trip=(id,topic,pic,minutes,zh,english,lead,steps,finish)=>({
    id,topic,pic,minutes,title:t(zh,english),lead,steps,finish,
    search:[zh,english,topics[topic],lead,...steps.flat()].join(' ')
  });
  // Destination syntax: campus place, club, university resource, hub link, or board.
  data.trails=[
    trip('south','start','07',10,'从南门到水边','South Gate to the lake',
      t('替明天抵达的朋友，挑一个不用发定位也能找到的碰头点。','Find a meeting spot a friend can recognize without a map pin.'),[
      ['place:south-gate',t('从南门出发','Start at the South Gate'),t('面向校内，找一个足够高、走远后依然认得出的地标。','Face campus and pick a landmark you can still recognize from a distance.')],
      ['place:water-pavilion',t('换到水边看','Look back from the water'),t('沿湖心亭走一圈。哪一个角度能把建筑和倒影一起框进去？','Circle the Water Pavilion. Which angle frames the building and its reflection together?')],
      ['resource:official-campus-map',t('对照学校地图','Check the campus map'),t('在校方地图上核对地点名称，再写一句碰头暗号。','Check the place names on the university map and write a one-line rendezvous message.')]
    ],t('闭上地图，你还能把这条路讲清楚吗？','Close the map. Can you describe the route from memory?')),
    trip('serve','play','14',15,'第一次发球','The first serve',
      t('从找球友到选时间，给第一次练球留个位置。','Find teammates and make a plan for a first practice.'),[
      ['club:volleyball',t('新手能参加吗？','Can beginners play?'),t('看看排球社的介绍，记下你想问队员的第一个问题。','Read the club profile and note the first thing you would ask a teammate.')],
      ['place:sports-complex',t('六次机会','Six tries'),t('在虚拟体育馆一楼找到 Ivy Park。左右键瞄准，空格抛球，再按一次发球。','Find Ivy Park on the first floor of the virtual gym. Aim with the arrows and press Space twice to toss and serve.')],
      ['resource:athletics-calendar',t('留出下一次','Pick a time'),t('查看体育活动日历。哪段空闲时间最适合约同学再打一场？','Check the athletics calendar and find a time to suggest to a friend.')]
    ],t('给第一球出界的自己留一句话。','Leave a line for yourself after the first missed serve.')),
    trip('print','create','01',20,'水面上的第二幅画','A second painting',
      t('从湖面取三种颜色，做一张没有校徽的校园明信片。','Pick three colors from the water for a postcard without a logo.'),[
      ['club:digital-illustration',t('先定构图','Find a frame'),t('浏览插画社介绍。先画一条水平线，选画面里唯一的主角。','Read about digital illustration. Draw a horizon and choose a single focal point.')],
      ['place:water-pavilion',t('只看倒影','Only the reflection'),t('在湖心亭附近盯住一扇窗的倒影，记下颜色和形状的变化。','Near the Water Pavilion, watch a window reflected in the lake. Note how its shape and color change.')],
      ['resource:photo-gallery',t('比对一张实景','Compare a photograph'),t('从学校图库挑一张实景图。哪些细节最能让人认出这里？','Browse a campus photograph. Which details give this place away?')]
    ],t('为明信片起一个不含“湖”字的名字。','Title the postcard without using the word “lake.”')),
    trip('paper','study','10',15,'从一段话开始','One paragraph',
      t('带着一段没写完的文字，安排一次同伴互读。','Plan a peer review around a paragraph you have yet to finish.'),[
      ['resource:wls-materials',t('挑一个改动','Choose one revision'),t('看写作中心的讲义。今天先解决一个问题，比如论点和例子之间的关系。','Find a writing handout and pick one issue, such as how your example supports your claim.')],
      ['board:study',t('找到第二位读者','Find a second reader'),t('逛一逛学习互助区。用一句话说明你希望读者重点看哪里。','Visit Study Partners and put your request for feedback into one sentence.')],
      ['hub:rooms?id=lib-1124',t('安排互读','Make space to read'),t('看看 LIB 1124 的小组自习安排。实际可用时间以校方系统为准。','Check LIB 1124 for a small study group. Confirm availability with the university.')]
    ],t('读者看完后，你最希望他们记住哪一句？','Which sentence should stay with your reader?')),
    trip('orbit','study','06',10,'把月亮放到哪里','Where the moon goes',
      t('从天文社到观测台，把一个好奇心变成一条可验证的问题。','Take a question about the sky from the club to the observatory.'),[
      ['club:astronomy',t('带着一个问题','Start with a question'),t('看看天文社关注什么。你想了解天体本身，还是观测它的方法？','Explore the astronomy club. Are you more curious about an object or how to observe it?')],
      ['place:duke-kunshan-observatory',t('天际线','Skyline check'),t('在游戏中找到观测台，转动视角，记下哪边的树和楼挡住了天空。','Visit the virtual observatory and turn around. Which trees or buildings interrupt your view?')],
      ['resource:observatory',t('读一篇校园报道','Read the campus story'),t('核对校方对天文台的介绍，圈出一个你还不熟悉的术语。','Read DKU’s article about the observatory and pick an unfamiliar term.')]
    ],t('想象你只能拍一张天空照片，你会把什么留在前景？','If you had one shot at the sky, what would you keep in the foreground?')),
    trip('game','create','05',30,'不写代码的试玩夜','A paper playtest',
      t('从一个路口开始，用纸和笔做一个能让别人试玩的规则。','Turn a campus intersection into a game you can test with pen and paper.'),[
      ['club:computer-science',t('只写一条规则','Write one rule'),t('逛逛计算机社。设想一个只能左转的校园角色，给它一个目的地。','Visit the computing club. Give a character who can only turn left a destination.')],
      ['resource:game-studio',t('画出第一个关卡','Sketch a first level'),t('了解游戏工作室。在纸上画出三条路，标出起点和一个走不通的出口。','Look up the Game Studio. Draw three paths, a starting point and a dead end.')],
      ['board:studio',t('让别人走一次','Watch a player try it'),t('去游戏工作室讨论区看看。请一位同学试玩，只记下他们第一次停顿的位置。','Visit the playtesting board. Ask someone to try your sketch and note their first hesitation.')]
    ],t('只改一个转弯，能让新玩家更快看懂规则吗？','Can changing one turn make the rule easier to discover?')),
    trip('voices','people','16',20,'一场没有舞台的演出','A stage without a curtain',
      t('从两种校园表演中各借一个动作，为朋友策划三分钟开场。','Borrow a gesture from each of two art forms for a three-minute opener.'),[
      ['club:kunqu',t('一个动作','One gesture'),t('看看昆曲社的介绍，想想怎样用一个动作表示“进门”。','Explore the Kunqu club. How could a single gesture suggest entering a room?')],
      ['club:a-cappella',t('一个声音','One sound'),t('认识无伴奏合唱。试着给那个动作配一个不用乐器的声音。','Meet the a cappella club. Pair the gesture with a sound made without an instrument.')],
      ['hub:notices?compose=1',t('写一份邀请草稿','Draft an invitation'),t('练习写一则双语邀请，描述你想找的搭档。可以只预览，先别发布。','Draft a bilingual invitation describing the collaborator you need. Preview it without posting.')]
    ],t('如果观众只能听到一个声音，你想让他们听见什么？','If your audience could hear just one sound, what would it be?')),
    trip('banks','people','18',30,'沿岸观察员','Along the bank',
      t('对照虚拟河岸与学校资料，拟一份可重复使用的观察清单。','Build an observation checklist from a virtual walk and campus resources.'),[
      ['place:brook-walk',t('选一段岸线','Choose a stretch of bank'),t('在虚拟步道上停一停，找出两种岸边植物可以藏身的环境。','Pause on the virtual walk and look for two different habitats along the water.')],
      ['club:wildlife',t('把猜测写成问题','Turn a guess into a question'),t('了解野生动物社。哪些判断需要实地观察才能成立？','Read about the wildlife club. Which of your ideas would need field observations?')],
      ['resource:environment-center',t('再来一次会记什么？','What would you track?'),t('浏览环境研究中心资料，选一个下次可以用同一方法记录的变量。','Explore the environmental research center and choose one variable you could measure again.')]
    ],t('写下时间、位置和观察项，把想象与实地记录分开。','List a time, place and observation. Keep game details separate from field observations.'))
  ];


  data.trails.push(trip('mine','mine','02',20,'我的社团逛展单','My club crawl',
    t('从 46 个社团中选出三站，比较它们最吸引你的地方。','Choose three of the 46 clubs and see which one catches your interest.'),[
    ['club:running',t('一件熟悉的事','A familiar interest'),t('选一个你已经在做的爱好，看看社团能给这件事带来什么变化。','Pick a familiar activity. What changes when you try it with others?')],
    ['club:jazz',t('从没试过的事','Something new'),t('选一个没接触过的领域，想想加入它最需要的第一项技能。','Try a field you have never explored. What would you learn first?')],
    ['club:board-game',t('可以邀请朋友的事','An invitation'),t('为一位朋友挑选社团，准备一句能打动对方的介绍。','Choose a club for a friend. Give them a reason to come along.')]
  ],t('下一次逛展，你会在哪个摊位多停留五分钟？','Which booth would you spend five more minutes at?')));

  const key=id=>'dku.hub.trails.v1.'+(Hub.me?.id||'guest')+'.'+id;
  const memory=new Map();
  const duration=minutes=>minutes+t(' 分钟',' min');
  // Chromium can create a new file: renderer before a just-written storage
  // transaction is visible there. Carry the most recent successful write in
  // this tab for immediate reloads only. Never mix accounts, or substitute
  // this for a failed persistent save.
  const offline=location.protocol==='file:';
  function load(route){
    const k=key(route.id);
    if(memory.has(k))return memory.get(k);
    let old;
    try{
      old=JSON.parse(localStorage.getItem(k));
      if(offline){
        const copy=JSON.parse(sessionStorage.getItem(k));
        if(copy&&copy.updated>(old?.updated||0)&&Math.abs(Date.now()-copy.updated)<10000)old=copy;
      }
    }catch{/* No persistent storage. */}
    return {
      picks:route.id==='mine'?validatedPicks(route,old?.picks):undefined,
      saved:old?.saved===true, updated:Number(old?.updated)||0,
      checked:route.steps.map((_,i)=>old?.checked?.[i]===true),
      note:typeof old?.note==='string'?old.note.slice(0,480):''
    };
  }
  function validatedPicks(route,picks){
    const valid=Array.isArray(picks)&&picks.length===3&&new Set(picks).size===3&&
      picks.every(id=>data.clubDirectory.some(c=>c.id===id));
    return valid?picks:route.steps.map(([code])=>code.slice(5));
  }
  function store(route,state){
    const k=key(route.id);
    state.updated=Date.now();
    try{
      const text=JSON.stringify(state);
      localStorage.setItem(k,text);
      if(offline)try{sessionStorage.setItem(k,text);}catch{/* Already saved in localStorage. */}
      memory.delete(k);return true;
    }
    catch{memory.set(k,state);return false;}
  }
  const limited=t('存储受限，记录仅在当前页面有效。可下载手记。','Storage unavailable. Download your notes before leaving this page.');
  const count=state=>state.checked.filter(Boolean).length;
  const progress=state=>count(state)===state.checked.length?t('已走完','Finished'):count(state)+' / '+state.checked.length;
  const resume=()=>{
    let recent;
    for(const route of data.trails){
      const state=load(route);
      if((count(state)||state.note||(state.picks&&state.updated))&&!state.checked.every(Boolean)&&state.updated>(recent?.state.updated??-1))recent={route,state};
    }
    return recent;
  };
  Hub.nextTrail=()=>{
    const recent=resume();
    const url=recent?link('trails',{id:recent.route.id}):'#trails';
    return `<a class="tr-call" href="${url}"><i>${icon('map-pin',21)}</i>
      <span><strong>${recent?t('继续探索','Continue')+' · '+recent.route.title:t('校园路线册','Campus trails')}</strong>
      <small>${recent?recent.route.steps[recent.state.checked.indexOf(false)][1]:t('八条主题路线，还能自选三个社团逛展。','Explore eight themed trails or build a club crawl of your own.')}</small></span>
      <b>${recent?progress(recent.state):t('挑一条路线','Find a trail')} ${icon('arrowRight',17)}</b></a>`;
  };
  const pin=(route,state)=>`<button type="button" class="tr-pin" data-pin="${route.id}" aria-pressed="${state.saved}" aria-label="${t('收藏路线','Save trail')+' · '+route.title}">${icon('bookmark',18)}</button>`;
  const stats=route=>`<span class="tr-meta">${topics[route.topic]}<i></i>${icon('clock',15)} ${duration(route.minutes)}</span>`;
  const cover=route=>`<img src="${asset(route.pic)}" alt="" decoding="async" loading="lazy" width="480" height="255">`;
  function catalog(root,params){
    const clean=s=>s.normalize('NFKC').toLowerCase().trim().slice(0,72);
    const category=params.get('topic');
    const filters={
      topic:Object.hasOwn(topics,category)?category:'',
      time:['10','15','20','30'].includes(params.get('time'))?params.get('time'):'',
      saved:params.get('saved')==='1'?'1':'',
      q:(params.get('q')||'').slice(0,72)
    };
    const options=items=>Object.entries(items).map(([id,text])=>`<option value="${id}">${text}</option>`).join('');
    const groups=Object.assign({'':t('所有兴趣','All interests')},topics);
    const desc=t('自主探索，时长仅供参考。进度和手记保存在此浏览器。','Times are estimates. Progress and notes stay in this browser.');
    root.innerHTML=`<section class="tr-intro"><div><h1>${t('校园路线册','Campus trails')}</h1>
      <p>${t('今天想从哪里开始？挑一个主题，走三站，带走一页手记。','Pick a theme, make three stops and take home a page of field notes.')}</p></div>
      <strong class="tr-tally"></strong></section>
      <div class="tr-filters">
        <label>${icon('search',18)}<input type="search" maxlength="72" placeholder="${t('搜索路线或地点','Find a trail or place')}" aria-label="${t('搜索路线或地点','Find a trail or place')}"></label>
        <select name="topic" aria-label="${t('选择兴趣','Choose an interest')}">${options(groups)}</select>
        <select name="time" aria-label="${t('最长用时','Time available')}"><option value="">${t('不限时长','Any duration')}</option>${[10,15,20,30].map(n=>`<option value="${n}">${t('','Up to ')+duration(n)+t('以内','')}</option>`).join('')}</select>
        <button class="tr-saved">${icon('bookmark',16)} ${t('已收藏','Saved')}</button>
      </div>
      <div class="tr-summary"><span role="status"></span><small>${desc}</small></div>
      <div class="tr-grid"></div>
      <div class="tr-empty" hidden><h2>${t('没有相符的路线','No trails match these filters')}</h2><button class="tr-clear">${t('查看全部路线','Show all trails')}</button></div>`;
    const $=s=>root.querySelector(s), search=$('input');
    const cards=data.trails.map(route=>{
      const state=load(route), el=document.createElement('article');
      el.className='tr-card';
      el.innerHTML=`<a data-trail="${route.id}">${cover(route)}<div>${stats(route)}<h2>${route.title}</h2><p>${route.lead}</p>
        <span class="tr-action">${count(state)||state.note?progress(state):t('查看三站','View stops')} ${icon('arrowRight',17)}</span></div></a>${pin(route,state)}`;
      $('.tr-grid').append(el);
      return {route,state,el,searchText:cleanMatch(route)};
    });
    function cleanMatch(route){
      const destinations=route.steps.map(([id])=>{
        const ref=id.split(':')[1];
        const item=data.resources.find(r=>r.id===ref)||data.clubDirectory.find(r=>r.id===ref)||data.forums.find(r=>r.id===ref);
        return item?[item.title,item.alias,item.name,item.label].join(' '):'';
      });
      return [route.search,...destinations].join(' ').normalize('NFKC').toLowerCase();
    }
    function update(){
      const active=Object.fromEntries(Object.entries(filters).filter(([,v])=>v));
      const hash=Object.keys(active).length?link('trails',active):'#trails';
      if(location.hash!==hash)try{history.replaceState(history.state,'',hash);}catch{/* file URLs may be restricted */}
      const terms=clean(filters.q).split(/\s+/);
      let found=0;
      for(const {route,state,el,searchText} of cards){
        const visible=(!filters.topic||route.topic===filters.topic)&&(!filters.time||route.minutes<=Number(filters.time))&&
          (!filters.saved||state.saved)&&terms.every(term=>searchText.includes(term));
        el.hidden=!visible;
        if(visible){
          el.querySelector('a').href=link('trails',{...active,id:route.id});
          found++;
        }
      }
      $('.tr-saved').setAttribute('aria-pressed',String(!!filters.saved));
      $('.tr-empty').hidden=found!==0;
      $('[role=status]').textContent=found+t(' 条路线',found===1?' trail':' trails');
      $('.tr-tally').textContent=t('已走完 ','Completed ')+cards.filter(({state})=>state.checked.every(Boolean)).length+' / '+cards.length;
    }
    for(const el of root.querySelectorAll('select')){
      el.value=filters[el.name];
      el.onchange=()=>{filters[el.name]=el.value;update();};
    }
    search.value=filters.q;
    search.oninput=e=>{if(!e.isComposing){filters.q=search.value;update();}};
    search.oncompositionend=()=>{filters.q=search.value;update();};
    $('.tr-saved').onclick=()=>{filters.saved=filters.saved?'':'1';update();};
    $('.tr-clear').onclick=()=>{
      for(const k in filters)filters[k]='';
      for(const el of root.querySelectorAll('select,input'))el.value='';
      update();search.focus();
    };
    $('.tr-grid').onclick=e=>{
      const button=e.target.closest('[data-pin]');
      if(!button)return;
      const {route,state}=cards.find(c=>c.route.id===button.dataset.pin);
      state.saved=!state.saved;
      if(!store(route,state))toast(limited);
      button.setAttribute('aria-pressed',String(state.saved));update();
      if(filters.saved)$('.tr-saved').focus({preventScroll:true});
    };
    update();
  }

  function destinations(code){
    const [kind,id]=code.split(':');
    const out=[];
    if(kind==='club')out.push([link('clubs',{id}),data.clubDirectory.find(c=>c.id===id).title]);
    if(kind==='club'||kind==='place')out.push([link('game',code),window.Hub.light114?t('在地图查看','View on map'):kind==='club'?t('3D 摊位','3D booth'):t('在 3D 校园查看','View on campus')]);
    if(kind==='hub')out.push([link(id),id.startsWith('rooms')?t('查看教室','View room'):t('公告草稿','Draft notice')]);
    if(kind==='board'){
      const board=data.forums.find(b=>b.id===id);
      out.push([link('forums',{q:board.name}),board.name]);
    }
    if(kind==='resource'){
      const r=data.resources.find(x=>x.id===id);
      if(/^https:\/\//.test(r?.url))out.push([r.url,r.title]);
    }
    return out.map(([url,text])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)} ${icon('external',15)}</a>`).join('');
  }

  const chooseClub=(selected,i)=>`<select class="tr-choose" data-stop="${i}" aria-label="${t('选择社团','Choose club')+' '+(i+1)}">
    ${data.clubDirectory.map(c=>`<option value="${esc(c.id)}" ${selected===c.id?'selected':''}>${esc(c.title)}</option>`).join('')}
  </select>`;
  function journal(root,params,route){
    const state=load(route), other=data.trails[(data.trails.indexOf(route)+1)%data.trails.length];
    params.delete('id');
    const back=params.size?link('trails',params):'#trails';
    root.innerHTML=`<div class="tr-top"><a href="${esc(back)}">${icon('arrowLeft',18)} ${t('所有路线','All trails')}</a>
      <a href="${link('trails',{id:other.id})}">${t('下一条路线','Next trail')} ${icon('arrowRight',18)}</a></div>
      <div class="tr-journal">
        <section class="tr-aside"><div class="tr-photo">${cover(route)}${pin(route,state)}</div>
          <div class="tr-info">${stats(route)}<h1>${route.title}</h1><p>${route.lead}</p>
            <div class="tr-meter"><strong role="status"></strong><button class="tr-reset">${t('重置进度','Reset progress')}</button></div>
            <progress max="${route.steps.length}" aria-label="${t('路线进度','Route progress')}"></progress>
          </div>
        </section>
        <div><p class="tr-hint">${t('链接在新标签页打开。完成一站后在这里打勾，校外链接需联网。','Each link opens a new tab. Check off stops here. University websites require internet access.')}</p>
          <ol>${route.steps.map(([code,name,prompt],i)=>`<li>
            <label><input type="checkbox" value="${i}"><span>${i+1}</span>${icon('check',18)}<strong>${name}</strong></label>
            <p>${prompt}</p>${state.picks?chooseClub(state.picks[i],i):''}
            <div class="tr-links">${destinations(state.picks?'club:'+state.picks[i]:code)}</div></li>`).join('')}</ol>
          <section class="tr-notes">
            <label for="tr-note">${icon('book',20)} ${t('随行手记','Field notes')}</label>
            <p class="tr-finish" hidden>${route.finish}</p>
            <textarea id="tr-note" rows="3" maxlength="480" data-user-text placeholder="${t('记下一个发现，或下次想问的问题。','A discovery or a question for next time…')}"></textarea>
            <div><small role="status"></small><button class="tr-export">${icon('download',16)} ${t('下载手记','Download notes')}</button></div>
          </section>
        </div>
      </div>`;
    const $=s=>root.querySelector(s),note=$('textarea'),status=$('.tr-notes small');
    const checks=root.querySelectorAll('input[type=checkbox]');
    note.value=state.note;
    const local=t('仅保存在此浏览器','Saved in this browser only');
    status.textContent=memory.has(key(route.id))?limited:local;
    function refresh(){
      const n=count(state);
      $('.tr-meter strong').textContent=t('足迹 ','Stops ')+progress(state);
      $('progress').value=n;
      $('.tr-reset').disabled=!n;
      $('.tr-finish').hidden=n!==checks.length;
      checks.forEach((el,i)=>{el.checked=state.checked[i];});
    }
    function save(){
      const ok=store(route,state);
      status.textContent=ok?local:limited;
      if(!ok)toast(limited);
    }
    if(state.picks){
      for(const select of root.querySelectorAll('.tr-choose')){
        select.onchange=()=>{
          const i=Number(select.dataset.stop);
          if(state.picks.includes(select.value)){
            select.value=state.picks[i];toast(t('这家社团已经在路线里了。','That club is already on your trail.'));return;
          }
          state.picks[i]=select.value;
          state.checked[i]=false;
          select.nextElementSibling.innerHTML=destinations('club:'+select.value);
          refresh();save();
        };
      }
    }
    checks.forEach((el,i)=>el.onchange=()=>{
      state.checked[i]=el.checked;
      refresh();save();
      if(state.checked.every(Boolean))toast(t('三站完成，手记里多了一个问题。','Trail complete. A new prompt is waiting in Field notes.'));
    });
    $('.tr-reset').onclick=()=>{
      if(!confirm(t('重置这条路线的足迹？会保留手记和收藏。','Clear the checks for this trail? Your note and bookmark will stay.')))return;
      state.checked.fill(false);refresh();save();
    };
    $('.tr-pin').onclick=e=>{
      state.saved=!state.saved;
      e.currentTarget.setAttribute('aria-pressed',String(state.saved));save();
    };
    // Coalesce typing into a single short write. A navigation, tab switch or
    // explicit export flushes a pending note without retaining detached pages.
    let timer;
    function flush(){
      clearTimeout(timer);timer=undefined;
      window.removeEventListener('pagehide',flush);
      window.removeEventListener('hashchange',flush,true);
      document.removeEventListener('visibilitychange',flush);
      if(note.value===state.note){status.textContent=memory.has(key(route.id))?limited:local;return;}
      state.note=note.value;save();
    }
    note.oninput=()=>{
      status.textContent=t('正在保存…','Saving…');
      clearTimeout(timer);timer=setTimeout(flush,320);
      window.addEventListener('pagehide',flush);
      window.addEventListener('hashchange',flush,true);
      document.addEventListener('visibilitychange',flush);
    };
    note.onblur=flush;
    $('.tr-export').onclick=()=>{
      flush();
      const lines=['DKU Online · '+route.title,route.lead,'',...route.steps.flatMap(([,name,prompt],i)=>[
        (state.checked[i]?'[x] ':'[ ] ')+name+(state.picks?' · '+data.clubDirectory.find(c=>c.id===state.picks[i]).title:''),prompt,''
      ]),t('随行手记','Field notes'),state.note];
      if(state.checked.every(Boolean))lines.push('',route.finish);
      const anchor=document.createElement('a');
      anchor.download='DKU-'+route.id+'-'+(en?'en':'zh')+'.txt';
      anchor.href=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
      anchor.click();
      setTimeout(()=>URL.revokeObjectURL(anchor.href),1500);
    };
    refresh();
  }
  pages.trails=(root,params)=>{
    const route=data.trails.find(row=>row.id===params.get('id'));
    if(route)journal(root,params,route);
    else catalog(root,params);
  };
})();
