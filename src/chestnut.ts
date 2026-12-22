import * as T from 'three'
import type { Planting } from './foliage.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import { woodGeometry, type Tree } from './treeMesh.ts'

// Horse chestnuts with every leaf modelled, grown by
// tools/plants/chestnut.mjs. Leaves are opaque, so the front of a crown hides
// the rest at no cost, and no cutout or coverage mask is involved.
// Distance is stochastic simplification (Cook et al. 2007): leaves come in an
// order whose every prefix covers the crown. A tree draws the first share and
// enlarges it to keep the area of the whole.
export type Chestnut = { tree: Tree; leaves: DataView; count: number }

export function readChestnuts(buffer: ArrayBuffer): Chestnut[] {
  const head = new Uint32Array(buffer)
  const words = new Float32Array(buffer)
  let i = 1
  const out = Array.from({ length: head[0] }, () => {
    const n = head[i], count = head[i + 1], radius = words[i + 2], base = words[i + 3], middle = words[i + 4]
    i += 5
    const nodes = words.subarray(i, (i += 6 * n))
    const leaves = new DataView(buffer, 4 * i, 20 * count)
    i += 5 * count
    return { tree: { nodes, shoots: [], boughs: [], radius, base, middle }, leaves, count }
  })
  if (i !== words.length) throw Error('Invalid chestnut file')
  return out
}
export async function loadChestnuts() {
  const response = await fetch(new URL('./chestnut.bin', import.meta.url).href)
  if (!response.ok || !response.body) throw Error('Cannot load the chestnuts')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return readChestnuts(await new Response(stream).arrayBuffer())
}

type Shape = { position: number[]; normal: number[]; rib: number[]; index: number[] }
// Palmate leaf in its own plane: y leaves the stalk, z faces the sky. Its
// tips span one unit. Leaflets are widest beyond the middle.
const fingers: [number, number][] = [[0, 0.64], [0.56, 0.58], [-0.56, 0.58], [1.16, 0.46], [-1.16, 0.46], [1.95, 0.3], [-1.95, 0.3]]
function leafShape(kind: 'folded' | 'star' | 'fan' | 'chip'): Shape {
  const s: Shape = { position: [], normal: [], rib: [], index: [] }
  const put = (x: number, y: number, z: number, nx: number, ny: number, rib: number) => {
    s.position.push(x, y, z)
    const l = Math.hypot(nx, ny, 1)
    s.normal.push(nx / l, ny / l, 1 / l)
    s.rib.push(rib)
    return s.rib.length - 1
  }
  if (kind === 'chip') {
    // Two triangles, folded along the middle.
    const a = put(0, -0.3, 0, 0, -0.2, 0.5), b = put(0.4, 0.12, -0.05, 0.45, 0, 0.5), c = put(0, 0.62, -0.16, 0, 0.5, 0.5), d = put(-0.4, 0.12, -0.05, -0.45, 0, 0.5)
    s.index.push(a, b, c, a, c, d)
  } else
    for (const [i, [a, length]] of fingers.entries()) {
      if (kind === 'star' && i > 4) break
      if (kind === 'fan' && i > 2) break
      const turn = kind === 'fan' ? a * 2.4 : kind === 'star' ? a * 1.3 : a
      const [x, y] = [Math.sin(turn), Math.cos(turn)]
      const half = length * (kind === 'fan' ? 0.36 : kind === 'star' ? 0.3 : 0.22)
      const drop = 0.24 * length
      const hang = 0.42
      if (kind === 'folded') {
        const at = 0.64 * length
        const root = put(0, 0, 0, 0, 0, 0)
        const right = put(x * at + y * half, y * at - x * half, -0.35 * drop, y * 0.42 + x * hang * 0.5, -x * 0.42 + y * hang * 0.5, 1)
        const tip = put(x * length, y * length, -drop, x * hang, y * hang, 0)
        const left = put(x * at - y * half, y * at + x * half, -0.35 * drop, -y * 0.42 + x * hang * 0.5, x * 0.42 + y * hang * 0.5, 1)
        s.index.push(root, right, tip, root, tip, left)
      } else {
        const root = put(0, 0, 0, 0, 0, 0.3)
        const right = put(x * length * 0.6 + y * half, y * length * 0.6 - x * half, -0.4 * drop, y * 0.35 + x * hang, -x * 0.35 + y * hang, 0.7)
        const left = put(x * length - y * half * 0.35, y * length + x * half * 0.35, -drop, -y * 0.3 + x * hang, x * 0.3 + y * hang, 0.7)
        s.index.push(root, right, left)
      }
    }
  // Every shape covers the same area as the full leaf.
  let area = 0
  const p = s.position
  for (let i = 0; i < s.index.length; i += 3) {
    const [a, b, c] = [3 * s.index[i], 3 * s.index[i + 1], 3 * s.index[i + 2]]
    area += 0.5 * Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]))
  }
  const fit = Math.sqrt(0.33 / area)
  s.position = p.map((v) => v * fit)
  return s
}

