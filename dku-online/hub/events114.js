// DKU campus time is independent of the student's device time zone.
// Registered students use the journal's private plans, saves and alarms.
// Guest records are never sent to the API or mixed into an account.
(() => {
  'use strict';
  const H=window.Hub, {t,en,icon,esc,link,go,toast}=H;
  const DAY=86400000, OFFSET=8*3600000, guestKey='dku.agenda15.guest';
  const labels={
    changed:t('登录状态已变化，请刷新页面。','Your session has changed. Refresh this page.'),
    local:t('无法读写浏览器日程。请确认本机存储可用且有剩余空间。','Check browser storage access and available space.'),
    backup:t('备份与恢复','Backup & restore'),
    damaged:t('本机日程无法读取。已暂停写入，避免覆盖原有记录。','The local calendar cannot be read. Writes are paused to protect your plans.'),
    missing:t('未找到原有日程。请先刷新，或从本机副本恢复。','Existing plans could not be found. Refresh or recover a local copy.'),
    noLock:t('无法安全协调多个标签页。请允许网站存储或更换新版浏览器后再保存。','Cannot coordinate changes across tabs. Allow site storage or use a current browser before saving.'),
    unverified:t('未能验证本机保存结果。请先刷新页面核对日程。','The write could not be verified. Refresh to check your calendar before retrying.'),
    noMirror:t('日程已保存，但无法更新恢复副本。请下载备份。','Plans saved, but the recovery copy could not be updated. Download a backup.'),
    stale:t('日程已更改，请刷新后再编辑。','The schedule changed. Refresh before editing.'),
    invalid:t('请检查标题、地点和起止时间。','Check the title, location and time range.'),
    failed:t('未能连接校园日程，请重试。','Could not connect to campus events. Try again.'),
    all:t('所有安排','All'), campus:t('校园活动','Campus events'), mine:t('我的日程','My schedule'),
    today:t('今天','Today'),add:t('新建日程','Add plan'),edit:t('编辑日程','Edit plan'),
    cancel:t('取消','Cancel'), save:t('保存','Save'),remove:t('删除','Delete'),
    reminder:t('提醒','Reminder'),none:t('不提醒','No reminder'), now:t('开始时','At start'),
    allday:t('全天','All day'),place:t('地点','Location'),start:t('开始','Starts'),end:t('结束','Ends'),
    conflict:t('时间冲突','Conflict'), event:t('活动','Event'), plan:t('私人日程','Personal'),
    imp:t('导入日历','Import calendar'),export:t('导出日历','Export calendar'),
    timezone:t('北京时间 UTC+8','Beijing time UTC+8')
  };
  const fail=msg=>{throw Error(msg);};
  const stamp=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?$/.test(x)?Date.parse(x+'+08:00'):new Date(x).getTime();
  const iso=x=>new Date(stamp(x)).toISOString();
  const local=x=>new Date(stamp(x)+OFFSET).toISOString().slice(0,16);
  const day=x=>local(x).slice(0,10),hh=x=>local(x).slice(11),today=()=>day(Date.now());
  const midnight=d=>stamp(d+'T00:00');
  const shift=(d,n)=>day(midnight(d)+n*DAY);
  const validDay=d=>typeof d==='string'&&/^(19|20|21)\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(midnight(d))&&day(midnight(d))===d;
  const dateFmt=new Intl.DateTimeFormat(en?'en-US':'zh-CN',{month:'short',day:'numeric',timeZone:'Asia/Shanghai'});
  const weekdayFmt=new Intl.DateTimeFormat(en?'en-US':'zh-CN',{weekday:'short',timeZone:'Asia/Shanghai'});
  const date=d=>dateFmt.format(midnight(d)),weekday=d=>weekdayFmt.format(midnight(d));
  const days=(d,n=7)=>Array.from({length:n},(_,i)=>shift(d,i));
  const safeId=()=>{
    if(crypto.randomUUID)return crypto.randomUUID();
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
    return Array.from(bytes,(x,i)=>([4,6,8,10].includes(i)?'-':'')+x.toString(16).padStart(2,'0')).join('');
  };
  const text=s=>String(s??'').trim();
  const message=e=>Object.values(labels).includes(e?.message)?e.message:e?.status===409?labels.stale:[401,403].includes(e?.status)?labels.changed:labels.failed;
  const owner=()=>String(H.me?.id||0);
  const online=()=>!!H.me&&location.protocol!=='file:'&&!window.DKUImages;
  function account(){
    const id=owner(),connected=online(),signed=id!=='0';
    const guard=()=>{if(owner()!==id||online()!==connected||signed&&!connected)fail(labels.changed);};
    // A different signed-in tab may have changed the browser's session.
    // Never reassign a failed server write to local storage.
    async function verify(){
      guard();
      if(connected){
        const user=await H.api('me');
        if(String(user?.id)!==id)fail(labels.changed);
        guard();
      }
    }
    return {id,connected,signed,guard,verify};
  }
  function changed(){window.dispatchEvent(new Event('dku-agenda114'));}
  // Keep the V115 array key readable by existing guest calendars. A second
  // copy is made only *after* checking a successful primary write. No account
  // records, imported attachments, or room reservations enter this store.
  const mirrorKey='dku.planner116.verified',markerKey='dku.planner116.hasPlans';
  let lastRaw,lastRows,mirrorLimited=false;
  function storageRead(name){
    try{return localStorage.getItem(name);}catch{fail(labels.local);}
  }
  function notePresence(present){
    // This tab marker contains no plan data. It prevents treating a transient
    // missing storage area immediately after reload as an empty new calendar.
    try{
      if(present){
        if(!sessionStorage.getItem(markerKey))sessionStorage.setItem(markerKey,'1');
      }else sessionStorage.removeItem(markerKey);
    }catch{}
  }
  function wasPresent(){
    try{return !!sessionStorage.getItem(markerKey);}catch{return false;}
  }
  function decodeRows(raw){
    const rows=JSON.parse(raw);
    if(!Array.isArray(rows))throw Error();
    const ids=new Set();
    for(const r of rows){
      if(!r||!valid(r)||!['string','number'].includes(typeof r.id)||!text(r.id)||ids.has(String(r.id))||
         typeof r.title!=='string'||!text(r.title)||r.revision!=null&&!Number.isSafeInteger(r.revision)||
         !validDay(day(r.starts_at))||r.ends_at&&!validDay(day(r.ends_at)))throw Error();
      ids.add(String(r.id));
    }
    return rows;
  }
  function inspectGuest(){
    const raw=storageRead(guestKey);
    if(raw===lastRaw&&lastRows?.length)return {raw,rows:lastRows};
    let rows;
    try{rows=raw===null?[]:decodeRows(raw);}catch{}
    if(!rows?.length){
      const mirror=storageRead(mirrorKey);
      let copy;
      try{if(mirror!==null)copy=decodeRows(mirror);}catch{}
      if(!rows||copy?.length||(wasPresent()||mirror!==null&&!copy)&&(raw===null||mirror===null)){
        return {raw,mirror,copy,issue:!rows?labels.damaged:labels.missing};
      }
    }
    lastRaw=raw;lastRows=rows;notePresence(rows.length>0);
    return {raw,rows};
  }
  async function guestState(){
    let state=inspectGuest();
    // A freshly opened file:// document can briefly observe no local keys.
    // Confirm before painting "no plans" or offering recovery. No timers on
    // normal nonempty reads, and no persistent writes on first visit.
    if(state.issue||state.raw===null&&location.protocol==='file:'){
      await new Promise(done=>setTimeout(done,40));
      state=inspectGuest();
    }
    if(state.issue)throw Object.assign(Error(state.issue),{recovery:state});
    return state;
  }
  // Browser Web Locks serialize changes across tabs. On older engines use a
  // readwrite IndexedDB transaction as a mutex, without storing plan data in
  // that database. The callback is synchronous: no network or UI inside it.
  let mutex;
  function legacyLock(action){
    if(!mutex)mutex=new Promise(resolve=>{
      if(!window.indexedDB)return resolve(null);
      const open=indexedDB.open('dku.planner116.lock',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('lock');
      open.onsuccess=()=>resolve(open.result);
      open.onerror=open.onblocked=()=>resolve(null);
    }).catch(()=>null);
    return mutex.then(db=>{
      if(!db)fail(labels.noLock);
      // A renderer can acquire the database lock before it sees the last
      // writer's localStorage event. Store only an opaque receipt in IDB,
      // never calendar content. Wait for both stores to agree before writing.
      function attempt(left){
        return new Promise((resolve,reject)=>{
          try{
            const tx=db.transaction('lock','readwrite'),locker=tx.objectStore('lock');
            const request=locker.get(1);
            tx.onabort=()=>reject(Error(labels.noLock));
            request.onsuccess=()=>{
              try{
                const receipt=request.result;
                if(receipt&&Math.abs(Date.now()-receipt.at)<3000){
                  const state=inspectGuest();
                  const token=state.rows?.length?state.rows[0].sync116:state.raw==='[]'?'empty':null;
                  if(receipt.token!==token){
                    if(!left)return reject(Error(labels.stale));
                    tx.oncomplete=()=>setTimeout(()=>resolve(attempt(left-1)),20);
                    return;
                  }
                }
                const result=action(token=>locker.put({token,at:Date.now()},1));
                tx.oncomplete=()=>resolve(result);
              }catch(e){reject(e);}
            };
          }catch{reject(Error(labels.noLock));}
        });
      }
      return attempt(12);
    });
  }
  function locked(action){
    return navigator.locks?.request?navigator.locks.request(guestKey,()=>action()):legacyLock(action);
  }
  function commitGuest(before,rows,witness){
    if(witness&&rows.length)rows[0]={...rows[0],sync116:safeId()};
    const next=JSON.stringify(rows);
    if(storageRead(guestKey)!==before)fail(labels.stale);
    if(next===before)return;
    try{localStorage.setItem(guestKey,next);}catch{fail(labels.local);}
    if(storageRead(guestKey)!==next)fail(labels.unverified);
    witness?.(rows.length?rows[0].sync116:'empty');
    lastRaw=next;lastRows=rows;notePresence(rows.length>0);
    try{
      localStorage.setItem(mirrorKey,next);
      if(localStorage.getItem(mirrorKey)!==next)throw Error();
      mirrorLimited=false;
    }catch{
      // Never suggest restoring an older mirror over a confirmed change.
      try{localStorage.removeItem(mirrorKey);}catch{}
      mirrorLimited=true;
      toast(labels.noMirror);
    }
  }
  async function mutateGuest(ctx,update){
    ctx.guard();
    await guestState();
    return locked(witness=>{
      ctx.guard();
      // Re-read *after* acquiring the lock. An earlier tab may have inserted
      // a row or advanced the revision while this request was waiting.
      const state=inspectGuest();
      if(state.issue)fail(state.issue);
      const rows=state.rows.slice(),result=update(rows);
      commitGuest(state.raw,rows,witness);
      return result;
    });
  }
  function valid(row){
    return row?.starts_at&&Number.isFinite(stamp(row.starts_at))&&(!row.ends_at||Number.isFinite(stamp(row.ends_at)))&&row.id!=null;
  }
  function item(row,personal,alarms=new Map()){
    const id=(personal?'p:':'e:')+row.id,start=iso(row.starts_at);
    // Old campus events can be points in time. Count a point as one minute,
    // rather than guessing an end time for its organizer.
    const hasEnd=row.ends_at&&stamp(row.ends_at)>stamp(start);
    const end=iso(hasEnd?row.ends_at:stamp(start)+60000),alarm=alarms.get(id);
    const note=text(row.note),marker=personal?/^📍 ([^\n]+)(?:\n|$)/.exec(note):null;
    const place=text(row.place||marker?.[1]||row.gate||'');
    const date=alarm?.fire_at??row.remind_at;
    const remind=date&&Number.isFinite(stamp(date))?iso(date):null;
    return {
      row,id,start,end,place,personal,alarm,remind,hasEnd,title:text(row.title),note:marker?note.slice(marker[0].length):note,
      allDay:!!row.all_day,cancelled:!!row.cancelled||row.state==='CANCELLED',
      mine:personal||!!row.saved||['IN','WAIT'].includes(row.seat||row.state),
      href:link('events',{id,day:day(start)})
    };
  }
  const seat=x=>x.row.seat||x.row.state||'NONE';
  const attending=x=>['IN','WAIT'].includes(seat(x));
  const ended=x=>x.row.ended||stamp(x.hasEnd?x.end:x.start)<=Date.now();
  const deadlinePassed=x=>!!x.row.deadline&&stamp(x.row.deadline)<=Date.now();
  const needsConfirmation=x=>!x.cancelled&&!ended(x)&&attending(x)&&Number(x.row.confirmed_revision)<Number(x.row.revision);
  const summary=x=>{
    const {id,title,start,end,place,href,remind}=x;
    return {id,title,start,end,place,href,remind,seat:seat(x),needsConfirmation:needsConfirmation(x)};
  };
  const overlaps=(a,b)=>!a.cancelled&&!b.cancelled&&a.id!==b.id&&stamp(a.start)<stamp(b.end)&&stamp(a.end)>stamp(b.start);
  const within=(x,d,n=1)=>stamp(x.end)>midnight(d)&&stamp(x.start)<midnight(shift(d,n));
  const chronological=(a,b)=>stamp(a.start)-stamp(b.start)||a.id.localeCompare(b.id);
  const key=x=>JSON.stringify([x.title,stamp(x.start),stamp(x.end),x.place]);
  const dedup=xs=>[...new Map(xs.map(x=>[key(x),x])).values()];
  function guestWeek(rows,from,span=7){
    const a=midnight(from),b=a+span*DAY;
    return rows.filter(row=>{
      const start=stamp(row.starts_at),end=row.ends_at&&stamp(row.ends_at);
      return start<b&&(end>start?end:start+60000)>a;
    }).map(row=>item(row,true));
  }
  async function read(ctx,from,span=7){
    ctx.guard();
    const end=shift(from,span);
    const agenda=ctx.signed?H.api('agenda?from='+from+'&to='+end):guestState().then(s=>({plans:s.rows}));
    const events=ctx.connected?H.api('events?day='+from+'&days='+span):Promise.resolve([]);
    const [data,publicRows]=await Promise.all([agenda,events]);
    if(!Array.isArray(publicRows)||!Array.isArray(data?.plans))fail(labels.failed);
    const alarms=new Map((data.alarms||[]).map(x=>[x.target,x]));
    const map=new Map();
    const add=(row,personal)=>{
      if(!valid(row))return;
      const result=item(row,personal,alarms);
      if(within(result,from,span))map.set(result.id,result);
    };
    if(ctx.signed)data.plans.forEach(row=>add(row,true));
    else for(const entry of guestWeek(data.plans,from,span))map.set(entry.id,entry);
    publicRows.forEach(row=>add(row,false));
    (data.events||[]).forEach(row=>add({...map.get('e:'+row.id)?.row,...row},false));
    await ctx.verify();
    return {rows:[...map.values()].sort(chronological),alarms,publicIds:new Set(publicRows.filter(x=>!x.members_only).map(x=>'e:'+x.id)),more:publicRows.length===50};
  }
  H.agendaSummary114=async()=>{
    const ctx=account();
    try{
      const {rows,publicIds}=await read(ctx,today());
      // A just-finished class can still use part of a 30-minute study buffer.
      // Expose only its interval. Do not resurrect notices, labels or reminders.
      const now=Date.now(),live=[],recentBusy=[];
      for(const x of rows){
        if(x.cancelled)continue;
        const end=stamp(x.end);
        if(end>now)live.push(x);
        else if(x.mine&&end>now-30*60000)recentBusy.push({start:x.start,end:x.end});
      }
      return {items:live.filter(x=>x.mine).map(summary),recentBusy,
        upcoming:live.filter(x=>publicIds.has(x.id)).map(summary),offline:!ctx.connected};
    }catch(e){return {items:[],upcoming:[],offline:true,...(!ctx.signed&&(e?.recovery||e?.message===labels.local)?{localIssue:message(e)}:{})};}
  };

  function plan({title,start,end,place='',note='',allDay=false},previous={},token=safeId()){
    title=text(title);place=text(place).replace(/[\r\n]+/g,' ');note=text(note);
    const info=(place?'📍 '+place+(note?'\n':''):'')+note;
    if(!title||title.length>200||info.length>500||!start||!end||!(stamp(end)>stamp(start))||
       !validDay(day(start))||!validDay(day(end)))fail(labels.invalid);
    return {id:previous.id,revision:previous.revision,target:previous.target||'',clientId:token,
      starts_at:iso(start),ends_at:iso(end),all_day:!!allDay,title,note:info};
  }
  function putGuest(rows,data,retryable=false){
    if(retryable&&data.id==null&&data.clientId){
      const retry=rows.find(r=>r.clientId===data.clientId);
      if(retry)return retry.id;
    }
    const id=data.id??safeId(),idx=data.id==null?-1:rows.findIndex(x=>String(x.id)===String(id));
    if(data.id!=null&&(idx<0||rows[idx].revision!==data.revision))fail(labels.stale);
    if(data.removed)rows.splice(idx,1);
    else{
      const old=rows[idx],entry={...old,...data,id,target_key:'p:'+id,revision:(old?.revision||0)+1};
      if(old?.remind_at&&old.starts_at!==data.starts_at){
        entry.remind_at=iso(stamp(old.remind_at)+stamp(data.starts_at)-stamp(old.starts_at));
      }
      if(idx<0)rows.push(entry);else rows[idx]=entry;
    }
    return id;
  }
  async function write(ctx,data){
    ctx.guard();
    let id;
    if(ctx.signed){
      await ctx.verify();
      const result=await H.api('agenda/plan','POST',data);
      ctx.guard();id=result.id;
    }else{
      id=await mutateGuest(ctx,rows=>putGuest(rows,data,true));
    }
    return {id:'p:'+id,href:link('events',{id:'p:'+id,day:day(data.starts_at)})};
  }
  // Public bridge for another hub page, e.g. a room request. No mail or
  // official booking is sent. A rejected write is always surfaced to the caller.
  H.addPlan114=async input=>{
    try{const result=await write(account(),plan(input));changed();return result;}
    catch(e){throw Error(message(e));}
  };
  async function alarm(ctx,x,minutes){
    await ctx.verify();
    if(ctx.signed){
      const change=minutes===null?{action:'cancel',target:x.id,rev:x.alarm.rev}:
        {action:'set',target:x.id,revision:x.row.revision,minutes};
      await H.api('agenda/alarm','POST',change);
    }else{
      const data={...x.row,remind_at:minutes===null?null:iso(stamp(x.start)-60000*minutes)};
      await mutateGuest(ctx,rows=>putGuest(rows,data));
    }
    ctx.guard();changed();
  }


  // JSON is local-only. Carry the alarm and note that an iCalendar round
  // trip may omit. Never accept IDs, saved links, HTML, account or API fields.
  function downloadBackup(source,filename){
    const url=URL.createObjectURL(new Blob([source],{type:'application/json;charset=utf-8'}));
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download=filename;anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function backupJSON(rows){
    return JSON.stringify({format:'dku-guest-calendar',version:1,created:new Date().toISOString(),
      items:rows.map(row=>{
        const {title,start,end,allDay,note,place,remind}=item(row,true);
        return {title,start,end,allDay,note,place,remind};
      })});
  }
  function parseBackup(raw){
    const file=JSON.parse(raw);
    if(file?.format!=='dku-guest-calendar'||file.version!==1||!Array.isArray(file.items)||
       !file.items.length||file.items.length>32768)throw Error();
    const exactDate=value=>typeof value==='string'&&Number.isFinite(stamp(value))&&iso(value)===value;
    const rows=file.items.map(row=>{
      if(!row||typeof row.title!=='string'||typeof row.note!=='string'||typeof row.place!=='string'||
         typeof row.allDay!=='boolean'||!exactDate(row.start)||!exactDate(row.end)||
         row.allDay&&(hh(row.start)!=='00:00'||hh(row.end)!=='00:00')||
         row.remind!==null&&(!exactDate(row.remind)||stamp(row.remind)>stamp(row.start)))throw Error();
      const result=plan(row);
      result.remind_at=row.remind;
      return result;
    });
    return rows.sort((a,b)=>stamp(a.starts_at)-stamp(b.starts_at));
  }
  function newRows(existing,incoming){
    const seen=new Set(existing.map(row=>key(item(row,true))));
    return incoming.filter(row=>{
      const identity=key(item({...row,id:row.clientId},true));
      if(seen.has(identity))return false;
      seen.add(identity);
      return true;
    });
  }

  const icsTime=x=>iso(x).replace(/[:-]/g,'').replace(/\.\d{3}/,'');
  const icsText=s=>text(s).replace(/\\/g,'\\\\').replace(/[\r\n]+/g,'\\n').replace(/[,;]/g,'\\$&');
  const encoder=new TextEncoder();
  function fold(line){
    let out='',n=0;
    for(const rune of line){
      const length=encoder.encode(rune).length;
      if(n+length>75){out+='\r\n ';n=1;}
      out+=rune;n+=length;
    }
    return out;
  }
  function download(items){
    const r=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DKU Online//Student Planner//EN','CALSCALE:GREGORIAN'];
    for(const x of items){
      const dt=s=>x.allDay?';VALUE=DATE:'+day(s).replaceAll('-',''):':'+icsTime(s);
      r.push('BEGIN:VEVENT','UID:'+String(x.id).replace(/[^\w-]/g,'-')+'@dku-online.local',
        'DTSTAMP:'+icsTime(Date.now()),'SUMMARY:'+icsText(x.title),'DTSTART'+dt(x.start));
      if(x.hasEnd!==false)r.push('DTEND'+dt(x.end));
      if(x.place)r.push('LOCATION:'+icsText(x.place));
      if(x.note)r.push('DESCRIPTION:'+icsText(x.note));
      if(x.personal)r.push('CLASS:PRIVATE');
      if(x.remind&&stamp(x.remind)<=stamp(x.start))r.push('BEGIN:VALARM','ACTION:DISPLAY',
        'DESCRIPTION:'+icsText(x.title),'TRIGGER:-PT'+Math.round((stamp(x.start)-stamp(x.remind))/1000)+'S','END:VALARM');
      r.push('END:VEVENT');
    }
    r.push('END:VCALENDAR','');
    const u=URL.createObjectURL(new Blob([r.map(fold).join('\r\n')],{type:'text/calendar;charset=utf-8'}));
    const a=document.createElement('a');a.download='DKU-'+day(items[0].start)+'.ics';a.href=u;a.click();
    setTimeout(()=>URL.revokeObjectURL(u),30000);
  }
  // Intentionally bounded iCalendar subset. Parse plain text only. Do not
  // load attachments, invitations, alarm actions, account fields or URLs.
  const unescapeIcs=s=>text(s).replace(/\\([\\,;nN])/g,(_,c)=>c.toLowerCase()==='n'?'\n':c);
  function parseTime(s,params=''){
    const m=/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(s);
    const zone=/;TZID="?([^;"]+)/i.exec(params)?.[1];
    if(!m||zone&&!['Asia/Shanghai','UTC','Etc/UTC','GMT'].includes(zone))throw Error();
    const d=m[1]+'-'+m[2]+'-'+m[3],allDay=!m[4];
    if(!validDay(d)||!allDay&&(+m[4]>23||+m[5]>59||+m[6]>59))throw Error();
    const utc=m[7]||zone&&zone!=='Asia/Shanghai';
    return {ms:allDay?midnight(d):stamp(d+'T'+m[4]+':'+m[5]+':'+(m[6]||'00')+(utc?'Z':'+08:00')),allDay};
  }
  function expand(fields){
    const value=k=>fields.get(k)?.[0]?.[0];
    if(['RECURRENCE-ID','RDATE','EXRULE','DURATION'].some(k=>fields.has(k))||value('STATUS')==='CANCELLED')throw Error();
    const first=parseTime(...fields.get('DTSTART')[0]),dateStart=first.ms;
    const end=fields.has('DTEND')?parseTime(...fields.get('DTEND')[0]):{ms:dateStart+(first.allDay?DAY:60000),allDay:first.allDay};
    if(first.allDay!==end.allDay||end.ms<=dateStart)throw Error();
    const skip=new Set((fields.get('EXDATE')||[]).flatMap(([vs,params])=>vs.split(',').map(v=>parseTime(v,params).ms)));
    const starts=[];
    if(!fields.has('RRULE'))starts.push(dateStart);
    else{
      const rule=Object.fromEntries(value('RRULE').split(';').map(s=>s.split('=')));
      const count=Number(rule.COUNT||0),interval=Number(rule.INTERVAL||1);
      const until=rule.UNTIL?parseTime(rule.UNTIL):null;
      if(rule.FREQ!=='WEEKLY'||!Number.isInteger(interval)||interval<1||interval>52||rule.WKST&&rule.WKST!=='MO'||
         !Number.isInteger(count)||count<0||count>104||!count&&!until||count&&until||
         Object.keys(rule).some(k=>!['FREQ','COUNT','INTERVAL','BYDAY','UNTIL','WKST'].includes(k)))throw Error();
      const firstDay=(new Date(dateStart+OFFSET).getUTCDay()+6)%7;
      const indexes=rule.BYDAY?rule.BYDAY.split(',').map(n=>['MO','TU','WE','TH','FR','SA','SU'].indexOf(n)):[firstDay];
      // A UTC BYDAY can be a different weekday on campus.
      if(indexes.includes(-1)||!indexes.includes(firstDay)||rule.BYDAY&&value('DTSTART').endsWith('Z')&&day(dateStart)!==iso(dateStart).slice(0,10))throw Error();
      const max=until?until.ms+(until.allDay?DAY-1:0):Infinity;
      if(until&&max>dateStart+731*DAY)throw Error();
      for(let i=0;i<=731;i++){
        const ms=dateStart+i*DAY;
        if(ms>max||count&&starts.length>=count)break;
        if(Math.floor((i+firstDay)/7)%interval===0&&indexes.includes((i+firstDay)%7))starts.push(ms);
      }
      if(starts.length>104||!starts.length||count&&starts.length<count)throw Error();
    }
    return starts.filter(ms=>!skip.has(ms)).map(ms=>plan({title:unescapeIcs(value('SUMMARY')),
      place:unescapeIcs(value('LOCATION')),note:unescapeIcs(value('DESCRIPTION')),
      start:ms,end:ms+end.ms-dateStart,allDay:first.allDay}));
  }
  function importICS(raw){
    const lines=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').split('\n');
    if(lines[0].trim().toUpperCase()!=='BEGIN:VCALENDAR'||!lines.some(x=>x.trim().toUpperCase()==='END:VCALENDAR'))throw Error();
    const result=[],seen=new Set(),events=[],exceptions=new Set();
    let fields=null,nested=0,skipped=0,duplicates=0;
    for(const line of lines){
      if(line.toUpperCase()==='BEGIN:VEVENT'){fields=new Map();nested=0;continue;}
      if(!fields)continue;
      if(line.toUpperCase()==='END:VEVENT'){
        if(fields.has('RECURRENCE-ID'))exceptions.add(fields.get('UID')?.[0]?.[0]);
        events.push(fields);fields=null;continue;
      }
      if(/^BEGIN:/i.test(line)){nested++;continue;}
      if(/^END:/i.test(line)){nested--;continue;}
      if(nested)continue;
      const n=line.indexOf(':');if(n<=0)continue;
      const params=line.slice(0,n),key=params.split(';')[0].toUpperCase(),entries=fields.get(key)||[];
      entries.push([line.slice(n+1),params]);fields.set(key,entries);
    }
    for(const fields of events){
      try{
        if(exceptions.has(fields.get('UID')?.[0]?.[0]))throw Error();
        for(const p of expand(fields)){
          const signature=key(item({...p,id:p.clientId},true));
          if(seen.has(signature)){duplicates++;continue;}
          seen.add(signature);result.push(p);
        }
      }catch{skipped++;}
      if(result.length>500)throw Error();
    }
    return {result:result.sort((x,y)=>stamp(x.starts_at)-stamp(y.starts_at)),skipped,duplicates};
  }


  const btn=(action,label,cls='',extra='')=>`<button type="button" data-ev="${action}" class="ev-btn ${cls}" ${extra}>${label}</button>`;
  const arrow=icon('arrowRight',16);
  const when=x=>x.allDay?labels.allday:hh(x.start)+(x.hasEnd===false?'':' – '+(day(x.end)!==day(x.start)?date(day(x.end))+' ':'')+hh(x.end));
  const roomItems=()=>H.roomPlans114?.().filter(x=>x.start&&x.end&&stamp(x.end)>stamp(x.start))||[];
  const warn=msg=>`<p class="ev-warn" role="alert">${icon('mark',17)} ${esc(msg)}</p>`;
  const note=msg=>`<p class="ev-small">${esc(msg)}</p>`;
  const remindText=n=>n===0?labels.now:n===1440?t('提前一天','1 day before'):t('提前 '+n+' 分钟',n+' min before');
  const kinds={
    limited:t('限额报名','Limited places'),dropin:t('直接参加','Drop-in'),external:t('外部平台报名','External sign-up'),
    registered:t('已报名','Registered'),waitlist:t('候补中','Waitlisted'),review:t('变更待确认','Review changes')
  };
  const kindOf=x=>({LIMITED:'limited',DROPIN:'dropin',EXTERNAL:'external'})[x.row.mode_name];
  const matchKind=(x,k)=>!k||(!x.personal&&(k==='review'?needsConfirmation(x):k==='registered'?seat(x)==='IN':
    k==='waitlist'?seat(x)==='WAIT':kindOf(x)===k));
  const badge=x=>x.cancelled?t('已取消','Cancelled'):seat(x)==='IN'?kinds.registered:seat(x)==='WAIT'?kinds.waitlist:
    x.personal?labels.plan:x.mine?t('已收藏','Saved'):kinds[kindOf(x)]||labels.event;
  const listStatus=x=>{
    if(x.personal||x.cancelled)return '';
    const meta=[];
    if(needsConfirmation(x))meta.push('<b>'+kinds.review+'</b>');
    if(x.row.members_only)meta.push(t('仅成员','Members only'));
    if(ended(x))meta.push(t('已结束','Ended'));
    else if(!attending(x)){
      if(x.mine&&kindOf(x))meta.push(kinds[kindOf(x)]);
      if(x.row.deadline)meta.push(deadlinePassed(x)?t('报名截止','Registration closed'):
        t('截止 ','By ')+date(day(x.row.deadline))+' '+hh(x.row.deadline));
    }
    return meta.map(v=>'<span>'+v+'</span>').join('');
  };
  H.pages.events=async(root,params)=>{
    const ctx=account(), $=s=>root.querySelector(s);
    root.className='ev114';
    let first=validDay(params.get('week'))?params.get('week'):validDay(params.get('day'))?params.get('day'):today();
    let active=validDay(params.get('day'))?params.get('day'):'';
    if(active&&(active<first||active>=shift(first,7)))first=active;
    const modes=['all','campus','mine'];
    let view=modes.includes(params.get('view'))?params.get('view'):'all';
    let q=text(params.get('q')).slice(0,120);
    const choices=!ctx.connected?[]:ctx.signed?Object.keys(kinds):['limited','dropin','external'];
    let kind=choices.includes(params.get('kind'))?params.get('kind'):'';
    const rawId=params.get('id')||'',requested=/^\d+$/.test(rawId)?'e:'+rawId:rawId;
    let data,busy=false,totalRead=50,filterId=null;
    const filters=()=>({view,...q?{q}:{},...kind?{kind}:{}});
    const base=()=>({week:first,...filters(),...active?{day:active}:{}});
    const back=()=>btn('back',icon('arrowLeft',17)+t('返回日程','Back to schedule'),'ev-link');
    const render=html=>{root.innerHTML=html+'<div class="ev-status" role="status" aria-live="polite"></div>';};
    const status=msg=>{const node=$('.ev-status');if(node){node.textContent=msg;if(msg)node.scrollIntoView({block:'nearest'});}};
    const run=async(fn,button)=>{
      if(busy||!root.isConnected)return;
      busy=true;if(button)button.disabled=true;
      try{ctx.guard();await fn();}
      catch(e){if(root.isConnected)status(message(e));}
      finally{busy=false;if(button)button.disabled=false;}
    };
    const navigate=(params)=>{if(root.isConnected)go('events',params);};
    const open=(id,day)=>navigate({...base(),id,...day?{day}:{}});
    const after=(d,id='')=>{
      changed();navigate({day:d,view:'mine',...id?{id}:{}});
    };
    const clashes=(x,others=data.rows)=>dedup(others.filter(y=>y.mine).concat(roomItems())).filter(y=>overlaps(x,y));
    const info=list=>list.length?warn(t('重叠的安排有 ','Overlaps with ')+list.slice(0,3).map(x=>x.title+' ('+hh(x.start)+')').join(' · ')+(list.length>3?' …':'')):'';
    const offline=()=>ctx.signed?t('私人日程与账号同步。','Private plans sync with your account.'):
      ctx.connected?t('访客日程仅保存在此浏览器。','Guest plans stay in this browser.'):
        t('本机模式。私人日程保存在此浏览器，连接校园服务后可查看活动。','Local mode. Plans stay in this browser. Connect to campus services for events.');
    const heading=(title,sub,tools='')=>`<div class="ev-head"><div><h1>${title}</h1><p>${esc(sub)}</p></div><div class="ev-tools">${tools}</div></div>`;
    function vault(state){
      if(ctx.signed||!root.isConnected)return;
      const {issue,raw,mirror,copy,rows}=state;
      const available=issue?copy:rows;
      const count=available?.length||0;
      const action=(name,caption,primary=false)=>`<button type="button" class="ev-btn ${primary?'ev-primary':''}" data-safe="${name}">${caption}</button>`;
      const replace=async next=>{
        if(!confirm(t('即将替换本机无法读取的日程。若需要原始记录，请先下载原始文件。','Replace the unreadable local calendar? Download the original file first if you need it.')))return;
        await locked(witness=>{
          ctx.guard();
          if(storageRead(guestKey)!==raw||storageRead(mirrorKey)!==mirror)fail(labels.stale);
          commitGuest(raw,next,witness);
        });
        changed();
        navigate({view:'mine',week:next.length?day(next[0].starts_at):today()});
        toast(t('已恢复本机日程。','Local calendar restored.'));
      };
      render((issue?btn('refresh',icon('refresh',16)+t('刷新重试','Refresh and retry'),'ev-link'):back())+`
        <section class="ev-detail ev-panel ev-vault">
          ${heading(labels.backup,t('仅限本机访客日程。备份包含所有日期的标题、地点、备注和提醒。','Local guest plans only. Backups include titles, places, notes and reminders across all dates.'))}
          ${issue?warn(issue):mirrorLimited?warn(labels.noMirror):''}
          <section class="ev-backup-card"><div>
            <h2>${issue?t('可恢复的副本','Recovery copy'):t('全部本机日程','All local plans')}</h2>
            ${note(count?t('共 '+count+' 项。请妥善保管下载文件。',count+' local '+(count===1?'plan':'plans')+'. Keep your download private.'):
                issue?t('没有可恢复的日程副本。','No local recovery copy is available.'):t('保存日程后可以导出。','Save a plan to enable downloads.'))}
          </div>
          <div class="ev-tools">
            ${issue&&count?action('recover',t('恢复本机副本','Recover local copy'),true):''}
            ${count?action('download',icon('download',16)+t('下载备份','Download backup'),!issue):''}
            ${issue&&raw!==null?action('original',t('下载原始文件','Save original file')):''}
            ${issue&&!count?action('empty',t('从空白日程开始','Start empty')):''}
          </div></section>
          <h2>${t('从备份文件恢复','Restore from file')}</h2>
          ${note(issue?t('请先保存原始文件。确认恢复后，备份中的日程将替换当前无法读取的记录。','Save the original file first. Restoring replaces unreadable local records after confirmation.'):
            t('只补充缺少的日程。标题、时间和地点相同的安排保留本机版本。','Only missing plans are added. If title, time and location match, the local version is kept.'))}
          <label class="ev-file">${t('选择 DKU 日程 JSON 备份','Choose a DKU calendar JSON file')}
            <input type="file" accept=".json,application/json" data-safe="file">
          </label>
          ${note(t('文件上限 10 MB。内容只在浏览器中处理，不会提交账号或上传。','Up to 10 MB. Processed in this browser only. Nothing is uploaded or added to an account.'))}
          <div class="ev-preview" aria-live="polite"></div>
        </section>`);
      const bind=(name,fn)=>{
        const b=$('[data-safe='+name+']');
        if(b)b.onclick=()=>run(fn,b);
      };
      bind('recover',()=>replace(copy));
      bind('empty',()=>replace([]));
      bind('download',async()=>{
        const all=issue?copy:(await guestState()).rows;
        ctx.guard();if(!all.length)fail(labels.stale);
        downloadBackup(backupJSON(all),'DKU-plans-'+today()+'.json');
      });
      bind('original',()=>downloadBackup(raw,'DKU-original-'+today()+'.json'));
      const input=$('[data-safe=file]'),preview=$('.ev-preview');
      input.onchange=()=>run(async()=>{
        preview.replaceChildren();status('');
        const file=input.files[0];
        if(!file)return;
        const bad=t('未能验证这份备份。请使用完整的 DKU 日程 JSON 文件，原日程未改变。','Cannot verify this backup. Choose a complete DKU calendar JSON file. Existing plans are unchanged.');
        let incoming;
        try{
          if(file.size>10*1024*1024||!/\.json$/i.test(file.name))throw Error();
          incoming=parseBackup(await file.text());
        }catch{return status(bad);}
        ctx.guard();
        if(!root.isConnected)return;
        const fresh=newRows(issue?[]:(await guestState()).rows,incoming);
        const count=fresh.length,skipped=incoming.length-count;
        preview.innerHTML=`<h2>${t('待恢复','Ready to restore')} · ${count}</h2>
          ${note(t('跳过 '+skipped+' 项重复安排。','Skipped '+skipped+' duplicate plans.'))}
          ${count?`<ol>${fresh.slice(0,6).map(r=>`<li>${day(r.starts_at)} · ${esc(r.title)}</li>`).join('')}</ol>
          ${count>6?note(t('另有 '+(count-6)+' 项','And '+(count-6)+' more')):''}
          ${action('restore',issue?t('恢复备份','Restore backup'):t('补充缺少的日程','Add missing plans'),true)}`:''}`;
        bind('restore',async()=>{
          if(issue){
            const local=[];for(const row of fresh)putGuest(local,row);
            return replace(local);
          }
          const added=await mutateGuest(ctx,existing=>{
            const rows=newRows(existing,fresh);
            for(const row of rows)putGuest(existing,row);
            return rows;
          });
          if(!added.length)return status(t('日程已存在，无需重复恢复。','All plans already exist.'));
          changed();navigate({view:'mine',week:day(added[0].starts_at)});
          toast(t('已恢复 '+added.length+' 项日程。','Restored '+added.length+' plans.'));
        });
      },input);
    }

    async function load(){
      render(note(t('正在读取活动与日程…','Loading your schedule…')));
      try{
        if(params.get('view')==='backup'&&!ctx.signed)return vault(await guestState());
        let outside=null;
        if(ctx.connected&&/^e:\d+$/.test(requested)){
          try{outside=await H.api('events/'+requested.slice(2));}catch(e){if(e.status!==404)throw e;}
          if(valid(outside)&&!within(item(outside,false),first,7)){first=active=day(outside.starts_at);}
        }
        data=await read(ctx,first);
        if(!root.isConnected)return;
        if(valid(outside)){
          const current=data.rows.find(x=>x.id===requested);
          // Do not combine an older detail page with a newer agenda snapshot.
          if(current&&Number(current.row.revision)>Number(outside.revision))fail(labels.stale);
          const extra=item({...current?.row,...outside},false,data.alarms);
          if(current)Object.assign(current,extra);else data.rows.push(extra);
        }
        if(requested){
          filterId=requested.startsWith('e:')&&!valid(outside)?null:data.rows.find(x=>x.id===requested);
          if(filterId)detail(filterId);
          else render(back()+warn(t('这项安排可能已移除或不在这一周。','This item was removed or lies outside the selected week.')));
        }else if(params.get('view')==='add')form();
        else if(params.get('view')==='import')importPage();
        else list();
      }catch(e){
        if(e.recovery&&!ctx.signed)return vault(e.recovery);
        render(heading(labels.mine,labels.timezone)+warn(message(e))+btn('refresh',t('刷新','Refresh'),'ev-primary'));
      }
    }
    const slot=()=>active||first;
    function list(){
      const title=t('活动与日程','Events & schedule');
      const actions=btn('add',icon('plus',17)+labels.add,'ev-primary')+btn('import',icon('file',16)+labels.imp);
      render(heading(title,labels.timezone+' · '+offline(),actions)+`
        <div class="ev-main">
          <section class="ev-panel">
            <div class="ev-tools ev-range">${btn('prev',icon('chevron-left',20),'',`aria-label="${t('上一周','Previous week')}"`)}
              <strong>${date(first)} – ${date(shift(first,6))}</strong>
              ${btn('next',icon('chevron-right',20),'',`aria-label="${t('下一周','Next week')}"`)}
              ${btn('today',labels.today)}<input type="date" class="ev-date" aria-label="${t('跳到日期','Jump to date')}" value="${slot()}"></div>
            <div class="ev-days"></div>
            <div class="ev-filter">
              <div class="ev-tabs">${modes.map(k=>btn('view',labels[k],'',`data-view="${k}"`)).join('')}</div>
              <label class="ev-query">${icon('search',16)}<input type="search" maxlength="120" value="${esc(q)}" placeholder="${t('搜索这周的安排','Search this week')}" aria-label="${t('搜索这周的安排','Search this week')}"></label>
            </div>
            ${choices.length?`<div class="ev-kinds">
              <label>${icon('users',17)} ${t('参与方式','Participation')}
                <select name="kind">${['',...choices].map(k=>`<option value="${k}" ${kind===k?'selected':''}>${k?kinds[k]:t('全部','Any')}</option>`).join('')}</select>
              </label>
              ${btn('sync',icon('refresh',16)+t('刷新','Refresh'),'ev-link')}
            </div>`:''}
            <div class="ev-list"></div>
          </section>
          <aside class="ev-rail">
            <section class="ev-count"></section>
            ${ctx.signed?'':`<section class="ev-panel ev-safety">
              <h2>${t('本机日程','Local plans')}</h2>
              ${mirrorLimited?warn(labels.noMirror):note(t('所有日期的日程、备注和提醒都可备份到文件。','Save plans, notes and reminders from all dates to a file.'))}
              ${btn('backup',icon('download',16)+labels.backup)}
            </section>`}
            <section class="ev-panel ev-side">
              <h2>${t('常用入口','Quick links')}</h2>
              <a href="#rooms">${icon('school',19)}${t('查找教室','Find a room')}${arrow}</a>
              <a href="#notices">${icon('bell',19)}${t('查看公告','Check notices')}${arrow}</a>
              <a href="#clubs">${icon('users',19)}${t('探索社团','Explore clubs')}${arrow}</a>
              ${(ctx.signed&&(H.me.role==='DEVELOPER'||H.me.profile?.organizes))?`<a href="/#event-edit">${icon('plus',19)}${t('发布活动','Publish event')}${arrow}</a>`:''}
              ${ctx.connected?`<a href="/#agenda/${slot()}">${icon('calendar',19)}${t('校园手记日历','Journal calendar')}${arrow}</a>`:''}
            </section>
          </aside>
        </div>`);
      const input=$('.ev-query input');
      input.oninput=()=>{q=input.value.trim();draw();};
      if(choices.length)$('[name=kind]').onchange=e=>{kind=e.target.value;draw();};
      $('.ev-date').onchange=e=>{if(validDay(e.target.value))navigate({...filters(),day:e.target.value});};
      draw();
    }
    const duration=x=>Math.round((stamp(x.end)-stamp(x.start))/60000);
    const mine=()=>data.rows.filter(x=>x.mine&&!x.cancelled);
    let limit=40,calendar=null;
    function buildCalendar(){
      // Filtering does not change times or conflicts. Build the week index
      // once per dataset, including meetings that span several campus days.
      const personal=mine(),week=days(first),firstMidnight=midnight(first);
      const busySet=new Set();
      const occupied=dedup(personal.concat(roomItems())).sort(chronological);
      let last=null;
      for(const x of occupied){
        if(last&&overlaps(x,last)){busySet.add(x.id);busySet.add(last.id);}
        if(!last||stamp(x.end)>stamp(last.end))last=x;
      }
      const indexed=data.rows.map(x=>{
        const a=Math.max(0,Math.floor((stamp(x.start)-firstMidnight)/DAY));
        const b=Math.min(7,Math.ceil((stamp(x.end)-firstMidnight)/DAY));
        const query=[x.title,x.place,x.row.organizer,x.row.gate,x.note].join(' ').toLowerCase().normalize('NFKC');
        return {x,a,b,query};
      });
      return {personal,week,occupied,busySet,indexed};
    }
    function draw(keepLimit=false){
      if(!keepLimit)limit=40;
      const search=q.toLowerCase().normalize('NFKC');
      calendar??=buildCalendar();
      const {personal,week,occupied,busySet,indexed}=calendar;
      const counts=new Uint32Array(7),selected=week.indexOf(active),filtered=[];
      for(const {x,a,b,query} of indexed){
        if((view==='mine'&&!x.mine)||(view==='campus'&&x.personal)||!matchKind(x,kind)||search&&!query.includes(search))continue;
        for(let i=a;i<b;i++)counts[i]++;
        if(selected<0||selected>=a&&selected<b)filtered.push(x);
      }
      const hasOverlap=x=>x.mine?busySet.has(x.id):occupied.some(y=>overlaps(x,y));
      $('.ev-days').innerHTML=week.map((d,i)=>{
        const n=counts[i];
        const count=n?(n>99?'99+':n):'';
        return btn('day',`<small>${d===today()?labels.today:weekday(d)}</small><b>${Number(d.slice(8))}</b><em>${count}</em>`,
          d===today()?'ev-today':'',`data-day="${d}" aria-pressed="${d===active}" aria-label="${date(d)} · ${n}"`);
      }).join('');
      root.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
      const alert=personal.filter(x=>x.remind&&stamp(x.remind)<=Date.now()&&stamp(x.end)>Date.now());
      const next=personal.find(x=>stamp(x.end)>Date.now());
      const totals=personal.filter(x=>busySet.has(x.id)).length;
      $('.ev-count').innerHTML=`<h2>${t('本周日程','This week')}</h2>
         <div><b>${personal.length}</b> ${t('项安排','plans')} <span>${totals?t(totals+' 项时间冲突',totals+' overlapping'):t('暂无冲突','No conflicts')}</span></div>
         ${next?`<button type="button" data-ev="detail" data-id="${esc(next.id)}" class="ev-up">
           <small>${t('接下来','Up next')} · ${date(day(next.start))} ${hh(next.start)}</small><strong>${esc(next.title)}</strong></button>`:''}
         ${alert.slice(0,4).map(x=>btn('detail',icon('bell',16)+esc(x.title),'ev-up',`data-id="${esc(x.id)}"`)).join('')}
         ${btn('exportWeek',icon('download',16)+t('导出这周的日程','Export this week'),'',personal.length?'':'disabled')}`;
      let group='';
      const list=filtered.slice(0,limit).map(x=>{
        const d=active||(day(x.start)<first?first:day(x.start));
        let head='';
        if(d!==group){
          group=d;head=`<h2>${date(d)} <span>${weekday(d)}</span></h2>`;
        }
        return head+`<button type="button" class="ev-item ${x.cancelled?'ev-muted':''}" data-ev="detail" data-id="${esc(x.id)}">
          <time>${x.allDay?labels.allday:hh(x.start)}${!x.allDay&&x.hasEnd?`<small>${hh(x.end)}${day(x.start)!==day(x.end)?' +':''}</small>`:''}</time>
          <span class="ev-content"><strong>${esc(x.title)}</strong><small>${esc([x.place,x.row.organizer].filter(Boolean).join(' · '))}</small>
            <span class="ev-meta"><span>${badge(x)}</span>${listStatus(x)}${x.remind?icon('bell',15):''}${hasOverlap(x)?`<b>${labels.conflict}</b>`:''}</span>
          </span>${icon('chevron-right',17)}</button>`;
      }).join('');
      const empty=`<div class="ev-empty">${icon('calendar',32)}
          <h2>${q||kind?t('没有匹配的安排','No matching plans'):view==='campus'?t('所选时段暂无活动','No events for these dates'):t('这段时间还没有安排','No plans for these dates')}</h2>
          <p>${q||kind?t('换一个筛选条件或日期再试试。','Try a different filter or date.'):t('把课程、自习或社团见面会放进日程，时间重叠时会有标记。','Add a class, study session or club meeting. We’ll flag time conflicts.')}</p>
          ${q||kind?btn('reset',t('清除筛选','Clear filters')):btn('add',icon('plus',16)+labels.add,'ev-primary')}</div>`;
      $('.ev-list').innerHTML=`<div class="ev-listhead"><small aria-live="polite">${active?date(active):t('七天','7 days')} · ${filtered.length} ${t('项','items')}</small>
        ${active?btn('allDays',t('显示整周','Show full week'),'ev-link'):''}</div>`+
        (list||empty)+(filtered.length>limit?btn('expand',t('继续查看 · 还剩 '+(filtered.length-limit)+' 项','Show more · '+(filtered.length-limit)+' left')):'')+
        (data.more&&filtered.length<=limit?btn('more',t('载入更多活动','Load more events')):'');
    }
    const seatLabels={
      join:t('报名参加','Register'),queue:t('加入候补','Join waitlist'),
      leave:t('取消报名','Cancel registration'),unqueue:t('退出候补','Leave waitlist'),
      confirm:t('确认新安排','Confirm changes'),refresh:t('刷新状态','Refresh status'),
      full:t('名额已满','Full'),closed:t('报名已截止','Registration closed'),
      ended:t('活动已结束','Event ended'),cancelled:t('活动已取消','Event cancelled')
    };
    const actionLabel=(x,action)=>action==='leave'?(seat(x)==='WAIT'?seatLabels.unqueue:seatLabels.leave):
      action==='join'&&x.row.availability==='full'?seatLabels.queue:seatLabels[action];
    const offer=x=>ctx.signed&&ctx.connected&&x.row.mode_name==='LIMITED'&&!x.cancelled&&!ended(x)&&
      !attending(x)&&!deadlinePassed(x)&&x.row.seat&&x.row.revision!=null&&
      (['open','few'].includes(x.row.availability)||(x.row.availability==='full'&&x.row.waitlist));
    function registration(x){
      if(x.personal||!ctx.connected||!kindOf(x))return '';
      const r=x.row,full=r.availability==='full',wait=seat(x)==='WAIT',review=needsConfirmation(x);
      const capacity=r.capacity?t('共 '+Number(r.capacity)+' 个名额',Number(r.capacity)+(Number(r.capacity)===1?' place total':' places total')):'';
      const facts=[r.members_only?t('仅限频道成员','Members only'):'',capacity,
        r.deadline?t('报名截止 ','Deadline ')+local(r.deadline).replace('T',' '):''].filter(Boolean);
      const sync=btn('seatRefresh',icon('refresh',16)+seatLabels.refresh,'ev-link');
      let title='',help='',buttons='',tone='neutral';
      if(x.cancelled)title=seatLabels.cancelled;
      else if(ended(x))title=seatLabels.ended;
      else if(r.mode_name==='DROPIN'){
        title=t('直接参加，无需报名','Drop in without registering');
        help=t('按主办方说明前往现场即可。','Follow the host’s instructions when you arrive.');
      }else if(r.mode_name==='EXTERNAL'){
        title=deadlinePassed(x)?seatLabels.closed:kinds.external;
        help=t('报名、查询和取消均由主办方在外部平台处理。','The organizer handles registration, status and cancellation on an external site.');
        if(!deadlinePassed(x)&&r.signup_url){
          try{
            const target=new URL(r.signup_url);
            if(target.protocol==='https:'&&!target.username&&!target.password)
              buttons=`<a href="${esc(target.href)}" class="ev-btn ev-primary" target="_blank" rel="noopener noreferrer">${esc(target.hostname)} ${icon('external',16)}</a>`;
          }catch{/* The journal still provides the organizer's instructions. */}
        }
      }else if(attending(x)&&ctx.signed){
        title=review?kinds.review:wait?kinds.waitlist:t('已获得名额','Registration confirmed');
        tone=review||wait?'amber':'green';
        help=wait?(deadlinePassed(x)?t('报名已截止，候补未转正。','Registration has closed. No place was assigned.'):
          t('如在截止前有空位，系统会按顺序自动转为已报名。','If a place opens before the deadline, the next person in line is registered automatically.')):
          t('活动已加入我的日程。','This event is in My schedule.');
        if(review)buttons+=btn('seatConfirm',icon('check',17)+seatLabels.confirm,'ev-primary');
        buttons+=btn('seatLeave',actionLabel(x,'leave'),'ev-danger');
      }else if(deadlinePassed(x))title=seatLabels.closed;
      else if(full&&!r.waitlist)title=seatLabels.full;
      else{
        title=full?t('名额已满，开放候补','Full · waitlist open'):r.availability==='few'?
          t('仅剩少量名额','Few places left'):t('限额报名','Limited places');
        tone=full?'amber':'neutral';
        if(!ctx.signed){
          if(H.account115){
            help=t('当前为访客。登录项目账号后，可在本页报名。','Guest mode. Sign in to your project account to register here.');
            buttons=btn('seatLogin',icon('users',17)+t('登录','Sign in'),'ev-primary');
          }else help=t('当前为访客。请先在校园手记登录，再刷新本页报名。','Guest mode. Sign in through the campus journal, then refresh to register.');
        }
        else if(offer(x)){
          help=seat(x)==='LEFT'?t('已退出，可重新申请。','You left this event. You can apply again.'):
            full?t('候补成功后，若有空位，系统将自动补位。','Waitlisted students are registered automatically as places open.'):
            t('报名结果以提交时的名额为准。','Availability is checked when you submit.');
          buttons=btn('seatJoin',icon('users',18)+actionLabel(x,'join'),'ev-primary');
        }else help=t('请刷新查看最新名额。','Refresh to check current availability.');
      }
      const latest=r.history?.find(h=>h.version===r.revision);
      const reason=latest?.reason||r.reason;
      const change=review||reason?`<div class="ev-change">
        <strong>${t('主办方更新','Organizer update')}</strong>
        ${reason?`<p>${esc(reason)}</p>`:''}
        ${review?note(t('请核对上方的最新时间、地点和入口，再确认新安排。','Review the current time, venue and entrance above before confirming.')):''}
        </div>`:'';
      return `<section class="ev-seat ev-${tone}" tabindex="-1" data-seat="${esc(seat(x))}" aria-labelledby="ev-seat-heading">
          <div class="ev-seat-head"><h2 id="ev-seat-heading">${icon(tone==='green'?'check':tone==='amber'?'clock':'users',20)} ${esc(title)}</h2>
          ${sync}</div>
          ${facts.length?note(facts.join(' · ')):''}
          ${help?`<p class="ev-seat-help">${esc(help)}</p>`:''}
          ${change}
          ${buttons?`<div class="ev-tools ev-seat-buttons">${buttons}</div>`:''}
          <div class="ev-decision" aria-live="polite"></div>
        </section>`;
    }
    function decide(x,action){
      const leaving=action==='leave',waiting=seat(x)==='WAIT',full=x.row.availability==='full';
      if(leaving?!attending(x):!offer(x))return;
      const help=leaving?(waiting?
        t('退出后将失去当前候补顺序。','You’ll lose your place in the queue.'):
        t('取消后立即释放名额，重新报名可能没有空位。','Your place will be released immediately. It may be taken before you return.')):
        full?t('候补不保证有名额。轮到你时将自动报名。','A place is not guaranteed. You’ll be registered automatically when it’s your turn.'):
        x.row.waitlist?t('若提交时名额已满，将加入候补队列。有空位时自动报名。','If the event fills up, you’ll join the waitlist and be registered automatically when a place opens.'):
        t('确认报名后，活动会出现在我的日程。','Registering adds this event to My schedule.');
      $('.ev-seat-buttons').hidden=true;
      $('.ev-decision').removeAttribute('role');
      $('.ev-decision').innerHTML=`<h3>${esc(actionLabel(x,action))} · ${esc(x.title)}</h3>
        <p>${day(x.start)} ${when(x)} · ${esc([x.place,x.row.gate].filter((v,i,a)=>v&&i===a.indexOf(v)).join(' · '))}</p>
        <p>${esc(help)}</p>
        ${leaving&&(x.row.saved||x.alarm)?note(t('收藏和提醒需要单独移除。','Saved plans and reminders are managed separately.')):''}
        <div class="ev-tools">${btn('seatSubmit',leaving?t('确认退出','Confirm withdrawal'):full?t('确认候补','Confirm waitlist'):t('确认报名','Confirm registration'),leaving?'ev-danger':'ev-primary',`data-action="${action}"`)}
          ${btn('seatBack',t('再想想','Go back'),'',`data-action="${action}"`)}</div>`;
      $('[data-ev=seatBack]').focus();
    }
    async function updateSeat(x,action){
      // A person on the waitlist may already have been promoted in another
      // tab. Recheck the seat and revision before releasing or accepting it.
      const path='events/'+x.row.id;
      const announce=msg=>{
        const box=$('.ev-decision');
        if(!box)return;
        box.setAttribute('role','status');
        box.innerHTML=`<p>${icon('check',16)} ${esc(msg)}</p>`;
      };
      const stale=t('活动或名额已更新，请核对最新状态后再操作。','This event or your status changed. Review the latest details before trying again.');
      const reload=async(msg='')=>{
        if(!root.isConnected)return;
        await load();
        const panel=$('.ev-seat');
        if(!panel)return;
        if(msg)panel.querySelector('.ev-decision').innerHTML=warn(msg);
        panel.focus({preventScroll:true});
        panel.scrollIntoView({block:'nearest'});
      };
      if(action==='refresh')return reload();
      if(!ctx.signed||!ctx.connected||x.personal||x.row.mode_name!=='LIMITED'||!['join','confirm','leave'].includes(action))return;
      if(x.cancelled||ended(x)||(action==='join'?!offer(x):!attending(x))||action==='confirm'&&!needsConfirmation(x))return reload(stale);
      try{
        const latest=await H.api(path);
        await ctx.verify();
        if(!root.isConnected)return;
        if(latest.revision!==x.row.revision||latest.seat!==seat(x)||latest.cancelled||latest.ended||
          action==='join'&&(latest.availability==='full')!==(x.row.availability==='full'))return reload(stale);
        const result=await H.api(path+'/enrol','POST',{action,revision:x.row.revision,clientId:safeId()});
        if(!(action==='leave'?result?.state==='LEFT':['IN','WAIT'].includes(result?.state)))throw Error();
        await ctx.verify();
        changed();
        await reload();
        if(root.isConnected&&filterId&&seat(filterId)===result.state){
          if(action==='confirm'&&!needsConfirmation(filterId))announce(t('新安排已确认。','Changes confirmed.'));
          if(action==='leave')announce(t('已退出活动。','You left the event.'));
        }
      }catch(e){
        if(!root.isConnected)return;
        if(e.status===409||e.status===404)return reload(e.status===404?labels.changed:
          t('操作未生效。请核对活动变更、报名截止时间或频道状态。','No change was made. Check for updates, a closed deadline or an archived channel.'));
        if(e.status===403)return reload(t('当前账号无法报名。请刷新登录状态或联系频道负责人。','This account cannot register. Refresh your session or contact the channel owner.'));
        if(e.message===labels.changed||e.status===401){
          render(warn(labels.changed)+btn('refresh',t('重新加载','Reload'),'ev-primary'));return;
        }
        // A dropped response may follow a committed operation. Never report
        // success locally or submit a second request on the user's behalf.
        render(back()+warn(t('未能确认报名结果。请重新加载，查看服务器记录。','Could not verify the outcome. Reload to see your current registration.'))+
          btn('refresh',t('重新加载','Reload'),'ev-primary'));
      }
    }
    function detail(x){
      const row=x.row,closed=x.cancelled||stamp(x.end)<=Date.now();
      const place=[...new Set([x.place,text(row.gate)].filter(Boolean))].join(' · ')||t('未填写地点','No location given');
      const manage=x.personal?btn('edit',labels.edit,'ev-primary')+btn('remove',labels.remove,'ev-danger'):
        ctx.signed?btn('bookmark',icon('bookmark',17)+(row.saved?t('取消收藏','Remove from saved'):t('收藏到日程','Save to schedule')),'ev-primary',closed&&!row.saved?'disabled':''):
          btn('copy',t('复制为本机日程','Copy to local schedule'),'ev-primary',closed?'disabled':'');
      const lead=x.alarm?.lead_min??(x.remind?Math.max(0,Math.round((stamp(x.start)-stamp(x.remind))/60000)):15);
      const reminders=(x.mine||x.alarm)&&!closed?`<div class="ev-reminder">
         <h2>${icon('bell',18)} ${labels.reminder}</h2>
         ${x.remind?`<p>${date(day(x.remind))} ${hh(x.remind)}</p>`:''}
         <div class="ev-tools"><select aria-label="${labels.reminder}" name="minutes">${[...new Set([0,5,10,15,30,60,1440,lead])].map(v=>`<option value="${v}" ${v===lead?'selected':''}>${remindText(v)}</option>`).join('')}</select>
         ${btn('alarm',t('设置提醒','Set reminder'))}${x.alarm||x.remind&&x.personal?btn('cancelAlarm',t('移除提醒','Remove reminder'),'ev-link'):''}</div>
         ${note(t('提醒会显示在今日页和日程中。导出日历后可用设备提醒。','Reminders appear in Today and your schedule. Export to your calendar for device alerts.'))}</div>`:'';
      render(back()+`<div class="ev-detail ev-panel">
        <div class="ev-kicker">${badge(x)} · ${labels.timezone}</div>
        <h1>${esc(x.title)}</h1>
        <p>${icon('calendar',18)} ${day(x.start)} ${when(x)} ${x.allDay&&duration(x)>1440?'– '+day(stamp(x.end)-1):''}</p>
        <p>${icon('map-pin',18)} ${esc(place)}
          ${H.location114?.(x.place)?`<a class="at-jump" href="${esc(H.location114(x.place))}">${t('看路线','View route')}${icon('arrowRight',14)}</a>`:''}</p>
        ${[row.organizer,(en?row.intro_en:row.intro_zh)||row.intro_zh||row.intro_en,row.participation,row.access_note,row.contact,x.note].filter(Boolean).map(v=>`<p class="ev-copy">${esc(v)}</p>`).join('')}
        ${info(clashes(x))}
        ${registration(x)}
        <div class="ev-tools">${manage}${!x.cancelled?btn('export',icon('download',16)+labels.export):''}
          ${!x.personal?`<a class="ev-btn" href="/#event/${encodeURIComponent(row.id)}">${t('校园手记详情','Journal details')} ${arrow}</a>`:''}
          ${row.gate_id||row.target?`<a class="ev-btn" href="${esc(link('game',row.gate_id||row.target))}">${icon('cube',17)} ${t('在校园中查看','Find on campus')}</a>`:''}
        </div>
        ${!x.personal?note(ctx.signed?t('收藏只影响日程，不会改变报名状态。','Saving and removing a plan leave your registration unchanged.'):t('复制只保存在此浏览器，无法报名。','Copying creates a local plan only. Guests cannot register here.')):''}
        ${reminders}</div>`);
    }

    function form(x=null,copy=false){
      const prev=copy?null:x?.row;
      const initial=slot()===today()&&hh(Date.now())<'22:30'?iso(Math.max(midnight(today())+8*3600000,Math.ceil((Date.now()+1)/1800000)*1800000)):
        iso(midnight(slot())+9*3600000);
      const start=x?.start||initial,end=x?.end||iso(stamp(start)+3600000),clientIds=new Map();
      const field=(title,name,input,extra='')=>`<label class="${extra}"><span>${title}</span>${input}</label>`;
      const input=(type,name,value,extra='')=>`<input type="${type}" name="${name}" value="${esc(value)}" ${extra}>`;
      render(back()+`<section class="ev-detail ev-panel">
        ${heading(prev?labels.edit:labels.add,labels.timezone+' · '+offline())}
        <form class="ev-form">
          ${field(t('标题','Title'),'title',input('text','title',x?.title||'','required maxlength="200" autocomplete="off"'))}
          ${field(labels.place,'place',input('text','place',x?.place||'','maxlength="120" autocomplete="off"'))}
          <label class="ev-check">${input('checkbox','allday','1',x?.allDay?'checked':'')} ${labels.allday}</label>
          <div class="ev-times">
            ${field(labels.start,'start',input('datetime-local','start',local(start),'required'))}
            ${field(labels.end,'end',input('datetime-local','end',local(end),'required'))}
          </div>
          <p class="ev-small" data-all-day hidden>${t('全天日程的结束日期不计入。同一天起止默认一天。','The end date is exclusive. Matching dates make a one-day plan.')}</p>
          <div class="ev-clash"></div>
          ${field(t('备注','Notes'),'note',`<textarea name="note" maxlength="500" rows="3">${esc(x?.note||'')}</textarea>`)}
          <div class="ev-tools"><button type="submit" class="ev-btn ev-primary">${labels.save}</button>${btn('cancel',labels.cancel)}</div>
        </form>
      </section>`);
      const form=$('form'),f=form.elements;
      const readTimes=()=>{
        const allDay=f.allday.checked;
        const get=input=>input.value.slice(0,allDay?10:16)+(allDay?'T00:00':'');
        let start=get(f.start),end=get(f.end);
        if(allDay&&end===start&&validDay(start.slice(0,10)))end=shift(start.slice(0,10),1)+'T00:00';
        return {start,end,allDay};
      };
      function indicate(){
        const times=readTimes();
        const valid=stamp(times.end)>stamp(times.start);
        $('.ev-clash').innerHTML=valid?
          info(clashes({...times,id:prev?x.id:''}))+(within(times,first,7)&&day(stamp(times.end)-1)<shift(first,7)&&day(times.start)>=first?'':note(t('当前只检查所选周内的冲突。','Conflict preview covers the selected week.'))):warn(labels.invalid);
      }
      function toggle(){
        const all=f.allday.checked;
        for(const e of [f.start,f.end]){
          const v=e.value.slice(0,10);
          if(all)e.dataset.time=e.value.slice(10);
          e.type=all?'date':'datetime-local';
          e.value=v+(all?'':e.dataset.time||(e===f.start?'T09:00':'T10:00'));
        }
        $('[data-all-day]').hidden=!all;indicate();
      }
      if(f.allday.checked)toggle();else indicate();
      f.allday.onchange=toggle;
      f.start.onchange=f.end.onchange=indicate;
      f.title.focus({preventScroll:true});
      form.onsubmit=e=>{
        e.preventDefault();
        run(async()=>{
          const times=readTimes();
          const input={...times,title:f.title.value,place:f.place.value,note:f.note.value};
          const key=JSON.stringify(input);
          if(!clientIds.has(key))clientIds.set(key,safeId());
          const saved=await write(ctx,plan(input,prev||{},clientIds.get(key)));
          after(day(times.start),saved.id);
        },form.querySelector('[type=submit]'));
      };
    }
    function importPage(){
      const signed=ctx.signed;
      render(back()+`<div class="ev-detail ev-panel">
        ${heading(labels.imp,t('只读取本机 .ics 文件。预览不会上传文件或打开外部链接。','Preview a local .ics file. No file uploads or external requests.'))}
        <div class="ev-file"><input type="file" accept=".ics,text/calendar" aria-label="${labels.imp}"></div>
        ${note(t('支持单次、全天和有结束日期或次数的每周日程。支持 UTC、北京时间和无时区的本地时间（按北京时间）。不导入附件、提醒或改期例外。','Supports one-time, all-day and bounded weekly events in UTC, Shanghai time or floating campus time. Attachments, alarms and modified series are skipped.'))}
        ${note(t('文件上限 1 MB，最多展开 500 项。','File limit 1 MB, up to 500 entries after expansion.'))}
        <div class="ev-preview"></div></div>`);
      const upload=$('input[type=file]'),preview=$('.ev-preview');
      upload.onchange=()=>run(async()=>{
        preview.replaceChildren();status('');
        const file=upload.files[0];
        if(!file)return;
        const bad=t('请检查 .ics 文件是否完整且在大小限制内。','Choose a complete .ics file within the size limits.');
        if(file.size>1048576||!/\.ics$/i.test(file.name))return status(bad);
        const raw=await file.text();
        let parsed;
        try{parsed=importICS(raw);}catch{return status(bad);}
        const {result,skipped,duplicates}=parsed;
        const existing=new Set((signed?data.rows.filter(x=>x.personal):(await guestState()).rows.map(r=>item(r,true))).map(key));
        const rows=result.map(p=>item({...p,id:p.clientId},true)).filter(x=>!existing.has(key(x)));
        const limit=signed?20:500;
        preview.innerHTML=`<h2>${t('待导入','Ready to import')} · ${rows.length}</h2>
          ${note(t('跳过 '+skipped+' 组不支持的日程，过滤 '+(duplicates+result.length-rows.length)+' 个重复项。','Skipped '+skipped+' unsupported entries and '+(duplicates+result.length-rows.length)+' duplicates.'))}
          ${signed?warn(t('选中的内容将写入你的账号，最多 20 项。只与当前周的账号日程比对重复。','Selected items will sync to your account, up to 20 at a time. Duplicate checks cover the current week.')):note(t('仅添加到本机访客日程。','Import into this browser’s guest schedule.'))}
          ${rows.length?`<label class="ev-check"><input type="checkbox" class="ev-select" checked>${t('选中前 ','Select first ')}${Math.min(limit,rows.length)}</label>
          <div class="ev-checklist">${rows.map((x,i)=>`<label><input type="checkbox" value="${i}" ${i<limit?'checked':''}>
            <span><b>${esc(x.title)}</b><small>${day(x.start)} · ${when(x)} · ${esc(x.place)}</small>
            ${x.note?`<small>${esc(x.note)}</small>`:''}</span></label>`).join('')}</div>
          <div class="ev-tools">${btn('confirmImport',t('导入所选日程','Import selected'),'ev-primary')}${btn('cancel',labels.cancel)}</div>`:''}`;
        if(!rows.length)return;
        const boxes=[...preview.querySelectorAll('.ev-checklist input')];
        const select=$('.ev-select');
        select.onchange=()=>boxes.forEach((b,i)=>{b.checked=!b.disabled&&select.checked&&i<limit;});
        const confirm=$('[data-ev=confirmImport]');
        confirm.onclick=()=>run(async()=>{
          const chosen=boxes.filter(b=>b.checked&&!b.disabled);
          if(!chosen.length||chosen.length>limit)return status(t('请选择 1 至 '+limit+' 项。','Select 1 to '+limit+' entries.'));
          upload.disabled=true;
          try{
            if(signed){
              for(const box of chosen){
                if(!root.isConnected)return;
                const {id,...p}=rows[+box.value].row;
                await write(ctx,p);box.checked=false;box.disabled=true;
                changed();
              }
            }else{
              await mutateGuest(ctx,local=>{
                const known=new Set(local.map(x=>key(item(x,true))));
                for(const box of chosen){
                  const entry=rows[+box.value],signature=key(entry);
                  if(!known.has(signature)){
                    const {id,...p}=entry.row;putGuest(local,p);known.add(signature);
                  }
                }
              });
              changed();
            }
            navigate({view:'mine',week:day(rows[+chosen[0].value].start)});
            toast(t('已导入所选日程。','Selected plans imported.'));
          }finally{upload.disabled=false;}
        },confirm);
      });
    }
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-ev]');
      if(!b||b.disabled||b.dataset.ev==='confirmImport')return;
      const name=b.dataset.ev,x=filterId;
      run(async()=>{
        switch(name){
          case 'sync':navigate(base());break;
          case 'today':navigate({...filters(),day:today()});break;
          case 'prev':case 'next':navigate({...filters(),week:shift(first,name==='prev'?-7:7)});break;
          case 'day':active=active===b.dataset.day?'':b.dataset.day;draw();break;
          case 'view':view=b.dataset.view;draw();break;
          case 'reset':q=active=kind='';view='all';$('.ev-query input').value='';if(choices.length)$('[name=kind]').value='';draw();break;
          case 'allDays':active='';draw();break;
          case 'expand':{
            const last=limit;
            limit+=40;draw(true);
            root.querySelectorAll('.ev-list .ev-item')[last]?.focus({preventScroll:true});
            break;
          }
          case 'more':{
            const extra=await H.api('events?day='+first+'&days=7&offset='+totalRead);
            await ctx.verify();
            const ids=new Set(data.rows.map(x=>x.id));
            for(const row of extra)if(valid(row)&&!ids.has('e:'+row.id))data.rows.push(item(row,false,data.alarms));
            totalRead+=extra.length;data.more=extra.length===50;data.rows.sort(chronological);calendar=null;limit+=50;draw(true);break;
          }
          case 'add':navigate({...base(),view:'add'});break;
          case 'backup':if(!ctx.signed)navigate({...base(),view:'backup'});break;
          case 'import':navigate({...base(),view:'import'});break;
          case 'detail':open(b.dataset.id);break;
          case 'cancel':if(x){detail(x);break;}
          case 'back':navigate(base());break;
          case 'refresh':location.reload();break;
          case 'edit':form(x);break;
          case 'copy':form(x,true);break;
          case 'remove':
            if(!confirm(t('删除这条私人日程？','Delete this private plan?')+'\n'+x.title))break;
            await write(ctx,{...x.row,clientId:safeId(),removed:true});
            changed();navigate(base());break;
          case 'seatLogin':if(!ctx.signed&&ctx.connected)H.account115?.();break;
          case 'seatJoin':decide(x,'join');break;
          case 'seatLeave':decide(x,'leave');break;
          case 'seatBack':
            $('.ev-decision').replaceChildren();$('.ev-seat-buttons').hidden=false;
            $(b.dataset.action==='leave'?'[data-ev=seatLeave]':'[data-ev=seatJoin]').focus();break;
          case 'seatSubmit':await updateSeat(x,b.dataset.action);break;
          case 'seatConfirm':await updateSeat(x,'confirm');break;
          case 'seatRefresh':await updateSeat(x,'refresh');break;
          case 'bookmark':
            await ctx.verify();
            await H.api('events/'+x.row.id+'/save','PUT',{saved:!x.row.saved});
            ctx.guard();changed();open(x.id);break;
          case 'alarm':case 'cancelAlarm':
            await alarm(ctx,x,name==='cancelAlarm'?null:Number($('[name=minutes]').value));
            toast(name==='alarm'?t('已设置提醒','Reminder set'):t('已移除提醒','Reminder removed'));
            open(x.id);break;
          case 'export':download([x]);break;
          case 'exportWeek':if(mine().length)download(mine());break;
        }
      },b);
    });
    // Update only the guest subset of an open list. Keep edited fields and
    // account/public data untouched. Coalesce bursts from imports or other
    // tabs and preserve search text, cursor, filters and the selected day.
    let loading=true;
    if(!ctx.signed){
      let timer=0,dirty=false;
      const foreground=()=>!document.hidden&&!window.frameElement?.inert;
      const sync=()=>{
        clearTimeout(timer);timer=0;
        if(!root.isConnected||!dirty||!foreground())return;
        if(busy||loading){timer=setTimeout(sync,120);return;}
        dirty=false;
        if(!$('.ev-list')){
          if($('.ev-form')||$('.ev-preview')||filterId?.personal){
            const node=$('.ev-status');
            if(node)node.textContent=t('其他页面更新了本机日程。已保留你的输入，返回列表可查看最新内容。','Another page changed local plans. Your input is still here. Return to the list for updates.');
          }
          return;
        }
        try{
          ctx.guard();
          const state=inspectGuest();
          if(state.issue)return vault(state);
          data.rows=data.rows.filter(x=>!x.personal).concat(guestWeek(state.rows,first)).sort(chronological);
          calendar=null;
          draw(true);
        }catch(e){status(message(e));}
      };
      const schedule=e=>{
        if(e.type==='storage'&&e.key!==null&&e.key!==guestKey)return;
        dirty=true;
        if(foreground()&&!timer)timer=setTimeout(sync,90);
      };
      const resume=e=>{if(dirty||e.persisted)schedule(e);};
      window.addEventListener('storage',schedule);
      window.addEventListener('dku-agenda114',schedule);
      document.addEventListener('visibilitychange',resume);
      window.addEventListener('pageshow',resume);
      window.addEventListener('tablet-resume',resume);
      H.onLeave116?.(()=>{
        clearTimeout(timer);
        window.removeEventListener('storage',schedule);
        window.removeEventListener('dku-agenda114',schedule);
        document.removeEventListener('visibilitychange',resume);
        window.removeEventListener('pageshow',resume);
        window.removeEventListener('tablet-resume',resume);
      });
    }
    try{await load();}finally{loading=false;}
  };

})();
