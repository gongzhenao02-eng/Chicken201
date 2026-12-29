// V90 uses the original action nodes and the same gesture handlers. Vector
// paths are static. Feed and catalogue strings enter the DOM as text only.
const paths={
  today:'<circle cx="16" cy="16" r="7" fill="#ffbd5b" fill-opacity=".35"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2.1 2.1m15.8 15.8L26 26M6 26l2.1-2.1M24 8l2-2"/><path stroke="#ffe7af" d="M12.2 14.5a4.4 4.4 0 0 1 3.4-2.7"/>',
  map:'<path fill="currentColor" fill-opacity=".15" d="m3.5 9 8-3.5 9 3 8-3v18l-8 3-9-3-8 3Z"/><path d="M11.5 6v17M20.5 20v6"/><path fill="#134c50" stroke="#b7ffe2" d="M20.5 17.5c-1.5-2.2-5.6-5.8-5.6-9.1a5.6 5.6 0 1 1 11.2 0c0 3.3-4.1 6.9-5.6 9.1Z"/><circle cx="20.5" cy="8.5" r="1.7" stroke="none" fill="#adffdc"/>',
  journal:'<path fill="currentColor" fill-opacity=".14" d="M3 6q7.5-2.2 13 2.1Q21.5 3.8 29 6v19q-7.4-2.1-13 2-5.6-4.1-13-2Z"/><path d="M16 8v18M7 11.3q2.3-.3 5 .9M7 15.8q2.3-.3 5 .9"/><path fill="#c1eaff" stroke="#c1eaff" stroke-width="1.3" d="M20 6.8q2.4-.9 5-1.1v12l-2.5-1.9-2.5 2.8Z"/>',
  resources:'<path d="M3 13V7a2 2 0 0 1 2-2h6l3 3h11a2 2 0 0 1 2 2v3"/><path fill="currentColor" fill-opacity=".19" d="M4 12h24a1.5 1.5 0 0 1 1.4 1.8L27 25a2 2 0 0 1-2 1.6H6A2.2 2.2 0 0 1 4 25l-1.6-11A1.6 1.6 0 0 1 4 12Z"/><path fill="#c1fff9" stroke="#c1fff9" stroke-width="1.1" d="m16 15 1.35 3.05 3.15 1.15-3.15 1.3L16 24l-1.3-3.5-3.2-1.3 3.2-1.15Z"/>',
  community:'<circle cx="12" cy="11" r="5.5" fill="currentColor" fill-opacity=".23"/><path fill="currentColor" fill-opacity=".12" d="M2.4 26q.3-7 9.6-7t9.6 7q0 1-1.5 1H4q-1.6 0-1.6-1Z"/><path stroke="#ffd3dd" d="M21 6.8a4.8 4.8 0 1 1 0 9.5m3.5 3q5.5 1 5.1 6.2h-4.3"/>',
  more:'<g stroke="none" fill="currentColor"><circle cx="6" cy="16" r="2.55"/><circle cx="16" cy="16" r="2.55"/><circle cx="26" cy="16" r="2.55"/></g>',
  news:'<path fill="currentColor" fill-opacity=".16" d="M4 12a2 2 0 0 1 2-2h5l12-6v20l-12-5H6a2 2 0 0 1-2-2ZM11 10v9M7 20l2.8 7h4.7l-2.8-7M27 11q4 3 0 7"/>',
  fold:'<path d="m8 12 8 8 8-8"/>',
  pin:'<path d="M16 29C12 24 6 18.4 6 12A10 10 0 0 1 26 12C26 18.4 20 24 16 29Z"/><circle cx="16" cy="12" r="3.4"/>',
  bike:'<circle cx="7" cy="22" r="5.45"/><circle cx="25" cy="22" r="5.45"/><path d="M7 22l5-10h9l-5 10H7m9 0L11 8H8m17 14L20 6h5M8 8h6"/>',
  scooter:'<circle cx="6" cy="24" r="3.5"/><circle cx="26" cy="24" r="3.5"/><path d="M6 23h12l6-9m2 10L22 5h-5"/>',
  board:'<g transform="rotate(-16 16 16)"><path d="M2 12q2.7 4 6 4h16q4 0 6-4M6 16l2 3M26 16l-2 3" stroke-width="2.65"/><circle cx="8.5" cy="21" r="2.65"/><circle cx="23.5" cy="21" r="2.65"/></g>',
  walk:'<circle cx="18" cy="5.3" r="2.5"/><path d="m7 18 3-6 6-2 5 6 5 1m-10-6-3 9-6 8m7-10 6 4 2 7"/>',
  dash:'<path d="M2.7 11.2h8M1.5 16h7m-4.8 4.8h7"/><path stroke-width="2.3" d="m12 7 8.7 9L12 25l3.9-9Z" fill="currentColor" fill-opacity=".27"/><path stroke-width="2.9" d="m21 7 8.5 9-8.5 9"/>',
  jump:'<path d="M5.5 14 16 4l10.5 10M8 21l8-7.5 8 7.5M6 26q10 2.5 20 0" stroke-width="2.75"/>',
  lens:'<path d="M2 16q14-20.5 28 0Q16 36.5 2 16Z"/><circle cx="16" cy="16" r="5.2" fill="currentColor" fill-opacity=".18"/><path d="M15 14.3q.4-.6 1.4-.6"/>',
  compass:'<g fill="currentColor" stroke="none"><path d="M16 5 22 19 16 16 10 19Z" fill="#ffaf76"/><path d="M16 29 10 19 16 21.4 22 19Z" fill="#64e0d7"/></g>',
  task:'<path d="M7 28V5m1 1c6-5 12 4 19-1v13c-7 5-13-4-19 1" fill="currentColor" fill-opacity=".16"/>',
};
function icon(name){
  const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
  node.setAttribute('viewBox','0 0 32 32');
  node.setAttribute('aria-hidden','true');
  node.classList.add('campus-icon');
  for(const [k,v] of Object.entries({fill:'none',stroke:'currentColor','stroke-width':'2.05','stroke-linecap':'round','stroke-linejoin':'round'}))node.setAttribute(k,v);
  node.innerHTML=paths[name];
  return node;
}

