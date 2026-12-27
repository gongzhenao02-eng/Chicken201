// Print real WebGL identities in a disposable Chromium profile. All flags
// here apply to this process only. Normal timed tests query the renderer
// again from the game's own WebGL2 canvas and refuse mismatches.
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
async function main(){
  const [luid,out,flag='d3d11']=process.argv.slice(2);
  const args=['--mute-audio','--window-size=1000,750'];
  if(luid&&luid!=='default'){
    assert(/^-?\d+,\d+$/.test(luid));
    args.push('--use-adapter-luid='+luid);
  }
  if(flag==='low')args.push('--force-low-power-gpu');else if(flag==='d3d11')args.push('--use-angle=d3d11');
  const headless=process.env.HEADLESS==='1';
  const browser=await chromium.launch({executablePath:process.env.CHROME,headless,args});
  try{
    const c=await browser.newBrowserCDPSession();
    const {gpu}=await c.send('SystemInfo.getInfo');
    const page=await browser.newPage();
    const webgl=await page.evaluate(()=>{
      const rows={};
      for(const powerPreference of ['default','low-power','high-performance']){
        const gl=document.createElement('canvas').getContext('webgl2',{powerPreference});
        const info=gl?.getExtension('WEBGL_debug_renderer_info');
        rows[powerPreference]=gl?{
          renderer:gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER),
          timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
          async:!!gl.getExtension('KHR_parallel_shader_compile')
        }:null;
      }
      return rows;
    });
    const result={version:browser.version(),args,headless,devices:gpu.devices,renderer:gpu.auxAttributes.glRenderer,
      webgl,features:gpu.featureStatus};
    console.log(result.renderer,webgl);
    if(out)fs.writeFileSync(out,JSON.stringify(result,null,2));
    assert(webgl.default&&!/swiftshader|software|basic render/i.test(webgl.default.renderer));
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
