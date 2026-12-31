import { siteOf } from '../renderer/site.ts'
import { atOnce } from '../marquetry/turns.ts'
import { cutting } from '../renderer/cutting.ts'
import * as T from 'three'
import { opening, opensGLSL } from './opening.ts'
import { annualPhlox, calendula, crumbs, lowLeaves } from './calendula.ts'
import { cineraria } from './cineraria.ts'
import { groundPicture } from '../places/city/groundPicture.ts'
import { officeCourtGLSL } from '../ground/layout.ts'
import { walks } from '../places/outer/clubPlan.ts'
import { moserFloor } from '../places/outer/moserPlan.ts'
import { lawns as lawnPlots } from './lawns.ts'
import { cell, meadow, standingGLSL } from './meadow.ts'
import type { Late } from '../renderer/late.ts'
import type { ForPool } from '../renderer/around.ts'
import { NearLeaves, reached, type Plant } from './nearLeaves.ts'
import { nearShape } from './nearShapes.ts'
import { lots, stretches, type Stretch } from './stretches.ts'
import { tuftGLSL } from './tufts.ts'
import { leavesLitText } from '../marquetry/storedViews.ts'
import { needles } from './sprigs.ts'
import { closeCity, leavesInGlass, placement, roughPlants } from '../kit/kit.ts'
import { lampShadow } from '../places/bridge/bridgeLights.ts'
import {
  ageratum,
  begonia,
  bloodleaf,
  broadleaf,
  canna,
  dahlia,
  daisy,
  edging,
  feather,
  hollyhock,
  ivy,
  leggy,
  lobelia,
  perilla,
  sprig,
  trailer,
  nasturtium,
  pelargonium,
  salvia,
} from './flowers.ts'
// By how much each lighter level enlarges what it keeps, so that a bed has as
// much colour far away as near. Written by tools/plants/coverage.mjs.
import swell from './plantSwell.json' with { type: 'json' }
import {
  marguerite,
  snapdragon,
  boxShoot,
  bushDahlia,
  copperleaf,
  gladiolus,
  ivyGeranium,
  lowRose,
  pillarRose,
  shieldShoot,
  standardRose,
  tiedRose,
  youngStandard,
} from './borderFlowers.ts'
import { fringe, spindle, woodbine } from './wallPlants.ts'
import {
  clematis,
  fern,
  flagIris,
  flagStalk,
  roseTwig,
  thuyaSpray,
  vineTuft,
  yewShoot,
} from './wallGarden.ts'
import { capucine, petunia, potTrail } from './potPlants.ts'
import { dapple } from './treeMaterial.ts'
import { flowerTrail, jointGrass, rhododendron, roundleaf, waterSwords } from './moserPlants.ts'
import { archedSwords, lowBamboo, overhangingLaurel, spottedLaurel } from './rockPlants.ts'
import { along, Kind, mix, random, shoot, smooth, up, V, Weave, type Rgb } from './weave.ts'

// Garden plants modelled leaf by leaf, for beds a visitor stands beside.
// The plates show what sprays on cards cannot: small separate leaves on
// stalks, dark gaps between them and a different habit for every species.
//   A47096S  pelargoniums with leaves of 5 to 8 cm and heads of 10 to 13 cm,
//            airy shrubs over a dark thicket, two loose conifers
//   A45593S  hollyhocks, a ribbon of nasturtiums, small-leaved shrubs
// Each species is a few plants of some thousand triangles, repeated at every
// size and angle. A lighter version with fewer, larger leaves takes over
// further off. No atlas and no transparency, so leaves cost no overdraw.

type Habit = {
  height: number
  spread: number
  leaders: number
  // Side shoots along every leader, and leaves along every side shoot.
  shoots: number
  leaves: number
  length: number
  width: number
  dark: Rgb
  fresh: Rgb
  // Young growth, often red or bronze, towards the tips.
  tip?: Rgb
  // Height below which the stems are bare, as a share.
  bare?: number
  sag?: number
  upright?: number
  depth?: number
  bloom?: number
  // Radius of a petal's tip from the heart, in metres.
  flower?: number
  bark?: Rgb
}
// A shrub of several leaders, each with side shoots of uneven length.
function shrub(w: Weave, h: Habit) {
  const {
    height,
    spread,
    leaders,
    shoots,
    leaves,
    bare = 0.12,
    sag = 0.02,
    upright = 0.8,
    depth = 1,
  } = h
  const bark = h.bark ?? [0.085, 0.07, 0.05]
  // A sprig for a clipped shape is one short shoot.
  const loose = height > 0.4
  for (let k = 0; k < leaders; k++) {
    const a = k * 2.39996 + w.jit(0.5)
    const lean = (k ? 0.25 + 0.75 * w.rnd() : 0.1) * spread * (loose ? 0.82 : 1)
    const tall = height * (k ? 0.52 + 0.46 * w.rnd() : 1) * (loose ? 1.06 : 1)
    const path = shoot(
      w,
      V(Math.cos(a) * 0.08 * spread, 0, Math.sin(a) * 0.08 * spread),
      V(Math.cos(a) * lean, height * 0.75, Math.sin(a) * lean),
      tall,
      9,
      0.1,
      sag * 0.4,
    )
    // No stem is a rod. It winds a little, and its end leans out under its leaves.
    const [turn, way] = [6.3 * w.rnd(), a + 1.57 + w.jit(0.8)]
    path.forEach((q, n) => {
      const u = n / (path.length - 1)
      const aside =
        (loose ? 0.045 : 0) * tall * (Math.sin(5.2 * u + turn) - Math.sin(turn)) * Math.min(1, 2 * u)
      const out = (loose ? 0.05 : 0) * tall * u ** 3
      q.x += Math.cos(way) * aside + Math.cos(a) * out
      q.z += Math.sin(way) * aside + Math.sin(a) * out
      q.y -= 0.6 * out
    })
    // Its upper half is young wood, thin and green among the leaves.
    const [low, thick] = [Math.ceil(0.55 * (path.length - 1)), 0.004 + 0.0032 * height]
    const twigwood = mix(bark, h.fresh, 0.45)
    w.stem(path.slice(0, low + 1), thick, 0.45 * thick, bark, 0.6, 0.15)
    w.stem(path.slice(low), 0.45 * thick, 0.0012, twigwood, 0.8, 0.3)
    // Below the middle it forks, and what grows higher up is shared between the two.
    const split = 0.3 + 0.25 * w.rnd(),
      foot = along(path, split)
    const [across, rise] = [a + (k % 2 ? 1 : -1) * (0.9 + 0.7 * w.rnd()), 0.8 + 0.12 * w.rnd()]
    const wide = Math.min(0.36, (0.6 * spread) / height)
    const fork = shoot(
      w,
      foot.p.clone(),
      foot.d.clone().add(V(wide * Math.cos(across), 0, wide * Math.sin(across))),
      tall * (1 - split) * rise,
      6,
      0.12,
      sag,
    )
    if (loose) w.stem(fork, 0.6 * thick, 0.0012, twigwood, 0.7, 0.3)
    for (let i = 0; i < shoots; i++) {
      // Closest at the ends, where the light is.
      const t = bare + (1 - bare) * ((i + 0.8 * w.rnd()) / shoots) ** 0.75
      const { p, d } =
        loose && i % 2 && t > split ? along(fork, (t - split) / (1 - split)) : along(path, t)
      const b = i * 2.39996 + k * 1.7 + w.jit(0.6)
      const reach = (0.16 + 0.3 * w.rnd()) * spread * (1.2 - 0.62 * t) + 0.05
      const dir = V(Math.cos(b), upright * (0.55 + 0.7 * w.rnd()), Math.sin(b)).addScaledVector(d, 0.5)
      // It arches over, and turns a little at every joint.
      const twig = shoot(w, p, dir, reach, 5, 0.13, (sag + 0.05) * (1.5 - t))
      const flat = V(-Math.sin(b), w.jit(0.5), Math.cos(b)).normalize()
      twig.forEach((q, n) => n && q.addScaledVector(flat, (n % 2 ? 0.012 : -0.012) * reach))
      // This year's wood is still green.
      if (w.coarse < 3) w.stem(twig, 0.0028, 0.001, mix(bark, h.fresh, 0.35 + 0.3 * t), 0.55, 0.4)
      // A whole shoot is young or old, and its last leaf ends it.
      const young = w.rnd()
      const [lean1, lean2] = [Math.sin(97 * young), Math.cos(61 * young)]
      for (let j = 0; j < leaves; j++) {
        if (!w.keep()) continue
        // Leaves stand by turns left and right of the shoot, all in one layer
        // that faces the light and hangs a little. The foot of the shoot, in
        // the dark, has lost most of its own.
        const end = j === leaves - 1
        const s = end ? (w.rnd(), 1) : (Math.max(0.1, j + 0.5 + w.jit(0.62)) / leaves) ** 0.8
        const at = along(twig, 0.12 + 0.88 * s)
        const hand = j % 2 ? 1 : -1
        const point = at.d
          .clone()
          .multiplyScalar(0.55 + 0.7 * s * s + w.jit(0.42))
          .addScaledVector(flat, end ? 0 : hand)
          .add(V(w.jit(0.26), -0.28 + w.jit(0.42), w.jit(0.26)))
          .normalize()
        // Each slopes back over the one behind it like a tile, so that none
        // cuts through its neighbour.
        const face = V(
          w.jit(0.14) + 0.3 * lean1 + 0.35 * Math.cos(b),
          1,
          w.jit(0.14) + 0.3 * lean2 + 0.35 * Math.sin(b),
        )
          .addScaledVector(at.d, 0.5)
          .normalize()
        const rim = Math.hypot(at.p.x, at.p.z) / Math.max(0.1, 0.55 * spread)
        const access =
          0.13 +
          0.87 *
            smooth((0.62 * at.p.y) / height + 0.45 * rim * (0.6 + 0.4 * depth) - 0.16 * depth + 0.12 * s)
        const old = w.rnd()
        let c = mix(h.dark, h.fresh, 0.5 * young * young + 0.1 * old * old + 0.4 * s * access)
        if (h.tip) c = mix(c, h.tip, smooth(1.7 * t * s - 0.75 + 0.8 * young + w.jit(0.12)))
        const size =
          (0.72 + 0.62 * w.rnd()) *
          (1.08 - 0.4 * s ** 4) *
          Math.min(1, 0.6 + (0.45 * reach) / (leaves * h.width))
        // The blade stands off the shoot on a stalk of its own.
        w.stalk = (0.16 + 0.1 * old) * h.length * size
        w.oval(
          at.p.addScaledVector(point, w.stalk),
          point,
          face,
          h.length * size,
          h.width * size,
          c,
          access,
          0.35 + 0.5 * t,
        )
        w.stalk = 0
      }
      if (h.bloom && w.rnd() < h.bloom) {
        const end = twig[twig.length - 1]
        for (let f = 0; f < 3 && w.keep(); f++) {
          const at = end.clone().add(V(w.jit(0.03), w.jit(0.02), w.jit(0.03)))
          const face = V(Math.cos(b) * 0.5 + w.jit(0.4), 1, Math.sin(b) * 0.5 + w.jit(0.4)).normalize()
          // A closer flower draws more numbers, which must not move the leaves.
          const { rnd } = w
          w.rnd = random(977 * k + 31 * i + f)
          w.floret(at, face, h.flower ?? 0.021, [0.9, 0.9, 0.9], 0.95, 0.8)
          w.rnd = rnd
        }
      }
    }
  }
}

// Half a metre of clipped privet run to leg, 1.2 m high: many upright whips,
// bare and grey below the knee, with a dark leafy face above and this year's
// shoots standing over the cut. A45549S.
function quickset(w: Weave) {
  const dark: Rgb = [0.05, 0.075, 0.032],
    fresh: Rgb = [0.17, 0.225, 0.085]
  const whips = 11
  for (let k = 0; k < whips; k++) {
    const x = ((k + 0.5 + w.jit(0.9)) / whips - 0.5) * 0.54,
      z = 0.36 * (((k * 0.618) % 1) - 0.5) + w.jit(0.05)
    const tall = 1.14 + 0.07 * w.rnd() + (w.rnd() < 0.3 ? 0.09 : 0)
    const path = shoot(w, V(x, 0, z), V(w.jit(0.13), 1, w.jit(0.13) + 0.12 * z), tall, 7, 0.05, 0)
    w.stem(path, 0.0075 + 0.003 * w.rnd(), 0.002, [0.24, 0.215, 0.165], 0.75, 0.75)
    const twigs = 25
    for (let i = 0; i < twigs; i++) {
      // A few leaves linger low down. The face closes at knee height.
      const t = i < 1 ? 0.2 + 0.16 * w.rnd() : 0.38 + 0.62 * ((i - 1 + w.rnd()) / (twigs - 1)) ** 0.85
      const { p } = along(path, t)
      const b = i * 2.39996 + k * 1.3 + w.jit(0.5)
      const reach = (0.07 + 0.13 * w.rnd()) * (1.1 - 0.45 * t)
      const dir = V(0.8 * Math.cos(b), 0.55 + 0.7 * w.rnd() + 0.8 * t ** 6, Math.sin(b))
      const twig = shoot(w, p, dir, reach, 2, 0.1, 0.01)
      if (w.coarse < 3) w.stem(twig, 0.0022, 0.0011, [0.1, 0.1, 0.055], 0.55, 0.5)
      const leaves = 10
      for (let j = 0; j < leaves; j++) {
        if (!w.keep()) continue
        const at = along(twig, (j + w.rnd()) / leaves)
        const e = j * 2.4 + i
        const point = at.d
          .clone()
          .multiplyScalar(0.9)
          .add(V(Math.cos(e), 0.25 + w.jit(0.5), Math.sin(e)))
          .normalize()
        const face = V(w.jit(0.6) + 0.5 * Math.cos(b), 1, w.jit(0.6) + 0.5 * Math.sin(b)).normalize()
        // Light reaches the two faces and the top.
        const access = 0.1 + 0.9 * smooth(2.6 * Math.abs(at.p.z) - 0.2 + 0.75 * (at.p.y / 1.2) ** 2.5)
        const young = w.rnd()
        const c = mix(dark, fresh, 0.55 * young * young + 0.45 * t ** 5 * w.rnd())
        const size = 0.8 + 0.45 * w.rnd()
        w.oval(at.p, point, face, 0.043 * size, 0.02 * size, c, access, 0.15 + 0.3 * t)
      }
    }
  }
}

// A young false cypress in a box: a full, narrow column from the rim of the
// box to a ragged tip. Flat feathery sprays rise from the stem and nod at the
// end, so the outline is all small tufts. A47967S, and A47096S beside the door.
// With `weeping` it is the thuja in the iron tubs of the Dutch front, clipped long ago:
// a broad cone with a blunt head, whose brown-green sprays all hang over (A46154).
function cypress(w: Weave, weeping = false) {
  const deep: Rgb = weeping ? [0.03, 0.031, 0.018] : [0.024, 0.05, 0.026],
    fresh: Rgb = weeping ? [0.082, 0.09, 0.04] : [0.1, 0.15, 0.065]
  const H = 2
  w.stem(
    shoot(w, V(0, 0, 0), up, weeping ? H - 0.1 : H, 8, 0.03, 0),
    0.02,
    0.004,
    [0.1, 0.075, 0.05],
    0.7,
    0.2,
  )
  const reach = (y: number, a: number) => {
    // Widest a quarter of the way up. Whole boughs stand out or fall short.
    const lobe = 1 + 0.16 * Math.sin(3 * a + 9 * y) + 0.12 * Math.sin(2 * a - 17 * y)
    if (weeping) return 0.4 * (1 - (0.82 * y) / H) * (0.3 + 0.7 * lobe) * smooth(0.2 + (9 * (H - y)) / H)
    return 0.38 * Math.pow(1 - y / H, 0.72) * smooth(0.55 + (1.8 * y) / H) * lobe + 0.02
  }
  // Old foliage round the stem keeps daylight out of the middle.
  for (let k = 0; k < 520; k++) {
    if (!w.keep()) continue
    const y = 0.03 + (k / 520) * (H - (weeping ? 0.3 : 0.25)),
      a = k * 2.39996
    const r = reach(y, a) * (0.3 + 0.3 * w.rnd())
    w.oval(
      V(Math.cos(a) * r, y, Math.sin(a) * r),
      V(w.jit(0.5), 0.8 + w.jit(0.4), w.jit(0.5)).normalize(),
      V(Math.cos(a), 0.2, Math.sin(a)).normalize(),
      0.13,
      0.062,
      deep,
      0.15,
      0,
    )
  }
  const sprays = weeping ? 900 : 800
  for (let k = 0; k < sprays; k++) {
    const t = (k + w.rnd()) / sprays
    const y = 0.04 + Math.pow(t, 1.15) * (H - (weeping ? 0.08 : 0.12))
    const a = k * 2.39996 + w.jit(0.4)
    const wide = reach(y, a)
    const depth = 0.45 + 0.55 * Math.sqrt(w.rnd())
    const radial = V(Math.cos(a), 0, Math.sin(a))
    const from = radial.clone().multiplyScalar(wide * depth)
    from.y = y
    const length = (0.13 + 0.1 * w.rnd()) * (1 - (0.35 * y) / H)
    const path = shoot(
      w,
      from,
      radial.clone().add(V(w.jit(0.3), 0.55 + (weeping ? 0.25 : 0.7) * (y / H), w.jit(0.3))),
      length,
      4,
      0.1,
      weeping ? 0.24 + 0.16 * w.rnd() : -0.09,
    )
    // Most sprays stand on edge.
    const twist = w.jit(0.9)
    const side = V(-Math.sin(a), 0, Math.cos(a))
      .multiplyScalar(Math.sin(twist))
      .add(V(0, Math.cos(twist), 0))
    const young = w.rnd()
    const open = 0.15 + 0.85 * smooth((depth - 0.45) / 0.5)
    for (let i = 0; i < 12; i++) {
      if (!w.keep()) continue
      const s = (i + 0.6 * w.rnd()) / 12
      const { p, d } = along(path, s)
      const hand = i % 2 ? 1 : -1
      const blade = d
        .clone()
        .addScaledVector(side, i > 10 ? 0 : hand * (0.95 - 0.4 * s))
        .add(V(w.jit(0.12), -0.1 * s, w.jit(0.12)))
        .normalize()
      w.oval(
        p,
        blade,
        V(0, 0, 0)
          .crossVectors(blade, side)
          .add(V(w.jit(0.5), w.jit(0.5) + 0.2, w.jit(0.5)))
          .normalize(),
        (0.05 + 0.03 * w.rnd()) * (1.15 - 0.45 * s),
        weeping ? 0.0125 : 0.02,
        mix(deep, fresh, 0.1 + 0.5 * s * young + 0.3 * open * w.rnd()),
        0.12 + 0.88 * open * (0.6 + 0.4 * s),
        0.3 * s,
      )
    }
  }
}

