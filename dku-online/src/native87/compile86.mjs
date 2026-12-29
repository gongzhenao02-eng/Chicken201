// Keep the GLSL source of truth in surface.mjs. Only prune whole unused
// functions from the entry programs. Unknown layouts keep the complete source.
export function entryShader(source,sports,firstFrame=false,layer=null,settled=!firstFrame){
  // Resolve the small first-frame branches before tracing dependencies.
  // Only the branch named here is private to the browser. Every other
  // conditional is left to the original shader assembly below.
  // The brief desktop warm-up skips fine paving and painted night detail.
  // On mobile keep these in the permanent, low-reflection shader.
  const base=source.replace(/\/\/ SETTLED_BEGIN([\s\S]*?)\/\/ SETTLED_END/g,(_,detail)=>settled?detail:'');
  const resolved=base.replace(/#ifdef DKU_FIRST92\b([\s\S]*?)#endif/g,(_,both)=>{
    const [brief,detail='']=both.split('#else');
    return firstFrame?brief:detail;
  });
  // The material table groups vision glass and mixed architectural
  // batches. Only site rows carry the track, court and water. Resolve the
  // branches before following dependencies, including the old overloads.
  const selected=resolved.replace(/\/\/ (SITE|ENVELOPE)92_BEGIN\b([\s\S]*?)\/\/ \1_END92\b/g,
    (_,kind,body)=>!layer||kind===layer?body:'');
  const program=selected.replace(/#ifdef SPORTS_WINDOW([\s\S]*?)#else([\s\S]*?)#endif/,(_,glass,campus)=>sports?glass:campus)
    .replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g,' ')
    .replace(/#ifdef DKU_DETAIL_OCTAVES([\s\S]*?)#else[\s\S]*?#endif/,'$1');
  if(/#(if|else|endif)/.test(program)||!program.includes('#define DKU_DETAIL_OCTAVES'))return source;
  const pattern=/^[ \t]*(?:vec[234]|mat[234]|float|int|bool|void)\s+(\w+)\s*\([^{};]*\)\s*\{/gm;
  const pieces=[],groups=new Map(),required=new Set(['main']);
  let start=0,header;
  while((header=pattern.exec(program))){
    let end=pattern.lastIndex,n=1;
    while(n&&end<program.length){
      const ch=program[end++];
      if(ch==='{')n++;
      else if(ch==='}')n--;
    }
    if(n)return source;
    pieces.push(['',program.slice(start,header.index)]);
    const name=header[1],block=program.slice(header.index,end);
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(block);
    pieces.push([name,block]);
    start=pattern.lastIndex=end;
  }
  if(!groups.has('main'))return source;
  pieces.push(['',program.slice(start)]);
  function mark(block){
    for(const m of block.matchAll(/\b(\w+)\s*\(/g))if(groups.has(m[1]))required.add(m[1]);
  }
  for(const [name,block] of pieces)if(!name)mark(block);
  // Set iteration also visits functions reached by earlier calls. Preserve
  // source order and every overload when a name is referenced.
  for(const key of required)for(const fn of groups.get(key))mark(fn);
  const pruned=pieces.filter(([name])=>!name||required.has(name)).map(p=>p[1]).join('').replace(/\n\s*\n/g,'\n');
  // Keep the entry shader inside the existing source budget. Preserve
  // line numbers, directives and every operator, including spaced signs.
  return firstFrame&&!settled?pruned.replace(/^[ \t]+/gm,''):pruned;
}
