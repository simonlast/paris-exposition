// For the plants in src/plants/coursBeds.ts.
export { concordeBays, concordeTubs } from './concorde.ts'
export { czechSite } from './plan.ts'
import { cutting } from '../../renderer/cutting.ts'
import { flowers, horticulture } from '../albert/horticulture.ts'
import { insulatedBeds, insulatedHouse } from '../albert/insulated.ts'
import { maghrebFrame, maghrebGreen, maghrebPavilion, maghrebTiles } from '../albert/maghreb.ts'
import { soukCourt } from '../albert/souks.ts'
import { asieFrame, asieFront, asiePavilion, asiePictures } from '../albert/asie.ts'
import { asie } from '../albert/asiePlan.ts'
import { colonialFrame, colonialGlass, colonialPavilion } from '../albert/colonial.ts'
import { court, courtFrame, courtGlazes } from '../albert/court.ts'
import { africaFrame, africaPavilion } from '../albert/africa.ts'
import { hallFrame } from '../albert/hallPlants.ts'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { thinsBy } from '../../renderer/joined.ts'
import { drawTogether } from '../../renderer/seeThrough.ts'
import { group, within } from '../../kit/kit.ts'
import type { Finishes } from '../../kit/streetMaterials.ts'
import { places, type Place } from '../../world/model.ts'
import { czechSite, forecourt, japanSite, size } from './plan.ts'
import { stillSheet, stillWater } from './pool.ts'
import { coursMaterials } from './materials.ts'
import { czechChairs, czechLawn, czechPavilion } from './czech.ts'
import { concordeGate } from './concorde.ts'
import { japanPavilion } from './japan.ts'
import {
  monaco,
  monacoChairs,
  monacoCurtains,
  monacoPavilion,
  monacoRoofGlass,
  sgraffiti,
} from './monaco.ts'
import { monacoGarden } from './monacoGarden.ts'
import { monacoPool } from './monacoPlan.ts'
import { hallPaintings, polandFlag, polandPavilion, walkPaintings } from './poland.ts'
import { polandGarden } from './polandGarden.ts'
import { dutchPavilion } from './netherlands.ts'
import { dutchGarden, dutchLawn } from './netherlandsGarden.ts'
import { dutchHall, dutchWindows } from './netherlandsHall.ts'
import { holland } from './netherlandsPlan.ts'
import { provencePavilion } from './provence.ts'
import { provenceGarden } from './provenceGarden.ts'
import { provencePictures } from './provenceHearth.ts'
import { provence } from './provencePlan.ts'
import { reimsLibrary } from './reims.ts'
import { alpesGarden, alpesPavilion } from './alpes.ts'
import { alpes } from './alpesPlan.ts'
import { eleganceGarden, eleganceLeaves, elegancePavilion } from './elegance.ts'
import { elegance } from './elegancePlan.ts'
import { closGarden, closNormand, ringuetGarden, ringuetPavilion } from './north.ts'
import { clos, ringuet } from './northPlan.ts'
import { limogesGarden, limogesPavilion } from './limoges.ts'
import { limoges } from './limogesPlan.ts'
import { francheHouse } from './franche.ts'
import { francheGarden } from './francheGarden.ts'
import { franche } from './franchePlan.ts'
import { sweden, swedenPavilion } from './sweden.ts'
import { swedenGrounds } from './swedenGrounds.ts'
import { alsace, alsaceGarden } from '../outer/alsace.ts'
import { transformer } from '../outer/transformer.ts'
import { ussr } from '../outer/ussr.ts'
import { quayParapet } from '../albert/quayParapet.ts'
import { espagne, espagneFlag, espagneMosaics } from '../outer/espagne.ts'
import { autriche, autricheFlag, autricheRoof } from '../outer/autriche.ts'
import { autrichePaperSky, autricheShow, autricheShowWares } from '../outer/autricheShow.ts'
import { autricheHall, autricheReception, autricheVelum, autricheWares } from '../outer/autricheHall.ts'
import { japonRestaurant } from '../outer/japonRestaurant.ts'
import { danemark } from '../outer/danemark.ts'
import { morance, moranceGarden } from '../outer/morance.ts'
import { homeDuJour, homeGlass, homePlants } from '../outer/homeDuJour.ts'
import { oratoire, oratoirePlants } from '../outer/oratoire.ts'
import { reimsMausoleum, reimsPlants } from '../outer/reims.ts'
import { asturienne, asturiennePlants, asturienneWater } from '../outer/asturienne.ts'
import { valleyForm, valleyPlants, valleyWater } from '../outer/valley.ts'
import { moser, moserGarden, moserWater } from '../outer/moser.ts'
import { ploquin, ploquinGarden } from '../outer/ploquin.ts'
import { poolLevel, rouxSpitz, rouxSpitzGarden } from '../outer/rouxSpitz.ts'
import { bernheim, maisonArtistes } from '../outer/bernheim.ts'
import { quayLine } from '../outer/quayLine.ts'
import { ville, villeGarden } from '../outer/ville.ts'
import { wineKiosks } from '../outer/vin.ts'
import { saintPons, saintPonsMarble, saintPonsPlants } from '../outer/saintPons.ts'
import { villeMarble, villeMarbleGarden } from '../outer/villeMarble.ts'
import { suisse } from '../outer/suisse.ts'
import { turquie, turquieFlag } from '../outer/turquie.ts'
import { grece, greceGarden } from '../outer/grece.ts'
import { yougoslavie, yougoslavieGarden } from '../outer/yougoslavie.ts'
import { espagneGarden } from '../outer/espagneGarden.ts'
import { roseraie, roseraieGarden } from '../outer/roseraie.ts'
import { commissariat } from '../outer/commissariat.ts'
import { commissariatGarden, commissariatKerbs } from '../outer/commissariatGarden.ts'
import { commissariatSalon } from '../outer/commissariatSalon.ts'
import { central } from '../outer/central.ts'
import { postes } from '../outer/postes.ts'
import { postesHall } from '../outer/postesHall.ts'
import { club } from '../outer/club.ts'
import { clubGarden } from '../outer/clubGarden.ts'
import { cardeHouse } from '../albert/carde.ts'
import { cres } from '../outer/cres.ts'
import { ecureuil } from '../outer/ecureuil.ts'
import { offices } from '../outer/offices.ts'
import { coaster } from '../outer/coaster.ts'
import { amusementPark } from '../outer/park.ts'
import { parkDeck, parkStrut } from '../outer/parkDeck.ts'
import {
  parkBay,
  parkCarving,
  parkGate,
  parkLace,
  parkNiche,
  parkPost,
  parkShops,
  parkTower,
  parkTowerCarving,
} from '../outer/parkFront.ts'
import { quaiWall } from '../outer/quaiWall.ts'
import { parkHall } from '../outer/parkHall.ts'
import { presse } from '../outer/presse.ts'
import { mairie, mairieInside } from '../albert/mairie.ts'
import { pharmacie } from '../albert/pharmacie.ts'
import { pharmacieGarden } from '../albert/pharmacieHouse.ts'
import { pharmacieInside } from '../albert/pharmacieRooms.ts'
import { poissonnerie, poissonnerieInside } from '../albert/poissonnerie.ts'
import { bourgeois } from '../albert/bourgeois.ts'
import { bourgeoisGarden } from '../albert/bourgeoisGarden.ts'
import { bourgeoisInside } from '../albert/bourgeoisHall.ts'
import { auberge, aubergeInside } from '../albert/auberge.ts'
import { aubergeGarden } from '../albert/aubergeGarden.ts'
import { boulangerie } from '../albert/boulangerie.ts'
import { boulangerieGarden } from '../albert/boulangerieGarden.ts'
import { marbrier } from '../albert/marbrier.ts'
import { sanitaire } from '../albert/sanitaire.ts'
import { cimetiere } from '../albert/cimetiere.ts'
import { cimetiereGarden } from '../albert/cimetiereGarden.ts'
import { ecole, ecoleInside } from '../albert/ecole.ts'
import { ecoleGarden } from '../albert/ecoleGarden.ts'
import { riverGarden } from '../albert/riverGarden.ts'
import { tisserand } from '../albert/tisserand.ts'
import { tisserandInside } from '../albert/tisserandHall.ts'
import { bazar } from '../albert/bazar.ts'
import { bazarGarden } from '../albert/bazarGarden.ts'
import { sabotier } from '../albert/sabotier.ts'
import { sabotierGarden, sabotierPrints } from '../albert/sabotierGoods.ts'
import { tous } from '../albert/tous.ts'
import { tousGarden } from '../albert/tousGarden.ts'
import { tousInside } from '../albert/tousRooms.ts'
import { eglise, egliseInside } from '../albert/eglise.ts'
import { egliseArt } from '../albert/egliseArt.ts'
import { egliseGarden } from '../albert/egliseYard.ts'
import { restaurantBoxes, villageRestaurant } from '../albert/restaurant.ts'
import { berryFarm } from '../outer/berry.ts'
import { berryGarden } from '../outer/berryCourt.ts'
import { bretonHouse } from '../outer/bretagne.ts'
import { bretonGarden } from '../outer/bretagneGarden.ts'
import { artAlsace, artAlsaceGarden } from '../outer/artAlsace.ts'
import { espritGrounds } from '../outer/espritGarden.ts'
import {
  courtArch,
  petitCourtFrame,
  courtFront,
  courtGarden,
  courtLawns,
  courtPair,
  courtRing,
  petitCourt,
} from '../petit/court.ts'
import { petitFront } from '../petit/front.ts'
import { bargeQuay } from '../river/bargeQuay.ts'
import { bankFrame, posterFence, posterFrame, posterPaper } from '../river/posterFence.ts'
import { site as petitSite } from '../petit/plan.ts'
import { petitBack, petitCorner, petitRound, petitSide } from '../petit/sides.ts'
import { espritCurtains, espritNouveau } from '../outer/espritNouveau.ts'
import { halteLawn, halteRelais } from '../outer/halteRelais.ts'
import { orsayCanvas, porteOrsay } from '../outer/porteOrsay.ts'
import { tourism } from '../outer/tourism.ts'
import { britishRidge, britishBody, britishLawn } from '../britain/body.ts'
import { britishRooms, britishTent } from '../britain/rooms.ts'
import { britishFrame } from '../britain/metal.ts'
import { outerFrames } from '../outer/frames.ts'
import { porteAlbert } from '../gates/albert.ts'
import {
  bills,
  fabertLamps,
  fence,
  fenceNails,
  fenceStretch,
  metroEntrance,
  stretchNailing,
  tall as tallLamp,
} from '../gates/fence.ts'
import { copies, fenceRuns, nailForms, nailReach, stretch, type FenceRun } from '../gates/fencePlan.ts'
import { palaceWall } from '../gates/gardenWall.ts'
import { porteMaubourg } from '../gates/maubourg.ts'
import { porteVictor } from '../gates/victor.ts'
import { greatLamp, thinPost, lampForm, lampRows } from '../gates/streetLamps.ts'
import { gateFrames, streetFrames, type Gate, type Street } from '../gates/frames.ts'
import { porteConstantine } from '../gates/constantine.ts'
import { patioMosaic, patioPools, porteDominiqueConstantine } from '../gates/dominiqueConstantine.ts'
import { dominiquePaper, porteDominiqueFabert } from '../gates/dominiqueFabert.ts'
import { porteFabert } from '../gates/fabert.ts'
import { porteGrenelle } from '../gates/grenelle.ts'
import {
  archFrames,
  archPapers,
  goodsReach,
  jouetForms,
  jouetFrames,
  lawnBlades,
  pictures,
  villageFrame,
} from '../jouet/index.ts'
import { Form, type Finish } from './form.ts'

