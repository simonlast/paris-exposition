import * as T from 'three'
import { uvSpan } from '../cours/form.ts'
import { siteOf } from '../../renderer/site.ts'
import type { Finishes } from '../../kit/streetMaterials.ts'
import { front, vestibule } from './plan.ts'
import { hallPars, hallPatches } from './hallLight.ts'
import type { HallFinish, ItalianFinish, StreetFinish } from './mould.ts'

// Marks shared by every wall. vPlan is metres on the face, vSite the world.
const common = `
uniform sampler2D grain,weather;varying vec2 vPlan;varying vec3 vSite;varying float vUp;
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float value(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
}
// What the eye finds within a few metres of cut stone: a speckle two to six
// millimetres across, and in travertine small open pores that follow the bed.
// It fades before it gets finer than a pixel.
float tooled(vec2 p,float porous){
  float px=max(fwidth(p.x),fwidth(p.y));
  float close=1.-smoothstep(.0012,.0035,px),mid=1.-smoothstep(.004,.012,px);
  float speckle=(value(p*vec2(310.,350.))-.5)*close+(value(p*vec2(95.,120.)+7.)-.5)*mid;
  float bed=value(p*vec2(1.7,9.)+3.);
  float pore=smoothstep(.76,.86,value(p*vec2(38.,120.)+value(p*21.)*1.5))*smoothstep(.45,.75,bed)*mid;
  return 1.+.13*speckle-.4*porous*pore;
}
// Dark, soot-tinged runs below the copings and a pale splash line at the foot.
vec3 aged(vec3 c,float porous){
  float wall=1.-smoothstep(.35,.8,abs(vUp));
  float h=vSite.x*.1+vSite.z*.995+(vSite.x*.995-vSite.z*.1)*.73;
  float run=texture2D(weather,vec2(h*.62,vSite.y*.045)).r;
  float cloud=texture2D(weather,vec2(h,vSite.y)*.083).r;
  float drip=smoothstep(.3,.56,run);
  float coping=smoothstep(18.55,19.55,vSite.y)*step(vSite.y,19.85);
  float under=smoothstep(15.2,16.3,vSite.y)*(1.-smoothstep(16.6,17.,vSite.y));
  // The whole band under the gutter is greyer than the stone below it (A45523S, A47919S).
  float band=smoothstep(18.35,18.6,vSite.y)*step(vSite.y,19.85);
  c*=1.-wall*(band*(.27+.5*(cloud-.33))+drip*(.06+.1*porous+.42*coping+.16*under));
  // Soot lies under the lip of the gutter and in thin runs below it, a few of
  // them long (A45523S, A47919S).
  float lip=smoothstep(19.56,19.7,vSite.y)*(1.-smoothstep(19.72,19.78,vSite.y));
  float sill=smoothstep(19.34,19.37,vSite.y)*(1.-smoothstep(19.4,19.45,vSite.y));
  float thin=smoothstep(.37,.52,texture2D(weather,vec2(h*1.7+.31,vSite.y*.03)).r);
  float reach=texture2D(weather,vec2(h*.9,.7)).r;
  float front=1.-smoothstep(.5,.85,vUp);
  c*=1.-front*(.62*lip*(.6+.9*cloud)+.42*sill+.55*thin*smoothstep(19.95-1.9*reach,19.95-.9*reach,vSite.y)*(1.-smoothstep(19.74,19.8,vSite.y)));
  c*=1.-.35*porous*(cloud-.33);
  float splash=wall*(1.-smoothstep(.05,.5+.35*cloud,vSite.y));
  c*=mix(vec3(1.),vec3(.78,.73,.66),splash*.8);
  // The foot of the front is anything but white (A47919S at 2000 pixels). Soot lies on the ledge that
  // carries the columns and just above it. The dies between the pale bands are grey and faintly
  // streaked, and the lowest blocks are darkest under the moulding that covers them. Heights are
  // those of plan.ts. No more pictures are read.
  if(wall>0.&&vSite.y<3.86){
    float y=vSite.y;
    float ledge=smoothstep(3.52,3.6,y)*(1.-smoothstep(3.68+.1*reach,3.8+.12*reach,y));
    float die=smoothstep(2.83,2.86,y)*(1.-smoothstep(3.5,3.53,y));
    float panel=smoothstep(1.67,1.7,y)*(1.-smoothstep(2.43,2.46,y));
    float block=smoothstep(.93,.96,y)*(1.-smoothstep(1.4,1.43,y));
    float soiled=smoothstep(.2,.5,run*.6+cloud*.5);
    c*=1.-wall*(.4*ledge+die*(.24+.12*thin+.1*soiled)+panel*(.18+.07*thin+.08*smoothstep(2.2,2.45,y))+block*(.15+.1*soiled+.16*smoothstep(1.12,1.42,y)))*vec3(1.03,1.,.96);
  }
  // Dust and lichen settle on ledges.
  c*=mix(vec3(1.),vec3(.82,.8,.74),smoothstep(.6,.95,vUp)*(.35+.6*cloud));
  return c;
}
`
type Patch = { map: string; rough?: string; pars?: string }
const street: Record<StreetFinish, Patch> = {
  // The piers and walls are floated smooth in the photographs, a grey stone
  // finish with cloudy patches and hardly a joint.
  travertine: {
    map: `
    vec2 bed=vPlan/vec2(1.32,.545);bed.x+=.5*mod(floor(bed.y),2.);
    vec2 cell=floor(bed),part=fract(bed),fw=fwidth(bed);
    float tone=hash21(cell);
    vec2 edge=min(part,1.-part)/max(fw,vec2(1e-4));
    float wide=clamp(1.6-3.*max(fw.x,fw.y*.5),0.,1.);
    float joint=(1.-smoothstep(.3,1.5,min(edge.x+step(.5,vUp)*9.,edge.y+step(.5,vUp)*9.)))*wide;
    float fine=texture2D(grain,vPlan*vec2(1.25,1.6)+tone*7.).g-.245;
    float broad=texture2D(grain,vPlan*.19+tone).g-.245;
    // Sand, computed: its picture came back every 23 cm and laid a grid over the wall.
    float px=max(fwidth(vPlan.x),fwidth(vPlan.y));
    float sand=.17*(value(vPlan*vec2(38.,42.))-.5)*(1.-smoothstep(.02,.05,px))+.1*(value(vPlan*vec2(11.,13.))-.5)*(1.-smoothstep(.07,.16,px));
    float cloud=texture2D(weather,vPlan*vec2(.21,.27)).r;
    // At 2000 pixels A47919S shows one fine even grain, hardly lighter here and darker there over
    // a metre or two. In June the piers send back four fifths of what the white trim does (A45523S, A45525).
    float swept=texture2D(weather,vPlan.yx*vec2(.09,.13)+.61).r-.18;
    float veins=texture2D(weather,vPlan*vec2(.41,.61)+.3).r;
    float pit=smoothstep(.62,.82,texture2D(weather,vec2(vPlan.x*1.1+tone,vPlan.y*6.3)).r)*wide;
    vec3 c=diffuseColor.rgb*(1.09+.02*(tone-.5)+.5*fine+sand+.3*broad-.2*(cloud-.15)-.28*swept)*vec3(.6,.607,.605);
    c*=mix(vec3(1.),vec3(1.03,1.,.95),clamp(3.*(swept-.17),-1.,1.));
    c*=mix(vec3(1.01,1.,.985),vec3(.94,.945,.955),smoothstep(.2,.6,veins));
    // Where the finish has lifted, thin crooked rims stand in patches between smooth stretches,
    // dark on one side and pale on the other. They fade before they get finer than a pixel.
    float rim=.045+.9*fwidth(veins),off=(veins-.2)/rim;
    float scar=(1.-smoothstep(0.,1.,abs(off)))*.42-.15*smoothstep(0.,1.,off)*(1.-smoothstep(1.,3.,off));
    // The panels below the band are almost plain.
    c*=1.-scar*.045/rim*mix(.3,1.,smoothstep(7.,9.,vSite.y))*smoothstep(.06,.14,cloud)*step(abs(vUp),.5);
    c*=1.-.16*pit;c*=1.-.07*joint;
    c*=tooled(vPlan,1.);diffuseColor.rgb=aged(c,1.);`,
  },
  // Fine white stone of the mouldings, joined every metre and a half.
  marble: {
    map: `
    float fine=texture2D(grain,vPlan*1.3).g-.245;
    float broad=texture2D(grain,vPlan*.23+.37).g-.245;
    float fw=fwidth(vPlan.x);
    float j=abs(fract(vPlan.x/1.46)-.5)*1.46;
    float joint=(1.-smoothstep(fw*.3,fw*1.4,.73-j))*clamp(1.5-fw*30.,0.,1.)*(1.-smoothstep(.4,.8,abs(vUp)));
    float vein=texture2D(weather,vPlan*vec2(.17,.31)+.2).r-.35;
    float stain=texture2D(weather,vSite.xy*.31+vSite.z*.31).r-.35;
    // In full sun the trim of A47919S is a tone below white and mottled like the piers.
    vec3 c=diffuseColor.rgb*(1.+1.5*fine+.8*broad-.42*vein-.42*stain)*vec3(.715,.71,.7);
    c*=1.-.28*joint;
    c*=tooled(vPlan,.25);diffuseColor.rgb=aged(c,.55);`,
  },
  // Flemish bond, 4.45 cm to a course. The spectrum of A47919S repeats every
  // 36 cm, one stretcher and one header, and a single tone runs 22 cm. Cream,
  // straw and rose, they stand proud of raked joints, with some set back. A45523S has the sun raking this relief, A47919S has it frontal.
  // The sun's angle to the wall decides where the joints and set-back bricks
  // lie in the shadow of their neighbours. In the shade, where light comes from
  // the open side only, they are twice as dark as the bricks before them (A47919S).
  brick: {
    pars: `
const vec2 brickSize=vec2(.36,.0445);
vec3 laid(vec2 p,out vec2 part){
  vec2 bed=p/brickSize;float row=floor(bed.y);
  bed.x+=.5*mod(row,2.)+.06*(hash21(vec2(row,3.))-.5);
  // The header fills the last third of each repeat.
  float u=fract(bed.x),head=step(.66,u);
  part=vec2(head>.5?(u-.66)/.34:u/.66,fract(bed.y));
  float id=2.*floor(bed.x)+head;
  return vec3(id,row,step(hash21(vec2(id,row)+41.),.24));
}
vec2 brickEdge(vec2 part,float id){
  return min(part,1.-part)*vec2(brickSize.x*(mod(id,2.)>.5?.34:.66),brickSize.y);
}
// One where a brick stands at the face, nought in a joint or a set-back brick.
float proud(vec2 p,vec2 soft){
  vec2 part;vec3 cell=laid(p,part);
  vec2 near=brickEdge(part,cell.x);
  vec2 cut=smoothstep(vec2(.0055,.0045)-soft*.5,vec2(.0055,.0045)+soft*.5,near);
  return cut.x*cut.y*(1.-cell.z);
}`,
    map: `
    vec2 part,fw=max(fwidth(vPlan),vec2(1e-5));
    vec3 cell=laid(vPlan,part);
    float pick=hash21(cell.xy),tone=hash21(cell.xy+17.);
    // Courses two pixels high already beat against the pixels in slanting bands.
    float far=smoothstep(.31,.82,max(fw.x/brickSize.x*2.,fw.y/brickSize.y));
    // At 2000 pixels the attic of A47919S shows single bricks of straw, rose and slate grey, parted
    // by upright joints a centimetre wide and paler than they are.
    vec3 straw=vec3(.5,.425,.32),cream=vec3(.56,.505,.43),rose=vec3(.46,.352,.29),umber=vec3(.31,.27,.245);
    vec3 fired=(pick<.45?cream:pick<.68?straw:pick<.86?rose:umber)*(.76+.5*tone);
    // From the square front the bricks run together, warm and greyish.
    // In June every brick stands out from its neighbours (A45523S).
    fired=mix(fired,vec3(.43,.377,.315),.06);
    // Far off, courses finer than a pixel leave a mottled grey-rose.
    // Laid flat along the courses, it is filtered with distance and cannot crawl.
    float mottle=texture2D(weather,vPlan*vec2(.55,2.6)).r+texture2D(weather,vPlan*vec2(1.3,6.1)+.4).r-.7;
    fired=mix(fired,vec3(.42,.37,.325)*(1.+.6*mottle),far);
    vec2 edge=brickEdge(part,cell.x);
    vec2 cut=smoothstep(vec2(.0055,.0045)-fw*.5,vec2(.0055,.0045)+fw*.5,edge);
    body=mix(cut.x*cut.y,.78,far);
    float raised=proud(vPlan,fw);
    float fine=texture2D(grain,vPlan*2.1+pick).g-.245;
    float broad=texture2D(weather,vPlan*.12).r-.35;
    vec3 c=mix(vec3(.55,.515,.455)*(1.+.8*fine),fired*(1.+.9*fine),body);
    sunk=mix(.56*cell.z+.5*(1.-cut.x*cut.y)*(1.-cell.z)-.14*step(.82,tone)*(1.-cell.z),.2,far);
    #if NUM_DIR_LIGHTS > 0
      vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
      vec2 ux=dFdx(vPlan),uy=dFdy(vPlan);
      float area=ux.x*uy.y-ux.y*uy.x;
      vec3 along=(px*uy.y-py*ux.y)/area,up=(py*ux.x-px*uy.x)/area;
      vec3 sunward=directionalLights[0].direction;
      float facing=dot(sunward,normalize(vNormal));
      if(facing>.02&&abs(area)>1e-12){
        vec2 lean=vec2(dot(sunward,along),dot(sunward,up))/facing*.02;
        lean*=min(1.,.06/max(length(lean),1e-4));
        float hidden=max(proud(vPlan+lean*.5,fw),proud(vPlan+lean,fw));
        float shade=(1.-raised)*hidden;
        shade=mix(shade,.38*min(1.,length(lean)/.03),far);
        c*=1.-.6*shade;
      }
    #endif
    c*=diffuseColor.rgb*(1.-.15*broad)*mix(.92+.08*raised,.96,far);
    diffuseColor.rgb=aged(c,.7);`,
    rough: 'roughnessFactor=mix(.96,.86,body);',
  },
  tile: {
    map: `
    float ash=texture2D(grain,vPlan*1.9).g-.245;
    float kiln=texture2D(weather,vPlan*.19).r-.35;
    diffuseColor.rgb*=1.+1.1*ash-.35*kiln;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.19,.15),.3*smoothstep(.45,.8,texture2D(weather,vPlan*.61).r));`,
  },
  // Green-grey Greek marble, with waves of darker mica.
  cipollino: {
    map: `
    float bend=texture2D(weather,vPlan*.6).r;
    float wave=.5+.5*sin(22.*(vPlan.x*.35+vPlan.y+1.3*bend));
    float fine=texture2D(grain,vPlan*1.7).g-.245;
    diffuseColor.rgb*=mix(vec3(.84,.855,.87),vec3(1.05,1.045,1.035),smoothstep(.15,.85,wave))*(1.+.6*fine);`,
  },
  walnut: {
    map: `
    float ring=texture2D(weather,vec2(vPlan.x*3.1,vPlan.y*.22)).r;
    float fibre=texture2D(grain,vec2(vPlan.x*9.,vPlan.y*.5)).g-.245;
    diffuseColor.rgb*=.78+.62*ring+1.2*fibre;`,
  },
  // Dull patina. The rubbed relief stays browner than the hollows.
  bronze: {
    map: `
    float patch0=texture2D(weather,vPlan*1.1).r;
    float fine=texture2D(grain,vPlan*2.6).g-.245;
    diffuseColor.rgb*=1.+.9*fine;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.095,.06),.55*smoothstep(.35,.75,patch0));`,
  },
  gilt: { map: '' },
  iron: { map: '' },
  shade: { map: '' },
}
const patches: Record<ItalianFinish, Patch> = { ...street, ...hallPatches }
const surface: Record<StreetFinish, { roughness: number; metalness?: number; bump?: number }> = {
  travertine: { roughness: 0.9, bump: 0.5 },
  marble: { roughness: 0.74, bump: 0.22 },
  brick: { roughness: 0.9, bump: 0.45 },
  tile: { roughness: 0.82, bump: 0.4 },
  cipollino: { roughness: 0.34 },
  walnut: { roughness: 0.52, bump: 0.2 },
  bronze: { roughness: 0.5, metalness: 0.55 },
  gilt: { roughness: 0.36, metalness: 0.8 },
  iron: { roughness: 0.6, metalness: 0.4 },
  shade: { roughness: 0.4 },
}
// Every finish is one branch of a single program, chosen by a uniform. Chrome on
// a Mac keeps only so many programs ready, and ten for one pavilion is too many.
const order = Object.keys(patches) as ItalianFinish[]
const firstInside = Object.keys(street).length
const branch = (part: 'map' | 'rough') =>
  order
    .map((finish, i) => [patches[finish][part], i] as const)
    .filter(([text]) => text)
    .map(([text, i]) => `if(finish==${i}){${text}}`)
    .join('\n')