// The young weeping cedar at the corner of the Japanese house, 6 m high (A45712S, A46150S). One
// bough at a time leaves the trunk, never a whorl, so nothing stacks into skirts: a wisp at the
// top, then level arms of unequal length that nod at their ends, and the house shows between them.
function deodar(w: Weave) {
  const deep: Rgb = [0.047, 0.062, 0.041],
    fresh: Rgb = [0.155, 0.185, 0.108]
  const bark: Rgb = [0.13, 0.105, 0.08]
  const H = 6
  const trunk = shoot(w, V(0, 0, 0), up, H, 14, 0.035, 0)
  // The leader hangs over.
  for (const [i, by] of [
    [12, 0.02],
    [13, 0.07],
    [14, 0.17],
  ] as const)
    trunk[i].add(V(by, -0.35 * by, 0.4 * by))
  w.stem(trunk, 0.062, 0.004, bark, 0.5, 0.15)
  let y = 0.5
  for (let k = 0; y < H - 0.12; k++) {
    const t = y / H
    const a = k * 2.39996 + w.jit(0.7)
    // Some boughs are half as long as their neighbours.
    const reach = (1.95 * (1 - t) ** 1.2 + 0.13) * (0.5 + 0.62 * w.rnd())
    const root = along(trunk, t).p
    const out = V(Math.cos(a), 0, Math.sin(a)),
      side = V(-out.z, 0, out.x)
    const rise = 0.3 * t + 0.1 + w.jit(0.16),
      nod = 0.2 + 0.22 * w.rnd()
    const [bend, wave] = [w.jit(0.3) * reach, 6.3 * w.rnd()]
    const bough = (u: number) =>
      root
        .clone()
        .addScaledVector(out, reach * u * (1 - 0.12 * u * u))
        .addScaledVector(side, bend * u * u + 0.03 * reach * Math.sin(5 * u + wave))
        .add(V(0, reach * (rise * u - nod * u ** 3.2 - 0.12 * u), 0))
    w.stem([0, 0.2, 0.4, 0.6, 0.8, 1].map(bough), 0.005 + 0.0075 * reach, 0.0016, bark, 0.45, 0.35)
    const twigs = Math.round(6 + 19 * reach)
    for (let j = 0; j < twigs; j++) {
      const u = 0.1 + (0.9 * (j + w.rnd())) / twigs
      const hand = j % 2 ? 1 : -1
      const at = bough(u)
      const l =
        (0.1 + 0.33 * reach * Math.sin(Math.PI * Math.min(0.97, 0.2 + 0.74 * u))) *
        (0.55 + 0.75 * w.rnd())
      const dir = out
        .clone()
        .multiplyScalar(0.65 + 0.45 * u)
        .addScaledVector(side, hand * (1.05 - 0.6 * u))
        .add(V(0, w.jit(0.3) - 0.05 - 0.3 * u, 0))
        .normalize()
      const droop = 0.25 + 0.55 * w.rnd()
      const spray = (s: number) =>
        at
          .clone()
          .addScaledVector(dir, l * s)
          .add(V(0, -droop * l * s * s, 0))
      if (w.coarse < 3) w.stem([0, 0.5, 1].map(spray), 0.0022, 0.0009, bark, 0.5, 0.4)
      const n = Math.round(5 + 42 * l)
      const flat = V(-dir.z, 0, dir.x)
      for (let q = 0; q < n; q++) {
        if (!w.keep()) continue
        const s = (q + w.rnd()) / n
        const point = dir
          .clone()
          .addScaledVector(flat, (q % 2 ? 1 : -1) * (0.85 - 0.5 * s))
          .add(V(0, -0.5 * droop * s + w.jit(0.5), 0))
          .normalize()
        const access = 0.2 + 0.8 * smooth(1.05 * u * (0.55 + 0.45 * s) + 0.4 * t - 0.05)
        w.oval(
          spray(s),
          point,
          V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
          0.05 + 0.035 * w.rnd(),
          0.017,
          mix(deep, fresh, 0.55 * w.rnd() * u + 0.45 * s * u),
          access,
          0.25 + 0.5 * u,
        )
      }
    }
    y += (0.05 + 0.065 * w.rnd()) * (1.15 - 0.45 * t)
  }
}

// A young spruce with weeping boughs, 6 m high and 3.8 m across. Boughs leave the trunk in loose whorls, sag under
// their own weight and lift at the ends. Twigs hang from them in curtains, so
// the crown is a stack of dark shelves with daylight between, not a cone.
// With `free` it is a young cypress left to grow, 3.4 m across: boughs that sweep
// up in feathery sprays, whole ones missing, and a thin nodding top. A45489,
// A45514 and the porch of A47096S.
function spruce(w: Weave, free = false) {
  const deep: Rgb = free ? [0.02, 0.029, 0.026] : [0.05, 0.072, 0.046],
    fresh: Rgb = free ? [0.068, 0.083, 0.066] : [0.15, 0.185, 0.112]
  const bark: Rgb = [0.1, 0.075, 0.052]
  const H = 6
  const trunk = shoot(w, V(0, 0, 0), up, H, 9, 0.022, 0)
  w.stem(trunk, 0.075, 0.008, bark, 0.5, 0.15)
  let y = 0.42,
    k = 0
  while (y < H - 0.3) {
    const t = y / H
    const arms = free || t > 0.8 ? 5 : 6
    // Some years were better than others.
    const year = 0.78 + 0.34 * w.rnd()
    for (let i = 0; i < arms; i++) {
      const a = (i * 6.283) / arms + k * 1.1 + w.jit(0.42)
      const reach = free
        ? (2.25 * Math.pow(1 - t, 1.35) + 0.13) * year * (0.5 + 0.75 * w.rnd())
        : (2.15 * Math.pow(1 - t, 1.05) + 0.13) * year * (0.72 + 0.42 * w.rnd())
      const root = along(trunk, t).p.add(V(0, w.jit(0.09), 0))
      const out = V(Math.cos(a), 0, Math.sin(a)),
        side = V(-out.z, 0, out.x)
      const sag = free ? 0.08 * reach : (0.42 - 0.6 * t) * reach,
        lift = free ? 0.38 + 0.35 * t + w.jit(0.25) : 0
      const bend = w.jit(0.16) * reach
      const bough = (u: number) =>
        root
          .clone()
          .addScaledVector(out, reach * u)
          .addScaledVector(side, bend * u * u)
          .add(
            V(
              0,
              (free ? lift * reach * u ** 1.4 : t > 0.6 ? 0.3 * reach * u : 0.06 * u) -
                sag * Math.sin(2.35 * u) * u ** 0.6,
              0,
            ),
          )
      const path = [0, 0.25, 0.5, 0.75, 1].map(bough)
      w.stem(path, 0.006 + 0.009 * reach, 0.0025, bark, 0.42, 0.35)
      const twigs = Math.round(free ? 10 + 21 * reach : 7 + 14 * reach)
      for (let j = 0; j < twigs; j++) {
        const u = 0.14 + (0.86 * (j + w.rnd())) / twigs
        const hand = j % 2 ? 1 : -1
        const at = bough(u)
        const l =
          (0.13 + 0.3 * reach * Math.sin(Math.PI * Math.min(0.96, 0.22 + 0.72 * u))) *
          (0.65 + 0.6 * w.rnd())
        const dir = out
          .clone()
          .multiplyScalar(0.62 + 0.4 * u)
          .addScaledVector(side, hand * (1.05 - 0.55 * u))
          .add(V(0, free ? 0.5 * w.rnd() - 0.05 : -0.2 - 0.5 * w.rnd() * (1 - 0.7 * t), 0))
          .normalize()
        const droop = free ? 0.45 * w.rnd() - 0.15 : 0.35 + 0.5 * w.rnd()
        const n = Math.round(6 + 26 * l)
        for (let q = 0; q < n; q++) {
          if (!w.keep()) continue
          const s = (q + w.rnd()) / n
          const p = at
            .clone()
            .addScaledVector(dir, l * s)
            .add(V(0, -droop * l * s * s, 0))
          const flat = V(-dir.z, 0, dir.x)
          const point = dir
            .clone()
            .addScaledVector(flat, (q % 2 ? 1 : -1) * (0.75 - 0.4 * s))
            .add(V(0, (free ? 0.1 : -0.25) - 0.55 * droop * s + w.jit(0.22), 0))
            .normalize()
          // Out at the end of a bough and up in the crown there is light.
          const access = 0.16 + 0.84 * smooth(1.05 * u * (0.55 + 0.45 * s) + 0.35 * t - 0.12)
          const c = mix(deep, fresh, 0.6 * w.rnd() * u + 0.4 * s * u)
          w.oval(
            p,
            point,
            V(w.jit(0.55), 1, w.jit(0.55)).normalize(),
            0.075 + 0.05 * w.rnd(),
            0.034,
            c,
            access,
            0.25 + 0.5 * u,
          )
        }
      }
    }
    y += free ? 0.17 + 0.17 * w.rnd() : 0.3 + 0.14 * w.rnd()
    k++
  }
}

// The two young false cypresses beside the door of the glove pavilion, A47096S. The
// stem is slim and shows all the way up. Few boughs leave it, each with a handful of
// flat sprays that hang over at the tip, so the outline is separate dark tufts with
// daylight between them. Six metres high like `spruce`, to be planted small.
function falseCypress(w: Weave) {
  const deep: Rgb = [0.03, 0.042, 0.023],
    fresh: Rgb = [0.105, 0.125, 0.058],
    dry: Rgb = [0.13, 0.095, 0.05]
  const bark: Rgb = [0.12, 0.092, 0.066]
  const H = 6
  const trunk = shoot(w, V(0, 0, 0), up, H, 9, 0.03, 0)
  w.stem(trunk, 0.062, 0.01, bark, 0.6, 0.2)
  const boughs = 46
  for (let k = 0; k < boughs; k++) {
    const t = 0.13 + 0.84 * ((k + 0.7 * w.rnd()) / boughs) ** 0.94
    const a = k * 2.39996 + w.jit(0.5)
    // Widest a third of the way up, and no two boughs of one length.
    const wide = 1.75 * Math.min(1, 0.62 + 1.5 * t) * (1 - t) ** 1.05 + 0.13
    const reach = wide * (0.52 + 0.6 * w.rnd())
    const out = V(Math.cos(a), 0, Math.sin(a)),
      side = V(-out.z, 0, out.x)
    const root = along(trunk, t).p
    const rise = 0.25 + 0.6 * t + w.jit(0.2),
      bend = w.jit(0.2) * reach
    const bough = (u: number) =>
      root
        .clone()
        .addScaledVector(out, reach * u)
        .addScaledVector(side, bend * u * u)
        .add(V(0, reach * (rise * u - 0.32 * u ** 3), 0))
    w.stem([0, 0.25, 0.5, 0.75, 1].map(bough), 0.008 + 0.007 * reach, 0.003, bark, 0.5, 0.35)
    const sprays = Math.round(5 + 6 * reach)
    for (let j = 0; j < sprays; j++) {
      const u = j === sprays - 1 ? 0.98 : 0.3 + (0.68 * (j + w.rnd())) / sprays
      const hand = j % 2 ? 1 : -1
      const length = (0.34 + 0.2 * reach) * (0.7 + 0.6 * w.rnd())
      const dir = out
        .clone()
        .addScaledVector(side, j === sprays - 1 ? w.jit(0.3) : hand * (0.5 + 0.7 * w.rnd()))
        .add(V(0, 0.15 + w.jit(0.35), 0))
        .normalize()
      const axis = shoot(w, bough(u), dir, length, 5, 0.12, 0.1 + 0.16 * w.rnd())
      if (w.coarse < 3) w.stem(axis, 0.007, 0.002, bark, 0.5, 0.4)
      // The blades of a spray lie in one plane, tipped to one side.
      const tip = w.jit(0.8)
      const flat = V(-dir.z, 0, dir.x)
        .normalize()
        .multiplyScalar(Math.cos(tip))
        .add(V(0, Math.sin(tip), 0))
      const young = w.rnd(),
        brown = w.rnd() < 0.12 ? 0.6 : 0
      const n = 22
      for (let q = 0; q < n; q++) {
        if (!w.keep()) continue
        const s = (q + 0.6 * w.rnd()) / n
        const { p, d } = along(axis, s)
        const point = d
          .clone()
          .addScaledVector(flat, q > n - 2 ? 0 : (q % 2 ? 1 : -1) * (1.05 - 0.55 * s))
          .add(V(w.jit(0.14), -0.12 - 0.2 * s + w.jit(0.14), w.jit(0.14)))
          .normalize()
        const face = V(0, 0, 0)
          .crossVectors(point, flat)
          .cross(point)
          .cross(point)
          .add(V(w.jit(0.4), 0.3 + w.jit(0.3), w.jit(0.4)))
          .normalize()
        const access = 0.12 + 0.88 * smooth(0.95 * u * (0.5 + 0.5 * s) + 0.35 * t - 0.1)
        const blade = (0.15 + 0.07 * w.rnd()) * (1.2 - 0.55 * s)
        w.oval(
          p,
          point,
          face,
          blade,
          Math.max(0.032, 0.25 * blade),
          mix(mix(deep, fresh, 0.15 + 0.45 * young * s + 0.3 * u * w.rnd()), dry, brown * s),
          access,
          0.25 + 0.5 * u,
        )
      }
    }
  }
}

// A young thuja left to grow, 4 m high and 1.7 m across. Short boughs leave the
// stem all the way up, arch over and hang flat fans of scale leaves from their
// ends, so the outline is a ragged stack of tassels with light between them and
// the tip is thin. The two before the south wall of La Maîtrise, A47095.
function thuja(w: Weave) {
  const deep: Rgb = [0.034, 0.046, 0.026],
    fresh: Rgb = [0.2, 0.21, 0.115]
  const bark: Rgb = [0.1, 0.075, 0.052]
  const H = 4
  const trunk = shoot(w, V(0, 0, 0), up, H, 9, 0.02, 0)
  w.stem(trunk, 0.045, 0.005, bark, 0.5, 0.15)
  const boughs = 88
  for (let k = 0; k < boughs; k++) {
    const t = 0.03 + 0.95 * ((k + 0.7 * w.rnd()) / boughs)
    const a = k * 2.39996 + w.jit(0.5)
    // Whole boughs stand out or fall short of their neighbours.
    const reach = (0.74 * Math.pow(1 - t, 0.8) + 0.06) * (0.42 + 0.85 * w.rnd())
    const root = along(trunk, t).p
    const out = V(Math.cos(a), 0, Math.sin(a)),
      side = V(-out.z, 0, out.x)
    const lift = 0.36 + 0.5 * t + w.jit(0.3),
      bend = w.jit(0.2) * reach
    const bough = (u: number) =>
      root
        .clone()
        .addScaledVector(out, reach * u)
        .addScaledVector(side, bend * u * u)
        .add(V(0, reach * (lift * u - (0.16 + 0.16 * (1 - t)) * u ** 2.6), 0))
    w.stem([0, 0.35, 0.7, 1].map(bough), 0.004 + 0.006 * reach, 0.0018, bark, 0.42, 0.35)
    const fans = Math.round(6 + 15 * reach)
    for (let j = 0; j < fans; j++) {
      const u = 0.16 + (0.84 * (j + w.rnd())) / fans
      const hand = j % 2 ? 1 : -1
      const l =
        (0.12 + 0.17 * Math.sin(Math.PI * Math.min(0.95, 0.2 + 0.65 * u))) * (0.7 + 0.6 * w.rnd())
      const dir = out
        .clone()
        .multiplyScalar(0.5 + 0.5 * u)
        .addScaledVector(side, hand * (0.95 - 0.6 * u))
        .add(V(0, 0.12 - 0.35 * u * w.rnd(), 0))
        .normalize()
      const at = bough(u),
        flat = V(-dir.z, w.jit(0.5), dir.x).normalize()
      const droop = 0.2 + 0.7 * w.rnd()
      const n = Math.round(12 + 46 * l)
      for (let q = 0; q < n; q++) {
        if (!w.keep()) continue
        const s = (q + 0.6 * w.rnd()) / n
        const p = at
          .clone()
          .addScaledVector(dir, l * s)
          .add(V(0, -droop * l * s * s, 0))
        const point = dir
          .clone()
          .addScaledVector(flat, (q % 2 ? 1 : -1) * (0.85 - 0.5 * s))
          .add(V(0, -1.1 * droop * s + w.jit(0.15), 0))
          .normalize()
        const access = 0.14 + 0.86 * smooth(0.95 * u * (0.6 + 0.4 * s) + 0.3 * t - 0.1)
        w.oval(
          p,
          point,
          V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
          (0.046 + 0.026 * w.rnd()) * (1.1 - 0.35 * s),
          0.017,
          mix(deep, fresh, 0.55 * w.rnd() * u + 0.45 * s * u),
          access,
          0.2 + 0.5 * u,
        )
      }
    }
  }
}

// A stool of bamboo, 3.1 m high: canes that rise straight and nod at the top
// under fans of narrow leaves, as along the paling in A45712S.
function bamboo(w: Weave) {
  const old: Rgb = [0.1, 0.13, 0.05],
    young: Rgb = [0.27, 0.32, 0.13]
  const canes = 13
  for (let k = 0; k < canes; k++) {
    const a = k * 2.39996 + w.jit(0.5),
      r = 0.34 * Math.sqrt((k + 0.5) / canes)
    const tall = 3.1 * (0.6 + 0.42 * w.rnd())
    const lean = 0.05 + 0.17 * w.rnd()
    const from = V(Math.cos(a) * r, 0, Math.sin(a) * r)
    const nod = 0.13 + 0.2 * w.rnd()
    const cane = (t: number) =>
      from
        .clone()
        .add(
          V(
            Math.cos(a) * tall * (lean * t + nod * t ** 4),
            tall * (t - 0.13 * t ** 5),
            Math.sin(a) * tall * (lean * t + nod * t ** 4),
          ),
        )
    w.stem([0, 0.35, 0.65, 0.85, 1].map(cane), 0.0085, 0.0025, [0.3, 0.31, 0.13], 0.6, 0.4)
    const nodes = 21
    for (let i = 0; i < nodes; i++) {
      const t = 0.16 + (0.84 * (i + 0.6 * w.rnd())) / nodes
      const p = cane(t)
      const b = i * 2.6 + a + w.jit(0.7)
      const l =
        (0.16 + 0.32 * Math.sin(Math.PI * Math.min(0.95, 0.15 + t * 0.8))) * (0.6 + 0.7 * w.rnd())
      const end = p.clone().add(V(Math.cos(b) * l, 0.35 * l, Math.sin(b) * l))
      if (w.coarse < 3)
        w.stem(
          [
            p,
            p
              .clone()
              .lerp(end, 0.55)
              .add(V(0, 0.05 * l, 0)),
            end,
          ],
          0.002,
          0.0009,
          [0.22, 0.25, 0.1],
          0.6,
          0.5,
        )
      const fans = 13
      for (let j = 0; j < fans; j++) {
        if (!w.keep()) continue
        const s = 0.25 + (0.75 * (j + w.rnd())) / fans
        const at = p
          .clone()
          .lerp(end, s)
          .add(V(w.jit(0.02), w.jit(0.02), w.jit(0.02)))
        const c = b + (j % 2 ? 1 : -1) * (0.35 + 0.8 * w.rnd())
        // Leaves hang from the tip of the twig.
        const point = V(Math.cos(c), -0.25 - 0.75 * w.rnd(), Math.sin(c)).normalize()
        const rim = Math.hypot(at.x, at.z) / 0.75
        const access = 0.15 + 0.85 * smooth(0.5 * t + 0.6 * rim)
        w.oval(
          at,
          point,
          V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
          0.095 + 0.06 * w.rnd(),
          0.019,
          mix(old, young, w.rnd() * 0.75 + 0.25 * t),
          access,
          0.4 + 0.5 * t,
        )
      }
    }
  }
}

// A young tree of about four metres, a year or two after it was planted: a thin pale
// trunk, steep bare limbs, and small leaves only towards their ends (A45712S).
function sapling(w: Weave) {
  const bark: Rgb = [0.3, 0.275, 0.225],
    old: Rgb = [0.06, 0.08, 0.038],
    young: Rgb = [0.145, 0.172, 0.074]
  const trunk = shoot(w, V(0, 0, 0), V(w.jit(0.06), 1, w.jit(0.06)), 4, 9, 0.05, 0)
  w.stem(trunk, 0.019, 0.004, bark, 0.85, 0.15)
  const limbs = 17
  for (let k = 0; k < limbs; k++) {
    const t = 0.24 + (0.74 * (k + 0.7 * w.rnd())) / limbs
    const { p } = along(trunk, t)
    const a = k * 2.39996 + w.jit(0.6)
    const long = (1.7 - 1.25 * t) * (0.75 + 0.5 * w.rnd())
    const limb = shoot(w, p, V(Math.cos(a), 1.15 + 0.7 * w.rnd(), Math.sin(a)), long, 6, 0.1, -0.02)
    w.stem(limb, 0.0075 * (1.2 - 0.6 * t), 0.0022, bark, 0.8, 0.35)
    for (let i = 0; i < 8; i++) {
      const s = 0.3 + (0.7 * (i + w.rnd())) / 8
      const from = along(limb, s)
      const b = a + (i % 2 ? 1 : -1) * (0.5 + 0.7 * w.rnd())
      const twig = shoot(
        w,
        from.p,
        V(Math.cos(b), 0.5 + 0.7 * w.rnd(), Math.sin(b)),
        0.14 + 0.26 * w.rnd(),
        4,
        0.14,
        0.04,
      )
      if (w.coarse < 3) w.stem(twig, 0.0026, 0.0011, bark, 0.75, 0.5)
      const leaves = 15
      for (let j = 0; j < leaves; j++) {
        if (!w.keep()) continue
        const at = along(twig, 0.25 + (0.75 * (j + 0.6)) / leaves)
        const c = b + (j % 2 ? 1 : -1) * (0.5 + 0.8 * w.rnd())
        w.oval(
          at.p,
          V(Math.cos(c), w.jit(0.6) - 0.2, Math.sin(c)).normalize(),
          V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
          0.055 + 0.035 * w.rnd(),
          0.032,
          mix(old, young, w.rnd()),
          0.55 + 0.45 * s,
          0.6,
        )
      }
    }
  }
}

