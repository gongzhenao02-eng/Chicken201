// All artwork uses a 100-unit grid. The outer surface and its highlight are CSS.
const art = {
  map:['#a4ed90','#52c278',`
    <path fill="#e3ebea" d="M44 0h56v85L43 60z"/><path fill="#54b9fa" d="M0 90 100 36v64H0z"/>
    <path stroke="#fff" stroke-width="12" d="m-6 33 112 49M40-5l-4 111M45 39 90-5"/>
    <path stroke="#ffb224" stroke-width="6" d="m-6 33 112 49"/>
    <circle cx="54" cy="52" r="30" fill="#fff"/><circle cx="54" cy="52" r="26" fill="#007dff"/>
    <path d="M54 31 71 69 54 61 37 69Z"/>`],
  explore:['#ff9971','#f02a57',`
    <circle cx="50" cy="50" r="36" fill="none" stroke="white" stroke-width="5"/>
    <circle cx="50" cy="50" r="29" fill="none" stroke="#ffdfd7" stroke-width="4" stroke-dasharray="1.6 6"/>
    <path d="m31 70 10-29 29-10-10 29z"/><path fill="#ffbc74" d="m31 70 10-29 19 19z"/>
    <circle cx="50" cy="50" r="4.5" fill="#d92b46"/>`],
  messages:['#79ed6f','#12bf48',`<path d="M50 17c21 0 37 13 37 31S71 79 50 79q-7 0-13-2-9 6-21 7 8-7 9-14Q13 61 13 48c0-18 16-31 37-31Z"/>`],
  events:['#ff945d','#f43a4b',`<g transform="rotate(-18 50 50)"><path d="M15 27h70v14a9 9 0 0 0 0 18v14H15V59a9 9 0 0 0 0-18Z"/>
    <path d="M64 31v38" fill="none" stroke="#ff704e" stroke-width="3.5" stroke-dasharray="5 4"/>
    <path fill="#fa6046" d="m42 35 4 10 11 1-9 7 3 11-9-6-9 6 3-11-9-7 11-1Z"/></g>`],
  calendar:['#fff','#f7f7fa',`<text data-weekday x="50" y="27" font-size="18" fill="#ec3841" font-weight="600"></text>
    <text data-date x="50" y="84" font-size="61" font-weight="300" letter-spacing="-2" fill="#16161b"></text>`],
  projects:['#71dbff','#0075eb',`<path fill="#0879c7" d="M12 34q0-9 8-9h21l8 7h31q8 0 8 8v32H12z"/>
    <rect x="19" y="32" width="62" height="32" rx="5" fill="#bdebff"/><rect x="16" y="36" width="68" height="29" rx="5" fill="#def7ff"/>
    <path d="M11 47q0-7 7-7h64q7 0 7 7l-3 25q0 7-7 7H21q-7 0-7-7z"/>`],
  professors:['#767afa','#4031b8',`<path d="M9 41 50 21 91 41 50 61zM24 54l26 13 26-13v15Q50 90 24 69Z"/>
    <path d="M84 45v21" fill="none" stroke="#fff" stroke-width="4"/><path fill="#ffe89a" d="m80 74 2-12h4l2 12Z"/>`],
  services:['#4ed6d1','#009e96',`<path d="M13 37 50 16 87 37v5H13zm4 35h66v5H17zm-5 8h76v5H12z"/>
    <circle cx="50" cy="32" r="5" fill="#24b6b1"/>
    <path stroke="white" stroke-width="8" d="M24 46v22m17-22v22m18-22v22m17-22v22"/>`],
  market:['#ffc656','#ff770b',`<path d="M21 36h58l5 38q0 8-8 8H24q-8 0-8-8Z"/>
    <path fill="none" stroke="#fff" stroke-width="6" d="M35 37v-5a15 15 0 0 1 30 0v5"/>
    <path fill="none" stroke="#ff9931" stroke-linecap="round" stroke-width="5" d="M36 52c1 20 27 20 28 0"/>`],
  clubs:['#a265fa','#532acb',`<path d="M50 21C22-4 1 38 30 50 1 62 22 104 50 79 78 104 99 62 70 50 99 38 78-4 50 21Z"/>
    <path d="m50 30 6 14 14 6-14 6-6 14-6-14-14-6 14-6Z" fill="#804ce5"/>`],
  journal:['#ff7f84','#cf2254',`<path d="M14 26q17-6 33 4v48q-16-9-33-4Zm72 0q-17-6-33 4v48q16-9 33-4Z"/><path d="M66 23v24l5-5 5 5V23Z" fill="#ffb66d"/>`],
  guides:['#66cbff','#2673eb',`<circle cx="69" cy="40" r="12" fill="#cbeaff"/><path d="M50 74C50 46 91 46 91 70q0 4-5 4Z" fill="#cbeaff"/>
    <circle cx="38" cy="36" r="16"/><path d="M9 72C12 45 64 45 67 72q0 6-7 6H16q-7 0-7-6Z"/>`],
  profile:['#c299ff','#8951ef',`<circle cx="50" cy="50" r="36" stroke="white" stroke-width="5" fill="none"/>
    <circle cx="50" cy="40" r="14"/><path d="M23 74c3-23 51-23 54 0Q50 99 23 74Z"/>`],
  music:['#5da9ac','#104b54',`
    <circle cx="66" cy="32" r="17.6" fill="#ffdf99"/>
    <path fill="#e6fff8" d="M11 41 36 28h24l29 13v4H11zm7 8h64v4H18zm3 20h58v4H21z"/>
    <path fill="none" stroke="#e6fff8" stroke-width="4.5" d="M26 52v17m12-17v17m12-17v17m12-17v17m12-17v17"/>
    <path stroke="#ffe4ab" fill="none" stroke-linecap="round" stroke-width="3" d="M13 78h40m9 0h21M31 84h34m-23 6h16"/>`],
  studio:['#e8e9ed','#969aa4',`<path fill="#262831" d="M12 39q0-8 8-8h11l6-9h26l6 9h11q8 0 8 8v32q0 8-8 8H20q-8 0-8-8Z"/>
    <circle cx="50" cy="54" r="21" fill="#c6c9d0"/><circle cx="50" cy="54" r="17" fill="#141521"/><circle cx="50" cy="54" r="11" fill="#354369"/>
    <circle cx="50" cy="54" r="7" fill="#181931"/><circle cx="46" cy="49" r="4" fill="#8cbef7"/><circle cx="78" cy="40" r="4" fill="#ffcd57"/>`],
  settings:['#e8e9ee','#8a909b',`<circle cx="50" cy="50" r="39" fill="#474954"/>
    <circle cx="50" cy="50" r="32" stroke="#dddfe4" stroke-width="12" stroke-dasharray="3.1 3.6" fill="none"/>
    <circle cx="50" cy="50" r="27" stroke="#c5c6cd" stroke-width="5" fill="none"/>
    <path stroke="#c5c6cd" stroke-width="5" d="M50 24v26l22 13M50 50 28 63"/>
    <circle cx="50" cy="50" r="12" fill="#434550" stroke="#e2e4ec" stroke-width="5"/>`]
};

export function icon(id){
  const [top,bottom,artwork]=art[id] || art.services;
  let svg=artwork;
  if(id==='calendar'){
    const now=new Date();
    const part=opts=>now.toLocaleDateString('en-US',{timeZone:'Asia/Shanghai',...opts});
    svg=svg.replace('></text>', '>'+part({weekday:'short'}).toUpperCase()+'</text>')
      .replace('></text>', '>'+part({day:'numeric'})+'</text>');
  }
  return `<span class="os-icon" style="--top:${top};--bottom:${bottom}"><svg viewBox="0 0 100 100" fill="white" text-anchor="middle" aria-hidden="true">${svg}</svg></span>`;
}
