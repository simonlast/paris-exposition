import { leaf } from './calendula.ts'
import { potTrail } from './potPlants.ts'
import { Kind, mix, shoot, smooth, V, type Rgb, type Weave } from './weave.ts'

// One bough of a rhododendron in full flower, a rounded head 0.8 m wide and 0.75 m high.
// Nurserymen's hybrids of 1925 carry long leathery leaves in whorls, which hang a little below
// the domed truss that ends the shoot. Twelve to sixteen open bells make a truss as wide as a
// hand. Petals are grown white and take the colour of the plant. A45406S.
const old: Rgb = [0.04, 0.066, 0.03]
const fresh: Rgb = [0.13, 0.175, 0.07]
const wood: Rgb = [0.13, 0.11, 0.07]

export function rhododendron(w: Weave, share = 0.88) {
  const heads = 25
  for (let k = 0; k < heads; k++) {
    w.part(1, k)
    const t = (k + 0.5) / heads
    const a = k * 2.39996 + w.jit(0.3)
    // The heads lie on a dome: the first in the middle, the last hang at the side.
    const lean = 1.62 * Math.sqrt(t) + w.jit(0.12)
    const reach = 0.39 + 0.05 * w.jit(1)
    const top = V(Math.cos(a) * Math.sin(lean) * reach, 0.3 + 0.38 * Math.cos(lean) + 0.05 * w.jit(1), Math.sin(a) * Math.sin(lean) * reach)
    const foot = V(0.07 * Math.cos(a), 0.04, 0.07 * Math.sin(a))
    const middle = foot.clone().lerp(top, 0.55).add(V(-0.05 * Math.cos(a), 0.05, -0.05 * Math.sin(a)))
    if (w.coarse < 9) w.stem([foot, middle, top], 0.006, 0.0035, wood, 0.25, 0.1)
    const axis = top.clone().sub(middle).normalize().add(V(0, 0.55, 0)).normalize()
    const u = V(axis.y, -axis.x, 0.013).normalize(),
      v = V(0, 0, 0).crossVectors(axis, u)
    const flowers = w.rnd() < share
    const deep = 0.3 + 0.7 * smooth(1.5 * top.y - 0.2)
    // Two whorls: this year's under the flowers and last year's a hand lower.
    for (let i = 0; i < 17; i++) {
      if (w.part(2, k, i) >= 1) continue
      const low = i > 9
      const b = i * 2.39996 + k
      const out = u.clone().multiplyScalar(Math.cos(b)).addScaledVector(v, Math.sin(b))
      const at = top.clone().addScaledVector(axis, low ? -0.1 - 0.05 * w.rnd() : -0.012 - 0.02 * w.rnd())
      const way = out.clone().addScaledVector(axis, (low ? -0.05 : flowers ? 0.05 : 0.5) + w.jit(0.3)).add(V(0, -0.16, 0)).normalize()
      const face = axis.clone().addScaledVector(way, -axis.dot(way)).add(V(w.jit(0.25), 0.3, w.jit(0.25))).normalize()
      const long = (low ? 0.125 : 0.115) * (0.75 + 0.5 * w.rnd())
      leaf(w, at.addScaledVector(way, 0.012), way, face, long, 0.34 * long, 0.56, mix(old, fresh, low ? 0.35 * w.rnd() : 0.15 + 0.75 * w.rnd()), deep * (low ? 0.4 : 0.8))
    }
    if (!flowers) continue
    const open = 11 + Math.floor(5 * w.rnd())
    for (let i = 0; i < open; i++) {
      if (w.part(3, k, i) >= 1) continue
      const e = i * 2.39996,
        r = Math.sqrt((i + 0.4) / open)
      const tip = 1.42 * r
      const dir = axis
        .clone()
        .multiplyScalar(Math.cos(tip))
        .addScaledVector(u, Math.sin(tip) * Math.cos(e))
        .addScaledVector(v, Math.sin(tip) * Math.sin(e))
        .add(V(w.jit(0.2), w.jit(0.2), w.jit(0.2)))
        .normalize()
      const heart = top.clone().addScaledVector(axis, 0.02).addScaledVector(dir, 0.036 + 0.016 * w.rnd())
      const side = V(dir.y, -dir.x, 0.02).normalize()
      const c = 0.78 + 0.22 * w.rnd() - 0.12 * r
      const inside: Rgb = [0.86 * c, 0.8 * c, 0.84 * c]
      if (w.coarse === 1 && !w.plain) w.stem([top.clone().addScaledVector(axis, 0.01), heart], 0.0013, 0.0022, [0.24, 0.26, 0.12], 0.5, 0.4)
      w.disc(heart, side, dir, 0.0325 * (0.86 + 0.24 * w.rnd()), inside, deep * (1 - 0.4 * r * r), 0.35, {
        rim: 15,
        lobes: 5,
        cup: 0.5,
        cut: 0.3,
        kind: Kind.petal,
        margin: [c, c, c],
      })
    }
  }
}