// A tile of clipped box, 34 cm across, lying in the plane of the cut. Tiles
// are turned to face out from the hedge. Shoots have grown out unevenly since
// the shears passed.
function box(w: Weave, tiny = false) {
  // Dark and small-leaved. Only the ends that grew since the shears are pale.
  // Greyer than one expects: beside pale stone the plates have blue at .9 of green, and sunlit box
  // is a fifth as bright as the stone (A45607S, A45409S).
  const dark: Rgb = [0.043, 0.056, 0.032],
    fresh: Rgb = [0.175, 0.2, 0.114]
  // Old leaves inside the hedge close the gaps between the shoots. Where a tile is turned over an
  // arris they may not look out past its shoots, or black sheets stand on the hedge (A45607S).
  for (let i = 0; i < 12; i++) {
    w.keep()
    const a = i * 2.39996,
      r = 0.13 * Math.sqrt((i + 0.5) / 12)
    const turn = w.jit(3.1)
    const along = V(Math.cos(turn), w.jit(0.2), Math.sin(turn)).normalize()
    w.oval(
      V(Math.cos(a) * r, (tiny ? -0.07 : -0.048) + w.jit(0.012), Math.sin(a) * r).addScaledVector(
        along,
        tiny ? -0.03 : -0.035,
      ),
      along,
      V(w.jit(0.25), 1, w.jit(0.25)).normalize(),
      tiny ? 0.06 : 0.07,
      tiny ? 0.045 : 0.052,
      mix(dark, fresh, 0.08 + 0.12 * w.rnd()),
      0.14,
      0,
    )
  }
  const shoots = tiny ? 62 : 38
  for (let i = 0; i < shoots; i++) {
    const a = i * 2.39996,
      r = 0.18 * Math.sqrt((i + 0.5) / shoots)
    const x = Math.cos(a) * r + w.jit(0.015),
      z = Math.sin(a) * r + w.jit(0.015)
    const stray = w.rnd() < 0.13 ? 0.02 + 0.035 * w.rnd() : 0
    const tall = 0.045 + 0.03 * w.rnd() + stray
    const dir = V(w.jit(0.5), 1, w.jit(0.5)).normalize()
    const young = w.rnd()
    for (let j = 0; j < 9; j++) {
      if (!w.keep()) continue
      const t = (j + w.rnd()) / 9
      const b = j * 2.4 + i
      const out = V(Math.cos(b), 0.5 + 0.6 * t, Math.sin(b)).normalize()
      const at = V(x, -0.03, z).addScaledVector(dir, (tall + 0.03) * t)
      w.oval(
        at,
        out,
        V(w.jit(0.5) - 0.4 * Math.cos(b), 1, w.jit(0.5) - 0.4 * Math.sin(b)).normalize(),
        (tiny ? 0.68 : 1) * (0.0205 + 0.0075 * w.rnd()),
        tiny ? 0.0098 : 0.0128,
        mix(dark, fresh, 0.75 * t * t * young * young + 0.25 * w.rnd() * t + (stray ? 0.3 * t : 0)),
        0.2 + 0.8 * t,
        0.12 * t,
      )
    }
  }
}
// A whole ball of small-leaved box, 37 cm across and cut with shears. The
// leaves close over a dark heart, some cut edges standing just proud. A45420S.
export const ballRadius = 0.185
function ball(w: Weave) {
  const dark: Rgb = [0.03, 0.055, 0.02],
    fresh: Rgb = [0.15, 0.2, 0.065]
  // Old leaves lie flat round the heart and close it.
  const inner = 60
  w.rank = -1
  for (let i = 0; i < inner; i++) {
    const level = 1 - (2 * (i + 0.5)) / inner,
      a = i * 2.39996,
      round = Math.sqrt(1 - level * level)
    const out = V(round * Math.cos(a), level, round * Math.sin(a))
    const flat = V(w.jit(1), w.jit(1), w.jit(1)).cross(out).normalize()
    const long = 1.1
    w.oval(
      out
        .clone()
        .multiplyScalar(0.87 * ballRadius)
        .addScaledVector(flat, -0.05 * long),
      flat,
      out,
      0.1 * long,
      0.085 * long,
      mix(dark, fresh, 0.1 * w.rnd()),
      0.3,
      0,
    )
  }
  const leaves = 1500
  for (let i = 0; i < leaves; i++) {
    if (!w.keep()) continue
    const level = 1 - (2 * (i + 0.5)) / leaves,
      a = i * 2.39996
    const round = Math.sqrt(1 - level * level)
    const from = V(round * Math.cos(a), level, round * Math.sin(a))
    // Sparse growth and shade at the foot, new leaves over the top.
    const deep = w.rnd() ** 2
    const lump = 1 + 0.025 * Math.sin(5 * from.x + 2) * Math.sin(6 * from.z) + 0.02 * Math.sin(7 * level)
    const along = V(w.jit(1), w.jit(1) + 0.3, w.jit(1))
      .addScaledVector(from, 0.45)
      .normalize()
    const face = from.clone().add(V(w.jit(0.75), w.jit(0.75), w.jit(0.75)))
    w.oval(
      from.clone().multiplyScalar(ballRadius * lump * (0.985 - 0.1 * deep)),
      along,
      face.normalize(),
      0.019 + 0.007 * w.rnd(),
      0.0125,
      mix(dark, fresh, (1 - deep) * (0.35 + 0.65 * w.rnd()) * (0.65 + 0.35 * level)),
      (1 - 0.7 * deep) * (0.75 + 0.25 * level),
      0.02,
    )
  }
}
// A tile of yew or thuja, 40 cm across: short feathery sprays, all rising.
function yew(w: Weave) {
  // Nearly black, with as much blue as green (A45500, A47055S).
  const deep: Rgb = [0.024, 0.036, 0.03],
    fresh: Rgb = [0.074, 0.1, 0.08]
  const sprays = 17
  for (let i = 0; i < sprays; i++) {
    const a = i * 2.39996,
      r = 0.2 * Math.sqrt((i + 0.5) / sprays)
    const from = V(Math.cos(a) * r, -0.05, Math.sin(a) * r)
    const dir = V(w.jit(0.6), 1, w.jit(0.6)).normalize()
    const l = 0.1 + 0.09 * w.rnd()
    const side = V(dir.z, 0.3, -dir.x).cross(dir).normalize().applyAxisAngle(dir, w.jit(3))
    for (let j = 0; j < 13; j++) {
      if (!w.keep()) continue
      const t = (j + 0.6 * w.rnd()) / 13
      const out = dir
        .clone()
        .addScaledVector(side, (j % 2 ? 1 : -1) * (1 - 0.5 * t))
        .normalize()
      w.oval(
        from.clone().addScaledVector(dir, l * t),
        out,
        V(w.jit(0.6), 1, w.jit(0.6)).normalize(),
        0.052 * (1.2 - 0.5 * t),
        0.0125,
        mix(deep, fresh, t * (0.35 + 0.6 * w.rnd())),
        0.15 + 0.85 * t,
        0.25 * t,
      )
    }
  }
}
// Grass, on tiles 60 cm square. Every blade has a rank from 0 to 1, and the
// shader lets the blades down one by one as the visitor walks away, last rank
// first, while the others broaden to keep the same cover. A coarser level is
// the same tile without the blades that are down by then, so nothing changes
// when the levels do. The normal carries the side of the blade and its rank.
const swathe = { near: 1, middle: 0.135, far: 0.041 }
const share = (w: Weave) => (w.coarse > 9 ? swathe.far : w.coarse > 1 ? swathe.middle : swathe.near)

// Mown turf. It grows in tufts that lean together, some longer than others,
// with dry blades among the green (A47096S).
function sward(w: Weave) {
  w.low = 1
  const tufts = Array.from({ length: 46 }, () => ({
    x: w.jit(0.3),
    z: w.jit(0.3),
    lean: V(w.jit(0.016), 0, w.jit(0.016)),
    tall: 0.72 + 0.62 * w.rnd() ** 1.6,
    dry: w.rnd(),
  }))
  const shade: Rgb = [0.075, 0.085, 0.03]
  const count = 3400
  for (let i = 0; i < count * share(w); i++) {
    const rank = i / count
    const tuft = tufts[Math.floor(w.rnd() * tufts.length)]
    // A third stands between the tufts.
    const loose = w.rnd() < 0.34
    const reach = 0.075 * Math.sqrt(w.rnd()),
      way = w.rnd() * 6.3
    const inside = (v: number) => Math.min(0.31, Math.max(-0.31, v))
    const at = loose
      ? V(w.jit(0.31), -0.004, w.jit(0.31))
      : V(inside(tuft.x + reach * Math.cos(way)), -0.004, inside(tuft.z + reach * Math.sin(way)))
    const a = w.rnd() * 6.3,
      h = (0.019 + 0.016 * w.rnd() + 0.02 * w.rnd() ** 5) * (loose ? 0.8 : tuft.tall)
    const half = 0.0018 + 0.0012 * w.rnd()
    const side = V(Math.cos(a), 0, Math.sin(a))
    // Many lie over their neighbours, trodden or cut and fallen, and close the
    // turf. Upright blades alone look like a brush.
    const fallen = w.rnd() < 0.42 ? 0.35 + 0.65 * w.rnd() : 0
    const falls = w.rnd() * 6.3
    const tip = at
      .clone()
      .add(V(w.jit(0.017), h * (1 - 0.62 * fallen), w.jit(0.017)))
      .addScaledVector(tuft.lean, loose ? 0 : 1)
      .add(V(Math.cos(falls) * 0.045 * fallen, 0, Math.sin(falls) * 0.045 * fallen))
    // Several grasses grow together: a deep blue-green one, a fresh one and a
    // yellower one. Every blade also turns another side to the light.
    const sort = w.rnd()
    const green = mix(
      sort < 0.3 ? [0.2, 0.3, 0.165] : sort < 0.75 ? [0.27, 0.35, 0.13] : [0.36, 0.38, 0.14],
      sort < 0.3 ? [0.38, 0.5, 0.27] : sort < 0.75 ? [0.47, 0.56, 0.22] : [0.59, 0.59, 0.27],
      w.rnd(),
    )
    const c =
      w.rnd() < 0.02 + 0.05 * tuft.dry ? mix([0.44, 0.42, 0.22], [0.6, 0.56, 0.33], w.rnd()) : green
    const low = mix(c, shade, 0.22)
    const root = w.blade(at, side, -half, rank, low, 0.45, 0, 0)
    w.blade(at, side, half, rank, low, 0.45, 0, 0)
    w.blade(tip, side, 0, rank, c, 1, 0.1, 1)
    w.index.push(root, root + 1, root + 2)
  }
}

// Uncut grass on the same tiles. Blades arch over in tufts that lean together
// and a few stalks stand above them in seed (A45691).
function rough(w: Weave) {
  w.low = 0.8
  const tufts = Array.from({ length: 30 }, () => ({
    x: w.jit(0.3),
    z: w.jit(0.3),
    way: w.rnd() * 6.3,
    lean: 0.012 + 0.055 * w.rnd(),
    tall: 0.62 + 1.05 * w.rnd() ** 2,
    pale: w.rnd(),
  }))
  const shade: Rgb = [0.03, 0.045, 0.014]
  const blade = (at: T.Vector3, h: number, bend: T.Vector3, half: number, c: Rgb, rank: number) => {
    const a = Math.atan2(bend.x, bend.z) + w.jit(0.9)
    const side = V(Math.cos(a), 0, -Math.sin(a))
    const middle = at.clone().addScaledVector(bend, 0.3)
    middle.y += 0.66 * h
    const tip = at.clone().add(bend)
    tip.y += h
    const low = mix(c, shade, 0.65)
    const v = w.blade(at, side, -half, rank, low, 0.3, 0, 0)
    w.blade(at, side, half, rank, low, 0.3, 0, 0)
    w.blade(middle, side, -0.8 * half, rank, c, 0.8, 0.1, 0.5)
    w.blade(middle, side, 0.8 * half, rank, c, 0.8, 0.1, 0.5)
    w.blade(tip, side, 0, rank, mix(c, [0.5, 0.52, 0.26], 0.3), 1, 0.3, 1)
    w.index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3, v + 2, v + 3, v + 4)
  }
  const inside = (v: number) => Math.min(0.31, Math.max(-0.31, v))
  const count = 2800
  for (let i = 0; i < count * share(w); i++) {
    const tuft = tufts[Math.floor(w.rnd() * tufts.length)]
    const loose = w.rnd() < 0.3
    const reach = 0.085 * Math.sqrt(w.rnd()),
      way = w.rnd() * 6.3
    const at = loose
      ? V(w.jit(0.31), -0.006, w.jit(0.31))
      : V(inside(tuft.x + reach * Math.cos(way)), -0.006, inside(tuft.z + reach * Math.sin(way)))
    const h = (0.034 + 0.036 * w.rnd()) * (loose ? 0.75 : tuft.tall)
    const bend = V(Math.cos(tuft.way), 0, Math.sin(tuft.way))
      .multiplyScalar(loose ? 0.006 : tuft.lean)
      .add(V(w.jit(0.024), 0, w.jit(0.024)))
    const c =
      w.rnd() < 0.05
        ? mix([0.36, 0.34, 0.17], [0.52, 0.48, 0.28], w.rnd())
        : mix([0.085, 0.115, 0.045], [0.36, 0.39, 0.19], 0.45 * w.rnd() + 0.55 * tuft.pale ** 1.5)
    blade(at, h, bend, 0.0017 + 0.0011 * w.rnd(), c, i / count)
  }
  // Seed heads, a loose spindle on a thin stalk.
  if (w.coarse > 1) return
  for (let i = 0; i < 7; i++) {
    const at = V(w.jit(0.3), 0, w.jit(0.3)),
      h = 0.11 + 0.09 * w.rnd()
    const bend = V(w.jit(0.05), 0, w.jit(0.05))
    blade(at, h, bend, 0.0009, [0.36, 0.37, 0.18], 0.4)
    for (let k = 0; k < 7; k++) {
      const t = 0.72 + 0.045 * k
      const seed = at.clone().addScaledVector(bend, t * t)
      seed.y += h * t
      blade(seed, 0.016, V(w.jit(0.012), 0, w.jit(0.012)), 0.0011, [0.42, 0.38, 0.22], 0.4)
    }
  }
}

