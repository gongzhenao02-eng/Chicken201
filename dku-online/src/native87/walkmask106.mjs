// The campus mask is a continuous little-bit-first stream, with no row padding.
// Cache only terrain. Doors, stamps, navigation and the player stay dynamic.
const bases=new WeakMap();
const colors=new Uint32Array(Uint8Array.of(42,94,95,255,217,235,221,255).buffer);

function base(mask,w,h){
  let entry=bases.get(mask);
  if(entry&&entry.surface.width===w&&entry.surface.height===h)return entry;
  const surface=document.createElement('canvas');
  surface.width=w;surface.height=h;
  entry={surface,ctx:surface.getContext('2d'),bits:mask.slice(),rows:0};
  bases.set(mask,entry);
  return entry;
}

function draw(entry,first,end){
  const {surface,ctx,bits}=entry,w=surface.width;
  const img=ctx.createImageData(w,end-first);
  const pixels=new Uint32Array(img.data.buffer,img.data.byteOffset,img.data.length/4);
  let p=first*w,i=0;
  for(;i<pixels.length&&(p&7);i++,p++)pixels[i]=colors[bits[p>>3]>>(p&7)&1];
  for(;i+8<=pixels.length;i+=8,p+=8){
    const b=bits[p>>3];
    pixels[i]=colors[b&1];pixels[i+1]=colors[b>>1&1];
    pixels[i+2]=colors[b>>2&1];pixels[i+3]=colors[b>>3&1];
    pixels[i+4]=colors[b>>4&1];pixels[i+5]=colors[b>>5&1];
    pixels[i+6]=colors[b>>6&1];pixels[i+7]=colors[b>>7];
  }
  for(;i<pixels.length;i++,p++)pixels[i]=colors[bits[p>>3]>>(p&7)&1];
  ctx.putImageData(img,0,first);
  entry.rows=Math.max(entry.rows,end);
}

// If the map opens during warmup, finish immediately. In-place terrain changes
// invalidate only rows spanning the modified bytes, even mid-warmup.
export function paintWalkMask(mask,w,h){
  const entry=base(mask,w,h),bits=entry.bits;
  let first=entry.rows,end=h;
  if(first){
    let a=0,b=bits.length;
    while(a<b&&mask[a]===bits[a])a++;
    if(a<b){
      while(mask[b-1]===bits[b-1])b--;
      first=Math.min(first,Math.floor(8*a/w));
      if(entry.rows===h)end=Math.min(h,Math.ceil(8*b/w));
      bits.set(mask.subarray(a,b),a);
    }
  }
  if(first<end)draw(entry,first,end);
  return entry.surface;
}

export function warmWalkMask(mask,w,h){
  if(!window.requestIdleCallback||bases.has(mask))return;
  let entry;
  function slice(deadline){
    if(entry?bases.get(mask)!==entry||entry.rows===h:bases.has(mask))return;
    if(deadline.timeRemaining()>3){
      entry??=base(mask,w,h);
      const until=performance.now()+1.5;
      do{
        draw(entry,entry.rows,Math.min(entry.rows+32,h));
        if(entry.rows===h)return;
      }while(performance.now()<until&&deadline.timeRemaining()>2);
    }
    window.requestIdleCallback(slice);
  }
  window.requestIdleCallback(slice);
}
