// Run after both Java traces and WebGL captures. FFMPEG points at the encoder.
const fs=require('node:fs'),assert=require('node:assert/strict'),sharp=require('sharp')
const {execFileSync}=require('node:child_process')
const encode=(...args)=>execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y',...args],{encoding:'utf8',windowsHide:true})
async function compare(game,title,oldShot,newShot){
 const d=(process.env.ARCADE_REVIEW_ROOT||'build')+'/'+game
 const read=(version,name)=>fs.readFileSync(d+'/'+version+'/'+name,'utf8')
 assert.equal(read('before','controls.txt'),read('after','controls.txt'))
 const ticks=v=>JSON.parse(read(v,'trace.json')).map(s=>s.tick)
 const times=ticks('before')
 assert.deepEqual(times,ticks('after'))
 const header=Buffer.from('<svg width="1728" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="1728" height="80" fill="#0c1931"/>'+
 ['BEFORE','AFTER'].map((label,i)=>'<g transform="translate('+864*i+' 0)" font-family="Arial, sans-serif" font-weight="bold"><text x="28" y="51" fill="'+(i?'#6aefd8':'#b8c5df')+'" font-size="24" letter-spacing="3">'+label+'</text><text x="830" y="51" text-anchor="end" font-size="29" fill="white">'+title+'</text></g>').join('')+'</svg>')
 await sharp(header).png().toFile(d+'/labels.png')
 const captures=await Promise.all(['before/web/'+oldShot,'after/web/'+newShot].map(n=>sharp(d+'/'+n+'.png').resize(864).png().toBuffer({resolveWithObject:true})))
 const height=captures[0].info.height
 assert.equal(height,captures[1].info.height)
 await sharp({create:{width:1728,height:height+80,channels:3,background:'#0c1931'}}).composite([{input:header,top:0,left:0},...captures.map((c,i)=>({input:c.data,top:80,left:i*864}))]).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(d+'/comparison.jpg')
 const check=path=>{
  const stats=encode('-xerror','-i',path,'-progress','pipe:1','-nostats','-f','null','-')
  const frames=Number([...stats.matchAll(/frame=(\d+)/g)].at(-1)[1])
  assert.equal(frames,times.length*3,path+' frame count')
  console.log(path,frames,'frames')
 }
 for(const v of ['before','after'])check(d+'/'+v+'/gameplay.mp4')
 const filter='[0:v]scale=864:486[a];[1:v]scale=864:486[b];[a][b]hstack,pad=1728:566:0:80,drawbox=x=862:y=80:w=4:h=486:c=0x0c1931:t=fill[pair];[pair][2:v]overlay=0:0'
 encode('-i',d+'/before/gameplay.mp4','-i',d+'/after/gameplay.mp4','-i',d+'/labels.png','-filter_complex',filter,'-an','-threads','6','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',d+'/comparison.mp4')
 check(d+'/comparison.mp4')
 encode('-i',d+'/after/gameplay.mp4','-vf','fps=1,scale=280:-2,tile=4x6','-frames:v','1',d+'/overview.jpg')
}
async function flyover(){
 const d=(process.env.ARCADE_REVIEW_ROOT||'build')+'/orbit'
 const sources=['before','after'].flatMap(v=>['-i',d+'/'+v+'/ship.mp4'])
 encode(...sources,'-i',d+'/labels.png','-filter_complex','[0:v]scale=864:486[a];[1:v]scale=864:486[b];[a][b]hstack,pad=1728:566:0:80[pair];[pair][2:v]overlay=0:0','-an','-threads','6','-c:v','libx264','-crf','16','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',d+'/flyover.mp4')
 encode('-ss','3.35','-i',d+'/flyover.mp4','-frames:v','1','-q:v','2',d+'/flyover.jpg')
}
async function main(){
 if(process.argv.includes('--flyover'))return flyover()
 const hopShot=process.env.HOP_SHOT||'hop-charge'
 await compare('hop','Campus Hop',hopShot,hopShot)
 await compare('orbit','Dark Orbit',process.env.ARCADE_REVIEW_ROOT?'orbit-station0':'orbit-play','orbit-station0')
}
main().catch(e=>{console.error(e.message.slice(0,900));process.exitCode=1})
