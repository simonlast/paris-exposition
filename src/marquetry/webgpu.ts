// The two translators that bring GLSL to WebGPU, fetched only when they are needed.
import { glOver, type Compile } from './gl.ts'

type Glslang = { compileGLSL(text: string, stage: 'vertex' | 'fragment'): Uint32Array }

export async function translator(): Promise<Compile> {
  const [naga, glslang] = await Promise.all([
    import('naga-wasm').then(async (naga) => {
      await naga.init()
      return naga
    }),
    import('@webgpu/glslang/dist/web-devel/glslang.js').then(
      ({ default: open }) =>
        // The module looks like a promise, so awaiting it would never end.
        new Promise<{ it: Glslang }>((done) => {
          open().then((it) => {
            delete (it as { then?: unknown }).then
            done({ it: it as unknown as Glslang })
          })
        }),
    ),
  ])
  const known = new Map<string, string>()
  return (text, stage) => {
    const key = stage + text
    let made = known.get(key)
    if (made !== undefined) return made
    // glslang writes what is wrong to the console and throws without saying it.
    const said: string[] = [],
      { log, warn, error } = console
    console.log = console.warn = console.error = (...words) => void said.push(words.join(' '))
    try {
      const module = naga.parseSpirv(glslang.it.compileGLSL(text, stage))
      const info = naga.validate(module)
      made = naga.writeWgsl(module, info)
      info.free()
      module.free()
    } catch (e) {
      const { message, formatted } = e as Error & { formatted?: string }
      const line = said.join(' ').match(/0:(\d+)/)
      throw Error(
        `${stage}: ${said.join(' ')} ${formatted ?? message}` +
          (line ? ` in "${text.split('\n')[+line[1] - 1]}"` : ''),
      )
    } finally {
      Object.assign(console, { log, warn, error })
    }
    known.set(key, made)
    return made
  }
}

export const openWebGPU = async (canvas: HTMLCanvasElement, options?: Parameters<typeof glOver>[2]) =>
  glOver(canvas, await translator(), options)
