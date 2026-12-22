// Runs in the browser under bake.mjs. Arrange scanned leaves on modelled
// stems and photograph every plant square-on: colour with coverage, then
// the slope of each blade and how much sky reaches it within the sprig.
import * as T from 'three'

const loader = new T.TextureLoader()
const root = '/.test/plants/'
async function sheet(name, columns, rows, turn = 0) {
  const get = async (map, linear) => {
    const t = await loader.loadAsync(`${root}${name}/${name}_2K-JPG_${map}.jpg`)
    t.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace
    t.anisotropy = 16
    return t
  }
  const [map, alpha, slope] = await Promise.all([get('Color'), get('Opacity', true), get('NormalGL', true)])
  return { map, alpha, slope, columns, rows, turn }
}

const vertex = `
  attribute vec4 cell; attribute vec4 tint; attribute vec3 shape;
  varying vec2 at; varying vec4 tone; varying vec3 N,B,S; varying float span;
  uniform float turn;
  void main(){
    // shape: width at the tip against the base, cup across, droop along.
    vec3 p=position;
    float t=uv.y, s=uv.x*2.-1.;
    p.x*=mix(1.,shape.x*mix(.55,1.35,t),step(.001,abs(shape.x-1.)));
    p.z+=shape.y*s*s - shape.z*t*t;
    vec3 dx=vec3(1.,0.,4.*shape.y*s), dy=vec3(0.,1.,-2.*shape.z*t);
    mat3 m=mat3(instanceMatrix);
    S=normalize(m*dx); B=normalize(m*dy); N=normalize(cross(S,B));
    vec2 q=uv-.5;
    float c=cos(turn),d=sin(turn);
    q=vec2(c*q.x-d*q.y,d*q.x+c*q.y)+.5;
    at=cell.xy+q*cell.zw; tone=tint; span=t;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`
const fragment = `
  uniform sampler2D map,alpha,slope; uniform float mode,solid;
  varying vec2 at; varying vec4 tone; varying vec3 N,B,S; varying float span;
  void main(){
    if(solid<.5 && texture2D(alpha,at).r<.5) discard;
    float side=gl_FrontFacing?1.:-1.;
    if(mode<.5){
      vec3 c=solid>.5?vec3(1.):texture2D(map,at).rgb;
      gl_FragColor=vec4(pow(c*tone.rgb,vec3(1./2.2)),1.);
    }else{
      vec3 s=solid>.5?vec3(0.,0.,1.):texture2D(slope,at).rgb*2.-1.;
      vec3 n=normalize(S*s.x+B*s.y+N*s.z*side);
      if(n.z<0.) n.z=-n.z;
      gl_FragColor=vec4(n.xy*.5+.5,tone.a,1.);
    }
  }`

