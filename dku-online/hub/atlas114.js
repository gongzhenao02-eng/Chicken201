/* Route plate for the Web and lightweight builds. Load the generated polylines
   only on demand; no Canvas, WebGL, dynamic code, tracking or location access. */
window.Hub.initialize.atlas114 = () => {
  'use strict';
  const H=window.Hub,{t,en,icon,esc,link}=H;
  // Text-only index for global search. Geometry loads only inside the map.
  const directory=H.mapDirectory114=window.DKUPlaces114;
  const shortNames={library:'LIB','academic-building':'AB','sports-complex':'SC','innovation-building':'IB','community-center-w':'CCTW','community-center-e':'CCTE'};
  H.location114=place=>{
    const query=String(place||'').normalize('NFKC').trim().toLowerCase();
    if(!query)return '';
    const found=directory.find(([id,zh,english])=>{
      const code=shortNames[id.slice(6)];
      return (code&&new RegExp('^'+code+'(?:$|[0-9 \u00a0-])','i').test(query))||
        [zh.split(' ')[0],english.toLowerCase().replace(/ \(.+\)$/,'')].some(name=>query===name||query.startsWith(name+' ')||query.startsWith(name+'·'));
    });
    return found?link('atlas',{to:found[0]}):'';
  };
  let pending;
  function mapData(){
    if(window.DKUAtlas114)return Promise.resolve(window.DKUAtlas114);
    return pending??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.onload=()=>resolve(window.DKUAtlas114);
      script.onerror=()=>{pending=null;reject(Error('map'));};
      script.src='map-data114.js';document.head.append(script);
    });
  }
  H.pages.atlas=async(root,q)=>{
    root.innerHTML='<p role="status">'+t('正在铺开地图…','Opening the campus map…')+'</p>';
    const {pts,paths,aliases,fronts}=await mapData();
    if(!root.isConnected)return;
    const title=p=>p[en?2:1];
    const points=new Map(pts.map(p=>[p[0],p]));
    const find=k=>points.get(k)||points.get(aliases[k])||points.get(fronts[String(k).toUpperCase().replace(/^15/,'')]);
    let a=find(q.get('from'))||points.get('place:south-gate'),b=find(q.get('to'))||points.get('place:library');
    const filter=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·-]/g,'');
    const options=[0,2,1].map(g=>'<optgroup label="'+[t('校园地点','Campus locations'),t('游戏社团区','Club booths'),t('建筑入口','Entrances')][g]+'">'+pts.filter(p=>p[5]===g).map(p=>'<option value="'+esc(p[0])+'">'+esc(title(p))+'</option>').join('')+'</optgroup>').join('');
    const quiz=window.DKUImages?'#field-notes':(H.offlineDesk116()?'':'../native/')+'finder113.html?lang='+(en?'en':'zh');
    const back=H.tablet?'':'<a href="#home">'+icon('arrowLeft',15)+t(' 今日校园',' Today')+'</a>';
    root.innerHTML='<section class="at-page"><header><div>'+back+'<h1>'+t('校园路线图','Campus routes')+'</h1></div>'+
      '<a class="td-plus" href="'+quiz+'"'+(H.tablet?' target="_blank" rel="noopener"':'')+'>'+t('看图猜校园','Where on Campus?')+icon(H.tablet?'external':'arrowRight',16)+'</a></header>'+
      '<div class="at-grid"><div class="at-controls td-card">'+
      '<label><b>A</b>'+t(' 从哪里出发',' Start')+'<select id="at-a">'+options+'</select></label>'+
      '<button id="at-swap">'+icon('refresh',16)+t(' 交换起终点',' Swap ends')+'</button>'+
      '<label><b>B</b>'+t(' 想去哪里',' Destination')+'<select id="at-b">'+options+'</select></label>'+
      '<div class="at-stat" role="status"></div><div class="at-links"></div>'+
      '<p>'+t('虚拟校园路线依据游戏地图估算，不含楼内行程。社团点位为游戏展区。现实通行请看现场标识。','Routes are estimates on the game map, excluding interiors. Clubs use virtual booths. Follow posted signs on the physical campus.')+'</p></div>'+
      '<div class="at-map"><div class="at-belt"><span>'+t('北 ↑　拖动缩放后的地图','North ↑　Pan after zooming')+'</span><div><button data-zoom="-1" aria-label="'+t('缩小','Zoom out')+'">−</button><button data-zoom="0" title="'+t('重置缩放','Reset zoom')+'">100%</button><button data-zoom="1" aria-label="'+t('放大','Zoom in')+'">+</button></div></div>'+
      '<div id="at-viewport" tabindex="0" aria-label="'+t('校园地图','Campus map')+'"><div id="at-plate"><img src="../native/pack/atlas.png" alt="'+t('校园地形底图','Campus base map')+'"><svg id="at-line" aria-hidden="true" viewBox="0 0 1700 1120"></svg><div class="at-pins"></div></div></div>'+
      '<div class="at-legend"></div></div></div>'+
      '<div class="at-picker"><div><h2>'+t('快速选择目的地','Choose a destination')+'</h2><input type="search" placeholder="'+t('搜索楼名、缩写或社团','Search names, codes or clubs')+'" aria-label="'+t('筛选目的地','Filter destinations')+'"></div><div class="at-results"></div></div></section>';
    const hallLinks=Object.entries(fronts).sort(([x],[y])=>x.localeCompare(y));
    root.querySelector('.at-picker').insertAdjacentHTML('beforeend','<div class="at-halls"><h2>'+t('宿舍正门','Residence entrances')+'</h2><div class="at-results">'+hallLinks.map(([letter,id])=>'<button data-hall="'+letter+'">'+esc(title(points.get(id)).split(' · ')[0])+'</button>').join('')+'</div></div>');
    root.querySelectorAll('[data-hall]').forEach(btn=>btn.onclick=()=>{b=points.get(fronts[btn.dataset.hall]);draw();view.scrollIntoView({block:'nearest'});});
    const $=sel=>root.querySelector(sel),aa=$('#at-a'),bb=$('#at-b'),view=$('#at-viewport'),plate=$('#at-plate'),list=$('.at-results'),search=$('.at-picker input');
    let zoom=1,limit=12;
    function drawChoices(){
      const word=filter(search.value),items=pts.filter(p=>filter((word?p.slice(1,3):p).join(' ')+' '+(p[5]===0?p[0]:'')).includes(word));
      list.replaceChildren();
      for(const p of items.slice(0,limit)){
        const button=document.createElement('button');button.type='button';
        button.textContent=title(p);button.setAttribute('aria-pressed',String(p===b));
        button.onclick=()=>{b=p;draw();view.scrollIntoView({block:'nearest'});};
        list.append(button);
      }
      if(!items.length)list.textContent=t('找不到地点，试试 LIB 或 AB。','No matches. Try LIB or AB.');
      if(items.length>limit){
        const next=document.createElement('button');next.textContent=t('更多','Show more')+' +'+(items.length-limit);
        next.onclick=()=>{limit+=24;drawChoices();};list.append(next);
      }
    }
    // Reflow only when the zoom or viewport changes. Leave the route ends
    // clear and promote recognizable landmarks before filling smaller gaps.
    const pins=$('.at-pins'),major=['academic-building','library','innovation-building','sports-complex','water-pavilion','residence-hall','conference-center','soccer-field','north-gate','south-gate','west-gate','service-building','community-center-w','community-center-e','visitor-center','administration-building'];
    const priority=p=>{const n=major.indexOf(p[0].slice(6));return n<0?major.length:n;};
    const candidates=pts.filter(p=>p[5]===0).sort((x,y)=>priority(x)-priority(y));
    function labelPins(){
      if(!plate.isConnected)return;
      const width=plate.clientWidth,height=plate.clientHeight;
      const coord=p=>[p[3]/1700*width,p[4]/1120*height];
      const busy=[a,b].map(p=>[...coord(p),Math.max(21,width*.026),Math.max(21,width*.026)]);
      const fragment=document.createDocumentFragment();
      for(const p of candidates){
        if(p===a||p===b)continue;
        const id=p[0].slice(6),label=shortNames[id]||title(p);
        const [x,y]=coord(p),w=Math.max(19,9+Array.from(label).reduce((n,c)=>n+(c.charCodeAt(0)>255?6:3.7),0)),h=14;
        if(x<w||x>width-w||y<h||y>height-h||busy.some(([u,v,rx,ry])=>Math.abs(x-u)<rx+w+4&&Math.abs(y-v)<ry+h+4))continue;
        const btn=document.createElement('button');
        btn.textContent=label;btn.title=title(p);btn.setAttribute('aria-label',t('前往 ','Go to ')+title(p));
        btn.dataset.target=p[0];btn.style.left=x+'px';btn.style.top=y+'px';
        btn.onclick=()=>{b=p;draw(true);bb.focus({preventScroll:true});};
        fragment.append(btn);busy.push([x,y,w,h]);
      }
      pins.replaceChildren(fragment);
    }
    let relabel;
    if(window.ResizeObserver){
      relabel=new ResizeObserver(()=>{if(plate.isConnected)labelPins();else relabel.disconnect();});
      relabel.observe(view);
    }
    function draw(keepZoom=false){
      aa.value=a[0];bb.value=b[0];
      root.querySelectorAll('[data-hall]').forEach(btn=>btn.setAttribute('aria-pressed',String(fronts[btn.dataset.hall]===b[0])));
      const i=a[6],j=b[6],line=paths[Math.min(i,j)+'-'+Math.max(i,j)]||[0,a[3],a[4]];
      const pts=[];
      for(let n=1;n<line.length;n+=2)pts.push(line[n]+','+line[n+1]);
      if(i>j)pts.reverse();
      const route=pts.join(' ');
      const pin=(p,name,color)=>'<g transform="translate('+p[3]+' '+p[4]+')"><circle r="32" fill="'+color+'" stroke="#fffcf6" stroke-width="6"/><text text-anchor="middle" font-size="37" fill="#fff" font-weight="750" y="13">'+name+'</text></g>';
      $('#at-line').innerHTML='<g fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline stroke="#fdf8e8" stroke-width="20" points="'+route+'"/><polyline stroke="#1b54cb" stroke-width="11" points="'+route+'"/></g>'+(i===j?pin(a,'AB','#153357'):pin(a,'A','#005c52')+pin(b,'B','#ad4218'));
      $('.at-legend').innerHTML='<b>A</b>'+esc(title(a))+icon('arrowRight',14)+'<b>B</b>'+esc(title(b));
      $('.at-stat').innerHTML=i===j?'<strong>'+t('同一地点','Same location')+'</strong>':
        '<strong>'+line[0]+' m</strong><span>'+t('约 '+Math.ceil(line[0]/75)+' 分钟','About '+Math.ceil(line[0]/75)+' min')+'</span><small>'+t('按每分钟 75 米估算','Estimated at 75 m/min')+'</small>';
      if(a[7]>1||b[7]>1)$('.at-stat').insertAdjacentHTML('beforeend','<small>'+t('终点或起点采用附近可通行点。','Uses a nearby accessible point.')+'</small>');
      const actions=[];
      if(b[5]===1)actions.push([link('clubs',{id:b[0].slice(5)}),t('查看社团','Club profile')]);
      if(b[0]==='place:library')actions.push(['#rooms',t('查找自习室','Find a study room')]);
      if(b[0]==='place:sports-complex')actions.push(['#resources?id=athletics-calendar',t('体育活动日历','Athletics calendar')]);
      if(!H.light114)actions.push([link('game',b[0]),t('打开 3D 地点','Open in 3D')]);
      if(b[0].startsWith('place:'))actions.push([link('commons',{place:b[0]}),t('查看这里的互助','Questions here')]);
      actions.push(['#meetup',t('约同学见面','Find a time')]);
      $('.at-links').innerHTML=actions.map(([url,text])=>'<a href="'+esc(url)+'">'+esc(text)+icon('arrowRight',15)+'</a>').join('');
      try{history.replaceState(history.state,'',link('atlas',{from:a[0],to:b[0]}));}catch{}
      drawChoices();if(keepZoom)labelPins();else scale(0);
    }
    function scale(n){
      const sx=(view.scrollLeft+view.clientWidth/2)/(view.scrollWidth||1),sy=(view.scrollTop+view.clientHeight/2)/(view.scrollHeight||1);
      zoom=n?Math.max(1,Math.min(4,zoom+n*.5)):1;
      plate.style.width=100*zoom+'%';
      $('[data-zoom="0"]').textContent=Math.round(100*zoom)+'%';
      $('[data-zoom="-1"]').disabled=zoom<=1;$('[data-zoom="1"]').disabled=zoom>=4;
      view.scrollLeft=sx*view.scrollWidth-view.clientWidth/2;view.scrollTop=sy*view.scrollHeight-view.clientHeight/2;labelPins();
    }
    aa.onchange=()=>{a=points.get(aa.value);draw();};bb.onchange=()=>{b=points.get(bb.value);draw();};
    // Reversing the same path only changes the labels, not the viewport.
    $('#at-swap').onclick=()=>{[a,b]=[b,a];draw(true);};
    search.oninput=()=>{limit=12;drawChoices();};
    root.querySelectorAll('[data-zoom]').forEach(btn=>btn.onclick=()=>scale(Number(btn.dataset.zoom)));
    let drag;
    view.onpointerdown=e=>{if(!e.target.closest('button')&&e.pointerType==='mouse'&&zoom>1&&e.button===0){view.setPointerCapture(e.pointerId);drag=[e.clientX+view.scrollLeft,e.clientY+view.scrollTop];}};
    view.onpointermove=e=>{if(drag){view.scrollLeft=drag[0]-e.clientX;view.scrollTop=drag[1]-e.clientY;}};
    view.onlostpointercapture=()=>drag=null;
    draw();
    if(q.get('to')?.startsWith('door:')&&aliases[q.get('to')])H.toast(t('原入口已关闭，已换到可用入口。','This entrance is closed. Showing its replacement.'));
    if(q.get('to')&&!find(q.get('to')))H.toast(t('此地点未收录，先显示图书馆。','Location unavailable. Showing the library.'));
  };
};
