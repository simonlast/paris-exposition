// Where each statue stands, in world metres. Sources, methods and what is
// inferred for each cast: research/sculpture.md.
export const stuffs = {
  // The Lambert garden bronzes read as pale grey-green in both June plates.
  patina: {
    colour: 0x9aa39a,
    bloom: 0xc3c9bf,
    hollow: 0x4c524b,
    roughness: 0.5,
    metalness: 0.1,
    weather: 0.7,
  },
  stone: {
    colour: 0xd8cdb8,
    bloom: 0xe6dfd0,
    hollow: 0x8a7c66,
    roughness: 0.86,
    metalness: 0,
    weather: 0.7,
  },
} as const
export type Stuff = keyof typeof stuffs
export type Site = {
  name: string
  // Files in public/sculpture. Shapes are in metres.
  cast: string
  stuff: Stuff
  x: number
  y: number
  z: number
  // Degrees about the upright. A cast faces +z at 0.
  facing: number
  scale?: number
  // Distance in metres at which the reduced shape takes over.
  reach?: number
}
// Casts with name-tone.webp, the photograph's own light and shade on the side it
// shows, from tools/sculpture/plate.py.
export const toned = new Set(['lambert-mother'])
export const sites: Site[] = [
  {
    name: 'Jardin Lambert · Mother and child',
    cast: 'lambert-mother',
    stuff: 'patina',
    x: 18.024,
    y: 1.075,
    z: 181.286,
    facing: -107,
  },
]
