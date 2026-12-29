// All artwork is generated from fixed shapes and bounded numeric choices.
// Never embed journal text, names or a browser URL into the image.
function svg(w,h,shapes){
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(
  '<svg viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">'+shapes+'</svg>');
}
// Retain just the two recurring sheets, not every combination of cuffs.
// The seven offsets and the two sheets are language- and account-independent.
let opening,solution;
const overlays=[];
export function panorama120(picks='',complete=false){
 if(picks===''&&!complete)return opening??=drawSheet('',false);
 if(picks==='06'&&complete)return solution??=drawSheet('06',true);
 return drawSheet(picks,complete);
}
function drawSheet(picks,complete){
 const colors=['#243764','#b46149','#466787','#267679','#b46149','#267679','#243764'];
 const shapes=colors.map((c,i)=>{
  const x=54+i*82,offset=[2,-7,3,-4,1,-11,2][i];
  const stitch=[3,0,2,0,3,0,3][i];
  return `<g transform="translate(${x} ${offset})">
  <ellipse cx="2" cy="143" rx="27" ry="4" fill="#1d2f37"/>
  <path d="M-9 101L-14 140M9 101L13 140" stroke="#152633" stroke-width="11"/>
  <path d="M-20 111L-16 65Q0 53 16 65L21 111Z" fill="${c}"/>
  <circle cx="0" cy="52" r="11" fill="#daa788"/>
  <path d="M-12 53Q-13 36 4 40Q14 40 12 52L4 46Q-5 54-12 53" fill="#182836"/>
  <path d="M-12 68L-23 86L-7 95M12 68L22 88L8 94" stroke="${c}" fill="none" stroke-width="10"/>
  ${i===6?'<path d="M-16 62L18 61L25 85L-14 73L-21 94L-25 88Z" fill="#f4edd9"/>':''}
  <rect x="-18" y="86" width="21" height="15" rx="4" fill="${c}" stroke="#ffffff4d"/>
  ${stitch?Array.from({length:stitch},(_,j)=>'<path d="M'+(-13+j*5)+' 98l2 -9" stroke="#ffdf77" stroke-width="2"/>').join(''):'<circle cx="-8" cy="94" r="3" fill="'+(i===5?'#142835':'#ebede5')+'"/>'}
  ${picks.includes(i)?'<rect x="-32" y="28" width="64" height="122" rx="8" stroke="#ffce72" stroke-width="3" fill="none"/>':''}
  </g><text x="${x}" y="162" text-anchor="middle" font-family="monospace" font-size="13" fill="#ffdb97">${i+1}</text>`;
 }).join('');
 const holes=Array.from({length:28},(_,i)=>'<path fill="#e4d4b5" d="M'+(10+21*i)+' 4h11v5h-11zm0 165h11v5h-11z"/>').join('');
 return svg(600,178,`<defs><linearGradient id="d" x2="1" y2=".2"><stop stop-color="#104054"/><stop offset=".5" stop-color="#31636b"/><stop offset="1" stop-color="#0d394b"/></linearGradient></defs>
 <path fill="#112635" d="M0 0h600v178H0z"/><path fill="url(#d)" d="M0 14h600v124H0z"/>
 <path fill="#f3c68c" opacity=".21" d="M46 14h12l69 124H3zM288 14h18l72 124H217zM549 14h15l36 124H475z"/>
 <path stroke="#feeed4" stroke-width="1.5" opacity=".5" d="M0 109h600M0 128h600"/>
 <path fill="#476365" d="M0 131h600v9H0z"/>${holes}${shapes}
 ${complete?'<path d="M4 20H597M594 16l4 4-4 4" stroke="#ffcf73" stroke-width="2" fill="none"/>':''}`);
}
export function align120(pos){
 if(!Number.isInteger(pos)||pos<0||pos>6)return drawOffset(0);
 return overlays[pos]??=drawOffset(pos);
}
function drawOffset(pos){
 const pin=(x,c,d)=>'<circle cx="'+x+'" cy="39" r="'+d+'" fill="none" stroke="'+c+'" stroke-width="3"/>';
 const marks=Array.from({length:12},(_,i)=>'<path d="M'+(30+i*42)+' 11v6" stroke="#f2ecdc"/><text font-size="13" text-anchor="middle" x="'+(30+i*42)+'" y="75" fill="#ebebdf">'+i+'</text>').join('');
 return svg(526,85,'<path fill="#153348" d="M0 0h526v85H0z"/>'+marks+
  '<path d="M30 39H492" stroke="#a9d5dc" stroke-dasharray="2 4"/>'+
  [5,9].map(i=>pin(30+42*i,'#7fc4ec',15)).join('')+
  [1,5].map(i=>pin(30+42*(i+pos),'#ffc36a',9)).join(''));
}

