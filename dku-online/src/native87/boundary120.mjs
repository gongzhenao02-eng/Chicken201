// Playable envelope, in the existing raster coordinates (north is up).
// The map is schematic. Three recesses preserve gate approaches and spawn.
// This is deliberately separate from any real property or access boundary.
export const outline120=[
 [80,305],[387,249],[755,194],[1120,157],[1450,146],[1650,146],
 [1650,114],[1736,114],[1736,146],[1767,146],[1767,1090],[1620,1154],
 [1370,1164],[1370,1218],[1168,1218],[1168,1166],[845,1180],[532,1206],
 [226,1241],[149,757],[116,761],[97,632],[129,627]
];
export function installBoundary120(s){
  const {w,h}=s.data.scenes.campus;
  const gates=['north','south','west'].map((id,index)=>({...s.data.gates[index],id:id+'-gate'}));
  // Rasterise once at cell centres. The notched outline may have more than
  // one span on a row. No intersections or allocation on movement substeps.
  const mask=new Uint8Array(Math.ceil(w*h/8));
  function span(start,end){
    let i=start;
    for(;i<end&&(i&7);i++)mask[i>>3]|=1<<(i&7);
    if(i+8<=end){
      mask.fill(255,i>>3,end>>3);
      i=end&~7;
    }
    for(;i<end;i++)mask[i>>3]|=1<<(i&7);
  }
  const crossings=[];
  for(let y=0;y<h;y++){
    crossings.length=0;
    for(let i=0;i<outline120.length;i++){
      const [a,b]=outline120[i],[c,d]=outline120[(i+1)%outline120.length];
      if((b>y)!==(d>y))crossings.push(a+(c-a)*(y-b)/(d-b));
    }
    crossings.sort((a,b)=>a-b);
    for(let k=0;k<crossings.length;k+=2)span(w*y+Math.ceil(crossings[k]),w*y+Math.ceil(crossings[k+1]));
  }
  function inside(x,y){
    if(!(x>=0&&x<=w-1&&y>=0&&y<=h-1))return false;
    const i=Math.round(y)*w+Math.round(x);
    return !!(mask[i>>3]&(1<<(i&7)));
  }
  // Flood horizontal runs in a temporary bitset. Only delete original
  // walkable islands. Solid cells may still be opened by the terrain pass.
  if(s.grids?.campus){
    const bits=s.grids.campus,rest=new Uint8Array(mask.length);
    for(let i=0;i<mask.length;i++)rest[i]=bits[i]&mask[i];
    const seed=Math.round(s.data.spawn.x)+w*Math.round(s.data.spawn.y);
    const needs=i=>rest[i>>3]&(1<<(i&7));
    if(needs(seed)){
      const pending=[seed];
      while(pending.length){
        let i=pending.pop();
        if(!needs(i))continue;
        // All four edges of this campus raster are outside the polygon.
        while(needs(i-1))i--;
        let up=false,down=false;
        for(;needs(i);i++){
          rest[i>>3]&=~(1<<(i&7));
          const a=needs(i-w),b=needs(i+w);
          if(a&&!up)pending.push(i-w);
          if(b&&!down)pending.push(i+w);
          up=a;down=b;
        }
      }
      for(let i=0;i<mask.length;i++)mask[i]&=~rest[i];
    }
  }
  s.inCampus120=inside;
  function restore(j){
    if(j.scene!=='campus'||inside(j.x,j.y))return;
    const p=s.data.spawn;
    Object.assign(s,{x:p.x,y:p.y,last:'',lock:''});
    Object.assign(j,{x:p.x,y:p.y,last:''});
  }
  function graph(raw){
    // Leave the server grid, stable vertex numbers and interior slices intact.
    const [lo,hi]=s.data.scenes.campus.slice,tiles=raw.tiles.slice();
    const campus=new Uint8Array(raw.coords.length),outside=new Uint8Array(raw.coords.length);
    campus.fill(1,lo,hi);
    if(raw.extra)for(const i of raw.extra)campus[i]=1;
    // Each join is represented by an unindexed midpoint. Flood only arcs:
    // crossing a door would accidentally crop a room in local coordinates.
    let changed=true;
    while(changed){
      changed=false;
      for(const [a,b] of raw.arcs)if(campus[a]!==campus[b]){
        campus[a]=campus[b]=1;changed=true;
      }
    }
    for(let i=0;i<campus.length;i++)if(campus[i]&&!inside(...raw.coords[i])){
      if(tiles[i])tiles[i]=null;
      outside[i]=1;
    }
    function usable([a,b]){
      if(outside[a]||outside[b])return false;
      if(!campus[a])return true;
      const [x,y]=raw.coords[a],[u,v]=raw.coords[b];
      if(Math.min(x,u)>240&&Math.max(x,u)<1740&&Math.min(y,v)>340&&Math.max(y,v)<1070)return true;
      const count=Math.ceil(4*Math.max(Math.abs(x-u),Math.abs(y-v)));
      for(let j=1;j<count;j++)if(!inside(x+(u-x)*j/count,y+(v-y)*j/count))return false;
      return true;
    }
    return {...raw,tiles,arcs:raw.arcs.filter(usable)};
  }
  // Use callouts for narrow footprints to keep the door markers clear.
  // Keep routing on the original place targets, never on a label centre.
  const landmarks=[
    ['AB','academic-building',737,596,'学术楼','Academic'],
    ['IB','innovation-building',712,953,'创新楼','Innovation'],
    ['LIB','library',1063,785,'图书馆','Library'],
    ['CCTW','community-center-w',1089,718,'社区西楼','CC West'],
    ['CCTE','community-center-e',1291,718,'社区东楼','CC East'],
    ['CC','conference-center',390,782,'会议中心','Conference']
  ].map(([code,key,x,y,zh,en])=>({code,id:'place:'+key,x,y,zh,en}))
    .filter(p=>s.data.targets?.[p.id]);
  function paint(ctx,a,lang){
    ctx.save();ctx.beginPath();ctx.rect(0,0,w,h);ctx.moveTo(...outline120[0]);
    for(const point of outline120)ctx.lineTo(...point);
    ctx.closePath();ctx.fillStyle='rgba(8,34,54,.68)';ctx.fill('evenodd');
    ctx.lineJoin='round';ctx.strokeStyle='#56daca';ctx.lineWidth=a*1.2;ctx.stroke();
    ctx.fillStyle='#f2f7ee';ctx.font='600 '+(a*10)+'px sans-serif';ctx.textAlign='center';
    for(const [x,y,zh,en,angle] of [[920,110,'传是路','Chuanshi Rd',-.095],[78,904,'武汉大学路','Wuhan University Rd',-1.72],[870,1260,'杜克大道','Duke Ave',-.04]]){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillText(lang==='zh'?zh:en,0,0);ctx.restore();
    }
    for(const gate of gates){
      ctx.fillStyle='#133843';ctx.beginPath();ctx.arc(gate.x,gate.y,4*a,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f9d99a';ctx.stroke();
    }
    ctx.restore();
  }
  // Draw on map open only. The east margin is outside the solo envelope.
  function directory(ctx,a,lang){
    const hits=[];
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    const zh=lang==='zh';
    function chip(x,y,width,height,label,bg,fg,size,id){
      const left=x-width/2,top=y-height/2;
      ctx.beginPath();ctx.roundRect(left,top,width,height,2.6*a);
      ctx.fillStyle=bg;ctx.fill();ctx.fillStyle=fg;
      ctx.font='bold '+(size*a)+'px sans-serif';
      ctx.fillText(label,x,y,width-2*a);
      hits.push({left,top,width,height,id});
    }
    const margin=1980;
    ctx.fillStyle='#113443';ctx.fillRect(1789,0,w-1789,h);
    ctx.fillStyle='#d4f8ea';ctx.font='bold '+(11*a)+'px sans-serif';
    ctx.fillText(zh?'地点索引':'PLACES',margin,163);
    for(const [i,p] of landmarks.entries()){
      if(p.code==='CCTW'||p.code==='CCTE'){
        const y=628;
        ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x,y);
        ctx.lineWidth=2*a;ctx.strokeStyle='#102e40';ctx.stroke();
        ctx.lineWidth=.65*a;ctx.strokeStyle='#f8f2dc';ctx.stroke();
        ctx.beginPath();ctx.arc(p.x,y,1.9*a,0,2*Math.PI);ctx.fillStyle='#f8f2dc';ctx.fill();
      }
      chip(p.x,p.y,(p.code.length*7+6)*a,13*a,p.code,'#102e40','#fff8dc',10,p.id);
      chip(margin,254+117*i,76*a,20*a,p.code+'  '+(zh?p.zh:p.en),'#dcf1e9','#12394b',10,p.id);
    }
    for(const [i,g] of gates.entries()){
      chip(margin,1010+117*i,76*a,20*a,
        (zh?['北门','南门','西门']:['North gate','South gate','West gate'])[i],
        '#ffe3a6','#12394b',10,'place:'+g.id);
    }
    ctx.restore();
    return (x,y)=>hits.find(r=>x>=r.left&&x<=r.left+r.width&&y>=r.top&&y<=r.top+r.height)?.id;
  }
  function legend(box,say,button,show){
    const text=document.createElement('p');
    text.textContent=say('青线为单人探索范围，校门外保留缓冲区。范围为游戏近似，不能用于实地导航。','Teal outlines the solo play area, including gate approaches. Approximate game map only.');
    box.append(text);
    for(const p of landmarks){
      box.append(button(p.code+' · '+say(p.zh,p.en),()=>show(p.id)));
    }
    for(const [i,g] of gates.entries()){
      const b=button(say(['北门','南门','西门'][i],['North gate','South gate','West gate'][i]),()=>show('place:'+g.id));
      b.dataset.gate=g.id;box.append(b);
    }
  }
  function hint(say){
    if(s.scene!=='campus')return '';
    const {x,y}=s,r=4*s.data.meterScale;
    if(x>235&&x<1720&&y>310&&y<1080)return '';
    if(inside(x-r,y)&&inside(x+r,y)&&inside(x,y-r)&&inside(x,y+r))return '';
    return say('校园边界  ·  M 查看地图','Campus edge  ·  M for map');
  }
  return {inside,restore,graph,paint,directory,legend,gates,hint};
}