// A nasturtium in flower, rooted at the lip of a jar and hanging towards +z. A45406S.
export function flowerTrail(w: Weave) {
  potTrail(w)
  for (let i = 0; i < 5; i++) {
    if (w.part(9, i) >= 1) continue
    const z = 0.03 + 0.2 * Math.sqrt(w.rnd())
    const at = V(w.jit(0.15), 0.09 - 5.5 * z * z + w.jit(0.05), z)
    const dir = V(w.jit(0.5), 0.35 + w.jit(0.3), 0.9).normalize()
    const c = 0.8 + 0.2 * w.rnd()
    w.stem([at.clone().add(V(0, -0.05, -0.05)), at], 0.0012, 0.0014, [0.22, 0.27, 0.1], 0.7, 0.4)
    w.disc(at, V(dir.y, -dir.x, 0.02).normalize(), dir, 0.019 + 0.006 * w.rnd(), [0.62 * c, 0.42 * c, 0.05], 0.9, 0.4, { rim: 15, lobes: 5, cup: 0.3, cut: 0.3, kind: Kind.petal, margin: [c, 0.86 * c, 0.7 * c] })
  }
}

// The plant of the ring: round grey-green leaves on tall stalks, and small yellow heads in
// clusters that lean far out. Its name is not known. A45406S.
export function roundleaf(w: Weave) {
  const pale: Rgb = [0.165, 0.2, 0.172],
    deep: Rgb = [0.075, 0.1, 0.075],
    stalk: Rgb = [0.25, 0.26, 0.15]
  for (let i = 0; i < 34; i++) {
    if (w.part(1, i) >= 1) continue
    const a = i * 2.39996 + w.jit(0.4)
    // A few stand high. Most lean out over the water and are smaller.
    const tall = i % 3 ? 0.08 + 0.3 * w.rnd() : 0.38 + 0.24 * w.rnd()
    const lean = tall > 0.38 ? 0.3 * w.rnd() : 0.3 + 0.85 * w.rnd()
    const path = shoot(w, V(0.05 * Math.cos(a), -0.02, 0.05 * Math.sin(a)), V(Math.cos(a) * lean, 1, Math.sin(a) * lean), tall * (1 + 0.45 * lean), 6, 0.09, 0.05)
    if (w.coarse < 9) w.stem(path, 0.0036, 0.0026, stalk, 0.5, 0.25)
    const top = path[path.length - 1]
    const out = V(Math.cos(a), 0, Math.sin(a))
    const face = V(Math.cos(a) * 0.55 + w.jit(0.45), 0.85, Math.sin(a) * 0.55 + w.jit(0.45)).normalize()
    w.disc(top, out.clone().addScaledVector(face, -out.dot(face)).normalize(), face, 0.026 + 0.075 * tall + 0.016 * w.rnd(), mix(deep, pale, 0.25 + 0.75 * w.rnd()), 0.35 + 0.65 * smooth(tall * 1.8), 0.35, { rim: 15, cup: -0.12 + w.jit(0.24), kind: Kind.palmate, cut: 0.06, whole: true })
  }
  for (let i = 0; i < 6; i++) {
    w.part(2, i)
    const a = i * 2.39996 + 1 + w.jit(0.6)
    const path = shoot(w, V(0, 0, 0), V(Math.cos(a) * 0.95, 0.75, Math.sin(a) * 0.95), 0.4 + 0.25 * w.rnd(), 7, 0.1, 0.055)
    w.stem(path, 0.0026, 0.0016, stalk, 0.6, 0.35)
    const top = path[path.length - 1]
    for (let k = 0; k < 7; k++) {
      if (w.part(3, i, k) >= 1) continue
      const at = top.clone().add(V(w.jit(0.011), w.jit(0.009), w.jit(0.011)))
      const dir = V(w.jit(0.8), 1, w.jit(0.8)).normalize()
      const c = 0.75 + 0.25 * w.rnd()
      w.disc(at, V(dir.y, -dir.x, 0.02).normalize(), dir, 0.011, [0.66 * c, 0.55 * c, 0.22 * c], 0.9, 0.4, { rim: 9, cup: 0.7, kind: Kind.petal, whole: true })
    }
  }
}
