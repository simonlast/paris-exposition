import { sunAt } from './renderer/sky'

// The bridge axis faces 4 degrees east of true north. See research/README.md.
// Use UTC internally. Paris observed UTC+1 on 18 June and UTC on 12 October.
// Exposure times are estimates chosen for the light in each photograph.
function paris(day: number, hour: number) {
  return sunAt(day, hour, 48.863646, 2.313536, 4)
}
const june18 = 169,
  october12 = 285
export function parisLight(id: string) {
  switch (id) {
    case 'A45530':
      return { sun: paris(june18, 7.35), haze: 0.84, strength: 5.25 }
    case 'A47154':
      return { sun: paris(october12, 13.75), haze: 0.91, strength: 0.66 }
    case 'A47195':
      return { sun: paris(october12, 14.5), haze: 0.87, strength: 1.19 }
    default:
      return { sun: paris(june18, 17.5), haze: 0, strength: 4.03 }
  }
}
