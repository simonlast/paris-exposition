import * as T from 'three'
import { sunAt } from '../renderer/sky.ts'

// The bridge axis faces 4 degrees east of true north. See research/README.md.
// Use UTC internally. Paris observed UTC+1 on 18 June and UTC on 12 October.
// Exposure times are estimates chosen for the light in each photograph.
function paris(day: number, hour: number) {
  return sunAt(day, hour, 48.863646, 2.313536, 4)
}
const june18 = 169,
  october12 = 285
// `held` keeps the soft light of a plate that was judged with an `ev` of its own.
export function parisLight(id: string, held = false) {
  const {
    sun,
    haze,
    strength,
    sky = 1.04,
    environment = 0.83,
    bounce = 1,
    mist = 0,
    smoke = 1,
    warm,
  } = exposure(id)
  // The plates show brilliant walls even under thin cloud. The strengths
  // below were judged under a flatter sky light, and all rise together.
  const lift = id === 'walk' ? 1 : 1.25
  // On a clear day with the sun at 37 degrees, level ground gets about three and
  // a half times as much light from the sun as from the sky (CIE clear sky, IES
  // tables). The sky used to give twice its part, and every shade looked lit from within. Thin
  // cloud scatters more.
  const share = 0.57 + 0.25 * haze
  const open = sky * (1 + 0.48 * haze) * share,
    around = environment * share
  // Under a veiled sky the shade is filled: facing the sun, a wall gets six times what
  // the clear sky gives it, about three times at half haze and once under a grey sky. The
  // strengths below were chosen while the sky was twice as bright and fall short of that.
  const most = Math.max(0.6, 5.8 * (1 - haze) ** 0.9)
  const now = (0.82 * strength * lift) / (open + around)
  const veil = T.MathUtils.smoothstep(haze, 0, 0.3)
  // Every plate judged in the new light had its shade a stop too dark or more.
  const fill = 1 + veil * (T.MathUtils.clamp(now / most, held ? 1 : 1.6, 3) - 1)
  return {
    sun,
    haze,
    strength: strength * lift,
    sky: open * fill,
    environment: around * fill,
    bounce,
    mist,
    smoke,
    warm,
  }
}
// Every photographer exposed as they saw fit. Stops that remain between a plate and our picture
// where its pale and its middle tones both ask for them (tools/tones.py of the critique rounds).
// Where only one of the two does, the light is at fault and not the exposure.
const printed: Record<string, number> = {
  A45406S: 0.3,
  A45440: -0.5,
  A45526: 0.5,
  A45538: 0.4,
  A45539: 0.4,
  A45586: 0.6,
  A45626S: 0.6,
  A45691: 0.3,
  A45711S: 0.4,
  A45712S: 0.5,
  A46147S: 0.5,
  A46166S: -0.4,
  A46208: 0.3,
  A47066: -0.5,
  A47087S: -0.4,
  A47098: 0.6,
  A47122S: -0.5,
  A47125S: 0.3,
  A47133S: 0.4,
  A47657S: 0.2,
  A47920: 0.2,
  A47960S: 0.6,
  A48037S: 0.4,
  'CH-Simultane': 0.6,
  'CNAM-II-57': -0.2,
}
// Stops for a photograph, whose own `ev` comes before the guess from its day.
export const exposed = (id: string, ev?: number) => (ev ?? greyDay(id)) + (printed[id] ?? 0)
// Stops that a photographer opens up under a thin or grey sky, so that a pale wall
// comes out as pale as on a clear day. Nothing makes up for the dusk. A plate with an
// exposure of its own, `ev`, keeps that.
export function greyDay(id: string) {
  const { haze, strength, sky } = parisLight(id)
  if (strength < 1) return 0
  const veiled = Math.min(1, Math.max(0, (haze - 0.2) / 0.3))
  const clear = 4.7,
    wall = 0.7 * strength + sky
  return veiled * Math.min(1.3, Math.max(0, Math.log2(clear / wall)))
}

