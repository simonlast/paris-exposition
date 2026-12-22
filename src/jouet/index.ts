import { Form } from '../cours/form.ts'
import { archPapers, court, dolls, entrances, lawnBlades, pictures, windmill } from './court.ts'
import { archFrames, cafeFrame, villageFrame } from './frames.ts'
import { rotunda, wall } from './mill.ts'
import { pergola } from './pergola.ts'
import { shopGoods, shops } from './stalls.ts'

const form = (seed: number, build: (f: Form) => void) => () => {
  const f = new Form(seed)
  build(f)
  // Autochromes show weathered paint. Pull every colour a little towards grey.
  for (const { c, count } of f.parts.values())
    for (let i = 0; i < count * 3; i += 3) {
      const grey = 0.3 * c[i] + 0.59 * c[i + 1] + 0.11 * c[i + 2]
      for (let k = i; k < i + 3; k++) c[k] = grey + 0.72 * (c[k] - grey)
    }
  return f
}
export const jouetForms = {
  'Toy shops north': form(127, (f) => shops(f, 'north')),
  'Toy shops south': form(128, (f) => shops(f, 'south')),
  'Toy goods north': form(133, (f) => shopGoods(f, 'north')),
  'Toy goods south': form(134, (f) => shopGoods(f, 'south')),
  'Toy dolls': form(135, dolls),
  'Toy mill': form(129, (f) => {
    windmill(f)
    rotunda(f, -1)
    rotunda(f, 1)
  }),
  'Toy court': form(130, court),
  'Toy arches': form(131, (f) => {
    entrances(f)
    wall(f)
  }),
  'Toy café': form(132, pergola),
}
export type ToyForm = keyof typeof jouetForms
// Small goods are under a few pixels tall past this distance, in metres.
export const goodsReach: Partial<Record<string, number>> = {
  'Toy goods north': 80,
  'Toy goods south': 80,
  'Toy dolls': 60,
}
export const jouetFrames = Object.fromEntries(
  Object.keys(jouetForms).map((k) => [k, k === 'Toy café' ? cafeFrame : villageFrame]),
) as unknown as Record<ToyForm, typeof villageFrame>
export { archFrames, cafeFrame, archPapers, lawnBlades, pictures, villageFrame }
export { cafeChairs } from './pergola.ts'
