(() => {
  'use strict';
  const {en,t} = window.Hub;
  const H=window.Hub;
  const {esc,icon,toast}=H;
  // Keep portable file links on the self-contained community page. HTTP links
  // enter the same apps as the launcher, including when opened in a new tab.
  const app=id=>location.protocol==='file:'
    ?'../native/community.html?app='+(id==='explore'?'search':id)+'&from=hub'
    :'../native/?app='+id+'&from=hub';
  const items=t=>[
    ['questions',t('校园问答','Questions'),t('综合','General'),t('分享校园经验，或请同学指点迷津。','Ask for advice or help a classmate find an answer.'),t('提问 经验 路线 地图','answers directions map'),'#commons?topic=ASK','chat','09'],
    ['study',t('学习互助','Study partners'),t('学习','Study'),t('找人一起自习、互读作业或复习考试。','Find a study partner, swap papers for feedback or review for an exam.'),t('自习 组队 作业 学业 互助','teamwork homework academic help'),'#commons?topic=STUDY','book','10'],
    ['studio',t('项目组队','Project teams'),t('社团','Clubs'),t('招募项目成员，邀请同学试用原型并提供反馈。','Recruit teammates or invite classmates to try a prototype and share feedback.'),t('创作 社团 游戏 工作室 开发 招新','creative clubs games studio playtesting recruitment'),'#commons?topic=TEAM','users','05'],
    ['items',t('失物招领','Lost and found'),t('生活','Campus life'),t('查看遗失物品线索，或记录拾到物品的交接位置。','Look for a missing item or share where you left a found item.'),t('丢失 寻物 拾到 物品','missing property items'),'#commons?topic=ITEMS','search','07'],
    ['activities',t('校园生活','Campus life'),t('活动','Activities'),t('交流社团活动、体育约伴和日常生活小贴士。','Discuss club activities, find a sports partner or share everyday tips.'),t('社团 体育 运动 乒乓 活动','clubs sports table tennis activities events'),'#commons?topic=LIFE','school','13'],
    ['projects',t('项目合作','Projects'),t('社团','Clubs'),t('进入已有团队的讨论室，安排任务、共享文件。','Open your project room to discuss tasks and share files.'),t('项目 社团 任务 文件','projects teams tasks files'),app('projects'),'file','12'],
    ...(!H.tablet?[
      ['market',t('校园集市','Campus market'),t('生活','Campus life'),t('浏览或发布闲置书籍、电子产品和生活用品。','Browse or list secondhand books, electronics and household items.'),t('二手 交易 书籍 闲置 生活','secondhand marketplace books shopping'),'../forum/index.html?from=hub','bookmark','19'],
      ...(!H.light114?[['posts',t('校园广场','Explore'),t('综合','General'),t('看看同学发布的照片和动态，分享今天的校园见闻。','Browse photos and posts, or share a moment from your day on campus.'),t('动态 交流 发帖 回复','campus feed updates posts replies'),app('explore'),'chat','18']]:[])
    ]:[])
  ];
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
      ...(H.me&&!H.tablet?[{id:'live',name:t('在线频道','Live channels'),category:t('综合','General'),desc:t('使用校园账号进入在线频道，查看社团和同学发来的真实消息。','Sign in with your campus account to read messages from clubs and classmates.'),tags:t('实时 社团 讨论 频道','live clubs discussions channels'),key:'send',pic:'04',path:'/#channels',live:true}]:[]),
      ...boards.filter(b=>!H.offlineDesk116()||b.path.startsWith('#')),...custom.map(c=>({...c,category:t('站外','External'),tags:t('外部 论坛','external forums'),desc:external(c.url).hostname,key:'external',pic:'03'}))
    ];
    root.innerHTML=`<div class="f-page">
      <header class="f-banner">${art}<div><h1>${H.labels.forums}</h1><p>${t('找个话题加入讨论，或把常去的论坛放在一起。','Join a discussion or keep your favorite forums together.')}</p>
      <button type="button" class="f-add">${icon('plus',17)}${t(' 添加站外论坛',' Add external forum')}</button></div></header>
      <a class="ex-portal" href="#commons">${icon("chat",21)}<strong>${H.labels.commons}</strong><span>${t("提问、组队、失物招领","Questions, teams and lost property")}</span>${icon("arrowRight",18)}</a>
      <div class="f-tools">
        <div class="f-tabs" aria-label="${t('论坛分类','Forum categories')}">${[t('全部','All'),t('收藏','Saved'),t('最近访问','Recent'),t('站外','External')].map(t=>`<button type="button" data-tab="${t}">${t}</button>`).join('')}</div>
        <label class="f-search">${icon('search',18)}<input type="search" placeholder="${t('搜索论坛或话题','Search forums or topics')}" aria-label="${t('搜索论坛或话题','Search forums or topics')}" maxlength="80"></label>
      </div>
      <p class="f-note">${icon('mark',15)} ${H.me?t('校园互助使用校园账号，请在发布前确认可见范围。','Check who can read your post before sharing it on the campus exchange.'):t('离线可编辑和复制互助草稿。发布与回复需要连接校园服务器。','You can draft and copy questions offline. Connect to the campus server to publish or reply.')}</p>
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
        const url=b.url||b.path;
        const topic=url.startsWith('#commons');
        const popup=b.url||(!H.tablet&&!topic);
        const action=b.url?t('前往站外论坛','Visit forum'):topic&&!H.me?t('起草求助','Draft a post'):t('打开','Open');
        const scope=b.url?'HTTPS':b.live||topic&&H.me?t('在线','Live'):topic?t('草稿','Draft'):t('本机','Local');
        return `<article class="f-item">
          <div class="f-cover"><img src="${H.asset(b.pic)}" alt=""><span>${icon(b.key,21)}</span>
            <button type="button" data-save="${b.id}" aria-label="${t('收藏','Save ')}${esc(b.name)}" aria-pressed="${saved.has(b.id)}">${icon('bookmark',18)}</button></div>
          <div class="f-body">
            <div class="h-row"><h2>${esc(b.name)}</h2><small>${scope}</small></div>
            <p>${esc(b.desc)}</p>
            <div class="h-row"><a data-board="${b.id}" href="${esc(url)}" target="${popup?'_blank':'_self'}" rel="noopener noreferrer">${action} ${icon(popup?'external':'arrowRight',16)}</a>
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