// A clouded sky carries a larger share of the light.
// `bounce` lifts the traced light where the photograph's sun reaches a floor
// that the walking sun leaves in shade.
// `smoke` thickens the air between the camera and what lies far off.
function exposure(id: string): {
  sun: ReturnType<typeof paris>
  haze: number
  strength: number
  sky?: number
  environment?: number
  bounce?: number
  // Morning mist on the ground, see inMist in renderer/air.ts.
  mist?: number
  smoke?: number
  // How far a veiled sky leans from blue to cream, 0 to 1.6. Left out, `haze` decides.
  warm?: number
} {
  switch (id) {
    // Terrace of the architects' club. The tree throws its leaves on the pier right
    // of the doors and the carved panels are just raked: a sun 137 degrees round.
    case 'A45607S':
      return { sun: paris(182, 10.7), haze: 0, strength: 4.9, sky: 0.6, environment: 0.62 }
    // An October afternoon: the front takes the sun square on, through thinning leaves, and the
    // plinth is white with it.
    case 'A47657S':
      return { sun: paris(297, 14), haze: 0.35, strength: 4.4, sky: 0.8, environment: 0.66 }
    // The same pavilion from the east under a pale grey sky: nothing throws a shadow, and what
    // faces north-east is a little brighter. The light is cream on everything, gravel and
    // marble as much as walls, which stand at four fifths of the gravel.
    case 'A45409S':
      return {
        sun: paris(157, 8.5),
        haze: 0.97,
        strength: 0.9,
        sky: 1.35,
        environment: 1.1,
        warm: 1.6,
      }
    // Mist under the trees early in the afternoon, with a high sun in the south-west: the jars, the
    // tubs and the white fountain are lit on the side that faces the camera.
    case 'A45406S':
      return {
        sun: paris(157, 13.8),
        haze: 0.6,
        strength: 3.4,
        sky: 0.82,
        environment: 0.68,
        mist: 0.019,
      }
    // The front is still in its own shade and the sun lies in patches on the pavement.
    case 'A45711S':
      return { sun: paris(198, 8.4), haze: 0.6, strength: 3, sky: 0.95, environment: 0.8 }
    // The pier's faint shadow crosses the platform and the jambs facing east are lit.
    // The sky is pale and empty: sun through haze, as in A45520S of the same morning.
    case 'A45501S':
      return { sun: paris(169, 8.4), haze: 0.6, strength: 3.4, sky: 0.88, environment: 0.74 }
    case 'A45530':
      return { sun: paris(june18, 7.35), haze: 0.84, strength: 4.4, sky: 0.82, environment: 0.65 }
    // Both Rol views were made on 21 April. Use the same estimated
    // sky for the held-out east elevation pending a separate light fit.
    case '750':
    case '751':
      return { sun: paris(111, 15.15), haze: 0.24, strength: 4.08, sky: 0.62, environment: 0.46 }
    // 10 June. The river fronts and the faces towards the bridge are both lit.
    case 'A45418':
      return { sun: paris(161, 10), haze: 0.36, strength: 4.3, sky: 0.8, environment: 0.68 }
    case 'A73764X':
      return { sun: paris(132, 14.5), haze: 0.71, strength: 2.45 }
    case 'A47102S':
      return { sun: paris(267, 9.4), haze: 0.64, strength: 2.66 }
    // The plants throw their shadow up to the right on a south wall in full
    // sun, which puts it in the south-west, early in the afternoon.
    case 'A47095':
      return { sun: paris(267, 13.4), haze: 0.1, strength: 3.4, sky: 0.8, environment: 0.7 }
    // The same day, later: the sun rakes the front, so every bead casts its own
    // small shadow. The plate's sky is blank; the clouds are ours.
    case 'A47099':
      return { sun: paris(267, 14.6), haze: 0.05, strength: 2.5, sky: 0.6, environment: 0.66 }
    case 'A47206S':
      return { sun: paris(267, 14.6), haze: 0.4, strength: 3.7, sky: 0.92, environment: 0.76 }
    case 'A45587S':
      return { sun: paris(173, 8.88), haze: 0.55, strength: 2.7, sky: 1.3, environment: 1.05 }
    case 'A45534':
    case 'A45536':
      return { sun: paris(june18, 7.2), haze: 0.57, strength: 2.7, sky: 0.72, environment: 0.58 }
    case 'A47152S':
      return { sun: paris(278, 13.75), haze: 0.91, strength: 0.66 }
    // The east-facing carving catches a brighter sky than the sheltered
    // opening. A morning exposure is inferred, the precise hour is unknown.
    // The garden of Sèvres on two mild days of September. No shadow has an edge, the
    // hours are guesses.
    case 'A47065X':
      return { sun: paris(262, 10.5), haze: 0.75, strength: 2.2, sky: 0.9, environment: 0.75 }
    // The fronts of the hall look west and are nearly as light as the paving, or lighter.
    // A morning sun left them at half of that, and judges found it dead. The plates show no
    // edge of a shadow, so the clear afternoon is ours.
    case 'A47066':
    case 'A47087S':
      return { sun: paris(262, 14.5), haze: 0.5, strength: 3.6, sky: 0.9, environment: 0.75 }
    case 'A47088S':
      return { sun: paris(264, 11), haze: 0.95, strength: 1.4, sky: 0.86, environment: 0.7 }
    // Its west side in September, under high white clouds.
    // Read from the tip of the diamond pavilion's shade on the road.
    case 'A47976':
      return { sun: paris(258, 15.1), haze: 0.25, strength: 4.2, sky: 0.95, environment: 0.8 }
    // 14 October: a low sun on the faces towards us, with long shade in front.
    case 'A47208':
      return { sun: paris(287, 10.5), haze: 0.35, strength: 3.8, sky: 0.8, environment: 0.7 }
    // The amusement park on 16 November, in a mist that leaves a ghost of the Eiffel
    // Tower. The hour is a guess.
    case 'A48037S':
      return { sun: paris(320, 11), haze: 0.95, strength: 1.1, sky: 1, environment: 0.84 }
    // The same front on a pale spring day before the opening. The mist is thinner.
    case 'A73796X':
      return { sun: paris(100, 11), haze: 0.935, strength: 1.7, sky: 0.95, environment: 0.8 }
    // Veiled sun on the fronts: beside the road they have .78 of its light and the sides
    // of the piers .39. Under a grey sky the same plaster looked like brown mud.
    case 'A47154':
      return { sun: paris(278, 9), haze: 0.5, strength: 3.2, sky: 0.85, environment: 0.7 }
    case 'A47195':
      return { sun: paris(october12, 14.5), haze: 0.87, strength: 1.19 }
    // 7 September, a clear morning. The sun is high on the left: the wall of newspapers has it
    // full, the door side raking, and the hood throws its shade down the porch.
    case 'A46208':
      return { sun: paris(250, 11.3), haze: 0.4, strength: 4.2, sky: 0.8, environment: 0.7 }
    // Both façades face the morning. The plates show them evenly lit, so the
    // hour and the thin cloud are estimates.
    case 'A46137S':
      return { sun: paris(june18, 7), haze: 0.9, strength: 1.25, sky: 0.92, environment: 0.76 }
    case 'A45525':
      return { sun: paris(june18, 9.2), haze: 0.5, strength: 3.4, sky: 0.8, environment: 0.7 }
    // June, under chestnuts. In A45538 the urn and the jar are lit from the left and
    // the front, after noon. In A45539 the faces to the right are lit, in the morning.
    case 'A45538':
      return { sun: paris(169, 13), haze: 0.1, strength: 4.4, sky: 1.15, environment: 1 }
    case 'A45539':
      return { sun: paris(169, 9.7), haze: 0.1, strength: 4.4, sky: 1.15, environment: 1 }
    // The niche throws its shadow down to the left: a high sun in the south-east.
    case 'A46198':
      return { sun: paris(200, 10.4), haze: 0.1, strength: 4.6, sky: 1, environment: 0.9 }
    // A white June sky over Limoges, and no shadow anywhere.
    case 'A45563S':
      return { sun: paris(172, 10), haze: 0.9, strength: 1.6, sky: 0.98, environment: 0.85 }
    // The same garden on a grey day in November.
    case 'A47895S':
      return { sun: paris(309, 12), haze: 0.92, strength: 1.2, sky: 1, environment: 0.85 }
    // A veiled July sky over the quay. The front has no cast shadow.
    case 'A45693S':
      return { sun: paris(198, 9.5), haze: 0.88, strength: 1.3, sky: 0.92, environment: 0.76 }
    // Summer morning. The hoods throw their shadow down to the left.
    case 'A46338S':
      return { sun: paris(195, 9.9), haze: 0.4, strength: 4.4, sky: 0.8, environment: 0.7 }
    // 5 November, about noon. South faces and the cut corners beside them are
    // lit, and faces along the avenue are just out of the sun.
    case 'A47920':
      return { sun: paris(309, 10.9), haze: 0.45, strength: 3.7, sky: 0.78, environment: 0.66 }
    // The entrance hall: sun from the south window reaches the bowl.
    case 'A47910':
      return { sun: paris(313, 9.7), haze: 0.3, strength: 4.4, sky: 0.8, environment: 0.7 }
    // The front faces the morning. The plate has it in soft sun from the left,
    // the south slope of the roof lit and the north slope in blue shade.
    case 'A47222':
      return { sun: paris(200, 8.7), haze: 0.5, strength: 2.5, sky: 0.74, environment: 0.62 }
    // Low winter sun from the left. The great cornice throws its corner about
    // 2.2 m along the wall and 0.8 m down it.
    case 'A47919S':
      return { sun: paris(309, 9), haze: 0.3, strength: 3.4, sky: 1.8, environment: 1.45, bounce: 1.6 }
    // The cornice shadow falls straight down the front, about as far as it
    // projects, which puts a summer sun square to the building.
    case 'A45523S':
      return { sun: paris(165, 8.5), haze: 0.34, strength: 3.6, sky: 0.8, environment: 0.7 }
    // The camera studies below take their hour from the lit faces and cast
    // shadows in each plate, and the cloud from its sky. All are estimates.
    // The garden end faces east, under a white August sky.
    case 'A46130S':
    case 'A73770X':
      return { sun: paris(233, 9.2), haze: 0.85, strength: 2.1, sky: 1.1, environment: 1.05 }
    // Belgium: the south side is lit and the west porch is in half shade, half as bright
    // as the side, under a white sky.
    case 'A47136S':
      return { sun: paris(267, 10.6), haze: 0.8, strength: 2.9, sky: 1.2, environment: 1.1, bounce: 0.6 }
    // Both street and garden walls are lit under broken cloud.
    case 'A47967S':
      return { sun: paris(october12, 13.6), haze: 0.5, strength: 3.4, sky: 0.84, environment: 0.7 }
    case 'A47096S':
      return { sun: paris(267, 11.2), haze: 0.84, strength: 2.6, sky: 0.86, environment: 0.7 }
    // Almost no cast shadow in the garden.
    case 'A45593S':
      return { sun: paris(173, 11), haze: 0.9, strength: 2, sky: 0.98, environment: 0.82 }
    // The eastern faces of the shafts are lit under a thin veil of cloud.
    case 'A46194S':
      return { sun: paris(248, 10.4), haze: 0.7, strength: 2.8, sky: 0.9, environment: 0.74 }
    // The shadows of the fountain and the fence on the lawn point 38 degrees west
    // of north, so the sun stood in the south-east, late in the morning.
    case 'A45590':
      return { sun: paris(173, 10.7), haze: 0.45, strength: 3, sky: 0.8, environment: 0.68 }
    case 'A45572S':
      return { sun: paris(173, 7.6), haze: 0.7, strength: 3.8, sky: 0.8, environment: 0.66 }
    case 'A47104S':
      return { sun: paris(267, 12.5), haze: 0.9, strength: 1.4, sky: 0.95, environment: 0.8 }
    // The companion of A73764X, made on the same day.
    case 'A73765X':
      return { sun: paris(132, 14.5), haze: 0.71, strength: 2.45 }
    case 'A45420S':
      return { sun: paris(161, 9.2), haze: 0.8, strength: 2.6, sky: 0.8, environment: 0.66 }
    // South faces of the gate are lit and the faces along the avenue dark, so
    // the sun stood in the south-east. The trees are bare, hence the low sun.
    case 'CNAM-II-10':
      return { sun: paris(95, 11.4), haze: 0.4, strength: 4.2, sky: 0.82, environment: 0.7 }
    case '696':
      return { sun: paris(june18, 10), haze: 0.7, strength: 3, sky: 0.82, environment: 0.68 }
    // Cours-la-Reine. Thin cloud veils most of these plates, so the direction
    // comes from the faint shadows and the hours are estimates.
    case 'A45677':
      return { sun: paris(189, 15), haze: 0.85, strength: 1.5, sky: 0.95, environment: 0.8 }
    // The court wall faces this sun squarely and is the whitest thing in the plate.
    // The sun has come round far enough to reach the gravel.
    case 'A45678S':
      return { sun: paris(189, 9.2), haze: 0.6, strength: 3.4, sky: 0.95, environment: 0.8, bounce: 1.3 }
    // The same court, along its walk, in the same clear sun.
    case 'A45681S':
      return { sun: paris(189, 8.3), haze: 0.6, strength: 3.4, sky: 0.95, environment: 0.8, bounce: 1.3 }
    // Sweden's porch glows with light from the pale paving: its shaded wall has a sixth of the
    // light of the sunlit columns. The corner of the shade on the wall gives the hour to a few
    // minutes: 51 degrees up here, 33 in A45526.
    case 'A45691':
      return { sun: paris(189, 9.5), haze: 0.8, strength: 1.7, sky: 1.4, environment: 1.3, bounce: 1.9 }
    case 'A45526':
      return { sun: paris(165, 7.5), haze: 0.8, strength: 1.7, sky: 1.35, environment: 1.2, bounce: 1.5 }
    case 'A45411S':
      return { sun: paris(157, 8.6), haze: 0.8, strength: 1.7, sky: 0.95, environment: 0.8 }
    // Late August morning, the avenue side still in its own shade.
    case 'A46147S':
      return { sun: paris(240, 7.8), haze: 0.4, strength: 1.7, sky: 0.2, environment: 0.17 }
    // The Dutch front looks west. On 18 June the sun has just come round to it.
    case 'A45545':
    case 'A45546':
      return { sun: paris(169, 14.3), haze: 0.5, strength: 3, sky: 0.9, environment: 0.75 }
    // 1 July in the morning, with the sun behind the house. The path is bright, the
    // roof and the whole front lie in shade.
    case 'A45631S':
      return { sun: paris(182, 9.6), haze: 0.3, strength: 2.4, sky: 0.22, environment: 0.17 }
    // Its back, under an even sky.
    case 'A45414S':
      return { sun: paris(157, 9), haze: 0.8, strength: 1.8, sky: 0.95, environment: 0.8 }
    // Provence. The house faces the morning, with its north side in shade.
    case 'A45671S':
      return { sun: paris(189, 9.6), haze: 0.4, strength: 4, sky: 0.72, environment: 0.58 }
    case 'A45647S':
      return { sun: paris(182, 10.4), haze: 0.45, strength: 3.8, sky: 0.85, environment: 0.7 }
    // The avenue front lies under the chestnuts. The sun comes past it from the
    // east in August and into the west jambs of the arches in September.
    case 'A46128S':
      return { sun: paris(233, 9.6), haze: 0.5, strength: 3.8, sky: 0.8, environment: 0.66 }
    case 'A46192S':
      return { sun: paris(248, 8.7), haze: 0.3, strength: 3.8, sky: 0.8, environment: 0.66 }
    // The court under a white sky, and the fireplace on a dull day in October.
    case 'A46145S':
      return { sun: paris(240, 13), haze: 0.85, strength: 1.8, sky: 1.05, environment: 0.9 }
    case 'A47900S':
      return { sun: paris(303, 12), haze: 0.97, strength: 0.25, sky: 1.55, environment: 1.3 }
    // Taken from the avenue into the shade of the gallery.
    case 'A45649S':
      return { sun: paris(182, 10.6), haze: 0.4, strength: 3.8, sky: 1, environment: 0.85 }
    // Both fronts stand in deep tree shade and the plates were exposed for it.
    case 'A45403':
      return { sun: paris(157, 12), haze: 0.6, strength: 3.4, sky: 2.6, environment: 2.2, bounce: 1.5 }
    // 28 August, under a white sky. Nothing throws an edge: the palm and the eave only
    // darken the wall softly, on the side away from a sun low in the south-east.
    case 'A46149':
      return { sun: paris(240, 9.05), haze: 0.88, strength: 1.5, sky: 1.15, environment: 1 }
    // 12 May, middle of the afternoon. The south jamb and the crown of the arch lie in shade.
    // By the evening of the walk the houses across the street shade this front.
    case 'A47249S':
      return { sun: paris(132, 15.2), haze: 0.3, strength: 4.4, sky: 0.5, environment: 0.4 }
    // A grey day in early summer, without shadows. The pale gate faces north.
    case 'pc-esplanade-gate':
      return { sun: paris(157, 9), haze: 0.85, strength: 1.6, sky: 1.05, environment: 0.95 }
    // 22 June after rain, soft light from the open sky over the shops.
    case 'A45571X':
      return { sun: paris(173, 9.5), haze: 0.85, strength: 2, sky: 1.05, environment: 0.95 }
    // 17 July under thin cloud. The jambs of the arch shade softly to the right. In the
    // morning the light falls in at the great window, which the walking sun leaves in shade.
    case 'A45702S':
    case 'A45706S':
      return {
        sun: paris(198, 9.6),
        haze: 0.85,
        strength: 2.4,
        sky: 1,
        environment: 0.85,
        bounce: id === 'A45706S' ? 3 : 1,
      }
    // September. The shadow of the lamp gives a sun 30 degrees short of south,
    // and it shows the painted panelling behind the great window.
    case 'A48012':
      return { sun: paris(258, 10.6), haze: 0.5, strength: 3.9, sky: 0.85, environment: 0.7, bounce: 3 }
    // The same day, a little earlier. The shadow of the eaves ends 0.7 m down the
    // creeper, so the sun stood well before the front. The porch lies in shade.
    case 'A48013':
      return { sun: paris(258, 10.2), haze: 0.4, strength: 4.4, sky: 1.4, environment: 1.1, bounce: 1.4 }
    // Inside the hall, where the long exposure opened up the shade.
    case 'A47908':
      return { sun: paris(306, 12), haze: 0.8, strength: 3, sky: 7, environment: 4 }
    // The low prow is lit from its left in June and from ahead in September.
    case 'A45401S':
      return { sun: paris(157, 9), haze: 0.75, strength: 2, sky: 0.95, environment: 0.8 }
    case 'A46201':
      return { sun: paris(248, 10), haze: 0.85, strength: 1.6, sky: 0.95, environment: 0.8 }
    case 'CNAM-II-82':
      return { sun: paris(200, 10), haze: 0.7, strength: 2.2, sky: 0.95, environment: 0.8 }
    case 'CNAM-II-23':
      return { sun: paris(200, 10), haze: 0.6, strength: 2.4, sky: 0.9, environment: 0.75 }
    // The Louvre in June and the gallery gable in September, both under a veiled
    // sky with few shadows.
    // A postcard under a thin veil of cloud, brightest on the avenue front.
    case 'pc-christofle':
      return { sun: paris(173, 8.6), haze: 0.7, strength: 2.7, sky: 0.95, environment: 0.8 }
    case 'A45560S':
      return { sun: paris(173, 9.5), haze: 0.85, strength: 2.4, sky: 0.9, environment: 0.75 }
    case 'A46163S':
      // Early sun across the walk: the posts throw level bars over its floor.
      return {
        sun: paris(243, 8.2),
        haze: 0.5,
        strength: 5.2,
        sky: 1.4,
        environment: 1.1,
        bounce: 3.2,
      }
    case 'A46150S':
      return { sun: paris(240, 14.5), haze: 0.75, strength: 2, sky: 0.95, environment: 0.8 }
    // White roof and a bright path under veiled sun, soft shade below the floor.
    case 'A47063S':
      return { sun: paris(261, 12.4), haze: 0.8, strength: 2.6, sky: 1, environment: 0.9 }
    case 'A45712S':
      return { sun: paris(198, 10), haze: 0.85, strength: 1.5, sky: 0.95, environment: 0.8 }
    // An October morning in mist: no Eiffel Tower, and the palace's spire is a ghost. The
    // shadow of each pier climbs its neighbour from the left.
    case 'A47212S':
      return { sun: paris(288, 10), haze: 0.6, strength: 3, sky: 1.35, environment: 1.05, smoke: 10 }
    // South esplanade.
    // Forecourt of the Cour des Métiers. The dome is a silhouette against the sun.
    case 'A45486':
      return { sun: paris(169, 11.5), haze: 0.8, strength: 2.6, sky: 0.86, environment: 0.7 }
    // Morning light on the east side of the court.
    case 'A45561S':
      return { sun: paris(172, 8.5), haze: 0.82, strength: 2.8, sky: 0.86, environment: 0.7 }
    // Thick haze at the end of September. Nothing throws a shadow.
    case 'A47133S':
      return { sun: paris(215, 26), haze: 0.95, strength: 1.4, sky: 1, environment: 0.95 }
    // The sun is due east: the tower's south face is in shade, its chamfer is
    // lit, and the gallery wall is lit to 1.4 m below an eave 5 m high.
    case 'A45489':
      // The shaded side of a white post keeps four tenths of its sunlit side in the plate.
      return { sun: paris(169, 7.8), haze: 0.5, strength: 4.6, sky: 1.75, environment: 1.4, bounce: 2.4 }
    // Early afternoon. The roof edge throws its shadow about 1.3 m to the right.
    case 'A45415':
      return { sun: paris(161, 13.5), haze: 0.3, strength: 4.8, sky: 0.7, environment: 0.58 }
    // Midday, hazy and exposed long. The posts throw their shadows straight along
    // the kerb to the north, and their west faces are just lit.
    case 'A45594S':
    case 'A45595S':
      return { sun: paris(173, 12.9), haze: 0.9, strength: 1.8, sky: 1.5, environment: 1.3 }
    case 'A45557S':
      // The sun stands behind the covered walk, so none of the light that the walk's
      // afternoon sun throws in there comes back from its floor. What is left is the sky.
      return {
        sun: paris(172, 8.6),
        haze: 0.5,
        strength: 4.4,
        sky: 1.05,
        environment: 0.85,
        bounce: 0.45,
      }
    // Mulhouse. The roof slope toward the avenue is lit.
    case 'A45504S':
      // Walls toward the east are bright, those toward the west in shade.
      return { sun: paris(172, 8.6), haze: 0.25, strength: 3.9, sky: 0.62, environment: 0.52 }
    case 'A45522S':
      // Southern and eastern faces both lie in sun, and the dormers shade downhill.
      return { sun: paris(172, 9.8), haze: 0.25, strength: 4.2, sky: 0.8, environment: 0.68 }
    case 'A45578S':
      // The dormers throw their shadows down the northern slope: early morning.
      return { sun: paris(172, 8.2), haze: 0.74, strength: 3, sky: 0.86, environment: 0.7 }
    case 'A45549S':
      return { sun: paris(172, 7.5), haze: 0.86, strength: 2.6, sky: 1.2, environment: 1 }
    // November. The east fronts are lit over a wet road.
    // The eave's shadow crosses the gallery's wall 1.9 m up, and Lyon's reaches
    // the porch: morning. The plate is so exposed that shade is pale.
    case 'A45488':
      return {
        sun: paris(169, 8.4),
        haze: 0.62,
        strength: 3.4,
        sky: 1.5,
        environment: 1.25,
        bounce: 1.6,
      }
    case 'A47957S':
      // The urns throw their shadows on the wall just beside them: early sun.
      return { sun: paris(306, 8.5), haze: 0.5, strength: 4, sky: 0.8, environment: 0.66 }
    case 'A45514':
      return { sun: paris(170, 10), haze: 0.76, strength: 2.8, sky: 0.86, environment: 0.7 }
    case 'A47055S':
      return { sun: paris(265, 10.4), haze: 0.7, strength: 3.4, sky: 0.86, environment: 0.7 }
    // Afternoon light on the west side of the Sèvres court.
    case 'A46215S':
    case 'A46334S':
      return { sun: paris(243, 14.3), haze: 0.84, strength: 2.5, sky: 0.86, environment: 0.7 }
    case 'A45492':
      return { sun: paris(169, 11), haze: 0.8, strength: 2.6, sky: 0.86, environment: 0.7 }
    // The south front in low autumn sun.
    case 'A47971S':
      return { sun: paris(300, 11.4), haze: 0.55, strength: 3.8, sky: 0.86, environment: 0.7 }
    // Soft light from the south-west, high enough to pass over the hall in front.
    case 'RP-F-2012-96-158':
    case 'CNAM-II-94':
    case 'A45540S':
      return { sun: paris(169, 14.2), haze: 0.6, strength: 2.4, sky: 0.95, environment: 0.85 }
    // Morning haze behind the church tower, whose west side lies in shade.
    case 'A47985':
      return { sun: paris(262, 8.6), haze: 0.85, strength: 1.2, sky: 0.5, environment: 0.45 }
    // Low morning sun along the street of the village, its fronts to the north in shade.
    case 'A47996S':
      return { sun: paris(262, 9.2), haze: 0.7, strength: 1.5, sky: 1.05, environment: 0.95 }
    // A July morning on the river side, the sun low enough to cross the walls.
    case 'A45613S':
      return { sun: paris(182, 10.2), haze: 0.5, strength: 1.9, sky: 1, environment: 0.95 }
    // Morning sun along the east front of the inn, the square half in the shade of the houses.
    case 'A45619S':
      return { sun: paris(182, 9.3), haze: 0.4, strength: 2, sky: 0.9, environment: 0.8 }
    // A misty morning in September under the chestnuts of the river walk.
    case 'A47989S':
      return { sun: paris(260, 9.8), haze: 0.9, strength: 1.8, sky: 0.9, environment: 0.9 }
    // A hazy September morning in the village street, the bakery in its own shade.
    case 'A47999':
      return { sun: paris(260, 10), haze: 0.7, strength: 1.8, sky: 0.95, environment: 0.95 }
    // Thin sun of September behind the school, whose front to the north lies in open shade.
    case 'A47054S':
      return { sun: paris(261, 12.5), haze: 0.6, strength: 1.9, sky: 1.05, environment: 0.95 }
    // Early sun of July along the alley, through haze and the chestnuts over the graves.
    case 'A45615S':
      return { sun: paris(182, 8.4), haze: 0.7, strength: 1.8, sky: 0.6, environment: 0.55 }
    // The same morning a few steps further west, the light coming down the street.
    case 'A48000':
      return { sun: paris(260, 9.6), haze: 0.75, strength: 1.8, sky: 0.95, environment: 0.95 }
    // Soft sun of July through haze over the river walk.
    case 'A45440':
      return { sun: paris(182, 14.5), haze: 0.7, strength: 1.7, sky: 1, environment: 0.95 }
    // High sun over the river in June, the north front in soft shade.
    case 'A45441':
      return { sun: paris(167, 11), haze: 0.4, strength: 2, sky: 0.9, environment: 0.8 }
    // A pale morning haze over the river, and shade under the chestnut.
    case 'A45700S':
      return { sun: paris(198, 9.5), haze: 0.85, strength: 1.2, sky: 1.05, environment: 1 }
    // An even light under the chestnuts in the middle of July.
    case 'A45698S':
      return { sun: paris(198, 13.5), haze: 0.9, strength: 1.1, sky: 1.05, environment: 1 }
    // A low sun from the right reaches the show window between the leaves.
    case 'A45652XS':
      return { sun: paris(182, 9.5), haze: 0.4, strength: 2, sky: 1, environment: 0.85 }
    // Morning sun along the river front of the Maison de Tous, through the chestnuts.
    case 'A47987S':
      return { sun: paris(262, 9.4), haze: 0.6, strength: 1.9, sky: 1, environment: 0.9 }
    // Midday sun through the chestnuts along the quay, and a bright sky behind the tall windows.
    case 'A47106S':
      return { sun: paris(267, 12.6), haze: 0.6, strength: 1.5, sky: 1.1, environment: 1 }
    // Late morning: its eaves draw a slanting shadow over the letters.
    case 'A47995':
      return { sun: paris(262, 11.2), haze: 0.6, strength: 1.8, sky: 1, environment: 0.9 }
    // Sun through the chestnuts on the river side of the town hall.
    case 'A47117S':
      return { sun: paris(269, 10.6), haze: 0.4, strength: 2.1, sky: 1, environment: 0.9 }
    case 'A47107':
      return { sun: paris(267, 12.2), haze: 0.6, strength: 1.6, sky: 1.1, environment: 1 }
    // A soft grey day at the end of October.
    case 'A47901SX':
      return { sun: paris(304, 12), haze: 1, strength: 0.8, sky: 0.92, environment: 0.84 }
    // Bright haze from the south-west on the front and the side door.
    case 'RP-F-2012-96-156':
    case 'A45542S':
      return { sun: paris(169, 14.6), haze: 0.95, strength: 0.95, sky: 2.5, environment: 2.3 }
    case 'CNAM-II-75':
    case 'A45634S':
      return { sun: paris(172, 15.2), haze: 0.55, strength: 2.9, sky: 1.05, environment: 1.0 }
    // Morning sun rakes the garden side from the south-east.
    case 'A45638S':
      return { sun: paris(182, 9.4), haze: 0.45, strength: 4.6, sky: 1.25, environment: 1.1 }
    case 'A45645S':
      return { sun: paris(172, 10.2), haze: 0.4, strength: 3.4, sky: 0.95, environment: 0.85 }
    // An early September afternoon: the pergola's shadow falls to the left.
    case 'A46206S':
      return { sun: paris(250, 14.8), haze: 0.55, strength: 3.2, sky: 1.05, environment: 1.0 }
    // A summer morning: the shadows of the people by the gate fall to the north-west.
    case 'RP-F-2012-96-155':
      return { sun: paris(180, 9.8), haze: 0.8, strength: 2.8, sky: 1, environment: 0.95 }
    // Hours read from the shadows. The report plates carry no date, so theirs
    // is a guess at late June.
    case 'A45494':
      return { sun: paris(169, 8.6), haze: 0.45, strength: 3.8, sky: 0.86, environment: 0.7 }
    case 'A45579S':
      return { sun: paris(173, 9), haze: 0.5, strength: 3.8, sky: 0.86, environment: 0.7 }
    // The statue's shadow on the grass points to 144 degrees round and 36 up.
    case 'A45505':
      return { sun: paris(169, 8.5), haze: 0.3, strength: 4, sky: 0.86, environment: 0.75 }
    // Pale morning. The trees throw their shadows west across the road.
    case 'A45582':
      return { sun: paris(173, 9.2), haze: 0.7, strength: 4.4, sky: 0.95, environment: 0.8 }
    case 'A47981S':
      return { sun: paris(262, 9.9), haze: 0.35, strength: 4.8, sky: 0.95, environment: 0.85 }
    case 'A46723S':
      return { sun: paris(258, 14.5), haze: 0.7, strength: 3, sky: 0.86, environment: 0.7 }
    case 'A45551':
      return { sun: paris(169, 10.8), haze: 0.92, strength: 1.8, sky: 0.86, environment: 0.7 }
    case 'A45506':
      return { sun: paris(169, 9.5), haze: 0.2, strength: 4.6, sky: 0.8, environment: 0.6 }
    case 'A46181X':
      return { sun: paris(245, 10), haze: 0.15, strength: 4.6, sky: 0.8, environment: 0.6 }
    // The left reveals of the shop windows are lit and the wall towards the
    // avenue is in shade, so the sun stands a little east of south.
    // The flower tubs throw short shadows due west, one and a half times as
    // long as the tubs are high.
    case 'A45591S':
      return { sun: paris(165, 7.7), haze: 0.12, strength: 3, sky: 0.86, environment: 0.75 }
    // The mast's shadow and the edge of the arcade's both run due west.
    case 'A45532S':
      return { sun: paris(169, 7.45), haze: 0.1, strength: 3.2, sky: 0.86, environment: 0.75 }
    case 'A45499S':
      return { sun: paris(170, 11.3), haze: 0.08, strength: 3, sky: 0.78, environment: 0.7 }
    case 'A45568S':
      return { sun: paris(173, 11.2), haze: 0.1, strength: 3.2, sky: 0.8, environment: 0.7 }
    // The whole floor of the court and the south wall shine under a white sky, with
    // hardly a shadow: a high veiled sun on the last day of August.
    case 'A46158S':
      return { sun: paris(243, 12.4), haze: 0.85, strength: 1.9, sky: 1.5, environment: 1.25 }
    case 'A46154':
      return { sun: paris(240, 11), haze: 0.6, strength: 3.2, sky: 0.86, environment: 0.7 }
    case 'A47175S':
      // The plate has no cast shadow at all, on a clouded October day. A higher
      // sun keeps the shadow of the court's south side off the gate.
      return { sun: paris(200, 12.4), haze: 0.97, strength: 1.6, sky: 0.86, environment: 0.7 }
    // The dome's shadow falls to the left as far as the plate shows it at 9.6 h
    // in mid-September. The museum's 30 November would put the plate in shade.
    case 'A47963':
      return { sun: paris(262, 9.6), haze: 0.45, strength: 4.6, sky: 0.86, environment: 0.7 }
    // The shadows of the porch posts, 111 degrees round and 30 up, are those of
    // the museum's own date, 31 August.
    case 'A46160':
      return { sun: paris(243, 8.4), haze: 0.5, strength: 5.2, sky: 1.5, environment: 1.2, bounce: 1.9 }
    // October, thin cloud: hardly a shadow on the paving.
    case 'A47177':
      return { sun: paris(280, 11), haze: 0.85, strength: 3, sky: 1.05, environment: 0.9 }
    // Against the light: the kerb's shadow falls towards us and to the left.
    case 'A47960S':
      return { sun: paris(270, 9.6), haze: 0.7, strength: 4.4, sky: 0.95, environment: 0.8 }
    // The hood's shadow gives the same sun in both plates: 124 degrees round and
    // 28 up, a morning late in September.
    case 'A47983':
    case 'A47965S':
      return { sun: paris(265, 8.8), haze: 0.5, strength: 4.2, sky: 0.86, environment: 0.7 }
    case 'A47092S':
      return { sun: paris(264, 9.6), haze: 0.5, strength: 4.2, sky: 0.86, environment: 0.7 }
    // The two avenue plates are so exposed that sunlit and shaded plaster are
    // both white, so the hour is chosen to graze the carving. A46211S has the
    // morning sun of its shadows, and A47973 the portal still in shade.
    case 'A46200':
      return { sun: paris(249, 13.2), haze: 0.6, strength: 3.6, sky: 0.95, environment: 0.8 }
    case 'A46211S':
      return { sun: paris(249, 9.8), haze: 0.62, strength: 4, sky: 0.86, environment: 0.7 }
    case 'A46213S':
      return { sun: paris(249, 13.3), haze: 0.6, strength: 3.6, sky: 0.95, environment: 0.8 }
    case 'A47973':
      return { sun: paris(262, 13.6), haze: 0.7, strength: 2.4, sky: 1.35, environment: 1.2, bounce: 9 }
    case 'A47970':
      return { sun: paris(262, 9), haze: 0.6, strength: 4.2, sky: 0.86, environment: 0.7 }
    case 'A45517S':
      return { sun: paris(169, 9.5), haze: 0.7, strength: 2.8, sky: 0.86, environment: 0.7 }
    case 'A46166S':
      return { sun: paris(245, 15), haze: 0.86, strength: 2.4, sky: 0.86, environment: 0.7, bounce: 4 }
    // The sun comes over the garden from the east, under the canopy, and lights
    // the west walk to about the foot of the paintings.
    case 'A46172S':
      return { sun: paris(245, 9.1), haze: 0.5, strength: 4.2, sky: 1.1, environment: 0.95, bounce: 5 }
    // Inside the hall most light comes off sunlit floors and walls. A strong sky
    // mirrored in the black oak turned it grey.
    // July: the sun comes through the glass roof onto the left pillar, the mural and the bench.
    case 'A45684S':
      return {
        sun: paris(189, 8.4),
        haze: 0.45,
        strength: 3.6,
        sky: 0.95,
        environment: 0.55,
        bounce: 1.8,
      }
    case 'A73293':
      return {
        sun: paris(id < 'A4716' ? 272 : 280, 13),
        haze: 0.7,
        strength: 2.6,
        sky: 0.95,
        environment: 0.55,
        bounce: 1.8,
      }
    // The painted walls under a covered sky. No plate shows a cast shadow.
    case 'A47127S':
    case 'A47131S':
    case 'A47165S':
    case 'A47169S':
    case 'A47170':
    case 'A47171':
    case 'A47172':
    case 'A47125S':
    case 'A73775XS':
    case 'GARVEST-1925':
      return {
        sun: paris(id < 'A4716' ? 272 : 280, 13),
        haze: 0.97,
        strength: 0.6,
        sky: 1.1,
        environment: 0.95,
        // Two plates show the whole court: the walls under the canopy are three quarters as
        // light as the pillar in the open. Lit as traced they came out at a third.
        bounce: id === 'A47125S' ? 8 : id === 'A73775XS' ? 4.5 : 1,
      }
    // Clearing after rain at the end of September: no shadows, and an even, bright east side.
    case 'A47098':
      return { sun: paris(267, 11), haze: 0.9, strength: 2, sky: 1.05, environment: 0.95 }
    // The same grey day under the canopy, lit from the bright court at its side.
    case 'A46179S':
      return {
        sun: paris(272, 13),
        haze: 0.97,
        strength: 0.6,
        sky: 1.1,
        environment: 0.95,
        bounce: 3,
      }
    case 'A47122S':
      // Soft morning sun: the pillar's east side, the band and the wall under the canopy are
      // all bright, and the wall is four fifths as light as the pillar.
      return { sun: paris(272, 9.6), haze: 0.85, strength: 2.6, sky: 0.95, environment: 0.8, bounce: 5 }
    // The shadow of the garden room on the hall gives a high sun, just past
    // noon in June. The entrance is in shade.
    case 'CNAM-II-4':
      return { sun: paris(172, 12.2), haze: 0.3, strength: 3.6, sky: 0.9, environment: 0.75 }
    // The west side is in full light and the north front in even shade.
    case 'CNAM-II-8':
      return { sun: paris(186, 15), haze: 0.5, strength: 3.2, sky: 1.1, environment: 0.95 }
    case 'CNAM-II-65':
      return { sun: paris(200, 12.5), haze: 0.8, strength: 2.9, sky: 0.98, environment: 0.95 }
    case 'A45626S':
      return { sun: paris(182, 9.6), haze: 0.4, strength: 3.6, sky: 0.9, environment: 0.7 }
    // Ti Breiz. An even grey day, a veiled one, a clear morning that lights the east
    // walls and leaves the road in shade, and an early afternoon.
    case 'A45689S':
      return { sun: paris(189, 13), haze: 0.95, strength: 1.3, sky: 1.05, environment: 0.95 }
    case 'A47993':
      return { sun: paris(258, 12.5), haze: 0.6, strength: 2.6, sky: 1, environment: 0.85 }
    case 'A45611S':
      return { sun: paris(182, 8.8), haze: 0.2, strength: 4.4, sky: 0.8, environment: 0.7 }
    // The outer pavilions by the river. In June the sun is still in the north-east and rakes the
    // north wall of the Greek house. September is veiled. The Danish door has the sun straight on.
    // The Yugoslav plate is a bright November day without shadows.
    case 'A45553':
      return { sun: paris(june18, 6.4), haze: 0.5, strength: 3.6, sky: 4, environment: 3.4, bounce: 2 }
    case 'A47119S':
      return { sun: paris(269, 14.6), haze: 0.95, strength: 1.9, sky: 1.2, environment: 1 }
    case 'CNAM-II-79':
      return { sun: paris(180, 8.6), haze: 0.15, strength: 4.4, sky: 0.9, environment: 0.75 }
    // The court of Austria on a clear afternoon. The west faces of the posts are bright.
    case 'CNAM-II-69':
      return { sun: paris(190, 15.2), haze: 0.15, strength: 4.4, sky: 0.9, environment: 0.75 }
    case 'CNAM-II-73':
      return { sun: paris(180, 7.2), haze: 0.2, strength: 4.4, sky: 0.85, environment: 0.7 }
    case 'A47916S':
      return { sun: paris(309, 12.2), haze: 0.9, strength: 2.2, sky: 1.15, environment: 0.95 }
    case 'CNAM-II-60':
      return { sun: paris(180, 14.6), haze: 0.4, strength: 3.4, sky: 0.9, environment: 0.75 }
    // The farm of Berry. In A45629 the sun stands high and rakes both fronts, late in the
    // morning. In the plate the door front is bright and the south front dull: earlier.
    case 'A45629':
      return { sun: paris(182, 9.9), haze: 0.3, strength: 3.8, sky: 0.85, environment: 0.7 }
    case 'CNAM-II-55':
      return { sun: paris(182, 10.6), haze: 0.3, strength: 4, sky: 0.86, environment: 0.7 }
    // Copenhagen's pavilions. South and east faces lit, the roof's shadow low on
    // the piers: a clear morning.
    case 'CNAM-II-74':
      return { sun: paris(151, 11.6), haze: 0.1, strength: 5, sky: 0.8, environment: 0.65 }
    // The west side is lit and the north side is not: an afternoon.
    case 'CNAM-II-42':
      return { sun: paris(172, 14.7), haze: 0.25, strength: 4.2, sky: 0.8, environment: 0.7 }
    case 'CNAM-II-51':
      return { sun: paris(200, 10.5), haze: 0.3, strength: 3.8, sky: 0.86, environment: 0.7 }
    // Even light on the avenue front, with hardly a shadow beside the pylons: hazy sun from behind.
    case 'CNAM-II-57':
      return { sun: paris(205, 16), haze: 0.7, strength: 3, sky: 1, environment: 0.85 }
    case 'CNAM-II-33':
      return { sun: paris(180, 11), haze: 0.8, strength: 2.4, sky: 0.86, environment: 0.7 }
    case 'CNAM-II-40':
      return { sun: paris(180, 11.5), haze: 0.35, strength: 4, sky: 0.86, environment: 0.7 }
    case 'CNAM-II-48':
      return { sun: paris(180, 8.8), haze: 0.45, strength: 3.8, sky: 0.86, environment: 0.7 }
    // Low autumn sun over the river. Each letter of the sign throws its shade
    // about 30 mm to the left and 12 mm down for 65 mm of depth.
    case 'CH-Simultane':
      return { sun: paris(285, 15.2), haze: 0.86, strength: 1.5, sky: 1.35, environment: 1.2 }
    // The cut edges of the letters are dark at the top and left, under a bright
    // even sky: a veiled morning sun from the south-east.
    case 'CNAM-XI-17':
      return { sun: paris(200, 9.6), haze: 0.86, strength: 1.9, sky: 1.7, environment: 1.4 }
    // The furs are lit from the avenue and nothing casts a shadow on the carpet:
    // the same veiled morning.
    case 'CNAM-XI-23':
      return { sun: paris(200, 9.6), haze: 0.86, strength: 1.9, sky: 1.7, environment: 1.4 }
    // The passage lies in open shade. The plate shows no cast shadow at all.
    case 'CNAM-XI-10':
      return { sun: paris(200, 11), haze: 0.93, strength: 1.2, sky: 1.75, environment: 1.5 }
    // The Cours Albert Ier. In A45446S a lamp throws its shadow on Indochina's
    // wall: the sun is 25 degrees high and almost due east. The other hours are
    // read from which walls are lit; only the museum's order of numbers dates them.
    case 'A45446S':
      return { sun: paris(190, 7), haze: 0.45, strength: 4.4, sky: 0.86, environment: 0.7 }
    case 'A45449':
      return { sun: paris(190, 8.4), haze: 0.4, strength: 4.2, sky: 0.86, environment: 0.7 }
    case 'A45444S':
      return { sun: paris(190, 9), haze: 0.4, strength: 3.8, sky: 0.86, environment: 0.7 }
    case 'A48004S':
      return { sun: paris(280, 9.4), haze: 0.72, strength: 3.2, sky: 0.86, environment: 0.7 }
    case 'A48001S':
      return { sun: paris(280, 13.6), haze: 0.78, strength: 2.6, sky: 0.95, environment: 0.8 }
    case 'A46139S':
      return { sun: paris(247, 15), haze: 0.7, strength: 2.8, sky: 0.95, environment: 0.8 }
    case 'A46203S':
      return { sun: paris(249, 14.5), haze: 0.5, strength: 3.8, sky: 0.86, environment: 0.7 }
    // The toy village and the gates near it. These hours and the next were read by drawing each
    // view with the sun at every hour of its day beside the plate (tools/light/hours.py).
    case 'A47058S':
      return { sun: paris(261, 10.5), haze: 0.85, strength: 2, sky: 0.95, environment: 0.81 }
    case 'A46722S':
      return { sun: paris(258, 9), haze: 0.7, strength: 2.8, sky: 0.88, environment: 0.74 }
    case 'A47114':
      return { sun: paris(269, 8.5), haze: 0.7, strength: 2.8, sky: 0.88, environment: 0.74 }
    case 'A73233X':
      return { sun: paris(328, 12.7), haze: 0.9, strength: 2, sky: 0.95, environment: 0.81 }
    case 'A48046S':
      return { sun: paris(328, 12.2), haze: 0.5, strength: 3.4, sky: 0.88, environment: 0.74 }
    case 'A45673S':
      return { sun: paris(189, 8.3), haze: 0.4, strength: 3.8, sky: 0.88, environment: 0.74 }
    case 'A45675S':
      return { sun: paris(189, 9), haze: 0.4, strength: 3.8, sky: 0.88, environment: 0.74 }
    case 'A47188S':
      return { sun: paris(285, 10), haze: 0.6, strength: 3.2, sky: 0.88, environment: 0.74 }
    case 'A47198S':
      return { sun: paris(287, 10), haze: 0.6, strength: 3.2, sky: 0.88, environment: 0.74 }
    case 'A47245S':
      return { sun: paris(289, 8.2), haze: 0.6, strength: 3.2, sky: 0.88, environment: 0.74 }
    case 'A47196S':
      return { sun: paris(287, 8.6), haze: 0.6, strength: 3.2, sky: 0.88, environment: 0.74 }
    case 'A47247':
      return { sun: paris(289, 11), haze: 0.85, strength: 2.2, sky: 0.95, environment: 0.81 }
    case 'A47224S':
      return { sun: paris(288, 9.5), haze: 0.5, strength: 3.4, sky: 0.88, environment: 0.74 }
    case 'A47186S':
      return { sun: paris(285, 11), haze: 0.8, strength: 2.4, sky: 0.95, environment: 0.81 }
    // The eaves of the greenhouse hall throw a narrow band on its west front.
    case 'A46205':
      return { sun: paris(250, 14.2), haze: 0.2, strength: 4.4, sky: 0.8, environment: 0.66 }
    // The carved west front is lit, the side toward the river is not.
    case 'A45405':
      return { sun: paris(157, 14.5), haze: 0.5, strength: 3.6, sky: 0.88, environment: 0.74 }
    // September: the arcade is lit from the south-east.
    case 'A48006S':
      return { sun: paris(260, 11), haze: 0.4, strength: 3.8, sky: 0.88, environment: 0.74 }
    // 24 September. The terrace shades the head of the door, and in the court the shadow runs across the arch.
    case 'A47100':
      return { sun: paris(267, 9.5), haze: 0.3, strength: 4, sky: 0.8, environment: 0.66 }
    case 'A47101S':
      return { sun: paris(267, 9.4), haze: 0.75, strength: 2.6, sky: 0.95, environment: 0.81 }
    // Inside the hall on 26 October. Light falls soft through both skylights and no patch of sun
    // lies on the pillars, so the sky was veiled.
    case 'A47660':
      return { sun: paris(299, 11), haze: 0.85, strength: 2.8, sky: 0.86, environment: 0.7 }
    // Shops on the bridge. The printed plates give no date, so midsummer is assumed.
    case 'CNAM-XI-26':
      return { sun: paris(200, 15), haze: 0.4, strength: 3.8, sky: 0.88, environment: 0.74 }
    case 'CNAM-XI-30':
      return { sun: paris(200, 13.2), haze: 0.4, strength: 3.8, sky: 0.88, environment: 0.74 }
    case 'CNAM-XI-21':
      return { sun: paris(200, 13.7), haze: 0.4, strength: 3.8, sky: 0.88, environment: 0.74 }
    case 'CNAM-XI-15':
      return { sun: paris(200, 9), haze: 0.3, strength: 4, sky: 0.8, environment: 0.66 }
    // Both under an even sky.
    case 'CNAM-Jourdain':
      return { sun: paris(200, 10), haze: 0.88, strength: 1.9, sky: 0.95, environment: 0.81 }
    case 'CNAM-III-9':
      return { sun: paris(200, 14), haze: 0.9, strength: 1.9, sky: 0.95, environment: 0.81 }
    // Cloud over the procession, and the light comes from the west.
    case '753':
      return { sun: paris(111, 15), haze: 0.8, strength: 2.4, sky: 0.95, environment: 0.81 }
    // The trees are still bare, and only the flutes facing east are a little lighter.
    case 'CNAM-III-5':
      return { sun: paris(110, 9), haze: 0.85, strength: 1.35, sky: 1, environment: 0.81 }
    // Both sides of the corner are lit, the door front at a slant.
    case 'CNAM-II-80':
      return { sun: paris(200, 10.3), haze: 0.35, strength: 4, sky: 0.88, environment: 0.74 }
    // Leaves cast their shadow across the middle of the clock tower.
    case 'CNAM-II-6':
      return { sun: paris(200, 8.6), haze: 0.15, strength: 4.6, sky: 0.8, environment: 0.66 }
    // 18 June, the morning of A45501S.
    case 'A45520S':
      // The plate is softly lit. Under a clearer sky the picture is far more beautiful.
      return { sun: paris(169, 8.7), haze: 0.25, strength: 4.2, sky: 0.8, environment: 0.68 }
    case 'A45547':
      return { sun: paris(169, 9.5), haze: 0.85, strength: 2.2, sky: 0.95, environment: 0.81 }
    // After a shower, the road still wet. The sun is out: it strikes the inside of the
    // arch, which faces south-east, and leaves the faces towards the road in shade.
    case 'A45583S':
      return { sun: paris(173, 9.4), haze: 0.5, strength: 3.6, sky: 0.9, environment: 0.76 }
    // No sun reaches the round room, and the path behind it is bright.
    case 'A45586':
      return { sun: paris(173, 13), haze: 0.6, strength: 3.2, sky: 0.88, environment: 0.74 }
    // Press pictures from the roofs, under broken cloud.
    case 'pc-esplanade-day':
      // The sun stands high in the south-east and lights the white south fronts, the
      // brightest thing on the plate. Lower and further east, they stood in brown shade.
      // The trees along the esplanade are the darkest thing on the plate. Thicker air turned
      // them olive and three times too bright.
      return { sun: paris(200, 10), haze: 0.12, strength: 4.8, sky: 0.62, environment: 0.52, smoke: 1.1 }
    case 'pc-gate-above':
      return { sun: paris(200, 10), haze: 0.85, strength: 2.4, sky: 0.95, environment: 0.81 }
    // 24 May 1925. In the vertical plate the shadows of the four towers fall due north on the plan.
    case 'A-145_0002':
      return { sun: paris(144, 11.9), haze: 0.1, strength: 4.8, sky: 0.8, environment: 0.66 }
    case 'A-144_0047':
      return { sun: paris(144, 11.9), haze: 0.1, strength: 4.8, sky: 0.8, environment: 0.66 }
    case 'A-144_0025':
      return { sun: paris(144, 11.9), haze: 0.1, strength: 4.8, sky: 0.8, environment: 0.66 }
    // 9 October 1925. The long shadows on the bridge square run to the north-east.
    case 'ign-D-117_0024':
    case 'ign-D-117_0035':
      return { sun: paris(282, 15.1), haze: 0.1, strength: 5.4, sky: 0.8, environment: 0.66 }
    default:
      // 21 June, half past nine in the morning by the clocks of 1925, an hour ahead of the
      // time here, the sun 43 degrees up in the east. Simon chose it on 24 December 2026.
      // Change bounceGrid.json with the strengths, and trace all light again.
      return { sun: paris(172, 8.5), haze: 0, strength: 4.9, sky: 0.6, environment: 0.62 }
  }
}