// A shrub pressed down on one side, by the woman with the sword in A45568S. Its stems
// leave a clump at the origin, run out along +x close over the turf and rise, bare and
// pale for the first half and in full leaf beyond. A metre high and two metres long.
function sprawl(w: Weave) {
  const bark: Rgb = [0.2, 0.165, 0.12],
    grey: Rgb = [0.3, 0.26, 0.2]
  const dark: Rgb = [0.045, 0.062, 0.028],
    fresh: Rgb = [0.15, 0.175, 0.07],
    tip: Rgb = [0.25, 0.24, 0.13]
  const stems = 58
  for (let k = 0; k < stems; k++) {
    const t = (k + 0.5) / stems,
      yaw = 0.42 * Math.sin(k * 2.39996) + w.jit(0.18)
    // The first stems lie on the grass, the last stand highest and are shorter.
    const rise = -0.08 + 0.42 * t * t + 0.12 * w.rnd()
    const length = (1.62 - 0.2 * t) * (0.78 + 0.26 * w.rnd())
    const root = V(
      0.55 * w.rnd() * w.rnd(),
      0.03 + 0.42 * t * (0.4 + 0.6 * w.rnd()),
      0.7 * Math.sin(k * 1.7),
    )
    const path = shoot(
      w,
      root,
      V(Math.cos(yaw), rise + 0.16, Math.sin(yaw) - 0.18 * root.z),
      length,
      9,
      0.11,
      0.022,
    )
    path.forEach((q) => (q.y = Math.max(0.025, q.y)))
    w.stem(path, 0.0065 + 0.005 * w.rnd(), 0.0025, mix(bark, grey, w.rnd()), 0.75, 0.35)
    // Short dead side twigs on the bare half. From afar they are not drawn, but
    // still take their numbers, or every leaf after them would move.
    for (let i = 0; i < 4; i++) {
      const { p, d } = along(path, 0.12 + 0.4 * w.rnd())
      const twig = shoot(
        w,
        p,
        d.clone().add(V(w.jit(0.7), 0.35 + w.jit(0.5), w.jit(0.7))),
        0.12 + 0.24 * w.rnd(),
        3,
        0.25,
        0,
      )
      if (w.coarse < 3) w.stem(twig, 0.0035, 0.001, bark, 0.7, 0.5)
    }
    const shoots = 20
    for (let i = 0; i < shoots; i++) {
      const at = 0.42 + 0.58 * ((i + w.rnd()) / shoots) ** 0.8
      const { p, d } = along(path, at)
      if (smooth((p.x - 0.55) / 0.75) < w.rnd()) continue
      const b = i * 2.39996 + k
      const twig = shoot(
        w,
        p,
        V(0.25 * Math.cos(b), 0.4 + 0.5 * w.rnd(), Math.sin(b)).addScaledVector(d, 0.6),
        0.14 + 0.24 * w.rnd(),
        4,
        0.2,
        0.05,
      )
      if (w.coarse < 3) w.stem(twig, 0.0025, 0.001, bark, 0.6, 0.4)
      const flat = V(-Math.sin(b), w.jit(0.5), Math.cos(b)).normalize(),
        young = w.rnd()
      const leaves = 12
      for (let j = 0; j < leaves; j++) {
        if (!w.keep()) continue
        const s = j === leaves - 1 ? 1 : (j + 0.4 + 0.5 * w.rnd()) / leaves
        const spot = along(twig, s)
        const point = spot.d
          .clone()
          .multiplyScalar(0.6 + 0.5 * s + w.jit(0.3))
          .addScaledVector(flat, j === leaves - 1 ? 0 : j % 2 ? 1 : -1)
          .add(V(w.jit(0.3), -0.2 + w.jit(0.4), w.jit(0.3)))
          .normalize()
        const face = V(w.jit(0.5), 1, w.jit(0.5)).addScaledVector(spot.d, 0.4).normalize()
        const access = 0.15 + 0.85 * smooth(0.75 * spot.p.y + 0.4 * at + 0.15 * s - 0.05)
        const size = 0.7 + 0.6 * w.rnd()
        w.oval(
          spot.p,
          point,
          face,
          0.047 * size,
          0.024 * size,
          mix(
            mix(dark, fresh, 0.55 * young * s + 0.3 * access),
            tip,
            0.7 * smooth(1.6 * young * s - 0.7),
          ),
          access,
          0.4,
        )
      }
    }
  }
}
const olive: Habit = {
  height: 3.7,
  spread: 1.5,
  leaders: 19,
  shoots: 46,
  leaves: 21,
  length: 0.062,
  width: 0.025,
  // Olive and dusty beside the pale wall, not grass green (A47096S).
  dark: [0.05, 0.07, 0.033],
  fresh: [0.135, 0.165, 0.07],
  bare: 0.1,
  upright: 0.8,
  depth: 0.45,
}
// Pelargoniums whose leaves are broad, pale and nearly level.
const broad = {
  shoots: 6,
  pale: true,
  lean: 1.3,
  leaves: 20,
  leaf: 0.037,
  height: 0.21,
  dark: [0.075, 0.1, 0.062],
  fresh: [0.21, 0.255, 0.172],
} as const
const silver = {
  shoots: 7,
  leaves: 15,
  leaf: 0.043,
  height: 0.27,
  dark: [0.06, 0.092, 0.042],
  fresh: [0.16, 0.2, 0.095],
  margin: [0.36, 0.37, 0.24],
} as const
const species = {
  pelargonium: { grow: (w: Weave) => pelargonium(w), fine: 3, near: 7.5, coarse: 3, forms: 4 },
  leggy: { grow: leggy, fine: 4, near: 14, coarse: 3, forms: 5 },
  // A cutting that has just taken. A45691, in the pot nearest the camera.
  cutting: {
    grow: (w: Weave) => pelargonium(w, { shoots: 2, heads: 0, leaves: 4, height: 0.09, lean: 0.6 }),
    fine: 4,
    near: 12,
    coarse: 2,
    forms: 1,
  },
  // Between flushes, and the fringe that hangs over a rim.
  foliage: { grow: (w: Weave) => pelargonium(w, { heads: 0 }), fine: 3, near: 7.5, coarse: 3, forms: 3 },
  // Broad dark red leaves in low tufts, probably iresine. A47058S.
  claret: {
    grow: (w: Weave) =>
      pelargonium(w, {
        heads: 0,
        height: 0.24,
        leaf: 0.034,
        dark: [0.034, 0.015, 0.015],
        fresh: [0.075, 0.032, 0.026],
      }),
    fine: 3,
    near: 7.5,
    coarse: 3,
    forms: 3,
  },
  // The pale broad-leaved kind of A45549S, seen from the kerb. The heads of
  // `carpet` are few, and `pallid` has none.
  carpet: {
    grow: (w: Weave) => pelargonium(w, { ...broad, heads: 1 }),
    fine: 1.9,
    near: 5.5,
    coarse: 2,
    forms: 4,
  },
  // Many small heads over the same leaves. A47222.
  cream: {
    grow: (w: Weave) => pelargonium(w, { ...broad, heads: 3 }),
    fine: 2.8,
    near: 7.5,
    coarse: 2.6,
    forms: 4,
  },
  pallid: {
    grow: (w: Weave) => pelargonium(w, { ...broad, heads: 0 }),
    fine: 1.9,
    near: 5.5,
    coarse: 2,
    forms: 4,
  },
  // Green leaves with a wide cream edge (A46203S).
  edged: {
    grow: (w: Weave) => pelargonium(w, { ...silver, heads: 3 }),
    fine: 2.8,
    near: 8,
    coarse: 2.6,
    forms: 5,
  },
  edgedLeaf: {
    grow: (w: Weave) => pelargonium(w, { ...silver, heads: 0 }),
    fine: 2.8,
    near: 8,
    coarse: 2.6,
    forms: 4,
  },
  // The same with narrow dull edges, few leaves on bare upright stems, so that light falls
  // through between them (A47087S).
  slimEdged: {
    grow: (w: Weave) =>
      pelargonium(w, {
        ...silver,
        shoots: 5,
        leaves: 15,
        leaf: 0.052,
        height: 0.29,
        heads: 2,
        lean: 0.85,
        margin: [0.2, 0.22, 0.135],
        loose: true,
      }),
    fine: 2.8,
    near: 8,
    coarse: 2.6,
    forms: 5,
  },
  lobelia: { grow: lobelia, fine: 1.8, near: 4.5, coarse: 4, forms: 3 },
  ageratum: { grow: ageratum, fine: 2.4, near: 8, coarse: 4, forms: 3 },
  salvia: { grow: salvia, fine: 3, near: 10, coarse: 4, forms: 4 },
  bloodleaf: { grow: bloodleaf, fine: 2.6, near: 8, coarse: 2.6, forms: 3 },
  plumleaf: { grow: (w: Weave) => bloodleaf(w, true), fine: 2.6, near: 8, coarse: 2.6, forms: 3 },
  // Taller, broader and foxy, with olive leaves among the red. A45409S.
  foxleaf: { grow: (w: Weave) => bloodleaf(w, false, true), fine: 2.6, near: 8, coarse: 2.6, forms: 5 },
  perilla: { grow: perilla, fine: 3, near: 9, coarse: 2, forms: 5 },
  sprig: { grow: sprig, fine: 2.4, near: 9, coarse: 3, forms: 5 },
  trailer: { grow: trailer, fine: 2.4, near: 9, coarse: 3, forms: 4 },
  feather: { grow: feather, fine: 1.7, near: 4.5, coarse: 2.2, forms: 4 },
  // The same tufts in cream and grey-green. A47965S, A47983.
  creamleaf: {
    grow: (w: Weave) => feather(w, [0.24, 0.28, 0.14], [0.64, 0.62, 0.42]),
    near: 6,
    coarse: 2.2,
    forms: 4,
  },
  // Golden feverfew, clipped low along a lawn. A47055S.
  goldleaf: {
    grow: (w: Weave) => feather(w, [0.23, 0.27, 0.07], [0.66, 0.66, 0.27]),
    near: 6,
    coarse: 2.2,
    forms: 4,
  },
  marguerite: { grow: marguerite, fine: 2, near: 5, plain: 10, coarse: 2.4, forms: 6 },
  snapdragon: { grow: snapdragon, fine: 2, near: 5, plain: 10, coarse: 2.6, forms: 6 },
  broadleaf: { grow: broadleaf, fine: 3, near: 9, coarse: 2, forms: 5 },
  canna: { grow: canna, fine: 3, near: 10, coarse: 2.4, forms: 4 },
  copperleaf: { grow: copperleaf, fine: 3, near: 8, coarse: 2.6, forms: 5 },
  begonia: { grow: begonia, fine: 3, near: 8, coarse: 3, forms: 5 },
  dahlia: { grow: dahlia, fine: 3, near: 8, coarse: 4, forms: 4 },
  standardRose: { grow: standardRose, fine: 1.9, near: 3.2, plain: 9, coarse: 3, forms: 3 },
  youngStandard: { grow: youngStandard, fine: 1.8, near: 3.4, plain: 9, coarse: 2.6, forms: 6 },
  lowRose: { grow: lowRose, fine: 1.6, near: 3, plain: 7, coarse: 2.4, forms: 6 },
  daisy: { grow: daisy, fine: 2.6, near: 9, coarse: 3, forms: 3 },
  // The dwarf kind, with leaves of a centimetre and a half. A45409S.
  dwarfBox: { grow: (w: Weave) => box(w, true), reach: 1.5, near: 4.5, whole: 6, coarse: 2.2, forms: 3 },
  box: { grow: (w: Weave) => box(w), reach: 1.5, near: 2.5, whole: 3.5, coarse: 2.5, forms: 3 },
  edging: { grow: edging, near: 4.5, coarse: 2.6, forms: 6 },
  yew: { grow: yew, reach: 2, near: 8, whole: 5.5, coarse: 3, forms: 3 },
  ivy: { grow: ivy, fine: 2.4, near: 8, coarse: 3.4, forms: 4 },
  olive: { grow: (w: Weave) => shrub(w, olive), reach: 4.6, near: 13, whole: 9, coarse: 3.4, forms: 2 },
  // The same loose habit with bronze young growth.
  // Oleander, open and loose, its long narrow leaves pale in the sun. A46198.
  oleander: {
    grow: (w: Weave) =>
      shrub(w, {
        ...olive,
        height: 3,
        spread: 1.35,
        leaders: 13,
        shoots: 34,
        leaves: 24,
        length: 0.125,
        width: 0.021,
        dark: [0.06, 0.085, 0.045],
        fresh: [0.27, 0.31, 0.17],
        bare: 0.22,
      }),
    reach: 4,
    near: 13,
    whole: 9,
    coarse: 3.4,
    forms: 3,
  },
  bronze: {
    grow: (w: Weave) =>
      shrub(w, {
        ...olive,
        height: 3.9,
        length: 0.06,
        width: 0.023,
        upright: 1.05,
        dark: [0.036, 0.042, 0.025],
        fresh: [0.088, 0.09, 0.05],
        tip: [0.125, 0.085, 0.052],
      }),
    reach: 4.6,
    near: 13,
    whole: 9,
    coarse: 3.4,
    forms: 2,
  },
  sprawl: { grow: sprawl, reach: 3, near: 10, whole: 8, coarse: 3, forms: 1 },
  // Dark evergreen thicket, laurel or aucuba by its long glossy leaves.
  laurel: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 2.3,
        spread: 0.95,
        leaders: 13,
        shoots: 20,
        leaves: 13,
        length: 0.1,
        width: 0.036,
        dark: [0.028, 0.037, 0.021],
        fresh: [0.07, 0.083, 0.044],
        bare: 0.08,
        upright: 0.85,
      }),
    reach: 3.6,
    near: 13,
    whole: 9,
    coarse: 2.6,
    forms: 2,
  },
  // A tall broad-leaved shrub on a dozen bare canes, its leaves in the upper half
  // only: before the low wing of the Japanese house (A45712S).
  caned: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 4.2,
        spread: 1.15,
        leaders: 15,
        shoots: 24,
        leaves: 14,
        length: 0.095,
        width: 0.036,
        dark: [0.04, 0.056, 0.029],
        fresh: [0.115, 0.14, 0.062],
        bare: 0.36,
        upright: 0.5,
        sag: 0.035,
        bark: [0.21, 0.185, 0.145],
      }),
    reach: 4.6,
    near: 13,
    whole: 9,
    coarse: 3.4,
    forms: 2,
  },
  // Privet let go: thin dark canes, bare below, with small dark leaves that leave gaps. A45637.
  canes: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 1.15,
        spread: 0.42,
        leaders: 6,
        shoots: 15,
        leaves: 10,
        length: 0.044,
        width: 0.021,
        dark: [0.056, 0.076, 0.038],
        fresh: [0.15, 0.182, 0.08],
        bare: 0.27,
        upright: 0.75,
        bark: [0.06, 0.05, 0.04],
      }),
    reach: 4.6,
    near: 13,
    whole: 9,
    coarse: 3,
    forms: 4,
  },
  // One bunch of cherry laurel, for a clipped shape seen from close by. The long
  // leaves stand up and outward from the cut. A45582.
  laurelSprig: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.17,
        spread: 0.24,
        leaders: 2,
        shoots: 4,
        leaves: 8,
        length: 0.082,
        width: 0.029,
        dark: [0.034, 0.048, 0.033],
        fresh: [0.115, 0.145, 0.092],
        bare: 0,
        upright: 1,
        depth: 0.4,
      }),
    // Blunt leaves as far as their outline can be told.
    fine: 2.6,
    near: 3,
    plain: 12,
    coarse: 2.4,
    forms: 5,
  },
  // The same of a bay grown as a ball on a stem, its new leaves light. A45563S.
  baySprig: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.17,
        spread: 0.24,
        leaders: 2,
        shoots: 4,
        leaves: 11,
        length: 0.062,
        width: 0.023,
        dark: [0.072, 0.096, 0.047],
        fresh: [0.17, 0.203, 0.09],
        tip: [0.25, 0.285, 0.125],
        bare: 0,
        upright: 1,
        depth: 0.4,
      }),
    // Blunt leaves as far as their outline can be told.
    fine: 2.6,
    near: 3,
    plain: 12,
    coarse: 2.4,
    forms: 5,
  },
  // A tall, airy screen of small leaves behind a trellis. A47096S, A45568S.
  screen: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 2.4,
        spread: 0.8,
        leaders: 15,
        shoots: 28,
        leaves: 19,
        length: 0.042,
        width: 0.018,
        dark: [0.046, 0.058, 0.034],
        fresh: [0.09, 0.098, 0.056],
        tip: [0.15, 0.13, 0.08],
        bare: 0.06,
        upright: 0.85,
      }),
    reach: 4.6,
    near: 13,
    whole: 9,
    coarse: 3.2,
    forms: 3,
  },
  // A chest-high mass of small dark leaves, bronzed where it grows. A47095, from
  // across the road, so the full form is kept to 24 m.
  thicket: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 1.3,
        spread: 0.72,
        leaders: 19,
        shoots: 24,
        leaves: 16,
        length: 0.04,
        width: 0.02,
        dark: [0.05, 0.068, 0.034],
        fresh: [0.17, 0.2, 0.095],
        tip: [0.18, 0.185, 0.085],
        bare: 0.02,
        upright: 0.72,
        sag: 0.03,
      }),
    near: 24,
    coarse: 2.6,
    forms: 3,
  },
  // Small round leaves on wiry shoots that spring out of the mass.
  privet: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.92,
        spread: 1.05,
        leaders: 17,
        shoots: 20,
        leaves: 17,
        length: 0.036,
        width: 0.021,
        dark: [0.055, 0.074, 0.034],
        fresh: [0.135, 0.16, 0.074],
        bare: 0.03,
        upright: 0.5,
        sag: 0.04,
      }),
    reach: 3.6,
    near: 13,
    whole: 9,
    coarse: 3.4,
    forms: 2,
  },
  // Low, with orange and white flowers at the foot of the front shaft.
  bedding: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.62,
        spread: 0.55,
        leaders: 11,
        shoots: 11,
        leaves: 11,
        length: 0.058,
        width: 0.026,
        dark: [0.06, 0.09, 0.03],
        fresh: [0.135, 0.19, 0.05],
        tip: [0.24, 0.25, 0.1],
        bloom: 0.14,
      }),
    reach: 3.6,
    near: 13,
    whole: 9,
    coarse: 2.6,
    forms: 2,
  },
  // The close bushy row on Pomone's terraces: blunt leaves to the foot, upright,
  // and here and there a dull pink flower. A45587S and A47152S. Dark olive, a third as
  // bright as the sunlit wall under it (A47096S).
  garland: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.56,
        spread: 0.4,
        leaders: 13,
        shoots: 12,
        leaves: 13,
        length: 0.056,
        width: 0.034,
        dark: [0.024, 0.03, 0.017],
        fresh: [0.058, 0.063, 0.037],
        tip: [0.095, 0.1, 0.06],
        bare: 0.04,
        upright: 0.85,
        sag: 0.02,
        // From afar the few flowers grew into one red edge that no plate shows.
        bloom: w.coarse > 1 ? 0.028 : 0.11,
        flower: 0.02,
      }),
    near: 22,
    coarse: 3.4,
    forms: 3,
  },
  // Knee to waist high, with long pointed leaves in loose whorls, before the
  // plinth of Pomone's salon. A45587S.
  bay: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 1,
        spread: 0.62,
        leaders: 10,
        shoots: 11,
        leaves: 10,
        length: 0.1,
        width: 0.031,
        dark: [0.07, 0.1, 0.05],
        fresh: [0.23, 0.28, 0.14],
        tip: [0.33, 0.38, 0.2],
        bare: 0.05,
        upright: 0.9,
        sag: 0.03,
      }),
    near: 10,
    coarse: 1.7,
    forms: 3,
  },
  // Climbing rose: a few long arching canes, dark leaves in threes and fives,
  // and open flowers near the ends. A45489, along the gallery roofs.
  rose: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.85,
        spread: 0.75,
        leaders: 5,
        shoots: 9,
        leaves: 9,
        length: 0.052,
        width: 0.032,
        dark: [0.045, 0.075, 0.03],
        fresh: [0.11, 0.165, 0.055],
        tip: [0.2, 0.17, 0.08],
        bare: 0.15,
        sag: 0.09,
        upright: 0.45,
        bloom: 0.3,
        flower: 0.036,
      }),
    reach: 3.6,
    near: 13,
    whole: 9,
    coarse: 2.6,
    forms: 3,
  },
  // A loose hank of a climbing rose, a metre long, for posts and beams: small
  // dark leaves and many pale double flowers that nod. A45532S.
  wallRose: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.95,
        spread: 0.27,
        leaders: 6,
        shoots: 14,
        leaves: 10,
        length: 0.04,
        width: 0.025,
        dark: [0.05, 0.075, 0.035],
        fresh: [0.15, 0.19, 0.085],
        tip: [0.2, 0.19, 0.1],
        bare: 0.03,
        sag: 0.14,
        upright: 0.5,
        bloom: 0.13,
        flower: 0.034,
      }),
    near: 10,
    coarse: 2.2,
    forms: 4,
  },
  // Bush roses in a trough, half a metre high. A45532S.
  troughRose: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.48,
        spread: 0.3,
        leaders: 5,
        shoots: 9,
        leaves: 9,
        length: 0.046,
        width: 0.03,
        dark: [0.045, 0.075, 0.035],
        fresh: [0.14, 0.185, 0.08],
        tip: [0.2, 0.17, 0.09],
        bare: 0.05,
        sag: 0.06,
        upright: 0.55,
        bloom: 0.2,
        flower: 0.042,
      }),
    near: 9,
    coarse: 2.3,
    forms: 4,
  },
  // Roses trained on canes round the lily pool: upright, leafy to the ground
  // and as high as the wall behind. A45492.
  caneRose: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 1.1,
        spread: 0.19,
        leaders: 7,
        shoots: 18,
        leaves: 11,
        length: 0.027,
        width: 0.017,
        dark: [0.055, 0.08, 0.035],
        fresh: [0.165, 0.205, 0.1],
        tip: [0.2, 0.23, 0.12],
        bare: 0.05,
        sag: 0.02,
        upright: 0.75,
        bloom: 0.075,
        flower: 0.024,
      }),
    near: 10,
    coarse: 2.2,
    forms: 3,
  },
  // Out of flower in September, with broad leaves that hide the canes. A46206S.
  leafyRose: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 1.1,
        spread: 0.3,
        leaders: 7,
        shoots: 18,
        leaves: 9,
        length: 0.048,
        width: 0.034,
        dark: [0.055, 0.08, 0.035],
        fresh: [0.165, 0.205, 0.1],
        tip: [0.25, 0.27, 0.16],
        bare: 0.05,
        sag: 0.02,
        upright: 0.75,
      }),
    near: 10,
    coarse: 2.2,
    forms: 3,
  },
  // Looser, with smaller flowers: the jars on Pomone's steps. A45587S.
  spray: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.72,
        spread: 0.7,
        leaders: 5,
        shoots: 9,
        leaves: 8,
        length: 0.042,
        width: 0.024,
        dark: [0.06, 0.085, 0.035],
        fresh: [0.21, 0.26, 0.11],
        tip: [0.27, 0.3, 0.14],
        bare: 0.12,
        sag: 0.1,
        upright: 0.5,
        bloom: 0.34,
        flower: 0.019,
      }),
    near: 12,
    coarse: 2.6,
    forms: 2,
  },
  petunia: { grow: petunia, fine: 1.5, near: 3.2, plain: 9, coarse: 2.4, forms: 3 },
  // The florist's pot plant of May. CNAM-II-74.
  cineraria: { grow: (w: Weave) => cineraria(w), fine: 1.4, near: 3, plain: 8, coarse: 2.6, forms: 5 },
  // The same plant between two flushes, nearly all leaf.
  cinerariaLeaf: {
    grow: (w: Weave) => cineraria(w, 0.12),
    fine: 1.4,
    near: 3,
    plain: 8,
    coarse: 2.6,
    forms: 3,
  },
  // Late in summer, nearly all leaves.
  petuniaLate: {
    grow: (w: Weave) => petunia(w, 0.055),
    fine: 1.5,
    near: 3.2,
    plain: 9,
    coarse: 2.4,
    forms: 3,
  },
  // Shoots with broad leaves that break from old wood. CNAM-II-65.
  shoot: {
    grow: (w: Weave) =>
      shrub(w, {
        height: 0.72,
        spread: 0.7,
        leaders: 5,
        shoots: 8,
        leaves: 8,
        length: 0.072,
        width: 0.042,
        dark: [0.075, 0.1, 0.04],
        fresh: [0.2, 0.25, 0.1],
        tip: [0.25, 0.29, 0.13],
        bare: 0.12,
        sag: 0.14,
        upright: 0.4,
      }),
    near: 14,
    coarse: 2.6,
    forms: 2,
  },
  bushDahlia: { grow: (w: Weave) => bushDahlia(w), fine: 2.2, near: 7, coarse: 3, forms: 3 },
  // Fewer and fuller heads, 6 to 13 cm across, deep in dark leaves. A47970.
  aster: {
    grow: (w: Weave) => bushDahlia(w, { heads: 1, bloom: 0.034, spread: 0.034 }),
    fine: 2.6,
    near: 8,
    coarse: 3,
    forms: 3,
  },
  potTrail: { grow: potTrail, fine: 1.5, near: 2.7, plain: 10, coarse: 2.4, forms: 3 },
  // Climbing nasturtium in large round leaves. A47177, A47960S.
  capucine: { grow: capucine, fine: 1.5, near: 3, plain: 10, coarse: 2.4, forms: 4 },
  marigold: { grow: calendula, fine: 1.3, near: 1.9, plain: 4.4, coarse: 3, forms: 4 },
  boxShoot: { grow: boxShoot, fine: 2.6, near: 7, coarse: 3, forms: 4 },
  lowLeaves: { grow: lowLeaves, fine: 1.1, near: 1.8, plain: 2.8, coarse: 2.2, forms: 4 },
  crumbs: { grow: crumbs, near: 2.2, coarse: 5, forms: 4 },
  rhododendron: {
    grow: (w: Weave) => rhododendron(w),
    fine: 1.8,
    near: 5,
    plain: 14,
    coarse: 1.9,
    forms: 5,
  },
  flowerTrail: { grow: flowerTrail, fine: 1.5, near: 2.7, plain: 10, coarse: 2.4, forms: 5 },
  jointGrass: { grow: jointGrass, near: 2.6, plain: 5, coarse: 2.6, forms: 5 },
  waterSwords: { grow: waterSwords, fine: 2, near: 6, plain: 12, coarse: 1.8, forms: 4 },
  roundleaf: { grow: roundleaf, fine: 1.8, near: 8, plain: 12, coarse: 1.6, forms: 5 },
  // The same with few flowers, for the top of a bank that is over or in shade.
  rhododendronGreen: {
    grow: (w: Weave) => rhododendron(w, 0),
    fine: 1.8,
    near: 4,
    plain: 9,
    coarse: 2.6,
    forms: 4,
  },
  phlox: { grow: annualPhlox, fine: 1.3, near: 1.9, plain: 3.7, coarse: 3, forms: 4 },
  pillarRose: { grow: pillarRose, fine: 3, near: 9, coarse: 2.4, forms: 4 },
  ivyGeranium: { grow: (w: Weave) => ivyGeranium(w, 0.55), fine: 2, near: 6, coarse: 2.2, forms: 5 },
  // The same between flushes.
  ivyGreen: { grow: (w: Weave) => ivyGeranium(w, 0.06), fine: 2, near: 6, coarse: 2.2, forms: 3 },
  woodbine: { grow: (w: Weave) => woodbine(w), fine: 1.9, near: 9, coarse: 2, forms: 6 },
  woodbineTip: { grow: (w: Weave) => woodbine(w, true), fine: 1.9, near: 9, coarse: 2, forms: 4 },
  // The planting of the Greek house, A45553.
  vineTuft: { grow: vineTuft, fine: 1.9, near: 6, plain: 17, coarse: 1.7, forms: 8 },
  clematis: { grow: (w: Weave) => clematis(w), fine: 2.8, near: 6, plain: 17, coarse: 1.7, forms: 5 },
  clematisLeaf: {
    grow: (w: Weave) => clematis(w, 0),
    fine: 1.7,
    near: 5,
    plain: 17,
    coarse: 1.7,
    forms: 5,
  },
  flagIris: { grow: flagIris, fine: 2.4, near: 8, plain: 20, coarse: 1.5, forms: 6 },
  flagStalk: { grow: flagStalk, fine: 2, near: 8, plain: 20, coarse: 1.5, forms: 4 },
  roseTwig: { grow: roseTwig, fine: 1.9, near: 6, plain: 17, coarse: 1.7, forms: 8 },
  yewShoot: { grow: yewShoot, fine: 1.5, near: 8, coarse: 1.8, forms: 4 },
  thuyaSpray: { grow: thuyaSpray, fine: 1.5, near: 8, coarse: 1.8, forms: 5 },
  fern: { grow: fern, fine: 1.6, near: 5, plain: 15, coarse: 1.7, forms: 4 },
  spindle: { grow: (w: Weave) => spindle(w), fine: 1.4, near: 5, coarse: 2.6, forms: 5 },
  // The loose shrubs before it: branching, with a skin of small drooping leaves.
  bigleaf: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.06, 0.082, 0.046],
        fresh: [0.205, 0.24, 0.145],
        long: 0.2,
        leaf: 0.034,
        wide: 0.55,
        spread: 0.17,
        shoots: 12,
        nodes: 10,
        droop: 0.75,
      }),
    fine: 1.6,
    near: 7,
    coarse: 1.6,
    forms: 6,
  },
  // The end of a climbing rose: a few arching shoots with hanging leaves.
  roseSprig: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.046, 0.07, 0.034],
        fresh: [0.23, 0.275, 0.14],
        long: 0.19,
        leaf: 0.037,
        wide: 0.6,
        spread: 0.13,
        shoots: 7,
        nodes: 8,
        droop: 0.8,
      }),
    fine: 1.6,
    near: 7,
    coarse: 1.6,
    forms: 6,
  },
  // Dark shrubs in shade, at the foot of the Lambert stand.
  darkSprig: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.036, 0.054, 0.026],
        fresh: [0.125, 0.16, 0.07],
        long: 0.23,
        leaf: 0.036,
        wide: 0.52,
        spread: 0.15,
        shoots: 10,
        nodes: 11,
        droop: 0.2,
      }),
    fine: 1.4,
    near: 5,
    coarse: 2.6,
    forms: 6,
  },
  // The young shoots of privet, small and dull.
  privetSprig: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.058, 0.076, 0.036],
        fresh: [0.245, 0.272, 0.145],
        long: 0.19,
        leaf: 0.028,
        wide: 0.5,
        spread: 0.15,
        shoots: 13,
        nodes: 12,
        droop: 0.3,
      }),
    fine: 1.4,
    near: 5,
    coarse: 2.5,
    forms: 6,
  },
  // Large soft leaves that hang, for the deep bank under a window.
  bankleaf: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.055, 0.088, 0.038],
        fresh: [0.22, 0.275, 0.125],
        long: 0.3,
        leaf: 0.074,
        wide: 0.66,
        spread: 0.15,
        shoots: 7,
        nodes: 9,
        droop: 1.15,
      }),
    fine: 2,
    near: 7,
    coarse: 2.2,
    forms: 5,
  },
  fringe: { grow: fringe, fine: 1.6, near: 9, coarse: 2.4, forms: 6 },
  // Grey-green and soft, a hand and a half high.
  greyleaf: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.1, 0.13, 0.08],
        fresh: [0.36, 0.39, 0.27],
        long: 0.18,
        leaf: 0.032,
        spread: 0.13,
        wide: 0.36,
      }),
    fine: 1.4,
    near: 4,
    coarse: 2.6,
    forms: 4,
  },
  // A low edging with small silver leaves.
  silver: {
    grow: (w: Weave) =>
      spindle(w, {
        dark: [0.2, 0.235, 0.17],
        fresh: [0.6, 0.62, 0.5],
        long: 0.1,
        leaf: 0.024,
        spread: 0.12,
        wide: 0.6,
      }),
    fine: 1.4,
    near: 4,
    coarse: 2.6,
    forms: 4,
  },
  tiedRose: { grow: (w: Weave) => tiedRose(w), fine: 1.7, near: 3, plain: 7.5, coarse: 2.4, forms: 6 },
  trussRose: {
    grow: (w: Weave) => tiedRose(w, 2),
    fine: 1.7,
    near: 3,
    plain: 7.5,
    coarse: 2.4,
    forms: 6,
  },
  shieldShoot: { grow: shieldShoot, fine: 1.8, near: 8, coarse: 2, forms: 6 },
  gladiolus: { grow: gladiolus, fine: 1.8, near: 3.4, plain: 8, coarse: 2.2, forms: 6 },
  hollyhock: { grow: hollyhock, fine: 3, near: 7, coarse: 1.7, forms: 4 },
  nasturtium: { grow: nasturtium, fine: 3, near: 10, coarse: 3, forms: 3 },
  sward: { grow: sward, near: 4, coarse: 4, forms: 2 },
  rough: { grow: rough, near: 4, coarse: 4, forms: 3 },
  cypress: { grow: cypress, reach: 3, near: 15, whole: 10, coarse: 3, forms: 2 },
  weepingThuja: {
    grow: (w: Weave) => cypress(w, true),
    reach: 3,
    near: 15,
    whole: 10,
    coarse: 3,
    forms: 2,
  },
  quickset: { grow: quickset, reach: 2.4, near: 15, whole: 10, coarse: 3, forms: 4 },
  ball: { grow: ball, reach: 2.2, near: 9, whole: 6, coarse: 3, forms: 2 },
  deodar: { grow: deodar, reach: 4, near: 15, whole: 10, coarse: 3, forms: 3 },
  spruce: { grow: spruce, reach: 4, near: 15, whole: 10, coarse: 3, forms: 3 },
  thuja: { grow: thuja, reach: 4, near: 27, whole: 14, coarse: 2.4, forms: 2 },
  plume: { grow: (w: Weave) => spruce(w, true), reach: 4, near: 15, whole: 10, coarse: 3, forms: 3 },
  falseCypress: { grow: falseCypress, reach: 4, near: 15, whole: 10, coarse: 3, forms: 3 },
  lowBamboo: { grow: lowBamboo, near: 13, whole: 9, coarse: 2, forms: 3 },
  spottedLaurel: { grow: spottedLaurel, near: 30, whole: 14, coarse: 2, forms: 3 },
  overhangingLaurel: { grow: overhangingLaurel, near: 13, whole: 9, coarse: 2, forms: 3 },
  archedSwords: { grow: archedSwords, near: 13, plain: 26, coarse: 1.8, forms: 4 },
  bamboo: { grow: bamboo, near: 13, whole: 9, coarse: 3, forms: 3 },
  sapling: { grow: sapling, reach: 2, near: 13, whole: 9, coarse: 3, forms: 3 },
}
export type Species = keyof typeof species
// Grass is drawn only around the visitor, near and middling.
const grasses = new Set<Species>(['sward', 'rough'])

