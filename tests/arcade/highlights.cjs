// Editorial cuts only. Full uncut comparison videos are available beside this reel.
const sharp=require('sharp'),fs=require('node:fs'),{execFileSync}=require('node:child_process')
const root=process.env.ARCADE_REVIEW_ROOT||'build/interiors'
const run=(...args)=>execFileSync(process.env.FFMPEG,['-v','error','-y',...args],{cwd:root,windowsHide:true,encoding:'utf8'})
// All intervals are counted in 30 fps output frames.
const clips=[
 ['orbit/flyover',61,100,'全舰布局','俯瞰'],
 ['orbit/interiors',75,150,'医疗室 → 生态舱','舱内巡览'],
 ['orbit/interiors',375,75,'右舷机库','舱内巡览'],
 ['orbit/interiors',525,75,'跃迁核心','舱内巡览'],
 ['orbit/detail',0,57,'头盔与服装','近景 0.5×'],
 ['orbit/comparison',2,102,'第三人称跑动','实机 1×'],
 ['orbit/detail',57,122,'穿过舱门','近景 0.5×'],
 ['orbit/detail',186,82,'终端校准','近景 0.5×'],
 ['hop/detail',0,63,'单人落地','近景 0.5×'],
 ['hop/detail',63,108,'踩头与侧滑','近景 0.5×'],
 ['hop/detail',171,99,'四人同步落地','近景 0.5×'],
 ['hop/comparison',545,88,'十六人同台','实机 1×'],
 ['hop/detail',270,111,'十六人同步落地','近景 0.5×']
]
const tidal=process.argv.includes('--tidal')
if(tidal||process.argv.includes('--shipyard')){
 clips[2]=['orbit/interiors',300,75,'仓储区','舱内巡览']
 clips.push(['hop/waves',45,120,'两批落地 · 五组踩头','近景 0.5×'])
}
if(tidal){
 // The previous deck had no counterpart to these routes. Label both
 // viewpoints explicitly and show the new route beside its actual machinery.
 clips.splice(1,0,
  ['orbit/passages',31,112,'左舷观星廊','应急救生舱',0],
  ['orbit/passages',281,112,'舰桥联络道','星球推演台',1],
  ['orbit/passages',485,112,'机库长廊','机库运载器',2],
  ['orbit/passages',787,112,'育种室支路','转运检修架',3])
 // Include the transition from a head landing onto a crouching support.
 clips[clips.length-1]=['hop/waves',48,63,'两批落地 · 五组踩头','近景 0.5×']
 clips.push(['hop/waves',151,57,'下方队友蓄力','近景 0.5×'])
}
async function main(){
 const args=[],filter=[],names=[]
 let i=0,total=0
 for(const [video,start,frames,topic,mode,annex] of clips){
  const live=video.endsWith('/comparison')||video.endsWith('/flyover'),w=live?864:960,h=live?486:540
  args.push('-ss',String(start/30),'-i',video+'.mp4')
  const first=video.endsWith('/interiors')&&start===75
  const labels=first?['医疗室','生态舱']:[topic]
  let last='['+(i++)+':v]'
  const key='v'+i
  if(annex!=null){
   args.push('-ss',String(annex*112/30),'-i','orbit/annex.mp4')
   filter.push(last+'fps=30,trim=end_frame='+frames+',setpts=PTS-STARTPTS,crop=1152:648:0:0,scale=960:540,setsar=1[walk'+annex+']')
   filter.push('['+(i++)+':v]fps=30,trim=end_frame='+frames+',setpts=PTS-STARTPTS,setsar=1[bay'+annex+']')
   filter.push('[walk'+annex+'][bay'+annex+']hstack=shortest=1,pad=1920:620:0:80,drawbox=x=959:y=80:w=2:h=540:c=0x0a1322:t=fill['+key+']')
  }else filter.push(last+'fps=30,trim=end_frame='+frames+',setpts=PTS-STARTPTS,crop='+2*w+':'+h+':0:80,scale=1920:540:flags=lanczos,setsar=1,pad=1920:620:0:80,drawbox=x=959:y=80:w=2:h=540:c=0x0a1322:t=fill['+key+']')
  last='['+key+']'
  for(const [j,title] of labels.entries()){
   const filename='cuts/label-'+i+'.png'
   const svg=`<svg width="1920" height="80" xmlns="http://www.w3.org/2000/svg"><rect width="1920" height="80" fill="#0c1626"/>
    <g font-family="Microsoft YaHei, sans-serif" font-size="27"><text x="32" y="50" fill="#c0d3ea">旧版　/　${title}</text><text x="992" y="50" fill="#7cf0d4">新版　/　${title}</text><text x="1886" y="50" fill="#d0e2fa" text-anchor="end" font-size="24">${video.startsWith('orbit')?'暗星计划':'跳跳校园'}　·　${mode}</text></g></svg>`
   const heading=annex==null?svg:svg.replace('旧版　/　','新版实跑　/　').replace('新版　/　'+title,'新增设备　/　'+mode).replace('暗星计划　·　'+mode,'暗星计划　·　1×')
   await sharp(Buffer.from(heading)).png().toFile(root+'/'+filename)
   args.push('-i',filename)
   const out='[bar'+i+']'
   filter.push(last+'['+(i++)+':v]overlay=0:0'+(j?":enable='gte(n,75)'":'')+out)
   last=out
  }
  names.push(last);total+=frames
 }
 filter.push(names.join('')+'concat=n='+clips.length+':v=1:a=0,format=yuv420p[master]')
 run('-filter_complex_threads','3',...args,'-filter_complex',filter.join(';'),'-map','[master]','-threads','6','-an','-c:v','libx264','-crf','16','-preset','veryfast','-movflags','+faststart','highlights.mp4')
 const stats=run('-xerror','-i','highlights.mp4','-progress','pipe:1','-nostats','-f','null','-')
 const count=Number([...stats.matchAll(/frame=(\d+)/g)].at(-1)[1])
 console.log(count,total,'frames',count/30,'seconds')
 if(total!==count)throw Error('Highlight duration mismatch')
 run('-i','highlights.mp4','-vf','fps=1,scale=384:124,tile=4x'+(tidal?15:12),'-frames:v','1','cuts/overview.jpg')
}
fs.mkdirSync(root+'/cuts',{recursive:true})
main().catch(e=>{console.error(e.message.slice(-800));process.exitCode=1})
