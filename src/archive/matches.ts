import { survey } from './surveys/survey.ts'
import { clichyFloor } from '../ground/clichyFloor.ts'
import { airspace, eyeLevel, flightFloor, groundHeight, walkingEye, type View } from '../world/model.ts'

// Principal point offset is a fraction of the complete plate height, positive down.
// A tripod may be lower than walking height. Keep both on the same ground point.
export type Match = View & {
  stop: number
  scope?: string
  flight?: boolean
  // False keeps the photograph out of the scene. It still opens from the archive.
  orb?: false
  ref?: string
  id: string
  name: string
  aspect: number
  // Metres. Only increase for fixed plates with measured foreground clearance.
  near?: number
  fov: number
  shift: number
  roll?: number
  eye: number
  // Estimated photographic exposure compensation in stops.
  ev?: number
  // Centre the sun map on the subject when it lies beyond the foreground.
  shadowTarget?: [x: number, z: number]
  // Metres east by which the marker stands off the camera, where two plates
  // were taken from one tripod. Opening the photograph still goes to the camera.
  aside?: number
  // A photograph cropped from a printed sheet. The value names its holder.
  plate?: string
  // Only the reduced preview is held here, with no full scan.
  preview?: boolean
}
export const matches: Match[] = [
  {
    stop: 1,
    id: 'A47195',
    ev: 0.42,
    name: 'L’Acropole',
    x: 1.339,
    z: 10.468,
    y: 1.72,
    yaw: 89.026,
    pitch: 0.116,
    aspect: 1520 / 2048,
    fov: 53.801,
    shift: 0.1,
    eye: 1.660894,
  },
  {
    stop: 0,
    id: 'A45530',
    name: 'Delza',
    x: 18.58577694,
    z: 7.43266177,
    y: 1.72,
    yaw: -21.48683042,
    pitch: 0.77162308,
    roll: -0.02960828,
    aspect: 2560 / 1900,
    fov: 37.43524855,
    shift: 0.25819103,
    eye: 1.45398144,
  },
  {
    stop: 1,
    id: 'A47154',
    ev: 0.6,
    name: 'Lina Mouton',
    x: 2.9465,
    z: -3.705,
    y: 1.72,
    yaw: 209.5758,
    pitch: -1.6945,
    aspect: 2560 / 1900,
    fov: 36.1936,
    shift: 0.2396,
    eye: 1.3254,
  },
  {
    id: '751',
    near: 4,
    ev: -0.13,
    shadowTarget: [-10, 5],
    name: 'Quai · Rol',
    x: -44.878751,
    eye: 1.345301,
    z: 82.690398,
    yaw: 24.658589,
    pitch: -0.444438,
    roll: -2.441387,
    fov: 39.746516,
    shift: -0.030237,
    y: 1.72,
    aspect: 1.373439273552781,
    stop: 0,
  },
  {
    id: 'A73764X',
    // The parapet of the Pont des Invalides, 5 to 7 m off, is not in the plate.
    near: 8,
    ev: 0.6,
    shadowTarget: [0, 10],
    name: 'Invalides',
    x: -225,
    eye: 1.72,
    z: 38.436247,
    yaw: 90.278225,
    pitch: -0.041453,
    roll: 0.302262,
    fov: 22.279545,
    shift: -0.006836,
    y: 1.72,
    aspect: 1.348077935755661,
    stop: 0,
  },
  {
    id: 'A47102S',
    ev: 0.27,
    name: 'Primavera',
    x: -0.4719,
    z: 123.7631,
    y: 1.72,
    yaw: -75.4067,
    pitch: 0.2883,
    eye: 1.5979,
    shift: 0.21178,
    fov: 30.6332,
    aspect: 1.3473684210526315,
    stop: 2,
  },
  {
    id: 'A47152S',
    name: 'Pomone · front',
    x: 13.8211,
    z: 98.2259,
    y: 1.72,
    yaw: 123.5415,
    pitch: -0.12858,
    eye: 1.63522,
    fov: 36.23483,
    shift: 0.27505,
    aspect: 1.3473684210526315,
    stop: 0,
    ref: '48',
  },
  {
    id: 'A45587S',
    ev: 0.9,
    name: 'Pomone · garden',
    x: 36.7898,
    z: 149.8068,
    y: 1.72,
    yaw: 18.8583,
    pitch: -0.09692,
    eye: 1.54069 - clichyFloor(36.7898, 149.8068),
    fov: 38.03682,
    shift: 0.24063,
    aspect: 1.3473684210526315,
    stop: 0,
    ref: '48',
  },
  {
    id: 'A45534',
    name: 'Britain · front',
    x: 5.2081,
    z: -94.7986,
    y: 1.72,
    yaw: -95.8063,
    pitch: 0.0066,
    fov: 32.7909,
    shift: 0.26127,
    eye: 1.6203,
    aspect: 1.3473684210526315,
    stop: 0,
    ref: '76',
  },
  {
    id: 'A45536',
    name: 'Britain · side',
    x: -10.6635,
    z: -69.3705,
    y: 1.72,
    yaw: -55.194,
    pitch: 0.6537,
    fov: 35.2996,
    shift: 0.27225,
    eye: 1.5113,
    aspect: 1.3473684210526315,
    stop: 0,
    ref: '76',
  },
]
// One navigation order for the contact sheet, comparison dialog and next photo.
export const comparisonViews: Match[] = [
  ...matches
    .slice()
    .sort(
      (a, b) =>
        Number(a.aspect < 1) - Number(b.aspect < 1) ||
        Number(b.id === 'A45530') - Number(a.id === 'A45530'),
    ),
  ...survey,
]
// The small copy, up to 480 px and 40 KB. tools/sources.mjs makes one of every photograph.
export const thumbPath = (m: Match) => './photos/thumbs/' + m.id + '.webp'
export const photoPath = (m: Match, full = false) =>
  './photos/' + (m.plate ? 'plates/' : full && !m.preview ? 'full/' : '') + m.id + '.jpg'
