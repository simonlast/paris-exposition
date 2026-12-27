// Where the Pont des Invalides stands, and its six carvings. Plain data, no three.js.
// D-117_0024, from the air on 9 October 1925, gives the axis within a metre and the
// blocks of the parapet over the piers, 36.3 m apart. The straight-down plate of May
// agrees once its scale, 2 % too large, is taken off.
export const pontInvalides = { x: -228.1, z: 27.4, bearing: 83.87 }
export const pitch = 36.3
export const pierTop = -5.62
// How far the flat piers behind the carvings stand from the axis.
export const wallFace = 9.05

// Upstream the southern trophy has the anchor and the northern one the cannonballs (PH2641).
// Downstream the northern one has the anchor. The southwestern one was not seen: inferred.
const carvings: [name: string, cast: string, along: number, side: number, y: number, out: number][] = [
  ['Trophy with an anchor', 'invalides-naval', pitch, -1, 0, 0.5],
  ['Trophy with cannonballs', 'invalides-army', -pitch, -1, 0, 0.5],
  ['Trophy with an anchor', 'invalides-naval', -pitch, 1, 0, 0.5],
  ['Trophy with cannonballs', 'invalides-army', pitch, 1, 0, 0.5],
  ['Maritime Victory', 'invalides-maritime-victory', 0, -1, 0.42, 0.7],
  ['Land Victory', 'invalides-land-victory', 0, 1, 0.42, 0.7],
]
export const bridgeCarvings = carvings.map(([name, cast, along, side, up, out]) => {
  const a = (pontInvalides.bearing * Math.PI) / 180,
    across = side * (wallFace + out)
  return {
    name: `Pont des Invalides · ${name}`,
    cast,
    stuff: 'stone' as const,
    x: pontInvalides.x + along * Math.cos(a) - across * Math.sin(a),
    y: pierTop + up,
    z: pontInvalides.z + along * Math.sin(a) + across * Math.cos(a),
    facing: side > 0 ? -pontInvalides.bearing : 180 - pontInvalides.bearing,
    reach: 90,
  }
})
