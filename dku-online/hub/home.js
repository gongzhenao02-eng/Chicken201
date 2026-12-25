(() => {
  'use strict';
  const {pages,icon,asset,esc,data} = window.Hub;
  const stops=[['01','湖心亭'],['07','南门初见'],['10','图书馆'],['18','柳岸栈道']];
  const tiles=[
    ['rooms','教室预约','选空间，排时间','#225fd6','#e7efff',
      '<rect width="77" height="69" rx="10" x="23" y="25" fill="#83adfa"/><rect width="77" height="67" rx="10" x="16" y="21" fill="#245cd5"/><path d="M16 40h77v39q0 9-10 9H26q-10 0-10-9Z" fill="#dbeaff"/><path stroke="#102f70" stroke-width="6" stroke-linecap="round" d="M34 15v14m40-14v14"/><path d="M29 54h8m8 0h8m8 0h8M29 68h8m8 0h8" stroke="#79a7f6" stroke-width="7"/><circle cx="83" cy="78" r="20" fill="#1652c8"/><path d="m73 77 7 7 13-13" stroke="white" fill="none" stroke-width="4" stroke-linecap="round"/>'],
    ['notices','校园公告','查看通知，发布公告','#be5619','#fff0df',
      '<path d="m29 56 15 38q4 7 15 0L46 54Z" fill="#9f401d"/><path d="m42 35 43-17v68L42 66Z" fill="#ffcd8d"/><ellipse cx="84" cy="52" rx="12" ry="34" fill="#e86c26"/><ellipse cx="84" cy="52" rx="7" ry="25" fill="#b74d21"/><path d="M44 34H25a16 16 0 0 0 0 32h19Z" fill="#ef7b34"/><path d="M44 34v32" stroke="#fff4d5" stroke-width="5"/><path stroke="#eb8d2d" stroke-width="4" stroke-linecap="round" d="m103 36 7-4m-6 19h9m-10 14 6 4"/>'],
    ['forums','论坛导航','找话题，逛集市','#7751c7','#f1ebff',
      '<path d="M41 49q0-11 11-11h44q11 0 11 11v29q0 11-11 11h-3v12L75 89H52q-11 0-11-11Z" fill="#c3adff"/><path d="M12 29q0-11 11-11h48q11 0 11 11v32q0 11-11 11H42L23 86V72q-11 0-11-11Z" fill="#7250cf"/><g fill="#fff"><circle cx="31" cy="45" r="4.5"/><circle cx="47" cy="45" r="4.5"/><circle cx="63" cy="45" r="4.5"/></g>'],
    ['clubs','社团广场',data.clubs.length+' 个社团，按兴趣探索','#087d72','#def5ed',
      '<path d="m32 22 62 13-10 58-62-8z" fill="#74d7c2"/><path d="m92 32 14 50-54 16-15-51z" fill="#075f5e"/><path d="M22 14h64v66H22z" fill="#159e86"/><path d="m54 24 7 16 17 2-13 11 3 17-14-9-15 9 3-17-13-11 18-2Z" fill="#fff3bc"/><path d="m101 7 3 9 9 3-9 3-3 9-3-9-9-3 9-3ZM12 61l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#f7bb49"/>']
  ];
  const art=(shape,color)=>`<svg viewBox="0 0 120 112" aria-hidden="true"><circle cx="68" cy="78" r="53" fill="${color}"/><g transform="rotate(-10 60 52)">${shape}</g></svg>`;
  pages.home=root=>{
    const today=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',month:'long',day:'numeric',weekday:'long'}).format(new Date());
    const shortcuts=[
      ['#notices?compose=1','file','起草一条公告','使用活动预告、社团招新或安排调整模板'],
      ['#rooms?id=lib-1124','calendar','安排小组自习','LIB 1124 · 适合 2 至 4 人'],
      ['#forums?q=集市','chat','逛校园集市','浏览二手物品，发布转让信息']
    ];
    root.innerHTML=`
    <section class="h-feature">
      <img class="h-cover" src="${asset('01')}" alt="">
      <div><div class="h-date">昆山 <i></i> ${today}</div>
        <h1>今天，去哪里？</h1>
        <p>找间教室，认识同好，看看校园新鲜事。</p>
        <a href="#rooms">预约教室 ${icon('arrowRight',18)}</a>
      </div>
      <div class="h-photo-tools">
        <span aria-live="polite"></span><div class="h-strip" aria-hidden="true"></div>
        <button aria-label="上一张校园风景">${icon('chevron-left',18)}</button>
        <button aria-label="下一张校园风景">${icon('chevron-right',18)}</button>
      </div>
    </section>
    <nav class="h-quick" aria-label="常用服务">${tiles.map(([key,title,desc,color,tint,shape])=>`
      <a href="#${key}" class="h-tile" style="--color:${color};--tone:${tint}">${art(shape,tint)}
        <strong>${title}</strong><small>${desc}</small><span class="h-go">${icon('arrowRight',17)}</span>
      </a>`).join('')}
    </nav>
    <div class="h-columns">
      <section class="h-panel">
        <div class="h-title"><h2>常用办事入口</h2><button type="button" id="all-resources">搜索资源 ${icon('search',15)}</button></div>
        <div class="h-list">${shortcuts.map(([href,key,title,copy])=>`
          <a href="${href}"><i>${icon(key)}</i><span>${title}<small>${copy}</small></span>${icon('chevron-right',17)}</a>`).join('')}
        </div>
      </section>
      <section class="h-panel">
        <div class="h-title"><h2>发现社团</h2><a href="#clubs">全部社团 ${icon('arrowRight',16)}</a></div>
        <div class="h-club">${[['volleyball','14'],['astronomy','06'],['computer-science','05']].map(([id,img])=>{
          const c=data.clubDirectory.find(c=>c.id===id);
          return c?`<a href="#clubs?id=${id}"><img src="${asset(img)}" alt=""><div><strong>${esc(c.title)}</strong><small>${esc(c.label)} · ${esc(c.place)}</small></div>${icon('chevron-right',17)}</a>`:'';
        }).join('')}</div>
      </section>
    </div>`;
    const $=s=>root.querySelector(s);
    let slide=0;
    function change(by){
      slide=(slide+stops.length+by)%stops.length;
      const [id,title]=stops[slide];
      $('.h-cover').src=asset(id);
      $('.h-photo-tools span').innerHTML=icon('map-pin',16)+title;
      $('.h-strip').innerHTML=stops.map((_,i)=>`<i class="${i===slide?'on':''}"></i>`).join('');
    }
    change(0);
    root.querySelectorAll('.h-photo-tools button').forEach((b,i)=>b.onclick=()=>change(i?1:-1));
    $('#all-resources').onclick=()=>document.querySelector('#find').click();
  };
})();