// One instance draws this many leaves. A handful of vertices per instance
// would leave the vertex stage half empty.
const bunch = 16
function bunchGeometry(shape: Shape) {
  const g = new T.BufferGeometry()
  const n = shape.rib.length
  const position = new Float32Array(3 * n * bunch), data = new Int8Array(4 * n * bunch), seat = new Uint8Array(4 * n * bunch)
  const index = new Uint16Array(shape.index.length * bunch)
  for (let k = 0; k < bunch; k++) {
    position.set(shape.position, 3 * n * k)
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) data[4 * (n * k + i) + c] = Math.round(127 * shape.normal[3 * i + c])
      seat[4 * (n * k + i)] = k
      seat[4 * (n * k + i) + 1] = 255 * shape.rib[i]
    }
    shape.index.forEach((v, i) => (index[shape.index.length * k + i] = v + n * k))
  }
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(data, 4, true))
  g.setAttribute('seat', new T.BufferAttribute(seat, 4))
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

const signed = (v: number) => Math.max(-1, v / 127)
// Two texels to a leaf in full precision and one in bytes would need two
// samplers. Three float texels keep it to one.
function leafTexture({ leaves, count }: Chestnut) {
  const wide = 256 * 3
  const rows = Math.ceil(count / 256)
  const data = new Float32Array(4 * wide * rows)
  for (let i = 0; i < count; i++) {
    const o = 20 * i, t = 12 * i
    for (let c = 0; c < 3; c++) {
      data[t + c] = leaves.getInt16(o + 2 * c, true) / 2000
      data[t + 4 + c] = signed(leaves.getInt8(o + 8 + c))
      data[t + 8 + c] = signed(leaves.getInt8(o + 12 + c))
    }
    data[t + 3] = leaves.getUint16(o + 6, true) / 10000
    // Sky access and tone share a word, as do the four sun depths in pairs.
    data[t + 7] = leaves.getUint8(o + 11) + leaves.getUint8(o + 15) * 256 + (leaves.getUint8(o + 16) >> 2) * 65536
    data[t + 11] = (leaves.getUint8(o + 17) >> 2) + (leaves.getUint8(o + 18) >> 2) * 64 + (leaves.getUint8(o + 19) >> 2) * 4096
  }
  const map = new T.DataTexture(data, wide, rows, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}

// The first leaves of a crown as one plain mesh, for mirrors and the sun.
function crownGeometry({ leaves, count }: Chestnut, some: number, shape: Shape, swell = 1) {
  const n = shape.rib.length
  const position = new Float32Array(3 * n * some), normal = new Int8Array(4 * n * some), leaf = new Uint8Array(4 * n * some), beam = new Uint8Array(4 * n * some)
  const index = new Uint16Array(some * shape.index.length)
  const y = new T.Vector3(), z = new T.Vector3(), x = new T.Vector3(), at = new T.Vector3(), v = new T.Vector3()
  for (let i = 0; i < some; i++) {
    const o = 20 * i
    at.set(leaves.getInt16(o, true), leaves.getInt16(o + 2, true), leaves.getInt16(o + 4, true)).divideScalar(2000)
    y.set(leaves.getInt8(o + 8), leaves.getInt8(o + 9), leaves.getInt8(o + 10)).normalize()
    z.set(leaves.getInt8(o + 12), leaves.getInt8(o + 13), leaves.getInt8(o + 14)).normalize()
    x.crossVectors(y, z)
    const size = (swell * leaves.getUint16(o + 6, true) * Math.sqrt(count / some)) / 10000
    for (let k = 0; k < n; k++) {
      const q = n * i + k
      const [a, b, c] = shape.position.slice(3 * k, 3 * k + 3)
      v.copy(at).addScaledVector(x, a * size).addScaledVector(y, b * size).addScaledVector(z, c * size)
      position.set([v.x, v.y, v.z], 3 * q)
      const [d, e, f] = shape.normal.slice(3 * k, 3 * k + 3)
      v.set(0, 0, 0).addScaledVector(x, d).addScaledVector(y, e).addScaledVector(z, f)
      normal.set([127 * v.x, 127 * v.y, 127 * v.z], 4 * q)
      leaf.set([leaves.getUint8(o + 11), 255 * shape.rib[k], 0, leaves.getUint8(o + 15)], 4 * q)
      for (let c = 0; c < 4; c++) beam[4 * q + c] = leaves.getUint8(o + 16 + c)
    }
    shape.index.forEach((w, k) => (index[shape.index.length * i + k] = w + n * i))
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setAttribute('leaf', new T.BufferAttribute(leaf, 4, true))
  g.setAttribute('beam', new T.BufferAttribute(beam, 4, true))
  g.setIndex(new T.BufferAttribute(index, 1))
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return g
}

const head = `
uniform float summerTime;
uniform vec3 solarDirection;
uniform vec4 crown;
varying vec4 vLeaf;
varying vec3 vCrown;
varying float vBeam;
#ifdef PULL
  uniform highp sampler2D blades;
  attribute vec4 seat;
  attribute float share;
#else
  attribute vec4 leaf;
  attribute vec4 beam;
#endif
`
const startNormal = `
  #ifdef PULL
    int blade=(gl_InstanceID%PULL)*${bunch}+int(seat.x+.5);
    ivec2 cellAt=ivec2((blade&255)*3,blade>>8);
    vec4 b0=texelFetch(blades,cellAt,0), b1=texelFetch(blades,cellAt+ivec2(1,0),0), b2=texelFetch(blades,cellAt+ivec2(2,0),0);
    vec3 along=normalize(b1.xyz), sky=normalize(b2.xyz);
    float rank=(float(blade)+.5)/LEAVES;
    int w1=int(b1.w), w2=int(b2.w);
    vec4 beam=vec4(w1>>16,w2&63,(w2>>6)&63,w2>>12)/63.;
    vec4 leaf=vec4(float(w1&255)/255.,seat.y/255.,rank,float((w1>>8)&255)/255.);
    mat3 frame=mat3(cross(along,sky),along,sky);
    vec3 objectNormal=frame*normal;
  #else
    vec3 objectNormal=normal;
  #endif
`
const begin = `
  mat3 place=mat3(instanceMatrix);
  vec3 stretch=vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
  vLeaf=leaf;
  #ifdef PULL
    // The last leaves of the share close one by one while the rest swell.
    float present=1.-smoothstep(share*.88,share,rank);
    if(share>=1.) present=1.;
    float size=b0.w*present*inversesqrt(min(1.,share*.95+.05*step(1.,share)));
    vec3 bud=b0.xyz;
    vec3 blade3=position*size;
    if(summerTime>0.){
      // Each blade nods on its own stalk.
      float own=rank*811.;
      float quick=smoothstep(0.,.7,summerTime);
      vec3 where=(instanceMatrix*vec4(bud,1.)).xyz;
      float gust=.25+.75*smoothstep(-.2,1.2,sin(dot(where.xz,vec2(.16,-.07))+.74*summerTime));
      float nod=quick*gust*.22*sin(4.1*summerTime+own), roll=quick*gust*.2*sin(5.3*summerTime+own*1.7);
      blade3+=vec3(0.,-blade3.z*nod,blade3.y*nod+blade3.x*roll);
    }
    vec3 transformed=bud+frame*blade3;
    vLeaf.z=share;
  #else
    vec3 transformed=position;
  #endif
  vec3 fromCentre=transformed-vec3(0.,crown.x-.35*crown.y,0.);
  vCrown=normalize(normalMatrix*(place*(fromCentre/stretch)));
  // The crown was lit from four sides when it was baked. Blend the two
  // that enclose the sun in the frame of this tree.
  vec3 ray=solarDirection*place;
  vec2 side=normalize(ray.xz);
  vec4 near4=max(vec4(0.),vec4(side.x,side.y,-side.x,-side.y));
  near4*=near4;
  vBeam=dot(beam,near4);
  if(summerTime>0.){
    // Boughs swing slowly, further towards their ends.
    vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
    float phase=dot(world.xz,vec2(.16,-.07))+.74*summerTime;
    float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
    float limb=.2+.8*smoothstep(1.,4.5,length(transformed.xz));
    vec3 drift=smoothstep(0.,.7,summerTime)*limb*gust*vec3(-.93,.2*sin(phase*2.1),.36)*(.045+.02*sin(phase*2.7+world.y*.6));
    transformed+=(drift*place)/stretch;
  }
`
const paint = `
  // Dark, slightly blue upper face. Young leaves at the tips are lighter and
  // the rib is pale.
  float age=vLeaf.w-.5;
  float outer=smoothstep(.3,.95,vLeaf.x);
  vec3 old=vec3(.036,.068,.027), young=vec3(.078,.122,.032);
  diffuseColor.rgb=mix(old,young,clamp(.18+.75*age+.3*outer,0.,1.));
  diffuseColor.rgb*=1.+.35*smoothstep(.16,0.,vLeaf.y)*RIB;
  if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.115,.062),.55);
`
const bend = `
  // A mass of leaves too small to see reflects like the crown they form.
  normal=normalize(mix(normal,normalize(vCrown),ROUND));
`
const light = `
  #include <lights_fragment_end>
  float open=mix(.05,1.25,pow(vLeaf.x,.95));
  #if NUM_DIR_LIGHTS > 0
    float beamed=mix(.02,1.,smoothstep(0.,.5,vBeam));
    vec3 sunlight=directLight.color*beamed;
    float behind=max(0.,-dot(normal,directLight.direction));
    float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
    reflectedLight.directDiffuse*=beamed;
    reflectedLight.directSpecular*=beamed*.6;
    // Only a leaf the sun strikes directly passes light on.
    vec3 passing=diffuseColor.rgb*vec3(1.35,1.5,.4);
    reflectedLight.directDiffuse+=passing*RECIPROCAL_PI*sunlight*beamed*(behind*.8+.04+.7*glow*behind);
  #endif
  vec3 green=mix(vec3(.75,1.05,.6),vec3(1.),smoothstep(0.,.7,open));
  reflectedLight.indirectDiffuse*=open*green;
  reflectedLight.indirectSpecular*=open*open*.7;
`
function leafMaterial(clock: { value: number }, crown: T.Vector4, round: number, pull?: { map: T.DataTexture; batches: number; leaves: number }) {
  const material = new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide })
  material.defines = {
    ...material.defines,
    ROUND: round.toFixed(3),
    RIB: round < 0.3 ? '1.' : '0.',
    ...(pull && { PULL: pull.batches, LEAVES: pull.leaves.toFixed(1) }),
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.crown = { value: crown }
    if (pull) shader.uniforms.blades = { value: pull.map }
    shader.vertexShader =
      head +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', startNormal)
        .replace('#include <begin_vertex>', begin)
    // Shadow passes have no normals to begin with.
    if (!shader.vertexShader.includes('vec3 objectNormal')) shader.vertexShader = shader.vertexShader.replace('mat3 place=', startNormal + 'mat3 place=')
    shader.fragmentShader =
      'varying vec4 vLeaf; varying vec3 vCrown; varying float vBeam;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', paint)
        .replace('#include <normal_fragment_maps>', bend)
        .replace('#include <lights_fragment_end>', light)
  }
  material.customProgramCacheKey = () => 'chestnut-leaf' + (pull ? '-pull' : '')
  return material
}

