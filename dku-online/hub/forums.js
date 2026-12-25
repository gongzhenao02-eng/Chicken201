(() => {
  'use strict';
  const H=window.Hub;
  const {esc,icon,toast}=H;
  const items=[
    ['posts','校园广场','综合','在校园动态中看帖、回复，分享今天遇到的人和事。','动态 交流 发帖 回复 校园广场 Posts','social.html?tab=posts','chat','09'],
    ['activities','社团与活动','社团','浏览社团活动话题，交流招新和线下见面的安排。','招新 兴趣 活动 Clubs & events','rooms.html?tab=events','users','13'],
    ['market','校园集市','生活','闲置教材、电子产品和生活用品，按分类浏览或发布转让。','二手 交易 书籍 闲置 生活 Market','forum/index.html','store','19'],
    ['study','学习互助','学习','在学习大厅找自习搭子，一起讨论课业和复习计划。','自习 组队 作业 学业 互助 Study Hall','rooms.html?server=study&room=study-lounge','book','10'],
    ['projects','项目合作','社团','参与项目讨论，查看成员、任务和文件。','项目 社团 Projects','native/community.html?app=projects','users','06'],
    ['rally','运动搭子','生活','走进 Rally Club 乒乓球频道，聊聊球技，找人约球。','社团 体育 运动 乒乓 Rally Club','rooms.html?server=sports&room=rally','ball','15'],
    ['studio','游戏工作室','学习','分享正在做的游戏原型，为同学的试玩作品提供反馈。','创作 社团 游戏 开发 Game Studio playtesting','rooms.html?server=studio&room=playtesting','pad','05'],
    ['map','校园地图计划','综合','查看校园地图项目的讨论，交流地标、路线和校园细节。','路线 项目 校园地图 Campus Atlas map','rooms.html?server=campus&room=campus-map','map-pin','07'],
    ['quad','校园聊天室','综合','进入 The Quad 公共频道，也能从侧栏切换到其他话题。','聊天 消息 频道 综合 The Quad','rooms.html?server=campus&room=general','chat','18']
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
  const boards=H.data.forums=items.map(([id,name,category,desc,tags,path,key,pic])=>({id,name,category,desc,tags,path,key,pic}));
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
    try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{toast('浏览器限制了存储，这次更改仅在当前页面生效。');return false;}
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
    let tab='全部';
    const all=()=>[
      ...(H.me?[{id:'live',name:'在线频道',category:'综合',desc:'使用校园账号进入在线频道，查看社团和同学发来的真实消息。',tags:'实时 社团 讨论 频道',key:'send',pic:'04',path:'/#channels',live:true}]:[]),
      ...boards,...custom.map(c=>({...c,category:'站外',tags:'外部 论坛',desc:external(c.url).hostname,key:'external',pic:'03'}))
    ];
    root.innerHTML=`<div class="f-page">
      <header class="f-banner">${art}<div><h1>论坛导航</h1><p>找个话题加入讨论，或把常去的论坛放在一起。</p>
      <button type="button" class="f-add">${icon('plus',17)} 添加站外论坛</button></div></header>
      <div class="f-tools">
        <div class="f-tabs" aria-label="论坛分类">${['全部','综合','社团','学习','生活','站外','收藏','最近访问'].map(t=>`<button type="button" data-tab="${t}">${t}</button>`).join('')}</div>
        <label class="f-search">${icon('search',18)}<input type="search" placeholder="搜索论坛或话题" aria-label="搜索论坛或话题" maxlength="80"></label>
      </div>
      <p class="f-note">${icon('mark',15)} ${H.me?'“在线频道”连接校园账号。':'当前为本机模式。'} 标有“本机”的论坛包含示例内容，发帖和回复仅保存在此浏览器。</p>
      <div class="f-grid"></div>
      <dialog class="f-dialog" aria-label="添加站外论坛"><form>
        <div class="h-row"><h2>添加站外论坛</h2><button type="button" data-close aria-label="取消">${icon('x')}</button></div>
        <p>仅保存在当前浏览器。请使用可信的公开网址，不要粘贴带登录凭据的链接。</p>
        <label>论坛名称<input required name="title" maxlength="40" placeholder="例如，编程讨论区"></label>
        <label>论坛网址<input type="url" name="url" required maxlength="500" placeholder="https://" autocomplete="off"></label>
        <p role="alert"></p><button type="submit">保存入口</button>
      </form></dialog>
    </div>`;
    const $=s=>root.querySelector(s);
    const grid=$('.f-grid'), input=$('.f-search input'), dialog=$('dialog'), form=$('form');
    input.value=(params.get('q')||'').slice(0,80);
    function render(){
      const q=input.value.trim().toLowerCase();
      root.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
      const rows=all().filter(b=>(tab==='全部'||tab===b.category||(tab==='收藏'&&saved.has(b.id))||(tab==='最近访问'&&recent.includes(b.id)))&&
        [b.name,b.category,b.desc,b.tags].join(' ').toLowerCase().includes(q));
      if(tab==='最近访问')rows.sort((a,b)=>recent.indexOf(a.id)-recent.indexOf(b.id));
      grid.innerHTML=rows.map(b=>{
        const url=b.url|| (b.live?b.path:'../'+b.path+(b.path.includes('?')?'&':'?')+'from=hub');
        return `<article class="f-item">
          <div class="f-cover"><img src="${H.asset(b.pic)}" alt=""><span>${glyph(b.key)}</span>
            <button type="button" data-save="${b.id}" aria-label="收藏${esc(b.name)}" aria-pressed="${saved.has(b.id)}">${icon('bookmark',18)}</button></div>
          <div class="f-body">
            <div class="h-row"><h2>${esc(b.name)}</h2><small>${b.url?'站外':b.live?'在线':'本机'} · ${b.url?'HTTPS':b.category}</small></div>
            <p>${esc(b.desc)}</p>
            <div class="h-row"><a data-board="${b.id}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${b.url?'前往站外论坛':'进入论坛'} ${icon('external',16)}</a>
            ${b.url?`<button type="button" data-remove="${b.id}">移除入口</button>`:''}</div>
          </div></article>`;
      }).join('')||`<div class="f-empty"><h2>${q?'没有匹配的论坛':tab==='收藏'?'还没有收藏':tab==='最近访问'?'还没有访问记录':'还没有站外论坛'}</h2><button type="button" data-reset>查看全部论坛</button></div>`;
    }
    function clear(){tab='全部';input.value='';render();}
    grid.onclick=e=>{
      const el=e.target.closest('[data-board],[data-save],[data-remove],[data-reset]');
      if(!el)return;
      const {board,save,remove}=el.dataset;
      if(board){
        recent=[board,...recent.filter(i=>i!==board)].slice(0,12);
        write(prefix+'recent',recent);
        if(tab==='最近访问')setTimeout(render,0);
      }else if(save){
        if(saved.has(save))saved.delete(save);else saved.add(save);
        write(prefix+'saved',[...saved]);render();
        grid.querySelector('[data-save="'+save+'"]')?.focus({preventScroll:true});
      }else if(remove){
        if(!confirm('从本机移除这个论坛入口？'))return;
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
      if(!name||!url){error.textContent='请填写名称和不含账号密码的 HTTPS 网址。';return;}
      if(custom.some(c=>c.url===url.href)){error.textContent='已添加过这个网址。';return;}
      if(custom.length>=40){error.textContent='已保存 40 个站外论坛，请先移除不常用的入口。';return;}
      custom.unshift({id:'out-'+Date.now(),name,url:url.href});
      write(prefix+'custom',custom);dialog.close();tab='站外';input.value='';render();
    };
    render();
  };
})();