export type Seedling = {
  x: number
  y: number
  z: number
  size?: number
  height?: number
  turn?: number
  tilt?: T.Vector3
  // Petals, and the blades of a lawn.
  colour?: number
  // Light lost to neighbours, from 0 in the open to 1.
  shade?: number
}
// Seen one by one, so neighbours must differ. Elsewhere a plot repeats one form.
const singles = new Set<Species>([
  'vineTuft',
  'clematis',
  'clematisLeaf',
  'flagIris',
  'flagStalk',
  'fern',
  'thuyaSpray',
  'yewShoot',
  'roseTwig',
  'rhododendron',
  'rhododendronGreen',
  'roundleaf',
  'jointGrass',
  'waterSwords',
  'lowBamboo',
  'spottedLaurel',
  'overhangingLaurel',
  'archedSwords',
  'ball',
  'olive',
  'bronze',
  'hollyhock',
  'pillarRose',
  'tiedRose',
  'trussRose',
  'ivyGeranium',
  'ivyGreen',
  'woodbine',
  'woodbineTip',
  'spindle',
  'silver',
  'bigleaf',
  'privetSprig',
  'darkSprig',
  'roseSprig',
  'bankleaf',
  'fringe',
  'greyleaf',
  'cypress',
  'weepingThuja',
  'rose',
  'leggy',
  'standardRose',
  'youngStandard',
  'lowRose',
  'spruce',
  'deodar',
  'caned',
  'plume',
  'falseCypress',
  'bamboo',
  'sapling',
])
// Neighbours in a bed differ close up. From afar they share one sketch.
const mixed = new Set<Species>([
  'pelargonium',
  'ivyGeranium',
  'ivyGreen',
  'woodbine',
  'woodbineTip',
  'spindle',
  'silver',
  'greyleaf',
  'bigleaf',
  'privetSprig',
  'darkSprig',
  'roseSprig',
  'bankleaf',
  'fringe',
  'foliage',
  'carpet',
  'claret',
  'cream',
  'pallid',
  'salvia',
  'dahlia',
  'bushDahlia',
  'aster',
  'potTrail',
  'capucine',
  'edging',
  'feather',
  'creamleaf',
  'broadleaf',
  'begonia',
  'bloodleaf',
  'garland',
  'bay',
  'spray',
  'caneRose',
  'leafyRose',
  'petunia',
  'petuniaLate',
  'marigold',
  'phlox',
  'crumbs',
  'lowLeaves',
  'boxShoot',
  'perilla',
  'sprig',
  'trailer',
  'edged',
  'edgedLeaf',
  'slimEdged',
  'canna',
  'wallRose',
  'troughRose',
  'cineraria',
  'cinerariaLeaf',
  'rhododendron',
  'rhododendronGreen',
  'flowerTrail',
  'roundleaf',
  'plumleaf',
  'gladiolus',
  'shieldShoot',
  'copperleaf',
  'jointGrass',
  'waterSwords',
  'snapdragon',
  'foxleaf',
  'marguerite',
  'vineTuft',
  'clematis',
  'clematisLeaf',
  'flagIris',
  'flagStalk',
  'fern',
  'thuyaSpray',
  'yewShoot',
  'roseTwig',
])
// Too small to be missed in a window or beyond a hundred metres.
const small = new Set<Species>([
  'vineTuft',
  'clematis',
  'clematisLeaf',
  'flagIris',
  'flagStalk',
  'fern',
  'thuyaSpray',
  'yewShoot',
  'roseTwig',
  'edging',
  'feather',
  'creamleaf',
  'goldleaf',
  'snapdragon',
  'marguerite',
  'broadleaf',
  'begonia',
  'copperleaf',
  'box',
  'dwarfBox',
  'yew',
  'ivy',
  'foliage',
  'edged',
  'edgedLeaf',
  'slimEdged',
  'carpet',
  'boxShoot',
  'claret',
  'cream',
  'daisy',
  'privet',
  'screen',
  'bedding',
  'nasturtium',
  'rose',
  'pallid',
  'lobelia',
  'ageratum',
  'bloodleaf',
  'foxleaf',
  'plumleaf',
  'dahlia',
  'bushDahlia',
  'petunia',
  'petuniaLate',
  'cineraria',
  'cinerariaLeaf',
  'potTrail',
  'capucine',
  'marigold',
  'phlox',
  'crumbs',
  'lowLeaves',
  'caneRose',
  'leafyRose',
  'wallRose',
  'troughRose',
  'spray',
  'perilla',
  'sprig',
  'trailer',
])
const sown: {
  species: Species
  plants: Required<Seedling>[]
  /** Planted alike elsewhere too: what all of them are called, and where this one lies. */
  alike?: { name: string; place: T.Matrix4 }
}[] = []
export const seedlings = (): readonly { species: Species; plants: readonly Required<Seedling>[] }[] =>
  sown

// Place plants in the current group. They are drawn by plantBedding.
// Those of one name are planted alike, each in its group, and drawn as one from far off (stretches.ts).
export function grow(kind: Species, plants: Seedling[], name?: string) {
  if (!plants.length) return
  const place = placement(),
    e = place.elements
  const bearing = Math.atan2(e[8], e[10])
  const p = new T.Vector3()
  sown.push({
    species: kind,
    alike: name ? { name, place: place.clone() } : undefined,
    plants: plants.map(
      ({ x, y, z, size = 1, height = size, turn = 0, tilt = up, colour = 0xffffff, shade = 0 }) => {
        p.set(x, y, z).applyMatrix4(place)
        return {
          x: p.x,
          y: p.y,
          z: p.z,
          size,
          height,
          turn: turn + bearing,
          tilt: tilt.clone().transformDirection(place),
          colour,
          shade,
        }
      },
    ),
  })
}

// The tubs of A47096S, between white and lilac pink.
const lilac = [0xeddfe8, 0xe2cbdb, 0xf2e9ef, 0xe8d4e1, 0xefe2ea]
const red = [0x9c2b22, 0x8c2220, 0xb04030]
const seeded = (x: number, z: number) =>
  random(
    Math.imul(Math.round(x * 100) ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(Math.round(z * 100), 0x85ebca6b),
  )

// A tub heaped with pelargoniums. `y` is the soil and `rim` the lip. They
// stand highest off centre and trail over some stretches of the rim, while
// others leave it bare. A47096S.
export function pelargoniumTub(
  x: number,
  z: number,
  radius: number,
  { y, rim, colours = lilac }: { y: number; rim: number; colours?: number[] },
) {
  const r = seeded(x, z)
  const crest = r() * 6.3
  const flowers: Seedling[] = [],
    green: Seedling[] = []
  // Heads come in patches, with green between them.
  const patch = (a: number, out: number) =>
    0.36 + 0.42 * Math.sin(3 * a + crest + 2.3 * out) + 0.3 * Math.sin(5 * a - 2 * crest + 4 * out)
  const add = (
    a: number,
    out: number,
    at: number,
    tall: number,
    lean: number,
    shade: number,
    bloom = patch(a, out),
  ) =>
    (r() < 0.12 + 1.05 * bloom ? flowers : green).push({
      x: x + Math.cos(a) * radius * out,
      y: at,
      z: z + Math.sin(a) * radius * out,
      size: 0.9 + 0.25 * r(),
      height: tall,
      turn: r() * 6.3,
      tilt: V(
        Math.cos(a) * lean + 0.2 * (r() - 0.5),
        1,
        Math.sin(a) * lean + 0.2 * (r() - 0.5),
      ).normalize(),
      colour: colours[Math.floor(r() * colours.length)],
      shade,
    })
  // A deep mass with a billowing, nearly level top and steep sides. A47096S.
  const n = Math.round(68 * radius * radius)
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996 + 0.5 * (r() - 0.5)
    const lump = 1 + 0.12 * Math.sin(2 * a + crest) + 0.09 * Math.sin(5 * a - 2 * crest) * t
    add(
      a,
      0.95 * t,
      y + 0.16,
      1.12 * lump * (0.9 + 0.2 * r()),
      0.22 * t ** 4,
      0.05 * r(),
      0.2 + 0.9 * patch(a, t),
    )
  }
  // Its sides, leafy down to the rim and dark at the foot.
  const m = Math.round(34 * radius)
  for (let i = 0; i < m; i++) {
    const a = ((i + 0.6 * r()) / m) * 2 * Math.PI
    add(a, 0.9, rim, 0.66 + 0.2 * r(), 0.42 + 0.25 * r(), 0.3, 0.75 * patch(a, 1) - 0.3)
  }
  // A short fringe of leaves over the rim, thin in places: the painted zigzag below it is in
  // full sight on both tubs.
  const hem = Math.round(20 * radius)
  for (let i = 0; i < hem; i++) {
    const a = ((i + 0.8 * r()) / hem) * 2 * Math.PI
    add(a, 0.91, rim, 0.36 + 0.16 * r(), 0.9 + 0.6 * r(), 0.15, 0.6 * patch(a, 1) - 0.25)
  }
  // One heavy cascade, in flower, and a longer sprig or two elsewhere.
  const fall = Math.round(7 * radius)
  for (let i = 0; i < fall; i++) {
    const a = crest + 0.75 * (r() + r() - 1)
    add(a, 0.95, rim - 0.01, 0.62 + 0.25 * r(), 1.3 + 1.6 * r(), 0.12 * r(), 0.55)
  }
  for (const a of [crest + 1.5, crest + 3.7, crest + 3.85])
    add(a, 0.95, rim - 0.01, 0.6, 1.8 + r(), 0.1, 0.3)
  grow('ivyGeranium', flowers)
  grow('ivyGreen', green)
}

// One red pelargonium for each pot of a stand. `y` is the soil in the pot
// and `radius` that of its mouth. The furniture places the pots.
export function pottedPelargoniums(
  pots: { x: number; y: number; z: number; radius: number }[],
  colours = red,
  loose = 1,
) {
  const plants = pots.map(({ x, y, z, radius }) => {
    const r = seeded(x + 3 * y, z)
    const size = Math.max(0.62, radius * 7.2) * (0.85 + 0.3 * r())
    return {
      x,
      y: y - 0.01,
      z,
      size,
      height: loose * size * (0.9 + 0.3 * loose * loose * r()),
      turn: r() * 6.3,
      tilt: V(0.35 * (r() - 0.5), 1, 0.35 * (r() - 0.5)).normalize(),
      colour: colours[Math.floor(r() * colours.length)],
    }
  })
  grow('pelargonium', plants)
}

// Loose shrubs along a line, unevenly spaced, no two of a height.
export function thicket(
  kind: Species,
  from: [number, number],
  to: [number, number],
  count: number,
  { y = 0, size = 1, depth = 0.4, uneven = 0.3, shade = 0, colours = [0xffffff] as number[] } = {},
) {
  const r = seeded(from[0] + to[0], from[1] + to[1] + count)
  grow(
    kind,
    Array.from({ length: count }, (_, i) => {
      const t = (i + 0.5 + 0.7 * (r() - 0.5)) / count
      const dx = to[0] - from[0],
        dz = to[1] - from[1],
        l = Math.hypot(dx, dz) || 1
      const off = depth * (r() - 0.5)
      const s = size * (1 + uneven * (2 * r() - 1))
      return {
        x: from[0] + dx * t - (dz / l) * off,
        y,
        z: from[1] + dz * t + (dx / l) * off,
        size: s * (0.9 + 0.25 * r()),
        height: s,
        turn: r() * 6.3,
        shade,
        tilt: V(0.18 * (r() - 0.5), 1, 0.18 * (r() - 0.5)).normalize(),
        colour: colours[Math.floor(r() * colours.length)],
      }
    }),
  )
}

