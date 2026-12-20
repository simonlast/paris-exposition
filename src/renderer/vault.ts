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

// Only the southwest opening has this light field. The other three
// openings share the material. Keep their existing aperture estimates.
// The paving material also carries a support, identified by vColor.g >= 0.
export function withBounce(s: T.WebGLProgramParametersWithUniforms, floor: boolean) {
  s.uniforms.vaultTransfer = { value: tex }
  s.fragmentShader =
    'uniform sampler2D vaultTransfer;\n' +
    s.fragmentShader.replace(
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
    #endif
    `,
    )
}
