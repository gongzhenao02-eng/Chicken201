// Resource navigation lives inside the existing journal. No polling, location
// APIs, external embeds, or requests to the official sites on campus load.
const art={
  book:'M3 5q4-2 9 1 5-3 9-1v14q-5-2-9 1-5-3-9-1Z M12 6v14M6 9l3 .5 M6 12l3 .5',
  grid:'M4 3h6v7H4Zm10 0h6v7h-6ZM4 14h6v7H4Zm10 0h6v7h-6Z',
  paper:'M4 3h12l4 4v14H4Z M15 3v5h5M8 12h8m-8 4h5',
  mail:'M3 5h18v14H3ZM3 6l9 7 9-7',
  calendar:'M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4M8 15l3 3 5-5',
  lamp:'M4 12l4-9h8l4 9ZM12 12v9m-5 0h10m0-9v4',
  print:'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6Zm10-3h1',
  flag:'M5 21V4Q9 1 13 4T20 4v10q-4 3-8 0t-7 0',
  bag:'M3 7h18v13H3ZM8 7V4h8v3M3 11q9 4 18 0M12 12v3',
  camera:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  ball:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3v18M6 5q7 7 0 14M18 5q-7 7 0 14',
  pin:'M19 10q0 5-7 11-7-6-7-11a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  flask:'M8 3h8M10 3v7L4 20h16l-6-10V3M8 14h8',
  star:'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9Z',
  arrow:'M6 18 18 6M7 6h11v11',
  saved:'M5 3h14v18l-7-5-7 5Z'
};
// Intent hints only suggest a checklist. The regular room and name index
// still runs for the same query, without sending the text to another site.
const intents=[
 ['room',/自习室|讨论室|约房间|订房间|研讨室|study ?room|book (?:a )?room/i],
 ['fix',/一卡通|丢卡|校园卡|饭卡|宿舍报修|lost (?:my )?id|maintenance/i],
 ['write',/写论文|赶论文|查文献|找文献|引用格式|写作辅导|write (?:a )?paper|citation|zotero/i],
 ['sport',/借球拍|借自行车|打球|去运动|体育馆|borrow (?:a )?bike|racket/i],
 ['job',/找工作|找实习|简历|面试|校内岗位|internship|résumé|resume/i],
 ['print',/打印|海报|eprint|print (?:a )?poster/i],
 ['term',/选课|抢课|下学期|退课|course registration/i],
 ['research',/找导师|暑研|做科研|找科研|summer research/i],
 ['project',/借相机|借器材|拍视频|拍短片|拍校园|borrow (?:a )?camera/i],
 ['first',/新生|入学|刚到昆杜|first.year/i],
 ['sw',/毕业研究|signature work/i],['weekend',/周末|看活动|志愿服务|weekend/i],
 ['away',/交换项目|访学|转学分|study away/i],['data',/数据分析|数据集|dataset/i]
];
const frequent=[
 ['canvas','Canvas','Canvas','book'],['dkuhub','DKUHub','DKUHub','grid'],
 ['student-email','校园邮箱','Mail','mail'],['calendar','校历','Calendar','calendar'],
 ['room-booking','订房间','Booking','lamp'],['eprint','打印','Print','print'],
 ['dku-databases','查文献','Databases','paper'],['events-calendar','看活动','Events','flag']
];
const badges={write:'paper',room:'lamp',term:'calendar',job:'bag',project:'camera',sport:'ball',
  first:'pin',research:'flask',weekend:'flag',fix:'grid',print:'print',away:'pin',sw:'book',data:'grid',
  study:'book',library:'lamp',tech:'grid',create:'camera',career:'bag',life:'pin',community:'flag',support:'star'};
