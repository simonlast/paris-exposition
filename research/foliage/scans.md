# Leaf, bark and flower scans

All sources are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

| Used for | Source |
|---|---|
| Horse chestnut leaflets | ambientCG [LeafSet014](https://ambientcg.com/view?id=LeafSet014) |
| Elm leaves | ambientCG [LeafSet024](https://ambientcg.com/view?id=LeafSet024) |
| Ivy | ambientCG [LeafSet029](https://ambientcg.com/view?id=LeafSet029) |
| Box | ambientCG [LeafSet002](https://ambientcg.com/view?id=LeafSet002) |
| Laurel | ambientCG [LeafSet022](https://ambientcg.com/view?id=LeafSet022) |
| Yew | ambientCG [LeafSet019](https://ambientcg.com/view?id=LeafSet019), a thuja scan |
| Geranium leaves | ambientCG [LeafSet025](https://ambientcg.com/view?id=LeafSet025) |
| Marguerites | ambientCG [FlowerSet001](https://ambientcg.com/view?id=FlowerSet001) |
| Grass blades and turf | ambientCG [Foliage001](https://ambientcg.com/view?id=Foliage001), [Grass004](https://ambientcg.com/view?id=Grass004) |
| Bark | Poly Haven [bark_platanus](https://polyhaven.com/a/bark_platanus), greyed |
| Geranium petals | Poly Haven [periwinkle_plant](https://polyhaven.com/a/periwinkle_plant), tinted |

## Rebuilding

1. `sh tools/plants/fetch.sh` downloads the scans into `.test/plants`, outside git.
2. `node tools/plants/bake.mjs` arranges them into sprigs, renders these with their slopes and thickness, and packs `public/plants`. Set `CHROMIUM` to use a particular browser. Packing needs Python with Pillow and NumPy.
3. `node tools/plants/grow.mjs` grows the trees into `src/plants/trees.bin`. Its `--check` runs in `npm run check:core`.

The branch structure is invented. It follows the space colonisation method of
Runions, Lane and Prusinkiewicz (2007), with limb widths from da Vinci's rule.
Chestnuts line the Cours-la-Reine and the esplanade in A45403, A45415 and A45677.
Elms on the south quay are a reading of the outline in A73764X.
