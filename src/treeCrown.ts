import * as T from 'three'
import type { Planting } from './foliage.ts'
import { closeCity, reflectedCity } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import { treeHabit } from './treeMaterial.ts'
import { woodGeometry, type Tree } from './treeMesh.ts'

// Crowns with every leaf modelled, grown by tools/plants/grow.mjs. Leaves are
// opaque, so the front of a crown hides the rest at no cost, and no cutout or
// coverage mask is involved. Distance is stochastic simplification (Cook et
// al. 2007): leaves come in an order whose every prefix covers the crown. A
// tree draws the first share and enlarges it to keep the area of the whole.
// Leaves hidden inside the crown come last, so the rest grow a little less.
// `rib` runs from the midrib to the edge and `along` from the root to the tip.
type Shape = { position: number[]; normal: number[]; rib: number[]; along: number[]; index: number[] }
type Blade = 'folded' | 'round' | 'star' | 'fan' | 'hand' | 'chip' | 'pair' | 'plate'
// Leaflets of one leaf in its own plane: y leaves the stalk, z faces the sky.
// Root, direction, length and half width as a share of length. A horse
// chestnut spreads seven from one point, widest beyond the middle. An elm
// carries small leaves in two ranks along a twig.
type Leaflet = [number, number, number, number, number]
const chestnut: Leaflet[] = [[0, 0.64], [0.56, 0.58], [-0.56, 0.58], [1.16, 0.46], [-1.16, 0.46], [1.95, 0.3], [-1.95, 0.3]].map(([a, l]) => [0, 0, a, l, 0.18])
const elm: Leaflet[] = [0.1, 1, -1, 0.95, -0.95, 0.9, -0.9].map((a, i) => [0, 0.62 - 0.21 * Math.ceil(i / 2), a, 0.4, 0.3])
// A locust carries narrow leaflets in pairs along a stalk.
const locust: Leaflet[] = Array.from({ length: 15 }, (_, i) => {
  const pair = Math.ceil(i / 2)
  return [0, i ? 0.82 - 0.115 * pair : 0.8, i ? (i % 2 ? 1.12 : -1.12) : 0, 0.21 + 0.012 * pair, 0.21]
})
// A sprig of yew or cedar, needles in flat ranks that shorten to the tip.
const needles: Leaflet[] = Array.from({ length: 15 }, (_, i) => {
  const pair = Math.ceil(i / 2)
  return [0, i ? 0.78 - 0.1 * pair : 0.72, i ? (i % 2 ? 0.85 : -0.85) : 0, 0.24 + 0.016 * pair, 0.13]
})
const leaflets = [chestnut, elm, locust, needles]
// Leaf area as a share of the square of its length.
const leafArea = [0.44, 0.33, 0.16, 0.16]
// Centre of that area and its spread, across the stalk and along it.
const leafReach = [[0, 0.19, 0.17, 0.14], [0, 0.35, 0.15, 0.22], [0, 0.32, 0.1, 0.2], [0.01, 0.55, 0.16, 0.25]]
export function leafShape(kind: Blade, species: number): Shape {
  const s: Shape = { position: [], normal: [], rib: [], along: [], index: [] }
  const put = (x: number, y: number, z: number, nx: number, ny: number, rib: number, along = 0.5) => {
    s.position.push(x, y, z)
    const l = Math.hypot(nx, ny, 1)
    s.normal.push(nx / l, ny / l, 1 / l)
    s.rib.push(rib)
    s.along.push(along)
    return s.rib.length - 1
  }
  if (!species && kind !== 'plate' && kind !== 'pair') {
    // Leaflets of a horse chestnut hang from the end of the stalk like the ribs
    // of a half-closed umbrella. Each is narrow at its root, broad past the
    // middle, then runs into a short point, and is folded up from its midrib.
    const [many, wide, open] = { folded: [7, 1, 1], round: [7, 1, 1], star: [7, 1.04, 1.05], fan: [7, 1.06, 1.05], hand: [5, 1.35, 1.2], chip: [3, 1.6, 1.3] }[kind]
    // From across a street a leaflet is one triangle, narrow at the stalk and
    // broad at its end, so the gaps between leaflets still show.
    const plain = kind === 'fan' || kind === 'hand' || kind === 'chip', hub = plain ? put(0, 0, 0, 0, 0.3, 0, 0.3) : 0
    for (const [, , a, length, slim] of chestnut.slice(0, many)) {
      const x = Math.sin(a * open), y = Math.cos(a * open)
      const half = length * slim * wide
      const own = 0.5 + 0.5 * Math.sin(5.1 * a + 1)
      const at = (t: number, w: number) => {
        // The rib leaves the stalk almost level and bends down to its tip.
        const from = 0.12 + 0.2 * own, turned = 0.95 + 0.3 * own
        const pitch = from + turned * t
        const out = length * ((Math.sin(pitch) - Math.sin(from)) / turned), down = length * ((Math.cos(from) - Math.cos(pitch)) / turned)
        const side = Math.sign(w), fold = 0.24 * half * Math.abs(w)
        const [nx, ny, nz] = [Math.sin(pitch) * x - 0.42 * side * y, Math.sin(pitch) * y + 0.42 * side * x, Math.max(0.2, Math.cos(pitch))]
        return put(x * (out + fold * Math.sin(pitch)) + y * half * w, y * (out + fold * Math.sin(pitch)) - x * half * w, fold * Math.cos(pitch) - down, nx / nz, ny / nz, side, t)
      }
      if (plain) {
        s.index.push(hub, at(0.82, 0.92), at(0.95, -0.8))
        continue
      }
      const root = at(0, 0), tip = at(1, 0)
      const rib = kind === 'folded' ? at(0.6, 0) : tip
      for (const side of [1, -1]) {
        const edge = { folded: [[0.38, 0.46], [0.7, 0.97], [0.88, 0.8]], round: [[0.5, 0.68], [0.82, 0.96]], star: [[0.76, 1]] }[kind as 'star'].map(([t, w]) => at(t, side * w))
        const face = (i: number, j: number, k: number) => (side > 0 ? s.index.push(i, j, k) : s.index.push(i, k, j))
        face(root, edge[0], rib)
        for (let i = 1; i < edge.length; i++) face(rib, edge[i - 1], edge[i])
        if (kind === 'folded') face(rib, edge[2], tip)
      }
    }
  } else if (species > 1 && (kind === 'hand' || kind === 'chip' || kind === 'pair' || kind === 'plate')) {
    // One sliver along the sprig and one across it, for its reach both ways.
    s.index.push(put(-0.08, 0.02, 0, -0.4, 0, 0.5), put(0.09, 0.06, -0.02, 0.4, 0, 0.5), put(0.02, 1.08, -0.16, 0, 0.5, 0.5))
    s.index.push(put(-0.4, 0.72, -0.1, -0.5, 0.2, 0.5), put(0.02, 0.4, -0.02, 0, 0, 0.5), put(0.43, 0.66, -0.1, 0.5, 0.2, 0.5))
  } else if (kind === 'pair') {
    // Two slivers with a gap between them, where a leaf is a few pixels.
    const [hang, lean] = species ? [0.3, 0.55] : [0.75, 0.9]
    const root = put(0, -0.1, 0, 0, 0, 0.5)
    for (const [a, l] of [[0.62, 1], [-0.7, 0.92]]) {
      const x = Math.sin(a), y = Math.cos(a), w = 0.24
      s.index.push(root, put(0.8 * l * x + w * y, 0.8 * l * y - w * x, -0.7 * hang, lean * x, lean * y, 0.5), put(l * x - w * y, l * y + w * x, -hang, lean * x, lean * y, 0.5))
    }
  } else if (kind === 'hand' || kind === 'chip') {
    // Three slim leaflets, so that a crown at some distance is as ragged
    // against the sky as one close by.
    for (const [a, l] of [[0.08, 1], [1.12, 0.86], [-1.02, 0.9]]) {
      const x = Math.sin(a), y = Math.cos(a), w = 0.27
      const root = put(-0.04 * x, -0.04 * y, 0, 0, 0, 0.5)
      s.index.push(root, put(0.62 * l * x + w * y, 0.62 * l * y - w * x, -0.1, 0.5 * x, 0.5 * y, 0.5), put(l * x - 0.5 * w * y, l * y + 0.5 * w * x, -0.3, 0.6 * x, 0.6 * y, 0.5))
    }
  } else if (kind === 'plate') {
    // Two triangles bent over a crease, where a leaf is a few pixels.
    const a = put(0, -0.34, 0, 0, -0.2, 0.5),
      b = put(0.42, 0.2, -0.12, 0.5, 0, 0.5),
      c = put(0.14, 0.56, -0.2, 0.1, 0.55, 0.5),
      d = put(-0.36, 0.34, -0.12, -0.45, 0.1, 0.5)
    s.index.push(a, b, c, a, c, d)
  } else {
    // Fewer leaflets spread wider to fill the same outline.
    const [many, wide, open] = {
      folded: [15, 1, 1],
      round: [15, 1, 1],
      star: species > 1 ? [9, 1.5, 1] : [7, 1.2, 1],
      fan: [[5, 1.5, 1.25], [3, 1.64, 1], [7, 1.9, 0.9], [7, 2.2, 0.8]][species],
    }[kind]
    // The end leaflet and pairs spaced evenly down the stalk.
    const pairs = (leaflets[species].length - 1) / 2, some = Math.min(pairs, (many - 1) / 2)
    const chosen = [0, ...Array.from({ length: some }, (_, i) => 1 + 2 * Math.round((i * (pairs - 1)) / Math.max(1, some - 1) || (some > 1 ? 0 : (pairs - 1) / 2))).flatMap((i) => [i, i + 1])]
    for (const [px, py, a, length, slim] of chosen.map((i) => leaflets[species][i])) {
      const flip = s.rib.length % 2 ? 1 : -1
      const x = Math.sin(a * open),
        y = Math.cos(a * open)
      const half = length * slim * wide
      const drop = 0.24 * length
      const hang = 0.42
      if ((kind === 'folded' && species < 3) || (kind === 'round' && species === 1)) {
        // Each half is a lamina with a shoulder, folded up from the midrib.
        const root = put(px, py, 0, 0, 0, 0, 0)
        const tip = put(px + x * length, py + y * length, -drop, x * hang, y * hang, 0, 1)
        const [low, high] = species ? [0.25, 0.62] : [0.46, 0.76]
        for (const side of [1, -1]) {
          const edge = [[low, species ? 0.88 : 0.74], [high, species ? 0.8 : 1]].map(([at, w]) =>
            put(
              px + x * at * length + side * y * half * w,
              py + y * at * length - side * x * half * w,
              -drop * at * at + 0.16 * half,
              x * hang * at - side * y * 0.42,
              y * hang * at + side * x * 0.42,
              side,
              at,
            ),
          )
          if (side > 0) s.index.push(root, edge[0], edge[1], root, edge[1], tip)
          else s.index.push(root, edge[1], edge[0], root, tip, edge[1])
        }
      } else {
        const root = put(px, py, 0, 0, 0, 0.3)
        const right = put(px + x * length * 0.6 + y * half, py + y * length * 0.6 - x * half, -0.4 * drop, y * 0.35 + x * hang, -x * 0.35 + y * hang, 0.7)
        const left = put(px + x * length - y * half * 0.35, py + y * length + x * half * 0.35, -drop, -y * 0.3 + x * hang, x * 0.3 + y * hang, 0.7)
        s.index.push(root, right, left)
      }
    }
  }
  const blades = s.index.length
  if (kind === 'folded' || (!species && (kind === 'round' || kind === 'star'))) {
    // The stalk, back towards the twig.
    const a = put(0.014, 0, 0, 0, 0, 2),
      b = put(-0.014, 0, 0, 0, 0, 2),
      c = put(0, -0.55, 0.12, 0, 0, 2)
    s.index.push(a, b, c)
  }
  // Every shape covers the same area as the full leaf, about the same centre
  // and as far to each side, so a crown does not shift as you walk up to it.
  const p = s.position
  const measure = () => {
    let area = 0
    const centre = [0, 0], square = [0, 0]
    for (let i = 0; i < blades; i += 3) {
      const [a, b, c] = [3 * s.index[i], 3 * s.index[i + 1], 3 * s.index[i + 2]]
      const [d, e] = [b, c].map((k) => [0, 1, 2].map((i) => p[k + i] - p[a + i]))
      const share = 0.5 * Math.hypot(d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0])
      area += share
      for (const k of [0, 1]) {
        const [u, v, w] = [p[a + k], p[b + k], p[c + k]]
        centre[k] += (share * (u + v + w)) / 3
        square[k] += (share * (u * u + v * v + w * w + u * v + v * w + w * u)) / 6
      }
    }
    return { area, centre: centre.map((v) => v / area), spread: square.map((v, k) => Math.sqrt(v / area - (centre[k] / area) ** 2)) }
  }
  const fit = Math.sqrt(leafArea[species] / measure().area)
  for (let i = 0; i < p.length; i++) p[i] *= fit
  if (kind === 'folded') return s
  const { centre, spread } = measure()
  const [x, y, wide, long] = leafReach[species]
  const slant = Math.sqrt((wide / spread[0]) * (spread[1] / long))
  for (let i = 0; i < p.length; i += 3) {
    p[i] = x + (p[i] - centre[0]) * slant
    p[i + 1] = y + (p[i + 1] - centre[1]) / slant
  }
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
      seat[4 * (n * k + i) + 1] = 64 + 60 * shape.rib[i]
      seat[4 * (n * k + i) + 2] = 255 * shape.along[i]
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
function leafTexture({ leaves, count }: Tree) {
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
export function crownGeometry({ leaves, count }: Tree, some: number, shape: Shape, swell = 1) {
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
    const size = (swell * leaves.getUint16(o + 6, true) * (count / some) ** 0.46) / 10000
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
varying vec2 vFar;
#ifdef PULL
  uniform highp sampler2D blades;
  uniform highp sampler2D trees;
  uniform int bunches;
  uniform float leafCount;
  attribute vec4 seat;
#else
  attribute vec4 leaf;
  attribute vec4 beam;
#endif
`
// Bunches of one tree share its matrix, share of leaves and habit. As vertex
// attributes these would step at a rate of their own for every level of detail,
// and Chrome on a Mac would need another pipeline for each. A texture does not.
const treeAt = `
mat4 treeMatrix;
float share;
#define instanceMatrix treeMatrix
`
const treeStart = `
  int tree=gl_InstanceID/bunches;
  treeMatrix=mat4(texelFetch(trees,ivec2(0,tree),0),texelFetch(trees,ivec2(1,tree),0),texelFetch(trees,ivec2(2,tree),0),texelFetch(trees,ivec2(3,tree),0));
  vec4 traits=texelFetch(trees,ivec2(4,tree),0);
  share=traits.x;habit=traits.y;
`
const startNormal = `
  #ifdef PULL
    int blade=(gl_InstanceID%bunches)*${bunch}+int(seat.x+.5);
    ivec2 cellAt=ivec2((blade&255)*3,blade>>8);
    vec4 b0=texelFetch(blades,cellAt,0), b1=texelFetch(blades,cellAt+ivec2(1,0),0), b2=texelFetch(blades,cellAt+ivec2(2,0),0);
    vec3 along=normalize(b1.xyz), sky=normalize(b2.xyz);
    float rank=(float(blade)+.5)/leafCount;
    int w1=int(b1.w), w2=int(b2.w);
    vec4 beam=vec4(w1>>16,w2&63,(w2>>6)&63,w2>>12)/63.;
    vec4 leaf=vec4(float(w1&255)/255.,(seat.y-64.)/60.,rank,float((w1>>8)&255)/255.);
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
    float size=b0.w*present*pow(min(1.,share*.95+.05*step(1.,share)),-.46);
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
    vec3 transformed=bent(bud)+frame*blade3;
    vLeaf.z=seat.z/255.;
  #else
    vec3 transformed=bent(position);
  #endif
  // Trees differ in vigour.
  vLeaf.w+=.5*fract(habit*17.3)-.25*step(.0001,habit);
  vec3 fromCentre=transformed-vec3(0.,crown.x-.35*crown.y,0.);
  vCrown=normalize(normalMatrix*(place*(fromCentre/stretch)));
  // The crown was lit from four sides when it was baked. Blend the two
  // that enclose the sun in the frame of this tree.
  vec3 ray=solarDirection*place;
  vec2 side=normalize(ray.xz);
  vec4 near4=max(vec4(0.),vec4(side.x,side.y,-side.x,-side.y));
  near4*=near4;
  vBeam=dot(beam,near4);
  // How far the tree is, for a finish that changes without steps. The lens
  // counts as it does when a level is chosen.
  vFar.y=habit>0.?fract(habit*41.7):.5;
  vFar.x=distance(cameraPosition,(instanceMatrix*vec4(0.,crown.x,0.,1.)).xyz)*clamp(1.921/projectionMatrix[1][1],.12,1.4)-crown.y*length(place[0]);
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
  // Leaves too small to see blend into the round of the crown.
  roundness=fixedRoundness>0.?fixedRoundness:clamp(.12+.085*log2(max(1.,vFar.x/5.)),.12,.6);
  near=fixedRoundness>0.?0.:1.-smoothstep(12.,30.,vFar.x);
  // Dark, slightly blue upper face. Young leaves at the tips are lighter and
  // the rib is pale.
  float age=vLeaf.w-.5;
  float outer=smoothstep(.3,.95,vLeaf.x);
  vec3 old=vec3(.05,.08,.025), young=vec3(.1,.142,.036);
  diffuseColor.rgb=mix(old,young,clamp(.18+.75*age+.3*outer,0.,1.));
  // Some trees are bluer and darker, others already yellowing.
  diffuseColor.rgb*=mix(vec3(.8,.88,.98),vec3(1.24,1.12,.9),vFar.y);
  // Each half of a leaflet slopes away from the midrib and takes the light
  // its own way.
  float half1=clamp(vLeaf.y/max(.12,fwidth(vLeaf.y)),-1.,1.);
  diffuseColor.rgb*=1.+(.2*half1+.35*smoothstep(.16,0.,abs(vLeaf.y)))*near;
  if(veins>0.){
    // Side veins leave the midrib in pairs, bend towards the tip and lie
    // sunken, so the lamina swells a little between them.
    if(vLeaf.y<1.5){
      float rib=abs(vLeaf.y);
      float vein=11.*(vLeaf.z-.12*rib);
      float sharp=1.-smoothstep(.2,.6,fwidth(vein));
      float f=fract(vein), line=max(.8*smoothstep(.07,.0,abs(f-.5)),1.8*smoothstep(.06,.015,rib));
      diffuseColor.rgb*=1.+sharp*(.3*line+.2*(f-.5)*sign(f-.5)-.06);
      // The rim is a little worn and dry by June.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.095,.035),.3*sharp*smoothstep(.93,1.,rib));
    } else diffuseColor.rgb=vec3(.095,.11,.04);
  }
  if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.115,.062),.55);
