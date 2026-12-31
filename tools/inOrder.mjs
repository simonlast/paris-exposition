// The same fair makes the same files, on every machine and every time. The page hands its shapes over as its
// workers finish, and they come back as they are cut, so both orders are another one in each build. What is
// written into files goes by what it is instead.

const less = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
function byNumbers(a, b) {
  for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) return a[i] - b[i]
  return a.length - b.length
}

/** Shapes by their marks. */
export const byMark = (a, b) =>
  less(a.mark.name, b.mark.name) || byNumbers(a.mark.numbers, b.mark.numbers)

/** Of the copies of a shape that came in several goes, the go that tells its size and where it lies. */
export const firstOf = (goes) =>
  goes.reduce((first, go) =>
    (go.scale - first.scale || byNumbers(go.places, first.places)) < 0 ? go : first,
  )

/** Finished shapes by the work they come from, and those of no work by their bytes. */
export const byWork = (a, b) => a.job - b.job || less(a.name, b.name) || Buffer.compare(a.data, b.data)

/**
 * Whether the list of the first view that a Mac has kept (tools/shade/first.json) still tells what one would
 * find out now. A card never draws the same way twice, as files and answers arrive at other moments, so
 * another look gives another list. It is looked at anew only when the shapes, the code or the shaders are new.
 */
export const stillFits = (kept, now) =>
  !!kept?.steps && ['of', 'by', 'shaders'].every((what) => now[what] && kept[what] === now[what])
