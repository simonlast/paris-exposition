// Opens a canvas with WebGPU for programs written in GLSL. Shaders translated when the
// site was built are read from a file. Two translators make any other. They are always
// there before the first program: what is drawn once and kept, such as the light of the
// sky, would stay empty if its shader were still on its way.
import { spreading } from './again.ts'
import { programs as choosing } from './chooser.ts'
import { glOver, weaving, type Compile } from './gl.ts'
import { alike, lists, numbered, remainders, whereCovered } from './glsl.ts'
import { answersOf, keep, nameOf, reader, type Kept } from './kept.ts'
import { layingOut } from './packed.ts'
import { programsOn, type Program } from './programs.ts'
import { programs as showing } from './shows.ts'
import { learn, learned } from './told.ts'

type Glslang = { compileGLSL(text: string, stage: 'vertex' | 'fragment'): Uint32Array }

async function translators() {
  // glslang only says what is wrong, and throws without it.
  const said: string[] = []
  const print = (line: string) => void said.push(line)
  const [naga, glslang] = await Promise.all([
    import('naga-wasm').then(async (naga) => {
      await naga.init()
      return naga
    }),
    import('@webgpu/glslang/dist/web-devel/glslang.js').then(
      ({ default: open }) =>
        // The module looks like a promise, so awaiting it would never end.
        new Promise<{ it: Glslang }>((done) => {
          // It keeps the console it finds when it opens, so that one has to listen.
          const { log, warn } = console
          console.log = console.warn = print
          const opened = open()
          Object.assign(console, { log, warn })
          opened.then((it) => {
            delete (it as { then?: unknown }).then
            done({ it: it as unknown as Glslang })
          })
        }),
    ),
  ])
  return (text: string, stage: 'vertex' | 'fragment') => {
    said.length = 0
    try {
      const module = naga.parseSpirv(glslang.it.compileGLSL(text, stage))
      const info = naga.validate(module)
      const made = lists(numbered(remainders(whereCovered(naga.writeWgsl(module, info), text, stage))))
      info.free()
      module.free()
      return stage === 'vertex' ? alike(made) : made
    } catch (e) {
      const { message, formatted } = e as Error & { formatted?: string }
      const line = said.join(' ').match(/0:(\d+)/)
      throw Error(
        `${stage}: ${said.join(' ')} ${formatted ?? message}` +
          (line ? ` in "${text.split('\n')[+line[1] - 1]}"` : ''),
      )
    }
  }
}

/** `kept` holds what was translated before, which saves the time to do it again. */
export async function translator(kept?: Kept) {
  const known = new Map<string, string>()
  const read = kept && reader(kept)
  // What it cost here, and which shaders were in the file.
  const told = { made: 0, read: 0, ms: 0 }
  const translate = await translators()
  const recall = (name: string) => {
    let found = known.get(name)
    if (found !== undefined) return found
    found = read?.(name)
    if (found === undefined) return
    told.read++
    known.set(name, found)
    return found
  }
  const compile: Compile = (text, stage) => {
    const name = nameOf(text, stage)
    const found = recall(name)
    if (found !== undefined) return found
    const start = performance.now()
    const made = translate(text, stage)
    told.ms += performance.now() - start
    told.made++
    known.set(name, made)
    return made
  }
  return { compile: Object.assign(compile, { recall }), known, told }
}

export async function openWebGPU(
  canvas: HTMLCanvasElement,
  { kept, ...options }: Parameters<typeof glOver>[2] & { kept?: Kept } = {},
) {
  if (kept) learn(answersOf(kept))
  const { compile, known, told } = await translator(kept)
  const ways = kept?.ahead && { ways: kept.ahead, text: compile.recall }
  const over = await glOver(canvas, compile, { known: ways, ...options })
  const { mark, farthest, ...others } = showing()
  // Pictures have one dot a point or four, and depth in them is 1 near by.
  const each = [1, 4].flatMap((samples) => [mark(samples), farthest(samples, true)])
  const own = [choosing(), others].flatMap((all): Program[] => Object.values(all))
  void programsOn(over.device).ahead([...own, ...each, layingOut, spreading, weaving])
  return Object.assign(over, {
    shaders: known,
    translating: told,
    /**
     * What was drawn with so far, for a file that spares the next page the work. `small` says that the
     * finishes for small triangles belong to it, which no first picture waits for.
     */
    keep(small = false) {
      if (small) over.writeSmall()
      const all = new Map(known)
      const names = new Map([...known].map(([name, wgsl]) => [wgsl, name]))
      const ahead = over.makes.ways((wgsl) => {
        let name = names.get(wgsl)
        if (!name) all.set((name = nameOf(wgsl, 'wgsl')), wgsl)
        return name
      }, small)
      return keep(all, ahead, learned())
    },
  })
}