// Shared by every finish of the hall: the painted sheet, fetched when somebody
// first comes near, and how far the street door stands open.
const blank = new T.DataTexture(new Uint8Array([150, 149, 146, 255]), 1, 1)
blank.needsUpdate = true
export const painted = { value: blank as T.Texture }
export const ajar = { value: 0 }
export function italianMaterials(finishes: Finishes) {
  const make = (finish: ItalianFinish) => {
    const inside = finish in hallPatches
    const {
      roughness,
      metalness = 0,
      bump = 0,
    } = inside
      ? { roughness: 1 }
      : (surface[finish as StreetFinish] as { roughness: number; metalness?: number; bump?: number })
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness,
      metalness,
      normalMap: finishes.stucco.normalMap,
      normalScale: new T.Vector2(bump, bump),
    })
    if (finish === 'gilt') m.color.set(0xc9b07c)
    m.customProgramCacheKey = () => 'italy'
    m.userData.solid = true
    m.name = 'italy-' + finish
    // The light bake reads the paint without the shader. These are roots.
    m.userData.roots = true
    m.onBeforeCompile = (s) => {
      s.uniforms.finish = { value: order.indexOf(finish) }
      s.uniforms.painted = painted
      s.uniforms.ajar = ajar
      s.uniforms.grain = { value: finishes.stucco.map }
      s.uniforms.weather = { value: finishes.smudge }
      s.vertexShader =
        'varying vec2 vPlan;varying vec3 vSite;varying float vUp;\n' +
        s.vertexShader
          .replace('void main() {', `#define uv (uv*${uvSpan}.)\nvoid main() {`)
          .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*color.rgb;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>\nvNormalMapUv=uv*1.35;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>\nvPlan=uv;${siteOf('vSite')}vUp=normal.y;`,
          )
      s.fragmentShader =
        'uniform int finish;\n' +
        common +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            '#include <color_fragment>\nfloat body=1.,raise=0.,sunk=0.;gloss=.6;metal=0.;emitted=vec3(0.);\n' +
              branch('map'),
          )
          .replace(
            'void main() {',
            order.map((k) => patches[k].pars ?? '').join('') + hallPars + '\nvoid main() {',
          )
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\n' + branch('rough'),
          )
          // Light from the open side reaches little of a joint or a set-back brick.
          .replace(
            '#include <aomap_fragment>',
            '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=1.-sunk;',
          )
          .replace(
            '#include <opaque_fragment>',
            `if(finish>=${firstInside}){
              vec3 facing=normalize(vNormal);
              if(raise>0.){
                // The silvered leaves stand a little off the wall.
                vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
                vec3 rx=cross(py,facing),ry=cross(facing,px);float det=dot(px,rx);
                vec3 slope=sign(det)*(dFdx(raise)*rx+dFdy(raise)*ry)*.02;
                facing=normalize(abs(det)*facing-slope);
              }
              vec3 site=indoors(vSite-vec3(${front.x.toFixed(4)},${vestibule.floor.toFixed(4)},${front.z.toFixed(4)}));
              outgoingLight=hallShade(diffuseColor.rgb,site,indoors(facing*mat3(viewMatrix)),indoors(normalize(vViewPosition)*mat3(viewMatrix)));
            }
            #include <opaque_fragment>`,
          )
    }
    return m
  }
  return Object.fromEntries(order.map((k) => [k, make(k)])) as Record<
    ItalianFinish,
    T.MeshStandardMaterial
  >
}
