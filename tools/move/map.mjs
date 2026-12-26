// Where each file goes. carry.mjs asks the same for the files of a branch that main has
// never seen, so these are rules and not a list.
const shops =
  'acropole alexandre batik becker cecil delza dim dumas enamel gimel herbst jourdain jungmann kiss lina max pleyel redfern reine rosewood siegel simultane tetard weil eastJourdain eastShops westShops boutiques closedShops drapery jamb soffit shop stripSign signShadow awning curtains future portals poiretSilk'
const names = (text) => text.split(' ').join('|')
// The first that fits wins. Names stay, so that a search finds them.
const loose = [
  [
    'baked',
    /^(bounce\.bin|bounceGrid\.json|shelter\.bin|lawns\.json|solids\.json|quayWalk\.json|keyAccess\.json|ironAccess\.json|treeTrim\.json|\w+-sky\.png|postSky\.json|balusterSky\.json|vault\.json)$/,
  ],
  ['archive', /^(archive|sources|notes|matches|pair|photoOrbs)\.\w+$/],
  [
    'archive/surveys',
    /^(survey|\w*[sS]urvey2?|esplanadePlates|\w+Sources|plateCrops|lightPlates)\.\w+$/,
  ],
  [
    'app',
    /^(main|world|start|controls|flight|route|stride|bookmark|shell|icons|release|style|env\.d)\.\w+$/,
  ],
  ['world', /^(model|fair|places|solidGround|quayFloor|passage)\.\w+$/],
  [
    'light',
    /^(look|daylight|parisLight|weather|walkLighting|walkProbes|skyGrid|\w+-probe|delza-daylight)\.\w+$/,
  ],
  [
    'loading',
    /^(files|arrive|beside|beside\.worker|shapesHome|cast\.worker|ironTask|outlook|outlook\.worker|pictures)\.\w+$/,
  ],
  [
    'kit',
    /^(kit|southKit|finishes|joinery|turned|wire|lettering|paintings|sculpture|sculptureSites|gilding|carving|streetMaterials)\.\w+$/,
  ],
  [
    'plants',
    /^(tree\w*|trees\.worker|crown\w*|crowns\.worker|limbs|limbs\.worker|foliage|canopy|clippedCrown|nearLeaves|sprigs|sprays|plant\w*|potPlants|wallPlants|moserPlants|weave|flowers|borderFlowers|calendula|cineraria|carnations|bedding|flowerBeds|gardens|meadow|\w+Trees|coursBeds)\.\w+$/,
  ],
  ['ground', /^(ground|lawnGround|landscape|plaza|plazaPlan|palaisGarden|forecourt)\.\w+$/],
  ['places/bridge/shops', new RegExp(`^(${names(shops)})`)],
  [
    'places/bridge',
    /^(bridge\w*|pylon|galleryOrnament|landing\w*|ronde|amours\w*|keyCasting|street)\.\w+$/,
  ],
  [
    'places/quays',
    /^(quay\w*|north\w*|east\w*|blue\w*|bowSeat|boatParts|flowerBoat|delices|sternGallery|diningField|dining-field|concorde)\.\w+$/,
  ],
  ...['pomone', 'maitrise', 'clichy', 'lambert', 'gant', 'primavera', 'maumejean', 'honour'].map(
    (name) => [`places/${name}`, new RegExp(`^${name}[A-Z-]?[\\w-]*\\.\\w+$`)],
  ),
  ['places/belgium', /^belgi\w*\.\w+$/],
  ['places/britain', /^brit\w*\.\w+$/],
  ['places/petit', /^petitDome\.\w+$/],
  ['places', /^(district|architecture|architectureForms)\.\w+$/],
]
const folders = {
  workshop: 'loading/workshop',
  beforehand: 'loading/beforehand',
  scoring: 'archive/scoring',
  sources: 'archive/sources',
  signs: 'kit/signs',
  flags: 'kit/flags',
  life: 'kit/furniture',
  backdrop: 'places/city',
  boats: 'places/quays/boats',
}
const stay =
  /^(app|archive|world|places|kit|plants|ground|light|renderer|loading|geometry|marquetry|baked)\//

export function to(file) {
  if (!file.startsWith('src/') || /^src\/[A-Z]/.test(file)) return file
  const name = file.slice(4)
  if (name.includes('/')) {
    if (stay.test(name)) return file
    const [folder, ...rest] = name.split('/')
    return `src/${folders[folder] ?? 'places/' + folder}/${rest.join('/')}`
  }
  const rule = loose.find(([, fits]) => fits.test(name))
  return `src/${rule ? rule[0] : 'places'}/${name}`
}
