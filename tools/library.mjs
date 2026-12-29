// The shapes in pieces as files of the site. tools/makeLibrary.mjs makes them, and they
// stay until anything changes that went into them.
import { fork } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { withDoor } from './door.mjs'
import { halfFiles } from './halfFiles.mjs'
import { apart, layAway } from './home.mjs'
import { firstThings } from './leanFiles.mjs'
import { outlineFile } from './outlineFile.mjs'
import { opening } from './packedFiles.mjs'
import { roughShade } from './roughShade.mjs'
import { placeFiles } from './places.mjs'
import { shaderTexts } from './shaderTexts.mjs'
import { readyShapes } from './shapes.mjs'

export const root = fileURLToPath(new URL('..', import.meta.url))
export const folder = join(root, 'node_modules/.cache/library')
// What went into the files that are there.
export const list = join(folder, 'made.json')
export const digest = (data) => createHash('sha256').update(data).digest('hex')
export const digestOf = (file) => existsSync(join(root, file)) && digest(readFileSync(join(root, file)))
// These hand the files over, set up what draws them or say how, and make no shape. If one ever
// did, the page would miss that shape by its mark and cut it itself.
const others = new Set([
  'src/marquetry/ahead.ts',
  'src/renderer/shadow.ts',
  'src/app/world.ts',
  'src/marquetry/files.ts',
  'src/marquetry/kept.worker.ts',
  'src/marquetry/keptBeside.ts',
  'src/marquetry/library.ts',
  'src/marquetry/library.worker.ts',
  'src/marquetry/reading.ts',
  'src/marquetry/shelf.ts',
  'src/marquetry/steps.ts',
  'src/marquetry/steps.worker.ts',
  'tools/cutBefore.mjs',
  'tools/library.mjs',
  'tools/makeLibrary.mjs',
  'tools/pieces.mjs',
])
export const cutFrom = () =>
  Object.entries(JSON.parse(readFileSync(list)))
    .filter(([file]) => !others.has(file))
    .sort(([a], [b]) => (a < b ? -1 : 1))
// For pictures to look at, take what lies there even if something changed since. The page cuts
// a shape that is missing itself, and a shadow map from slightly other shapes is better than half
// an hour of drawing one without a graphics card. Never for a site.
const near = process.env.LIBRARY === 'near' && !process.env.CI
const unchanged = (files) => files.every(([file, mark]) => digestOf(file) === mark)
// How the shapes are laid out in files. It changes no shape, so whatever was drawn from them stays.
const laidOut = () => {
  const name = 'src/marquetry/library.ts'
  return digestOf(name) === JSON.parse(readFileSync(list))[name]
}
const fits = () => existsSync(list) && (near || (laidOut() && unchanged(cutFrom())))
/** One mark for all that went into the shapes of this machine. */
export const shapesMark = () => digest(JSON.stringify(cutFrom()))

// What makes the shaders of the card from those of the page, and those of the page themselves.
export const translators = () =>
  digest(
    [
      ...['again', 'ahead', 'chooser', 'gl', 'glsl', 'kept', 'webgpu'].map(
        (name) => `src/marquetry/${name}.ts`,
      ),
      'src/renderer/shadow.ts',
      'package-lock.json',
    ]
      .map(digestOf)
      .concat(JSON.stringify(shaderTexts(root)))
      .join(),
  )
// What decides on the ways of drawing, besides the scene.
export const drawers = () =>
  digest(
    [
      ...['ahead', 'blend', 'gl', 'shows', 'told'].map((name) => `src/marquetry/${name}.ts`),
      'tools/pretend.js',
      'tools/waysPage.js',
    ]
      .map(digestOf)
      .join(),
  )
