import type { Form } from '../cours/form.ts'

export function folding(f: Form, paint?: number) {
  const [w, d, high] = [0.72, 0.56, 0.725]
  const n = 7
  const wide = d / n
  const rust = 0x4d3f34
  for (let i = 0; i < n; i++) {
    f.use('wood', paint ?? 0x9c8a70, f.vary(0.09))
    f.board([1, 0, 0], () =>
      f.box(0, high - 0.018, (i + 0.5) * wide - d / 2, w, 0.018, wide - 0.012, 0.004),
    )
  }
  f.use('wood', paint ?? 0x6b5946, paint ? 0.8 : 1)
  f.board([0, 0, 1], () => {
    for (const s of [-1, 1]) f.box(s * (w / 2 - 0.07), high - 0.044, 0, 0.034, 0.026, d - 0.02, 0.004)
  })
  // Two crossed pairs of legs, pinned where they meet, and a rod at each foot.
  const [near, far] = [w / 2 - 0.07, w / 2 - 0.11]
  f.board([0, 1, 0], () => {
    for (const s of [-1, 1]) {
      f.bar([s * near, 0.012, -d / 2 + 0.02], [s * near, high - 0.03, d / 2 - 0.05], 0.026, 0.034)
      f.bar([s * far, 0.012, d / 2 - 0.02], [s * far, high - 0.03, -d / 2 + 0.05], 0.026, 0.034)
    }
  })
  f.use('metal', rust)
  for (const [x, z] of [
    [near, -d / 2 + 0.06],
    [far, d / 2 - 0.06],
  ])
    f.tube(
      [
        [-x, 0.09, z],
        [x, 0.09, z],
      ],
      0.006,
      6,
    )
  for (const s of [-1, 1])
    f.tube(
      [
        [s * (near + 0.02), high / 2 - 0.01, 0],
        [s * (far - 0.02), high / 2 - 0.01, 0],
      ],
      0.007,
      8,
    )
}