`
const bend = `
  // A mass of leaves too small to see reflects like the crown they form.
  normal=normalize(mix(normal,normalize(vCrown),roundness));
`
const light = `
  #include <lights_fragment_end>
  // Deep inside, light still arrives through the leaves above, greener at
  // every pass, and from the pale ground below.
  float open=mix(.42,2.3,vLeaf.x);
  #if NUM_DIR_LIGHTS > 0
    float beamed=mix(.04,1.,smoothstep(0.,.42,vBeam));
    vec3 sunlight=directLight.color*beamed;
    float behind=max(0.,-dot(normal,directLight.direction));
    float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
    reflectedLight.directDiffuse*=beamed;
    reflectedLight.directSpecular*=beamed*.6;
    // Only a leaf the sun strikes directly passes light on.
    vec3 passing=diffuseColor.rgb*vec3(1.45,1.45,.5);
    reflectedLight.directDiffuse+=passing*RECIPROCAL_PI*sunlight*beamed*(behind*1.05+.06+.9*glow*behind);
  #endif
  vec3 green=mix(vec3(.75,1.05,.6),vec3(1.),smoothstep(0.,.7,open));
  reflectedLight.indirectDiffuse*=open*green;
  #ifdef USE_ENVMAP
    // From below, a leaf shows the sky it lets through.
    // Single leaves glow yellow against it, and layers of them close up dark.
    float layer=smoothstep(.06,.62,vLeaf.x)*(.55+.9*vLeaf.w);
    vec3 through=mix(vec3(.8,.86,.42),vec3(4.6,4.3,1.9),layer*layer)*(1.-.3*near*smoothstep(.12,.0,abs(vLeaf.y)));
    float beneath=-(vec4(normal,0.)*viewMatrix).y;
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.205,.205,.09)*envMapIntensity*smoothstep(.1,1.,beneath)*through;
  #endif
  // Waxy upper faces mirror a pale sky, which greys the lit boughs.
  reflectedLight.indirectSpecular*=min(open*open,2.6)*(gl_FrontFacing?1.1:.5);
