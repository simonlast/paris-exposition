import * as T from 'three'
import { closeGround } from '../ground.ts'
import { closeCity } from '../kit.ts'
import { renderStatic } from './staticBatches.ts'
import { viewTarget } from './viewTarget.ts'

// What still water mirrors. Everything round a pool is drawn once, from a point just
// above the water, into a picture that also holds how far away each thing is. Every
// pixel of the pool then follows its own mirrored ray through that picture until it
// meets something. So a pool mirrors its real trees, walls and sky at the right place
// from wherever you stand, and nothing is drawn twice while you walk.

// Pools held at once, the nearest first.
const slots = 2
const wide = 4096,
  high = 1024,
  // Each pool has a second picture without what stands at its rim. A ray that passes
  // behind an urn goes on in that one, and finds the front that the urn hides.
  rest = 512,
  // It reaches only this high, because the rim's own things stand low.
  brow = 0.61,
  // Under both lies a small map of each: how near the nearest thing is in every block.
  block = 16,
  map = high / block,
  tall = high + rest + map
// The picture runs from a little below the horizon to straight up. Its rows lie closest
// just over the horizon, where a pool looks from most places.
const lowest = -0.35,
  bend = 1.5
// Metres above the water from which the pictures are taken.
const lift = 0.3
// A mirrored ray strides over the small map, and only where something may stand in its way
// takes short steps. So it misses nothing narrow. In radians, seen from the seat.
const stride = 0.035,
  strides = 90,
  short = 16,
  // Texels by which the small map looks past the edge of each block.
  beyond = 12
// Things lower than this over the seat's own water are its rim, and no ray meets them.
const kerb = 0.1
// What stands in the middle of a basin, such as a pillar, is met from here up. It must
// touch its own mirror image.
const foot = 0.03
const near = 0.04,
  far = 3000,
  side = 1536,
  // On the way there a side is drawn in quarters, one at a time, so that no frame waits long.
  quarters = 4
// Views that make up the two pictures: round and up, then round again.
const sides = 9
// Metres from which a pool is made ready, and at which it lets go of its place.
const call = 38

// `pillar`: something stands in the middle of the water. One point cannot see it all
// round, so such a pool takes its second picture from across it.
export type Water = { box: T.Box3; spot: T.Vector3; area: number; pillar: boolean }
const waters: Water[] = []
const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3()

// Tell of a piece of still water, in world space. It is drawn by a material that asks
// `poolAround` below.
export function addWater(shape: T.BufferGeometry, place: T.Matrix4, pillar = false) {
  const p = shape.attributes.position,
    { index } = shape
  const at = (v: T.Vector3, k: number) =>
    v.fromBufferAttribute(p, index ? index.getX(k) : k).applyMatrix4(place)
  const box = new T.Box3(),
    spots: { at: T.Vector3; area: number }[] = []
  let area = 0
  for (let k = 0; k < (index ?? p).count; k += 3) {
    at(a, k)
    at(b, k + 1)
    at(c, k + 2)
    for (const v of [a, b, c]) box.expandByPoint(v)
    const size = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2
    area += size
    // Points spread over the sheet, to choose the one to look round from.
    for (const [u, v] of [
      [1 / 3, 1 / 3],
      [0.15, 0.15],
      [0.7, 0.15],
      [0.15, 0.7],
    ])
      spots.push({
        at: a
          .clone()
          .multiplyScalar(1 - u - v)
          .addScaledVector(b, u)
          .addScaledVector(c, v),
        area: size,
      })
  }
  if (!area) return
  // A quarter of the way out from the middle, because a fountain often stands there. From a
  // pillar well away, or its foot lies below the edge of the picture.
  const aim = box.getCenter(new T.Vector3())
  const out = pillar ? 0.27 : 0.17
  aim.x += (box.max.x - box.min.x) * out
  aim.z += (box.max.z - box.min.z) * out
  const off = ({ at, area }: (typeof spots)[0]) => at.distanceTo(aim) - 0.2 * Math.sqrt(area)
  const { at: spot } = spots.reduce((best, s) => (off(s) < off(best) ? s : best))
  waters.push({ box, spot, area, pillar })
}

// Sheets that touch, or stand over each other in one fountain, share a picture.
function pools() {
  const found: Water[] = []
  for (const w of [...waters].sort((p, q) => q.area - p.area)) {
    const grown = w.box.clone().expandByVector(new T.Vector3(1, 1.4, 1))
    const pool = found.find((f) => {
      const both = f.box.clone().union(w.box).getSize(a)
      return f.box.intersectsBox(grown) && Math.max(both.x, both.z) < 22
    })
    if (pool) pool.box.union(w.box)
    else found.push({ ...w, box: w.box.clone(), spot: w.spot.clone() })
  }
  return found
}

