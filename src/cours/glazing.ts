// Period glass, shared by the pavilions. Panes were bedded by hand, so each
// sits a degree or so out of true and mirrors its own piece of sky or trees.
// Drawn and plate glass is also slightly wavy, dusty towards its edges and
// cut with a bevel. Everything is worked out from the pane under the pixel,
// with no extra lookup or second view of the scene.

// Three random numbers for a pane.
export const paneChance = `
vec3 paneChance(vec2 p){return fract(sin(vec3(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9))))*43758.5453);}
`
// Turns a slope on the surface, given along two varyings, into a new normal.
export const paneTilt = `
vec3 paneTilt(vec3 n,vec3 at,vec2 site,vec2 slope){
  vec3 px=dFdx(at),py=dFdy(at);
  vec2 ux=dFdx(site),uy=dFdy(site);
  vec3 a=cross(py,n),b=cross(n,px);
  vec3 along=normalize(a*ux.x+b*uy.x+1e-9),rise=normalize(a*ux.y+b*uy.y+1e-9);
  return normalize(n-along*slope.x-rise*slope.y);
}
`
// Reflections stay as bright on thin glass as on thick.
export const thinGlass = `float gleam=min(1.,dot(totalSpecular,vec3(.3,.5,.2)));
  float cover=diffuseColor.a+(1.-diffuseColor.a)*gleam;
  outgoingLight=(totalDiffuse*diffuseColor.a+totalSpecular)/max(cover,.02);
  diffuseColor.a=cover;
  #include <opaque_fragment>`

// A clear sheet. One tinted green, by more than a tenth, is a great window
// among trees: from outside it mirrors their crowns and trunks against the
// sky, on a plane 9 m before the glass, and dims the room behind.
export function plateGlass(s: Shader) {
  s.vertexShader =
    'varying vec3 vSheet;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvSheet=(modelMatrix*vec4(position,1.)).xyz;',
    )
  s.fragmentShader =
    `varying vec3 vSheet;
float speck(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float drift(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);}
` +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `if(vColor.g-vColor.r>.1){
         diffuseColor.rgb=vec3(.02,.024,.022);
         vec3 ray=normalize(vSheet-cameraPosition);
         if(ray.z<0.){
           vec2 pane=floor(vSheet.xy*vec2(1.1,1.)),lean=vec2(speck(pane),speck(pane+9.))-.5;
           ray.xy+=lean*.03+.006*sin(vSheet.yx*vec2(5.1,4.3));
           vec2 at=vSheet.xy+ray.xy/max(.12,-ray.z)*9.;
           float far=length(fwidth(at));
           float mass=drift(at*.42)*.6+drift(at*1.1+3.)*.4;
           float fine=mix(drift(at*vec2(5.,6.5))*.6+drift(at*13.+5.)*.4,.5,smoothstep(.06,.3,far));
           float crown=smoothstep(3.,7.,at.y)*.42+mass*.5+(fine-.5)*.5;
           float leaf=smoothstep(.45,.53,crown);
           float bole=0.;
           for(int i=0;i<4;i++){
             float x=-175.+7.3*float(i)+1.7*sin(float(i)*2.6)+.05*at.y+.12*sin(at.y*1.3+float(i));
             bole=max(bole,1.-smoothstep(.16,.24,abs(at.x-x-floor((at.x+175.)/29.2)*29.2)));
           }
           bole*=1.-smoothstep(6.,10.,at.y);
           float hedge=1.-smoothstep(.4,.8,at.y-1.3*drift(vec2(at.x*.5,2.)));
           float lit=leaf*smoothstep(.5,.85,fine)*drift(at*.8+11.);
           float open=(1.-leaf)*(1.-bole)*(1.-hedge)*smoothstep(1.,5.,at.y+2.*mass);
           vec3 green=vec3(.012,.018,.007)+vec3(.085,.11,.042)*lit;
           totalSpecular=mix(green,min(totalSpecular*2.6+.05,vec3(.75)),open);
           diffuseColor.a=mix(.12,.8,smoothstep(3.7,4.3,vSheet.y));
         }else diffuseColor.a=.05;
         totalDiffuse=diffuseColor.rgb;
       }
       ${thinGlass}`,
    )
}

type Shader = { vertexShader: string; fragmentShader: string }

