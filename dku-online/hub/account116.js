// Small shared account controls, topic labels and daily actions.
(()=>{
  'use strict';
  const H=window.Hub,{t,en,icon,esc,api,link,toast,go}=H;
  const $=(n,q)=>n.querySelector(q),owner=()=>H.me?.id||0;
  const topics=H.topics115=[
    ['ASK',t('提个问题','Questions'),t('说明你想弄清的事、已查过的资料和仍有疑问的地方。','What are you trying to find out? Include what you have already checked.'),'chat'],
    ['STUDY',t('找学习搭子','Study partners'),t('写下课程、复习范围和方便的时段，不公开课表或私人联系方式。','Share your course, focus and preferred times. Leave out your full schedule and private contact details.'),'book'],
    ['TEAM',t('项目组队','Project teams'),t('项目要解决什么问题？列出需要的技能、时间投入和最近的里程碑。','Describe the problem, skills needed, time commitment and next milestone.'),'users'],
    ['LOST',t('寻物启事','Lost'),t('说明大致时间、区域和物品类别。保留可供核验的关键特征。','Give a rough time, area and item type. Keep identifying details for verification.'),'search'],
    ['FOUND',t('失物招领','Found'),t('说明物品类别和交接的服务台。请隐去证件号码、姓名和照片。','List the item type and staffed handoff point. Omit ID numbers, names and photos.'),'map-pin'],
    ['LIFE',t('生活互助','Campus life'),t('说明需要的帮助、时间范围和公共地点。请勿公开宿舍房号。','Describe the help needed, time window and public location. Leave out room numbers.'),'school']
  ];
  const button=(key,name,style='',id='')=>'<button type="button" data-ex="'+key+'" data-id="'+esc(id)+'" class="ex-btn '+style+'">'+name+'</button>';
  const fail=e=>e.status===409?t('状态已变化，请刷新后核对。','Something changed. Refresh and check again.'):
    e.status===401?t('请重新登录。','Please sign in again.'):e.status===403?t('当前账号没有此操作权限，请核对频道成员状态。','Check your channel membership and permissions.'):
    e.status===404?t('内容已撤回或你没有访问权限。','This post was withdrawn or is unavailable to you.'):
    e.status===429?t('操作较频繁，请稍后再试。','Please wait before trying again.'):
    t('请求未完成，请检查连接、登录状态和填写内容。','Request incomplete. Check the connection, your session and the form.');
  async function session(id){
    if(!H.me||owner()!==id||(await api('me')).id!==id)throw Object.assign(Error('Session changed'),{status:409});
  }
  function auth(register=false){
    if(!H.me)return;
    const modal=document.createElement('dialog');modal.className='ex-auth';modal.setAttribute('aria-labelledby','ex-auth-title');
    const id=owner(),signed=!!id;
    modal.innerHTML='<form><div class="ex-row"><h2 id="ex-auth-title">'+(signed?esc(H.me.profile?.nickname):register?t('创建项目账号','Create an account'):t('登录 DKU Online','Sign in to DKU Online'))+'</h2>'+button('back',t('关闭','Close'),'subtle')+'</div>'+
      (signed?'<p>'+t('当前已登录项目账号。退出时会重新载入页面，请先保存未提交的内容。','You are signed in. Save any work first. Signing out reloads the page.')+'</p><a href="/?lang='+(en?'en':'zh')+'#profile/'+id+'">'+t('个人资料与设置','Profile and settings')+' ↗</a>':
      '<p>'+t('使用本项目独立账号。请勿输入学校账号的密码。登录后访客日程仍保留在本机。','Use a separate project account. Do not use your university password. Your guest plans stay on this device.')+'</p>'+
      '<label>'+t('用户名','Username')+'<input required maxlength="48" name="username" autocomplete="username" '+(register?'minlength="3" pattern="[A-Za-z0-9_.\\-]{3,48}"':'')+'></label>'+
      (register?'<label>'+t('公开昵称','Public nickname')+'<input name="nickname" required maxlength="64" autocomplete="nickname"></label>':'')+
      '<label>'+t('密码','Password')+'<input name="password" required type="password" autocomplete="'+(register?'new-password':'current-password')+'" '+(register?'minlength="10"':'')+'></label>'+
      (register?'<small>'+t('用户名可用字母、数字、点、下划线和短横线。密码至少 10 个字符，最多 72 字节。','Use letters, numbers, dots, underscores or hyphens. Passwords need 10+ characters, up to 72 bytes.')+'</small>':''))+
      '<div role="alert"></div><div class="ex-row"><button class="ex-btn primary" type="submit">'+(signed?t('退出登录','Sign out'):register?t('注册并登录','Register and sign in'):t('登录','Sign in'))+'</button>'+
      (signed?'':button('toggle',register?t('已有账号','Already registered?'):t('创建账号','Create account'),'subtle'))+'</div></form>';
    document.body.append(modal);modal.onclose=()=>modal.remove();modal.showModal();
    $(modal,'[data-ex=back]').onclick=()=>modal.close();
    const toggle=$(modal,'[data-ex=toggle]');
    if(toggle)toggle.onclick=()=>{modal.close();auth(!register);};
    const form=$(modal,'form'),submit=$(form,'button[type=submit]'),error=$(form,'[role=alert]');
    if(!signed)form.elements.username.focus();
    form.onsubmit=async e=>{
      e.preventDefault();if(submit.disabled)return;
      const data=Object.fromEntries(new FormData(form));let created=false;
      submit.disabled=true;error.textContent='';
      try{
        await session(id);
        if(register){
          if(new TextEncoder().encode(data.password).length>72){error.textContent=t('密码超过 72 字节。','Password exceeds 72 bytes.');return;}
          await api('register','POST',data);created=true;
        }
        const r=await fetch(signed?'/logout':'/login',{method:'POST',mode:'same-origin',cache:'no-store',headers:{'X-CSRF-TOKEN':H.me.csrf},
          body:signed?undefined:new URLSearchParams({username:data.username,password:data.password})});
        if(!r.ok)throw Object.assign(Error(),{status:r.status});
        form.reset();
        if(window.BroadcastChannel){const bc=new BroadcastChannel('campus-account');bc.postMessage(signed?'logout':'identity');bc.close();}
        location.reload();
      }catch(e){
        error.textContent=created?t('账号已创建。请切换到登录并重试。','Account created. Switch to sign in and try again.'):
          register&&e.status===409?t('用户名已使用，或会话有变化，请核对后重试。','Username taken or session changed. Check and retry.'):
          e.status===401?t('用户名或密码有误。','Check the username and password.'):fail(e);
      }finally{submit.disabled=false;}
    };
  }
  H.account115=auth;
  H.installAccount115=()=>{
    if(!H.me)return;
    const btn=document.createElement('button');btn.id='ex-account';
    btn.innerHTML=icon('users',17)+'<span>'+esc(owner()?H.me.profile?.nickname:t('登录','Sign in'))+'</span>';
    btn.setAttribute('aria-label',owner()?t('账号与退出','Account and sign out'):t('登录','Sign in'));
    btn.onclick=()=>auth();document.querySelector('#campus').before(btn);
  };
  H.daily115=root=>{
    const slot=document.createElement('section');slot.className='ex-today';
    slot.innerHTML='<div><a href="#commons" class="ex-tile"><i>'+icon('chat',23)+'</i><span><b>'+t('校园互助','Campus exchange')+'</b><small>'+t('向同学提问，分享经验','Ask a question or share an answer')+'</small></span>'+icon('arrowRight',18)+'</a>'+
     '<a class="ex-tile" href="#commons?topic=ITEMS"><i>'+icon('search',23)+'</i><span><b>'+t('失物招领','Lost and found')+'</b><small>'+t('查找线索，按地点筛选','Search reports by location')+'</small></span>'+icon('arrowRight',18)+'</a>'+
     '<a class="ex-tile" href="#clubs?view=discover"><i>'+icon('users',23)+'</i><span><b>'+t('社团探索','Discover clubs')+'</b><small>'+t('匹配兴趣，对比三个社团','Match interests and compare clubs')+'</small></span>'+icon('arrowRight',18)+'</a></div><div class="ex-pulse"></div>';
    $(root,'.td-columns').before(slot);
  };
  H.renderPulse115=(root,{plans})=>{
    const strip=$(root,'.ex-pulse');if(!strip)return;
    const stats=H.clubSummary115?.()||{},review=plans.filter(x=>x.needsConfirmation).length,wait=plans.filter(x=>x.seat==='WAIT').length;
    const rows=[
      [review,'#events?view=mine&kind=review',t('场活动变动待确认','event updates to confirm')],
      [wait,'#events?view=mine&kind=waitlist',t('场正在候补','waitlisted events')],
      [stats.due,'#clubs?view=follow',t('个社团待跟进','clubs to follow up')]];
    strip.innerHTML=rows.filter(x=>x[0]>0).map(([count,url,label])=>'<a href="'+esc(url)+'">'+icon('bell',14)+count+' '+label+' →</a>').join('');
  };
})();
