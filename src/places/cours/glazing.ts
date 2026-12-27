import { houseShine, skyline } from '../../renderer/houseGlass.ts'
import { siteOf } from '../../renderer/site.ts'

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

// A clear sheet.
export function plateGlass(s: Shader) {
  s.vertexShader =
    'varying vec3 vSheet;\n' +
    s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>${siteOf('vSheet')}`)
  s.fragmentShader =
    `varying vec3 vSheet;
float speck(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float drift(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);}
` +
    paneTilt +
    skyline +
    s.fragmentShader
      .replace(
        '#include <lights_physical_pars_fragment>',
        '#include <lights_physical_pars_fragment>' + houseShine,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        float upright=1.-abs(dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz)));
        {
          // Each light hangs a little out of true and is faintly wavy. The lean
          // changes slowly along the wall, so no sheet is torn in two.
          vec2 sheet=vec2(vSheet.x+vSheet.z,vSheet.y);
          vec2 lean=vec2(drift(sheet*.15+7.),drift(sheet*.15+31.))-.5;
          vec2 wave=vec2(sin(sheet.x*19.+1.6*sin(sheet.y*2.3)),.45*sin(sheet.y*8.))*.0003;
          normal=paneTilt(normal,vViewPosition,sheet,lean*.036+wave*(1.-smoothstep(.03,.16,length(fwidth(sheet)))));
        }`,
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
          // An upright sheet mirrors trees, fronts and gravel. See houseGlass.ts.
          if(upright>.5) reflectedLight.indirectSpecular=houseShine(vSheet,normal,vViewPosition);
        #endif`,
      )
      .replace('#include <opaque_fragment>', thinGlass)
}

type Shader = { vertexShader: string; fragmentShader: string }

// One where the eye stands in the painted hall of Poland, under the tower.
const underTower = 'step(length(cameraPosition.xz-vec2(192.7,-112.8)),5.)*step(cameraPosition.y,5.)'