function random(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const V = (x, y, z) => new T.Vector3(x, y, z)

// Collect blades and stems for one plant, then build instanced meshes.
class Plant {
  constructor(seed) {
    this.rnd = random(seed)
    this.sets = new Map()
    this.stems = []
  }
  jit(a) {
    return (this.rnd() - 0.5) * 2 * a
  }
  // Root, growth direction, face direction, length and width in metres.
  blade(set, root, along, face, length, width, tint, shape = [1, 0, 0], sky = 1, pick) {
    if (!this.sets.has(set)) this.sets.set(set, [])
    const y = along.clone().normalize()
    const x = new T.Vector3().crossVectors(y, face).normalize()
    const z = new T.Vector3().crossVectors(x, y)
    const m = new T.Matrix4().makeBasis(x.multiplyScalar(width), y.multiplyScalar(length), z.multiplyScalar(length)).setPosition(root)
    const n = set.columns * set.rows
    const id = pick ?? Math.floor(this.rnd() * n)
    const w = 1 / set.columns, h = 1 / set.rows
    this.sets.get(set).push({ m, cell: [(id % set.columns) * w, Math.floor(id / set.columns) * h, w, h], tint: [...tint, sky], shape })
  }
  stem(points, r0, r1, colour) {
    const curve = new T.CatmullRomCurve3(points)
    const n = points.length * 4
    const g = new T.TubeGeometry(curve, n, 1, 6)
    const p = g.attributes.position
    for (let i = 0; i <= n; i++) {
      const c = curve.getPointAt(i / n), r = r0 + ((r1 - r0) * i) / n
      for (let j = 0; j <= 6; j++) {
        const k = i * 7 + j
        p.setXYZ(k, c.x + (p.getX(k) - c.x) * r, c.y + (p.getY(k) - c.y) * r, c.z + (p.getZ(k) - c.z) * r)
      }
    }
    this.stems.push({ g, colour })
  }
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

const shade = (p, tint, lo, hi) => {
  const k = lo + (hi - lo) * p.rnd()
  return tint.map((v) => v * k)
}

const sets = {}
const tiles = {}

// Horse chestnut. Five to seven obovate leaflets from one point, the middle
// one longest, drooping below a long stalk.
function palm(p, at, along, face, size, tint, sky) {
  const right = new T.Vector3().crossVectors(along, face).normalize()
  const n = p.rnd() < 0.55 ? 7 : 5
  for (let i = 0; i < n; i++) {
    const a = ((i - (n - 1) / 2) / ((n - 1) / 2)) * (n === 7 ? 1.95 : 1.5) + p.jit(0.07)
    const reach = size * (0.56 - 0.24 * Math.pow(Math.abs(a) / 1.95, 1.4)) * (0.94 + 0.12 * p.rnd())
    const dir = along.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a))
    const f = face.clone().addScaledVector(dir, 0.22 + 0.2 * p.rnd()).addScaledVector(right, p.jit(0.22))
    p.blade(sets.serrate, at, dir, f, reach, reach * 0.54, shade(p, tint, 0.9, 1.1), [0.96, 0.06, 0.12 + 0.12 * p.rnd()], sky)
  }
}
const chestnutTone = (p) => mix([0.25, 0.42, 0.2], [0.42, 0.56, 0.25], p.rnd())
tiles.chestnutLeaf = { size: 0.42, draw(p) {
  const at = V(0, 0.18, 0)
  p.stem([V(0.012, 0, 0), V(-0.004, 0.09, 0), at], 0.0024, 0.0018, [0.2, 0.26, 0.08])
  palm(p, at, V(0, 1, 0), V(0, 0, 1), 0.4, [0.34, 0.5, 0.23], 1)
} }
function chestnutSpray(p, base, axis, length, leaves, scale, flat = 0.55) {
  const side = new T.Vector3().crossVectors(axis, V(0, 0, 1)).normalize()
  const end = base.clone().addScaledVector(axis, length)
  p.stem([base, base.clone().lerp(end, 0.5).addScaledVector(side, p.jit(0.04 * length)), end], 0.007 * scale, 0.0035 * scale, [0.075, 0.055, 0.035])
  for (let i = 0; i < leaves; i++) {
    const t = 0.18 + 0.82 * ((i + 0.6) / leaves)
    const s = i === leaves - 1 ? 0 : i % 2 ? 1 : -1
    const from = base.clone().lerp(end, t)
    const dir = axis.clone().multiplyScalar(0.55 + 0.5 * t).addScaledVector(side, s * (1.05 - 0.45 * t)).add(V(p.jit(0.25), p.jit(0.25), p.jit(0.5))).normalize()
    const stalk = (0.12 + 0.07 * p.rnd()) * scale
    const at = from.clone().addScaledVector(dir, stalk)
    at.z += 0.05 * scale * p.rnd()
    p.stem([from, from.clone().lerp(at, 0.5).add(V(0, 0.012, 0)), at], 0.0026 * scale, 0.0017 * scale, [0.16, 0.2, 0.06])
    const face = V(p.jit(flat), p.jit(flat) + 0.18, 1).normalize()
    palm(p, at, dir, face, (0.3 + 0.1 * p.rnd()) * scale, chestnutTone(p), 0.55 + 0.45 * t)
  }
}
for (const k of [0, 1])
  tiles['chestnutTwig' + k] = { size: 1, draw(p) {
    chestnutSpray(p, V(0, 0.01, 0), V(p.jit(0.1), 1, 0).normalize(), 0.62, 7, 1)
    chestnutSpray(p, V(0, 0.16, -0.05), V(-0.72, 0.66, -0.1).normalize(), 0.24, 3, 0.95)
    chestnutSpray(p, V(0.01, 0.24, -0.05), V(0.74, 0.6, -0.1).normalize(), 0.25, 3, 0.95)
  } }
