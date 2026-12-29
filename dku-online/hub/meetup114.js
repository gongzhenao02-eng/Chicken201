// Availability matching works entirely in this document. Only the explicit
// "Add to my schedule" action writes a plan, through the standard agenda API.
(() => {
  'use strict';
  const H=window.Hub,{t,en,esc,icon,link}=H;
  const slot=1800000,day=slot*48,zone=slot*16;
  const midnight=ms=>Math.floor((ms+zone)/day)*day-zone;
  const ymd=ms=>new Date(ms+zone).toISOString().slice(0,10);
  const hm=ms=>new Date(ms+zone).toISOString().slice(11,16);
  const showRange=(from,to)=>hm(from)+' – '+(to===midnight(to)?'24:00':hm(to));
  const shortDate=new Intl.DateTimeFormat(en?'en-US':'zh-CN',{timeZone:'Asia/Shanghai',month:'short',day:'numeric'});
  const weekday=new Intl.DateTimeFormat(en?'en-US':'zh-CN',{timeZone:'Asia/Shanghai',weekday:'short'});
  const date=ms=>shortDate.format(ms)+' · '+weekday.format(ms);
  const minutes=n=>en?n+' min':n+' 分钟';
  const many=(n,zh,eng)=>en?n+' '+eng+(n===1?'':'s'):n+zh;
  const sorted=set=>Array.from(set).sort((a,b)=>a-b);

  // FT1 encodes 6 half-hour flags per character, starting at the first
  // selected day's midnight in Shanghai. Strip trailing zero groups. The
  // final two characters catch copying mistakes. No user identifier.
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const check=s=>{
    let v=1;
    for(const c of s)v=(v*31+c.charCodeAt(0))%1291;
    return v.toString(36).toUpperCase().padStart(2,'0');
  };
  function encode(values){
    if(!values.length)return '';
    const first=midnight(values[0]),flags=new Uint8Array(56);
    for(const ms of values){
      const bit=(ms-first)/slot;
      flags[Math.floor(bit/6)]|=1<<(bit%6);
    }
    const payload='FT1.'+ymd(first).replaceAll('-','')+'.'+Array.from(flags,b=>alphabet[b]).join('').replace(/A+$/,'');
    return payload+'.'+check(payload);
  }
  const invalid=t('时间码不完整或格式错误，请重新复制。','Invalid time code. Copy the full code and try again.');
  const expired=t('这份时间码已过期，请对方重新选择。','This code has expired. Ask for a new selection.');
  const outside=t('请使用接下来七天内的时间码。','Only the next seven days are available.');
  function decode(code,now){
    const m=/^FT1\.(\d{4})(\d\d)(\d\d)\.([A-Za-z0-9_-]{1,56})\.([0-9A-Z]{2})$/.exec(code);
    if(!m||check(code.slice(0,-3))!==m[5])throw Error(invalid);
    const s=m[1]+'-'+m[2]+'-'+m[3];
    const start=Date.parse(s+'T00:00:00+08:00');
    if(!Number.isFinite(start)||ymd(start)!==s)throw Error(invalid);
    const values=[];
    for(const [i,c] of Array.from(m[4]).entries()){
      const mask=alphabet.indexOf(c);
      for(let j=0;j<6;j++)if(mask&(1<<j))values.push(start+(6*i+j)*slot);
    }
    if(!values.length||encode(values)!==code)throw Error(invalid);
    if(values.at(-1)>=midnight(now)+7*day)throw Error(outside);
    if(values.at(-1)<now)throw Error(expired);
    return new Set(values.filter(ms=>ms>=now));
  }
  const owner=()=>String(H.me?.id??'guest');
  let draft; // In-memory only, to support a trip to the classroom page and back.
  H.pages.meetup=(root,params)=>{
    const today=midnight(Date.now()),week=Array.from({length:7},(_,i)=>today+i*day);
    if(!draft||draft.owner!==owner()||draft.today!==today){
      draft={owner:owner(),today,own:new Set(),peers:[],busy:true,length:60,full:false,day:Date.now()>=today+43*slot?1:0};
    }
    const d=draft;
    const $=s=>root.querySelector(s);
    const disabled=b=>b?'disabled':'';
    const btn=(name,label,cls='')=>`<button type="button" class="${cls}" data-do="${name}">${label}</button>`;
    const textClear=t('清空全部','Reset all');
    const busyLabel=t('避开我的日程和自习计划','Exclude my schedule and room plans');
    const busyTitle=t('已有安排','Busy'),pastTitle=t('已过','Past');
    const common=t('大家都有空','Everyone is free');
    const groupTitle=t('小组自习','Group study');
    const selected=t('已选择','Selected');
    const peerFree=t('其他人都有空','Other codes agree');
    const copy=t('复制时间码','Copy my code');
    const durations=[30,60,90,120];
    const busy=new Set(),saved=new Map();
    const idFor=(start,end)=>start+'/'+end;
    let pending=true,writing=false,page=0,now=Date.now(),matches=[];
    const canUse=ms=>ms>=now&&(!d.busy||!busy.has(ms));
    const peersFree=ms=>d.peers.every(x=>x.has(ms));
    root.className='mt-hub';
    root.innerHTML=`<header class="mt-head"><div>
      <div class="mt-range">${icon('calendar',16)} ${shortDate.format(today)} – ${shortDate.format(week[6])} · ${t('上海时间','Shanghai time')} (UTC+8)</div>
      <h1>${t('碰个面','Find a time')}</h1>
      <p>${t('各自点选空闲时段，交换时间码，找出全组都有空的时间。','Pick your free time, trade codes and find a time that works for everyone.')}</p>
      </div><div class="mt-preview" aria-hidden="true"></div></header>
      <div class="mt-panels">
      <section class="mt-panel mt-picker">
        <div class="mt-line"><h2><span>1</span>${t('我有空的时间','My availability')}</h2>${btn('reset',textClear,'mt-link')}</div>
        <label class="mt-filter"><input type="checkbox" ${d.busy?'checked':''}>${busyLabel}</label>
        <p class="mt-context" role="status">${t('正在核对日程…','Checking your schedule…')}</p>
        <div class="mt-week" role="group" aria-label="${t('选择日期','Choose a day')}">${week.map((ms,i)=>`<button data-day="${i}" aria-label="${date(ms)}">
          <small>${i?weekday.format(ms):t('今天','Today')}</small><b>${new Date(ms+zone).getUTCDate()}</b><i></i></button>`).join('')}</div>
        <div class="mt-line"><h3 class="mt-current"></h3>${btn('full','','mt-link')}</div>
        <p>${t('每格 30 分钟。点按可选中或取消，也可批量添加。','Each block lasts 30 minutes. Tap to toggle or add a range.')}</p>
        <div class="mt-presets">${[9,14,18].map(h=>`<button data-hour="${h}">+ ${String(h).padStart(2,'0')}–${h+3}</button>`).join('')}${btn('clear',t('清空当天','Clear day'))}</div>
        <div class="mt-grid" role="group" aria-label="${t('可选时间','Time slots')}"></div>
        <p class="mt-legend">${t('✓ 已选　/ 忙碌　· 已过','✓ Selected　/ Busy　· Past')} <span hidden>◆ ${peerFree}</span></p>
      </section>
      <div class="mt-stack">
      <section class="mt-panel mt-share">
        <h2><span>2</span>${t('交换时间码','Exchange codes')}</h2>
        <h3 class="mt-amount" aria-live="polite"></h3>
        <div class="mt-review"></div>
        <div class="mt-code"><input aria-label="${t('我的时间码','My time code')}" readonly placeholder="${t('请先点选空闲时间','Pick free time first')}">${btn('copy',copy,'mt-main')}</div>
        <p>${t('时间码仅包含所选日期和时段。拿到码的人都能查看，请自行发给组员。刷新页面会清空选择和收到的码。','Anyone with the code can see the selected times only. Share it yourself with your group. Reloading clears selections and received codes.')}</p>
        <form><label for="mt-paste">${t('组员的时间码','Group members’ codes')}</label>
        <div class="mt-code"><textarea id="mt-paste" rows="2" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="1500" placeholder="${t('粘贴一个或多个，每行一个','Paste one code per line')}"></textarea>
        <button type="submit" class="mt-submit">${icon('plus',15)} ${t('添加','Add')}</button></div></form>
        <div class="mt-alert" role="status"></div><div class="mt-people"></div>
      </section>
      <section class="mt-panel mt-results">
        <h2><span>3</span>${t('可选时间','Suggested times')}</h2>
        <div class="mt-length" role="group" aria-label="${t('时长','Duration')}">${durations.map(n=>`<button data-minutes="${n}">${minutes(n)}</button>`).join('')}</div>
        <div class="mt-status" role="status"></div><button class="mt-peek" type="button" hidden></button>
        <div class="mt-matches"></div>
        <div class="mt-saved" role="status"></div>
        <p>${t('只会添加到你的日程，不会发送邀请或自动预约教室。','Adding a plan only changes your schedule. No invitations or room bookings are sent.')}</p>
      </section></div></div>`;

    const grid=$('.mt-grid'),code=$('.mt-code input'),entry=$('#mt-paste');
    const message=msg=>$('.mt-alert').textContent=msg;
    const preview=$('.mt-preview');
    // A decorative weekly strip doubles as a live overview of the selection.
    preview.innerHTML=week.map((ms,i)=>`<div><span>${weekday.format(ms)}</span>${'<i></i>'.repeat(8)}</div>`).join('');
    grid.innerHTML=Array.from({length:48},(_,i)=>`<button type="button" data-slot="${i}"></button>`).join('');
    // A run may end at midnight but must not cross into the next day.
    function windows(values,steps){
      return values.filter((ms,i)=>values[i+steps-1]===ms+slot*(steps-1)&&midnight(ms)===midnight(ms+(steps-1)*slot));
    }
    function updateMatches(resetPage=true){
      now=Date.now();
      if(resetPage)page=0;
      for(const ms of d.own)if(ms<now)d.own.delete(ms);
      const choices=sorted(d.own).filter(canUse);
      const dayStart=week[d.day],ready=!pending||!d.busy;
      $('.mt-current').textContent=date(dayStart);
      $('[data-do=full]').textContent=d.full?t('恢复日间','Daytime'):t('显示全天','All hours');
      $('[data-do=full]').setAttribute('aria-pressed',d.full);
      root.querySelectorAll('[data-day]').forEach((b,i)=>{
        const dayChoices=choices.filter(ms=>midnight(ms)===week[i]);
        b.setAttribute('aria-pressed',i===d.day);
        b.classList.toggle('mt-has',dayChoices.length>0);
        b.setAttribute('aria-label',date(week[i])+', '+many(dayChoices.length,' 格已选','selected block'));
        preview.children[i].querySelectorAll('i').forEach((tick,n)=>tick.classList.toggle('mt-on',
          dayChoices.some(ms=>Math.floor((ms-week[i])/(slot*6))===n)));
      });
      grid.querySelectorAll('button').forEach((b,i)=>{
        const ms=dayStart+i*slot,past=ms<now,blocked=d.busy&&busy.has(ms);
        const on=canUse(ms)&&d.own.has(ms),match=d.peers.length>0&&peersFree(ms)&&canUse(ms);
        b.hidden=!d.full&&(i<14||i>=46);
        b.disabled=!ready||!canUse(ms);
        const suffix=past?pastTitle:blocked?busyTitle:on?selected:'';
        b.setAttribute('aria-pressed',on);
        b.classList.toggle('mt-peer',match);
        b.title=[date(ms),showRange(ms,ms+slot),suffix,match?peerFree:''].filter(Boolean).join(' · ');
        b.setAttribute('aria-label',b.title);
        b.textContent=(past?'· ':blocked?'/ ':on?'✓ ':match?'◆ ':'')+hm(ms);
      });
      $('.mt-legend span').hidden=!d.peers.length;
      root.querySelectorAll('[data-hour]').forEach(b=>{
        const start=dayStart+Number(b.dataset.hour)*2*slot;
        b.disabled=!ready||!Array.from({length:6},(_,i)=>start+i*slot).some(ms=>canUse(ms)&&!d.own.has(ms));
      });
      $('[data-do=clear]').disabled=![...d.own].some(ms=>midnight(ms)===dayStart);
      const hidden=d.own.size-choices.length;
      $('.mt-amount').textContent=selected+' · '+minutes(30*choices.length)+(hidden?' · '+many(hidden,' 格冲突已隐藏','excluded conflict'):'');
      let runs=[];
      for(const ms of choices){
        const last=runs.at(-1);
        if(last&&last.end===ms&&midnight(last.start)===midnight(ms))last.end+=slot;
        else runs.push({start:ms,end:ms+slot});
      }
      $('.mt-review').innerHTML=runs.map(r=>`<div><span>${date(r.start)}</span><b>${showRange(r.start,r.end)}</b></div>`).join('');
      code.value=ready?encode(choices):'';
      $('[data-do=copy]').disabled=!code.value;
      $('.mt-people').innerHTML=d.peers.map((set,i)=>`<div><span>${t('组员','Member')} ${i+1} · ${many([...set].filter(ms=>ms>=now).length,' 格','block')}</span>
        <button data-remove="${i}" aria-label="${t('移除组员','Remove member')} ${i+1}">${icon('x',16)}</button></div>`).join('');
      root.querySelectorAll('[data-minutes]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.minutes)===d.length));
      const shared=choices.filter(peersFree);
      const steps=d.length/30;
      matches=ready?windows(shared,steps):[];
      // If only my selections are missing, offer to review a time without
      // adding anything to my availability or assuming I am actually free.
      const alternative=!matches.length&&ready&&d.peers.length?
        windows(sorted(d.peers[0]).filter(ms=>canUse(ms)&&peersFree(ms)),steps)[0]:null;
      const peek=$('.mt-peek');
      peek.hidden=!alternative;
      if(alternative){
        peek.dataset.review=alternative;
        peek.textContent=t('查看组员可选时段','Review group availability')+' · '+date(alternative)+' '+showRange(alternative,alternative+d.length*60000);
      }
      const over=d.peers.some(set=>![...set].some(ms=>ms>=now));
      const status=!ready?t('正在核对日程…','Checking your schedule…'):over?expired:
        !choices.length?t('先选择你有空的时段。','Select your free time to begin.'):
        !shared.length?t('大家还没有共同时间。请组员增加可选时间，或参考 ◆ 调整自己的选择。','No overlap yet. Ask for more options or use ◆ to adjust your own selection.'):
        !matches.length?t('连续时间不够，试试缩短时长或多选几格。','No stretch is long enough. Shorten the duration or select adjacent blocks.'):
        (d.peers.length?common+' · '+t('我和 ','You + ')+many(d.peers.length,' 份时间码','code'):t('仅按你的选择预览','Preview for you only'))+' · '+many(matches.length,' 个选项','option');
      $('.mt-status').textContent=status;
      const pages=Math.ceil(matches.length/4);
      page=Math.max(0,Math.min(page,pages-1));
      $('.mt-matches').innerHTML=matches.slice(4*page,4*page+4).map(ms=>{
        const end=ms+d.length*60000;
        const room=link('rooms',{id:'lib-1124',day:ymd(ms),start:hm(ms),minutes:d.length});
        return `<article><div><span>${date(ms)}</span> <strong>${showRange(ms,end)}</strong></div>
          <div>${saved.has(idFor(ms,end))?`<a href="${esc(saved.get(idFor(ms,end)))}">${icon('check',15)} ${t('查看日程','View in schedule')}</a>`:
          `<button data-save="${ms}" ${disabled(writing)}>${icon('plus',15)} ${t('加入我的日程','Add to my schedule')}</button>`}
          ${midnight(end)===end?'':`<a href="${esc(room)}">${t('找教室','Find a room')} ${icon('arrowRight',15)}</a>`}</div></article>`;
      }).join('')+(pages>1?`<div class="mt-pager"><button data-page="-1" ${disabled(!page)}>${t('上一页','Previous')}</button>
        ${page+1} / ${pages}<button data-page="1" ${disabled(page>=pages-1)}>${t('下一页','Next')}</button></div>`:'');
    }

    function markBusy(from,to){
      for(let ms=Math.max(today,Math.floor(from/slot)*slot);ms<Math.min(today+7*day,to);ms+=slot)busy.add(ms);
    }
    // Keep already-open pages from copying an old time or writing to a different profile.
    function current(){
      if(owner()!==d.owner||midnight(Date.now())!==today){
        if(root.isConnected)H.go('meetup');
        return false;
      }
      return true;
    }
    $('.mt-filter input').onchange=e=>{
      if(!current())return;
      d.busy=e.target.checked;
      updateMatches();
    };
    $('form').onsubmit=e=>{
      e.preventDefault();
      if(!current())return;
      const parts=entry.value.trim().split(/[\s,，;；]+/);
      try{
        const stamp=Date.now();
        const keys=new Set(d.peers.map(set=>encode(sorted(set).filter(ms=>ms>=stamp))));
        const incoming=[];
        for(const part of parts){
          const set=decode(part,stamp),key=encode(sorted(set));
          if(!keys.has(key)){keys.add(key);incoming.push(set);}
        }
        if(d.peers.length+incoming.length>12)throw Error(t('最多添加 12 份组员时间码。','Add up to 12 group codes.'));
        d.peers.push(...incoming);
        message(incoming.length<parts.length?t('相同的可用时间已合并。','Identical selections were merged.'):t('已更新全组可选时间。','Group suggestions updated.'));
        entry.value='';
        updateMatches();
      }catch(err){message(err.message);entry.focus();}
    };
    async function addPlan(start){
      if(writing||!matches.includes(start))return;
      if(start<Date.now()){updateMatches();return;}
      const end=start+d.length*60000,key=idFor(start,end);
      if(saved.has(key))return;
      writing=true;
      const box=$('.mt-saved');
      box.textContent=t('正在保存…','Saving…');
      root.querySelectorAll('[data-save]').forEach(b=>b.disabled=true);
      try{
        const plan=await H.addPlan114({title:groupTitle,start:new Date(start).toISOString(),end:new Date(end).toISOString(),place:''});
        if(!root.isConnected||!current())return;
        saved.set(key,plan.href);
        markBusy(start,end);
        box.innerHTML=`<a href="${esc(plan.href)}">${icon('check',16)} ${date(start)} ${showRange(start,end)} · ${t('查看日程','View in schedule')} ${icon('arrowRight',16)}</a>`;
      }catch{
        box.textContent=t('未能保存日程，请检查登录状态或浏览器存储后重试。','Could not save the plan. Check your account or browser storage and try again.');
      }finally{
        writing=false;
        if(root.isConnected)updateMatches(false);
      }
    }
    root.onclick=async e=>{
      const b=e.target.closest('button');
      if(!b||(b.type==='submit'&&b.form)||!current())return;
      const {day:index,slot:i,hour,do:act,minutes:n,page:jump,save,remove,review}=b.dataset;
      const start=week[d.day];
      now=Date.now();
      if(act==='copy'){
        updateMatches(false);
        const value=code.value;
        if(!value)return;
        try{
          await navigator.clipboard.writeText(value);
          H.toast(t('已复制时间码，请自行发送给组员。','Code copied. Send it to your group.'));
        }catch{
          code.focus();code.select();
          H.toast(t('请手动复制选中的时间码。','Copy the selected code manually.'));
        }
        return;
      }
      if(save)return addPlan(Number(save));
      if(review){
        const ms=Number(review);
        d.day=week.indexOf(midnight(ms));
        const offset=(ms-week[d.day])/slot;
        if(offset<14||offset+d.length/30>46)d.full=true;
        updateMatches();
        const block=grid.children[offset];
        block.scrollIntoView({block:'center'});
        block.focus({preventScroll:true});
        return;
      }
      if(act==='reset'){
        if((d.own.size||d.peers.length||entry.value)&&!confirm(t('清空所有选中时段和收到的时间码？','Clear all selections and received codes?')))return;
        d.own.clear();d.peers=[];entry.value='';message('');$('.mt-saved').textContent='';
      }else if(index!==undefined)d.day=Number(index);
      else if(n)d.length=Number(n);
      else if(jump)page+=Number(jump);
      else if(act==='full')d.full=!d.full;
      else if(act==='clear'){
        for(const ms of d.own)if(midnight(ms)===start)d.own.delete(ms);
      }else if(hour){
        for(let k=0;k<6;k++){
          const ms=start+(2*Number(hour)+k)*slot;
          if(canUse(ms))d.own.add(ms);
        }
      }else if(i!==undefined){
        const ms=start+Number(i)*slot;
        if(canUse(ms)){
          if(d.own.has(ms))d.own.delete(ms);else d.own.add(ms);
        }
      }else if(remove!==undefined){
        d.peers.splice(Number(remove),1);message('');
      }
      updateMatches(!jump);
      if(jump)$('.mt-matches button:not(:disabled),.mt-matches a')?.focus();
      if(remove!==undefined)entry.focus({preventScroll:true});
    };
    grid.onkeydown=e=>{
      const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.key];
      if(!step)return;
      e.preventDefault();
      let candidate=Number(e.target.dataset.slot)+step;
      while(candidate>=0&&candidate<48){
        const next=grid.children[candidate];
        if(!next.hidden&&!next.disabled){next.focus();break;}
        candidate+=step;
      }
    };
    updateMatches();
    // Timers run once on each half-hour boundary and are removed on navigation.
    let timer;
    function tick(){
      if(!root.isConnected||!current())return;
      updateMatches(false);
      timer=setTimeout(tick,slot-Date.now()%slot+10);
    }
    timer=setTimeout(tick,slot-Date.now()%slot+10);
    window.addEventListener('hashchange',()=>clearTimeout(timer),{once:true});
    async function loadBusy(){
      let limited=false;
      try{
        const agenda=await H.agendaSummary114();
        limited=agenda.offline;
        for(const row of agenda.items){
          const from=Date.parse(row.start),to=Date.parse(row.end);
          markBusy(from,to);
          if(['小组自习','Group study'].includes(row.title))saved.set(idFor(from,to),row.href);
        }
      }catch{limited=true;}
      try{
        for(const row of H.roomPlans114())markBusy(Date.parse(row.start),Date.parse(row.end));
      }catch{limited=true;}
      if(!root.isConnected||!current())return;
      pending=false;
      $('.mt-context').textContent=limited?t('仅核对本机可读取的安排，请确认其他日程。','Only plans available on this device were checked. Review other calendars separately.'):
        t('已核对当前日程与本机自习计划。','Checked your schedule and local room plans.');
      updateMatches();
    }
    loadBusy();
  };
})();