// Small lozenges in leads. The map holds the leads in blue, one lozenge a unit
// along each diagonal. Bright facets are the ones the maker left clear.
export function leadedGlass(s: Shader) {
  s.fragmentShader =
    paneChance +
    paneTilt +
    s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `float lead=texture2D(map,vMapUv).b;
         vec2 lozenge=vec2(vMapUv.x+vMapUv.y,vMapUv.x-vMapUv.y)+.5;
         vec2 pane=floor(lozenge),within=lozenge-pane-.5;
         float grain=max(length(dFdx(lozenge)),length(dFdy(lozenge)));
         // Beyond a few pixels a lozenge, its own character averages out.
         float near=1.-smoothstep(.22,.75,grain);
         vec3 chance=mix(vec3(.5),paneChance(pane),near);
         vec3 field=paneChance(floor(lozenge/4.)+7.);
         float clear=smoothstep(.2,.4,vColor.g);
         // Dust gathers in the lower corner of each lozenge and along the leads.
         float dust=smoothstep(.1,.5,max(abs(within.x),abs(within.y)))*(.5+.5*chance.y);
         diffuseColor.rgb*=mix(vec3(.62,.68,.7),vec3(1.12,1.1,1.07),chance.z);
         diffuseColor.a=mix(mix(.36,.74,chance.x*.85+field.x*.15)+.12*dust,mix(.22,.5,chance.x),clear);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.021,.021),lead);
         diffuseColor.a=mix(diffuseColor.a,.97,lead);`,
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),lead);')
      .replace(
        '#include <normal_fragment_maps>',
        `{
           vec2 wave=sin(lozenge.yx*vec2(3.1,2.7)+chance.xy*6.3)*.014;
           vec2 bevel=sign(within)*smoothstep(.3,.36,abs(within))*.16*near;
           vec2 tilt=(chance.xy-.5)*.11+(field.xy-.5)*.05+wave+bevel;
           vec2 round=sign(within)*smoothstep(.42,.5,abs(within))*.75;
           tilt=mix(tilt,round,lead);
           normal=paneTilt(normal,vViewPosition,vMapUv,vec2(tilt.x+tilt.y,(tilt.x-tilt.y)*.57)*mix(.4,1.,near));
         }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `// Bevels and dust throw sunlight about, so a facet turned to the sun
         // goes white while its neighbours only dim what stands behind them.
         float struck=dot(reflectedLight.directDiffuse,vec3(.3,.5,.2))/max(.02,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
         float white=(1.-lead)*smoothstep(.11,.21,struck*(.8+.4*chance.z));
         diffuseColor.a=mix(diffuseColor.a,.93,white);
         totalDiffuse=reflectedLight.directDiffuse*(1.+2.2*white)+reflectedLight.indirectDiffuse*mix(.45,1.,white);
         ${thinGlass}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+.1*dust,.6,lead);',
      )
}

// Plain lights in a window, one colour each. A pane's slight difference in tone
// marks it out from its neighbours and sets how it hangs in the frame.
export function windowGlass(s: Shader) {
  s.vertexShader =
    'varying vec3 vSheet;flat varying vec3 vPane;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vSheet=(modelMatrix*vec4(position,1.)).xyz;vPane=fract(sin(floor(color.rgb*2040.)*vec3(12.9898,78.233,37.719))*43758.5453);`,
    )
  s.fragmentShader =
    'varying vec3 vSheet;flat varying vec3 vPane;\n' +
    paneTilt +
    s.fragmentShader
      .replace(
        '#include <normal_fragment_maps>',
        `{
           vec2 sheet=vec2(vSheet.x+vSheet.z,vSheet.y);
           // Drawn sheet glass carries long waves up its height and a slower bow.
           vec2 wave=vec2(sin(sheet.x*23.+vPane.x*40.+1.6*sin(sheet.y*2.3+vPane.y*9.)),.45*sin(sheet.y*9.+vPane.z*30.))*.011;
           wave+=vec2(sin(sheet.x*4.1+vPane.y*20.),sin(sheet.y*3.3+vPane.x*20.))*.009;
           float seen=1.-smoothstep(.03,.16,length(fwidth(sheet)));
           normal=paneTilt(normal,vViewPosition,sheet,(vPane.xy-.5)*.06+wave*seen);
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         diffuseColor.rgb*=.86+.28*vPane.z;`,
      )
}
