import { sunAt } from './renderer/sky.ts'

// The bridge axis faces 4 degrees east of true north. See research/README.md.
// Use UTC internally. Paris observed UTC+1 on 18 June and UTC on 12 October.
// Exposure times are estimates chosen for the light in each photograph.
function paris(day: number, hour: number) {
  return sunAt(day, hour, 48.863646, 2.313536, 4)
}
const june18 = 169,
  october12 = 285
export function parisLight(id: string) {
  const { sun, haze, strength, sky = 1.04, environment = 0.83 } = exposure(id)
  return { sun, haze, strength, sky: sky * (1 + 0.48 * haze), environment }
}

// A clouded sky carries a larger share of the light.
function exposure(id: string) {
  switch (id) {
    case 'A45530':
      return { sun: paris(june18, 7.35), haze: 0.84, strength: 5.25, sky: 0.82, environment: 0.65 }
    // Both Rol views were made on 21 April. Use the same estimated
    // sky for the held-out east elevation pending a separate light fit.
    case '750':
    case '751':
      return { sun: paris(111, 15.15), haze: 0.24, strength: 4.08, sky: 0.62, environment: 0.46 }
    case 'A73764X':
      return { sun: paris(132, 14.5), haze: 0.71, strength: 2.45 }
    case 'A47102S':
      return { sun: paris(267, 9.4), haze: 0.64, strength: 2.66 }
    case 'A45587S':
      return { sun: paris(173, 8.88), haze: 0.55, strength: 2.05, sky: 1.12, environment: 0.92 }
    case 'A45534':
    case 'A45536':
      return { sun: paris(june18, 7.2), haze: 0.57, strength: 3.6 }
    case 'A47152S':
      return { sun: paris(278, 13.75), haze: 0.91, strength: 0.66 }
    // The east-facing carving catches a brighter sky than the sheltered
    // opening. A morning exposure is inferred, the precise hour is unknown.
    case 'A47154':
      return { sun: paris(278, 9.5), haze: 0.91, strength: 1.15, sky: 0.9, environment: 0.74 }
    case 'A47195':
      return { sun: paris(october12, 14.5), haze: 0.87, strength: 1.19 }
    // Both façades face the morning. The plates show them evenly lit, so the
    // hour and the thin cloud are estimates.
    case 'A45525':
    case 'A46137S':
      return { sun: paris(june18, 9.2), haze: 0.5, strength: 3.4, sky: 0.8, environment: 0.7 }
    // Cours-la-Reine. Thin cloud veils most of these plates, so the direction
    // comes from the faint shadows and the hours are estimates.
    case 'A45677':
      return { sun: paris(189, 15), haze: 0.85, strength: 1.5, sky: 0.95, environment: 0.8 }
    case 'A45411S':
    case 'A45678S':
    case 'A45526':
    case 'A45691':
      return {
        sun: paris(id === 'A45411S' ? 157 : id === 'A45526' ? 165 : 189, 8.6),
        haze: 0.8,
        strength: 1.7,
        sky: 0.95,
        environment: 0.8,
      }
    case 'A45403':
      return { sun: paris(157, 12), haze: 0.6, strength: 2.2, sky: 0.95, environment: 0.8 }
    // The low prow is lit from its left in June and from ahead in September.
    case 'A45401S':
      return { sun: paris(157, 9), haze: 0.75, strength: 2, sky: 0.95, environment: 0.8 }
    case 'A46201':
      return { sun: paris(248, 10), haze: 0.85, strength: 1.6, sky: 0.95, environment: 0.8 }
    case 'CNAM-II-82':
      return { sun: paris(200, 10), haze: 0.7, strength: 2.2, sky: 0.95, environment: 0.8 }
    case 'CNAM-II-23':
      return { sun: paris(200, 10), haze: 0.6, strength: 2.4, sky: 0.9, environment: 0.75 }
    case 'A46150S':
      return { sun: paris(240, 14.5), haze: 0.75, strength: 2, sky: 0.95, environment: 0.8 }
    case 'A45712S':
      return { sun: paris(198, 10), haze: 0.85, strength: 1.5, sky: 0.95, environment: 0.8 }
    // The shadow of each pier climbs its neighbour from the left.
    case 'A47212S':
      return { sun: paris(288, 10), haze: 0.6, strength: 2.4, sky: 0.9, environment: 0.75 }
    default:
      // A clear evening. Direct sun carries about twice the light of the sky
      // on level ground. Match bounceGrid.json after changing any of these.
      return { sun: paris(june18, 17.5), haze: 0, strength: 5.4, sky: 0.6, environment: 0.62 }
  }
}