// Small lozenges in leads. The map holds the leads in blue, one lozenge a unit
// along each diagonal. The vertex colour is not a colour. Red and blue count the
// iron ribs in either direction, one at each third. Green falls to 0 where a
// facet meets the zinc. Red and blue above 1.4 together mark the dome inside the
// tower. Its panes are square, so its map is turned by an eighth.
export function leadedGlass(s: Shader) {
  s.fragmentShader =
    paneChance +
    paneTilt +
    s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `float lead=texture2D(map,vMapUv).b;
         vec2 lozenge=vec2(vMapUv.x+vMapUv.y,vMapUv.x-vMapUv.y);
         vec2 pane=floor(lozenge),within=lozenge-pane-.5;
         float grain=max(length(dFdx(lozenge)),length(dFdy(lozenge)));
         // Beyond a few pixels a lozenge, its own character averages out.
         float near=1.-smoothstep(.16,.5,grain);
         // Bevels and rounded leads are far narrower, so they go first.
         float fine=1.-smoothstep(.04,.14,grain);
         vec3 chance=mix(vec3(.5),paneChance(pane),near);
         vec3 field=paneChance(floor(lozenge/4.)+7.);
         // A facet square to the eye lets the sky through. One at a slant shows
         // its leads and its edges, and turns dark. Height plays no part, so the
         // glass stays clear overhead.
         vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
         vec3 flat3=cross(dFdx(vViewPosition),dFdy(vViewPosition)),sight=vViewPosition;
         flat3-=up*dot(up,flat3);
         float climb=-dot(up,sight);
         sight-=up*dot(up,sight);
         // In the hall below, the eye is never more than 8 m from the glass
         // across the floor. There the leads stand sharp against the sky. The
         // inner dome says so by its colour, whichever way it faces.
         float inner=step(1.4,vColor.r+vColor.b);
         float hall=(1.-smoothstep(8.2,9.4,length(sight)))*smoothstep(1.5,2.5,climb);
         #ifndef FLIP_SIDED
           // From the hall one also looks out through a fold onto the sunny outside of
           // the next. These sheets are drawn last, over the dome, so they stay faint.
           float beyond=${underTower}*(1.-inner)*hall;
           hall*=max(inner,${underTower});
         #else
           const float beyond=0.;
         #endif
         float clear=smoothstep(.82,.96,abs(dot(normalize(flat3),normalize(sight))));
         // A rib 48 mm wide. Below a pixel it keeps its width and turns paler.
         // The bars along the zinc are drawn the same way, since as geometry a
         // thin sunlit edge would break up into sparks.
         float metre=max(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
         vec3 across=fwidth(vColor.rbg)+1e-5,broad=.024*across/metre,shown=max(broad,.6*across);
         vec3 off=vec3(abs(vColor.rb-round(vColor.rb*3.)/3.),vColor.g*.6);
         vec3 bar=clamp((shown-off)/across+.5,0.,1.)*broad/shown;
         float rib=1.-(1.-bar.x)*(1.-bar.y)*(1.-bar.z);
         // The bars of the dome are thin iron, a tenth of a pane wide.
         vec2 edge=.5-abs(within),grid=max(fwidth(lozenge),vec2(1e-4)),slim=max(vec2(.045),.5*grid);
         vec2 iron=clamp((slim-edge)/grid+.5,0.,1.)*.045/slim;
         lead=mix(max(lead,rib),1.-(1.-iron.x)*(1.-iron.y),inner);
         // Dust gathers in the lower corner of each lozenge and along the leads.
         float dust=smoothstep(.1,.5,max(abs(within.x),abs(within.y)));
         dust=mix(.45,dust,near)*(.5+.5*chance.y);
         // Seen through the near glass, the leads of the far side blur. Two sharp
         // sets of leads would weave rings. The far side is drawn in its own pass,
         // turned over, so gl_FrontFacing cannot tell.
         #ifdef FLIP_SIDED
           lead*=mix(.15,.55,hall);
         #else
           lead*=mix(1.,mix(.3,1.,hall),inner);
         #endif
         clear=max(clear,max(hall,inner));
         // On dark facets some panes catch a little more light than others.
         float fleck=paneChance(pane+31.).x;
         diffuseColor.rgb*=mix(vec3(.19,.207,.215),vec3(.35,.385,.375),clear);
         diffuseColor.rgb*=1.+4.*(1.-clear)*near*fleck*fleck*fleck;
         diffuseColor.rgb*=mix(vec3(.62,.68,.7),vec3(1.12,1.1,1.07),chance.z);
         // Where two sheets happen to stand in line, the sky glitters through a handful
         // of panes together, more towards the foot of a facet. A45677.
         float open=smoothstep(.5,.75,.55*field.y+.45*fleck)*near;
         diffuseColor.a=mix(mix(.42,.7,chance.x*.6+field.x*.4)*(1.-.75*open)+.1*dust,mix(.2,.5,chance.x),clear);
         // Looking up from the hall, the sky fills the panes. An eye used to the
         // dim hall would see it plain white and lose the leads, as if the roof
         // were open. Each sheet holds back most of it, as plate 154 of La
         // Construction moderne shows the dome: grey, with every pane drawn.
         diffuseColor.a=mix(diffuseColor.a,.53+.14*chance.x+.05*dust,hall);
         diffuseColor.a*=1.-.6*beyond;
         // From outside, the dome is a second, paler skin behind the first.
         diffuseColor.a*=1.-.6*inner*(1.-hall);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.021,.021),lead);
         diffuseColor.a=mix(diffuseColor.a,.97-.6*beyond,lead);`,
      )
      .replace('#include <color_fragment>', '')
      .replace(
        '#include <normal_fragment_maps>',
        `{
           vec2 wave=sin(lozenge.yx*vec2(3.1,2.7)+chance.xy*6.3)*.014*near;
           vec2 bevel=sign(within)*smoothstep(.3,.36,abs(within))*.16*fine;
           vec2 tilt=(chance.xy-.5)*.11+(field.xy-.5)*.05+wave+bevel;
           vec2 round=sign(within)*smoothstep(.42,.5,abs(within))*.75*fine;
           tilt=mix(tilt,round,lead);
           normal=paneTilt(normal,vViewPosition,vMapUv,vec2(tilt.x+tilt.y,(tilt.x-tilt.y)*.57)*mix(.4,1.,near));
         }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `// Bevels and dust throw sunlight about, so a facet turned to the sun
         // goes white while its neighbours only dim what stands behind them.
         float struck=dot(reflectedLight.directDiffuse,vec3(.3,.5,.2))/max(.02,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
         float white=.7*clear*(1.-lead)*(1.-beyond)*smoothstep(.04,.13,struck*(.8+.4*chance.z));
         diffuseColor.a=mix(diffuseColor.a,.93,white);
         totalDiffuse=reflectedLight.directDiffuse*(1.+2.9*white)+reflectedLight.indirectDiffuse*mix(.45,1.,white);
         totalDiffuse*=1.-.76*hall;
         totalSpecular*=1.-.76*hall;
         ${thinGlass}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor+.1*dust+.12*(1.-fine)+.2*(1.-near),.6,lead);',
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
      ${siteOf('vSheet')}vPane=fract(sin(floor(color.rgb*2040.)*vec3(12.9898,78.233,37.719))*43758.5453);`,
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