const rad = Math.PI / 180
const find = (ref: string) => places.find((p) => p.ref === ref)!
// Plan position of a point in a pavilion's own frame.
export function site(p: Place, x: number, z: number, bearing: number) {
  const m = new T.Matrix4().makeRotationY(-p.rot * rad).setPosition(p.x, 0, p.z)
  return m.multiply(new T.Matrix4().makeRotationY(-bearing * rad).setPosition(x, 0, z))
}
export function coursFrames() {
  const pl = find('66')
  const poland = site(pl, -pl.w / 2, 0, 90).multiply(
    new T.Matrix4().makeScale(size.poland, size.poland, size.poland),
  )
  // One basin lies between the two façades, so both share a single axis. The
  // distance between them comes from the urn, tubs and basin seen from each end.
  const smaller = size.sweden / size.poland
  const swedish = poland
    .clone()
    .multiply(
      new T.Matrix4()
        .makeRotationY(Math.PI)
        .setPosition(forecourt.shift, sweden.landing * smaller, forecourt.gap),
    )
    .multiply(new T.Matrix4().makeScale(smaller, smaller, smaller))
  // Monaco turns its three doors to the avenue. A45403 is lit from behind,
  // as a north front is in the middle of the day.
  const mo = find('64')
  const cz = find('68')
  const nl = find('67')
  // The Belgian tower closes the view in A46150S. Sliding the fitted house
  // along that sight line until the tower lines up puts it here.
  const house = new T.Matrix4().makeRotationY(5.71 * rad).setPosition(japanSite.x, 0, japanSite.z)
  const gate = places.find((p) => p.kind === 'gate')!
  const provencal = new T.Matrix4()
    .makeRotationY(5.71 * rad)
    .setPosition(provence.site.x, 0, provence.site.z)
  const shelf = provence.library
  const reims = provencal
    .clone()
    .multiply(new T.Matrix4().makeRotationY(-shelf.turn).setPosition(shelf.x, 0, shelf.z))
    .multiply(new T.Matrix4().makeScale(shelf.scale, shelf.scale, shelf.scale))
    .multiply(new T.Matrix4().makeTranslation(shelf.half, 0, 0))
  return {
    gate: site(gate, 0, 0, -90),
    czech: site(cz, czechSite.prow, 0, -90),
    japan: house,
    poland,
    netherlands: site(nl, nl.w / 2 - holland.east, 0, 90),
    provence: provencal,
    reims,
    franche: new T.Matrix4()
      .makeRotationY(franche.turn * rad)
      .setPosition(franche.site.x, 0, franche.site.z),
    alpes: new T.Matrix4().makeRotationY(alpes.turn * rad).setPosition(alpes.site.x, 0, alpes.site.z),
    limoges: new T.Matrix4()
      .makeRotationY(limoges.turn * rad)
      .setPosition(limoges.site.x, 0, limoges.site.z),
    elegance: new T.Matrix4()
      .makeRotationY(elegance.turn * rad)
      .setPosition(elegance.site.x, 0, elegance.site.z),
    ringuet: new T.Matrix4()
      .makeRotationY(ringuet.turn * rad)
      .setPosition(ringuet.site.x, 0, ringuet.site.z),
    clos: new T.Matrix4().makeRotationY(clos.turn * rad).setPosition(clos.site.x, 0, clos.site.z),
    sweden: swedish,
    monaco: site(mo, 0, -monaco.depth / 2, 180),
  }
}
// Leaves shrink below a pixel with distance. Draw a falling share of them
// over their dark cores. Raise `near` for denser planting further away.
export const planting = { near: 45, least: 0.12 }
function thin(mesh: T.Mesh) {
  const total = mesh.geometry.index!.count / 3
  const centre = new T.Vector3()
  const kept = (distance: number) =>
    Math.min(1, Math.max(planting.least, planting.near / Math.max(1, distance)))
  thinsBy(mesh, kept)
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    centre.copy(mesh.geometry.boundingSphere!.center).applyMatrix4(mesh.matrixWorld)
    const share = kept(centre.distanceTo(camera.position))
    mesh.geometry.setDrawRange(0, 3 * Math.ceil(total * share))
  }
}
// Each building as finished castings. The workshop may cast them ahead of time.
export const coursForms = {
  Poland: () => polandPavilion(),
  Sweden: () => swedenPavilion(new Form(65)),
  'Concorde gate': () => concordeGate(),
  Czechoslovakia: () => czechPavilion(),
  Netherlands: () => dutchPavilion(),
  'Netherlands inside': () => dutchHall(),
  Provence: () => provencePavilion(),
  'Library of Reims': () => reimsLibrary(),
  'Franche-Comté': () => francheHouse(),
  'Alpes-Maritimes': () => alpesPavilion(),
  Limoges: () => limogesPavilion(),
  Élégance: () => elegancePavilion(),
  'Élégance leaves': () => eleganceLeaves(),
  Ringuet: () => ringuetPavilion(),
  'Clos-Normand': () => closNormand(),
  Japan: () => japanPavilion(),
  Monaco: () => monacoPavilion(),
  'Monaco curtains': () => monacoCurtains(),
  'Monaco roof glass': () => monacoRoofGlass(),
  'Monaco roof light': () => monacoRoofGlass(true),
  'Monaco garden': () => monacoGarden(),
  // The outer grounds, see src/places/outer.
  "L'Esprit Nouveau": () => espritNouveau(),
  "L'Esprit Nouveau curtains": () => espritCurtains(),
  'Halte-relais': () => halteRelais(),
  "Porte d'Orsay": () => porteOrsay(),
  'Poiret fence': posterFence,
  'Barge quay': bargeQuay,
  // Beyond the main gate, see src/places/petit.
  'Petit Palais front': petitFront,
  'Petit Palais side': petitSide,
  'Petit Palais drum': petitCorner,
  'Petit Palais back': petitBack,
  'Petit Palais ring': courtRing,
  'Petit Palais columns': courtPair,
  'Petit Palais entrance': courtArch,
  'Petit Palais court front': courtFront,
  'Petit Palais garden': courtGarden,
  // The street gates of the esplanade, see src/places/gates.
  'Porte Université-Constantine': () => porteConstantine(),
  'Porte Université-Fabert': () => porteFabert(),
  'Porte Saint-Dominique-Fabert': porteDominiqueFabert,
  'Porte Saint-Dominique-Constantine': porteDominiqueConstantine,
  'Porte Grenelle-Fabert': () => porteGrenelle(91),
  'Porte Grenelle-Constantine': () => porteGrenelle(92),
  'Porte de Latour-Maubourg': () => porteMaubourg(93),
  'Porte Victor-Emmanuel III': () => porteVictor(94),
  'Porte Albert Ier': porteAlbert,
  // The Cours Albert Ier, see src/places/albert.
  Horticulture: horticulture,
  Asie: asiePavilion,
  Colonial: colonialPavilion,
  'Flower court': court,
  Afrique: africaPavilion,
  Maghreb: maghrebPavilion,
  'Maghreb green': maghrebGreen,
  Souks: soukCourt,
  'Maison isotherme': insulatedHouse,
  'Fence stretch': fenceStretch,
  'Garden wall': palaceWall,
  'Nails stretch': stretchNailing,
  'Métro Invalides': metroEntrance,
  'Lamps Fabert': fabertLamps,
  'Street lamp': lampForm(1),
  'Tall street lamp': lampForm(tallLamp),
  'Great lamp': greatLamp,
  'Thin post': thinPost,
  // The Village du jouet, see src/places/jouet.
  ...jouetForms,
  ...(Object.fromEntries(fenceRuns.map((k) => [k, () => fence(k)])) as Record<FenceRun, () => Form>),
  ...(Object.fromEntries(
    nailForms.map(({ name, run, piece }) => [name, () => fenceNails(run, piece)]),
  ) as Record<`Nails ${string}`, () => Form>),
  Tourisme: () => tourism(),
  "Maison d'Alsace": () => alsace(),
  "L'Art en Alsace": () => artAlsace(),
  Bretagne: () => bretonHouse(),
  Berry: () => berryFarm(),
  URSS: () => ussr(),
  Espagne: () => espagne(),
  Roseraie: () => roseraie(),
  Commissariat: () => commissariat(),
  'Commissariat salon': () => commissariatSalon(),
  'Commissariat garden': () => commissariatKerbs(),
  Postes: () => postes(),
  'Postes hall': () => postesHall(),
  'Central téléphonique': () => central(),
  Pharmacie: () => pharmacie(),
  'Pharmacie inside': () => pharmacieInside(),
  Poissonnerie: () => poissonnerie(),
  'Poissonnerie inside': () => poissonnerieInside(),
  Sabotier: () => sabotier(),
  Bazar: () => bazar(),
  Bourgeois: () => bourgeois(),
  'Bourgeois inside': () => bourgeoisInside(),
  Tisserand: () => tisserand(),
  'Tisserand inside': () => tisserandInside(),
  Auberge: () => auberge(),
  'Auberge inside': () => aubergeInside(),
  Boulangerie: () => boulangerie(),
  Cimetiere: () => cimetiere(),
  Marbrier: () => marbrier(),
  Sanitaire: () => sanitaire(),
  Ecole: () => ecole(),
  'Ecole inside': () => ecoleInside(),
  Tous: () => tous(),
  'Tous inside': () => tousInside(),
  Club: () => club(),
  Mairie: () => mairie(),
  'Mairie inside': () => mairieInside(),
  Eglise: () => eglise(),
  'Eglise inside': () => egliseInside(),
  Autriche: () => autriche(),
  'Autriche hall': () => autricheHall(),
  'Autriche roof': () => autricheRoof(),
  'Autriche velum': () => autricheVelum(),
  'Autriche show': () => autricheShow(),
  'Autriche show wares': () => autricheShowWares(),
  'Autriche paper sky': () => autrichePaperSky(),
  'Autriche wares': () => autricheWares(),
  'Autriche reception': () => autricheReception(),
  'Restaurant japonais': () => japonRestaurant(),
  Danemark: () => danemark(),
  Morancé: () => morance(),
  Moser: () => moser(),
  'Home du Jour': () => homeDuJour(),
  'Vallée suisse': () => valleyForm(),
  Oratoire: () => oratoire(),
  Asturienne: () => asturienne(),
  Mausolée: () => reimsMausoleum(),
  Ploquin: () => ploquin(),
  'Roux-Spitz': () => rouxSpitz(),
  'Ville de Paris': () => ville(),
  'Ville de Paris garden': () => villeMarble(),
  'Ville de Paris marble': () => saintPons(),
  'Ville de Paris wine': () => wineKiosks(),
  Suisse: () => suisse(),
  Turquie: () => turquie(),
  Grèce: () => grece(),
  Yougoslavie: () => yougoslavie(),
  Transformer: () => transformer(),
  'Lower quay': () => quayParapet('IX'),
  'Low quay by the souks': () => quayParapet('XI'),
  'Maison Carde': () => cardeHouse(),
  'Restaurant du village': () => villageRestaurant(),
  Crès: () => cres(),
  'Restaurant de la Presse': () => presse(),
  'Station offices': () => offices(),
  "Wall on the quai d'Orsay": () => quaiWall(),
  Écureuil: () => ecureuil(),
  'Hall of the park': () => parkHall(),
  'Quay line': () => quayLine(),
  'Bernheim-Jeune': () => bernheim(),
  'Maison des Artistes': () => maisonArtistes(),
  'Park bay': () => parkBay(),
  'Park bay far': () => parkBay(0, false),
  'Park bay 2': () => parkBay(1),
  'Park bay 2 far': () => parkBay(1, false),
  'Park bay 3': () => parkBay(2),
  'Park bay 3 far': () => parkBay(2, false),
  'Park carving': () => parkCarving(true),
  'Park carving far': () => parkCarving(false),
  'Park niche': () => parkNiche(false),
  'Park niche far': () => parkNiche(false, 0, false),
  'Park niche 2': () => parkNiche(false, 1),
  'Park niche 2 far': () => parkNiche(false, 1, false),
  'Park high niche': () => parkNiche(true),
  'Park tower': () => parkTower(),
  'Park tower far': () => parkTower(false),
  'Park tower carving': () => parkTowerCarving(true),
  'Park tower carving far': () => parkTowerCarving(false),
  'Park post': () => parkPost(),
  'Park lace': () => parkLace(true),
  'Park lace far': () => parkLace(false),
  'Park strut': () => parkStrut(true, true),
  'Park strut far': () => parkStrut(true, false),
  'Park far strut': () => parkStrut(false, true),
  'Park far strut far': () => parkStrut(false, false),
  'Park shops': () => parkShops(),
  'Park deck': () => parkDeck(),
  'Park gate': () => parkGate(),
  Coaster: () => coaster(),
  Britain: () => britishBody(),
  'Britain inside': () => britishRooms(),
  'Britain tent': () => britishTent(),
  'Britain ridge': () => britishRidge(),
}
export type CoursForm = keyof typeof coursForms
export type Casting = { finish: Finish; geometry: T.BufferGeometry; matrix: T.Matrix4 }
export function castForm(name: CoursForm): Casting[] {
  const form = coursForms[name]()
  return [...form.parts.keys()].map((finish) => {
    const { geometry, matrix } = form.geometry(finish)
    return { finish, geometry, matrix }
  })
}
// Among the wares stand shelves and panels of up to ten metres, which everybody would see come.
// In pieces they cost little from afar, so they stay. The rest is cups, glasses and leaves.
const waresReach = (finish: Finish) =>
  !cutting ? 26 : ['wood', 'plaster', 'cloth', 'stucco'].includes(finish) ? 0 : 80
