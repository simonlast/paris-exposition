import * as T from 'three'

// The general air model closes to the horizon colour before 1.5 km, where
// the grounds used to end. Keep that model up close and carry on beyond it
// with ordinary extinction, so the city thins out instead of vanishing.
// The rate is measured: the darkest tones of six plates, each against its distance.
// airLight prepends its functions to any standard material it finds. It
// leaves this block alone because the usual output include is already gone.
// Air in front of a tall thing cannot outshine the sky behind it, and that
// sky darkens quickly above the horizon. `tall` dims the veil to match, so a
// tower against the light stands out dark as it does in the plates.
// In a mist the veil is as bright as the sky and hides all but a ghost (A48037S).
// Both can name uniforms instead.
export const distantAir = (perMetre: number | string = 0.0004, tall?: string) => `
  {
    float metres=length(eyeOffset);
    vec3 heading=eyeOffset/max(metres,.001);
    vec3 dimmed=${tall ? `mix(vec3(1.),vec3(.70,.75,.83),${tall}*smoothstep(.0,.17,heading.y))` : 'vec3(1.)'};
    ${
      tall
        ? `float mist=${tall}*smoothstep(.9,.95,cloudCover);
    dimmed=mix(dimmed,vec3(1.),mist);`
        : ''
    }
    vec3 near=heading*min(metres,720.);
    ${tall ? 'vec3 scattered=throughAir(vec3(0.),near);' : ''}
    outgoingLight=throughAir(outgoingLight,near)${tall ? '-scattered*(1.-dimmed)' : ''};
    float thin=exp(-max(0.,cameraPosition.y+.5*eyeOffset.y)/130.);
    float beyond=max(0.,metres-720.)*${perMetre}*mix(.45,1.,thin);
    beyond=mix(beyond,hazeDepth(eyeOffset)-hazeDepth(near),aloft());
    ${tall ? 'beyond+=mist*metres*.0008;' : ''}
    outgoingLight=mix(veilLight(heading)*dimmed,outgoingLight,exp(-beyond*blueing(metres)));
  }
  ${T.ShaderChunk.opaque_fragment}`

// Box-filtered pulses. Windows resolve to their true average brightness at
// any distance, so far walls neither shimmer nor go flat.
export const pulseGLSL = `
float hash1(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+1.),f.x),f.y);
}
float pulse(float x,float lo,float hi,float w){
  return clamp((min(x+w*.5,hi)-max(x-w*.5,lo))/w,0.,1.);
}
// Coverage of a pulse repeated every unit.
float train(float x,float lo,float hi,float w){
  float a=x-w*.5,b=x+w*.5;
  float A=floor(a)*(hi-lo)+clamp(fract(a)-lo,0.,hi-lo);
  float B=floor(b)*(hi-lo)+clamp(fract(b)-lo,0.,hi-lo);
  return clamp((B-A)/w,0.,1.);
}
`
export function lcg(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