tiles.chestnutBough = { size: 2.3, draw(p) {
  p.stem([V(0, 0, -0.3), V(0.05, 0.6, -0.3), V(-0.02, 1.4, -0.3)], 0.022, 0.008, [0.06, 0.045, 0.03])
  for (let i = 0; i < 46; i++) {
    const t = (i + 0.5) / 46, a = i * 2.4
    const r = Math.sqrt(t) * 0.78
    const c = V(Math.cos(a) * r, 1.14 + Math.sin(a) * r * 0.98, 0.35 * (1 - t) + p.jit(0.15))
    const out = V(c.x, c.y - 0.75, 0).normalize()
    chestnutSpray(p, c.addScaledVector(out, -0.15), out, 0.24, 4 + (i % 2), 0.92, 0.8)
  }
} }

// Elm. Alternate, short-stalked leaves in two ranks along fine zigzag shoots.
function elmShoot(p, base, axis, length, scale, tone, depth = 0) {
  const side = new T.Vector3().crossVectors(axis, V(0, 0, 1)).normalize()
  const bend = p.jit(0.12)
  const point = (t) => base.clone().addScaledVector(axis, length * t).addScaledVector(side, bend * length * t * t).add(V(0, -0.05 * length * t * t, 0))
  p.stem([point(0), point(0.35), point(0.7), point(1)], 0.0045 * scale * (depth ? 0.6 : 1), 0.0016 * scale, [0.085, 0.06, 0.035])
  const n = Math.round(length / (0.034 * scale))
  for (let i = 1; i <= n; i++) {
    const t = i / n, s = i % 2 ? 1 : -1
    if (!depth && t < 0.25) continue
    const at = point(t)
    const dir = axis.clone().multiplyScalar(0.62 + 0.4 * t).addScaledVector(side, i === n ? 0 : s).add(V(p.jit(0.2), p.jit(0.2) - 0.1, p.jit(0.5))).normalize()
    const size = (0.075 + 0.035 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.1)) + 0.01 * p.rnd()) * scale
    p.blade(sets.elm, at, dir, V(p.jit(0.6), p.jit(0.6) + 0.15, 1).normalize(), size, size * 0.72, mix(tone, tone.map((v) => v * 1.45), p.rnd()), [1, 0.09, 0.1 + 0.2 * p.rnd()], 0.62 + 0.38 * t)
  }
}
const elmTone = [0.33, 0.45, 0.24]
tiles.elmLeaf = { size: 0.4, draw(p) {
  elmShoot(p, V(0, 0.005, 0), V(0.05, 1, 0).normalize(), 0.3, 1.02, elmTone, 1)
} }
for (const k of [0, 1])
  tiles['elmTwig' + k] = { size: 0.95, draw(p) {
    elmShoot(p, V(0, 0.005, 0), V(p.jit(0.08), 1, 0).normalize(), 0.8, 1, elmTone)
    for (let i = 0; i < 9; i++) {
      const t = 0.1 + i * 0.077, s = i % 2 ? 1 : -1
      elmShoot(p, V(p.jit(0.01), 0.8 * t, p.jit(0.08)), V(s * (0.86 - 0.25 * t), 0.5 + 0.3 * t, p.jit(0.3)).normalize(), 0.42 - 0.24 * t + 0.04 * p.rnd(), 1, elmTone, 1)
    }
  } }
tiles.elmBough = { size: 2.2, draw(p) {
  p.stem([V(0, 0, -0.3), V(0.04, 0.6, -0.3), V(0, 1.6, -0.3)], 0.018, 0.005, [0.07, 0.05, 0.03])
  for (let i = 0; i < 104; i++) {
    const t = (i + 0.5) / 104, a = i * 2.4
    const r = Math.sqrt(t) * 0.8
    const c = V(Math.cos(a) * r, 1.1 + Math.sin(a) * r, 0.4 * (1 - t) + p.jit(0.15))
    const out = V(c.x + p.jit(0.3), c.y - 0.6, p.jit(0.4)).normalize()
    elmShoot(p, c.addScaledVector(out, -0.12), out, 0.3 + 0.1 * p.rnd(), 1.05, elmTone, 1)
  }
} }

