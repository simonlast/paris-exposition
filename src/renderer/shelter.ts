import * as T from 'three'
import { openSky } from './bounce.ts'
import { counts, lower, extent } from '../light/skyGrid.ts'
import { unzipBeside } from '../loading/beside.ts'
import { onlyOnCard } from './pictures.ts'
import { calm as calmFair } from './calm.ts'

// Store one trilinearly filtered visibility per cell. Start decoding alongside
// the other textures, before constructing the district.
export async function loadShelter(url: string) {
  const bytes = (await unzipBeside(url)).subarray(32)
  if (bytes.length !== counts[0] * counts[1] * counts[2]) throw Error('Invalid sky exposure volume')
  const tex = new T.Data3DTexture(bytes, ...counts)
  tex.format = T.RedFormat
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return onlyOnCard(tex)
}

// How open the sky is here, and the light that was traced ahead where there is some. Rooms have that of the air as
// well. The place is moved into the air by a fraction of a cell, or a wall would hide the sky from itself, and
// what it does to the light ends softly at the edge of the surveyed district.
export const skyExposure = `
    #include <aomap_fragment>
    vec3 skyPoint=cameraPosition+eyeOffset;
    vec3 uvw=(skyPoint+geometryNormal*mat3(viewMatrix)*.37-vec3(${lower}))/vec3(${extent});
    vec3 skyBoundary=min(uvw,1.-uvw)*vec3(${extent});
    float skyMix=smoothstep(0.,3.,min(min(skyBoundary.x,skyBoundary.y),skyBoundary.z));
    float openness=texture(skyVolume,uvw).r,exposureSky=mix(1.,min(1.,.235+openness*1.24),skyMix),diffuseSky=exposureSky;
    #ifdef LOCAL_SKY
      if(localSky>=0.) diffuseSky=localSky;
    #endif
    #ifdef CROWN_LIGHT
      vec3 leafDiffuse=reflectedLight.indirectDiffuse;
      reflectedLight.indirectDiffuse*=max(diffuseSky,CROWN_LIGHT)*vec3(.92,1.06,.89);
      #ifdef CROWN_LIT
        reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,leafDiffuse,kept);
      #endif
      reflectedLight.indirectSpecular*=exposureSky;
    #else
      reflectedLight.indirectDiffuse*=diffuseSky*vec3(.975,1.02,1.11);
      vec3 mirrored=vec3(exposureSky);
      #ifdef SOFT_READ
        #ifdef OWN_METAL
          vec3 shadePaint=material.diffuseColor;
        #else
          vec3 shadePaint=material.diffuseContribution;
        #endif
        vec3 softFacing=geometryNormal*mat3(viewMatrix),gaze=reflect(-geometryViewDir,geometryNormal)*mat3(viewMatrix);
        // A statue's own picture of its hollows darkens that light too. Without it carving looked flat in the shade.
        float hollowed=1.;
        #ifdef USE_AOMAP
          hollowed=min(1.,ambientOcclusion*(1.+.13*softKnown));
        #endif
        reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,softGot.rgb*hollowed*softRelief(normal*mat3(viewMatrix),softFacing)*BRDF_Lambert(shadePaint),softKnown);
        // What something smooth mirrors is as bright as the light that comes from there, and the ground is darker than the sky.
        // A ceiling is lit by the ground alone, which counts that already.
        float smooth_=(1.-smoothstep(.3,.6,material.roughness))*(1.-saturate(-1.5*softFacing.y));
        mirrored=mix(mirrored,min(vec3(1.),softGot.rgb/${openSky}*mix(1.,softRelief(gaze,softFacing)*mix(.4,1.,smoothstep(-.4,.2,gaze.y)),smooth_)),softKnown);
      #endif
      #ifdef BOUNCE
        float metKnown=0.,metOpen=1.;
        if(material.roughness<${calmFair.polish.toFixed(3)}){
          vec3 metThere=plainMet(skyPoint,geometryNormal*mat3(viewMatrix),reflect(-geometryViewDir,geometryNormal)*mat3(viewMatrix),material.roughness,metKnown,metOpen);
          mirrored=mix(mirrored,metThere,metKnown*(1.-smoothstep(.73,1.,material.roughness/${calmFair.polish.toFixed(3)})));
        }
        // What stands within half a metre hides more: the hollows of a gilded carving are dark.
        mirrored*=mix(1.,clamp((openness*1.1+.09)/(metOpen+.09),.42,1.),skyMix);
      #endif
      reflectedLight.indirectSpecular*=mirrored;
    #endif
   `
