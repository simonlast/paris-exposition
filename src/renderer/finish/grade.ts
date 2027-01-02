import * as T from 'three'
import type { MoreSteps } from '../contact.ts'
import type { FinishLook } from './look.ts'

const grey = new T.Vector3(0.2126, 0.7152, 0.0722)
/** A colour as bright as white, with which something changes its hue and not its brightness. */
function hue(colour: string) {
  const c = new T.Color(colour)
  const light = Math.max(0.02, new T.Vector3(c.r, c.g, c.b).dot(grey))
  return [c.r / light, c.g / light, c.b / light].map((v) => Math.min(v, 4)) as [number, number, number]
}

/** The numbers of the last step, and how a look sets them. */
export function grade() {
  const none = new T.DataTexture(new Uint8Array(4), 1, 1)
  none.needsUpdate = true
  const uniforms = {
    // Exposure, contrast, light and dark tones.
    finTone: { value: new T.Vector4(1, 1, 0, 0) },
    finBalance: { value: new T.Vector3(1, 1, 1) },
    finSaturation: { value: 1 },
    finLight: { value: new T.Vector4(1, 1, 1, 0) },
    finDark: { value: new T.Vector4(1, 1, 1, 0) },
    // Bloom, softness, beams and motes.
    finMagic: { value: new T.Vector4() },
    // Black, old plate, grain and darker corners.
    finFilm: { value: new T.Vector4() },
    finGrain: { value: 0 },
    // How far the beams reach, in metres.
    finReach: { value: 1 },
    finSun: { value: new T.Color() },
    finBloom: { value: none as T.Texture },
    finSoft: { value: none as T.Texture },
    finBeams: { value: none as T.Texture },
    finMotes: { value: none as T.Texture },
  }
  function set(look: FinishLook) {
    const { warmth: w, tint: t } = look
    uniforms.finTone.value.set(2 ** look.exposure, look.contrast, look.highlights, look.shadows)
    const balance = new T.Vector3(1 + 0.22 * w + 0.06 * t, 1 - 0.12 * t, 1 - 0.3 * w + 0.06 * t)
    uniforms.finBalance.value.copy(balance.divideScalar(balance.dot(grey)))
    uniforms.finSaturation.value = look.saturation
    uniforms.finLight.value.set(...hue(look.lightColour), look.lightColoured)
    uniforms.finDark.value.set(...hue(look.darkColour), look.darkColoured)
    uniforms.finMagic.value.set(look.bloom, look.softness, look.beams, look.motes > 0 ? 1 : 0)
    uniforms.finReach.value = look.beamsReach
    uniforms.finFilm.value.set(look.black, look.autochrome, look.grain, look.vignette)
  }
  return { uniforms, set }
}

export const gradeSteps: MoreSteps = {
  head: `
   uniform vec4 finTone,finLight,finDark,finMagic,finFilm;uniform vec3 finBalance,finSun;uniform float finSaturation,finGrain,finReach;
   uniform sampler2D finBloom,finSoft,finBeams,finMotes;
   const vec3 finGrey=vec3(.2126,.7152,.0722);
   float finDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
`,
  light: `
    {
     float open=finTone.x*gain*iris;
     c*=finTone.x*finBalance;
     if(finMagic.y>0.)c=mix(c,open*finBalance*min(textureLod(finSoft,st,0.).rgb,vec3(4.)),.5*finMagic.y);
     if(finMagic.x>0.)c+=finMagic.x*finBalance*textureLod(finBloom,st,0.).rgb;
     if(finMagic.z>0.){
      // Drawn with fewer dots, so each takes what lies about as far away as itself, or edges would shine.
      vec2 a=1./vec2(textureSize(finBeams,0));
      float own=1./(depth.x*textureLod(zBuffer,st,0.).x+depth.y),sum=0.,weight=0.;
      for(int k=0;k<9;k++){
       vec2 near=textureLod(finBeams,st+a*vec2(k%3-1,k/3-1),0.).xy;
       float w=.0001+exp(-12.*abs(near.y-min(own,finReach))/min(own,finReach));
       sum+=w*near.x;weight+=w;
      }
      float lit=1.-exp(-finMagic.z*.8*max(0.,sum/weight-.85*textureLod(finBeams,st,5.).x));
      // Lit air also hides what is behind it, so a bright sky hardly gains.
      c+=lit*max(vec3(0.),.8*open*finBalance*finSun-c);
     }
     if(finMagic.w>0.)c+=open*finBalance*finSun*textureLod(finMotes,st,0.).rgb;
     float stops=log2(max(dot(c,finGrey),1e-6)/.18),y=stops*finTone.y;
     y+=y*abs(y)/(1.+abs(y))*(y>0.?finTone.z:-finTone.w);
     c*=exp2(y-stops);
    }
`,
  print: `
    {
     float bright=dot(plate,finGrey);
     plate=max(mix(vec3(bright),plate,finSaturation),0.);
     float upper=smoothstep(.15,.85,sqrt(max(bright,0.)));
     plate*=mix(vec3(1.),finDark.rgb,finDark.a*(1.-upper))*mix(vec3(1.),finLight.rgb,finLight.a*upper);
     plate=finFilm.x>0.?mix(vec3(finFilm.x),vec3(1.),plate):max(plate+finFilm.x,0.)/(1.+finFilm.x);
     vec2 q=part.xy+st*part.zw-.5;
     plate*=1.-1.7*finFilm.w*dot(q,q);
     float grainy=max(1.,floor(1./pixels.y/1000.+.5));
     vec2 cell=floor(gl_FragCoord.xy/grainy);
     if(finFilm.y>0.){
      // An Autochrome, the colour plate of the time: starch grains dyed orange, green and violet let the light
      // through, so its colours are muted and warm, its blacks open and its whites never bare.
      float tone=dot(plate,finGrey),pick=finDice(cell+17.);
      vec3 dye=pick<.33?vec3(1.5,.78,.62):pick<.7?vec3(.72,1.3,.72):vec3(.82,.84,1.75);
      vec3 old=mix(vec3(tone),plate,.74)*vec3(1.05,1.,.84);
      old=(.014+.9*old)*mix(vec3(1.),dye,.26);
      plate=mix(plate,old,finFilm.y);
     }
     if(finFilm.z>0.){
      // Most in the middle tones, as on film.
      float tone=sqrt(clamp(dot(plate,finGrey),0.,1.));
      float speck=finDice(cell+floor(997.*finGrain))+finDice(cell+floor(661.*finGrain)+91.)-1.;
      plate*=1.+.55*finFilm.z*speck*(1.-.6*tone);
     }
     plate=clamp(plate,0.,1.);
    }
`,
}
