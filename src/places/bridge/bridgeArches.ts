import portals from './shops/portals.json' with { type: 'json' }

// The arches of the bridge over its passages, in metres. Both side passages of either row have
// the same one. The middle of the eastern row is narrower.
export const arches = {
  central: portals.central,
  eastern: { ...portals.central, half: 5.82, flat: 2.431, crown: 2.03, reach: 3.12 },
  south: portals.south,
}
export type ArchName = keyof typeof arches
