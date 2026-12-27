// Plot G.74 of plate VII in the frame of the Halte-relais. Its bearing from the camera of
// A45626S puts it 2.7 m further to the north-east than the outer end of that plan does. Drawn in
// ronde.ts.
export const ronde = { x: -2.71, z: -29.21, half: 3.42, eave: 4.25 }

export function hitsRonde(u: number, v: number, pad: number) {
  const [a, b] = [Math.abs(u - ronde.x), Math.abs(v - ronde.z)]
  return Math.max(a, b, (a + b) * Math.SQRT1_2) < ronde.half + 0.3 + pad
}
