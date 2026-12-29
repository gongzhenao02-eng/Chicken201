/* Shared by the Spring, static and portable editions. */
(() => {
  'use strict';
  const en = window.DKU112?.lang === 'en';
  const t = (zh, english) => en ? english : zh;
  const tablet=!!window.frameElement?.closest('.os-content');
  if(tablet)document.documentElement.dataset.tablet='original';
  // Only localize authored catalog and interface strings. Preserve posts, custom
  // URLs, drafts, account names and search inputs in the original language.
  document.documentElement.lang = en ? 'en' : 'zh-CN';
  if (en) {
    document.querySelector('.h-brand').ariaLabel='DKU Online home';
    document.querySelector('.h-nav').ariaLabel='Services';
    document.querySelector('#find').ariaLabel='Search campus';
    document.querySelector('#search').ariaLabel='Search campus';
    document.querySelector('.h-query input').ariaLabel='Search terms';
    document.querySelector('.h-query button').ariaLabel='Close search';
    document.querySelector('.h-foot span').textContent='DKU Online / Campus services';
    document.querySelector('#page p').textContent='Opening campus services…';
    document.title='Campus services · DKU Online';
  }
  const $ = sel => document.querySelector(sel);
  $('.h-query input').placeholder=t('搜教室、社团、路线或学校资源','Search rooms, clubs, trails or resources');
  const labels = {home:t('今日','Today'),events:t('活动','Events'),resources:t('办事','Resources'),rooms:t('教室预约','Rooms'),notices:t('校园公告','Notices'),forums:t('论坛导航','Forums'),clubs:t('社团广场','Clubs'),trails:t('路线册','Trails'),inbox:t('收件箱','Inbox'),meetup:t('碰个面','Meet up'),atlas:t('校园路线图','Campus map'),commons:t('校园互助','Campus exchange')};
  if(tablet){
    labels.forums=t('讨论区','Boards');
    labels.inbox=t('校园动态','Campus updates');
  }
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
    if(page==='game'&&light114)return link('atlas',target?{to:target}:null);
    if(page==='game')return '../native/index.html'+(target?'?target='+encodeURIComponent(target):'');
    return '#'+page+(target?'?'+new URLSearchParams(target):'');
  }
  function handoff(url){
    if(!tablet||!url?.startsWith('#')||url.slice(1).split('?')[0]===H.route115)return false;
    parent.postMessage({type:'dku:navigate',screen:'hub',context:{path:url.slice(1)}},location.origin);
    return true;
  }
  function go(page,params) {
    const url=link(page,params);
    if(handoff(url))return;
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
    if (location.protocol==='file:' || window.DKUImages || (path!=='me' && !H.me)) throw Error(t('请先连接校园服务。','Connect to campus services first.'));
    if(method==='GET'&&!navigator.onLine&&hasLocalPack())throw Error('Offline');
    const headers={Accept:'application/json'};
    if(method!=='GET'){
      if(!H.me?.csrf) throw Error(t('请刷新页面并重新登录。','Refresh this page and sign in again.'));
      headers['X-CSRF-TOKEN']=H.me.csrf;
      if(data!==undefined)headers['Content-Type']='application/json';
    }
    const r=await fetch('/api/'+path,{method,headers,cache:'no-store',mode:'same-origin',body:JSON.stringify(data),
      signal:AbortSignal.timeout?.(path==='me'?3500:20000)});
    const text=await r.text();
    let result=null;
    if(text && r.headers.get('content-type')?.includes('json')) result=JSON.parse(text);
    if(!r.ok || (text && !result && result!==false && result!==0))
      throw Object.assign(Error(result?.message || (r.status===403?t('登录状态或发布权限已变更，请刷新后重试。','Your session or posting permissions changed. Refresh the page and try again.'):t('暂时无法连接校园服务。','Unable to reach campus services right now.'))),{status:r.status});
    return result;
  }
  const directory = window.DKUCatalog={};
  const titles = {"dkuhub": "DKUHub", "canvas": "Canvas", "calendar": "Academic Calendar", "registrar": "Registrar", "advising": "Academic Advising", "tutoring": "ARC peer tutoring", "wls-writing": "WLS writing support", "wls-language": "WLS language support", "library": "Library", "study-spaces": "Library Study Spaces", "game-studio": "Game Studio", "innovation-hub": "Innovation Hub", "it-help": "IT Service Desk", "it-start": "IT setup for new students", "eprint": "ePrint", "mercury": "Mercury", "housing-help": "Housing", "campus-card": "Lost or replacement DKUID", "career": "Career Services", "study-away": "Global Education", "clubs": "Clubs", "engagement": "Campus Engagement", "clinic": "Campus Clinic", "caws": "CAWS", "saso": "SASO", "sports": "Athletics", "sports-hours": "Sports Hours", "transport": "Maps & Directions", "directory": "Campus Directory", "bulletin": "Undergraduate Bulletin", "majors": "Majors", "academic-policies": "Academic Policies", "first-year": "First-year Students", "signature-work": "Signature Work", "student-research": "Undergraduate Research", "floor-plan": "Library Floor Plan", "library-hours": "Library Hours", "library-borrow": "Borrowing", "library-equipment": "Equipment Lending", "library-request": "Document Delivery", "library-study": "Library Spaces", "network-vpn": "DKU VPN", "room-booking": "Campus Room Booking", "career-coaching": "Career Coaching", "international-help": "International Student Services", "dining": "Campus Dining", "mail-center": "Campus Mail Center", "visit-campus": "Campus Visits", "visitor-access": "Visitor Access", "official-campus-map": "Campus Map", "photo-gallery": "Photo Gallery", "observatory": "Observatory", "sport-clubs": "Sport Clubs", "support-contacts": "Campus Support", "residence-guide": "Residence Life", "conference-center": "Conference Center", "dku-terms": "DKU glossary", "advising-faq": "Advising FAQ", "arc-coaching": "ARC academic coaching", "arc-workshops": "ARC workshops", "peer-tutor-role": "Become a peer tutor", "academic-access": "Academic accommodations", "integrity-guide": "Academic integrity", "faculty-directory": "Faculty directory", "faculty-lunch": "FLUNCH with a professor", "summer-research": "Summer Research Scholars", "independent-study": "Independent study", "sw-grant": "Signature Work research grants", "sw-milestones": "Signature Work milestones", "sw-calendar": "Signature Work calendar", "sw-thematic": "SW thematic courses", "sw-rcr": "Research conduct training", "sw-archive": "Signature Work archive", "sw-ai-policy": "SW generative AI policy", "sw-templates": "Signature Work templates", "duke-study-away": "Study away at Duke", "duke-credit": "Duke credit transfer", "host-credit": "Host credit transfer", "go-programs": "Global Opportunities", "whu-exchange": "Wuhan University exchange", "career-library": "Résumé and cover letter resources", "career-workshops": "Career workshops", "alumni-network": "Alumni networking", "grad-application": "Graduate applications", "internship-jobs": "Internships and jobs", "student-worker": "Student Worker Program", "book-renew": "Hold, recall and renew", "book-locator": "Find a book on the shelf", "poster-print": "Poster printing", "library-devices": "Library workstations", "library-suggest": "Suggest a purchase", "ask-librarian": "Ask a librarian", "course-reserves": "Course reserves", "textbook-forms": "Textbooks and forms", "reading-list": "Leganto reading lists", "course-guides": "Course research guides", "dku-databases": "DKU research databases", "citation-tools": "Zotero and EndNote", "data-consult": "Data and visualization help", "dataset-search": "Dataset finder", "library-workshops": "Library workshop archive", "wls-materials": "WLS writing handouts", "netid-setup": "Activate a NetID", "duo-mfa": "Duo and MFA", "student-email": "Student email setup", "campus-wifi": "Campus Wi-Fi", "student-software": "Licensed software", "zoom-setup": "Zoom setup", "room-eligibility": "Room booking eligibility", "it-status": "IT service status", "inhub-tools": "Innovation Hub equipment", "inhub-booking": "Maker bookings and 3D printing", "dii-incubator": "Dii student incubator", "co-innovate": "Co-Innovate projects", "media-catalog": "Media arts gear catalog", "media-loans": "Media equipment checkout", "digital-kunshan": "Kunshan digital humanities", "residence-halls": "Residence halls", "room-assignment": "Room assignments", "living-communities": "Living Learning Communities", "residence-roles": "Residence Life roles", "sports-loans": "Sports gear and bikes", "athletics-calendar": "Athletics calendar", "fitness-programs": "Classes, swimming and climbing", "athletics-rules": "Sports Complex rules", "sports-entry": "Sports Complex membership", "pe-courses": "Physical education", "dku-moves": "DKU Moves", "sports-work": "Athletics student jobs", "engagement-jobs": "Campus Engagement jobs", "first-year-life": "First-Year Experience", "campus-traditions": "Campus traditions", "campus-board": "Campus Activities Board", "campus-arts": "Arts and culture", "volunteer-service": "Volunteer programs", "social-practice": "Social practice", "saso-process": "Accessibility application steps", "saso-request": "Request accommodations", "saso-tools": "Accessible documents", "arrival-month": "First month at DKU", "culture-expo": "World Culture Expo", "dku-web-index": "DKU web index", "dku-contacts": "University contacts", "kunshan-transit": "Getting around Kunshan", "gsi-campus": "Summer campus guide", "events-calendar": "Featured events", "campus-news": "DKU News", "css-office": "Chinese Student Services", "case-management": "Case management", "global-health": "Global Health Research Center", "environment-center": "Environmental Research Center", "dirc": "Digital Innovation Research Center", "humanities-center": "Humanities Research Center", "cscc": "Center for the Study of Contemporary China", "zuchongzhi": "Zu Chongzhi Center", "whu-duke": "WHU-Duke Research Institute", "advisor-dropin": "Advising drop-in hours"};
  function localizeResources(){
    for (const r of directory.resources) {
      r.alias = en ? r.title : titles[r.id];
      if (en && titles[r.id]) r.title = titles[r.id];
    }
  }
  // An installed offline service pack has its own 2D map even when 3D is absent.
  let offlineService;
  try{offlineService=navigator.serviceWorker;}catch{}
  const hasLocalPack=()=>offlineService?.controller?.scriptURL===new URL('worker116.js',location.href).href;
  offlineService?.addEventListener('message',event=>{
    if(hasLocalPack()&&event.source===offlineService.controller&&event.data?.type==='desk-repair')
      toast(t('本机文件不完整。请联网后在首页的离线管理中检查更新。','Local files are incomplete. Reconnect and check Offline files on Home.'));
  });
  let light114=document.documentElement.hasAttribute('data-lite114')||
    (location.protocol!=='file:'&&!navigator.onLine&&hasLocalPack());
  // A captive or disconnected network may still report navigator.onLine.
  // A failed session check on an installed desk must keep internal links local.
  const offlineDesk116=()=>!!window.DKUImages||(hasLocalPack()&&(!H.me||!navigator.onLine));
  const H=window.Hub={tablet,light114,offlineDesk116,en,t,icon,esc,asset,toast,api,link,go,pages:{},initialize:{catalog:localizeResources},data:directory,me:null,labels};
  // Only these names can trigger a load. Classic scripts also work in a
  // double-clicked, fully offline file:// copy, without a local HTTP server.
  const desk=['rooms','events114','notices','clubs-data115','clubs','today114'];
  const map=['places114','atlas114'];
  const routes={
    home:[...desk,'trails','offline116','home','today114.css','trails.css'],
    inbox:[...desk,'today114.css'],
    events:['rooms','events114','events114.css',...map,'atlas114.css'],
    rooms:['rooms','events114','rooms.css','today114.css'],
    notices:['notices','notices.css'],
    clubs:['clubs-data115','clubs','clubs.css'],
    forums:['forums','forums.css'],
    resources:['catalog','resources114','resources114.css'],
    trails:['clubs-data115','clubs','catalog','forums','trails','trails.css'],
    meetup:['rooms','events114','meetup114','meetup114.css'],
    atlas:[...map,'today114.css','atlas114.css'],
    commons:[...map,'exchange115'],
    search:[...desk,...map,'forums','trails','catalog']
  };
  const pendingCleanup=new Set();
  H.onLeave116=cleanup=>{pendingCleanup.add(cleanup);return ()=>pendingCleanup.delete(cleanup);};
  const cleanupRoute=()=>{
    const callbacks=[...pendingCleanup];pendingCleanup.clear();
    for(const close of callbacks)try{close();}catch(err){console.warn('View cleanup',err);}
  };
  addEventListener('pagehide',cleanupRoute);
  addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  const requests=new Map();
  function fetchAsset(name){
    if(requests.has(name))return requests.get(name);
    const css=name.endsWith('.css');
    const node=document.createElement(css?'link':'script');
    if(css){node.rel='stylesheet';node.href=name;}
    else node.src=name+'.js';
    const job=new Promise((resolve,reject)=>{
      node.onload=()=>resolve();
      node.onerror=()=>{
        requests.delete(name);
        node.remove();
        reject(Error('Could not load '+name));
      };
      document.head.append(node);
    });
    requests.set(name,job);
    return job;
  }
  const resourceProfile=()=>{
    try{return !!localStorage.getItem('dku.hub.resources.v1.'+(H.me?.id??'guest'));}
    catch{return false;}
  };
  const identity=api('me').then(me=>{if(me?.csrf)H.me=me;}).catch(()=>{}).then(()=>{
    if(offlineDesk116())H.light114=light114=true;
  });
  async function prepare(page){
    const parts=['account116','exchange115.css',...routes[page]];
    // Run requests in parallel with the session check. Factories that need
    // other modules run in declaration order once all their inputs are ready.
    await Promise.all([identity,...parts.map(fetchAsset)]);
    if(page==='home'&&!H.resourceSummary114&&resourceProfile()){
      parts.push('catalog','resources114');
      await Promise.all([fetchAsset('catalog'),fetchAsset('resources114')]);
    }
    for(const key of parts)if(H.initialize[key]){
      H.initialize[key]();
      delete H.initialize[key];
    }
    if(!$('#ex-account'))H.installAccount115?.();
  }
  // The first saved service shortcut might originate in a second tab.
  window.addEventListener('storage',event=>{
    if(H.route115==='home'&&!H.resourceSummary114&&event.key?.startsWith('dku.hub.resources.v1.')&&resourceProfile()){
      prepare('home').then(()=>{
        if(H.route115==='home')window.dispatchEvent(new Event('dku-resources115'));
      }).catch(()=>toast(t('办事快捷方式未更新，请刷新。','Refresh to update your service shortcuts.')));
    }
  });
  function retry(root,action){
    root.innerHTML='<p role="alert">'+t('部分文件加载失败，请检查网络或解压目录。','Some files could not load. Check your connection or extracted folder.')+'</p>'+
      '<button type="button" class="h-more" data-retry>'+t('重试','Retry')+'</button> · <a href="#home">'+t('返回首页','Back to home')+'</a>';
    root.querySelector('[data-retry]').onclick=e=>{e.stopPropagation();action();};
  }
  const route=()=>{
    const key=location.hash.slice(1).split('?')[0];
    return Object.hasOwn(labels,key)?key:'home';
  };
  // Start only the requested route, even when entering via a deep link.
  const first=route();
  H.cover116=window.DKUImages?asset('01'):innerWidth*(devicePixelRatio||1)<=820||navigator.connection?.saveData?'small116/01.webp':asset('01');
  // One request per kind on a cold Web home load. The same promises also
  // serve fast route changes. Every constituent remains individually loadable
  // on file: and on hosts missing the generated pack.
  if(first==='home'&&/^https?:$/.test(location.protocol)&&!window.DKUImages){
    const urgent=['account116','exchange115.css',...routes.home];
    for(const css of [false,true]){
      const group=urgent.filter(n=>n.endsWith('.css')===css);
      const name=css?'daily116.css':'daily116';
      const load=fetchAsset(name).catch(()=>{
        for(const key of group)requests.delete(key);
        return Promise.all(group.map(fetchAsset));
      });
      for(const key of group)requests.set(key,load);
    }
  }
  if(first==='home'&&!window.DKUImages){
    const cover=document.createElement('link');
    cover.rel='preload';cover.as='image';cover.href=H.cover116;cover.fetchPriority='high';
    document.head.append(cover);
  }
  let startup=prepare(first);
  startup.catch(()=>{}); // render presents a retry if still on this route.
  function tabletTools(section){
    const shortcuts={
      atlas:[['directions','cube',t('三维漫游','Walk in 3D')],['trails','map-pin',labels.trails],['tours','grid',t('校园探索','Campus tours')]],
      trails:[['atlas','arrowLeft',labels.atlas]],
      resources:[['directory','map-pin',t('附近服务','Nearby services')]],
      rooms:[['study','book',t('自习空间','Study spaces')]],
      clubs:[['fair','users',t('社团展位','Club booths')]],
      notices:[['inbox','bell',labels.inbox]],
      inbox:[['notices','arrowLeft',labels.notices]]
    };
    document.querySelectorAll('.h-actions .h-tool').forEach(el=>el.remove());
    for(const [key,glyph,name] of shortcuts[section]||[]){
      $('#find').insertAdjacentHTML('beforebegin',`<a class="h-tool" href="#${key}">${icon(glyph,17)}${name}</a>`);
    }
  }
  async function render(){
    cleanupRoute();
    H.leaveDesk114?.();
    H.leaveHome?.();H.leaveHome=null;
    const current=route(),hash=location.hash;
    const active=()=>root.isConnected&&location.hash===hash;
    if(tablet&&H.route115!==current)tabletTools(current);
    H.route115=current;
    const root=document.createElement('div');
    $('#page').replaceChildren(root);
    document.title=labels[current]+' · DKU Online';
    document.querySelectorAll('.h-nav a').forEach(a=>{
      if(a.hash==='#'+(current==='commons'?'forums':current))a.setAttribute('aria-current','page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0,0);
    root.innerHTML='<p role="status">'+t('正在打开…','Opening…')+'</p>';
    const ready=startup&&current===first?startup:prepare(current);
    startup=null;
    try{
      await ready;
      if(!active())return;
      await H.pages[current](root,new URLSearchParams(hash.split('?')[1]));
    }catch{
      if(active())retry(root,render);
    }
  }
  // Build and normalize the search catalogue on the first actual query.
  function searchIndex(dialog,input,list){
    const data=H.data;
    const groups=[
      [t('服务','Services'),Object.entries(labels).slice(1).map(([id,title])=>[title,link(id)]).concat([[t('发布公告','New notice'),link('notices',{compose:1}),t('通知 编辑 招新','announcement editor recruitment')]])],
      [t('校园地图','Campus map'),(H.mapDirectory114||[]).map(([id,zh,english])=>[en?english:zh,link('atlas',{to:id}),[zh,english,id.startsWith('door:')?'':id].join(' ')])],
      [t('教室','Classroom'),data.rooms.map(r=>[r.name,link('rooms',{id:r.id}),r.floor+t(' 图书馆 空间',' Library space')])],
      [t('社团','Clubs'),data.clubDirectory.map(c=>[c.title+' · '+(en ? c.place : c.label),link('clubs',{id:c.id}),c.search])],
      [t('论坛','Forums'),data.forums.map(f=>[f.name,link('forums',{q:f.name}),[f.tags,f.desc,f.alias].join(' ')])],
      [t('校园路线','Campus trails'),data.trails.map(row=>[row.title,link('trails',{id:row.id}),row.search])],
      [t('学校资源','University resources'),data.resources.filter(r=>/^https:\/\//.test(r.url)).map(r=>[r.title,r.url,[r.keywords,r.category,r.alias,r.summary].join(' ')])]
    ];
    // Normalize the fixed catalogue once. A broad query can match hundreds
    // of rows, so expand each group on demand rather than rebuilding it all.
    const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·-]/g,'');
    groups.push([labels.commons,H.topics115?.map(([tag,title,help])=>[title,link('commons',{topic:tag}),help])||[]]);
    const index=groups.map(([name,rows])=>[name,rows.map(([title,url,desc])=>
      ({title,url,key:clean(title+' '+(desc||'')),head:clean(title)}))]);
    function result(row){
      if(row.node)return row.node;
      const anchor=document.createElement('a');
      anchor.href=row.url;
      if(row.url.startsWith('https:')){
        anchor.target='_blank';anchor.rel='noopener noreferrer';
      }
      anchor.textContent=row.title;
      anchor.insertAdjacentHTML('beforeend',icon(row.url.startsWith('#')?'arrowRight':'external',16));
      return row.node=anchor;
    }
    let last,matches;
    const dynamic=t('我的日程与校园动态','My plans and updates');
    index.push([dynamic,[]]);
    function refreshContext(){
      const hits=H.searchDesk114?.()||[];
      index[index.length-1][1]=hits.map(([title,url,desc])=>({title,url,head:clean(title||''),key:clean((title||'')+' '+(desc||''))}));
      last=undefined;
    }
    function more(i,from){
      const button=document.createElement('button');
      button.type='button';button.className='h-more';
      button.dataset.group=i;button.dataset.from=from;
      button.textContent=t('展开更多','Show more')+' ('+(matches[i].length-from)+')';
      return button;
    }
    function draw(){
      const word=clean(input.value);
      if(word===last)return;
      last=word;
      if(tablet&&!word){
        list.innerHTML='<p>'+t('输入关键词，查找教室、社团、路线或办事指南。','Type a room number, club, trail or service to search across campus.')+'</p>';
        return;
      }
      matches=index.map(([,rows])=>{
        if(!word)return rows;
        const hits=rows.filter(row=>row.key.includes(word));
        const rank=({head})=>head===word?0:head.startsWith(word)?1:head.includes(word)?2:3;
        return hits.sort((a,b)=>rank(a)-rank(b));
      });
      const nodes=[];
      matches.forEach((rows,i)=>{
        if(!rows.length)return;
        const heading=document.createElement('h3');
        heading.textContent=index[i][0];
        const count=word?10:i===0?rows.length:2;
        nodes.push(heading,...rows.slice(0,count).map(result));
        if(word&&rows.length>count)nodes.push(more(i,count));
      });
      if(nodes.length)list.replaceChildren(...nodes);
      else list.innerHTML=t('<p>没有匹配项，试试 LIB 1124 或排球。</p>','<p>No matches. Try LIB 1124 or volleyball.</p>');
      list.scrollTop=0;
    }
    function show(){
      refreshContext();draw();
      H.enableSearch114?.().then(()=>{if(dialog.open&&document.activeElement===input){refreshContext();draw();}}).catch(()=>{});
    }
    dialog.onclick=e=>{
      const next=e.target.closest('.h-more');
      if(next){
        const i=Number(next.dataset.group),from=Number(next.dataset.from),end=from+25;
        const nodes=matches[i].slice(from,end).map(result);
        if(matches[i].length>end)nodes.push(more(i,end));
        next.replaceWith(...nodes);
        nodes[0]?.focus({preventScroll:true});
      }else if(e.target===dialog||e.target.closest('a,button'))dialog.close();
    };
    input.oninput=e=>{if(!e.isComposing)draw();};
    input.oncompositionend=draw;
    dialog.onkeydown=e=>{
      if(e.key==='Escape'&&!e.isComposing){e.preventDefault();dialog.close();return;}
      if(e.isComposing)return;
      if(e.key==='Enter'&&e.target===input){draw();list.querySelector('a')?.click();}
      if(!['ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();
      const rows=[input,...list.querySelectorAll('a,button')];
      const n=rows.indexOf(e.target)+(e.key==='ArrowDown'?1:-1);
      rows[(n+rows.length)%rows.length].focus();
    };
    return show;
  }
  function search(){
    const dialog=$('#search'),input=dialog.querySelector('input'),list=$('.h-results');
    $('.h-query').insertAdjacentHTML('afterbegin',icon('search'));
    dialog.querySelector('button').innerHTML=icon('x');
    dialog.onclick=e=>{if(e.target===dialog||e.target.closest('button'))dialog.close();};
    let show,revision=0;
    async function load(){
      const current=++revision;
      list.textContent=t('正在打开搜索…','Opening search…');
      try{
        await prepare('search');
        if(!dialog.open||current!==revision)return;
        show??=searchIndex(dialog,input,list);
        show();
      }catch{
        if(dialog.open&&current===revision)retry(list,load);
      }
    }
    function open(){
      if(dialog.open)return;
      input.value='';dialog.showModal();input.focus();
      if(show)show();else load();
    }
    $('#find').onclick=open;
    window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();open();}});
  }
  document.addEventListener('DOMContentLoaded',async()=>{
    if(tablet){
      // DKU OS owns app switching. Keep search, sign-in and only the actions
      // specific to this document. Its anchor handler opens the owning app.
      for(const el of document.querySelectorAll('.h-brand,.h-nav,.h-campus,.h-foot'))el.hidden=true;
      // The document may become interactive before all images load and
      // before the shell installs its capture listener.
      document.addEventListener('click',event=>{
        if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        if(handoff(event.target.closest('a')?.getAttribute('href')))event.preventDefault();
      });
    }else{
      $('.h-nav').innerHTML=Object.entries(labels).filter(([key])=>key!=='atlas'&&key!=='commons').map(([key,name])=>`<a href="#${key}">${name}</a>`).join('');
    }
    $('#find').innerHTML=icon('search')+t('<span>搜索</span><kbd>','<span>Search</span><kbd>')+(navigator.platform.includes('Mac')?'⌘':'Ctrl')+' K</kbd>';
    const campusButton=()=>{
      const map=light114||(!navigator.onLine&&hasLocalPack());
      $('#campus').href=map?link('atlas'):link('game');
      $('#campus').innerHTML=icon(map?'map-pin':'cube',18)+'<span>'+(map?t('地图','Map'):t('3D 校园','3D campus'))+'</span>';
      $('#campus').setAttribute('aria-label',map?labels.atlas:t('3D 校园','3D campus'));
    };
    campusButton();
    addEventListener('offline',campusButton);
    addEventListener('online',campusButton);
    // Keep the language switcher accessible without covering card actions or text.
    const locale=document.querySelector('button[data-locale112="hub"]');
    if(locale)$('#campus').before(locale);
    // Navigation and search accept input even if identity takes a while.
    // prepare() still gates access to account-scoped data.
    window.addEventListener('hashchange',render);
    render();search();
    await identity;
    campusButton();
    $('#mode').textContent=H.me?t('已连接校园服务 · ','Connected · ')+(H.me.profile?.nickname||t('访客','Guest')):t('本机模式 · 数据保存在当前浏览器','Local mode · Saved in this browser');
    if(!H.me&&!window.DKUImages&&location.protocol!=='file:'){
      const box=document.createElement('div');
      box.className='h-wrap rejoin116';box.hidden=true;
      box.setAttribute('role','status');
      const info=document.createElement('span'),refresh=document.createElement('button');
      refresh.type='button';
      refresh.textContent=t('刷新连接','Reconnect');
      refresh.onclick=()=>location.reload();
      box.append(info,refresh);$('#page').before(box);
      const update=()=>{
        box.hidden=!hasLocalPack()&&navigator.onLine;
        refresh.hidden=!navigator.onLine;
        info.textContent=navigator.onLine?
          t('当前是本机模式。请先保存草稿，再刷新连接。','Using local data. Save your drafts before reconnecting.'):
          t('离线浏览 · 仅显示本机访客内容','Offline · Local guest content only');
      };
      addEventListener('online',()=>{update();box.hidden=false;});
      addEventListener('offline',update);
      update();
    }
    // The journal and the hub can be open in different tabs. Never leave a
    // previous account's schedule or search index visible across a sign-out.
    if(H.me&&window.BroadcastChannel){
      const account=new BroadcastChannel('campus-account');
      account.onmessage=event=>{
        if(!['identity','logout'].includes(event.data))return;
        H.leaveDesk114?.();
        document.querySelectorAll('dialog[open]').forEach(d=>d.close());
        $('#page').replaceChildren();$('.h-results').replaceChildren();
        $('#mode').textContent='';location.reload();
      };
      window.addEventListener('pagehide',()=>account.close(),{once:true});
    }

  });
})();
