// One shared discussion thread for the calendar hub, journal, search and map.
// The standalone edition can prepare text but never simulates a community.
window.Hub.initialize.exchange115=()=>{
  'use strict';
  const H=window.Hub,{t,en,icon,esc,api,link,toast,go}=H;
  const $=(n,q)=>n.querySelector(q),owner=()=>H.me?.id||0;
  const topics=H.topics115;
  const topic=k=>topics.find(x=>x[0]===k)||topics[0];
  const stamp=new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const when=v=>Number.isFinite(Date.parse(v))?stamp.format(new Date(v)):'';
  const places=()=>H.mapDirectory114.filter(x=>x[0].startsWith('place:'));
  const place=id=>places().find(x=>x[0]===id)?.[en?2:1]||'';
  const options=(rows,key)=>rows.map(([k,label])=>'<option value="'+esc(k)+'" '+(String(k)===String(key)?'selected':'')+'>'+esc(label)+'</option>').join('');
  const validId=n=>/^\d{1,16}$/.test(String(n))&&Number.isSafeInteger(Number(n))&&Number(n)>0;
  const address=id=>link('commons',{id});
  const map=id=>place(id)?'<a class="ex-loc" href="'+esc(link('atlas',{to:id}))+'">'+icon('map-pin',15)+esc(place(id))+'</a>':'';
  const button=(key,name,style='',id='')=>'<button type="button" data-ex="'+key+'" data-id="'+esc(id)+'" class="ex-btn '+style+'">'+name+'</button>';
  const change=()=>window.dispatchEvent(new Event('dku-exchange115'));
  const fail=e=>e.status===409?t('状态已变化，请刷新后核对。','Something changed. Refresh and check again.'):
    e.status===401?t('请重新登录。','Please sign in again.'):e.status===403?t('当前账号没有此操作权限，请核对频道成员状态。','Check your channel membership and permissions.'):
    e.status===404?t('内容已撤回或你没有访问权限。','This post was withdrawn or is unavailable to you.'):
    e.status===429?t('操作较频繁，请稍后再试。','Please wait before trying again.'):
    t('请求未完成，请检查连接、登录状态和填写内容。','Request incomplete. Check the connection, your session and the form.');
  async function session(id){
    if(!H.me||owner()!==id||(await api('me')).id!==id)throw Object.assign(Error('Session changed'),{status:409,identity:true});
  }
  const asText=arr=>arr.filter(Boolean).join('\n');
  function uuid(){
    if(crypto.randomUUID)return crypto.randomUUID();
    const a=crypto.getRandomValues(new Uint8Array(16));a[6]=a[6]&15|64;a[8]=a[8]&63|128;
    return [...a].map((b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('');
  }
  H.pages.commons=async(root,params)=>{
    const user=owner(),live=!!H.me;
    const id=validId(params.get('id'))?Number(params.get('id')):0;
    const itemGroup=['ITEMS',t('失物与招领','Lost & found')];
    const pick=topics.some(x=>x[0]===params.get('topic'))||params.get('topic')==='ITEMS'?params.get('topic'):'';
    const at=place(params.get('place'))?params.get('place'):'';
    const draftKey='dku.exchange115.'+(user||'guest');
    const tabs=[['open',t('待解决','Open')],['solved',t('已解决','Resolved')],['mine',t('我发布的','My posts')],['saved',t('已收藏','Saved')]];
    const view=tabs.some(x=>x[0]===params.get('view'))?params.get('view'):'open';
    const status=(msg,bad=false)=>{const s=$(root,'.ex-status');if(s){s.textContent=msg;s.classList.toggle('bad',bad);}};
    const action=(key,fn)=>{const b=$(root,'[data-ex="'+key+'"]');if(b)b.onclick=fn;};
    const draft=()=>{try{const o=JSON.parse(localStorage.getItem(draftKey));return o&&typeof o.title==='string'&&typeof o.body==='string'?o:null;}catch{return null;}};
    const notice='<div class="ex-status" role="status"></div>';
    const title=t('校园互助','Campus exchange');
    const back='<a class="ex-back" href="#commons">'+icon('arrowLeft',15)+title+'</a>';
    const shell=html=>{root.innerHTML='<div class="ex-page">'+html+'</div>';action('login',()=>H.account115());};
    const done=x=>x.accepted_id||x.resolved;
    const kind=x=>'<span class="ex-tag">'+topic(x.topic_tag)[1]+'</span>'+(done(x)?'<span class="ex-done">'+icon('check',14)+t('已解决','Resolved')+'</span>':'');
    const identity=x=>'<span>'+esc(x.nickname)+' · '+esc(when(x.created_at))+'</span>';
    const selectPlace=(current,any=false)=>'<select name="place">'+options([['',any?t('全部地点','Any location'):t('不关联地点','No location')],...places().map(x=>[x[0],x[en?2:1]])],current)+'</select>';
    const access=r=>r.joined||r.govern&&H.me?.role==='DEVELOPER';
    const canAsk=r=>access(r)&&!r.muted&&!r.removed&&(!r.owner_only||r.govern);
    const audience=r=>r.public_read&&r.channel_public?t('公开 · 游客可见','Public · Guests can read'):t('仅频道成员','Channel members');
    const changed=async()=>{await session(user);if(!root.isConnected)throw Error('Page closed');};
    // One request for exactly the visible page. Poll only while this tab has
    // the exchange open. Browser caches must never store account-specific data.
    const composing=!id&&params.has('compose'),hash=location.hash;
    const target=validId(params.get('reply'))?Number(params.get('reply')):0;
    const query=(params.get('q')||'').trim().slice(0,100);
    const qs=new URLSearchParams({account:user});
    if(id){
      qs.set('id',id);
      if(target)qs.set('reply',target);
      else if(params.get('tail')==='1')qs.set('tail','1');
      else if(validId(params.get('after')))qs.set('after',params.get('after'));
      else if(validId(params.get('before')))qs.set('before',params.get('before'));
    }else if(composing)qs.set('view','compose');
    else{
      qs.set('view',view);
      if(pick)qs.set('topic',pick);
      if(query)qs.set('q',query);
      if(at)qs.set('place',at);
      if(validId(params.get('before')))qs.set('before',params.get('before'));
    }
    const noteLive='<div class="ex-live"><span role="status" aria-live="polite"></span>'+
      button('check',icon('refresh',14)+t('检查更新','Check now'),'subtle')+'</div>';
    const report=(message,bad=false)=>{
      const el=$(root,'.ex-live span');
      if(el){el.textContent=message;el.classList.toggle('bad',bad);}
    };
    const updates=()=>{
      const now=new Date().toLocaleTimeString(en?'en-GB':'zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'});
      return t('已更新 · ','Updated · ')+now;
    };
    const interrupted=t('连接中断，恢复后自动同步。','Connection interrupted. Updates resume when back online.');
    let inFlight=null,sending=false,timer=0,disposed=false,revision='',current=null,backoff=0,refreshAgain=false;
    let rooms=[],notify=null,paused=false;
    const lifecycle=new AbortController(),listen=(node,type,fn)=>node.addEventListener(type,fn,{signal:lifecycle.signal});
    const active=()=>!disposed&&root.isConnected&&location.hash===hash&&user===owner();
    // Hiding a retained tablet iframe does not change document.hidden.
    const visible=()=>active()&&!document.hidden&&!window.frameElement?.inert&&navigator.onLine!==false;
    const stop=()=>{
      if(disposed)return;
      disposed=true;clearTimeout(timer);lifecycle.abort();inFlight?.abort();notify?.close();notify=null;
      current=null;root.onclick=null;
    };
    const cancel=()=>{
      clearTimeout(timer);refreshAgain=false;
      // A fast return can start a fresh read before the aborted fetch settles.
      // Detach the old read so its rejection cannot overwrite the new one.
      const previous=inFlight;
      inFlight=null;
      previous?.abort();
    };
    const schedule=(delay)=>{
      clearTimeout(timer);
      if(!paused&&visible())timer=setTimeout(()=>refresh(),delay);
    };
    const pause=()=>{
      paused=true;cancel();
      if(!navigator.onLine)report(interrupted,true);
    };
    const resume=()=>{
      if(!paused||!visible())return;
      paused=false;refresh(true);
    };
    function deny(e){
      stop();
      if(e.status===401||e.status===409){
        root.replaceChildren();
        document.querySelectorAll('dialog[open]').forEach(d=>d.close());
        location.reload();return;
      }
      shell(back+'<p role="alert">'+esc(fail(e))+'</p>');
    }
    async function refresh(manual=false){
      clearTimeout(timer);
      if(!active()){stop();return;}
      if(!visible()){
        pause();
        if(!current&&!navigator.onLine)shell(back+'<p role="status">'+interrupted+'</p>');
        return;
      }
      if(paused||sending)return; // A completed write schedules its own refresh.
      if(inFlight){refreshAgain=true;return;}
      const headers={Accept:'application/json'};
      if(revision)headers['If-None-Match']=revision;
      if(current?.replies?.length)headers['X-DKU-Replies']=current.replies.map(x=>x.id+'.'+x.edit_count).join(',');
      const pending=inFlight=new AbortController(),timeout=setTimeout(()=>pending.abort(),12000);
      const check=$(root,'[data-ex=check]');
      if(check)check.disabled=true;
      if(manual)report(t('正在检查…','Checking…'));
      try{
        const r=await fetch('/api/exchange?'+qs,{headers,signal:pending.signal,cache:'no-store',mode:'same-origin'});
        if(!active()||pending.signal.aborted)return;
        if(r.status===304&&current){
          if(manual||backoff||$(root,'.ex-live .bad'))report(updates());
          backoff=0;return;
        }
        if(!r.ok)throw Object.assign(Error('Read failed'),{status:r.status});
        const data=await r.json();
        if(!active()||pending.signal.aborted)return;
        if(data.account!==user){deny({status:409});return;}
        if(data.replies){
          const previous=new Map((current?.replies||[]).map(x=>[x.id,x]));
          for(const row of data.replies){
            if(typeof row.body==='string')continue;
            const old=previous.get(row.id);
            if(!old||old.edit_count!==row.edit_count)throw Error('Invalid reply delta');
            row.body=old.body;
          }
        }
        const prior=current;
        current=data;rooms=data.rooms||[data.room];
        revision=r.headers.get('ETag')||'';
        backoff=0;
        if(id)thread(data,prior);
        else if(composing)compose(prior);
        else if(!prior)board();
        else showBoard(prior);
        action('check',()=>refresh(true));
      }catch(e){
        if(inFlight!==pending||!active())return;
        if([401,403,404,409,410].includes(e.status)){deny(e);return;}
        if(pending.signal.aborted&&(!visible()||sending||refreshAgain))return;
        backoff=Math.min(60000,backoff?2*backoff:4500);
        if(!current){
          shell(back+'<p role="alert">'+esc(fail(e))+'</p>'+button('retry',t('重试','Retry')));
          action('retry',()=>refresh(true));
        }else report(interrupted,true);
      }finally{
        clearTimeout(timeout);
        if(inFlight===pending){
          if(check)check.disabled=false;
          inFlight=null;
          if(refreshAgain&&visible()&&!sending){refreshAgain=false;schedule(80);}
          else schedule(backoff||(id?4000:6000));
        }
      }
    }
    const write=async(fn,btn)=>{
      if(sending||btn.disabled||!active())return;
      sending=true;btn.disabled=true;status('');cancel();
      try{
        // Entry creation and actions carry an expected account that the
        // server checks in the same transaction. Joining uses the older API.
        await fn();
        notify?.postMessage('changed');change();
      }catch(e){
        if(!active())return;
        if(e.identity){deny(e);return;}
        status(fail(e),true);toast(fail(e));
      }finally{
        sending=false;btn.disabled=false;
        if(active())schedule(50);
      }
    };
    function join(btn,r){
      if(!user){H.account115();return;}
      if(!confirm(t('加入频道「','Join “')+r.channel_name+t('」？','”?')))return;
      write(async()=>{await changed();await api('channels/'+r.channel_id+'/join','POST');},btn);
    }
    const channels=()=>{
      const panel=$(root,'.ex-rooms div');
      panel.replaceChildren();
      const seen=new Set();
      for(const r of rooms){
        if(seen.has(r.channel_id))continue;seen.add(r.channel_id);
        panel.insertAdjacentHTML('beforeend','<div class="ex-channel"><b>'+esc(r.channel_name)+'</b>'+
          (r.removed?'<small>'+t('无法加入','Unavailable')+'</small>':access(r)?'<small>'+t('已加入','Joined')+'</small>':button('join',t('加入','Join'),'subtle',r.id))+'</div>');
      }
      panel.querySelectorAll('[data-ex=join]').forEach(btn=>btn.onclick=()=>join(btn,rooms.find(x=>x.id===+btn.dataset.id)));
      if(!seen.size)panel.textContent=live?t('暂无可见的话题频道。','No topic channels visible.'):t('本机模式','Local mode');
    };
    function showBoard(prior){
      const list=$(root,'.ex-list');
      if(!list)return;
      if(!prior||JSON.stringify(prior.rooms)!==JSON.stringify(rooms))channels();
      const rows=current.posts;
      const data=new Map((prior?.posts||[]).map(x=>[x.id,x]));
      const updated=rows.filter(x=>!data.has(x.id));
      const newReplies=rows.some(x=>x.latest_reply>(data.get(x.id)?.latest_reply||0));
      const keep=new Set(rows.map(r=>String(r.id)));
      // Retain focus, text selections and scroll position on unaffected cards.
      const cards=new Map();
      for(const child of Array.from(list.children)){
        if(!keep.has(child.dataset.row))child.remove();
        else cards.set(child.dataset.row,child);
      }
      let pos=0;
      for(const row of rows){
        if(!validId(row.id))continue;
        const old=data.get(row.id);
        let card=cards.get(String(row.id));
        if(!card){
          card=document.createElement('article');card.className='ex-post';card.dataset.row=row.id;
          list.insertBefore(card,list.children[pos]||null);
        }
        pos++;
        if(old&&JSON.stringify(old)===JSON.stringify(row))continue;
        const badge=row.latest_reply?'<a class="ex-jump" href="'+esc(link('commons',{id:row.id,reply:row.latest_reply}))+'">'+t('最新回复','Latest reply')+icon('arrowRight',13)+'</a>':'';
        card.innerHTML='<div class="ex-meta">'+kind(row)+identity(row)+'</div><a class="ex-open" href="'+address(row.id)+'"><h2>'+esc(row.title)+'</h2><p>'+esc(row.excerpt)+'</p></a><div class="ex-meta">'+map(row.place_id)+badge+'<span>'+esc(row.channel_name)+' · '+(row.audience_public?t('公开','Public'):t('仅成员','Members'))+'</span></div>';
      }
      if(!rows.length)list.innerHTML='<div class="ex-panel"><h2>'+t('这里暂时没有帖子','No posts here yet')+'</h2><p>'+t('试试其他筛选条件，或者发起一条新的求助。','Try another filter or ask a new question.')+'</p></div>';
      const cursor=Object.fromEntries(qs);delete cursor.account;delete cursor.before;
      const browse=(name,args)=>'<a class="ex-btn" href="'+esc(link('commons',{...cursor,...args}))+'">'+name+'</a>';
      $(root,'.ex-more').innerHTML=(qs.has('before')?browse(t('返回最新','Newest posts'),{}):'')+
        (current.more?browse(t('更早的提问','Earlier questions'),{before:rows.at(-1).id}):'');
      if(!prior)report(t('浏览时自动更新','Updates while you read'));
      else report(updated.length?updated.length+t(' 条新提问',updated.length===1?' new question':' new questions'):newReplies?t('有同学回复了提问','New replies to questions'):updates());
    }
    function board(){
      const saved=draft();
      const note=live?t('查看频道里的真实提问。请在回复前核对发布范围。','Questions from your channels. Check the audience before replying.'):
        t('离线版可整理问题和复制草稿。连接项目服务器后才能交流。','Draft and copy questions offline. Discussions require the project server.');
      const pager='<div class="ex-tabs">'+tabs.map(([k,name])=>'<button type="button" data-tab="'+k+'" aria-pressed="'+(k===view)+'">'+name+'</button>').join('')+'</div>';
      shell('<div class="ex-hero"><div><a href="#forums">'+icon('arrowLeft',15)+t(' 论坛导航',' Forums')+'</a><h1>'+title+'</h1><p>'+note+'</p><div class="ex-hero-actions"><a href="'+esc(link('commons',{compose:1,topic:pick==='ITEMS'?'LOST':pick,place:at}))+'">'+icon('plus',17)+t('写一条求助','Write a post')+'</a>'+
        (saved?'<a href="#commons?compose=draft">'+t('继续草稿','Resume draft')+'</a>':'')+(live&&!user?button('login',t('登录或注册','Sign in or register'),'light'):'')+'</div></div><img alt="" src="'+esc(H.asset('community'))+'"></div>'+
        '<div class="ex-grid"><section><form class="ex-tools"><label>'+icon('search',16)+'<input type="search" name="q" maxlength="100" value="'+esc(query)+'" placeholder="'+t('搜索标题或内容','Search questions')+'" aria-label="'+t('搜索提问','Search questions')+'"></label>'+
        '<label>'+selectPlace(at,true)+'</label><button class="ex-btn primary" type="submit">'+t('查找','Search')+'</button></form>'+
        '<div class="ex-picks">'+[['',t('全部','All')],itemGroup,...topics].map(([k,label])=>'<button type="button" data-topic="'+k+'" aria-pressed="'+(k===pick)+'">'+label+'</button>').join('')+'</div>'+pager+notice+(live?noteLive:'')+
        '<div class="ex-list"></div><div class="ex-more"></div></section><aside><div class="ex-panel"><h2>'+t('从这里开始','Start here')+'</h2>'+
        [['#meetup','clock',t('约共同空档','Compare availability')],['#resources','book',t('查学校办事指南','Find university services')],['#atlas','map-pin',t('在地图里找地点','Find a location')],['#clubs?view=discover','users',t('寻找感兴趣的社团','Discover clubs')]].map(([url,k,name])=>'<a class="ex-quick" href="'+url+'">'+icon(k,17)+name+icon('arrowRight',14)+'</a>').join('')+'</div>'+
        '<div class="ex-panel ex-rooms"><h2>'+t('可见频道','Visible channels')+'</h2><div></div></div></aside></div>');
      const form=$(root,'.ex-tools'),list=$(root,'.ex-list');
      form.elements.place.setAttribute('aria-label',t('筛选地点','Filter by location'));
      const search=(tag,tab)=>go('commons',{q:form.elements.q.value.trim(),place:form.elements.place.value,topic:tag,view:tab});
      form.onsubmit=e=>{e.preventDefault();search(pick,view);};
      form.elements.place.onchange=()=>search(pick,view);
      root.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>search(b.dataset.topic,view));
      root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>search(pick,b.dataset.tab));
      if(!live){
        channels();
        const items=pick==='ITEMS'?[topic('LOST'),topic('FOUND')]:pick?[topic(pick)]:topics;
        list.innerHTML='<h2>'+t('选择写作模板','Choose a writing template')+'</h2><div class="ex-samples">'+items.filter(x=>!query||x.slice(0,3).join(' ').toLowerCase().includes(query.toLowerCase())).map(([k,label,hint,g])=>'<a href="'+esc(link('commons',{compose:1,topic:k,place:at}))+'">'+icon(g,21)+'<strong>'+label+'</strong><span>'+hint+'</span></a>').join('')+'</div>';
        $(root,'.ex-tabs').hidden=true;
        if(!$(root,'.ex-samples a'))status(t('没有匹配的模板。','No matching templates.'));
        return;
      }
      showBoard(null);
    }
    function compose(prior){
      const saved=params.get('compose')==='draft'?draft():null;
      const possible=rooms.filter(canAsk);
      const controls=(possible.length?'<label>'+t('发布到','Post to')+'<select name="room">'+options([['',t('选择频道及范围','Choose channel and audience')],...possible.map(r=>[r.id,r.channel_name+' / '+r.name+' · '+audience(r)])],'')+'</select></label>'+
         '<div class="ex-actions"><button class="ex-btn primary" type="submit">'+t('预览并确认','Review before posting')+'</button></div>':
         '<p>'+(!live?t('离线模式仅可起草和复制。','You can draft and copy offline.'):!user?t('访客草稿与账号分开存放，请先复制文字。','Guest drafts stay separate. Copy your text before signing in.'):t('请先加入可发帖的话题频道。','Join a channel that accepts posts first.'))+'</p>'+
         (live&&!user?button('login',t('登录或注册','Sign in or register')):'')+'<a href="#commons">'+t('返回互助首页','Back to the exchange')+'</a>');
      if(prior){
        // A permission update never replaces the working title, text or IME.
        const selection=$(root,'[name=room]')?.value;
        if(JSON.stringify(possible)!==JSON.stringify(prior.rooms.filter(canAsk))){
          const before=prior.rooms.find(x=>String(x.id)===selection);
          const after=possible.find(x=>String(x.id)===selection);
          $(root,'.ex-audience').innerHTML=controls;
          if(before&&JSON.stringify(before)===JSON.stringify(after)){
            $(root,'[name=room]').value=selection;
          }else if(before){
            const review=$(root,'dialog');
            review.close();review.replaceChildren();
            status(t('频道或阅读范围有变化，请重新选择。','The audience changed. Choose a channel again.'),true);
          }
        }
        report(updates());return;
      }
      const initial=topic(saved?.tag||pick);
      shell(back+'<div class="ex-writing"><section class="ex-panel"><h1>'+t('写一条求助','Write a post')+'</h1><form class="ex-form">'+
        '<div class="ex-pair"><label>'+t('分类','Topic')+'<select name="topic">'+options(topics,initial[0])+'</select></label>'+
        '<label>'+t('关联地点','Location')+selectPlace(saved?.place||at)+'</label></div><p class="ex-tip"></p>'+
        '<label>'+t('标题','Title')+'<input name="headline" required maxlength="120" value="'+esc(saved?.title)+'"></label>'+
        '<label>'+t('正文','Details')+'<textarea name="body" required maxlength="4000" rows="6">'+esc(saved?.body)+'</textarea></label>'+
        '<div class="ex-actions">'+button('draft',t('存为本机草稿','Save local draft'))+button('copy',t('复制文字','Copy text'))+
        button('erase',t('删除本机草稿','Delete local draft'),'subtle')+'</div>'+
        '<small>'+t('本机只保留一份草稿，保存会替换旧稿。共用设备请及时删除。','One draft per profile. Saving replaces the previous draft. Clear it on shared devices.')+'</small>'+
        '<div class="ex-audience">'+controls+'</div>'+(live?noteLive:'')+
         notice+'</form></section><aside class="ex-panel ex-paper"><small>'+t('实时预览','Live preview')+'</small><div></div></aside></div><dialog class="ex-auth" aria-labelledby="ex-confirm-title"></dialog>');
      if(live)report(t('浏览时自动更新','Updates while you read'));
      const form=$(root,'form'),f=form.elements,preview=$(root,'.ex-paper div');
      const read=()=>({tag:f.topic.value,title:f.headline.value.trim(),body:f.body.value.trim(),place:f.place.value});
      function show(){
        const o=read(),type=topic(o.tag);
        $(form,'.ex-tip').textContent=type[2];
        preview.innerHTML='<span class="ex-tag">'+type[1]+'</span><h2>'+esc(o.title||t('在这里预览你的标题','Your title goes here'))+'</h2><p class="ex-copy">'+esc(o.body||type[2])+'</p><small>'+esc(place(o.place))+'</small>';
      }
      const erase=$(form,'[data-ex=erase]');
      erase.hidden=!draft();
      form.oninput=show;show();
      action('draft',()=>{
        const o=read();
        if(!o.title&&!o.body){status(t('请先填写标题或正文。','Enter a title or description first.'),true);return;}
        try{localStorage.setItem(draftKey,JSON.stringify(o));erase.hidden=false;status(t('已保存到本机。','Saved on this device.'));}
        catch{status(t('无法保存，请复制文字。','Cannot save. Copy the text instead.'),true);}
      });
      action('erase',()=>{
        if(!confirm(t('删除此设备上的草稿？','Delete the draft on this device?')))return;
        try{localStorage.removeItem(draftKey);erase.hidden=true;status(t('本机草稿已删除。','Local draft deleted.'));}
        catch{status(t('无法访问本机存储。','Device storage unavailable.'),true);}
      });
      action('copy',async()=>{
        const o=read(),str=asText([o.title,place(o.place),o.body]);
        if(!str)return;
        try{await navigator.clipboard.writeText(str);status(t('已复制文字。','Text copied.'));}
        catch{
          const box=document.createElement('textarea');box.readOnly=true;box.value=str;box.setAttribute('aria-label',t('手动复制','Copy manually'));
          status(t('请手动复制下方文字。','Copy the selected text below.'));$(form,'.ex-status').append(box);box.select();
        }
      });
      let token=uuid(),last='';
      form.onsubmit=e=>{
        e.preventDefault();
        const o=read(),room=rooms.find(x=>x.id===Number(f.room?.value)&&canAsk(x));
        if(!room||!o.title||!o.body){status(t('检查标题、正文和目标频道。','Check the title, details and channel.'),true);return;}
        const payload={account:user,channelPublic:room.channel_public,expectedPublic:room.public_read,question:true,topic:o.tag,title:o.title,place:o.place,body:o.body};
        const key=JSON.stringify([room.id,payload]);if(last!==key){token=uuid();last=key;}
        const dlg=$(root,'dialog');
        dlg.onclose=()=>{if(!dlg.open)dlg.replaceChildren();};
        dlg.innerHTML='<h2 id="ex-confirm-title">'+esc(room.channel_name)+'</h2><b>'+audience(room)+'</b><p>'+esc(o.title)+'</p><p class="ex-copy">'+esc(o.body)+'</p><p>'+t('请确认内容没有联系方式、证件信息或精确住址。','Check for contact details, ID information and home addresses before sharing.')+'</p><div class="ex-row">'+button('cancel',t('返回修改','Edit'))+button('send',t('确认发布','Post now'),'primary')+'</div>';
        action('cancel',()=>dlg.close());
        action('send',e=>write(async()=>{
          try{
            const result=await api('rooms/'+room.id+'/entries','POST',{...payload,clientId:token});
            if(JSON.stringify(draft())===JSON.stringify(o)){try{localStorage.removeItem(draftKey);}catch{}}
            if(root.isConnected)go('commons',{id:result.id});
          }finally{dlg.close();}
        },e.currentTarget));
        dlg.showModal();
      };
    }
    const answerKey='dku.reply116.'+user+'.'+id;
    let draftBody='',draftToken=uuid(),draftAudience=null,persisted=true;
    const scope=room=>room.public_read&&room.channel_public?'public':'members';
    if(user&&id)try{
      const stored=JSON.parse(sessionStorage.getItem(answerKey));
      if(stored&&typeof stored.body==='string'&&stored.body.length<=3000&&/^[a-f0-9-]{36}$/.test(stored.token)){
        draftBody=stored.body;draftToken=stored.token;draftAudience=stored.audience||null;
      }
    }catch{persisted=false;}
    function remember(body){
      if(draftBody!==body)draftToken=uuid();
      draftAudience=body?(draftAudience||scope(current.room)):null;
      draftBody=body;
      try{
        if(body)sessionStorage.setItem(answerKey,JSON.stringify({body,token:draftToken,audience:draftAudience}));
        else sessionStorage.removeItem(answerKey);
        persisted=true;
      }catch{persisted=false;}
      const hint=$(root,'.ex-draft-tip');
      if(hint)hint.textContent=!persisted?t('无法保存到此标签页，请自行复制。','Cannot save in this tab. Copy your text first.'):
        body?t('已暂存在本标签页。关闭前请发送或复制。','Saved in this tab. Send or copy before closing it.'):
        t('未发送的文字仅暂存在此标签页。','Unsent text stays in this tab.');
    }
    function editor(room,canRespond,can){
      const slot=$(root,'.ex-input');
      if(!canRespond){
        slot.innerHTML=!user?button('login',t('登录后回复','Sign in to reply'),'primary'):
          !can&&!room.removed?button('join',t('加入频道后回复','Join channel to reply'),'primary'):
          '<p>'+t('此讨论当前不能回复。','Replies are closed.')+'</p>';
        action('login',()=>H.account115());
        action('join',e=>join(e.currentTarget,room));
        return;
      }
      // Keep the textarea mounted through refreshes, IME composition, likes
      // and moderation changes. On a genuine access change it is removed.
      if($(slot,'form'))return;
      slot.innerHTML='<form class="ex-answer"><label>'+t('写回复','Your reply')+
        '<textarea required rows="3" maxlength="3000" name="answer"></textarea></label>'+
        '<small class="ex-draft-tip"></small><div class="ex-row"><button class="ex-btn primary" type="submit">'+
        t('回复','Reply')+'</button>'+button('discard',t('清空草稿','Discard draft'),'subtle')+'</div></form>';
      const form=$(slot,'form'),entry=form.elements.answer;
      entry.value=draftBody;
      remember(draftBody);
      if(draftBody&&persisted)$(form,'.ex-draft-tip').textContent=t('已恢复此标签页中未发送的回复。','Restored the unsent reply from this tab.');
      entry.oninput=()=>remember(entry.value);
      action('discard',()=>{
        if(!entry.value||!confirm(t('清空未发送的回复？','Discard this unsent reply?')))return;
        entry.value='';remember('');entry.focus();
      });
      form.onsubmit=e=>{
        e.preventDefault();
        const body=entry.value.trim();if(!body)return;
        remember(entry.value);
        const clientId=draftToken,destination=current.room;
        if(draftAudience!==scope(destination)&&!confirm(t('阅读范围已变为「','The audience changed to “')+
          audience(destination)+t('」。仍要发送吗？','”. Send this reply?')))return;
        write(async()=>{
          const result=await api('rooms/'+destination.id+'/entries','POST',{
            account:user,clientId,parent:id,expectedPublic:destination.public_read,channelPublic:destination.channel_public,body
          });
          // A delayed request may finish after editing resumed or after route
          // change. It must never erase a newer draft in this tab.
          if(!active()){
            try{
              const saved=JSON.parse(sessionStorage.getItem(answerKey));
              if(saved?.token===clientId)sessionStorage.removeItem(answerKey);
            }catch{}
            return;
          }
          if(clientId===draftToken){remember('');entry.value='';go('commons',{id,reply:result.id});}
          else status(t('上一条回复已发布。','Previous reply posted.'));
        },$(form,'[type=submit]'));
      };
    }
    function thread(data,prior){
      const {room,thread:item,replies}=data;
      const mine=item.author_id===user,can=access(room),canRespond=can&&!item.locked&&!room.muted&&!room.removed;
      const canAccept=mine&&canRespond;
      const jump=(label,args,style='')=>'<a class="ex-btn '+style+'" href="'+esc(link('commons',{id,...args}))+'">'+label+'</a>';
      const latest=()=>jump(t('到最新回复','Latest replies'),{tail:1});
      if(!prior)shell(back+'<div class="ex-thread"><article class="ex-panel"></article>'+
        '<section class="ex-panel"><div class="ex-row"><h2>'+t('同学回复','Replies')+'</h2>'+noteLive+'</div>'+
        '<div class="ex-replies"></div><div class="ex-paging"></div><div class="ex-input"></div>'+notice+'</section></div>');
      const list=$(root,'.ex-replies'),previous=prior?.thread;
      const selected=document.activeElement?.closest('.ex-answer')?$(root,'.ex-answer textarea'):null;
      const top=selected?.getBoundingClientRect().top;
      const heading=$(root,'.ex-thread article');
      const accepted=item.accepted_id;
      if(!prior||JSON.stringify(previous)!==JSON.stringify(item)||JSON.stringify(prior.room)!==JSON.stringify(room)){
        heading.innerHTML='<div class="ex-meta">'+kind(item)+identity(item)+'</div><h1>'+esc(item.title)+'</h1><p class="ex-copy">'+esc(item.body)+'</p><div class="ex-meta">'+map(item.place_id)+
          '<span>'+esc(room.channel_name+' · '+audience(room))+'</span></div><div class="ex-actions">'+
          (can&&!room.muted?button('save',icon('bookmark',15)+(item.my_save?t('取消收藏','Unsave'):t('收藏','Save')))+button('like',icon('star',15)+(item.my_like?t('已赞 ','Liked '):t('点赞 ','Like '))+Number(item.likes||0)):'')+
          (canAccept&&!item.has_accepted?button('resolve',item.resolved?t('重新开放','Reopen'):t('标记已解决','Mark resolved')):'')+
          (mine&&can?button('withdraw',t('撤回','Withdraw'),'subtle'):user?button('report',t('举报','Report'),'subtle',id):'')+
          '<a href="/?lang='+(en?'en':'zh')+'#entry/'+id+'">'+t('频道原帖','Original thread')+' ↗</a></div><div class="ex-shortcuts"></div>';
      }
      const latestHere=item.latest_reply&&replies.at(-1)?.id===item.latest_reply;
      $(heading,'.ex-shortcuts').innerHTML=(accepted&&target!==accepted?jump(t('查看已采纳的回复','View accepted answer'),{reply:accepted}):'')+
        (item.latest_reply&&!latestHere?latest():'')+(canRespond?button('respond',t('直接回复','Write a reply'),'subtle'):'');
      const keep=new Set(replies.map(r=>String(r.id)));
      const cards=new Map();
      for(const old of Array.from(list.children)){
        if(!keep.has(old.dataset.reply))old.remove();
        else cards.set(old.dataset.reply,old);
      }
      const oldById=new Map((prior?.replies||[]).map(x=>[x.id,x]));
      const sameActions=prior&&JSON.stringify(prior.room)===JSON.stringify(room)&&item.locked===previous.locked;
      for(const [pos,x] of replies.entries()){
        let card=cards.get(String(x.id));
        if(!card){
          card=document.createElement('article');card.className='ex-answer-row';card.dataset.reply=x.id;
          list.insertBefore(card,list.children[pos]||null);
        }
        if(sameActions&&JSON.stringify(oldById.get(x.id))===JSON.stringify(x)&&
           (x.id===accepted)===(x.id===previous.accepted_id))continue;
        card.innerHTML='<div class="ex-meta">'+identity(x)+
          (x.id===accepted?'<b class="ex-done">'+icon('check',16)+t('已采纳','Accepted')+'</b>':'')+'</div><p class="ex-copy">'+esc(x.body)+'</p><div class="ex-actions">'+
          (canAccept&&x.author_id!==user?button('accept',x.id===accepted?t('取消采纳','Undo acceptance'):t('采纳此回复','Accept answer'),'subtle',x.id):'')+
          (x.author_id===user&&can?button('remove',t('撤回','Withdraw'),'subtle',x.id):user?button('report',t('举报','Report'),'subtle',x.id):'')+'</div>';
      }
      if(!replies.length)list.innerHTML='<p>'+(item.latest_reply?t('这一页暂无可见回复。','No visible replies on this page.'):t('还没有回复。','No replies yet.'))+'</p>';
      const hit=target&&list.querySelector('[data-reply="'+target+'"]');
      const paging=$(root,'.ex-paging');
      paging.innerHTML=(item.first_reply&&replies[0]?.id!==item.first_reply?jump(t('最早','First'),{})+
        (replies.length?jump(t('上一页','Previous'),{before:replies[0].id}):''):'')+
        (item.latest_reply&&!latestHere?(replies.length?jump(t('下一页','Next'),{after:replies.at(-1).id}):'')+latest():'');
      editor(room,canRespond,can);
      action('respond',()=>{$(root,'.ex-answer textarea')?.focus();});
      if(!prior){
        report(t('浏览时自动更新','Updates while you read'));
        if(hit){
          hit.classList.add('focus');hit.scrollIntoView({block:'center'});
          if(user)api('messages/'+target,'PUT',{seen:true}).then(change).catch(()=>{});
        }else if(target)status(t('指定回复已不可见。','That reply is no longer available.'),true);
        else if(qs.has('tail')&&replies.length)list.lastElementChild.scrollIntoView({block:'center'});
      }else{
        if(selected?.isConnected&&Number.isFinite(top)){
          const shift=selected.getBoundingClientRect().top-top;
          if(Math.abs(shift)>1)window.scrollBy(0,shift);
        }
        const added=item.latest_reply>(previous.latest_reply||0);
        report(added?t('有新回复','New replies'):updates());
        if(added){
          const notice=$(root,'.ex-live span');
          notice.insertAdjacentHTML('beforeend',' '+jump(t('查看','View'),{reply:item.latest_reply}));
        }
      }
      root.onclick=e=>{
        const b=e.target.closest('[data-ex]');if(!b)return;
        const op=b.dataset.ex,pid=Number(b.dataset.id)||id;
        let payload,leave=false;
        if(op==='like')payload={action:op,value:!item.my_like};
        else if(op==='save')payload={action:op,value:!item.my_save};
        else if(op==='resolve')payload={action:op,value:!item.resolved};
        else if(op==='withdraw'||op==='remove'){
          if(!confirm(t('确认撤回这条内容？','Withdraw this post?')))return;
          payload={action:'withdraw'};leave=pid===id;
        }else if(op==='accept')payload={action:'accept',answer:pid===accepted?null:pid};
        else if(op==='report'){
          const reason=prompt(t('请说明具体问题，供审核人员查看。','Explain the issue for moderators.'));
          if(!reason?.trim())return;
          payload={action:'report',category:'OTHER',reason:reason.trim().slice(0,500)};
        }
        if(!payload)return;
        write(async()=>{
          await api('entries/'+(op==='accept'?id:pid)+'/action','POST',{...payload,account:user});
          if(!active())return;
          if(op==='report')status(t('已提交审核。','Sent for review.'));
          if(leave){remember('');go('commons');}
        },b);
      };
    }
    shell(back+'<p role="status">'+t('正在打开…','Opening…')+'</p>');
    if(!live){if(composing)compose();else board();return;}
    if(!id&&!composing&&!user&&(view==='mine'||view==='saved')){
      shell(back+'<p>'+t('请登录后查看个人记录。','Sign in to view your activity.')+'</p>'+button('login',t('登录或注册','Sign in or register')));
      return;
    }
    H.onLeave116?.(stop);
    listen(window,'hashchange',()=>{if(!active())stop();});
    listen(window,'offline',pause);
    listen(window,'online',resume);
    listen(window,'tablet-pause',pause);
    listen(window,'tablet-resume',resume);
    listen(document,'visibilitychange',()=>{
      if(document.hidden)pause();
      else resume();
    });
    try{
      notify=new BroadcastChannel('dku.exchange116');
      notify.onmessage=()=>{if(visible())schedule(180);};
    }catch{}
    await refresh();
  };
};
