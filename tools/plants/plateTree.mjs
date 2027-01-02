// A tree read in the pixels of a photograph whose camera is solved (src/archive/matches.ts, whose
// terms these are). The plate fixes each line of sight. How far a limb leans to or from the camera
// is not known and is kept small.
const rad = Math.PI / 180
export function plateOf({ eye, foot, yaw, pitch, roll, fov, shift, aspect, size: [W, H], frame }) {
  const [y, p, r] = [yaw * rad, pitch * rad, roll * rad]
  const half = Math.tan((fov / 2) * rad),
    wide = half * aspect
  const ahead = [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)]
  const flat = [Math.cos(y), 0, Math.sin(y)]
  const up = [
    flat[1] * ahead[2] - flat[2] * ahead[1],
    flat[2] * ahead[0] - flat[0] * ahead[2],
    flat[0] * ahead[1] - flat[1] * ahead[0],
  ]
  const right = flat.map((v, i) => v * Math.cos(r) + up[i] * Math.sin(r))
  const across = (px) => (px / (W / 2) - 1) * wide,
    rise = (py) => (1 - py / (H / 2) + 2 * shift) * half
  const above = up.map((v, i) => v * Math.cos(r) - flat[i] * Math.sin(r))

  // `tufts` are the bunches of leaves in the plate: across, down and radius in pixels. `over` is what
  // rises above the picture, in metres.
  return ([x, z], depth, limbs, tufts, over, low) => {
    const trunk = [x, foot, z]
    const at = ([px, py, away = 0]) => {
      const d = depth + away
      return eye.map(
        (v, i) =>
          +(v - trunk[i] + d * (ahead[i] + right[i] * across(px) + above[i] * rise(py))).toFixed(3),
      )
    }
    // A place in the picture, or one in metres from the foot above it.
    const joint = (q) => (Array.isArray(q[0]) ? q[0] : at(q))
    const metre = (px) => (px / (W / 2)) * wide * depth
    return {
      limbs: limbs.map(([points, radii]) => [points.map(joint), radii]),
      rooms: [
        ...over,
        ...tufts.flatMap(([px, py, size]) =>
          [-0.7, 0, 0.7].map((away) => [
            at([px, py, away]),
            Array(3).fill(Math.max(0.22, metre(size))),
            Math.round(520 * Math.max(0.3, metre(size)) ** 2 + 40),
          ]),
        ),
      ],
      seen: {
        eye: eye.map((v, i) => v - trunk[i]),
        right,
        ahead,
        tufts: tufts.map(([px, py, size]) => [across(px), rise(py), (size / (W / 2)) * wide]),
        // Left, right and top of the picture.
        frame: [across(frame[0]), across(frame[1]), rise(frame[2])],
      },
      low,
    }
  }
}
