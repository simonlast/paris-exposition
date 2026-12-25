// Ways to shorten a fragment shader, to learn what the card's makers take long over.
import { plainly } from '../../src/marquetry/plainly.ts'
const stub = (names) => (t) =>
  t.replace(
    /^(fn (\w+?)_u0028_\w*\([^\n]*\) -> ([^\n]*)) \{\n[\s\S]*?\n\}$/gm,
    (all, head, name, type) =>
      names.includes(name.replace(/_directionalShadowMap$/, ''))
        ? `${head} {\n    return ${type}();\n}`
        : all,
  )
const short = (t) => {
  const names = new Map()
  const known = new Set(t.match(/[A-Za-z_]\w*/g))
  let n = 0
  return t
    .replace(/\b_e_n?\d+\b|\b\w+_u0028_\w*/g, (w) => {
      let s = names.get(w)
      if (!s) {
        do s = 'q' + (n++).toString(36)
        while (known.has(s))
        names.set(w, s)
      }
      return s
    })
    .replace(/^ +/gm, '')
}
export const variants = {
  asItIs: (t) => t,
  plainly,
  shortNames: short,
  noStair: stub(['stairLine']),
  noSun: stub(['sunShadow']),
  noRooms: stub(['roomHolds']),
  noStoredLight: stub(['indirectLight', 'floorLight', 'siteLight']),
  noLight: stub(['sunShadow', 'indirectLight', 'floorLight', 'siteLight', 'throughAir']),
}
