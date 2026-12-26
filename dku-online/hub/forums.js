(() => {
  'use strict';
  const {en,t} = window.Hub;
  const H=window.Hub;
  const {esc,icon,toast}=H;
  const items=t=>[
    ['posts',t('校园广场','Campus feed'),t('综合','General'),t('在校园动态中看帖、回复，分享今天遇到的人和事。','Read and reply to posts, or share a moment from your day on campus.'),t('动态 交流 发帖 回复 校园广场 Posts','campus feed updates posts replies'),'social.html?tab=posts','chat','09'],
    ['activities',t('社团与活动','Clubs & events'),t('社团','Clubs'),t('浏览社团活动话题，交流招新和线下见面的安排。','Explore club events, recruitment calls and plans to meet in person.'),t('招新 兴趣 活动 Clubs & events','recruitment interests clubs events'),'rooms.html?tab=events','users','13'],
    ['market',t('校园集市','Campus market'),t('生活','Campus life'),t('闲置教材、电子产品和生活用品，按分类浏览或发布转让。','Browse textbooks, electronics and everyday items by category, or list your own.'),t('二手 交易 书籍 闲置 生活 Market','secondhand marketplace books shopping'),'forum/index.html','store','19'],
    ['study',t('学习互助','Study partners'),t('学习','Study'),t('在学习大厅找自习搭子，一起讨论课业和复习计划。','Meet a study partner in Study Hall to discuss assignments and review plans.'),t('自习 组队 作业 学业 互助 Study Hall','teamwork homework academic help Study Hall'),'rooms.html?server=study&room=study-lounge','book','10'],
    ['projects',t('项目合作','Projects'),t('社团','Clubs'),t('参与项目讨论，查看成员、任务和文件。','Join project discussions, meet teammates and see tasks and files.'),t('项目 社团 任务 文件 Projects','projects teams tasks files'),'native/community.html?app=projects','users','12'],
    ['space',t('兴趣星球','Interest space'),t('社团','Clubs'),t('在社团与项目之间漫游，进入感兴趣的讨论空间。','Explore clubs and projects, then join a conversation that interests you.'),t('项目 社团 Space 星球','projects clubs community space'),'social.html?tab=space','planet','06'],
    ['rally',t('运动搭子','Sports partners'),t('生活','Campus life'),t('走进 Rally Club 乒乓球频道，聊聊球技，找人约球。','Visit the Rally Club table tennis channel to swap tips or find a match.'),t('社团 体育 运动 乒乓 Rally Club','clubs sports table tennis ping pong Rally Club'),'rooms.html?server=sports&room=rally','ball','15'],
    ['studio',t('游戏工作室','Game Studio'),t('学习','Study'),t('分享正在做的游戏原型，为同学的试玩作品提供反馈。','Share a game prototype or try a classmate’s work and offer feedback.'),t('创作 社团 游戏 开发 Game Studio playtesting','creative clubs games development Game Studio playtesting'),'rooms.html?server=studio&room=playtesting','pad','05'],
    ['map',t('校园地图计划','Campus Atlas'),t('综合','General'),t('查看校园地图项目的讨论，交流地标、路线和校园细节。','Discuss campus landmarks, routes and details for the mapping project.'),t('路线 项目 校园地图 Campus Atlas map','routes projects Campus Atlas map'),'rooms.html?server=campus&room=campus-map','map-pin','07'],
    ['quad',t('校园聊天室','The Quad'),t('综合','General'),t('进入 The Quad 公共频道，也能从侧栏切换到其他话题。','Enter the public Quad channel or choose another topic in the sidebar.'),t('聊天 消息 频道 综合 The Quad','chat messages channels general The Quad'),'rooms.html?server=campus&room=general','chat','18']
  ];
  const icons={
    store:'M3 10 5 3h14l2 7a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Zm2 3v8h14v-8M9 21v-5h6v5',
    planet:'M20 12A8 8 0 1 1 4 12a8 8 0 0 1 16 0Zm-16 1C-5 23 14 16 21 9q4-4-3-3',
    ball:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM4 9q5-2 6-6m4 18q1-5 6-6M6 19 19 6',
    pad:'M7 5h10q3 0 4 5l1 6q0 6-5 1l-2-2H9l-2 2q-5 5-5-1l1-6q1-5 4-5Zm0 3v5m-2-2.5h4m7 1h.1m2-2h.1'
  };
  function glyph(key){
    return icons[key]?`<svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.65" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`:icon(key,21);
  }
  // Keep shared links and saved search terms meaningful in either language.
  const otherLanguage=items((zh,english)=>en?zh:english);
  const boards=H.data.forums=items(t).map(([id,name,category,desc,tags,path,key,pic],index)=>({
    id,name,category,desc,tags,path,key,pic,alias:otherLanguage[index].slice(1,5).join(' ')
  }));
  function external(url){
    try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u:null;}catch{return null;}
  }
  const cache=new Map();
  function read(key){
    try{const value=cache.get(key)||JSON.parse(localStorage.getItem(key));if(Array.isArray(value))return value;}catch{}
    return [];
  }
  function write(key,value){
    cache.set(key,value);
    try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{toast(t('浏览器限制了存储，这次更改仅在当前页面生效。','Storage is blocked. This change will last only until you leave this page.'));return false;}
  }
  const art=`<svg class="f-art" aria-hidden="true" viewBox="0 0 450 188" fill="none">
    <g stroke="#abcaff" opacity=".36"><circle cx="247" cy="103" r="182"/><circle cx="247" cy="103" r="151"/><circle cx="247" cy="103" r="120"/></g>
    <g transform="rotate(11 300 110)"><path d="M227 68q0-16 16-16h109q18 0 18 18v58q0 16-18 16h-10v27l-38-27h-61q-16 0-16-16Z" fill="#80efd4"/>
    <path d="M315 84h31m-60 19h60m-55 19h37" stroke="#047975" stroke-width="7" stroke-linecap="round"/></g>
    <g transform="rotate(-9 206 85)"><path d="M118 48q0-21 21-21h127q21 0 21 21v59q0 21-21 21h-69l-43 30v-30h-15q-21 0-21-21Z" fill="#f7fbff"/>
    <g fill="#244bc0"><circle cx="164" cy="78" r="10"/><circle cx="202" cy="78" r="10"/><circle cx="240" cy="78" r="10"/></g></g>
    <path d="m87 72 6 22 21 6-21 6-6 21-6-21-20-6 20-6Zm295-59 4 17 17 5-17 4-4 17-5-17-17-4 17-5Z" fill="#ffce63"/>
    <path d="m104 60-14-7m25-7-7-17m12 117-22 11m225-127 8-16" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  </svg>`;
  H.pages.forums=(root,params)=>{
    const prefix='dku.hub.boards.v1.'+(H.me?.id||'guest')+'.';
    const saved=new Set(read(prefix+'saved').filter(id=>typeof id==='string'));
    let recent=read(prefix+'recent').filter(id=>typeof id==='string');
    let custom=read(prefix+'custom').filter(c=>typeof c?.name==='string'&&external(c.url)&&/^out-\d+$/.test(c.id)).map(({name,url,id})=>({name,url,id})).slice(0,40);
    let tab=t('全部','All');
    const all=()=>[
      ...(H.me?[{id:'live',name:t('在线频道','Live channels'),category:t('综合','General'),desc:t('使用校园账号进入在线频道，查看社团和同学发来的真实消息。','Sign in with your campus account to read messages from clubs and classmates.'),tags:t('实时 社团 讨论 频道','live clubs discussions channels'),key:'send',pic:'04',path:'/#channels',live:true}]:[]),
      ...boards,...custom.map(c=>({...c,category:t('站外','External'),tags:t('外部 论坛','external forums'),desc:external(c.url).hostname,key:'external',pic:'03'}))
    ];
    root.innerHTML=`<div class="f-page">
      <header class="f-banner">${art}<div><h1>${t('论坛导航','Forums')}</h1><p>${t('找个话题加入讨论，或把常去的论坛放在一起。','Join a discussion or keep your favorite forums together.')}</p>
      <button type="button" class="f-add">${icon('plus',17)}${t(' 添加站外论坛',' Add external forum')}</button></div></header>
      <a class="ex-portal" href="#commons">${icon("chat",21)}<strong>${H.labels.commons}</strong><span>${t("提问、组队、失物招领","Questions, teams and lost property")}</span>${icon("arrowRight",18)}</a>
      <div class="f-tools">
        <div class="f-tabs" aria-label="${t('论坛分类','Forum categories')}">${[t('全部','All'),t('综合','General'),t('社团','Clubs'),t('学习','Study'),t('生活','Campus life'),t('站外','External'),t('收藏','Saved'),t('最近访问','Recent')].map(t=>`<button type="button" data-tab="${t}">${t}</button>`).join('')}</div>
        <label class="f-search">${icon('search',18)}<input type="search" placeholder="${t('搜索论坛或话题','Search forums or topics')}" aria-label="${t('搜索论坛或话题','Search forums or topics')}" maxlength="80"></label>
      </div>
      <p class="f-note">${icon('mark',15)} ${H.me?t('“在线频道”连接校园账号。','Live channels use your campus account.'):t('当前为本机模式。','You are in local mode.')}${t(' 标有“本机”的论坛包含示例内容，发帖和回复仅保存在此浏览器。',' Forums marked “Local” include sample content. Posts and replies stay in this browser.')}</p>
      <div class="f-grid"></div>
      <dialog class="f-dialog" aria-label="${t('添加站外论坛','Add external forum')}"><form>
        <div class="h-row"><h2>${t('添加站外论坛','Add external forum')}</h2><button type="button" data-close aria-label="${t('取消','Cancel')}">${icon('x')}</button></div>
        <p>${t('仅保存在当前浏览器。请使用可信的公开网址，不要粘贴带登录凭据的链接。','Links stay in this browser. Use a trusted public URL and leave out login details.')}</p>
        <label>${t('论坛名称','Forum name')}<input required name="title" maxlength="40" placeholder="${t('例如，编程讨论区','For example, Coding Corner')}"></label>
        <label>${t('论坛网址','Forum URL')}<input type="url" name="url" required maxlength="500" placeholder="https://" autocomplete="off"></label>
        <p role="alert"></p><button type="submit">${t('保存入口','Save link')}</button>
      </form></dialog>
    </div>`;
    const $=s=>root.querySelector(s);
    const grid=$('.f-grid'), input=$('.f-search input'), dialog=$('dialog'), form=$('form');
    input.value=(params.get('q')||'').slice(0,80);
    function render(){
      const q=input.value.trim().toLowerCase();
      root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
      const rows=all().filter(b=>(tab===t('全部','All')||tab===b.category||(tab===t('收藏','Saved')&&saved.has(b.id))||(tab===t('最近访问','Recent')&&recent.includes(b.id)))&&
        [b.name,b.category,b.desc,b.tags,b.alias].join(' ').toLowerCase().includes(q));
      if(tab===t('最近访问','Recent'))rows.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
      grid.innerHTML=rows.map(b=>{
        const draft=!b.url&&H.offlineDesk116();
        const team=draft&&b.id==='projects';
        const url=team?'#commons?topic=TEAM':draft?'#commons':b.url||(b.live?b.path:'../'+b.path+(b.path.includes('?')?'&':'?')+'from=hub');
        return `<article class="f-item">
          <div class="f-cover"><img src="${H.asset(b.pic)}" alt=""><span>${glyph(b.key)}</span>
            <button type="button" data-save="${b.id}" aria-label="${t('收藏','Save ')}${esc(b.name)}" aria-pressed="${saved.has(b.id)}">${icon('bookmark',18)}</button></div>
          <div class="f-body">
            <div class="h-row"><h2>${esc(b.name)}</h2><small>${b.url?t('站外','External'):b.live?t('在线','Live'):t('本机','Local')} · ${b.url?'HTTPS':b.category}</small></div>
            <p>${team?t('起草组队说明，填写项目目标、技能需求和时间安排。','Prepare a team request with project goals, roles and availability.'):esc(b.desc)}</p>
            <div class="h-row"><a data-board="${b.id}" href="${esc(url)}" target="${draft?'_self':'_blank'}"  rel="noopener noreferrer">${b.url?t('前往站外论坛','Visit forum'):team?t('项目组队模板','Project team template'):draft?t('写互助草稿','Draft a post'):t('进入论坛','Open forum')} ${icon('external',16)}</a>
            ${b.url?`<button type="button" data-remove="${b.id}">${t('移除入口','Remove link')}</button>`:''}</div>
          </div></article>`;
      }).join('')||`<div class="f-empty"><h2>${q?t('没有匹配的论坛','No matching forums'):tab===t('收藏','Saved')?t('还没有收藏','No saved forums yet'):tab===t('最近访问','Recent')?t('还没有访问记录','No recent visits'):t('还没有站外论坛','No external forums yet')}</h2><button type="button" data-reset>${t('查看全部论坛','Show all forums')}</button></div>`;
    }
    function clear(){tab=t('全部','All');input.value='';render();}
    grid.onclick=e=>{
      const el=e.target.closest('[data-board],[data-save],[data-remove],[data-reset]');
      if(!el)return;
      const {board,save,remove}=el.dataset;
      if(board){
        recent=[board,...recent.filter(i=>i!==board)].slice(0,12);
        write(prefix+'recent',recent);
        if(tab===t('最近访问','Recent'))setTimeout(render,0);
      }else if(save){
        if(saved.has(save))saved.delete(save);else saved.add(save);
        write(prefix+'saved',[...saved]);render();
        grid.querySelector('[data-save="'+save+'"]')?.focus({preventScroll:true});
      }else if(remove){
        if(!confirm(t('从本机移除这个论坛入口？','Remove this forum link from this browser?')))return;
        custom=custom.filter(c=>c.id!==remove);saved.delete(remove);
        write(prefix+'custom',custom);write(prefix+'saved',[...saved]);render();
      }else clear();
    };
    $('.f-tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;input.value='';render();}};
    input.oninput=render;
    $('.f-add').onclick=()=>{form.reset();$('[role=alert]').textContent='';dialog.showModal();};
    $('[data-close]').onclick=()=>dialog.close();
    form.onsubmit=e=>{
      e.preventDefault();
      const name=form.elements.title.value.trim(),url=external(form.elements.url.value);
      const error=$('[role=alert]');
      if(!name||!url){error.textContent=t('请填写名称和不含账号密码的 HTTPS 网址。','Enter a name and an HTTPS URL without a username or password.');return;}
      if(custom.some(c=>c.url===url.href)){error.textContent=t('已添加过这个网址。','This URL is already saved.');return;}
      if(custom.length>=40){error.textContent=t('已保存 40 个站外论坛，请先移除不常用的入口。','You have 40 external forums. Remove a link before adding another.');return;}
      custom.unshift({id:'out-'+Date.now(),name,url:url.href});
      write(prefix+'custom',custom);dialog.close();tab=t('站外','External');input.value='';render();
    };
    render();
  };
})();
