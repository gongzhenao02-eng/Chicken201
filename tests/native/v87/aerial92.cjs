// Optional visual replay against a packaged Web edition. See aerial-92.md.
// Without arguments this only validates the calibration data (no browser).
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const survey = require('../../../docs/model-calibration/aerial-92.json');
const {video, views, shots} = survey;
const rad = Math.PI / 180;

function checkData() {
  const all = [], feet = new Set();
  let next = 0, count = 0;
  for (const [i, shot] of shots.entries()) {
    assert.equal(shot.id, String(i+1).padStart(2,'0'));
    assert.equal(shot.first, next);
    assert(shot.last >= next && shot.ground.length && shot.views.length >= 3);
    next = shot.last + 1;
    assert(shot.related.every(id => shots.some(s => s.id === id)));
    for (const key of shot.ground) feet.add(key);
    for (const key of shot.views) {
      all.push(key);
      const {pose, frame, median, points, shot: id} = views[key];
      assert.equal(id, shot.id);
      assert(frame >= shot.first && frame <= shot.last && median >= 0);
      const [x,y,z,yaw,angle,fov,roll] = pose;
      const s = Math.sin(yaw*rad), c = Math.cos(yaw*rad);
      const h = Math.sin(angle*rad), e = Math.cos(angle*rad);
      const u = Math.sin(roll*rad), v = Math.cos(roll*rad);
      const [cx,cy] = video.frameSize.map(n => n/2);
      const f = cy / Math.tan(fov * rad/2);
      for (const [X,Y,Z,ax,ay,px,py] of points) {
        const right = c*(X-x) - s*(Z-z);
        const front = -s*(X-x) - c*(Z-z);
        const up = e*(Y-y) + h*front;
        const depth = e*front - h*(Y-y);
        assert(depth > 0 && Number.isFinite(ax+ay));
        // Saved world points were rounded after fitting. Very near points
        // and the narrow steel close-ups amplify rounding to almost 2 px.
        const dx = cx + f*(v*right + u*up)/depth - px;
        const dy = cy + f*(u*right - v*up)/depth - py;
        assert(Math.hypot(dx,dy) < 2, key+' projection mismatch');
        count++;
      }
    }
  }
  assert.equal(next, video.frames);
  assert.equal(shots.length, 31);
  assert.equal(count, 1929);
  assert.equal(all.length, 100);
  assert.equal(feet.size, 60);
  for (const key of feet) {
    const v = views[key];
    assert(Math.abs(v.pose[1] - v.floor - 1.63) < .002 && v.clearance > 0, key);
    assert(shots[Number(v.shot)-1].ground.includes(key));
  }
  all.push(...[...feet].sort());
  assert.equal(new Set(all).size, Object.keys(views).length);
  assert(all.every(key => /^[a-z0-9]+$/i.test(key) && views[key].pose.length === 10));
  console.log('Checked 31 intervals, 100 flights, 60 ground views and',count,'ties');
  return all;
}