const empty = () => Array.from({ length: slots }, () => new T.Vector4())
export const aroundUniforms = {
  around: { value: null as T.Texture | null },
  // Where each picture was taken from, and how far it has faded in.
  aroundFrom: { value: empty() },
  // The seat across the pillar that stands in this pool, and 1 where there is one.
  aroundAcross: { value: empty() },
  // The middle and half size of the pool that it serves.
  aroundOver: { value: empty() },
  // Its lowest and highest level, and how far out it is all water: the square of a part of
  // the half size, or 0 for a pool of an odd shape.
  aroundLevel: { value: Array.from({ length: slots }, () => new T.Vector3(1e4, -1e4, 0)) },
}

const f = (x: number) => x.toFixed(5)
// Between a direction and its place in the picture, both ways.
const chart = `
  vec2 aroundPlace(vec3 d,float top){
    float rise=(asin(clamp(d.y,-1.,1.))-(${f(lowest)}))/(top-(${f(lowest)}));
    return vec2(atan(d.x,-d.z)*${f(1 / (2 * Math.PI))}+.5,pow(clamp(rise,0.,1.),${f(1 / bend)}));
  }`
const zenith = Math.PI / 2

// `poolAround(at, ray, seen)` gives in `seen` the light that comes back along the ray, and
// returns how far that picture has faded in: 0 where there is none. `at` lies on the
// water, `ray` is of length 1 and points up.
export const aroundGLSL = `
  uniform sampler2D around;uniform vec4 aroundFrom[${slots}];uniform vec4 aroundAcross[${slots}];uniform vec4 aroundOver[${slots}];uniform vec3 aroundLevel[${slots}];
  ${chart}
  // The layer is 0 for the whole picture and 1 for the one without the rim.
  float aroundFar(vec3 d,int slot,int layer){
    int rows=layer==0?${high}:${rest};
    ivec2 k=ivec2(aroundPlace(d,layer==0?${f(zenith)}:${f(brow)})*vec2(${wide}.,float(rows)));
    return texelFetch(around,ivec2(k.x%${wide},clamp(k.y,0,rows-1)+slot*${tall}+layer*${high}),0).a;
  }
  vec3 aroundLight(vec3 d,int slot,int layer){
    float rows=layer==0?${high}.:${rest}.;
    vec2 p=aroundPlace(d,layer==0?${f(zenith)}:${f(brow)});
    // Four looks close together, as even still water softens what it mirrors.
    vec3 sum=vec3(0.);
    for(int k=0;k<4;k++){
      vec2 o=vec2(k<2?-.8:.8,k==0||k==3?-.8:.8)*mat2(.89,.45,-.45,.89);
      float y=(clamp(p.y*rows+o.y,.5,rows-.5)+float(slot*${tall}+layer*${high}))/${slots * tall}.;
      sum+=textureLod(around,vec2(p.x+o.x/${wide}.,y),0.).rgb;
    }
    return .25*sum;
  }
  // Whether a point is still in front of everything. The water itself and its leaves lie
  // in the picture too, but no ray meets them.
  bool aroundMiddle(vec3 q,int slot,int layer){
    vec2 seat=layer==1&&aroundAcross[slot].w>0.?aroundAcross[slot].xz:aroundFrom[slot].xz;
    vec2 p=(q.xz+seat-aroundOver[slot].xy)/aroundOver[slot].zw;
    return dot(p,p)<aroundLevel[slot].z;
  }
  bool aroundClear(vec3 q,float l,float s,float least,int slot,int layer){
    if(l<s||q.y/l<${f(Math.sin(lowest + 0.01))}) return true;
    if(aroundMiddle(q*s/l,slot,layer)) least-=${f(kerb - foot)};
    return q.y*s/l<least;
  }
  // Where the ray stops being clear, between a clear point and one that is not.
  float aroundCross(vec3 from,vec3 ray,float lo,float hi,int slot,int layer,float least){
    for(int k=0;k<8;k++){
      float m=.5*(lo+hi); vec3 q=from+ray*m; float l=length(q);
      if(aroundClear(q,l,aroundFar(q/l,slot,layer),least,slot,layer)) lo=m; else hi=m;
    }
    return hi;
  }
  // Nothing in this direction, nor close to it, stands nearer than this.
  float aroundNear(vec3 d,int slot,int layer){
    ivec2 k=ivec2(aroundPlace(d,layer==0?${f(zenith)}:${f(brow)})*vec2(${wide / block}.,layer==0?${high / block}.:${rest / block}.));
    k.x=k.x%${wide / block}+layer*${wide / block};
    return texelFetch(around,ivec2(k.x,min(k.y,layer==0?${high / block - 1}:${rest / block - 1})+slot*${tall}+${high + rest}),0).r;
  }
  float poolAround(vec3 at,vec3 ray,out vec3 seen){
    seen=vec3(0.);
    int slot=-1;
    for(int i=0;i<${slots};i++){
      vec2 off=abs(at.xz-aroundOver[i].xy)-aroundOver[i].zw;
      if(slot<0&&aroundFrom[i].w>0.&&max(off.x,off.y)<.3&&at.y>aroundLevel[i].x&&at.y<aroundLevel[i].y) slot=i;
    }
    if(slot<0) return 0.;
    bool pair=aroundAcross[slot].w>0.,blocked=false,met=false;
    vec3 from=at-aroundFrom[slot].xyz,look=ray,first=ray;
    float off=length(from); int layer=0; bool found=false;
    // A ray that a pillar in the water hides is followed again from across it.
    for(int pass=0;pass<2;pass++){
      if(pass==1){
        if(!blocked) break;
        first=look; found=met;
        from=at-aroundAcross[slot].xyz;
      }
      // Some basins are drawn as a window at the rim, with the water lower down.
      float floorAt=max(from.y,${f(-lift)})+${f(kerb)};
      off=length(from);
      float sweep=acos(clamp(dot(from,ray)/off,-1.,1.)),before=0.,gone=off;
      // Even strides as seen from where the picture was taken.
      float turns=clamp(ceil(sweep/${f(stride)}),8.,${strides}.);
      look=ray; layer=pass; met=false;
      bool hidden=false;
      for(int i=1;i<${strides}&&!met;i++){
        if(float(i)>=turns) break;
        float last=sweep*(float(i)-1.)/turns,turned=sweep*float(i)/turns;
        float mid=.5*(last+turned),end=off*sin(turned)/max(1e-4,sin(sweep-turned)),reach=length(from+ray*end);
        vec3 aim=normalize(from+ray*(off*sin(mid)/max(1e-4,sin(sweep-mid))));
        if(max(gone,reach)<aroundNear(aim,slot,layer)){ hidden=false; before=end; gone=reach; continue; }
        for(int j=1;j<=${short}&&!met;j++){
          float a=mix(last,turned,float(j)/${short}.),t=off*sin(a)/max(1e-4,sin(sweep-a));
          vec3 q=from+ray*t; float l=length(q);
          // At most twice: in the whole picture, then in the one without the rim.
          for(int k=0;k<2;k++){
            // Above the second picture nothing is known.
            if(pass==1&&q.y/l>${f(Math.sin(brow - 0.03))}){ hidden=true; break; }
            if(aroundClear(q,l,aroundFar(q/l,slot,layer),floorAt,slot,layer)){ hidden=false; break; }
            if(hidden) break;
            vec3 h=from+ray*aroundCross(from,ray,before,t,slot,layer,floorAt);
            float far=length(h),s=aroundFar(h/far,slot,layer);
            if(far-s<.02+.012*far){ met=true; look=h/far; break; }
            if(pair&&pass==0&&s<9.&&aroundMiddle(h/far*s,slot,layer)) blocked=true;
            // It passes behind something. Close to the rim the second picture knows what is
            // there. Farther off the ray goes on, unseen, until it comes out again.
            if(pair||layer==1||s>9.||h.y/far>${f(Math.sin(brow - 0.03))}){ hidden=true; break; }
            layer=1;
          }
          before=t;
        }
        gone=reach;
      }
    }
    if(blocked&&!met){ from=at-aroundFrom[slot].xyz; off=length(from); look=first; layer=0; met=found; }
    // Farther off than the last step the ray turns so little that it closes in by itself.
    if(!met&&ray.y>${f(Math.sin(brow - 0.03))}) layer=0;
    if(!met) for(int k=0;k<4;k++){
      float s=max(aroundFar(look,slot,layer),off+.01),b=dot(from,ray);
      look=normalize(from+ray*(sqrt(max(0.,b*b-off*off+s*s))-b));
    }
    seen=aroundLight(look,slot,layer);
    return aroundFrom[slot].w;
  }`

