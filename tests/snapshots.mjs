// Exercise the human-facing links in a fresh document, without changing
// any run-time camera or shader. tests/archiveRoutes covers plate departures.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { matches } from '../src/matches.ts'
import { publishedSite, revision } from '../tools/site.mjs'
const views = {
  galleryFlower: '0,54,126.74,1.62,90,37,0,54,explore',
  galleryFan: '0,54.5,127.7,1.62,62,42,0,54,explore',
  diningSky: '0,31.651,119.349,1.62,45,18,0,52,explore',
  gardenWindow: '0,28.2,122.8,1.62,45,14,0,52,explore',
  gardenGlass: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,5,0.1,0.595',
  gardenAngle: '0,33,131,1.62,10,17,0,52,explore',
  gardenOpening: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,6,0.727,0.69',
  linaCheek: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,4,0.697,0.632',
  linaFlutes: '0,-4.3,8.5,1.62,-109,7,0,-1,explore',
  salonPaint: '0,39.1,125.8,1.62,-9,26,0,52,explore',
  gardenPaint: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,3,0.31,0.524',
  gardenWall: '0,36.2,134.5,1.62,4,13,0,52,explore',
  gardenBevel: '0,40.9,134,1.62,-20,11,0,52,explore',
  gardenTurn: '0,38.9,126,1.62,-23,22,0,52,explore',
  keyFront: '0,-30,2.2,1,90,0,1,-1,explore',
  keyNorth: '0,-25,-1.6,1,112,0,1,-1,explore',
  keySouth: '0,-25,6,1,68,0,1,-1,explore',
  keyRiver: '0,-36,8,-3,68,12,1,-1,explore',
  keyWest: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,12,0.354,0.46',
  keyMay: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,10,0.157,0.485',
  maumeBank: '0,20.7,60,1.62,86,0,0,-1,explore',
  maumeFront: '0,72,79,1.62,42,2,0,-1,explore',
  maumeBack: '0,85,74,1.62,-15,0,0,-1,explore',
  maumePlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,5,0.583,0.49',
  delzaHood: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,6,0.671,0.299',
  linaPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,1,0.5,0.5',
  artsPier: '0,14,-76,15.4,117,2,1,-1,explore',
  combatPier: '0,30,75,14.8,-32,6,1,-1,explore',
  pierNorth: '0,17,-47,1.62,17,30,0,-1,explore',
  pierSouth: '0,17,42,1.62,163,30,0,-1,explore',
  pierTerrace: '0,-23,28,11,34,0,1,-1,explore',
  endGarden: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,6,0.72,0.68',
  treeSouth: '0,63,88,1.62,173,22,0,-1,explore',
  treeWest: '0,70,95.5,1.62,-90,25,0,-1,explore',
  artsPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,8,0.485,0.284',
  combatPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,10,0.695,0.29',
  roofPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,7,0.17,0.399',
  artsWalk: '0,17,-51,1.62,20,43,0,-1,explore',
  combatWalk: '0,17,48,1.62,158,45,0,-1,explore',
  artsFace: '0,18,-81,21,149,3,1,-1,explore',
  combatFace: '0,32,73,21,-47,3,1,-1,explore',
  artsWing: '0,15,-63,21,50,4,1,-1,explore',
  combatWing: '0,11,63,21,101,3,1,-1,explore',
  westSalon: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,5,0.165,0.663',
  eastHatch: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.606,0.703',
  upperWest: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.325,0.414',
  innerPosts: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,4,0.678,0.647',
  seatSide: '0,-38.26,53.58,-6,94,-33,1,-1,explore',
  seatFront: '0,-35.68,52.93,-6.05,-115,-22,1,-1,explore',
  seatBack: '0,-37.94,54.96,-5.97,30,-28,1,-1,explore',
  bowPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,8,0.343,0.847',
  curbWalk: '0,-44.88,82.7,1.62,18.84,-18.11,0,-1,explore',
  curbPin: '0,-40.16,61.32,-3.68,59.37,-47.59,1,-1,explore',
  curbAlong: '0,-41.5,61.78,-3.68,69.27,-28.9,1,-1,explore',
  curbBack: '0,-36.15,61.22,-3.68,-68.05,-40.58,1,-1,explore',
  curbRiver: '0,-44,44,3.1,158.18,-26.97,1,-1,explore',
  curbPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5,0.389,0.899',
  sideBars: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,6,0.49,0.73',
  pomoneWestCurl: '0,34.2492,100.65,1.62,88.88,27.16,0,52,explore',
  pomoneEastCurl: '0,26.3644,106.0599,1.62,116.57,25,0,52,explore',
  westShell: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,9,0.241,0.675',
  eastShell: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,9,0.69,0.67',
  pomoneGateWalk: '0,34.1544,104.9944,1.62,48,-8,0,52,explore',
  pomoneLanding: '0,34.1544,104.9944,1.62,135,52,0,52,explore',
  pomoneClimb: '0,30.3926,101.2326,1.62,135,13,0,52,explore',
  pomoneDescent: '0,34.1544,104.9944,1.62,-45,-44,0,52,explore',
  westGate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,5,0.346,0.698',
  stairTaper: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,3,0.452,0.805',
  westFan: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,10,0.296,0.613',
  galleryEnd: '0,53,98,1.62,120,21,0,54,explore',
  galleryFace: '0,54.3,130.2,2.254,134,29,0,54,explore',
  galleryFar: '0,48.34,128.29,2.254,90,7,0,54,explore',
  galleryCorner: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,4,0.125,0.641',
  sciencesPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,12,0.19,0.281',
  sciencesQuay: '0,-19,-48,1.62,-16.48,46.83,0,-1,explore',
  sciencesStreet: '0,-16,-81,1.62,-152.04,48.66,0,-1,explore',
  sciencesBack: '0,-4,-76,1.62,-117.33,41.16,0,-1,explore',
  sciencesBridge: '0,-3,-53,1.62,-59.34,38.69,0,-1,explore',
  pomoneAisle: '0,19.9,99.1,1.62,164,-19,0,52,explore',
  pomoneBorder: '0,20.15,101.17,1.62,162,-44,0,52,explore',
  pomoneSlats: '0,22.51,100.21,1.62,-136,-22,0,52,explore',
  pomoneSeats: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,4.5,0.874,0.887',
  pomoneBlooms: '0,22,102.8,1.62,175,-17,0,52,explore',
  pomoneTerrace: '0,20.6,104,1.62,116,-8,0,52,explore',
  pomoneForecourt: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,3.6,0.854,0.815',
  primaveraFan: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47102S,6,0.598,0.322',
  primaveraEave: '0,-55,117,1.62,2,33,0,-1,explore',
  pomoneHigh: '0,62.75,83.25,1.62,180,29,0,52,explore',
  pomoneHighRight: '0,64.96,83.25,1.62,190,29,0,52,explore',
  pomoneHighLeft: '0,60.53,83.25,1.62,175,29,0,52,explore',
  southDrum: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,7,0.927,0.233',
  southCrest: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,9,0.646,0.463',
  southRoof: '0,-19,52,1.62,132,32,0,-1,explore',
  southRim: '0,-26.8,57.4,11,67,-22,1,-1,explore',
  pomonePots: '0,23,102,1.62,180,17,0,52,explore',
  pomoneCrown: '0,21.1,103.28,1.62,149,44,0,52,explore',
  britainCrown: '0,-28.35,-86.1,1.62,-73,13,0,86,explore',
  pomoneFork: '0,24.05,105.85,1.62,148,57,0,52,explore',
  pomoneSkirt: '0,24.41,105.55,1.62,180,48,0,52,explore',
  britainPots: '0,-26,-86.9,1.62,-90,5,0,86,explore',
  britainPotsPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45534,5,0.236,0.76',
  pomonePotsPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,3.7,0.864,0.641',
  pomoneDrum: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,3.2,0.492,0.228',
  pomoneWings: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,2.2,0.258,0.314',
  pomoneSteps: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,2.1,0.423,0.76',
  pomoneStairWalk: '0,27.5,103.4,1.62,105,-8,0,52,explore',
  pomoneGardenWalk: '0,35.59,143.31,1.62,19,21,0,52,explore',
  pomoneWall: '0,28.6,104.2,1.62,114,10,0,52,explore',
  pomoneTurn: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.308,0.59',
  pomoneDots: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,10,0.605,0.58',
  pomoneJamb: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.562,0.526',
  pomonePanelsEast: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,6,0.668,0.672',
  pomonePanelsWest: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,6,0.222,0.681',
  pomoneWindowEast: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,4,0.67,0.497',
  pomoneWindowWest: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,3.4,0.25,0.487',
  pomoneCasesWest: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,5,0.215,0.741',
  pomoneSills: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,1.6,0.465,0.535',
  pomoneCase: '0,25.04,103.25,1.62,134,20,0,52,explore',
  pomoneEdge: '0,28.5,99.1,1.62,149,23,0,52,explore',
  pomoneWallsPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,4,0.718,0.61',
  pomoneEntrance: '0,27.1,98,1.62,135,8,0,52,explore',
  pomoneGlassReturn: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.534,0.518',
  siegelArc: '0,-2,17.43,1.62,-90,30,0,-1,explore',
  siegelCusp: '0,-6.4,17.43,1.62,-90,64,0,-1,explore',
  pomoneNear: '0,31.8,102.65,1.72,135,30,1,-1,explore',
  pomoneAngle: '0,29,104,1.72,115,24,0,-1,explore',
  concorde: '0,110,-10,36,92,-11,1,-1,explore',
  concordeQuay: '0,365,-100,1.72,144,-8,0,-1,explore',
  concordeRail: '0,19,1,1.72,90,-5,0,-1,explore',
  linaPull: '0,-10.4,8.2,1.72,180,-31,0,-1,explore',
  linaJoint: '0,-9.26,8.19,1.72,-125,-23,0,-1,explore',
  linaStock: '0,-11.55,6.4,1.72,-173,-10,0,-1,explore',
  linaDisplay: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,5,0.873,0.698',
  pegasusClose: '0,-31.2,71.3,21.25,92,2,1,-1,explore',
  floatPair: '0,28,44,1.72,99,-32,1,-1,explore',
  floatRail: '0,19,43,1.72,88,-21,0,-1,explore',
  quayKey: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,8,0.934,0.56',
  quayKeyWalk: '0,-27.65,63.6,-1.5,90,9,1,-1,explore',
  pomoneTwins: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.453,0.548',
  delzaCut: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,6,0.519,0.682',
  pomoneUpper: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.487,0.412',
  bronzeFan: '0,-21.92,1.34,2.5,123,8,1,-1,explore',
  bronzeFront: '0,-21.76,2.3,2.62,85,6,1,-1,explore',
  pomoneFolds: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,7,0.495,0.452',
  delzaInlay: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,7,0.427,0.66',
  delzaWalk: '0,11.25,-4.56,1.72,0,28,0,-1,explore',
  pomoneCuts: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,5,0.457,0.523',
  pomoneNames: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,4.5,0.474,0.588',
  pomoneWalk: '0,27.1,98,1.72,135,8,0,52,explore',
  doorWire: '1,7,-25.4,1.62,108,-4,0,-1,explore',
  doorReturn: '1,7.2,-22.6,1.62,62,-4,0,-1,explore',
  doorPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47195,5,0.342,0.607',
  quayPendant: '0,-22.87,2.18,0.043,90,0,1,-1,explore',
  quayFlower: '0,-23.26,0.38,0.85,124,-14,1,-1,explore',
  acropoleCast: '1,4,-24.125,1.62,90,33,0,-1,explore',
  acropoleCastSide: '1,6,-26.2,1.62,128,43,0,-1,explore',
  acropoleCastPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47195,2,0.497,0.25',
  acropoleApproach: '1,5.58,-26.84,1.62,132,0,0,-1,explore',
  oppositeCasts: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,5.2,0.466,0.481',
  poiretWalk: '0,-45,82.51,1.62,6,-15,0,-1,explore',
  poiretTerrace: '0,-45.6,58.1,-3.74,18,-43,1,-1,explore',
  poiretTubes: '0,-34.35,56.72,-3.72,-9,-44,1,-1,explore',
  poiretReverse: '0,-25.0089,64.973,1.71,-62.426,-12.9,1,-1,explore',
  poiretPassage: '0,-47,46,-5.7,153,-4,1,-1,explore',
  poiretLights: '0,-41.1,45.96,-4.97,-152,-11,1,-1,explore',
  poiretSteps: '0,-40,61,-3,-39,-20,1,-1,explore',
  poiretBow: '0,-38,45,-4.4,-174,-17,1,-1,explore',
  delicesChairs: '0,-132,68,-3.4,8,-11,1,61,explore',
  delicesRow: '0,-132,54.2,-4.15,174,-8,1,61,explore',
  delicesFar: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,9,0.936,0.629',
  galleryGarden: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,4,0.815,0.574',
  delicesFeet: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,10,0.866,0.707',
  delicesPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,6,0.904,0.65',
  delicesNet: '0,-124,66.1,-3.88,39,-32,1,61,explore',
  delicesHook: '0,-122.5,65.78,-1.75,4,-73,1,61,explore',
  delicesRails: '0,-123,53.6,-4.68,174,-16,1,61,explore',
  delices: '0,-123,53.5,-5.55,174,-6,1,-1,explore',
  delicesFlowers: '0,-132,54.3,-5.5,176,-8,1,-1,explore',
  delicesPromenade: '0,-114,68,-4.11,-48,-26,1,61,explore',
  avenueNorth: '0,0,12,1.62,0,4,0,-1,explore',
  poiretStairs: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5.5,0.132,0.889',
  poiretLanding: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,9,0.407,0.84',
  acropoleWestCase: '1,7.58,-25.68,1.62,90,-10,0,-1,explore',
  acropoleEastCase: '1,7.58,-22.56,1.62,90,-10,0,-1,explore',
  neighbouringCast: '1,4,-18.375,1.62,90,33,0,-1,explore',
  galleryCasts: '1,1.25,-28.1,1.62,51,18,0,-1,explore',
  acropoleCentre: '1,7.68,-23.51,1.62,61,-26,0,-1,explore',
  acropoleBoth: '1,6.68,-24.125,1.62,90,-4,0,-1,explore',
  acropolePanels: '1,7.78,-23.221,1.62,90,49,0,-1,explore',
  acropoleDoors: '1,5.68,-24.125,1.62,90,-3,0,-1,explore',
  acropoleLeftWire: '1,7.78,-24.994,1.62,90,-7,0,-1,explore',
  acropoleRightWire: '1,7.78,-23.221,1.62,90,-7,0,-1,explore',
  acropoleVessel: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47195,5,0.658,0.599',
  acropoleFascia: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47195,2.2,0.5,0.354',
  acropoleHead: '1,5.68,-24.125,1.62,90,28,0,-1,explore',
  acropoleSide: '1,6.8,-25.93,1.62,124,40,0,-1,explore',
  acropoleShelves: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47195,3,0.223,0.6',
  mastBand: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,6,0.394,0.835',
  hangingGarden: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47102S,5,0.736,0.369',
  paleTurn: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,6.3,0.449,0.247',
  britainApproach: '0,-26.7511,-94.3796,1.62,-95.71,-4,0,86,explore',
  britainFloor: '0,-30.1343,-94.0413,2.62,-95.71,-26,1,86,explore',
  britainInside: '0,-31.6766,-93.8871,2.62,-95.71,-36,1,86,explore',
  britainReverse: '0,-31.4437,-94.2722,2.62,-113.71,-38,1,86,explore',
  britainCanopy: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45534,7,0.454,0.551',
  britainCanopySide: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45536,7,0.745,0.54',
  vergeSide: '0,-16.49,-86.45,8.63,0,0,1,-1,explore',
  pomoneEye: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.511,0.408',
  pomoneFan: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,8,0.44,0.448',
  delzaFlower: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,7,0.47,0.221',
  pomoneLeaves: '0,63.06,93.76,1.62,-73,69,0,52,explore',
  pomoneForks: '0,63.14,93.42,1.62,-73,59,0,52,explore',
  primaveraLeaves: '0,-57,108,1.62,36,54,0,-1,explore',
  lowBranches: '2,67.05,91.73,1.62,-126,42,0,52,explore',
  treeGrain: '2,61.7,94.33,1.62,122,10,0,52,explore',
  trunkBend: '2,62.85,93.68,1.62,180,10,0,52,explore',
  riverTrees: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,5.5,0.578,0.396',
  leafStudy: '2,63.14,93.42,1.62,-73,59,0,52,explore',
  sunward: '2,57.92,98.25,1.62,37,44,0,52,explore',
  summerShade: '2,62.75,83.25,1.62,180,29,0,52,explore',
  summerLight: '2,-34,93,1.62,-122,20,0,51,explore',
  summerGarden: '2,63.79,82.6,1.62,-150,52,0,52,explore',
  summerBritain: '0,-24,-103,1.62,-62,22,0,86,explore',
  treeApproach: '0,62.85,90.17,1.62,180,29,0,52,explore',
  gardenCrown: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,5,0.707,0.445',
  vergeBelow: '0,-15.9,-84.1,1.62,-5,46,0,-1,explore',
  vergeLamp: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45534,4,0.14,0.224',
  arcadeWeave: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,3.4,0.83,0.53',
  primaveraCap: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47102S,4.1,0.455,0.269',
  basins: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,5,0.729,0.66',
  dragon: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45534,6,0.213,0.23',
  mosaicGlass: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47152S,3,0.468,0.51',
  reflection: '0,-6,19.76,1.72,-90,5,1,-1,explore',
  paintedCeiling: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,2.1,0.359,0.295',
  delzaDoor: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,5.3,0.379,0.812',
  boatStair: '0,-42.25,63.6,1.72,0,-32,1,-1,explore',
  eastCrowns: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,2.2,0.77,0.488',
  eastPlate: '0,70,94,29,-37,-11,1,-1,archive&tab=4&page=0&q=100133',
  gallerySlope: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,4.5,0.601,0.347',
  walkSiegel: '0,-4.3,20.06,1.72,-90,4,1,-1,explore',
  twinCases: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,3.5,0.475,0.571',
  hood: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,3.6,0.665,0.294',
  glassCrest: '0,-7.29,12.69,1.72,-151,-6,1,-1,explore',
  northFish: '0,-28.35,-49.7,-3.77,61,6,1,-1,explore',
  fishPlate: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,8,0.223,0.529',
  nave: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,4.2,0.18,0.577',
  frieze: '0,49.8,125.95,1.72,90,38,0,-1,explore',
  sleeves: '0,-25,59.22,4.85,90,9,1,-1,explore',
  mantle: '0,-6.82,14.94,1.72,-124,-9,0,-1,explore',
  canopies: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,3.2,0.25,0.668',
  reveal: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5.5,0.902,0.722',
  upcoming: '0,70,94,29,-37,-11,1,-1,archive&tab=4&page=0',
  court: '0,52.45,129.37,1.72,65,-4,0,-1,explore',
  galleryLight: '0,48.34,128.29,2.254,90,0,0,54,explore',
  eastWindow: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45530,3.7,0.729,0.74',
  eastWalk: '0,17.1,-10.5,1.72,-44,3,1,-1,explore',
  folds: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45536,2.6,0.695,0.193',
  pediment: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45534,2.6,0.437,0.222',
  urns: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45587S,2.1,0.725,0.664',
  forecourt: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A45534,1.4,0.5,0.6',
  riverLight: '0,-90,17,2,95,0,1,-1,explore',
  course: '0,-25.25,61,-3.4,105,-6,1,-1,explore',
  yellowFloor: '0,-116.727,61.406,-3.73,50.42,-22,1,-1,explore',
  oakFloor: '0,-95.34,58.805,-3.6,53.14,-21,1,-1,explore',
  yellow: '0,-116.727,61.406,-3.71,50.42,-22,1,-1,explore',
  oak: '0,-95.34,58.805,-3.58,53.14,-21,1,-1,explore',
  hall: '0,-81,69,-2,103,15,1,-1,explore',
  collar: '0,-29.95,-50.67,-4.12,-16,0,1,-1,explore',
  bud: '0,-32,-51,-4,37,2,1,-1,explore',
  pier: '0,-27.5,60.9,-3.7,69,14,1,-1,explore',
  returnStone: '0,-25.8,62.65,-3.7,59,7,1,-1,explore',
  dolphin: '0,-26.1,53.95,-3.45,137,0,1,-1,explore',
  garlands: '0,-28,52.5,-2.45,115,0,1,-1,explore',
  brackets: '0,-26.7,29.08,-1.55,90,2,1,-1,explore',
  curl: '0,-25.24,59.88,-3.72,34,-40,1,-1,explore',
  curlRiver: '0,-25.35,57.05,-3.72,144,-39,1,-1,explore',
  terminal: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5.5,0.787,0.748',
  railEast: '0,-31,61.5,-3.7,51,-23,1,-1,explore',
  strap: '0,-28,61,-3.7,-1,-38,1,-1,explore',
  archWalk: '0,-8,5.5,1.72,93,19,1,-1,explore',
  stoneRail: '0,-27,50,-3.7,142,13,1,-1,explore',
  bollard: '0,-32,-47,-3.7,29,-4,1,-1,explore',
  poiretRail: '0,-99.589,66.185,-3.542,52.608,-5.679,1,-1,explore',
  amours: '0,-92,50,-5.95,180,4,1,-1,explore',
  treillage: '0,-98,38,-5,162,2,1,-1,explore',
  promenade: '0,-87,66,-3.7,28,-16,1,-1,explore',
  stairNorth: '0,32,-82,1.72,131,-17,1,-1,explore',
  trestles: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,4.4,0.886,0.529',
  poiret: '0,-37,53,1.72,-116,-6,1,-1,explore',
  mooring: '0,-82,86.5,1.72,-13,-16,0,-1,explore',
  grille: '0,-32,-52,-4,0,4,1,-1,explore',
  crestHigh: '0,-23,0,3.4,90,34,1,-1,explore',
  vault: '1,-4.2,1.6,1.72,-85,30,0,-1,explore',
  banners: '0,-12,-91,10,-97,8,1,86,explore',
  sunburst: '0,-23.15,57.55,6.1,174,1.25,1,-1,explore',
  basket: '0,-24.4,56.6,3.6,156,34,1,-1,explore',
  galley: '0,-24,2.2,1,90,0,1,-1,explore',
  oars: '0,-23.8,0.4,0.8,119,8,1,-1,explore',
  crest: '0,-26,-1,-2,117,23,1,-1,explore',
  prism: '0,-24.2,57.55,6.1,126,0,1,-1,explore',
  lampWest: '0,-27.25,56.4,6.3,124,-3,1,-1,explore',
  terrace: '0,38.21,132.86,1.72,60,-7,0,52,explore',
  urn: '0,40.5,130.05,1.72,130,1.6,0,52,explore',
  benches: '0,38.32,128.2,1.72,-15,-14,0,52,explore',
  lamp: '0,-19.55,55.6,5.87,-136,4,1,-1,explore',
  lampRow: '0,-16.7,49,1.72,-20,22,0,-1,explore',
  relief: '1,-5,5.3,1.72,-114,44,0,-1,explore',
  spring: '0,-4.95,4.5,1.72,-122,44,1,-1,explore',
  gallery: '1,-2.1,7.3,1.72,-100,30,0,-1,explore',
  steps: '0,44.73,130.03,1.72,14,-4,0,52,explore',
  grid: '0,70,94,29,-37,-11,1,-1,comparisons',
  lina: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A47154,4.9,0.8746,0.556',
  linaApproach: '0,0,16.3,1.62,0,4,0,-1,explore',
  linaFront: '0,-11.25,5,1.62,180,0,0,-1,explore',
  linaWalk: '0,-10.4,3.04,1.72,-167,14,0,-1,explore',
  masonry: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,2.7,0.8148,0.615',
  capital: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5.4,0.843,0.449',
  landing: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,2.8,0.644,0.769',
  shells: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,4.3,0.683,0.529',
  finial: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,5.5,0.626,0.766',
  bearing: '0,-27,50,-3.7,142,13,1,-1,explore',
  balcony: '0,-17.4,60,1.72,-65,0,0,-1,explore',
  candelabrum: '0,70,94,29,-37,-11,1,-1,comparisons&detail=751,2.9,0.825,0.341',
  pegasus: '0,70,94,29,-37,-11,1,-1,comparisons&detail=A73764X,3.4,0.775,0.285',
  avenue: '0,0,21,1.72,0,4,0,-1,explore',
  shops: '1,-3.38,15.51,1.72,-90,4,0,-1,explore',
  gimel: '1,-4.37,-19.05,1.72,-90,5,0,-1,explore',
  quay: '0,-33,63.45,-3.7,91,9,1,-1,explore',
  span: '0,-29,42,-3,48,4,1,-1,explore',
  scroll: '0,-25.5,42.4,-3,90,0,1,-1,explore',
  under: '0,-23.7,42.4,-3,98,-3,1,-1,explore',
  corner: '0,-29,63,-3.7,76,10,1,-1,explore',
  north: '0,-36,-39,-2,10,0,1,-1,explore',
  iron: '0,-32,-52,-4,0,4,1,-1,explore',
  stair: '0,-41.62,-51.6,-4.22,0,8,1,-1,explore',
  door: '0,30.65,102.12,1.72,141,11,0,52,explore',
  portal: '0,-20.55,-95.4,1.72,-90,21,0,86,explore',
  inlay: '0,-24,-91.5,1.72,-65,23,0,86,explore',
  fanlight: '0,-23.5,-95,1.72,-87,38,0,86,explore',
  lantern: '0,-30,-73.4,1.72,-46,19,0,86,explore',
  windows: '0,-49.7,-77,1.72,-8,18,0,86,explore',
  oblique: '0,-42,-79,1.72,35,17,0,86,explore',
  niche: '0,-34.9,-78.3,1.72,-12,23,0,86,explore',
}
const live = process.argv.includes('--live')
const names = process.argv.slice(2).filter((a) => a !== '--live')
const chosen = names.length ? names : Object.keys(views)
for (const key of chosen) assert.ok(Object.hasOwn(views, key), 'Unknown snapshot ' + key)
const dir = process.env.QA_DIR || '.test/snapshots/' + (live ? revision : 'local')
mkdirSync(dir, { recursive: true })
const server = live
  ? null
  : await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 4255 } })