// Garden plants.
tiles.box = { size: 0.3, draw(p) {
  for (let i = 0; i < 15; i++) {
    const x = p.jit(0.11), y = 0.13 * p.rnd(), z = p.jit(0.05)
    const lean = V(x * 3 + p.jit(0.35), 1, p.jit(0.4)).normalize()
    p.stem([V(x * 0.4, 0, z), V(x, y, z), V(x, y, z).addScaledVector(lean, 0.05)], 0.0016, 0.001, [0.1, 0.09, 0.04])
    p.blade(sets.sprig, V(x, y, z), lean, V(p.jit(0.5), 0.2, 1).normalize(), 0.13 + 0.03 * p.rnd(), 0.085, mix([0.24, 0.36, 0.13], [0.42, 0.58, 0.2], p.rnd() * (y / 0.13)), [1, 0.04, 0.08], 0.45 + 4 * y)
  }
} }
tiles.shrub = { size: 0.62, draw(p) {
  for (let k = 0; k < 13; k++) {
    const j = k * 0.5
    const a = (j - 3) * 0.27 + p.jit(0.08), l = 0.44 + 0.13 * p.rnd() - 0.03 * Math.abs(j - 3)
    const dir = V(Math.sin(a), Math.cos(a), p.jit(0.2)).normalize()
    const side = new T.Vector3().crossVectors(dir, V(0, 0, 1)).normalize()
    p.stem([V(0.012 * (j - 3), 0, 0), dir.clone().multiplyScalar(l * 0.5), dir.clone().multiplyScalar(l * 0.95)], 0.003, 0.0014, [0.12, 0.13, 0.05])
    for (let i = 2; i < 13; i++) {
      const t = i / 12, s = i === 12 ? 0 : i % 2 ? 1 : -1
      const d = dir.clone().multiplyScalar(0.7 + 0.4 * t).addScaledVector(side, s * 0.85).add(V(p.jit(0.2), p.jit(0.2), p.jit(0.6))).normalize()
      p.blade(sets.laurel, dir.clone().multiplyScalar(l * t * 0.95), d, V(p.jit(0.6), 0.2, 1).normalize(), 0.125 - 0.035 * t, 0.055, mix([0.2, 0.34, 0.2], [0.4, 0.54, 0.22], t * p.rnd()), [1, 0.1, 0.15], 0.5 + 0.5 * t)
    }
  }
} }
// Bay and laurel sprays for the clipped standards and planters.
for (const [name, shoots, leaves] of [['laurelFull', 25, 17], ['laurelOpen', 15, 14], ['laurelSprig', 4, 8]])
  tiles[name] = { size: 0.6, draw(p) {
    p.stem([V(0, 0.004, 0), V(0.01, 0.2, 0), V(-0.01, 0.44, 0)], 0.005, 0.002, [0.13, 0.12, 0.06])
    for (let k = 0; k < shoots; k++) {
      const t = k / Math.max(1, shoots - 1)
      const from = V(0, 0.03 + 0.36 * t, p.jit(0.03))
      const a = (k % 2 ? 1 : -1) * (1.35 - 0.95 * t + p.jit(0.12)) * (k === shoots - 1 ? 0.1 : 1)
      const l = (0.2 + 0.1 * Math.sin(Math.PI * Math.min(1, t + 0.25))) * (0.88 + 0.2 * p.rnd())
      const dir = V(Math.sin(a), Math.cos(a), p.jit(0.25)).normalize()
      const side = new T.Vector3().crossVectors(dir, V(0, 0, 1)).normalize()
      p.stem([from, from.clone().addScaledVector(dir, l * 0.5), from.clone().addScaledVector(dir, l * 0.9)], 0.0026, 0.0012, [0.15, 0.16, 0.06])
      for (let i = 1; i <= leaves; i++) {
        const q = i / leaves, s = i === leaves ? 0 : i % 2 ? 1 : -1
        const d = dir.clone().multiplyScalar(0.65 + 0.4 * q).addScaledVector(side, s * 0.85).add(V(p.jit(0.2), p.jit(0.2), p.jit(0.6))).normalize()
        p.blade(sets.laurel, from.clone().addScaledVector(dir, l * q * 0.92), d, V(p.jit(0.55), 0.2, 1).normalize(), 0.068 - 0.018 * q, 0.03, mix([0.22, 0.34, 0.2], [0.42, 0.55, 0.24], q * p.rnd()), [1, 0.1, 0.12], 0.5 + 0.5 * q, [1, 2, 4, 5][Math.floor(p.rnd() * 4)])
      }
    }
  } }
