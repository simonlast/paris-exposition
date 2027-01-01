import * as T from 'three'
import { waterLevel } from '../archive/surveys/bridgeSurvey.ts'
import { openSky } from './bounce.ts'
import { counts, lower, extent } from '../light/skyGrid.ts'
import { unzipBeside } from '../loading/beside.ts'
import { onlyOnCard } from './pictures.ts'
import { plainly } from './plainLight.ts'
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

// Move into the air by a fraction of a cell to avoid self-occlusion. The
// nonzero floor approximates reflected light from stone and paving. Fade the
// correction out at the edge of the surveyed district.
const fullExposure = `
    #include <aomap_fragment>
    vec3 probeN=geometryNormal*mat3(viewMatrix);
    vec3 skyPoint=cameraPosition+eyeOffset;
    vec3 uvw=(skyPoint+probeN*.37-vec3(${lower}))/vec3(${extent});
    vec3 skyBoundary=min(uvw,1.-uvw)*vec3(${extent});
    // The lower guard cell ends one metre below water. Reach full
    // coverage at the surface, or the far abutment brightens at its foot.
    skyBoundary.y=min((1.-uvw.y)*${extent[1].toFixed(1)},uvw.y*${((3 * extent[1]) / (waterLevel - lower[1])).toFixed(2)});
    float skyMix=smoothstep(0.,3.,min(min(skyBoundary.x,skyBoundary.y),skyBoundary.z));
    float openness=texture(skyVolume,uvw).r;
    // A water surface below the steel returns less secondary light than
    // paving. Retain the usual fill at the crown and on solid quays.
    float basin=0.;
    if(skyPoint.y< -2.5){
      basin=(1.-smoothstep(-5.5,-2.5,skyPoint.y))*(1.-smoothstep(.03,.30,openness));
      basin*=1.-smoothstep(56.,57.,abs(skyPoint.z+.1*skyPoint.x));
    }
    float exposureSky=mix(1.,min(1.,.235-.17*basin+openness*1.24),skyMix);
    float diffuseSky=exposureSky;
    // Metal has no matte coat, it only mirrors. Three keeps its whole colour in diffuseColor, and lit
    // with that in the shade, gold looked like yellow paint and bronze like pewter.
    #ifdef OWN_METAL
      vec3 shadePaint=material.diffuseColor;
    #else
      vec3 shadePaint=material.diffuseContribution;
    #endif
    #ifdef DIFFUSE_RETURN
      // Estimate one diffuse bounce from adjacent walls. Use only
      // the blocked share, strongest at vertical faces. Leave direct
      // shadows, specular response and the material AO untouched.
      diffuseSky+=(1.-exposureSky)*DIFFUSE_RETURN*(1.-probeN.y*probeN.y);
    #endif
    #ifdef LOCAL_SKY
      if(localSky>=0.) diffuseSky=localSky;
    #endif
    #ifdef CROWN_LIGHT
      // Each leaf and bough carries its own baked share of the sky. The volume
      // holds the same crowns, so it must not darken them a second time.
      diffuseSky=max(diffuseSky,CROWN_LIGHT);
    #endif
    vec3 legacyDiffuse=reflectedLight.indirectDiffuse*diffuseSky*vec3(.975,1.02,1.11);
    #ifdef CROWN_LIT
      // The light that was traced for this leaf knows the sky, the walls and the crowns around it.
      vec3 leafDiffuse=reflectedLight.indirectDiffuse;
    #endif
    #if defined(BOUNCE)&&!defined(CROWN_LIGHT)
      float covered=1.;
      vec3 mirrored=vec3(1.);
      vec4 traced=vec4(0.,0.,0.,1.);
      bool asks=true;
      float pitted=1.;
      #ifdef SOFT_READ
        // Where the light was traced ahead, only something smooth still asks the volume what it
        // mirrors. On rough stone the light that falls on it stands for that.
        asks=softKnown<1.||material.roughness<=.55;
        mirrored=min(vec3(1.),softGot.rgb/${openSky});
        // A scan of plaster dims the whole wall by a tenth, not only its pits. The traced light knows
        // the wall, so of the scan only what is darker than the rest is left.
        pitted+=.13*softKnown;
      #endif
      if(asks){
        vec3 gaze=reflect(-geometryViewDir,normal)*mat3(viewMatrix);
        vec3 met;
        traced=indirectLight(skyPoint,probeN,nonPerturbedNormal*mat3(viewMatrix),gaze,material.roughness,covered,met);
        #ifdef SOFT_READ
          // Three adds to the roughness how fast the face turns, another amount for each triangle and
          // each place of the eye. So the change to the volume is a slow one, and beyond the volume
          // the traced light stays: flower pots flashed from one to the other in triangles.
          float asked=mix(1.,covered*(1.-smoothstep(.4,.55,material.roughness)),softKnown);
          mirrored=mix(mirrored,met,asked);
          traced.a=mix(1.,traced.a,asked);
          covered=max(covered,softKnown);
        #else
          mirrored=met;
        #endif
      }
      // The half-metre field sharpens the coarser traced visibility.
      float tracedDetail=mix(1.,clamp((openness*1.1+.09)/(traced.a+.09),.42,1.35),skyMix);
      float openShare=probeN.y>.3 ? traced.a*tracedDetail : traced.a*mix(1.,tracedDetail,.5);
      #ifdef LOCAL_SKY
        if(localSky>=0.) openShare=localSky;
      #endif
      vec3 ground=floorLight(skyPoint,probeN);
      openShare=mix(openShare,ground.x,ground.z);
      // Whatever hides the sky close by hides the lit walls as well.
      traced.rgb*=mix(1.,ground.y,ground.z);
      // The clear sky is brighter around the sun.
      vec3 skyIrradiance=${openSky}*indirectScale.x*openShare*(1.+.34*dot(probeN,solarDirection));
      vec3 indirect=(plainSky(skyIrradiance)+plainBounce(traced.rgb*bounceTint)*indirectScale.y)*BRDF_Lambert(shadePaint);
      #ifdef SOFT_READ
        indirect=mix(indirect,softGot.rgb*softRelief(normal*mat3(viewMatrix),geometryNormal*mat3(viewMatrix))*BRDF_Lambert(shadePaint),softKnown);
      #endif
      #ifdef USE_AOMAP
        indirect*=min(1.,ambientOcclusion*pitted);
      #endif
      // West of the traced light, in the French village, on the Cours Albert and in the toy
      // village, the shade has the same colour, and the ground its own traced sky.
      if(covered<1.){
        vec3 paint=max(diffuseColor.rgb,vec3(.004));
        float beyond=mix(diffuseSky,min(diffuseSky,.3+.7*ground.x),ground.z);
        // The warm half of that light is the street's, so a clear day needs more blue.
        legacyDiffuse=plainSky(reflectedLight.indirectDiffuse/paint)*paint*beyond*mix(vec3(.975,1.02,1.11),vec3(1.),indirectScale.z);
      }
      reflectedLight.indirectDiffuse=mix(legacyDiffuse,indirect,covered*indirectScale.w);
      // A ceiling or a porch reflects the lit walls and paving around it.
      reflectedLight.indirectSpecular*=mix(vec3(mix(exposureSky,1.,.16-.12*basin)),mirrored*min(1.,tracedDetail),covered*indirectScale.w);
      // The glass over a room. Clear sky near the sun is brighter than its mean.
      if(roomSky>0.) reflectedLight.indirectSpecular+=1.7*roomSky*plainSky(${openSky})*RECIPROCAL_PI*indirectScale.y*EnvironmentBRDF(normal,geometryViewDir,material.specularColor,material.specularF90,material.roughness);
    #else
      reflectedLight.indirectDiffuse=legacyDiffuse;
      #if defined(BOUNCE)&&defined(CROWN_LIGHT)
        // The same traced light as on the walls beside, or the crowns of a grove shine
        // where the front behind them lies in shade (A45403, A45563S). The probes hold
        // the crowns too, so read them just outside. A leaf also passes light on.
        float covered;
        vec4 traced=lightAround(skyPoint+2.5*normalize(vCrown)*mat3(viewMatrix),covered);
        crownSky=mix(1.,traced.a,covered*indirectScale.w);
        vec3 around=plainSky(${openSky}*indirectScale.x*traced.a)+plainBounce(traced.rgb*bounceTint)*indirectScale.y;
        // Most photographs have 2 to 4.6 times the sky of the walk. Where one has much more
        // it fills the shade up for the stone, and the leaves stay dark (A45403).
        around*=mix(1.8,2.6,smoothstep(1.,2.,indirectScale.x))*mix(1.,.05,smoothstep(4.6,5.7,indirectScale.x));
        // Where nothing was traced the old light is as much too strong (A47999).
        // Shaded leaves are grey rather than green in the plates (A45691): much of what they
        // send back is the sky on their wax.
        vec3 shadedLeaf=mix(material.diffuseColor,dot(material.diffuseColor,vec3(.2126,.7152,.0722))*vec3(1.08,1.,.84),.22);
        reflectedLight.indirectDiffuse=mix(legacyDiffuse*.6,around*BRDF_Lambert(shadedLeaf),covered*indirectScale.w);
        // On foot a crown seen from below glows with the day that its leaves let through,
        // each by its place, tilt and depth. The traced light knows only what they send back,
        // and left them half as bright and grey-brown in 38. A photograph has at least twice
        // the sky of the walk and keeps its dark leaves.
        reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,legacyDiffuse*vec3(.94,1.04,.8),.85*(1.-smoothstep(1.2,1.9,indirectScale.x)));
      #endif
      #ifdef CROWN_LIT
        reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,leafDiffuse,kept);
      #endif
      reflectedLight.indirectSpecular*=mix(exposureSky,1.,.16-.12*basin);
    #endif
    #ifndef CROWN_LIGHT
      // Paint, iron and oiled wood that stand outdoors carry dust, and none of them sends
      // back less than some four percent. On 56 plates dark things are two to three times
      // as light as they were here with a paint of one or two percent.
      vec3 duskyPaint=max(shadePaint,vec3(.002));
      vec3 dustedPaint=1.+vec3(.036,.034,.031)*exp(-dot(duskyPaint,vec3(8.,12.,5.)))/duskyPaint;
      #if defined(BOUNCE)
        dustedPaint=mix(dustedPaint,vec3(1.),roomAir);
      #endif
      #ifdef SOFT_READ
        // It made up for shade that was too bright and dull around them. In traced light dark
        // things are as dark as in the photographs' own.
        dustedPaint=mix(dustedPaint,vec3(1.),softKnown);
      #endif
      // Water, glass and lacquer stay black.
      dustedPaint=mix(vec3(1.),dustedPaint,smoothstep(.22,.42,material.roughness));
      reflectedLight.directDiffuse*=dustedPaint;
      reflectedLight.indirectDiffuse*=dustedPaint;
    #endif
   `
// What the calm fair keeps of it: how open the sky is here, and the light that was traced ahead where there is some.
// Rooms have that of the air as well.
const plainExposure = `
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
      ${
        calmFair?.polish
          ? `#ifdef BOUNCE
        float metKnown=0.,metOpen=1.;
        if(material.roughness<${calmFair.polish.toFixed(3)}){
          vec3 metThere=plainMet(skyPoint,geometryNormal*mat3(viewMatrix),reflect(-geometryViewDir,geometryNormal)*mat3(viewMatrix),material.roughness,metKnown,metOpen);
          mirrored=mix(mirrored,metThere,metKnown*(1.-smoothstep(.73,1.,material.roughness/${calmFair.polish.toFixed(3)})));
        }
        // What stands within half a metre hides more: the hollows of a gilded carving are dark.
        mirrored*=mix(1.,clamp((openness*1.1+.09)/(metOpen+.09),.42,1.),skyMix);
      #endif`
          : ''
      }
      reflectedLight.indirectSpecular*=mirrored;
    #endif
   `
export const skyExposure = plainly ? plainExposure : fullExposure
