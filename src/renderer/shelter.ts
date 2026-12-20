import * as T from 'three'
import { waterLevel } from '../bridgeSurvey.ts'
import { counts, lower, extent } from '../skyGrid.ts'

// Store one trilinearly filtered visibility per cell. Start decoding alongside
// the other textures, before constructing the district.
export async function loadShelter(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw Error('Cannot load district sky exposure')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer(), 32)
  if (bytes.length !== counts[0] * counts[1] * counts[2]) throw Error('Invalid sky exposure volume')
  const tex = new T.Data3DTexture(bytes, ...counts)
  tex.format = T.RedFormat
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}

// Move into the air by a fraction of a cell to avoid self-occlusion. The
// nonzero floor approximates reflected light from stone and paving. Fade the
// correction out at the edge of the surveyed district.
export const skyExposure = `
    #include <aomap_fragment>
    vec3 probeN=geometryNormal*mat3(viewMatrix);
    vec3 uvw=(cameraPosition+eyeOffset+probeN*.37-vec3(${lower}))/vec3(${extent});
    vec3 skyBoundary=min(uvw,1.-uvw)*vec3(${extent});
    // The lower guard cell ends one metre below water. Reach full
    // coverage at the surface, or the far abutment brightens at its foot.
    skyBoundary.y=min((1.-uvw.y)*${extent[1].toFixed(1)},uvw.y*${((3 * extent[1]) / (waterLevel - lower[1])).toFixed(2)});
    float skyMix=smoothstep(0.,3.,min(min(skyBoundary.x,skyBoundary.y),skyBoundary.z));
    float openness=texture(skyVolume,uvw).r;
    float exposureSky=mix(1.,min(1.,.235+openness*1.24),skyMix);
    reflectedLight.indirectDiffuse*=exposureSky*vec3(.975,1.02,1.11);
    reflectedLight.indirectSpecular*=mix(exposureSky,1.,.16);
   `