function node(parent,tag,cls='',label){
  const el=document.createElement(tag);el.className=cls;
  if(label!==undefined)el.textContent=label;
  parent.append(el);return el;
}
function symbol(parent,name,n=0){
  const wrap=node(parent,'i','rh-symbol');wrap.dataset.color=String(n%6);
  wrap.setAttribute('aria-hidden','true');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [key,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round'}))svg.setAttribute(key,v);
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',art[name]||art.book);svg.append(path);wrap.append(svg);
}
function press(parent,cls,key,run){
  const b=node(parent,'button',cls);b.type='button';b.dataset.hub=key;b.onclick=run;return b;
}

export function resourceHub({body,data,j,say,title,show,player,openExternal,openServices}){
  const {groups,trails}=data.hub91;
  const resources=groups.flatMap(g=>g.items).map(id=>data.targets[id]);
  const linked=new Map();
  function related(target){
    if(linked.has(target.id))return linked.get(target.id);
    const ids=new Set([target.id,target.legacy].filter(Boolean).map(key=>key.replace(/^npc:/,'')));
    // Some models changed their display name while the directory retained
    // the original English place label, e.g. Food Pickup Locker.
    const legacyPlace=target.id.slice(6).replaceAll('-',' ');
    const rows=resources.filter(r=>target.kind==='PLACE'?
      r.guide.anchor===target.id||r.resource.places.split('|').some(place=>place===target.title||place.toLowerCase()===legacyPlace):
      r.resource.npcs.split('|').some(id=>ids.has(id))).map(t=>t.id);
    linked.set(target.id,rows);return rows;
  }
  function nearby(){
    const s=player();
    if(s.scene!=='campus'){
      const building=data.targets['place:'+s.scene.replaceAll('_','-').toLowerCase()];
      if(building&&related(building).length)return [building];
    }
    return Object.values(data.targets).filter(t=>t.kind==='PLACE'&&t.scene==='campus'&&Number.isFinite(t.x)&&related(t).length)
      .map(t=>[t,Math.hypot(s.x-t.x,s.y-t.y)]).sort((a,b)=>a[1]-b[1]).slice(0,3).map(a=>a[0]);
  }
  function entries(parent,ids,numbered=false){
    const list=node(parent,'section','rh-entries');
    ids.forEach((id,n)=>{
      const b=press(list,'rh-entry',id,()=>show(id));
      b.dataset.semantic=id;
      if(numbered)node(b,'i','rh-number',String(n+1).padStart(2,'0'));
      const copy=node(b,'span','rh-copy');node(copy,'strong','',title(id));
      const guide=data.targets[id].guide;
      if(guide)node(copy,'small','',say(...guide.purpose));
      if(j.saved.includes(id))symbol(b,'saved',1);
      node(b,'span','rh-chevron','›');
    });
  }
  function directory(input,restored,rerender){
    input.placeholder=say('搜资源、办事关键词或教室号','Search services, tasks or room codes');
    input.setAttribute('aria-label',input.placeholder);
    input.dataset.scope=restored?.dataset.scope||'home';
    return function draw(query){
      if(query){
        const match=intents.find(([,pattern])=>pattern.test(query));
        const trail=match&&trails.find(t=>t.id===match[0]);
        if(trail){
          const box=node(body,'section','rh91 rh-suggestion');
          const b=press(box,'rh-card','trails/'+trail.id,()=>{input.value='';go('trails/'+trail.id);});
          symbol(b,badges[trail.id],2);
          const copy=node(b,'span','rh-copy');
          node(copy,'strong','',say(trail.zh,trail.en));
          node(copy,'small','',say('查看办事清单','Open checklist')+'  ·  '+trail.items.length);
          node(b,'span','rh-chevron','›');
        }
        return true;
      }
      const root=node(body,'section','rh91');
      const [view,chosen]=input.dataset.scope.split('/');
      function go(key){
        input.dataset.scope=key;input.dataset.visible='0';rerender();
        body.scrollTop=0;
        const active=body.querySelector('.rh-back,.rh-tab[aria-pressed=true]');
        active?.focus({preventScroll:true});
      }
      const tabs=node(root,'section','rh-tabs');
      for(const [key,zh,en] of [['home','常用','Quick'],['trails','办事','Tasks'],['groups','分类','Topics'],['near','附近','Nearby'],['saved','收藏','Saved']]){
        const b=press(tabs,'rh-tab',key,()=>go(key));b.textContent=say(zh,en);
        b.setAttribute('aria-pressed',String(view===key));
      }
      function picks(rows,kind){
        const cards=node(root,'section','rh-cards');
        rows.forEach((t,i)=>{
          const b=press(cards,'rh-card',kind+'/'+t.id,()=>go(kind+'/'+t.id));
          symbol(b,badges[t.id],i);
          const block=node(b,'span','rh-copy');node(block,'strong','',say(t.zh,t.en));
          const seen=t.items.filter(key=>j.seen.includes(key)).length;
          node(block,'small','',kind==='trails'?say('已看 '+seen+' / '+t.items.length,seen+' / '+t.items.length+' viewed'):say(t.items.length+' 项',t.items.length+' links'));
        });
      }
      if(view==='home'){
        const grid=node(root,'section','rh-frequent');
        frequent.forEach(([id,zh,en,icon],i)=>{
          const b=press(grid,'rh-quick',id,()=>show('resource:'+id));symbol(b,icon,i);
          node(b,'span','',say(zh,en));
        });
        const section=node(root,'div','rh-head');
        node(section,'strong','',say('今天要办什么？','What’s on your list?'));
        press(section,'rh-text','all-trails',()=>go('trails')).textContent=say('全部清单','All tasks')+' ↗';
        picks(trails.slice(0,4),'trails');
        const links=node(root,'section','rh-links');
        if(openServices)press(links,'rh-text','services92',()=>openServices()).textContent=say('校园服务','Campus services')+' ↗';
        for(const [name,zh,en] of [['study','自习与研讨室','Study rooms'],['clubs','校园社团','Clubs']])
          press(links,'rh-text',name,()=>show(name)).textContent=say(zh,en)+' ›';
        node(root,'div','rh-head',say('资源与地点','Services and places'));
        return true;
      }
      if(view==='saved'){
        const items=j.saved.filter(id=>['RESOURCE','PLACE'].includes(data.targets[id]?.kind));
        if(items.length)entries(root,items);
        else node(root,'p','rh-note',say('打开资源或地点，点「收藏」即可在这里找到它。','Save a service or place from its detail page to find it here.'));
      }else if(view==='near'){
        node(root,'p','rh-note',say('按游戏角色的位置推荐，点楼名可在地图上标记。','Based on your avatar’s location. Select a building to mark it on the map.'));
        for(const place of nearby()){
          press(root,'rh-text',place.id,()=>show(place.id)).textContent=title(place.id)+'  ›';
          entries(root,related(place).slice(0,3));
        }
      }else{
        const rows=view==='trails'?trails:groups;
        const current=rows.find(t=>t.id===chosen);
        if(!current){
          node(root,'div','rh-head',view==='trails'?say('按任务找入口','Choose a task'):say('全部 '+resources.length+' 条资源',resources.length+' services'));
          picks(rows,view);
        }else{
          const back=press(root,'rh-text rh-back','back',()=>go(view));
          back.textContent='‹  '+say(current.zh,current.en);
          if(current.cn)node(root,'p','rh-note',say(current.cn,current.us));
          entries(root,current.items,view==='trails');
        }
      }
      return false;
    };
  }
  function detail(t,bookmark,mark){
    const g=t.guide;
    const root=node(body,'section','rh91 rh-detail');
    const header=node(root,'div','rh-domain');
    symbol(header,'arrow',2);
    const info=node(header,'span','rh-copy');
    node(info,'strong','',new URL(g.url).hostname);
    node(info,'small','',g.status==='unverified'?say('登录后在校方系统内办理','Sign in on the official site'):say('公开页面 · 核对于 ','Public page · Checked ')+g.checked);
    node(root,'p','rh-purpose',say(...g.purpose));
    const actions=node(root,'section','rh-actions');
    press(actions,'rh-launch',t.id,()=>openExternal(g.url)).textContent=say('打开官网 ↗','Open website ↗');
    const saved=j.saved.includes(t.id);
    const star=press(actions,'rh-star','bookmark',bookmark);star.textContent=say(saved?'已收藏':'收藏',saved?'Saved':'Save');
    star.setAttribute('aria-pressed',String(saved));
    if(g.featured){
      const steps=node(root,'ol','rh-steps');
      g.steps[0].forEach((text,i)=>node(steps,'li','',say(text,g.steps[1][i])));
    }
    if(t.anchor)press(root,'rh-text','route',()=>mark(t.id)).textContent=say('标记关联地点','Mark related place')+'  ·  '+title(t.anchor)+'  ›';
    node(root,'small','rh-fine',say('登录、预约和提交都在校方网站完成。','Sign in, book or submit on the official website.'));
  }
  function at(t){
    if(t.kind!=='PLACE'&&t.kind!=='NPC')return;
    const links=related(t);if(!links.length)return;
    const box=node(body,'details','rh91 rh-related');
    node(box,'summary','',say('这里能办什么','Related services')+'  ·  '+links.length);
    box.ontoggle=()=>{if(box.open&&!box.querySelector('.rh-entries'))entries(box,links);};
  }
  return {directory,detail,at};
}