// Copies one side into the round picture, with distances.
const sheet = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    name: 'round picture',
    depthTest: false,
    depthWrite: false,
    uniforms: {
      picture: { value: null },
      depth: { value: null },
      clip: { value: new T.Matrix4() },
      ahead: { value: new T.Vector3() },
      top: { value: 0 },
      start: { value: near },
      outer: { value: 0 },
    },
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D picture,depth;uniform mat4 clip;uniform vec3 ahead;uniform float top,start,outer;varying vec2 st;
    void main(){
      float turn=(st.x-.5)*${f(2 * Math.PI)},crown=outer>.5?${f(brow)}:${f(zenith)},rise=${f(lowest)}+(crown-(${f(lowest)}))*pow(st.y,${f(bend)});
      vec3 d=vec3(sin(turn)*cos(rise),sin(rise),-cos(turn)*cos(rise));
      vec4 q=clip*vec4(d,1.);
      vec2 p=q.xy/q.w*.5+.5;
      if(q.w<=0.||p!=clamp(p,0.,1.)) discard;
      vec4 c=textureLod(picture,p,0.);
      float deep=textureLod(depth,p,0.).r;
      float along=max(1e-4,dot(d,ahead));
      bool up=d.y>max(abs(d.x),abs(d.z));
      if(up!=(top>.5)||(!up&&along<max(abs(d.x),abs(d.z))-1e-5)) discard;
      float away=deep>.999999?60000.:start*${f(far)}/(${f(far)}-deep*(${f(far)}-start))/along;
      gl_FragColor=vec4(min(max(c.rgb,vec3(0.)),vec3(400.)),min(away,60000.));
    }`,
  }),
)
sheet.frustumCulled = false

// Works out the small map from the two pictures above it, and copies it under them.
const survey = new T.ShaderMaterial({
  name: 'round picture in blocks',
  depthTest: false,
  depthWrite: false,
  uniforms: {
    picture: { value: null },
    slot: { value: 0 },
    copy: { value: 0 },
    // The middle of the pool from the seat, its half size, and how far out it is all water.
    middle: { value: [new T.Vector4(), new T.Vector4()] },
    open: { value: 0 },
  },
  vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D picture;uniform int slot,copy;uniform vec4 middle[2];uniform float open;
    void main(){
      ivec2 k=ivec2(gl_FragCoord.xy);
      if(copy==1){ gl_FragColor=texelFetch(picture,ivec2(k.x,k.y%${tall}-${high + rest}),0); return; }
      int layer=k.x/${wide / block},rows=layer==0?${high}:${rest};
      ivec2 first=ivec2(k.x%${wide / block},k.y)*${block}-${beyond};
      float least=60000.,crown=layer==0?${f(zenith)}:${f(brow)};
      if(k.y*${block}<rows) for(int j=0;j<${block + 2 * beyond};j++){
        int y=first.y+j; if(y<0||y>=rows) continue;
        float rise=${f(lowest)}+(crown-(${f(lowest)}))*pow((float(y)+.5)/float(rows),${f(bend)});
        if(rise<${f(lowest)}+.01) continue;
        for(int i=0;i<${block + 2 * beyond};i++){
          float s=texelFetch(picture,ivec2((first.x+i+${wide})%${wide},y+slot*${tall}+layer*${high}),0).a;
          if(s>=least||sin(rise)*s<${f(foot - lift)}) continue;
          float turn=(float(first.x+i)+.5)*${f((2 * Math.PI) / wide)}-${f(Math.PI)};
          vec2 p=(s*cos(rise)*vec2(sin(turn),-cos(turn))-(layer==0?middle[0].xy:middle[1].xy))/middle[0].zw;
          if(sin(rise)*s>=${f(kerb - lift)}||dot(p,p)<open) least=s;
        }
      }
      gl_FragColor=vec4(least);
    }`,
})

