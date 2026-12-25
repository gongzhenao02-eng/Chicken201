(() => {
  'use strict';
  const Hub = window.Hub;
  const { icon, esc } = Hub;
  const GUIDE = 'https://library.dukekunshan.edu.cn/library-spaces/';
  const EMS = 'https://dukekunshan.emscloudservice.com/web/BrowseForSpace.aspx';
  const MAIL = 'space-reservation@dukekunshan.edu.cn';
  const STORE = 'dku.hub.roomPlans.v1';
  const types = { all: '全部', class: '教室', study: '研讨室', team: '团队室', open: '自习区' };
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
    { id: 'lib-open-tables', title: '开放自习区', type: 'open', floor: '3F / 4F' },
    room(1125, 'study', 2, 4),
    ...[2103,2109,2111,2117,2119,3002,3003,3004,3007,3101,3102,3106,3107,4101,4113].map(n => room(n, 'study', 2, 3)),
    ...[3105,3111,3112,4112].map(n => room(n, 'study', 4, 6)), room(4110, 'team', 1, 12)
  ];
  Hub.data.rooms = rooms.map(r => ({...r, name: r.title + (r.type === 'open' ? '' : ' ' + types[r.type])}));
  const byId = new Map(rooms.map(r => [r.id, r]));
  const capacity = r => r.type === 'class' ? '邮件申请' : r.type === 'open' ? '现场入座'
    : r.type === 'team' ? '12 人' : r.min + '–' + r.max + ' 人';
  const pad = n => String(n).padStart(2, '0');
  const shift = (day, n) => new Date(Date.parse(day) + n * 86400000).toISOString().slice(0, 10);
  const campusNow = () => new Date(Date.now() + 8 * 3600000).toISOString();
  const dayName = day => '周' + '日一二三四五六'[new Date(day).getUTCDay()];
  const md = day => Number(day.slice(5, 7)) + ' 月 ' + Number(day.slice(-2)) + ' 日';
  const time = minutes => pad(Math.floor(minutes / 60)) + ':' + pad(minutes % 60);
  const instant = (day, minutes) => Date.parse(day + 'T00:00:00+08:00') + minutes * 60000;
  const range = p => time(p.start) + ' – ' + time(p.end);
  const pageSize = 6;

  function readPlans() {
    const plans = JSON.parse(localStorage.getItem(STORE) || '[]');
    if (!Array.isArray(plans) || !plans.every(p => p && byId.has(p.room) &&
      typeof p.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(p.day) && shift(p.day, 0) === p.day &&
      Number.isInteger(p.start) && Number.isInteger(p.end) && p.start >= 0 && p.end <= 1440 && p.start < p.end &&
      Number.isSafeInteger(p.people) && p.people > 0)) throw new Error('Invalid plans');
    return plans.sort((a, b) => a.day.localeCompare(b.day) || a.start - b.start);
  }
  function bookingLink(r, p, purpose = '') {
    if (r.type === 'open') return GUIDE;
    if (r.type !== 'class') return EMS;
    const subject = '教室预约申请 · ' + r.title + ' · ' + p.day;
    const body = ['您好，', '', '想申请使用图书馆教室 ' + r.title + '。', '日期：' + p.day,
      '时间：' + range(p) + '（北京时间）', '预计人数：' + p.people, '用途：' + purpose, '',
      '请问该时段能否安排？谢谢！'].join('\r\n');
    return 'mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  function exportPlan(p) {
    const r = byId.get(p.room);
    const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const key = p.room + '-' + p.day + '-' + p.start;
    const content = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DKU Online//Room Plan//ZH', 'BEGIN:VEVENT',
      'UID:' + key + '@dku-online.local', 'DTSTAMP:' + stamp(Date.now()),
      'DTSTART:' + stamp(instant(p.day, p.start)), 'DTEND:' + stamp(instant(p.day, p.end)),
      'SUMMARY:学习计划 · ' + r.title, 'LOCATION:图书馆 ' + r.floor + ' ' + r.title,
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
    let week = today;
    let selected = byId.get((params.get('id') || '').replace(/^study:/, '')) || rooms[0];
    let filter = 'all', page = Math.floor(rooms.indexOf(selected) / pageSize);
    let plans = [];
    let duration = 60;
    root.innerHTML = `
      <div class="rm-page">
        <header class="rm-header">
          <div><h1>教室预约</h1><p>挑选学习空间，安排你的到访时间。</p></div>
          <button class="rm-action rm-jump" type="button">${icon('calendar', 18)} 我的计划 <span>0</span></button>
        </header>
        <div class="rm-layout">
          <div class="rm-pick">
            <section class="rm-panel rm-calendar" aria-label="选择日期">
              <div class="rm-between">
                <h2>${icon('calendar', 19)} <span></span></h2>
                <div class="rm-controls">
                  <button type="button" data-week="0">今天</button>
                  <button type="button" data-week="-1" aria-label="上一周">${icon('chevron-left', 17)}</button>
                  <button type="button" data-week="1" aria-label="下一周">${icon('chevron-right', 17)}</button>
                </div>
              </div>
              <div class="rm-days"></div>
            </section>
            <section class="rm-panel rm-directory" aria-label="选择空间">
              <div class="rm-between">
                <h2>选择空间 <span class="rm-total"></span></h2>
                <label class="rm-search">${icon('search', 17)}<input type="search" placeholder="搜索房间号" aria-label="搜索房间号"></label>
              </div>
              <div class="rm-tabs">${Object.entries(types).map(([k, label]) =>
                `<button type="button" data-filter="${k}">${label}</button>`).join('')}</div>
              <div class="rm-cards"></div>
              <div class="rm-controls rm-pager"></div>
            </section>
          </div>
          <aside class="rm-panel rm-summary" aria-label="预约详情">
            <div class="rm-photo">
              <img src="${esc(Hub.asset('library'))}" alt="">
              <div aria-live="polite"></div>
            </div>
            <div class="rm-fields">
              <div class="rm-between"><h2>使用时间</h2><span class="rm-date"></span></div>
              <div class="rm-times">
                <label>开始时间<input type="time" required class="rm-start" value="${pad(day === today ? nextHour : 9)}:00"></label>
                <label>结束时间<input type="time" required class="rm-end" value="${pad(day === today ? nextHour + 1 : 10)}:00"></label>
              </div>
              <div class="rm-duration">${[30,60,90,120].map(n =>
                `<button type="button" data-length="${n}">${n} 分钟</button>`).join('')}</div>
              <label class="rm-people">使用人数<input type="number" step="1" min="1" required inputmode="numeric"></label>
              <label class="rm-purpose">申请用途<input maxlength="80" placeholder="选填，仅用于本次邮件"></label>
              <p class="rm-error" role="alert" hidden></p>
              <div class="rm-help"></div>
              <a class="rm-action rm-primary"></a>
              <button type="button" class="rm-action rm-save">${icon('plus', 18)} 保存到我的计划</button>
              <a class="rm-guide" href="${GUIDE}" target="_blank" rel="noopener noreferrer">图书馆预约指南 ${icon('external', 14)}</a>
            </div>
          </aside>
        </div>
        <section class="rm-panel rm-plans" tabindex="-1">
          <h2>我的计划</h2>
          <p>计划仅保存在本机，保存或移除不会改变校方的预约记录。时间均为北京时间。</p>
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
      $('.rm-calendar h2 span').textContent = day.slice(0, 4) + ' 年 ' + Number(day.slice(5, 7)) + ' 月';
      $('[data-week="-1"]').disabled = week <= today;
      $('.rm-days').innerHTML = Array.from({length: 7}, (_, i) => {
        const d = shift(week, i);
        return `<button type="button" data-day="${d}" aria-pressed="${d === day}" aria-label="${md(d)} ${dayName(d)}">
          <span>${d === today ? '今天' : dayName(d)}</span><b>${d.slice(-2)}</b></button>`;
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
          <span><strong>${r.title}</strong><small>图书馆 · ${r.floor}</small></span>
          <span class="rm-cardtype">${types[r.type]}<small>${capacity(r)}</small></span>
        </button>`).join('') || '<p class="rm-empty">没有匹配的空间，请更换类别或房间号。</p>';
      $('.rm-pager').innerHTML = pages <= 1 ? '' : `
        <button type="button" data-pg="-1" aria-label="上一页" ${page === 0 ? 'disabled' : ''}>${icon('chevron-left', 16)}</button>
        <span>${page + 1} / ${pages}</span>
        <button type="button" data-pg="1" aria-label="下一页" ${page === pages - 1 ? 'disabled' : ''}>${icon('chevron-right', 16)}</button>`;
    }
    function details() {
      const r = selected;
      $('.rm-photo div').innerHTML = `<span>图书馆 · ${r.floor}</span><h2>${r.title} ${r.type !== 'open' ? '<small>' + types[r.type] + '</small>' : ''}</h2>`;
      $('.rm-people').hidden = r.type === 'open';
      $('.rm-purpose').hidden = r.type !== 'class';
      people.min = r.min || 1;
      people.max = r.max || '';
      people.value = r.min || 1;
      const [label, hint] = r.type === 'class'
        ? ['起草预约邮件', '收件人 ' + MAIL + '<br>请在邮箱中确认并发送，以校方回复为准。']
        : r.type === 'open'
        ? ['查看入座说明', '开放座位先到先得，请留意座位上的预约标志。']
        : ['前往 EMS 预约', '图书馆研讨室和团队室可预约未来 7 天，每次最多 3 小时。请在 EMS 中确认空位并提交。'];
      $('.rm-help').innerHTML = hint;
      action.innerHTML = label + ' ' + icon('external', 17);
      action.target = r.type === 'class' ? '_self' : '_blank';
      action.rel = 'noopener noreferrer';
      update();
    }
    function update() {
      const p = draft();
      error.hidden = true;
      view.querySelectorAll('[data-length]').forEach(el => el.setAttribute('aria-pressed', Number(el.dataset.length) === p.end - p.start));
      action.href = bookingLink(selected, p, purpose.value.trim());
    }
    function valid(p) {
      let reason = '';
      if (!(p.end > p.start)) reason = '请填写同一天内的起止时间，结束时间应晚于开始时间。';
      else if (instant(day, p.start) <= Date.now()) reason = '开始时间已过，请选择之后的时段。';
      else if (!people.checkValidity()) reason = selected.max ? '请填写 ' + selected.min + '–' + selected.max + ' 人。' : '请填写有效的使用人数。';
      if (reason) {
        error.textContent = reason;
        error.hidden = false;
      }
      return !reason;
    }
    function refreshPlans() {
      plans = readPlans();
      $('.rm-jump span').textContent = plans.length;
      $('.rm-list').innerHTML = plans.map((p, i) => {
        const r = byId.get(p.room);
        return `<div class="rm-item">
          <span><strong>${r.title}</strong> · 图书馆 ${r.floor}</span>
          <span>${p.day} · ${range(p)}${r.type === 'open' ? '' : ' · ' + p.people + ' 人'}</span>
          <div>
            <a href="${esc(bookingLink(r, p))}" target="${r.type === 'class' ? '_self' : '_blank'}" rel="noopener noreferrer">
              ${r.type === 'open' ? '入座说明' : r.type === 'class' ? '起草邮件' : 'EMS 预约'} ${icon('external', 14)}</a>
            <button type="button" data-ics="${i}">${icon('download', 15)} 导出日历</button>
            <button type="button" data-remove="${i}">移除</button>
          </div></div>`;
      }).join('') || '<div class="rm-empty">暂无计划，选好房间和时间后即可保存。</div>';
    }
    function persist(next) {
      localStorage.setItem(STORE, JSON.stringify(next));
      refreshPlans();
    }
    function inaccessible() {
      Hub.toast('无法访问本机计划，请检查浏览器存储设置。');
    }
    $('.rm-save').onclick = () => {
      const p = draft();
      if (!valid(p)) return;
      try {
        const all = readPlans();
        const conflict = all.find(other => other.day === p.day && other.end > p.start && other.start < p.end);
        if (conflict) {
          error.textContent = '与已有计划 ' + byId.get(conflict.room).title + '（' + range(conflict) + '）时间冲突。';
          error.hidden = false;
          refreshPlans();
          return;
        }
        persist([...all, p]);
        Hub.toast('已保存到本机计划，尚未提交预约。');
      } catch { inaccessible(); }
    };
    $('.rm-list').onclick = e => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-ics')) return exportPlan(plans[button.dataset.ics]);
      const p = plans[button.dataset.remove];
      if (!confirm('从本机移除 ' + byId.get(p.room).title + ' 的计划？校方预约不受影响。')) return;
      try {
        persist(readPlans().filter(x => x.room !== p.room || x.day !== p.day || x.start !== p.start));
        update();
        Hub.toast('已移除本机计划。');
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
        error.textContent = '该时长跨天，请选择更早的开始时间。';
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
    people.oninput = update;
    purpose.oninput = update;
    details();
    calendar();
    directory();
    try { refreshPlans(); } catch { inaccessible(); }
  };
})();
