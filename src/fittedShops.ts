import { Vector3, type BufferGeometry, type Texture } from 'three'
import type { Pictures } from './renderer/pictures.ts'
import type { Put } from './street'
import type { Finishes } from './streetMaterials'
import { decodeStock, stockMaterials, stockScale, type Finish } from './shopStock.ts'

// Fronts and windows of the bridge shops that no photograph shows, baked by
// tools/storefront/boutiques. Shops that stand near one another share an atlas.
// The designs and their evidence are in docs/places/bridge-shop-designs.md.
type Pane = [x: number, y: number, z: number, width: number, height: number]
interface Boutique {
  title: string
  mesh: URL
  finishes: Finish[]
  // The bay it fills: bank (1 is east), end (1 is south), place, and river side.
  bay: [side: number, sign: number, index: number, outer: boolean]
  pane: Pane
}
interface Group {
  prints: URL
  shops: Record<string, Boutique>
}

export const groups: Record<string, Group> = {
  avenue: {
    prints: new URL('./boutiques/avenue.webp', import.meta.url),
    shops: {
      librairie: {
        title: 'Librairie',
        mesh: new URL('./boutiques/librairie.bin', import.meta.url),
        finishes: ['stone', 'bronze', 'plate', 'goods', 'gloss', 'glow'],
        bay: [1, -1, 0, false],
        pane: [0, 1.87, -0.06, 2.6, 2.3],
      },
      baignol: {
        title: 'Baignol et Farjon',
        mesh: new URL('./boutiques/baignol.bin', import.meta.url),
        finishes: ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth'],
        bay: [1, -1, 1, false],
        pane: [0, 2.14, -0.09, 2.34, 2.8],
      },
      duranton: {
        title: 'Duranton Fils',
        mesh: new URL('./boutiques/duranton.bin', import.meta.url),
        finishes: ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth'],
        bay: [-1, -1, 4, false],
        pane: [0, 1.9, -0.25, 2.66, 2.12],
      },
      cheuret: {
        title: 'Albert Cheuret',
        mesh: new URL('./boutiques/cheuret.bin', import.meta.url),
        finishes: ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth', 'glow'],
        bay: [1, 1, 5, false],
        pane: [0, 2, -0.1, 2.56, 2.44],
      },
      manuel: {
        title: 'Manuel Frères',
        mesh: new URL('./boutiques/manuel.bin', import.meta.url),
        finishes: ['stone', 'bronze', 'plate', 'goods', 'gloss', 'cloth', 'glow'],
        bay: [-1, 1, 4, false],
        pane: [0, 1.92, -0.64, 2.42, 2.14],
      },
    },
  },
}

export function fitGroup({ shops }: Group, prints: Texture, meshes: Record<string, ArrayBuffer>) {
  return Object.entries(shops).map(([name, shop]) => {
    // Materials of its own let each shop hide its goods from afar.
    const materials = stockMaterials(prints, shop.finishes)
    const stock = decodeStock(meshes[name], shop.title, shop.finishes).map((geometry, i) => ({
      geometry,
      material: materials[i],
    }))
    // The street sets the place in metres when it builds the bay.
    return { ...shop, stock, site: new Vector3() }
  })
}
export type Fitted = ReturnType<typeof fitGroup>[number]

export async function loadBoutiques(loader: Pictures) {
  const loaded = Object.values(groups).map(async (group) => {
    const names = Object.keys(group.shops)
    const [prints, ...data] = await Promise.all([
      loader.loadAsync(group.prints.href),
      ...names.map(async (name) => {
        const response = await fetch(group.shops[name].mesh)
        if (!response.ok || !response.body) throw Error('Cannot load the shop ' + name)
        return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      }),
    ])
    return fitGroup(group, prints, Object.fromEntries(names.map((name, i) => [name, data[i]])))
  })
  return (await Promise.all(loaded)).flat()
}

export const boutiqueAt = (list: Fitted[], ...bay: Boutique['bay']) =>
  list.find((shop) => shop.bay.every((v, i) => v === bay[i]))

export function boutique(put: Put, m: Finishes, plane: BufferGeometry, { stock, pane }: Fitted) {
  for (const { geometry, material } of stock) {
    put(geometry, material, 0xffffff, 0, 0, 0, stockScale, stockScale, stockScale)
  }
  const [x, y, z, width, height] = pane
  put(plane, m.secondaryGlass, 0xffffff, x, y, z, width, height, 1)
}

// Marble, metal and lettering of a front stay in view from any distance.
export const goodsOf = ({ stock }: Fitted) =>
  stock.filter((s) => !/stone|bronze|wood/.test(s.geometry.name))