// Inject only in this browser context. Fail visibly if the camera API changes.
function replace(source, from, to) {
  assert(source.includes(from), 'Replay hook unavailable: '+from);
  return source.replace(from, () => to);
}
async function intercept(route) {
  const response = await route.fetch();
  const filename = new URL(route.request().url()).pathname.split('/').pop();
  let src = await response.text();
  const freeze = 'if(window.qa?.manual)time=window.qa.tick;else ';
  if (filename === 'view.mjs') {
    src = replace(src,'cam.lookAt(aim);','cam.lookAt(aim);if(sight?.roll)cam.rotateZ(sight.roll);');
    src = replace(src,'const ratio=safe?','const ratio=window.qa?.ratio||(safe?');
    src = replace(src,'scale,s.prefs.quality);','scale,s.prefs.quality));');
    src = replace(src,'time+=dt;',freeze+'time+=dt;');
    src = replace(src,'return {draw,zoom,regions,',
      'return {get qa(){return {r,cam,air,finishes}},draw,zoom,regions,');
  } else if (filename === 'climate.mjs') {
    const from = 'const air=resolveAir(d,p,mode,clock,Date.now()/1000,';
    src = replace(src,from,'if(window.qa?.manual)clock=window.qa.tick;'+from);
  } else if (filename === 'iris.mjs') {
    const from = 'time+=Math.min(dt,.08);';
    src = replace(src,from,freeze+from);
  } else {
    const frame = src.match(/function frame\(now\s*\)\{/);
    assert(frame,'Missing frame loop');
    src = replace(src,frame[0],frame[0]+'if(window.qa?.manual)return;');
    src = replace(src,'camera.regions.complete.then(ok=>ok&&prepareOffline())',
      'window.qa={s,camera,canvas};camera.regions.complete.then(ok=>ok)');
  }
  await route.fulfill({response,body:src});
}

async function prepare(scale) {
  const {camera} = window.qa;
  await camera.regions.start();
  const {air, finishes, r} = camera.qa;
  const loaded = () => !air.slope92 || (air.casters92.value.image.width>1 &&
    air.surrounding92.value.image.width>1 && finishes.enhanced);
  for (let i=0; i<2400 && !loaded(); i++) await new Promise(ok=>setTimeout(ok,40));
  if (!loaded()) throw Error('Missing exterior assets or shader timeout');
  Object.assign(window.qa,{manual:true, ratio:scale});
  r.setDrawingBufferSize(1280,592,scale);
  return {enhanced:!!finishes.enhanced, hasSurvey:!!air.slope92};
}

function capture({spec, flipY}) {
  const {s, camera, canvas} = window.qa;
  const [x,y,z,yaw,pitch,fov,roll,reach,mode,season] = spec.pose;
  const rad = Math.PI / 180, a = pitch*rad, b = yaw*rad;
  const aim = [x-reach*Math.sin(b)*Math.cos(a), y-reach*Math.sin(a),
    z-reach*Math.cos(b)*Math.cos(a)];
  const {cam, r, air} = camera.qa;
  const light = air.slope92 ? mode : spec.base;
  window.qa.tick = spec.time;
  s.sight = {light,season,aim,yaw:b,angle:a,reach,fov,roll:roll*rad,overview:false,span:0};
  s.loopJump = true;
  Object.assign(s.prefs,{crowds:false,weather:'clear',season:s.data.pond.seasons[season]});
  const [x0,z0] = s.world(0,0), [x1,z1] = s.world(1,1);
  s.x = (aim[0]-x0)/(x1-x0);
  s.y = (aim[2]-z0)/(z1-z0);
  camera.draw(.00001,false);
  camera.draw(0,false);
  if (camera.streaming || r.getContext().isContextLost()) throw Error('Incomplete region or frame');
  let image = canvas;
  if (flipY) {
    image = document.createElement('canvas');
    image.width = canvas.width;
    image.height = canvas.height;
    const ctx = image.getContext('2d');
    ctx.translate(0,image.height);
    ctx.scale(1,-1);
    ctx.drawImage(canvas,0,0);
  }
  const stats = {light, flipY, camera:cam.position.toArray(), triangles:r.info.render.triangles,
    calls:r.info.render.calls, width:image.width, height:image.height};
  return {png:image.toDataURL('image/png').split(',')[1],stats};
}

async function replay(folder, out, ids) {
  const {chromium} = require('playwright-core');
  const root = fs.realpathSync(folder);
  const output = path.resolve(out);
  const manifest = JSON.parse(fs.readFileSync(path.join(root,'native/pack/campus.json')));
  const port = Number(process.env.DKU_REVIEW_PORT||4391);
  const url = 'http://127.0.0.1:'+port+'/native/';
  assert(Number.isInteger(port) && port >= 1024 && port <= 65535);
  fs.mkdirSync(output,{recursive:true});
  const log = {revision:manifest.contentRevision, views:{}, errors:[], warnings:[]};
  const server = spawn(process.execPath,['Start-DKU.cjs'],{
    cwd:root,env:{...process.env,DKU_PORT:String(port)},windowsHide:true,
    stdio:['ignore','pipe','pipe']
  });
  let browser;
  try {
    await new Promise((resolve,reject)=>{
      let text = '';
      const timeout = setTimeout(()=>reject(Error('Host did not start')),15000);
      server.stdout.on('data',chunk=>{
        text += String(chunk);
        if (text.includes('Ctrl+C')) {clearTimeout(timeout);resolve()}
      });
      server.stderr.on('data',chunk=>{text+=String(chunk)});
      server.once('error',err=>{clearTimeout(timeout);reject(err)});
      server.once('exit',()=>{clearTimeout(timeout);reject(Error(text))});
    });
    browser = await chromium.launch({headless:true,executablePath:process.env.CHROME,
      args:['--mute-audio','--disable-background-networking','--disable-extensions']});
    const page = await browser.newPage({serviceWorkers:'block',locale:'zh-CN',
      viewport:{width:1280,height:592},deviceScaleFactor:1});
    page.setDefaultTimeout(150000);
    page.on('pageerror',e=>log.errors.push(String(e)));
    page.on('response',r=>{
      if (r.status()>=400 && !new URL(r.url()).pathname.startsWith('/api/'))
        log.errors.push(r.status()+' '+r.url());
    });
    page.on('console',e=>{
      if (e.type()==='error' && !e.text().includes('404')) log.errors.push(e.text());
      if (e.type()==='warning') log.warnings.push(e.text());
    });
    await page.addInitScript(()=>{
      if (location.protocol!=='http:') return;
      let seed = 9245820;
      Math.random = () => {seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
      localStorage.setItem('wj.lang','zh');
      localStorage.setItem('dku.pond21.prefs',JSON.stringify({
        quality:'dynamic',season:'autumn',weather:'clear',mode:'neutral',mute:true
      }));
    });
    await page.route(/\/native\/(climate|iris|view|main)\.mjs(\?|$)/,intercept);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('[data-semantic=start]').first().click();
    await page.waitForFunction(()=>window.qa && document.querySelector('#world')?.height>240 &&
      !document.querySelector('dialog[open]'));
    log.state = await page.evaluate(prepare,2);
    for (const key of ids) {
      const spec = views[key], flipY = !!spec.points && shots[Number(spec.shot)-1].flipY;
      const {png,stats} = await page.evaluate(capture,{spec,flipY});
      assert.equal(stats.width,2560);
      assert.equal(stats.height,1184);
      assert(stats.camera.every((v,i)=>Math.abs(v-spec.pose[i])<.001));
      assert(stats.triangles>0 && !log.errors.length,key+' '+log.errors.join(' '));
      fs.writeFileSync(path.join(output,key+'.png'),Buffer.from(png,'base64'));
      log.views[key] = stats;
    }
    console.log(log.revision,ids.length,'rendered to',output);
  } finally {
    try { await browser?.close() } finally {
      if (server.exitCode===null) server.kill();
      fs.writeFileSync(path.join(output,'survey.json'),JSON.stringify(log,null,2));
    }
  }
}

const keys = checkData();
if (process.argv.length>2) {
  const [folder, out, picks] = process.argv.slice(2);
  assert(folder && out,'Provide the unpacked Web directory and an output directory');
  const ids = picks ? picks.split(',') : keys;
  assert(ids.every(k=>keys.includes(k)), 'Unknown camera');
  replay(folder,out,ids).catch(e=>{console.error(e);process.exitCode=1});
}
