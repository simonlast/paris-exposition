// GLSL for the distance to a line of points on the ground, written out stretch by stretch.
// Never as an array with a running index: a graphics card copies such an array for every
// pixel, and on a Mac mini two arrays of ten points made each frame five times slower.
const n = (v: number) => (v < 0 ? `(${v.toFixed(5)})` : v.toFixed(5))
export const stretchGLSL = (name: string) => `
float ${name}(vec2 p,vec2 from,vec2 along,float over){
  vec2 q=p-from; q-=along*clamp(dot(q,along)*over,0.,1.); return dot(q,q);
}
`
export const nearLine = (name: string, p: string, line: readonly (readonly number[])[]) =>
  `sqrt(${line
    .slice(1)
    .map(([u, v], i) => {
      const [x, z] = line[i],
        [a, b] = [u - x, v - z]
      return `${name}(${p},vec2(${n(x)},${n(z)}),vec2(${n(a)},${n(b)}),${(1 / (a * a + b * b)).toFixed(9)})`
    })
    .reduce((all, one) => `min(${all},${one})`)})`
