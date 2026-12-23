// Opens a canvas with WebGPU for programs written in GLSL. Shaders translated when the
// site was built are read from a file. For any other, two translators are fetched.
import { glOver, type Compile } from './gl.ts'
import { nameOf, reader, type Kept } from './kept.ts'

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
      const made = naga.writeWgsl(module, info)
      info.free()
      module.free()
      return made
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

/** `kept` holds what was translated before. Without any, the translators come first. */
export async function translator(kept?: Kept) {
  const known = new Map<string, string>()
  const read = kept && reader(kept)
  // What it cost here, and which shaders were in the file.
  const told = { made: 0, read: 0, ms: 0 }
  let now: Awaited<ReturnType<typeof translators>> | undefined
  let coming: Promise<unknown> | undefined
  const bring = () => (coming ??= translators().then((it) => (now = it)))
  if (!kept || !Object.keys(kept.shaders).length) await bring()
  const compile: Compile = (text, stage) => {
    const name = nameOf(text, stage)
    const found = known.get(name) ?? read?.(name)
    if (found !== undefined) {
      if (!known.has(name)) told.read++
      known.set(name, found)
      return found
    }
    if (!now) return bring().then(() => compile(text, stage))
    const start = performance.now()
    const made = now(text, stage)
    told.ms += performance.now() - start
    told.made++
    known.set(name, made)
    return made
  }
  return { compile, known, told }
}

export async function openWebGPU(
  canvas: HTMLCanvasElement,
  { kept, ...options }: Parameters<typeof glOver>[2] & { kept?: Kept } = {},
) {
  const { compile, known, told } = await translator(kept)
  return Object.assign(await glOver(canvas, compile, options), { shaders: known, translating: told })
}