/** What decides on the programs that stand in for several (makeStands.mjs), besides those. */
export const standers = () => {
  const { shaders } = JSON.parse(readFileSync(shadeList))
  return digest(
    [
      ...['blend', 'dots', 'gl', 'glsl', 'stands'].map((name) => `src/marquetry/${name}.ts`),
      ...['door', 'makeStands', 'together/file', 'together/index'].map((name) => `tools/${name}.mjs`),
      'tools/standsPage.js',
      'tools/together/lay.ts',
    ]
      .map(digestOf)
      .join() +
      shaders +
      firstNeeds('behind').join(),
  )
}
// What the first view needs, in one file (makeFirst.mjs). It tells shapes by where they lie in the
// first file of the library, which is named by all that is in it. What decides which are needed and
// how they are written is told apart, as a list may come from another machine.
const early = join(folder, 'first')
export const firstMark = () =>
  digest(
    [
      'src/marquetry/chooser.ts',
      'src/marquetry/drawn.ts',
      'src/marquetry/once.ts',
      'tools/drawnFile.mjs',
      'tools/togetherFile.mjs',
      'tools/door.mjs',
      'tools/farStatues.js',
      'tools/firstPage.js',
      'tools/makeFirst.mjs',
      'tools/shown.mjs',
      'tools/visit.mjs',
    ]
      .map(digestOf)
      .join(),
  )
export const laidAs = () => readdirSync(folder).find((file) => file.startsWith('0000-'))
export function firstFile() {
  const told = join(early, 'steps.json')
  if (!existsSync(told)) return
  const { by, laid, file } = JSON.parse(readFileSync(told))
  if (laid !== laidAs() || (by !== firstMark() && !near)) return
  if (file && existsSync(join(early, file))) return join(early, file)
}
/**
 * Pictures that finishes read in ways of their own, so that the page can't tell how fine it needs them and
 * would wait for all of each. From the entrance nobody sees whether they are there in full: counted on the
 * card, the first view is the same with their small versions, but for a few hundred dots
 * (docs/history/log/2026-12-28-shop-pictures-behind-the-door.md). They come once the door is open. The wear
 * of the roads (ground/wear.jpg) shows there as their grain, so it isn't one of them.
 */
export const soft = [
  'acropoleGoods.webp',
  'badges.webp',
  'bridge/stucco-Diffuse.jpg',
  'bridge/stucco-nor_gl.jpg',
  'cecil.webp',
  'city/kerbs.webp',
  'city/outskirts.webp',
  'plants/bark-slope.webp',
  'plants/bark.webp',
  'plants/turf.webp',
  'rosewood.webp',
  'soffitPaint.webp',
  'south/lifts.webp',
]
/**
 * What else was found out for the first view: `pictures` that it needs in full, by name, how
 * often others may be `halved` for it, and which ways of drawing come `behind` the door, and
 * which pictures are `covered`, as nobody sees from there what they hang on, and the marks of shapes
 * that come `late`, as they neither show from there nor stand near. An old
 * list does no harm.
 */
export const firstNeeds = (what) => {
  const told = [join(early, 'steps.json'), join(drawnBefore, 'first.json')].find((file) =>
    existsSync(file),
  )
  const list = (told && JSON.parse(readFileSync(told))[what]) || []
  if (what === 'pictures') return list.filter((name) => !soft.includes(name))
  return what === 'covered' ? [...new Set([...list, ...soft])] : list
}
// The squares of the large shadow map, if they were drawn from the shapes that are there, and
// the shaders of the whole fair.
const shade = join(folder, 'shade')
const shadeList = join(shade, 'made.json')
function shadeOf() {
  if (!existsSync(shadeList)) return
  const made = JSON.parse(readFileSync(shadeList))
  if (near) return made
  if (made.from === shapesMark() && made.by === translators()) return made
}
/**
 * The same from a Mac, kept in the repository (tools/keepShade.mjs). Without a graphics card the
 * squares in the middle of the fair come out wrong, so a hosted machine takes these or none.
 */
export const drawnBefore = join(root, 'tools/shade')
function takeShade() {
  // What a hosted machine keeps from its last build may be an earlier set.
  if (!process.env.CI && shadeOf()) return
  const file = join(drawnBefore, 'made.json')
  if (existsSync(file)) {
    const { cut, ...made } = JSON.parse(readFileSync(file))
    // Two machines may name what went into the shapes in other ways, so each file is looked at.
    if (near || (unchanged(cut.filter(([name]) => !others.has(name))) && made.by === translators())) {
      rmSync(shade, { recursive: true, force: true })
      cpSync(drawnBefore, shade, { recursive: true })
      writeFileSync(shadeList, JSON.stringify({ ...made, from: shapesMark() }))
      return
    }
  }
  if (process.env.CI)
    throw Error(
      'tools/shade was drawn from other shapes or shaders. On a Mac: MARQUETRY=1 npm run build, ' +
        'then node tools/keepShade.mjs, and commit tools/shade',
    )
}

