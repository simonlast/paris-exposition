import * as T from 'three'
import raw from '../vault.json' with { type: 'json' }
// Unroll the section from left foot up to the crown, down the other
// side, then across the floor. The tile centres carry square-root encoded
// irradiance. One bilinear fetch replaces the offline exchange matrix.
const tex = new T.DataTexture(
  Uint8Array.from(atob(raw), (s) => s.charCodeAt(0)),
  48,
  40,
)
tex.minFilter = tex.magFilter = T.LinearFilter
tex.needsUpdate = true

// Both bores run straight for 16 m from each mouth, then swing over in a
// smooth S. Centre lines as in quay.ts. Their middle has no photograph: the
// lining carries on in the courses of the mouths, which is inferred.
const boreGLSL = `
struct Bore { float west, east, side; };
Bore boreAt(vec3 p){
  bool south=p.z>0.;
  vec2 w=south ? vec2(-23.647,63.6) : vec2(-23.387,-58.707);
  vec2 e=south ? vec2(23.246,58.734) : vec2(24.061,-63.543);
  float u=clamp((p.x-w.x-16.)/(e.x-w.x-32.),0.,1.);
  return Bore(p.x-w.x,e.x-p.x,p.z-mix(w.y,e.y,u*u*(3.-2.*u)));
}
bool within(Bore b,float y){
  return min(b.west,b.east)>0. && abs(b.side)<2.95 && y>-6.1 && y< -1.4;
}
float hashStone(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
// Tone of one dressed stone and the dark joint round it. The joint fades to
// its mean where it is thinner than a pixel.
float dressing(vec2 at,vec2 size,float px){
  float row=floor(at.y/size.y);
  float slot=at.x/size.x+.5*mod(row,2.)+.16*hashStone(vec2(row,3.));
  vec2 cell=vec2(fract(slot)*size.x,fract(at.y/size.y)*size.y);
  vec2 away=min(cell,size-cell);
  float w=.006+px;
  float cut=(1.-smoothstep(.0,w,away.x))+(1.-smoothstep(.0,w,away.y));
  return (.9+.2*hashStone(vec2(floor(slot),row)))*(1.-min(cut,1.)*.5*.006/w*(1.+px*40.));
}
// Share of the open sky's light that comes this far, straight or off stone.
float reaching(float run){ return .5*exp(-run/3.2)+.24*exp(-run/14.); }
`

// Only the southwest opening has this light field. The other three
// openings share the material. Keep their existing aperture estimates.
// The paving material also carries a support, identified by vColor.g >= 0.
export function withBounce(s: T.WebGLProgramParametersWithUniforms, floor: boolean) {
  s.uniforms.vaultTransfer = { value: tex }
  s.fragmentShader =
    'uniform sampler2D vaultTransfer;\n' +
    boreGLSL +
    s.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    {
      vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
      Bore b=boreAt(p);
      float px=length(fwidth(p));
      if(within(b,p.y)){
        if(p.y< -5.93){
          // Slabs of the surveyed southwest floor, carried on to the far mouth.
          float from=p.z>0. ? 15. : 0.;
          if(b.west>from) diffuseColor.rgb*=dressing(vec2(b.side+2.88,b.west),vec2(1.152,1.067),px);
        } else {
          float mouth=smoothstep(2.1,2.6,min(b.west,b.east));
          // Twelve courses rise from the sill to a key course at the crown.
          float up=p.y>-4.5 ? .316+2.875*atan(p.y+4.5,abs(b.side)) : p.y+4.816;
          vec2 size=up>0. ? vec2(1.13,.3866) : vec2(1.72,1.14);
          float stone=dressing(vec2(p.x+sign(b.side)*.37,up>0. ? up : up+1.14),size,px);
          diffuseColor.rgb*=mix(1.,stone,mouth);
        }
      }
    }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `
    #include <aomap_fragment>
    #if NUM_DIR_LIGHTS > 0
    vec3 atPoint=cameraPosition-vViewPosition*mat3(viewMatrix);
    float sideM=atPoint.z-63.6;
    float runM=atPoint.x+23.647;
    if(runM>0. && runM<16. && abs(sideM)<2.917 && atPoint.y< -1.35 ${floor ? '&&vColor.g<0.' : ''}){
      float high=atPoint.y+4.5;
      ${
        floor
          ? `float arc=clamp(40.-8.*sideM/2.875,32.5,47.5);`
          : `float arc=high>=0.?4.+(24./PI)*atan(high,-sideM):
        (sideM<0.?4.+high*4./1.5:28.-high*4./1.5);
      arc=clamp(arc,.5,31.5);`
      }
      vec4 response=texture2D(vaultTransfer,vec2(arc/48.,runM/16.));
      response*=response;
      // Walk, Rol and Léon sun elevations, in ascending order. Blend
      // between the three estimates for any intermediate direction.
      vec3 direction=directionalLights[0].direction*mat3(viewMatrix);
      float westSun=smoothstep(.05,.5,-direction.x);
      float first=smoothstep(.35565,.56707,direction.y);
      float late=smoothstep(.567073,.706,direction.y);
      float reflected=mix(response.g,mix(response.b,response.a,late),first)*westSun;
      vec3 sunFill=directionalLights[0].color*reflected/PI;
      // Preserve the current sky when switching between the registered
      // light and an evening walk. Cosine-weighted linear RGB of the
      // upper probe, plus the same hemisphere as the open pavement.
      vec3 skyFill=response.r*(vec3(.279,.321,.346)*envMapIntensity+
        hemisphereLights[0].skyColor/PI);
      float reach=smoothstep(.78,2.,runM)*(1.-smoothstep(13.,16.,runM));
      vec3 fill=(skyFill+sunFill)*diffuseColor.rgb;
      ${
        floor
          ? `float gap=max(0.,length(vec2(sideM+2.75,max(0.,abs(runM-2.005)-.1175)))-.25);
        fill*=(1.-.67*exp(-4.*gap))*(1.-.66*exp(-3.4*max(0.,2.875-abs(sideM))));`
          : `// The upright screens part of the aperture from the adjoining lining.
        float shadow=1.-smoothstep(.0,1.4,length(vec2(sideM+2.75,max(0.,abs(runM-2.005)-.1615))));
        fill*=mix(.59,1.,1.-smoothstep(-5.0,-2.75,atPoint.y))*(1.-.79*shadow);`
      }
      reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,fill,reach);
      ${
        floor
          ? ''
          : `
      // The coarse light cells cannot see the 23 mm return at the
      // back of the sill. The cosine-weighted view of an infinite
      // perpendicular lip tends to one half at the concave corner.
      if (runM>1.519 && abs(sideM)>2.86 && atPoint.y < -4.816) {
        float gap=runM-1.519;
        float lip=.023*smoothstep(.0,.04,-4.816-atPoint.y);
        reflectedLight.indirectDiffuse*=.5+.5*gap/length(vec2(gap,lip));
      }`
      }
    }
    // Deep inside, what light there is has come off pale stone several times.
    Bore bore=boreAt(atPoint);
    if(within(bore,atPoint.y)){
      vec3 open=vec3(.279,.321,.346)*envMapIntensity+hemisphereLights[0].skyColor/PI;
      float share=reaching(bore.west)+reaching(bore.east);
      reflectedLight.indirectDiffuse=max(reflectedLight.indirectDiffuse,
        open*vec3(1.16,.97,.74)*share*diffuseColor.rgb);
    }
    #endif
    `,
      )
}
