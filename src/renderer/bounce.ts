import * as T from 'three'
import grid from '../bounceGrid.json' with { type: 'json' }

// Directional indirect light for the whole site, traced offline by
// tools/bounce.py. One texture each for bounced colour with sky visibility,
// the direction of the bounce, and the direction of the open sky.
// Two wings along the right bank follow the main block as extra slices in z.
const [nx, ny, main] = grid.counts
const nz = main + 2 * grid.wings
const count = nx * ny * nz

export async function loadBounce(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw Error('Cannot load bounced light')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const planes = new Uint8Array(await new Response(stream).arrayBuffer())
  if (planes.length !== count * 10) throw Error('Invalid bounced light volume')
  // Interleave the compressed byte planes. The last two textures only use
  // three channels. RGBA avoids the driver expanding them during upload.
  return [0, 4, 7].map((first, k) => {
    const width = k ? 3 : 4
    const texels = new Uint8Array(count * 4).fill(255)
    for (let c = 0; c < width; c++) {
      const from = (first + c) * count
      for (let i = 0; i < count; i++) texels[i * 4 + c] = planes[from + i]
    }
    const map = new T.Data3DTexture(texels, nx, ny, nz)
    map.format = T.RGBAFormat
    map.minFilter = map.magFilter = T.LinearFilter
    map.needsUpdate = true
    return map
  })
}

const cell = grid.extent.map((v, i) => v / grid.counts[i])
const half = grid.extent[0] / 2
const shift = (nx - 2) * cell[0]
const vec = (v: number[]) => `vec3(${v.map((x) => x.toFixed(4)).join(',')})`

export const bounceUniforms = `
uniform highp sampler3D bounceColour, bounceAxis, skyAxis;
uniform vec4 indirectScale;
uniform vec3 bounceTint;
`
// Returns bounced irradiance in rgb and the cosine-weighted share of open
// sky in a. indirectScale.w turns the volume off for a comparison.
export const bounceLight = `
vec4 indirectLight(vec3 p,vec3 n,vec3 gaze,out float edge,out vec3 mirrored){
  // Step off the surface so a wall doesn't read the probe behind it.
  vec3 q=p+n*.85-${vec(grid.lower)};
  // Change over between two columns of probes that both blocks hold.
  float aside=abs(p.x+n.x*.85), rest=${(grid.wings * cell[2]).toFixed(4)}-q.z;
  float wing=step(${(half - cell[0]).toFixed(4)},aside)*step(0.,rest);
  float west=step(p.x,0.);
  float across=wing>0. ? ${(half + shift).toFixed(4)}-aside : max(${half.toFixed(4)}-aside,min(rest,6.));
  float along=min(q.z,wing>0. ? rest : ${grid.extent[2].toFixed(4)}-q.z);
  edge=smoothstep(0.,6.,min(across,along))*smoothstep(0.,2.,min(q.y,${(grid.extent[1] + 1).toFixed(4)}-q.y));
  vec3 cellAt=q/${vec(cell)};
  cellAt.x+=wing*(west*2.-1.)*${(nx - 2).toFixed(1)};
  cellAt.z=clamp(cellAt.z,.5,mix(${main.toFixed(1)},${grid.wings.toFixed(1)},wing)-.5)+wing*(${main.toFixed(1)}+west*${grid.wings.toFixed(1)});
  vec3 uvw=cellAt/${vec([nx, ny, nz])};
  vec4 a=texture(bounceColour,uvw);
  vec3 toward=(texture(bounceAxis,uvw).xyz-.50196)*4.;
  vec3 open=(texture(skyAxis,uvw).xyz-.50196)*2.;
  // Keep some light on faces turned away from a strongly directional
  // bounce, where two harmonics would ring below zero.
  float facing=max(.12,1.+dot(toward,n));
  // What a reflection meets. Walls and paving stand in for the sky that the
  // ray cannot reach, as a share of the open sky's own light.
  float clear=clamp(a.a+dot(open,gaze),0.,1.);
  vec3 walls=a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*max(.12,1.+dot(toward,-gaze));
  // Lacquer in the darkest corner still shows a glint.
  mirrored=.06+.94*clear+(1.-clear)*min(vec3(1.),walls/${vec(grid.sky)});
  return vec4(a.rgb*a.rgb*${grid.bounceScale.toFixed(1)}*facing,clamp(a.a+dot(open,n),0.,1.));
}
`
export const openSky = vec(grid.sky)
