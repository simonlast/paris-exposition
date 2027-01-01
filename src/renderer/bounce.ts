import * as T from 'three'
import { unzipBeside } from '../loading/beside.ts'
import grid from '../baked/bounceGrid.json' with { type: 'json' }
import type { Volume } from './bounceTexels.ts'
import { onlyOnCard } from './pictures.ts'

// Directional indirect light of the open air, traced offline by tools/bounce.py. One texture each for
// bounced colour with sky visibility, the direction of the bounce, and the direction of the open sky.
// Two wings along the right bank follow the main block as extra slices in z.
const [nx, ny, main] = grid.counts
const site = main + 2 * grid.wings
/** The page has every second point each way (`thinned` in tools/packedFiles.mjs). */
const held: Volume = [nx / 2, ny / 2, site / 2]

export async function loadBounce(url: string) {
  const map = new T.Data3DTexture(await unzipBeside(url, held), 3 * held[0], held[1], held[2])
  map.format = T.RGBAFormat
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return onlyOnCard(map)
}

const cell = grid.extent.map((v, i) => v / grid.counts[i])
const half = grid.extent[0] / 2
const shift = (nx - 2) * cell[0]
function vec(v: number[]) {
  return `vec3(${v.map((x) => x.toFixed(4)).join(',')})`
}

export const bounceUniforms = `
uniform highp sampler3D bounceVolume;
// The colour of the bounce with the share of the sky, the way the bounce comes from,
// and the way the open sky lies, side by side. No part may bleed into the next.
vec4 bounced(float part,vec3 at){
  at=at*.5+.25;
  return texture(bounceVolume,vec3((clamp(at.x,.5,${(held[0] - 0.5).toFixed(1)})+part*${held[0].toFixed(1)})/${(3 * held[0]).toFixed(1)},at.yz/vec2(${held[1].toFixed(1)},${held[2].toFixed(1)})));
}
`
/**
 * For reflections alone: what a smooth surface meets there out of doors, as a share of the open sky. Indoors
 * `known` is 0, and the light of the air has to do.
 */
export const plainReflection = `
vec3 plainMet(vec3 p,vec3 n,vec3 gaze,float rough,out float known,out float open){
  vec3 q=p+n*.85-${vec(grid.lower)};
  float aside=abs(p.x+n.x*.85),rest=${(grid.wings * cell[2]).toFixed(4)}-q.z;
  float wing=step(${(half - cell[0]).toFixed(4)},aside)*step(0.,rest),west=step(p.x,0.);
  float across=wing>0. ? ${(half + shift).toFixed(4)}-aside : max(${half.toFixed(4)}-aside,min(rest,6.));
  float along=min(q.z,wing>0. ? rest : ${grid.extent[2].toFixed(4)}-q.z);
  known=smoothstep(0.,6.,min(across,along))*smoothstep(0.,2.,q.y)*smoothstep(0.,7.,${(grid.extent[1] + 1).toFixed(4)}-q.y);
  open=1.;
  if(known<=0.) return vec3(1.);
  vec3 cellAt=q/${vec(cell)};
  cellAt.x+=wing*(west*2.-1.)*${(nx - 2).toFixed(1)};
  cellAt.z=clamp(cellAt.z,.5,mix(${main.toFixed(1)},${grid.wings.toFixed(1)},wing)-1.5)+wing*(${main.toFixed(1)}+west*${grid.wings.toFixed(1)});
  vec4 a=bounced(0.,cellAt);
  open=mix(1.,a.a,known);
  known*=smoothstep(.02,.12,a.a);
  vec3 toward=(bounced(1.,cellAt).xyz-.50196)*4.,up=(bounced(2.,cellAt).xyz-.50196)*2.;
  float clear=clamp(a.a+dot(up,gaze),0.,1.)*smoothstep(0.,.35,a.a);
  // A level look meets trees and fronts some 9 m high, 40 m off, unless the place is wide open.
  clear*=mix(smoothstep(-.06,.06,gaze.y-(9.-p.y)/40.),1.,max(rough,smoothstep(.6,.95,a.a)));
  vec3 walls=a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*max(.12,1.+dot(toward,-gaze));
  return .06*(1.-clear)+clear+(1.-clear)*min(vec3(1.),walls/${vec(grid.sky)});
}
`
export const openSky = vec(grid.sky)
