// What the sun's shadow (`sunShadow` in src/renderer/shadow.ts) spends its time on, found by
// changing its text on the way to the card. `sunSame` tells plain sun and plain shade there, and
// all looks follow where it gives less than nought. The pictures of these trials are wrong.
export const trials = [
  // The whole function gone, as with --less=sunShadow.
  'nothing',
  // The sums before the looks stay. The compiler sees that no look follows, and drops them all.
  'sums only',
  // As it is, but a rim counts as sun or as shade. The looks are never taken, and the compiler
  // can't know that, so their text stays. Dots that differ between the two are rims.
  'rims lit',
  'rims dark',
  // All looks everywhere, as before there was `sunSame`.
  'all looks',
  // The edge that follows a line (`stairLine`) gone, the longest part of the text.
  'no lines',
]

// Runs in the page before its own scripts.
export function installTrial(trial) {
  window.partsCut = 0
  if (!trial || !window.GPUDevice) return
  /** `write` gets the head of a function, its name and those of what it is given. */
  const change = (code, name, write) =>
    code.replace(
      new RegExp(`\\bfn (${name}\\w*)\\(([^)]*)\\)\\s*->\\s*([^{]+?)\\s*\\{`, 'g'),
      (head, own, list, gives) => {
        window.partsCut++
        const given = [...list.matchAll(/(\w+)\s*:/g)].map(([, one]) => one)
        return write({ head, own, list, gives, given })
      },
    )
  const always =
    (value) =>
    ({ head, gives }) =>
      `${head}if (true) { return ${gives}(${value}); }`
  // Its own answer where it has one. The size of the map stands in for a number that is only
  // known while drawing: 4096 dots.
  const rims =
    (value) =>
    ({ own, list, gives, given }) => `fn ${own}(${list}) -> ${gives} {
  let size = (*${given[1]}).x;
  let told = ${own}_own(${given.join(', ')});
  if (told < 0.) { return ${value}; }
  return told;
}
fn ${own}_own(${list}) -> ${gives} {`
  const changes = {
    nothing: ['sunShadow', always('1')],
    'sums only': ['sunSame', always('1')],
    'rims lit': ['sunSame', rims('size / 4096.')],
    'rims dark': ['sunSame', rims('size - 4096.')],
    'all looks': ['sunSame', always('-1')],
    'no lines': ['stairLine', always('0')],
  }
  const make = GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule = function (how) {
    return make.call(this, { ...how, code: change(how.code, ...changes[trial]) })
  }
}
