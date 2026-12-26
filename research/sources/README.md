# Source catalogue

Every photograph, plan, plate, article, scan and asset pack behind the reconstruction has one entry. The Archive reads the list built from it, `public/data/sources.json`.

Entries live in one JSON file per area. Each file is an object keyed by source id.

| File               | Area                                                                                                                           |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `bridge.json`      | Pont Alexandre III, its shops, the river and the boats                                                                         |
| `esplanade.json`   | Esplanade des Invalides, both ends                                                                                             |
| `cours.json`       | Cours-la-Reine, both banks of the approach, Grand and Petit Palais                                                             |
| `outlying.json`    | Village français, quai d’Orsay, toy village and the rest                                                                       |
| `articles.json`    | Magazine articles, catalogues and museum holdings that may only be linked                                                      |
| `press.json`       | Press photographs, postcards and drawings of 1925 whose terms allow showing them                                               |
| `report.json`      | Plates of the official report, with the architects and artists its captions name                                               |
| `albert-kahn.json` | All 671 colour photographs of the Musée Albert-Kahn, written by `tools/kahn.py` and `tools/kahnPlaces.py`. Do not edit by hand |
| `general.json`     | Site plans, reports, films, journals                                                                                           |
| `materials.json`   | Texture, plant and geometry packs                                                                                              |

## An entry

```json
"A45415": {
  "type": "photograph",
  "title": "Wine tower court",
  "maker": "Auguste Léon",
  "date": "9 June 1925",
  "archive": "Musée départemental Albert-Kahn",
  "link": "https://collections.albert-kahn.hauts-de-seine.fr/document/…",
  "licence": "CC0 1.0",
  "colour": true,
  "shows": "West court from the garden, with the painted wall in full.",
  "supports": ["6", "mural-wine-court"],
  "image": "photos/A45415.jpg",
  "files": ["art/le-poete.webp"]
}
```

- `type`: `photograph`, `film`, `plan`, `plate`, `article`, `scan`, `material` or `drawing`.
- `licence`: a key of `licences.json`. That file also says whether the scene may show the picture. For a photograph that may only be linked, leave `image` out.
- `supports`: ids from `subjects.json`, or a plan number from `src/world/places.json`. A general source can use `"*"`.
- `image`: the picture under `public/`. Thumbnails are made from it.
- `large`: a picture held by its archive, when there is no local copy.
- `files`: anything else in `public/` made from the source, such as a texture cut from it.
- `shows`: one plain sentence on what can be seen. Say what it settles, not what it suggests.

**Do not repeat a fact that is already recorded.** For an id in `public/data/images.json`, or one listed in `src/places/bridge/shops/future.ts`, the title, maker, date, link, licence and picture are read from there. The entry then needs only `supports`, and `shows` if it helps.

## Buildings that still stand

Panoramax (`https://api.panoramax.xyz`) holds open street photographs of today. `api/search?bbox=west,south,east,north&limit=1000` lists them with the place, bearing and lens of the camera. `tools/streetToday.py` lays a front flat from them, and `tools/sculpture/pylon_prow.py` measures a carving from three.

- Read the licence of each picture. The City of Paris's own are Etalab 2.0, others are CC BY-SA 4.0. Two pictures of one street can differ.
- Credit the maker, Panoramax and the date, and link the picture: `https://api.panoramax.xyz/#focus=pic&pic=<id>`. Name a picture under CC BY-SA in anything made from it, which then carries that licence too.
- They show today. Hold them against a photograph of 1925 before using anything: stone is cleaned, recarved and moved, lamps and railings are replaced, trees grow. Say in `shows` what was compared.

## A subject

`subjects.json` names things smaller than a plan number: a statue, mural, garden, gate or view.

```json
"mural-wine-court": {
  "name": "Wine tower court mural",
  "kind": "mural",
  "x": -52, "z": 300, "place": "6",
  "documented": "What a source shows directly.",
  "guessed": "What was filled in without one."
}
```

A plan number can have an entry here too, to give its `documented` and `guessed` lines.

## Commands

- `npm run bake -- sources` sorts the files, makes missing thumbnails and builds `public/data/sources.json`. After a merge conflict in that file, take either side and run this again.
- `node tools/sources.mjs --check` fails when an entry has no licence or link, when a comparison view, picture or texture in the scene has no entry, or when a picture is shown that may only be linked.