// All of the fair counts as in view, at the detail that an eye with an open lens needs.
const everywhere = new T.Frustum()
{
  const lens = new T.PerspectiveCamera(55, 1, 0.1, 10)
  everywhere.setFromProjectionMatrix(lens.projectionMatrix)
  for (const plane of everywhere.planes) plane.constant = 1e6
}

export type AroundUpdate = {
  renderer: T.WebGLRenderer
  scene: T.Scene
  eye: T.PerspectiveCamera
  frustum: T.Frustum
  /** Changes with the sun. */
  light: string
  /** Draw at once whatever this view needs, as for a photograph. */
  still: boolean
  /** Other work is still under way. Begin nothing new. */
  busy: boolean
  /** Puts out all plants, seen from this point. */
  plant: (eye: T.Vector3, frustum: T.Frustum) => void
}
export function poolPictures(scene: T.Scene) {
  scene.updateMatrixWorld()
  scene.traverse((o) => {
    if (o instanceof T.Mesh && o.name === 'Still water') addWater(o.geometry, o.matrixWorld)
  })
  const all = pools()
  const cameras = Array.from({ length: 5 }, () => {
    const lens = new T.PerspectiveCamera(90, 1, near, far)
    lens.rotation.order = 'YXZ'
    // As fine as the eye sees it. Leaves by the water are mirrored one by one.
    for (const layer of [1, 2, closeGround, closeCity]) lens.layers.enable(layer)
    return lens
  })
  let store: T.WebGLRenderTarget | undefined, flat: T.WebGLRenderTarget | undefined
  const held: ({ pool: Water; light: string; sides: number; part: number } | undefined)[] =
    Array(slots).fill(undefined)
  const seat = new T.Vector3()
  let frame = 0
  const distance = (pool: Water, eye: T.Vector3) => pool.box.distanceToPoint(eye)

  function drop() {
    flat?.depthTexture?.dispose()
    flat?.dispose()
    flat = undefined
  }

  function drawSide(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    slot: number,
    plant: AroundUpdate['plant'],
    whole: boolean,
  ) {
    const own = held[slot]!,
      turn = own.sides,
      part = own.part,
      size = whole ? side : side / 2,
      k = turn % 5,
      outer = turn > 4
    seat.copy(own.pool.spot)
    seat.y += lift
    const from = aroundUniforms.aroundFrom.value[slot],
      over = aroundUniforms.aroundOver.value[slot]
    const { box } = own.pool
    from.set(seat.x, seat.y, seat.z, 0)
    over.set(
      (box.min.x + box.max.x) / 2,
      (box.min.z + box.max.z) / 2,
      (box.max.x - box.min.x) / 2,
      (box.max.z - box.min.z) / 2,
    )
    // A side begun in quarters is drawn again when it is wanted whole.
    own.part = whole ? 0 : (part + 1) % quarters
    if (!own.part) own.sides++
    const brim = own.pool.area > 0.75 * 4 * over.z * over.w
    aroundUniforms.aroundLevel.value[slot].set(box.min.y - 0.4, box.max.y + 0.4, brim ? 0.72 : 0)
    const { pillar } = own.pool
    const across = aroundUniforms.aroundAcross.value[slot].set(0, 0, 0, 0)
    if (pillar) across.set(2 * over.x - seat.x, seat.y, 2 * over.y - seat.z, 1)
    if (pillar && outer) seat.set(across.x, seat.y, across.z)
    plant(seat, everywhere)
    if (flat && flat.width !== size) drop()
    flat ??= new T.WebGLRenderTarget(size, size, {
      ...viewTarget,
      depthTexture: new T.DepthTexture(size, size, T.FloatType),
      resolveDepthBuffer: true,
    })
    store ??= new T.WebGLRenderTarget(wide, tall * slots, {
      type: T.HalfFloatType,
      depthBuffer: false,
      wrapS: T.RepeatWrapping,
      generateMipmaps: false,
    })
    const lens = cameras[k]
    lens.position.copy(seat)
    lens.rotation.set(k === 4 ? Math.PI / 2 : 0, k === 4 ? 0 : (-k * Math.PI) / 2, 0)
    if (lens.coordinateSystem !== renderer.coordinateSystem) {
      lens.coordinateSystem = renderer.coordinateSystem
      lens.updateProjectionMatrix()
    }
    // Begin beyond whatever stands within three metres of the water.
    const edge = [seat.z - box.min.z, box.max.x - seat.x, box.max.z - seat.z, seat.x - box.min.x][k]
    const start = outer && !pillar ? Math.max(1, edge) + 2.9 : near
    lens.near = start
    if (whole) lens.clearViewOffset()
    else lens.setViewOffset(side, side, (part % 2) * size, (part >> 1) * size, size, size)
    lens.updateProjectionMatrix()
    lens.updateMatrixWorld()
    const clears = renderer.autoClear
    renderer.setRenderTarget(flat)
    renderStatic(renderer, scene, lens)
    const { uniforms } = sheet.material
    uniforms.picture.value = flat.texture
    uniforms.depth.value = flat.depthTexture
    uniforms.top.value = k === 4 ? 1 : 0
    uniforms.start.value = start
    uniforms.outer.value = outer ? 1 : 0
    lens.getWorldDirection(uniforms.ahead.value)
    // Directions only, so the eye's own place drops out.
    uniforms.clip.value
      .copy(lens.matrixWorldInverse)
      .setPosition(0, 0, 0)
      .premultiply(lens.projectionMatrix)
    store.viewport.set(0, slot * tall + (outer ? high : 0), wide, outer ? rest : high)
    store.scissor.copy(store.viewport)
    store.scissorTest = true
    aroundUniforms.around.value = null
    renderer.autoClear = false
    renderer.setRenderTarget(store)
    renderer.render(sheet, lens)
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    aroundUniforms.around.value = store.texture
    if (!own.part && own.sides === sides) drawMap(renderer, slot)
  }

  function drawMap(renderer: T.WebGLRenderer, slot: number) {
    const small = new T.WebGLRenderTarget((2 * wide) / block, map, {
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
    const quad = new T.Mesh(sheet.geometry, survey)
    quad.frustumCulled = false
    const clears = renderer.autoClear
    renderer.autoClear = false
    survey.uniforms.picture.value = store!.texture
    survey.uniforms.slot.value = slot
    survey.uniforms.copy.value = 0
    const over = aroundUniforms.aroundOver.value[slot],
      from = aroundUniforms.aroundFrom.value[slot]
    const across = aroundUniforms.aroundAcross.value[slot]
    ;[from, across.w ? across : from].forEach((seat, i) =>
      survey.uniforms.middle.value[i].set(over.x - seat.x, over.y - seat.z, over.z, over.w),
    )
    survey.uniforms.open.value = aroundUniforms.aroundLevel.value[slot].z
    renderer.setRenderTarget(small)
    renderer.render(quad, cameras[0])
    survey.uniforms.picture.value = small.texture
    survey.uniforms.copy.value = 1
    store!.viewport.set(0, slot * tall + high + rest, small.width, map)
    store!.scissor.copy(store!.viewport)
    renderer.setRenderTarget(store!)
    renderer.render(quad, cameras[0])
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    survey.uniforms.picture.value = null
    small.dispose()
  }

  return {
    pools: all,
    /** Something new stands in the fair. Take every picture again. */
    renew() {
      for (const own of held) if (own) own.light = ''
    },
    // Returns whether a pool near the eye still waits for its picture.
    step({ renderer, scene, eye, frustum, light, still, busy, plant }: AroundUpdate) {
      frame++
      const from = eye.position
      const wanted = all
        .map((pool) => ({ pool, away: distance(pool, from) }))
        .filter(
          ({ pool, away }) => away < (still ? 90 : call) && (!still || frustum.intersectsBox(pool.box)),
        )
        .sort((p, q) => p.away - q.away)
        .slice(0, slots)
      if (busy && !still) return wanted.length > 0
      let fading = false
      for (const { pool, away } of wanted) {
        let slot = held.findIndex((own) => own?.pool === pool)
        if (slot < 0) {
          // Take an empty place, or that of the farthest pool nobody wants. A pool gives way
          // only to one that is clearly nearer, so two never trade places at every step.
          slot = held.findIndex((own) => !own)
          if (slot < 0) {
            const others = held
              .map((own, i) => ({ i, away: distance(own!.pool, from), pool: own!.pool }))
              .filter((o) => !wanted.some((w) => w.pool === o.pool))
              .sort((p, q) => q.away - p.away)
            if (!others.length || (!still && others[0].away < away + 3)) continue
            slot = others[0].i
          }
          held[slot] = { pool, light, sides: 0, part: 0 }
        }
        const own = held[slot]!
        if (own.light !== light) {
          own.light = light
          own.sides = own.part = 0
        }
        const shown = aroundUniforms.aroundFrom.value[slot]
        if (own.sides === sides) {
          if (shown.w < 1) {
            shown.w = still ? 1 : Math.min(1, shown.w + 0.05)
            fading ||= shown.w < 1
          }
          continue
        }
        if (still) {
          while (own.sides < sides) drawSide(renderer, scene, slot, plant, true)
          shown.w = 1
        } else {
          if (frame % 2 === 0) drawSide(renderer, scene, slot, plant, false)
          return true
        }
      }
      // The side view is large. Nobody needs it once every picture is whole.
      if (flat && held.every((own) => !own || own.sides === sides)) drop()
      return fading
    },
  }
}
