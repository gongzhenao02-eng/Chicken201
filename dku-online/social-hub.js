// IPAD-01/02/03. A bookmark may identify a room by query or by orbital
// path. Translate only known local IDs, never forward an arbitrary URL.
(()=>{
  const query=new URLSearchParams(location.search);
  const path=location.hash.slice(1)||query.get('tab')||'';
  const group=query.get('group')||(/^space\//.test(path)?path.split('/').at(-1):'');
  const rooms=new Map(Object.entries({
    atlas:'campus-map',rocket:'showcase',studio:'playtesting',study:'study-lounge',
    rally:'rally',general:'general',announcements:'announcements',events:'events',
    film:'orbit-film',photo:'orbit-photo',sound:'orbit-sound',table:'orbit-table',
    night:'orbit-night',sketch:'orbit-sketch',coffee:'orbit-coffee'
  }));
  const room=query.get('room')||rooms.get(group);
  let app=document.currentScript.dataset.app;
  const next=new URL('./native/index.html',location.href);
  if(room==='campus-map'){
    app='projects';
    next.searchParams.set('project','mapping');
  }else if(room||group==='people'||['people','inbox','messages','chats','channels'].includes(path)){
    app='messages';
    if(room&&/^[a-z0-9-]{1,64}$/.test(room))next.searchParams.set('chatId','quad:'+room);
  }else if(path==='projects')app='projects';
  if(location.protocol==='file:'||document.currentScript.dataset.legacyNative==='true') {
    next.pathname=next.pathname.replace(/index\.html$/,'community.html');
    if(app==='explore')app='search';
  }
  next.searchParams.set('app',app);
  if(['en','zh'].includes(query.get('lang')))next.searchParams.set('lang',query.get('lang'));
  location.replace(next);
})();