`
type Pull = { veins: boolean; map: T.DataTexture; trees: T.DataTexture; batches: number; leaves: number }
function crownMaterial(clock: { value: number }, crown: T.Vector4, round: number, pull?: Pull) {
  const material = new T.MeshStandardMaterial({ roughness: 0.5, side: T.DoubleSide })
  material.defines = {
    ...material.defines,
    SUN_TAPS: 5,
    CROWN_LIGHT: '.38',
    ...(pull && { PULL: '' }),
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.crown = { value: crown }
    shader.uniforms.fixedRoundness = { value: round }
    shader.uniforms.veins = { value: Number(pull?.veins ?? false) }
    if (pull) {
      shader.uniforms.blades = { value: pull.map }
      shader.uniforms.trees = { value: pull.trees }
      shader.uniforms.bunches = { value: pull.batches }
      shader.uniforms.leafCount = { value: pull.leaves }
    }
    shader.vertexShader =
      head +
      (pull ? treeHabit.replace('attribute float', 'float') : treeHabit) +
      shader.vertexShader
        .replace('#include <beginnormal_vertex>', startNormal)
        .replace('#include <begin_vertex>', begin)
    if (pull) shader.vertexShader = shader.vertexShader.replace('void main() {', treeAt + 'void main() {\n' + treeStart)
    // Shadow passes have no normals to begin with.
    if (!shader.vertexShader.includes('vec3 objectNormal')) shader.vertexShader = shader.vertexShader.replace('mat3 place=', startNormal + 'mat3 place=')
    shader.fragmentShader =
      'uniform float fixedRoundness, veins; float roundness, near; varying vec4 vLeaf; varying vec3 vCrown; varying float vBeam; varying vec2 vFar;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', paint)
        .replace('#include <normal_fragment_maps>', bend)
        .replace('#include <lights_fragment_end>', light)
  }
  material.customProgramCacheKey = () => 'tree-leaf' + (pull ? '-pull' : '')
  return material
}

// Eye distances at the walking field of view, the shape a leaf takes and the
// finest wood drawn.
export const crownLevels = [
  { to: 1.2, blade: 'folded', wood: 0.0085, coarse: false, skip: 1 },
  { to: 1.9, blade: 'round', wood: 0.014, coarse: false, skip: 1 },
  { to: 7, blade: 'star', wood: 0.014, coarse: false, skip: 1 },
  { to: 12, blade: 'star', wood: 0.014, coarse: false, skip: 1 },
  { to: 20, blade: 'fan', wood: 0.022, coarse: false, skip: 2 },
  { to: 32, blade: 'fan', wood: 0.034, coarse: true, skip: 2 },
  { to: 50, blade: 'hand', wood: 0.034, coarse: true, skip: 2 },
  { to: 85, blade: 'chip', wood: 0.055, coarse: true, skip: 3 },
  { to: 150, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
  // Every tree of a level is sent as many leaves as the nearest needs, and the
  // rest close to nothing. Short steps out here, where most trees stand, keep
  // those few.
  { to: 210, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
  { to: 300, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
  { to: 430, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
  { to: 600, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
  { to: Infinity, blade: 'pair', wood: 0.1, coarse: true, skip: 4 },
] as const
// Share of the leaves drawn at each distance. The rest of the area goes into
// larger leaves, so this sets how large a leaf looks: about 17 thousandths of
// the distance at 30 m, 10 at 50 m, 6 at 100 m and 4.5 from 200 m on. Leaves
// any larger make a far crown look like a heap of plates.
const shares = [[4.4, 1], [7, 0.68], [12, 0.52], [20, 0.43], [32, 0.31], [50, 0.27], [85, 0.21], [150, 0.125], [210, 0.073], [300, 0.038], [600, 0.0095]]
export const crownShare = (distance: number) => {
  const i = shares.findIndex(([d]) => d > distance)
  if (i < 1) return i ? 0.0095 : 1
  const [[a, p], [b, q]] = [shares[i - 1], shares[i]]
  return p * (q / p) ** (Math.log(distance / a) / Math.log(b / a))
}

// The forms in src/trees.bin: two chestnuts, an elm, a clipped chestnut, a
// locust, a cedar, a yew and a young fir.
export const speciesOf = (form: number) => [0, 0, 1, 0, 2, 3, 3, 3][form]
const crownOf = (tree: Tree) => new T.Vector4(0.5 * (tree.top + tree.base), tree.radius, 0.5 * (tree.top - tree.base), 0)

// The same buffers with room for attributes of another set of instances.
function shell(whole: T.BufferGeometry) {
  const g = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(whole.attributes)) g.setAttribute(name, attribute)
  g.setIndex(whole.index)
  g.boundingBox = whole.boundingBox
  g.boundingSphere = whole.boundingSphere
  return g
}

// For belts of trees nobody walks up to: crown only, and no wind. Scale an
// instance by treeScale(height). Instance matrices must be in world space,
// because the sun's path reads them directly.
export function distantCrown(tree: Tree, form: number, leaves = 240) {
  return { geometry: crownGeometry(tree, leaves, leafShape('plate', speciesOf(form)), 0.9), material: crownMaterial({ value: 0 }, crownOf(tree), 0.55) }
}

// Trees whose outline was fitted to a photograph keep the form as grown.
export const habitOf = ({ x, z, exact, garden, lean, wall, clipped }: Planting) =>
  exact || garden || lean || wall || clipped ? 0 : 0.05 + 0.95 * T.MathUtils.euclideanModulo(x * 0.3183 + z * 0.1171, 1)
// The sun must see the same bent tree.
const crownDepth = new T.MeshDepthMaterial({ side: T.DoubleSide })
crownDepth.onBeforeCompile = (shader) => {
  shader.vertexShader = treeHabit + shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=bent(position);')
}
crownDepth.customProgramCacheKey = () => 'tree-depth'

// Trees inside a grove stand behind their neighbours on every side.
type Site = { matrix: T.Matrix4; box: T.Box3; centre: T.Vector3; reach: number; low: number; hidden: number; habit: number; size: number }
export function plantCrowns(
  scene: T.Scene,
  grown: Tree[],
  rows: Planting[][],
  bark: T.Material,
  clock: { value: number },
  matrixOf: (site: Planting) => T.Matrix4,
) {
  const all = rows.flat().filter((t) => !t.clipped && !t.fir)
  const deep = (t: Planting) => all.reduce((n, o) => n + Number(Math.abs(o.x - t.x) < 9 && Math.hypot(o.x - t.x, o.z - t.z) < 10), 0) > 7
  const forms = grown.flatMap((tree, form) => {
    if (!rows[form].length) return []
    const { count } = tree
    const shape = (kind: Blade) => leafShape(kind, speciesOf(form))
    const crown = crownOf(tree)
    const reach = new T.Box3(new T.Vector3(-tree.radius - 1.6, 0, -tree.radius - 1.6), new T.Vector3(tree.radius + 1.6, tree.top + 0.5, tree.radius + 1.6))
    const sites: Site[] = rows[form].map((t) => {
      const matrix = matrixOf(t)
      return {
        matrix,
        box: reach.clone().applyMatrix4(matrix),
        centre: new T.Vector3(t.x, t.height * 0.55, t.z),
        reach: tree.radius * matrix.getMaxScaleOnAxis(),
        low: tree.base * matrix.elements[5],
        hidden: deep(t) ? 5 : t.within ? 2.6 : 1,
        habit: habitOf(t),
        // The same leaves on a small plant are small, so judge it as if near.
        size: t.clipped || t.fir ? matrix.elements[5] : 1,
      }
    })
    const map = leafTexture(tree)
    let last = 0
    const limbs = new Map<number, T.BufferGeometry>()
    const extent = new T.Box3()
    for (const site of sites) extent.union(site.box)
    const airy = speciesOf(form) === 2
    const batches = crownLevels.map(({ to, blade, coarse, ...level }) => {
      // Twigs show through a thin crown.
      const wood = airy ? 0.25 * level.wood : level.wood
      const skip = airy ? 1 : level.skip
      const some = Math.min(count, count * crownShare(last))
      last = to
      const per = Math.max(1, Math.floor(some / bunch))
      const geometry = bunchGeometry(shape(blade))
      // Matrix in four texels, then the share of leaves and the habit.
      const trees = new T.DataTexture(new Float32Array(sites.length * 20), 5, sites.length, T.RGBAFormat, T.FloatType)
      const leaves = new T.InstancedMesh(geometry, crownMaterial(clock, crown, 0, { map, trees, batches: per, leaves: count, veins: (blade === 'folded' && speciesOf(form) < 3) || ((blade === 'round' || blade === 'star') && !speciesOf(form)) }), sites.length)
      if (!limbs.has(wood)) limbs.set(wood, woodGeometry(tree, wood, coarse, skip))
      const stems = new T.InstancedMesh(shell(limbs.get(wood)!), bark, sites.length)
      const habits = new T.InstancedBufferAttribute(new Float32Array(sites.length), 1)
      habits.setUsage(T.DynamicDrawUsage)
      stems.geometry.setAttribute('habit', habits)
      leaves.instanceMatrix.meshPerAttribute = per
      leaves.userData.trees = trees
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
      leaves.name = `Trees ${form} · ${blade}`
      stems.name = `Trees ${form} · wood`
      return { leaves, stems, trees, habits, slots: new Array<T.Matrix4 | undefined>(sites.length) }
    })
    const blocks = new Map<string, Site[]>()
    for (const site of sites) {
      const key = Math.floor(site.centre.x / 96) + ',' + Math.floor(site.centre.z / 96)
      if (!blocks.has(key)) blocks.set(key, [])
      blocks.get(key)!.push(site)
    }
    const bounds = staticBatches()
    const plain = crownMaterial(clock, crown, 0.5)
    const mirrored = crownGeometry(tree, 360, shape('plate'))
    // Leaf shadows fall at the visitor's feet, so they need the outline of a leaf.
    const flecks = crownGeometry(tree, 3000, shape('fan'), 0.64)
    for (const group of blocks.values())
      for (const [g, m, layers] of [
        [limbs.get(airy ? 0.25 * 0.055 : 0.055)!, bark, [reflectedCity, lampShadow]],
        [mirrored, plain, [reflectedCity]],
        [flecks, plain, [lampShadow]],
      ] as const) {
        const shown = g === mirrored ? group.filter((site) => site.hidden < 5) : group
        if (!shown.length) continue
        const mesh = new T.InstancedMesh(shell(g), m, shown.length)
        mesh.geometry.setAttribute('habit', new T.InstancedBufferAttribute(new Float32Array(shown.map((site) => site.habit)), 1))
        mesh.customDepthMaterial = crownDepth
        shown.forEach((site, i) => mesh.setMatrixAt(i, site.matrix))
        mesh.layers.disableAll()
        for (const layer of layers) mesh.layers.enable(layer)
        mesh.userData.customFinish = true
        mesh.castShadow = mesh.layers.isEnabled(lampShadow)
        mesh.receiveShadow = true
        mesh.renderOrder = 1
        mesh.name = 'Trees · mirror and shadow'
        bounds(mesh)
        scene.add(mesh)
      }
    return [{ sites, batches, species: speciesOf(form) }]
  })

  return (distanceTo: (box: T.Box3, centre: T.Vector3, reach: number, low: number) => number, eye: T.Vector3) => {
    for (const { sites, batches, species } of forms) {
      const counts = batches.map(() => 0), moved = batches.map(() => false)
      for (const { matrix, box, centre, reach, low, hidden, habit, size } of sites) {
        const actual = distanceTo(box, centre, reach, low) / size
        // Also skips a frame whose camera is not yet a number.
        if (!(actual >= 0)) continue
        // From the ground, the edge of a grove hides most of what is behind.
        const distance = hidden > 1 && eye.y < 8 ? actual * T.MathUtils.lerp(1, hidden, T.MathUtils.smoothstep(actual, 25, 60)) : actual
        const i = crownLevels.findIndex(({ to }) => distance <= to)
        const { stems, trees, habits, slots } = batches[i]
        const row = trees.image.data as Float32Array
        const slot = counts[i]++
        if (slots[slot] !== matrix) {
          slots[slot] = matrix
          stems.setMatrixAt(slot, matrix)
          matrix.toArray(row, slot * 20)
          habits.array[slot] = row[slot * 20 + 17] = habit
          moved[i] = true
        }
        const f = Math.fround(crownShare(distance))
        if (row[slot * 20 + 16] !== f) {
          row[slot * 20 + 16] = f
          trees.needsUpdate = true
        }
      }
      for (const [i, { leaves, stems, trees, habits }] of batches.entries()) {
        stems.count = counts[i]
        leaves.count = counts[i] * leaves.instanceMatrix.meshPerAttribute
        leaves.visible = stems.visible = counts[i] > 0
        if (moved[i]) for (const a of [stems.instanceMatrix, habits, trees]) a.needsUpdate = true
      }
    }
  }
}
