import {photo121} from './welcome121-art.mjs';
import {lake121} from './welcome121-signal.mjs';
import {listen121} from './welcome121-watch.mjs';
// The title and the seven survey overlays use exactly the same game photographs.
export const reel121=[
 ['07','gate','南门','South Gate','岗亭屋檐','Gatehouse eaves','三个人同时朝箱子上方挥手。','Three people wave above a suitcase.'],
 ['08','tower','地标塔','Landmark Tower','塔身第一条横缝','First seam on the tower','她退后一步，给标题让出位置。','She steps back to make room for the title.'],
 ['10','lib','图书馆','Library','三楼窗沿','Third-floor sill','那把椅子，从这里看才正对桌子。','Only from here does the empty chair line up.'],
 ['04','ab','学术楼','Academic Building','玻璃门的中线','Glass door seam','一整排目光落在玻璃外面。','A row of faces turns to the far side of the glass.'],
 ['01','lake','湖心亭','Lake Pavilion','水线与亭柱','Waterline at the post','白点在倒影上打了个转。','A white dot circles the reflection.'],
 ['17','bridge','西溪木桥','Xixi Bridge','第一段扶手','First stretch of railing','他把伞往画面右边挪了半肩。','His umbrella tilts right, into frame.'],
 ['16','north','宿舍区','Residence Halls','最上层窗框','Highest window frame','那只青梨箱又到了南门。','The pear-stickered case is back at the gate.']
];
export function shot121(i){return globalThis.welcomePhotos121?.[i]||'gallery/'+reel121[i][0]+'.webp';}
export function mountEntry121(gate,block,edition){
 if(!gate.open)return;
 const say=(z,e)=>edition==='en'?e:z;
 function add(p,t,c,txt=''){const n=document.createElement(t);n.className=c;n.textContent=txt;p.append(n);return n;}
 const style=add(gate,'style','',`
 .welcome112 .postcard121{position:fixed;bottom:7vh;right:4vw;width:min(30vw,376px);pointer-events:none;border:1px solid #bbd8d582;box-shadow:0 9px 35px #00162359;border-radius:12px;overflow:hidden;background:#061a29db;color:#cae9df}
 .welcome112 .postcard121 img{display:block;width:100%;height:auto;aspect-ratio:760/280}
 .welcome112 .postcard121 small{display:block;padding:8px 13px 9px;font:500 11px/1.6 system-ui;letter-spacing:.11em}
 .welcome112 .postcard121[hidden]{display:none}
 @media(max-width:940px),(max-height:500px){.welcome112 .postcard121{display:none}}
 .welcome112 .still121{position:fixed;inset:0;z-index:-1;pointer-events:none;background-size:cover;background-position:center;transition:opacity 1.7s;opacity:0}
 .welcome112 .still121::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#031b2ff2,#0623388a 48%,#08273705),linear-gradient(0deg,#031e30af,transparent 45%)}
 .welcome112 .salute121{display:block;color:#cefaec;font:500 14px/1.5 Georgia,serif;letter-spacing:.05em;margin:-23px 0 15px}
 .welcome112 .flap121{display:flex;gap:7px;flex-wrap:wrap;margin-top:15px;max-width:440px}
 dialog.welcome112 .flap121 button{display:block;position:static;width:auto;height:auto;min-height:38px;color:#e4fbf6;background:#052e3eee;border:1px solid #84ccbc8a;border-radius:6px;padding:6px 11px;cursor:pointer;font:500 13px/1.5 system-ui}
 dialog.welcome112 .flap121 button:hover{background:#135064}
 .welcome112 .cap121{font:500 11px/1.6 system-ui;letter-spacing:.08em;color:#e4fbf6;margin-top:10px}
 .welcome112 .speck121{position:fixed;pointer-events:none;background:white;width:6px;height:6px;border-radius:50%;box-shadow:0 0 10px 2px #fbf7de;z-index:6}
 html[data-language-pending] body>dialog.float121[open]{visibility:visible!important}
 dialog.float121{padding:0;border:1px solid #688a90;border-radius:16px;background:#081f2b;color:white;width:min(860px,96vw);max-height:94dvh;overflow:auto}
 dialog.float121::backdrop{background:#001724d9}
 @media(max-width:650px){.welcome112 .still121::after{background:linear-gradient(0deg,#051e2bf5 10%,#05243ccf 60%,#05182b35)}.welcome112 .salute121{margin:-10px 0 8px}.welcome112 .flap121{margin-top:9px}}
 @media(prefers-reduced-motion:reduce){.welcome112 .still121{transition:none}}`);
 const layers=[0,1].map(()=>add(gate,'div','still121'));
 const salute=add(block,'div','salute121','Web118    ·    Welcome back to DKU.   欢迎回来。');
 block.querySelector('h1').after(salute);
 const row=add(block,'div','flap121'),cap=add(block,'div','cap121'),dot=add(gate,'div','speck121');
 dot.hidden=true;
 const track=e=>{dot.hidden=false;dot.style.left=(e.clientX-3)+'px';dot.style.top=(e.clientY-3)+'px';};
 gate.addEventListener('pointermove',track);
 let i=-1,layer=0,open=false,sub,cleanup,live=false;
 const feed=add(gate,'div','still121');
 const inset=add(gate,'div','postcard121'),frame=add(inset,'img',''),caption=add(inset,'small','');
 inset.hidden=true;frame.alt='';
 const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let first,second;
 function develop(n,t){
  if(!gate.open||n!==i||live||document.hidden||open||!matchMedia('(min-width:941px) and (min-height:501px)').matches)return;
  const shot=reel121[n];
  frame.src=photo121(n===6?'F':shot[1],t);caption.textContent=shot[2]+'   /   '+shot[3]+'      ·     0'+(t+1)+' ∕ 03';
  inset.hidden=false;
 }
 const unsubscribe=listen121(blob=>{
  if(!gate.open||open)return;
  const url=URL.createObjectURL(blob),pic=new Image();
  pic.onload=()=>{if(gate.open&&!open){
   feed.style.backgroundImage='url("'+url+'")';feed.style.opacity='1';
   live=true;inset.hidden=true;cap.textContent='●   本机现场    /    Live from this browser';
  }setTimeout(()=>URL.revokeObjectURL(url),3500);};
  pic.onerror=()=>URL.revokeObjectURL(url);pic.src=url;
 },()=>{live=false;feed.style.opacity='0';cycle();});
 const cycle=()=>{
  if(!gate.open||document.hidden||open||live)return;
  i=(i+1)%7;const n=i,pic=new Image();
  pic.onload=()=>{
   if(!gate.open||n!==i||live)return;
   clearTimeout(first);clearTimeout(second);develop(i,0);
   if(!still&&document.documentElement.dataset.streamChoice115!=='1'){
    first=setTimeout(()=>develop(n,1),2300);second=setTimeout(()=>develop(n,2),4500);
   }
   layers[layer].style.opacity='0';layer=1-layer;
   layers[layer].style.backgroundImage='url("'+pic.src+'")';layers[layer].style.opacity='1';
   cap.textContent='0'+(i+1)+'   /   07    ·    '+reel121[i][2]+'   '+reel121[i][3];
  };
  pic.src=shot121(i);
 };
 cycle();
 const timer=matchMedia('(prefers-reduced-motion:reduce)').matches?null:setInterval(()=>{if(!document.documentElement.dataset.streamChoice115?.includes('1'))cycle();},6800);
 const start=add(row,'button','','迎新  /  Orientation  →');
 start.onclick=()=>{window.openWelcome121=true;block.querySelector('[data-lang="'+(edition==='en'?'en':'zh')+'"]').click();};
 const pond=add(row,'button','','停在湖边  /  Stay by the lake');
 pond.onclick=()=>{
  if(open)return;
  open=true;dot.hidden=true;
  try{
   if(!gate.open)return;
   sub=add(document.body,'dialog','float121');sub.setAttribute('aria-label',say('湖心亭','Lake Pavilion'));sub.showModal();
   const back=()=>sub?.close();
   sub.onclose=()=>{cleanup?.();cleanup=null;sub.remove();open=false;pond.focus();};
   cleanup=lake121(sub,{say,mode:'visitor',back,done:back});
  }catch{open=false;sub?.close();cap.textContent=say('湖面暂时没有信号，仍可进入校园。','Lake unavailable. You can still enter campus.');}
 };
 const step=add(row,'button','','换景  /  Next');step.onclick=cycle;
 gate.addEventListener('close',()=>{clearInterval(timer);clearTimeout(first);clearTimeout(second);unsubscribe();sub?.close();gate.removeEventListener('pointermove',track);style.remove();},{once:true});
}