// Veins of a leaf at a place on it: how much of a vein is here, how clearly
// veins can be seen at this distance, an uneven tone between them and how
// far the blade rises. A fan
// has seven ribs that fork. Other leaves have a midrib and slanted side veins.
const veins = `
varying vec3 vTone; varying vec4 vPlant;
float line(float d, float wide, float aa){
  return (1.-smoothstep(wide,wide+aa,d))*min(1.,2.*wide/aa);
}
float speck(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float grain(vec2 p){
  vec2 i=floor(p), f=p-i; f*=f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1,0)),f.x),mix(speck(i+vec2(0,1)),speck(i+1.),f.x),f.y);
}
// A corner can't draw a vein, which would spread over the whole triangle. It takes what the veins
// add on average, and the uneven tone of the tissue between them.
#ifdef FINISH_AT_CORNERS
vec4 leafVeins(vec2 p, bool fan){
  float tone=fan ? sin(23.*p.x+4.*sin(9.*p.y))*sin(19.*p.y+3.*sin(11.*p.x)) : 2.4*grain(p*vec2(1.7,2.6)+3.)-1.2;
  return vec4(.1,0.,tone,0.);
}
vec3 barkOf(vec2 p){ return vec3(1.,0.,0.); }
#else
vec4 leafVeins(vec2 p, bool fan){
  float aa=max(length(dFdx(p)),length(dFdy(p)))+1e-4;
  float seen=1.-smoothstep(.04,.13,aa);
  if(seen<=0.) return vec4(0.);
  float vein, tone, puff;
  if(fan){
    float r=length(p), way=atan(p.x,p.y)*7./6.2832;
    float side=fract(way+.5)-.5, off=abs(side)*r*.9;
    vein=line(off,.03-.021*r,aa);
    // Each rib sends branches out towards the rim.
    float fork=abs(off-.62*(r-.42))*.85;
    vein=max(vein,.75*step(.42,r)*line(fork,.012,aa));
    float small=abs(fract(5.*r-2.6*abs(side)*r)-.5)*.2;
    vein=max(vein,.35*step(.2,r)*line(small,.005,aa));
    puff=smoothstep(0.,.16,off)*mix(1.,smoothstep(0.,.1,fork),smoothstep(.42,.55,r));
    tone=sin(23.*p.x+4.*sin(9.*p.y))*sin(19.*p.y+3.*sin(11.*p.x));
  } else {
    float across=abs(p.x);
    // A crisp midrib that thins out, side veins that curve up to the rim, and
    // a net of small ones that shows only at arm's length.
    vein=line(across,.026*(1.15-.8*p.y),aa);
    float slant=abs(fract(3.2*p.y-1.1*across-.6*across*across+.15*step(0.,p.x)+.22*grain(p*vec2(2.5,1.7)+11.))-.5)*.31;
    vein=max(vein,.8*line(slant,.0075*(1.3-across),aa));
    float net=abs(grain(p*vec2(7.,11.))-.5);
    vein=max(vein,.22*(1.-smoothstep(.0,.09,net))*(1.-smoothstep(.01,.05,aa)));
    puff=smoothstep(0.,.3,across)*(.4+.6*smoothstep(0.,.1,slant));
    tone=2.4*grain(p*vec2(1.7,2.6)+3.)-1.2;
  }
  // Relief finer than a few pixels would break up into blocks.
  return vec4(vein*seen,seen,tone*seen,puff*seen*(fan ? 1. : 1.-smoothstep(.008,.03,aa)));
}
// Bark of a shrub: long shallow cracks, blotches of grey and a few pale pores.
// x is its tone, y how clearly it is seen and z its height.
vec3 barkOf(vec2 p){
  float up=(-p.y-.1)*5.555, round=abs(p.x);
  float seen=1.-smoothstep(.002,.012,length(vec2(dFdx(up),dFdy(up))));
  seen*=1.-smoothstep(.05,.17,fwidth(round));
  if(seen<=0.) return vec3(1.,0.,0.);
  float crack=grain(vec2(9.*round+1.5*grain(vec2(4.*round,14.*up)),22.*up));
  float fine=grain(vec2(26.*round,120.*up));
  float blotch=grain(vec2(2.5*round,11.*up));
  float pore=smoothstep(.8,.9,grain(vec2(24.*round,260.*up)))*smoothstep(.45,.7,grain(vec2(3.*round,40.*up)));
  float tone=mix(.55,1.15,smoothstep(.22,.55,crack))*mix(.8,1.2,fine)*mix(.75,1.55,blotch)+.35*pore;
  return vec3(mix(1.,tone,seen),seen,seen*(1.-smoothstep(.0006,.0025,length(vec2(dFdx(up),dFdy(up)))))*(smoothstep(.2,.5,crack)+.3*fine));
}
#endif
`
// Mown grass is never level. Tufts a hand across stand above thin, dark
// hollows, in the same places at every distance. The pattern repeats every
// eight metres. x is the height from 0 to 1, yz the way the ground falls.
// Pass the ground under one pixel, in metres.
export const tuftLOD = (metres: string) =>
  `#define TUFT_LOD(s) max(0.,log2(${metres}*${tuftPixels}./(s)))\n`
export const tussockGLSL = `
  uniform sampler2D tussocks;
  // Height, the way the ground falls, and how lush the grass is, all from 0 to
  // 1 but the fall. Turned layers of unlike sizes hide the repeat.
  vec4 tussock(vec2 p){
    vec4 a=textureLod(tussocks,p/8.,TUFT_LOD(8.));
    vec4 b=textureLod(tussocks,mat2(.8,.6,-.6,.8)*p/11.3+.37,TUFT_LOD(11.3));
    float wide=textureLod(tussocks,mat2(.6,-.8,.8,.6)*p/67.,TUFT_LOD(67.)).x;
    float broad=textureLod(tussocks,mat2(.28,.96,-.96,.28)*p/211.+.61,TUFT_LOD(211.)).x;
    vec4 t=mix(a,b,smoothstep(.25,.75,wide));
    return vec4(t.x,t.yz-128./255.,.5*wide+.5*broad);
  }
  // The colour plates show darker, greyer, quieter grass than one expects, with blue at
  // 0.8 to 0.9 of green (A47096S, A45691). Over 12 plates lawns have lightness 48, green -5
  // and yellow 10, while pale walls and paintings keep their colour, so it is not the plates'
  // veil (tones of release 35). We stay a little lighter and fresher than that.
  // Beside pale paving in the same picture (A45591S, A45409S) the walk's lawns were still 9 % short
  // of red, which looked like mint, and a third too pale. The tone curve halves every change here.
  // Measured against pale stone in the same sun, lawns give .2 to .5 of its light (A47891, A46141S,
  // A45500), where ours gave .6 to .8. So they went down by another third in round 7.
  vec3 muted(vec3 c){ return mix(vec3(dot(c,vec3(.3,.6,.1))),c,vec3(.62,.62,.55))*vec3(.48,.415,.42); }
  // Thin places burnt pale and yellow by the summer, fresh ones, and shaded
  // hollows. Lambert's lawn is patched like this at every size from a hand to
  // a few steps (A47096S).
  vec3 grassTone(vec4 t,float amount){
    // Ten metres off the plates' lawns still stray by a quarter of their light (A45591S, A47891), where
    // the walk's strayed by a twelfth and looked like felt.
    float fresh=smoothstep(.36,.62,t.w+.3*(t.x-.5));
    return mix(vec3(1.),mix(vec3(1.6,1.45,1.06),vec3(1.06,1.12,.88),fresh)*mix(.84,1.13,t.x),amount);
  }
`
const tuftPixels = 256
// The mown blades that close the turf, painted by tools/turf.py. x is how much
// light each catches, about 1, and y how dry it is. `pick` changes between two
// turned copies, so that neither is seen to repeat.
export const turfGLSL = `
  uniform sampler2D turfMap;
  vec2 mownTurf(vec2 p,vec2 dx,vec2 dy,float pick){
    const mat2 turn=mat2(.8,.6,-.6,.8);
    vec2 a=textureGrad(turfMap,p/.8,dx/.8,dy/.8).rg;
    vec2 b=textureGrad(turfMap,turn*p/.93+.21,turn*dx/.93,turn*dy/.93).rg;
    return mix(a,b,smoothstep(.42,.58,pick))*vec2(1./.425,1.);
  }
  // From the air one looks down between the blades, into the gaps and the shade they throw on each
  // other, which on foot nobody sees. Pass how many metres the eye stands above the lawn. It is the
  // same for the whole lawn: by tufts it made brown blots like mould. Green goes down least, or the
  // lawn turns olive. In the photograph from above of 24 May 1925 lawns are much darker than the paths,
  // but nobody who rises may see them turn into another plant, so it is little and takes long.
  vec3 fromAbove(float height){
    return mix(vec3(1.),vec3(.82,.86,.81),smoothstep(6.,60.,height));
  }
  // The colour of every painted blade: from blue-green to yellow, some straw,
  // and in the gaps the brown of old cuttings.
  vec3 dried(vec3 c,vec2 mown){
    c*=mix(vec3(.72,.96,.8),vec3(1.12,1.1,.76),smoothstep(.04,.26,mown.y));
    c*=mix(vec3(1.),vec3(1.3,1.05,1.15),smoothstep(.3,.8,mown.y));
    return mix(vec3(.16,.15,.075)*(c.g/.14),c,smoothstep(.1,.55,mown.x));
  }
`
let tufts: T.DataTexture | undefined
export function tussocks() {
  if (tufts) return tufts
  const n = tuftPixels
  const noise = (cells: number, seed: number) => {
    const r = random(seed)
    const h = Float32Array.from({ length: cells * cells }, r)
    return (u: number, v: number) => {
      const x = u * cells,
        y = v * cells,
        i = Math.floor(x),
        j = Math.floor(y)
      const s = smooth(x - i),
        t = smooth(y - j)
      const at = (a: number, b: number) => h[((b + cells) % cells) * cells + ((a + cells) % cells)]
      return (
        (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) +
        (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
      )
    }
  }
  const broad = noise(17, 5),
    tuft = noise(45, 11),
    fine = noise(104, 23)
  const height = new Float32Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      // Bend the grid so that its rows never show.
      const u = i / n + 0.006 * Math.sin((2 * Math.PI * 11 * j) / n),
        v = j / n + 0.006 * Math.sin((2 * Math.PI * 9 * i) / n)
      const h = 0.5 * tuft(u, v) + 0.32 * broad(u, v) + 0.18 * fine(u, v)
      height[j * n + i] = smooth((h - 0.2) / 0.6)
    }
  const data = new Uint8Array(4 * n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const h = height[j * n + i]
      const fall = (a: number, b: number) =>
        128 + 127 * Math.max(-1, Math.min(1, h - height[(b % n) * n + (a % n)]))
      data.set([255 * h, fall(i + n / 128, j), fall(i, j + n / 128), 255], 4 * (j * n + i))
    }
  tufts = new T.DataTexture(data, n, n)
  tufts.wrapS = tufts.wrapT = T.RepeatWrapping
  tufts.magFilter = T.LinearFilter
  tufts.minFilter = T.LinearMipmapLinearFilter
  tufts.generateMipmaps = true
  tufts.needsUpdate = true
  return tufts
}

// The sun rises fast from the root of a blade of grass and shines on most of its length. Between
// corners it can only rise evenly, and the lawn came out 7 % darker. So a root gives what it lacks
// for the mean of the blade to be right: a blade narrows to its tip, which sees 2.2 times the sky.
const rootSun = `
  float rootMore(float open,vec2 rises){
    #ifdef FINISH_AT_CORNERS
      if(abs(vPlant.y-4.)<.5&&vPlant.z<.25) {
        vec4 along=smoothstep(vec4(rises.x),vec4(rises.y),open*(1.+1.2*vec4(.1,.3,.5,.75)));
        float tip=smoothstep(rises.x,rises.y,2.2*open);
        return 1.5*dot(along,vec4(.36,.28,.2,.16))-.5*tip-smoothstep(rises.x,rises.y,open);
      }
    #endif
    return 0.;
  }
`

