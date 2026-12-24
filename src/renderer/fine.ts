import * as T from 'three'
import { arrive } from '../arrive.ts'

// The light of the walk, traced ahead on the surfaces themselves. The walking sun never
// moves, so all that follows from it can be known beforehand: its shadows with their true
// soft edges, the light of the sky, and what the sunlit things around send back.
//
// Space is cut in cubes. Each holds, for each of the six ways a face can look, at most one
// tile of 8 x 8 spots. The outermost row of a tile lies on the first of the next, so the
// card blends within one tile and no shape needs texture coordinates. One picture holds the
// index of the cubes and, below it, the tiles: the root of the light in red, green and blue,
// and the share of the sun in alpha. Where the edge of a shadow crosses a tile, the sun is
// stored again four times finer. Those tiles come first, four to a block of 32 x 32, one in
// each channel.
export type FinePlace = {
  lo: number[]
  step: number
  dims: number[]
  width: number
  height: number
  first: number
  top: number
  edges: number
  fine: number
  ways: number
}
// A study until the whole fair is traced: ?fine=NAME reads public/light/fine/NAME.
export const fineName =
  typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('fine')
let place: FinePlace | undefined
export const fineUniforms = { fineMap: { value: null as T.Texture | null } }
// The sun in the air, kept only where something close by cuts it off: under a roof's edge,
// between leaves, beside a wall. Open air holds nothing here, so no veil lies over the view.
export type FineAir = { lo: number[]; size: number[]; dims: number[] }
export let sunlitAir: (FineAir & { map: T.Data3DTexture }) | undefined
export async function loadFine() {
  if (!fineName) return
  const at = './light/fine/' + fineName
  const [plan, light, box, air] = await Promise.all(
    ['.json', '.bin', '-air.json', '.air'].map((end) => arrive(at + end)),
  )
  if (!plan.ok || !light.ok || !box.ok || !air.ok || !light.body)
    throw Error('Cannot load the fine light')
  place = (await plan.json()) as FinePlace
  if (place.height > 8192) throw Error('The fine light is taller than a card can hold')
  const bytes = new Uint8Array(
    await new Response(light.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
  )
  const map = new T.DataTexture(bytes, place.width, place.height, T.RGBAFormat)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const where = (await box.json()) as FineAir
  const [w, h, d] = where.dims
  const beams = new T.Data3DTexture(new Uint8Array(await air.arrayBuffer()), w, h, d)
  beams.format = T.RedFormat
  beams.magFilter = beams.minFilter = T.LinearFilter
  beams.unpackAlignment = 1
  beams.needsUpdate = true
  sunlitAir = { ...where, map: beams }
  fineUniforms.fineMap.value = map
}

const f = (v: number) => v.toFixed(4)
export function fineGLSL() {
  if (!place) return ''
  const { lo, step, dims, width, height, first, top, edges, fine, ways } = place
  const size = dims.map((n) => n * 7 * step)
  return `
  #define FINE
  uniform highp sampler2D fineMap;
  // The mean direction of that light along the face, and where none is stored nothing.
  vec3 fineWay=vec3(0.);
  bool fineTile(vec3 p,int axis,bool ahead,out vec4 got){
    got=vec4(0.);
    fineWay=vec3(0.);
    vec3 r=(p-vec3(${lo.map(f)}))*${f(1 / (7 * step))};
    ivec3 c=ivec3(floor(r));
    int i=((c.x*${dims[1]}+c.y)*${dims[2]}+c.z)*6+axis*2+int(ahead);
    ivec3 t=ivec3(texelFetch(fineMap,ivec2(i%${width},i/${width}),0).rgb*255.+.5);
    int k=t.r+256*t.g+65536*t.b;
    if(k==0) return false;
    k--;
    r-=vec3(c);
    vec2 spot=axis==0 ? r.yz : axis==1 ? r.xz : r.xy;
    vec2 at=vec2(k%${width / 8},k/${width / 8})*8.+vec2(.5,${f(first + 0.5)})+7.*spot;
    got=textureLod(fineMap,at/vec2(${f(width)},${f(height)}),0.);
    got.rgb*=got.rgb*${f(top)};
    fineWay=textureLod(fineMap,(at+vec2(0.,${f(ways - first)}))/vec2(${f(width)},${f(height)}),0.).rgb*2.008-1.008;
    if(k<${edges}){
      ivec2 block=ivec2((k/4)%${width / 32},(k/4)/${width / 32})*32+ivec2(0,${fine});
      got.a=textureLod(fineMap,(vec2(block)+.5+28.*spot)/vec2(${f(width)},${f(height)}),0.)[k%4];
    }
    return true;
  }
  // How much more or less of it a grain or a joint gets that is turned away from its face.
  float fineRelief(vec3 grain,vec3 face){
    float ahead=dot(grain,face);
    return clamp(1.+2.667*dot(fineWay,grain-face*ahead)+.5*(ahead-1.),.2,2.);
  }
  // The light that falls on a face from all around, and the share of the sun it sees.
  // Returns how far that is known.
  float fineLight(vec3 p,vec3 n,out vec4 got){
    got=vec4(0.);
    vec3 rim=min(p-vec3(${lo.map(f)}),vec3(${lo.map((v, i) => f(v + size[i]))})-p);
    if(min(rim.x,min(rim.y,rim.z))<=0.) return 0.;
    float known=smoothstep(0.,1.5,min(rim.x,rim.z));
    vec3 a=abs(n);
    int one=a.x>a.y&&a.x>a.z ? 0 : a.y>a.z ? 1 : 2;
    // A small face may only be stored for the way it looks next to that.
    a[one]=0.;
    int two=a.x>a.y&&a.x>a.z ? 0 : a.y>a.z ? 1 : 2;
    // A shape is drawn a little simpler than it was traced, so its face can lie just beside the
    // cell that holds its light: look there too, a hand in front and a hand behind.
    for(int i=0;i<3;i++){
      vec3 q=p+n*(i==0 ? 0. : i==1 ? .08 : -.08);
      if(fineTile(q,one,n[one]>0.,got)) return known;
      if(a[two]>.35&&fineTile(q,two,n[two]>0.,got)) return known;
    }
    return 0.;
  }
`
}
