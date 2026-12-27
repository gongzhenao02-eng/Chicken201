// Campus Rush uses a small in-engine still. Other cards use vector illustrations.
export const subtitles={rush:'水上障碍赛　·　3–6 分钟',hop:'蓄力跳跃　·　1–3 分钟',move:'默契搬运　·　3–5 分钟',orbit:'身份推理　·　6–12 分钟'}
const person=(x,y,h,color,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${h/100})" stroke-linecap="round">
<path d="M-12 61L-25 84L-39 78M9 61L23 76L26 95" fill="none" stroke="#173447" stroke-width="14"/>
<path d="M-38 78l-4 -5M26 95l9 0" stroke="white" stroke-width="12"/>
<path d="M-16 42L-35 46L-43 31M14 43L34 47L43 34" fill="none" stroke="${color}" stroke-width="13"/>
<rect x="-23" y="24" width="46" height="46" rx="18" fill="${color}"/>
<circle cy="9" r="27" fill="#fff6e3"/><rect x="-15" y="1" width="39" height="20" rx="10" fill="#173447"/><path d="M0 9v4M13 9v4" stroke="#b4f8ee" stroke-width="4"/></g>`
const disk=(x,y,w,c)=>`<g transform="translate(${x},${y}) scale(${w/100})"><path fill="#164460" d="M-50 0v18a50 20 0 0 0 100 0V0"/><ellipse cy="5" rx="50" ry="21" fill="#ee7d3b"/><ellipse rx="50" ry="21" fill="${c}"/><ellipse rx="32" ry="13" fill="none" stroke="#fff" stroke-width="4"/></g>`
const star=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" fill="#fff8de" d="M0 -15 Q1 -1 13 0Q1 2 0 15Q-1 1 -13 0 Q-1 -2 0 -15"/>`
const illustrations={
 hop:`<rect width="360" height="264" fill="#fed776"/><circle cx="253" cy="99" r="74" fill="#ffe9a4"/>
 <path fill="#f8ac4d" d="M0 254L360 121V264H0"/>
 <g transform="translate(241 144)"><ellipse rx="69" ry="27" cy="70" fill="#fff8ed"/><ellipse cx="49" cy="30" rx="26" ry="19" stroke="#fff8ed" fill="none" stroke-width="12"/><path fill="#fff8ed" d="M-52 0h104v34a52 42 0 0 1 -104 0Z"/><ellipse rx="52" ry="21" fill="#fff"/><ellipse rx="45" ry="16" fill="#794232"/><path stroke="#fff6cd" stroke-width="6" fill="none" d="M-20 0Q4 17 21 0Q17 -12 -2 -4Z"/></g>
 <path d="M10 240L85 206L165 233L90 268H10Z" fill="#159789"/><path d="M10 225L85 191L165 218L90 253L10 225" stroke="#173749" stroke-width="9" fill="#fffaf0"/><path d="M36 221l74 25" stroke="#f25a39" stroke-width="9"/>
 <path stroke="#fff" stroke-width="5" fill="none" stroke-dasharray="5 8" d="M62 184Q68 70 139 77T236 113"/>${person(156,55,90,'#10a08b',13)}${star(295,58,.8)}${star(57,99,1.1)}`,
 move:`<rect width="360" height="264" fill="#98cfad"/><path fill="#e6f7ce" d="M34 50h292v125H34z"/><path stroke="#7ab699" stroke-width="8" d="M34 115h292M180 50v120"/><path d="M0 161H360V264H0" fill="#e3a26a"/><path d="M0 201H360M0 231H360M57 162L40 264M280 163L300 264" stroke="#cc8855" stroke-width="3"/>
 ${person(48,124,88,'#ffca31',-13)}${person(310,119,84,'#1b988b',12)}
 <g transform="translate(177 151) rotate(-12)"><rect x="-90" y="-64" width="180" height="108" rx="24" fill="#ba423b"/><rect x="-85" y="-58" width="81" height="64" rx="13" fill="#fc7355"/><rect x="4" y="-58" width="81" height="64" rx="13" fill="#fc7355"/>
 <rect x="-84" y="-2" width="168" height="31" rx="12" fill="#ffae77"/><rect x="-104" y="-28" width="30" height="73" rx="12" fill="#f85a41"/><rect x="74" y="-28" width="30" height="73" rx="12" fill="#f85a41"/><path d="M-86 45v13M86 45v13" stroke="#473136" stroke-width="12"/></g>${star(137,62,.9)}`,
 orbit:`<rect width="360" height="264" fill="#172744"/><circle cx="263" cy="86" r="64" fill="#6d7abc"/><circle cx="282" cy="97" r="60" fill="#45518c"/><ellipse cx="257" cy="88" rx="122" ry="15" transform="rotate(-26 257 88)" fill="none" stroke="#c5beff" stroke-width="5"/>
 <path fill="#37466c" d="M0 125H139L360 257V264H0Z"/><path fill="#47638a" d="M0 160H148L360 247V264H0Z"/><path stroke="#fc705d" stroke-width="7" d="M0 136L128 136L360 237"/>
 ${person(114,79,139,'#e55642',-5)}${person(262,169,74,'#7ad9ca',6)}${star(52,70,1)}${star(176,55,.6)}${star(312,145,.8)}`}
export const cover=id=>id==='rush'?'<img src="rush-cover.webp" alt="湖面风车赛道上的三位冲关选手">':`<svg viewBox="0 0 360 264" aria-hidden="true">${illustrations[id]}</svg>`
