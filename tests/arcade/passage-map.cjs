// Sidecar for the uncut HUD film. Pixels in the game viewport are not retouched.
const {once}=require('node:events')
const {spawn}=require('node:child_process')
const sharp=require('sharp'),fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict')
const folder=(process.env.ARCADE_REVIEW_ROOT||'build/tidal')+'/orbit'
const unpack=v=>JSON.parse(z.gunzipSync(fs.readFileSync(folder+'/'+v+'/orbit.gz'))).scenes[0]
const plan=unpack('after'),old=unpack('before')
const dir=folder+'/after/passages/'
const shots=JSON.parse(fs.readFileSync(dir+'chapters.json'))
const trace=JSON.parse(fs.readFileSync(dir+'trace.json'))
const width=448,height=648
const names=['左舷观星廊','舰桥联络道','机库长廊','育种室支路','离子引擎通道','跃迁联络道','观测台折廊']
const fmt=n=>String(n).padStart(2,'0')
function line(points,color,weight){
 return '<polyline fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="'+color+'" stroke-width="'+weight+'" points="'+points.join(' ')+'"/>'
}
function deck(p,focus=-1){
 const svg=[]
 const route=p.routes?.[focus]
 for(const [i,polygon] of p.polygons.entries()){
  const chosen=route?.a===i||route?.b===i
  svg.push('<polygon fill="'+(chosen?'#155c68':'#19324a')+'" points="'+polygon.join(' ')+'"/>')
 }
 for(const [x,z,u,v,d] of p.segments)svg.push(line([[x,z],[u,v]],'#84aac9',d*.96))
 for(const r of p.routes||[])if(!route||route===r){
  svg.push(line(r.points,'#062130',1.44),line(r.points,'#64f4d1',.77))
 }
 if(route){
  for(const c of [route.a,route.b]){
   const [x,z]=p.cells[c]
   svg.push('<circle cx="'+x+'" cy="'+z+'" r="1.17" fill="#0e1929" stroke="#7cfde7" stroke-width=".59"/>')
  }
 }else{
  for(const [x,z,,,c,label] of p.cells)svg.push('<rect x="'+(x-2.84)+'" y="'+(z-1.52)+'" width="5.68" height="3.25" rx=".72" fill="#132b41"/><text x="'+x+'" y="'+(z+.81)+'" style="font-size:2.43px" text-anchor="middle" fill="white">'+label+'</text>')
 }
 return svg.join('')
}
function header(w,h){
 return '<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#081421"/><g font-family="Microsoft YaHei, sans-serif" fill="#e4f2fc">'
}
function text(x,y,str,size,color='#d7e7f4',extra=''){
 return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" '+extra+'>'+str+'</text>'
}
async function plans(){
 const svg=[header(1600,986)]
 for(const [i,p] of [old,plan].entries()){
  const color=i?'#7bf3d5':'#91b0c6'
  svg.push('<g transform="translate('+i*800+' 0)">')
  svg.push(text(44,64,i?'新版   /   07 条新增通路':'上一版   /   原有动线',34,color,'font-weight="bold"'))
  svg.push(text(44,111,p.cells.length+' 个舱区      '+p.gates.length+' 道门      '+(p.bounds.length-p.steelwork)+' 组设备',23))
  svg.push('<g transform="translate(400 536) scale(9.22)">'+deck(p)+'</g></g>')
 }
 svg.push('<path d="M800 38 V906" stroke="#284863" stroke-width="2"/>')
 svg.push(text(44,950,'DKU ARCADE    /    DARK ORBIT',20,'#82a3bf','letter-spacing="2"'))
 svg.push(text(844,950,'绿色线路为新通道中心线，位置取自实际关卡数据',21,'#7bf3d5'))
 await sharp(Buffer.from(svg.join('')+'</g></svg>')).png().toFile(folder+'/layout.png')
}
async function card(info){
 const {route:i,distance}=info,{a,b}=plan.routes[i]
 const caption=plan.cells[a][2]+'   →   '+plan.cells[b][2]
 const svg=header(width,height)+text(30,42,'DARK ORBIT     /     '+fmt(i+1)+'   OF   07',17,'#73ead0','letter-spacing="1.7"')+
  text(28,98,names[i],33,'white','font-weight="bold"')+text(30,140,caption,21)+
  '<g transform="translate(224 359) scale(4.88)">'+deck(plan,i)+'</g>'+
  text(30,590,'实跑  '+distance.toFixed(1)+' m',25,'#7ef2d4')+text(418,590,'新版   /   1×',19,'#adc4da','text-anchor="end"')+
  '<rect x="30" y="616" width="388" height="4" fill="#29485e"/></g></svg>'
 return sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer()
}
async function main(){
 await plans()
 if(process.argv.includes('--plan'))return
 const encoder=spawn(process.env.FFMPEG,['-y','-v','error','-i',dir+'gameplay.mp4','-f','rawvideo','-pix_fmt','rgb24','-s','448x648','-r','60','-i','pipe:0',
  '-filter_complex','[0:v]setsar=1[game];[1:v]format=yuv420p[track];[game][track]hstack=shortest=1','-an','-threads','6','-c:v','libx264','-crf','17','-preset','veryfast','-movflags','+faststart',folder+'/passages.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const done=once(encoder,'exit')
 try{
  for(const info of shots){
   const bg=await card(info)
   assert.equal(bg.length,width*height*3)
   for(let k=0;k<info.ticks;k++){
    const frame=trace[k+info.start],pilot=frame.players.find(p=>p.id===frame.uid)
    const x=224+4.88*pilot.x,y=359+4.88*pilot.z
    const rgb=Buffer.from(bg)
    function pixel(px,py,r,g,b){
     const offset=(py*width+px)*3
     rgb[offset]=r;rgb[offset+1]=g;rgb[offset+2]=b
    }
    for(let j=Math.floor(y-10);j<=y+10;j++)for(let i=Math.floor(x-10);i<=x+10;i++){
     const d=Math.hypot(i-x,j-y)
     if(d<5.5)pixel(i,j,255,205,72)
     else if(d<7.5)pixel(i,j,8,26,41)
     else if(d<9)pixel(i,j,255,249,181)
    }
    for(let j=616;j<620;j++)for(let i=30;i<30+388*(k+1)/info.ticks;i++)pixel(i,j,112,238,208)
    for(let sub=0;sub<3;sub++)if(!encoder.stdin.write(rgb))await once(encoder.stdin,'drain')
   }
   console.log(info.route,info.ticks)
  }
  encoder.stdin.end()
  assert.equal((await done)[0],0)
 }finally{if(encoder.exitCode===null)encoder.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