const nailNames = new Set<string>(nailForms.map(({ name }) => name))
const cast = new Map<CoursForm, Casting[]>()
export const keepCastings = (name: CoursForm, castings: Casting[]) => cast.set(name, castings)

// Panes that let the day into a room behind them. The trace of the light takes the others for walls.
const panes: Partial<Record<CoursForm, string[]>> = {
  // Strips under the eaves and the lantern, and the stamped slabs of the front.
  Netherlands: ['glass', 'tile'],
  // The outer panes of the choir and the chapels. Those one sees inside are white glass.
  Eglise: ['glass'],
}

export function* coursLaReine(scene: T.Scene, finishes: Finishes) {
  const materials = coursMaterials(finishes)
  yield
  const frames = coursFrames()
  // Glass and white cloth under a ribbed roof: about a third of the daylight above comes through,
  // so from below the ceiling itself is the brightest thing in the room, as photographed.
  const dayCloth = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    emissive: 0xfff6e8,
    emissiveIntensity: 0.55,
    side: T.DoubleSide,
  })
  const dayLit = new Set<CoursForm>(['Autriche velum', 'Autriche paper sky', 'Monaco roof light'])
  const add = (name: CoursForm, frame: T.Matrix4) => {
    for (const { finish, geometry, matrix } of cast.get(name) ?? castForm(name)) {
      const mesh = new T.Mesh(geometry, dayLit.has(name) ? dayCloth : materials[finish])
      mesh.name = name + ' · ' + finish
      mesh.applyMatrix4(matrix.clone().premultiply(frame))
      mesh.castShadow = finish !== 'lattice' && finish !== 'pane' && finish !== 'glass'
      // The lantern's own bars and roofs would blot the glass with shadow. In
      // the photographs a facet turned to the sun is evenly bright.
      mesh.receiveShadow = finish !== 'lattice'
      // Thin cotton under the roof lights and in the great window. The day
      // shines through it.
      if (
        name === 'Britain tent' ||
        name === 'Autriche velum' ||
        name === 'Autriche paper sky' ||
        name === 'Monaco roof light' ||
        name === 'Monaco curtains' ||
        name === "L'Esprit Nouveau curtains"
      ) {
        mesh.castShadow = false
        mesh.userData.sheer = true
      }
      // Roofs of ribbed glass keep the sun off the floor but let the day in.
      if (name === 'Britain ridge' || name === 'Autriche roof' || name === 'Monaco roof glass')
        mesh.userData.sheer = true
      if (panes[name]?.includes(finish)) mesh.userData.sheer = true
      if (finish === 'leaf') thin(mesh)
      mesh.userData.shopGlass = finish === 'pane'
      const reach =
        goodsReach[name] ??
        (name === 'Élégance leaves' ? 24 : undefined) ??
        (name === 'Autriche wares' || name === 'Autriche show wares' ? waresReach(finish) : undefined) ??
        (nailNames.has(name) ? nailReach : 0)
      if (!reach) {
        if (finish === 'pane') drawTogether(mesh)
        scene.add(mesh)
        continue
      }
      const lod = new T.LOD()
      lod.applyMatrix4(mesh.matrix)
      mesh.position.set(0, 0, 0)
      mesh.quaternion.identity()
      mesh.scale.set(1, 1, 1)
      lod.addLevel(mesh, 0).addLevel(new T.Object3D(), reach, 0.05)
      scene.add(lod)
    }
  }
  add('Poland', frames.poland)
  within(frames.poland, hallPaintings)
  within(frames.poland, walkPaintings)
  add('Sweden', frames.sweden)
  add('Concorde gate', frames.gate)
  add('Czechoslovakia', frames.czech)
  yield
  add('Netherlands', frames.netherlands)
  add('Netherlands inside', frames.netherlands)
  within(frames.netherlands, dutchWindows)
  within(frames.netherlands, dutchGarden)
  within(frames.netherlands, dutchLawn)
  add('Provence', frames.provence)
  yield
  add('Library of Reims', frames.reims)
  add('Franche-Comté', frames.franche)
  within(frames.franche, francheGarden)
  add('Alpes-Maritimes', frames.alpes)
  within(frames.alpes, alpesGarden)
  add('Limoges', frames.limoges)
  yield
  within(frames.limoges, limogesGarden)
  add('Élégance', frames.elegance)
  add('Élégance leaves', frames.elegance)
  within(frames.elegance, eleganceGarden)
  add('Ringuet', frames.ringuet)
  within(frames.ringuet, ringuetGarden)
  yield
  add('Clos-Normand', frames.clos)
  within(frames.clos, closGarden)
  within(frames.provence, provencePictures)
  within(frames.provence, provenceGarden)
  add('Japan', frames.japan)
  add('Monaco', frames.monaco)
  yield
  add('Monaco curtains', frames.monaco)
  add('Monaco roof glass', frames.monaco)
  add('Monaco roof light', frames.monaco)
  add('Monaco garden', frames.monaco)
  within(frames.monaco, sgraffiti)
  within(frames.monaco, monacoChairs)
  yield
  within(outerFrames["Porte d'Orsay"](), orsayCanvas)
  within(outerFrames["L'Esprit Nouveau"](), espritGrounds)
  for (const frame of archFrames) within(frame(), archPapers)
  within(villageFrame(), pictures)
  within(villageFrame(), lawnBlades)
  within(frames.sweden, swedenGrounds)
  within(frames.czech, czechLawn)
  yield
  within(frames.czech, czechChairs)
  for (const [name, frame] of Object.entries(outerFrames)) add(name as CoursForm, frame())
  add("L'Esprit Nouveau curtains", outerFrames["L'Esprit Nouveau"]())
  add(
    'Petit Palais front',
    new T.Matrix4().makeRotationY(-petitSite.bearing * rad).setPosition(petitSite.x, 0, petitSite.z),
  )
  add('Poiret fence', posterFrame())
  add('Barge quay', bankFrame())
  add('Garden wall', new T.Matrix4())
  within(posterFrame(), posterPaper)
  for (const place of petitCourt) add(place.name, petitCourtFrame(place))
  within(petitCourtFrame(petitCourt[0]), courtLawns)
  yield
  for (const { name, x, z, turn } of petitRound)
    add(name, new T.Matrix4().makeRotationY(turn * rad).setPosition(x, 0, z))
  for (const name of [
    'Autriche roof',
    'Autriche hall',
    'Autriche velum',
    'Autriche wares',
    'Autriche reception',
    'Autriche show',
    'Autriche show wares',
    'Autriche paper sky',
  ] as const)
    add(name, outerFrames.Autriche())
  for (const name of ['Britain', 'Britain inside', 'Britain tent', 'Britain ridge'] as const)
    add(name, britishFrame())
  within(outerFrames['Halte-relais'](), halteLawn)
  within(gateFrames['Porte Saint-Dominique-Fabert'](), dominiquePaper)
  within(gateFrames['Porte Saint-Dominique-Constantine'](), patioMosaic)
  add('Horticulture', hallFrame())
  add('Afrique', africaFrame())
  add('Asie', asieFrame())
  yield
  within(asieFrame(), asiePictures)
  within(
    asieFrame().multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(asie.front, 0, 0)),
    asieFront,
  )
  add('Colonial', colonialFrame())
  within(colonialFrame(), colonialGlass)
  add('Flower court', courtFrame())
  within(courtFrame(), courtGlazes)
  add('Maghreb', maghrebFrame())
  yield
  add('Maghreb green', maghrebFrame())
  add('Souks', maghrebFrame())
  add('Maison isotherme', maghrebFrame())
  add('Low quay by the souks', maghrebFrame())
  within(maghrebFrame(), insulatedBeds)
  within(outerFrames['Restaurant du village'](), restaurantBoxes)
  yield
  within(maghrebFrame(), maghrebTiles)
  within(hallFrame(), () => group(0, 0, 0, 90, flowers))
  for (const [name, frame] of Object.entries(gateFrames)) add(name as Gate, frame())
  for (const [name, frame] of Object.entries(streetFrames)) add(name as Street, frame())
  amusementPark(scene, (name) => cast.get(name) ?? castForm(name), materials)
  lampRows(scene, (name) => cast.get(name) ?? castForm(name), materials)
  // The far banks share one stretch of boards.
  for (const name of ['Fence stretch', 'Nails stretch'] as const)
    for (const { finish, geometry, matrix } of cast.get(name) ?? castForm(name))
      copies.forEach(({ x, z, bearing, scale }, i) => {
        const mesh = new T.Mesh(geometry, materials[finish])
        mesh.name = `${name} ${i} · ${finish}`
        mesh.castShadow = mesh.receiveShadow = name === 'Fence stretch'
        const at = new T.Matrix4()
          .makeRotationY((-bearing * Math.PI) / 180)
          .setPosition(x, 0, z)
          .scale(new T.Vector3(scale, 1, 1))
          .multiply(matrix)
        if (name === 'Fence stretch') {
          mesh.applyMatrix4(at)
          scene.add(mesh)
          return
        }
        const lod = new T.LOD()
        lod.applyMatrix4(at)
        lod.addLevel(mesh, 0).addLevel(new T.Object3D(), stretch / 2 + 10, 0.05)
        scene.add(lod)
      })
  for (const { name, run } of nailForms) add(name as CoursForm, streetFrames[run]())
  for (const [name, frame] of Object.entries(jouetFrames)) add(name as CoursForm, frame())
  const { x, z, hang } = bills()
  within(
    streetFrames['Fence Fabert middle']().multiply(
      new T.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, 0, z),
    ),
    hang,
  )
  within(britishFrame(), britishLawn)
  within(outerFrames["Maison d'Alsace"](), alsaceGarden)
  within(outerFrames["L'Art en Alsace"](), artAlsaceGarden)
  within(outerFrames.Bretagne(), bretonGarden)
  yield
  within(outerFrames.Berry(), berryGarden)
  within(outerFrames.Espagne(), espagneGarden)
  within(outerFrames.Espagne(), espagneMosaics)
  within(outerFrames.Roseraie(), roseraieGarden)
  add('Commissariat salon', outerFrames.Commissariat())
  add('Commissariat garden', outerFrames.Commissariat())
  within(outerFrames.Commissariat(), commissariatGarden)
  yield
  add('Postes hall', outerFrames.Postes())
  within(outerFrames.Espagne(), espagneFlag)
  within(outerFrames.Turquie(), turquieFlag)
  within(outerFrames.Autriche(), autricheFlag)
  within(outerFrames.Club(), clubGarden)
  within(outerFrames.Morancé(), moranceGarden)
  yield
  within(outerFrames.Moser(), moserGarden)
  within(outerFrames['Home du Jour'](), homeGlass)
  within(outerFrames['Home du Jour'](), homePlants)
  within(outerFrames['Vallée suisse'](), valleyPlants)
  within(outerFrames.Oratoire(), oratoirePlants)
  within(outerFrames.Asturienne(), asturiennePlants)
  within(outerFrames.Mausolée(), reimsPlants)
  within(outerFrames.Ploquin(), ploquinGarden)
  within(outerFrames['Roux-Spitz'](), rouxSpitzGarden)
  within(outerFrames['Ville de Paris'](), villeGarden)
  within(outerFrames['Ville de Paris'](), villeMarbleGarden)
  within(outerFrames['Ville de Paris'](), saintPonsMarble)
  within(outerFrames['Ville de Paris'](), saintPonsPlants)
  add('Ville de Paris garden', outerFrames['Ville de Paris']())
  yield
  add('Ville de Paris marble', outerFrames['Ville de Paris']())
  add('Ville de Paris wine', outerFrames['Ville de Paris']())
  add('Eglise inside', outerFrames.Eglise())
  add('Mairie inside', outerFrames.Mairie())
  add('Pharmacie inside', outerFrames.Pharmacie())
  within(outerFrames.Pharmacie(), pharmacieGarden)
  add('Poissonnerie inside', outerFrames.Poissonnerie())
  yield
  within(outerFrames.Sabotier(), sabotierPrints)
  within(outerFrames.Sabotier(), sabotierGarden)
  within(outerFrames.Bazar(), bazarGarden)
  add('Bourgeois inside', outerFrames.Bourgeois())
  add('Tisserand inside', outerFrames.Tisserand())
  add('Auberge inside', outerFrames.Auberge())
  yield
  within(outerFrames.Auberge(), aubergeGarden)
  within(outerFrames.Boulangerie(), boulangerieGarden)
  within(outerFrames.Cimetiere(), cimetiereGarden)
  add('Ecole inside', outerFrames.Ecole())
  within(outerFrames.Ecole(), ecoleGarden)
  within(outerFrames.Bourgeois(), bourgeoisGarden)
  yield
  within(outerFrames.Bourgeois(), riverGarden)
  add('Tous inside', outerFrames.Tous())
  within(outerFrames.Tous(), tousGarden)
  within(outerFrames.Eglise(), egliseArt)
  within(outerFrames.Eglise(), egliseGarden)
  within(outerFrames.Grèce(), greceGarden)
  yield
  within(outerFrames.Yougoslavie(), yougoslavieGarden)
  within(frames.poland, polandGarden)
  within(frames.poland, polandFlag)
  const { pool, landing } = sweden
  const water = stillWater(pool.right - pool.left, pool.far - pool.near, { sunk: 0.07, open: true })
  water.applyMatrix4(
    new T.Matrix4()
      .makeTranslation((pool.left + pool.right) / 2, 0.07 - landing, (pool.near + pool.far) / 2)
      .premultiply(frames.sweden),
  )
  scene.add(water)
  for (const s of [-1, 1]) {
    const { x0, x1, z0, z1, water: level } = holland.pool
    const still = stillWater(x1 - x0, z1 - z0)
    still.applyMatrix4(
      new T.Matrix4()
        .makeTranslation((s * (x0 + x1)) / 2, holland.lift + level, (z0 + z1) / 2)
        .premultiply(frames.netherlands),
    )
    scene.add(still)
  }
  // The two waters of the Alpes-Maritimes lie inside round copings, which hide their corners.
  for (const [x, y, z, r] of [
    [alpes.pool.x, 0.07, alpes.pool.z, alpes.pool.r],
    [0, 0.33, 0, 0.92],
  ]) {
    const still = stillWater(2 * r, 2 * r, { corner: 0.3 * r })
    still.applyMatrix4(new T.Matrix4().makeTranslation(x, y, z).premultiply(frames.alpes))
    scene.add(still)
  }
  // Three basins, each lower than the last, share one mirror.
  {
    const { half, wall, steps, end } = limoges.basin
    const still = stillWater(end, 2 * (half - wall))
    const level = steps[1][2]
    const parts = steps.map(([edge, , water], i) => {
      const from = i ? steps[i - 1][0] : 0
      // Up to the inner face of the wall that closes each basin.
      const to = edge - (edge < end ? 0.17 : wall - 0.01)
      return new T.PlaneGeometry(to - from, 2 * (half - wall))
        .rotateX(-Math.PI / 2)
        .translate((from + to) / 2, water - level, 0)
    })
    still.geometry.dispose()
    still.geometry = mergeGeometries(parts)
    still.applyMatrix4(new T.Matrix4().makeTranslation(0, level, 0).premultiply(frames.limoges))
    scene.add(still)
  }
  const { x0, x1, z0, z1, notch, y } = monacoPool
  const basin = stillWater(x1 - x0, z1 - z0, { corner: notch })
  basin.applyMatrix4(
    new T.Matrix4().makeTranslation((x0 + x1) / 2, y, (z0 + z1) / 2).premultiply(frames.monaco),
  )
  scene.add(basin)
  // Two mosaic pools of the patio inside the gate.
  for (const outline of patioPools) {
    const still = stillSheet(outline)
    still.applyMatrix4(
      new T.Matrix4()
        .makeTranslation(0, 0.12, 0)
        .premultiply(gateFrames['Porte Saint-Dominique-Constantine']()),
    )
    scene.add(still)
  }
  // The round basin before the Commissariat. Its square of water ends under the stepped rim.
  const round = stillWater(4.8, 4.8, { corner: 0.7 })
  round.applyMatrix4(
    new T.Matrix4().makeTranslation(0.16, 0.218, 23.28).premultiply(outerFrames.Commissariat()),
  )
  scene.add(round)
  // The eight-sided basin of the fountain by Roux-Spitz.
  const eight = stillWater(1, 1)
  eight.geometry.dispose()
  eight.geometry = new T.CircleGeometry(2.06, 8).rotateX(-Math.PI / 2)
  eight.applyMatrix4(
    new T.Matrix4().makeTranslation(0, poolLevel, 0).premultiply(outerFrames['Roux-Spitz']()),
  )
  scene.add(eight)
  // The ponds of the sunken garden round the Home du Jour.
  for (const { level, sheet } of valleyWater()) {
    sheet.position.y = level
    scene.add(sheet)
  }
  // The two basins of the zinc pavilion.
  for (const { level, shape } of asturienneWater()) {
    const still = stillWater(1, 1)
    still.geometry.dispose()
    still.geometry = shape
    still.applyMatrix4(
      new T.Matrix4().makeTranslation(0, level, 0).premultiply(outerFrames.Asturienne()),
    )
    scene.add(still)
  }
  // The ring of water in Moser's garden, and its canal with the second pool.
  for (const { level, shape, tiles, seat, alone } of moserWater()) {
    const still = stillWater(1, 1, { tiles })
    still.geometry.dispose()
    still.geometry = shape
    still.userData.seat = seat
    still.userData.alone = alone
    still.applyMatrix4(new T.Matrix4().makeTranslation(0, level, 0).premultiply(outerFrames.Moser()))
    scene.add(still)
  }
}