export function campusHud({field,meta,canvas,pace,data,locale:L,say,show,action,save,title}){
  const find=key=>field.querySelector('[data-action="'+key+'"]');
  const old=field.firstElementChild, rail=document.createElement('section');
  rail.id='campusRail';rail.setAttribute('role','toolbar');rail.setAttribute('aria-orientation','vertical');
  const menu=[];
  for(const name of ['today','map','journal','resources','community','more']){
    let button=find(name);
    if(!button){
      button=document.createElement('button');button.type='button';button.dataset.action=name;
      button.append(document.createElement('span'));
      button.onclick=()=>show('more');
    }
    button.querySelector('img')?.remove();
    button.prepend(icon(name));
    menu.push(button);rail.append(button);
  }
  rail.querySelector('[data-action=resources]').dataset.short='Study';
  rail.querySelector('[data-action=community]').dataset.short='Social';
  old.replaceWith(rail);
  // Capture arrows before the old horizontal dock handles them. F6 and Esc
  // still enter and leave the same controls as in the desktop version.
  rail.addEventListener('keydown',e=>{
    const i=menu.indexOf(e.target);
    if(i<0)return;
    const next={ArrowUp:i-1,ArrowLeft:i-1,ArrowDown:i+1,ArrowRight:i+1,Home:0,End:menu.length-1}[e.key];
    if(next===undefined)return;
    e.stopPropagation();e.preventDefault();menu[(next+menu.length)%menu.length].focus();
  });
  const profile=find('me'),avatar=profile.querySelector('img'),photo=document.createElement('i');
  photo.className='campus-portrait';avatar.replaceWith(photo);photo.append(avatar);
  const where=document.createElement('small');
  where.append(icon('pin'),document.getElementById('sceneTitle'));
  profile.insertBefore(where,profile.lastChild);
  profile.onclick=()=>show('mine');
  const pointer=document.getElementById('compass');
  pointer.firstElementChild.replaceChildren(icon('compass'));
  const north=document.createElement('b');north.textContent='N';pointer.firstElementChild.prepend(north);
  for(const key of ['lens','jump','dash'])document.getElementById(key).querySelector('svg').replaceWith(icon(key));
  const screen=document.getElementById('sceneKicker'),note=document.getElementById('sceneNote');
  const mission=document.getElementById('contextMission');
  const header=document.createElement('section'),news=find('news'),fold=document.createElement('button');
  const heading=document.createElement('strong');
  header.className='board-header';fold.type='button';fold.id='foldBoard';
  fold.append(icon('fold'));fold.setAttribute('aria-controls','boardContent');
  news.querySelector('img').replaceWith(icon('news'));news.insertBefore(heading,news.lastChild);
  header.append(news,fold);
  const content=document.createElement('section');content.id='boardContent';
  const entries=Array.from({length:3},(_,i)=>{
    const b=document.createElement('button');b.type='button';b.className='board-link';
    const kind=document.createElement('b'),text=document.createElement('span');
    b.append(kind,text);content.append(b);
    return (key,label,caption,run)=>{
      b.dataset.board=key;kind.textContent=label;text.textContent=caption;
      b.title=caption;b.onclick=run;
    };
  });
  mission.prepend(icon('task'));mission.append(note);
  content.append(mission);
  meta.replaceChildren(header,content);
  // Keep the status available without a persistent banner over the skyline.
  screen.hidden=true;profile.insertBefore(screen,profile.querySelector(':scope > span'));
  const tight=matchMedia('(max-height:379px), (max-height:480px) and (max-width:709px), (max-width:365px)');
  let collapsed=tight.matches,choice=false;
  function foldBoard(){
    fold.setAttribute('aria-expanded',String(!collapsed));
    fold.title=say(collapsed?'展开公告与活动':'收起公告与活动',collapsed?'Expand updates':'Collapse updates');
    fold.setAttribute('aria-label',fold.title);content.hidden=collapsed;
  }
  fold.onclick=()=>{choice=true;meta.dataset.userFold="";collapsed=!collapsed;foldBoard();};
  tight.addEventListener('change',()=>{if(!choice){collapsed=tight.matches;foldBoard();}});
  meta.addEventListener('keydown',event=>{
    if(event.key==='Escape'){event.preventDefault();canvas.focus({preventScroll:true});}
    event.stopPropagation();
  });

  let notices=[],source=null,received=0,language='',nextCheck=0,controller;
  function updateLabels(){
    language=L.state.lang;
    const more=say('更多','More');
    menu[5].lastChild.textContent=more;menu[5].title=more;
    rail.setAttribute('aria-label',say('校园导航','Campus navigation'));
    heading.textContent=say('公告与活动','Updates');
    foldBoard();
  }
  function refresh(){
    if(language!==L.state.lang)updateLabels();
    const serverTime=Date.parse(source?.now);
    const now=Date.now()+(Number.isFinite(serverTime)?serverTime-received:0);
    const notice=notices.find(n=>!n.expires_at||Date.parse(n.expires_at)>now);
    const event=source?.events.find(e=>typeof e?.title==='string'&&e.title&&!e.demo&&!e.title.startsWith('[Demo only]')&&Date.parse(e.ends_at||e.starts_at)>now);
    const guide=data.letters.guides[0];
    if(notice){
      entries[0]('notice',say('公告','Notice'),window.CampusPost.title(notice),()=>{
        save();window.open('/#notices/'+encodeURIComponent(notice.id),'_blank','noopener,noreferrer');
      });
    }else{
      entries[0]('guide',say('指南','Guide'),L.t(guide.slug+'.title'),()=>show(guide.slug));
    }
    if(event)entries[1]('event',say('活动','Event'),event.title,()=>action('events'));
    else entries[1]('clubs',say('社团','Clubs'),say('探索校园社团','Explore student clubs'),()=>show('clubs'));
    const library=data.targets['resource:library'];
    entries[2]('resource',say('资源','Study'),library?title(library.id):say('校园资源','Campus directory'),
      ()=>show(library?library.id:'resources'));
    const times=[notice?.expires_at,event?.ends_at||event?.starts_at].map(Date.parse).filter(Number.isFinite);
    nextCheck=times.length&&Number.isFinite(now)?Date.now()+Math.max(1,Math.min(...times)-now):Infinity;
  }
  function sync(feed,feedTime){
    if(source!==feed){
      controller?.abort();source=feed;received=feedTime;notices=[];
      if(feed&&location.protocol!=='file:'){
        controller=new AbortController();
        const signal=controller.signal;
        fetch('/api/notices',{cache:'no-store',credentials:'omit',signal}).then(r=>r.ok?r.json():[])
          .then(rows=>{
            if(signal.aborted||source!==feed||!Array.isArray(rows))return;
            notices=rows.filter(n=>n?.id&&!n.demo&&n.fields?.title&&!String(n.fields.title).startsWith('[Demo only]'));
            refresh();
          }).catch(()=>{});
      }
      refresh();
    }else if(language!==L.state.lang||Date.now()>=nextCheck)refresh();
  }
  function setPace(label,mode){
    const caption=document.createElement('span');caption.textContent=label;
    const key=document.createElement('kbd');key.textContent='F';
    pace.replaceChildren(icon(mode),caption,key);
  }
  refresh();
  return {sync,setPace};
}
