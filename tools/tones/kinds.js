// What a finish stands for, read from its name, the file that made it and its key
// among the street's finishes. 0 is the sky, or anything the scene names later.
export const kinds = [
  'sky',
  'walls',
  'statues and carvings',
  'paintings',
  'bricks and tiles',
  'wood',
  'metal',
  'glass',
  'cloth',
  'goods and rooms',
  'gravel, earth and roads',
  'paving and steps',
  'grass',
  'beds, hedges and climbers',
  'trees',
  'stems',
  'water',
  'city beyond the fair',
  'trees of the city',
]
const rules = [
  ['water', /pool\.ts|pondWater|river\.ts|water|italy-pool/i],
  ['glass', /glass|lantern · glaz|clerestory|cours-(milk|pane)|roof light|house glass/i],
  ['trees of the city', /Paris trees|Shade of trees/],
  ['city beyond the fair', /backdrop\//],
  ['stems', /treeMaterial|treeFeet/],
  ['trees', /treeCrown/],
  ['beds, hedges and climbers', /foliage\.ts|bedding\.ts|cours-leaf|Pyramid|ivy/i],
  ['grass', /turf|lawn|grass/i],
  ['statues and carvings', /sculpture|relief|carved-cast|sevresMarble/i],
  ['paintings', /paintings\.ts|italy-frieze|soffitPaint|mural/i],
  ['cloth', /bunting|banner|awning|curtain|velvet|weave|drugget|cours-cloth|silk|satin/i],
  ['goods and rooms', /shopStock|vitrail|pomoneHall|threads/i],
  ['bricks and tiles', /brick|tile/i],
  ['wood', /oak|walnut|wood|cladding|lattice/i],
  ['gravel, earth and roads', /ground-(bank|border|street)|mineral|loose/i],
  ['paving and steps', /ground-(deck|edge|kerb)|Flagstones|masonry|quayStone|paving|Steps|threshold/i],
]
// What a rule must not catch by an accident of a file's name.
const before = [
  ['walls', /pain\w+ [\w-]*(posts?|plaster|marble|reveal)\b/i],
  ['goods and rooms', /pain\w+ [\w-]*(jar|sofa|seat|chair|bench|lacquer|damask|poster|affiche)\b/i],
  ['paving and steps', /ground-(deck|edge)|Quay masonry|western paving/i],
  ['gravel, earth and roads', /ground-bank/i],
]
export function kindOf({ name, names, from, metal, key, finish }) {
  const text = [name, names[0], (from[0] ?? '').split(':')[0], finish, key.slice(0, 24)].join(' ')
  const found = [...before, ...rules].find(([, rule]) => rule.test(text))?.[0]
  return kinds.indexOf(found ?? (metal > 0.25 ? 'metal' : 'walls'))
}
