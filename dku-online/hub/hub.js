/* Shared by the Spring, static and portable editions. */
(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const labels = {home:'首页',rooms:'教室预约',notices:'校园公告',forums:'论坛导航',clubs:'社团广场'};
  const paths = {
    search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
    arrowLeft:'M20 12H4m7-7-7 7 7 7', arrowRight:'M4 12h16m-7-7 7 7-7 7',
    'chevron-left':'m15 5-7 7 7 7','chevron-right':'m9 5 7 7-7 7',
    check:'m4 12 5 5L20 6', plus:'M12 5v14M5 12h14', x:'m6 6 12 12M6 18 18 6',
    calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M7 14h2m5 0h2m-9 3h2',
    clock:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6.5V12l3.5 2',
    users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a7 5 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6',
    external:'M14 4h6v6m0-6-9 9m-1-8H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-5',
    download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
    'map-pin':'M19.5 10c0 5.5-7.5 11.5-7.5 11.5S4.5 15.5 4.5 10a7.5 7.5 0 0 1 15 0Zm-5 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
    send:'m3 10 18-7-7 18-3-8zM11 13 21 3',pin:'m15 3 6 6-3 1-4 5v4l-9-9h4l5-4 1-3ZM9 15l-6 6',
    eye:'M2 12q10-15 20 0Q12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    file:'M5 2h9l5 5v15H5zM13 3v5h5M9 12h6m-6 4h4',
    bell:'M4 17h16l-2-4V9A6 6 0 0 0 6 9v4l-2 4Zm6 3q2 3 4 0M12 2v1',
    school:'m2 9 10-6 10 6ZM4 20h16M6 9v11m6-11v11m6-11v11',
    book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    cube:'m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M8 5l8 5',
    bookmark:'M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5Z',
    chat:'M4 4h16q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 1-2ZM8 9h9m-9 4h6',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    refresh:'M20 10a8 8 0 1 0-2 8m2-14v6h-6',
    star:'m12 2 3.1 6.5 7 1-5.1 5 1.2 7L12 18l-6.3 3.5L7 14.4 2 9.5l7-1z',
    mark:'M12 7v6m0 4v.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'
  };
  const icon = (key,size=20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[key]||paths.grid}"/></svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const files={campus:'campus-wide',avenue:'avenue-desktop',gate:'avenue-desktop',water:'stop-water',community:'stop-community',library:'stop-library',sports:'stop-sports'};
  function asset(key) {
    if (window.DKUImages) return window.DKUImages[key] || window.DKUImages.campus;
    return files[key] ? '../assets/'+files[key]+'.jpg' : '../native/gallery/'+key+'.webp';
  }
  function link(page,target) {
    if(page==='game')return '../native/index.html'+(target?'?target='+encodeURIComponent(target):'');
    return '#'+page+(target?'?'+new URLSearchParams(target):'');
  }
  function go(page,params) {
    const url=link(page,params);
    if(location.hash===url) render();
    else location.hash=url;
  }
  let timer;
  function toast(text) {
    clearTimeout(timer);
    $('#toast').textContent=text;
    timer=setTimeout(()=>$('#toast').textContent='',3500);
  }
  async function api(path,method='GET',data) {
    if (location.protocol==='file:' || window.DKUImages || (path!=='me' && !H.me)) throw Error('请先连接校园服务。');
    const headers={Accept:'application/json'};
    if(method!=='GET'){
      if(!H.me?.csrf) throw Error('请刷新页面并重新登录。');
      headers['X-CSRF-TOKEN']=H.me.csrf;
      if(data!==undefined)headers['Content-Type']='application/json';
    }
    const r=await fetch('/api/'+path,{method,headers,cache:'no-store',mode:'same-origin',body:JSON.stringify(data),
      signal:AbortSignal.timeout?.(path==='me'?3500:20000)});
    const text=await r.text();
    let result=null;
    if(text && r.headers.get('content-type')?.includes('json')) result=JSON.parse(text);
    if(!r.ok || (text && !result && result!==false && result!==0))
      throw Object.assign(Error(result?.message || (r.status===403?'登录状态或发布权限已变更，请刷新后重试。':'暂时无法连接校园服务。')),{status:r.status});
    return result;
  }
  const H=window.Hub={icon,esc,asset,toast,api,link,go,pages:{},data:window.DKUCatalog,me:null,labels};
  // Use a new mount per navigation. Even late API responses can only fill their own page.
  async function render(){
    const [route,query]=location.hash.slice(1).split('?');
    const current=Object.hasOwn(labels,route)?route:'home';
    const root=document.createElement('div');
    $('#page').replaceChildren(root);
    document.title=labels[current]+' · DKU Online';
    document.querySelectorAll('.h-nav a').forEach(a=>{
      if(a.hash==='#'+current)a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    try{await H.pages[current](root,new URLSearchParams(query));}
    catch(e){console.error(e);root.innerHTML='<p>页面未能加载，请确认文件完整。</p><a href="#home">返回首页</a>';}
  }
  function search(){
    const dialog=$('#search'),input=dialog.querySelector('input'),list=$('.h-results');
    const data=H.data;
    const groups=[
      ['服务',Object.entries(labels).slice(1).map(([id,title])=>[title,link(id)]).concat([['发布公告',link('notices',{compose:1}),'通知 编辑 招新']])],
      ['教室',data.rooms.map(r=>[r.name,link('rooms',{id:r.id}),r.floor+' 图书馆 空间'])],
      ['社团',data.clubDirectory.map(c=>[c.title+' · '+c.label,link('clubs',{id:c.id}),c.search])],
      ['论坛',data.forums.map(f=>[f.name,link('forums',{q:f.name}),f.tags+' '+f.desc])],
      ['学校资源',data.resources.filter(r=>/^https:\/\//.test(r.url)).map(r=>[r.title,r.url,r.keywords+' '+r.category])]
    ];
    function draw(){
      const clean=s=>s.toLowerCase().replace(/[\s·-]/g,'');
      const word=clean(input.value);
      const hits=groups.map(([name,rows])=>[name,rows.filter(([title,,desc])=>clean(title+' '+(desc||'')).includes(word))]);
      list.innerHTML=hits.map(([title,rows])=>{
        if(!rows.length)return '';
        return `<h3>${title}</h3>`+rows.slice(0,word?rows.length:(title==='服务'?5:2)).map(([name,url])=>`<a href="${esc(url)}" ${url.startsWith('https:')?'target="_blank" rel="noopener noreferrer"':''}>${esc(name)}${icon(url.startsWith('#')?'arrowRight':'external',16)}</a>`).join('');
      }).join('')||'<p>没有匹配项，试试 LIB 1124 或排球。</p>';
      list.scrollTop=0;
    }
    function open(){input.value='';draw();dialog.showModal();input.focus();}
    $('.h-query').insertAdjacentHTML('afterbegin',icon('search'));
    dialog.querySelector('button').innerHTML=icon('x');
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest('a,button'))dialog.close();};
    input.oninput=draw;
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)list.querySelector('a')?.click();};
    $('#find').onclick=open;
    window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}});
  }
  document.addEventListener('DOMContentLoaded',async()=>{
    $('.h-nav').innerHTML=Object.entries(labels).map(([key,name])=>`<a href="#${key}">${name}</a>`).join('');
    $('#find').innerHTML=icon('search')+'<span>搜索</span><kbd>'+(navigator.platform.includes('Mac')?'⌘':'Ctrl')+' K</kbd>';
    $('#campus').href=link('game');
    $('#campus').innerHTML=icon('cube',18)+'3D 校园';
    try{const me=await api('me');if(me?.csrf)H.me=me;}catch{/* Standalone build. */}
    $('#mode').textContent=H.me?'已连接校园服务 · '+(H.me.profile?.nickname||'访客'):'本机模式 · 数据保存在当前浏览器';
    window.addEventListener('hashchange',render);
    render();
    search();
  });
})();