function beddingMaterial(clock: { value: number }) {
  const m = new T.MeshStandardMaterial({ roughness: 0.58, side: T.DoubleSide })
  // Planting stays when small things go, seen from the air: see `aerialDetail`.
  m.name = 'Garden'
  // A leaf hides the grain of a few samples. Fifteen looks at the sun's map stand for up to sixty.
  m.defines = { ...m.defines, SUN_TAPS: 12, SUN_STEP: '0.' }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.summerTime = clock
    shader.uniforms.opening = opening
    shader.uniforms.reached = reached
    shader.uniforms.tussocks = { value: tussocks() }
    shader.uniforms.cityPlan = { value: groundPicture.value ?? tussocks() }
    shader.vertexShader =
      `${opensGLSL}attribute vec4 tone; uniform float summerTime; uniform vec4 reached;
       #ifdef TUFTS
${tuftGLSL}
       #else
       attribute vec4 data, dim, seat;
       #endif
       varying vec3 vTone; varying vec4 vPlant; varying vec2 vStrand;\n` +
      '#define TUFT_LOD(s) 0.\nuniform sampler2D cityPlan;\n' +
      tussockGLSL +
      officeCourtGLSL +
      moserFloor +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `#ifdef TUFTS
        // The eye in the hedge's own space, from where this picture is taken.
        float scaled=length(modelMatrix[0].xyz);
        vec3 looker=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)/(scaled*scaled);
        vec4 middle=tuftAt(lies,face,looker);
        vec3 objectNormal=normalize(face.xyz);
        // Its leaves face either way, and the side towards the eye shows.
        if(dot(objectNormal,looker-middle.xyz)<0.) objectNormal=-objectNormal;
        #else
        #include <beginnormal_vertex>
        vec4 tuft=vec4(.5,0.,0.,.5);
        float stand=1.,broad=1.,away=0.;
        vec2 grove=vec2(.79,1.);
        float kind=floor(data.z*7.97+.5);
        // Grass alone keeps its height class here.
        float low=step(3.5,kind)*step(kind,4.5)*data.w;
        if(low>.5) {
          vec4 root=modelMatrix*instanceMatrix*vec4(position,1.);
          tuft=tussock(root.xz);
          away=distance(cameraPosition,root.xyz);
          // The share of the blades that stands at this distance.
          float cover=${standingGLSL};
          float rank=normal.y, wide=min(4.,pow(cover,-.45));
          // The palace gardens (meadow.ts) follow the city's
          // ground picture: grass in green, tree shade in red.
          if(dim.w>.5) {
            grove=textureLod(cityPlan,(root.xz+vec2(1950.,1650.))/vec2(3900.,3000.),0.).rg;
            cover=cover*smoothstep(.5,.72,grove.g+.18*(tuft.x-.5))-.004;
            // Below the trees it grows thin and long in turn (A47191S).
            cover*=mix(1.,mix(.45,1.,smoothstep(.3,.55,tuft.w)),smoothstep(.85,.5,grove.r));
            if(officeCourt(root.xz)||moserFloor(root.xz)) cover=0.;
            ${walks('root.xz')}
            cover*=1.-smoothstep(.3,.7,clubWalk);
          }
          stand=cover>0. ? 1.-smoothstep(.78*cover,cover,rank) : 0.;
          // At the far end they sink in no order, into the turf.
          float last=29.+11.*fract(rank*618.034);
          stand*=1.-smoothstep(last-7.,last,away);
          broad=stand*wide;
          // Tufts are lit as rounded heaps.
          objectNormal=normalize(vec3(0.,1.,0.)+vec3(tuft.y,0.,tuft.z)*mat3(instanceMatrix)*1.2);
        }
        #endif`,
        )
        .replace(
          '#include <begin_vertex>',
          `#ifdef TUFTS
        // How alike its leaves face goes along, and whether open or closed ones lie on top: by
        // chance, and the less one or the other the more leaves it stands for.
        float few=16./max(band.x,16.);
        vStrand=vec2(face.w,.5+(fract(dot(middle.xyz,vec2(57.3,91.7).xyx))-.5)*sqrt(few));
        // Its leaves lie before and behind it, so flecks of sun fall on it from a little aside.
        vPlant=vec4(tone.w,0.,middle.w*2.*(fract(dot(middle.zxy,vec3(83.1,47.9,29.3)))-.5)*few,0.);
        vTone=tone.rgb*tone.rgb;
        vec3 transformed=middle.xyz;
${siteOf('vec3 stands', 'transformed')}        float off=tuftEye.w*distance(tuftEye.xyz,stands);
        if(off>=max(band.x,tuftFrom) && off<band.y) {
          float turned=6.283*fract(dot(middle.xyz,vec3(71.7,31.3,113.1)))+2.0944*float(gl_VertexID%3);
          vec2 to=middle.w*vec2(cos(turned),sin(turned));
          vec3 across=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),
            upward=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
          transformed+=transpose(mat3(modelMatrix))*(to.x*across+to.y*upward)/scaled;
        }
        #else
        #include <begin_vertex>
        vStrand=vec2(0.,1.);
        // Light, kind of surface, and the place on the leaf.
        vPlant=vec4(data.x*(1.-.8*dim.x),low>.5 ? 4. : kind,2.*tone.w-1.,2.*data.w-1.);
        vTone=tone.rgb*tone.rgb;
        if(low>.5) {
          float mown=step(.9,low);
          // The two sides of a blade follow each other in the buffer.
          vStrand=vec2(length(normal.xz)>.5?float(gl_VertexID%2)*2.-1.:0.,broad);
          transformed.xz+=normal.xz*.0038*(broad-1.)*(1.-tone.w);
          transformed.y*=mix(mix(.8,1.35,tuft.x),mix(.74,1.5,tuft.x),mown)*mix(.8,1.2,tuft.w)*mix(mix(.6,1.5,smoothstep(.3,.7,tuft.w)),1.,smoothstep(.5,.85,grove.r))*stand;
          transformed.y-=.012*(1.-stand);
          transformed.xz+=.03*tone.w*tuft.yz;
          // Roots and hollows see little sky.
          vPlant.x*=mix(1.,mix(.85,1.,tuft.x)*mix(.78,1.,tone.w),mix(.4,1.,mown));
          // One blade is only a glint at a distance. Close in on the mean.
          vec3 mean=mix(vec3(.17,.2,.09),vec3(.33,.385,.17),mown)*mix(.72,1.08,tone.w);
          vTone=mix(vTone,mean,.8*smoothstep(2.5,13.,away));
          vTone*=mix(.34,1.12,grove.r);
          // Uncut grass stays deep green in the shade of the trees (A45691).
          vTone=muted(vTone*grassTone(tuft,mix(.5,1.,mown))*mix(vec3(.64,.76,.66),vec3(1.),mown))*instanceColor;
        }
        // A twig thinner than a pixel would break up into dots. Pieces find by themselves
        // how wide it must be, and their round twigs would come out twice too thick.
        if(${!cutting} && abs(kind-2.)<.5 && data.w<.45) transformed+=normalize(normal)*min(.004,.00045*distance(cameraPosition,instanceMatrix[3].xyz));
        if(abs(vPlant.y-3.)<.5) vTone*=instanceColor;
        else if(low<.5) {
          // Plants differ in vigour.
          float vigour=fract(dot(instanceMatrix[3].xz,vec2(3.71,7.13)));
          vTone*=vec3(.86+.3*vigour,.9+.2*vigour,.92+.12*vigour);
        }
        vec3 root=6.5534*seat.xyz;
        if(dim.y>0.) {
          // Every leaf has a rank. Those above the share that belongs to this
          // distance have closed, and the others have grown to cover for them.
          float lens=clamp(OPENS,.12,1.4);
          float away=lens*distance(cameraPosition,instanceMatrix[3].xyz);
          float left=pow(127.5*dim.y/clamp(away,.1,${remote}.),3.984*dim.z);
          float size=pow(min(1.,left),-.46)*(1.-smoothstep(.85*left,left,seat.w));
          if(seat.w>=0.) transformed=root+(transformed-root)*size;
        }
        // Leaves within arm's reach have a mesh of their own.
        if(dim.w>.25 && seat.w>=0. && (kind<.5 || (dim.w<.75 && seat.w>0.)) && data.y>0. && distance((instanceMatrix*vec4(root,1.)).xyz,reached.xyz)<reached.w) transformed=root;
        // Farther off the wind moves a leaf by less than half a dot, and it need not be worked out.
        float still=smoothstep(30.,45.,distance(cameraPosition,instanceMatrix[3].xyz)*OPENS);
        if(summerTime>0. && still<1.){
          vec3 world=(instanceMatrix*vec4(transformed,1.)).xyz;
          float phase=dot(world.xz,vec2(-.16,.07))+.74*summerTime;
          float gust=.16+.84*smoothstep(.35,1.45,sin(phase)+.52*sin(phase*1.43+world.z*.08));
          float own=world.x*9.+world.z*7.;
          vec3 drift=.4*(1.-still)*smoothstep(0.,.7,summerTime)*data.y*gust*(vec3(.93,.12,-.36)*(.02+.01*sin(phase*2.7+own))
            +.004*vec3(sin(5.1*summerTime+own),cos(4.3*summerTime+own*1.7),sin(4.7*summerTime+own*1.3)));
          mat3 place=mat3(instanceMatrix);
          transformed+=(drift*place)/vec3(dot(place[0],place[0]),dot(place[1],place[1]),dot(place[2],place[2]));
        }
        // A corner that doesn't stand goes deep below the turf, its two sides close together. Each
        // corner decides for itself, so at a ragged edge one may go and the others stay: sent to a
        // common point, such blades were wedges a hand long. Left just under the turf they were thin
        // straws, and hung in the air over Moser's sunk garden.
        if(stand<=0.) transformed-=vec3(.0024*normal.x,.3,.0024*normal.z);
        #endif`,
        )
        .replace('#include <color_vertex>', '')
    // Most leaves are smaller than a dot (src/marquetry/corners.ts).
    shader.fragmentShader =
      '#define SMALL_AT_CORNERS\n#define SOFT_TURF abs(vPlant.y-4.)<.5\nvarying vec2 vStrand;\n' +
      `#ifdef TUFTS\n#define TUFT_SIDE .03\n${leavesLitText}\n#else\n#define TUFT_SIDE (gl_FrontFacing?.04:.02)\n#endif\n` +
      dapple +
      veins +
      rootSun +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
          // The sun sees the sketch of a plant, whose leaves lie across the real
          // ones and would draw steps on them. Shade falls from 5 cm away.
          #ifdef SUN_OFF
            sunOff=vPlant.y<3.5||vPlant.y>4.5 ? .05 : 0.;
          #endif
          float petal=1.-step(.5,abs(vPlant.y-3.));
          float blade=1.-step(.5,min(vPlant.y,min(abs(vPlant.y-1.),abs(vPlant.y-5.))));
          // Thin blades overshoot between samples, which showed as white sparks.
          vec3 tissue=clamp(vTone,0.,1.);
          // Far off one broad blade of grass stands for several. Draw them side by
          // side, each with a tip of its own and shade between.
          if(vStrand.y>1.4) {
            float many=clamp(floor(vStrand.y+.5),2.,5.), at=(vStrand.x*.5+.5)*many;
            float own=fract(sin(floor(at)*12.99+floor(vStrand.y*9.))*43.7);
            float edge=1.-abs(fract(at)*2.-1.), thin=fwidth(at)*2.;
            float drawn=smoothstep(-thin,thin,edge-.25-.55*(.5+.5*vPlant.z)*own);
            tissue*=mix(.5,1.12,mix(drawn,.62,smoothstep(.5,1.6,thin)))*mix(.86,1.14,own);
          }
          vec4 net=vec4(0.);
          #ifndef TUFTS
          if(blade>.5){
            net=leafVeins(vPlant.zw,vPlant.y>.5);
            #ifdef FINISH_AT_CORNERS
              // They fade as a leaf, some 4 cm from its middle to its tip, becomes a few dots.
              net*=1.-smoothstep(.04,.13,length(fwidth(vViewPosition))/.04);
            #endif
            // Whole round leaves are smooth, with faint veins.
            if(vPlant.y>4.5) net*=vec4(.8,1.,1.,.6);
            if(vPlant.y>.5){
              float r=length(vPlant.zw), way=atan(vPlant.z,vPlant.w);
              // The horseshoe of a zonal leaf follows its lobes.
              float ring=r+.05*cos(7.*way);
              if(abs(vPlant.y-1.)<.5) tissue*=1.-.36*smoothstep(.36,.52,ring)*(1.-smoothstep(.6,.78,ring));
              tissue*=.9+.17*r;
            }
            tissue=mix(tissue,tissue*1.22+vec3(.02,.026,.008),.75*net.x*(vPlant.y>.5 ? 1. : 1.15));
            // A few leaves are scarred: small dry flecks, pale round the edge.
            vec2 spot=vPlant.zw*2.6+vec2(41.*vTone.r,67.*vTone.b), at=fract(spot)-.5;
            float luck=fract(sin(dot(floor(spot),vec2(12.99,78.23)))*43758.5), hole=length(at+.25*(luck-.5));
            float scar=step(.955,luck)*(1.-smoothstep(.06,.17,hole))*(1.-smoothstep(.1,.4,fwidth(spot.x)));
            tissue=mix(tissue,mix(vec3(.23,.17,.07),vec3(.3,.29,.12),smoothstep(.05,.12,hole)),.8*scar);
            // Tissue between the veins is uneven in age and wax.
            tissue*=1.+(vPlant.y>.5 ? .1 : .16)*net.z;
          } else if(abs(vPlant.y-2.)<.5 && vPlant.w<-.05){
            vec3 bark=barkOf(vPlant.zw);
            tissue=mix(tissue,vec3(dot(tissue,vec3(.35)))*vec3(1.15,1.12,1.05),.75*bark.y)*bark.x;
            net.yw=bark.yz;
          } else if(petal>.5){
            // Fine lines run out from the claw, where the colour is deepest.
            float along=.5+.5*vPlant.w, line=vPlant.z*(1.3+along)*9.;
            float seen=1.-smoothstep(.25,.9,fwidth(line));
            // They wander and fork a little on their way out.
            line+=.45*sin(7.*along+2.3*line)+.3*sin(15.*along-1.1*line);
            // Halfway out each line is joined by a finer one.
            // Rounding can take a cosine past 1, and pow() of less than nothing is no number.
            float swing=clamp(cos(6.283*line),-.999,.999);
            float rib=max(pow(.5+.5*swing,2.),.7*smoothstep(.35,.6,along)*pow(.5-.5*swing,6.));
            // No two lines are equally deep, and none runs the whole way.
            float vary=.55+.45*sin(1.7*line+5.*along+31.*vTone.r);
            tissue*=(1.-mix(.42,.14,smoothstep(.15,.75,along))*seen*vary*rib)*mix(.62,1.05,smoothstep(0.,.6,along));
            // The blade is folded in shallow grooves between them.
            float fold=vPlant.z*2.6, near=1.-smoothstep(.12,.5,fwidth(fold));
            net=vec4(0.,near,0.,cos(6.283*fold)*smoothstep(0.,.25,along));
          }
          #endif
          // Undersides are paler and duller.
          #ifdef TUFTS
            // Of a tuft one half of the leaves shows them.
            tissue=tissue*vec3(1.05,1.05,1.1)+.003;
          #else
          if(!gl_FrontFacing) tissue=mix(tissue,vPlant.y>.5 ? tissue*vec3(1.2,1.15,1.35)+.012 : tissue*vec3(1.1,1.1,1.2)+.006,blade);
          #endif
          // Real leaves in the sun return some red and blue with their green: about 3 parts
          // of red and 1.5 of blue to 4 of green for box and chestnut.
          float grey=dot(tissue,vec3(.35,.6,.05));
          float leafy=blade*(1.-petal)*step(tissue.r,tissue.g);
          // Grey-green and cream-edged leaves stay grey (A45549S).
          float sage=smoothstep(.56,.68,tissue.b/max(.004,tissue.g));
          tissue=mix(tissue,vec3(grey),.2*leafy);
          // In the sun of A47096S leaves come out olive: as much red as green, and
          // half the blue, once the haze of the plate is taken off. Fourteen plates together have
          // blue at 0.8 of green beside neutral paths (treeCrown.ts), so we stand between the two.
          tissue*=mix(vec3(1.),mix(vec3(.95,.86,.9),vec3(.96,.94,.94),sage),leafy);
          diffuseColor.rgb=tissue;`,
        )
        .replace('#include <color_fragment>', '')
        // Simple leaves have a waxy upper face, duller where it has weathered.
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if(blade>.5 && vPlant.y<.5 && gl_FrontFacing) roughnessFactor=.29+.12*net.z+.14*net.x+.32*smoothstep(1.15,1.5,diffuseColor.r/max(.004,diffuseColor.g));`,
        )
        // Blades and stalks are too thin to have a dark side.
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          #ifdef TUFTS
            // The sky sees its leaves as they face on the whole, seen from here.
            float alike=clamp(vStrand.x,.334,1.), rest=.5*(1.-alike);
            vec3 tuftWay=normal, eyeward=normalize(vViewPosition);
            normal=normalize(rest*eyeward+(alike-rest)*dot(tuftWay,eyeward)*tuftWay);
          #endif
          if(abs(vPlant.y-3.)>.5 && abs(vPlant.y-3.)<1.5) normal*=faceDirection;
          if(net.y>.001){
            // The blade puffs up between sunken veins, and bark is cracked.
            vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
            vec3 r1=cross(dy,normal), r2=cross(normal,dx);
            float det=dot(dx,r1);
            // A small leaf puffs up less than a large one.
            vec2 px=dFdx(vPlant.zw), py=dFdy(vPlant.zw);
            float leaf=sqrt(length(cross(dx,dy))/max(abs(px.x*py.y-px.y*py.x),1e-9));
            // A blade seen nearly edge-on has too few pixels to show relief.
            float facing=smoothstep(.12,.5,abs(dot(normal,normalize(vViewPosition))));
            float scale=(petal>.5 ? .002*leaf : blade>.5 ? min(.0009,.02*leaf) : .0008)*net.y*facing;
            vec3 slope=sign(det)*(dFdx(net.w)*r1+dFdy(net.w)*r2)*scale;
            normal=normalize(abs(det)*normal-slope);
          }`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          float open=clamp(vPlant.x,0.,1.);
          // Where the light was traced ahead, a leaf is what it is in the trace: matt paint that lets
          // through as much as it sends back, and greener. Without that light, a little white on it
          // stands for the pale look of sunlit boughs, and washes the green out.
          float kept=0.;
          #ifdef SOFT_READ
            kept=softKnown;
          #endif
          #if NUM_DIR_LIGHTS > 0
            vec2 rises=vec2(mix(.1,0.,kept),mix(.62,.4,kept));
            #ifdef TUFTS
              // Half of its leaves are more open than it is as a whole, and the others less.
              vec2 opens2=min(vec2(1.),open*vec2(1.35,.42));
              vec2 beams=mix(vec2(.12*(1.-kept)),vec2(1.),smoothstep(vec2(rises.x),vec2(rises.y),opens2));
            #else
              float beam=mix(.12*(1.-kept),1.,smoothstep(rises.x,rises.y,open)+rootMore(open,rises));
            #endif
            float pixel=length(fwidth(vViewPosition));
            #ifdef TUFTS
              beams*=(vec2(.5)+.85*vec2(vStrand.y-.5,.5-vStrand.y));
              float beam=beams.x+beams.y;
              // Real leaves lie more or less aslant, and a dot takes in the more of one.
              float slant=mix(.9,1.7,fract(vStrand.y*37.7));
              vec3 leafAt=vViewPosition+vPlant.z*normalize(vViewPosition);
              if(directLight.color.g>.02) beam=1.8*(beams.x*dapple(leafAt,directLight.direction,opens2.x,slant*pixel)
                +beams.y*dapple(leafAt,directLight.direction,opens2.y,slant*pixel));
            #else
              if(blade>.5 && vPlant.y<.5 && directLight.color.g>.02) beam*=1.7*dapple(vViewPosition,directLight.direction,open,pixel);
            #endif
            #ifdef TUFTS
              // Its leaves lie every way around the one it is given, and so do those that shine.
              mat3 faces=mat3(rest,0.,0.,0.,rest,0.,0.,0.,rest)+(alike-rest)*mat3(tuftWay*tuftWay.x,tuftWay*tuftWay.y,tuftWay*tuftWay.z);
              vec2 lit=lightOn(faces,directLight.direction,geometryViewDir);
              reflectedLight.directDiffuse=BRDF_Lambert(diffuseColor.rgb)*directLight.color*lit.x;
              reflectedLight.directSpecular=directLight.color*sheenOn(faces,directLight.direction,geometryViewDir,.45);
              float before=lit.x, behind=lit.y;
            #else
              float facing=dot(normal,directLight.direction);
              float before=max(0.,facing), behind=max(0.,-facing);
            #endif
            float glow=pow(max(0.,-dot(geometryViewDir,directLight.direction)),3.);
            // Light through a leaf is yellower than the leaf, but a red leaf stays
            // red and a cream one cream.
            vec3 passing=mix(diffuseColor.rgb*(vPlant.y>4.5 ? vec3(.8,.95,.6) : vPlant.y>.5 ? vec3(1.08,1.2,.6) : mix(mix(vec3(.93,1.13,.46),vec3(1.,1.08,.7),smoothstep(.3,.5,diffuseColor.r)),vec3(.62,.5,.42),smoothstep(1.35,1.9,diffuseColor.r/max(.004,diffuseColor.g)))),diffuseColor.rgb*.75,petal);
            reflectedLight.directDiffuse*=beam;
            float stalk=1.-min(1.,petal+blade);
            reflectedLight.directSpecular*=beam*(1.-.7*petal)*mix(.7,.22,stalk)*(1.-.75*kept);
            // Wax and hairs scatter some of the sun before it meets any green, so lit
            // leaves are pale beside the shade between them (as in treeCrown.ts).
            reflectedLight.directDiffuse+=(1.-kept)*blade*(1.-petal)*TUFT_SIDE*vec3(1.,1.,.94)*RECIPROCAL_PI*directLight.color*beam*before;
            passing=mix(passing,diffuseColor.rgb*mix(vec3(1.1,1.3,.6),vec3(.9),petal),kept);
            reflectedLight.directDiffuse+=(1.-stalk)*passing*RECIPROCAL_PI*directLight.color*beam*mix(behind*.66+.12+glow,behind+.3*glow,kept);
          #endif
          float turf=1.-step(.5,abs(vPlant.y-4.));
          reflectedLight.directSpecular*=1.-.7*turf;
          // Sunlit lawns are about half as bright as the paving (A45499S, A45572S,
          // and more in A47096S).
          reflectedLight.directDiffuse*=mix(vec3(1.),1.15*mix(vec3(1.2),vec3(1.,1.1,.97),kept),turf)*mix(vec3(1.),vec3(1.,1.1,1.),kept*blade);
          #if NUM_DIR_LIGHTS > 0
            // Against the sun its light comes through the blades.
            reflectedLight.directDiffuse+=turf*open*glow*mix(.8,.4,kept)*diffuseColor.rgb*vec3(1.1,1.15,.5)*RECIPROCAL_PI*directLight.color;
          #endif
          float sky=mix(.09,1.,open*open);
          reflectedLight.indirectSpecular*=mix(sky*sky*(blade>.5 && vPlant.y<.5 ? mix(2.1,.5,kept) : .5),.06,turf);`,
        )
        // The bounced light of the grounds replaces the ambient light, so the
        // shade between the leaves has to come after it.
        .replace(
          '#include <aomap_fragment>',
          `#include <aomap_fragment>
          float leafHollow=mix(.4,1.62,open*open);
          float leafOwn=leafHollow*(.35>blade ? .8 : 1.6);
          // The cells of the traced light know the shade inside a bush already, so less of its own is laid over
          // them. Leaves as traced (docs/soft-light.md), flowers darker than that, or their heads turn flat and milky.
          float leafTraced=petal>.5 ? 1.15*leafHollow : blade>.35 ? mix(.65,1.35,open) : .8*leafHollow;
          reflectedLight.indirectDiffuse*=mix(mix(leafOwn,leafTraced,kept)*mix(vec3(.89,1.02,.77),vec3(1.),open)*mix(vec3(1.),vec3(1.,1.05,.8),kept*blade),mix(vec3(1.6,1.5,1.2),vec3(1.25,1.3,.95),kept)*vec3(1.5,1.6,1.5)*mix(.3,1.,open*open),turf);`,
        )
  }
  m.customProgramCacheKey = () => 'bedding'
  return m
}

// Beyond `close` a plot is drawn as one sketch, and beyond `remote` as a lighter
// one. Closer in every plant takes the detail its own distance asks for.
const close = 24,
  remote = 50
// Up to `whole` metres a steady plant shows every leaf. From there the share it
// keeps falls with distance to the power `fall`: the shader closes the leaves
// one by one and lets the rest grow. The meshes only leave out what is closed
// at their distance already, so a change of mesh cannot be seen.
const habits = new Map<Species, { whole: number; fall: number }>()
export function habit(kind: Species) {
  const row: { near: number; coarse: number; whole?: number } = species[kind]
  if (row.whole === undefined) return
  if (!habits.has(kind)) {
    const { whole, coarse } = row
    const fall = Math.min(
      2,
      Math.log(Math.max(10, 4 * coarse)) / Math.log(close / whole),
      Math.log(40) / Math.log(remote / whole),
    )
    habits.set(kind, { whole, fall: Math.round(64 * fall) / 64 })
  }
  return habits.get(kind)!
}
// Metres from which a mesh serves, where its share of the leaves is complete.
type Level = {
  name: string
  coarse: number
  fine?: boolean
  plain?: boolean
  until: number
  from?: number
}
const ladder = (kind: Species): Level[] => {
  const steady = habit(kind)
  if (steady) {
    // Within `reach` of the stem every leaf in the light has its full outline.
    const own: { near: number; reach?: number } = species[kind]
    const { whole, fall } = steady
    const second = Math.round(3.2 * whole) / 2
    const level = (name: string, from: number, until: number) => ({
      name,
      from,
      until,
      coarse: Math.max(1, (from / whole) ** fall),
    })
    return [
      ...(own.reach ? [{ ...level(' · fine', whole, own.reach), fine: true }] : []),
      level('', whole, second),
      level(' · middle', second, Infinity),
      level(' · distant', close, Infinity),
      // The shader counts no further than this, so the last one holds still.
      level(' · far', remote, Infinity),
    ]
  }
  // The others are drawn leaf by leaf, then with a few larger leaves for each
  // group. Species with a `fine` distance have one more level for plants
  // within arm's reach. Those with a `plain` distance draw flat petals and
  // leaves from `near` up to there, before they begin to thin out.
  const row: { near: number; coarse: number; fine?: number; plain?: number } = species[kind]
  const { near, coarse, fine, plain } = row
  return [
    ...(fine ? [{ name: ' · fine', coarse: 1, fine: true, until: fine }] : []),
    { name: '', coarse: 1, until: near },
    ...(plain ? [{ name: ' · plain', coarse: 1, plain: true, until: plain }] : []),
    { name: ' · middle', coarse, until: Infinity },
    { name: ' · distant', coarse: Math.max(10, 4 * coarse), until: Infinity },
    ...(grasses.has(kind)
      ? []
      : [{ name: ' · far', coarse: Math.max(24, 9 * coarse), until: Infinity }]),
  ]
}
// What the shader needs with every plant: its shade, then where its mesh begins
// in half metres and how fast the leaves close, or nothing.
const terms = (kind: Species, level: Level) => [
  0,
  2 * (level.from ?? 0),
  64 * (habit(kind)?.fall ?? 0),
  level.fine && habit(kind) ? (needled.has(kind) ? 128 : 255) : 0,
]
export const needled = new Set<Species>(['yew', 'cypress', 'weepingThuja', 'spruce', 'plume', 'deodar'])
const shapes = new Map<string, T.BufferGeometry>()
const shade = new Map<string, Float32Array>()
// In pieces a shape is cut once and for all, so conifers have their needles from the start. Else those
// of a bed grow when a visitor comes near (Close).
function shape(kind: Species, form: number, level: Level, whole = cutting) {
  const key = kind + form + level.name
  if (!shapes.has(key)) {
    const w = new Weave(form * 7919 + kind.length * 131 + 17, level.coarse, level.fine)
    w.steady = !!habit(kind)
    w.plain = !!level.plain
    w.needled = needled.has(kind)
    species[kind].grow(w)
    const [petals, leaves] = (swell as Record<string, number[]>)[kind + level.name] ?? [1, 1]
    // The two closest levels have the same leaves, and so the same shade.
    if (w.steady) shade.set(kind + form, w.hollow(shade.get(kind + form)))
    w.swell(petals, leaves)
    const g = w.geometry('Bedding · ' + kind)
    shapes.set(key, whole && level.fine && needled.has(kind) ? needles(g) : g)
  }
  return shapes.get(key)!
}
// Every plant the grounds can ask for, for the workshop to grow ahead.
export const nursery = (Object.keys(species) as Species[]).flatMap((kind) =>
  Array.from({ length: species[kind].forms }, (_, form) =>
    ladder(kind).map((level) => ({ kind, form, level })),
  ).flat(),
)
// Every plant grows by itself, so several workers can share them. Dealt out in
// turn, because the levels of one plant differ most in how long they take.
// `fine` asks for those within arm's reach alone, or for the others.
const dealt = (share: number, of: number, fine?: boolean) =>
  nursery
    .filter(({ level }) => fine === undefined || fine === !!level.fine)
    .filter((_, i) => i % of === share)
export const raisePlants = (share = 0, of = 1, fine?: boolean, whole?: boolean) =>
  dealt(share, of, fine).map(({ kind, form, level }) => shape(kind, form, level, whole))
/** One plant as it is within arm's reach, for the worker that grows it again (nearShapes.ts). */
export function raiseNear(kind: Species, form: number) {
  const level = ladder(kind).find(({ fine }) => fine)!
  const key = kind + form + level.name
  // One without its needles may be there. And as it goes to the page, nothing of it stays here.
  shapes.delete(key)
  const grown = shape(kind, form, level, true)
  shapes.delete(key)
  return grown
}
export const keepPlants = (grown: T.BufferGeometry[], share = 0, of = 1, fine?: boolean) =>
  dealt(share, of, fine).forEach(({ kind, form, level }, i) =>
    shapes.set(kind + form + level.name, grown[i]),
  )