/**
 * Gives the page its files where MARQUETRY=1 asks for them, and none otherwise. They are part
 * of the site, or stand at the address in SHAPES, such as SHAPES=https://shapes.example.org.
 */
export function library() {
  const name = 'virtual:library'
  return {
    name: 'library',
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    async load(id) {
      if (id !== '\0' + name) return
      if (process.env.MARQUETRY !== '1')
        return 'export default []\nexport const shapes = []\nexport const shade = []\nexport const roughShade = ""\nexport const shaders = ""\nexport const later = ""\nexport const first = ""\nexport const outlines = ""\nexport const pictures = []\nexport const covered = []\nexport const half = ""\nexport const places = []'
      // One after the other, as each takes much memory. One that was stopped for lack of it has
      // no code at all, and the files are then those of an older fair. The pieces are cut from the first.
      await readyShapes(root)
      if (!fits())
        await new Promise((resolve, reject) => {
          const child = fork(join(root, 'tools/makeLibrary.mjs'), {
            execArgv: ['--max-old-space-size=10000'],
          })
          child.on('exit', (code) =>
            code !== 0 ? reject(Error('Could not cut the shapes')) : resolve(),
          )
        })
      if (!process.env.WITHOUT_SHADE) takeShade()
      if (!shadeOf() && !process.env.WITHOUT_SHADE)
        await new Promise((resolve, reject) => {
          const child = fork(join(root, 'tools/makeShade.mjs'), {
            env: { ...process.env, SHAPES: '', WITHOUT_SHADE: '1' },
          })
          child.on('exit', (code) =>
            code !== 0 ? reject(Error('Could not draw the shade')) : resolve(),
          )
        })
      if (
        !near &&
        !process.env.WITHOUT_SHADE &&
        !process.env.WITHOUT_WAYS &&
        shadeOf().ways !== drawers()
      )
        await new Promise((resolve, reject) => {
          const child = fork(join(root, 'tools/makeWays.mjs'), {
            env: { ...process.env, SHAPES: '', WITHOUT_WAYS: '1' },
          })
          child.on('exit', (code) =>
            code !== 0 ? reject(Error('Could not list the ways to draw')) : resolve(),
          )
        })
      // The list goes with the shapes. Without it a page finds out by itself.
      if (
        !near &&
        !process.env.WITHOUT_SHADE &&
        !process.env.WITHOUT_WAYS &&
        !process.env.WITHOUT_FIRST &&
        !firstFile()
      )
        await new Promise((resolve, reject) => {
          const child = fork(join(root, 'tools/makeFirst.mjs'), {
            env: { ...process.env, SHAPES: '', WITHOUT_WAYS: '1', WITHOUT_FIRST: '1' },
          })
          child.on('exit', (code) =>
            code !== 0 ? reject(Error('Could not list what the first view needs')) : resolve(),
          )
        })
      // The door opens sooner with them, and without them as it always did.
      if (
        !near &&
        !process.env.CI &&
        !process.env.WITHOUT_SHADE &&
        !process.env.WITHOUT_WAYS &&
        !process.env.WITHOUT_FIRST &&
        shadeOf().standsBy !== standers()
      )
        await new Promise((resolve, reject) => {
          const child = fork(join(root, 'tools/makeStands.mjs'), {
            env: { ...process.env, SHAPES: '', WITHOUT_WAYS: '1' },
          })
          child.on('exit', (code) =>
            code !== 0 ? reject(Error('No program stands in for others in this build')) : resolve(),
          )
        })
      const first = process.env.WITHOUT_FIRST ? undefined : firstFile()
      const { files: squares, ...texts } = process.env.WITHOUT_SHADE ? { files: [] } : shadeOf()
      // While the ways are listed, no page may wait for an old list.
      if (process.env.WITHOUT_WAYS) delete texts.later
      else texts.shaders = withDoor(texts.shaders, firstNeeds('behind'), texts.stands)
      const drawn = squares.map((file) => 'shade/' + file)
      const rough = drawn.length
        ? roughShade(
            drawn.map((file) => join(folder, file)),
            folder,
          )
        : ''
      const files = readdirSync(folder)
        .filter((file) => file.endsWith('.bin'))
        .sort()
      // Shapes without their numbers fit only what they were cut from. With others the page
      // would look for plants that are not among them.
      const own = !near || (laidOut() && unchanged(cutFrom()))
      const lists = own ? JSON.parse(readFileSync(join(folder, 'lean/list.json'))) : []
      const lean = firstThings(join(folder, 'lean'), lists).map(({ file, ...told }) => ({
        file: 'lean/' + file,
        ...told,
      }))
      for (const { file, first } of lean) {
        opening.scene.add(join(folder, file))
        if (!first) opening.behind.add(join(folder, file))
      }
      const halves = first && (await halfFiles(join(folder, files[0]), firstNeeds('late'), early))
      const names = files.map((file) => join(folder, file))
      if (halves) names[0] = halves[0]
      const urls = [
        ...names,
        ...[...lean.map(({ file }) => file), ...drawn].map((file) => join(folder, file)),
      ].map((file) => JSON.stringify(file + '?url&no-inline'))
      // So that the next machine need not cut them again (cutBefore.mjs). The page reads the first
      // file in halves, but that machine needs it whole.
      const cuts = join(folder, 'cuts.json')
      if (process.env.SHAPES && existsSync(cuts)) {
        const told = JSON.parse(readFileSync(cuts))
        writeFileSync(
          apart + '.json',
          JSON.stringify({ ...told, files: told.files.map((file) => layAway(join(folder, file))) }),
        )
      }
      const places = process.env.WITHOUT_PLACES
        ? []
        : await placeFiles(
            readFileSync(join(folder, files[0])),
            join(folder, 'places'),
            files.map((file) => join(folder, file)),
          )
      mkdirSync(join(folder, 'outlines'), { recursive: true })
      const outlines = await outlineFile(
        files.map((file) => join(folder, file)),
        join(folder, 'outlines'),
      )
      return (
        `import outlines from ${JSON.stringify(outlines + '?url&no-inline')}\n` +
        ['shaders', 'later']
          .map((name) =>
            texts[name]
              ? `import ${name} from ${JSON.stringify(join(folder, 'shade', texts[name]) + '?url&no-inline')}\n`
              : `const ${name} = ""\n`,
          )
          .join('') +
        (first
          ? `import first from ${JSON.stringify(first + '?url&no-inline')}\n`
          : 'const first = ""\n') +
        urls.map((url, i) => `import u${i} from ${url}\n`).join('') +
        places
          .flatMap(({ file, steps, url }, i) => [
            `import p${i} from ${JSON.stringify(file + '?url&no-inline')}\n`,
            steps
              ? `import s${i} from ${JSON.stringify(steps + '?url&no-inline')}\n`
              : url
                ? `const s${i} = ${JSON.stringify(url)}\n`
                : '',
          ])
          .join('') +
        `export const places = [${places.map(({ at, steps, url }, i) => `[${at}, p${i}${steps || url ? `, s${i}` : ''}]`)}]\n` +
        `export default [${files.map((_, i) => 'u' + i)}]\n` +
        `export const shapes = [${lean.map(({ jobs }, i) => `{ url: u${files.length + i}, jobs: ${JSON.stringify(jobs)} }`)}]\n` +
        'export { shaders, later, first, outlines }\n' +
        `export const pictures = ${JSON.stringify(firstNeeds('pictures'))}\n` +
        (halves
          ? `import half from ${JSON.stringify(halves[1] + '?url&no-inline')}\n`
          : 'const half = ""\n') +
        'export { half }\n' +
        `export const covered = ${JSON.stringify(firstNeeds('covered'))}\n` +
        (rough
          ? `import roughShade from ${JSON.stringify(rough + '?url&no-inline')}\n`
          : 'const roughShade = ""\n') +
        'export { roughShade }\n' +
        `export const shade = [${drawn.map((_, i) => 'u' + (files.length + lean.length + i))}]`
      )
    },
  }
}
