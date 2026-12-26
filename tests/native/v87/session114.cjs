// Run only through desk114.py against its new, disposable H2 instance.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const base=process.argv[2];
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(base));
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-dev-shm-usage']});
 try{
  const ctx=await browser.newContext({viewport:{width:1230,height:900}});
  const p=await ctx.newPage(),other=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(11000);
  p.on('pageerror',e=>errors.push(e.message));
  const headers=async()=>({'X-CSRF-TOKEN':(await(await ctx.request.get(base+'/api/me')).json()).csrf});
  const login=async(user,create=true)=>{
   if(create)assert.equal((await ctx.request.post(base+'/api/register',{data:{...user,nickname:'Student'},headers:await headers()})).status(),200);
   assert.equal((await ctx.request.post(base+'/login',{form:user,headers:await headers()})).status(),204);
  };
  const user=()=>({username:'campus-'+randomUUID().slice(0,8),password:randomUUID()});
  const a=user(),b=user(),hub=base+'/hub/index.html?lang=en#home';
  await login(a);await p.goto(hub);await p.waitForSelector('.td-slot');
  await other.goto(base+'/hub/index.html?lang=en#resources');
  const owner=await p.evaluate(()=>Hub.me.id);
  const day=new Date(Date.now()+32*3600000).toISOString().slice(0,10);
  await p.evaluate(day=>Hub.addPlan114({title:'Draft in progress',place:'LIB 1124',start:day+'T10:00',end:day+'T11:00'}),day);
  await p.getByText('Draft in progress',{exact:true}).first().waitFor();
  await p.locator('.td-plan').first().click();
  await p.locator('.at-jump').first().click();await p.waitForSelector('#at-line polyline');
  assert.equal(await p.inputValue('#at-b'),'place:library');
  await p.evaluate(day=>location.hash='rooms?id=lib-1124&day='+day+'&start=11:00&minutes=60',day);
  await p.locator('.rm-save').click();await p.waitForSelector('.rm-list .rm-item');
  await p.locator('.h-brand').click();await p.waitForSelector('a[href*="plans=1"]');
  await p.locator('a[href*="plans=1"]').first().click();await p.waitForSelector('.rm-item[aria-current=true]');
  assert.match(await p.locator('.rm-item[aria-current=true]').innerText(),/11:00/);
  await p.locator('.h-brand').click();await p.locator('#find').click();await p.locator('.h-query input').fill('Draft in progress');
  await p.locator('.h-results a').filter({hasText:'Draft in progress'}).first().waitFor();
  const broadcast=async message=>{
   await Promise.all([p.waitForEvent('load'),other.evaluate(message=>{
    const bc=new BroadcastChannel('campus-account');bc.postMessage(message);bc.close();
   },message)]);
   await p.waitForSelector('.td-slot');
  };
  const logout=async()=>{
   assert([200,204,302].includes((await ctx.request.post(base+'/logout',{headers:await headers(),maxRedirects:0})).status()));
   await broadcast('logout');
   assert.equal(await p.evaluate(()=>Hub.me.id),0);
   assert.equal(await p.locator('dialog[open]').count(),0);
   assert.equal(await p.evaluate(()=>Hub.roomPlans114().length),0);
   assert(!(await p.innerText('#page')).includes('Draft in progress'));
  };
  await logout();
  await login(b);await broadcast('identity');
  assert.notEqual(await p.evaluate(()=>Hub.me.id),owner);
  assert.equal(await p.evaluate(()=>Hub.roomPlans114().length),0);
  assert(!(await p.evaluate(()=>Hub.searchDesk114().flat().join(' '))).includes('Draft in progress'));
  await logout();await login(a,false);await broadcast('identity');
  assert.equal(await p.evaluate(()=>Hub.me.id),owner);
  await p.getByText('Draft in progress',{exact:true}).first().waitFor();
  assert.equal(await p.evaluate(()=>Hub.roomPlans114().length),1);
  assert.deepEqual(errors,[]);
  console.log('PASS two tabs, two actual users, sign-out during search, room and agenda isolation, restore on new login, event → route and exact room plan links.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
