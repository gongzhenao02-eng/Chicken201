'use strict';
// Node's stripTypeScriptTypes removes type syntax but accepts dangling names.
// Check the exact ES modules of each build, including dormant UI handlers.
const fs=require('node:fs'),path=require('node:path');
const {parse}=require('acorn'),{analyze}=require('eslint-scope'),globals=require('globals');
const permitted=new Set([...Object.keys(globals.browser),...Object.keys(globals.es2025),
  ...Object.keys(globals.worker),...Object.keys(globals.serviceworker)]);
function inspect(folder){
  require('./session.cjs').checkLandmarks(folder);
  const root=path.resolve(folder,'native');
  const sources=fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.mjs')||f==='sw.js');
  // The fieldbook HUD is loaded by a classic script in the Web shell.
  const hud=fs.readFileSync(path.join(root,'index.html'),'utf8').includes('src="design/hud.js"')&&
    /function\s+journalOverlay\(/.test(fs.readFileSync(path.join(root,'design','hud.js'),'utf8'));
  const failures=[];
  for(const f of sources){
    const s=fs.readFileSync(path.join(root,f),'utf8');
    const ast=parse(s,{ecmaVersion:'latest',sourceType:'module',locations:true,ranges:true});
    const scopes=analyze(ast,{ecmaVersion:2024,sourceType:'module',optimistic:true});
    // Catch immediate reads of later lexical declarations, including a
    // local name shadowing an imported factory. Nested callbacks can run
    // later and deliberately close over a variable defined below them.
    for(const scope of scopes.scopes){
      for(const v of scope.variables){
        const def=v.defs[0];
        if(def?.type!=='Variable'||!['let','const'].includes(def.kind))continue;
        for(const ref of v.references){
          if(ref.isRead()&&ref.from.variableScope===scope.variableScope&&
             ref.identifier.start<def.name.start)
            failures.push([f,ref.identifier.loc.start.line,v.name,'read before declaration']);
        }
      }
    }
    for(const r of scopes.globalScope.through){
      const {name,loc}=r.identifier;
      if(hud&&(f==='main.mjs'||f==='run116.mjs')&&name==='journalOverlay'&&!r.isWrite())continue;
      if(!permitted.has(name))failures.push([f,loc.start.line,name,r.isWrite()?'write':'read']);
    }
  }
  console.log(folder,sources.length,'scripts,',failures.length,'reference errors');
  for(const row of failures.slice(0,25))console.log(...row);
  return failures;
}
for(const folder of process.argv.slice(2))if(inspect(folder).length)process.exitCode=1;
