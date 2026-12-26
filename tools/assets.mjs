// Every file that is made by a tool and committed: how to make it again, and how to
// check that it still fits. check:own, check:assets, bake and join all read this list,
// so a new baked file needs one line here and nothing else.
const made = (script, more = '') => ({ make: script + more, check: script + more + ' --check' })

export const assets = [
  // The slowest first, so that none is left over at the end. `fair`: made from the whole
  // fair, so a branch alone can't have it right for long, and the join makes it.
  // `first`: others read it.
  { name: 'ground', ...made('tools/groundZones.mjs'), fair: true, first: true },
  { name: 'architecture', ...made('tools/architectureForms.mjs'), fair: true },
  { name: 'decks', ...made('tools/boatDecks.mjs'), fair: true },
  { name: 'daylight', ...made('tools/daylight.mjs') },
  { name: 'shelter', ...made('tools/daylight.mjs', ' --sky'), fair: true },
  { name: 'sources', ...made('tools/sources.mjs'), first: true },
  { name: 'crafts', ...made('tools/crafts.mjs') },
  { name: 'record', ...made('tools/record.mjs'), fair: true },
  { name: 'notes', ...made('tools/notes.mjs') },
  { name: 'fascia', ...made('tools/fascia.mjs') },
  { name: 'amours', ...made('tools/amours.mjs') },
  { name: 'landing-sky', ...made('tools/landingSky.mjs') },
  { name: 'aisle-sky', ...made('tools/aisleSky.mjs') },
  { name: 'plants', ...made('tools/plants/grow.mjs') },
  { name: 'post-sky', ...made('tools/postSky.mjs') },
  { name: 'baluster-sky', ...made('tools/balusterSky.mjs') },
  { name: 'vault', ...made('tools/vault.mjs') },
  { name: 'iron', ...made('tools/iron.mjs') },
  { name: 'key-access', ...made('tools/keyAccess.mjs') },
  { name: 'key-views', ...made('tools/keyViews.mjs') },
  { name: 'inflate', ...made('tools/makeInflate.mjs') },
  // Only looked at. Nothing makes these again by itself.
  { name: 'statues', check: 'tools/statueCheck.mjs --check' },
  { name: 'rooms', check: 'tools/roomLight.mjs --check' },
  { name: 'docs', check: 'tools/docs.mjs' },
]
// Baked too, without a check of their own:
//   lawns and solid ground   npm run test:geometry -- --write
//   bounced light            node tools/bounce.mjs && python3 tools/bounce.py 160
//   shop window views        tools/probe.mjs, tools/diningField.mjs, each with --check by hand
//   gilded casting           tools/gilding.mjs, needs Python with scipy
//   shadow map               tools/keepShade.mjs, on a Mac
