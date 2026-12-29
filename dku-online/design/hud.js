/* Journal v1. Keep a single set of native controls for the lifetime of the session. */
function journalOverlay(canvas,send,clear) {
  const root=document.createElement('section'), dock=document.createElement('div');
  root.id='fieldbook';
  root.hidden=true;
  root.setAttribute('aria-label','DKU Online');
  root.append(dock);
  document.body.append(root);
  let last=-1,started=0,labels=null;
  // The native build fills this palette from the local SVGs.
  const colouredIcons={};
  const buttons=JournalActions.slice(0,8).map(({id,key,icon})=>{
    const b=document.createElement('button'),image=document.createElement('img'),caption=document.createElement('span');
    image.alt='';
    const symbol=id===7?'bell':icon;
    if(Object.hasOwn(colouredIcons,symbol)){
      image.src=colouredIcons[symbol];image.dataset.ink='';
    }else image.src='design/'+symbol+'.svg';
    b.append(image,caption);
    b.dataset.action=key;
    b.onclick=()=>{
      canvas.focus({preventScroll:true});
      clear();
      send('journal '+id);
    };
    (id<=5?dock:root).append(b);
    return b;
  });
  const mq=matchMedia('(prefers-reduced-motion: reduce)');
  function update(flags) {
    if(!(flags&16))started=0;
    else if(!started)started=performance.now();
    const compact=started&&performance.now()-started>=2000?64:0;
    const locale=window.CampusLocale;
    // Starting a stride does not change any caption. Keep focus and
    // glyph runs intact through motion, interaction and compact mode.
    const next=((flags&~16)|compact)+':'+locale?.state?.lang;
    if(next===last)return;
    last=next;
    root.hidden=!(flags&1);
    root.classList.toggle('compact',!!compact);
    root.classList.toggle('quiet',!!(flags&32)||mq.matches);
    root.toggleAttribute('data-wj-night',!!(flags&2));
    buttons[7].hidden=!(flags&4);
    const lang=flags&8?'en':'zh';
    const language=locale?.state?.lang||lang;
    const key=language+':'+lang;
    if(labels===key)return;
    labels=key;
    root.lang=language;
    buttons.forEach((b,i)=>{
      const label=locale?.text?.(JournalActions[i][lang])??JournalActions[i][lang];
      b.lastChild.textContent=label;
      b.setAttribute('aria-label',label);
      b.title=label+(i===1?' · Tab':i===7?' · Q':'');
    });
  }
  root.addEventListener('keydown',e=>{
    if(['Escape','F6'].includes(e.key)){
      e.preventDefault();
      canvas.focus();
    }
    if(['ArrowRight','ArrowLeft'].includes(e.key)){
      e.preventDefault();
      const active=buttons.filter(b=>!b.hidden);
      active[(active.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+active.length)%active.length].focus();
    }
    e.stopPropagation();
  });
  root.addEventListener('keyup',e=>e.stopPropagation());
  root.addEventListener('focusin',clear);
  return {update,focus(){if(root.hidden)return false;buttons[0].focus();return true;}};
}
