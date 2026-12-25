// Calendar is a view of the owning apps' records. No second copy of their data is saved.
window.createCampusSchedule = function({main, esc, act, dayKey, shifted, namedDay, dayLabel, timeLabel,
  getDate, setDate, local, tasks, visit, edit, details}) {
  const sources={event:'Events',personal:'Personal',task:'Projects',room:'Study rooms',journal:'Journal'};
  const excluded=new Set();
  const labels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const sequence=(start,n)=>Array.from({length:n},(_,i)=>shifted(start,i));
  const monday=d=>shifted(d,-((new Date(d+'T00:00Z').getUTCDay()+6)%7));
  const monthStart=d=>d.slice(0,7)+'-01';
  const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&shifted(d,0)===d;
  const list=key=>{try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?a:[]}catch{return []}};
  const overlap=(a,b)=>a.id!==b.id&&a.date===b.date&&a.start<b.end&&b.start<a.end;
  let view='Month',journal=[],generation=0,live=false,notice='',items=[];
  function rooms(){
    return list('dku.hub.roomPlans.v1').filter(p=>p&&valid(p.day)&&Number.isInteger(p.start)&&Number.isInteger(p.end)
      &&p.start>=0&&p.end>p.start&&p.end<=1440&&/^lib-(?:\d+|open-tables)$/.test(p.room)).map(p=>({
        id:'room:'+p.day+':'+p.room+':'+p.start,date:p.day,start:p.start,end:p.end,source:'room',room:p.room,
        name:p.room==='lib-open-tables'?'Open tables':p.room.replace('lib-','LIB '),place:'Library · Room plan'
      }));
  }
  // Convert server instants to local calendar days, splitting overnight items at midnight.
  function journalDays(rows,from,to){
    const result=[];
    for(const x of rows){
      if(!x||x.removed||x.cancelled||x.state==='CANCELLED')continue;
      const a=Date.parse(x.starts_at),b=x.ends_at?Date.parse(x.ends_at):a+60000;
      if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a)continue;
      for(let date=from;date<to;date=shifted(date,1)){
        const midnight=Date.parse(date+'T00:00:00+08:00');
        if(b<=midnight||a>=midnight+86400000)continue;
        result.push({id:'journal:'+x.target_key+':'+date,source:'journal',date,allDay:x.all_day,
          start:Math.max(0,Math.floor((a-midnight)/60000)),end:Math.min(1440,Math.ceil((b-midnight)/60000)),
          name:x.title,place:x.place||x.gate||({WAIT:'Waitlist',IN:'Registered'})[x.state]||'Journal'});
      }
    }
    return result;
  }
  async function refresh(connected=live){
    live=connected;
    const ticket=++generation,from=monday(monthStart(getDate())),to=shifted(from,42);
    journal=[];notice='';
    if(!live){render();return}
    try{
      const get=async path=>{
        const r=await fetch('/api/'+path,{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(6000)});
        if(!r.ok)throw Error('Journal unavailable');
        return r.json();
      };
      const me=await get('me');
      const data=me.id?await get('agenda?from='+from+'&to='+to):{plans:list('dku.agenda15.guest'),events:[]};
      if(ticket!==generation)return;
      journal=journalDays([...data.plans,...data.events],from,to);
    }catch{
      if(ticket!==generation)return;
      notice='Journal unavailable';
    }
    render();
  }
  function collected(){
    const timed=[...local().map(o=>({...o,source:o.enrolled?'event':'personal'})),...rooms(),...journal];
    return [...timed.map(o=>({...o,clash:timed.some(other=>overlap(o,other))})),...tasks()]
      .filter(o=>valid(o.date)&&!excluded.has(o.source)).sort((a,b)=>a.date.localeCompare(b.date)||(a.start??-1)-(b.start??-1));
  }
  const time=o=>o.source==='task'?'Due':o.allDay?'All day':timeLabel(o.start)+'–'+timeLabel(o.end);
  function card(o,compact=false){
    return `<button class="cal-entry ${o.source}" ${act('cal-item',o.id)} title="${esc(o.name+' · '+time(o)+(o.clash?' · Conflict':''))}">
      ${compact?'':'<small>'+time(o)+'</small>'}<b>${o.clash?'<i aria-label="Time conflict">!</i> ':''}${esc(o.name)}</b>
      ${!compact&&o.place?'<span>'+esc(o.place)+'</span>':''}</button>`;
  }
  const on=d=>items.filter(o=>o.date===d);
  const number=d=>Number(d.slice(-2));
  function render(){
    if(!main.querySelector('.calendar-app'))return;
    const date=getDate(),today=dayKey(),month=monthStart(date),week=monday(date);
    const heading=namedDay(date,{month:'long',year:'numeric'});
    const days=view==='Month'?sequence(monday(month),shifted(monday(month),35).slice(0,7)===month.slice(0,7)?42:35):view==='Week'?sequence(week,7):[date];
    items=collected();
    const chosen=on(date);
    const bar=(label,action,id,extra='')=>`<button ${act(action,id)} ${extra}>${label}</button>`;
    const clock=`<div class="cal-controls">
      ${bar('‹','cal-step','-1','aria-label="Previous '+view+'"')}
      ${bar('Today','agenda-today')}
      ${bar('›','cal-step','1','aria-label="Next '+view+'"')}</div>`;
    const cell=d=>{
      const all=on(d),monthView=view==='Month',shown=monthView?all.slice(0,2):all;
      return `<div class="cal-cell ${d===date?'chosen':''} ${d===today?'today':''} ${monthView&&d.slice(0,7)!==date.slice(0,7)?'other':''}">
        <button class="cal-date" ${act('cal-date',d)} aria-label="${dayLabel(d)}" aria-pressed="${d===date}"><span>${number(d)}</span></button>
        ${shown.map(o=>card(o,monthView)).join('')}
        ${all.length>shown.length?bar('+'+(all.length-shown.length)+' more','cal-more',d,'class="cal-more"'):''}
      </div>`;
    };
    const dayView=`<div class="cal-day"><h2>${namedDay(date,{weekday:'long',month:'long',day:'numeric'})}</h2>
      ${chosen.map(o=>'<div><time>'+time(o)+'</time>'+card(o)+'</div>').join('')||'<p>No plans for this day.</p>'}
      ${bar('+ Add a plan','agenda-add')}</div>`;
    const sidebar=`<aside class="cal-side"><h2>Calendars</h2>${Object.entries(sources).filter(([s])=>s!=='journal'||live).map(([s,label])=>
      `<button class="cal-source ${s}" ${act('cal-source',s)} aria-pressed="${!excluded.has(s)}"><i>${excluded.has(s)?'':'✓'}</i>${label}</button>`).join('')}
      <div class="cal-links">${bar('Browse events ↗','nav','events')}${live?bar('Journal agenda ↗','cal-journal',date):''}</div>
      <h3>${dayLabel(date)}</h3>${chosen.map(o=>card(o)).join('')||'<p>No plans for this day.</p>'}
      <p>${notice||'Kunshan · China Standard Time'}</p></aside>`;
    main.querySelector('.calendar-app').innerHTML=`${sidebar}<section class="cal-content">
      <header><h1>${heading}</h1><div class="cal-views">${['Day','Week','Month'].map(v=>bar(v,'cal-view',v,'aria-pressed="'+(v===view)+'"')).join('')}</div>
      ${clock}<button class="cal-add" aria-label="New plan" ${act('agenda-add')}>+</button></header>
      ${view==='Day'?dayView:`<div class="cal-labels">${labels.map(l=>'<b>'+l+'</b>').join('')}</div>
       <div class="cal-grid ${view.toLowerCase()}" style="--weeks:${days.length/7}">${days.map(cell).join('')}</div>`}</section>`;
    const selected=main.querySelector('.month .chosen');
    if(selected&&selected.offsetTop+selected.clientHeight>selected.parentNode.clientHeight){
      selected.scrollIntoView({block:'nearest'});
    }
  }
  function jump(d){
    if(!valid(d))return;
    const changed=monthStart(getDate())!==monthStart(d);
    setDate(d);
    if(changed)refresh();else render();
  }
  function select(action,id){
    switch(action){
      case 'cal-view':view=id;break;
      case 'cal-source':if(!excluded.delete(id))excluded.add(id);break;
      case 'cal-more':view='Day';return jump(id);
      case 'cal-date':return jump(id);
      case 'cal-step':{
        const d=getDate(),n=Number(id);
        if(view!=='Month')return jump(shifted(d,n*(view==='Day'?1:7)));
        const start=monthStart(shifted(monthStart(d),n<0?-1:32));
        const last=shifted(monthStart(shifted(start,32)),-1);
        return jump(shifted(start,Math.min(number(d),number(last))-1));
      }
      case 'cal-journal':return visit('journal',{date:id});
      case 'cal-item':{
        const o=items.find(item=>item.id===id);if(!o)return;
        jump(o.date);
        if(o.source==='personal')return edit(id);
        if(o.source==='event')return details(id);
        if(o.source==='room')return visit('rooms',{room:o.room});
        if(o.source==='task')return visit('projects',{project:o.project,task:o.task});
        if(o.source==='journal')return visit('journal',{date:o.date});
        return;
      }
    }
    render();
  }
  return {render,refresh,jump,select,rooms,records:()=>journal,clear(){++generation;journal=[];render()}};
};
