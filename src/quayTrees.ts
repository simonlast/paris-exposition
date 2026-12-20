import type { Planting } from './foliage.ts'

// A73764X shows the outline behind the southern arch, with three high
// points around (1330,734), (1490,723) and (1670,745). Its single sight
// line constrains elevation more tightly than planting depth. Heights
// scale a nominal 12 m tree. Angles and spread are fixed for repeatability.
export const upstreamRow: Record<number, Planting> = {
  // Set the three upper trunks inland of the SE cut, retaining the
  // observed positions of the crown tips in Léon’s camera.
  42: { x: 116.665, z: 68.334, height: 14.235, angle: 6.07976, width: 0.94984 },
  52: { x: 129.461, z: 67.054, height: 18.202, angle: 3.00197, width: 0.88011 },
  67: { x: 148.656, z: 65.134, height: 17.255, angle: 1.41091, width: 1.07777 },
  // Move the 150 m station east to clear the end of the Vitrail roof.
  150: { x: 155.6, z: 46.44, height: 18.2, angle: 4.37218, width: 0.99414 },
  165: { x: 165, z: 45.5, height: 20.5, angle: 1.00624, width: 0.99457 },
  180: { x: 180, z: 44, height: 19.2, angle: 2.41844, width: 0.86768 },
  195: { x: 195, z: 42.5, height: 17.68, angle: 2.02907, width: 1.04036 },
  210: { x: 210, z: 41, height: 15.78, angle: 6.00264, width: 1.09696 },
  225: { x: 225, z: 39.5, height: 11.5, angle: 5.51402, width: 1.06966 },
}
export const upstreamCrown: Planting = { x: 162, z: 56.84, height: 21.45, width: 1.035, angle: 2.9 }
