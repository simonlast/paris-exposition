import * as T from 'three'
import { uvSpan } from '../cours/form.ts'
import type { Finishes } from '../streetMaterials.ts'
import type { ItalianFinish } from './mould.ts'

// Marks shared by every wall. vPlan is metres on the face, vSite the world.
const common = `
uniform sampler2D grain,weather;varying vec2 vPlan;varying vec3 vSite;varying float vUp;
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// Dark, soot-tinged runs below the copings and a pale splash line at the foot.
vec3 aged(vec3 c,float porous){
  float wall=1.-smoothstep(.35,.8,abs(vUp));
  float h=vSite.x*.1+vSite.z*.995+(vSite.x*.995-vSite.z*.1)*.73;
  float run=texture2D(weather,vec2(h*.62,vSite.y*.045)).r;
  float cloud=texture2D(weather,vec2(h,vSite.y)*.083).r;
  float drip=smoothstep(.42,.85,run);
  float coping=smoothstep(18.55,19.55,vSite.y)*step(vSite.y,19.85);
  float under=smoothstep(15.2,16.3,vSite.y)*(1.-smoothstep(16.6,17.,vSite.y));
  c*=1.-wall*drip*(.1*porous+.5*coping+.12*under);
  c*=1.-.16*porous*(cloud-.35);
  float splash=wall*(1.-smoothstep(.05,.5+.35*cloud,vSite.y));
  c*=mix(vec3(1.),vec3(.78,.73,.66),splash*.8);
  // Dust and lichen settle on ledges.
  c*=mix(vec3(1.),vec3(.82,.8,.74),smoothstep(.6,.95,vUp)*(.35+.6*cloud));
  return c;
}
`
type Patch = { map: string; rough?: string }
const patches: Record<ItalianFinish, Patch> = {
  // Large blocks of travertine: tight joints, bedding veins and long pits.
  travertine: {
    map: `
    vec2 bed=vPlan/vec2(1.32,.545);bed.x+=.5*mod(floor(bed.y),2.);
    vec2 cell=floor(bed),part=fract(bed),fw=fwidth(bed);
    float tone=hash21(cell);
    vec2 edge=min(part,1.-part)/max(fw,vec2(1e-4));
    float wide=clamp(1.6-3.*max(fw.x,fw.y*.5),0.,1.);
    float joint=(1.-smoothstep(.3,1.5,min(edge.x+step(.5,vUp)*9.,edge.y+step(.5,vUp)*9.)))*wide;
    float fine=texture2D(grain,vPlan*vec2(.55,1.9)+tone*7.).g-.245;
    float broad=texture2D(grain,vPlan*.19+tone).g-.245;
    float cloud=texture2D(weather,vPlan*vec2(.21,.27)+tone*3.).r-.35;
    float veins=texture2D(weather,vec2(vPlan.x*.12+tone*5.,vPlan.y*1.35)).r;
    float pit=smoothstep(.62,.82,texture2D(weather,vec2(vPlan.x*1.1+tone,vPlan.y*6.3)).r)*wide;
    vec3 c=diffuseColor.rgb*(1.+.1*(tone-.5)+.9*fine+.8*broad-.34*cloud);
    c*=mix(vec3(1.03,1.,.95),vec3(.93,.94,.96),smoothstep(.2,.6,veins));
    c*=1.-.3*pit;c*=1.-.3*joint;
    diffuseColor.rgb=aged(c,1.);`,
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
    vec3 c=diffuseColor.rgb*(1.+.55*fine+.55*broad-.12*vein);
    c*=1.-.2*joint;
    diffuseColor.rgb=aged(c,.55);`,
  },
  // Long, thin bricks in cream, straw, rose and umber, each fired differently.
  brick: {
    map: `
    vec2 size=vec2(.292,.0815);
    vec2 bed=vPlan/size;float row=floor(bed.y);
    bed.x+=.5*mod(row,2.)+.16*(hash21(vec2(row,3.))-.5);
    vec2 cell=vec2(floor(bed.x),row),part=fract(bed),fw=max(fwidth(vPlan)/size,vec2(1e-4));
    float pick=hash21(cell),tone=hash21(cell+17.),scale=max(fw.x,fw.y);
    vec3 straw=vec3(.56,.43,.27),cream=vec3(.66,.565,.42),rose=vec3(.45,.275,.185),umber=vec3(.27,.2,.145);
    vec3 fired=pick<.36?cream:pick<.66?straw:pick<.87?rose:umber;
    fired*=.84+.34*tone;
    vec3 mean=vec3(.52,.4,.275);
    // One tone per brick until they fall under a pixel or two.
    fired=mix(fired,mean,smoothstep(.45,1.5,scale));
    vec2 gap=vec2(.011,.012)/size;
    vec2 near=min(part,1.-part);
    vec2 cut=smoothstep(gap*.5-fw*.5,gap*.5+fw*.5,near);
    float body=cut.x*cut.y;
    float cover=1.-(1.-gap.x)*(1.-gap.y);
    body=mix(body,1.-cover,smoothstep(.5,1.4,scale));
    float fine=texture2D(grain,vPlan*2.1+pick).g-.245;
    float broad=texture2D(weather,vPlan*.12).r-.35;
    fired*=1.+1.1*fine;
    // The upper edge of each bed joint sits in the shadow of the brick over it.
    float lip=smoothstep(.0,.16,1.-part.y)*clamp(1.4-scale*2.,0.,1.)+1.-clamp(1.4-scale*2.,0.,1.);
    vec3 mortar=vec3(.36,.32,.265)*(1.+.8*fine)*mix(.62,1.,lip);
    vec3 c=diffuseColor.rgb*mix(mortar,fired,body)*(1.-.2*broad);
    diffuseColor.rgb=aged(c,.7);`,
    rough: 'roughnessFactor=mix(.96,.84,body);',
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
    diffuseColor.rgb*=mix(vec3(.62,.7,.7),vec3(1.12,1.1,1.05),smoothstep(.15,.85,wave))*(1.+.6*fine);`,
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
const surface: Record<ItalianFinish, { roughness: number; metalness?: number; bump?: number }> = {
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
export function italianMaterials(finishes: Finishes) {
  const make = (finish: ItalianFinish) => {
    const { roughness, metalness = 0, bump = 0 } = surface[finish]
    const { map, rough = '' } = patches[finish]
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness })
    if (bump) {
      m.normalMap = finishes.stucco.normalMap
      m.normalScale = new T.Vector2(bump, bump)
    }
    if (finish === 'gilt') m.color.set(0xd2a24c)
    m.customProgramCacheKey = () => 'italy-' + finish
    m.onBeforeCompile = (s) => {
      s.uniforms.grain = { value: finishes.stucco.map }
      s.uniforms.weather = { value: finishes.smudge }
      s.vertexShader =
        'varying vec2 vPlan;varying vec3 vSite;varying float vUp;\n' +
        s.vertexShader
          .replace('void main() {', `#define uv (uv*${uvSpan}.)\nvoid main() {`)
          .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*color.rgb;')
          .replace('#include <uv_vertex>', '#include <uv_vertex>' + (bump ? '\nvNormalMapUv=uv*1.35;' : ''))
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvPlan=uv;vSite=(modelMatrix*vec4(position,1.)).xyz;vUp=normal.y;',
          )
      s.fragmentShader =
        common +
        s.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + map)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough)
    }
    return m
  }
  return Object.fromEntries((Object.keys(patches) as ItalianFinish[]).map((k) => [k, make(k)])) as Record<
    ItalianFinish,
    T.MeshStandardMaterial
  >
}
