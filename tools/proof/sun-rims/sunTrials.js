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
  // As 'rims lit', but only for garden plants, hedges and lawns, or only for all else.
  'rims lit on plants',
  'rims lit but on plants',
  // The wide disc takes 16 looks at most in place of 48.
  'small disc on plants',
  'small disc but on plants',
  // Nothing asks how far off what throws the shade is, so every rim is crisp.
  'no rings',
  // Asks it only where something may stand that far off, which `sunSame` has just looked up.
  // The picture stays the same.
  'known rings',
  // As it is up to the soft disc, which then gives the most sun that the rings met.
  'no disc',
  // Every look at a shadow map says that it wants the full map, so the card works out no
  // slope for it. The picture stays the same.
  'full map',
  // Both of those that leave the picture as it is.
  'known rings full map',
]
// By the function that draws the veins of a garden plant's leaf.
export const plants = /\bfn leafVeins/

// Runs in the page before its own scripts.
export function installTrial([trial, planted]) {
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
    'no rings': ['sunRing', ({ head }) => `${head}if (true) { ringSun = 1.; return 0.; }`],
    'known rings': [
      'sunRing',
      ({ head, given: [at, wide, beyond] }) => `var<private> sunNearest: vec2<f32>;
${head}
  if (sunNearest.y > .5 && max((*${at}).z - (*${beyond}), 0.) + length(unnamed.sunSteps.yz) * (*${wide} * unnamed.sunMapDots + 3.) < sunNearest.x) {
    ringSun = 1.;
    return 0.;
  }`,
    ],
    'no lines': ['stairLine', always('0')],
  }
  // What `sunSame` looked up stays at hand for the rings.
  const known = (code) =>
    change(code, ...changes['known rings'])
      .replaceAll('unnamed.sunMapDots', '4096.')
      .replace(/\bfn sunSame[^]*?\n}/g, (own) =>
        own
          .replace(/(\bvar spot\w*)/, 'sunNearest = vec2<f32>();\n    $1')
          .replace(
            /(let (\w+) = depth_\w+\([^\n]*\);\n)(\s*if \(max\(\((\w+) \+ (\w+)\), 0f\) < \2\.x\))/,
            (_, look, depth, then, far, near) => {
              window.partsCut++
              return `${look}    sunNearest = vec2<f32>(${depth}.x - ${near}, 1.);\n${then}`
            },
          ),
      )
  const full = (code) =>
    code.replace(/\btextureSampleCompare\(/g, () => {
      window.partsCut++
      return 'textureSampleCompareLevel('
    })
  const discless = (code) =>
    code.replace(/\bfn sunShadow[^]*?\n}/g, (own) =>
      own.replace(/\blight\w* = 0f;\n/, (line) => {
        window.partsCut++
        return `${line}    if ((*${own.match(/\((\w+)\s*:/)[1]}).x > 1.) { return ringSun; }\n`
      }),
    )
  // The turns of the spiral in the function itself.
  const fewer = (code) =>
    code.replace(/\bfn sunShadow[^]*?\n}/g, (own) =>
      own.replace(/(turn\w* = 0i;\s*loop \{[^]*?< )3i/, (_, before) => {
        window.partsCut++
        return `${before}1i`
      }),
    )
  const [, kind, but] = trial.match(/^(.*?)(?: (but )?on plants)?$/)
  const some = trial.endsWith('on plants')
  const make = GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule = function (how) {
    let { code } = how
    if (!some || RegExp(planted).test(code) !== !!but)
      code =
        kind === 'small disc'
          ? fewer(code)
          : kind === 'known rings'
            ? known(code)
            : kind === 'no disc'
              ? discless(code)
              : kind === 'full map'
                ? full(code)
                : kind === 'known rings full map'
                  ? full(known(code))
                  : change(code, ...changes[kind])
    return make.call(this, { ...how, code })
  }
}
