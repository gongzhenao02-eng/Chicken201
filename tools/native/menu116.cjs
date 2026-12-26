// HTTP-only optimization of the game entry. No alternate renderer, save format
// or coordinate system. The raw and file:// paths retain the original loader.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

function menu(base){
 const dir=path.join(base,'pack'),data=JSON.parse(fs.readFileSync(path.join(dir,'campus.json'),'utf8'));
 const offsets={},parts=[];
 let at=0;
 for(const [id,info] of Object.entries(data.scenes)){
  if(!/^[A-Za-z0-9_-]+$/.test(id))throw Error('Invalid room name');
  const part=fs.readFileSync(path.join(dir,id+'.stand'));
  if(part.length!==Math.ceil(info.w*info.h/8)||crypto.createHash('sha256').update(part).digest('hex')!==info.sha256)
   throw Error('Mismatched walk mask '+id);
  offsets[id]=[at,at+part.length];at+=part.length;parts.push(part);
 }
 const file='pack/arrival116.bin';
 fs.writeFileSync(path.join(base,file),Buffer.concat(parts));
 // Fail loudly if a change to the TypeScript entry invalidates this transform.
 // The source calls and their individual error handlers remain the fallback.
 const plugin={name:'parallel-menu',setup(build){
  build.onLoad({filter:/main\.mjs$/},args=>{
   if(args.path!==path.join(base,'main.mjs'))return;
   let source=fs.readFileSync(args.path,'utf8');
   const replace=(before,after)=>{
    if(source.split(before).length!==2)throw Error('Review menu adapter: '+before);
    source=source.replace(before,()=>after);
   };
   const ab="Promise.all([import('./ab/building.mjs'),import('./ab/guide.mjs')])";
   const npc="Promise.all([read('npc-defaults.json').then(r=>r.json()),fetch('npc-director/assets/cast.json').then(r=>r.json())])";
   replace('await '+ab,'(await earlyAB)||await '+ab);
   replace('await '+npc,'(await earlyPeople)||await '+npc);
   const marker="const data=await (await read('campus.json')).json();";
   replace(marker,`
    const intent116=new URLSearchParams(location.search);
    const full116=intent116.get('album')!=='1';
    const earlyAB=full116&&intent116.get('ab')!=='legacy'?${ab}.catch(()=>null):null;
    const earlyPeople=full116?${npc}.catch(()=>null):null;
    const maskRequest=read('arrival116.bin').then(r=>r.arrayBuffer()).catch(()=>null);
    ${marker}
    let joined=await maskRequest;
    const slices=${JSON.stringify(offsets)};
   `);
   const individual="const bytes=await (await read(id+'.stand')).arrayBuffer();";
   replace(individual,`
    const bounds=slices[id];
    if(joined&&joined.byteLength===${at}&&bounds){
     const bytes=joined.slice(bounds[0],bounds[1]);
     if(bytes.byteLength===Math.ceil(info.w*info.h/8)&&
        (!crypto.subtle||await digest(bytes)===info.sha256))return [id,new Uint8Array(bytes)];
    }
    ${individual}
   `);
   replace('const s=new Motion(data,grids);','joined=null;const s=new Motion(data,grids);');
   return {contents:source,loader:'js',resolveDir:base};
  });
 }};
 return {file,plugin};
}
module.exports=menu;