// The plants within arm's reach are a sixth of all triangles, and the visitor
// starts away from any. The site opens without them. The next lighter plant
// stands in until its bed has them.
let finePlantsLater = false
export const openWithoutFinePlants = () => void (finePlantsLater = true)
// The beds that wait for them, for the queue of late shapes. Call it when they have
// grown. `prepare` gets one, to have its shader ready.
type Bed = { bed: Close; ball: T.Sphere; build: () => T.InstancedMesh }
let beds: Bed[] = []
export function lateBeds(prepare: (mesh: T.Mesh) => Promise<unknown>): Late[] {
  let first: Promise<unknown> | undefined
  return beds.splice(0).map(({ bed, ball, build }) => {
    let mesh: T.InstancedMesh
    return {
      balls: [ball],
      reach: 1.12 * bed.until[0],
      async ready() {
        await new Promise((resolve) => setTimeout(resolve))
        mesh = build()
        await (first ??= prepare(mesh))
      },
      show: () => bed.take(mesh),
    }
  })
}
// Those that no worker could grow, one at a time between frames.
export async function finishFinePlants() {
  for (const { kind, form, level } of nursery) {
    if (!level.fine || shapes.has(kind + form + level.name)) continue
    await new Promise((resolve) => setTimeout(resolve))
    shape(kind, form, level)
  }
}

type Plot = { matrices: Float32Array; colours: Float32Array; shades: Uint8Array }
// Set when a finer plant has come, so that the beds are looked at again.
let arrived = false
// Plants of one plot that a visitor can see singly. Each takes the detail its
// own distance asks for, so that no bed changes all at once.
class Close {
  // The first may still be on its way.
  levels: (T.InstancedMesh | undefined)[]
  until: number[]
  whole: Plot
  // Its plants within the plot.
  own: number[]
  chosen: Int8Array
  last = V(Infinity, 0, 0)
  zoom = 1
  // Whether its nearest mesh still waits for its needles.
  sprigs: boolean
  constructor(
    levels: (T.InstancedMesh | undefined)[],
    until: number[],
    whole: Plot,
    own: number[],
    sprigs: boolean,
  ) {
    this.sprigs = sprigs
    this.levels = levels
    this.until = until
    this.whole = whole
    this.own = own
    this.chosen = new Int8Array(own.length).fill(-1)
  }
  hide() {
    for (const mesh of this.levels) if (mesh) mesh.visible = false
  }
  take(mesh: T.InstancedMesh) {
    arrived = true
    this.levels[0] = mesh
    this.last.setScalar(Infinity)
    this.chosen.fill(-1)
  }
  show(eye: T.Vector3, zoom: number) {
    // Nothing changes until the visitor has taken part of a step.
    if (eye.distanceToSquared(this.last) > 0.02 || zoom !== this.zoom) {
      this.last.copy(eye)
      this.zoom = zoom
      this.sort(eye)
    }
    for (const mesh of this.levels) if (mesh) mesh.visible = mesh.count > 0
    const [first] = this.levels
    if (this.sprigs && first?.visible) {
      const { attributes, index } = needles(first.geometry)
      for (const [k, a] of Object.entries(attributes)) first.geometry.setAttribute(k, a)
      first.geometry.setIndex(index)
      this.sprigs = false
    }
  }
  // Its plants drawn with their full leaves.
  within(out: Plant[], _eye?: T.Vector3) {
    const mesh = this.levels[0]
    if (!mesh) return true
    const shape = mesh.geometry
    const full = (mesh.geometry.getAttribute('dim') as T.BufferAttribute).array[3]
    if (!mesh.visible || !full) return true
    for (let i = 0; i < this.own.length; i++) {
      const at = this.own[i]
      if (this.chosen[i] === 0)
        out.push({
          shape,
          matrix: this.whole.matrices,
          at,
          shade: this.whole.shades[at] / 255,
          needled: full < 255,
        })
    }
    return true
  }
  sort(eye: T.Vector3) {
    const { own, chosen, until } = this,
      { matrices, colours, shades } = this.whole
    let changed = false
    for (let i = 0; i < own.length; i++) {
      const o = 16 * own[i]
      const distance =
        this.zoom *
        Math.hypot(matrices[o + 12] - eye.x, matrices[o + 13] - eye.y, matrices[o + 14] - eye.z)
      const was = chosen[i]
      let level = until.findIndex((d) => distance < d)
      // Someone standing at the limit should not see a plant change its mind.
      if (was >= 0 && level > was && distance < 1.12 * until[was]) level = was
      if (!level && !this.levels[0]) level = 1
      if (level === was) continue
      chosen[i] = level
      changed = true
    }
    if (!changed) return
    for (const [level, mesh] of this.levels.entries()) {
      if (!mesh) continue
      const at = mesh.instanceMatrix.array as Float32Array,
        colour = mesh.instanceColor!.array as Float32Array
      const dim = mesh.geometry.getAttribute('dim') as T.BufferAttribute
      let n = 0
      for (let i = 0; i < own.length; i++) {
        if (chosen[i] !== level) continue
        const k = own[i]
        at.set(matrices.subarray(16 * k, 16 * k + 16), 16 * n)
        colour.set(colours.subarray(3 * k, 3 * k + 3), 3 * n)
        dim.array[4 * n++] = shades[k]
      }
      mesh.count = n
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = dim.needsUpdate = true
    }
  }
}

// So many metres before they are needed the leaves of a plant are asked for: two seconds on foot.
const ahead = 4
// Plants of one plot for the new core (marquetry/cut.ts), which takes the finest
// ones and finds by itself how much of each shows. Nothing changes from frame to frame.
const always = (
  kind: Species,
  form: number,
  level: Level,
  plot: Plot,
  own: number[],
  mesh: T.InstancedMesh,
  scene: T.Scene,
) => {
  const { matrices, colours, shades } = plot
  const full = terms(kind, level)[3]
  const dim = new Uint8Array(4 * own.length)
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * own.length), 3)
  own.forEach((k, i) => {
    mesh.instanceMatrix.array.set(matrices.subarray(16 * k, 16 * k + 16), 16 * i)
    mesh.instanceColor!.array.set(colours.subarray(3 * k, 3 * k + 3), 3 * i)
    // No leaf closes with distance.
    dim.set([shades[k], 0, 0, full], 4 * i)
  })
  mesh.geometry.setAttribute('dim', new T.InstancedBufferAttribute(dim, 4, true))
  // As no leaf grows, only the wind carries it: .4 times .03 and .004 along each axis.
  mesh.geometry.userData.moves = 0.016
  if (!small.has(kind)) mesh.layers.enable(leavesInGlass)
  scene.add(mesh)
  return {
    mesh,
    /** Nothing of it is asked for from farther than this. */
    reach: full ? level.until + ahead : 0,
    show() {},
    hide() {},
    within(out: Plant[], eye: T.Vector3) {
      if (!full) return true
      // The page has only the pieces of a plant. Whoever comes near needs its leaves one by one.
      let shape: T.BufferGeometry | undefined
      for (const at of own) {
        const o = 16 * at
        const away = Math.hypot(
          matrices[o + 12] - eye.x,
          matrices[o + 13] - eye.y,
          matrices[o + 14] - eye.z,
        )
        if (away > level.until + ahead) continue
        shape ??= nearShape(kind, form, mesh.geometry)
        if (away > level.until) continue
        if (!shape) return false
        out.push({ shape, matrix: matrices, at, shade: shades[at] / 255, needled: full < 255 })
      }
      return true
    },
  }
}

// Draw everything sown so far. Returns the per-frame choice of detail.
export const plantBedding = (scene: T.Scene, clock: { value: number }) => atOnce(bedding(scene, clock))
export function* bedding(scene: T.Scene, clock: { value: number }) {
  const material = beddingMaterial(clock)
  // By a number, as there are too many plants to write a name for each.
  type Sown = (typeof sown)[number]
  const plots = new Map<
    number | string,
    { kind: Species; form: number; plants: Required<Seedling>[]; alike?: Sown['alike'] }
  >()
  const hedges = stretches(scene, material)
  const cells = 2 ** 14,
    kinds = Object.keys(species)
  let count = 0
  for (const { species: kind, plants, alike } of sown) {
    if (alike && cutting) {
      plots.set(`${kind} ${alike.name} ${plots.size}`, { kind, form: 0, plants, alike })
      continue
    }
    // Turf comes and goes with the visitor, so its plots are smaller.
    const wide = kind === 'box' || kind === 'dwarfBox' ? 8 : grasses.has(kind) ? 6 : 16
    const alone = singles.has(kind),
      { forms } = species[kind],
      which = kinds.indexOf(kind)
    for (const p of plants) {
      const x = Math.floor(p.x / wide),
        z = Math.floor(p.z / wide)
      const form = (alone ? count++ : Math.abs(x + 2 * z)) % forms
      const key = ((x + cells / 2) * cells + z + cells / 2) * 4096 + which * 16 + form
      const plot = plots.get(key)
      if (plot) plot.plants.push(p)
      else plots.set(key, { kind, form, plants: [p] })
    }
  }
  sown.length = 0
  const within = new NearLeaves(scene, material)
  const asked = V(Infinity, 0, 0)
  // Whether leaves within reach are still to be made.
  let unmade = false
  beds = []
  const pieces = cutting
  const drawn: {
    near: (Pick<Close, 'show' | 'hide' | 'within'> & { reach?: number })[]
    sketches: T.InstancedMesh[]
    /** Nothing of it changes until the visitor has gone this far in all. */
    due: number
    ball: T.Sphere
    end: number
    away?: Away
  }[] = []
  // From the air a bed is a few pixels deep. There every third plant stands for
  // its neighbours too, and all plots of one kind in a wide cell are one mesh. In
  // pieces plants get simpler by themselves, however far away.
  type Away = {
    kind: Species
    plants: Required<Seedling>[]
    end: number
    mesh?: T.InstancedMesh
    ball: T.Sphere
  }
  const wideCell = 48
  const endOf = (kind: Species) => (small.has(kind) ? 120 : 180)
  const aways = new Map<string, Away>()
  const away = (kind: Species, plants: Required<Seedling>[]) => {
    const [{ x, z }] = plants
    const key = [kind, Math.floor(x / wideCell), Math.floor(z / wideCell)].join()
    if (!aways.has(key)) aways.set(key, { kind, plants: [], end: endOf(kind), ball: new T.Sphere() })
    const group = aways.get(key)!
    group.plants.push(...plants.filter((_, i) => i % 3 === 0))
    return group
  }
  const matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    lean = new T.Quaternion(),
    at = V(0, 0, 0),
    size = V(0, 0, 0),
    colour = new T.Color()
  const field = (kind: Species, form: number, level: Level, size: number) => {
    // Instances carry their own light, so each mesh has its own shell
    // around the shared buffers.
    const g = new T.BufferGeometry(),
      whole = shape(kind, form, level)
    g.boundingSphere = whole.boundingSphere
    g.boundingBox = whole.boundingBox
    // Its third number tells leaf, stem and petal apart. The shader picks blades of grass.
    g.userData.massed = {
      by: 'data',
      at: 2,
      stirred: grasses.has(kind),
      // How much sky it sees, its colour and the way it faces. A blade of grass carries its
      // rank there, and halfway between two ranks it would never stand.
      mixes: grasses.has(kind) ? undefined : { data: 1, tone: 3, normal: 3 },
    }
    for (const [k, a] of Object.entries(whole.attributes)) g.setAttribute(k, a)
    g.setIndex(whole.index)
    const mesh = new T.InstancedMesh(g, material, size)
    mesh.receiveShadow = true
    mesh.userData.customFinish = true
    mesh.layers.set(closeCity)
    mesh.name = 'Bedding · ' + kind + level.name
    return mesh
  }
  // Whole plots, one mesh for each level, over one set of places.
  const raise = (kind: Species, form: number, plants: Required<Seedling>[], levels: Level[]) => {
    const meshes = levels.map((level) => field(kind, form, level, plants.length))
    const last = meshes[meshes.length - 1]
    plants.forEach((p, i) => {
      turn.setFromAxisAngle(up, p.turn).premultiply(lean.setFromUnitVectors(up, p.tilt))
      last.setMatrixAt(
        i,
        matrix.compose(at.set(p.x, p.y, p.z), turn, size.set(p.size, p.height, p.size)),
      )
      last.setColorAt(i, colour.setHex(p.colour))
    })
    last.computeBoundingSphere()
    last.boundingSphere!.radius += 0.05
    const shades = Uint8Array.from(plants, (p) => 255 * p.shade)
    for (const [k, mesh] of meshes.entries()) {
      const own = terms(kind, levels[k])
      const each = new Uint8Array(4 * plants.length)
      for (let i = 0; i < plants.length; i++) {
        each[4 * i] = shades[i]
        each[4 * i + 1] = own[1]
        each[4 * i + 2] = own[2]
        each[4 * i + 3] = own[3]
      }
      const dim = new T.InstancedBufferAttribute(each, 4, true)
      mesh.instanceMatrix = last.instanceMatrix
      mesh.instanceColor = last.instanceColor
      mesh.boundingSphere = last.boundingSphere
      mesh.geometry.setAttribute('dim', dim)
      // The offline bakes see the coarse level alone. Frames choose their own.
      mesh.visible = mesh === last
    }
    return { meshes, shades }
  }
  const turf: T.InstancedMesh[][] = []
  for (const { kind, form, plants, alike } of plots.values()) {
    yield
    const steps = ladder(kind)
    if (grasses.has(kind)) {
      const { meshes } = raise(kind, form, plants, steps)
      scene.add(...meshes)
      turf.push(meshes)
      continue
    }
    const { meshes: sketches, shades } = raise(kind, form, plants, steps.slice(-2))
    scene.add(...sketches)
    // The sun and the mirrors only need the lightest plant. Clipped tiles lie
    // on a core that already casts.
    sketches[0].castShadow = kind !== 'box' && kind !== 'dwarfBox' && kind !== 'yew'
    if (!small.has(kind)) sketches[1].layers.enable(roughPlants)
    // Glass mirrors the plants themselves, which get simpler with their size in the mirror.
    if (!small.has(kind) && !pieces) sketches[0].layers.enable(leavesInGlass)
    sketches[0].layers.enable(lampShadow)
    const ball = sketches[0].boundingSphere!
    const plot: Plot = {
      matrices: sketches[0].instanceMatrix.array as Float32Array,
      colours: sketches[0].instanceColor!.array as Float32Array,
      shades,
    }
    const forms = mixed.has(kind) ? species[kind].forms : 1
    const nearby = steps.slice(0, -2)
    // Those of a hedge that tufts replace go by lots.
    const parts = (alike ? lots(plot.matrices, alike.place.clone().invert()) : [plants.map((_, i) => i)])
      .flatMap((lot) =>
        Array.from({ length: forms }, (_, f) => ({ f, own: lot.filter((i) => i % forms === f) })),
      )
      .filter(({ own }) => own.length)
    const near = parts.map(({ f, own }) => {
      const build = (level: Level) => {
        const mesh = field(kind, forms > 1 ? f : form, level, own.length)
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * own.length), 3)
        mesh.instanceColor.setUsage(T.DynamicDrawUsage)
        const set = terms(kind, level)
        const dim = new T.InstancedBufferAttribute(
          Uint8Array.from({ length: 4 * own.length }, (_, i) => set[i % 4]),
          4,
          true,
        )
        mesh.geometry.setAttribute('dim', dim.setUsage(T.DynamicDrawUsage))
        mesh.boundingSphere = ball
        mesh.visible = false
        scene.add(mesh)
        return mesh
      }
      if (pieces)
        return always(
          kind,
          forms > 1 ? f : form,
          nearby[0],
          plot,
          own,
          field(kind, forms > 1 ? f : form, nearby[0], own.length),
          scene,
        )
      const late = finePlantsLater && !!nearby[0].fine
      const levels = nearby.map((level, i) => (late && !i ? undefined : build(level)))
      const bed = new Close(
        levels,
        nearby.map((level) => level.until),
        plot,
        own,
        needled.has(kind),
      )
      if (late) beds.push({ bed, ball, build: () => build(nearby[0]) })
      return bed
    })
    if (alike) {
      const { name, place } = alike
      const stretch = (): Stretch => {
        const back = place.clone().invert(),
          places = new Float32Array(16 * plants.length)
        for (let i = 0; i < plants.length; i++)
          matrix
            .fromArray(plot.matrices, 16 * i)
            .premultiply(back)
            .toArray(places, 16 * i)
        const which = Uint8Array.from(plants, (_, i) => (forms > 1 ? i % forms : form))
        return { kind, places, which, dim: Float32Array.from(shades, (v) => v / 255) }
      }
      hedges.add(
        name,
        place,
        stretch,
        near.map((plants) => (plants as { mesh: T.InstancedMesh }).mesh),
        ball,
      )
    }
    const end = endOf(kind)
    drawn.push({ near, sketches, ball, end, due: 0, away: pieces ? undefined : away(kind, plants) })
  }
  for (const group of aways.values()) {
    yield
    const wider = group.plants.map((p) => ({ ...p, size: 1.7 * p.size, height: 1.1 * p.height }))
    const { meshes } = raise(group.kind, 0, wider, ladder(group.kind).slice(-1))
    group.mesh = meshes[0]
    group.mesh.name += ' from the air'
    group.mesh.visible = false
    group.ball = group.mesh.boundingSphere!
    scene.add(group.mesh)
  }
  const tiles = 11
  const roam = meadow(
    scene,
    raise(
      'sward',
      0,
      Array.from({ length: tiles * tiles }, (_, k) => ({
        x: ((k % tiles) + 0.5) * (cell / tiles),
        y: 0,
        z: (Math.floor(k / tiles) + 0.5) * (cell / tiles),
        size: 0.94,
        height: 1.25,
        turn: ((k * 7) % 4) * (Math.PI / 2),
        tilt: up,
        colour: 0xffffff,
        shade: 0.15,
      })),
      ladder('sward').slice(0, 1),
    ).meshes[0],
  )
  const plotted = lawnPlots(scene, turf)
  // `zoom` is below 1 for a long lens, which sees leaves as if from nearer.
  const shownFor = V(Infinity, 0, 0)
  let shownAt = 0,
    gone = 0
  const lawns = (eye: T.Vector3, forPool = false) => {
    roam(eye)
    plotted(eye, forPool)
  }
  // Whether the lawns are laid out for a pool just now, and not for the visitor.
  let elsewhere = false
  const show = (eye: T.Vector3, zoom = 1, forPool?: ForPool) => {
    if (!forPool) hedges.show(eye, zoom)
    // In pieces all but the lawns is right from anywhere, also the leaves within the visitor's reach.
    if (forPool && pieces) {
      // The visitor's image under the water is as far from every blade as the visitor is. Laying out
      // plants for it, and again for the visitor, made all leaves within reach anew in each picture.
      if (forPool === 'mirror' && Math.hypot(eye.x - shownFor.x, eye.z - shownFor.z) < 0.01) {
        if (elsewhere) lawns(shownFor)
        elsewhere = false
        return
      }
      elsewhere = true
      return lawns(eye, forPool === 'side')
    }
    // All of it only depends on where the visitor stands.
    if (!arrived && !unmade && shownFor.equals(eye) && shownAt === zoom) {
      if (elsewhere) lawns(eye)
      elsewhere = false
      return
    }
    elsewhere = false
    // Most beds are far from any distance at which they change.
    const anew = arrived || shownAt !== zoom || shownFor.x === Infinity
    gone = anew ? 0 : gone + shownFor.distanceTo(eye)
    arrived = false
    shownFor.copy(eye)
    shownAt = zoom
    lawns(eye)
    let swapped = false
    for (const { mesh, ball, end } of aways.values()) {
      const before = mesh!.visible
      mesh!.visible = zoom * (eye.distanceTo(ball.center) - ball.radius) >= end
      if (mesh!.visible !== before) swapped = true
    }
    for (const bed of drawn) {
      if (!anew && !swapped && gone < bed.due) continue
      const { near, sketches, ball, end, away } = bed
      const distance = zoom * (eye.distanceTo(ball.center) - ball.radius)
      const nearby = distance < close
      // A plot at hand is asked every time.
      const room = nearby ? 0 : Math.min(...[close, remote, end].map((d) => Math.abs(distance - d)))
      bed.due = gone + room / zoom - 0.01
      for (const plants of near) {
        if (nearby) plants.show(eye, zoom)
        else plants.hide()
      }
      // The sketches also serve the sun and the mirrors.
      for (const [i, mesh] of sketches.entries()) {
        mesh.visible = !away?.mesh!.visible
        if (!pieces && !nearby && distance < remote === !i) mesh.layers.enable(closeCity)
        else mesh.layers.disable(closeCity)
      }
    }
    const gap = eye.distanceToSquared(asked)
    if (unmade || gap > 0.01) {
      asked.copy(eye)
      const plants: Plant[] = []
      let there = true
      for (const { near, ball } of drawn) {
        const away = eye.distanceTo(ball.center) - ball.radius
        for (const plot of near)
          if (away < (plot.reach ?? Infinity) + 1) there = plot.within(plants, eye) && there
      }
      // Whoever walks gets them some at a time. A photograph or a landing has all at once.
      // Every shrub leaves out what is within the same distance, so all wait for the last one.
      if (!there) plants.length = 0
      unmade = within.sort(eye, plants, gap < 1 ? 60 : Infinity) || !there
    }
  }
  hedges.begin()
  return show
}