tiles.ivy = { size: 0.6, draw(p) {
  for (let i = 0; i < 95; i++) {
    const t = i / 95
    const at = V(p.jit(0.22) * (1 - 0.3 * t), 0.05 + 0.46 * t, 0.05 * p.rnd())
    const down = V(p.jit(0.7), -1, 0.1).normalize()
    p.stem([V(at.x * 0.6, Math.max(0, at.y - 0.08), -0.02), at], 0.0014, 0.001, [0.14, 0.14, 0.05])
    p.blade(sets.ivy, at, down, V(p.jit(0.4), 0.3, 1).normalize(), 0.09 + 0.03 * p.rnd(), 0.09, mix([0.16, 0.27, 0.13], [0.38, 0.5, 0.2], p.rnd() ** 2), [1, 0.05, 0.12], 0.6 + 0.4 * p.rnd())
  }
} }
tiles.yew = { size: 0.5, draw(p) {
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.2 + p.jit(0.06), l = 0.36 + 0.09 * p.rnd()
    const dir = V(Math.sin(a), Math.cos(a), p.jit(0.2)).normalize()
    p.blade(sets.thuja, V(0.006 * (i - 4), 0, 0.02 * p.rnd()), dir, V(p.jit(0.5), 0.1, 1).normalize(), l, 0.15, mix([0.22, 0.34, 0.24], [0.36, 0.5, 0.26], p.rnd()), [1, 0.05, 0.05], 0.6 + 0.4 * p.rnd(), 1 + (i % 2))
  }
} }
tiles.grass = { size: 0.16, draw(p) {
  for (let i = 0; i < 62; i++) {
    const x = p.jit(0.068), lean = p.jit(0.5)
    const h = 0.055 + 0.085 * p.rnd()
    p.blade(sets.grass, V(x, -0.004, p.jit(0.02)), V(lean, 1, p.jit(0.4)).normalize(), V(p.jit(0.6), 0.2, 1).normalize(), h, 0.0075 + 0.003 * p.rnd(), mix([0.3, 0.42, 0.16], [0.75, 0.82, 0.42], p.rnd() ** 2), [1, 0, 0.3 * p.rnd()], 0.8, Math.floor(p.rnd() * 8))
  }
} }

// Zonal geraniums, the red planting beside the avenue in A47957S.
function geraniumLeaves(p, n, spread, height) {
  for (let i = 0; i < n; i++) {
    const t = i / n
    const at = V(p.jit(spread), 0.03 + height * Math.sqrt(p.rnd()) , p.jit(0.06))
    p.stem([V(at.x * 0.35, 0, 0), V(at.x * 0.8, at.y * 0.6, 0), at], 0.0022, 0.0016, [0.16, 0.22, 0.07])
    const size = 0.052 + 0.036 * p.rnd()
    p.blade(sets.geranium, at.clone().add(V(0, -size / 2, 0)), V(p.jit(0.3), 1, 0), V(p.jit(0.5), 0.65, 1).normalize(), size, size, mix([0.24, 0.4, 0.14], [0.52, 0.68, 0.27], p.rnd()), [1, 0.08, 0.05], 0.45 + (0.55 * at.y) / height + 0 * t)
  }
}
tiles.geranium = { size: 0.42, draw(p) { geraniumLeaves(p, 74, 0.18, 0.29) } }
// Four loose heads, each seen at a slant. Florets open unevenly, a few hang
// on longer stalks and gaps show the green behind. A47096S.
tiles.umbels = { size: 0.42, draw(p) {
  for (const [i, [x, y]] of [[-0.105, 0.105], [0.105, 0.105], [-0.105, 0.315], [0.105, 0.315]].entries()) {
    const florets = [19, 23, 15, 21][i]
    for (let j = 0; j < florets; j++) {
      const t = Math.sqrt((j + 0.6) / florets), a = j * 2.4 + p.jit(0.5)
      const reach = (0.054 + 0.018 * Math.sin(3 * a + i * 2)) * t + (p.rnd() < 0.16 ? 0.012 : 0)
      const c = V(x + Math.cos(a) * reach, y + Math.sin(a) * reach, 0.05 * (1 - t * t) + p.jit(0.008))
      p.stem([V(x, y - 0.01, -0.03), c.clone().add(V(0, 0, -0.012))], 0.0016, 0.0012, [0.2, 0.28, 0.1])
      const size = 0.032 + 0.013 * p.rnd()
      const face = V(Math.cos(a) * t * 0.9 + p.jit(0.5), Math.sin(a) * t * 0.9 + p.jit(0.5), 1).normalize()
      const spin = p.rnd() * 6.3
      const up = V(Math.cos(spin), Math.sin(spin), 0)
      const tone = 0.62 + 0.5 * p.rnd()
      p.blade(sets.petals, c.clone().addScaledVector(up, -size / 2), up, face, size, size, [tone, tone, tone], [1, 0.08, 0], 0.55 + 0.45 * p.rnd())
    }
  }
} }
tiles.daisies = { size: 0.46, draw(p) {
  for (let i = 0; i < 150; i++) {
    const x = p.jit(0.18), h = 0.24 * p.rnd()
    p.blade(sets.sprig, V(x, h * 0.8, p.jit(0.05)), V(x * 2 + p.jit(0.5), 1, p.jit(0.3)).normalize(), V(p.jit(0.6), 0.2, 1).normalize(), 0.09, 0.05, mix([0.3, 0.42, 0.22], [0.5, 0.62, 0.3], p.rnd()), [1, 0, 0.1], 0.5 + 2 * h)
  }
  for (let i = 0; i < 13; i++) {
    const x = p.jit(0.18), y = 0.2 + 0.2 * p.rnd(), s = 0.05 + 0.014 * p.rnd()
    p.stem([V(x * 0.5, 0.03, 0), V(x * 0.9, y * 0.6, 0.03), V(x, y, 0.06)], 0.0014, 0.0012, [0.2, 0.26, 0.09])
    p.blade(sets.daisy, V(x, y - s / 2, 0.075), V(p.jit(0.4), 1, 0), V(p.jit(0.5), 0.45, 1).normalize(), s, s, [0.92, 0.92, 0.9], [1, 0.05, 0], 1)
  }
} }

