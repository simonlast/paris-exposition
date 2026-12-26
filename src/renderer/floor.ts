import * as T from 'three'
import { arrive } from '../loading/arrive.ts'
import { file } from '../loading/files.ts'
import plan from '../../tools/light/floors.json' with { type: 'json' }

// The share of the sky that each spot of the ground sees, traced every 5 or 10 cm by
// tools/light/floors.py. The volumes of probes are far too wide for the shade under a
// chair, at the foot of a post or along a covered walk. All places share one sheet.
const f = (v: number) => v.toFixed(3)
const blank = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat)
blank.needsUpdate = true
export const floorUniforms = { floorMap: { value: blank as T.Texture } }
export async function loadFloor() {
  const response = await arrive(file('./light/ground.webp'))
  if (!response.ok) throw Error('Cannot load the shade of the ground')
  const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' })
  const map = new T.Texture(image)
  map.format = T.RedFormat
  map.flipY = false
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.anisotropy = 4
  map.needsUpdate = true
  // Unpacked it takes 134 MB.
  map.onUpdate = () => {
    map.onUpdate = null
    image.close()
  }
  floorUniforms.floorMap.value = map
}
// Which place a spot lies in: its corner, its size, the texels to a metre, where it lies
// on the sheet, and where the heights lie. Each fades out over its last two metres,
// unless it lies on another.
const choose = plan.places
  .map(({ at: [x, z, w, d], step, turned, put, ground }) => {
    const [a, b] = turned ? ['p.z-' + f(z), 'p.x-' + f(x)] : ['p.x-' + f(x), 'p.z-' + f(z)]
    const size = turned ? [d, w] : [w, d]
    return `{
      vec2 q=vec2(${a.replace('--', '+')},${b.replace('--', '+')}),rim=min(q,vec2(${size.map(f)})-q);
      if(min(rim.x,rim.y)>0.){
        counts=max(counts,smoothstep(0.,2.,min(rim.x,rim.y)));
        at=vec2(${put.map(f)})+q*${f(1 / step)};
        low=vec2(${ground.map(f)})+q*${f(1 / step / 4)};
        wide=${f(Math.log2(1.2 / step))};
      }
    }`
  })
  .reverse()
  .join('\n')
// One box round all places. Most of the city lies outside.
const least = [0, 1].map((i) => Math.min(...plan.places.map(({ at }) => at[i])))
const most = [0, 1].map((i) => Math.max(...plan.places.map(({ at }) => at[i] + at[i + 2])))
export const floorGLSL = `
  uniform sampler2D floorMap;
  // The share of the sky at a spot of the ground, how that compares with the metre
  // around it, and how far the picture counts there.
  // \`run\` is how far p.xz moves from dot to dot, across and down.
  vec3 floorLight(vec3 p,vec3 n,vec4 run){
    float counts=0.,wide=0.;
    vec2 at=vec2(0.),low=vec2(0.);
    // The sheet jumps where one place ends, so its scale is taken from the ground.
    vec2 dx=run.xy,dy=run.zw;
    float level=smoothstep(.55,.8,n.y);
    // Walls, and ground that no place covers, need no picture.
    if(level<=0.||any(lessThan(p.xz,vec2(${least.map(f)})))||any(greaterThan(p.xz,vec2(${most.map(f)}))))
      return vec3(0.,1.,0.);
    ${choose}
    counts*=level;
    if(counts<=0.) return vec3(0.,1.,0.);
    const vec2 sheet=1./vec2(${plan.sheet.map(f)});
    float detail=log2(max(1.,.6*sqrt(max(dot(dx,dx),dot(dy,dy)))*exp2(wide)));
    float high=textureLod(floorMap,low*sheet,0.).r*${f(255 * plan.rise)}+${f(plan.low)};
    counts*=1.-smoothstep(.1,.22,abs(p.y-high));
    if(counts<=0.) return vec3(0.,1.,0.);
    float root=textureLod(floorMap,at*sheet,detail).r;
    float about=textureLod(floorMap,at*sheet,max(wide,detail)).r;
    return vec3(root*root,clamp((root*root+.02)/(about*about+.02),.3,1.15),counts);
  }
`
// For a finish that has no room for one more picture, as the paving of the city.
export const noFloorGLSL = `
  vec3 floorLight(vec3 p,vec3 n,vec4 run){return vec3(0.,1.,0.);}
`
