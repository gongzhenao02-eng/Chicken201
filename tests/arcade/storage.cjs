const assert=require('node:assert/strict'),{chromium}=require('playwright')
const {origin}=require('./network.cjs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||undefined})
 try{
  const page=await browser.newPage()
  const paths=[]
  page.on('request',r=>{if(r.url().includes('/api/arcade/packs/'))paths.push(r.url().split('/').pop())})
  await page.goto(origin+'/arcade/')
  await page.waitForSelector('#card-hop')
  assert.deepEqual(paths,[])
  for(const game of ['hop','orbit']){
    const result=await page.evaluate(async game=>{
      const lib=await import('/arcade/storage.js')
      const {games}=await (await fetch('/api/arcade/catalog')).json()
      const pack=games.find(g=>g.id===game),other=games.find(g=>g.id===(game==='hop'?'orbit':'hop'))
      let ctrl=new AbortController()
      const signal=ctrl.signal
      const cache=await caches.open('dku-arcade-1')
      const url='/api/arcade/packs/'+game
      await cache.put(url,new Response('broken'))
      await lib.install(pack,signal)
      await lib.install(other,signal)
      const repaired=(await lib.status(pack)).hash===pack.hash
      await lib.install(pack,signal)
      const stale={...pack,hash:'old'}
      let updateRejected=false,cancelled=false
      try{await lib.install(stale,signal)}catch{updateRejected=true}
      const intact=(await lib.install(pack,signal)).id===pack.id
      localStorage.setItem('dku-arcade.stats.1.'+game,'{"best":21}')
      await lib.erase(pack)
      ctrl.abort()
      try{await lib.install(pack,signal)}catch(e){cancelled=e.name==='AbortError'}
      return {repaired,updateRejected,intact,cancelled,
        removed:!await lib.status(pack)&&!await cache.match(url),
        retained:!!await lib.status(other)&&JSON.parse(localStorage.getItem('dku-arcade.stats.1.'+game)).best===21}
    },game)
    console.log('requests',paths,'checks',result)
    assert(Object.values(result).every(Boolean))
    assert.deepEqual(paths.splice(0),game==='hop'?['hop','orbit','hop']:['orbit','hop','orbit'])
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
