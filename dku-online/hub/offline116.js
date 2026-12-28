// Opt-in offline desk. API sessions and private responses stay outside CacheStorage.
(()=>{
  const H=window.Hub,{t,icon}=H;
  const scope=new URL('./',location.href).href, prefix='dku-desk-public:'+scope+':';
  const script=new URL('worker116.js',scope).href;
  let service;
  try{service=navigator.serviceWorker;}catch{return;}
  const supported=()=>/^https?:$/.test(location.protocol)&&window.isSecureContext&&service&&window.caches;
  const controlled=()=>service?.controller?.scriptURL===script;
  const own=r=>r?.scope===scope&&[r.active,r.waiting,r.installing].some(w=>w?.scriptURL===script);
  const target=r=>own(r)&&(r.waiting||r.active);
  const change=action=>navigator.locks?.request?navigator.locks.request(prefix,action):action();
  function publicRequest([url,hex]){
    const bytes=hex.match(/../g).map(value=>parseInt(value,16));
    return new Request(url,{mode:'same-origin',credentials:'omit',cache:'no-cache',redirect:'error',
      integrity:'sha256-'+btoa(String.fromCharCode(...bytes)),signal:AbortSignal.timeout?.(30000)});
  }
  const inspect=worker=>new Promise((resolve,reject)=>{
    const port=new MessageChannel();
    const id=setTimeout(()=>{port.port1.close();reject(Error('timeout'));},4000);
    port.port1.onmessage=e=>{clearTimeout(id);port.port1.close();resolve(e.data);};
    worker.postMessage('inspect-desk',[port.port2]);
  });
  const settled=worker=>new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{
      worker.removeEventListener('statechange',done);
      reject(Error('timeout'));
    },120000);
    const done=()=>{
      if(!['redundant','activated','installed'].includes(worker.state))return;
      worker.removeEventListener('statechange',done);
      clearTimeout(timeout);
      if(worker.state==='redundant')reject(Error('installation failed'));
      else resolve();
    };
    worker.addEventListener('statechange',done);done();
  });
  H.mountOffline116=container=>{
    if(!supported())return;
    const btn=document.createElement('button');
    btn.type='button';btn.className='local116';btn.dataset.offline116='';
    const label=()=>btn.innerHTML=icon('download',15)+t(controlled()?'离线管理':'离线使用',controlled()?'Offline files':'Use offline');
    label();container.append(btn);
    service.addEventListener('controllerchange',label);
    H.onLeave116(()=>service.removeEventListener('controllerchange',label));
    btn.onclick=()=>{
      const box=document.createElement('dialog');
      box.className='td-modal pref116';
      box.setAttribute('aria-labelledby','of-title');
      box.innerHTML='<div class="td-heading"><h2 id="of-title">'+t('随身校园','Campus offline')+'</h2><button type="button" data-close>×</button></div>'+
        '<p>'+t('保存校园地图、社团目录、办事指南、看图挑战和日程工具。下次用同一浏览器打开校园服务，即使断网也能使用。','Save the map, club directory, resource guides, photo quiz and planner. Open campus services in this browser even without a connection.')+'</p>'+
        '<p>'+t('只保存约 7.5 MB 的公共文件。账号日程、频道消息、活动报名、校外链接和三维校园仍需连接。离线时只显示本机访客内容。','Only public files are saved, about 7.5 MB. Account calendars, channel posts, sign-ups, external sites and 3D need a connection. Offline mode shows local guest content.')+'</p>'+
        '<div class="of-meter"><progress hidden></progress><b role="status"></b></div>'+
        '<div class="pf-actions"><button data-remove hidden></button><button class="td-strong" data-install hidden></button></div>';
      container.after(box);
      const $=q=>box.querySelector(q), progress=$('progress'),status=$('[role=status]'),save=$('[data-install]'),remove=$('[data-remove]');
      const close=$('[data-close]');
      close.setAttribute('aria-label',t('关闭','Close'));
      close.onclick=()=>box.close();
      const update=e=>{
        if(e.source?.scriptURL!==script||e.data?.type!=='desk-install')return;
        const {done,count}=e.data;
        progress.hidden=false;progress.max=count;progress.value=done;
        status.textContent=t('正在验证文件 ','Verifying files ')+done+' / '+count;
      };
      service.addEventListener('message',update);
      const clean=()=>{service.removeEventListener('message',update);box.remove();};
      const unsubscribe=H.onLeave116(clean);
      box.onclose=()=>{clean();unsubscribe();};box.showModal();
      let busy=false,confirming=false;
      function disabled(state){busy=state;remove.disabled=save.disabled=state;progress.hidden=!state;}
      async function draw(note=''){
        disabled(true);status.textContent=t('正在检查…','Checking…');
        try{
          let r=await service.getRegistration(scope);
          if(r?.scope===scope&&!own(r))throw Error('Existing application');
          remove.textContent=t('移除公共文件','Remove files');
          if(own(r)&&r.installing)await settled(r.installing);
          const live=target(r),reply=live?await inspect(live):null;
          // Another tab can unregister while an earlier status reply is in flight.
          if(live)r=await service.getRegistration(scope);
          remove.hidden=!own(r);
          const stats=target(r)===live?reply:null;
          const ready=stats&&stats.count===stats.total;
          save.hidden=false;
          save.textContent=ready?t('检查更新','Check for updates'):t('下载并校验','Save offline');
          status.textContent=note||(ready&&r.waiting?t('更新已就绪。关闭所有校园服务标签后重开。','Update ready. Close all desk tabs, then reopen.'):
            ready?t('已就绪 · ','Ready · ')+stats.count+t(' 个文件 · ',' files · ')+(stats.bytes/1e6).toFixed(1)+' MB':
            stats?t('文件不全，联网后可重新下载。','Some files are missing. Reinstall while online.'):t('尚未保存。','Not saved on this browser.'));
        }catch{
          status.textContent=t('浏览器暂时无法访问离线存储。','Offline storage is unavailable in this browser.');
        }finally{disabled(false);confirming=false;label();}
      }
      save.onclick=async()=>{
        if(busy)return;
        if(!navigator.onLine){status.textContent=t('请联网后再试。','Reconnect to try again.');return;}
        disabled(true);status.textContent=t('正在准备公共文件…','Preparing public files…');
        try{
          let restore;
          const r=await change(async()=>{
            let r=await service.getRegistration(scope);
            if(r?.scope===scope&&!own(r))throw Error('unrelated worker');
            if(!own(r))r=await service.register(script,{scope,updateViaCache:'none'});
            else if(!r.waiting&&!r.installing)await r.update();
            // A still-controlled tab can cause register() to restore the
            // same registration without a new install event. Restore the
            // version that will serve the next cold start.
            const live=target(r);
            if(live&&!r.installing){
              const current=await inspect(live);
              if(current.count!==current.total){
                const requests=current.missing.map(publicRequest);
                const cache=await caches.open(prefix+current.revision);
                restore=()=>cache.addAll(requests);
              }
            }
            return r;
          });
          // Download outside the lock. This handle cannot write
          // to or delete a newly saved copy if another tab removes it.
          if(restore)await restore();
          if(r.installing)await settled(r.installing);
          if(!r.active&&!r.waiting){
            const live=await service.ready;if(!own(live))throw Error('Missing application');
          }
          if(!r.active&&r.waiting)await service.ready;
          await draw();
        }catch{
          await draw(t('保存未完成，请检查连接和存储空间后重试。','Save incomplete. Check your connection and free space, then retry.'));
        }
      };
      remove.onclick=async()=>{
        if(busy)return;
        if(!confirming){
          confirming=true;remove.textContent=t('确认移除','Confirm removal');
          status.textContent=t('移除后，离线重开会失败。本机日程和笔记会保留。','Offline reopening will be unavailable. Your local plans and notes will stay.');return;
        }
        disabled(true);
        try{
          await change(async()=>{
            const r=await service.getRegistration(scope);
            if(own(r)&&!r.installing)await r.unregister();
            else if(r?.installing)throw Error('busy');
            for(const k of await caches.keys())if(k.startsWith(prefix))await caches.delete(k);
          });
          btn.innerHTML=icon('download',15)+t('离线使用','Use offline');
          save.hidden=remove.hidden=progress.hidden=true;
          status.textContent=t('已移除公共文件。联网后重新打开此页。','Public files removed. Reopen this page online.');
        }catch{await draw(t('暂时无法移除，请稍后再试。','Could not remove files. Try again later.'));}
      };
      draw();
    };
  };
})();
