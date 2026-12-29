// One v2 journal slot covers the seven encounters and both arcade cabinets.
// Keep the original rooms, relay, painter and Stella entries independent.
export const halls='ABCDEGH';
const prefix='secrets109/';
export const blankPage=()=>({page:0,choice:-1,phase:0,reply:0});
// Phase 0 reads the interview, 1–3 follows the three clues in order,
// 4 opens a final object, 5 is the reply, 6 the completed letter.
function decode(token){
 const m=/^([0-9a-f])([012-])([0-6])([0-4])$/.exec(token);
 if(!m)return blankPage();
 const page=parseInt(m[1],16),choice=m[2]==='-'?-1:+m[2],phase=+m[3],reply=+m[4];
 if(choice<0&&page>=6||Boolean(phase)!==(page===15)||phase<5&&reply||phase===6&&reply!==4)return blankPage();
 return {page,choice,phase,reply};
}
const pack=s=>s.page.toString(16)+(s.choice<0?'-':s.choice)+s.phase+s.reply;
export function journal109(j,save){
 let rows,at,length,raw,data;
 function read(){
  if(data&&j.progress===rows&&rows.length===length&&(at<0||raw===rows[at]))return data;
  rows=j.progress;length=rows.length;at=rows.findIndex(x=>x.startsWith(prefix));raw=rows[at];
  const parts=(raw||'').split('/');
  data={mask:/^[0-9a-f]{1,6}$/.test(parts[2])?parseInt(parts[2],16):0,light:parts[3]==='1'};
  for(const [n,a] of [...halls].entries())data[a]=decode(parts[1]?.slice(4*n,4*n+4));
  if(data.G.phase>=5&&(data.mask&3)!==3)data.G={...data.G,phase:4,reply:0};
  return data;
 }
 function update(patch){
  const next={...read(),...patch};
  if(at<0){
   // Reserve the last slot for the original stamp story on an almost-full save.
   if(rows.length>=500||(rows.length===499&&!rows.some(x=>x.startsWith('platform94/'))))return 'full';
   at=rows.length;
  }
  raw=prefix+[...halls].map(a=>pack(next[a])).join('')+'/'+next.mask.toString(16)+'/'+Number(next.light);
  rows[at]=raw;length=rows.length;data=next;
  return save()?'ok':'unsaved';
 }
 return {read,update};
}
