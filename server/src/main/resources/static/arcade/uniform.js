import * as T from '/vendor/three.module.js'
export function uniform(mat,suit,color){
   mat.customProgramCacheKey=()=>suit?'flight':'campus'
   mat.onBeforeCompile=shader=>{
    shader.uniforms.team={value:new T.Color('#'+color)}
    shader.vertexShader='varying vec3 rest;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     rest=position;
     ${suit?'transformed+=normal*(.009*smoothstep(.065,.118,position.y)*(1.-smoothstep(.80,.846,position.y)));':''}
    `)
    shader.fragmentShader='varying vec3 rest; uniform vec3 team;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float h=rest.y;
     vec3 fabric=team*(.78+.21*diffuseColor.g);
     ${suit?`
     float seam=abs(rest.z);
     float bevel=abs(h-.307)+.84*max(0.,abs(seam-.057)-.021);
     float chest=h+.28*seam;
     float stripe=abs(chest-.748);
     bool dark=h<.107||bevel<.036||abs(h-.568)<.026||(seam>.121&&h<.592);
     bool trim=abs(h-.156)<.009||stripe<.012||abs(h-.617)<.006||abs(h-.104)<.005;
     float rib=sin(710.*h+seam*2.)*max(0.,1.-165.*fwidth(h));
     float weave=.94+.052*rib;
     vec3 seal=vec3(.018,.032,.056)*weave;
     vec3 ceramic=vec3(.81,.89,.94);
     vec3 layer=(dark?seal:fabric*weave);
     if(seam<.125&&abs(h-.36)<.009)layer*=.52;
     if(bevel<.025)layer=mix(seal,team,.145);
     if(seam>.099&&h<.51&&h>.38)layer=mix(fabric,seal,.56);
     // Double-stitched relief pocket and flexible joint bellows.
     float pad=length(max(abs(vec2(seam-.057,h-.301))-vec2(.015,.021),0.));
     if(pad<.016)layer=mix(seal,team,.31);
     if(abs(pad-.014)<.002)layer=seal;
     if(abs(h-.142)<.018||abs(h-.589)<.009)layer*=.64+.21*rib;
     if(abs(h-.683)<.064&&abs(seam-.086)<.007)layer=mix(seal,layer,.3);
     if(abs(h-.687)<.022&&seam<.026)layer=mix(fabric,seal,.35);
     if( (abs(h-.393)<.004||abs(h-.402)<.002)&&seam<.117)layer=seal;
     // Welded shin guards, grippy boot flexures and retroreflective piping.
     float calf=length(max(abs(vec2(seam-.057,h-.219))-vec2(.019,.042),vec2(0.)));
     if(calf<.012)layer=mix(fabric,seal,.45);
     if(abs(calf-.011)<.0019)layer=seal;
     if(calf<.006&&abs(seam-.037)<.003)layer=ceramic;
     if(h<.086&&h>.044)layer=mix(seal,team,.21)*(.82+.13*rib);
     if(h>.157&&h<.34&&seam>.086&&seam<.094)layer=ceramic;
     if(h>.424&&h<.498&&seam>.077&&seam<.118){
      layer=mix(seal,team,.71);
      if(abs(h-.485)<.005)layer=seal;
      if(abs(seam-.098)<.008&&abs(h-.47)<.007)layer=ceramic;
     }
     if(trim)layer=ceramic;
     diffuseColor.rgb=mix(layer,diffuseColor.rgb,smoothstep(.812,.848,h));`:`
     if(h>.576&&h<.794)diffuseColor.rgb=mix(diffuseColor.rgb,fabric,.54);
     if(h<.065)diffuseColor.rgb=mix(diffuseColor.rgb,team,.38);`}
    `)
    if(suit){
     shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=trim?.29:dark?.58:.45+.035*rib;
     `)
    }
   }
}

export const visor=new T.MeshStandardMaterial({metalness:.48,roughness:.19,color:0x183654})
visor.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 n=normalize(normal),view=normalize(vViewPosition);
  vec3 ray=reflect(-view,n)*mat3(viewMatrix);
  float incidence=clamp(dot(n,view),0.,1.);
  float edge=pow(1.-incidence,3.);
  float sky=smoothstep(-.25,.68,ray.y);
  vec3 env=mix(vec3(.003,.008,.024),vec3(.029,.118,.183),sky);
  vec2 pane=ray.xz/max(.19,ray.y);
  float ceiling=smoothstep(.21,.5,ray.y);
  float card=abs(abs(pane.x)-.62)-.098;
  float rim=abs(abs(pane.x)-.82)-.028;
  float strip=max(min(card,rim),abs(pane.y)-1.26);
  float light=(1.-smoothstep(.0,.061,strip))*(.47+.52*smoothstep(.01,.064,abs(pane.y)));
  float sheen=exp(-6.*abs(strip));
  env+=vec3(.61,.83,1.)*ceiling*(.62*light+.28*sheen);
  float horizon=1.-smoothstep(.006,.036,abs(ray.y+.078));
  float glass=1.-smoothstep(.01,.08,abs(ray.y-.32));
  env+=vec3(.095,.32,.47)*(horizon*.35+glass*.14);
  env+=vec3(.26,.64,.89)*edge;
  env+=vec3(1.,.51,.16)*.33*pow(max(dot(ray,normalize(vec3(.61,-.38,.52))),0.),16.);
  env+=vec3(.13,.47,.83)*.24*pow(max(dot(ray,normalize(vec3(-.72,-.32,-.53))),0.),23.);
  // Two reflected consoles and the thin dichroic edge of the pressure dome.
  float band=1.-smoothstep(.025,.1,abs(ray.y+.33));
  float window=1.-smoothstep(.32,.48,abs(ray.x));
  vec3 coating=mix(vec3(.11,.79,.98),vec3(1.,.46,.1),smoothstep(.22,.64,edge));
  env+=band*window*vec3(.06,.29,.36)*(.3+.7*smoothstep(.1,.17,fract(6.*ray.x)));
  env+=coating*(.062+.38*edge)*(.6+.4*sky);
  outgoingLight=.24*outgoingLight+env;
  #include <opaque_fragment>
 `)
}
