import * as T from 'three'
import { branchGeometry } from './treeGeometry.ts'
export const terminalID = 3,
  pinHeight = 6.4
const up = new T.Vector3(0, 1, 0)
const radial = (a: number, r: number, dy: number) => new T.Vector3(r * Math.sin(a), dy, r * Math.cos(a))

export type Joint = { matrix: T.Matrix4; id: number }
// A45420S and A45534 show irregular tiers above about a quarter clear trunk.
// The shape is an estimate of mature summer growth, not a species identification.
// The fine layer adds short forks whose bases stay attached during the fade.
export function treeTemplate(form: number, joints: Joint[], fine = false) {
  const { vertex, wood, quad, pin, count, finish } = branchGeometry(fine ? 'fine' : 'core')
  // The laterally bent form branches at its upper leader. Other forms
  // retain the folded laterals that give the high tips volume in profile.
  const forkedLeader = form === 1
  const trunk = (y: number) =>
    form === 2
      ? new T.Vector3(0.062 * Math.sin(y * 2.35), y, 0.077 * y - 0.065 * Math.sin(y * 1.45))
      : form
        ? new T.Vector3(-0.062 * y + 0.115 * Math.sin(1.6 * y), y, 0.06 * Math.sin(y * 1.33))
        : new T.Vector3(0.057 * y + 0.083 * Math.sin(y * 1.18), y, 0.093 * Math.cos(y * 1.22))
  // Each spray is fixed in space, from attached stalk to drooping tips.
  // The normals follow the volume of the crown rather than the individual strips.
  function spray(
    p: T.Vector3,
    a: number,
    tilt: number,
    size: number,
    tile: number,
    roll: number,
    shape: 'flat' | 'folded' | 'splayed' = 'flat',
    split = false,
  ) {
    const folded = shape === 'folded'
    const forward = radial(a, Math.cos(tilt), Math.sin(tilt))
    const across = radial(a + Math.PI / 2, 1, 0).applyAxisAngle(forward, roll)
    const k = count()
    const near = !fine && p.y < pinHeight && size > 1.39
    if (near) {
      const matrix = new T.Matrix4()
        .makeBasis(across, new T.Vector3().crossVectors(forward, across), forward)
        .scale(new T.Vector3(size, size, size))
        .setPosition(p)
      joints.push({ matrix, id: joints.length % 3 })
    }
    // Broad lateral fans in the body of the crown turn into different
    // planes instead of hanging in tiers. The shoot above already has
    // the original, unturned branch basis. Both still start at p.
    // Preserve the tall leaders and upright shoots of the upper silhouette.
    const fan = tile === 0 && (p.y < 6.7 || (p.y < 7.8 && tilt < 0.25))
    const upright =
      !(tilt > 0.77 && size > 2.2) && forkedLeader && !fine && p.y > 7.5 && tilt > 0.27 && tile === 0
    const phase = Math.sin(roll * 2.4 - a * 1.31)
    if (upright) across.applyAxisAngle(forward, 0.48 * phase)
    const sweep = fan ? Math.cos(roll * 2.65 + form + 0.17 * a) : 0
    if (fan) across.applyAxisAngle(forward, 0.77 * sweep)
    const slim = upright ? 0.7 + 0.09 * phase : 1
    const origin = tile === 1 ? 0.5 : 0,
      base = tile === 2 ? 0 : 0.5
    // Curve larger sprays along the stalk, and rotate their leaves
    // gradually about it. The tip hangs below the growing tangent.
    const curl = Math.sin(a * 1.71 - roll + form)
    const bow = 0.088 + 0.032 * curl
    // Tall and splayed sprays twist as a whole. Keep both triangles close
    // in slope so their leaves thin together at grazing incidence.
    const crest = !fine && (p.y >= 8.9 || shape === 'splayed')
    const drift = Math.sin(roll * 2.41 + a)
    const twist = (crest ? 0.055 : fan ? 0.25 : 0.34) * drift
    if (crest) across.applyAxisAngle(forward, 0.1 * drift)
    const turn = new T.Vector3().crossVectors(forward, across)
    // Arch the long sprays outwards, choosing the upper side except on
    // nearly vertical fans. Shorter laterals reach out from the crook.
    const camber = fan ? 0.115 * (turn.y < -0.22 ? -1 : 1) : 0.045 * curl
    const growth = forward.clone()
    if (upright) growth.y -= 0.21 * Math.max(0, 0.8 - tilt)
    if (fan) {
      growth.y += 0.084
      if (!folded) growth.addScaledVector(turn, -0.105 * sweep)
    }
    // Bound the combined bend. When vertical lift reinforces camber, the
    // two halves of the same fan can meet at a crease of over 50 degrees.
    const arch = turn.multiplyScalar(camber).addScaledVector(up, bow)
    if (folded && fan) arch.clampLength(0, 0.1)
    if (folded && crest) arch.clampLength(0, 0.03)
    // The stem meets the bottom row of each atlas cell at (258, 17).

    // Keep both end rows on steep, rising inner fans. On this crown the
    // shorter woody lateral takes the four interior rows saved here.
    const direct = forkedLeader && !fine && p.y > 6.3 && tilt > 0.6
    const stations = folded && !direct ? [0, 0.52, 1] : [0, 1]
    for (let j = 0; j < stations.length; j++) {
      const t = stations[j]
      const center = p.clone().addScaledVector(growth, t * size * (upright ? 0.95 : 0.952))
      const side = across.clone().applyAxisAngle(forward, twist * t)
      const arc = t * (0.914 - t)
      if (folded) center.addScaledVector(arch, 4 * arc * size)
      const tangent = growth.clone()
      if (folded) tangent.addScaledVector(arch, 4 * (0.914 - 2 * t))
      if (folded || fan) tangent.normalize()
      for (const sign of [-1, 1]) {
        const q = center.clone().addScaledVector(side, sign * size * 0.417 * (1 + t * (slim - 1)))
        if (t > 0 && q.y < 3.65) q.y = 3.65 - 0.32 * (3.65 - q.y)
        const n = q
          .clone()
          .sub(up.clone().multiplyScalar(6.1))
          .normalize()
          .addScaledVector(tangent, 0.32)
          .addScaledVector(up, 0.27)
          .normalize()
        const open = Math.min(1, Math.hypot(q.x, q.z, 1.14 * (q.y - 6.05)) * 0.213)
        vertex(
          q,
          n,
          origin + 0.2515 + 0.242 * sign,
          base + 0.0165 + 0.477 * t,
          0.12 + 0.46 * open + 0.27 * t + 0.13 * tangent.y,
          t * (tile === 2 ? 1 : 0.81),
          near ? p : undefined,
          split ? p : undefined,
        )
      }
      const i = k + 2 * j
      if (j) quad(i - 2, i, i - 1, i + 1)
    }
  }
  const bole = [-0.13, 0.12, 0.39, 0.94, 1.97, 2.84, 3.58, 5.85, 9.12].map(trunk)
  if (forkedLeader) {
    // Set a crook above the last main fork. Every woody side branch
    // and the top's laterals take their origins from this revised path.
    bole[7].y = 6.45
    bole[7].z += 0.51
    bole[8].z -= 0.09
  }
  if (!fine) {
    wood(bole, [0.62, 0.424, 0.32, 0.273, 0.246, 0.232, 0.197, 0.138, 0.028], 10)
  }
  for (let i = 0; i < 10; i++) {
    const a = 2.4 * i + form * 0.64 * Math.sin(i * 2.24),
      y = 2.68 + 0.445 * i + 0.27 * Math.sin(form * 2.4 + i * 1.79)
    const upper = bole.findIndex((p) => p.y >= y)
    const l = bole[upper - 1],
      h = bole[upper]
    const root = l.clone().lerp(h, (y - l.y) / (h.y - l.y)),
      span = 1.91 + 0.43 * Math.sin(i * 1.75 + form * 2.22) - 0.75 * (i / 10) ** 3
    const elbow = trunk(y + 1.11).add(
      radial(
        a + 0.22 - 0.43 * Math.sin(form * 1.69),
        span * (0.43 + 0.11 * Math.cos(i * 1.37 + form * 1.71)),
        0.306 * Math.cos(i * 2.76 + form * 2.09),
      ),
    )
    const tip = trunk(y + 1.84).add(radial(a, span, 0.31 * Math.cos(i * 4.3)))
    const forkLoc = (j: number) => 0.35 * (1 + Math.cos(i * 1.73 + j * 4.62 + form * 1.77))
    // Keep the two laterals on the original straight part of the arm.
    const room = Math.min(forkLoc(0), forkLoc(2))
    const round = i < 2 && room > 0.1
    const crook = () =>
      root
        .clone()
        .lerp(elbow, 0.33)
        .add(radial(a + 0.96 * Math.cos(form + 2.73 * i), 0.087, 0.062 * Math.sin(2.53 * i)))
    if (!fine && !round) {
      if (i < 2) {
        // Chamfer before the first attached twig, preserving all lateral axes.
        const bend = crook()
        const below = elbow.clone().lerp(bend, 0.32)
        const above = elbow.clone().lerp(tip, 0.14)
        wood([root, bend, below, above, tip], [0.145, 0.166, 0.106, 0.079, 0.036], 4, true)
      } else if (i === 2) wood([root, crook(), elbow, tip], [0.117, 0.142, 0.084, 0.036], 4, true)
      else wood([root, elbow, tip], [0.147 - 0.006 * i, 0.081, 0.034], 3)
    }
    // Three permanent forks carry uneven groups of foliage. Each finer twig
    // shares its attachment with the close detail, leaving the outer sprays in place.
    for (let j = 0; j < 3; j++) {
      const t = i * 1.73 + j * 4.62 + form * 1.77
      const angle = a + (j - 1.25) * 1.72 + 0.43 * Math.cos(i * 1.31 + j + form * 2.7)
      const tilt = 0.168 + 0.028 * i + 0.55 * Math.sin(t)
      const roll = 1.29 * Math.cos(j * 4.2 + i * 0.4 + form * 2.3)
      const len = 0.77 + 0.19 * Math.sin(t * 2.26)
      const start = tip.clone().lerp(elbow, j === 1 ? 0 : forkLoc(j))
      pin.copy(start).add(radial(angle, Math.cos(tilt) * len, Math.sin(tilt) * len))
      const extent = 2.96 - len + 0.23 * Math.sin(t * 0.79)
      // The broad shoulders on long, shallow leaders split into a
      // second axis before the tip. Leave rising crown shoots intact.
      const broadShoulder = pin.y >= 6.7 && tilt >= 0 && tilt < 0.4 && extent > 2.3
      if (!fine) {
        if (j === 1 && round) {
          // Reserve a short chamfer under the final fork. The lateral on
          // this shoot starts no earlier than .48 along its old tangent.
          const eased = tip.clone().lerp(elbow, Math.min(room * 0.78, 0.18))
          const after = tip.clone().lerp(pin, 0.34)
          wood(
            [root, crook(), elbow, eased, after, pin],
            [0.145, 0.164, 0.084, 0.052, 0.034, 0.012],
            4,
            true,
          )
        } else wood([start, pin], [0.044, 0.012], 3)
        if (forkedLeader && i === 9 && j === 1) {
          spray(pin, angle + 0.14, tilt + 0.11, extent * 0.96, 0, roll + 0.35)
          spray(pin.clone().lerp(start, 0.47), angle + 1.18, tilt + 0.2, extent * 0.69, 1, roll + 0.89)
          spray(pin.clone().lerp(start, 0.25), angle - 0.98, tilt + 0.16, 1.73, 1, roll - 0.84)
          continue
        }
        if (forkedLeader && i === 9 && j === 2) {
          spray(pin, angle - 0.15, tilt - 0.05, extent * 0.97, 0, roll - 0.23, 'splayed')
          spray(pin.clone().lerp(start, 0.42), angle + 1.9, tilt - 0.35, extent * 0.68, 1, roll + 1.8)
          continue
        }
        if (forkedLeader && i === 8 && j === 1) {
          spray(pin, angle + 0.12, tilt + 0.34, extent * 1.07, 0, roll + 0.74)
          spray(pin.clone().lerp(start, 0.3), angle + 1.72, tilt + 0.44, extent * 1.05, 0, roll + 0.85)
          continue
        }
        const paired = (!forkedLeader || i < 8) && j !== 0
        // The tips of long descending limbs carry several unequal
        // shoots, staggered along the final taper. Preserve the full
        // extension on a fork with no intermediate spray.
        if (forkedLeader && pin.y > 6.65 && tilt < 0 && extent > 2) {
          const branch = (t: number) => pin.clone().lerp(start, t)
          if (paired) {
            spray(pin, angle + 0.25, tilt + 0.56, extent * 0.54, 1, roll + 0.59, 'splayed')
            spray(branch(0.31), angle - 0.39, tilt + 0.24, extent * 0.5, 2, roll - 0.97, 'splayed')
          } else spray(pin, angle, tilt, extent, 0, roll)
          spray(branch(0.58), angle + 1.33, tilt + 0.56, extent * 0.67, 1, roll + 0.88, 'splayed')
          if (j === 1 && i % 3 === 0)
            spray(branch(0.17), angle - 1.16, tilt - 0.34, 1.61, 1, roll - 0.87)
          continue
        }
        if (paired && pin.y > 6.65 && tilt < 0) {
          // Outward growing branches carry an opening lateral instead of
          // a broad bent fan. Both stems remain on the same woody segment.
          spray(pin, angle + 0.13, tilt + 0.14, extent * 0.84, 0, roll + 0.26, 'splayed')
          spray(
            pin.clone().lerp(start, 0.37),
            angle - 0.25,
            tilt + 0.39,
            extent * 0.8,
            1,
            roll - 1.23,
            'splayed',
          )
        } else spray(pin, angle, tilt, extent, 0, roll, paired ? 'folded' : 'flat', broadShoulder)
        // Grow the lateral partway down its own supporting twig.
        const lateral = j === 2 || i < 8 ? 1 : 0
        const collar = pin.clone().lerp(start, lateral * 0.52 * (0.52 + 0.48 * Math.sin(t * 2.17)))
        // Strong forks carry an ascending fan. Shoots on the underside
        // turn wider and sag a little toward the neighbouring branch.
        const lift = Math.sin(t * 2.73 + form)
        spray(
          collar,
          angle + 1.31 - 0.2 * lift,
          tilt + 0.236 + 0.17 * lift - (0.116 + lateral * 0.114) * Math.cos(t * 1.53),
          2.04 + 0.24 * Math.cos(t * 1.824),
          0,
          roll + 1.55,
        )
        if (j === 1 && i % 3 === 0) spray(pin, angle - 1.16, tilt - 0.34, 2.01, 1, roll - 0.87)
      } else {
        if (broadShoulder) {
          // Carry the thinner foliage along a real continuation of the wood.
          // All its tips retract about the same stationary upper joint.
          // Vary both the terminal fan and the roll of each paired lateral.
          // Keep their scale and contact tied to the local branch phase.
          const rollRange = 0.73
          const length = extent * 0.643
          const distal = pin.clone().add(radial(angle, length * Math.cos(tilt), length * Math.sin(tilt)))
          const turn = pin
            .clone()
            .lerp(distal, 0.51)
            .add(radial(angle + 1.57, 0.076 * Math.sin(t), 0.062))
          wood([pin, turn, distal], [0.016, 0.01, 0.005], 3)
          spray(
            distal,
            angle - 0.12,
            tilt - 0.08,
            1.1 * (1 + 0.09 * Math.cos(t * 1.43)),
            2,
            roll + 2.83 + rollRange * Math.cos(t * 0.86),
            'splayed',
          )
          for (let k = 0; k < 5; k++) {
            const sign = k % 2 ? 1 : -1
            const side = angle + sign * (0.74 + 0.21 * Math.sin(t + k * 1.87))
            const rise = tilt + 0.597 * Math.cos(t + 2.48 * k + 0.53)
            const along = (k + 0.48) / 5
            const root =
              along < 0.5 ? pin.clone().lerp(turn, 2 * along) : turn.clone().lerp(distal, 2 * along - 1)
            const span = 0.37 + 0.082 * Math.sin(t + k * 2.14) - 0.08 * along
            const twig = root.clone().add(radial(side, span * Math.cos(rise), span * Math.sin(rise)))
            wood([root, twig], [0.008, 0.004], 3)
            spray(
              twig,
              side - sign * 0.29,
              rise,
              span * 2.4,
              2,
              roll + k * 1.81 + rollRange * Math.sin(t + 2.04 * k),
              'splayed',
            )
            spray(
              root.clone().lerp(twig, 0.63),
              side + sign * 0.45,
              rise - 0.3,
              span * 1.84,
              2,
              -roll + k * 2.21 + rollRange * Math.cos(t * 1.53 + k),
              'splayed',
            )
          }
        }
        // Stagger the two low forks along the parent instead of sending
        // four shoots out of one point. The final straight part of the
        // chamfered limb extends 66% of the way back to start.
        const origin = pin.clone()
        for (const side of [-1, 1]) {
          // Short, irregular terminal forks keep the tips close to the
          // supporting branch and break up long parallel strips.
          const phase = t * 2.79 + side * 1.83
          if (origin.y < pinHeight) {
            const setback = (side < 0 ? 0.5 : 0.2) * (0.89 + 0.11 * Math.cos(phase))
            // Keep both joints in the original height class for retirement.
            const limit = start.y < pinHeight ? 1 : (pinHeight - origin.y) / (start.y - origin.y)
            pin.copy(origin).lerp(start, setback * limit)
          }
          const az = angle + side * (0.78 + 0.29 * Math.sin(phase) + (pin.y < pinHeight ? 0.04 : 0))
          const forkScale = 0.78 + 0.18 * Math.cos(phase * 1.26)
          const branchRoll = roll + 0.8 * Math.cos(phase * 2.37) + 0.6 * Math.sin(phase)
          const slope = tilt * (1 - 0.53 * Math.sin(t * 1.71)) + 0.28 * side * Math.cos(t * 2.02) - 0.11
          const fork = pin
            .clone()
            .add(radial(az, Math.cos(slope) * forkScale, Math.sin(slope) * forkScale))
          // Match the exact direction and length of the first twig. Both
          // this shoot and its secondary fork share the same pin.
          if (pin.y < pinHeight) {
            const stem = fork.clone().sub(pin).normalize()
            const x = radial(az + Math.PI / 2, 1, 0).applyAxisAngle(stem, branchRoll)
            const matrix = new T.Matrix4()
              .makeBasis(x, new T.Vector3().crossVectors(stem, x), stem)
              .scale(new T.Vector3(1, 1, forkScale / 0.8))
              .setPosition(pin)
            joints.push({ matrix, id: terminalID })
          }
          const end = fork
            .clone()
            .add(radial(az + 0.35 * side, Math.cos(slope) * 0.35, Math.sin(slope - 0.19) * 0.35))
          wood([pin, fork, end], [0.015, 0.01, 0.004], 3)
          // Turn successively steeper pairs across one another at the crown.
          const sprout = pin.y > 8.1 && tilt > 0.8 && slope > 0.84 ? 1.15 : 0
          spray(fork, az, slope + 0.13, 1.25, 1, -branchRoll + sprout, 'folded')
          spray(fork, az + side * 0.72, slope - 0.47, 1.02, 1, branchRoll + 0.74)
          spray(end, az + side * 0.24, slope + 0.27, 0.851, 2, branchRoll - 0.53 - sprout * 0.43)
          spray(end, az - side * 0.41, slope - 0.19, 0.753, 2, branchRoll + 1.06)
        }
      }
    }
  }
  if (!fine) {
    // Spread the formerly coincident terminal sprays down the live leader.
    // Only the final shoot follows the tip; shorter laterals fill the shoulder.
    const top = bole.at(-1)!
    for (let q = 0; q < 9; q++) {
      const p = top.clone().lerp(bole.at(-2)!, q < 4 ? 0.58 - 0.154 * q : 0.004 * (8 - q) ** 3)
      const a = q * 2.4 + form
      const tilt = 0.235 + 0.12 * q + 0.125 * (1 - q / 8) + 0.25 * Math.sin(2.73 * q + form)
      const scale = 1.96 + 0.27 * Math.sin(q * 2.04) + 0.1 * (1 - q / 8)
      const roll = q * 1.35 + 0.53
      if (forkedLeader && q === 0) {
        spray(p, a + 0.7, tilt - 0.3, scale * 0.83, 1, roll + 0.32, 'splayed')
        continue
      }
      if (forkedLeader && q === 6) {
        spray(p, a + 0.18, tilt + 0.18, scale * 1.06, 0, roll - 0.47)
        continue
      }
      if (forkedLeader && q === 2) {
        // A shorter outward lateral breaks the shoulder below the tall leader.
        // The second cluster sprouts partway up the same tapered twig.
        p.lerp(top, 0.32)
        const rise = tilt + 0.12
        const shoot = p.clone().add(radial(a + 0.47, 1.3 * Math.cos(rise), 1.3 * Math.sin(rise)))
        wood([p, shoot], [0.022, 0.006], 3)
        spray(shoot, a + 0.54, tilt - 0.29, 1.08, 1, roll + 0.8)
        spray(p.lerp(shoot, 0.34), a + 0.39, tilt - 0.33, 0.76, 0, roll + 0.3)
        continue
      }
      // The bent leader carries two staggered laterals. Both root on
      // the tapered wood, with the longest plume at its terminal.
      if (forkedLeader && q === 5) continue
      if (forkedLeader && q === 7) {
        p.copy(top).lerp(bole.at(-2)!, 0.108)
        const pitch = tilt - 0.16
        const shoot = p
          .clone()
          .addScaledVector(radial(a + 0.03, Math.cos(pitch), Math.sin(pitch)), 0.37 * scale)
        wood([p, shoot], [0.019, 0.007], 3)
        spray(shoot, a, tilt, scale * 0.74, 0, roll - 0.66)
        spray(p.clone().lerp(shoot, 0.23), a + 1.57, tilt - 0.39, scale * 0.81, 0, roll + 0.78)
        spray(p.lerp(shoot, 0.68), a - 1.01, tilt - 0.32, scale * 0.76, 0, roll + 2.25)
      } else spray(p, a, tilt, scale, 0, roll)
    }
  }

  return finish()
}