// Eye distances at the walking field of view, the shape a leaf takes and the
// finest wood drawn.
export const chestnutLevels = [
  { to: 4, shape: 'folded', wood: 0.0085, coarse: false, skip: 1, round: 0.12 },
  { to: 13, shape: 'star', wood: 0.0115, coarse: false, skip: 1, round: 0.15 },
  { to: 24, shape: 'fan', wood: 0.018, coarse: false, skip: 2, round: 0.22 },
  { to: 50, shape: 'chip', wood: 0.034, coarse: true, skip: 2, round: 0.32 },
  { to: 90, shape: 'chip', wood: 0.055, coarse: true, skip: 3, round: 0.42 },
  { to: Infinity, shape: 'chip', wood: 0.09, coarse: true, skip: 4, round: 0.5 },
] as const
// Share of the leaves drawn. A leaf then keeps about the same size on screen.
export const chestnutShare = (distance: number) => T.MathUtils.clamp((9 / Math.max(1, distance)) ** 1.05, 0.045, 1)

type Site = { matrix: T.Matrix4; box: T.Box3; centre: T.Vector3 }
export function chestnutGrove(
  scene: T.Scene,
  grown: Chestnut[],
  rows: Planting[][],
  bark: T.Material,
  clock: { value: number },
  matrixOf: (site: Planting) => T.Matrix4,
) {
  const shapes = { folded: leafShape('folded'), star: leafShape('star'), fan: leafShape('fan'), chip: leafShape('chip') }
  const forms = grown.map((plant, form) => {
    const { tree, count } = plant
    const crown = new T.Vector4(0.5 * (tree.middle + tree.base), tree.radius, 0.5 * (tree.middle - tree.base), 0)
    const reach = new T.Box3(new T.Vector3(-tree.radius - 0.9, 0, -tree.radius - 0.9), new T.Vector3(tree.radius + 0.9, tree.middle + 0.5, tree.radius + 0.9))
    const sites: Site[] = rows[form].map((t) => {
      const matrix = matrixOf(t)
      return { matrix, box: reach.clone().applyMatrix4(matrix), centre: new T.Vector3(t.x, t.height * 0.55, t.z) }
    })
    const map = leafTexture(plant)
    let last = 0
    const extent = new T.Box3()
    for (const site of sites) extent.union(site.box)
    const batches = chestnutLevels.map(({ to, shape, wood, coarse, skip, round }) => {
      const some = Math.min(count, count * chestnutShare(last))
      last = to
      const per = Math.max(1, Math.floor(some / bunch))
      const geometry = bunchGeometry(shapes[shape])
      const share = new T.InstancedBufferAttribute(new Float32Array(sites.length), 1, false, per)
      share.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute('share', share)
      const leaves = new T.InstancedMesh(geometry, leafMaterial(clock, crown, round, { map, batches: per, leaves: count }), sites.length)
      const stems = new T.InstancedMesh(woodGeometry(tree, wood, coarse, skip), bark, sites.length)
      leaves.instanceMatrix.meshPerAttribute = per
      stems.instanceMatrix.array = leaves.instanceMatrix.array
      for (const mesh of [stems, leaves]) {
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.layers.set(closeCity)
        mesh.userData.customFinish = true
        mesh.receiveShadow = true
        mesh.frustumCulled = false
        mesh.renderOrder = 1
        mesh.count = 0
        mesh.boundingSphere = extent.getBoundingSphere(new T.Sphere())
        scene.add(mesh)
      }
      leaves.name = `Chestnuts ${form} · ${shape}`
      stems.name = `Chestnuts ${form} · wood`
      return { leaves, stems, share, slots: new Array<T.Matrix4 | undefined>(sites.length) }
    })
    const blocks = new Map<string, Site[]>()
    for (const site of sites) {
      const key = Math.floor(site.centre.x / 96) + ',' + Math.floor(site.centre.z / 96)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(site)
    }
    const bounds = staticBatches()
    const plain = leafMaterial(clock, crown, 0.5)
    const mirrored = crownGeometry(plant, 560, shapes.chip)
    const flecks = crownGeometry(plant, 2600, shapes.chip, 0.9)
    const limbs = woodGeometry(tree, 0.05, true)
    for (const group of blocks.values())
      for (const [g, m, layers] of [
        [limbs, bark, [reflectedCity, lampShadow]],
        [mirrored, plain, [reflectedCity]],
        [flecks, plain, [lampShadow]],
      ] as const) {
        const mesh = new T.InstancedMesh(g, m, group.length)
        group.forEach((site, i) => mesh.setMatrixAt(i, site.matrix))
        mesh.layers.disableAll()
        for (const layer of layers) mesh.layers.enable(layer)
        mesh.userData.customFinish = true
        mesh.castShadow = mesh.layers.isEnabled(lampShadow)
        mesh.receiveShadow = true
        mesh.renderOrder = 1
        mesh.name = 'Chestnuts · mirror and shadow'
        bounds(mesh)
        scene.add(mesh)
      }
    return { sites, batches }
  })

  return (distanceTo: (box: T.Box3, centre: T.Vector3) => number) => {
    for (const { sites, batches } of forms) {
      const counts = batches.map(() => 0), moved = batches.map(() => false)
      for (const { matrix, box, centre } of sites) {
        const distance = distanceTo(box, centre)
        if (distance < 0) continue
        const i = chestnutLevels.findIndex(({ to }) => distance <= to)
        const { leaves, share, slots } = batches[i]
        const slot = counts[i]++
        if (slots[slot] !== matrix) {
          slots[slot] = matrix
          leaves.setMatrixAt(slot, matrix)
          moved[i] = true
        }
        const f = Math.fround(chestnutShare(distance))
        if (share.getX(slot) !== f) {
          share.setX(slot, f)
          share.needsUpdate = true
        }
      }
      for (const [i, { leaves, stems }] of batches.entries()) {
        stems.count = counts[i]
        leaves.count = counts[i] * leaves.instanceMatrix.meshPerAttribute
        leaves.visible = stems.visible = counts[i] > 0
        if (moved[i]) leaves.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true
      }
    }
  }
}