export const findMatch = (id: string | null) => comparisonViews.find((m) => m.id === id)

// Free-flight clearance can differ from the original lens height at
// the low quay. The orb and the accessible departure share a station.
export function departureHeight(m: Match) {
  return m.flight ? Math.max(Math.min(m.eye, airspace.top - 1), flightFloor(m.x, m.z)) : walkingEye
}
// A camera height counts from the street. Over the river stairs a visitor's height
// counts from the tread and beside a kerb from a softened slope, so find the one that puts the eye where the lens was.
function standpoint({ x, z, eye }: Match) {
  const lens = eye + groundHeight(x, z)
  // Under 1 m a height is a flight over the river, whatever paving lies there. On the low quays the way down to
  // eye level would leap by all of the quay's depth there, so count from the paving where that is possible.
  const paved = eyeLevel({ x, z, y: 1 }) <= lens
  if (Math.abs(eyeLevel({ x, z, y: eye }) - lens) < 0.02 && (eye >= 1 || !paved)) return eye
  let low = paved ? Math.max(1, eye - 1) : eye - 1,
    high = eye + 8
  for (let i = 0; i < 40; i++) {
    const y = (low + high) / 2
    if (eyeLevel({ x, z, y }) < lens) low = y
    else high = y
  }
  return high
}
const widest = 78
// Stepping into the scene from a photograph: exactly where its camera stood,
// with a lens that shows all of the plate on a screen of the given shape. On a
// tall phone that lens would bend everything towards the corners, so there the
// sides of a wide plate fall outside.
export function departure(m: Match, aspect: number) {
  const half = Math.tan((m.fov * Math.PI) / 360) * Math.max(1, m.aspect / aspect)
  return {
    view: { x: m.x, z: m.z, y: standpoint(m), ...walkingAxis(m) } as View,
    fov: Math.max(m.fov, Math.min(widest, (Math.atan(half) * 360) / Math.PI)),
  }
}

// The tallest tripod or ladder from which one steps down to the ground, as a height in the walk.
const ladder = 4.2
/**
 * How one stands there once inside: at eye level where there is ground to walk on, with the usual lens, and
 * looking as level as the photograph allows. What it showed at its top and bottom stays in view.
 */
export function strolling(m: Match, usual: number, stands: (v: View) => boolean) {
  const { view, fov } = departure(m, 1)
  if (view.y > ladder || !stands({ ...view, y: walkingEye })) return { ...view, fov: usual }
  const spare = (usual - fov) / 2
  return {
    ...view,
    y: walkingEye,
    pitch: view.pitch - Math.sign(view.pitch) * Math.min(Math.abs(view.pitch), Math.max(0, spare)),
    fov: usual,
  }
}

// Centre ray of the shifted plate in the unrolled walking camera.
export function walkingAxis(m: Match) {
  const rad = Math.PI / 180,
    pitch = m.pitch * rad,
    roll = (m.roll ?? 0) * rad
  const offset = 2 * m.shift * Math.tan((m.fov * rad) / 2)
  const x = -offset * Math.sin(roll),
    y = offset * Math.cos(roll)
  return {
    yaw: m.yaw + Math.atan2(x, Math.cos(pitch) - y * Math.sin(pitch)) / rad,
    pitch: Math.asin((Math.sin(pitch) + y * Math.cos(pitch)) / Math.hypot(1, offset)) / rad,
  }
}
