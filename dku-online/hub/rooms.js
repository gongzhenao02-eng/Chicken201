(() => {
  'use strict';
  const {en,t} = window.Hub;
  const Hub = window.Hub;
  const { icon, esc } = Hub;
  const GUIDE = 'https://library.dukekunshan.edu.cn/library-spaces/';
  const EMS = 'https://dukekunshan.emscloudservice.com/web/BrowseForSpace.aspx';
  const MAIL = 'space-reservation@dukekunshan.edu.cn';
  const storeKey = () => 'dku.hub.roomPlans.v1'+(Hub.me?.id?'.'+Hub.me.id:'');
  const types = { all: t('全部','All'), class: t('教室','Classroom'), study: t('研讨室','Study room'), team: t('团队室','Team room'), open: t('自习区','Open seating') };
  // DKU Library Spaces lists the study and team rooms by floor and capacity.
  // Classrooms are also identified in the library's event directory:
  // /event/workshop-introduction-to-zotero-citation-management-tool-2/ and
  // /event/workshop-introduction-to-endnote-2025/.
  // Keep the journal's study:lib-* identifiers addressable from the hub.
  function room(code, type, min, max) {
    return { id: 'lib-' + code, title: 'LIB ' + code, type, min, max, floor: code.toString()[0] + 'F' };
  }
  const rooms = [
    room(2113, 'class'), room(1124, 'study', 2, 4), room(2008, 'study', 4, 6),
    room(4109, 'team', 1, 12), room(2115, 'class'),
    { id: 'lib-open-tables', title: t('开放自习区','Open study area'), type: 'open', floor: '3F / 4F' },
    room(1125, 'study', 2, 4),
    ...[2103,2109,2111,2117,2119,3002,3003,3004,3007,3101,3102,3106,3107,4101,4113].map(n => room(n, 'study', 2, 3)),
    ...[3105,3111,3112,4112].map(n => room(n, 'study', 4, 6)), room(4110, 'team', 1, 12)
  ];
  Hub.data.rooms = rooms.map(r => ({...r, name: r.title + (r.type === 'open' ? '' : ' ' + types[r.type])}));
  const byId = new Map(rooms.map(r => [r.id, r]));
  const capacity = r => r.type === 'class' ? t('邮件申请','By email') : r.type === 'open' ? t('现场入座','Walk in')
    : r.type === 'team' ? t('12 人','12 people') : r.min + '–' + r.max + t(' 人',' people');
  const pad = n => String(n).padStart(2, '0');
  const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
  const campusNow = () => new Date(Date.now() + 8 * 3600000).toISOString();
  const dayName = day => en ? new Date(day).toLocaleDateString('en-US',{weekday:'short',timeZone:'UTC'}) : '周' + '日一二三四五六'[new Date(day).getUTCDay()];
  const md = day => en ? new Date(day).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}) : Number(day.slice(5, 7)) + ' 月 ' + Number(day.slice(-2)) + ' 日';
  const time = minutes => pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
  const instant = (day, minutes) => Date.parse(day + 'T00:00:00+08:00') + minutes * 60000;
  const range = p => time(p.start) + ' – ' + time(p.end);
  const pageSize = 6;

  function readPlans() {
    const plans = JSON.parse(localStorage.getItem(storeKey()) || '[]');
    if (!Array.isArray(plans) || !plans.every(p => p && byId.has(p.room) &&
      typeof p.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.day) && shift(p.day, 0) === p.day &&
      Number.isInteger(p.start) && Number.isInteger(p.end) && p.start >= 0 && p.end <= 1440 && p.start < p.end &&
      Number.isSafeInteger(p.people) && p.people > 0)) throw new Error('Invalid plans');
    return plans.sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
  }
  function summarize(plans){
    return plans.map(p=>{
      const room=byId.get(p.room).title;
      return {id:'room:'+p.room+'-'+p.day+'-'+p.start,title:t('自习计划','Study plan'),place:room,
        start:new Date(instant(p.day,p.start)).toISOString(),end:new Date(instant(p.day,p.end)).toISOString(),
        href:Hub.link('rooms',{id:p.room,plans:1,day:p.day,at:p.start}),local:true};
    });
  }
  Hub.roomPlans114=()=>{
    try{return summarize(readPlans());}catch{return [];}
  };
  function bookingLink(r, p, purpose = '') {
    if (r.type === 'open') return GUIDE;
    if (r.type !== 'class') return EMS;
    const subject = t('教室预约申请 · ','Room request · ') + r.title + ' · ' + p.day;
    const body = [t('您好，','Hello,'), '', t('想申请使用图书馆教室 ','I would like to request library classroom ') + r.title + t('。','.'), t('日期：','Date: ') + p.day,
      t('时间：','Time: ') + range(p) + t('（北京时间）',' (Beijing time)'), t('预计人数：','Group size: ') + p.people, t('用途：','Purpose: ') + purpose, '',
      t('请问该时段能否安排？谢谢！','Could you confirm whether the room is available? Thank you.')].join('\r\n');
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  function exportPlan(p) {
    const r = byId.get(p.room);
    const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const key = p.room + '-' + p.day + '-' + p.start;
    const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DKU Online//Room Plan//'+(en?'EN':'ZH'), 'BEGIN:VEVENT',
      'UID:' + key + '@dku-online.local', 'DTSTAMP:' + stamp(Date.now()),
      'DTSTART:' + stamp(instant(p.day, p.start)), 'DTEND:' + stamp(instant(p.day, p.end)),
      t('SUMMARY:学习计划 · ','SUMMARY:Study plan · ') + r.title, t('LOCATION:图书馆 ','LOCATION:Library ') + r.floor + ' ' + r.title,
      'STATUS:TENTATIVE', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const url = URL.createObjectURL(new Blob([content], {type: 'text/calendar;charset=utf-8'}));
    const link = Object.assign(document.createElement('a'), {href: url, download: key + '.ics'});
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  Hub.pages.rooms = (root, params) => {
    const now = campusNow();
    const today = now.slice(0, 10);
    const nextHour = Math.max(9, Number(now.slice(11, 13)) + 1);
    let day = nextHour >= 22 ? shift(today, 1) : today;
    const proposed=params.get('day');
    const hour=params.get('start')||'';
    const durationHint=Number(params.get('minutes'));
    const roomStart=/^([01]\d|2[0-3]):[0-5]\d$/.test(hour)?Number(hour.slice(0,2))*60+Number(hour.slice(3)):NaN;
    const fromMeet=/^\d{4}-\d{2}-\d{2}$/.test(proposed)&&proposed>=today&&proposed<=shift(today,6)&&
      Number.isFinite(instant(proposed,0))&&shift(proposed,0)===proposed&&[30,60,90,120].includes(durationHint)&&
      roomStart+durationHint<1440&&instant(proposed,roomStart)>Date.now();
    if(fromMeet)day=proposed;
    let week = today;
    let selected = byId.get((params.get('id') || '').replace(/^study:/, '')) || rooms[0];
    let filter = 'all', page = Math.floor(rooms.indexOf(selected) / pageSize);
    let plans = [];
    let duration = 60;
    root.innerHTML = `
      <div class="rm-page">
        <header class="rm-header">
          <div><h1>${t('教室预约','Room booking')}</h1><p>${t('挑选学习空间，安排你的到访时间。','Choose a study space and plan your visit.')}</p></div>
          <button class="rm-action rm-jump" type="button">${icon('calendar', 18)}${t(' 我的计划 ',' My plans ')}<span>0</span></button>
        </header>
        <div class="rm-layout">
          <div class="rm-pick">
            <section class="rm-panel rm-calendar" aria-label="${t('选择日期','Choose a date')}">
              <div class="rm-between">
                <h2>${icon('calendar', 19)} <span></span></h2>
                <div class="rm-controls">
                  <button type="button" data-week="0">${t('今天','Today')}</button>
                  <button type="button" data-week="-1" aria-label="${t('上一周','Previous week')}">${icon('chevron-left', 17)}</button>
                  <button type="button" data-week="1" aria-label="${t('下一周','Next week')}">${icon('chevron-right', 17)}</button>
                </div>
              </div>
              <div class="rm-days"></div>
            </section>
            <section class="rm-panel rm-directory" aria-label="${t('选择空间','Choose a space')}">
              <div class="rm-between">
                <h2>${t('选择空间 ','Choose a space ')}<span class="rm-total"></span></h2>
                <label class="rm-search">${icon('search', 17)}<input type="search" placeholder="${t('搜索房间号','Room number')}" aria-label="${t('搜索房间号','Search by room number')}"></label>
              </div>
              <div class="rm-tabs">${Object.entries(types).map(([k, label]) =>
                `<button type="button" data-filter="${k}">${label}</button>`).join('')}</div>
              <div class="rm-cards"></div>
              <div class="rm-controls rm-pager"></div>
            </section>
          </div>
          <aside class="rm-panel rm-summary" aria-label="${t('预约详情','Booking details')}">
            <div class="rm-photo">
              <img src="${esc(Hub.asset('library'))}" alt="">
              <div aria-live="polite"></div>
            </div>
            <div class="rm-fields">
              <div class="rm-between"><h2>${t('使用时间','Time slot')}</h2><span class="rm-date"></span></div>
              <div class="rm-times">
                <label>${t('开始时间','Start')}<input type="time" required class="rm-start" value="${pad(day === today ? nextHour : 9)}:00"></label>
                <label>${t('结束时间','End')}<input type="time" required class="rm-end" value="${pad(day === today ? nextHour + 1 : 10)}:00"></label>
              </div>
              <div class="rm-duration">${[30,60,90,120].map(n =>
                `<button type="button" data-length="${n}">${n}${t(' 分钟',' min')}</button>`).join('')}</div>
              <label class="rm-people">${t('使用人数','Group size')}<input type="number" step="1" min="1" required inputmode="numeric"></label>
              <label class="rm-purpose">${t('申请用途','Purpose')}<input maxlength="80" placeholder="${t('选填，仅用于本次邮件','Optional · email only')}"></label>
              <div class="rm-assist114" hidden></div>
              <p class="rm-error" role="alert" hidden></p>
              <div class="rm-help"></div>
              <a class="rm-action rm-primary"></a>
              <button type="button" class="rm-action rm-save">${icon('plus', 18)}${t(' 保存到我的计划',' Save to my plans')}</button>
              <a class="rm-guide" href="#atlas?to=place%3Alibrary">${icon('map-pin',15)} ${t('图书馆路线','Route to the library')}</a>
              <a class="rm-guide" href="${GUIDE}" target="_blank" rel="noopener noreferrer">${t('图书馆预约指南 ','Library booking guide ')}${icon('external', 14)}</a>
            </div>
          </aside>
        </div>
        <section class="rm-panel rm-plans" tabindex="-1">
          <h2>${t('我的计划','My plans')}</h2>
          <p>${t('计划仅保存在本机，保存或移除不会改变校方的预约记录。时间均为北京时间。','Plans stay in this browser. Adding or removing one does not change a university booking. All times are in Beijing time.')}</p>
          <div class="rm-list"></div>
        </section>
      </div>`;
    const view = root.querySelector('.rm-page');
    const $ = s => view.querySelector(s);
    const start = $('.rm-start'), end = $('.rm-end'), people = $('.rm-people input');
    const purpose = $('.rm-purpose input');
    const action = $('.rm-primary'), error = $('.rm-error');
    const search = $('.rm-search input');
    const minutes = input => input.valueAsNumber / 60000;
    const draft = () => ({room: selected.id, day, start: minutes(start), end: minutes(end), people: people.valueAsNumber});
    function calendar() {
      $('.rm-calendar h2 span').textContent = en ? new Date(day).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'}) : day.slice(0, 4) + ' 年 ' + Number(day.slice(5, 7)) + ' 月';
      $('[data-week="-1"]').disabled = week <= today;
      $('.rm-days').innerHTML = Array.from({length: 7}, (_, i) => {
        const d = shift(week, i);
        return `<button type="button" data-day="${d}" aria-pressed="${d === day}" aria-label="${md(d)} ${dayName(d)}">
          <span>${d === today ? t('今天','Today') : dayName(d)}</span><b>${d.slice(-2)}</b></button>`;
      }).join('');
      $('.rm-date').textContent = md(day) + ' · ' + dayName(day);
      update();
    }
    function directory() {
      const q = search.value.toLowerCase().replace(/[\s-]/g, '');
      const matches = rooms.filter(r => (filter === 'all' || filter === r.type) &&
        (r.id.replace('-', '') + r.title + types[r.type] + r.floor).toLowerCase().includes(q));
      const pages = Math.ceil(matches.length / pageSize);
      $('.rm-total').textContent = matches.length;
      view.querySelectorAll('[data-filter]').forEach(el => el.setAttribute('aria-pressed', el.dataset.filter === filter));
      $('.rm-cards').innerHTML = matches.slice(page * pageSize, (page + 1) * pageSize).map(r =>
        `<button type="button" class="rm-card rm-${r.type}" data-room="${r.id}" aria-pressed="${r === selected}">
          <span class="rm-tile">${icon({class:'school', study:'users', team:'users', open:'book'}[r.type], 23)}</span>
          <span><strong>${r.title}</strong><small>${t('图书馆 · ','Library · ')}${r.floor}</small></span>
          <span class="rm-cardtype">${types[r.type]}<small>${capacity(r)}</small></span>
        </button>`).join('') || t('<p class="rm-empty">没有匹配的空间，请更换类别或房间号。</p>','<p class="rm-empty">No matches. Try another category or room number.</p>');
      $('.rm-pager').innerHTML = pages <= 1 ? '' : `
        <button type="button" data-pg="-1" aria-label="${t('上一页','Previous page')}" ${page === 0 ? 'disabled' : ''}>${icon('chevron-left', 16)}</button>
        <span>${page + 1} / ${pages}</span>
        <button type="button" data-pg="1" aria-label="${t('下一页','Next page')}" ${page === pages - 1 ? 'disabled' : ''}>${icon('chevron-right', 16)}</button>`;
    }
    function details() {
      const r = selected;
      $('.rm-photo div').innerHTML = `<span>${t('图书馆 · ','Library · ')}${r.floor}</span><h2>${r.title} ${r.type !== 'open' ? '<small>' + types[r.type] + '</small>' : ''}</h2>`;
      $('.rm-people').hidden = r.type === 'open';
      $('.rm-purpose').hidden = r.type !== 'class';
      people.min = r.min || 1;
      people.max = r.max || '';
      people.value = r.min || 1;
      const [label, hint] = r.type === 'class'
        ? [t('起草预约邮件','Draft a request'), t('收件人 ','To ') + MAIL + t('<br>请在邮箱中确认并发送，以校方回复为准。','<br>Review and send the email. Wait for a reply from the university to confirm your booking.')]
        : r.type === 'open'
        ? [t('查看入座说明','Seating guide'), t('开放座位先到先得，请留意座位上的预约标志。','Open seats are first come, first served. Check for reservation signs first.')]
        : [t('前往 EMS 预约','Book in EMS'), t('图书馆研讨室和团队室可预约未来 7 天，每次最多 3 小时。请在 EMS 中确认空位并提交。','Book library study and team rooms up to 7 days ahead for up to 3 hours. Check availability and submit your request in EMS.')];
      $('.rm-help').innerHTML = hint;
      action.innerHTML = label + ' ' + icon('external', 17);
      action.target = r.type === 'class' ? '_self' : '_blank';
      action.rel = 'noopener noreferrer';
      update();
    }
    let agenda=[],scheduled=[];
    // These are this student's plans only. The school is still authoritative
    // for actual room availability, and tentative reservations remain local.
    function showClash(p){
      const info=$('.rm-assist114');
      info.hidden=true;info.replaceChildren();
      if(!(p.end>p.start))return;
      const begin=instant(p.day,p.start),finish=instant(p.day,p.end);
      const busy=[...agenda,...scheduled].filter(x=>!x.cancelled&&Date.parse(x.end)>Date.now());
      const clashes=(a,b)=>busy.filter(x=>Date.parse(x.start)<b&&Date.parse(x.end)>a);
      const current=clashes(begin,finish);
      if(!current.length)return;
      info.hidden=false;
      const message=document.createElement('p');
      message.textContent=t('与你的安排重叠 · ','Overlaps your plans · ')+current.map(x=>x.title+' '+(x.place||'')).join(' / ');
      info.append(message);
      const len=p.end-p.start;
      for(let n=Math.ceil(p.start/15)*15;n+len<1440;n+=15){
        if(instant(day,n)<=Date.now()||clashes(instant(day,n),instant(day,n+len)).length)continue;
        const b=document.createElement('button');b.type='button';
        b.textContent=t('改到 ','Move to ')+time(n)+'–'+time(n+len);
        b.onclick=()=>{start.value=time(n);end.value=time(n+len);update();};
        info.append(b);break;
      }
      const detail=document.createElement('small');
      detail.textContent=t('仅比对已加载的个人计划，教室空闲情况请在预约系统核实。','Only your loaded plans are checked. Verify room availability in the booking system.');
      info.append(detail);
    }
    function update() {
      const p = draft();
      showClash(p);
      error.hidden = true;
      view.querySelectorAll('[data-length]').forEach(el => el.setAttribute('aria-pressed', Number(el.dataset.length) === p.end - p.start));
      action.href = bookingLink(selected, p, purpose.value.trim());
    }
    function valid(p) {
      let reason = '';
      if (!(p.end > p.start)) reason = t('请填写同一天内的起止时间，结束时间应晚于开始时间。','Choose an end time later than the start time on the same day.');
      else if (instant(day, p.start) <= Date.now()) reason = t('开始时间已过，请选择之后的时段。','That start time has passed. Choose a later time.');
      else if (!people.checkValidity()) reason = selected.max ? t('请填写 ','Enter ') + selected.min + '–' + selected.max + t(' 人。',' people.') : t('请填写有效的使用人数。','Enter a valid group size.');
      if (reason) {
        error.textContent = reason;
        error.hidden = false;
      }
      return !reason;
    }
    function refreshPlans() {
      plans = readPlans();
      scheduled = summarize(plans);
      $('.rm-jump span').textContent = plans.length;
      $('.rm-list').innerHTML = plans.map((p, i) => {
        const r = byId.get(p.room);
        return `<div class="rm-item">
          <span><strong>${r.title}</strong>${t(' · 图书馆 ',' · Library ')}${r.floor}</span>
          <span>${p.day} · ${range(p)}${r.type === 'open' ? '' : ' · ' + p.people + t(' 人',p.people === 1 ? ' person' : ' people')}</span>
          <div>
            <a href="${esc(bookingLink(r, p))}" target="${r.type === 'class' ? '_self' : '_blank'}" rel="noopener noreferrer">
              ${r.type === 'open' ? t('入座说明','Seating guide') : r.type === 'class' ? t('起草邮件','Draft email') : t('EMS 预约','Book in EMS')} ${icon('external', 14)}</a>
            <button type="button" data-ics="${i}">${icon('download', 15)}${t(' 导出日历',' Export calendar')}</button>
            <button type="button" data-remove="${i}">${t('移除','Remove')}</button>
          </div></div>`;
      }).join('') || t('<div class="rm-empty">暂无计划，选好房间和时间后即可保存。</div>','<div class="rm-empty">No plans yet. Choose a room and a time to save a plan.</div>');
    }
    function persist(next) {
      localStorage.setItem(storeKey(), JSON.stringify(next));
      window.dispatchEvent(new Event('dku-rooms114'));
      refreshPlans();showClash(draft());
    }
    function inaccessible() {
      Hub.toast(t('无法访问本机计划，请检查浏览器存储设置。','Unable to open your plans. Check browser storage settings.'));
    }
    $('.rm-save').onclick = () => {
      const p = draft();
      if (!valid(p)) return;
      try {
        const all = readPlans();
        const conflict = all.find(other => other.day === p.day && other.end > p.start && other.start < p.end);
        if (conflict) {
          error.textContent = t('与已有计划 ','This conflicts with your plan for ') + byId.get(conflict.room).title + t('（',' (') + range(conflict) + t('）时间冲突。',').');
          error.hidden = false;
          refreshPlans();
          return;
        }
        persist([...all, p]);
        Hub.toast(t('已保存到本机计划，尚未提交预约。','Plan saved locally. You still need to submit a booking request.'));
      } catch { inaccessible(); }
    };
    $('.rm-list').onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-ics')) return exportPlan(plans[button.dataset.ics]);
      const p = plans[button.dataset.remove];
      if (!confirm(t('从本机移除 ','Remove the plan for ') + byId.get(p.room).title + t(' 的计划？校方预约不受影响。',' from this browser? The university booking will stay unchanged.'))) return;
      try {
        persist(readPlans().filter(x => x.room !== p.room || x.day !== p.day || x.start !== p.start));
        update();
        Hub.toast(t('已移除本机计划。','Local plan removed.'));
      } catch { inaccessible(); }
    };
    $('.rm-jump').onclick = () => {
      try { refreshPlans(); } catch { inaccessible(); }
      $('.rm-plans').focus();
      $('.rm-plans').scrollIntoView({block:'start'});
    };
    action.onclick = e => {
      if (selected.type === 'class' && !valid(draft())) e.preventDefault();
    };
    $('.rm-calendar').onclick = e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.dataset.day) day = btn.dataset.day;
      else {
        const change = Number(btn.dataset.week);
        day = change ? shift(day, 7 * change) : today;
        week = change ? shift(week, 7 * change) : today;
      }
      calendar();
      if (btn.dataset.day) $('[data-day="' + day + '"]').focus({preventScroll: true});
    };
    $('.rm-directory').onclick = e => {
      const btn = e.target.closest('button');
      if (!btn || !btn.dataset) return;
      const {pg, filter: next, room: id} = btn.dataset;
      if (pg) page += Number(pg);
      else if (next) { filter = next; page = 0; }
      else if (id) { selected = byId.get(id); details(); }
      else return;
      directory();
      if (id) {
        $('[data-room="' + id + '"]').focus({preventScroll:true});
        if (window.matchMedia('(max-width: 900px)').matches) $('.rm-summary').scrollIntoView({block:'start'});
      } else if (pg) $('.rm-card').focus({preventScroll:true});
    };
    search.oninput = () => { page = 0; directory(); };
    function setDuration(length) {
      if (!start.value) return;
      duration = length;
      end.value = minutes(start) + length >= 1440 ? '' : time(minutes(start) + length);
      update();
      if (!end.value) {
        error.textContent = t('该时长跨天，请选择更早的开始时间。','This would run into the next day. Choose an earlier start.');
        error.hidden = false;
      }
    }
    $('.rm-duration').onclick = e => {
      const btn = e.target.closest('button');
      if (btn) setDuration(Number(btn.dataset.length));
    };
    start.oninput = () => start.value ? setDuration(duration) : update();
    end.oninput = () => {
      if (minutes(end) > minutes(start)) duration = minutes(end) - minutes(start);
      update();
    };
    // Editing a mail subject or party size cannot change a time overlap.
    function updateMessage(){
      error.hidden=true;
      action.href=bookingLink(selected,draft(),purpose.value.trim());
    }
    people.oninput = updateMessage;
    purpose.oninput = updateMessage;
    details();
    if(fromMeet){
      start.value=hour;setDuration(durationHint);
      Hub.toast(t('已填入时间，请确认人数并核对校方空闲情况。','Time filled in. Check your group size and campus availability.'));
    }
    calendar();
    directory();
    try { refreshPlans(); } catch { inaccessible(); }
    showClash(draft());
    if(params.get('plans')==='1'){
      $('.rm-jump').click();
      const which=plans.findIndex(p=>p.day===proposed&&String(p.start)===params.get('at')&&p.room===selected.id);
      const item=$('.rm-list').children[which];
      if(item){
        item.setAttribute('aria-current','true');item.tabIndex=-1;
        item.focus({preventScroll:true});item.scrollIntoView({block:'center'});
      }
    }
    Hub.agendaSummary114?.().then(summary=>{
      if(!root.isConnected)return;
      agenda=summary.items||[];showClash(draft());
    }).catch(()=>{});
  };
})();
