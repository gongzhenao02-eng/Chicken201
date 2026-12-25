(() => {
  'use strict';
  const { icon, esc, toast, api } = window.Hub;
  const templates = [
    ['活动预告', '时间、地点与报名方式', 'clock', '活动时间\n\n活动地点\n\n活动内容\n\n报名方式'],
    ['社团招新', '社团简介与招募安排', 'users', '关于我们\n\n招募对象\n\n报名方式\n\n截止时间'],
    ['安排调整', '原计划、新安排与原因', 'bell', '原安排\n\n新安排\n\n调整原因\n\n联系方式']
  ];
  const day = 86400000;
  const dateFormat = new Intl.DateTimeFormat('zh-CN', {
    year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit',
    hourCycle:'h23', timeZone:'Asia/Shanghai'
  });
  const date = value => value && Number.isFinite(Date.parse(value)) ? dateFormat.format(new Date(value)) : '';
  const iso = (offset = 0) => new Date(Date.now() + offset).toISOString();
  const uid = () => crypto.randomUUID?.() || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const n = Math.floor(Math.random() * 16);
    return (c === 'x' ? n : (n & 3) | 8).toString(16);
  });
  const button = (id, label, glyph, style = '') =>
    `<button type="button" data-action="${id}" class="nt-btn ${style}">${glyph ? icon(glyph,17) : ''}${label}</button>`;
  const tag = (label, style = '') => `<span class="nt-tag ${style}">${label}</span>`;
  const pinned = n => n.pin_until ? Date.parse(n.pin_until) > Date.now() : !!n.pinned;
  const source = n => n.local ? '仅本机' : n.category === 'CHANGE' ? '活动变更' : n.channel_name || '全校公告';
  const labels = n => [
    tag(esc(source(n)), n.local ? 'nt-local' : ''),
    pinned(n) ? tag(icon('pin',13) + '置顶','nt-pin') : '',
    n.important ? tag('重要','nt-hot') : '',
    n.needs_ack ? tag(n.confirmed ? '已确认' : '需确认', n.confirmed ? 'nt-local' : 'nt-hot') : '',
    n.demo ? tag('演示') : ''
  ].join('');
  const href = raw => {
    try {
      const url = new URL(raw);
      if (url.protocol === 'https:' && !url.username && !url.password) return url;
    } catch { /* Empty or invalid links are never rendered. */ }
    return null;
  };
  const illustration = `<svg class="nt-mail" viewBox="0 0 224 144" aria-hidden="true">
    <ellipse cx="112" cy="133" rx="71" ry="6" fill="#e9f1fe"/>
    <path d="M22 88C-1 24 91 29 165 51S186 111 175 112" fill="none" stroke="#99bbed" stroke-width="1.5" stroke-dasharray="4 5"/>
    <circle cx="111" cy="69" r="65" fill="#eef5ff"/>
    <path d="M50 63L107 24Q112 21 117 24L174 63V122Q174 130 166 130H58Q50 130 50 122Z" fill="#154cbf"/>
    <g transform="rotate(-8 113 72)">
      <rect x="66" y="28" width="92" height="84" rx="6" fill="#fff" stroke="#adc9fa"/>
      <path d="M81 46H110" stroke="#1759df" stroke-width="5" stroke-linecap="round"/>
      <path d="M81 60H139M81 70H124M81 80H132" stroke="#cbdcff" stroke-width="4" stroke-linecap="round"/>
    </g>
    <path d="M50 63L112 97L174 63V122Q174 130 166 130H58Q50 130 50 122Z" fill="#4d8af5"/>
    <path d="M52 128L107 92Q112 89 117 92L172 128Q170 130 166 130H58Q54 130 52 128Z" fill="#2463df"/>
    <circle cx="163" cy="36" r="17" fill="#07998b" stroke="#fff" stroke-width="4"/>
    <path d="M163 29V37M163 43V44" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M30 91V103M24 97H36M52 16V26M47 21H57" stroke="#4195f3" stroke-width="3" stroke-linecap="round"/>
    <circle cx="201" cy="77" r="4" fill="#20b1a5"/>
  </svg>`;

  // Account-local publications, browser drafts and server reads use different records.
  // Never cache a copy of a members-only server announcement.
  function storage(account) {
    const prefix = 'dku.hub.notices.v1.' + account + '.';
    const key = (kind,id) => prefix + kind + '.' + id;
    return {
      list(kind) {
        const records = [];
        try {
          for (const k of Object.keys(localStorage)) {
            if (!k.startsWith(key(kind,''))) continue;
            try {
              const item = JSON.parse(localStorage.getItem(k));
              if (kind === 'post' && (!item?.local || !item.fields?.title)) continue;
              if (item?.id && key(kind,item.id) === k) records.push(item);
            } catch { /* Ignore individual damaged records. */ }
          }
        } catch { /* Storage can be disabled in private windows. */ }
        return records.sort((a,b) => Date.parse(b.changed_at) - Date.parse(a.changed_at));
      },
      seen(n) {
        try { return JSON.parse(localStorage.getItem(key('seen',n.id)))?.revision === n.revision; }
        catch { return false; }
      },
      save(kind,item) {
        try {
          localStorage.setItem(key(kind,item.id), JSON.stringify(item));
          return true;
        } catch { return false; }
      },
      drop(kind,id) {
        try {
          localStorage.removeItem(key(kind,id));
          return true;
        } catch { return false; }
      }
    };
  }

  function article(n, alternate = false) {
    const f = n.fields;
    const title = alternate ? f.alternate_title : f.title;
    const summary = alternate ? f.alternate_summary : f.summary;
    const body = alternate ? f.alternate_body : f.body;
    const link = href(f.url);
    const schedule = [date(n.event_start), n.place, n.gate].filter(Boolean).join(' · ');
    const before = [date(n.old_start), n.old_place, n.old_gate].filter(Boolean).join(' · ');
    return `<article class="nt-article">
      <div class="nt-tags">${labels(n)}</div>
      <h2>${esc(title)}</h2>
      <div class="nt-meta">${esc(n.nickname || source(n))} · ${date(n.starts_at || n.changed_at)}
        ${n.expires_at ? ' · 有效至 ' + date(n.expires_at) : ''}</div>
      ${summary ? `<p class="nt-summary">${esc(summary)}</p>` : ''}
      <div class="nt-body">${esc(body || '')}</div>
      ${n.event_title ? `<section class="nt-event"><b>${esc(n.event_title)}</b>
        ${before ? `<p>原安排　${esc(before)}</p>` : ''}
        <p>${n.cancelled ? '活动已取消' : '活动安排　' + esc(schedule)}</p></section>` : ''}
      ${link ? `<a class="nt-link" href="${esc(link.href)}" target="_blank" rel="noopener noreferrer">查看相关链接 · ${esc(link.host)} ${icon('arrowRight',16)}</a>` : ''}
    </article>`;
  }

  window.Hub.pages.notices = async (root, params) => {
    const { me } = window.Hub;
    const user = me?.id || 0;
    const developer = me?.role === 'DEVELOPER';
    const canPublish = user && (developer || me.profile?.organizes);
    const store = storage(user || 'guest');
    const page = document.createElement('div');
    page.className = 'nt-page';
    root.replaceChildren(page);
    page.innerHTML = '<p role="status">正在打开公告栏…</p>';
    const find = sel => page.querySelector(sel);
    const on = (action, fn) => {
      const el = find(`[data-action="${action}"]`);
      if (el) el.onclick = fn;
    };
    const back = (label='公告栏') => button('back', '返回' + label, 'arrowLeft', 'nt-text');
    const warning = msg => `<div class="nt-warning" role="alert">${esc(msg)}</div>`;
    const section = (title, subtitle, buttons) => `<header class="nt-heading">
      <div><h1>${title}</h1><p>${subtitle}</p></div>
      <div class="nt-actions">${buttons}</div>
    </header>`;
    const targets = new Map([['local','仅本机']]);
    let notices = [], offset = 0, more = false, online = false, channelError = false;
    let tab = 'local', filter = 'all', keyword = '';
    const [board, channels, session] = await Promise.allSettled([
      me ? api('notices') : Promise.resolve(null),
      canPublish ? api('channels') : Promise.resolve([]),
      me ? api('me') : Promise.resolve(null)
    ]);
    if (!page.isConnected) return;
    if (session.value && session.value.id !== user) {
      page.innerHTML = warning('登录状态已改变，请重新加载页面。') + button('reload','重新加载','refresh');
      on('reload',() => location.reload());
      return;
    }
    if (Array.isArray(board.value)) {
      online = true;
      notices = board.value;
      offset = notices.length;
      more = offset === 40;
      tab = 'campus';
      if (canPublish && developer) targets.set('platform','全校公开');
      if (canPublish && Array.isArray(channels.value)) {
        for (const c of channels.value) {
          if (!c.archived && (developer || c.owner_id === user)) targets.set(String(c.id), c.name + ' · 仅频道成员');
        }
      } else if (canPublish) channelError = true;
    }
    const localOnly = me && !online ? '暂时无法读取校园公告，请刷新重试。现在发布的公告仅保存在本机。'
      : !online ? '公告仅保存在当前浏览器。'
      : !user ? '游客可读公开公告，发布内容仅存本机。'
      : channelError ? '频道列表读取失败，请刷新页面后重试。'
      : !canPublish ? '当前账号可以发布本机公告。校园公告由平台或频道负责人发布。'
      : '仅本机的公告不会同步。发布到校园前，请核对可见范围。';
    const desk = online && (canPublish || !user)
      ? `<a class="nt-link" href="/#desk">${user ? '到工作台管理公告' : '前往在线校园登录'} ${icon('arrowRight',15)}</a>`
      : '';
    const markGuest = n => user ? n : {...n,seen:store.seen(n)};
    const list = () => {
      const items = tab === 'local' ? store.list('post') : notices.map(markGuest);
      return items.sort((a,b) => Number(pinned(b)) - Number(pinned(a)));
    };
    const noSave = '本机存储不可用或空间不足，请先复制内容再离开。';
    async function sameAccount() {
      if ((await api('me')).id !== user) throw Error('登录状态已改变，请刷新页面。');
    }
    function dashboard() {
      if (location.hash === '#notices?compose=1') history.replaceState(history.state,'','#notices');
      const drafts = store.list('draft');
      page.innerHTML = section('公告栏', '查看校园动态、社团通知与活动变更。',
        button('drafts', '草稿箱' + (drafts.length ? ' · ' + drafts.length : ''), 'file') +
        button('compose','发布公告','plus','nt-primary')) +
        `<div class="nt-grid">
          <section class="nt-panel nt-board">
            <div class="nt-tools">
              <div class="nt-switch">
                ${online ? button('campus','校园公告') + button('local','仅本机') : tag('仅本机','nt-local')}
              </div>
              <label class="nt-search">${icon('search',18)}
                <input aria-label="搜索公告" type="search" placeholder="${tab === 'campus' && more ? '搜索已加载的公告' : '搜索公告'}" maxlength="120" value="${esc(keyword)}">
              </label>
            </div>
            <div class="nt-tabs"></div>
            <div class="nt-list" aria-live="polite"></div>
          </section>
          <aside class="nt-aside">
            <section class="nt-panel nt-templates">
              <div class="nt-banner"><div><h2>从模板开始</h2><p>选择场景，快速起草公告</p></div>
                <svg viewBox="0 0 118 90" aria-hidden="true">
                  <path d="M0 86C14 42 69 79 39 83S20 62 62 50" stroke="#8ce2de" stroke-width="1.8" stroke-dasharray="4 4" fill="none"/>
                  <path d="M14 32L109 8L62 48Z" fill="#d5ebff"/>
                  <path d="M62 48L109 8L71 76Z" fill="#5897ff"/>
                  <path d="M69 56L109 8L104 75Z" fill="#fff"/>
                  <path d="M71 76L69 56L82 63Z" fill="#85ddd9"/>
                </svg>
              </div>
              ${templates.map(([name, hint, glyph],i) => `<button class="nt-template" data-action="template${i}">
                <span class="nt-symbol">${icon(glyph,19)}</span><span><b>${name}</b><small>${hint}</small></span>${icon('arrowRight',16)}
              </button>`).join('')}
            </section>
            <div class="nt-guidance"><b>${icon('eye',17)} 发布范围</b><p>${localOnly}</p>${desk}</div>
          </aside>
        </div>`;
      on('compose', () => editor());
      on('drafts', draftBox);
      templates.forEach((template,i) => on('template'+i, () => editor({body:template[3]})));
      for (const scope of ['campus','local']) {
        on(scope, () => {
          tab = scope;
          keyword = '';
          filter = 'all';
          dashboard();
        });
      }
      if (online) find(`[data-action="${tab}"]`).setAttribute('aria-pressed','true');
      find('.nt-search input').oninput = e => { keyword = e.target.value; rows(); };
      rows();
    }
    function rows() {
      const all = list();
      const q = keyword.toLowerCase().trim();
      const results = all.filter(n => (filter === 'all' || (filter === 'pin' ? pinned(n) : !n.seen))
        && (!q || [source(n), n.nickname, n.fields.title, n.fields.summary, n.fields.body, n.fields.alternate_title,
          n.fields.alternate_body].join(' ').toLowerCase().includes(q)));
      const filters = [['all','全部'],['unread','未读'],['pin','置顶']];
      find('.nt-tabs').innerHTML = filters.map(([key,label]) =>
        `<button data-action="${key}" aria-pressed="${key === filter}">${label}</button>`).join('') +
        `<span>${results.length} 条${tab === 'campus' && more ? ' · 已加载' : ''}</span>`;
      for (const [key] of filters) on(key, () => { filter = key; rows(); find(`[data-action="${key}"]`).focus(); });
      const empty = q || filter !== 'all';
      find('.nt-list').innerHTML = (results.length ? results.map((n,i) => `
        <button type="button" class="nt-item" data-action="open${i}">
          <span class="nt-tags">${labels(n)}</span>
          <strong>${!n.seen ? '<span class="nt-dot" aria-label="未读"></span>' : ''}${esc(n.fields.title)}</strong>
          <span class="nt-excerpt">${esc(n.fields.summary || n.fields.body || '')}</span>
          <span class="nt-meta">${esc(n.nickname || source(n))} · ${date(n.starts_at || n.changed_at)}</span>
        </button>`).join('') : `
        <div class="nt-empty">${illustration}
          <h2>${empty ? '暂无符合条件的公告' : tab === 'local' ? '还没有本机公告' : '暂无校园公告'}</h2>
          <p>${empty ? '换个关键词或清除筛选条件。' : tab === 'local' ? '本机公告仅保存在此浏览器，不会同步到校园。' : '新的校园公告会显示在这里。'}</p>
          ${empty ? button('clear','清除筛选') : button('first','起草公告','plus','nt-soft')}
        </div>`) + (more && tab === 'campus' ? `<div class="nt-more">${button('more','加载更多公告')}</div>` : '');
      results.forEach((n,i) => on('open'+i, () => detail(n)));
      on('first', () => editor());
      on('clear', () => { filter = 'all'; keyword = ''; dashboard(); });
      on('more', async e => {
        const b = e.currentTarget;
        b.disabled = true;
        try {
          await sameAccount();
          const next = await api('notices?offset=' + offset);
          offset += next.length;
          more = next.length === 40;
          notices = [...new Map(notices.concat(next).map(n => [n.id,n])).values()];
          if (b.isConnected) rows();
        } catch (err) { b.disabled = false; toast(err.message); }
      });
    }

    function remove(kind, id, after) {
      if (!window.confirm(kind === 'post' ? '删除这条本机公告？' : '删除这份本机草稿？')) return;
      if (store.drop(kind,id)) after();
      else toast(noSave);
    }

    async function detail(item) {
      window.scrollTo(0,0);
      const panel = document.createElement('div');
      page.innerHTML = back();
      page.append(panel);
      on('back', dashboard);
      let n = item, alternate = false;
      const update = async patch => {
        if (n.local) {
          if (!store.save('post',{...n,...patch})) throw Error(noSave);
        } else if (user) {
          await sameAccount();
          const path = 'notices/' + encodeURIComponent(n.id) + '/read';
          await api(path,'PUT',{version:n.revision, ...patch});
        } else if (!(patch.seen ? store.save('seen',{id:n.id,revision:n.revision}) : store.drop('seen',n.id))) {
          throw Error(noSave);
        }
        if (patch.confirm) n.confirmed = true;
        else n.seen = patch.seen;
        if (!n.local) notices = notices.map(row => row.id === n.id ? n : row);
      };
      function render() {
        panel.innerHTML = `<div class="nt-panel nt-reader">${article(n,alternate)}
          <footer class="nt-actions">
            ${n.fields.alternate_title && n.fields.alternate_body ? button('language',alternate ? '查看原文' : '查看译文') : ''}
            ${n.local ? button('delete','删除本机公告',null,'nt-delete') : ''}
            ${button('read', n.seen ? '标为未读' : '标为已读', n.seen ? 'bell' : 'check')}
            ${n.needs_ack && !n.confirmed && user ? button('ack','确认收到','check','nt-primary') : ''}
          </footer></div>`;
        on('delete', () => remove('post',n.id,dashboard));
        on('language', () => { alternate = !alternate; render(); });
        for (const action of ['read','ack']) on(action, async () => {
          panel.querySelectorAll('button').forEach(b => { b.disabled = true; });
          try { await update(action === 'read' ? {seen:!n.seen} : {confirm:true}); }
          catch (err) { toast(err.message); }
          render();
        });
      }
      if (!item.local) {
        panel.innerHTML = '<p role="status">正在读取公告…</p>';
        try {
          await sameAccount();
          const current = await api('notices/' + encodeURIComponent(item.id));
          if (!panel.isConnected) return;
          n = markGuest(current);
        } catch (err) { panel.innerHTML = warning(err.message); return; }
      }
      if (!n.seen) {
        try { await update({seen:true}); }
        catch (err) { toast(err.message); }
      }
      render();
    }

    function draftBox() {
      window.scrollTo(0,0);
      const drafts = store.list('draft');
      page.innerHTML = back() + section('草稿箱', '草稿仅保存在此浏览器，发布前可以修改可见范围。',
        button('new','写公告','plus','nt-primary')) + `<section class="nt-panel">
        ${drafts.map((d,i) => `<div class="nt-draft">
          <button type="button" class="nt-item" data-action="edit${i}">
            <strong>${esc(d.title || '未命名草稿')}</strong>
            <span class="nt-excerpt">${esc(d.summary || d.body || '暂无正文')}</span>
            <span class="nt-meta">${date(d.changed_at)} · 计划发布到 ${esc(targets.get(d.scope) || '原范围不可用')}</span>
          </button>
          ${button('remove'+i,'删除',null,'nt-delete')}
        </div>`).join('') || `<div class="nt-empty">${illustration}<h2>暂无草稿</h2><p>起草公告时，内容会自动保存在这里。</p></div>`}
      </section>`;
      on('back',dashboard);
      on('new',() => editor());
      drafts.forEach((d,i) => {
        on('edit'+i,() => editor(d));
        on('remove'+i,() => remove('draft',d.id,draftBox));
      });
    }

    function editor(draft = {}) {
      window.scrollTo(0,0);
      const d = {id:uid(),scope:'local',title:'',body:'',summary:'',url:'',...draft};
      const validTarget = targets.has(d.scope);
      const field = (name,label,length,placeholder,lines) => {
        const attrs = `name="${name}" maxlength="${length}" placeholder="${placeholder}" ${['title','body'].includes(name) ? 'required' : ''}`;
        return `<label class="nt-field"><span>${label}<small id="nt-${name}"></small></span>
          ${lines ? `<textarea ${attrs} rows="${lines}">${esc(d[name])}</textarea>`
            : `<input ${attrs} value="${esc(d[name])}" type="${name === 'url' ? 'url' : 'text'}">`}</label>`;
      };
      const option = (key,label) => `<label class="nt-flag"><input type="checkbox" name="${key}" ${d[key] ? 'checked' : ''}>${label}</label>`;
      page.innerHTML = back() + section('发布公告','先预览，再发布。草稿仅保存在本机。',button('drafts','草稿箱','file')) +
        `<form class="nt-grid">
          <section class="nt-panel nt-fields">
            ${field('title','公告标题',120,'用一句话概括公告内容')}
            ${field('summary','摘要（选填）',300,'列表中优先显示摘要',2)}
            <div class="nt-insert">插入模板
              ${templates.map(([name],i) => button('insert'+i,name)).join('')}
            </div>
            ${field('body','正文',8000,'写下详细安排、参与方式与联系方式…',9)}
            ${field('url','相关链接（选填）',1000,'https://')}
          </section>
          <aside class="nt-aside">
            <div class="nt-panel nt-options">
              <h2>发布设置</h2>
              <label class="nt-field"><span>可见范围</span><select name="scope" required>
                ${validTarget ? '' : '<option value="" selected disabled>原范围不可用，请重新选择</option>'}
                ${[...targets].map(([id,label]) => `<option value="${esc(id)}" ${d.scope === id ? 'selected' : ''}>${esc(label)}</option>`).join('')}
              </select></label>
              <p class="nt-note"></p>
              ${option('pin','置顶 7 天')}${option('important','标为重要')}${option('needs_ack','要求读者确认收到')}
              <div class="nt-save" role="status"></div>
              <div class="nt-actions">
                ${button('save','保存草稿')}
                <button class="nt-btn nt-primary" type="submit">${icon('eye',17)}预览公告</button>
              </div>
            </div>
          </aside>
        </form>`;
      const form = find('form'), fields = form.elements;
      templates.forEach(([, , , text], i) => on('insert'+i, () => {
        const body = fields.body.value.trim();
        const custom = body && !templates.some(t => t[3] === body);
        const next = custom ? fields.body.value + '\n\n' + text : text;
        if (next.length > fields.body.maxLength) return toast('加入模板后将超过正文长度限制。');
        fields.body.value = next;
        fields.body.dispatchEvent(new Event('input',{bubbles:true}));
        fields.body.focus();
        const start = next.length - text.length + text.indexOf('\n') + 1;
        fields.body.setSelectionRange(start,start);
      }));
      function status() {
        const scope = fields.scope.value;
        find('.nt-note').textContent = scope === 'local' ? localOnly :
          !scope ? '原可见范围已不可用，草稿暂不会发布。' :
          scope === 'platform' ? '所有访问者均可阅读，包括未登录的游客。' : '仅所选频道的成员和平台开发者可以阅读。';
        fields.needs_ack.parentElement.hidden = !scope || scope === 'local';
        for (const key of ['title','summary','body','url']) {
          find('#nt-'+key).textContent = fields[key].value.length + ' / ' + fields[key].maxLength;
        }
      }
      function save() {
        for (const key of ['title','summary','body','url']) d[key] = fields[key].value;
        for (const key of ['pin','important','needs_ack']) d[key] = fields[key].checked;
        if (fields.scope.value) d.scope = fields.scope.value;
        d.changed_at = iso();
        const ok = store.save('draft',d);
        find('.nt-save').textContent = ok ? '草稿已保存在本机' : noSave;
        return ok;
      }
      form.oninput = e => {
        e.target.setCustomValidity('');
        // Changed content gets a new publication token. Retrying an unchanged request does not.
        delete d.clientId;
        status();
        save();
      };
      form.onsubmit = e => {
        e.preventDefault();
        const invalid = ['title','body'].find(key => !fields[key].value.trim());
        if (invalid) fields[invalid].setCustomValidity('请填写' + (invalid === 'title' ? '公告标题' : '正文'));
        if (fields.url.value.trim() && !href(fields.url.value)) fields.url.setCustomValidity('请填写不含账号信息的 HTTPS 链接。');
        if (templates.some(t => t[3] === fields.body.value.trim())) fields.body.setCustomValidity('请先填写模板内容。');
        if (!form.reportValidity() || !targets.has(fields.scope.value)) return;
        d.clientId ||= uid();
        save();
        preview(d);
      };
      on('save',() => { if (save()) toast('草稿已保存在本机'); });
      on('back',dashboard);
      on('drafts',draftBox);
      status();
      if (!draft.id && draft.body) save();
      if (draft.id) find('.nt-save').textContent = store.list('draft').some(item => item.id === draft.id) ? '本机草稿' : noSave;
      fields.title.focus({preventScroll:true});
    }

    function preview(d) {
      window.scrollTo(0,0);
      const local = d.scope === 'local';
      const audience = targets.get(d.scope);
      const fields = {title:d.title.trim(),summary:d.summary.trim(),body:d.body.trim(),url:d.url.trim()};
      const options = {important:d.important, pin_until:d.pin ? iso(7*day) : null, needs_ack:!local && d.needs_ack};
      const item = {
        ...options, fields, id:d.id, local, channel_name:audience,
        nickname:me?.profile?.nickname || '我', changed_at:iso(), seen:true
      };
      page.innerHTML = button('edit','继续编辑','arrowLeft','nt-text') +
        `<div class="nt-panel nt-reader">
          <div class="nt-preview">发布预览 · 尚未发布</div>
          ${article(item)}
          <footer><p>可见范围　<b>${esc(audience)}</b>${d.pin ? ' · 置顶 7 天' : ''}</p>
            <div class="nt-error" role="alert"></div>
            <div class="nt-actions">${button('publish',local ? '发布到本机' : '确认发布','send','nt-primary')}</div>
          </footer>
        </div>`;
      on('edit',() => editor(d));
      on('publish',async () => {
        const buttons = page.querySelectorAll('button');
        buttons.forEach(b => { b.disabled = true; });
        const error = find('.nt-error');
        error.textContent = '';
        try {
          if (local) {
            item.changed_at = iso();
            if (d.pin) item.pin_until = iso(7*day);
            if (!store.save('post',item)) throw Error(noSave);
          } else {
            await sameAccount();
            const published = await api('desk/notices','POST',{
              ...fields, ...options, stage:'PUBLISHED', clientId:d.clientId,
              channel_id:d.scope === 'platform' ? null : Number(d.scope)
            });
            if (!published?.id || published.state !== 'PUBLISHED') throw Error('发布结果未确认，请检查公告栏。');
            notices = [published,...notices.filter(n => n.id !== published.id)];
          }
          const removed = store.drop('draft',d.id);
          if (!page.isConnected) return;
          tab = local ? 'local' : 'campus';
          filter = 'all';
          keyword = '';
          dashboard();
          window.scrollTo(0,0);
          toast((local ? '已发布，仅本机可见' : '已发布 · ' + audience) + (removed ? '' : '，请手动移除本机草稿'));
        } catch (err) {
          error.textContent = err.message || '暂时无法发布，请重试。';
          buttons.forEach(b => { b.disabled = false; });
        }
      });
    }

    if (params.get('compose') === '1') editor();
    else dashboard();
  };
})();
