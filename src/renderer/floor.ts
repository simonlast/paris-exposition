import * as T from 'three'
import places from '../../tools/light/floors.json' with { type: 'json' }

// The share of the sky that each spot of the ground sees, traced every 5 cm by
// tools/light/floors.py. The volumes of probes are far too wide for the shade under a
// chair, at the foot of a post or along a covered walk.
const [x, z, w, d, base] = places.gallery
const f = (v: number) => v.toFixed(3)
// Red holds the root of that share, green the height of the ground.
const blank = new T.DataTexture(new Uint8Array(4), 1, 1)
blank.needsUpdate = true
export const floorUniforms = { floorMap: { value: blank as T.Texture } }
async function pixels(url: string, width: number, height: number) {
  const response = await fetch(url)
  if (!response.ok) throw Error('Cannot load the shade of the ground')
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' })
  const canvas = new OffscreenCanvas(width, height)
  const pen = canvas.getContext('2d')!
  pen.drawImage(image, 0, 0, width, height)
  return pen.getImageData(0, 0, width, height).data
}
export async function loadFloor() {
  const root = import.meta.env.BASE_URL + 'light/gallery'
  const [nx, nz] = [w / 0.05, d / 0.05].map(Math.round)
  const [sky, high] = await Promise.all([pixels(root + '.webp', nx, nz), pixels(root + '.png', nx, nz)])
  const data = new Uint8Array(nx * nz * 2)
  for (let i = 0; i < nx * nz; i++) {
    data[i * 2] = sky[i * 4]
    data[i * 2 + 1] = high[i * 4]
  }
  const map = new T.DataTexture(data, nx, nz, T.RGFormat)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  floorUniforms.floorMap.value = map
}
export const floorGLSL = `
  uniform sampler2D floorMap;
  // The share of the sky at a spot of the ground, how that compares with the metre
  // around it, and how far the picture counts there.
  vec3 floorLight(vec3 p,vec3 n){
    vec2 at=(p.xz-vec2(${f(x)},${f(z)}))/vec2(${f(w)},${f(d)});
    vec2 rim=min(at,1.-at)*vec2(${f(w)},${f(d)});
    float counts=smoothstep(0.,2.,min(rim.x,rim.y))*smoothstep(.55,.8,n.y);
    vec2 here=texture(floorMap,at).rg;
    float root=here.r,wide=textureLod(floorMap,at,4.6).r;
    float high=here.g*5.1+${f(base)};
    counts*=1.-smoothstep(.06,.14,abs(p.y-high));
    return vec3(root*root,clamp((root*root+.02)/(wide*wide+.02),.3,1.15),counts);
  }
`
// For a finish that has no room for one more picture, as the paving of the city.
export const noFloorGLSL = `
  vec3 floorLight(vec3 p,vec3 n){return vec3(0.,1.,0.);}
`