const canvas = document.getElementById('c')
const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: false })
renderer.outputColorSpace = T.LinearSRGBColorSpace

function photograph(name, seed, pixels) {
  const { size, draw } = tiles[name]
  const p = new Plant(seed)
  draw(p)
  const camera = new T.OrthographicCamera(-size / 2, size / 2, size, 0, -5, 5)
  const scene = new T.Scene()
  const materials = []
  const add = (g, set, count, solid) => {
    const m = new T.ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide,
      uniforms: { map: { value: set?.map }, alpha: { value: set?.alpha }, slope: { value: set?.slope }, turn: { value: set?.turn ?? 0 }, mode: { value: 0 }, solid: { value: solid } },
    })
    materials.push(m)
    const mesh = new T.InstancedMesh(g, m, count)
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  for (const [set, blades] of p.sets) {
    const g = new T.PlaneGeometry(1, 1, 6, 8).translate(0, 0.5, 0)
    for (const [key, n] of [['cell', 4], ['tint', 4], ['shape', 3]])
      g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(blades.flatMap((b) => b[key])), n))
    const mesh = add(g, set, blades.length, 0)
    blades.forEach((b, i) => mesh.setMatrixAt(i, b.m))
  }
  for (const { g, colour } of p.stems) {
    g.setAttribute('cell', new T.InstancedBufferAttribute(new Float32Array(4), 4))
    g.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array([...colour, 0.7]), 4))
    g.setAttribute('shape', new T.InstancedBufferAttribute(new Float32Array([1, 0, 0]), 3))
    add(g, null, 1, 1).setMatrixAt(0, new T.Matrix4())
  }
  renderer.setSize(pixels, pixels, false)
  renderer.setClearColor(0, 0)
  return [0, 1].map((mode) => {
    for (const m of materials) m.uniforms.mode.value = mode
    renderer.render(scene, camera)
    return canvas.toDataURL('image/png')
  })
}
try {
  const [serrate, elm, ivy, sprig, laurel, thuja, geranium, daisy, grass] = await Promise.all([
    sheet('LeafSet014', 3, 2), sheet('LeafSet024', 3, 3), sheet('LeafSet029', 3, 3, -Math.PI / 2), sheet('LeafSet002', 3, 2),
    sheet('LeafSet022', 3, 2), sheet('LeafSet019', 1, 3, Math.PI / 2), sheet('LeafSet025', 3, 3), sheet('FlowerSet001', 3, 2), sheet('Foliage001', 9, 1),
  ])
  const map = await loader.loadAsync(root + 'periwinkle/petals.png')
  const alpha = await loader.loadAsync(root + 'periwinkle/mask.png')
  map.colorSpace = T.SRGBColorSpace
  const flat = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1)
  flat.needsUpdate = true
  Object.assign(sets, { serrate, elm, ivy, sprig, laurel, thuja, geranium, daisy, grass, petals: { map, alpha, slope: flat, columns: 1, rows: 1 } })
  window.photograph = photograph
  window.ready = 1
} catch (e) {
  window.ready = String(e.stack || e)
}
