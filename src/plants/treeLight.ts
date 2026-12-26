import * as T from 'three'
import { treeDepth, treeScale, type Planting } from './foliage.ts'

// World-space sky visibility at a ground receiver. Store only the trees and
// planters affecting each 8 m tile. One lookup on open paving, no pass or draw.
type Pot = { x: number; z: number; radius: number }
export function treeLight(
  bank: T.MeshStandardMaterial,
  border: T.MeshStandardMaterial,
  trees: Planting[],
  pots: Pot[],
) {
  // The ground scatters leaf litter below the crowns.
  bank.userData.trees = trees
  const width = 160,
    cell = 8
  const header = width * width
  const groups = new Map<number, number[]>()
  const entries: number[] = []
  function add(x: number, z: number, r: number, h: number) {
    const extent = Math.max(2, 1.18 * h)
    const index = header + entries.length / 4
    entries.push(x, z, r, h)
    for (let j = Math.floor((z - extent + 384) / cell); j <= Math.floor((z + extent + 384) / cell); j++)
      for (
        let i = Math.floor((x - extent + 768) / cell);
        i <= Math.floor((x + extent + 768) / cell);
        i++
      ) {
        // The park trees reach past the table.
        if (i < 0 || j < 0 || i >= width || j >= width) continue
        const key = j * width + i
        if (!groups.has(key)) groups.set(key, [])
        groups.get(key)!.push(index)
      }
  }
  // The flared foot of the bole at ground level.
  for (const { x, z, width, height, angle } of trees)
    add(x, z, 0.46 * treeScale(height) * width * Math.sqrt(treeDepth(angle)), height)
  for (const { x, z, radius } of pots) add(x, z, radius, 0)
  // One texel per canopy, four references per list entry.
  const lists: number[] = []
  const info = new Float32Array(4 * header)
  for (const [id, refs] of groups) {
    info[id * 4] = header + (entries.length + lists.length) / 4
    info[id * 4 + 1] = refs.length
    lists.push(...refs)
    while (lists.length % 4) lists.push(0)
  }
  const rows = Math.ceil((info.length + entries.length + lists.length) / (4 * width))
  const data = new Float32Array(4 * width * rows)
  data.set(info)
  data.set(entries, info.length)
  data.set(lists, info.length + entries.length)
  const field = new T.DataTexture(data, width, rows, T.RGBAFormat, T.FloatType)
  field.needsUpdate = true
  shaded(bank, field, 0.015)
  // Kerbs and the verges behind them stand up to 12 cm high.
  shaded(border, field, 0.13)
}
function shaded(ground: T.MeshStandardMaterial, field: T.DataTexture, high: number) {
  const compile = ground.onBeforeCompile
  const key = ground.customProgramCacheKey()
  ground.customProgramCacheKey = () => key + '-grove'
  ground.onBeforeCompile = (s, renderer) => {
    compile.call(ground, s, renderer)
    s.uniforms.groveLight = { value: field }
    s.fragmentShader =
      `
    uniform highp sampler2D groveLight;
    vec4 recordAt(int i){return texelFetch(groveLight,ivec2(i%160,i/160),0);}
    // Approximate the cosine-weighted angular width and elevation.
    // A finite upright can occlude at most half of the upper hemisphere.
    float upright(float d,float r,float h){
      float span=asin(min(1.,r/max(d,.00001)))*.31831;
      return span*h*h/(h*h+max(0.,d*d-r*r));
    }
    float skyVisibility(vec2 p){
     ivec2 cell=ivec2(floor((p+vec2(768.,384.))*.125));
     if(any(lessThan(cell,ivec2(0)))||any(greaterThanEqual(cell,ivec2(160))))return 1.;
     vec2 list=texelFetch(groveLight,cell,0).xy;
     float light=1.;
     for(int j=0;j<int(list.y);j+=4){
      vec4 refs=recordAt(int(list.x)+j/4);
      for(int k=0;k<4;k++){
       if(refs[k]<1.)break;
       vec4 site=recordAt(int(refs[k]));
       float h=site.w, r=site.z;
       vec2 offset=site.xy-p;
       float d2=dot(offset,offset);
       float extent=max(2.,1.18*h);
       if(d2>=extent*extent)continue;
       // The projected solid angle of a porous spherical crown.
       float q=h*h*.36;
       float crown=.125*pow(q/(q+d2+.0001),1.5);
       float d=sqrt(d2);
       float occlusion=h>0.?upright(d,.47*r,.24*h):upright(d,r,.51);
       // The short, broader foot and tall narrower stem overlap.
       if(h>0. && d<2.*r)occlusion=max(occlusion,upright(d,r,.021*h));
       light*=1.-mix(crown,1.,occlusion)*(1.-smoothstep(.59,1.,d/extent));
      }
     }
     return light;
    }
   ` +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
   #include <aomap_fragment>
   if(abs(surfacePoint.y)<${high.toFixed(3)}){
    float visibleSky=skyVisibility(surfacePoint.xz);
    // Light that was traced ahead has met the trees already.
    #ifdef FINE_READ
      visibleSky=mix(visibleSky,1.,fineKnown);
    #endif
    reflectedLight.indirectDiffuse*=visibleSky;
    reflectedLight.indirectSpecular*=visibleSky;
   }`,
      )
  }
}
