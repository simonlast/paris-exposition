import balusterSky from '../../baked/balusterSky.json' with { type: 'json' }
import { withBounce } from '../../renderer/vault.ts'
import * as T from 'three'
import { Masonry, stoneVisibility } from './quayStone.ts'
const pitch = 0.4056
const base = -4.816
const centre = 63.6
const spring = -4.5
const radius = 2.875
const shoulder = 3.337
const rollDepth = 0.069 // Trial against the Rol reveal, between 54 and 81 mm.
const step = 0.224
const keyShift = 0.06
const keyLean = 1.23
const halfKey = 3.96 // Degrees from the crown to either bed.
const keyHead = 0.28 // Half-width at the cornice in metres.
const deg = Math.PI / 180
const lining = [1.34, 1.427, 1.475, 1.51, 1.532, 1.72, 2, 3.4, 7, 12, 16]
// Horizontal bed to outer corner, change of direction, groove at the reveal.
// Heights in metres from the four-cap frame. Angles measured from the left foot.
const turns = [3.24, 3.24, 3.23, 3.178, 3.128, 3.041, 2.894, 2.724, 2.504, 2.261, 2.017, 1.701]
const angles = [
  -5,
  1.9,
  9.3,
  16.2,
  23,
  30.2,
  37.1,
  43.8,
  49.5,
  55,
  60.57,
  65.76,
  72.1,
  78.87,
  90 - halfKey - keyLean,
]
const arcTop = [1.701, 1.226, 0.758, keyHead + keyShift]
const rightAngles = [64.38, 69.72, 76.23, 81.7, 90 - halfKey + keyLean]
const rightHeads = [1.84, 1.49, 1.02, 0.6, keyHead - keyShift]
const relief = (v: number) => Math.pow(Math.max(0, Math.sin(v * Math.PI)), 0.64)
const blend = T.MathUtils.lerp
function course(k: number, t: number, side: number) {
  const a = base + pitch * (k + t) - Math.max(0, k + t - 10) * 0.073
  const angle = (i: number) => (i >= 11 && side > 0 ? rightAngles[i - 11] : angles[i])
  const theta = blend(angle(k), angle(k + 1), t) * deg
  const roll = relief(t)
  const r = radius - rollDepth * roll
  const mouth = r * Math.cos(Math.max(0, theta))
  const end =
    k === 0
      ? blend(base, spring + radius * Math.sin(angles[1] * deg), t)
      : spring +
        r * Math.sin(theta) +
        (side < 0 ? 0.033 : -0.012) *
          T.MathUtils.smoothstep(theta, 0.98, 1.34) *
          (1 - T.MathUtils.smoothstep(theta, 1.4, (90 - halfKey + side * keyLean) * deg))
  const head = side > 0 ? rightHeads : arcTop
  const corner = (i: number) => (i >= 11 ? head[i - 11] : turns[i])
  const top = blend(corner(k), corner(k + 1), t)
  // The radial beds converge at the crown. Retain the measured outer
  // peaks and taper the depth of the grooves as the pitch decreases.
  return {
    x: mouth,
    y: end,
    joint: top,
    bed: Math.min(-0.428, a),
    z: 0.084 * (roll + 0.39 * (1 - roll) * T.MathUtils.smoothstep(k + t, 10, 12)),
    theta,
    roll,
  }
}
// Reprojected vertical joints on the southwest lamp cheek. Rows count
// upwards from the plinth. The outermost two rows are less certain.
const outerJoints = [
  [4.775, 3.895],
  [4.265],
  [4.775, 3.805],
  [4.23],
  [4.755, 3.8],
  [4.27],
  [4.75, 3.78],
  [4.275],
  [4.745, 3.785],
  [4.275],
  [4.8, 3.85],
]
// Depth behind the front groove plane, counted from the bottom.
// No usable station in the lowest or the shadowed higher courses.
const revealJoints = [0, 0.53, 0.76, 0.53, 0.735]
function projectingCourse(g: Masonry, side: number, k: number, tone: (t: number) => number) {
  // An arris, a shallow trough and slightly raised mortar. Blend the
  // profile into the horizontal bed so adjoining solids close.
  const sections: Array<[x: number, cut: number, mortar: number]> = []
  // The outer rows lie underneath the drip and beside the plinth.
  // Their fills are less distinct in 751 than those on the open face.
  const contrast = k === 10 ? 0.2 : k === 0 ? 0.65 : 1
  if (side < 0)
    for (const x of outerJoints[k]) {
      for (const [dx, cut, fill] of [
        [0.032, 0, 0],
        [0.02, -0.003, 0.5],
        [0, -0.001, 1],
        [-0.02, -0.003, 0.5],
        [-0.032, 0, 0],
      ]) {
        sections.push([x + dx, cut, fill * contrast])
      }
    }
  const slices = sections.length + 1
  g.patch(
    slices,
    14,
    (u, v) => {
      const q = course(k, v, side)
      const i = Math.round(u * slices)
      const [x, cut, mortar] =
        i === 0 ? [5.43, 0, 0] : i === slices ? [shoulder - q.z * 0.84, 0, 0] : sections[i - 1]
      return [side * x, q.bed, q.z + step + cut * q.roll, tone(v), 2 + mortar]
    },
    side > 0,
  )
}
// Rol 751 x7832–7983. The narrow vertical strip on the right is read as the
// exposed return of the key. Its opposite edge is hidden from Rol.
// W14 and W30 show the wider head, the upper bevel and the lowered toe.
function keystone(g: Masonry) {
  const n = 30
  const cut = 0.084 * 0.39
  // Use a single rolled section from joint to joint.
  // The last short interval on either side carries the vertical return.
  function section(v: number) {
    const u = 2 * v - 1
    const t = Math.abs(u)
    const r = Math.sqrt(Math.max(0, 1 - u * u))
    // The narrow pale return in Rol and W14 runs between two darker
    // boundaries. A short splayed land separates the front and side.
    const lip = T.MathUtils.smoothstep(t, 0.73, 0.8)
    const turn = T.MathUtils.smoothstep(t, 0.94, 1)
    const a = (u * halfKey - keyLean) * deg
    return {
      top: u * keyHead - keyShift,
      x: radius * Math.sin(a),
      y: spring + radius * Math.cos(a),
      drop: 0.099 * r,
      bevel: 0.047 * (1 - turn),
      face: cut + (0.072 - 0.032 * lip) * (1 - turn) + 0.064 * r,
      tone: 0.78 + 0.18 * r,
    }
  }
  function atY(p: ReturnType<typeof section>, y: number) {
    return blend(p.top, p.x, (y + 0.428) / (p.y - p.drop + 0.428))
  }
  // The head seats under the cornice. Close the return at the first
  // and last joint, then turn the shallow chamfer down onto the face.
  g.patch(1, n, (u, v) => {
    const p = section(v)
    return [p.top, -0.428, blend(0.004, p.face - p.bevel, u), p.tone]
  })
  g.patch(1, n, (u, v) => {
    const p = section(v)
    const y = -0.428 - 0.052 * u
    return [atY(p, y), y, p.face - p.bevel * (1 - u), p.tone]
  })
  g.patch(1, n, (u, v) => {
    const p = section(v)
    const y = blend(-0.48, p.y - p.drop, u)
    return [atY(p, y), y, p.face, p.tone]
  })
  const runs = [0, 0.15, 0.38, 0.7, 1, ...lining]
  g.patch(runs.length - 1, n, (u, v) => {
    const p = section(v)
    const run = runs[Math.round(u * (runs.length - 1))]
    const turn = T.MathUtils.clamp((run - 1.427) / 0.105, 0, 1)
    return [
      p.x,
      p.y - p.drop * Math.sqrt(1 - turn * turn),
      p.face * (1 - T.MathUtils.smoothstep(run, 1.65, 2)) - run,
      blend(p.tone, 0.4, T.MathUtils.smoothstep(run, 1.46, 1.72)),
    ]
  })
}
function opening(g: Masonry) {
  keystone(g)
  for (const side of [-1, 1]) {
    const forward = side > 0
    // The measured left and right approach the key in unequal counts.
    const count = forward ? 10 + rightAngles.length : angles.length - 1
    for (let k = 0; k < count; k++) {
      const tone = (v: number) =>
        (0.92 + 0.03 * Math.sin(k * 3.74)) *
        (k > 9 ? 0.82 + 0.18 * relief(v) ** 0.29 : 0.19 + 0.81 * relief(v) ** 0.35)
      if (k < 11) {
        // Turn the moulding into the exposed bearing beside the last iron post.
        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * 5.43, q.bed, blend(step + q.z, -1.81, u), tone(v) * 0.91]
          },
          !forward,
        )

        projectingCourse(g, side, k, tone)
        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * (shoulder - q.z * 0.84), q.bed, q.z + step * (1 - u), tone(v) * 0.75]
          },
          forward,
        )
        g.patch(
          1,
          14,
          (u, v) => {
            const q = course(k, v, side)
            return [side * blend(shoulder - q.z * 0.84, q.joint, u), q.bed, q.z, tone(v)]
          },
          forward,
        )
      }
      g.patch(
        1,
        14,
        (u, v) => {
          const q = course(k, v, side)
          return [side * blend(q.joint, q.x, u), blend(q.bed, q.y, u), q.z, tone(v)]
        },
        forward,
      )
      // The profile continues down the intrados. The first ~1.5 m are visible in Rol.
      const seam = side < 0 ? (revealJoints[k] ?? 0) : 0
      const lip = seam ? [seam - 0.031, seam - 0.019, seam + 0.019, seam + 0.031] : [0.15, 0.38, 0.7, 1]
      const runs = [0, ...lip, ...lining]
      g.patch(
        runs.length - 1,
        14,
        (u, v) => {
          const q = course(k, v, side)
          const station = Math.round(u * (runs.length - 1))
          // The first four stations use the groove plane, not the
          // changing face of the roll, as their depth datum.
          const run = runs[station] + (seam && station >= 1 && station <= 4 ? q.z : 0)
          const joint = seam && (station === 2 || station === 3)
          // Turn the ridge into the lining on a quarter ellipse.
          const uEnd = T.MathUtils.clamp((run - 1.427) / 0.105, 0, 1)
          const plain = 1 - Math.sqrt(1 - uEnd * uEnd)
          const a = q.theta
          const back = plain * rollDepth * q.roll + (joint ? 0.003 * q.roll : 0)
          return [
            side * (q.x + back * Math.cos(a)),
            q.y + back * Math.sin(a),
            q.z * (1 - T.MathUtils.smoothstep(run, 1.65, 2)) - run,
            blend(tone(v) * (joint ? 1.4 : 1), 0.4, T.MathUtils.smoothstep(run, 1.46, 1.72)),
          ]
        },
        forward,
      )
    }
    for (const [from, to, z] of [
      [radius, shoulder, 0.026],
      [shoulder, 5.4, step + 0.026],
    ]) {
      if (side < 0 && from === shoulder) {
        // In Rol the thin filled joint disappears at the horizontal bed.
        // The supporting core reaches just inside the bevel on both axes.
        const bed = -5.34,
          station = 4.906
        const a = from - 0.004,
          b = to + 0.004
        g.block(-(a + b) / 2, bed, z - 0.24, b - a, -4.815 - bed, 0.48, 0.003, 0.87)
        for (const [start, end] of [
          [a, station - 0.006],
          [station + 0.006, b],
        ]) {
          g.block(-(start + end) / 2, -6.1, z - 0.24, end - start, bed + 6.1, 0.48, 0.003, 0.84)
        }
        // Near-flush mortar closes the two bevels at the bed.
        g.block(-(a + b) / 2, bed - 0.014, z - 0.011, b - a - 0.01, 0.028, 0.0217, 0, 0.81)
        g.block(-station, -6.095, z - 0.016, 0.04, bed + 6.095, 0.028, 0, 1.29)
      } else {
        g.block((side * (from + to)) / 2, -6.1, z - 0.24, to - from + 0.008, 1.285, 0.48, 0.012, 0.84)
      }
    }
    g.block(side * (radius + 0.231), -6.1, -0.743, 0.46, 1.286, 1.496, 0.009, 0.84)
    g.block(side * 4.36, -6.29, 0.074, 2.14, 0.232, 0.34, 0.007, 0.59)
    g.block(side * 4.36, -6.1, -0.982, 2.14, 1.285, 1.71, 0.012, 0.81)
    g.block(side * 4.36, -8.9, -0.81, 2.14, 2.83, 2.08, 0, 0.52)
    // The base groove climbs into the opening in Rol. Ray intersections
    // on the jamb plane constrain the ends. Its inset depth is estimated.
    const sill = [
      [-6.09, 0.027, 0.63],
      [-5.91, 0.027, 0.73],
      [-5.868, 0.041, 0.74],
      [-5.843, 0.042, 0.69],
      [-5.808, 0.009, 0.32],
      [-5.79, 0.007, 0.28],
      [-5.758, 0.023, 0.71],
      [-5.68, 0.023, 0.86],
      [-4.852, 0.023, 0.86],
      [-4.821, 0.014, 0.76],
      [-4.814, 0, 0.38],
    ]
    g.patch(
      4,
      sill.length - 1,
      (u, v) => {
        const [h, projection, tone] = sill[Math.round(v * (sill.length - 1))]
        const ramp =
          T.MathUtils.smoothstep(h, -6.09, -5.91) * (1 - T.MathUtils.smoothstep(h, -5.68, -4.85))
        return [side * (radius - projection), h + 0.33 * u * ramp, 0.021 - 1.54 * u, tone]
      },
      forward,
    )
    for (const [d, up] of [
      [0.021, 0],
      [-1.519, 0.33],
    ]) {
      g.patch(
        1,
        sill.length - 1,
        (u, v) => {
          const [h, projection, tone] = sill[Math.round(v * (sill.length - 1))]
          const ramp =
            T.MathUtils.smoothstep(h, -6.09, -5.91) * (1 - T.MathUtils.smoothstep(h, -5.68, -4.85))
          return [side * (radius + blend(-projection, 0.02, u)), h + up * ramp, d, tone]
        },
        forward === d < 0,
      )
    }
    g.block(side * (radius + 0.23), -6.1, -8.734, 0.46, 1.285, 14.56, 0.002, 0.57)
    // Inner sill turns underneath the jamb, closing the narrow seam at the bed.
    g.block(side * (radius + 0.013), -4.856, -8.74, 0.058, 0.041, 14.54, 0.002, 0.38)
    g.block(side * 4.15, -6.15, -8.83, 2.22, 5.75, 14.65, 0.014, 0.065)
  }
}
export function cornice(g: Masonry) {
  const shafts: T.BufferGeometry[] = []
  const top = -0.439
  for (const [h, t, d, r] of [
    [0, 0.192, 0.008, 0.004],
    [0.186, 0.068, 0.3, 0.009],
    [0.25, 0.089, 0.225, 0.012],
    [0.335, 0.242, 0.385, 0.074],
    [0.57, 0.138, 0.255, 0.016],
  ]) {
    g.block(0, top + h, d - 1, shoulder * 2 + 0.03, t, 2, r, 0.94)
    for (const s of [-1, 1]) g.block(s * (shoulder + 1.05), top + h, d - 1 + step, 2.109, t, 2, r, 0.94)
  }
  g.block(0, 0.25, -0.31, 7.04, 0.15, 0.8, 0.016, 0.88)
  for (const side of [-1, 1]) {
    // The die bears on a projecting foot. Keep the narrow face returns
    // clear of the first baluster and carry the bed through to the deck.
    const x = side * 4.34
    g.block(x, 0.153, -0.714, 1.96, 0.197, 1.928, 0.009, 0.93)
    g.block(x, 0.336, -0.714, 1.978, 0.038, 1.946, 0.009, 0.84)
    g.block(x, 0.369, -0.714, 1.847, 0.84, 1.812, 0.012, 0.89)
    g.block(x, 0.379, 0.132, 1.775, 0.822, 0.169, 0.009, 1.05)
    g.block(x, 0.381, 0.126, 0.965, 0.813, 0.209, 0.005, 1.04)
    // The return steps back to the first exposed neck. The rear of the
    // opposite stop is beyond Rol but Léon confirms a complete second bay.
    const stop = side < 0 ? 3.136 : 3.018
    const jamb = 3.47 - stop
    g.block(side * (stop + jamb / 2), 0.38, -0.162, jamb, 0.75, 0.495, 0.012, 0.91)
    g.block(side * (stop + jamb / 2), 0.439, -0.089, jamb - 0.018, 0.592, 0.399, 0.012, 1.04)
    for (let i = 0; i < 9; i++) {
      // The two runs are evenly pitched, with an estimated common offset.
      const x = -0.061 + side * (0.944 + 0.249 * i)
      g.block(x, 0.391, -0.171, 0.243, 0.073, 0.243, 0.005, 0.92)
      shafts.push(
        g.turned(x, 0.46, -0.171, [
          [0, 0.104, 0.83],
          [0.013, 0.108],
          [0.029, 0.089],
          [0.039, 0.07, 0.72],
          [0.057, 0.066, 0.72],
          [0.069, 0.082],
          [0.081, 0.084],
          [0.089, 0.073, 0.81],
          [0.103, 0.077],
          [0.14, 0.108],
          [0.182, 0.109],
          [0.211, 0.097],
          [0.245, 0.069],
          [0.28, 0.055],
          [0.328, 0.046],
          [0.362, 0.045],
          [0.385, 0.065, 0.86],
          [0.4, 0.055],
          [0.413, 0.048, 0.69],
          [0.446, 0.054, 0.82],
          [0.463, 0.078],
          [0.477, 0.103],
          [0.49, 0.108],
        ]),
      )
      g.block(x, 0.948, -0.171, 0.23, 0.074, 0.23, 0.007, 0.87)
    }
  }
  // On 751 the narrow interrupted line at the base crosses a plain
  // centre and two short returns. Léon constrains the full frontage.
  // The small recesses are estimated. Bond the steps through the core.
  const centre = -0.021
  g.block(centre, 0.389, -0.159, 1.052, 0.646, 0.361, 0.008, 0.9)
  g.block(centre, 0.463, -0.018, 1.025, 0.568, 0.128, 0.009, 1)
  g.block(centre, 0.396, -0.049, 1.504, 0.043, 0.187, 0.006, 0.91)
  for (const side of [-1, 1]) {
    const end = centre + side * 0.634
    g.block(end, 0.398, -0.058, 0.234, 0.634, 0.151, 0.006, 0.94)
    g.block(end, 0.46, -0.042, 0.224, 0.567, 0.149, 0.008, 1)
  }
  g.block(0, 1.017, -0.16, 6.64, 0.052, 0.423, 0.008, 0.78)
  g.block(0, 1.065, -0.16, 6.662, 0.072, 0.541, 0.01, 0.97)
  g.block(0, 1.134, -0.16, 6.659, 0.019, 0.492, 0.003, 0.79)
  g.block(0, 1.151, -0.16, 6.69, 0.049, 0.553, 0.009, 1)
  return shafts
}
export function portal(scene: T.Scene, scan: T.MeshStandardMaterial, additional?: (g: Masonry) => void) {
  const g = new Masonry()
  const root = new T.Group()
  root.position.set(-23.647, 0, centre)
  root.rotation.y = -Math.PI / 2
  scene.add(root)
  opening(g)
  // Only the turns resolve these local sightlines. Sampling broad
  // blocks at their corners would darken their whole exposed face.
  stoneVisibility(cornice(g), balusterSky)
  additional?.(g)
  const mat = scan.clone()
  mat.vertexColors = true
  mat.color.setRGB(0.96, 0.95, 0.925)
  mat.normalScale.setScalar(0.42)
  mat.userData.toned = [0.47, 0.46, 0.43]
  mat.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 localPosition;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPosition=position;',
      )
    s.fragmentShader =
      'varying vec3 localPosition;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb*=vColor.r;')
        .replace(
          '#include <map_fragment>',
          `
   vec3 p=localPosition;
   float stone=texture2D(map,vMapUv).g;
   float pores=texture2D(map,vMapUv*3.29).g;
   float wear=texture2D(map,vMapUv*vec2(.42,.21)).g;
   float drip=texture2D(map,vec2(p.x*.86+p.z*.53,p.y*.099)).r;
   float wash=texture2D(map,vMapUv*vec2(.63,.093)).g;
   float stain=smoothstep(.16,.5,drip*wash);
   diffuseColor.rgb*=clamp(.05+.71*stone+.35*pores+.27*wear+.28*stain,.27,1.);
   // Use the geometric slope before the pore-scale normal map.
   vec3 nStone=transformDirectionByInverseViewMatrix(normalize(vNormal),viewMatrix);
   // The blue channel carries sky access above the ledge. Below it,
   // only the projecting boss faces use the disjoint range [2,3].
   float rounds=step(1.5,vColor.b);
   float mortar=max(0.,vColor.b-2.);
   float shelf=smoothstep(-.23,.26,nStone.y)*(1.-smoothstep(.39,.69,nStone.y));
   float deposit=shelf*(.45+.54*wash);
   float grout=mix(.91,.72,shelf);
   diffuseColor.rgb=mix(diffuseColor.rgb,min(vec3(.98),1.61*diffuseColor.rgb)*mix(1.-deposit,grout,mortar),rounds);
   // Moisture darkens the toe and creeps up the recessed joints.
   float heel=1.-smoothstep(-6.08,-5.58,p.y+.23*(wash-.5));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.61,.56),heel);
   float revealBed=1.-smoothstep(.01,.055,abs(p.y+4.818));
   diffuseColor.rgb*=1.-.19*revealBed*step(abs(p.x),2.92);
   float footJoint=1.-smoothstep(.006,.065,abs(p.y+6.055));
   diffuseColor.rgb*=1.-.48*footJoint;
   // Smoke has blackened the whole front below the pale string course (A73764X, A73765X).
   float smoke=smoothstep(-5.9,-5.2,p.y)*(1.-smoothstep(-.75,-.6,p.y))*(1.-smoothstep(.45,.8,nStone.y));
   diffuseColor.rgb*=1.-smoke*clamp(.52+.7*(wash-.5),.38,.62)*vec3(1.,.99,.96);
`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
   #include <roughnessmap_fragment>
   // The exposed sweep is smoother than the recessed beds and mortar.
   // vColor.r already follows the physical roll on each cut stone.
   float dressed=smoothstep(.69,.94,vColor.r)*(1.-mortar);
   // A 1024-pixel metre scan. Add its fine mineral variation only
   // at close range. Retain the large-scale wash and measured bands.
   vec2 sampleSpan=fwidth(vMapUv);
   float closeStone=1.-smoothstep(.0015,.006,max(sampleSpan.x,sampleSpan.y));
   roughnessFactor*=mix(1.,mix(.95,.71,dressed),closeStone);
   diffuseColor.rgb*=1.+closeStone*clamp((pores-.243)*1.33,-.12,.12);
`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
   #ifdef USE_NORMALMAP_TANGENTSPACE
   // A coarser 1.84 mm grain below the 0.98 mm skin. Undo the second
   // sample's rotation and remove its measured DC bias.
   mat2 turn=mat2(.8,.6,-.6,.8);
   vec2 bias=vec2(.015,.014);
   vec3 skin=2.*texture2D(normalMap,vNormalMapUv).rgb-1.;
   skin.xy*=normalScale;
   vec2 grain=(2.*texture2D(normalMap,turn*vNormalMapUv*.53).rg-1.-bias)*turn;
   // Transition to the original unresolved surface as the footprint
   // grows. The nearby extra relief comes from the coarser grains.
   skin.xy+=closeStone*(.60-.19*dressed)*grain;
   normal=normalize(tbn*skin);
   #endif
`,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
   #include <lights_fragment_end>
   vec3 normalWorld=transformDirectionByInverseViewMatrix(geometryNormal,viewMatrix);
   // A pair of projected apertures. Keep one field through every block and the floor.
   // A return at the projecting lamp bed is exposed to the sky even
   // when it shares a depth coordinate with an inner wall.
   float insideVault=(1.-smoothstep(2.91,3.33,abs(p.x)))*(1.-smoothstep(-1.55,-.46,p.y));
   float depth=max(0.,-p.z)*insideVault;
   float opp=max(0.,47.-depth);
   float h=clamp((-p.y-1.55)/4.4,0.,1.);
   float sky=min(1.,.033+1./(1.+depth*depth*.62)+.04/(1.+opp*opp*.46));
   float low=smoothstep(-6.08,-5.84,p.y);
   float beyond=max(0.,max(p.z,-16.-p.z));
   float floorShade=smoothstep(.0,.17,length(vec2(abs(p.x)-2.875,beyond)));
   float floorWeight=step(.87,normalWorld.y)*step(p.y,-5.93);
   float footShade=mix(low,floorShade,floorWeight);
   // At the reveals, the sky above the crown is hidden by the arch.
   float vault=smoothstep(.02,.55,depth)*(1.-smoothstep(1.,3.2,depth));
   float sideExposure=clamp(.09+1.55*h,0.,1.);
   float visibility=sky*(.22+.78*footShade)*mix(1.,sideExposure*sideExposure,vault);
   // At the rail the blue channel stores short-range self-occlusion.
   // Leave the barrel's unrelated exchange weight below the deck alone.
   if(p.y>0.) visibility*=vColor.b;
   reflectedLight.indirectDiffuse*=visibility;
   reflectedLight.indirectSpecular*=visibility;
   // Ground bounce falls toward the ceiling and grows as the side turns to the paving.
   float groundBounce=clamp(.24-normalWorld.y*.31,0.,1.)*(.24+1.64*h);
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.12+.53*abs(normalWorld.z))*groundBounce*visibility;
   #if NUM_DIR_LIGHTS>0
   vec3 sunDirQ=directionalLights[0].direction*mat3(viewMatrix);
   // Approximate diffuse return from sunlit paving over the lower hemisphere.
   vec3 apronLight=directionalLights[0].color*(.42*max(sunDirQ.y,0.)/PI);
   float floorView=.5*(1.-normalWorld.y);
   reflectedLight.indirectDiffuse+=rounds*diffuseColor.rgb*apronLight*floorView*visibility;
   #endif
   float jamb=abs(normalWorld.z)*smoothstep(.1,.38,depth)*(1.-smoothstep(1.18,1.88,depth));
   reflectedLight.indirectDiffuse+=diffuseColor.rgb*1.39*jamb*(.4+.6*smoothstep(-4.79,-4.34,p.y))*smoothstep(.37,.67,h)*low;
   // Sky occultation under the projecting drip.
   vec3 local=localPosition;
   float run=.30+step(3.337,abs(local.x))*.224-local.z;
   float height=-.24-local.y;
   if(height>0. && local.z>-.08 && run>0.){
     float ledge=height/length(vec2(height,run));
     reflectedLight.indirectDiffuse*=.26+.74*ledge*ledge;
     reflectedLight.indirectSpecular*=ledge;
   }`,
        )
    withBounce(s, false)
  }
  return g.finish(root, mat)
}
export function support(g: Masonry) {
  // Rol 751, x7670–7855. Two bright collars with a deep reveal between
  // them. The foreshortened flanks constrain only the two exposed arrises.
  // Keep the shaft centred in the existing seat and the head in the vault.
  function tier(y: number, h: number, x: number, z: number, cut: number, tone: number, r = 0.006) {
    const s = new T.Shape()
    const back = -Math.max(x, 0.133)
    s.moveTo(back, -z)
    s.lineTo(x - cut, -z)
    s.lineTo(x, cut - z)
    s.lineTo(x, z - cut)
    s.lineTo(x - cut, z)
    s.lineTo(back, z)
    s.closePath()
    const geo = new T.ExtrudeGeometry(s, {
      depth: h - 2 * r,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 1,
    })
    g.add(geo.rotateX(-Math.PI / 2).translate(-2.75, y + r, -2.005), tone)
  }
  // The dark west face continues through the collar. Both lips cross
  // this bearing and emerge at its chamfer toward the bore.
  tier(-6.1, 0.919, 0.189, 0.306, 0.121, 0.084)
  tier(-6.095, 1.147, 0.109, 0.342, 0.037, 0.043)
  tier(-5.191, 0.036, 0.212, 0.326, 0.147, 0.135)
  tier(-5.163, 0.07, 0.206, 0.321, 0.145, 0.69, 0.01)
  tier(-5.104, 0.075, 0.177, 0.3, 0.118, 0.155)
  tier(-5.039, 0.061, 0.19, 0.309, 0.131, 0.73, 0.009)
  tier(-4.989, 0.046, 0.149, 0.284, 0.079, 0.109)
  tier(-4.955, 3.55, 0.111, 0.269, 0.03, 0.043)
}