export const skin120=`
#mystery120 .m-witness{display:flex;align-items:center;gap:11px}
#mystery120 .m-witness .guide-portrait{display:inline-block;width:55px;height:55px;flex:none;border-radius:50%;background-color:#e0d9c5;border:2px solid #fff}
dialog[data-page=mystery120] > article{background:#f5f0e3!important;padding:0!important}
#mystery120{display:block;text-align:left;background:#f5f0e3;color:#173343;line-height:1.6;font-size:15px;overflow-wrap:anywhere;min-height:100%}
#mystery120 *{box-sizing:border-box}
#mystery120 .m-bar,#mystery120 .m-row,#mystery120 .m-options{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#mystery120 .m-bar{color:#e4edeb;background:#15384a;padding:10px clamp(12px,3vw,24px);justify-content:space-between}
#mystery120 .m-bar small{font:650 12px/1.5 system-ui;color:#ffda93;letter-spacing:.06em}
#mystery120 .m-bar button{min-height:36px;color:#f6f7ed;background:#ffffff0f;border:1px solid #ffffff4f;width:auto;padding:7px 11px}
#mystery120 .m-paper{padding:clamp(13px,3vw,24px);background:linear-gradient(125deg,#ffffff50,#ecd9af26)}
#mystery120 .m-badge{font:650 12px/1.6 ui-monospace,monospace;letter-spacing:.04em;color:#8b492e;display:block}
#mystery120 h2{font:700 clamp(23px,3vw,31px)/1.3 Georgia,"Songti SC",serif;letter-spacing:.015em;color:#163646;margin:5px 0 12px}
#mystery120 h3{color:#214253;font:650 16px/1.5 system-ui;margin:14px 0 8px}
#mystery120 p{font:inherit;color:inherit;margin:8px 0;line-height:1.64;white-space:normal;padding:0;background:none;border:0}
#mystery120 .m-note,#mystery120 small{display:block;color:#4e656a;font:13px/1.55 system-ui}
#mystery120 img{display:block;width:100%;height:auto;min-height:0;border-radius:6px;max-height:none;margin:10px 0;object-fit:contain}
#mystery120 button,#mystery120 details>summary{cursor:pointer;display:block;letter-spacing:normal;text-shadow:none;box-shadow:none;white-space:normal;overflow-wrap:anywhere;text-align:left;color:#1c3e4e;background:#fffdf5;border:1px solid #bdc9c2;border-radius:8px;min-height:44px;width:100%;margin:0;font:600 14px/1.47 system-ui;padding:10px 13px}
#mystery120 details>summary{list-style:none}
#mystery120 details>summary::before{content:"＋ ";color:#975133}
#mystery120 details[open]>summary::before{content:"− "}
#mystery120 details{margin-top:9px;border:0;padding:0}
#mystery120 details[open]{padding-bottom:7px;border-bottom:1px dashed #bcad95}
#mystery120 button:hover,#mystery120 summary:hover{color:#15384a;background:#fff2c6;border-color:#b37d3b}
#mystery120 :is(button,summary,input):focus-visible,#caseCall120:focus-visible{outline:3px solid #e98b2a;outline-offset:2px}
#mystery120 button.m-go{background:#155553;border-color:#155553;color:white}
#mystery120 button.m-go:hover{background:#1e6d67}
#mystery120 button:disabled{opacity:.55;cursor:default}
#mystery120 button[aria-pressed=true]{background:#ffe4aa;color:#492c16;border-color:#a46022;box-shadow:inset 3px 0 #b56925}
#mystery120 .m-row{margin:12px 0 2px}
#mystery120 .m-row>*{flex:1 1 auto;width:auto;text-align:center}
#mystery120 .m-options{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(208px,100%),1fr));align-items:stretch;margin-block:8px}
#mystery120 .m-options button{min-height:49px}
#mystery120 .m-stack{display:grid;gap:7px;margin-block:9px}
#mystery120 .m-quote,#mystery120 .m-result{background:#e2ece7;border-left:4px solid #56847d;padding:10px 14px;margin:11px 0;border-radius:0 8px 8px 0;color:#153949}
#mystery120 .m-quote{background:#fff9e9;border-color:#c38e50}
#mystery120 .m-warning{background:#ffe2c7;color:#76331d;padding:10px 13px;border-radius:7px}
#mystery120 .m-meter{display:flex;align-items:center;gap:5px;margin:0 0 12px}
#mystery120 .m-meter span{padding:4px 0;flex:1 1 0;text-align:center;border-bottom:3px solid #c4c4b9;color:#6b736e;font:bold 11px/1.3 ui-monospace,monospace}
#mystery120 .m-meter .m-filled{color:#246651;border-color:#398473}
#mystery120 .m-meter [aria-current]{color:#8d4d24;border-color:#cf7936;background:#f9deb2}
#mystery120 input[type=range]{width:100%;min-height:38px;margin:3px 0;accent-color:#12615c;touch-action:pan-y}
#mystery120 .m-witness{background:#173e50;color:#ffdb98;padding:10px 14px;border-radius:7px;display:flex;align-items:center;gap:10px;font-weight:600}
#mystery120 .m-comparison{display:grid;gap:8px;margin:10px 0;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr))}
#mystery120 .m-comparison section{border:1px solid #c7cfbf;border-top:3px solid #347565;border-radius:8px;padding:11px;background:#fffdf5;min-width:0}
#mystery120 .m-comparison p{font-size:14px;margin:5px 0 0}
#mystery120 .m-paper:focus{outline:0}
#caseCall120:not([hidden]){position:fixed;z-index:9;display:block;left:50%;transform:translateX(-50%);bottom:calc(max(138px,20vh) + 59px);margin:0;padding:10px 17px;background:#ffe1ab;color:#153648;border:1px solid #9c642c;font:700 14px/1.35 system-ui;min-height:42px;max-width:min(88vw,410px);border-radius:25px;box-shadow:0 6px 14px #17365341;cursor:pointer}
#caseCall120[hidden]{display:none}
@media(max-height:460px){#caseCall120:not([hidden]){top:12px;bottom:auto;max-width:50vw}}
@media(max-width:480px){#mystery120 .m-options{grid-template-columns:1fr}#mystery120 .m-bar small{font-size:11px}#mystery120 .m-paper{padding:13px}}
`;