const base = live ? publishedSite : server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1260, height: 810 },
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  for (const name of chosen) {
    await page.goto('about:blank')
    const url = base + '#' + views[name]
    await page.goto(url)
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready)
    if (name === 'grid') {
      await page.waitForFunction(
        (count) => document.querySelectorAll('.pairThumb canvas:not([hidden])').length === count,
        matches.length,
      )
    }
    const [expected, detail] = views[name].split('&detail=')
    if (name === 'upcoming') await page.waitForSelector('[data-target="Herbst-32"]')
    if (name === 'eastPlate') {
      const scan = page.locator('[data-target="750"] img')
      await scan.scrollIntoViewIfNeeded()
      await scan.evaluate((img) => img.decode())
      assert.equal(await page.locator('[data-target]').count(), 1)
    }
    if (detail) {
      await page.waitForSelector('#inspection[open]')
      await page.waitForFunction(() => document.querySelector('#simDetail').width >= 600)
      await page.evaluate(() => document.querySelector('#scanDetail').decode())
      const [id, zoom] = detail.split(',')
      assert.ok((await page.innerText('#inspectTitle')).endsWith(id))
      assert.equal(await page.innerText('#fitPair'), zoom === '1' ? 'Fit' : zoom + '×')
    }
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 95 })
    if (detail) {
      await page.click('#inspectShare')
      await page.waitForFunction(
        () => document.querySelector('#inspectNotice').textContent === 'Comparison link copied',
      )
    } else {
      await page.click('#share')
      await page.waitForFunction(
        () => document.querySelector('#toast').textContent === 'View link copied',
      )
    }
    const shared = new URL(await page.evaluate(() => navigator.clipboard.readText()))
    const [pose, ...state] = shared.hash.slice(1).split('&')
    const [camera, ...options] = expected.split('&')
    assert.equal(pose, camera, name + ' camera changed')
    for (const [key, value] of new URLSearchParams(options.join('&')))
      assert.equal(new URLSearchParams(state.join('&')).get(key), value)
    if (detail) assert.equal(new URLSearchParams(state.join('&')).get('detail'), detail)
    if (live) {
      assert.equal(shared.origin + shared.pathname + shared.search, publishedSite)
      assert.equal(new URLSearchParams(state.join('&')).get('build'), revision)
    }
    assert.deepEqual(errors, [])
    writeFileSync(dir + '/' + name + '.txt', shared.href + '\n')
    console.log(name, shared.href)
  }
} finally {
  await browser.close()
  await server?.close()
}
